--!strict
-- Pure 20x20 build grid and its shortest-path distance field.
--
-- Rules (see docs/ARCHITECTURE.md §Maze):
--  * Cells are addressed 1-based: x = column (1..W), y = row (1..H). Index = (y-1)*W + x.
--  * Movement is 4-directional (no diagonals, so no corner cutting between towers).
--  * Every step costs 1. The distance field is a BFS from the exit over cells without towers.
--  * Entrance and exit cells can never hold a tower.
--  * A monster standing on a cell moves to the neighbour whose distance is exactly one lower.
--    Ties: keep the current heading if it is optimal, else the fixed order S, E, W, N.
--    This makes routes fully deterministic for identical mazes.
local Grid = {}
Grid.__index = Grid

export type Grid = {
	width: number,
	height: number,
	size: number,
	entrance: number,
	exit: number,
	blocked: { [number]: boolean }, -- cell index -> true if a tower stands there
	dist: { [number]: number }, -- cell index -> steps to exit (math.huge if unreachable)
	version: number, -- bumps on every change; lets callers cache paths
}

local INF = math.huge

-- Direction ids: 1 = S (+y), 2 = E (+x), 3 = W (-x), 4 = N (-y). Order = tie-break order.
Grid.DIRS = {
	{ dx = 0, dy = 1 },
	{ dx = 1, dy = 0 },
	{ dx = -1, dy = 0 },
	{ dx = 0, dy = -1 },
}
Grid.DIR_S = 1

function Grid.new(width: number, height: number, entrance: { number }, exit: { number }): Grid
	local self = {
		width = width,
		height = height,
		size = width * height,
		entrance = (entrance[2] - 1) * width + entrance[1],
		exit = (exit[2] - 1) * width + exit[1],
		blocked = {},
		dist = {},
		version = 0,
	}
	local g = setmetatable(self, Grid) :: any
	g:recompute()
	return g
end

function Grid.index(self: Grid, x: number, y: number): number
	return (y - 1) * self.width + x
end

function Grid.coords(self: Grid, idx: number): (number, number)
	local x = (idx - 1) % self.width + 1
	local y = (idx - x) // self.width + 1
	return x, y
end

function Grid.inBounds(self: Grid, x: number, y: number): boolean
	return x >= 1 and y >= 1 and x <= self.width and y <= self.height
		and x == math.floor(x) and y == math.floor(y)
end

function Grid.neighbor(self: Grid, idx: number, dir: number): number?
	local x, y = Grid.coords(self, idx)
	local d = Grid.DIRS[dir]
	local nx, ny = x + d.dx, y + d.dy
	if nx < 1 or ny < 1 or nx > self.width or ny > self.height then
		return nil
	end
	return (ny - 1) * self.width + nx
end

-- BFS distance field computed against an arbitrary blocked set (used for "what if" checks).
function Grid.computeDistances(self: Grid, blocked: { [number]: boolean }): { [number]: number }
	local dist: { [number]: number } = table.create(self.size, INF)
	local queue = table.create(self.size)
	local head, tail = 1, 1
	dist[self.exit] = 0
	queue[1] = self.exit
	while head <= tail do
		local cur = queue[head]
		head += 1
		local nd = dist[cur] + 1
		for dir = 1, 4 do
			local n = Grid.neighbor(self, cur, dir)
			if n and not blocked[n] and dist[n] == INF then
				dist[n] = nd
				tail += 1
				queue[tail] = n
			end
		end
	end
	return dist
end

function Grid.recompute(self: Grid)
	self.dist = Grid.computeDistances(self, self.blocked)
	self.version += 1
end

-- Next cell for a monster on `cell` given its current heading. Returns (nextCell, dir) or nil at exit/unreachable.
function Grid.nextStep(self: Grid, cell: number, heading: number?, dist: { [number]: number }?): (number?, number?)
	local field = dist or self.dist
	local here = field[cell]
	if here == 0 or here == INF then
		return nil, nil
	end
	if heading then
		local n = Grid.neighbor(self, cell, heading)
		if n and field[n] == here - 1 then
			return n, heading
		end
	end
	for dir = 1, 4 do
		local n = Grid.neighbor(self, cell, dir)
		if n and field[n] == here - 1 then
			return n, dir
		end
	end
	return nil, nil
end

-- Full route from `from` (default: entrance) to the exit as a list of cell indices.
function Grid.route(self: Grid, from: number?, dist: { [number]: number }?): { number }
	local field = dist or self.dist
	local cell = from or self.entrance
	local out = { cell }
	if field[cell] == INF then
		return out
	end
	local heading: number? = Grid.DIR_S
	local guard = 0
	while cell ~= self.exit and guard <= self.size do
		local n, d = Grid.nextStep(self, cell, heading, field)
		if not n then
			break
		end
		cell, heading = n, d
		table.insert(out, cell)
		guard += 1
	end
	return out
end

function Grid.isReserved(self: Grid, idx: number): boolean
	return idx == self.entrance or idx == self.exit
end

-- Raw mutation without validation; callers (Placement) validate first.
function Grid.setBlocked(self: Grid, idx: number, value: boolean)
	self.blocked[idx] = if value then true else nil
	self:recompute()
end

Grid.INF = INF

return Grid
