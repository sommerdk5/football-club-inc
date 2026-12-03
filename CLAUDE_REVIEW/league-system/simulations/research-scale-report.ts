// R3: builds research-scale-out/tables.md from the run-*.json files (research-scale-run.ts).
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-scale-report.ts --bundle --platform=node --outfile=/var/tmp/fci-r3/rep.cjs && node /var/tmp/fci-r3/rep.cjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import type { ScaleResult, ScaleCheckpoint, TeamTrack } from './research-scale-lib';
import { RULES } from './research-scale-lib';

const DIR = 'CLAUDE_REVIEW/league-system/simulations/research-scale-out';
const runs: ScaleResult[] = readdirSync(DIR).filter(f => f.startsWith('run-') && f.endsWith('.json')).map(f => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')));
const RULE_ORDER = ['cap3', 'nocap', 'par', 'div2', 'devbottom', 'dev', 'devff', 'dev2ff', 'par3dev', 'par3devt1', 'cap3ff'];
const STRATS = ['youth', 'talent', 'elite', 'senior', 'commercial', 'balanced'];
const cp = (r: ScaleResult, min: number) => r.checkpoints.find(c => c.minutes === min);
const find = (s: string, p: string, seed: number, rule: string, maxMin: number) => runs.find(r => r.strategy === s && r.profile === p && r.seed === seed && r.rule === rule && r.checkpoints[r.checkpoints.length - 1].minutes === maxMin);
const f2 = (n: number) => n.toFixed(2);
const slots = (c: ScaleCheckpoint) => `C${c.slots[0]} Y${c.slots[1]} T${c.slots[2]} A${c.slots[3]}`;
function m(c: ScaleCheckpoint) {
  const k = c.counters;
  const tpsMain = (k.titlesA + k.titlesBC) / Math.max(1, k.mainTeamSeasons);
  const tpsDev = k.devTeamSeasons ? k.titlesDev / k.devTeamSeasons : NaN;
  const wo = k.forfeitsMain + k.forfeitsDev;
  return { tpsMain, tpsDev, wo, woShare: wo / Math.max(1, k.matches) };
}
const md: string[] = ['# R3 – simuleringstabeller (rigtig økonomimotor + forskningskopi af ligaprototypen)', '',
  'Alle regler bygger på TL-anbefalingen: tuned stige (3,6/4,8/6,0/7,2), 6 hold pr. gruppe (10 kampdage = 50 min), 2 op fra bunddivisionen, ellers 1/1. Senior: forfeit, opponentMatch 0,6 (prototypens default). Strategibots = `engine-lib.ts` uændret.', '',
  '## Regler', '', '| Kode | Beskrivelse |', '|---|---|', ...RULE_ORDER.filter(r => RULES[r]).map(r => `| ${r} | ${RULES[r].label} |`), ''];

function bigTable(title: string, profile: string, seed: number, maxMin: number, at: number, rules: string[]) {
  md.push(`## ${title}`, '', 'Titler/hs = titler pr. holdsæson (stige inkl. Senior / Development). "A/BC/dev" = titler for A-hold+Senior / B–C(+) i stigen / Development-grupper. W/O = tabte walkovers (andel af klubbens ligakampe). Rækker = linjer i kampdagslisten: rå / sammenfoldet (gns · p95 · maks) og maks. sammenfoldet på en sæsonfinale-kampdag. Hold-pladser = `g.teams` (motorens auto-hold).', '',
    '| Regel | Strategi | Hold-pladser | Spillede (stige/dev) | Titler/hs stige | Titler/hs dev | A / BC / dev | Blokeret | W/O stige/dev (andel) | Rækker rå gns/maks | Sammenfoldet gns·p95·maks | Finale maks | µs/kampdag (i kørsel) | State KB | Divisioner |',
    '|---|---|---|---|---:|---:|---|---:|---|---|---|---:|---:|---:|---|');
  for (const rule of rules) for (const s of STRATS) {
    const r = find(s, profile, seed, rule, maxMin); if (!r) continue;
    const c = cp(r, at); if (!c) continue;
    const x = m(c), k = c.counters;
    md.push(`| ${rule} | ${s} | ${slots(c)} | ${c.registeredMain}/${c.registeredDev} | ${f2(x.tpsMain)} | ${isNaN(x.tpsDev) ? '–' : f2(x.tpsDev)} | ${k.titlesA} / ${k.titlesBC} / ${k.titlesDev} | ${k.blocked} | ${k.forfeitsMain}/${k.forfeitsDev} (${(x.woShare * 100).toFixed(1)} %) | ${c.rawRows.avg} / ${c.rawRows.max} | ${c.collapsedRows.avg} · ${c.collapsedRows.p95} · ${c.collapsedRows.max} | ${c.seasonEndCollapsedMax} | ${c.matchdayUsAvg.toFixed(0)} | ${(c.stateBytes / 1024).toFixed(1)} | ${c.divisions} |`);
  }
  md.push('');
}
function summary(title: string, profile: string, seeds: number[], maxMin: number, at: number) {
  md.push(`## ${title}`, '', 'Interval over de 6 strategier (min–maks). Blokeret og titler er pr. 100 t, da kørslerne er 100 t.', '',
    '| Regel | Titler/hs stige | Titler/hs dev | B+-titler i stigen | Dev-titler | Blokeret | W/O i alt | W/O-andel | Rækker rå maks | Sammenfoldet maks | Finale maks (sammenfoldet) |',
    '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const rule of RULE_ORDER) {
    const cs: ScaleCheckpoint[] = [];
    for (const seed of seeds) for (const s of STRATS) { const r = find(s, profile, seed, rule, maxMin); const c = r && cp(r, at); if (c) cs.push(c); }
    if (!cs.length) continue;
    const rng = (f: (c: ScaleCheckpoint) => number, d = 0) => { const v = cs.map(f).filter(x => !isNaN(x)); if (!v.length) return '–'; const a = Math.min(...v), b = Math.max(...v); return a === b ? a.toFixed(d) : `${a.toFixed(d)}–${b.toFixed(d)}`; };
    md.push(`| ${rule} | ${rng(c => m(c).tpsMain, 2)} | ${rng(c => m(c).tpsDev, 2)} | ${rng(c => c.counters.titlesBC)} | ${rng(c => c.counters.titlesDev)} | ${rng(c => c.counters.blocked)} | ${rng(c => m(c).wo)} | ${rng(c => m(c).woShare * 100, 1)} % | ${rng(c => c.rawRows.max)} | ${rng(c => c.collapsedRows.max)} | ${rng(c => c.seasonEndCollapsedMax)} |`);
  }
  md.push('');
}
summary('1. Sammenfatning, 100 t, aktiv, seed 0', 'active', [0], 6000, 6000);
summary('2. Robusthed, 100 t, aktiv, seed 1', 'active', [1], 6000, 6000);
summary('3. Sporadisk (4×15 min/dag), 100 aktive t, seed 0 (balanced, talent, senior)', 'sporadic', [0], 6000, 6000);
bigTable('4. Detaljer, 100 t, aktiv, seed 0', 'active', 0, 6000, 6000, RULE_ORDER);
bigTable('5. 25 t, aktiv, seed 0 (samme kørsler)', 'active', 0, 6000, 1500, ['cap3', 'nocap', 'par', 'dev', 'devff', 'par3dev']);
// 1000 h
md.push('## 6. 1.000 aktive timer (balanced og senior, aktiv, seed 0)', '', '| Regel | Strategi | Hold-pladser | Spillede (stige/dev) | Titler/hs stige | Titler/hs dev | A / BC / dev | Blokeret | W/O stige/dev | Rækker rå maks | Sammenfoldet gns·p95·maks | State KB | Divisioner |', '|---|---|---|---|---:|---:|---|---:|---|---:|---|---:|---|');
for (const rule of RULE_ORDER) for (const s of ['balanced', 'senior']) {
  const r = find(s, 'active', 0, rule, 60000); const c = r && cp(r, 60000); if (!c) continue;
  const x = m(c), k = c.counters;
  md.push(`| ${rule} | ${s} | ${slots(c)} | ${c.registeredMain}/${c.registeredDev} | ${f2(x.tpsMain)} | ${isNaN(x.tpsDev) ? '–' : f2(x.tpsDev)} | ${k.titlesA} / ${k.titlesBC} / ${k.titlesDev} | ${k.blocked} | ${k.forfeitsMain}/${k.forfeitsDev} | ${c.rawRows.max} | ${c.collapsedRows.avg} · ${c.collapsedRows.p95} · ${c.collapsedRows.max} | ${(c.stateBytes / 1024).toFixed(1)} | ${c.divisions} |`);
}
md.push('');
// Parallel groups: how many own teams share Division 1, and does a reserve ever sit above its A-team?
md.push('## 6b. Parallelle grupper: egne hold i samme division (100 t, aktiv, seed 0, øjebliksbillede ved 100 t)', '', '| Regel | Strategi | Maks. egne hold i én division (afd.) | Egne hold i Division 1 (afd.: antal) | B/C over A |', '|---|---|---|---|---|');
for (const rule of ['nocap', 'par', 'div2', 'devff', 'par3dev', 'par3devt1']) for (const s of STRATS) {
  const r = find(s, 'active', 0, rule, 6000); const c = r && cp(r, 6000); if (!c) continue;
  const main = c.teams.filter(t => t.registered && t.tier === 'main');
  let maxSame = 0, maxLabel = '–'; const d1: string[] = []; let above = 0;
  for (let d = 0; d < 4; d++) {
    const ts = main.filter(t => t.id.startsWith(`${d}:`));
    const byDiv = new Map<number, number>(); for (const t of ts) byDiv.set(t.division, (byDiv.get(t.division) ?? 0) + 1);
    for (const [div, n] of byDiv) if (n > maxSame) { maxSame = n; maxLabel = `${n} (${'CYTA'[d]} Div ${div})`; }
    const n1 = byDiv.get(1) ?? 0; if (n1) d1.push(`${'CYTA'[d]}: ${n1}`);
    const a = ts.find(t => t.id === `${d}:0`); if (a) above += ts.filter(t => t.id !== a.id && t.division < a.division).length;
  }
  md.push(`| ${rule} | ${s} | ${maxLabel} | ${d1.join(', ') || '–'} | ${above} |`);
}
md.push('');
// G7
md.push('## 7. G7: fra nyt hold til første synlige kamp (100 t-kørsler, aktiv, seed 0, alle 6 strategier)', '',
  'Kun holdpladser oprettet efter minut 5 (Children A spiller fra kampdag 1). "Fuldt format" = første kampdag, hvor holdet kunne stille 5/8/11. Minutter er aktive minutter. Median (maks).', '',
  '| Regel | Nye hold | Nåede fuldt format | Synlig kamp (venskab el. liga) | Aldrig synlig | Oprettet → fuldt format | Fuldt format → første synlige kamp | Fuldt format → første ligakamp | Venskabskampe før liga |',
  '|---|---:|---:|---:|---:|---|---|---|---|');
const med = (v: number[]) => { if (!v.length) return '–'; const s = [...v].sort((a, b) => a - b); return `${s[Math.floor(s.length / 2)].toFixed(0)} (${s[s.length - 1].toFixed(0)})`; };
for (const rule of RULE_ORDER) {
  const tr: TeamTrack[] = [];
  for (const s of STRATS) { const r = find(s, 'active', 0, rule, 6000); if (r) tr.push(...r.tracks.filter(t => t.createdMin > 5)); }
  if (!tr.length) continue;
  const fm = tr.filter(t => t.formatMin !== undefined), vis = tr.filter(t => t.visibleMin !== undefined);
  md.push(`| ${rule} | ${tr.length} | ${fm.length} | ${vis.length} | ${fm.filter(t => t.visibleMin === undefined).length} af de fuldtallige | ${med(fm.map(t => t.formatMin! - t.createdMin))} | ${med(fm.filter(t => t.visibleMin !== undefined).map(t => t.visibleMin! - t.formatMin!))} | ${med(fm.filter(t => t.leagueMin !== undefined).map(t => t.leagueMin! - t.formatMin!))} | ${med(tr.filter(t => t.leagueMin !== undefined).map(t => t.friendliesBeforeLeague))} |`);
}
md.push('');
// team counts (soft limits)
md.push('## 8. (e) Bløde økonomiske grænser: hvor mange holdpladser opretter motoren selv? (cap3-kørsler, aktiv, seed 0)', '', '| Strategi | 1 t | 10 t | 25 t | 100 t | Spillere C/Y/T/A/S ved 100 t |', '|---|---|---|---|---|---|');
for (const s of STRATS) {
  const r = find(s, 'active', 0, 'cap3', 6000); if (!r) continue;
  md.push(`| ${s} | ${[60, 600, 1500, 6000].map(mn => { const c = cp(r, mn); return c ? slots(c) : '–'; }).join(' | ')} | ${cp(r, 6000)!.players.join('/')} |`);
}
for (const s of ['balanced', 'senior']) {
  const r = find(s, 'active', 0, 'cap3', 60000); const c = r && cp(r, 60000);
  if (c) md.push(`| ${s} (1.000 t) | – | – | – | ${slots(c)} | ${c.players.join('/')} |`);
}
md.push('');
writeFileSync(`${DIR}/tables.md`, md.join('\n') + '\n');
console.log(md.join('\n'));
