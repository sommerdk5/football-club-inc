--!nonstrict
-- WorldBuilder: builds the static world from plain Parts (no external assets, built once).
--   * Bright green landscape with a sunny sand terrace under the board field.
--   * One spring-meadow build plate per board slot (Layout) with darker "mowed" stripes on every
--     second row, 21 + 21 thin grid lines (every 5th darker), entrance/exit tiles with Neon
--     insets, framed on a navy "ink outline" plinth inside a lawn ring: sandstone rail with a
--     rounded honey-wood log, corner drums in the slot's player colour, an entrance portal
--     behind the entrance cell (north, away from the camera) and a low exit heart crystal (south).
--   * Lobby mode: an open, bright garden arena: lawn plaza, cobblestone ring track with ten
--     numbered match-box pads (each with a billboard - box number, players/max, host, status -
--     and an invisible touch trigger), sandstone paths to a central medallion with an element
--     compass and four element pillars, a mossy hedge-topped wall and a title sign.
--   * D-LB-ALPHA: a small leaderboard sign right of the title sign (top 5 of one board; the
--     text is filled in by LeaderboardService through WorldBuilder.leaderboardSign()).
--   * The World folder carries attributes Mode ("lobby"/"match") and LobbyCenter (lobby only)
--     so the client Environment controller can add quality-dependent scenery around it.
--
-- Readability (VISUAL_IDENTITY): nothing stands on a board (only flat stripes 0.03, grid lines
-- 0.04 and the entrance/exit tiles 0.05 + insets 0.06 above the plate); everything south of a board
-- (camera side) stays below the 58 degree camera ray (height < 1.6 x distance from the edge),
-- Neon only on small accents. Decorative parts never collide/query/touch.
--
-- Part budget (server, static, anchored):
--   per board (v1 graphics pass, was 63): plate 1 + row stripes 10 + grid 42 + tiles 2
--              + Neon insets 2 (57) + plinth 1 + apron 1 + rail bases 4 + rail logs 6
--              + log knobs 4 + corner drums 4 (20) + entrance portal 11 + exit heart 4
--              = 92; ten boards 920.
--   field: ground 1 + terrace 1 + curb 4 + paving band 4 = 10.
--   lobby: plaza 1 + rim 8 + spawn 1 + rings/medallion 4 + compass tiles 4 + paths 10
--          + pillars 4 x 5 + title sign 7 + leaderboard sign 4 + per pad (pad, trigger, base,
--          post, cap, 2 lanterns x 2) 9 x 10 = 149 (rc4: +4 compass tiles; D-LB-ALPHA: +4 sign).
--   total: match server ~931 (was ~637), lobby server (Studio: with boards) ~1080 (was ~786).
-- Client scenery (trees, shrines, hills, banners) is built by Controllers/Environment.luau.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Layout = require(Shared.Logic.Layout)
local Locale = require(Shared.Locale)

local WorldBuilder = {}

-- Lobby arena sits "north" of the boards, well clear of every board slot.
WorldBuilder.LOBBY_CENTER = Vector3.new(250, 0, -220)
local ARENA_SIZE = 220
local PAD_RADIUS = 72
local PAD_SIZE = 16

local GRASS = Color3.fromRGB(110, 200, 90)
-- v1 graphics pass (docs/alpha/17_graphics_board.md): spring-meadow plate with mowed row
-- stripes, darker 5-lines, navy "ink outline" plinth, rounded frame with the player's slot colour,
-- entrance portal and exit heart crystal. The plate stays light (luma ~190) and yellow-leaning so
-- towers, monsters, route line and range disc read on it; never colour the plate per player.
local PLATE = Color3.fromRGB(160, 214, 100) -- SmoothPlastic, no texture (was cream 238,232,214)
local STRIPE = Color3.fromRGB(146, 204, 90) -- "mowed" stripe on every second row
local LINE = Color3.fromRGB(128, 182, 84) -- minor grid lines (was 196,188,166)
local LINE_MAJOR = Color3.fromRGB(96, 146, 66) -- every 5th grid line and the border
local ENTRANCE_TILE = Color3.fromRGB(40, 190, 100) -- saturated SmoothPlastic tile (Neon bloomed white)
local EXIT_TILE = Color3.fromRGB(225, 55, 55)
local HEART = Color3.fromRGB(255, 80, 110) -- exit heart crystal (Neon)
local HEART_BED = Color3.fromRGB(255, 214, 222) -- pale pink inside the gold ring
local APRON = Color3.fromRGB(104, 184, 80) -- lawn ring round each plinth (= client FIELD_LAWN)
local PAVING_BAND = Color3.fromRGB(214, 180, 130) -- band inside the terrace curb
local PORTAL_STONE = Color3.fromRGB(92, 104, 150) -- blue-violet slate ring of the portal
local PORTAL_FACE = Color3.fromRGB(40, 210, 170) -- teal swirl
local PORTAL_INNER = Color3.fromRGB(156, 236, 200) -- mint inner swirl
local PORTAL_CORE = Color3.fromRGB(214, 255, 234) -- small Neon core
local PORTAL_PATH = Color3.fromRGB(176, 152, 122) -- cobblestone path out of the portal
local ENTRANCE = Color3.fromRGB(80, 200, 120)
local EXIT = Color3.fromRGB(235, 90, 80)
-- [Track 1] world palette (bright, warm stone + gold, element accents).
-- Alpha rc4 colour pass (docs/alpha/13_lobby_colour.md): the near-white surfaces (plaza, terrace,
-- marble rails/pillars, pale-blue ring) washed out under the bright sky. They are now mid-tone,
-- warm and varied (sandstone, cobblestone, wood, lawn, mossy stone); white is kept for Air only.
local TERRACE = Color3.fromRGB(236, 210, 160) -- sunny sand paving (v1; rc4 204,178,138)
local CURB = Color3.fromRGB(150, 128, 104) -- cobblestone kerb (was 196,186,164)
local PLINTH = Color3.fromRGB(52, 72, 120) -- deep navy "ink outline" (v1; was 122,134,156)
local FRAME = Color3.fromRGB(168, 116, 72) -- honey wood rail logs (was white marble)
local SANDSTONE = Color3.fromRGB(222, 192, 146) -- gate pillars, exit posts, sign pillars
local GOLD = Color3.fromRGB(240, 186, 64)
local LANTERN = Color3.fromRGB(255, 228, 160)
local IRON = Color3.fromRGB(64, 70, 86)
local WOOD = Color3.fromRGB(132, 92, 60) -- pad sign posts
local LAWN = Color3.fromRGB(98, 178, 76) -- plaza lawn (was 244,241,232 concrete)
local INNER_LAWN = Color3.fromRGB(122, 196, 92) -- lighter "bowling green" inside the ring
local RING = Color3.fromRGB(152, 136, 118) -- cobblestone ring track (was pale blue 206,224,240)
local PATH = Color3.fromRGB(214, 176, 124) -- sandstone paths (was 236,226,200)
local MEDALLION = Color3.fromRGB(58, 92, 156) -- deep blue slate under the spawn (was marble)
local RIM = Color3.fromRGB(128, 126, 108) -- mossy stone wall (was concrete)
local MOSS = Color3.fromRGB(78, 150, 66) -- hedge cap on the wall (was a sky-blue cap)
local SIGN_BG = Color3.fromRGB(40, 86, 164)
-- Element colours as in Towers.json / VISUAL_IDENTITY.
local FIRE = Color3.fromRGB(255, 112, 48)
local WATER = Color3.fromRGB(52, 152, 255)
local EARTH = Color3.fromRGB(118, 168, 72)
local AIR = Color3.fromRGB(214, 240, 255)
-- Element pillar columns (element-tinted stone; Air keeps the pale marble of its identity).
local PILLAR_STONE = {
	Fire = { Color3.fromRGB(184, 86, 56), Enum.Material.Brick },
	Water = { Color3.fromRGB(70, 118, 170), Enum.Material.Slate },
	Earth = { Color3.fromRGB(120, 96, 70), Enum.Material.Cobblestone },
	Air = { Color3.fromRGB(206, 232, 244), Enum.Material.Marble },
}
local PILLAR_BASE = Color3.fromRGB(120, 118, 102) -- mossy stone
local PAD_COLORS = {
	Color3.fromRGB(255, 120, 110),
	Color3.fromRGB(255, 175, 80),
	Color3.fromRGB(255, 220, 90),
	Color3.fromRGB(150, 220, 100),
	Color3.fromRGB(90, 210, 170),
	Color3.fromRGB(90, 190, 240),
	Color3.fromRGB(120, 150, 255),
	Color3.fromRGB(175, 130, 245),
	Color3.fromRGB(240, 130, 210),
	Color3.fromRGB(214, 224, 238), -- silver (was 160,170,185: too close to the cobble ring)
}

local root: Folder? = nil
local pads: { [number]: { trigger: BasePart, labels: { [string]: TextLabel } } } = {}
-- D-LB-ALPHA lobby leaderboard sign (nil on match servers).
local lbSign: { title: TextLabel, names: { TextLabel }, values: { TextLabel } }? = nil
local LB_SIGN_ROWS = 5 -- Leaderboard.SIGN_ROWS

local function part(props: { [string]: any }, parent: Instance): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Material = Enum.Material.SmoothPlastic
	local anyPart: any = p
	for k, v in props do
		anyPart[k] = v
	end
	p.Parent = parent
	return p
end

-- Decorative parts: never collide, never block raycasts (the client raycasts onto plates).
local function decor(p: BasePart): BasePart
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	return p
end

-- [Track 1] Flat disc (vertical cylinder) whose top surface is at `top`.
local function disc(name: string, at: Vector3, top: number, diameter: number, thick: number, color: Color3, parent: Instance, material: Enum.Material?): BasePart
	return decor(part({
		Name = name,
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(thick, diameter, diameter),
		CFrame = CFrame.new(at.X, top - thick / 2, at.Z) * CFrame.Angles(0, 0, math.pi / 2),
		Color = color,
		Material = material or Enum.Material.SmoothPlastic,
	}, parent))
end

local function buildLandscape(parent: Instance)
	part({
		Name = "Ground",
		Size = Vector3.new(2048, 4, 2048),
		Position = Vector3.new(250, -2, 0), -- top surface at y = 0
		Color = GRASS,
		Material = Enum.Material.Grass,
	}, parent)
end

-- [Track 1] Light stone terrace under the whole board field (all slots), with a low curb.
-- Top at y = 0.1, so plinths (0.3), frames (0.8) and plates (0.5) layer cleanly above it.
-- v1 graphics pass: a darker paving band runs just inside the curb (frames the field).
local function buildTerrace(parent: Instance)
	local folder = Instance.new("Folder")
	folder.Name = "Terrace"
	folder.Parent = parent
	local bw, bh = Layout.boardSize()
	local slots = Config.Match.maxPlayers
	local lo = Layout.boardCorner(1)
	local cols = math.min(slots, Layout.COLUMNS)
	local maxX = Layout.boardCorner(cols).X + bw
	local maxZ = Layout.boardCorner(slots).Z + bh
	local x0, x1 = lo.X - 18, maxX + 18
	local z0, z1 = lo.Z - 24, maxZ + 24
	local cx, cz, sx, sz = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
	decor(part({
		Name = "Terrace",
		Size = Vector3.new(sx, 0.4, sz),
		Position = Vector3.new(cx, -0.1, cz),
		Color = TERRACE,
		Material = Enum.Material.Sandstone,
	}, folder))
	local h = 0.6
	for _, e in { { cx, z0, sx + 2, 2 }, { cx, z1, sx + 2, 2 }, { x0, cz, 2, sz }, { x1, cz, 2, sz } } do
		decor(part({
			Name = "Curb",
			Size = Vector3.new(e[3], h, e[4]),
			Position = Vector3.new(e[1], h / 2, e[2]),
			Color = CURB,
			Material = Enum.Material.Cobblestone,
		}, folder))
	end
	-- Paving band 3 studs wide, 1 stud inside the curb (top 0.14, flat). >= 9 studs from any plinth.
	local bandW, inset = 3, 1 + 1.5
	for _, e in {
		{ cx, z0 + inset, sx - 2 * inset - bandW, bandW },
		{ cx, z1 - inset, sx - 2 * inset - bandW, bandW },
		{ x0 + inset, cz, bandW, sz - 2 * inset + bandW },
		{ x1 - inset, cz, bandW, sz - 2 * inset + bandW },
	} do
		decor(part({
			Name = "PavingBand",
			Size = Vector3.new(e[3], 0.08, e[4]),
			Position = Vector3.new(e[1], 0.1, e[2]), -- top 0.14
			Color = PAVING_BAND,
			Material = Enum.Material.Sandstone,
		}, folder))
	end
end

-- v1 graphics helpers (all decor). Cylinders: Roblox's cylinder axis is the part's X axis.
local AXIS_Y = CFrame.Angles(0, 0, math.pi / 2) -- X axis -> vertical
local AXIS_Z = CFrame.Angles(0, math.pi / 2, 0) -- X axis -> north/south
-- Gem: a block turned so one edge points up and one corner faces the camera (diamond look).
local GEM_TURN = CFrame.Angles(0, math.pi / 4, 0) * CFrame.Angles(math.pi / 4, 0, 0)

local function cyl(name: string, cf: CFrame, length: number, diameter: number, color: Color3, material: Enum.Material, parent: Instance): BasePart
	return decor(part({
		Name = name,
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(length, diameter, diameter),
		CFrame = cf,
		Color = color,
		Material = material,
	}, parent))
end

local function ball(name: string, at: Vector3, diameter: number, color: Color3, material: Enum.Material, parent: Instance): BasePart
	return decor(part({
		Name = name,
		Shape = Enum.PartType.Ball,
		Size = Vector3.new(diameter, diameter, diameter),
		Position = at,
		Color = color,
		Material = material,
	}, parent))
end

-- [Track 1] Plinth, frame, corner posts, entrance portal and exit heart crystal around one board.
-- The corner drums and the portal's top beam carry the slot's fixed player colour (PAD_COLORS,
-- set once at build time; never on the plate or in the outline gap).
-- All outside the plate and outside the 0.6-stud outline gap. South pieces (camera side) stay
-- under the 58 degree camera ray: height above the plate < 1.6 x distance from the plate edge
-- (docs/alpha/17_graphics_board.md lists every piece). Corner posts stand outside the plate's
-- X range, so no camera ray to a cell passes through them (the camera has no yaw).
local function buildBoardFrame(slot: number, folder: Instance)
	local f = Instance.new("Folder")
	f.Name = "Frame"
	f.Parent = folder
	local bw, bh = Layout.boardSize()
	local corner = Layout.boardCorner(slot)
	local mid = corner + Vector3.new(bw / 2, 0, bh / 2)
	local topY = Layout.BOARD_Y
	local slotColor = PAD_COLORS[(slot - 1) % #PAD_COLORS + 1]
	decor(part({
		Name = "Plinth",
		Size = Vector3.new(bw + 10, 0.4, bh + 10),
		Position = mid + Vector3.new(0, 0.1, 0), -- top 0.3
		Color = PLINTH,
		Material = Enum.Material.Slate,
	}, f))
	-- Lawn apron: a 2-stud grass ring around the plinth (top 0.2); joins the client's lawn strips.
	decor(part({
		Name = "Apron",
		Size = Vector3.new(bw + 14, 0.1, bh + 14),
		Position = mid + Vector3.new(0, 0.15, 0),
		Color = APRON,
		Material = Enum.Material.Grass,
	}, f))

	-- The navy plinth shows as a dark "ink outline" in the gap and around the rail, separating
	-- the green plate from the green lawn.
	-- Rail: a sandstone base (top 0.05 above the plate) with a rounded wooden log on it. The gap
	-- left free between plate and frame: BoardRenderer draws the own-board outline in that
	-- 0.5-stud band (Track 10). Do not build anything inside it.
	local gap, w = 0.6, 1.6
	local baseTop = topY + 0.05
	local logD = 0.8
	local logY = baseTop + logD / 2 -- log top 0.85 above the plate (south limit at 0.95 studs: 1.5)
	local ox, oz = bw / 2 + gap + w / 2, bh / 2 + gap + w / 2
	for _, e in {
		{ 0, -oz, bw + 2 * (gap + w), w },
		{ 0, oz, bw + 2 * (gap + w), w },
		{ -ox, 0, w, bh + 2 * gap },
		{ ox, 0, w, bh + 2 * gap },
	} do
		decor(part({
			Name = "Rail",
			Size = Vector3.new(e[3], baseTop, e[4]),
			Position = mid + Vector3.new(e[1], baseTop / 2, e[2]),
			Color = SANDSTONE,
			Material = Enum.Material.Sandstone,
		}, f))
	end
	local e = Config.Match.entrance
	local ePos = Layout.cellToWorld(slot, e[1], e[2])
	local x = Config.Match.exit
	local xPos = Layout.cellToWorld(slot, x[1], x[2])
	local half = Layout.CELL / 2
	-- North and south logs open at the entrance / exit cell (the monsters' way in and out); the
	-- base below stays as a threshold. Gold knobs round off the log ends.
	local x0, x1 = mid.X - ox, mid.X + ox
	for _, side in { { mid.Z - oz, ePos.X }, { mid.Z + oz, xPos.X } } do
		local z, openX = side[1], side[2]
		for _, seg in { { x0, openX - half }, { openX + half, x1 } } do
			cyl("RailLog", CFrame.new((seg[1] + seg[2]) / 2, logY, z), seg[2] - seg[1], logD, FRAME, Enum.Material.Wood, f)
		end
		for _, sx in { -1, 1 } do
			ball("RailKnob", Vector3.new(openX + sx * half, logY, z), logD + 0.15, GOLD, Enum.Material.Metal, f)
		end
	end
	for _, sx in { -1, 1 } do
		cyl("RailLog", CFrame.new(mid.X + sx * ox, logY, mid.Z) * AXIS_Z, 2 * oz, logD, FRAME, Enum.Material.Wood, f)
	end
	-- Corner posts: drum in the slot's player colour (top 0.7 above the plate, seen from above).
	local drumH = topY + 0.7
	for _, sx in { -1, 1 } do
		for _, sz in { -1, 1 } do
			local at = mid + Vector3.new(sx * ox, 0, sz * oz)
			cyl("CornerCap", CFrame.new(at.X, drumH / 2, at.Z) * AXIS_Y, drumH, w, slotColor, Enum.Material.SmoothPlastic, f)
		end
	end

	-- Entrance portal: north of the entrance cell (behind it as seen from the camera, so it can
	-- be tall). Two round pillars, a top beam in the slot's player colour with a green Neon gem,
	-- and a big stone ring (8 across) holding a swirl of off-centre discs (teal, mint, small Neon
	-- core) where the monsters come from. Top ~10.3 studs.
	-- A cobblestone path leads from the portal over the plinth to the rail opening.
	local pz = corner.Z - gap - w - 1.3
	for _, sx in { -1, 1 } do
		local px = ePos.X + sx * (half + 1.3)
		cyl("GatePillar", CFrame.new(px, 4, pz) * AXIS_Y, 8, 1.3, SANDSTONE, Enum.Material.Sandstone, f)
		ball("GateKnob", Vector3.new(px, 9.2, pz), 1.1, GOLD, Enum.Material.Metal, f)
	end
	decor(part({
		Name = "GateLintel",
		Size = Vector3.new(Layout.CELL + 4.6, 0.9, 1.6),
		Position = Vector3.new(ePos.X, 8.45, pz),
		Color = slotColor,
	}, f))
	decor(part({
		Name = "GateGem",
		Size = Vector3.new(0.8, 1.1, 1.1),
		CFrame = CFrame.new(ePos.X, 9.55, pz) * GEM_TURN, -- top ~10.3
		Color = ENTRANCE,
		Material = Enum.Material.Neon,
	}, f))
	local py = 4.3 -- ring 0.3 .. 8.3, behind the pillars and the beam
	cyl("PortalRing", CFrame.new(ePos.X, py, pz - 0.35) * AXIS_Z, 0.4, 8, PORTAL_STONE, Enum.Material.Slate, f)
	cyl("PortalSwirl", CFrame.new(ePos.X, py, pz - 0.15) * AXIS_Z, 0.4, 6.3, PORTAL_FACE, Enum.Material.SmoothPlastic, f)
	cyl("PortalSwirl", CFrame.new(ePos.X + 0.4, py + 0.25, pz - 0.05) * AXIS_Z, 0.4, 4, PORTAL_INNER, Enum.Material.SmoothPlastic, f)
	ball("PortalCore", Vector3.new(ePos.X + 0.55, py + 0.35, pz + 0.1), 1.5, PORTAL_CORE, Enum.Material.Neon, f)
	local pathZ0, pathZ1 = corner.Z - gap - w, corner.Z - 5 -- rail's outer edge to the plinth edge
	decor(part({
		Name = "PortalPath",
		Size = Vector3.new(Layout.CELL, 0.1, pathZ0 - pathZ1),
		Position = Vector3.new(ePos.X, 0.33, (pathZ0 + pathZ1) / 2), -- top 0.38
		Color = PORTAL_PATH,
		Material = Enum.Material.Cobblestone,
	}, f))

	-- Exit heart crystal: south of the exit cell (camera side, so everything is low): a round
	-- sandstone dais (top 0.1 above the plate) carrying a gold ring (5.6 across, pale pink
	-- inside) and a turned pink-red Neon "heart" crystal (~1.3 tall; top 1.47 above the plate at
	-- >= 4.3 studs from the edge, limit 6.9). This is what the player defends.
	local edgeZ = corner.Z + bh
	local dz = edgeZ + 5.4
	cyl("ExitDais", CFrame.new(xPos.X, 0.325, dz) * AXIS_Y, 0.55, 6.4, SANDSTONE, Enum.Material.Sandstone, f)
	cyl("ExitRing", CFrame.new(xPos.X, 0.65, dz) * AXIS_Y, 0.1, 5.6, GOLD, Enum.Material.Metal, f)
	cyl("ExitRingBed", CFrame.new(xPos.X, 0.72, dz) * AXIS_Y, 0.04, 4.2, HEART_BED, Enum.Material.SmoothPlastic, f)
	decor(part({
		Name = "ExitHeart",
		Size = Vector3.new(1.3, 0.9, 0.9),
		CFrame = CFrame.new(xPos.X, 1.33, dz) * GEM_TURN, -- 0.7 .. 1.97
		Color = HEART,
		Material = Enum.Material.Neon,
	}, f))
end

local function buildBoard(slot: number, parent: Instance)
	local folder = Instance.new("Folder")
	folder.Name = "Board" .. slot
	folder.Parent = parent
	local bw, bh = Layout.boardSize()
	local corner = Layout.boardCorner(slot)
	local topY = Layout.BOARD_Y
	local plate = part({
		Name = "Plate",
		Size = Vector3.new(bw, 1, bh),
		Position = corner + Vector3.new(bw / 2, topY - 0.5, bh / 2),
		Color = PLATE,
	}, folder)
	plate:SetAttribute("Slot", slot)

	-- v1 graphics: every second row gets a flat darker-green stripe (0.03 thick, sitting on the
	-- plate, below the grid lines' 0.04), like a mowed lawn, so rows are easy to count from the
	-- tilted camera. 0.03 / 0.01 separations so the layers do not z-fight.
	local rows = Instance.new("Folder")
	rows.Name = "Rows"
	rows.Parent = folder
	local W, H = Config.Match.gridWidth, Config.Match.gridHeight
	for j = 2, H, 2 do
		decor(part({
			Name = "Stripe",
			Size = Vector3.new(bw, 0.03, Layout.CELL),
			Position = corner + Vector3.new(bw / 2, topY + 0.015, (j - 0.5) * Layout.CELL),
			Color = STRIPE,
		}, rows))
	end

	-- Grid lines; every 5th line (and the border) is a little wider and darker so cells can be
	-- counted in blocks of five. Same 21 + 21 parts, same 0.04 height.
	-- Border lines are shifted inwards by half their width so they stay on the plate and the
	-- 0.6-stud outline gap stays free (code review).
	local function edgeIn(k: number, n: number): number
		return if k == 0 then 0.1 elseif k == n then -0.1 else 0
	end
	local lines = Instance.new("Folder")
	lines.Name = "Grid"
	lines.Parent = folder
	for i = 0, W do
		local major = i % 5 == 0
		local p = part({
			Name = "V",
			Size = Vector3.new(if major then 0.2 else 0.12, 0.04, bh),
			Position = corner + Vector3.new(i * Layout.CELL + edgeIn(i, W), topY + 0.02, bh / 2),
			Color = if major then LINE_MAJOR else LINE,
		}, lines)
		decor(p)
	end
	for j = 0, H do
		local major = j % 5 == 0
		local p = part({
			Name = "H",
			Size = Vector3.new(bw, 0.04, if major then 0.2 else 0.12),
			Position = corner + Vector3.new(bw / 2, topY + 0.02, j * Layout.CELL + edgeIn(j, H)),
			Color = if major then LINE_MAJOR else LINE,
		}, lines)
		decor(p)
	end

	-- Entrance / exit tiles: saturated SmoothPlastic (top 0.05; a full Neon tile bloomed to
	-- white) with a smaller Neon inset on top (top 0.06, the old tile height).
	local e, x = Config.Match.entrance, Config.Match.exit
	local tile = Vector3.new(Layout.CELL - 0.3, 0.05, Layout.CELL - 0.3)
	local inset = Vector3.new(2.4, 0.06, 2.4)
	for _, m in { { "Entrance", e, ENTRANCE_TILE, ENTRANCE }, { "Exit", x, EXIT_TILE, EXIT } } do
		local at = Layout.cellToWorld(slot, m[2][1], m[2][2])
		decor(part({
			Name = m[1],
			Size = tile,
			Position = at + Vector3.new(0, 0.025, 0),
			Color = m[3],
		}, folder))
		decor(part({
			Name = m[1] .. "Glow",
			Size = inset,
			Position = at + Vector3.new(0, 0.03, 0),
			Color = m[4],
			Material = Enum.Material.Neon,
		}, folder))
	end

	buildBoardFrame(slot, folder)
end

local function label(parent: Instance, name: string, y: number, h: number, size: number, bold: boolean): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = name
	l.BackgroundTransparency = 1
	l.Size = UDim2.new(1, 0, h, 0)
	l.Position = UDim2.new(0, 0, y, 0)
	l.Font = if bold then Enum.Font.GothamBlack else Enum.Font.GothamMedium
	l.TextSize = size
	l.TextColor3 = Color3.fromRGB(40, 40, 60)
	l.TextStrokeTransparency = 1
	l.Text = ""
	l.Parent = parent
	return l
end

-- Pad `i` at `center`; `out` = unit vector from the plaza centre towards the pad. The pad is
-- turned to face the plaza (the trigger turns with it; LobbyService tests in trigger space).
local function buildPad(i: number, center: Vector3, out: Vector3, parent: Instance)
	local folder = Instance.new("Folder")
	folder.Name = "Box" .. i
	folder.Parent = parent
	local color = PAD_COLORS[(i - 1) % #PAD_COLORS + 1]
	local facing = CFrame.lookAt(center, center + out) -- -Z local = outwards
	local right = facing.RightVector
	part({
		Name = "Pad",
		Size = Vector3.new(PAD_SIZE, 1, PAD_SIZE),
		CFrame = facing + Vector3.new(0, 0.5, 0),
		Color = color,
	}, folder)
	-- [Track 1] darker base slab framing the pad.
	decor(part({
		Name = "PadBase",
		Size = Vector3.new(PAD_SIZE + 3, 0.6, PAD_SIZE + 3),
		CFrame = facing, -- 0.7 .. 1.3
		Color = color:Lerp(Color3.new(0, 0, 0), 0.28),
	}, folder))
	-- Invisible trigger volume above the pad (players join by stepping on it).
	local trigger = part({
		Name = "Trigger",
		Size = Vector3.new(PAD_SIZE - 2, 6, PAD_SIZE - 2),
		CFrame = facing + Vector3.new(0, 4, 0),
		Transparency = 1,
		CanCollide = false,
		CanQuery = false,
		CastShadow = false,
	}, folder)
	trigger:SetAttribute("BoxId", i)
	-- Sign post on the outer side of the pad, so the billboard stands behind the pad as seen
	-- from the plaza centre.
	local postAt = center + out * (PAD_SIZE / 2 + 2.2)
	local post = part({
		Name = "Sign",
		Size = Vector3.new(1, 8, 1),
		Position = postAt + Vector3.new(0, 5, 0),
		Color = WOOD,
		Material = Enum.Material.Wood,
	}, folder)
	decor(part({
		Name = "SignCap",
		Size = Vector3.new(1.8, 0.8, 1.8),
		Position = postAt + Vector3.new(0, 9.4, 0),
		Color = color,
	}, folder))
	-- [Track 1] two small lanterns at the outer corners.
	for _, s in { -1, 1 } do
		local at = center + out * (PAD_SIZE / 2 + 1.6) + right * s * (PAD_SIZE / 2 + 1.6)
		decor(part({
			Name = "LanternPost",
			Size = Vector3.new(0.6, 5, 0.6),
			Position = at + Vector3.new(0, 2.5, 0),
			Color = IRON,
			Material = Enum.Material.Metal,
		}, folder))
		decor(part({
			Name = "Lantern",
			Size = Vector3.new(1, 1, 1),
			Position = at + Vector3.new(0, 5.4, 0),
			Color = LANTERN,
			Material = Enum.Material.Neon,
		}, folder))
	end

	local gui = Instance.new("BillboardGui")
	gui.Name = "Info"
	gui.Size = UDim2.fromOffset(220, 120)
	gui.StudsOffset = Vector3.new(0, 7, 0)
	gui.MaxDistance = 220
	gui.LightInfluence = 0
	gui.Adornee = post
	local bg = Instance.new("Frame")
	bg.Size = UDim2.fromScale(1, 1)
	bg.BackgroundColor3 = Color3.fromRGB(255, 255, 255)
	bg.BackgroundTransparency = 0.1
	bg.Parent = gui
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 12)
	corner.Parent = bg
	local stroke = Instance.new("UIStroke")
	stroke.Color = color
	stroke.Thickness = 4
	stroke.Parent = bg
	local labels = {
		title = label(bg, "Title", 0.02, 0.32, 30, true),
		count = label(bg, "Count", 0.34, 0.22, 22, false),
		host = label(bg, "Host", 0.56, 0.2, 18, false),
		status = label(bg, "Status", 0.77, 0.2, 18, false),
	}
	labels.title.Text = "BOX " .. i
	gui.Parent = post

	pads[i] = { trigger = trigger, labels = labels }
end

-- [Track 1] Element pillar: mossy stone base, element-tinted column (Fire brick, Water blue
-- slate, Earth brown cobble, Air pale marble), gold capital, element topper in the element's
-- silhouette family (Fire diamond, Water ball, Earth block + crystal, Air upright ring).
local function buildPillar(element: string, at: Vector3, parent: Instance)
	local f = Instance.new("Folder")
	f.Name = "Pillar" .. element
	f.Parent = parent
	local stone = PILLAR_STONE[element]
	part({ Name = "Base", Size = Vector3.new(5, 2, 5), Position = at + Vector3.new(0, 1, 0), Color = PILLAR_BASE, Material = Enum.Material.Cobblestone }, f)
	part({ Name = "Column", Size = Vector3.new(2.4, 9, 2.4), Position = at + Vector3.new(0, 6.5, 0), Color = stone[1], Material = stone[2] }, f)
	decor(part({ Name = "Capital", Size = Vector3.new(3.4, 0.8, 3.4), Position = at + Vector3.new(0, 11.4, 0), Color = GOLD, Material = Enum.Material.Metal }, f))
	local top = at + Vector3.new(0, 14, 0)
	if element == "Fire" then
		decor(part({ Name = "Topper", Size = Vector3.new(2.6, 2.6, 2.6), CFrame = CFrame.new(top) * CFrame.Angles(0, math.rad(45), math.rad(45)), Color = FIRE }, f))
		decor(part({ Name = "Core", Size = Vector3.new(0.8, 0.8, 0.8), Position = top + Vector3.new(0, 2.1, 0), Color = Color3.fromRGB(255, 200, 90), Material = Enum.Material.Neon }, f))
	elseif element == "Water" then
		decor(part({ Name = "Topper", Shape = Enum.PartType.Ball, Size = Vector3.new(3.4, 3.4, 3.4), Position = top + Vector3.new(0, -0.4, 0), Color = WATER, Material = Enum.Material.Glass, Transparency = 0.15 }, f))
		decor(part({ Name = "Core", Shape = Enum.PartType.Ball, Size = Vector3.new(1, 1, 1), Position = top + Vector3.new(0, 1.8, 0), Color = Color3.fromRGB(200, 236, 255), Material = Enum.Material.Neon }, f))
	elseif element == "Earth" then
		decor(part({ Name = "Topper", Size = Vector3.new(3, 2, 3), Position = top + Vector3.new(0, -1.2, 0), Color = Color3.fromRGB(128, 104, 80), Material = Enum.Material.Slate }, f))
		decor(part({ Name = "Core", Size = Vector3.new(1.1, 3.2, 1.1), CFrame = CFrame.new(top + Vector3.new(0, 0.6, 0)) * CFrame.Angles(0, math.rad(45), math.rad(8)), Color = EARTH, Material = Enum.Material.Glass }, f))
	else
		decor(part({ Name = "Topper", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.6, 4, 4), CFrame = CFrame.new(top + Vector3.new(0, -0.4, 0)) * CFrame.Angles(0, math.rad(90), 0), Color = AIR, Material = Enum.Material.Glass, Transparency = 0.35 }, f))
		decor(part({ Name = "Core", Shape = Enum.PartType.Ball, Size = Vector3.new(1.2, 1.2, 1.2), Position = top + Vector3.new(0, -0.4, 0), Color = Color3.fromRGB(170, 220, 255), Material = Enum.Material.Neon }, f))
	end
end

-- [Track 1] Title sign beyond the north rim, facing the spawn (avatars spawn looking north).
local function buildTitleSign(c: Vector3, parent: Instance)
	local f = Instance.new("Folder")
	f.Name = "TitleSign"
	f.Parent = parent
	local at = c + Vector3.new(0, 0, -ARENA_SIZE / 2 - 8)
	local W, H, bottom = 66, 14, 21
	for _, s in { -1, 1 } do
		part({ Name = "SignPillar", Size = Vector3.new(3, bottom + H + 2, 3), Position = at + Vector3.new(s * (W / 2 + 1.5), (bottom + H + 2) / 2, 0), Color = SANDSTONE, Material = Enum.Material.Sandstone }, f)
		decor(part({ Name = "SignFinial", Size = Vector3.new(3.6, 1, 3.6), Position = at + Vector3.new(s * (W / 2 + 1.5), bottom + H + 2.5, 0), Color = GOLD, Material = Enum.Material.Metal }, f))
	end
	local panel = decor(part({
		Name = "SignPanel",
		Size = Vector3.new(W, H, 1.4),
		Position = at + Vector3.new(0, bottom + H / 2, 0),
		Color = SIGN_BG,
	}, f))
	decor(part({ Name = "SignTrim", Size = Vector3.new(W + 1, 0.8, 1.8), Position = at + Vector3.new(0, bottom - 0.4, 0), Color = GOLD, Material = Enum.Material.Metal }, f))
	decor(part({ Name = "SignTrim", Size = Vector3.new(W + 1, 0.8, 1.8), Position = at + Vector3.new(0, bottom + H + 0.4, 0), Color = GOLD, Material = Enum.Material.Metal }, f))

	local sg = Instance.new("SurfaceGui")
	sg.Name = "Title"
	sg.Face = Enum.NormalId.Back -- +Z, towards the plaza
	sg.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	sg.PixelsPerStud = 20
	sg.LightInfluence = 0
	sg.Adornee = panel
	local title = Instance.new("TextLabel")
	title.Name = "Name"
	title.BackgroundTransparency = 1
	title.Size = UDim2.fromScale(1, 0.66)
	title.Font = Enum.Font.GothamBlack
	title.TextScaled = true
	title.TextColor3 = Color3.new(1, 1, 1)
	title.TextStrokeColor3 = Color3.fromRGB(20, 44, 96)
	title.TextStrokeTransparency = 0.2
	title.Text = Locale.t("GAME_TITLE")
	title.Parent = sg
	local pad = Instance.new("UIPadding")
	pad.PaddingTop = UDim.new(0.08, 0)
	pad.PaddingLeft = UDim.new(0.04, 0)
	pad.PaddingRight = UDim.new(0.04, 0)
	pad.Parent = title
	local slogan = Instance.new("TextLabel")
	slogan.Name = "Slogan"
	slogan.BackgroundTransparency = 1
	slogan.Position = UDim2.fromScale(0, 0.64)
	slogan.Size = UDim2.fromScale(1, 0.28)
	slogan.Font = Enum.Font.GothamBold
	slogan.TextScaled = true
	slogan.TextColor3 = Color3.fromRGB(255, 214, 90)
	slogan.Text = Locale.t("SLOGAN")
	slogan.Parent = sg
	sg.Parent = panel
end

-- D-LB-ALPHA: leaderboard sign right of the title sign, between it and the north banner pole
-- (x 40..57 from the lobby centre; the pole at x 60 stands 8 studs in front and does not hide
-- it from the plaza). 4 parts: panel, two posts, top trim. Faces the plaza like the title.
local function buildLeaderboardSign(c: Vector3, parent: Instance)
	local f = Instance.new("Folder")
	f.Name = "LeaderboardSign"
	f.Parent = parent
	local W, H, bottom = 16, 17, 5
	local at = c + Vector3.new(48, 0, -ARENA_SIZE / 2 - 8)
	for _, s in { -1, 1 } do
		part({ Name = "LbPost", Size = Vector3.new(1.6, bottom + H, 1.6), Position = at + Vector3.new(s * (W / 2 + 0.8), (bottom + H) / 2, 0), Color = SANDSTONE, Material = Enum.Material.Sandstone }, f)
	end
	local panel = decor(part({
		Name = "LbPanel",
		Size = Vector3.new(W, H, 1),
		Position = at + Vector3.new(0, bottom + H / 2, 0),
		Color = SIGN_BG,
	}, f))
	decor(part({ Name = "LbTrim", Size = Vector3.new(W + 3.2, 0.8, 1.6), Position = at + Vector3.new(0, bottom + H + 0.4, 0), Color = GOLD, Material = Enum.Material.Metal }, f))

	local sg = Instance.new("SurfaceGui")
	sg.Name = "Leaderboard"
	sg.Face = Enum.NormalId.Back -- +Z, towards the plaza
	sg.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	sg.PixelsPerStud = 20
	sg.LightInfluence = 0
	sg.Adornee = panel
	-- Padding needs a GuiObject parent: everything sits in one transparent body frame.
	local body = Instance.new("Frame")
	body.Name = "Body"
	body.BackgroundTransparency = 1
	body.Size = UDim2.fromScale(1, 1)
	body.Parent = sg
	local pad = Instance.new("UIPadding")
	pad.PaddingTop = UDim.new(0.03, 0)
	pad.PaddingBottom = UDim.new(0.03, 0)
	pad.PaddingLeft = UDim.new(0.05, 0)
	pad.PaddingRight = UDim.new(0.05, 0)
	pad.Parent = body
	local title = Instance.new("TextLabel")
	title.Name = "Title"
	title.BackgroundTransparency = 1
	title.Size = UDim2.fromScale(1, 0.17)
	title.Font = Enum.Font.GothamBlack
	title.TextScaled = true
	title.TextColor3 = Color3.fromRGB(255, 214, 90)
	title.Text = ""
	title.Parent = body
	local names, values = {}, {}
	local rowH = 0.8 / LB_SIGN_ROWS
	for i = 1, LB_SIGN_ROWS do
		local y = 0.2 + (i - 1) * rowH
		local n = Instance.new("TextLabel")
		n.Name = "Name" .. i
		n.BackgroundTransparency = 1
		n.Position = UDim2.fromScale(0, y)
		n.Size = UDim2.fromScale(0.74, rowH * 0.86)
		n.Font = Enum.Font.GothamBold
		n.TextScaled = true
		n.TextXAlignment = Enum.TextXAlignment.Left
		n.TextTruncate = Enum.TextTruncate.AtEnd
		n.TextColor3 = Color3.new(1, 1, 1)
		n.Text = ""
		n.Parent = body
		local v = Instance.new("TextLabel")
		v.Name = "Value" .. i
		v.BackgroundTransparency = 1
		v.Position = UDim2.fromScale(0.76, y)
		v.Size = UDim2.fromScale(0.24, rowH * 0.86)
		v.Font = Enum.Font.GothamBlack
		v.TextScaled = true
		v.TextXAlignment = Enum.TextXAlignment.Right
		v.TextColor3 = Color3.fromRGB(255, 214, 90)
		v.Text = ""
		v.Parent = body
		names[i] = n
		values[i] = v
	end
	sg.Parent = panel
	lbSign = { title = title, names = names, values = values }
end

local function buildLobby(parent: Instance)
	local folder = Instance.new("Folder")
	folder.Name = "Lobby"
	folder.Parent = parent
	local c = WorldBuilder.LOBBY_CENTER
	part({
		Name = "Plaza",
		Size = Vector3.new(ARENA_SIZE, 1, ARENA_SIZE),
		Position = c + Vector3.new(0, 0.5, 0),
		Color = LAWN,
		Material = Enum.Material.Grass,
	}, folder)
	-- [Track 1] cobblestone ring track under the pads, an inner lawn and a central medallion
	-- around the spawn (rc4 colour pass: lawn + cobble + sandstone instead of white concrete).
	disc("Ring", c, 1.04, (PAD_RADIUS + 18) * 2, 0.1, RING, folder, Enum.Material.Cobblestone)
	disc("Inner", c, 1.08, (PAD_RADIUS - 14) * 2, 0.1, INNER_LAWN, folder, Enum.Material.Grass)
	disc("MedallionRim", c, 1.2, 36, 0.1, GOLD, folder, Enum.Material.Metal)
	disc("Medallion", c, 1.24, 31, 0.1, MEDALLION, folder, Enum.Material.Slate)
	-- Element compass on the medallion: one tile per element, pointing at its pillar and garden.
	for _, e in { { FIRE, 54 }, { WATER, 126 }, { EARTH, 234 }, { AIR, 306 } } do
		local a = math.rad(e[2])
		local at = c + Vector3.new(math.sin(a) * 11.5, 1.27, -math.cos(a) * 11.5)
		decor(part({
			Name = "CompassTile",
			Size = Vector3.new(3.2, 0.1, 3.2),
			CFrame = CFrame.new(at) * CFrame.Angles(0, -a + math.rad(45), 0),
			Color = e[1],
		}, folder))
	end
	-- Low mossy stone wall with a hedge cap: the arena reads as a garden without walling it in.
	local half = ARENA_SIZE / 2
	for _, d in { Vector3.new(0, 0, half), Vector3.new(0, 0, -half), Vector3.new(half, 0, 0), Vector3.new(-half, 0, 0) } do
		local alongX = d.X == 0
		part({
			Name = "Rim",
			Size = if alongX then Vector3.new(ARENA_SIZE + 4, 2, 4) else Vector3.new(4, 2, ARENA_SIZE + 4),
			Position = c + d + Vector3.new(0, 1, 0),
			Color = RIM,
			Material = Enum.Material.Cobblestone,
		}, folder)
		decor(part({
			Name = "RimCap",
			Size = if alongX then Vector3.new(ARENA_SIZE + 5, 1.2, 5) else Vector3.new(5, 1.2, ARENA_SIZE + 5),
			Position = c + d + Vector3.new(0, 2.6, 0),
			Color = MOSS,
			Material = Enum.Material.Grass,
		}, folder))
	end
	local spawn = Instance.new("SpawnLocation")
	spawn.Name = "LobbySpawn"
	spawn.Anchored = true
	spawn.Size = Vector3.new(12, 1, 12)
	spawn.Position = c + Vector3.new(0, 1.5, 0)
	spawn.Color = Color3.fromRGB(255, 220, 90)
	spawn.Material = Enum.Material.SmoothPlastic
	spawn.Neutral = true
	spawn.Duration = 0
	spawn.Parent = folder

	local n = Config.Match.lobbyBoxes
	local paths = Instance.new("Folder")
	paths.Name = "Paths"
	paths.Parent = folder
	for i = 1, n do
		local a = (i - 1) / n * math.pi * 2
		local out = Vector3.new(math.sin(a), 0, -math.cos(a))
		local center = c + out * PAD_RADIUS + Vector3.new(0, 1, 0)
		buildPad(i, center, out, folder)
		-- Path from the medallion to the pad.
		local r0, r1 = 18, PAD_RADIUS - PAD_SIZE / 2 - 2
		local mid = c + out * ((r0 + r1) / 2)
		decor(part({
			Name = "Path" .. i,
			Size = Vector3.new(6, 0.1, r1 - r0),
			CFrame = CFrame.lookAt(mid, mid + out) + Vector3.new(0, 1.12, 0),
			Color = PATH,
			Material = Enum.Material.Sandstone,
		}, paths))
	end
	-- Element pillars between pads (angles midway between pads 2/3, 4/5, 7/8, 9/10).
	for _, e in { { "Fire", 54 }, { "Water", 126 }, { "Earth", 234 }, { "Air", 306 } } do
		local a = math.rad(e[2])
		buildPillar(e[1], c + Vector3.new(math.sin(a) * 32, 1, -math.cos(a) * 32), folder)
	end
	buildTitleSign(c, folder)
	buildLeaderboardSign(c, folder)
end

local function buildMatchSpawn(parent: Instance)
	-- Match servers park avatars anyway; this just keeps the default spawn off the boards.
	local spawn = Instance.new("SpawnLocation")
	spawn.Name = "MatchSpawn"
	spawn.Anchored = true
	spawn.Size = Vector3.new(12, 1, 12)
	spawn.Position = Vector3.new(-60, 0.5, -60)
	spawn.Color = Color3.fromRGB(255, 220, 90)
	spawn.Neutral = true
	spawn.Duration = 0
	spawn.Parent = parent
end

-- serverMode: "lobby" | "match". Studio lobbies also run matches, so they get boards too.
function WorldBuilder.build(serverMode: string)
	if root then
		return
	end
	local folder = Instance.new("Folder")
	folder.Name = "World"
	-- [Track 1] read by the client Environment controller (scenery around this world).
	folder:SetAttribute("Mode", serverMode)
	buildLandscape(folder)
	buildTerrace(folder)
	local boards = Instance.new("Folder")
	boards.Name = "Boards"
	boards.Parent = folder
	for slot = 1, Config.Match.maxPlayers do
		buildBoard(slot, boards)
	end
	if serverMode == "lobby" then
		folder:SetAttribute("LobbyCenter", WorldBuilder.LOBBY_CENTER)
		buildLobby(folder)
	else
		buildMatchSpawn(folder)
	end
	folder.Parent = workspace
	root = folder
end

-- D-LB-ALPHA: the lobby leaderboard sign's labels (nil on match servers / before build).
-- title: TextLabel; names[i] / values[i]: row i (1..5).
function WorldBuilder.leaderboardSign(): any
	return lbSign
end

-- Pad triggers for LobbyService: { [boxId] = BasePart }.
function WorldBuilder.padTriggers(): { [number]: BasePart }
	local out = {}
	for i, p in pads do
		out[i] = p.trigger
	end
	return out
end

-- state = LobbyState box entry: { id, count, max, hostName, status }
function WorldBuilder.updatePad(state: any)
	local p = pads[state.id]
	if not p then
		return
	end
	p.labels.count.Text = string.format("%d / %d", state.count, state.max)
	p.labels.host.Text = if state.hostName then Locale.t("HOST") .. ": " .. state.hostName else ""
	local statusKey = if state.status == "starting" then "IN_PROGRESS" else "WAITING"
	local status = Locale.t(statusKey)
	local bots = if type(state.bots) == "table" then #state.bots else 0
	if bots > 0 then
		status ..= " · " .. Locale.t("BOX_AI_COUNT", { n = bots })
	end
	if state.ranked then
		status ..= " · " .. Locale.t("RANKED")
	elseif bots > 0 then
		status ..= " · " .. Locale.t("UNRANKED")
	end
	p.labels.status.Text = status
end

return WorldBuilder
