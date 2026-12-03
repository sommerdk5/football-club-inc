// R3b: builds research-scale-swap-out/tables.md from run-*.json (research-scale-swap-run.ts).
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-scale-swap-report.ts --bundle --platform=node --outfile=/var/tmp/fci-r3/swap-rep.cjs && node /var/tmp/fci-r3/swap-rep.cjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import type { ScaleResult, ScaleCheckpoint } from './research-scale-swap-lib';
import { RULES } from './research-scale-swap-lib';

const DIR = 'CLAUDE_REVIEW/league-system/simulations/research-scale-swap-out';
const runs: ScaleResult[] = readdirSync(DIR).filter(f => f.startsWith('run-') && f.endsWith('.json')).map(f => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')));
const ORDER = ['none', 'strength', 'entry', 'playoff', 'playoffcd', 'playoffbot'];
const STRATS = ['youth', 'talent', 'elite', 'senior', 'commercial', 'balanced'];
const find = (s: string, seed: number, rule: string, maxMin: number) => runs.find(r => r.strategy === s && r.profile === 'active' && r.seed === seed && r.rule === rule && r.checkpoints[r.checkpoints.length - 1].minutes === maxMin);
const cp = (r: ScaleResult | undefined, min: number) => r?.checkpoints.find(c => c.minutes === min);
type T = ScaleCheckpoint['teams'][number] & { entries: number; exits: number };
function stats(c: ScaleCheckpoint) {
  const k = c.counters as ScaleCheckpoint['counters'] & { swaps: number; flicker: number; playoffs: number; playoffDevWins: number; swapOpportunities: number };
  const teams = c.teams as T[];
  const moves = Math.max(0, ...teams.map(t => (t.entries ?? 0) + (t.exits ?? 0)));
  return {
    swaps: k.swaps, flicker: k.flicker, playoffs: k.playoffs, pw: k.playoffs ? k.playoffDevWins / k.playoffs : NaN, opp: k.swapOpportunities,
    moves, tpsMain: (k.titlesA + k.titlesBC) / Math.max(1, k.mainTeamSeasons), tpsDev: k.devTeamSeasons ? k.titlesDev / k.devTeamSeasons : NaN,
    titlesAll: k.titlesA + k.titlesBC + k.titlesDev, blocked: k.blocked, woMain: k.forfeitsMain, woDev: k.forfeitsDev, col: c.collapsedRows.max,
  };
}
const f2 = (n: number) => (isNaN(n) ? '–' : n.toFixed(2));
const md = ['# R3b – kan et stærkt D-hold overtage C-holdets plads? (simuleringstabeller)', '',
  'Basis = R3-anbefalingen som godkendt (A1–A4, A6): A–C i stigen i parallelle grupper, højst ét eget hold pr. afdeling i Division 1 (`par3devt1`), D+ i Development League (matchet 1,0), "format først", træningskampe 0,8. Tuned stige, 6 hold/gruppe, 2 op fra bunden. Rigtig økonomimotor + uændrede bots (engine-lib.ts).', '',
  '## Regler', '', '| Kode | Beskrivelse |', '|---|---|', ...ORDER.map(r => `| ${r} | ${RULES[r].label} |`), ''];
function block(title: string, seed: number, maxMin: number, at: number, strats: string[]) {
  md.push(`## ${title}`, '', 'Byt = antal byttehandler (D+ ind i stigen, et stigehold ud). Flimmer = et byt, der vender et byt mellem de samme to hold inden for 5 sæsoner. Maks. skift = flest ind+ud for ét hold. Playoff = kampe (andel vundet af Development-holdet). Titler/hs = titler pr. holdsæson.', '',
    '| Regel | Strategi | Byt | Flimmer | Maks. skift/hold | Playoffs (D vandt) | Chancer | Titler/hs stige | Titler/hs dev | Titler i alt | Blokeret | W/O stige/dev | Sammenfoldet maks | Divisioner |',
    '|---|---|---:|---:|---:|---|---:|---:|---:|---:|---:|---|---:|---|');
  for (const rule of ORDER) for (const s of strats) {
    const c = cp(find(s, seed, rule, maxMin), at); if (!c) continue;
    const x = stats(c);
    md.push(`| ${rule} | ${s} | ${x.swaps} | ${x.flicker} | ${x.moves} | ${x.playoffs ? `${x.playoffs} (${(x.pw * 100).toFixed(0)} %)` : '–'} | ${x.opp} | ${f2(x.tpsMain)} | ${f2(x.tpsDev)} | ${x.titlesAll} | ${x.blocked} | ${x.woMain}/${x.woDev} | ${x.col} | ${c.divisions} |`);
  }
  md.push('');
}
// Summary (ranges over 6 strategies, seed 0, 100 h)
md.push('## 1. Sammenfatning, 100 t, aktiv, seed 0 (interval over 6 strategier)', '', '| Regel | Byt /100 t | Flimmer | Maks. skift/hold | D vinder playoff | Titler/hs stige | Titler/hs dev | Blokeret | W/O stige | W/O dev | Sammenfoldet maks |', '|---|---|---|---|---|---|---|---|---|---|---|');
for (const rule of ORDER) {
  const xs = STRATS.map(s => cp(find(s, 0, rule, 6000), 6000)).filter(Boolean).map(c => stats(c!));
  if (!xs.length) continue;
  const rng = (f: (x: ReturnType<typeof stats>) => number, d = 0) => { const v = xs.map(f).filter(n => !isNaN(n)); if (!v.length) return '–'; const a = Math.min(...v), b = Math.max(...v); return a === b ? a.toFixed(d) : `${a.toFixed(d)}–${b.toFixed(d)}`; };
  const pl = xs.reduce((p, x) => p + x.playoffs, 0), pw = xs.reduce((p, x) => p + (isNaN(x.pw) ? 0 : x.pw * x.playoffs), 0);
  md.push(`| ${rule} | ${rng(x => x.swaps)} | ${rng(x => x.flicker)} | ${rng(x => x.moves)} | ${pl ? `${(100 * pw / pl).toFixed(0)} % af ${pl}` : '–'} | ${rng(x => x.tpsMain, 2)} | ${rng(x => x.tpsDev, 2)} | ${rng(x => x.blocked)} | ${rng(x => x.woMain)} | ${rng(x => x.woDev)} | ${rng(x => x.col)} |`);
}
md.push('');
block('2. Detaljer, 100 t, aktiv, seed 0', 0, 6000, 6000, STRATS);
block('3. Robusthed, 100 t, aktiv, seed 1', 1, 6000, 6000, ['youth', 'senior', 'balanced']);
block('4. 1.000 aktive timer, seed 0', 0, 60000, 60000, ['balanced', 'senior']);
block('5. Første 10 t (samme kørsler, seed 0)', 0, 6000, 600, STRATS);
// R3b-2: cap priority / blocked promotions
const CAP = ['none', 'merit', 'meritHalf', 'capPlayoff', 'c1letter', 'c1merit', 'c1meritHalf', 'combo'];
type K = Record<string, number>;
const kk = (c: ScaleCheckpoint) => c.counters as unknown as K;
const capRow = (c: ScaleCheckpoint) => { const k = kk(c), x = stats(c); return { ...x, bc: k.blockedChampions ?? NaN, conf: k.capConflicts ?? NaN, cs: k.capSwaps ?? NaN, cf: k.capFlicker ?? NaN, cp: k.capPlayoffs ?? NaN, cu: k.capPlayoffUpsets ?? NaN, lc: k.letterChanges ?? NaN, ls: k.letterChangesStable ?? NaN, rel: k.relegations, prom: k.promotions }; };
const nn = (v: number) => (isNaN(v) ? '–' : String(v));
md.push('## 6. Blokerede oprykninger og "præstation frem for bogstav", 100 t, aktiv, seed 0 (interval over 6 strategier)', '',
  'Blokeret = hold, der sluttede på en oprykningsplads, men blev i divisionen pga. loftet (heraf mestre = vandt gruppen). Konflikter = antal gange, et loft blev overskredet. Søster ned = et søsterhold, der IKKE rykkede ned sportsligt, men måtte vige for et oprykket hold. Flimmer = samme to hold bytter tilbage inden for 5 sæsoner. Klubplayoff = intern kamp om pladsen (oprykket hold vandt). Bogstavskift = antal gange et hold skifter bogstav, når ALLE bogstaver tildeles efter stilling hver sæson. Bogstavskift (stige) = kun stigeholdene ordnes efter stilling; Development-hold beholder oprettelsesrækkefølgen bagefter.', '',
  '| Regel | Blokeret | heraf mestre | Konflikter | Søster ned | Flimmer | Klubplayoff (oprykket vandt) | Bogstavskift | Bogstavskift (stige) | D-byt | Titler/hs stige | Titler/hs dev |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const rule of CAP) {
  const xs = STRATS.map(s => cp(find(s, 0, rule, 6000), 6000)).filter(Boolean).map(c => capRow(c!));
  if (!xs.length) continue;
  const rng = (f: (x: ReturnType<typeof capRow>) => number, d = 0) => { const v = xs.map(f).filter(n => !isNaN(n)); if (!v.length) return '–'; const a = Math.min(...v), b = Math.max(...v); return a === b ? a.toFixed(d) : `${a.toFixed(d)}–${b.toFixed(d)}`; };
  const cpl = xs.reduce((p, x) => p + (isNaN(x.cp) ? 0 : x.cp), 0), cup = xs.reduce((p, x) => p + (isNaN(x.cu) ? 0 : x.cu), 0);
  md.push(`| ${rule} | ${rng(x => x.blocked)} | ${rng(x => x.bc)} | ${rng(x => x.conf)} | ${rng(x => x.cs)} | ${rng(x => x.cf)} | ${cpl ? `${cpl} (${(100 * cup / cpl).toFixed(0)} %)` : '–'} | ${rng(x => x.lc)} | ${rng(x => x.ls)} | ${rng(x => x.swaps)} | ${rng(x => x.tpsMain, 2)} | ${rng(x => x.tpsDev, 2)} |`);
}
md.push('');
function capBlock(title: string, seed: number, maxMin: number, at: number, strats: string[], rules: string[]) {
  md.push(`## ${title}`, '', '| Regel | Strategi | Blokeret | heraf mestre | Konflikter | Søster ned | Flimmer | Klubplayoff (oprykket vandt) | Bogstavskift | Bogstavskift (stige) | D-byt | D-flimmer | Op/ned | Titler/hs stige | Titler/hs dev | Divisioner |', '|---|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---|---:|---:|---|');
  for (const rule of rules) for (const s of strats) {
    const c = cp(find(s, seed, rule, maxMin), at); if (!c) continue;
    const x = capRow(c);
    md.push(`| ${rule} | ${s} | ${x.blocked} | ${nn(x.bc)} | ${nn(x.conf)} | ${nn(x.cs)} | ${nn(x.cf)} | ${isNaN(x.cp) || !x.cp ? '–' : `${x.cp} (${x.cu})`} | ${nn(x.lc)} | ${nn(x.ls)} | ${x.swaps} | ${x.flicker} | ${x.prom}/${x.rel} | ${f2(x.tpsMain)} | ${f2(x.tpsDev)} | ${c.divisions} |`);
  }
  md.push('');
}
capBlock('7. Detaljer, blokeringsregler, 100 t, seed 0', 0, 6000, 6000, STRATS, CAP);
capBlock('8. Robusthed, blokeringsregler, 100 t, seed 1', 1, 6000, 6000, ['youth', 'senior', 'balanced'], ['none', 'meritHalf', 'merit', 'combo']);
capBlock('9. Blokeringsregler, 1.000 t, seed 0', 0, 60000, 60000, ['balanced', 'senior'], ['none', 'meritHalf', 'merit', 'combo', 'playoffcd']);
writeFileSync(`${DIR}/tables.md`, md.join('\n') + '\n');
console.log(md.join('\n'));
