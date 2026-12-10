-- Match HUD: top bar (gold, income, lives, wave, timer), boss banner, discreet incoming-attack
-- indicator, reconnect notices, toasts, and the dock that lays out the side panels without
-- overlaps (PC: players + next wave pinned left, shop right; phone: one right drawer at a time).
--
-- Playtest 1 (9 Dec): every top-bar number has an icon + caption (also on compact screens), the
-- wave timer is its own chip, and on wide screens the bar and the left dock start right of /
-- below the default chat window (Ui.layout.chatRight / chatBottom) instead of under it. The boss
-- HP banner (BossBar) sits below the bar; Hud.setTopStackOffset pushes the pills below it.
--
-- Playtest 2 (10 Dec): on wide screens the bar and the shop dock end left of the Roblox player
-- list (Ui.layout.playerListW), so its top-right buttons are not covered by it.
--
-- Alpha style pass (Track 4): shared tokens/toasts from Ui; the boss pill counts down to the boss
-- wave; the incoming-attack pill pulses (text unchanged - Decision 40: never type or count);
-- lives turn amber at <= 25 and red at <= 10; PC shortcuts P (players), N (next waves),
-- T (attack panel) with key badges on the bar buttons; text is only written when it changes.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Ui = require(script.Parent.Ui)

local Hud = {}

Hud.TOP_H = 56
Hud.TOP = 6 + 56 + 8 -- first free y below the top bar
Hud.BOTTOM = 128 -- reserved at the bottom for the tower menu

local ctx: any
local gui: ScreenGui
local root: Frame
local chips: { [string]: TextLabel } = {}
local captions: { TextLabel } = {}
local captionKeys: { [TextLabel]: string } = {}
local timerCaption: TextLabel
local topBar: Frame
local barLeft: Frame
local barRight: Frame
local topStackOffset = 0 -- height of the boss banner below the bar (0 = hidden)
local bossPill: TextLabel
local banner: TextLabel
local attackPill: TextLabel
local noticeList: Frame
local toastList: Frame
local attackUntil = 0
local attackPulse: Tween? = nil
local bossNext = false -- the next wave is a boss wave (boss pill counts down)
local disconnected: { [string]: { name: string, deadline: number, label: TextLabel } } = {}

-- ===== dock ==============================================================================

local docked: { [string]: Frame } = {}
local visible: { [string]: boolean } = { players = true, wave = true, shop = false }
local dockButtons: { [string]: TextButton } = {}
local barLabels: { { button: TextButton, full: string, short: string } } = {}

-- First free y on the left side (below the chat window on wide screens).
local function leftTop(): number
	local L = Ui.layout
	if L.chatRight > 0 and L.chatBottom > Hud.TOP then
		return L.chatBottom + 8
	end
	return Hud.TOP
end

-- Widest bottom bar on compact screens (TowerMenu: 4 x 88 element buttons + Row + X + gaps +
-- padding). A phone drawer may reach the screen bottom when this fits to its left.
local COMPACT_BAR_W = 548
local bottomCentre = -1 -- design-px x the bottom-centre UI centres on (-1 = not laid out yet)
local bottomListeners: { (number) -> () } = {}

local function setBottomCentre(x: number)
	if x ~= bottomCentre then
		bottomCentre = x
		for _, fn in bottomListeners do
			task.spawn(fn, x)
		end
	end
end

local function layoutDock()
	local L = Ui.layout
	local top = Hud.TOP
	local avail = L.height - top - Hud.BOTTOM
	local centre = L.width / 2
	if L.compact then
		-- Phone: one right-hand drawer at a time. Alpha UX: when the build bar fits left of the
		-- drawer, the drawer runs to the screen bottom (about 1.5x the rows) and the bottom-centre
		-- UI (build bar, tower panel, monster card, toasts) centres in the area left of it.
		local w = math.min(340, L.width * 0.48)
		local left = L.width - 8 - w
		local open = false
		if ctx.State.inMatch() then
			for name in docked do
				if visible[name] then
					open = true
				end
			end
		end
		local tall = open and left - 16 >= COMPACT_BAR_W
		local h = if tall then L.height - top - 8 else avail
		for _, f in docked do
			f.Position = UDim2.fromOffset(left, top)
			f.Size = UDim2.fromOffset(w, h)
		end
		if tall then
			centre = left / 2
		end
	else
		local w = 290
		local lt = leftTop()
		local leftAvail = math.max(160, L.height - lt - Hud.BOTTOM)
		local playersH = math.floor(leftAvail * 0.45)
		if docked.players then
			docked.players.Position = UDim2.fromOffset(8, lt)
			docked.players.Size = UDim2.fromOffset(w, if visible.wave then playersH else leftAvail)
		end
		if docked.wave then
			local y = if visible.players then lt + playersH + 8 else lt
			docked.wave.Position = UDim2.fromOffset(8, y)
			docked.wave.Size = UDim2.fromOffset(w, if visible.players then leftAvail - playersH - 8 else leftAvail)
		end
		if docked.shop then
			local sw = 340
			docked.shop.Position = UDim2.fromOffset(L.width - 8 - (L.playerListW or 0) - sw, top)
			docked.shop.Size = UDim2.fromOffset(sw, avail)
		end
	end
	setBottomCentre(centre)
	if toastList then
		toastList.Position = UDim2.new(0, centre, 1, -(Hud.BOTTOM + 190))
	end
	local inMatch = ctx.State.inMatch()
	for name, f in docked do
		f.Visible = inMatch and visible[name] == true
		local b = dockButtons[name]
		if b then
			Ui.setSelected(b, visible[name] == true)
		end
	end
end

-- x (design px) the bottom-centre UI should centre on; fn runs now and whenever it changes
-- (compact drawer opened / closed, layout change).
function Hud.onBottomCentre(fn: (number) -> ())
	table.insert(bottomListeners, fn)
	fn(if bottomCentre >= 0 then bottomCentre else Ui.layout.width / 2)
end

-- Panels call this once; Hud owns their position/size/visibility.
function Hud.dock(name: string, frame: Frame)
	docked[name] = frame
	frame.Parent = root
	layoutDock()
end

function Hud.showPanel(name: string, show: boolean?)
	local on = if show == nil then not visible[name] else show
	if on and Ui.layout.compact then
		for other in visible do
			visible[other] = false
		end
	end
	visible[name] = on
	layoutDock()
end

function Hud.isPanelVisible(name: string): boolean
	return visible[name] == true and docked[name] ~= nil and docked[name].Visible
end

-- Screen area (design px) not covered by the HUD: the camera centres the own board in it.
function Hud.freeRect(): (number, number, number, number)
	local L = Ui.layout
	local left, right = 0, L.width
	if L.compact then
		-- Phone: an open right-hand drawer covers the right side (same width as layoutDock).
		for name in docked do
			if Hud.isPanelVisible(name) then
				right = L.width - 8 - math.min(340, L.width * 0.48)
				break
			end
		end
	else
		if Hud.isPanelVisible("players") or Hud.isPanelVisible("wave") then
			left = 8 + 290
		end
		if Hud.isPanelVisible("shop") then
			right = L.width - 8 - (L.playerListW or 0) - 340
		end
	end
	return left, Hud.TOP + topStackOffset, right, L.height - Hud.BOTTOM
end

local bossPillRef: TextLabel? = nil
local attackPillRef: TextLabel? = nil
local noticeRef: Frame? = nil

-- The boss HP banner reports its height; the boss/attack pills and notices move below it.
function Hud.setTopStackOffset(h: number)
	topStackOffset = h
	if bossPillRef then
		bossPillRef.Position = UDim2.new(0.5, 0, 0, Hud.TOP + h)
	end
	if attackPillRef then
		attackPillRef.Position = UDim2.new(0.5, 0, 0, Hud.TOP + h + 36)
	end
	if noticeRef then
		noticeRef.Position = UDim2.new(0.5, 0, 0, Hud.TOP + h + 72)
	end
end

-- ===== toasts / banners ==================================================================

function Hud.toast(text: string, kind: string?)
	Ui.toast(toastList, text, kind)
end

-- Toast with one action button (e.g. "Watch" after sending an attack). Stays `seconds` (6).
function Hud.actionToast(text: string, buttonText: string, onClick: () -> (), seconds: number?)
	local row = Ui.make("Frame", {
		Size = UDim2.fromOffset(0, Ui.TAP),
		AutomaticSize = Enum.AutomaticSize.X,
		BackgroundTransparency = 0.04,
		BackgroundColor3 = Ui.Theme.panel,
		LayoutOrder = os.clock() * 1000 // 1,
		Active = true,
	}, toastList)
	Ui.corner(row, Ui.Radius.md)
	Ui.stroke(row, Ui.Theme.good, 1)
	Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 14), PaddingRight = UDim.new(0, 6) }, row)
	Ui.list(row, true, 10)
	Ui.label(row, text, {
		Size = UDim2.fromOffset(0, Ui.TAP),
		AutomaticSize = Enum.AutomaticSize.X,
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.button,
		TextColor3 = Ui.Theme.good,
		TextWrapped = false,
		LayoutOrder = 1,
	})
	Ui.button(row, buttonText, {
		Size = UDim2.fromOffset(110, Ui.TAP - 8),
		TextSize = Ui.Type.label,
		LayoutOrder = 2,
	}, function()
		onClick()
		if row.Parent then
			row:Destroy()
		end
	end)
	task.delay(seconds or 6, function()
		if row.Parent then
			row:Destroy()
		end
	end)
end

function Hud.banner(text: string, color: Color3?, seconds: number?)
	banner.Text = text
	banner.TextColor3 = color or Ui.Theme.text
	banner.Visible = true
	local token = os.clock()
	banner:SetAttribute("Token", token)
	task.delay(seconds or 2.5, function()
		if banner:GetAttribute("Token") == token then
			banner.Visible = false
		end
	end)
end

-- ===== top bar ===========================================================================

-- Emoji with default emoji presentation only (U+1F300+); BMP symbols such as ❤ ⏱ ⚔ ⚠ ⚙ may fall
-- back to the game font and render as empty boxes (playtest 2).
local CHIP_ICON = { gold = "💰", income = "📈", lives = "💖", wave = "🌊", timer = "🕒" }
-- Short captions for compact screens (existing one-word keys).
local CHIP_SHORT = { gold = "GOLD", income = "INCOME", lives = "LIVES", wave = "WAVE" }

local function chip(parent: Instance, key: string, captionKey: string, color: Color3, order: number, width: number?)
	local f = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.fromOffset(width or 92, Hud.TOP_H - 8), LayoutOrder = order }, parent)
	local cap = Ui.label(f, CHIP_ICON[key] .. " " .. Ui.t(captionKey), {
		Size = UDim2.new(1, 0, 0, 16),
		TextSize = Ui.Type.small,
		TextColor3 = Ui.Theme.textDim,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextWrapped = false,
		TextScaled = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	table.insert(captions, cap)
	captionKeys[cap] = key
	chips[key] = Ui.label(f, "0", {
		Size = UDim2.new(1, 0, 1, -16),
		Position = UDim2.fromOffset(0, 16),
		Font = Ui.FONT_BOLD,
		TextSize = 22,
		TextColor3 = color,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	return f
end

local function setText(l: TextLabel, text: string)
	if l.Text ~= text then
		l.Text = text
	end
end

local function updateTimer()
	local S = ctx.State
	local s = math.ceil(S.timeToNextWave())
	local timerText = Ui.t(if S.wave == 0 then "HUD_FIRST_WAVE" else "HUD_NEXT_WAVE")
	setText(timerCaption, if Ui.layout.compact then timerText else CHIP_ICON.timer .. " " .. timerText)
	local t = Ui.formatTime(s)
	if chips.timer.Text ~= t then
		chips.timer.Text = t
		chips.timer.TextColor3 = if s <= 5 then Ui.Theme.bad else Ui.Theme.text
	end
	if bossNext then
		setText(bossPill, Ui.t("HUD_BOSS_IN", { t = t }, "BOSS WAVE in {t}"))
	end
	local attackOn = os.clock() < attackUntil
	if attackPill.Visible ~= attackOn then
		attackPill.Visible = attackOn
	end
	for id, d in disconnected do
		local left = math.max(0, math.ceil(d.deadline - os.clock()))
		setText(d.label, Ui.t("RECONNECTING", { name = d.name, s = left }))
		if left <= 0 then
			d.label:Destroy()
			disconnected[id] = nil
		end
	end
end

local function updateStats()
	local S = ctx.State
	local p = S.private
	local lives = p.lives or 0
	setText(chips.gold, Ui.formatNumber(p.gold or 0))
	setText(chips.income, "+" .. Ui.formatNumber(p.income or 0))
	setText(chips.lives, tostring(lives))
	chips.lives.TextColor3 = if lives <= 10 then Ui.Theme.bad elseif lives <= 25 then Ui.Theme.alertText else Ui.Theme.text
	setText(chips.wave, tostring(S.wave))
	local boss = false
	for _, g in S.nextWave do
		if g.isBoss then
			boss = true
		end
	end
	bossNext = boss
	bossPill.Visible = boss
	ctx.Audio.setLowLives(lives > 0 and lives <= 10)
end

local function playerName(id: string?): string
	local p = id and ctx.State.players[id]
	return if p then p.name else tostring(id)
end

local function onEvent(ev: any)
	local S = ctx.State
	if ev.t == "waveStarted" then
		if ev.isBoss then
			Hud.banner(Ui.t("BOSS_WAVE"), Ui.Theme.bad, 3)
		else
			Hud.banner(Ui.t("WAVE") .. " " .. tostring(ev.wave), Ui.Theme.text, 1.6)
		end
		ctx.Audio.onWaveStarted(ev.isBoss == true)
	elseif ev.t == "incomingAttack" then
		-- Decision 40: discreet warning only, never type or count.
		attackUntil = os.clock() + 6
		attackPill.Visible = true
		if attackPulse then
			attackPulse:Cancel()
			attackPill.BackgroundColor3 = Ui.Theme.alertBg
			attackPulse:Play()
		end
		ctx.Audio.play("attack_incoming")
	elseif ev.t == "attackSent" then
		-- Playtest 1: tell the sender when and where the monsters arrive, with a "Watch" button
		-- that inspects the target board (same path as tapping the opponent in the players panel).
		local def = Config.monsterById[ev.typeId]
		local name = def and def.name or tostring(ev.typeId)
		local watchId: string? = nil
		if type(ev.targets) == "table" then
			for _, id in ev.targets do
				local p = S.players[id]
				if id ~= S.you and not (p and p.eliminated) then
					watchId = id
					break
				end
			end
		end
		local text = Ui.t("ATTACK_ARRIVES", { n = ev.quantity, name = name, s = Config.Economy.transportSeconds })
		if watchId and ctx.OpponentPanel and ctx.OpponentPanel.inspect then
			local target = watchId
			Hud.actionToast(text, Ui.t("WATCH"), function()
				ctx.OpponentPanel.inspect(target)
			end, Config.Economy.transportSeconds + 3)
		else
			Hud.toast(text, "good")
		end
		ctx.Audio.play("attack_sent")
	elseif ev.t == "waveCleared" and (ev.bonus or 0) > 0 then
		Hud.toast(Ui.t("WAVE_CLEAR_BONUS", { bonus = ev.bonus }, "Wave cleared: +{bonus} gold"), "good")
	elseif ev.t == "monsterLeaked" then
		ctx.Audio.play("leak")
	elseif ev.t == "playerDisconnected" and ev.player ~= S.you then
		local old = disconnected[ev.player]
		if old then
			old.label:Destroy()
		end
		disconnected[ev.player] = {
			name = playerName(ev.player),
			deadline = os.clock() + (ev.graceSeconds or Config.Match.reconnectSeconds),
			label = Ui.label(noticeList, "", { Size = UDim2.fromOffset(360, 22), TextSize = Ui.Type.body, TextColor3 = Ui.Theme.textDim, TextXAlignment = Enum.TextXAlignment.Center }),
		}
	elseif ev.t == "playerReconnected" or ev.t == "playerEliminated" then
		local d = disconnected[ev.player]
		if d then
			d.label:Destroy()
			disconnected[ev.player] = nil
		end
		if ev.t == "playerEliminated" and ev.player ~= S.you then
			Hud.toast(Ui.t("PLAYER_ELIMINATED", { name = playerName(ev.player) }, "{name} was eliminated"))
		end
	end
end

function Hud.start(c)
	ctx = c
	gui, root = Ui.screen("ETD_Hud", 2)
	gui.Enabled = false

	local bar = Ui.panel(root, {
		Position = UDim2.fromOffset(8, 6),
		Size = UDim2.new(1, -16, 0, Hud.TOP_H),
	})
	topBar = bar
	Ui.padding(bar, 4)
	local left = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 1, 0) }, bar)
	barLeft = left
	Ui.list(left, true, 4)
	chip(left, "gold", "HUD_GOLD", Ui.Theme.goldText, 1, 88)
	chip(left, "income", "HUD_INCOME", Ui.Theme.good, 2, 100)
	chip(left, "lives", "HUD_LIVES", Ui.Theme.text, 3, 80)
	chip(left, "wave", "HUD_WAVE", Ui.Theme.text, 4, 72)
	chip(left, "timer", "HUD_NEXT_WAVE", Ui.Theme.text, 5, 104)
	timerCaption = captions[#captions]

	local right = Ui.make("Frame", {
		BackgroundTransparency = 1,
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.new(0, 0, 1, 0),
		AutomaticSize = Enum.AutomaticSize.X,
	}, bar)
	barRight = right
	Ui.list(right, true, 6, Enum.HorizontalAlignment.Right)
	local function barButton(text: string, order: number, onClick: () -> ()): TextButton
		return Ui.button(right, text, {
			Size = UDim2.fromOffset(0, Hud.TOP_H - 8),
			AutomaticSize = Enum.AutomaticSize.X,
			TextSize = Ui.Type.body + 1,
			LayoutOrder = order,
			Variant = "secondary",
		}, onClick)
	end
	-- Full label on PC, short symbol on phones so the bar never overflows.
	local function pad(b: TextButton, short: string)
		Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 12), PaddingRight = UDim.new(0, 12) }, b)
		Ui.make("UISizeConstraint", { MinSize = Vector2.new(Hud.TOP_H - 8, Hud.TOP_H - 8) }, b)
		table.insert(barLabels, { button = b, full = b.Text, short = short })
		return b
	end
	dockButtons.players = pad(barButton(Ui.t("PLAYERS", nil, "Players"), 1, function()
		Hud.showPanel("players")
	end), "👥")
	dockButtons.wave = pad(barButton(Ui.t("NEXT_WAVE", nil, "Next wave"), 2, function()
		Hud.showPanel("wave")
	end), "🌊")
	dockButtons.shop = pad(barButton(Ui.t("ATTACK", nil, "Attack"), 3, function()
		Hud.showPanel("shop")
	end), "👾")
	local mazeButton = pad(barButton(Ui.t("MY_MAZE"), 4, function()
		ctx.CameraController.focusMine()
		ctx.Net.command({ type = "view", target = ctx.State.you })
	end), "🏠")
	-- PC shortcuts (badges hidden on touch). Space / Home = My maze is handled by the camera.
	Ui.keyHint(dockButtons.players, "P")
	Ui.keyHint(dockButtons.wave, "N")
	Ui.keyHint(dockButtons.shop, "T")
	Ui.keyHint(mazeButton, "Space")
	for key, name in { [Enum.KeyCode.P] = "players", [Enum.KeyCode.N] = "wave", [Enum.KeyCode.T] = "shop" } do
		Ui.bindKey(key, function()
			if gui.Enabled and ctx.State.inMatch() then
				Hud.showPanel(name)
				ctx.Audio.play("ui_click")
			end
		end)
	end
	local settingsBtn = pad(barButton("", 5, function()
		ctx.Audio.toggleSettings()
	end), "")
	Ui.gear(settingsBtn, Ui.Theme.text, Ui.Theme.panelAlt)

	bossPill = Ui.label(root, Ui.t("NEXT_IS_BOSS", nil, "Next: BOSS WAVE"), {
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, Hud.TOP),
		Size = UDim2.fromOffset(240, 30),
		BackgroundTransparency = 0,
		BackgroundColor3 = Ui.Theme.bad,
		TextColor3 = Ui.Theme.onAccent,
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.label,
		TextXAlignment = Enum.TextXAlignment.Center,
		Visible = false,
	})
	Ui.round(bossPill)
	bossPillRef = bossPill
	attackPill = Ui.label(root, "🚨 " .. Ui.t("INCOMING_ATTACK"), {
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, Hud.TOP + 36),
		Size = UDim2.fromOffset(240, 30),
		BackgroundTransparency = 0,
		BackgroundColor3 = Ui.Theme.alertBg,
		TextColor3 = Ui.Theme.alertText,
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.label,
		TextXAlignment = Enum.TextXAlignment.Center,
		Visible = false,
	})
	Ui.round(attackPill)
	Ui.stroke(attackPill, Ui.Theme.alertText, 2)
	attackPillRef = attackPill
	-- Pulse between the pale and a stronger amber for ~5 s (event-driven, no per-frame code).
	attackPulse = TweenService:Create(
		attackPill,
		TweenInfo.new(0.35, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, 7, true),
		{ BackgroundColor3 = Color3.fromRGB(255, 200, 120) }
	)
	banner = Ui.label(root, "", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.3),
		Size = UDim2.fromOffset(520, 70),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.banner,
		TextStrokeTransparency = 0.6,
		TextStrokeColor3 = Color3.new(1, 1, 1),
		TextXAlignment = Enum.TextXAlignment.Center,
		Visible = false,
	})
	noticeList = Ui.make("Frame", {
		BackgroundTransparency = 1,
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, Hud.TOP + 72),
		Size = UDim2.fromOffset(360, 120),
	}, root)
	Ui.list(noticeList, false, 2, Enum.HorizontalAlignment.Center)
	noticeRef = noticeList
	toastList = Ui.make("Frame", {
		BackgroundTransparency = 1,
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0, Ui.layout.width / 2, 1, -(Hud.BOTTOM + 190)),
		Size = UDim2.fromOffset(600, 130),
	}, root)
	local tl = Ui.list(toastList, false, 4, Enum.HorizontalAlignment.Center)
	tl.VerticalAlignment = Enum.VerticalAlignment.Bottom

	Ui.onLayout(function(L)
		-- Wide screens: the bar starts right of the chat window. Captions stay visible everywhere
		-- (compact: one-word caption without icon + smaller numbers) so no number is unlabeled.
		local x = if L.chatRight > 0 then L.chatRight + 8 else 8
		local pl = L.playerListW or 0
		topBar.Position = UDim2.fromOffset(x, 6)
		topBar.Size = UDim2.new(1, -(x + 8 + pl), 0, Hud.TOP_H)
		local barW = L.width - x - 8 - pl
		local useShort = L.compact or barW < 1000
		for _, cap in captions do
			cap.TextSize = if L.compact then 12 else 13
			local key = captionKeys[cap]
			if L.compact and key ~= "timer" then
				cap.Text = Ui.t(CHIP_SHORT[key])
			elseif key ~= "timer" then
				cap.Text = CHIP_ICON[key] .. " " .. Ui.t("HUD_" .. string.upper(key))
			end
		end
		for key, ch in chips do
			ch.TextSize = if L.compact then 18 else 22
			ch.Parent.Size = UDim2.fromOffset(if L.compact then (if key == "timer" then 76 else 66) else (if key == "income" then 100 elseif key == "timer" then 104 else 84), Hud.TOP_H - 8)
		end
		for _, bl in barLabels do
			bl.button.Text = if useShort then bl.short else bl.full
		end
		barLeft.Size = UDim2.new(1, 0, 1, 0)
		layoutDock()
	end)

	local S = ctx.State
	S.on("mode", function(mode)
		gui.Enabled = mode == "match"
		if mode == "match" then
			local compact = Ui.layout.compact
			visible = { players = not compact, wave = not compact, shop = false }
		end
		layoutDock()
	end)
	S.on("state", updateStats)
	S.on("init", updateStats)
	S.on("event", onEvent)
	S.on("notify", function(n)
		-- Lobby notices (box joined/full, ...) are shown by LobbyUI (this ScreenGui is disabled in the
		-- lobby); before the first LobbyState / MatchInit they still queue here as before.
		if (S.mode == "match" or S.lobby == nil) and type(n) == "table" and type(n.key) == "string" then
			Hud.toast(Ui.t(n.key, n.params))
		end
	end)
	ctx.Net.onCommandResult(function(cmd, res)
		if not res.ok and cmd.type ~= "view" then
			Hud.toast(Ui.errorText(res.reason), "bad")
			ctx.Audio.play("error")
		end
	end)

	task.spawn(function()
		while true do
			if gui.Enabled then
				updateTimer()
			end
			task.wait(0.2)
		end
	end)
end

return Hud
