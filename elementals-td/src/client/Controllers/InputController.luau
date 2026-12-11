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
-- Alpha Track 10 (phones / tablets):
--   * long press (LONG_PRESS s without moving) -> info, never a build: own tower -> tower panel,
--     monster -> info card (leaves build mode if one was found). On an empty own cell in build
--     mode it starts aiming (ghost + route; release = place / arm as below).
--   * confirm-to-place (setting ETD_TouchConfirm: "on" | "off" | nil = auto = on for phones):
--     a tap, aim release or row release only ARMS the placement - the ghost, route and cost stay
--     on the board with "Tap again to build"; tapping an armed cell builds, tapping elsewhere
--     re-arms there, two-finger camera moves keep it armed, leaving build mode clears it.
--   * row drag: a finger that leaves the board keeps the last row end instead of dropping it.
--   * pinch zoom keeps the point between the fingers in place (CameraController.pinchZoom).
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
local Quality = require(script.Parent.Quality)

local InputController = {}

local TAP_SLOP = 14 -- px before a touch counts as a drag
local PICK_RADIUS_MOUSE = 16 -- px minimum hit radius for monster picks
local PICK_RADIUS_TOUCH = 32 -- px (64 px wide target, above the 44 px touch minimum)
local LONG_PRESS = 0.45 -- s a still finger needs for "info"
InputController.CONFIRM_ATTRIBUTE = "ETD_TouchConfirm"

local ctx: any
local tooltip: TextLabel
local hover: { number }? = nil -- {x, y} on my board under the mouse
local mouseDrag: { number }? = nil -- start cell of a held left button in build mode
local lastPointer = Vector2.zero
local lastPointerViewport = true

type TouchRec = { start: Vector2, last: Vector2 }
local touches: { [InputObject]: TouchRec } = {}
local touchCount = 0
local gesture: string? = nil -- "pending" | "aim" | "row" | "pan" | "camera" | "held"
local gestureStart: { number }? = nil
local rowEnd: { number }? = nil -- last on-board end cell of a touch row
local pressSeq = 0 -- invalidates pending long-press timers
-- Confirm-to-place: the armed placement { a = {x, y}, b = {x, y}? (row end) } or nil.
local armed: { a: { number }, b: { number }? }? = nil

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
	elseif p.confirm and #p.cells > 1 then
		text = Ui.t("TAP_AGAIN_TO_BUILD_ROW", { n = p.okCount, cost = p.cost }, "Tap again: {n} towers · {cost} gold")
		tooltip.TextColor3 = Ui.Theme.good
	elseif p.confirm then
		text = Ui.t("TAP_AGAIN_TO_BUILD", { cost = p.cost }, "Tap again to build · {cost} gold")
		tooltip.TextColor3 = Ui.Theme.good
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
	-- UI audit (docs/alpha/UI_DEVICE_AUDIT.md): pointer positions are measured from the GUI inset
	-- origin, but the ETD_Pointer ScreenGui (CoreUISafeInsets) starts at the notch / safe-area
	-- inset, so subtract its own offset (0 on PC; ~47 px on a landscape iPhone with a notch).
	local sg = tooltip:FindFirstAncestorOfClass("ScreenGui")
	if sg then
		gui -= sg.AbsolutePosition
	end
	local L = Ui.layout
	local s = L.scale
	-- Touch: above the finger (a finger covers ~45 real px below and around the contact point).
	local lift = if L.tap or L.touch then 46 + math.ceil(30 / s) else 46
	local w = tooltip.AbsoluteSize.X / s
	local x = math.clamp(gui.X / s + 18, 8, math.max(8, L.width - 8 - w))
	local y = math.max(8, gui.Y / s - lift)
	tooltip.Position = UDim2.fromOffset(x, y)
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
local function armedCells(): { { number } }?
	local a = armed
	if not a then
		return nil
	end
	if a.b then
		return rowCells(a.a, a.b)
	end
	return { a.a }
end

local function refreshPreview()
	if gesture == "aim" or gesture == "row" or gesture == "pending" then
		return -- touch previews refresh on finger movement
	end
	if armed then
		setPreviewCells(armedCells())
		if current then
			current.confirm = true
			showTooltip(current)
		end
		return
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
	rowEnd = nil
	armed = nil
	pressSeq += 1
	setPreviewCells(nil)
end

-- Confirm-to-place setting: "auto" (on for phones) | "on" | "off". Client-side attribute, not
-- saved in the profile (a settings UI can call this; see docs/alpha/10_mobile_performance.md).
function InputController.setTouchConfirm(mode: string)
	local lp = game:GetService("Players").LocalPlayer
	if lp then
		lp:SetAttribute(InputController.CONFIRM_ATTRIBUTE, if mode == "on" or mode == "off" then mode else nil)
	end
end

function InputController.touchConfirm(): boolean
	local lp = game:GetService("Players").LocalPlayer
	local v = lp and lp:GetAttribute(InputController.CONFIRM_ATTRIBUTE)
	if v == "on" then
		return true
	elseif v == "off" then
		return false
	end
	-- Auto: on for phones. The UI's layout class (safe area, Ui.layout.phone) when it exists,
	-- else Quality's viewport rule (both agree on every device in the UI device audit).
	local L = Ui.layout
	if L and L.class ~= nil then
		return L.phone == true
	end
	return Quality.isPhone()
end

local function inCells(cells: { { number } }?, x: number, y: number): boolean
	if cells then
		for _, c in cells do
			if c[1] == x and c[2] == y then
				return true
			end
		end
	end
	return false
end

-- Arms a placement (confirm-to-place) and shows it until confirmed or replaced.
local function arm(a: { number }, b: { number }?)
	armed = { a = a, b = if b and (b[1] ~= a[1] or b[2] ~= a[2]) then b else nil }
	refreshPreview()
end

-- Builds the armed placement if (x, y) is one of its cells and it is still valid; returns true
-- when the tap was consumed as a confirmation.
local function confirmArmed(x: number, y: number): boolean
	local a = armed
	local cells = armedCells()
	if not a or not cells or not inCells(cells, x, y) then
		return false
	end
	armed = nil
	local p = computePreview(cells)
	if canBuild() and ctx.State.buildElement and p.okCount > 0 then
		if a.b then
			placeRow(a.a, a.b)
		else
			place(a.a[1], a.a[2])
		end
	end
	return true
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

-- Long press: information, never a build (see header).
local function onLongPress(rec: TouchRec)
	local S = ctx.State
	local pos = rec.last
	local x, y = cellAt(pos, false)
	local building = S.buildElement ~= nil and canBuild()
	if x and y and S.towerAt(S.you, x, y) then
		gesture = "held"
		if S.buildElement then
			S.setBuild(nil)
		end
		selectAt(x, y)
		return
	end
	local slot, id = ctx.BoardRenderer.pickMonster(pos + GuiService:GetGuiInset(), PICK_RADIUS_TOUCH)
	if slot and id then
		gesture = "held"
		if S.buildElement then
			S.setBuild(nil)
		end
		S.setPickedMonster({ slot = slot, id = id })
		ctx.Audio.play("ui_select")
		return
	end
	if building and x and y then
		-- Hold on an empty cell in build mode: aim there (release = arm; a tap then builds).
		gesture = if S.rowMode then "row" else "aim"
		gestureStart = { x, y }
		rowEnd = { x, y }
		lastPointer = pos
		lastPointerViewport = false
		setPreviewCells({ { x, y } })
		return
	end
	gesture = "held"
end

local function onTouchStarted(input: InputObject, processed: boolean)
	if processed or not ctx.State.inMatch() then
		return
	end
	local pos = Vector2.new(input.Position.X, input.Position.Y)
	local rec = { start = pos, last = pos }
	touches[input] = rec
	touchCount += 1
	pressSeq += 1
	if touchCount >= 2 then
		gesture = "camera"
		gestureStart = nil
		rowEnd = nil
		if armed then
			refreshPreview() -- an armed placement survives camera moves
		else
			setPreviewCells(nil)
		end
	elseif touchCount == 1 then
		gesture = "pending"
		local x, y = cellAt(pos, false)
		gestureStart = if x and y then { x, y } else nil
		rowEnd = gestureStart
		local seq = pressSeq
		task.delay(LONG_PRESS, function()
			if seq == pressSeq and gesture == "pending" and touchCount == 1 and touches[input] == rec then
				onLongPress(rec)
			end
		end)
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
				ctx.CameraController.pinchZoom(c1, d0 / d1, false)
			end
		end
		rec.last = pos
		return
	end
	rec.last = pos
	if gesture == "held" then
		return -- the long-press info stays; lifting the finger does nothing
	end
	if gesture == "pending" and (pos - rec.start).Magnitude > TAP_SLOP then
		pressSeq += 1 -- moved: no long press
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
		if x and y then
			rowEnd = { x, y }
		end
		-- Off the board: keep the last row end (the row stays visible and placeable).
		if gestureStart and rowEnd then
			setPreviewCells(rowCells(gestureStart, rowEnd))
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
	pressSeq += 1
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
	local confirm = InputController.touchConfirm()
	local building = ctx.State.buildElement ~= nil and canBuild()
	if g == "pending" then
		if building then
			if x and y then
				if confirm then
					if not confirmArmed(x, y) then
						lastPointer = pos
						lastPointerViewport = false
						arm({ x, y })
					end
				else
					armed = nil -- a long press may have armed a cell; a plain tap builds where tapped
					place(x, y)
				end
			elseif armed then
				armed = nil -- tapped off the board: drop the armed placement
			end
		else
			tapWorld(pos + GuiService:GetGuiInset(), x, y, true)
		end
	elseif g == "aim" then
		-- A long press never builds (QA MN-C): releasing it always arms the cell, even with
		-- confirm-to-place off; a following tap on the same cell builds.
		if current and current.okCount > 0 and x and y then
			arm({ x, y })
			gestureStart = nil
			rowEnd = nil
			return
		end
	elseif g == "row" then
		local finish = if x and y then { x, y } else rowEnd
		local start = gestureStart
		if current and current.okCount > 0 and start and finish then
			if confirm then
				gestureStart = nil
				rowEnd = nil
				arm(start, finish)
				return
			end
			if start[1] == finish[1] and start[2] == finish[2] then
				place(start[1], start[2])
			else
				placeRow(start, finish)
			end
		end
	end
	gestureStart = nil
	rowEnd = nil
	if armed then
		refreshPreview()
	else
		setPreviewCells(nil)
	end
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
	local _, rootFrame = Ui.screen("ETD_Pointer", if Ui.Layer then Ui.Layer.pointer else 5)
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
		armed = nil -- a new element (or leaving build mode) drops the armed placement
		refreshPreview()
	end)
	S.on("tower", function(owner)
		if owner == S.you then
			refreshPreview()
		end
	end)
	-- Monsters moved: only re-check a visible preview (no route redraw at 10 Hz otherwise), and
	-- at most 5 times per second (each check is a 400-cell BFS per previewed cell).
	local lastSnapRefresh = 0
	S.on("snapshot", function()
		local now = os.clock()
		if current and now - lastSnapRefresh >= 0.2 then
			lastSnapRefresh = now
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
		pressSeq += 1
	end)
end

return InputController
