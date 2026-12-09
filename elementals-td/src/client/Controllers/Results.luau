-- End-of-match screen (MatchResults) and the mid-match "eliminated" card (Spectate / lobby).
-- Choices go to the server with MatchPostChoice ("rematch" | "newMatch" | "lobby" | "spectate").
--   * The card shows whether the match was RANKED or UNRANKED (owner decision O-4).
--   * "New match" returns to the lobby and auto-joins a waiting box (server side); the lobby
--     highlights a free box if that was not possible (State.wantNewMatch).
--   * "Rematch" keeps the card open with a waiting note until the server starts the rematch.
local Ui = require(script.Parent.Ui)

local Results = {}

local ctx: any
local gui: ScreenGui
local root: Frame
local card: Frame
local elimCard: Frame
local elimTitle: TextLabel
local title: TextLabel
local summary: TextLabel
local table_: ScrollingFrame
local chart: Frame
local chartCaption: TextLabel
local rankedBadge: TextLabel
local rematchButton: TextButton
local waitingNote: TextLabel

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

local function statRow(p: any, order: number, me: boolean)
	local row = Ui.make("Frame", {
		Size = UDim2.new(1, -8, 0, 52),
		BackgroundColor3 = if me then Color3.fromRGB(226, 238, 255) else Ui.Theme.panelAlt,
		LayoutOrder = order,
	}, table_)
	Ui.corner(row, 8)
	Ui.label(row, "#" .. tostring(p.placement or "-"), {
		Position = UDim2.fromOffset(10, 0),
		Size = UDim2.new(0, 44, 1, 0),
		Font = Ui.FONT_BOLD,
		TextSize = 20,
	})
	Ui.label(row, p.name or p.id, { Position = UDim2.fromOffset(56, 4), Size = UDim2.new(1, -64, 0, 22), Font = Ui.FONT_BOLD, TextSize = 16 })
	local st = p.stats or {}
	Ui.label(row, Ui.t("RESULT_LINE", {
		waves = p.wavesSurvived or 0,
		lives = p.livesLeft or 0,
		kills = st.kills or 0,
		sent = st.monstersSent or 0,
		built = st.towersBuilt or 0,
		upg = st.upgrades or 0,
	}, "Waves {waves} · Lives {lives} · Kills {kills} · Sent {sent} · Built {built} · Upgrades {upg}"), {
		Position = UDim2.fromOffset(56, 26),
		Size = UDim2.new(1, -64, 0, 20),
		TextSize = 13,
		TextColor3 = Ui.Theme.textDim,
	})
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
	for i, p in r.players or {} do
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
		title.Text = Ui.t("ELIMINATED", { p = mine and mine.placement or "-" })
		title.TextColor3 = Ui.Theme.text
		ctx.Audio.play("defeat")
	end
	summary.Text = Ui.t("RESULT_SUMMARY", {
		time = Ui.formatTime(r.duration or 0),
		waves = r.waves or 0,
	}, "Duration {time} · Waves {waves}")
	setRanked(r.ranked == true)
	waitingNote.Visible = false
	Ui.setEnabled(rematchButton, true)
	drawChart(mine and mine.history)
end

function Results.start(c)
	ctx = c
	gui, root = Ui.screen("ETD_Results", 10)
	gui.Enabled = false
	local shade = Ui.make("Frame", {
		Size = UDim2.fromScale(1, 1),
		BackgroundColor3 = Color3.fromRGB(220, 230, 245),
		BackgroundTransparency = 0.35,
		Active = true, -- blocks clicks to the world behind the dialog
	}, root)

	card = Ui.panel(shade, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(760, 580),
		Visible = false,
	})
	Ui.padding(card, 16)
	title = Ui.label(card, "", { Size = UDim2.new(1, 0, 0, 40), Font = Ui.FONT_BOLD, TextSize = 34, TextXAlignment = Enum.TextXAlignment.Center })
	summary = Ui.label(card, "", { Position = UDim2.fromOffset(0, 42), Size = UDim2.new(1, 0, 0, 22), TextSize = 16, TextColor3 = Ui.Theme.textDim, TextXAlignment = Enum.TextXAlignment.Center })
	rankedBadge = Ui.label(card, "", {
		Position = UDim2.fromOffset(0, 4),
		Size = UDim2.fromOffset(130, 30),
		Font = Ui.FONT_BOLD,
		TextSize = 15,
		TextColor3 = Color3.new(1, 1, 1),
		BackgroundTransparency = 0,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	Ui.corner(rankedBadge, 8)
	waitingNote = Ui.label(card, "", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.new(0, 0, 1, -(Ui.TAP + 4)),
		Size = UDim2.new(1, 0, 0, 20),
		TextSize = 14,
		TextColor3 = Ui.Theme.accent,
		TextXAlignment = Enum.TextXAlignment.Center,
		Visible = false,
		ZIndex = 2,
	})
	table_ = Ui.make("ScrollingFrame", {
		Position = UDim2.fromOffset(0, 72),
		Size = UDim2.new(1, 0, 1, -(72 + 130 + Ui.TAP + 12)),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
	}, card)
	Ui.list(table_, false, 4)
	chartCaption = Ui.label(card, "", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.new(0, 0, 1, -(Ui.TAP + 12 + 104)),
		Size = UDim2.new(1, 0, 0, 20),
		TextSize = 13,
		TextColor3 = Ui.Theme.textDim,
	})
	chart = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.new(0, 0, 1, -(Ui.TAP + 12)),
		Size = UDim2.new(1, 0, 0, 100),
		BackgroundColor3 = Ui.Theme.panelAlt,
		BorderSizePixel = 0,
	}, card)
	Ui.corner(chart, 8)
	local buttons = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(1, 0, 0, Ui.TAP),
		BackgroundTransparency = 1,
	}, card)
	Ui.list(buttons, true, 8, Enum.HorizontalAlignment.Center)
	rematchButton = Ui.button(buttons, Ui.t("REMATCH"), { Size = UDim2.new(0.32, -6, 0, Ui.TAP), BackgroundColor3 = Ui.Theme.good, LayoutOrder = 1 }, function()
		if rematchButton.Active then
			choose("rematch")
		end
	end)
	Ui.button(buttons, Ui.t("NEW_MATCH"), { Size = UDim2.new(0.32, -6, 0, Ui.TAP), LayoutOrder = 2 }, function()
		choose("newMatch")
	end)
	Ui.button(buttons, Ui.t("BACK_TO_LOBBY"), {
		Size = UDim2.new(0.32, -6, 0, Ui.TAP),
		BackgroundColor3 = Ui.Theme.panelAlt,
		TextColor3 = Ui.Theme.text,
		LayoutOrder = 3,
	}, function()
		choose("lobby")
	end)

	elimCard = Ui.panel(shade, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(440, 180),
		Visible = false,
	})
	Ui.padding(elimCard, 16)
	elimTitle = Ui.label(elimCard, "", { Size = UDim2.new(1, 0, 0, 40), Font = Ui.FONT_BOLD, TextSize = 26, TextXAlignment = Enum.TextXAlignment.Center })
	local eb = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(1, 0, 0, Ui.TAP),
		BackgroundTransparency = 1,
	}, elimCard)
	Ui.list(eb, true, 8, Enum.HorizontalAlignment.Center)
	Ui.button(eb, Ui.t("SPECTATE"), { Size = UDim2.new(0.5, -4, 0, Ui.TAP), LayoutOrder = 1 }, function()
		choose("spectate")
	end)
	Ui.button(eb, Ui.t("BACK_TO_LOBBY"), {
		Size = UDim2.new(0.5, -4, 0, Ui.TAP),
		BackgroundColor3 = Ui.Theme.panelAlt,
		TextColor3 = Ui.Theme.text,
		LayoutOrder = 2,
	}, function()
		choose("lobby")
	end)

	Ui.onLayout(function(L)
		card.Size = UDim2.fromOffset(math.min(760, L.width - 16), math.min(580, L.height - 16))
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
