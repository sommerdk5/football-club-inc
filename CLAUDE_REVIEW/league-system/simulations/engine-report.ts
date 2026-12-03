// Builds engine-out/tables.md from engine-out/run-*.json.
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/engine-report.ts --bundle --platform=node --outfile=/var/tmp/rep.cjs && node /var/tmp/rep.cjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { RunResult, Checkpoint } from './engine-lib';
import { STRATEGIES } from './engine-lib';

const DIR = 'CLAUDE_REVIEW/league-system/simulations/engine-out';
const runs: RunResult[] = readdirSync(DIR).filter(f => f.startsWith('run-') && f.endsWith('.json')).map(f => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')));
const get = (s: string, p: string, seed: number, rule: string) => runs.find(r => r.strategy === s && r.profile === p && r.seed === seed && r.rule === rule);
const at = (r: RunResult | undefined, m: number) => r?.checkpoints.find(c => c.minutes === m);
const S = ['youth', 'talent', 'elite', 'senior', 'commercial', 'balanced'] as const;
const DN = ['C', 'Y', 'T', 'A', 'S'];
const label = (m: number) => m < 60 ? `${m} min` : `${m / 60} t`;
const pct = (a: number, b: number) => b ? `${(100 * a / b).toFixed(1)} %` : '–';
function divs(c: Checkpoint) {
  return [0, 1, 2, 3, 4].map(d => {
    const t = c.teams.filter(t => t.registered && Number(t.id.split(':')[0]) === d);
    return t.length ? `${DN[d]}${Math.min(...t.map(x => x.division))}${t.length > 1 ? `×${t.length}` : ''}` : `${DN[d]}–`;
  }).join(' ');
}
const sum = (c: Checkpoint, k: 'titles' | 'promotions' | 'relegations') => c.teams.reduce((n, t) => n + t[k], 0);
const md: string[] = ['# Simuleringstabeller – ligaprototype + eksisterende økonomi-engine', '', `Genereret af engine-report.ts fra ${runs.length} kørsler. Seed 0 medmindre andet er angivet. "C3×2" = bedste Children-hold i Division 3, 2 tilmeldte Children-hold. S = prototypens Senior-liga; "eng" = den eksisterende engines Senior-division.`, ''];

// 1. First 30 minutes
md.push('## 1. De første 30 minutter (aktiv, seed 0)', '', '| Strategi | Første kamp (aktive min) | Klubkampe ≤30 min (heraf venskab) | Sejre | Milepæle nået ≤30 min |', '|---|---:|---:|---:|---|');
for (const s of S) {
  const r = get(s, 'active', 0, 'default'); const c = at(r, 30); if (!r || !c) continue;
  const ms = Object.entries(c.milestones).filter(([, md]) => md <= 6).map(([k, md]) => `${k} (${md * 5})`).join(', ');
  const lines = r.first30.filter(x => !x.text.startsWith('EVENT'));
  const wins = lines.filter(x => { const m = x.text.match(/ (\d+)-(\d+) /); return m && +m[1] > +m[2]; }).length;
  md.push(`| ${STRATEGIES[s].label} | ${(c.milestones['first-match'] ?? NaN) * 5} | ${lines.length} (${lines.filter(x => x.text.includes('(friendly)')).length}) | ${wins} | ${ms} |`);
}
md.push('', 'Kampdagsfeed (balanced, aktiv, seed 0), minut 5–30:', '', '```');
for (const x of get('balanced', 'active', 0, 'default')?.first30 ?? []) md.push(`${String(x.minute).padStart(3)} min  ${x.text}`);
md.push('```', '');

// 2. Divisions over time per strategy and profile
for (const p of ['active', 'sporadic']) {
  md.push(`## 2${p === 'active' ? 'a' : 'b'}. Divisioner over tid – ${p === 'active' ? 'aktiv spiller' : 'sporadisk spiller (4×15 min/dag, offline 2 t-loft)'}`, '', `| Tid | ${S.map(s => STRATEGIES[s].label.split(' (')[0]).join(' | ')} |`, `|---|${S.map(() => '---').join('|')}|`);
  const mins = get('balanced', p, 0, 'default')?.checkpoints.map(c => c.minutes) ?? [];
  for (const m of mins) md.push(`| ${label(m)} | ${S.map(s => { const c = at(get(s, p, 0, 'default'), m); return c ? `${divs(c)} · eng ${c.engineEligible ? c.engineDivision : '–'}` : ''; }).join(' | ')} |`);
  md.push('');
}

// 3. Promotions, relegations, titles, senior
md.push('## 3. Op/nedrykninger, mesterskaber og Senior (seed 0)', '', '| Strategi | Profil | Tid | Sæsoner | Mesterskaber | Oprykninger | Nedrykninger | Blokeret (søskenderegel) | Senior: sæsoner / op / ned / mester | Senior op pr. sæson | Senior div (proto / eng / bedste proto) | Kasse |', '|---|---|---|---:|---:|---:|---:|---:|---|---:|---|---:|');
for (const s of S) for (const p of ['active', 'sporadic']) for (const m of [600, 1500, 3000, 6000, 60000]) {
  const c = at(get(s, p, 0, 'default'), m); if (!c) continue;
  md.push(`| ${s} | ${p} | ${label(m)} | ${c.counters.seasons} | ${c.counters.titles} | ${c.counters.promotions} | ${c.counters.relegations} | ${c.counters.blocked} | ${c.seniorSeasons} / ${c.seniorPromotions} / ${c.seniorRelegations} / ${c.seniorTitles} | ${c.seniorSeasons ? (c.seniorPromotions / c.seniorSeasons).toFixed(2) : '–'} | ${c.seniorDivision ?? '–'} / ${c.engineEligible ? c.engineDivision : '–'} / ${c.seniorBest ?? '–'} | ${c.cash.toLocaleString('da-DK')} |`);
}
md.push('');

// 4. Titles per department (divergence)
md.push('## 4. Mesterskaber og bedste division pr. afdeling efter 100 t og 1.000 t (aktiv, seed 0)', '', '| Strategi | Tid | Children | Youth | Talent | Academy | Senior |', '|---|---|---|---|---|---|---|');
for (const s of S) for (const m of [6000, 60000]) {
  const c = at(get(s, 'active', 0, 'default'), m); if (!c) continue;
  const cell = (d: number) => { const t = c.teams.filter(t => Number(t.id.split(':')[0]) === d); if (!t.length) return '–'; return `${t.reduce((n, x) => n + x.titles, 0)} titler, bedst D${Math.min(...t.map(x => x.best))}, ${t.reduce((n, x) => n + x.played, 0)} kampe`; };
  md.push(`| ${s} | ${label(m)} | ${[0, 1, 2, 3, 4].map(cell).join(' | ')} |`);
}
md.push('');

// 5. Forfeits
md.push('## 5. Walkovers (forfeit) pr. strategi og afdeling', '', 'Andel = walkovers / klubbens ligakampe i afdelingen.', '', '| Strategi | Profil | Tid | Children | Youth | Talent | Academy | Senior | I alt |', '|---|---|---|---|---|---|---|---|---|');
for (const s of S) for (const p of ['active', 'sporadic']) for (const m of [600, 6000, 60000]) {
  const c = at(get(s, p, 0, 'default'), m); if (!c) continue;
  const tot = c.forfeitsByDept.reduce((a, b) => a + b, 0), all = c.matchesByDept.reduce((a, b) => a + b, 0);
  md.push(`| ${s} | ${p} | ${label(m)} | ${[0, 1, 2, 3, 4].map(d => `${c.forfeitsByDept[d]} (${pct(c.forfeitsByDept[d], c.matchesByDept[d])})`).join(' | ')} | ${tot} (${pct(tot, all)}) |`);
}
md.push('');

// 6. Rule variants at 100 h
md.push('## 6. Regelvarianter efter 100 aktive timer (seed 0)', '', 'default = 8 hold/gruppe, 1 op/1 ned, maks. 1 klubhold pr. division (undtagen nederste), Senior forfeit. pause = Senior-kamp udsættes under 11 (nuværende regel). updown2 = 2 op/2 ned. allow = op til 4 klubhold pr. gruppe, ingen divisionsgrænse. cap2 = maks. 2. groups6 = 6 hold/gruppe (10 kampdage/sæson). lock = ingen oprykning af spiller midt i sæsonen, hvis et tilmeldt hold så kommer under format. tuned = anbefalet: juniorTop 3,6/4,8/6,0/7,2 og maks. 3 ligahold (A–C) pr. afdeling.', '',
  '| Strategi | Regel | Sæsoner | Titler | Op | Ned | Blokeret | Derbys | Walkovers (andel) | Senior udsat | Senior op/sæson | Divisioner |', '|---|---|---:|---:|---:|---:|---:|---:|---|---:|---:|---|');
for (const s of S) for (const rule of ['default', 'pause', 'updown2', 'allow', 'cap2', 'groups6', 'lock', 'tuned']) {
  const c = at(get(s, 'active', 0, rule), 6000); if (!c) continue;
  const tot = c.forfeitsByDept.reduce((a, b) => a + b, 0), all = c.matchesByDept.reduce((a, b) => a + b, 0);
  md.push(`| ${s} | ${rule} | ${c.counters.seasons} | ${c.counters.titles} | ${c.counters.promotions} | ${c.counters.relegations} | ${c.counters.blocked} | ${c.counters.derbies} | ${tot} (${pct(tot, all)}) | ${c.postponed} | ${c.seniorSeasons ? (c.seniorPromotions / c.seniorSeasons).toFixed(2) : '–'} | ${divs(c)} |`);
}
md.push('');

// 6b. Tuned vs default (both profiles), titles per registered team-season
md.push('## 6b. Anbefalet tuning (tuned) mod default efter 100 t og 1.000 t', '', 'Titler pr. holdsæson = mesterskaber / (klubhold-sæsoner i ligaen). Blokeret = oprykningsplads uden oprykning pga. søskenderegel.', '', '| Strategi | Profil | Regel | Tid | Holdsæsoner | Titler | Titler pr. holdsæson | Op | Ned | Blokeret | Walkovers | Divisioner |', '|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|');
for (const s of S) for (const p of ['active', 'sporadic']) for (const rule of ['default', 'tuned']) for (const m of [6000, 60000]) {
  const c = at(get(s, p, 0, rule), m); if (!c) continue;
  const ts = c.teams.reduce((n, t) => n + t.played, 0) / 14;
  md.push(`| ${s} | ${p} | ${rule} | ${label(m)} | ${ts.toFixed(0)} | ${c.counters.titles} | ${(c.counters.titles / Math.max(1, ts)).toFixed(2)} | ${c.counters.promotions} | ${c.counters.relegations} | ${c.counters.blocked} | ${c.forfeitsByDept.reduce((a, b) => a + b, 0)} | ${divs(c)} |`);
}
md.push('');

// 6d. Senior opponent lift (opponentMatch) – how often is the senior team promoted?
md.push('## 6d. Senior-modstanderløft (opponentMatch) – oprykningsfrekvens for Senior (aktiv, seed 0, tuned juniorværdier)', '', '| Strategi | opponentMatch | Tid | Senior sæsoner / op / ned / mester | op pr. sæson | Senior div (proto / eng) |', '|---|---:|---|---|---:|---|');
for (const s of ['senior', 'balanced', 'youth', 'commercial'] as const) for (const [rule, om] of [['tuned', 0.6], ['match08', 0.8], ['match09', 0.9]] as const) for (const m of [600, 1500, 3000, 6000]) {
  const c = at(get(s, 'active', 0, rule), m); if (!c) continue;
  md.push(`| ${s} | ${om} | ${label(m)} | ${c.seniorSeasons} / ${c.seniorPromotions} / ${c.seniorRelegations} / ${c.seniorTitles} | ${c.seniorSeasons ? (c.seniorPromotions / c.seniorSeasons).toFixed(2) : '–'} | ${c.seniorDivision ?? '–'} / ${c.engineEligible ? c.engineDivision : '–'} |`);
}
md.push('');

// 6c. Senior short-handed: forfeit vs pause (stress strategy with exactly 11 seniors)
md.push('## 6c. Senior under 11: forfeit mod pause (stresstest "lean": præcis 11 seniorer, sælger overskud)', '', '| Regel | Tid | Senior-kampe spillet | Senior walkovers | Senior udsatte kampe | Senior sæsoner / op / ned | Senior-division (proto / eng) | Walkovers i alt pr. afdeling |', '|---|---|---:|---:|---:|---|---|---|');
for (const rule of ['default', 'pause', 'tuned', 'tunedpause']) for (const m of [600, 1500, 6000]) {
  const c = at(get('lean', 'active', 0, rule), m); if (!c) continue;
  const sen = c.teams.find(t => t.id === '4:0');
  md.push(`| ${rule === 'default' ? 'forfeit' : rule === 'tuned' ? 'forfeit (tuned)' : rule === 'tunedpause' ? 'pause (tuned)' : rule} | ${label(m)} | ${sen?.played ?? 0} | ${c.forfeitsByDept[4]} | ${c.postponed} | ${c.seniorSeasons} / ${c.seniorPromotions} / ${c.seniorRelegations} | ${c.seniorDivision ?? '–'} / ${c.engineEligible ? c.engineDivision : '–'} | ${c.forfeitsByDept.join(' / ')} |`);
}
md.push('');

// 7. Seeds
md.push('## 7. Robusthed: seed 0/1/2 efter 25 t og 100 t (aktiv)', '', '| Strategi | Tid | seed 0 | seed 1 | seed 2 |', '|---|---|---|---|---|');
for (const s of S) for (const m of [1500, 6000]) md.push(`| ${s} | ${label(m)} | ${[0, 1, 2].map(seed => { const c = at(get(s, 'active', seed, 'default'), m); return c ? `${divs(c)} · ${c.counters.titles} titler` : ''; }).join(' | ')} |`);
md.push('');

// 8. Perf from the long runs
md.push('## 8. Målt kampdagspris i de lange kørsler (playMatchday, uden engine)', '', '| Strategi | Profil | Tid | gns. ms/kampdag i vinduet | maks ms | snapshot ms | klubkampe på én kampdag (maks) | grupper | league-state JSON |', '|---|---|---|---:|---:|---:|---:|---:|---:|');
for (const s of S) for (const p of ['active']) for (const m of [600, 6000, 60000]) {
  const c = at(get(s, p, 0, 'default'), m); if (!c) continue;
  md.push(`| ${s} | ${p} | ${label(m)} | ${c.perf.matchdayMsAvg.toFixed(3)} | ${c.perf.matchdayMsMax.toFixed(2)} | ${c.perf.snapshotMsAvg.toFixed(3)} | ${c.perf.linesMax} | ${c.perf.groups} | ${(c.perf.stateBytes / 1024).toFixed(1)} KB |`);
}
md.push('', `Wall-clock pr. kørsel: ${runs.map(r => r.wallSeconds).sort((a, b) => b - a)[0]?.toFixed(0)} s maks.`);
writeFileSync(`${DIR}/tables.md`, md.join('\n') + '\n');
console.log(`tables.md written (${runs.length} runs)`);
