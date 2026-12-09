-- Pointer input on the boards: hover/finger previews, placement, row placement and selection.
--
-- PC (mouse): hover shows a ghost + predicted route (green ok / red with reason). Left click
--   places; hold-and-drag places a straight row (placeRow). Without an element selected, click
--   selects an own tower, else opens the info card of the monster under the pointer (any viewed
--   board), else closes both. Esc (or X) leaves build mode / closes the card / clears the
--   selection. Keys 1-4 pick elements.
-- Touch: build mode is explicit (an element button is selected).
--   * one finger tap        -> place (build mode); no build mode: select a tower, else open the
--                              monster info card (generous touch hit radius), else close both
--   * one finger drag       -> build mode: aim (ghost follows, places on release if valid) or,
--                              with Row mode on, a row; no build mode: pan the camera
--   * two fingers           -> always camera (pan + pinch zoom); never places anything
local UserInputService = game:GetService("UserInputService")
local GuiService = game:GetService("GuiService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Layout = require(Shared.Logic.Layout)
local Grid = require(Shared.Logic.Grid)
local Placement = require(Shared.Logic.Placement)
local TowerStats = require(Shared.Logic.TowerStats)

local Ui = require(script.Parent.Ui)

local InputController = {}

local TAP_SLOP = 14 -- px before a touch counts as a drag
local PICK_RADIUS_MOUSE = 16 -- px minimum hit radius for monster picks
local PICK_RADIUS_TOUCH = 32 -- px (64 px wide target, above the 44 px touch minimum)

local ctx: any
local tooltip: TextLabel
local hover: { number }? = nil -- {x, y} on my board under the mouse
local mouseDrag: { number }? = nil -- start cell of a held left button in build mode
local lastPointer = Vector2.zero
local lastPointerViewport = true

type TouchRec = { start: Vector2, last: Vector2 }
local touches: { [InputObject]: TouchRec } = {}
local touchCount = 0
local gesture: string? = nil -- "pending" | "aim" | "row" | "pan" | "camera"
local gestureStart: { number }? = nil

local function canBuild(): boolean
	local S = ctx.State
	return S.inMatch() and not S.eliminated and S.results == nil and S.mySlot() ~= nil
end

local function cellAt(pos: Vector2, viewport: boolean): (number?, number?)
	local p = ctx.CameraController.groundPoint(pos, viewport)
	if not p then
		return nil, nil
	end
	local slot, x, y = Layout.worldToCell(p)
	if slot and slot == ctx.State.mySlot() then
		return x, y
	end
	return nil, nil
end

-- ===== preview ===========================================================================

local function computePreview(cells: { { number } }): any
	local S = ctx.State
	local grid = S.grid(S.you)
	local anchors = S.anchors(S.you)
	local cost = TowerStats.buildCost()
	local gold = S.gold()
	local out = {}
	local added = {}
	local okCount = 0
	local firstReason: string? = nil
	for _, c in cells do
		local ok, reason = Placement.check(grid, c[1], c[2], anchors)
		if ok and gold < cost * (okCount + 1) then
			ok, reason = false, Placement.Reason.NotEnoughGold
		end
		if ok then
			local idx = Grid.index(grid, c[1], c[2])
			grid.blocked[idx] = true
			table.insert(added, idx)
			okCount += 1
		elseif not firstReason then
			firstReason = reason
		end
		table.insert(out, { x = c[1], y = c[2], ok = ok, reason = reason })
		if reason == Placement.Reason.NotEnoughGold then
			break -- the server stops a row at the first unaffordable cell
		end
	end
	local route = nil
	if okCount > 0 then
		route = Grid.route(grid, nil, Grid.computeDistances(grid, grid.blocked))
	end
	for _, idx in added do
		grid.blocked[idx] = nil
	end
	local row = S.buildElement and Config.towerLevel(S.buildElement, 1)
	return {
		slot = S.mySlot(),
		cells = out,
		okCount = okCount,
		reason = firstReason,
		route = route,
		range = row and row.range,
		cost = okCount * cost,
	}
end

local function showTooltip(p: any)
	if not p or #p.cells == 0 then
		tooltip.Visible = false
		return
	end
	local text
	if p.okCount == 0 then
		text = Ui.errorText(p.reason)
		tooltip.TextColor3 = Ui.Theme.bad
	elseif #p.cells > 1 then
		text = Ui.t("ROW_PREVIEW", { n = p.okCount, cost = p.cost }, "{n} towers · {cost} gold")
		tooltip.TextColor3 = Ui.Theme.text
	else
		text = Ui.t("PLACE_PREVIEW", { cost = p.cost }, "{cost} gold")
		tooltip.TextColor3 = Ui.Theme.text
	end
	tooltip.Text = text
	local gui = lastPointer
	if lastPointerViewport then
		gui = lastPointer - GuiService:GetGuiInset()
	end
	local s = Ui.layout.scale
	tooltip.Position = UDim2.fromOffset(gui.X / s + 18, gui.Y / s - 46)
	tooltip.Visible = true
end

local current: any = nil

local function setPreviewCells(cells: { { number } }?)
	if not cells or not canBuild() or not ctx.State.buildElement then
		current = nil
		ctx.BoardRenderer.setPreview(nil)
		showTooltip(nil)
		return
	end
	current = computePreview(cells)
	ctx.BoardRenderer.setPreview(current)
	showTooltip(current)
end

local function rowCells(a: { number }, b: { number }): { { number } }
	return Placement.rowCells(a[1], a[2], b[1], b[2], math.max(Config.Match.gridWidth, Config.Match.gridHeight))
end

-- Re-evaluate the visible preview (gold, towers or monsters changed).
local function refreshPreview()
	if gesture == "aim" or gesture == "row" or gesture == "pending" then
		return -- touch previews refresh on finger movement
	end
	if mouseDrag and hover then
		setPreviewCells(rowCells(mouseDrag, hover))
	elseif hover then
		setPreviewCells({ hover })
	else
		setPreviewCells(nil)
	end
end

-- ===== actions ===========================================================================

local function place(x: number, y: number)
	local el = ctx.State.buildElement
	if not el then
		return
	end
	ctx.Net.command({ type = "place", x = x, y = y, element = el }):andThen(function(ok)
		if ok then
			ctx.Audio.play("place_" .. string.lower(el))
		end
	end)
end

local function placeRow(a: { number }, b: { number })
	local el = ctx.State.buildElement
	if not el then
		return
	end
	ctx.Net.command({ type = "placeRow", x1 = a[1], y1 = a[2], x2 = b[1], y2 = b[2], element = el }):andThen(function(ok)
		if ok then
			ctx.Audio.play("place_" .. string.lower(el))
		end
	end)
end

local function selectAt(x: number?, y: number?)
	local S = ctx.State
	if x and y and S.towerAt(S.you, x, y) then
		S.setSelection({ x = x, y = y })
		ctx.Audio.play("ui_select")
	else
		S.setSelection(nil)
	end
end

-- Tap/click outside build mode: own tower first (exact cell), then the nearest monster under the
-- pointer, else close the tower panel and the monster card. `viewportPos` is in
-- GetMouseLocation space (touch positions are converted by the caller).
local function tapWorld(viewportPos: Vector2, x: number?, y: number?, touch: boolean)
	local S = ctx.State
	if x and y and S.towerAt(S.you, x, y) then
		selectAt(x, y)
		return
	end
	local slot, id = ctx.BoardRenderer.pickMonster(viewportPos, if touch then PICK_RADIUS_TOUCH else PICK_RADIUS_MOUSE)
	if slot and id then
		S.setPickedMonster({ slot = slot, id = id })
		ctx.Audio.play("ui_select")
	else
		S.setSelection(nil)
		S.setPickedMonster(nil)
	end
end

function InputController.cancel()
	mouseDrag = nil
	gesture = nil
	gestureStart = nil
	setPreviewCells(nil)
end

-- ===== mouse =============================================================================

local function onMouseMove()
	lastPointer = UserInputService:GetMouseLocation()
	lastPointerViewport = true
	local x, y = cellAt(lastPointer, true)
	local changed = (hover == nil) ~= (x == nil) or (hover and (hover[1] ~= x or hover[2] ~= y))
	hover = if x and y then { x, y } else nil
	if changed then
		refreshPreview()
	elseif current then
		showTooltip(current)
	end
end

-- ===== touch =============================================================================

local function twoTouches(): (TouchRec?, TouchRec?)
	local a, b = nil, nil
	for _, t in touches do
		if not a then
			a = t
		elseif not b then
			b = t
		end
	end
	return a, b
end

local function onTouchStarted(input: InputObject, processed: boolean)
	if processed or not ctx.State.inMatch() then
		return
	end
	local pos = Vector2.new(input.Position.X, input.Position.Y)
	touches[input] = { start = pos, last = pos }
	touchCount += 1
	if touchCount >= 2 then
		gesture = "camera"
		gestureStart = nil
		setPreviewCells(nil)
	elseif touchCount == 1 then
		gesture = "pending"
		local x, y = cellAt(pos, false)
		gestureStart = if x and y then { x, y } else nil
	end
end

local function onTouchMoved(input: InputObject)
	local rec = touches[input]
	if not rec then
		return
	end
	local pos = Vector2.new(input.Position.X, input.Position.Y)
	local prev = rec.last
	if gesture == "camera" then
		local a, b = twoTouches()
		if a and b then
			-- Centroid/spread before and after this finger moved.
			local otherLast = if a == rec then b.last else a.last
			local c0 = (prev + otherLast) / 2
			local c1 = (pos + otherLast) / 2
			ctx.CameraController.panScreen(c0, c1, false)
			local d0 = (prev - otherLast).Magnitude
			local d1 = (pos - otherLast).Magnitude
			if d0 > 10 and d1 > 10 then
				ctx.CameraController.zoomBy(d0 / d1)
			end
		end
		rec.last = pos
		return
	end
	rec.last = pos
	if gesture == "pending" and (pos - rec.start).Magnitude > TAP_SLOP then
		if ctx.State.buildElement and canBuild() then
			gesture = if ctx.State.rowMode then "row" else "aim"
		else
			gesture = "pan"
		end
	end
	lastPointer = pos
	lastPointerViewport = false
	if gesture == "pan" then
		ctx.CameraController.panScreen(prev, pos, false)
	elseif gesture == "aim" then
		local x, y = cellAt(pos, false)
		setPreviewCells(if x and y then { { x, y } } else nil)
	elseif gesture == "row" then
		local x, y = cellAt(pos, false)
		if gestureStart and x and y then
			setPreviewCells(rowCells(gestureStart, { x, y }))
		else
			setPreviewCells(nil)
		end
	end
end

local function onTouchEnded(input: InputObject)
	local rec = touches[input]
	if not rec then
		return
	end
	touches[input] = nil
	touchCount = math.max(0, touchCount - 1)
	local pos = Vector2.new(input.Position.X, input.Position.Y)
	local g = gesture
	if g == "camera" then
		if touchCount == 0 then
			gesture = nil
		end
		return
	end
	gesture = nil
	local x, y = cellAt(pos, false)
	if g == "pending" then
		if ctx.State.buildElement and canBuild() then
			if x and y then
				place(x, y)
			end
		else
			tapWorld(pos + GuiService:GetGuiInset(), x, y, true)
		end
	elseif g == "aim" then
		if current and current.okCount > 0 and x and y then
			place(x, y)
		end
	elseif g == "row" then
		if current and current.okCount > 0 and gestureStart and x and y then
			if gestureStart[1] == x and gestureStart[2] == y then
				place(x, y)
			else
				placeRow(gestureStart, { x, y })
			end
		end
	end
	gestureStart = nil
	setPreviewCells(nil)
end

-- ===== setup =============================================================================

local ELEMENT_KEYS = {
	[Enum.KeyCode.One] = "Fire",
	[Enum.KeyCode.Two] = "Water",
	[Enum.KeyCode.Three] = "Earth",
	[Enum.KeyCode.Four] = "Air",
}

function InputController.start(c)
	ctx = c
	local _, rootFrame = Ui.screen("ETD_Pointer", 5)
	tooltip = Ui.label(rootFrame, "", {
		Size = UDim2.fromOffset(240, 30),
		AutomaticSize = Enum.AutomaticSize.X,
		BackgroundTransparency = 0.05,
		BackgroundColor3 = Ui.Theme.panel,
		Font = Ui.FONT_BOLD,
		TextSize = 16,
		TextWrapped = false,
		Visible = false,
		Active = false,
	})
	tooltip.Size = UDim2.fromOffset(0, 30)
	Ui.corner(tooltip, 8)
	Ui.padding(tooltip, 6)

	UserInputService.InputBegan:Connect(function(input, processed)
		local S = ctx.State
		if not S.inMatch() then
			return
		end
		if input.UserInputType == Enum.UserInputType.Keyboard then
			if processed or UserInputService:GetFocusedTextBox() then
				return
			end
			if input.KeyCode == Enum.KeyCode.Escape or input.KeyCode == Enum.KeyCode.X then
				if S.buildElement then
					S.setBuild(nil)
				elseif S.pickedMonster then
					S.setPickedMonster(nil)
				else
					S.setSelection(nil)
				end
			elseif ELEMENT_KEYS[input.KeyCode] and canBuild() then
				local el = ELEMENT_KEYS[input.KeyCode]
				S.setBuild(if S.buildElement == el then nil else el)
			end
		elseif input.UserInputType == Enum.UserInputType.MouseButton1 and not processed then
			onMouseMove()
			if S.buildElement and canBuild() then
				mouseDrag = hover
				refreshPreview()
			else
				tapWorld(lastPointer, if hover then hover[1] else nil, if hover then hover[2] else nil, false)
			end
		end
	end)
	UserInputService.InputChanged:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseMovement and ctx.State.inMatch() then
			onMouseMove()
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 and mouseDrag then
			local start = mouseDrag
			mouseDrag = nil
			local finish = hover or start
			if current and current.okCount > 0 then
				if finish[1] == start[1] and finish[2] == start[2] then
					place(start[1], start[2])
				else
					placeRow(start, finish)
				end
			end
			refreshPreview() -- stay in build mode (repeat placement)
		end
	end)
	UserInputService.TouchStarted:Connect(onTouchStarted)
	UserInputService.TouchMoved:Connect(onTouchMoved)
	UserInputService.TouchEnded:Connect(onTouchEnded)

	local S = ctx.State
	S.on("build", function()
		mouseDrag = nil
		refreshPreview()
	end)
	S.on("tower", function(owner)
		if owner == S.you then
			refreshPreview()
		end
	end)
	-- Monsters moved: only re-check a visible preview (no route redraw at 10 Hz otherwise).
	S.on("snapshot", function()
		if current then
			refreshPreview()
		end
	end)
	S.on("state", function()
		if current then
			refreshPreview()
		end
	end)
	S.on("mode", function()
		touches = {}
		touchCount = 0
		hover = nil
		InputController.cancel()
	end)
	S.on("results", InputController.cancel)

	-- Lost focus (alt-tab) must not leave a drag hanging.
	UserInputService.WindowFocusReleased:Connect(function()
		mouseDrag = nil
		touches = {}
		touchCount = 0
		gesture = nil
	end)
end

return InputController
