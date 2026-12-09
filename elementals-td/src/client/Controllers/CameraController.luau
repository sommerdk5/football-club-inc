-- RTS-style angled top-down camera (Scriptable) used during matches.
-- Entrance is at the top of the screen, monsters walk towards the viewer.
--   PC: WASD/arrows, screen-edge, right-drag pan; wheel zoom; Space/Home = focus my maze.
--   Touch: gestures are classified in InputController, which calls panScreen()/zoomBy().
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
local keys: { [Enum.KeyCode]: boolean } = {}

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
	end
end

function CameraController.zoomBy(factor: number)
	goalDist = math.clamp(goalDist * factor, MIN_DIST, MAX_DIST)
end

function CameraController.distance(): number
	return dist
end

function CameraController.focusSlot(slot: number?, instant: boolean?)
	if not slot then
		return
	end
	goalFocus = clampFocus(Layout.boardCenter(slot))
	goalDist = DEFAULT_DIST
	if instant then
		focus = goalFocus
		dist = goalDist
	end
end

function CameraController.focusMine(instant: boolean?)
	ctx.State.setViewing(nil)
	CameraController.focusSlot(ctx.State.mySlot(), instant)
end

local function apply()
	local cam = workspace.CurrentCamera
	if not cam then
		return
	end
	local offset = Vector3.new(0, math.sin(PITCH), math.cos(PITCH)) * dist
	cam.CFrame = CFrame.lookAt(focus + offset, focus)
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
	if UserInputService.MouseEnabled and not UserInputService.TouchEnabled and not rightDragLast then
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
			CameraController.focusMine(true)
		end
	end)
	ctx.State.on("view", function(id)
		if id then
			CameraController.focusSlot(ctx.State.slotOf(id))
		end
	end)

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
		elseif input.UserInputType == Enum.UserInputType.MouseMovement and rightDragLast then
			local now = UserInputService:GetMouseLocation()
			CameraController.panScreen(rightDragLast, now, true)
			rightDragLast = now
		end
	end)
end

return CameraController
