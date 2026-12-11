-- Audio: Music + SFX SoundGroups (separate volume and mute), settings panel, persisted settings,
-- adaptive music state machine and SFX with variants, pitch variation, voice and rate limits.
-- Plan: docs/AUDIO_PLAN.md. Asset ids: SoundBank.luau ONLY (never ids in this file).
--
-- Silent-capable: every asset id that is not "rbxassetid://<digits>" is treated as missing and
-- skipped without a warning, so the internal Studio test runs fully silent and error-free.
--
-- Public API (used by other controllers):
--   Audio.play(name)              one-shot SFX by SoundBank.SFX key; "victory"/"defeat" also start
--                                 the result music cue (idempotent per match); "upgrade" picks the
--                                 selected tower's element variant when one exists.
--   Audio.onWaveStarted(isBoss)   wave horn / boss horn + music (idempotent per wave number)
--   Audio.setLowLives(on)         low-lives intensity input
--   Audio.towerAttack(el, gain?)  element attack sound (rate/voice limited)
--   Audio.toggleSettings()        show/hide the audio settings panel
--   Audio.getSettings()           copy of { musicVolume, sfxVolume, musicMuted, sfxMuted, tutorialSeen }
--   Audio.updateSettings(partial) merge + debounced SaveSettings (e.g. { tutorialSeen = true })
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local ContentProvider = game:GetService("ContentProvider")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local Ui = require(script.Parent.Ui)
local SoundBank = require(script.Parent.SoundBank)

local Audio = {}

-- ===== tuning ==============================================================================
local SAVE_DEBOUNCE = 1 -- seconds after the last change before SaveSettings is sent
local TICK = 0.25 -- music/intensity evaluation period
local LOW_LIVES_FRACTION = 0.2 -- <= 20 % of start lives counts as "low" (10 of 50)
local INTENSE_MONSTERS = 120 -- monsters alive on my board that count as pressure
local PRESSURE_ATTACK_COUNT = 20 -- an arriving send of this size raises pressure
local PRESSURE_SECONDS = 20
local INTENSE_MIN_HOLD = 20 -- once intense, stay at least this long
local INTENSE_RELEASE = 12 -- condition must be false this long before leaving intense
local LAYER_FADE_IN = 4
local LAYER_FADE_OUT = 6
local BOSS_MAX_SECONDS = 90 -- boss music ends at the latest this long after the boss horn
local BREATHER_MIN, BREATHER_MAX = 20, 40 -- anti-fatigue silence/ambience gaps in battle
local FATIGUE = { { minutes = 30, gain = 0.75 }, { minutes = 15, gain = 0.85 } } -- long-match music trim
local SPECTATE_GAIN = 0.5
local POST_GAIN = 0.6
local COMBAT_SEARCH_RADIUS = 4 -- cells around a damaged monster to look for the shooting tower
local COMBAT_MAX_HITS = 8 -- damaged monsters examined per snapshot
local COMBAT_MAX_KILLS = 2 -- kill impacts per snapshot
local STING_SILENCE = 3.5 -- music rest after a victory/defeat stinger when no music cue exists

local ELEMENTS = { "Fire", "Water", "Earth", "Air" }

-- ===== state ===============================================================================
local ctx: any
local musicGroup: SoundGroup
local sfxGroup: SoundGroup
local duckValue: NumberValue
local fatigueGain = 1
local duckToken = 0

local settings = { musicVolume = 0.5, sfxVolume = 0.8, musicMuted = false, sfxMuted = false, tutorialSeen = false }
local profileLoaded = false
local savePending = false
local saveToken = 0
local localEdits: { [string]: boolean } = {}
local refreshers: { () -> () } = {}
local settingsFrame: Frame?
local settingsLayout: (() -> ())? = nil -- re-places the settings panel (responsive pass)

-- match flags (reset on every match init)
local lowLives = false
local livesWarned = false
local bossActive = false
local bossWave = -1
local bossUntil = 0
local intenseActive = false
local intenseSince = 0
local intenseFalseSince = 0
local pressureUntil = 0
local lastWaveHandled = 0
local outcome: string? = nil -- "victory" | "defeat"
local cuePlaying = false
local cueToken = 0
local resultsShown = false
local postSilenceUntil = 0
local breatherUntil = 0
local nextBreatherAt = 0
local lastTickSec = -1

-- ===== helpers =============================================================================

local function num01(v: any, default: number): number
	if type(v) == "number" and v == v then
		return math.clamp(v, 0, 1)
	end
	return default
end

local function validIds(list: { string }?): { string }
	local out = {}
	if type(list) == "table" then
		for _, id in list do
			if SoundBank.valid(id) then
				table.insert(out, id)
			end
		end
	end
	return out
end

-- ===== group volumes / ducking =============================================================

local function applyGroupVolumes()
	if musicGroup then
		local duck = if duckValue then duckValue.Value else 1
		musicGroup.Volume = if settings.musicMuted then 0 else settings.musicVolume * duck * fatigueGain
	end
	if sfxGroup then
		sfxGroup.Volume = if settings.sfxMuted then 0 else settings.sfxVolume
	end
end

-- Lowers the music bus to `amount` (linear) for `hold` seconds, then releases.
local function duckMusic(amount: number, hold: number)
	if not duckValue then
		return
	end
	duckToken += 1
	local token = duckToken
	local target = math.min(duckValue.Value, math.clamp(amount, 0, 1))
	TweenService:Create(duckValue, TweenInfo.new(0.15), { Value = target }):Play()
	task.delay(hold, function()
		if token == duckToken then
			TweenService:Create(duckValue, TweenInfo.new(0.8, Enum.EasingStyle.Sine), { Value = 1 }):Play()
		end
	end)
end

-- ===== SFX engine ==========================================================================

type Voice = { sound: Sound, priority: number, startedAt: number, key: string }

local sfxAvail: { [string]: { string } } = {} -- key -> valid ids (computed once)
local pools: { [string]: { Sound } } = {}
local lastStart: { [string]: number } = {}
local lastVariant: { [string]: string } = {}
local recentStarts: { [string]: { number } } = {}
local voices: { Voice } = {}
local rng = Random.new()

local function sfxAvailable(key: string): boolean
	local ids = sfxAvail[key]
	return ids ~= nil and #ids > 0
end

local function pruneVoices()
	local i = 1
	while i <= #voices do
		if voices[i].sound.IsPlaying then
			i += 1
		else
			table.remove(voices, i)
		end
	end
end

local function countVoices(priority: number?): number
	local n = 0
	for _, v in voices do
		if priority == nil or v.priority == priority then
			n += 1
		end
	end
	return n
end

-- Stops and returns the oldest voice with priority < `below` (nil if none).
local function stealVoice(below: number): Voice?
	local best: Voice? = nil
	local bestIndex = 0
	for i, v in voices do
		if v.priority < below and (best == nil or v.priority < best.priority or (v.priority == best.priority and v.startedAt < best.startedAt)) then
			best = v
			bestIndex = i
		end
	end
	if best then
		best.sound:Stop()
		table.remove(voices, bestIndex)
	end
	return best
end

local function rateAllowed(key: string, def: any, now: number): boolean
	if now - (lastStart[key] or -math.huge) < (def.minGap or 0) then
		return false
	end
	local cap = def.perSecond
	if cap then
		local list = recentStarts[key]
		if not list then
			list = {}
			recentStarts[key] = list
		end
		while #list > 0 and now - list[1] > 1 do
			table.remove(list, 1)
		end
		if #list >= cap then
			return false
		end
		table.insert(list, now)
	end
	return true
end

local function pickVariant(key: string, ids: { string }): string
	if #ids == 1 then
		return ids[1]
	end
	local id = ids[rng:NextInteger(1, #ids)]
	if id == lastVariant[key] then
		local i = (table.find(ids, id) or 1) % #ids + 1
		id = ids[i]
	end
	lastVariant[key] = id
	return id
end

local function poolSound(key: string, def: any): Sound?
	local pool = pools[key]
	if not pool then
		pool = {}
		pools[key] = pool
	end
	for _, s in pool do
		if not s.IsPlaying then
			return s
		end
	end
	if #pool < (def.voices or 1) then
		local s = Instance.new("Sound")
		s.Name = "Sfx_" .. key
		s.SoundGroup = sfxGroup
		s.Parent = SoundService
		table.insert(pool, s)
		return s
	end
	-- all voices of this key busy: restart the oldest one (newest information wins)
	local oldest: Sound? = nil
	local oldestAt = math.huge
	for _, v in voices do
		if v.key == key and v.startedAt < oldestAt then
			oldest = v.sound
			oldestAt = v.startedAt
		end
	end
	if oldest then
		oldest:Stop()
		pruneVoices()
	end
	return oldest
end

-- Plays one SFX key. Returns true if a sound actually started.
local function playSfx(key: string, gain: number?): boolean
	local def = SoundBank.SFX[key]
	if not def or not sfxGroup then
		return false
	end
	local ids = sfxAvail[key]
	if not ids or #ids == 0 then
		return false -- silent no-op: no asset yet
	end
	if settings.sfxMuted or settings.sfxVolume <= 0 then
		return false
	end
	local now = os.clock()
	pruneVoices()
	local priority = def.priority or 2
	if priority <= 1 and countVoices(1) >= SoundBank.LIMITS.maxCombatVoices then
		return false
	end
	if not rateAllowed(key, def, now) then
		return false
	end
	if #voices >= SoundBank.LIMITS.maxVoices then
		if priority <= 1 or not stealVoice(priority) then
			return false
		end
	end
	local s = poolSound(key, def)
	if not s then
		return false
	end
	lastStart[key] = now
	local pitch = def.pitch or { 1, 1 }
	s.SoundId = pickVariant(key, ids)
	s.PlaybackSpeed = pitch[1] + rng:NextNumber() * (pitch[2] - pitch[1])
	s.Volume = (def.volume or 0.7) * math.clamp(gain or 1, 0, 1)
	s.TimePosition = 0
	s:Play()
	table.insert(voices, { sound = s, priority = priority, startedAt = now, key = key })
	if def.duck then
		duckMusic(def.duck, def.duckHold or 1)
	end
	return true
end

-- ===== music engine ========================================================================

type Playing = { state: string, def: any, stateDef: any, sound: Sound, layer: Sound?, layerOn: boolean, gain: number }

local musicAvail: { [string]: { any } } = {} -- state -> track defs with valid ids
local musicSounds: { [string]: Sound } = {} -- ref -> Sound
local variantIndex: { [string]: number } = {}
local cur: Playing? = nil
local currentState = ""
local battleLoops = 0

local function musicSound(ref: string, id: string, looped: boolean): Sound
	local s = musicSounds[ref]
	if not s then
		s = Instance.new("Sound")
		s.Name = "Music_" .. ref
		s.SoundId = id
		s.Looped = looped
		s.Volume = 0
		s.SoundGroup = musicGroup
		s.Parent = SoundService
		musicSounds[ref] = s
	end
	return s
end

local function fadeTo(s: Sound, volume: number, seconds: number, stopAfter: boolean?)
	local tween = TweenService:Create(s, TweenInfo.new(math.max(0.05, seconds), Enum.EasingStyle.Sine, Enum.EasingDirection.InOut), { Volume = volume })
	if stopAfter then
		tween.Completed:Connect(function(status)
			if status == Enum.PlaybackState.Completed and s.Volume <= 0.001 then
				s:Stop()
			end
		end)
	end
	tween:Play()
end

local function trackFor(state: string, advance: boolean?): any
	local list = musicAvail[state]
	if not list or #list == 0 then
		return nil
	end
	local i = variantIndex[state] or 1
	if advance then
		i = i % #list + 1
	end
	if i > #list then
		i = 1
	end
	variantIndex[state] = i
	return list[i]
end

-- Maps a logical music state to (stateDefKey, trackDef, layerOn, gain) with fallbacks.
local function resolve(state: string): (string?, any, boolean, number)
	local function have(s: string): boolean
		return musicAvail[s] ~= nil and #musicAvail[s] > 0
	end
	if state == "lobby" then
		return "lobby", trackFor("lobby"), false, 1
	elseif state == "post" then
		return "lobby", trackFor("lobby"), false, POST_GAIN
	elseif state == "prep" then
		if have("prep") then
			return "prep", trackFor("prep"), false, 1
		end
		return "lobby", trackFor("lobby"), false, 0.7
	elseif state == "battle" then
		return "battle", trackFor("battle"), false, 1
	elseif state == "spectate" then
		return "battle", trackFor("battle"), false, SPECTATE_GAIN
	elseif state == "intense" then
		local t = trackFor("battle")
		if t and SoundBank.valid(t.layerId) then
			return "battle", t, true, 1
		elseif have("intense") then
			return "intense", trackFor("intense"), false, 1
		end
		return "battle", t, false, 1
	elseif state == "boss" then
		if have("boss") then
			return "boss", trackFor("boss"), false, 1
		end
		return resolve("intense")
	elseif state == "victory" or state == "defeat" then
		return state, trackFor(state), false, 1
	elseif state == "breather" then
		return "ambience", trackFor("ambience"), false, 1
	end
	return nil, nil, false, 1
end

local function stopCurrent(fadeOut: number)
	local c = cur
	if not c then
		return
	end
	fadeTo(c.sound, 0, fadeOut, true)
	if c.layer then
		fadeTo(c.layer, 0, fadeOut, true)
	end
	cur = nil
end

local updateMusic: () -> ()

local function startTrack(state: string, stateKey: string, def: any, layerOn: boolean, gain: number)
	local stateDef = SoundBank.MUSIC[stateKey]
	local c = cur
	local fadeIn = stateDef.fadeIn or 2
	-- Same track (battle <-> intense <-> spectate): adjust gain and stem only, no restart.
	if c and c.def == def then
		fadeTo(c.sound, (def.volume or 0.5) * gain, fadeIn)
		if c.layer then
			local on = layerOn
			fadeTo(c.layer, if on then (def.layerVolume or 0.4) * gain else 0, if on then LAYER_FADE_IN else LAYER_FADE_OUT)
		end
		c.state = state
		c.layerOn = layerOn
		c.gain = gain
		return
	end
	local fadeOut = if c then (c.stateDef.fadeOut or 2) else 0
	stopCurrent(math.min(fadeOut, fadeIn + 1))
	local loop = stateDef.loop ~= false
	local s = musicSound(def.ref, def.id, loop)
	if not s.IsPlaying then
		s.Volume = 0
		s.TimePosition = 0
		s:Play()
	end
	local layer: Sound? = nil
	if SoundBank.valid(def.layerId) then
		local l = musicSound(def.layerRef or (def.ref .. "-INT"), def.layerId, true)
		if not l.IsPlaying then
			l.Volume = 0
			l.TimePosition = s.TimePosition -- keep the stem phase-locked to its base track
			l:Play()
		end
		layer = l
	end
	fadeTo(s, (def.volume or 0.5) * gain, fadeIn)
	if layer then
		fadeTo(layer, if layerOn then (def.layerVolume or 0.4) * gain else 0, if layerOn then LAYER_FADE_IN else fadeIn)
	end
	cur = { state = state, def = def, stateDef = stateDef, sound = s, layer = layer, layerOn = layerOn, gain = gain }
	if stateKey == "battle" then
		battleLoops = 0
	end
end

local function setMusicState(state: string)
	if state == currentState then
		return
	end
	currentState = state
	local stateKey, def, layerOn, gain = resolve(state)
	if not stateKey or not def then
		local c = cur
		stopCurrent(if c then (c.stateDef.fadeOut or 2) else 1)
		return
	end
	startTrack(state, stateKey, def, layerOn, gain)
end

local function desiredState(): string
	local S = ctx.State
	if not S.inMatch() then
		return "lobby"
	end
	if cuePlaying and outcome then
		return outcome
	end
	if os.clock() < postSilenceUntil then
		return "silence"
	end
	if resultsShown or outcome == "victory" then
		return "post"
	end
	if outcome == "defeat" then
		return "spectate"
	end
	if (S.wave or 0) <= 0 then
		return "prep"
	end
	if bossActive then
		return "boss"
	end
	if intenseActive then
		return "intense"
	end
	if os.clock() < breatherUntil then
		return "breather"
	end
	return "battle"
end

updateMusic = function()
	if not ctx or not musicGroup then
		return
	end
	setMusicState(desiredState())
end

-- Base-track loop handler: keeps the stem in sync and schedules anti-fatigue breathers.
local function onTrackLooped(s: Sound)
	local c = cur
	if not c or c.sound ~= s then
		return
	end
	if c.layer then
		c.layer.TimePosition = s.TimePosition
	end
	if c.state == "battle" then
		battleLoops += 1
		local limit = SoundBank.MUSIC.battle.loopsBeforeBreak or 2
		if battleLoops >= limit and os.clock() >= nextBreatherAt then
			breatherUntil = os.clock() + rng:NextNumber(BREATHER_MIN, BREATHER_MAX)
			nextBreatherAt = breatherUntil + 120
			trackFor("battle", true) -- the next battle section uses the other variant
			updateMusic()
		end
	end
end

-- ===== outcome / match flow ================================================================

local function setOutcome(kind: string)
	if outcome ~= nil or not ctx.State.inMatch() then
		return
	end
	outcome = kind
	playSfx(kind) -- short stinger (SFX group)
	local _, def = resolve(kind)
	cueToken += 1
	if def then
		cuePlaying = true
		local token = cueToken
		local maxSeconds = SoundBank.MUSIC[kind].maxSeconds or 40
		task.delay(maxSeconds, function()
			if token == cueToken and cuePlaying then
				cuePlaying = false
				updateMusic()
			end
		end)
	elseif sfxAvailable(kind) then
		-- [Track 8] No music cue uploaded (the alpha pack ships the SFX stinger only): let the
		-- stinger play out over silence before the post-match / spectate bed fades in.
		postSilenceUntil = os.clock() + STING_SILENCE
	end
	updateMusic()
end

local function onCueEnded(s: Sound)
	local c = cur
	if c and c.sound == s and cuePlaying then
		cuePlaying = false
		postSilenceUntil = os.clock() + 2 -- short silence after the cue before the post-match bed
		cur = nil
		currentState = "" -- force re-evaluation
		updateMusic()
	end
end

local function resetMatchFlags()
	lowLives = false
	livesWarned = false
	bossActive = false
	bossWave = -1
	bossUntil = 0
	intenseActive = false
	intenseSince = 0
	intenseFalseSince = 0
	pressureUntil = 0
	lastWaveHandled = 0
	outcome = nil
	cuePlaying = false
	cueToken += 1
	resultsShown = false
	postSilenceUntil = 0
	breatherUntil = 0
	nextBreatherAt = 0
	lastTickSec = -1
	fatigueGain = 1
	applyGroupVolumes()
end

local function handleWave(isBoss: boolean)
	local n = ctx.State.wave or 0
	if n == lastWaveHandled then
		return
	end
	lastWaveHandled = n
	breatherUntil = 0
	if isBoss then
		bossActive = true
		bossWave = n
		bossUntil = os.clock() + BOSS_MAX_SECONDS
		playSfx("boss_wave")
	else
		playSfx("wave_start")
	end
	-- Income for wave n-1 is paid when wave n starts (D-SETTLE).
	if n >= 2 then
		task.delay(0.6, function()
			playSfx("income")
		end)
	end
	updateMusic()
end

-- ===== combat sounds derived from snapshots ===============================================

local prevHp: { [number]: { hp: number, x: number, y: number } } = {}
local combatSlot: number? = nil
local combatEnabled = false -- true only when at least one attack/impact id exists

local function nearestTowerElement(owner: string, mx: number, my: number): string?
	local S = ctx.State
	local cx, cy = math.floor(mx + 0.5), math.floor(my + 0.5)
	for r = 0, COMBAT_SEARCH_RADIUS do
		for dx = -r, r do
			for dy = -r, r do
				if math.max(math.abs(dx), math.abs(dy)) == r then
					local t = S.towerAt(owner, cx + dx, cy + dy)
					if t and t.element then
						return t.element
					end
				end
			end
		end
	end
	return nil
end

function Audio.towerAttack(element: string, gain: number?)
	if type(element) == "string" then
		playSfx("attack_" .. string.lower(element), gain)
	end
end

local function onSnapshot(completed: any)
	if not combatEnabled or settings.sfxMuted or settings.sfxVolume <= 0 then
		return
	end
	local S = ctx.State
	if not S.inMatch() or type(completed) ~= "table" then
		return
	end
	local owner = S.viewing or S.you
	local slot = S.slotOf(owner)
	if not slot or not owner then
		return
	end
	if slot ~= combatSlot then
		combatSlot = slot
		table.clear(prevHp)
	end
	local list = completed[slot]
	if type(list) ~= "table" then
		return
	end
	local hits: { [string]: number } = {}
	local examined = 0
	local seen: { [number]: boolean } = {}
	for _, m in list do
		local id = m.id
		seen[id] = true
		local p = prevHp[id]
		if p and m.hp < p.hp - 0.004 and examined < COMBAT_MAX_HITS then
			examined += 1
			local el = nearestTowerElement(owner, m.x, m.y)
			if el then
				hits[el] = (hits[el] or 0) + 1
			end
		end
		if p then
			p.hp, p.x, p.y = m.hp, m.x, m.y
		else
			prevHp[id] = { hp = m.hp, x = m.x, y = m.y }
		end
	end
	-- Vanished monsters with low hp that were not at the exit: count as kills (impact sound).
	local kills = 0
	local exitY = Config.Match.exit[2]
	for id, p in prevHp do
		if not seen[id] then
			if kills < COMBAT_MAX_KILLS and p.hp < 0.35 and math.abs(p.y - exitY) > 1.5 then
				local el = nearestTowerElement(owner, p.x, p.y)
				if el then
					kills += 1
					local key = "impact_" .. string.lower(el)
					task.delay(rng:NextNumber() * 0.08, function()
						playSfx(key)
					end)
				end
			end
			prevHp[id] = nil
		end
	end
	for _, el in ELEMENTS do
		local n = hits[el]
		if n then
			local g = math.min(1, 0.6 + 0.1 * n)
			-- small jitter so the 10 Hz snapshot rate never sounds like a metronome
			task.delay(rng:NextNumber() * 0.09, function()
				Audio.towerAttack(el, g)
			end)
		end
	end
end

-- ===== intensity / ticker ==================================================================

local function nextWaveIsBoss(): boolean
	for _, g in ctx.State.nextWave or {} do
		if type(g) == "table" and g.isBoss then
			return true
		end
	end
	return false
end

local function myMonsterCount(): number
	local S = ctx.State
	local slot = S.mySlot()
	local list = slot and S.snapshots[slot]
	return if type(list) == "table" then #list else 0
end

local function tick()
	local S = ctx.State
	if not S.inMatch() then
		return
	end
	local now = os.clock()

	-- boss timeout
	if bossActive and now > bossUntil then
		bossActive = false
	end

	-- intensity with hysteresis
	local cond = lowLives or myMonsterCount() >= INTENSE_MONSTERS or now < pressureUntil
	if cond then
		intenseFalseSince = 0
		if not intenseActive then
			intenseActive = true
			intenseSince = now
		end
	elseif intenseActive then
		if intenseFalseSince == 0 then
			intenseFalseSince = now
		end
		if now - intenseFalseSince >= INTENSE_RELEASE and now - intenseSince >= INTENSE_MIN_HOLD then
			intenseActive = false
		end
	end
	if intenseActive or bossActive then
		breatherUntil = 0
	end

	-- long-match fatigue trim
	local minutes = (S.matchTime or 0) / 60
	local g = 1
	for _, f in FATIGUE do
		if minutes >= f.minutes then
			g = f.gain
			break
		end
	end
	if g ~= fatigueGain then
		fatigueGain = g
		applyGroupVolumes()
	end

	-- countdown ticks before the first wave and before boss waves (last 3 seconds)
	if not outcome then
		local t = S.timeToNextWave()
		local sec = math.ceil(t)
		if t > 3.5 then
			lastTickSec = -1
		elseif sec >= 1 and sec <= 3 and sec ~= lastTickSec and ((S.wave or 0) == 0 or nextWaveIsBoss()) then
			lastTickSec = sec
			playSfx("countdown_tick")
		end
	end

	updateMusic()
end

-- ===== settings persistence ================================================================

local function refreshUi()
	for _, fn in refreshers do
		fn()
	end
end

local function flushSave()
	if not profileLoaded then
		savePending = true -- sent once ProfileSettings arrived, so tutorialSeen is never clobbered
		return
	end
	savePending = false
	ctx.Net.send(ctx.Net.Remotes.C2S.SaveSettings, {
		musicVolume = settings.musicVolume,
		sfxVolume = settings.sfxVolume,
		musicMuted = settings.musicMuted,
		sfxMuted = settings.sfxMuted,
		tutorialSeen = settings.tutorialSeen,
	})
end

local function scheduleSave()
	savePending = true
	saveToken += 1
	local token = saveToken
	task.delay(SAVE_DEBOUNCE, function()
		if token == saveToken then
			flushSave()
		end
	end)
end

local function onProfileSettings(p: any)
	if type(p) ~= "table" then
		return
	end
	-- Fields the user already changed this session keep the local value.
	if not localEdits.musicVolume then
		settings.musicVolume = num01(p.musicVolume, settings.musicVolume)
	end
	if not localEdits.sfxVolume then
		settings.sfxVolume = num01(p.sfxVolume, settings.sfxVolume)
	end
	if not localEdits.musicMuted and type(p.musicMuted) == "boolean" then
		settings.musicMuted = p.musicMuted
	end
	if not localEdits.sfxMuted and type(p.sfxMuted) == "boolean" then
		settings.sfxMuted = p.sfxMuted
	end
	if not localEdits.tutorialSeen and type(p.tutorialSeen) == "boolean" then
		settings.tutorialSeen = p.tutorialSeen
	end
	profileLoaded = true
	applyGroupVolumes()
	refreshUi()
	if savePending then
		scheduleSave()
	end
end

local function setSetting(key: string, value: any)
	if settings[key] == value then
		return
	end
	settings[key] = value
	localEdits[key] = true
	applyGroupVolumes()
	refreshUi()
	scheduleSave()
end

function Audio.getSettings(): { [string]: any }
	return table.clone(settings)
end

-- Merge known fields and save (debounced). Used e.g. by the tutorial for tutorialSeen.
function Audio.updateSettings(partial: { [string]: any })
	if type(partial) ~= "table" then
		return
	end
	for key, v in partial do
		if key == "musicVolume" or key == "sfxVolume" then
			if type(v) == "number" then
				setSetting(key, num01(v, settings[key]))
			end
		elseif key == "musicMuted" or key == "sfxMuted" or key == "tutorialSeen" then
			if type(v) == "boolean" then
				setSetting(key, v)
			end
		end
	end
end

-- ===== public hooks ========================================================================

local function selectedElement(): string?
	local S = ctx and ctx.State
	local sel = S and S.selection
	local t = sel and S.towerAt(S.you, sel.x, sel.y)
	return t and t.element or nil
end

function Audio.play(name: string)
	if type(name) ~= "string" then
		return
	end
	if name == "victory" or name == "defeat" then
		setOutcome(name)
		return
	end
	if name == "upgrade" then
		local el = selectedElement()
		local key = el and ("upgrade_" .. string.lower(el))
		if key and sfxAvailable(key) then
			playSfx(key)
			return
		end
	end
	playSfx(name)
end

function Audio.onWaveStarted(isBoss: boolean)
	if ctx then
		handleWave(isBoss == true)
	end
end

function Audio.setLowLives(on: boolean)
	on = on == true
	if lowLives == on then
		return
	end
	lowLives = on
	if on and not livesWarned then
		livesWarned = true
		playSfx("lives_low")
	end
end

local function onEvent(ev: any)
	if type(ev) ~= "table" then
		return
	end
	local S = ctx.State
	local t = ev.t
	if t == "waveStarted" then
		handleWave(ev.isBoss == true)
	elseif t == "waveCleared" then
		if ev.wave == bossWave and bossActive then
			bossActive = false
			trackFor("battle", true) -- after a boss, battle resumes with the other variant
			updateMusic()
		end
		if (ev.bonus or 0) > 0 then
			playSfx("wave_clear")
		end
	elseif t == "attackArrived" then
		playSfx("attack_arrived")
		if (ev.count or 0) >= PRESSURE_ATTACK_COUNT then
			pressureUntil = os.clock() + PRESSURE_SECONDS
		end
	elseif t == "playerEliminated" then
		if ev.player == S.you then
			playSfx("eliminated")
			setOutcome("defeat")
		else
			playSfx("opponent_eliminated")
		end
	end
end

local function onResults(r: any)
	resultsShown = true
	if type(r) == "table" and outcome == nil then
		for _, p in r.players or {} do
			if type(p) == "table" and p.id == ctx.State.you then
				setOutcome(if p.placement == 1 then "victory" else "defeat")
				break
			end
		end
	end
	updateMusic()
end

local function onState()
	local p = ctx.State.private
	local lives = type(p) == "table" and p.lives or 0
	local start = Config.Match.startLives or 50
	if type(lives) == "number" and lives > 0 then
		Audio.setLowLives(lives <= math.max(1, math.floor(start * LOW_LIVES_FRACTION)))
	end
end

-- ===== settings panel ======================================================================

local function volumeRow(parent: Instance, y: number, labelKey: string, labelFallback: string, volKey: string, muteKey: string)
	local label = Ui.fitText(Ui.label(parent, "", {
		Position = UDim2.fromOffset(0, y),
		Size = UDim2.new(1, -(Ui.TAP + 12), 0, 22),
		Font = Ui.FONT_BOLD,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	local track = Ui.make("TextButton", {
		Text = "",
		AutoButtonColor = false,
		Position = UDim2.fromOffset(0, y + 24),
		Size = UDim2.new(1, -(Ui.TAP + 16), 0, Ui.TAP),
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
	local fill = Ui.make("Frame", { Size = UDim2.fromScale(0, 1), BackgroundColor3 = Ui.Theme.accent, BorderSizePixel = 0 }, rail)
	Ui.round(fill)
	local knob = Ui.make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0, 0.5),
		Size = UDim2.fromOffset(30, 30),
		BackgroundColor3 = Color3.new(1, 1, 1),
	}, track)
	Ui.round(knob)
	Ui.stroke(knob, Ui.Theme.accent, 2)

	local muteButton = Ui.button(parent, "", {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, 0, 0, y + 24),
		Size = UDim2.fromOffset(Ui.TAP + 8, Ui.TAP),
		TextSize = 14,
		TextWrapped = false,
	}, function()
		setSetting(muteKey, not settings[muteKey])
		playSfx("ui_toggle")
	end)

	local function refresh()
		local v = settings[volKey]
		local muted = settings[muteKey]
		local name = Ui.t(labelKey, nil, labelFallback)
		-- State is always shown as text too (never by icon or sound alone).
		label.Text = if muted
			then name .. " · " .. Ui.t("AUDIO_MUTED", nil, "muted")
			else name .. " · " .. tostring(math.floor(v * 100 + 0.5)) .. "%"
		fill.Size = UDim2.fromScale(v, 1)
		knob.Position = UDim2.fromScale(v, 0.5)
		fill.BackgroundColor3 = if muted then Ui.Theme.stroke else Ui.Theme.accent
		muteButton.Text = if muted then Ui.t("AUDIO_OFF", nil, "🔇 Off") else Ui.t("AUDIO_ON", nil, "🔊 On")
		muteButton.BackgroundColor3 = if muted then Ui.Theme.bad else Ui.Theme.good
	end
	table.insert(refreshers, refresh)
	refresh()

	local dragging: InputObject? = nil
	local function setFromX(x: number)
		local a = track.AbsolutePosition.X
		local w = math.max(1, track.AbsoluteSize.X)
		local v = math.clamp((x - a) / w, 0, 1)
		v = math.floor(v * 20 + 0.5) / 20
		if settings[muteKey] and v > 0 then
			setSetting(muteKey, false) -- moving a slider unmutes that bus
		end
		setSetting(volKey, v)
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
		if dragging and (input == dragging or input.UserInputType == Enum.UserInputType.MouseButton1) then
			dragging = nil
			if volKey == "sfxVolume" then
				playSfx("ui_click") -- audible level preview
			end
		end
	end)
end

-- ===== graphics / touch selectors (Track 10 APIs; session only, never saved) ================

-- Quality is not part of ctx in the boot order; fall back to requiring the sibling module.
-- Both lookups are guarded so a missing module only hides its selector.
local function qualityModule(): any
	if ctx and ctx.Quality then
		return ctx.Quality
	end
	local m = script.Parent:FindFirstChild("Quality")
	if m and m:IsA("ModuleScript") then
		local ok, mod = pcall(require, m)
		if ok and type(mod) == "table" then
			return mod
		end
	end
	return nil
end

local MODE_LABEL: { [string]: { string } } = {
	auto = { "SET_AUTO", "Auto" },
	high = { "SET_HIGH", "High" },
	medium = { "SET_MEDIUM", "Medium" },
	low = { "SET_LOW", "Low" },
	on = { "SET_ON", "On" },
	off = { "SET_OFF", "Off" },
}

-- A labelled button that cycles through `modes`; `apply(mode)` performs the change.
local function cycleSelector(parent: Instance, x: UDim, y: number, width: UDim, labelKey: string, labelFallback: string, modes: { string }, current: string, apply: (string) -> ())
	Ui.fitText(Ui.label(parent, Ui.t(labelKey, nil, labelFallback), {
		Position = UDim2.new(x, UDim.new(0, y)),
		Size = UDim2.new(width, UDim.new(0, 22)),
		Font = Ui.FONT_BOLD,
		TextWrapped = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}))
	local index = table.find(modes, current) or 1
	local button: TextButton? = nil
	local function refresh()
		local l = MODE_LABEL[modes[index]]
		if button then
			button.Text = Ui.t(l[1], nil, l[2])
		end
	end
	button = Ui.fitText(Ui.button(parent, "", {
		Position = UDim2.new(x, UDim.new(0, y + 24)),
		Size = UDim2.new(width, UDim.new(0, Ui.TAP)),
		BackgroundColor3 = Ui.Theme.panelAlt,
		TextColor3 = Ui.Theme.text,
	}, function()
		index = index % #modes + 1
		local ok, err = pcall(apply, modes[index])
		if not ok then
			warn("[Audio] settings selector failed: " .. tostring(err))
		end
		refresh()
		playSfx("ui_toggle")
	end))
	refresh()
end

-- Adds the Graphics and "Tap twice to build" selectors at `y`; returns the height used.
local function addGameplaySelectors(frame: Frame, y: number): number
	local lp = game:GetService("Players").LocalPlayer
	local Q = qualityModule()
	local IC = ctx and ctx.InputController
	local hasQuality = Q ~= nil and type(Q.setOverride) == "function"
	local hasConfirm = UserInputService.TouchEnabled and IC ~= nil and type(IC.setTouchConfirm) == "function"
	if not hasQuality and not hasConfirm then
		return 0
	end
	local half = UDim.new(0.5, -6)
	local full = UDim.new(1, 0)
	if hasQuality then
		local cur = lp and Q.ATTRIBUTE and lp:GetAttribute(Q.ATTRIBUTE)
		cycleSelector(frame, UDim.new(0, 0), y, if hasConfirm then half else full, "SET_GRAPHICS", "Graphics",
			{ "auto", "high", "medium", "low" }, if type(cur) == "string" then cur else "auto", function(mode)
				Q.setOverride(mode)
			end)
	end
	if hasConfirm then
		local cur = lp and IC.CONFIRM_ATTRIBUTE and lp:GetAttribute(IC.CONFIRM_ATTRIBUTE)
		cycleSelector(frame, if hasQuality then UDim.new(0.5, 6) else UDim.new(0, 0), y, if hasQuality then half else full,
			"SET_TAP_TWICE", "Tap twice to build", { "auto", "on", "off" }, if type(cur) == "string" then cur else "auto", function(mode)
				IC.setTouchConfirm(mode)
			end)
	end
	return 24 + Ui.TAP + 8
end

function Audio.toggleSettings()
	local f = settingsFrame
	if not f then
		return
	end
	f.Visible = not f.Visible
	if f.Visible and settingsLayout then
		settingsLayout() -- the HUD status rows may have changed since the last layout pass
	end
	playSfx(if f.Visible then "ui_open" else "ui_close")
end

-- ===== start ===============================================================================

local function preload()
	local list = {}
	for _, ids in sfxAvail do
		for _, id in ids do
			local s = Instance.new("Sound")
			s.SoundId = id
			table.insert(list, s)
		end
	end
	for _, tracks in musicAvail do
		for _, t in tracks do
			for _, id in { t.id, t.layerId } do
				if SoundBank.valid(id) then
					local s = Instance.new("Sound")
					s.SoundId = id
					table.insert(list, s)
				end
			end
		end
	end
	if #list > 0 then
		pcall(function()
			ContentProvider:PreloadAsync(list)
		end)
	end
	for _, s in list do
		s:Destroy()
	end
end

function Audio.start(c)
	ctx = c

	musicGroup = Instance.new("SoundGroup")
	musicGroup.Name = "ETD_Music"
	musicGroup.Parent = SoundService
	sfxGroup = Instance.new("SoundGroup")
	sfxGroup.Name = "ETD_Sfx"
	sfxGroup.Parent = SoundService
	duckValue = Instance.new("NumberValue")
	duckValue.Name = "ETD_MusicDuck"
	duckValue.Value = 1
	duckValue.Changed:Connect(applyGroupVolumes)
	applyGroupVolumes()

	-- Index which assets exist (empty ids = silent no-op everywhere).
	for key, def in SoundBank.SFX do
		local ids = validIds(def.ids)
		if #ids > 0 then
			sfxAvail[key] = ids
		end
	end
	for _, el in ELEMENTS do
		local e = string.lower(el)
		if sfxAvailable("attack_" .. e) or sfxAvailable("impact_" .. e) then
			combatEnabled = true
		end
	end
	for state, stateDef in SoundBank.MUSIC do
		local list = {}
		for _, t in stateDef.tracks do
			if SoundBank.valid(t.id) then
				table.insert(list, t)
			end
		end
		if #list > 0 then
			musicAvail[state] = list
			for _, t in list do
				local s = musicSound(t.ref, t.id, stateDef.loop ~= false)
				if stateDef.loop ~= false then
					s.DidLoop:Connect(function()
						onTrackLooped(s)
					end)
				else
					s.Ended:Connect(function()
						onCueEnded(s)
					end)
				end
			end
		end
	end
	task.spawn(preload)

	-- Settings panel (large touch targets: slider rows and mute buttons are Ui.TAP tall).
	-- Responsive pass: modal layer (Ui.Layer.settings). The rows live in three boxes (music,
	-- sound effects, gameplay selectors) that stack in one 360 px column, or - when that column
	-- is taller than the screen (landscape phones) - sit in two columns side by side. Top-right
	-- below the status bar when it fits, otherwise moved up / centred so the X stays on screen.
	local _, root = Ui.screen("ETD_Settings", Ui.Layer.settings)
	local frame = Ui.panel(root, {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -16, 0, 72),
		Size = UDim2.fromOffset(360, 262),
		Visible = false,
		Active = true, -- taps on the panel never reach the board
	})
	settingsFrame = frame
	Ui.padding(frame, 14)
	Ui.fitText(Ui.label(frame, Ui.t("SETTINGS", nil, "Settings"), {
		Size = UDim2.new(0.7, 0, 0, 28),
		Font = Ui.FONT_BOLD,
		TextSize = 20,
		TextWrapped = false,
	}))
	local closeX = Ui.button(frame, "X", {
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.fromScale(1, 0),
		Size = UDim2.fromOffset(Ui.TAP, 44),
		BackgroundColor3 = Ui.Theme.panelAlt,
		TextColor3 = Ui.Theme.text,
	}, Audio.toggleSettings)
	local ROW_H = 24 + Ui.TAP -- one slider / selector row
	local function box(): Frame
		return Ui.make("Frame", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0, ROW_H) }, frame)
	end
	local musicBox, sfxBox, selBox = box(), box(), box()
	volumeRow(musicBox, 0, "MUSIC_VOLUME", "Music", "musicVolume", "musicMuted")
	volumeRow(sfxBox, 0, "SFX_VOLUME", "Sound effects", "sfxVolume", "sfxMuted")
	-- [Track 8 for Track 10] Graphics + "Tap twice to build" selectors (session only, not saved).
	local extra = addGameplaySelectors(selBox, 0)
	selBox.Visible = extra > 0
	local function layoutSettings()
		local L = Ui.layout
		-- Finger devices: the close X is a full Ui.TAP square; the rows start below it.
		closeX.Size = UDim2.fromOffset(Ui.TAP, if L.tap then Ui.TAP else 44)
		local headH = if L.tap then Ui.TAP + 4 else 52
		local oneColH = 28 + headH + 2 * (ROW_H + 8) + (if extra > 0 then extra else 0)
		local top = 72
		local hud = ctx and ctx.Hud
		if hud and type(hud.TOP) == "number" and hud.TOP > top and ctx.State and ctx.State.inMatch() then
			top = hud.TOP -- below a two-row status bar
		end
		local right = 16 + (L.playerListW or 0)
		local twoCols = extra > 0 and oneColH > L.height - top - 8 and L.width - right >= 760
		local w, h
		if twoCols then
			-- Left column: music + sound effects; right column: gameplay selectors.
			w = 720
			h = 28 + headH + 2 * (ROW_H + 8)
			musicBox.Position = UDim2.fromOffset(0, headH)
			musicBox.Size = UDim2.new(0.5, -10, 0, ROW_H)
			sfxBox.Position = UDim2.fromOffset(0, headH + ROW_H + 8)
			sfxBox.Size = UDim2.new(0.5, -10, 0, ROW_H)
			selBox.Position = UDim2.new(0.5, 10, 0, headH)
			selBox.Size = UDim2.new(0.5, -10, 0, ROW_H)
		else
			w = 360
			h = oneColH
			musicBox.Position = UDim2.fromOffset(0, headH)
			musicBox.Size = UDim2.new(1, 0, 0, ROW_H)
			sfxBox.Position = UDim2.fromOffset(0, headH + ROW_H + 8)
			sfxBox.Size = UDim2.new(1, 0, 0, ROW_H)
			selBox.Position = UDim2.fromOffset(0, headH + 2 * (ROW_H + 8))
			selBox.Size = UDim2.new(1, 0, 0, ROW_H)
		end
		w = math.min(w, L.width - 16)
		frame.Size = UDim2.fromOffset(w, h)
		-- Modal: may cover the HUD while open, but always fully on screen.
		local y = math.max(8, math.min(top, L.height - h - 8))
		frame.Position = UDim2.new(1, -math.min(right, L.width - w - 8), 0, y)
	end
	settingsLayout = layoutSettings
	Ui.onLayout(function()
		layoutSettings()
	end)

	-- Saved settings from the profile (remote may not exist on an older server: never block start).
	task.spawn(function()
		ctx.Net.on(ctx.Net.Remotes.S2C.ProfileSettings, onProfileSettings)
	end)

	local S = ctx.State
	S.on("mode", function()
		resetMatchFlags()
		currentState = ""
		updateMusic()
	end)
	S.on("init", function()
		resetMatchFlags()
		table.clear(prevHp)
		combatSlot = nil
		currentState = ""
		updateMusic()
	end)
	S.on("event", onEvent)
	S.on("results", onResults)
	S.on("state", onState)
	S.on("snapshot", onSnapshot)

	task.spawn(function()
		while true do
			task.wait(TICK)
			local ok, err = pcall(tick)
			if not ok then
				warn("[Audio] tick failed: " .. tostring(err))
				task.wait(5)
			end
		end
	end)

	updateMusic()
end

return Audio
