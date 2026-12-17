-- Procedural monster models (decision D-MODELS: built in code from primitive Parts, no meshes or
-- third-party models). Every monster type is a small rig described in Looks.RIGS (3-6 parts with
-- eyes, bosses up to 10 (Titan with its ground shadow); low quality 1-3, bosses 4). Built once, pooled per
-- (type, quality variant). Eyes are not tinted by status effects (piece.tint = false).
--
-- Movement stays ONE BulkMoveTo entry per monster: the root piece is anchored, every other piece
-- is unanchored, massless, non-colliding and welded to the root (WeldConstraint), so moving the
-- root carries the whole rig (the engine moves welded parts with an anchored root; no per-piece
-- Lua work per frame). Fallback: with WELDED = false every piece is anchored and the renderer adds
-- h.extra[i] at rootCFrame * h.offsets[i] to the same BulkMoveTo (k entries per monster).
--
-- The root carries everything that attaches to a monster: health bar Adornee, status particles,
-- the info-card pick position. Status colours are applied to all body pieces (not Neon accents)
-- only when the snapshot flags change (paint).
--
-- Character motion (Track 3, alpha): MonsterModels.pose turns the renderer's root CFrame into a
-- posed one (gait bounce, hover flutter, sway, nod, swarm cluster offset) from Looks.monster[id]
-- .motion. It is O(1) per monster and only changes the ONE root CFrame that already goes into
-- the BulkMoveTo, so welded pieces (and the WELDED = false fallback, which places extras at
-- cf * offsets) follow. High quality only; low quality returns the unposed CFrame.
-- Boss entrance (MonsterModels.bossEntrance): a short pooled ring + light pillar at the boss's
-- feet, client-only, high quality only, tweened by the engine (no per-frame Lua work).
local TweenService = game:GetService("TweenService")

local MonsterModels = {}

MonsterModels.WELDED = true
-- Park position of pooled rigs. Above workspace.FallenPartsDestroyHeight (default -500) because
-- the welded pieces are unanchored.
local PARK = CFrame.new(0, -300, 0)

local MAT = Enum.Material
local SLOW_COLOR = Color3.fromRGB(150, 210, 255)
local BURN_COLOR = Color3.fromRGB(255, 140, 60)
local SHIELD_COLOR = Color3.fromRGB(235, 245, 255)
local JUGGLE_COLOR = Color3.fromRGB(255, 235, 110) -- sunny yellow: no monster body is yellow (D-GFX-V1)

local folder: Instance? = nil
local lowQuality = false
local freeHigh: { [string]: { any } } = {}
local freeLow: { [string]: { any } } = {}
local freeCount = 0

-- Low quality: no Glass (transparency/refraction cost) and no Neon on monsters.
local function materialFor(pc: any, low: boolean): Enum.Material
	if low and (pc.material == MAT.Glass or pc.material == MAT.Neon) then
		return MAT.SmoothPlastic
	end
	return pc.material
end

local function newPart(pc: any, low: boolean): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.Massless = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Shape = pc.type
	p.Size = pc.size
	p.Material = materialFor(pc, low)
	p.Color = pc.color
	p.Transparency = 1 -- hidden until painted
	p.CFrame = PARK * pc.cf
	p.Parent = folder
	return p
end

-- Handle = { look, low, root, parts = { Part }, pieces = { piece }, extra?, offsets? }
local function build(look: any): any
	local low = lowQuality
	local h = { look = look, low = low, parts = {}, pieces = {} }
	for i, pc in look.pieces do
		if i == 1 or not low or pc.low then
			table.insert(h.parts, newPart(pc, low))
			table.insert(h.pieces, pc)
		end
	end
	h.root = h.parts[1]
	if MonsterModels.WELDED then
		for i = 2, #h.parts do
			local p = h.parts[i]
			local w = Instance.new("WeldConstraint")
			w.Part0 = h.root
			w.Part1 = p
			w.Parent = p
			p.Anchored = false -- after welding (built in place at PARK, so offsets are exact)
		end
	elseif #h.parts > 1 then
		h.extra = {}
		h.offsets = {}
		local inv = h.pieces[1].cf:Inverse()
		for i = 2, #h.parts do
			table.insert(h.extra, h.parts[i])
			table.insert(h.offsets, inv * h.pieces[i].cf)
		end
	end
	return h
end

local function destroy(h: any)
	for _, p in h.parts do
		p:Destroy()
	end
	table.clear(h.parts)
end

function MonsterModels.start(parent: Instance)
	folder = parent
end

-- Returns a pooled rig for `look` (hidden, parked), or a new one if `canCreate`; nil otherwise.
-- Second result: true when a rig was created.
function MonsterModels.acquire(look: any, canCreate: boolean): (any?, boolean)
	local pools = if lowQuality then freeLow else freeHigh
	local list = pools[look.id]
	local h = list and table.remove(list)
	if h then
		freeCount -= 1
		return h, false
	end
	if not canCreate then
		return nil, false
	end
	return build(look), true
end

function MonsterModels.release(h: any)
	h.root.CFrame = PARK * h.pieces[1].cf -- carries the welded pieces
	local extra = h.extra
	if extra then
		for i, p in extra do
			p.CFrame = PARK * h.pieces[i + 1].cf
		end
	end
	for _, p in h.parts do
		p.Transparency = 1
	end
	if h.low ~= lowQuality then
		destroy(h) -- variant of the other quality level: not reused
		return
	end
	local pools = if lowQuality then freeLow else freeHigh
	local list = pools[h.look.id]
	if not list then
		list = {}
		pools[h.look.id] = list
	end
	table.insert(list, h)
	freeCount += 1
end

-- Status colours + transparency from the snapshot flags (1 slowed, 2 burning, 4 shielded,
-- 8 juggled). Called only when the flags or the quality change.
function MonsterModels.paint(h: any, flags: number)
	local slowed = bit32.band(flags, 1) ~= 0
	local burning = bit32.band(flags, 2) ~= 0
	local shielded = bit32.band(flags, 4) ~= 0
	local juggled = bit32.band(flags, 8) ~= 0
	local see = shielded and not lowQuality
	for i, p in h.parts do
		local pc = h.pieces[i]
		if pc.tint then
			local c = pc.color
			if slowed then
				c = c:Lerp(SLOW_COLOR, 0.5)
			end
			if burning then
				c = c:Lerp(BURN_COLOR, 0.45)
			end
			if juggled then
				c = c:Lerp(JUGGLE_COLOR, 0.35)
			end
			if shielded and lowQuality then
				c = c:Lerp(SHIELD_COLOR, 0.45) -- opaque in low quality (no alpha sorting)
			end
			p.Color = c
		end
		local a = if lowQuality then 0 else pc.alpha
		if see and a < 0.3 then
			a = 0.3 -- translucent while the shield holds
		end
		p.Transparency = a
	end
end

-- Re-applies materials of a rig in use after a quality change (its piece set stays as built).
function MonsterModels.applyQuality(h: any)
	for i, p in h.parts do
		p.Material = materialFor(h.pieces[i], lowQuality)
	end
end

-- Pooled rigs of the other variant are destroyed; rigs in use switch at release.
function MonsterModels.setQuality(low: boolean)
	if lowQuality == low then
		return
	end
	lowQuality = low
	local stale = if low then freeHigh else freeLow
	for _, list in stale do
		for _, h in list do
			destroy(h)
			freeCount -= 1
		end
		table.clear(list)
	end
end

-- ===== character motion ====================================================================

-- Posed root CFrame. `rot` = the renderer's rec.rot (yaw * look.rotOffset), `body` = the root
-- position (already including the renderer's idle bob for floating types), `now` = os.clock(),
-- `phase` = the per-monster phase (rec.phase). Allocates only the CFrames it returns (as the
-- unposed `rot + body` does); no tables.
local ZERO_ANGLE = 1e-4
function MonsterModels.pose(look: any, rot: CFrame, body: Vector3, now: number, phase: number): CFrame
	local m = look.motion
	if m == nil or lowQuality then
		return rot + body
	end
	local t = now * m.freq + phase
	local s = math.sin(t)
	local up = math.abs(s) * m.hop + s * m.flut
	local p = body
	local sp = m.spread
	if sp > 0 then
		local a = phase * 4.1 -- fixed spot per monster (phase is stable per id)
		p += Vector3.new(math.cos(a) * sp, up, math.sin(a) * sp)
	elseif up ~= 0 then
		p += Vector3.new(0, up, 0)
	end
	local cf = rot + p
	local axis = m.rollAxis * (s * m.sway) + m.pitchAxis * (math.sin(t * 2) * m.nod)
	local angle = axis.Magnitude
	if angle > ZERO_ANGLE then
		cf *= CFrame.fromAxisAngle(axis / angle, angle)
	end
	return cf
end

-- True when `look` should be re-posed every frame (keeps a settled rig in the move list).
function MonsterModels.animated(look: any): boolean
	return look.motion ~= nil and not lowQuality
end

-- ===== boss entrance flourish ================================================================

local FLOURISH_SETS = 2 -- at most two flourishes at once (several boards / Guardian + Titan)
local FLOURISH_TIME = 0.75
local PILLAR_HEIGHT = 14
local flourishes: { any } = {}
local flourishGen = 0

local function flourishPart(): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.Shape = Enum.PartType.Cylinder
	p.Material = MAT.Neon
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Transparency = 1
	p.Size = Vector3.new(0.1, 1, 1)
	p.CFrame = PARK
	p.Parent = folder
	return p
end

local UPRIGHT = CFrame.Angles(0, 0, math.pi / 2) -- cylinder axis (X) -> vertical
local RING_INFO = TweenInfo.new(FLOURISH_TIME, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local PILLAR_INFO = TweenInfo.new(FLOURISH_TIME * 0.8, Enum.EasingStyle.Quad, Enum.EasingDirection.In)

-- Cosmetic entrance for a boss rig that just appeared at `ground` (board surface under it):
-- an expanding ring in the boss's ring colour and a light pillar that narrows and fades.
-- High quality only; skipped when both pooled sets are busy. Rare (one boss wave per 5), so
-- the two Tween objects per call are fine (not a hot path).
function MonsterModels.bossEntrance(look: any, ground: Vector3)
	if lowQuality or folder == nil or not look.boss then
		return
	end
	local set = nil
	for _, f in flourishes do
		if not f.busy then
			set = f
			break
		end
	end
	if set == nil then
		if #flourishes >= FLOURISH_SETS then
			return
		end
		set = { busy = false, ring = flourishPart(), pillar = flourishPart() }
		table.insert(flourishes, set)
	end
	set.busy = true
	local gen = flourishGen
	local d = look.auraSize
	local color = look.auraColor
	local ring, pillar = set.ring, set.pillar
	ring.Color = color
	ring.Size = Vector3.new(0.14, d * 0.5, d * 0.5)
	ring.CFrame = UPRIGHT + (ground + Vector3.new(0, 0.12, 0))
	ring.Transparency = 0.15
	pillar.Color = color:Lerp(Color3.new(1, 1, 1), 0.5)
	pillar.Size = Vector3.new(PILLAR_HEIGHT, d * 0.55, d * 0.55)
	pillar.CFrame = UPRIGHT + (ground + Vector3.new(0, PILLAR_HEIGHT / 2, 0))
	pillar.Transparency = 0.45
	TweenService:Create(ring, RING_INFO, { Size = Vector3.new(0.14, d * 2.4, d * 2.4), Transparency = 1 }):Play()
	TweenService:Create(pillar, PILLAR_INFO, { Size = Vector3.new(PILLAR_HEIGHT, 0.2, 0.2), Transparency = 1 }):Play()
	task.delay(FLOURISH_TIME + 0.05, function()
		if gen ~= flourishGen then
			return -- cleared meanwhile (parts destroyed)
		end
		ring.Transparency = 1
		pillar.Transparency = 1
		ring.CFrame = PARK
		pillar.CFrame = PARK
		set.busy = false
	end)
end

local function clearFlourishes()
	flourishGen += 1
	for _, f in flourishes do
		f.ring:Destroy()
		f.pillar:Destroy()
	end
	table.clear(flourishes)
end

function MonsterModels.freeCount(): number
	return freeCount
end

-- Destroys up to `maxN` pooled rigs while more than `keep` are pooled (only the current
-- variant can be pooled: setQuality empties the other one). No allocation.
function MonsterModels.trim(keep: number, maxN: number)
	local n = 0
	for _, list in (if lowQuality then freeLow else freeHigh) do
		while #list > 0 and freeCount > keep and n < maxN do
			destroy(table.remove(list))
			freeCount -= 1
			n += 1
		end
		if freeCount <= keep or n >= maxN then
			return
		end
	end
end

function MonsterModels.clearFree()
	clearFlourishes()
	for _, pools in { freeHigh, freeLow } do
		for _, list in pools do
			for _, h in list do
				destroy(h)
			end
			table.clear(list)
		end
	end
	freeCount = 0
end

return MonsterModels
