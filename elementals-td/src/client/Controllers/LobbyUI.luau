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
--   * Alpha pass (Track 4): shared tokens / toasts / pills / button variants; the host's bot edits
--     are debounced (QA F-m22: rapid taps are merged locally and sent once, BOT_DEBOUNCE s after
--     the last tap); a Profile panel (toolbar person button) shows ranked and unranked stats
--     separately plus the last 10 matches from the server's ProfileSummary (Track 9 / 6); new
--     players choose their own first match (D-FIRST-MATCH: no preselection);
--     the "?" panel can replay the first-match tips (Track 11, ctx.Tutorial.replayNextMatch).
--   * D-LB-ALPHA (docs/alpha/15_leaderboards.md): a Leaderboards panel (toolbar trophy button,
--     U+1F3C6) with three tabs (Wins / Best wave / Matches) from the server's Leaderboards
--     payload; the own row is highlighted and a footer always shows the own value and rank.
--     Same responsive rules as the rest (Ui.layout classes, Ui.fitText, Ui.TAP controls).
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Leaderboard = require(Shared.Logic.Leaderboard)

local Ui = require(script.Parent.Ui)

local LobbyUI = {}

local DIFFICULTIES = { "Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary" }
local TUTORIAL_PAGES = 4

local MENU_KEY = Enum.KeyCode.M
local SIDE_W = 360 -- compact side panel width (design px)
local SOLO_H = 360 -- height the solo controls need; shorter areas scroll
local MENU_W = 150 -- Menu/Hide button width
local BOT_DEBOUNCE = 0.35 -- seconds of quiet before merged bot edits are sent (QA F-m22)
local HISTORY_ROWS = 10 -- matches listed in the Profile panel
local MENU_W_PHONE = 120 -- Menu/Hide button width on phones (the toolbar has six buttons)
local LB_REQUEST_GAP = 15 -- seconds between leaderboard requests from this client (server: 60 s cache)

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
-- Frame-built icons (set in start; no-ops until then).
local setSizeIcon: (boolean) -> () = function(_full: boolean) end
local setMatchesChevron: (boolean) -> () = function(_open: boolean) end
local setSoloChevron: (boolean) -> () = function(_open: boolean) end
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
-- Debounced host bot edits: the list shown and sent (nil = use the server's).
local pendingBots: { string }? = nil
local botToken = 0
local botsSent = false
-- Solo defaults for new players (profile summary says 0 matches) until the player touches them.
local soloTouched = false
local firstMatch = false
local startSoloButton: TextButton
-- Profile panel.
local profilePanel: Frame
local profileBody: ScrollingFrame
local profileSummary: any = nil
local buildProfile: () -> ()
local onProfileSummary: (any) -> ()
-- Leaderboards panel (D-LB-ALPHA). Functions are assigned in the leaderboards section below.
local lbPanel: Frame
local lbTabs: { [string]: TextButton } = {}
local lbDesc: TextLabel
local lbBody: ScrollingFrame
local lbYouText: TextLabel
local lbBoard = "wins"
local lbData: any = nil
local lbAskedAt = -math.huge
local myUserId = Players.LocalPlayer.UserId
local buildLeaderboards: () -> ()
local layoutLeaderboards: (any) -> ()
local onLeaderboards: (any) -> ()
local menuW = MENU_W -- MENU_W, or MENU_W_PHONE on phones (relayout)
local titleLabel: TextLabel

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

local refreshBoxesFn: (() -> ())? = nil -- = refreshBoxes (defined below)

-- QA F-m22: bot edits are applied to a local list at once (the strip redraws from it) and sent
-- as one LobbyConfigureBox after BOT_DEBOUNCE s without further taps. The local list is dropped
-- at the first LobbyState after the send (the server's list is the truth again).
local function sendBots(list: { string })
	pendingBots = list
	botsSent = false
	botToken += 1
	local token = botToken
	ctx.Audio.play("ui_click")
	if refreshBoxesFn then
		refreshBoxesFn()
	end
	task.delay(BOT_DEBOUNCE, function()
		if token == botToken and pendingBots then
			ctx.Net.send(ctx.Net.Remotes.C2S.LobbyConfigureBox, { ai = pendingBots })
			botsSent = true
		end
	end)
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
	local tag = Ui.pill(parent, text, color, props)
	tag.TextColor3 = if box.ranked == true then Ui.Theme.onAccent else Ui.Theme.text
	return tag
end

-- Host-only strip: "+ AI" and one chip per bot (tap = next difficulty, ✕ = remove).
local function botStrip(row: Frame, box: any, y: number)
	local bots = pendingBots or botsOf(box)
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
		TextSize = Ui.Type.label,
		LayoutOrder = 0,
		Variant = "primary",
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
		Ui.corner(chip, Ui.Radius.md)
		Ui.stroke(chip, Ui.Theme.stroke, 1)
		Ui.button(chip, "🤖 " .. diffName(d), {
			Size = UDim2.new(1, -54, 1, 0),
			TextSize = Ui.Type.body + 1,
			Variant = "secondary",
		}, function()
			local list = table.clone(bots)
			list[i] = nextDifficulty(d)
			nextBotDifficulty = list[i]
			sendBots(list)
		end)
		Ui.button(chip, "X", {
			AnchorPoint = Vector2.new(1, 0),
			Position = UDim2.fromScale(1, 0),
			Size = UDim2.fromOffset(50, Ui.TAP),
			TextSize = Ui.Type.title,
			Variant = "danger",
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
			Variant = "success",
			TextSize = Ui.Type.body,
		}, function()
			ctx.Net.send(ctx.Net.Remotes.C2S.LobbyStart)
		end)
		Ui.setEnabled(start, canStart and not inProgress)
	end
	Ui.button(btns, Ui.t("LEAVE", nil, "Leave"), {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = if isHost then UDim2.new(0.38, -4, 1, 0) else UDim2.fromScale(1, 1),
		Variant = "surface",
		TextSize = Ui.Type.body + 1,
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

local refreshChrome: (() -> ())? = nil -- = updateChrome (views section): status bar, hint, headers, pad marker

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
	if not mine or not (mine.host ~= nil and tostring(mine.host) == myId) then
		pendingBots = nil -- left the box or no longer host: nothing of ours to show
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
				BackgroundColor3 = if isMine then Ui.Theme.selectedBg else Ui.Theme.panelAlt,
				LayoutOrder = if isMine then 0 else i,
			}, boxList)
			Ui.corner(row, 10)
			local rightW = if mine == nil then 96 else 0 -- room for Join (only shown while in no box)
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
				BackgroundColor3 = if isMine then Ui.Theme.selectedBg else Ui.Theme.panelAlt,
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

refreshBoxesFn = refreshBoxes

-- ===== solo ==============================================================================

local function refreshSolo()
	aiLabel.Text = if aiCount == 0
		then Ui.t("SOLO_SURVIVAL", nil, "Survival")
		else Ui.t("SOLO_AI", { n = aiCount }, "{n} AI opponents")
	for d, b in diffButtons do
		Ui.setSelected(b, d == difficulty)
		Ui.setEnabled(b, aiCount > 0)
	end
	if startSoloButton then
		startSoloButton.Text = if firstMatch and not soloTouched
			then Ui.t("LOBBY_FIRST_MATCH", nil, "Play your first match")
			else Ui.t("START_SOLO", nil, "Play solo")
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
	if lbPanel then
		lbPanel.Visible = false -- drawn above the tutorial card
	end
end

-- ===== toasts ============================================================================

local function toastKind(key: string): string?
	if key == "BOX_JOINED" or key == "BOX_SWITCHED" or key == "AUTO_JOINED_BOX" then
		return "good"
	elseif key == "BOX_FULL" or key == "BOX_BUSY" or string.sub(key, 1, 4) == "ERR_" then
		return "bad"
	end
	return nil
end

-- Same look as Hud.toast (the HUD ScreenGui is disabled in the lobby). Keeps the newest three.
function LobbyUI.toast(text: string, kind: string?)
	Ui.toast(toastList, text, kind)
end

-- ===== own pad marker (client-only Highlight + billboard) =================================

local function padPart(id: any): BasePart?
	local world = workspace:FindFirstChild("World")
	local lobbyFolder = world and world:FindFirstChild("Lobby")
	local folder = lobbyFolder and lobbyFolder:FindFirstChild("Box" .. tostring(id))
	local pad = folder and folder:FindFirstChild("Pad")
	return if pad and pad:IsA("BasePart") then pad else nil
end

local function refreshPadMarker()
	local pad = if currentMine ~= nil and gui.Enabled then padPart(currentMine.id) else nil
	if not pad then
		if padHighlight then
			padHighlight.Parent = nil
		end
		if padTag then
			padTag.Parent = nil
		end
		return
	end
	local hl = padHighlight
	if not hl then
		hl = Ui.make("Highlight", {
			Name = "ETD_MyBox",
			FillColor = Color3.new(1, 1, 1),
			FillTransparency = 0.55,
			OutlineColor = Color3.new(1, 1, 1),
			OutlineTransparency = 0,
			DepthMode = Enum.HighlightDepthMode.Occluded,
		})
		padHighlight = hl
	end
	local tag = padTag
	if not tag then
		tag = Ui.make("BillboardGui", {
			Name = "ETD_MyBoxTag",
			Size = UDim2.fromOffset(170, 40),
			StudsOffset = Vector3.new(0, 4, 0),
			MaxDistance = 220,
			LightInfluence = 0,
			AlwaysOnTop = false,
		})
		local l = Ui.label(tag, Ui.t("YOUR_BOX"), {
			Size = UDim2.fromScale(1, 1),
			BackgroundTransparency = 0,
			BackgroundColor3 = Ui.Theme.accent,
			TextColor3 = Color3.new(1, 1, 1),
			Font = Ui.FONT_BOLD,
			TextSize = 22,
			TextWrapped = false,
			TextXAlignment = Enum.TextXAlignment.Center,
		})
		Ui.corner(l, 10)
		padTag = tag
	end
	if hl then
		hl.Adornee = pad
		hl.Parent = pad
	end
	if tag then
		tag.Adornee = pad
		tag.Parent = pad
	end
end

-- ===== views =============================================================================

local function toolbarWidth(): number
	local n = if view == "hidden" then 4 else 5 -- the size button is hidden with the menu (+ Profile, Leaderboards, ?, gear)
	return menuW + n * (Ui.TAP + 6)
end

local function relayout(L: any)
	local W, H = L.width, L.height
	menuW = if L.phone then MENU_W_PHONE else MENU_W
	menuBtn.Size = UDim2.fromOffset(menuW, Ui.TAP)
	local tw = toolbarWidth()
	-- Right edge of everything on the right: left of the Roblox player list column (playtest 2).
	local pl = L.playerListW or 0
	local right = 16 + pl
	toolbar.Position = UDim2.new(1, -right, 0, 10)
	toolbar.Size = UDim2.fromOffset(tw, Ui.TAP)

	-- Full view (the original two-panel menu). Wide screens: header right of the chat window,
	-- match list below it; the header ends left of the toolbar.
	local hx = if L.chatRight > 0 then L.chatRight + 8 else 16
	header.Position = UDim2.fromOffset(hx, 10)
	local headerW = W - (hx + right + tw + 8)
	header.Size = UDim2.new(1, -(hx + right + tw + 8), 0, 70)
	-- The toolbar grew by one button (D-LB-ALPHA): shrink the title on narrow headers instead of
	-- truncating it ("ELEMENTALS TD" in GothamBold is about 9 x TextSize design px wide).
	-- Below 180 px (PC 1280 with the chat window, or a leaderstats column) the title cannot be read
	-- at all: the header is hidden; the 3D title sign and the toolbar carry the screen.
	titleLabel.TextSize = math.clamp(math.floor((headerW - 24) / 9), 20, 34)
	header.Visible = view == "full" and headerW >= 180
	local boxTop = if L.chatRight > 0 then math.max(90, L.chatBottom + 8) else 90
	boxesPanel.Position = UDim2.fromOffset(16, boxTop)
	soloPanel.Position = UDim2.new(1, -right, 0, 90)
	local split = if L.compact then 0.56 else 0.6
	boxesPanel.Size = UDim2.new(split, -24 - math.floor(pl * split), 1, -(boxTop + 16))
	soloPanel.Size = UDim2.new(1 - split, -8 - (pl - math.floor(pl * split)), 1, -106)

	-- Compact view: side panel under the toolbar (right side: the chat sits top-left), two
	-- accordion sections; with both closed it shrinks to its two headers.
	local sideW = math.min(SIDE_W, math.floor((W - pl) * 0.45))
	local top = 10 + Ui.TAP + 8
	local gap = 6
	local panelH = if section then H - top - 16 else 2 * Ui.TAP + gap + 20
	sidePanel.Position = UDim2.new(1, -right, 0, top)
	sidePanel.Size = UDim2.fromOffset(sideW, panelH)
	local innerH = panelH - 20 -- minus padding

	-- The match list and the solo controls are shared by both views and re-parented.
	if view == "full" then
		boxList.Parent = boxesPanel
		boxList.Position = UDim2.fromOffset(0, 32)
		boxList.Size = UDim2.new(1, 0, 1, -32)
		boxList.Visible = true
		soloBody.Parent = soloPanel
		soloBody.Position = UDim2.fromOffset(0, 36)
		soloBody.Size = UDim2.new(1, 0, 1, -36)
		soloBody.Visible = true
		soloContent.Size = UDim2.new(1, -8, 0, math.max(SOLO_H, H - 106 - 24 - 36))
	else
		boxList.Parent = sidePanel
		soloBody.Parent = sidePanel
		local y = 0
		matchesHead.Position = UDim2.fromOffset(0, y)
		y += Ui.TAP + gap
		boxList.Visible = section == "matches"
		if section == "matches" then
			local bodyH = math.max(0, innerH - y - Ui.TAP)
			boxList.Position = UDim2.fromOffset(0, y)
			boxList.Size = UDim2.new(1, 0, 0, math.max(0, bodyH - gap))
			y += bodyH
		end
		soloHead.Position = UDim2.fromOffset(0, y)
		y += Ui.TAP + gap
		soloBody.Visible = section == "solo"
		if section == "solo" then
			local bodyH = math.max(0, innerH - y)
			soloBody.Position = UDim2.fromOffset(0, y)
			soloBody.Size = UDim2.new(1, 0, 0, bodyH)
			soloContent.Size = UDim2.new(1, -8, 0, math.max(SOLO_H, bodyH))
		end
	end

	-- Hint / status bar / toasts, centred in the area the panels leave free. Phones: at the top
	-- (thumbstick and jump button are at the bottom); PC: bottom centre (chat is top-left).
	local atTop = L.touch or L.compact
	local freeL, freeR = 16, W - right
	if view == "compact" then
		freeR -= sideW + 8
	end
	-- Phones / touch: beside the toolbar when there is room for the bar, else below the toolbar
	-- row (narrow portrait screens, where the six-button toolbar takes most of the width).
	local topY = 10
	if atTop then
		local besideR = math.min(freeR, W - right - tw - 8)
		if besideR - freeL >= 260 then
			freeR = besideR
		else
			topY = 10 + Ui.TAP + 8
		end
	end
	local freeW = math.max(200, freeR - freeL)
	local cx = freeL + (freeR - freeL) / 2
	local barH = Ui.TAP + 12
	statusBar.Size = UDim2.fromOffset(math.min(440, freeW), barH)
	toastList.Size = UDim2.fromOffset(math.min(600, freeW), 130)
	if atTop then
		statusBar.AnchorPoint = Vector2.new(0.5, 0)
		statusBar.Position = UDim2.fromOffset(cx, topY)
		hintLabel.AnchorPoint = Vector2.new(0.5, 0)
		hintLabel.Position = UDim2.fromOffset(cx, topY + 8)
		toastList.AnchorPoint = Vector2.new(0.5, 0)
		toastList.Position = UDim2.fromOffset(cx, topY + barH + 8)
		toastLayout.VerticalAlignment = Enum.VerticalAlignment.Top
	else
		statusBar.AnchorPoint = Vector2.new(0.5, 1)
		statusBar.Position = UDim2.fromOffset(cx, H - 16)
		hintLabel.AnchorPoint = Vector2.new(0.5, 1)
		hintLabel.Position = UDim2.fromOffset(cx, H - 24)
		toastList.AnchorPoint = Vector2.new(0.5, 1)
		toastList.Position = UDim2.fromOffset(cx, H - 16 - barH - 8)
		toastLayout.VerticalAlignment = Enum.VerticalAlignment.Bottom
	end

	tutorial.Size = UDim2.fromOffset(math.min(560, W - 24), math.min(260, H - 24))
	profilePanel.Size = UDim2.fromOffset(math.min(600, W - 24), math.min(480, H - 24))
	layoutLeaderboards(L)
end

-- Texts and visibility that depend on the view, the open section and the own box.
local function updateChrome()
	local keyed = function(label: string): string
		if Ui.layout.touch then
			return label
		end
		return Ui.t("LOBBY_KEY_HINT", { label = label, key = "M" })
	end
	menuBtn.Text = if view == "hidden" then keyed(Ui.t("LOBBY_MENU")) else keyed(Ui.t("LOBBY_HIDE_MENU"))
	setSizeIcon(view == "full")
	local mine = currentMine
	local mt = Ui.t("MATCH_BOXES", nil, "Matches")
	if mine ~= nil then
		mt = Ui.t("LOBBY_SECTION_BOX", { title = mt, n = mine.id })
	end
	matchesHead.Text = mt
	soloHead.Text = Ui.t("SOLO", nil, "Solo")
	setMatchesChevron(section == "matches")
	setSoloChevron(section == "solo")
	-- "You are in Box n" + Leave whenever the match list itself is not on screen.
	local showBox = mine ~= nil and (view == "hidden" or (view == "compact" and section ~= "matches"))
	statusBar.Visible = showBox
	if mine ~= nil and showBox then
		local seats = #(mine.players or {}) + #botsOf(mine)
		statusLabel.Text = Ui.t("LOBBY_IN_BOX", { n = mine.id, seats = seats, max = mine.max or Config.Match.maxPlayers })
		Ui.setEnabled(statusLeave, not isBusy(boxStatus(mine)))
	end
	hintLabel.Visible = mine == nil and view == "hidden"
	refreshPadMarker()
end
refreshChrome = updateChrome

local function applyView()
	header.Visible = view == "full"
	boxesPanel.Visible = view == "full"
	soloPanel.Visible = view == "full"
	sidePanel.Visible = view == "compact"
	sizeBtn.Visible = view ~= "hidden"
	refreshBoxes() -- row geometry depends on the view; also runs updateChrome
	relayout(Ui.layout)
end

local function setView(v: string)
	if v ~= "hidden" then
		lastOpenView = v
	end
	view = v
	applyView()
end

local function toggleMenu()
	setView(if view == "hidden" then lastOpenView else "hidden")
	ctx.Audio.play("ui_click")
end

local function toggleSection(name: string)
	section = if section == name then nil else name
	relayout(Ui.layout)
	updateChrome()
	ctx.Audio.play("ui_click")
end

-- ===== profile ===========================================================================
-- Ranked and unranked stats side by side, survival / lifetime line, last HISTORY_ROWS matches.
-- Built once; the body is re-rendered only when a new summary arrives or the panel opens.

local function modeName(mode: any): string
	if mode == "survival" then
		return Ui.t("PROFILE_MODE_SURVIVAL", nil, "Survival")
	elseif mode == "solo" then
		return Ui.t("PROFILE_MODE_SOLO", nil, "Solo vs AI")
	elseif mode == "multi" then
		return Ui.t("PROFILE_MODE_MULTI", nil, "Multiplayer")
	end
	return tostring(mode or "?")
end

local function agoText(t: any): string
	if type(t) ~= "number" or t <= 0 then
		return ""
	end
	local d = math.max(0, os.time() - t)
	if d < 3600 then
		return Ui.t("PROFILE_AGO_MIN", { n = math.max(1, d // 60) }, "{n} min ago")
	elseif d < 86400 then
		return Ui.t("PROFILE_AGO_H", { n = d // 3600 }, "{n} h ago")
	end
	return Ui.t("PROFILE_AGO_D", { n = d // 86400 }, "{n} d ago")
end

local function num(v: any): number
	return if type(v) == "number" then v else 0
end

local function statCard(parent: Instance, order: number, heading: string, color: Color3, lines: { { string } })
	local cardFrame = Ui.make("Frame", {
		Size = UDim2.new(0.5, -4, 0, 30 + #lines * 22 + 8),
		BackgroundColor3 = Ui.Theme.panelAlt,
		BorderSizePixel = 0,
		LayoutOrder = order,
	}, parent)
	Ui.corner(cardFrame, Ui.Radius.md)
	Ui.pill(cardFrame, heading, color, { Position = UDim2.fromOffset(8, 6), Size = UDim2.fromOffset(150, 22) })
	for i, pair in lines do
		local y = 30 + (i - 1) * 22 + 2
		Ui.label(cardFrame, pair[1], { Position = UDim2.fromOffset(10, y), Size = UDim2.new(0.62, -10, 0, 20), TextSize = Ui.Type.body, TextColor3 = Ui.Theme.textDim, TextWrapped = false })
		Ui.label(cardFrame, pair[2], {
			Position = UDim2.new(0.62, 0, 0, y),
			Size = UDim2.new(0.38, -10, 0, 20),
			Font = Ui.FONT_BOLD,
			TextSize = Ui.Type.label,
			TextXAlignment = Enum.TextXAlignment.Right,
			TextWrapped = false,
		})
	end
end

local function renderProfile()
	for _, ch in profileBody:GetChildren() do
		if ch:IsA("GuiObject") then
			ch:Destroy()
		end
	end
	local sum = profileSummary
	if type(sum) ~= "table" or type(sum.stats) ~= "table" then
		Ui.label(profileBody, Ui.t("PROFILE_LOADING", nil, "Your profile is loading..."), { Size = UDim2.new(1, -8, 0, 24), TextColor3 = Ui.Theme.textDim, LayoutOrder = 1 })
		return
	end
	local st = sum.stats
	local un = if type(st.unranked) == "table" then st.unranked else {}
	local function best(v: any): string
		return if num(v) > 0 then "#" .. tostring(num(v)) else "-"
	end
	local cards = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.new(1, -8, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, LayoutOrder = 1 }, profileBody)
	local grid = Ui.list(cards, true, 8)
	grid.VerticalAlignment = Enum.VerticalAlignment.Top
	statCard(cards, 1, Ui.t("RANKED"), Ui.Theme.good, {
		{ Ui.t("PROFILE_MATCHES", nil, "Matches"), tostring(num(st.rankedMatches)) },
		{ Ui.t("PROFILE_WINS", nil, "Wins"), tostring(num(st.wins)) },
		{ Ui.t("PROFILE_BEST", nil, "Best place"), best(st.bestPlacement) },
	})
	statCard(cards, 2, Ui.t("UNRANKED_AI"), Ui.Theme.neutral, {
		{ Ui.t("PROFILE_MATCHES", nil, "Matches"), tostring(num(un.matchesPlayed)) },
		{ Ui.t("PROFILE_WINS", nil, "Wins"), tostring(num(un.wins)) },
		{ Ui.t("PROFILE_BEST", nil, "Best place"), best(un.bestPlacement) },
	})
	Ui.label(profileBody, Ui.t("PROFILE_LIFETIME", {
		matches = num(st.matchesPlayed),
		survival = num(st.survivalBestWave),
		kills = Ui.formatNumber(num(st.kills)),
		sent = Ui.formatNumber(num(st.monstersSent)),
	}, "{matches} matches · Survival best wave {survival} · {kills} kills · {sent} monsters sent"), {
		Size = UDim2.new(1, -8, 0, 36),
		TextSize = Ui.Type.small,
		TextColor3 = Ui.Theme.textDim,
		LayoutOrder = 2,
	})
	Ui.label(profileBody, Ui.t("PROFILE_LAST", { n = HISTORY_ROWS }, "Last {n} matches"), {
		Size = UDim2.new(1, -8, 0, 22),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.label,
		LayoutOrder = 3,
	})
	local history = if type(sum.history) == "table" then sum.history else {}
	if #history == 0 then
		Ui.label(profileBody, Ui.t("PROFILE_NO_MATCHES", nil, "No matches yet - play one!"), { Size = UDim2.new(1, -8, 0, 22), TextColor3 = Ui.Theme.textDim, TextSize = Ui.Type.body, LayoutOrder = 4 })
	end
	for i, h in history do
		if i > HISTORY_ROWS then
			break
		end
		if type(h) == "table" then
			local row = Ui.make("Frame", { Size = UDim2.new(1, -8, 0, 44), BackgroundColor3 = Ui.Theme.panelAlt, BorderSizePixel = 0, LayoutOrder = 10 + i }, profileBody)
			Ui.corner(row, Ui.Radius.sm + 2)
			local place = if h.aborted then Ui.t("PROFILE_ABORTED", nil, "Cancelled")
				elseif type(h.placement) == "number" then "#" .. tostring(h.placement) .. (if type(h.players) == "number" then "/" .. tostring(h.players) else "")
				else "-"
			Ui.label(row, place, { Position = UDim2.fromOffset(10, 0), Size = UDim2.new(0, 70, 1, 0), Font = Ui.FONT_BOLD, TextSize = Ui.Type.title - 2, TextWrapped = false })
			Ui.label(row, modeName(h.mode) .. "  ·  " .. agoText(h.t), {
				Position = UDim2.fromOffset(84, 3),
				Size = UDim2.new(1, -(84 + 110), 0, 20),
				Font = Ui.FONT_BOLD,
				TextSize = Ui.Type.body,
				TextWrapped = false,
				TextTruncate = Enum.TextTruncate.AtEnd,
			})
			Ui.label(row, Ui.t("PROFILE_MATCH_LINE", { waves = num(h.waves), kills = num(h.kills), sent = num(h.sent) }, "Waves {waves} · Kills {kills} · Sent {sent}"), {
				Position = UDim2.fromOffset(84, 22),
				Size = UDim2.new(1, -(84 + 110), 0, 18),
				TextSize = Ui.Type.caption,
				TextColor3 = Ui.Theme.textDim,
				TextWrapped = false,
				TextTruncate = Enum.TextTruncate.AtEnd,
			})
			Ui.pill(row, Ui.t(if h.ranked then "RANKED" else "UNRANKED"), if h.ranked then Ui.Theme.good else Ui.Theme.neutral, {
				AnchorPoint = Vector2.new(1, 0.5),
				Position = UDim2.new(1, -8, 0.5, 0),
				Size = UDim2.fromOffset(96, 22),
			})
		end
	end
end

function LobbyUI.toggleProfile()
	if not profilePanel then
		return
	end
	profilePanel.Visible = not profilePanel.Visible
	if profilePanel.Visible then
		tutorial.Visible = false
		if lbPanel then
			lbPanel.Visible = false
		end
		renderProfile()
	end
	ctx.Audio.play("ui_click")
end

buildProfile = function()
	profilePanel = Ui.panel(root, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(600, 480),
		ZIndex = 6,
		Visible = false,
		Active = true,
	})
	Ui.padding(profilePanel, Ui.Space.xl)
	Ui.label(profilePanel, Ui.t("PROFILE_TITLE", { name = Players.LocalPlayer.DisplayName }, "{name}'s profile"), {
		Size = UDim2.new(1, -(Ui.TAP + 8), 0, 30),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.heading - 2,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	Ui.button(profilePanel, "X", {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP - 4),
		Variant = "secondary",
		TextSize = Ui.Type.title,
	}, function()
		profilePanel.Visible = false
	end)
	profileBody = Ui.scrollList(profilePanel, {
		Position = UDim2.fromOffset(0, Ui.TAP + 4),
		Size = UDim2.new(1, 0, 1, -(Ui.TAP + 4)),
	}, Ui.Space.sm)
end

-- Owner decision D-FIRST-MATCH (11 Dec): no preselected first match; every player picks their own
-- mode and difficulty. `firstMatch` stays false (kept so the solo button code is unchanged).
onProfileSummary = function(sum: any)
	if type(sum) ~= "table" then
		return
	end
	profileSummary = sum
	refreshSolo()
	if profilePanel and profilePanel.Visible then
		renderProfile()
	end
end

-- ===== leaderboards (D-LB-ALPHA) ========================================================
-- Three tabs from the server's Leaderboards payload (top Leaderboard.TOP per board, 60 s server
-- cache). The own row is highlighted (selectedBg + accent outline, "(you)"); the footer always
-- shows the own value and rank, or that the player is not in the top list yet. Requests are
-- throttled here (LB_REQUEST_GAP) and rate-limited on the server (Remotes.RATE).

local LB_TAB_KEYS = { wins = "LB_TAB_WINS", wave = "LB_TAB_WAVE", matches = "LB_TAB_MATCHES" }
local LB_DESC_KEYS = { wins = "LB_DESC_WINS", wave = "LB_DESC_WAVE", matches = "LB_DESC_MATCHES" }
local MEDALS = { "🥇", "🥈", "🥉" } -- U+1F947..U+1F949, colour emoji fallback

-- Row height that fits one line of primary text at the class minimum (phones: 18 design px).
local function lbRowHeight(): number
	return math.max(40, Ui.layout.textMin + 22)
end

local function requestLeaderboards()
	if os.clock() - lbAskedAt < LB_REQUEST_GAP then
		return
	end
	lbAskedAt = os.clock()
	local name = ctx.Net.Remotes.C2S.LeaderboardRequest
	if name then
		ctx.Net.send(name)
	end
end

local function lbNote(key: string, order: number)
	Ui.fitText(Ui.label(lbBody, Ui.t(key), {
		Size = UDim2.new(1, -8, 0, lbRowHeight()),
		TextSize = Ui.Type.body,
		TextColor3 = Ui.Theme.textDim,
		LayoutOrder = order,
	}), Ui.Type.body)
end

local function renderLeaderboards()
	for _, ch in lbBody:GetChildren() do
		if ch:IsA("GuiObject") then
			ch:Destroy()
		end
	end
	for board, btn in lbTabs do
		Ui.setSelected(btn, board == lbBoard)
	end
	lbDesc.Text = Ui.t(LB_DESC_KEYS[lbBoard])
	local data = lbData
	if type(data) ~= "table" then
		lbNote("LB_LOADING", 1)
		lbYouText.Text = ""
		return
	end
	local boards = if type(data.boards) == "table" then data.boards else {}
	local rows = if type(boards[lbBoard]) == "table" then boards[lbBoard] else {}
	if data.available ~= true then
		lbNote("LB_UNAVAILABLE", 1)
	elseif #rows == 0 then
		lbNote("LB_EMPTY", 1)
	end
	local h = lbRowHeight()
	for i, r in rows do
		if type(r) == "table" then
			local mine = r.userId == myUserId
			local row = Ui.make("Frame", {
				Size = UDim2.new(1, -8, 0, h),
				BackgroundColor3 = if mine then Ui.Theme.selectedBg else Ui.Theme.panelAlt,
				BorderSizePixel = 0,
				LayoutOrder = 10 + i,
			}, lbBody)
			Ui.corner(row, Ui.Radius.sm + 2)
			if mine then
				Ui.stroke(row, Ui.Theme.accent, 2)
			end
			local rank = num(r.rank)
			Ui.fitText(Ui.label(row, MEDALS[rank] or ("#" .. tostring(rank)), {
				Position = UDim2.fromOffset(6, 0),
				Size = UDim2.new(0, 56, 1, 0),
				Font = Ui.FONT_BOLD,
				TextSize = Ui.Type.label,
				TextWrapped = false,
				TextXAlignment = Enum.TextXAlignment.Center,
			}), Ui.Type.label)
			local name = if type(r.name) == "string" then r.name else Ui.t("LB_PLAYER")
			if mine then
				name = Ui.t("LB_YOU_NAME", { name = name })
			end
			Ui.fitText(Ui.label(row, name, {
				Position = UDim2.fromOffset(66, 0),
				Size = UDim2.new(1, -(66 + 96), 1, 0),
				Font = if mine then Ui.FONT_BOLD else Ui.FONT,
				TextSize = Ui.Type.label,
				TextWrapped = false,
				TextTruncate = Enum.TextTruncate.AtEnd,
			}), Ui.Type.label)
			Ui.fitText(Ui.label(row, Ui.formatNumber(num(r.value)), {
				AnchorPoint = Vector2.new(1, 0),
				Position = UDim2.new(1, -10, 0, 0),
				Size = UDim2.new(0, 86, 1, 0),
				Font = Ui.FONT_BOLD,
				TextSize = Ui.Type.label,
				TextWrapped = false,
				TextXAlignment = Enum.TextXAlignment.Right,
			}), Ui.Type.label)
		end
	end
	-- Footer: own value from the profile (fresher than the 60 s board cache) and own rank.
	local you = if type(data.you) == "table" then data.you[lbBoard] else nil
	local rank = Leaderboard.rankOf(rows, myUserId)
	if type(you) ~= "number" then
		lbYouText.Text = Ui.t("PROFILE_LOADING")
	elseif rank then
		lbYouText.Text = Ui.t("LB_YOUR_RANK", { rank = rank, value = Ui.formatNumber(you) })
	else
		lbYouText.Text = Ui.t("LB_YOU_OUTSIDE", { value = Ui.formatNumber(you), n = num(data.top) })
	end
end

function LobbyUI.toggleLeaderboards()
	if not lbPanel then
		return
	end
	lbPanel.Visible = not lbPanel.Visible
	if lbPanel.Visible then
		tutorial.Visible = false
		profilePanel.Visible = false
		renderLeaderboards()
		requestLeaderboards()
	end
	ctx.Audio.play("ui_click")
end

local LB_TABS_Y = Ui.TAP + 4 -- below the title row

-- Panel size and inner layout per class: phones in landscape drop the description line and use
-- less padding so at least three rows stay visible (iPhone SE: about 4 rows).
layoutLeaderboards = function(L: any)
	if not lbPanel then
		return
	end
	local W, H = L.width, L.height
	lbPanel.Size = UDim2.fromOffset(math.min(560, W - 24), math.min(560, H - 24))
	local short = L.phone and not L.portrait
	local pad = if short then Ui.Space.lg else Ui.Space.xl
	local p = lbPanel:FindFirstChildOfClass("UIPadding")
	if p then
		p.PaddingTop = UDim.new(0, pad)
		p.PaddingBottom = UDim.new(0, pad)
		p.PaddingLeft = UDim.new(0, pad)
		p.PaddingRight = UDim.new(0, pad)
	end
	lbDesc.Visible = not short
	local descH = if short then 0 else 2 * Ui.textSize(Ui.Type.small, true) + 8
	lbDesc.Size = UDim2.new(1, 0, 0, descH)
	lbDesc.Position = UDim2.fromOffset(0, LB_TABS_Y + Ui.TAP + 6)
	local listY = LB_TABS_Y + Ui.TAP + 6 + descH + (if short then 0 else 4)
	lbBody.Position = UDim2.fromOffset(0, listY)
	lbBody.Size = UDim2.new(1, 0, 1, -(listY + Ui.TAP + 8))
	if lbPanel.Visible then
		renderLeaderboards() -- row heights follow the text minimum
	end
end

buildLeaderboards = function()
	lbPanel = Ui.panel(root, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(560, 520),
		ZIndex = 6,
		Visible = false,
		Active = true,
	})
	Ui.padding(lbPanel, Ui.Space.xl)
	Ui.fitText(Ui.label(lbPanel, "🏆 " .. Ui.t("LB_TITLE"), {
		Size = UDim2.new(1, -(Ui.TAP + 8), 0, Ui.TAP),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.heading - 2,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.heading - 2)
	Ui.button(lbPanel, "X", {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP),
		Variant = "secondary",
		TextSize = Ui.Type.title,
	}, function()
		lbPanel.Visible = false
	end)
	local tabs = Ui.make("Frame", {
		BackgroundTransparency = 1,
		Position = UDim2.fromOffset(0, LB_TABS_Y),
		Size = UDim2.new(1, 0, 0, Ui.TAP),
	}, lbPanel)
	Ui.list(tabs, true, 6)
	for i, board in Leaderboard.BOARDS do
		lbTabs[board] = Ui.fitText(Ui.button(tabs, Ui.t(LB_TAB_KEYS[board]), {
			Size = UDim2.new(1 / 3, -4, 1, 0),
			LayoutOrder = i,
			Variant = "secondary",
			TextSize = Ui.Type.label,
			TextWrapped = false,
			TextTruncate = Enum.TextTruncate.AtEnd,
		}, function()
			lbBoard = board
			renderLeaderboards()
			ctx.Audio.play("ui_click")
		end), Ui.Type.label)
	end
	lbDesc = Ui.fitText(Ui.label(lbPanel, "", {
		Position = UDim2.fromOffset(0, LB_TABS_Y + Ui.TAP + 6),
		Size = UDim2.new(1, 0, 0, 36),
		TextSize = Ui.Type.small,
		TextColor3 = Ui.Theme.textDim,
		TextYAlignment = Enum.TextYAlignment.Top,
	}), Ui.Type.small, true)
	lbBody = Ui.scrollList(lbPanel, {
		Position = UDim2.fromOffset(0, LB_TABS_Y + Ui.TAP + 46),
		Size = UDim2.new(1, 0, 1, -(LB_TABS_Y + Ui.TAP + 46 + Ui.TAP + 8)),
	}, Ui.Space.sm)
	-- Footer: always visible, outlined like the own row.
	local you = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(1, 0, 0, Ui.TAP),
		BackgroundColor3 = Ui.Theme.selectedBg,
		BorderSizePixel = 0,
	}, lbPanel)
	Ui.corner(you, Ui.Radius.md)
	Ui.stroke(you, Ui.Theme.accent, 2)
	lbYouText = Ui.fitText(Ui.label(you, "", {
		Position = UDim2.fromOffset(12, 0),
		Size = UDim2.new(1, -24, 1, 0),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.label,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.label)
end

onLeaderboards = function(data: any)
	if type(data) ~= "table" then
		return
	end
	lbData = data
	if lbPanel and lbPanel.Visible then
		renderLeaderboards()
	end
end

-- ===== start =============================================================================

local function refreshVisible()
	local S = ctx.State
	gui.Enabled = S.mode == "lobby" and S.lobby ~= nil
	refreshPadMarker()
end

function LobbyUI.start(c)
	ctx = c
	gui, root = Ui.screen("ETD_Lobby", Ui.Layer.lobby)
	gui.Enabled = false

	-- Toolbar, top right (left of the Roblox player list, see relayout), always visible:
	-- Menu/Hide, size (big menu / side panel), ?, settings (gear).
	toolbar = Ui.make("Frame", {
		BackgroundTransparency = 1,
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -16, 0, 10),
		Size = UDim2.fromOffset(MENU_W + 5 * (Ui.TAP + 6), Ui.TAP),
		ZIndex = 3,
	}, root)
	Ui.list(toolbar, true, 6, Enum.HorizontalAlignment.Right)
	menuBtn = Ui.button(toolbar, "", { Size = UDim2.fromOffset(MENU_W, Ui.TAP), TextSize = 17, LayoutOrder = 0 }, toggleMenu)
	sizeBtn = Ui.button(toolbar, "", {
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP),
		TextSize = 24,
		LayoutOrder = 1,
		BackgroundColor3 = Ui.Theme.panelAlt,
		TextColor3 = Ui.Theme.text,
	}, function()
		setView(if view == "full" then "compact" else "full")
		ctx.Audio.play("ui_click")
	end)
	-- Window-style icon from Frames (the ⤢ / ⤡ glyphs rendered as boxes): one large outlined
	-- square = open the big menu; two small overlapping squares = back to the side panel.
	local function outline(x: number, y: number, w: number, h: number, z: number): Frame
		local f = Ui.make("Frame", {
			AnchorPoint = Vector2.new(0.5, 0.5),
			Position = UDim2.new(0.5, x, 0.5, y),
			Size = UDim2.fromOffset(w, h),
			BackgroundColor3 = Ui.Theme.panelAlt,
			BorderSizePixel = 0,
			ZIndex = z,
		}, sizeBtn)
		Ui.corner(f, 3)
		Ui.stroke(f, Ui.Theme.text, 2.5)
		return f
	end
	local bigIcon = outline(0, 0, 24, 20, 2)
	local backIcon = outline(3, -3, 15, 13, 2)
	local frontIcon = outline(-3, 3, 15, 13, 3)
	setSizeIcon = function(full: boolean)
		bigIcon.Visible = not full
		backIcon.Visible = full
		frontIcon.Visible = full
	end
	-- Profile (Track 9 summary): person emoji (U+1F464, colour emoji fallback).
	Ui.button(toolbar, "👤", {
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP),
		TextSize = 22,
		LayoutOrder = 2,
		Variant = "secondary",
	}, LobbyUI.toggleProfile)
	-- Leaderboards (D-LB-ALPHA): trophy emoji (U+1F3C6, colour emoji fallback).
	Ui.button(toolbar, "🏆", {
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP),
		TextSize = 22,
		LayoutOrder = 3,
		Variant = "secondary",
	}, LobbyUI.toggleLeaderboards)
	Ui.button(toolbar, "?", { Size = UDim2.fromOffset(Ui.TAP, Ui.TAP), TextSize = 22, LayoutOrder = 4 }, LobbyUI.openTutorial)
	local settingsBtn = Ui.button(toolbar, "", {
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP),
		TextSize = 22,
		LayoutOrder = 5,
		Variant = "secondary",
	}, function()
		ctx.Audio.toggleSettings()
	end)
	Ui.gear(settingsBtn, Ui.Theme.text, Ui.Theme.panelAlt)

	-- Full view: title + two panels.
	header = Ui.make("Frame", { BackgroundTransparency = 1, Position = UDim2.fromOffset(16, 10), Size = UDim2.new(1, -32, 0, 70) }, root)
	local titleBack = Ui.panel(header, { Size = UDim2.fromScale(1, 1), BackgroundTransparency = 0.12 })
	Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 12), PaddingTop = UDim.new(0, 2) }, titleBack)
	titleLabel = Ui.label(titleBack, Ui.t("GAME_TITLE"), { Size = UDim2.new(1, 0, 0, 40), Font = Ui.FONT_BOLD, TextSize = 34, TextColor3 = Ui.Theme.accent, TextScaled = false, TextTruncate = Enum.TextTruncate.AtEnd })
	Ui.label(titleBack, Ui.t("SLOGAN"), { Position = UDim2.fromOffset(0, 40), Size = UDim2.new(1, 0, 0, 24), Font = Ui.FONT_BOLD, TextSize = 17, TextColor3 = Ui.Theme.textDim, TextTruncate = Enum.TextTruncate.AtEnd })

	boxesPanel = Ui.panel(root, { Position = UDim2.fromOffset(16, 90), Size = UDim2.new(0.6, -24, 1, -106) })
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
	-- Solo controls live in a scrolling body so the short compact section can scroll them.
	soloBody = Ui.make("ScrollingFrame", {
		Position = UDim2.fromOffset(0, 36),
		Size = UDim2.new(1, 0, 1, -36),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
	}, soloPanel)
	soloContent = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.new(1, -8, 0, SOLO_H) }, soloBody)
	local stepper = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0, Ui.TAP) }, soloContent)
	Ui.button(stepper, "-", { Size = UDim2.fromOffset(Ui.TAP, Ui.TAP), TextSize = 26 }, function()
		aiCount = math.max(0, aiCount - 1)
		soloTouched = true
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
		soloTouched = true
		refreshSolo()
	end)
	Ui.label(soloContent, Ui.t("DIFFICULTY", nil, "Difficulty"), { Position = UDim2.fromOffset(0, 4 + Ui.TAP), Size = UDim2.new(1, 0, 0, 20), TextSize = 14, TextColor3 = Ui.Theme.textDim })
	local grid = Ui.make("Frame", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 28 + Ui.TAP), Size = UDim2.new(1, 0, 0, Ui.TAP * 3 + 12) }, soloContent)
	Ui.make("UIGridLayout", {
		CellSize = UDim2.new(0.5, -4, 0, Ui.TAP),
		CellPadding = UDim2.fromOffset(8, 6),
		SortOrder = Enum.SortOrder.LayoutOrder,
	}, grid)
	for i, d in DIFFICULTIES do
		diffButtons[d] = Ui.button(grid, Ui.t("DIFF_" .. string.upper(d), nil, d), { LayoutOrder = i, TextSize = 15 }, function()
			difficulty = d
			soloTouched = true
			refreshSolo()
		end)
	end
	Ui.label(soloContent, Ui.t("SOLO_UNRANKED"), {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.new(0, 0, 1, -(Ui.TAP + 14)),
		Size = UDim2.new(1, 0, 0, 20),
		TextSize = 13,
		TextColor3 = Ui.Theme.textDim,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	startSoloButton = Ui.button(soloContent, Ui.t("START_SOLO", nil, "Play solo"), {
		AnchorPoint = Vector2.new(0, 1),
		Position = UDim2.fromScale(0, 1),
		Size = UDim2.new(1, 0, 0, Ui.TAP + 8),
		BackgroundColor3 = Ui.Theme.good,
		TextSize = 20,
	}, function()
		ctx.Net.send(ctx.Net.Remotes.C2S.LobbyStartSolo, { ai = aiCount, difficulty = difficulty })
		ctx.Audio.play("ui_click")
	end)

	-- Compact view: slim side panel with the Matches / Solo accordion.
	sidePanel = Ui.panel(root, {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -16, 0, 10 + Ui.TAP + 8), -- moved left of the player list in relayout
		Size = UDim2.fromOffset(SIDE_W, 300),
		Visible = false,
	})
	Ui.padding(sidePanel, 10)
	local function sectionHead(name: string): (TextButton, (boolean) -> ())
		local b = Ui.button(sidePanel, "", {
			Size = UDim2.new(1, 0, 0, Ui.TAP),
			TextSize = 18,
			TextXAlignment = Enum.TextXAlignment.Left,
			TextTruncate = Enum.TextTruncate.AtEnd,
			TextWrapped = false,
			BackgroundColor3 = Ui.Theme.panelAlt,
			TextColor3 = Ui.Theme.text,
		}, function()
			toggleSection(name)
		end)
		-- Chevron (Frames, not ▸ / ▾ glyphs) in the left padding, 12 px from the edge.
		Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 36), PaddingRight = UDim.new(0, 8) }, b)
		local chev, set = Ui.chevron(b, Ui.Theme.text)
		chev.AnchorPoint = Vector2.new(0, 0.5)
		chev.Position = UDim2.new(0, -24, 0.5, 0)
		return b, set
	end
	matchesHead, setMatchesChevron = sectionHead("matches")
	soloHead, setSoloChevron = sectionHead("solo")

	-- Hidden / compact: "You are in Box n" + Leave, or the walk-onto-a-pad hint.
	statusBar = Ui.panel(root, { Size = UDim2.fromOffset(440, Ui.TAP + 12), Visible = false, ZIndex = 3 })
	statusLabel = Ui.label(statusBar, "", {
		Position = UDim2.fromOffset(14, 0),
		Size = UDim2.new(1, -(14 + 112), 1, 0),
		Font = Ui.FONT_BOLD,
		TextSize = 16,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	statusLeave = Ui.button(statusBar, Ui.t("LEAVE", nil, "Leave"), {
		AnchorPoint = Vector2.new(1, 0.5),
		Position = UDim2.new(1, -6, 0.5, 0),
		Size = UDim2.fromOffset(100, Ui.TAP),
		BackgroundColor3 = Ui.Theme.panelAlt,
		TextColor3 = Ui.Theme.text,
		TextSize = 15,
	}, function()
		ctx.Net.send(ctx.Net.Remotes.C2S.LobbyLeaveBox)
		ctx.Audio.play("ui_click")
	end)
	hintLabel = Ui.label(root, Ui.t("LOBBY_WALK_HINT"), {
		Size = UDim2.fromOffset(0, 40),
		AutomaticSize = Enum.AutomaticSize.X,
		BackgroundTransparency = 0.15,
		BackgroundColor3 = Ui.Theme.panel,
		Font = Ui.FONT_BOLD,
		TextSize = 17,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
		Visible = false,
		ZIndex = 3,
	})
	Ui.corner(hintLabel, 10)
	Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 14), PaddingRight = UDim.new(0, 14) }, hintLabel)

	toastList = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.fromOffset(600, 130), ZIndex = 4 }, root)
	toastLayout = Ui.list(toastList, false, 4, Enum.HorizontalAlignment.Center)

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

	-- [Track 11] replay the first-match tips (guarded: Tutorial may be missing).
	if ctx.Tutorial and type(ctx.Tutorial.replayNextMatch) == "function" then
		Ui.button(tutorial, Ui.t("LOBBY_TIPS_AGAIN", nil, "Show tips in my next match"), {
			AnchorPoint = Vector2.new(0, 1),
			Position = UDim2.fromScale(0, 1),
			Size = UDim2.new(1, -(180 + 8), 0, Ui.TAP),
			Variant = "secondary",
			TextSize = Ui.Type.body,
			ZIndex = 5,
		}, function()
			ctx.Tutorial.replayNextMatch()
			ctx.Audio.play("ui_click")
			LobbyUI.toast(Ui.t("LOBBY_TIPS_ON", nil, "Tips will show in your next match"), "good")
		end)
	end

	buildProfile()
	buildLeaderboards()
	refreshSolo()
	applyView()
	Ui.onLayout(function(L)
		relayout(L)
		updateChrome() -- the key hint "(M)" depends on touch vs keyboard
	end)

	-- M toggles the menu (not while typing in chat: gameProcessed is true there).
	UserInputService.InputBegan:Connect(function(input, gameProcessed)
		if not gameProcessed and gui.Enabled and input.KeyCode == MENU_KEY then
			toggleMenu()
		end
	end)

	local S = ctx.State
	S.on("lobby", function()
		if botsSent then
			-- The server has had our merged bot list; its LobbyState is the truth again.
			pendingBots = nil
			botsSent = false
		end
		refreshBoxes()
		refreshVisible()
		if gui.Enabled and not tutorial.Visible and Players.LocalPlayer:GetAttribute("TutorialSeen") ~= true and S.settings.tutorialSeen ~= true and tutPage == 1 then
			LobbyUI.openTutorial()
		end
	end)
	S.on("mode", refreshVisible)
	-- Server notices in the lobby (box joined / left / full, ...); the HUD shows them in matches.
	S.on("notify", function(n)
		if S.mode ~= "match" and S.lobby ~= nil and type(n) == "table" and type(n.key) == "string" then
			LobbyUI.toast(Ui.t(n.key, n.params), toastKind(n.key))
		end
	end)
	-- Profile summary (Track 9 payload = Progression.summary, remote added by Track 6). Net.on may
	-- wait for the remote, so it is connected off the start path; absent remote = no panel data.
	local summaryRemote = ctx.Net.Remotes.S2C.ProfileSummary
	if summaryRemote then
		task.spawn(function()
			ctx.Net.on(summaryRemote, onProfileSummary)
		end)
	end
	-- Leaderboards (D-LB-ALPHA): reply to LeaderboardRequest; absent remote = panel stays "Loading".
	local lbRemote = ctx.Net.Remotes.S2C.Leaderboards
	if lbRemote then
		task.spawn(function()
			ctx.Net.on(lbRemote, onLeaderboards)
		end)
	end
	-- The profile may arrive after the first LobbyState: close the tutorial for returning players.
	S.on("settings", function(settings)
		if type(settings) == "table" and settings.tutorialSeen == true and tutorial.Visible and tutPage == 1 then
			tutorial.Visible = false
		end
	end)
end

return LobbyUI
