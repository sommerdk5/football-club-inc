--!strict
-- Deterministic automatic-wave generator (Decisions 33, 34, 35).
-- Every player in a match receives the exact output of Waves.generate(n, matchSeed).
--
-- Waves are built from an HP budget so a wave of a heavy type has fewer, tougher monsters
-- rather than the same count of much tougher ones:
--   budget(n) = count(n) * gruntHp          (unscaled)
--   primary type gets 60 % of the budget, secondary 40 %; units = max(1, round(share / typeHp)).
local Config = require(script.Parent.Parent.Config)
local Rng = require(script.Parent.Rng)

local Waves = {}

export type Group = {
	id: string,
	count: number, -- spawned units (Swarm's groupSize already applied)
	hpMult: number,
	speedMult: number,
	bountyMult: number,
	isBoss: boolean,
}

export type Wave = {
	index: number,
	isBoss: boolean,
	groups: { Group },
	total: number,
}

function Waves.hpMult(n: number): number
	local W = Config.Waves
	local k = n - 1
	local m = 1 + W.hpLinear * k + W.hpQuadratic * k * k
	if n > W.hardAfterWave then
		m *= W.hardGrowth ^ (n - W.hardAfterWave)
	end
	return m
end

-- HP multiplier for monsters a player SENDS while wave `currentWave` is the latest started wave.
-- Owner decision (9 Dec, #2): sent monsters follow the same difficulty curve as automatic waves,
-- so attacks stay relevant late in the match. Before the first wave, wave 1 applies.
function Waves.sentHpMult(currentWave: number): number
	return Waves.hpMult(math.max(1, currentWave)) * Config.Economy.sentHpWaveFactor
end

function Waves.speedMult(n: number): number
	local W = Config.Waves
	return math.min(1 + W.speedGrowthPerWave * (n - 1), W.maxSpeedMult)
end

function Waves.bountyMult(n: number): number
	return 1 + Config.Waves.bountyGrowthPerWave * (n - 1)
end

function Waves.baseCount(n: number): number
	local W = Config.Waves
	return math.min(W.baseCount + math.floor(W.countPerWave * (n - 1)), W.maxCount)
end

function Waves.isBossWave(n: number): boolean
	return n % Config.Waves.bossEvery == 0
end

-- Boss type of wave n (nil if it is not a boss wave). Does not depend on the match seed.
function Waves.bossId(n: number): string?
	if not Waves.isBossWave(n) then
		return nil
	end
	return if n % Config.Waves.bossTitanEvery == 0 then "titan" else "guardian"
end

function Waves.unlocked(n: number): { string }
	local list = {}
	for _, entry in Config.Waves.pool do
		if entry.fromWave <= n then
			table.insert(list, entry.id)
		end
	end
	return list
end

local function unitsFor(id: string, share: number): number
	local def = Config.monsterById[id]
	local units = math.max(1, math.floor(share / def.hp + 0.5))
	local group = def.specials and def.specials.groupSize
	if group then
		-- groupSize is per purchase; in waves we still spawn the same HP budget, so the
		-- individual tiny units count fully.
		units = math.max(group, units)
	end
	return units
end

function Waves.generate(n: number, seed: number): Wave
	local W = Config.Waves
	local rng = Rng.new(seed * 7919 + n * 104729)
	local hp, speed, bounty = Waves.hpMult(n), Waves.speedMult(n), Waves.bountyMult(n)
	local budget = Waves.baseCount(n) * Config.monsterById.grunt.hp
	local unlocked = Waves.unlocked(n)
	local groups: { Group } = {}

	local function add(id: string, count: number, isBoss: boolean)
		table.insert(groups, {
			id = id,
			count = count,
			hpMult = hp * (if isBoss then W.bossHpScale else 1),
			speedMult = speed,
			bountyMult = bounty,
			isBoss = isBoss,
		})
	end

	if Waves.isBossWave(n) then
		local escort = unlocked[rng:range(1, #unlocked)]
		add(escort, unitsFor(escort, budget * W.bossEscortFraction), false)
		add(Waves.bossId(n) :: string, 1, true)
	elseif n == 1 then
		add("grunt", unitsFor("grunt", budget), false)
	else
		-- Primary type is drawn from the six most recently unlocked, so new monsters show up.
		local recentFrom = math.max(1, #unlocked - 5)
		local primary = unlocked[rng:range(recentFrom, #unlocked)]
		local secondary = unlocked[rng:range(1, #unlocked)]
		if secondary == primary then
			add(primary, unitsFor(primary, budget), false)
		else
			add(primary, unitsFor(primary, budget * 0.6), false)
			add(secondary, unitsFor(secondary, budget * 0.4), false)
		end
	end

	local total = 0
	for _, g in groups do
		total += g.count
	end
	return { index = n, isBoss = Waves.isBossWave(n), groups = groups, total = total }
end

export type PreviewGroup = {
	id: string,
	count: number,
	element: string,
	isBoss: boolean,
}

export type Preview = {
	index: number,
	isBoss: boolean,
	known: boolean, -- false: only the seed-independent part is filled in (see Waves.preview)
	groups: { PreviewGroup },
	elements: { string }, -- distinct monster elements, largest HP share first (see Waves.preview)
}

-- Compact preview of wave n for the "upcoming waves" list (playtest 2: "see more waves ahead").
-- With the match seed it is exact (same groups and counts as Waves.generate). Without a seed only
-- what does not depend on it is filled in and `known` is false: a boss wave lists its boss (the
-- escort is drawn from the seed), any other wave lists nothing; wave 1 (grunts only, no draw) is
-- always known. `elements` lists each monster element once, by total wave HP share (largest
-- first, ties by name); Neutral only appears when no group has another element.
function Waves.preview(n: number, seed: number?): Preview
	local isBoss = Waves.isBossWave(n)
	local known = seed ~= nil or (n == 1 and not isBoss)
	-- Seed 0 stands in when there is none: the boss type and wave 1 do not use the rng.
	local wave = Waves.generate(n, seed or 0)
	local groups: { PreviewGroup } = {}
	local share: { [string]: number } = {}
	for _, g in wave.groups do
		if known or g.isBoss then
			local def = Config.monsterById[g.id]
			table.insert(groups, { id = g.id, count = g.count, element = def.element, isBoss = g.isBoss })
			share[def.element] = (share[def.element] or 0) + def.hp * g.hpMult * g.count
		end
	end
	local elements: { string } = {}
	for el in share do
		if el ~= "Neutral" then
			table.insert(elements, el)
		end
	end
	table.sort(elements, function(a, b)
		if share[a] ~= share[b] then
			return share[a] > share[b]
		end
		return a < b
	end)
	if #elements == 0 and share.Neutral then
		table.insert(elements, "Neutral")
	end
	return { index = n, isBoss = isBoss, known = known, groups = groups, elements = elements }
end

-- Human-readable preview for the "next wave" panel (Decision 64).
function Waves.describe(wave: Wave): { any }
	local out = {}
	local beats = Config.Elements.beats
	for _, g in wave.groups do
		local def = Config.monsterById[g.id]
		local weakTo, strongVs = nil, nil
		for towerEl, victim in beats do
			if victim == def.element then
				weakTo = towerEl
			end
			if towerEl == def.element then
				strongVs = victim -- monster resists towers of the element it beats
			end
		end
		table.insert(out, {
			id = g.id,
			name = def.name,
			count = g.count,
			hp = math.floor(def.hp * g.hpMult + 0.5),
			speed = def.speed * g.speedMult,
			armor = def.armor,
			element = def.element,
			weakTo = weakTo,
			resists = strongVs,
			isBoss = g.isBoss,
			lives = def.lives,
		})
	end
	return out
end

return Waves
