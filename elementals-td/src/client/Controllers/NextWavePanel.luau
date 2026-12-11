-- Next wave preview (Decision 64) from MatchState.nextWave (= Waves.describe output):
-- type, count, HP, speed, element, weak to / resists, boss flag.
--
-- Playtest 2 feedback ("see more waves ahead"): below the expanded next wave, a collapsible list
-- of the following waves (UPCOMING_ROWS, fewer on phones), one compact row each: wave number,
-- boss marker, main monster elements, monster icons with count x name. Rows come from
-- Waves.preview with the match seed (State.matchSeed, optional MatchInit field). Every player
-- faces the same automatic waves, so showing them is fair. Without a seed only seed-independent
-- facts are shown (which waves are boss waves and which boss comes). Previews are cached per
-- (seed, wave) and the rows are only rebuilt when the wave, seed or row count changes.
--
-- Alpha style pass (Track 4): shared tokens; every next-wave row has a stripe in the monster's
-- element colour and "Weak to" names the counter element with its symbol (what to build); the
-- header shows the total monster count; the upcoming-waves toggle is a Ui.TAP target on touch.
-- Responsive pass: every line keeps the readable text minimum (Ui.fitText; next-wave lines are
-- primary, the upcoming rows secondary) and row heights are derived from it; a layout change
-- rebuilds the rows. Long names and match-up lines end in "..." instead of overflowing.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Waves = require(Shared.Logic.Waves)

local Ui = require(script.Parent.Ui)

local NextWavePanel = {}

local UPCOMING_ROWS = 4 -- waves after the next one (5 in total)
local UPCOMING_ROWS_COMPACT = 3 -- phones
local MAX_ELEMENTS = 2 -- element tags per compact row

local ctx: any
local panel: Frame
local title: TextLabel
local list: ScrollingFrame
local nextHolder: Frame
local upToggle: TextButton
local upLabel: TextLabel
local setChevron: (boolean) -> ()
local upHolder: Frame
local lastKey = ""
local upKey = ""
local upOpen = true -- remembered for the session
local previews: { [number]: Waves.Preview } = {}
local previewSeed: number? = nil

local function elName(el: string?): string?
	return if el then Ui.elementName(el) else nil
end

-- Cached Waves.preview (the seed never changes within a match; cleared when it does).
local function previewOf(n: number, seed: number?): Waves.Preview
	if seed ~= previewSeed then
		table.clear(previews)
		previewSeed = seed
	end
	local p = previews[n]
	if not p then
		p = Waves.preview(n, seed)
		previews[n] = p
	end
	return p
end

local function upcomingRow(p: Waves.Preview, order: number)
	local l1 = Ui.textSize(Ui.Type.body, true) + 4 -- line 1 height
	local l2 = math.max(22, Ui.textSize(12, true) + 6) -- line 2 height
	local row = Ui.make("Frame", {
		Size = UDim2.new(1, 0, 0, 4 + l1 + 4 + l2 + 4),
		BackgroundColor3 = if p.isBoss then Ui.Theme.bossBg else Ui.Theme.panelAlt,
		LayoutOrder = order,
	}, upHolder)
	Ui.corner(row, Ui.Radius.sm + 2)
	-- Line 1: wave number, boss marker, main elements (right).
	local waveText = Ui.t("WAVE") .. " " .. tostring(p.index)
	local waveW = math.max(70, math.ceil(#waveText * Ui.textSize(Ui.Type.body, true) * 0.62) + 6)
	Ui.fitText(Ui.label(row, waveText, {
		Position = UDim2.fromOffset(8, 4),
		Size = UDim2.fromOffset(waveW, l1),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.body,
		TextWrapped = false,
	}), Ui.Type.body, true)
	local elLeft = 8 + waveW
	if p.isBoss then
		local pillH = Ui.textSize(11, true) + 4
		local pill = Ui.make("Frame", {
			Position = UDim2.fromOffset(elLeft, 4 + math.floor((l1 - pillH) / 2)),
			Size = UDim2.fromOffset(math.max(46, pillH * 3), pillH),
			BackgroundColor3 = Ui.Theme.bad,
			BorderSizePixel = 0,
		}, row)
		Ui.corner(pill, 8)
		Ui.fitText(Ui.label(pill, Ui.t("BOSS", nil, "BOSS"), {
			Size = UDim2.fromScale(1, 1),
			Font = Ui.FONT_BOLD,
			TextSize = 11,
			TextColor3 = Color3.new(1, 1, 1),
			TextXAlignment = Enum.TextXAlignment.Center,
			TextWrapped = false,
		}), 11, true)
		elLeft += math.max(46, pillH * 3) + 6
	end
	local tags = {}
	for i, el in p.elements do
		if i > MAX_ELEMENTS then
			break
		end
		table.insert(tags, Ui.elementTag(el))
	end
	Ui.fitText(Ui.label(row, table.concat(tags, " + "), {
		Position = UDim2.fromOffset(elLeft, 4),
		Size = UDim2.new(1, -elLeft - 8, 0, l1),
		TextSize = 13,
		TextColor3 = Ui.Theme.textDim,
		TextXAlignment = Enum.TextXAlignment.Right,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), 13, true)
	-- Line 2: one slot per monster group (icon, count, name), or "not known yet".
	local slots = #p.groups + (if p.known then 0 else 1)
	local x = 0
	local function slotFrame(): Frame
		local f = Ui.make("Frame", {
			Position = UDim2.new(x / slots, 6, 0, 4 + l1 + 4),
			Size = UDim2.new(1 / slots, -8, 0, l2),
			BackgroundTransparency = 1,
		}, row)
		x += 1
		return f
	end
	for _, g in p.groups do
		local def = Config.monsterById[g.id]
		local f = slotFrame()
		Ui.monsterIcon(f, def or { id = g.id, element = g.element }, 22)
		local countSize = Ui.textSize(13, true)
		local countW = math.ceil((#tostring(g.count) + 1) * countSize * 0.62) + 4
		Ui.fitText(Ui.label(f, "×" .. tostring(g.count), {
			Position = UDim2.fromOffset(25, 0),
			Size = UDim2.new(0, countW, 1, 0),
			Font = Ui.FONT_BOLD,
			TextSize = 13,
			TextWrapped = false,
		}), 13, true)
		Ui.fitText(Ui.label(f, (def and def.name) or g.id, {
			Position = UDim2.fromOffset(25 + countW, 0),
			Size = UDim2.new(1, -(25 + countW), 1, 0),
			TextSize = 12,
			TextColor3 = Ui.Theme.textDim,
			TextWrapped = false,
			TextTruncate = Enum.TextTruncate.AtEnd,
		}), 12, true)
	end
	if not p.known then
		local f = slotFrame()
		local text = if p.isBoss then Ui.t("UPCOMING_ESCORT", nil, "+ escort") else Ui.t("UPCOMING_UNKNOWN", nil, "Monsters not known yet")
		Ui.fitText(Ui.label(f, text, {
			Size = UDim2.fromScale(1, 1),
			TextSize = 12,
			TextColor3 = Ui.Theme.textDim,
			TextWrapped = false,
			TextTruncate = Enum.TextTruncate.AtEnd,
		}), 12, true)
	end
end

local function refreshUpcoming()
	local S = ctx.State
	local count = if Ui.layout.compact then UPCOMING_ROWS_COMPACT else UPCOMING_ROWS
	local first = (S.wave or 0) + 2
	local seed = S.matchSeed
	local key = table.concat({ tostring(seed), tostring(first), tostring(count) }, "|")
	if key == upKey then
		return
	end
	upKey = key
	for _, ch in upHolder:GetChildren() do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end
	for n in previews do
		if n < first then
			previews[n] = nil -- past waves are never shown again
		end
	end
	for i = 0, count - 1 do
		upcomingRow(previewOf(first + i, seed), i + 1)
	end
	upLabel.Text = Ui.t("UPCOMING_WAVES", { from = first, to = first + count - 1 }, "Then: waves {from}-{to}")
end

local function refresh()
	local S = ctx.State
	refreshUpcoming()
	local groups = S.nextWave or {}
	local boss = false
	local total = 0
	local keyParts = { tostring(S.wave) }
	for _, g in groups do
		boss = boss or g.isBoss == true
		total += g.count or 0
		table.insert(keyParts, tostring(g.id) .. ":" .. tostring(g.count) .. ":" .. tostring(g.hp))
	end
	local titleText = Ui.t("WAVE") .. " " .. tostring((S.wave or 0) + 1) .. (if boss then "  ·  " .. Ui.t("BOSS_WAVE") else "")
	if total > 0 then
		titleText ..= "  ·  " .. Ui.t("NW_MONSTERS", { n = total }, "{n} monsters")
	end
	if title.Text ~= titleText then
		title.Text = titleText
	end
	title.TextColor3 = if boss then Ui.Theme.bad else Ui.Theme.text
	local key = table.concat(keyParts, "|")
	if key == lastKey then
		return
	end
	lastKey = key
	for _, ch in nextHolder:GetChildren() do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end
	local nameH = Ui.textSize(Ui.Type.label) + 6
	local lineH = Ui.textSize(Ui.Type.small, true) + 5
	local rowH = math.max(76, 4 + nameH + 2 * lineH + 6)
	for i, g in groups do
		local def = Config.monsterById[g.id]
		local row = Ui.make("Frame", {
			Size = UDim2.new(1, 0, 0, rowH),
			BackgroundColor3 = if g.isBoss then Ui.Theme.bossBg else Ui.Theme.panelAlt,
			LayoutOrder = i,
		}, nextHolder)
		Ui.corner(row, Ui.Radius.md)
		-- Stripe in the monster's element colour.
		local stripe = Ui.make("Frame", {
			Size = UDim2.new(0, 4, 1, -12),
			Position = UDim2.fromOffset(2, 6),
			BackgroundColor3 = Ui.elementColor(g.element or "Neutral"),
			BorderSizePixel = 0,
		}, row)
		Ui.corner(stripe, 2)
		-- Same silhouette / colour / symbol vocabulary as the 3D monster (Looks).
		local swatch = Ui.monsterIcon(row, def or { id = g.id, element = g.element }, 44)
		swatch.Position = UDim2.fromOffset(6, 10)
		local name = (g.name or g.id) .. "  ×" .. tostring(g.count)
		if g.isBoss then
			name ..= "  ·  " .. Ui.t("BOSS", nil, "BOSS")
		end
		Ui.fitText(Ui.label(row, name, {
			Position = UDim2.fromOffset(56, 4),
			Size = UDim2.new(1, -64, 0, nameH),
			Font = Ui.FONT_BOLD,
			TextSize = Ui.Type.label,
			TextWrapped = false,
			TextTruncate = Enum.TextTruncate.AtEnd,
		}))
		Ui.fitText(Ui.label(row, Ui.t("WAVE_LINE", {
			hp = Ui.formatNumber(g.hp or 0),
			spd = string.format("%.1f", g.speed or 0),
			armor = g.armor or 0,
		}, "HP {hp} · Speed {spd} · Armor {armor}"), {
			Position = UDim2.fromOffset(56, 4 + nameH),
			Size = UDim2.new(1, -64, 0, lineH),
			TextSize = Ui.Type.small,
			TextWrapped = false,
			TextTruncate = Enum.TextTruncate.AtEnd,
		}), Ui.Type.small, true)
		local rel = {}
		table.insert(rel, Ui.elementName(g.element or "Neutral"))
		if g.weakTo then
			table.insert(rel, Ui.t("WEAK_TO", { el = Ui.elementTag(g.weakTo) }, "Weak to {el}"))
		end
		if g.resists then
			table.insert(rel, Ui.t("RESISTS", { el = elName(g.resists) }, "Resists {el}"))
		end
		Ui.fitText(Ui.label(row, table.concat(rel, " · "), {
			Position = UDim2.fromOffset(56, 4 + nameH + lineH),
			Size = UDim2.new(1, -64, 0, lineH),
			TextSize = Ui.Type.small,
			TextColor3 = Ui.Theme.textDim,
			TextWrapped = false,
			TextTruncate = Enum.TextTruncate.AtEnd,
		}), Ui.Type.small, true)
	end
end

local function setUpcomingOpen(open: boolean)
	upOpen = open
	upHolder.Visible = open
	setChevron(open)
end

-- Vertical stack inside the scrolling list that grows with its rows.
local function stack(order: number, gap: number): Frame
	local f = Ui.make("Frame", {
		Size = UDim2.new(1, -8, 0, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundTransparency = 1,
		LayoutOrder = order,
	}, list)
	Ui.list(f, false, gap)
	return f
end

function NextWavePanel.start(c)
	ctx = c
	panel = Ui.panel(nil, { Name = "NextWave" })
	Ui.padding(panel, 10)
	local header = Ui.fitText(Ui.label(panel, Ui.t("NEXT_WAVE", nil, "Next wave"), {
		Size = UDim2.new(1, 0, 0, 18),
		TextSize = Ui.Type.small,
		TextColor3 = Ui.Theme.textDim,
	}), Ui.Type.small, true)
	title = Ui.fitText(Ui.label(panel, "", {
		Position = UDim2.fromOffset(0, 18),
		Size = UDim2.new(1, 0, 0, 26),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.title - 2,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	-- One scrolling list: next wave (expanded), the upcoming-waves toggle, the compact rows.
	list = Ui.make("ScrollingFrame", {
		Position = UDim2.fromOffset(0, 50),
		Size = UDim2.new(1, 0, 1, -50),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
	}, panel)
	Ui.list(list, false, 6)
	nextHolder = stack(1, 6)
	upToggle = Ui.button(list, "", {
		Size = UDim2.new(1, -8, 0, 32),
		Variant = "secondary",
		LayoutOrder = 2,
	}, function()
		setUpcomingOpen(not upOpen)
	end)
	local chevron
	chevron, setChevron = Ui.chevron(upToggle, Ui.Theme.text)
	chevron.AnchorPoint = Vector2.new(0, 0.5)
	chevron.Position = UDim2.new(0, 10, 0.5, 0)
	upLabel = Ui.fitText(Ui.label(upToggle, "", {
		Position = UDim2.fromOffset(34, 0),
		Size = UDim2.new(1, -42, 1, 0),
		Font = Ui.FONT_BOLD,
		TextSize = 14,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	upHolder = stack(3, 4)
	setUpcomingOpen(upOpen)
	ctx.Hud.dock("wave", panel)

	-- Touch: the toggle is a full Ui.TAP target (>= 44 real px); phones also show fewer rows.
	Ui.onLayout(function(L)
		upToggle.Size = UDim2.new(1, -8, 0, if L.tap then Ui.TAP else math.max(32, Ui.textSize(14) + 12))
		-- Header lines and list start follow the text minimum; rows are rebuilt at the new sizes.
		local headH = Ui.textSize(Ui.Type.small, true) + 4
		local titleH = Ui.textSize(Ui.Type.title - 2) + 6
		header.Size = UDim2.new(1, 0, 0, headH)
		title.Position = UDim2.fromOffset(0, headH)
		title.Size = UDim2.new(1, 0, 0, titleH)
		list.Position = UDim2.fromOffset(0, headH + titleH + 4)
		list.Size = UDim2.new(1, 0, 1, -(headH + titleH + 4))
		lastKey = ""
		upKey = ""
		if ctx.State.inMatch() then
			refresh()
		end
	end)
	ctx.State.on("state", refresh)
	ctx.State.on("init", function()
		lastKey = ""
		upKey = ""
		refresh()
	end)
end

return NextWavePanel
