-- Monster info card (playtest 1: "click the figures and see their remaining life"). Opened by a
-- tap/click on a monster outside build mode (InputController) or on the boss banner (BossBar);
-- State.pickedMonster = { slot, id }. Shows name, element + match-ups (Config.Elements.beats),
-- a live HP bar with absolute HP when MonsterStats can derive the exact max HP (else percent),
-- speed, armour, status effects from the snapshot flags and the type's specials (Locale).
-- Follows the monster's hp every snapshot and closes when it dies / leaks / its board stops
-- being sent, on ✕, Esc, a tap elsewhere, entering build mode or selecting a tower.
-- Same spot as the tower panel (bottom centre, above the build bar): only one is open at a time.
-- Alpha style pass (Track 4): shared tokens, full Ui.TAP close button with an Esc badge, and the
-- card centres on Hud.onBottomCentre like the tower panel (left of an open phone drawer).
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local MonsterStats = require(Shared.Logic.MonsterStats)

local Ui = require(script.Parent.Ui)

local MonsterCard = {}

local W, H = 420, 214

local ctx: any
local gui: ScreenGui
local card: Frame
local iconHolder: Frame
local title: TextLabel
local subLine: TextLabel
local barFill: Frame
local hpText: TextLabel
local statsLine: TextLabel
local matchLine: TextLabel
local statusLine: TextLabel
local specialsLine: TextLabel
local shownKey = ""
local centreX = -1

local function fmtNum(n: number): string
	if math.abs(n - math.floor(n)) < 0.05 then
		return tostring(math.floor(n + 0.5))
	end
	return string.format("%.1f", n)
end

local function close()
	ctx.State.setPickedMonster(nil)
end

-- Static parts: rebuilt when another monster is picked.
local function build(slot: number, m: any)
	local S = ctx.State
	local def = Config.monsterById[m.typeId]
	for _, ch in iconHolder:GetChildren() do
		ch:Destroy()
	end
	Ui.monsterIcon(iconHolder, def or { id = m.typeId, element = "Neutral" }, 44)
	local boss = MonsterStats.isBoss(m.typeId)
	title.Text = (if boss then Ui.t("BOSS", nil, "BOSS") .. "  ·  " else "") .. (def and def.name or tostring(m.typeId))
	local element = def and def.element or "Neutral"
	local parts = { Ui.elementTag(element) }
	local kind, wave = MonsterStats.decode(m.hpCode)
	if kind == "wave" and wave then
		table.insert(parts, Ui.t("MONSTER_FROM_WAVE", { n = wave }))
	elseif kind == "sent" then
		table.insert(parts, Ui.t("MONSTER_SENT"))
	end
	local owner = S.slotOwner[slot]
	if owner == S.you then
		table.insert(parts, Ui.t("MONSTER_ON_MY_BOARD"))
	elseif owner then
		local p = S.players[owner]
		table.insert(parts, Ui.t("MONSTER_ON_BOARD", { name = if p then p.name else owner }))
	end
	subLine.Text = table.concat(parts, "  ·  ")

	statsLine.Text = Ui.t("MONSTER_STATS", {
		spd = string.format("%.1f", MonsterStats.speed(m.typeId, m.hpCode)),
		armor = def and def.armor or 0,
	})
	local weakTo, resists = MonsterStats.matchups(element)
	local E = Config.Elements
	local rel = {}
	if weakTo then
		table.insert(rel, Ui.t("MONSTER_WEAK_TO", { el = Ui.elementName(weakTo), mult = fmtNum(E.strongMult) }))
	end
	if resists then
		table.insert(rel, Ui.t("MONSTER_RESISTS", { el = Ui.elementName(resists), mult = fmtNum(E.weakMult) }))
	end
	matchLine.Text = if #rel > 0 then table.concat(rel, "  ·  ") else Ui.t("NEUTRAL_ELEMENT")

	local texts = {}
	for _, sp in MonsterStats.specials(m.typeId, MonsterStats.hpMult(m.typeId, m.hpCode)) do
		table.insert(texts, Ui.t(sp.key, sp.params))
	end
	if def and type(def.description) == "string" and #texts == 0 then
		table.insert(texts, def.description)
	end
	specialsLine.Text = table.concat(texts, "  ·  ")
end

-- Live parts: every snapshot.
local function update(m: any)
	local frac = math.clamp(m.hp or 0, 0, 1)
	local pct = math.floor(frac * 100 + 0.5)
	if frac > 0 and pct == 0 then
		pct = 1
	end
	barFill.Size = UDim2.fromScale(math.max(0.02, frac), 1)
	barFill.BackgroundColor3 = Ui.Theme.bad:Lerp(Ui.Theme.good, frac)
	local maxHp = MonsterStats.maxHp(m.typeId, m.hpCode)
	if maxHp then
		hpText.Text = Ui.t("MONSTER_HP", {
			hp = Ui.formatNumber(math.max(1, frac * maxHp)),
			max = Ui.formatNumber(maxHp),
			pct = pct,
		})
	else
		hpText.Text = Ui.t("MONSTER_HP_PCT", { pct = pct })
	end
	local flags = m.flags or 0
	local st = {}
	if bit32.band(flags, 1) ~= 0 then
		table.insert(st, Ui.t("MONSTER_STATUS_SLOWED"))
	end
	if bit32.band(flags, 2) ~= 0 then
		table.insert(st, Ui.t("MONSTER_STATUS_BURNING"))
	end
	if bit32.band(flags, 4) ~= 0 then
		table.insert(st, Ui.t("MONSTER_STATUS_SHIELDED"))
	end
	if bit32.band(flags, 8) ~= 0 then
		table.insert(st, Ui.t("MONSTER_STATUS_JUGGLED"))
	end
	statusLine.Text = table.concat(st, "  ·  ")
end

local function refresh()
	local S = ctx.State
	local pick = S.pickedMonster
	if not pick or not S.inMatch() or S.results ~= nil then
		card.Visible = false
		shownKey = ""
		return
	end
	local m = S.monsterRecord(pick.slot, pick.id)
	if not m then
		card.Visible = false
		if shownKey ~= "" then
			ctx.Hud.toast(Ui.t("MONSTER_GONE"))
		end
		shownKey = ""
		close()
		return
	end
	local key = tostring(pick.slot) .. ":" .. tostring(pick.id)
	if key ~= shownKey then
		shownKey = key
		build(pick.slot, m)
	end
	update(m)
	card.Visible = true
end

local function layout(L: any)
	local size = if L.compact then 88 else 104 -- TowerMenu build-bar height
	local w = math.min(W, L.width - 16)
	local cx = if centreX >= 0 then centreX else L.width / 2
	cx = math.clamp(cx, 8 + w / 2, L.width - 8 - w / 2)
	card.Size = UDim2.fromOffset(w, H)
	card.Position = UDim2.new(0, cx, 1, -(size + 32))
end

function MonsterCard.start(c)
	ctx = c
	local root
	gui, root = Ui.screen("ETD_MonsterCard", 3)
	card = Ui.panel(root, {
		Name = "MonsterCard",
		AnchorPoint = Vector2.new(0.5, 1),
		Size = UDim2.fromOffset(W, H),
		Visible = false,
		Active = true, -- clicks on the card do not fall through to the board
	})
	Ui.padding(card, 10)
	iconHolder = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.fromOffset(44, 44) }, card)
	title = Ui.label(card, "", {
		Position = UDim2.fromOffset(52, 0),
		Size = UDim2.new(1, -(52 + Ui.TAP + 4), 0, 24),
		Font = Ui.FONT_BOLD,
		TextSize = 19,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	subLine = Ui.label(card, "", {
		Position = UDim2.fromOffset(52, 24),
		Size = UDim2.new(1, -(52 + Ui.TAP + 4), 0, 20),
		TextSize = 13,
		TextColor3 = Ui.Theme.textDim,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	local closeButton = Ui.button(card, "X", {
		Name = "Close",
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.fromOffset(Ui.TAP, Ui.TAP - 4),
		Variant = "secondary",
		TextSize = Ui.Type.title,
	}, close)
	Ui.keyHint(closeButton, "Esc")
	local barBg = Ui.make("Frame", {
		Position = UDim2.fromOffset(0, 52),
		Size = UDim2.new(1, 0, 0, 24),
		BackgroundColor3 = Ui.Theme.barBg,
		BorderSizePixel = 0,
	}, card)
	Ui.corner(barBg, 6)
	barFill = Ui.make("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Ui.Theme.good, BorderSizePixel = 0 }, barBg)
	Ui.corner(barFill, 6)
	hpText = Ui.label(barBg, "", {
		Size = UDim2.fromScale(1, 1),
		Font = Ui.FONT_BOLD,
		TextSize = 15,
		TextColor3 = Color3.new(1, 1, 1),
		TextStrokeTransparency = 0.45,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextWrapped = false,
		ZIndex = 2,
	})
	statsLine = Ui.label(card, "", { Position = UDim2.fromOffset(0, 82), Size = UDim2.new(1, 0, 0, 20), TextSize = 14 })
	matchLine = Ui.label(card, "", { Position = UDim2.fromOffset(0, 102), Size = UDim2.new(1, 0, 0, 20), TextSize = 14 })
	statusLine = Ui.label(card, "", {
		Position = UDim2.fromOffset(0, 122),
		Size = UDim2.new(1, 0, 0, 20),
		TextSize = 14,
		Font = Ui.FONT_BOLD,
		TextColor3 = Ui.Theme.accent,
	})
	specialsLine = Ui.label(card, "", {
		Position = UDim2.fromOffset(0, 144),
		Size = UDim2.new(1, 0, 0, 50),
		TextSize = 13,
		TextColor3 = Ui.Theme.textDim,
		TextYAlignment = Enum.TextYAlignment.Top,
	})

	Ui.onLayout(layout)
	ctx.Hud.onBottomCentre(function(x)
		centreX = x
		layout(Ui.layout)
	end)
	local S = ctx.State
	S.on("monsterPick", refresh)
	S.on("snapshot", refresh)
	S.on("mode", function(mode)
		gui.Enabled = mode == "match"
		if mode ~= "match" then
			S.setPickedMonster(nil)
		end
		refresh()
	end)
	S.on("results", function()
		S.setPickedMonster(nil)
		refresh()
	end)
	S.on("init", refresh)
end

return MonsterCard
