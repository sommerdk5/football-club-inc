#!/usr/bin/env python3
"""Which monster is the best buy? For every purchasable monster, spend the same gold budget on it
against reference defenders and measure what the attacker gets for that gold.

Method: run a "balanced" strategy AI for seed s up to 5 s before minute T, snapshot (deepcopy)
the match, inject floor(budget / cost) purchases of monster X as a sent attack (same hpMult
rule as Match.sendMonsters), simulate 240 s, and compare against the same snapshot without the
attack (so the attack arrives together with the automatic wave). Metrics per 100 gold spent:
  lives  = lives taken from the defender
  bounty = gold the defender earned from killing the attack (bounty "gifted" back)
  income = permanent income the attacker gained
Budgets scale with the minute (a typical send at that point of the game).

Usage: python3 tools/balance/monster_value.py [--seeds 3] [--json out.json]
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
from sim import config, profiles  # noqa: E402
from sim.ai import AI  # noqa: E402
from sim.board import reset_ids  # noqa: E402
from sim.config import CFG  # noqa: E402
from sim.match import Match  # noqa: E402

MINUTES = (5, 10, 20, 30)
BUDGET = {5: 150, 10: 400, 20: 1200, 30: 2500, 40: 5000, 45: 7000}
DT = 0.1


def reference(seed, minute, defender="balanced"):
    reset_ids()
    m = Match(seed)
    m.add_player("def", dict(controller=AI("ref", seed, profiles.strategies()[defender]), isBot=True))
    m.add_player("att", dict(isBot=True))  # passive dummy so sends have a target/source
    m.players["att"].board.lives = 10 ** 9  # lab only: the dummy never dies
    m.start()
    # stop 5 s (transport time) before the wave that starts at `minute`, so the attack lands with it
    t_stop = minute * 60 - CFG.Economy["transportSeconds"]
    while m.time < t_stop - 1e-9 and m.phase == "running":
        m.step(DT)
    return m


def measure(args):
    seed, minute, mid, ov = args
    if ov:
        config.load(ov)
    base = reference(seed, minute)
    d = CFG.monsterById[mid]
    budget = BUDGET[minute]
    qty = budget // d["cost"]
    out = {}
    for variant in ("base", "attack"):
        m = copy.deepcopy(base)
        att = m.players["att"].board
        att.gold = 10 ** 6  # the dummy only exists to pay
        spent = 0
        if variant == "attack":
            sent = 0
            while sent < qty:
                q = qty - sent
                step = 10 if q >= 10 else (5 if q >= 5 else 1)  # quantity must be 1/5/10/MAX
                ok, why, data = m.command("att", dict(type="send", monster=mid, quantity=step, target="def"))
                if not ok:  # TARGET_FULL: board capacity (maxQueuedPerBoard) reached
                    break
                sent += step
                spent += data["cost"]
            att_spent = spent
        b = m.players["def"].board
        l0, k0 = b.lives, b.stats["goldFromSentKills"]
        t_end = m.time + 240
        while m.time < t_end - 1e-9 and m.phase == "running":
            m.step(DT)
        out[variant] = (l0 - max(0, b.lives), b.stats["goldFromSentKills"] - k0, b.eliminated)
    lives = out["attack"][0] - out["base"][0]
    return dict(seed=seed, minute=minute, id=mid, spent=att_spent, lives=lives,
                bounty=out["attack"][1], income=att_spent // d["cost"] * d["income"])


def run(seeds=3, overrides=None, monsters=None, minutes=MINUTES):
    if overrides:
        config.load(overrides)
    mons = monsters or [m["id"] for m in config.purchasable_monsters()]
    jobs = [(s, t, mid, overrides) for s in range(1, seeds + 1) for t in minutes for mid in mons]
    with Pool() as p:
        rows = p.map(measure, jobs)
    table = {}
    for mid in mons:
        table[mid] = {}
        for t in minutes:
            rs = [r for r in rows if r["id"] == mid and r["minute"] == t]
            sp = statistics.mean(r["spent"] for r in rs) or 1
            table[mid][t] = dict(
                livesPer100=round(100 * statistics.mean(r["lives"] for r in rs) / sp, 2),
                bountyPct=round(100 * statistics.mean(r["bounty"] for r in rs) / sp, 1),
                incomePct=round(100 * statistics.mean(r["income"] for r in rs) / sp, 1))
    return table


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seeds", type=int, default=3)
    ap.add_argument("--json")
    ap.add_argument("--set", help="JSON config overrides (in memory), e.g. '{\"Economy\":{\"sentHpWaveFactor\":1.0}}'")
    ap.add_argument("--monsters", help="comma-separated subset")
    ap.add_argument("--minutes", default=",".join(map(str, MINUTES)),
                    help="comma list from %s" % ",".join(map(str, BUDGET)))
    ap.add_argument("--set-file", help="JSON overrides file (run_matrix.py format, incl. TowerBase/MonsterPatch)")
    a = ap.parse_args()
    minutes = tuple(int(x) for x in a.minutes.split(","))
    ov = None
    if a.set or a.set_file:
        import run_matrix
        ov = run_matrix.make_overrides(a.set, a.set_file)
    table = run(a.seeds, ov, a.monsters.split(",") if a.monsters else None, minutes)
    print("%-16s " % "monster" + " ".join("  m%-2d lives/100g bounty%%" % t for t in minutes))
    for mid, row in table.items():
        print("%-16s " % mid + " ".join("  %14.2f %6.1f" % (row[t]["livesPer100"], row[t]["bountyPct"]) for t in minutes))
    if a.json:
        pathlib.Path(a.json).write_text(json.dumps(dict(budget={t: BUDGET[t] for t in minutes}, seeds=a.seeds,
                                                        overrides=ov, table=table), indent=1))


if __name__ == "__main__":
    main()
