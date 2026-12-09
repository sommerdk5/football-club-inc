-- Client-side mirror of what the server sent. Never authoritative: it feeds rendering and
-- placement previews only. Other controllers subscribe with State.on(topic, fn).
--
-- Topics: "mode" (lobby|match), "lobby", "init", "state", "event" (ev), "tower" (ownerId),
--         "snapshot" (decoded, at), "results", "notify" (payload), "view" (playerId),
--         "target" (id|"ALL"), "build" (element?), "selection" (sel?), "rowMode" (bool),
--         "settings" (settings table, after the server's ProfileSettings)
--
-- Settings (saved in the profile): State.settings mirrors { musicVolume, sfxVolume, musicMuted,
-- sfxMuted, tutorialSeen }. State.saveSettings(partial) updates and sends SaveSettings
-- (debounced). For controllers that still use LocalPlayer attributes (MusicVolume, SfxVolume,
-- MusicMuted, SfxMuted, TutorialSeen) the attributes are kept in sync both ways.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Grid = require(Shared.Logic.Grid)
local Snapshot = require(Shared.Net.Snapshot)

local State = {}

State.mode = "lobby"
State.lobby = nil :: any
State.matchId = nil :: string?
State.you = nil :: string?
State.slots = {} :: { [string]: number }
State.slotOwner = {} :: { [number]: string }
State.order = {} :: { string }
State.players = {} :: { [string]: any } -- public state by id (never gold, Decision 39)
State.private = { gold = 0, income = 0, lives = 0 }
State.wave = 0
State.matchTime = 0
State.nextWave = {} :: { any }
State.towers = {} :: { [string]: { [number]: any } } -- owner -> cell index -> tower
State.grids = {} :: { [string]: any }
State.snapshots = {} :: { [number]: { any } } -- slot -> decoded monsters
State.snapshotAt = 0
State.viewing = nil :: string? -- inspected opponent (nil = my own board)
State.target = "ALL"
State.buildElement = nil :: string?
State.rowMode = false
State.selection = nil :: any -- { x, y } of my selected tower
State.eliminated = false
State.results = nil :: any
State.ranked = false -- O-4: this match counts for rank (all-human lineup)
State.settings = { musicVolume = 0.5, sfxVolume = 0.8, musicMuted = false, sfxMuted = false, tutorialSeen = false }
State.wantNewMatch = false -- "New match" pressed: the lobby highlights / auto-joins a free box

local nextWaveDeadline = 0
local listeners: { [string]: { (...any) -> () } } = {}

function State.on(topic: string, fn: (...any) -> ()): () -> ()
	local list = listeners[topic]
	if not list then
		list = {}
		listeners[topic] = list
	end
	table.insert(list, fn)
	return function()
		local i = table.find(list, fn)
		if i then
			table.remove(list, i)
		end
	end
end

function State.fire(topic: string, ...: any)
	local list = listeners[topic]
	if not list then
		return
	end
	for _, fn in table.clone(list) do
		local ok, err = pcall(fn, ...)
		if not ok then
			warn("[State] listener for " .. topic .. " failed: " .. tostring(err))
		end
	end
end

-- ===== Queries ============================================================================

function State.inMatch(): boolean
	return State.mode == "match"
end

function State.slotOf(id: string?): number?
	return id and State.slots[id] or nil
end

function State.mySlot(): number?
	return State.slotOf(State.you)
end

function State.grid(id: string?): any
	if not id then
		return nil
	end
	local g = State.grids[id]
	if not g then
		local M = Config.Match
		g = Grid.new(M.gridWidth, M.gridHeight, M.entrance, M.exit)
		State.grids[id] = g
		State.towers[id] = State.towers[id] or {}
	end
	return g
end

function State.towerAt(id: string?, x: number, y: number): any
	local g = State.grid(id)
	if not g or not Grid.inBounds(g, x, y) then
		return nil
	end
	return State.towers[id :: string][Grid.index(g, x, y)]
end

function State.timeToNextWave(): number
	return math.max(0, nextWaveDeadline - os.clock())
end

function State.gold(): number
	return State.private.gold or 0
end

function State.opponents(aliveOnly: boolean?): { any }
	local out = {}
	for _, id in State.order do
		local p = State.players[id]
		if p and id ~= State.you and not (aliveOnly and p.eliminated) then
			table.insert(out, p)
		end
	end
	return out
end

-- Approximate monster anchors from the last snapshot of a board (both cells a monster may be
-- between are reported, which is conservative). The server re-checks every placement.
function State.anchors(id: string?): { any }
	local out = {}
	local slot = State.slotOf(id)
	local g = State.grid(id)
	local list = slot and State.snapshots[slot]
	if not list or not g then
		return out
	end
	local W, H = g.width, g.height
	for _, m in list do
		local ax = math.clamp(math.floor(m.x + 0.001), 1, W)
		local ay = math.clamp(math.floor(m.y + 0.001), 1, H)
		local bx = math.clamp(math.ceil(m.x - 0.001), 1, W)
		local by = math.clamp(math.ceil(m.y - 0.001), 1, H)
		local a = Grid.index(g, ax, ay)
		local b = Grid.index(g, bx, by)
		table.insert(out, { cell = a })
		if b ~= a then
			table.insert(out, { cell = b })
		end
	end
	return out
end

local routeCache: { [string]: any } = {}
function State.route(id: string?): { number }
	local g = State.grid(id)
	if not g then
		return {}
	end
	local c = routeCache[id :: string]
	if c and c.version == g.version then
		return c.route
	end
	local r = Grid.route(g)
	routeCache[id :: string] = { version = g.version, route = r }
	return r
end

-- ===== Mutations used by UI controllers ===================================================

function State.setTarget(id: string)
	State.target = id
	State.fire("target", id)
end

function State.setViewing(id: string?)
	if id == State.you then
		id = nil
	end
	State.viewing = id
	State.fire("view", id)
end

function State.setBuild(element: string?)
	State.buildElement = element
	if element then
		State.setSelection(nil)
	end
	State.fire("build", element)
end

function State.setRowMode(on: boolean)
	State.rowMode = on
	State.fire("rowMode", on)
end

function State.setSelection(sel: any)
	State.selection = sel
	State.fire("selection", sel)
end

function State.setMode(mode: string)
	if State.mode ~= mode then
		State.mode = mode
		State.fire("mode", mode)
	end
end

-- ===== Server payloads ====================================================================

local function resetMatch()
	State.slots = {}
	State.slotOwner = {}
	State.order = {}
	State.players = {}
	State.private = { gold = 0, income = 0, lives = 0 }
	State.wave = 0
	State.matchTime = 0
	State.nextWave = {}
	State.towers = {}
	State.grids = {}
	State.snapshots = {}
	State.viewing = nil
	State.target = "ALL"
	State.buildElement = nil
	State.rowMode = false
	State.selection = nil
	State.eliminated = false
	State.results = nil
	State.ranked = false
	table.clear(routeCache)
end

local function applyPublic(list: { any }?)
	if type(list) ~= "table" then
		return
	end
	for _, p in list do
		if type(p) == "table" and p.id then
			State.players[p.id] = p
			if not table.find(State.order, p.id) then
				table.insert(State.order, p.id)
			end
		end
	end
end

local function towerChanged(owner: string, ev: any)
	local g = State.grid(owner)
	if not g or type(ev.x) ~= "number" or type(ev.y) ~= "number" or not Grid.inBounds(g, ev.x, ev.y) then
		return
	end
	local idx = Grid.index(g, ev.x, ev.y)
	local board = State.towers[owner]
	if ev.t == "towerPlaced" then
		board[idx] = { id = ev.id, x = ev.x, y = ev.y, element = ev.element, level = ev.level or 1, owner = owner }
		Grid.setBlocked(g, idx, true)
	elseif ev.t == "towerUpgraded" then
		local t = board[idx]
		if t then
			t.level = ev.level or (t.level + 1)
		end
	elseif ev.t == "towerSold" then
		board[idx] = nil
		Grid.setBlocked(g, idx, false)
		local sel = State.selection
		if owner == State.you and sel and sel.x == ev.x and sel.y == ev.y then
			State.setSelection(nil)
		end
	end
	State.fire("tower", owner, idx)
end

function State.onMatchInit(p: any)
	if type(p) ~= "table" then
		return
	end
	resetMatch()
	State.matchId = p.matchId
	State.you = p.you
	for id, slot in p.slots or {} do
		State.slots[id] = slot
		State.slotOwner[slot] = id
	end
	State.ranked = p.ranked == true
	applyPublic(p.players)
	-- A spectator who rejoins must not get the build UI back (REVIEW m4).
	local me = p.you and State.players[p.you]
	State.eliminated = type(me) == "table" and me.eliminated == true
	for id in State.slots do
		State.grid(id)
	end
	-- Optional on (re)join: existing towers { owner, x, y, element, level, id }.
	if type(p.towers) == "table" then
		for _, t in p.towers do
			if t.owner then
				towerChanged(t.owner, { t = "towerPlaced", id = t.id, x = t.x, y = t.y, element = t.element, level = t.level })
			end
		end
	end
	nextWaveDeadline = os.clock() + math.max(0, (p.firstWaveAt or Config.Waves.prepSeconds) - (p.time or 0))
	State.setMode("match")
	State.fire("init")
end

function State.onMatchState(p: any)
	if type(p) ~= "table" then
		return
	end
	State.matchTime = p.time or State.matchTime
	State.wave = p.wave or State.wave
	if type(p.nextWaveIn) == "number" then
		nextWaveDeadline = os.clock() + p.nextWaveIn
	end
	applyPublic(p.public)
	if type(p.private) == "table" then
		State.private = p.private
	end
	if type(p.nextWave) == "table" then
		State.nextWave = p.nextWave
	end
	State.fire("state")
end

function State.onEvents(list: any)
	if type(list) ~= "table" then
		return
	end
	for _, ev in list do
		if type(ev) == "table" then
			if ev.t == "towerPlaced" or ev.t == "towerUpgraded" or ev.t == "towerSold" then
				if ev.owner then
					towerChanged(ev.owner, ev)
				end
			elseif ev.t == "waveStarted" then
				State.wave = ev.wave or State.wave
			elseif ev.t == "playerEliminated" and ev.player == State.you then
				State.eliminated = true
				State.setBuild(nil)
				State.setSelection(nil)
			end
			State.fire("event", ev)
		end
	end
end

local assembler = Snapshot.newAssembler()
local slotSeenAt: { [number]: number } = {}
local STALE_AFTER = 0.6 -- seconds without a complete frame before a board is considered unviewed

function State.onSnapshot(buf: any)
	if typeof(buf) ~= "buffer" then
		return
	end
	local ok, completed = pcall(assembler.push, buf)
	if not ok then
		return
	end
	local now = os.clock()
	for slot, list in completed do
		State.snapshots[slot] = list
		slotSeenAt[slot] = now
	end
	-- Boards the server stopped sending (no longer viewed) are dropped after a short timeout.
	for slot in State.snapshots do
		if now - (slotSeenAt[slot] or 0) > STALE_AFTER then
			State.snapshots[slot] = nil
			slotSeenAt[slot] = nil
		end
	end
	if next(completed) == nil then
		return
	end
	State.snapshotAt = now
	-- Listeners get only the boards that changed, plus the full set of live boards.
	State.fire("snapshot", completed, State.snapshotAt, State.snapshots)
end

function State.start(ctx)
	local Net = ctx.Net
	local S2C = Net.Remotes.S2C
	Net.on(S2C.LobbyState, function(p)
		State.lobby = p
		State.fire("lobby", p)
	end)
	Net.on(S2C.MatchInit, State.onMatchInit)
	Net.on(S2C.MatchState, State.onMatchState)
	Net.on(S2C.MatchEvents, State.onEvents)
	Net.on(S2C.MatchResults, function(r)
		State.results = r
		if type(r) == "table" and r.ranked ~= nil then
			State.ranked = r.ranked == true
		end
		State.setBuild(nil)
		State.setSelection(nil)
		State.fire("results", r)
	end)
	Net.on(S2C.Notify, function(n)
		State.fire("notify", n)
	end)
	Net.on(Net.Remotes.S2C_UNRELIABLE.MonsterSnapshot, State.onSnapshot)
	Net.on(S2C.ProfileSettings, function(p)
		State.onProfileSettings(p, ctx)
	end)
	State.startSettingsBridge(ctx)
end

-- ===== Settings ===========================================================================

local SETTINGS_ATTR = {
	musicVolume = "MusicVolume",
	sfxVolume = "SfxVolume",
	musicMuted = "MusicMuted",
	sfxMuted = "SfxMuted",
	tutorialSeen = "TutorialSeen",
}
local SAVE_DEBOUNCE = 1.5
local applyingSettings = false
local dirty: { [string]: any } = {}
local saveQueued = false
local settingsNet: any = nil

local function validSetting(k: string, v: any): boolean
	local cur = State.settings[k]
	if cur == nil or type(v) ~= type(cur) then
		return false
	end
	return type(v) ~= "number" or (v == v and v >= 0 and v <= 1)
end

-- Partial update: State.saveSettings({ musicVolume = 0.3 }). Sent to the server debounced.
function State.saveSettings(partial: { [string]: any })
	if type(partial) ~= "table" then
		return
	end
	local changed = false
	for k, v in partial do
		if validSetting(k, v) and State.settings[k] ~= v then
			State.settings[k] = v
			dirty[k] = v
			changed = true
		end
	end
	if not changed or not settingsNet then
		return
	end
	if not saveQueued then
		saveQueued = true
		task.delay(SAVE_DEBOUNCE, function()
			saveQueued = false
			local payload = dirty
			dirty = {}
			if next(payload) then
				settingsNet.send(settingsNet.Remotes.C2S.SaveSettings, payload)
			end
		end)
	end
end

local function pushToAudio(ctx: any)
	local audio = ctx and ctx.Audio
	if audio and type(audio.applySettings) == "function" then
		pcall(audio.applySettings, State.settings)
		return
	end
	-- Fallback while Audio has no applySettings: drive its SoundGroups directly.
	local s = State.settings
	local music = SoundService:FindFirstChild("ETD_Music")
	if music and music:IsA("SoundGroup") then
		music.Volume = if s.musicMuted then 0 else s.musicVolume
	end
	local sfx = SoundService:FindFirstChild("ETD_Sfx")
	if sfx and sfx:IsA("SoundGroup") then
		sfx.Volume = if s.sfxMuted then 0 else s.sfxVolume
	end
end

function State.onProfileSettings(p: any, ctx: any)
	if type(p) ~= "table" then
		return
	end
	applyingSettings = true
	local lp = Players.LocalPlayer
	for k, attr in SETTINGS_ATTR do
		local v = p[k]
		if validSetting(k, v) then
			State.settings[k] = v
			lp:SetAttribute(attr, v)
		end
	end
	applyingSettings = false
	pushToAudio(ctx)
	State.fire("settings", State.settings)
end

-- Controllers that only write LocalPlayer attributes (Audio sliders, tutorial flag) are saved too.
function State.startSettingsBridge(ctx: any)
	settingsNet = ctx.Net
	local lp = Players.LocalPlayer
	for k, attr in SETTINGS_ATTR do
		lp:GetAttributeChangedSignal(attr):Connect(function()
			if applyingSettings then
				return
			end
			local v = lp:GetAttribute(attr)
			if type(v) == "number" then
				v = math.clamp(v, 0, 1)
			end
			State.saveSettings({ [k] = v })
		end)
	end
end

-- Called when the player leaves the results screen for the lobby.
function State.leaveMatch()
	resetMatch()
	State.setMode("lobby")
end

return State
