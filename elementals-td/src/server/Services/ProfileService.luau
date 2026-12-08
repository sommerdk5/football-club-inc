--!nonstrict
-- ProfileService (alpha): gameplay statistics only, no personal data.
--   * DataStore "ETD_Profiles_<env>" (env from workspace attribute DataEnv, default "dev").
--   * Session lock inside the record: lock = { jobId, time }; another server's lock is honoured
--     until it is older than 30 minutes (stale). Saves never overwrite another server's lock.
--   * Schema version + migrations; a record from a NEWER schema is loaded read-only.
--   * Retries with exponential backoff; autosave; BindToClose flush.
--   * Match results are idempotent per matchId (lastMatchIds ring buffer of 20).
--   * Without DataStore access (unpublished place / Studio without API access) everything
--     degrades to an in-memory store for the lifetime of the server.
local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")

local Util = require(script.Parent.Util)

local ProfileService = {}

local SCHEMA_VERSION = 1
local LOCK_STALE_SECONDS = 30 * 60
local LOCK_WAIT_ATTEMPTS = 6 -- x 5 s: covers a lobby->match teleport releasing the lock late
local AUTOSAVE_SECONDS = 120
local RING_SIZE = 20
local ELEMENTS = { "Fire", "Water", "Earth", "Air" }

local store = nil
local memoryOnly = false
local ready = false
local memoryStore: { [string]: any } = {} -- used when memoryOnly
local jobId = if game.JobId ~= "" then game.JobId else "studio"

type Profile = {
	userId: number,
	data: any?,
	loading: boolean,
	readOnly: boolean,
	removed: boolean,
	pending: { any }, -- results that arrived before the load finished
}
local profiles: { [number]: Profile } = {}

local function defaultData(): any
	local fav = {}
	for _, e in ELEMENTS do
		fav[e] = 0
	end
	return {
		version = SCHEMA_VERSION,
		stats = {
			matchesPlayed = 0,
			wins = 0,
			bestPlacement = 0, -- 0 = none yet
			kills = 0,
			monstersSent = 0,
			favouriteElement = fav, -- towers built per element
			survivalBestWave = 0,
		},
		lastMatchIds = {},
	}
end

-- Fill missing / wrongly typed fields from the template (keeps unknown extra fields).
local function reconcile(data: any, template: any)
	for k, v in template do
		if type(v) == "table" then
			if type(data[k]) ~= "table" then
				data[k] = Util.deepCopy(v)
			else
				reconcile(data[k], v)
			end
		elseif type(data[k]) ~= type(v) then
			data[k] = v
		end
	end
end

-- MIGRATIONS[v] upgrades a record from version v to v + 1.
local MIGRATIONS: { [number]: (any) -> any } = {
	[0] = function(data)
		return data -- pre-release records: reconcile() fills the v1 fields
	end,
}

local function migrate(old: any): any
	local data = if type(old) == "table" then old else defaultData()
	local v = tonumber(data.version) or 0
	while v < SCHEMA_VERSION do
		local f = MIGRATIONS[v]
		if f then
			data = f(data)
		end
		v += 1
	end
	data.version = SCHEMA_VERSION
	reconcile(data, defaultData())
	return data
end

local function key(userId: number): string
	return "u_" .. tostring(userId)
end

local function lockedByOther(old: any): boolean
	if type(old) ~= "table" or type(old.lock) ~= "table" then
		return false
	end
	local l = old.lock
	return l.jobId ~= jobId and type(l.time) == "number" and os.time() - l.time < LOCK_STALE_SECONDS
end

local function waitReady()
	while not ready do
		task.wait(0.2)
	end
end

-- ===== Load / save ==========================================================================

-- Returns (data, readOnly) or (nil, reason).
local function acquire(userId: number): (any?, any)
	if memoryOnly then
		return migrate(Util.deepCopy(memoryStore[key(userId)])), false
	end
	for _ = 1, LOCK_WAIT_ATTEMPTS do
		local result, wasLocked, newer = nil, false, false
		local ok = Util.retry("Profile.load", 4, function()
			store:UpdateAsync(key(userId), function(old)
				-- The transform may run more than once: reset outputs every time.
				result, wasLocked, newer = nil, false, false
				if type(old) == "table" and (tonumber(old.version) or 0) > SCHEMA_VERSION then
					newer = true
					result = old
					return nil -- never downgrade a record written by a newer server
				end
				if lockedByOther(old) then
					wasLocked = true
					return nil
				end
				local data = migrate(old)
				data.lock = { jobId = jobId, time = os.time() }
				result = data
				return data
			end)
		end)
		if not ok then
			return nil, "datastore"
		end
		if newer then
			return result, true
		end
		if not wasLocked then
			return result, false
		end
		task.wait(5)
	end
	return nil, "locked"
end

local function save(userId: number, release: boolean): boolean
	local prof = profiles[userId]
	if not prof or not prof.data or prof.readOnly then
		return false
	end
	local snapshot = Util.deepCopy(prof.data)
	if memoryOnly then
		snapshot.lock = nil
		memoryStore[key(userId)] = snapshot
		return true
	end
	local lost = false
	local ok = Util.retry("Profile.save", 5, function()
		store:UpdateAsync(key(userId), function(old)
			lost = false
			if lockedByOther(old) then
				lost = true -- our lock went stale and another server took over: do not overwrite
				return nil
			end
			local data = Util.deepCopy(snapshot)
			data.lock = if release then nil else { jobId = jobId, time = os.time() }
			return data
		end)
	end)
	if lost then
		warn("[Profile] lost session lock for", userId, "- in-memory changes discarded")
		prof.readOnly = true
	end
	return ok and not lost
end

-- ===== Results ==============================================================================

-- info = { placement, kills, monstersSent, wavesSurvived, mode, elements = {Fire=n,...} }
local function applyResult(data: any, matchId: string, info: any): boolean
	if table.find(data.lastMatchIds, matchId) then
		return false -- already recorded (idempotent)
	end
	table.insert(data.lastMatchIds, matchId)
	while #data.lastMatchIds > RING_SIZE do
		table.remove(data.lastMatchIds, 1)
	end
	local s = data.stats
	s.matchesPlayed += 1
	local placement = tonumber(info.placement)
	if info.mode ~= "survival" and placement then
		if placement == 1 then
			s.wins += 1
		end
		if s.bestPlacement == 0 or placement < s.bestPlacement then
			s.bestPlacement = placement
		end
	end
	s.kills += math.max(0, tonumber(info.kills) or 0)
	s.monstersSent += math.max(0, tonumber(info.monstersSent) or 0)
	if info.mode == "survival" then
		s.survivalBestWave = math.max(s.survivalBestWave, tonumber(info.wavesSurvived) or 0)
	end
	if type(info.elements) == "table" then
		for _, e in ELEMENTS do
			s.favouriteElement[e] += math.max(0, tonumber(info.elements[e]) or 0)
		end
	end
	return true
end

-- Applies a result for a player whose profile is not loaded on this server (e.g. disconnected
-- and forfeited). Skipped if another live server holds their lock (that server would overwrite).
local function applyOffline(userId: number, matchId: string, info: any)
	if memoryOnly then
		local data = migrate(Util.deepCopy(memoryStore[key(userId)]))
		applyResult(data, matchId, info)
		memoryStore[key(userId)] = data
		return
	end
	Util.retry("Profile.offline", 3, function()
		store:UpdateAsync(key(userId), function(old)
			if type(old) == "table" and (tonumber(old.version) or 0) > SCHEMA_VERSION then
				return nil
			end
			if lockedByOther(old) then
				return nil
			end
			local data = migrate(old)
			if not applyResult(data, matchId, info) then
				return nil
			end
			return data
		end)
	end)
end

function ProfileService.recordMatch(userId: number, matchId: string, info: any)
	local prof = profiles[userId]
	if prof and prof.loading then
		table.insert(prof.pending, { matchId = matchId, info = info })
		return
	end
	if prof and prof.data then
		if applyResult(prof.data, matchId, info) then
			task.spawn(save, userId, false)
		end
		return
	end
	task.spawn(function()
		waitReady()
		applyOffline(userId, matchId, info)
	end)
end

-- Read-only copy of a player's stats (nil until loaded).
function ProfileService.getStats(userId: number): any?
	local prof = profiles[userId]
	return if prof and prof.data then Util.deepCopy(prof.data.stats) else nil
end

-- ===== Lifecycle ============================================================================

local function onPlayerAdded(player: Player)
	local userId = player.UserId
	if profiles[userId] then
		return
	end
	local prof: Profile = { userId = userId, data = nil, loading = true, readOnly = false, removed = false, pending = {} }
	profiles[userId] = prof
	waitReady()
	local data, extra = acquire(userId)
	prof.loading = false
	if not data then
		warn("[Profile] could not load", userId, extra, "- stats will not be saved this session")
		prof.data = defaultData()
		prof.readOnly = true
	else
		prof.data = data
		prof.readOnly = extra == true
	end
	local hadPending = #prof.pending > 0
	for _, r in prof.pending do
		applyResult(prof.data, r.matchId, r.info)
	end
	prof.pending = {}
	if prof.removed then
		-- Player left while loading: flush and release immediately.
		save(userId, true)
		profiles[userId] = nil
	elseif hadPending then
		task.spawn(save, userId, false)
	end
end

local function onPlayerRemoving(player: Player)
	local prof = profiles[player.UserId]
	if not prof then
		return
	end
	if prof.loading then
		prof.removed = true
		return
	end
	save(player.UserId, true)
	profiles[player.UserId] = nil
end

function ProfileService.start()
	task.spawn(function()
		local name = "ETD_Profiles_" .. Util.dataEnv()
		local ok, err = pcall(function()
			store = DataStoreService:GetDataStore(name)
			store:GetAsync("probe") -- fails fast in Studio without API access / unpublished place
		end)
		if not ok then
			memoryOnly = true
			warn("[Profile] DataStore unavailable, using in-memory profiles:", err)
		end
		ready = true
	end)

	Players.PlayerAdded:Connect(onPlayerAdded)
	Players.PlayerRemoving:Connect(onPlayerRemoving)
	for _, p in Players:GetPlayers() do
		task.spawn(onPlayerAdded, p)
	end

	task.spawn(function()
		while true do
			task.wait(AUTOSAVE_SECONDS)
			for userId, prof in profiles do
				if prof.data and not prof.loading then
					task.spawn(save, userId, false)
				end
			end
		end
	end)

	game:BindToClose(function()
		local outstanding = 0
		for userId, prof in profiles do
			if prof.data and not prof.loading then
				outstanding += 1
				task.spawn(function()
					pcall(save, userId, true)
					outstanding -= 1
				end)
			end
		end
		local deadline = os.clock() + 25
		while outstanding > 0 and os.clock() < deadline do
			task.wait(0.1)
		end
	end)
end

return ProfileService
