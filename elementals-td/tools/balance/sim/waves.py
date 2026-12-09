"""Port of Logic/Waves.luau (including the exact seed formula and RNG call order)."""
import math
from .config import CFG
from .rng import Rng


def hp_mult(n):
    W = CFG.Waves
    k = n - 1
    m = 1 + W["hpLinear"] * k + W["hpQuadratic"] * k * k
    if n > W["hardAfterWave"]:
        m *= W["hardGrowth"] ** (n - W["hardAfterWave"])
    return m


def sent_hp_mult(current_wave):
    """Waves.sentHpMult (owner decision O-2): sent monsters follow the wave HP curve; wave 1 applies
    before the first wave."""
    return hp_mult(max(1, current_wave)) * CFG.Economy["sentHpWaveFactor"]


def speed_mult(n):
    W = CFG.Waves
    return min(1 + W["speedGrowthPerWave"] * (n - 1), W["maxSpeedMult"])


def bounty_mult(n):
    return 1 + CFG.Waves["bountyGrowthPerWave"] * (n - 1)


def base_count(n):
    W = CFG.Waves
    return min(W["baseCount"] + math.floor(W["countPerWave"] * (n - 1)), W["maxCount"])


def is_boss_wave(n):
    return n % CFG.Waves["bossEvery"] == 0


def unlocked(n):
    return [e["id"] for e in CFG.Waves["pool"] if e["fromWave"] <= n]


def units_for(mid, share):
    d = CFG.monsterById[mid]
    units = max(1, math.floor(share / d["hp"] + 0.5))
    group = d["specials"].get("groupSize")
    if group:
        units = max(group, units)
    return units


def generate(n, seed):
    W = CFG.Waves
    rng = Rng(seed * 7919 + n * 104729)
    hp, speed, bounty = hp_mult(n), speed_mult(n), bounty_mult(n)
    budget = base_count(n) * CFG.monsterById["grunt"]["hp"]
    unl = unlocked(n)
    groups = []

    def add(mid, count, boss):
        groups.append(dict(id=mid, count=count,
                           hpMult=hp * (W["bossHpScale"] if boss else 1),
                           speedMult=speed, bountyMult=bounty, isBoss=boss))

    if is_boss_wave(n):
        escort = unl[rng.range(1, len(unl)) - 1]
        add(escort, units_for(escort, budget * W["bossEscortFraction"]), False)
        boss_id = "titan" if n % W["bossTitanEvery"] == 0 else "guardian"
        add(boss_id, 1, True)
    elif n == 1:
        add("grunt", units_for("grunt", budget), False)
    else:
        recent_from = max(1, len(unl) - 5)
        primary = unl[rng.range(recent_from, len(unl)) - 1]
        secondary = unl[rng.range(1, len(unl)) - 1]
        if secondary == primary:
            add(primary, units_for(primary, budget), False)
        else:
            add(primary, units_for(primary, budget * 0.6), False)
            add(secondary, units_for(secondary, budget * 0.4), False)
    total = sum(g["count"] for g in groups)
    return dict(index=n, isBoss=is_boss_wave(n), groups=groups, total=total)
