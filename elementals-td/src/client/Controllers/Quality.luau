-- Client performance budget and adaptive quality (client-only; never affects the simulation).
--
-- Two levels: "high" and "low". Low is chosen when
--   * the player forces it (LocalPlayer attribute ETD_Quality = "low"; "high" forces high,
--     "auto"/nil = automatic), or
--   * the device looks like a phone: touch without mouse and a small viewport, or
--   * the measured frame time stays above SLOW_FRAME (20 ms, i.e. < 50 FPS) on average for
--     SUSTAIN seconds during a match (after a warm-up). This is one-way per session so the
--     quality never flaps back and forth.
-- Low quality: attack cues as tiny muzzle flashes only, reduced tower and monster models (see
-- TowerModels / MonsterModels), plain materials, opaque route line, fewer health bars, tower
-- level badges only on the own board, smaller per-frame rebuild budget, tighter GUI distances.
--
-- Diagnostics: the folder workspace.ETD_Client carries attributes (FrameMs, Quality, Reason,
-- FullTowers, ProxyTowers, Monsters, Cues, ...) refreshed every 2 s, so testers can read the
-- numbers in Studio's Properties pane or via the Developer Console. See docs/PERFORMANCE.md.
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local Players = game:GetService("Players")

local Quality = {}

Quality.SLOW_FRAME = 0.020 -- s; averaged frame time that triggers low quality
Quality.SUSTAIN = 4 -- s the average must stay above SLOW_FRAME
Quality.WARMUP = 6 -- s ignored after a match starts (initial builds, streaming)
Quality.SMALL_VIEWPORT = 600 -- px; min(viewport X, Y) below this on touch = phone
Quality.ATTRIBUTE = "ETD_Quality"

Quality.low = false
Quality.reason = "default"
-- Counters filled in by the renderers; published as attributes for measurement.
Quality.counters = { FullTowers = 0, ProxyTowers = 0, Monsters = 0, Cues = 0, TowerQueue = 0, FreeMonsterParts = 0 }

local listeners: { (boolean) -> () } = {}
local started = false
local measuring = false
local autoLow = false
local ema = 1 / 60
local overFor = 0
local warmupLeft = Quality.WARMUP
local focused = true
local publishIn = 2
local diagFolder: Instance? = nil

local function isSmallTouch(): boolean
	if not (UserInputService.TouchEnabled and not UserInputService.MouseEnabled) then
		return false
	end
	local cam = workspace.CurrentCamera
	if not cam then
		return false
	end
	local vp = cam.ViewportSize
	if vp.X < 2 or vp.Y < 2 then
		return false -- camera not ready yet; re-evaluated when the viewport changes
	end
	return math.min(vp.X, vp.Y) < Quality.SMALL_VIEWPORT
end

local function evaluate()
	local override = Players.LocalPlayer and Players.LocalPlayer:GetAttribute(Quality.ATTRIBUTE)
	local low, reason
	if override == "high" then
		low, reason = false, "override"
	elseif override == "low" then
		low, reason = true, "override"
	elseif isSmallTouch() then
		low, reason = true, "smallTouch"
	elseif autoLow then
		low, reason = true, "slowFrames"
	else
		low, reason = false, "default"
	end
	Quality.reason = reason
	if low ~= Quality.low then
		Quality.low = low
		for _, fn in listeners do
			task.spawn(fn, low)
		end
	end
end

function Quality.isLow(): boolean
	return Quality.low
end

-- fn(low) runs on every change (not immediately).
function Quality.onChanged(fn: (boolean) -> ())
	table.insert(listeners, fn)
end

-- "auto" | "high" | "low"; stored as a client-side attribute (a settings UI can call this).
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
		if measuring and not autoLow then
			if warmupLeft > 0 then
				warmupLeft -= dt
			elseif ema > Quality.SLOW_FRAME then
				overFor += dt
				if overFor >= Quality.SUSTAIN then
					autoLow = true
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
