-- SoundBank: the ONLY place audio asset ids live (owner decision O-5, docs/AUDIO_PLAN.md).
--
-- Every entry carries a `ref` that matches a production brief in docs/AUDIO_BRIEFS.md and a row
-- in docs/ASSET_REGISTER.md. An id may only be filled in once that register row shows status
-- "Cleared" (original work, rights owned by the owner account KASStudio, uploaded by that account;
-- decision D-OWNER-FINAL). Never paste third-party or "found" asset ids here.
--
-- Empty strings are intentional: Audio.luau treats any id that is not exactly
-- "rbxassetid://<digits>" as missing and silently skips it, so the internal Studio test runs
-- completely silent without errors or warnings.
--
-- Volumes are per-file trims (0..1) on top of the Music / SFX SoundGroups. Set them during the
-- in-Studio mix pass (docs/AUDIO_PLAN.md §7), not by ear on headphones only.
local SoundBank = {}

SoundBank.ID_PATTERN = "^rbxassetid://%d+$"

function SoundBank.valid(id: any): boolean
	return type(id) == "string" and string.match(id, SoundBank.ID_PATTERN) ~= nil
end

-- ===== Music ================================================================================
-- One entry per music state. `tracks` are alternative variants (rotated for anti-fatigue).
-- A battle track may carry a synced intensity stem (`layerId`): the "intense" state fades that
-- stem in on top of the running battle track instead of switching tracks.
-- fadeIn / fadeOut: crossfade seconds when ENTERING this state / when this state's track LEAVES.
SoundBank.MUSIC = {
	lobby = {
		loop = true,
		fadeIn = 3,
		fadeOut = 2.5,
		tracks = {
			{ ref = "MUS-LOBBY-A", id = "", volume = 0.6 }, -- etd_mus_lobby.ogg (Track 8 alpha pack)
			{ ref = "MUS-LOBBY-B", id = "", volume = 0.5 },
		},
	},
	prep = {
		loop = true,
		fadeIn = 2.5,
		fadeOut = 1.5,
		tracks = {
			{ ref = "MUS-PREP-A", id = "", volume = 0.45 },
		},
	},
	battle = {
		loop = true,
		fadeIn = 1.5,
		fadeOut = 3,
		-- anti-fatigue: after this many full loops a breather may start. [Track 8] 5 x the 50 s
		-- alpha loop = ~4 min, the same spacing the plan gives 2 x a 2-3 min commissioned loop.
		loopsBeforeBreak = 5,
		tracks = {
			-- etd_mus_battle.ogg (id) + etd_mus_battle_int.ogg (layerId), Track 8 alpha pack
			{ ref = "MUS-BATTLE-A", id = "", volume = 0.5, layerRef = "MUS-BATTLE-A-INT", layerId = "", layerVolume = 0.5 },
			{ ref = "MUS-BATTLE-B", id = "", volume = 0.42, layerRef = "MUS-BATTLE-B-INT", layerId = "", layerVolume = 0.42 },
		},
	},
	-- Optional stand-alone intense track; only used when the running battle track has no stem.
	intense = {
		loop = true,
		fadeIn = 3,
		fadeOut = 5,
		tracks = {
			{ ref = "MUS-INTENSE-A", id = "", volume = 0.45 },
		},
	},
	boss = {
		loop = true,
		fadeIn = 1,
		fadeOut = 3,
		tracks = {
			{ ref = "MUS-BOSS-A", id = "", volume = 0.5 }, -- etd_mus_boss.ogg (Track 8 alpha pack)
		},
	},
	victory = {
		loop = false,
		fadeIn = 0.4,
		fadeOut = 2,
		maxSeconds = 40,
		tracks = {
			{ ref = "MUS-VICTORY", id = "", volume = 0.55 },
		},
	},
	defeat = {
		loop = false,
		fadeIn = 0.4,
		fadeOut = 2,
		maxSeconds = 40,
		tracks = {
			{ ref = "MUS-DEFEAT", id = "", volume = 0.5 },
		},
	},
	-- Low ambience bed for anti-fatigue breathers (Music group, so "mute music" silences it).
	ambience = {
		loop = true,
		fadeIn = 5,
		fadeOut = 4,
		tracks = {
			{ ref = "AMB-MEADOW", id = "", volume = 0.3 },
		},
	},
}

-- ===== SFX ==================================================================================
-- ids        variant slots (one file each); a random valid one is picked, never twice in a row
-- volume     per-file trim
-- pitch      random PlaybackSpeed range (also shifts pitch) for variation
-- voices     max simultaneous instances of this key
-- minGap     min seconds between two starts of this key (rate limit)
-- perSecond  optional cap on starts within any rolling second
-- priority   1 = ambient/combat (dropped first), 2 = feedback, 3 = critical game information
-- duck       optional music duck (linear gain, e.g. 0.5 = -6 dB) while this plays
-- duckHold   seconds the duck is held before releasing
local function sfx(ref: string, variants: number, props: { [string]: any }): { [string]: any }
	local ids = table.create(variants, "")
	local def = { ref = ref, ids = ids, volume = 0.7, pitch = { 0.96, 1.04 }, voices = 2, minGap = 0.05, priority = 2 }
	for k, v in props do
		def[k] = v
	end
	return def
end

SoundBank.SFX = {
	-- UI
	-- [Track 8] One alpha file (etd_sfx_ui_click.ogg) serves click, select and toggle: paste its id
	-- into slot 1 of all three; select/toggle are told apart by pitch.
	ui_click = sfx("SFX-UI-CLICK", 3, { volume = 0.6, minGap = 0.04 }),
	ui_select = sfx("SFX-UI-SELECT", 2, { volume = 0.55, pitch = { 1.18, 1.24 } }),
	ui_toggle = sfx("SFX-UI-TOGGLE", 2, { volume = 0.55, pitch = { 0.86, 0.9 } }),
	ui_open = sfx("SFX-UI-OPEN", 1, { volume = 0.45 }),
	ui_close = sfx("SFX-UI-CLOSE", 1, { volume = 0.45 }),
	error = sfx("SFX-UI-ERROR", 2, { volume = 0.55, minGap = 0.25 }),

	-- Building / economy
	-- [Track 8] place_<el>: etd_sfx_place_<el>.ogg in slot 1 (one take each; engine pitch varies it).
	place_fire = sfx("SFX-PLACE-FIRE", 3, { volume = 0.65, voices = 3, minGap = 0.06 }),
	place_water = sfx("SFX-PLACE-WATER", 3, { volume = 0.65, voices = 3, minGap = 0.06 }),
	place_earth = sfx("SFX-PLACE-EARTH", 3, { volume = 0.8, voices = 3, minGap = 0.06 }), -- +2 dB: file is peak-limited (heavy transient)
	place_air = sfx("SFX-PLACE-AIR", 3, { volume = 0.65, voices = 3, minGap = 0.06 }),
	upgrade = sfx("SFX-UPGRADE", 2, { volume = 0.65 }), -- etd_sfx_upgrade.ogg
	upgrade_fire = sfx("SFX-UPGRADE-FIRE", 2, { volume = 0.65 }),
	upgrade_water = sfx("SFX-UPGRADE-WATER", 2, { volume = 0.65 }),
	upgrade_earth = sfx("SFX-UPGRADE-EARTH", 2, { volume = 0.65 }),
	upgrade_air = sfx("SFX-UPGRADE-AIR", 2, { volume = 0.65 }),
	sell = sfx("SFX-SELL", 2, { volume = 0.6 }), -- etd_sfx_sell.ogg
	attack_sent = sfx("SFX-SEND", 2, { volume = 0.65, minGap = 0.15 }), -- etd_sfx_send.ogg
	income = sfx("SFX-INCOME", 2, { volume = 0.55, minGap = 0.5 }),
	wave_clear = sfx("SFX-WAVE-CLEAR", 1, { volume = 0.5, minGap = 0.5, ids = { "rbxassetid://89562159715838" } }),

	-- Waves / threats (critical information; always duplicated visually by the HUD)
	wave_start = sfx("SFX-WAVE-START", 1, { ids = { "rbxassetid://116896620079631" }, volume = 0.7, voices = 1, minGap = 1, priority = 3, duck = 0.7, duckHold = 1.2 }),
	-- etd_sfx_boss_wave.ogg
	boss_wave = sfx("SFX-BOSS-WAVE", 1, { volume = 0.8, voices = 1, minGap = 1, priority = 3, pitch = { 1, 1 }, duck = 0.4, duckHold = 2.5 }),
	countdown_tick = sfx("SFX-COUNTDOWN", 2, { volume = 0.45, voices = 1, minGap = 0.5, priority = 2, pitch = { 1, 1 } }),
	-- etd_sfx_attack_incoming.ogg
	attack_incoming = sfx("SFX-ATTACK-INCOMING", 1, { volume = 0.7, voices = 1, minGap = 2, priority = 3, pitch = { 1, 1 }, duck = 0.6, duckHold = 1.5 }),
	attack_arrived = sfx("SFX-ATTACK-ARRIVED", 2, { volume = 0.6, voices = 1, minGap = 1.5, priority = 2 }),
	leak = sfx("SFX-LIFE-LOST", 1, { ids = { "rbxassetid://102536017667700" }, volume = 0.6, voices = 2, minGap = 0.12, perSecond = 4, priority = 3 }),
	lives_low = sfx("SFX-LIVES-LOW", 1, { volume = 0.7, voices = 1, minGap = 20, priority = 3, pitch = { 1, 1 }, duck = 0.6, duckHold = 2 }),
	opponent_eliminated = sfx("SFX-OPP-ELIMINATED", 1, { volume = 0.55, voices = 1, minGap = 1, priority = 2 }),
	eliminated = sfx("SFX-ELIMINATED", 1, { volume = 0.8, voices = 1, minGap = 5, priority = 3, pitch = { 1, 1 }, duck = 0.2, duckHold = 2 }),
	-- [Track 8] etd_sting_victory.ogg / etd_sting_defeat.ogg (~3.3 s): duck held for the whole stinger.
	victory = sfx("SFX-VICTORY-STING", 1, { volume = 0.8, voices = 1, minGap = 5, priority = 3, pitch = { 1, 1 }, duck = 0.3, duckHold = 3 }),
	defeat = sfx("SFX-DEFEAT-STING", 1, { volume = 0.75, voices = 1, minGap = 5, priority = 3, pitch = { 1, 1 }, duck = 0.3, duckHold = 3 }),

	-- Combat (derived client-side from snapshots; heavily limited, see AUDIO_PLAN §6)
	-- [Track 8] attack_<el>: etd_sfx_attack_<el>.ogg in slot 1. With a single take per element the
	-- spacing is wider than the plan's 4-variant values (anti-fatigue); revisit when variants exist.
	attack_fire = sfx("SFX-ATK-FIRE", 4, { volume = 0.4, voices = 2, minGap = 0.14, perSecond = 5, priority = 1, pitch = { 0.9, 1.1 } }),
	attack_water = sfx("SFX-ATK-WATER", 4, { volume = 0.4, voices = 2, minGap = 0.14, perSecond = 5, priority = 1, pitch = { 0.9, 1.1 } }),
	attack_earth = sfx("SFX-ATK-EARTH", 4, { volume = 0.55, voices = 2, minGap = 0.18, perSecond = 4, priority = 1, pitch = { 0.88, 1.06 } }),
	attack_air = sfx("SFX-ATK-AIR", 4, { volume = 0.36, voices = 2, minGap = 0.12, perSecond = 6, priority = 1, pitch = { 0.92, 1.12 } }),
	impact_fire = sfx("SFX-IMP-FIRE", 3, { volume = 0.4, voices = 2, minGap = 0.12, perSecond = 5, priority = 1, pitch = { 0.9, 1.08 } }),
	impact_water = sfx("SFX-IMP-WATER", 3, { volume = 0.4, voices = 2, minGap = 0.12, perSecond = 5, priority = 1, pitch = { 0.9, 1.08 } }),
	impact_earth = sfx("SFX-IMP-EARTH", 3, { volume = 0.45, voices = 2, minGap = 0.15, perSecond = 4, priority = 1, pitch = { 0.88, 1.04 } }),
	impact_air = sfx("SFX-IMP-AIR", 3, { volume = 0.38, voices = 2, minGap = 0.1, perSecond = 6, priority = 1, pitch = { 0.94, 1.1 } }),
}

-- Global SFX limits (AUDIO_PLAN §6).
SoundBank.LIMITS = {
	maxVoices = 16, -- all SFX at once
	maxCombatVoices = 8, -- priority-1 voices at once (all elements together)
}

-- Every ref in this bank (used by docs cross-checks / an asset audit script).
function SoundBank.refs(): { string }
	local out = {}
	for _, state in SoundBank.MUSIC do
		for _, t in state.tracks do
			table.insert(out, t.ref)
			if t.layerRef then
				table.insert(out, t.layerRef)
			end
		end
	end
	for _, def in SoundBank.SFX do
		table.insert(out, def.ref)
	end
	table.sort(out)
	return out
end

return SoundBank
