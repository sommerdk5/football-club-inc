-- Renders everything board-related on the client:
--   * towers of all boards (TowerModels, rebuilt only on tower events)
--   * monsters of viewed boards from MonsterSnapshot (pooled Parts, interpolated, BulkMoveTo)
--   * my predicted route (or the candidate route while previewing a placement)
--   * placement ghosts, range disc, selection ring, outline of my board
-- Performance: no Instance creation per frame; monster parts are pooled per board and capped.
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Layout = require(Shared.Logic.Layout)
local Grid = require(Shared.Logic.Grid)

local TowerModels = require(script.Parent.TowerModels)

local BoardRenderer = {}

local MONSTER_CAP = 300 -- per board (= Economy.maxAlivePerBoard)
local BAR_POOL = 60
local BAR_ZOOM = 60 -- health bars only when the camera is closer than this (keeps noise down)
local PARK = CFrame.new(0, -500, 0)
local CELL = Layout.CELL

local ctx: any
local root: Folder
local towerFolder: Folder
local monsterFolder: Folder
local fxFolder: Folder
local towers: { [string]: any } = {} -- owner#idx -> handle

-- ===== helpers ===========================================================================

local function newPart(parent: Instance, shape: Enum.PartType?, color: Color3?, transparency: number?): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Material = Enum.Material.SmoothPlastic
	p.Shape = shape or Enum.PartType.Block
	p.Color = color or Color3.new(1, 1, 1)
	p.Transparency = transparency or 0
	p.CFrame = PARK
	p.Parent = parent
	return p
end

local function cellCF(slot: number, x: number, y: number): CFrame
	return CFrame.new(Layout.cellToWorld(slot, x, y))
end

-- ===== towers ============================================================================

local function towerKey(owner: string, idx: number): string
	return owner .. "#" .. idx
end

local function syncTower(owner: string, idx: number)
	local key = towerKey(owner, idx)
	local board = ctx.State.towers[owner]
	local t = board and board[idx]
	local h = towers[key]
	local slot = ctx.State.slotOf(owner)
	if h and (not t or h.element ~= t.element) then
		TowerModels.destroy(h)
		towers[key] = nil
		h = nil
	end
	if not t or not slot then
		return
	end
	if not h then
		h = TowerModels.build(t.element, cellCF(slot, t.x, t.y), towerFolder)
		towers[key] = h
	end
	if h.level ~= t.level then
		TowerModels.applyLevel(h, t.level)
	end
end

local function clearTowers()
	for key, h in towers do
		TowerModels.destroy(h)
		towers[key] = nil
	end
end

local function rebuildTowers()
	clearTowers()
	for owner, board in ctx.State.towers do
		for idx in board do
			syncTower(owner, idx)
		end
	end
end

-- ===== monsters ==========================================================================

local SHAPES: { [string]: { any } } = {
	biped = { Enum.PartType.Block, Vector3.new(1.3, 1.8, 1.1) },
	slim = { Enum.PartType.Block, Vector3.new(0.9, 1.9, 0.9) },
	bulky = { Enum.PartType.Block, Vector3.new(2.2, 1.8, 2.2) },
	tiny = { Enum.PartType.Ball, Vector3.new(1, 1, 1) },
	plated = { Enum.PartType.Block, Vector3.new(1.8, 1.4, 1.8), Enum.Material.DiamondPlate },
	blob = { Enum.PartType.Ball, Vector3.new(1.7, 1.7, 1.7) },
	robed = { Enum.PartType.Block, Vector3.new(1.4, 2.1, 1.4) },
	shielded = { Enum.PartType.Ball, Vector3.new(1.7, 1.7, 1.7), Enum.Material.Glass },
	cell = { Enum.PartType.Ball, Vector3.new(1.8, 1.8, 1.8) },
	flame = { Enum.PartType.Ball, Vector3.new(1.6, 1.6, 1.6) },
	wave = { Enum.PartType.Ball, Vector3.new(1.6, 1.6, 1.6), Enum.Material.Glass },
	golem = { Enum.PartType.Block, Vector3.new(1.9, 1.9, 1.9), Enum.Material.Slate },
	wisp = { Enum.PartType.Ball, Vector3.new(1.4, 1.4, 1.4) },
	horned = { Enum.PartType.Block, Vector3.new(1.6, 1.7, 1.3) },
	crystal = { Enum.PartType.Block, Vector3.new(1.6, 2.0, 1.6), Enum.Material.Glass },
	frost = { Enum.PartType.Ball, Vector3.new(1.8, 1.8, 1.8), Enum.Material.Ice },
	magma = { Enum.PartType.Block, Vector3.new(1.9, 1.7, 1.9), Enum.Material.Basalt },
	storm = { Enum.PartType.Ball, Vector3.new(1.8, 1.8, 1.8) },
	guardian = { Enum.PartType.Block, Vector3.new(2.2, 2.2, 2.2), Enum.Material.Marble },
	titan = { Enum.PartType.Block, Vector3.new(2.4, 2.6, 2.4), Enum.Material.Marble },
}
local DEFAULT_SHAPE = { Enum.PartType.Ball, Vector3.new(1.5, 1.5, 1.5) }
local SLOW_COLOR = Color3.fromRGB(150, 210, 255)
local BURN_COLOR = Color3.fromRGB(255, 140, 60)

local monsterLook: { [string]: any } = {}
for _, def in Config.Monsters.monsters do
	local spec = SHAPES[def.model and def.model.shape or ""] or DEFAULT_SHAPE
	local scale = (def.model and def.model.scale or 1)
	local c = def.model and def.model.color or { 200, 190, 170 }
	monsterLook[def.id] = {
		shape = spec[1],
		size = spec[2] * scale,
		material = spec[3] or Enum.Material.SmoothPlastic,
		color = Color3.fromRGB(c[1], c[2], c[3]),
	}
end

type Board = { slot: number, pool: { Part }, active: { [number]: any }, lastAt: number }
local boards: { [number]: Board } = {}

local function boardData(slot: number): Board
	local b = boards[slot]
	if not b then
		b = { slot = slot, pool = {}, active = {}, lastAt = 0 }
		boards[slot] = b
	end
	return b
end

local function acquire(b: Board, count: number): Part?
	local p = table.remove(b.pool)
	if p then
		return p
	end
	if count >= MONSTER_CAP then
		return nil
	end
	return newPart(monsterFolder)
end

local function release(b: Board, id: number)
	local rec = b.active[id]
	if rec then
		rec.part.CFrame = PARK
		rec.part.Transparency = 1
		table.insert(b.pool, rec.part)
		b.active[id] = nil
	end
end

local function currentPos(rec: any, now: number): Vector3
	local a = math.clamp((now - rec.t0) / rec.dur, 0, 1)
	return rec.from:Lerp(rec.to, a)
end

local function styleMonster(rec: any, flags: number)
	local look = rec.look
	local color = look.color
	if bit32.band(flags, 1) ~= 0 then
		color = color:Lerp(SLOW_COLOR, 0.4)
	end
	if bit32.band(flags, 2) ~= 0 then
		color = color:Lerp(BURN_COLOR, 0.4)
	end
	if rec.flags ~= flags or rec.part.Color ~= color then
		rec.part.Color = color
		rec.part.Transparency = if bit32.band(flags, 4) ~= 0 then 0.25 else 0
		rec.flags = flags
	end
end

local function onSnapshot(decoded: { [number]: { any } }, at: number, live: { [number]: { any } }?)
	local now = os.clock()
	local alive = live or decoded
	for slot, b in boards do
		if alive[slot] == nil then
			for id in b.active do
				release(b, id)
			end
		end
	end
	for slot, list in decoded do
		local b = boardData(slot)
		local dur = math.clamp(at - b.lastAt, 0.05, 0.3)
		b.lastAt = at
		local seen = {}
		local count = 0
		for id in b.active do
			count += 1
		end
		for _, m in list do
			local id = m.id
			local look = monsterLook[m.typeId or ""]
			if look then
				local target = Layout.cellToWorld(slot, m.x, m.y) + Vector3.new(0, look.size.Y / 2, 0)
				local rec = b.active[id]
				if not rec then
					local part = acquire(b, count)
					if part then
						count += 1
						part.Shape = look.shape
						part.Size = look.size
						part.Material = look.material
						part.Transparency = 0
						rec = { part = part, look = look, from = target, to = target, t0 = now, dur = dur, flags = -1, facing = Vector3.new(0, 0, 1) }
						b.active[id] = rec
					end
				else
					rec.from = currentPos(rec, now)
					rec.to = target
					rec.t0 = now
					rec.dur = dur
				end
				if rec then
					rec.hp = m.hp
					styleMonster(rec, m.flags or 0)
					seen[id] = true
				end
			end
		end
		for id in b.active do
			if not seen[id] then
				release(b, id)
			end
		end
	end
	BoardRenderer.updateBars()
end

local moveParts: { BasePart } = {}
local moveCFrames: { CFrame } = {}

local function renderMonsters()
	local now = os.clock()
	local n = 0
	for _, b in boards do
		for _, rec in b.active do
			local pos = currentPos(rec, now)
			local dir = rec.to - rec.from
			if dir.Magnitude > 0.05 then
				rec.facing = Vector3.new(dir.X, 0, dir.Z).Unit
			end
			n += 1
			moveParts[n] = rec.part
			moveCFrames[n] = CFrame.lookAt(pos, pos + rec.facing)
		end
	end
	for i = #moveParts, n + 1, -1 do
		moveParts[i] = nil
		moveCFrames[i] = nil
	end
	if n > 0 then
		workspace:BulkMoveTo(moveParts, moveCFrames, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

-- Health bars: pooled BillboardGuis, only for damaged monsters on the focused board when zoomed in.
local bars: { any } = {}

local function makeBars()
	for i = 1, BAR_POOL do
		local g = Instance.new("BillboardGui")
		g.Size = UDim2.fromScale(2.2, 0.28)
		g.StudsOffset = Vector3.new(0, 1.6, 0)
		g.LightInfluence = 0
		g.Enabled = false
		local bg = Instance.new("Frame")
		bg.Size = UDim2.fromScale(1, 1)
		bg.BackgroundColor3 = Color3.fromRGB(40, 40, 50)
		bg.BorderSizePixel = 0
		bg.Parent = g
		local fill = Instance.new("Frame")
		fill.Size = UDim2.fromScale(1, 1)
		fill.BackgroundColor3 = Color3.fromRGB(90, 210, 110)
		fill.BorderSizePixel = 0
		fill.Parent = bg
		g.Parent = fxFolder
		bars[i] = { gui = g, fill = fill }
	end
end

function BoardRenderer.updateBars()
	local i = 0
	local cam = ctx.CameraController
	if cam.distance() < BAR_ZOOM then
		local slot = ctx.State.slotOf(ctx.State.viewing or ctx.State.you)
		local b = slot and boards[slot]
		if b then
			for _, rec in b.active do
				if i >= BAR_POOL then
					break
				end
				if rec.hp and rec.hp < 0.995 then
					i += 1
					local bar = bars[i]
					bar.gui.Adornee = rec.part
					bar.gui.Enabled = true
					bar.fill.Size = UDim2.fromScale(math.max(0.03, rec.hp), 1)
				end
			end
		end
	end
	for j = i + 1, BAR_POOL do
		local bar = bars[j]
		if bar.gui.Enabled then
			bar.gui.Enabled = false
			bar.gui.Adornee = nil
		end
	end
end

local function clearMonsters()
	for _, b in boards do
		for id in b.active do
			release(b, id)
		end
	end
end

-- ===== route, previews, selection ==========================================================

local routeParts: { Part } = {}
local ROUTE_COLOR = Color3.fromRGB(255, 255, 255)
local ROUTE_OK = Color3.fromRGB(80, 215, 120)

local function drawRoute(slot: number?, grid: any, route: { number }?, color: Color3)
	local used = 0
	if slot and grid and route and #route > 1 then
		-- Merge straight runs into one segment each.
		local i = 1
		while i < #route do
			local ax, ay = Grid.coords(grid, route[i])
			local j = i + 1
			local bx, by = Grid.coords(grid, route[j])
			local dx, dy = bx - ax, by - ay
			while j < #route do
				local nx, ny = Grid.coords(grid, route[j + 1])
				if nx - bx ~= dx or ny - by ~= dy then
					break
				end
				j += 1
				bx, by = nx, ny
			end
			used += 1
			local p = routeParts[used]
			if not p then
				p = newPart(fxFolder, Enum.PartType.Block, ROUTE_COLOR, 0.3)
				routeParts[used] = p
			end
			local pa = Layout.cellToWorld(slot, ax, ay) + Vector3.new(0, 0.08, 0)
			local pb = Layout.cellToWorld(slot, bx, by) + Vector3.new(0, 0.08, 0)
			local len = (pb - pa).Magnitude
			p.Size = Vector3.new(0.5, 0.1, len + 0.5)
			p.CFrame = CFrame.lookAt((pa + pb) / 2, pb)
			p.Color = color
			p.Transparency = 0.3
			i = j
		end
	end
	for k = used + 1, #routeParts do
		local p = routeParts[k]
		if p.Transparency < 1 then
			p.Transparency = 1
			p.CFrame = PARK
		end
	end
end

local preview: any = nil
local ghosts: { Part } = {}
local rangeDisc: Part
local selectRing: Part
local outline: { Part } = {}

local function refreshRoute()
	local State = ctx.State
	local slot = State.mySlot()
	if not State.inMatch() or not slot then
		drawRoute(nil, nil, nil, ROUTE_COLOR)
		return
	end
	local grid = State.grid(State.you)
	if preview and preview.route then
		drawRoute(slot, grid, preview.route, ROUTE_OK)
	else
		drawRoute(slot, grid, State.route(State.you), ROUTE_COLOR)
	end
end

local function placeRange(slot: number, x: number, y: number, range: number?, color: Color3)
	if not range then
		rangeDisc.CFrame = PARK
		rangeDisc.Transparency = 1
		return
	end
	local d = range * 2 * CELL
	rangeDisc.Size = Vector3.new(0.06, d, d)
	rangeDisc.CFrame = cellCF(slot, x, y) * CFrame.new(0, 0.05, 0) * CFrame.Angles(0, 0, math.pi / 2)
	rangeDisc.Color = color
	rangeDisc.Transparency = 0.82
end

-- p = nil | { slot, cells = { {x, y, ok} }, ok, route?, range? }
function BoardRenderer.setPreview(p: any)
	preview = p
	local used = 0
	if p then
		for _, c in p.cells do
			used += 1
			local g = ghosts[used]
			if not g then
				g = newPart(fxFolder, Enum.PartType.Block)
				g.Size = Vector3.new(3.4, 2.4, 3.4)
				ghosts[used] = g
			end
			g.Color = if c.ok then Color3.fromRGB(80, 215, 120) else Color3.fromRGB(235, 80, 80)
			g.Transparency = 0.5
			g.CFrame = cellCF(p.slot, c.x, c.y) * CFrame.new(0, 1.2, 0)
		end
		local first = p.cells[1]
		if first and #p.cells == 1 then
			placeRange(p.slot, first.x, first.y, p.range, if first.ok then Color3.fromRGB(80, 215, 120) else Color3.fromRGB(235, 80, 80))
		else
			placeRange(p.slot, 1, 1, nil, Color3.new())
		end
	else
		local sel = ctx.State.selection
		if not sel then
			placeRange(1, 1, 1, nil, Color3.new())
		end
	end
	for k = used + 1, #ghosts do
		local g = ghosts[k]
		if g.Transparency < 1 then
			g.Transparency = 1
			g.CFrame = PARK
		end
	end
	refreshRoute()
end

local function refreshSelection()
	local State = ctx.State
	local sel = State.selection
	local slot = State.mySlot()
	local t = sel and State.towerAt(State.you, sel.x, sel.y)
	if t and slot then
		selectRing.CFrame = cellCF(slot, t.x, t.y) * CFrame.new(0, 0.06, 0) * CFrame.Angles(0, 0, math.pi / 2)
		selectRing.Transparency = 0.15
		local row = Config.towerLevel(t.element, t.level)
		placeRange(slot, t.x, t.y, row and row.range, Color3.fromRGB(52, 132, 255))
	else
		selectRing.CFrame = PARK
		selectRing.Transparency = 1
		if not preview then
			placeRange(1, 1, 1, nil, Color3.new())
		end
	end
end

local function drawOutline()
	local slot = ctx.State.mySlot()
	local bw, bh = Layout.boardSize()
	local corner = if slot then Layout.boardCorner(slot) else nil
	local specs = {
		{ Vector3.new(bw + 1, 0.2, 0.5), Vector3.new(bw / 2, 0, -0.25) },
		{ Vector3.new(bw + 1, 0.2, 0.5), Vector3.new(bw / 2, 0, bh + 0.25) },
		{ Vector3.new(0.5, 0.2, bh + 1), Vector3.new(-0.25, 0, bh / 2) },
		{ Vector3.new(0.5, 0.2, bh + 1), Vector3.new(bw + 0.25, 0, bh / 2) },
	}
	for i, s in specs do
		local p = outline[i]
		if not p then
			p = newPart(fxFolder, Enum.PartType.Block, Color3.fromRGB(52, 132, 255), 0.2)
			outline[i] = p
		end
		if corner then
			p.Size = s[1]
			p.CFrame = CFrame.new(corner + s[2] + Vector3.new(0, Layout.BOARD_Y + 0.1, 0))
			p.Transparency = 0.2
		else
			p.CFrame = PARK
			p.Transparency = 1
		end
	end
end

-- ===== lifecycle =========================================================================

function BoardRenderer.start(c)
	ctx = c
	root = Instance.new("Folder")
	root.Name = "ETD_Client"
	root.Parent = workspace
	towerFolder = Instance.new("Folder")
	towerFolder.Name = "Towers"
	towerFolder.Parent = root
	monsterFolder = Instance.new("Folder")
	monsterFolder.Name = "Monsters"
	monsterFolder.Parent = root
	fxFolder = Instance.new("Folder")
	fxFolder.Name = "Fx"
	fxFolder.Parent = root

	rangeDisc = newPart(fxFolder, Enum.PartType.Cylinder, Color3.new(1, 1, 1), 1)
	selectRing = newPart(fxFolder, Enum.PartType.Cylinder, Color3.fromRGB(52, 132, 255), 1)
	selectRing.Size = Vector3.new(0.1, 4.6, 4.6)
	makeBars()

	local State = ctx.State
	State.on("init", function()
		clearMonsters()
		rebuildTowers()
		drawOutline()
		refreshRoute()
		refreshSelection()
	end)
	State.on("mode", function(mode)
		if mode ~= "match" then
			clearTowers()
			clearMonsters()
			preview = nil
			BoardRenderer.setPreview(nil)
			drawOutline()
			refreshSelection()
		end
	end)
	State.on("tower", function(owner, idx)
		syncTower(owner, idx)
		if owner == State.you then
			refreshRoute()
			refreshSelection()
		end
	end)
	State.on("selection", refreshSelection)
	State.on("snapshot", onSnapshot)
	State.on("view", BoardRenderer.updateBars)

	RunService:BindToRenderStep("ETD_Monsters", Enum.RenderPriority.Camera.Value + 2, renderMonsters)
end

return BoardRenderer
