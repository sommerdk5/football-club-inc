-- Purely cosmetic, client-only attack cues: a short bolt from a tower to the monster it is
-- probably shooting. Uses only data the client already has (State.towers, the last monster
-- snapshot of the board, the board's distance field and tower range/cooldown from Config).
-- Targeting is approximated as "front-most monster in range" (lowest distance to the exit, like
-- the server); timing is approximated from the cooldown. Never affects gameplay.
--
-- Cost bounds: only the board the camera is focused on (inspected or own); a scan at most every
-- SCAN_INTERVAL; at most MAX_CUES_PER_SCAN cues per scan; a fixed pool of MAX_PARTS parts that
-- is created once; no Instance creation or table allocation per frame.
--
-- Towers aim (high quality): each cue turns the firing tower's head piece towards its target
-- (TowerModels.aim, one CFrame write per cue, only on the focused board, which always has full
-- models) and the bolt starts at the head's nozzle tip.
-- Low quality: no bolts and no aiming - only a tiny muzzle flash at the tower's emitter, scanned
-- half as often with half the cues per scan.
--
-- Per element (docs/VISUAL_IDENTITY.md):
--   Fire  - thick orange bolt + small orange burst at the target (area damage)
--   Water - medium blue bolt + pale blue splash (slow)
--   Earth - short heavy olive bolt + rock chip at the target (armour pierce)
--   Air   - thin white bolt + a second bolt chaining to the next monster (chain)
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Layout = require(Shared.Logic.Layout)

local TowerModels = require(script.Parent.TowerModels)

local AttackCues = {}

local MAX_PARTS = 40
local LIFETIME = 0.12
local SCAN_INTERVAL = 0.1
local MAX_CUES_PER_SCAN = 10
local MISS_BACKOFF = 0.3 -- s a tower without a target waits before it is scanned again
local PARK = CFrame.new(0, -520, 0)
local INF = math.huge
local HIT_LIFT = Vector3.new(0, 1, 0)
local FLASH_SIZE = 0.7 -- low-quality muzzle flash
local LOW_SCAN_INTERVAL = 0.2
local LOW_MAX_CUES_PER_SCAN = 5

local STYLE = {
	Fire = { thick = 0.35, color = Color3.fromRGB(255, 140, 50), impact = 1.3, impactColor = Color3.fromRGB(255, 190, 80), impactShape = Enum.PartType.Ball },
	Water = { thick = 0.26, color = Color3.fromRGB(70, 165, 255), impact = 1.1, impactColor = Color3.fromRGB(180, 225, 255), impactShape = Enum.PartType.Ball },
	Earth = { thick = 0.45, color = Color3.fromRGB(130, 150, 70), impact = 0.7, impactColor = Color3.fromRGB(150, 112, 72), impactShape = Enum.PartType.Block },
	Air = { thick = 0.14, color = Color3.fromRGB(235, 248, 255), impact = 0, chain = true },
}

local ctx: any
local folder: Instance? = nil
local enabled = true
local low = false
local free: { Part } = {}
local liveParts: { Part } = {}
local liveUntil: { number } = {}
local liveCount = 0
local lastScan = 0
local readyAt: { [any]: number } = setmetatable({}, { __mode = "k" }) :: any

-- Scan scratch, reused every scan (index = cell).
local cellStamp: { number } = {}
local cellBest: { number } = {}
local cellKey: { number } = {}
local stamp = 0

local function newPart(): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.Material = Enum.Material.Neon
	p.Transparency = 1
	p.CFrame = PARK
	p.Parent = folder
	return p
end

local function take(): Part?
	local p = table.remove(free)
	if not p then
		return nil
	end
	liveCount += 1
	liveParts[liveCount] = p
	liveUntil[liveCount] = os.clock() + LIFETIME
	return p
end

local function bolt(a: Vector3, b: Vector3, thick: number, color: Color3)
	local len = (b - a).Magnitude
	if len < 0.1 then
		return
	end
	local p = take()
	if not p then
		return
	end
	if p.Shape ~= Enum.PartType.Block then
		p.Shape = Enum.PartType.Block
	end
	p.Size = Vector3.new(thick, thick, len)
	p.CFrame = CFrame.lookAt((a + b) / 2, b)
	p.Color = color
	p.Transparency = 0.15
end

local function impact(at: Vector3, size: number, color: Color3, shape: Enum.PartType)
	local p = take()
	if not p then
		return
	end
	if p.Shape ~= shape then
		p.Shape = shape
	end
	p.Size = Vector3.new(size, size, size)
	p.CFrame = CFrame.new(at)
	p.Color = color
	p.Transparency = 0.35
end

local function spawnCue(slot: number, t: any, m: any, chainTo: any?)
	local st = STYLE[t.element]
	if not st then
		return
	end
	local base = Layout.cellToWorld(slot, t.x, t.y)
	if low then
		impact(base + Vector3.new(0, TowerModels.muzzle(t.element, t.level), 0), FLASH_SIZE, st.color, Enum.PartType.Ball)
		return
	end
	local hitAt = Layout.cellToWorld(slot, m.x, m.y) + HIT_LIFT
	local from = TowerModels.aim(TowerModels.cellKey(slot, t.x, t.y), hitAt)
		or base + Vector3.new(0, TowerModels.muzzle(t.element, t.level), 0)
	bolt(from, hitAt, st.thick, st.color)
	if st.impact > 0 then
		impact(hitAt, st.impact, st.impactColor, st.impactShape)
	end
	if st.chain and chainTo then
		bolt(hitAt, Layout.cellToWorld(slot, chainTo.x, chainTo.y) + HIT_LIFT, st.thick * 0.8, st.color)
	end
end

local function park(i: number)
	local p = liveParts[i]
	p.Transparency = 1
	p.CFrame = PARK
	table.insert(free, p)
end

function AttackCues.clear()
	for i = 1, liveCount do
		park(i)
		liveParts[i] = nil :: any
		liveUntil[i] = nil :: any
	end
	liveCount = 0
end

-- Front-most monster per cell for the focused board, then for every ready tower the front-most
-- (and, for Air, the second) monster within range. Everything is plain number arithmetic.
local function scan(now: number)
	local State = ctx.State
	local owner = State.viewing or State.you
	local slot = State.slotOf(owner)
	local list = slot and State.snapshots[slot]
	if not list or #list == 0 then
		return
	end
	local towers = State.towers[owner]
	local g = State.grids[owner]
	if not towers or not g or not g.dist then
		return
	end
	local W, H = g.width, g.height
	local dist = g.dist
	stamp += 1
	for i, m in list do
		local cx = math.clamp(math.floor(m.x + 0.5), 1, W)
		local cy = math.clamp(math.floor(m.y + 0.5), 1, H)
		local c = (cy - 1) * W + cx
		local key = dist[c] or INF
		if cellStamp[c] ~= stamp or key < cellKey[c] then
			cellStamp[c] = stamp
			cellKey[c] = key
			cellBest[c] = i
		end
	end
	local spawned = 0
	for _, t in towers do
		local ready = readyAt[t]
		if ready == nil or now >= ready then
			local row = Config.towerLevel(t.element, t.level)
			if row then
				local range = row.range
				local range2 = range * range
				local reach = range + 0.71
				local reach2 = reach * reach
				local r = math.ceil(range + 0.5)
				local best, bestKey, second, secondKey = 0, INF, 0, INF
				for dy = -r, r do
					local y = t.y + dy
					if y >= 1 and y <= H then
						for dx = -r, r do
							local x = t.x + dx
							if x >= 1 and x <= W and dx * dx + dy * dy <= reach2 then
								local c = (y - 1) * W + x
								if cellStamp[c] == stamp then
									local i = cellBest[c]
									local m = list[i]
									local ex, ey = m.x - t.x, m.y - t.y
									if ex * ex + ey * ey <= range2 then
										local k = cellKey[c]
										if k < bestKey then
											second, secondKey = best, bestKey
											best, bestKey = i, k
										elseif k < secondKey then
											second, secondKey = i, k
										end
									end
								end
							end
						end
					end
				end
				if best > 0 then
					readyAt[t] = now + row.cooldown
					spawnCue(slot, t, list[best], if second > 0 then list[second] else nil)
					spawned += 1
					if spawned >= (if low then LOW_MAX_CUES_PER_SCAN else MAX_CUES_PER_SCAN) or #free < 3 then
						break
					end
				else
					readyAt[t] = now + MISS_BACKOFF
				end
			end
		end
	end
end

-- Called every render frame by BoardRenderer.
function AttackCues.step(now: number)
	if liveCount > 0 then
		local i = 1
		while i <= liveCount do
			if now >= liveUntil[i] then
				park(i)
				-- swap-remove
				liveParts[i] = liveParts[liveCount]
				liveUntil[i] = liveUntil[liveCount]
				liveParts[liveCount] = nil :: any
				liveUntil[liveCount] = nil :: any
				liveCount -= 1
			else
				i += 1
			end
		end
	end
	if enabled and ctx.State.inMatch() and now - lastScan >= (if low then LOW_SCAN_INTERVAL else SCAN_INTERVAL) then
		lastScan = now
		scan(now)
	end
	return liveCount
end

function AttackCues.setEnabled(on: boolean)
	enabled = on
	if not on then
		AttackCues.clear()
	end
end

-- Low quality: muzzle flashes only (see header).
function AttackCues.setLow(on: boolean)
	if low ~= on then
		low = on
		AttackCues.clear()
	end
end

function AttackCues.start(c, parent: Instance)
	ctx = c
	folder = parent
	for _ = 1, MAX_PARTS do
		table.insert(free, newPart())
	end
end

return AttackCues
