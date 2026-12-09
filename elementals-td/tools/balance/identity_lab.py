#!/usr/bin/env python3
"""Element identity check: which tower element is best against which monster / situation?

For every monster type a pack (12 units, bosses 1, swarm 12 groups) walks a fixed partial maze
(the first --towers cells of `tight_wallwise`, all towers at level --level). The pack's hp multiplier
is calibrated so that an all-four mixed board (elements cycled like the AI) removes ~50 % of the
pack's total HP; then every mono-element board and the two-element mixes are measured on exactly the
same pack. Metric = fraction of the pack's HP removed before it leaks (1.0 = everything killed).

Also reports Water's support value: for X in Fire/Earth/Air, the HP removed by an X+Water board
(cycled 1:1) minus the mean of the pure X and pure Water boards (> 0 = the pair is better than its
parts, i.e. slow makes the other towers better).

Usage: python3 tools/balance/identity_lab.py [--towers 60] [--level 3] [--set JSON] [--json out]
Python stdlib only; runs on all cores (~1 min).
"""
import argparse
import json
import pathlib
import sys
from multiprocessing import Pool

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sim import config  # noqa: E402
from sim.board import Board, reset_ids  # noqa: E402
from sim.config import CFG  # noqa: E402
from sim import towerstats as TS  # noqa: E402

BOARDS = {"Fire": ["Fire"], "Water": ["Water"], "Earth": ["Earth"], "Air": ["Air"],
          "Fire+Water": ["Fire", "Water"], "Earth+Water": ["Earth", "Water"], "Air+Water": ["Air", "Water"],
          "All four": ["Fire", "Water", "Earth", "Air"]}
REF = "All four"
DT = 0.1


def make_board(elements, n_towers, level, template):
    b = Board("lab")
    b.gold = 10 ** 9
    cells = CFG.AITemplates["templates"][template]["cells"][:n_towers]
    for i, (x, y) in enumerate(cells):
        ok, why, t = b.place(x, y, elements[i % len(elements)])
        assert ok, why
        for _ in range(level - 1):
            b.upgrade(x, y)
    return b


def removed_fraction(args):
    elements, mid, hp_mult, n_towers, level, template, ov = args
    if ov:
        config.load(ov)
    reset_ids()
    b = make_board(elements, n_towers, level, template)
    d = CFG.monsterById[mid]
    units = 1 if d["specials"].get("boss") else 12
    for _ in range(units):
        b.enqueue(dict(typeId=mid, hpMult=hp_mult, speedMult=1, bountyMult=1, source="lab", wave=None))
    spawned = {}
    seen = {}
    t = 0.0
    while (b.sentQueue or b.monsters) and t < 900:
        for m in b.monsters:
            if m.id not in spawned:
                spawned[m.id] = m.maxHp + (m.shield or 0)
                seen[m.id] = m
        b.step(DT, lambda w: True)
        t += DT
    # every monster is now dead (hp <= 0) or leaked / still walking (hp > 0): that HP got through
    leaked = sum(max(0.0, m.hp) + (m.shield or 0) for m in seen.values() if m.hp > 0)
    total = sum(spawned.values())
    return 1 - leaked / total if total else 1.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--towers", type=int, default=60)
    ap.add_argument("--level", type=int, default=3)
    ap.add_argument("--template", default="tight_wallwise")
    ap.add_argument("--set", default=None)
    ap.add_argument("--set-file", default=None)
    ap.add_argument("--json", default=None)
    a = ap.parse_args()
    import run_matrix
    ov = run_matrix.make_overrides(a.set, a.set_file)
    if ov:
        config.load(ov)
    mons = [m["id"] for m in CFG.Monsters["monsters"]]
    with Pool() as pool:
        cal = dict(zip(mons, pool.starmap(_cal_one, [(mid, a.towers, a.level, a.template, ov) for mid in mons])))
        jobs = [(BOARDS[bn], mid, cal[mid], a.towers, a.level, a.template, ov) for mid in mons for bn in BOARDS]
        fr = pool.map(removed_fraction, jobs)
    table = {}
    i = 0
    for mid in mons:
        table[mid] = {}
        for bn in BOARDS:
            table[mid][bn] = round(fr[i], 3)
            i += 1
    mono = ["Fire", "Water", "Earth", "Air"]
    print("HP removed (pack calibrated so 'All four' ~ 0.50); towers %d at L%d on %s" % (a.towers, a.level, a.template))
    print("%-16s %-7s %s  best      | W-support: F+W E+W A+W" % ("monster", "element", " ".join("%6s" % e[:5] for e in mono + [REF[:5]])))
    out = {}
    for mid in mons:
        r = table[mid]
        best = max(mono, key=lambda e: r[e])
        sup = {x: round(r[f"{x}+Water"] - (r[x] + r["Water"]) / 2, 3) for x in ("Fire", "Earth", "Air")}
        out[mid] = dict(hpMult=round(cal[mid], 3), removed=r, best=best, waterSupport=sup)
        print("%-16s %-7s %s  %-8s  | %+.2f %+.2f %+.2f" % (
            mid, CFG.monsterById[mid]["element"], " ".join("%6.2f" % r[e] for e in mono + [REF]), best,
            sup["Fire"], sup["Earth"], sup["Air"]))
    wins = {e: [m for m in mons if out[m]["best"] == e] for e in mono}
    print("best against:", json.dumps(wins))
    if a.json:
        pathlib.Path(a.json).write_text(json.dumps(dict(towers=a.towers, level=a.level, template=a.template,
                                                        table=out, bestAgainst=wins), indent=1))
        print("wrote", a.json)


def _cal_one(mid, n_towers, level, template, ov):
    lo, hi = 0.02, 2000.0
    for _ in range(12):
        m = (lo * hi) ** 0.5
        f = removed_fraction((BOARDS[REF], mid, m, n_towers, level, template, ov))
        if f > 0.5:
            lo = m
        else:
            hi = m
    return (lo * hi) ** 0.5


if __name__ == "__main__":
    main()
