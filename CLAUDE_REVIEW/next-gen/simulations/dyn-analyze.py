#!/usr/bin/env python3
"""Dynasty / era analysis (plan/10, workstream A). Reads launch2-*/dyn-* jsonl(.gz) runs and computes era metrics
on the per-season log (seasons after the first Division 1 season).
seasonLog row (launch2): [h, division, position, S, S/B1, best rival q, ME]
dyn rows add: [.., cashME, rings, centre, xiStars, xiAge, peakActive, homegrownXI, wageME]
Usage: python3 dyn-analyze.py <file.jsonl[.gz]> [tag-filter ...]
No-memory baseline: for every seed the title sequence is replaced by i.i.d. Bernoulli(p_seed) (200 replicas)."""
import sys, json, gzip, random, math
from collections import defaultdict
import numpy as np

def load(path):
    op = gzip.open if path.endswith('.gz') else open
    with op(path, 'rt') as f:
        for l in f:
            if l.strip():
                yield json.loads(l)

def post(log):
    """Seasons from the first Division 1 season on."""
    for i, r in enumerate(log):
        if r[1] == 1:
            return log[i:]
    return []

def streaks(t):
    out, n = [], 0
    for x in t:
        if x: n += 1
        else:
            if n: out.append(n)
            n = 0
    if n: out.append(n)
    return out

def eras(t, k=3, w=5):
    """Golden era = union of overlapping 5-season windows with >= 3 titles; returns list of (start, end) on title seasons."""
    n = len(t); q = [False] * n
    for i in range(0, n - w + 1):
        if sum(t[i:i + w]) >= k:
            for j in range(i, i + w): q[j] = True
    out, i = [], 0
    while i < n:
        if q[i]:
            j = i
            while j + 1 < n and q[j + 1]: j += 1
            ts = [x for x in range(i, j + 1) if t[x]]
            out.append((ts[0], ts[-1]))
            i = j + 1
        else: i += 1
    return out

def metrics(seqs, pos_seqs=None):
    """seqs: list of 0/1 title sequences (one per seed). Returns dict of era metrics."""
    N = sum(len(s) for s in seqs); T = sum(sum(s) for s in seqs)
    st = [x for s in seqs for x in streaks(s)]
    win = {}
    for w, thr in ((5, 3), (10, 5), (20, 7)):
        c = []
        for s in seqs:
            for i in range(0, len(s) - w + 1, 1): c.append(sum(s[i:i + w]))
        c = np.array(c) if c else np.array([0])
        p = T / max(1, N)
        win[w] = dict(mean=float(c.mean()), p90=float(np.percentile(c, 90)), max=int(c.max()), ge3=float((c >= 3).mean()), ge5=float((c >= 5).mean()), geThr=float((c >= thr).mean()),
                      zero=float((c == 0).mean()), disp=float(c.var() / max(1e-9, w * p * (1 - p))))
    E = []; after = []; rebuild20 = []; rebuild40 = []; gapE = []
    for s in seqs:
        es = eras(s)
        for i, (a, b) in enumerate(es):
            E.append((b - a + 1, sum(s[a:b + 1])))
            nxt = es[i + 1][0] if i + 1 < len(es) else None
            rem = len(s) - b - 1
            if rem >= 10: after.append(sum(s[b + 1:b + 11]) / 10)
            if rem >= 20: rebuild20.append(1 if nxt is not None and nxt - b <= 20 else 0)
            if rem >= 40: rebuild40.append(1 if nxt is not None and nxt - b <= 40 else 0)
            if nxt is not None: gapE.append(nxt - b)
    ac = []
    for lag in (1, 2, 3, 5, 10):
        xs, ys = [], []
        for s in seqs:
            a = np.array(s, float)
            if len(a) > lag + 5: xs.append(a[:-lag]); ys.append(a[lag:])
        x = np.concatenate(xs); y = np.concatenate(ys)
        ac.append(float(np.corrcoef(x, y)[0, 1]) if x.std() > 0 and y.std() > 0 else 0.0)
    ptt = [s[i + 1] for s in seqs for i in range(len(s) - 1) if s[i]]
    ptn = [s[i + 1] for s in seqs for i in range(len(s) - 1) if not s[i]]
    inEra = 0
    for s in seqs:
        for a, b in eras(s): inEra += sum(s[a:b + 1])
    return dict(seasons=N, titles=T / max(1, N), maxStreak=max(st) if st else 0, streakGe2=sum(1 for x in st if x >= 2) * 100 / max(1, N), streakGe3=sum(1 for x in st if x >= 3) * 100 / max(1, N),
                streakHist={k: sum(1 for x in st if x == k) for k in range(1, 8)}, win=win,
                eras100=len(E) * 100 / max(1, N), eraLen=(float(np.mean([e[0] for e in E])) if E else 0), eraLenMax=(max(e[0] for e in E) if E else 0), eraTitles=(float(np.mean([e[1] for e in E])) if E else 0),
                titlesInEra=inEra / max(1, T), after10=(float(np.mean(after)) if after else None), rebuild20=(float(np.mean(rebuild20)) if rebuild20 else None), rebuild40=(float(np.mean(rebuild40)) if rebuild40 else None),
                eraGapMed=(float(np.median(gapE)) if gapE else None), ac=ac, pTT=float(np.mean(ptt)) if ptt else 0, pTN=float(np.mean(ptn)) if ptn else 0)

def nomemory(seqs, reps=200, seed=7):
    rng = random.Random(seed); out = []
    for r in range(reps):
        sim = []
        for s in seqs:
            p = sum(s) / max(1, len(s)); sim.append([1 if rng.random() < p else 0 for _ in s])
        out.append(metrics(sim))
    def avg(key, sub=None, sub2=None):
        vals = [(m[key] if sub is None else (m[key][sub] if sub2 is None else m[key][sub][sub2])) for m in out]
        vals = [v for v in vals if v is not None]
        return float(np.mean(vals)) if vals else None
    return dict(maxStreak=avg('maxStreak'), streakGe3=avg('streakGe3'), eras100=avg('eras100'), eraLen=avg('eraLen'), titlesInEra=avg('titlesInEra'),
                w5ge3=avg('win', 5, 'ge3'), w10ge5=avg('win', 10, 'ge5'), w20ge7=avg('win', 20, 'geThr'), w10zero=avg('win', 10, 'zero'), w10disp=avg('win', 10, 'disp'), w20disp=avg('win', 20, 'disp'),
                ac1=float(np.mean([m['ac'][0] for m in out])), rebuild40=avg('rebuild40'), after10=avg('after10'),
                maxStreakP95=float(np.percentile([m['maxStreak'] for m in out], 95)), eras100P95=float(np.percentile([m['eras100'] for m in out], 95)), w10dispP95=float(np.percentile([m['win'][10]['disp'] for m in out], 95)))

def corr_block(runs):
    """Lagged correlations between drivers and titles (dyn rows only)."""
    rows = []
    for r in runs:
        lg = post(r['seasonLog'])
        for i in range(len(lg)):
            rows.append((r['seed'], i, lg[i]))
    return rows

def summarize(runs, label):
    seqs = []; pos = []
    for r in runs:
        lg = post(r['seasonLog'])
        seqs.append([1 if (x[1] == 1 and x[2] == 1) else 0 for x in lg])
        pos.append([x[2] + (0 if x[1] == 1 else 7 * (x[1] - 1)) for x in lg])
    m = metrics(seqs); b = nomemory(seqs)
    # position autocorrelation and S/B1 autocorrelation
    def acf(series, lag):
        xs, ys = [], []
        for s in series:
            a = np.array(s, float)
            if len(a) > lag + 5: xs.append(a[:-lag]); ys.append(a[lag:])
        x = np.concatenate(xs); y = np.concatenate(ys)
        return float(np.corrcoef(x, y)[0, 1])
    sb = [[x[4] for x in post(r['seasonLog'])] for r in runs]
    m['posAC'] = [acf(pos, l) for l in (1, 5, 10)]
    m['sbAC'] = [acf(sb, l) for l in (1, 5, 10, 20)]
    # relegations from Div 1 per 100 post seasons
    rel = 0
    for r in runs:
        lg = post(r['seasonLog'])
        for i in range(1, len(lg)):
            if lg[i - 1][1] == 1 and lg[i][1] == 2: rel += 1
    m['releg100'] = rel * 100 / max(1, m['seasons'])
    m['div1share'] = sum(1 for r in runs for x in post(r['seasonLog']) if x[1] == 1) / max(1, m['seasons'])
    return dict(label=label, n=len(runs), m=m, base=b)

def fmt(s):
    m, b = s['m'], s['base']; w = m['win']
    return (f"{s['label']:<26} n={s['n']:>2} seas={m['seasons']:>6} T={m['titles']*100:5.1f}% D1={m['div1share']*100:4.1f}% rel/100={m['releg100']:4.1f} | "
            f"maxStreak {m['maxStreak']} (nm {b['maxStreak']:.1f}/p95 {b['maxStreakP95']:.0f}) st>=3/100 {m['streakGe3']:.2f} (nm {b['streakGe3']:.2f}) | "
            f"eras/100 {m['eras100']:.2f} (nm {b['eras100']:.2f}/p95 {b['eras100P95']:.2f}) len {m['eraLen']:.1f} max {m['eraLenMax']} titles/era {m['eraTitles']:.1f} inEra {m['titlesInEra']*100:.0f}% (nm {b['titlesInEra']*100:.0f}%) | "
            f"w5>=3 {w[5]['ge3']*100:.2f}% (nm {b['w5ge3']*100:.2f}) w10>=5 {w[10]['ge5']*100:.2f}% (nm {b['w10ge5']*100:.2f}) w20>=7 {w[20]['geThr']*100:.2f}% (nm {b['w20ge7']*100:.2f}) w10=0 {w[10]['zero']*100:.0f}% (nm {b['w10zero']*100:.0f}) | "
            f"disp10 {w[10]['disp']:.2f} (nm {b['w10disp']:.2f}/p95 {b['w10dispP95']:.2f}) disp20 {w[20]['disp']:.2f} (nm {b['w20disp']:.2f}) | ac1..10 {' '.join(f'{x:+.3f}' for x in m['ac'])} P(T|T) {m['pTT']*100:.1f} P(T|-) {m['pTN']*100:.1f} | "
            f"after10 {m['after10'] if m['after10'] is None else round(m['after10']*100,1)}% reb20 {m['rebuild20']} reb40 {m['rebuild40']} (nm {b['rebuild40']}) gapMed {m['eraGapMed']} | posAC {' '.join(f'{x:+.2f}' for x in m['posAC'])} sbAC {' '.join(f'{x:+.2f}' for x in m['sbAC'])}")

if __name__ == '__main__' and not any(a in sys.argv for a in ('--table', '--corr', '--decline')):
    path = sys.argv[1]; flt = sys.argv[2:]
    by = defaultdict(list)
    for r in load(path):
        if r.get('pay', 'free') != 'free': continue
        if flt and not any(f == r['tag'] for f in flt): continue
        if not r.get('seasonLog'): continue
        by[r['tag']].append(r)
    for tag, runs in by.items():
        s = summarize(runs, tag)
        print(fmt(s))
        if '--json' in sys.argv: print(json.dumps(s))

def corr_report(runs, label):
    """Lagged correlation of drivers (season t-k) with title / Div-1 position at season t (dyn season-log columns)."""
    cols = {'eff/B1': 7, 'S/B1': 4, 'xiStars': 11, 'n5XI': 14, 'xiAge': 12, 'rings': 9, 'centre': 10, 'cash/ME': 8, 'rivalPeak': 13, 'wage/ME': 15, 'maxq': 5}
    out = []
    for name, c in cols.items():
        line = []
        for k in (0, 1, 3, 5, 10):
            xs, ys = [], []
            for r in runs:
                lg = post(r['seasonLog'])
                if not lg or len(lg[0]) <= c: continue
                for i in range(k, len(lg)):
                    xs.append(lg[i - k][c]); ys.append(1 if (lg[i][1] == 1 and lg[i][2] == 1) else 0)
            if len(xs) > 10 and np.std(xs) > 0: line.append(f"{np.corrcoef(xs, ys)[0, 1]:+.3f}")
            else: line.append('  n/a ')
        out.append(f"  {name:<9} lag0/1/3/5/10: {' '.join(line)}")
    # spread of effective strength
    ef = [x[7] for r in runs for x in post(r['seasonLog']) if len(x) > 7 and x[1] == 1]
    print(f"{label}: eff/B1 p5/p50/p95 {np.percentile(ef, 5):.3f} {np.percentile(ef, 50):.3f} {np.percentile(ef, 95):.3f}" if ef else label)
    print('\n'.join(out))

if __name__ == '__main__' and '--corr' in sys.argv:
    by = defaultdict(list)
    for r in load([a for a in sys.argv[1:] if '.jsonl' in a][0]):
        if r.get('seasonLog'): by[r['tag']].append(r)
    for tag, runs in by.items(): corr_report(runs, tag)

def table_row(runs, label):
    s = summarize(runs, label); m, b = s['m'], s['base']
    D1 = [x for r in runs for x in post(r['seasonLog']) if x[1] == 1]
    tD1 = sum(1 for x in D1 if x[2] == 1) / max(1, len(D1))
    ef = [x[7] if len(x) > 7 else x[4] for x in D1]
    p = lambda v: f"{v*100:.1f}"
    return (f"| {label} | {len(runs)} | {m['seasons']} | {p(tD1)} % | {p(m['div1share'])} % | {m['maxStreak']} ({b['maxStreak']:.1f}) | {m['streakGe3']:.2f} ({b['streakGe3']:.2f}) | "
            f"{m['eras100']:.2f} ({b['eras100']:.2f}) | {m['eraLen']:.1f} / {m['eraLenMax']} | {m['titlesInEra']*100:.0f} % ({b['titlesInEra']*100:.0f} %) | {p(m['win'][10]['ge5'])} ({p(b['w10ge5'])}) | "
            f"{m['win'][10]['disp']:.2f} ({b['w10dispP95']:.2f}) | {m['ac'][0]:+.3f} | {p(m['pTT'])} / {p(m['pTN'])} | "
            f"{'–' if m['after10'] is None else p(m['after10'])} | {'–' if m['rebuild40'] is None else p(m['rebuild40'])} % | {m['sbAC'][2]:+.2f} | {np.percentile(ef,5):.2f}–{np.percentile(ef,95):.2f} |")

if __name__ == '__main__' and '--table' in sys.argv:
    print("| Variant | seeds | sæsoner efter 1. Div 1 | titler/Div 1-sæson | Div 1-andel | maks. stime (nm) | stimer ≥3 /100 (nm) | æraer/100 (nm) | æralængde gns./maks | titler i æraer (nm) | 10-vinduer ≥5 titler % (nm) | dispersion 10 (nm p95) | AC lag1 | P(T|T) / P(T|ikke T) | titler/sæson 10 efter æra | ny æra ≤40 sæs. | S-AC lag10 | styrke/B1 p5–p95 |")
    print("|" + "---|" * 18)
    for path in [a for a in sys.argv[1:] if not a.startswith('--') and ('.jsonl' in a)]:
        by = defaultdict(list)
        tags = [a.split('=', 1)[1] for a in sys.argv if a.startswith('--tags=')]
        for r in load(path):
            if r.get('pay', 'free') != 'free' or not r.get('seasonLog'): continue
            by[r['tag']].append(r)
        for tag, runs in by.items():
            if tags and tag not in tags[0].split(','): continue
            print(table_row(runs, tag))

def decline_report(runs, label):
    """After each golden era: strength (eff/B1) and position change, time to next title / next era."""
    dE, dP, nextT, nextE, relegIn10 = [], [], [], [], 0; n = 0; peakEff = []
    for r in runs:
        lg = post(r['seasonLog']); t = [1 if (x[1] == 1 and x[2] == 1) else 0 for x in lg]
        es = eras(t)
        ef = [x[7] if len(x) > 7 else x[4] for x in lg]; ps = [x[2] + (0 if x[1] == 1 else 7) for x in lg]
        for i, (a, b) in enumerate(es):
            if b + 10 >= len(lg): continue
            n += 1
            pre = np.mean(ef[a:b + 1]); post10 = np.mean(ef[b + 1:b + 11]); dE.append(post10 / pre - 1); peakEff.append(pre)
            dP.append(np.mean(ps[b + 1:b + 11]) - np.mean(ps[a:b + 1]))
            if any(lg[j][1] > 1 for j in range(b + 1, b + 11)): relegIn10 += 1
            nt = next((j - b for j in range(b + 1, len(t)) if t[j]), None); nextT.append(nt if nt is not None else 999)
            ne = es[i + 1][0] - b if i + 1 < len(es) else 999; nextE.append(ne)
    if not n: print(f"{label}: no eras"); return
    nextT = np.array(nextT); nextE = np.array(nextE)
    print(f"| {label} | {n} | {np.mean(peakEff):.2f} | {np.mean(dE)*100:+.1f} % | {np.mean(dP):+.2f} | {relegIn10*100/n:.0f} % | {np.median(nextT):.0f} | {np.median(nextE):.0f} | {(nextE<=20).mean()*100:.0f} % | {(nextE<=40).mean()*100:.0f} % |")

if __name__ == '__main__' and '--decline' in sys.argv:
    print("| Variant | æraer | styrke/B1 i æra | styrke 10 sæs. efter vs. æra | placering 10 efter vs. æra | nedrykning ≤10 sæs. | sæs. til næste titel (median) | sæs. til næste æra (median) | ny æra ≤20 | ≤40 |")
    print("|" + "---|" * 10)
    for path in [a for a in sys.argv[1:] if '.jsonl' in a]:
        by = defaultdict(list)
        for r in load(path):
            if r.get('pay', 'free') == 'free' and r.get('seasonLog'): by[r['tag']].append(r)
        for tag, runs in by.items(): decline_report(runs, tag)
