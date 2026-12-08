"""Loads src/shared/Config/*.json exactly like Config/init.luau does.

`CFG` is a module-level singleton so every sim module sees the same tables. Tuning
experiments may call `load(overrides)` to patch values in memory (never written to disk).
"""
import copy
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[3]
CONFIG_DIR = ROOT / "src" / "shared" / "Config"

NAMES = ["Towers", "Monsters", "Elements", "Economy", "Waves", "Match"]


class _Cfg:
    pass


CFG = _Cfg()
_RAW = {}


def _read_all():
    raw = {}
    for n in NAMES:
        raw[n] = json.loads((CONFIG_DIR / f"{n}.json").read_text())
    p = CONFIG_DIR / "AITemplates.json"
    raw["AITemplates"] = json.loads(p.read_text()) if p.exists() else {"templates": {}, "difficulties": {}}
    return raw


def _deep_update(dst, src):
    for k, v in src.items():
        if isinstance(v, dict) and isinstance(dst.get(k), dict):
            _deep_update(dst[k], v)
        else:
            dst[k] = v


def load(overrides=None, raw=None):
    """(Re)build CFG from disk (or from `raw`), then apply nested `overrides` dict."""
    global _RAW
    base = copy.deepcopy(raw) if raw is not None else _read_all()
    if overrides:
        _deep_update(base, copy.deepcopy(overrides))
    _RAW = base
    CFG.Towers = base["Towers"]
    CFG.Monsters = base["Monsters"]
    CFG.Elements = base["Elements"]
    CFG.Economy = base["Economy"]
    CFG.Waves = base["Waves"]
    CFG.Match = base["Match"]
    CFG.AITemplates = base["AITemplates"]
    CFG.monsterById = {m["id"]: m for m in CFG.Monsters["monsters"]}
    CFG.towerElements = ["Fire", "Water", "Earth", "Air"]
    # speed caches
    CFG._towerRows = {el: t["levels"] for el, t in CFG.Towers["towers"].items()}
    return CFG


def raw():
    return copy.deepcopy(_RAW)


def tower_level(element, level):
    t = CFG._towerRows.get(element)
    if t is None or level < 1 or level > len(t):
        return None
    return t[level - 1]


def purchasable_monsters():
    return [m for m in CFG.Monsters["monsters"] if m["purchasable"]]


load()
