-- Attack panel: purchasable monsters (price, income bonus, HP at the current wave, speed,
-- element, weak to / resists), quantity 1/5/10/MAX, target (chosen opponent or ALL), live total
-- price and explicit, debounced sends -> MatchCommand { type = "send", monster, quantity, target }.
--
-- Alpha UX pass (Track 4) - fastest possible sending, same command and server rules:
--   * every monster row has its own quick-send button with the order total (one tap / click
--     sends the current quantity to the current target); tapping the row only selects it, and
--     the footer Send button sends the selected monster as before;
--   * affordability states: rows you cannot afford even once are dimmed with a red price; a
--     quick-send button is disabled when the chosen quantity is not affordable; the footer says
--     how much gold is missing; the total also shows the income gain of the order;
--   * target chips show each opponent's lives ("All (n)" first);
--   * PC shortcuts while the panel is open: Q / E previous / next monster, C quantity,
--     R target, F send (T toggles the panel, Hud); key badges are hidden on touch devices;
--   * compact (phone) drawer: no title row, 68 px rows, quantity + Send in one row; every touch
--     target is >= Ui.TAP;
--   * texts are only rewritten when gold, wave, target, quantity or selection changed.
-- Responsive pass: Hud docks this panel on the right (wide screens), in the right-hand drawer
-- (phones, narrow windows, portrait tablets) or in a full-width bottom sheet (narrow portrait).
-- Names, prices and totals keep the primary text minimum, the other lines the caption minimum
-- (Ui.fitText); the header rows are re-measured on every layout change.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Waves = require(Shared.Logic.Waves)

local Ui = require(script.Parent.Ui)

local MonsterShop = {}

local QUANTITIES = { 1, 5, 10, "MAX" }
local SEND_COOLDOWN = 0.6
local QUICK_W = 84 -- quick-send button width (design px)
local ROW_H = 84
local ROW_H_COMPACT = 56 -- phones: name + price only, one finger-high (Ui.TAP) row
local ROW_GAP = 6
local TEXT_X = 56 -- left edge of the row texts (after the 44 px icon)

type Row = {
	def: any,
	frame: TextButton,
	stroke: UIStroke,
	name: TextLabel,
	price: TextLabel,
	hp: TextLabel,
	rel: TextLabel,
	quick: TextButton,
}

local ctx: any
local panel: Frame
local titleLabel: TextLabel
local hpCaption: TextLabel
local keysLabel: TextLabel
local sendToLabel: TextLabel
local targetRow: ScrollingFrame
local list: ScrollingFrame
local footer: Frame
local summaryLabel: TextLabel
local totalLabel: TextLabel
local qtyHolder: Frame
local qtyCycle: TextButton -- phones: one button that cycles the quantity (replaces the four)
local sendButton: TextButton
local rows: { [string]: Row } = {}
local rowOrder: { string } = {}
local targetChips: { [string]: TextButton } = {}
local qtyButtons: { [any]: TextButton } = {}
local selectedMonster: string? = nil
local quantity: any = 1
local pending = false
local lastSend = 0
local lastKey = ""
local hpWave = -1
local rowH = ROW_H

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

-- Copies and total gold of an order of `def` with the current quantity (same rule as the
-- server: price per copy per target; MAX = as many as the gold allows, capped).
local function orderOf(def: any, targets: number, gold: number): (number, number)
	local per = def.cost * targets
	if per <= 0 then
		return 0, 0
	end
	if quantity == "MAX" then
		local n = math.min(Config.Economy.maxPerPurchase, gold // per)
		return n, n * per
	end
	return quantity, quantity * per
end

local function setText(l: TextLabel | TextButton, text: string)
	if l.Text ~= text then
		l.Text = text
	end
end

-- ===== refresh ===========================================================================

local function refreshTargets()
	local S = ctx.State
	for id, b in targetChips do
		local text
		if id == "ALL" then
			text = Ui.t("SHOP_ALL_N", { n = #S.opponents(true) }, "All ({n})")
		else
			local p = S.players[id]
			text = if p then Ui.t("SHOP_TARGET_LIVES", { name = p.name, lives = p.lives or 0 }, "{name}  💖{lives}") else id
		end
		setText(b, text)
		Ui.setSelected(b, id == S.target, "danger")
	end
end

local function refresh(force: boolean?)
	local S = ctx.State
	refreshTargets()
	local gold = S.gold()
	local targets = targetCount()
	local wave = S.wave or 0
	local key = table.concat({
		tostring(gold),
		tostring(targets),
		tostring(quantity),
		tostring(selectedMonster),
		tostring(pending),
		tostring(S.eliminated),
		tostring(wave),
		tostring(S.target),
	}, "|")
	if key == lastKey and not force then
		return
	end
	lastKey = key
	local blocked = pending or S.eliminated or targets == 0

	if wave ~= hpWave then
		hpWave = wave
		hpCaption.Text = Ui.t("SHOP_HP_AT_WAVE", { n = math.max(1, wave) }, "HP at wave {n}")
		for _, r in rows do
			r.hp.Text = Ui.t("SHOP_HP_LINE", {
				hp = Ui.formatNumber(sentHp(r.def)),
				spd = string.format("%.1f", r.def.speed),
			}, "HP {hp} · Speed {spd}")
		end
	end

	for id, r in rows do
		local def = r.def
		local sel = id == selectedMonster
		r.stroke.Color = if sel then Ui.Theme.accent else Ui.Theme.stroke
		r.stroke.Thickness = if sel then 3 else 1
		r.frame.BackgroundColor3 = if sel then Ui.Theme.selectedBg else Ui.Theme.panel
		local one = def.cost * math.max(1, targets)
		local affordable = gold >= one
		r.frame.BackgroundTransparency = if affordable then 0 else 0.45
		r.name.TextTransparency = if affordable then 0 else 0.4
		r.price.TextColor3 = if affordable then Ui.Theme.goldText else Ui.Theme.bad
		local n, total = orderOf(def, targets, gold)
		local shown = if n > 0 then total else one * (if quantity == "MAX" then 1 else quantity)
		local prefix = if quantity == "MAX" then "~" else ""
		setText(r.quick, Ui.t("SHOP_SEND_COST", { cost = prefix .. Ui.formatNumber(shown) }, "Send\n{cost}"))
		Ui.setEnabled(r.quick, not blocked and n > 0 and gold >= total)
	end

	for q, b in qtyButtons do
		Ui.setSelected(b, q == quantity)
	end
	if qtyCycle then
		setText(qtyCycle, if quantity == "MAX" then "MAX" else "×" .. tostring(quantity))
	end

	local def = selectedMonster and Config.monsterById[selectedMonster]
	local can = false
	if not def then
		summaryLabel.Text = ""
		totalLabel.Text = Ui.t("PICK_MONSTER", nil, "Pick a monster")
		totalLabel.TextColor3 = Ui.Theme.text
	else
		summaryLabel.Text = def.name .. "  ·  " .. Ui.elementTag(def.element) .. "  ·  " .. MonsterShop.relationText(def.element)
		if targets == 0 then
			totalLabel.Text = Ui.t("ERR_NO_TARGET")
			totalLabel.TextColor3 = Ui.Theme.bad
		else
			local n, total = orderOf(def, targets, gold)
			can = n > 0 and gold >= total
			if can then
				totalLabel.Text = Ui.t("SHOP_TOTAL", {
					total = (if quantity == "MAX" then "~" else "") .. Ui.formatNumber(total),
					inc = Ui.formatNumber(def.income * n * targets),
					qty = n,
					targets = targets,
				}, "{total} gold · +{inc} income  ({qty}×{targets})")
				totalLabel.TextColor3 = Ui.Theme.text
			else
				local need = (if n > 0 then total else def.cost * targets) - gold
				totalLabel.Text = Ui.t("SHOP_NEED_GOLD", { n = Ui.formatNumber(math.max(1, need)) }, "Need {n} more gold")
				totalLabel.TextColor3 = Ui.Theme.bad
			end
		end
	end
	Ui.setEnabled(sendButton, can and not blocked)
end

-- ===== actions ===========================================================================

local function send(monster: string?)
	local S = ctx.State
	local id = monster or selectedMonster
	if pending or not id or S.eliminated or os.clock() - lastSend < SEND_COOLDOWN then
		return
	end
	selectedMonster = id
	lastSend = os.clock()
	pending = true
	refresh(true)
	ctx.Net.command({ type = "send", monster = id, quantity = quantity, target = S.target }):andThen(function()
		pending = false
		refresh(true)
	end)
end

local function selectMonster(id: string)
	if selectedMonster ~= id then
		selectedMonster = id
		ctx.Audio.play("ui_click")
		refresh(true)
	end
end

-- Keep a row inside the visible part of the list (keyboard selection). Canvas units are design
-- px (rows have fixed heights), the window size is converted from real px.
local function scrollTo(id: string)
	local index = table.find(rowOrder, id)
	if not index then
		return
	end
	local y = (index - 1) * (rowH + ROW_GAP)
	local window = list.AbsoluteWindowSize.Y / math.max(0.01, Ui.layout.scale)
	local cp = list.CanvasPosition
	if y < cp.Y then
		list.CanvasPosition = Vector2.new(cp.X, y)
	elseif y + rowH > cp.Y + window then
		list.CanvasPosition = Vector2.new(cp.X, math.max(0, y + rowH - window))
	end
end

local function stepMonster(dir: number)
	local n = #rowOrder
	if n == 0 then
		return
	end
	local i = table.find(rowOrder, selectedMonster or "")
	if not i then
		i = if dir > 0 then 1 else n
	else
		i = (i - 1 + dir) % n + 1
	end
	selectMonster(rowOrder[i])
	scrollTo(rowOrder[i])
end

local function cycleQuantity()
	local i = table.find(QUANTITIES, quantity) or 0
	quantity = QUANTITIES[i % #QUANTITIES + 1]
	ctx.Audio.play("ui_click")
	refresh(true)
end

local function cycleTarget()
	local S = ctx.State
	local ids = { "ALL" }
	for _, p in S.opponents(true) do
		table.insert(ids, p.id)
	end
	local i = table.find(ids, S.target) or 0
	S.setTarget(ids[i % #ids + 1])
	ctx.Audio.play("ui_click")
end

-- ===== build =============================================================================

local function rebuildTargets()
	local S = ctx.State
	for _, b in targetChips do
		b:Destroy()
	end
	table.clear(targetChips)
	local h = if Ui.layout.tap then Ui.TAP else 40
	local function chip(id: string, order: number)
		local b = Ui.fitText(Ui.button(targetRow, "", {
			Size = UDim2.fromOffset(0, h),
			AutomaticSize = Enum.AutomaticSize.X,
			TextSize = Ui.Type.body + 1,
			TextWrapped = false,
			LayoutOrder = order,
			Variant = "secondary",
		}, function()
			S.setTarget(id)
		end))
		Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 12), PaddingRight = UDim.new(0, 12) }, b)
		Ui.make("UISizeConstraint", { MinSize = Vector2.new(h, h) }, b)
		targetChips[id] = b
	end
	chip("ALL", 0)
	for i, p in S.opponents(true) do
		chip(p.id, i)
	end
	if S.target ~= "ALL" and targetCount() == 0 then
		S.target = "ALL"
	end
	refresh(true)
end

local function monsterRow(def: any, order: number)
	local frame = Ui.button(list, "", {
		Size = UDim2.new(1, -8, 0, ROW_H),
		Variant = "surface",
		LayoutOrder = order,
	}, function()
		selectMonster(def.id)
	end)
	local stroke = Ui.stroke(frame, Ui.Theme.stroke, 1)
	-- Same silhouette / colour / symbol vocabulary as the 3D monster (Looks).
	local icon = Ui.monsterIcon(frame, def, 44)
	icon.AnchorPoint = Vector2.new(0, 0.5)
	icon.Position = UDim2.new(0, 6, 0.5, 0)
	local textW = -(TEXT_X + QUICK_W + 12)
	local name = Ui.fitText(Ui.label(frame, def.name, {
		Position = UDim2.fromOffset(TEXT_X, 6),
		Size = UDim2.new(1, textW, 0, 20),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.label,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	local price = Ui.fitText(Ui.label(frame, Ui.t("SHOP_PRICE_LINE", { cost = def.cost, inc = def.income }, "{cost} gold · +{inc} income"), {
		Position = UDim2.fromOffset(TEXT_X, 27),
		Size = UDim2.new(1, textW, 0, 18),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.small,
		TextColor3 = Ui.Theme.goldText,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.small, true)
	local hp = Ui.fitText(Ui.label(frame, "", {
		Position = UDim2.fromOffset(TEXT_X, 46),
		Size = UDim2.new(1, textW, 0, 18),
		TextSize = Ui.Type.small,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.small, true)
	local relText = MonsterShop.relationText(def.element)
	local group = type(def.specials) == "table" and def.specials.groupSize or 1
	if group > 1 then
		relText = Ui.t("MON_SPECIAL_GROUP", { n = group }) .. " · " .. relText
	end
	local rel = Ui.fitText(Ui.label(frame, relText, {
		Position = UDim2.fromOffset(TEXT_X, 64),
		Size = UDim2.new(1, textW, 0, 16),
		TextSize = Ui.Type.caption,
		TextColor3 = Ui.Theme.textDim,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.caption, true)
	local quick: TextButton
	quick = Ui.button(frame, "", {
		AnchorPoint = Vector2.new(1, 0.5),
		Position = UDim2.new(1, -6, 0.5, 0),
		Size = UDim2.fromOffset(QUICK_W, Ui.TAP),
		Variant = "danger",
		TextSize = Ui.Type.body,
		TextScaled = true, -- "Send" + total on two lines; shrinks for 5-digit totals
		ZIndex = 2,
	}, function()
		-- Activated can fire on a disabled button: a disabled quick-send only selects.
		if quick.Active then
			send(def.id)
		else
			selectMonster(def.id)
		end
	end)
	Ui.make("UITextSizeConstraint", { MaxTextSize = Ui.Type.label, MinTextSize = 14 }, quick)
	Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 4), PaddingRight = UDim.new(0, 4), PaddingTop = UDim.new(0, 4), PaddingBottom = UDim.new(0, 4) }, quick)
	rows[def.id] = { def = def, frame = frame, stroke = stroke, name = name, price = price, hp = hp, rel = rel, quick = quick }
	table.insert(rowOrder, def.id)
end

local function layout(L: any)
	local compact = L.compact
	local chipH = if L.tap then Ui.TAP else math.max(40, Ui.textSize(Ui.Type.body + 1) + 16)
	local capH = Ui.textSize(Ui.Type.caption, true) + 4
	local pad = if compact then 6 else 10
	local padding = panel:FindFirstChildOfClass("UIPadding")
	if padding then
		local u = UDim.new(0, pad)
		padding.PaddingLeft, padding.PaddingRight, padding.PaddingTop, padding.PaddingBottom = u, u, u, u
	end
	local y = 0
	titleLabel.Visible = not compact
	-- Phones (drawer about 290 design px tall): no title, "Send to" or HP captions; the target
	-- chips share the bottom row with a quantity cycle button and Send, so the list keeps room
	-- for about three monster rows (rows show name + price only).
	hpCaption.Visible = not compact
	sendToLabel.Visible = not compact
	hpCaption.Size = UDim2.new(0.6, 0, 0, capH)
	local titleH = Ui.textSize(Ui.Type.title) + 6
	if not compact then
		titleLabel.Size = UDim2.new(0.45, 0, 0, titleH)
		hpCaption.Position = UDim2.new(1, 0, 0, math.max(0, titleH - capH))
		y = titleH + 2
	end
	keysLabel.Visible = not compact and not L.touch
	if keysLabel.Visible then
		keysLabel.Position = UDim2.fromOffset(0, y)
		keysLabel.Size = UDim2.new(1, 0, 0, capH)
		y += capH + 2
	end
	if not compact then
		local sendH = Ui.textSize(Ui.Type.small, true) + 4
		sendToLabel.Position = UDim2.fromOffset(0, y)
		sendToLabel.Size = UDim2.new(0.5, 0, 0, sendH)
		y += sendH + 2
	end
	for _, b in targetChips do
		b.Size = UDim2.fromOffset(0, chipH)
		local c = b:FindFirstChildOfClass("UISizeConstraint")
		if c then
			c.MinSize = Vector2.new(chipH, chipH)
		end
	end

	local summaryH = if compact then 0 else Ui.textSize(Ui.Type.caption, true) + 6
	local totalH = Ui.textSize(Ui.Type.body + 1) + 6
	local footerH = summaryH + totalH + 4 + Ui.TAP
	footer.Size = UDim2.new(1, 0, 0, footerH)
	summaryLabel.Visible = not compact
	summaryLabel.Size = UDim2.new(1, 0, 0, summaryH)
	totalLabel.Position = UDim2.fromOffset(0, summaryH)
	totalLabel.Size = UDim2.new(1, 0, 0, totalH)
	local qw = if L.tap then Ui.TAP else 52
	for _, b in qtyButtons do
		b.Size = UDim2.fromOffset(qw, Ui.TAP)
	end
	qtyHolder.Visible = not compact
	qtyCycle.Visible = compact
	if compact then
		-- Bottom row: [target chips (scroll)] [quantity] [Send].
		local sendW = 96
		sendButton.Size = UDim2.fromOffset(sendW, Ui.TAP)
		qtyCycle.Size = UDim2.fromOffset(qw, Ui.TAP)
		qtyCycle.Position = UDim2.new(1, -(sendW + 6), 1, 0)
		targetRow.ScrollBarThickness = 0 -- swipe; no bar under the chips
		targetRow.Position = UDim2.new(0, 0, 1, -chipH)
		targetRow.Size = UDim2.new(1, -(sendW + qw + 18), 0, chipH)
	else
		local qtyW = #QUANTITIES * (qw + 6)
		qtyHolder.Size = UDim2.fromOffset(qtyW, Ui.TAP)
		sendButton.Size = UDim2.new(1, -qtyW, 0, Ui.TAP)
		targetRow.ScrollBarThickness = 4
		targetRow.Position = UDim2.fromOffset(0, y)
		targetRow.Size = UDim2.new(1, 0, 0, chipH + 6)
		y += chipH + 10
	end
	list.Position = UDim2.fromOffset(0, y)
	list.Size = UDim2.new(1, 0, 1, -(y + footerH + 6))

	-- Rows: name / price / HP / relations; phones keep name + price in a finger-high row.
	local nameH = Ui.textSize(Ui.Type.label) + 4
	local lineH = Ui.textSize(Ui.Type.small, true) + 4
	local capLineH = Ui.textSize(Ui.Type.caption, true) + 3
	rowH = if compact then math.max(ROW_H_COMPACT, nameH + lineH + 8) else math.max(ROW_H, 8 + nameH + 2 * lineH + capLineH)
	local ty = if compact then math.floor((rowH - nameH - lineH) / 2) else 4
	for _, r in rows do
		r.frame.Size = UDim2.new(1, -8, 0, rowH)
		r.name.Position = UDim2.fromOffset(TEXT_X, ty)
		r.name.Size = UDim2.new(1, -(TEXT_X + QUICK_W + 12), 0, nameH)
		r.price.Position = UDim2.fromOffset(TEXT_X, ty + nameH)
		r.price.Size = UDim2.new(1, -(TEXT_X + QUICK_W + 12), 0, lineH)
		r.hp.Visible = not compact
		r.hp.Position = UDim2.fromOffset(TEXT_X, ty + nameH + lineH)
		r.hp.Size = UDim2.new(1, -(TEXT_X + QUICK_W + 12), 0, lineH)
		r.rel.Visible = not compact
		r.rel.Position = UDim2.fromOffset(TEXT_X, ty + nameH + 2 * lineH)
		r.rel.Size = UDim2.new(1, -(TEXT_X + QUICK_W + 12), 0, capLineH)
	end
end

function MonsterShop.start(c)
	ctx = c
	panel = Ui.panel(nil, { Name = "Shop" })
	Ui.padding(panel, 10)
	titleLabel = Ui.fitText(Ui.label(panel, Ui.t("ATTACK", nil, "Attack"), {
		Size = UDim2.new(0.45, 0, 0, 26),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.title,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	hpCaption = Ui.fitText(Ui.label(panel, "", {
		AnchorPoint = Vector2.new(1, 0),
		Size = UDim2.new(0.6, 0, 0, 16),
		TextSize = Ui.Type.caption,
		TextColor3 = Ui.Theme.textDim,
		TextXAlignment = Enum.TextXAlignment.Right,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.caption, true)
	keysLabel = Ui.fitText(Ui.label(panel, Ui.t("SHOP_KEYS", nil, "Q/E monster · C amount · R target · F send"), {
		Size = UDim2.new(1, 0, 0, 16),
		TextSize = Ui.Type.caption,
		TextColor3 = Ui.Theme.textDim,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.caption, true)
	sendToLabel = Ui.fitText(Ui.label(panel, Ui.t("SEND_TO"), {
		Size = UDim2.new(0.5, 0, 0, 16),
		TextSize = Ui.Type.small,
		TextColor3 = Ui.Theme.textDim,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.small, true)
	targetRow = Ui.scrollList(panel, { Size = UDim2.new(1, 0, 0, 52) }, 6, true)

	list = Ui.scrollList(panel, nil, ROW_GAP)
	for i, def in Config.purchasableMonsters() do
		monsterRow(def, i)
	end

	footer = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(1, 0, 0, 100),
		BackgroundTransparency = 1,
	}, panel)
	summaryLabel = Ui.fitText(Ui.label(footer, "", {
		Size = UDim2.new(1, 0, 0, 18),
		TextSize = Ui.Type.caption,
		TextColor3 = Ui.Theme.textDim,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.caption, true)
	totalLabel = Ui.fitText(Ui.label(footer, "", {
		Size = UDim2.new(1, 0, 0, 22),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.body + 1,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	qtyHolder = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		BackgroundTransparency = 1,
		Size = UDim2.fromOffset(4 * 58, Ui.TAP),
	}, footer)
	Ui.list(qtyHolder, true, 6)
	for i, q in QUANTITIES do
		qtyButtons[q] = Ui.button(qtyHolder, tostring(q), {
			Size = UDim2.fromOffset(52, Ui.TAP),
			LayoutOrder = i,
			TextSize = Ui.Type.button,
			Variant = "secondary",
		}, function()
			quantity = q
			refresh(true)
		end)
	end
	Ui.keyHint(qtyButtons.MAX, "C")
	qtyCycle = Ui.fitText(Ui.button(footer, "×1", {
		AnchorPoint = Vector2.new(1, 1),
		Position = UDim2.new(1, -102, 1, 0),
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP),
		TextSize = Ui.Type.button,
		Variant = "secondary",
		Visible = false,
	}, cycleQuantity))
	sendButton = Ui.button(footer, Ui.t("SEND", nil, "Send"), {
		AnchorPoint = Vector2.new(1, 1),
		Position = UDim2.fromScale(1, 1),
		Size = UDim2.new(1, -4 * 58, 0, Ui.TAP),
		Variant = "danger",
		TextSize = Ui.Type.title,
	}, function()
		if sendButton.Active then
			send(nil)
		end
	end)
	Ui.keyHint(sendButton, "F")

	ctx.Hud.dock("shop", panel)
	Ui.onLayout(layout)

	-- PC shortcuts, only while the attack panel is open (T opens it).
	local function shopKey(fn: () -> ())
		return function()
			local S = ctx.State
			if S.inMatch() and not S.eliminated and S.results == nil and ctx.Hud.isPanelVisible("shop") then
				fn()
			end
		end
	end
	Ui.bindKey(Enum.KeyCode.Q, shopKey(function()
		stepMonster(-1)
	end))
	Ui.bindKey(Enum.KeyCode.E, shopKey(function()
		stepMonster(1)
	end))
	Ui.bindKey(Enum.KeyCode.C, shopKey(cycleQuantity))
	Ui.bindKey(Enum.KeyCode.R, shopKey(cycleTarget))
	Ui.bindKey(Enum.KeyCode.F, shopKey(function()
		if sendButton.Active then
			send(nil)
		end
	end))

	local S = ctx.State
	S.on("init", function()
		pending = false
		hpWave = -1
		if selectedMonster == nil then
			selectedMonster = rowOrder[1] -- one tap less: the cheapest starter is preselected
		end
		rebuildTargets()
	end)
	S.on("target", function()
		refresh(true)
	end)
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
