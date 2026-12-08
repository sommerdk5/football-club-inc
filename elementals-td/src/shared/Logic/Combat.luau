--!strict
-- Pure damage rules.
local Config = require(script.Parent.Parent.Config)

local Combat = {}

-- Multiplier for a tower element hitting a monster element.
function Combat.elementMult(towerElement: string, monsterElement: string): number
	local E = Config.Elements
	if E.beats[towerElement] == monsterElement then
		return E.strongMult
	end
	if E.beats[monsterElement] == towerElement then
		return E.weakMult
	end
	return 1
end

-- Damage from one hit after element and armour. Armour is a flat reduction per hit, but a hit
-- always deals at least minDamageFraction of its raw value (so armour never makes a monster immune).
function Combat.hitDamage(baseDamage: number, towerElement: string, monster: any, armorPierce: number?): number
	local raw = baseDamage * Combat.elementMult(towerElement, monster.element)
	local armor = monster.armor * (1 - (armorPierce or 0))
	return math.max(raw - armor, raw * Config.Elements.minDamageFraction)
end

-- Applies damage through the shield. Returns actual hp lost.
function Combat.applyDamage(monster: any, amount: number): number
	if amount <= 0 then
		return 0
	end
	if monster.shield and monster.shield > 0 then
		local absorbed = math.min(monster.shield, amount)
		monster.shield -= absorbed
		amount -= absorbed
	end
	local before = monster.hp
	monster.hp = math.max(0, monster.hp - amount)
	return before - monster.hp
end

return Combat
