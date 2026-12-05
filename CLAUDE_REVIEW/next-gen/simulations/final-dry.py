#!/usr/bin/env python3
"""FINAL: dry first hours (short sessions) per seed and variant from final-dry.jsonl (sesTrace).
Usage: python3 final-dry.py out/final-dry.jsonl [hours=3]"""
import sys, json
from collections import defaultdict
H = float(sys.argv[2]) if len(sys.argv) > 2 else 3
by = defaultdict(dict)
for l in open(sys.argv[1]):
    r = json.loads(l); t = [x for x in r['trace'] if x['h'] < H]
    mx = cur = 0
    for x in t:
        cur = 0 if x['S'] else cur + 1; mx = max(mx, cur)
    fs = next((x['h'] for x in r['trace'] if x['sen'] > 0), None); fl = r['firstBest'].get('-1')
    capped = sum(1 for x in t if not x['S'] and x['paused'] and x['sen'] == 0 and x['unl'] == '11111')
    by[r['tag']][r['seed']] = (sum(x['S'] for x in t) / max(1, len(t)), mx, fs, fl, capped / max(1, len(t)))
tags = list(by)
print('| Variant | S-andel 0–%gt (gns.) | maks. tørre i træk: median / maks (værste seeds) | seeds med ≥10 tørre i træk | 1. senior (t, median / maks) | 1. ligakamp (t, median / maks) | tørre pga. "alt låst op, ingen senior, rekruttering på pause" |' % H)
print('|---|---|---|---|---|---|---|')
import statistics as S
for k in tags:
    v = by[k]; md = [x[1] for x in v.values()]; worst = sorted(v.items(), key=lambda kv: -kv[1][1])[:3]
    fs = [x[2] for x in v.values() if x[2] is not None]; fl = [x[3] for x in v.values() if x[3] is not None]
    print(f"| {k} | {S.mean(x[0] for x in v.values())*100:.0f} % | {S.median(md):.0f} / {max(md)} ({', '.join(f's{s} {x[1]}' for s, x in worst)}) | {sum(1 for x in md if x >= 10)} af {len(md)} | {S.median(fs):.2f} / {max(fs):.2f} | {S.median(fl) if fl else float('nan'):.2f} / {max(fl) if fl else float('nan'):.2f} | {S.mean(x[4] for x in v.values())*100:.0f} % |")
