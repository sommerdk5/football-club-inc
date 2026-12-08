--!strict
-- World placement of the (up to ten) player boards. Shared so the server builds terrain and the
-- client renders/raycasts against the same coordinates. Grid cell (x, y) of board `slot` maps
-- to a world position; +y grid = +Z world (towards the exit).
local Config = require(script.Parent.Parent.Config)

local Layout = {}

Layout.CELL = 4 -- studs per grid cell
Layout.GAP = 24 -- studs of open landscape between boards
Layout.COLUMNS = 5
Layout.ORIGIN = Vector3.new(0, 0, 0)
Layout.BOARD_Y = 0.5 -- top surface of the build plate

local W = Config.Match.gridWidth
local H = Config.Match.gridHeight

function Layout.boardSize(): (number, number)
	return W * Layout.CELL, H * Layout.CELL
end

-- World position of the north-west corner of a board.
function Layout.boardCorner(slot: number): Vector3
	local i = slot - 1
	local col = i % Layout.COLUMNS
	local row = i // Layout.COLUMNS
	local bw, bh = Layout.boardSize()
	return Layout.ORIGIN + Vector3.new(col * (bw + Layout.GAP), 0, row * (bh + Layout.GAP + 16))
end

function Layout.boardCenter(slot: number): Vector3
	local bw, bh = Layout.boardSize()
	return Layout.boardCorner(slot) + Vector3.new(bw / 2, Layout.BOARD_Y, bh / 2)
end

-- Grid coords may be fractional (monster positions). Cell (1,1) centre = corner + CELL/2.
function Layout.cellToWorld(slot: number, x: number, y: number): Vector3
	local c = Layout.boardCorner(slot)
	return c + Vector3.new((x - 0.5) * Layout.CELL, Layout.BOARD_Y, (y - 0.5) * Layout.CELL)
end

-- Inverse: which board and integer cell a world point lies on (nil if none).
function Layout.worldToCell(pos: Vector3, maxSlots: number?): (number?, number?, number?)
	for slot = 1, maxSlots or Config.Match.maxPlayers do
		local c = Layout.boardCorner(slot)
		local lx = (pos.X - c.X) / Layout.CELL
		local lz = (pos.Z - c.Z) / Layout.CELL
		if lx >= 0 and lz >= 0 and lx < W and lz < H then
			return slot, math.floor(lx) + 1, math.floor(lz) + 1
		end
	end
	return nil, nil, nil
end

return Layout
