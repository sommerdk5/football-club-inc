# Elementals TD — Audio Production Briefs

One brief per deliverable. A brief with "Variants: N" means N separate files
(`ETD_<ID>_v1.ogg` … `_vN.ogg`), each a genuinely different take/recording/design, not a pitch copy.
The ID equals the `ref` in `src/client/Controllers/SoundBank.luau` and the row in `docs/ASSET_REGISTER.md`.
Sonic identity, loudness table and motifs: `docs/AUDIO_PLAN.md` §1.

**Alpha note (Track 8):** for the alpha, in-house procedural files cover MUS-LOBBY-A, MUS-BATTLE-A
(+ INT), MUS-BOSS-A, SFX-UI-CLICK, SFX-PLACE-×4, SFX-ATK-×4, SFX-UPGRADE, SFX-SELL, SFX-SEND,
SFX-ATTACK-INCOMING, SFX-BOSS-WAVE and the victory/defeat stingers (one take each, loops ≤ 50 s; see
AUDIO_PLAN §10). These briefs remain the target for later commissioned or improved versions.

## Rules for every file (contractual)

* **Original work only.** No samples, melodies, motifs, chord progressions-plus-arrangement or sound
  designs taken from, or imitating, Warcraft III, its custom maps, or any other game, film or record.
  Do not use "sound-alike" references. Royalty-free libraries only if their licence explicitly allows
  use in a commercial game distributed on Roblox and re-upload as part of a game; list every library
  sound used per file in the delivery sheet (prefer self-recorded / synthesised material).
* No AI-generated audio unless the owner approves the specific tool and its terms in writing first
  (rights and Roblox rules vary — verify).
* No vocals with words. No real-world brand sounds (phone notifications, OS sounds).
* Masters: WAV 48 kHz / 24-bit. Upload files: **OGG Vorbis** (q6–q7 music, q5 SFX) or MP3 320 kbps,
  44.1 or 48 kHz. Keep each file well within Roblox's upload size and duration limits
  (**verify with current Roblox documentation**; at the time of writing uploads are limited in size,
  length and monthly count per account/group).
* Fades: SFX start at the transient (≤ 5 ms pre-roll), end with a natural tail, no clicks.
* Loops: sample-accurate seamless loop; first and last bar written to join (no reverb cut-off — print
  the tail into the start). Deliver loop length in bars and seconds.
* Loudness: per category in AUDIO_PLAN §1.4 (music −18 LUFS integrated, ≤ −1 dBTP; SFX per category).
* Mono-compatible. "Mono" below means deliver a mono file.

## Technical spec shorthand

| Code | Meaning |
|---|---|
| M-LOOP | Stereo, OGG q6–q7, 48 kHz, seamless loop, −18 LUFS integrated, ≤ −1 dBTP |
| M-STEM | Stereo, same length/tempo/key/sample start as its base track, −20 LUFS alone, sum ≤ −16 LUFS |
| M-CUE | Stereo, one-shot, −18 LUFS integrated, ≤ −1 dBTP, natural ending |
| S-CRIT | Mono (stingers may be stereo), −14…−16 LUFS short-term max, ≤ −1 dBTP |
| S-FB | Mono, −16…−18 LUFS short-term max, ≤ −1 dBTP |
| S-CMB | Mono, −20…−22 LUFS short-term max, ≤ −3 dBTP, tail ≤ 300 ms |
| S-UI | Mono, −22…−24 LUFS short-term max, ≤ −3 dBTP |

---

## A. Music (12 files: 11 required + 1 optional)

### MUS-LOBBY-A — Lobby theme (main)
* Purpose: main menu / lobby boxes; first impression of the game's identity. Players idle here 0–5 min.
* Duration: loop 1:45–2:30. Spec: M-LOOP.
* Mood: sunny, welcoming, adventurous, curious; "a bright journey is about to start". Energy 2/5.
* Instrumentation: nylon guitar or harp ostinato, flute/ocarina-style melody, pizzicato strings,
  glockenspiel accents, soft frame drum and shaker, warm horn swell at the section change.
* Structure: intro (4 bars, loop-safe) → A theme → B (introduce the four element motifs in turn,
  one bar each, light) → A′ → bridge back. Main theme = the game's signature melody, reused in victory.
* Tempo/key: ~100 BPM, D major / Lydian colour.
* Descriptors: storybook, open landscape, morning light, playful but confident.
* Variants: 1.

### MUS-LOBBY-B — Lobby theme (alternate)
* Same as LOBBY-A, alternative arrangement (e.g. mandolin + clarinet, more relaxed groove), same key
  family, different B section. Rotated so repeated lobby visits do not loop one piece. Variants: 1.

### MUS-PREP-A — Preparation phase (60 s before wave 1)
* Purpose: players build their maze; thinking time, anticipation.
* Duration: loop 0:56–1:04 (≈ 60 s; it will be cut by the wave-1 horn and crossfade). Spec: M-LOOP.
* Mood: focused, strategic, gently building ("planning on the map table"). Energy 2→3.
* Instrumentation: muted pizzicato strings pulse, marimba/clockwork patterns, light ticking percussion,
  low string pedal, sparse woodwind phrases; crescendo in the last 15 s without a final hit.
* Tempo/key: ~104 BPM, battle key family (so the crossfade to battle is consonant).
* Variants: 1.

### MUS-BATTLE-A — Normal battle (main)
* Purpose: most of the match; must stay pleasant for 30–60 minutes.
* Duration: loop 2:00–3:00. Spec: M-LOOP.
* Mood: energetic, adventurous, clever; momentum without stress. Energy 3/5.
* Instrumentation: driving frame drums/toms (mid), spiccato strings, plucked ostinato, woodwind and
  horn melodies in alternating sections, bells for colour. Melody absent ≥ 40 % of the loop
  (anti-fatigue); sections A–B–A′–C with real contrast.
* Tempo/key: 112–120 BPM, Dorian/Mixolydian (bright, not dark).
* Must leave the 1–4 kHz band relatively free during "melody-less" sections so warnings cut through.
* Variants: 1. Must be delivered together with MUS-BATTLE-A-INT.

### MUS-BATTLE-A-INT — Intensity stem for Battle A
* Purpose: faded in on top of BATTLE-A for hard waves / low lives / many monsters.
* Duration: **identical** sample length to MUS-BATTLE-A, same start sample. Spec: M-STEM.
* Content: added urgency only — faster percussion layer (16ths shaker/taiko-light), low brass or cello
  ostinato, counter-melody in high strings; no new harmony that clashes with the base.
* Test: base alone, base + stem, and stem fading in/out at any bar must all sound intentional. Variants: 1.

### MUS-BATTLE-B — Normal battle (alternate)
* As BATTLE-A, a different piece in the same world (e.g. more woodwind-led, different groove, 116 BPM).
  Rotated after breathers and boss waves. Spec: M-LOOP. Variants: 1.

### MUS-BATTLE-B-INT — Intensity stem for Battle B
* As BATTLE-A-INT, for BATTLE-B. Spec: M-STEM. Variants: 1.

### MUS-INTENSE-A — Stand-alone intense track (OPTIONAL)
* Only needed if stems cannot be delivered. Loop 1:30–2:00, 120–126 BPM, energy 4/5, same key family.
  Spec: M-LOOP. Variants: 1.

### MUS-BOSS-A — Boss wave
* Purpose: every 5th wave (Guardian/Titan bosses), up to ~90 s.
* Duration: loop 1:20–2:00, starts strong (it enters 1 s after the boss horn SFX-BOSS-WAVE). Spec: M-LOOP.
* Mood: heroic confrontation, big but still bright fantasy; exciting, not frightening. Energy 4–5.
* Instrumentation: taiko-style low drums, full horn section, driving strings, wordless choir swells,
  bells; the element motifs may appear in counterpoint.
* Tempo/key: 124–132 BPM, related minor / Dorian.
* Variants: 1.

### MUS-VICTORY — Victory cue
* Purpose: plays once when the player wins (after the victory stinger), under the results screen.
* Duration: 15–30 s one-shot with a natural ending (may end on a soft sustained chord). Spec: M-CUE.
* Mood: triumphant, joyful, proud; quotes the lobby theme melody in a fanfare setting.
  First 1 s soft (the stinger plays on top). Instrumentation: horns, strings, bells, choir.
* Variants: 1.

### MUS-DEFEAT — Defeat cue
* Purpose: plays once when the player is eliminated or loses.
* Duration: 10–20 s one-shot. Spec: M-CUE.
* Mood: gentle, a bit wistful, encouraging ("next time!"); never mocking or punishing. Ends resolving
  to major. Instrumentation: solo woodwind or harp, soft strings, soft bell at the end.
* Variants: 1.

### AMB-MEADOW — Ambience bed (breathers)
* Purpose: replaces music during anti-fatigue breathers (20–40 s) and keeps the world alive.
* Duration: loop 0:45–1:30. Spec: stereo, −26 LUFS, ≤ −3 dBTP, seamless.
* Content: light wind over grass, distant birds (non-identifiable species calls, no loud ones),
  very soft insects; no human voices, no melodic content. Self-recorded or synthesised preferred.
* Variants: 1.

---

## B. UI (11 files)

| ID | Purpose / trigger | Dur. | Sound sources & mood | Spec | Var. |
|---|---|---|---|---|---|
| SFX-UI-CLICK | Generic button press | 40–90 ms | Soft wooden/marimba tick with a tiny bright top; friendly, not "techy" | S-UI | 3 |
| SFX-UI-SELECT | Select own tower | 80–150 ms | Two-note rising pluck (harp/kalimba-style) | S-UI | 2 |
| SFX-UI-TOGGLE | Switch on/off (settings, row mode) | 60–120 ms | Soft click + small pitched "pop"; v1 = on (up), v2 = off (down) acceptable | S-UI | 2 |
| SFX-UI-OPEN | Panel open | 120–250 ms | Paper/cloth swish + light chime up | S-UI | 1 |
| SFX-UI-CLOSE | Panel close | 120–250 ms | Reverse feel of OPEN, chime down | S-UI | 1 |
| SFX-UI-ERROR | Invalid action / rejected command | 150–300 ms | Muted wooden double-knock or low soft buzz-free "bonk"; informative, never harsh | S-UI | 2 |

## C. Building and economy (30 files)

| ID | Purpose / trigger | Dur. | Sound sources & mood | Spec | Var. |
|---|---|---|---|---|---|
| SFX-PLACE-FIRE | Fire tower placed | 0.3–0.6 s | Stone base thunk + ignition "fwoomp", crackle tail, warm brass pluck of the Fire motif (first note) | S-FB | 3 |
| SFX-PLACE-WATER | Water tower placed | 0.3–0.6 s | Stone base thunk + water splash/bubble rise, ice-crystal tinkle, celesta Water motif note | S-FB | 3 |
| SFX-PLACE-EARTH | Earth tower placed | 0.3–0.6 s | Heavy stone drop, gravel settle, deep thud (with 1–3 kHz crunch for phones), low-string motif note | S-FB | 3 |
| SFX-PLACE-AIR | Air tower placed | 0.3–0.6 s | Light stone tap + quick upward wind whoosh, small electric sparkle, flute motif note | S-FB | 3 |
| SFX-UPGRADE | Generic tower upgrade (fallback) | 0.4–0.8 s | Rising magical shimmer + stone "click into place"; satisfying, power-up | S-FB | 2 |
| SFX-UPGRADE-FIRE | Fire tower upgrade | 0.5–0.9 s | Flame swell + brass rise (Fire motif, 2–3 notes) | S-FB | 2 |
| SFX-UPGRADE-WATER | Water tower upgrade | 0.5–0.9 s | Water swirl into frost crystallisation, celesta rise | S-FB | 2 |
| SFX-UPGRADE-EARTH | Earth tower upgrade | 0.5–0.9 s | Grinding stone growth, deep boom, low strings rise | S-FB | 2 |
| SFX-UPGRADE-AIR | Air tower upgrade | 0.5–0.9 s | Gust spiral + electric crackle, flute flourish | S-FB | 2 |
| SFX-SELL | Tower sold (75 % refund) | 0.3–0.6 s | Stone crumble/dismantle + a few coins falling; neutral, slightly downward | S-FB | 2 |
| SFX-SEND | Bought/sent monsters (attackSent) | 0.4–0.8 s | Coin spend + playful war-horn "toot" or drum roll flick + whoosh away (sending) | S-FB | 2 |
| SFX-INCOME | Income paid at wave start | 0.3–0.6 s | Pleasant coin cascade (3–6 coins) + small bell; rewarding, short | S-FB | 2 |
| SFX-WAVE-CLEAR | Wave-clear bonus | 0.4–0.7 s | Light chime arpeggio + 2–3 coins; softer than INCOME | S-FB | 2 |

## D. Waves, threats, results (16 files)

| ID | Purpose / trigger | Dur. | Sound sources & mood | Spec | Var. |
|---|---|---|---|---|---|
| SFX-WAVE-START | Each normal wave starts | 1.0–1.8 s | Short adventurous horn call (2–3 notes, original) + drum hit; "here they come", not alarming | S-CRIT | 2 |
| SFX-BOSS-WAVE | Boss wave starts | 2.0–3.0 s | Deep large horn + taiko hits + rising choir; big, dramatic, still heroic; leads into MUS-BOSS-A | S-CRIT (stereo) | 1 |
| SFX-COUNTDOWN | Last 3 s before wave 1 / boss | 80–150 ms | Wooden clock tick/marimba note; v2 slightly higher for the final second is welcome | S-UI level | 2 |
| SFX-ATTACK-INCOMING | An opponent sent monsters at me (5 s warning) | 0.8–1.4 s | Distant war drum double-hit + short low horn; alert but not panic; distinct from WAVE-START | S-CRIT | 1 |
| SFX-ATTACK-ARRIVED | Sent monsters enter my board | 0.4–0.8 s | Portal/whoosh-in + small drum hit | S-FB | 2 |
| SFX-LIFE-LOST | A monster reached the exit (lives lost) | 0.2–0.4 s | Soft "thump + glass ping" or crystal crack; clearly negative, short, tolerable when repeated | S-CRIT | 3 |
| SFX-LIVES-LOW | Lives dropped to ≤ 20 % (once per match) | 1.0–1.5 s | Heartbeat-like double low drum + rising tense string tremolo; urgent but not scary | S-CRIT | 1 |
| SFX-OPP-ELIMINATED | An opponent is eliminated | 0.8–1.2 s | Distant gong/bell toll + soft crumble; informative, not celebratory | S-FB | 1 |
| SFX-ELIMINATED | I am eliminated | 1.5–2.5 s | Tower crumble + descending brass phrase into soft chord; leads into MUS-DEFEAT | S-CRIT (stereo) | 1 |
| SFX-VICTORY-STING | I won | 1.5–2.5 s | Bright fanfare hit (horns + bells + cymbal swell), quotes the lobby melody's first notes | S-CRIT (stereo) | 1 |
| SFX-DEFEAT-STING | Lost (results, if not already eliminated) | 1.0–2.0 s | Gentle descending woodwind + soft bell; kind tone | S-CRIT (stereo) | 1 |

## E. Combat per element (28 files)

Played many times per minute → short, soft, mono, varied. Each variant must differ in source
material (not only pitch). Engine adds ±6–10 % random pitch.

| ID | Purpose / trigger | Dur. | Sound sources & mood | Spec | Var. |
|---|---|---|---|---|---|
| SFX-ATK-FIRE | Fire tower attacks | 120–300 ms | Fire-bolt whoosh, flame burst, small crackle; warm, mid-focused | S-CMB | 4 |
| SFX-ATK-WATER | Water tower attacks | 120–300 ms | Water jet/splash shot, icy "shhk", frost shimmer | S-CMB | 4 |
| SFX-ATK-EARTH | Earth tower attacks | 150–350 ms | Thrown rock thump, stone launch, heavy short whoomp with crunchy transient | S-CMB | 4 |
| SFX-ATK-AIR | Air tower attacks | 80–200 ms | Fast wind slice, light electric zap/arc, sharp snap | S-CMB | 4 |
| SFX-IMP-FIRE | Fire kill impact | 150–350 ms | Small explosion pop + ember crackle | S-CMB | 3 |
| SFX-IMP-WATER | Water kill impact | 150–350 ms | Ice shatter / frozen crack + splash | S-CMB | 3 |
| SFX-IMP-EARTH | Earth kill impact | 150–350 ms | Heavy stone smash, earth thud with gravel debris | S-CMB | 3 |
| SFX-IMP-AIR | Air kill impact | 100–300 ms | Electric burst/crackle pop + gust puff | S-CMB | 3 |

---

## File count summary

| Group | Files |
|---|---|
| Music (required) | 11 (incl. ambience bed) |
| Music (optional MUS-INTENSE-A) | 1 |
| UI | 11 |
| Building & economy | 30 |
| Waves, threats, results | 16 |
| Combat | 28 |
| **Total** | **97** (96 required) |

## Delivery sheet (per file, from the composer/sound designer)

`ID · variant · file name · duration · loop start/end (samples) · BPM/key (music) · integrated LUFS ·
true peak · mono/stereo · sources used (self-recorded / synthesised / library + licence) · author · date`.
