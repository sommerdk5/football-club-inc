#!/usr/bin/env python3
"""AI difficulty validation (task 5): the Python port of Logic/AI plays
  * solo survival per difficulty,
  * a 1v1 round robin between all six difficulties (both seats, several seeds),
  * a 1+9 "solo vs AI" match (a human stand-in + 9 AIs; ends when the human falls), and
  * a 10-AI free-for-all,
and checks the ordering Beginner < Easy < Normal < Hard < Expert < Legendary.

Usage: python3 tools/balance/run_ai.py [--seeds 4] [--only solo|duel|ffa|human]
Writes docs/balance/results/ai.json.
"""
import argparse
import json
import pathlib
import statistics
import sys
from multiprocessing import Pool

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sim import profiles, runner  # noqa: E402
from sim.config import CFG  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "balance" / "results"
ORDER = ["Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary"]


def _job(args):
    kind, seed, roster, dt = args
    players = []
    for i, name in enumerate(roster):
        prof = profiles.strategies()["balanced"] if name == "HUMAN" else name
        players.append((f"p{i + 1}", prof, seed * 1000 + i))
    if kind == "human":
        # p1 is a human stand-in (isBot = false) so the Match end rule "no human alive" applies
        import sim.runner as R
        from sim.ai import AI
        from sim.board import reset_ids
        from sim.match import Match
        reset_ids()
        m = Match(seed, max_time=4 * 3600)
        for pid, prof, aseed in players:
            c = AI("custom", aseed, prof) if not isinstance(prof, str) else AI(prof, aseed)
            m.add_player(pid, dict(controller=c, isBot=(pid != "p1")))
        m.start()
        m.run(dt)
        res = dict(seed=seed, duration=m.time, waves=m.waveIndex, players={
            pid: dict(placement=m.players[pid].placement, wavesSurvived=m.players[pid].wavesSurvived,
                      final=R.snapshot(m, pid)) for pid in m.order})
    else:
        res = runner.run_match(seed, players, dt=dt, sample=(kind != "duel"))
    res["roster"] = roster
    res["kind"] = kind
    return res


def jobs(seeds, only, dt):
    out = []
    if only in (None, "solo"):
        out += [("solo", s, [d], dt) for d in ORDER for s in seeds]
    if only in (None, "duel"):
        for i, a in enumerate(ORDER):
            for b in ORDER[i + 1:]:
                for s in seeds:
                    out.append(("duel", s, [a, b], dt))
                    out.append(("duel", s, [b, a], dt))
    if only in (None, "ffa"):
        base = ORDER + ["Normal", "Hard", "Expert", "Legendary"]
        for s in seeds:
            k = s % 10
            out.append(("ffa", s, base[k:] + base[:k], dt))
    if only in (None, "human"):
        bots = ["Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary", "Normal", "Hard", "Expert"]
        for s in seeds:
            k = s % 9
            out.append(("human", s, ["HUMAN"] + bots[k:] + bots[:k], dt))
    return out


def analyse(results):
    rep = {}
    solo = [r for r in results if r["kind"] == "solo"]
    if solo:
        rep["solo"] = {}
        for d in ORDER:
            w = [r["players"]["p1"]["wavesSurvived"] for r in solo if r["roster"][0] == d]
            rep["solo"][d] = dict(mean=round(statistics.mean(w), 1), min=min(w), max=max(w), all=w)
    duel = [r for r in results if r["kind"] == "duel"]
    if duel:
        tab = {a: {b: [0, 0] for b in ORDER if b != a} for a in ORDER}
        lengths = []
        for r in duel:
            a, b = r["roster"]
            pa, pb = r["players"]["p1"]["placement"], r["players"]["p2"]["placement"]
            sa = 1 if pa < pb else (0.5 if pa == pb else 0)
            tab[a][b][0] += sa
            tab[a][b][1] += 1
            tab[b][a][0] += 1 - sa
            tab[b][a][1] += 1
            lengths.append(r["duration"] / 60)
        rep["duel"] = {a: {b: round(v[0] / v[1], 2) for b, v in row.items()} for a, row in tab.items()}
        rep["duelWinRate"] = {a: round(sum(v[0] for v in row.values()) / sum(v[1] for v in row.values()), 2)
                              for a, row in tab.items()}
        rep["duelMinutes"] = dict(mean=round(statistics.mean(lengths), 1), max=round(max(lengths), 1))
    for kind in ("ffa", "human"):
        rs = [r for r in results if r["kind"] == kind]
        if not rs:
            continue
        place = {}
        waves = {}
        for r in rs:
            for i, name in enumerate(r["roster"]):
                p = r["players"][f"p{i + 1}"]
                place.setdefault(name, []).append(p["placement"])
                waves.setdefault(name, []).append(p["wavesSurvived"])
        rep[kind] = dict(
            meanPlacement={k: round(statistics.mean(v), 2) for k, v in place.items()},
            meanWaves={k: round(statistics.mean(v), 1) for k, v in waves.items()},
            minutes=[round(r["duration"] / 60, 1) for r in rs])
    return rep


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seeds", type=int, default=4)
    ap.add_argument("--only", default=None)
    ap.add_argument("--dt", type=float, default=0.1)
    a = ap.parse_args()
    seeds = list(range(1, a.seeds + 1))
    with Pool() as pool:
        res = pool.map(_job, jobs(seeds, a.only, a.dt))
    rep = analyse(res)
    print(json.dumps(rep, indent=1))
    if not a.only:
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / "ai.json").write_text(json.dumps(dict(seeds=seeds, dt=a.dt, report=rep), indent=1))
        print("wrote", OUT / "ai.json")


if __name__ == "__main__":
    main()
