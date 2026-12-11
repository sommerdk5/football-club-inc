-- Bottom build bar (FIRE / WATER / EARTH / AIR, same price for all - Decision 15) with the
-- stats of the chosen element, Row-mode toggle (touch) and an explicit exit (X) button,
-- plus the selection panel for an own tower (Upgrade with cost + next-level stats, Sell 75 %).
--
-- Alpha UX pass (Track 4):
--   * tower panel: element icon, level + Frame-built level pips, a small stat table (Damage,
--     Attack speed, Range, special) with the current value and the next level's value and delta
--     (green when it improves), a "need N more gold" / max-level note, Upgrade and Sell buttons;
--   * PC shortcuts: U upgrade, Delete / Backspace (pressed twice within 2 s) sell the selected tower (1-4 build and Esc / X
--     close stay in InputController); key badges on the buttons, hidden on touch devices;
--   * all buttons use the shared variants; the close button is a full Ui.TAP target;
--   * the bar and both panels centre on Hud.onBottomCentre (left of an open phone drawer).
-- Responsive pass: the build bar takes its button size from Hud.buildBar() (smaller buttons on
-- narrow portrait screens); the tower panel and build info live in Hud.panelArea() (centre
-- column, below the boss banner and alert pills, never over the status bar). The tower panel
-- has two arrangements: "tall" (420 wide, stats above the buttons) and "wide" (stats left,
-- Upgrade / Sell stacked right, ~60 px shorter) for short landscape phones; if neither fits
-- above the build bar, the bar hides while the panel is open (it comes back on close).
-- TowerMenu.coverBar(source, on) lets the monster card do the same. Primary texts keep the
-- readable minimum (Ui.fitText); the panel reports its height to Hud.reserveBottom (toasts).
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local TowerStats = require(Shared.Logic.TowerStats)

local Ui = require(script.Parent.Ui)
-- Track 2 visual tiers (new model look at levels 5 and 10); optional, with the same rule as fallback.
local okModels, TowerModels = pcall(require, script.Parent.TowerModels)

local TowerMenu = {}

local PANEL_W = 420
local STAT_ROWS = { "damage", "speed", "range", "special" }

local ctx: any
local gui: ScreenGui
local root: Frame
local bar: Frame
local info: Frame
local infoIcon: Frame
local infoTitle: TextLabel
local infoStats: TextLabel
local rowButton: TextButton
local exitButton: TextButton
local elementButtons: { [string]: { button: TextButton, stroke: UIStroke } } = {}
local panel: Frame
local panelIcon: Frame
local panelTitle: TextLabel
local pipsHolder: Frame
local statCells: { [string]: { label: TextLabel, now: TextLabel, nxt: TextLabel } } = {}
local noteLabel: TextLabel
local upgradeButton: TextButton
local sellButton: TextButton
local pending = false
local shownTouchHint = false
local shownPanelKey = "" -- element:level of the icon / pips currently built
local shownInfoEl = ""
local centreX = -1
local statRows: { Frame } = {}
local panelScale: UIScale
local barCovers: { [string]: boolean } = {} -- sources whose panel currently covers the bar band
local lastArea = { b = 0, h = 0, s = 1 } -- last panel placement (for the toast reserve)
local place: () -> () -- forward declaration (layout section)
local infoShown = false

-- ===== stat text (shared with other panels) =============================================

function TowerMenu.specialText(sp: any): string
	if type(sp) ~= "table" then
		return ""
	end
	if sp.kind == "splash_burn" then
		return Ui.t("SPECIAL_SPLASH_BURN", { pct = math.floor((sp.splashPct or 0) * 100 + 0.5) }, "Splash {pct}% + burn")
	elseif sp.kind == "slow" then
		return Ui.t("SPECIAL_SLOW", { pct = math.floor((sp.slowPct or 0) * 100 + 0.5) }, "Slows {pct}%")
	elseif sp.kind == "pierce" then
		return Ui.t("SPECIAL_PIERCE", { pct = math.floor((sp.armorPierce or 0) * 100 + 0.5) }, "Ignores {pct}% armor")
	elseif sp.kind == "chain" then
		return Ui.t("SPECIAL_CHAIN", { n = sp.chainTargets or 1 }, "Chains to {n} more")
	end
	return tostring(sp.kind or "")
end

local function num(n: number): string
	if math.abs(n - math.floor(n)) < 0.05 then
		return tostring(math.floor(n + 0.5))
	end
	return string.format("%.1f", n)
end

function TowerMenu.statsLine(el: string, level: number): string
	local r = Config.towerLevel(el, level)
	if not r then
		return ""
	end
	return Ui.t("STATS_LINE", {
		dmg = num(r.damage),
		spd = num(1 / r.cooldown),
		rng = num(r.range),
	}, "Damage {dmg} · Speed {spd}/s · Range {rng}")
end

-- Numeric stat of a level row for the stat table.
local function statValue(r: any, key: string): number
	if key == "damage" then
		return r.damage
	elseif key == "speed" then
		return 1 / r.cooldown
	end
	return r.range
end

local function statText(key: string, v: number): string
	return if key == "speed" then num(v) .. "/s" else num(v)
end

local function tierOf(level: number): number
	if okModels and type(TowerModels) == "table" and type(TowerModels.tierOf) == "function" then
		return TowerModels.tierOf(level)
	end
	return if level >= 10 then 3 elseif level >= 5 then 2 else 1
end

-- Next level whose tower model gets a new look (tier milestone), or nil at the last tier.
local function nextMilestone(level: number, maxLevel: number): number?
	local tier = tierOf(level)
	for l = level + 1, maxLevel do
		if tierOf(l) > tier then
			return l
		end
	end
	return nil
end

-- ===== build bar =========================================================================

local function refreshBar()
	local S = ctx.State
	local cost = TowerStats.buildCost()
	local gold = S.gold()
	for el, eb in elementButtons do
		local selected = S.buildElement == el
		eb.stroke.Thickness = if selected then 4 else 1.5
		eb.stroke.Color = if selected then Ui.Theme.accent else Ui.elementColor(el)
		eb.button.BackgroundTransparency = if gold >= cost then 0 else 0.45
	end
	local el = S.buildElement
	info.Visible = el ~= nil
	if el then
		local r = Config.towerLevel(el, 1)
		if el ~= shownInfoEl then
			shownInfoEl = el
			for _, ch in infoIcon:GetChildren() do
				ch:Destroy()
			end
			Ui.elementIcon(infoIcon, el, 36)
		end
		infoTitle.Text = Ui.elementName(el) .. "  ·  " .. Ui.t("TOWER_COST", { cost = cost }, "{cost} gold")
		infoTitle.TextColor3 = if gold >= cost then Ui.Theme.text else Ui.Theme.bad
		infoStats.Text = TowerMenu.statsLine(el, 1) .. "\n" .. TowerMenu.specialText(r and r.special)
	end
	exitButton.Visible = el ~= nil
	rowButton.Visible = Ui.layout.touch
	Ui.setSelected(rowButton, S.rowMode == true)
	local covered = false
	for _, on in barCovers do
		covered = covered or on
	end
	bar.Visible = S.inMatch() and not S.eliminated and S.results == nil and not covered
	if not bar.Visible then
		info.Visible = false
	end
	if info.Visible ~= infoShown then
		infoShown = info.Visible
		place()
	end
end

local function elementButton(el: string, order: number)
	local def = Config.Towers.towers[el]
	local color = Ui.elementColor(el)
	local b = Ui.button(bar, "", {
		Size = UDim2.fromOffset(104, 104),
		BackgroundColor3 = color:Lerp(Color3.new(1, 1, 1), 0.72),
		LayoutOrder = order,
	}, function()
		local S = ctx.State
		S.setBuild(if S.buildElement == el then nil else el)
		ctx.Audio.play("ui_click")
		if S.buildElement and Ui.layout.touch and not shownTouchHint then
			shownTouchHint = true
			-- Track 10: phones may use confirm-to-place (tap shows the ghost, tap again builds).
			local IC = ctx.InputController
			local confirm = IC and type(IC.touchConfirm) == "function" and IC.touchConfirm()
			if confirm then
				ctx.Hud.toast(Ui.t("HINT_TAP_TWICE", nil, "Tap a cell, tap again to build · two fingers move the camera"))
			else
				ctx.Hud.toast(Ui.t("HINT_TWO_FINGERS", nil, "Tap to build · two fingers move the camera"))
			end
		end
	end)
	local stroke = Ui.stroke(b, color, 1.5)
	local icon = Ui.elementIcon(b, el, 44)
	icon.AnchorPoint = Vector2.new(0.5, 0)
	icon.Position = UDim2.new(0.5, 0, 0, 6)
	icon.Name = "Icon"
	Ui.fitText(Ui.label(b, Ui.t("ELEMENT_" .. string.upper(el), nil, def and def.name or el), {
		Name = "ElementName",
		Position = UDim2.fromOffset(0, 52),
		Size = UDim2.new(1, 0, 0, 22),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.button,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
		TextXAlignment = Enum.TextXAlignment.Center,
	}))
	Ui.fitText(Ui.label(b, Ui.t("TOWER_COST", { cost = TowerStats.buildCost() }, "{cost} gold"), {
		Name = "Cost",
		Position = UDim2.fromOffset(0, 74),
		Size = UDim2.new(1, 0, 0, 20),
		TextSize = Ui.Type.body,
		TextColor3 = Ui.Theme.goldText,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
	}), Ui.Type.body, true)
	Ui.keyHint(b, tostring(order), true)
	elementButtons[el] = { button = b, stroke = stroke }
end

-- ===== selection panel ===================================================================

local function selectedTower(): any
	local S = ctx.State
	local sel = S.selection
	return sel and S.towerAt(S.you, sel.x, sel.y)
end

local function setText(l: TextLabel | TextButton, text: string)
	if l.Text ~= text then
		l.Text = text
	end
end

local function refreshPanel()
	local S = ctx.State
	local t = selectedTower()
	local show = t ~= nil and S.inMatch() and not S.eliminated and S.results == nil
	if panel.Visible ~= show then
		panel.Visible = show
		if show and type(ctx.Hud.closeDrawer) == "function" then
			ctx.Hud.closeDrawer() -- phones: the panel gets the whole centre column
		end
		place() -- may hide / restore the build bar and moves the toasts
	end
	if not show then
		return
	end
	local maxLevel = #Config.Towers.towers[t.element].levels
	local key = t.element .. ":" .. tostring(t.level)
	if key ~= shownPanelKey then
		shownPanelKey = key
		for _, ch in panelIcon:GetChildren() do
			ch:Destroy()
		end
		Ui.elementIcon(panelIcon, t.element, 40)
		for _, ch in pipsHolder:GetChildren() do
			ch:Destroy()
		end
		Ui.levelPips(pipsHolder, t.level, maxLevel, 9, Ui.elementColor(t.element):Lerp(Color3.new(0, 0, 0), 0.15))
	end
	setText(panelTitle, Ui.elementName(t.element) .. "  ·  " .. Ui.t("LEVEL", { n = t.level }, "Level {n}"))

	local r = Config.towerLevel(t.element, t.level)
	local cost = TowerStats.upgradeCost(t.level)
	local nr = if cost then Config.towerLevel(t.element, t.level + 1) else nil
	for _, k in STAT_ROWS do
		local cell = statCells[k]
		if k == "special" then
			local now = TowerMenu.specialText(r and r.special)
			local nxt = if nr then TowerMenu.specialText(nr.special) else ""
			setText(cell.now, now)
			setText(cell.nxt, if nxt ~= "" and nxt ~= now then "-> " .. nxt else "")
			cell.nxt.TextColor3 = Ui.Theme.good
		elseif r then
			local v = statValue(r, k)
			setText(cell.now, statText(k, v))
			if nr then
				local v2 = statValue(nr, k)
				local d = v2 - v
				if math.abs(d) < 0.05 then
					setText(cell.nxt, "-> " .. statText(k, v2))
					cell.nxt.TextColor3 = Ui.Theme.textDim
				else
					setText(cell.nxt, "-> " .. statText(k, v2) .. "  (" .. (if d > 0 then "+" else "") .. num(d) .. ")")
					cell.nxt.TextColor3 = if d > 0 then Ui.Theme.good else Ui.Theme.bad
				end
			else
				setText(cell.nxt, "")
			end
		end
	end

	local gold = S.gold()
	if cost then
		setText(upgradeButton, Ui.t("UPGRADE") .. "  " .. Ui.t("TOWER_COST", { cost = cost }, "{cost} gold"))
		Ui.setEnabled(upgradeButton, not pending and gold >= cost)
		local note
		if gold >= cost then
			note = Ui.t("TM_NEXT_LEVEL", { n = t.level + 1 }, "Next: level {n}")
			noteLabel.TextColor3 = Ui.Theme.textDim
		else
			note = Ui.t("SHOP_NEED_GOLD", { n = Ui.formatNumber(cost - gold) }, "Need {n} more gold")
			noteLabel.TextColor3 = Ui.Theme.bad
		end
		local milestone = nextMilestone(t.level, maxLevel)
		if milestone then
			note ..= "  ·  " .. Ui.t("TM_MILESTONE", { n = milestone }, "New look at level {n}")
		end
		setText(noteLabel, note)
	else
		setText(upgradeButton, Ui.t("MAX_LEVEL"))
		Ui.setEnabled(upgradeButton, false)
		setText(noteLabel, Ui.t("MAX_LEVEL"))
		noteLabel.TextColor3 = Ui.Theme.textDim
	end
	setText(sellButton, Ui.t("SELL") .. "  +" .. Ui.t("TOWER_COST", { cost = TowerStats.sellValue(t.level) }, "{cost} gold"))
	Ui.setEnabled(sellButton, not pending)
end

local function runOnSelected(kind: string)
	local t = selectedTower()
	if not t or pending then
		return
	end
	pending = true
	refreshPanel()
	ctx.Net.command({ type = kind, x = t.x, y = t.y }):andThen(function(ok)
		pending = false
		if ok then
			ctx.Audio.play(if kind == "upgrade" then "upgrade" else "sell")
		end
		refreshPanel()
	end)
end

-- ===== layout ============================================================================

-- Height of the tower panel in an arrangement (design px, incl. padding).
local function panelHeight(wide: boolean): number
	local rowH = math.max(20, Ui.textSize(Ui.Type.small) + 4)
	local noteH = Ui.textSize(Ui.Type.small, true) + 5
	local stats = 58 + 4 * (rowH + 1) + 2 + noteH
	if wide then
		return 20 + math.max(stats, 58 + 2 * Ui.TAP + 6)
	end
	return 20 + stats + 6 + Ui.TAP
end

-- Positions the stat rows, note and buttons for the "tall" or "wide" arrangement.
local function arrangePanel(wide: boolean)
	local rowH = math.max(20, Ui.textSize(Ui.Type.small) + 4)
	local noteH = Ui.textSize(Ui.Type.small, true) + 5
	local statW = if wide then UDim.new(0.62, -6) else UDim.new(1, 0)
	for i, row in statRows do
		row.Position = UDim2.fromOffset(0, 58 + (i - 1) * (rowH + 1))
		row.Size = UDim2.new(statW, UDim.new(0, rowH))
	end
	noteLabel.Position = UDim2.fromOffset(0, 58 + 4 * (rowH + 1) + 2)
	noteLabel.Size = UDim2.new(statW, UDim.new(0, noteH))
	if wide then
		upgradeButton.AnchorPoint = Vector2.new(1, 0)
		upgradeButton.Position = UDim2.new(1, 0, 0, 58)
		upgradeButton.Size = UDim2.new(0.38, -6, 0, Ui.TAP)
		sellButton.AnchorPoint = Vector2.new(1, 0)
		sellButton.Position = UDim2.new(1, 0, 0, 58 + Ui.TAP + 6)
		sellButton.Size = UDim2.new(0.38, -6, 0, Ui.TAP)
	else
		upgradeButton.AnchorPoint = Vector2.new(0, 1)
		upgradeButton.Position = UDim2.fromScale(0, 1)
		upgradeButton.Size = UDim2.new(0.58, -4, 0, Ui.TAP)
		sellButton.AnchorPoint = Vector2.new(1, 1)
		sellButton.Position = UDim2.fromScale(1, 1)
		sellButton.Size = UDim2.new(0.42, -4, 0, Ui.TAP)
	end
end

local function setCover(source: string, on: boolean)
	if (barCovers[source] == true) ~= on then
		barCovers[source] = on
		refreshBar()
	end
end

-- Another bottom panel (monster card) covers the build-bar band while it is open.
function TowerMenu.coverBar(source: string, on: boolean)
	if bar then
		setCover(source, on)
	end
end

local function reportReserve()
	local Hud = ctx.Hud
	if type(Hud.reserveBottom) ~= "function" then
		return
	end
	local L = Ui.layout
	local used = 0
	if panel.Visible then
		used = L.height - lastArea.b + lastArea.h * lastArea.s
	elseif info.Visible then
		used = L.height - lastArea.b + 78
	end
	Hud.reserveBottom("tower", used)
end

-- Bottom-centre layout inside Hud.panelArea (centre column below the info stack). The tower
-- panel tries: tall above the bar, wide above the bar, wide / tall over the bar band (bar
-- hidden), and as a last resort a scaled-down panel that still never reaches the info stack.
function place()
	local L = Ui.layout
	local Hud = ctx.Hud
	local cx = if centreX >= 0 then centreX else L.width / 2
	bar.Position = UDim2.new(0, cx, 1, -8)
	local l, t, r, b = 8, Hud.TOP, L.width - 8, L.height - Hud.BOTTOM - 8
	local hasArea = type(Hud.panelArea) == "function"
	if hasArea then
		l, t, r, b = Hud.panelArea(false)
	end
	local colW = r - l
	local pcx = (l + r) / 2

	-- Build info (78 tall) above the bar.
	local iw = math.min(PANEL_W, colW)
	info.Position = UDim2.fromOffset(pcx, b)
	info.Size = UDim2.fromOffset(iw, 78)

	local tallH, wideH = panelHeight(false), panelHeight(true)
	local canWide = colW >= 540
	local wide, h, cover = false, tallH, false
	if tallH <= b - t then
		wide, h = false, tallH
	elseif canWide and wideH <= b - t then
		wide, h = true, wideH
	else
		cover = true
		if hasArea then
			l, t, r, b = Hud.panelArea(true)
		end
		if canWide then
			wide, h = true, wideH
		else
			wide, h = false, tallH
		end
	end
	arrangePanel(wide)
	local w = math.min(if wide then 640 else PANEL_W, colW)
	local s = if h > b - t then math.max(0.1, (b - t) / h) else 1
	panelScale.Scale = s
	panel.Size = UDim2.fromOffset(w, h)
	panel.Position = UDim2.fromOffset(pcx, b)
	lastArea.b, lastArea.h, lastArea.s = b, h, s
	setCover("tower", cover and panel.Visible)
	-- Phones: an open full-height drawer runs over the bar band; the bar returns when it closes.
	setCover("drawer", type(Hud.barHidden) == "function" and Hud.barHidden())
	-- Toasts stay above whatever is open at the bottom.
	reportReserve()
end

-- ===== start =============================================================================

function TowerMenu.start(c)
	ctx = c
	gui, root = Ui.screen("ETD_TowerMenu", Ui.Layer.bottomPanels)

	bar = Ui.panel(root, {
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -8),
		Size = UDim2.fromOffset(0, 120),
		AutomaticSize = Enum.AutomaticSize.X,
		Visible = false,
	})
	Ui.padding(bar, Ui.Space.md)
	Ui.list(bar, true, Ui.Space.md, Enum.HorizontalAlignment.Center)
	for i, el in Config.towerElements do
		elementButton(el, i)
	end
	rowButton = Ui.button(bar, Ui.t("ROW_MODE", nil, "Row"), {
		Size = UDim2.fromOffset(72, 104),
		LayoutOrder = 10,
		TextSize = Ui.Type.label,
		Variant = "secondary",
	}, function()
		ctx.State.setRowMode(not ctx.State.rowMode)
	end)
	exitButton = Ui.button(bar, "X", {
		Size = UDim2.fromOffset(64, 104),
		LayoutOrder = 11,
		TextSize = 26,
		Variant = "danger",
	}, function()
		ctx.State.setBuild(nil)
	end)
	Ui.keyHint(exitButton, "Esc")

	-- Build info (chosen element): icon, name + price, stats.
	info = Ui.panel(root, {
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -136),
		Size = UDim2.fromOffset(PANEL_W, 78),
		Visible = false,
	})
	Ui.padding(info, Ui.Space.md)
	infoIcon = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.fromOffset(36, 36), Position = UDim2.fromOffset(0, 2) }, info)
	infoTitle = Ui.fitText(Ui.label(info, "", {
		Position = UDim2.fromOffset(44, 0),
		Size = UDim2.new(1, -44, 0, 22),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.button,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	-- Two lines (stats, special) that shrink to fit the 40 px box rather than spill out of it.
	infoStats = Ui.label(info, "", {
		Position = UDim2.fromOffset(44, 22),
		Size = UDim2.new(1, -44, 0, 40),
		TextSize = Ui.Type.body,
		TextScaled = true,
		TextColor3 = Ui.Theme.textDim,
		TextYAlignment = Enum.TextYAlignment.Top,
	})
	Ui.make("UITextSizeConstraint", { MaxTextSize = Ui.Type.label, MinTextSize = 14 }, infoStats)

	-- Tower panel.
	panel = Ui.panel(root, {
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -136),
		Size = UDim2.fromOffset(PANEL_W, 250),
		Visible = false,
		Active = true, -- clicks on the panel do not fall through to the board
	})
	Ui.padding(panel, 10)
	panelScale = Ui.make("UIScale", { Scale = 1 }, panel)
	panelIcon = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.fromOffset(40, 40), Position = UDim2.fromOffset(0, 4) }, panel)
	panelTitle = Ui.fitText(Ui.label(panel, "", {
		Position = UDim2.fromOffset(48, 2),
		Size = UDim2.new(1, -(48 + Ui.TAP + 4), 0, 24),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.title - 1,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	pipsHolder = Ui.make("Frame", { BackgroundTransparency = 1, Position = UDim2.fromOffset(48, 32), Size = UDim2.fromOffset(130, 10) }, panel)
	local close = Ui.button(panel, "X", {
		Name = "Close",
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP - 4),
		Variant = "secondary",
		TextSize = Ui.Type.title,
	}, function()
		ctx.State.setSelection(nil)
	end)
	Ui.keyHint(close, "Esc")
	-- Finger devices: a full Ui.TAP square (the stat table starts at y 58, below it).
	Ui.onLayout(function(L)
		close.Size = UDim2.fromOffset(Ui.TAP, if L.tap then Ui.TAP else Ui.TAP - 4)
	end)
	-- Stat table: label | now | next (delta).
	local labels = {
		damage = Ui.t("TM_DAMAGE", nil, "Damage"),
		speed = Ui.t("TM_SPEED", nil, "Attack speed"),
		range = Ui.t("TM_RANGE", nil, "Range"),
		special = Ui.t("TM_SPECIAL", nil, "Special"),
	}
	for i, k in STAT_ROWS do
		local y = 58 + (i - 1) * 21
		local row = Ui.make("Frame", {
			Position = UDim2.fromOffset(0, y),
			Size = UDim2.new(1, 0, 0, 20),
			BackgroundTransparency = if i % 2 == 1 then 0 else 1,
			BackgroundColor3 = Ui.Theme.panelAlt,
			BorderSizePixel = 0,
		}, panel)
		Ui.corner(row, 4)
		statRows[i] = row
		local common = { TextSize = Ui.Type.small, TextWrapped = false, TextTruncate = Enum.TextTruncate.AtEnd }
		local function cell(x: number, w: number, props: { [string]: any }): TextLabel
			local l = Ui.fitText(Ui.label(row, "", common))
			l.Position = UDim2.new(x, 6, 0, 0)
			l.Size = UDim2.new(w, -6, 1, 0)
			local target: any = l
			for p, v in props do
				target[p] = v
			end
			return l
		end
		statCells[k] = {
			label = cell(0, 0.3, { Text = labels[k], TextColor3 = Ui.Theme.textDim }),
			now = cell(0.3, 0.3, { Font = Ui.FONT_BOLD }),
			nxt = cell(0.6, 0.4, { Font = Ui.FONT_BOLD, TextColor3 = Ui.Theme.good }),
		}
	end
	noteLabel = Ui.fitText(Ui.label(panel, "", {
		Position = UDim2.fromOffset(0, 58 + 4 * 21 + 2),
		Size = UDim2.new(1, 0, 0, 18),
		TextSize = Ui.Type.small,
		TextColor3 = Ui.Theme.textDim,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.small, true)
	upgradeButton = Ui.button(panel, "", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(0.58, -4, 0, Ui.TAP),
		Variant = "success",
		TextSize = Ui.Type.button,
		TextWrapped = true,
	}, function()
		if upgradeButton.Active then
			runOnSelected("upgrade")
		end
	end)
	Ui.keyHint(upgradeButton, "U")
	sellButton = Ui.button(panel, "", {
		AnchorPoint = Vector2.new(1, 1),
		Position = UDim2.fromScale(1, 1),
		Size = UDim2.new(0.42, -4, 0, Ui.TAP),
		Variant = "warning",
		TextSize = Ui.Type.button,
	}, function()
		if sellButton.Active then
			runOnSelected("sell")
		end
	end)
	Ui.keyHint(sellButton, "Del")

	-- PC shortcuts for the selected own tower.
	local sellArmedAt = -math.huge
	local function towerKey(kind: string)
		return function()
			local S = ctx.State
			if panel.Visible and S.inMatch() and not S.eliminated then
				if kind == "upgrade" and not upgradeButton.Active then
					return
				end
				if kind == "sell" then
					-- Owner decision D-KEYS (11 Dec): selling by key needs a second press within 2 s.
					local now = os.clock()
					if now - sellArmedAt > 2 then
						sellArmedAt = now
						ctx.Hud.toast(Ui.t("SELL_PRESS_AGAIN", nil, "Press Delete again to sell"))
						return
					end
					sellArmedAt = -math.huge
				end
				runOnSelected(kind)
			end
		end
	end
	Ui.bindKey(Enum.KeyCode.U, towerKey("upgrade"))
	Ui.bindKey(Enum.KeyCode.Delete, towerKey("sell"))
	Ui.bindKey(Enum.KeyCode.Backspace, towerKey("sell"))

	Ui.onLayout(function(L)
		local size = if type(ctx.Hud.buildBar) == "function" then ctx.Hud.buildBar() else (if L.compact then 88 else 104)
		local iconSize = math.min(44, math.floor(size * 0.5))
		for _, eb in elementButtons do
			eb.button.Size = UDim2.fromOffset(size, size)
			local icon = eb.button:FindFirstChild("Icon")
			if icon and icon:IsA("Frame") then
				icon.Size = UDim2.fromOffset(iconSize, iconSize)
				icon.Position = UDim2.new(0.5, 0, 0, math.max(4, math.floor(size * 0.06)))
			end
			local name = eb.button:FindFirstChild("ElementName")
			if name and name:IsA("TextLabel") then
				name.Position = UDim2.fromOffset(0, iconSize + 8)
			end
			-- Compact: icon + name only (the price is the same for all and shown in the info panel).
			local cost = eb.button:FindFirstChild("Cost")
			if cost and cost:IsA("TextLabel") then
				cost.Visible = not L.compact and size >= 100
			end
		end
		rowButton.Size = UDim2.fromOffset(72, size)
		exitButton.Size = UDim2.fromOffset(64, size)
		bar.Size = UDim2.fromOffset(0, size + 16)
		place()
		refreshBar()
	end)
	ctx.Hud.onBottomCentre(function(x)
		centreX = x
		place()
	end)
	-- Boss banner / alert rows / docks changed: the panel area moved.
	if type(ctx.Hud.onRegionsChanged) == "function" then
		ctx.Hud.onRegionsChanged(place)
	end

	local S = ctx.State
	S.on("build", refreshBar)
	S.on("rowMode", refreshBar)
	S.on("mode", function()
		pending = false
		refreshBar()
		refreshPanel()
	end)
	S.on("state", function()
		refreshBar()
		refreshPanel()
	end)
	S.on("selection", refreshPanel)
	S.on("tower", function(owner)
		if owner == S.you then
			refreshPanel()
		end
	end)
	S.on("event", function(ev)
		if ev.t == "playerEliminated" and ev.player == S.you then
			refreshBar()
			refreshPanel()
		end
	end)
	S.on("results", function()
		refreshBar()
		refreshPanel()
	end)
end

return TowerMenu
