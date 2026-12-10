-- Purely cosmetic, client-only attack cues: an element attack effect (ElementFx) from a tower to
-- the monster it is probably shooting. Uses only data the client already has (State.towers, the last monster
-- snapshot of the board, the board's distance field and tower range/cooldown from Config).
-- Targeting is approximated as "front-most monster in range" (lowest distance to the exit, like
-- the server); timing is approximated from the cooldown. Never affects gameplay.
--
-- Cost bounds: only the board the camera is focused on (inspected or own); a scan at most every
-- SCAN_INTERVAL; at most MAX_CUES_PER_SCAN cues per scan; the visuals come from ElementFx's fixed
-- part pool (created once); no Instance creation or table allocation per frame.
--
-- Towers aim (high quality): each cue turns the firing tower's head piece towards its target
-- (TowerModels.aim, one CFrame write per cue, plus a short recoil kick) and the attack starts at
-- the head's nozzle tip.
-- Low quality: no projectiles and no aiming - only a tiny element-shaped muzzle flash at the
-- tower's emitter, scanned half as often with half the cues per scan.
--
-- Per element (docs/VISUAL_IDENTITY.md; drawn by ElementFx):
--   Fire  - flame bolt + diamond flame dart, splash disc (splash radius) + embers (area + burn)
--   Water - water stream + droplet, frost ring on the ground + splash (slow)
--   Earth - lobbed boulder (L5+ crystal shard, L10 gem shard), dust disc + rock chips (pierce)
--   Air   - jagged lightning + chain arcs hopping to up to 3 further monsters (chain)
--
-- This module also drives the towers' idle animations (TowerModels.animate: Air ring rotation,
-- Fire core flicker, Water drop bob, Earth gem; focused board, Quality tier "high" only, within
-- BoardRenderer.animAllowed() zoom and while the board is on screen) and the head recoil, because
-- its step already runs every frame from BoardRenderer.
-- Tiers: high = full effects + particles; medium = full effects without particles; low = muzzle
-- flashes only.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Layout = require(Shared.Logic.Layout)

local TowerModels = require(script.Parent.TowerModels)
local ElementFx = require(script.Parent.ElementFx)
local Quality = require(script.Parent.Quality)

local AttackCues = {}

local SCAN_INTERVAL = 0.1
local MAX_CUES_PER_SCAN = 10
local MISS_BACKOFF = 0.3 -- s a tower without a target waits before it is scanned again
local MIN_FREE = 8 -- stop spawning cues in a scan when ElementFx has fewer free parts
local INF = math.huge
local HIT_LIFT = Vector3.new(0, ElementFx.HIT_LIFT, 0)
local LOW_SCAN_INTERVAL = 0.2
local LOW_MAX_CUES_PER_SCAN = 5
local MAX_CHAIN = 3 -- chain hops drawn per Air cue

local ctx: any
local enabled = true
local low = false
local lastScan = 0
local readyAt: { [any]: number } = setmetatable({}, { __mode = "k" }) :: any

-- Scan scratch, reused every scan (index = cell).
local cellStamp: { number } = {}
local cellBest: { number } = {}
local cellKey: { number } = {}
local stamp = 0

-- Chain scratch (Air): hop positions and the snapshot indices already used.
local chainPos: { Vector3 } = { Vector3.zero, Vector3.zero, Vector3.zero, Vector3.zero }
local chainIdx: { number } = { 0, 0, 0, 0 }

-- Up to `hops` chain hops from monster index `first`: each hop goes to the nearest other monster
-- (one representative per cell) within `reach` cells of the previous one. Cosmetic approximation
-- of the server's chain. Returns the number of hops written into chainPos.
local function findChain(slot: number, list: { any }, first: number, hops: number, reach: number, W: number, H: number): number
	local count = 0
	local cur = list[first]
	chainIdx[1], chainIdx[2], chainIdx[3], chainIdx[4] = first, 0, 0, 0
	local r = math.ceil(reach)
	local reach2 = reach * reach
	while count < hops do
		local cx = math.clamp(math.floor(cur.x + 0.5), 1, W)
		local cy = math.clamp(math.floor(cur.y + 0.5), 1, H)
		local best, bestD = 0, INF
		for y = math.max(1, cy - r), math.min(H, cy + r) do
			for x = math.max(1, cx - r), math.min(W, cx + r) do
				local c = (y - 1) * W + x
				if cellStamp[c] == stamp then
					local i = cellBest[c]
					if i ~= chainIdx[1] and i ~= chainIdx[2] and i ~= chainIdx[3] and i ~= chainIdx[4] then
						local m = list[i]
						local dx, dy = m.x - cur.x, m.y - cur.y
						local d2 = dx * dx + dy * dy
						if d2 <= reach2 and d2 < bestD then
							best, bestD = i, d2
						end
					end
				end
			end
		end
		if best == 0 then
			break
		end
		count += 1
		chainIdx[count + 1] = best
		cur = list[best]
		chainPos[count] = Layout.cellToWorld(slot, cur.x, cur.y) + HIT_LIFT
	end
	return count
end

local function spawnCue(slot: number, t: any, m: any, row: any, list: { any }, mi: number, W: number, H: number)
	local base = Layout.cellToWorld(slot, t.x, t.y)
	if low then
		ElementFx.flash(t.element, base + Vector3.new(0, TowerModels.muzzle(t.element, t.level), 0))
		return
	end
	local hitAt = Layout.cellToWorld(slot, m.x, m.y) + HIT_LIFT
	local from = TowerModels.aim(TowerModels.cellKey(slot, t.x, t.y), hitAt)
		or base + Vector3.new(0, TowerModels.muzzle(t.element, t.level), 0)
	local hops = 0
	local special = row.special
	if special and special.kind == "chain" then
		hops = findChain(slot, list, mi, math.min(special.chainTargets or 1, MAX_CHAIN), special.chainRange or 1.5, W, H)
	end
	ElementFx.attack(t.element, t.level, from, hitAt, chainPos, hops)
end

function AttackCues.clear()
	ElementFx.clear()
end

-- Front-most monster per cell for the focused board, then for every ready tower the front-most
-- monster within range (Air: plus its chain hops). Everything is plain number arithmetic.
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
				local best, bestKey = 0, INF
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
											best, bestKey = i, k
										end
									end
								end
							end
						end
					end
				end
				if best > 0 then
					readyAt[t] = now + row.cooldown
					spawnCue(slot, t, list[best], row, list, best, W, H)
					spawned += 1
					if spawned >= (if low then LOW_MAX_CUES_PER_SCAN else MAX_CUES_PER_SCAN) or ElementFx.freeCount() < MIN_FREE then
						break
					end
				else
					readyAt[t] = now + MISS_BACKOFF
				end
			end
		end
	end
end

-- Called every render frame by BoardRenderer. Returns the number of live effect entries.
function AttackCues.step(now: number)
	local live = ElementFx.step(now)
	if enabled and ctx.State.inMatch() then
		if not low then
			-- Recoil always (it resets the head); idle animation only on the high tier, within the
			-- animation zoom and while the focused board is on screen (BoardRenderer's gate).
			local State = ctx.State
			local slot = State.slotOf(State.viewing or State.you)
			local br = ctx.BoardRenderer
			local idleOn = Quality.extras() and br ~= nil and br.animAllowed ~= nil and br.animAllowed()
				and (br.boardVisible == nil or br.boardVisible(slot))
			TowerModels.animate(now, slot, idleOn)
		end
		if now - lastScan >= (if low then LOW_SCAN_INTERVAL else SCAN_INTERVAL) then
			lastScan = now
			scan(now)
		end
	end
	return live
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
		ElementFx.setLow(on)
		AttackCues.clear()
	end
end

function AttackCues.start(c, parent: Instance)
	ctx = c
	ElementFx.start(parent)
end

return AttackCues
