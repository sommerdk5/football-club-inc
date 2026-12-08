-- Match HUD: top bar (gold, income, lives, wave, timer), boss banner, discreet incoming-attack
-- indicator, reconnect notices, toasts, and the dock that lays out the side panels without
-- overlaps (PC: players + next wave pinned left, shop right; phone: one right drawer at a time).
local ReplicatedStorage = game:GetService("ReplicatedStorage")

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
local timerLabel: TextLabel
local bossPill: TextLabel
local banner: TextLabel
local attackPill: TextLabel
local noticeList: Frame
local toastList: Frame
local attackUntil = 0
local disconnected: { [string]: { name: string, deadline: number, label: TextLabel } } = {}

-- ===== dock ==============================================================================

local docked: { [string]: Frame } = {}
local visible: { [string]: boolean } = { players = true, wave = true, shop = false }
local dockButtons: { [string]: TextButton } = {}
local barLabels: { { button: TextButton, full: string, short: string } } = {}

local function layoutDock()
	local L = Ui.layout
	local top = Hud.TOP
	local avail = L.height - top - Hud.BOTTOM
	if L.compact then
		local w = math.min(340, L.width * 0.48)
		for _, f in docked do
			f.Position = UDim2.fromOffset(L.width - 8 - w, top)
			f.Size = UDim2.fromOffset(w, avail)
		end
	else
		local w = 290
		local playersH = math.floor(avail * 0.42)
		if docked.players then
			docked.players.Position = UDim2.fromOffset(8, top)
			docked.players.Size = UDim2.fromOffset(w, if visible.wave then playersH else avail)
		end
		if docked.wave then
			local y = if visible.players then top + playersH + 8 else top
			docked.wave.Position = UDim2.fromOffset(8, y)
			docked.wave.Size = UDim2.fromOffset(w, if visible.players then avail - playersH - 8 else avail)
		end
		if docked.shop then
			local sw = 340
			docked.shop.Position = UDim2.fromOffset(L.width - 8 - sw, top)
			docked.shop.Size = UDim2.fromOffset(sw, avail)
		end
	end
	local inMatch = ctx.State.inMatch()
	for name, f in docked do
		f.Visible = inMatch and visible[name] == true
		local b = dockButtons[name]
		if b then
			b.BackgroundColor3 = if visible[name] then Ui.Theme.accent else Ui.Theme.panelAlt
			b.TextColor3 = if visible[name] then Color3.new(1, 1, 1) else Ui.Theme.text
		end
	end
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

-- ===== toasts / banners ==================================================================

function Hud.toast(text: string, kind: string?)
	local color = if kind == "bad" then Ui.Theme.bad elseif kind == "good" then Ui.Theme.good else Ui.Theme.text
	local t = Ui.label(toastList, text, {
		Size = UDim2.fromOffset(0, 38),
		AutomaticSize = Enum.AutomaticSize.X,
		BackgroundTransparency = 0.04,
		BackgroundColor3 = Ui.Theme.panel,
		Font = Ui.FONT_BOLD,
		TextSize = 17,
		TextColor3 = color,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
		LayoutOrder = os.clock() * 1000 // 1,
	})
	Ui.corner(t, 10)
	Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 14), PaddingRight = UDim.new(0, 14) }, t)
	local labels = {}
	for _, ch in toastList:GetChildren() do
		if ch:IsA("TextLabel") then
			table.insert(labels, ch)
		end
	end
	table.sort(labels, function(a, b)
		return a.LayoutOrder < b.LayoutOrder
	end)
	for i = 1, #labels - 3 do
		labels[i]:Destroy()
	end
	task.delay(3, function()
		if t.Parent then
			t:Destroy()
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

local function chip(parent: Instance, key: string, captionKey: string, color: Color3, order: number)
	local f = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.fromOffset(92, Hud.TOP_H - 8), LayoutOrder = order }, parent)
	local cap = Ui.label(f, Ui.t(captionKey), {
		Size = UDim2.new(1, 0, 0, 16),
		TextSize = 13,
		TextColor3 = Ui.Theme.textDim,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	table.insert(captions, cap)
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

local function updateTimer()
	local S = ctx.State
	local s = math.ceil(S.timeToNextWave())
	if S.wave == 0 then
		timerLabel.Text = Ui.t("PREP", { s = s })
	else
		timerLabel.Text = Ui.t("NEXT_WAVE_IN", { s = s })
	end
	timerLabel.TextColor3 = if s <= 5 then Ui.Theme.bad else Ui.Theme.text
	attackPill.Visible = os.clock() < attackUntil
	for id, d in disconnected do
		local left = math.max(0, math.ceil(d.deadline - os.clock()))
		d.label.Text = Ui.t("RECONNECTING", { name = d.name, s = left })
		if left <= 0 then
			d.label:Destroy()
			disconnected[id] = nil
		end
	end
end

local function updateStats()
	local S = ctx.State
	local p = S.private
	chips.gold.Text = Ui.formatNumber(p.gold or 0)
	chips.income.Text = "+" .. Ui.formatNumber(p.income or 0)
	chips.lives.Text = tostring(p.lives or 0)
	chips.lives.TextColor3 = if (p.lives or 0) <= 10 then Ui.Theme.bad else Ui.Theme.text
	chips.wave.Text = tostring(S.wave)
	local boss = false
	for _, g in S.nextWave do
		if g.isBoss then
			boss = true
		end
	end
	bossPill.Visible = boss
	ctx.Audio.setLowLives((p.lives or 0) > 0 and (p.lives or 0) <= 10)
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
		ctx.Audio.play("attack_incoming")
	elseif ev.t == "attackSent" then
		local def = Config.monsterById[ev.typeId]
		Hud.toast(Ui.t("ATTACK_SENT", { n = ev.quantity, name = def and def.name or ev.typeId }, "Sent {n} x {name}"), "good")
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
			label = Ui.label(noticeList, "", { Size = UDim2.fromOffset(360, 22), TextSize = 15, TextColor3 = Ui.Theme.textDim, TextXAlignment = Enum.TextXAlignment.Center }),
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
	Ui.padding(bar, 4)
	local left = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.new(0.6, 0, 1, 0) }, bar)
	Ui.list(left, true, 4)
	chip(left, "gold", "GOLD", Ui.Theme.gold, 1)
	chip(left, "income", "INCOME", Ui.Theme.good, 2)
	chip(left, "lives", "LIVES", Ui.Theme.text, 3)
	chip(left, "wave", "WAVE", Ui.Theme.text, 4)
	timerLabel = Ui.label(left, "", { Size = UDim2.fromOffset(190, Hud.TOP_H - 8), Font = Ui.FONT_BOLD, TextSize = 16, LayoutOrder = 5 })

	local right = Ui.make("Frame", {
		BackgroundTransparency = 1,
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.new(0.4, 0, 1, 0),
	}, bar)
	Ui.list(right, true, 6, Enum.HorizontalAlignment.Right)
	local function barButton(text: string, order: number, onClick: () -> ()): TextButton
		return Ui.button(right, text, {
			Size = UDim2.fromOffset(0, Hud.TOP_H - 8),
			AutomaticSize = Enum.AutomaticSize.X,
			TextSize = 15,
			LayoutOrder = order,
			BackgroundColor3 = Ui.Theme.panelAlt,
			TextColor3 = Ui.Theme.text,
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
	end), "⚔")
	pad(barButton(Ui.t("MY_MAZE"), 4, function()
		ctx.CameraController.focusMine()
		ctx.Net.command({ type = "view", target = ctx.State.you })
	end), "🏠")
	pad(barButton("⚙", 5, function()
		ctx.Audio.toggleSettings()
	end), "⚙")

	bossPill = Ui.label(root, Ui.t("NEXT_IS_BOSS", nil, "Next: BOSS WAVE"), {
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, Hud.TOP),
		Size = UDim2.fromOffset(220, 30),
		BackgroundTransparency = 0,
		BackgroundColor3 = Ui.Theme.bad,
		TextColor3 = Color3.new(1, 1, 1),
		Font = Ui.FONT_BOLD,
		TextSize = 16,
		TextXAlignment = Enum.TextXAlignment.Center,
		Visible = false,
	})
	Ui.round(bossPill)
	attackPill = Ui.label(root, "⚠ " .. Ui.t("INCOMING_ATTACK"), {
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, Hud.TOP + 36),
		Size = UDim2.fromOffset(220, 30),
		BackgroundTransparency = 0,
		BackgroundColor3 = Color3.fromRGB(255, 236, 200),
		TextColor3 = Color3.fromRGB(170, 90, 0),
		Font = Ui.FONT_BOLD,
		TextSize = 16,
		TextXAlignment = Enum.TextXAlignment.Center,
		Visible = false,
	})
	Ui.round(attackPill)
	banner = Ui.label(root, "", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.3),
		Size = UDim2.fromOffset(520, 70),
		Font = Ui.FONT_BOLD,
		TextSize = 44,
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
	toastList = Ui.make("Frame", {
		BackgroundTransparency = 1,
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -(Hud.BOTTOM + 190)),
		Size = UDim2.fromOffset(600, 130),
	}, root)
	local tl = Ui.list(toastList, false, 4, Enum.HorizontalAlignment.Center)
	tl.VerticalAlignment = Enum.VerticalAlignment.Bottom

	Ui.onLayout(function(L)
		for _, cap in captions do
			cap.Visible = not L.compact
		end
		for _, ch in chips do
			ch.Size = if L.compact then UDim2.fromScale(1, 1) else UDim2.new(1, 0, 1, -16)
			ch.Position = if L.compact then UDim2.new() else UDim2.fromOffset(0, 16)
		end
		timerLabel.TextSize = if L.compact then 13 else 16
		for _, bl in barLabels do
			bl.button.Text = if L.compact then bl.short else bl.full
		end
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
		if type(n) == "table" and type(n.key) == "string" then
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
