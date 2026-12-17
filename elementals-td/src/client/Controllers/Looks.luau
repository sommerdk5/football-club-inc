-- Client visual vocabulary (no Instances): how every element tower and monster type looks.
-- Monster rigs (multi-part, built in code) are data here; MonsterModels turns them into pooled
-- Instances and TowerModels holds the tower geometry.
-- One place so the 3D renderer, the cheap board proxies, attack cues and the 2D icons in the
-- shop / next-wave panels all agree. See docs/VISUAL_IDENTITY.md.
--
-- Rule: an element is recognisable by colour AND shape AND symbol. Elemental monsters reuse the
-- silhouette family of their element's tower (Fire = diamond/spire, Water = ball/dome,
-- Earth = block, Air = upright disc/ring); neutral monsters wear the "berry" colours (violet,
-- pink, magenta, lilac - never an element colour) with their own shapes.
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
--     <= 6 parts (low <= 3, mostly 2), swarm <= 3 (low 1), bosses <= 10 including the ground
--     shadow (low <= 4), checked at load (BUDGET_* below). Eyes count as parts. Low quality never
--     shows transparency, Glass or Neon.
--   * c = colour role: "body" (the rig's `col`, else model.color from Monsters.json), "dark",
--     "light", "deep" (strongly darkened), or a Color3. Roles are saturated HSV shades of the
--     body colour, never lerped towards white or grey (D-GFX-V1). glow = true: Neon accent
--     (plain in low quality), not tinted by status effects. a = transparency (high quality only).
--   * eye = true: an eye (INK button eye, or white eye + INK pupil), never tinted by status
--     effects so faces stay readable; high quality only.
-- family = 2D icon shape (Ui.monsterIcon), unchanged from the one-part era.
--
-- Colour families (D-GFX-V1, docs/alpha/18_graphics_monsters.md): Fire orange, Water blue, Air
-- white + cyan (as the towers), Earth dark emerald + chocolate (the plain Earth green 118,168,72
-- vanished on the meadow-green board; every Earth rig shows chocolate, also in low quality where
-- it can), Neutral = the "berry" family (violet, magenta, pink, raspberry, lilac, royal purple,
-- gold on the Guardian) - bright, never beige, never an element colour. Water types differ by
-- value: light-blue drop, mid-blue Regenerator (mint buds) and Healer (white hood), deep-blue
-- Frost beast (white spikes).
local GOLD = Color3.fromRGB(255, 205, 60)
local INK = Color3.fromRGB(40, 36, 72) -- eyes and pupils (navy ink, as the board frame)
local EYE_WHITE = Color3.fromRGB(255, 255, 255)
local CYAN = Color3.fromRGB(60, 200, 255) -- Air accent (the Air tower's core)
local CHOC = Color3.fromRGB(150, 95, 55) -- Earth accent (the Earth tower's stone block)
local CRYSTAL = Color3.fromRGB(120, 235, 90) -- Earth crystal (the Earth tower's crystal)
local HORN = Color3.fromRGB(255, 215, 70)
local HEAL = Color3.fromRGB(110, 255, 170)
local ICE = Color3.fromRGB(235, 250, 255) -- white ice (Frost spikes)
local HOOD = Color3.fromRGB(235, 245, 255) -- Healer hood
local RIPPLE = Color3.fromRGB(235, 248, 255) -- Water elemental ripple
local LAVA_HOT = Color3.fromRGB(255, 185, 70)
local MAGMA = Color3.fromRGB(225, 65, 40) -- magma crust (Fire family, red side of orange)
local FLAME = Color3.fromRGB(255, 205, 50)
local SPARK = Color3.fromRGB(255, 235, 90)
-- Per-rig body colours (override Monsters.json model.color for the 3D rig only).
local EARTH = Color3.fromRGB(30, 140, 75) -- dark emerald (separates from the meadow by value)
local DROP = Color3.fromRGB(95, 185, 255) -- Water elemental (light blue)
local DEEP_BLUE = Color3.fromRGB(30, 95, 210) -- Frost beast
local VIOLET = Color3.fromRGB(155, 95, 255) -- Grunt
local PINK = Color3.fromRGB(255, 90, 180) -- Swarm (and the Splitter's nuclei: it splits into Swarms)
local SHIELD_VIOLET = Color3.fromRGB(175, 90, 255) -- Shield
local MAGENTA = Color3.fromRGB(225, 70, 200) -- Splitter
local RASPBERRY = Color3.fromRGB(240, 60, 125) -- Berserker
local LILAC = Color3.fromRGB(170, 130, 255) -- Guardian
local ROYAL = Color3.fromRGB(125, 75, 220) -- Titan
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

-- Rig-level keys: family (2D icon), pieces, col (body colour override), bob (renderer idle bob,
-- floating types), motion (above), lean (rad, the whole rig tilts forward around the root
-- centre - baked into the rig, costs nothing), vis (visual size multiplier on top of
-- Monsters.json model.scale; data stays untouched), aura (boss ring colour).
-- Piece keys: t, s, p, r, c, m, a, low, glow, eye (see above); fx = not tinted by status effects
-- (halos, shadow); nb = not counted in the bounding box (ground shadow: keeps the boss ring,
-- bars and bubbles sized to the body); shadow = ground shadow disc, its diameter is set to the
-- boss ring's + SHADOW_RIM (a dark rim just outside the gold ring).
-- D-GFX-V1 monster pass: fewer, bigger pieces; every rig got a face (eyes on the -Z front, which
-- faces the camera while monsters walk south); footprint and height stay within +15 % per type.
local RIGS: { [string]: any } = {
	-- Grunt: violet chibi - torso, big round head with googly eyes (white + ink pupil). Waddles.
	biped = { family = "block", col = VIOLET, motion = motion(7, 0.12, 0, 0.07, 0), pieces = {
		{ t = PT.Block, s = V(1.25, 1.15, 0.95), p = V(0, 0.575, 0), c = "dark", low = true },
		{ t = PT.Ball, s = V(1.2, 1.2, 1.2), p = V(0, 1.72, 0.08), c = "body", low = true },
		{ t = PT.Ball, s = V(0.46, 0.46, 0.46), p = V(0.24, 1.8, -0.36), c = EYE_WHITE, eye = true },
		{ t = PT.Ball, s = V(0.46, 0.46, 0.46), p = V(-0.24, 1.8, -0.36), c = EYE_WHITE, eye = true },
		{ t = PT.Ball, s = V(0.24, 0.24, 0.24), p = V(0.22, 1.79, -0.53), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.24, 0.24, 0.24), p = V(-0.22, 1.79, -0.53), c = INK, eye = true },
	} },
	-- Runner (Air): hovering white dart (wedge, low edge forward) with two solid swept cyan fins,
	-- a cyan Neon tail and big ink eyes near the front tip. Leans into the run, fast flutter.
	slim = { family = "wedge", lean = 0.14, motion = motion(15, 0, 0.07, 0.04, 0.03), pieces = {
		{ t = PT.Wedge, s = V(1.1, 1.0, 2.0), p = V(0, 0.8, 0), c = "body", low = true },
		{ t = PT.Wedge, s = V(0.3, 1.0, 1.3), p = V(0.64, 1.05, 0.4), r = tiltX(-0.4), c = CYAN },
		{ t = PT.Wedge, s = V(0.3, 1.0, 1.3), p = V(-0.64, 1.05, 0.4), r = tiltX(0.4), c = CYAN },
		{ t = PT.Block, s = V(0.45, 0.35, 1.1), p = V(0, 0.65, 1.45), c = CYAN, glow = true, low = true },
		{ t = PT.Ball, s = V(0.45, 0.45, 0.45), p = V(0.26, 0.78, -0.3), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.45, 0.45, 0.45), p = V(-0.26, 0.78, -0.3), c = INK, eye = true },
	} },
	-- Tank (Earth): emerald hull on a chocolate chassis slab between two round chocolate treads,
	-- ink eyes on the hull front. Low quality: hull + chassis (green over brown). A bit bigger;
	-- slow heavy rock.
	bulky = { family = "block", col = EARTH, vis = 1.1, motion = motion(2.2, 0, 0, 0.05, 0.025), pieces = {
		{ t = PT.Block, s = V(2.0, 1.3, 2.0), p = V(0, 1.2, 0), c = "body", low = true },
		{ t = PT.Block, s = V(2.6, 0.6, 2.0), p = V(0, 0.35, 0), c = CHOC, low = true },
		{ t = PT.Cylinder, s = V(2.3, 0.85, 0.85), p = V(1.1, 0.43, 0), r = FACE_Z, c = CHOC },
		{ t = PT.Cylinder, s = V(2.3, 0.85, 0.85), p = V(-1.1, 0.43, 0), r = FACE_Z, c = CHOC },
		{ t = PT.Ball, s = V(0.42, 0.42, 0.42), p = V(0.45, 1.35, -0.98), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.42, 0.42, 0.42), p = V(-0.45, 1.35, -0.98), c = INK, eye = true },
	} },
	-- Swarm: small hot-pink bug with one big ink eye and a thin crossbar wing (comes in groups, so
	-- only 3 parts; vis 1.15). Buzzes, and each bug keeps its own spot around the group's centre
	-- so four read as a cluster.
	tiny = { family = "ball", col = PINK, vis = 1.15, motion = motion(18, 0, 0.1, 0.1, 0, 0.7), pieces = {
		{ t = PT.Ball, s = V(1, 1, 1), p = V(0, 0.55, 0), c = "body", low = true },
		{ t = PT.Block, s = V(1.35, 0.08, 0.5), p = V(0, 1.0, 0.15), c = EYE_WHITE, a = 0.15 },
		{ t = PT.Ball, s = V(0.5, 0.5, 0.5), p = V(0, 0.63, -0.38), c = INK, eye = true },
	} },
	-- Armored (Earth): emerald slab under a turned dark-emerald Metal shell, round head with ink
	-- eyes, a chocolate skirt sticking out under the slab. Low quality: slab + skirt (green on a
	-- brown rim). Short heavy steps.
	plated = { family = "block", col = EARTH, motion = motion(3.5, 0.04, 0, 0.03, 0), pieces = {
		{ t = PT.Block, s = V(1.8, 0.9, 1.8), p = V(0, 0.75, 0), c = "body", low = true },
		{ t = PT.Block, s = V(1.5, 0.55, 1.5), p = V(0, 1.4, 0.05), r = DIAG, c = "dark", m = MAT.Metal },
		{ t = PT.Ball, s = V(0.95, 0.95, 0.95), p = V(0, 0.95, -0.95), c = "light" },
		{ t = PT.Block, s = V(2.1, 0.3, 2.1), p = V(0, 0.15, 0), c = CHOC, low = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.21, 1.05, -1.3), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.21, 1.05, -1.3), c = INK, eye = true },
	} },
	-- Regenerator (Water): blue blob with two mint budding offshoots (the Regenerator owns mint),
	-- a glowing mint regen core on top and one big googly eye. Squishy bounce.
	blob = { family = "ball", motion = motion(4, 0.1, 0, 0.04, 0.03), pieces = {
		{ t = PT.Ball, s = V(1.6, 1.6, 1.6), p = V(0, 0.8, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(0.8, 0.8, 0.8), p = V(0.75, 0.45, 0.35), c = HEAL, low = true },
		{ t = PT.Ball, s = V(0.55, 0.55, 0.55), p = V(-0.65, 0.32, 0.5), c = HEAL },
		{ t = PT.Ball, s = V(0.65, 0.65, 0.65), p = V(0, 1.48, 0.25), c = HEAL, glow = true },
		{ t = PT.Ball, s = V(0.62, 0.62, 0.62), p = V(0, 0.95, -0.58), c = EYE_WHITE, eye = true },
		{ t = PT.Ball, s = V(0.32, 0.32, 0.32), p = V(0, 0.95, -0.78), c = INK, eye = true },
	} },
	-- Healer (Water): blue robed column, white hood with ink eyes, gold staff with a big glowing
	-- mint orb (plain mint in low quality). Glides (no roll).
	robed = { family = "column", motion = motion(2, 0, 0.05, 0, 0), pieces = {
		{ t = PT.Cylinder, s = V(1.6, 1.25, 1.25), p = V(0, 0.8, 0), r = UPRIGHT, c = "body", low = true },
		{ t = PT.Ball, s = V(0.95, 0.95, 0.95), p = V(0, 1.95, 0), c = HOOD, low = true },
		{ t = PT.Cylinder, s = V(2.4, 0.22, 0.22), p = V(0.75, 1.2, -0.1), r = UPRIGHT, c = GOLD },
		{ t = PT.Ball, s = V(0.8, 0.8, 0.8), p = V(0.75, 2.6, -0.1), c = HEAL, glow = true, low = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.19, 2.0, -0.36), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.19, 2.0, -0.36), c = INK, eye = true },
	} },
	-- Shield: violet ball peeking over a big gold front shield with a violet boss stud, ink eyes
	-- above the rim, short legs.
	shielded = { family = "ball", col = SHIELD_VIOLET, motion = motion(5, 0.06, 0, 0.05, 0), pieces = {
		{ t = PT.Ball, s = V(1.4, 1.4, 1.4), p = V(0, 1.0, 0), c = "body", low = true },
		{ t = PT.Cylinder, s = V(0.3, 1.45, 1.45), p = V(0, 0.8, -0.8), r = FACE_Z, c = GOLD, low = true },
		{ t = PT.Cylinder, s = V(0.2, 0.6, 0.6), p = V(0, 0.8, -0.97), r = FACE_Z, c = "body" },
		{ t = PT.Block, s = V(0.9, 0.35, 0.7), p = V(0, 0.175, 0), c = "dark" },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.23, 1.5, -0.36), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.23, 1.5, -0.36), c = INK, eye = true },
	} },
	-- Splitter: flat magenta cell with three pink nuclei on top (Swarm pink: it splits into three
	-- Swarms) and ink eyes on its front rim. Jelly wobble.
	cell = { family = "puck", col = MAGENTA, motion = motion(3, 0, 0.03, 0.06, 0.04), pieces = {
		{ t = PT.Cylinder, s = V(0.8, 1.9, 1.9), p = V(0, 0.45, 0), r = UPRIGHT, c = "body", low = true },
		{ t = PT.Ball, s = V(0.62, 0.62, 0.62), p = V(0, 0.97, -0.42), c = PINK, low = true },
		{ t = PT.Ball, s = V(0.62, 0.62, 0.62), p = V(0.42, 0.97, 0.28), c = PINK },
		{ t = PT.Ball, s = V(0.62, 0.62, 0.62), p = V(-0.42, 0.97, 0.28), c = PINK },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.32, 0.55, -0.83), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.32, 0.55, -0.83), c = INK, eye = true },
	} },
	-- Fire elemental: floating orange diamond flame (Fire tower family) with a glowing tip, two
	-- yellow side flames and ink eyes on its front edge. Flickers.
	flame = { family = "diamond", motion = motion(9, 0, 0.05, 0.06, 0), pieces = {
		{ t = PT.Block, s = V(1.2, 1.5, 1.2), p = V(0, 1.15, 0), r = DIAG, c = "body", low = true },
		{ t = PT.Block, s = V(0.7, 0.95, 0.7), p = V(0, 2.3, 0), r = DIAG, c = LAVA_HOT, glow = true, low = true },
		{ t = PT.Block, s = V(0.4, 0.8, 0.4), p = V(0.75, 1.55, 0), r = tiltX(-0.4), c = FLAME },
		{ t = PT.Block, s = V(0.4, 0.8, 0.4), p = V(-0.75, 1.55, 0), r = tiltX(0.4), c = FLAME },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.22, 1.3, -0.55), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.22, 1.3, -0.55), c = INK, eye = true },
	} },
	-- Water elemental: light-blue drop, taller than wide (ball + a tall point in the body colour),
	-- ink eyes, an opaque white ripple. Sloshes.
	wave = { family = "ball", col = DROP, motion = motion(3, 0, 0.04, 0.05, 0.03), pieces = {
		{ t = PT.Ball, s = V(1.5, 1.5, 1.5), p = V(0, 0.95, 0), c = "body", low = true },
		{ t = PT.Block, s = V(0.75, 1.2, 0.75), p = V(0, 1.95, 0), r = DIAG, c = "body", low = true },
		{ t = PT.Cylinder, s = V(0.12, 2.0, 2.0), p = V(0, 0.06, 0), r = UPRIGHT, c = RIPPLE },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.22, 1.0, -0.66), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.22, 1.0, -0.66), c = INK, eye = true },
	} },
	-- Earth elemental: emerald block golem with a green crystal head (Earth tower crystal),
	-- chocolate stone arms down to the ground and ink eyes. Stomps.
	golem = { family = "block", col = EARTH, motion = motion(3, 0.08, 0, 0.05, 0), pieces = {
		{ t = PT.Block, s = V(1.5, 1.9, 1.1), p = V(0, 1.05, 0), c = "body", low = true },
		{ t = PT.Block, s = V(0.7, 0.85, 0.7), p = V(0, 2.4, 0), r = DIAG, c = CRYSTAL, low = true },
		{ t = PT.Block, s = V(0.6, 1.6, 0.7), p = V(1.05, 0.85, 0), c = CHOC },
		{ t = PT.Block, s = V(0.6, 1.6, 0.7), p = V(-1.05, 0.85, 0), c = CHOC },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.3, 1.6, -0.53), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.3, 1.6, -0.53), c = INK, eye = true },
	} },
	-- Air elemental: floating white wisp - core with ink eyes, opaque cyan halo ring, cyan
	-- trailing tail. Bobs (renderer) and drifts side to side.
	wisp = { family = "disc", bob = 0.22, motion = motion(3, 0, 0, 0.07, 0.03), pieces = {
		{ t = PT.Ball, s = V(1.1, 1.1, 1.1), p = V(0, 1.35, 0), c = "body", low = true },
		{ t = PT.Cylinder, s = V(0.15, 2.1, 2.1), p = V(0, 1.3, 0), r = UPRIGHT, c = CYAN, low = true },
		{ t = PT.Wedge, s = V(0.5, 0.4, 1.2), p = V(0, 1.15, 0.9), r = BACKWARD, c = CYAN },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.21, 1.5, -0.4), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.21, 1.5, -0.4), c = INK, eye = true },
	} },
	-- Berserker: raspberry torso, round head with ink eyes and two golden horns. Leans forward
	-- and charges.
	horned = { family = "spike", col = RASPBERRY, lean = 0.16, motion = motion(8, 0.1, 0, 0.04, 0.06), pieces = {
		{ t = PT.Block, s = V(1.3, 1.25, 1.0), p = V(0, 0.7, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(1.0, 1.0, 1.0), p = V(0, 1.7, -0.1), c = "light" },
		{ t = PT.Block, s = V(0.3, 0.8, 0.3), p = V(0.42, 2.25, -0.1), r = tiltX(-0.45), c = HORN, low = true },
		{ t = PT.Block, s = V(0.3, 0.8, 0.3), p = V(-0.42, 2.25, -0.1), r = tiltX(0.45), c = HORN, low = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.21, 1.78, -0.43), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.21, 1.78, -0.43), c = INK, eye = true },
	} },
	-- Crystal beast (Earth): low emerald slab with two big opaque green crystals on its back, a
	-- light head with ink eyes. Beasts read bigger (vis).
	crystal = { family = "diamond", col = EARTH, vis = 1.12, motion = motion(4, 0.05, 0, 0.035, 0.02), pieces = {
		{ t = PT.Block, s = V(1.5, 1.05, 1.9), p = V(0, 0.6, 0), c = "body", low = true },
		{ t = PT.Block, s = V(0.85, 0.75, 0.8), p = V(0, 0.95, -1.15), c = "light" },
		{ t = PT.Block, s = V(0.69, 1.6, 0.69), p = V(0, 1.82, 0.1), r = DIAG * tiltX(0.15), c = CRYSTAL, low = true },
		{ t = PT.Block, s = V(0.52, 1.1, 0.52), p = V(0.42, 1.55, 0.6), r = DIAG * tiltX(-0.3), c = CRYSTAL },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.2, 1.05, -1.55), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.2, 1.05, -1.55), c = INK, eye = true },
	} },
	-- Frost beast (Water): deep-blue round body, light head with ink eyes, two big white ice
	-- spikes on the back ("dark ball with white spikes").
	frost = { family = "ball", col = DEEP_BLUE, vis = 1.12, motion = motion(4, 0.07, 0, 0.03, 0.02), pieces = {
		{ t = PT.Ball, s = V(1.6, 1.6, 1.6), p = V(0, 0.95, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(0.95, 0.95, 0.95), p = V(0, 1.2, -0.85), c = "light", low = true },
		{ t = PT.Block, s = V(0.5, 1.3, 0.5), p = V(0.35, 1.9, 0.3), r = DIAG * tiltX(-0.3), c = ICE, m = MAT.Ice },
		{ t = PT.Block, s = V(0.5, 1.3, 0.5), p = V(-0.35, 1.9, 0.3), r = DIAG * tiltX(0.3), c = ICE, m = MAT.Ice },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.2, 1.3, -1.2), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.2, 1.3, -1.2), c = INK, eye = true },
	} },
	-- Magma beast (Fire): red magma-crust body with a glowing lava vent, orange head with ink
	-- eyes, deep red legs.
	magma = { family = "block", vis = 1.12, motion = motion(2.6, 0.05, 0, 0.04, 0.02), pieces = {
		{ t = PT.Block, s = V(1.6, 1.1, 1.9), p = V(0, 0.95, 0), c = MAGMA, low = true },
		{ t = PT.Block, s = V(0.85, 0.5, 0.85), p = V(0, 1.6, 0.2), r = DIAG, c = LAVA_HOT, glow = true, low = true },
		{ t = PT.Block, s = V(0.9, 0.75, 0.8), p = V(0, 0.95, -1.2), c = "body" },
		{ t = PT.Block, s = V(1.3, 0.45, 1.5), p = V(0, 0.225, 0), c = "deep" },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.21, 1.05, -1.58), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.21, 1.05, -1.58), c = INK, eye = true },
	} },
	-- Storm beast (Air): floating white thundercloud (three puffs) with ink eyes and a Neon
	-- lightning bolt below. Bobs (renderer) and rolls slowly.
	storm = { family = "disc", bob = 0.18, vis = 1.12, motion = motion(2, 0, 0, 0.05, 0.02), pieces = {
		{ t = PT.Ball, s = V(1.45, 1.45, 1.45), p = V(0, 1.6, 0), c = "body", low = true },
		{ t = PT.Ball, s = V(1.0, 1.0, 1.0), p = V(0.85, 1.45, 0.1), c = "body" },
		{ t = PT.Ball, s = V(1.0, 1.0, 1.0), p = V(-0.85, 1.45, 0.1), c = "body" },
		{ t = PT.Block, s = V(0.35, 1.0, 0.3), p = V(0.1, 0.65, -0.1), r = tiltX(0.35), c = SPARK, glow = true, low = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(0.24, 1.7, -0.58), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.4, 0.4, 0.4), p = V(-0.24, 1.7, -0.58), c = INK, eye = true },
	} },
	-- Guardian (boss): "golden knight" - gold torso, lilac legs, helmet, shoulder bar and a side
	-- shield (on its left arm, so the gold chest shows),
	-- gold Neon crest, white googly eyes. No ground shadow (its gold ring grounds it; the part
	-- went to the eyes). Slow heavy stomp: vertical only, no roll/pitch.
	guardian = { family = "block", col = LILAC, vis = 1.1, aura = GUARD_GOLD, motion = motion(2.2, 0.06, 0, 0, 0), pieces = {
		{ t = PT.Block, s = V(1.6, 1.4, 1.1), p = V(0, 1.5, 0), c = GOLD, low = true },
		{ t = PT.Block, s = V(1.3, 0.8, 0.9), p = V(0, 0.4, 0), c = "body", low = true },
		{ t = PT.Block, s = V(1.05, 0.85, 0.85), p = V(0, 2.62, 0), c = "body", low = true },
		{ t = PT.Block, s = V(2.4, 0.45, 1.0), p = V(0, 2.1, 0), c = "body" },
		{ t = PT.Cylinder, s = V(0.25, 1.15, 1.15), p = V(-0.55, 1.35, -0.68), r = FACE_Z, c = "light" },
		{ t = PT.Block, s = V(0.4, 0.65, 0.4), p = V(0, 3.22, 0), r = DIAG, c = GOLD, glow = true, low = true },
		{ t = PT.Ball, s = V(0.5, 0.5, 0.5), p = V(0.24, 2.66, -0.36), c = EYE_WHITE, eye = true },
		{ t = PT.Ball, s = V(0.5, 0.5, 0.5), p = V(-0.24, 2.66, -0.36), c = EYE_WHITE, eye = true },
		{ t = PT.Ball, s = V(0.26, 0.26, 0.26), p = V(0.23, 2.65, -0.56), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.26, 0.26, 0.26), p = V(-0.23, 2.65, -0.56), c = INK, eye = true },
	} },
	-- Titan (boss): royal-purple giant - torso, legs, one wide shoulder block (both arms), light
	-- head with white googly eyes, gold Neon crown, ground shadow (high quality). Ember ring; the
	-- slowest, heaviest stomp: vertical only, no roll/pitch, so the welded shadow never tips into
	-- the board or over the renderer's ring (shadow 0.005-0.035 above the board, ring 0.04-0.16).
	titan = { family = "block", col = ROYAL, vis = 1.12, aura = TITAN_EMBER, motion = motion(1.6, 0.06, 0, 0, 0), pieces = {
		{ t = PT.Block, s = V(1.9, 1.6, 1.2), p = V(0, 2.05, 0), c = "body", low = true },
		{ t = PT.Block, s = V(1.45, 1.3, 0.75), p = V(0, 0.65, 0), c = "dark", low = true },
		{ t = PT.Block, s = V(0.95, 0.85, 0.85), p = V(0, 3.3, 0), c = "light", low = true },
		{ t = PT.Block, s = V(3.25, 1.7, 0.75), p = V(0, 1.8, 0.05), c = "dark", low = true },
		{ t = PT.Block, s = V(0.9, 0.5, 0.9), p = V(0, 3.95, 0), r = DIAG, c = GOLD, glow = true },
		{ t = PT.Ball, s = V(0.5, 0.5, 0.5), p = V(0.23, 3.34, -0.36), c = EYE_WHITE, eye = true },
		{ t = PT.Ball, s = V(0.5, 0.5, 0.5), p = V(-0.23, 3.34, -0.36), c = EYE_WHITE, eye = true },
		{ t = PT.Ball, s = V(0.26, 0.26, 0.26), p = V(0.22, 3.33, -0.56), c = INK, eye = true },
		{ t = PT.Ball, s = V(0.26, 0.26, 0.26), p = V(-0.22, 3.33, -0.56), c = INK, eye = true },
		{ t = PT.Cylinder, s = V(0.018, 4.1, 4.1), p = V(0, 0.012, 0), r = UPRIGHT, c = SHADOW, a = 0.5, fx = true, nb = true, shadow = true },
	} },
}
local DEFAULT_RIG = { family = "ball", pieces = {
	{ t = PT.Ball, s = V(1.5, 1.5, 1.5), p = V(0, 0.75, 0), c = "body", low = true },
} }
Looks.RIGS = RIGS

Looks.BOSS_AURA_COLOR = Color3.fromRGB(255, 205, 60)

-- Saturated shade of `c` in HSV: saturation * sm, value * vm + vadd (both capped at 1).
local function shade(c: Color3, sm: number, vm: number, vadd: number): Color3
	local h, s, v = c:ToHSV()
	return Color3.fromHSV(h, math.min(1, s * sm), math.min(1, v * vm + vadd))
end

-- Colour roles (D-GFX-V1): shades keep the hue and stay saturated - "light" is brighter, not
-- whiter (the alpha lerped 45 % towards white, which read pastel / grey at the game camera).
local function roleColor(role: any, c: Color3): Color3
	if typeof(role) == "Color3" then
		return role
	elseif role == "dark" then
		return shade(c, 1.08, 0.7, 0)
	elseif role == "light" then
		return shade(c, 0.78, 1, 0.16)
	elseif role == "deep" then
		return shade(c, 1.1, 0.42, 0)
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

-- Part budgets (VISUAL_IDENTITY.md, D-GFX-V1): high / low quality, eyes included. Checked once
-- at load (a warn in the output names any rig over budget; nothing is clamped).
--   normal <= 6 / 3, swarm (comes in groups) <= 3 / 1, bosses <= 10 / 4 including the ground
--   shadow (one boss per board, every 5th / 10th wave).
local BUDGET_NORMAL = { 6, 3 }
local BUDGET_SWARM = { 3, 1 }
local BUDGET_BOSS = { 10, 4 }
local SHADOW_RIM = 0.7 -- studs the boss shadow reaches beyond the boss ring (diameter)

-- Looks.monster[id] = {
--   id, family, element, boss, color (body colour: rig.col, else model.color), bob (studs, 0 = none),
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
	local color = rig.col or Color3.fromRGB(cc[1], cc[2], cc[3]) -- per-rig override (D-GFX-V1)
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
			tint = not (pc.glow or pc.fx or pc.eye),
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
	local budget = if boss then BUDGET_BOSS elseif model.shape == "tiny" then BUDGET_SWARM else BUDGET_NORMAL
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
