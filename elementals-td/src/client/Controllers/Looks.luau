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
--     <= 5 parts (low <= 3, mostly 2), bosses <= 8 (low <= 4; Titan 9 with its shadow), checked
--     at load (BUDGET_* below). Low quality never shows transparency, Glass or Neon.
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

-- Motion profiles (Track 3, alpha): high quality only, expressed as ONE offset of the root's
-- CFrame (MonsterModels.pose) - no per-piece work, O(1) per monster per frame.
--   freq  = rad/s of the gait cycle      hop  = |sin| bounce (studs, one hop per step)
--   flut  = signed sin bob (studs, hover) sway = roll amplitude (rad, side to side per step)
--   nod   = pitch amplitude (rad, twice per cycle, i.e. per step)
--   spread = fixed per-monster ground offset (studs) so groups read as a cluster, not a stack
-- Values are in studs at scale 1 (scaled with the rig like `bob`).
local function motion(freq: number, hop: number, flut: number, sway: number, nod: number, spread: number?): any
	return { freq = freq, hop = hop, flut = flut, sway = sway, nod = nod, spread = spread or 0 }
end

local SHADOW = Color3.fromRGB(38, 36, 48)
local GUARD_GOLD = Color3.fromRGB(255, 205, 60)
local TITAN_EMBER = Color3.fromRGB(255, 140, 55)

-- Rig-level keys: family (2D icon), pieces, bob (renderer idle bob, floating types), motion
-- (above), lean (rad, the whole rig tilts forward around the root centre - baked into the
-- rig, costs nothing), vis (visual size multiplier on top of Monsters.json model.scale; data
-- stays untouched), aura (boss ring colour).
-- Piece keys: t, s, p, r, c, m, a, low, glow (see above); fx = not tinted by status effects
-- (halos, shadow); nb = not counted in the bounding box (halo, ground shadow: keeps the boss
-- ring, bars and bubbles sized to the body); shadow = ground shadow disc, its diameter is set to
-- the boss ring's + SHADOW_RIM (a dark rim just outside the gold ring).
local RIGS: { [string]: any } = {
	-- Grunt: torso, head, hips. The baseline biped; waddles (bounce + roll per step).
	biped = { family = "block", motion = motion(7, 0.12, 0, 0.07, 0), pieces = {
		{ t = PT.Block, s = V(1.2, 1.3, 0.85), p = V(0, 0.85, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(0.8, 0.8, 0.8), p = V(0, 1.85, -0.05), c = "light", low = true },
		{ t = PT.Block, s = V(1.0, 0.35, 0.7), p = V(0, 0.175, 0), c = "dark" },
	} },
	-- Runner: hovering dart (wedge, low edge forward), two swept fins, a light streak behind.
	-- Leans into the run, fast flutter.
	slim = { family = "wedge", lean = 0.14, motion = motion(15, 0, 0.07, 0.04, 0.03), pieces = {
		{ t = PT.Wedge, s = V(1.0, 1.0, 2.0), p = V(0, 0.8, 0), c = "body", low = true },
		{ t = PT.Block, s = V(0.12, 0.7, 0.9), p = V(0.55, 1.15, 0.55), r = tiltX(-0.35), c = "light" },
		{ t = PT.Block, s = V(0.12, 0.7, 0.9), p = V(-0.55, 1.15, 0.55), r = tiltX(0.35), c = "light" },
		{ t = PT.Block, s = V(0.3, 0.18, 1.2), p = V(0, 0.55, 1.55), c = ICE, glow = true, a = 0.3 },
	} },
	-- Tank: heavy hull on two treads, diamond top plate, front ram. A bit bigger; slow heavy rock.
	bulky = { family = "block", vis = 1.1, motion = motion(2.2, 0, 0, 0.05, 0.025), pieces = {
		{ t = PT.Block, s = V(2.0, 1.3, 2.1), p = V(0, 1.05, 0), c = "body", low = true },
		{ t = PT.Block, s = V(0.55, 0.7, 2.3), p = V(1.15, 0.35, 0), c = "dark" },
		{ t = PT.Block, s = V(0.55, 0.7, 2.3), p = V(-1.15, 0.35, 0), c = "dark" },
		{ t = PT.Block, s = V(1.4, 0.5, 1.4), p = V(0, 1.95, 0.1), r = DIAG, c = "light", low = true },
		{ t = PT.Block, s = V(1.5, 0.5, 0.35), p = V(0, 0.85, -1.2), c = "dark" },
	} },
	-- Swarm: small round bug with a crossbar wing (comes in groups, so only 2 parts). Buzzes, and
	-- each bug keeps its own spot around the group's centre so four read as a cluster.
	tiny = { family = "ball", motion = motion(18, 0, 0.1, 0.1, 0, 0.7), pieces = {
		{ t = PT.Ball, s = V(1, 1, 1), p = V(0, 0.55, 0), c = "body", low = true },
		{ t = PT.Block, s = V(1.4, 0.08, 0.45), p = V(0, 1.0, 0.1), c = "light", a = 0.2 },
	} },
	-- Armored: diamond-plate slab with a turned shell, small head, low skirt. Short heavy steps.
	plated = { family = "block", motion = motion(3.5, 0.04, 0, 0.03, 0), pieces = {
		{ t = PT.Block, s = V(1.9, 1.0, 1.9), p = V(0, 0.8, 0), c = "body", m = MAT.DiamondPlate, low = true },
		{ t = PT.Block, s = V(1.3, 0.5, 1.3), p = V(0, 1.5, 0.1), r = DIAG, c = "dark", m = MAT.DiamondPlate, low = true },
		{ t = PT.Block, s = V(0.7, 0.5, 0.5), p = V(0, 0.85, -1.15), c = "light" },
		{ t = PT.Block, s = V(1.5, 0.3, 1.5), p = V(0, 0.15, 0), c = "dark" },
	} },
	-- Regenerator: blob with budding offshoots and a glowing regen core. Squishy bounce.
	blob = { family = "ball", motion = motion(4, 0.1, 0, 0.04, 0.03), pieces = {
		{ t = PT.Ball, s = V(1.6, 1.6, 1.6), p = V(0, 0.8, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(0.8, 0.8, 0.8), p = V(0.75, 0.45, 0.35), c = "light", low = true },
		{ t = PT.Ball, s = V(0.55, 0.55, 0.55), p = V(-0.6, 0.35, 0.55), c = "light" },
		{ t = PT.Ball, s = V(0.5, 0.5, 0.5), p = V(0, 1.3, -0.45), c = HEAL, glow = true },
	} },
	-- Healer: robed column, hooded head, staff with a glowing orb, and a faint mint heal halo on
	-- the ground (high quality; the orb stays in low quality as plain mint). Glides (no roll, so
	-- the halo stays flat above the board).
	robed = { family = "column", motion = motion(2, 0, 0.05, 0, 0), pieces = {
		{ t = PT.Cylinder, s = V(1.6, 1.2, 1.2), p = V(0, 0.8, 0), r = UPRIGHT, c = "body", low = true },
		{ t = PT.Ball, s = V(0.75, 0.75, 0.75), p = V(0, 1.9, 0), c = "light", low = true },
		{ t = PT.Cylinder, s = V(2.4, 0.16, 0.16), p = V(0.8, 1.2, -0.1), r = UPRIGHT, c = WOOD },
		{ t = PT.Ball, s = V(0.5, 0.5, 0.5), p = V(0.8, 2.5, -0.1), c = HEAL, glow = true, low = true },
		{ t = PT.Cylinder, s = V(0.06, 2.6, 2.6), p = V(0, 0.09, 0), r = UPRIGHT, c = HEAL, a = 0.6, fx = true, nb = true },
	} },
	-- Shield: round body behind a big opaque steel plate with a bright boss stud, short legs.
	shielded = { family = "ball", motion = motion(5, 0.06, 0, 0.05, 0), pieces = {
		{ t = PT.Ball, s = V(1.3, 1.3, 1.3), p = V(0, 0.95, 0.1), c = "body", low = true },
		{ t = PT.Cylinder, s = V(0.25, 1.8, 1.8), p = V(0, 1.0, -0.75), r = FACE_Z, c = STEEL_BLUE, m = MAT.Metal, low = true },
		{ t = PT.Cylinder, s = V(0.2, 0.55, 0.55), p = V(0, 1.0, -0.92), r = FACE_Z, c = ICE, glow = true },
		{ t = PT.Block, s = V(0.9, 0.35, 0.7), p = V(0, 0.175, 0.1), c = "dark" },
	} },
	-- Splitter: flat cell with three nuclei on top and a dark seam round its rim (it splits into
	-- three Swarms). Jelly wobble.
	cell = { family = "puck", motion = motion(3, 0, 0.03, 0.06, 0.04), pieces = {
		{ t = PT.Cylinder, s = V(0.8, 1.9, 1.9), p = V(0, 0.45, 0), r = UPRIGHT, c = "body", low = true },
		{ t = PT.Ball, s = V(0.6, 0.6, 0.6), p = V(0, 0.95, -0.45), c = "dark", low = true },
		{ t = PT.Ball, s = V(0.6, 0.6, 0.6), p = V(0.4, 0.95, 0.25), c = "dark" },
		{ t = PT.Ball, s = V(0.6, 0.6, 0.6), p = V(-0.4, 0.95, 0.25), c = "dark" },
		{ t = PT.Cylinder, s = V(0.14, 2.02, 2.02), p = V(0, 0.55, 0), r = UPRIGHT, c = "deep" },
	} },
	-- Fire elemental: diamond flame body (Fire tower family), glowing tip, ember base, side
	-- flames. Flickers.
	flame = { family = "diamond", motion = motion(9, 0, 0.05, 0.06, 0), pieces = {
		{ t = PT.Block, s = V(1.1, 1.5, 1.1), p = V(0, 1.15, 0), r = DIAG, c = "body", low = true },
		{ t = PT.Block, s = V(0.6, 0.9, 0.6), p = V(0, 2.3, 0), r = DIAG, c = LAVA_HOT, glow = true, low = true },
		{ t = PT.Block, s = V(0.7, 0.5, 0.7), p = V(0, 0.3, 0), r = DIAG, c = "dark" },
		{ t = PT.Block, s = V(0.3, 0.7, 0.3), p = V(0.7, 1.5, 0), r = tiltX(-0.4), c = "light" },
		{ t = PT.Block, s = V(0.3, 0.7, 0.3), p = V(-0.7, 1.5, 0), r = tiltX(0.4), c = "light" },
	} },
	-- Water elemental: glassy drop (ball + spire point) with a glowing core over a ripple. Sloshes.
	wave = { family = "ball", motion = motion(3, 0, 0.04, 0.05, 0.03), pieces = {
		{ t = PT.Ball, s = V(1.5, 1.5, 1.5), p = V(0, 0.95, 0), c = "body", m = MAT.Glass, a = 0.25, low = true },
		{ t = PT.Block, s = V(0.5, 0.9, 0.5), p = V(0, 1.8, 0), r = DIAG, c = "light", low = true },
		{ t = PT.Cylinder, s = V(0.12, 2.0, 2.0), p = V(0, 0.06, 0), r = UPRIGHT, c = "light", a = 0.4 },
		{ t = PT.Ball, s = V(0.55, 0.55, 0.55), p = V(0, 1.0, 0), c = ICE, glow = true },
	} },
	-- Earth elemental: slate golem - torso, green crystal head (Earth tower crystal), two arms,
	-- legs. Stomps.
	golem = { family = "block", motion = motion(3, 0.08, 0, 0.05, 0), pieces = {
		{ t = PT.Block, s = V(1.5, 1.3, 1.1), p = V(0, 1.35, 0), c = "body", m = MAT.Slate, low = true },
		{ t = PT.Block, s = V(0.6, 0.8, 0.6), p = V(0, 2.35, -0.05), r = DIAG, c = CRYSTAL, low = true },
		{ t = PT.Block, s = V(0.5, 1.3, 0.6), p = V(1.05, 1.15, 0), c = "dark", m = MAT.Slate },
		{ t = PT.Block, s = V(0.5, 1.3, 0.6), p = V(-1.05, 1.15, 0), c = "dark", m = MAT.Slate },
		{ t = PT.Block, s = V(1.2, 0.7, 0.8), p = V(0, 0.35, 0), c = "dark", m = MAT.Slate },
	} },
	-- Air elemental: floating wisp - core, horizontal halo ring, trailing tail. Bobs (renderer)
	-- and drifts side to side.
	wisp = { family = "disc", bob = 0.22, motion = motion(3, 0, 0, 0.07, 0.03), pieces = {
		{ t = PT.Ball, s = V(1.0, 1.0, 1.0), p = V(0, 1.35, 0), c = "body", low = true },
		{ t = PT.Cylinder, s = V(0.1, 1.9, 1.9), p = V(0, 1.35, 0), r = UPRIGHT, c = STEEL_BLUE, a = 0.3, low = true },
		{ t = PT.Wedge, s = V(0.45, 0.35, 1.2), p = V(0, 1.15, 0.85), r = BACKWARD, c = "light" },
	} },
	-- Berserker: hunched torso, head, two red horns, legs. Leans forward and charges.
	horned = { family = "spike", lean = 0.16, motion = motion(8, 0.1, 0, 0.04, 0.06), pieces = {
		{ t = PT.Block, s = V(1.4, 1.2, 1.0), p = V(0, 1.0, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(0.8, 0.8, 0.8), p = V(0, 1.85, -0.15), c = "light" },
		{ t = PT.Block, s = V(0.2, 0.8, 0.2), p = V(0.45, 2.3, -0.15), r = tiltX(-0.5), c = HORN_RED, low = true },
		{ t = PT.Block, s = V(0.2, 0.8, 0.2), p = V(-0.45, 2.3, -0.15), r = tiltX(0.5), c = HORN_RED, low = true },
		{ t = PT.Block, s = V(0.9, 0.5, 0.6), p = V(0, 0.25, 0), c = "dark" },
	} },
	-- Crystal beast: four-legged slab with glass crystals on its back. Beasts read bigger (vis).
	crystal = { family = "diamond", vis = 1.12, motion = motion(4, 0.05, 0, 0.035, 0.02), pieces = {
		{ t = PT.Block, s = V(1.4, 0.9, 1.9), p = V(0, 0.95, 0), c = "body", low = true },
		{ t = PT.Block, s = V(1.2, 0.5, 1.5), p = V(0, 0.25, 0), c = "dark" },
		{ t = PT.Block, s = V(0.8, 0.7, 0.8), p = V(0, 1.15, -1.15), c = "light" },
		{ t = PT.Block, s = V(0.5, 1.3, 0.5), p = V(0, 1.95, 0.1), r = DIAG * tiltX(0.15), c = CRYSTAL, m = MAT.Glass, a = 0.1, low = true },
		{ t = PT.Block, s = V(0.4, 0.9, 0.4), p = V(0.35, 1.7, 0.6), r = DIAG * tiltX(-0.3), c = CRYSTAL, m = MAT.Glass, a = 0.1 },
	} },
	-- Frost beast: icy round body, head, two ice spikes on the back.
	frost = { family = "ball", vis = 1.12, motion = motion(4, 0.07, 0, 0.03, 0.02), pieces = {
		{ t = PT.Ball, s = V(1.6, 1.6, 1.6), p = V(0, 1.0, 0), c = "body", m = MAT.Ice, low = true },
		{ t = PT.Ball, s = V(0.9, 0.9, 0.9), p = V(0, 1.25, -0.85), c = "light", m = MAT.Ice, low = true },
		{ t = PT.Block, s = V(0.35, 0.9, 0.35), p = V(0.35, 1.85, 0.3), r = DIAG * tiltX(-0.3), c = ICE, m = MAT.Ice },
		{ t = PT.Block, s = V(0.35, 0.9, 0.35), p = V(-0.35, 1.85, 0.3), r = DIAG * tiltX(0.3), c = ICE, m = MAT.Ice },
	} },
	-- Magma beast: basalt body with a glowing lava seam and vent, head, legs.
	magma = { family = "block", vis = 1.12, motion = motion(2.6, 0.05, 0, 0.04, 0.02), pieces = {
		{ t = PT.Block, s = V(1.6, 1.1, 1.9), p = V(0, 1.0, 0), c = "deep", m = MAT.Basalt, low = true },
		{ t = PT.Block, s = V(1.65, 0.18, 1.95), p = V(0, 1.1, 0), c = LAVA, glow = true },
		{ t = PT.Block, s = V(0.8, 0.5, 0.8), p = V(0, 1.7, 0.2), r = DIAG, c = LAVA_HOT, glow = true, low = true },
		{ t = PT.Block, s = V(0.85, 0.7, 0.75), p = V(0, 1.0, -1.25), c = "deep", m = MAT.Basalt },
		{ t = PT.Block, s = V(1.3, 0.45, 1.5), p = V(0, 0.225, 0), c = "deep", m = MAT.Basalt },
	} },
	-- Storm beast: floating thundercloud (three puffs) with a lightning bolt below. Bobs
	-- (renderer) and rolls slowly.
	storm = { family = "disc", bob = 0.18, vis = 1.12, motion = motion(2, 0, 0, 0.05, 0.02), pieces = {
		{ t = PT.Ball, s = V(1.4, 1.4, 1.4), p = V(0, 1.6, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(1.0, 1.0, 1.0), p = V(0.85, 1.45, 0.1), c = "light" },
		{ t = PT.Ball, s = V(1.0, 1.0, 1.0), p = V(-0.85, 1.45, 0.1), c = "light" },
		{ t = PT.Block, s = V(0.18, 1.0, 0.18), p = V(0.1, 0.65, -0.1), r = tiltX(0.35), c = SPARK, glow = true, low = true },
	} },
	-- Guardian (boss): marble knight - legs, torso, head, gold pauldrons, gold shield, Neon crest,
	-- and a dark ground shadow just wider than its gold ring (high quality). Slow heavy stomp:
	-- vertical only, no roll/pitch, so the welded shadow never tips into the board or over the
	-- renderer's ring (shadow 0.005-0.035 above the board, ring 0.04-0.16; stomp <= 0.11).
	guardian = { family = "block", vis = 1.1, aura = GUARD_GOLD, motion = motion(2.2, 0.06, 0, 0, 0), pieces = {
		{ t = PT.Block, s = V(1.6, 1.4, 1.1), p = V(0, 1.5, 0), c = "body", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(1.3, 0.8, 0.9), p = V(0, 0.4, 0), c = "dark", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.75, 0.7, 0.75), p = V(0, 2.55, 0), c = "light", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.65, 0.45, 1.0), p = V(1.0, 2.1, 0), c = GOLD },
		{ t = PT.Block, s = V(0.65, 0.45, 1.0), p = V(-1.0, 2.1, 0), c = GOLD },
		{ t = PT.Cylinder, s = V(0.25, 1.4, 1.4), p = V(0, 1.45, -0.7), r = FACE_Z, c = GOLD },
		{ t = PT.Block, s = V(0.3, 0.55, 0.3), p = V(0, 3.15, 0), r = DIAG, c = GOLD, glow = true, low = true },
		{ t = PT.Cylinder, s = V(0.018, 3.7, 3.7), p = V(0, 0.012, 0), r = UPRIGHT, c = SHADOW, a = 0.5, fx = true, nb = true, shadow = true },
	} },
	-- Titan (boss): tall marble giant - torso, two legs, head, two arms, gold crown, glowing visor,
	-- ground shadow (high quality). Ember ring; the slowest, heaviest stomp (as the Guardian).
	titan = { family = "block", vis = 1.12, aura = TITAN_EMBER, motion = motion(1.6, 0.06, 0, 0, 0), pieces = {
		{ t = PT.Block, s = V(1.9, 1.6, 1.2), p = V(0, 2.05, 0), c = "body", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.65, 1.3, 0.75), p = V(0.5, 0.65, 0), c = "dark", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.65, 1.3, 0.75), p = V(-0.5, 0.65, 0), c = "dark", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.85, 0.8, 0.8), p = V(0, 3.25, 0), c = "light", m = MAT.Marble, low = true },
		{ t = PT.Block, s = V(0.6, 1.7, 0.7), p = V(1.25, 1.8, 0), c = "dark", m = MAT.Marble },
		{ t = PT.Block, s = V(0.6, 1.7, 0.7), p = V(-1.25, 1.8, 0), c = "dark", m = MAT.Marble },
		{ t = PT.Block, s = V(1.0, 0.25, 1.0), p = V(0, 3.75, 0), r = DIAG, c = GOLD, glow = true },
		{ t = PT.Block, s = V(0.6, 0.15, 0.1), p = V(0, 3.3, -0.42), c = EYE_RED, glow = true },
		{ t = PT.Cylinder, s = V(0.018, 4.1, 4.1), p = V(0, 0.012, 0), r = UPRIGHT, c = SHADOW, a = 0.5, fx = true, nb = true, shadow = true },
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

-- Part budgets (VISUAL_IDENTITY.md, Track 3 alpha): high / low quality. Checked once at load
-- (a warn in the output names any rig over budget; nothing is clamped).
--   normal <= 5 / 3, swarm (comes in groups) <= 2 / 1, bosses <= 8 / 4 - the Titan's 9th high
--   piece is its ground shadow (one Titan per board, every 10th wave).
local BUDGET_NORMAL = { 5, 3 }
local BUDGET_SWARM = { 2, 1 }
local BUDGET_BOSS = { 8, 4 }
local BUDGET_BOSS_SHADOW = { 9, 4 }
local SHADOW_RIM = 0.7 -- studs the boss shadow reaches beyond the boss ring (diameter)

-- Looks.monster[id] = {
--   id, family, element, boss, color, bob (studs, 0 = none),
--   pieces = { { type, size, cf (ground frame), color, material, alpha, low, tint } } (piece 1 = root),
--   rotOffset (root rotation), rotDefault (facing +Z), lift (root centre above the ground),
--   halfHeight (root centre -> top of the silhouette), size (bounding box: width, height, depth),
--   centre (root centre -> middle of the silhouette), auraSize, auraColor (boss ring colour),
--   motion? = { freq, hop, flut, sway, nod, spread (studs, scaled), rollAxis, pitchAxis (unit
--   axes in the ROOT's local space, so MonsterModels.pose can rotate `rec.rot` directly) } }
Looks.monster = {} :: { [string]: any }
for _, def in Config.Monsters.monsters do
	local model = def.model or {}
	local rig = RIGS[model.shape or ""] or DEFAULT_RIG
	local scale = (model.scale or 1) * (rig.vis or 1)
	local cc = model.color or { 200, 190, 170 }
	local color = Color3.fromRGB(cc[1], cc[2], cc[3])
	local boss = type(def.specials) == "table" and def.specials.boss == true
	local pieces = {}
	local maxX, maxZ, top = 0, 0, 0
	-- Forward lean (baked): every piece turns around the root centre, top towards -Z.
	local leanCF = CFrame.identity
	if rig.lean then
		local pivot = Vector3.new(0, rig.pieces[1].p.Y * scale, 0)
		leanCF = CFrame.new(pivot) * CFrame.Angles(-rig.lean, 0, 0) * CFrame.new(-pivot)
	end
	local shadowPiece: any = nil
	local nHigh, nLow = 0, 0
	for i, pc in rig.pieces do
		local pos = pc.p * scale
		if i == 1 then
			pos = Vector3.new(0, pos.Y, 0) -- the root stays on the vertical axis
		end
		local cf = CFrame.new(pos) * (pc.r or CFrame.identity)
		if rig.lean and not pc.nb then
			cf = leanCF * cf
		end
		local size = pc.s * scale
		if not pc.nb then
			local e = extents(cf, size)
			maxX = math.max(maxX, math.abs(cf.Position.X) + e.X)
			maxZ = math.max(maxZ, math.abs(cf.Position.Z) + e.Z)
			top = math.max(top, cf.Position.Y + e.Y)
		end
		local piece = {
			type = pc.t,
			size = size,
			cf = cf,
			color = roleColor(pc.c, color),
			material = if pc.glow then MAT.Neon else (pc.m or MAT.SmoothPlastic),
			alpha = pc.a or 0,
			low = i == 1 or pc.low == true,
			tint = not (pc.glow or pc.fx),
		}
		if pc.shadow then
			shadowPiece = piece
		end
		nHigh += 1
		if piece.low then
			nLow += 1
		end
		table.insert(pieces, piece)
	end
	local root = pieces[1]
	local rootY = root.cf.Position.Y
	local rot = root.cf.Rotation
	local size = Vector3.new(maxX * 2, top, maxZ * 2)
	local auraSize = if boss then math.max(size.X, size.Z) + 1.2 else 0
	if shadowPiece then
		local d = auraSize + SHADOW_RIM
		shadowPiece.size = Vector3.new(shadowPiece.size.X, d, d) -- upright cylinder: X = thickness
	end
	local budget = if boss then (if shadowPiece then BUDGET_BOSS_SHADOW else BUDGET_BOSS)
		elseif model.shape == "tiny" then BUDGET_SWARM
		else BUDGET_NORMAL
	if nHigh > budget[1] or nLow > budget[2] then
		warn(`[Looks] {def.id}: {nHigh} parts ({nLow} low) over budget {budget[1]}/{budget[2]}`)
	end
	local mo: any = nil
	if rig.motion then
		local m = rig.motion
		mo = {
			freq = m.freq,
			hop = m.hop * scale,
			flut = m.flut * scale,
			sway = m.sway,
			nod = m.nod,
			spread = m.spread * scale,
			-- Yaw-frame axes (roll about forward Z, pitch about right X) seen from the root:
			-- rec.rot = yaw * rotOffset, so yaw * R * rotOffset = rec.rot * R' with R' about
			-- rotOffset^-1 * axis.
			rollAxis = rot:VectorToObjectSpace(Vector3.zAxis),
			pitchAxis = rot:VectorToObjectSpace(Vector3.xAxis),
		}
	end
	Looks.monster[def.id] = {
		id = def.id,
		family = rig.family,
		pieces = pieces,
		bob = (rig.bob or 0) * scale,
		motion = mo,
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
		auraSize = auraSize,
		auraColor = rig.aura or Looks.BOSS_AURA_COLOR,
	}
end

function Looks.monsterLook(id: string?): any?
	return id and Looks.monster[id] or nil
end

return Looks
