#!/usr/bin/env python3
"""MIG2 (plan/14) B3: F3a dimensioning, free BAL 1.000 h, margins to E6/D1. Usage: python3 mig2-rep.py out/mig2-rep2.jsonl [out/final-gates.jsonl(.gz) tag ...]"""
import sys, json, gzip
from collections import defaultdict
import numpy as np
by = defaultdict(list)
def load(f, keep=None):
    op = gzip.open if f.endswith('.gz') else open
    for l in op(f, 'rt'):
        r = json.loads(l)
        if keep is None or r['tag'] in keep: by[r['tag']].append(r)
load(sys.argv[1])
if len(sys.argv) > 2: load(sys.argv[2], set(sys.argv[3:]))
cp = lambda r, h: next((c for c in r['cps'] if c['h'] == h), r['cps'][-1])
print('| Variant | n | Div 1 (t, median; p10–p90) | margin til 45 t | D1-andel t200–1000 (median) | margin til 70 % | titler/Div 1-sæson (hele) | margin til 15 % | D1-nedrykning t0–300 | margin til 14,8 % | Div 10 / Div 5 (t) | F3a anvendt % / sprunget over % | fraskrevet løn % af skyldig |')
print('|' + '---|' * 13)
for t, R in by.items():
    d1 = [r['firstDiv1'] if r['firstDiv1'] is not None else 1e9 for r in R]
    sh = [r['winD1']['200-1000'][1] / max(1, r['winD1']['200-1000'][0]) for r in R]
    ti = sum(r['titles'] for r in R) / max(1, sum(r['div1Seasons'] for r in R))
    c3 = [cp(r, 300) for r in R]; rl = sum(c['relegD1'] for c in c3) / max(1, sum(c['div1Seasons'] for c in c3))
    tr = [r.get('talentReport') or {} for r in R]; n = sum(x.get('n', 0) for x in tr)
    ap = sum(x.get('applied', 0) for x in tr) / max(1, n); ps = sum(x.get('passed', 0) for x in tr) / max(1, n)
    wv = np.mean([r['waived'] / max(1, r['waived'] + r['wageCharged']) for r in R])
    m = np.median(d1)
    print(f"| {t} | {len(R)} | {m:.1f} ({np.percentile(d1,10):.0f}–{np.percentile(d1,90):.0f}) | {45 - m:+.1f} | {np.median(sh)*100:.1f} % | {(0.7 - np.median(sh))*100:+.1f} pp | {ti*100:.1f} % | {(0.15 - ti)*100:+.1f} pp | {rl*100:.1f} % | {(0.148 - rl)*100:+.1f} pp | "
          f"{np.median([r['firstBest'].get('10', np.nan) for r in R]):.1f} / {np.median([r['firstBest'].get('5', np.nan) for r in R]):.1f} | {ap*100:.0f} / {ps*100:.0f} | {wv*100:.1f} |")
