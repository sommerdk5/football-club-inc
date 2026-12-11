-- RTS-style angled top-down camera (Scriptable) used during matches.
-- Entrance is at the top of the screen, monsters walk towards the viewer.
--   PC: WASD/arrows, screen-edge, right-drag pan; wheel zoom; Space/Home = focus my maze.
--   Touch: gestures are classified in InputController, which calls panScreen()/zoomBy().
--
-- Playtest 1 (camera off-centre at match start): focusing a board now puts its centre in the
-- middle of the screen area the HUD leaves free (Hud.freeRect), and edge panning only starts
-- after the mouse has really moved inside a focused window since the match started (a cursor
-- resting at a window edge - e.g. on Studio's toolbar - used to drag the camera away at once).
--
-- Alpha Track 10 (phones / tablets):
--   * Framing converts the HUD's design-px free area to viewport px from the HUD ScreenGui's own
--     AbsolutePosition (CoreUISafeInsets: notch, new top bar) instead of mixing in GetGuiInset
--     alone (QA MN-4).
--   * The focus distance is fitted to that free area. Compact (phone-sized) layouts: the board
--     fills the free area (with a small margin), so it is ~30 % larger than at the fixed PC
--     distance. Other screens: the PC default distance, or farther only if it would crop the
--     board (PC framing is unchanged).
--   * Pinch zoom keeps the ground point between the fingers fixed (pinchZoom), and pinching is
--     applied directly, so the board stays glued to the fingers like the two-finger pan.
--   * Returning to the own board (Space/Home, "My maze") also tells the server to stop streaming
--     the previously inspected board (bandwidth).
-- UI device audit (docs/alpha/UI_DEVICE_AUDIT.md): tablets (Ui.layout.class "tablet") also fill
-- the HUD-free area like phones (they used to get the PC distance). A layout change (rotation,
-- resize, class change) re-frames the watched board; a HUD free-area change (drawer / dock / boss
-- banner, Hud.onFreeRectChanged) re-frames it only while the player has not panned or zoomed.
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local Players = game:GetService("Players")
local GuiService = game:GetService("GuiService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Layout = require(Shared.Logic.Layout)
local Config = require(Shared.Config)

local CameraController = {}

local PITCH = math.rad(58)
local MIN_DIST, MAX_DIST = 28, 190
local DEFAULT_DIST = 105
local KEY_PAN_SPEED = 1.1 -- * distance studs per second
local EDGE = 10 -- px

local ctx: any
local active = false
local focus = Vector3.zero
local dist = DEFAULT_DIST
local goalFocus = Vector3.zero
local goalDist = DEFAULT_DIST
local rightDragLast: Vector2? = nil
local edgeArmed = false -- edge panning allowed (mouse moved inside the focused window)
local windowFocused = true
local keys: { [Enum.KeyCode]: boolean } = {}
-- True while the camera still shows the framing of the last focusSlot (no manual pan / zoom since):
-- only then may a HUD or layout change re-frame it without fighting the player.
local autoFramed = false
local framedSlot: number? = nil

local PAN_KEYS = {
	[Enum.KeyCode.W] = Vector3.new(0, 0, -1),
	[Enum.KeyCode.Up] = Vector3.new(0, 0, -1),
	[Enum.KeyCode.S] = Vector3.new(0, 0, 1),
	[Enum.KeyCode.Down] = Vector3.new(0, 0, 1),
	[Enum.KeyCode.A] = Vector3.new(-1, 0, 0),
	[Enum.KeyCode.Left] = Vector3.new(-1, 0, 0),
	[Enum.KeyCode.D] = Vector3.new(1, 0, 0),
	[Enum.KeyCode.Right] = Vector3.new(1, 0, 0),
}

local function bounds(): (Vector3, Vector3)
	local slots = 1
	for _, s in ctx.State.slots do
		slots = math.max(slots, s)
	end
	slots = math.max(slots, 1)
	local lo = Layout.boardCorner(1)
	local bw, bh = Layout.boardSize()
	local hi = Layout.boardCorner(math.min(slots, Config.Match.maxPlayers))
	local cols = math.min(slots, Layout.COLUMNS)
	local maxX = Layout.boardCorner(cols).X + bw
	return Vector3.new(lo.X - 20, 0, lo.Z - 20), Vector3.new(maxX + 20, 0, hi.Z + bh + 20)
end

local function clampFocus(p: Vector3): Vector3
	local lo, hi = bounds()
	return Vector3.new(math.clamp(p.X, lo.X, hi.X), Layout.BOARD_Y, math.clamp(p.Z, lo.Z, hi.Z))
end

-- Intersection of a screen ray with the board plane (y = BOARD_Y). `viewport` = true for
-- GetMouseLocation() coordinates, false for InputObject.Position (inset-adjusted).
function CameraController.groundPoint(pos: Vector2, viewport: boolean?): Vector3?
	local cam = workspace.CurrentCamera
	if not cam then
		return nil
	end
	local ray = if viewport then cam:ViewportPointToRay(pos.X, pos.Y) else cam:ScreenPointToRay(pos.X, pos.Y)
	local dy = ray.Direction.Y
	if math.abs(dy) < 1e-4 then
		return nil
	end
	local t = (Layout.BOARD_Y - ray.Origin.Y) / dy
	if t < 0 then
		return nil
	end
	return ray.Origin + ray.Direction * t
end

-- "Grab the ground" pan: the world point under `from` ends up under `to`.
function CameraController.panScreen(from: Vector2, to: Vector2, viewport: boolean?)
	local a = CameraController.groundPoint(from, viewport)
	local b = CameraController.groundPoint(to, viewport)
	if a and b then
		goalFocus = clampFocus(goalFocus + (a - b))
		focus = clampFocus(focus + (a - b)) -- direct: drag should feel glued to the finger
		autoFramed = false
	end
end

function CameraController.zoomBy(factor: number)
	goalDist = math.clamp(goalDist * factor, MIN_DIST, MAX_DIST)
	autoFramed = false
end

function CameraController.distance(): number
	return dist
end

-- Two-finger pinch: zoom by `factor` (< 1 = closer) around the screen point `center`
-- (InputObject.Position space, or viewport px with `viewport` = true), so the ground under the
-- fingers stays put. Applied directly (no easing) like panScreen.
function CameraController.pinchZoom(center: Vector2, factor: number, viewport: boolean?)
	local newDist = math.clamp(goalDist * factor, MIN_DIST, MAX_DIST)
	autoFramed = false
	local before = CameraController.groundPoint(center, viewport)
	dist = newDist
	goalDist = newDist
	focus = goalFocus -- settle any easing first so the correction below is exact
	local cam = workspace.CurrentCamera
	if cam then
		local offset = Vector3.new(0, math.sin(PITCH), math.cos(PITCH)) * dist
		cam.CFrame = CFrame.lookAt(focus + offset, focus)
	end
	local after = CameraController.groundPoint(center, viewport)
	if before and after then
		goalFocus = clampFocus(goalFocus + (before - after))
		focus = goalFocus
	end
end

-- Ground point (y = BOARD_Y) seen through viewport pixel `px` by a camera looking at `at` from
-- distance `d` (same pose as apply()), without moving the real camera.
local function groundThrough(px: Vector2, at: Vector3, d: number): Vector3?
	local cam = workspace.CurrentCamera
	if not cam then
		return nil
	end
	local vp = cam.ViewportSize
	if vp.Y <= 0 then
		return nil
	end
	local offset = Vector3.new(0, math.sin(PITCH), math.cos(PITCH)) * d
	local cf = CFrame.lookAt(at + offset, at)
	local t = math.tan(math.rad(cam.FieldOfView) / 2)
	local half = vp.Y / 2
	local dir = cf:VectorToWorldSpace(Vector3.new((px.X - vp.X / 2) / half * t, -(px.Y - half) / half * t, -1))
	if math.abs(dir.Y) < 1e-4 then
		return nil
	end
	local origin = cf.Position
	local k = (Layout.BOARD_Y - origin.Y) / dir.Y
	if k < 0 then
		return nil
	end
	return origin + dir * k
end

-- Viewport-px origin of the HUD's design-px coordinates. GUI AbsolutePosition is measured below
-- the GUI inset, so viewport = AbsolutePosition + GetGuiInset(); the ScreenGui's own position
-- carries the CoreUISafeInsets offset (notch, new top bar) that GetGuiInset alone misses (QA MN-4).
local function guiOrigin(): Vector2
	local inset = GuiService:GetGuiInset()
	local pg = Players.LocalPlayer and Players.LocalPlayer:FindFirstChild("PlayerGui")
	local gui = pg and (pg:FindFirstChild("ETD_Hud") or pg:FindFirstChild("ETD_LayoutProbe"))
	if gui and gui:IsA("ScreenGui") then
		return gui.AbsolutePosition + inset
	end
	return inset
end

-- The HUD-free screen area in viewport px (l, t, r, b), or nil.
local function freeArea(): (number?, number?, number?, number?)
	local hud = ctx and ctx.Hud
	if not hud or type(hud.freeRect) ~= "function" then
		return nil
	end
	local ok, l, t, r, b = pcall(hud.freeRect)
	if not ok or not l then
		return nil
	end
	local Ui = ctx.Ui
	local s = if Ui and Ui.layout then Ui.layout.scale else 1
	local o = guiOrigin()
	return o.X + l * s, o.Y + t * s, o.X + r * s, o.Y + b * s
end

-- Focus point that shows `center` in the middle of the HUD-free screen area.
local function framedFocus(center: Vector3, d: number): Vector3
	local cam = workspace.CurrentCamera
	local l, t, r, b = freeArea()
	if not cam or not l then
		return center
	end
	local want = Vector2.new((l + (r :: number)) / 2, ((t :: number) + (b :: number)) / 2)
	local vp = cam.ViewportSize
	local mid = Vector2.new(vp.X / 2, vp.Y / 2)
	local a = groundThrough(mid, center, d)
	local g = groundThrough(want, center, d)
	if not a or not g then
		return center
	end
	-- Moving the camera along the ground plane moves every ground point by the same vector.
	local delta = g - a
	return center - Vector3.new(delta.X, 0, delta.Z)
end

-- Viewport px of world point `w` for a camera looking at `at` from distance `d` (apply() pose).
local function project(w: Vector3, at: Vector3, d: number, vp: Vector2, t: number): (number, number, boolean)
	local offset = Vector3.new(0, math.sin(PITCH), math.cos(PITCH)) * d
	local cf = CFrame.lookAt(at + offset, at)
	local p = cf:PointToObjectSpace(w)
	if p.Z >= -0.1 then
		return 0, 0, false
	end
	local half = vp.Y / 2
	return vp.X / 2 + (p.X / -p.Z) / t * half, half - (p.Y / -p.Z) / t * half, true
end

local FIT_MARGIN = 0.03 -- of the free area's size, kept clear on each side (fill layouts)

-- Layouts whose board should FILL the HUD-free area (touch screens: phones and tablets; the
-- bigger board makes cells easier to hit). Ui.layout.class (responsive pass) when present, else
-- the older compact / touch flags. Desktop keeps the fixed PC distance.
local function fillLayout(): boolean
	local Ui = ctx.Ui
	local L = Ui and Ui.layout
	if not L then
		return false
	end
	if L.class ~= nil then
		return L.class == "phone" or L.class == "tablet"
	end
	return L.compact == true or L.tap == true or L.touch == true
end

-- Camera distance for focusing board `slot` (see header): phone and tablet layouts get the
-- smallest distance at which the whole board (framed by framedFocus) fits the HUD-free area;
-- desktop gets DEFAULT_DIST unless that crops the board. Bisection, ~12 framings, on focus only.
local function fitDistance(slot: number): number
	local cam = workspace.CurrentCamera
	local l, top, r, bottom = freeArea()
	if not cam or not l then
		return DEFAULT_DIST
	end
	local compact = fillLayout()
	if compact then
		local mx = ((r :: number) - l) * FIT_MARGIN
		local my = ((bottom :: number) - (top :: number)) * FIT_MARGIN
		l, r = l + mx, (r :: number) - mx
		top, bottom = (top :: number) + my, (bottom :: number) - my
	end
	local vp = cam.ViewportSize
	if vp.X < 2 or vp.Y < 2 then
		return DEFAULT_DIST
	end
	local t = math.tan(math.rad(cam.FieldOfView) / 2)
	local center = Layout.boardCenter(slot)
	local corner = Layout.boardCorner(slot) + Vector3.new(0, Layout.BOARD_Y, 0)
	local bw, bh = Layout.boardSize()
	local function fits(d: number): boolean
		local at = framedFocus(center, d)
		for i = 0, 3 do
			local w = corner + Vector3.new(if i % 2 == 0 then 0 else bw, 0, if i < 2 then 0 else bh)
			local x, y, ok = project(w, at, d, vp, t)
			if not ok or x < (l :: number) or x > (r :: number) or y < (top :: number) or y > (bottom :: number) then
				return false
			end
		end
		return true
	end
	local lo = if compact then MIN_DIST else DEFAULT_DIST
	if fits(lo) then
		return lo
	end
	if not fits(MAX_DIST) then
		return MAX_DIST
	end
	local hi = MAX_DIST
	for _ = 1, 10 do
		local mid = (lo + hi) / 2
		if fits(mid) then
			hi = mid
		else
			lo = mid
		end
	end
	return hi
end

function CameraController.focusSlot(slot: number?, instant: boolean?)
	if not slot then
		return
	end
	goalDist = fitDistance(slot)
	goalFocus = clampFocus(framedFocus(Layout.boardCenter(slot), goalDist))
	autoFramed = true
	framedSlot = slot
	if instant then
		focus = goalFocus
		dist = goalDist
	end
end

function CameraController.focusMine(instant: boolean?)
	local State = ctx.State
	if State.viewing ~= nil and State.inMatch() and ctx.Net and type(ctx.Net.command) == "function" then
		-- Stop the stream of the inspected board (callers that send "view" themselves only
		-- duplicate one cheap command).
		ctx.Net.command({ type = "view", target = State.you })
	end
	State.setViewing(nil)
	CameraController.focusSlot(State.mySlot(), instant)
end

-- [JUICE] Gentle camera shake (boss wave): a decaying sideways / vertical wobble added to the
-- camera position only (focus, framing and picking state are untouched). Callers respect the
-- "Reduce motion" setting (Juice); duration and amplitude are clamped small.
local shakeAt = 0
local shakeDur = 0
local shakeAmp = 0

function CameraController.shake(duration: number, amplitude: number)
	shakeAt = os.clock()
	shakeDur = math.clamp(duration, 0.05, 0.5)
	shakeAmp = math.clamp(amplitude, 0, 0.012) -- fraction of the camera distance
end

local function apply()
	local cam = workspace.CurrentCamera
	if not cam then
		return
	end
	local offset = Vector3.new(0, math.sin(PITCH), math.cos(PITCH)) * dist
	local cf = CFrame.lookAt(focus + offset, focus)
	if shakeDur > 0 then
		local t = os.clock() - shakeAt
		if t >= shakeDur then
			shakeDur = 0
		else
			local a = shakeAmp * dist * (1 - t / shakeDur)
			cf += cf.RightVector * (math.sin(t * 61) * a) + cf.UpVector * (math.sin(t * 47 + 1.3) * a * 0.7)
		end
	end
	cam.CFrame = cf
end

-- REVIEW m1: GetGuiObjectsAtPosition also returns the full-screen transparent "Root" frames of
-- every Ui.screen(), so "any object" was always true and edge panning never fired. Only count
-- objects a player can actually see or press: buttons/text boxes and non-transparent panels.
local function blocksPointer(o: GuiObject): boolean
	if o:IsA("GuiButton") or o:IsA("TextBox") then
		return true
	end
	return o.BackgroundTransparency < 0.95
end

local function overGui(pos: Vector2): boolean
	local pg = Players.LocalPlayer:FindFirstChild("PlayerGui") :: any
	if not pg then
		return false
	end
	for _, o in pg:GetGuiObjectsAtPosition(pos.X, pos.Y) do
		if o.Visible and blocksPointer(o) then
			return true
		end
	end
	return false
end

local function step(dt: number)
	if not active then
		return
	end
	-- Keyboard pan.
	local move = Vector3.zero
	if not UserInputService:GetFocusedTextBox() then
		for key, v in PAN_KEYS do
			if keys[key] then
				move += v
			end
		end
	end
	-- Edge pan (PC with a mouse only, never while hovering UI).
	if edgeArmed and windowFocused and UserInputService.MouseEnabled and not UserInputService.TouchEnabled and not rightDragLast then
		local cam = workspace.CurrentCamera
		local m = UserInputService:GetMouseLocation()
		local vp = cam.ViewportSize
		local edge = Vector3.zero
		if m.X <= EDGE then
			edge += Vector3.new(-1, 0, 0)
		elseif m.X >= vp.X - EDGE then
			edge += Vector3.new(1, 0, 0)
		end
		if m.Y <= EDGE then
			edge += Vector3.new(0, 0, -1)
		elseif m.Y >= vp.Y - EDGE then
			edge += Vector3.new(0, 0, 1)
		end
		if edge.Magnitude > 0 and m.X >= 0 and m.Y >= 0 and m.X <= vp.X and m.Y <= vp.Y then
			local inset = GuiService:GetGuiInset()
			if not overGui(m - inset) then
				move += edge
			end
		end
	end
	if move.Magnitude > 0 then
		goalFocus = clampFocus(goalFocus + move.Unit * dist * KEY_PAN_SPEED * dt)
		autoFramed = false
	end
	local a = 1 - math.exp(-dt * 12)
	focus = focus:Lerp(goalFocus, a)
	dist += (goalDist - dist) * a
	apply()
end

local function setActive(on: boolean)
	if active == on then
		return
	end
	active = on
	local cam = workspace.CurrentCamera
	if on then
		cam.CameraType = Enum.CameraType.Scriptable
		edgeArmed = false
		CameraController.focusMine(true)
		RunService:BindToRenderStep("ETD_Camera", Enum.RenderPriority.Camera.Value + 1, step)
	else
		RunService:UnbindFromRenderStep("ETD_Camera")
		cam.CameraType = Enum.CameraType.Custom
		local char = Players.LocalPlayer.Character
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		if hum then
			cam.CameraSubject = hum
		end
	end
	-- Decision 36: the avatar is parked during matches, so its movement controls are disabled.
	task.spawn(function()
		local ok, PlayerModule = pcall(function()
			return require(Players.LocalPlayer:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule", 5) :: any)
		end)
		if ok and PlayerModule then
			local controls = PlayerModule:GetControls()
			if on then
				controls:Disable()
			else
				controls:Enable()
			end
		end
	end)
end

function CameraController.start(c)
	ctx = c
	ctx.State.on("mode", function(mode)
		setActive(mode == "match")
	end)
	ctx.State.on("init", function()
		if active then
			edgeArmed = false
			CameraController.focusMine(true)
			-- Re-frame once the HUD has laid out its panels for the match (Hud.freeRect).
			task.delay(0.3, function()
				if active and ctx.State.viewing == nil then
					CameraController.focusMine(true)
				end
			end)
		end
	end)
	-- The default camera scripts may reset the camera when the (parked) character respawns.
	Players.LocalPlayer.CharacterAdded:Connect(function()
		task.defer(function()
			local cam = workspace.CurrentCamera
			if active and cam and cam.CameraType ~= Enum.CameraType.Scriptable then
				cam.CameraType = Enum.CameraType.Scriptable
			end
		end)
	end)
	UserInputService.WindowFocusReleased:Connect(function()
		windowFocused = false
		edgeArmed = false
	end)
	UserInputService.WindowFocused:Connect(function()
		windowFocused = true
	end)
	ctx.State.on("view", function(id)
		if id then
			CameraController.focusSlot(ctx.State.slotOf(id))
		end
	end)
	-- Re-frame when the HUD-free area changes (rotation, window resize, class change, drawer or
	-- dock opened / closed, boss banner: Hud.onFreeRectChanged, QA MN-F) - but only while the
	-- camera still shows its last automatic framing, so a player's own pan / zoom is never undone.
	-- A layout change (size / class) re-frames even after a manual pan: the old view may no longer
	-- make sense. Eased, not instant; debounced to one re-frame per frame.
	local reframeQueued = false
	local reframeForce = false
	local function reframe(force: boolean)
		if not active or not ctx.State.inMatch() then
			return
		end
		if not force and not autoFramed then
			return
		end
		reframeForce = reframeForce or force
		if reframeQueued then
			return
		end
		reframeQueued = true
		task.defer(function()
			reframeQueued = false
			force = reframeForce
			reframeForce = false
			if not active then
				return
			end
			local viewing = ctx.State.viewing
			local slot = if viewing == nil then ctx.State.mySlot() else ctx.State.slotOf(viewing)
			if slot and (force or slot == framedSlot) then
				CameraController.focusSlot(slot)
			end
		end)
	end
	local Ui = ctx.Ui
	if Ui and type(Ui.onLayout) == "function" then
		local lastKey: string? = nil
		Ui.onLayout(function(L)
			local key = string.format("%s|%d|%d", tostring(L.class), math.floor(L.width), math.floor(L.height))
			local changed = lastKey ~= nil and key ~= lastKey
			lastKey = key
			if changed then
				reframe(true)
			end
		end)
	end
	local Hud = ctx.Hud
	if Hud and type(Hud.onFreeRectChanged) == "function" then
		Hud.onFreeRectChanged(function()
			reframe(false)
		end)
	end

	UserInputService.InputBegan:Connect(function(input, processed)
		if not active then
			return
		end
		if input.UserInputType == Enum.UserInputType.Keyboard then
			if UserInputService:GetFocusedTextBox() then
				return
			end
			keys[input.KeyCode] = true
			if input.KeyCode == Enum.KeyCode.Space or input.KeyCode == Enum.KeyCode.Home then
				CameraController.focusMine()
			end
		elseif input.UserInputType == Enum.UserInputType.MouseButton2 and not processed then
			rightDragLast = UserInputService:GetMouseLocation()
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.Keyboard then
			keys[input.KeyCode] = nil
		elseif input.UserInputType == Enum.UserInputType.MouseButton2 then
			rightDragLast = nil
		end
	end)
	UserInputService.InputChanged:Connect(function(input, processed)
		if not active then
			return
		end
		if input.UserInputType == Enum.UserInputType.MouseWheel and not processed then
			CameraController.zoomBy(if input.Position.Z > 0 then 0.85 else 1 / 0.85)
		elseif input.UserInputType == Enum.UserInputType.MouseMovement then
			if not edgeArmed and windowFocused then
				-- Arm edge panning only after a real move away from the window edges.
				local m = UserInputService:GetMouseLocation()
				local vp = workspace.CurrentCamera.ViewportSize
				if m.X > EDGE * 3 and m.Y > EDGE * 3 and m.X < vp.X - EDGE * 3 and m.Y < vp.Y - EDGE * 3 then
					edgeArmed = true
				end
			end
			if rightDragLast then
				local now = UserInputService:GetMouseLocation()
				CameraController.panScreen(rightDragLast, now, true)
				rightDragLast = now
			end
		end
	end)
end

return CameraController
