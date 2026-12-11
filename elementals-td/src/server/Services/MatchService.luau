--!nonstrict
-- MatchService: Roblox wrapper around the pure Logic/Match simulation.
--   * Fixed timestep on Heartbeat (dt = 1/tickRate, at most 5 steps per frame; backlog dropped).
--   * MatchCommand (already validated by SecurityService) -> match:command -> CommandResult.
--     {type="view", target} is handled here only: chooses the inspected board for snapshots.
--   * Events drained every tick, batched per recipient per frame (to="*" = everyone attached,
--     including eliminated players who now spectate).
--   * MatchState at 4 Hz (public to all, private to its owner, next wave description).
--   * MonsterSnapshot (unreliable) for own board (10 Hz, 5 Hz above SNAPSHOT_BUSY monsters) and
--     the inspected board (5 Hz); a board whose monsters did not change is not re-sent, except
--     as a keep-alive every SNAPSHOT_KEEPALIVE s (the client drops boards after 0.6 s).
--   * Disconnect / rejoin, forfeit, post-match choices.
--   * Results (docs/MULTIPLAYER.md §3): every human's result is recorded exactly once, as soon as
--     it is final: at their elimination (lives, forfeit "left", reconnect window expired) or at the
--     match end for the players still standing. ProfileService writes it directly if this server
--     holds the profile lock, else into the player's results inbox. A server shutting down with a
--     running match records the remaining humans as "aborted" (no placement). An ended match whose
--     end-of-match hand-off failed is completed on the next tick, on abort, or at shutdown (QA F-M3).
--   * No-shows (QA F-M1): rostered humans not on the server when the match is created are left out
--     of it (ranked is decided from the humans actually present) and get an "aborted" result.
--   * Bots (owner decision O-4): spec.bots = { difficulty... } -> AI.new(difficulty, botSeed + i) (botSeed independent of the wave seed).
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
-- UnreliableRemoteEvent payloads are capped (~900 bytes): Snapshot.encodeBoard splits a board into chunks below that.
local POST_MATCH_SECONDS = 45
local SNAPSHOT_BUSY = 150 -- own board above this many monsters: 5 Hz instead of 10 Hz
local SNAPSHOT_KEEPALIVE = 0.4 -- resend an unchanged board after this long (client drops it after 0.6 s)
local ROSTER_WAIT_SECONDS = 30
-- Fallback roster only (MemoryStore config unreadable): never start before this, even if the
-- client-relayed hints say everyone is here, so one client claiming rosterSize = 1 cannot start the
-- match before the rest of the real roster arrived (QA F-m18).
local FALLBACK_MIN_WAIT_SECONDS = 10
-- ClientReady re-sends MatchInit (all towers of all boards) at most this often per player (QA F-m14).
local INIT_RESEND_SECONDS = 3
local MAX_TICK_ERRORS = 20
-- Avatars are parked anchored just below the middle of the board field: hidden under the
-- ground, but close enough that content streaming (if enabled) still covers every board.
local PARK_CFRAME = CFrame.new((Layout.boardCenter(1) + Layout.boardCenter(Config.Match.maxPlayers)) / 2 - Vector3.new(0, 30, 0))

local serverMode = "lobby" -- "lobby" (Studio in-process matches) | "match" (reserved server)
local contexts: { any } = {}
local ctxByPlayer: { [Player]: any } = {}
local returnToLobbyHandler: ((Player, any?) -> ())? = nil
local rng = Random.new()
-- Snapshot frame numbers continue across every match on this server. The client keeps one
-- Snapshot assembler for its whole session and drops a frame that is "up to 1000 behind" the last
-- one it saw per slot, so a rematch (same reserved server) or a second in-process match in Studio
-- restarting at frame 1 had its own board stay invisible until the new counter passed the old one.
local snapshotFrameCounter = 0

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

-- Normalises a bot list: valid difficulty names only, at most maxPlayers - 1. Accepts the old
-- { ai = n, difficulty = d } form too (configs written by an older lobby build).
local function normalizeBots(bots: any, ai: any, difficulty: any): { string }
	local out = {}
	local maxBots = Config.Match.maxPlayers - 1
	if type(bots) == "table" then
		for i = 1, math.min(#bots, maxBots) do
			local d = bots[i]
			if type(d) == "string" and SecurityService.DIFFICULTIES[d] then
				table.insert(out, d)
			end
		end
	elseif type(ai) == "number" and ai == ai and ai % 1 == 0 then
		local d = if type(difficulty) == "string" and SecurityService.DIFFICULTIES[difficulty]
			then difficulty
			else SecurityService.DEFAULT_DIFFICULTY
		for _ = 1, math.clamp(ai, 0, maxBots) do
			table.insert(out, d)
		end
	end
	return out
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
	ctx.sent[player] = nil
	ctx.initAt[player] = nil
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
		ranked = m.ranked == true, -- O-4: shown in the HUD/results; decided at start
		time = m.time,
		wave = m.waveIndex,
		nextWaveIn = m:timeToNextWave(),
		phase = m.phase,
		seed = m.seed, -- wave seed: everyone faces the same waves, so revealing them is fair (upcoming-waves preview)
		towers = towers, -- flat { owner, id, x, y, element, level } list so a rejoining client can rebuild its view
	}
end

local function sendInit(ctx: any, player: Player)
	ctx.initAt[player] = os.clock()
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

local function statePayload(ctx: any, pid: string, pub: any, nextWave: any): any
	local m = ctx.match
	return {
		time = m.time,
		wave = m.waveIndex,
		nextWaveIn = m:timeToNextWave(),
		phase = m.phase,
		public = pub,
		private = m:privateState(pid),
		nextWave = nextWave,
	}
end

local function sendState(ctx: any)
	local pub = ctx.match:publicState()
	local nextWave = nextWaveDescription(ctx)
	for pid, player in ctx.humans do
		Net.send("MatchState", player, statePayload(ctx, pid, pub, nextWave))
	end
end

-- One player's MatchState only (rejoin / ClientReady): never fan a single client's request out to
-- every player in the match (QA F-m14).
local function sendStateTo(ctx: any, player: Player)
	Net.send("MatchState", player, statePayload(ctx, pidOf(player), ctx.match:publicState(), nextWaveDescription(ctx)))
end

-- Cheap change detector for one board: count + quantised positions, hp and status flags.
-- Two frames with the same signature look identical on the client (sums can collide, which only
-- delays an update until the keep-alive).
local function boardSignature(monsters: { any }): string
	local sx, sy, sh, sf = 0, 0, 0, 0
	for _, mo in monsters do
		sx += math.floor(mo.px * 50 + 0.5) * (mo.id % 7 + 1)
		sy += math.floor(mo.py * 50 + 0.5) * (mo.id % 5 + 1)
		sh += math.floor(mo.hp / math.max(1, mo.maxHp) * 255 + 0.5)
		sf += (if mo.slowLeft > 0 then 1 else 0) + (if mo.burnLeft > 0 then 2 else 0) + (if mo.shield > 0 then 4 else 0) + (if mo.juggled then 8 else 0)
	end
	return string.format("%d|%d|%d|%d|%d", #monsters, sx, sy, sh, sf)
end

local function sendSnapshots(ctx: any)
	local m = ctx.match
	snapshotFrameCounter = (snapshotFrameCounter + 1) % 65536
	ctx.snapshotFrame = snapshotFrameCounter
	local frame = ctx.snapshotFrame
	local now = os.clock()
	local packetCache: { [string]: { buffer } } = {}
	local sigCache: { [string]: string } = {}
	local function signature(pid: string): string
		local sig = sigCache[pid]
		if not sig then
			local p = m.players[pid]
			sig = if p then boardSignature(p.board.monsters) else ""
			sigCache[pid] = sig
		end
		return sig
	end
	local function packets(pid: string): { buffer }
		local c = packetCache[pid]
		if c then
			return c
		end
		c = {}
		local p = m.players[pid]
		local slot = ctx.slots[pid]
		if p and slot then
			c = Snapshot.encodeBoard(slot, p.board.monsters, frame)
		end
		packetCache[pid] = c
		return c
	end
	local remote = Net.remote("MonsterSnapshot")
	-- Sends board `pid` to `player` unless the client already has an identical picture that is
	-- still fresh.
	local function sendBoard(player: Player, pid: string)
		local sent = ctx.sent[player]
		if not sent then
			sent = {}
			ctx.sent[player] = sent
		end
		local sig = signature(pid)
		local last = sent[pid]
		if last and last.sig == sig and now - last.at < SNAPSHOT_KEEPALIVE then
			return
		end
		sent[pid] = { sig = sig, at = now }
		for _, buf in packets(pid) do
			remote:FireClient(player, buf)
		end
	end
	for pid, player in ctx.humans do
		if player.Parent == Players then
			local own = m.players[pid]
			-- Own board: 10 Hz, or 5 Hz (even frames) when it is very busy (REVIEW M4).
			if own and (#own.board.monsters <= SNAPSHOT_BUSY or frame % 2 == 0) then
				sendBoard(player, pid)
			end
			-- The inspected opponent board: 5 Hz on odd frames, so it never shares a frame with a
			-- busy own board.
			local view = ctx.views[player]
			if view and view ~= pid and frame % 2 == 1 then
				sendBoard(player, view)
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

-- Forward declaration: defined with the result helpers below.
local recordNoShow: (ctx: any, pid: string, mode: string) -> ()

-- spec = { matchId?, roster = { { id, name, player? } }, bots = { difficulty... }, accessCode? }
-- Roster entries whose player is not on this server when the match is created are no-shows
-- (teleport failed, client closed during the teleport): they are left out of the match, so the
-- ranked flag reflects the humans actually present, and get an "aborted" result instead of a
-- disconnect forfeit (QA F-M1). Returns nil, after recording the no-shows, when no rostered human
-- is present at all.
local function createMatch(spec: any): any?
	local seed = rng:NextInteger(1, 2147483646)
	-- Separate bot seed: the wave seed is sent to clients (upcoming-waves preview), bot RNG is not.
	local botSeed = rng:NextInteger(1, 2147483646)
	local m = MatchLogic.new({ seed = seed })
	local ctx = {
		id = spec.matchId or HttpService:GenerateGUID(false),
		match = m,
		bots = normalizeBots(spec.bots, spec.ai, spec.difficulty),
		-- D-PRIVATE-UNRANKED: launched from a (paid) private server -> never ranked.
		forceUnranked = spec.unranked == true,
		accessCode = spec.accessCode,
		recorded = {}, -- [pid] = true once that human's result went to ProfileService
		sent = {}, -- [Player] = { [pid] = { sig, at } } last snapshot per board (bandwidth)
		humans = {}, -- [pid] = Player (attached & connected)
		humanIds = {}, -- roster order
		names = {},
		slots = {}, -- [pid] = board slot
		views = {}, -- [Player] = inspected pid
		initAt = {}, -- [Player] = os.clock() of the last MatchInit (ClientReady throttle)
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
	local seen: { [string]: boolean } = {}
	local noShows: { string } = {}
	for _, r in spec.roster do
		if slot >= Config.Match.maxPlayers then
			break
		end
		if seen[r.id] then
			continue -- duplicate roster entry
		end
		seen[r.id] = true
		if not (r.player and r.player.Parent == Players) then
			table.insert(noShows, r.id)
			continue
		end
		slot += 1
		m:addPlayer(r.id, { name = r.name, isBot = false })
		ctx.slots[r.id] = slot
		ctx.names[r.id] = r.name
		table.insert(ctx.humanIds, r.id)
	end
	-- What the lobby showed before the start (O-4): used to tell players when the actual lineup
	-- differs.
	local promisedRanked = MatchLogic.isRankedLineup(#ctx.humanIds + #noShows, #ctx.bots) and not ctx.forceUnranked
	if #ctx.humanIds == 0 then
		local mode = kindFor(#noShows, #ctx.bots)
		for _, pid in noShows do
			recordNoShow(ctx, pid, mode)
		end
		warn(string.format("[MatchService] match %s not started: none of the %d rostered players arrived", ctx.id, #noShows))
		return nil
	end
	local bots = 0
	if #ctx.bots > 0 then
		local AI = loadAI()
		for i, difficulty in ctx.bots do
			if not AI or slot >= Config.Match.maxPlayers then
				break
			end
			local botId = "bot" .. i
			local ok, controller = pcall(AI.new, difficulty, botSeed + i)
			if ok and type(controller) == "table" and type(controller.update) == "function" then
				slot += 1
				bots += 1
				m:addPlayer(botId, {
					name = "Bot " .. i .. " · " .. difficulty,
					isBot = true,
					difficulty = difficulty,
					controller = safeController(controller, botId),
				})
				ctx.slots[botId] = slot
			else
				warn("[MatchService] AI.new failed:", controller)
			end
		end
	end
	ctx.kind = kindFor(#ctx.humanIds, bots)
	-- A lineup that was shown with AI fillers never becomes ranked because the bots failed to load
	-- (QA F-m10): the ranked flag must match what the lobby promised or be stricter.
	local botsMissing = bots < #ctx.bots
	m:start({ unranked = botsMissing or ctx.forceUnranked })
	for _, r in spec.roster do
		if r.player and ctx.slots[r.id] and ctx.humans[r.id] == nil and r.player.Parent == Players then
			attach(ctx, r.player)
		end
	end
	table.insert(contexts, ctx)
	for _, pid in noShows do
		recordNoShow(ctx, pid, ctx.kind)
	end
	for _, player in ctx.humans do
		sendInit(ctx, player)
		if botsMissing then
			Net.notify(player, "BOTS_UNAVAILABLE")
		elseif promisedRanked and not m.ranked then
			Net.notify(player, "MATCH_UNRANKED_NO_SHOW")
		end
	end
	sendState(ctx)
	print(string.format(
		"[MatchService] match %s started: %d humans (%d no-shows), %d/%d bots, %s, %s",
		ctx.id,
		#ctx.humanIds,
		#noShows,
		bots,
		#ctx.bots,
		ctx.kind,
		if m.ranked then "ranked" else "unranked"
	))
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

local onMatchEnded: (ctx: any) -> () -- defined with the result helpers below

local function maybeClose(ctx: any)
	if ctx.destroyed or next(ctx.humans) ~= nil then
		return
	end
	if ctx.match.phase == "ended" and not ctx.post then
		-- Never drop an ended match before its hand-off (QA F-M3): onMatchEnded records the results
		-- and calls maybeClose again once ctx.post is set.
		onMatchEnded(ctx)
		return
	end
	-- Nobody attached. A running match keeps going for the reconnect grace period (the Logic
	-- forfeits absent players after reconnectSeconds and then ends the match by itself).
	if ctx.match.phase ~= "running" then
		destroyContext(ctx)
	end
end

-- Sends a player back to the lobby (teleport in match servers, in-process in Studio).
-- autoJoin: "New match" - the lobby puts the player straight into a waiting box.
-- forced: the server decided (match aborted, post-match timer ran out), not the player. A teleport
-- reloads the client, but in Studio the client is still on its match screen, so it is told with
-- RETURNED_TO_LOBBY (the client glue in init.client.luau then switches to the lobby).
local function leaveToLobby(ctx: any, player: Player, autoJoin: boolean?, forced: boolean?)
	local pid = pidOf(player)
	ctx.leftDeliberately[pid] = true
	detach(ctx, player)
	if serverMode == "match" then
		ReconnectService.clearEntry(player.UserId)
		ReconnectService.toLobby({ player }, if autoJoin then { autoJoin = true } else nil)
	elseif returnToLobbyHandler then
		if forced then
			Net.notify(player, "RETURNED_TO_LOBBY")
		end
		returnToLobbyHandler(player, { autoJoin = autoJoin == true })
	end
	maybeClose(ctx)
end

local BOT_RANK = { Beginner = 1, Easy = 2, Normal = 3, Hard = 4, Expert = 5, Legendary = 6 }

-- Records one human's final result, exactly once per match (ctx.recorded). Called at their
-- elimination (placement is final from then on), at match end for the survivors, and with
-- aborted = true for anyone left when a running match is torn down.
local function recordFor(ctx: any, pid: string, aborted: boolean?)
	if ctx.recorded[pid] then
		return
	end
	local m = ctx.match
	local p = m.players[pid]
	local userId = tonumber(pid)
	if not p or p.isBot or not userId then
		return
	end
	ctx.recorded[pid] = true
	local elements = { Fire = 0, Water = 0, Earth = 0, Air = 0 }
	for _, t in p.board.towers do
		if elements[t.element] then
			elements[t.element] += 1
		end
	end
	local stats = p.board.stats or {}
	-- Track 9 request (progression XP): field size and the strongest bot's difficulty, if any.
	local topBot, topRank = nil, 0
	for _, id in m.order do
		local q = m.players[id]
		local rank = q.isBot and BOT_RANK[q.difficulty or ""] or 0
		if rank > topRank then
			topBot, topRank = q.difficulty, rank
		end
	end
	local ok, err = pcall(ProfileService.recordMatch, userId, ctx.id, {
		players = #m.order,
		topBot = topBot,
		placement = if aborted then nil else p.placement,
		kills = stats.kills or 0,
		monstersSent = stats.monstersSent or 0,
		wavesSurvived = p.wavesSurvived or math.max(0, m.waveIndex - 1),
		mode = ctx.kind,
		ranked = m:rankedResult(), -- D-RANKED-MIN: ranked only from wave 5
		aborted = aborted == true,
		reason = if aborted then "aborted" else p.eliminatedReason,
		elements = elements,
	})
	if not ok then
		warn("[MatchService] recordMatch failed for", pid, err)
	end
end

-- A rostered human who never reached this server (QA F-M1): "aborted" result, never ranked, no
-- placement, and no disconnect forfeit. Their reconnect entry is cleared so the lobby does not
-- send them into a match they are not part of.
recordNoShow = function(ctx: any, pid: string, mode: string)
	if ctx.recorded[pid] then
		return
	end
	local userId = tonumber(pid)
	if not userId then
		return
	end
	ctx.recorded[pid] = true
	local ok, err = pcall(ProfileService.recordMatch, userId, ctx.id, {
		placement = nil,
		kills = 0,
		monstersSent = 0,
		wavesSurvived = 0,
		mode = mode,
		ranked = false,
		aborted = true,
		reason = "noShow",
		elements = { Fire = 0, Water = 0, Earth = 0, Air = 0 },
	})
	if not ok then
		warn("[MatchService] recordMatch (no-show) failed for", pid, err)
	end
	if serverMode == "match" then
		ReconnectService.clearEntry(userId)
	end
end

-- Running match torn down (tick errors, server shutdown): whoever has no result yet gets an
-- "aborted" one, so matchesPlayed and the inbox stay consistent.
local function recordAborted(ctx: any)
	for _, pid in ctx.humanIds do
		recordFor(ctx, pid, true)
	end
end

-- Final results of an ended match for every human (exactly once each via ctx.recorded). Safe to
-- call any number of times, also when the end-of-match hand-off never ran (QA F-M3).
local function recordEndResults(ctx: any)
	local results = ctx.match.results
	if ctx.match.phase ~= "ended" or type(results) ~= "table" then
		return
	end
	for _, entry in results.players do
		if not entry.isBot then
			recordFor(ctx, entry.id, false)
		end
	end
end

-- Whatever state the context is in, make sure every human has a result: final results for an
-- ended match, "aborted" for anyone else (running match, or an ended one missing a result).
local function recordOutstanding(ctx: any)
	recordEndResults(ctx)
	recordAborted(ctx)
end

-- End-of-match hand-off. Runs once (guarded by ctx.post). Results are recorded FIRST and every
-- network step is isolated, so an error while messaging clients can never cost a result or leave
-- the context without post-match state (QA F-M3). If anything here still throws, ctx.post is not
-- set and the next tick runs it again; recording is idempotent.
onMatchEnded = function(ctx: any)
	if ctx.post then
		return
	end
	recordEndResults(ctx)
	local m = ctx.match
	local okState, errState = pcall(sendState, ctx)
	if not okState then
		warn("[MatchService] final MatchState failed in", ctx.id, errState)
	end
	local results = m:takeResultsOnce()
	if results then
		results.matchId = ctx.id
		results.mode = ctx.kind
		results.ranked = m:rankedResult()
		for _, player in ctx.humans do
			local ok, err = pcall(Net.send, "MatchResults", player, results)
			if not ok then
				warn("[MatchService] MatchResults failed for", player.UserId, err)
			end
		end
	end
	if serverMode == "match" then
		for _, pid in ctx.humanIds do
			local userId = tonumber(pid)
			if userId then
				ReconnectService.clearEntry(userId)
			end
		end
		task.spawn(ReconnectService.markMatchClosed, game.PrivateServerId)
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
				leaveToLobby(ctx, player, false, true) -- did not choose before the post-match timer ran out
			end
		end
	end
	destroyContext(ctx)
	if #rematch > 0 then
		createMatch({ roster = rematch, bots = ctx.bots, accessCode = ctx.accessCode, unranked = ctx.forceUnranked })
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
		if m.phase == "ended" and not ctx.post then
			-- The tick that ended the match failed before its hand-off (QA F-M3): do it now.
			onMatchEnded(ctx)
		elseif ctx.post then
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
			if item.ev.t == "playerEliminated" then
				-- Placement is final now: record this human's result immediately (they may already
				-- be gone: forfeit, reconnect window expired).
				recordFor(ctx, item.ev.player, false)
				-- An eliminated human no longer needs a reconnect slot.
				local userId = tonumber(item.ev.player)
				if serverMode == "match" and userId then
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
					-- Running: "aborted" for everyone without a result. Ended but never handed off:
					-- the final results first (QA F-M3).
					if ctx.match.phase == "running" or (ctx.match.phase == "ended" and not ctx.post) then
						recordOutstanding(ctx)
					end
					for _, player in table.clone(ctx.humans) do
						Net.notify(player, "MATCH_ABORTED")
						leaveToLobby(ctx, player, false, true)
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
		-- Leaving while alive forfeits immediately (reason "left"); the result is recorded on the
		-- next tick, when the Logic resolves the forfeit.
		if m.phase == "running" then
			m:forfeit(pid)
		end
		leaveToLobby(ctx, player, choice == "newMatch")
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
			sendStateTo(ctx, player)
			return true
		end
	end
	return false
end

-- ===== Public API ============================================================================

function MatchService.isInMatch(player: Player): boolean
	return ctxByPlayer[player] ~= nil
end

-- ClientReady while in a match: resend everything the client needs to (re)build its view, to that
-- client only. MatchInit (every tower of every board, can be tens of KB) at most once per
-- INIT_RESEND_SECONDS per player; a client that got one moments ago (e.g. on rejoin) already has it
-- queued, because reliable events wait for the client's handler (QA F-m14).
function MatchService.resendInit(player: Player): boolean
	local ctx = ctxByPlayer[player]
	if not ctx then
		return false
	end
	local last = ctx.initAt[player]
	if not last or os.clock() - last >= INIT_RESEND_SECONDS then
		sendInit(ctx, player)
	end
	sendStateTo(ctx, player)
	return true
end

function MatchService.setReturnToLobbyHandler(fn: (Player, any?) -> ())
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

-- opts = { bots = { difficulty... } } (or the old { ai, difficulty })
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
	createMatch({ roster = roster, bots = opts.bots, ai = opts.ai, difficulty = opts.difficulty, unranked = opts.unranked == true })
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
	-- Server shutting down with matches still running (e.g. a reserved server whose last player
	-- left during the reconnect window): record everyone who has no result yet.
	ProfileService.addCloseHook(function()
		for _, ctx in contexts do
			-- Running matches, and ended matches whose end-of-match hand-off never ran (QA F-M3).
			local phase = ctx.match.phase
			if not ctx.destroyed and (phase == "running" or (phase == "ended" and not ctx.post)) then
				recordOutstanding(ctx)
				if serverMode == "match" then
					for _, pid in ctx.humanIds do
						local userId = tonumber(pid)
						if userId then
							ReconnectService.clearEntry(userId)
						end
					end
				end
			end
		end
		if serverMode == "match" then
			ReconnectService.markMatchClosed(game.PrivateServerId)
		end
	end)
end

-- Lobby server (Studio in-process matches; live lobbies only use isInMatch = false).
function MatchService.start()
	commonStart("lobby")
end

-- ===== Match (reserved) server ===============================================================

-- Teleport data is relayed by the client, so it is never trusted for anything that matters
-- (REVIEW m6). It only yields a hint: how many players to wait for, and a proposed bot list.
-- Returns { rosterSize, bots } or nil.
local function hintFromJoinData(player: Player): any?
	local ok, joinData = pcall(function()
		return player:GetJoinData()
	end)
	local data = ok and type(joinData) == "table" and joinData.TeleportData or nil
	if type(data) ~= "table" then
		return nil
	end
	local size = if type(data.roster) == "table" then #data.roster else 0
	return {
		rosterSize = math.clamp(size, 0, Config.Match.maxPlayers),
		bots = normalizeBots(data.bots, data.ai, data.difficulty),
		unranked = data.unranked == true,
	}
end

local function sameBots(a: { string }, b: { string }): boolean
	if #a ~= #b then
		return false
	end
	for i, d in a do
		if b[i] ~= d then
			return false
		end
	end
	return true
end

-- Fallback when the lobby's MemoryStore config cannot be read:
--   * roster = the players actually on this server. A reserved server can only be entered through
--     a server-side TeleportAsync with its access code, so presence is server-verified; the
--     client-relayed roster is ignored.
--   * matchId = derived from game.PrivateServerId (server-side, unique per reserved server).
--   * bots = only if EVERY arrived player relayed the same list (a single exploiting client cannot
--     add bots to other people's match; alone it only affects its own unranked game).
local function fallbackConfig(arrived: { [number]: Player }, hints: { [number]: any }): any
	local roster = {}
	local bots: { string }? = nil
	local agreed = true
	local unranked = false -- any player's hint makes it unranked (only ever the safe direction)
	for userId, player in arrived do
		table.insert(roster, { userId = userId, name = player.DisplayName })
		local h = hints[userId]
		local hb = if h then h.bots else {}
		if h and h.unranked then
			unranked = true
		end
		if bots == nil then
			bots = hb
		elseif not sameBots(bots, hb) then
			agreed = false
		end
	end
	table.sort(roster, function(x, y)
		return x.userId < y.userId
	end)
	return {
		matchId = "ps-" .. (if game.PrivateServerId ~= "" then game.PrivateServerId else HttpService:GenerateGUID(false)),
		roster = roster,
		bots = if agreed and bots then bots else {},
		unranked = unranked,
		accessCode = nil,
	}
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
	local hints: { [number]: any } = {}
	local started = false
	local closed = false
	local cfg = nil

	-- Sends a player who cannot play here back to a lobby. Their reconnect entry is cleared first:
	-- otherwise the lobby would see it and teleport them straight back here, again and again until
	-- the entry expired.
	local function bounce(player: Player, key: string)
		ReconnectService.clearEntry(player.UserId)
		Net.notify(player, key)
		ReconnectService.toLobby({ player })
	end

	local function onAdded(player: Player)
		if closed then
			bounce(player, "MATCH_ALREADY_OVER")
			return
		end
		if started then
			if not MatchService.tryRejoin(player) then
				-- Not part of this match (or left it on purpose): back to a lobby.
				bounce(player, "NOT_IN_THIS_MATCH")
			end
			return
		end
		arrived[player.UserId] = player
		hints[player.UserId] = hintFromJoinData(player)
	end
	Players.PlayerAdded:Connect(onAdded)
	Players.PlayerRemoving:Connect(function(player)
		if not started then
			arrived[player.UserId] = nil
			hints[player.UserId] = nil
		end
	end)
	for _, p in Players:GetPlayers() do
		onAdded(p)
	end

	task.spawn(function()
		cfg = ReconnectService.readMatchConfig(game.PrivateServerId)
		if cfg and (cfg.closed or cfg.startedAt ~= nil) then
			-- This reserved server already hosted its match (restarted with the same access code,
			-- e.g. by a late reconnect). Never replay it under the same matchId: `closed` covers a
			-- normal end or shutdown, `startedAt` a crashed instance that never closed it (QA F-m5).
			closed = true
			for _, player in arrived do
				if player.Parent == Players then
					bounce(player, "MATCH_ALREADY_OVER")
				end
			end
			return
		end
		if cfg and type(cfg.roster) ~= "table" then
			cfg = nil
		end
		local waitStart = os.clock()
		local deadline = waitStart + ROSTER_WAIT_SECONDS
		while true do
			local everyone = false
			if cfg then
				everyone = true
				for _, r in cfg.roster do
					if not arrived[r.userId] then
						everyone = false
						break
					end
				end
			else
				-- No trusted roster: wait for as many players as the hints announce (never more
				-- than maxPlayers), then start with whoever is here.
				local expected, present = 0, 0
				for userId in arrived do
					present += 1
					local h = hints[userId]
					expected = math.max(expected, if h then h.rosterSize else 0)
				end
				everyone = present > 0 and present >= expected and os.clock() - waitStart >= FALLBACK_MIN_WAIT_SECONDS
			end
			if everyone then
				break
			end
			if os.clock() >= deadline and next(arrived) ~= nil then
				break
			end
			task.wait(0.5)
		end
		local active = cfg
		if not active then
			warn("[MatchService] no match config in MemoryStore; roster = players present on this server")
			active = fallbackConfig(arrived, hints)
		end
		local roster = {}
		for _, r in active.roster do
			if type(r) == "table" and type(r.userId) == "number" then
				local player = arrived[r.userId]
				table.insert(roster, {
					id = tostring(r.userId),
					name = if player then player.DisplayName elseif type(r.name) == "string" then r.name else tostring(r.userId),
					player = player,
				})
			end
		end
		started = true
		local ctx = createMatch({
			matchId = if type(active.matchId) == "string" then active.matchId else nil,
			roster = roster,
			bots = active.bots,
			ai = active.ai, -- configs from an older lobby build
			difficulty = active.difficulty,
			unranked = active.unranked == true,
			accessCode = if type(active.accessCode) == "string" then active.accessCode else nil,
		})
		if not ctx then
			-- Nobody on the roster arrived (QA F-M1): every no-show got an "aborted" result. Close the
			-- config so a restart of this reserved server never replays it; late arrivals and anyone
			-- here who is not on the roster go back to a lobby.
			closed = true
			task.spawn(ReconnectService.markMatchClosed, game.PrivateServerId)
		else
			-- If this instance crashes, a restart with the same access code must not replay the match
			-- (QA F-m5); a normal end or shutdown additionally marks the config closed.
			task.spawn(ReconnectService.markMatchStarted, game.PrivateServerId)
		end
		for _, r in active.roster do
			if type(r) == "table" and arrived[r.userId] then
				ReconnectService.clearEntry(r.userId)
			end
		end
		-- Anyone who arrived but is not on the roster goes back to a lobby.
		for userId, player in arrived do
			if player.Parent == Players and (closed or not inRoster(active, userId)) then
				bounce(player, if closed then "MATCH_ALREADY_OVER" else "NOT_IN_THIS_MATCH")
			end
		end
	end)
end

return MatchService
