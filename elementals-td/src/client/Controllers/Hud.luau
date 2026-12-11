-- Match HUD: status bar (gold, income, lives, wave, timer), action buttons, boss / incoming-attack
-- alerts, reconnect notices, toasts, and the single layout manager for every match panel.
--
-- Playtest 1 (9 Dec): every status number has an icon + caption (also on phones), the wave timer
-- is its own chip, and on wide screens the bar and the left dock start right of / below the
-- default chat window (Ui.layout.chatRight / chatBottom). The boss HP banner (BossBar) sits below
-- the bar; Hud.setTopStackOffset pushes the alerts below it.
-- Playtest 2 (10 Dec): on desktop the bar and the right dock end left of the Roblox player list.
-- Alpha style pass (Track 4): shared tokens/toasts; the boss pill counts down to the boss wave;
-- the incoming-attack pill pulses (text unchanged - Decision 40: never type or count); lives turn
-- amber at <= 25 and red at <= 10; PC shortcuts P / N / T with key badges on the bar buttons.
--
-- Responsive pass (owner bug: on iPad the wave number and timer sat behind the bar's buttons).
-- Hud is the ONE source of truth for match screen regions (design px, see 14_responsive_ui.md):
--   status  - the info chips. Never covered: the action buttons share its row only when chips +
--             buttons fit (full labels, then icon labels, then narrow chips); otherwise they move
--             to their own action row below it, right-aligned.
--   info    - centre column below the status rows: boss HP banner (BossBar), boss countdown and
--             incoming-attack pills, reconnect notices. Always between the docks, never under one.
--   docks   - mode "docks" (wide screens): players + next wave left, attack right;
--             mode "drawer" (phones, narrow windows, portrait tablets): one right-hand drawer;
--             mode "sheet" (narrow portrait): one full-width bottom sheet above the build bar.
--   bottom  - build bar band (Hud.BOTTOM tall); bottom panels use Hud.panelArea().
-- ETD_Hud is above every non-modal panel (Ui.Layer); inside it the info has the top ZIndex.
-- Hud.freeRect() is the camera's free area; Hud.onFreeRectChanged(fn) fires when it changes
-- (drawer open / close, boss banner, rotation - QA MN-F). Hud.onRegionsChanged(fn) fires after
-- every relayout (bottom panels re-place themselves).
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local TextService = game:GetService("TextService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Ui = require(script.Parent.Ui)

local Hud = {}

Hud.TOP_H = 56 -- status bar height; 64 where 48 design px buttons would be < 44 real px (phones)
Hud.TOP = 6 + 56 + 8 -- first free y below the status bar (and action row); updated by the layout
Hud.BOTTOM = 128 -- reserved at the bottom for the build bar; updated by the layout

local STATUS_Y = 6
local PILL_W = 240
local PILL_H = 30
local MIN_CENTRE = 400 -- design px the centre column keeps between two side docks
local SHEET_MAX_W = 640 -- below this width a phone drawer becomes a full-width bottom sheet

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
local actionBar: Frame
local topStackOffset = 0 -- height of the boss banner below the status rows (0 = hidden)
local bossPill: TextLabel
local banner: TextLabel
local attackPill: TextLabel
local noticeList: Frame
local toastList: Frame
local attackUntil = 0
local attackPulse: Tween? = nil
local bossNext = false -- the next wave is a boss wave (boss pill counts down)
local disconnected: { [string]: { name: string, deadline: number, label: TextLabel } } = {}
local chipWide = true -- status chips with icon + long caption (false: narrow chips)

-- ===== regions ===========================================================================

type Rect = { x: number, y: number, w: number, h: number }

local docked: { [string]: Frame } = {}
local visible: { [string]: boolean } = { players = true, wave = true, shop = false }
local lastOpened = "shop"
local dockButtons: { [string]: TextButton } = {}
local barLabels: { { button: TextButton, full: string, short: string } } = {}

local mode = "docks" -- "docks" | "drawer" | "sheet"
local regions: { [string]: Rect } = {}
local leftW, rightW = 290, 340
local colL, colR = 8, 1272 -- centre column (between visible docks / drawer)
local panelL = 8 -- left edge of the centre column without the chat-window offset (bottom panels)
local alertRowsH = 0 -- height used below the boss banner by the visible alert pills (0 = none)
local barHidden = false -- phone: an open drawer covers the build-bar band (bar hidden meanwhile)
local sheetTop: number? = nil -- y of an open bottom sheet
local bottomCentre = -1 -- design-px x the build bar centres on (-1 = not laid out yet)
local bottomListeners: { (number) -> () } = {}
local regionListeners: { () -> () } = {}
local freeListeners: { (number, number, number, number) -> () } = {}
local lastFree = ""
local bottomReserve: { [string]: number } = {} -- bottom panels: height used from the screen bottom

local function rect(x: number, y: number, w: number, h: number): Rect
	return { x = x, y = y, w = w, h = h }
end

local DRAWER_MAX_W = 340
local PLAYERS_MIN_H = 212 -- players dock: padding 20 + header 52 + two 66 px rows + gap
local WAVE_MIN_H = 146 -- next-wave dock: padding 20 + header 50 + one 76 px wave row

-- Width of the phone drawer (design px).
local function drawerWidth(): number
	local L = Ui.layout
	return math.min(DRAWER_MAX_W, math.floor((L.width - (L.playerListW or 0)) * 0.48))
end

-- Dock mode for the current layout: side docks when both fit beside a usable centre column,
-- else one right-hand drawer, else (narrow portrait) a bottom sheet.
local function chooseMode(): string
	local L = Ui.layout
	local W = L.width
	local pl = L.playerListW or 0
	leftW = math.clamp(math.floor(W * 0.24), 240, 290)
	rightW = math.clamp(math.floor(W * 0.28), 300, 340)
	local centreW = W - 16 - pl - (leftW + 8) - (rightW + 8)
	if not L.phone and centreW >= MIN_CENTRE then
		return "docks"
	end
	return if W >= SHEET_MAX_W then "drawer" else "sheet"
end

-- Build bar metrics shared with TowerMenu: element button size and total bar width (4 element
-- buttons + Row + X + gaps + padding). The buttons shrink on narrow portrait screens, and in
-- drawer mode so the bar fits left of an open drawer (the drawer can then run full height:
-- iPhone SE gets 69 px buttons = 55 real px instead of a 6 px monster list).
function Hud.buildBar(): (number, number)
	local L = Ui.layout
	local base = if L.phone then 88 else 104
	local extras = 16 + 5 * 8 + 72 + 64
	local avail = L.width - 16
	if mode == "drawer" then
		avail = L.width - 8 - (L.playerListW or 0) - drawerWidth() - 16
	end
	local size = math.clamp(math.floor((avail - extras) / 4), 60, base)
	return size, 4 * size + extras
end

local function anyOpen(): boolean
	if not (ctx and ctx.State.inMatch()) then
		return false
	end
	for name in docked do
		if visible[name] then
			return true
		end
	end
	return false
end

local function textWidth(text: string, size: number, font: Enum.Font): number
	local ok, v = pcall(function()
		return TextService:GetTextSize(text, size, font, Vector2.new(4000, 400))
	end)
	if ok and typeof(v) == "Vector2" then
		return math.ceil(v.X)
	end
	return math.ceil(#text * size * 0.62)
end

local function setBottomCentre(x: number)
	if x ~= bottomCentre then
		bottomCentre = x
		for _, fn in bottomListeners do
			task.spawn(fn, x)
		end
	end
end

-- Screen area (design px) not covered by the HUD: the camera centres the own board in it.
function Hud.freeRect(): (number, number, number, number)
	local L = Ui.layout
	local left, right, bottom = 0, L.width, L.height - Hud.BOTTOM
	if mode == "docks" then
		if Hud.isPanelVisible("players") or Hud.isPanelVisible("wave") then
			left = 8 + leftW
		end
		if Hud.isPanelVisible("shop") then
			right = L.width - 8 - (L.playerListW or 0) - rightW
		end
	elseif anyOpen() then
		local d = regions.drawer
		if mode == "drawer" and d then
			right = d.x
		elseif mode == "sheet" and sheetTop then
			bottom = sheetTop
		end
		if barHidden then
			bottom = L.height - 8
		end
	end
	return left, Hud.TOP + topStackOffset, right, bottom
end

local function fireFreeRect()
	local l, t, r, b = Hud.freeRect()
	local key = string.format("%.1f|%.1f|%.1f|%.1f", l, t, r, b)
	if key == lastFree then
		return
	end
	lastFree = key
	for _, fn in freeListeners do
		task.spawn(fn, l, t, r, b)
	end
end

-- fn(l, t, r, b) runs whenever Hud.freeRect() changes (drawer / dock toggles, boss banner,
-- layout or rotation changes). Used by the camera to re-fit the board (QA MN-F).
function Hud.onFreeRectChanged(fn: (number, number, number, number) -> ())
	table.insert(freeListeners, fn)
end

-- fn() runs after every HUD relayout (regions, boss banner, alert rows, bottom reserve).
function Hud.onRegionsChanged(fn: () -> ())
	table.insert(regionListeners, fn)
end

-- Copy of a named region (status, actions, info, left, right, drawer, centre, bottom) or nil.
function Hud.region(name: string): Rect?
	local r = regions[name]
	return if r then rect(r.x, r.y, r.w, r.h) else nil
end

-- Current dock mode: "docks", "drawer" or "sheet".
function Hud.dockMode(): string
	return mode
end

-- Centre column (design px left, right) between the visible docks / drawer; the info stack and
-- the bottom-centre panels live in it.
function Hud.infoColumn(): (number, number)
	return colL, colR
end

-- True while an open phone drawer runs over the build-bar band; TowerMenu hides the bar until the
-- drawer closes.
function Hud.barHidden(): boolean
	return barHidden
end

-- Phones: a bottom panel (tower panel, monster card) opening closes the drawer so the panel gets
-- the full centre column instead of a scaled-down sliver. No-op on tablets / PC.
function Hud.closeDrawer()
	if not (Ui.layout.phone and mode ~= "docks" and anyOpen()) then
		return
	end
	for name in visible do
		visible[name] = false
	end
	Hud.relayout()
end

-- Area (l, t, r, b) for bottom-centre panels (tower panel, build info, monster card): the centre
-- column below the info stack (boss banner + visible alert pills), above the build bar. On desktop the
-- column ignores the top-left chat window (the panels are bottom-anchored below it). With `coverBar`
-- the area reaches the screen bottom (the caller hides the build bar while its panel is open).
function Hud.panelArea(coverBar: boolean?): (number, number, number, number)
	local L = Ui.layout
	local t = Hud.TOP + topStackOffset + alertRowsH
	local b = if coverBar or barHidden then L.height - 8 else L.height - Hud.BOTTOM - 8
	if mode == "sheet" and sheetTop and anyOpen() then
		b = math.min(b, sheetTop - 8)
	end
	return panelL, t, colR, b
end

-- ===== status bar fitting ================================================================

-- Emoji with default emoji presentation only (U+1F300+); BMP symbols such as ❤ ⏱ ⚔ ⚠ ⚙ may fall
-- back to the game font and render as empty boxes (playtest 2).
local CHIP_ICON = { gold = "💰", income = "📈", lives = "💖", wave = "🌊", timer = "🕒" }
-- Short captions for narrow chips (existing one-word keys).
local CHIP_SHORT = { gold = "GOLD", income = "INCOME", lives = "LIVES", wave = "WAVE" }
local CHIP_ORDER = { "gold", "income", "lives", "wave", "timer" }
local CHIP_W_WIDE = { gold = 88, income = 100, lives = 84, wave = 84, timer = 104 }
local CHIP_W_NARROW = { gold = 66, income = 66, lives = 66, wave = 66, timer = 76 }

local function captionText(key: string, wide: boolean): string
	if key == "timer" then
		local S = ctx and ctx.State
		local text = Ui.t(if S and S.wave == 0 then "HUD_FIRST_WAVE" else "HUD_NEXT_WAVE")
		return if wide then CHIP_ICON.timer .. " " .. text else text
	end
	if wide then
		return CHIP_ICON[key] .. " " .. Ui.t("HUD_" .. string.upper(key))
	end
	return Ui.t(CHIP_SHORT[key])
end

-- Chip widths for a variant (each chip is wide enough for its caption and a 5-digit value).
local function chipWidths(wide: boolean): ({ [string]: number }, number)
	local capSize = Ui.textSize(13, true)
	local valSize = Ui.textSize(if wide then 22 else 18)
	local valW = textWidth("88.8k", valSize, Ui.FONT_BOLD) + 8
	local widths, total = {}, 0
	for _, key in CHIP_ORDER do
		local base = (if wide then CHIP_W_WIDE else CHIP_W_NARROW)[key]
		local cap = captionText(key, wide)
		if key == "timer" then
			local other = Ui.t("HUD_FIRST_WAVE")
			cap = if #other > #cap then (if wide then CHIP_ICON.timer .. " " .. other else other) else cap
		end
		local w = math.max(base, valW, textWidth(cap, capSize, Ui.FONT) + 8)
		widths[key] = w
		total += w
	end
	return widths, total + 4 * (#CHIP_ORDER - 1)
end

local SHORT_TEXT = 22 -- emoji labels on icon-only buttons

local function buttonsWidth(short: boolean): number
	local h = Hud.TOP_H - 8
	local size = Ui.textSize(Ui.Type.body + 1)
	local w = 0
	for _, bl in barLabels do
		local text = if short then bl.short else bl.full
		local tw = if text == "" then 0 else textWidth(text, if short then SHORT_TEXT else size, Ui.FONT_BOLD) + 24
		w += math.max(h, tw)
	end
	return w + 6 * math.max(0, #barLabels - 1)
end

local function applyChips(wide: boolean, widths: { [string]: number })
	chipWide = wide
	local capSize = Ui.textSize(13, true)
	for _, cap in captions do
		local key = captionKeys[cap]
		cap.TextSize = capSize
		cap.Size = UDim2.new(1, 0, 0, capSize + 3)
		cap.Text = captionText(key, wide)
	end
	local valSize = Ui.textSize(if wide then 22 else 18)
	for key, ch in chips do
		ch.TextSize = valSize
		ch.Position = UDim2.fromOffset(0, capSize + 3)
		ch.Size = UDim2.new(1, 0, 1, -(capSize + 3))
		local f = ch.Parent :: Frame
		f.Size = UDim2.fromOffset(widths[key], Hud.TOP_H - 8)
	end
end

local function applyButtons(short: boolean)
	local size = Ui.textSize(Ui.Type.body + 1)
	local h = Hud.TOP_H - 8
	for _, bl in barLabels do
		bl.button.Text = if short then bl.short else bl.full
		bl.button.TextSize = if short then SHORT_TEXT else size
		bl.button.Size = UDim2.fromOffset(0, h)
		local c = bl.button:FindFirstChildOfClass("UISizeConstraint")
		if c then
			c.MinSize = Vector2.new(h, h)
		end
	end
end

-- Lays out the status bar (+ action row). Returns the first free y below it.
local function layoutStatus(): number
	local L = Ui.layout
	local pl = L.playerListW or 0
	local x0 = if L.chatRight > 0 then L.chatRight + 8 else 8
	local x1 = L.width - 8 - pl
	local y = STATUS_Y
	local narrowW, narrowTotal = chipWidths(false)
	if x1 - x0 - 8 < narrowTotal and x0 > 8 then
		-- Desktop window too narrow beside the chat window: the bar goes below the chat.
		x0 = 8
		y = L.chatBottom + 6
	end
	local inner = x1 - x0 - 8
	local wideW, wideTotal = chipWidths(true)
	local fullW, shortW = buttonsWidth(false), buttonsWidth(true)
	local wide, short, twoRows
	if wideTotal + 12 + fullW <= inner then
		wide, short, twoRows = true, false, false
	elseif wideTotal + 12 + shortW <= inner then
		wide, short, twoRows = true, true, false
	elseif narrowTotal + 12 + shortW <= inner then
		wide, short, twoRows = false, true, false
	else
		wide = wideTotal <= inner
		short = fullW > inner
		twoRows = true
	end
	applyChips(wide, if wide then wideW else narrowW)
	applyButtons(short)
	topBar.Position = UDim2.fromOffset(x0, y)
	topBar.Size = UDim2.fromOffset(x1 - x0, Hud.TOP_H)
	regions.status = rect(x0, y, x1 - x0, Hud.TOP_H)
	local bottom = y + Hud.TOP_H
	if twoRows then
		barRight.Parent = actionBar
		actionBar.Visible = true
		actionBar.Position = UDim2.fromOffset(x1, bottom + 4)
		local w = (if short then shortW else fullW) + 8
		actionBar.Size = UDim2.fromOffset(w, Hud.TOP_H)
		regions.actions = rect(x1 - w, bottom + 4, w, Hud.TOP_H)
		bottom += 4 + Hud.TOP_H
	else
		barRight.Parent = topBar
		actionBar.Visible = false
		local w = if short then shortW else fullW
		regions.actions = rect(x1 - 4 - w, y, w, Hud.TOP_H)
	end
	return bottom + 8
end

-- ===== docks / drawer / sheet ============================================================

local function layoutDocks()
	local L = Ui.layout
	local W, H = L.width, L.height
	local pl = L.playerListW or 0
	local top = Hud.TOP
	local inMatch = ctx.State.inMatch()
	regions.left, regions.right, regions.drawer = nil, nil, nil
	sheetTop = nil
	barHidden = false
	local centre = W / 2
	colL, colR = 8, W - 8 - pl
	if mode == "docks" then
		local lt = top
		if L.chatRight > 0 and L.chatBottom > top then
			lt = L.chatBottom + 8
		end
		-- The left docks run to the screen bottom when they clear the centred build bar (PC with
		-- the chat window above them: 1366x768 / 1280x720 gain the bar band).
		local _, barW = Hud.buildBar()
		local lb = if 8 + leftW + 16 <= W / 2 - barW / 2 then H - 8 else H - Hud.BOTTOM
		local leftAvail = math.max(160, lb - lt)
		-- Players get two rows when the next-wave dock still keeps one full wave row.
		local playersH = math.floor(leftAvail * 0.45)
		playersH = math.max(playersH, math.min(PLAYERS_MIN_H, leftAvail - 8 - WAVE_MIN_H))
		regions.left = rect(8, lt, leftW, leftAvail)
		if docked.players then
			docked.players.Position = UDim2.fromOffset(8, lt)
			docked.players.Size = UDim2.fromOffset(leftW, if visible.wave then playersH else leftAvail)
		end
		if docked.wave then
			local y = if visible.players then lt + playersH + 8 else lt
			docked.wave.Position = UDim2.fromOffset(8, y)
			docked.wave.Size = UDim2.fromOffset(leftW, if visible.players then leftAvail - playersH - 8 else leftAvail)
		end
		local rx = W - 8 - pl - rightW
		regions.right = rect(rx, top, rightW, H - top - Hud.BOTTOM)
		if docked.shop then
			docked.shop.Position = UDim2.fromOffset(rx, top)
			docked.shop.Size = UDim2.fromOffset(rightW, H - top - Hud.BOTTOM)
		end
		if inMatch and (visible.players or visible.wave) then
			colL = 8 + leftW + 8
		end
		if inMatch and visible.shop then
			colR = rx - 8
		end
	elseif mode == "drawer" then
		-- One right-hand drawer at a time. When the build bar fits left of it, the drawer runs to
		-- the screen bottom and the bottom-centre UI centres in the area left of it. On phones an
		-- open drawer always runs full height (a short drawer leaves no room for its list); if the
		-- bar does not fit beside it, the bar hides until the drawer closes (Hud.barHidden).
		local w = drawerWidth()
		local right = W - 8 - pl
		local left = right - w
		local open = anyOpen()
		local _, barW = Hud.buildBar()
		local fits = left - 16 >= barW
		local tall = open and (fits or L.phone)
		barHidden = open and L.phone and not fits
		local h = if tall then H - top - 8 else H - top - Hud.BOTTOM
		regions.drawer = rect(left, top, w, h)
		for _, f in docked do
			f.Position = UDim2.fromOffset(left, top)
			f.Size = UDim2.fromOffset(w, h)
		end
		if open then
			colR = left - 8
		end
		if tall and fits then
			centre = left / 2
		end
	else
		-- Narrow portrait: full-width bottom sheet above the build bar; the board stays above it.
		local h = math.floor(math.min((H - top - Hud.BOTTOM) * 0.55, 560))
		local y = H - Hud.BOTTOM - h
		regions.drawer = rect(8, y, W - 16, h)
		for _, f in docked do
			f.Position = UDim2.fromOffset(8, y)
			f.Size = UDim2.fromOffset(W - 16, h)
		end
		if anyOpen() then
			sheetTop = y - 8
		end
	end
	-- Desktop: the info column also keeps clear of the chat window when it reaches down here.
	-- Bottom panels (Hud.panelArea) sit below the chat window and use the column without it.
	panelL = colL
	if L.chatRight > 0 and top < L.chatBottom then
		colL = math.max(colL, L.chatRight + 8)
	end
	if colR - colL < PILL_W then
		-- Degenerate (tiny window): use the whole width rather than an unusable sliver.
		colL, colR = 8, W - 8 - pl
		panelL = 8
	end
	regions.centre = rect(colL, top, colR - colL, H - top - Hud.BOTTOM)
	regions.bottom = rect(0, H - Hud.BOTTOM, W, Hud.BOTTOM)
	setBottomCentre(centre)
	for name, f in docked do
		f.Visible = inMatch and visible[name] == true
		local b = dockButtons[name]
		if b then
			Ui.setSelected(b, visible[name] == true)
		end
	end
end

-- ===== info stack (centre column) ========================================================

local function layoutInfo()
	local L = Ui.layout
	local cx = (colL + colR) / 2
	local colW = colR - colL
	local y = Hud.TOP + topStackOffset
	local pw = math.min(PILL_W, colW)
	local side = colW >= 2 * pw + 8
	local bossOn, attackOn = bossPill.Visible, attackPill.Visible
	bossPill.Size = UDim2.fromOffset(pw, PILL_H)
	attackPill.Size = UDim2.fromOffset(pw, PILL_H)
	-- Only visible pills take room (phones: the bottom panels get the alert row back).
	if side then
		-- One row: boss countdown left of centre, incoming attack right of it.
		bossPill.AnchorPoint = Vector2.new(1, 0)
		bossPill.Position = UDim2.fromOffset(cx - 4, y)
		attackPill.AnchorPoint = Vector2.new(0, 0)
		attackPill.Position = UDim2.fromOffset(cx + 4, y)
		alertRowsH = if bossOn or attackOn then PILL_H + 6 else 0
	else
		bossPill.AnchorPoint = Vector2.new(0.5, 0)
		bossPill.Position = UDim2.fromOffset(cx, y)
		attackPill.AnchorPoint = Vector2.new(0.5, 0)
		attackPill.Position = UDim2.fromOffset(cx, if bossOn then y + PILL_H + 6 else y)
		alertRowsH = ((if bossOn then 1 else 0) + (if attackOn then 1 else 0)) * (PILL_H + 6)
	end
	noticeList.Position = UDim2.fromOffset(cx, y + alertRowsH)
	noticeList.Size = UDim2.fromOffset(math.min(360, colW), 120)
	banner.Position = UDim2.fromOffset(cx, math.max(y + alertRowsH + 40, L.height * 0.3))
	banner.Size = UDim2.fromOffset(math.min(520, colW), 70)
	regions.info = rect(colL, Hud.TOP, colW, topStackOffset + alertRowsH)
	-- Toasts: centred in the column, above the build bar and any open bottom panel, never above
	-- the info stack.
	local reserve = Hud.BOTTOM
	for _, h in bottomReserve do
		reserve = math.max(reserve, h)
	end
	local ty = L.height - reserve - 8
	if mode == "sheet" and sheetTop then
		ty = math.min(ty, sheetTop)
	end
	ty = math.max(ty, y + alertRowsH + 130)
	toastList.Position = UDim2.fromOffset(cx, ty)
	toastList.Size = UDim2.fromOffset(math.min(600, colW), 130)
end

-- Bottom panels report the height they use from the screen bottom (0 = closed); toasts stay
-- above the tallest one.
function Hud.reserveBottom(source: string, h: number)
	if bottomReserve[source] == h then
		return
	end
	bottomReserve[source] = h
	if toastList then
		layoutInfo() -- only the toasts move; no region listeners (no feedback loop)
	end
end

-- Height (design px, from the screen bottom) used by the build bar and open bottom panels.
function Hud.bottomInUse(): number
	local h = Hud.BOTTOM
	for _, v in bottomReserve do
		h = math.max(h, v)
	end
	return h
end

-- Full relayout: status rows, docks, info stack; then listeners.
function Hud.relayout()
	if not (ctx and topBar) then
		return
	end
	local L = Ui.layout
	-- Finger-sized bar buttons: 48 design px is only 38 real px at the phone scale (0.8).
	Hud.TOP_H = if L.tap and 48 * L.scale < 44 then 64 else 56
	-- Order matters: the dock mode decides the build bar size (Hud.BOTTOM), the status rows decide
	-- Hud.TOP, the docks start below it, the info stack uses the centre column the docks leave.
	local m = chooseMode()
	if m ~= mode then
		mode = m
		if mode ~= "docks" then
			-- One panel at a time: keep the most recently opened one.
			local keep = if visible[lastOpened] then lastOpened else nil
			for name in visible do
				visible[name] = name == keep
			end
		end
	end
	local size = Hud.buildBar()
	Hud.BOTTOM = size + 24
	Hud.TOP = layoutStatus()
	layoutDocks()
	layoutInfo()
	for _, fn in regionListeners do
		task.spawn(fn)
	end
	fireFreeRect()
end

-- x (design px) the build bar should centre on; fn runs now and whenever it changes
-- (phone drawer opened / closed, layout change).
function Hud.onBottomCentre(fn: (number) -> ())
	table.insert(bottomListeners, fn)
	fn(if bottomCentre >= 0 then bottomCentre else Ui.layout.width / 2)
end

-- Panels call this once; Hud owns their position/size/visibility.
function Hud.dock(name: string, frame: Frame)
	docked[name] = frame
	frame.ZIndex = Ui.HudZ.dock
	frame.Parent = root
	Hud.relayout()
end

function Hud.showPanel(name: string, show: boolean?)
	local on = if show == nil then not visible[name] else show
	if on then
		lastOpened = name
		if mode ~= "docks" then
			for other in visible do
				visible[other] = false
			end
		end
	end
	visible[name] = on
	Hud.relayout()
end

function Hud.isPanelVisible(name: string): boolean
	return visible[name] == true and docked[name] ~= nil and docked[name].Visible
end

-- The boss HP banner reports its height; the alerts, notices and bottom panels move below it.
function Hud.setTopStackOffset(h: number)
	if topStackOffset == h then
		return
	end
	topStackOffset = h
	if bossPill then
		layoutInfo()
		for _, fn in regionListeners do
			task.spawn(fn)
		end
		fireFreeRect()
	end
end

-- ===== toasts / banners ==================================================================

function Hud.toast(text: string, kind: string?): TextLabel
	local t = Ui.toast(toastList, text, kind)
	Ui.fitText(t, Ui.Type.button)
	return t -- [JUICE] callers may animate it (existing callers ignore the result)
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
	Ui.fitText(Ui.label(row, text, {
		Size = UDim2.fromOffset(0, Ui.TAP),
		AutomaticSize = Enum.AutomaticSize.X,
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.button,
		TextColor3 = Ui.Theme.good,
		TextWrapped = false,
		LayoutOrder = 1,
	}))
	Ui.fitText(Ui.button(row, buttonText, {
		Size = UDim2.fromOffset(110, if Ui.layout.tap then Ui.TAP else Ui.TAP - 8),
		TextSize = Ui.Type.label,
		LayoutOrder = 2,
	}, function()
		onClick()
		if row.Parent then
			row:Destroy()
		end
	end))
	task.delay(seconds or 6, function()
		if row.Parent then
			row:Destroy()
		end
	end)
end

-- `style` ([JUICE], optional): "wave" or "boss" plays the animated wave banner (Juice.banner):
-- bounce in, hold, fade out within `seconds`; nil = plain banner as before.
function Hud.banner(text: string, color: Color3?, seconds: number?, style: string?)
	banner.Text = text
	banner.TextColor3 = color or Ui.Theme.text
	banner.TextTransparency = 0
	banner.Visible = true
	local token = os.clock()
	banner:SetAttribute("Token", token)
	local juice = ctx and ctx.Juice
	if juice and type(juice.banner) == "function" then
		juice.banner(banner, style, seconds or 2.5)
	end
	task.delay(seconds or 2.5, function()
		if banner:GetAttribute("Token") == token then
			banner.Visible = false
		end
	end)
end

-- [JUICE] Value label of a status chip ("gold", "income", "lives", "wave", "timer") for feedback
-- animations (number bump, flash); nil before the HUD started. Callers must not move or resize it.
function Hud.statChip(key: string): TextLabel?
	return chips[key]
end

-- ===== top bar ===========================================================================

local function chip(parent: Instance, key: string, color: Color3, order: number)
	local f = Ui.make("Frame", {
		BackgroundTransparency = 1,
		Size = UDim2.fromOffset(CHIP_W_WIDE[key], Hud.TOP_H - 8),
		LayoutOrder = order,
	}, parent)
	local cap = Ui.label(f, "", {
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
		TextWrapped = false,
	})
	return f
end

local function setText(l: TextLabel, text: string)
	if l.Text ~= text then
		l.Text = text
	end
end

-- Alert pill shown / hidden: the alert row only takes room while a pill shows, so the info stack
-- and the bottom panels (region listeners) re-place.
local function setPill(pill: TextLabel, on: boolean)
	if pill.Visible == on then
		return
	end
	pill.Visible = on
	if not (toastList and noticeList and banner) then
		return
	end
	layoutInfo()
	for _, fn in regionListeners do
		task.spawn(fn)
	end
end

local function updateTimer()
	local S = ctx.State
	local s = math.ceil(S.timeToNextWave())
	setText(timerCaption, captionText("timer", chipWide))
	local t = Ui.formatTime(s)
	if chips.timer.Text ~= t then
		chips.timer.Text = t
		chips.timer.TextColor3 = if s <= 5 then Ui.Theme.bad else Ui.Theme.text
	end
	if bossNext then
		setText(bossPill, Ui.t("HUD_BOSS_IN", { t = t }, "BOSS WAVE in {t}"))
	end
	setPill(attackPill, os.clock() < attackUntil)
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
	setPill(bossPill, boss)
	ctx.Audio.setLowLives(lives > 0 and lives <= 10)
end

local function playerName(id: string?): string
	local p = id and ctx.State.players[id]
	return if p then p.name else tostring(id)
end

local function onEvent(ev: any)
	local S = ctx.State
	if ev.t == "waveStarted" then
		-- [JUICE] animated banner: "WAVE 12" (~1.3 s) / red "BOSS WAVE!" (~1.5 s, gentle shake).
		if ev.isBoss then
			Hud.banner(Ui.t("JUICE_BOSS_WAVE", nil, Ui.t("BOSS_WAVE")), Ui.Theme.bad, 1.5, "boss")
		else
			Hud.banner(Ui.t("JUICE_WAVE", { n = ev.wave }, Ui.t("WAVE") .. " " .. tostring(ev.wave)), Ui.Theme.text, 1.3, "wave")
		end
		ctx.Audio.onWaveStarted(ev.isBoss == true)
	elseif ev.t == "incomingAttack" then
		-- Decision 40: discreet warning only, never type or count.
		attackUntil = os.clock() + 6
		setPill(attackPill, true)
		if attackPulse then
			attackPulse:Cancel()
			attackPill.BackgroundColor3 = Ui.Theme.alertBg
			attackPulse:Play()
		end
		if ctx.Juice and type(ctx.Juice.whoosh) == "function" then
			ctx.Juice.whoosh(attackPill, true) -- [JUICE] small wind icon sweeping across the pill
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
			label = Ui.fitText(Ui.label(noticeList, "", {
				Size = UDim2.new(1, 0, 0, 24),
				TextSize = Ui.Type.body,
				TextColor3 = Ui.Theme.textDim,
				TextXAlignment = Enum.TextXAlignment.Center,
				TextWrapped = false,
				TextTruncate = Enum.TextTruncate.AtEnd,
			}), Ui.Type.body, true),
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

local function alertPill(text: string, bg: Color3, fg: Color3): TextLabel
	local l = Ui.label(root, text, {
		AnchorPoint = Vector2.new(0.5, 0),
		Size = UDim2.fromOffset(PILL_W, PILL_H),
		BackgroundTransparency = 0,
		BackgroundColor3 = bg,
		TextColor3 = fg,
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.label,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
		Visible = false,
		ZIndex = Ui.HudZ.info,
	})
	Ui.fitText(l, Ui.Type.label)
	Ui.round(l)
	return l
end

function Hud.start(c)
	ctx = c
	gui, root = Ui.screen("ETD_Hud", Ui.Layer.hud)
	gui.Enabled = false

	local bar = Ui.panel(root, {
		Name = "StatusBar",
		Position = UDim2.fromOffset(8, STATUS_Y),
		Size = UDim2.new(1, -16, 0, Hud.TOP_H),
		ZIndex = Ui.HudZ.info,
		Active = true, -- taps on the bar never reach the board
	})
	topBar = bar
	Ui.padding(bar, 4)
	local left = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 1, 0) }, bar)
	barLeft = left
	Ui.list(left, true, 4)
	chip(left, "gold", Ui.Theme.goldText, 1)
	chip(left, "income", Ui.Theme.good, 2)
	chip(left, "lives", Ui.Theme.text, 3)
	chip(left, "wave", Ui.Theme.text, 4)
	chip(left, "timer", Ui.Theme.text, 5)
	timerCaption = captions[#captions]

	-- Second row for the action buttons when they do not fit beside the chips.
	actionBar = Ui.panel(root, {
		Name = "ActionRow",
		AnchorPoint = Vector2.new(1, 0),
		Size = UDim2.fromOffset(0, Hud.TOP_H),
		Visible = false,
		ZIndex = Ui.HudZ.info,
		Active = true,
	})
	Ui.padding(actionBar, 4)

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
			TextWrapped = false,
			LayoutOrder = order,
			Variant = "secondary",
		}, onClick)
	end
	-- Full label when it fits, short emoji label otherwise (the layout measures both).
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

	bossPill = alertPill(Ui.t("NEXT_IS_BOSS", nil, "Next: BOSS WAVE"), Ui.Theme.bad, Ui.Theme.onAccent)
	attackPill = alertPill("🚨 " .. Ui.t("INCOMING_ATTACK"), Ui.Theme.alertBg, Ui.Theme.alertText)
	Ui.stroke(attackPill, Ui.Theme.alertText, 2)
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
		TextWrapped = false,
		TextScaled = true,
		Visible = false,
		ZIndex = Ui.HudZ.banner,
	})
	Ui.make("UITextSizeConstraint", { MaxTextSize = Ui.Type.banner, MinTextSize = 24 }, banner)
	noticeList = Ui.make("Frame", {
		BackgroundTransparency = 1,
		AnchorPoint = Vector2.new(0.5, 0),
		Size = UDim2.fromOffset(360, 120),
		ZIndex = Ui.HudZ.info,
	}, root)
	Ui.list(noticeList, false, 2, Enum.HorizontalAlignment.Center)
	toastList = Ui.make("Frame", {
		BackgroundTransparency = 1,
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0, Ui.layout.width / 2, 1, -(Hud.BOTTOM + 190)),
		Size = UDim2.fromOffset(600, 130),
		ZIndex = Ui.HudZ.toast,
	}, root)
	local tl = Ui.list(toastList, false, 4, Enum.HorizontalAlignment.Center)
	tl.VerticalAlignment = Enum.VerticalAlignment.Bottom

	Ui.onLayout(function()
		Hud.relayout()
	end)

	local S = ctx.State
	S.on("mode", function(m)
		gui.Enabled = m == "match"
		if m == "match" then
			local docks = mode == "docks"
			visible = { players = docks, wave = docks, shop = false }
		end
		Hud.relayout()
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
