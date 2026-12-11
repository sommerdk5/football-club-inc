-- Players panel: name, lives, income, bot / eliminated / disconnected state (never gold -
-- Decision 39). Tapping an opponent inspects that board (camera + MatchCommand "view") and makes
-- it the attack target. "My maze" returns to the own board. The header says whether the match is
-- ranked (owner decision O-4).
--
-- Alpha style pass (Track 4): each row has a lives bar (share of the start lives, green -> red),
-- a status pill on the right (Watching / Target / Offline / Out #n), a coloured edge for the
-- watched (blue) and targeted (red) board, and dimmed eliminated players; the "My maze" button
-- is a full Ui.TAP target on touch. Texts and colours are only written when they change.
-- Responsive pass: names, details and status pills keep the readable text minimum (Ui.fitText);
-- the row height grows with it so the lines never overlap the lives bar.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Ui = require(script.Parent.Ui)

local OpponentPanel = {}

local ROW_H = 66

type Row = {
	button: TextButton,
	stroke: UIStroke,
	edge: Frame,
	name: TextLabel,
	detail: TextLabel,
	pill: TextLabel,
	barFill: Frame,
}

local ctx: any
local panel: Frame
local list: ScrollingFrame
local mazeButton: TextButton
local rows: { [string]: Row } = {}
local title: TextLabel

-- Also used by the "Watch" button of the attack-sent toast (Hud).
local function inspect(id: string)
	local S = ctx.State
	if id == S.you then
		ctx.CameraController.focusMine()
		ctx.Net.command({ type = "view", target = id })
		return
	end
	S.setViewing(id)
	ctx.Net.command({ type = "view", target = id })
	local p = S.players[id]
	if p and not p.eliminated then
		S.setTarget(id)
	end
	ctx.Audio.play("ui_click")
end

OpponentPanel.inspect = inspect

local function setText(l: TextLabel, text: string)
	if l.Text ~= text then
		l.Text = text
	end
end

-- Row geometry for the current text minimum (name line, detail line, lives bar).
local function sizeRow(r: Row)
	local nameH = Ui.textSize(Ui.Type.label) + 6
	local detailH = Ui.textSize(Ui.Type.small + 1, true) + 4
	local pillH = Ui.textSize(11, true) + 6
	r.name.Size = UDim2.new(1, -(12 + 108), 0, nameH)
	r.detail.Position = UDim2.fromOffset(12, 5 + nameH)
	r.detail.Size = UDim2.new(1, -24, 0, detailH)
	r.pill.Size = UDim2.fromOffset(100, pillH)
	r.button.Size = UDim2.new(1, -8, 0, math.max(ROW_H, 5 + nameH + detailH + 18))
end

local function ensureRow(id: string, order: number): Row
	local r = rows[id]
	if r then
		r.button.LayoutOrder = order
		return r
	end
	local b = Ui.button(list, "", {
		Size = UDim2.new(1, -8, 0, ROW_H),
		Variant = "surface",
		LayoutOrder = order,
	}, function()
		inspect(id)
	end)
	local stroke = Ui.stroke(b, Ui.Theme.stroke, 1)
	local edge = Ui.make("Frame", {
		Position = UDim2.fromOffset(3, 8),
		Size = UDim2.new(0, 4, 1, -16),
		BackgroundColor3 = Ui.Theme.accent,
		BorderSizePixel = 0,
		Visible = false,
	}, b)
	Ui.corner(edge, 2)
	local name = Ui.fitText(Ui.label(b, "", {
		Position = UDim2.fromOffset(12, 5),
		Size = UDim2.new(1, -(12 + 108), 0, 22),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.label,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	local detail = Ui.fitText(Ui.label(b, "", {
		Position = UDim2.fromOffset(12, 27),
		Size = UDim2.new(1, -24, 0, 18),
		TextSize = Ui.Type.small + 1,
		TextColor3 = Ui.Theme.textDim,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}), Ui.Type.small + 1, true)
	local pill = Ui.fitText(Ui.pill(b, "", Ui.Theme.accent, {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -8, 0, 6),
		Size = UDim2.fromOffset(96, 20),
		TextSize = 11,
		TextTruncate = Enum.TextTruncate.AtEnd,
		Visible = false,
	}), 11, true)
	local barBg = Ui.make("Frame", {
		Position = UDim2.new(0, 12, 1, -14),
		Size = UDim2.new(1, -24, 0, 6),
		BackgroundColor3 = Ui.Theme.stroke,
		BorderSizePixel = 0,
	}, b)
	Ui.corner(barBg, 3)
	local barFill = Ui.make("Frame", {
		Size = UDim2.fromScale(1, 1),
		BackgroundColor3 = Ui.Theme.good,
		BorderSizePixel = 0,
	}, barBg)
	Ui.corner(barFill, 3)
	r = { button = b, stroke = stroke, edge = edge, name = name, detail = detail, pill = pill, barFill = barFill }
	rows[id] = r
	sizeRow(r)
	return r
end

local function refresh()
	local S = ctx.State
	local seen = {}
	local startLives = math.max(1, Config.Match.startLives or 50)
	for i, id in S.order do
		local p = S.players[id]
		if p then
			seen[id] = true
			local r = ensureRow(id, i)
			local me = id == S.you
			local tags = {}
			if me then
				table.insert(tags, Ui.t("YOU", nil, "You"))
			end
			if p.isBot then
				table.insert(tags, Ui.t("BOT", nil, "Bot"))
			end
			setText(r.name, p.name .. (if #tags > 0 then "  (" .. table.concat(tags, ", ") .. ")" else ""))
			local lives = p.lives or 0
			setText(r.detail, "💖 " .. tostring(lives) .. "   📈 " .. Ui.t("INCOME") .. " +" .. Ui.formatNumber(p.income or 0))
			local frac = if p.eliminated then 0 else math.clamp(lives / startLives, 0, 1)
			r.barFill.Size = UDim2.fromScale(math.max(0.02, frac), 1)
			r.barFill.BackgroundColor3 = Ui.Theme.bad:Lerp(Ui.Theme.good, frac)
			local viewing = (S.viewing == id) or (me and S.viewing == nil)
			local targeted = not me and S.target == id
			-- Status pill: the most important state wins.
			local pillText, pillColor = nil, nil
			if p.eliminated then
				pillText, pillColor = Ui.t("STATUS_ELIMINATED", { p = p.placement or "?" }, "Out - #{p}"), Ui.Theme.textDim
			elseif p.connected == false then
				pillText, pillColor = Ui.t("STATUS_DISCONNECTED", nil, "Disconnected"), Ui.Theme.warn
			elseif targeted then
				pillText, pillColor = Ui.t("OP_TARGET", nil, "Target"), Ui.Theme.bad
			elseif viewing and not me then
				pillText, pillColor = Ui.t("OP_WATCHING", nil, "Watching"), Ui.Theme.accent
			end
			r.pill.Visible = pillText ~= nil
			if pillText then
				setText(r.pill, pillText)
				r.pill.BackgroundColor3 = pillColor
				r.pill.TextColor3 = Ui.onColor(pillColor)
			end
			local edgeColor = if viewing then Ui.Theme.accent elseif targeted then Ui.Theme.bad else nil
			r.edge.Visible = edgeColor ~= nil
			if edgeColor then
				r.edge.BackgroundColor3 = edgeColor
			end
			r.stroke.Color = if viewing then Ui.Theme.accent elseif targeted then Ui.Theme.bad else Ui.Theme.stroke
			r.stroke.Thickness = if viewing or targeted then 2 else 1
			r.button.BackgroundColor3 = if me then Ui.Theme.selectedBg else Ui.Theme.panel
			r.button.BackgroundTransparency = if p.eliminated then 0.5 else 0
			r.name.TextTransparency = if p.eliminated then 0.4 else 0
		end
	end
	for id, r in rows do
		if not seen[id] then
			r.button:Destroy()
			rows[id] = nil
		end
	end
end

function OpponentPanel.start(c)
	ctx = c
	panel = Ui.panel(nil, { Name = "Players" })
	Ui.padding(panel, 10)
	title = Ui.fitText(Ui.label(panel, Ui.t("PLAYERS", nil, "Players"), {
		Size = UDim2.new(1, -128, 0, 26),
		Font = Ui.FONT_BOLD,
		TextSize = Ui.Type.title - 2,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	mazeButton = Ui.fitText(Ui.button(panel, Ui.t("MY_MAZE"), {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.fromOffset(120, 44),
		TextSize = Ui.Type.body + 1,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}, function()
		inspect(ctx.State.you)
	end))
	list = Ui.scrollList(panel, { Position = UDim2.fromOffset(0, 52), Size = UDim2.new(1, 0, 1, -52) }, Ui.Space.sm)
	ctx.Hud.dock("players", panel)

	-- Touch: the header button is a full tap target; the list starts below it.
	Ui.onLayout(function(L)
		local h = if L.tap then Ui.TAP else 44
		mazeButton.Size = UDim2.fromOffset(120, h)
		list.Position = UDim2.fromOffset(0, h + 8)
		list.Size = UDim2.new(1, 0, 1, -(h + 8))
		for _, r in rows do
			sizeRow(r)
		end
	end)

	local S = ctx.State
	S.on("init", function()
		for _, r in rows do
			r.button:Destroy()
		end
		rows = {}
		title.Text = Ui.t("PLAYERS", nil, "Players") .. "  ·  " .. Ui.t(if S.ranked then "RANKED" else "UNRANKED")
		refresh()
	end)
	S.on("state", refresh)
	S.on("view", refresh)
	S.on("target", refresh)
end

return OpponentPanel
