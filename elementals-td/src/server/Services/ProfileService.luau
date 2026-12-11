--!nonstrict
-- ProfileService (alpha): gameplay statistics and settings only, no personal data.
--   * DataStore "ETD_Profiles_<env>" key "u_<userId>" (env from workspace attribute DataEnv).
--   * Session lock inside the record: lock = { jobId, time }; another server's lock is honoured
--     until it is older than 30 minutes (stale). Saves never overwrite another server's lock.
--   * Schema version + migrations; a record from a NEWER schema is loaded read-only.
--   * Retries with exponential backoff; autosave; BindToClose flush.
--   * Results inbox (REVIEW M1, docs/MULTIPLAYER.md §3): DataStore "ETD_Inbox_<env>" key
--     "inbox_<userId>". A server that does NOT hold a player's profile lock appends the result
--     there (UpdateAsync, matchId = idempotency key, bounded). Whichever server holds the lock
--     merges the inbox on load, every MERGE_SECONDS and on lobby join, saves the profile, and only
--     then removes the merged entries. lastMatchIds makes every merge idempotent.
--   * Rating-relevant stats (wins, bestPlacement, rankedMatches) only change for ranked results;
--     unranked matches (AI in the lineup, solo, survival) go to stats.unranked (O-4).
--   * Settings (SaveSettings / ProfileSettings) live in data.settings.
--   * Schema, migrations, sanitising and result application are pure code in
--     Shared/Logic/Progression (Track 9, schema v3: match history + lifetime stats; specs in
--     tests/specs/Progression.spec). This file keeps DataStores, locking, the inbox and lifecycle.
--   * ProfileSummary (stats + last matches) is pushed to the client only once Track 6 adds the
--     S2C remote "ProfileSummary" to Shared/Net/Remotes; until then nothing is sent.
--   * Without DataStore access (unpublished place / Studio without API access) everything
--     degrades to in-memory stores for the lifetime of the server.
--   * D-LB-ALPHA: ProfileService.onStats(fn) listeners (LeaderboardService) get a copy of the
--     stats after a load and after every SUCCESSFUL save by the lock holder (`saved` = true), so
--     leaderboards are written only from the server that holds the lock, only after the profile
--     itself is safe. isPersistent() says whether saves reach a DataStore at all.
local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Progression = require(Shared:WaitForChild("Logic"):WaitForChild("Progression"))
local Remotes = require(Shared:WaitForChild("Net"):WaitForChild("Remotes"))

local Util = require(script.Parent.Util)
local Net = require(script.Parent.Net)
local SecurityService = require(script.Parent.SecurityService)

local ProfileService = {}

local LOCK_STALE_SECONDS = 30 * 60
local LOCK_WAIT_ATTEMPTS = 6 -- x 5 s: covers a lobby->match teleport releasing the lock late
local AUTOSAVE_SECONDS = 120
local MERGE_SECONDS = 60
local INBOX_MAX = 32 -- newest entries kept per user; merges run every minute, so this is never reached in practice
assert(Progression.RING_SIZE > INBOX_MAX, "lastMatchIds ring must be larger than the inbox bound")

local store = nil
local inboxStore = nil
local memoryOnly = false
local ready = false
local memoryStore: { [string]: any } = {} -- used when memoryOnly
local memoryInbox: { [string]: any } = {} -- used when memoryOnly
local jobId = if game.JobId ~= "" then game.JobId else "studio"

type Profile = {
	userId: number,
	data: any?,
	loading: boolean,
	loaded: boolean, -- data is the player's real record (not the fallback defaults after a failed load)
	readOnly: boolean,
	removed: boolean,
	released: boolean,
	saving: boolean,
	merging: boolean,
	pending: { any }, -- results that arrived before the load finished
	unsaved: { any }, -- { matchId, info } applied directly since the last successful save (QA F-m16)
}
local profiles: { [number]: Profile } = {}

-- Inbox writes that failed after all retries; retried every MERGE_SECONDS and at shutdown.
local inboxRetry: { { userId: number, matchId: string, info: any } } = {}
local inboxOutstanding = 0
local closeHooks: { () -> () } = {}
local closing = false -- BindToClose started
local statsListeners: { (number, any, boolean) -> () } = {}

-- D-LB-ALPHA: hands each listener its own copy of `stats`; never yields or throws into the caller.
local function notifyStats(userId: number, stats: any, saved: boolean)
	if type(stats) ~= "table" then
		return
	end
	for _, fn in statsListeners do
		local copy = Util.deepCopy(stats)
		task.spawn(function()
			local ok, err = pcall(fn, userId, copy, saved)
			if not ok then
				warn("[Profile] stats listener failed for", userId, err)
			end
		end)
	end
end

-- Schema template / migrations / sanitising: Shared/Logic/Progression (pure, spec-tested).
local defaultData = Progression.defaultData
local migrate = Progression.migrate

local function key(userId: number): string
	return "u_" .. tostring(userId)
end

local function inboxKey(userId: number): string
	return "inbox_" .. tostring(userId)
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

-- True when this server holds the player's profile lock and may write the profile directly.
local function ownsLock(prof: Profile?): boolean
	return prof ~= nil and prof.data ~= nil and not prof.loading and not prof.readOnly and not prof.released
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
				if Progression.isNewer(old) then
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

local queueInbox: (userId: number, matchId: string, info: any) -> () -- defined with the inbox below

-- Saves are serialised per profile, so a slow autosave can never land after the releasing save
-- and re-lock the record (that would block the player's next server for 30 minutes).
local function save(userId: number, release: boolean): boolean
	local prof = profiles[userId]
	if not prof or not prof.data or prof.readOnly or prof.released then
		return false
	end
	while prof.saving do
		task.wait(0.1)
	end
	if prof.released or prof.readOnly then
		return false
	end
	prof.saving = true
	if release then
		prof.released = true -- from here on no other save may run for this profile object
	end
	local snapshot = Util.deepCopy(prof.data)
	local included = #prof.unsaved -- results contained in this snapshot
	if memoryOnly then
		snapshot.lock = nil
		memoryStore[key(userId)] = snapshot
		prof.unsaved = {}
		prof.saving = false
		notifyStats(userId, snapshot.stats, true) -- LeaderboardService never writes while memory-only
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
	prof.saving = false
	if ok and not lost then
		for _ = 1, included do
			table.remove(prof.unsaved, 1)
		end
		notifyStats(userId, snapshot.stats, true)
	elseif lost or release then
		-- Lost lock, or the final (releasing) save failed: no later save of this profile object
		-- will run. Results applied here since the last good save go to the inbox, where the
		-- server holding the profile merges them (idempotent via lastMatchIds) (QA F-m16).
		local list = prof.unsaved
		prof.unsaved = {}
		for _, r in list do
			queueInbox(userId, r.matchId, r.info)
		end
		if lost then
			warn("[Profile] lost session lock for", userId, "- other changes discarded,", #list, "result(s) re-queued to the inbox")
			prof.readOnly = true
		end
	end
	return ok and not lost
end

-- ===== Results ==============================================================================

-- Idempotent per matchId (lastMatchIds); stats rules per mode, history and lifetime stats live in
-- Progression.applyResult. `at` = when the result happened (inbox entries carry their own time).
local function applyResult(data: any, matchId: string, info: any, at: number?): boolean
	return Progression.applyResult(data, matchId, info, at or os.time())
end

-- Client view of a profile: stats + last matches (Progression.summary). nil until really loaded.
function ProfileService.getSummary(userId: number): any?
	local prof = profiles[userId]
	return if prof and prof.data and prof.loaded then Progression.summary(prof.data) else nil
end

-- Pushes the summary to the player. Inert until Track 6 adds S2C "ProfileSummary" to Remotes
-- (docs/alpha/09_profiles.md, request R1); never throws.
local function sendSummary(userId: number)
	if not Remotes.S2C.ProfileSummary then
		return
	end
	local player = Players:GetPlayerByUserId(userId)
	local summary = ProfileService.getSummary(userId)
	if player and summary then
		local ok, err = pcall(Net.send, "ProfileSummary", player, summary)
		if not ok then
			warn("[Profile] ProfileSummary failed for", userId, err)
		end
	end
end

-- Appends one result to the player's inbox (idempotent per matchId, bounded). Yields.
local function inboxAppend(userId: number, matchId: string, info: any): boolean
	local entry = { id = matchId, info = info, t = os.time() }
	if memoryOnly then
		local box = memoryInbox[inboxKey(userId)] or { entries = {} }
		for _, e in box.entries do
			if e.id == matchId then
				return true
			end
		end
		table.insert(box.entries, entry)
		while #box.entries > INBOX_MAX do
			table.remove(box.entries, 1)
		end
		memoryInbox[inboxKey(userId)] = box
		return true
	end
	local ok = Util.retry("Inbox.append", 4, function()
		inboxStore:UpdateAsync(inboxKey(userId), function(old)
			local box = if type(old) == "table" and type(old.entries) == "table" then old else { v = 1, entries = {} }
			for _, e in box.entries do
				if type(e) == "table" and e.id == matchId then
					return nil -- already there (retry after a lost response)
				end
			end
			table.insert(box.entries, entry)
			while #box.entries > INBOX_MAX do
				warn("[Inbox] dropping oldest unmerged result for", userId)
				table.remove(box.entries, 1)
			end
			return box
		end)
	end)
	return ok
end

queueInbox = function(userId: number, matchId: string, info: any)
	inboxOutstanding += 1
	task.spawn(function()
		waitReady()
		local ok = inboxAppend(userId, matchId, info)
		if not ok then
			warn("[Inbox] append failed, will retry:", userId, matchId)
			table.insert(inboxRetry, { userId = userId, matchId = matchId, info = info })
		end
		inboxOutstanding -= 1
	end)
end

local function readInbox(userId: number): { any }
	if memoryOnly then
		local box = memoryInbox[inboxKey(userId)]
		return if box then Util.deepCopy(box.entries) else {}
	end
	local ok, value = Util.retry("Inbox.read", 3, function()
		return inboxStore:GetAsync(inboxKey(userId))
	end)
	if ok and type(value) == "table" and type(value.entries) == "table" then
		return value.entries
	end
	return {}
end

local function removeFromInbox(userId: number, ids: { [string]: boolean })
	if memoryOnly then
		local box = memoryInbox[inboxKey(userId)]
		if box then
			for i = #box.entries, 1, -1 do
				if ids[box.entries[i].id] then
					table.remove(box.entries, i)
				end
			end
		end
		return
	end
	Util.retry("Inbox.remove", 4, function()
		inboxStore:UpdateAsync(inboxKey(userId), function(old)
			if type(old) ~= "table" or type(old.entries) ~= "table" then
				return nil
			end
			local keep = {}
			for _, e in old.entries do
				if not (type(e) == "table" and ids[e.id]) then
					table.insert(keep, e)
				end
			end
			if #keep == #old.entries then
				return nil
			end
			old.entries = keep
			return old
		end)
	end)
end

-- Merges the player's inbox into the profile this server owns. Order matters for crash safety:
-- apply -> save profile -> remove entries. A crash in between leaves entries that the next merge
-- skips through lastMatchIds. Yields.
function ProfileService.mergeInbox(userId: number)
	local prof = profiles[userId]
	if not ownsLock(prof) or prof.merging then
		return
	end
	prof.merging = true
	local ok, err = pcall(function()
		local entries = readInbox(userId)
		if #entries == 0 or profiles[userId] ~= prof or not ownsLock(prof) then
			return
		end
		local seen: { [string]: boolean } = {}
		local applied = false
		for _, e in entries do
			if type(e) == "table" and type(e.id) == "string" then
				seen[e.id] = true
				if applyResult(prof.data, e.id, e.info, tonumber(e.t)) then
					applied = true
				end
			end
		end
		local saved = true
		if applied then
			saved = save(userId, false)
			sendSummary(userId)
		end
		if saved and next(seen) then
			removeFromInbox(userId, seen)
		end
	end)
	prof.merging = false
	if not ok then
		warn("[Inbox] merge failed for", userId, err)
	end
end

-- Records one human's final result exactly once (MatchService calls this once per player per
-- match, as soon as that player's placement is final). Direct write only while this server owns
-- the profile lock; otherwise the result goes to the player's inbox.
function ProfileService.recordMatch(userId: number, matchId: string, info: any)
	local prof = profiles[userId]
	if prof and prof.loading then
		table.insert(prof.pending, { matchId = matchId, info = info })
		return
	end
	if ownsLock(prof) then
		if applyResult(prof.data, matchId, info) then
			table.insert(prof.unsaved, { matchId = matchId, info = info })
			task.spawn(save, userId, false)
			sendSummary(userId)
		end
		return
	end
	queueInbox(userId, matchId, info)
end

-- Read-only copy of a player's stats (nil until loaded).
function ProfileService.getStats(userId: number): any?
	local prof = profiles[userId]
	return if prof and prof.data then Util.deepCopy(prof.data.stats) else nil
end

-- ===== Settings =============================================================================

local function sendSettings(player: Player, prof: Profile)
	if prof.data and type(prof.data.settings) == "table" then
		Net.send("ProfileSettings", player, Util.deepCopy(prof.data.settings))
	end
end

-- values already validated by SecurityService (subset of the five keys, volumes clamped).
local function onSaveSettings(player: Player, values: any)
	local prof = profiles[player.UserId]
	if not prof or not prof.data then
		return -- still loading: the client resends on its next change
	end
	local s = prof.data.settings
	for k, v in values do
		if s[k] ~= nil and type(s[k]) == type(v) then
			s[k] = v
		end
	end
	-- Persisted by the next autosave / on leave; settings are not worth an extra write each time.
end

-- ===== Lifecycle ============================================================================

local function onPlayerAdded(player: Player)
	local userId = player.UserId
	local existing = profiles[userId]
	if existing then
		if not (existing.released or existing.removed) then
			return -- already loaded for this session
		end
		-- Fast rejoin to the same server while the old session is still being flushed: wait for it,
		-- then load afresh (the lock was just released).
		local deadline = os.clock() + 30
		while profiles[userId] == existing and os.clock() < deadline do
			task.wait(0.2)
		end
		if profiles[userId] ~= nil or player.Parent ~= Players then
			return
		end
	end
	local prof: Profile = {
		userId = userId,
		data = nil,
		loading = true,
		loaded = false,
		readOnly = false,
		removed = false,
		released = false,
		saving = false,
		merging = false,
		pending = {},
		unsaved = {},
	}
	profiles[userId] = prof
	waitReady()
	local data, extra = acquire(userId)
	prof.loading = false
	local loaded = data ~= nil
	prof.loaded = loaded
	if not data then
		warn("[Profile] could not load", userId, extra, "- stats go to the inbox this session")
		prof.data = defaultData()
		prof.readOnly = true
	else
		prof.data = data
		prof.readOnly = extra == true
	end
	local pending = prof.pending
	prof.pending = {}
	if prof.readOnly then
		-- Cannot write the profile here: keep the results safe in the inbox instead.
		for _, r in pending do
			queueInbox(userId, r.matchId, r.info)
		end
	else
		for _, r in pending do
			if applyResult(prof.data, r.matchId, r.info) then
				table.insert(prof.unsaved, r)
			end
		end
	end
	if prof.removed or closing then
		-- Player left (or the server started shutting down) while loading: flush and release
		-- immediately, so the next server does not wait for a stale lock (QA F-m17).
		save(userId, true)
		if profiles[userId] == prof then
			profiles[userId] = nil
		end
		return
	end
	if loaded and player.Parent == Players then
		sendSettings(player, prof)
		sendSummary(userId)
		notifyStats(userId, prof.data.stats, false)
	end
	if not prof.readOnly then
		if #pending > 0 then
			save(userId, false)
		end
		ProfileService.mergeInbox(userId)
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
	if profiles[player.UserId] == prof then
		profiles[player.UserId] = nil
	end
end

-- D-LB-ALPHA: fn(userId, statsCopy, saved) after a load (saved = false) and after every successful
-- save of a profile this server holds the lock for (saved = true). Runs in its own thread.
function ProfileService.onStats(fn: (number, any, boolean) -> ())
	table.insert(statsListeners, fn)
end

-- True once start() decided the storage mode; false until then.
function ProfileService.isReady(): boolean
	return ready
end

-- True when profiles are saved to a DataStore (false while memory-only: no DataEnv on a live
-- server, or no DataStore access in Studio). Only meaningful once isReady().
function ProfileService.isPersistent(): boolean
	return ready and not memoryOnly
end

-- True while this server holds the player's profile lock (may write the profile directly).
function ProfileService.holdsLock(userId: number): boolean
	return ownsLock(profiles[userId])
end

-- Lets other services flush their own work (e.g. MatchService recording aborted matches) before
-- the shutdown wait below starts counting outstanding writes.
function ProfileService.addCloseHook(fn: () -> ())
	table.insert(closeHooks, fn)
end

function ProfileService.start()
	task.spawn(function()
		local env = Util.dataEnv()
		if not Util.isStudio and not Util.dataEnvConfigured() then
			-- QA F-m19: never write live player data into a guessed environment's stores.
			memoryOnly = true
			warn("[Profile] DataEnv not configured on a live server: profiles and inbox are in-memory only (nothing is saved)")
			ready = true
			return
		end
		local ok, err = pcall(function()
			store = DataStoreService:GetDataStore("ETD_Profiles_" .. env)
			inboxStore = DataStoreService:GetDataStore("ETD_Inbox_" .. env)
			store:GetAsync("probe") -- fails fast in Studio without API access / unpublished place
		end)
		if not ok then
			memoryOnly = true
			warn("[Profile] DataStore unavailable, using in-memory profiles and inbox:", err)
		end
		ready = true
	end)

	SecurityService.on("SaveSettings", onSaveSettings)

	Players.PlayerAdded:Connect(onPlayerAdded)
	Players.PlayerRemoving:Connect(onPlayerRemoving)
	for _, p in Players:GetPlayers() do
		task.spawn(onPlayerAdded, p)
	end

	-- Autosave.
	task.spawn(function()
		while true do
			task.wait(AUTOSAVE_SECONDS)
			for userId, prof in profiles do
				if ownsLock(prof) then
					task.spawn(save, userId, false)
				end
			end
		end
	end)

	-- Inbox merge for every profile this server owns + retry of failed inbox writes.
	task.spawn(function()
		while true do
			task.wait(MERGE_SECONDS)
			for userId, prof in profiles do
				if ownsLock(prof) then
					task.spawn(ProfileService.mergeInbox, userId)
				end
			end
			local list = inboxRetry
			inboxRetry = {}
			for _, r in list do
				queueInbox(r.userId, r.matchId, r.info)
			end
		end
	end)

	game:BindToClose(function()
		closing = true
		for _, fn in closeHooks do
			pcall(fn)
		end
		local deadline = os.clock() + 25
		local outstanding = 0
		for userId, prof in profiles do
			if ownsLock(prof) then
				outstanding += 1
				task.spawn(function()
					pcall(save, userId, true)
					outstanding -= 1
				end)
			elseif prof.loading then
				-- Still loading (QA F-m17): onPlayerAdded sees `closing` once acquire() returns and
				-- releases the fresh lock (after applying any pending results). Wait for that too.
				prof.removed = true
				outstanding += 1
				task.spawn(function()
					while profiles[userId] == prof and os.clock() < deadline do
						task.wait(0.1)
					end
					outstanding -= 1
				end)
			end
		end
		local retries = inboxRetry
		inboxRetry = {}
		for _, r in retries do
			queueInbox(r.userId, r.matchId, r.info)
		end
		while (outstanding > 0 or inboxOutstanding > 0) and os.clock() < deadline do
			task.wait(0.1)
		end
	end)
end

return ProfileService
