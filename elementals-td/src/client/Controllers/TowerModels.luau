-- Procedural tower models built from primitive Parts (no external assets, no meshes; decision
-- D-MODELS), pooled.
--
-- Two levels of detail (REVIEW M5):
--   * full model  - own board and the inspected board. A plinth (PrimaryPart, carries the GUIs)
--                   plus a per-element, per-level set of pieces (see geometry() below), one
--                   SurfaceGui (symbol, level, pips; only rendered up close via MaxDistance) and
--                   one small level badge (BillboardGui, readable at the default zoom, from level 2).
--   * proxy       - every other board. ONE Part in the element's silhouette family, tinted by
--                   level. No GUIs.
-- Both kinds are pooled: a released model is unparented and reused for the next tower of the same
-- element, so switching the inspected board does not create Instances in steady state. Pieces of
-- a full model are reused in order when its level changes; surplus pieces are unparented and kept
-- in the handle for the next level change.
--
-- Element identity (colour + shape + symbol, see docs/VISUAL_IDENTITY.md):
--   Fire  = stepped red/orange diamond ziggurat, Neon core, embers, flame-tongue crown, 🔥
--   Water = glass dome around a big blue heart in a white-lipped basin, ice spire + drop, ice
--           crown, Neon halo at L10, 💧
--   Earth = chocolate stone block + light slab + opaque green crystal, side crystals, boulders, 💎
--   Air   = floating upright white hexagonal ring + cyan core on a blue pylon, sparks, wings, 🌀
-- Every model stands on a two-tone stepped base: a FOOT (per-element colour, a piece) and the
-- PLINTH cap on top (PrimaryPart, tier colour, carries the GUIs). Graphics upgrade D-GFX-V1
-- round 2 (docs/alpha/16_graphics_towers.md; Python mirror + preview in tools/visual).
-- Colour rule: full-saturation hues that only brighten slightly with level (tint x 0.08 / 0.1),
-- so a high level is never paler than level 1; transparency only on Water; SmoothPlastic unless
-- a material reads clearly at the game camera (Marble ring, Ice, Glass dome, Metal gold, Slate).
--
-- Growth over the 10 levels (every element follows the same schedule so levels compare across
-- elements; three visual TIERS with levels 5 and 10 as milestones):
--   Tier I   (L1-4)  plinth in the element colour half-way to white; L1 is already a complete
--                    tower, details arrive at L2-L4 (collar / spire / side crystal / hub, then
--                    pairs of embers, shards, boulders, sparks).
--   Tier II  (L5-9)  MILESTONE at L5: +10 % height and one big new silhouette (Fire four flame
--                    tongues, Water three thick ice spires, Earth four outer crystals, Air two
--                    swept wings behind the ring); bright silver plinth; L6 small accents go
--                    Neon; L7 gold band (Fire, Earth) / front shard + collar / top spark.
--   Tier III (L10)   MILESTONE: big Neon crown with its own shape (Fire Neon tongues + tip,
--                    Water flat Neon halo, Earth big floating gem, Air cyan Neon ring), gold Metal
--                    plinth, gold level badge and (high quality only) a slow sparkle emitter.
-- Height grows ~4 % per level (+10 % at L5), width ~2 %.
--   Parts (plinth + pieces + head), high / low:
--     Fire  8 9 11 13 17 17 18 18 18 19      low 6 at every level
--     Water 8 9 11 12 15 15 17 17 17 18      low 5 6 6 6 6 6 6 6 6 6
--     Earth 8 9 11 13 17 17 18 18 18 19      low 6 at every level
--     Air   11 12 14 15 17 17 18 18 18 18    low 5 5 5 6 6 6 6 6 6 6
--   Budgets (checked at load, warn() if exceeded): high <= 20, low <= 6. Every model stays
--   inside its 4-stud cell (widest piece: the 3.7-stud foot).
-- Head: one small pointer piece per model (Fire nozzle, Water ice lip, Earth crystal shard, Air
-- spark antenna) that pivots around the muzzle (the emitter on the tower axis). AttackCues turns
-- it towards the current target with TowerModels.aim (one CFrame write per cue) and starts its
-- attack at the returned nozzle tip; the head then kicks back briefly (recoil, ~0.14 s).
-- Idle animation (TowerModels.animate; focused board, high quality only, 30 Hz, at most
-- IDLE_MAX moved parts per tick in one BulkMoveTo, no table allocation): Air ring + ring sparks
-- rotate in the ring plane, Fire core flickers (Transparency only), Water drop / halo / flowing
-- ring bob, Earth L10 gem floats and turns. Each tower has its own phase.
-- Level-up: a rising ring (ElementFx.levelUp; gold double ring at the milestones 5 and 10).
-- Low quality: a reduced variant of at most 6 parts (foot + core silhouette only, no head, no
-- transparency, plain materials except the Neon accent, no idle animation, no particles, tier
-- plinth colours kept).
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Ui = require(script.Parent.Ui)
local Looks = require(script.Parent.Looks)
local ElementFx = require(script.Parent.ElementFx)

local TowerModels = {}

-- Stepped base: stone foot (a piece, 0 .. FOOT_H) under the plinth cap (PrimaryPart).
local FOOT_W, FOOT_H = 3.7, 0.3
local PLINTH_W, PLINTH_H = 3.3, 0.6
local BASE_TOP = FOOT_H + PLINTH_H -- top of the plinth: the tower body starts here
local PIVOT_Y = FOOT_H + PLINTH_H / 2
local WHITE = Color3.new(1, 1, 1)
local PARK = CFrame.new(0, -500, 0)
local PIVOT = CFrame.new(0, PIVOT_Y, 0) -- plinth centre relative to the cell centre
local UPRIGHT = Looks.UPRIGHT
local FACE_Z = Looks.FACE_Z
local DIAG = Looks.DIAG
local PT = Enum.PartType
local MAT = Enum.Material
local V = Vector3.new

local FULL_POOL_MAX = 60 -- per element, unparented models kept for reuse
local PROXY_POOL_MAX = 400

-- Pip strings (one TextLabel instead of ten Frames + ten UICorners per tower).
local PIP_TEXT: { [number]: string } = {}
for i = 0, 10 do
	local a = string.rep("o", math.min(i, 5))
	local b = string.rep("o", math.max(0, i - 5))
	PIP_TEXT[i] = if i > 5 then a .. "\n" .. b else a
end

local GUI_DIST = { high = 70, low = 50 } -- SurfaceGui (symbol + pips) only up close
local BADGE_DIST = { high = 175, low = 150 } -- level badge readable at the default zoom (105)

local fullPool: { [string]: { any } } = { Fire = {}, Water = {}, Earth = {}, Air = {} }
local proxyPool: { Part } = {}
local handles: { [any]: boolean } = {} -- every live full-model handle (pooled or in use)
local lowQuality = false
local active: { [number]: any } = {} -- cellKey -> full-model handle in use (for aim)
local AIM_DEFAULT = CFrame.lookAt(Vector3.zero, Vector3.new(0, 0, 1)) -- heads face the camera side

-- Idle animation / recoil (TowerModels.animate). Reused arrays only; nothing allocated per frame
-- except the CFrame values of the moved parts.
local IDLE_DT = 1 / 30 -- s between idle ticks
local IDLE_MAX = 160 -- moved parts per idle tick (whole towers only; the rest stay still)
local AIR_SPIN = 0.55 -- rad/s ring rotation
local KICK_T = 0.14 -- s recoil duration
local KICK_BACK = 0.28 -- studs the head moves back at the shot
local KICK_MAX = 64
local kickList: { any } = {}
local kickCount = 0
local bulkParts: { BasePart } = {}
local bulkCFs: { CFrame } = {}
local bulkCount = 0
local lastIdle = 0

local function part(parent: Instance?, shape: Enum.PartType, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material?): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Shape = shape
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = material or MAT.SmoothPlastic
	p.Parent = parent
	return p
end

-- ===== geometry ==========================================================================

-- Palette (round 2 of D-GFX-V1): full-saturation element hues, ~40 % value contrast between
-- body and accent, little grey/beige; levels only brighten slightly (no pastel lerp).
local C = {
	-- Fire
	brazier = Color3.fromRGB(232, 70, 44),
	rim = Color3.fromRGB(255, 200, 90),
	spire = Color3.fromRGB(255, 110, 40),
	upper = Color3.fromRGB(255, 150, 40),
	tongue = Color3.fromRGB(255, 140, 30),
	ember = Color3.fromRGB(255, 190, 40),
	fireCore = Color3.fromRGB(255, 214, 90),
	gold = Color3.fromRGB(255, 200, 40), -- gold bands (Metal) and the tier III plinth
	-- Water
	basin = Color3.fromRGB(190, 222, 252),
	lip = Color3.fromRGB(245, 250, 255),
	heart = Color3.fromRGB(40, 140, 255),
	dome = Color3.fromRGB(120, 190, 255),
	ice = Color3.fromRGB(170, 225, 255),
	drop = Color3.fromRGB(120, 220, 255),
	halo = Color3.fromRGB(120, 220, 255),
	-- Earth
	block = Color3.fromRGB(140, 90, 55),
	slab = Color3.fromRGB(200, 150, 90),
	crystal = Color3.fromRGB(90, 200, 70),
	tip = Color3.fromRGB(190, 255, 120),
	side = Color3.fromRGB(120, 215, 80),
	outer = Color3.fromRGB(110, 215, 80),
	boulder = Color3.fromRGB(215, 165, 95),
	gem = Color3.fromRGB(190, 255, 120),
	-- Air
	ring = Color3.fromRGB(245, 250, 255),
	ringNeon = Color3.fromRGB(90, 220, 255),
	airCore = Color3.fromRGB(60, 200, 255),
	pylon = Color3.fromRGB(60, 170, 240),
	spark = Color3.fromRGB(255, 230, 70),
	wing = Color3.fromRGB(60, 200, 255),
}

-- Foot per element (high quality material; low quality uses SmoothPlastic).
local FOOT: { [string]: { color: Color3, material: Enum.Material } } = {
	Fire = { color = Color3.fromRGB(150, 70, 50), material = MAT.Slate },
	Water = { color = Color3.fromRGB(150, 200, 245), material = MAT.SmoothPlastic },
	Earth = { color = Color3.fromRGB(85, 130, 55), material = MAT.SmoothPlastic },
	Air = { color = Color3.fromRGB(150, 205, 240), material = MAT.SmoothPlastic },
}

-- Plinth colour per tier (I: L1-4 element colour half-way to white, II: L5-9 bright cool silver
-- with a hint of the element, III: L10 rich gold, Metal in high quality). Air's own colour is
-- too pale for a tier I cap, so it uses its cyan core colour. Cached per element.
local SILVER = Color3.fromRGB(220, 230, 245)
local GOLD = C.gold
local PLINTH_COL: { [string]: { Color3 } } = {}
for el in Config.Towers.towers do
	local c = if el == "Air" then C.airCore else Ui.elementColor(el)
	PLINTH_COL[el] = { c:Lerp(WHITE, 0.5), SILVER:Lerp(c, 0.08), GOLD }
end
local function tierOf(level: number): number
	return if level >= 10 then 3 elseif level >= 5 then 2 else 1
end
TowerModels.tierOf = tierOf

-- A piece leaning outwards: placed `r` studs from the centre in direction `angle` (radians,
-- about the vertical axis), centre height `y`, top tilted outwards by `tilt` radians.
local function outward(angle: number, r: number, y: number, tilt: number): CFrame
	return CFrame.Angles(0, angle, 0) * CFrame.new(r, y, 0) * CFrame.Angles(0, 0, -tilt)
end

-- Idle animation kinds (piece.idle; see TowerModels.animate).
local IDLE_SPIN = 1 -- rotates in the ring plane (about Z) around the pivot height idleY
local IDLE_BOB = 2 -- vertical sine offset (idleAmp, phase offset idlePh)
local IDLE_FLICKER = 3 -- Transparency flicker between alpha and alpha + idleAmp (no CFrame write)
local IDLE_GEM = 4 -- bob + turn about the vertical axis around idleY

-- Returns, for one element and level:
--   * the piece list (plinth and head excluded; positions relative to the cell centre on the
--     board surface), Piece = { shape, size, cf, color, material, alpha, idle? },
--   * the height of the top of the model (badge),
--   * the muzzle height: the emitter the head turns around and attacks come from,
--   * the head piece or nil (low quality): a small pointer whose cf is relative to the muzzle
--     pivot with "forward" = -Z, turned towards the current target by TowerModels.aim.
-- Pure function of (element, level, low); called only when a model's level or the quality changes.
local function geometry(element: string, level: number, low: boolean): ({ any }, number, number, any?)
	local row = Config.towerLevel(element, level)
	local t = row and row.tint or (level - 1) / 9
	local g = 1 + (level - 1) * 0.04 + (if level >= 5 then 0.1 else 0) -- height growth (+10 % jump at L5)
	local w = 1 + (level - 1) * 0.02 -- width growth
	local glow = if t >= 0.5 then MAT.Neon else MAT.SmoothPlastic -- small accents from level 6
	local out = {}
	local function add(keepLow: boolean, shape: Enum.PartType, size: Vector3, cf: CFrame, col: Color3, mat: Enum.Material?, alpha: number?): any?
		if low and not keepLow then
			return nil
		end
		local m = mat or MAT.SmoothPlastic
		if low and m ~= MAT.Neon then
			m = MAT.SmoothPlastic -- low quality: plain materials, no transparency
		end
		local piece = { shape = shape, size = size, cf = cf, color = col, material = m, alpha = if low then 0 else (alpha or 0) }
		table.insert(out, piece)
		return piece
	end
	-- Marks a piece for the idle animation (high quality only; pivot at height y on the axis).
	local function idle(piece: any?, kind: number, y: number, amp: number, ph: number)
		if piece and not low then
			piece.idle = kind
			piece.idleY = y
			piece.idleRel = CFrame.new(0, -y, 0) * piece.cf
			piece.idleAmp = amp
			piece.idlePh = ph
		end
	end
	-- Colours keep their saturation at every level and only brighten slightly (a reward must not
	-- look paler than level 1). Same colours in low quality.
	local function body(c: Color3): Color3
		return c:Lerp(WHITE, t * 0.08)
	end
	local function accent(c: Color3): Color3
		return c:Lerp(WHITE, t * 0.1)
	end
	local y = BASE_TOP
	local top = y
	local muzzle = y
	local head: any = nil
	local hs = 1 + (level - 1) * 0.04 -- head growth
	local function setHead(shape: Enum.PartType, size: Vector3, cf: CFrame, col: Color3, mat: Enum.Material)
		if not low then
			head = { shape = shape, size = size * hs, cf = cf, color = col, material = mat, tip = -cf.Position.Z + size.Z * hs / 2 }
		end
	end

	-- Stone foot (bottom step of the base; the plinth cap above it is the PrimaryPart).
	local foot = FOOT[element] or FOOT.Earth
	add(true, PT.Block, V(FOOT_W, FOOT_H, FOOT_W), CFrame.new(0, FOOT_H / 2, 0), foot.color, foot.material)

	if element == "Fire" then
		-- Stepped diamond ziggurat: red brazier, yellow rim, orange spire, amber upper spire, Neon
		-- core (Neon at every level: the fire core is the motif).
		add(true, PT.Block, V(2.5, 0.55, 2.5), CFrame.new(0, y + 0.275, 0) * DIAG, body(C.brazier))
		add(false, PT.Block, V(2.0, 0.3, 2.0), CFrame.new(0, y + 0.7, 0) * DIAG, body(C.rim))
		local braz = y + 0.55 -- brazier top (embers stand here)
		local baseTop = y + 0.85
		y = baseTop
		add(true, PT.Block, V(1.5 * w, 1.5 * g, 1.5 * w), CFrame.new(0, y + 0.75 * g, 0) * DIAG, body(C.spire))
		y += 1.5 * g
		local upY = y -- foot of the upper spire
		add(true, PT.Block, V(0.95 * w, 1.1 * g, 0.95 * w), CFrame.new(0, y + 0.55 * g, 0) * DIAG, body(C.upper))
		y += 1.1 * g
		local d = 0.85 + 0.05 * level
		local coreY = y + d / 2 + 0.02
		local core = add(true, PT.Ball, V(d, d, d), CFrame.new(0, coreY, 0), accent(C.fireCore), MAT.Neon)
		idle(core, IDLE_FLICKER, coreY, 0.3, 0)
		top = coreY + d / 2
		muzzle = coreY
		-- Head: a tapering nozzle (wedge, low edge forward) sticking out of the core.
		setHead(PT.Wedge, V(0.45, 0.4, 0.8), CFrame.new(0, -d * 0.2, -(d / 2 + 0.3)), accent(C.ember), glow)
		if level >= 2 then -- red collar around the spire
			add(false, PT.Cylinder, V(0.35, 2.1 * w, 2.1 * w), CFrame.new(0, baseTop + 0.6 * g, 0) * UPRIGHT, body(C.brazier))
		end
		-- Embers on the brazier corners (L3: left/right, L4: front/back).
		local eh = 0.75 + 0.03 * level
		if level >= 3 then
			for _, a in { 0, math.pi } do
				add(false, PT.Block, V(0.5, eh, 0.5), outward(a, 1.35, braz + eh / 2, 0.15) * DIAG, accent(C.ember), glow)
			end
		end
		if level >= 4 then
			for _, a in { math.pi / 2, -math.pi / 2 } do
				add(false, PT.Block, V(0.5, eh, 0.5), outward(a, 1.35, braz + eh / 2, 0.15) * DIAG, accent(C.ember), glow)
			end
		end
		-- MILESTONE L5: four wide flame tongues flaring ~30 degrees out of the upper spire's
		-- faces - a flame crown; it turns Neon at L10.
		if level >= 5 then
			local tl = 1.3 * g
			local tm = if level >= 10 then MAT.Neon else MAT.SmoothPlastic
			for k = 0, 3 do
				local a = math.pi / 4 + k * math.pi / 2
				add(false, PT.Block, V(0.45, tl, 0.45), outward(a, 0.62 * w, upY + 0.1 + tl / 2, 0.52) * DIAG, accent(C.tongue), tm)
			end
		end
		if level >= 7 then -- gold band where the tongues start
			add(false, PT.Cylinder, V(0.3, 1.6 * w, 1.6 * w), CFrame.new(0, upY + 0.15, 0) * UPRIGHT, C.gold, MAT.Metal)
		end
		if level >= 10 then -- MILESTONE: big Neon flame tip above the core
			local tipY = top + 0.4
			local tip = add(false, PT.Block, V(0.55, 1.0, 0.55), CFrame.new(0, tipY, 0) * DIAG, accent(C.fireCore), MAT.Neon)
			idle(tip, IDLE_BOB, tipY, 0.12, 0)
			top += 0.9
		end
	elseif element == "Water" then
		-- Round basin with a white lip, glass dome around a big bright-blue heart, drop on top.
		-- Water is the only element with transparency.
		add(true, PT.Cylinder, V(0.5, 3.1, 3.1), CFrame.new(0, y + 0.25, 0) * UPRIGHT, body(C.basin))
		add(false, PT.Cylinder, V(0.25, 3.4, 3.4), CFrame.new(0, y + 0.5, 0) * UPRIGHT, body(C.lip))
		local dd = 2.3 * (1 + (level - 1) * 0.03)
		local domeY = y + 0.5
		local hd = dd * 0.72
		add(false, PT.Ball, V(hd, hd, hd), CFrame.new(0, domeY + 0.1, 0), body(C.heart))
		add(true, PT.Ball, V(dd, dd, dd), CFrame.new(0, domeY, 0), body(C.dome), MAT.Glass, 0.35)
		y = domeY + dd / 2
		local spMid = y
		if level >= 2 then -- ice spire rising out of the dome
			spMid = y - 0.3 + 0.75 * g
			add(true, PT.Block, V(0.6 * w, 1.5 * g, 0.6 * w), CFrame.new(0, spMid, 0) * DIAG, body(C.ice), MAT.Ice)
			y += 1.5 * g - 0.3
		end
		local d = 0.8 + 0.04 * level
		local dropY = y + d / 2 + 0.05
		local drop = add(true, PT.Ball, V(d, d, d), CFrame.new(0, dropY, 0), accent(C.drop), glow)
		idle(drop, IDLE_BOB, dropY, 0.08, 0)
		top = dropY + d / 2
		muzzle = dropY
		setHead(PT.Wedge, V(0.35, 0.3, 0.7), CFrame.new(0, 0, -(d / 2 + 0.25)), body(C.ice), MAT.Ice)
		-- Ice shards on the basin rim, between the L5 spires (L3: back-right / back-left, L7:
		-- front).
		local sh = 1.1 + 0.04 * level
		local shY = BASE_TOP + 0.5 + sh / 2 - 0.1
		if level >= 3 then
			for _, a in { math.pi / 6, math.pi * 5 / 6 } do
				add(false, PT.Block, V(0.55, sh, 0.55), outward(a, 1.3, shY, 0.3), body(C.ice), MAT.Ice)
			end
		end
		if level >= 4 then -- flowing ring around the dome's equator
			local rd = 3.2 + 0.04 * (level - 4)
			local ring = add(false, PT.Cylinder, V(0.2, rd, rd), CFrame.new(0, domeY + 0.1, 0) * UPRIGHT, accent(C.drop), MAT.SmoothPlastic, 0.3)
			idle(ring, IDLE_BOB, domeY + 0.1, 0.1, math.pi / 2)
		end
		-- MILESTONE L5: three thick ice spires (back, front-left, front-right) - an ice crown.
		local sp = 1.9 * g
		if level >= 5 then
			for _, a in { math.pi / 2, math.pi * 7 / 6, -math.pi / 6 } do
				add(false, PT.Block, V(0.7, sp, 0.7), outward(a, 1.15, BASE_TOP + 0.4 + sp / 2, 0.1), body(C.ice), MAT.Ice)
			end
		end
		if level >= 7 then -- third shard (front) and an ice collar on the spire
			add(false, PT.Block, V(0.55, sh, 0.55), outward(-math.pi / 2, 1.3, shY, 0.3), body(C.ice), MAT.Ice)
			add(false, PT.Cylinder, V(0.3, 1.2, 1.2), CFrame.new(0, spMid, 0) * UPRIGHT, body(C.ice), MAT.Ice)
		end
		if level >= 10 then -- MILESTONE: big flat Neon halo above the drop (bobs with it)
			local haloY = dropY + d / 2 + 0.35
			local halo = add(false, PT.Cylinder, V(0.15, 2.4, 2.4), CFrame.new(0, haloY, 0) * UPRIGHT, accent(C.halo), MAT.Neon, 0.25)
			idle(halo, IDLE_BOB, haloY, 0.08, 0)
			top = haloY + 0.1
		end
	elseif element == "Earth" then
		-- Chocolate stone block with a light top slab, opaque green crystal with a bright tip,
		-- side crystals, warm sandstone boulders. No transparency on Earth.
		local bh = 0.95 * g
		add(true, PT.Block, V(2.3, bh, 2.3), CFrame.new(0, y + bh / 2, 0) * CFrame.Angles(0, 0.12, 0), body(C.block))
		local bodyTop = y + bh
		add(true, PT.Block, V(2.6, 0.35, 2.6), CFrame.new(0, bodyTop + 0.12, 0), body(C.slab))
		local slabTop = bodyTop + 0.3
		local ch = 2.0 * g
		local crystalY = slabTop + ch / 2 - 0.15
		add(true, PT.Block, V(1.0 * w, ch, 1.0 * w), CFrame.new(0, crystalY, 0) * DIAG, body(C.crystal))
		add(false, PT.Block, V(0.6 * w, 0.55, 0.6 * w), CFrame.new(0, crystalY + ch / 2 + 0.22, 0) * DIAG, accent(C.tip), glow)
		top = crystalY + ch / 2 + 0.5
		muzzle = crystalY + ch * 0.25
		-- Head: a crystal shard (diamond cross-section) pointing out of the upper main crystal.
		setHead(PT.Block, V(0.3, 0.3, 0.9), CFrame.new(0, 0, -(0.67 * w + 0.4)) * CFrame.Angles(0, 0, math.pi / 4), accent(C.tip), glow)
		-- Leaning side crystal (L1) and a second one (L2).
		add(true, PT.Block, V(0.6, 1.1 * g, 0.6), CFrame.new(0.8, slabTop + 0.35 * g, 0.32) * DIAG * CFrame.Angles(0, 0, math.rad(-20)), body(C.side))
		if level >= 2 then
			add(false, PT.Block, V(0.5, 0.9 * g, 0.5), CFrame.new(-0.74, slabTop + 0.27 * g, -0.4) * DIAG * CFrame.Angles(0, 0, math.rad(22)), body(C.side))
		end
		-- Round sandstone boulders on the plinth corners (L3: front, L4: back). The front ones
		-- sit at z 1.15 so they never cover the +Z plinth face (close-up plate, edge at 1.65).
		if level >= 3 then
			for _, sx in { -1, 1 } do
				add(false, PT.Ball, V(0.85, 0.85, 0.85), CFrame.new(sx * 1.3, BASE_TOP + 0.22, 1.15), body(C.boulder))
			end
		end
		if level >= 4 then
			for _, sx in { -1, 1 } do
				add(false, PT.Ball, V(0.8, 0.8, 0.8), CFrame.new(sx * 1.3, BASE_TOP + 0.2, -1.3), body(C.boulder))
			end
		end
		-- MILESTONE L5: crystal crown - four big outer crystals leaning out on the diagonals.
		local oh = 1.5 * g
		if level >= 5 then
			for k = 0, 3 do
				local a = math.pi / 4 + k * math.pi / 2
				add(false, PT.Block, V(0.6, oh, 0.6), outward(a, 1.0, slabTop + oh / 2 - 0.1, 0.38) * DIAG, body(C.outer))
			end
		end
		if level >= 7 then -- gold band at the crystal's foot
			add(false, PT.Cylinder, V(0.3, 1.6 * w, 1.6 * w), CFrame.new(0, slabTop + 0.15, 0) * UPRIGHT, C.gold, MAT.Metal)
		end
		if level >= 10 then -- MILESTONE: big floating Neon gem above the crystal (floats and turns)
			local gemY = top + 0.65
			local gem = add(false, PT.Block, V(0.8, 1.1, 0.8), CFrame.new(0, gemY, 0) * DIAG, accent(C.gem), MAT.Neon)
			idle(gem, IDLE_GEM, gemY, 0.15, 0)
			top = gemY + 0.55
		end
	else -- Air
		local r = 1.25 * w
		local centreY = y + 0.9 + r + 0.1 * (level - 1) + (if level >= 5 then 0.3 else 0)
		local centre = CFrame.new(0, centreY, 0)
		local ringCol = if level >= 10 then accent(C.ringNeon) else body(C.ring)
		if low then
			-- One upright disc instead of six segments (the far-board proxy shape, plus a core).
			add(true, PT.Cylinder, V(0.35, 2 * r + 0.4, 2 * r + 0.4), centre * FACE_Z, ringCol)
		else
			local thick = if level >= 9 then 0.56 else 0.5
			local ringMat = if level >= 10 then MAT.Neon else MAT.Marble -- white marble; cyan Neon at L10
			for i = 0, 5 do
				local a = i * math.pi / 3
				local seg = add(false, PT.Block, V(r * 1.25, thick, thick),
					centre * CFrame.new(math.cos(a) * r, math.sin(a) * r, 0) * CFrame.Angles(0, 0, a + math.pi / 2), ringCol, ringMat)
				idle(seg, IDLE_SPIN, centreY, 0, 0)
			end
		end
		local d = 0.9 + 0.03 * level
		add(true, PT.Ball, V(d, d, d), centre, accent(C.airCore), glow)
		top = centreY + r + 0.28
		muzzle = centreY
		-- Head: a short spark antenna out of the core. Its tip (d/2 + 0.2 + 0.225*hs) stays
		-- >= 0.09 studs inside the ring's inner edge (r - thick/2) at every level and aim.
		setHead(PT.Block, V(0.14, 0.14, 0.45), CFrame.new(0, 0, -(d / 2 + 0.2)), accent(C.spark), glow)
		-- Blue pylon holding the ring.
		local len = centreY - r - 0.15 - y
		add(true, PT.Cylinder, V(len, 0.5, 0.5), CFrame.new(0, y + len / 2, 0) * UPRIGHT, body(C.pylon))
		if level >= 2 then -- round hub where the pylon meets the plinth
			add(false, PT.Ball, V(1.2, 1.2, 1.2), CFrame.new(0, y + 0.05, 0), body(C.pylon))
		end
		-- Electric sparks riding on the ring (L3: left/right, L7: top); they turn with it.
		if level >= 3 then
			for _, a in { 0, math.pi } do
				local s = add(false, PT.Ball, V(0.5, 0.5, 0.5), centre * CFrame.new(math.cos(a) * (r + 0.05), math.sin(a) * (r + 0.05), 0), accent(C.spark), glow)
				idle(s, IDLE_SPIN, centreY, 0, 0)
			end
		end
		if level >= 4 then -- yellow knob on the pylon under the ring
			add(true, PT.Ball, V(0.7, 0.7, 0.7), CFrame.new(0, centreY - r - 0.2, 0), accent(C.spark), glow)
		end
		-- MILESTONE L5: two big swept wings (wedge fins) behind the ring; the ring stays the
		-- dominant shape.
		if level >= 5 then
			for _, sx in { -1, 1 } do
				add(false, PT.Wedge, V(0.5, 2.0, 1.2), CFrame.new(sx * 1.0, centreY + 0.35, -1.0) * CFrame.Angles(0, 0, -sx * 0.45), body(C.wing))
			end
		end
		if level >= 7 then
			local s = add(false, PT.Ball, V(0.55, 0.55, 0.55), centre * CFrame.new(0, r + 0.15, 0), accent(C.spark), glow)
			idle(s, IDLE_SPIN, centreY, 0, 0)
		end
	end
	return out, top, muzzle, head
end

-- Part budgets (plinth + pieces + head) and the per-level counts, checked once at load.
TowerModels.BUDGET = { high = 20, low = 6 }
TowerModels.PART_COUNT = {} :: { [string]: { [number]: { high: number, low: number } } }

-- Muzzle height per element and level (same in both quality variants).
local MUZZLE_Y: { [string]: { number } } = {}
for _, element in { "Fire", "Water", "Earth", "Air" } do
	MUZZLE_Y[element] = {}
	TowerModels.PART_COUNT[element] = {}
	for level = 1, 10 do
		local list, _, muzzle, head = geometry(element, level, false)
		local lowList = geometry(element, level, true)
		MUZZLE_Y[element][level] = muzzle
		local high = 1 + #list + (if head then 1 else 0)
		local lowN = 1 + #lowList
		TowerModels.PART_COUNT[element][level] = { high = high, low = lowN }
		if high > TowerModels.BUDGET.high or lowN > TowerModels.BUDGET.low then
			warn(string.format("[TowerModels] part budget exceeded: %s L%d high %d low %d", element, level, high, lowN))
		end
	end
end

-- Height (above the board surface, on the tower's vertical axis) of the emitter attacks come
-- from: Fire core, Water drop, upper Earth crystal, Air ring core. TowerModels.aim gives the
-- exact nozzle tip of a full model.
function TowerModels.muzzle(element: string, level: number?): number
	local list = MUZZLE_Y[element]
	if not list then
		return 3
	end
	return list[math.clamp(level or 1, 1, 10)] or 3
end

-- Key of a tower cell for aim(); slot, x, y are small positive integers.
function TowerModels.cellKey(slot: number, x: number, y: number): number
	return slot * 1000000 + y * 1000 + x
end

-- Level-1 values (kept for callers that do not know the level).
TowerModels.MUZZLE = {
	Fire = TowerModels.muzzle("Fire", 1),
	Water = TowerModels.muzzle("Water", 1),
	Earth = TowerModels.muzzle("Earth", 1),
	Air = TowerModels.muzzle("Air", 1),
}

-- ===== full models =======================================================================

-- Builds a full model at the park position, unparented. Returns the handle
-- { model, plinth, element, cf, parts, level, low, levelLabel, pips, badge, badgeLabel, gui }.
-- Pieces are created by applyLevel.
local function build(element: string): any
	local model = Instance.new("Model")
	model.Name = element
	local color = Ui.elementColor(element)
	local h = { model = model, element = element, parts = {}, level = nil, low = nil, cf = PARK, badgeOn = false, key = nil,
		head = nil, headOffset = CFrame.identity, headTip = 0, muzzleY = 0, aimRot = AIM_DEFAULT,
		-- idle animation (parallel arrays reused across level changes) and recoil
		slot = 0, phase = 0, iN = 0, iMoves = 0, iPart = {}, iKind = {}, iY = {}, iRel = {}, iAmp = {}, iPh = {},
		kickAt = 0, kicking = false, tier = 0, fx = nil, fxAtt = nil, fxY = 0 }

	local plinth = part(model, PT.Block, V(PLINTH_W, PLINTH_H, PLINTH_W), PARK * PIVOT, color:Lerp(WHITE, 0.7))
	model.PrimaryPart = plinth
	h.plinth = plinth

	-- Close-up detail: symbol + level number + pips on the plinth face that looks at the camera
	-- (+Z = Back). 4 GUI objects; the engine skips it beyond MaxDistance.
	local gui = Instance.new("SurfaceGui")
	gui.Face = Enum.NormalId.Back
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 40
	gui.LightInfluence = 0
	gui.MaxDistance = if lowQuality then GUI_DIST.low else GUI_DIST.high
	gui.Parent = plinth
	Ui.label(gui, Ui.GLYPH[element] or "", {
		Size = UDim2.fromScale(0.24, 1),
		TextSize = 20,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	h.levelLabel = Ui.label(gui, "1", {
		Position = UDim2.fromScale(0.24, 0),
		Size = UDim2.fromScale(0.18, 1),
		Font = Ui.FONT_BOLD,
		TextSize = 20,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	h.pips = Ui.label(gui, "", {
		Position = UDim2.fromScale(0.42, 0),
		Size = UDim2.fromScale(0.56, 1),
		TextSize = 11,
		LineHeight = 0.9,
		TextWrapped = false,
		TextColor3 = Ui.Theme.gold,
		TextXAlignment = Enum.TextXAlignment.Left,
	})

	-- Default-zoom level readability: small number badge above the tower (level >= 2 only, so a
	-- fresh maze is not covered in "1"s). Dark pill, white number, element-coloured rim. Its
	-- height follows the model's top (set in applyLevel).
	local badge = Instance.new("BillboardGui")
	badge.Size = UDim2.fromOffset(22, 17)
	badge.StudsOffsetWorldSpace = V(0, TowerModels.muzzle(element, 1) + 1.2 - PIVOT_Y, 0)
	badge.LightInfluence = 0
	badge.MaxDistance = if lowQuality then BADGE_DIST.low else BADGE_DIST.high
	badge.Enabled = false
	badge.Parent = plinth
	h.badgeLabel = Ui.label(badge, "", {
		Size = UDim2.fromScale(1, 1),
		BackgroundTransparency = 0,
		BackgroundColor3 = Ui.Theme.text,
		TextColor3 = WHITE,
		Font = Ui.FONT_BOLD,
		TextSize = 13,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	Ui.corner(h.badgeLabel, 6)
	h.badgeStroke = Ui.make("UIStroke", { Color = color, Thickness = 1.5, ApplyStrokeMode = Enum.ApplyStrokeMode.Border }, h.badgeLabel)
	h.badge = badge
	h.gui = gui

	handles[h] = true
	return h
end

-- Sparkle colour per element (Tier III emitter).
local FX_COL: { [string]: Color3 } = { Fire = C.fireCore, Water = C.halo, Earth = C.gem, Air = C.ringNeon }

-- Creates the handle's Tier III sparkle emitter (an Attachment on the plinth, positioned by
-- applyLevel). Built-in default particle texture (no asset id), very low rate, short-lived,
-- small: a gentle "this tower is maxed" shimmer that never hides neighbouring cells.
local function newSparkle(h: any): ParticleEmitter
	local att = Instance.new("Attachment")
	att.Name = "Sparkle"
	att.Parent = h.plinth
	local fx = Instance.new("ParticleEmitter")
	fx.Enabled = false
	fx.Rate = 2
	fx.Lifetime = NumberRange.new(1, 1.6)
	fx.Speed = NumberRange.new(1, 2)
	fx.SpreadAngle = Vector2.new(35, 35)
	fx.Drag = 1.5
	fx.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.35), NumberSequenceKeypoint.new(1, 0) })
	fx.Transparency = NumberSequence.new(0.15, 1)
	fx.LightEmission = 0.8
	local col = FX_COL[h.element] or WHITE
	fx.Color = ColorSequence.new(col, WHITE)
	fx.Parent = att
	h.fx = fx
	h.fxAtt = att
	return fx
end

local function destroyHandle(h: any)
	handles[h] = nil
	for _, p in h.parts do
		p:Destroy() -- includes unparented spare pieces
	end
	if h.head then
		h.head:Destroy()
	end
	h.model:Destroy()
end

-- Writes the piece list onto the handle's pooled pieces (reused in order; created when missing;
-- surplus pieces are unparented and kept).
local function applyPieces(h: any, list: { any })
	local parts = h.parts
	for i, s in list do
		local p = parts[i]
		if not p then
			p = part(nil, s.shape, s.size, h.cf * s.cf, s.color, s.material)
			parts[i] = p
		else
			if p.Shape ~= s.shape then
				p.Shape = s.shape
			end
			p.Size = s.size
			p.CFrame = h.cf * s.cf
			p.Color = s.color
			p.Material = s.material
		end
		p.Transparency = s.alpha
		if p.Parent ~= h.model then
			p.Parent = h.model
		end
	end
	for i = #list + 1, #parts do
		local p = parts[i]
		if p.Parent then
			p.Parent = nil
		end
	end
end

-- Copies the idle annotations of the piece list into the handle's reused arrays.
local function collectIdle(h: any, list: { any })
	local k, moves = 0, 0
	if not lowQuality then
		for i, s in list do
			local kind = s.idle
			if kind then
				k += 1
				h.iPart[k] = h.parts[i]
				h.iKind[k] = kind
				h.iY[k] = s.idleY
				h.iRel[k] = s.idleRel
				h.iAmp[k] = s.idleAmp
				h.iPh[k] = if kind == IDLE_FLICKER then s.alpha else s.idlePh
				if kind ~= IDLE_FLICKER then
					moves += 1
				end
			end
		end
	end
	for i = k + 1, h.iN do
		h.iPart[i] = nil
		h.iRel[i] = nil
	end
	h.iN = k
	h.iMoves = moves
end

-- Returns a full model handle placed on `cf` (cell centre at board-surface height).
-- `key` (TowerModels.cellKey) registers the model for aim(). The caller must call applyLevel
-- afterwards (pieces are positioned there).
function TowerModels.acquireFull(element: string, cf: CFrame, parent: Instance, key: number?): any
	local pool = fullPool[element] or fullPool.Earth
	local h = table.remove(pool)
	if not h then
		h = build(element)
	end
	h.cf = cf
	h.level = nil -- forces applyLevel to place the pieces
	h.aimRot = AIM_DEFAULT
	h.plinth.CFrame = cf * PIVOT
	h.model.Parent = parent
	h.key = key
	if key then
		active[key] = h
		h.slot = key // 1000000
		h.phase = (key % 997) * 0.618 -- towers do not idle in lockstep
	else
		h.slot = 0
	end
	return h
end

function TowerModels.releaseFull(h: any)
	local pool = fullPool[h.element]
	if h.key and active[h.key] == h then
		active[h.key] = nil
	end
	h.key = nil
	h.model.Parent = nil
	h.level = nil
	if h.fx then
		h.fx.Enabled = false
		h.fx:Clear()
	end
	if pool and #pool < FULL_POOL_MAX then
		table.insert(pool, h)
	else
		destroyHandle(h)
	end
end

-- showBadge: whether the level badge may be shown for this tower (own board always; the
-- inspected board only in high quality). Rebuilds the pieces when the level or the quality
-- variant changed; otherwise only toggles the badge.
-- sparkle: whether the L10 sparkle emitter may run for this tower (perf review: the renderer
-- passes true only for the own board in the high tier; nil/false = off).
function TowerModels.applyLevel(h: any, level: number, showBadge: boolean, sparkle: boolean?)
	if h.level ~= level or h.low ~= lowQuality then
		local prev = h.level
		local row = Config.towerLevel(h.element, level)
		local pips = math.clamp(row and row.pips or level, 0, 10)
		local list, top, muzzle, head = geometry(h.element, level, lowQuality)
		applyPieces(h, list)
		collectIdle(h, list)
		h.muzzleY = muzzle
		if head then
			local hp = h.head
			if not hp then
				hp = part(nil, head.shape, head.size, PARK, head.color, head.material)
				h.head = hp
			elseif hp.Shape ~= head.shape then
				hp.Shape = head.shape
			end
			hp.Size = head.size
			hp.Color = head.color
			hp.Material = head.material
			h.headOffset = head.cf
			h.headTip = head.tip
			hp.CFrame = h.cf * CFrame.new(0, muzzle, 0) * h.aimRot * head.cf
			if hp.Parent ~= h.model then
				hp.Parent = h.model
			end
		elseif h.head and h.head.Parent then
			h.head.Parent = nil -- low quality: no head
		end
		local text = tostring(level)
		h.levelLabel.Text = text
		h.badgeLabel.Text = text
		h.pips.Text = PIP_TEXT[pips] or ""
		h.badge.StudsOffsetWorldSpace = V(0, top + 0.9 - PIVOT_Y, 0)
		h.fxY = top - 0.5 - PIVOT_Y -- sparkle height (emitter toggled below)
		if h.fxAtt then
			h.fxAtt.Position = V(0, h.fxY, 0)
		end
		local tier = tierOf(level)
		-- Gold plinth is Metal in high quality (rebuild also runs on a quality change).
		h.plinth.Material = if tier >= 3 and not lowQuality then MAT.Metal else MAT.SmoothPlastic
		if h.tier ~= tier then
			h.tier = tier
			local pc = PLINTH_COL[h.element]
			if pc then
				h.plinth.Color = pc[tier]
			end
			-- Badge: dark pill (I), thicker rim (II), gold pill with dark number (III).
			h.badgeLabel.BackgroundColor3 = if tier >= 3 then Ui.Theme.gold else Ui.Theme.text
			h.badgeLabel.TextColor3 = if tier >= 3 then Ui.Theme.text else WHITE
			h.badgeStroke.Thickness = if tier >= 2 then 2.5 else 1.5
		end
		h.level = level
		h.low = lowQuality
		if prev ~= nil and level > prev and not lowQuality then
			ElementFx.levelUp(h.element, level, h.cf.Position, top)
		end
	end
	-- Tier III sparkle: a slow emitter at the apex, created once per handle and reused; only at
	-- level 10, not in low quality, and only where the caller allows it (own board, high tier).
	-- Disabled when released or switched to low quality.
	local wantFx = sparkle == true and level >= 10 and not lowQuality
	local fx = h.fx
	if wantFx then
		if not fx then
			fx = newSparkle(h)
			h.fxAtt.Position = V(0, h.fxY or 0, 0)
		end
		if not fx.Enabled then
			fx.Enabled = true
		end
	elseif fx and fx.Enabled then
		fx.Enabled = false
		fx:Clear()
	end
	local on = showBadge and level >= 2
	if h.badgeOn ~= on then
		h.badgeOn = on
		h.badge.Enabled = on
	end
end

-- Turns the head of the full model on this cell towards `target` (world position) and returns
-- the world position of the nozzle tip (bolt origin), or nil if the cell has no full model with
-- a head (proxy board, low quality). One CFrame write; called per cue, not per frame.
function TowerModels.aim(key: number, target: Vector3): Vector3?
	local h = active[key]
	local hp = h and h.head
	if not hp or hp.Parent == nil or h.level == nil then
		return nil
	end
	local o = h.cf.Position
	local dx, dz = target.X - o.X, target.Z - o.Z
	local len = math.sqrt(dx * dx + dz * dz)
	local pivot = o + Vector3.new(0, h.muzzleY, 0)
	if len < 0.05 then
		return pivot
	end
	local dir = Vector3.new(dx / len, 0, dz / len)
	local rot = CFrame.lookAt(Vector3.zero, dir)
	h.aimRot = rot
	hp.CFrame = CFrame.new(pivot) * rot * h.headOffset
	h.kickAt = os.clock()
	if not h.kicking and kickCount < KICK_MAX then
		h.kicking = true
		kickCount += 1
		kickList[kickCount] = h
	end
	return pivot + dir * h.headTip + Vector3.new(0, h.headOffset.Position.Y, 0)
end

-- Per-frame head recoil (always, not in low quality) and idle animation for the focused board
-- (`focusSlot`, only when `idleOn`: tier high, animation zoom, board on screen - decided by
-- AttackCues). Called every frame by AttackCues.step; the idle loop runs at 30 Hz with at most
-- IDLE_MAX moved parts (one BulkMoveTo). Cosmetic only.
function TowerModels.animate(now: number, focusSlot: number?, idleOn: boolean?)
	-- Recoil: the head slides back along its aim and returns (swap-remove from the kick list).
	local i = 1
	while i <= kickCount do
		local h = kickList[i]
		local hp = h.head
		local u = (now - h.kickAt) / KICK_T
		local live = h.level ~= nil and hp ~= nil and hp.Parent ~= nil and not lowQuality
		if live then
			local pivot = h.cf * CFrame.new(0, h.muzzleY, 0)
			if u >= 1 then
				hp.CFrame = pivot * h.aimRot * h.headOffset
			else
				hp.CFrame = pivot * h.aimRot * CFrame.new(0, 0, KICK_BACK * (1 - u) * (1 - u)) * h.headOffset
			end
		end
		if not live or u >= 1 then
			h.kicking = false
			kickList[i] = kickList[kickCount]
			kickList[kickCount] = nil
			kickCount -= 1
		else
			i += 1
		end
	end

	if lowQuality or not idleOn or not focusSlot or now - lastIdle < IDLE_DT then
		return
	end
	lastIdle = now
	local n = 0
	for _, h in active do
		local k = h.iN
		if k > 0 and h.slot == focusSlot and h.level ~= nil and not h.low and n + h.iMoves <= IDLE_MAX then
			local ph = h.phase
			local spinBase: CFrame? = nil
			for j = 1, k do
				local kind = h.iKind[j]
				local p = h.iPart[j]
				if kind == IDLE_FLICKER then
					p.Transparency = h.iPh[j] + h.iAmp[j] * (0.5 + 0.5 * math.sin(now * 11 + ph) * math.sin(now * 4.3 + ph * 2))
				else
					local cf: CFrame
					if kind == IDLE_SPIN then
						local base = spinBase
						if not base then
							base = h.cf * CFrame.new(0, h.iY[j], 0) * CFrame.Angles(0, 0, now * AIR_SPIN + ph)
							spinBase = base
						end
						cf = (base :: CFrame) * h.iRel[j]
					elseif kind == IDLE_BOB then
						cf = h.cf * CFrame.new(0, h.iY[j] + h.iAmp[j] * math.sin(now * 1.8 + ph + h.iPh[j]), 0) * h.iRel[j]
					else -- IDLE_GEM
						cf = h.cf * CFrame.new(0, h.iY[j] + h.iAmp[j] * math.sin(now * 1.5 + ph), 0) * CFrame.Angles(0, now * 1.2 + ph, 0) * h.iRel[j]
					end
					n += 1
					bulkParts[n] = p
					bulkCFs[n] = cf
				end
			end
		end
	end
	for j = n + 1, bulkCount do
		bulkParts[j] = nil :: any
		bulkCFs[j] = nil :: any
	end
	bulkCount = n
	if n > 0 then
		workspace:BulkMoveTo(bulkParts, bulkCFs, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

-- ===== proxies ===========================================================================

local function newProxy(): Part
	return part(nil, PT.Block, Vector3.one, PARK, WHITE)
end

local function styleProxy(p: Part, element: string, level: number, cf: CFrame)
	local spec = Looks.PROXY[Looks.towerShape(element)] or Looks.PROXY.block
	local row = Config.towerLevel(element, level)
	local tint = row and row.tint or (level - 1) / 9
	local size = spec.size + V(0, spec.grow * (level - 1), 0)
	if p.Shape ~= spec.type then
		p.Shape = spec.type
	end
	p.Size = size
	local col = Ui.elementColor(element):Lerp(WHITE, tint * 0.1) -- saturated at every level
	p.Color = if level >= 10 then col:Lerp(GOLD, 0.35) else col -- max level: gold hint
	-- Every proxy family is oriented so its vertical extent is size.Y.
	p.CFrame = cf * CFrame.new(0, size.Y / 2 + 0.05, 0) * spec.rot
end

function TowerModels.acquireProxy(element: string, level: number, cf: CFrame, parent: Instance): Part
	local p = table.remove(proxyPool) or newProxy()
	styleProxy(p, element, level, cf)
	p.Parent = parent
	return p
end

function TowerModels.updateProxy(p: Part, element: string, level: number, cf: CFrame)
	styleProxy(p, element, level, cf)
end

function TowerModels.releaseProxy(p: Part)
	p.Parent = nil
	if #proxyPool < PROXY_POOL_MAX then
		table.insert(proxyPool, p)
	else
		p:Destroy()
	end
end

-- ===== pools / quality ===================================================================

-- Destroys every pooled (unused) model and proxy, e.g. when leaving a match.
function TowerModels.clearPools()
	for _, pool in fullPool do
		for _, h in pool do
			destroyHandle(h)
		end
		table.clear(pool)
	end
	for _, p in proxyPool do
		p:Destroy()
	end
	table.clear(proxyPool)
end

-- Models in use switch to the other variant at their next applyLevel (the renderer re-queues
-- the full-detail boards on a quality change).
function TowerModels.setQuality(low: boolean)
	if lowQuality == low then
		return
	end
	lowQuality = low
	local g = if low then GUI_DIST.low else GUI_DIST.high
	local b = if low then BADGE_DIST.low else BADGE_DIST.high
	for h in handles do
		h.gui.MaxDistance = g
		h.badge.MaxDistance = b
		if low and h.fx then
			h.fx.Enabled = false
			h.fx:Clear()
		end
	end
end

return TowerModels
