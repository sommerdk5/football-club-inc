--!strict
-- Derived tower numbers (DPS, sell value, next upgrade). Everything comes from Config.Towers.
local Config = require(script.Parent.Parent.Config)

local TowerStats = {}

TowerStats.MAX_LEVEL = 10

function TowerStats.get(element: string, level: number): any
	local row = Config.towerLevel(element, level)
	assert(row, "unknown tower " .. tostring(element) .. " L" .. tostring(level))
	return row
end

function TowerStats.buildCost(): number
	return Config.Towers.levelCosts[1]
end

-- Cost to go from `level` to `level + 1`, or nil at max.
function TowerStats.upgradeCost(level: number): number?
	if level >= TowerStats.MAX_LEVEL then
		return nil
	end
	return Config.Towers.levelCosts[level + 1]
end

function TowerStats.totalInvestment(level: number): number
	local total = 0
	for i = 1, level do
		total += Config.Towers.levelCosts[i]
	end
	return total
end

-- Decision 14: 75 % of everything invested in the tower, rounded down.
function TowerStats.sellValue(level: number): number
	return math.floor(TowerStats.totalInvestment(level) * Config.Towers.sellRefund)
end

function TowerStats.dps(element: string, level: number): number
	local row = TowerStats.get(element, level)
	return row.damage / row.cooldown
end

return TowerStats
