-- Shared helpers for specs.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")

local H = {}
H.Shared = Shared
H.Config = require(Shared.Config)
H.Grid = require(Shared.Logic.Grid)
H.Placement = require(Shared.Logic.Placement)
H.Board = require(Shared.Logic.Board)
H.Match = require(Shared.Logic.Match)
H.Waves = require(Shared.Logic.Waves)
H.Combat = require(Shared.Logic.Combat)
H.TowerStats = require(Shared.Logic.TowerStats)
H.Rating = require(Shared.Logic.Rating)
H.Rng = require(Shared.Logic.Rng)
H.Snapshot = require(Shared.Net.Snapshot)
H.MonsterStats = require(Shared.Logic.MonsterStats)

local DT = 1 / H.Config.Match.tickRate
H.DT = DT

-- Roblox stops a script that runs ~10 s without yielding. Long simulations call this in their
-- loops; it yields at most every 0.2 s of CPU time.
local lastYield = os.clock()
function H.yield()
	if os.clock() - lastYield > 0.2 then
		task.wait()
		lastYield = os.clock()
	end
end

function H.newGrid()
	local M = H.Config.Match
	return H.Grid.new(M.gridWidth, M.gridHeight, M.entrance, M.exit)
end

-- Runs a match for `seconds` of game time at the real tick rate.
function H.run(match, seconds: number)
	local steps = math.floor(seconds / DT + 0.5)
	for _ = 1, steps do
		H.yield()
		match:step(DT)
		if match.phase ~= "running" then
			break
		end
	end
end

function H.newMatch(n: number, seed: number?)
	local m = H.Match.new({ seed = seed or 1 })
	for i = 1, n do
		m:addPlayer("p" .. i, { name = "P" .. i })
	end
	m:start()
	return m
end

-- A row of towers across the board, leaving one gap at column `gapX`, at row y.
function H.wallWithGap(board, y: number, gapX: number, element: string?)
	for x = 1, H.Config.Match.gridWidth do
		if x ~= gapX then
			board.gold = math.max(board.gold, 1000)
			board:place(x, y, element or "Earth")
		end
	end
end

return H
