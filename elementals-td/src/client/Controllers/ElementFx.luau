-- Shared, pooled, purely cosmetic element effects (client-only; never affects gameplay).
-- Used by AttackCues (attacks, muzzle flashes) and TowerModels (level-up rings).
--
-- Per element (docs/VISUAL_IDENTITY.md; distinct by SHAPE and MOTION, not colour only):
--   Fire  - Neon flame bolt + a diamond flame dart (Fire's diamond family) flying to the target,
--           then a flash ball + a flat splash disc sized to the tower's splash radius + embers.
--   Water - straight water stream that thins out + a droplet running along it, then a frost ring
--           expanding on the ground around the target (slow) + a splash ball + frost sparkles.
--   Earth - a tumbling boulder lobbed on a high arc (L5+: a diamond crystal shard on a flat arc,
--           L10: a glowing gem shard), then a ground dust disc + two flying rock chips + dust.
--   Air   - a jagged 3-segment lightning bolt, then chain arcs hopping to up to 3 further
--           monsters one after another (cascade), a spark at the hit + sparkles.
-- Every attack also gets a tiny muzzle flash at the nozzle. Projectile size grows with the
-- level; L5 and L10 change the projectile/impact (bigger burst, shard instead of boulder,
-- thicker arcs, glowing frost ring) so milestones also read in combat.
-- Level-up: a ring rises along the tower (element colour); milestone levels 5 and 10 get a
-- double gold ring and gold sparkles.
-- Low quality: only a tiny element-SHAPED muzzle flash (Fire diamond, Water ball, Earth cube,
-- Air disc); no projectiles, no particles, no level-up rings.
--
-- Cost bounds:
--   * one fixed pool of MAX_PARTS Parts created at start (no Instance creation afterwards);
--     decorative pieces (muzzle flash, debris, splash ball, extra lightning segments) are skipped
--     while fewer than SPARE parts are free, so the essential bolt/impact always has a part;
--   * five ParticleEmitters (built-in rbxasset:// textures only) on five invisible anchors, used
--     only through :Emit(n) - never Enabled - and capped by a token bucket (PARTICLE_RATE per s);
--     particles only on the Quality tier "high" (medium: parts only, low: flashes only);
--   * live effects are parallel arrays of numbers/Vector3/CFrames (swap-remove), so the per-frame
--     step allocates no tables or closures; the only per-frame values are the CFrames of moving
--     pieces (unavoidable). Static pieces (bolts, lightning) are positioned once.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Layout = require(Shared.Logic.Layout)

local Ui = require(script.Parent.Ui)
local Looks = require(script.Parent.Looks)
local Quality = require(script.Parent.Quality)

local ElementFx = {}

ElementFx.MAX_PARTS = 96
ElementFx.HIT_LIFT = 1 -- studs above the board surface where attacks hit (monster body height)

local MAX_PARTS = ElementFx.MAX_PARTS
local SPARE = 16 -- decorative pieces need more than this many free parts
local PARTICLE_RATE = 140 -- particles per second (token bucket, high quality only)
local PARTICLE_BURST = 50
local PARK = CFrame.new(0, -520, 0)
local PT = Enum.PartType
local MAT = Enum.Material
local V = Vector3.new
local UP = Vector3.yAxis
local ZERO = Vector3.zero
local IDENT = CFrame.identity
local UPRIGHT = Looks.UPRIGHT -- cylinder axis -> vertical (flat disc)
local FACE_Z = Looks.FACE_Z -- cylinder axis -> Z (disc standing upright, facing the camera)
local DIAG = Looks.DIAG
local ROLL45 = CFrame.Angles(0, 0, math.pi / 4) -- diamond cross-section around the travel axis
local CELL = Layout.CELL
local GROUND_UP = ElementFx.HIT_LIFT - 0.15 -- hit point -> just above the board surface

-- Size modes: how the S0 -> S1 scale applies to the base size.
local SZ_ALL, SZ_KEEP_X, SZ_KEEP_Z = 0, 1, 2

-- Emitters.
local EM_EMBER, EM_FROST, EM_DUST, EM_SPARK, EM_GOLD = 1, 2, 3, 4, 5

local rgb = Color3.fromRGB
local COL = {
	flame = rgb(255, 110, 40),
	fireCore = rgb(255, 214, 90),
	fireHot = rgb(255, 245, 200),
	water = rgb(70, 160, 255),
	waterPale = rgb(185, 230, 255),
	frost = rgb(215, 245, 255),
	rock = rgb(132, 112, 88),
	crystal = rgb(150, 205, 100),
	gem = rgb(210, 255, 150),
	dust = rgb(175, 150, 112),
	bolt = rgb(225, 245, 255),
	boltHot = rgb(255, 255, 255),
	spark = rgb(255, 245, 160),
	gold = rgb(255, 205, 70),
}
local ELEMENT_COL: { [string]: Color3 } = {}
local MUZZLE_COL: { [string]: Color3 } = {
	Fire = COL.fireCore,
	Water = COL.waterPale,
	Earth = COL.gem,
	Air = COL.spark,
}

local folder: Instance? = nil
local low = false
local free: { Part } = {}
local rng = Random.new()

-- Live effects (parallel arrays, 1..n, swap-remove). eP[i] == false: an emit-only entry.
local n = 0
local eP: { any } = {}
local eEmit: { number } = {}
local eStart: { number } = {}
local eDur: { number } = {}
local eA: { Vector3 } = {}
local eB: { Vector3 } = {}
local eArc: { number } = {}
local eSize: { Vector3 } = {}
local eSz: { number } = {}
local eS0: { number } = {}
local eS1: { number } = {}
local eT0: { number } = {}
local eT1: { number } = {}
local eRot: { CFrame } = {}
local eSpin: { number } = {}
local eStatic: { boolean } = {}
local eOn: { boolean } = {}

local emitters: { ParticleEmitter } = {}
local anchors: { Part } = {}
local tokens = PARTICLE_BURST
local lastStep = 0

-- ===== pool ==============================================================================

local function newPart(): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Material = MAT.Neon
	p.Transparency = 1
	p.CFrame = PARK
	p.Parent = folder
	return p
end

-- A free part styled for one effect, or nil if no more than `spare` parts are free.
local function take(spare: number, shape: Enum.PartType, color: Color3, material: Enum.Material): Part?
	if #free <= spare then
		return nil
	end
	local p = table.remove(free) :: Part
	if p.Shape ~= shape then
		p.Shape = shape
	end
	p.Color = color
	if p.Material ~= material then
		p.Material = material
	end
	return p
end

-- Registers a live entry with defaults (static, no scaling, opaque -> invisible). Returns its index.
local function fx(p: Part | false, start: number, dur: number, at: Vector3): number
	n += 1
	local i = n
	eP[i] = p
	eEmit[i] = 0
	eStart[i] = start
	eDur[i] = math.max(dur, 0.01)
	eA[i] = at
	eB[i] = at
	eArc[i] = 0
	eSize[i] = Vector3.one
	eSz[i] = SZ_ALL
	eS0[i] = 1
	eS1[i] = 1
	eT0[i] = 0
	eT1[i] = 1
	eRot[i] = IDENT
	eSpin[i] = 0
	eStatic[i] = true
	eOn[i] = false
	return i
end

-- A static stretched piece from a to b (bolt / stream / lightning segment); thickness th.
local function beam(p: Part, start: number, dur: number, a: Vector3, b: Vector3, th: number): number
	local d = b - a
	local i = fx(p, start, dur, (a + b) / 2)
	eRot[i] = CFrame.lookAt(ZERO, d)
	eSize[i] = V(th, th, d.Magnitude)
	eSz[i] = SZ_KEEP_Z
	return i
end

-- A moving piece from a to b (arc = peak height of a parabola).
local function travel(i: number, a: Vector3, b: Vector3, arc: number)
	eA[i] = a
	eB[i] = b
	eArc[i] = arc
	eStatic[i] = false
end

local function emitLater(kind: number, start: number, at: Vector3, count: number)
	if #emitters == 0 then
		return
	end
	local i = fx(false, start, 0.01, at)
	eEmit[i] = kind
	eS0[i] = count
end

local function park(p: Part)
	p.Transparency = 1
	p.CFrame = PARK
	table.insert(free, p)
end

local function removeAt(i: number)
	local p = eP[i]
	if p then
		park(p)
	end
	local j = n
	if i ~= j then
		eP[i] = eP[j]
		eEmit[i] = eEmit[j]
		eStart[i] = eStart[j]
		eDur[i] = eDur[j]
		eA[i] = eA[j]
		eB[i] = eB[j]
		eArc[i] = eArc[j]
		eSize[i] = eSize[j]
		eSz[i] = eSz[j]
		eS0[i] = eS0[j]
		eS1[i] = eS1[j]
		eT0[i] = eT0[j]
		eT1[i] = eT1[j]
		eRot[i] = eRot[j]
		eSpin[i] = eSpin[j]
		eStatic[i] = eStatic[j]
		eOn[i] = eOn[j]
	end
	eP[j] = nil
	n -= 1
end

-- ===== particles =========================================================================

local function newEmitter(kind: number): ParticleEmitter
	local e = Instance.new("ParticleEmitter")
	e.Enabled = false
	e.LightInfluence = 0
	e.SpreadAngle = Vector2.new(180, 180)
	e.Rate = 0
	if kind == EM_EMBER then
		e.Texture = "rbxasset://textures/particles/fire_main.dds"
		e.Color = ColorSequence.new(rgb(255, 210, 90), rgb(255, 80, 30))
		e.LightEmission = 0.8
		e.Lifetime = NumberRange.new(0.25, 0.45)
		e.Speed = NumberRange.new(3, 6)
		e.Acceleration = V(0, 6, 0)
		e.Size = NumberSequence.new(0.7, 0.1)
		e.Transparency = NumberSequence.new(0.1, 1)
	elseif kind == EM_FROST then
		e.Texture = "rbxasset://textures/particles/sparkles_main.dds"
		e.Color = ColorSequence.new(COL.frost)
		e.LightEmission = 0.6
		e.Lifetime = NumberRange.new(0.35, 0.6)
		e.Speed = NumberRange.new(2, 4)
		e.Acceleration = V(0, -4, 0)
		e.Size = NumberSequence.new(0.45, 0)
	elseif kind == EM_DUST then
		e.Texture = "rbxasset://textures/particles/smoke_main.dds"
		e.Color = ColorSequence.new(COL.dust)
		e.LightEmission = 0
		e.Lifetime = NumberRange.new(0.35, 0.6)
		e.Speed = NumberRange.new(1.5, 3.5)
		e.Acceleration = V(0, -2, 0)
		e.Size = NumberSequence.new(0.9, 1.6)
		e.Transparency = NumberSequence.new(0.35, 1)
	elseif kind == EM_SPARK then
		e.Texture = "rbxasset://textures/particles/sparkles_main.dds"
		e.Color = ColorSequence.new(COL.spark, COL.bolt)
		e.LightEmission = 1
		e.Lifetime = NumberRange.new(0.15, 0.3)
		e.Speed = NumberRange.new(5, 9)
		e.Size = NumberSequence.new(0.4, 0)
	else -- EM_GOLD (milestone level-up)
		e.Texture = "rbxasset://textures/particles/sparkles_main.dds"
		e.Color = ColorSequence.new(COL.gold)
		e.LightEmission = 0.8
		e.Lifetime = NumberRange.new(0.5, 0.9)
		e.Speed = NumberRange.new(2, 5)
		e.Acceleration = V(0, 3, 0)
		e.Size = NumberSequence.new(0.6, 0)
	end
	return e
end

local function doEmit(kind: number, at: Vector3, count: number)
	if low or tokens < count or not Quality.extras() then -- particles: tier "high" only
		return
	end
	local a = anchors[kind]
	local e = emitters[kind]
	if not a or not e then
		return
	end
	tokens -= count
	a.CFrame = CFrame.new(at)
	e:Emit(count)
end

-- ===== frame step ========================================================================

-- Called every render frame (via AttackCues.step). Returns the number of live effects.
function ElementFx.step(now: number): number
	local dt = now - lastStep
	lastStep = now
	if dt > 0 then
		tokens = math.min(PARTICLE_BURST, tokens + dt * PARTICLE_RATE)
	end
	local i = 1
	while i <= n do
		local st = eStart[i]
		if now < st then
			i += 1
			continue
		end
		local u = (now - st) / eDur[i]
		local p = eP[i]
		if p == false then
			doEmit(eEmit[i], eA[i], eS0[i])
			removeAt(i)
			continue
		end
		if u >= 1 then
			removeAt(i)
			continue
		end
		local first = not eOn[i]
		local s0, s1 = eS0[i], eS1[i]
		if first or s0 ~= s1 then
			local k = 1 - (1 - u) * (1 - u) -- ease out
			local s = s0 + (s1 - s0) * k
			local z = eSize[i]
			local mode = eSz[i]
			if mode == SZ_KEEP_X then
				p.Size = V(z.X, z.Y * s, z.Z * s)
			elseif mode == SZ_KEEP_Z then
				p.Size = V(z.X * s, z.Y * s, z.Z)
			else
				p.Size = z * s
			end
		end
		if first or not eStatic[i] then
			local a = eA[i]
			local pos = a + (eB[i] - a) * u
			local arc = eArc[i]
			if arc ~= 0 then
				pos += UP * (arc * 4 * u * (1 - u))
			end
			local spin = eSpin[i]
			if spin ~= 0 then
				local t = spin * (now - st)
				p.CFrame = CFrame.new(pos) * eRot[i] * CFrame.Angles(t, t * 0.7, 0)
			else
				p.CFrame = CFrame.new(pos) * eRot[i]
			end
		end
		local t0 = eT0[i]
		p.Transparency = t0 + (eT1[i] - t0) * u
		eOn[i] = true
		i += 1
	end
	return n
end

-- ===== effects ===========================================================================

local function muzzleFlash(element: string, at: Vector3, sc: number, now: number)
	local p = take(SPARE, PT.Ball, MUZZLE_COL[element] or COL.bolt, MAT.Neon)
	if p then
		local i = fx(p, now, 0.09, at)
		eSize[i] = Vector3.one * (0.9 * sc)
		eS0[i], eS1[i] = 0.35, 1
		eT0[i], eT1[i] = 0.15, 1
	end
end

-- Flat ground disc at `ground` growing to diameter d.
local function groundDisc(spare: number, color: Color3, mat: Enum.Material, ground: Vector3, d: number, start: number, dur: number, a0: number)
	local p = take(spare, PT.Cylinder, color, mat)
	if p then
		local i = fx(p, start, dur, ground)
		eRot[i] = UPRIGHT
		eSize[i] = V(0.12, d, d)
		eSz[i] = SZ_KEEP_X
		eS0[i], eS1[i] = 0.15, 1
		eT0[i], eT1[i] = a0, 1
	end
end

local function fireAttack(level: number, tier: number, sc: number, from: Vector3, to: Vector3, now: number)
	local dir = to - from
	local tt = math.clamp(dir.Magnitude / 60, 0.08, 0.22)
	local hit = now + tt
	-- Bolt (essential): a short-lived Neon streak along the path.
	local p = take(0, PT.Block, COL.flame, MAT.Neon)
	if p then
		local i = beam(p, now, tt + 0.08, from, to, 0.24 * sc)
		eS0[i], eS1[i] = 1, 0.3
		eT0[i], eT1[i] = 0.25, 1
	end
	-- Flame dart: diamond cross-section, flies along the bolt.
	p = take(0, PT.Block, if tier >= 3 then COL.fireHot else COL.fireCore, MAT.Neon)
	if p then
		local i = fx(p, now, tt, from)
		travel(i, from, to, 0.3)
		eRot[i] = CFrame.lookAt(ZERO, dir) * ROLL45
		eSize[i] = V(0.5, 0.5, 1.2) * sc
		eT0[i], eT1[i] = 0, 0.2
	end
	-- Burst flash at the target.
	p = take(SPARE, PT.Ball, if tier >= 2 then COL.fireHot else COL.fireCore, MAT.Neon)
	if p then
		local i = fx(p, hit, 0.18, to)
		eSize[i] = Vector3.one * ((1.4 + 0.4 * (tier - 1)) * sc)
		eS0[i], eS1[i] = 0.4, 1
		eT0[i], eT1[i] = 0.1, 1
	end
	-- Splash disc: shows the splash area (Towers.json splashRadius, cells).
	local row = Config.towerLevel("Fire", level)
	local special = row and row.special
	local r = special and special.splashRadius or 1
	groundDisc(0, COL.flame, MAT.Neon, to - UP * GROUND_UP, 2 * r * CELL * 0.85, hit, 0.24, 0.55)
	emitLater(EM_EMBER, hit, to, 3 + 2 * tier)
end

local function waterAttack(tier: number, sc: number, from: Vector3, to: Vector3, now: number)
	local dir = to - from
	local tt = math.clamp(dir.Magnitude / 80, 0.06, 0.18)
	local hit = now + tt
	-- Stream (essential): thins out while it fades.
	local p = take(0, PT.Block, COL.water, MAT.Neon)
	if p then
		local i = beam(p, now, tt + 0.12, from, to, (0.3 + 0.05 * (tier - 1)) * sc)
		eS0[i], eS1[i] = 1, 0.25
		eT0[i], eT1[i] = 0.2, 1
	end
	-- Droplet running down the stream.
	p = take(SPARE, PT.Ball, COL.waterPale, MAT.Neon)
	if p then
		local i = fx(p, now, tt, from)
		travel(i, from, to, 0)
		eSize[i] = Vector3.one * (0.55 * sc)
		eT0[i], eT1[i] = 0, 0.1
	end
	-- Frost ring on the ground (the slow); glowing from the L10 milestone.
	groundDisc(0, COL.frost, if tier >= 3 then MAT.Neon else MAT.SmoothPlastic, to - UP * GROUND_UP, 3.2 * sc, hit, 0.4, 0.4)
	-- Splash.
	p = take(SPARE, PT.Ball, COL.waterPale, MAT.SmoothPlastic)
	if p then
		local i = fx(p, hit, 0.15, to)
		eSize[i] = Vector3.one * (1.2 * sc)
		eS0[i], eS1[i] = 0.4, 1
		eT0[i], eT1[i] = 0.3, 1
	end
	emitLater(EM_FROST, hit, to, 2 + tier)
end

local function earthAttack(tier: number, sc: number, from: Vector3, to: Vector3, now: number)
	local dir = to - from
	local tt = math.clamp(dir.Magnitude / 40, 0.12, 0.3)
	local hit = now + tt
	-- Projectile (essential): boulder (L1-4), crystal shard (L5-9), glowing gem shard (L10).
	local p
	if tier == 1 then
		p = take(0, PT.Block, COL.rock, MAT.Slate)
	else
		p = take(0, PT.Block, if tier >= 3 then COL.gem else COL.crystal, if tier >= 3 then MAT.Neon else MAT.SmoothPlastic)
	end
	if p then
		local i = fx(p, now, tt, from)
		if tier == 1 then
			travel(i, from, to, 1.6)
			eSize[i] = Vector3.one * (0.8 * sc)
			eSpin[i] = 10
		else
			travel(i, from, to, 0.8)
			eRot[i] = CFrame.lookAt(ZERO, dir) * ROLL45
			eSize[i] = V(0.45, 0.45, 1.2) * sc
		end
		eT0[i], eT1[i] = 0, 0
	end
	-- Dust disc on impact.
	local ground = to - UP * GROUND_UP
	groundDisc(0, COL.dust, MAT.SmoothPlastic, ground, 3.4 * sc, hit, 0.32, 0.4)
	-- Two rock chips flying sideways.
	local flat = V(dir.X, 0, dir.Z)
	if flat.Magnitude > 0.05 then
		local side = V(-flat.Z, 0, flat.X).Unit * 1.4
		local fwd = flat.Unit * 0.6
		for s = -1, 1, 2 do
			local c = take(SPARE, PT.Block, COL.rock, MAT.Slate)
			if c then
				local i = fx(c, hit, 0.3, to)
				travel(i, to, ground + side * s + fwd, 1.1)
				eSize[i] = Vector3.one * (0.4 * sc)
				eS0[i], eS1[i] = 1, 0.4
				eSpin[i] = 12 * s
				eT0[i], eT1[i] = 0, 0.5
			end
		end
	end
	emitLater(EM_DUST, hit, ground + UP * 0.4, 3 + tier)
end

-- One jagged lightning bolt a -> b in `segs` segments (perpendicular jitter, no tables).
local function lightning(a: Vector3, b: Vector3, segs: number, th: number, start: number, dur: number, color: Color3)
	local d = b - a
	local len = d.Magnitude
	if len < 0.1 then
		return
	end
	local flat = V(d.X, 0, d.Z)
	local side = if flat.Magnitude > 0.05 then V(-flat.Z, 0, flat.X).Unit else Vector3.xAxis
	local amp = math.min(0.9, len * 0.14)
	local prev = a
	for k = 1, segs do
		local nextPt
		if k == segs then
			nextPt = b
		else
			nextPt = a + d * (k / segs) + side * (amp * rng:NextNumber(-1, 1)) + UP * (amp * 0.5 * rng:NextNumber(-1, 1))
		end
		local p = take(if k == 1 then 0 else SPARE // 2, PT.Block, color, MAT.Neon)
		if p then
			local i = beam(p, start, dur, prev, nextPt, th)
			eT0[i], eT1[i] = 0, 1
		elseif k == 1 then
			return
		end
		prev = nextPt
	end
end

local function airAttack(tier: number, sc: number, from: Vector3, to: Vector3, chain: { Vector3 }?, chainN: number, now: number)
	local th = (if tier >= 3 then 0.22 else 0.16) * sc
	local color = if tier >= 2 then COL.boltHot else COL.bolt
	lightning(from, to, 3, th, now, 0.13, color)
	-- Chain arcs hop on one after another (cascade).
	if chain then
		local prev = to
		for j = 1, math.min(chainN, 3) do
			local nxt = chain[j]
			local segs = if #free > SPARE + 4 then 2 else 1
			lightning(prev, nxt, segs, th * 0.75, now + 0.035 * j, 0.12, COL.bolt)
			emitLater(EM_SPARK, now + 0.035 * j, nxt, 2)
			prev = nxt
		end
	end
	local p = take(SPARE, PT.Ball, COL.spark, MAT.Neon)
	if p then
		local i = fx(p, now, 0.1, to)
		eSize[i] = Vector3.one * (0.9 * sc)
		eS0[i], eS1[i] = 0.3, 1
		eT0[i], eT1[i] = 0, 1
	end
	emitLater(EM_SPARK, now, to, 2 + tier)
end

-- Low quality: a tiny element-shaped flash at the emitter.
local FLASH = 0.7
function ElementFx.flash(element: string, at: Vector3)
	local now = os.clock()
	local color = ELEMENT_COL[element] or COL.bolt
	local p
	if element == "Water" then
		p = take(0, PT.Ball, color, MAT.Neon)
	elseif element == "Air" then
		p = take(0, PT.Cylinder, color, MAT.Neon)
	else
		p = take(0, PT.Block, color, MAT.Neon)
	end
	if not p then
		return
	end
	local i = fx(p, now, 0.12, at)
	if element == "Fire" then
		eRot[i] = DIAG * CFrame.Angles(math.pi / 4, 0, 0) -- diamond seen from the camera
		eSize[i] = Vector3.one * FLASH
	elseif element == "Air" then
		eRot[i] = FACE_Z
		eSize[i] = V(0.15, FLASH * 1.3, FLASH * 1.3)
	else
		eSize[i] = Vector3.one * FLASH
	end
	eT0[i], eT1[i] = 0.35, 1
end

-- One attack: `from` = nozzle tip, `to` = hit point; for Air, chain[1..chainN] are the chain
-- hops (positions, reused array owned by the caller).
function ElementFx.attack(element: string, level: number, from: Vector3, to: Vector3, chain: { Vector3 }?, chainN: number)
	if not folder then
		return
	end
	if low then
		ElementFx.flash(element, from)
		return
	end
	if (to - from).Magnitude < 0.1 then
		return
	end
	local now = os.clock()
	local tier = if level >= 10 then 3 elseif level >= 5 then 2 else 1
	local sc = 1 + (level - 1) * 0.05
	muzzleFlash(element, from, sc, now)
	if element == "Fire" then
		fireAttack(level, tier, sc, from, to, now)
	elseif element == "Water" then
		waterAttack(tier, sc, from, to, now)
	elseif element == "Earth" then
		earthAttack(tier, sc, from, to, now)
	else
		airAttack(tier, sc, from, to, chain, chainN, now)
	end
end

-- Level-up pop on a full model: a ring rising from the plinth to the model's top (`top`, studs
-- above `base`). Milestones (5, 10): a double gold ring and gold sparkles.
function ElementFx.levelUp(element: string, level: number, base: Vector3, top: number)
	if low or not folder then
		return
	end
	local now = os.clock()
	local milestone = level == 5 or level == 10
	local color = if milestone then COL.gold else (ELEMENT_COL[element] or COL.bolt)
	local rings = if milestone then 2 else 1
	for k = 1, rings do
		local p = take(0, PT.Cylinder, color, MAT.Neon)
		if p then
			local start = now + (k - 1) * 0.15
			local i = fx(p, start, if milestone then 0.7 else 0.5, base + UP * 0.9)
			travel(i, base + UP * 0.9, base + UP * math.max(1.5, top), 0)
			eRot[i] = UPRIGHT
			local d = if milestone then 5 else 4.2
			eSize[i] = V(0.14, d, d)
			eSz[i] = SZ_KEEP_X
			eS0[i], eS1[i] = 0.75, 1.15
			eT0[i], eT1[i] = 0.15, 1
		end
	end
	if milestone then
		emitLater(EM_GOLD, now, base + UP * (top * 0.6), if level == 10 then 18 else 10)
	end
end

-- [JUICE] Kill pop: a squash-pop puff in the monster colour where a monster died (`at` = body
-- centre, `d` = body diameter in studs): a ball that pops from 0.5x to 1.6x and fades, a flat
-- ring on the ground, and (tier "high" only, via doEmit) a few sparkles. Decorative: it only
-- takes parts while more than SPARE are free, so attack bolts always win. Not in low quality.
function ElementFx.puff(color: Color3, at: Vector3, d: number, sparkle: boolean)
	if low or not folder then
		return
	end
	local now = os.clock()
	d = math.clamp(d, 1, 6)
	local p = take(SPARE, PT.Ball, color:Lerp(COL.boltHot, 0.25), MAT.Neon)
	if p then
		local i = fx(p, now, 0.24, at)
		eSize[i] = Vector3.one * d
		eS0[i], eS1[i] = 0.5, 1.6
		eT0[i], eT1[i] = 0.1, 1
	end
	groundDisc(SPARE, color, MAT.Neon, at - UP * (d * 0.45), d * 2.2, now, 0.3, 0.35)
	if sparkle then
		emitLater(EM_SPARK, now, at, 6)
	end
end

-- [JUICE] Milestone celebration (levels 5 and 10, own towers): an extra gold + spark burst on top
-- of levelUp's double ring. Particles only (tier "high"; doEmit's token bucket caps it).
function ElementFx.burst(at: Vector3, big: boolean)
	if low or not folder then
		return
	end
	local now = os.clock()
	emitLater(EM_GOLD, now + 0.12, at, if big then 22 else 14)
	emitLater(EM_SPARK, now + 0.2, at, if big then 12 else 8)
end

-- ===== lifecycle =========================================================================

function ElementFx.freeCount(): number
	return #free
end

function ElementFx.liveCount(): number
	return n
end

function ElementFx.clear()
	while n > 0 do
		removeAt(n)
	end
	for _, e in emitters do
		e:Clear()
	end
end

function ElementFx.setLow(on: boolean)
	if low ~= on then
		low = on
		ElementFx.clear()
	end
end

function ElementFx.start(parent: Instance)
	if folder then
		return
	end
	folder = parent
	for el in Config.Towers.towers do
		ELEMENT_COL[el] = Ui.elementColor(el)
	end
	for _ = 1, MAX_PARTS do
		table.insert(free, newPart())
	end
	for kind = EM_EMBER, EM_GOLD do
		local a = Instance.new("Part")
		a.Anchored = true
		a.CanCollide = false
		a.CanTouch = false
		a.CanQuery = false
		a.CastShadow = false
		a.Transparency = 1
		a.Size = V(0.4, 0.4, 0.4)
		a.CFrame = PARK
		a.Name = "FxAnchor"
		a.Parent = parent
		local e = newEmitter(kind)
		e.Parent = a
		anchors[kind] = a
		emitters[kind] = e
	end
end

return ElementFx
