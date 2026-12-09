# Elementals TD — Balance report (alpha)

Owner: Balance & Economy / AI workstream. Date: 9 Dec 2026. Status: **every number here is a tested
hypothesis from simulation, not a playtested truth.**

## 1. Method

* **Reference simulator.** `tools/balance/sim/` is a close Python port of `src/shared/Logic`
  (Grid BFS and S,E,W,N + heading tie-break; Placement rules; Board step order spawn lanes → move →
  status → towers → compact → wave-clear; Combat; Waves.generate with the exact Park–Miller seed
  formula; Match wave clock, `income:<n-1>` settlement, 5 s transit, capacity, elimination ranking).
  Golden vectors produced by the port (`tests/golden/`) let the Luau suite verify the two agree.
  Intentional simplifications are listed in `tools/balance/README.md` (none change outcomes).
* **Timestep** 0.1 s (= the game). 0.2 s was tried and rejected: threshold effects shifted mono-Earth
  solo survival by −6 waves.
* **Players** are scripted with the same engine as the AI (`sim/ai.py`, ported to `Logic/AI`): a profile
  decides template, elements, upgrade policy, send share/timing/monsters/targets. Strategy profiles
  (`sim/profiles.py`):
  * *defensive*: build the tight serpentine (`tight_wallwise`, 171 towers, path 190) cycling all four
    elements, 35 % of defence gold on focused upgrades, never sends;
  * *balanced*: same defence, 30 % of all earned gold reserved for sends, bursts of ≥ 15×wave gold timed
    to land with the wave, counter-element monsters from a tiered plan, targets the weakest opponent,
    pauses sending 20 s after a leak;
  * *offensive*: 50 % of earned gold to sends; *offensive_all*: same but always "ALL opponents";
  * *mono_X*: balanced, but every tower is element X.
  The defensive profile acts with Legendary-level speed, so it represents a **competent, efficient**
  defender; real players will usually be weaker.
* **Experiments** (`python3 tools/balance/run_strategies.py --seeds 6`, results in
  `results/strategies.json`): solo survival; 2p round robin (both seats); 10p FFA (3/3/3/1 mix, seats
  rotated) and 10p mono table; *focus* (1 defender + 9 offensive); *allvs* (5 ALL-senders vs 5 single
  target). Monster value lab: `monster_value.py` (attack of a fixed budget landing with the wave vs a
  balanced defender snapshot, 240 s window). AI: `run_ai.py` (see `AI.md`).

## 2. Assumptions

* Bots never disconnect, never sell, never misclick; human skill is approximated by the AI ladder.
* No latency; commands resolve on the tick they are issued.
* Only one maze family (horizontal serpentines) is used by scripted players. Human mazes (spirals,
  juggling-free creative layouts) may be more efficient; survival numbers are therefore a **lower bound
  for experts** and an upper bound for casual players.
* A monster's value is measured against our scripted defender; a human who adapts element mix to
  incoming sends would fare better.

## 3. Value changes (before → after) and why

Approved constraints kept: start gold 100 (= 10 × L1 tower), 50 lives, 60 s prep, 60 s waves, boss every
5th, identical prices per level for all elements, 75 % refund, income after each wave, sends raise income,
ALL = full price per opponent, 5 s transport, 1/5/10/MAX, all monsters purchasable from the start.

| Where | Value | Before | After | Why |
|---|---|---|---|---|
| Towers (gen_towers.py) | base damage Fire / Water / Earth / Air | 6 / 4.5 / 17 / 2.9 | 10.5 / 13.0 / 21 / 7.0 | Before: competent defence died at wave 6–7 (wave 1 already leaked 5). Per-element values equalise mono-element solo survival. |
| Towers | range Fire / Water / Earth / Air | 2.5 / 2.5 / 3.0 / 3.5 | 2.75 / 2.75 / 3.0 / 3.0 | Air's 3.5 range made it the best single element; short ranges crippled Fire/Water in 1-wide corridors. |
| Towers | Earth cooldown; Air cooldown | 2.0; 0.45 | 1.8; 0.5 | Earth overkilled/missed fast early waves; Air per-hit too small vs armour. |
| Towers | Fire splashPct | 0.5 | 0.35 | Fire led PvP (dense sent streams); value moved to base damage. |
| Towers | level costs, damage growth 1.52, sell 75 % | — | unchanged | Upgrade DPS/gold is ~⅓ of a new L1 tower but space is finite (171 maze cells); upgrades take over after the maze is full (~minute 20). |
| Monsters | armour armored / earth el. / crystal / guardian / titan / frost / magma | 8 / 6 / 12 / 10 / 15 / 4 / 4 | 5 / 3 / 8 / 6 / 10 / 3 / 3 | Flat armour made low-per-hit elements (Air, Water) useless vs bosses. |
| Monsters | Healer aura perSec / radius | 8 / 2.0 | 0.3 / 1.5 | Auras stack per neighbour × hpMult; packed sent Healers were unkillable (dominant send at every minute). |
| Monsters | Regenerator / Magma regenPerSec | 6 / 10 | 2 / 3 | Same: %-regen over a 190-cell walk outscaled any defence; Magma was the dominant late send. |
| Monsters | Swarm hp / speed / cost | 24 / 1.8 / 10 | 30 / 2.0 / 16 | First too weak (all killed by splash, 40 % refunded), then too strong as an early rush (12.6 lives / 100 g at minute 5). |
| Monsters | Runner hp / cost; Air el. hp; Armored hp; Berserker hp | 50/12; 200; 180; 300 | 60/14; 280; 160; 340 | Bring each into the band of the others in the monster lab. |
| Monsters | cost / income of all purchasables | income ≈ 10 % of cost (rounded unevenly) | integer income ≈ 13–15 % of cost (Grunt 14/2, Tank 40/6, beasts 140/20, …) | With 10 % payback (10 waves) sending never paid back inside a ~40-wave game; uneven rounding made Grunt the income king. |
| Economy | sentHpScalePerWave | 0.06 | 0.6 | Sent monsters had 2× hp at wave 20 vs 11× for wave monsters: sends never leaked a single life. |
| Economy | sentBountyFraction | 1.0 | 0.5 | Defender got 20–40 % of the attacker's gold back instantly. |
| Waves | bossHpScale | 1.0 | 0.5 | Titan at wave 10 had 5× the HP of the whole normal wave; most life loss came from bosses. |
| Waves | bountyGrowthPerWave | 0.08 | 0.15 | Kill gold grew linearly while wave HP grows quadratically: late economy starved. |
| Waves | hardGrowth (after wave 30) | 1.12 | 1.25 | "Markedly harder after 30 min": turns the post-30 phase into a wall at ~37–42 waves for strong play. |
| Waves | unlock order (fromWave) | runner 2, armored 4, tank 6, regenerator 7, fire el. 11 | swarm 2, runner 4, regenerator 4, armored 5, fire el. 6, shield 7, tank 8 | Early waves were all Air/Earth monsters, punishing Earth (×0.75 vs Air) and Water (×0.75 vs Earth) towers in their first 10 minutes. |
| AITemplates.json | new | — | 7 templates, 6 profiles | see `AI.md`. |

Unchanged: Match.json, Elements.json (multipliers 1.5 / 0.75 / min 20 %), wave counts, hp curve
(`hpLinear` 0.3, `hpQuadratic` 0.012), `waveClearBonus`, income start 10, caps.

## 4. Results

Experiments: `solo` (one player), `duel` (2p, every ordered pair of core and mono strategies), `core` (2p core strategies only, same games as in duel), `ffa` (10p: 3 def / 3 bal / 3 off + 1, and a mono table), `focus` (1 defensive vs 9 offensive), `allvs` (5 ALL-senders vs 5 single-target). Placement 1 = winner. In `solo`, balanced/offensive equal defensive because sends need an opponent. No 45/60-minute rows exist: every match had ended by ~44 minutes.

### solo

| Strategy | Games | Win rate | Mean place | Mean waves | Min..max |
|---|---|---|---|---|---|
| balanced | 6 | 1.00 | 1.00 | 40.2 | 39..43 |
| defensive | 6 | 1.00 | 1.00 | 40.2 | 39..43 |
| mono_Air | 6 | 1.00 | 1.00 | 36.2 | 32..41 |
| mono_Earth | 6 | 1.00 | 1.00 | 38.3 | 36..40 |
| mono_Fire | 6 | 1.00 | 1.00 | 38.2 | 36..41 |
| mono_Water | 6 | 1.00 | 1.00 | 38.7 | 35..41 |
| offensive | 6 | 1.00 | 1.00 | 40.2 | 39..43 |

State by minute (means over players still alive; `alive` = fraction alive):

| Strategy | Min | alive | gold | income | lives | towers | levels | DPS | waves cleared | leaks | sent gold | bounty from sends | lives lost to sends |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| balanced | 5 | 1 | 12.2 | 10 | 50 | 27.7 | 29.5 | 350.4 | 4 | 0 | 0 | 0 | 0 |
| balanced | 10 | 1 | 14.2 | 10 | 45 | 68.3 | 72.2 | 873.5 | 9 | 1 | 0 | 0 | 0 |
| balanced | 20 | 1 | 200.7 | 10 | 35 | 171 | 179.5 | 2388.1 | 18.2 | 2 | 0 | 0 | 0 |
| balanced | 30 | 1 | 172.8 | 10 | 24.3 | 171 | 206.5 | 4014.4 | 29 | 3.3 | 0 | 0 | 0 |
| defensive | 5 | 1 | 12.2 | 10 | 50 | 27.7 | 29.5 | 350.4 | 4 | 0 | 0 | 0 | 0 |
| defensive | 10 | 1 | 14.2 | 10 | 45 | 68.3 | 72.2 | 873.5 | 9 | 1 | 0 | 0 | 0 |
| defensive | 20 | 1 | 200.7 | 10 | 35 | 171 | 179.5 | 2388.1 | 18.2 | 2 | 0 | 0 | 0 |
| defensive | 30 | 1 | 172.8 | 10 | 24.3 | 171 | 206.5 | 4014.4 | 29 | 3.3 | 0 | 0 | 0 |
| mono_Air | 5 | 1 | 11.3 | 10 | 50 | 27.2 | 29.5 | 397.1 | 4 | 0 | 0 | 0 | 0 |
| mono_Air | 10 | 1 | 13.3 | 10 | 45 | 65.7 | 71.3 | 973.7 | 9 | 1 | 0 | 0 | 0 |
| mono_Air | 20 | 1 | 117.3 | 10 | 30 | 171 | 180.5 | 2654.4 | 17.7 | 3 | 0 | 0 | 0 |
| mono_Air | 30 | 1 | 93.8 | 10 | 15.2 | 171 | 206.7 | 4223.1 | 28.8 | 6.2 | 0 | 0 | 0 |
| mono_Earth | 5 | 1 | 10.3 | 10 | 48.5 | 25.7 | 28.5 | 316.6 | 4 | 1.5 | 0 | 0 | 0 |
| mono_Earth | 10 | 1 | 13.8 | 10 | 43.2 | 64.3 | 70 | 796 | 9 | 2.8 | 0 | 0 | 0 |
| mono_Earth | 20 | 1 | 152.8 | 10 | 33.2 | 171 | 181.5 | 2312.9 | 18.2 | 3.8 | 0 | 0 | 0 |
| mono_Earth | 30 | 1 | 157.7 | 10 | 22.8 | 171 | 210 | 3671.6 | 28.8 | 5 | 0 | 0 | 0 |
| mono_Fire | 5 | 1 | 12.5 | 10 | 49.8 | 28 | 29.3 | 302.3 | 4 | 0.2 | 0 | 0 | 0 |
| mono_Fire | 10 | 1 | 13.2 | 10 | 44.7 | 63.8 | 69.5 | 715.1 | 9 | 1.3 | 0 | 0 | 0 |
| mono_Fire | 20 | 1 | 159.8 | 10 | 34.3 | 171 | 181.2 | 2051.4 | 18 | 2.5 | 0 | 0 | 0 |
| mono_Fire | 30 | 1 | 144.5 | 10 | 22 | 171 | 211.2 | 3273.2 | 29 | 4.7 | 0 | 0 | 0 |
| mono_Water | 5 | 1 | 11.5 | 10 | 49.7 | 28 | 29.3 | 374.2 | 4 | 0.3 | 0 | 0 | 0 |
| mono_Water | 10 | 1 | 13.5 | 10 | 43.2 | 62.2 | 67.7 | 860.9 | 9 | 2.8 | 0 | 0 | 0 |
| mono_Water | 20 | 1 | 150.3 | 10 | 33.2 | 171 | 181.3 | 2525.2 | 17.7 | 3.8 | 0 | 0 | 0 |
| mono_Water | 30 | 1 | 79.5 | 10 | 20.5 | 171 | 211 | 4030.1 | 28.7 | 6.2 | 0 | 0 | 0 |
| offensive | 5 | 1 | 12.2 | 10 | 50 | 27.7 | 29.5 | 350.4 | 4 | 0 | 0 | 0 | 0 |
| offensive | 10 | 1 | 14.2 | 10 | 45 | 68.3 | 72.2 | 873.5 | 9 | 1 | 0 | 0 | 0 |
| offensive | 20 | 1 | 200.7 | 10 | 35 | 171 | 179.5 | 2388.1 | 18.2 | 2 | 0 | 0 | 0 |
| offensive | 30 | 1 | 172.8 | 10 | 24.3 | 171 | 206.5 | 4014.4 | 29 | 3.3 | 0 | 0 | 0 |

### duel

| Strategy | Games | Win rate | Mean place | Mean waves | Min..max |
|---|---|---|---|---|---|
| balanced | 24 | 0.71 | 1.29 | 32.3 | 9..43 |
| defensive | 24 | 0.42 | 1.58 | 35.0 | 9..43 |
| mono_Air | 36 | 0.78 | 1.22 | 20.0 | 9..37 |
| mono_Earth | 36 | 0.42 | 1.58 | 18.7 | 9..36 |
| mono_Fire | 36 | 0.58 | 1.42 | 20.2 | 9..37 |
| mono_Water | 36 | 0.22 | 1.78 | 17.0 | 9..29 |
| offensive | 24 | 0.38 | 1.62 | 27.4 | 9..41 |

Head-to-head (row's win rate vs column):

| | balanced | defensive | mono_Air | mono_Earth | mono_Fire | mono_Water | offensive |
|---|---|---|---|---|---|---|---|
| balanced | - | 0.67 | nan | nan | nan | nan | 0.75 |
| defensive | 0.33 | - | nan | nan | nan | nan | 0.50 |
| mono_Air | nan | nan | - | 0.83 | 0.58 | 0.92 | nan |
| mono_Earth | nan | nan | 0.17 | - | 0.42 | 0.67 | nan |
| mono_Fire | nan | nan | 0.42 | 0.58 | - | 0.75 | nan |
| mono_Water | nan | nan | 0.08 | 0.33 | 0.25 | - | nan |
| offensive | 0.25 | 0.50 | nan | nan | nan | nan | - |

State by minute (means over players still alive; `alive` = fraction alive):

| Strategy | Min | alive | gold | income | lives | towers | levels | DPS | waves cleared | leaks | sent gold | bounty from sends | lives lost to sends |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| balanced | 5 | 1 | 33.2 | 12.5 | 48.7 | 21.5 | 24.2 | 281.6 | 4 | 1.3 | 17.5 | 2 | 0 |
| balanced | 10 | 1 | 73 | 29.4 | 40 | 42.8 | 47.9 | 573.5 | 9 | 6 | 135.6 | 9.3 | 0 |
| balanced | 20 | 1 | 308.1 | 125.2 | 30.3 | 170.9 | 179.2 | 2272.6 | 17.9 | 6.7 | 797.8 | 49.2 | 0.6 |
| balanced | 30 | 1 | 697.2 | 354 | 19 | 171 | 207.6 | 4041.6 | 28.9 | 8.5 | 2396.5 | 171.4 | 1.2 |
| defensive | 5 | 1 | 10.8 | 10 | 50 | 27.6 | 29.6 | 350.9 | 4 | 0 | 0 | 2 | 0 |
| defensive | 10 | 1 | 11.5 | 10 | 45 | 68.5 | 73.1 | 881.2 | 9 | 1 | 0 | 13.2 | 0 |
| defensive | 20 | 1 | 195 | 10 | 35 | 171 | 180.5 | 2423.8 | 18.1 | 2 | 0 | 103.6 | 0 |
| defensive | 30 | 1 | 187.3 | 10 | 24.2 | 171 | 208.7 | 4174.9 | 28.9 | 3.4 | 0 | 364.3 | 0.2 |
| mono_Air | 5 | 1 | 32.6 | 13.5 | 48.8 | 20.8 | 23.8 | 314 | 4 | 1.2 | 25.2 | 0 | 0 |
| mono_Air | 10 | 1 | 103.1 | 26.6 | 41.9 | 43.6 | 50.3 | 675.1 | 9 | 4.1 | 115.4 | 1.3 | 0.3 |
| mono_Air | 20 | 1 | 231.9 | 106 | 26.9 | 164.8 | 174.4 | 2500.5 | 17.7 | 5.9 | 662.1 | 46.3 | 1.3 |
| mono_Air | 30 | 1 | 503.3 | 334.5 | 7.3 | 171 | 209.7 | 4374.8 | 29 | 11.3 | 2257.8 | 136 | 8.5 |
| mono_Earth | 5 | 1 | 17.1 | 11.2 | 42.8 | 19.8 | 23.2 | 253.7 | 4 | 7.2 | 8.3 | 0.4 | 0 |
| mono_Earth | 10 | 1 | 40.7 | 17.9 | 24 | 37.2 | 43.9 | 490.7 | 9 | 22 | 55.1 | 1.6 | 1.2 |
| mono_Earth | 20 | 1 | 332.9 | 108.6 | 18.3 | 167.2 | 177.6 | 2127 | 18.1 | 18.7 | 679.4 | 29.4 | 4.2 |
| mono_Earth | 30 | 1 | 553.8 | 359 | 6.5 | 171 | 213.2 | 3759.8 | 29 | 19.5 | 2427.5 | 151.8 | 11 |
| mono_Fire | 5 | 1 | 28.7 | 14 | 47.6 | 20.3 | 22.8 | 228.2 | 4 | 2.4 | 28.5 | 0 | 0 |
| mono_Fire | 10 | 1 | 44.9 | 20.2 | 35.1 | 38.9 | 45.4 | 464 | 9 | 10.9 | 71.3 | 4.6 | 0.5 |
| mono_Fire | 20 | 1 | 134.9 | 86.6 | 20.9 | 146.6 | 158.1 | 1739.5 | 17.9 | 11.4 | 526.1 | 58.4 | 2.1 |
| mono_Fire | 30 | 1 | 578.4 | 327.6 | 7.2 | 171 | 210.4 | 3233.3 | 28.8 | 13.6 | 2205.4 | 193.8 | 3 |
| mono_Water | 5 | 1 | 18.6 | 11.2 | 43.6 | 19.7 | 22.8 | 279.5 | 4 | 6.4 | 8.1 | 0 | 0 |
| mono_Water | 10 | 1 | 43.6 | 16.2 | 24.8 | 35.3 | 40.8 | 514.7 | 9 | 21.2 | 42.8 | 0 | 1.6 |
| mono_Water | 20 | 1 | 275.2 | 95.7 | 17.7 | 152.2 | 163.8 | 2176.4 | 17.7 | 18.3 | 591 | 18.2 | 8.1 |
| mono_Water | 30 | 1 | 358 | 314 | 4 | 171 | 208 | 3652.3 | 27 | 21 | 2115 | 61 | 9 |
| offensive | 5 | 1 | 49.3 | 20 | 47.9 | 18.2 | 19.3 | 228.5 | 4 | 2.1 | 70 | 0 | 0 |
| offensive | 10 | 1 | 117.9 | 38.8 | 30.2 | 32.8 | 36.2 | 424 | 9 | 15.8 | 201.2 | 2.2 | 0.4 |
| offensive | 20 | 1 | 334.2 | 243.4 | 22.3 | 153 | 161.4 | 1989.7 | 17.9 | 13.2 | 1618.1 | 23.8 | 0.8 |
| offensive | 30 | 1 | 1003 | 872.4 | 16.2 | 171 | 208.7 | 4021.8 | 29 | 11.3 | 6010 | 110.1 | 0.7 |

### core

| Strategy | Games | Win rate | Mean place | Mean waves | Min..max |
|---|---|---|---|---|---|
| balanced | 24 | 0.71 | 1.29 | 32.3 | 9..43 |
| defensive | 24 | 0.42 | 1.58 | 35.0 | 9..43 |
| offensive | 24 | 0.38 | 1.62 | 27.4 | 9..41 |

Head-to-head (row's win rate vs column):

| | balanced | defensive | offensive |
|---|---|---|---|
| balanced | - | 0.67 | 0.75 |
| defensive | 0.33 | - | 0.50 |
| offensive | 0.25 | 0.50 | - |

State by minute (means over players still alive; `alive` = fraction alive):

| Strategy | Min | alive | gold | income | lives | towers | levels | DPS | waves cleared | leaks | sent gold | bounty from sends | lives lost to sends |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| balanced | 5 | 1 | 33.2 | 12.5 | 48.7 | 21.5 | 24.2 | 281.6 | 4 | 1.3 | 17.5 | 2 | 0 |
| balanced | 10 | 1 | 73 | 29.4 | 40 | 42.8 | 47.9 | 573.5 | 9 | 6 | 135.6 | 9.3 | 0 |
| balanced | 20 | 1 | 308.1 | 125.2 | 30.3 | 170.9 | 179.2 | 2272.6 | 17.9 | 6.7 | 797.8 | 49.2 | 0.6 |
| balanced | 30 | 1 | 697.2 | 354 | 19 | 171 | 207.6 | 4041.6 | 28.9 | 8.5 | 2396.5 | 171.4 | 1.2 |
| defensive | 5 | 1 | 10.8 | 10 | 50 | 27.6 | 29.6 | 350.9 | 4 | 0 | 0 | 2 | 0 |
| defensive | 10 | 1 | 11.5 | 10 | 45 | 68.5 | 73.1 | 881.2 | 9 | 1 | 0 | 13.2 | 0 |
| defensive | 20 | 1 | 195 | 10 | 35 | 171 | 180.5 | 2423.8 | 18.1 | 2 | 0 | 103.6 | 0 |
| defensive | 30 | 1 | 187.3 | 10 | 24.2 | 171 | 208.7 | 4174.9 | 28.9 | 3.4 | 0 | 364.3 | 0.2 |
| offensive | 5 | 1 | 49.3 | 20 | 47.9 | 18.2 | 19.3 | 228.5 | 4 | 2.1 | 70 | 0 | 0 |
| offensive | 10 | 1 | 117.9 | 38.8 | 30.2 | 32.8 | 36.2 | 424 | 9 | 15.8 | 201.2 | 2.2 | 0.4 |
| offensive | 20 | 1 | 334.2 | 243.4 | 22.3 | 153 | 161.4 | 1989.7 | 17.9 | 13.2 | 1618.1 | 23.8 | 0.8 |
| offensive | 30 | 1 | 1003 | 872.4 | 16.2 | 171 | 208.7 | 4021.8 | 29 | 11.3 | 6010 | 110.1 | 0.7 |

### ffa

| Strategy | Games | Win rate | Mean place | Mean waves | Min..max |
|---|---|---|---|---|---|
| balanced | 20 | 0.05 | 5.95 | 30.1 | 10..42 |
| defensive | 20 | 0.55 | 2.65 | 38.0 | 15..43 |
| mono_Air | 12 | 0.33 | 2.08 | 31.8 | 26..40 |
| mono_Earth | 12 | 0.00 | 7.67 | 15.7 | 7..36 |
| mono_Fire | 18 | 0.00 | 5.50 | 22.9 | 9..32 |
| mono_Water | 18 | 0.11 | 6.22 | 19.8 | 9..40 |
| offensive | 20 | 0.05 | 7.20 | 20.9 | 9..42 |

State by minute (means over players still alive; `alive` = fraction alive):

| Strategy | Min | alive | gold | income | lives | towers | levels | DPS | waves cleared | leaks | sent gold | bounty from sends | lives lost to sends |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| balanced | 5 | 1 | 37.5 | 12.2 | 48.1 | 20.6 | 23.6 | 273 | 4 | 1.9 | 15.8 | 0.2 | 0.5 |
| balanced | 10 | 1 | 68.8 | 28 | 36.2 | 40.1 | 45.9 | 546.1 | 9 | 9.8 | 126 | 1.8 | 2.6 |
| balanced | 20 | 0.85 | 335.4 | 114.8 | 28.7 | 169.4 | 178 | 2245.8 | 18 | 8.2 | 726.2 | 18.6 | 1.6 |
| balanced | 30 | 0.55 | 607.9 | 348.7 | 17.3 | 171 | 206.9 | 3921 | 28.9 | 9.1 | 2358.6 | 99.2 | 2.2 |
| defensive | 5 | 1 | 11.2 | 10 | 49.9 | 27.5 | 29.4 | 349.7 | 4 | 0.1 | 0 | 1 | 0.1 |
| defensive | 10 | 1 | 13.7 | 10 | 44.5 | 68.5 | 72.5 | 876.4 | 9 | 1.4 | 0 | 3.6 | 0.5 |
| defensive | 20 | 0.95 | 209.8 | 10 | 34.9 | 171 | 179.4 | 2383.5 | 18.1 | 2.1 | 0 | 4.7 | 0.1 |
| defensive | 30 | 0.95 | 151.9 | 10 | 23.3 | 171 | 206.5 | 4022.3 | 29 | 3.9 | 0 | 17.8 | 0.8 |
| mono_Air | 5 | 1 | 28.2 | 14 | 48.8 | 20.8 | 23.8 | 314.6 | 4 | 1.2 | 28.7 | 0 | 0 |
| mono_Air | 10 | 1 | 88.3 | 27.2 | 41.9 | 43.8 | 50.4 | 678.1 | 9 | 4.1 | 119.3 | 0 | 0 |
| mono_Air | 20 | 1 | 174.5 | 113.2 | 26.2 | 164.2 | 173.7 | 2480 | 18 | 6.4 | 709.3 | 0 | 0 |
| mono_Air | 30 | 1 | 508.5 | 324.8 | 11.4 | 171 | 205.5 | 4044.6 | 28.4 | 9.2 | 2187.4 | 6 | 0 |
| mono_Earth | 5 | 1 | 14.8 | 11.3 | 42.7 | 19.8 | 23.2 | 253.7 | 4 | 7.3 | 10 | 0.2 | 0 |
| mono_Earth | 10 | 0.75 | 40.9 | 17.4 | 26 | 40.4 | 46.7 | 529.2 | 9 | 20 | 52.6 | 1.8 | 2.4 |
| mono_Earth | 20 | 0.33 | 367 | 112.5 | 20.8 | 169.2 | 178.2 | 2139.4 | 18.5 | 16.2 | 701.2 | 7.5 | 1 |
| mono_Earth | 30 | 0.1 | 688 | 360 | 18 | 171 | 210 | 3713.2 | 29 | 10 | 2425 | 0 | 0 |
| mono_Fire | 5 | 1 | 23.6 | 14 | 47.5 | 20.6 | 23.2 | 231.3 | 4 | 2.5 | 28.7 | 0 | 0 |
| mono_Fire | 10 | 1 | 48.6 | 20.3 | 35.4 | 38.8 | 45.4 | 463.5 | 9 | 10.6 | 72 | 0 | 0.3 |
| mono_Fire | 20 | 0.78 | 116.6 | 77.8 | 20.4 | 141.5 | 153.6 | 1691.9 | 18 | 11.6 | 464 | 7.7 | 0.5 |
| mono_Fire | 30 | 0.2 | 461.7 | 298 | 6.7 | 171 | 208 | 3030.5 | 28 | 12.7 | 1998.7 | 45 | 2.7 |
| mono_Water | 5 | 1 | 16.7 | 11.3 | 43.6 | 19.9 | 22.9 | 281.8 | 4 | 6.4 | 9.3 | 0 | 0 |
| mono_Water | 10 | 1 | 52.9 | 15.3 | 26.7 | 34.4 | 40.2 | 511.9 | 9 | 19.3 | 36.6 | 0 | 1 |
| mono_Water | 20 | 0.33 | 297.5 | 98.2 | 22 | 152.8 | 163 | 2178.7 | 17.7 | 15 | 605.3 | 6.5 | 2.7 |
| mono_Water | 30 | 0.27 | 603.5 | 349 | 16 | 171 | 210.2 | 3859.7 | 28.8 | 11 | 2355.2 | 3.8 | 1 |
| offensive | 5 | 1 | 51.3 | 19.5 | 47.4 | 18.2 | 19.1 | 227.8 | 4 | 2.6 | 66.5 | 0.4 | 0 |
| offensive | 10 | 1 | 129.4 | 37.2 | 29.4 | 33.2 | 36.5 | 428.1 | 9 | 16.6 | 190.8 | 1.6 | 0.9 |
| offensive | 20 | 0.4 | 297.6 | 269 | 24.5 | 161.9 | 170 | 2112 | 17.9 | 12.4 | 1794.4 | 18.5 | 4.9 |
| offensive | 30 | 0.25 | 1054.4 | 904.2 | 21.6 | 171 | 209.8 | 4123.6 | 29 | 6.4 | 6230 | 27 | 0 |

### focus

| Strategy | Games | Win rate | Mean place | Mean waves | Min..max |
|---|---|---|---|---|---|
| defensive | 6 | 0.33 | 7.00 | 10.3 | 7..23 |
| offensive | 54 | 0.07 | 5.24 | 20.5 | 7..42 |

State by minute (means over players still alive; `alive` = fraction alive):

| Strategy | Min | alive | gold | income | lives | towers | levels | DPS | waves cleared | leaks | sent gold | bounty from sends | lives lost to sends |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| defensive | 5 | 1 | 11.3 | 10 | 41.2 | 27.7 | 29.7 | 351.6 | 4 | 8.8 | 0 | 6.7 | 7.3 |
| defensive | 10 | 0.33 | 16 | 10 | 35 | 68 | 72.5 | 873.2 | 9 | 11 | 0 | 6 | 7.5 |
| defensive | 20 | 0.2 | 73 | 10 | 27 | 171 | 180 | 2427 | 18 | 10 | 0 | 8 | 7 |
| defensive | 30 | 0 | - | - | - | - | - | - | - | - | - | - | - |
| offensive | 5 | 1 | 50.3 | 20 | 47.9 | 18.2 | 19.2 | 228.1 | 4 | 2.1 | 70 | 0 | 0 |
| offensive | 10 | 0.98 | 129.6 | 38.5 | 31.6 | 33.8 | 37 | 435.2 | 9 | 14.4 | 199.4 | 0 | 0 |
| offensive | 20 | 0.64 | 341.6 | 242.9 | 21 | 151.1 | 159 | 1969.4 | 17.9 | 14.4 | 1614.5 | 25.7 | 2.7 |
| offensive | 30 | 0.37 | 996.7 | 894.9 | 19.9 | 171 | 208.8 | 4085.4 | 28.8 | 8 | 6166.5 | 151.8 | 0.4 |

### allvs

| Strategy | Games | Win rate | Mean place | Mean waves | Min..max |
|---|---|---|---|---|---|
| offensive | 30 | 0.17 | 3.60 | 23.4 | 9..41 |
| offensive_all | 30 | 0.03 | 7.10 | 13.7 | 7..26 |

State by minute (means over players still alive; `alive` = fraction alive):

| Strategy | Min | alive | gold | income | lives | towers | levels | DPS | waves cleared | leaks | sent gold | bounty from sends | lives lost to sends |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| offensive | 5 | 1 | 50.8 | 20 | 47.9 | 18.2 | 19.2 | 228 | 4 | 2.1 | 70 | 0 | 0 |
| offensive | 10 | 1 | 125.5 | 37.8 | 30.4 | 32.8 | 36.1 | 424 | 9 | 15.6 | 194.8 | 4 | 0 |
| offensive | 20 | 0.76 | 355.6 | 236 | 21.1 | 153.7 | 161.1 | 1985.7 | 17.8 | 13.9 | 1565.8 | 38.8 | 0.7 |
| offensive | 30 | 0.47 | 983.4 | 860.3 | 12.4 | 171 | 207 | 3981.2 | 28.7 | 13.1 | 5922.9 | 175.3 | 3.1 |
| offensive_all | 5 | 1 | 106.2 | 10 | 46.2 | 18.6 | 18.8 | 228.8 | 4 | 3.8 | 0 | 0.8 | 0.8 |
| offensive_all | 10 | 0.83 | 162.8 | 25.1 | 27.4 | 30.5 | 32.8 | 388.5 | 9 | 18.6 | 105.8 | 3.6 | 1 |
| offensive_all | 20 | 0.28 | 336.7 | 181.4 | 11.9 | 124.7 | 131 | 1604.3 | 17.4 | 21 | 1169.6 | 28 | 3.7 |
| offensive_all | 30 | 0 | - | - | - | - | - | - | - | - | - | - | - |



### Monster value lab (lives taken per 100 gold, % of cost refunded to the defender as bounty)

Budget per test (gold): {'5': 150, '10': 400, '20': 1200, '30': 2500}

| Monster | m5 lives/100g | m5 bounty % | m10 lives/100g | m10 bounty % | m20 lives/100g | m20 bounty % | m30 lives/100g | m30 bounty % |
|---|---|---|---|---|---|---|---|---|
| grunt | 3.57 | 4.0 | 1.19 | 5.9 | 0.06 | 7.1 | 0.00 | 7.1 |
| runner | 3.33 | 4.3 | 1.11 | 5.9 | 0.06 | 7.1 | 0.00 | 7.1 |
| tank | 2.50 | 0.0 | 2.25 | 0.8 | 2.00 | 1.9 | 0.30 | 11.5 |
| swarm | 3.94 | 0.0 | -0.08 | 0.0 | 0.00 | 0.0 | 0.03 | 0.0 |
| armored | 3.11 | 0.9 | 2.99 | 1.0 | 2.33 | 3.1 | 0.00 | 13.3 |
| regenerator | 2.62 | 2.9 | 1.82 | 3.5 | 2.27 | 2.1 | 0.70 | 7.4 |
| healer | 1.48 | 6.2 | 0.37 | 8.3 | 1.94 | 1.9 | 0.24 | 9.3 |
| shield | 3.61 | 0.0 | 2.08 | 1.0 | 1.47 | 4.3 | 0.20 | 8.9 |
| splitter | 2.67 | 2.7 | 1.92 | 5.7 | 1.50 | 6.2 | 0.16 | 8.0 |
| fire_elemental | 2.12 | 1.8 | 1.65 | 0.0 | 1.56 | 2.3 | 0.53 | 6.8 |
| water_elemental | 2.12 | 1.8 | 1.65 | 1.0 | 1.62 | 2.3 | 0.12 | 10.2 |
| earth_elemental | 1.82 | 0.0 | 1.56 | 1.0 | 1.44 | 2.6 | 0.00 | 10.9 |
| air_elemental | 1.82 | 0.0 | 1.56 | 0.5 | 1.24 | 3.5 | 0.51 | 7.0 |
| berserker | 1.43 | 0.0 | 0.95 | 2.0 | 1.01 | 3.3 | 0.19 | 8.7 |
| crystal_beast | 1.43 | 0.0 | 1.31 | 0.0 | 1.31 | 0.9 | 0.25 | 8.6 |
| frost_beast | 2.14 | 0.0 | 1.19 | 0.0 | 1.37 | 1.8 | 0.67 | 4.6 |
| magma_beast | 1.43 | 0.0 | 1.19 | 0.0 | 1.49 | 0.0 | 0.84 | 0.6 |
| storm_beast | 2.86 | 0.0 | 1.19 | 0.0 | 1.25 | 1.3 | 0.81 | 3.6 |


## 5. Findings

Numbers below are from the final run (6 seeds per configuration, both seats in 2p; 45- and 60-minute
samples are empty because every match had ended by ~44 min — the post-30 wall works as intended).

1. **Survival target met.** A competent (efficient, Legendary-speed) pure defender survives
   **40.2 waves** solo (39–43); Normal AI 34, Easy/Beginner ~20. Before tuning: 6–7 waves.
2. **No dominant element in solo**: mono Fire 38.2, Water 38.7, Earth 38.3, Air 36.2 → spread 7 %
   (target ≤ 15 %); mixed builds 40.2 (+5 %), which rewards mixing without forcing it.
3. **Mono-element PvP is NOT balanced** (open risk). 2p mono round robin win rate: Air 0.78,
   Fire 0.58, Earth 0.42, Water 0.22. Cause found: Earth and Water lose their first ten minutes to
   *wave* leaks while the player is also saving gold for sends (Earth deals ×0.75 to Air Runners and
   overkills them with its 1.8 s cooldown; Water deals ×0.75 to Armored). Re-ordering unlocks (Runner
   2→4, Armored 4→5, Regenerator 7→4, Fire Elemental 11→6) lifted Earth from 0.17 to 0.42; trimming
   Fire's splash and buffing Water helped little. Mixed builds are unaffected. Next steps: playtest;
   options are a small Water base-damage buff (13 → 14) or giving Water a slightly wider early range.
4. **Build vs upgrade vs attack — all used, balanced play wins 1v1.** Core 2p round robin:
   balanced 0.71, defensive 0.42, offensive 0.38. Head-to-head: balanced beats defensive 0.67 and
   offensive 0.75; defensive vs offensive 0.50 — a mixed strategy is best and both pure strategies are
   viable but worse. Upgrades become the only defence sink once the 171-cell maze is full (~minute 20).
   An upgrade-share sweep (0–70 % of defence gold vs the 35 % default, run on an intermediate config)
   moved win rates within 0.50–0.75, i.e. no single build/upgrade ratio dominates.
5. **Attacks are mostly an economic weapon.** Even with sent HP ×10.5 at wave 20 and bursts timed with
   the wave, defenders lose only ~1–3 lives to sends per game in 2p (`livesLostToSent`), and almost
   all life loss is to waves and bosses. The attacker's gain is income: offensive income 872/wave at
   minute 30 vs 10 for the pure defender. Offence still loses because it under-builds early (lives 30
   at minute 10 vs 45). Sends only become lethal when many players focus one target (item 8).
6. **No dominant monster.** Monster lab (lives per 100 g, attack lands with the wave vs a balanced
   defender): best at minute 5 = Swarm 3.9 / Grunt 3.6 / Shield 3.6; minute 10 = Armored 3.0;
   minute 20 = Armored 2.3 / Regenerator 2.3 / Tank 2.0; minute 30 = Magma 0.84 / Storm 0.81 /
   Regenerator 0.70. Each phase has a different best buy and the top is within ~10–20 % of the next.
   Fixed on the way: Healer packs (aura stacking) and Regenerator/Magma (regen × hpMult) were
   dominant at every minute; Swarm swung from useless to a 12.6 lives/100 g rush. Income per gold is
   now flat (13–15 % for every monster), so no monster is the "income" pick.
7. **Bounty given to the defender** was 20–40 % of the attacker's spend (100 % bounty + cheap
   monsters). With `sentBountyFraction` 0.5 it is 0–13 % (highest for monsters that die late, e.g.
   Armored/Tank at minute 30); defenders gain ~100–360 gold from bounties over 30 minutes in 2p.
8. **Simultaneous attacks on one player are decisive**: 1 defender vs 9 offensive players (all
   target the weakest): the defender loses 7.3 lives to sends by minute 5 and places 7.0/10 on
   average, dying at wave ~10. Dog-piling is the main way sends kill. In normal 10p FFAs the AI's
   "weakest" targeting also piles on whoever falls behind first.
9. **2p vs 10p differ.** In 2p, balanced > defensive > offensive. In 10p FFA the pure defender is best
   (mean place 2.65, 55 % wins), balanced 5.95, offensive 7.20: every sender weakens its own board and
   becomes the "weakest" target of nine others, while bounty and attacks spread thin.
10. **"All opponents" does not scale income unfairly**: ALL charges per opponent and grants income per
    copy, so income per gold is identical to a single-target send; it only spreads damage. In 10p,
    5 ALL-senders vs 5 single-target senders: ALL places 7.10 vs 3.60 — ALL is strictly worse for
    offence (no concentration), which is fine (it is a convenience/harassment option).
11. **Runaway economy**: none that converts into a win. Offence reaches ~900 income/wave by minute
    30 (gold well below `maxGold`), but the post-30 wave wall kills everyone within ~10 waves, so
    income compounding has a hard horizon. If the owner wants long games, this is where a runaway
    would appear (income keeps compounding, defence spending is capped by board space + upgrade cost).
12. **Bosses** were the main life drain (Titan wave 10 = 5× the wave). At `bossHpScale` 0.5 a boss
    still costs strong players a few lives in the 20s–30s, which keeps them meaningful.


## 6. Risks

* **Sim ≠ game.** The port is faithful by construction and is checked by golden vectors, but the Luau
  Board/Match were never executed here; any divergence (e.g. table iteration order inside one tick)
  changes results. The lead should run the goldens and one Luau headless match vs the Python numbers.
* **Threshold dynamics.** Many outcomes flip at thresholds (a swarm rush, a healer pack, a boss that
  just leaks). Small value changes can move results a lot; the tables are means over 6 seeds — treat
  differences < 10 % as noise.
* **Scripted players.** Strategy conclusions depend on our AI's choices (template, burst rule,
  counter-sending). Humans will find better mazes and timings; expect real survival to spread wider.
* **Mono-element PvP** (see findings) is still lopsided.
* **Late sends are irrelevant**: after ~minute 25 a sent monster barely matters versus the waves, so the
  end game is "who survives the wall", decided by defence and accumulated income.

## 7. Open questions for the owner

1. Is "pure offence loses most games, balanced is best" the intended feel, or should a committed
   attacker win more often (e.g. +2–3 % income per send)?
2. Target band for a *competent* solo player: our efficient defender reaches ~40 waves, Normal AI ~33,
   Easy ~20. Should the wall start earlier (e.g. `hardGrowth` 1.3) so 40 is rare?
3. Accept that mono-element builds are weaker in PvP than mixed builds (they are fine solo)?
4. Should bosses be killable by mid-skill players (now `bossHpScale` 0.5) or remain the main life drain?
5. Is "everyone dog-piles the weakest" acceptable in 10-player games, or should targeting be
   discouraged (e.g. diminishing returns for repeated attacks on one target)?

## 8. Logic rule changes recommended (not implemented — outside this workstream)

1. **Sent monster HP should follow the wave curve**: `sentHpMult = Waves.hpMult(waveIndex) ×
   Economy.sentHpFraction` (e.g. 0.6) instead of the linear `1 + k·(w−1)`. The linear rule is either too
   strong early or irrelevant late; no single `k` fits both. This would keep attacks meaningful after
   minute 30.
2. **Heal aura should not stack across healers / should not heal other healers**, or be capped per target
   (`max heal per second per monster`). With stacking, healer value is quadratic in density, which is why
   the value had to be cut to 0.3 hp/s.
3. **Sent lane spacing** (`spawnSpacing × 0.5`, hard-coded) defines how packed attacks are; expose it as
   `Economy.sentSpawnSpacing` so it can be tuned (AoE vs single-target balance in PvP depends on it).
4. **Wave HP budget per primary monster** uses only `hp`, ignoring armour/regen/shield, so waves of
   armoured or healing monsters are effectively stronger; consider an "effective hp" weight per monster.
5. Expose `AITemplates` through `Config/init.luau` (`Config.AITemplates`).
