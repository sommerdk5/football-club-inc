-- Client visual vocabulary (no Instances): how every element tower and monster type looks.
-- One place so the 3D renderer, the cheap board proxies, attack cues and the 2D icons in the
-- shop / next-wave panels all agree. See docs/VISUAL_IDENTITY.md.
--
-- Rule: an element is recognisable by colour AND shape AND symbol. Elemental monsters reuse the
-- silhouette family of their element's tower (Fire = diamond/spire, Water = ball/dome,
-- Earth = block, Air = upright disc/ring); neutral monsters are beige with their own shapes.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)

local Looks = {}

local UPRIGHT = CFrame.Angles(0, 0, math.pi / 2) -- cylinder axis (X) -> vertical
local FACE_Z = CFrame.Angles(0, math.pi / 2, 0) -- cylinder axis (X) -> Z: a disc standing upright
local DIAG = CFrame.Angles(0, math.pi / 4, 0) -- block turned 45° = diamond silhouette
Looks.UPRIGHT = UPRIGHT
Looks.FACE_Z = FACE_Z
Looks.DIAG = DIAG

local PT = Enum.PartType
local MAT = Enum.Material
local V = Vector3.new

-- ===== towers ==============================================================================

-- Single-part stand-ins for towers on boards that are not looked at (REVIEW M5). Same
-- silhouette family as the full model; size is the level-1 size, `grow` = extra height per level.
Looks.PROXY = {
	spire = { type = PT.Block, size = V(1.7, 2.6, 1.7), rot = DIAG, grow = 0.12 },
	dome = { type = PT.Ball, size = V(2.6, 2.6, 2.6), rot = CFrame.identity, grow = 0 },
	block = { type = PT.Block, size = V(2.8, 1.7, 2.8), rot = CFrame.identity, grow = 0.08 },
	ring = { type = PT.Cylinder, size = V(0.6, 2.6, 2.6), rot = FACE_Z, grow = 0 },
}

function Looks.towerShape(element: string): string
	local t = Config.Towers.towers[element]
	return t and t.shape or "block"
end

-- ===== monsters ============================================================================

-- family = 2D icon shape; type/size/material/rot = the single 3D part.
local SHAPES: { [string]: any } = {
	biped = { family = "block", type = PT.Block, size = V(1.3, 1.8, 1.1) },
	slim = { family = "wedge", type = PT.Wedge, size = V(1.0, 1.5, 2.0) }, -- dart: fast runner
	bulky = { family = "block", type = PT.Block, size = V(2.2, 1.8, 2.2) },
	tiny = { family = "ball", type = PT.Ball, size = V(1, 1, 1) },
	plated = { family = "block", type = PT.Block, size = V(1.9, 1.3, 1.9), material = MAT.DiamondPlate },
	blob = { family = "ball", type = PT.Ball, size = V(1.7, 1.7, 1.7) },
	robed = { family = "column", type = PT.Cylinder, size = V(2.2, 1.3, 1.3), rot = UPRIGHT },
	shielded = { family = "ball", type = PT.Ball, size = V(1.8, 1.8, 1.8), material = MAT.Glass },
	cell = { family = "puck", type = PT.Cylinder, size = V(0.9, 1.9, 1.9), rot = UPRIGHT },
	flame = { family = "diamond", type = PT.Block, size = V(1.2, 2.0, 1.2), rot = DIAG },
	wave = { family = "ball", type = PT.Ball, size = V(1.6, 1.6, 1.6), material = MAT.Glass },
	golem = { family = "block", type = PT.Block, size = V(1.9, 1.9, 1.9), material = MAT.Slate },
	wisp = { family = "disc", type = PT.Cylinder, size = V(0.5, 1.7, 1.7), rot = FACE_Z },
	horned = { family = "spike", type = PT.CornerWedge, size = V(1.7, 1.8, 1.7) },
	crystal = { family = "diamond", type = PT.Block, size = V(1.5, 2.3, 1.5), material = MAT.Glass, rot = DIAG },
	frost = { family = "ball", type = PT.Ball, size = V(1.8, 1.8, 1.8), material = MAT.Ice },
	magma = { family = "block", type = PT.Block, size = V(1.9, 1.7, 1.9), material = MAT.Basalt },
	storm = { family = "disc", type = PT.Cylinder, size = V(0.6, 2.0, 2.0), rot = FACE_Z },
	guardian = { family = "block", type = PT.Block, size = V(2.2, 2.2, 2.2), material = MAT.Marble },
	titan = { family = "block", type = PT.Block, size = V(2.4, 2.6, 2.4), material = MAT.Marble },
}
local DEFAULT_SHAPE = { family = "ball", type = PT.Ball, size = V(1.5, 1.5, 1.5) }

Looks.BOSS_AURA_COLOR = Color3.fromRGB(255, 205, 60)

-- Looks.monster[id] = { family, type, size, material, rotOffset, lift, halfHeight, color, element, boss }
Looks.monster = {} :: { [string]: any }
for _, def in Config.Monsters.monsters do
	local model = def.model or {}
	local spec = SHAPES[model.shape or ""] or DEFAULT_SHAPE
	local scale = model.scale or 1
	local size = spec.size * scale
	local rot = spec.rot or CFrame.identity
	-- Vertical extent after the rotation (upright cylinders use X as height).
	local height = if rot == UPRIGHT then size.X else size.Y
	local c = model.color or { 200, 190, 170 }
	local boss = type(def.specials) == "table" and def.specials.boss == true
	Looks.monster[def.id] = {
		id = def.id,
		family = spec.family,
		type = spec.type,
		size = size,
		material = spec.material or MAT.SmoothPlastic,
		rotOffset = rot,
		-- Default facing: towards +Z (the exit side, i.e. towards the camera).
		rotDefault = CFrame.lookAt(Vector3.zero, Vector3.new(0, 0, 1)) * rot,
		halfHeight = height / 2,
		lift = Vector3.new(0, height / 2, 0),
		color = Color3.fromRGB(c[1], c[2], c[3]),
		element = def.element,
		boss = boss,
		auraSize = if boss then math.max(size.X, size.Z) + 1.2 else 0,
	}
end

function Looks.monsterLook(id: string?): any?
	return id and Looks.monster[id] or nil
end

return Looks
