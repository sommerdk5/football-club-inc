# ELEMENTALS TD

**BUILD. DEFEND. ATTACK. SURVIVE.**

Competitive multiplayer maze tower defense for Roblox (Luau, Rojo). 1–10 players, identical waves, towers as the maze, four elements, and the core dilemma every minute: build, upgrade or attack?

> **Status (8 Dec 2026): pre-alpha source, never run in Roblox Studio yet.** The authoring environment had no Studio and no Luau runtime. Game logic is covered by a Luau test suite that has been written but not executed, plus Python simulations that have been executed. See `docs/PLAN.md` for what is verified and what is not.

## Quick start
```bash
rokit install
```
```bash
rojo serve default.project.json
```
Connect the Rojo plugin in Studio, press Play. Full guide: `docs/SETUP.md`.

Run the tests: `rojo build test.project.json -o Tests.rbxl`, open it in Studio, press Run.

## Layout
| Path | What |
|---|---|
| `src/shared/Config/*.json` | all balance and rule values (single source of truth, also read by Python) |
| `src/shared/Logic/` | pure game rules: grid, routes, placement, board, match, waves, combat, AI, rating |
| `src/shared/Net/` | network contract and binary snapshot codec |
| `src/server/` | lobby, match hosting, security, reconnect, persistence, world building |
| `src/client/` | camera, input, rendering, HUD, shop, panels, lobby UI, audio |
| `tests/` | Luau specs + golden vectors; `testrunner/` runs them in Studio |
| `tools/balance/` | Python reference simulation, balance reports, tower table generator |
| `tools/lint/` | heuristic Luau structure checker (no runtime needed) |
| `docs/` | design, architecture, decisions, plan, tests, security, performance, guides |

## Documentation
* `docs/GDD.md` – game design
* `docs/DECISIONS_75.md` – the 75 approved decisions with implementation and test traceability
* `docs/DECISION_LOG.md` – technical decisions taken and **open questions for the owner**
* `docs/ARCHITECTURE.md` – architecture and contracts
* `docs/AGENTS.md` – workstreams and ownership
* `docs/PLAN.md` – plan to the Christmas alpha and realistic assessment
* `docs/TESTING.md` – test strategy and results
* `docs/SECURITY.md`, `docs/PERFORMANCE.md`
* `docs/balance/` – balance report, 40-row tower table, monster table, AI report
* `docs/SETUP.md` – Studio install, local test, multiplayer test, release and rollback
* `docs/RELEASE_CHECKLIST.md`, `docs/KNOWN_ISSUES.md`, `docs/ROADMAP.md`, `docs/CHANGELOG.md`, `docs/REVIEW.md`

## Principles
Server authority over everything that matters. Pure, deterministic, testable logic. Balance in data. No pay-to-win: Robux will only ever buy cosmetics.
