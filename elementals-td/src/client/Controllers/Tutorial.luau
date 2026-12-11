-- [Track 11] First-match tips (onboarding). Short, contextual, skippable cards that appear while
-- a new player plays their first match: place the first tower, towers are the maze, row-drag,
-- the first wave, upgrade/sell, sending monsters for income, the next-wave panel and bosses,
-- inspecting opponents. Complements the lobby "How to play" pages (LobbyUI, Decision 58); there
-- is no sandbox (Decision 59), so the first real match is the teaching moment.
--
-- Rules:
--   * Never blocks play: the match never pauses, the card is small, sits in the free area beside
--     the board (PC: right edge, left of the attack shop; phone: left edge, away from the right
--     drawers) and closes on its own when the player does the thing or after a few seconds.
--   * "Got it" closes one tip; "Skip tips" turns them all off for good.
--   * Shown once per player. Persistence uses the profile setting `matchTipsSeen` (SaveSettings /
--     ProfileSettings) when the server supports it - see docs/alpha/11_onboarding.md, requests
--     to Track 6/9/10. Until then a fallback is used: tips run only when the profile said
--     tutorialSeen = false when it loaded on this server (a brand-new player; Studio test
--     profiles). The unknown key is never sent to a server that would reject it.
--   * Text: ASCII + emoji >= U+1F300 only (glyph rule); every string is a Locale key with an
--     English fallback (keys in the [Track 11] block of Locale/en.luau).
--
-- Public API (optional for other tracks):
--   Tutorial.isActive() -> boolean      tips are running in this match
--   Tutorial.skip()                     same as "Skip tips"
--   Tutorial.replayNextMatch()          show the tips again in the next match (e.g. from the
--                                       lobby "?" panel; see request to Track 4)
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Waves = require(Shared.Logic.Waves)

local Ui = require(script.Parent.Ui)

local Tutorial = {}

local SESSION_ATTR = "ETD_MatchTipsDone" -- this server session: tips finished or skipped
local TICK = 0.5 -- seconds between checks (no per-frame work)
local GAP = 3 -- seconds of quiet between two tips
local URGENT_AFTER = 3 -- an urgent tip may replace a regular one shown at least this long
local DECIDE_TIMEOUT = 20 -- seconds to wait for ProfileSettings before using the fallback
local CARD_W = 330
local CARD_W_COMPACT = 290
local ROW_BURST = 3 -- placements within ROW_WINDOW seconds count as a dragged row
local ROW_WINDOW = 1.2

type Tip = {
	id: string,
	urgent: boolean?,
	needsOpponents: boolean?,
	key: string, -- Locale key (touch variant: key .. "_TOUCH" when touchKey is set)
	touchKey: boolean?,
	fallback: string,
	fallbackTouch: string?,
	minShow: number,
	maxShow: number,
	trigger: () -> boolean,
	done: (() -> boolean)?, -- the player did it: close (after minShow) and never show again
	stale: (() -> boolean)?, -- the moment has passed: drop without showing
	always: boolean?, -- core lesson: shown even if the player already did it
}

local ctx: any
local gui: ScreenGui
local card: Frame
local cardW = 0
local wideTip = false -- phones: this tip did not fit below the alert pills at the normal width
local titleLabel: TextLabel
local bodyLabel: TextLabel
local cardScale: UIScale

-- Eligibility: nil = not decided yet.
local eligible: boolean? = nil
local serverSupportsKey = false -- ProfileSettings carried a boolean matchTipsSeen
local serverTipsSeen = false -- its value
local profileTutorialSeen: boolean? = nil -- tutorialSeen as first reported on this server
local settingsArrived = false

-- Per-match progress.
local running = false
local matchStartedAt = 0
local doneTips: { [string]: boolean } = {}
local current: Tip? = nil
local shownAt = 0
local quietUntil = 0
local shownCount = 0
local placed = 0
local recentPlaces: { number } = {}
local rowUsed = false
local upgradedOrSelected = false
local sentAttack = false
local shopOpened = false
local inspected = false
local incomingAt = -1
local lastPos: Vector2? = nil
local lastAnchor: Vector2? = nil

local function now(): number
	return os.clock()
end

local function S(): any
	return ctx.State
end

local function hasOpponents(): boolean
	return #S().opponents(false) > 0
end

local function isTouch(): boolean
	return Ui.layout.touch == true
end

-- ===== persistence =========================================================================

local function decideFromSettings()
	if Players.LocalPlayer:GetAttribute(SESSION_ATTR) == true then
		eligible = false
		return
	end
	if serverSupportsKey then
		eligible = not serverTipsSeen
		return
	end
	if settingsArrived and profileTutorialSeen ~= nil then
		-- Fallback until the server knows matchTipsSeen: brand-new profile on this server.
		eligible = profileTutorialSeen == false
	end
end

local function onSettings(p: any)
	if type(p) ~= "table" then
		return
	end
	if type(p.matchTipsSeen) == "boolean" then
		serverSupportsKey = true
		serverTipsSeen = p.matchTipsSeen
	end
	if not settingsArrived then
		settingsArrived = true
		if type(p.tutorialSeen) == "boolean" then
			profileTutorialSeen = p.tutorialSeen
		end
	end
	decideFromSettings()
end

local function markSeen()
	Players.LocalPlayer:SetAttribute(SESSION_ATTR, true)
	eligible = false
	if serverSupportsKey then
		serverTipsSeen = true
		-- Sent directly: Audio's debounced save only knows the original five keys. Only sent when
		-- the server advertised the key, so SecurityService never sees an unknown setting.
		ctx.Net.send(ctx.Net.Remotes.C2S.SaveSettings, { matchTipsSeen = true })
	end
end

-- ===== tips ================================================================================

local function isDone(id: string): boolean
	return doneTips[id] == true
end

local TIPS: { Tip } = {
	-- Urgent, moment-bound tips (checked first, may replace a regular tip).
	{
		id = "incoming",
		urgent = true,
		needsOpponents = true,
		key = "TIP_INCOMING",
		fallback = "An opponent sent monsters at you! They arrive in a few seconds - make sure your maze holds.",
		minShow = 4,
		maxShow = 9,
		trigger = function()
			return incomingAt >= 0 and now() - incomingAt < 4
		end,
	},
	{
		id = "boss",
		urgent = true,
		key = "TIP_BOSS",
		fallback = "Next wave is a BOSS! Bosses are tough and cost 5 or more lives if they escape. Upgrade towers along the path.",
		minShow = 5,
		maxShow = 12,
		trigger = function()
			local w = S().wave or 0
			return w >= 1 and Waves.isBossWave(w + 1)
		end,
	},
	{
		id = "wave",
		urgent = true,
		key = "TIP_WAVE",
		fallback = "The waves have started! Every kill pays gold. A new wave comes every 60 s, ready or not. Each monster that gets through costs lives.",
		minShow = 5,
		maxShow = 11,
		trigger = function()
			return (S().wave or 0) >= 1
		end,
		stale = function()
			return (S().wave or 0) >= 3
		end,
	},
	-- Regular tips, in order (each waits for the one before).
	{
		id = "build",
		key = "TIP_BUILD",
		touchKey = true,
		fallback = "Pick an element at the bottom (or press 1-4), then click a cell on your board to build a tower. You start with gold for 10 towers.",
		fallbackTouch = "Tap an element at the bottom, then tap a cell on your board to build a tower (tap it again to confirm if asked). You start with gold for 10 towers.",
		minShow = 2,
		maxShow = 40,
		trigger = function()
			return true
		end,
		done = function()
			return placed >= 1
		end,
	},
	{
		id = "maze",
		key = "TIP_MAZE",
		fallback = "Towers ARE the maze. Monsters walk the shortest path from the top gap to the bottom gap - make it long! You can never block it completely.",
		minShow = 7,
		maxShow = 18,
		always = true,
		trigger = function()
			return placed >= 1
		end,
		done = function()
			return placed >= 8
		end,
	},
	{
		id = "row",
		key = "TIP_ROW",
		touchKey = true,
		fallback = "Faster: hold the mouse button and drag to build a whole row of towers at once.",
		fallbackTouch = "Faster: turn on Row, then drag one finger to build a whole row. Two fingers move the camera.",
		minShow = 3,
		maxShow = 16,
		trigger = function()
			return placed >= 2
		end,
		done = function()
			return rowUsed
		end,
	},
	{
		id = "upgrade",
		key = "TIP_UPGRADE",
		touchKey = true,
		fallback = "Stop building (X or Esc), then click one of your towers to upgrade it (stronger, same spot) or sell it (75% back).",
		fallbackTouch = "Stop building (X), then tap one of your towers to upgrade it (stronger, same spot) or sell it (75% back).",
		minShow = 3,
		maxShow = 18,
		trigger = function()
			return (S().wave or 0) >= 1 and placed >= 1 and isDone("wave")
		end,
		done = function()
			return upgradedOrSelected
		end,
	},
	{
		id = "send",
		needsOpponents = true,
		key = "TIP_SEND",
		fallback = "Open Attack (👾) to send monsters to one opponent or to all. Every monster you send raises your income for the rest of the match.",
		minShow = 4,
		maxShow = 20,
		trigger = function()
			return (S().wave or 0) >= 1
		end,
		done = function()
			return sentAttack or shopOpened -- opening the shop is enough; sending is a choice
		end,
	},
	{
		id = "next",
		key = "TIP_NEXT_WAVES",
		fallback = "Next wave (🌊) shows the monsters that are coming and what they are weak to. Build the right element before they arrive.",
		minShow = 6,
		maxShow = 14,
		trigger = function()
			return (S().wave or 0) >= 2
		end,
	},
	{
		id = "inspect",
		needsOpponents = true,
		key = "TIP_INSPECT",
		fallback = "Open Players (👥) and pick an opponent to watch their maze and see their lives. My maze (🏠) brings you back.",
		minShow = 4,
		maxShow = 18,
		trigger = function()
			return (S().wave or 0) >= 3
		end,
		done = function()
			return inspected
		end,
	},
	{
		id = "final",
		key = "TIP_FINAL",
		fallback = "That's the basics! Build, upgrade or attack - the last player standing wins. Good luck!",
		minShow = 4,
		maxShow = 9,
		always = true,
		trigger = function()
			-- After the first boss warning (wave 4), so the whole first stretch is covered.
			return isDone("boss") or (S().wave or 0) >= 5
		end,
	},
}

local REGULAR_ORDER: { string } = {}
for _, tip in TIPS do
	if not tip.urgent then
		table.insert(REGULAR_ORDER, tip.id)
	end
end

local function applicable(tip: Tip): boolean
	return not (tip.needsOpponents and not hasOpponents())
end

-- A regular tip waits until every regular tip before it is done (or not applicable).
local function previousDone(tip: Tip): boolean
	for _, t in TIPS do
		if t == tip then
			return true
		end
		if not t.urgent and applicable(t) and not isDone(t.id) then
			return false
		end
	end
	return true
end

local function tipText(tip: Tip): string
	if tip.touchKey and isTouch() then
		return Ui.t(tip.key .. "_TOUCH", nil, tip.fallbackTouch or tip.fallback)
	end
	return Ui.t(tip.key, nil, tip.fallback)
end

-- ===== card ================================================================================

-- Card height in design px (AutomaticSize Y; 0 before the first render).
local function cardHeight(): number
	local s = math.max(0.01, Ui.layout.scale)
	return if card then card.AbsoluteSize.Y / s else 0
end

local function placeCard()
	if not card then
		return
	end
	local L = Ui.layout
	local left, top, right, bottom = 0, 70, L.width, L.height - 128
	local Hud = ctx.Hud
	if Hud and type(Hud.freeRect) == "function" then
		local ok, l, t, r, b = pcall(Hud.freeRect)
		if ok then
			left, top, right, bottom = l, t, r, b
		end
	end
	local freeTop = top
	-- Responsive pass: also stay below the alert pills (boss countdown, incoming attack).
	if Hud and type(Hud.panelArea) == "function" then
		local ok, _, t = pcall(Hud.panelArea, false)
		if ok and type(t) == "number" then
			top = math.max(top, t)
		end
	end
	-- PC: never under the Roblox player list (top right).
	right = math.min(right, L.width - (L.playerListW or 0))
	-- ... and above an open tower panel / monster card. If there is no room for that (short
	-- phones), the card waits hidden until the panel closes instead of covering its buttons.
	local hidden = false
	if Hud and type(Hud.bottomInUse) == "function" then
		local ok, used = pcall(Hud.bottomInUse)
		if ok and type(used) == "number" and used > (Hud.BOTTOM or 128) + 1 then
			if L.height - used - top >= cardHeight() + 8 then
				bottom = math.min(bottom, L.height - used - 8)
			else
				hidden = true
			end
		end
	end
	if current and card.Visible == hidden then
		card.Visible = not hidden
	end
	local freeW = right - left
	local w: number
	local x: number
	local anchorX: number
	if L.compact then
		-- Phone: the HUD drawers open on the right, so the card stays left. Wider on landscape
		-- phones (fewer lines, so it fits the short free height).
		-- A tip that is too tall for the room below the alert pills (boss next) gets a wider
		-- card (fewer lines) for as long as it shows; latched so the width cannot oscillate.
		local h0 = cardHeight()
		if not wideTip and h0 > 0 and h0 > bottom - top - 8 then
			wideTip = true
		end
		w = math.min(math.max(CARD_W_COMPACT, math.floor(freeW * 0.45)), if wideTip then 560 else 420, freeW - 16)
		x = math.max(8, left + 8)
		anchorX = 0
	else
		w = math.min(CARD_W, freeW - 16)
		x = math.max(left + w + 16, right - 8)
		anchorX = 1
	end
	w = math.max(200, w)
	if w ~= cardW then
		cardW = w
		card.Size = UDim2.fromOffset(w, 0)
	end
	-- Vertically around 42 % of the free height, clamped so the card never reaches the status
	-- bar / alerts above (it may cover the board bottom on very short screens). If it does not
	-- fit below the alert pills, it may rise beside / under them (the pills draw on top) rather
	-- than cover the build bar; never above the status bar / boss banner.
	local h = cardHeight()
	local midY = top + (bottom - top) * 0.42
	local y = math.floor(math.max(top + 4, math.min(midY - h / 2, bottom - h)))
	if y + h > bottom then
		y = math.floor(math.max(freeTop + 4, bottom - h))
	end
	-- Phones with the boss banner and alerts up: still no room above the build bar. Wait hidden
	-- (the tip's clock pauses, see step) instead of covering the bar.
	if L.compact and current and h > 0 and y + h > bottom + 2 then
		card.Visible = false
		return
	end
	local pos = Vector2.new(x, y)
	local anchor = Vector2.new(anchorX, 0)
	if pos ~= lastPos or anchor ~= lastAnchor then
		lastPos = pos
		lastAnchor = anchor
		card.AnchorPoint = anchor
		card.Position = UDim2.fromOffset(pos.X, pos.Y)
	end
end

local function hideCard()
	current = nil
	quietUntil = now() + GAP
	if card then
		card.Visible = false
	end
end

local function stopMatch()
	running = false
	hideCard()
end

-- Closes the current tip for good ("Got it", done, or timed out). The last tip ends the tips.
local function finishCurrent()
	local tip = current
	if tip then
		doneTips[tip.id] = true
	end
	hideCard()
	if tip and tip.id == "final" then
		stopMatch()
		markSeen()
	end
end

local function showTip(tip: Tip)
	current = tip
	shownAt = now()
	shownCount += 1
	titleLabel.Text = "💡 " .. Ui.t("TIP_TITLE", nil, "Tip")
	bodyLabel.Text = tipText(tip)
	lastPos = nil
	wideTip = false
	card.Visible = true
	placeCard() -- may keep it hidden while a bottom panel needs the space (short phones)
	cardScale.Scale = 0.9
	TweenService:Create(cardScale, TweenInfo.new(0.18, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end

local function skipAll()
	for _, tip in TIPS do
		doneTips[tip.id] = true
	end
	stopMatch()
	markSeen()
end

-- ===== loop ================================================================================

local function canShowNow(): boolean
	local st = S()
	return st.inMatch() and not st.eliminated and st.results == nil and st.mySlot() ~= nil
end

local function step()
	if not running then
		return
	end
	if eligible == nil and now() - matchStartedAt > DECIDE_TIMEOUT then
		-- ProfileSettings never arrived (DataStore down): only a player who finished the lobby
		-- tutorial on this very server (Studio, in-process match) counts as new.
		eligible = Players.LocalPlayer:GetAttribute("TutorialSeen") == true
			and Players.LocalPlayer:GetAttribute(SESSION_ATTR) ~= true
	end
	if eligible ~= true then
		if eligible == false then
			stopMatch()
		end
		return
	end
	if not canShowNow() then
		hideCard()
		return
	end
	-- Side observations that have no event.
	local st = S()
	if st.viewing ~= nil then
		inspected = true
	end
	if st.rowMode then
		rowUsed = true
	end
	local Hud = ctx.Hud
	if Hud and type(Hud.isPanelVisible) == "function" and Hud.isPanelVisible("shop") then
		shopOpened = true
	end

	local t = now()
	local tip = current
	if tip then
		if not card.Visible then
			shownAt += TICK -- waiting hidden for room: does not count towards maxShow
		end
		local elapsed = t - shownAt
		local didIt = tip.done ~= nil and tip.done()
		if (didIt and elapsed >= tip.minShow) or elapsed >= tip.maxShow then
			finishCurrent()
			return
		end
		placeCard()
		if tip.urgent or elapsed < URGENT_AFTER then
			return
		end
		-- An urgent moment (wave, boss, attack) may replace a regular tip; that tip comes back.
		for _, u in TIPS do
			if u.urgent and not isDone(u.id) and applicable(u) and u.trigger() then
				hideCard()
				quietUntil = t
				break
			end
		end
		if current then
			return
		end
	end
	if t < quietUntil then
		return
	end
	for _, cand in TIPS do
		if not isDone(cand.id) then
			if not applicable(cand) or (cand.stale and cand.stale()) then
				doneTips[cand.id] = true
			elseif not cand.always and cand.done and cand.done() then
				doneTips[cand.id] = true -- already did it before the tip came up
			elseif (cand.urgent or previousDone(cand)) and cand.trigger() then
				showTip(cand)
				return
			end
		end
	end
end

local function resetMatch()
	table.clear(doneTips)
	table.clear(recentPlaces)
	current = nil
	shownCount = 0
	placed = 0
	rowUsed = false
	upgradedOrSelected = false
	sentAttack = false
	shopOpened = false
	inspected = false
	incomingAt = -1
	-- Rejoin: towers already on the board count as placed.
	local mine = S().you and S().towers[S().you]
	if type(mine) == "table" then
		for _ in mine do
			placed += 1
		end
	end
	matchStartedAt = now()
	quietUntil = now() + 2 -- let the HUD settle first
end

local function onEvent(ev: any)
	if not running or type(ev) ~= "table" then
		return
	end
	local st = S()
	local t = ev.t
	if t == "towerPlaced" and ev.owner == st.you then
		placed += 1
		local tnow = now()
		table.insert(recentPlaces, tnow)
		while #recentPlaces > 0 and tnow - recentPlaces[1] > ROW_WINDOW do
			table.remove(recentPlaces, 1)
		end
		if #recentPlaces >= ROW_BURST then
			rowUsed = true
		end
	elseif t == "towerUpgraded" and ev.owner == st.you then
		upgradedOrSelected = true
	elseif t == "towerSold" and ev.owner == st.you then
		upgradedOrSelected = true
	elseif t == "attackSent" then
		sentAttack = true
	elseif t == "incomingAttack" then
		incomingAt = now()
	end
end

-- ===== public ==============================================================================

function Tutorial.isActive(): boolean
	return running and eligible == true
end

function Tutorial.skip()
	skipAll()
end

-- Shows the tips again in the next match (this session; persisted when the server supports it).
function Tutorial.replayNextMatch()
	Players.LocalPlayer:SetAttribute(SESSION_ATTR, nil)
	if serverSupportsKey then
		serverTipsSeen = false
		ctx.Net.send(ctx.Net.Remotes.C2S.SaveSettings, { matchTipsSeen = false })
		eligible = true
	else
		eligible = true
		profileTutorialSeen = false
	end
end

function Tutorial.start(c)
	ctx = c
	local root: Frame
	gui, root = Ui.screen("ETD_Tips", Ui.Layer.tips)
	gui.Enabled = false

	card = Ui.panel(root, {
		Name = "TipCard",
		Active = true, -- clicks on the card never reach the board below
		Size = UDim2.fromOffset(CARD_W, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		Visible = false,
	})
	cardScale = Ui.make("UIScale", { Scale = 1 }, card)
	-- Accent outline so the card reads as "help", not as game state.
	local outline = card:FindFirstChildOfClass("UIStroke")
	if outline then
		outline.Color = Ui.Theme.accent
		outline.Thickness = 2
	end
	Ui.padding(card, 12)
	Ui.list(card, false, 8)
	titleLabel = Ui.fitText(Ui.label(card, "", {
		Size = UDim2.new(1, 0, 0, 20),
		Font = Ui.FONT_BOLD,
		TextSize = 15,
		TextColor3 = Ui.Theme.accent,
		TextWrapped = false,
		LayoutOrder = 1,
	}))
	bodyLabel = Ui.fitText(Ui.label(card, "", {
		Size = UDim2.new(1, 0, 0, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		TextSize = 17,
		TextYAlignment = Enum.TextYAlignment.Top,
		LayoutOrder = 2,
	}))
	local buttons = Ui.make("Frame", {
		BackgroundTransparency = 1,
		Size = UDim2.new(1, 0, 0, Ui.TAP),
		LayoutOrder = 3,
	}, card)
	Ui.fitText(Ui.button(buttons, Ui.t("TIP_SKIP_ALL", nil, "Skip tips"), {
		Size = UDim2.new(0.45, -4, 1, 0),
		BackgroundColor3 = Ui.Theme.panelAlt,
		TextColor3 = Ui.Theme.textDim,
		TextSize = 15,
	}, skipAll))
	Ui.fitText(Ui.button(buttons, Ui.t("TIP_GOT_IT", nil, "Got it"), {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.new(0.55, -4, 1, 0),
		TextSize = 17,
	}, finishCurrent))

	Ui.onLayout(function()
		lastPos = nil
		titleLabel.Size = UDim2.new(1, 0, 0, Ui.textSize(15) + 4)
		if current then
			placeCard()
		end
	end)
	-- The card's height is only known after it rendered (AutomaticSize): re-clamp then, and
	-- whenever the HUD regions move (drawer, boss banner).
	card:GetPropertyChangedSignal("AbsoluteSize"):Connect(function()
		if current then
			placeCard()
		end
	end)
	if ctx.Hud and type(ctx.Hud.onRegionsChanged) == "function" then
		ctx.Hud.onRegionsChanged(function()
			if current then
				placeCard()
			end
		end)
	end

	local st = S()
	st.on("settings", onSettings)
	-- Belt and braces: State mirrors only keys it knows, so also read the raw payload.
	ctx.Net.on(ctx.Net.Remotes.S2C.ProfileSettings, onSettings)

	st.on("init", function()
		decideFromSettings()
		if eligible == false then
			return
		end
		resetMatch()
		running = true
		gui.Enabled = true
	end)
	st.on("mode", function(mode)
		if mode ~= "match" then
			stopMatch()
			gui.Enabled = false
		end
	end)
	st.on("event", onEvent)
	st.on("selection", function(sel)
		if running and sel ~= nil then
			upgradedOrSelected = true
		end
	end)
	st.on("results", function()
		-- A player who got through the core of a match has seen enough; an early leaver gets
		-- the tips again next match.
		if running and eligible == true and ((st.wave or 0) >= 3 or shownCount >= 5) then
			markSeen()
		end
		stopMatch()
	end)

	task.spawn(function()
		while true do
			if running then
				local ok, err = pcall(step)
				if not ok then
					warn("[Tutorial] " .. tostring(err))
					stopMatch()
				end
			end
			task.wait(TICK)
		end
	end)
end

return Tutorial
