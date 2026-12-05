#!/usr/bin/env python3
"""FINAL (plan/13): purchase value proposal B - Empire = X minutes of active income (test scenarios, not approved sizes).
Usage: python3 final-pay.py out/final-pay.jsonl out/final-fork.jsonl out/final-gates.jsonl"""
import sys, json
from collections import defaultdict
import numpy as np
def load(p):
    by = defaultdict(list)
    for l in open(p): r = json.loads(l); by[r['tag']].append(r)
    return by
P = load(sys.argv[1]); F = load(sys.argv[2]); G = load(sys.argv[3]) if len(sys.argv) > 3 else {}
cp = lambda r, h: next((c for c in r['cps'] if c['h'] == h), r['cps'][-1])
def rate(rs, h, a, b): return sum(cp(r, h)[a] for r in rs) / max(1, sum(cp(r, h)[b] for r in rs))
med = lambda xs: float(np.nanmedian([x if x is not None else np.nan for x in xs]))
free = P['buy free']
fD1 = med([r['firstDiv1'] for r in free]); fT = rate(free, 300, 'titles', 'div1Seasons'); fR = rate(free, 300, 'relegD1', 'div1Seasons'); fS = med([cp(r, 300)['Smean'] for r in free])
fD10 = med([r['firstBest'].get('10') for r in free]); fD5 = med([r['firstBest'].get('5') for r in free])
print(f"Gratis reference (BAL, 300 t, {len(free)} seeds): Div 10 {fD10:.1f} t · Div 5 {fD5:.1f} t · Div 1 {fD1:.1f} t · titler {fT*100:.1f} % · nedrykning {fR*100:.1f} % · styrke t300 {fS:.1f}")
print()
print('| Empire = X min aktiv indtægt | profil | Div 10 / Div 5 / Div 1 (t) | G2 Div 1 mod gratis | G3 købt/tjent t60 (median; maks) | titler t0–300 (gap) | nedrykn. (G7) | styrke t300 mod gratis (maks seed) | kasse/ME t300 | ringe t300 (gratis) | Club Cash pr. Empire ved t300 (ME) |')
print('|' + '---|' * 11)
fRings = med([cp(r, 300)['rings'] for r in free])
for X in (0, 20, 40, 60, 90, 120, 180):
    for p in ('dolphin', 'whale'):
        rs = P.get(f'buy X{X} {p}', [])
        if not rs: continue
        d1 = med([r['firstDiv1'] for r in rs]); t = rate(rs, 300, 'titles', 'div1Seasons'); rl = rate(rs, 300, 'relegD1', 'div1Seasons')
        g3 = [cp(r, 60)['packCash'] / max(1, cp(r, 60)['earned']) for r in rs]
        s = [cp(r, 300)['Smean'] / fS - 1 for r in rs]
        per = [cp(r, 300)['packCash'] / max(1, cp(r, 300)['packs']) for r in rs]; meT = [cp(r, 300)['ME'] for r in rs]
        print(f"| {X if X else 'i dag (passiv)'} | {p} | {med([r['firstBest'].get('10') for r in rs]):.1f} / {med([r['firstBest'].get('5') for r in rs]):.1f} / {d1:.1f} | {(1-d1/fD1)*100:+.1f} % | {np.median(g3)*100:.1f} %; {max(g3)*100:.1f} % | {t*100:.1f} % ({(t-fT)*100:+.1f} pp) | {rl*100:.1f} % ({(rl-fR)*100:+.1f} pp) | {np.median(s)*100:+.1f} % ({max(s)*100:+.1f} %) | {med([(cp(r,300)['cash']+cp(r,300)['jar'])/max(1,cp(r,300)['ME']) for r in rs]):.0f} | {med([cp(r,300)['rings'] for r in rs]):.0f} ({fRings:.0f}) | {med([a/m for a, m in zip(per, meT)]):.2f} |")
print()
# long-term and skill
print('| Langtid / dygtighed | n | Div 1 (t) | titler (hele forløbet) | D1-andel t200–1000 | styrke slut | kasse/ME slut |')
print('|---|---|---|---|---|---|---|')
for tag in [k for k in P if 'long' in k or 'DYN' in k or 'NAIVE' in k] + (['FIN free'] if 'FIN free' in G else []):
    rs = P.get(tag) or G.get(tag); last = [r['cps'][-1] for r in rs]
    sh = [r['winD1']['200-1000'][1] / max(1, r['winD1']['200-1000'][0]) for r in rs if r['winD1']['200-1000'][0]]
    print(f"| {tag} | {len(rs)} | {med([r['firstDiv1'] for r in rs]):.1f} | {sum(r['titles'] for r in rs)/max(1,sum(r['div1Seasons'] for r in rs))*100:.1f} % | {(np.median(sh)*100 if sh else float('nan')):.1f} % | {med([c['Smean'] for c in last]):.1f} | {med([(c['cash']+c['jar'])/max(1,c['ME']) for c in last]):.0f} |")
print()
print('| Ét Empire-køb ved | X | Club Cash (ME ved køb) | Δ division ved slut (parret, gns.) | Δ ringe | Δ styrke slut % | Δ titler i vinduet | Δ tid til næste ring (t, median) |')
print('|---|---|---|---|---|---|---|---|')
for at in (10, 40, 100, 250):
    base = {r['seed']: r for r in F.get(f'fork none @{at}', [])}
    for X in (0, 60, 180):
        rs = F.get(f'fork X{X} @{at}', [])
        if not rs: continue
        cc = [r['packCash'] / max(1, cp(r, at)['ME']) for r in rs]
        dd = [r['cps'][-1]['div'] - base[r['seed']]['cps'][-1]['div'] for r in rs if r['seed'] in base]
        dr = [r['rings'] - base[r['seed']]['rings'] for r in rs if r['seed'] in base]
        ds = [r['cps'][-1]['Smean'] / base[r['seed']]['cps'][-1]['Smean'] - 1 for r in rs if r['seed'] in base]
        dt = [r['titles'] - base[r['seed']]['titles'] for r in rs if r['seed'] in base]
        def nring(r):
            ev = [e['h'] for e in (r.get('events') or []) if e['t'] == 'ring' and e['h'] > at]; return ev[0] - at if ev else np.nan
        dn = [nring(r) - nring(base[r['seed']]) for r in rs if r['seed'] in base]
        print(f"| t{at} | {X if X else 'i dag'} | {np.median(cc):.2f} | {np.mean(dd):+.2f} | {np.mean(dr):+.2f} | {np.mean(ds)*100:+.1f} % | {np.mean(dt):+.2f} | {np.nanmedian(dn) if np.isfinite(np.nanmedian(dn)) else float('nan'):+.1f} |")
