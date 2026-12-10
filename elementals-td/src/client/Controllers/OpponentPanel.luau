-- Players panel: name, lives, income, bot / eliminated / disconnected state (never gold -
-- Decision 39). Tapping an opponent inspects that board (camera + MatchCommand "view") and makes
-- it the attack target. "My maze" returns to the own board. The header says whether the match is
-- ranked (owner decision O-4).
local Ui = require(script.Parent.Ui)

local OpponentPanel = {}

local ctx: any
local panel: Frame
local list: ScrollingFrame
local rows: { [string]: any } = {}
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

local function ensureRow(id: string, order: number)
	local r = rows[id]
	if r then
		r.button.LayoutOrder = order
		return r
	end
	local b = Ui.button(list, "", {
		Size = UDim2.new(1, -8, 0, 58),
		BackgroundColor3 = Ui.Theme.panel,
		LayoutOrder = order,
	}, function()
		inspect(id)
	end)
	local stroke = Ui.stroke(b, Ui.Theme.stroke, 1)
	local name = Ui.label(b, "", { Position = UDim2.fromOffset(10, 4), Size = UDim2.new(1, -20, 0, 24), Font = Ui.FONT_BOLD, TextSize = 16 })
	local detail = Ui.label(b, "", { Position = UDim2.fromOffset(10, 28), Size = UDim2.new(1, -20, 0, 22), TextSize = 14, TextColor3 = Ui.Theme.textDim })
	r = { button = b, stroke = stroke, name = name, detail = detail }
	rows[id] = r
	return r
end

local function refresh()
	local S = ctx.State
	local seen = {}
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
			r.name.Text = p.name .. (if #tags > 0 then "  (" .. table.concat(tags, ", ") .. ")" else "")
			local status
			if p.eliminated then
				status = Ui.t("STATUS_ELIMINATED", { p = p.placement or "?" }, "Out - #{p}")
			elseif p.connected == false then
				status = Ui.t("STATUS_DISCONNECTED", nil, "Disconnected")
			else
				status = "💖 " .. tostring(p.lives) .. "   " .. Ui.t("INCOME") .. " +" .. Ui.formatNumber(p.income or 0)
			end
			r.detail.Text = status
			local viewing = (S.viewing == id) or (me and S.viewing == nil)
			local targeted = S.target == id
			r.stroke.Color = if viewing then Ui.Theme.accent elseif targeted then Ui.Theme.bad else Ui.Theme.stroke
			r.stroke.Thickness = if viewing or targeted then 3 else 1
			r.button.BackgroundTransparency = if p.eliminated then 0.5 else 0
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
	title = Ui.label(panel, Ui.t("PLAYERS", nil, "Players"), {
		Size = UDim2.new(1, -128, 0, 26),
		Font = Ui.FONT_BOLD,
		TextSize = 18,
		TextTruncate = Enum.TextTruncate.AtEnd,
	})
	Ui.button(panel, Ui.t("MY_MAZE"), {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.fromOffset(120, 44),
		TextSize = 15,
	}, function()
		inspect(ctx.State.you)
	end)
	list = Ui.make("ScrollingFrame", {
		Position = UDim2.fromOffset(0, 52),
		Size = UDim2.new(1, 0, 1, -52),
		BackgroundTransparency = 1,
		BorderSizePixel = 0,
		ScrollBarThickness = 6,
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		CanvasSize = UDim2.new(),
	}, panel)
	Ui.list(list, false, 6)
	ctx.Hud.dock("players", panel)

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
