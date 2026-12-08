"""Port of Logic/Combat.luau."""
from .config import CFG


def element_mult(tower_el, monster_el):
    E = CFG.Elements
    beats = E["beats"]
    if beats.get(tower_el) == monster_el:
        return E["strongMult"]
    if beats.get(monster_el) == tower_el:
        return E["weakMult"]
    return 1


def hit_damage(base, tower_el, monster, pierce=None):
    raw = base * element_mult(tower_el, monster.element)
    armor = monster.armor * (1 - (pierce or 0))
    return max(raw - armor, raw * CFG.Elements["minDamageFraction"])


def apply_damage(monster, amount):
    if amount <= 0:
        return 0
    if monster.shield and monster.shield > 0:
        absorbed = min(monster.shield, amount)
        monster.shield -= absorbed
        amount -= absorbed
    before = monster.hp
    monster.hp = max(0, monster.hp - amount)
    return before - monster.hp
