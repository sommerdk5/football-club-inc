#!/usr/bin/env python3
"""Overflow at season end (plan/10 §4): frequency, size, stars, value; recruit->sell exploit (FARM)."""
import sys, json, gzip
from collections import defaultdict
import numpy as np
by = defaultdict(list)
for l in (gzip.open(sys.argv[1], "rt") if sys.argv[1].endswith(".gz") else open(sys.argv[1])):
    if l.strip(): r = json.loads(l); by[r['tag']].append(r)
print("tag | klubår | år m. overløb/100 | overløb/klubår | str. p50/p90/maks | andel 4-5* | nye (<1 klubår) andel | værdi pr. overløbsår (ME) | gebyrindt. i alt (ME/klubår) | % af optjent | tabt/klubår | titler | Div1 t | styrke t300")
for tag, rs in by.items():
    yrs = sum(r['career']['years'] for r in rs); L = [x for r in rs for x in r['career']['ovList']]
    n = np.array([x[0] for x in L]) if L else np.array([0])
    st4 = sum(x[1] for x in L) / max(1, n.sum()); new = sum(x[3] for x in L) / max(1, n.sum()); val = np.mean([x[2] for x in L]) if L else 0
    # fee income: incGrad + incAuto, in ME (final ME) per club year
    fee = np.mean([(r['career']['incGrad'] + r['career']['incAuto']) / max(1, r['cps'][-1]['ME']) / max(1, r['career']['years']) for r in rs])
    feeShare = np.mean([(r['career']['incGrad'] + r['career']['incAuto']) / max(1, r['cps'][-1]['earned']) for r in rs])
    lost = sum(r['age']['lost'] for r in rs) / max(1, yrs)
    t = sum(r['titles'] for r in rs) / max(1, sum(r['div1Seasons'] for r in rs))
    print(f"{tag} | {yrs} | {len(L)*100/max(1,yrs):.1f} | {n.sum()/max(1,yrs):.2f} | {np.percentile(n,50):.0f}/{np.percentile(n,90):.0f}/{n.max()} | {st4*100:.0f} % | {new*100:.0f} % | {val:.3f} | {fee:.3f} | {feeShare*100:.2f} % | {lost:.2f} | {t*100:.1f} % | {np.median([r['firstDiv1'] or 999 for r in rs]):.1f} | {np.median([r['cps'][-1]['S'] for r in rs]):.1f}")
