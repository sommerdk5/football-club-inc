-- Procedural tower models built from primitive Parts (no external assets), pooled.
--
-- Two levels of detail (REVIEW M5):
--   * full model  - own board and the inspected board. 4-9 Parts, one SurfaceGui (symbol, level,
--                   pips; only rendered up close via MaxDistance) and one small level badge
--                   (BillboardGui, readable at the default zoom, shown from level 2).
--   * proxy       - every other board. ONE Part in the element's silhouette family, tinted by
--                   level. No GUIs.
-- Both kinds are pooled: a released model is unparented and reused for the next tower of the same
-- element (moved with PivotTo), so switching the inspected board does not create Instances in
-- steady state.
--
-- Element identity (colour + shape + symbol, see docs/VISUAL_IDENTITY.md):
--   Fire  = orange stepped spire (diamond) + flame orb, 🔥
--   Water = blue dome + drop, 💧
--   Earth = brown block + green crystal, 💎
--   Air   = pale ring on a pole + swirl core, 🌀
-- Levels: brighter tint, Neon accent from tint >= 0.5, pips + number on the plinth, badge number.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Ui = require(script.Parent.Ui)
local Looks = require(script.Parent.Looks)

local TowerModels = {}

local PLINTH_W, PLINTH_H = 3.6, 0.8
local WHITE = Color3.new(1, 1, 1)
local PARK = CFrame.new(0, -500, 0)
local PIVOT = CFrame.new(0, PLINTH_H / 2, 0) -- plinth centre relative to the cell centre
local UPRIGHT = Looks.UPRIGHT
local DIAG = Looks.DIAG

-- Height (above the board surface) of the point attacks come from; also used for the badge.
TowerModels.MUZZLE = {
	Fire = PLINTH_H + 4.35,
	Water = PLINTH_H + 2.55,
	Earth = PLINTH_H + 2.8,
	Air = PLINTH_H + 3.4,
}

local FULL_POOL_MAX = 60 -- per element, unparented models kept for reuse
local PROXY_POOL_MAX = 400

-- Pip strings (one TextLabel instead of ten Frames + ten UICorners per tower).
local PIP_TEXT: { [number]: string } = {}
for i = 0, 10 do
	local a = string.rep("●", math.min(i, 5))
	local b = string.rep("●", math.max(0, i - 5))
	PIP_TEXT[i] = if i > 5 then a .. "\n" .. b else a
end

local GUI_DIST = { high = 70, low = 50 } -- SurfaceGui (symbol + pips) only up close
local BADGE_DIST = { high = 175, low = 150 } -- level badge readable at the default zoom (105)

local fullPool: { [string]: { any } } = { Fire = {}, Water = {}, Earth = {}, Air = {} }
local proxyPool: { Part } = {}
local handles: { [any]: boolean } = {} -- every live full-model handle (pooled or in use)
local lowQuality = false

local function part(parent: Instance?, shape: Enum.PartType, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material?): Part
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

-- Builds a full model at the park position, unparented. Returns the handle
-- { model, element, tintParts = {{part, base}}, accent, accentBase, levelLabel, pips, badge, badgeLabel, guis }.
local function build(element: string): any
	local cf = PARK
	local model = Instance.new("Model")
	model.Name = element
	local color = Ui.elementColor(element)
	local h = { model = model, tintParts = {}, element = element, level = nil, badgeOn = false }

	local plinth = part(model, Enum.PartType.Block, Vector3.new(PLINTH_W, PLINTH_H, PLINTH_W),
		cf * PIVOT, color:Lerp(WHITE, 0.7))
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

	-- Close-up detail: symbol + level number + pips on the plinth face that looks at the camera
	-- (+Z = Back). 4 GUI objects; the engine skips it beyond MaxDistance.
	local gui = Instance.new("SurfaceGui")
	gui.Face = Enum.NormalId.Back
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 40
	gui.LightInfluence = 0
	gui.MaxDistance = if lowQuality then GUI_DIST.low else GUI_DIST.high
	gui.Parent = plinth
	Ui.label(gui, Ui.GLYPH[element] or "", {
		Size = UDim2.fromScale(0.24, 1),
		TextSize = 20,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	h.levelLabel = Ui.label(gui, "1", {
		Position = UDim2.fromScale(0.24, 0),
		Size = UDim2.fromScale(0.18, 1),
		Font = Ui.FONT_BOLD,
		TextSize = 20,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	h.pips = Ui.label(gui, "", {
		Position = UDim2.fromScale(0.42, 0),
		Size = UDim2.fromScale(0.56, 1),
		TextSize = 11,
		LineHeight = 0.9,
		TextWrapped = false,
		TextColor3 = Ui.Theme.gold,
		TextXAlignment = Enum.TextXAlignment.Left,
	})

	-- Default-zoom level readability: small number badge above the tower (level >= 2 only, so a
	-- fresh maze is not covered in "1"s). Dark pill, white number, element-coloured rim.
	local badge = Instance.new("BillboardGui")
	badge.Size = UDim2.fromOffset(22, 17)
	badge.StudsOffsetWorldSpace = Vector3.new(0, (TowerModels.MUZZLE[element] or 4) + 0.9 - PLINTH_H / 2, 0)
	badge.LightInfluence = 0
	badge.MaxDistance = if lowQuality then BADGE_DIST.low else BADGE_DIST.high
	badge.Enabled = false
	badge.Parent = plinth
	h.badgeLabel = Ui.label(badge, "", {
		Size = UDim2.fromScale(1, 1),
		BackgroundTransparency = 0,
		BackgroundColor3 = Ui.Theme.text,
		TextColor3 = WHITE,
		Font = Ui.FONT_BOLD,
		TextSize = 13,
		TextWrapped = false,
		TextXAlignment = Enum.TextXAlignment.Center,
	})
	Ui.corner(h.badgeLabel, 6)
	Ui.make("UIStroke", { Color = color, Thickness = 1.5, ApplyStrokeMode = Enum.ApplyStrokeMode.Border }, h.badgeLabel)
	h.badge = badge
	h.gui = gui

	handles[h] = true
	return h
end

-- Returns a full model handle placed on `cf` (cell centre at board-surface height).
-- The caller must call applyLevel afterwards.
function TowerModels.acquireFull(element: string, cf: CFrame, parent: Instance): any
	local pool = fullPool[element] or fullPool.Earth
	local h = table.remove(pool)
	if not h then
		h = build(element)
	end
	h.model:PivotTo(cf * PIVOT)
	h.model.Parent = parent
	return h
end

function TowerModels.releaseFull(h: any)
	local pool = fullPool[h.element]
	h.model.Parent = nil
	h.level = nil
	if pool and #pool < FULL_POOL_MAX then
		table.insert(pool, h)
	else
		handles[h] = nil
		h.model:Destroy()
	end
end

-- showBadge: whether the level badge may be shown for this tower (own board always; the
-- inspected board only in high quality).
function TowerModels.applyLevel(h: any, level: number, showBadge: boolean)
	local row = Config.towerLevel(h.element, level)
	local tint = row and row.tint or (level - 1) / 9
	local pips = math.clamp(row and row.pips or level, 0, 10)
	if h.level ~= level then
		for _, tp in h.tintParts do
			tp.part.Color = tp.base:Lerp(WHITE, tint * 0.3)
		end
		-- Energised accent: brighter colour, Neon only on the small top piece (never hides cells).
		h.accent.Color = h.accentBase:Lerp(WHITE, tint * 0.25)
		h.accent.Material = if tint >= 0.5 then Enum.Material.Neon else Enum.Material.SmoothPlastic
		local text = tostring(level)
		h.levelLabel.Text = text
		h.badgeLabel.Text = text
		h.pips.Text = PIP_TEXT[pips] or ""
		h.level = level
	end
	local on = showBadge and level >= 2
	if h.badgeOn ~= on then
		h.badgeOn = on
		h.badge.Enabled = on
	end
end

-- ===== proxies ===========================================================================

local function newProxy(): Part
	return part(nil, Enum.PartType.Block, Vector3.one, PARK, WHITE)
end

local function styleProxy(p: Part, element: string, level: number, cf: CFrame)
	local spec = Looks.PROXY[Looks.towerShape(element)] or Looks.PROXY.block
	local row = Config.towerLevel(element, level)
	local tint = row and row.tint or (level - 1) / 9
	local size = spec.size + Vector3.new(0, spec.grow * (level - 1), 0)
	if p.Shape ~= spec.type then
		p.Shape = spec.type
	end
	p.Size = size
	p.Color = Ui.elementColor(element):Lerp(WHITE, tint * 0.35)
	-- Every proxy family is oriented so its vertical extent is size.Y.
	p.CFrame = cf * CFrame.new(0, size.Y / 2 + 0.05, 0) * spec.rot
end

function TowerModels.acquireProxy(element: string, level: number, cf: CFrame, parent: Instance): Part
	local p = table.remove(proxyPool) or newProxy()
	styleProxy(p, element, level, cf)
	p.Parent = parent
	return p
end

function TowerModels.updateProxy(p: Part, element: string, level: number, cf: CFrame)
	styleProxy(p, element, level, cf)
end

function TowerModels.releaseProxy(p: Part)
	p.Parent = nil
	if #proxyPool < PROXY_POOL_MAX then
		table.insert(proxyPool, p)
	else
		p:Destroy()
	end
end

-- ===== pools / quality ===================================================================

-- Destroys every pooled (unused) model and proxy, e.g. when leaving a match.
function TowerModels.clearPools()
	for _, pool in fullPool do
		for _, h in pool do
			handles[h] = nil
			h.model:Destroy()
		end
		table.clear(pool)
	end
	for _, p in proxyPool do
		p:Destroy()
	end
	table.clear(proxyPool)
end

function TowerModels.setQuality(low: boolean)
	if lowQuality == low then
		return
	end
	lowQuality = low
	local g = if low then GUI_DIST.low else GUI_DIST.high
	local b = if low then BADGE_DIST.low else BADGE_DIST.high
	for h in handles do
		h.gui.MaxDistance = g
		h.badge.MaxDistance = b
	end
end

return TowerModels
