-- Client performance budget and adaptive quality (client-only; never affects the simulation).
--
-- Three tiers (alpha Track 10; was two levels):
--   * "high"   - everything (status particles, idle bob/animation hooks, attack bolts, 60 bars).
--   * "medium" - the same models and materials as high (Quality.low stays false, so TowerModels,
--                MonsterModels and AttackCues are unchanged), but the optional extras are cut:
--                fewer status particles, no floating bob, monster gait only up close (camera
--                < 110 studs instead of 140), 40 health bars.
--                Start tier of tablets (touch without mouse, min viewport >= 600 px).
--   * "low"    - Quality.low = true: attack cues as tiny muzzle flashes only, reduced tower and
--                monster models (see TowerModels / MonsterModels), plain materials, opaque route
--                line, 24 health bars, tower level badges only on the own board, smaller per-frame
--                rebuild budget, tighter GUI distances. Start tier of phones.
-- The tier is chosen from
--   * the player's override (LocalPlayer attribute ETD_Quality = "high" | "medium" | "low";
--     "auto"/nil = automatic), else
--   * the device (phone -> low, tablet -> medium, else high), lowered by
--   * measured frame time during a match (after a warm-up): high -> medium when the averaged
--     frame time stays above SLOW_FRAME (20 ms, < 50 FPS) for SUSTAIN s; medium -> low when it
--     stays above VERY_SLOW_FRAME (25 ms, < 40 FPS) for SUSTAIN s. One step at a time, a fresh
--     warm-up after each step, and one-way per session so the quality never flaps.
--
-- API: Quality.low (bool, unchanged meaning), Quality.tier, Quality.extras() (true only on high),
-- Quality.budget(name) (per-tier numbers below), Quality.onChanged(fn(low)) (fires when `low`
-- changes), Quality.onTierChanged(fn(tier)) (fires on every tier change), Quality.setOverride,
-- Quality.isPhone(), Quality.isTouchOnly().
--
-- Diagnostics: the folder workspace.ETD_Client carries attributes (FrameMs, Quality, Tier,
-- Reason, FullTowers, ProxyTowers, Monsters, Cues, ...) refreshed every 2 s, so testers can read
-- the numbers in Studio's Properties pane or via the Developer Console. See docs/PERFORMANCE.md.
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local Players = game:GetService("Players")

local Quality = {}

Quality.SLOW_FRAME = 0.020 -- s; averaged frame time that steps high -> medium
Quality.VERY_SLOW_FRAME = 0.025 -- s; averaged frame time that steps medium -> low
Quality.SUSTAIN = 4 -- s the average must stay above the threshold
Quality.WARMUP = 6 -- s ignored after a match starts (initial builds, streaming)
Quality.STEP_WARMUP = 3 -- s ignored after an automatic step down (the new tier settles)
Quality.SMALL_VIEWPORT = 600 -- px; min(viewport X, Y) below this on touch = phone
Quality.ATTRIBUTE = "ETD_Quality"

-- Per-tier budgets read by the renderers (numbers, so no allocation when read).
local BUDGETS: { [string]: { [string]: number } } = {
	high = { bars = 60, statusFx = 40, animZoom = 140 },
	medium = { bars = 40, statusFx = 16, animZoom = 110 },
	low = { bars = 24, statusFx = 0, animZoom = 0 },
}
local RANK = { high = 3, medium = 2, low = 1 }

Quality.low = false
Quality.tier = "high"
Quality.reason = "default"
-- Counters filled in by the renderers; published as attributes for measurement.
Quality.counters = { FullTowers = 0, ProxyTowers = 0, Monsters = 0, Cues = 0, TowerQueue = 0, FreeMonsterParts = 0 }

local listeners: { (boolean) -> () } = {}
local tierListeners: { (string) -> () } = {}
local started = false
local measuring = false
local autoCap = "high" -- lowest tier reached by slow frames (one-way per session)
local ema = 1 / 60
local overFor = 0
local warmupLeft = Quality.WARMUP
local focused = true
local publishIn = 2
local diagFolder: Instance? = nil

local function viewportMin(): number?
	local cam = workspace.CurrentCamera
	if not cam then
		return nil
	end
	local vp = cam.ViewportSize
	if vp.X < 2 or vp.Y < 2 then
		return nil -- camera not ready yet; re-evaluated when the viewport changes
	end
	return math.min(vp.X, vp.Y)
end

function Quality.isTouchOnly(): boolean
	return UserInputService.TouchEnabled and not UserInputService.MouseEnabled
end

-- Touch without a mouse and a small viewport (phones; tablets are >= SMALL_VIEWPORT).
function Quality.isPhone(): boolean
	if not Quality.isTouchOnly() then
		return false
	end
	local m = viewportMin()
	return m ~= nil and m < Quality.SMALL_VIEWPORT
end

local function minTier(a: string, b: string): string
	return if RANK[a] <= RANK[b] then a else b
end

local function evaluate()
	local override = Players.LocalPlayer and Players.LocalPlayer:GetAttribute(Quality.ATTRIBUTE)
	local tier, reason
	if override == "high" or override == "medium" or override == "low" then
		tier, reason = override, "override"
	else
		if Quality.isPhone() then
			tier, reason = "low", "smallTouch"
		elseif Quality.isTouchOnly() and viewportMin() ~= nil then
			tier, reason = "medium", "tablet"
		else
			tier, reason = "high", "default"
		end
		if RANK[autoCap] < RANK[tier] then
			tier, reason = autoCap, "slowFrames"
		end
	end
	Quality.reason = reason
	local low = tier == "low"
	if tier ~= Quality.tier then
		Quality.tier = tier
		for _, fn in tierListeners do
			task.spawn(fn, tier)
		end
	end
	if low ~= Quality.low then
		Quality.low = low
		for _, fn in listeners do
			task.spawn(fn, low)
		end
	end
end

-- True only on the high tier: optional eye candy (floating bob, tower idle animation; status
-- particles beyond the medium budget).
function Quality.extras(): boolean
	return Quality.tier == "high"
end

-- Per-tier budget: "bars" (health bars), "statusFx" (particle emitters + shield bubbles),
-- "animZoom" (camera distance below which monster gait / idle animation runs; 0 = never).
function Quality.budget(name: string): number
	return BUDGETS[Quality.tier][name] or 0
end

function Quality.isLow(): boolean
	return Quality.low
end

-- fn(low) runs on every change of Quality.low (not immediately).
function Quality.onChanged(fn: (boolean) -> ())
	table.insert(listeners, fn)
end

-- fn(tier) runs on every tier change, including high <-> medium (not immediately).
function Quality.onTierChanged(fn: (string) -> ())
	table.insert(tierListeners, fn)
end

-- "auto" | "high" | "medium" | "low"; stored as a client-side attribute (a settings UI can call
-- this; not persisted in the profile).
function Quality.setOverride(mode: string)
	if Players.LocalPlayer then
		Players.LocalPlayer:SetAttribute(Quality.ATTRIBUTE, if mode == "auto" then nil else mode)
	end
end

function Quality.frameMs(): number
	return ema * 1000
end

-- Called by the renderer on match start / end.
function Quality.setMeasuring(on: boolean)
	measuring = on
	if on then
		warmupLeft = Quality.WARMUP
		overFor = 0
	end
end

local function publish()
	local f = diagFolder
	if not f or not f.Parent then
		return
	end
	f:SetAttribute("FrameMs", math.floor(ema * 10000 + 0.5) / 10)
	f:SetAttribute("Quality", if Quality.low then "low" else "high")
	f:SetAttribute("Tier", Quality.tier)
	f:SetAttribute("Reason", Quality.reason)
	for k, v in Quality.counters do
		f:SetAttribute(k, v)
	end
end

local function onHeartbeat(dt: number)
	-- No allocations here: a few number updates per frame.
	if dt > 0 and dt < 0.25 and focused then
		local a = math.min(1, dt) -- ~1 s time constant
		ema += (dt - ema) * a
		-- Only while the current tier is automatic and can still step down.
		if measuring and Quality.reason ~= "override" and Quality.tier ~= "low" then
			local limit = if Quality.tier == "high" then Quality.SLOW_FRAME else Quality.VERY_SLOW_FRAME
			if warmupLeft > 0 then
				warmupLeft -= dt
			elseif ema > limit then
				overFor += dt
				if overFor >= Quality.SUSTAIN then
					overFor = 0
					warmupLeft = Quality.STEP_WARMUP
					autoCap = minTier(autoCap, if Quality.tier == "high" then "medium" else "low")
					evaluate()
				end
			else
				overFor = math.max(0, overFor - dt)
			end
		end
	end
	publishIn -= dt
	if publishIn <= 0 then
		publishIn = 2
		publish()
	end
end

-- `folder` = the renderer's root folder (diagnostic attributes are written there).
function Quality.start(folder: Instance?)
	diagFolder = folder
	if started then
		return
	end
	started = true
	evaluate()
	RunService.Heartbeat:Connect(onHeartbeat)
	UserInputService.WindowFocused:Connect(function()
		focused = true
	end)
	UserInputService.WindowFocusReleased:Connect(function()
		focused = false
	end)
	UserInputService.LastInputTypeChanged:Connect(evaluate)
	local function watchViewport()
		local cam = workspace.CurrentCamera
		if cam then
			cam:GetPropertyChangedSignal("ViewportSize"):Connect(evaluate)
		end
		evaluate()
	end
	workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(watchViewport)
	watchViewport()
	if Players.LocalPlayer then
		Players.LocalPlayer:GetAttributeChangedSignal(Quality.ATTRIBUTE):Connect(evaluate)
	end
end

return Quality
