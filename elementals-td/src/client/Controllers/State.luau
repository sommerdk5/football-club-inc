-- Client-side mirror of what the server sent. Never authoritative: it feeds rendering and
-- placement previews only. Other controllers subscribe with State.on(topic, fn).
--
-- Topics: "mode" (lobby|match), "lobby", "init", "state", "event" (ev), "tower" (ownerId),
--         "snapshot" (decoded, at), "results", "notify" (payload), "view" (playerId),
--         "target" (id|"ALL"), "build" (element?), "selection" (sel?), "rowMode" (bool),
--         "settings" (settings table, after the server's ProfileSettings),
--         "monsterPick" (pick?: { slot, id } of the monster whose info card is open)
--
-- Settings: State.settings mirrors the profile's { musicVolume, sfxVolume, musicMuted, sfxMuted,
-- tutorialSeen, matchTipsSeen } (ProfileSettings; matchTipsSeen: Track 11 first-match tips). Audio owns saving; State.saveSettings routes to it.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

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
-- Match seed for Waves.preview (upcoming-waves list). Optional MatchInit field `seed`; nil while
-- the server does not send it (the list then shows only seed-independent facts).
State.matchSeed = nil :: number?
State.towers = {} :: { [string]: { [number]: any } } -- owner -> cell index -> tower
State.grids = {} :: { [string]: any }
State.snapshots = {} :: { [number]: { any } } -- slot -> decoded monsters
State.snapshotAt = 0
State.viewing = nil :: string? -- inspected opponent (nil = my own board)
State.target = "ALL"
State.buildElement = nil :: string?
State.rowMode = false
State.selection = nil :: any -- { x, y } of my selected tower
State.pickedMonster = nil :: any -- { slot, id } of the monster shown in the info card
State.eliminated = false
State.results = nil :: any
State.ranked = false -- O-4: this match counts for rank (all-human lineup)
State.settings = { musicVolume = 0.5, sfxVolume = 0.8, musicMuted = false, sfxMuted = false, tutorialSeen = false, matchTipsSeen = false }
State.wantNewMatch = false -- "New match" pressed: the lobby highlights / auto-joins a free box

local nextWaveDeadline = 0
local settingsCtx: any = nil -- set in State.start; used by State.saveSettings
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
-- Cached per snapshot list (alpha Track 10): placement previews ask on every pointer move and
-- every snapshot; with 300 monsters that used to build ~600 small tables each time. Callers must
-- treat the result as read-only.
local anchorCache: { [string]: { src: any, out: { any } } } = {}
function State.anchors(id: string?): { any }
	local slot = State.slotOf(id)
	local g = State.grid(id)
	local list = slot and State.snapshots[slot]
	if not list or not g then
		return {}
	end
	local cached = anchorCache[id :: string]
	if cached and cached.src == list then
		return cached.out
	end
	local out = {}
	anchorCache[id :: string] = { src = list, out = out }
	local W, H = g.width, g.height
	local seen: { [number]: boolean } = {}
	for _, m in list do
		local ax = math.clamp(math.floor(m.x + 0.001), 1, W)
		local ay = math.clamp(math.floor(m.y + 0.001), 1, H)
		local bx = math.clamp(math.ceil(m.x - 0.001), 1, W)
		local by = math.clamp(math.ceil(m.y - 0.001), 1, H)
		local a = Grid.index(g, ax, ay)
		local b = Grid.index(g, bx, by)
		-- One anchor per cell is enough (Placement.check only tests cells); crowds share cells.
		if not seen[a] then
			seen[a] = true
			table.insert(out, { cell = a })
		end
		if not seen[b] then
			seen[b] = true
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
		State.setPickedMonster(nil)
	end
	State.fire("build", element)
end

function State.setRowMode(on: boolean)
	State.rowMode = on
	State.fire("rowMode", on)
end

function State.setSelection(sel: any)
	State.selection = sel
	if sel then
		State.setPickedMonster(nil) -- one info panel at a time: tower OR monster
	end
	State.fire("selection", sel)
end

-- Monster info card (playtest 1): pick = { slot, id } or nil. Picking a monster clears the
-- tower selection; selecting a tower or entering build mode closes the card.
function State.setPickedMonster(pick: any)
	local cur = State.pickedMonster
	if pick == nil and cur == nil then
		return
	end
	if pick and cur and pick.slot == cur.slot and pick.id == cur.id then
		return
	end
	State.pickedMonster = pick
	if pick and State.selection then
		State.selection = nil
		State.fire("selection", nil)
	end
	State.fire("monsterPick", pick)
end

-- Live snapshot record ({ id, typeId, x, y, hp, flags, hpCode }) of a monster, or nil once it
-- died, leaked or its board is no longer sent.
function State.monsterRecord(slot: number?, id: number?): any
	local list = slot and State.snapshots[slot]
	if not list or not id then
		return nil
	end
	for _, m in list do
		if m.id == id then
			return m
		end
	end
	return nil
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
	State.matchSeed = nil
	State.towers = {}
	State.grids = {}
	State.snapshots = {}
	State.viewing = nil
	State.target = "ALL"
	State.buildElement = nil
	State.rowMode = false
	State.selection = nil
	State.pickedMonster = nil
	State.eliminated = false
	State.results = nil
	State.ranked = false
	table.clear(routeCache)
	table.clear(anchorCache)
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

local assembler = Snapshot.newAssembler()
local slotSeenAt: { [number]: number } = {}

-- A new MatchInit starts a fresh snapshot stream (Track 6 request; second safeguard next to the
-- server-wide frame counter): drop half-assembled frames and per-board timestamps.
local function resetSnapshotStream()
	assembler = Snapshot.newAssembler()
	table.clear(slotSeenAt)
end

function State.onMatchInit(p: any)
	if type(p) ~= "table" then
		return
	end
	resetMatch()
	resetSnapshotStream()
	State.matchId = p.matchId
	State.you = p.you
	for id, slot in p.slots or {} do
		State.slots[id] = slot
		State.slotOwner[slot] = id
	end
	State.ranked = p.ranked == true
	State.matchSeed = if type(p.seed) == "number" then p.seed else nil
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
	settingsCtx = ctx
	Net.on(S2C.ProfileSettings, State.onProfileSettings)
end

-- ===== Settings ===========================================================================
-- Audio owns the settings (panel, SaveSettings, applying volumes). State only mirrors the
-- server's ProfileSettings for other controllers (topic "settings") and routes saves to Audio.

function State.onProfileSettings(p: any)
	if type(p) ~= "table" then
		return
	end
	for k, cur in State.settings do
		local v = p[k]
		if type(v) == type(cur) and (type(v) ~= "number" or (v == v and v >= 0 and v <= 1)) then
			State.settings[k] = v
		end
	end
	State.fire("settings", State.settings)
end

-- Partial update, e.g. State.saveSettings({ tutorialSeen = true }).
function State.saveSettings(partial: { [string]: any })
	if type(partial) ~= "table" then
		return
	end
	for k, v in partial do
		if State.settings[k] ~= nil and type(State.settings[k]) == type(v) then
			State.settings[k] = v
		end
	end
	local audio = settingsCtx and settingsCtx.Audio
	if audio and type(audio.updateSettings) == "function" then
		audio.updateSettings(partial) -- debounced SaveSettings with the full settings table
	elseif settingsCtx then
		settingsCtx.Net.send(settingsCtx.Net.Remotes.C2S.SaveSettings, partial)
	end
end

-- Called when the player leaves the results screen for the lobby.
function State.leaveMatch()
	resetMatch()
	State.setMode("lobby")
end

return State
