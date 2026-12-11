-- End-of-match screen (MatchResults) and the mid-match "eliminated" card (Spectate / lobby).
-- Choices go to the server with MatchPostChoice ("rematch" | "newMatch" | "lobby" | "spectate").
--   * The card shows whether the match was RANKED or UNRANKED (owner decision O-4).
--   * "New match" returns to the lobby and auto-joins a waiting box (server side); the lobby
--     highlights a free box if that was not possible (State.wantNewMatch).
--   * "Rematch" keeps the card open with a waiting note until the server starts the rematch.
--
-- Alpha style pass (Track 4): the headline is the placement ("Victory!" or "Place 3 of 6"), a row
-- of stat tiles shows your key numbers (waves, kills, sent, towers, upgrades, gold earned), the
-- table rows carry gold / silver / bronze placement medals (Frame-built) and your row is
-- highlighted; the income chart is hidden on short (phone) screens so the table stays readable.
-- Responsive pass: modal layer (Ui.Layer.results). Narrow cards (portrait phones) put the
-- RANKED badge above the headline and the six stat tiles in two rows of three; names, lines and
-- tile captions keep the readable text minimum (Ui.fitText) and truncate with "..."
local Ui = require(script.Parent.Ui)

local Results = {}

local TILE_H = 58
local CHART_H = 100

local ctx: any
local gui: ScreenGui
local root: Frame
local card: Frame
local elimCard: Frame
local elimTitle: TextLabel
local title: TextLabel
local summary: TextLabel
local tiles: Frame
local tileValues: { [string]: TextLabel } = {}
local table_: ScrollingFrame
local chart: Frame
local chartCaption: TextLabel
local rankedBadge: TextLabel
local rematchButton: TextButton
local waitingNote: TextLabel
local showChart = true
local tileGrid: UIGridLayout
local tilesH = TILE_H

local TILE_KEYS = {
	{ key = "waves", label = "RES_WAVES", fallback = "Waves" },
	{ key = "kills", label = "RES_KILLS", fallback = "Kills" },
	{ key = "sent", label = "RES_SENT", fallback = "Sent" },
	{ key = "built", label = "RES_BUILT", fallback = "Towers" },
	{ key = "upg", label = "RES_UPGRADES", fallback = "Upgrades" },
	{ key = "gold", label = "RES_GOLD", fallback = "Gold earned" },
}

local function choose(choice: string)
	ctx.Net.send(ctx.Net.Remotes.C2S.MatchPostChoice, choice)
	ctx.Audio.play("ui_click")
	if choice == "rematch" and card.Visible then
		-- Stay on the card: the rematch starts when everyone chose it or the post-match timer ends.
		waitingNote.Text = Ui.t("REMATCH_WAITING")
		waitingNote.Visible = true
		Ui.setEnabled(rematchButton, false)
		return
	end
	card.Visible = false
	elimCard.Visible = false
	gui.Enabled = false
	if choice == "lobby" or choice == "newMatch" then
		ctx.State.wantNewMatch = choice == "newMatch"
		ctx.State.leaveMatch()
	end
end

local function setRanked(ranked: boolean)
	rankedBadge.Text = Ui.t(if ranked then "RANKED" else "UNRANKED")
	rankedBadge.BackgroundColor3 = if ranked then Ui.Theme.good else Ui.Theme.neutral
	rankedBadge.TextColor3 = Ui.onColor(rankedBadge.BackgroundColor3)
end

local function drawChart(history: { any }?)
	for _, ch in chart:GetChildren() do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end
	if type(history) ~= "table" or #history == 0 then
		chartCaption.Text = ""
		return
	end
	-- At most 40 bars; longer matches are sampled evenly.
	local n = #history
	local bars = math.min(n, 40)
	local maxIncome = 1
	for _, h in history do
		maxIncome = math.max(maxIncome, h.income or 0)
	end
	for i = 1, bars do
		local h = history[math.max(1, math.floor(i * n / bars + 0.5))]
		local frac = (h.income or 0) / maxIncome
		local bar = Ui.make("Frame", {
			AnchorPoint = Vector2.new(0, 1),
			Position = UDim2.new((i - 1) / bars, 1, 1, 0),
			Size = UDim2.new(1 / bars, -2, math.max(0.02, frac), 0),
			BackgroundColor3 = Ui.Theme.good,
			BorderSizePixel = 0,
		}, chart)
		Ui.corner(bar, 3)
	end
	chartCaption.Text = Ui.t("INCOME_HISTORY", { max = Ui.formatNumber(maxIncome) }, "Income per wave (max +{max})")
end

-- Round placement medal from Frames: gold / silver / bronze for 1-3, neutral otherwise.
local function medal(parent: Instance, placement: any)
	local color = if placement == 1 then Ui.Theme.gold
		elseif placement == 2 then Ui.Theme.silver
		elseif placement == 3 then Ui.Theme.bronze
		else Ui.Theme.stroke
	local m = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 0.5),
		Position = UDim2.new(0, 8, 0.5, 0),
		Size = UDim2.fromOffset(36, 36),
		BackgroundColor3 = color,
		BorderSizePixel = 0,
	}, parent)
	Ui.round(m)
	Ui.fitText(Ui.label(m, tostring(placement or "-"), {
		Size = UDim2.fromScale(1, 1),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.label,
		TextColor3 = Ui.onColor(color),
		TextXAlignment = Enum.TextXAlignment.Center,
		TextWrapped = false,
	}))
end

local function statRow(p: any, order: number, me: boolean)
	local row = Ui.make("Frame", {
		Size = UDim2.new(1, -8, 0, 52),
		BackgroundColor3 = if me then Ui.Theme.selectedBg else Ui.Theme.panelAlt,
		LayoutOrder = order,
	}, table_)
	Ui.corner(row, Ui.Radius.sm + 2)
	if me then
		Ui.stroke(row, Ui.Theme.accent, 2)
	end
	medal(row, p.placement)
	local name = p.name or p.id
	if p.isBot then
		name ..= "  (" .. Ui.t("BOT", nil, "Bot") .. ")"
	end
	Ui.fitText(Ui.label(row, name, {
		Position = UDim2.fromOffset(54, 5),
		Size = UDim2.new(1, -62, 0, 22),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.label,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	local st = p.stats or {}
	Ui.fitText(Ui.label(row, Ui.t("RESULT_LINE", {
		waves = p.wavesSurvived or 0,
		lives = p.livesLeft or 0,
		kills = st.kills or 0,
		sent = st.monstersSent or 0,
		built = st.towersBuilt or 0,
		upg = st.upgrades or 0,
	}, "Waves {waves} · Lives {lives} · Kills {kills} · Sent {sent} · Built {built} · Upgrades {upg}"), {
		Position = UDim2.fromOffset(54, 27),
		Size = UDim2.new(1, -62, 0, 20),
		TextSize = Ui.Type.small,
		TextColor3 = Ui.Theme.textDim,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.small, true)
end

local function setTiles(p: any?)
	local st = (p and p.stats) or {}
	local values = {
		waves = p and p.wavesSurvived or 0,
		kills = st.kills or 0,
		sent = st.monstersSent or 0,
		built = st.towersBuilt or 0,
		upg = st.upgrades or 0,
		gold = st.goldEarned or 0,
	}
	for key, l in tileValues do
		l.Text = Ui.formatNumber(values[key] or 0)
	end
end

local function layoutCard(L: any)
	local w = math.min(760, L.width - 16)
	local h = math.min(580, L.height - 16)
	card.Size = UDim2.fromOffset(w, h)
	-- Narrow (portrait phone): badge row above the headline, tiles in two rows of three.
	local narrow = w < 560
	local hy = if narrow then 34 else 0
	title.Position = UDim2.fromOffset(0, hy)
	summary.Position = UDim2.fromOffset(0, hy + 42)
	tilesH = if narrow then 2 * TILE_H + 6 else TILE_H
	tileGrid.CellSize = if narrow then UDim2.new(1 / 3, -6, 0, TILE_H) else UDim2.new(1 / #TILE_KEYS, -6, 1, 0)
	tileGrid.CellPadding = UDim2.fromOffset(6, 6)
	tiles.Position = UDim2.fromOffset(0, hy + 70)
	tiles.Size = UDim2.new(1, 0, 0, tilesH)
	-- Short screens (phones): no chart, the table gets the room.
	showChart = h >= 470 + hy + (tilesH - TILE_H)
	chart.Visible = showChart
	chartCaption.Visible = showChart
	local bottom = Ui.TAP + 12 + (if showChart then CHART_H + 24 else 0)
	local top = hy + 70 + tilesH + 8
	table_.Position = UDim2.fromOffset(0, top)
	table_.Size = UDim2.new(1, 0, 1, -(top + bottom))
end

local function showResults(r: any)
	if type(r) ~= "table" then
		return
	end
	local S = ctx.State
	gui.Enabled = true
	elimCard.Visible = false
	card.Visible = true
	local mine = nil
	for _, ch in table_:GetChildren() do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end
	local players = r.players or {}
	for i, p in players do
		local me = p.id == S.you
		if me then
			mine = p
		end
		statRow(p, i, me)
	end
	if mine and mine.placement == 1 then
		title.Text = Ui.t("YOU_WIN")
		title.TextColor3 = Ui.Theme.good
		ctx.Audio.play("victory")
	else
		local place = mine and mine.placement or "-"
		title.Text = Ui.t("RESULT_PLACE", { p = place, n = #players }, "Place {p} of {n}")
		title.TextColor3 = Ui.Theme.text
		ctx.Audio.play("defeat")
	end
	summary.Text = Ui.t("RESULT_SUMMARY", {
		time = Ui.formatTime(r.duration or 0),
		waves = r.waves or 0,
	}, "Duration {time} · Waves {waves}")
	setRanked(r.ranked == true)
	setTiles(mine)
	waitingNote.Visible = false
	Ui.setEnabled(rematchButton, true)
	drawChart(mine and mine.history)
end

function Results.start(c)
	ctx = c
	gui, root = Ui.screen("ETD_Results", Ui.Layer.results)
	gui.Enabled = false
	local shade = Ui.make("Frame", {
		Size = UDim2.fromScale(1, 1),
		BackgroundColor3 = Ui.Theme.shade,
		BackgroundTransparency = 0.35,
		Active = true, -- blocks clicks to the world behind the dialog
	}, root)

	card = Ui.panel(shade, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(760, 580),
		Visible = false,
	})
	Ui.padding(card, Ui.Space.xl)
	title = Ui.label(card, "", {
		Size = UDim2.new(1, 0, 0, 40),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.display,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	summary = Ui.fitText(Ui.label(card, "", {
		Position = UDim2.fromOffset(0, 42),
		Size = UDim2.new(1, 0, 0, 24),
		TextSize = Ui.Type.label,
		TextColor3 = Ui.Theme.textDim,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	rankedBadge = Ui.pill(card, "", Ui.Theme.neutral, {
		Position = UDim2.fromOffset(0, 4),
		Size = UDim2.fromOffset(130, 30),
		TextSize = Ui.Type.body + 1,
		ZIndex = 2,
	})

	-- Stat tiles (your match).
	tiles = Ui.make("Frame", {
		Position = UDim2.fromOffset(0, 70),
		Size = UDim2.new(1, 0, 0, TILE_H),
		BackgroundTransparency = 1,
	}, card)
	tileGrid = Ui.make("UIGridLayout", {
		CellSize = UDim2.new(1 / #TILE_KEYS, -6, 1, 0),
		CellPadding = UDim2.fromOffset(6, 0),
		SortOrder = Enum.SortOrder.LayoutOrder,
	}, tiles)
	for i, t in TILE_KEYS do
		local tile = Ui.make("Frame", { BackgroundColor3 = Ui.Theme.panelAlt, BorderSizePixel = 0, LayoutOrder = i }, tiles)
		Ui.corner(tile, Ui.Radius.sm + 2)
		tileValues[t.key] = Ui.label(tile, "0", {
			Position = UDim2.fromOffset(0, 6),
			Size = UDim2.new(1, 0, 0, 26),
			Font = Ui.FONT_BOLD,
			TextSize = 22,
			TextXAlignment = Enum.TextXAlignment.Center,
			TextWrapped = false,
		})
		Ui.fitText(Ui.label(tile, Ui.t(t.label, nil, t.fallback), {
			Position = UDim2.fromOffset(2, 34),
			Size = UDim2.new(1, -4, 0, 18),
			TextSize = Ui.Type.caption,
			TextColor3 = Ui.Theme.textDim,
			TextXAlignment = Enum.TextXAlignment.Center,
			TextWrapped = false,
			TextTruncate = Enum.TextTruncate.AtEnd,
		}), Ui.Type.caption, true)
	end

	waitingNote = Ui.fitText(Ui.label(card, "", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.new(0, 0, 1, -(Ui.TAP + 4)),
		Size = UDim2.new(1, 0, 0, 22),
		TextSize = Ui.Type.body,
		TextColor3 = Ui.Theme.accent,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
		Visible = false,
		ZIndex = 2,
	}))
	table_ = Ui.scrollList(card, {
		Position = UDim2.fromOffset(0, 70 + TILE_H + 8),
		Size = UDim2.new(1, 0, 1, -(70 + TILE_H + 8 + CHART_H + 24 + Ui.TAP + 12)),
	}, Ui.Space.xs)
	chartCaption = Ui.fitText(Ui.label(card, "", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.new(0, 0, 1, -(Ui.TAP + 12 + CHART_H + 4)),
		Size = UDim2.new(1, 0, 0, 20),
		TextSize = Ui.Type.small,
		TextColor3 = Ui.Theme.textDim,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.small, true)
	chart = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.new(0, 0, 1, -(Ui.TAP + 12)),
		Size = UDim2.new(1, 0, 0, CHART_H),
		BackgroundColor3 = Ui.Theme.panelAlt,
		BorderSizePixel = 0,
	}, card)
	Ui.corner(chart, Ui.Radius.sm + 2)
	local buttons = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(1, 0, 0, Ui.TAP),
		BackgroundTransparency = 1,
	}, card)
	Ui.list(buttons, true, Ui.Space.md, Enum.HorizontalAlignment.Center)
	rematchButton = Ui.button(buttons, Ui.t("REMATCH"), { Size = UDim2.new(0.32, -6, 0, Ui.TAP), Variant = "success", LayoutOrder = 1 }, function()
		if rematchButton.Active then
			choose("rematch")
		end
	end)
	Ui.button(buttons, Ui.t("NEW_MATCH"), { Size = UDim2.new(0.32, -6, 0, Ui.TAP), Variant = "primary", LayoutOrder = 2 }, function()
		choose("newMatch")
	end)
	Ui.button(buttons, Ui.t("BACK_TO_LOBBY"), {
		Size = UDim2.new(0.32, -6, 0, Ui.TAP),
		Variant = "secondary",
		LayoutOrder = 3,
	}, function()
		choose("lobby")
	end)

	elimCard = Ui.panel(shade, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(440, 200),
		Visible = false,
	})
	Ui.padding(elimCard, Ui.Space.xl)
	elimTitle = Ui.fitText(Ui.label(elimCard, "", {
		Size = UDim2.new(1, 0, 0, 40),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.heading,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	-- Two wrapped lines at the readable minimum; longer translations end in "...".
	Ui.fitText(Ui.label(elimCard, Ui.t("ELIM_HINT", nil, "Watch the others play or go back to the lobby."), {
		Position = UDim2.fromOffset(0, 44),
		Size = UDim2.new(1, 0, 0, 46),
		TextSize = Ui.Type.body,
		TextColor3 = Ui.Theme.textDim,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	local eb = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(1, 0, 0, Ui.TAP),
		BackgroundTransparency = 1,
	}, elimCard)
	Ui.list(eb, true, Ui.Space.md, Enum.HorizontalAlignment.Center)
	Ui.button(eb, Ui.t("SPECTATE"), { Size = UDim2.new(0.5, -4, 0, Ui.TAP), Variant = "primary", LayoutOrder = 1 }, function()
		choose("spectate")
	end)
	Ui.button(eb, Ui.t("BACK_TO_LOBBY"), {
		Size = UDim2.new(0.5, -4, 0, Ui.TAP),
		Variant = "secondary",
		LayoutOrder = 2,
	}, function()
		choose("lobby")
	end)

	Ui.onLayout(function(L)
		layoutCard(L)
		elimCard.Size = UDim2.fromOffset(math.min(440, L.width - 16), 200)
	end)

	local S = ctx.State
	S.on("results", showResults)
	S.on("event", function(ev)
		if ev.t == "playerEliminated" and ev.player == S.you and S.results == nil then
			elimTitle.Text = Ui.t("ELIMINATED", { p = ev.placement or "-" })
			gui.Enabled = true
			card.Visible = false
			elimCard.Visible = true
			ctx.Audio.play("defeat")
		end
	end)
	S.on("init", function()
		gui.Enabled = false
		card.Visible = false
		elimCard.Visible = false
	end)
	S.on("mode", function(mode)
		if mode ~= "match" then
			gui.Enabled = false
		end
	end)
end

return Results
