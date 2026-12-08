-- Lobby screen: match boxes (from LobbyState), join/leave, host Start, Solo panel (survival or
-- 1-9 AI with difficulty) and the short first-time tutorial (Decision 58, TUTORIAL_1..4).
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Ui = require(script.Parent.Ui)

local LobbyUI = {}

local DIFFICULTIES = { "Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary" }
local TUTORIAL_PAGES = 4

local ctx: any
local gui: ScreenGui
local root: Frame
local boxList: ScrollingFrame
local soloPanel: Frame
local aiLabel: TextLabel
local diffButtons: { [string]: TextButton } = {}
local tutorial: Frame
local tutText: TextLabel
local tutNext: TextButton
local tutPage = 1
local aiCount = 0
local difficulty = "Normal"
local myId = tostring(Players.LocalPlayer.UserId)

-- ===== boxes =============================================================================

local function idOf(entry: any): string
	if type(entry) == "table" then
		return tostring(entry.id or entry.userId or "")
	end
	return tostring(entry)
end

local function nameOf(entry: any): string
	if type(entry) == "table" then
		return tostring(entry.name or entry.id or "?")
	end
	return tostring(entry)
end

local function myBox(boxes: { any }): any
	for _, box in boxes do
		for _, pl in box.players or {} do
			if idOf(pl) == myId then
				return box
			end
		end
	end
	return nil
end

-- Server LobbyState sends `status` ("waiting" | "starting"); `state` kept as a fallback.
local function boxStatus(box: any): any
	return box.status or box.state
end

local function isBusy(state: any): boolean
	return state == "starting" or state == "inProgress" or state == "running" or state == "playing"
end

local function stateText(state: any): string
	if isBusy(state) then
		return Ui.t("IN_PROGRESS")
	end
	return Ui.t("WAITING")
end

local function refreshBoxes()
	for _, ch in boxList:GetChildren() do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end
	local lobby = ctx.State.lobby
	local boxes = if type(lobby) == "table" and type(lobby.boxes) == "table" then lobby.boxes else {}
	local mine = myBox(boxes)
	for i, box in boxes do
		local players = box.players or {}
		local max = box.max or Config.Match.maxPlayers
		local inProgress = isBusy(boxStatus(box))
		local row = Ui.make("Frame", {
			Size = UDim2.new(1, -8, 0, 74),
			BackgroundColor3 = if box == mine then Color3.fromRGB(226, 238, 255) else Ui.Theme.panelAlt,
			LayoutOrder = i,
		}, boxList)
		Ui.corner(row, 10)
		Ui.label(row, Ui.t("BOX", { n = box.id or i }, "Box {n}") .. "   " .. #players .. "/" .. max .. "   ·   " .. stateText(boxStatus(box)), {
			Position = UDim2.fromOffset(12, 6),
			Size = UDim2.new(1, -170, 0, 24),
			Font = Ui.FONT_BOLD,
			TextSize = 17,
		})
		local names = {}
		for _, pl in players do
			local n = nameOf(pl)
			if box.host ~= nil and idOf(pl) == tostring(box.host) then
				n ..= " (" .. Ui.t("HOST") .. ")"
			end
			table.insert(names, n)
		end
		Ui.label(row, table.concat(names, ", "), {
			Position = UDim2.fromOffset(12, 32),
			Size = UDim2.new(1, -170, 0, 36),
			TextSize = 13,
			TextColor3 = Ui.Theme.textDim,
			TextTruncate = Enum.TextTruncate.AtEnd,
		})
		local btns = Ui.make("Frame", {
			AnchorPoint = Vector2.new(1, 0.5),
			Position = UDim2.new(1, -8, 0.5, 0),
			Size = UDim2.fromOffset(150, Ui.TAP),
			BackgroundTransparency = 1,
		}, row)
		if box == mine then
			local isHost = box.host ~= nil and tostring(box.host) == myId
			if isHost then
				local start = Ui.button(btns, Ui.t("START_MATCH"), {
					Size = UDim2.new(0.6, -4, 1, 0),
					BackgroundColor3 = Ui.Theme.good,
					TextSize = 15,
				}, function()
					ctx.Net.send(ctx.Net.Remotes.C2S.LobbyStart)
				end)
				Ui.setEnabled(start, #players >= Config.Match.minPlayersMultiplayer)
			end
			Ui.button(btns, Ui.t("LEAVE", nil, "Leave"), {
				AnchorPoint = Vector2.new(1, 0),
				Position = UDim2.fromScale(1, 0),
				Size = if isHost then UDim2.new(0.4, -4, 1, 0) else UDim2.fromScale(1, 1),
				BackgroundColor3 = Ui.Theme.panel,
				TextColor3 = Ui.Theme.text,
				TextSize = 15,
			}, function()
				ctx.Net.send(ctx.Net.Remotes.C2S.LobbyLeaveBox)
			end)
		elseif not mine then
			local join = Ui.button(btns, Ui.t("JOIN", nil, "Join"), { Size = UDim2.fromScale(1, 1), TextSize = 16 }, function()
				ctx.Net.send(ctx.Net.Remotes.C2S.LobbyJoinBox, box.id or i)
				ctx.Audio.play("ui_click")
			end)
			Ui.setEnabled(join, not inProgress and #players < max)
		end
	end
end

-- ===== solo ==============================================================================

local function refreshSolo()
	aiLabel.Text = if aiCount == 0
		then Ui.t("SOLO_SURVIVAL", nil, "Survival")
		else Ui.t("SOLO_AI", { n = aiCount }, "{n} AI opponents")
	for d, b in diffButtons do
		local on = d == difficulty
		b.BackgroundColor3 = if on then Ui.Theme.accent else Ui.Theme.panelAlt
		b.TextColor3 = if on then Color3.new(1, 1, 1) else Ui.Theme.text
		Ui.setEnabled(b, aiCount > 0)
	end
end

-- ===== tutorial ==========================================================================

local function showTutorialPage()
	tutText.Text = Ui.t("TUTORIAL_" .. tutPage)
	tutNext.Text = if tutPage >= TUTORIAL_PAGES then Ui.t("GOT_IT", nil, "Let's go!") else Ui.t("NEXT", nil, "Next")
end

function LobbyUI.openTutorial()
	tutPage = 1
	showTutorialPage()
	tutorial.Visible = true
end

-- ===== start =============================================================================

local function refreshVisible()
	local S = ctx.State
	gui.Enabled = S.mode == "lobby" and S.lobby ~= nil
end

function LobbyUI.start(c)
	ctx = c
	gui, root = Ui.screen("ETD_Lobby", 1)
	gui.Enabled = false

	local header = Ui.make("Frame", { BackgroundTransparency = 1, Position = UDim2.fromOffset(16, 10), Size = UDim2.new(1, -32, 0, 70) }, root)
	Ui.label(header, Ui.t("GAME_TITLE"), { Size = UDim2.new(1, -200, 0, 40), Font = Ui.FONT_BOLD, TextSize = 36, TextColor3 = Ui.Theme.accent })
	Ui.label(header, Ui.t("SLOGAN"), { Position = UDim2.fromOffset(0, 40), Size = UDim2.new(1, -200, 0, 24), Font = Ui.FONT_BOLD, TextSize = 17, TextColor3 = Ui.Theme.textDim })
	local hb = Ui.make("Frame", { BackgroundTransparency = 1, AnchorPoint = Vector2.new(1, 0), Position = UDim2.fromScale(1, 0), Size = UDim2.fromOffset(190, Ui.TAP) }, header)
	Ui.list(hb, true, 6, Enum.HorizontalAlignment.Right)
	Ui.button(hb, "?", { Size = UDim2.fromOffset(Ui.TAP, Ui.TAP), TextSize = 22, LayoutOrder = 1 }, LobbyUI.openTutorial)
	Ui.button(hb, "⚙", {
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP),
		TextSize = 22,
		LayoutOrder = 2,
		BackgroundColor3 = Ui.Theme.panelAlt,
		TextColor3 = Ui.Theme.text,
	}, function()
		ctx.Audio.toggleSettings()
	end)

	local boxesPanel = Ui.panel(root, { Position = UDim2.fromOffset(16, 90), Size = UDim2.new(0.6, -24, 1, -106) })
	Ui.padding(boxesPanel, 10)
	Ui.label(boxesPanel, Ui.t("MATCH_BOXES", nil, "Matches"), { Size = UDim2.new(1, 0, 0, 26), Font = Ui.FONT_BOLD, TextSize = 20 })
	boxList = Ui.make("ScrollingFrame", {
		Position = UDim2.fromOffset(0, 32),
		Size = UDim2.new(1, 0, 1, -32),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
	}, boxesPanel)
	Ui.list(boxList, false, 6)

	soloPanel = Ui.panel(root, {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -16, 0, 90),
		Size = UDim2.new(0.4, -8, 1, -106),
	})
	Ui.padding(soloPanel, 12)
	Ui.label(soloPanel, Ui.t("SOLO", nil, "Solo"), { Size = UDim2.new(1, 0, 0, 26), Font = Ui.FONT_BOLD, TextSize = 20 })
	local stepper = Ui.make("Frame", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 36), Size = UDim2.new(1, 0, 0, Ui.TAP) }, soloPanel)
	Ui.button(stepper, "−", { Size = UDim2.fromOffset(Ui.TAP, Ui.TAP), TextSize = 26 }, function()
		aiCount = math.max(0, aiCount - 1)
		refreshSolo()
	end)
	aiLabel = Ui.label(stepper, "", {
		Position = UDim2.fromOffset(Ui.TAP + 6, 0),
		Size = UDim2.new(1, -2 * (Ui.TAP + 6), 1, 0),
		Font = Ui.FONT_BOLD,
		TextSize = 17,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	Ui.button(stepper, "+", { AnchorPoint = Vector2.new(1, 0), Position = UDim2.fromScale(1, 0), Size = UDim2.fromOffset(Ui.TAP, Ui.TAP), TextSize = 26 }, function()
		aiCount = math.min(Config.Match.maxPlayers - 1, aiCount + 1)
		refreshSolo()
	end)
	Ui.label(soloPanel, Ui.t("DIFFICULTY", nil, "Difficulty"), { Position = UDim2.fromOffset(0, 40 + Ui.TAP), Size = UDim2.new(1, 0, 0, 20), TextSize = 14, TextColor3 = Ui.Theme.textDim })
	local grid = Ui.make("Frame", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 64 + Ui.TAP), Size = UDim2.new(1, 0, 0, Ui.TAP * 3 + 12) }, soloPanel)
	Ui.make("UIGridLayout", {
		CellSize = UDim2.new(0.5, -4, 0, Ui.TAP),
		CellPadding = UDim2.fromOffset(8, 6),
		SortOrder = Enum.SortOrder.LayoutOrder,
	}, grid)
	for i, d in DIFFICULTIES do
		diffButtons[d] = Ui.button(grid, Ui.t("DIFF_" .. string.upper(d), nil, d), { LayoutOrder = i, TextSize = 15 }, function()
			difficulty = d
			refreshSolo()
		end)
	end
	Ui.button(soloPanel, Ui.t("START_SOLO", nil, "Play solo"), {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(1, 0, 0, Ui.TAP + 8),
		BackgroundColor3 = Ui.Theme.good,
		TextSize = 20,
	}, function()
		ctx.Net.send(ctx.Net.Remotes.C2S.LobbyStartSolo, { ai = aiCount, difficulty = difficulty })
		ctx.Audio.play("ui_click")
	end)

	tutorial = Ui.panel(root, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(560, 260),
		ZIndex = 5,
		Visible = false,
	})
	Ui.padding(tutorial, 18)
	Ui.label(tutorial, Ui.t("HOW_TO_PLAY", nil, "How to play"), { Size = UDim2.new(1, 0, 0, 30), Font = Ui.FONT_BOLD, TextSize = 24, ZIndex = 5 })
	tutText = Ui.label(tutorial, "", { Position = UDim2.fromOffset(0, 40), Size = UDim2.new(1, 0, 1, -(40 + Ui.TAP + 8)), TextSize = 19, TextYAlignment = Enum.TextYAlignment.Top, ZIndex = 5 })
	tutNext = Ui.button(tutorial, "", {
		AnchorPoint = Vector2.new(1, 1),
		Position = UDim2.fromScale(1, 1),
		Size = UDim2.fromOffset(180, Ui.TAP),
		ZIndex = 5,
	}, function()
		if tutPage >= TUTORIAL_PAGES then
			tutorial.Visible = false
			-- Client-side only; the server may persist this flag via ProfileService.
			Players.LocalPlayer:SetAttribute("TutorialSeen", true)
		else
			tutPage += 1
			showTutorialPage()
		end
	end)

	Ui.onLayout(function(L)
		if L.compact then
			boxesPanel.Size = UDim2.new(0.56, -24, 1, -106)
			soloPanel.Size = UDim2.new(0.44, -8, 1, -106)
		else
			boxesPanel.Size = UDim2.new(0.6, -24, 1, -106)
			soloPanel.Size = UDim2.new(0.4, -8, 1, -106)
		end
		tutorial.Size = UDim2.fromOffset(math.min(560, L.width - 24), math.min(260, L.height - 24))
	end)

	refreshSolo()
	local S = ctx.State
	S.on("lobby", function()
		refreshBoxes()
		refreshVisible()
		if gui.Enabled and not tutorial.Visible and Players.LocalPlayer:GetAttribute("TutorialSeen") ~= true and tutPage == 1 then
			LobbyUI.openTutorial()
		end
	end)
	S.on("mode", refreshVisible)
end

return LobbyUI
