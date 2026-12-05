// Workstream B (plan/11) experiment matrices. Run from the repo root /home/user/fci-nextgen:
//   node CLAUDE_REVIEW/next-gen/simulations/ses-batch.mjs <matrix> [PAR=2]
// Appends one JSON line per run to out/ses-<matrix>.jsonl; resumable (skips tag|seed already present).
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
const TSX = process.env.TSX ?? '/home/user/fci-rc120/scripts/node_modules/.bin/tsx';
const which = process.argv[2];
const P = Math.min(2, Number(process.env.PAR ?? 2));
const OUT = 'CLAUDE_REVIEW/next-gen/simulations/out';
const jobs = []; const add = (o) => jobs.push(o);
const seeds = (n, from = 1) => Array.from({ length: n }, (_, i) => i + from);
const base = { cfg: 'N', strategy: 'BAL', pay: 'free', profile: 'short' };
// F3 levers (existing mechanics first, then F3 proposals)
export const LEV = {
  base: {},
  stag: { ses: { stagger: true } },
  sec4: { ses: { ringSec: 4 } },
  sec10: { ses: { ringSec: 10 } },
  stagSec4: { ses: { stagger: true, ringSec: 4 } },
  bids4: { ses: { bids: 4 } },
  scout3: { ses: { scout: 3 } },
  stagBids: { ses: { stagger: true, bids: 4 } },
  stagBidsScout: { ses: { stagger: true, bids: 4, scout: 3 } },
  stagBids3: { ses: { stagger: true, bids: 3 } },
};
export const LEV2 = {
  stagTg: { ses: { stagger: true, tgDec: true } },
  bidsLoose: { ses: { bids: 3, bidMin: 0.01, bidAge: 21 } },
  stagTgScout4: { ses: { stagger: true, tgDec: true, scout: 4 } },
  stagTgScout3: { ses: { stagger: true, tgDec: true, scout: 3 } },
  stagTgBidsL: { ses: { stagger: true, tgDec: true, bids: 3, bidMin: 0.01, bidAge: 21 } },
  stagTgBidsLScout4: { ses: { stagger: true, tgDec: true, bids: 3, bidMin: 0.01, bidAge: 21, scout: 4 } },
};
const REC = JSON.parse(process.env.REC ?? '{"ses":{"stagger":true,"bids":4}}');
if (which === 'base') {
  for (const profile of ['short', 'micro', 'five', 'mixed', 'regular', 'casual']) for (const s of seeds(8)) add({ tag: `base ${profile}`, ...base, profile, seed: s, hours: 500 });
}
if (which === 'lev') {
  for (const [k, ov] of Object.entries(LEV)) if (k !== 'base') for (const s of seeds(8)) add({ tag: `lev ${k}`, ...base, override: ov, seed: s, hours: 500 });
}
if (which === 'lev2') {
  for (const [k, ov] of Object.entries(LEV2)) for (const s of seeds(8)) add({ tag: `lev ${k}`, ...base, override: ov, seed: s, hours: 500 });
}
if (which === 'levpat') { // recommended lever set on the other session patterns
  for (const profile of ['micro', 'five', 'mixed', 'casual']) for (const s of seeds(8)) add({ tag: `rec ${profile}`, ...base, profile, override: REC, seed: s, hours: 500 });
}
if (which === 'gates') { // recommended set: 20 seeds, as plan/07 §3 (free regular 1000 h, paid 300 h) + short 500 h
  for (const s of seeds(20)) add({ tag: 'REC free', ...base, profile: 'regular', override: REC, seed: s, hours: 1000 });
  for (const pay of ['paid1', 'dolphin', 'whale']) for (const s of seeds(20)) add({ tag: `REC ${pay}`, ...base, profile: 'regular', pay, override: REC, seed: s, hours: 300 });
  for (const s of seeds(20)) add({ tag: 'REC short', ...base, override: REC, seed: s, hours: 500 });
  for (const s of seeds(20)) add({ tag: 'N short', ...base, seed: s, hours: 500 });
}
if (which === 'probe') { // F4 stage snapshots (regular player, baseline N)
  for (const s of seeds(10)) add({ tag: 'probe N', ...base, profile: 'regular', seed: s, hours: 500, probe: true });
}
const PS = { cur: null, s01c10: { s: 0.1, capME: 10 }, s005: { s: 0.05 }, s02c20: { s: 0.2, capME: 20 } };
if (which === 'fork') { // F4: one pack bought at a given active hour vs no purchase (paired seeds)
  const sc = process.env.SCALE ?? 'cur';
  for (const at of [1, 10, 40, 100, 250]) for (const s of seeds(6)) {
    const hours = at + (at < 40 ? 40 : 60);
    if (sc === 'cur') add({ tag: `fork none @${at}`, ...base, profile: 'regular', seed: s, hours, series: true });
    for (const idx of [0, 1, 2, 3, 4]) add({ tag: `fork ${sc} p${idx} @${at}`, ...base, profile: 'regular', override: { packScale: PS[sc] }, buyAt: [{ h: at, idx }], seed: s, hours, series: true });
  }
}
if (which === 'paidscale') { // F4: paying profiles with scaled packs (G2/G3/G6/G7)
  for (const sc of (process.env.SCALES ?? 's01c10,s005').split(',')) for (const pay of ['paid1', 'dolphin', 'whale']) for (const s of seeds(20))
    add({ tag: `scale ${sc} ${pay}`, ...base, profile: 'regular', pay, override: { ...REC, packScale: PS[sc] }, seed: s, hours: 300 });
}
const file = `${OUT}/ses-${which}${process.env.SUFFIX ?? ''}.jsonl`;
const done = new Set();
if (existsSync(file)) for (const l of readFileSync(file, 'utf8').split('\n')) if (l.trim()) { try { const r = JSON.parse(l); done.add(`${r.tag}|${r.seed}`); } catch {} }
const todo = jobs.filter(j => !done.has(`${j.tag}|${j.seed}`)).sort((a, b) => b.hours - a.hours);
console.log(`${which}: ${jobs.length} jobs, ${todo.length} to run, PAR ${P}`);
let next = 0, running = 0; const t0 = Date.now();
function launch() {
  while (running < P && next < todo.length) {
    const j = todo[next++]; running++;
    const c = spawn(TSX, ['--tsconfig', 'CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json', 'CLAUDE_REVIEW/next-gen/simulations/ses-run.ts', JSON.stringify(j), `ses-${which}${process.env.SUFFIX ?? ''}.jsonl`], { stdio: ['ignore', 'inherit', 'inherit'] });
    c.on('exit', () => { running--; if (next >= todo.length && running === 0) console.log(`done ${todo.length} jobs in ${((Date.now() - t0) / 1000).toFixed(0)} s`); launch(); });
  }
}
launch();
