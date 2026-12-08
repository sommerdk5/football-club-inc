#!/usr/bin/env python3
"""Strategy simulations (task 3): defensive / balanced / offensive / mono-element, in solo,
2-player and 10-player matches, several seeds, state sampled at 5/10/20/30/45/60 minutes.

Usage:
  python3 tools/balance/run_strategies.py                 # full run -> docs/balance/results/strategies.json
  python3 tools/balance/run_strategies.py --quick         # fewer seeds
  python3 tools/balance/run_strategies.py --only duel     # one experiment (solo|duel|ffa|focus|allvs)
  python3 tools/balance/run_strategies.py --set '{"Economy":{"sentHpScalePerWave":0.3}}'
Timestep: --dt (default 0.2 s; the game runs 0.1 s). See README for the dt check.
"""
import argparse
import itertools
import json
import pathlib
import statistics
import sys
from multiprocessing import Pool

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sim import profiles, runner  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "balance" / "results"
CORE = ["defensive", "balanced", "offensive"]
MONO = ["mono_Fire", "mono_Water", "mono_Earth", "mono_Air"]


def _job(args):
    seed, roster, dt, ov = args
    S = profiles.strategies()
    players = [(f"p{i + 1}", S[name], seed * 100 + i) for i, name in enumerate(roster)]
    r = runner.run_match(seed, players, dt=dt, overrides=ov)
    r["roster"] = roster
    return r


def experiments(seeds):
    ex = {}
    allS = CORE + MONO
    ex["solo"] = [(s, [name]) for name in allS for s in seeds]
    # 2p: every ordered pair of core strategies (seat swap covers first-mover effects) + mono duels
    duel = [(a, b) for a in CORE for b in CORE if a != b]
    duel += [(a, b) for a in MONO for b in MONO if a != b]
    ex["duel"] = [(s, list(p)) for p in duel for s in seeds]
    ex["core"] = [(s, [a, b]) for a in CORE for b in CORE if a != b for s in seeds]
    # 10p free-for-all: 3 def, 3 bal, 3 off + 1 extra rotating by seed; and a mono-element table
    ffa = []
    for s in seeds:
        extra = CORE[s % 3]
        roster = ["defensive"] * 3 + ["balanced"] * 3 + ["offensive"] * 3 + [extra]
        # rotate seats so join order does not favour a strategy
        k = s % 10
        ffa.append((s, roster[k:] + roster[:k]))
        mono = (MONO * 3)[:10]
        ffa.append((s, mono[k:] + mono[:k]))
    ex["ffa"] = ffa
    # simultaneous attacks: 9 offensive players all targeting the weakest (= focus fire) vs 1 defender
    ex["focus"] = [(s, ["defensive"] + ["offensive"] * 9) for s in seeds]
    # "ALL" targeting vs single-target in 10p (income scaling of ALL)
    ex["allvs"] = [(s, ["offensive_all"] * 5 + ["offensive"] * 5) for s in seeds]
    return ex


def summarize(results):
    """Aggregate per strategy: mean waves survived, win rate, mean placement, samples by minute."""
    agg = {}
    for r in results:
        for i, name in enumerate(r["roster"]):
            p = r["players"][f"p{i + 1}"]
            a = agg.setdefault(name, dict(n=0, wins=0, place=[], waves=[], samples={}))
            a["n"] += 1
            a["wins"] += 1 if p["placement"] == 1 else 0
            a["place"].append(p["placement"])
            a["waves"].append(p["wavesSurvived"])
            for minute, snap in r["samples"].items():
                a["samples"].setdefault(minute, []).append(snap[f"p{i + 1}"])
    out = {}
    for name, a in agg.items():
        mins = {}
        for minute, snaps in sorted(a["samples"].items(), key=lambda kv: int(kv[0])):
            alive = [s for s in snaps if s["alive"]]
            row = dict(aliveFrac=round(len(alive) / len(snaps), 2))
            for k in ("gold", "income", "lives", "towers", "levels", "dps", "wavesCleared", "leaks",
                      "sentSpent", "sentBounty", "livesLostToSent"):
                row[k] = round(statistics.mean(s[k] for s in alive), 1) if alive else None
            mins[int(minute)] = row
        out[name] = dict(games=a["n"], winRate=round(a["wins"] / a["n"], 3),
                         meanPlacement=round(statistics.mean(a["place"]), 2),
                         meanWaves=round(statistics.mean(a["waves"]), 1),
                         minWaves=min(a["waves"]), maxWaves=max(a["waves"]), byMinute=mins)
    return out


def pairwise(results):
    """2p head-to-head win rates: wins[a][b] = fraction of a-vs-b games won by a."""
    w = {}
    for r in results:
        a, b = r["roster"]
        pa, pb = r["players"]["p1"], r["players"]["p2"]
        for (x, px), (y, py) in (((a, pa), (b, pb)), ((b, pb), (a, pa))):
            cell = w.setdefault(x, {}).setdefault(y, [0, 0])
            cell[1] += 1
            if px["placement"] == 1 and py["placement"] != 1:
                cell[0] += 1
            elif px["placement"] == py["placement"]:
                cell[0] += 0.5
    return {x: {y: round(v[0] / v[1], 2) for y, v in row.items()} for x, row in w.items()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true")
    ap.add_argument("--seeds", type=int, default=None)
    ap.add_argument("--only", default=None)
    ap.add_argument("--dt", type=float, default=0.2)
    ap.add_argument("--set", default=None)
    ap.add_argument("--out", default=None)
    a = ap.parse_args()
    n = a.seeds or (3 if a.quick else 6)
    seeds = list(range(1, n + 1))
    ov = json.loads(a.set) if a.set else None
    ex = experiments(seeds)
    names = [a.only] if a.only else list(ex)
    report = {}
    with Pool() as pool:
        for name in names:
            jobs = [(s, roster, a.dt, ov) for s, roster in ex[name]]
            res = pool.map(_job, jobs)
            entry = dict(summary=summarize(res))
            if name in ("duel", "core"):
                entry["pairwise"] = pairwise(res)
            entry["matches"] = [dict(seed=r["seed"], roster=r["roster"], duration=round(r["duration"]),
                                     waves=r["waves"],
                                     placements={k: v["placement"] for k, v in r["players"].items()})
                                for r in res]
            report[name] = entry
            print_summary(name, entry)
    if not a.only or a.out:
        OUT.mkdir(parents=True, exist_ok=True)
        path = pathlib.Path(a.out) if a.out else OUT / "strategies.json"
        path.write_text(json.dumps(dict(dt=a.dt, seeds=seeds, overrides=ov, experiments=report), indent=1))
        print("wrote", path)


def print_summary(name, entry):
    print(f"== {name}")
    for s, v in sorted(entry["summary"].items()):
        print("  %-14s games %3d win %5.2f place %5.2f waves %5.1f [%d..%d]" % (
            s, v["games"], v["winRate"], v["meanPlacement"], v["meanWaves"], v["minWaves"], v["maxWaves"]))
    if "pairwise" in entry:
        for x, row in sorted(entry["pairwise"].items()):
            print("    %-12s " % x + " ".join("%s:%.2f" % (y, v) for y, v in sorted(row.items())))
    sys.stdout.flush()


if __name__ == "__main__":
    main()
