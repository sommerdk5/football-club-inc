-- Small UI kit shared by all client controllers: theme, Locale wrapper, instance helpers,
-- element icons and the responsive layout (design-pixel root frames scaled with UIScale).
--
-- Every ScreenGui made with Ui.screen() gets a root Frame sized 1/s of the screen and a UIScale s,
-- so children are laid out in "design pixels" and scale uniformly (tap targets stay >= 44 px
-- because s is never below MIN_SCALE and buttons are >= 56 design px).
--
-- Chat (playtest 1): ScreenGuis use CoreUISafeInsets, which keeps clear of the Roblox top bar but
-- not of the default chat window (top-left below the top bar). Ui.layout.chatRight / chatBottom
-- give the design-px area the chat window may cover on wide screens; HUD and lobby lay out
-- around it. On compact (phone) layouts the chat is an overlay the player opens on demand, so
-- nothing is reserved there (0).
--
-- Playtest 2 (10 Dec): the Roblox player list (top right, below the top bar) covered the lobby
-- toolbar. Ui.layout.playerListW is the design-px column at the right edge kept free for it on
-- wide screens (0 on compact layouts, where it is an on-demand overlay, and when the game
-- disables the PlayerList core GUI). Ui.layout.width/height are the CoreUISafeInsets area (below
-- the Roblox top bar), measured with an empty probe ScreenGui.
-- Alpha style pass (Track 4): design tokens (Ui.Theme, Ui.Type, Ui.Space, Ui.Radius, Ui.Variant),
-- button states (Ui.styleButton / setSelected / setEnabled), shared toasts, pills, scroll lists,
-- Frame-built level pips and PC keyboard shortcuts with on-button key badges (Ui.bindKey /
-- Ui.keyHint, hidden on touch-only devices).
-- Text glyphs: GothamMedium/GothamBold have no arrows, box-drawing or misc symbols (☰ ▾ ▸ ⤢ ★ ✕
-- ♛ ● → − rendered as empty boxes). UI text uses ASCII, Latin-1 (· × »), or real emoji, which
-- Roblox draws with its colour emoji fallback; other icons are built from Frames.
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local TextChatService = game:GetService("TextChatService")
local GuiService = game:GetService("GuiService")
local StarterGui = game:GetService("StarterGui")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Locale = require(Shared:WaitForChild("Locale"))
local Config = require(Shared:WaitForChild("Config"))

local Looks = require(script.Parent.Looks)

local Ui = {}

-- ===== Design tokens (Track 4, alpha) =====================================================
-- One visual language for every screen: colours, type scale, spacing, radii and button
-- variants are defined here once; controllers use the tokens instead of literal values.
Ui.Theme = {
	panel = Color3.fromRGB(255, 255, 255),
	panelAlt = Color3.fromRGB(240, 244, 250),
	text = Color3.fromRGB(36, 44, 62),
	textDim = Color3.fromRGB(110, 120, 140),
	accent = Color3.fromRGB(52, 132, 255),
	good = Color3.fromRGB(56, 178, 96),
	bad = Color3.fromRGB(228, 72, 72),
	gold = Color3.fromRGB(240, 176, 30),
	stroke = Color3.fromRGB(200, 210, 225),
	neutral = Color3.fromRGB(200, 190, 170),
	-- Added for the alpha style pass (values taken from the literals the screens used before).
	warn = Color3.fromRGB(235, 150, 60), -- sell / caution
	goldText = Color3.fromRGB(150, 105, 0), -- prices on light backgrounds
	onAccent = Color3.new(1, 1, 1), -- text on coloured buttons
	selectedBg = Color3.fromRGB(226, 238, 255), -- own row / own box
	bossBg = Color3.fromRGB(255, 236, 236), -- boss rows
	alertBg = Color3.fromRGB(255, 236, 200), -- incoming-attack pill
	alertText = Color3.fromRGB(170, 90, 0),
	barBg = Color3.fromRGB(60, 60, 72), -- HP bar track
	shade = Color3.fromRGB(220, 230, 245), -- modal backdrop
	keyBg = Color3.fromRGB(36, 44, 62), -- keyboard-shortcut badge
	silver = Color3.fromRGB(165, 175, 190),
	bronze = Color3.fromRGB(205, 127, 50),
}
-- Type scale (design px). Captions < small < body < label < button < title < heading.
Ui.Type = {
	caption = 12,
	small = 13,
	body = 14,
	label = 16,
	button = 17,
	title = 20,
	heading = 26,
	display = 34,
	banner = 44,
}
-- Spacing scale (design px) and corner radii.
Ui.Space = { xs = 4, sm = 6, md = 8, lg = 12, xl = 16 }
Ui.Radius = { sm = 6, md = 10, lg = 14 }
-- Button variants: background + text colour. Hover/press = AutoButtonColor, disabled =
-- Ui.setEnabled, selected = Ui.setSelected (primary vs secondary).
Ui.Variant = {
	primary = { bg = Ui.Theme.accent, text = Ui.Theme.onAccent },
	success = { bg = Ui.Theme.good, text = Ui.Theme.onAccent },
	danger = { bg = Ui.Theme.bad, text = Ui.Theme.onAccent },
	warning = { bg = Ui.Theme.warn, text = Ui.Theme.onAccent },
	secondary = { bg = Ui.Theme.panelAlt, text = Ui.Theme.text },
	surface = { bg = Ui.Theme.panel, text = Ui.Theme.text },
}
Ui.FONT = Enum.Font.GothamMedium
Ui.FONT_BOLD = Enum.Font.GothamBold
Ui.TAP = 56 -- design px; * MIN_SCALE (0.8) = 44.8 real px
Ui.MIN_SCALE = 0.8
Ui.MAX_SCALE = 1.25

-- Glyphs double as the element "symbol" (Towers.json symbol: flame/drop/crystal/swirl).
-- Emoji only (colour emoji fallback); Neutral has no symbol (the shape alone says it).
Ui.GLYPH = {
	Fire = "🔥",
	Water = "💧",
	Earth = "💎",
	Air = "🌀",
	Neutral = "",
}

-- "<symbol> <Element>" without a leading space for symbol-less elements.
function Ui.elementTag(el: string?): string
	local g = (el and Ui.GLYPH[el]) or Ui.GLYPH.Neutral
	local name = Ui.elementName(el or "Neutral")
	return if g ~= "" then g .. " " .. name else name
end

-- ===== Locale ============================================================================

local function fmt(s: string, params: { [string]: any }?): string
	if not params then
		return s
	end
	return (string.gsub(s, "{(%w+)}", function(k)
		local v = params[k]
		return if v ~= nil then tostring(v) else "{" .. k .. "}"
	end))
end

-- Locale.t with an English fallback for keys not yet in Locale/en.luau (listed in the report).
function Ui.t(key: string, params: { [string]: any }?, fallback: string?): string
	local s = Locale.t(key, params)
	if s == key and fallback then
		return fmt(fallback, params)
	end
	return s
end

function Ui.errorText(reason: string?): string
	if reason then
		local key = "ERR_" .. reason
		local s = Locale.t(key)
		if s ~= key then
			return s
		end
	end
	return Locale.t("ERR_GENERIC")
end

function Ui.elementName(el: string?): string
	if not el then
		return ""
	end
	return Ui.t("ELEMENT_" .. string.upper(el), nil, el)
end

function Ui.formatTime(seconds: number): string
	local s = math.max(0, math.floor(seconds))
	return string.format("%d:%02d", s // 60, s % 60)
end

function Ui.formatNumber(n: number): string
	n = math.floor(n + 0.5)
	if n >= 1e6 then
		return string.format("%.1fM", n / 1e6)
	elseif n >= 1e4 then
		return string.format("%.1fk", n / 1e3)
	end
	return tostring(n)
end

-- ===== Colours =============================================================================

local function rgb(t: { number }): Color3
	return Color3.fromRGB(t[1], t[2], t[3])
end

function Ui.elementColor(el: string?): Color3
	local t = el and Config.Towers.towers[el]
	if t then
		return rgb(t.color)
	end
	return Ui.Theme.neutral
end

function Ui.monsterColor(def: any): Color3
	-- D-GFX-V1: the 3D rig's body colour (Looks override, e.g. berry neutrals, darker Earth) so
	-- the 2D icons match the models; falls back to Monsters.json.
	local look = def and def.id and Looks.monster[def.id]
	if look and look.color then
		return look.color
	end
	if def and def.model and def.model.color then
		return rgb(def.model.color)
	end
	return Ui.Theme.neutral
end

-- Readable text colour on an element background (Air is very light).
function Ui.onColor(c: Color3): Color3
	local lum = 0.299 * c.R + 0.587 * c.G + 0.114 * c.B
	return if lum > 0.7 then Ui.Theme.text else Color3.new(1, 1, 1)
end

-- ===== Instance helpers ==================================================================

function Ui.make(className: string, props: { [string]: any }?, parent: Instance?): any
	local inst = Instance.new(className)
	if props then
		local target: any = inst
		for k, v in props do
			target[k] = v
		end
	end
	if parent then
		inst.Parent = parent
	end
	return inst
end

function Ui.corner(parent: Instance, radius: number?)
	return Ui.make("UICorner", { CornerRadius = UDim.new(0, radius or 10) }, parent)
end

function Ui.round(parent: Instance)
	return Ui.make("UICorner", { CornerRadius = UDim.new(1, 0) }, parent)
end

function Ui.stroke(parent: Instance, color: Color3?, thickness: number?)
	return Ui.make("UIStroke", {
		Color = color or Ui.Theme.stroke,
		Thickness = thickness or 1,
		ApplyStrokeMode = Enum.ApplyStrokeMode.Border,
	}, parent)
end

function Ui.padding(parent: Instance, px: number)
	return Ui.make("UIPadding", {
		PaddingTop = UDim.new(0, px),
		PaddingBottom = UDim.new(0, px),
		PaddingLeft = UDim.new(0, px),
		PaddingRight = UDim.new(0, px),
	}, parent)
end

function Ui.list(parent: Instance, horizontal: boolean?, gap: number?, align: Enum.HorizontalAlignment?)
	return Ui.make("UIListLayout", {
		FillDirection = if horizontal then Enum.FillDirection.Horizontal else Enum.FillDirection.Vertical,
		Padding = UDim.new(0, gap or 6),
		SortOrder = Enum.SortOrder.LayoutOrder,
		HorizontalAlignment = align or Enum.HorizontalAlignment.Left,
		VerticalAlignment = if horizontal then Enum.VerticalAlignment.Center else Enum.VerticalAlignment.Top,
	}, parent)
end

function Ui.label(parent: Instance?, text: string, props: { [string]: any }?): TextLabel
	local l = Ui.make("TextLabel", {
		BackgroundTransparency = 1,
		Font = Ui.FONT,
		Text = text,
		TextColor3 = Ui.Theme.text,
		TextSize = 16,
		TextXAlignment = Enum.TextXAlignment.Left,
		TextWrapped = true,
		Size = UDim2.new(1, 0, 0, 22),
	})
	if props then
		local target: any = l
		for k, v in props do
			target[k] = v
		end
	end
	l.Parent = parent
	return l
end

-- Apply a button variant (Ui.Variant key) to a TextButton.
function Ui.styleButton(b: TextButton, variant: string)
	local v = Ui.Variant[variant] or Ui.Variant.primary
	b.BackgroundColor3 = v.bg
	b.TextColor3 = v.text
end

-- Button with the shared look. props.Variant (optional) picks a Ui.Variant before the other
-- props are applied, so an explicit BackgroundColor3 / TextColor3 still wins.
function Ui.button(parent: Instance?, text: string, props: { [string]: any }?, onClick: (() -> ())?): TextButton
	local b = Ui.make("TextButton", {
		AutoButtonColor = true,
		BackgroundColor3 = Ui.Theme.accent,
		Font = Ui.FONT_BOLD,
		Text = text,
		TextColor3 = Color3.new(1, 1, 1),
		TextSize = 18,
		TextWrapped = true,
		Size = UDim2.fromOffset(120, Ui.TAP),
	})
	if props then
		local variant = props.Variant
		if type(variant) == "string" then
			Ui.styleButton(b, variant)
		end
		local target: any = b
		for k, v in props do
			if k ~= "Variant" then
				target[k] = v
			end
		end
	end
	Ui.corner(b, Ui.Radius.md)
	if onClick then
		b.Activated:Connect(onClick)
	end
	b.Parent = parent
	return b
end

function Ui.setEnabled(b: TextButton, enabled: boolean)
	b.Active = enabled
	b.AutoButtonColor = enabled
	b.BackgroundTransparency = if enabled then 0 else 0.55
	b.TextTransparency = if enabled then 0 else 0.35
end

-- Toggle / chip state: selected = `on` variant (primary), otherwise `off` (secondary).
function Ui.setSelected(b: TextButton, selected: boolean, on: string?, off: string?)
	Ui.styleButton(b, if selected then on or "primary" else off or "secondary")
end

-- Small rounded badge (RANKED, BOSS, status tags). Text colour follows the background.
function Ui.pill(parent: Instance?, text: string, color: Color3, props: { [string]: any }?): TextLabel
	local l = Ui.label(nil, text, {
		BackgroundTransparency = 0,
		BackgroundColor3 = color,
		TextColor3 = Ui.onColor(color),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.caption,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
		Size = UDim2.fromOffset(80, 22),
	})
	if props then
		local target: any = l
		for k, v in props do
			target[k] = v
		end
	end
	Ui.corner(l, Ui.Radius.sm)
	l.Parent = parent
	return l
end

-- Standard vertical (or horizontal) scrolling list with a UIListLayout.
function Ui.scrollList(parent: Instance?, props: { [string]: any }?, gap: number?, horizontal: boolean?): ScrollingFrame
	local f = Ui.make("ScrollingFrame", {
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = if horizontal then 4 else 6,
		ScrollingDirection = if horizontal then Enum.ScrollingDirection.X else Enum.ScrollingDirection.Y,
		AutomaticCanvasSize = if horizontal then Enum.AutomaticSize.X else Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
		Size = UDim2.fromScale(1, 1),
	})
	if props then
		local target: any = f
		for k, v in props do
			target[k] = v
		end
	end
	Ui.list(f, horizontal, gap or Ui.Space.sm)
	f.Parent = parent
	return f
end

-- Toast row in `list` (a Frame with a vertical UIListLayout); keeps the newest `keep` (3) and
-- removes itself after `seconds` (3). Shared by the HUD and the lobby.
function Ui.toast(list: Instance, text: string, kind: string?, seconds: number?, keep: number?): TextLabel
	local color = if kind == "bad" then Ui.Theme.bad elseif kind == "good" then Ui.Theme.good else Ui.Theme.text
	local t = Ui.label(list, text, {
		Size = UDim2.fromOffset(0, 38),
		AutomaticSize = Enum.AutomaticSize.X,
		BackgroundTransparency = 0.04,
		BackgroundColor3 = Ui.Theme.panel,
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.button,
		TextColor3 = color,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
		LayoutOrder = os.clock() * 1000 // 1,
	})
	Ui.corner(t, Ui.Radius.md)
	Ui.stroke(t, if kind == "bad" or kind == "good" then color else Ui.Theme.stroke, 1)
	Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 14), PaddingRight = UDim.new(0, 14) }, t)
	local labels = {}
	for _, ch in list:GetChildren() do
		if ch:IsA("GuiObject") then
			table.insert(labels, ch)
		end
	end
	table.sort(labels, function(x, y)
		return x.LayoutOrder < y.LayoutOrder
	end)
	for i = 1, #labels - (keep or 3) do
		labels[i]:Destroy()
	end
	task.delay(seconds or 3, function()
		if t.Parent then
			t:Destroy()
		end
	end)
	return t
end

-- ===== Keyboard shortcuts (PC) ===========================================================
-- Ui.bindKey registers a handler; one InputBegan connection (Ui.start) dispatches. Handlers are
-- skipped while the player types (chat / text box: gameProcessed or a focused TextBox).
-- Ui.keyHint puts a small key badge on a button; badges are hidden on touch-only devices.

local keyHandlers: { [Enum.KeyCode]: { () -> () } } = {}
local keyHints: { [TextLabel]: boolean } = setmetatable({}, { __mode = "k" }) :: any

function Ui.bindKey(key: Enum.KeyCode, fn: () -> ())
	local list = keyHandlers[key]
	if not list then
		list = {}
		keyHandlers[key] = list
	end
	table.insert(list, fn)
end

function Ui.keyHint(parent: GuiObject, key: string, left: boolean?): TextLabel
	local l = Ui.label(parent, key, {
		Name = "KeyHint",
		AnchorPoint = Vector2.new(if left then 0 else 1, 0),
		Position = if left then UDim2.fromOffset(3, 3) else UDim2.new(1, -3, 0, 3),
		Size = UDim2.fromOffset(0, 16),
		AutomaticSize = Enum.AutomaticSize.X,
		BackgroundTransparency = 0.25,
		BackgroundColor3 = Ui.Theme.keyBg,
		TextColor3 = Color3.new(1, 1, 1),
		Font = Ui.FONT_BOLD,
		TextSize = 11,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
		ZIndex = parent.ZIndex + 2,
		Visible = not Ui.layout.touch,
	})
	Ui.corner(l, 4)
	Ui.make("UIPadding", { PaddingLeft = UDim.new(0, 4), PaddingRight = UDim.new(0, 4) }, l)
	keyHints[l] = true
	return l
end

local function refreshKeyHints()
	local show = not Ui.layout.touch
	-- Badges stay >= 11 real px (11 design px is 10.4 px at 1280x720).
	local size = math.max(11, math.ceil(11 / math.max(0.01, Ui.layout.scale)))
	for l in keyHints do
		l.Visible = show
		l.TextSize = size
		l.Size = UDim2.fromOffset(0, size + 5)
	end
end

-- Level pips built from Frames (the "●" glyph renders as a box): `filled` of `total` small
-- squares in a row, `size` design px each.
function Ui.levelPips(parent: Instance, filled: number, total: number, size: number, color: Color3): Frame
	local holder = Ui.make("Frame", {
		BackgroundTransparency = 1,
		Size = UDim2.fromOffset(total * (size + 3) - 3, size),
	}, parent)
	for i = 1, total do
		local pip = Ui.make("Frame", {
			Position = UDim2.fromOffset((i - 1) * (size + 3), 0),
			Size = UDim2.fromOffset(size, size),
			BackgroundColor3 = if i <= filled then color else Ui.Theme.stroke,
			BorderSizePixel = 0,
		}, holder)
		Ui.corner(pip, 2)
	end
	return holder
end

function Ui.panel(parent: Instance?, props: { [string]: any }?): Frame
	local f = Ui.make("Frame", {
		BackgroundColor3 = Ui.Theme.panel,
		BackgroundTransparency = 0.04,
		BorderSizePixel = 0,
	})
	if props then
		local target: any = f
		for k, v in props do
			target[k] = v
		end
	end
	Ui.corner(f, Ui.Radius.lg)
	Ui.stroke(f)
	f.Parent = parent
	return f
end

-- Colour + shape + symbol icon for an element (Fire spire, Water dome, Earth block, Air ring).
function Ui.elementIcon(parent: Instance?, el: string, size: number): Frame
	local holder = Ui.make("Frame", {
		BackgroundTransparency = 1,
		Size = UDim2.fromOffset(size, size),
	}, parent)
	local color = Ui.elementColor(el)
	local def = Config.Towers.towers[el]
	local shapeName = def and def.shape or "dot"
	local shape = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		BackgroundColor3 = color,
		BorderSizePixel = 0,
		Size = UDim2.fromScale(0.78, 0.78),
	}, holder)
	if shapeName == "spire" then
		shape.Size = UDim2.fromScale(0.62, 0.62)
		shape.Rotation = 45
		Ui.corner(shape, 4)
	elseif shapeName == "dome" then
		Ui.round(shape)
	elseif shapeName == "block" then
		Ui.corner(shape, 3)
	elseif shapeName == "ring" then
		shape.BackgroundTransparency = 1
		Ui.round(shape)
		Ui.make("UIStroke", { Color = Color3.fromRGB(120, 170, 220), Thickness = math.max(3, size * 0.1) }, shape)
	else
		Ui.round(shape)
	end
	Ui.label(holder, Ui.GLYPH[el] or Ui.GLYPH.Neutral, {
		Size = UDim2.fromScale(1, 1),
		TextXAlignment = Enum.TextXAlignment.Center,
		TextSize = math.floor(size * 0.5),
		ZIndex = 2,
	})
	return holder
end

-- Monster icon in the same vocabulary as the 3D look (Looks.monster): body colour, silhouette
-- family (ball / block / diamond / disc / puck / column / wedge / spike), element-coloured rim
-- + element symbol, and a gold rim + crown for bosses.
function Ui.monsterIcon(parent: Instance?, def: any, size: number): Frame
	local holder = Ui.make("Frame", {
		BackgroundTransparency = 1,
		Size = UDim2.fromOffset(size, size),
	}, parent)
	local look = def and Looks.monster[def.id]
	local family = look and look.family or "ball"
	local boss = look ~= nil and look.boss == true
	local element = def and def.element or "Neutral"
	local shape = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		BackgroundColor3 = Ui.monsterColor(def),
		BorderSizePixel = 0,
		Size = UDim2.fromScale(0.86, 0.86),
	}, holder)
	if family == "ball" then
		Ui.round(shape)
	elseif family == "block" then
		Ui.corner(shape, math.max(2, size // 10))
	elseif family == "diamond" or family == "spike" then
		shape.Size = UDim2.fromScale(0.64, 0.64)
		shape.Rotation = 45
		Ui.corner(shape, if family == "diamond" then 4 else 0)
	elseif family == "disc" then
		shape.BackgroundTransparency = 1
		Ui.round(shape)
	elseif family == "puck" then
		shape.Size = UDim2.fromScale(0.9, 0.58)
		Ui.round(shape)
	elseif family == "column" then
		shape.Size = UDim2.fromScale(0.52, 0.9)
		Ui.corner(shape, math.max(3, size // 6))
	elseif family == "wedge" then
		shape.Size = UDim2.fromScale(0.8, 0.5)
		shape.Rotation = -25
		Ui.corner(shape, 3)
	end
	local rim = if boss then Ui.Theme.gold elseif family == "disc" then Ui.monsterColor(def):Lerp(Color3.fromRGB(120, 170, 220), 0.4)
		else Ui.elementColor(element):Lerp(Color3.new(0, 0, 0), 0.2)
	Ui.make("UIStroke", {
		Color = rim,
		Thickness = if boss or family == "disc" then math.max(3, size * 0.08) else 2,
		ApplyStrokeMode = Enum.ApplyStrokeMode.Border,
	}, shape)
	Ui.label(holder, Ui.GLYPH[element] or Ui.GLYPH.Neutral, {
		Size = UDim2.fromScale(1, 1),
		TextXAlignment = Enum.TextXAlignment.Center,
		TextSize = math.floor(size * 0.45),
		ZIndex = 2,
	})
	if boss then
		Ui.crown(holder, size)
	end
	return holder
end

-- Disclosure chevron from two Frame bars (">" closed, "v" open), 16x16 design px. Returns the
-- holder and a setter; replaces the ▸ / ▾ glyphs.
function Ui.chevron(parent: Instance, color: Color3?): (Frame, (boolean) -> ())
	local holder = Ui.make("Frame", {
		BackgroundTransparency = 1,
		Size = UDim2.fromOffset(16, 16),
	}, parent)
	local bars = {}
	for i = 1, 2 do
		bars[i] = Ui.make("Frame", {
			AnchorPoint = Vector2.new(0.5, 0.5),
			Size = UDim2.fromOffset(10, 3),
			BackgroundColor3 = color or Ui.Theme.text,
			BorderSizePixel = 0,
		}, holder)
		Ui.corner(bars[i], 1)
	end
	local function set(open: boolean)
		if open then -- "v"
			bars[1].Position = UDim2.fromOffset(5, 8)
			bars[1].Rotation = 45
			bars[2].Position = UDim2.fromOffset(11, 8)
			bars[2].Rotation = -45
		else -- ">"
			bars[1].Position = UDim2.fromOffset(8, 5)
			bars[1].Rotation = 45
			bars[2].Position = UDim2.fromOffset(8, 11)
			bars[2].Rotation = -45
		end
	end
	set(false)
	return holder, set
end

-- Settings gear from Frames (four rotated bars = eight teeth, a disc, a hole in `bg`), centred
-- in `parent`, 26x26 design px; replaces the ⚙ glyph.
function Ui.gear(parent: Instance, color: Color3, bg: Color3): Frame
	local holder = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(26, 26),
		BackgroundTransparency = 1,
		ZIndex = 2,
	}, parent)
	for i = 0, 3 do
		Ui.make("Frame", {
			AnchorPoint = Vector2.new(0.5, 0.5),
			Position = UDim2.fromScale(0.5, 0.5),
			Size = UDim2.fromOffset(24, 6),
			Rotation = i * 45,
			BackgroundColor3 = color,
			BorderSizePixel = 0,
			ZIndex = 2,
		}, holder)
	end
	local disc = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(17, 17),
		BackgroundColor3 = color,
		BorderSizePixel = 0,
		ZIndex = 3,
	}, holder)
	Ui.round(disc)
	local hole = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(7, 7),
		BackgroundColor3 = bg,
		BorderSizePixel = 0,
		ZIndex = 4,
	}, holder)
	Ui.round(hole)
	return holder
end

-- Small gold crown from Frames (band + three rotated-square points), centred on the top edge of
-- `parent` (a fonts-safe replacement for the ♛ glyph).
function Ui.crown(parent: Instance, size: number): Frame
	local w = math.max(12, math.floor(size * 0.5))
	local h = math.max(8, math.floor(size * 0.3))
	local crown = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0),
		Size = UDim2.fromOffset(w, h),
		BackgroundTransparency = 1,
		ZIndex = 3,
	}, parent)
	local dark = Ui.Theme.gold:Lerp(Color3.new(0, 0, 0), 0.35)
	local band = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.fromScale(0.5, 1),
		Size = UDim2.new(1, 0, 0.45, 0),
		BackgroundColor3 = Ui.Theme.gold,
		BorderSizePixel = 0,
		ZIndex = 4,
	}, crown)
	Ui.corner(band, 2)
	Ui.stroke(band, dark, 1)
	local p = math.max(5, math.floor(h * 0.55))
	for i, x in { 0.12, 0.5, 0.88 } do
		local point = Ui.make("Frame", {
			AnchorPoint = Vector2.new(0.5, 0.5),
			Position = UDim2.new(x, 0, 0.5, if i == 2 then -2 else 0),
			Size = UDim2.fromOffset(p, p),
			Rotation = 45,
			BackgroundColor3 = Ui.Theme.gold,
			BorderSizePixel = 0,
			ZIndex = 3,
		}, crown)
		Ui.stroke(point, dark, 1)
	end
	return crown
end

-- ===== Responsive layout ==================================================================
-- Responsive pass (owner bug: wave info behind a menu on iPad). Ui.layout.class is the size
-- class of the safe area (below the Roblox top bar, inside the notch insets), measured in real px:
--   phone   - shorter side < PHONE_SHORT (phones in landscape and portrait, tiny windows);
--   tablet  - not a phone, touch device (TouchEnabled without a mouse, or without a keyboard);
--   desktop - everything else (PC, laptop, iPad with mouse + keyboard).
-- Ui.layout.touch stays the input flag (touch only, no mouse); Ui.layout.tap is true whenever
-- controls must be finger-sized (touch input, or any phone / tablet class - an iPad with a mouse
-- is still a finger device). Ui.layout.compact = phone (kept
-- for existing callers, e.g. the camera fit). Reserves for the Roblox chat window and player list
-- exist on desktop only: on phones and tablets both are closed overlays opened from the top bar.
-- Tablets use their own design reference (1024 x 720) so they are scaled ~1.0 instead of 0.8.
-- Ui.layout.textMin / captionMin are the design-px font sizes that give the readable minimum in
-- real px (primary 14 phone / 16 tablet+PC; captions 12 / 13); Ui.fitText keeps a label at or
-- above them across layout changes.

Ui.layout = {
	scale = 1,
	class = "desktop",
	phone = false,
	tablet = false,
	desktop = true,
	compact = false,
	touch = false,
	tap = false,
	portrait = false,
	width = 1280,
	height = 760,
	chatRight = 0,
	chatBottom = 0,
	playerListW = 0,
	textMin = 16,
	captionMin = 13,
}

local PHONE_SHORT = 500 -- real px: a safe area whose shorter side is below this is a phone
-- Readable minimum text sizes in real px per class: { primary, secondary (captions) }.
local TEXT_MIN = { phone = { 14, 12 }, tablet = { 16, 13 }, desktop = { 16, 13 } }

-- Real px kept free at the right edge for the Roblox player list on wide screens (list about
-- 200-230 px wide incl. its edge offset, plus margin), plus one column per leaderstats value
-- (D-LB-ALPHA: lobby servers show a "Wins" column; match servers have none).
local PLAYER_LIST_RESERVE = 250
local PLAYER_LIST_STAT_RESERVE = 80

-- Number of leaderstats columns the Roblox player list shows for this game (0-4).
local function statColumns(): number
	local lp = Players.LocalPlayer
	local ls = if lp then lp:FindFirstChild("leaderstats") else nil
	if not ls then
		return 0
	end
	local n = 0
	for _, v in ls:GetChildren() do
		if v:IsA("ValueBase") then
			n += 1
		end
	end
	return math.min(n, 4)
end

-- Default TextChatService window plus margin, in real px, when its size cannot be read.
local CHAT_FALLBACK = Vector2.new(430, 260)
local CHAT_MARGIN = 8

-- Bottom-right corner (real px, measured from the top-left of the screen area below the inset)
-- of the chat window if it sits at the top-left (default); Vector2.zero if there is none.
local function chatCorner(): Vector2
	local okCfg, cfg = pcall(function()
		return TextChatService.ChatWindowConfiguration
	end)
	if not okCfg or not cfg then
		return CHAT_FALLBACK -- legacy chat also sits top-left
	end
	local okEnabled, enabled = pcall(function()
		return cfg.Enabled
	end)
	if okEnabled and enabled == false then
		return Vector2.zero
	end
	local okAlign, h, v = pcall(function()
		return cfg.HorizontalAlignment, cfg.VerticalAlignment
	end)
	if okAlign and (h == Enum.HorizontalAlignment.Right or v == Enum.VerticalAlignment.Bottom) then
		return Vector2.zero -- moved away from our top-left area
	end
	local okAbs, pos, size = pcall(function()
		return cfg.AbsolutePosition, cfg.AbsoluteSize
	end)
	if okAbs and typeof(pos) == "Vector2" and typeof(size) == "Vector2" and size.X > 0 and size.Y > 0 then
		-- Conservative: the inset is not subtracted from the bottom edge.
		return Vector2.new(pos.X + size.X + CHAT_MARGIN, pos.Y + size.Y + CHAT_MARGIN)
	end
	return CHAT_FALLBACK
end

local function playerListShown(): boolean
	local ok, enabled = pcall(function()
		return StarterGui:GetCoreGuiEnabled(Enum.CoreGuiType.PlayerList)
	end)
	return not ok or enabled ~= false
end

-- Labels registered with Ui.fitText: base design size + role; re-applied on every layout change.
local fitted: { [Instance]: { base: number, secondary: boolean } } = setmetatable({}, { __mode = "k" }) :: any

-- Design-px text size for `base` that is never below the class minimum (real px / scale).
-- `secondary` = captions, key badges and other metadata (lower minimum).
function Ui.textSize(base: number, secondary: boolean?): number
	local L = Ui.layout
	return math.max(base, if secondary then L.captionMin else L.textMin)
end

-- Applies Ui.textSize to a TextLabel / TextButton now and after every layout change.
function Ui.fitText<T>(obj: T, base: number?, secondary: boolean?): T
	local o: any = obj
	local b = base or o.TextSize
	fitted[o] = { base = b, secondary = secondary == true }
	o.TextSize = Ui.textSize(b, secondary)
	return obj
end

local function refreshFitted()
	for o, f in fitted do
		local size = Ui.textSize(f.base, f.secondary)
		local inst: any = o
		if inst.Parent and inst.TextSize ~= size then
			inst.TextSize = size
		end
	end
end

local roots: { { root: Frame, scale: UIScale } } = {}
local layoutListeners: { (any) -> () } = {}
local probe: ScreenGui? = nil -- empty ScreenGui with the same insets as Ui.screen()

-- Real-px size of the area our ScreenGuis cover (below the Roblox top bar, inside safe areas).
local function safeArea(vp: Vector2): Vector2
	local p = probe
	if p and p.AbsoluteSize.X > 0 and p.AbsoluteSize.Y > 0 then
		return p.AbsoluteSize
	end
	local ok, inset = pcall(function()
		return GuiService:GetGuiInset()
	end)
	local top = if ok and typeof(inset) == "Vector2" then inset.Y else 0
	return Vector2.new(vp.X, math.max(1, vp.Y - top))
end

local function classify(area: Vector2): string
	if math.min(area.X, area.Y) < PHONE_SHORT then
		return "phone"
	end
	local tablet = UserInputService.TouchEnabled
		and (not UserInputService.MouseEnabled or not UserInputService.KeyboardEnabled)
	return if tablet then "tablet" else "desktop"
end

local function computeLayout()
	local cam = workspace.CurrentCamera
	local vp = if cam then cam.ViewportSize else Vector2.new(1280, 760)
	local area = safeArea(vp)
	local class = classify(area)
	local s = if class == "tablet"
		then math.clamp(math.min(area.X / 1024, area.Y / 720), Ui.MIN_SCALE, Ui.MAX_SCALE)
		else math.clamp(math.min(vp.X / 1280, vp.Y / 760), Ui.MIN_SCALE, Ui.MAX_SCALE)
	local L = Ui.layout
	local touch = UserInputService.TouchEnabled and not UserInputService.MouseEnabled
	local desktop = class == "desktop"
	-- Chat window / player list reserves: desktop only (overlays on demand on touch devices).
	local chat = if desktop then chatCorner() else Vector2.zero
	local chatRight = math.ceil(chat.X / s)
	local chatBottom = math.ceil(chat.Y / s)
	local width, height = area.X / s, area.Y / s
	local playerListW = if desktop and playerListShown()
		then math.ceil((PLAYER_LIST_RESERVE + statColumns() * PLAYER_LIST_STAT_RESERVE) / s)
		else 0
	local mins = TEXT_MIN[class]
	local textMin = math.ceil(mins[1] / s)
	local captionMin = math.ceil(mins[2] / s)
	if
		L.scale == s
		and L.class == class
		and L.touch == touch
		and L.width == width
		and L.height == height
		and L.chatRight == chatRight
		and L.chatBottom == chatBottom
		and L.playerListW == playerListW
	then
		return
	end
	L.scale = s
	L.class = class
	L.phone = class == "phone"
	L.tablet = class == "tablet"
	L.desktop = desktop
	L.compact = class == "phone"
	L.touch = touch
	L.tap = touch or class ~= "desktop"
	L.portrait = height > width
	L.width = width
	L.height = height
	L.chatRight = chatRight
	L.chatBottom = chatBottom
	L.playerListW = playerListW
	L.textMin = textMin
	L.captionMin = captionMin
	for _, r in roots do
		r.scale.Scale = s
		r.root.Size = UDim2.fromScale(1 / s, 1 / s)
	end
	refreshKeyHints()
	refreshFitted()
	for _, fn in layoutListeners do
		task.spawn(fn, L)
	end
end

function Ui.onLayout(fn: (any) -> ())
	table.insert(layoutListeners, fn)
	fn(Ui.layout)
end

-- DisplayOrder of every ScreenGui (one table; see docs/alpha/14_responsive_ui.md). Critical
-- match info (status bar, boss banner, alerts) is above every non-modal panel; modal dialogs
-- (results, settings) are on top. All use ScreenInsets = CoreUISafeInsets (Ui.screen).
Ui.Layer = {
	lobby = 1, -- ETD_Lobby
	bottomPanels = 3, -- ETD_TowerMenu (build bar, tower panel), ETD_MonsterCard
	tips = 4, -- ETD_Tips (first-match tip card)
	pointer = 5, -- ETD_Pointer (InputController tooltip)
	hud = 6, -- ETD_Hud (status bar, action buttons, docks / drawer, alerts, toasts)
	info = 7, -- ETD_BossBar (boss HP banner)
	results = 10, -- ETD_Results (modal)
	settings = 20, -- ETD_Settings (modal)
}
-- ZIndex inside ETD_Hud's root (ZIndexBehavior.Sibling): docks below toasts below info.
Ui.HudZ = { dock = 1, toast = 3, banner = 4, info = 6 }

-- Returns (screenGui, root). Build everything inside `root` in design pixels.
function Ui.screen(name: string, displayOrder: number?): (ScreenGui, Frame)
	local playerGui = Players.LocalPlayer:WaitForChild("PlayerGui")
	local gui = Ui.make("ScreenGui", {
		Name = name,
		ResetOnSpawn = false,
		ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
		DisplayOrder = displayOrder or 0,
		ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets,
	}, playerGui)
	local s = Ui.layout.scale
	local root = Ui.make("Frame", {
		Name = "Root",
		BackgroundTransparency = 1,
		Size = UDim2.fromScale(1 / s, 1 / s),
	}, gui)
	local scale = Ui.make("UIScale", { Scale = s }, root)
	table.insert(roots, { root = root, scale = scale })
	return gui, root
end

local cameraConn: RBXScriptConnection? = nil
local function watchCamera()
	if cameraConn then
		cameraConn:Disconnect()
	end
	local cam = workspace.CurrentCamera
	if cam then
		cameraConn = cam:GetPropertyChangedSignal("ViewportSize"):Connect(computeLayout)
	end
	computeLayout()
end

function Ui.start(_ctx)
	local playerGui = Players.LocalPlayer:WaitForChild("PlayerGui")
	local p = Ui.make("ScreenGui", {
		Name = "ETD_LayoutProbe",
		ResetOnSpawn = false,
		ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets,
	}, playerGui)
	probe = p
	p:GetPropertyChangedSignal("AbsoluteSize"):Connect(computeLayout)
	-- The game or the player may turn the player list core GUI on/off.
	pcall(function()
		StarterGui.CoreGuiChangedSignal:Connect(function()
			computeLayout()
		end)
	end)
	workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(watchCamera)
	-- Keyboard shortcuts (Ui.bindKey): ignored while typing in chat or a text box.
	UserInputService.InputBegan:Connect(function(input, processed)
		if processed or input.UserInputType ~= Enum.UserInputType.Keyboard then
			return
		end
		if UserInputService:GetFocusedTextBox() then
			return
		end
		local list = keyHandlers[input.KeyCode]
		if list then
			for _, fn in list do
				task.spawn(fn)
			end
		end
	end)
	UserInputService.LastInputTypeChanged:Connect(computeLayout)
	-- D-LB-ALPHA: the lobby adds a leaderstats column to the player list (wider reserve).
	local lp = Players.LocalPlayer
	local function onPlayerChild(child: Instance)
		if child.Name == "leaderstats" then
			computeLayout()
		end
	end
	lp.ChildAdded:Connect(onPlayerChild)
	lp.ChildRemoved:Connect(onPlayerChild)
	-- Re-layout when the chat window is resized, moved, enabled or disabled.
	pcall(function()
		local cfg = TextChatService.ChatWindowConfiguration
		for _, prop in { "AbsoluteSize", "AbsolutePosition", "Enabled", "HorizontalAlignment", "VerticalAlignment" } do
			pcall(function()
				cfg:GetPropertyChangedSignal(prop):Connect(computeLayout)
			end)
		end
	end)
	watchCamera()
end

-- x position (design px) for a panel of width w centred on the screen but kept right of the
-- chat window (when it reaches down to `top`).
function Ui.centreX(w: number, top: number): number
	local L = Ui.layout
	local x = L.width / 2 - w / 2
	if L.chatRight > 0 and top < L.chatBottom then
		x = math.max(x, L.chatRight + 8)
	end
	return math.max(8, math.min(x, L.width - 8 - w))
end

return Ui
