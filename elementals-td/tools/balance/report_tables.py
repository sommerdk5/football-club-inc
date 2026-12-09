#!/usr/bin/env python3
"""Render markdown tables from docs/balance/results/*.json (used to build BALANCE_REPORT.md / AI.md).
Usage: python3 tools/balance/report_tables.py [strategies|ai|monsters]"""
import json
import pathlib
import sys

RES = pathlib.Path(__file__).resolve().parents[2] / "docs" / "balance" / "results"
COLS = ("aliveFrac", "gold", "income", "lives", "towers", "levels", "dps", "wavesCleared", "leaks",
        "sentSpent", "sentBounty", "livesLostToSent")


def strategies():
    d = json.loads((RES / "strategies.json").read_text())
    out = []
    for ex, entry in d["experiments"].items():
        out.append("### %s\n" % ex)
        out.append("| Strategy | Games | Win rate | Mean place | Mean waves | Min..max |")
        out.append("|---|---|---|---|---|---|")
        for s, v in sorted(entry["summary"].items()):
            out.append("| %s | %d | %.2f | %.2f | %.1f | %d..%d |" % (s, v["games"], v["winRate"], v["meanPlacement"],
                                                                     v["meanWaves"], v["minWaves"], v["maxWaves"]))
        if "pairwise" in entry:
            names = sorted(entry["pairwise"])
            out.append("\nHead-to-head (row's win rate vs column):\n")
            out.append("| | " + " | ".join(names) + " |")
            out.append("|---" * (len(names) + 1) + "|")
            for a in names:
                out.append("| %s | " % a + " | ".join("-" if a == b else "%.2f" % entry["pairwise"][a].get(b, float("nan"))
                                                     for b in names) + " |")
        out.append("\nState by minute (means over players still alive; `alive` = fraction alive):\n")
        out.append("| Strategy | Min | alive | gold | income | lives | towers | levels | DPS | waves cleared | leaks | sent gold | bounty from sends | lives lost to sends |")
        out.append("|---" * 14 + "|")
        for s, v in sorted(entry["summary"].items()):
            for m, r in v["byMinute"].items():
                out.append("| %s | %s | " % (s, m) + " | ".join("-" if r[c] is None else ("%g" % r[c]) for c in COLS) + " |")
        out.append("")
    return "\n".join(out)


def ai():
    d = json.loads((RES / "ai.json").read_text())["report"]
    order = ["Beginner", "Easy", "Normal", "Hard", "Expert", "Legendary"]
    out = ["| Difficulty | Solo waves (mean) | min..max | 1v1 win rate | 10-AI FFA mean place | 1+9 mean place |", "|---|---|---|---|---|---|"]
    for k in order:
        s = d["solo"][k]
        out.append("| %s | %.1f | %d..%d | %.2f | %.2f | %.2f |" % (k, s["mean"], s["min"], s["max"], d["duelWinRate"][k],
                                                                d["ffa"]["meanPlacement"][k], d["human"]["meanPlacement"][k]))
    out.append("\n1v1 head-to-head (row's win rate vs column):\n")
    out.append("| | " + " | ".join(order) + " |")
    out.append("|---" * 7 + "|")
    for a in order:
        out.append("| %s | " % a + " | ".join("-" if a == b else "%.2f" % d["duel"][a][b] for b in order) + " |")
    out.append("\nDuel length: mean %s min, max %s min. 10-AI FFA lengths (min): %s. 1+9 lengths (min): %s; human stand-in mean place %s." % (
        d["duelMinutes"]["mean"], d["duelMinutes"]["max"], d["ffa"]["minutes"], d["human"]["minutes"],
        d["human"]["meanPlacement"].get("HUMAN")))
    return "\n".join(out)


def monsters():
    d = json.loads((RES / "monster_value.json").read_text())
    mins = [str(m) for m in d["budget"]]
    out = ["Budget per test (gold): %s\n" % d["budget"],
           "| Monster | " + " | ".join("m%s lives/100g | m%s bounty %%" % (m, m) for m in mins) + " |",
           "|---" * (1 + 2 * len(mins)) + "|"]
    for mid, row in d["table"].items():
        out.append("| %s | " % mid + " | ".join("%.2f | %.1f" % (row[m]["livesPer100"], row[m]["bountyPct"]) for m in mins) + " |")
    return "\n".join(out)


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "strategies"
    print(dict(strategies=strategies, ai=ai, monsters=monsters)[which]())
