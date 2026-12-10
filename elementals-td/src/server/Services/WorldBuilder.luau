--!nonstrict
-- WorldBuilder: builds the static world from plain Parts (no external assets, built once).
--   * Bright green landscape with a light stone terrace under the board field.
--   * One build plate per board slot (Layout), 21 + 21 thin grid lines, entrance/exit markers,
--     framed on a slate plinth: marble frame with gold corners, an entrance arch behind the
--     entrance cell (north, away from the camera) and low exit posts + goal strip (south).
--   * Lobby mode: an open, bright arena: ring track with ten numbered match-box pads (each with
--     a billboard - box number, players/max, host, status - and an invisible touch trigger),
--     paths to a central medallion with four element pillars, and a title sign.
--   * The World folder carries attributes Mode ("lobby"/"match") and LobbyCenter (lobby only)
--     so the client Environment controller can add quality-dependent scenery around it.
--
-- Readability (VISUAL_IDENTITY): nothing is placed on a board; everything south of a board
-- (camera side) stays below the 58 degree camera ray (height < 1.6 x distance from the edge),
-- Neon only on small accents. Decorative parts never collide/query/touch.
--
-- Part budget (server, static, anchored):
--   per board: plate 1 + grid 42 + markers 2 (original 45) + plinth 1 + frame 4 + corners 4
--              + entrance arch 4 + exit posts 4 + goal strip 1 (frame 18) = 63; ten boards 630.
--   field: ground 1 + terrace 1 + curb 4 = 6.
--   lobby: plaza 1 + rim 8 + spawn 1 + rings/medallion 4 + paths 10 + pillars 4 x 5
--          + title sign 7 + per pad (pad, trigger, base, post, cap, 2 lanterns x 2) 9 x 10 = 141.
--   total: match server ~637, lobby server (Studio: with boards) ~778.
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
local PLATE = Color3.fromRGB(238, 232, 214)
local LINE = Color3.fromRGB(196, 188, 166)
local ENTRANCE = Color3.fromRGB(80, 200, 120)
local EXIT = Color3.fromRGB(235, 90, 80)
-- [Track 1] world palette (bright, warm stone + white marble + gold, element accents).
local TERRACE = Color3.fromRGB(230, 224, 208)
local CURB = Color3.fromRGB(196, 186, 164)
local PLINTH = Color3.fromRGB(122, 134, 156)
local MARBLE = Color3.fromRGB(248, 246, 240)
local GOLD = Color3.fromRGB(240, 186, 64)
local LANTERN = Color3.fromRGB(255, 228, 160)
local IRON = Color3.fromRGB(64, 70, 86)
local PLAZA = Color3.fromRGB(244, 241, 232)
local RING = Color3.fromRGB(206, 224, 240)
local PATH = Color3.fromRGB(236, 226, 200)
local SIGN_BG = Color3.fromRGB(40, 86, 164)
-- Element colours as in Towers.json / VISUAL_IDENTITY.
local FIRE = Color3.fromRGB(255, 112, 48)
local WATER = Color3.fromRGB(52, 152, 255)
local EARTH = Color3.fromRGB(118, 168, 72)
local AIR = Color3.fromRGB(214, 240, 255)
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
	Color3.fromRGB(160, 170, 185),
}

local root: Folder? = nil
local pads: { [number]: { trigger: BasePart, labels: { [string]: TextLabel } } } = {}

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
		Material = Enum.Material.Concrete,
	}, folder))
	local h = 0.6
	for _, e in { { cx, z0, sx + 2, 2 }, { cx, z1, sx + 2, 2 }, { x0, cz, 2, sz }, { x1, cz, 2, sz } } do
		decor(part({
			Name = "Curb",
			Size = Vector3.new(e[3], h, e[4]),
			Position = Vector3.new(e[1], h / 2, e[2]),
			Color = CURB,
			Material = Enum.Material.Concrete,
		}, folder))
	end
end

-- [Track 1] Plinth, frame, corner caps, entrance arch and exit posts around one board. All
-- outside the plate; south pieces (camera side) stay low so no cell is ever hidden.
local function buildBoardFrame(slot: number, folder: Instance)
	local f = Instance.new("Folder")
	f.Name = "Frame"
	f.Parent = folder
	local bw, bh = Layout.boardSize()
	local corner = Layout.boardCorner(slot)
	local mid = corner + Vector3.new(bw / 2, 0, bh / 2)
	decor(part({
		Name = "Plinth",
		Size = Vector3.new(bw + 10, 0.4, bh + 10),
		Position = mid + Vector3.new(0, 0.1, 0), -- top 0.3
		Color = PLINTH,
		Material = Enum.Material.Slate,
	}, f))
	-- Frame width, frame top (0.2 above the plate) and the gap left free between plate and
	-- frame: BoardRenderer draws the own-board outline in that 0.5-stud band (Track 10).
	local w, fh, gap = 1.2, 0.7, 0.6
	local ox, oz = bw / 2 + gap + w / 2, bh / 2 + gap + w / 2
	for _, e in {
		{ 0, -oz, bw + 2 * (gap + w), w },
		{ 0, oz, bw + 2 * (gap + w), w },
		{ -ox, 0, w, bh + 2 * gap },
		{ ox, 0, w, bh + 2 * gap },
	} do
		decor(part({
			Name = "Rail",
			Size = Vector3.new(e[3], fh, e[4]),
			Position = mid + Vector3.new(e[1], fh / 2, e[2]),
			Color = MARBLE,
			Material = Enum.Material.Marble,
		}, f))
	end
	for _, sx in { -1, 1 } do
		for _, sz in { -1, 1 } do
			decor(part({
				Name = "CornerCap",
				Size = Vector3.new(2, 0.9, 2), -- top 0.4 above the plate: hides no corner cell
				Position = mid + Vector3.new(sx * ox, 0.45, sz * oz),
				Color = GOLD,
				Material = Enum.Material.Metal,
			}, f))
		end
	end

	-- Entrance arch: north of the entrance cell (behind it as seen from the camera).
	local e = Config.Match.entrance
	local ePos = Layout.cellToWorld(slot, e[1], e[2])
	local archZ = corner.Z - gap - w - 1.4
	for _, sx in { -1, 1 } do
		decor(part({
			Name = "GatePillar",
			Size = Vector3.new(1.2, 7, 1.2),
			Position = Vector3.new(ePos.X + sx * (Layout.CELL / 2 + 1.2), 3.5, archZ),
			Color = MARBLE,
			Material = Enum.Material.Marble,
		}, f))
	end
	decor(part({
		Name = "GateLintel",
		Size = Vector3.new(Layout.CELL + 5, 1, 1.6),
		Position = Vector3.new(ePos.X, 7.5, archZ),
		Color = ENTRANCE,
	}, f))
	decor(part({
		Name = "GateGem",
		Shape = Enum.PartType.Ball,
		Size = Vector3.new(1.3, 1.3, 1.3),
		Position = Vector3.new(ePos.X, 8.6, archZ),
		Color = ENTRANCE,
		Material = Enum.Material.Neon,
	}, f))

	-- Exit: two short posts and a low goal strip just south of the exit cell (camera side:
	-- 2.2 studs tall at >= 2.9 studs from the edge is below the camera ray, hides nothing).
	local x = Config.Match.exit
	local xPos = Layout.cellToWorld(slot, x[1], x[2])
	local postZ = corner.Z + bh + gap + w + 1.6
	for _, sx in { -1, 1 } do
		local px = xPos.X + sx * (Layout.CELL / 2 + 1.4)
		decor(part({
			Name = "ExitPost",
			Size = Vector3.new(1, 1.8, 1),
			Position = Vector3.new(px, 0.9, postZ),
			Color = MARBLE,
			Material = Enum.Material.Marble,
		}, f))
		decor(part({
			Name = "ExitCap",
			Size = Vector3.new(0.7, 0.4, 0.7),
			Position = Vector3.new(px, 2.0, postZ),
			Color = EXIT,
			Material = Enum.Material.Neon,
		}, f))
	end
	decor(part({
		Name = "ExitGoal",
		Size = Vector3.new(Layout.CELL + 1.6, 0.1, 2.4),
		Position = Vector3.new(xPos.X, 0.35, corner.Z + bh + gap + w + 1.4),
		Color = EXIT,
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

	local lines = Instance.new("Folder")
	lines.Name = "Grid"
	lines.Parent = folder
	local W, H = Config.Match.gridWidth, Config.Match.gridHeight
	for i = 0, W do
		local p = part({
			Name = "V",
			Size = Vector3.new(0.12, 0.04, bh),
			Position = corner + Vector3.new(i * Layout.CELL, topY + 0.02, bh / 2),
			Color = LINE,
		}, lines)
		decor(p)
	end
	for j = 0, H do
		local p = part({
			Name = "H",
			Size = Vector3.new(bw, 0.04, 0.12),
			Position = corner + Vector3.new(bw / 2, topY + 0.02, j * Layout.CELL),
			Color = LINE,
		}, lines)
		decor(p)
	end

	local e, x = Config.Match.entrance, Config.Match.exit
	local tile = Vector3.new(Layout.CELL - 0.3, 0.06, Layout.CELL - 0.3)
	decor(part({
		Name = "Entrance",
		Size = tile,
		Position = Layout.cellToWorld(slot, e[1], e[2]) + Vector3.new(0, 0.03, 0),
		Color = ENTRANCE,
		Material = Enum.Material.Neon,
	}, folder))
	decor(part({
		Name = "Exit",
		Size = tile,
		Position = Layout.cellToWorld(slot, x[1], x[2]) + Vector3.new(0, 0.03, 0),
		Color = EXIT,
		Material = Enum.Material.Neon,
	}, folder))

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
		Color = Color3.fromRGB(255, 255, 255),
		Material = Enum.Material.Marble,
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

-- [Track 1] Element pillar: marble base + column, gold capital, element topper in the element's
-- silhouette family (Fire diamond, Water ball, Earth block + crystal, Air upright ring).
local function buildPillar(element: string, at: Vector3, parent: Instance)
	local f = Instance.new("Folder")
	f.Name = "Pillar" .. element
	f.Parent = parent
	part({ Name = "Base", Size = Vector3.new(5, 2, 5), Position = at + Vector3.new(0, 1, 0), Color = MARBLE, Material = Enum.Material.Marble }, f)
	part({ Name = "Column", Size = Vector3.new(2.4, 9, 2.4), Position = at + Vector3.new(0, 6.5, 0), Color = MARBLE, Material = Enum.Material.Marble }, f)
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
		part({ Name = "SignPillar", Size = Vector3.new(3, bottom + H + 2, 3), Position = at + Vector3.new(s * (W / 2 + 1.5), (bottom + H + 2) / 2, 0), Color = MARBLE, Material = Enum.Material.Marble }, f)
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

local function buildLobby(parent: Instance)
	local folder = Instance.new("Folder")
	folder.Name = "Lobby"
	folder.Parent = parent
	local c = WorldBuilder.LOBBY_CENTER
	part({
		Name = "Plaza",
		Size = Vector3.new(ARENA_SIZE, 1, ARENA_SIZE),
		Position = c + Vector3.new(0, 0.5, 0),
		Color = PLAZA,
		Material = Enum.Material.Concrete,
	}, folder)
	-- [Track 1] ring track under the pads, inner plaza and central medallion around the spawn.
	disc("Ring", c, 1.04, (PAD_RADIUS + 18) * 2, 0.1, RING, folder)
	disc("Inner", c, 1.08, (PAD_RADIUS - 14) * 2, 0.1, PLAZA, folder, Enum.Material.Concrete)
	disc("MedallionRim", c, 1.2, 36, 0.1, GOLD, folder, Enum.Material.Metal)
	disc("Medallion", c, 1.24, 31, 0.1, MARBLE, folder, Enum.Material.Marble)
	-- Low stone rim with a sky-blue cap so the arena reads as a place without walling it in.
	local half = ARENA_SIZE / 2
	for _, d in { Vector3.new(0, 0, half), Vector3.new(0, 0, -half), Vector3.new(half, 0, 0), Vector3.new(-half, 0, 0) } do
		local alongX = d.X == 0
		part({
			Name = "Rim",
			Size = if alongX then Vector3.new(ARENA_SIZE + 4, 2, 4) else Vector3.new(4, 2, ARENA_SIZE + 4),
			Position = c + d + Vector3.new(0, 1, 0),
			Color = CURB,
			Material = Enum.Material.Concrete,
		}, folder)
		decor(part({
			Name = "RimCap",
			Size = if alongX then Vector3.new(ARENA_SIZE + 5, 0.4, 5) else Vector3.new(5, 0.4, ARENA_SIZE + 5),
			Position = c + d + Vector3.new(0, 2.2, 0),
			Color = Color3.fromRGB(90, 190, 240),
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
		}, paths))
	end
	-- Element pillars between pads (angles midway between pads 2/3, 4/5, 7/8, 9/10).
	for _, e in { { "Fire", 54 }, { "Water", 126 }, { "Earth", 234 }, { "Air", 306 } } do
		local a = math.rad(e[2])
		buildPillar(e[1], c + Vector3.new(math.sin(a) * 32, 1, -math.cos(a) * 32), folder)
	end
	buildTitleSign(c, folder)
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
