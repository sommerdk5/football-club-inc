# tools/balance

Python 3 standard library only (no pip). Run everything from the `elementals-td/` folder.
Multi-run tools use `multiprocessing` (all cores).

| Command | What it does | Time (4 cores) |
|---|---|---|
| `python3 tools/balance/gen_towers.py` | Regenerates `Config/Towers.json` (source of truth for tower values) | <1 s |
| `python3 tools/balance/templates.py [--write]` | Builds + validates AI maze templates (every prefix legal, no sealed pockets), prints path lengths; `--write` rewrites `Config/AITemplates.json` (templates + difficulty profiles) | ~5 s |
| `python3 tools/balance/gen_golden.py` | Writes `tests/golden/*.json` (see `tests/golden/README.md`). **Re-run after any Waves/Monsters change.** | ~2 s |
| `python3 tools/balance/gen_docs.py` | Writes `docs/balance/TOWERS.md` and `MONSTERS.md` from the JSON | <1 s |
| `python3 tools/balance/run_strategies.py [--seeds N] [--only solo\|duel\|core\|ffa\|focus\|allvs] [--set JSON]` | Strategy simulations (defensive / balanced / offensive / mono-element; solo, 2p, 10p), writes `docs/balance/results/strategies.json` | ~15 min full |
| `python3 tools/balance/monster_value.py [--seeds N] [--set JSON] [--json out]` | Lives taken / bounty refunded / income per 100 gold for each purchasable monster at minutes 5/10/20/30 | ~2 min |
| `python3 tools/balance/report_tables.py strategies\|ai\|monsters` | Renders the markdown tables used in `docs/balance/*.md` from `docs/balance/results/*.json` | <1 s |
| `python3 tools/balance/run_matrix.py --quick` | Element balance matrix (owner decision O-1): 2p element-vs-element 4×4 incl. mirrors, mixed builds (Water+Earth, Fire+Air, Water+Fire, all four), def/off element matrices, FFA with 2/4/6/8/10 players (seeded random strategy+element seats), each on two mazes (`tight_wallwise`, `loose_wallwise`); snapshots at minutes 10/20/30/45; Wilson 95 % CIs and flags. Writes `docs/balance/results/matrix.json` + `.md` | ~15 min (631 matches) |
| `python3 tools/balance/run_matrix.py --full` | Same with 16 seeds, 240 FFA seats per player count and all cross-strategy 2p pairs | ~2 h (6418 matches) |
| `python3 tools/balance/identity_lab.py [--towers 60] [--level 3] [--json out]` | Element identity check: HP removed from a calibrated pack of every monster type by each mono board, all-four board and Water pairs (Water support = pair minus mean of its parts). Writes nothing unless `--json` | ~15 s |
| `python3 tools/balance/run_econ.py [--seeds N] [--only upgrades,sends] [--set-file f]` | Economy experiments (round 3): width vs upgrades (balanced mono duels differing only in `upgradeShare` 0.15/0.35/0.60) and send share in 4p/8p FFA (0/15/30/50 %), Wilson CIs; writes `docs/balance/results/econ.json` (or `--out`) | ~4 min (8 seeds) |
| `python3 tools/balance/run_ai.py [--seeds N] [--only solo\|duel\|ffa\|human]` | AI difficulty validation (solo, 1v1 round robin, 10-AI FFA, 1 human + 9 AI), writes `docs/balance/results/ai.json` | ~10 min |

`run_matrix.py` options: `--estimate` (print job count + expected time and exit), `--seeds N`,
`--ffa-seats N` (games per player count = ceil(N / players)), `--cross` (cross-strategy pairs in quick
mode), `--only builds,strategies,ffa`, `--mazes a,b` (any `AITemplates.json` template), `--players 2,4`,
`--workers N`, `--out file.json` / `--md file.md`, `--render file.json file.md` (re-render markdown only),
`--set JSON`, `--set-file file.json`, `--tower-base JSON` (merged into `gen_towers.BASE`, Towers table
rebuilt in memory), `--builds F,W,E,A` (subset of the 8 builds). Override files may also contain
`"TowerBase": {...}` and `"MonsterPatch": {"titan": {"armor": 6}}` (patches Monsters entries by id);
`monster_value.py --set-file` and `identity_lab.py --set-file` accept the same format, and
`monster_value.py --minutes 5,10,20,30,40` picks the sample minutes. The final 9 Dec candidate is kept in
`tools/balance/tuning/o1_o2_final.json` (already applied to Config; kept to reproduce the lab runs against
the pre-tuning Config). The round-2 values are in `tools/balance/tuning/o1_r2_final.json` (overrides relative to the
round-1 Config; also applied to Config). The round-3 (alpha) values are in `tools/balance/tuning/o1_r3_alpha.json` (overrides relative to the round-2 Config; applied to Config). A 2p cell is flagged when it is outside 45–55 % **and** its Wilson interval excludes 50 %;
an FFA row when its interval excludes the fair share 1/N. Mirror cells show seat-1's win rate (seat-bias
check). Baseline before tuning: `docs/balance/MATRIX_BASELINE.md` (re-running with that `--md` path
overwrites its hand-written interpretation section).

`--set` applies in-memory JSON overrides on top of the config files (e.g.
`--set '{"Economy":{"sentHpWaveFactor":1.0}}'`) so hypotheses can be tested without editing files.

## sim/ — Python port of `src/shared/Logic`

`rng, grid, placement, combat, towerstats, waves, board, match` mirror the Luau modules function by
function (same step order: spawn lanes → move → status effects → towers → compact → wave-clear check;
same tie-breaks; same Park–Miller seed formula `seed*7919 + n*104729`; same income settlement key
`income:<n-1>`, transit, capacity and elimination ranking). `ai.py` mirrors `Logic/AI/init.luau`
(same decisions and RNG call order). `profiles.py` holds the strategy profiles (same schema as the AI
difficulty profiles). `runner.py` runs matches and samples state.

Intentional differences (none change outcomes):
* Monster ids come from one global counter that is reset per simulated match (Luau: per server); only
  relative order matters (targeting tie-breaks).
* Events are not emitted (only leak records when `board.record_events` is set); stats gain two sim-only
  counters (`goldFromSentKills`, `sentLeaks`).
* `Match.public_state`, results building, disconnect/forfeit are ported minimally (bots never disconnect).
* Iteration over `waveTracking` uses insertion order (Luau: hash order) — payouts are order independent.

Timestep: all tools default to `dt = 0.1 s` (the game's 10 Hz). `dt = 0.2` was tried for speed but
biases results through threshold effects (mono-Earth solo survival 32.4 vs 38.4 waves over 8 seeds),
so it is not used for reported numbers.

Workflow after a balance change: edit `gen_towers.py` / JSON → `gen_towers.py` → `gen_golden.py` →
`gen_docs.py` → `run_strategies.py`, `monster_value.py`, `run_ai.py` → update `docs/balance/*.md`.
