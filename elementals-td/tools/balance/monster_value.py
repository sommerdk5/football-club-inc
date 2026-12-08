#!/usr/bin/env python3
"""Which monster is the best buy? For every purchasable monster, spend the same gold budget on it
against reference defenders and measure what the attacker gets for that gold.

Method: run a solo defensive AI (profiles.make()) for seed s up to minute T, snapshot (deepcopy)
the match, inject floor(budget / cost) purchases of monster X as a sent attack (same hpMult
rule as Match.sendMonsters), simulate 240 s, and compare against the same snapshot without the
attack. Metrics per 100 gold spent:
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
BUDGET = {5: 100, 10: 250, 20: 600, 30: 1200}
DT = 0.2


def reference(seed, minute, defender="defensive"):
    reset_ids()
    m = Match(seed)
    m.add_player("def", dict(controller=AI("ref", seed, profiles.strategies()[defender]), isBot=True))
    m.add_player("att", dict(isBot=True))  # passive dummy so sends have a target/source
    m.players["att"].board.lives = 10 ** 9  # lab only: the dummy never dies
    m.start()
    while m.time < minute * 60 - 1e-9 and m.phase == "running":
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
        if variant == "attack":
            sent = 0
            while sent < qty:
                q = min(50, qty - sent)
                # use the exact command path; quantity must be 1/5/10/MAX
                for step in (10, 5, 1):
                    if q >= step:
                        ok, why, _ = m.command("att", dict(type="send", monster=mid, quantity=step, target="def"))
                        assert ok, why
                        sent += step
                        break
        b = m.players["def"].board
        l0, k0 = b.lives, b.stats["goldFromSentKills"]
        t_end = m.time + 240
        while m.time < t_end - 1e-9 and m.phase == "running":
            m.step(DT)
        out[variant] = (l0 - max(0, b.lives), b.stats["goldFromSentKills"] - k0, b.eliminated)
    spent = qty * d["cost"]
    lives = out["attack"][0] - out["base"][0]
    return dict(seed=seed, minute=minute, id=mid, spent=spent, lives=lives,
                bounty=out["attack"][1], income=qty * d["income"])


def run(seeds=3, overrides=None, monsters=None):
    mons = monsters or [m["id"] for m in config.purchasable_monsters()]
    jobs = [(s, t, mid, overrides) for s in range(1, seeds + 1) for t in MINUTES for mid in mons]
    with Pool() as p:
        rows = p.map(measure, jobs)
    table = {}
    for mid in mons:
        table[mid] = {}
        for t in MINUTES:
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
    ap.add_argument("--set", help="JSON config overrides (in memory), e.g. '{\"Economy\":{\"sentHpScalePerWave\":0.3}}'")
    ap.add_argument("--monsters", help="comma-separated subset")
    a = ap.parse_args()
    table = run(a.seeds, json.loads(a.set) if a.set else None, a.monsters.split(",") if a.monsters else None)
    print("%-16s " % "monster" + " ".join("  m%-2d lives/100g bounty%%" % t for t in MINUTES))
    for mid, row in table.items():
        print("%-16s " % mid + " ".join("  %14.2f %6.1f" % (row[t]["livesPer100"], row[t]["bountyPct"]) for t in MINUTES))
    if a.json:
        pathlib.Path(a.json).write_text(json.dumps(dict(budget=BUDGET, table=table), indent=1))


if __name__ == "__main__":
    main()
