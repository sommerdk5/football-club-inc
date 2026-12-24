# Test strategy and results

## Layers
| Layer | Tool | Where | Runs in this environment? |
|---|---|---|---|
| Unit + rule tests (93 cases, 13 spec files; 76 of them passed in Studio on `91defea`; the 5 added for QA track F, the 8 for playtest 1 – `MonsterStats.spec`, Misc snapshot hpCode – and the 4 in `WavePreview.spec` are not executed yet) | own TestKit, Luau | `tests/specs/*.spec.luau`, runner `testrunner/` | **No** – needs Studio (`docs/SETUP.md` §3). Status: *written, not executed*. |
| Luau ↔ Python parity (golden vectors) | `Golden.spec.luau` + `tools/balance/gen_golden.py` | `tests/golden/*.json` | Python side **executed** and reproducible; Luau side needs Studio. |
| Balance & AI simulations | Python port of the Logic layer | `tools/balance/` | **Executed** (see `balance/BALANCE_REPORT.md`, `balance/AI.md`). |
| Structure lint | `tools/lint/luau_blocks.py` (heuristic) | all `.luau` | **Executed**: 0 problems in all files. Not a parser – it only proves block/bracket balance. |
| Integration / multiplayer / device / load / exploit tests | manual in Studio and a private published place | `docs/SETUP.md` §5–7 | No |

## Spec files (what they cover)
* `Grid` – size, fixed entrance/exit, shortest route, determinism, orthogonal movement.
* `Placement` – reserved/out-of-bounds/occupied, no total block, no trapping, monster on cell, gold check, row placement charging rules.
* `Economy` – start gold, identical prices (40 rows), upgrade costs/max level, 75 % refund, ledger idempotency, spend validation, income once per wave, gold never negative.
* `Attack` – all purchasable from start, 20 types/boss-only, 1/5/10/MAX, all-opponents pricing, transport time, discreet warning, target eliminated in transit, capacity never charged.
* `Match` – 50 lives, prep and wave timing, bosses, harder after 30 min, identical waves, deterministic generation, lives never regained, last survivor, same-tick ties, solo survival, reconnect and forfeit, results once, gold hidden, outsiders rejected, wave-clear bonus once.
* `Combat` – element cycle, no universally superior element, armour floor, shields, front-most targeting, 40 tower rows sane.
* `Juggle` – no teleporting while the maze changes, juggled monsters pay no bounty.
* `Misc` – snapshot codec (incl. the hpCode byte), chunking and reassembly with a lost packet, rating, RNG reference values.
* `MonsterStats` – exact max HP / speed of spawned wave monsters, bosses and sent monsters from the snapshot hpCode, "unknown" instead of a wrong number, element match-ups, special descriptions.
* `WavePreview` – upcoming-waves list: `Waves.preview` equals `Waves.generate` with the seed, shows only the boss (and wave 1) without it, boss type per wave, element list order / uniqueness.
* `Golden` – RNG, routes, placement verdicts, row cells, 80 generated waves vs the Python port.
* `AI` – six difficulties exist, each builds legally without negative gold, a 10-bot match ends with placements.

## Results so far (9 Dec 2026)
* Python: golden vectors regenerate byte-identically; solo strategy re-run by the lead (3 seeds): 37.7–41.0 waves, elements within ~5 %.
* Luau: **not executed**. First Studio run expected to surface defects – please send the Output log.

## Mandatory tests from brief §21 not automatable here
Multiplayer with 2–10 humans, host leaving, disconnect/reconnect, spectating, rematch; mobile and tablet; screen sizes; load and long-match performance; exploit attempts with a modified client. Procedures: `SETUP.md`.


## Playtest 1 (9 Dec)
Owner played a match in Roblox Studio. Observations:
* Worked: lobby, starting a match, building, upgrading, selling, sending attacks.
* Boss HP was hard to read ("should you be able to click the figures and see their remaining life?").
* The Roblox chat window overlapped the HUD top bar and the lobby match list.
* HUD top-bar numbers had no labels.
* The camera was off-centre (not on the own board) at match start.
* The lobby UI panel overlapped the 3D signboards in the lobby world.
* After buying an attack the sender could not see where the monsters went.
* Element effects (Water slow, Fire burn, shields) and health were not clearly visible.

Follow-up (same day, client UX, unverified in Studio): boss HP banner, monster info card, always-on boss bars, status visuals, attack "Watch" toast, chat-aware layout, labelled HUD, camera framing – see `CHANGELOG.md` and `KNOWN_ISSUES.md` "Playtest 1 feedback". Re-test checklist: boss banner numbers vs next-wave preview HP; tap a monster on PC and phone (incl. while not in build mode, on an inspected board); card closes when the monster dies; chat open/closed on PC; camera at match start with the mouse resting on a window edge; particles on low/high quality.

Walkable lobby follow-up (owner asked: "can you walk into the boxes?" – yes: each coloured pad has an invisible trigger; stepping on it joins that box with the same checks as the Join button). Unverified in Studio. Re-test checklist:
* Lobby opens in the compact view: arena, pads and signboards visible in the centre; side panel on the right; chat (top left) does not cover it. **M** and the Menu button hide/show it; ⤢ opens the big menu, ⤡ goes back; the choice survives a match round trip (Studio in-process match → back to lobby).
* Walk onto pad 3: toast "You joined Box 3", pad 3 highlighted with "★ YOUR BOX", billboard shows 1/10. Walk off: you stay in Box 3 (by design). Walk onto pad 5: "You left Box 3 and joined Box 5". Press Leave while standing on pad 5: "You left Box 5", and shuffling on pad 5 does not re-join until you step off and back on.
* Full box (Studio: `BOX_MAX` override, or a 2-player test): standing/walking on its pad shows "This box is full" once per ~3 s, not continuously.
* Typing "m" in chat does not toggle the menu. Phone emulator (e.g. iPhone landscape): side panel fits, hint/status bar at the top, toolbar buttons ≥ 44 px, thumbstick and jump usable.

## Tester feedback: "see more waves ahead" (10 Dec)
A playtester asked to see several upcoming waves instead of only the next one. Follow-up (client only, unverified in Studio): the Next wave panel keeps the expanded next wave and adds a collapsible list of the following 4 waves (3 on phones) – wave number, BOSS pill, main elements, monster icons ×count + name. Full compositions need the match seed in `MatchInit` (`seed`), which the server does not send yet; without it the rows show boss waves / boss type only ("Monsters not known yet" otherwise). See `CHANGELOG.md`. Re-test checklist:
* PC: panel shows Wave n+1 expanded, then "Then: waves n+2-n+5" with 4 rows; boss waves (every 5th; Titan every 10th) have the red BOSS pill and a crowned icon; the list scrolls when the panel is short; the toggle collapses/expands it; nothing is covered by the chat window or player list.
* Phone emulator: 3 rows, toggle easy to tap (>= 44 px), drawer still fits.
* After a wave starts every row shifts by one and the new next wave matches the row that was shown for it (once the seed is sent: same monsters and counts as the spawned wave).
* No box glyphs in the rows (only ASCII/Latin-1 text, emoji, Frame icons).

## Alpha update rc1 (11 Dec) – what was actually run
Run here (no Luau/Roblox runtime available): block lint 71 files 0 problems; `gen_golden.py` no diff; JSON validity; glyph scan 0 forbidden chars in user strings; Locale coverage; cross-module API resolution; Remotes validator check; snapshot codec hand-trace; audio file validation; Python balance sim (T5, 3 209 + 1 152 matches) and AI ladder sim (T7). **Not run:** the 141 Luau spec cases (15 files) – first run must be in Studio (expected `[tests] 15 spec files, 141 passed, 0 failed`); everything visual, multiplayer, live DataStore and device behaviour. Prioritised Studio/device list: `docs/alpha/QA_ALPHA.md` and `docs/alpha/TESTGUIDE_DA.md`.

## Studio run log

| Date | Version | Result | By |
|---|---|---|---|
| 2026-12-09 | `91defea` (studio test 1) | `[tests] 10 spec files, 76 passed, 0 failed` in Roblox Studio (Run/F8, Windows) | Project owner |

| 2026-12-09 | `91defea` published by the owner as a PRIVATE test experience "Elementals TD" under KASStudio (Team Create off). Owner confirmed status Private. | Publish | Project owner |
| 2026-12-10 | `0af5cb3` | `[tests] 12 spec files, 91 passed, 0 failed` in Roblox Studio (Run/F8, Windows) | Project owner |
| 2026-12-10 | Attempted update (Overwrite) of the private test experience to `0af5cb3`: upload hangs at "Upload in progress" (home and work network, also after fresh Rojo build). NOT published yet; live private experience is still `91defea`. | Publish – blocked | Project owner |

First real execution of the Luau suite. Later commits (balance tuning `0f238bf`+) are not yet run in Studio.
| 2026-12-11 | alpha rc1 (`4532273`) | `[tests] 15 spec files, 140 passed, 1 failed` in Roblox Studio. Failed: AI.spec "lower difficulties act less often" (expected < 17, got 18). Root cause: test design – in the first 180 s every level is gold-bound (Beginner–Hard all place 18 towers; Expert/Legendary also send), so command counts measured the economy, not decision speed; reproduced exactly in the Python sim (18 vs 17). Fixed in rc3: the test keeps bot1's gold topped up for 60 s and checks all six levels strictly increasing (sim, 40 seeds: always monotone). Also seen: `ContentId rbxassetid://203785492 … Asset type does not match requested type` – the id is not in the repo or git history (see KNOWN_ISSUES). | Project owner |
| 2026-12-11 | alpha rc5 (`27a4375`) | `[tests] 16 spec files, 161 passed, 0 failed` in Roblox Studio (owner confirmed "stemmer"). First green run of the alpha suite incl. AI decision-speed fix, D-RANKED-MIN, Progression v3, Multiplayer, Leaderboard specs. | Project owner |
| 2026-12-11 | alpha rc5 (`27a4375`) synced into the existing private experience with Rojo 7.4.4 (`rojo serve default.project.json`, Accept). Owner checked: Workspace `DataEnv` = `test`; Controllers incl. Environment, ElementFx, Tutorial present. F5 playtest: lobby colours, 🏆 leaderboard panel, wave info visible, no red output (only the known 203785492 warning). Published with File → Publish to Roblox (existing place). Live private experience is now `27a4375` (was `91defea`). Status still Private. | Sync + publish | Project owner |
| 2026-12-18 | alpha rc6 graphics (`3454f9a`) | `[tests] 16 spec files, 161 passed, 0 failed` in Roblox Studio (Run/F8, Windows). Only the known 203785492 warning. Graphics itself not covered by the suite; visual check follows in a playtest. | Project owner |
| 2026-12-18 | alpha rc6 graphics (`3454f9a`), Game.rbxl built locally (not the live place) | Owner F5 playtest, solo vs AI: new board, towers and monsters seen in Studio; owner: "Det spiller skide godt!!!". No red output (only the known 203785492 warning). Open from the lobby screenshot: (a) "Start match UNRANKED" looked half hidden under the "Matches · Box 8" header (maybe scrolled – to confirm); (b) a text at the top right cut off behind the settings button. Testers under 16 could not join the private experience: age label from Roblox's quick publish path (16+); fix = full Maturity & Compliance Questionnaire (owner). | Project owner |
| 2026-12-18 | alpha rc6 graphics (`3454f9a`) synced into the existing private experience with Rojo 7.4.4 | First attempt silently kept the old place (rojo serve had stopped – Ctrl+C in PowerShell); re-served, Connect + Accept. Owner checked WorldBuilder `PLATE = 160, 214, 100`. F5 solo playtest: new striped green board, navy plinth, portal, towers and monsters OK ("det spiller"). Noted: element bar labels truncated ("WAT...", "EAR..."), cosmetic, to fix later. Published with File → Publish to Roblox (existing place); Studio: "Published. Editors can play now." Live private experience is now `3454f9a`. Status still Private. | Project owner |
| 2026-12-18 | Content rating (Creator Hub) | Full questionnaire done (owner, 17 Dec). Roblox content maturity: **Minimal** (global default). IARC assigned: ESRB Everyone, PEGI 3, ACB General (effective 27 Jan 2027), ClassInd All ages; others "Date pending" (IARC rollout early 2027). Game access / audience reach still Private. Under-16 testers to retry; if still blocked, the cause is access to the private experience, not age. | Project owner |
| 2026-12-24 | Live private experience (`3454f9a`): DataEnv switched to **prod** | Owner set Workspace attribute `DataEnv` = `prod` in Studio (screenshot checked) and published with File → Publish to Roblox. From now on the live place saves to ETD_Profiles_prod / ETD_LB_*_prod. Repo `default.project.json` stays `test`: a later Rojo sync resets it to `test` and must be followed by setting `prod` again before publishing. Status still Private. | Project owner |
| 2026-12-24 | Manage audience (Creator Hub) | Roblox: early playtesters under 16 have no access while the game is in testing. Reaching under-16 players needs, after public release: 2-step verification, ID verification, and either 100 highly engaged players or the refundable 1,000 Robux "Kids and Select publishing fee". Owner's own decision: owner says the fee is handled (owner's account, not verified by us). Content rating step green. Still Private. | Project owner |
| 2026-12-24 | Public release (owner) | Owner released the experience publicly via Manage audience → Release publicly on Roblox (owner's explicit decision; owner reports "det er ude nu", confirmed: Overview shows Game access = Public). Before: 2-step verification and ID verification done by owner. Live build `3454f9a`, DataEnv prod. Open: confirm Game access = Public, device list (Console off), first live multiplayer match (lobby → match teleport, docs/alpha/06_multiplayer.md B1–B11). | Project owner |
