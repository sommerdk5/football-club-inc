--!strict
-- One player's 20x20 build area: grid, towers, monsters and the player's match economy.
-- Pure Luau: no Instances, no services. Driven by Match:step() at a fixed timestep.
local Config = require(script.Parent.Parent.Config)
local Grid = require(script.Parent.Grid)
local Placement = require(script.Parent.Placement)
local TowerStats = require(script.Parent.TowerStats)
local Combat = require(script.Parent.Combat)

local Board = {}
Board.__index = Board

local Reason = Placement.Reason

export type Tower = {
	id: number,
	element: string,
	level: number,
	cell: number,
	x: number,
	y: number,
	cooldownLeft: number,
	invested: number,
	cellsInRange: { number },
	kills: number,
}

export type Monster = {
	id: number,
	typeId: string,
	element: string,
	hp: number,
	maxHp: number,
	armor: number,
	baseSpeed: number,
	shield: number,
	cell: number,
	target: number?,
	heading: number?,
	progress: number,
	px: number,
	py: number,
	slowPct: number,
	slowLeft: number,
	burnDps: number,
	burnLeft: number,
	walked: number,
	walkLimit: number,
	juggled: boolean,
	bounty: number,
	lives: number,
	source: string, -- "wave" or attacking player's id
	wave: number?, -- automatic wave index, nil for sent monsters
	hpMult: number,
	alive: boolean,
	specials: any,
	splashMark: number, -- per-shot stamp used by Fire splash to skip its own candidates (QA F-M2)
}

export type SpawnEntry = {
	typeId: string,
	hpMult: number,
	speedMult: number,
	bountyMult: number,
	source: string,
	wave: number?,
}

local nextMonsterId = 0

local function cellCenter(grid: any, cell: number): (number, number)
	local x, y = Grid.coords(grid, cell)
	return x, y
end

function Board.new(ownerId: string)
	local M = Config.Match
	local E = Config.Economy
	local self = {
		ownerId = ownerId,
		grid = Grid.new(M.gridWidth, M.gridHeight, M.entrance, M.exit),
		towers = {} :: { Tower }, -- ordered by id (placement order) for determinism
		towerByCell = {} :: { [number]: Tower },
		nextTowerId = 1,
		monsters = {} :: { Monster },
		waveQueue = {} :: { SpawnEntry },
		sentQueue = {} :: { SpawnEntry },
		waveSpawnTimer = 0,
		sentSpawnTimer = 0,
		gold = E.startGold,
		income = E.startIncome,
		lives = M.startLives,
		eliminated = false,
		ledger = {} :: { [string]: boolean }, -- idempotency keys for one-off payouts
		waveTracking = {} :: { [number]: { spawned: number, killed: number, leaked: number, queued: number, paid: boolean } },
		stats = {
			kills = 0,
			leaks = 0,
			goldEarned = 0,
			goldFromKills = 0,
			goldFromIncome = 0,
			goldFromWaveBonus = 0,
			goldSpentTowers = 0,
			goldSpentMonsters = 0,
			towersBuilt = 0,
			towersSold = 0,
			upgrades = 0,
			monstersSent = 0,
			livesLostToSent = 0,
			wavesCleared = 0,
		},
		events = {} :: { any }, -- drained by Match each tick
	}
	return setmetatable(self, Board)
end

-- ===== Economy ===========================================================================

function Board.credit(self: any, amount: number, kind: string, key: string?): boolean
	if key then
		if self.ledger[key] then
			return false
		end
		self.ledger[key] = true
	end
	amount = math.floor(amount)
	if amount <= 0 then
		return true
	end
	self.gold = math.min(self.gold + amount, Config.Economy.maxGold)
	self.stats.goldEarned += amount
	if kind == "kill" then
		self.stats.goldFromKills += amount
	elseif kind == "income" then
		self.stats.goldFromIncome += amount
	elseif kind == "waveBonus" then
		self.stats.goldFromWaveBonus += amount
	end
	return true
end

function Board.spend(self: any, amount: number): boolean
	if amount < 0 or amount ~= math.floor(amount) or self.gold < amount then
		return false
	end
	self.gold -= amount
	return true
end

-- ===== Towers ===========================================================================

local function anchors(self: any): { any }
	return self.monsters
end

function Board.canPlace(self: any, x: number, y: number): (boolean, string?)
	if self.eliminated then
		return false, "ELIMINATED"
	end
	if self.gold < TowerStats.buildCost() then
		return false, Reason.NotEnoughGold
	end
	local ok, reason = Placement.check(self.grid, x, y, anchors(self))
	return ok, reason
end

local function computeCellsInRange(grid: any, cell: number, range: number): { number }
	local cx, cy = Grid.coords(grid, cell)
	local r = math.ceil(range + 0.5)
	local out = {}
	-- A monster is bucketed into the cell nearest its position, so it can be up to ~0.71 cells
	-- from that cell's centre. Include cells whose centre is within range + 0.71.
	local reach = (range + 0.71) * (range + 0.71)
	for y = math.max(1, cy - r), math.min(grid.height, cy + r) do
		for x = math.max(1, cx - r), math.min(grid.width, cx + r) do
			local dx, dy = x - cx, y - cy
			if dx * dx + dy * dy <= reach then
				table.insert(out, (y - 1) * grid.width + x)
			end
		end
	end
	return out
end

function Board.place(self: any, x: number, y: number, element: string): (boolean, string?, Tower?)
	if not Config.Towers.towers[element] then
		return false, "BAD_ELEMENT", nil
	end
	if self.eliminated then
		return false, "ELIMINATED", nil
	end
	local cost = TowerStats.buildCost()
	if self.gold < cost then
		return false, Reason.NotEnoughGold, nil
	end
	local ok, reason, dist = Placement.check(self.grid, x, y, anchors(self))
	if not ok then
		return false, reason, nil
	end
	local idx = Grid.index(self.grid, x, y)
	assert(self:spend(cost))
	self.grid.blocked[idx] = true
	self.grid.dist = dist :: any
	self.grid.version += 1
	local row = TowerStats.get(element, 1)
	local tower: Tower = {
		id = self.nextTowerId,
		element = element,
		level = 1,
		cell = idx,
		x = x,
		y = y,
		cooldownLeft = 0,
		invested = cost,
		cellsInRange = computeCellsInRange(self.grid, idx, row.range),
		kills = 0,
	}
	self.nextTowerId += 1
	table.insert(self.towers, tower)
	self.towerByCell[idx] = tower
	self.stats.towersBuilt += 1
	self.stats.goldSpentTowers += cost
	table.insert(self.events, { t = "towerPlaced", id = tower.id, x = x, y = y, element = element, level = 1 })
	return true, nil, tower
end

-- Row placement transaction rule (docs/DECISIONS.md D-ROW): cells are tried in drag order against
-- the state left by the previous ones; invalid cells are skipped (and never charged); the row
-- stops at the first cell the player cannot afford. Returns the list of per-cell results.
function Board.placeRow(self: any, x1: number, y1: number, x2: number, y2: number, element: string): { any }
	local results = {}
	for _, c in Placement.rowCells(x1, y1, x2, y2, math.max(Config.Match.gridWidth, Config.Match.gridHeight)) do
		local ok, reason = self:place(c[1], c[2], element)
		table.insert(results, { x = c[1], y = c[2], ok = ok, reason = reason })
		if reason == Reason.NotEnoughGold then
			break
		end
	end
	return results
end

function Board.towerAt(self: any, x: number, y: number): Tower?
	if not Grid.inBounds(self.grid, x, y) then
		return nil
	end
	return self.towerByCell[Grid.index(self.grid, x, y)]
end

function Board.upgrade(self: any, x: number, y: number): (boolean, string?)
	if self.eliminated then
		return false, "ELIMINATED"
	end
	local tower = self:towerAt(x, y)
	if not tower then
		return false, "NO_TOWER"
	end
	local cost = TowerStats.upgradeCost(tower.level)
	if not cost then
		return false, "MAX_LEVEL"
	end
	if not self:spend(cost) then
		return false, Reason.NotEnoughGold
	end
	tower.level += 1
	tower.invested += cost
	tower.cellsInRange = computeCellsInRange(self.grid, tower.cell, TowerStats.get(tower.element, tower.level).range)
	self.stats.upgrades += 1
	self.stats.goldSpentTowers += cost
	table.insert(self.events, { t = "towerUpgraded", id = tower.id, x = x, y = y, level = tower.level })
	return true, nil
end

-- Selling only ever opens the maze, so it can never trap anything and needs no path check.
function Board.sell(self: any, x: number, y: number): (boolean, string?, number?)
	if self.eliminated then
		return false, "ELIMINATED", nil
	end
	local tower = self:towerAt(x, y)
	if not tower then
		return false, "NO_TOWER", nil
	end
	local refund = math.floor(tower.invested * Config.Towers.sellRefund)
	self.towerByCell[tower.cell] = nil
	for i, t in self.towers do
		if t == tower then
			table.remove(self.towers, i)
			break
		end
	end
	self.grid:setBlocked(tower.cell, false)
	-- Refund is not "earned" gold, so it bypasses credit()'s stats.
	self.gold = math.min(self.gold + refund, Config.Economy.maxGold)
	self.stats.towersSold += 1
	table.insert(self.events, { t = "towerSold", id = tower.id, x = x, y = y, refund = refund })
	return true, nil, refund
end

-- ===== Monsters =========================================================================

function Board.liveCount(self: any): number
	return #self.monsters + #self.waveQueue + #self.sentQueue
end

function Board.enqueue(self: any, entry: SpawnEntry)
	if entry.wave then
		table.insert(self.waveQueue, entry)
		local tr = self.waveTracking[entry.wave]
		if not tr then
			tr = { spawned = 0, killed = 0, leaked = 0, queued = 0, paid = false }
			self.waveTracking[entry.wave] = tr
		end
		tr.queued += 1
	else
		table.insert(self.sentQueue, entry)
	end
end

local function spawn(self: any, entry: SpawnEntry): Monster
	local def = Config.monsterById[entry.typeId]
	nextMonsterId += 1
	local grid = self.grid
	local start = grid.entrance
	local target, heading = grid:nextStep(start, Grid.DIR_S)
	local px, py = cellCenter(grid, start)
	local hp = def.hp * entry.hpMult
	local E = Config.Economy
	local pathLen = grid.dist[start]
	local m: Monster = {
		id = nextMonsterId,
		typeId = def.id,
		element = def.element,
		hp = hp,
		maxHp = hp,
		armor = def.armor,
		baseSpeed = def.speed * entry.speedMult,
		shield = (def.specials.shield or 0) * entry.hpMult,
		cell = start,
		target = target,
		heading = heading,
		progress = 0,
		px = px,
		py = py,
		slowPct = 0,
		slowLeft = 0,
		burnDps = 0,
		burnLeft = 0,
		walked = 0,
		walkLimit = pathLen * E.juggleWalkFactor + E.juggleWalkBonusCells,
		juggled = false,
		bounty = def.bounty * entry.bountyMult,
		lives = def.lives,
		source = entry.source,
		wave = entry.wave,
		hpMult = entry.hpMult,
		alive = true,
		specials = def.specials,
		splashMark = 0,
	}
	table.insert(self.monsters, m)
	if entry.wave then
		local tr = self.waveTracking[entry.wave]
		tr.queued -= 1
		tr.spawned += 1
	end
	return m
end

local function spawnChildren(self: any, parent: Monster)
	local split = parent.specials.splitInto
	if not split then
		return
	end
	for _ = 1, split.count do
		local child = spawn(self, {
			typeId = split.id,
			hpMult = parent.hpMult,
			speedMult = parent.baseSpeed / Config.monsterById[parent.typeId].speed,
			bountyMult = parent.bounty / Config.monsterById[parent.typeId].bounty,
			source = parent.source,
			wave = nil,
		})
		-- Children appear where the parent died and inherit its committed step.
		child.cell, child.target, child.heading, child.progress = parent.cell, parent.target, parent.heading, parent.progress
		child.px, child.py = parent.px, parent.py
		child.walked, child.walkLimit, child.juggled = parent.walked, parent.walkLimit, parent.juggled
		child.wave = parent.wave
		if parent.wave then
			self.waveTracking[parent.wave].spawned += 1
		end
	end
end

local function resolveWave(self: any, wave: number?, killed: boolean)
	if not wave then
		return
	end
	local tr = self.waveTracking[wave]
	if killed then
		tr.killed += 1
	else
		tr.leaked += 1
	end
end

local function killMonster(self: any, m: Monster, killer: Tower?)
	m.alive = false
	local reward = if m.juggled then 0 else m.bounty
	if m.source ~= "wave" then
		reward *= Config.Economy.sentBountyFraction
	end
	self:credit(reward, "kill", nil)
	self.stats.kills += 1
	if killer then
		killer.kills += 1
	end
	resolveWave(self, m.wave, true)
	spawnChildren(self, m)
	table.insert(self.events, { t = "monsterKilled", id = m.id, bounty = math.floor(reward) })
end

local function leakMonster(self: any, m: Monster)
	m.alive = false
	self.lives -= m.lives
	self.stats.leaks += 1
	if m.source ~= "wave" then
		self.stats.livesLostToSent += m.lives
	end
	resolveWave(self, m.wave, false)
	table.insert(self.events, { t = "monsterLeaked", id = m.id, lives = m.lives, source = m.source })
end

local function currentSpeed(m: Monster): number
	local s = m.baseSpeed
	if m.slowLeft > 0 then
		s *= 1 - m.slowPct
	end
	local berserk = m.specials.berserk
	if berserk and m.hp < m.maxHp * berserk.belowPct then
		s *= berserk.speedMult
	end
	if m.juggled then
		s *= Config.Economy.juggleSpeedMult
	end
	return s
end

local function moveMonster(self: any, m: Monster, dt: number)
	local grid = self.grid
	local remaining = currentSpeed(m) * dt
	while remaining > 0 and m.alive do
		if m.cell == grid.exit then
			leakMonster(self, m)
			return
		end
		if not m.target then
			-- Standing on a cell without a committed step (spawned onto a fresh field, or the
			-- next step was recomputed). Pick the next step from the current field.
			local n, h = grid:nextStep(m.cell, m.heading)
			if not n then
				return -- cannot happen while Placement invariants hold; stay put rather than teleport
			end
			m.target, m.heading = n, h
		end
		local need = 1 - m.progress
		if remaining < need then
			m.progress += remaining
			m.walked += remaining
			remaining = 0
		else
			remaining -= need
			m.walked += need
			m.cell = m.target :: number
			m.progress = 0
			m.target = nil
			if m.cell ~= grid.exit then
				local n, h = grid:nextStep(m.cell, m.heading)
				m.target, m.heading = n, h
			end
		end
		if not m.juggled and m.walked > m.walkLimit then
			m.juggled = true -- anti maze-juggling: faster, and no bounty (docs/DECISIONS.md D-JUGGLE)
		end
	end
	local ax, ay = cellCenter(grid, m.cell)
	if m.target then
		local bx, by = cellCenter(grid, m.target)
		m.px = ax + (bx - ax) * m.progress
		m.py = ay + (by - ay) * m.progress
	else
		m.px, m.py = ax, ay
	end
end

-- Remaining steps to the exit; lower = further ahead. Used for "front-most" targeting.
local function remainingDistance(self: any, m: Monster): number
	if m.target then
		return self.grid.dist[m.target] + (1 - m.progress)
	end
	return self.grid.dist[m.cell]
end

-- Cell a position is bucketed into: the nearest cell centre, clamped to the grid.
local function bucketCoords(grid: any, px: number, py: number): (number, number)
	return math.clamp(math.floor(px + 0.5), 1, grid.width), math.clamp(math.floor(py + 0.5), 1, grid.height)
end

local function bucketMonsters(self: any): { [number]: { Monster } }
	local grid = self.grid
	local buckets = {}
	for _, m in self.monsters do
		if m.alive then
			local cx, cy = bucketCoords(grid, m.px, m.py)
			local idx = (cy - 1) * grid.width + cx
			local b = buckets[idx]
			if not b then
				b = {}
				buckets[idx] = b
			end
			table.insert(b, m)
		end
	end
	return buckets
end

local function dist2(ax: number, ay: number, bx: number, by: number): number
	local dx, dy = ax - bx, ay - by
	return dx * dx + dy * dy
end

-- Calls visit(m) for every bucketed monster whose bucket cell lies within k = floor(radius) + 1
-- cells (per axis) of the cell of (px, py). Bucketing rounds to the nearest cell centre (and clamps,
-- which never increases distances), so two positions less than or equal to r apart per axis land in
-- cells n apart with n < r + 1, i.e. n <= floor(r) + 1; for a non-integer r that already leaves a
-- margin for floating-point rounding (radius 1.5 -> 5x5 cells). Callers still apply their exact
-- distance test, so the SET of matches is exactly that of a scan over every monster; only the
-- visiting order differs, and every caller is order-independent (QA F-M2).
local function forEachNear(grid: any, buckets: { [number]: { Monster } }, px: number, py: number, radius: number, visit: (Monster) -> ())
	local cx, cy = bucketCoords(grid, px, py)
	local k = math.floor(radius) + 1
	local w = grid.width
	for y = math.max(1, cy - k), math.min(grid.height, cy + k) do
		local row = (y - 1) * w
		for x = math.max(1, cx - k), math.min(w, cx + k) do
			local b = buckets[row + x]
			if b then
				for _, m in b do
					visit(m)
				end
			end
		end
	end
end

local shotStamp = 0 -- increases once per Fire shot; see Monster.splashMark

local function hit(self: any, tower: Tower, m: Monster, damage: number, pierce: number?)
	if not m.alive then
		return
	end
	Combat.applyDamage(m, Combat.hitDamage(damage, tower.element, m, pierce))
	if m.hp <= 0 then
		killMonster(self, m, tower)
	end
end

-- `bucketed` = #self.monsters when `buckets` was built. Monsters appended after that (split children
-- spawned by earlier kills this tick) are not in the buckets; Air chains still consider them.
local function fireTower(self: any, tower: Tower, buckets: { [number]: { Monster } }, bucketed: number)
	local row = TowerStats.get(tower.element, tower.level)
	local range2 = row.range * row.range
	local best: Monster? = nil
	local bestD = math.huge
	local candidates = {}
	for _, cell in tower.cellsInRange do
		local b = buckets[cell]
		if b then
			for _, m in b do
				if m.alive and dist2(tower.x, tower.y, m.px, m.py) <= range2 then
					table.insert(candidates, m)
					local d = remainingDistance(self, m)
					if d < bestD or (d == bestD and best and m.id < best.id) then
						best, bestD = m, d
					end
				end
			end
		end
	end
	if not best then
		return false
	end
	local target = best :: Monster
	local sp = row.special
	local kind = sp.kind
	if kind == "splash_burn" then
		local tx, ty = target.px, target.py
		local r2 = sp.splashRadius * sp.splashRadius
		hit(self, tower, target, row.damage, nil)
		if not target.specials.burnImmune and target.alive then
			local dps = row.damage * sp.burnDps
			if dps >= target.burnDps then
				target.burnDps = dps
			end
			target.burnLeft = math.max(target.burnLeft, sp.burnDuration)
		end
		shotStamp += 1
		local stamp = shotStamp
		for _, m in candidates do
			m.splashMark = stamp -- O(1) "is a candidate" test below (was table.find, QA F-M2)
			if m ~= target and m.alive and dist2(tx, ty, m.px, m.py) <= r2 then
				hit(self, tower, m, row.damage * sp.splashPct, nil)
			end
		end
		-- Splash can also reach monsters just outside the tower's own range.
		for _, cell in tower.cellsInRange do
			local b = buckets[cell]
			if b then
				for _, m in b do
					if m ~= target and m.alive and m.splashMark ~= stamp and dist2(tx, ty, m.px, m.py) <= r2 then
						hit(self, tower, m, row.damage * sp.splashPct, nil)
					end
				end
			end
		end
	elseif kind == "slow" then
		hit(self, tower, target, row.damage, nil)
		if target.alive and not target.specials.slowImmune then
			local pct = sp.slowPct * (1 - (target.specials.slowResist or 0))
			if pct >= target.slowPct or target.slowLeft <= 0 then
				target.slowPct = pct
			end
			target.slowLeft = math.max(target.slowLeft, sp.slowDuration)
		end
	elseif kind == "pierce" then
		hit(self, tower, target, row.damage, sp.armorPierce)
	elseif kind == "chain" then
		local hitSet = { [target] = true }
		local last = target
		local lx, ly = target.px, target.py
		hit(self, tower, target, row.damage, nil)
		local dmg = row.damage
		local cr2 = sp.chainRange * sp.chainRange
		local nextM: Monster? = nil
		local nd = math.huge
		-- Nearest (then lowest id) unhit live monster within chainRange: an order-independent
		-- argmin, so searching only nearby buckets (+ monsters spawned after bucketing) picks the
		-- same monster as the old full scan (QA F-M2).
		local function consider(m: Monster)
			if m.alive and not hitSet[m] then
				local d = dist2(lx, ly, m.px, m.py)
				if d <= cr2 and (d < nd or (d == nd and nextM and m.id < (nextM :: Monster).id)) then
					nextM, nd = m, d
				end
			end
		end
		local list = self.monsters
		for _ = 1, sp.chainTargets do
			nextM, nd = nil, math.huge
			forEachNear(self.grid, buckets, lx, ly, sp.chainRange, consider)
			for i = bucketed + 1, #list do
				consider(list[i])
			end
			if not nextM then
				break
			end
			local nm = nextM :: Monster
			dmg *= sp.chainPct
			hitSet[nm] = true
			lx, ly = nm.px, nm.py
			last = nm
			hit(self, tower, nm, dmg, nil)
		end
		local _ = last
	else
		hit(self, tower, target, row.damage, nil)
	end
	return true
end

local function applyStatusEffects(self: any, dt: number)
	-- Healers first (so a healer and its patient are evaluated against the same positions).
	-- Patients are looked up in a spatial bucket grid built once (lazily) for this phase: nothing
	-- moves, dies or spawns while auras apply. Each patient still receives its heals in healer
	-- order, so results are bit-identical to the old all-pairs scan (QA F-M2).
	local buckets: { [number]: { Monster } }? = nil
	for _, h in self.monsters do
		local aura = h.alive and h.specials.healAura
		if aura then
			if not buckets then
				buckets = bucketMonsters(self)
			end
			local r2 = aura.radius * aura.radius
			local amount = aura.perSec * h.hpMult * dt
			local hx, hy = h.px, h.py
			forEachNear(self.grid, buckets :: any, hx, hy, aura.radius, function(m: Monster)
				if m ~= h and m.alive and dist2(hx, hy, m.px, m.py) <= r2 then
					m.hp = math.min(m.maxHp, m.hp + amount)
				end
			end)
		end
	end
	for _, m in self.monsters do
		if m.alive then
			local regen = m.specials.regenPerSec
			if regen and m.burnLeft <= 0 then -- burning suppresses regeneration
				m.hp = math.min(m.maxHp, m.hp + regen * m.hpMult * dt)
			end
			if m.burnLeft > 0 then
				Combat.applyDamage(m, m.burnDps * math.min(dt, m.burnLeft))
				m.burnLeft -= dt
				if m.burnLeft <= 0 then
					m.burnDps = 0
				end
				if m.hp <= 0 then
					killMonster(self, m, nil)
				end
			end
			if m.slowLeft > 0 then
				m.slowLeft -= dt
				if m.slowLeft <= 0 then
					m.slowPct = 0
				end
			end
		end
	end
end

local function checkWaveClears(self: any, waveIndex: number?, spawningDone: (number) -> boolean)
	for w, tr in self.waveTracking do
		if not tr.paid and tr.queued == 0 and spawningDone(w) and tr.killed + tr.leaked >= tr.spawned then
			tr.paid = true
			local E = Config.Economy
			local base = E.waveClearBonusBase + E.waveClearBonusPerWave * w
			local frac = if tr.spawned > 0 then tr.killed / tr.spawned else 1
			self:credit(base * frac, "waveBonus", "waveClear:" .. w)
			self.stats.wavesCleared += 1
			table.insert(self.events, { t = "waveCleared", wave = w, bonus = math.floor(base * frac), killed = tr.killed, leaked = tr.leaked })
		end
	end
	local _ = waveIndex
end

-- Advances this board by dt seconds. `spawningDone(w)` tells whether wave w has finished
-- being handed out by the match (so a wave is not "cleared" before all of it was queued).
function Board.step(self: any, dt: number, spawningDone: (number) -> boolean)
	if self.eliminated then
		return
	end
	local W = Config.Waves
	local E = Config.Economy

	-- 1. Spawning (two independent lanes so a big attack does not delay the automatic wave).
	self.waveSpawnTimer -= dt
	while #self.waveQueue > 0 and self.waveSpawnTimer <= 0 and #self.monsters < E.maxAlivePerBoard do
		spawn(self, table.remove(self.waveQueue, 1) :: SpawnEntry)
		self.waveSpawnTimer += W.spawnSpacing
	end
	-- An empty queue, or a board held at the alive cap, must not bank spawn time: otherwise the
	-- timer runs far below zero and the lane bursts dozens of monsters in one tick when space
	-- frees up (QA F-m1).
	if #self.waveQueue == 0 or #self.monsters >= E.maxAlivePerBoard then
		self.waveSpawnTimer = math.max(self.waveSpawnTimer, 0)
	end
	self.sentSpawnTimer -= dt
	while #self.sentQueue > 0 and self.sentSpawnTimer <= 0 and #self.monsters < E.maxAlivePerBoard do
		spawn(self, table.remove(self.sentQueue, 1) :: SpawnEntry)
		self.sentSpawnTimer += W.spawnSpacing * 0.5
	end
	if #self.sentQueue == 0 or #self.monsters >= E.maxAlivePerBoard then
		self.sentSpawnTimer = math.max(self.sentSpawnTimer, 0)
	end

	-- 2. Movement and leaks.
	for _, m in self.monsters do
		if m.alive then
			moveMonster(self, m, dt)
		end
	end

	-- 3. Status effects (burn, regen, heal, slow timers).
	applyStatusEffects(self, dt)

	-- 4. Towers. Only towers whose cooldown has elapsed search for targets.
	local buckets: { [number]: { Monster } }? = nil
	local bucketed = 0
	for _, tower in self.towers do
		tower.cooldownLeft -= dt
		if tower.cooldownLeft <= 0 then
			if not buckets then
				buckets = bucketMonsters(self)
				bucketed = #self.monsters
			end
			if fireTower(self, tower, buckets :: any, bucketed) then
				tower.cooldownLeft += TowerStats.get(tower.element, tower.level).cooldown
			else
				tower.cooldownLeft = 0 -- ready, waiting for a target
			end
		end
	end

	-- 5. Remove dead monsters (compact in place, order preserved).
	local j = 0
	local list = self.monsters
	for i = 1, #list do
		local m = list[i]
		if m.alive then
			j += 1
			list[j] = m
		end
	end
	for i = #list, j + 1, -1 do
		list[i] = nil
	end

	checkWaveClears(self, nil, spawningDone)
end

-- Clears everything when the player is eliminated: their board stops being simulated.
function Board.eliminate(self: any)
	self.eliminated = true
	self.monsters = {}
	self.waveQueue = {}
	self.sentQueue = {}
end

-- Compact state for the client renderer and for tests.
function Board.summary(self: any): any
	return {
		owner = self.ownerId,
		gold = self.gold,
		income = self.income,
		lives = self.lives,
		eliminated = self.eliminated,
		towers = #self.towers,
		monsters = #self.monsters,
		queued = #self.waveQueue + #self.sentQueue,
	}
end

return Board
