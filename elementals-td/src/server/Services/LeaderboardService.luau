--!nonstrict
-- LeaderboardService (D-LB-ALPHA, docs/alpha/15_leaderboards.md): three global boards.
--   * Boards / values / store names: Shared/Logic/Leaderboard (pure, spec-tested).
--     wins = ranked wins (stats.wins, never AI wins), wave = Survival best wave,
--     matches = stats.matchesCounted (non-aborted, reached wave 5).
--   * One OrderedDataStore per board and DataEnv: ETD_LB_<Wins|BestWave|Matches>_<env>,
--     key = tostring(userId).
--   * Writes: only from ProfileService.onStats(saved = true), i.e. right after a SUCCESSFUL save
--     by the server that holds the player's profile lock; only boards whose value grew since
--     this server last wrote them (first save of a session backfills), so at most 3 SetAsync per
--     save and normally 0-2. Never while profiles are memory-only (no DataEnv on a live server,
--     no DataStore access in Studio), never for Studio test players (userId <= 0). A write
--     without request budget is retried every TICK_SECONDS while this server still holds the
--     lock, else dropped (the player's next session backfills it).
--   * Reads: GetSortedAsync top Leaderboard.TOP per board, cached CACHE_SECONDS per server,
--     each call in pcall behind a request-budget check. Names via GetNameFromUserIdAsync
--     (cached, pcall); unknown names go out as nil and the client shows "Player".
--   * Client: C2S LeaderboardRequest (validator + rate limit in SecurityService / Remotes.RATE)
--     -> S2C Leaderboards with the cached boards and the player's own values.
--   * Lobby servers only: the leaderboard sign (WorldBuilder) shows the top 5 of
--     Leaderboard.SIGN_BOARD and every player gets a leaderstats "Wins" column (ranked wins).
--     Match servers keep the player list without columns (HUD reserve, Ui.luau).
local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Leaderboard = require(Shared:WaitForChild("Logic"):WaitForChild("Leaderboard"))
local Locale = require(Shared:WaitForChild("Locale"))

local Util = require(script.Parent.Util)
local Net = require(script.Parent.Net)
local SecurityService = require(script.Parent.SecurityService)
local ProfileService = require(script.Parent.ProfileService)
local WorldBuilder = require(script.Parent.WorldBuilder)

local LeaderboardService = {}

local TICK_SECONDS = 15 -- pending-write retries, cache refresh for the sign, pruning
local RETRY_READ_SECONDS = 10 -- a failed refresh is not retried sooner than this
local NAME_CACHE_MAX = 400 -- cleared when full (names are cheap to look up again)
local NAME_RETRY_SECONDS = 300 -- a failed name lookup is retried after this
local NAME_WAIT_SECONDS = 8 -- a refresh waits at most this long for name lookups

local serverMode = "lobby"
local stores: { [string]: any } = {}
local readable = false -- DataStores reachable (same probe as ProfileService)
local writable = false -- Leaderboard.canWrite(...)
local cache = {
	boards = { wins = {}, wave = {}, matches = {} },
	at = nil, -- os.clock() of the last successful refresh; nil = never
	triedAt = -math.huge,
}
local refreshing = false
local written: { [number]: { [string]: number } } = {} -- per user: value last written per board this session
local pending: { [number]: any } = {} -- per user: newest stats whose write lacked budget / failed
local names: { [number]: { name: string?, at: number } } = {}
local nameCount = 0

-- ===== DataStore helpers ====================================================================

local function hasBudget(kind: Enum.DataStoreRequestType): boolean
	local ok, n = pcall(function()
		return DataStoreService:GetRequestBudgetForRequestType(kind)
	end)
	return ok and type(n) == "number" and n >= 1
end

-- One SetAsync. Yields. False when there is no budget or the call failed.
local function writeOne(userId: number, board: string, value: number): boolean
	local store = stores[board]
	if not store or not writable then
		return false
	end
	if not hasBudget(Enum.DataStoreRequestType.SetIncrementSortedAsync) then
		return false
	end
	local ok, err = pcall(function()
		store:SetAsync(tostring(userId), value)
	end)
	if not ok then
		warn("[Leaderboard] SetAsync failed", board, userId, err)
	end
	return ok
end

-- Writes every board whose value grew. The `written` mark is set before the yielding call, so a
-- second save finishing meanwhile does not write the same value again; it is rolled back if the
-- write fails, and the stats are kept for a retry.
local function writeChanged(userId: number, stats: any)
	local w = written[userId]
	if not w then
		w = {}
		written[userId] = w
	end
	for _, c in Leaderboard.changed(stats, w) do
		local prev = w[c.board]
		w[c.board] = c.value
		if not writeOne(userId, c.board, c.value) then
			if w[c.board] == c.value then
				w[c.board] = prev
			end
			pending[userId] = stats
		end
	end
end

-- ===== Names ================================================================================

local function cachedName(userId: number): string?
	local p = Players:GetPlayerByUserId(userId)
	if p then
		return p.Name
	end
	local c = names[userId]
	return if c then c.name else nil
end

local function needsLookup(userId: number): boolean
	if Players:GetPlayerByUserId(userId) then
		return false
	end
	local c = names[userId]
	return c == nil or (c.name == nil and os.clock() - c.at >= NAME_RETRY_SECONDS)
end

local function lookup(userId: number)
	local ok, name = pcall(function()
		return Players:GetNameFromUserIdAsync(userId)
	end)
	if names[userId] == nil then
		if nameCount >= NAME_CACHE_MAX then
			table.clear(names)
			nameCount = 0
		end
		nameCount += 1
	end
	names[userId] = { name = if ok and type(name) == "string" and name ~= "" then name else nil, at = os.clock() }
end

-- Fills row.name for every row (nil = unknown; the client shows "Player"). Lookups run in
-- parallel; waits at most NAME_WAIT_SECONDS.
local function resolveNames(rows: { any })
	local waiting = 0
	local asked: { [number]: boolean } = {}
	for _, r in rows do
		if not asked[r.userId] and needsLookup(r.userId) then
			asked[r.userId] = true
			waiting += 1
			task.spawn(function()
				lookup(r.userId)
				waiting -= 1
			end)
		end
	end
	local deadline = os.clock() + NAME_WAIT_SECONDS
	while waiting > 0 and os.clock() < deadline do
		task.wait(0.1)
	end
	for _, r in rows do
		r.name = cachedName(r.userId)
	end
end

-- ===== Reads ================================================================================

local function readBoard(board: string): { any }?
	local store = stores[board]
	if not store or not hasBudget(Enum.DataStoreRequestType.GetSortedAsync) then
		return nil
	end
	local ok, page = pcall(function()
		return store:GetSortedAsync(false, Leaderboard.TOP):GetCurrentPage()
	end)
	if not ok then
		warn("[Leaderboard] GetSortedAsync failed", board, page)
		return nil
	end
	return Leaderboard.rows(page)
end

local function stale(): boolean
	local now = os.clock()
	if cache.at ~= nil and now - cache.at < Leaderboard.CACHE_SECONDS then
		return false
	end
	return now - cache.triedAt >= RETRY_READ_SECONDS
end

local updateSign: () -> () -- defined with the sign below

-- Re-reads every board (at most once at a time; callers that arrive meanwhile wait for it).
-- Yields. A board that could not be read keeps its previous rows.
local function refresh()
	if not readable then
		return
	end
	if refreshing then
		local deadline = os.clock() + 20
		while refreshing and os.clock() < deadline do
			task.wait(0.2)
		end
		return
	end
	refreshing = true
	cache.triedAt = os.clock()
	local ok, err = pcall(function()
		local any = false
		for _, board in Leaderboard.BOARDS do
			local rows = readBoard(board)
			if rows then
				resolveNames(rows)
				cache.boards[board] = rows
				any = true
			end
		end
		if any then
			cache.at = os.clock()
		end
	end)
	refreshing = false
	if not ok then
		warn("[Leaderboard] refresh failed:", err)
	end
	updateSign()
end

-- ===== Client payload =======================================================================

local function payload(player: Player): any
	local you = nil
	local summary = ProfileService.getSummary(player.UserId)
	if summary and type(summary.stats) == "table" then
		you = {}
		for _, board in Leaderboard.BOARDS do
			you[board] = Leaderboard.valueFor(board, summary.stats)
		end
	end
	return {
		v = 1,
		available = readable and cache.at ~= nil,
		top = Leaderboard.TOP,
		age = if cache.at then math.floor(os.clock() - cache.at) else nil,
		boards = cache.boards,
		you = you,
	}
end

local function onRequest(player: Player)
	task.spawn(function()
		if stale() then
			refresh()
		end
		local ok, err = pcall(Net.send, "Leaderboards", player, payload(player))
		if not ok then
			warn("[Leaderboard] send failed", player.UserId, err)
		end
	end)
end

-- ===== Lobby: sign and leaderstats ==========================================================

updateSign = function()
	if serverMode ~= "lobby" then
		return
	end
	local sign = WorldBuilder.leaderboardSign()
	if not sign then
		return
	end
	local board = Leaderboard.SIGN_BOARD
	sign.title.Text = string.upper(Locale.t("LB_SIGN_TITLE", { n = #sign.names, board = Locale.t("LB_TAB_" .. string.upper(board)) }))
	local rows = cache.boards[board] or {}
	for i = 1, #sign.names do
		local r = rows[i]
		if r then
			sign.names[i].Text = string.format("%d. %s", r.rank, r.name or Locale.t("LB_PLAYER"))
			sign.values[i].Text = tostring(r.value)
		elseif i == 1 then
			sign.names[i].Text = Locale.t(if readable then "LB_EMPTY" else "LB_UNAVAILABLE_SHORT")
			sign.values[i].Text = ""
		else
			sign.names[i].Text = ""
			sign.values[i].Text = ""
		end
	end
end

-- Player-list column (lobby only): ranked wins, the same number as the Wins board. The column
-- header is the IntValue's Name (localised, LB_STAT_WINS).
local function setLeaderstat(userId: number, stats: any)
	local player = Players:GetPlayerByUserId(userId)
	if not player then
		return
	end
	local value = Leaderboard.valueFor("wins", stats)
	local folder = player:FindFirstChild("leaderstats")
	if folder then
		local stat = folder:FindFirstChildOfClass("IntValue")
		if stat then
			stat.Value = value
		end
		return
	end
	folder = Instance.new("Folder")
	folder.Name = "leaderstats"
	local stat = Instance.new("IntValue")
	stat.Name = Locale.t("LB_STAT_WINS")
	stat.Value = value
	stat.Parent = folder
	folder.Parent = player -- parented last so clients see a complete folder
end

-- ===== Profile hook =========================================================================

local function onStats(userId: number, stats: any, saved: boolean)
	if serverMode == "lobby" then
		setLeaderstat(userId, stats)
	end
	if saved and writable and Leaderboard.validUserId(userId) then
		writeChanged(userId, stats)
	end
end

-- ===== Lifecycle ============================================================================

local function tick()
	-- Retry writes that had no budget, only while this server still holds the lock.
	local list = pending
	pending = {}
	for userId, stats in list do
		if writable and ProfileService.holdsLock(userId) then
			writeChanged(userId, stats)
		end
	end
	-- Forget players whose profile this server no longer holds.
	for userId in written do
		if not Players:GetPlayerByUserId(userId) and not ProfileService.holdsLock(userId) then
			written[userId] = nil
		end
	end
	-- Lobby: keep the sign fresh while anyone is here (3 GetSortedAsync per minute at most).
	if serverMode == "lobby" and readable and #Players:GetPlayers() > 0 and stale() then
		refresh()
	end
end

-- serverMode: "lobby" | "match" (as init.server). Call after ProfileService.start and
-- WorldBuilder.build.
function LeaderboardService.start(mode: string)
	serverMode = mode
	SecurityService.on("LeaderboardRequest", onRequest)
	ProfileService.onStats(onStats)

	task.spawn(function()
		while not ProfileService.isReady() do
			task.wait(0.2)
		end
		if not Util.isStudio and not Util.dataEnvConfigured() then
			-- Same rule as ProfileService (QA F-m19): no guessed environment, no reads, no writes.
			warn("[Leaderboard] DataEnv not configured on a live server: leaderboards are off")
			updateSign()
			return
		end
		if not ProfileService.isPersistent() then
			-- Studio without API access / unpublished place: ProfileService's probe already failed.
			warn("[Leaderboard] no DataStore access: leaderboards are off this session")
			updateSign()
			return
		end
		local env = Util.dataEnv()
		local ok, err = pcall(function()
			for _, board in Leaderboard.BOARDS do
				local name = Leaderboard.storeName(board, env)
				assert(name, "invalid DataEnv for leaderboards: " .. tostring(env))
				stores[board] = DataStoreService:GetOrderedDataStore(name)
			end
		end)
		if not ok then
			warn("[Leaderboard] OrderedDataStore unavailable:", err)
			table.clear(stores)
			updateSign()
			return
		end
		readable = true
		writable = Leaderboard.canWrite(Util.isStudio, Util.dataEnvConfigured(), ProfileService.isPersistent())
		if serverMode == "lobby" then
			refresh()
		end
		while true do
			task.wait(TICK_SECONDS)
			local okTick, errTick = pcall(tick)
			if not okTick then
				warn("[Leaderboard] tick failed:", errTick)
			end
		end
	end)
end

return LeaderboardService
