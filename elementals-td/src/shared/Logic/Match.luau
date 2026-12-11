--!strict
-- Headless, deterministic match simulation. Used unchanged by:
--   * the Roblox server (MatchService steps it from Heartbeat with a fixed timestep),
--   * the Luau test suite, and
--   * (ported) the Python balance simulator.
-- It never touches Instances, Players, remotes or DataStores.
local Config = require(script.Parent.Parent.Config)
local Board = require(script.Parent.Board)
local Waves = require(script.Parent.Waves)

local Match = {}
Match.__index = Match

export type PlayerSpec = {
	name: string?,
	isBot: boolean?,
	difficulty: string?,
	controller: any?, -- object with :update(match, playerId, dt)
}

export type Options = {
	seed: number,
	maxTime: number?, -- safety stop for simulations; real matches have no time limit (Decision 30)
}

Match.QUANTITIES = table.freeze({ 1, 5, 10 })

function Match.new(options: Options)
	local self = {
		seed = options.seed,
		maxTime = options.maxTime,
		time = 0,
		phase = "lobby", -- lobby -> running -> ended
		waveIndex = 0, -- last wave started
		nextWaveAt = Config.Waves.prepSeconds,
		players = {} :: { [string]: any },
		order = {} :: { string }, -- join order, used for deterministic iteration
		transit = {} :: { any },
		outbox = {} :: { any },
		results = nil :: any,
		resultsRecorded = false,
		ranked = false, -- decided at start(); see Match.isRankedLineup
		nextPlacementEliminated = 0,
	}
	return setmetatable(self, Match)
end

-- Owner decision (9 Dec, #4): only matches between at least two humans and no AI are ranked.
-- Solo vs AI and multiplayer with AI fillers are unranked.
function Match.isRankedLineup(humans: number, bots: number): boolean
	return humans >= 2 and bots == 0
end

function Match.addPlayer(self: any, id: string, spec: PlayerSpec)
	assert(self.phase == "lobby", "cannot join a running match")
	assert(not self.players[id], "duplicate player " .. id)
	assert(#self.order < Config.Match.maxPlayers, "match full")
	self.players[id] = {
		id = id,
		name = spec.name or id,
		isBot = spec.isBot == true,
		difficulty = spec.difficulty,
		controller = spec.controller,
		board = Board.new(id),
		connected = true,
		disconnectedAt = nil,
		placement = nil,
		eliminatedAt = nil,
		eliminatedReason = nil,
		history = {},
	}
	table.insert(self.order, id)
end

-- opts.unranked forces an unranked match even when the lineup would qualify, e.g. when the lobby
-- promised AI fillers that could not be created: the lineup players agreed to was unranked, so the
-- match must not silently become ranked (QA F-m10).
function Match.start(self: any, opts: { unranked: boolean? }?)
	assert(self.phase == "lobby")
	assert(#self.order >= 1, "no players")
	self.phase = "running"
	local humans = self:humanCount(false)
	self.ranked = Match.isRankedLineup(humans, #self.order - humans) and not (opts and opts.unranked == true)
	self:emit("*", { t = "matchStarted", firstWaveAt = self.nextWaveAt, ranked = self.ranked })
end

-- Owner decision D-RANKED-MIN (11 Dec): a ranked lineup only counts as ranked in results once the
-- match has reached this wave. Blocks gifting wins by forfeiting at once; results recorded before
-- that (an early forfeit or elimination) are unranked.
Match.RANKED_MIN_WAVE = 5

function Match.rankedResult(self: any): boolean
	return self.ranked == true and self.waveIndex >= Match.RANKED_MIN_WAVE
end

function Match.emit(self: any, to: string, ev: any)
	table.insert(self.outbox, { to = to, ev = ev })
end

function Match.drainEvents(self: any): { any }
	local out = self.outbox
	self.outbox = {}
	return out
end

function Match.alivePlayers(self: any): { string }
	local list = {}
	for _, id in self.order do
		local p = self.players[id]
		if not p.board.eliminated then
			table.insert(list, id)
		end
	end
	return list
end

function Match.humanCount(self: any, aliveOnly: boolean): number
	local n = 0
	for _, id in self.order do
		local p = self.players[id]
		if not p.isBot and (not aliveOnly or not p.board.eliminated) then
			n += 1
		end
	end
	return n
end

function Match.nextWave(self: any): any
	return Waves.generate(self.waveIndex + 1, self.seed)
end

function Match.timeToNextWave(self: any): number
	return math.max(0, self.nextWaveAt - self.time)
end

-- ===== Commands (the only way players and bots change the game) =======================

local function sentHpMult(self: any): number
	return Waves.sentHpMult(self.waveIndex)
end

function Match.sendMonsters(self: any, attackerId: string, typeId: string, quantity: any, target: string)
	local E = Config.Economy
	local attacker = self.players[attackerId]
	if not attacker or attacker.board.eliminated then
		return false, "ELIMINATED", nil
	end
	local def = Config.monsterById[typeId]
	if not def or not def.purchasable then
		return false, "BAD_MONSTER", nil
	end
	local targets = {}
	if target == "ALL" then
		for _, id in self:alivePlayers() do
			if id ~= attackerId then
				table.insert(targets, id)
			end
		end
	else
		local p = self.players[target]
		if p and target ~= attackerId and not p.board.eliminated then
			table.insert(targets, target)
		end
	end
	if #targets == 0 then
		return false, "NO_TARGET", nil
	end
	local perPurchase = def.cost * #targets
	local group = def.specials.groupSize or 1
	local qty: number
	if quantity == "MAX" then
		qty = math.floor(attacker.board.gold / perPurchase)
	elseif type(quantity) == "number" and table.find(Match.QUANTITIES, quantity) then
		qty = quantity
		if attacker.board.gold < qty * perPurchase then
			return false, "NOT_ENOUGH_GOLD", nil
		end
	else
		return false, "BAD_QUANTITY", nil
	end
	qty = math.min(qty, E.maxPerPurchase)
	-- Capacity: never charge for monsters a target board could not hold.
	for _, id in targets do
		local b = self.players[id].board
		local incoming = 0
		for _, tr in self.transit do
			if tr.target == id then
				incoming += tr.count
			end
		end
		local free = E.maxQueuedPerBoard - b:liveCount() - incoming
		qty = math.min(qty, math.floor(free / group))
	end
	if qty <= 0 then
		local why = if quantity == "MAX" and attacker.board.gold < perPurchase then "NOT_ENOUGH_GOLD" else "TARGET_FULL"
		return false, why, nil
	end
	local total = qty * perPurchase
	assert(attacker.board:spend(total), "spend failed after validation")
	attacker.board.income += def.income * qty * #targets
	local st = attacker.board.stats
	st.goldSpentMonsters += total
	st.monstersSent += qty * group * #targets
	local hpMult = sentHpMult(self)
	for _, id in targets do
		table.insert(self.transit, {
			arriveAt = self.time + E.transportSeconds,
			target = id,
			source = attackerId,
			typeId = typeId,
			count = qty * group,
			hpMult = hpMult,
		})
		-- Decision 40: discreet warning: no type, no count and no sender (QA F-m13: a modified
		-- client must not learn who attacks it before the monsters arrive).
		self:emit(id, { t = "incomingAttack" })
	end
	self:emit(attackerId, { t = "attackSent", typeId = typeId, quantity = qty, targets = targets, cost = total })
	return true, nil, { quantity = qty, cost = total, targets = targets }
end

function Match.command(self: any, playerId: string, cmd: any): (boolean, string?, any)
	if self.phase ~= "running" then
		return false, "NOT_RUNNING", nil
	end
	local p = self.players[playerId]
	if not p then
		return false, "NOT_IN_MATCH", nil
	end
	if type(cmd) ~= "table" then
		return false, "BAD_COMMAND", nil
	end
	local b = p.board
	local kind = cmd.type
	if kind == "place" then
		local ok, reason = b:place(cmd.x, cmd.y, cmd.element)
		return ok, reason, nil
	elseif kind == "placeRow" then
		if not Config.Towers.towers[cmd.element] then
			return false, "BAD_ELEMENT", nil
		end
		local results = b:placeRow(cmd.x1, cmd.y1, cmd.x2, cmd.y2, cmd.element)
		local placed = 0
		for _, r in results do
			if r.ok then
				placed += 1
			end
		end
		local firstReason = if results[1] then results[1].reason else "EMPTY_ROW"
		return placed > 0, (if placed > 0 then nil else firstReason), results
	elseif kind == "upgrade" then
		local ok, reason = b:upgrade(cmd.x, cmd.y)
		return ok, reason, nil
	elseif kind == "sell" then
		local ok, reason, refund = b:sell(cmd.x, cmd.y)
		return ok, reason, refund
	elseif kind == "send" then
		local ok, reason, data = self:sendMonsters(playerId, cmd.monster, cmd.quantity, cmd.target)
		return ok, reason, data
	end
	return false, "BAD_COMMAND", nil
end

-- ===== Connection handling (Decision 62) ==============================================

function Match.setConnected(self: any, playerId: string, connected: boolean)
	local p = self.players[playerId]
	if not p or p.isBot then
		return
	end
	if connected then
		-- Only a real return is announced (a repeated attach must not toast "reconnected").
		if not p.connected then
			p.connected, p.disconnectedAt = true, nil
			self:emit("*", { t = "playerReconnected", player = playerId })
		end
	elseif p.connected then
		p.connected, p.disconnectedAt = false, self.time
		self:emit("*", { t = "playerDisconnected", player = playerId, graceSeconds = Config.Match.reconnectSeconds })
	end
end

-- A player who leaves for good (chose "back to lobby" while alive) forfeits immediately.
function Match.forfeit(self: any, playerId: string)
	local p = self.players[playerId]
	if p and not p.board.eliminated and self.phase == "running" then
		p.forfeitPending = true
	end
end

-- ===== Simulation =====================================================================

local function startWave(self: any)
	self.waveIndex += 1
	local n = self.waveIndex
	-- Decision 6 settlement rule: income for wave n-1 is paid exactly once, at the moment wave n
	-- starts, to every player still alive. Keyed in the ledger, so it can never be paid twice.
	if n >= 2 then
		for _, id in self:alivePlayers() do
			local b = self.players[id].board
			b:credit(b.income, "income", "income:" .. (n - 1))
		end
	end
	for _, id in self.order do
		local p = self.players[id]
		local b = p.board
		table.insert(p.history, { wave = n, time = self.time, gold = b.gold, income = b.income, lives = b.lives })
	end
	local wave = Waves.generate(n, self.seed)
	for _, id in self:alivePlayers() do
		local b = self.players[id].board
		for _, g in wave.groups do
			for _ = 1, g.count do
				b:enqueue({ typeId = g.id, hpMult = g.hpMult, speedMult = g.speedMult, bountyMult = g.bountyMult, source = "wave", wave = n })
			end
		end
	end
	self:emit("*", { t = "waveStarted", wave = n, isBoss = wave.isBoss, nextWaveAt = self.time + Config.Waves.intervalSeconds })
	self.nextWaveAt += Config.Waves.intervalSeconds
end

local function deliverTransit(self: any)
	local keep = {}
	for _, tr in self.transit do
		if tr.arriveAt <= self.time + 1e-9 then
			local target = self.players[tr.target]
			if target.board.eliminated then
				-- Decision log D-TRANSIT: monsters bound for an eliminated player vanish; the attacker
				-- keeps the income already granted and gets no refund.
				self:emit(tr.source, { t = "attackLost", target = tr.target, count = tr.count })
			else
				for _ = 1, tr.count do
					target.board:enqueue({ typeId = tr.typeId, hpMult = tr.hpMult, speedMult = 1, bountyMult = 1, source = tr.source, wave = nil })
				end
				self:emit(tr.target, { t = "attackArrived", typeId = tr.typeId, count = tr.count, from = tr.source })
			end
		else
			table.insert(keep, tr)
		end
	end
	self.transit = keep
end

-- Placement order inside one tick (Decision log D-TIE): forfeits rank below natural
-- eliminations; then higher remaining lives (least overkill) ranks better; then higher income;
-- players still equal share the better placement.
local function rankKey(p: any): (number, number, number)
	return (if p.forfeitNow then 0 else 1), p.board.lives, p.board.income
end

local function better(a: any, b: any): boolean
	local a1, a2, a3 = rankKey(a)
	local b1, b2, b3 = rankKey(b)
	if a1 ~= b1 then
		return a1 > b1
	end
	if a2 ~= b2 then
		return a2 > b2
	end
	return a3 > b3
end

local function equalRank(a: any, b: any): boolean
	return not better(a, b) and not better(b, a)
end

local function assignPlacements(self: any, group: { any }, offset: number)
	table.sort(group, function(a, b)
		if better(a, b) then
			return true
		end
		if better(b, a) then
			return false
		end
		return table.find(self.order, a.id) < table.find(self.order, b.id)
	end)
	for i, p in group do
		if i > 1 and equalRank(p, group[i - 1]) then
			p.placement = group[i - 1].placement
		else
			p.placement = offset + i
		end
	end
end

local function resolveEliminations(self: any)
	local fallen = {}
	local alive = 0
	for _, id in self.order do
		local p = self.players[id]
		if not p.board.eliminated then
			local timedOut = not p.connected and p.disconnectedAt
				and self.time - p.disconnectedAt >= Config.Match.reconnectSeconds
			p.forfeitNow = p.forfeitPending or timedOut or false
			if p.board.lives <= 0 or p.forfeitNow then
				table.insert(fallen, p)
			else
				alive += 1
			end
		end
	end
	if #fallen == 0 then
		return
	end
	assignPlacements(self, fallen, alive)
	for _, p in fallen do
		p.eliminatedAt = self.time
		p.eliminatedReason = if p.forfeitNow then (if p.forfeitPending then "left" else "disconnected") else "lives"
		p.wavesSurvived = math.max(0, self.waveIndex - 1)
		p.board:eliminate()
		self:emit("*", { t = "playerEliminated", player = p.id, placement = p.placement, reason = p.eliminatedReason })
	end
end

local function checkEnd(self: any)
	local alive = self:alivePlayers()
	local total = #self.order
	local humans = self:humanCount(false)
	local done = false
	if total == 1 then
		done = #alive == 0 -- solo survival ends on elimination
	elseif humans > 0 and self:humanCount(true) == 0 then
		done = true -- no human left to play for (solo vs AI, or every human gone)
	else
		done = #alive <= 1
	end
	if not done and self.maxTime and self.time >= self.maxTime then
		done = true
	end
	if not done then
		return
	end
	-- Rank whoever is still standing.
	local standing = {}
	for _, id in alive do
		local p = self.players[id]
		p.forfeitNow = false
		table.insert(standing, p)
	end
	assignPlacements(self, standing, 0)
	for _, p in standing do
		p.wavesSurvived = math.max(0, self.waveIndex - 1)
	end
	self.phase = "ended"
	self.results = self:buildResults()
	self:emit("*", { t = "matchEnded" })
end

function Match.step(self: any, dt: number)
	if self.phase ~= "running" then
		return
	end
	self.time += dt
	while self.time + 1e-9 >= self.nextWaveAt do
		startWave(self)
	end
	deliverTransit(self)

	-- Bots think with the same command API as humans.
	for _, id in self.order do
		local p = self.players[id]
		if p.controller and not p.board.eliminated then
			p.controller:update(self, id, dt)
		end
	end

	local waveIndex = self.waveIndex
	local spawningDone = function(w: number)
		return w <= waveIndex
	end
	for _, id in self.order do
		local p = self.players[id]
		local b = p.board
		b:step(dt, spawningDone)
		for _, ev in b.events do
			if ev.t == "towerPlaced" or ev.t == "towerUpgraded" or ev.t == "towerSold" then
				ev.owner = id
				self:emit("*", ev)
			elseif ev.t ~= "monsterKilled" then
				self:emit(id, ev)
			end
		end
		table.clear(b.events)
	end
	resolveEliminations(self)
	checkEnd(self)
end

-- ===== Results (Decision 69 / §14) =====================================================

function Match.buildResults(self: any): any
	local list = {}
	for _, id in self.order do
		local p = self.players[id]
		local b = p.board
		table.insert(list, {
			id = id,
			name = p.name,
			isBot = p.isBot,
			placement = p.placement,
			eliminatedAt = p.eliminatedAt,
			eliminatedReason = p.eliminatedReason,
			wavesSurvived = p.wavesSurvived or 0,
			livesLeft = math.max(0, b.lives),
			finalIncome = b.income,
			stats = table.clone(b.stats),
			history = p.history,
		})
	end
	table.sort(list, function(a, b)
		if a.placement ~= b.placement then
			return (a.placement or 99) < (b.placement or 99)
		end
		return a.id < b.id
	end)
	return { duration = self.time, waves = self.waveIndex, seed = self.seed, ranked = self:rankedResult(), players = list }
end

-- Idempotent hand-off of results to persistence: returns the results only the first time.
function Match.takeResultsOnce(self: any): any?
	if self.phase ~= "ended" or self.resultsRecorded then
		return nil
	end
	self.resultsRecorded = true
	return self.results
end

-- Public per-player info (Decision 39: name, lives and income are public; gold is not).
function Match.publicState(self: any): { any }
	local out = {}
	for _, id in self.order do
		local p = self.players[id]
		table.insert(out, {
			id = id,
			name = p.name,
			isBot = p.isBot,
			lives = math.max(0, p.board.lives),
			income = p.board.income,
			eliminated = p.board.eliminated,
			connected = p.connected,
			placement = p.placement,
		})
	end
	return out
end

function Match.privateState(self: any, playerId: string): any
	local p = self.players[playerId]
	if not p then
		return nil
	end
	return { gold = p.board.gold, income = p.board.income, lives = math.max(0, p.board.lives) }
end

return Match
