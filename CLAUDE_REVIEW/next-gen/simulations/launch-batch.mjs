// Launch package simulator – experiment matrices (run from the repo root /home/user/fci-nextgen):
//   node CLAUDE_REVIEW/next-gen/simulations/launch-batch.mjs <matrix> [PAR=4]
// Matrices: sweep | sweep2 | gates | gatesB | strat | profiles | stress | migration | extra   (see plan/05 §2.3)
// Appends one JSON line per run to out/launch-<matrix>.jsonl and skips runs already present (resumable).
// LCFG='{"rings":{...},"e1":{...}}' sets the recommended launch values (L*) used by every matrix except sweep.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const TSX = process.env.TSX ?? '/home/user/fci-rc120/scripts/node_modules/.bin/tsx';
const which = process.argv[2];
const P = Number(process.env.PAR ?? 4);
const OUT = 'CLAUDE_REVIEW/next-gen/simulations/out';
const LSTAR = process.env.LCFG ? JSON.parse(process.env.LCFG) : {};
const jobs = [];
const add = (o) => jobs.push(o);
const seeds = (n, from = 1) => Array.from({ length: n }, (_, i) => i + from);
const base = { strategy: 'BAL', pay: 'free', profile: 'regular' };
if (which === 'sweep') {
  for (const gain of [0.08, 0.10, 0.12, 0.15]) for (const growth of [1.9, 2.2, 2.5]) for (const s of seeds(5))
    add({ tag: `ring g${gain} x${growth}`, cfg: 'L', override: { rings: { gain, growth } }, ...base, seed: s, hours: 500 });
  for (const cap of [0.35, 0.45, 0.5]) for (const s of seeds(5)) add({ tag: `cap ${cap} rings`, cfg: 'L', override: { e1: { cap } }, ...base, seed: s, hours: 500 });
  for (const cap of [0.35, 0.4, 0.45, 0.5]) for (const s of seeds(5)) add({ tag: `cap ${cap} norings`, cfg: 'Lnr', override: { e1: { cap } }, ...base, seed: s, hours: 500 });
  for (const s of seeds(5)) add({ tag: 'fund 0.2', cfg: 'L', override: { fund: 0.2 }, ...base, seed: s, hours: 500 });
}
if (which === 'sweep2') {
  // second pass around the first result (set by SWEEP2='[{"gain":..,"growth":..,"cap":..}]')
  for (const v of JSON.parse(process.env.SWEEP2)) for (const s of seeds(5)) add({ tag: `s2 g${v.gain} x${v.growth} c${v.cap}${v.max ? ' m' + v.max : ''}`, cfg: 'L', override: { rings: { gain: v.gain, growth: v.growth, ...(v.max ? { max: v.max } : {}) }, e1: { cap: v.cap } }, ...base, seed: s, hours: 500 });
}
if (which === 'gates') {
  for (const cfg of ['L', 'Lnr']) {
    for (const s of seeds(20)) add({ tag: `gate ${cfg} free`, cfg, override: LSTAR, ...base, seed: s, hours: 1000, series: s <= 2 });
    for (const pay of ['paid1', 'dolphin', 'whale']) for (const s of seeds(20)) add({ tag: `gate ${cfg} ${pay}`, cfg, override: LSTAR, ...base, pay, seed: s, hours: 300 });
  }
  for (const s of seeds(20)) add({ tag: 'gate RCV2 free', cfg: 'RCV2', ...base, strategy: 'BASE', seed: s, hours: 500 });
  for (const s of seeds(20)) add({ tag: 'gate L whale E400', cfg: 'L', override: { ...LSTAR, empireMin: 400 }, ...base, pay: 'whale', seed: s, hours: 300 });
  for (const s of seeds(20)) add({ tag: 'gate L paid1 E400', cfg: 'L', override: { ...LSTAR, empireMin: 400 }, ...base, pay: 'paid1', seed: s, hours: 300 });
  for (const pay of ['free', 'whale']) for (const s of seeds(10)) add({ tag: `gate Lr7off ${pay}`, cfg: 'Lr7off', override: LSTAR, ...base, pay, seed: s, hours: 300 });
}
if (which === 'gatesB') {
  // Candidate B after the first gates pass (E6 share > 70 % with 11–12 rings at t1000): slower, capped ring track.
  const B = (max) => ({ ...LSTAR, rings: { ...(LSTAR.rings ?? {}), growth: 2.5, max } });
  for (const max of [10, 9]) for (const s of seeds(20)) add({ tag: `gate LB${max} free`, cfg: 'L', override: B(max), ...base, seed: s, hours: 1000 });
  for (const pay of ['paid1', 'dolphin', 'whale']) for (const s of seeds(20)) add({ tag: `gate LB10 ${pay}`, cfg: 'L', override: B(10), ...base, pay, seed: s, hours: 300 });
}
if (which === 'strat') {
  for (const st of ['AUTO', 'TF', 'SK', 'HK', 'NAIVE']) for (const s of seeds(10)) add({ tag: `strat ${st}`, cfg: 'L', override: LSTAR, ...base, strategy: st, seed: s, hours: 500, series: s === 1 });
  for (const st of ['TF', 'SK', 'HK', 'BAL']) for (const s of seeds(10)) add({ tag: `buy ${st}`, cfg: 'Lbuy', override: LSTAR, ...base, strategy: st, seed: s, hours: 500 });
  for (const s of seeds(10)) add({ tag: 'buy BAL whale', cfg: 'Lbuy', override: LSTAR, ...base, pay: 'whale', seed: s, hours: 300 });
}
if (which === 'profiles') {
  for (const profile of ['casual', 'active', 'weekend', 'lapsed', 'nonstop']) for (const s of seeds(10)) add({ tag: `prof ${profile}`, cfg: 'L', override: LSTAR, ...base, profile, seed: s, hours: 500, series: s === 1 });
  for (const profile of ['casual', 'active']) for (const pay of ['dolphin', 'whale']) for (const s of seeds(6)) add({ tag: `prof ${profile} ${pay}`, cfg: 'L', override: LSTAR, ...base, profile, pay, seed: s, hours: 250 });
}
if (which === 'stress') {
  for (const kind of ['oversell', 'overbuild', 'wagesReleg', 'zeroGK']) for (const at of [30, 120]) for (const s of seeds(10))
    add({ tag: `stress ${kind} @${at}`, cfg: 'L', override: LSTAR, ...base, seed: s, hours: at + 120, shock: { at, kind } });
  for (const s of seeds(10)) add({ tag: 'stress none', cfg: 'L', override: LSTAR, ...base, seed: s, hours: 240 });
}
if (which === 'migration') {
  for (const at of [5, 40, 100, 400, 1000]) for (const s of seeds(3)) for (const phase of [10, 0]) for (const cfg of ['L', 'Lnr'])
    add({ tag: `mig ${cfg} @${at} phase${phase}`, cfg, override: { ...LSTAR, e1Phase: phase }, ...base, seed: s, hours: at + 60, migrateAt: at });
}
if (which === 'extra') {
  for (const rw of [0.5, 2]) for (const profile of ['casual', 'regular']) for (const s of seeds(6)) add({ tag: `rewarded me${rw} ${profile}`, cfg: 'L', override: { ...LSTAR, rewarded: 'me', rewardME: rw }, ...base, profile, seed: s, hours: 250 });
  for (const s of seeds(6)) add({ tag: 'cup giant0.5', cfg: 'L', override: { ...LSTAR, cup: { giant: 0.5 } }, ...base, seed: s, hours: 500 });
  for (const gamma of [0.5, 0.25]) for (const s of seeds(6)) add({ tag: `cup gamma${gamma}`, cfg: 'L', override: { ...LSTAR, cup: { gamma } }, ...base, seed: s, hours: 500 });
  for (const s of seeds(6)) add({ tag: 'nocup', cfg: 'Lnocup', override: LSTAR, ...base, seed: s, hours: 500 });
  for (const s of seeds(6)) add({ tag: 'noe1', cfg: 'Lnoe1', override: LSTAR, ...base, seed: s, hours: 500 });
}
const file = `${OUT}/launch-${which}.jsonl`;
const done = new Set();
const prior = existsSync(file) ? readFileSync(file, 'utf8') : existsSync(file + '.gz') ? gunzipSync(readFileSync(file + '.gz')).toString('utf8') : ''; // committed outputs are gzipped
if (prior) for (const l of prior.split('\n')) if (l.trim()) { try { const r = JSON.parse(l); done.add(`${r.tag}|${r.seed}`); } catch {} }
const todo = jobs.filter(j => !done.has(`${j.tag}|${j.seed}`));
console.log(`${which}: ${jobs.length} jobs, ${todo.length} to run, PAR ${P}`);
let next = 0, running = 0; const t0 = Date.now();
function launch() {
  while (running < P && next < todo.length) {
    const j = todo[next++]; running++;
    const c = spawn(TSX, ['--tsconfig', 'CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json', 'CLAUDE_REVIEW/next-gen/simulations/launch-run.ts', JSON.stringify(j), `launch-${which}.jsonl`], { stdio: ['ignore', 'inherit', 'inherit'] });
    c.on('exit', () => { running--; if (next >= todo.length && running === 0) console.log(`done ${todo.length} jobs in ${((Date.now() - t0) / 1000).toFixed(0)} s`); launch(); });
  }
}
launch();
