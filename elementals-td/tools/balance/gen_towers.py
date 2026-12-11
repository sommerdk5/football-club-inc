#!/usr/bin/env python3
"""Generate src/shared/Config/Towers.json: explicit stats for all 40 tower/level combinations.

The game reads only the explicit per-level rows; this script is just a convenient way to
(re)derive them from a handful of base values and growth rates. Hand-edit the JSON if a
single row needs a tweak, or change the parameters here and re-run.

Units: damage per hit, cooldown in seconds between attacks, range in grid cells
(measured from tower centre to monster centre), durations in seconds.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "src" / "shared" / "Config" / "Towers.json"

# Decision 15: identical prices for every element, level by level.
# Index 0 = build cost of level 1, index n = cost of upgrading to level n+1.
LEVEL_COSTS = [10, 15, 25, 40, 60, 90, 135, 200, 300, 450]
DAMAGE_GROWTH = 1.52  # per level; roughly tracks cost growth so gold-efficiency stays flat-ish

# 9 Dec tuning (owner decisions O-1/O-2), see docs/balance/BALANCE_REPORT.md "9 Dec tuning":
#  * Fire  = area + burn: splash 35 % -> 27 %, damage 10.5 -> 11.4, range 2.75 -> 2.85.
#  * Water = control: slow 25 % for 2 s -> 30 % for 3 s, range 2.75 -> 3.05, damage 13 -> 12.1,
#    lower damage growth (1.50) so Water is not the late-game default.
#  * Earth = heavy single target + armour pierce: cooldown 1.8 -> 1.4, damage 21 -> 18.85,
#    pierce 50 % -> 80 % (+4 %/level, cap 98 %).
#  * Air   = fast + chain, long range when upgraded: cooldown 0.5 -> 0.7, damage 7 -> 8.15,
#    chain 60 % -> 50 %, range 3.0 -> 2.65 but +0.18 per level (longest range from level 6),
#    damage growth 1.57.
# 9 Dec tuning round 2 (BALANCE_REPORT.md "9 Dec tuning round 2"):
#  * Fire  damage 11.4 -> 11.8 (Fire was ~30 % vs all builds).
#  * Water damage 12.1 -> 12.4, growth 1.50 -> 1.49, slow 30 % -> 27 % (more early power for
#    offence mirrors, less late/support value; the slow was the core of the Water-pair and all-four
#    mixes).
#  * Air   damage growth 1.57 -> 1.58 (late game on long mazes).
# Alpha balance round 3 (BALANCE_REPORT.md "Round 3 (alpha)"):
#  * Air   = fewer, heavier hits and more base reach, less late growth: damage 8.15 -> 9.3, cooldown
#    0.7 -> 0.8 s (same L1 DPS, still the fastest tower), range 2.65 -> 2.9 but +0.12/level (was +0.18;
#    L10 3.98 = still the longest), growth 1.58 -> 1.55. Air lost the long tight maze to armoured
#    bosses and short base reach while it dominated short/open mazes through upgrades.
#  * Water damage 12.4 -> 12.6 (weak in offence mirrors and overall); Fire 11.8 -> 11.65 and Earth
#    18.85 -> 19.3 to rebalance after Elements.weakMult 0.75 -> 0.85 and lower boss armour.
BASE = {
    "Fire": dict(damage=11.65, cooldown=1.0, range=2.85,
                 special=dict(kind="splash_burn", splashRadius=1.0, splashPct=0.27,
                              burnDps=0.25, burnDuration=3.0)),
    "Water": dict(damage=12.6, cooldown=1.0, range=3.05, damageGrowth=1.49,
                  special=dict(kind="slow", slowPct=0.27, slowDuration=3.0)),
    "Earth": dict(damage=19.3, cooldown=1.4, range=3.0,
                  special=dict(kind="pierce", armorPierce=0.8, pierceCap=0.98)),
    "Air": dict(damage=9.3, cooldown=0.8, range=2.9, rangePerLevel=0.12, damageGrowth=1.55,
                special=dict(kind="chain", chainTargets=1, chainPct=0.5, chainRange=1.5)),
}

VISUAL = {
    "Fire": dict(color=[255, 112, 48], symbol="flame", shape="spire"),
    "Water": dict(color=[52, 152, 255], symbol="drop", shape="dome"),
    "Earth": dict(color=[118, 168, 72], symbol="crystal", shape="block"),
    "Air": dict(color=[214, 240, 255], symbol="swirl", shape="ring"),
}


def special_for(element, lvl, base=None):
    """Level scaling of the special. Every scaled value starts from the base table, so tuning
    experiments can override it (run_matrix.py --tower-base)."""
    s = dict((base or BASE)[element]["special"])
    k = lvl - 1
    if s["kind"] == "splash_burn":
        # burnDps is a fraction of the hit damage per second
        s["splashRadius"] = round(s["splashRadius"] + s.pop("splashRadiusPerLevel", 0.05) * k, 2)
        s["burnDuration"] = round(s["burnDuration"] + 0.1 * k, 2)
    elif s["kind"] == "slow":
        cap = s.pop("slowCap", 0.43)
        s["slowPct"] = round(min(s["slowPct"] + s.pop("slowPerLevel", 0.02) * k, cap), 2)
        s["slowDuration"] = round(s["slowDuration"] + 0.1 * k, 2)
    elif s["kind"] == "pierce":
        cap = s.pop("pierceCap", 0.86)
        s["armorPierce"] = round(min(s["armorPierce"] + s.pop("piercePerLevel", 0.04) * k, cap), 2)
    elif s["kind"] == "chain":
        s["chainTargets"] = s["chainTargets"] + k // s.pop("chainEveryLevels", 3)  # 1,1,1,2,2,2,3,3,3,4
    return s


def build(base_table=None, level_costs=None, damage_growth=None, damage_scale=1.0):
    """Returns the Towers.json table. Arguments let tools/balance experiments try variants
    in memory; with no arguments the module constants above are used."""
    base_table = base_table or BASE
    level_costs = level_costs or LEVEL_COSTS
    growth = damage_growth or DAMAGE_GROWTH
    towers = {}
    for element, base in base_table.items():
        levels = []
        total = 0
        for lvl in range(1, 11):
            total += level_costs[lvl - 1]
            dmg = round(base["damage"] * damage_scale * base.get("damageGrowth", growth) ** (lvl - 1), 1)
            rng = round(base["range"] + base.get("rangePerLevel", 0.1) * (lvl - 1), 2)
            levels.append(dict(
                level=lvl,
                cost=level_costs[lvl - 1],
                totalInvestment=total,
                damage=dmg,
                cooldown=base["cooldown"],
                range=rng,
                special=special_for(element, lvl, base_table),
                tint=round((lvl - 1) / 9, 3),  # 0 = base colour, 1 = fully energised
                pips=lvl,  # visual level indicator: number of rings/pips on the model
            ))
        towers[element] = dict(id=element, name=element.upper(), **VISUAL[element], levels=levels)
    return dict(
        _comment="Generated by tools/balance/gen_towers.py. Values are balance hypotheses, not final.",
        sellRefund=0.75,
        levelCosts=level_costs,
        towers=towers,
    )


if __name__ == "__main__":
    OUT.write_text(json.dumps(build(), indent=1) + "\n")
    print("wrote", OUT)
