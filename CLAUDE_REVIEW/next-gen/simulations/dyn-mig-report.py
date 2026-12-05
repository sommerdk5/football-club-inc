#!/usr/bin/env python3
"""F5 phase-in report (plan/10 §2). hourlyW rows: [h, earned, div, cash, S, ME, wagePaid, waived, tax, pos]."""
import sys, json, gzip
from collections import defaultdict
import numpy as np
def load(p):
    op = gzip.open if p.endswith('.gz') else open
    for l in op(p, 'rt'):
        if l.strip(): yield json.loads(l)
rows = defaultdict(list)
for p in [a for a in sys.argv[1:] if not a.startswith('--')]:
    for r in load(p): rows[r['tag']].append(r)
def stat(r):
    m0 = r['migInfo0']; at = r['migrateAt']; H = [x for x in r['hourlyW'] if x[0] > at]
    def win(n):
        w = H[:n]; e = sum(x[1] for x in w); return dict(e=e, wage=sum(x[6] for x in w), waived=sum(x[7] for x in w), tax=sum(x[8] for x in w))
    w10, w60 = win(10), win(60)
    pre = [x for x in r['hourlyW'] if at - 5 < x[0] <= at]
    preE = np.mean([x[1] for x in pre]) if pre else 1
    cm = lambda k: (H[k - 1][3] / max(1, H[k - 1][5])) if len(H) >= k else None
    sRec = next((x[0] - at for x in H if x[4] >= 0.98 * m0['S'] and x[2] <= m0['div']), None)
    eRec = None
    for i in range(len(H) - 2):
        if np.mean([H[j][1] - H[j][6] for j in range(i, i + 3)]) >= 0.9 * preE: eRec = H[i][0] - at; break
    return dict(pre=m0, preE=preE, debt=r['debtSteps'], waived10=w10['waived'] / max(1, w10['e']), waived60=w60['waived'] / max(1, w60['e']),
                paid10=w10['wage'] / max(1, w10['e']), paid60=w60['wage'] / max(1, w60['e']), tax60=w60['tax'] / max(1, w60['e']),
                net10=(w10['e'] - w10['wage']) / 10 / max(1, preE), net60=(w60['e'] - w60['wage']) / 60 / max(1, preE),
                cash0=m0['cash'] / max(1, m0['ME']), c1=cm(1), c5=cm(5), c10=cm(10), c20=cm(20), c60=cm(60), minCashAfter=min(x[3] for x in H) if H else None,
                div0=m0['div'], div10=H[9][2] if len(H) >= 10 else None, div60=H[-1][2], worstDiv=max(x[2] for x in H), S0=m0['S'], S10=H[9][4] if len(H) >= 10 else None, S60=H[-1][4],
                sRec=sRec, eRec=eRec, bill=m0['bill'], seniors=m0['seniors'], earned60=w60['e'], titles=r['titles'])
print(f"{'tag':<30} n | lønsum/ME kasse/ME sen | betalt løn % af indt. 10t/60t | heraf skat 60t | fraskrevet 10t/60t | netto/t vs før 10t/60t | kasse/ME +1/+10/+60 | div før/+10/+60/værst | S før/+60 | genopr. styrke/indt. (t) | gæld | indt.60t")
agg = {}
for tag in sorted(rows, key=lambda t: (int(t.split('@')[1].split()[0]), t)):
    S = [stat(r) for r in rows[tag]]
    f = lambda k: np.mean([s[k] for s in S if s[k] is not None]) if any(s[k] is not None for s in S) else float('nan')
    mx = lambda k: max((s[k] for s in S if s[k] is not None), default=float('nan'))
    agg[tag] = {k: f(k) for k in ['paid10','paid60','tax60','waived10','waived60','net10','net60','c1','c10','c60','S60','earned60']}
    print(f"{tag:<30} {len(S)} | {f('bill'):5.2f} {f('cash0'):7.1f} {f('seniors'):4.1f} | {f('paid10')*100:5.1f} / {f('paid60')*100:5.1f} | {f('tax60')*100:5.1f} | {f('waived10')*100:5.1f} / {f('waived60')*100:5.1f} (max {mx('waived60')*100:4.1f}) | {f('net10'):5.2f} / {f('net60'):5.2f} | {f('c1'):6.1f} / {f('c10'):6.1f} / {f('c60'):6.1f} | {f('div0'):4.1f} / {f('div10'):4.1f} / {f('div60'):4.1f} / {mx('worstDiv'):4.0f} | {f('S0'):5.1f} / {f('S60'):5.1f} | {f('sRec'):5.1f} / {f('eRec'):5.1f} | {sum(s['debt'] for s in S)} | {f('earned60')/1e6:8.1f}M")
json.dump(agg, open('/dev/null', 'w'))

if '--md' in sys.argv:
    print("\n| Punkt · variant | n | lønsum/ME ved migration | betalt løn+skat, % af indt. 10 t / 60 t | fraskrevet 10 t / 60 t (maks.) | netto/t mod før 10 t / 60 t | div. før / +60 t / værst | styrke før / +60 t | gæld |")
    print("|---|---|---|---|---|---|---|---|---|")
    for tag in sorted(rows, key=lambda t: (int(t.split('@')[1].split()[0]), t)):
        S = [stat(r) for r in rows[tag]]
        f = lambda k: np.mean([s[k] for s in S if s[k] is not None])
        mx = lambda k: max(s[k] for s in S if s[k] is not None)
        print(f"| {tag} | {len(S)} | {f('bill'):.2f} | {f('paid10')*100:.0f} / {f('paid60')*100:.0f} % | {f('waived10')*100:.0f} / {f('waived60')*100:.0f} % ({mx('waived60')*100:.0f}) | {f('net10'):.2f} / {f('net60'):.2f} | {f('div0'):.1f} / {f('div60'):.1f} / {mx('worstDiv'):.0f} | {f('S0'):.0f} / {f('S60'):.0f} | {sum(s['debt'] for s in S)} |")
