--!nonstrict
-- MatchService: Roblox wrapper around the pure Logic/Match simulation.
--   * Fixed timestep on Heartbeat (dt = 1/tickRate, at most 5 steps per frame; backlog dropped).
--   * MatchCommand (already validated by SecurityService) -> match:command -> CommandResult.
--     {type="view", target} is handled here only: chooses the inspected board for snapshots.
--   * Events drained every tick, batched per recipient per frame (to="*" = everyone attached,
--     including eliminated players who now spectate).
--   * MatchState at 4 Hz (public to all, private to its owner, next wave description).
--   * MonsterSnapshot (unreliable) at snapshotRate for own board + inspected board.
--   * Disconnect / rejoin, forfeit, post-match choices, results -> ProfileService (once).
-- Runs either in a reserved match server (one match, roster from the lobby) or, in Studio,
-- in-process inside the lobby server (TeleportService does not work in Studio).
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Snapshot = require(Shared.Net.Snapshot)
local Layout = require(Shared.Logic.Layout)
local MatchLogic = require(Shared.Logic.Match)
local Waves = require(Shared.Logic.Waves)

local Net = require(script.Parent.Net)
local Util = require(script.Parent.Util)
local SecurityService = require(script.Parent.SecurityService)
local ProfileService = require(script.Parent.ProfileService)
local ReconnectService = require(script.Parent.ReconnectService)

local MatchService = {}

local DT = 1 / Config.Match.tickRate
local MAX_STEPS = 5
local STATE_INTERVAL = 0.25 -- 4 Hz
local SNAPSHOT_INTERVAL = 1 / Config.Match.snapshotRate
-- UnreliableRemoteEvent payloads are capped (~900 bytes): 1 + 3 + 64*12 = 772 bytes per packet.
local POST_MATCH_SECONDS = 45
local ROSTER_WAIT_SECONDS = 30
local MAX_TICK_ERRORS = 20
-- Avatars are parked anchored just below the middle of the board field: hidden under the
-- ground, but close enough that content streaming (if enabled) still covers every board.
local PARK_CFRAME = CFrame.new((Layout.boardCenter(1) + Layout.boardCenter(Config.Match.maxPlayers)) / 2 - Vector3.new(0, 30, 0))

local serverMode = "lobby" -- "lobby" (Studio in-process matches) | "match" (reserved server)
local contexts: { any } = {}
local ctxByPlayer: { [Player]: any } = {}
local returnToLobbyHandler: ((Player) -> ())? = nil
local rng = Random.new()

-- ===== AI (optional module, written in parallel) ============================================

local AIModule, aiChecked = nil, false
local function loadAI(): any?
	if aiChecked then
		return AIModule
	end
	aiChecked = true
	local logic = Shared:FindFirstChild("Logic")
	local folder = logic and logic:FindFirstChild("AI")
	if not folder then
		warn("[MatchService] Logic/AI not found: matches will start without bots")
		return nil
	end
	local ok, mod = pcall(require, folder)
	if ok and type(mod) == "table" and type(mod.new) == "function" then
		AIModule = mod
	else
		warn("[MatchService] Logic/AI failed to load:", mod)
	end
	return AIModule
end

-- A bot error must never stop the simulation: wrap the controller, disable it after 5 errors.
local function safeController(inner: any, botId: string): any
	local errors = 0
	return {
		update = function(_, match, playerId, dt)
			if errors >= 5 then
				return
			end
			local ok, err = pcall(inner.update, inner, match, playerId, dt)
			if not ok then
				errors += 1
				warn(string.format("[MatchService] bot %s error (%d/5): %s", botId, errors, tostring(err)))
			end
		end,
	}
end

-- ===== Avatar parking (Decision 36) ==========================================================

local function park(player: Player)
	local char = player.Character
	local rootPart = char and char:FindFirstChild("HumanoidRootPart")
	if rootPart and rootPart:IsA("BasePart") then
		rootPart.Anchored = true
		char:PivotTo(PARK_CFRAME)
	end
end

-- ===== Context helpers =======================================================================

local function pidOf(player: Player): string
	return tostring(player.UserId)
end

local function attach(ctx: any, player: Player)
	local pid = pidOf(player)
	ctx.humans[pid] = player
	ctx.views[player] = nil
	ctxByPlayer[player] = ctx
	park(player)
end

local function detach(ctx: any, player: Player)
	local pid = pidOf(player)
	if ctx.humans[pid] == player then
		ctx.humans[pid] = nil
	end
	ctx.views[player] = nil
	if ctxByPlayer[player] == ctx then
		ctxByPlayer[player] = nil
	end
end

-- Appends one board's towers to a flat list; every entry carries its owner (client contract).
local function towersOf(board: any, owner: string, list: { any }): { any }
	for _, t in board.towers do
		table.insert(list, { owner = owner, id = t.id, x = t.x, y = t.y, element = t.element, level = t.level })
	end
	return list
end

local function initPayload(ctx: any, pid: string): any
	local m = ctx.match
	local towers = {}
	for _, id in m.order do
		towersOf(m.players[id].board, id, towers)
	end
	return {
		matchId = ctx.id,
		you = pid,
		mode = ctx.kind,
		slots = ctx.slots,
		players = m:publicState(),
		firstWaveAt = ctx.firstWaveAt,
		time = m.time,
		wave = m.waveIndex,
		nextWaveIn = m:timeToNextWave(),
		phase = m.phase,
		towers = towers, -- flat { owner, id, x, y, element, level } list so a rejoining client can rebuild its view
	}
end

local function sendInit(ctx: any, player: Player)
	Net.send("MatchInit", player, initPayload(ctx, pidOf(player)))
end

local function nextWaveDescription(ctx: any): any
	local m = ctx.match
	local cache = ctx.nextWaveCache
	if not cache or cache.index ~= m.waveIndex then
		cache = { index = m.waveIndex, desc = Waves.describe(m:nextWave()) }
		ctx.nextWaveCache = cache
	end
	return cache.desc
end

local function sendState(ctx: any)
	local m = ctx.match
	local pub = m:publicState()
	local nextWave = nextWaveDescription(ctx)
	for pid, player in ctx.humans do
		Net.send("MatchState", player, {
			time = m.time,
			wave = m.waveIndex,
			nextWaveIn = m:timeToNextWave(),
			phase = m.phase,
			public = pub,
			private = m:privateState(pid),
			nextWave = nextWave,
		})
	end
end

local function sendSnapshots(ctx: any)
	local m = ctx.match
	ctx.snapshotFrame = ((ctx.snapshotFrame or 0) + 1) % 65536
	local cache: { [string]: { buffer } } = {}
	local function packets(pid: string): { buffer }
		local c = cache[pid]
		if c then
			return c
		end
		c = {}
		local p = m.players[pid]
		local slot = ctx.slots[pid]
		if p and slot then
			c = Snapshot.encodeBoard(slot, p.board.monsters, ctx.snapshotFrame)
		end
		cache[pid] = c
		return c
	end
	local remote = Net.remote("MonsterSnapshot")
	for pid, player in ctx.humans do
		if player.Parent == Players then
			for _, buf in packets(pid) do
				remote:FireClient(player, buf)
			end
			local view = ctx.views[player]
			-- The inspected opponent board is sent at half rate to save bandwidth (REVIEW M4).
			if view and view ~= pid and ctx.snapshotFrame % 2 == 0 then
				for _, buf in packets(view) do
					remote:FireClient(player, buf)
				end
			end
		end
	end
end

local function reply(player: Player, seq: number?, ok: boolean, reason: string?, data: any?)
	Net.send("CommandResult", player, { seq = seq, ok = ok, reason = reason, data = data })
end

-- ===== Lifecycle =============================================================================

local function kindFor(humans: number, bots: number): string
	if humans + bots <= 1 then
		return "survival"
	elseif humans == 1 then
		return "solo"
	end
	return "multi"
end

-- spec = { matchId?, roster = { { id, name, player? } }, ai, difficulty, accessCode? }
local function createMatch(spec: any): any
	local seed = rng:NextInteger(1, 2147483646)
	local m = MatchLogic.new({ seed = seed })
	local ctx = {
		id = spec.matchId or HttpService:GenerateGUID(false),
		match = m,
		ai = spec.ai or 0,
		difficulty = spec.difficulty,
		accessCode = spec.accessCode,
		humans = {}, -- [pid] = Player (attached & connected)
		humanIds = {}, -- roster order
		names = {},
		slots = {}, -- [pid] = board slot
		views = {}, -- [Player] = inspected pid
		leftDeliberately = {},
		acc = 0,
		stateTimer = 0,
		snapTimer = 0,
		errors = 0,
		firstWaveAt = m.nextWaveAt,
		post = nil,
		destroyed = false,
	}
	local slot = 0
	for _, r in spec.roster do
		if slot >= Config.Match.maxPlayers then
			break
		end
		if ctx.slots[r.id] then
			continue -- duplicate roster entry
		end
		slot += 1
		m:addPlayer(r.id, { name = r.name, isBot = false })
		ctx.slots[r.id] = slot
		ctx.names[r.id] = r.name
		table.insert(ctx.humanIds, r.id)
	end
	local bots = 0
	if ctx.ai > 0 then
		local AI = loadAI()
		for i = 1, ctx.ai do
			if not AI or slot >= Config.Match.maxPlayers then
				break
			end
			local botId = "bot" .. i
			local ok, controller = pcall(AI.new, ctx.difficulty, seed + i)
			if ok and type(controller) == "table" and type(controller.update) == "function" then
				slot += 1
				bots += 1
				m:addPlayer(botId, {
					name = "Bot " .. i,
					isBot = true,
					difficulty = ctx.difficulty,
					controller = safeController(controller, botId),
				})
				ctx.slots[botId] = slot
			else
				warn("[MatchService] AI.new failed:", controller)
			end
		end
	end
	ctx.kind = kindFor(#ctx.humanIds, bots)
	m:start()
	for _, r in spec.roster do
		if r.player and r.player.Parent == Players then
			attach(ctx, r.player)
		elseif ctx.slots[r.id] then
			-- Roster player never arrived: counts as disconnected (forfeits after the grace period).
			m:setConnected(r.id, false)
		end
	end
	table.insert(contexts, ctx)
	for _, player in ctx.humans do
		sendInit(ctx, player)
	end
	sendState(ctx)
	print(string.format("[MatchService] match %s started: %d humans, %d bots, %s", ctx.id, #ctx.humanIds, bots, ctx.kind))
	return ctx
end

local function destroyContext(ctx: any)
	ctx.destroyed = true
	for _, player in ctx.humans do
		if ctxByPlayer[player] == ctx then
			ctxByPlayer[player] = nil
		end
	end
	table.clear(ctx.humans)
end

local function maybeClose(ctx: any)
	if ctx.destroyed or next(ctx.humans) ~= nil then
		return
	end
	-- Nobody attached. A running match keeps going for the reconnect grace period (the Logic
	-- forfeits absent players after reconnectSeconds and then ends the match by itself).
	if ctx.match.phase ~= "running" then
		destroyContext(ctx)
	end
end

-- Sends a player back to the lobby (teleport in match servers, in-process in Studio).
local function leaveToLobby(ctx: any, player: Player)
	local pid = pidOf(player)
	ctx.leftDeliberately[pid] = true
	detach(ctx, player)
	if serverMode == "match" then
		ReconnectService.clearEntry(player.UserId)
		ReconnectService.toLobby({ player })
	elseif returnToLobbyHandler then
		returnToLobbyHandler(player)
	end
	maybeClose(ctx)
end

local function recordResults(ctx: any, results: any)
	for _, entry in results.players do
		if not entry.isBot then
			local p = ctx.match.players[entry.id]
			local elements = { Fire = 0, Water = 0, Earth = 0, Air = 0 }
			if p then
				for _, t in p.board.towers do
					if elements[t.element] then
						elements[t.element] += 1
					end
				end
			end
			local userId = tonumber(entry.id)
			if userId then
				ProfileService.recordMatch(userId, ctx.id, {
					placement = entry.placement,
					kills = entry.stats and entry.stats.kills or 0,
					monstersSent = entry.stats and entry.stats.monstersSent or 0,
					wavesSurvived = entry.wavesSurvived,
					mode = ctx.kind,
					elements = elements,
				})
			end
		end
	end
end

local function onMatchEnded(ctx: any)
	sendState(ctx)
	local results = ctx.match:takeResultsOnce()
	if results then
		results.matchId = ctx.id
		results.mode = ctx.kind
		for _, player in ctx.humans do
			Net.send("MatchResults", player, results)
		end
		recordResults(ctx, results)
	end
	if serverMode == "match" then
		for _, pid in ctx.humanIds do
			local userId = tonumber(pid)
			if userId then
				ReconnectService.clearEntry(userId)
			end
		end
	end
	ctx.post = { deadline = os.clock() + POST_MATCH_SECONDS, choices = {} }
	maybeClose(ctx)
end

-- Rematch = the humans who chose it go into a fresh match (same bots/difficulty);
-- everyone else returns to the lobby.
local function resolvePost(ctx: any)
	local rematch = {}
	for _, pid in ctx.humanIds do
		local player = ctx.humans[pid]
		if player then
			if ctx.post.choices[pid] == "rematch" then
				table.insert(rematch, { id = pid, name = ctx.names[pid], player = player })
				detach(ctx, player)
			else
				leaveToLobby(ctx, player)
			end
		end
	end
	destroyContext(ctx)
	if #rematch > 0 then
		createMatch({ roster = rematch, ai = ctx.ai, difficulty = ctx.difficulty, accessCode = ctx.accessCode })
	end
end

local function checkPost(ctx: any)
	local post = ctx.post
	local anyone, allChose = false, true
	for pid in ctx.humans do
		anyone = true
		if post.choices[pid] ~= "rematch" then
			allChose = false
		end
	end
	if not anyone then
		destroyContext(ctx)
	elseif allChose or os.clock() >= post.deadline then
		resolvePost(ctx)
	end
end

-- ===== Tick ==================================================================================

local function tick(ctx: any, frameDt: number)
	local m = ctx.match
	if m.phase ~= "running" then
		if ctx.post then
			checkPost(ctx)
		end
		return
	end
	ctx.acc += frameDt
	local batches: { [string]: { any } } = {}
	local steps = 0
	while ctx.acc >= DT and steps < MAX_STEPS and m.phase == "running" do
		m:step(DT)
		ctx.acc -= DT
		steps += 1
		for _, item in m:drainEvents() do
			if item.to == "*" then
				for pid in ctx.humans do
					local b = batches[pid]
					if not b then
						b = {}
						batches[pid] = b
					end
					table.insert(b, item.ev)
				end
			elseif ctx.humans[item.to] then
				local b = batches[item.to]
				if not b then
					b = {}
					batches[item.to] = b
				end
				table.insert(b, item.ev)
			end
			-- An eliminated human no longer needs a reconnect slot.
			if serverMode == "match" and item.ev.t == "playerEliminated" then
				local userId = tonumber(item.ev.player)
				if userId then
					ReconnectService.clearEntry(userId)
				end
			end
		end
	end
	if steps == MAX_STEPS and ctx.acc > DT then
		ctx.acc = 0 -- server overloaded: slow the match down rather than spiral
	end
	for pid, list in batches do
		local player = ctx.humans[pid]
		if player then
			Net.send("MatchEvents", player, list)
		end
	end

	ctx.stateTimer += frameDt
	if ctx.stateTimer >= STATE_INTERVAL then
		ctx.stateTimer = 0
		sendState(ctx)
	end
	ctx.snapTimer += frameDt
	if ctx.snapTimer >= SNAPSHOT_INTERVAL then
		ctx.snapTimer = 0
		sendSnapshots(ctx)
	end

	if m.phase == "ended" and not ctx.post then
		onMatchEnded(ctx)
	end
end

local function onHeartbeat(frameDt: number)
	for i = #contexts, 1, -1 do
		local ctx = contexts[i]
		if ctx.destroyed then
			table.remove(contexts, i)
		else
			local ok, err = pcall(tick, ctx, frameDt)
			if not ok then
				ctx.errors += 1
				warn(string.format("[MatchService] tick error in %s (%d): %s", ctx.id, ctx.errors, tostring(err)))
				if ctx.errors >= MAX_TICK_ERRORS then
					warn("[MatchService] aborting match", ctx.id)
					for _, player in table.clone(ctx.humans) do
						Net.notify(player, "MATCH_ABORTED")
						leaveToLobby(ctx, player)
					end
					destroyContext(ctx)
				end
			end
		end
	end
end

-- ===== Remote handlers =======================================================================

local function onCommand(player: Player, cmd: any)
	local ctx = ctxByPlayer[player]
	if not ctx then
		reply(player, cmd.seq, false, "NOT_IN_MATCH")
		return
	end
	if cmd.type == "view" then
		if cmd.target == nil or ctx.slots[cmd.target] then
			ctx.views[player] = cmd.target
			reply(player, cmd.seq, true)
		else
			reply(player, cmd.seq, false, "NO_TARGET")
		end
		return
	end
	local ok, success, reason, data = pcall(ctx.match.command, ctx.match, pidOf(player), cmd)
	if not ok then
		warn("[MatchService] command error:", success)
		reply(player, cmd.seq, false, "INTERNAL")
		return
	end
	reply(player, cmd.seq, success == true, reason, data)
end

local function onCommandRejected(player: Player, reason: string, seq: number?)
	if seq ~= nil then
		reply(player, seq, false, reason)
	elseif reason == "RATE_LIMITED" then
		Net.notify(player, "ERR_RATE_LIMITED")
	end
end

local function onPostChoice(player: Player, choice: string)
	local ctx = ctxByPlayer[player]
	if not ctx then
		return
	end
	local m = ctx.match
	local pid = pidOf(player)
	if choice == "lobby" or choice == "newMatch" then
		-- Leaving while alive forfeits immediately (reason "left").
		if m.phase == "running" then
			m:forfeit(pid)
		end
		leaveToLobby(ctx, player)
	elseif choice == "rematch" then
		if ctx.post then
			ctx.post.choices[pid] = "rematch"
		end
	end
	-- "spectate": nothing to do, eliminated players keep receiving state.
end

-- ===== Connection handling ===================================================================

local function onPlayerRemoving(player: Player)
	local ctx = ctxByPlayer[player]
	if not ctx then
		return
	end
	local pid = pidOf(player)
	detach(ctx, player)
	local m = ctx.match
	local p = m.players[pid]
	if m.phase == "running" and p and not p.board.eliminated and not p.forfeitPending then
		m:setConnected(pid, false)
		if serverMode == "match" and ctx.accessCode then
			ReconnectService.setEntry(player.UserId, ctx.id, ctx.accessCode, Config.Match.reconnectSeconds)
		end
	end
	maybeClose(ctx)
end

-- Re-attaches a player who belongs to a live match (rejoin within the grace period, or a late
-- roster arrival). Returns true if the player is now in a match.
function MatchService.tryRejoin(player: Player): boolean
	local pid = pidOf(player)
	for _, ctx in contexts do
		if not ctx.destroyed and ctx.slots[pid] and not ctx.leftDeliberately[pid] and not ctx.post then
			attach(ctx, player)
			local p = ctx.match.players[pid]
			if p and not p.board.eliminated then
				ctx.match:setConnected(pid, true)
			end
			if serverMode == "match" then
				ReconnectService.clearEntry(player.UserId)
			end
			sendInit(ctx, player)
			sendState(ctx)
			return true
		end
	end
	return false
end

-- ===== Public API ============================================================================

function MatchService.isInMatch(player: Player): boolean
	return ctxByPlayer[player] ~= nil
end

-- ClientReady while in a match: resend everything the client needs to (re)build its view.
function MatchService.resendInit(player: Player): boolean
	local ctx = ctxByPlayer[player]
	if not ctx then
		return false
	end
	sendInit(ctx, player)
	sendState(ctx)
	return true
end

function MatchService.setReturnToLobbyHandler(fn: (Player) -> ())
	returnToLobbyHandler = fn
end

-- Studio only: one in-process match at a time, because every match uses the same ten board
-- slots in the same Workspace.
function MatchService.canStartInProcess(): (boolean, string?)
	for _, ctx in contexts do
		if not ctx.destroyed then
			return false, "MATCH_BUSY"
		end
	end
	return true, nil
end

-- opts = { ai, difficulty }
function MatchService.startInProcess(players: { Player }, opts: any): (boolean, string?)
	local ok, reason = MatchService.canStartInProcess()
	if not ok then
		return false, reason
	end
	local roster = {}
	for _, p in players do
		if p.Parent == Players and not ctxByPlayer[p] then
			table.insert(roster, { id = pidOf(p), name = p.DisplayName, player = p })
		end
	end
	if #roster == 0 then
		return false, "NO_PLAYERS"
	end
	createMatch({ roster = roster, ai = opts.ai, difficulty = opts.difficulty })
	return true, nil
end

local function registerHandlers()
	SecurityService.on("MatchCommand", onCommand, onCommandRejected)
	SecurityService.on("MatchPostChoice", onPostChoice)
end

-- Shared by both modes: park avatars that respawn mid-match.
local function watchCharacters(player: Player)
	player.CharacterAdded:Connect(function()
		if ctxByPlayer[player] then
			task.defer(park, player)
		end
	end)
end

local function commonStart(mode: string)
	serverMode = mode
	registerHandlers()
	RunService.Heartbeat:Connect(onHeartbeat)
	Players.PlayerAdded:Connect(watchCharacters)
	for _, p in Players:GetPlayers() do
		watchCharacters(p)
	end
	Players.PlayerRemoving:Connect(onPlayerRemoving)
end

-- Lobby server (Studio in-process matches; live lobbies only use isInMatch = false).
function MatchService.start()
	commonStart("lobby")
end

-- ===== Match (reserved) server ===============================================================

-- Teleport data is relayed by the client, so it is only a fallback and is validated strictly.
local function configFromJoinData(player: Player): any?
	local ok, joinData = pcall(function()
		return player:GetJoinData()
	end)
	local data = ok and type(joinData) == "table" and joinData.TeleportData or nil
	if type(data) ~= "table" or type(data.matchId) ~= "string" or #data.matchId > 64 then
		return nil
	end
	if type(data.roster) ~= "table" then
		return nil
	end
	local roster = {}
	for i, uid in data.roster do
		if type(i) ~= "number" or i > Config.Match.maxPlayers or type(uid) ~= "number" or uid % 1 ~= 0 then
			return nil
		end
		table.insert(roster, { userId = uid, name = nil })
	end
	local ai = if type(data.ai) == "number" and data.ai % 1 == 0 then math.clamp(data.ai, 0, Config.Match.maxPlayers - 1) else 0
	local difficulty = if type(data.difficulty) == "string" and SecurityService.DIFFICULTIES[data.difficulty]
		then data.difficulty
		else SecurityService.DEFAULT_DIFFICULTY
	return { matchId = data.matchId, roster = roster, ai = ai, difficulty = difficulty, accessCode = nil }
end

local function inRoster(cfg: any, userId: number): boolean
	for _, r in cfg.roster do
		if r.userId == userId then
			return true
		end
	end
	return false
end

function MatchService.startMatchServer()
	commonStart("match")
	local arrived: { [number]: Player } = {}
	local started = false
	local cfg = nil
	local fallbackCfg = nil

	local function onAdded(player: Player)
		if started then
			if not MatchService.tryRejoin(player) then
				-- Not part of this match (or left it on purpose): back to a lobby.
				Net.notify(player, "NOT_IN_THIS_MATCH")
				ReconnectService.toLobby({ player })
			end
			return
		end
		arrived[player.UserId] = player
		if not fallbackCfg then
			fallbackCfg = configFromJoinData(player)
		end
	end
	Players.PlayerAdded:Connect(onAdded)
	Players.PlayerRemoving:Connect(function(player)
		if not started then
			arrived[player.UserId] = nil
		end
	end)
	for _, p in Players:GetPlayers() do
		onAdded(p)
	end

	task.spawn(function()
		cfg = ReconnectService.readMatchConfig(game.PrivateServerId)
		local deadline = os.clock() + ROSTER_WAIT_SECONDS
		while true do
			local active = cfg or fallbackCfg
			if active then
				local all = true
				for _, r in active.roster do
					if not arrived[r.userId] then
						all = false
						break
					end
				end
				if all then
					break
				end
			end
			if os.clock() >= deadline and next(arrived) ~= nil then
				break
			end
			task.wait(0.5)
		end
		local active = cfg or fallbackCfg
		if not active then
			-- No config at all: play with whoever is here.
			warn("[MatchService] no match config found; using the players present")
			active = { matchId = HttpService:GenerateGUID(false), roster = {}, ai = 0, difficulty = SecurityService.DEFAULT_DIFFICULTY }
			for userId in arrived do
				table.insert(active.roster, { userId = userId })
			end
		end
		local roster = {}
		for _, r in active.roster do
			local player = arrived[r.userId]
			table.insert(roster, {
				id = tostring(r.userId),
				name = if player then player.DisplayName elseif type(r.name) == "string" then r.name else tostring(r.userId),
				player = player,
			})
		end
		started = true
		createMatch({
			matchId = active.matchId,
			roster = roster,
			ai = tonumber(active.ai) or 0,
			difficulty = active.difficulty,
			accessCode = if type(active.accessCode) == "string" then active.accessCode else nil,
		})
		for _, r in active.roster do
			if arrived[r.userId] then
				ReconnectService.clearEntry(r.userId)
			end
		end
		-- Anyone who arrived but is not on the roster goes back to a lobby.
		for userId, player in arrived do
			if not inRoster(active, userId) and player.Parent == Players then
				Net.notify(player, "NOT_IN_THIS_MATCH")
				ReconnectService.toLobby({ player })
			end
		end
	end)
end

return MatchService
