#!/usr/bin/env python3
"""MIG2 (plan/14) B4/B6: what one purchase concretely enables. Usage: python3 mig2-b4.py out/mig2-b4.jsonl
Prices are the owner's fixed DKK prices (9/19/39/79/179). Pack minutes: code 12/30/70/150/340 (passive reference rate);
test ladders use pack-minutes x max(passive ref, s x active income per minute), s = 40/400 (Empire 400 pack-min = 40 active min)."""
import sys, json
from collections import defaultdict
import numpy as np
by = defaultdict(dict)
for l in open(sys.argv[1]):
    r = json.loads(l); by[r['tag']][r['seed']] = r
DKK = [9, 19, 39, 79, 179]; NAMES = ['Small', 'Club', 'Major', 'Elite', 'Empire']
LADDERS = {'kode i dag 12/30/70/150/340 (passiv)': ([12, 30, 70, 150, 340], None), 'plan/13: 12/30/70/150/400, Empire = 40 akt. min': ([12, 30, 70, 150, 400], 0.1),
           'forslag: 12/30/70/160/400, Empire = 40 akt. min': ([12, 30, 70, 160, 400], 0.1)}
med = lambda xs: float(np.median([x for x in xs if x is not None])) if any(x is not None for x in xs) else float('nan')
print('## Værdi pr. DKK (pakkeminutter pr. krone)\n')
print('| Stige | ' + ' | '.join(f'{n} ({d} kr.)' for n, d in zip(NAMES, DKK)) + ' |'); print('|---|' + '---|' * 5)
for k, (m, s) in LADDERS.items(): print(f'| {k} | ' + ' | '.join(f'{x} min · {x / d:.2f}/kr.' for x, d in zip(m, DKK)) + ' |')
print('\n## Pr. stadie (gratis BAL, median af 20 seeds; ME = gns. kampdagsnetto)\n')
stages = [5, 20, 60, 150, 300]
rows = []
for t in stages:
    S = [next((x for x in r['snaps'] if x['label'] == f'{t} t'), None) for r in by['b4 free'].values()]; S = [x for x in S if x]
    if not S: continue
    g = lambda k: med([x[k] for x in S]); gb = lambda k: med([x['b4'][k] for x in S])
    act = g('activePerMin'); ref = gb('refRate'); me = g('ME')
    amt = lambda m, s: m * (ref if s is None else max(ref, s * act))
    E = amt(400, 0.1); Ec = amt(340, None)
    rows.append((t, S, me, act, ref, E, Ec))
    xi1 = gb('xiOneLevel'); ws = gb('wageSeason'); dc = gb('dCostLvlSeason'); room = gb('capRoomLevels')
    rows[-1] = (t, S, me, act, ref, E, Ec, xi1, ws, dc, g('div'), g('ringFull'), gb('centreNext'))
    print(f"**t{t}** (division median {g('div'):.0f}; ME {me:,.0f}; aktiv indtjening {act:,.0f}/min; passiv ref. {ref:,.1f}/min)")
    print(f"- Empire i dag (340 min × passiv ref.): {Ec:,.0f} · Empire forslag (400 pakkemin. × 0,1 × aktiv/min = 40 aktive min): {E:,.0f} ({E / Ec:.1f} × i dag)")
    print(f"- +1 niveau på hele XI: {xi1:,.0f} i træning ({E / xi1:.1f} runder pr. Empire, kun træning) · plads under lønloftet: {room:.0f} spillerniveauer · løn+skat for +1 niveau på hele XI: {11 * dc:,.0f}/sæson"
          f" → {E / (xi1 + 11 * dc) if (xi1 + 11 * dc) else float('nan'):.1f} runder inkl. én sæsons løn · samlet løn pr. sæson {ws:,.0f} ({E / ws if ws else float('nan'):.2f} sæsoner som buffer)")
    print(f"- Kan IKKE købes for Club Cash (R7/optjent): næste ring {g('ringFull'):,.0f} ({g('ringFull') / E:.1f} × Empire); næste centertrin {gb('centreNext') if gb('centreNext') == gb('centreNext') else 0:,.0f}\n")
print('| Pakke (forslag 12/30/70/160/400; X 40) | ' + ' | '.join(f't{r[0]} (div {r[10]:.0f})' for r in rows) + ' |'); print('|---|' + '---|' * len(rows))
for i, (n, m) in enumerate(zip(NAMES, [12, 30, 70, 160, 400])):
    cells = []
    for (t, S, me, act, ref, E, Ec, xi1, ws, dc, dv, ring, cen) in rows:
        a = m * max(ref, 0.1 * act); cells.append(f"{a / max(1, act):.1f} akt. min · {a / xi1:.1f} XI-runder · {a / (xi1 + 11 * dc):.2f} m. løn · {a / ws if ws else float('nan'):.2f} sæs. løn")
    print(f'| {n} {DKK[i]} kr. | ' + ' | '.join(cells) + ' |')
print('| rewarded-annonce (0,5 ME) | ' + ' | '.join(f"{0.5 * r[2] / max(1, r[3]):.1f} akt. min" for r in rows) + ' |')
print()
# one purchase vs none (paired)
print('## Ét Empire (X 40) ved stadie t, parret mod samme seed uden køb (20 seeds)\n')
print('| Køb ved | Club Cash (ME) | ubrugt efter 1 aktiv t (= 3 sessioner à 20 min) % | efter 2 t % | efter 5 t % | t til < 10 % ubrugt (median / p90) | Δ division +40 t (gns.) | Δ Seff t+30–40 % | Δ kasse +40 t (ME ved t+40) |')
print('|---|---|---|---|---|---|---|---|---|')
none = by.get('b4 none', {})
for t in stages:
    R = by.get(f'b4 one @{t}', {}); out = []
    for s, r in R.items():
        if s not in none: continue
        D = {x[0]: x for x in r['hourlyD']}; N = {x[0]: x for x in none[s]['hourlyD']}
        if t + 1 not in D: continue
        me = D[t][13]; amt = max(1, D[t + 1][11] + 0)  # paid after the purchase hour
        a0 = next((c['packCash'] for c in r['cps'] if c['packs'] > 0), None)
        a0 = r['packCash']; pd = lambda h: D[h][11] / a0 if h in D else np.nan
        # sub-hour: estimate share left after one 20-min session by linear interpolation of the hour
        u1 = (2 / 3) * 1 + (1 / 3) * pd(t + 1)
        tt = next((h - t for h in range(t + 1, t + 41) if h in D and D[h][11] < 0.1 * a0), 99)
        eff = lambda X, h: X[h][2] * X[h][3] if X[h][2] > 0 else X[h][1]
        hE = t + 40
        out.append(dict(cc=a0 / me, u1=u1, u3=pd(t + 1), u2=pd(t + 2), u5=pd(t + 5), u10=pd(t + 10), tt=tt, dd=D[hE][8] - N[hE][8], ds=np.mean([eff(D, h) / eff(N, h) - 1 for h in range(t + 30, t + 41)]), dc=(D[hE][12] - N[hE][12]) / max(1, D[hE][13])))
    if not out: continue
    q = lambda k: np.mean([o[k] for o in out])
    print(f"| t{t} | {q('cc'):.1f} | {q('u3') * 100:.0f} | {q('u2') * 100:.0f} | {q('u5') * 100:.0f} | {np.median([o['tt'] for o in out]):.0f} / {np.percentile([o['tt'] for o in out], 90):.0f} | {q('dd'):+.2f} | {q('ds') * 100:+.1f} | {q('dc'):+.1f} |")
print()
# whales: unused Club Cash
for tag in ('b4 X40 whale', 'b4 X40 dolphin'):
    R = list(by.get(tag, {}).values())
    if not R: continue
    for t in (60, 150, 300):
        cs = [next((c for c in r['cps'] if c['h'] == t), None) for r in R]; cs = [c for c in cs if c]
        if cs: print(f"- {tag} t{t}: ubrugt Club Cash median {np.median([c['paid'] / c['ME'] for c in cs]):.0f} ME (p90 {np.percentile([c['paid'] / c['ME'] for c in cs], 90):.0f}); købt i alt {np.median([c['packCash'] / c['ME'] for c in cs]):.0f} ME; andel ubrugt {np.median([c['paid'] / max(1, c['packCash']) for c in cs]) * 100:.0f} %")
