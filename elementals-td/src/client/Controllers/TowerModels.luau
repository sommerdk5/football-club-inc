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
--   Fire  = stepped orange spire (diamond) on a charred brazier, glowing core, embers, 🔥
--   Water = translucent blue dome in a basin, ice spire + drop, flowing rings, ice shards, 💧
--   Earth = heavy stone blocks + green crystal, boulders, outer crystals, 💎
--   Air   = floating upright hexagonal ring + core, light pylons, electric sparks, 🌀
--
-- Growth over the 10 levels (every element follows the same schedule so levels compare across
-- elements; three visual TIERS with levels 5 and 10 as milestones):
--   Tier I   (L1-4)  pale element-tinted plinth; the core silhouette builds up piece by piece.
--   Tier II  (L5-9)  MILESTONE at L5: the "crown" pieces that change the silhouette arrive
--                    (Fire flame tongues, Water tall ice spires, Earth outer crystals, Air rear
--                    light pylons) and the plinth turns silver; L6 accents go Neon (energised).
--   Tier III (L10)   MILESTONE: element apex (Fire flame tip, Water drop halo, Earth floating
--                    gem, Air Neon ring), gold plinth and a gold level badge.
-- Height grows ~5% per level, width ~2%, colours lerp towards white with Towers.json `tint`.
--   Parts (plinth + pieces + head): L1 5 | L2 6 | L3 8 | L4 9 | L5 11 | L6 11 | L7 13 | L8 15 |
--   L9 15 | L10 16   (Air: 9 10 12 13 15 15 16 16 16 16 - its ring is 6 parts from level 1).
--   Budgets (checked at load, warn() if exceeded): high <= 16, low <= 6.
-- Head: one small pointer piece per model (Fire nozzle, Water ice lip, Earth crystal shard, Air
-- spark antenna) that pivots around the muzzle (the emitter on the tower axis). AttackCues turns
-- it towards the current target with TowerModels.aim (one CFrame write per cue) and starts its
-- attack at the returned nozzle tip; the head then kicks back briefly (recoil, ~0.14 s).
-- Idle animation (TowerModels.animate; focused board, high quality only, 30 Hz, at most
-- IDLE_MAX moved parts per tick in one BulkMoveTo, no table allocation): Air ring + ring sparks
-- rotate in the ring plane, Fire core flickers (Transparency only), Water drop / halo / flowing
-- ring bob, Earth L10 gem floats and turns. Each tower has its own phase.
-- Level-up: a rising ring (ElementFx.levelUp; gold double ring at the milestones 5 and 10).
-- [JUICE] TowerModels.pop(key, "grow" | "punch"): build pop 0 -> 1.15 -> 1 and upgrade punch,
-- stepped by TowerModels.stepPops (BoardRenderer frame loop); at most 8 at once, never on low.
-- Low quality: a reduced variant of at most 6 parts (core silhouette only, no head, no
-- transparency, plain materials except the Neon accent, no idle animation, tier plinth colours
-- kept).
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Ui = require(script.Parent.Ui)
local Looks = require(script.Parent.Looks)
local ElementFx = require(script.Parent.ElementFx)

local TowerModels = {}

local PLINTH_W, PLINTH_H = 3.6, 0.8
local WHITE = Color3.new(1, 1, 1)
local PARK = CFrame.new(0, -500, 0)
local PIVOT = CFrame.new(0, PLINTH_H / 2, 0) -- plinth centre relative to the cell centre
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

-- [JUICE] Build pop (0 -> 1.15 -> 1) and upgrade punch (1 -> 1.12 -> 1) of full models. The pose
-- is written absolutely from the handle's piece list (h.list) scaled about the cell centre, so
-- nothing accumulates: the last frame writes exactly the applyLevel pose. Capped at POP_MAX
-- models; a popping model is skipped by the idle animation and the recoil.
local POP_GROW, POP_PUNCH = 1, 2
local POP_DUR = { 0.38, 0.28 }
local POP_MAX = 8
local popList: { any } = {}
local popCount = 0
local PLINTH_SIZE = Vector3.new(PLINTH_W, PLINTH_H, PLINTH_W)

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

-- Palette (element colours come from Towers.json via Ui.elementColor).
local C = {
	char = Color3.fromRGB(120, 58, 42), -- Fire brazier
	flameRed = Color3.fromRGB(225, 62, 38),
	ember = Color3.fromRGB(255, 170, 60),
	fireCore = Color3.fromRGB(255, 205, 80),
	ice = Color3.fromRGB(200, 240, 255),
	drop = Color3.fromRGB(150, 215, 255),
	stone = Color3.fromRGB(150, 112, 72), -- Earth
	stoneDark = Color3.fromRGB(128, 96, 64),
	rock = Color3.fromRGB(140, 132, 120),
	gem = Color3.fromRGB(210, 255, 150),
	airRing = Color3.fromRGB(214, 240, 255):Lerp(Color3.fromRGB(120, 180, 235), 0.45),
	steel = Color3.fromRGB(190, 205, 220),
	airCore = Color3.fromRGB(170, 225, 255),
	spark = Color3.fromRGB(255, 245, 160),
}

-- A piece leaning outwards: placed `r` studs from the centre in direction `angle` (radians,
-- about the vertical axis), centre height `y`, top tilted outwards by `tilt` radians.
-- Plinth colour per tier (I: L1-4 pale element tint, II: L5-9 silver, III: L10 gold); every tier
-- keeps a hint of the element colour. Cached per element.
local SILVER = Color3.fromRGB(196, 204, 218)
local GOLD = Color3.fromRGB(238, 190, 64)
local PLINTH_COL: { [string]: { Color3 } } = {}
for el in Config.Towers.towers do
	local c = Ui.elementColor(el)
	PLINTH_COL[el] = { c:Lerp(WHITE, 0.7), c:Lerp(SILVER, 0.78), c:Lerp(GOLD, 0.82) }
end
local function tierOf(level: number): number
	return if level >= 10 then 3 elseif level >= 5 then 2 else 1
end
TowerModels.tierOf = tierOf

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
	local g = 1 + (level - 1) * 0.05 -- height growth
	local w = 1 + (level - 1) * 0.02 -- width growth
	local glow = if t >= 0.5 then MAT.Neon else MAT.SmoothPlastic -- small accents from level 6
	local color = Ui.elementColor(element)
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
	local function body(c: Color3): Color3
		return c:Lerp(WHITE, t * 0.3)
	end
	local function accent(c: Color3): Color3
		return c:Lerp(WHITE, t * 0.25)
	end
	local y = PLINTH_H
	local top = y
	local muzzle = y
	local head: any = nil
	local hs = 1 + (level - 1) * 0.04 -- head growth
	local function setHead(shape: Enum.PartType, size: Vector3, cf: CFrame, col: Color3, mat: Enum.Material)
		if not low then
			head = { shape = shape, size = size * hs, cf = cf, color = col, material = mat, tip = -cf.Position.Z + size.Z * hs / 2 }
		end
	end

	if element == "Fire" then
		-- Brazier, stepped spire, glowing core (Neon at every level: the fire core is the motif).
		add(true, PT.Block, V(2.5 * w, 0.7, 2.5 * w), CFrame.new(0, y + 0.35, 0) * DIAG, body(C.char), MAT.Slate)
		local baseTop = y + 0.7
		y = baseTop
		add(true, PT.Block, V(1.6 * w, 1.6 * g, 1.6 * w), CFrame.new(0, y + 0.8 * g, 0) * DIAG, body(color))
		y += 1.6 * g
		if level >= 2 then
			add(true, PT.Block, V(1.0 * w, 1.2 * g, 1.0 * w), CFrame.new(0, y + 0.6 * g, 0) * DIAG, body(color:Lerp(C.flameRed, 0.45)))
			y += 1.2 * g
		end
		local d = 0.8 + 0.05 * level
		local coreY = y + d / 2 + 0.05
		local core = add(true, PT.Ball, V(d, d, d), CFrame.new(0, coreY, 0), accent(C.fireCore), MAT.Neon)
		idle(core, IDLE_FLICKER, coreY, 0.3, 0)
		top = coreY + d / 2
		muzzle = coreY
		-- Head: a tapering nozzle (wedge, low edge forward) sticking out of the core.
		setHead(PT.Wedge, V(0.45, 0.4, 0.8), CFrame.new(0, -d * 0.2, -(d / 2 + 0.3)), accent(C.ember), glow)
		-- Embers standing on the brazier corners (L3: left/right, L7: front/back).
		local eh = 0.65 + 0.03 * level
		if level >= 3 then
			for _, a in { 0, math.pi } do
				add(false, PT.Block, V(0.35, eh, 0.35), outward(a, 1.35 * w, baseTop + eh / 2, 0.15) * DIAG, accent(C.ember), glow)
			end
		end
		if level >= 4 then -- collar around the spire
			add(true, PT.Cylinder, V(0.18, 2.4 * w, 2.4 * w), CFrame.new(0, baseTop + 0.8 * g, 0) * UPRIGHT, body(C.flameRed:Lerp(C.char, 0.3)))
		end
		-- MILESTONE L5: flame tongues flaring out of the upper spire (L5: left/right, L8:
		-- front/back) - the silhouette widens into a flame crown.
		local tongueY = baseTop + 1.6 * g + 0.35
		if level >= 5 then
			for _, a in { 0, math.pi } do
				add(false, PT.Block, V(0.32, 1.1 * g, 0.32), outward(a, 0.75 * w, tongueY, 0.35), accent(C.ember:Lerp(C.flameRed, 0.3)), glow)
			end
		end
		if level >= 7 then
			for _, a in { math.pi / 2, -math.pi / 2 } do
				add(false, PT.Block, V(0.35, eh, 0.35), outward(a, 1.35 * w, baseTop + eh / 2, 0.15) * DIAG, accent(C.ember), glow)
			end
		end
		if level >= 8 then
			for _, a in { math.pi / 2, -math.pi / 2 } do
				add(false, PT.Block, V(0.32, 1.1 * g, 0.32), outward(a, 0.75 * w, tongueY, 0.35), accent(C.ember:Lerp(C.flameRed, 0.3)), glow)
			end
		end
		if level >= 10 then -- MILESTONE: flame tip above the core
			local tipY = top + 0.5
			local tip = add(false, PT.Block, V(0.35, 0.9, 0.35), CFrame.new(0, tipY, 0) * DIAG, accent(C.fireCore), MAT.Neon)
			idle(tip, IDLE_BOB, tipY, 0.12, 0)
			top += 0.95
		end
	elseif element == "Water" then
		add(true, PT.Cylinder, V(0.55, 3.1 * w, 3.1 * w), CFrame.new(0, y + 0.275, 0) * UPRIGHT, body(color:Lerp(WHITE, 0.45)))
		local dd = 2.4 * (1 + (level - 1) * 0.03)
		local domeY = y + 0.55
		add(true, PT.Ball, V(dd, dd, dd), CFrame.new(0, domeY, 0), body(color), MAT.Glass, 0.2)
		y = domeY + dd / 2
		if level >= 2 then -- ice spire rising out of the dome
			add(true, PT.Block, V(0.55 * w, 1.5 * g, 0.55 * w), CFrame.new(0, y - 0.3 + 0.75 * g, 0) * DIAG, body(C.ice), MAT.Ice)
			y += 1.5 * g - 0.3
		end
		local d = 0.75 + 0.04 * level
		local dropY = y + d / 2 + 0.05
		local drop = add(true, PT.Ball, V(d, d, d), CFrame.new(0, dropY, 0), accent(C.drop), glow)
		idle(drop, IDLE_BOB, dropY, 0.08, 0)
		top = dropY + d / 2
		muzzle = dropY
		setHead(PT.Wedge, V(0.35, 0.3, 0.7), CFrame.new(0, 0, -(d / 2 + 0.25)), body(C.ice), MAT.Ice)
		-- Ice shards on the basin rim (L3, L7), on the diagonals.
		local sh = 1.0 + 0.04 * level
		if level >= 3 then
			for _, a in { math.pi / 4, math.pi * 5 / 4 } do
				add(false, PT.Block, V(0.35, sh, 0.35), outward(a, 1.25 * w, PLINTH_H + 0.55 + sh / 2 - 0.1, 0.3), body(C.ice), MAT.Ice)
			end
		end
		if level >= 4 then -- flowing ring around the dome's equator
			local ring = add(true, PT.Cylinder, V(0.14, 3.5 * w, 3.5 * w), CFrame.new(0, domeY, 0) * UPRIGHT, accent(C.drop), MAT.SmoothPlastic, 0.35)
			idle(ring, IDLE_BOB, domeY, 0.1, math.pi / 2)
		end
		-- MILESTONE L5: tall ice spires on the axes (L5: left/right, L8: front/back) - the
		-- dome gets an ice crown.
		local sp = 1.6 * g
		if level >= 5 then
			for _, a in { 0, math.pi } do
				add(false, PT.Block, V(0.45, sp, 0.45), outward(a, 1.4 * w, PLINTH_H + 0.45 + sp / 2, 0.12), body(C.ice), MAT.Ice)
			end
		end
		if level >= 7 then
			for _, a in { math.pi * 3 / 4, -math.pi / 4 } do
				add(false, PT.Block, V(0.35, sh, 0.35), outward(a, 1.25 * w, PLINTH_H + 0.55 + sh / 2 - 0.1, 0.3), body(C.ice), MAT.Ice)
			end
		end
		if level >= 8 then
			for _, a in { math.pi / 2, -math.pi / 2 } do
				add(false, PT.Block, V(0.45, sp, 0.45), outward(a, 1.4 * w, PLINTH_H + 0.45 + sp / 2, 0.12), body(C.ice), MAT.Ice)
			end
		end
		if level >= 10 then -- MILESTONE: small glowing halo around the drop (bobs with it)
			local halo = add(false, PT.Cylinder, V(0.1, d + 0.7, d + 0.7), CFrame.new(0, dropY, 0) * UPRIGHT, accent(C.drop), MAT.Neon, 0.2)
			idle(halo, IDLE_BOB, dropY, 0.08, 0)
		end
	elseif element == "Earth" then
		add(true, PT.Block, V(3.0 * w, 1.0, 3.0 * w), CFrame.new(0, y + 0.5, 0), body(C.stone), MAT.Slate)
		local baseTop = y + 1.0
		local bh = 0.9 * g
		add(true, PT.Block, V(2.2 * w, bh, 2.2 * w), CFrame.new(0, baseTop + bh / 2, 0) * CFrame.Angles(0, 0.12, 0), body(C.stoneDark), MAT.Slate)
		local bodyTop = baseTop + bh
		local ch = 2.0 * g
		local crystalY = bodyTop + ch / 2 - 0.2
		add(true, PT.Block, V(0.95 * w, ch, 0.95 * w), CFrame.new(0, crystalY, 0) * DIAG, accent(color), glow)
		top = crystalY + ch / 2
		muzzle = crystalY + ch * 0.25
		-- Head: a crystal shard (diamond cross-section) pointing out of the upper main crystal.
		setHead(PT.Block, V(0.3, 0.3, 0.9), CFrame.new(0, 0, -(0.67 * w + 0.4)) * CFrame.Angles(0, 0, math.pi / 4), accent(C.gem), glow)
		if level >= 2 then -- leaning side crystal
			add(true, PT.Block, V(0.55, 1.1 * g, 0.55), CFrame.new(0.75, bodyTop + 0.4, 0.3) * DIAG * CFrame.Angles(0, 0, math.rad(-20)),
				body(color:Lerp(WHITE, 0.2)))
		end
		-- Boulders on the base corners (L3: front, L7: back).
		if level >= 3 then
			for _, sx in { -1, 1 } do
				add(false, PT.Block, V(0.8, 0.7, 0.8), CFrame.new(sx * 1.1 * w, baseTop + 0.25, 1.1 * w) * CFrame.Angles(0, 0.4 * sx, 0), body(C.rock), MAT.Slate)
			end
		end
		if level >= 4 then -- battlement slab on top of the stone body
			add(true, PT.Block, V(2.6 * w, 0.3, 2.6 * w), CFrame.new(0, bodyTop - 0.05, 0) * DIAG, body(C.stone:Lerp(WHITE, 0.15)), MAT.Slate)
		end
		-- MILESTONE L5: outer crystals leaning out of the slab on the diagonals (L5, L8) - a
		-- crystal crown around the main crystal.
		local oh = 1.4 * g
		if level >= 5 then
			for _, a in { math.pi / 4, math.pi * 5 / 4 } do
				add(false, PT.Block, V(0.5, oh, 0.5), outward(a, 1.05 * w, bodyTop + oh / 2 - 0.1, 0.35), body(color:Lerp(WHITE, 0.1)))
			end
		end
		if level >= 7 then
			for _, sx in { -1, 1 } do
				add(false, PT.Block, V(0.8, 0.7, 0.8), CFrame.new(sx * 1.1 * w, baseTop + 0.25, -1.1 * w) * CFrame.Angles(0, -0.4 * sx, 0), body(C.rock), MAT.Slate)
			end
		end
		if level >= 8 then
			for _, a in { math.pi * 3 / 4, -math.pi / 4 } do
				add(false, PT.Block, V(0.5, oh, 0.5), outward(a, 1.05 * w, bodyTop + oh / 2 - 0.1, 0.35), body(color:Lerp(WHITE, 0.1)))
			end
		end
		if level >= 10 then -- MILESTONE: floating gem above the main crystal (floats and turns)
			local gemY = top + 0.6
			local gem = add(false, PT.Block, V(0.55, 0.75, 0.55), CFrame.new(0, gemY, 0) * DIAG, accent(C.gem), MAT.Neon)
			idle(gem, IDLE_GEM, gemY, 0.15, 0)
			top += 0.95
		end
	else -- Air
		local r = 1.3 * w
		local centreY = y + 1.0 + r + 0.12 * (level - 1)
		local centre = CFrame.new(0, centreY, 0)
		local ringCol = body(if level >= 9 then C.airRing:Lerp(C.airCore, 0.5) else C.airRing)
		if low then
			-- One upright disc instead of six segments (the far-board proxy shape, plus a core).
			add(true, PT.Cylinder, V(0.35, 2 * r + 0.4, 2 * r + 0.4), centre * FACE_Z, ringCol)
		else
			local thick = if level >= 9 then 0.5 else 0.42
			local ringMat = if level >= 10 then MAT.Neon else MAT.SmoothPlastic -- thin: electric at L10
			for i = 0, 5 do
				local a = i * math.pi / 3
				local seg = add(false, PT.Block, V(r * 1.25, thick, thick),
					centre * CFrame.new(math.cos(a) * r, math.sin(a) * r, 0) * CFrame.Angles(0, 0, a + math.pi / 2), ringCol, ringMat)
				idle(seg, IDLE_SPIN, centreY, 0, 0)
			end
		end
		local d = 0.75 + 0.03 * level
		add(true, PT.Ball, V(d, d, d), centre, accent(C.airCore), glow)
		top = centreY + r + 0.25
		muzzle = centreY
		-- Head: a short spark antenna out of the core (stays inside the ring when it turns).
		setHead(PT.Block, V(0.14, 0.14, 0.6), CFrame.new(0, 0, -(d / 2 + 0.3)), accent(C.spark), glow)
		if level >= 2 then -- light pylon holding the ring
			local len = centreY - r - 0.15 - y
			add(true, PT.Cylinder, V(len, 0.35, 0.35), CFrame.new(0, y + len / 2, 0) * UPRIGHT, body(C.steel))
		end
		-- Electric sparks riding on the ring (L3: left/right, L7: top); they turn with it.
		if level >= 3 then
			for _, a in { 0, math.pi } do
				local s = add(false, PT.Ball, V(0.4, 0.4, 0.4), centre * CFrame.new(math.cos(a) * (r + 0.15), math.sin(a) * (r + 0.15), 0), accent(C.spark), glow)
				idle(s, IDLE_SPIN, centreY, 0, 0)
			end
		end
		if level >= 4 then -- horizontal halo through the ring: gyroscope look
			add(true, PT.Cylinder, V(0.1, 2.3 * w, 2.3 * w), centre * UPRIGHT, accent(C.airCore), MAT.SmoothPlastic, 0.45)
		end
		-- MILESTONE L5: two light pylons on the rear plinth corners frame the ring (Neon from L8).
		if level >= 5 then
			local ph = 2.0 * g
			for _, sx in { -1, 1 } do
				add(false, PT.Cylinder, V(ph, 0.25, 0.25), CFrame.new(sx * 1.45, y + ph / 2, -1.2) * UPRIGHT,
					if level >= 8 then accent(C.spark) else body(C.steel), if level >= 8 then MAT.Neon else MAT.SmoothPlastic)
			end
		end
		if level >= 7 then
			local s = add(false, PT.Ball, V(0.45, 0.45, 0.45), centre * CFrame.new(0, r + 0.15, 0), accent(C.spark), glow)
			idle(s, IDLE_SPIN, centreY, 0, 0)
		end
	end
	return out, top, muzzle, head
end

-- Part budgets (plinth + pieces + head) and the per-level counts, checked once at load.
TowerModels.BUDGET = { high = 16, low = 6 }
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
		kickAt = 0, kicking = false, tier = 0,
		-- [JUICE] pop / punch: current piece list + head size, pop state
		list = nil, headSize = nil, popping = false, popKind = 0, popAt = 0 }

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
	badge.StudsOffsetWorldSpace = V(0, TowerModels.muzzle(element, 1) + 1.2 - PLINTH_H / 2, 0)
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
	h.popAt = -1e9 -- [JUICE] a running pop ends at the next step (a reused handle is not popped)
	if pool and #pool < FULL_POOL_MAX then
		table.insert(pool, h)
	else
		destroyHandle(h)
	end
end

-- showBadge: whether the level badge may be shown for this tower (own board always; the
-- inspected board only in high quality). Rebuilds the pieces when the level or the quality
-- variant changed; otherwise only toggles the badge.
function TowerModels.applyLevel(h: any, level: number, showBadge: boolean)
	if h.level ~= level or h.low ~= lowQuality then
		local prev = h.level
		local row = Config.towerLevel(h.element, level)
		local pips = math.clamp(row and row.pips or level, 0, 10)
		local list, top, muzzle, head = geometry(h.element, level, lowQuality)
		applyPieces(h, list)
		collectIdle(h, list)
		h.list = list -- [JUICE] pop / punch scale this pose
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
			h.headSize = head.size -- [JUICE]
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
		h.badge.StudsOffsetWorldSpace = V(0, top + 0.9 - PLINTH_H / 2, 0)
		local tier = tierOf(level)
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
		local live = h.level ~= nil and hp ~= nil and hp.Parent ~= nil and not lowQuality and not h.popping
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
		if k > 0 and h.slot == focusSlot and h.level ~= nil and not h.low and not h.popping and n + h.iMoves <= IDLE_MAX then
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

-- ===== [JUICE] build pop / upgrade punch ===================================================

-- Scale factor of a pop at progress u (0..1).
local function popScale(kind: number, u: number): number
	if kind == POP_GROW then
		if u < 0.55 then
			local t = u / 0.55
			return 0.05 + 1.1 * (1 - (1 - t) * (1 - t)) -- 0.05 -> 1.15, ease out
		end
		local t = (u - 0.55) / 0.45
		return 1.15 - 0.15 * (t * t * (3 - 2 * t)) -- settle 1.15 -> 1
	end
	return 1 + 0.12 * math.sin(math.pi * math.min(1, u * 1.25)) * (1 - u * 0.3)
end

-- Writes the model's pose scaled by k about the cell centre (k = 1 is exactly applyLevel's pose).
-- No tables; only the CFrame / Vector3 values of the written parts.
local function poseScaled(h: any, k: number)
	local cf = h.cf
	h.plinth.Size = PLINTH_SIZE * k
	h.plinth.CFrame = cf * CFrame.new(0, PLINTH_H * 0.5 * k, 0)
	local list = h.list
	if list then
		local parts = h.parts
		for i, s in list do
			local p = parts[i]
			if p then
				local c = s.cf
				p.Size = s.size * k
				p.CFrame = if k == 1 then cf * c else cf * (CFrame.new(c.Position * k) * c.Rotation)
			end
		end
	end
	local hp = h.head
	if hp and hp.Parent ~= nil and h.headSize then
		local o = h.headOffset
		hp.Size = h.headSize * k
		if k == 1 then
			hp.CFrame = cf * CFrame.new(0, h.muzzleY, 0) * h.aimRot * o
		else
			hp.CFrame = cf * CFrame.new(0, h.muzzleY * k, 0) * h.aimRot * (CFrame.new(o.Position * k) * o.Rotation)
		end
	end
end

local function stopPop(i: number, restore: boolean)
	local h = popList[i]
	h.popping = false
	if restore then
		poseScaled(h, 1)
	else
		h.plinth.Size = PLINTH_SIZE -- released mid-pop: acquireFull / applyLevel rewrite the rest
	end
	popList[i] = popList[popCount]
	popList[popCount] = nil
	popCount -= 1
end

-- Starts a build pop ("grow") or upgrade punch ("punch") on the full model of a cell
-- (TowerModels.cellKey). No-op in low quality, for proxies and beyond POP_MAX concurrent pops.
-- Returns true if it started. Cosmetic only.
function TowerModels.pop(key: number, kind: string): boolean
	local h = active[key]
	if lowQuality or not h or h.level == nil or h.low then
		return false
	end
	local k = if kind == "grow" then POP_GROW else POP_PUNCH
	if not h.popping then
		if popCount >= POP_MAX then
			return false
		end
		popCount += 1
		popList[popCount] = h
		h.popping = true
	end
	h.popKind = k
	h.popAt = os.clock()
	poseScaled(h, popScale(k, 0)) -- no full-size frame before the first step
	return true
end

-- Per-frame pop step (BoardRenderer's frame loop). Cheap when nothing pops.
function TowerModels.stepPops(now: number)
	local i = 1
	while i <= popCount do
		local h = popList[i]
		if h.level == nil or h.key == nil or lowQuality or h.low then
			stopPop(i, h.level ~= nil and not lowQuality and not h.low)
		else
			local u = (now - h.popAt) / POP_DUR[h.popKind]
			if u >= 1 then
				stopPop(i, true)
			else
				poseScaled(h, popScale(h.popKind, u))
				i += 1
			end
		end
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
	local col = Ui.elementColor(element):Lerp(WHITE, tint * 0.35)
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
	end
end

return TowerModels
