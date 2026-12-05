#!/usr/bin/env python3
"""FINAL (plan/13): F5 lin20 + F2 on existing saves. Per save type and F2 behaviour (20 seeds):
unpaid wage share (waived / due), strength loss, recovery time, net income vs before, F2 actions, debt.
Usage: python3 final-mig.py out/final-mig.jsonl"""
import sys, json
from collections import defaultdict
import numpy as np
by = defaultdict(list)
for l in open(sys.argv[1]):
    r = json.loads(l); by[r['tag']].append(r)
def per(r):
    i0 = r['migInfo0']; at = r['migrateAt']; H = [x for x in r['hourlyW'] if x[0] > at]
    def win(a, b):
        w = [x for x in H if at + a < x[0] <= at + b]; due = sum(x[6] + x[7] for x in w); wv = sum(x[7] for x in w); earn = sum(x[1] for x in w); pay = sum(x[6] for x in w)
        return (wv / due if due > 0 else 0.0), ((earn - pay) / max(1, len(w))) / max(1, i0['earnedPerH'])
    u10, n10 = win(0, 10); u60, n60 = win(0, 60)
    S0 = i0['S']; Smin = min(x[4] for x in H); S60 = H[-1][4]
    # recovery: from the first 3-h window with unpaid >= 5 % to the first later window back under 5 % (0 = never under pressure)
    def u3(k):
        w = H[k:k + 3]; due = sum(x[6] + x[7] for x in w); return sum(x[7] for x in w) / due if due > 0 else 0.0
    k0 = next((k for k in range(len(H) - 2) if u3(k) >= 0.05), None); rec = 0
    if k0 is not None:
        k1 = next((k for k in range(k0 + 1, len(H) - 2) if u3(k) < 0.05), None); rec = (H[k1][0] - H[k0][0]) if k1 is not None else 99
    upk = max([u3(k) for k in range(len(H) - 2)] or [0])
    d0 = i0['div']; worst = max(x[2] for x in H); iw = [x[2] for x in H].index(worst)
    back = next((H[i][0] - at for i in range(iw, len(H)) if H[i][2] <= d0), 99)
    return dict(bill=i0['bill'], u10=u10, u60=u60, n10=n10, n60=n60, sLoss=Smin / S0 - 1, s60=S60 / S0 - 1, rec=rec, upk=upk, back=back,
                div0=i0['div'], div60=H[-1][2], worst=max(x[2] for x in H), debt=r['debtSteps'], sold=(r.get('f2') or {}).get('sold', 0), stop=(r.get('f2') or {}).get('stopSteps', 0), seed=r['seed'])
def f(xs, k=100, d=0):
    y = np.array(xs, float) * k
    return f"{y.mean():.{d}f} ({np.percentile(y,10):.{d}f}–{np.percentile(y,90):.{d}f}; maks {y.max():.{d}f})"
print('| Save · F2 | n | lønsum/ME | ubetalt andel 10 t % (p10–p90; maks) | ubetalt 60 t % | netto/t mod før, 10 t | styrke min. mod før % (værst; migrationsdyk) | styrke +60 t % | ubetalt maks. 3 t-vindue % (gns.) | genopretning (t fra ubetalt ≥ 5 % til < 5 %, median / maks) | tilbage i div. før (t, median / maks) | div før → +60 (værst) | F2: solgt / pausede træningsskridt | gæld |')
print('|' + '---|' * 14)
import re
order = sorted(by, key=lambda t: (int(re.search(r'@(\d+)', t).group(1)), t))
for tag in order:
    P = [per(r) for r in by[tag]]
    ws = min(P, key=lambda x: x['sLoss'])
    print(f"| {tag.split(' ', 1)[1]} | {len(P)} | {np.mean([x['bill'] for x in P]):.2f} | {f([x['u10'] for x in P])} | {f([x['u60'] for x in P])} | {f([x['n10'] for x in P], 1, 2)} | {np.mean([x['sLoss'] for x in P])*100:.1f} ({ws['sLoss']*100:.1f}, s{ws['seed']}) | {np.mean([x['s60'] for x in P])*100:+.1f} | {np.mean([x['upk'] for x in P])*100:.0f} | {np.median([x['rec'] for x in P]):.0f} / {max(x['rec'] for x in P):.0f} | {np.median([x['back'] for x in P]):.0f} / {max(x['back'] for x in P):.0f} | {np.mean([x['div0'] for x in P]):.1f} → {np.mean([x['div60'] for x in P]):.1f} ({max(x['worst'] for x in P)}) | {np.mean([x['sold'] for x in P]):.1f} / {np.mean([x['stop'] for x in P]):.0f} | {sum(x['debt'] for x in P)} |")
