-- Procedural monster models (decision D-MODELS: built in code from primitive Parts, no meshes or
-- third-party models). Every monster type is a small rig described in Looks.RIGS (2-5 parts,
-- bosses up to 8; low quality 1-3, bosses 3-4). Built once, pooled per (type, quality variant).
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
local MonsterModels = {}

MonsterModels.WELDED = true
-- Park position of pooled rigs. Above workspace.FallenPartsDestroyHeight (default -500) because
-- the welded pieces are unanchored.
local PARK = CFrame.new(0, -300, 0)

local MAT = Enum.Material
local SLOW_COLOR = Color3.fromRGB(150, 210, 255)
local BURN_COLOR = Color3.fromRGB(255, 140, 60)
local SHIELD_COLOR = Color3.fromRGB(235, 245, 255)
local JUGGLE_COLOR = Color3.fromRGB(170, 140, 220)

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
				c = c:Lerp(JUGGLE_COLOR, 0.25) -- subtle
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
