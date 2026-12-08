"""Port of Logic/TowerStats.luau."""
import math
from .config import CFG, tower_level

MAX_LEVEL = 10


def get(element, level):
    row = tower_level(element, level)
    assert row, f"unknown tower {element} L{level}"
    return row


def build_cost():
    return CFG.Towers["levelCosts"][0]


def upgrade_cost(level):
    if level >= MAX_LEVEL:
        return None
    return CFG.Towers["levelCosts"][level]


def total_investment(level):
    return sum(CFG.Towers["levelCosts"][:level])


def sell_value(level):
    return math.floor(total_investment(level) * CFG.Towers["sellRefund"])


def dps(element, level):
    r = get(element, level)
    return r["damage"] / r["cooldown"]
