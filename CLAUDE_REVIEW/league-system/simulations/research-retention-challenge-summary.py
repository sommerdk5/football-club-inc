# R2b: samler challenge-*.json til research-retention-out/challenge-summary.md (kør fra repo-roden)
import json, glob
D = 'CLAUDE_REVIEW/league-system/simulations/research-retention-out'
L = ['# R2b – Season Challenge, simuleret (målt)', '',
     'Kilde: `research-retention-challenge.ts`. Bots ændrer ikke adfærd efter udfordringen (passiv gennemførelse). Spillerens valg = ensartet tilfældig af de tre. Alle tre tilbud evalueres.', '',
     '| Strategi | Profil | Seed | Sæsoner | Valgt gennemført | 0–10 t | 10–100 t | 100–500 t | 500–1000 t | Safe p̂/faktisk | Stretch | Identity | Era (n) | Maks. hul mellem gennemførte (0–10/10–100/100–500/500–1000 t) | Længste stime uden succes (sæsoner) |',
     '|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|---:|']
allc = []
for f in sorted(glob.glob(f'{D}/challenge-*-s*.json')):
    d = json.load(open(f))['summary']; sl = d['slots']; w = [x['rate'] for x in d['chosenCompletionByWindow']]
    gp = '/'.join(str(x['maxGapH']) for x in d['gapsBetweenCompletions'])
    fm = lambda s: f"{s['meanP']}/{s['done']}" if s['n'] else '–'
    L.append(f"| {d['strategy']} | {d['profile']} | {d['seed']} | {d['seasons']} | {d['chosenCompletion']} | {w[0]} | {w[1]} | {w[2]} | {w[3]} | {fm(sl['safe'])} | {fm(sl['stretch'])} | {fm(sl['identity'])} | {fm(sl['era'])} ({sl['era']['n']}) | {gp} | {d['maxLossStreak']} |")
    allc.append(d)
L += ['', '## Kalibrering (alle tilbud, alle kørsler samlet): forventet p̂ mod faktisk', '', '| p̂-spand | n | faktisk |', '|---|---:|---:|']
for i in range(10):
    n = sum(d['calibration'][i]['n'] for d in allc); ok = sum((d['calibration'][i]['actual'] or 0) * d['calibration'][i]['n'] for d in allc)
    L.append(f"| {i/10:.1f}–{(i+1)/10:.1f} | {n} | {ok/n:.3f} |" if n else f"| {i/10:.1f}–{(i+1)/10:.1f} | 0 | – |")
L += ['', '## Kategorier og identiteter (andel af tilbud / sæsoner)', '', '| Strategi | Profil | Seed | sporting | youth | development | club | history | era | Identitet-proxy (sæsoner) |', '|---|---|---:|---:|---:|---:|---:|---:|---:|---|']
for d in allc:
    c = d['categoryCounts']; t = sum(c.values())
    L.append(f"| {d['strategy']} | {d['profile']} | {d['seed']} | " + ' | '.join(f"{100*c.get(k,0)/t:.0f} %" for k in ['sporting','youth','development','club','history','era']) + ' | ' + ', '.join(f"{k} {v}" for k, v in sorted(d['identityCounts'].items(), key=lambda x: -x[1])) + ' |')
L += ['', '## Skabeloner (alle kørsler): antal tilbud, gns. p̂ (efter selvkalibrering), gns. rå p̂, faktisk', '', '| Skabelon | n | p̂ | rå p̂ | faktisk |', '|---|---:|---:|---:|---:|']
agg = {}
for d in allc:
    for k, v in d['byTpl'].items():
        a = agg.setdefault(k, [0, 0, 0, 0]); a[0] += v['n']; a[1] += v['meanP'] * v['n']; a[2] += v['meanRaw'] * v['n']; a[3] += v['done'] * v['n']
for k, a in sorted(agg.items(), key=lambda x: -x[1][0]):
    L.append(f"| {k} | {a[0]} | {a[1]/a[0]:.2f} | {a[2]/a[0]:.2f} | {a[3]/a[0]:.2f} |")
open(f'{D}/challenge-summary.md', 'w').write('\n'.join(L) + '\n'); print('\n'.join(L))
