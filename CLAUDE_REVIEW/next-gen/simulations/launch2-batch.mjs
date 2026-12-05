// Launch package simulator v2 – experiment matrices (run from the repo root /home/user/fci-nextgen):
//   node CLAUDE_REVIEW/next-gen/simulations/launch2-batch.mjs <matrix> [PAR=4]
// Appends one JSON line per run to out/launch2-<matrix>.jsonl and skips runs already present (resumable).
// NCFG='{"soft":{...},"sale":{...}}' = override for the recommended new baseline N* (default: cfg N as written).
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const TSX = process.env.TSX ?? '/home/user/fci-rc120/scripts/node_modules/.bin/tsx';
const which = process.argv[2];
const P = Number(process.env.PAR ?? 4);
const OUT = 'CLAUDE_REVIEW/next-gen/simulations/out';
const NS = process.env.NCFG ? JSON.parse(process.env.NCFG) : {};
const jobs = [];
const add = (o) => jobs.push(o);
const seeds = (n, from = 1) => Array.from({ length: n }, (_, i) => i + from);
const base = { strategy: 'BAL', pay: 'free', profile: 'regular' };
if (which === 'soft') {
  for (const s of seeds(5)) add({ tag: 'PB', cfg: 'PB', ...base, seed: s, hours: 500 });
  for (const s of seeds(5)) add({ tag: 'N hard', cfg: 'N', override: { soft: null }, ...base, seed: s, hours: 500 });
  for (const x of [2, 3, 5, 8]) for (const s of seeds(5)) add({ tag: `N x${x}`, cfg: 'N', override: { soft: { multX: x } }, ...base, seed: s, hours: 500 });
  for (const s of seeds(5)) add({ tag: 'N t3', cfg: 'N', override: { soft: { multT: 3, multX: 1 } }, ...base, seed: s, hours: 500 });
}
if (which === 'soft2') {
  for (const v of JSON.parse(process.env.SOFT2)) for (const s of seeds(5)) add({ tag: v.tag, cfg: 'N', override: v.o, ...base, ...(v.b ?? {}), seed: s, hours: 500 });
}
if (which === 'gates') {
  for (const s of seeds(20)) add({ tag: 'N free', cfg: 'N', override: NS, ...base, seed: s, hours: 1000, series: s <= 3 });
  for (const pay of ['paid1', 'dolphin', 'whale']) for (const s of seeds(20)) add({ tag: `N ${pay}`, cfg: 'N', override: NS, ...base, pay, seed: s, hours: 300 });
}
if (which === 'ref') {
  // references with the v2 metrics (season log, no-option share): previous package B and RC 1.2.0 + V2
  for (const s of seeds(8)) add({ tag: 'PB free', cfg: 'PB', ...base, seed: s, hours: 1000 });
  for (const s of seeds(8)) add({ tag: 'RCV2 free', cfg: 'RCV2', ...base, strategy: 'BASE', seed: s, hours: 1000 });
}
if (which === 'strat') {
  for (const st of ['AUTO', 'TF', 'SK', 'HK', 'HK2', 'NAIVE']) for (const s of seeds(8)) add({ tag: `strat ${st}`, cfg: 'N', override: NS, ...base, strategy: st, seed: s, hours: 500 });
  for (const st of ['HK', 'HK2', 'TF']) for (const s of seeds(5)) add({ tag: `strat ${st} noprem`, cfg: 'N', override: { ...NS, sale: null }, ...base, strategy: st, seed: s, hours: 500 });
}
if (which === 'profiles') {
  for (const profile of ['casual', 'short', 'active', 'weekend', 'lapsed', 'nonstop']) for (const s of seeds(8)) add({ tag: `prof ${profile}`, cfg: 'N', override: NS, ...base, profile, seed: s, hours: 300 });
  for (const profile of ['casual', 'short', 'regular']) for (const ads of ['never', 'removeAds']) for (const s of seeds(8)) add({ tag: `ads ${ads} ${profile}`, cfg: 'N', override: { ...NS, ads }, ...base, profile, seed: s, hours: 250 });
  for (const profile of ['casual', 'short']) for (const pay of ['paid1', 'whale']) for (const s of seeds(5)) add({ tag: `prof ${profile} ${pay}`, cfg: 'N', override: NS, ...base, profile, pay, seed: s, hours: 250 });
}
if (which === 'career') {
  // owner question A: career profiles (early/normal/late), shift of decline onset and retirement window
  for (const [lab, c] of [['cp2', { spread: 2, pEarly: 0.25, pLate: 0.25 }], ['cp1', { spread: 1, pEarly: 0.25, pLate: 0.25 }]]) for (const s of seeds(8))
    add({ tag: `career ${lab}`, cfg: 'N', override: { ...NS, career: c }, ...base, seed: s, hours: 500 });
  for (const s of seeds(8)) add({ tag: 'career off', cfg: 'N', override: NS, ...base, seed: s, hours: 500 });
}
if (which === 'tg') {
  // owner question B: transition-group overflow (Talentfabrik = largest cohorts), slots and fair auto-sale
  for (const slots of [5, 6, 8]) for (const s of seeds(5)) add({ tag: `tg TF ${slots}`, cfg: 'N', override: { ...NS, tgSlots: slots }, ...base, strategy: 'TF', seed: s, hours: 500 });
  for (const s of seeds(5)) add({ tag: 'tg TF 6 fair', cfg: 'N', override: { ...NS, fairAuto: true }, ...base, strategy: 'TF', seed: s, hours: 500 });
  for (const s of seeds(5)) add({ tag: 'tg BAL 6 fair', cfg: 'N', override: { ...NS, fairAuto: true }, ...base, seed: s, hours: 500 });
}
if (which === 'long') {
  for (const s of seeds(6)) add({ tag: 'long N', cfg: 'N', override: NS, ...base, seed: s, hours: 2000 });
}
if (which === 'stress') {
  for (const kind of ['oversell', 'overbuild', 'wagesReleg', 'zeroGK']) for (const at of [30, 120]) for (const s of seeds(5))
    add({ tag: `stress ${kind} @${at}`, cfg: 'N', override: NS, ...base, seed: s, hours: at + 120, shock: { at, kind } });
  for (const at of [5, 40, 100, 400]) for (const s of seeds(3)) add({ tag: `mig @${at}`, cfg: 'N', override: NS, ...base, seed: s, hours: at + 60, migrateAt: at });
}
const file = `${OUT}/launch2-${which}.jsonl`;
const done = new Set();
const prior = existsSync(file) ? readFileSync(file, 'utf8') : existsSync(file + '.gz') ? gunzipSync(readFileSync(file + '.gz')).toString('utf8') : '';
if (prior) for (const l of prior.split('\n')) if (l.trim()) { try { const r = JSON.parse(l); done.add(`${r.tag}|${r.seed}`); } catch {} }
const todo = jobs.filter(j => !done.has(`${j.tag}|${j.seed}`)).sort((a, b) => b.hours - a.hours);
console.log(`${which}: ${jobs.length} jobs, ${todo.length} to run, PAR ${P}`);
let next = 0, running = 0; const t0 = Date.now();
function launch() {
  while (running < P && next < todo.length) {
    const j = todo[next++]; running++;
    const c = spawn(TSX, ['--tsconfig', 'CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json', 'CLAUDE_REVIEW/next-gen/simulations/launch2-run.ts', JSON.stringify(j), `launch2-${which}.jsonl`], { stdio: ['ignore', 'inherit', 'inherit'] });
    c.on('exit', () => { running--; if (next >= todo.length && running === 0) console.log(`done ${todo.length} jobs in ${((Date.now() - t0) / 1000).toFixed(0)} s`); launch(); });
  }
}
launch();
