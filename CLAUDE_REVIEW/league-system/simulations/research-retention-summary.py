# R2: samler novelty-*.json til research-retention-out/summary.md (kør fra repo-roden: python3 <denne fil>)
import json, glob, os
D = 'CLAUDE_REVIEW/league-system/simulations/research-retention-out'
rows = []
for f in sorted(glob.glob(f'{D}/novelty-*.json')):
    d = json.load(open(f)); ev = {e['id']: e['h'] for e in d['events']}
    rows.append((d, ev))
L = ['# R2 – nye synlige mål over 1.000 aktive timer (målt)', '',
     'Kilde: `research-retention-novelty.ts` (uændret motor + ligaprototype, regel tuned + 6 hold/gruppe, maks 3 ligahold/afdeling). "Novel" = noget sker for første gang. "Tier" = foreslåede trappe-milepæle (badges), ikke implementeret i spillet.', '',
     '## Sidste "første gang"-begivenhed og største hul (timer)', '',
     '| Strategi | Profil | Seed | Senior Div 1 første gang (t) | Sidste novel (t) | Hul 10–50 t | Hul 50–100 t | Hul 100–250 t | Hul 250–500 t | Hul 500–1000 t | Med tiers: 50–100 / 100–250 / 250–500 / 500–1000 |',
     '|---|---|---:|---:|---|---:|---:|---:|---:|---:|---|']
for d, ev in rows:
    g = {x['window']: x['maxGapH'] for x in d['gapsNovelOnly']}; t = {x['window']: x['maxGapH'] for x in d['gapsWithTiers']}
    ln = d['lastNovel'][-1] if d['lastNovel'] else {'h': None, 'text': ''}
    L.append(f"| {d['strategy']} | {d['profile']} | {d['seed']} | {ev.get('senior-best:1', '–')} | {ln['h']} ({ln['text']}) | {g['10-50 t']} | {g['50-100 t']} | {g['100-250 t']} | {g['250-500 t']} | {g['500-1000 t']} | {t['50-100 t']} / {t['100-250 t']} / {t['250-500 t']} / {t['500-1000 t']} |")
L += ['', '## A-holdenes sportslige bevægelse pr. vindue (sæsoner med titel/op/ned for mindst ét junior-A-hold)', '',
      '| Strategi | Profil | Seed | 0–10 | 10–50 | 50–100 | 100–250 | 250–500 | 500–1000 | Nedrykninger 500–1000 | Junior Double / Treble / Crown |', '|---|---|---:|---|---|---|---|---|---|---:|---|']
for d, ev in rows:
    s = {x['window']: x for x in d['sportByWindow']}
    c = lambda w: f"{s[w]['seasonsWithAChange']}/{s[w]['seasons']}"
    L.append(f"| {d['strategy']} | {d['profile']} | {d['seed']} | {c('0-10 t')} | {c('10-50 t')} | {c('50-100 t')} | {c('100-250 t')} | {c('250-500 t')} | {c('500-1000 t')} | {s['500-1000 t']['relegations']} | {d['doubles']} / {d['trebles']} / {d['final']['juniorCrowns']} |")
L += ['', '## Slutstatus efter 1.000 t', '', '| Strategi | Profil | Seed | Senior Div 1-sæsoner | Senior Div 1-titler | Junior A-titler | Div 1-titler C/Y/T/A | Hjemmeavlede seniorer | Ligakampe |', '|---|---|---:|---:|---:|---:|---|---:|---:|']
for d, ev in rows:
    f = d['final']
    L.append(f"| {d['strategy']} | {d['profile']} | {d['seed']} | {f['seniorDiv1Seasons']} | {f['seniorDiv1Titles']} | {f['juniorATitles']} | {'/'.join(map(str, f['juniorDiv1Titles']))} | {f['graduates']} | {f['clubMatches']} |")
open(f'{D}/summary.md', 'w').write('\n'.join(L) + '\n'); print('\n'.join(L))
