-- Bottom build bar (FIRE / WATER / EARTH / AIR, same price for all - Decision 15) with the
-- stats of the chosen element, Row-mode toggle (touch) and an explicit exit (X) button,
-- plus the selection panel for an own tower (Upgrade with cost + next-level stats, Sell 75 %).
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local TowerStats = require(Shared.Logic.TowerStats)

local Ui = require(script.Parent.Ui)

local TowerMenu = {}

local ctx: any
local gui: ScreenGui
local root: Frame
local bar: Frame
local info: Frame
local infoTitle: TextLabel
local infoStats: TextLabel
local rowButton: TextButton
local exitButton: TextButton
local elementButtons: { [string]: { button: TextButton, stroke: UIStroke } } = {}
local panel: Frame
local panelTitle: TextLabel
local panelStats: TextLabel
local upgradeButton: TextButton
local upgradeInfo: TextLabel
local sellButton: TextButton
local pending = false
local shownTouchHint = false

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
		infoTitle.Text = Ui.elementName(el) .. "  ·  " .. Ui.t("TOWER_COST", { cost = cost }, "{cost} gold")
		infoStats.Text = TowerMenu.statsLine(el, 1) .. "\n" .. TowerMenu.specialText(r and r.special)
	end
	exitButton.Visible = el ~= nil
	rowButton.Visible = Ui.layout.touch
	rowButton.BackgroundColor3 = if S.rowMode then Ui.Theme.accent else Ui.Theme.panelAlt
	rowButton.TextColor3 = if S.rowMode then Color3.new(1, 1, 1) else Ui.Theme.text
	bar.Visible = S.inMatch() and not S.eliminated and S.results == nil
	if not bar.Visible then
		info.Visible = false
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
			ctx.Hud.toast(Ui.t("HINT_TWO_FINGERS", nil, "Tap to build · two fingers move the camera"))
		end
	end)
	local stroke = Ui.stroke(b, color, 1.5)
	local icon = Ui.elementIcon(b, el, 44)
	icon.AnchorPoint = Vector2.new(0.5, 0)
	icon.Position = UDim2.new(0.5, 0, 0, 6)
	Ui.label(b, Ui.t("ELEMENT_" .. string.upper(el), nil, def and def.name or el), {
		Position = UDim2.fromOffset(0, 52),
		Size = UDim2.new(1, 0, 0, 22),
		Font = Ui.FONT_BOLD,
		TextSize = 17,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	Ui.label(b, Ui.t("TOWER_COST", { cost = TowerStats.buildCost() }, "{cost} gold"), {
		Position = UDim2.fromOffset(0, 74),
		Size = UDim2.new(1, 0, 0, 20),
		TextSize = 14,
		TextColor3 = Color3.fromRGB(150, 105, 0),
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	if not Ui.layout.touch then
		Ui.label(b, tostring(order), {
			Position = UDim2.fromOffset(6, 4),
			Size = UDim2.fromOffset(16, 16),
			TextSize = 12,
			TextColor3 = Ui.Theme.textDim,
		})
	end
	elementButtons[el] = { button = b, stroke = stroke }
end

-- ===== selection panel ===================================================================

local function selectedTower(): any
	local S = ctx.State
	local sel = S.selection
	return sel and S.towerAt(S.you, sel.x, sel.y)
end

local function refreshPanel()
	local S = ctx.State
	local t = selectedTower()
	panel.Visible = t ~= nil and S.inMatch() and not S.eliminated and S.results == nil
	if not panel.Visible then
		return
	end
	local r = Config.towerLevel(t.element, t.level)
	panelTitle.Text = Ui.elementName(t.element) .. "  ·  " .. Ui.t("LEVEL", { n = t.level }, "Level {n}")
	panelStats.Text = TowerMenu.statsLine(t.element, t.level) .. "\n" .. TowerMenu.specialText(r and r.special)
	local cost = TowerStats.upgradeCost(t.level)
	if cost then
		local nr = Config.towerLevel(t.element, t.level + 1)
		upgradeButton.Text = Ui.t("UPGRADE") .. "  " .. Ui.t("TOWER_COST", { cost = cost }, "{cost} gold")
		upgradeInfo.Text = Ui.t("NEXT_LEVEL_STATS", {
			dmg = num(r.damage),
			dmg2 = num(nr.damage),
			rng = num(r.range),
			rng2 = num(nr.range),
		}, "Damage {dmg} -> {dmg2} · Range {rng} -> {rng2}")
		Ui.setEnabled(upgradeButton, not pending and S.gold() >= cost)
	else
		upgradeButton.Text = Ui.t("MAX_LEVEL")
		upgradeInfo.Text = ""
		Ui.setEnabled(upgradeButton, false)
	end
	sellButton.Text = Ui.t("SELL") .. "  +" .. Ui.t("TOWER_COST", { cost = TowerStats.sellValue(t.level) }, "{cost} gold")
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

-- ===== start =============================================================================

function TowerMenu.start(c)
	ctx = c
	gui, root = Ui.screen("ETD_TowerMenu", 3)

	bar = Ui.panel(root, {
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -8),
		Size = UDim2.fromOffset(0, 120),
		AutomaticSize = Enum.AutomaticSize.X,
		Visible = false,
	})
	Ui.padding(bar, 8)
	Ui.list(bar, true, 8, Enum.HorizontalAlignment.Center)
	for i, el in Config.towerElements do
		elementButton(el, i)
	end
	rowButton = Ui.button(bar, Ui.t("ROW_MODE", nil, "Row"), {
		Size = UDim2.fromOffset(72, 104),
		LayoutOrder = 10,
		TextSize = 16,
	}, function()
		ctx.State.setRowMode(not ctx.State.rowMode)
	end)
	exitButton = Ui.button(bar, "X", {
		Size = UDim2.fromOffset(64, 104),
		LayoutOrder = 11,
		TextSize = 26,
		BackgroundColor3 = Ui.Theme.bad,
	}, function()
		ctx.State.setBuild(nil)
	end)

	info = Ui.panel(root, {
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -136),
		Size = UDim2.fromOffset(420, 74),
		Visible = false,
	})
	Ui.padding(info, 8)
	infoTitle = Ui.label(info, "", { Font = Ui.FONT_BOLD, TextSize = 17 })
	infoStats = Ui.label(info, "", { Position = UDim2.fromOffset(0, 22), Size = UDim2.new(1, 0, 0, 36), TextSize = 14, TextColor3 = Ui.Theme.textDim })

	panel = Ui.panel(root, {
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -136),
		Size = UDim2.fromOffset(420, 176),
		Visible = false,
	})
	Ui.padding(panel, 10)
	panelTitle = Ui.label(panel, "", { Size = UDim2.new(1, -60, 0, 24), Font = Ui.FONT_BOLD, TextSize = 19 })
	panelStats = Ui.label(panel, "", { Position = UDim2.fromOffset(0, 26), Size = UDim2.new(1, 0, 0, 38), TextSize = 14, TextColor3 = Ui.Theme.textDim })
	upgradeInfo = Ui.label(panel, "", { Position = UDim2.fromOffset(0, 64), Size = UDim2.new(1, 0, 0, 20), TextSize = 14, TextColor3 = Ui.Theme.good })
	upgradeButton = Ui.button(panel, "", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(0.58, -4, 0, Ui.TAP),
		BackgroundColor3 = Ui.Theme.good,
		TextSize = 17,
	}, function()
		runOnSelected("upgrade")
	end)
	sellButton = Ui.button(panel, "", {
		AnchorPoint = Vector2.new(1, 1),
		Position = UDim2.fromScale(1, 1),
		Size = UDim2.new(0.42, -4, 0, Ui.TAP),
		BackgroundColor3 = Color3.fromRGB(235, 150, 60),
		TextSize = 17,
	}, function()
		runOnSelected("sell")
	end)
	Ui.button(panel, "X", {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP - 8),
		BackgroundColor3 = Ui.Theme.panelAlt,
		TextColor3 = Ui.Theme.text,
		TextSize = 20,
	}, function()
		ctx.State.setSelection(nil)
	end)

	Ui.onLayout(function(L)
		local size = if L.compact then 88 else 104
		for _, eb in elementButtons do
			eb.button.Size = UDim2.fromOffset(size, size)
		end
		rowButton.Size = UDim2.fromOffset(72, size)
		exitButton.Size = UDim2.fromOffset(64, size)
		bar.Size = UDim2.fromOffset(0, size + 16)
		info.Position = UDim2.new(0.5, 0, 1, -(size + 32))
		panel.Position = UDim2.new(0.5, 0, 1, -(size + 32))
		refreshBar()
	end)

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
