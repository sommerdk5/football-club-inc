# Changelog

## 0.1.0-dev – 9 Dec 2026 (code-built models, D-MODELS)
* **Towers** (`TowerModels`): new per-element, per-level geometry from primitives – Fire brazier + stepped spire + Neon core, embers, flame tongues; Water basin + translucent dome, ice spire, shards/spires, flowing ring; Earth stone blocks + crystals, boulders, battlement slab; Air floating hexagonal ring, light pylons, electric sparks, gyroscope halo. Every level grows (height +5 %, width +2 %, tint) and pieces are added on a shared schedule: 5 Parts at L1 → 16 at L10 (Air 9 → 16). Low quality: reduced variant ≤ 6 Parts. Pieces are pooled inside each model and reused on level change; quality changes re-queue the full-detail boards.
* **Tower heads and muzzles**: each full model has a muzzle (`TowerModels.muzzle(element, level)`) and a small head piece; `TowerModels.aim(cellKey, target)` turns it towards the target and returns the nozzle tip. `AttackCues` now aims the head and starts bolts at the tip (one CFrame write per cue). Low quality now shows a tiny muzzle flash per shot (scan 5 Hz, ≤ 5 per scan) instead of no cues.
* **Monsters** (`Looks.RIGS`, new `MonsterModels`): all 20 types are multi-part rigs with their own silhouette (2–5 Parts; bosses Guardian 7, Titan 8, clearly larger with gold trim; low quality 1–3 / 3–4). Root anchored, other pieces welded, so movement stays one `BulkMoveTo` entry per monster; pooled per type and quality; status tints/transparency apply to all body pieces; health bars, particles, pick and shield bubble attach to the root / silhouette centre. Air elemental and Storm beast bob in high quality (single CFrame).
* Docs: VISUAL_IDENTITY model catalogue with part budgets; PERFORMANCE part estimates. Nothing of this has been seen in Studio yet (see "Unverified" in VISUAL_IDENTITY.md: weld + BulkMoveTo, wedge orientation, head aim, proportions at the default camera).

## 0.1.0-dev – 9 Dec 2026 (playtest 1 client UX)
* **Boss HP banner** (`BossBar`): top-centre banner while a Guardian/Titan is alive on the viewed board – icon, name, wave, large HP bar, exact `HP / max` + percent (percent only when the max is not derivable); tap opens the info card; "+N more" for several bosses.
* **Monster info card** (`MonsterCard`): tap/click a monster (outside build mode; own tower cell wins; 32 px touch / 16 px mouse minimum hit radius, screen-space pick) – name, element, weak-to/resists with multipliers, live HP, speed, armour, status (slowed/burning/shielded/juggled), specials via Locale. Closes on ✕, Esc, tap elsewhere, build mode, tower selection, or when the monster dies/leaks. Picked monster gets a blue ground disc and an always-on bar.
* **Snapshot hpCode**: the reserved, always-zero last byte of the 12-byte monster record now carries which difficulty curve scaled the monster (wave n / sent at wave n); `Logic/MonsterStats.luau` derives the exact max HP and the server only sends codes it has verified against the real `maxHp` (else 0 = unknown). Record size, chunking (64/chunk, 776 bytes) unchanged.
* **Health bars**: bosses and the picked monster always get a bar (any zoom, also at full HP, pixel minimum size, always on top) and are served first from the pooled bar budget; normal monsters keep the zoom rule.
* **Status visuals**: slowed (stronger icy tint + frost sparkles), burning (orange tint + flame particles), shielded (translucent + ForceField bubble), juggled (subtle violet tint). Pooled, capped at 40, high quality only; low quality keeps tints.
* **Attack feedback**: "Sent N x Monster · arrives in 5s" toast with a **Watch** button that inspects the target board.
* **Layout**: HUD top bar and left dock, lobby header and match list keep clear of the default chat window on wide screens (`Ui.layout.chatRight/chatBottom` from `TextChatService.ChatWindowConfiguration`, fallback 430×260 px); chat stays enabled. Top-bar numbers always have icon + caption (Gold, Income/wave, Lives, Wave, Next wave timer). Lobby title on a backdrop panel.
* **Camera**: match start frames the own board in the middle of the HUD-free area (re-framed after the HUD layout), edge panning only after the mouse moved inside a focused window (a cursor resting on a window edge used to drag the camera away), Scriptable re-asserted on character respawn.
* Fix: `State.saveSettings` never reached Audio/Net (the `settingsCtx` local was declared after `State.start`, so start assigned a global).
* 8 new Luau spec cases (`MonsterStats.spec`, Misc snapshot hpCode) – not executed.

## 0.1.0-dev – 9 Dec 2026 (QA track F fixes)
* F-M1: teleport no-shows no longer produce a ranked loss/win; they are recorded `aborted` and ranked is recomputed from who actually arrived.
* F-M2: per-tick spatial buckets for heal auras and Air chains, per-shot stamp for Fire splash (same results, less CPU).
* F-M3: match results are always handed off, even after a tick error at match end (next tick, abort, shutdown).
* F-m1 (spawn timer clamped at the alive cap, mirrored in the Python sim), F-m10 (bots failing to load make the match unranked + notice), F-m16/F-m17 (results re-queued on lock loss; loading profiles released at shutdown), F-m19 (live servers without `DataEnv` do not persist and warn).
* 5 new Luau spec cases (81 total, not yet executed in Studio).

## 0.1.0-dev – 9 Dec 2026
* Server services (lobby, match hosting, security, reconnect, profiles, world) and full client (camera, touch/mouse input, rendering, HUD, tower menu, monster shop, opponents, next wave, results, lobby UI, audio hooks).
* Balance pass from the Python reference simulation; six AI difficulties with fixed templates.
* Golden-vector and AI specs (76 Luau test cases in total, not yet executed).
* Independent review; fixed C1 (towers lost on rejoin), M2 (streaming), M3 (test timeout), M4 partly (inspect snapshots at 5 Hz).

## 0.1.0-dev – 8 Dec 2026
* Phase 0: project structure (Rojo), architecture and network contracts, decision log, plan, workstreams.
* Core logic: grid + BFS routes, placement rules (no blocking, no trapping), row placement, four elements × ten levels, upgrade/sell, monsters with specials, combat, waves with bosses, economy with idempotent settlement, attacks with transport, eliminations, results, rating maths.
* Luau test suite (written, not yet executed in Studio).
