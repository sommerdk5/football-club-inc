--!strict
-- Environment (Track 1, client only): scenery and ambience around the static world that the
-- server's WorldBuilder builds. Purely cosmetic; never touches boards, pads or the simulation.
--
--   * Far hills ring (hides the edge of the ground plate; softened by the Atmosphere haze).
--   * Board field: four element shrines behind the first row (north, away from the camera),
--     flat lawn strips between neighbouring boards, low wooden planters in the gap between the
--     two board rows, trees around the terrace.
--   * Lobby (World attribute LobbyCenter): four element gardens in the plaza corners (element
--     stone border, bed, flowers, tree colour and a signature prop: Fire torches, Water pond,
--     Earth rocks + crystal, Air wind banners), shrubs between the pads, element banners on the
--     rim (each corner in its garden's colour), a ring of trees outside it.
--   * Lighting: Sky / Atmosphere / ColorCorrection / Bloom / SunRays live in Lighting
--     (default.project.json); here only the quality toggles: low quality disables Bloom and
--     SunRays and builds no clouds.
--
-- Quality tiers (Quality.luau, Track 10):
--   high   = full scenery + extras (sparkle particles, clouds, SunRays, Bloom).
--   medium = full scenery geometry, no extras except Bloom (no particles, clouds, SunRays).
--   low    = reduced scenery (no flowers, banners, glass or transparency; single-canopy trees,
--            fewer of them; no shadows from scenery), no Bloom/SunRays/clouds/particles.
-- Rebuilt once when the tier changes (debounced). Everything is static, built once, anchored,
-- CanCollide/CanQuery/CanTouch false, except a few lobby garden pieces that collide with the
-- local avatar (client parts collide with the client-simulated character).
--
-- Readability rules: nothing on or over a board; nothing taller than 2 studs within 6 studs
-- south of a board (camera side); trees start >= 14 studs outside the terrace.
-- Part budget (estimates; the real count is the ETD_Env attribute Parts): high ~ 535 on a lobby
-- server (field ~ 328, lobby ~ 207), ~ 368 on a match server; low ~ 196 / ~ 138
-- (rc4: +8 field lawn strips, lobby +67 high / +23 low; was ~ 460 / ~ 360, low ~ 165 / ~ 130).
-- See docs/alpha/01_visual_world.md and docs/alpha/13_lobby_colour.md (rc4 colour pass).
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Layout = require(Shared.Logic.Layout)
local Quality = require(script.Parent.Quality)

local Environment = {}

local FIRE = Color3.fromRGB(255, 112, 48)
local WATER = Color3.fromRGB(52, 152, 255)
local EARTH = Color3.fromRGB(118, 168, 72)
local AIR = Color3.fromRGB(214, 240, 255)
-- rc4 colour pass (docs/alpha/13_lobby_colour.md): no more white marble outside the Air theme;
-- each element zone gets its own stone, soil, flowers and tree colour.
local WATER_STONE = Color3.fromRGB(78, 122, 168) -- blue slate (Water rims; was white marble)
local WATER_PALE = Color3.fromRGB(196, 224, 244) -- pale blue marble (Water column)
local AIR_STONE = Color3.fromRGB(212, 236, 246) -- pale-cyan marble (Air keeps the pale look)
local STONE = Color3.fromRGB(150, 146, 140)
local BASALT = Color3.fromRGB(72, 64, 62)
local TRUNK = Color3.fromRGB(122, 86, 58)
local HILL = Color3.fromRGB(98, 178, 86)
local HEDGE = Color3.fromRGB(78, 158, 72)
local PLANTER = Color3.fromRGB(150, 104, 66) -- wooden planter boxes (was pale concrete)
local FIELD_LAWN = Color3.fromRGB(104, 184, 80) -- lawn strips between neighbouring boards
local GOLD = Color3.fromRGB(240, 186, 64)
local LEAVES = {
	Color3.fromRGB(86, 172, 78),
	Color3.fromRGB(104, 190, 84),
	Color3.fromRGB(70, 150, 72),
	Color3.fromRGB(255, 176, 204), -- blossom (bright, friendly)
}
local FLOWERS = {
	Color3.fromRGB(255, 120, 110),
	Color3.fromRGB(255, 220, 90),
	Color3.fromRGB(240, 130, 210),
	Color3.fromRGB(255, 255, 255),
}
-- Element garden themes (lobby): border stone, bed, flowers, tree leaves.
type Theme = {
	border: Color3,
	borderMat: Enum.Material,
	bed: Color3,
	bedMat: Enum.Material,
	flowers: { Color3 },
	leaves: Color3,
}
local THEMES: { [string]: Theme } = {
	Fire = {
		border = Color3.fromRGB(178, 84, 58),
		borderMat = Enum.Material.Brick,
		bed = Color3.fromRGB(176, 104, 66), -- warm red sand
		bedMat = Enum.Material.Sand,
		flowers = { Color3.fromRGB(255, 84, 56), Color3.fromRGB(255, 150, 40), Color3.fromRGB(255, 206, 70) },
		leaves = Color3.fromRGB(226, 112, 52), -- autumn maple
	},
	Water = {
		border = WATER_STONE,
		borderMat = Enum.Material.Slate,
		bed = Color3.fromRGB(88, 176, 108),
		bedMat = Enum.Material.Grass,
		flowers = { Color3.fromRGB(52, 132, 255), Color3.fromRGB(120, 190, 255), Color3.fromRGB(150, 120, 240), Color3.fromRGB(230, 244, 255) },
		leaves = Color3.fromRGB(70, 160, 110), -- blue-green willow
	},
	Earth = {
		border = Color3.fromRGB(118, 110, 86), -- mossy cobble
		borderMat = Enum.Material.Cobblestone,
		bed = Color3.fromRGB(116, 86, 58), -- dark soil
		bedMat = Enum.Material.Sand,
		flowers = { Color3.fromRGB(214, 190, 64), Color3.fromRGB(170, 210, 90), Color3.fromRGB(226, 150, 70) },
		leaves = Color3.fromRGB(64, 136, 58), -- deep oak green
	},
	Air = {
		border = AIR_STONE,
		borderMat = Enum.Material.Pebble,
		bed = Color3.fromRGB(146, 212, 132), -- fresh light lawn
		bedMat = Enum.Material.Grass,
		flowers = { Color3.fromRGB(255, 255, 255), Color3.fromRGB(200, 236, 255), Color3.fromRGB(214, 200, 255) },
		leaves = Color3.fromRGB(222, 240, 248), -- frost blossom
	},
}

local folder: Folder? = nil
local clouds: Instance? = nil
local builtTier: string? = nil
local rebuildQueued = false
local low = false -- reduced geometry (tier "low"); read by the helpers during a build
local extras = true -- eye candy (tier "high"): particles, clouds, SunRays

-- Current tier; tolerant of the older two-level Quality API (no `tier` field).
local function currentTier(): string
	local t = (Quality :: any).tier
	if type(t) == "string" then
		return t
	end
	return if Quality.isLow() then "low" else "high"
end

-- ===== helpers ===========================================================================

local function make(props: { [string]: any }, parent: Instance): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Material = Enum.Material.SmoothPlastic
	local anyPart: any = p
	for k, v in props do
		anyPart[k] = v
	end
	-- Low quality: no transparency / glass (overdraw on phones).
	if low and (p.Material == Enum.Material.Glass or p.Transparency > 0) then
		p.Material = Enum.Material.SmoothPlastic
		p.Transparency = 0
	end
	p.Parent = parent
	return p
end

local function shadow(p: BasePart): BasePart
	p.CastShadow = not low
	return p
end

local function solid(p: BasePart): BasePart
	p.CanCollide = true
	return p
end

local function sub(parent: Instance, name: string): Folder
	local f = Instance.new("Folder")
	f.Name = name
	f.Parent = parent
	return f
end

-- Vertical-axis cylinder (disc) whose top is `top` studs above `at`.
local function discCF(at: Vector3, top: number, thick: number): CFrame
	return CFrame.new(at.X, at.Y + top - thick / 2, at.Z) * CFrame.Angles(0, 0, math.pi / 2)
end

-- ===== props =============================================================================

local function tree(at: Vector3, rng: Random, parent: Instance, leafColor: Color3?)
	local h = rng:NextNumber(5.5, 9)
	local d = rng:NextNumber(6.5, 10)
	local leaves = if rng:NextNumber() < 0.12 then LEAVES[4] else LEAVES[rng:NextInteger(1, 3)]
	if leafColor then
		leaves = leafColor
	end
	make({
		Name = "Trunk",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(h, 1.4, 1.4),
		CFrame = CFrame.new(at + Vector3.new(0, h / 2, 0)) * CFrame.Angles(0, 0, math.pi / 2),
		Color = TRUNK,
		Material = Enum.Material.Wood,
	}, parent)
	shadow(make({
		Name = "Canopy",
		Shape = Enum.PartType.Ball,
		Size = Vector3.new(d, d, d),
		Position = at + Vector3.new(0, h + d * 0.3, 0),
		Color = leaves,
		Material = Enum.Material.Grass,
	}, parent))
	if not low then
		local s = d * 0.62
		local a = rng:NextNumber(0, math.pi * 2)
		local off = Vector3.new(math.cos(a), 0, math.sin(a)) * d * 0.35
		make({
			Name = "Canopy2",
			Shape = Enum.PartType.Ball,
			Size = Vector3.new(s, s, s),
			Position = at + off + Vector3.new(0, h + d * 0.62, 0),
			Color = leaves:Lerp(Color3.new(1, 1, 1), 0.12),
			Material = Enum.Material.Grass,
		}, parent)
	end
end

local function rock(at: Vector3, size: number, rng: Random, parent: Instance)
	shadow(make({
		Name = "Rock",
		Size = Vector3.new(size, size * 0.7, size * 0.85),
		CFrame = CFrame.new(at + Vector3.new(0, size * 0.25, 0))
			* CFrame.Angles(rng:NextNumber(-0.3, 0.3), rng:NextNumber(0, math.pi), rng:NextNumber(-0.3, 0.3)),
		Color = STONE,
		Material = Enum.Material.Slate,
	}, parent))
end

local function flowers(at: Vector3, radius: number, count: number, rng: Random, parent: Instance, palette: { Color3 }?)
	local colors = palette or FLOWERS
	if low then
		return
	end
	for _ = 1, count do
		local a = rng:NextNumber(0, math.pi * 2)
		local r = rng:NextNumber(0, radius)
		make({
			Name = "Flower",
			Shape = Enum.PartType.Ball,
			Size = Vector3.new(0.9, 0.9, 0.9),
			Position = at + Vector3.new(math.cos(a) * r, 0.5, math.sin(a) * r),
			Color = colors[rng:NextInteger(1, #colors)],
		}, parent)
	end
end

local function sparkle(p: BasePart, color: Color3)
	if not extras then
		return
	end
	local e = Instance.new("ParticleEmitter") -- default built-in sparkle texture, no asset id
	e.Color = ColorSequence.new(color)
	e.LightEmission = 0.6
	e.Rate = 3
	e.Lifetime = NumberRange.new(1.2, 2)
	e.Speed = NumberRange.new(0.5, 1.5)
	e.SpreadAngle = Vector2.new(180, 180)
	e.Size = NumberSequence.new(0.35, 0)
	e.Parent = p
end

-- Element shrine in the element's silhouette family (VISUAL_IDENTITY): Fire diamond/brazier,
-- Water ball/fountain, Earth blocks/crystal, Air upright ring. `s` scales; `collide` makes the
-- main pieces solid for the local avatar (lobby gardens).
local function shrine(element: string, at: Vector3, s: number, collide: boolean, rng: Random, parent: Instance)
	local f = sub(parent, "Shrine" .. element)
	local function body(p: BasePart): BasePart
		shadow(p)
		return if collide then solid(p) else p
	end
	if element == "Fire" then
		body(make({ Name = "Base", Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.2 * s, 9 * s, 9 * s), CFrame = discCF(at, 1.2 * s, 1.2 * s), Color = BASALT, Material = Enum.Material.Slate }, f))
		body(make({ Name = "Brazier", Size = Vector3.new(4.5 * s, 2.4 * s, 4.5 * s), Position = at + Vector3.new(0, 2.4 * s, 0), Color = BASALT, Material = Enum.Material.Slate }, f))
		body(make({ Name = "Flame", Size = Vector3.new(3.6 * s, 3.6 * s, 3.6 * s), CFrame = CFrame.new(at + Vector3.new(0, 5.6 * s, 0)) * CFrame.Angles(0, math.rad(45), math.rad(45)), Color = FIRE }, f))
		local core = make({ Name = "Core", Size = Vector3.new(1.2 * s, 1.2 * s, 1.2 * s), CFrame = CFrame.new(at + Vector3.new(0, 8.6 * s, 0)) * CFrame.Angles(0, math.rad(45), math.rad(45)), Color = Color3.fromRGB(255, 200, 90), Material = Enum.Material.Neon }, f)
		sparkle(core, Color3.fromRGB(255, 170, 80))
		for i = 1, if low then 1 else 3 do
			local a = i * 2.1
			rock(at + Vector3.new(math.cos(a) * 6 * s, 0, math.sin(a) * 6 * s), 1.6 * s, rng, f)
		end
	elseif element == "Water" then
		body(make({ Name = "Rim", Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.2 * s, 12 * s, 12 * s), CFrame = discCF(at, 1.2 * s, 1.2 * s), Color = WATER_STONE, Material = Enum.Material.Slate }, f))
		make({ Name = "Pool", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.2, 10.4 * s, 10.4 * s), CFrame = discCF(at, 1.25 * s, 0.2), Color = WATER, Material = Enum.Material.Glass, Transparency = 0.2 }, f)
		body(make({ Name = "Column", Size = Vector3.new(1.4 * s, 4 * s, 1.4 * s), Position = at + Vector3.new(0, 3 * s, 0), Color = WATER_PALE, Material = Enum.Material.Marble }, f))
		local orb = body(make({ Name = "Orb", Shape = Enum.PartType.Ball, Size = Vector3.new(3.2 * s, 3.2 * s, 3.2 * s), Position = at + Vector3.new(0, 6.4 * s, 0), Color = WATER, Material = Enum.Material.Glass, Transparency = 0.15 }, f))
		sparkle(orb, Color3.fromRGB(200, 236, 255))
	elseif element == "Earth" then
		body(make({ Name = "Slab", Size = Vector3.new(7 * s, 1.4 * s, 6 * s), Position = at + Vector3.new(0, 0.7 * s, 0), Color = Color3.fromRGB(128, 104, 80), Material = Enum.Material.Slate }, f))
		body(make({ Name = "Block", Size = Vector3.new(3.4 * s, 3 * s, 3.4 * s), CFrame = CFrame.new(at + Vector3.new(-1.2 * s, 2.8 * s, 0)) * CFrame.Angles(0, 0.3, 0), Color = Color3.fromRGB(110, 100, 90), Material = Enum.Material.Slate }, f))
		local crystal = body(make({ Name = "Crystal", Size = Vector3.new(1.6 * s, 6 * s, 1.6 * s), CFrame = CFrame.new(at + Vector3.new(1.4 * s, 4 * s, 0.4 * s)) * CFrame.Angles(0, math.rad(45), math.rad(-8)), Color = EARTH, Material = Enum.Material.Glass, Transparency = 0.1 }, f))
		if not low then
			make({ Name = "Crystal2", Size = Vector3.new(0.9 * s, 3.2 * s, 0.9 * s), CFrame = CFrame.new(at + Vector3.new(2.8 * s, 2.4 * s, -1.4 * s)) * CFrame.Angles(math.rad(10), math.rad(20), math.rad(-24)), Color = EARTH, Material = Enum.Material.Glass, Transparency = 0.1 }, f)
		end
		sparkle(crystal, Color3.fromRGB(190, 240, 150))
		rock(at + Vector3.new(-4.5 * s, 0, 3 * s), 2 * s, rng, f)
	else -- Air
		body(make({ Name = "Base", Shape = Enum.PartType.Cylinder, Size = Vector3.new(1 * s, 8 * s, 8 * s), CFrame = discCF(at, 1 * s, 1 * s), Color = AIR_STONE, Material = Enum.Material.Marble }, f))
		body(make({ Name = "Pylon", Size = Vector3.new(0.8 * s, 5 * s, 0.8 * s), Position = at + Vector3.new(0, 3.5 * s, 0), Color = AIR_STONE, Material = Enum.Material.Marble }, f))
		make({ Name = "Ring", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.5 * s, 6 * s, 6 * s), CFrame = CFrame.new(at + Vector3.new(0, 8.6 * s, 0)) * CFrame.Angles(0, math.rad(90), 0), Color = AIR, Material = Enum.Material.Glass, Transparency = 0.45 }, f)
		local core = make({ Name = "Core", Shape = Enum.PartType.Ball, Size = Vector3.new(1.4 * s, 1.4 * s, 1.4 * s), Position = at + Vector3.new(0, 8.6 * s, 0), Color = Color3.fromRGB(170, 220, 255), Material = Enum.Material.Neon }, f)
		sparkle(core, Color3.fromRGB(230, 245, 255))
		if not low then
			make({ Name = "Halo", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.25 * s, 4.2 * s, 4.2 * s), CFrame = discCF(at, 6.2 * s, 0.25 * s), Color = AIR, Material = Enum.Material.Glass, Transparency = 0.5 }, f)
		end
	end
end

-- ===== areas =============================================================================

-- Field rectangle (terrace) in world X/Z, as WorldBuilder.buildTerrace computes it.
local function fieldRect(): (number, number, number, number)
	local bw, bh = Layout.boardSize()
	local slots = Config.Match.maxPlayers
	local lo = Layout.boardCorner(1)
	local cols = math.min(slots, Layout.COLUMNS)
	local maxX = Layout.boardCorner(cols).X + bw
	local maxZ = Layout.boardCorner(slots).Z + bh
	return lo.X - 18, maxX + 18, lo.Z - 24, maxZ + 24
end

local function buildHills(parent: Instance, center: Vector3, rng: Random)
	local f = sub(parent, "Hills")
	local n = 12
	for i = 1, n do
		local a = (i - 1) / n * math.pi * 2 + rng:NextNumber(-0.15, 0.15)
		local r = rng:NextNumber(640, 760)
		local d = rng:NextNumber(200, 320)
		local rise = rng:NextNumber(26, 56)
		make({
			Name = "Hill",
			Shape = Enum.PartType.Ball,
			Size = Vector3.new(d, d, d),
			Position = center + Vector3.new(math.cos(a) * r, rise - d / 2, math.sin(a) * r),
			Color = HILL:Lerp(Color3.fromRGB(70, 150, 90), rng:NextNumber(0, 0.4)),
			Material = Enum.Material.Grass,
		}, f)
	end
end

local function buildField(parent: Instance, mode: string, lobbyCenter: Vector3?, rng: Random)
	local f = sub(parent, "Field")
	local x0, x1, z0, z1 = fieldRect()
	local bw, bh = Layout.boardSize()
	local slots = Config.Match.maxPlayers
	local rows = math.ceil(slots / Layout.COLUMNS)

	-- Element shrines behind the first row, above the column gaps.
	local gapX = {}
	for col = 1, math.min(slots, Layout.COLUMNS) - 1 do
		table.insert(gapX, Layout.boardCorner(col).X + bw + Layout.GAP / 2)
	end
	local elements = { "Fire", "Water", "Earth", "Air" }
	for i, e in elements do
		local gx = gapX[i]
		if gx then
			shrine(e, Vector3.new(gx, 0, z0 - 20), 1.4, false, rng, f)
		end
	end

	-- Flat lawn strips in the gaps between neighbouring boards (between the slate plinths, which
	-- reach 5 studs past each plate): green between the boards instead of bare paving. Flat
	-- (top 0.16), so nothing is hidden; same on every tier.
	for r = 1, rows do
		for col = 1, math.min(slots, Layout.COLUMNS) - 1 do
			local slot = (r - 1) * Layout.COLUMNS + col
			if slot + 1 <= slots then
				local corner = Layout.boardCorner(slot)
				make({
					Name = "Lawn",
					Size = Vector3.new(Layout.GAP - 14, 0.08, bh),
					Position = Vector3.new(corner.X + bw + Layout.GAP / 2, 0.12, corner.Z + bh / 2),
					Color = FIELD_LAWN,
					Material = Enum.Material.Grass,
				}, f)
			end
		end
	end

	-- Low planters in the gap between board rows (south of row r's exit, north of row r+1's
	-- entrance arch). Hedge top at 1.6 studs, >= 12 studs from the boards.
	for r = 1, rows - 1 do
		local zA = Layout.boardCorner((r - 1) * Layout.COLUMNS + 1).Z + bh
		local zB = Layout.boardCorner(r * Layout.COLUMNS + 1).Z
		local zm = (zA + zB) / 2
		for col = 1, math.min(slots, Layout.COLUMNS) do
			local cx = Layout.boardCorner(col).X + bw / 2
			local pf = sub(f, "Planter")
			make({ Name = "Box", Size = Vector3.new(bw - 24, 0.8, 3), Position = Vector3.new(cx, 0.4, zm), Color = PLANTER, Material = Enum.Material.WoodPlanks }, pf)
			make({ Name = "Hedge", Size = Vector3.new(bw - 25, 0.8, 2.2), Position = Vector3.new(cx, 1.2, zm), Color = HEDGE, Material = Enum.Material.Grass }, pf)
			if not low then
				for k = -2, 2 do
					make({
						Name = "Flower",
						Shape = Enum.PartType.Ball,
						Size = Vector3.new(1, 1, 1),
						Position = Vector3.new(cx + k * 10 + rng:NextNumber(-2, 2), 1.75, zm + rng:NextNumber(-0.5, 0.5)),
						Color = FLOWERS[rng:NextInteger(1, #FLOWERS)],
					}, pf)
				end
			end
		end
	end

	-- Trees around the terrace (>= 14 studs outside it), skipping shrines and spawns.
	local trees = sub(f, "Trees")
	local margin = 14
	local step = if low then 44 else 26
	local keepClear: { Vector3 } = { Vector3.new(-60, 0, -60) } -- MatchSpawn
	for _, gx in gapX do
		table.insert(keepClear, Vector3.new(gx, 0, z0 - 20))
	end
	local function clear(p: Vector3): boolean
		for _, q in keepClear do
			if (Vector3.new(p.X, 0, p.Z) - q).Magnitude < 16 then
				return false
			end
		end
		if lobbyCenter then
			-- Studio / lobby servers: keep the lobby arena and its approach free.
			if p.Z < z0 - 46 and math.abs(p.X - lobbyCenter.X) < 190 then
				return false
			end
		end
		return true
	end
	local function plant(x: number, z: number)
		local p = Vector3.new(x + rng:NextNumber(-5, 5), 0, z + rng:NextNumber(-5, 5))
		if clear(p) then
			tree(p, rng, trees)
		end
	end
	local ox0, ox1, oz0, oz1 = x0 - margin - 6, x1 + margin + 6, z0 - margin - 10, z1 + margin + 8
	local x = ox0
	while x <= ox1 do
		plant(x, oz0)
		plant(x, oz1)
		if not low then
			plant(x + step / 2, oz0 - 20) -- second, looser row north (seen at the top of the screen)
		end
		x += step
	end
	local z = oz0 + step
	while z < oz1 do
		plant(ox0, z)
		plant(ox1, z)
		z += step
	end
	-- Match servers have no lobby: a few tree clumps and rocks fill the view north of the field.
	if mode ~= "lobby" then
		for _ = 1, if low then 6 else 14 do
			local p = Vector3.new(rng:NextNumber(x0 - 60, x1 + 60), 0, rng:NextNumber(z0 - 260, z0 - 70))
			if clear(p) then
				if rng:NextNumber() < 0.75 then
					tree(p, rng, trees)
				else
					rock(p, rng:NextNumber(3, 6), rng, trees)
				end
			end
		end
	end
end

local function buildLobby(parent: Instance, c: Vector3, rng: Random)
	local f = sub(parent, "Lobby")
	local half = 110 -- WorldBuilder ARENA_SIZE / 2
	local top = 1 -- plaza top
	-- Element gardens in the four plaza corners (same compass as the central pillars and the
	-- medallion compass tiles). The plaza itself is lawn now, so each garden is marked by its
	-- element's stone border, bed, flowers, tree colour and one signature prop.
	for _, g in { { "Fire", 1, -1 }, { "Water", 1, 1 }, { "Earth", -1, 1 }, { "Air", -1, -1 } } do
		local element = tostring(g[1])
		local theme = THEMES[element]
		local at = c + Vector3.new(g[2] * 86, top, g[3] * 86)
		local toC = Vector3.new(-g[2], 0, -g[3]).Unit -- towards the plaza centre
		local side = Vector3.new(-toC.Z, 0, toC.X)
		local gf = sub(f, "Garden" .. element)
		make({
			Name = "Border",
			Shape = Enum.PartType.Cylinder,
			Size = Vector3.new(0.2, 32, 32),
			CFrame = discCF(at, 0.12, 0.2),
			Color = theme.border,
			Material = theme.borderMat,
		}, gf)
		make({
			Name = "Bed",
			Shape = Enum.PartType.Cylinder,
			Size = Vector3.new(0.2, 28, 28),
			CFrame = discCF(at, 0.16, 0.2),
			Color = theme.bed,
			Material = theme.bedMat,
		}, gf)
		shrine(element, at + Vector3.new(0, 0.1, 0), 1, true, rng, gf)
		flowers(at, 13, 12, rng, gf, theme.flowers)
		tree(at + Vector3.new(g[2] * 9, 0.1, g[3] * 9), rng, gf, theme.leaves)
		-- Signature prop on the plaza side of the garden.
		if element == "Fire" then
			for _, k in { -1, 1 } do
				local p = at + toC * 11 + side * k * 6
				make({ Name = "TorchPost", Size = Vector3.new(0.7, 4, 0.7), Position = p + Vector3.new(0, 2, 0), Color = BASALT, Material = Enum.Material.Slate }, gf)
				make({ Name = "TorchFlame", Size = Vector3.new(1, 1, 1), CFrame = CFrame.new(p + Vector3.new(0, 4.5, 0)) * CFrame.Angles(0, math.rad(45), math.rad(45)), Color = FIRE, Material = Enum.Material.Neon }, gf)
			end
		elseif element == "Water" then
			local p = at + side * 10.5 -- clear of the fountain rim (r 6)
			make({ Name = "PondRim", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.3, 8, 8), CFrame = discCF(p, 0.4, 0.3), Color = WATER_STONE, Material = Enum.Material.Slate }, gf)
			make({ Name = "Pond", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.1, 6.8, 6.8), CFrame = discCF(p, 0.44, 0.1), Color = WATER, Material = Enum.Material.Glass, Transparency = 0.2 }, gf)
		elseif element == "Earth" then
			rock(at + side * 9, 2.4, rng, gf)
			rock(at + side * -8 + toC * 4, 1.8, rng, gf)
			shadow(make({ Name = "Crystal", Size = Vector3.new(1, 3.4, 1), CFrame = CFrame.new(at + side * 9 + Vector3.new(0.8, 2.4, 0.6)) * CFrame.Angles(0, math.rad(30), math.rad(-14)), Color = EARTH, Material = Enum.Material.Glass, Transparency = 0.1 }, gf))
		elseif not low then -- Air: pale-cyan and white wind banners (high/medium only, like all banners)
			for k = -1, 1 do
				local p = at + toC * 12 + side * k * 6
				make({ Name = "WindPole", Size = Vector3.new(0.4, 9, 0.4), Position = p + Vector3.new(0, 4.5, 0), Color = AIR_STONE, Material = Enum.Material.Metal }, gf)
				make({
					Name = "WindFlag",
					Size = Vector3.new(0.15, 1.6, 4),
					CFrame = CFrame.lookAt(p + Vector3.new(0, 8, 0), p + Vector3.new(0, 8, 0) + side) * CFrame.new(0, 0, -2.1),
					Color = if k == 0 then Color3.new(1, 1, 1) else AIR,
					Material = Enum.Material.Fabric,
				}, gf)
			end
		end
	end

	-- Shrubs between the pads, just outside the ring track (r 99): green in the gaps of the pad
	-- ring, flowers in the colour of the nearest element garden. Solid for the local avatar.
	local sf = sub(f, "Shrubs")
	local shrubs = 10
	local compass = { { "Fire", 54 }, { "Water", 126 }, { "Earth", 234 }, { "Air", 306 } }
	for i = 1, shrubs do
		local deg = (i - 0.5) * 360 / shrubs
		local a = math.rad(deg)
		local p = c + Vector3.new(math.sin(a) * 99, top, -math.cos(a) * 99)
		local d = rng:NextNumber(4, 5)
		solid(shadow(make({
			Name = "Shrub",
			Shape = Enum.PartType.Ball,
			Size = Vector3.new(d, d * 0.8, d),
			Position = p + Vector3.new(0, d * 0.3, 0),
			Color = HEDGE:Lerp(LEAVES[2], rng:NextNumber(0, 0.5)),
			Material = Enum.Material.Grass,
		}, sf)))
		local best, bestD = FLOWERS, 1e9
		for _, e in compass do
			local diff = math.abs((deg - e[2] + 180) % 360 - 180)
			if diff < bestD - 1 then
				best, bestD = THEMES[tostring(e[1])].flowers, diff
			elseif math.abs(diff - bestD) <= 1 then
				best = FLOWERS -- halfway between two gardens: mixed colours
			end
		end
		flowers(p + Vector3.new(0, d * 0.62, 0), d * 0.3, 3, rng, sf, best)
	end

	-- Element banners on the rim (high/medium): three per side, skipping the north middle (title
	-- sign). Each corner flies its garden's element colour; the side middles fly gold.
	if not low then
		local bf = sub(f, "Banners")
		local byCorner = { ["1,-1"] = FIRE, ["1,1"] = WATER, ["-1,1"] = EARTH, ["-1,-1"] = AIR }
		for _, side in { { 0, -1 }, { 1, 0 }, { 0, 1 }, { -1, 0 } } do
			for _, t in { -60, 0, 60 } do
				if not (side[2] == -1 and t == 0) then
					local along = Vector3.new(side[2] ~= 0 and 1 or 0, 0, side[1] ~= 0 and 1 or 0)
					local off = Vector3.new(side[1] * half, 0, side[2] * half) + along * t
					local at = c + off
					local sx = if math.abs(off.X) > 1 then math.sign(off.X) else 0
					local sz = if math.abs(off.Z) > 1 then math.sign(off.Z) else 0
					local color = byCorner[string.format("%d,%d", sx, sz)] or GOLD
					make({ Name = "Pole", Size = Vector3.new(0.5, 14, 0.5), Position = at + Vector3.new(0, 9, 0), Color = Color3.fromRGB(64, 70, 86), Material = Enum.Material.Metal }, bf)
					make({
						Name = "Flag",
						Size = Vector3.new(0.2, 5, 3.4),
						CFrame = CFrame.new(at + Vector3.new(0, 13, 0)) * CFrame.Angles(0, if side[1] ~= 0 then 0 else math.pi / 2, 0) * CFrame.new(0, 0, 1.95),
						Color = color,
						Material = Enum.Material.Fabric,
					}, bf)
				end
			end
		end
	end

	-- Ring of trees outside the rim (not towards the board field, which lies south of the lobby).
	local _, _, fz0 = fieldRect()
	local trees = sub(f, "Trees")
	local n = if low then 14 else 26
	for i = 1, n do
		local a = (i - 1) / n * math.pi * 2 + rng:NextNumber(-0.08, 0.08)
		local r = rng:NextNumber(150, 175)
		local p = c + Vector3.new(math.sin(a) * r, 0, -math.cos(a) * r)
		local outside = math.abs(p.X - c.X) > half + 10 or math.abs(p.Z - c.Z) > half + 10
		local titleSign = math.abs(p.X - c.X) < 50 and p.Z < c.Z - half
		if outside and not titleSign and p.Z < fz0 - 46 then
			tree(p, rng, trees)
		end
	end
end

-- ===== lighting & build ==================================================================

local function applyLighting()
	for _, e in Lighting:GetChildren() do
		if e:IsA("BloomEffect") then
			e.Enabled = not low
		elseif e:IsA("SunRaysEffect") then
			e.Enabled = extras
		end
	end
	local terrain = workspace:FindFirstChildOfClass("Terrain")
	if not extras then
		if clouds then
			clouds:Destroy()
			clouds = nil
		end
	elseif terrain and not clouds and not terrain:FindFirstChildOfClass("Clouds") then
		local c = Instance.new("Clouds")
		c.Name = "ETD_Clouds"
		c.Cover = 0.45
		c.Density = 0.5
		c.Color = Color3.new(1, 1, 1)
		c.Parent = terrain
		clouds = c
	end
end

local function countParts(): number
	local n = 0
	if folder then
		for _, d in folder:GetDescendants() do
			if d:IsA("BasePart") then
				n += 1
			end
		end
	end
	return n
end

local function build(world: Instance)
	local tier = currentTier()
	if builtTier == tier then
		return
	end
	builtTier = tier
	low = tier == "low"
	extras = tier == "high"
	if folder then
		folder:Destroy()
		folder = nil
	end
	applyLighting()
	local root = Instance.new("Folder")
	root.Name = "ETD_Env"
	local rng = Random.new(20261211) -- deterministic: every client sees the same scenery
	local mode = world:GetAttribute("Mode")
	local lobbyCenter = world:GetAttribute("LobbyCenter")
	local lc: Vector3? = if typeof(lobbyCenter) == "Vector3" then lobbyCenter else nil
	local x0, x1, z0, z1 = fieldRect()
	local mid = Vector3.new((x0 + x1) / 2, 0, (z0 + z1) / 2)
	if lc then
		mid = (mid + lc) / 2
	end
	buildHills(root, mid, rng)
	buildField(root, if type(mode) == "string" then mode else "match", lc, rng)
	if lc then
		buildLobby(root, lc, rng)
	end
	root:SetAttribute("Quality", tier)
	root.Parent = workspace
	folder = root
	root:SetAttribute("Parts", countParts())
end

function Environment.start(_ctx: any)
	task.spawn(function()
		local found = workspace:WaitForChild("World", 60)
		if not found then
			warn("[Environment] workspace.World not found; no scenery")
			return
		end
		local world: Instance = found
		build(world)
		local function queue()
			if rebuildQueued then
				return
			end
			rebuildQueued = true
			task.delay(0.5, function()
				rebuildQueued = false
				build(world)
			end)
		end
		local q: any = Quality
		if type(q.onTierChanged) == "function" then
			q.onTierChanged(queue)
		else
			Quality.onChanged(queue)
		end
	end)
end

-- Number of scenery parts currently built (for budget checks in Studio).
Environment.partCount = countParts

return Environment
