// Tables for plan/03-mekanik-dossierer.md from out/plan-mech-runs.txt (JSON lines written by plan-mech-batch.mjs).
// Usage (repo root): node $TSX --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.json CLAUDE_REVIEW/next-gen/simulations/plan-mech-report.ts
// Output: out/plan-mech-report.txt
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MECHS, type MechSummary } from './plan-mech-lib';

const here = dirname(fileURLToPath(import.meta.url));
const runs: (MechSummary & { ms: number })[] = readFileSync(join(here, 'out', 'plan-mech-runs.txt'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const L: string[] = []; const log = (s = '') => L.push(s);
const med = (xs: number[]) => { const a = xs.filter(x => Number.isFinite(x)).sort((p, q) => p - q); if (!a.length) return NaN; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const rng = (xs: number[]) => { const a = xs.filter(Number.isFinite); return a.length ? `${Math.min(...a).toFixed(1)}–${Math.max(...a).toFixed(1)}` : '–'; };
const M = (n: number) => !Number.isFinite(n) ? '–' : Math.abs(n) >= 1e9 ? `${(n / 1e9).toFixed(2)} mia` : Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(1)} mio` : Math.abs(n) >= 1e3 ? `${(n / 1e3).toFixed(0)}k` : n.toFixed(0);
const P = (x: number) => Number.isFinite(x) ? `${(x * 100).toFixed(0)} %` : '–';
const pick = (mech: string, strategy: string, hours: number, profile = 'active') => runs.filter(r => r.mech === mech && r.strategy === strategy && r.hours === hours && r.profile === profile).sort((a, b) => a.seed - b.seed);
const ORDER = ['base', 'E1', 'cup', 'cupE1', 'intl', 'intlE1', 'rings', 'ringsE1', 'tr', 'trE1', 'trOpen', 'allE1'];

log('# Plan-mekanik: simuleringstabeller (genereret af plan-mech-report.ts)');
log('Enheder: $ spilpenge. Brutto/t = gennemsnit af timerne (0,8h, h] (kampdag + præmier + passiv netto + nye kilder).');
log('Disp/t = brutto − nye løbende omkostninger (markedsløn E1, ringvedligehold). 1 sæson ≈ 1 aktiv time.');
log();
log('## T1 Manager, aktiv profil, 500 t, seeds 0–2 (median; spænd for Div 1)');
log('| Design | n | Div 1 (t) | Brutto/t t5 | t25 | t100 | t500 | Disp/t t100 / t500 | Kasse t100 / t500 | ME t100 → t500 | Inflation brutto t500/t100 | Div 1-andel t50–200 / t200–500 | Sejr % t100+ | Styrke t100 / t500 | Kapacitet t500 | Feature-andel af brutto | Min. kasse | Trin i gæld | Fraskrevet |');
log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const m of ORDER) {
  const rs = pick(m, 'manager', 500); if (!rs.length) continue;
  const c = (h: number, k: string) => med(rs.map(r => r.cp[h]?.[k]));
  log(`| ${MECHS[m].name} | ${rs.length} | ${med(rs.map(r => r.firsts.div1 ?? NaN)).toFixed(1)} (${rng(rs.map(r => r.firsts.div1 ?? NaN))}) | ${M(c(5, 'gross'))} | ${M(c(25, 'gross'))} | ${M(c(100, 'gross'))} | ${M(c(500, 'gross'))} | ${M(c(100, 'disp'))} / ${M(c(500, 'disp'))} | ${M(c(100, 'cash'))} / ${M(c(500, 'cash'))} | ${M(c(100, 'me'))} → ${M(c(500, 'me'))} | ${(c(500, 'gross') / c(100, 'gross')).toFixed(2)}× | ${P(med(rs.map(r => r.div1Share['50-200'])))} / ${P(med(rs.map(r => r.div1Share['200-500'])))} | ${P(med(rs.map(r => r.winPct100 ?? NaN)))} | ${c(100, 'str').toFixed(0)} / ${c(500, 'str').toFixed(0)} | ${M(c(500, 'cap'))} | ${P(med(rs.map(r => r.featIncome / r.gross)))} | ${M(Math.min(...rs.map(r => r.minCash)))} | ${Math.max(...rs.map(r => r.negSteps))} | ${M(Math.max(...rs.map(r => r.waived)))} |`);
}
log();
log('## T1b Pr. seed: Div 1 (t) og Div 1-andel t200–500');
for (const m of ORDER) { const rs = pick(m, 'manager', 500); if (rs.length) log(`- ${m}: ${rs.map(r => `s${r.seed} ${r.firsts.div1?.toFixed(1) ?? '–'} t / ${P(r.div1Share['200-500'])}`).join(' · ')}`); }
log();
log('## T2 Feature-detaljer (manager, 500 t, sum over seeds 0–2)');
for (const m of ORDER) {
  const rs = pick(m, 'manager', 500); if (!rs.length) continue;
  const parts: string[] = [];
  const keys = new Set(rs.flatMap(r => Object.keys(r.featByKey)));
  for (const k of keys) parts.push(`${k} ${P(med(rs.map(r => (r.featByKey[k] ?? 0) / r.gross)))}`);
  for (const k of ['marketWages', 'upkeep', 'rings', 'transfers']) if (rs.some(r => r.spend[k])) parts.push(`dræn ${k} ${P(med(rs.map(r => (r.spend[k] ?? 0) / r.gross)))}`);
  const x = rs[0];
  if (x.cup) parts.push(`pokaltitler ${rs.map(r => r.cup!.trophies).join('/')}, runder vundet ${rs.map(r => r.cup!.roundsWon).join('/')}, giant kills ${rs.map(r => r.cup!.giantKills).join('/')}`);
  if (x.intl) parts.push(`intl-sæsoner ${rs.map(r => r.intl!.seasons).join('/')}, videre fra gruppen ${rs.map(r => r.intl!.adv).join('/')}, KO-sejre ${rs.map(r => r.intl!.koWins).join('/')}, titler ${rs.map(r => r.intl!.titles).join('/')}, bedste rang ${rs.map(r => r.intl!.bestRank).join('/')}, slutrang ${rs.map(r => r.intl!.rank).join('/')}`);
  if (m.startsWith('rings') || m === 'allE1') parts.push(`ringe ${rs.map(r => r.rings).join('/')}`);
  if (x.market) parts.push(`køb ${rs.map(r => r.market!.buys).join('/')}, salg ${rs.map(r => r.market!.sells).join('/')}, køb betalt m. Club Cash ${rs.map(r => r.market!.buysPaid).join('/')}, ⭐ tilbage ${rs.map(r => r.market!.stars).join('/')}`);
  if (rs.some(r => r.finalME)) parts.push(`lønsum/ME slut ${rs.map(r => (r.finalWageBill / r.finalME).toFixed(2)).join('/')}`);
  log(`- **${MECHS[m].name}**: ${parts.join('; ')}`);
}
log();
log('## T3 Casual (4×15 min/dag, 1 aktiv time = 1 dag), 500 t, seeds 0–1');
log('| Design | Div 1 (dag) | Offline pr. dag d25 / d100 / d500 | Brutto pr. aktiv time d100 / d500 | Offline i % af aktiv time d100 | Div 1-andel d200–500 | Min. kasse | Trin i gæld |');
log('|---|---|---|---|---|---|---|---|');
for (const m of ORDER) {
  const rs = pick(m, 'manager', 500, 'casual'); if (!rs.length) continue;
  const c = (h: number, k: string) => med(rs.map(r => r.cp[h]?.[k]));
  log(`| ${MECHS[m].name} | ${med(rs.map(r => r.firsts.div1 ?? NaN)).toFixed(1)} (${rng(rs.map(r => r.firsts.div1 ?? NaN))}) | ${M(c(25, 'offlinePerDay'))} / ${M(c(100, 'offlinePerDay'))} / ${M(c(500, 'offlinePerDay'))} | ${M(c(100, 'gross'))} / ${M(c(500, 'gross'))} | ${P(c(100, 'offlinePerDay') / c(100, 'gross'))} | ${P(med(rs.map(r => r.div1Share['200-500'])))} | ${M(Math.min(...rs.map(r => r.minCash)))} | ${Math.max(...rs.map(r => r.negSteps))} |`);
}
const idle = runs.filter(r => r.strategy === 'idle');
if (idle.length) log(`\nIdle (trykker aldrig), 100 t: ${idle.map(r => `${r.mech}: division ${r.cp[100]?.div}, brutto/t ${M(r.cp[100]?.gross)}, feature-indtægt ${M(r.featIncome)}`).join(' · ')}`);
log();
log('## T4 Betalt mod gratis, 200 t, seeds 0–5 (Empire-pakke 179 kr.; paid1 = 1 pakke, paid10 = 10 pakker, whale = 1 pakke pr. aktiv time)');
log('| Design | Strategi | Liga (t) | Div 10 (t) | Div 1 (t) median (spænd) | Δ Div 1 mod gratis (median pr. seed) | Div 1-andel t50–200 | Styrke t100 | Købt cash / tjent | Køb betalt m. Club Cash |');
log('|---|---|---|---|---|---|---|---|---|---|');
const gates: string[] = [];
for (const m of ORDER) {
  const free = pick(m, 'manager', 200); if (free.length < 3) continue;
  const res: Record<string, any> = {};
  for (const s of ['manager', 'paid1', 'paid10', 'whale', 'whaleGross']) {
    const rs = pick(m, s, 200); if (!rs.length) continue;
    const deltas = rs.map(r => { const f = free.find(x => x.seed === r.seed); return (r.firsts.div1 ?? 200) - (f?.firsts.div1 ?? 200); });
    res[s] = {
      league: med(rs.map(r => r.firsts.league ?? NaN)), div10: med(rs.map(r => r.firsts.div10 ?? NaN)), div1: med(rs.map(r => r.firsts.div1 ?? NaN)), d1s: rs.map(r => r.firsts.div1 ?? 200),
      str: med(rs.map(r => r.cp[100]?.str)), share: med(rs.map(r => r.div1Share['50-200'])), bought: med(rs.map(r => r.packCash / Math.max(1, r.earned))), paidBuys: rs.reduce((n, r) => n + (r.market?.buysPaid ?? 0), 0), delta: med(deltas), neg: Math.max(...rs.map(r => r.negSteps)),
    };
    log(`| ${MECHS[m].name} | ${s} | ${res[s].league.toFixed(1)} | ${res[s].div10.toFixed(1)} | ${res[s].div1.toFixed(1)} (${rng(rs.map(r => r.firsts.div1 ?? NaN))}) | ${s === 'manager' ? '–' : `${res[s].delta >= 0 ? '+' : ''}${res[s].delta.toFixed(1)} t`} | ${P(res[s].share)} | ${res[s].str.toFixed(0)} | ${s === 'manager' ? '0 %' : (res[s].bought * 100).toFixed(2) + ' %'} | ${rs[0].market ? res[s].paidBuys : '–'} |`);
  }
  const f = res.manager, p1 = res.paid1, w = res.whale;
  if (!f || !p1 || !w) continue;
  const g1 = (1 - p1.league / f.league) <= 0.5 && (1 - p1.div10 / f.div10) <= 0.2;
  const payers = ['paid1', 'paid10', 'whale'].filter(s => res[s]);
  const g2 = payers.every(s => res[s].div1 >= 0.9 * f.div1);
  const g3 = p1.bought <= 0.01 && w.bought <= 0.10;
  const g4 = payers.every(s => Math.min(...res[s].d1s) <= Math.max(...f.d1s) && Math.min(...f.d1s) <= Math.max(...res[s].d1s));
  const g5 = f.neg === 0;
  const e6 = w.str <= f.str * 1.05;
  gates.push(`| ${MECHS[m].name} | ${g1 ? '✅' : '❌'} (liga −${((1 - p1.league / f.league) * 100).toFixed(0)} %, Div 10 −${((1 - p1.div10 / f.div10) * 100).toFixed(0)} %) | ${g2 ? '✅' : '❌'} (${payers.map(s => `${s} ${res[s].div1.toFixed(1)}`).join(', ')} mod gratis ${f.div1.toFixed(1)}) | ${g3 ? '✅' : '❌'} (paid1 ${(p1.bought * 100).toFixed(2)} %, whale ${(w.bought * 100).toFixed(1)} %) | ${g4 ? '✅' : '❌'} | ${g5 ? '✅' : '❌'} | ${e6 ? '✅' : '❌'} (whale ${w.str.toFixed(0)} mod ${f.str.toFixed(0)}) |`);
}
log();
log('## T5 Pay-gap-porte G1–G5 (+ E6 whale-styrke ≤ +5 %), 200 t, 6 seeds');
log('| Design | G1 tidligt forspring ≤ 50 %/20 % | G2 Div 1 ikke > 10 % før gratis | G3 købt cash ≤ 1 % (paid1) / ≤ 10 % (whale) | G4 spænd overlapper | G5 ingen gæld for gratis | E6 whale-styrke |');
log('|---|---|---|---|---|---|---|');
for (const g of gates) log(g);
log();
log('## T6 Misbrug: hypotetisk pakkepris efter brutto (whaleGross) og åbent marked, 200 t, seeds 0–5');
log('| Design | Strategi | Div 1 (t) | Div 1-andel t50–200 | Styrke t100 | Sejr % t100+ | Købt cash / tjent | Køb i alt | Køb betalt m. Club Cash |');
log('|---|---|---|---|---|---|---|---|---|');
for (const m of ['base', 'tr', 'trE1', 'trOpen']) for (const s of ['manager', 'whale', 'whaleGross']) {
  const rs = pick(m, s, 200); if (!rs.length) continue;
  log(`| ${MECHS[m].name} | ${s} | ${med(rs.map(r => r.firsts.div1 ?? NaN)).toFixed(1)} | ${P(med(rs.map(r => r.div1Share['50-200'])))} | ${med(rs.map(r => r.cp[100]?.str)).toFixed(0)} | ${P(med(rs.map(r => r.winPct100 ?? NaN)))} | ${P(med(rs.map(r => r.packCash / Math.max(1, r.earned))))} | ${rs.reduce((n, r) => n + (r.market?.buys ?? 0), 0)} | ${rs.reduce((n, r) => n + (r.market?.buysPaid ?? 0), 0)} |`);
}
log();
log(`Kørsler i alt: ${runs.length}. Samlet regnetid: ${(runs.reduce((n, r) => n + r.ms, 0) / 60000).toFixed(0)} min.`);
writeFileSync(join(here, 'out', 'plan-mech-report.txt'), L.join('\n') + '\n');
console.log(L.join('\n'));
