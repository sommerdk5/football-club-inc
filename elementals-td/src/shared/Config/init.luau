--!strict
-- Central, read-only access to every balance/rule table. The JSON children are turned into
-- ModuleScripts by Rojo, so the same files are read by the Python balance tools.
local Config = {}

local Towers = require(script.Towers) :: any
local Monsters = require(script.Monsters) :: any
local Elements = require(script.Elements) :: any
local Economy = require(script.Economy) :: any
local Waves = require(script.Waves) :: any
local Match = require(script.Match) :: any
local AITemplates = require(script.AITemplates) :: any

Config.Towers = Towers
Config.Monsters = Monsters
Config.Elements = Elements
Config.Economy = Economy
Config.Waves = Waves
Config.Match = Match
Config.AITemplates = AITemplates

-- Lookup tables built once.
local monsterById: { [string]: any } = {}
for _, m in Monsters.monsters do
	monsterById[m.id] = m
end
Config.monsterById = monsterById

Config.towerElements = { "Fire", "Water", "Earth", "Air" }

function Config.towerLevel(element: string, level: number): any?
	local t = Towers.towers[element]
	if not t then
		return nil
	end
	return t.levels[level]
end

function Config.purchasableMonsters(): { any }
	local list = {}
	for _, m in Monsters.monsters do
		if m.purchasable then
			table.insert(list, m)
		end
	end
	return list
end

return table.freeze(Config)
