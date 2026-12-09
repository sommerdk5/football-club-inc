# Development plan to the Christmas alpha (24 Dec 2026)

## Realistic assessment (8 Dec)
* **What can be done here:** the whole code base (logic, server, client), config, Python simulations, documentation, and unit tests *written* for Studio.
* **What cannot be done here:** running Luau, opening Studio, testing with real clients or devices, measuring performance, publishing. Every one of those is a release gate (brief §22), so the alpha **cannot be released from this environment alone**. The owner (or a tester with Studio) must run the Studio checks; fixes then come back here.
* **Biggest risk:** the first Studio run of a large untested Luau code base. Mitigation: pure logic separated from Roblox APIs, small modules, a test suite that runs on first open, and the Python port for logic/balance cross-checks.

## Phases (dates from the brief)
| Phase | Dates | Status 8 Dec | Exit criteria |
|---|---|---|---|
| 0 Architecture | 8–9 Dec | **Done** – structure, contracts, config schemas, decision log, test strategy, workstreams | Contracts frozen |
| 1 Core prototype | 9–12 Dec | **Code written** – grid, routes, placement, 4 elements × 10 levels, sell/upgrade, monster movement, damage, lives, waves, economy, win/lose | Studio: test suite green; a solo match playable |
| 2 Competitive | 12–15 Dec | **Code written** – monster shop, send to one/all, transport, income, bosses, AI (6 levels), first balance sims | Python sims + Studio bot matches |
| 3 Multiplayer & UI | 14–19 Dec | **Code written** – lobby, boxes, host, reserved servers, camera, touch, inspect, reconnect, spectate, results | Studio multi-client test; published private test with real accounts |
| 4 Art, audio, integration | 17–21 Dec | Procedural models/arena done; **audio assets missing** (Q-AUDIO) | Full playtests |
| 5 Release candidate | 21–24 Dec | Not started | All gates in RELEASE_CHECKLIST.md |
| 6–8 | after alpha | Rating maths only | — |

## Phase after owner decisions (from 9 Dec)
* **Stable test build:** commit `91defead8a5f3daec7de1fda2db8caa039d24ab7` is frozen for the first Studio test (`STUDIO_TEST_WINDOWS.md`). New work continues on the branch and never changes that commit.
* **Track A – Balance & economy:** O-1 (element balance without making elements alike) and O-2 (sent HP follows wave curve). Measurement matrix first (`run_matrix.py`), then tuning.
* **Track B – AI & multiplayer:** O-4 AI fillers with per-bot difficulty, ranked/unranked shown before start, host transfer, abuse review.
* **Track C – Performance & network:** full detail only for own + inspected board, adaptive quality on mobile, lower snapshot traffic.
* **Track D – Results integrity:** results inbox so every human's result is recorded exactly once in all six exit cases.
* **Track E – Audio & visual identity:** O-5 sound plan, system, production briefs, asset register; element readability review.
* **Track F – Independent QA:** a fresh reviewer after integration, checking against the 75 + 6 decisions.

## Next milestone (M1, target 11 Dec)
1. Owner (or tester) runs the test place in Studio and sends the Output log.
2. Fix every failing test and runtime error.
3. Play one solo survival match and one 1 v 5 AI match in Studio; record findings.
4. Then M2 (14 Dec): 4-client Studio multiplayer test; M3 (18 Dec): published private test with real phones/tablets; M4 (21 Dec): release candidate + independent review; M5 (24 Dec): release decision by the owner.
