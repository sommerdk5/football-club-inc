#!/usr/bin/env python3
"""Element balance matrix (measurement only; changes no Config or Logic).

Experiments (each run on every maze template given by --mazes, default tight + loose):
  builds      2p, balanced strategy, every ordered pair of 8 builds incl. mirrors:
              mono F / W / E / A  (= the element-vs-element 4x4 matrix)
              mixed WE (Water+Earth), FA (Fire+Air), WF (Water+Fire), FWEA (all four, cycled)
  strategies  2p, mono builds crossed with defensive / balanced / offensive.
              --quick: the def-vs-def and off-vs-off 4x4 element matrices (bal-vs-bal = builds).
              --full : additionally every cross-strategy pair (12x12 minus the bal block).
  ffa         free-for-all with 2/4/6/8/10 players, ceil(seats/N) games per N. Every seat gets a seeded random
              (strategy, mono element); elements and strategies are dealt from shuffled blocks so
              each appears ~equally often. Every seat is measured (each one is a "focal" player
              against a random field). One maze per game, alternating.
State snapshots (gold, income, lives, nominal DPS total and per tower element, alive) at minutes
10/20/30/45 for every player of every match.

Win rates carry Wilson 95 % intervals. A 2p cell is FLAGGED when it is outside 45-55 % and its
interval excludes 50 %; an FFA row when its interval excludes the fair share 1/N.

Usage (from elementals-td/):
  python3 tools/balance/run_matrix.py --quick                 # ~15 min on 4 cores
  python3 tools/balance/run_matrix.py --full                  # ~2 h on 4 cores
  python3 tools/balance/run_matrix.py --quick --estimate      # print job count + expected time only
  python3 tools/balance/run_matrix.py --only builds --seeds 6 --mazes tight_wallwise,medium_wallwise
  python3 tools/balance/run_matrix.py --render docs/balance/results/matrix.json out.md
  python3 tools/balance/run_matrix.py --quick --set '{"Elements":{"strongMult":1.4}}'
Default output: docs/balance/results/matrix.json + docs/balance/results/matrix.md.
"""
import argparse
import copy
import json
import math
import os
import pathlib
import random
import statistics
import sys
import time
from multiprocessing import Pool

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sim import config, profiles  # noqa: E402
from sim.ai import AI  # noqa: E402
from sim.board import reset_ids  # noqa: E402
from sim.match import Match  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "balance" / "results"

EL = {"F": "Fire", "W": "Water", "E": "Earth", "A": "Air"}
MONO = ["F", "W", "E", "A"]
MIXED = ["WE", "FA", "WF", "FWEA"]
STRATS = ["def", "bal", "off"]
STRAT_PROFILE = {"def": "defensive", "bal": "balanced", "off": "offensive"}
MINUTES = (10, 20, 30, 45)
PLAYER_COUNTS = (2, 4, 6, 8, 10)
DEFAULT_MAZES = ["tight_wallwise", "loose_wallwise"]
Z = 1.96

MODES = {
    # seeds = match seeds per ordered pair per maze; ffa = games per player count
    # ffaSeats = seats measured per player count (games = ceil(seats / N), so cost per N is ~flat)
    "quick": dict(seeds=3, ffaSeats=48, cross=False),
    "full": dict(seeds=16, ffaSeats=240, cross=True),
}

# Rough single-core seconds per seat for one match (measured on the 9 Dec 2026 config, dt 0.1).
# Only used for the run-time estimate; the real per-job times are stored in the JSON.
SEAT_COST = {
    "tight": {"def": 6.0, "bal": 2.5, "off": 0.6},
    "loose": {"def": 1.0, "bal": 0.8, "off": 0.35},
}


# ------------------------------------------------------------------------------- builds
def build_profile(key, maze):
    """key = '<strat>:<letters>', e.g. 'bal:F', 'def:WE', 'off:FWEA'."""
    strat, letters = key.split(":")
    p = copy.deepcopy(profiles.strategies()[STRAT_PROFILE[strat]])
    els = [EL[c] for c in letters]
    p["elements"] = els
    p["elementMode"] = "single" if len(els) == 1 else "cycle"
    p["templates"] = [maze]
    return p


def maze_kind(maze):
    return "tight" if maze.startswith("tight") else "loose"


def est_cost(job):
    _, _, maze, roster, _, _ = job
    c = SEAT_COST.get(maze_kind(maze), SEAT_COST["tight"])
    if maze.startswith("medium"):
        c = {k: (SEAT_COST["tight"][k] + SEAT_COST["loose"][k]) / 2 for k in c}
    return sum(c[k.split(":")[0]] for k in roster)


# ------------------------------------------------------------------------------- worker
def _snap(m, pid):
    b = m.players[pid].board
    by = {}
    for t in b.towers:
        by[t.element] = by.get(t.element, 0.0) + t.row["damage"] / t.row["cooldown"]
    return dict(gold=b.gold, income=b.income, lives=max(0, b.lives), towers=len(b.towers),
                dps=round(sum(by.values()), 1), dpsBy={k: round(v, 1) for k, v in by.items()},
                alive=not b.eliminated)


def _job(job):
    exp, seed, maze, roster, dt, ov = job
    t0 = time.time()
    if ov is not None:
        config.load(ov)
    reset_ids()
    m = Match(seed, max_time=4 * 3600)
    pids = []
    for i, key in enumerate(roster):
        pid = f"p{i + 1}"
        m.add_player(pid, dict(controller=AI("custom", seed * 100 + i, build_profile(key, maze)), isBot=True))
        pids.append(pid)
    m.start()
    marks = [mm * 60 for mm in MINUTES]
    samples = {}
    while m.phase == "running":
        m.step(dt)
        if marks and m.time >= marks[0] - 1e-9:
            samples[int(marks[0] // 60)] = {pid: _snap(m, pid) for pid in pids}
            marks.pop(0)
    seats = []
    for pid in pids:
        p = m.players[pid]
        seats.append(dict(place=p.placement, waves=p.wavesSurvived, elimAt=p.eliminatedAt,
                          samples={mm: s[pid] for mm, s in samples.items()}))
    return dict(exp=exp, seed=seed, maze=maze, roster=roster, duration=round(m.time, 1),
                waves=m.waveIndex, seats=seats, wall=round(time.time() - t0, 2))


# ------------------------------------------------------------------------------- jobs
BUILD_LIST = MONO + MIXED


def make_overrides(set_json=None, set_file=None, tower_base=None):
    ov = {}
    if set_json:
        config._deep_update(ov, json.loads(set_json))
    if set_file:
        config._deep_update(ov, json.loads(pathlib.Path(set_file).read_text()))
    mp = ov.pop("MonsterPatch", None)
    if mp:  # {"titan": {"armor": 6}} patches entries of the Monsters list by id
        mons = copy.deepcopy(config.raw()["Monsters"]["monsters"])
        for mon in mons:
            if mon["id"] in mp:
                config._deep_update(mon, mp[mon["id"]])
        ov.setdefault("Monsters", {})["monsters"] = mons
        ov["_monsterPatch"] = mp
    tb = ov.pop("TowerBase", None)
    if tower_base:
        tb = tb or {}
        config._deep_update(tb, json.loads(tower_base))
    if tb:
        import gen_towers
        base = copy.deepcopy(gen_towers.BASE)
        config._deep_update(base, tb)
        ov["Towers"] = gen_towers.build(base)
        ov["_towerBase"] = tb
    return ov or None


def ffa_games_for(n, seats):
    return max(1, math.ceil(seats / n))


def make_jobs(only, seeds, ffa_seats, mazes, counts, cross, dt, ov):
    jobs = []
    if "builds" in only:
        builds = ["bal:" + b for b in BUILD_LIST]
        for maze in mazes:
            for a in builds:
                for b in builds:
                    for s in seeds:
                        jobs.append(("builds", s, maze, [a, b], dt, ov))
    if "strategies" in only:
        ents = [f"{st}:{e}" for st in STRATS for e in MONO]
        for maze in mazes:
            for a in ents:
                for b in ents:
                    sa, sb = a.split(":")[0], b.split(":")[0]
                    if sa == sb == "bal":
                        continue  # identical to the builds 4x4 block
                    if sa != sb and not cross:
                        continue
                    for s in seeds:
                        jobs.append(("strategies", s, maze, [a, b], dt, ov))
    if "ffa" in only:
        for n in counts:
            for g in range(1, ffa_games_for(n, ffa_seats) + 1):
                rng = random.Random(n * 100003 + g)
                els, sts = [], []
                while len(els) < n:
                    blk = MONO[:]
                    rng.shuffle(blk)
                    els += blk
                while len(sts) < n:
                    blk = STRATS[:]
                    rng.shuffle(blk)
                    sts += blk
                roster = [f"{s}:{e}" for s, e in zip(sts[:n], els[:n])]
                jobs.append((f"ffa{n}", g, mazes[(g - 1) % len(mazes)], roster, dt, ov))
    return jobs


# ------------------------------------------------------------------------------- stats
def wilson(k, n, z=Z):
    if n == 0:
        return None, None, None
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return p, max(0.0, c - h), min(1.0, c + h)


def rate(k, n, fair=0.5, band=(0.45, 0.55)):
    p, lo, hi = wilson(k, n)
    if p is None:
        return dict(n=0)
    flag = (lo > fair or hi < fair) and (band is None or not (band[0] <= p <= band[1]))
    return dict(n=n, wins=round(k, 2), p=round(p, 3), lo=round(lo, 3), hi=round(hi, 3), flag=bool(flag))


def duel_score(r):
    """Score of seat 1 in a 2p match: 1 win, 0.5 shared placement, 0 loss."""
    a, b = r["seats"][0]["place"], r["seats"][1]["place"]
    return 0.5 if a == b else (1.0 if a == 1 else 0.0)


def pair_matrix(results, keys):
    """cell[a][b]: a's score vs b over both seats; mirror cells use seat-1 score (seat bias)."""
    acc = {a: {b: [0.0, 0] for b in keys} for a in keys}
    for r in results:
        a, b = r["roster"]
        s1 = duel_score(r)
        if a == b:
            acc[a][a][0] += s1
            acc[a][a][1] += 1
        else:
            acc[a][b][0] += s1
            acc[a][b][1] += 1
            acc[b][a][0] += 1 - s1
            acc[b][a][1] += 1
    return {a: {b: rate(*acc[a][b]) for b in keys} for a in keys}


def totals(results, keys, filt=None):
    """Each key's pooled score vs every *other* key in `keys` (mirrors excluded)."""
    acc = {k: [0.0, 0] for k in keys}
    for r in results:
        a, b = r["roster"]
        if a == b or a not in acc or b not in acc:
            continue
        if filt and not (filt(a) and filt(b)):
            continue
        s1 = duel_score(r)
        acc[a][0] += s1
        acc[a][1] += 1
        acc[b][0] += 1 - s1
        acc[b][1] += 1
    return {k: rate(*v) for k, v in acc.items()}


def seat_bias(results):
    k = sum(duel_score(r) for r in results)
    return rate(k, len(results))


def ffa_table(results, n, group):
    """group(key) -> label. Win = 1st place (shared 1st split). Placement score (N-place)/(N-1)."""
    acc = {}
    for r in results:
        firsts = sum(1 for s in r["seats"] if s["place"] == 1)
        for key, s in zip(r["roster"], r["seats"]):
            a = acc.setdefault(group(key), dict(w=0.0, places=[], scores=[]))
            a["w"] += (1 / firsts) if s["place"] == 1 else 0
            a["places"].append(s["place"])
            a["scores"].append((n - s["place"]) / (n - 1))
    out = {}
    for g, a in sorted(acc.items()):
        k = len(a["places"])
        sc = a["scores"]
        # Score is bounded in [0, 1], so its variance <= m(1-m): the Wilson interval on the mean is a
        # conservative 95 % interval (and stays sane for tiny or zero-variance samples).
        m, lo, hi = wilson(sum(sc), k)
        row = rate(a["w"], k, fair=1 / n, band=None)
        row.update(fair=round(1 / n, 3), meanPlace=round(statistics.mean(a["places"]), 2),
                   placeScore=round(m, 3), placeScoreLo=round(lo, 3), placeScoreHi=round(hi, 3),
                   placeFlag=bool((lo > 0.5 or hi < 0.5) and not (0.45 <= m <= 0.55)))
        out[g] = row
    return out


def snapshots(results, group, by_maze=False):
    """Per group and minute: alive fraction (incl. winners of matches already over) and means over
    players alive in matches still running."""
    acc = {}
    for r in results:
        for key, s in zip(r["roster"], r["seats"]):
            g = group(key) + (" @ " + r["maze"] if by_maze else "")
            for mm in MINUTES:
                a = acc.setdefault(g, {}).setdefault(mm, dict(n=0, alive=0, rows=[]))
                a["n"] += 1
                if s["elimAt"] is None or s["elimAt"] > mm * 60:
                    a["alive"] += 1
                snap = s["samples"].get(mm) or s["samples"].get(str(mm))
                if snap and snap["alive"]:
                    a["rows"].append(snap)
    out = {}
    for g, by in sorted(acc.items()):
        out[g] = {}
        for mm, a in sorted(by.items()):
            rows = a["rows"]
            row = dict(players=a["n"], aliveFrac=round(a["alive"] / a["n"], 3), sampled=len(rows))
            for k in ("gold", "income", "lives", "dps", "towers"):
                row[k] = round(statistics.mean(x[k] for x in rows), 1) if rows else None
            if rows:
                els = sorted({e for x in rows for e in x["dpsBy"]})
                row["dpsBy"] = {e: round(statistics.mean(x["dpsBy"].get(e, 0) for x in rows), 1) for e in els}
            out[g][mm] = row
    return out


def analyse(results, mazes):
    by_exp = {}
    for r in results:
        by_exp.setdefault(r["exp"], []).append(r)
    rep = {}
    mono_keys = ["bal:" + e for e in MONO]
    if "builds" in by_exp:
        res = by_exp["builds"]
        present = {k for r in res for k in r["roster"]}
        keys = ["bal:" + b for b in MONO + MIXED if "bal:" + b in present]
        e = dict(matrix=pair_matrix(res, keys), totals=totals(res, keys),
                 elementTotals=totals(res, mono_keys), seatBias=seat_bias(res), perMaze={})
        for mz in mazes:
            rm = [r for r in res if r["maze"] == mz]
            e["perMaze"][mz] = dict(matrix=pair_matrix(rm, keys), totals=totals(rm, keys),
                                    elementTotals=totals(rm, mono_keys), seatBias=seat_bias(rm))
        e["snapshots"] = snapshots(res, lambda k: k.split(":")[1], by_maze=True)
        rep["builds"] = e
    if "strategies" in by_exp:
        res = by_exp["strategies"] + [r for r in by_exp.get("builds", [])
                                      if all(k in mono_keys for k in r["roster"])]
        keys = [f"{st}:{e}" for st in STRATS for e in MONO]
        present = {k for r in res for k in r["roster"]}
        keys = [k for k in keys if k in present]
        e = dict(matrix=pair_matrix(res, keys), seatBias=seat_bias(res), elementTotalsByStrategy={},
                 perMaze={})
        for st in STRATS:
            sk = [f"{st}:{x}" for x in MONO]
            e["elementTotalsByStrategy"][st] = totals(res, sk)
        cross = [r for r in res if r["roster"][0].split(":")[0] != r["roster"][1].split(":")[0]]
        if cross:
            e["crossStrategyTotals"] = totals(cross, keys)
            e["strategyTotalsCross"] = _strategy_totals(cross)
        for mz in mazes:
            rm = [r for r in res if r["maze"] == mz]
            e["perMaze"][mz] = {st: totals(rm, [f"{st}:{x}" for x in MONO]) for st in STRATS}
        e["snapshots"] = snapshots(res, lambda k: k, by_maze=True)
        rep["strategies"] = e
    ffa = {}
    for name, res in sorted(by_exp.items()):
        if not name.startswith("ffa"):
            continue
        n = int(name[3:])
        ffa[n] = dict(games=len(res), byElement=ffa_table(res, n, lambda k: EL[k.split(":")[1]]),
                      byStrategy=ffa_table(res, n, lambda k: STRAT_PROFILE[k.split(":")[0]]),
                      byBuild=ffa_table(res, n, lambda k: k),
                      meanDurationMin=round(statistics.mean(r["duration"] for r in res) / 60, 1),
                      snapshotsByElement=snapshots(res, lambda k: EL[k.split(":")[1]]))
    if ffa:
        rep["ffa"] = ffa
    return rep


def _strategy_totals(res):
    acc = {}
    for r in res:
        a, b = (k.split(":")[0] for k in r["roster"])
        s1 = duel_score(r)
        for x, y, s in ((a, b, s1), (b, a, 1 - s1)):
            c = acc.setdefault(x, {}).setdefault(y, [0.0, 0])
            c[0] += s
            c[1] += 1
    return {x: {y: rate(*v) for y, v in row.items()} for x, row in acc.items()}


# ------------------------------------------------------------------------------- markdown
NAME = {"F": "Fire", "W": "Water", "E": "Earth", "A": "Air", "WE": "Water+Earth", "FA": "Fire+Air",
        "WF": "Water+Fire", "FWEA": "All four"}


def label(key):
    st, b = key.split(":")
    return NAME.get(b, b) if st == "bal" else f"{STRAT_PROFILE[st]} {NAME.get(b, b)}"


def fmt(c, pct=True):
    if not c or c.get("n", 0) == 0:
        return "-"
    f = (lambda v: "%d" % round(100 * v)) if pct else (lambda v: "%.2f" % v)
    s = "%s (%s–%s) n=%d" % (f(c["p"]), f(c["lo"]), f(c["hi"]), c["n"])
    return "**%s** !" % s if c.get("flag") else s


def md_matrix(mat, keys, mirror_note=True):
    lines = ["| row vs col | " + " | ".join(label(k) for k in keys) + " |",
             "|---" * (len(keys) + 1) + "|"]
    for a in keys:
        cells = []
        for b in keys:
            c = mat[a][b]
            cells.append(("seat1 " if a == b and mirror_note else "") + fmt(c))
        lines.append(f"| **{label(a)}** | " + " | ".join(cells) + " |")
    return lines


def md_totals(tot, keys=None):
    keys = keys or list(tot)
    lines = ["| Build | win % (95 % CI) |", "|---|---|"]
    for k in keys:
        lines.append(f"| {label(k)} | {fmt(tot[k])} |")
    return lines


def md_snap(snap, groups, minutes=MINUTES, title_fn=lambda g: g, by_el=False):
    head = "| Group | min | players | alive | sampled | gold | income | lives | towers | nominal DPS |" + (" DPS by tower element |" if by_el else "")
    lines = [head, "|---" * (10 + (1 if by_el else 0)) + "|"]
    for g in groups:
        if g not in snap:
            continue
        for mm in minutes:
            r = snap[g].get(mm) or snap[g].get(str(mm))
            if not r:
                continue
            v = lambda k: "-" if r.get(k) is None else ("%g" % r[k])  # noqa: E731
            row = f"| {title_fn(g)} | {mm} | {r['players']} | {r['aliveFrac']:.2f} | {r['sampled']} | {v('gold')} | {v('income')} | {v('lives')} | {v('towers')} | {v('dps')} |"
            if by_el:
                row += " " + (", ".join(f"{e[0]} {x:g}" for e, x in r.get("dpsBy", {}).items()) or "-") + " |"
            lines.append(row)
    return lines


def _snap_title(fn):
    def t(g):
        k, mz = g.split(" @ ")
        return f"{fn(k)} ({mz.split('_')[0]})"
    return t


def render(data):
    meta = data["meta"]
    rep = data["analysis"]
    L = []
    L.append("# Elementals TD — balance matrix (%s)" % meta.get("label", "run"))
    L.append("")
    L.append("Generated by `python3 tools/balance/run_matrix.py %s` on %s. dt %.1f s, overrides: %s." % (
        meta["argv"], meta["date"], meta["dt"],
        json.dumps({k: v for k, v in (meta["overrides"] or {}).items() if k != "Towers"}) or "none"))
    L.append("")
    L.append("* Match seeds per ordered 2p pairing per maze: **%d** (%s). FFA: **%d** seats per player count "
             "(games = ceil(%d / N)); see the `games` / `seats` columns." % (
                 len(meta["seeds"]), ", ".join(map(str, meta["seeds"])), meta["ffaSeats"], meta["ffaSeats"]))
    L.append("* Mazes: %s. Matches: %d. Wall time: %.0f s on %d workers (%.0f CPU-s)." % (
        ", ".join(meta["mazes"]), meta["matches"], meta["wallSeconds"], meta["workers"], meta["cpuSeconds"]))
    L.append("* Cells: `win% (Wilson 95 % CI) n=games`. **Bold + `!`** = outside 45–55 % *and* the interval "
             "excludes 50 % (FFA: excludes the fair share 1/N). Mirror cells (`seat1`) show seat-1's win "
             "rate (seat bias sanity check, expect ~50 %).")
    L.append("* Small samples are noisy: with n = 12 a 95 % interval is about ±25 points; only flagged cells "
             "are statistically distinguishable from 50 %. Ties (shared 1st) count ½.")
    L.append("")
    if "builds" in rep:
        b = rep["builds"]
        mono = ["bal:" + e for e in MONO]
        allk = [k for k in ("bal:" + x for x in MONO + MIXED) if k in b["matrix"]]
        L += ["## 1. Element vs element (2p, balanced strategy, both mazes pooled)", ""]
        L += md_matrix(b["matrix"], mono)
        L += ["", "Pooled vs the other three mono elements:", ""]
        L += ["| Element | all mazes | " + " | ".join(meta["mazes"]) + " |",
              "|---" * (2 + len(meta["mazes"])) + "|"]
        for k in mono:
            L.append(f"| {label(k)} | {fmt(b['elementTotals'][k])} | " + " | ".join(
                fmt(b["perMaze"][mz]["elementTotals"][k]) for mz in meta["mazes"]) + " |")
        L += ["", "Seat-1 win rate over all builds matches: %s; per maze: %s." % (
            fmt(b["seatBias"]), "; ".join(f"{mz} {fmt(b['perMaze'][mz]['seatBias'])}" for mz in meta["mazes"])), ""]
        for mz in meta["mazes"]:
            L += [f"### 1.{meta['mazes'].index(mz) + 1} Element matrix, maze `{mz}`", ""]
            L += md_matrix(b["perMaze"][mz]["matrix"], mono)
            L.append("")
        L += ["## 2. Mixed builds (2p, balanced strategy, both mazes pooled)", ""]
        L += md_matrix(b["matrix"], allk)
        L += ["", "Pooled vs all 7 other builds:", ""]
        L += ["| Build | all mazes | " + " | ".join(meta["mazes"]) + " |", "|---" * (2 + len(meta["mazes"])) + "|"]
        for k in allk:
            L.append(f"| {label(k)} | {fmt(b['totals'][k])} | " + " | ".join(
                fmt(b["perMaze"][mz]["totals"][k]) for mz in meta["mazes"]) + " |")
        L.append("")
    if "strategies" in rep:
        s = rep["strategies"]
        L += ["## 3. Strategies × elements (2p)", "",
              "Each element vs the other three mono elements when **both** players use the same strategy:", ""]
        L += ["| Strategy | " + " | ".join(EL[e] for e in MONO) + " |", "|---" * 5 + "|"]
        for st in STRATS:
            t = s["elementTotalsByStrategy"][st]
            L.append(f"| {STRAT_PROFILE[st]} | " + " | ".join(fmt(t.get(f"{st}:{e}")) for e in MONO) + " |")
        L.append("")
        for mz in meta["mazes"]:
            L += [f"Maze `{mz}`:", "", "| Strategy | " + " | ".join(EL[e] for e in MONO) + " |", "|---" * 5 + "|"]
            for st in STRATS:
                t = s["perMaze"][mz][st]
                L.append(f"| {STRAT_PROFILE[st]} | " + " | ".join(fmt(t.get(f"{st}:{e}")) for e in MONO) + " |")
            L.append("")
        if "crossStrategyTotals" in s:
            L += ["Cross-strategy games only (strategy differs), each (strategy, element) pooled:", ""]
            L += md_totals(s["crossStrategyTotals"])
            L += ["", "Strategy vs strategy (cross games):", ""]
            st = s["strategyTotalsCross"]
            L += ["| row vs col | " + " | ".join(STRAT_PROFILE[x] for x in STRATS) + " |", "|---" * 4 + "|"]
            for x in STRATS:
                L.append(f"| {STRAT_PROFILE[x]} | " + " | ".join(fmt(st.get(x, {}).get(y)) if x != y else "-" for y in STRATS) + " |")
            L.append("")
        for st in ("def", "off"):
            keys = [f"{st}:{e}" for e in MONO]
            if all(k in s["matrix"] for k in keys):
                L += [f"### 3.x {STRAT_PROFILE[st]} vs {STRAT_PROFILE[st]} element matrix (mazes pooled)", ""]
                L += md_matrix(s["matrix"], keys)
                L.append("")
    if "ffa" in rep:
        L += ["## 4. Free-for-all by player count", "",
              "Seats dealt a seeded random (strategy, mono element); every seat counted. Fair win share = 1/N, "
              "fair placement score = 0.50 (score = (N − place)/(N − 1), 1 = winner, 0 = first out; conservative Wilson CI).", ""]
        L += ["| N | games | mean length (min) | Element | seats | win % (CI) | fair | mean place | place score (CI) |",
              "|---|---|---|---|---|---|---|---|---|"]
        for n, f in sorted(rep["ffa"].items(), key=lambda kv: int(kv[0])):
            for el, r in f["byElement"].items():
                ps = "%.2f (%.2f–%.2f)" % (r["placeScore"], r["placeScoreLo"], r["placeScoreHi"])
                if r["placeFlag"]:
                    ps = "**%s** !" % ps
                L.append(f"| {n} | {f['games']} | {f['meanDurationMin']} | {el} | {r['n']} | {fmt(r)} | {round(100 * r['fair'])} | {r['meanPlace']} | {ps} |")
        L += ["", "By strategy:", "", "| N | Strategy | seats | win % (CI) | fair | mean place | place score (CI) |",
              "|---|---|---|---|---|---|---|"]
        for n, f in sorted(rep["ffa"].items(), key=lambda kv: int(kv[0])):
            for stn, r in f["byStrategy"].items():
                ps = "%.2f (%.2f–%.2f)" % (r["placeScore"], r["placeScoreLo"], r["placeScoreHi"])
                if r["placeFlag"]:
                    ps = "**%s** !" % ps
                L.append(f"| {n} | {stn} | {r['n']} | {fmt(r)} | {round(100 * r['fair'])} | {r['meanPlace']} | {ps} |")
        L.append("")
    L += ["## 5. Snapshots (minutes %s)" % "/".join(map(str, MINUTES)), "",
          "`alive` = fraction of players not yet eliminated at that minute (winners of matches that already "
          "ended count as alive). Other columns are means over players alive in matches still running. "
          "Nominal DPS = Σ damage/cooldown (ignores splash, burn, chain, slow, element multipliers).", ""]
    if "builds" in rep:
        L += ["### 2p builds (balanced strategy)", ""]
        L += md_snap(rep["builds"]["snapshots"], [f"{b} @ {mz}" for mz in meta["mazes"] for b in MONO + MIXED],
                     title_fn=_snap_title(lambda b: NAME[b]), by_el=True)
        L.append("")
    if "strategies" in rep:
        L += ["### 2p strategies × elements", ""]
        L += md_snap(rep["strategies"]["snapshots"],
                     [f"{st}:{e} @ {mz}" for mz in meta["mazes"] for st in ("def", "off") for e in MONO],
                     title_fn=_snap_title(label))
        L.append("")
    if "ffa" in rep:
        for n, f in sorted(rep["ffa"].items(), key=lambda kv: int(kv[0])):
            if int(n) in (4, 10):
                L += [f"### FFA {n} players, by element", ""]
                L += md_snap(f["snapshotsByElement"], [EL[e] for e in MONO])
                L.append("")
    return "\n".join(L) + "\n"


# ------------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--quick", action="store_true", help="3 seeds, 48 FFA seats per N, no cross-strategy (default)")
    g.add_argument("--full", action="store_true", help="16 seeds, 240 FFA seats per N, cross-strategy pairs")
    ap.add_argument("--seeds", type=int, help="override seeds per ordered pairing per maze")
    ap.add_argument("--ffa-seats", type=int, help="override FFA seats per player count (games = ceil(seats/N))")
    ap.add_argument("--cross", action="store_true", help="include cross-strategy 2p pairs")
    ap.add_argument("--only", default="builds,strategies,ffa", help="comma list of builds,strategies,ffa")
    ap.add_argument("--mazes", default=",".join(DEFAULT_MAZES), help="comma list of AITemplates.json templates")
    ap.add_argument("--players", default=",".join(map(str, PLAYER_COUNTS)), help="FFA player counts")
    ap.add_argument("--dt", type=float, default=0.1)
    ap.add_argument("--set", default=None, help="JSON config overrides (in memory only)")
    ap.add_argument("--set-file", default=None, help="JSON file with config overrides (merged after --set)")
    ap.add_argument("--tower-base", default=None,
                    help="JSON merged into gen_towers.BASE per element, e.g. '{\"Air\":{\"damage\":6}}'; "
                         "the Towers table is rebuilt in memory")
    ap.add_argument("--builds", default=None, help="2p builds to include, e.g. F,W,E,A (default all 8)")
    ap.add_argument("--workers", type=int, default=os.cpu_count())
    ap.add_argument("--estimate", action="store_true", help="print job count and expected time, then exit")
    ap.add_argument("--out", default=None, help="JSON path (default docs/balance/results/matrix.json)")
    ap.add_argument("--md", default=None, help="markdown path (default: JSON path with .md)")
    ap.add_argument("--label", default=None)
    ap.add_argument("--render", nargs=2, metavar=("JSON", "MD"), help="only re-render markdown from a JSON")
    a = ap.parse_args()

    if a.render:
        data = json.loads(pathlib.Path(a.render[0]).read_text())
        pathlib.Path(a.render[1]).write_text(render(data))
        print("wrote", a.render[1])
        return

    mode = MODES["full" if a.full else "quick"]
    seeds = list(range(1, (a.seeds or mode["seeds"]) + 1))
    ffa_seats = a.ffa_seats or mode["ffaSeats"]
    cross = a.cross or mode["cross"]
    only = set(a.only.split(","))
    mazes = a.mazes.split(",")
    known = config.CFG.AITemplates["templates"]
    for mz in mazes:
        if mz not in known:
            sys.exit(f"unknown maze template {mz!r}; known: {', '.join(known)}")
    counts = [int(x) for x in a.players.split(",")]
    ov = make_overrides(a.set, a.set_file, a.tower_base)
    if a.builds:
        global BUILD_LIST
        BUILD_LIST = a.builds.split(",")
    jobs = make_jobs(only, seeds, ffa_seats, mazes, counts, cross, a.dt, ov)
    jobs.sort(key=est_cost, reverse=True)  # longest first: better load balance
    est_cpu = sum(est_cost(j) for j in jobs)
    workers = max(1, a.workers)
    est_wall = est_cpu / workers * 1.1 + max((est_cost(j) for j in jobs), default=0) * 0.5
    kinds = {}
    for j in jobs:
        k = j[0] if not j[0].startswith("ffa") else "ffa"
        kinds[k] = kinds.get(k, 0) + 1
    print("jobs: %d (%s); seeds %d, FFA seats/N %d, mazes %s, cross %s" % (
        len(jobs), ", ".join(f"{k} {v}" for k, v in kinds.items()), len(seeds), ffa_seats, ",".join(mazes), cross))
    print("expected run time: ~%.0f min on %d workers (~%.0f CPU-min; estimate +-40 %%, config dependent)" % (
        est_wall / 60, workers, est_cpu / 60))
    sys.stdout.flush()
    if a.estimate:
        return

    t0 = time.time()
    results = []
    step = max(1, len(jobs) // 20)
    with Pool(workers) as pool:
        for i, r in enumerate(pool.imap_unordered(_job, jobs, chunksize=1), 1):
            results.append(r)
            if i % step == 0 or i == len(jobs):
                el = time.time() - t0
                print("  %4d/%d matches  %5.0f s elapsed  ~%4.0f s left" % (
                    i, len(jobs), el, el / i * (len(jobs) - i) * 0.9), flush=True)
    wall = time.time() - t0
    results.sort(key=lambda r: (r["exp"], r["maze"], r["roster"], r["seed"]))
    meta = dict(label=a.label or ("full" if a.full else "quick"), argv=" ".join(sys.argv[1:]),
                date=time.strftime("%Y-%m-%d"), dt=a.dt, overrides=ov, seeds=seeds, ffaSeats=ffa_seats,
                mazes=mazes, playerCounts=counts, cross=cross, matches=len(results), workers=workers,
                wallSeconds=round(wall, 1), cpuSeconds=round(sum(r["wall"] for r in results), 1),
                estimatedWallSeconds=round(est_wall), minutes=list(MINUTES))
    data = dict(meta=meta, analysis=analyse(results, mazes), matches=results)
    out = pathlib.Path(a.out) if a.out else OUT / "matrix.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, separators=(",", ":")))
    md = pathlib.Path(a.md) if a.md else out.with_suffix(".md")
    md.write_text(render(json.loads(out.read_text())))
    print("done in %.0f s (estimate was %.0f s); wrote %s and %s" % (wall, est_wall, out, md))
    print_headline(data["analysis"])


def print_headline(rep):
    if "builds" in rep:
        print("== element totals (2p, balanced, vs other mono elements)")
        for k, c in rep["builds"]["elementTotals"].items():
            print("  %-6s %s" % (label(k), fmt(c)))
        print("  seat-1 win rate:", fmt(rep["builds"]["seatBias"]))
    if "strategies" in rep:
        print("== element totals by strategy (same-strategy 2p)")
        for st, t in rep["strategies"]["elementTotalsByStrategy"].items():
            print("  %-4s " % st + "  ".join("%s %s" % (k.split(":")[1], fmt(c)) for k, c in t.items()))
        if "strategyTotalsCross" in rep["strategies"]:
            for x, row in rep["strategies"]["strategyTotalsCross"].items():
                print("  cross %-4s " % x + "  ".join("vs %s %s" % (y, fmt(c)) for y, c in row.items()))
    if "ffa" in rep:
        for n, f in sorted(rep["ffa"].items(), key=lambda kv: int(kv[0])):
            print("== FFA %s players (%d games)" % (n, f["games"]))
            for el, r in f["byElement"].items():
                print("  %-6s win %s  place %.2f  score %.2f" % (el, fmt(r), r["meanPlace"], r["placeScore"]))
            for st, r in f["byStrategy"].items():
                print("  %-9s win %s  place %.2f  score %.2f" % (st, fmt(r), r["meanPlace"], r["placeScore"]))


if __name__ == "__main__":
    main()
