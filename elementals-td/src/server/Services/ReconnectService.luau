--!nonstrict
-- ReconnectService: MemoryStore bookkeeping + every TeleportService call.
--   * "ETD_Reconnect_<env>"  userId          -> { matchId, accessCode, expires }   TTL reconnectSeconds+30
--   * "ETD_MatchCfg_<env>"   privateServerId -> match config written by the lobby  TTL 1 h
--     (the match server reads its roster from here, keyed by game.PrivateServerId, so it never has
--     to trust client-relayed teleport data; teleport data is only a fallback).
--   * Lobby servers: a joining player with a live reconnect entry is teleported back to the match.
--   * Teleports retry (max 3) on TeleportInitFailed / call errors, then run a fallback.
-- Every MemoryStore / Teleport call is pcall'd. None of this works in Studio (in-process matches).
local Players = game:GetService("Players")
local MemoryStoreService = game:GetService("MemoryStoreService")
local TeleportService = game:GetService("TeleportService")
local HttpService = game:GetService("HttpService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Net = require(script.Parent.Net)
local Util = require(script.Parent.Util)

local ReconnectService = {}

local ENTRY_TTL = Config.Match.reconnectSeconds + 30
local CONFIG_TTL = 3600
local MAX_TELEPORT_ATTEMPTS = 3
-- A teleport that neither failed nor removed the player within this time is treated as over, so
-- a silently stuck teleport can never mark a lobby player "busy" forever.
local PENDING_TIMEOUT = 45
local RETRYABLE = {
	[Enum.TeleportResult.Failure] = true,
	[Enum.TeleportResult.Flooded] = true,
}

local entries = nil -- MemoryStoreSortedMap
local configs = nil -- MemoryStoreSortedMap
local started = false

type PendingTeleport = {
	placeId: number,
	options: TeleportOptions?,
	attempts: number,
	onFail: ((Player, string) -> ())?,
}
local pending: { [Player]: PendingTeleport } = {}

-- ===== MemoryStore ===========================================================================

local function ensureMaps(): boolean
	if entries and configs then
		return true
	end
	local ok, err = pcall(function()
		local env = Util.dataEnv()
		entries = MemoryStoreService:GetSortedMap("ETD_Reconnect_" .. env)
		configs = MemoryStoreService:GetSortedMap("ETD_MatchCfg_" .. env)
	end)
	if not ok then
		warn("[Reconnect] MemoryStore unavailable:", err)
	end
	return ok
end

function ReconnectService.setEntry(userId: number, matchId: string, accessCode: string, graceSeconds: number)
	if not ensureMaps() then
		return
	end
	local value = { matchId = matchId, accessCode = accessCode, expires = os.time() + graceSeconds }
	task.spawn(Util.retry, "Reconnect.set", 3, function()
		entries:SetAsync(tostring(userId), value, ENTRY_TTL)
	end)
end

function ReconnectService.clearEntry(userId: number)
	if not ensureMaps() then
		return
	end
	task.spawn(Util.retry, "Reconnect.clear", 3, function()
		entries:RemoveAsync(tostring(userId))
	end)
end

local function getEntry(userId: number): any?
	if not ensureMaps() then
		return nil
	end
	local ok, value = Util.retry("Reconnect.get", 2, function()
		return entries:GetAsync(tostring(userId))
	end)
	if ok and type(value) == "table" and type(value.accessCode) == "string" and type(value.expires) == "number" then
		return value
	end
	return nil
end

function ReconnectService.storeMatchConfig(privateServerId: string, cfg: any): boolean
	if not ensureMaps() then
		return false
	end
	local ok = Util.retry("Reconnect.storeCfg", 3, function()
		configs:SetAsync(privateServerId, cfg, CONFIG_TTL)
	end)
	return ok
end

-- Marks a reserved server's config as finished. A reserved server can be restarted with the same
-- access code (e.g. a reconnecting player after the old instance shut down); the fresh instance
-- then sees `closed` and sends everyone to a lobby instead of replaying the match under the same
-- matchId (which the profiles would ignore as already recorded).
function ReconnectService.markMatchClosed(privateServerId: string)
	if privateServerId == "" or not ensureMaps() then
		return
	end
	Util.retry("Reconnect.closeCfg", 3, function()
		configs:UpdateAsync(privateServerId, function(old)
			if type(old) ~= "table" then
				return { closed = true }
			end
			old.closed = true
			return old
		end, CONFIG_TTL)
	end)
end

-- Marks a reserved server's config as started (QA F-m5). If the instance crashes (no close hook,
-- so `closed` is never written), a restart with the same access code sees `startedAt` and sends
-- everyone to a lobby instead of replaying the match under the same matchId with only the
-- reconnecting player present.
function ReconnectService.markMatchStarted(privateServerId: string)
	if privateServerId == "" or not ensureMaps() then
		return
	end
	Util.retry("Reconnect.startCfg", 3, function()
		configs:UpdateAsync(privateServerId, function(old)
			if type(old) ~= "table" then
				return { startedAt = os.time() }
			end
			old.startedAt = old.startedAt or os.time()
			return old
		end, CONFIG_TTL)
	end)
end

-- Called by the match server; retries a few times because the lobby writes it just before
-- teleporting.
function ReconnectService.readMatchConfig(privateServerId: string): any?
	if not ensureMaps() then
		return nil
	end
	for _ = 1, 5 do
		local ok, value = pcall(function()
			return configs:GetAsync(privateServerId)
		end)
		if ok and type(value) == "table" then
			return value
		end
		task.wait(2)
	end
	return nil
end

-- ===== Teleports ============================================================================

local function fail(player: Player, reason: string)
	local rec = pending[player]
	pending[player] = nil
	warn(string.format("[Reconnect] teleport failed for %d: %s", player.UserId, reason))
	if rec and rec.onFail then
		task.spawn(rec.onFail, player, reason)
	end
end

local function attempt(players: { Player }, placeId: number, options: TeleportOptions?): (boolean, string?)
	local lastErr = nil
	for i = 1, MAX_TELEPORT_ATTEMPTS do
		local present = {}
		for _, p in players do
			if p.Parent == Players then
				table.insert(present, p)
			end
		end
		if #present == 0 then
			return true, nil -- nobody left to move
		end
		local ok, err = pcall(function()
			return TeleportService:TeleportAsync(placeId, present, options)
		end)
		if ok then
			return true, nil
		end
		lastErr = tostring(err)
		warn(string.format("[Reconnect] TeleportAsync attempt %d failed: %s", i, lastErr))
		if i < MAX_TELEPORT_ATTEMPTS then
			task.wait(2 ^ i)
		end
	end
	return false, lastErr
end

-- Teleports `players` (yields). onFail(player, reason) runs for each player that could not be
-- moved after all retries (including asynchronous TeleportInitFailed failures).
function ReconnectService.teleport(players: { Player }, placeId: number, options: TeleportOptions?, onFail: ((Player, string) -> ())?): boolean
	for _, p in players do
		local rec = { placeId = placeId, options = options, attempts = 1, onFail = onFail }
		pending[p] = rec
		task.delay(PENDING_TIMEOUT, function()
			if pending[p] == rec then
				pending[p] = nil
			end
		end)
	end
	local ok, err = attempt(players, placeId, options)
	if not ok then
		for _, p in players do
			if pending[p] then
				fail(p, err or "teleport error")
			end
		end
	end
	return ok
end

local function onInitFailed(player: Player, result: Enum.TeleportResult, message: string, placeId: number, options: TeleportOptions?)
	local rec = pending[player]
	if not rec then
		return
	end
	if RETRYABLE[result] and rec.attempts < MAX_TELEPORT_ATTEMPTS then
		rec.attempts += 1
		task.delay(2 ^ rec.attempts, function()
			if player.Parent ~= Players or pending[player] ~= rec then
				return
			end
			local ok, err = pcall(function()
				return TeleportService:TeleportAsync(rec.placeId, { player }, rec.options or options)
			end)
			if not ok then
				fail(player, tostring(err))
			end
		end)
	else
		fail(player, tostring(result) .. " " .. tostring(message))
	end
end

-- Lobby -> fresh reserved match server. opts = { kind, bots = { difficulty... }, minParticipants }.
-- Yields. Returns (ok, reason).
function ReconnectService.launchMatch(players: { Player }, opts: any, onFail: ((Player, string) -> ())?): (boolean, string?)
	local ok, accessCode, privateServerId = Util.retry("Reconnect.reserve", 3, function()
		return TeleportService:ReserveServer(game.PlaceId)
	end)
	if not ok or type(accessCode) ~= "string" then
		return false, "RESERVE_FAILED"
	end
	-- ReserveServer yielded: players who quit the game meanwhile are not put on the roster (they
	-- would only become absent players who forfeit). If that breaks the lineup, abort.
	local present = {}
	for _, p in players do
		if p.Parent == Players then
			table.insert(present, p)
		end
	end
	local bots = if type(opts.bots) == "table" then opts.bots else {}
	if #present == 0 or #present + #bots < (opts.minParticipants or 1) then
		return false, "LINEUP_CHANGED"
	end
	local matchId = HttpService:GenerateGUID(false)
	local roster, ids = {}, {}
	for _, p in present do
		table.insert(roster, { userId = p.UserId, name = p.DisplayName })
		table.insert(ids, p.UserId)
	end
	local cfg = {
		matchId = matchId,
		accessCode = accessCode,
		roster = roster,
		mode = opts.kind,
		bots = bots,
		unranked = opts.unranked == true, -- D-PRIVATE-UNRANKED
	}
	if type(privateServerId) == "string" and privateServerId ~= "" then
		ReconnectService.storeMatchConfig(privateServerId, cfg)
	end
	for _, p in present do
		-- Covers a client crash during the teleport; the match server clears it on arrival.
		ReconnectService.setEntry(p.UserId, matchId, accessCode, Config.Match.reconnectSeconds)
	end
	local options = Instance.new("TeleportOptions")
	options.ReservedServerAccessCode = accessCode
	-- Client-relayed copy: the match server uses it only as a hint when MemoryStore fails, and
	-- never for roster membership (MatchService.fallbackConfig).
	options:SetTeleportData({ matchId = matchId, roster = ids, mode = opts.kind, bots = bots, unranked = opts.unranked == true })
	local function failed(player: Player, reason: string)
		ReconnectService.clearEntry(player.UserId)
		if onFail then
			onFail(player, reason)
		end
	end
	local sent = ReconnectService.teleport(present, game.PlaceId, options, failed)
	return sent, if sent then nil else "TELEPORT_FAILED"
end

-- Match server -> a public lobby server of the same place. If that fails, the player is
-- kicked with a friendly message: rejoining the experience lands them in a lobby anyway.
-- teleportData (optional) is a UX hint for the lobby, e.g. { autoJoin = true } for "New match".
function ReconnectService.toLobby(players: { Player }, teleportData: any?)
	local options = nil
	if teleportData ~= nil then
		local ok, made = pcall(function()
			local o = Instance.new("TeleportOptions")
			o:SetTeleportData(teleportData)
			return o
		end)
		options = if ok then made else nil
	end
	task.spawn(ReconnectService.teleport, players, game.PlaceId, options, function(player)
		if player.Parent == Players then
			player:Kick("Could not return to the lobby. Please rejoin Elementals TD.")
		end
	end)
end

-- ===== Lobby: send returning players back to their running match ============================

-- The match server writes the entry asynchronously when it sees the player leave. A player whose
-- old session was replaced by a fast rejoin (or whose disconnect the match server noticed late) can
-- reach the lobby before the entry exists, so the lobby looks again a few seconds later (QA F-m15).
local RECHECK_AT = { 0, 3, 8 } -- seconds after the player joined this lobby
-- Set by LobbyService: true while the player is launching into a new match from this lobby (box
-- start / solo), so a late-found entry never races that teleport.
local lobbyBusy: ((Player) -> boolean)? = nil

function ReconnectService.setLobbyBusyCheck(fn: (Player) -> boolean)
	lobbyBusy = fn
end

local function busyHere(player: Player): boolean
	return pending[player] ~= nil or (lobbyBusy ~= nil and lobbyBusy(player))
end

local function checkReturningPlayer(player: Player)
	local entry = nil
	local waited = 0
	for _, at in RECHECK_AT do
		if at > waited then
			task.wait(at - waited)
			waited = at
		end
		-- Gone, or already on the way to another match (started from this lobby meanwhile).
		if player.Parent ~= Players or busyHere(player) then
			return
		end
		entry = getEntry(player.UserId)
		if entry and entry.expires >= os.time() then
			break
		end
		entry = nil
	end
	if not entry or player.Parent ~= Players or busyHere(player) then
		return
	end
	Net.notify(player, "RECONNECTING_TO_MATCH")
	local options = Instance.new("TeleportOptions")
	options.ReservedServerAccessCode = entry.accessCode
	ReconnectService.teleport({ player }, game.PlaceId, options, function(p)
		ReconnectService.clearEntry(p.UserId)
		Net.notify(p, "RECONNECT_FAILED")
	end)
end

function ReconnectService.isTeleporting(player: Player): boolean
	return pending[player] ~= nil
end

-- serverMode: "lobby" | "match"
function ReconnectService.start(serverMode: string)
	if started then
		return
	end
	started = true
	if Util.isStudio then
		return -- Teleport/MemoryStore are not used in Studio (matches run in-process)
	end
	TeleportService.TeleportInitFailed:Connect(onInitFailed)
	Players.PlayerRemoving:Connect(function(player)
		pending[player] = nil
	end)
	if serverMode == "lobby" then
		Players.PlayerAdded:Connect(function(player)
			task.spawn(checkReturningPlayer, player)
		end)
		for _, p in Players:GetPlayers() do
			task.spawn(checkReturningPlayer, p)
		end
	end
end

return ReconnectService
