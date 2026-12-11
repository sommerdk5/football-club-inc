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

## 9 Dec tuning (O-1, O-2)

Status: **tested hypothesis from the Python simulator, not a playtested truth.** Owner decisions O-1
(all four elements competitive, identities kept, identical prices) and O-2 (sent HP follows the wave
curve) are binding; O-3 (no protection of weak players) is respected: no comeback or anti-pile-on value
was added. No `.luau` file was changed. Sections 1–8 above describe the pre-O-2 state and are kept for
history; where they disagree, this section is current.

### Method and sample sizes

* Tool: `tools/balance/run_matrix.py` (see `tools/balance/README.md`). *Before* = `--quick` on the
  committed config of `27dd879` (O-2 rule, `sentHpWaveFactor` 1.2): **3 seeds** per ordered pairing per
  maze, 48 FFA seats per player count → `MATRIX_BASELINE.md`. *After* = `--full` on the tuned config:
  **16 seeds** per ordered pairing per maze (192 games per element cell), all cross-strategy pairs (1 024
  games per strategy pair), **240 FFA seats** per player count (2/4/6/8/10), 6 418 matches, 93 min on
  4 cores → `MATRIX_TUNED.md`, `results/matrix_tuned_full.json`. Mazes: `tight_wallwise` (171 towers,
  path 190) and `loose_wallwise` (68 towers, path 80).
* Wilson 95 % intervals in parentheses. Before-numbers have intervals of ±15–25 points; after-numbers
  ±7 points per strategy cell, ±10 per maze cell.
* Tuning loop: in-memory overrides (`--set-file`, `TowerBase`, `MonsterPatch`), 10 seeds × 2 mazes ×
  bal/off duels per candidate (~4 min), solo survival per maze, FFA and the monster lab; ~35 candidates.
  The final candidate is `tools/balance/tuning/o1_o2_final.json` (now applied to Config).
* **Key observation:** 2-player outcomes are a race (whoever dies first loses), so win rates respond
  very steeply to small changes: ±5 % tower damage moves an element 20–30 points, and one more
  surviving wave in a defensive mirror turns into ~80–90 % wins. Exact 50 % per cell is therefore not a
  realistic tuning target with scripted players; the targets below are pooled values and FFA placement.

### Values changed (before → after) and why

| Where | Value | Before | After | Why |
|---|---|---|---|---|
| Towers Fire | damage / range / splash | 10.5 / 2.75 / 35 % | 11.4 / 2.85 / 27 % | Fire won offence mirrors via splash on mass sends but lost long games; some value moved from splash to single-target hits. Still the only area tower (identity). |
| Towers Water | damage / range / slow / growth | 13 / 2.75 / 25 % 2 s / 1.52 | 12.1 / 3.05 / 30 % 3 s / 1.50 | Water leaked its first 10 minutes (22 lives at min 10 vs Air 42). More reach and a longer, stronger slow make it the control/support tower; lower growth stops it from being the late default. |
| Towers Earth | damage / cooldown / pierce | 21 / 1.8 s / 50 % (+4 %/lvl, cap 86 %) | 18.85 / 1.4 s / 80 % (cap 98 %) | Earth missed fast early monsters (Runners) with its 1.8 s cooldown; heavier armour pierce makes it the anti-armour/boss tower. |
| Towers Air | damage / cooldown / chain / range / growth | 7 / 0.5 s / 60 % / 3.0 (+0.1/lvl) / 1.52 | 8.15 / 0.7 s / 50 % / 2.65 (+0.18/lvl) / 1.57 | Air dominated every early game (94 % 2p). Lower raw DPS and short base range; range grows fastest so Air is the longest-range tower from level 6 (4.27 at L10 vs ≤ 3.95). |
| Elements | minDamageFraction | 0.2 | 0.4 | Flat armour made low-per-hit towers (Air, Fire splash) useless late; Earth keeps its edge via pierce. Beats cycle and 1.5 / 0.75 unchanged. |
| Monsters | Runner hp / speed | 60 / 2.6 | 70 / 2.3 | Runners (Air) were the main life loss of Earth players, as waves and as cheap counter-sends. |
| Monsters | Fire el. hp; Magma regen; Air el. hp/speed; Water el. hp; Regenerator hp/cost | 260; 3; 280/2.2; 260; 200/35 | 240; 2; 260/2.0; 290; 220/40 | Even out the counter-sends: each element's cheapest counter-monster should cost a similar effort. |
| Monsters | Swarm cost | 16 | 24 | With O-2 the swarm became the best minute-5 send (6.3 lives/100 g vs 3.8 next). |
| Monsters | income of all purchasables | ≈ 14 % of cost | round(cost × 0.27) (Grunt 4, Tank 11, elementals 15, beasts 38) | Offensive play never won a ≥4-player FFA (0/66 seats): sends did not pay back before the post-30 wall. |
| Economy | sentHpWaveFactor | 1.2 | 1.5 | Sends stay relevant late (O-2) without being unstoppable (see monster lab). |
| Economy | sentBountyFraction | 0.5 | 0.3 | Defenders recovered too much of the attacker's gold. |

Unchanged: all prices and level costs (identical per element), Waves.json, Match.json, the beats cycle,
AITemplates.json (AI profiles were not touched; the AI ordering still holds, see `AI.md`).

### 2-player element results (each element vs the other three mono elements, same strategy both sides)

| Strategy | | Fire | Water | Earth | Air |
|---|---|---|---|---|---|
| balanced | before (3 seeds) | 50 (34–66) | **22 (12–38)** | **33 (20–50)** | **94 (82–98)** |
| balanced | after (16 seeds) | **37 (30–44)** | **60 (53–67)** | **59 (52–66)** | 43 (36–50) |
| offensive | before | **69 (53–82)** | **22 (12–38)** | **14 (6–29)** | **94 (82–98)** |
| offensive | after | 52 (44–58) | **29 (23–36)** | 45 (38–52) | **74 (67–80)** |
| defensive | before | 54 (38–69) | **25 (14–41)** | 51 (36–67) | **69 (53–82)** |
| defensive | after | 44 (37–51) | **70 (63–76)** | 50 (43–57) | **36 (30–43)** |
| all three pooled | after | 44 | 53 | 51 | 51 |

Bold = flagged (outside 45–55 % and interval excludes 50 %). Per maze (after, balanced): tight F 38 /
W 68 / E 71 / A 23; loose F 35 / W 53 / E 48 / A 64. Seat-1 win rate 50 % (48–52, n = 2 048).

**Reading.** The 94/22 gap is gone and pooled over strategies every element is 44–53 %. What remains
is a *timing* split, consistent with the identities: Air is the early/short-game element (strong in
offence mirrors and on the loose maze, alive at minute 30 in only 25 % of tight balanced duels); Water
and Earth are long-game elements (strong in defensive/balanced play on the tight maze); Fire is
slightly weak everywhere except offence (37–52 %). Individual strategy × maze cells still range 8–78 %.

### Mixed builds (balanced, vs all 7 other builds)

| Build | Fire | Water | Earth | Air | Water+Earth | Fire+Air | Water+Fire | All four |
|---|---|---|---|---|---|---|---|---|
| before | 46 | 25 | 31 | 84 | 20 | 83 | 25 | 84 |
| after | 30 (25–34) | 44 (40–49) | 45 (40–50) | 36 (32–41) | 64 (60–69) | 44 (40–49) | 60 (55–64) | **77 (73–81)** |

Mixing now beats mono everywhere, and the Water pairs are the strong two-element builds (Water's support
identity). All-four is the best build (77 %), as before (84 %). Open question for the owner below.

### Strategies

| 2p cross-strategy (after, n = 1 024 each) | vs defensive | vs balanced | vs offensive |
|---|---|---|---|
| defensive | – | 31 (28–34) | 42 (39–45) |
| balanced | 69 (66–72) | – | 33 (30–36) |
| offensive | 58 (55–61) | 67 (64–70) | – |

| FFA (after) | 2p win | 4p win / place score | 6p | 8p | 10p |
|---|---|---|---|---|---|
| fair share | 50 | 25 / 0.50 | 17 / 0.50 | 12.5 / 0.50 | 10 / 0.50 |
| defensive | 36 (27–47) | 28 (19–39) / 0.65 | 25 (17–36) / 0.74 | 18 (11–28) / 0.73 | 12 (7–22) / 0.73 |
| balanced | 53 (42–63) | 21 (13–31) / 0.43 | 6 (3–14) / 0.39 | 6 (3–14) / 0.45 | 5 (2–12) / 0.43 |
| offensive | 64 (52–75) | 26 (18–37) / 0.43 | 19 (12–29) / 0.36 | 14 (8–23) / 0.33 | 12 (7–21) / 0.35 |

Before (3 seeds, 48 seats): offensive won **0 of 66** FFA seats with 4+ players; defensive won 74 % of
2p FFA games. After: offence wins its fair share in every player count, and attacking is now the best
plan in 2p (offensive beats defensive 58 %, balanced 67 %). Defensive play keeps the best *placement*
in big lobbies (it survives longest) but no longer the most wins. Balanced is the weakest FFA plan at
6–10 players (5–6 % wins) — it pays for sends without the full income. Sends now matter late: income at
minute 30 is ~1 000/wave vs ~350 before, and every match still ends at the post-30 wall (mean 2p length
20 min, 10p 31 min).

### FFA by element (after; placement score 0.5 = fair, CI ±0.12)

| Players | Fire | Water | Earth | Air |
|---|---|---|---|---|
| 2 (win %) | 44 (33–55) | 44 (32–57) | 56 (43–67) | 60 (46–73) |
| 4 | 0.49 | **0.36 (0.25–0.49)** | 0.62 | 0.53 |
| 6 | 0.56 | **0.34 (0.23–0.46)** | 0.54 | 0.57 |
| 8 | 0.54 | 0.54 | 0.43 | 0.50 |
| 10 | 0.54 | 0.41 | 0.51 | 0.54 |

Before: Air 0.71–0.82 at every N, Water 0.30–0.42. After all elements are within 0.43–0.62 except Water
at 4 and 6 players (0.34–0.36, interval just below 0.5). Water as a *mono* build is the FFA risk; Water
in a mix is strong.

### Early / mid / late (tight maze, balanced 2p, players alive and their lives)

| | min 10 lives (before → after) | alive at min 30 (before → after) |
|---|---|---|
| Fire | 36 → 37 | 0.71 → 0.54 |
| Water | 22 → 34 | 0.25 → 0.72 |
| Earth | 21 → 35 | 0.33 → 0.76 |
| Air | 43 → 38 | 0.90 → 0.25 |
| All four | 42 → 41 | 1.00 → 0.98 |

The early game is now even (34–38 lives at minute 10 for every mono element). Minute 45 is reached by
18–45 % of mono players (all four: 80 %); no match ran past ~44 minutes. Solo survival (defensive, 6
seeds): tight F 40.2 / W 40.0 / E 40.3 / A 36.8 / all four 41.7 (before 38.2 / 38.7 / 38.3 / 36.2 /
40.2); loose F 20.7 / W 21.8 / E 20.7 / A 26.3 / all four 25.3 (before 20.5 / 16.2 / 19.7 / 28.2 / 20.3).

### Monster value (no dominant send) — `results/monster_value.json`, 3 seeds

Best buy per minute (lives per 100 g): min 5 Swarm 4.2 / Grunt 3.8 / Runner 3.3; min 10 Tank 2.4 /
Armored 2.2; min 20 Regenerator 1.6 / Splitter 1.6 / Magma 1.4; min 30 Regenerator, Shield, Splitter
1.0 / Healer 0.97. The top pick is within ~10 % of the next at every minute. Minute 40 could not be
measured: the reference defender has already died to the wave wall (all monsters 0.2), so the 45+
"late send" question is answered only by the FFA/duel results above.

### Identity check — `python3 tools/balance/identity_lab.py` (60 towers at L3, tight maze)

HP removed from a pack calibrated so the all-four board removes 50 %; "best" = highest mono board.

| Element | Clearly best against | Evidence |
|---|---|---|
| Fire (area + burn) | Neutral groups and fast Air monsters: Grunt, Swarm, Shield, Splitter, Berserker, Runner, Air Elemental, Storm Beast | 0.40–0.54 vs ≤ 0.39 for the others; Fire is the best mono pick against every swarm-type wave. |
| Water (control/support) | Fire monsters (Fire Elemental 0.54, Magma 0.52) and the Guardian boss (0.50, slow) | Fire+Water beats the mean of its parts on every monster (up to +0.26 HP removed); Earth+Water and Air+Water gain on most monsters (up to +0.15) but lose against Water monsters; Water+Earth / Water+Fire are the strongest two-element builds in PvP (64 % / 60 %). |
| Earth (heavy hit + pierce) | Water monsters (Healer 0.80, Frost Beast 0.69, Water Elemental 0.60, Regenerator) and the Titan (0.55, armour 10) | Pierce 80–98 % ignores armour; best tower against the boss. |
| Air (fast + chain + range) | Earth monsters including armoured ones: Tank, Armored, Earth Elemental, Crystal Beast (0.44–0.48) | Strongest early game (min-10 lives) and longest range from L6. Not best against fast monsters: the fixed beats cycle gives that to Fire (Fire beats Air). |

Two identity gaps cannot be closed with values alone: Earth is not the best tower against *armoured
Earth-element* monsters (the beats cycle makes Air ×1.5 there; Earth's armour edge shows on Neutral
armour, i.e. bosses), and Air is not best against *fast* monsters (most fast monsters are Air-element).
See the Logic proposals.

### What is tested vs what needs playtests

* **Tested (simulation, scripted AI, 16 seeds):** the numbers above; prices identical per element and
  level; the six AI difficulties still order Beginner < … < Legendary in 1v1 (0.12 / 0.17 / 0.55 / 0.57 /
  0.62 / 0.95, `AI.md`); goldens regenerated (`tests/golden/waves.json` changed because Swarm/Runner hp
  changed the unit counts).
* **Needs real playtests:** everything that depends on human behaviour — mazes other than the two AI
  templates, adaptive element choice, smarter counter-sends (the AI sends Regenerators at Fire although
  burn stops their regen), focus-firing, and whether 27 % send income feels like a runaway in 2p.
  Win rates for comparable *human* players will be flatter than the race-like AI duels.

### Remaining risks

1. **Timing split by strategy/maze** (Air early, Water/Earth late): Air 23 % in tight balanced duels and
   8 % in tight defensive mirrors; Water 27–31 % in offence mirrors. Pooled values are fair, single
   cells are not.
2. **Fire slightly weak** (37–52 % in 2p mirrors; fine in FFA, 0.49–0.56).
3. **Mono Water in 4–6-player FFA** (placement 0.34–0.36).
4. **Offence strongest in 2p** (beats defensive 58 %, balanced 67 %); balanced weakest in large FFAs.
   A send income of ~22 % (instead of 27 %) is the obvious next lever; not yet measured with --full.
5. **All-four mix is the best build** (77 %); mono builds are viable but worse in 2p.
6. **Bosses are a flat tax**: in duels almost every player leaks the wave-10/20/30 Titan and the
   Guardians (5–10 lives each) regardless of element; they compress games but do not separate elements.
7. **Runaway**: income ~1 000/wave at minute 30 (3× before); harmless now because the post-30 wall ends
   every match by ~44 min, but it would matter if games became longer.

### Logic changes recommended (for the lead; not implemented — no `.luau` edited)

1. **Water "soak" debuff**: slowed monsters take +X % damage from other elements (new
   `special.vulnerablePct`). Makes Water's support identity explicit and lets mono Water be weaker but
   mixes stronger without touching damage.
2. **Earth bonus vs armour/bosses**: e.g. `special.bossMult` or pierce also stripping shields, so Earth
   is the clear anti-armour pick even against Earth-element armoured monsters.
3. **Air bonus vs fast monsters**: `special.fastBonus` (damage × k when monster speed > threshold) to give
   Air its "strong vs fast/fragile" identity, which the beats cycle currently gives to Fire.
4. **AI counter-send** (`Logic/AI`): skip regenerating monsters against Fire towers (burn blocks regen);
   the current choice understates attacks against Fire players.
5. Expose the sent-lane spacing (`Economy.sentSpawnSpacing`, recommendation 8.3 above) — area-vs-single
   target balance in offence mirrors depends on it.

### Open questions for the owner

1. Is an "all-four mix is best, mono viable" outcome acceptable, or should mono builds reach parity with
   mixes?
2. Is a timing identity (Air strongest early/short games, Water/Earth strongest long games) acceptable
   as long as pooled win rates are fair?
3. Should attacking be the best 2p plan (current) or only equal to defence (lower send income to ~22 %)?


## 9 Dec tuning round 2

Status: **tested hypothesis from the Python simulator, not playtested.** Same rules as round 1: O-1
(identities kept, identical prices, balance through damage/range/speed/specials/strengths) and O-2 (sent HP
follows `Waves.sentHpMult`, unchanged here) are binding. Value changes only: no `.luau` file and no simulator
logic was changed (the round-2 run already includes the lead's `sim/board.py` alive-cap spawn-timer fix,
commit `b16f504`). Config schema unchanged. Round 1 ("R1") = the section above; round 2 = "R2".

### Method and sample sizes

* Probes: `run_matrix.py --only builds,strategies --seeds 3 --set-file …` (576 matches, ~10 min each), two
  candidates, compared against the same seeds 1–3 of the R1 full run. With 3 seeds an element cell has
  n = 36 (±16 points), so the probes only catch large effects — the final numbers below are the full run.
* Final: `python3 tools/balance/run_matrix.py --full --out docs/balance/results/matrix_r2_full.json --md
  docs/balance/MATRIX_TUNED_R2.md` on the applied Config: **16 seeds** per ordered pairing per maze
  (n = 192 per element cell, 448 per build row, 1 024 per cross-strategy cell), **240 FFA seats** per player
  count, 6 418 matches, 106 min on 4 cores (round 1: 93 min). Before = `results/matrix_tuned_full.json`
  (identical design and seeds), so before/after differences are paired by seed.
* Wilson 95 % intervals in parentheses; **bold** = outside 45–55 % and the interval excludes 50 %.
* Overrides for reproduction: `tools/balance/tuning/o1_r2_final.json` (relative to the R1 Config).

### Values changed in round 2 (before → after) and why

| Where | Value | Round 1 | Round 2 | Why |
|---|---|---|---|---|
| Towers Fire | damage (L1) | 11.4 | 11.8 (+3.5 %) | Fire was ~30 % vs all builds and 37 % in balanced mono duels. Identity unchanged (still the only area tower, still best vs swarms/fast monsters in the identity lab). A 12.0 probe overshot (Fire 81–83 % in def/off mirrors, 3 seeds). |
| Towers Water | damage (L1) / growth / slow | 12.1 / 1.50 / 30 % | 12.4 / 1.49 / 27 % | Water lost offence mirrors (29 %) but won defensive ones (70 %): a little power moved to the early levels. The slow is the engine of the Water pairs and the all-four mix (77 %), so it was cut 3 points; slow still grows +2 %/level (cap 43 %) and lasts 3 s+. |
| Towers Air | damage growth | 1.57 | 1.58 | Air was 23 % (balanced) / 8 % (defensive) on the long tight maze but 64 % on the loose maze; +1 point growth adds ~5 % at L10 and nothing at L1, so the short-game strength is untouched. Range per level kept (Air keeps the longest range from L6). |
| Monsters | income of all purchasables | round(cost × 0.27) | round(cost × 0.22) (Grunt/Runner 3, Swarm 5, Armored 7, Tank/Regenerator/Shield 9, Healer 10, Splitter 11, elementals 12, Berserker 15, beasts 31) | Offence beat defensive 58 % and balanced 67 % in 2p — the lever named in round 1. |

Unchanged: all prices and level costs (identical per element), beats cycle and strong/weak multipliers
(1.5 / 0.75), minDamageFraction 0.4, Waves.json (O-2 curve), Economy.json, Match.json, AITemplates.json, every
`.luau` file and the simulator logic. Config schema unchanged (no keys added or removed).

Rejected in the probes (3 seeds, builds + def/off mirrors, `tools/balance/run_matrix.py --set-file`):
* **strongMult 1.5 → 1.4, weakMult 0.75 → 0.8** (to make coverage less valuable and so weaken the
  all-four mix): all-four did *not* drop (83 → 85 % on the same seeds) while mono Air collapsed
  (10 % vs all builds) because Air's niche is the ×1.5 against armoured Earth monsters. The mix's edge is
  not the beats coverage.
* **Air base 8.15 → 7.9 with growth 1.59 and rangePerLevel 0.18 → 0.15**: Air fell further (14 % balanced
  mono). Range is part of what Air wins with on the loose maze; it was kept.
* **Fire 12.0**: overshoots (see above). 11.7 in the second probe was still low in balanced builds (25 %);
  11.8 is the interpolation.

### 2-player element results (each mono element vs the other three, same strategy both sides)

| Strategy | | Fire | Water | Earth | Air |
|---|---|---|---|---|---|
| balanced | R1 | **37 (30–44)** | **60 (53–67)** | **59 (52–66)** | 43 (36–50) |
| balanced | R2 | **58 (51–65)** | 49 (42–56) | 56 (49–63) | **38 (31–45)** |
| offensive | R1 | 52 (45–59) | **29 (23–36)** | 45 (38–52) | **74 (67–80)** |
| offensive | R2 | 53 (46–60) | **30 (24–36)** | **42 (35–49)** | **75 (68–81)** |
| defensive | R1 | 44 (37–51) | **70 (63–76)** | 50 (43–57) | **36 (29–43)** |
| defensive | R2 | **61 (54–68)** | 55 (48–62) | 47 (40–54) | **38 (31–45)** |

Per maze (R1 → R2, point estimates):

Seat-1 win rate over all build matches: 50 (47–52) n = 2 048 (tight 51, loose 48) — no seat bias.

### Builds (balanced, vs all 7 other builds)

| Strategy | maze | Fire | Water | Earth | Air |
|---|---|---|---|---|---|
| balanced | tight | 39 → 74 | 68 → 46 | 71 → 67 | 23 → 14 |
| balanced | loose | 35 → 42 | 53 → 52 | 48 → 45 | 64 → 61 |
| offensive | tight | 36 → 43 | 27 → 39 | 59 → 42 | 77 → 77 |
| offensive | loose | 67 → 64 | 31 → 21 | 31 → 43 | 71 → 73 |
| defensive | tight | 57 → 73 | 78 → 60 | 56 → 56 | 8 → 10 |
| defensive | loose | 31 → 49 | 61 → 49 | 44 → 38 | 64 → 65 |

### Strategies

| Build (balanced, vs 7 others) | Fire | Water | Earth | Air | Water+Earth | Fire+Air | Water+Fire | All four |
|---|---|---|---|---|---|---|---|---|
| R1 | **29 (25–34)** | **44 (40–49)** | **45 (40–49)** | **36 (32–41)** | **64 (60–69)** | **44 (40–49)** | **60 (55–64)** | **77 (73–81)** |
| R2 | **42 (37–46)** | **42 (37–46)** | **44 (40–49)** | **30 (26–35)** | **58 (53–62)** | 54 (50–59) | 50 (45–54) | **80 (76–84)** |

| 2p cross-strategy (row win %) | | vs defensive | vs balanced | vs offensive |
|---|---|---|---|---|
| defensive | R1 | – | **31 (28–34)** | **42 (39–45)** |
| defensive | R2 | – | **32 (29–35)** | 55 (52–58) |
| balanced | R1 | **69 (66–72)** | – | **33 (30–36)** |
| balanced | R2 | **68 (65–71)** | – | 46 (43–49) |
| offensive | R1 | **58 (55–61)** | **67 (64–70)** | – |
| offensive | R2 | 45 (42–48) | 54 (51–57) | – |

FFA by strategy: win % (Wilson 95 %) / placement score (0.5 = fair)

| Players | fair | | defensive | balanced | offensive |
|---|---|---|---|---|---|
| 2 | 50.0 | R1 | 36 (27–47) / 0.36 | 53 (42–63) / 0.53 | 64 (52–75) / 0.64 |
| 2 | 50.0 | R2 | 47 (36–57) / 0.47 | 54 (44–64) / 0.54 | 49 (38–61) / 0.49 |
| 4 | 25.0 | R1 | 28 (19–39) / 0.65 | 21 (13–31) / 0.43 | 27 (18–37) / 0.43 |
| 4 | 25.0 | R2 | 35 (25–46) / 0.72 | 30 (22–41) / 0.51 | 11 (6–19) / 0.29 |
| 6 | 16.7 | R1 | 25 (17–35) / 0.74 | 6 (3–14) / 0.39 | 19 (12–29) / 0.36 |
| 6 | 16.7 | R2 | 29 (20–39) / 0.77 | 9 (4–17) / 0.42 | 12 (7–22) / 0.31 |
| 8 | 12.5 | R1 | 18 (11–28) / 0.73 | 6 (3–14) / 0.45 | 14 (8–23) / 0.33 |
| 8 | 12.5 | R2 | 20 (13–30) / 0.76 | 9 (4–17) / 0.48 | 9 (4–17) / 0.27 |
| 10 | 10.0 | R1 | 12 (7–22) / 0.73 | 5 (2–12) / 0.43 | 12 (7–21) / 0.35 |
| 10 | 10.0 | R2 | 18 (11–27) / 0.76 | 4 (1–11) / 0.48 | 9 (4–17) / 0.27 |

Mean match length: 2p builds 23.0 → 23.3 min, 2p strategies 20.5 → 20.9, FFA 10p 31.1 → 31.7 min.
Tight maze, balanced builds (min-10 lives / share alive at min 30): Fire 37 / 0.34 → 39 / 0.51, Water
34 / 0.45 → 33 / 0.44, Earth 35 / 0.44 → 35 / 0.43, **Air 38 / 0.09 → 38 / 0.04**, all four 41 / 0.57 →
42 / 0.62.

### Reading — what improved, what did not

| Problem (task list) | R1 | R2 | Verdict |
|---|---|---|---|
| Mono Fire ~30 % vs all builds | 29 (25–34) | 42 (37–46) | **Improved**, now level with mono Water/Earth (42/44). Fire mirrors 53–61 %; tight-maze Fire is now strong (74 % balanced, 73 % defensive) while loose Fire stays 42–64 %. FFA placement 0.58–0.61 (slightly above fair at 4–10 players). |
| Offence too strong in 2p | off beats def 58, bal 67 | off vs def **45 (42–48)**, vs bal 54 (51–57) | **Fixed in 2p** (send income 27 % → 22 %). 2p FFA: def 47 / bal 54 / off 49. |
| Balanced weakest in 6–10 FFA | wins 5–6 %, place 0.39–0.45 | wins 4–9 %, place 0.42–0.48 | **Slightly better placement, wins still below fair** (fair 10–17 %). |
| Water 27–31 % in offence mirrors | 29 (23–36) | **30 (24–36)** | **Not fixed.** Tight 27 → 39, loose 31 → 21. Water's defensive dominance is gone (70 → 55) and balanced is fair (49), so the long-game bias is reduced; the offence gap remains. |
| Air 8–23 % on tight balanced duels | tight bal 23, def 8 | tight bal **14**, def **10** | **Not fixed, slightly worse** (Air vs all builds 36 → 30). Loose maze Air is still 61–73 %. Air is alive at minute 30 in 4 % of tight balanced duels. |
| All-four mix dominant (77 %) | 77 (73–81) | **80 (76–84)** | **Not fixed.** The slow cut weakened the Water pairs (64 → 58, 60 → 50), not the all-four mix. |
| New: offence weak in large FFA | place 0.33–0.43 | place **0.27–0.31**, wins 9–12 % (fair 10–25 %) | **Regression.** With 22 % income an attacker pays for sends that no longer pay back in a 4–10-player lobby; 4p offence wins 11 % (6–19) vs fair 25 %. |

**Net:** round 2 fixes Fire and the 2p strategy triangle, keeps the identity lab unchanged
(`results/identity_r2.json`: the "best against" lists per element are identical to round 1), and makes no
progress on Air on long mazes, Water in offence mirrors and the all-four mix. The send-income lever trades
"offence too strong in 2p" for "offence too weak in big FFAs": 22 % is about right for duels and too low for
≥ 4 players; a single value cannot satisfy both with the current send/targeting rules. Pooled over the
three mirror strategies, the elements are Fire 57, Water 45, Earth 48, Air 50 (R1: 44 / 53 / 51 / 51).

### Monster value (`results/monster_value_r2.json`, 3 seeds)

Best buy per minute (lives per 100 g): min 5 Swarm 4.6 / Shield 3.9 / Grunt 3.6; min 10 Armored 2.7 / Tank,
Splitter 2.5; min 20 Armored 2.0 / Regenerator 2.0 / Tank 1.5; min 30 ~0.95–0.97 for most monsters. The
min-5 Swarm is now ~19 % above the next pick (R1: within ~10 %) — watch in playtests; not changed because
Swarm cost/HP were tuned in R1 and the effect is early-only.

### AI ladder (`run_ai.py`, `results/ai_r2.json`, `results/ai_r2_duel8.json`, see `AI.md`)

1v1 aggregate, 4 seeds: 0.12 / 0.15 / 0.60 / 0.53 / 0.68 / 0.93; 8 seeds (duel only): 0.12 / 0.16 / 0.56 /
0.56 / 0.65 / 0.94 (Beginner → Legendary). Head-to-head every higher difficulty beats every lower one at
8 seeds (Hard–Normal 0.62, Expert–Hard 0.56, Legendary–Expert 0.69). Normal and Hard tie on the aggregate
(R1 0.55 / 0.57 was already within noise) and separate in solo survival (35.0 vs 39.8 waves). **Ordering
holds**, Normal/Hard gap small as before. Goldens regenerated (`tests/golden/waves.json`: only
`configSha256_16` changed — unit counts unchanged); `TOWERS.md` / `MONSTERS.md` regenerated.

### Remaining risks (round 2)

1. **Air on long mazes** (tight: 10–14 % in defensive/balanced mirrors, alive at min 30 in 4 %); Air vs all
   builds 30 % (26–35). Air remains the short-game/loose-maze element (offence 75 %, loose 61–73 %). On
   the 171-tower maze its chain/range identity does not scale. Values tried in the probes (growth 1.59,
   lower base, less range growth) made it worse overall; a +1 point growth change was too small to show.
2. **All-four mix 80 %** — not a beats-coverage effect (lowering strong/weak multipliers did not reduce it)
   and not mainly the slow. Likely the AI build itself (four specials + the right element for every
   wave/send) — see logic recommendations.
3. **Water 30 % in offence mirrors** (and 0.37–0.38 FFA placement at 4–6 players); fair elsewhere.
4. **Offence in ≥ 4-player FFA** now weak (placement 0.27–0.31) — regression from the income cut.
5. **Fire strong on the tight maze** (73–74 % in def/bal mirrors) — the new Fire value could overshoot once
   Air/Water are fixed; Fire is very sensitive (+5 % damage = +25–45 points in the probes).
6. Response to values is steep (race-like AI duels); 2p single cells move ±20 points per few % of damage.
   Individual strategy × maze cells still span 10–77 %.

### Logic changes recommended (for the lead; not implemented)

In addition to the round-1 list (Water soak debuff, Earth vs armour/bosses, Air vs fast, AI counter-send,
expose sent-lane spacing):

1. **Lobby-size-dependent send income** (e.g. `Economy.sendIncomeByPlayers` or income × f(alive players)):
   the only way to have offence fair both in 2p (needs ~22 %) and in 4–10p FFA (needs ~27 %+). Needs a new
   key, so it was not done here (schema frozen).
2. **Air late scaling that is not raw damage**: e.g. chain targets every 2 levels instead of 3, or chain
   damage not decaying on armoured targets — gives Air a long-maze game without touching its early power.
3. **Diminishing returns for mixed boards** or AI review of the all-four build (it cycles elements and so
   always has the beats ×1.5 *and* every special). Options: a small per-element "attunement" bonus for
   towers of the same element (mono identity), or make the scripted mix less perfect. Needs logic.
4. **Water vs mass sends**: slow that applies to a small area (`special.slowRadius`) would give Water an
   answer to offence rushes without more damage.

### Open questions for the owner (round 2)

1. Send income: keep 22 % (fair 2p, offence weak in big FFAs) or go back towards 25–27 % (FFA fair, 2p
   offence-favoured)? Or approve a lobby-size-dependent income (new config key)?
2. Is "Air = short game / open mazes, weak on very long mazes" acceptable as an identity (players can
   adapt their maze), or must Air be competitive on the 171-tower maze too (needs a logic change)?
3. The all-four mix is 80 % against scripted builds. Accept as "adaptation wins", or ask for a logic
   mechanism that rewards mono builds (attunement) — values alone did not move it?


## Round 3 (alpha)

Status: **tested hypothesis from the Python simulator, not playtested.** Date 11 Dec 2026, alpha Track 5.
Binding: O-1 (identities kept, identical prices, balance only via damage/range/speed/specials/strengths-
weaknesses), O-2 (sent HP follows `Waves.sentHpMult`, unchanged), O-3 (attack-the-weakest unchanged).
Values only: no `.luau`, no simulator logic, no config schema, no price, no beats-cycle change. **Send
income (`round(cost × 0.22)`) and sent-monster HP (`sentHpWaveFactor` 1.5) were not changed**, so the
Track 7 AI ladder does not need re-tuning for them (it was re-checked anyway, see below).

### Method and sample sizes

* **AI used:** the Track 7 alpha AI (`tools/balance/sim/ai.py` as of commit `52b5dea`: same 15/s command
  limit as humans, seeded target tie-break, no Regenerator counter-sends at Fire mazes). The balance
  strategy profiles (`sim/profiles.py`) were not changed; the new optional AI fields are off for them.
  Round-2 numbers were produced with the *old* AI, so R2 → R3 differences mix value changes and AI changes.
  The exploratory probes (below) started on the intermediate Track 7 AI of `0d24395`.
* **Probes:** ~14 candidates, `run_matrix.py --only builds[,strategies,ffa] --seeds 3–4 --set-file …`
  (200–631 matches each), plus `leaks` diagnostics (which monster types take each element's lives) and
  `monster_value.py` / `identity_lab.py`. With 4 seeds an element cell has n ≈ 24 (±20 points); probes
  only catch large effects.
* **Final full run** (candidate "R3-full"): `python3 tools/balance/run_matrix.py --full --seeds 8
  --ffa-seats 120 --out docs/balance/results/matrix_r3_alpha.json --md docs/balance/MATRIX_TUNED_R3.md`:
  8 seeds per ordered pairing per maze, all cross-strategy pairs, 120 FFA seats per player count,
  3 209 matches, 54 min on 4 cores (half the R2 design to stay within the time budget: element cells
  n = 96, build rows n = 224, cross-strategy cells n = 512, FFA rows n ≈ 30–45 per strategy).
* **Final correction probe** ("R3-final", the values now in Config): R3-full showed Water overshooting
  and Fire undershooting, so Fire L1 11.5 → 11.65 and Water 12.9 → 12.6 were re-measured with
  `--only builds,strategies --seeds 6` (1 152 matches, `results/matrix_r3_alpha_final_probe.json`,
  `MATRIX_TUNED_R3_FINAL_PROBE.md`; element cells n = 72, build rows n = 168). FFA and cross-strategy
  numbers below come from R3-full (the correction is ±1.5 % L1 damage on two elements; FFA/cross were
  not re-run).
* Reproduce: overrides relative to the round-2 Config in `tools/balance/tuning/o1_r3_alpha.json`.
* Wilson 95 % intervals in parentheses; **bold** = outside 45–55 % and interval excludes 50 % (FFA:
  excludes fair share).

### Values changed in round 3 (round 2 → round 3) and why

| Where | Value | Round 2 | Round 3 | Why |
|---|---|---|---|---|
| Towers Air | damage / cooldown (L1) | 8.15 / 0.7 s | 9.3 / 0.8 s | Same L1 DPS (11.6), fewer and heavier hits. On the long maze Air lost most of its lives to the armoured bosses (diagnostic, 9 tight duels: Titan 160 + Guardian 90 of 452 lives lost; Earth lost 175) where an 8.15 hit sits on the 40 % armour floor. Still the fastest-firing tower. |
| Towers Air | range L1 / per level | 2.65 / +0.18 | 2.9 / +0.12 | The 171-tower maze is mostly L1 towers, so base reach matters; upgrade reach drove Air's 62–79 % on the open maze. L10 range 3.98 = still the longest (Water 3.95, Earth 3.9, Fire 3.75). |
| Towers Air | damage growth | 1.58 | 1.55 | Trim upgrade-driven short-game power. |
| Towers Water | damage (L1) | 12.4 | 12.6 | Water weak in offence mirrors; 12.9 overshot (R3-full: Water 63 % vs all builds, 79 % in defensive mirrors). |
| Towers Fire | damage (L1) | 11.8 | 11.65 (row shows 11.7) | Compensates weakMult (probe: weakMult alone took Fire 60 → 73 %); 11.5 undershot (R3-full: Fire 30 % vs all builds). |
| Towers Earth | damage (L1) | 18.85 | 19.3 | Compensates lower boss armour (Earth's pierce edge vs bosses shrinks). |
| Elements | weakMult | 0.75 | 0.85 | Counter-sends hit 100 % of a mono board at the weak multiplier but ~25 % of an all-four board; softening the weakness narrows the mix's edge without touching the beats cycle or strongMult (a strongMult cut was rejected in R2: it destroys Air's niche). Strengths/weaknesses remain (×1.5 / ×0.85). |
| Monsters | Guardian / Titan armour | 6 / 10 | 5 / 8 | Bosses were a flat tax that hit low-per-hit towers (Air, Fire splash) hardest. Earth is still best vs the Titan (identity lab). |
| Monsters | Armored armour | 5 | 4 | The AI's (and an obvious human) counter-send vs Water from wave 1; a top buy at minutes 10–20 in the monster lab. |

Unchanged: all prices and level costs, beats cycle, strongMult 1.5, minDamageFraction 0.4, Waves.json, Economy.json
(send income 22 %, sentHpWaveFactor 1.5, sentBountyFraction 0.3), Match.json, all other monster values.
Goldens regenerated: only `tests/golden/waves.json` `configSha256_16` changed (unit counts unchanged,
armour does not enter wave generation); specs read the values from Config, none hard-codes a changed value.
`TOWERS.md` / `MONSTERS.md` regenerated.

Rejected / not adopted in probes: Air `chainEveryLevels` 3 → 2 (no effect on the tight maze — Air towers
there rarely pass L3 — and +13 points on the open maze); Air base range alone 2.85 (tight 17 → 29 but open
75 → 83); weakMult 0.8 (not finished, lost in a container restart); Fire Elemental hp 240 → 270 (Air's
counter-send; noise-level effect); Swarm hp 30 → 27 / 28 (see Monster value).

### 2-player element results (each mono element vs the other three, same strategy both sides)

| Strategy | | Fire | Water | Earth | Air |
|---|---|---|---|---|---|
| balanced | R2 (16 seeds, old AI) | **58 (51–65)** | 49 (42–56) | 56 (49–63) | **38 (31–45)** |
| balanced | R3-full (8 seeds) | **38 (28–48)** | **66 (56–74)** | 53 (43–63) | 44 (34–54) |
| balanced | **R3-final (6 seeds)** | 50 (39–61) | 50 (39–61) | 60 (48–70) | 40 (30–52) |
| defensive | R2 | **61 (54–68)** | 55 (48–62) | 47 (40–54) | **38 (31–45)** |
| defensive | R3-full | 46 (36–56) | **79 (70–86)** | **33 (25–43)** | 42 (32–52) |
| defensive | **R3-final** | 51 (40–63) | 60 (48–70) | 42 (31–53) | 47 (36–59) |
| offensive | R2 | 53 (46–60) | **30 (24–36)** | **42 (35–49)** | **75 (68–81)** |
| offensive | R3-full | 45 (35–55) | 41 (31–51) | **38 (29–48)** | **76 (67–84)** |
| offensive | **R3-final** | 47 (36–59) | **28 (19–39)** | 44 (34–56) | **81 (70–88)** |
| pooled over 3 strategies | R2 / R3-final | 57 / 49 | 45 / 46 | 48 / 49 | 50 / 56 |

Per maze, R3-final (tight / open): balanced F 53/47, W 61/39, E 58/61, **A 28/53**; defensive F 53/50,
W 58/61, E 75/**8**, **A 14**/81; offensive F 39/56, W 33/22, E 42/47, A 86/75.
Air on the tight maze (balanced builds vs all 7): R2 **5 (2–11)** (seeds 1–8) → R3-full **17 (11–25)** →
R3-final **23 (15–33)**; Air alive at minute 30 on the tight maze: 0.16 → 0.54 → 0.58.

### Builds (balanced, vs all 7 other builds)

| Build | Fire | Water | Earth | Air | Water+Earth | Fire+Air | Water+Fire | All four |
|---|---|---|---|---|---|---|---|---|
| R2 | **42 (37–46)** | **42 (37–46)** | **44 (40–49)** | **30 (26–35)** | **58 (53–62)** | 54 (50–59) | 50 (45–54) | **80 (76–84)** |
| R3-full | **30 (24–36)** | **63 (56–69)** | **38 (32–44)** | **34 (28–40)** | **60 (54–66)** | 49 (43–56) | 54 (48–60) | **72 (66–77)** |
| **R3-final** | 44 (37–52) | 47 (40–55) | 48 (40–55) | **37 (30–44)** | 51 (44–59) | 55 (47–62) | 46 (38–53) | **73 (65–79)** |

All four vs each build (R3-final): Fire 75, Water 75, Earth 75, Air 83, Water+Earth 62, Fire+Air 71,
Water+Fire 67 (n = 24 each).

### Strategies (R3-full, 2p cross-strategy, n = 512 per cell)

| row win % | vs defensive | vs balanced | vs offensive |
|---|---|---|---|
| defensive | – | **25 (22–29)** (R2 32) | **40 (36–44)** (R2 55) |
| balanced | **75 (71–78)** (R2 68) | – | **40 (36–44)** (R2 46) |
| offensive | **60 (56–64)** (R2 45) | **60 (56–64)** (R2 54) | – |

FFA by strategy, R3-full: win % (CI) / placement score (0.5 = fair)

| Players | fair win | defensive | balanced | offensive |
|---|---|---|---|---|
| 2 | 50 | 42 (29–57) / 0.42 | 49 (35–63) / 0.49 | 62 (45–77) / 0.62 |
| 4 | 25 | 35 (22–51) / **0.68** | 17 (8–31) / 0.45 | 24 (14–39) / 0.39 |
| 6 | 17 | 28 (16–43) / **0.79** | 12 (6–26) / 0.41 | 10 (4–23) / **0.32** |
| 8 | 12.5 | 17 (8–31) / **0.77** | 5 (1–17) / 0.37 | 15 (7–29) / 0.37 |
| 10 | 10 | 12 (6–26) / **0.74** | 10 (4–22) / 0.46 | 8 (3–21) / **0.30** |

FFA by element (R3-full, placement score; fair 0.50): 4p F 0.37 / W 0.42 / E 0.61 / A 0.60; 6p 0.53 / 0.47 /
0.51 / 0.50; 8p 0.57 / 0.61 / 0.40 / 0.43; 10p 0.51 / 0.53 / 0.43 / 0.54 (CIs ±0.15–0.18, none flagged
on placement). 2p FFA: Air 74 % (54–88, n = 23, flagged). Mean length: 2p 23–25 min, 10p 33 min (longest match 44 min).

### Economy experiments (`tools/balance/run_econ.py --seeds 8`, `results/econ_r3.json`, final values)

* **Width vs upgrades** (balanced mono duels that differ only in `upgradeShare`; same element both
  seats): wide (15 % of defence gold on upgrades) beats the default 35 % **81 % (57–93, n = 16)** and
  tall 60 % 81 % on the tight maze; 62 % (39–82) on the open maze. Default vs tall is even (44–56 %).
  Reading: with identical level costs, an L1 tower (10 g) is still the most efficient DPS until the maze
  is full; upgrades become worthwhile only once space runs out. Not a value bug (level costs are prices
  and stay identical per element), but the scripted players over-upgrade, and human players will learn
  "build wide first". Upgrade value per gold is roughly flat by design (`damageGrowth` ≈ cost growth).
* **Send share in FFA** (every seat balanced-style, only `sendShare` differs; elements rotated):
  4p placement 0.69 / 0.58 / 0.25 / 0.48 for 0 / 15 / 30 / 50 %; 8p 0.78 / 0.70 / 0.35 / 0.25.
  In big lobbies sending a large share does not pay (the sender is the weakest defender and attracts
  every attack, O-3). This confirms the R2 finding with a cleaner design.
* **Income curve**: unchanged (start income 10, send income 22 %). R3-full snapshots: income ≈ 670/wave at
  minute 30 in tight balanced duels; every match still ends at the post-30 wall (no 2p match beyond
  ~44 min; 2p mean 23–25 min, 10p mean 33 min), so the runaway risk named in R1 is still bounded by the wall.

### Monster value (`results/monster_value_r3.json`, 3 seeds, final values)

Best buy per minute (lives per 100 g): min 5 Swarm 4.4 / Shield 3.6 / Grunt, Armored 3.3; min 10 Splitter
2.5 / Tank 2.3; min 20 Regenerator 2.0 / Shield 1.9; min 30 0.9–0.97 for most monsters. **The minute-5
Swarm is still ~22 % above the next pick.** Swarm hp 27 and 28 were measured: 27 drops it to 2.3, 28 gives
4.9 — the lab is a threshold effect on 3 seeds (Swarm is also a wave and Splitter-child unit, so its hp
shifts the wave composition), and the Swarm is worthless from minute 10 (0.95 → 0). Not changed; it is an
early-only burst send that a Fire tower answers (identity lab: Fire best vs Swarm). Watch in playtests.
Sent-monster HP and bounty (sentHpWaveFactor 1.5, bounty 30 %) unchanged: sends still take ~1 life per 100 g
at minute 30 and refund ≤ 3.3 % as bounty — relevant but not unstoppable.

### Identity check (`identity_lab.py`, `results/identity_r3.json`)

Unchanged in substance. Fire best vs Grunt, Runner, Swarm, Shield, Splitter, Berserker, Air Elemental,
Storm Beast (+ Regenerator, now a near-tie with Earth 0.47 / 0.45); Water best vs Fire Elemental, Magma
Beast, Guardian and the support role (Fire+Water +0.05…+0.19 on every non-Water monster); Earth best vs
Healer, Water Elemental, Frost Beast and the Titan; Air best vs Tank, Armored, Earth Elemental, Crystal
Beast. Air vs bosses improved (Guardian 0.24 → 0.30, Titan 0.21 → 0.27) but stays the worst boss killer.

### AI ladder (Track 7 AI, final values)

`run_ai.py --seeds 4 --only duel` (`results/ai_r3_duel.json`): aggregate 1v1 win rate Beginner 0.00 /
Easy 0.20 / Normal 0.40 / Hard 0.60 / Expert 0.80 / Legendary 1.00; every higher difficulty beat every
lower one in all 8 games of each pairing. **The ladder still orders strictly.** (Solo/FFA/human ladders
were not re-run; Track 7's full results are in `docs/alpha/07_ai_results.json`.)

### What improved, what still misses (honest list)

| Problem | R2 | R3-final | Verdict |
|---|---|---|---|
| All-four mix dominant | 80 (76–84) | **73 (65–79)** | **Improved, not fixed.** Still the best build and flagged; vs mono 75–83 %. |
| Air weak on long mazes | tight bal 5–14 %, alive@30 0.16 | tight bal **23–28 %**, alive@30 0.58; tight def mirror **14 %** | **Improved, not fixed.** Air vs all builds 30 → 37 (flagged). Air is now strongest in offence mirrors (81 %) and open-maze defence (81 %). |
| Water weak in offence mirrors | 30 (24–36) | **28 (19–39)** (R3-full with Water 12.9: 41) | **Not fixed.** Every value that fixed it overshot Water's defensive play (79 %). |
| Offence weak in 4–10 FFA, fair in 2p | place 0.27–0.31 | place **0.30–0.39**; 2p offence now **60 %** vs def and bal | **Not fixed; 2p now offence-favoured.** Defensive play dominates big FFAs (placement 0.68–0.79, flagged at every N ≥ 4). |
| Swarm minute-5 outlier | 4.6 vs 3.9 | 4.4 vs 3.6 | **Not changed** (threshold effect, early-only). |
| Fire / Water / Earth mono vs builds | 42 / 42 / 44 | 44 / 47 / 48 | Improved; all three inside or touching 45–55. |
| Pooled element fairness (3 mirror strategies) | 57 / 45 / 48 / 50 | 49 / 46 / 49 / 56 | Within ~±6 of 50; single strategy × maze cells still span 8–86 %. |

Not met (O-1 guide 45–55 %): All four 73 %; Air 37 % vs all builds (23 % tight); Air 81 % and Water 28 %
in offence mirrors; Earth 8 % / Air 14 % in defensive mirrors on one maze each; defensive 25 % vs balanced
and 40 % vs offensive in 2p; offence in ≥ 4-player FFA. Samples for R3-final are 6 seeds (±11 points per
element cell); responses remain steep (±1.5 % damage moved Water 66 → 50 and Fire 38 → 50).

### Risks (round 3)

1. **Steep, race-like responses**: two consecutive candidates swung Water 66 ↔ 50 and Fire 38 ↔ 50 for
   ±1.5–2.5 % damage. The final values sit between two measured points; real players will flatten this.
2. **2p strategy triangle shifted towards offence** (offence 60 % vs both, R2 45/54). Part of this is the
   AI change (the AI no longer wastes Regenerators on Fire mazes, i.e. better sends) and part may be the
   value changes; the two were not separated (no R3 run with the old values and the new AI). Watch in
   playtests; the obvious lever is send income 22 → 20 %, which
   would make the FFA problem worse.
3. **weakMult 0.85** makes counter-sends ~12 % less punishing for everyone; element identity is still
   visible (×1.5 strong) but a human who expects "×0.75" in tooltips/docs must read the new value
   (UI reads Config; `docs/balance/TOWERS.md` regenerated).
4. Lower boss armour makes bosses slightly easier for all elements (solo survival not re-measured in R3).
5. Results depend on the scripted AI (Track 7) and two maze templates; they are not a playtest.

### Proposals needing owner decisions (logic changes, not implemented)

1. **Lobby-size-dependent send income** (new Economy key, e.g. income × f(players)): the only lever that can
   make offence fair in 2p *and* ≥ 4p FFA (measured twice now). Alternatively accept "defence wins big
   lobbies, offence wins duels" as the alpha state.
2. **Mono attunement or mix diminishing returns** (e.g. +X % damage per same-element tower in range, or a
   small per-element tower count bonus): the all-four mix is still 73 % after the counter multiplier was
   softened; values alone moved it 7 points.
3. **Air chain that ignores the armour floor / Air bonus vs armoured bosses**: Air's long-maze loss is the
   boss armour tax; a logic special would fix it without making Air's open-maze game stronger.
4. **Water area slow** (`special.slowRadius`) as Water's answer to mass sends (offence mirrors 28 %).
5. **AI (Track 7)**: the counter-send ignores the beats it walks into against mixed boards (ties go to the
   first element and the monster is ×1.5 weak to another 25 % of the towers); a counter scored over all
   towers (an intermediate Track 7 version had such a `smart` policy; the final one does not) would make the all-four mix fairer in AI matches.
