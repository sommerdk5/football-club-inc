# Track 8 — Audio & music (alpha update)

## What changed (files)

| File | Change |
|---|---|
| `tools/audio/etd_synth.py` | **New.** Our own synthesis toolkit (numpy + ffmpeg only): additive instruments (pluck, marimba, celesta/glock/coin bells, flute-like, horn-like, string pad, bass, wordless choir), drums (kick, frame drum, slap, snare, shaker, hat, tom, taiko), filtered and swept noise, gravel grains, synthetic reverb, phone EQ, peak limiter, EBU R128 measurement via ffmpeg, OGG encoding and a `master()` step that normalises on the encoded file. |
| `tools/audio/gen_music.py` | **New.** Lobby, battle, battle intensity stem and boss loops. |
| `tools/audio/gen_sfx_pack.py` | **New.** 16 SFX and stingers. |
| `tools/audio/check_audio.py` | **New.** QA table for `assets/audio/*.ogg`: length, size, loudness, true peak, band balance and loop seam. |
| `tools/audio/gen_sfx.py` | Unchanged. It generated the three uploaded sounds. |
| `assets/audio/` | **20 new OGG files** (list below). The three uploaded files are byte-identical to before (md5 checked). |
| `src/client/Controllers/SoundBank.luau` | Comments map each new file to its slot. Mix changes: music trims (lobby 0.6, battle 0.5 + stem 0.5, boss 0.5) and `loopsBeforeBreak` 2 → 5. ui_select and ui_toggle now have their own pitch ranges, because they share the click file. Attack spacing is wider (one take per element). Earth trims are +2 dB. The victory/defeat duck is held for 3 s. **No ids were added.** The three existing ids are untouched. |
| `src/client/Controllers/Audio.luau` | (1) If a victory/defeat stinger exists but no music cue, the music rests for 3.5 s so the stinger is heard alone. (2) **For Track 10:** the settings panel has two new selectors (see below). |
| `src/shared/Locale/en.luau` | New `-- [Track 8]` block: `SET_GRAPHICS`, `SET_TAP_TWICE`, `SET_AUTO/HIGH/MEDIUM/LOW/ON/OFF`. ASCII only. |
| `docs/AUDIO_PLAN.md` | Status line updated. New §10: the alpha pack's design, loudness targets and engine notes. |
| `docs/AUDIO_BRIEFS.md` | Alpha note: which briefs the procedural pack covers for now. |
| `docs/ASSET_REGISTER.md` | New section with 20 rows, all "Awaiting upload by KASStudio" and with empty ids. |

## New features

### Original audio identity, made 100 % in code

- No samples, recordings, third-party material or AI audio.
- No imitation of Warcraft III or any other game.

**Signature theme:** D–A–D–E–F#, then a Lydian G#. It sounds bright and curious.

**Element motifs (from AUDIO_PLAN §1.2):**
- Fire: a rising 1-5-8.
- Water: a descending arpeggio.
- Earth: repeated low notes.
- Air: quick upward syncopation.

The motifs appear in all three loops, and their first notes are in the placement SFX. Generation is deterministic: re-running the scripts reproduces the files bit-for-bit.

### Music (stereo, seamless, −18 LUFS)

Seams are seamless by construction: the mix and the reverb are circular. Measured seam step ≈ 1× its neighbours.

**Lobby** — 38 s
- 100 BPM, D major.
- Harp-like plucks, flute theme, string pad, shaker and frame drums.
- A section: the theme. B section: the element motifs, then a soft answer.
- Also used for prep and post-match.

**Battle** — 50 s
- 116 BPM, D Mixolydian.
- Three sections: A is the groove, B is the horn melody, C is melody-less marimba element calls.
- The melody is absent for about two thirds of the loop.
- There is no crash on the loop point.

**Battle intensity stem** — 50 s
- Sample-identical length to the battle loop.
- Adds 16th shaker, low drums, a spiccato low-string ostinato and a high string line.
- Mastered at −20 LUFS.

**Boss** — 45 s
- 128 BPM, D minor/Dorian.
- Taiko, spiccato strings and horn stabs.
- The theme returns as a heroic minor horn melody.
- Choir swells and the element motifs in counterpoint.

### SFX (mono)

**Placement** (each has a stone base thunk):

| Sound | Design |
|---|---|
| Fire | Ignition whoosh, embers, horn D |
| Water | Splash, bubbles, ice tinkle, celesta A |
| Earth | Heavy saturated thud, 1–3 kHz gravel crunch so it carries on phones, low-string D |
| Air | Upward wind whoosh and whistle, sparks, flute grace |

**Attacks** (short and soft):

| Sound | Design |
|---|---|
| Fire | Bolt whoosh and pop |
| Water | Icy "shhk", bloop and frost tink |
| Earth | Rock whoomp and crunch |
| Air | FM zap and snap |

**Game SFX:**

| Sound | Design |
|---|---|
| Upgrade | Rising celesta shimmer, then a stone click and a D–A horn fifth |
| Sell | Crumble, then three falling coins |
| Send | Coin, war-drum double flick, whoosh away |
| Attack incoming | Distant double drum, low horn falling D→C. Clearly different from the rising wave-start horn. |
| Boss wave | Sub boom, three building taiko hits, deep D-minor horn chord, choir. Leads straight into the boss loop. |
| Victory stinger | Theme pickup into a D-major horn chord with glock sparkle |
| Defeat stinger | Kind descending flute over Bb resolving to D major |
| UI click | Soft wooden tick |

### How the new sounds are triggered

No new trigger code was needed. Audio.luau and the other controllers already trigger every key:
- `place_*`: InputController, on a confirmed place or row.
- `upgrade` and `sell`: TowerMenu.
- `attack_sent` and `attack_incoming`: Hud.
- `boss_wave`: through `onWaveStarted` (once per wave).
- `attack_*`: derived from snapshots, with priority 1 (dropped first). Two voices per element and at most 8 combat voices in total.
- `victory` and `defeat`: through `setOutcome` (once per match).
- `ui_click`: all UI.

Music and SFX stay on separate SoundGroups, each with its own volume and mute. The stingers are SFX, so they follow the SFX slider and mute. Music ducks under the critical stingers as before.

### Settings selectors (requested by the lead, for Track 10)

The settings panel now has two new selectors:
- **Graphics:** Auto / High / Medium / Low. Calls `Quality.setOverride(mode)`.
- **Tap twice to build:** Auto / On / Off. Calls `InputController.setTouchConfirm(mode)`. Shown only on touch devices (`UserInputService.TouchEnabled`).

How they work:
- Both are session-only and never saved.
- The initial label reads the current player attribute (`Quality.ATTRIBUTE` / `InputController.CONFIRM_ATTRIBUTE`).
- Each tap cycles to the next mode.

Guards:
- `Quality` is not in the boot `ctx`, so the code uses `ctx.Quality` if present, otherwise a pcall-guarded `require(script.Parent.Quality)`.
- `ctx.InputController` is checked for `setTouchConfirm`.
- A missing module hides its selector, and each call is pcall-wrapped.

The panel grows by 88 px only when at least one selector is shown.

## What was verified and how

- `python3 tools/lint/luau_blocks.py`: 71 files, 0 problems.
- `python3 tools/audio/check_audio.py` (ffmpeg ebur128 on the final OGG files; M = max momentary with 0.5 s padding):

| File | s | KB | Loudness | True peak |
|---|---|---|---|---|
| etd_mus_lobby | 38.4 | 490 | I −18.0 | −6.2 |
| etd_mus_battle | 49.7 | 671 | I −18.0 | −4.6 |
| etd_mus_battle_int | 49.7 | 689 | I −20.0 | −6.3 |
| etd_mus_boss | 45.0 | 554 | I −18.0 | −3.1 |
| etd_sfx_boss_wave | 3.2 | 22 | M −12.1 | −1.2 |
| etd_sfx_attack_incoming | 1.6 | 11 | M −12.2 | −1.4 |
| etd_sting_victory | 3.3 | 35 | M −12.9 | −1.7 |
| etd_sting_defeat | 3.5 | 26 | M −12.0 | −1.9 |
| etd_sfx_place_fire / water / earth / air | 0.6–0.7 | 8–11 | M −14.2 / −14.1 / −16.2 / −14.1 | −1.2…−1.6 |
| etd_sfx_upgrade / sell / send | 0.6–0.9 | 8–11 | M −14.1 / −14.0 / −15.2 | −1.7 / −4.0 / −1.8 |
| etd_sfx_attack_fire / water / earth / air | 0.16–0.28 | 5–6 | M −17.2 / −18.8 / −20.6 / −18.8 | −3.0…−3.4 |
| etd_sfx_ui_click | 0.07 | 4 | M −24.7 | −3.6 |

For reference, the uploaded pack measures:
- wave_start: M −9.2, peak −1.4
- leak: M −13.6, peak −1.8
- wave_clear: M −13.4, peak −1.6

Summary of the checks:
- Every true peak is ≤ −1 dBTP. Combat and UI are ≤ −3 dBTP.
- The 20 new files total about 2.5 MB: the four music loops are about 2.35 MB and the 16 SFX about 0.2 MB.
- Determinism was checked by regenerating everything and comparing md5 sums.
- Spectrograms of the loops were checked visually.

**Not verifiable here:** listening. All sounds are described by their design. The final judgement of taste and mix needs ears in Studio.

## What needs Studio or devices

- Upload the 20 files and paste the ids (checklist below).
- Do a mix pass in Studio (AUDIO_PLAN §7):
  - music vs SFX balance at the default sliders (music 0.5, SFX 0.8)
  - the attack density in a busy late wave
  - Earth on a phone speaker
- Check that the Roblox looped `Sound` plays the loops without a gap. The files are sample-exact; Roblox decoding is outside our control.
- Check that the battle stem stays phase-locked when it fades in (engine behaviour, unchanged).
- Test the new Graphics and "Tap twice to build" selectors on PC and on a phone. Check the panel height on a small landscape phone; the panel is 350 px tall on touch devices.

## Risks

- **Fatigue in long matches:**
  - The loops are short (≤ 50 s) instead of 2–3 min. This is mitigated by the A/B/C structure, a melody-less majority, breathers after about 4 min, and the long-match trim. Battle B, lobby B and ambience are still empty.
  - There is one take per attack sound, with ±10 % pitch variation and wider spacing. It may still feel repetitive. Variants are cheap to add with the same generators (change seeds).
- **Short sounds and momentary loudness:** momentary loudness under-reads very short sounds. The click and the Earth attack sit a few dB under their category target on purpose, so they are not squashed. Their trims may need a small nudge.
- **Music level:** at the default music slider (0.5), the music plays about 10 dB under the SFX. This is intentional as a background level; confirm it by ear.

## Proposals needing owner decisions

1. Approve the procedural alpha pack as the public-alpha audio. It extends D-AUDIO-MINI and is still post-alpha for commissioned music.
2. Optional later: lobby B, battle B, an ambience bed, victory/defeat music cues, and 2–4 variants per attack. These can be made the same way.

## Requests to other tracks

- **Track 10:** the selectors call your `Quality.setOverride` and `InputController.setTouchConfirm` as documented in your code comments. Please keep those names stable.
- **Lead:**
  - Audio now indexes `ctx.Quality` if you ever add Quality to the boot order. No change is needed.
  - Shared files touched: `en.luau` (one `[Track 8]` block, done with Edit only). `init.client.luau` was not touched.

---

## Upload checklist for KASStudio (filenames → SoundBank)

**Upload steps (for each file in `assets/audio/`):**
1. Upload it as **KASStudio** (Creator Dashboard → Audio).
2. Wait for moderation.
3. Make sure the experience is allowed to use the asset.
4. Edit `src/client/Controllers/SoundBank.luau` and paste `rbxassetid://<id>` into the slot below.
5. In `docs/ASSET_REGISTER.md`, fill in the asset id and set the status to "Cleared – uploaded by KASStudio <date>".

Empty slots stay silent, so the files can be uploaded in any order.

**SFX entries:** add `ids = { "rbxassetid://<id>" }` to the entry's options table. Copy the existing `wave_start` line as the pattern.

**Music entries:** replace `id = ""` (or `layerId = ""`) on the named track.

| # | File | SoundBank key / slot | Where to paste |
|---|---|---|---|
| 1 | etd_mus_lobby.ogg | `MUSIC.lobby` → `MUS-LOBBY-A` | `id = "rbxassetid://…"` |
| 2 | etd_mus_battle.ogg | `MUSIC.battle` → `MUS-BATTLE-A` | `id = "rbxassetid://…"` |
| 3 | etd_mus_battle_int.ogg | `MUSIC.battle` → `MUS-BATTLE-A` | `layerId = "rbxassetid://…"` (same line as #2) |
| 4 | etd_mus_boss.ogg | `MUSIC.boss` → `MUS-BOSS-A` | `id = "rbxassetid://…"` |
| 5 | etd_sfx_ui_click.ogg | `SFX.ui_click`, **and** `SFX.ui_select`, **and** `SFX.ui_toggle` | `ids = { "rbxassetid://…" }` in all three (one upload, three entries) |
| 6 | etd_sfx_place_fire.ogg | `SFX.place_fire` | `ids = { … }` |
| 7 | etd_sfx_place_water.ogg | `SFX.place_water` | `ids = { … }` |
| 8 | etd_sfx_place_earth.ogg | `SFX.place_earth` | `ids = { … }` |
| 9 | etd_sfx_place_air.ogg | `SFX.place_air` | `ids = { … }` |
| 10 | etd_sfx_attack_fire.ogg | `SFX.attack_fire` | `ids = { … }` |
| 11 | etd_sfx_attack_water.ogg | `SFX.attack_water` | `ids = { … }` |
| 12 | etd_sfx_attack_earth.ogg | `SFX.attack_earth` | `ids = { … }` |
| 13 | etd_sfx_attack_air.ogg | `SFX.attack_air` | `ids = { … }` |
| 14 | etd_sfx_upgrade.ogg | `SFX.upgrade` | `ids = { … }` |
| 15 | etd_sfx_sell.ogg | `SFX.sell` | `ids = { … }` |
| 16 | etd_sfx_send.ogg | `SFX.attack_sent` | `ids = { … }` |
| 17 | etd_sfx_attack_incoming.ogg | `SFX.attack_incoming` | `ids = { … }` |
| 18 | etd_sfx_boss_wave.ogg | `SFX.boss_wave` | `ids = { … }` |
| 19 | etd_sting_victory.ogg | `SFX.victory` | `ids = { … }` |
| 20 | etd_sting_defeat.ogg | `SFX.defeat` | `ids = { … }` |

**Do not touch** `wave_start`, `leak` and `wave_clear`. They are already uploaded and correct.

**Example after upload:**

```lua
place_fire = sfx("SFX-PLACE-FIRE", 3, { ids = { "rbxassetid://123456789" }, volume = 0.65, voices = 3, minGap = 0.06 }),
{ ref = "MUS-BATTLE-A", id = "rbxassetid://111", volume = 0.5, layerRef = "MUS-BATTLE-A-INT", layerId = "rbxassetid://222", layerVolume = 0.5 },
```

**Quick Studio test after pasting:**
1. Lobby music plays.
2. Start a solo match:
   - The lobby music continues during prep at a lower level.
   - Wave 1 starts the battle music.
   - Placing each element gives its own sound.
   - Upgrade, sell and send each sound.
   - Tower attacks are audible but soft.
3. A boss wave gives the boss horn, then the boss music.
4. Win or lose gives a stinger followed by a short silence.
5. Move the Music and SFX sliders and mute buttons: each controls only its own sounds.
