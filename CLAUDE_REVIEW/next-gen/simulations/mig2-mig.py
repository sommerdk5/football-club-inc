#!/usr/bin/env python3
"""MIG2 (plan/14) B5 analysis: migration dip vs a no-migration control on the same seeds.
Effective match strength Seff = clubStrength before the update (RC engine) and posStrength x talentF after (FIN).
Reference = mean Seff over the 5 h before the update. Paired by seed against tag 'ctl <save>' (RC continues).
Usage: python3 mig2-mig.py out/mig2-<m>.jsonl [after=60]"""
import sys, json, re
from collections import defaultdict
import numpy as np
by = defaultdict(dict)
for l in open(sys.argv[1]):
    r = json.loads(l); by[r['tag']][r['seed']] = r
AFTER = int(sys.argv[2]) if len(sys.argv) > 2 else 60
# fresh-club reference: FIN prog40 (plan/13 final-gates, seeds 1-20), relegations (division increases season to season) in the same hours
import gzip
FRESH = {}; FRESH6 = {}
try:
    for l in gzip.open('CLAUDE_REVIEW/next-gen/simulations/out/final-gates.jsonl.gz' if not __import__('os').path.exists('out/final-gates.jsonl.gz') else 'out/final-gates.jsonl.gz', 'rt'):
        r = json.loads(l)
        if r['tag'] != 'FIN prog40': continue
        for a in (40, 100, 400, 1000):
            divs = [x[1] for x in r['seasonLog'] if a < x[0] <= a + AFTER]
            FRESH.setdefault(a, []).append(sum(1 for x, y in zip(divs, divs[1:]) if y > x))
            d6 = [x[1] for x in r['seasonLog'] if a < x[0] <= a + 6]; FRESH6.setdefault(a, []).append(sum(1 for x, y in zip(d6, d6[1:]) if y > x))
except FileNotFoundError: pass
def per(r):
    at = int(re.search(r'@(\d+)', r['tag']).group(1)); D = {x[0]: x for x in r['hourlyD']}; Wd = {x[0]: x for x in r['hourlyW']}
    eff = lambda h: (D[h][2] * D[h][3]) if (h > at and D[h][2] > 0) else D[h][1]
    pre = np.mean([eff(h) for h in range(at - 4, at + 1)])
    hs = [h for h in range(at + 1, at + AFTER + 1) if h in D]
    e6 = [eff(h) / pre - 1 for h in hs if h <= at + 6]; e60 = [eff(h) / pre - 1 for h in hs]
    divs = [D[at][8]] + [D[h][8] for h in hs]
    rel = sum(1 for a, b in zip(divs, divs[1:]) if b > a); rel6 = sum(1 for a, b in zip(divs[:7], divs[1:7]) if b > a)
    worst = max(divs); iw = divs.index(worst); back = next((i for i in range(iw, len(divs)) if divs[i] <= divs[0]), 99)
    due = sum(Wd[h][6] + Wd[h][7] for h in hs if h in Wd); wv = sum(Wd[h][7] for h in hs if h in Wd)
    h10 = [h for h in hs if h <= at + 10 and h in Wd]; due10 = sum(Wd[h][6] + Wd[h][7] for h in h10); u10 = sum(Wd[h][7] for h in h10) / due10 if due10 > 0 else 0.0
    pre_e = np.mean([Wd[h][1] - Wd[h][6] for h in range(at - 4, at + 1) if h in Wd]) if all(h in Wd for h in range(at - 4, at + 1)) else np.nan
    net10 = np.mean([Wd[h][1] - Wd[h][6] for h in hs[:10]]) / max(1, pre_e)
    return dict(u10=u10, d6=np.mean(e6), m6=min(e6), d60=np.mean(e60), end=np.mean(e60[-10:]), rel=rel, rel6=rel6, worst=worst - divs[0], back=back, unpaid=wv / due if due > 0 else 0.0,
                div0=divs[0], ret=D[hs[-1]][6] - D[at][6], sold=D[hs[-1]][7] - D[at][7], f2=D[hs[-1]][10], net10=net10)
def P(xs, k=100, d=1, sign=True):
    y = np.array(xs, float) * k; f = '+' if sign else ''
    return f"{y.mean():{f}.{d}f} ({np.percentile(y,10):{f}.{d}f}/{np.percentile(y,90):{f}.{d}f})"
tags = sorted(by, key=lambda t: (t.split(' ', 1)[1], t))
print(f'| Variant · save | n | Seff første 6 t % (p10/p90) | − kontrol (parret) | min 6 t % | Seff 60 t % | − kontrol | sidste 10 t % | nedrykninger 60 t (kontrol RC; frisk FIN samme timer) | ekstra nedr. (parret; seeds > 0) | værste div. Δ (maks) | ubetalt løn 60 t % (p10/p90) | netto/t 10 t mod før | pensioneret / solgt (60 t) | nedr. 6 t (kontrol; frisk FIN) · seeds med ekstra | ubetalt løn 10 t % (p10/p90) |')
print('|' + '---|' * 16)
for t in tags:
    save = t.split(' ', 1)[1]; ctl = by.get('ctl ' + save.replace(' F2', ''), {}) or by.get('ctl ' + save.replace(' F2', '').replace(' hiwage', ''), {})
    R = {s: per(r) for s, r in by[t].items()}; C = {s: per(r) for s, r in ctl.items() if s in R}
    ks = sorted(set(R) & set(C)); x = [R[s] for s in sorted(R)]
    dd6 = [R[s]['d6'] - C[s]['d6'] for s in ks]; dd60 = [R[s]['d60'] - C[s]['d60'] for s in ks]; xr = [R[s]['rel'] - C[s]['rel'] for s in ks]
    print(f"| {t} | {len(x)} | {P([a['d6'] for a in x])} | {P(dd6) if ks and not t.startswith('ctl') else '–'} | {np.mean([a['m6'] for a in x])*100:+.1f} | {P([a['d60'] for a in x])} | {P(dd60) if ks and not t.startswith('ctl') else '–'} | {np.mean([a['end'] for a in x])*100:+.1f} | "
          f"{np.mean([a['rel'] for a in x]):.2f} ({np.mean([C[s]['rel'] for s in ks]) if ks else float('nan'):.2f}; {np.mean(FRESH.get(int(re.search(r'@(\d+)', t).group(1)), [np.nan])):.2f}) | {np.mean(xr) if ks else float('nan'):+.2f}; {sum(1 for v in xr if v > 0)}/{len(ks)}; 6 t: {np.mean([R[s]['rel6'] - C[s]['rel6'] for s in ks]) if ks else float('nan'):+.2f} | {np.mean([a['worst'] for a in x]):.1f} ({max(a['worst'] for a in x)}) | "
          f"{P([a['unpaid'] for a in x], sign=False)} | {np.nanmean([a['net10'] for a in x]):.2f} | {np.mean([a['ret'] for a in x]):.1f} / {np.mean([a['sold'] for a in x]):.1f} | "
          f"{np.mean([a['rel6'] for a in x]):.2f} ({np.mean([C[s]['rel6'] for s in ks]) if ks else float('nan'):.2f}; {np.mean(FRESH6.get(int(re.search(r'@(\d+)', t).group(1)), [np.nan])):.2f}) · {sum(1 for s in ks if R[s]['rel6'] > C[s]['rel6'])}/{len(ks)} | {P([a['u10'] for a in x], sign=False)} |")

# top-12 most exposed saves (highest unpaid share without F2) and the same seed with F2
if len(sys.argv) > 3 and sys.argv[3] == 'top12':
    pref = sys.argv[4] if len(sys.argv) > 4 else 'REC'
    rows = []
    for t in by:
        if not t.startswith(pref + ' ') or t.endswith(' F2'): continue
        for sd, r in by[t].items():
            a = per(r); f = by.get(t + ' F2', {}).get(sd); b = per(f) if f else None
            rows.append((a['unpaid'], t, sd, r['migInfo0']['bill'], a, b))
    rows.sort(key=lambda x: -x[0])
    print('\n| Save | seed | lønsum/ME ved opdatering | ubetalt 60 t: uden F2 → med F2 | ubetalt første 10 t (uden / med) | Seff 60 t (uden / med) | nedrykninger 60 t (uden / med) |')
    print('|---|---|---|---|---|---|---|')
    for u, t, sd, bill, a, b in rows[:12]:
        print(f"| {t.split(' ', 1)[1]} | s{sd} | {bill:.2f} | {a['unpaid']*100:.0f} % → {b['unpaid']*100 if b else float('nan'):.0f} % | {a['u10']*100:.0f} / {b['u10']*100 if b else float('nan'):.0f} % | {a['d60']*100:+.1f} / {b['d60']*100 if b else float('nan'):+.1f} % | {a['rel']} / {b['rel'] if b else '–'} |")
    allu = [x[0] for x in rows]; print(f"\nAlle {len(rows)} kørsler ({pref}, uden F2): ubetalt 60 t gns. {np.mean(allu)*100:.1f} %, median {np.median(allu)*100:.1f} %, maks {max(allu)*100:.0f} %; top-12 gns. {np.mean(allu[:12])*100:.1f} %.")
