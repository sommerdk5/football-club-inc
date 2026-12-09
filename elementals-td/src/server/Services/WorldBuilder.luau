--!nonstrict
-- WorldBuilder: builds the static world from plain Parts (no external assets).
--   * Bright green landscape.
--   * One build plate per board slot (Layout), 21 + 21 thin grid lines, entrance/exit markers.
--   * Lobby mode: an open, bright arena with ten numbered match-box pads, each with a billboard
--     (box number, players/max, host, status) and an invisible touch trigger.
-- Part budget per board: 1 plate + 42 lines + 2 markers + 1 sign = 46 (460 for ten boards).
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
local function decor(p: BasePart)
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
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

local function buildPad(i: number, center: Vector3, parent: Instance)
	local folder = Instance.new("Folder")
	folder.Name = "Box" .. i
	folder.Parent = parent
	local color = PAD_COLORS[(i - 1) % #PAD_COLORS + 1]
	part({
		Name = "Pad",
		Size = Vector3.new(PAD_SIZE, 1, PAD_SIZE),
		Position = center + Vector3.new(0, 0.5, 0),
		Color = color,
	}, folder)
	-- Invisible trigger volume above the pad (players join by stepping on it).
	local trigger = part({
		Name = "Trigger",
		Size = Vector3.new(PAD_SIZE - 2, 6, PAD_SIZE - 2),
		Position = center + Vector3.new(0, 4, 0),
		Transparency = 1,
		CanCollide = false,
		CanQuery = false,
		CastShadow = false,
	}, folder)
	trigger:SetAttribute("BoxId", i)
	local post = part({
		Name = "Sign",
		Size = Vector3.new(1, 8, 1),
		Position = center + Vector3.new(0, 5, -PAD_SIZE / 2 - 1),
		Color = Color3.fromRGB(255, 255, 255),
	}, folder)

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

local function buildLobby(parent: Instance)
	local folder = Instance.new("Folder")
	folder.Name = "Lobby"
	folder.Parent = parent
	local c = WorldBuilder.LOBBY_CENTER
	part({
		Name = "Plaza",
		Size = Vector3.new(ARENA_SIZE, 1, ARENA_SIZE),
		Position = c + Vector3.new(0, 0.5, 0),
		Color = Color3.fromRGB(245, 245, 240),
		Material = Enum.Material.SmoothPlastic,
	}, folder)
	-- Low coloured rim so the arena reads as a place without walling it in.
	local rim = Color3.fromRGB(90, 190, 240)
	local half = ARENA_SIZE / 2
	for _, d in { Vector3.new(0, 0, half), Vector3.new(0, 0, -half), Vector3.new(half, 0, 0), Vector3.new(-half, 0, 0) } do
		local alongX = d.X == 0
		part({
			Name = "Rim",
			Size = if alongX then Vector3.new(ARENA_SIZE + 4, 2, 4) else Vector3.new(4, 2, ARENA_SIZE + 4),
			Position = c + d + Vector3.new(0, 1, 0),
			Color = rim,
		}, folder)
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
	for i = 1, n do
		local a = (i - 1) / n * math.pi * 2
		local center = c + Vector3.new(math.sin(a) * PAD_RADIUS, 1, -math.cos(a) * PAD_RADIUS)
		buildPad(i, center, folder)
	end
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
	buildLandscape(folder)
	local boards = Instance.new("Folder")
	boards.Name = "Boards"
	boards.Parent = folder
	for slot = 1, Config.Match.maxPlayers do
		buildBoard(slot, boards)
	end
	if serverMode == "lobby" then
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
