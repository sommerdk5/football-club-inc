#!/usr/bin/env python3
"""MIG2 (plan/14 B5): long run after the update vs fresh clubs at the same club age.
Migrated: out/mig2-mlong.jsonl (REC, update @100/@400, +300 h, seasonLog kept). Fresh: final-gates 'FIN prog40' (20 seeds, 1.000 t; mig2-lib bit-identical).
Windows (club hours): [at, at+100) and [at+100, at+300). seasonLog row = [h, div, pos, S, S/B1, ...]."""
import json, gzip, statistics as st, sys
def load(f):
    op = gzip.open if f.endswith('.gz') else open
    return [json.loads(l) for l in op(f, 'rt') if l.strip()]
fresh = [r for r in load('out/final-gates.jsonl.gz') if r['tag'] == 'FIN prog40']
mig = load('out/mig2-mlong.jsonl')
def met(sl, a, b):
    s = [x for x in sl if a <= x[0] < b]
    d1 = [x for x in s if x[1] == 1]
    rel = sum(1 for i in range(1, len(s)) if s[i][1] > s[i - 1][1] and s[i - 1][1] == 1)
    return dict(n=len(s), d1=len(d1) / len(s) if s else float('nan'), ti=sum(1 for x in d1 if x[2] == 1) / len(d1) if d1 else 0.0,
                rel=rel / len(d1) if d1 else 0.0, sb=st.mean(x[4] for x in d1) if d1 else float('nan'), div=st.mean(x[1] for x in s) if s else float('nan'))
def summ(rs, a, b):
    ms = [met(r['seasonLog'], a, b) for r in rs]
    out = {}
    for k in ('d1', 'ti', 'rel', 'sb', 'div'):
        v = [m[k] for m in ms if m[k] == m[k]]
        out[k] = (st.mean(v), min(v), max(v)) if v else (float('nan'),) * 3
    # pooled rates (seasons-weighted)
    nd1 = sum(m['d1'] * m['n'] for m in ms); out['tiP'] = sum(m['ti'] * m['d1'] * m['n'] for m in ms) / nd1 if nd1 else 0
    out['n'] = len(rs); return out
f = lambda t: f"{t[0]*100:.1f} % ({t[1]*100:.0f}–{t[2]*100:.0f})"
g = lambda t: f"{t[0]:.3f} ({t[1]:.2f}–{t[2]:.2f})"
print('| Gruppe | Vindue (klubtimer) | n | Div-gns. | D1-andel | Titler/D1-sæson | D1-nedrykn./D1-sæson | S/B1 i D1 |')
print('|---|---|---|---|---|---|---|---|')
for lab in ('@100', '@400'):
    at = 100 if lab == '@100' else 400
    rs = [r for r in mig if r['tag'] == f'LONG {lab}']
    for a, b in ((at, at + 100), (at + 100, at + 300)):
        for name, grp in ((f'REC {lab} (migreret)', rs), ('Frisk FIN prog40', fresh)):
            s = summ(grp, a, b)
            print(f"| {name} | {a}–{b} | {s['n']} | {s['div'][0]:.2f} | {f(s['d1'])} | {f(s['ti'])} | {f(s['rel'])} | {g(s['sb'])} |")
