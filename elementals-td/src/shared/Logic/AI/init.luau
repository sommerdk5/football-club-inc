--!strict
-- Elementals TD bot players (AIService, Decision 57).
--
-- Usage:
--   local ai = AI.new("Hard", seed)
--   match:addPlayer("bot1", { isBot = true, difficulty = "Hard", controller = ai })
-- Match:step() then calls ai:update(match, playerId, dt) every tick.
--
-- Fairness rules (no hidden bonuses):
--   * The AI changes the game ONLY through match:command(playerId, cmd), exactly like a human.
--   * It reads only what a human can see: its own board (including the monsters walking on it),
--     every player's public lives/income, tower placements and levels (public events / inspect)
--     and the public next-wave preview (Decision 64).
--   * It is bound by the same command rate limit as a human client (Remotes.RATE.MatchCommand
--     token bucket): every command it issues, successful or not, costs one token.
--   * Difficulties differ only in decision quality: maze template and build order, element
--     choice, upgrade policy, which monsters it sends, when and at whom, and reaction speed.
--   * Deterministic for a given (difficulty, seed): its only randomness is a Park–Miller Rng.
--
-- Profiles and the fixed, ordered maze templates live in Config/AITemplates.json (generated and
-- validated by tools/balance/templates.py). Every subset of a template is a legal maze, so a cell
-- that is temporarily blocked (a monster stands on it) is simply skipped and retried later.
--
-- Keep in sync with the Python port tools/balance/sim/ai.py (same decisions, same RNG call order).
local Config = require(script.Parent.Parent.Config)
local Remotes = require(script.Parent.Parent.Net.Remotes)
local Combat = require(script.Parent.Combat)
local Rng = require(script.Parent.Rng)
local TowerStats = require(script.Parent.TowerStats)
local Waves = require(script.Parent.Waves)

local AITemplates: any = (Config :: any).AITemplates or require(script.Parent.Parent.Config.AITemplates) :: any

local AI = {}
AI.__index = AI

AI.DIFFICULTIES = { "Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary" }

local QTY = { 10, 5, 1 }

-- Same token bucket as a human client's MatchCommand remote (enforced by SecurityService).
local CMD_RATE: number = Remotes.RATE.MatchCommand.rate
local CMD_BURST: number = Remotes.RATE.MatchCommand.burst

-- Optional profile fields (alpha, Track 7). Missing fields keep the older behaviour, so custom
-- profile tables from the balance tools still work.
local DEFAULTS: { [string]: any } = {
	hesitate = 0, -- chance per think to do nothing at all (slow / distracted player)
	bossPush = false, -- time the saved-up push to land with a boss wave
	bossPrep = false, -- before a boss wave: no new sends, defence first
	upgradeElementAware = false, -- "focus" upgrades weigh the tower's element vs the coming threat
}

local function opt(p: any, k: string): any
	local v = p[k]
	if v == nil then
		return DEFAULTS[k]
	end
	return v
end

-- `profile` is optional: the balance tools pass custom tables; the game uses the difficulty name.
function AI.new(difficulty: string, seed: number, profile: any?)
	local p = profile or AITemplates.difficulties[difficulty]
	assert(p, "unknown AI difficulty " .. tostring(difficulty))
	local rng = Rng.new(seed * 31 + 7)
	local names = p.templates
	local templateName = names[rng:range(1, #names)]
	local template = AITemplates.templates[templateName]
	assert(template, "unknown AI template " .. tostring(templateName))
	local element: string
	if p.elementMode == "single" then
		element = p.elements[rng:range(1, #p.elements)]
	else
		element = p.elements[1]
	end
	local self = {
		difficulty = difficulty,
		p = p,
		rng = rng,
		templateName = templateName,
		cells = template.cells,
		element = element,
		timer = p.thinkInterval * rng:float(), -- staggers bots that share a difficulty
		placed = 0,
		lastLives = nil :: number?,
		calmUntil = 0,
		spentBuild = 0,
		spentUpgrade = 0,
		rotate = 0,
		coverKey = nil :: string?,
		cover = {} :: { [number]: number },
		bursting = false,
		firstFree = 1, -- template index of the first cell that may still be free
		tokens = CMD_BURST, -- command rate limit, exactly like a human client
		waveThreatOf = -1, -- wave index the cached next-wave threat belongs to
		waveThreat = {} :: { [string]: number },
	}
	return setmetatable(self, AI)
end

-- ===== Helpers ===========================================================================

-- Every command costs one token, like a human's MatchCommand remote call.
local function command(self: any, match: any, playerId: string, cmd: any): (boolean, string?, any)
	if self.tokens < 1 then
		return false, "RATE_LIMITED", nil
	end
	self.tokens -= 1
	return match:command(playerId, cmd)
end

-- HP per element (Neutral excluded) of the public next wave plus the sent monsters walking on our
-- own board (both visible to a human). The next-wave part is cached per wave; only called when
-- the bot places or upgrades, never per frame.
local function threatOf(self: any, match: any, board: any): { [string]: number }
	if self.waveThreatOf ~= match.waveIndex then
		local ww: { [string]: number } = {}
		for _, g in match:nextWave().groups do
			local def = Config.monsterById[g.id]
			if def.element ~= "Neutral" then
				ww[def.element] = (ww[def.element] or 0) + def.hp * g.hpMult * g.count
			end
		end
		self.waveThreatOf = match.waveIndex
		self.waveThreat = ww
	end
	local w: { [string]: number } = table.clone(self.waveThreat)
	for _, m in board.monsters do
		if m.alive and m.source ~= "wave" and m.element ~= "Neutral" then
			w[m.element] = (w[m.element] or 0) + m.maxHp
		end
	end
	return w
end

local function elementForNewTower(self: any, match: any, board: any): string
	local p = self.p
	local mode = p.elementMode
	if mode == "single" then
		return self.element
	end
	local els = p.elements
	if mode == "counter" or mode == "adaptive" then
		-- counter: the public next wave only (Decision 64). adaptive: next wave + the sent monsters
		-- on our board. Build the element that is strong vs the main threat element.
		local weight: { [string]: number }
		if mode == "adaptive" then
			weight = threatOf(self, match, board)
		else
			weight = {}
			for _, g in match:nextWave().groups do
				local def = Config.monsterById[g.id]
				if def.element ~= "Neutral" then
					weight[def.element] = (weight[def.element] or 0) + def.hp * g.count
				end
			end
		end
		local bestEl: string? = nil
		local bestW = 0
		for _, el in Config.Elements.elements do
			local w = weight[el] or 0
			if w > bestW then
				bestEl, bestW = el, w
			end
		end
		if bestEl then
			for _, towerEl in els do
				if Config.Elements.beats[towerEl] == bestEl then
					return towerEl
				end
			end
		end
	end
	return els[(self.placed % #els) + 1]
end

-- Number of route cells inside each tower's range (cached until the maze or a level changes).
local function coverage(self: any, board: any): { [number]: number }
	local grid = board.grid
	local key = tostring(grid.version) .. ":" .. tostring(#board.towers) .. ":" .. tostring(board.stats.upgrades)
	if key == self.coverKey then
		return self.cover
	end
	local route = grid:route()
	local xs, ys = table.create(#route), table.create(#route)
	for i, c in route do
		xs[i], ys[i] = grid:coords(c)
	end
	local cover: { [number]: number } = {}
	for _, t in board.towers do
		local r = TowerStats.get(t.element, t.level).range
		local r2 = r * r
		local n = 0
		for i = 1, #route do
			local dx, dy = xs[i] - t.x, ys[i] - t.y
			if dx * dx + dy * dy <= r2 then
				n += 1
			end
		end
		cover[t.id] = n
	end
	self.coverKey = key
	self.cover = cover
	return cover
end

local function pickUpgrade(self: any, match: any, board: any): any?
	local p = self.p
	local cap = p.maxUpgradeLevel
	local cands = {}
	for _, t in board.towers do
		if t.level < cap then
			table.insert(cands, t)
		end
	end
	if #cands == 0 then
		return nil
	end
	local mode = p.upgradeMode
	if mode == "random" then
		return cands[self.rng:range(1, #cands)]
	end
	local cover = coverage(self, board)
	local mult: { [string]: number }? = nil
	if mode ~= "spread" and opt(p, "upgradeElementAware") then
		-- Effective damage factor of each element vs the coming threat (Neutral counts 1).
		local w = threatOf(self, match, board)
		local tot = 0
		for _, el in Config.Elements.elements do
			tot += w[el] or 0
		end
		local mm: { [string]: number } = {}
		for _, el in Config.Elements.elements do
			if tot > 0 then
				local s = 0
				for _, mel in Config.Elements.elements do
					s += (w[mel] or 0) * Combat.elementMult(el, mel)
				end
				mm[el] = s / tot
			else
				mm[el] = 1
			end
		end
		mult = mm
	end
	local best: any = nil
	local bestC = 0
	for _, t in cands do
		local c = cover[t.id] or 0
		if c > 0 then
			if mult then
				c *= mult[t.element]
			end
			local better: boolean
			if not best then
				better = true
			elseif mode == "spread" then
				-- lowest level first, then most coverage, then oldest tower
				if t.level ~= best.level then
					better = t.level < best.level
				elseif c ~= bestC then
					better = c > bestC
				else
					better = t.id < best.id
				end
			else
				-- "focus": most route cells covered first, lower level breaks ties
				if c ~= bestC then
					better = c > bestC
				elseif t.level ~= best.level then
					better = t.level < best.level
				else
					better = t.id < best.id
				end
			end
			if better then
				best, bestC = t, c
			end
		end
	end
	return best
end

local function templateDone(self: any): boolean
	return self.firstFree > #self.cells
end

local function tryBuild(self: any, match: any, playerId: string, board: any): boolean
	local cells = self.cells
	local n = #cells
	local tries = 0
	local i = self.firstFree
	local allBuilt = true
	while i <= n and tries < self.p.lookahead do
		local x, y = cells[i][1], cells[i][2]
		local idx = board.grid:index(x, y)
		if not board.towerByCell[idx] then
			allBuilt = false
			tries += 1
			local el = elementForNewTower(self, match, board)
			local ok, reason = command(self, match, playerId, { type = "place", x = x, y = y, element = el })
			if ok then
				self.placed += 1
				self.spentBuild += TowerStats.buildCost()
				return true
			end
			if reason == "NOT_ENOUGH_GOLD" or reason == "RATE_LIMITED" then
				return false
			end
			-- MONSTER_ON_CELL (or anything else): skip it for now and retry on a later think.
		elseif allBuilt then
			self.firstFree = i + 1
		end
		i += 1
	end
	return false
end

local function pickTarget(self: any, match: any, playerId: string): string?
	local pol = self.p.targetPolicy
	local opp = {}
	for _, id in match:alivePlayers() do
		if id ~= playerId then
			table.insert(opp, id)
		end
	end
	if #opp == 0 then
		return nil
	end
	if pol == "all" then
		return "ALL"
	end
	if pol == "random" then
		return opp[self.rng:range(1, #opp)]
	end
	local best: string? = nil
	local bestA, bestB = 0, 0
	for _, id in opp do
		local b = match.players[id].board
		local a1, a2
		if pol == "weakest" then
			a1, a2 = -b.lives, -b.income
		else -- "leader"
			a1, a2 = b.income, b.lives
		end
		if not best or a1 > bestA or (a1 == bestA and a2 > bestB) then
			best, bestA, bestB = id, a1, a2
		end
	end
	return best
end

-- sendPlan: list of { fromWave, pool }; the last entry whose fromWave <= current wave applies.
local function currentPool(self: any, match: any): { string }
	local pool = nil
	for _, entry in self.p.sendPlan do
		if entry.fromWave <= match.waveIndex then
			pool = entry.pool
		end
	end
	return pool or self.p.sendPlan[1].pool
end

-- Fire towers burn, and a burning monster does not regenerate (Board status step).
local function regenWasted(def: any): boolean
	return def.specials.regenPerSec ~= nil and not def.specials.burnImmune
end

-- How hard a tower of element towerEl hits monster def, relative to a plain neutral hit (element
-- multiplier adjusted for the specials that matter against that tower).
local function towerFactor(towerEl: string, def: any): number
	local f = Combat.elementMult(towerEl, def.element)
	local sp = def.specials
	if towerEl == "Fire" then
		if sp.burnImmune then
			f *= 0.9
		elseif sp.regenPerSec then
			f *= 1.15 -- its regeneration is switched off while it burns
		end
	elseif towerEl == "Water" then
		if sp.slowImmune then
			f *= 0.85
		elseif sp.slowResist then
			f *= 1 - 0.3 * sp.slowResist
		end
	elseif towerEl == "Earth" then
		if def.armor >= 3 then
			f *= 1.1 -- armour pierce makes heavy armour less useful
		end
	end
	return f
end

local function pickMonster(self: any, match: any, playerId: string, target: string): string
	local p = self.p
	local pool = currentPool(self, match)
	local pol = p.monsterPolicy
	if pol == "random" then
		return pool[self.rng:range(1, #pool)]
	end
	if pol == "rotate" then
		self.rotate += 1
		return pool[((self.rotate - 1) % #pool) + 1]
	end
	if pol == "counter" and target ~= "ALL" then
		-- Count the target's tower elements (tower placements are public) and send a monster
		-- that resists the most common one; pool order breaks ties. A regenerating monster is
		-- never sent at a Fire maze: burn blocks regeneration.
		local counts: { [string]: number } = {}
		for _, t in match.players[target].board.towers do
			counts[t.element] = (counts[t.element] or 0) + 1
		end
		local top: string? = nil
		local topN = 0
		for _, el in Config.Elements.elements do
			local c = counts[el] or 0
			if c > topN then
				top, topN = el, c
			end
		end
		if top then
			for _, id in pool do
				local def = Config.monsterById[id]
				if Config.Elements.beats[def.element] == top and not (top == "Fire" and regenWasted(def)) then
					return id
				end
			end
		end
	end
	if pol == "smart" then
		-- Score every pool monster against the target's towers, weighted by tower level
		-- (placements and levels are public); lowest expected damage taken wins, pool order
		-- breaks ties. "ALL" scores against every opponent's towers together.
		local lv: { [string]: number } = {}
		local tot = 0
		for _, id in match:alivePlayers() do
			if (target == "ALL" and id ~= playerId) or id == target then
				for _, t in match.players[id].board.towers do
					lv[t.element] = (lv[t.element] or 0) + t.level
					tot += t.level
				end
			end
		end
		if tot > 0 then
			local best: string? = nil
			local bestF = math.huge
			for _, id in pool do
				local def = Config.monsterById[id]
				local f = 0
				for _, el in Config.Elements.elements do
					local n = lv[el] or 0
					if n > 0 then
						f += n * towerFactor(el, def)
					end
				end
				f /= tot
				if f < bestF - 1e-9 then
					best, bestF = id, f
				end
			end
			if best then
				return best
			end
		end
	end
	return pool[1]
end

local function trySend(self: any, match: any, playerId: string, board: any, budget: number): boolean
	local target = pickTarget(self, match, playerId)
	if not target then
		return false
	end
	local id = pickMonster(self, match, playerId, target)
	local nTargets = if target == "ALL" then #match:alivePlayers() - 1 else 1
	local per = Config.monsterById[id].cost * nTargets
	for _, q in QTY do
		if q <= self.p.sendChunk and per * q <= budget and per * q <= board.gold then
			local ok = command(self, match, playerId, { type = "send", monster = id, quantity = q, target = target })
			return ok
		end
	end
	return false
end

local function defend(self: any, match: any, playerId: string, board: any, reserve: number): boolean
	local p = self.p
	local spendable = board.gold - reserve
	local done = templateDone(self)
	local wantUpgrade = done
		or (
			match.waveIndex >= p.upgradeStartWave
			and self.spentUpgrade < p.upgradeShare * (self.spentBuild + self.spentUpgrade)
		)
	if wantUpgrade then
		local t = pickUpgrade(self, match, board)
		if t then
			local cost = TowerStats.upgradeCost(t.level) :: number
			if cost <= spendable then
				local ok = command(self, match, playerId, { type = "upgrade", x = t.x, y = t.y })
				if ok then
					self.spentUpgrade += cost
					return true
				end
			end
			if done then
				return false -- saving up for the upgrade
			end
		end
	end
	if not done and spendable >= TowerStats.buildCost() then
		return tryBuild(self, match, playerId, board)
	end
	return false
end

-- ===== Main loop =========================================================================

function AI.update(self: any, match: any, playerId: string, dt: number)
	self.tokens = math.min(CMD_BURST, self.tokens + CMD_RATE * dt)
	self.timer -= dt
	if self.timer > 0 then
		return
	end
	self.timer += self.p.thinkInterval
	self:think(match, playerId)
end

function AI.think(self: any, match: any, playerId: string)
	local p = self.p
	local hes: number = opt(p, "hesitate")
	if hes > 0 and self.rng:float() < hes then
		return -- distracted this time
	end
	local board = match.players[playerId].board
	if self.lastLives ~= nil and board.lives < self.lastLives then
		self.calmUntil = match.time + p.panicSeconds -- just leaked: defend for a while
	end
	self.lastLives = board.lives
	local wave = match.waveIndex
	local stats = board.stats
	local canSend = p.sendShare > 0
		and wave >= p.sendStartWave
		and match.time >= self.calmUntil
		and #match:alivePlayers() > 1
	local bossNext = Waves.isBossWave(wave + 1)
	if canSend and bossNext and opt(p, "bossPrep") and not opt(p, "bossPush") then
		canSend = false -- our own boss defence first
	end
	local inWindow = true
	if p.sendTiming == "wave" then
		-- Time the attack so it lands together with the next automatic wave.
		local ttw = match:timeToNextWave()
		local lead = Config.Economy.transportSeconds
		inWindow = lead - 1 <= ttw and ttw <= lead + p.sendWindow
	end
	if canSend and not self.bursting then
		-- Save up for a push: start sending once the budget reaches burstPerWave * wave,
		-- then keep sending until the budget is spent. With bossPush the push goes in with the
		-- next boss wave instead (every board meets the boss at the same time).
		local budget0 = p.sendShare * stats.goldEarned - stats.goldSpentMonsters
		if opt(p, "bossPush") then
			if bossNext and budget0 >= p.burstPerWave then
				self.bursting = true
			end
		elseif budget0 >= p.burstPerWave * math.max(1, wave) then
			self.bursting = true
		end
	end
	if not self.bursting then
		inWindow = false
	end
	local budget = 0
	if canSend then
		budget = p.sendShare * stats.goldEarned - stats.goldSpentMonsters
	end
	local actions = p.actionsPerThink
	while actions > 0 do
		actions -= 1
		if canSend and inWindow and trySend(self, match, playerId, board, budget) then
			budget = p.sendShare * stats.goldEarned - stats.goldSpentMonsters
			continue
		end
		if canSend and inWindow then
			self.bursting = false -- push finished (budget spent or nothing affordable)
		end
		local reserve = if canSend then math.max(0, budget) else 0
		if not defend(self, match, playerId, board, reserve) then
			break
		end
	end
end

-- Pure helpers exposed for tests/specs/AI.spec.luau only.
AI._test = {
	pickMonster = pickMonster,
	towerFactor = towerFactor,
}

return AI
