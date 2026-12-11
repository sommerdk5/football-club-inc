#!/usr/bin/env python3
"""Economy experiments (round 3, measurement only; changes no Config or Logic).

  upgrades  2p duels between balanced players that differ only in upgrade policy:
            width (upgradeShare 0.15), default (0.35), tall (0.60). Mono elements dealt in rotation
            (both seats get the same element, so only the policy differs). Both mazes.
  sends     4p and 8p FFA, every seat balanced-style but with a different send share
            (0.0 / 0.15 / 0.30 / 0.50); seats rotated over games. Mono elements dealt in rotation.

Win rates carry Wilson 95 % intervals (run_matrix.wilson).

Usage (from elementals-td/):
  python3 tools/balance/run_econ.py [--seeds 6] [--only upgrades,sends] [--set-file f.json]
          [--out docs/balance/results/econ.json]
"""
import argparse
import copy
import json
import os
import pathlib
import sys
import time
from multiprocessing import Pool

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import run_matrix as RM  # noqa: E402
from sim import config, profiles  # noqa: E402
from sim.ai import AI  # noqa: E402
from sim.board import reset_ids  # noqa: E402
from sim.match import Match  # noqa: E402

UPG = {"wide": 0.15, "default": 0.35, "tall": 0.60}
SEND = {"s00": 0.0, "s15": 0.15, "s30": 0.30, "s50": 0.50}
ELS = ["Fire", "Water", "Earth", "Air"]


def profile(kind, val, element, maze):
    p = copy.deepcopy(profiles.strategies()["balanced"])
    p["elements"] = [element]
    p["elementMode"] = "single"
    p["templates"] = [maze]
    if kind == "upg":
        p["upgradeShare"] = UPG[val]
    else:
        p["sendShare"] = SEND[val]
    return p


def job(args):
    exp, seed, maze, roster, ov = args
    t0 = time.time()
    if ov is not None:
        config.load(ov)
    reset_ids()
    m = Match(seed, max_time=4 * 3600)
    for i, (kind, val, el) in enumerate(roster):
        m.add_player(f"p{i + 1}", dict(controller=AI("custom", seed * 100 + i, profile(kind, val, el, maze)),
                                        isBot=True))
    m.start()
    while m.phase == "running":
        m.step(0.1)
    places = [m.players[f"p{i + 1}"].placement for i in range(len(roster))]
    return dict(exp=exp, seed=seed, maze=maze, roster=roster, places=places, duration=round(m.time, 1),
                wall=round(time.time() - t0, 2))


def jobs_for(only, seeds, mazes, ov):
    jobs = []
    if "upgrades" in only:
        pairs = [("wide", "default"), ("tall", "default"), ("wide", "tall")]
        for maze in mazes:
            for a, b in pairs:
                for s in seeds:
                    el = ELS[s % 4]
                    jobs.append(("upgrades", s, maze, [("upg", a, el), ("upg", b, el)], ov))
                    jobs.append(("upgrades", s, maze, [("upg", b, el), ("upg", a, el)], ov))
    if "sends" in only:
        keys = list(SEND)
        for n in (4, 8):
            for g in range(1, len(seeds) * 2 + 1):
                rot = g % len(keys)
                roster = []
                for i in range(n):
                    roster.append(("send", keys[(i + rot) % len(keys)], ELS[(i + g // len(keys)) % 4]))
                jobs.append((f"sends{n}", g, mazes[g % len(mazes)], roster, ov))
    return jobs


def analyse(res):
    out = {}
    acc = {}
    for r in res:
        if r["exp"] == "upgrades":
            a, b = r["roster"][0][1], r["roster"][1][1]
            pa, pb = r["places"]
            s = 0.5 if pa == pb else (1.0 if pa == 1 else 0.0)
            for key, v in (((a, b, r["maze"]), s), ((b, a, r["maze"]), 1 - s)):
                c = acc.setdefault(key, [0.0, 0])
                c[0] += v
                c[1] += 1
    up = {}
    for (a, b, mz), (k, n) in sorted(acc.items()):
        up[f"{a} vs {b} @ {mz}"] = RM.rate(k, n)
    out["upgrades"] = up
    for n in (4, 8):
        rs = [r for r in res if r["exp"] == f"sends{n}"]
        if not rs:
            continue
        by = {}
        for r in rs:
            firsts = sum(1 for p in r["places"] if p == 1)
            for (kind, val, el), p in zip(r["roster"], r["places"]):
                a = by.setdefault(val, dict(w=0.0, sc=0.0, k=0))
                a["w"] += (1 / firsts) if p == 1 else 0
                a["sc"] += (n - p) / (n - 1)
                a["k"] += 1
        tab = {}
        for val, a in sorted(by.items()):
            row = RM.rate(a["w"], a["k"], fair=1 / n, band=None)
            m, lo, hi = RM.wilson(a["sc"], a["k"])
            row.update(placeScore=round(m, 3), placeScoreLo=round(lo, 3), placeScoreHi=round(hi, 3))
            tab[val] = row
        out[f"sends{n}"] = tab
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--seeds", type=int, default=6)
    ap.add_argument("--only", default="upgrades,sends")
    ap.add_argument("--mazes", default=",".join(RM.DEFAULT_MAZES))
    ap.add_argument("--set-file", default=None)
    ap.add_argument("--workers", type=int, default=os.cpu_count())
    ap.add_argument("--out", default=str(RM.OUT / "econ.json"))
    a = ap.parse_args()
    ov = RM.make_overrides(None, a.set_file)
    jobs = jobs_for(set(a.only.split(",")), list(range(1, a.seeds + 1)), a.mazes.split(","), ov)
    print("jobs:", len(jobs), flush=True)
    t0 = time.time()
    with Pool(a.workers) as p:
        res = list(p.imap_unordered(job, jobs, chunksize=1))
    rep = analyse(res)
    meta = dict(argv=" ".join(sys.argv[1:]), date=time.strftime("%Y-%m-%d"), wallSeconds=round(time.time() - t0),
                overrides={k: v for k, v in (ov or {}).items() if k != "Towers"})
    pathlib.Path(a.out).write_text(json.dumps(dict(meta=meta, analysis=rep, matches=res), separators=(",", ":")))
    for k, v in rep.get("upgrades", {}).items():
        print("  %-34s %s" % (k, RM.fmt(v)))
    for n in (4, 8):
        for val, r in rep.get(f"sends{n}", {}).items():
            print("  FFA%d send share %s: win %s  place score %.2f (%.2f-%.2f)" % (
                n, val, RM.fmt(r), r["placeScore"], r["placeScoreLo"], r["placeScoreHi"]))
    print("wrote", a.out, "in %.0f s" % (time.time() - t0))


if __name__ == "__main__":
    main()
