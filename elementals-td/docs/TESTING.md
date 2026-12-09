# Test strategy and results

## Layers
| Layer | Tool | Where | Runs in this environment? |
|---|---|---|---|
| Unit + rule tests (81 cases, 11 spec files; 76 of them passed in Studio on `91defea`, the 5 added for QA track F are not executed yet) | own TestKit, Luau | `tests/specs/*.spec.luau`, runner `testrunner/` | **No** – needs Studio (`docs/SETUP.md` §3). Status: *written, not executed*. |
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
* `Misc` – snapshot codec, chunking and reassembly with a lost packet, rating, RNG reference values.
* `Golden` – RNG, routes, placement verdicts, row cells, 80 generated waves vs the Python port.
* `AI` – six difficulties exist, each builds legally without negative gold, a 10-bot match ends with placements.

## Results so far (9 Dec 2026)
* Python: golden vectors regenerate byte-identically; solo strategy re-run by the lead (3 seeds): 37.7–41.0 waves, elements within ~5 %.
* Luau: **not executed**. First Studio run expected to surface defects – please send the Output log.

## Mandatory tests from brief §21 not automatable here
Multiplayer with 2–10 humans, host leaving, disconnect/reconnect, spectating, rematch; mobile and tablet; screen sizes; load and long-match performance; exploit attempts with a modified client. Procedures: `SETUP.md`.


## Studio run log

| Date | Version | Result | By |
|---|---|---|---|
| 2026-12-09 | `91defea` (studio test 1) | `[tests] 10 spec files, 76 passed, 0 failed` in Roblox Studio (Run/F8, Windows) | Project owner |

First real execution of the Luau suite. Later commits (balance tuning `0f238bf`+) are not yet run in Studio.
