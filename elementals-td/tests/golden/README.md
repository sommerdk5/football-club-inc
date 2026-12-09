# Golden vectors

Produced by the Python reference port (`tools/balance/sim/`) with
`python3 tools/balance/gen_golden.py`. The Luau specs load these files and must reproduce them
exactly (or to the stated rounding). All coordinates are 1-based `[x, y]`; convert to cell index
with `(y - 1) * 20 + x`. Grid = 20 x 20, entrance `(10, 1)`, exit `(11, 20)` (from `Match.json`).

**Regenerate `waves.json` after any change to `Waves.json` or `Monsters.json`** (unit counts depend
on monster hp). `waves.json` carries `configSha256_16` = first 16 hex chars of
sha256(Waves.json bytes + Monsters.json bytes) so a stale file is easy to detect. The other files
depend only on Grid/Placement/Rng rules.

## waves.json
`Waves.generate(n, seed)` for `seed` in {1, 12345} and `n` = 1..40.
```
{ "cases": [ { "seed": 1, "n": 5, "isBoss": true, "total": 3,
               "groups": [ { "id": "armored", "count": 2, "hpMult": 2.392, "isBoss": false }, ... ] } ] }
```
`groups` are in generation order. `hpMult` is rounded to 6 decimals (compare with
`math.abs(a - b) < 1e-6`); `count`, `id`, `isBoss`, `total` must match exactly.

## routes.json
```
{ "cases": [ { "name": "...", "description": "...", "blocked": [[x,y], ...],
               "dist": 190, "route": [[10,1], [11,1], ..., [11,20]] } ] }
```
Build a grid, set every `blocked` cell, recompute. `dist` = `grid.dist[grid.entrance]`
(`null` = unreachable, i.e. `math.huge`). `route` = `Grid.route(grid)` from the entrance
(includes the entrance and, when reachable, the exit). Cases: empty grid, single tower under the
entrance (E/W tie), symmetric wall (ties), diagonal staircase (heading preference), U-cup with a
northward step, tight and medium serpentines, exit pocket, sealed entrance.

## placement.json
```
{ "cases": [ { "name": "...", "blocked": [[x,y]...],
               "monsters": [ { "cell": [x,y], "target": [x,y] | null } ],
               "candidate": [x, y], "ok": false, "reason": "TRAPS_MONSTER" } ] }
```
Call `Placement.check(grid, x, y, monsters)` with monsters as `{ cell = idx, target = idx? }`.
`reason` is `null` when `ok`. Includes a fractional coordinate (`2.5`) for OUT_OF_BOUNDS.

## rng.json
For each seed: `nextInt` = the first 10 `Rng:nextInt()` values; `range1to6` = 5 calls of
`Rng:range(1, 6)` on a fresh generator; `float` = 3 calls of `Rng:float()` on a fresh generator,
rounded to 12 decimals. Seeds include 0-equivalent and negative inputs (`2147483647`, `-7`).

## rowcells.json
`Placement.rowCells(x1, y1, x2, y2, maxLen)` with `args = [x1, y1, x2, y2, maxLen]` → `cells`.
