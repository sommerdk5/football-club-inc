#!/usr/bin/env python3
"""FINAL (plan/13) item 8: stress tests (dead ends), forced waiting, automatic deductions, rich-get-richer, stadium stages,
short/long sessions. Usage: python3 final-misc.py <section> files..."""
import sys, json, gzip
from collections import defaultdict
import numpy as np
def load(p):
    op = gzip.open if p.endswith('.gz') else open
    by = defaultdict(list)
    with op(p, 'rt') as f:
        for l in f:
            if l.strip(): r = json.loads(l); by[r['tag']].append(r)
    return by
sec = sys.argv[1]
def q(xs, p): return float(np.percentile(np.array(xs, float), p))
if sec == 'stress':
    B = load(sys.argv[2])
    print('| Chok | n | division før → værst (p90 / maks) | t til værste | genvundet division (t, median / maks; ikke genvundet) | indtægt genvundet (t, median / maks) | gældstrin | maks. ventetid efter (min) |')
    print('|---|---|---|---|---|---|---|---|')
    for tag, rs in B.items():
        s = [r['shockInfo'] for r in rs]
        rec = [x['recoveredDiv'] for x in s if x['recoveredDiv'] is not None]; nr = sum(1 for x in s if x['recoveredDiv'] is None)
        inc = [x['recoveredIncome'] for x in s if x['recoveredIncome'] is not None]
        print(f"| {tag[6:]} | {len(rs)} | {np.mean([x['pre']['div'] for x in s]):.1f} → {np.mean([x['worstDiv'] for x in s]):.1f} ({q([x['worstDiv'] for x in s],90):.0f} / {max(x['worstDiv'] for x in s)}) | {np.median([x['hoursToWorst'] for x in s]):.0f} | {np.median(rec) if rec else float('nan'):.0f} / {max(rec) if rec else float('nan'):.0f}; {nr} | {np.median(inc) if inc else float('nan'):.0f} / {max(inc) if inc else float('nan'):.0f} ({len(s)-len(inc)} ikke) | {sum(x['debtAfter'] for x in s)} | {max(x['maxWaitAfter'] for x in s)*5} |")
if sec == 'free':  # FIN free (gates): waiting, deductions, rich-get-richer, stadium stages
    B = load(sys.argv[2]); rs = B[sys.argv[3] if len(sys.argv) > 3 else 'FIN free']
    print('### Tvungen venten (andel af 5-min-skridt, gratis BAL 1.000 t)')
    no = [r['fun']['noOption'] for r in rs]; ch = [r['fun']['choseWait'] for r in rs]
    nb = np.array([r['fun']['noOptByBand'] for r in rs], float).sum(0); sb = np.array([r['fun']['stepsByBand'] for r in rs], float).sum(0)
    print(f"Intet køb muligt (tvungen venten): {np.mean(no)*100:.1f} % (p10–p90 {q(no,10)*100:.1f}–{q(no,90)*100:.1f}; maks {max(no)*100:.1f} %) · valgt opsparing: {np.mean(ch)*100:.1f} % · pr. bånd Div 16–20/11–15/6–10/2–5/1: {' / '.join(f'{x*100:.1f} %' for x in nb/np.maximum(1,sb))}")
    print()
    print('### Automatiske fradrag (andel af optjent indtægt t1.000; median over seeds)')
    keys = defaultdict(list)
    for r in rs:
        c = r['cps'][-1]; e = max(1, c['earned'])
        for k, v in c['exp'].items(): keys[k].append(v / e)
        keys['waived (fraskrevet, ikke trukket)'].append(r['waived'] / e); keys['taxCharged (luksusskat, del af wagesE1)'].append(c['roi']['taxCharged'] / e)
    for k, v in sorted(keys.items(), key=lambda kv: -np.median(kv[1])):
        print(f"- {k}: {np.median(v)*100:.2f} % (maks {max(v)*100:.2f} %)")
    print()
    print('### Selvforstærkning (rich-get-richer)')
    def win_titles(r, a, b):
        L = [x for x in r['seasonLog'] if a < x[0] <= b and x[1] == 1]; return sum(1 for x in L if x[2] == 1) / max(1, len(L))
    early = np.array([-(r['firstDiv1'] or 999) for r in rs]); c100 = np.array([next(c for c in r['cps'] if c['h'] == 100)['roi']['cashME'] for r in rs]); rg100 = np.array([next(c for c in r['cps'] if c['h'] == 100)['rings'] for r in rs])
    t1 = np.array([win_titles(r, 0, 300) for r in rs]); t2 = np.array([win_titles(r, 300, 600) for r in rs]); t3 = np.array([win_titles(r, 600, 1000) for r in rs])
    def spearmanr(a, b):
        ra = np.argsort(np.argsort(a)); rb = np.argsort(np.argsort(b))
        class R: pass
        x = R(); x.correlation = float(np.corrcoef(ra, rb)[0, 1]); return x
    for lab, x in (('hurtigere til Div 1', early), ('kasse/ME t100', c100), ('ringe t100', rg100), ('titler t0–300', t1)):
        print(f"- Spearman({lab} → titler t600–1000) = {spearmanr(x, t3).correlation:+.2f}")
    print(f"- Spearman(titler t0–300 → t300–600) = {spearmanr(t1, t2).correlation:+.2f}; sd mellem seeds t0–300 / t300–600 / t600–1000: {t1.std()*100:.1f} / {t2.std()*100:.1f} / {t3.std()*100:.1f} pp")
    cm = np.array([[next((c for c in r['cps'] if c['h'] == h), r['cps'][-1])['roi']['cashME'] for h in (100, 250, 500, 1000)] for r in rs])
    print(f"- kasse/ME median t100/250/500/1000: {' / '.join(f'{x:.0f}' for x in np.median(cm, 0))} (maks t1000 {cm[:,3].max():.0f})")
    print()
    print('### Stadionringe og 6 visuelle trin (tid til ring k, aktive timer, median / p90; andel seeds der når)')
    ring_h = [[e['h'] for e in (r.get('events') or []) if e['t'] == 'ring'] for r in rs]
    for k in range(1, 11):
        hs = [x[k-1] for x in ring_h if len(x) >= k]
        print(f"- ring {k}: {np.median(hs) if hs else float('nan'):.0f} / {q(hs,90) if hs else float('nan'):.0f} t ({len(hs)}/{len(rs)})")
if sec == 'ses':
    print('| Mønster / sæt | n | S alle | S 10 t | S 40 t | S 100 t | S 250 t | S 500 t | maks. tørre i træk (median / maks) | beslutn./sess. | tryk/sess. |')
    print('|' + '---|' * 11)
    for p in sys.argv[2:]:
        B = load(p)
        for tag, rs in B.items():
            if 'short' not in tag and 'ses' not in tag and 'REC' not in tag: continue
            if not rs[0].get('ses'): continue
            st = {s['k']: [] for s in rs[0]['ses']}
            for r in rs:
                for s in r['ses']: st[s['k']].append(s)
            def sh(k): v = st.get(k, []); n = sum(x['n'] for x in v); return f"{sum(x['S'] for x in v)/max(1,n)*100:.0f} %" if n else '–'
            al = st['alle']; md = [x['maxDry']['S'] for x in al]
            print(f"| {tag} | {len(rs)} | {sh('alle')} | {sh('10t')} | {sh('40t')} | {sh('100t')} | {sh('250t')} | {sh('500t')} | {np.median(md):.0f} / {max(md)} | {sum(x['ma'] for x in al)/max(1,sum(x['n'] for x in al)):.2f} | {sum(x['taps'] for x in al)/max(1,sum(x['n'] for x in al)):.1f} |")
