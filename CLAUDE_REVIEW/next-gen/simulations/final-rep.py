#!/usr/bin/env python3
"""FINAL (plan/13): talent report F3a - dominance, lens agreement and outcome by lens. Usage: python3 final-rep.py out/final-rep.jsonl"""
import sys, json
from collections import defaultdict
import numpy as np
by = defaultdict(list)
for l in open(sys.argv[1]):
    r = json.loads(l); by[r['tag']].append(r)
print('| Variant | n | rapporter/seed | Pareto-dominans % | alle 4 linser enige % | anvendt (underskrevet) % | heraf bytte / sprunget over % | Children (skjulte ★) tilbudt / valgt % | ★ valgt − fravalgt | titler/Div 1-sæson % (p10–p90) | Div 1 (t) median (p10–p90) | D1-andel t200–600 % | 5★ i XI (Div 1, gns.) |')
print('|' + '---|' * 13)
for tag, rs in by.items():
    tr = [r.get('talentReport') for r in rs if r.get('talentReport')]
    tt = [r['titles'] / max(1, r['div1Seasons']) * 100 for r in rs]; d1 = [r['firstDiv1'] or np.nan for r in rs]
    sh = [r['winD1']['200-500'][1] / max(1, r['winD1']['200-500'][0]) * 100 for r in rs]
    n5 = [x[14] for r in rs for x in r['seasonLog'] if x[1] == 1]
    if tr:
        n = sum(x['n'] for x in tr)
        s = f"{n/len(tr):.0f} | {sum(x['pareto'] for x in tr)/n*100:.1f} | {sum(x['consensus'] for x in tr)/n*100:.1f} | {sum(x['applied'] for x in tr)/n*100:.0f} | {sum(x['swaps'] for x in tr)/n*100:.0f} / {sum(x['passed'] for x in tr)/n*100:.0f} | {sum(x['hiddenOffered'] for x in tr)/n*100:.0f} / {sum(x['hiddenChosen'] for x in tr)/n*100:.0f} | {(sum(x['starsChosen'] for x in tr)-sum(x['starsOther'] for x in tr))/n:+.2f}"
    else: s = '– | – | – | – | – | – | –'
    print(f"| {tag} | {len(rs)} | {s} | {np.mean(tt):.1f} ({np.percentile(tt,10):.1f}–{np.percentile(tt,90):.1f}) | {np.nanmedian(d1):.1f} ({np.nanpercentile(d1,10):.0f}–{np.nanpercentile(d1,90):.0f}) | {np.mean(sh):.1f} | {np.mean(n5):.2f} |")
