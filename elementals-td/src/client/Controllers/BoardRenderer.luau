-- Renders everything board-related on the client:
--   * towers of all boards with level of detail (REVIEW M5): full models only for my board and
--     the inspected board (plus a short grace period after switching away), one-part proxies
--     everywhere else. Tower data of all boards stays in State, so switching is instant; the
--     visual upgrade/downgrade is queued and spread over frames (time + count budget per frame),
--     and models/proxies are pooled (TowerModels), so steady state creates no Instances.
--   * monsters of boards with live snapshots: code-built multi-part rigs (MonsterModels, pooled
--     per type, trimmed after a grace period), interpolated, ALL moved with ONE BulkMoveTo per
--     frame with ONE entry per monster (the rig's root; the other pieces are welded to it); rigs
--     that reached their target are skipped until the next snapshot (floating types bob in high
--     quality and stay in the list). Bosses get a gold ground ring; the monster whose info card is
--     open (State.pickedMonster) gets a blue ground disc.
--   * status visuals from the snapshot flags (playtest 1): slowed = icy tint + frost sparkles,
--     burning = orange tint + flame particles, shielded = translucent + ForceField bubble,
--     juggled = subtle violet tint. Particles/bubbles are pooled, high quality only and capped
--     (Quality.budget("statusFx")); low quality keeps the colour tints only.
--   * cosmetic attack cues (AttackCues, high quality only)
--   * alpha Track 10: off-screen culling (a live board whose ground area is outside the camera
--     view gets no per-frame movement; its rigs snap to their target when it comes back), tiered
--     budgets from Quality (bars, status effects, idle animation), and two optional animation
--     hooks for the model tracks (see "Animation hooks" below).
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
local MonsterModels = require(script.Parent.MonsterModels)
local Quality = require(script.Parent.Quality)
local AttackCues = require(script.Parent.AttackCues)

local BoardRenderer = {}

local MONSTER_CAP = 300 -- per board (= Economy.maxAlivePerBoard)
local NEW_RIGS_PER_SNAPSHOT = 32 -- new monster rigs (2-8 Parts) built per snapshot (pool reuse is unlimited)
local FREE_KEEP = { high = 120, low = 80 } -- free monster rigs kept after the grace period
local POOL_GRACE = 10 -- s a surplus of free monster rigs is kept (switching back is instant)
local BOB_SPEED = 2.6 -- rad/s of the idle bob of floating monsters (high quality)
local TRIM_PER_FRAME = 3 -- rigs destroyed per frame while trimming
local BAR_POOL = 60 -- per-tier limit: Quality.budget("bars") (high 60, medium 40, low 24)
local BAR_ZOOM = 60 -- health bars only when the camera is closer than this (keeps noise down)
-- Particle emitters + shield bubbles in use at once: Quality.budget("statusFx") (high 40,
-- medium 16, low 0 - low keeps the colour tints only).
local CULL_INTERVAL = 0.1 -- s between on-screen checks of the live boards
local CULL_MARGIN = 12 -- studs added around a board (monster height, bars) for the check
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
			rec.full = TowerModels.acquireFull(rec.element, cellCF(rec.slot, rec.x, rec.y), towerFolder,
				TowerModels.cellKey(rec.slot, rec.x, rec.y))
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
--
-- Animation hooks (alpha Track 10 with Tracks 2 and 3):
--   * Monster gait / lean / sway (Track 3): the root CFrame of a moving rig comes from
--     MonsterModels.pose(look, rot, body, now, phase) - O(1), no tables - but only on the focused
--     board (State.viewing or my own), while it is on screen and the camera is closer than
--     Quality.budget("animZoom") (high 140, medium 110 studs; low: pose is a no-op anyway). Other
--     boards use the plain rot + body. Settle rule unchanged: a posed rig holds its pose while
--     settled. Bubble / ring / pick disc follow the unposed position.
--   * Boss entrance (Track 3): MonsterModels.bossEntrance when a boss rig is created on the
--     focused board (also as a "boss reveal" when such a board is first inspected).
--   * Tower idle animation (Track 2): driven by AttackCues.step -> TowerModels.animate(now, slot)
--     for the focused board. BoardRenderer.animAllowed() / BoardRenderer.boardVisible(slot) give
--     the same tier/zoom/on-screen gate used for monsters, for Track 2 to apply there.

type MRec = {
	part: Part, -- the rig's root (bar Adornee, particles, pick)
	model: any, -- MonsterModels handle
	phase: number, -- idle bob phase
	aura: Part?,
	look: any,
	from: Vector3,
	to: Vector3,
	rot: CFrame,
	t0: number,
	dur: number,
	flags: number,
	hp: number?, -- nil until the first snapshot record ([JUICE] damage hook)
	hpCode: number,
	stamp: number,
	gx: number?, -- [JUICE] last grid position
	gy: number?,
	settled: boolean,
	frost: ParticleEmitter?,
	burn: ParticleEmitter?,
	bubble: Part?,
}
type Board = { slot: number, active: { [number]: MRec }, count: number, lastAt: number, stamp: number, visible: boolean }

local boards: { [number]: Board } = {}
local freeAuras: { Part } = {}
local recPool: { MRec } = {}
local createdThisSnapshot = 0
-- [JUICE] Presentation hooks (client-only; never change what is rendered or simulated):
--   goneListeners(slot, pos, look, gx, gy, hp) - a monster vanished from a complete snapshot of a
--     live board (killed or leaked; the listener decides from the grid position). pos = body
--     centre (world), gx / gy = last grid position, hp = last hp fraction.
--   damageHook(slot, rec, drop) - optional (nil = no cost): hp fraction dropped on a monster of
--     the focused board between two snapshots. rec is the live record (read-only for the hook).
local goneListeners: { (number, Vector3, any, number, number, number) -> () } = {}
local damageHook: ((number, any, number) -> ())? = nil
local surplusSince = 0
local activeMonsters = 0
local pickedRec: MRec? = nil -- monster with the open info card (gets a disc + a bar at any zoom)
local setPicked: (pick: any) -> () -- defined below (onSnapshot re-resolves the pick, QA MN-1)
local cullAt = 0 -- next on-screen check (os.clock)
local focusSlot: number? = nil -- slot of the focused board (viewing or mine), per frame
local animOn = false -- pose / idle animation allowed this frame (tier, zoom)
local pickDisc: Part
local PICK_COLOR = Color3.fromRGB(52, 132, 255)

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
	if statusFx >= Quality.budget("statusFx") then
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
	if statusFx >= Quality.budget("statusFx") then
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
		b = { slot = slot, active = {}, count = 0, lastAt = 0, stamp = 0, visible = true }
		boards[slot] = b
	end
	return b
end

local function acquireRig(look: any): any?
	local h, created = MonsterModels.acquire(look, createdThisSnapshot < NEW_RIGS_PER_SNAPSHOT)
	if created then
		createdThisSnapshot += 1 -- spread building a big wave over several snapshots
	end
	return h
end

local function acquireAura(size: number, color: Color3?): Part
	local p = table.remove(freeAuras)
	if not p then
		p = newPart(monsterFolder, Enum.PartType.Cylinder, Looks.BOSS_AURA_COLOR, 1)
	end
	p.Color = color or Looks.BOSS_AURA_COLOR -- [Track 3] per-boss ring colour (pooled rings are recoloured)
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
	setStatusFx(rec, false, false, false) -- emitters leave the root before it is pooled
	MonsterModels.release(rec.model)
	rec.model = nil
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
	-- Tints every body piece (slowed / burning / juggled / low-quality shield) and makes the rig
	-- translucent while shielded (high quality).
	MonsterModels.paint(rec.model, flags)
	setStatusFx(rec, bit32.band(flags, 1) ~= 0, bit32.band(flags, 2) ~= 0, bit32.band(flags, 4) ~= 0)
end

local function onSnapshot(decoded: { [number]: { any } }, at: number, live: { [number]: { any } }?)
	local now = os.clock()
	createdThisSnapshot = 0
	local pick = ctx.State.pickedMonster
	local repick = false
	local focusSlotNow = ctx.State.slotOf(ctx.State.viewing or ctx.State.you)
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
					local h = acquireRig(look)
					if h then
						local nr = table.remove(recPool) or ({} :: any)
						nr.part = h.root
						nr.model = h
						nr.phase = (id % 13) * 0.48
						nr.look = look
						nr.from = target
						nr.to = target
						nr.rot = look.rotDefault
						nr.flags = -1
						nr.hp = nil -- [JUICE] no damage number for the first record
						nr.gx = nil
						nr.aura = if look.boss then acquireAura(look.auraSize, look.auraColor) else nil
						b.active[id] = nr
						b.count += 1
						activeMonsters += 1
						rec = nr
						if look.boss and slot == focusSlotNow then
							MonsterModels.bossEntrance(look, target - look.lift) -- [Track 3] boss flourish
						end
						if pick and pick.slot == slot and pick.id == id then
							repick = true -- the card was opened before this rig existed (QA MN-1)
						end
					end
				end
				if rec then
					local dh = damageHook
					if dh and slot == focusSlotNow and rec.hp and m.hp < rec.hp - 0.004 then
						dh(slot, rec, rec.hp - m.hp) -- [JUICE] optional damage numbers
					end
					rec.t0 = now
					rec.dur = dur
					rec.settled = false
					rec.hp = m.hp
					rec.gx = m.x -- [JUICE] last grid position (kill vs leak)
					rec.gy = m.y
					rec.hpCode = m.hpCode or 0
					rec.stamp = stamp
					styleMonster(rec, m.flags or 0)
				end
			end
		end
		local nGone = #goneListeners
		for id, rec in b.active do
			if rec.stamp ~= stamp then
				if nGone > 0 and rec.gx then
					-- [JUICE] vanished from a complete frame: killed or leaked (listeners decide).
					local look = rec.look
					local pos = rec.to - look.lift + look.centre
					for i = 1, nGone do
						goneListeners[i](slot, pos, look, rec.gx, rec.gy, rec.hp or 0)
					end
				end
				release(b, id)
			end
		end
	end
	if repick then
		setPicked(pick) -- also refreshes the bars
	else
		BoardRenderer.updateBars()
	end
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
	local bobOn = Quality.extras() -- floating types bob on the high tier only (as before)
	for _, b in boards do
		if b.count > 0 and b.visible then
			-- Gait / lean / sway (MonsterModels.pose) only on the focused board within the
			-- animation zoom; elsewhere the plain pose (see "Animation hooks").
			local poseOn = animOn and b.slot == focusSlot
			for _, rec in b.active do
				if not rec.settled then
					local look = rec.look
					local a = (now - rec.t0) / rec.dur
					if a >= 1 then
						a = 1
						-- Reached the target: skip until the next snapshot (bobbing rigs keep moving).
						rec.settled = not (bobOn and look.bob > 0)
					end
					local pos = rec.from:Lerp(rec.to, a)
					local body = pos
					if bobOn and look.bob > 0 then
						body = pos + Vector3.new(0, math.sin(now * BOB_SPEED + rec.phase) * look.bob, 0)
					end
					local cf = if poseOn then MonsterModels.pose(look, rec.rot, body, now, rec.phase) else rec.rot + body -- [Track 3] gait / lean / sway
					n += 1
					moveParts[n] = rec.part
					moveCFrames[n] = cf
					local extra = rec.model.extra -- only when MonsterModels.WELDED is off
					if extra then
						local offsets = rec.model.offsets
						for i, p in extra do
							n += 1
							moveParts[n] = p
							moveCFrames[n] = cf * offsets[i]
						end
					end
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
						moveCFrames[n] = CFrame.new(body + look.centre)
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

-- Free monster rigs beyond FREE_KEEP are destroyed a few per frame once the surplus has lasted
-- POOL_GRACE seconds (e.g. after leaving a crowded inspected board).
local function trimPools(now: number)
	local keep = FREE_KEEP[q()]
	if MonsterModels.freeCount() <= keep then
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
	MonsterModels.trim(keep, TRIM_PER_FRAME)
end

local function destroyFreeMonsterParts()
	MonsterModels.clearFree()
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
-- quality budget (Quality.budget("bars")): the picked monster and bosses first - always, at any zoom and even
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
	local limit = math.min(BAR_POOL, Quality.budget("bars"))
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
		if b.count > 0 and b.visible then -- culled boards hold stale positions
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

setPicked = function(pick: any)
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

-- The four bars lie in the 0.5-stud band just outside the build plate (plate edge to -0.5 / bw+0.5).
-- Keep them there: Track 1's plinth frame leaves a 0.6-stud gap next to the plate for this outline.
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

-- Off-screen culling of live boards: the ground footprint of the camera (the four viewport
-- corners projected onto the board plane, as an axis-aligned box) is compared with each board's
-- box. Conservative: if a corner ray misses the ground, every board counts as visible. A board
-- that becomes visible again gets all its rigs re-placed in the next frame.
local function updateCulling(now: number)
	if now < cullAt then
		return
	end
	cullAt = now + CULL_INTERVAL
	local cam = workspace.CurrentCamera
	local cc = ctx.CameraController
	local minX, minZ, maxX, maxZ = math.huge, math.huge, -math.huge, -math.huge
	local all = cam == nil or cc == nil or type(cc.groundPoint) ~= "function"
	if not all then
		local vp = cam.ViewportSize
		for i = 0, 3 do
			local px = if i % 2 == 0 then 0 else vp.X
			local py = if i < 2 then 0 else vp.Y
			local g = cc.groundPoint(Vector2.new(px, py), true)
			if not g then
				all = true
				break
			end
			minX, maxX = math.min(minX, g.X), math.max(maxX, g.X)
			minZ, maxZ = math.min(minZ, g.Z), math.max(maxZ, g.Z)
		end
	end
	local bw, bh = Layout.boardSize()
	for slot, b in boards do
		local vis = true
		if not all then
			local c = Layout.boardCorner(slot)
			vis = c.X - CULL_MARGIN <= maxX and c.X + bw + CULL_MARGIN >= minX and c.Z - CULL_MARGIN <= maxZ and c.Z + bh + CULL_MARGIN >= minZ
		end
		if vis ~= b.visible then
			b.visible = vis
			if vis then
				for _, rec in b.active do
					rec.settled = false
				end
			end
		end
	end
end

-- False only for a live board that is currently off screen (culling above).
function BoardRenderer.boardVisible(slot: number?): boolean
	local b = slot and boards[slot]
	return b == nil or b.visible
end

-- Gate for optional idle animation outside this module (Track 2's TowerModels.animate, driven
-- by AttackCues): true when the tier allows it and the camera is within the animation zoom.
function BoardRenderer.animAllowed(): boolean
	return animOn
end

-- [JUICE] fn(slot, pos, look, gx, gy, hp) runs for every monster that vanished from a complete
-- snapshot of a live board (see goneListeners). Not called when a board stops streaming.
function BoardRenderer.onMonsterGone(fn: (number, Vector3, any, number, number, number) -> ())
	table.insert(goneListeners, fn)
end

-- [JUICE] Optional damage hook for the focused board (nil turns it off; see damageHook).
function BoardRenderer.setDamageHook(fn: ((number, any, number) -> ())?)
	damageHook = fn
end

local function step()
	local now = os.clock()
	local State = ctx.State
	focusSlot = State.slotOf(State.viewing or State.you)
	local animZoom = Quality.budget("animZoom")
	animOn = animZoom > 0 and ctx.CameraController.distance() < animZoom
	updateCulling(now)
	renderMonsters(now)
	local cues = AttackCues.step(now)
	TowerModels.stepPops(now) -- [JUICE] build pop / upgrade punch (no-op when none)
	processQueue()
	checkGrace(now)
	trimPools(now)
	local c = Quality.counters
	c.FullTowers = fullCount
	c.ProxyTowers = proxyCount
	c.Monsters = activeMonsters
	c.Cues = cues
	c.TowerQueue = #queue - queueHead + 1
	c.FreeMonsterParts = MonsterModels.freeCount() -- pooled rigs (name kept for the diagnostics)
	c.StatusFx = statusFx
end

-- Tier change (high <-> medium <-> low): budgets for bars and effects changed. Over-budget
-- effects are dropped by re-styling; bars are re-chosen; animated rigs settle by themselves.
local function onTier()
	for _, b in boards do
		for _, rec in b.active do
			local f = rec.flags
			rec.flags = -1
			setStatusFx(rec, false, false, false)
			styleMonster(rec, f)
			rec.settled = false
		end
	end
	BoardRenderer.updateBars()
end

local function onQuality(low: boolean)
	TowerModels.setQuality(low)
	MonsterModels.setQuality(low)
	AttackCues.setLow(low)
	-- Re-apply materials / shield style to monsters on screen (one-off, not per frame). Their
	-- piece set stays as built; the other variant is used from their next spawn.
	for _, b in boards do
		for _, rec in b.active do
			MonsterModels.applyQuality(rec.model)
			if rec.aura then
				rec.aura.Material = if low then Enum.Material.SmoothPlastic else Enum.Material.Neon
			end
			local f = rec.flags
			rec.flags = -1
			styleMonster(rec, f)
		end
	end
	-- Full models switch to the other quality variant (and badge visibility on the inspected
	-- board depends on quality).
	enqueueSlot(ctx.State.mySlot())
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
	MonsterModels.start(monsterFolder)
	TowerModels.setQuality(Quality.low)
	MonsterModels.setQuality(Quality.low)
	AttackCues.setLow(Quality.low)
	AttackCues.setEnabled(false)
	Quality.onChanged(onQuality)
	Quality.onTierChanged(onTier)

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
		AttackCues.setEnabled(inMatch) -- low quality: muzzle flashes only (AttackCues.setLow)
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
