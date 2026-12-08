#!/usr/bin/env python3
"""Golden vectors for the Luau test suite (tests/golden/*.json), produced by the Python port.

  waves.json      Waves.generate(n, seed) for seeds {1, 12345}, n = 1..40   (depends on Waves/Monsters JSON!)
  routes.json     mazes -> dist[entrance] and full Grid.route from the entrance
  placement.json  grid + monster anchors + candidate -> Placement.check ok/reason
  rng.json        first Park-Miller outputs (nextInt, range, float) for a few seeds
  rowcells.json   Placement.rowCells drag vectors

Re-run after ANY change to Waves.json or Monsters.json:  python3 tools/balance/gen_golden.py
Format documentation: tests/golden/README.md
"""
import hashlib
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sim import placement as P  # noqa: E402
from sim import waves as Waves  # noqa: E402
from sim.config import CFG, CONFIG_DIR  # noqa: E402
from sim.grid import INF, Grid  # noqa: E402
from sim.rng import Rng  # noqa: E402
import templates  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "tests" / "golden"


def new_grid(blocked=()):
    M = CFG.Match
    g = Grid(M["gridWidth"], M["gridHeight"], M["entrance"], M["exit"])
    for x, y in blocked:
        g.blocked[g.index(x, y)] = True
    g.recompute()
    return g


def config_hash(*names):
    h = hashlib.sha256()
    for n in names:
        h.update((CONFIG_DIR / f"{n}.json").read_bytes())
    return h.hexdigest()[:16]


def gen_waves():
    out = dict(
        description="Waves.generate(n, seed): groups in order. hpMult rounded to 6 decimals.",
        configSha256_16=config_hash("Waves", "Monsters"),
        cases=[])
    for seed in (1, 12345):
        for n in range(1, 41):
            w = Waves.generate(n, seed)
            out["cases"].append(dict(seed=seed, n=n, isBoss=w["isBoss"], total=w["total"], groups=[
                dict(id=g["id"], count=g["count"], hpMult=round(g["hpMult"], 6), isBoss=g["isBoss"])
                for g in w["groups"]]))
    return out


def maze_cases():
    cases = []
    cases.append(("empty", "Empty grid: straight south from (10,1), then east into the exit.", []))
    cases.append(("single_below_entrance", "One tower under the entrance: tie E/W resolved by S,E,W,N order.",
                  [(10, 2)]))
    cases.append(("tie_wall", "Short wall under the entrance, symmetric detours (tie on both sides).",
                  [(9, 3), (10, 3), (11, 3)]))
    cases.append(("heading_pref", "Diagonal staircase: many equal-length routes; heading preference decides.",
                  [(12, 5), (11, 6), (10, 7), (9, 8)]))
    cases.append(("north_detour", "U-shaped cup that forces a northward step.",
                  [(8, 10), (9, 10), (10, 10), (11, 10), (12, 10), (13, 10), (13, 9), (13, 8), (13, 7),
                   (7, 10), (7, 9), (7, 8), (7, 7), (7, 6), (8, 6), (9, 6), (10, 6), (11, 6), (12, 6)]))
    cases.append(("serpentine_tight", "Template tight_rows: nine walls, 1-wide corridors.",
                  [tuple(c) for c in templates.layout_walls(range(2, 19, 2), 1, "E")]))
    cases.append(("serpentine_medium", "Template medium_rows: six walls, 2-wide corridors (ties inside corridors).",
                  [tuple(c) for c in templates.layout_walls(range(3, 19, 3), 2, "E")]))
    cases.append(("exit_pocket", "Exit reachable only from the west side.",
                  [(12, 20), (11, 19), (12, 19), (10, 19)]))
    cases.append(("unreachable", "Entrance sealed (cannot happen in play; tests Grid.route fallback).",
                  [(9, 1), (11, 1), (10, 2)]))
    return cases


def gen_routes():
    out = dict(description="dist = Grid dist[entrance] (null if unreachable); route = Grid.route() from the "
                           "entrance as [x,y] cells including entrance and exit.", cases=[])
    for name, desc, blocked in maze_cases():
        g = new_grid(blocked)
        d = g.dist[g.entrance]
        route = [list(g.coords(c)) for c in g.route()]
        out["cases"].append(dict(name=name, description=desc, blocked=[list(c) for c in blocked],
                                 dist=None if d == INF else d, route=route))
    return out


class _M:
    def __init__(self, cell, target):
        self.cell, self.target = cell, target


def gen_placement():
    cases = []
    serp = [tuple(c) for c in templates.layout_walls(range(2, 19, 2), 1, "E")]
    # remove one cell from the last wall so we have a single gap to close
    pocket = [(2, 14), (2, 15), (2, 16), (1, 14)]  # (1,15) reachable only through (1,16)

    def add(name, blocked, monsters, cand, note=""):
        g = new_grid(blocked)
        ms = [_M(g.index(*m[0]), g.index(*m[1]) if m[1] else None) for m in monsters]
        ok, reason, _ = P.check(g, cand[0], cand[1], ms)
        cases.append(dict(name=name, note=note, blocked=[list(c) for c in blocked],
                          monsters=[dict(cell=list(m[0]), target=list(m[1]) if m[1] else None) for m in monsters],
                          candidate=list(cand), ok=ok, reason=reason))

    add("empty_ok", [], [], (5, 5))
    add("out_of_bounds_low", [], [], (0, 5))
    add("out_of_bounds_high", [], [], (21, 1))
    add("out_of_bounds_fraction", [], [], (2.5, 3))
    add("entrance_reserved", [], [], (10, 1))
    add("exit_reserved", [], [], (11, 20))
    add("occupied", [(5, 5)], [], (5, 5))
    add("monster_on_cell", [], [((4, 4), (4, 5))], (4, 4))
    add("monster_target_cell", [], [((4, 4), (4, 5))], (4, 5))
    add("monster_elsewhere_ok", [], [((4, 4), (4, 5))], (6, 6))
    add("blocks_path_row", [(x, 10) for x in range(1, 20)], [], (20, 10), "closing the last gap of a full row")
    add("blocks_path_entrance", [(9, 1), (11, 1)], [], (10, 2), "sealing the entrance")
    add("serpentine_deadend_ok", serp, [], (1, 1), "dead-end cell west of the entrance, off the route")
    add("serpentine_corridor_blocks", serp, [], (20, 1), "the only corridor cell leading to the first gap")
    add("serpentine_gap_blocks", serp, [], (20, 2), "closing the first wall's gap")
    add("traps_monster", pocket, [((1, 15), None)], (1, 16), "monster inside a pocket that would be sealed")
    add("traps_monster_target", pocket, [((1, 16), (1, 15))], (1, 17),
        "anchor is the target cell (1,15); (1,16) itself is the current cell")
    add("pocket_no_monster_ok", pocket, [], (1, 16), "sealing an empty pocket is allowed")
    add("monster_anchor_ok", pocket, [((1, 15), (1, 16))], (3, 3), "unrelated cell, monster can still leave")
    return dict(description="Placement.check(grid, x, y, monsters) with grid = blocked cells, monsters = "
                            "{cell=[x,y], target=[x,y]|null} (convert to indices (y-1)*20+x).", cases=cases)


def gen_rng():
    out = dict(description="Rng.new(seed): next 10 nextInt(); then on a fresh Rng: 5x range(1,6); then on a "
                           "fresh Rng: 3x float() rounded to 12 dp.", cases=[])
    for seed in (1, 42, 12345, 2147483647, -7, 7919 + 104729):
        r = Rng(seed)
        ints = [r.next_int() for _ in range(10)]
        r = Rng(seed)
        rngs = [r.range(1, 6) for _ in range(5)]
        r = Rng(seed)
        fl = [round(r.float(), 12) for _ in range(3)]
        out["cases"].append(dict(seed=seed, nextInt=ints, range1to6=rngs, float=fl))
    return out


def gen_rowcells():
    out = dict(description="Placement.rowCells(x1,y1,x2,y2,maxLen) -> list of [x,y].", cases=[])
    for args in [(3, 3, 8, 4, 20), (3, 3, 4, 9, 20), (8, 5, 2, 5, 20), (5, 5, 5, 5, 20), (1, 1, 20, 1, 5),
                 (4, 10, 6, 4, 20), (2, 2, 5, 5, 20)]:
        out["cases"].append(dict(args=list(args), cells=[list(c) for c in P.row_cells(*args)]))
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, fn in (("waves", gen_waves), ("routes", gen_routes), ("placement", gen_placement),
                     ("rng", gen_rng), ("rowcells", gen_rowcells)):
        (OUT / f"{name}.json").write_text(json.dumps(fn(), indent=1) + "\n")
        print("wrote", OUT / f"{name}.json")


if __name__ == "__main__":
    main()
