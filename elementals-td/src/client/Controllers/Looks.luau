-- Client visual vocabulary (no Instances): how every element tower and monster type looks.
-- Monster rigs (multi-part, built in code) are data here; MonsterModels turns them into pooled
-- Instances and TowerModels holds the tower geometry.
-- One place so the 3D renderer, the cheap board proxies, attack cues and the 2D icons in the
-- shop / next-wave panels all agree. See docs/VISUAL_IDENTITY.md.
--
-- Rule: an element is recognisable by colour AND shape AND symbol. Elemental monsters reuse the
-- silhouette family of their element's tower (Fire = diamond/spire, Water = ball/dome,
-- Earth = block, Air = upright disc/ring); neutral monsters are beige with their own shapes.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Looks = {}

local UPRIGHT = CFrame.Angles(0, 0, math.pi / 2) -- cylinder axis (X) -> vertical
local FACE_Z = CFrame.Angles(0, math.pi / 2, 0) -- cylinder axis (X) -> Z: a disc standing upright
local DIAG = CFrame.Angles(0, math.pi / 4, 0) -- block turned 45° = diamond silhouette
Looks.UPRIGHT = UPRIGHT
Looks.FACE_Z = FACE_Z
Looks.DIAG = DIAG

local PT = Enum.PartType
local MAT = Enum.Material
local V = Vector3.new

-- ===== towers ==============================================================================

-- Single-part stand-ins for towers on boards that are not looked at (REVIEW M5). Same
-- silhouette family as the full model; size is the level-1 size, `grow` = extra height per level.
Looks.PROXY = {
	spire = { type = PT.Block, size = V(1.7, 2.6, 1.7), rot = DIAG, grow = 0.12 },
	dome = { type = PT.Ball, size = V(2.6, 2.6, 2.6), rot = CFrame.identity, grow = 0 },
	block = { type = PT.Block, size = V(2.8, 1.7, 2.8), rot = CFrame.identity, grow = 0.08 },
	ring = { type = PT.Cylinder, size = V(0.6, 2.6, 2.6), rot = FACE_Z, grow = 0 },
}

function Looks.towerShape(element: string): string
	local t = Config.Towers.towers[element]
	return t and t.shape or "block"
end

-- ===== monsters ============================================================================

-- Every monster type is a small rig of primitive Parts (decision D-MODELS: built in code, no
-- meshes or third-party models). A rig is a list of pieces in a "ground frame": y = 0 is the
-- board surface, the monster faces -Z (CFrame.lookAt convention), sizes at scale 1.
--   * The FIRST piece is the root: it must sit on the vertical axis (x = z = 0). The renderer
--     moves only the root (one BulkMoveTo entry per monster); the other pieces are welded to it
--     (MonsterModels). Health bars, status particles and the info-card pick use the root.
--   * low = true: kept in the low-quality variant (the root always is). Budget: normal monsters
--     <= 5 parts (low <= 3, mostly 2), bosses <= 8 (low <= 4).
--   * c = colour role: "body" (model.color from Monsters.json), "dark", "light", "deep"
--     (strongly darkened, e.g. basalt), or a Color3. glow = true: Neon accent (plain in low
--     quality), not tinted by status effects. a = transparency (high quality only).
-- family = 2D icon shape (Ui.monsterIcon), unchanged from the one-part era.
local GOLD = Color3.fromRGB(255, 205, 60)
local HORN_RED = Color3.fromRGB(200, 60, 48)
local STEEL_BLUE = Color3.fromRGB(150, 195, 240)
local WOOD = Color3.fromRGB(125, 92, 60)
local HEAL = Color3.fromRGB(170, 255, 205)
local ICE = Color3.fromRGB(210, 240, 255)
local LAVA = Color3.fromRGB(255, 130, 40)
local LAVA_HOT = Color3.fromRGB(255, 185, 70)
local SPARK = Color3.fromRGB(255, 240, 130)
local CRYSTAL = Color3.fromRGB(150, 255, 170)
local EYE_RED = Color3.fromRGB(255, 90, 60)
local BACKWARD = CFrame.Angles(0, math.pi, 0) -- wedge with its low edge pointing backwards
local function tiltX(a: number): CFrame -- lean the top sideways (+a = towards -X)
	return CFrame.Angles(0, 0, a)
end

local RIGS: { [string]: any } = {
	-- Grunt: torso, head, hips. The baseline biped.
	biped = { family = "block", pieces = {
		{ t = PT.Block, s = V(1.2, 1.3, 0.85), p = V(0, 0.85, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(0.8, 0.8, 0.8), p = V(0, 1.85, -0.05), c = "light", low = true },
		{ t = PT.Block, s = V(1.0, 0.35, 0.7), p = V(0, 0.175, 0), c = "dark" },
	} },
	-- Runner: hovering dart (wedge, low edge forward), two swept fins, a light streak behind.
	slim = { family = "wedge", pieces = {
		{ t = PT.Wedge, s = V(1.0, 1.0, 2.0), p = V(0, 0.8, 0), c = "body", low = true },
		{ t = PT.Block, s = V(0.12, 0.7, 0.9), p = V(0.55, 1.15, 0.55), r = tiltX(-0.35), c = "light" },
		{ t = PT.Block, s = V(0.12, 0.7, 0.9), p = V(-0.55, 1.15, 0.55), r = tiltX(0.35), c = "light" },
		{ t = PT.Block, s = V(0.3, 0.18, 1.2), p = V(0, 0.55, 1.55), c = ICE, glow = true, a = 0.3 },
	} },
	-- Tank: heavy hull on two treads, diamond top plate, front ram.
	bulky = { family = "block", pieces = {
		{ t = PT.Block, s = V(2.0, 1.3, 2.1), p = V(0, 1.05, 0), c = "body", low = true },
		{ t = PT.Block, s = V(0.55, 0.7, 2.3), p = V(1.15, 0.35, 0), c = "dark" },
		{ t = PT.Block, s = V(0.55, 0.7, 2.3), p = V(-1.15, 0.35, 0), c = "dark" },
		{ t = PT.Block, s = V(1.4, 0.5, 1.4), p = V(0, 1.95, 0.1), r = DIAG, c = "light", low = true },
		{ t = PT.Block, s = V(1.5, 0.5, 0.35), p = V(0, 0.85, -1.2), c = "dark" },
	} },
	-- Swarm: small round bug with a crossbar wing (comes in groups, so only 2 parts).
	tiny = { family = "ball", pieces = {
		{ t = PT.Ball, s = V(1, 1, 1), p = V(0, 0.55, 0), c = "body", low = true },
		{ t = PT.Block, s = V(1.4, 0.08, 0.45), p = V(0, 1.0, 0.1), c = "light", a = 0.2 },
	} },
	-- Armored: diamond-plate slab with a turned shell, small head, low skirt.
	plated = { family = "block", pieces = {
		{ t = PT.Block, s = V(1.9, 1.0, 1.9), p = V(0, 0.8, 0), c = "body", m = MAT.DiamondPlate, low = true },
		{ t = PT.Block, s = V(1.3, 0.5, 1.3), p = V(0, 1.5, 0.1), r = DIAG, c = "dark", m = MAT.DiamondPlate, low = true },
		{ t = PT.Block, s = V(0.7, 0.5, 0.5), p = V(0, 0.85, -1.15), c = "light" },
		{ t = PT.Block, s = V(1.5, 0.3, 1.5), p = V(0, 0.15, 0), c = "dark" },
	} },
	-- Regenerator: blob with budding offshoots and a glowing regen core.
	blob = { family = "ball", pieces = {
		{ t = PT.Ball, s = V(1.6, 1.6, 1.6), p = V(0, 0.8, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(0.8, 0.8, 0.8), p = V(0.75, 0.45, 0.35), c = "light", low = true },
		{ t = PT.Ball, s = V(0.55, 0.55, 0.55), p = V(-0.6, 0.35, 0.55), c = "light" },
		{ t = PT.Ball, s = V(0.5, 0.5, 0.5), p = V(0, 1.3, -0.45), c = HEAL, glow = true },
	} },
	-- Healer: robed column, hooded head, staff with a glowing orb.
	robed = { family = "column", pieces = {
		{ t = PT.Cylinder, s = V(1.6, 1.2, 1.2), p = V(0, 0.8, 0), r = UPRIGHT, c = "body", low = true },
		{ t = PT.Ball, s = V(0.75, 0.75, 0.75), p = V(0, 1.9, 0), c = "light", low = true },
		{ t = PT.Cylinder, s = V(2.4, 0.16, 0.16), p = V(0.8, 1.2, -0.1), r = UPRIGHT, c = WOOD },
		{ t = PT.Ball, s = V(0.5, 0.5, 0.5), p = V(0.8, 2.5, -0.1), c = HEAL, glow = true },
	} },
	-- Shield: round body behind a big front shield disc, on short legs.
	shielded = { family = "ball", pieces = {
		{ t = PT.Ball, s = V(1.3, 1.3, 1.3), p = V(0, 0.95, 0.1), c = "body", low = true },
		{ t = PT.Cylinder, s = V(0.25, 1.7, 1.7), p = V(0, 1.0, -0.75), r = FACE_Z, c = STEEL_BLUE, m = MAT.Glass, a = 0.15, low = true },
		{ t = PT.Block, s = V(0.9, 0.35, 0.7), p = V(0, 0.175, 0.1), c = "dark" },
	} },
	-- Splitter: flat cell with three nuclei on top (it splits into three Swarms).
	cell = { family = "puck", pieces = {
		{ t = PT.Cylinder, s = V(0.8, 1.9, 1.9), p = V(0, 0.45, 0), r = UPRIGHT, c = "body", low = true },
		{ t = PT.Ball, s = V(0.6, 0.6, 0.6), p = V(0, 0.95, -0.45), c = "dark", low = true },
		{ t = PT.Ball, s = V(0.6, 0.6, 0.6), p = V(0.4, 0.95, 0.25), c = "dark" },
		{ t = PT.Ball, s = V(0.6, 0.6, 0.6), p = V(-0.4, 0.95, 0.25), c = "dark" },
	} },
	-- Fire elemental: diamond flame body (Fire tower family), glowing tip, ember base, side flames.
	flame = { family = "diamond", pieces = {
		{ t = PT.Block, s = V(1.1, 1.5, 1.1), p = V(0, 1.15, 0), r = DIAG, c = "body", low = true },
		{ t = PT.Block, s = V(0.6, 0.9, 0.6), p = V(0, 2.3, 0), r = DIAG, c = LAVA_HOT, glow = true, low = true },
		{ t = PT.Block, s = V(0.7, 0.5, 0.7), p = V(0, 0.3, 0), r = DIAG, c = "dark" },
		{ t = PT.Block, s = V(0.3, 0.7, 0.3), p = V(0.7, 1.5, 0), r = tiltX(-0.4), c = "light" },
		{ t = PT.Block, s = V(0.3, 0.7, 0.3), p = V(-0.7, 1.5, 0), r = tiltX(0.4), c = "light" },
	} },
	-- Water elemental: glassy drop (ball + spire point) over a ripple.
	wave = { family = "ball", pieces = {
		{ t = PT.Ball, s = V(1.5, 1.5, 1.5), p = V(0, 0.95, 0), c = "body", m = MAT.Glass, a = 0.15, low = true },
		{ t = PT.Block, s = V(0.5, 0.9, 0.5), p = V(0, 1.8, 0), r = DIAG, c = "light", low = true },
		{ t = PT.Cylinder, s = V(0.12, 2.0, 2.0), p = V(0, 0.06, 0), r = UPRIGHT, c = "light", a = 0.4 },
	} },
	-- Earth elemental: slate golem - torso, head, two arms, legs.
	golem = { family = "block", pieces = {
		{ t = PT.Block, s = V(1.5, 1.3, 1.1), p = V(0, 1.35, 0), c = "body", m = MAT.Slate, low = true },
		{ t = PT.Block, s = V(0.75, 0.6, 0.7), p = V(0, 2.3, -0.05), c = "light", m = MAT.Slate, low = true },
		{ t = PT.Block, s = V(0.5, 1.3, 0.6), p = V(1.05, 1.15, 0), c = "dark", m = MAT.Slate },
		{ t = PT.Block, s = V(0.5, 1.3, 0.6), p = V(-1.05, 1.15, 0), c = "dark", m = MAT.Slate },
		{ t = PT.Block, s = V(1.2, 0.7, 0.8), p = V(0, 0.35, 0), c = "dark", m = MAT.Slate },
	} },
	-- Air elemental: floating wisp - core, horizontal halo ring, trailing tail. Bobs.
	wisp = { family = "disc", bob = 0.22, pieces = {
		{ t = PT.Ball, s = V(1.0, 1.0, 1.0), p = V(0, 1.35, 0), c = "body", low = true },
		{ t = PT.Cylinder, s = V(0.1, 1.9, 1.9), p = V(0, 1.35, 0), r = UPRIGHT, c = STEEL_BLUE, a = 0.3, low = true },
		{ t = PT.Wedge, s = V(0.45, 0.35, 1.2), p = V(0, 1.15, 0.85), r = BACKWARD, c = "light" },
	} },
	-- Berserker: hunched torso, head, two red horns, legs.
	horned = { family = "spike", pieces = {
		{ t = PT.Block, s = V(1.4, 1.2, 1.0), p = V(0, 1.0, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(0.8, 0.8, 0.8), p = V(0, 1.85, -0.15), c = "light" },
		{ t = PT.Block, s = V(0.2, 0.8, 0.2), p = V(0.45, 2.3, -0.15), r = tiltX(-0.5), c = HORN_RED, low = true },
		{ t = PT.Block, s = V(0.2, 0.8, 0.2), p = V(-0.45, 2.3, -0.15), r = tiltX(0.5), c = HORN_RED, low = true },
		{ t = PT.Block, s = V(0.9, 0.5, 0.6), p = V(0, 0.25, 0), c = "dark" },
	} },
	-- Crystal beast: four-legged slab with glass crystals on its back.
	crystal = { family = "diamond", pieces = {
		{ t = PT.Block, s = V(1.4, 0.9, 1.9), p = V(0, 0.95, 0), c = "body", low = true },
		{ t = PT.Block, s = V(1.2, 0.5, 1.5), p = V(0, 0.25, 0), c = "dark" },
		{ t = PT.Block, s = V(0.8, 0.7, 0.8), p = V(0, 1.15, -1.15), c = "light" },
		{ t = PT.Block, s = V(0.5, 1.3, 0.5), p = V(0, 1.95, 0.1), r = DIAG * tiltX(0.15), c = CRYSTAL, m = MAT.Glass, a = 0.1, low = true },
		{ t = PT.Block, s = V(0.4, 0.9, 0.4), p = V(0.35, 1.7, 0.6), r = DIAG * tiltX(-0.3), c = CRYSTAL, m = MAT.Glass, a = 0.1 },
	} },
	-- Frost beast: icy round body, head, two ice spikes on the back.
	frost = { family = "ball", pieces = {
		{ t = PT.Ball, s = V(1.6, 1.6, 1.6), p = V(0, 1.0, 0), c = "body", m = MAT.Ice, low = true },
		{ t = PT.Ball, s = V(0.9, 0.9, 0.9), p = V(0, 1.25, -0.85), c = "light", m = MAT.Ice, low = true },
		{ t = PT.Block, s = V(0.35, 0.9, 0.35), p = V(0.35, 1.85, 0.3), r = DIAG * tiltX(-0.3), c = ICE, m = MAT.Ice },
		{ t = PT.Block, s = V(0.35, 0.9, 0.35), p = V(-0.35, 1.85, 0.3), r = DIAG * tiltX(0.3), c = ICE, m = MAT.Ice },
	} },
	-- Magma beast: basalt body with a glowing lava seam and vent, head, legs.
	magma = { family = "block", pieces = {
		{ t = PT.Block, s = V(1.6, 1.1, 1.9), p = V(0, 1.0, 0), c = "deep", m = MAT.Basalt, low = true },
		{ t = PT.Block, s = V(1.65, 0.18, 1.95), p = V(0, 1.1, 0), c = LAVA, glow = true },
		{ t = PT.Block, s = V(0.8, 0.5, 0.8), p = V(0, 1.7, 0.2), r = DIAG, c = LAVA_HOT, glow = true, low = true },
		{ t = PT.Block, s = V(0.85, 0.7, 0.75), p = V(0, 1.0, -1.25), c = "deep", m = MAT.Basalt },
		{ t = PT.Block, s = V(1.3, 0.45, 1.5), p = V(0, 0.225, 0), c = "deep", m = MAT.Basalt },
	} },
	-- Storm beast: floating thundercloud (three puffs) with a lightning bolt below. Bobs.
	storm = { family = "disc", bob = 0.18, pieces = {
		{ t = PT.Ball, s = V(1.4, 1.4, 1.4), p = V(0, 1.6, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(1.0, 1.0, 1.0), p = V(0.85, 1.45, 0.1), c = "light" },
		{ t = PT.Ball, s = V(1.0, 1.0, 1.0), p = V(-0.85, 1.45, 0.1), c = "light" },
		{ t = PT.Block, s = V(0.18, 1.0, 0.18), p = V(0.1, 0.65, -0.1), r = tiltX(0.35), c = SPARK, glow = true, low = true },
	} },
	-- Guardian (boss): marble knight - legs, torso, head, gold pauldrons, gold shield, Neon crest.
	guardian = { family = "block", pieces = {
		{ t = PT.Block, s = V(1.6, 1.4, 1.1), p = V(0, 1.5, 0), c = "body", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(1.3, 0.8, 0.9), p = V(0, 0.4, 0), c = "dark", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.75, 0.7, 0.75), p = V(0, 2.55, 0), c = "light", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.65, 0.45, 1.0), p = V(1.0, 2.1, 0), c = GOLD },
		{ t = PT.Block, s = V(0.65, 0.45, 1.0), p = V(-1.0, 2.1, 0), c = GOLD },
		{ t = PT.Cylinder, s = V(0.25, 1.4, 1.4), p = V(0, 1.45, -0.7), r = FACE_Z, c = GOLD },
		{ t = PT.Block, s = V(0.3, 0.55, 0.3), p = V(0, 3.15, 0), r = DIAG, c = GOLD, glow = true },
	} },
	-- Titan (boss): tall marble giant - torso, two legs, head, two arms, gold crown, glowing visor.
	titan = { family = "block", pieces = {
		{ t = PT.Block, s = V(1.9, 1.6, 1.2), p = V(0, 2.05, 0), c = "body", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.65, 1.3, 0.75), p = V(0.5, 0.65, 0), c = "dark", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.65, 1.3, 0.75), p = V(-0.5, 0.65, 0), c = "dark", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.85, 0.8, 0.8), p = V(0, 3.25, 0), c = "light", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.6, 1.7, 0.7), p = V(1.3, 1.8, 0), c = "dark", m = MAT.Marble },
		{ t = PT.Block, s = V(0.6, 1.7, 0.7), p = V(-1.3, 1.8, 0), c = "dark", m = MAT.Marble },
		{ t = PT.Block, s = V(1.0, 0.25, 1.0), p = V(0, 3.75, 0), r = DIAG, c = GOLD, glow = true },
		{ t = PT.Block, s = V(0.6, 0.15, 0.1), p = V(0, 3.3, -0.42), c = EYE_RED, glow = true },
	} },
}
local DEFAULT_RIG = { family = "ball", pieces = {
	{ t = PT.Ball, s = V(1.5, 1.5, 1.5), p = V(0, 0.75, 0), c = "body", low = true },
} }
Looks.RIGS = RIGS

Looks.BOSS_AURA_COLOR = Color3.fromRGB(255, 205, 60)

local BLACK = Color3.new(0, 0, 0)
local WHITE = Color3.new(1, 1, 1)

local function roleColor(role: any, c: Color3): Color3
	if typeof(role) == "Color3" then
		return role
	elseif role == "dark" then
		return c:Lerp(BLACK, 0.3)
	elseif role == "light" then
		return c:Lerp(WHITE, 0.45)
	elseif role == "deep" then
		return c:Lerp(BLACK, 0.62)
	end
	return c
end

-- Half extents of a box `size` rotated by `cf` (axis-aligned bounds; conservative for balls).
local function extents(cf: CFrame, size: Vector3): Vector3
	local hx, hy, hz = size.X / 2, size.Y / 2, size.Z / 2
	local rx, ux, lx = cf.RightVector, cf.UpVector, cf.LookVector
	return Vector3.new(
		math.abs(rx.X) * hx + math.abs(ux.X) * hy + math.abs(lx.X) * hz,
		math.abs(rx.Y) * hx + math.abs(ux.Y) * hy + math.abs(lx.Y) * hz,
		math.abs(rx.Z) * hx + math.abs(ux.Z) * hy + math.abs(lx.Z) * hz
	)
end

-- Looks.monster[id] = {
--   id, family, element, boss, color, bob (studs, 0 = none),
--   pieces = { { type, size, cf (ground frame), color, material, alpha, low, tint } } (piece 1 = root),
--   rotOffset (root rotation), rotDefault (facing +Z), lift (root centre above the ground),
--   halfHeight (root centre -> top of the silhouette), size (bounding box: width, height, depth),
--   centre (root centre -> middle of the silhouette), auraSize }
Looks.monster = {} :: { [string]: any }
for _, def in Config.Monsters.monsters do
	local model = def.model or {}
	local rig = RIGS[model.shape or ""] or DEFAULT_RIG
	local scale = model.scale or 1
	local cc = model.color or { 200, 190, 170 }
	local color = Color3.fromRGB(cc[1], cc[2], cc[3])
	local boss = type(def.specials) == "table" and def.specials.boss == true
	local pieces = {}
	local maxX, maxZ, top = 0, 0, 0
	for i, pc in rig.pieces do
		local pos = pc.p * scale
		if i == 1 then
			pos = Vector3.new(0, pos.Y, 0) -- the root stays on the vertical axis
		end
		local cf = CFrame.new(pos) * (pc.r or CFrame.identity)
		local size = pc.s * scale
		local e = extents(cf, size)
		maxX = math.max(maxX, math.abs(pos.X) + e.X)
		maxZ = math.max(maxZ, math.abs(pos.Z) + e.Z)
		top = math.max(top, pos.Y + e.Y)
		table.insert(pieces, {
			type = pc.t,
			size = size,
			cf = cf,
			color = roleColor(pc.c, color),
			material = if pc.glow then MAT.Neon else (pc.m or MAT.SmoothPlastic),
			alpha = pc.a or 0,
			low = i == 1 or pc.low == true,
			tint = not pc.glow,
		})
	end
	local root = pieces[1]
	local rootY = root.cf.Position.Y
	local rot = root.cf.Rotation
	local size = Vector3.new(maxX * 2, top, maxZ * 2)
	Looks.monster[def.id] = {
		id = def.id,
		family = rig.family,
		pieces = pieces,
		bob = (rig.bob or 0) * scale,
		rotOffset = rot,
		-- Default facing: towards +Z (the exit side, i.e. towards the camera).
		rotDefault = CFrame.lookAt(Vector3.zero, Vector3.new(0, 0, 1)) * rot,
		lift = Vector3.new(0, rootY, 0),
		halfHeight = top - rootY,
		centre = Vector3.new(0, top / 2 - rootY, 0),
		size = size,
		color = color,
		element = def.element,
		boss = boss,
		auraSize = if boss then math.max(size.X, size.Z) + 1.2 else 0,
	}
end

function Looks.monsterLook(id: string?): any?
	return id and Looks.monster[id] or nil
end

return Looks
