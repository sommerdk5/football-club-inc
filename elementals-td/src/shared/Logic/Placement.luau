--!strict
-- Placement validation. The server is the only authority; clients run the same code for previews.
--
-- A tower may be placed on cell C only if ALL of these hold:
--   1. C is inside the grid, not the entrance/exit, and has no tower.
--   2. No live monster is on C or committed to walking into C (its current or target cell).
--   3. After blocking C, the entrance can still reach the exit.
--   4. After blocking C, every live monster's anchor cell (the cell it is walking to, or stands on)
--      can still reach the exit. => monsters can never be trapped, and never need to teleport.
local Grid = require(script.Parent.Grid)

local Placement = {}

Placement.Reason = table.freeze({
	OutOfBounds = "OUT_OF_BOUNDS",
	Reserved = "RESERVED_CELL",
	Occupied = "OCCUPIED",
	MonsterOnCell = "MONSTER_ON_CELL",
	BlocksPath = "BLOCKS_PATH",
	TrapsMonster = "TRAPS_MONSTER",
	NotEnoughGold = "NOT_ENOUGH_GOLD",
})

export type MonsterAnchor = { cell: number, target: number? }

-- Returns ok, reason, newDistanceField (when ok, so the caller can commit without recomputing).
function Placement.check(grid: any, x: number, y: number, monsters: { MonsterAnchor }): (boolean, string?, { [number]: number }?)
	if not Grid.inBounds(grid, x, y) then
		return false, Placement.Reason.OutOfBounds, nil
	end
	local idx = Grid.index(grid, x, y)
	if Grid.isReserved(grid, idx) then
		return false, Placement.Reason.Reserved, nil
	end
	if grid.blocked[idx] then
		return false, Placement.Reason.Occupied, nil
	end
	for _, m in monsters do
		if m.cell == idx or m.target == idx then
			return false, Placement.Reason.MonsterOnCell, nil
		end
	end
	grid.blocked[idx] = true
	local dist = Grid.computeDistances(grid, grid.blocked)
	grid.blocked[idx] = nil
	if dist[grid.entrance] == Grid.INF then
		return false, Placement.Reason.BlocksPath, nil
	end
	for _, m in monsters do
		local anchor = m.target or m.cell
		if dist[anchor] == Grid.INF then
			return false, Placement.Reason.TrapsMonster, nil
		end
	end
	return true, nil, dist
end

-- Cells covered by a drag from (x1,y1) to (x2,y2). Rows are straight: the dominant axis of the
-- drag decides horizontal or vertical; the other coordinate stays at the start cell's.
function Placement.rowCells(x1: number, y1: number, x2: number, y2: number, maxLen: number?): { { number } }
	local cells = {}
	local dx, dy = x2 - x1, y2 - y1
	local limit = maxLen or 20
	if math.abs(dx) >= math.abs(dy) then
		local step = if dx >= 0 then 1 else -1
		for x = x1, x2, step do
			table.insert(cells, { x, y1 })
			if #cells >= limit then
				break
			end
		end
	else
		local step = if dy >= 0 then 1 else -1
		for y = y1, y2, step do
			table.insert(cells, { x1, y })
			if #cells >= limit then
				break
			end
		end
	end
	return cells
end

return Placement
