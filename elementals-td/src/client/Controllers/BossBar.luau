-- Boss HP banner (playtest 1: "hard to see how much life the boss has"). While a boss (Guardian /
-- Titan) is alive on the board the player is looking at, a banner under the top bar shows its
-- icon, name, wave, a large HP bar and the remaining HP: absolute + percent when the snapshot's
-- hpCode lets the client derive the exact max HP (MonsterStats), percent only otherwise.
-- Several bosses: the picked one (info card) or else the oldest is shown, plus "+N more".
-- Tapping the banner opens the boss's info card. Kept clear of the chat window (Ui.centreX).
-- Alpha style pass (Track 4): shared tokens (colours, type scale, radii); sub-line text is only
-- written when it changes.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local MonsterStats = require(Shared.Logic.MonsterStats)

local Ui = require(script.Parent.Ui)

local BossBar = {}

local W = 460
local H = 66
local BAR_COLOR = Color3.fromRGB(235, 80, 60)

local ctx: any
local gui: ScreenGui
local frame: TextButton
local iconHolder: Frame
local nameLabel: TextLabel
local subLabel: TextLabel
local barFill: Frame
local hpLabel: TextLabel
local shownType: string? = nil
local shown: { slot: number, id: number }? = nil
local offsetShown = -1

local function setOffset(h: number)
	if offsetShown ~= h then
		offsetShown = h
		ctx.Hud.setTopStackOffset(h)
	end
end

local function layout()
	local L = Ui.layout
	local w = math.min(W, L.width - 16)
	frame.Size = UDim2.fromOffset(w, H)
	frame.Position = UDim2.fromOffset(Ui.centreX(w, ctx.Hud.TOP), ctx.Hud.TOP)
end

local function refresh()
	local S = ctx.State
	local slot = if S.inMatch() then S.slotOf(S.viewing or S.you) else nil
	local list = slot and S.snapshots[slot]
	local main, mainPicked, count = nil, false, 0
	if list then
		local pick = S.pickedMonster
		for _, m in list do
			if MonsterStats.isBoss(m.typeId) then
				count += 1
				local picked = pick ~= nil and pick.slot == slot and pick.id == m.id
				if picked then
					main, mainPicked = m, true
				elseif not mainPicked and (main == nil or m.id < main.id) then
					main = m
				end
			end
		end
	end
	if not main or not slot then
		frame.Visible = false
		shown = nil
		setOffset(0)
		return
	end
	frame.Visible = true
	shown = { slot = slot, id = main.id }
	setOffset(H + 6)
	local def = Config.monsterById[main.typeId]
	if main.typeId ~= shownType then
		shownType = main.typeId
		for _, ch in iconHolder:GetChildren() do
			ch:Destroy()
		end
		local icon = Ui.monsterIcon(iconHolder, def, 46)
		icon.Position = UDim2.fromOffset(0, 0)
	end
	local name = def and def.name or tostring(main.typeId) -- the icon carries the boss crown
	if count > 1 then
		name ..= "  " .. Ui.t("BOSS_MORE", { n = count - 1 })
	end
	if nameLabel.Text ~= name then
		nameLabel.Text = name
	end
	local kind, wave = MonsterStats.decode(main.hpCode)
	local element = def and def.element or "Neutral"
	local sub = Ui.elementTag(element)
	if kind == "wave" and wave then
		sub ..= "  ·  " .. Ui.t("BOSS_FROM_WAVE", { n = wave })
	end
	if subLabel.Text ~= sub then
		subLabel.Text = sub
	end
	subLabel.TextColor3 = Ui.elementColor(element):Lerp(Ui.Theme.text, 0.55)

	local frac = math.clamp(main.hp or 0, 0, 1)
	local pct = math.floor(frac * 100 + 0.5)
	if frac > 0 and pct == 0 then
		pct = 1
	end
	barFill.Size = UDim2.fromScale(math.max(0.02, frac), 1)
	local maxHp = MonsterStats.maxHp(main.typeId, main.hpCode)
	if maxHp then
		local hp = math.max(1, math.floor(frac * maxHp + 0.5))
		hpLabel.Text = Ui.t("BOSS_HP", { hp = Ui.formatNumber(hp), max = Ui.formatNumber(maxHp) }) .. "  ·  " .. pct .. "%"
	else
		hpLabel.Text = Ui.t("BOSS_HP_PCT", { pct = pct })
	end
end

function BossBar.start(c)
	ctx = c
	local root
	gui, root = Ui.screen("ETD_BossBar", 2)
	gui.Enabled = false

	frame = Ui.make("TextButton", {
		Name = "BossBanner",
		AutoButtonColor = false,
		Text = "",
		BackgroundColor3 = Ui.Theme.panel,
		BackgroundTransparency = 0.04,
		BorderSizePixel = 0,
		Size = UDim2.fromOffset(W, H),
		Visible = false,
	}, root)
	Ui.corner(frame, Ui.Radius.md + 2)
	Ui.stroke(frame, Ui.Theme.gold, 2)
	Ui.padding(frame, 8)
	iconHolder = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.fromOffset(46, 46), Position = UDim2.fromOffset(0, 2) }, frame)
	nameLabel = Ui.label(frame, "", {
		Position = UDim2.fromOffset(54, 0),
		Size = UDim2.new(0.5, -54, 0, 20),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.button,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	subLabel = Ui.label(frame, "", {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.new(0.5, -40, 0, 20),
		TextSize = 13,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Right,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	local barBg = Ui.make("Frame", {
		Position = UDim2.fromOffset(54, 24),
		Size = UDim2.new(1, -54, 0, 24),
		BackgroundColor3 = Ui.Theme.barBg,
		BorderSizePixel = 0,
	}, frame)
	Ui.corner(barBg, 6)
	barFill = Ui.make("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = BAR_COLOR, BorderSizePixel = 0 }, barBg)
	Ui.corner(barFill, 6)
	hpLabel = Ui.label(barBg, "", {
		Size = UDim2.fromScale(1, 1),
		Font = Ui.FONT_BOLD,
		TextSize = 15,
		TextColor3 = Color3.new(1, 1, 1),
		TextStrokeTransparency = 0.45,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextWrapped = false,
		ZIndex = 2,
	})

	frame.Activated:Connect(function()
		local S = ctx.State
		if shown then
			if S.buildElement then
				S.setBuild(nil)
			end
			S.setPickedMonster({ slot = shown.slot, id = shown.id })
			ctx.Audio.play("ui_select")
		end
	end)

	Ui.onLayout(function()
		layout()
	end)
	local S = ctx.State
	S.on("mode", function(mode)
		gui.Enabled = mode == "match"
		refresh()
	end)
	S.on("init", refresh)
	S.on("snapshot", refresh)
	S.on("view", refresh)
	S.on("monsterPick", refresh)
end

return BossBar
