-- Lobby screen: match boxes (from LobbyState), join/leave, host Start, Solo panel (survival or
-- 1-9 AI with difficulty) and the short first-time tutorial (Decision 58, TUTORIAL_1..4).
--   * Owner decision O-4: every box shows RANKED / UNRANKED before the start (server field
--     `ranked`), and so does the host's Start button. The host gets a bot strip: "+ AI" adds a bot,
--     tapping a bot cycles its difficulty, "✕" removes it (LobbyConfigureBox with the full list).
--     All controls are >= Ui.TAP tall for phones.
--   * After "New match" (State.wantNewMatch) the server auto-joins a waiting box; if it could not,
--     the best free box is highlighted here.
--   * Playtest 1: the title sits on a panel backdrop (readable over the 3D lobby signboards), and
--     on wide screens the header starts right of the default chat window and the match list
--     starts below it (Ui.layout.chatRight / chatBottom), so chat no longer covers the list.
--   * Walkable lobby (playtest 1, "it felt like just clicking boxes"): three views, remembered for
--     the session (module state; the ScreenGui never resets):
--       compact (default) - slim side panel on the right with two accordion sections (Matches,
--                           Solo); the centre of the screen (arena, pads, signs) stays visible;
--       full              - the big two-panel menu (on demand, "⤢");
--       hidden            - only the toolbar, a hint "Walk onto a coloured pad..." or, when in a
--                           box, a small "You are in Box n" bar with Leave.
--     Toolbar (top right, always visible): Menu/Hide (key M; Tab is the Roblox player list),
--     ⤢/⤡, ?, ⚙ - every button >= Ui.TAP. Phones put the hint/status bar and toasts at the top
--     (thumbstick and jump button live at the bottom); PC at the bottom centre.
--   * Lobby toasts: server notices (BOX_JOINED/LEFT/SWITCHED, BOX_FULL, ...) are shown here; the
--     HUD ScreenGui that used to show them is disabled in the lobby, so they were invisible.
--   * The pad of your current box gets a local Highlight and a "YOUR BOX" billboard.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Ui = require(script.Parent.Ui)

local LobbyUI = {}

local DIFFICULTIES = { "Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary" }
local TUTORIAL_PAGES = 4

local MENU_KEY = Enum.KeyCode.M
local SIDE_W = 360 -- compact side panel width (design px)
local SOLO_H = 360 -- height the solo controls need; shorter areas scroll
local MENU_W = 150 -- Menu/Hide button width

local ctx: any
local gui: ScreenGui
local root: Frame
local boxList: ScrollingFrame
local soloPanel: Frame
local boxesPanel: Frame
local header: Frame
local toolbar: Frame
local menuBtn: TextButton
local sizeBtn: TextButton
local sidePanel: Frame
local matchesHead: TextButton
local soloHead: TextButton
local soloBody: ScrollingFrame
local soloContent: Frame
local statusBar: Frame
local statusLabel: TextLabel
local statusLeave: TextButton
local hintLabel: TextLabel
local toastList: Frame
local toastLayout: UIListLayout
local padHighlight: Highlight? = nil
local padTag: BillboardGui? = nil
local currentMine: any = nil

-- Session memory (module state survives match round trips; the ScreenGui has ResetOnSpawn off).
local view = "compact" -- "hidden" | "compact" | "full"
local lastOpenView = "compact"
local section: string? = "matches" -- compact accordion: "matches" | "solo" | nil (both closed)
local aiLabel: TextLabel
local diffButtons: { [string]: TextButton } = {}
local tutorial: Frame
local tutText: TextLabel
local tutNext: TextButton
local tutPage = 1
local aiCount = 0
local difficulty = "Normal"
local nextBotDifficulty = "Normal" -- difficulty a new box bot gets (last one the host picked)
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

local function botsOf(box: any): { string }
	local list = {}
	if type(box.bots) == "table" then
		for _, d in box.bots do
			if type(d) == "string" then
				table.insert(list, d)
			end
		end
	end
	return list
end

local function diffName(d: string): string
	return Ui.t("DIFF_" .. string.upper(d), nil, d)
end

local function nextDifficulty(d: string): string
	local i = table.find(DIFFICULTIES, d) or 0
	return DIFFICULTIES[i % #DIFFICULTIES + 1]
end

local function sendBots(list: { string })
	ctx.Net.send(ctx.Net.Remotes.C2S.LobbyConfigureBox, { ai = list })
	ctx.Audio.play("ui_click")
end

-- Same rule as the server's autoJoin: the waiting box with the most humans and a free human
-- seat, else the first empty waiting box.
local function suggestedBox(boxes: { any }): any
	local best, bestHumans, empty = nil, 0, nil
	for _, box in boxes do
		local humans = #(box.players or {})
		if not isBusy(boxStatus(box)) and humans < (box.max or Config.Match.maxPlayers) then
			if humans > bestHumans then
				best, bestHumans = box, humans
			elseif humans == 0 and not empty then
				empty = box
			end
		end
	end
	return best or empty
end

-- Small coloured tag: RANKED (green) / UNRANKED (neutral) / "ranked with 2+ players" hint.
local function rankedTag(parent: Instance, box: any, props: { [string]: any }): TextLabel?
	local humans = #(box.players or {})
	local bots = #botsOf(box)
	if humans == 0 and bots == 0 then
		return nil
	end
	local text, color
	if box.ranked == true then
		text, color = Ui.t("RANKED"), Ui.Theme.good
	elseif bots > 0 then
		text, color = Ui.t("UNRANKED_AI"), Ui.Theme.neutral
	else
		text, color = Ui.t("RANKED_NEEDS_PLAYERS"), Ui.Theme.stroke
	end
	local tag = Ui.label(parent, text, props)
	tag.BackgroundTransparency = 0
	tag.BackgroundColor3 = color
	tag.TextColor3 = if box.ranked == true then Color3.new(1, 1, 1) else Ui.Theme.text
	tag.TextXAlignment = Enum.TextXAlignment.Center
	tag.Font = Ui.FONT_BOLD
	Ui.corner(tag, 6)
	return tag
end

-- Host-only strip: "+ AI" and one chip per bot (tap = next difficulty, ✕ = remove).
local function botStrip(row: Frame, box: any, y: number)
	local bots = botsOf(box)
	local seatsTaken = #(box.players or {}) + #bots
	local max = box.max or Config.Match.maxPlayers
	local strip = Ui.make("ScrollingFrame", {
		Position = UDim2.fromOffset(8, y),
		Size = UDim2.new(1, -16, 0, Ui.TAP + 10),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 4,
		ScrollingDirection = Enum.ScrollingDirection.X,
		AutomaticCanvasSize = Enum.AutomaticSize.X,
		CanvasSize = UDim2.new(),
	}, row)
	Ui.list(strip, true, 6)
	local add = Ui.button(strip, "+ " .. Ui.t("ADD_AI"), {
		Size = UDim2.fromOffset(120, Ui.TAP),
		TextSize = 16,
		LayoutOrder = 0,
		BackgroundColor3 = Ui.Theme.accent,
	}, function()
		if seatsTaken >= max then
			return
		end
		local list = table.clone(bots)
		table.insert(list, nextBotDifficulty)
		sendBots(list)
	end)
	Ui.setEnabled(add, seatsTaken < max)
	for i, d in bots do
		local chip = Ui.make("Frame", {
			Size = UDim2.fromOffset(176, Ui.TAP),
			BackgroundColor3 = Ui.Theme.panel,
			LayoutOrder = i,
		}, strip)
		Ui.corner(chip, 10)
		Ui.stroke(chip, Ui.Theme.stroke, 1)
		Ui.button(chip, "🤖 " .. diffName(d), {
			Size = UDim2.new(1, -54, 1, 0),
			TextSize = 15,
			BackgroundColor3 = Ui.Theme.panelAlt,
			TextColor3 = Ui.Theme.text,
		}, function()
			local list = table.clone(bots)
			list[i] = nextDifficulty(d)
			nextBotDifficulty = list[i]
			sendBots(list)
		end)
		Ui.button(chip, "✕", {
			AnchorPoint = Vector2.new(1, 0),
			Position = UDim2.fromScale(1, 0),
			Size = UDim2.fromOffset(50, Ui.TAP),
			TextSize = 20,
			BackgroundColor3 = Ui.Theme.bad,
		}, function()
			local list = table.clone(bots)
			table.remove(list, i)
			sendBots(list)
		end)
	end
end

-- Start (host) + Leave buttons of the own box, laid out in `btns` (scale-based widths).
local function ownButtons(btns: Frame, box: any, isHost: boolean, canStart: boolean, inProgress: boolean)
	if isHost then
		local startText = Ui.t("START_MATCH") .. "\n" .. Ui.t(if box.ranked == true then "RANKED" else "UNRANKED")
		local start = Ui.button(btns, startText, {
			Size = UDim2.new(0.62, -4, 1, 0),
			BackgroundColor3 = Ui.Theme.good,
			TextSize = 14,
		}, function()
			ctx.Net.send(ctx.Net.Remotes.C2S.LobbyStart)
		end)
		Ui.setEnabled(start, canStart and not inProgress)
	end
	Ui.button(btns, Ui.t("LEAVE", nil, "Leave"), {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = if isHost then UDim2.new(0.38, -4, 1, 0) else UDim2.fromScale(1, 1),
		BackgroundColor3 = Ui.Theme.panel,
		TextColor3 = Ui.Theme.text,
		TextSize = 15,
	}, function()
		ctx.Net.send(ctx.Net.Remotes.C2S.LobbyLeaveBox)
	end)
end

local function joinButton(parent: Instance, box: any, i: number, suggested: boolean, enabled: boolean, props: { [string]: any })
	props.Text = Ui.t("JOIN", nil, "Join")
	props.BackgroundColor3 = if suggested then Ui.Theme.good else Ui.Theme.accent
	local join = Ui.button(parent, props.Text, props, function()
		ctx.Net.send(ctx.Net.Remotes.C2S.LobbyJoinBox, box.id or i)
		ctx.Audio.play("ui_click")
	end)
	Ui.setEnabled(join, enabled)
end

local refreshChrome: (() -> ())? = nil -- set in start: status bar, hint, headers, pad marker

local function refreshBoxes()
	for _, ch in boxList:GetChildren() do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end
	local lobby = ctx.State.lobby
	local boxes = if type(lobby) == "table" and type(lobby.boxes) == "table" then lobby.boxes else {}
	local mine = myBox(boxes)
	currentMine = mine
	if mine then
		ctx.State.wantNewMatch = false
	end
	local narrow = view == "compact"
	local suggested = if ctx.State.wantNewMatch and not mine then suggestedBox(boxes) else nil
	local suggestedRow: Frame? = nil
	for i, box in boxes do
		local players = box.players or {}
		local bots = botsOf(box)
		local max = box.max or Config.Match.maxPlayers
		local seats = #players + #bots
		local inProgress = isBusy(boxStatus(box))
		local isMine = box == mine
		local isHost = isMine and box.host ~= nil and tostring(box.host) == myId
		local showStrip = isHost and not inProgress
		local canStart = #players >= 1 and seats >= math.max(2, Config.Match.minPlayersMultiplayer)
		-- A box full only because of bots can still be joined: the last bot gives up its seat.
		local canJoin = not inProgress and #players < max
		local names = {}
		for _, pl in players do
			local n = nameOf(pl)
			if box.host ~= nil and idOf(pl) == tostring(box.host) then
				n ..= " (" .. Ui.t("HOST") .. ")"
			end
			table.insert(names, n)
		end
		if #bots > 0 and not showStrip then
			local ds = {}
			for _, d in bots do
				table.insert(ds, diffName(d))
			end
			table.insert(names, Ui.t("BOX_AI_LIST", { list = table.concat(ds, ", ") }))
		end
		if box == suggested then
			table.insert(names, 1, Ui.t("FREE_BOX_HINT"))
		end
		local title = Ui.t("BOX", { n = box.id or i }, "Box {n}")
		local row: Frame
		if narrow then
			-- Compact side panel: two text lines + Join on the right; own box gets a button row
			-- (and the host's bot strip) below and is listed first.
			local h = 64
			if isMine then
				h += Ui.TAP + 6
			end
			if showStrip then
				h += Ui.TAP + 12
			end
			row = Ui.make("Frame", {
				Size = UDim2.new(1, -8, 0, h),
				BackgroundColor3 = if isMine then Color3.fromRGB(226, 238, 255) else Ui.Theme.panelAlt,
				LayoutOrder = if isMine then 0 else i,
			}, boxList)
			Ui.corner(row, 10)
			local rightW = if isMine then 0 else 96
			Ui.label(row, title .. "   " .. seats .. "/" .. max, {
				Position = UDim2.fromOffset(10, 6),
				Size = UDim2.new(1, -(20 + rightW), 0, 22),
				Font = Ui.FONT_BOLD,
				TextSize = 16,
				TextWrapped = false,
				TextTruncate = Enum.TextTruncate.AtEnd,
			})
			local tag = rankedTag(row, box, {
				Position = UDim2.fromOffset(10, 34),
				Size = UDim2.fromOffset(104, 22),
				TextSize = 11,
			})
			local lineX = if tag then 120 else 10
			local info = { stateText(boxStatus(box)) }
			for _, n in names do
				table.insert(info, n)
			end
			Ui.label(row, table.concat(info, " · "), {
				Position = UDim2.fromOffset(lineX, 34),
				Size = UDim2.new(1, -(lineX + 10 + rightW), 0, 22),
				TextSize = 12,
				TextColor3 = Ui.Theme.textDim,
				TextWrapped = false,
				TextTruncate = Enum.TextTruncate.AtEnd,
			})
			if isMine then
				local btns = Ui.make("Frame", {
					Position = UDim2.fromOffset(8, 62),
					Size = UDim2.new(1, -16, 0, Ui.TAP),
					BackgroundTransparency = 1,
				}, row)
				ownButtons(btns, box, isHost, canStart, inProgress)
				if showStrip then
					botStrip(row, box, 62 + Ui.TAP + 6)
				end
			elseif not mine then
				joinButton(row, box, i, box == suggested, canJoin, {
					AnchorPoint = Vector2.new(1, 0),
					Position = UDim2.new(1, -8, 0, 4),
					Size = UDim2.fromOffset(88, Ui.TAP),
					TextSize = 15,
				})
			end
		else
			row = Ui.make("Frame", {
				Size = UDim2.new(1, -8, 0, if showStrip then 74 + Ui.TAP + 16 else 74),
				BackgroundColor3 = if isMine then Color3.fromRGB(226, 238, 255) else Ui.Theme.panelAlt,
				LayoutOrder = i,
			}, boxList)
			Ui.corner(row, 10)
			Ui.label(row, title .. "   " .. seats .. "/" .. max .. "   ·   " .. stateText(boxStatus(box)), {
				Position = UDim2.fromOffset(12, 6),
				Size = UDim2.new(1, -250, 0, 24),
				Font = Ui.FONT_BOLD,
				TextSize = 17,
			})
			rankedTag(row, box, {
				Position = UDim2.fromOffset(12, 36),
				Size = UDim2.fromOffset(120, 26),
				TextSize = 12,
			})
			Ui.label(row, table.concat(names, ", "), {
				Position = UDim2.fromOffset(140, 32),
				Size = UDim2.new(1, -(140 + 240), 0, 36),
				TextSize = 13,
				TextColor3 = Ui.Theme.textDim,
				TextTruncate = Enum.TextTruncate.AtEnd,
			})
			local btns = Ui.make("Frame", {
				AnchorPoint = Vector2.new(1, 0),
				Position = UDim2.new(1, -8, 0, 9),
				Size = UDim2.fromOffset(if isHost then 230 else 150, Ui.TAP),
				BackgroundTransparency = 1,
			}, row)
			if isMine then
				ownButtons(btns, box, isHost, canStart, inProgress)
				if showStrip then
					botStrip(row, box, 74)
				end
			elseif not mine then
				joinButton(btns, box, i, box == suggested, canJoin, {
					Size = UDim2.fromScale(1, 1),
					TextSize = 16,
				})
			end
		end
		if box == suggested then
			Ui.stroke(row, Ui.Theme.accent, 3)
			suggestedRow = row
		end
	end
	if suggestedRow then
		-- Scroll the highlighted box into view once the list layout has run.
		local target = suggestedRow
		task.defer(function()
			if target.Parent == boxList then
				local y = target.AbsolutePosition.Y - boxList.AbsolutePosition.Y + boxList.CanvasPosition.Y
				boxList.CanvasPosition = Vector2.new(0, math.max(0, y - 8))
			end
		end)
	end
	if refreshChrome then
		refreshChrome()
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
	local titleBack = Ui.panel(header, { Size = UDim2.new(1, -200, 1, 0), BackgroundTransparency = 0.12 })
	Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 12), PaddingTop = UDim.new(0, 2) }, titleBack)
	Ui.label(titleBack, Ui.t("GAME_TITLE"), { Size = UDim2.new(1, 0, 0, 40), Font = Ui.FONT_BOLD, TextSize = 34, TextColor3 = Ui.Theme.accent, TextScaled = false, TextTruncate = Enum.TextTruncate.AtEnd })
	Ui.label(titleBack, Ui.t("SLOGAN"), { Position = UDim2.fromOffset(0, 40), Size = UDim2.new(1, 0, 0, 24), Font = Ui.FONT_BOLD, TextSize = 17, TextColor3 = Ui.Theme.textDim, TextTruncate = Enum.TextTruncate.AtEnd })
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
	Ui.label(soloPanel, Ui.t("SOLO_UNRANKED"), {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.new(0, 0, 1, -(Ui.TAP + 14)),
		Size = UDim2.new(1, 0, 0, 20),
		TextSize = 13,
		TextColor3 = Ui.Theme.textDim,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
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
			-- Saved in the profile (SaveSettings); the attribute keeps older readers working.
			ctx.State.saveSettings({ tutorialSeen = true })
			Players.LocalPlayer:SetAttribute("TutorialSeen", true)
		else
			tutPage += 1
			showTutorialPage()
		end
	end)

	Ui.onLayout(function(L)
		-- Wide screens: header right of the chat window, match list below it.
		local hx = if L.chatRight > 0 then L.chatRight + 8 else 16
		header.Position = UDim2.fromOffset(hx, 10)
		header.Size = UDim2.new(1, -(hx + 16), 0, 70)
		local boxTop = if L.chatRight > 0 then math.max(90, L.chatBottom + 8) else 90
		boxesPanel.Position = UDim2.fromOffset(16, boxTop)
		if L.compact then
			boxesPanel.Size = UDim2.new(0.56, -24, 1, -(boxTop + 16))
			soloPanel.Size = UDim2.new(0.44, -8, 1, -106)
		else
			boxesPanel.Size = UDim2.new(0.6, -24, 1, -(boxTop + 16))
			soloPanel.Size = UDim2.new(0.4, -8, 1, -106)
		end
		tutorial.Size = UDim2.fromOffset(math.min(560, L.width - 24), math.min(260, L.height - 24))
	end)

	refreshSolo()
	local S = ctx.State
	S.on("lobby", function()
		refreshBoxes()
		refreshVisible()
		if gui.Enabled and not tutorial.Visible and Players.LocalPlayer:GetAttribute("TutorialSeen") ~= true and S.settings.tutorialSeen ~= true and tutPage == 1 then
			LobbyUI.openTutorial()
		end
	end)
	S.on("mode", refreshVisible)
	-- The profile may arrive after the first LobbyState: close the tutorial for returning players.
	S.on("settings", function(settings)
		if type(settings) == "table" and settings.tutorialSeen == true and tutorial.Visible and tutPage == 1 then
			tutorial.Visible = false
		end
	end)
end

return LobbyUI
