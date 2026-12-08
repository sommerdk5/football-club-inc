"""Strategy profiles for the simulations. A profile is an AI parameter table (same schema as
the difficulty entries in AITemplates.json), so strategies and AI difficulties share one engine."""
import copy

BASE = dict(
    thinkInterval=0.5, actionsPerThink=8, lookahead=12,
    templates=["tight_wallwise"], elementMode="cycle", elements=["Fire", "Water", "Earth", "Air"],
    upgradeMode="focus", maxUpgradeLevel=10, upgradeShare=0.35, upgradeStartWave=3,
    sendShare=0.0, sendStartWave=1, sendChunk=10, sendPool=["grunt"], monsterPolicy="first",
    targetPolicy="weakest", panicSeconds=0, sendTiming="wave", sendWindow=3,
)

ALL_SENDABLE = ["grunt", "runner", "swarm", "armored", "tank", "regenerator", "healer", "shield",
                "splitter", "fire_elemental", "water_elemental", "earth_elemental", "air_elemental",
                "berserker", "crystal_beast", "frost_beast", "magma_beast", "storm_beast"]


def make(**kw):
    p = copy.deepcopy(BASE)
    p.update(kw)
    return p


def strategies():
    s = {
        "defensive": make(),
        "balanced": make(sendShare=0.25, panicSeconds=20),
        "offensive": make(sendShare=0.55),
        "offensive_all": make(sendShare=0.55, targetPolicy="all"),
    }
    for el in ["Fire", "Water", "Earth", "Air"]:
        s["mono_" + el] = make(sendShare=0.25, panicSeconds=20, elementMode="single", elements=[el])
    return s
