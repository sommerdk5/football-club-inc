#!/usr/bin/env python3
"""Fixed AI maze templates (Decision 57): generate, validate and write the `templates` section
of src/shared/Config/AITemplates.json.

A template is an ordered build list of [x, y] cells. The generator here is only an offline
authoring aid: the game reads the fixed lists from JSON. Validation (run on every call):
  * every prefix of the list is a legal maze (entrance reaches exit), checked one by one;
  * the final layout has no sealed pocket (every free cell reaches the exit). Together with the
    prefix rule this means ANY subset of the template is legal, so an AI that skips a cell
    (monster on it) and builds later cells first can never hit BLOCKS_PATH or TRAPS_MONSTER;
  * no duplicates, no entrance/exit cell, all in bounds.

Usage:  python3 tools/balance/templates.py            # validate + print table
        python3 tools/balance/templates.py --write    # also (re)write templates into AITemplates.json
"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sim.config import CONFIG_DIR, CFG  # noqa: E402
from sim.grid import INF, Grid  # noqa: E402

W, H = 20, 20


def new_grid():
    M = CFG.Match
    return Grid(M["gridWidth"], M["gridHeight"], M["entrance"], M["exit"])


def path_len(g, blocked):
    return g.compute_distances(blocked)[g.entrance]


def coverage(g, cell, route, rng=2.5):
    x, y = g.coords(cell)
    r2 = rng * rng
    n = 0
    for c in route:
        cx, cy = g.coords(c)
        if (cx - x) ** 2 + (cy - y) ** 2 <= r2:
            n += 1
    return n


# ---------------------------------------------------------------- layouts (final cell sets)
def layout_lines(cols=(9, 11, 8, 12)):
    """Beginner: line both sides of the straight road (x=10), no maze at all."""
    cells = []
    for x in cols:
        for y in range(2, 20):
            cells.append((x, y))
    return cells


def layout_walls(rows, gap_width, first_gap="E"):
    """Horizontal walls on the given rows, gap of `gap_width` alternating E/W."""
    cells = []
    side = first_gap
    for y in rows:
        for x in range(1, W + 1):
            in_gap = x > W - gap_width if side == "E" else x <= gap_width
            if not in_gap:
                cells.append((x, y))
        side = "W" if side == "E" else "E"
    return cells


# ---------------------------------------------------------------- build orders
def order_rowmajor(cells):
    """Naive order: wall by wall from the top, each wall left to right."""
    return sorted(cells, key=lambda c: (c[1], c[0]))


def order_near_entrance(cells):
    """Lines: from the entrance downwards, alternating sides of the road."""
    return sorted(cells, key=lambda c: (abs(c[0] - 10) > 1.5, c[1], c[0]))


def order_greedy(cells):
    """Offline greedy: next cell = biggest path-length gain; ties -> most route cells covered,
    then nearest the entrance (top rows first), then x. Myopic but builds the maze so each
    tower is useful as soon as it is placed."""
    g = new_grid()
    remaining = [g.index(x, y) for x, y in cells]
    blocked = {}
    out = []
    while remaining:
        dist = g.compute_distances(blocked)
        base = dist[g.entrance]
        route = g.route(None, dist)
        best = None
        for c in remaining:
            blocked[c] = True
            pl = path_len(g, blocked)
            del blocked[c]
            x, y = g.coords(c)
            key = (pl - base, coverage(g, c, route), -y, -abs(x - 10))
            if best is None or key > best[0]:
                best = (key, c)
        c = best[1]
        blocked[c] = True
        remaining.remove(c)
        out.append(g.coords(c))
    return out


def order_wallwise_greedy(cells):
    """Expert/Legendary: finish walls top-down, inside a wall grow from the cell under the route
    towards the far wall end first (the gap side last), so each wall adds length steadily."""
    g = new_grid()
    rows = sorted({y for _, y in cells})
    out = []
    blocked = {}
    for y in rows:
        wall = [c for c in cells if c[1] == y]
        # greedy inside the wall only
        rem = [g.index(x, yy) for x, yy in wall]
        while rem:
            dist = g.compute_distances(blocked)
            route = g.route(None, dist)
            base = dist[g.entrance]
            best = None
            for c in rem:
                blocked[c] = True
                pl = path_len(g, blocked)
                del blocked[c]
                key = (pl - base, coverage(g, c, route), -abs(g.coords(c)[0] - 10))
                if best is None or key > best[0]:
                    best = (key, c)
            blocked[best[1]] = True
            rem.remove(best[1])
            out.append(g.coords(best[1]))
    return out


def definitions():
    tight = layout_walls(range(2, 19, 2), 1, "E")  # walls on y=2,4,..,18, corridor width 1
    medium = layout_walls(range(3, 19, 3), 2, "E")  # y=3,6,..,18, corridor width 2
    loose = layout_walls(range(4, 17, 4), 3, "E")  # y=4,8,12,16, corridor width 3
    return {
        "lines": dict(description="Lines both sides of the straight road. No maze.",
                      cells=order_near_entrance(layout_lines())),
        "loose_rows": dict(description="Four walls (every 4th row), 3-wide gaps, built row by row.",
                           cells=order_rowmajor(loose)),
        "medium_rows": dict(description="Six walls (every 3rd row), 2-wide corridors, row by row.",
                            cells=order_rowmajor(medium)),
        "medium_wallwise": dict(description="Six walls (every 3rd row); each wall grown from the route outwards.",
                                cells=order_wallwise_greedy(medium)),
        "tight_rows": dict(description="Nine walls (every 2nd row), 1-wide corridors, row by row.",
                           cells=order_rowmajor(tight)),
        "tight_wallwise": dict(description="Nine walls, 1-wide corridors; each wall grown from the route outwards.",
                               cells=order_wallwise_greedy(tight)),
    }


# ---------------------------------------------------------------- validation
def validate(name, cells):
    g = new_grid()
    seen = set()
    blocked = {}
    lengths = []
    for i, (x, y) in enumerate(cells):
        assert 1 <= x <= W and 1 <= y <= H, (name, i, x, y)
        idx = g.index(x, y)
        assert idx not in seen, (name, "duplicate", x, y)
        assert not g.is_reserved(idx), (name, "reserved", x, y)
        seen.add(idx)
        blocked[idx] = True
        d = g.compute_distances(blocked)
        assert d[g.entrance] != INF, (name, "prefix", i + 1, "blocks the path")
        lengths.append(d[g.entrance])
    d = g.compute_distances(blocked)
    pockets = [g.coords(c) for c in range(1, g.size + 1) if c not in blocked and d[c] == INF]
    assert not pockets, (name, "sealed pocket", pockets[:5])
    # area under the path-length curve per tower = how quickly the template becomes a maze
    eff = sum(lengths) / len(lengths)
    return dict(towers=len(cells), pathLength=lengths[-1], meanPathLength=round(eff, 1),
                pathAt10=lengths[min(9, len(lengths) - 1)], pathAt30=lengths[min(29, len(lengths) - 1)],
                pathAt60=lengths[min(59, len(lengths) - 1)], pathAt100=lengths[min(99, len(lengths) - 1)])


def main():
    defs = definitions()
    rows = []
    out = {}
    for name, d in defs.items():
        info = validate(name, d["cells"])
        out[name] = dict(description=d["description"], towers=info["towers"],
                         pathLength=info["pathLength"], cells=[list(c) for c in d["cells"]])
        rows.append((name, info))
    print("%-16s %6s %6s %6s %6s %6s %6s %6s" % ("template", "towers", "final", "mean", "@10", "@30", "@60", "@100"))
    for name, i in rows:
        print("%-16s %6d %6d %6.1f %6d %6d %6d %6d" % (name, i["towers"], i["pathLength"], i["meanPathLength"],
                                                       i["pathAt10"], i["pathAt30"], i["pathAt60"], i["pathAt100"]))
    if "--write" in sys.argv:
        p = CONFIG_DIR / "AITemplates.json"
        data = json.loads(p.read_text()) if p.exists() else {}
        data["_comment"] = ("AI maze templates (Decision 57) and difficulty profiles. Templates are ordered build "
                            "lists generated/validated by tools/balance/templates.py; profiles are tuned by "
                            "tools/balance/run_ai.py. Values are balance hypotheses.")
        data["templates"] = out
        data.setdefault("difficulties", {})
        p.write_text(json.dumps(data, indent=1) + "\n")
        print("wrote", p)
    return rows


if __name__ == "__main__":
    main()
