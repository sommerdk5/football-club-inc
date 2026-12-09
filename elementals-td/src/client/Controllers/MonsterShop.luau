-- Attack panel: purchasable monsters (price, income bonus, HP, speed, element, weak to / resists),
-- quantity 1/5/10/MAX, target (chosen opponent or ALL), live total price and an explicit,
-- debounced Send button -> MatchCommand { type = "send", monster, quantity, target }.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Waves = require(Shared.Logic.Waves)

local Ui = require(script.Parent.Ui)

local MonsterShop = {}

local QUANTITIES = { 1, 5, 10, "MAX" }
local SEND_COOLDOWN = 0.6

local ctx: any
local panel: Frame
local targetRow: ScrollingFrame
local list: ScrollingFrame
local totalLabel: TextLabel
local sendButton: TextButton
local rows: { [string]: { button: TextButton, stroke: UIStroke, hp: TextLabel } } = {}
local qtyButtons: { [any]: TextButton } = {}
local selectedMonster: string? = nil
local quantity: any = 1
local pending = false
local lastSend = 0

-- Monster element relations from Elements.json beats (same rule as Waves.describe).
function MonsterShop.relations(element: string): (string?, string?)
	local weakTo, resists = nil, nil
	for towerEl, victim in Config.Elements.beats do
		if victim == element then
			weakTo = towerEl
		end
		if towerEl == element then
			resists = victim
		end
	end
	return weakTo, resists
end

function MonsterShop.relationText(element: string): string
	local weakTo, resists = MonsterShop.relations(element)
	local parts = {}
	if weakTo then
		table.insert(parts, Ui.t("WEAK_TO", { el = Ui.elementName(weakTo) }, "Weak to {el}"))
	end
	if resists then
		table.insert(parts, Ui.t("RESISTS", { el = Ui.elementName(resists) }, "Resists {el}"))
	end
	if #parts == 0 then
		return Ui.t("NEUTRAL_ELEMENT", nil, "Neutral: no weakness")
	end
	return table.concat(parts, " · ")
end

local function sentHp(def: any): number
	local wave = ctx.State.wave or 0
	return math.floor(def.hp * Waves.sentHpMult(wave) + 0.5)
end

local function targetCount(): number
	local S = ctx.State
	if S.target == "ALL" then
		return #S.opponents(true)
	end
	local p = S.players[S.target]
	return if p and not p.eliminated and S.target ~= S.you then 1 else 0
end

local function refresh()
	local S = ctx.State
	local gold = S.gold()
	local targets = targetCount()
	for id, r in rows do
		local def = Config.monsterById[id]
		local sel = id == selectedMonster
		r.stroke.Color = if sel then Ui.Theme.accent else Ui.Theme.stroke
		r.stroke.Thickness = if sel then 3 else 1
		r.button.BackgroundTransparency = if gold >= def.cost * math.max(1, targets) then 0 else 0.4
		r.hp.Text = Ui.t("MONSTER_LINE", {
			hp = sentHp(def),
			spd = string.format("%.1f", def.speed),
			inc = def.income,
		}, "HP {hp} · Speed {spd} · +{inc} income")
	end
	for q, b in qtyButtons do
		local on = q == quantity
		b.BackgroundColor3 = if on then Ui.Theme.accent else Ui.Theme.panelAlt
		b.TextColor3 = if on then Color3.new(1, 1, 1) else Ui.Theme.text
	end
	local def = selectedMonster and Config.monsterById[selectedMonster]
	local can = false
	if not def then
		totalLabel.Text = Ui.t("PICK_MONSTER", nil, "Pick a monster")
	elseif targets == 0 then
		totalLabel.Text = Ui.t("ERR_NO_TARGET")
	else
		local per = def.cost * targets
		if quantity == "MAX" then
			local n = math.min(Config.Economy.maxPerPurchase, gold // per)
			totalLabel.Text = Ui.t("TOTAL_COST") .. ": ≈" .. Ui.formatNumber(n * per) .. "  (" .. n .. "×" .. targets .. ")"
			can = n > 0
		else
			local total = per * quantity
			totalLabel.Text = Ui.t("TOTAL_COST") .. ": " .. Ui.formatNumber(total) .. "  (" .. quantity .. "×" .. targets .. ")"
			can = gold >= total
		end
	end
	totalLabel.TextColor3 = if can or not def then Ui.Theme.text else Ui.Theme.bad
	Ui.setEnabled(sendButton, can and not pending and not S.eliminated)
	-- Targets.
	for _, ch in targetRow:GetChildren() do
		if ch:IsA("TextButton") then
			local on = ch:GetAttribute("Target") == S.target
			ch.BackgroundColor3 = if on then Ui.Theme.accent else Ui.Theme.panelAlt
			ch.TextColor3 = if on then Color3.new(1, 1, 1) else Ui.Theme.text
		end
	end
end

local function rebuildTargets()
	local S = ctx.State
	for _, ch in targetRow:GetChildren() do
		if ch:IsA("TextButton") then
			ch:Destroy()
		end
	end
	local function chip(id: string, text: string, order: number)
		local b = Ui.button(targetRow, text, {
			Size = UDim2.fromOffset(0, 44),
			AutomaticSize = Enum.AutomaticSize.X,
			TextSize = 15,
			LayoutOrder = order,
		}, function()
			S.setTarget(id)
		end)
		b:SetAttribute("Target", id)
		Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 12), PaddingRight = UDim.new(0, 12) }, b)
	end
	chip("ALL", Ui.t("ALL_OPPONENTS"), 0)
	for i, p in S.opponents(true) do
		chip(p.id, p.name, i)
	end
	if S.target ~= "ALL" and targetCount() == 0 then
		S.target = "ALL"
	end
	refresh()
end

local function send()
	local S = ctx.State
	if pending or not selectedMonster or os.clock() - lastSend < SEND_COOLDOWN then
		return
	end
	lastSend = os.clock()
	pending = true
	refresh()
	ctx.Net.command({ type = "send", monster = selectedMonster, quantity = quantity, target = S.target }):andThen(function()
		pending = false
		refresh()
	end)
end

local function monsterRow(def: any, order: number)
	local b = Ui.button(list, "", {
		Size = UDim2.new(1, -8, 0, 76),
		BackgroundColor3 = Ui.Theme.panel,
		LayoutOrder = order,
	}, function()
		selectedMonster = def.id
		ctx.Audio.play("ui_click")
		refresh()
	end)
	local stroke = Ui.stroke(b, Ui.Theme.stroke, 1)
	local swatch = Ui.make("Frame", {
		Position = UDim2.fromOffset(8, 10),
		Size = UDim2.fromOffset(40, 40),
		BackgroundColor3 = Ui.monsterColor(def),
	}, b)
	Ui.round(swatch)
	Ui.stroke(swatch, Ui.elementColor(def.element):Lerp(Color3.new(0, 0, 0), 0.2), 2)
	Ui.label(swatch, Ui.GLYPH[def.element] or Ui.GLYPH.Neutral, {
		Size = UDim2.fromScale(1, 1),
		TextSize = 20,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	Ui.label(b, def.name, { Position = UDim2.fromOffset(56, 4), Size = UDim2.new(1, -130, 0, 22), Font = Ui.FONT_BOLD, TextSize = 16 })
	Ui.label(b, Ui.t("TOWER_COST", { cost = def.cost }, "{cost} gold"), {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -8, 0, 4),
		Size = UDim2.fromOffset(80, 22),
		Font = Ui.FONT_BOLD,
		TextSize = 15,
		TextColor3 = Color3.fromRGB(150, 105, 0),
		TextXAlignment = Enum.TextXAlignment.Right,
	})
	local hp = Ui.label(b, "", { Position = UDim2.fromOffset(56, 26), Size = UDim2.new(1, -64, 0, 20), TextSize = 13 })
	Ui.label(b, Ui.elementName(def.element) .. " · " .. MonsterShop.relationText(def.element), {
		Position = UDim2.fromOffset(56, 46),
		Size = UDim2.new(1, -64, 0, 20),
		TextSize = 13,
		TextColor3 = Ui.Theme.textDim,
	})
	rows[def.id] = { button = b, stroke = stroke, hp = hp }
end

function MonsterShop.start(c)
	ctx = c
	panel = Ui.panel(nil, { Name = "Shop" })
	Ui.padding(panel, 10)
	Ui.label(panel, Ui.t("ATTACK", nil, "Attack"), { Size = UDim2.new(1, 0, 0, 26), Font = Ui.FONT_BOLD, TextSize = 20 })
	Ui.label(panel, Ui.t("SEND_TO"), { Position = UDim2.fromOffset(0, 28), Size = UDim2.new(1, 0, 0, 18), TextSize = 13, TextColor3 = Ui.Theme.textDim })
	targetRow = Ui.make("ScrollingFrame", {
		Position = UDim2.fromOffset(0, 48),
		Size = UDim2.new(1, 0, 0, 52),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 4,
		ScrollingDirection = Enum.ScrollingDirection.X,
		AutomaticCanvasSize = Enum.AutomaticSize.X,
		CanvasSize = UDim2.new(),
	}, panel)
	Ui.list(targetRow, true, 6)

	local FOOTER = 150
	list = Ui.make("ScrollingFrame", {
		Position = UDim2.fromOffset(0, 106),
		Size = UDim2.new(1, 0, 1, -(106 + FOOTER)),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		ScrollingDirection = Enum.ScrollingDirection.Y,
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
	}, panel)
	Ui.list(list, false, 6)
	for i, def in Config.purchasableMonsters() do
		monsterRow(def, i)
	end

	local footer = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(1, 0, 0, FOOTER - 6),
		BackgroundTransparency = 1,
	}, panel)
	local qrow = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0, Ui.TAP) }, footer)
	Ui.list(qrow, true, 6)
	for i, q in QUANTITIES do
		qtyButtons[q] = Ui.button(qrow, tostring(q), {
			Size = UDim2.new(0.25, -5, 0, Ui.TAP),
			LayoutOrder = i,
			TextSize = 18,
		}, function()
			quantity = q
			refresh()
		end)
	end
	totalLabel = Ui.label(footer, "", { Position = UDim2.fromOffset(0, Ui.TAP + 4), Size = UDim2.new(1, 0, 0, 24), Font = Ui.FONT_BOLD, TextSize = 16 })
	sendButton = Ui.button(footer, Ui.t("SEND", nil, "Send"), {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(1, 0, 0, Ui.TAP),
		BackgroundColor3 = Ui.Theme.bad,
		TextSize = 20,
	}, send)

	ctx.Hud.dock("shop", panel)

	local S = ctx.State
	S.on("init", rebuildTargets)
	S.on("target", refresh)
	S.on("state", function()
		-- Rebuild target chips only when the set of living opponents changed.
		local key = {}
		for _, p in S.opponents(true) do
			table.insert(key, p.id)
		end
		local k = table.concat(key, ",")
		if panel:GetAttribute("TargetsKey") ~= k then
			panel:SetAttribute("TargetsKey", k)
			rebuildTargets()
		else
			refresh()
		end
	end)
end

return MonsterShop
