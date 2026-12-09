# Changelog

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
