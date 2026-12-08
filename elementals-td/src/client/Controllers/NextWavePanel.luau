-- Next wave preview (Decision 64) from MatchState.nextWave (= Waves.describe output):
-- type, count, HP, speed, element, weak to / resists, boss flag.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Ui = require(script.Parent.Ui)

local NextWavePanel = {}

local ctx: any
local panel: Frame
local title: TextLabel
local list: ScrollingFrame
local lastKey = ""

local function elName(el: string?): string?
	return if el then Ui.elementName(el) else nil
end

local function refresh()
	local S = ctx.State
	local groups = S.nextWave or {}
	local boss = false
	local keyParts = { tostring(S.wave) }
	for _, g in groups do
		boss = boss or g.isBoss == true
		table.insert(keyParts, tostring(g.id) .. ":" .. tostring(g.count) .. ":" .. tostring(g.hp))
	end
	title.Text = Ui.t("WAVE") .. " " .. tostring((S.wave or 0) + 1) .. (if boss then "  ·  " .. Ui.t("BOSS_WAVE") else "")
	title.TextColor3 = if boss then Ui.Theme.bad else Ui.Theme.text
	local key = table.concat(keyParts, "|")
	if key == lastKey then
		return
	end
	lastKey = key
	for _, ch in list:GetChildren() do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end
	for i, g in groups do
		local def = Config.monsterById[g.id]
		local row = Ui.make("Frame", {
			Size = UDim2.new(1, -8, 0, 76),
			BackgroundColor3 = if g.isBoss then Color3.fromRGB(255, 236, 236) else Ui.Theme.panelAlt,
			LayoutOrder = i,
		}, list)
		Ui.corner(row, 10)
		local swatch = Ui.make("Frame", {
			Position = UDim2.fromOffset(8, 10),
			Size = UDim2.fromOffset(40, 40),
			BackgroundColor3 = Ui.monsterColor(def),
		}, row)
		Ui.round(swatch)
		Ui.label(swatch, Ui.GLYPH[g.element] or Ui.GLYPH.Neutral, {
			Size = UDim2.fromScale(1, 1),
			TextSize = 20,
			TextXAlignment = Enum.TextXAlignment.Center,
		})
		local name = (g.name or g.id) .. "  ×" .. tostring(g.count)
		if g.isBoss then
			name ..= "  ·  " .. Ui.t("BOSS", nil, "BOSS")
		end
		Ui.label(row, name, { Position = UDim2.fromOffset(56, 4), Size = UDim2.new(1, -64, 0, 22), Font = Ui.FONT_BOLD, TextSize = 16 })
		Ui.label(row, Ui.t("WAVE_LINE", {
			hp = Ui.formatNumber(g.hp or 0),
			spd = string.format("%.1f", g.speed or 0),
			armor = g.armor or 0,
		}, "HP {hp} · Speed {spd} · Armor {armor}"), {
			Position = UDim2.fromOffset(56, 26),
			Size = UDim2.new(1, -64, 0, 20),
			TextSize = 13,
		})
		local rel = {}
		table.insert(rel, Ui.elementName(g.element or "Neutral"))
		if g.weakTo then
			table.insert(rel, Ui.t("WEAK_TO", { el = elName(g.weakTo) }, "Weak to {el}"))
		end
		if g.resists then
			table.insert(rel, Ui.t("RESISTS", { el = elName(g.resists) }, "Resists {el}"))
		end
		Ui.label(row, table.concat(rel, " · "), {
			Position = UDim2.fromOffset(56, 46),
			Size = UDim2.new(1, -64, 0, 20),
			TextSize = 13,
			TextColor3 = Ui.Theme.textDim,
		})
	end
end

function NextWavePanel.start(c)
	ctx = c
	panel = Ui.panel(nil, { Name = "NextWave" })
	Ui.padding(panel, 10)
	Ui.label(panel, Ui.t("NEXT_WAVE", nil, "Next wave"), { Size = UDim2.new(1, 0, 0, 18), TextSize = 13, TextColor3 = Ui.Theme.textDim })
	title = Ui.label(panel, "", { Position = UDim2.fromOffset(0, 18), Size = UDim2.new(1, 0, 0, 26), Font = Ui.FONT_BOLD, TextSize = 20 })
	list = Ui.make("ScrollingFrame", {
		Position = UDim2.fromOffset(0, 50),
		Size = UDim2.new(1, 0, 1, -50),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
	}, panel)
	Ui.list(list, false, 6)
	ctx.Hud.dock("wave", panel)

	ctx.State.on("state", refresh)
	ctx.State.on("init", function()
		lastKey = ""
		refresh()
	end)
end

return NextWavePanel
