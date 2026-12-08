-- Audio: music + SFX sound groups with separate volume sliders (small settings panel),
-- dynamic music intensity hooks (calm / boss wave / low lives) and per-event SFX hooks.
--
-- There are NO licensed audio assets yet. Every id below is intentionally empty and the system
-- no-ops gracefully until real, owned/licensed asset ids are filled in. Never put random
-- third-party ids here.
local Players = game:GetService("Players")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local Ui = require(script.Parent.Ui)

local Audio = {}

-- Music layers (looped, cross-faded by intensity).
local MUSIC: { [string]: string } = {
	lobby = "",
	calm = "",
	boss = "",
	danger = "",
}

-- One-shot SFX.
local SFX: { [string]: string } = {
	ui_click = "",
	ui_select = "",
	error = "",
	place_fire = "",
	place_water = "",
	place_earth = "",
	place_air = "",
	upgrade = "",
	sell = "",
	attack_sent = "",
	attack_incoming = "",
	leak = "",
	wave_start = "",
	boss_wave = "",
	victory = "",
	defeat = "",
}

local ctx: any
local musicGroup: SoundGroup
local sfxGroup: SoundGroup
local musicSounds: { [string]: Sound } = {}
local sfxSounds: { [string]: Sound } = {}
local intensity = "calm"
local lowLives = false
local bossActive = false
local settingsFrame: Frame

local function hasId(id: string?): boolean
	return type(id) == "string" and id ~= ""
end

local function savedVolume(attr: string, default: number): number
	local v = Players.LocalPlayer:GetAttribute(attr)
	return if type(v) == "number" then math.clamp(v, 0, 1) else default
end

function Audio.play(name: string)
	local s = sfxSounds[name]
	if s then
		s:Play()
	end
end

local function setMusic(layer: string)
	if intensity == layer and musicSounds[layer] and musicSounds[layer].IsPlaying then
		return
	end
	intensity = layer
	for name, s in musicSounds do
		local target = if name == layer then 1 else 0
		if target > 0 and not s.IsPlaying then
			s.Volume = 0
			s:Play()
		end
		TweenService:Create(s, TweenInfo.new(1.5), { Volume = target }):Play()
	end
end

local function updateIntensity()
	if not ctx.State.inMatch() then
		setMusic("lobby")
	elseif lowLives then
		setMusic("danger")
	elseif bossActive then
		setMusic("boss")
	else
		setMusic("calm")
	end
end

function Audio.onWaveStarted(isBoss: boolean)
	bossActive = isBoss
	Audio.play(if isBoss then "boss_wave" else "wave_start")
	updateIntensity()
end

function Audio.setLowLives(on: boolean)
	if lowLives ~= on then
		lowLives = on
		updateIntensity()
	end
end

-- ===== settings panel ======================================================================

local function slider(parent: Instance, y: number, labelText: string, attr: string, group: SoundGroup)
	Ui.label(parent, labelText, { Position = UDim2.fromOffset(0, y), Size = UDim2.new(1, 0, 0, 22), Font = Ui.FONT_BOLD })
	local track = Ui.make("TextButton", {
		Text = "",
		AutoButtonColor = false,
		Position = UDim2.fromOffset(0, y + 26),
		Size = UDim2.new(1, 0, 0, 44),
		BackgroundTransparency = 1,
	}, parent)
	local rail = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0, 0.5),
		Position = UDim2.fromScale(0, 0.5),
		Size = UDim2.new(1, 0, 0, 8),
		BackgroundColor3 = Ui.Theme.panelAlt,
		BorderSizePixel = 0,
	}, track)
	Ui.round(rail)
	local fill = Ui.make("Frame", { Size = UDim2.fromScale(group.Volume, 1), BackgroundColor3 = Ui.Theme.accent, BorderSizePixel = 0 }, rail)
	Ui.round(fill)
	local knob = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(group.Volume, 0.5),
		Size = UDim2.fromOffset(28, 28),
		BackgroundColor3 = Color3.new(1, 1, 1),
	}, track)
	Ui.round(knob)
	Ui.stroke(knob, Ui.Theme.accent, 2)

	local dragging: InputObject? = nil
	local function setFromX(x: number)
		local a = track.AbsolutePosition.X
		local w = math.max(1, track.AbsoluteSize.X)
		local v = math.clamp((x - a) / w, 0, 1)
		v = math.floor(v * 20 + 0.5) / 20
		group.Volume = v
		fill.Size = UDim2.fromScale(v, 1)
		knob.Position = UDim2.fromScale(v, 0.5)
		Players.LocalPlayer:SetAttribute(attr, v)
	end
	track.InputBegan:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
			dragging = input
			setFromX(input.Position.X)
		end
	end)
	UserInputService.InputChanged:Connect(function(input)
		if not dragging then
			return
		end
		if input == dragging or input.UserInputType == Enum.UserInputType.MouseMovement then
			setFromX(input.Position.X)
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input == dragging or input.UserInputType == Enum.UserInputType.MouseButton1 then
			dragging = nil
		end
	end)
end

function Audio.toggleSettings()
	settingsFrame.Visible = not settingsFrame.Visible
end

function Audio.start(c)
	ctx = c
	musicGroup = Instance.new("SoundGroup")
	musicGroup.Name = "ETD_Music"
	musicGroup.Volume = savedVolume("MusicVolume", 0.5)
	musicGroup.Parent = SoundService
	sfxGroup = Instance.new("SoundGroup")
	sfxGroup.Name = "ETD_Sfx"
	sfxGroup.Volume = savedVolume("SfxVolume", 0.8)
	sfxGroup.Parent = SoundService

	for name, id in MUSIC do
		if hasId(id) then
			local s = Instance.new("Sound")
			s.Name = "Music_" .. name
			s.SoundId = id
			s.Looped = true
			s.Volume = 0
			s.SoundGroup = musicGroup
			s.Parent = SoundService
			musicSounds[name] = s
		end
	end
	for name, id in SFX do
		if hasId(id) then
			local s = Instance.new("Sound")
			s.Name = "Sfx_" .. name
			s.SoundId = id
			s.SoundGroup = sfxGroup
			s.Parent = SoundService
			sfxSounds[name] = s
		end
	end

	local _, root = Ui.screen("ETD_Settings", 20)
	settingsFrame = Ui.panel(root, {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -16, 0, 72),
		Size = UDim2.fromOffset(320, 240),
		Visible = false,
	})
	Ui.padding(settingsFrame, 14)
	Ui.label(settingsFrame, Ui.t("SETTINGS", nil, "Settings"), { Size = UDim2.new(0.7, 0, 0, 28), Font = Ui.FONT_BOLD, TextSize = 20 })
	Ui.button(settingsFrame, "✕", {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.fromOffset(Ui.TAP, 44),
		BackgroundColor3 = Ui.Theme.panelAlt,
		TextColor3 = Ui.Theme.text,
	}, Audio.toggleSettings)
	slider(settingsFrame, 50, Ui.t("MUSIC_VOLUME", nil, "Music"), "MusicVolume", musicGroup)
	slider(settingsFrame, 128, Ui.t("SFX_VOLUME", nil, "Sound effects"), "SfxVolume", sfxGroup)

	ctx.State.on("mode", function()
		bossActive = false
		lowLives = false
		updateIntensity()
	end)
	updateIntensity()
end

return Audio
