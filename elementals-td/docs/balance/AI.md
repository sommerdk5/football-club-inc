# AI players (Logic/AI)

Owner: Balance & AI workstream. Status: alpha hypothesis, validated only in the Python port
(no Luau runtime was available; the Luau module is a line-by-line port of `tools/balance/sim/ai.py`).

## Contract

* `local AI = require(Shared.Logic.AI)`; `AI.new(difficulty, seed)` → controller;
  `match:addPlayer("bot1", { isBot = true, difficulty = d, controller = ai })`. `Match:step` calls
  `ai:update(match, playerId, dt)` every tick. `AI.DIFFICULTIES` lists the six names.
* The AI issues **only** `match:command(playerId, cmd)` (`place`, `upgrade`, `send`) — same validation,
  prices, income and rules as a human. It never sells, never touches board state directly.
* It reads only information a human has: its own board, other players' public lives/income, opponents'
  tower placements (broadcast `towerPlaced` events / inspect view), the public next-wave preview
  (`match:nextWave()`, Decision 64) and the wave clock.
* Thinks every `thinkInterval` seconds (0.5–1.0 s; first think staggered by a seeded random offset) and
  performs at most `actionsPerThink` commands per think (its "APM").
* Deterministic: the only randomness is `Rng.new(seed * 31 + 7)`. Same seed + same match ⇒ same actions.
* Config: `Config/AITemplates.json` (`templates`, `difficulties`, `order`). The module reads
  `Config.AITemplates` if the Config facade exposes it, else requires the `Config.AITemplates`
  ModuleScript child directly (the facade `Config/init.luau` is outside this workstream; adding
  `Config.AITemplates = require(script.AITemplates)` there is suggested).

## Decision loop (each think)

1. If lives dropped since the last think: "panic" — no sends for `panicSeconds`.
2. **Send budget** = `sendShare × goldEarned − goldSpentOnMonsters` (a fixed share of everything it earns).
   Sends happen only when: opponents alive, wave ≥ `sendStartWave`, not panicking, and — with
   `sendTiming = "wave"` — inside the window that makes the attack land together with the next wave
   (5 s transport). With `burstPerWave > 0` it first saves until the budget reaches `burstPerWave × wave`,
   then spends it all in one push (chunks of 10/5/1, capped by `sendChunk`).
   * target: `random` | `weakest` (lowest lives, then lowest income) | `leader` | `all`;
   * monster: from the current `sendPlan` bracket (`fromWave` → pool); `random` | `rotate` | `counter`
     (resists the target's most common tower element) — pool order breaks ties.
3. **Defence** spends gold above the reserved send budget:
   * upgrade when the template is complete, or while upgrade spending < `upgradeShare` of defence spending
     (from `upgradeStartWave`); target tower: `random`, `spread` (lowest level, then most route cells in
     range) or `focus` (most route cells in range, then lowest level); levels capped at `maxUpgradeLevel`;
   * otherwise build the next template cell. Cells are tried in template order from the first unbuilt one;
     a cell that fails (monster on/entering it) is skipped and retried on later thinks (`lookahead` cells
     max per attempt). Element: `single` (one seeded random element for the whole game), `cycle`
     (round-robin over `elements`) or `counter` (strong vs the next wave's main element, else cycle).

## Maze templates (fixed build lists, Decision 57)

Generated offline and validated by `python3 tools/balance/templates.py` (run on every write):
each prefix keeps entrance→exit reachable, and the final layout has no sealed pocket, so **any subset**
of a template is legal (skipping a blocked cell can never cause BLOCKS_PATH or TRAPS_MONSTER).

| Template | Towers | Final path | Mean path over build | Path @10 / @30 / @60 / @100 towers | Layout / order |
|---|---|---|---|---|---|
| lines | 72 | 20 | 20.0 | 20 / 20 / 20 / 20 | both sides of the straight road; no maze |
| loose_rows | 68 | 80 | 45.0 | 30 / 34 / 64 / 80 | 4 walls, 3-wide gaps; row by row, centre out |
| loose_wallwise | 68 | 80 | 47.3 | 30 / 42 / 66 / 80 | same walls; each wall grown from the route (greedy) |
| medium_rows | 108 | 122 | 64.4 | 30 / 36 / 70 / 104 | 6 walls, 2-wide corridors; row by row |
| medium_wallwise | 108 | 122 | 67.4 | 30 / 42 / 70 / 106 | same walls; greedy per wall |
| tight_rows | 171 | 190 | 97.5 | 30 / 38 / 76 / 114 | 9 walls, 1-wide corridors; row by row |
| tight_wallwise | 171 | 190 | 101.3 | 30 / 42 / 76 / 114 | same walls; greedy per wall |

(Empty-board path = 20 steps.) Finding: an early build order that hugs the route matters more than the
final shape — row-major orders starting at the board edge made Easy/Normal die at waves 5–9 through a
leak → no bounty → no towers spiral, worse than Beginner's naive "lines".

## Difficulty profiles

| Field | Beginner | Easy | Normal | Hard | Expert | Legendary |
|---|---|---|---|---|---|---|
| thinkInterval (s) | 1.0 | 1.0 | 0.8 | 0.7 | 0.6 | 0.5 |
| actionsPerThink | 1 | 1 | 2 | 3 | 5 | 8 |
| templates (seeded pick) | lines | loose_wallwise | medium_wallwise | medium_wallwise, tight_rows | tight_wallwise, tight_rows | tight_wallwise |
| elementMode / elements | single random | single random | cycle Fire, Earth | cycle all 4 | cycle all 4 | counter next wave, else cycle |
| upgradeMode / max level | random / 3 | random / 5 | spread / 7 | focus / 8 | focus / 10 | focus / 10 |
| upgradeShare (from wave) | 0.10 (8) | 0.15 (6) | 0.25 (4) | 0.30 (3) | 0.35 (3) | 0.35 (3) |
| sendShare (from wave) | 0.05 (10) | 0.10 (6) | 0.15 (4) | 0.20 (3) | 0.25 (2) | 0.30 (1) |
| send timing / chunk / burst | stream / 1 / – | stream / 5 / – | with wave / 5 / – | with wave / 10 / 10×wave | with wave / 10 / 15×wave | with wave / 10 / 15×wave |
| monsters | random cheap | random cheap+armored/tank | rotate plan | counter, element-symmetric plan | counter | counter |
| target | random | random | weakest | weakest | weakest | weakest |
| panic (no sends after a leak) | – | – | – | 15 s | 20 s | 20 s |

The Legendary profile is essentially the best "balanced" strategy found in the strategy simulations.

## Results (Python port, dt = 0.1 s)

`python3 tools/balance/run_ai.py --seeds 4` → `docs/balance/results/ai.json`.

| Difficulty | Solo waves (mean) | min..max | 1v1 win rate | 10-AI FFA mean place | 1+9 mean place |
|---|---|---|---|---|---|
| Beginner | 19.5 | 19..21 | 0.15 | 7.75 | 8.00 |
| Easy | 19.8 | 17..22 | 0.15 | 8.75 | 8.00 |
| Normal | 34.2 | 33..36 | 0.47 | 5.25 | 5.25 |
| Hard | 39.5 | 36..43 | 0.57 | 7.25 | 4.25 |
| Expert | 39.5 | 39..41 | 0.75 | 3.75 | 7.75 |
| Legendary | 39.5 | 39..40 | 0.90 | 3.00 | 3.50 |

1v1 head-to-head (row's win rate vs column):

| | Beginner | Easy | Normal | Hard | Expert | Legendary |
|---|---|---|---|---|---|---|
| Beginner | - | 0.50 | 0.00 | 0.12 | 0.12 | 0.00 |
| Easy | 0.50 | - | 0.00 | 0.12 | 0.12 | 0.00 |
| Normal | 1.00 | 1.00 | - | 0.25 | 0.12 | 0.00 |
| Hard | 0.88 | 0.88 | 0.75 | - | 0.38 | 0.00 |
| Expert | 0.88 | 0.88 | 0.88 | 0.62 | - | 0.50 |
| Legendary | 1.00 | 1.00 | 1.00 | 1.00 | 0.50 | - |

Duel length: mean 23.4 min, max 43.4 min. 10-AI FFA lengths (min): [43.2, 39.2, 44.1, 40.2]. 1+9 lengths (min): [41.3, 37.3, 44.1, 41.0]; human stand-in mean place 1.


## Interpretation and open issues

* **Ordering.** Solo survival (19.5 / 19.8 / 34.2 / 39.5 / 39.5 / 39.5) and aggregate 1v1 win rate
  (0.15 / 0.15 / 0.47 / 0.57 / 0.75 / 0.90) are monotone Beginner → Legendary. Every higher level beats
  every lower one head-to-head except two coin-flips: Beginner = Easy (0.50) and Expert = Legendary
  (0.50). Solo, Hard/Expert/Legendary all hit the same post-30 wave wall (~39.5); they separate in PvP.
  Seeds: 4 per pairing and seat — confirm with more seeds and real playtests.
* **Beginner vs Easy** are nearly equal solo (~20 waves): both die to the first bosses after their simple
  mazes saturate. If playtests show Easy too close to Beginner, give Beginner `maxUpgradeLevel` 2 or a
  slower `thinkInterval` (1.5 s would exceed the 0.5–1 s guideline, so prefer fewer actions/upgrades).
* **10-player FFA placements are noisy**: every AI ≥ Normal targets the *weakest* opponent, so whoever
  falls behind first is dog-piled. A difficulty that appears twice in the roster can be unlucky. Consider
  a mixed target policy (e.g. Hard targets `leader` 1/3 of the time) if live matches feel like
  "everyone gangs up on the weakest bot".
* **Stable match ends**: all 10-AI FFAs ended between 39 and 45 minutes (the post-30 wave wall); the
  1+9 matches (human stand-in = balanced strategy at Legendary speed) ended at 37–44 minutes when ≤ 1
  player was left or the human fell. The stand-in won all four (mean place 1): a strong human beats
  the mixed bot field, as it should.
* The AI never sells; that is deliberate (no maze juggling, no exploit of refunds).
