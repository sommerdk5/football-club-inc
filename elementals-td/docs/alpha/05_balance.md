# Track 5 – Balance & economy (alpha round 3)

Full write-up with Wilson 95 % intervals: `docs/balance/BALANCE_REPORT.md`, section **"Round 3 (alpha)"**.
Everything here comes from the Python simulator with scripted players (the Track 7 AI). None of it is playtested.

## What changed (files)

Values only. No `.luau` file changed, no simulator logic changed, no config schema changed, no price changed, the beats cycle is unchanged.

| File | Change |
|---|---|
| `tools/balance/gen_towers.py` → `src/shared/Config/Towers.json` (regenerated) | **Air**: damage 8.15 → 9.3 and cooldown 0.7 → 0.8 s (same L1 DPS); range 2.65 → 2.9, but only +0.12 per level instead of +0.18 (L10 range 3.98 is still the longest); damage growth 1.58 → 1.55. **Water** L1 damage 12.4 → 12.6. **Fire** 11.8 → 11.65 (the table row shows 11.7). **Earth** 18.85 → 19.3. |
| `src/shared/Config/Elements.json` | `weakMult` 0.75 → 0.85. `strongMult` stays 1.5. |
| `src/shared/Config/Monsters.json` | Armour changes: Guardian 6 → 5, Titan 10 → 8, Armored 5 → 4. |
| `tests/golden/waves.json` | Regenerated. Only `configSha256_16` changed; the unit counts are identical. |
| `docs/balance/TOWERS.md`, `MONSTERS.md` | Regenerated (`gen_docs.py`). |
| `docs/balance/AI.md` | Pointer to `docs/alpha/07_ai.md`. Describes the new optional AI settings (`hesitate`, `maxTowers`, `upgradeElementAware`) and the 15/s command limit. |
| `docs/balance/BALANCE_REPORT.md` | New section "Round 3 (alpha)" appended. Rounds 1 and 2 are untouched. |
| New results | `docs/balance/MATRIX_TUNED_R3.md` + `results/matrix_r3_alpha.json` (final full run)<br>`MATRIX_TUNED_R3_FINAL_PROBE.md` + `results/matrix_r3_alpha_final_probe.json` (final values)<br>`results/econ_r3.json`, `results/monster_value_r3.json`, `results/identity_r3.json`, `results/ai_r3_duel.json` |
| `tools/balance/tuning/o1_r3_alpha.json` | Round-3 overrides relative to round 2, for reproduction. |
| `tools/balance/run_econ.py` (new) + `README.md` | Measurement tool for two questions: width vs upgrades, and send share in FFA. |

Unchanged: send income (round(cost × 0.22)), `sentHpWaveFactor` 1.5, `sentBountyFraction` 0.3, all prices and level costs, Waves.json and Match.json. **Send income and sent-monster HP were not changed**, so Track 7's AI ladder needs no re-tune for them.

## New features

None, since this is value tuning only. One new tool, `tools/balance/run_econ.py`:
- width vs upgrades duels
- send share in 4p and 8p FFA

## Results (final values; R2 → R3)

| Issue | R2 | R3 | Status |
|---|---|---|---|
| All-four mix vs all builds | 80 % (76–84) | 73 % (65–79) | improved, still flagged |
| Air on the long (tight) maze, balanced vs all builds | 5–14 % | 23 % (15–33) | improved, still flagged |
| Air alive at minute 30 on the tight maze | 0.16 | 0.58 | improved |
| Air vs all builds | 30 % | 37 % (30–44) | improved, still flagged |
| Water in offence mirrors | 30 % | 28 % (19–39) | not fixed (offence mirror Air 81 %) |
| Offence in 4–10p FFA (placement score) | 0.27–0.31 | 0.30–0.39 | not fixed; defence dominates big lobbies (0.68–0.79) |
| Offence in 2p | 45 / 54 % vs def / bal | 60 / 60 % | 2p now leans to offence |
| Mono Fire / Water / Earth vs all builds | 42 / 42 / 44 % | 44 / 47 / 48 % | in or touching band |
| Elements pooled over 3 mirror strategies (F / W / E / A) | 57 / 45 / 48 / 50 | 49 / 46 / 49 / 56 | about ±6 of 50 |
| Swarm at minute 5 | 4.6 lives / 100 g vs next 3.9 | 4.4 vs 3.6 | unchanged (threshold effect, early-only) |

Other findings:
- **Width beats upgrades on the long maze.** Upgrade share 15 % beats 35 % in 81 % of games (n = 16) on the tight maze, and in 62 % on the open maze.
- **Sending a large share does not pay in 8-player FFA.** Placement scores by send share: 0.78 at 0 %, 0.70 at 15 %, 0.35 at 30 %, 0.25 at 50 %.
- **The identity lab is unchanged in substance.** Fire is best against swarms and fast monsters. Water does control and support, and is best against Fire monsters and the Guardian. Earth is best against Water monsters and the Titan. Air is best against Earth monsters and armour.
- **The AI ladder still orders strictly.** In 1v1 duels (4 seeds): 0.00 / 0.20 / 0.40 / 0.60 / 0.80 / 1.00.

## What was verified and how

- **Final full run.** `run_matrix.py --full --seeds 8 --ffa-seats 120`: 3 209 matches, 54 min on 4 cores.
- **Correction probe.** `--only builds,strategies --seeds 6` on the exact final values (1 152 matches). FFA and cross-strategy figures come from the full run, which used Fire 11.5 and Water 12.9.
- **Earlier probes.** About 14 probe candidates (3–4 seeds each).
- **Other tools run on the final values:**
  - leak diagnostics
  - `identity_lab.py`
  - `monster_value.py` (3 seeds)
  - `run_econ.py` (8 seeds)
  - `run_ai.py --only duel --seeds 4` (read-only use)
- **Other checks:**
  - `gen_towers.py`, `gen_golden.py` and `gen_docs.py` all regenerated.
  - `git status tests/golden` shows only the expected `waves.json` hash change.
  - `python3 tools/lint/luau_blocks.py` reports 0 problems.
  - The specs read the changed values from Config. None hard-codes them: Combat uses `C.Elements.weakMult`, and Misc uses tank hp, which is unchanged.
- **AI version.** The final runs used the Track 7 AI of commit `52b5dea`. The R2 numbers came from the old AI, so R2 → R3 differences mix the value changes with the AI changes. The two contributions were not separated.

## What needs Studio or devices

- **Tooltips.** Check that tower and monster tooltips show the new armour, Air cooldown/range and weakMult values. They read Config, so this is expected to work.
- **Playtests are needed for:**
  - all-four vs mono
  - Air on long human mazes
  - Water against mass sends
  - offence in big lobbies
  - the minute-5 Swarm rush

## Risks

- **Steep responses.** ±1.5–2.5 % damage moved Water 66 ↔ 50 % and Fire 38 ↔ 50 %. The final values lie between two measured points.
- **Offence in 2p.** 2p now favours offence: 60 % against both defensive and balanced.
- **Softer counters.** weakMult 0.85 makes counter-sends about 12 % weaker. The element identity remains (×1.5 strong).
- **Bosses.** Lower boss armour makes bosses a bit easier for everyone. Solo survival was not re-measured.

## Proposals needing owner decisions (logic, not implemented)

1. **Lobby-size-dependent send income** (new Economy key). This is the only lever measured to make offence fair in both 2p and FFA with 4 or more players.
2. **Mono attunement or diminishing returns for mixed boards.** Values alone moved the all-four mix by only 7 points.
3. **An Air special against armour or bosses.** Air's long-maze weakness is the boss armour tax.
4. **Water area slow,** as Water's answer to mass sends.

Otherwise, accept these for the alpha, in the spirit of D-BAL-R2:
- "the mix is best"
- "defence wins big lobbies"
- "Air = open mazes"

## Requests to other tracks

- **Track 7 (AI):**
  - Against mixed boards, the counter-send picks the monster that resists the first tied element and ignores the ×1.5 it takes from another 25 % of the towers. A counter-send scored over all of the target's towers (an intermediate Track 7 version had a `smart` policy; the final one does not) would make the all-four results less flattering.
  - The scripted players over-upgrade on the tight maze (see width vs upgrades). If the ladder needs a stronger top level, a lower `upgradeShare` before the maze is full is the cheapest gain.
- **Lead:** please update KNOWN_ISSUES/CHANGELOG from the "what still misses" table in the report. D-BAL-R2's accepted items still apply in weakened form.
