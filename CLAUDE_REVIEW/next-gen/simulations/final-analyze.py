#!/usr/bin/env python3
"""FINAL calibration (plan/13): era/dynasty metrics with per-seed spread, plus gate helpers.
Usage: python3 final-analyze.py dyn <file.jsonl> [tags...]   -> markdown tables (pooled with no-memory ref + per-seed spread)
Builds on dyn-analyze.py (imported unchanged)."""
import sys, json, gzip, importlib.util, math
from collections import defaultdict
import numpy as np
spec = importlib.util.spec_from_file_location('dyn', __file__.replace('final-analyze.py', 'dyn-analyze.py'))
dyn = importlib.util.module_from_spec(spec); sys.argv_saved = sys.argv; spec.loader.exec_module(dyn)

def load(path):
    op = gzip.open if path.endswith('.gz') else open
    with op(path, 'rt') as f:
        for l in f:
            if l.strip(): yield json.loads(l)

def spread(xs, fmt='{:.1f}', scale=1.0):
    y = np.array([x for x in xs if x is not None and np.isfinite(x)], float) * scale
    if not len(y): return '–'
    return f"{fmt.format(y.mean())} (sd {fmt.format(y.std())}; p10–p90 {fmt.format(np.percentile(y,10))}–{fmt.format(np.percentile(y,90))}; min–max {fmt.format(y.min())}–{fmt.format(y.max())})"

def seed_metrics(r):
    lg = dyn.post(r['seasonLog']); t = [1 if (x[1] == 1 and x[2] == 1) else 0 for x in lg]
    d1 = [x for x in lg if x[1] == 1]
    m = dyn.metrics([t]) if len(t) > 25 else None
    es = dyn.eras(t)
    rel = sum(1 for i in range(1, len(lg)) if lg[i-1][1] == 1 and lg[i][1] == 2)
    # decline after eras (eff/B1 col 7)
    ef = [x[7] if len(x) > 7 else x[4] for x in lg]; dE = []
    for a, b in es:
        if b + 10 < len(lg): dE.append(np.mean(ef[b+1:b+11]) / np.mean(ef[a:b+1]) - 1)
    return dict(seed=r['seed'], titles=(sum(1 for x in d1 if x[2] == 1) / max(1, len(d1))), div1=len(d1) / max(1, len(lg)), firstDiv1=r.get('firstDiv1'),
                maxStreak=(m['maxStreak'] if m else 0), eras100=(m['eras100'] if m else 0), inEra=(m['titlesInEra'] if m else 0), eraLenMax=(m['eraLenMax'] if m else 0),
                disp10=(m['win'][10]['disp'] if m else None), rel100=rel * 100 / max(1, len(lg)), decline=(float(np.mean(dE)) if dE else None),
                w10max=(m['win'][10]['max'] if m else 0), zero10=(m['win'][10]['zero'] if m else None))

def dyn_tables(path, tags):
    by = defaultdict(list)
    for r in load(path):
        if r.get('pay', 'free') != 'free' or not r.get('seasonLog'): continue
        if tags and r['tag'] not in tags: continue
        by[r['tag']].append(r)
    print('| Variant | seeds | titler/Div 1-sæson | Div 1-andel efter 1. Div 1 | maks. stime (nm) | æraer/100 (nm) | titler i æraer (nm) | dispersion 10 (nm p95) | P(T|T) / P(T|ikke T) | nedrykn./100 | æralængde gns./maks |')
    print('|' + '---|' * 11)
    for tag, runs in by.items():
        s = dyn.summarize(runs, tag); m, b = s['m'], s['base']
        D1 = [x for r in runs for x in dyn.post(r['seasonLog']) if x[1] == 1]; tD1 = sum(1 for x in D1 if x[2] == 1) / max(1, len(D1))
        print(f"| {tag} | {len(runs)} | {tD1*100:.1f} % | {m['div1share']*100:.1f} % | {m['maxStreak']} ({b['maxStreak']:.1f}) | {m['eras100']:.2f} ({b['eras100']:.2f}) | {m['titlesInEra']*100:.0f} % ({b['titlesInEra']*100:.0f} %) | {m['win'][10]['disp']:.2f} ({b['w10dispP95']:.2f}) | {m['pTT']*100:.1f} / {m['pTN']*100:.1f} | {m['releg100']:.1f} | {m['eraLen']:.1f} / {m['eraLenMax']} |")
    print()
    print('Per-seed spredning: gennemsnit (sd; p10–p90; min–max)')
    print('| Variant | titler/Div 1-sæson % | maks. stime | æraer/100 | titler i æraer % | dispersion 10 | styrkefald efter æra % | 1. Div 1 (t) | værste seed (titler) |')
    print('|' + '---|' * 9)
    for tag, runs in by.items():
        sm = [seed_metrics(r) for r in runs]
        worst = min(sm, key=lambda x: x['titles']); best = max(sm, key=lambda x: x['titles'])
        print(f"| {tag} | {spread([x['titles'] for x in sm], scale=100)} | {spread([x['maxStreak'] for x in sm], '{:.1f}')} | {spread([x['eras100'] for x in sm], '{:.2f}')} | {spread([x['inEra'] for x in sm], '{:.0f}', 100)} | {spread([x['disp10'] for x in sm], '{:.2f}')} | {spread([x['decline'] for x in sm], '{:.1f}', 100)} | {spread([x['firstDiv1'] for x in sm])} | s{worst['seed']} {worst['titles']*100:.1f} % / bedste s{best['seed']} {best['titles']*100:.1f} % |")
    print()
    print('| Variant | æraer | styrke/B1 i æra | styrke 10 sæs. efter | placering 10 efter | nedrykning ≤10 sæs. | til næste titel | til næste æra | ny æra ≤20 | ≤40 |')
    print('|' + '---|' * 10)
    for tag, runs in by.items(): dyn.decline_report(runs, tag)

if __name__ == '__main__' and len(sys.argv) > 2 and sys.argv[1] == 'dyn':
    dyn_tables(sys.argv[2], sys.argv[3:])
