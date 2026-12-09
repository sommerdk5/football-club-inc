-- Renders everything board-related on the client:
--   * towers of all boards with level of detail (REVIEW M5): full models only for my board and
--     the inspected board (plus a short grace period after switching away), one-part proxies
--     everywhere else. Tower data of all boards stays in State, so switching is instant; the
--     visual upgrade/downgrade is queued and spread over frames (time + count budget per frame),
--     and models/proxies are pooled (TowerModels), so steady state creates no Instances.
--   * monsters of boards with live snapshots: pooled Parts (shared free list, trimmed after a
--     grace period), interpolated, ALL moved with ONE BulkMoveTo per frame; parts that reached
--     their target are skipped until the next snapshot. Bosses get a gold ground ring; the monster
--     whose info card is open (State.pickedMonster) gets a blue ground disc.
--   * status visuals from the snapshot flags (playtest 1): slowed = icy tint + frost sparkles,
--     burning = orange tint + flame particles, shielded = translucent + ForceField bubble,
--     juggled = subtle violet tint. Particles/bubbles are pooled, high quality only and capped
--     (STATUS_FX_LIMIT); low quality keeps the colour tints only.
--   * cosmetic attack cues (AttackCues, high quality only)
--   * my predicted route (or the candidate route while previewing a placement)
--   * placement ghosts, range disc, selection ring, outline of my board
-- Per-frame work allocates no tables; it only writes into reused arrays.
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Layout = require(Shared.Logic.Layout)
local Grid = require(Shared.Logic.Grid)

local TowerModels = require(script.Parent.TowerModels)
local Looks = require(script.Parent.Looks)
local Quality = require(script.Parent.Quality)
local AttackCues = require(script.Parent.AttackCues)

local BoardRenderer = {}

local MONSTER_CAP = 300 -- per board (= Economy.maxAlivePerBoard)
local NEW_PARTS_PER_SNAPSHOT = 48 -- new monster Parts created per snapshot (pool reuse is unlimited)
local FREE_KEEP = { high = 160, low = 100 } -- free monster parts kept after the grace period
local POOL_GRACE = 10 -- s a surplus of free monster parts is kept (switching back is instant)
local TRIM_PER_FRAME = 8
local BAR_POOL = 60
local BAR_LIMIT = { high = 60, low = 24 }
local BAR_ZOOM = 60 -- health bars only when the camera is closer than this (keeps noise down)
local STATUS_FX_LIMIT = 40 -- particle emitters + shield bubbles in use at once (high quality)
local VIEW_GRACE = 4 -- s the previously inspected board keeps its full models
local BUILD_BUDGET = { high = 0.0015, low = 0.001 } -- s per frame for tower LOD work
local BUILD_MAX = { high = 32, low = 12 } -- tower LOD changes per frame
local PARK = CFrame.new(0, -500, 0)
local CELL = Layout.CELL
local AURA_ROT = Looks.UPRIGHT

local ctx: any
local root: Folder
local towerFolder: Folder
local monsterFolder: Folder
local fxFolder: Folder

-- ===== helpers ===========================================================================

local function newPart(parent: Instance, shape: Enum.PartType?, color: Color3?, transparency: number?): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Material = Enum.Material.SmoothPlastic
	p.Shape = shape or Enum.PartType.Block
	p.Color = color or Color3.new(1, 1, 1)
	p.Transparency = transparency or 0
	p.CFrame = PARK
	p.Parent = parent
	return p
end

local function cellCF(slot: number, x: number, y: number): CFrame
	return CFrame.new(Layout.cellToWorld(slot, x, y))
end

local function q(): string
	return if Quality.low then "low" else "high"
end

-- ===== towers (level of detail) ============================================================

type TRec = {
	owner: string,
	idx: number,
	slot: number,
	element: string,
	level: number,
	x: number,
	y: number,
	full: any?,
	proxy: Part?,
	proxyLevel: number?,
	queued: boolean,
	dead: boolean,
}

local recs: { [string]: { [number]: TRec } } = {}
local queue: { TRec } = {}
local queueHead = 1
local viewSlot: number? = nil -- inspected opponent's slot (nil = my own board)
local graceUntil: { [number]: number } = {} -- slot -> keeps full detail until this time
local fullCount = 0
local proxyCount = 0

local function isFullSlot(slot: number): boolean
	if slot == ctx.State.mySlot() or slot == viewSlot then
		return true
	end
	local g = graceUntil[slot]
	return g ~= nil and os.clock() < g
end

local function releaseVisuals(rec: TRec)
	if rec.full then
		TowerModels.releaseFull(rec.full)
		rec.full = nil
		fullCount -= 1
	end
	if rec.proxy then
		TowerModels.releaseProxy(rec.proxy)
		rec.proxy = nil
		rec.proxyLevel = nil
		proxyCount -= 1
	end
end

-- Brings one tower to the detail its board needs now. The old representation is released only
-- after the new one exists, so a tower never blinks out while switching.
local function realize(rec: TRec)
	if isFullSlot(rec.slot) then
		local showBadge = rec.slot == ctx.State.mySlot() or not Quality.low
		if not rec.full then
			rec.full = TowerModels.acquireFull(rec.element, cellCF(rec.slot, rec.x, rec.y), towerFolder)
			fullCount += 1
		end
		TowerModels.applyLevel(rec.full, rec.level, showBadge)
		if rec.proxy then
			TowerModels.releaseProxy(rec.proxy)
			rec.proxy = nil
			rec.proxyLevel = nil
			proxyCount -= 1
		end
	else
		if not rec.proxy then
			rec.proxy = TowerModels.acquireProxy(rec.element, rec.level, cellCF(rec.slot, rec.x, rec.y), towerFolder)
			rec.proxyLevel = rec.level
			proxyCount += 1
		elseif rec.proxyLevel ~= rec.level then
			TowerModels.updateProxy(rec.proxy :: Part, rec.element, rec.level, cellCF(rec.slot, rec.x, rec.y))
			rec.proxyLevel = rec.level
		end
		if rec.full then
			TowerModels.releaseFull(rec.full)
			rec.full = nil
			fullCount -= 1
		end
	end
end

local function enqueue(rec: TRec)
	if not rec.queued then
		rec.queued = true
		table.insert(queue, rec)
	end
end

local function enqueueSlot(slot: number?)
	local owner = slot and ctx.State.slotOwner[slot]
	local list = owner and recs[owner]
	if list then
		for _, rec in list do
			enqueue(rec)
		end
	end
end

local function enqueueAll()
	-- Own board first, then the inspected board, then the rest.
	local State = ctx.State
	enqueueSlot(State.mySlot())
	enqueueSlot(viewSlot)
	for _, list in recs do
		for _, rec in list do
			enqueue(rec)
		end
	end
end

-- `immediate`: realise now (own board feedback) instead of queueing.
local function syncTower(owner: string, idx: number, immediate: boolean)
	local State = ctx.State
	local board = State.towers[owner]
	local t = board and board[idx]
	local slot = State.slotOf(owner)
	local byOwner = recs[owner]
	local rec = byOwner and byOwner[idx]
	if not t or not slot then
		if rec and byOwner then
			releaseVisuals(rec)
			rec.dead = true
			byOwner[idx] = nil
		end
		return
	end
	if not byOwner then
		byOwner = {}
		recs[owner] = byOwner
	end
	if not rec then
		rec = {
			owner = owner,
			idx = idx,
			slot = slot,
			element = t.element,
			level = t.level,
			x = t.x,
			y = t.y,
			full = nil,
			proxy = nil,
			proxyLevel = nil,
			queued = false,
			dead = false,
		}
		byOwner[idx] = rec
	elseif rec.element ~= t.element or rec.x ~= t.x or rec.y ~= t.y or rec.slot ~= slot then
		releaseVisuals(rec)
		rec.element, rec.x, rec.y, rec.slot = t.element, t.x, t.y, slot
	end
	local r = rec :: TRec
	r.level = t.level
	if immediate then
		realize(r)
	else
		enqueue(r)
	end
end

local function clearTowers()
	for _, list in recs do
		for _, rec in list do
			releaseVisuals(rec)
			rec.dead = true
		end
	end
	recs = {}
	table.clear(queue)
	queueHead = 1
	table.clear(graceUntil)
	fullCount = 0
	proxyCount = 0
end

local function rebuildTowers()
	clearTowers()
	local State = ctx.State
	viewSlot = State.slotOf(State.viewing)
	for owner, board in State.towers do
		for idx in board do
			syncTower(owner, idx, false)
		end
	end
	-- Re-queue in priority order: own board first, then the inspected board, then the rest.
	for i = queueHead, #queue do
		queue[i].queued = false
	end
	table.clear(queue)
	queueHead = 1
	enqueueAll()
end

local function processQueue()
	local n = #queue
	if queueHead > n then
		return
	end
	local level = q()
	local deadline = os.clock() + BUILD_BUDGET[level]
	local maxN = BUILD_MAX[level]
	local done = 0
	while queueHead <= n do
		local rec = queue[queueHead]
		queueHead += 1
		rec.queued = false
		if not rec.dead then
			realize(rec)
			done += 1
			if done >= maxN or os.clock() > deadline then
				break
			end
		end
	end
	if queueHead > #queue then
		table.clear(queue)
		queueHead = 1
	end
end

local function onView()
	local State = ctx.State
	local newSlot = State.slotOf(State.viewing)
	if newSlot == State.mySlot() then
		newSlot = nil
	end
	if newSlot == viewSlot then
		return
	end
	local old = viewSlot
	viewSlot = newSlot
	if old then
		-- Keep the old board detailed a little longer: flipping back and forth costs nothing.
		graceUntil[old] = os.clock() + VIEW_GRACE
	end
	if newSlot then
		graceUntil[newSlot] = nil
		enqueueSlot(newSlot)
	end
end

local function checkGrace(now: number)
	for slot, t in graceUntil do
		if now >= t then
			graceUntil[slot] = nil
			enqueueSlot(slot)
		end
	end
end

-- ===== monsters ==========================================================================

type MRec = {
	part: Part,
	aura: Part?,
	look: any,
	from: Vector3,
	to: Vector3,
	rot: CFrame,
	t0: number,
	dur: number,
	flags: number,
	hp: number,
	hpCode: number,
	stamp: number,
	settled: boolean,
	frost: ParticleEmitter?,
	burn: ParticleEmitter?,
	bubble: Part?,
}
type Board = { slot: number, active: { [number]: MRec }, count: number, lastAt: number, stamp: number }

local boards: { [number]: Board } = {}
local freeParts: { Part } = {}
local freeAuras: { Part } = {}
local recPool: { MRec } = {}
local partLook: { [Part]: any } = {} -- look currently applied to a (pooled) part
local lookVersion = 0 -- bumps on quality change so pooled parts re-apply their material
local partLookVersion: { [Part]: number } = {}
local createdThisSnapshot = 0
local surplusSince = 0
local activeMonsters = 0
local pickedRec: MRec? = nil -- monster with the open info card (gets a disc + a bar at any zoom)
local pickDisc: Part
local PICK_COLOR = Color3.fromRGB(52, 132, 255)

local SLOW_COLOR = Color3.fromRGB(150, 210, 255)
local BURN_COLOR = Color3.fromRGB(255, 140, 60)
local SHIELD_COLOR = Color3.fromRGB(235, 245, 255)
local JUGGLE_COLOR = Color3.fromRGB(170, 140, 220)
local BUBBLE_COLOR = Color3.fromRGB(150, 220, 255)

-- ===== status effects (pooled) ===========================================================

local freeEmitters: { [string]: { ParticleEmitter } } = { frost = {}, burn = {} }
local freeBubbles: { Part } = {}
local statusFx = 0

local function newEmitter(kind: string): ParticleEmitter
	local e = Instance.new("ParticleEmitter")
	e.Enabled = false
	e.LightInfluence = 0
	e.SpreadAngle = Vector2.new(180, 180)
	if kind == "frost" then
		e.Texture = "rbxasset://textures/particles/sparkles_main.dds"
		e.Color = ColorSequence.new(Color3.fromRGB(200, 235, 255))
		e.LightEmission = 0.5
		e.Rate = 9
		e.Lifetime = NumberRange.new(0.5, 0.9)
		e.Speed = NumberRange.new(0.3, 0.8)
		e.Acceleration = Vector3.new(0, -1.5, 0)
		e.Size = NumberSequence.new(0.35, 0)
	else
		e.Texture = "rbxasset://textures/particles/fire_main.dds"
		e.Color = ColorSequence.new(Color3.fromRGB(255, 190, 70), Color3.fromRGB(255, 80, 30))
		e.LightEmission = 0.8
		e.Rate = 14
		e.Lifetime = NumberRange.new(0.25, 0.45)
		e.Speed = NumberRange.new(1, 2)
		e.Acceleration = Vector3.new(0, 4, 0)
		e.Size = NumberSequence.new(0.6, 0.1)
		e.Transparency = NumberSequence.new(0.2, 1)
	end
	return e
end

local function acquireEmitter(kind: string, part: Part): ParticleEmitter?
	if statusFx >= STATUS_FX_LIMIT then
		return nil
	end
	local e = table.remove(freeEmitters[kind]) or newEmitter(kind)
	statusFx += 1
	e.Parent = part
	e.Enabled = true
	return e
end

local function releaseEmitter(kind: string, e: ParticleEmitter)
	e.Enabled = false
	e:Clear()
	e.Parent = fxFolder
	statusFx -= 1
	table.insert(freeEmitters[kind], e)
end

local function acquireBubble(size: number): Part?
	if statusFx >= STATUS_FX_LIMIT then
		return nil
	end
	local p = table.remove(freeBubbles)
	if not p then
		p = newPart(monsterFolder, Enum.PartType.Ball, BUBBLE_COLOR, 1)
		p.Material = Enum.Material.ForceField
	end
	statusFx += 1
	p.Size = Vector3.new(size, size, size)
	p.Transparency = 0
	return p
end

local function releaseBubble(p: Part)
	p.CFrame = PARK
	p.Transparency = 1
	statusFx -= 1
	table.insert(freeBubbles, p)
end

-- Adds/removes the pooled effects of one monster (only when its flags or the quality change).
local function setStatusFx(rec: any, slowed: boolean, burning: boolean, shielded: boolean)
	local allow = not Quality.low
	if slowed and allow then
		if not rec.frost then
			rec.frost = acquireEmitter("frost", rec.part)
		end
	elseif rec.frost then
		releaseEmitter("frost", rec.frost)
		rec.frost = nil
	end
	if burning and allow then
		if not rec.burn then
			rec.burn = acquireEmitter("burn", rec.part)
		end
	elseif rec.burn then
		releaseEmitter("burn", rec.burn)
		rec.burn = nil
	end
	if shielded and allow then
		if not rec.bubble then
			local size = math.max(rec.look.size.X, rec.look.size.Y, rec.look.size.Z) + 0.9
			rec.bubble = acquireBubble(size)
			rec.settled = false -- placed with the monster in the next frame
		end
	elseif rec.bubble then
		releaseBubble(rec.bubble)
		rec.bubble = nil
	end
end

local function boardData(slot: number): Board
	local b = boards[slot]
	if not b then
		b = { slot = slot, active = {}, count = 0, lastAt = 0, stamp = 0 }
		boards[slot] = b
	end
	return b
end

-- Low quality drops only Glass (transparency/refraction cost); other materials keep their
-- texture so e.g. the plated Armored still reads differently from the Tank.
local function materialFor(look: any): Enum.Material
	if Quality.low and look.material == Enum.Material.Glass then
		return Enum.Material.SmoothPlastic
	end
	return look.material
end

local function applyLook(part: Part, look: any)
	if partLook[part] == look and partLookVersion[part] == lookVersion then
		return
	end
	partLook[part] = look
	partLookVersion[part] = lookVersion
	if part.Shape ~= look.type then
		part.Shape = look.type
	end
	part.Size = look.size
	part.Material = materialFor(look)
end

local function acquirePart(): Part?
	local p = table.remove(freeParts)
	if p then
		return p
	end
	if createdThisSnapshot >= NEW_PARTS_PER_SNAPSHOT then
		return nil -- spread creation of a big wave over several snapshots
	end
	createdThisSnapshot += 1
	return newPart(monsterFolder, nil, nil, 1)
end

local function acquireAura(size: number): Part
	local p = table.remove(freeAuras)
	if not p then
		p = newPart(monsterFolder, Enum.PartType.Cylinder, Looks.BOSS_AURA_COLOR, 1)
	end
	p.Size = Vector3.new(0.12, size, size)
	p.Material = if Quality.low then Enum.Material.SmoothPlastic else Enum.Material.Neon
	p.Transparency = 0.35
	return p
end

local function release(b: Board, id: number)
	local rec = b.active[id]
	if not rec then
		return
	end
	rec.part.CFrame = PARK
	rec.part.Transparency = 1
	table.insert(freeParts, rec.part)
	local aura = rec.aura
	if aura then
		aura.CFrame = PARK
		aura.Transparency = 1
		table.insert(freeAuras, aura)
		rec.aura = nil
	end
	if rec == pickedRec then
		pickedRec = nil
		pickDisc.CFrame = PARK
		pickDisc.Transparency = 1
	end
	setStatusFx(rec, false, false, false)
	b.active[id] = nil
	b.count -= 1
	activeMonsters -= 1
	table.insert(recPool, rec)
end

local function styleMonster(rec: MRec, flags: number)
	if rec.flags == flags then
		return
	end
	rec.flags = flags
	local look = rec.look
	local color = look.color
	if bit32.band(flags, 1) ~= 0 then
		color = color:Lerp(SLOW_COLOR, 0.5)
	end
	local slowed = bit32.band(flags, 1) ~= 0
	local burning = bit32.band(flags, 2) ~= 0
	if burning then
		color = color:Lerp(BURN_COLOR, 0.45)
	end
	if bit32.band(flags, 8) ~= 0 then
		color = color:Lerp(JUGGLE_COLOR, 0.25) -- juggled: subtle
	end
	local shielded = bit32.band(flags, 4) ~= 0
	if shielded and Quality.low then
		color = color:Lerp(SHIELD_COLOR, 0.45) -- opaque in low quality (no alpha sorting)
	end
	rec.part.Color = color
	rec.part.Transparency = if shielded and not Quality.low then 0.3 else 0
	setStatusFx(rec, slowed, burning, shielded)
end

local function onSnapshot(decoded: { [number]: { any } }, at: number, live: { [number]: { any } }?)
	local now = os.clock()
	createdThisSnapshot = 0
	local alive = live or decoded
	for slot, b in boards do
		if alive[slot] == nil and b.count > 0 then
			for id in b.active do
				release(b, id)
			end
		end
	end
	for slot, list in decoded do
		local b = boardData(slot)
		local dur = math.clamp(at - b.lastAt, 0.05, 0.3)
		b.lastAt = at
		b.stamp += 1
		local stamp = b.stamp
		for _, m in list do
			local look = Looks.monster[m.typeId or ""]
			if look then
				local id = m.id
				local target = Layout.cellToWorld(slot, m.x, m.y) + look.lift
				local rec = b.active[id]
				if rec then
					local a = math.clamp((now - rec.t0) / rec.dur, 0, 1)
					local from = rec.from:Lerp(rec.to, a)
					rec.from = from
					rec.to = target
					local dx, dz = target.X - from.X, target.Z - from.Z
					if dx * dx + dz * dz > 0.0025 then
						rec.rot = CFrame.lookAt(Vector3.zero, Vector3.new(dx, 0, dz)) * look.rotOffset
					end
				elseif b.count < MONSTER_CAP then
					local part = acquirePart()
					if part then
						applyLook(part, look)
						local nr = table.remove(recPool) or ({} :: any)
						nr.part = part
						nr.look = look
						nr.from = target
						nr.to = target
						nr.rot = look.rotDefault
						nr.flags = -1
						nr.aura = if look.boss then acquireAura(look.auraSize) else nil
						b.active[id] = nr
						b.count += 1
						activeMonsters += 1
						rec = nr
					end
				end
				if rec then
					rec.t0 = now
					rec.dur = dur
					rec.settled = false
					rec.hp = m.hp
					rec.hpCode = m.hpCode or 0
					rec.stamp = stamp
					styleMonster(rec, m.flags or 0)
				end
			end
		end
		for id, rec in b.active do
			if rec.stamp ~= stamp then
				release(b, id)
			end
		end
	end
	BoardRenderer.updateBars()
end

-- Reused every frame (no per-frame table allocation).
local moveParts: { BasePart } = {}
local moveCFrames: { CFrame } = {}
local moveN = 0

local function renderMonsters(now: number)
	if activeMonsters <= 0 and moveN == 0 then
		return
	end
	local n = 0
	for _, b in boards do
		if b.count > 0 then
			for _, rec in b.active do
				if not rec.settled then
					local a = (now - rec.t0) / rec.dur
					if a >= 1 then
						a = 1
						rec.settled = true -- reached the target: skip until the next snapshot
					end
					local pos = rec.from:Lerp(rec.to, a)
					n += 1
					moveParts[n] = rec.part
					moveCFrames[n] = rec.rot + pos
					local aura = rec.aura
					if aura then
						n += 1
						moveParts[n] = aura
						moveCFrames[n] = AURA_ROT + (pos - rec.look.lift + Vector3.new(0, 0.1, 0))
					end
					local bubble = rec.bubble
					if bubble then
						n += 1
						moveParts[n] = bubble
						moveCFrames[n] = CFrame.new(pos)
					end
					if rec == pickedRec then
						n += 1
						moveParts[n] = pickDisc
						moveCFrames[n] = AURA_ROT + (pos - rec.look.lift + Vector3.new(0, 0.14, 0))
					end
				end
			end
		end
	end
	for i = n + 1, moveN do
		moveParts[i] = nil :: any
		moveCFrames[i] = nil :: any
	end
	moveN = n
	if n > 0 then
		workspace:BulkMoveTo(moveParts, moveCFrames, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

-- Free monster parts beyond FREE_KEEP are destroyed a few per frame once the surplus has lasted
-- POOL_GRACE seconds (e.g. after leaving a crowded inspected board).
local function trimPools(now: number)
	local keep = FREE_KEEP[q()]
	if #freeParts <= keep then
		surplusSince = 0
		return
	end
	if surplusSince == 0 then
		surplusSince = now
		return
	end
	if now - surplusSince < POOL_GRACE then
		return
	end
	for _ = 1, TRIM_PER_FRAME do
		if #freeParts <= keep then
			break
		end
		local p = table.remove(freeParts) :: Part
		partLook[p] = nil
		partLookVersion[p] = nil
		p:Destroy()
	end
end

local function destroyFreeMonsterParts()
	for _, p in freeParts do
		partLook[p] = nil
		partLookVersion[p] = nil
		p:Destroy()
	end
	table.clear(freeParts)
	for _, p in freeAuras do
		p:Destroy()
	end
	table.clear(freeAuras)
	for _, p in freeBubbles do
		p:Destroy()
	end
	table.clear(freeBubbles)
	table.clear(recPool)
	surplusSince = 0
end

-- Health bars: pooled BillboardGuis on the focused board only. Priority order within the
-- quality budget (BAR_LIMIT): the picked monster and bosses first - always, at any zoom and even
-- at full HP, with a pixel minimum size so they stay readable when zoomed out (playtest 1) -
-- then damaged normal monsters, only when zoomed in (BAR_ZOOM).
local bars: { any } = {}
local BAR_GREEN = Color3.fromRGB(90, 210, 110)
local BAR_BOSS = Color3.fromRGB(235, 80, 60)

local function makeBars()
	for i = 1, BAR_POOL do
		local g = Instance.new("BillboardGui")
		g.Size = UDim2.fromScale(2.2, 0.28)
		g.StudsOffsetWorldSpace = Vector3.new(0, 1.6, 0)
		g.LightInfluence = 0
		g.Enabled = false
		local bg = Instance.new("Frame")
		bg.Size = UDim2.fromScale(1, 1)
		bg.BackgroundColor3 = Color3.fromRGB(40, 40, 50)
		bg.BorderSizePixel = 0
		bg.Parent = g
		local stroke = Instance.new("UIStroke")
		stroke.Color = Looks.BOSS_AURA_COLOR
		stroke.Thickness = 2
		stroke.Enabled = false
		stroke.Parent = bg
		local fill = Instance.new("Frame")
		fill.Size = UDim2.fromScale(1, 1)
		fill.BackgroundColor3 = BAR_GREEN
		fill.BorderSizePixel = 0
		fill.Parent = bg
		g.Parent = fxFolder
		bars[i] = { gui = g, fill = fill, stroke = stroke, hp = -1, look = nil, style = "" }
	end
end

local function showBar(bar: any, rec: MRec)
	if bar.gui.Adornee ~= rec.part then
		bar.gui.Adornee = rec.part
	end
	local look = rec.look
	local style = if look.boss then "boss" elseif rec == pickedRec then "picked" else "normal"
	if bar.look ~= look or bar.style ~= style then
		bar.look = look
		bar.style = style
		bar.gui.StudsOffsetWorldSpace = Vector3.new(0, look.halfHeight + 0.6, 0)
		if style == "boss" then
			bar.gui.Size = UDim2.new(3.6, 40, 0.4, 6) -- studs + pixel minimum: readable at any zoom
		elseif style == "picked" then
			bar.gui.Size = UDim2.new(2.2, 26, 0.28, 4)
		else
			bar.gui.Size = UDim2.fromScale(2.2, 0.28)
		end
		bar.gui.AlwaysOnTop = style ~= "normal"
		bar.stroke.Enabled = style ~= "normal"
		bar.stroke.Color = if style == "boss" then Looks.BOSS_AURA_COLOR else PICK_COLOR
		bar.fill.BackgroundColor3 = if style == "boss" then BAR_BOSS else BAR_GREEN
	end
	if not bar.gui.Enabled then
		bar.gui.Enabled = true
	end
	local hp = math.max(0.03, rec.hp or 1)
	if bar.hp ~= hp then
		bar.hp = hp
		bar.fill.Size = UDim2.fromScale(hp, 1)
	end
end

function BoardRenderer.updateBars()
	local i = 0
	local State = ctx.State
	local zoomed = ctx.CameraController.distance() < BAR_ZOOM
	local limit = BAR_LIMIT[q()]
	local slot = State.slotOf(State.viewing or State.you)
	local b = slot and boards[slot]
	if b and b.count > 0 then
		-- 1. Picked monster and bosses: always.
		-- (a picked monster on the other live board gets no bar: bars follow the focused board)
		local picked = pickedRec
		for _, rec in b.active do
			if i >= limit then
				break
			end
			if rec == picked or rec.look.boss then
				i += 1
				showBar(bars[i], rec)
			end
		end
		-- 2. Damaged normal monsters when zoomed in.
		if zoomed then
			for _, rec in b.active do
				if i >= limit then
					break
				end
				if rec ~= picked and not rec.look.boss and rec.hp and rec.hp < 0.995 then
					i += 1
					showBar(bars[i], rec)
				end
			end
		end
	end
	for j = i + 1, BAR_POOL do
		local bar = bars[j]
		if bar.gui.Enabled then
			bar.gui.Enabled = false
			bar.gui.Adornee = nil
		end
	end
end

-- Screen-space monster pick for the info card (mouse and touch). `pos` is in viewport pixels
-- (GetMouseLocation space). Hit radius = the monster's projected size * 1.3, at least
-- `minRadius` px (generous on touch). Parts are not raycast (CanQuery stays off for speed).
function BoardRenderer.pickMonster(pos: Vector2, minRadius: number): (number?, number?)
	local cam = workspace.CurrentCamera
	if not cam then
		return nil, nil
	end
	local bestSlot, bestId, bestD = nil, nil, math.huge
	for slot, b in boards do
		if b.count > 0 then
			for id, rec in b.active do
				local p = rec.part.Position
				local sp, onScreen = cam:WorldToViewportPoint(p)
				if onScreen then
					local centre = Vector2.new(sp.X, sp.Y)
					local d = (centre - pos).Magnitude
					if d < bestD then
						local top = cam:WorldToViewportPoint(p + Vector3.new(0, rec.look.halfHeight + 0.4, 0))
						local r = math.max(minRadius, (Vector2.new(top.X, top.Y) - centre).Magnitude * 1.3)
						if d <= r then
							bestSlot, bestId, bestD = slot, id, d
						end
					end
				end
			end
		end
	end
	return bestSlot, bestId
end

local function setPicked(pick: any)
	local b = pick and boards[pick.slot]
	local rec = b and b.active[pick.id]
	pickedRec = rec
	if rec then
		local size = math.max(rec.look.size.X, rec.look.size.Z) + 0.8
		pickDisc.Size = Vector3.new(0.1, size, size)
		pickDisc.Material = if Quality.low then Enum.Material.SmoothPlastic else Enum.Material.Neon
		pickDisc.Transparency = 0.45
		rec.settled = false -- moved (with the disc) in the next frame
	else
		pickDisc.CFrame = PARK
		pickDisc.Transparency = 1
	end
	BoardRenderer.updateBars()
end

local function clearMonsters()
	for _, b in boards do
		for id in b.active do
			release(b, id)
		end
	end
end

-- ===== route, previews, selection ==========================================================

local routeParts: { Part } = {}
local ROUTE_COLOR = Color3.fromRGB(255, 255, 255)
local ROUTE_OK = Color3.fromRGB(80, 215, 120)
local lastRoute: any = nil
local lastRouteColor: Color3? = nil
local lastRouteSlot: number? = nil
local lastRouteQuality = false

local function drawRoute(slot: number?, grid: any, route: { number }?, color: Color3)
	-- Skip if nothing changed (State.route returns the same cached table while the maze is unchanged).
	if route == lastRoute and color == lastRouteColor and slot == lastRouteSlot and lastRouteQuality == Quality.low then
		return
	end
	lastRoute, lastRouteColor, lastRouteSlot, lastRouteQuality = route, color, slot, Quality.low
	-- Low quality: opaque and thinner (no alpha blending), same merged straight runs.
	local width = if Quality.low then 0.4 else 0.5
	local alpha = if Quality.low then 0 else 0.3
	local used = 0
	if slot and grid and route and #route > 1 then
		-- Merge straight runs into one segment each.
		local i = 1
		while i < #route do
			local ax, ay = Grid.coords(grid, route[i])
			local j = i + 1
			local bx, by = Grid.coords(grid, route[j])
			local dx, dy = bx - ax, by - ay
			while j < #route do
				local nx, ny = Grid.coords(grid, route[j + 1])
				if nx - bx ~= dx or ny - by ~= dy then
					break
				end
				j += 1
				bx, by = nx, ny
			end
			used += 1
			local p = routeParts[used]
			if not p then
				p = newPart(fxFolder, Enum.PartType.Block, ROUTE_COLOR, alpha)
				routeParts[used] = p
			end
			local pa = Layout.cellToWorld(slot, ax, ay) + Vector3.new(0, 0.08, 0)
			local pb = Layout.cellToWorld(slot, bx, by) + Vector3.new(0, 0.08, 0)
			local len = (pb - pa).Magnitude
			p.Size = Vector3.new(width, 0.1, len + width)
			p.CFrame = CFrame.lookAt((pa + pb) / 2, pb)
			p.Color = color
			p.Transparency = alpha
			i = j
		end
	end
	for k = used + 1, #routeParts do
		local p = routeParts[k]
		if p.Transparency < 1 then
			p.Transparency = 1
			p.CFrame = PARK
		end
	end
end

local preview: any = nil
local ghosts: { Part } = {}
local rangeDisc: Part
local selectRing: Part
local outline: { Part } = {}

local function refreshRoute()
	local State = ctx.State
	local slot = State.mySlot()
	if not State.inMatch() or not slot then
		drawRoute(nil, nil, nil, ROUTE_COLOR)
		return
	end
	local grid = State.grid(State.you)
	if preview and preview.route then
		drawRoute(slot, grid, preview.route, ROUTE_OK)
	else
		drawRoute(slot, grid, State.route(State.you), ROUTE_COLOR)
	end
end

local function placeRange(slot: number, x: number, y: number, range: number?, color: Color3)
	if not range then
		if rangeDisc.Transparency < 1 then
			rangeDisc.CFrame = PARK
			rangeDisc.Transparency = 1
		end
		return
	end
	local d = range * 2 * CELL
	rangeDisc.Size = Vector3.new(0.06, d, d)
	rangeDisc.CFrame = cellCF(slot, x, y) * CFrame.new(0, 0.05, 0) * CFrame.Angles(0, 0, math.pi / 2)
	rangeDisc.Color = color
	rangeDisc.Transparency = 0.82
end

-- p = nil | { slot, cells = { {x, y, ok} }, ok, route?, range? }
function BoardRenderer.setPreview(p: any)
	preview = p
	local used = 0
	if p then
		for _, c in p.cells do
			used += 1
			local g = ghosts[used]
			if not g then
				g = newPart(fxFolder, Enum.PartType.Block)
				g.Size = Vector3.new(3.4, 2.4, 3.4)
				ghosts[used] = g
			end
			g.Color = if c.ok then Color3.fromRGB(80, 215, 120) else Color3.fromRGB(235, 80, 80)
			g.Transparency = 0.5
			g.CFrame = cellCF(p.slot, c.x, c.y) * CFrame.new(0, 1.2, 0)
		end
		local first = p.cells[1]
		if first and #p.cells == 1 then
			placeRange(p.slot, first.x, first.y, p.range, if first.ok then Color3.fromRGB(80, 215, 120) else Color3.fromRGB(235, 80, 80))
		else
			placeRange(1, 1, 1, nil, Color3.new())
		end
	else
		local sel = ctx.State.selection
		if not sel then
			placeRange(1, 1, 1, nil, Color3.new())
		end
	end
	for k = used + 1, #ghosts do
		local g = ghosts[k]
		if g.Transparency < 1 then
			g.Transparency = 1
			g.CFrame = PARK
		end
	end
	refreshRoute()
end

local function refreshSelection()
	local State = ctx.State
	local sel = State.selection
	local slot = State.mySlot()
	local t = sel and State.towerAt(State.you, sel.x, sel.y)
	if t and slot then
		selectRing.CFrame = cellCF(slot, t.x, t.y) * CFrame.new(0, 0.06, 0) * CFrame.Angles(0, 0, math.pi / 2)
		selectRing.Transparency = 0.15
		local row = Config.towerLevel(t.element, t.level)
		placeRange(slot, t.x, t.y, row and row.range, Color3.fromRGB(52, 132, 255))
	else
		selectRing.CFrame = PARK
		selectRing.Transparency = 1
		if not preview then
			placeRange(1, 1, 1, nil, Color3.new())
		end
	end
end

local function drawOutline()
	local slot = ctx.State.mySlot()
	local bw, bh = Layout.boardSize()
	local corner = if slot then Layout.boardCorner(slot) else nil
	local specs = {
		{ Vector3.new(bw + 1, 0.2, 0.5), Vector3.new(bw / 2, 0, -0.25) },
		{ Vector3.new(bw + 1, 0.2, 0.5), Vector3.new(bw / 2, 0, bh + 0.25) },
		{ Vector3.new(0.5, 0.2, bh + 1), Vector3.new(-0.25, 0, bh / 2) },
		{ Vector3.new(0.5, 0.2, bh + 1), Vector3.new(bw + 0.25, 0, bh / 2) },
	}
	for i, s in specs do
		local p = outline[i]
		if not p then
			p = newPart(fxFolder, Enum.PartType.Block, Color3.fromRGB(52, 132, 255), 0.2)
			outline[i] = p
		end
		if corner then
			p.Size = s[1]
			p.CFrame = CFrame.new(corner + s[2] + Vector3.new(0, Layout.BOARD_Y + 0.1, 0))
			p.Transparency = 0.2
		else
			p.CFrame = PARK
			p.Transparency = 1
		end
	end
end

-- ===== frame loop / quality ================================================================

local function step()
	local now = os.clock()
	renderMonsters(now)
	local cues = AttackCues.step(now)
	processQueue()
	checkGrace(now)
	trimPools(now)
	local c = Quality.counters
	c.FullTowers = fullCount
	c.ProxyTowers = proxyCount
	c.Monsters = activeMonsters
	c.Cues = cues
	c.TowerQueue = #queue - queueHead + 1
	c.FreeMonsterParts = #freeParts
	c.StatusFx = statusFx
end

local function onQuality(low: boolean)
	TowerModels.setQuality(low)
	AttackCues.setEnabled(not low and ctx.State.inMatch())
	lookVersion += 1
	-- Re-apply materials / shield style to monsters on screen (one-off, not per frame).
	for _, b in boards do
		for _, rec in b.active do
			applyLook(rec.part, rec.look)
			if rec.aura then
				rec.aura.Material = if low then Enum.Material.SmoothPlastic else Enum.Material.Neon
			end
			local f = rec.flags
			rec.flags = -1
			styleMonster(rec, f)
		end
	end
	-- Badge visibility on the inspected board depends on quality.
	enqueueSlot(viewSlot)
	for slot in graceUntil do
		enqueueSlot(slot)
	end
	lastRoute = nil
	refreshRoute()
end

-- ===== lifecycle =========================================================================

function BoardRenderer.start(c)
	ctx = c
	root = Instance.new("Folder")
	root.Name = "ETD_Client"
	root.Parent = workspace
	towerFolder = Instance.new("Folder")
	towerFolder.Name = "Towers"
	towerFolder.Parent = root
	monsterFolder = Instance.new("Folder")
	monsterFolder.Name = "Monsters"
	monsterFolder.Parent = root
	fxFolder = Instance.new("Folder")
	fxFolder.Name = "Fx"
	fxFolder.Parent = root

	Quality.start(root)
	AttackCues.start(ctx, fxFolder)
	TowerModels.setQuality(Quality.low)
	AttackCues.setEnabled(false)
	Quality.onChanged(onQuality)

	rangeDisc = newPart(fxFolder, Enum.PartType.Cylinder, Color3.new(1, 1, 1), 1)
	selectRing = newPart(fxFolder, Enum.PartType.Cylinder, Color3.fromRGB(52, 132, 255), 1)
	selectRing.Size = Vector3.new(0.1, 4.6, 4.6)
	pickDisc = newPart(fxFolder, Enum.PartType.Cylinder, PICK_COLOR, 1)
	makeBars()

	local State = ctx.State
	State.on("init", function()
		clearMonsters()
		AttackCues.clear()
		rebuildTowers()
		drawOutline()
		lastRoute = nil
		refreshRoute()
		refreshSelection()
	end)
	State.on("mode", function(mode)
		local inMatch = mode == "match"
		Quality.setMeasuring(inMatch)
		AttackCues.setEnabled(inMatch and not Quality.low)
		if not inMatch then
			clearTowers()
			clearMonsters()
			TowerModels.clearPools()
			destroyFreeMonsterParts()
			viewSlot = nil
			preview = nil
			BoardRenderer.setPreview(nil)
			drawOutline()
			refreshSelection()
		end
	end)
	State.on("tower", function(owner, idx)
		syncTower(owner, idx, owner == State.you)
		if owner == State.you then
			refreshRoute()
			refreshSelection()
		end
	end)
	State.on("selection", refreshSelection)
	State.on("snapshot", onSnapshot)
	State.on("monsterPick", setPicked)
	State.on("view", function()
		onView()
		BoardRenderer.updateBars()
	end)

	RunService:BindToRenderStep("ETD_Monsters", Enum.RenderPriority.Camera.Value + 2, step)
end

return BoardRenderer
