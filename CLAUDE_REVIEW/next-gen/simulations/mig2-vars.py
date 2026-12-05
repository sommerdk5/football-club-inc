#!/usr/bin/env python3
"""MIG2 (plan/14): writes mig2-vars-<matrix>.json for mig2-batch.mjs. Base = FIN (plan/13, P20m105k96) with prog 40 (B2)."""
import json, sys, copy
W = [0.444, 0.519, 0.592, 0.741, 1.333]
def w(k): return [round(x * k, 4) for x in W]
FIN = {"fairAuto": True, "career": {"spread": 2, "pEarly": 0.25, "pLate": 0.25}, "soft": {"prog": 40},
       "vintage": {"enter": 0.08, "stay": 0.65, "p5": 0.45, "p4": 0.35}, "ses": {"stagger": True, "tgDec": True},
       "report": {"every": 3, "gen": "trade", "lens": "auto"}, "ovList": {"deadline": 6, "react": "session"}, "firstSquad": True,
       "starPow": w(0.96), "starPhase": {"from": 20, "pow": 1, "rho": "table", "maxF": 1.05}}
MIGBASE = {**FIN, "e1Phase": 20}
SAVES = [(40, None, None, '@40'), (100, None, None, '@100'), (100, {'wage': 'high'}, None, '@100 hiwage'), (100, {'cash': 'poor', 'wage': 'high'}, 'RC110', '@100 v110poor'),
         (400, None, None, '@400'), (400, {'wage': 'high'}, None, '@400 hiwage'), (400, {'cash': 'poor', 'wage': 'high'}, 'RC110', '@400 v110poor'), (1000, None, None, '@1000')]
def mig(tag, ex, saves, n=20, after=60, f2=False, frm=1, ctl=False):
    out = []
    for at, mod, pre, lab in saves:
        b = {'migrateAt': (10 ** 9 if ctl else at), 'keepHourly': True, 'diag': True}
        if mod: b['migMod'] = mod
        if pre: b['pre'] = pre
        o = copy.deepcopy(MIGBASE); o.update(ex or {})
        if f2: o['f2'] = {'react': True}
        out.append({'tag': f"{tag} {lab}{' F2' if f2 else ''}", 'o': o, 'n': n, 'h': at + after, 'from': frm, 'b': b})
    return out
CANDS = {
    'FIN': {},
    'FINsm': {'starMig': 20},
    'A': {'starMig': 20, 'mig2': {'pos': 'xi'}},
    'B': {'mig2': {'pos': 'xi', 'stars': 'neutral'}},
    'C': {'mig2': {'pos': 'xi', 'stars': 'rank'}},
    'D': {'mig2': {'pos': 'xi', 'stars': 'neutral', 'calm': 1, 'juniorAge': 'level'}},
}
M = {}
scr = [s for s in SAVES if s[3] in ('@100', '@400', '@400 hiwage')]
M['scr'] = mig('ctl', {}, scr, n=6, ctl=True) + [v for k, ex in CANDS.items() for v in mig(k, ex, scr, n=6)]
DG = {'rel': True, 'declGrace': 6, 'declPh': 20}
CANDS2 = {
    'A2': {'starMig': 20, 'mig2': {'pos': 'xi', **DG}},
    'B2': {'mig2': {'pos': 'xi', 'stars': 'neutral', **DG}},
    'C2': {'mig2': {'pos': 'xi', 'stars': 'rank', **DG}},
    'E2': {'mig2': {'pos': 'xi', 'stars': 'neutral', 'calm': 6, **DG}},
    'Brel': {'mig2': {'pos': 'xi', 'stars': 'neutral', 'rel': True}},
}
M['r2'] = [v for k, ex in CANDS2.items() for v in mig(k, ex, scr, n=6)]
MB = {'pos': 'xi', 'stars': 'neutral', 'rel': True}
CANDS3 = {
    'B3': {'mig2': {**MB, 'capFix': True}},
    'B3w': {'mig2': {**MB, 'capFix': True}, 'wagePh': {'seasons': 20, 'legacyAfford': 0.6}},
    'B3w4': {'mig2': {**MB, 'capFix': True}, 'wagePh': {'seasons': 20, 'legacyAfford': 0.4}},
    'Bw': {'mig2': MB, 'wagePh': {'seasons': 20, 'legacyAfford': 0.6}},
}
M['r3'] = [v for k, ex in CANDS3.items() for v in mig(k, ex, scr, n=6)] + mig('B3w', CANDS3['B3w'], scr, n=6, f2=True)
M['r4'] = mig('B3wR', {**CANDS3['B3w'], 'meRoll': 24}, scr, n=6) + mig('B3wR', {**CANDS3['B3w'], 'meRoll': 24}, scr, n=6, f2=True) + \
          [{'tag': 'fresh R24', 'o': {**FIN, 'meRoll': 24}, 'n': 6, 'h': 300, 'b': {'series': True}}, {'tag': 'fresh FIN', 'o': FIN, 'n': 6, 'h': 300, 'b': {'series': True}}]
REC = CANDS3['B3w']
_ctl = [x for x in SAVES if 'hiwage' not in x[3]]
_cmp = [x for x in SAVES if x[3] in ('@40', '@100', '@400', '@400 hiwage')]
_f2 = [x for x in SAVES if x[3] in ('@400', '@400 hiwage')]
# FINsm (plan/13 migration) is only screened (scr, 6 seeds) and F2 only on @400 and @400 hiwage: compute budget (plan/14 Kørsler)
M['mfin'] = mig('ctl', {}, _ctl, ctl=True) + mig('REC', REC, SAVES) + mig('REC', REC, _f2, f2=True)
# long run: migrated vs fresh clubs at the same stage (300 h after the update), season log kept
M['mlong'] = [dict(v, b=dict(v['b'], keepSeason=True)) for v in mig('LONG', REC, [x for x in SAVES if x[3] in ('@100', '@400')], after=300)]
# B3: F3a dimensioning at prog 40 (free BAL 1.000 h). Baseline FIN prog40 = plan/13 'FIN prog40' (final-gates, seeds 1-20; mig2-lib is bit-identical).
def V(tag, extra=None, n=20, h=1000, b=None, base=None):
    o = copy.deepcopy(base or FIN); o.update(extra or {}); d = {'tag': tag, 'o': o, 'n': n, 'h': h}
    if b: d['b'] = b
    return d
RQ = lambda q: {'report': {'every': 3, 'gen': 'trade', 'lens': 'auto', 'q': q}}
M['rep2'] = [V('R1 top4d2', RQ({'top': {'div': 2, 'cap': 4}})),
             V('R2 top4d2 low6', RQ({'top': {'div': 2, 'cap': 4}, 'low': {'div': 6, 'add': 0.1}})),
             V('R3 frac85 low6', RQ({'frac': 0.85, 'low': {'div': 6, 'add': 0.15}})),
             # R4 (R2 + prog 35) dropped after R1/R2 failed D1 relegation (plan/14 §3)
             ]  # R5 (no swap) not run: compute budget (plan/14 Kørsler)
M['rep3'] = [V('R6 low6 topF2x0.6', RQ({'low': {'div': 6, 'add': 0.1}, 'topFrac': {'div': 2, 'mult': 0.6}})),
             V('R7 low6 frac85 topF1x0.7', RQ({'frac': 0.85, 'low': {'div': 6, 'add': 0.15}, 'topFrac': {'div': 1, 'mult': 0.7}})),
             V('R8 low6 frac85 p45', {**RQ({'frac': 0.85, 'low': {'div': 6, 'add': 0.15}}), 'soft': {'prog': 45}})]
# B4: what one purchase enables. Probe snapshots at t5/t20/t60/t150/t300 (free, X40 whale/dolphin), one Empire (X40) at a stage
# vs the same seed without purchase (paid ledger per hour = how fast Club Cash is spent).
X40 = {'packScale': {'s': 0.1}}
PR = {'probe': True, 'probeAt': [5, 20, 60, 150, 300], 'diag': True}
M['b4'] = [V('b4 free', None, h=300, b=dict(PR)), V('b4 X40 whale', X40, h=300, b={**PR, 'pay': 'whale'}), V('b4 X40 dolphin', X40, h=300, b={**PR, 'pay': 'dolphin'}),
           V('b4 none', X40, h=340, b={'diag': True})] + \
          [V(f'b4 one @{t}', X40, h=t + 40, b={'diag': True, 'buyAt': [{'h': t, 'idx': 4}]}) for t in (5, 20, 60, 150, 300)]
# Gates of the recommended combined set REC (plan/14 §5). Migration options only act on migrated saves (fresh clubs = FIN prog40);
# packs: Empire = 40 active minutes (s 0.1) on the proposed ladder 12/30/70/160/400. Q = chosen F3a offer (None = unchanged plan/13).
LAD = {'packScale': {'s': 0.1}, 'packMins': [12, 30, 70, 160, 400]}
def gates(Q=None, pref='GF'):
    ex = RQ(Q) if Q else {}
    return [V(f'{pref} free', ex, b={'series': True}), V(f'{pref} paid1', {**ex, **LAD}, h=300, b={'pay': 'paid1'}),
            V(f'{pref} dolphin', {**ex, **LAD}, h=300, b={'pay': 'dolphin'}), V(f'{pref} whale', {**ex, **LAD}, h=300, b={'pay': 'whale'}),
            # skilled free vs normal/naive paying (B4): 300 h
            V(f'{pref} free DYN', ex, h=300, b={'strategy': 'DYN'}), V(f'{pref} free NAIVE', ex, h=300, b={'strategy': 'NAIVE'}),
            V(f'{pref} dolphin NAIVE', {**ex, **LAD}, h=300, b={'pay': 'dolphin', 'strategy': 'NAIVE'}),
            V(f'{pref} whale NAIVE', {**ex, **LAD}, h=300, b={'pay': 'whale', 'strategy': 'NAIVE'})]
GQ = None  # set after rep2/rep3 (plan/14 §3)
M['gfin'] = gates(GQ)
# §2 wage reference: fresh FIN prog40 clubs with hourly series to the same club age as migrated @400 saves (unpaid share by window)
M['wfresh'] = [V('wfresh FIN', None, n=10, h=700, b={'series': True})]
# §4.5: G2/G6 failed for X 40 at prog 40 -> Empire = 20 / 30 active minutes on the same ladder (dolphin, whale)
M['gx'] = [V(f'GX{X} {p}', {'packScale': {'s': X / 400}, 'packMins': [12, 30, 70, 160, 400]}, h=300, b={'pay': p}) for X in (20, 30) for p in ('dolphin', 'whale')]
if __name__ == '__main__':
    for k, v in M.items():
        if len(sys.argv) > 1 and k not in sys.argv[1:]: continue
        open(f'mig2-vars-{k}.json', 'w').write(json.dumps(v)); print(k, len(v), 'variants', sum(x['n'] for x in v), 'runs')
