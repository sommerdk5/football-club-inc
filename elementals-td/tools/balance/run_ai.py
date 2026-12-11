#!/usr/bin/env python3
"""AI difficulty validation (Track 7). The Python port of Logic/AI (tools/balance/sim/ai.py) plays
  * solo survival per difficulty,
  * a 1v1 round robin between all six difficulties (both seats, several seeds),
  * 1v1 matches of every difficulty against two human stand-ins:
      - "NOVICE": a new player (a loose maze that follows the monster route, two elements, random
        upgrades to L4, rare random sends, slow and sometimes distracted) - Beginner should lose to it;
      - "STRONG": a strong human (the "balanced" strategy: tight maze, all four elements,
        focused upgrades, 30 % of income on timed pushes at the weakest) - Legendary should beat it,
  * a 1+9 "solo vs AI" match (a human stand-in + 9 AIs; ends when the human falls), and
  * a 10-AI free-for-all,
and checks the ordering Beginner < Easy < Normal < Hard < Expert < Legendary.

Every number comes with a 95 % confidence interval: Wilson score interval for win rates (draws
count as half a win), Student-t interval for mean solo waves.

Usage: python3 tools/balance/run_ai.py [--seeds 8] [--only solo|duel|stand|ffa|human] [--out NAME]
Writes docs/alpha/<NAME>.json (default 07_ai_results.json) when run without --only.
"""
import argparse
import copy
import json
import math
import pathlib
import statistics
import sys
from multiprocessing import Pool

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sim import profiles, runner  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "alpha"  # docs/balance/** belongs to Track 5
ORDER = ["Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary"]

# t quantiles (two-sided 95 %) for small samples
_T95 = {1: 12.71, 2: 4.30, 3: 3.18, 4: 2.78, 5: 2.57, 6: 2.45, 7: 2.36, 8: 2.31, 9: 2.26, 10: 2.23,
        11: 2.20, 12: 2.18, 13: 2.16, 14: 2.14, 15: 2.13, 19: 2.09, 23: 2.07, 29: 2.05, 39: 2.02}


def novice_profile():
    """Stand-in for a new player (hypothesis, not measured on real players)."""
    return profiles.make(
        thinkInterval=1.0, actionsPerThink=1, lookahead=2, hesitate=0.2,
        templates=["loose_wallwise"], elementMode="cycle", elements=["Fire", "Water"],
        upgradeMode="random", maxUpgradeLevel=4, upgradeShare=0.15, upgradeStartWave=6,
        sendShare=0.05, sendStartWave=8, sendChunk=1, sendTiming="stream", burstPerWave=0,
        monsterPolicy="random", targetPolicy="random",
        sendPool=["grunt", "runner", "armored"])


def stand_in(name):
    if name == "NOVICE":
        return novice_profile()
    if name in ("STRONG", "HUMAN"):
        return copy.deepcopy(profiles.strategies()["balanced"])
    return name


def wilson(wins, n, z=1.96):
    if n == 0:
        return (0.0, 1.0)
    p = wins / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (round(max(0.0, c - h), 2), round(min(1.0, c + h), 2))


def mean_ci(xs):
    m = statistics.mean(xs)
    if len(xs) < 2:
        return (round(m, 1), round(m, 1))
    k = len(xs) - 1
    t = _T95.get(k) or next((v for kk, v in sorted(_T95.items()) if kk >= k), 1.96)
    h = t * statistics.stdev(xs) / math.sqrt(len(xs))
    return (round(m - h, 1), round(m + h, 1))


def _job(args):
    kind, seed, roster, dt = args
    players = []
    for i, name in enumerate(roster):
        players.append((f"p{i + 1}", stand_in(name), seed * 1000 + i))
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
        res = runner.run_match(seed, players, dt=dt, sample=False)
        for pid in res["players"]:
            res["players"][pid].pop("final", None)
    res["roster"] = roster
    res["kind"] = kind
    return res


def jobs(seeds, only, dt):
    out = []
    if only in (None, "solo"):
        out += [("solo", s, [d], dt) for d in ORDER + ["NOVICE", "STRONG"] for s in seeds]
    if only in (None, "duel"):
        for i, a in enumerate(ORDER):
            for b in ORDER[i + 1:]:
                for s in seeds:
                    out.append(("duel", s, [a, b], dt))
                    out.append(("duel", s, [b, a], dt))
    if only in (None, "stand"):
        for h in ("NOVICE", "STRONG"):
            for d in ORDER:
                for s in seeds:
                    out.append(("stand", s, [d, h], dt))
                    out.append(("stand", s, [h, d], dt))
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


def _pair_table(rs, names):
    tab = {}
    lengths = []
    for r in rs:
        a, b = r["roster"]
        pa, pb = r["players"]["p1"]["placement"], r["players"]["p2"]["placement"]
        sa = 1 if pa < pb else (0.5 if pa == pb else 0)
        tab.setdefault(a, {}).setdefault(b, [0, 0])
        tab.setdefault(b, {}).setdefault(a, [0, 0])
        tab[a][b][0] += sa
        tab[a][b][1] += 1
        tab[b][a][0] += 1 - sa
        tab[b][a][1] += 1
        lengths.append(r["duration"] / 60)
    return tab, lengths


def analyse(results):
    rep = {}
    solo = [r for r in results if r["kind"] == "solo"]
    if solo:
        rep["solo"] = {}
        for d in ORDER + ["NOVICE", "STRONG"]:
            w = [r["players"]["p1"]["wavesSurvived"] for r in solo if r["roster"][0] == d]
            if w:
                rep["solo"][d] = dict(mean=round(statistics.mean(w), 1), ci95=mean_ci(w),
                                      min=min(w), max=max(w), all=w)
    duel = [r for r in results if r["kind"] == "duel"]
    if duel:
        tab, lengths = _pair_table(duel, ORDER)
        rep["duel"] = {a: {b: dict(rate=round(v[0] / v[1], 2), n=v[1], ci95=wilson(v[0], v[1]))
                           for b, v in sorted(row.items(), key=lambda kv: ORDER.index(kv[0]))}
                       for a, row in sorted(tab.items(), key=lambda kv: ORDER.index(kv[0]))}
        rep["duelWinRate"] = {}
        for a, row in tab.items():
            w = sum(v[0] for v in row.values())
            n = sum(v[1] for v in row.values())
            rep["duelWinRate"][a] = dict(rate=round(w / n, 2), n=n, ci95=wilson(w, n))
        rep["duelMinutes"] = dict(mean=round(statistics.mean(lengths), 1), max=round(max(lengths), 1))
    stand = [r for r in results if r["kind"] == "stand"]
    if stand:
        tab, lengths = _pair_table(stand, ORDER)
        rep["standIn"] = {}
        for h in ("NOVICE", "STRONG"):
            if h in tab:
                rep["standIn"][h] = {d: dict(aiWinRate=round(1 - v[0] / v[1], 2), n=v[1],
                                             ci95=wilson(v[1] - v[0], v[1]))
                                     for d, v in sorted(tab[h].items(), key=lambda kv: ORDER.index(kv[0]))}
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
    ap.add_argument("--seeds", type=int, default=8)
    ap.add_argument("--only", default=None)
    ap.add_argument("--dt", type=float, default=0.1)
    ap.add_argument("--out", default="07_ai_results")
    a = ap.parse_args()
    seeds = list(range(1, a.seeds + 1))
    with Pool() as pool:
        res = pool.map(_job, jobs(seeds, a.only, a.dt))
    rep = analyse(res)
    print(json.dumps(rep, indent=1))
    if not a.only:
        OUT.mkdir(parents=True, exist_ok=True)
        path = OUT / (a.out + ".json")
        path.write_text(json.dumps(dict(seeds=seeds, dt=a.dt, report=rep), indent=1))
        print("wrote", path)


if __name__ == "__main__":
    main()
