-- Procedural tower models built from primitive Parts (no external assets).
-- One base model per element for all levels 1-10; the level is shown by `tint` (brighter,
-- "energised" accent from tint >= 0.5) and by `pips` plus a level number on the plinth face.
--   Fire  = orange/red stepped spire + flame orb
--   Water = blue dome + drop
--   Earth = brown block + green crystal
--   Air   = light-blue ring on a pole + swirl core
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Ui = require(script.Parent.Ui)

local TowerModels = {}

local PLINTH_W, PLINTH_H = 3.6, 0.8
local WHITE = Color3.new(1, 1, 1)

local function part(parent: Instance, shape: Enum.PartType, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material?): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Shape = shape
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	p.Parent = parent
	return p
end

local UPRIGHT = CFrame.Angles(0, 0, math.pi / 2) -- cylinder axis (X) -> vertical
local DIAG = CFrame.Angles(0, math.pi / 4, 0)

-- Returns a handle { model, tintParts = {{part, base}}, accent, pips = Frame, levelLabel }.
-- `cf` is the centre of the cell at board-surface height.
function TowerModels.build(element: string, cf: CFrame, parent: Instance): any
	local model = Instance.new("Model")
	model.Name = element
	local color = Ui.elementColor(element)
	local h = { model = model, tintParts = {}, element = element }

	local plinth = part(model, Enum.PartType.Block, Vector3.new(PLINTH_W, PLINTH_H, PLINTH_W),
		cf * CFrame.new(0, PLINTH_H / 2, 0), color:Lerp(WHITE, 0.7))
	model.PrimaryPart = plinth
	local top = PLINTH_H

	local function tinted(p: Part)
		table.insert(h.tintParts, { part = p, base = p.Color })
		return p
	end

	if element == "Fire" then
		tinted(part(model, Enum.PartType.Block, Vector3.new(2.3, 1.4, 2.3), cf * CFrame.new(0, top + 0.7, 0) * DIAG, color))
		tinted(part(model, Enum.PartType.Block, Vector3.new(1.6, 1.3, 1.6), cf * CFrame.new(0, top + 2.05, 0) * DIAG, color:Lerp(Color3.fromRGB(230, 60, 40), 0.3)))
		tinted(part(model, Enum.PartType.Block, Vector3.new(0.9, 1.2, 0.9), cf * CFrame.new(0, top + 3.3, 0) * DIAG, color:Lerp(Color3.fromRGB(230, 60, 40), 0.5)))
		h.accent = part(model, Enum.PartType.Ball, Vector3.new(1.1, 1.1, 1.1), cf * CFrame.new(0, top + 4.35, 0), Color3.fromRGB(255, 200, 70))
	elseif element == "Water" then
		tinted(part(model, Enum.PartType.Cylinder, Vector3.new(0.6, 3.2, 3.2), cf * CFrame.new(0, top + 0.3, 0) * UPRIGHT, color:Lerp(WHITE, 0.35)))
		tinted(part(model, Enum.PartType.Ball, Vector3.new(2.8, 2.8, 2.8), cf * CFrame.new(0, top + 0.6, 0), color))
		h.accent = part(model, Enum.PartType.Ball, Vector3.new(0.9, 0.9, 0.9), cf * CFrame.new(0, top + 2.55, 0), Color3.fromRGB(150, 215, 255))
	elseif element == "Earth" then
		tinted(part(model, Enum.PartType.Block, Vector3.new(2.8, 1.8, 2.8), cf * CFrame.new(0, top + 0.9, 0), Color3.fromRGB(150, 112, 72)))
		h.accent = part(model, Enum.PartType.Block, Vector3.new(0.95, 2.0, 0.95), cf * CFrame.new(0, top + 2.8, 0) * DIAG, color)
		tinted(part(model, Enum.PartType.Block, Vector3.new(0.55, 1.1, 0.55),
			cf * CFrame.new(0.75, top + 2.2, 0.3) * DIAG * CFrame.Angles(0, 0, math.rad(-20)), color:Lerp(WHITE, 0.2)))
	else -- Air
		tinted(part(model, Enum.PartType.Cylinder, Vector3.new(2.2, 0.5, 0.5), cf * CFrame.new(0, top + 1.1, 0) * UPRIGHT, Color3.fromRGB(190, 205, 220)))
		local r = 1.3
		local centre = cf * CFrame.new(0, top + 3.4, 0)
		local ringColor = color:Lerp(Color3.fromRGB(120, 180, 235), 0.45)
		for i = 0, 5 do
			local a = i * math.pi / 3
			tinted(part(model, Enum.PartType.Block, Vector3.new(1.62, 0.42, 0.42),
				centre * CFrame.new(math.cos(a) * r, math.sin(a) * r, 0) * CFrame.Angles(0, 0, a + math.pi / 2), ringColor))
		end
		h.accent = part(model, Enum.PartType.Ball, Vector3.new(0.75, 0.75, 0.75), centre, Color3.fromRGB(170, 225, 255))
	end
	h.accentBase = h.accent.Color

	-- Symbol + level number + pips on the plinth face that looks at the camera (+Z = Back).
	local gui = Instance.new("SurfaceGui")
	gui.Face = Enum.NormalId.Back
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 40
	gui.LightInfluence = 0
	gui.Parent = plinth
	local row = Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.fromScale(1, 1) }, gui)
	local layout = Ui.list(row, true, 2, Enum.HorizontalAlignment.Center)
	layout.VerticalAlignment = Enum.VerticalAlignment.Center
	Ui.label(row, Ui.GLYPH[element] or "", {
		Size = UDim2.fromOffset(24, 28),
		TextSize = 20,
		TextXAlignment = Enum.TextXAlignment.Center,
		LayoutOrder = 1,
	})
	h.levelLabel = Ui.label(row, "1", {
		Size = UDim2.fromOffset(18, 28),
		Font = Ui.FONT_BOLD,
		TextSize = 20,
		TextXAlignment = Enum.TextXAlignment.Center,
		LayoutOrder = 2,
	})
	h.pipFrames = {}
	for i = 1, 10 do
		local pip = Ui.make("Frame", {
			Size = UDim2.fromOffset(7, 7),
			BackgroundColor3 = Ui.Theme.gold,
			BorderSizePixel = 0,
			LayoutOrder = 2 + i,
			Visible = false,
		}, row)
		Ui.round(pip)
		h.pipFrames[i] = pip
	end

	model.Parent = parent
	return h
end

function TowerModels.applyLevel(h: any, level: number)
	local row = Config.towerLevel(h.element, level)
	local tint = row and row.tint or (level - 1) / 9
	local pips = row and row.pips or level
	for _, tp in h.tintParts do
		tp.part.Color = tp.base:Lerp(WHITE, tint * 0.3)
	end
	-- Energised accent: brighter colour, Neon only on the small top piece (never hides cells).
	h.accent.Color = h.accentBase:Lerp(WHITE, tint * 0.25)
	h.accent.Material = if tint >= 0.5 then Enum.Material.Neon else Enum.Material.SmoothPlastic
	h.levelLabel.Text = tostring(level)
	for i, pip in h.pipFrames do
		pip.Visible = i <= pips
	end
	h.level = level
end

function TowerModels.destroy(h: any)
	h.model:Destroy()
end

return TowerModels
