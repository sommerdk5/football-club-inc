#!/usr/bin/env python3
"""FINAL calibration (plan/13): writes final-vars-<matrix>.json for final-batch.mjs.
python3 final-vars.py <dynastyKey>   (dynastyKey selects the star-power variant of the integrated set FINAL)"""
import json, sys
W = [0.444, 0.519, 0.592, 0.741, 1.333]
def w(k): return [round(x * k, 4) for x in W]
DYN = {
  'D1k98': {'starPowDiv1': True, 'starPow': w(0.98)},
  'P20k98': {'starPow': w(0.98), 'starPhase': {'from': 20, 'pow': 1, 'rho': 'table'}},
  'P20k95': {'starPow': w(0.95), 'starPhase': {'from': 20, 'pow': 1, 'rho': 'table'}},
  'P20k93': {'starPow': w(0.93), 'starPhase': {'from': 20, 'pow': 1, 'rho': 'table'}},
  'P10k95': {'starPow': w(0.95), 'starPhase': {'from': 10, 'pow': 1, 'rho': 'table'}},
  'P20m105k96': {'starPow': w(0.96), 'starPhase': {'from': 20, 'pow': 1, 'rho': 'table', 'maxF': 1.05}},
  'D1k96': {'starPowDiv1': True, 'starPow': w(0.96)},
}
key = sys.argv[1] if len(sys.argv) > 1 else 'P20k95'
BASE = {"fairAuto": True, "career": {"spread": 2, "pEarly": 0.25, "pLate": 0.25}, "soft": {"prog": 30},
        "vintage": {"enter": 0.08, "stay": 0.65, "p5": 0.45, "p4": 0.35}, "ses": {"stagger": True, "tgDec": True},
        "report": {"every": 3, "gen": "trade", "lens": "auto"}, "ovList": {"deadline": 6, "react": "session"}, "firstSquad": True}
FINAL = {**BASE, **DYN[key]}
def V(tag, extra=None, n=20, h=1000, b=None, o=None, frm=1):
    oo = dict(o if o is not None else FINAL); oo.update(extra or {})
    d = {"tag": tag, "o": oo, "n": n, "h": h, "from": frm}
    if b: d["b"] = b
    return d
M = {}
# 1+3+8: gates of the integrated set (20 seeds) + skilled/naive + prog alternatives
M['gates'] = [V('FIN free', b={'series': True}), V('FIN paid1', b={'pay': 'paid1'}, h=300), V('FIN dolphin', b={'pay': 'dolphin'}, h=300), V('FIN whale', b={'pay': 'whale'}, h=300),
              V('FIN DYN', b={'strategy': 'DYN'}, h=800), V('FIN NAIVE', b={'strategy': 'NAIVE'}, h=800),
              V('FIN short', b={'profile': 'short'}, h=500), V('FIN prog40', {'soft': {'prog': 40}}),
              V('ALT D1only k96', {k: None for k in ('starPhase',)} | DYN['D1k96'])]
# 2: F5 lin20 + F2 on old saves (t+60)
mig = []
for at, mod, pre, lab in [(40, None, None, '@40'), (100, None, None, '@100'), (100, {'wage': 'high'}, None, '@100 hiwage'), (100, {'cash': 'poor', 'wage': 'high'}, 'RC110', '@100 v110poor'),
                          (400, None, None, '@400'), (400, {'wage': 'high'}, None, '@400 hiwage'), (400, {'cash': 'poor', 'wage': 'high'}, 'RC110', '@400 v110poor'), (1000, None, None, '@1000')]:
    for react in (False, True):
        b = {'migrateAt': at, 'keepHourly': True}
        if mod: b['migMod'] = mod
        if pre: b['pre'] = pre
        mig.append(V(f"mig {lab} {'F2' if react else 'noF2'}", {'e1Phase': 20, **({'f2': {'react': True}} if react else {})}, h=at + 60, b=b))
M['mig'] = mig
# 4: overflow list, deadline in played matchdays; offline never counts
M['ov'] = [V('ov lapsed never', {'ovList': {'deadline': 6, 'react': 'never'}}, h=200, b={'profile': 'lapsed'}),
           V('ov lapsed session', {'ovList': {'deadline': 6, 'react': 'session'}}, h=200, b={'profile': 'lapsed'}),
           V('ov short never', {'ovList': {'deadline': 6, 'react': 'never'}}, h=200, b={'profile': 'short'}),
           V('ov casual never', {'ovList': {'deadline': 6, 'react': 'never'}}, h=200, b={'profile': 'casual'}),
           V('ov regular immediate', {'ovList': {'deadline': 6, 'react': 'immediate'}}, h=200)]
# 6: talent report lenses (who chooses what) + off
M['rep'] = [V(f"rep {l}", {'report': {'every': 3, 'gen': 'trade', 'lens': l}}, h=400) for l in ('stars', 'need', 'ready', 'value', 'random')] + \
           [V('rep off', {'report': None}, h=400), V('rep indep auto', {'report': {'every': 3, 'gen': 'indep', 'lens': 'auto'}}, h=400)]
# 7: purchase value proposal B: Empire = X min of active income (s = X/400), all packs by their minutes
pay = []
for X in (0, 20, 40, 60, 90, 120, 180):
    ex = {'packScale': {'s': X / 400}} if X else {}
    for p in ('dolphin', 'whale'): pay.append(V(f"buy X{X} {p}", ex, h=300, b={'pay': p}))
    if X in (0, 60, 180): pay.append(V(f"buy X{X} whale long", ex, h=1000, b={'pay': 'whale'}))
    if X in (0, 120):
        for s in ('DYN', 'NAIVE'): pay.append(V(f"buy X{X} whale {s}", ex, h=300, b={'pay': 'whale', 'strategy': s}))
for s in ('DYN', 'NAIVE'): pay.append(V(f"buy free {s}", None, h=300, b={'strategy': s}))
pay.append(V('buy free', None, h=300))
M['pay'] = pay
fork = []
for at in (10, 40, 100, 250):
    hh = at + (40 if at < 40 else 60)
    fork.append(V(f"fork none @{at}", None, h=hh, b={'series': True}))
    for X in (0, 60, 180):
        fork.append(V(f"fork X{X} @{at}", {'packScale': {'s': X / 400}} if X else {}, h=hh, b={'buyAt': [{'h': at, 'idx': 4}], 'series': True}))
M['fork'] = fork
# 8: stress tests (economic dead ends) and session patterns
st = []
for k in ('oversell', 'overbuild', 'wagesReleg', 'zeroGK'):
    for at in (30, 120): st.append(V(f"shock {k} @{at}", None, h=at + 150, b={'shock': {'at': at, 'kind': k}}))
M['stress'] = st
M['ses'] = [V('ses five', None, h=300, b={'profile': 'five'}), V('ses micro', None, h=300, b={'profile': 'micro'}), V('ses mixed', None, h=300, b={'profile': 'mixed'})]
# extra 20-seed calibration after gates (FIN prog30 missed E6/D1 by <=0.3-1.6 pp)
P = DYN['P20m105k96']
M['cal'] = [V('cal k94 p30', {'starPow': w(0.94)}), V('cal k96 p35', {'soft': {'prog': 35}}), V('cal k94 p35', {'starPow': w(0.94), 'soft': {'prog': 35}}),
            V('cal NOSTAR p30', {'starPow': None, 'starPowDiv1': None, 'starPhase': None}),
            V('P40 paid1', {'soft': {'prog': 40}}, h=300, b={'pay': 'paid1'}), V('P40 dolphin', {'soft': {'prog': 40}}, h=300, b={'pay': 'dolphin'}),
            V('P40 whale', {'soft': {'prog': 40}}, h=300, b={'pay': 'whale'})]
# F5/F2 re-check at prog 40 (recommended after cal): the wage-pressure cases only
M['migp40'] = [dict(v, tag=v['tag'].replace('mig ', 'mig40 '), o=dict(v['o'], soft={'prog': 40})) for v in mig
               if any(x in v['tag'] for x in ('@100 hiwage', '@400 hiwage', '@400 v110poor', '@100 v110poor'))]
# star power on migrated saves: dip with/without stars and with a 20-season star phase-in for migrated saves (starMig)
M['migstar'] = [dict(v, tag=v['tag'].replace('mig ', f'mst {lab} '), o=dict(v['o'], **ex)) for v in mig if v['tag'] in ('mig @100 noF2', 'mig @400 noF2')
                for lab, ex in (('starMig20', {'starMig': 20}), ('NOSTAR', {'starPow': None, 'starPowDiv1': None, 'starPhase': None}))]
# diagnosis of the migration dip (@400, 6 seeds, 430 h): FIN / without stars / without F3a / starMig 20
_m4 = [v for v in mig if v['tag'] == 'mig @400 noF2'][0]
M['migprobe'] = [dict(_m4, tag=t, o=dict(_m4['o'], **ex), n=6, h=430) for t, ex in (('probe FIN', {}), ('probe NOSTAR', {'starPow': None, 'starPowDiv1': None, 'starPhase': None}),
                 ('probe NOREP', {'report': None}), ('probe FIN starMig20', {'starMig': 20}))]
for k, v in M.items():
    open(f'final-vars-{k}.json', 'w').write(json.dumps(v))
    print(k, len(v), 'variants', sum(x['n'] for x in v), 'runs')
