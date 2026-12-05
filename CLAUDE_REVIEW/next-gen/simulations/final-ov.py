#!/usr/bin/env python3
"""FINAL (plan/13): overflow decision list - deadline in PLAYED matchdays; offline never sells. Usage: python3 final-ov.py out/final-ov.jsonl"""
import sys, json
from collections import defaultdict
import numpy as np
by = defaultdict(list)
for l in open(sys.argv[1]):
    r = json.loads(l); by[r['tag']].append(r)
print('| Variant | n | overløbsposter i alt | afgjort af ejer / auto | auto-salg før 6 spillede kampdage | poster ventende hen over offline-pause | længste offline-pause med ventende post (t) | kampdage spillet offline (skal være 0) | salg under fee | værdi/fee | Div 1 (t) median | titler % |')
print('|' + '---|' * 12)
for tag, rs in by.items():
    o = [r['ovStat'] for r in rs]
    ent = sum(x['byOwner'] + x['auto'] + x['open'] for x in o)
    vf = sum(x['valueME'] for x in o) / max(1e-9, sum(x['feeME'] for x in o))
    d1 = np.median([r['firstDiv1'] if r['firstDiv1'] is not None else np.nan for r in rs])
    t = sum(r['titles'] for r in rs) / max(1, sum(r['div1Seasons'] for r in rs))
    print(f"| {tag} | {len(rs)} | {ent} | {sum(x['byOwner'] for x in o)} / {sum(x['auto'] for x in o)} | {sum(x['autoEarly'] for x in o)} | {sum(x['pendingOffline'] for x in o)} | {max(x['maxOfflineH'] for x in o):.0f} | {sum(x['offlineMdAdvance'] for x in o)} | {sum(x['belowFee'] for x in o)} | {vf:.2f} | {d1:.1f} | {t*100:.1f} |")
