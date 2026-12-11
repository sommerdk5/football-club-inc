# Elementals TD — Asset Register

Every audio asset (and, from now on, every non-procedural visual asset: meshes, textures, decals,
images, fonts, icons, logos) must have a row here **before** its Roblox asset id appears in code.
Owner decision O-5: all rights cleared and documented before public release (RELEASE_CHECKLIST item 10).
Owner decision O-6: the Roblox group **AS Studio** owns the experience and should own all uploads.

Code rule: asset ids live only in `src/client/Controllers/SoundBank.luau` (audio) or a future
equivalent registry for visuals, each with a `ref` that equals the ID column below.

## 1. Columns

| Column | Content |
|---|---|
| ID | Brief ID (`AUDIO_BRIEFS.md`) + `/vN` for variants; visuals: `VIS-<area>-<name>` |
| File | Delivered upload file name (`ETD_<ID>_v<N>.ogg`) |
| Author | Natural person(s) who created it (+ company if any) |
| Licence / rights evidence | Type (work-for-hire, assignment, own work by team member under employment/assignment, Roblox-provided licence) **and** where the signed document / licence text / receipt is stored (path or archive ref, not the document itself) |
| Third-party material | None / list of library sounds with licence references |
| Roblox asset id | `rbxassetid://…` once moderated |
| Uploaded by | Must be the **AS Studio group** as creator; note the member account that performed the upload |
| Date | Delivery date / upload date |
| Status | `Planned` → `Commissioned` → `Delivered` → `Rights cleared` → `Uploaded` → `In game` (or `Rejected` / `Removed`) |

Status rules: an id may be pasted into SoundBank only at `Uploaded` or later; nothing may ship
publicly below `In game` with all evidence columns filled. Owner signs off the register before release.

## 2. Template row

| ID | File | Author | Licence / rights evidence | Third-party material | Roblox asset id | Uploaded by | Date | Status |
|---|---|---|---|---|---|---|---|---|
| SFX-EXAMPLE/v1 | ETD_SFX-EXAMPLE_v1.ogg | Jane Doe (freelance) | Work-for-hire + assignment, signed 2027-01-10, stored: owner archive `contracts/audio/2027-01-doe.pdf` | None (self-recorded) | rbxassetid://000000 | AS Studio (uploaded by member account X) | 2027-01-12 | Uploaded |

## 3. Roblox audio rules relevant to us (high level)

These change over time — **verify every point with current Roblox documentation** (Creator Hub,
audio asset / asset privacy pages, Terms of Use, Creator Store licence) at the time of upload.

* Audio must be uploaded by an account or group that owns the rights, and the uploader accepts
  Roblox's terms that they own or are licensed for the content. Uploading a file you do not own the
  rights to violates Roblox's terms and copyright law and can lead to removal and account/group action.
* Since Roblox's audio privacy changes, audio uploaded by a user or group is generally usable only in
  experiences owned by that same user/group unless explicitly shared/permitted (verify current
  sharing/permission rules). Therefore **upload as the AS Studio group**, which owns the experience;
  audio uploaded from a personal account may not play in the group's experience.
* Uploads go through moderation; rejected or later-moderated audio stops playing. Keep masters to re-upload.
* Uploads are limited by file format (OGG/MP3 at the time of writing, possibly more — verify), file size,
  duration and a monthly upload quota per account/group (higher for ID-verified accounts — verify).
* Audio that is in Roblox's own library/Creator Store under a Roblox-provided licence (e.g. audio Roblox
  states it has licensed for use in experiences) may be usable **only within Roblox and under those
  terms** — verify the exact licence text, whether it covers commercial experiences and marketing
  material (trailers, store videos) outside Roblox, and record it in the register.
* Asset ids found in other games, toolbox models or online lists are **not** a licence. Never use them.

## 4. Legitimate sourcing options

| Option | Requirements | Notes |
|---|---|---|
| **Commissioned composer / sound designer** (preferred) | Written contract: work-for-hire and/or full assignment of copyright (and neighbouring rights for recordings) to the owner, worldwide, perpetual, all media incl. Roblox upload, trailers and modification; waiver of moral rights where legally possible; warranty of originality and that no third-party material is included except listed, properly licensed library material; delivery of masters + stems | Keep invoice + signed contract; register author per file |
| **Self-made by team members** | Written assignment or employment terms covering the work; recordings of own instruments/foley; synthesised sounds | Still needs a register row and evidence |
| **Royalty-free sound libraries** (as raw material inside original designs) | Licence must allow use in commercial games distributed on Roblox, including uploading the processed sound to Roblox; keep licence copy/receipt | List each library sound in "Third-party material" |
| **Roblox's own licensed audio library** | Use only under its current terms (verify); typically restricted to use inside Roblox | Record the exact terms and the date checked |
| **Public domain recordings/compositions** | Only with documented PD status of both composition and recording in all relevant countries | Avoid unless necessary; high verification effort |

## 5. What NOT to do

* Do not copy, sample, re-record, transcribe or "sound-alike" music or sounds from Warcraft III, its
  custom maps, or any other game, film, show or record (O-5).
* Do not use audio ripped from games, YouTube, streaming services or "free download" sites without a verifiable licence.
* Do not use asset ids from the toolbox, other experiences or public id lists.
* Do not upload from a personal account "for now" and plan to move it later.
* Do not use "no copyright" / "copyright free" claims on videos as evidence; only a licence text from the rights holder counts.
* Do not use AI audio generators without owner approval of the tool and its terms (verify Roblox rules and the tool's licence).
* Do not ship any asset whose row is incomplete.

## 6. Audio register

Planned files (97; `MUS-INTENSE-A` optional). Columns as in §1.

| ID | File | Author | Licence / rights evidence | Third-party material | Roblox asset id | Uploaded by | Date | Status |
|---|---|---|---|---|---|---|---|---|
| MUS-LOBBY-A | ETD_MUS-LOBBY-A_v1.ogg | — | — | — | — | — | — | Planned |
| MUS-LOBBY-B | ETD_MUS-LOBBY-B_v1.ogg | — | — | — | — | — | — | Planned |
| MUS-PREP-A | ETD_MUS-PREP-A_v1.ogg | — | — | — | — | — | — | Planned |
| MUS-BATTLE-A | ETD_MUS-BATTLE-A_v1.ogg | — | — | — | — | — | — | Planned |
| MUS-BATTLE-A-INT | ETD_MUS-BATTLE-A-INT_v1.ogg | — | — | — | — | — | — | Planned |
| MUS-BATTLE-B | ETD_MUS-BATTLE-B_v1.ogg | — | — | — | — | — | — | Planned |
| MUS-BATTLE-B-INT | ETD_MUS-BATTLE-B-INT_v1.ogg | — | — | — | — | — | — | Planned |
| MUS-INTENSE-A | ETD_MUS-INTENSE-A_v1.ogg | — | — | — | — | — | — | Planned (optional) |
| MUS-BOSS-A | ETD_MUS-BOSS-A_v1.ogg | — | — | — | — | — | — | Planned |
| MUS-VICTORY | ETD_MUS-VICTORY_v1.ogg | — | — | — | — | — | — | Planned |
| MUS-DEFEAT | ETD_MUS-DEFEAT_v1.ogg | — | — | — | — | — | — | Planned |
| AMB-MEADOW | ETD_AMB-MEADOW_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-CLICK/v1 | ETD_SFX-UI-CLICK_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-CLICK/v2 | ETD_SFX-UI-CLICK_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-CLICK/v3 | ETD_SFX-UI-CLICK_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-SELECT/v1 | ETD_SFX-UI-SELECT_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-SELECT/v2 | ETD_SFX-UI-SELECT_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-TOGGLE/v1 | ETD_SFX-UI-TOGGLE_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-TOGGLE/v2 | ETD_SFX-UI-TOGGLE_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-OPEN | ETD_SFX-UI-OPEN_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-CLOSE | ETD_SFX-UI-CLOSE_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-ERROR/v1 | ETD_SFX-UI-ERROR_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UI-ERROR/v2 | ETD_SFX-UI-ERROR_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-FIRE/v1 | ETD_SFX-PLACE-FIRE_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-FIRE/v2 | ETD_SFX-PLACE-FIRE_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-FIRE/v3 | ETD_SFX-PLACE-FIRE_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-WATER/v1 | ETD_SFX-PLACE-WATER_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-WATER/v2 | ETD_SFX-PLACE-WATER_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-WATER/v3 | ETD_SFX-PLACE-WATER_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-EARTH/v1 | ETD_SFX-PLACE-EARTH_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-EARTH/v2 | ETD_SFX-PLACE-EARTH_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-EARTH/v3 | ETD_SFX-PLACE-EARTH_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-AIR/v1 | ETD_SFX-PLACE-AIR_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-AIR/v2 | ETD_SFX-PLACE-AIR_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-PLACE-AIR/v3 | ETD_SFX-PLACE-AIR_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-UPGRADE/v1 | ETD_SFX-UPGRADE_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UPGRADE/v2 | ETD_SFX-UPGRADE_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-UPGRADE-FIRE/v1 | ETD_SFX-UPGRADE-FIRE_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UPGRADE-FIRE/v2 | ETD_SFX-UPGRADE-FIRE_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-UPGRADE-WATER/v1 | ETD_SFX-UPGRADE-WATER_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UPGRADE-WATER/v2 | ETD_SFX-UPGRADE-WATER_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-UPGRADE-EARTH/v1 | ETD_SFX-UPGRADE-EARTH_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UPGRADE-EARTH/v2 | ETD_SFX-UPGRADE-EARTH_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-UPGRADE-AIR/v1 | ETD_SFX-UPGRADE-AIR_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-UPGRADE-AIR/v2 | ETD_SFX-UPGRADE-AIR_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-SELL/v1 | ETD_SFX-SELL_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-SELL/v2 | ETD_SFX-SELL_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-SEND/v1 | ETD_SFX-SEND_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-SEND/v2 | ETD_SFX-SEND_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-INCOME/v1 | ETD_SFX-INCOME_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-INCOME/v2 | ETD_SFX-INCOME_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-WAVE-CLEAR/v1 | ETD_SFX-WAVE-CLEAR_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-WAVE-CLEAR/v2 | ETD_SFX-WAVE-CLEAR_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-WAVE-START/v1 | ETD_SFX-WAVE-START_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-WAVE-START/v2 | ETD_SFX-WAVE-START_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-BOSS-WAVE | ETD_SFX-BOSS-WAVE_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-COUNTDOWN/v1 | ETD_SFX-COUNTDOWN_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-COUNTDOWN/v2 | ETD_SFX-COUNTDOWN_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-ATTACK-INCOMING | ETD_SFX-ATTACK-INCOMING_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-ATTACK-ARRIVED/v1 | ETD_SFX-ATTACK-ARRIVED_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-ATTACK-ARRIVED/v2 | ETD_SFX-ATTACK-ARRIVED_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-LIFE-LOST/v1 | ETD_SFX-LIFE-LOST_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-LIFE-LOST/v2 | ETD_SFX-LIFE-LOST_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-LIFE-LOST/v3 | ETD_SFX-LIFE-LOST_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-LIVES-LOW | ETD_SFX-LIVES-LOW_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-OPP-ELIMINATED | ETD_SFX-OPP-ELIMINATED_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-ELIMINATED | ETD_SFX-ELIMINATED_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-VICTORY-STING | ETD_SFX-VICTORY-STING_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-DEFEAT-STING | ETD_SFX-DEFEAT-STING_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-FIRE/v1 | ETD_SFX-ATK-FIRE_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-FIRE/v2 | ETD_SFX-ATK-FIRE_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-FIRE/v3 | ETD_SFX-ATK-FIRE_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-FIRE/v4 | ETD_SFX-ATK-FIRE_v4.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-WATER/v1 | ETD_SFX-ATK-WATER_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-WATER/v2 | ETD_SFX-ATK-WATER_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-WATER/v3 | ETD_SFX-ATK-WATER_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-WATER/v4 | ETD_SFX-ATK-WATER_v4.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-EARTH/v1 | ETD_SFX-ATK-EARTH_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-EARTH/v2 | ETD_SFX-ATK-EARTH_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-EARTH/v3 | ETD_SFX-ATK-EARTH_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-EARTH/v4 | ETD_SFX-ATK-EARTH_v4.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-AIR/v1 | ETD_SFX-ATK-AIR_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-AIR/v2 | ETD_SFX-ATK-AIR_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-AIR/v3 | ETD_SFX-ATK-AIR_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-ATK-AIR/v4 | ETD_SFX-ATK-AIR_v4.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-FIRE/v1 | ETD_SFX-IMP-FIRE_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-FIRE/v2 | ETD_SFX-IMP-FIRE_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-FIRE/v3 | ETD_SFX-IMP-FIRE_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-WATER/v1 | ETD_SFX-IMP-WATER_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-WATER/v2 | ETD_SFX-IMP-WATER_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-WATER/v3 | ETD_SFX-IMP-WATER_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-EARTH/v1 | ETD_SFX-IMP-EARTH_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-EARTH/v2 | ETD_SFX-IMP-EARTH_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-EARTH/v3 | ETD_SFX-IMP-EARTH_v3.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-AIR/v1 | ETD_SFX-IMP-AIR_v1.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-AIR/v2 | ETD_SFX-IMP-AIR_v2.ogg | — | — | — | — | — | — | Planned |
| SFX-IMP-AIR/v3 | ETD_SFX-IMP-AIR_v3.ogg | — | — | — | — | — | — | Planned |

## 7. Visual asset register

Current state: all visuals are procedural Roblox parts / built-in materials and fonts — no imported
meshes, textures, decals or images. Element symbols use emoji glyphs rendered by the platform font
(verify before release that platform emoji rendering needs no further clearance). Add a row here for
every future imported visual asset, logo, icon set or font.

| ID | File | Author | Licence / rights evidence | Third-party material | Roblox asset id | Uploaded by | Date | Status |
|---|---|---|---|---|---|---|---|---|
| VIS-LOGO-MAIN | — | — | — | — | — | — | — | Planned (Q-CURRENCY: final logo pending) |


## Alpha mini sound pack (D-AUDIO-MINI, 10 Dec)

| Ref | SoundBank key | File | Source | Rights | Asset id | Status |
|---|---|---|---|---|---|---|
| SFX-WAVE-START | wave_start | assets/audio/etd_wave_start.ogg | Synthesised by tools/audio/gen_sfx.py (oscillators + noise, no samples) | Original, owned by KASStudio | 116896620079631 | Cleared – uploaded by KASStudio 10 Dec |
| SFX-LIFE-LOST | leak | assets/audio/etd_life_lost.ogg | Synthesised by tools/audio/gen_sfx.py | Original, owned by KASStudio | 102536017667700 | Cleared – uploaded by KASStudio 10 Dec |
| SFX-WAVE-CLEAR | wave_clear | assets/audio/etd_wave_clear.ogg | Synthesised by tools/audio/gen_sfx.py | Original, owned by KASStudio | 89562159715838 | Cleared – uploaded by KASStudio 10 Dec |

## Alpha procedural audio pack (Track 8, alpha update 11–24 Dec)

All 20 files are synthesised from scratch by our own scripts (`tools/audio/etd_synth.py` +
`gen_music.py` / `gen_sfx_pack.py`): sine partials, additive harmonics and seeded white noise,
synthetic reverb. No samples, no recordings, no third-party material, no AI audio, no imitation of
Warcraft III or any other game. Deterministic: re-running the scripts reproduces the files
bit-for-bit. Rights: original work for Elementals TD, owned by KASStudio (D-OWNER-FINAL).
Upload as KASStudio, then paste the id into SoundBank (checklist: `docs/alpha/08_audio.md`).

| Ref | SoundBank slot | File | Source | Rights | Asset id | Status |
|---|---|---|---|---|---|---|
| MUS-LOBBY-A | MUSIC.lobby track 1 `id` | assets/audio/etd_mus_lobby.ogg | gen_music.py `lobby` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| MUS-BATTLE-A | MUSIC.battle track 1 `id` | assets/audio/etd_mus_battle.ogg | gen_music.py `battle` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| MUS-BATTLE-A-INT | MUSIC.battle track 1 `layerId` | assets/audio/etd_mus_battle_int.ogg | gen_music.py `battle_stem` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| MUS-BOSS-A | MUSIC.boss track 1 `id` | assets/audio/etd_mus_boss.ogg | gen_music.py `boss` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-UI-CLICK | SFX.ui_click (+ ui_select, ui_toggle) | assets/audio/etd_sfx_ui_click.ogg | gen_sfx_pack.py `ui_click` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-PLACE-FIRE | SFX.place_fire | assets/audio/etd_sfx_place_fire.ogg | gen_sfx_pack.py `place_fire` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-PLACE-WATER | SFX.place_water | assets/audio/etd_sfx_place_water.ogg | gen_sfx_pack.py `place_water` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-PLACE-EARTH | SFX.place_earth | assets/audio/etd_sfx_place_earth.ogg | gen_sfx_pack.py `place_earth` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-PLACE-AIR | SFX.place_air | assets/audio/etd_sfx_place_air.ogg | gen_sfx_pack.py `place_air` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-ATK-FIRE | SFX.attack_fire | assets/audio/etd_sfx_attack_fire.ogg | gen_sfx_pack.py `attack_fire` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-ATK-WATER | SFX.attack_water | assets/audio/etd_sfx_attack_water.ogg | gen_sfx_pack.py `attack_water` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-ATK-EARTH | SFX.attack_earth | assets/audio/etd_sfx_attack_earth.ogg | gen_sfx_pack.py `attack_earth` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-ATK-AIR | SFX.attack_air | assets/audio/etd_sfx_attack_air.ogg | gen_sfx_pack.py `attack_air` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-UPGRADE | SFX.upgrade | assets/audio/etd_sfx_upgrade.ogg | gen_sfx_pack.py `upgrade` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-SELL | SFX.sell | assets/audio/etd_sfx_sell.ogg | gen_sfx_pack.py `sell` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-SEND | SFX.attack_sent | assets/audio/etd_sfx_send.ogg | gen_sfx_pack.py `attack_sent` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-ATTACK-INCOMING | SFX.attack_incoming | assets/audio/etd_sfx_attack_incoming.ogg | gen_sfx_pack.py `attack_incoming` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-BOSS-WAVE | SFX.boss_wave | assets/audio/etd_sfx_boss_wave.ogg | gen_sfx_pack.py `boss_wave` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-VICTORY-STING | SFX.victory | assets/audio/etd_sting_victory.ogg | gen_sfx_pack.py `victory` | Original, owned by KASStudio | | Awaiting upload by KASStudio |
| SFX-DEFEAT-STING | SFX.defeat | assets/audio/etd_sting_defeat.ogg | gen_sfx_pack.py `defeat` | Original, owned by KASStudio | | Awaiting upload by KASStudio |

## Branding (alpha, 11 Dec)
| File | What | Source / rights | Status |
|---|---|---|---|
| assets/branding/etd_icon_kids_sun.png | **Chosen game icon** (owner 11 Dec). 512x512 playful icon (four element towers, googly-eyed block monsters) | Generated by tools/branding/gen_icon_kids.py (original, procedural); font Inter (SIL OFL) | Approved – owner uploads as KASStudio |
| assets/branding/etd_icon_kids_candy/grape.png | Alternative backgrounds | same | Not used |
| assets/branding/etd_icon_blocky_day/dusk/night.png | 512x512 blocky 3D-style icon proposals (tower blasting a monster) | Generated by tools/branding/gen_icon_blocky.py (original, procedural); font Inter (SIL OFL) | Proposal |
| assets/branding/etd_icon_a.png / _b / _c | 512x512 experience icon proposals (purple / teal / red background) | Generated by tools/branding/gen_icon.py (original, procedural); font Inter (SIL Open Font License, embedding in images allowed) | Proposal – owner picks one and uploads as KASStudio |
