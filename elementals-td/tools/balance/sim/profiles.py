"""Strategy profiles for the simulations. A profile is an AI parameter table (same schema as
the difficulty entries in AITemplates.json), so strategies and AI difficulties share one engine."""
import copy

BASE = dict(
    thinkInterval=0.5, actionsPerThink=8, lookahead=12,
    templates=["tight_wallwise"], elementMode="cycle", elements=["Fire", "Water", "Earth", "Air"],
    upgradeMode="focus", maxUpgradeLevel=10, upgradeShare=0.35, upgradeStartWave=3,
    sendShare=0.0, sendStartWave=1, sendChunk=10, sendPlan=None, monsterPolicy="counter",
    targetPolicy="weakest", panicSeconds=0, sendTiming="wave", sendWindow=3, burstPerWave=0,
)

ALL_SENDABLE = ["grunt", "runner", "swarm", "armored", "tank", "regenerator", "healer", "shield",
                "splitter", "fire_elemental", "water_elemental", "earth_elemental", "air_elemental",
                "berserker", "crystal_beast", "frost_beast", "magma_beast", "storm_beast"]


SMART_PLAN = [
    dict(fromWave=1, pool=["grunt", "runner", "armored", "regenerator", "fire_elemental"]),
    dict(fromWave=8, pool=["tank", "air_elemental", "regenerator", "fire_elemental", "shield"]),
    dict(fromWave=15, pool=["earth_elemental", "air_elemental", "water_elemental", "fire_elemental", "berserker"]),
    dict(fromWave=22, pool=["crystal_beast", "storm_beast", "frost_beast", "magma_beast"]),
]


def make(**kw):
    p = copy.deepcopy(BASE)
    p["sendPlan"] = copy.deepcopy(SMART_PLAN)
    if "sendPool" in kw:
        kw["sendPlan"] = [dict(fromWave=1, pool=kw.pop("sendPool"))]
    p.update(kw)
    return p


def strategies():
    s = {
        "defensive": make(),
        "balanced": make(sendShare=0.3, panicSeconds=20, burstPerWave=15),
        "offensive": make(sendShare=0.5, burstPerWave=15),
        "offensive_all": make(sendShare=0.5, burstPerWave=15, targetPolicy="all"),
    }
    for el in ["Fire", "Water", "Earth", "Air"]:
        s["mono_" + el] = make(sendShare=0.3, panicSeconds=20, burstPerWave=15, elementMode="single", elements=[el])
    return s
