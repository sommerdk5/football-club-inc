# Elementals TD — Audio Plan

Status: **system implemented.** Uploaded: the D-AUDIO-MINI pack (wave start, life lost, wave clear).
**Alpha procedural pack (Track 8, Dec 2026):** 20 more original files synthesised by our own tools,
awaiting upload by KASStudio — see §10 and `docs/alpha/08_audio.md`. Missing ids stay silent by design.
Binding input: owner decision **O-5** (`docs/DECISION_LOG.md`), GDD §11.
Related: `docs/AUDIO_BRIEFS.md` (one brief per file), `docs/ASSET_REGISTER.md` (rights + upload log),
code: `src/client/Controllers/Audio.luau` (engine), `src/client/Controllers/SoundBank.luau` (the only place asset ids live).

---

## 1. Sonic identity

**One sentence:** a sunny, adventurous fantasy meadow where four elemental forces compete — playful
and clever like a board game, energetic when the pressure rises, never grim and never tiring.

Elementals TD has its **own** audio identity. Nothing is copied, sampled, re-created or "sound-alike"
from Warcraft III custom maps or any other game, film or record (O-5). Briefs describe moods and
techniques, never "make it sound like <work>".

### 1.1 Palette

| Family | Use | Character |
|---|---|---|
| Plucked strings (harp, nylon guitar, mandolin, kantele-style zither) | Main melodic colour in all music | Bright, light, "storybook" |
| Woodwinds (flute, piccolo, recorder, clarinet, ocarina-style whistle) | Melodies, Air motif | Airy, friendly |
| Light orchestral strings (spiccato/pizzicato, warm legato pads) | Rhythm and harmony bed | Movement without weight |
| Tuned percussion (marimba, glockenspiel, celesta, bells) | Hooks, UI, Water motif | Sparkle, clarity on phone speakers |
| Hand and frame drums, shakers, light toms; taiko only for boss | Groove, energy | Organic, not "epic trailer" |
| French horns and small brass section | Fanfares, wave horn, boss, victory, Fire/Earth motifs | Heroic, warm |
| Wordless choir ("ooh/aah"), sparingly | Boss, victory, defeat | Scale and warmth |
| Synth | Only subtle pads/sub reinforcement | Never the lead colour |

No lyrics (localisation, readability). No distorted guitars, no dubstep/EDM drops, no horror textures.

### 1.2 Element motifs (shared by music stingers and SFX)

Each element has a 3–4 note motif and a signature timbre, used in place/upgrade SFX and as optional
ornaments in the music. Motifs are composed originally by the commissioned composer.

| Element | Timbre | Sound sources for SFX | Motif shape |
|---|---|---|---|
| Fire | Warm brass stab, plucked low strings | Flame whoosh, ignition, crackle, small explosion, heat shimmer | Rising, bold (e.g. 1–5–8) |
| Water | Celesta / glass harmonics / harp | Water splash, drip, ice crack, frost crystallisation, cool shimmer | Flowing, descending arpeggio |
| Earth | Low strings, timpani/low tom, wood block | Stone impact, rock grind, earth thud, gravel, deep "power" boom | Heavy repeated low notes |
| Air | Flute flutter, whistle, light bells | Wind gust, fast whoosh, electric zap/arc, sharp light snap | Quick, upward, syncopated |

### 1.3 Tempo and key guidance (suggested, the composer may deviate with reason)

| State | Tempo | Tonality | Energy (1–5) |
|---|---|---|---|
| Lobby | 96–104 BPM | Major / Lydian colour (e.g. D major) | 2 |
| Prep | 100–108 BPM | Same key family as battle, building | 2→3 |
| Battle (A/B) | 112–120 BPM | Modal (Dorian / Mixolydian), bright minor at most | 3 |
| Battle intensity stem | identical tempo, key, length as its battle track | — | +1 on top |
| Boss | 124–132 BPM | Related minor/Dorian, heroic not dark | 4–5 |
| Victory | free / 100 BPM | Major, fanfare | 4 |
| Defeat | slow | Gentle minor resolving to major ("try again") | 1–2 |

All in-match tracks share one key family so crossfades never clash.

### 1.4 Loudness targets (measured on the final upload files)

| Category | Integrated loudness | True peak | Notes |
|---|---|---|---|
| Music loops | **−18 LUFS** (±1) | ≤ −1.0 dBTP | Mastered gently (no brick-wall pumping); dynamic range ≥ 6 LU |
| Battle intensity stems | **−20 LUFS** measured alone | ≤ −1.0 dBTP | Sum of base + stem must stay ≤ −16 LUFS |
| Ambience bed | −26 LUFS | ≤ −3 dBTP | |
| Critical SFX (wave horn, boss horn, incoming attack, lives low, elimination, victory/defeat stingers) | −14 to −16 LUFS short-term (max) | ≤ −1.0 dBTP | Must cut through music on a phone |
| Feedback SFX (place, upgrade, sell, send, income) | −16 to −18 LUFS short-term | ≤ −1.0 dBTP | |
| Combat SFX (attack/impact) | −20 to −22 LUFS short-term | ≤ −3.0 dBTP | Repeated hundreds of times: keep soft and short |
| UI clicks | −22 to −24 LUFS short-term | ≤ −3.0 dBTP | |

Default bus levels in game: Music 0.5, SFX 0.8 (player adjustable 0–100 % in 5 % steps, each mutable).
Per-file trims live in `SoundBank.luau` (`volume`) and are set in the in-Studio mix pass (§7).
Roblox does not guarantee loudness normalisation of uploads — **verify with current Roblox
documentation**; we normalise ourselves to the targets above.

### 1.5 Ducking rules (implemented)

| Trigger | Music level | Hold | Release |
|---|---|---|---|
| Wave start horn | 70 % (−3 dB) | 1.2 s | 0.8 s |
| Incoming attack warning | 60 % (−4.4 dB) | 1.5 s | 0.8 s |
| Lives-low warning | 60 % | 2 s | 0.8 s |
| Boss horn | 40 % (−8 dB) | 2.5 s | 0.8 s |
| Victory / defeat stinger | 30 % | 1.5 s | 0.8 s |
| Own elimination | 20 % | 2 s | 0.8 s |

Attack 0.15 s. Overlapping ducks keep the deepest level; only the last one releases. Ducking is a
bus multiplier (`ETD_MusicDuck`), so it never fights the player's volume setting.

---

## 2. Adaptive music system (implemented in `Audio.luau`)

### 2.1 States and triggers

Priority order (first matching wins), evaluated on every relevant State event and every 0.25 s:

| # | State | Trigger | Track |
|---|---|---|---|
| 1 | `lobby` | `State.mode ~= "match"` | MUS-LOBBY-A/B |
| 2 | `victory` / `defeat` cue | own elimination (`playerEliminated` for me) or `results` / `Audio.play("victory"/"defeat")`; once per match | MUS-VICTORY / MUS-DEFEAT (one-shot, max 40 s) |
| 3 | `silence` | 2 s after a result cue ends | — |
| 4 | `post` | results shown, or won and cue finished | Lobby track at 60 % |
| 5 | `spectate` | eliminated, match continues | Battle track at 50 %, no stem |
| 6 | `prep` | in match, `State.wave == 0` (60 s preparation) | MUS-PREP-A (fallback: lobby at 70 %) |
| 7 | `boss` | `waveStarted{isBoss=true}`; ends on `waveCleared` of that wave or after 90 s | MUS-BOSS-A (fallback: intense) |
| 8 | `intense` | lives ≤ 20 % of start (10/50) **or** ≥ 120 monsters alive on my board **or** an arriving send of ≥ 20 monsters (20 s pressure) | Battle track + its synced intensity stem (fallback: MUS-INTENSE-A, then plain battle) |
| 9 | `breather` | anti-fatigue gap (2.4) | AMB-MEADOW or silence |
| 10 | `battle` | otherwise | MUS-BATTLE-A/B |

Intensity hysteresis: enters immediately; leaves only after the condition has been false for 12 s
**and** intense has lasted ≥ 20 s (no flapping when lives hover at the threshold).

### 2.2 Layering vs. switching

* **Layering** for battle → intense: each battle track has a separate **intensity stem** of exactly the
  same length, tempo and key (extra percussion, low brass ostinato, counter-melody). Both start
  together; the stem fades in over 4 s and out over 6 s. On every loop of the base track the stem's
  `TimePosition` is re-synced to the base. This keeps tension changes seamless and musical.
* **Switching** (crossfade) for everything else: lobby ↔ prep ↔ battle ↔ boss ↔ cues.

### 2.3 Crossfade times (in `SoundBank.MUSIC`)

| Entering | Fade in | Leaving fade out |
|---|---|---|
| lobby | 3.0 s | 2.5 s |
| prep | 2.5 s | 1.5 s (wave 1 horn covers it) |
| battle | 1.5 s | 3.0 s |
| intense stem | 4.0 s in | 6.0 s out |
| boss | 1.0 s (right after the boss horn) | 3.0 s |
| victory / defeat | 0.4 s | 2.0 s |
| ambience | 5.0 s | 4.0 s |

The outgoing track uses min(its fade-out, incoming fade-in + 1 s), so sharp transitions (boss) stay sharp.

### 2.4 Anti-fatigue rules (matches can last 30–60 minutes)

1. **Variants:** two lobby and two battle tracks; the battle variant rotates after each breather and
   after each cleared boss wave. Variants never repeat back to back.
2. **Breathers:** after 2 full loops of a battle track (≈ 4–6 min), the music fades to the ambience bed
   (or silence if none) for 20–40 s (random), then returns with the other variant. At least 120 s
   between breathers. Boss or intensity cancels a breather immediately.
3. **Long-match trim:** music bus −1.4 dB after 15 min (×0.85), −2.5 dB after 30 min (×0.75).
4. **Composition rules (briefs):** battle loops 2:00–3:00 long, built in 8/16-bar sections with
   internal variation (A–B–A′–C), melody absent ≥ 40 % of the loop, no ear-worm hook repeated more than
   4× per loop, no hard downbeat on the loop point.
5. **Countdown ticks** only before the first wave and before boss waves (last 3 s), never every minute.

---

## 3. SFX catalogue and triggers

| Key (SoundBank) | Trigger (code) | Priority |
|---|---|---|
| `ui_click`, `ui_select`, `ui_toggle`, `ui_open`, `ui_close`, `error` | UI controllers via `Audio.play`; settings panel | 2 |
| `place_fire/water/earth/air` | successful place / placeRow (InputController) | 2 |
| `upgrade` / `upgrade_<element>` | successful upgrade (TowerMenu); element variant of the selected tower if present | 2 |
| `sell` | successful sale | 2 |
| `attack_sent` | `attackSent` (Hud) — buying/sending monsters | 2 |
| `income` | wave n ≥ 2 start (income for wave n−1 is paid then, D-SETTLE), +0.6 s | 2 |
| `wave_clear` | `waveCleared` with bonus > 0 | 2 |
| `wave_start` / `boss_wave` | `waveStarted` (idempotent per wave) | 3 |
| `countdown_tick` | last 3 s before wave 1 and before boss waves | 2 |
| `attack_incoming` | `incomingAttack` (Hud) | 3 |
| `attack_arrived` | `attackArrived` | 2 |
| `leak` | `monsterLeaked` (Hud) — lives lost | 3 |
| `lives_low` | first time lives ≤ 20 % in a match | 3 |
| `opponent_eliminated` / `eliminated` | `playerEliminated` (other / me) | 2 / 3 |
| `victory` / `defeat` | result stinger (plus music cue) | 3 |
| `attack_<element>` | derived: a monster on the viewed board lost HP between snapshots → nearest tower element within 4 cells | 1 |
| `impact_<element>` | derived: a low-HP monster vanished away from the exit (kill) → nearest tower element | 1 |

Combat sounds are derived client-side from the 10 Hz snapshot because the server sends no per-shot
events (bandwidth). If a future renderer shows projectiles, it should call `Audio.towerAttack(element, gain)`
instead and the derivation can be removed. The derivation is skipped completely when no combat asset
exists or SFX are muted (zero CPU cost in the silent build).

## 4. Voice limits and rate limiting (implemented)

| Limit | Value |
|---|---|
| All SFX voices at once | 16 |
| Combat (priority 1) voices at once, all elements together | 8 |
| Per key | `voices` in SoundBank (1–3); when full the oldest voice of that key restarts |
| Per key spacing | `minGap` (e.g. attack 0.07–0.14 s, leak 0.12 s, wave horn 1 s) |
| Per key rolling 1 s cap | `perSecond` (e.g. attack_fire 8/s, leak 4/s) |
| Per snapshot | ≤ 8 damaged monsters examined, ≤ 1 attack sound per element, ≤ 2 kill impacts, random 0–90 ms jitter |
| Priority | when 16 voices play, priority 1 is dropped; priority 2/3 steals the oldest lower-priority voice |

Gain of an attack sound grows slightly with the number of hits in the snapshot (0.7–1.0), so a
heavy fight sounds denser without getting louder per voice. Result: 300 monsters on screen produce
at most ~8 soft combat voices, and critical sounds (wave, boss, leak, incoming) are never blocked.

Variation: every play picks a random variant (never the same one twice in a row) and a random
`PlaybackSpeed` inside the key's `pitch` range (combat ±6–10 %, UI ±4 %, critical stingers fixed).

## 5. Settings and persistence (implemented)

* Two SoundGroups under SoundService: `ETD_Music`, `ETD_Sfx`.
* Settings panel (⚙ in lobby and HUD): per bus a slider (5 % steps, 56 px tall touch area) and an
  On/Off toggle (64×56 px). The label always shows the state as text ("Music · 50 %" / "Music · muted").
  Dragging a slider of a muted bus unmutes it. Releasing the SFX slider plays a preview click.
* Load: `S2C.ProfileSettings { musicVolume, sfxVolume, musicMuted, sfxMuted, tutorialSeen }`.
  Fields the user already changed this session keep the local value.
* Save: `C2S.SaveSettings` with the full shape, sent 1 s after the last change (debounced). A change made
  before the profile arrived is held and sent after it arrives, so `tutorialSeen` is never clobbered.
  Other systems (tutorial) should change `tutorialSeen` through `Audio.updateSettings({ tutorialSeen = true })`.

## 6. Silent build behaviour

All ids in `SoundBank.luau` are empty. An id counts as present only if it matches
`^rbxassetid://%d+$`. With no ids: no Sound instances are created, every `play` is a silent no-op
without warnings, the music state machine runs but resolves every state to "nothing", and the
combat derivation is disabled. Sliders and mute toggles still work and are still saved. Filling in
any subset of ids works (e.g. only UI sounds, or only the lobby theme); missing states fall back as in §2.1.

## 7. Mixing for mobile speakers

* Phones reproduce little below ~200 Hz: every important sound needs energy at 1–4 kHz. Earth "weight"
  comes from a transient click/crunch layer plus 120–250 Hz body, not from sub-bass alone.
* SFX for combat/UI are **mono**; stingers and music stereo, but mono-compatible (check the mono fold-down,
  no phase-cancelling wideners).
* Music keeps 1–4 kHz relatively clear (melody in the mid register, sparse during critical moments) so
  horns and warnings cut through.
* Mix pass in Studio on (a) a phone speaker, (b) laptop speakers, (c) headphones; adjust per-file
  `volume` trims in SoundBank only. Target: critical SFX clearly audible with music at 100 % and SFX at 50 %.
* Keep files short; avoid long reverb tails on frequent sounds (≤ 300 ms tail for combat).

## 8. Accessibility

* **No essential information by sound only.** Every audio cue has a visual counterpart already in the
  HUD: wave banner and boss pill, "incoming attack" pill, lives chip turns red, leak/lives counter,
  elimination and results screens, toasts for sends/income/bonus, countdown timer.
* Music and SFX independently adjustable and fully mutable; mute state shown as text, not only an icon.
* No sudden loud sounds: critical stingers are capped by the loudness table; no strobe-like rapid
  repetitive beeps (countdown max 3 ticks).
* Colour-blind and deaf/hard-of-hearing players lose nothing: element identity is colour + shape + symbol.

## 9. What a human must produce (cannot be done in this environment)

This environment cannot compose, record, synthesise or upload audio. Needed from people:

| Role | Deliverable | Files |
|---|---|---|
| Composer (commissioned, written work-for-hire or full assignment to the AS Studio owner) | 2 lobby, 1 prep, 2 battle + 2 synced intensity stems, 1 boss, victory cue, defeat cue, (optional) 1 stand-alone intense track | 11 required + 1 optional |
| Sound designer (same contract terms) | UI, economy, wave/threat, element place/upgrade/attack/impact, stingers, ambience bed | 85 SFX files + 1 ambience = 86 |
| **Total** | | **≈ 97 files** (see `AUDIO_BRIEFS.md` for every file) |

Rough effort: music ≈ 25–35 finished minutes incl. stems; SFX ≈ 3–5 designer days. Deliver
WAV 48 kHz/24-bit masters **plus** upload-ready OGG files, a cue sheet with loudness measurements,
and a signed rights document per delivery.

### 9.1 Upload and registration steps

1. Receive files + signed contract (work-for-hire / assignment, worldwide, perpetual, all media,
   includes the right to upload to Roblox and modify). File the contract with the owner.
2. Check every file against its brief: duration, loop points (seamless loop test in a DAW), loudness
   (LUFS/true peak meter), mono/stereo, naming `ETD_<BRIEF-ID>_v<variant>.ogg`.
3. Add/complete the row in `docs/ASSET_REGISTER.md` (author, licence evidence location, date) → status `Rights cleared`.
4. Upload **as the AS Studio group** (Creator Dashboard / Asset Manager with the group selected as
   creator) so the group that owns the experience owns the audio. Upload limits, length limits,
   formats and privacy/sharing rules change: **verify with current Roblox documentation** at upload time.
5. Wait for moderation approval; record the Roblox asset id, uploader account and date in the register → status `Uploaded`.
6. Paste `rbxassetid://<id>` into the matching slot in `SoundBank.luau` (`ref` = brief ID).
7. In-Studio mix pass (§7), adjust `volume` trims, test every state (lobby → prep → battle → boss →
   intense → victory/defeat) and the mute/slider persistence; set register status `In game`.
8. Before public release: owner signs off the register (RELEASE_CHECKLIST item 10).

### 9.2 Phasing

* **Internal Studio test:** silent (allowed by O-5).
* **Public alpha (minimum):** lobby A, prep, battle A + stem, boss, victory, defeat, all critical SFX,
  place ×4, upgrade, sell, send, income, UI click/error, attack/impact per element (1–2 variants each).
* **Later:** remaining variants, battle B, lobby B, ambience, per-element upgrades.

---

## 10. Alpha procedural audio pack (Track 8)

The alpha ships with an in-house, fully procedural pack instead of commissioned recordings
(extends D-AUDIO-MINI; the commissioned briefs in `AUDIO_BRIEFS.md` remain the post-alpha target).
Generators: `tools/audio/etd_synth.py` (instruments, reverb, mastering), `gen_music.py`,
`gen_sfx_pack.py`, QA: `check_audio.py`. Only numpy + ffmpeg. Deterministic output.

**Identity.** A signature theme in D (D–A–D–E–F#, then the Lydian G#: "bright, curious") on a
flute-like additive voice over harp-like plucks, soft string pads, frame drums and shaker; synth
only as warm additive tone (no bleepy leads). The four element motifs of §1.2 appear one bar each in
the lobby B section, as marimba calls in battle section C and in counterpoint in the boss loop, and
as tiny tonal tails in the placement SFX (Fire horn D, Water celesta A, Earth low-string D, Air flute
F#–A grace).

| File | State | Design |
|---|---|---|
| etd_mus_lobby | lobby (+ prep at 70 %, post at 60 %) | 100 BPM, 16 bars (38.4 s). A: theme on flute; B: the four element motifs, then a gentle flute answer back to the top. Energy 2. |
| etd_mus_battle | battle / spectate | 116 BPM, 24 bars (49.7 s), D Mixolydian. A groove only (pluck ostinato, bass, frame drums), B horn melody (flute doubles), C melody-less marimba element calls → melody absent ~67 % of the loop. No crash on the loop point. |
| etd_mus_battle_int | intense (stem over battle) | Same length/grid: 16th shaker, light low drums, spiccato low-string ostinato, high string counter-line; no new harmony. −20 LUFS. |
| etd_mus_boss | boss | 128 BPM, 24 bars (45 s), D minor/Dorian: taiko, spiccato strings, horn stabs; B the theme turned heroic-minor on horns; C choir swells + element motifs. |
| etd_sting_victory / etd_sting_defeat | SFX stingers | Victory: horn pickup quoting the theme into a D major chord, taiko, glock sparkle with the G#. Defeat: soft descending flute F–E–D–A over Bb → D major ("next time"). |

Seamless loops: notes, drum hits and reverb tails are mixed modulo the loop length (circular mix
and circular convolution), so the tail of the last bar is already in the first bar. Loops are
≤ 50 s (shorter than §2.4's 2–3 min), so `loopsBeforeBreak` is 5 (≈ 4 min before a breather).

**Alpha loudness** (measured on the OGG with ffmpeg ebur128; "M" = max momentary, 0.5 s padding).
Matched to the uploaded mini pack, which sits louder than §1.4 (wave start −9 M):

| Category | Target | True peak | Files |
|---|---|---|---|
| Music | −18 LUFS integrated (stem −20) | ≤ −1 dBTP (actual −3…−6) | 4 loops |
| Critical | −12 M | ≤ −1 dBTP | boss wave, attack incoming, victory, defeat |
| Feedback | −14 M | ≤ −1 dBTP | place ×4, upgrade, sell, send |
| Combat | −17 M | ≤ −3 dBTP | attack ×4 |
| UI | −18 M (lands at −24.7: a 70 ms tick is not limited harder) | ≤ −3 dBTP | ui click |

The peak limiter may shave at most 3 dB (6 dB for the Earth impacts); sounds that would need more
stay a little under target instead of being squashed, and the SoundBank trims compensate (Earth
+2 dB). Low end is trimmed and presence lifted so phone speakers carry the sounds.

**Engine notes.** The victory/defeat stingers are SFX (they follow the SFX slider/mute); when no
MUS-VICTORY/MUS-DEFEAT cue exists, `Audio.luau` keeps music silent for 3.5 s so the stinger plays
alone. With one take per element the attack sounds have wider spacing (`minGap` 0.12–0.18 s,
≤ 4–6 per second per element) than the four-variant plan.
