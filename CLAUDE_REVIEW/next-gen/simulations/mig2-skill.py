#!/usr/bin/env python3
"""MIG2 (plan/14 §4.5): skilled free vs normal/naive paying players, 300 h (titles t0-300, Div 1 time, strength t300, D1 share t100-300).
Usage: python3 mig2-skill.py out/mig2-gfin.jsonl GF"""
import json, sys, numpy as np
P = sys.argv[2] if len(sys.argv) > 2 else 'GF'
by = {}
for l in open(sys.argv[1]):
    r = json.loads(l)
    if r['tag'].startswith(P + ' '): by.setdefault(r['tag'][len(P) + 1:], []).append(r)
cp = lambda r, h: next((c for c in r['cps'] if c['h'] == h), r['cps'][-1])
def d1share(r):
    sl = r.get('seasonLog')
    if sl: s = [x for x in sl if 100 <= x[0] < 300]; return sum(1 for x in s if x[1] == 1) / len(s) if s else np.nan
    return np.nan
order = ['free DYN', 'free', 'free NAIVE', 'paid1', 'dolphin', 'dolphin NAIVE', 'whale', 'whale NAIVE']
lab = {'free DYN': 'gratis, dygtig (DYN)', 'free': 'gratis, normal (BAL)', 'free NAIVE': 'gratis, naiv', 'paid1': '1 × Empire (BAL)', 'dolphin': 'dolphin, normal (BAL)',
       'dolphin NAIVE': 'dolphin, naiv', 'whale': 'whale, normal (BAL)', 'whale NAIVE': 'whale, naiv'}
print('| Spiller | n | Div 1 (t, median; p10–p90) | titler/D1-sæson t0–300 (puljet) | styrke t300 (median) | købt Club Cash t300 (ME, median) |')
print('|---|---|---|---|---|---|')
for k in order:
    rs = by.get(k)
    if not rs: continue
    d1 = np.array([r['firstDiv1'] if r['firstDiv1'] is not None else 1e9 for r in rs])
    C = [cp(r, 300) for r in rs]
    ti = sum(c['titles'] for c in C) / max(1, sum(c['div1Seasons'] for c in C))
    S = np.median([c['Smean'] for c in C]); pk = np.median([c.get('packCash', 0) / max(1, c.get('ME', 1)) if 'ME' in c else np.nan for c in C])
    print(f"| {lab[k]} | {len(rs)} | {np.median(d1):.1f} ({np.percentile(d1,10):.0f}–{np.percentile(d1,90):.0f}) | {ti*100:.1f} % | {S:.1f} | {'–' if np.isnan(pk) else f'{pk:.0f}'} |")
