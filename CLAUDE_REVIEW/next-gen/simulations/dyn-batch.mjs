// plan/10 workstream A – experiment matrices (run from the repo root /home/user/fci-nextgen):
//   node CLAUDE_REVIEW/next-gen/simulations/dyn-batch.mjs <matrix> [PAR=2]
// Appends one JSON line per run to out/dyn-<matrix>.jsonl (committed gzipped; gunzip before resuming) and skips runs already present (resumable).
// VARS='[{"tag":..,"o":{override},"b":{opts},"n":seeds,"h":hours}]' for the generic matrices (lev, gates*, mig*).
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
const TSX = process.env.TSX ?? '/home/user/fci-rc120/scripts/node_modules/.bin/tsx';
const which = process.argv[2];
const P = Number(process.env.PAR ?? 2);
const OUT = 'CLAUDE_REVIEW/next-gen/simulations/out';
const jobs = [];
const add = (o) => jobs.push(o);
const seeds = (n, from = 1) => Array.from({ length: n }, (_, i) => i + from);
const base = { strategy: 'BAL', pay: 'free', profile: 'regular' };
if (process.env.VARS) for (const v of JSON.parse(process.env.VARS)) for (const s of seeds(v.n ?? 6, v.from ?? 1))
  add({ tag: v.tag, cfg: 'N', override: v.o ?? {}, ...base, ...(v.b ?? {}), seed: s, hours: v.h ?? 800, series: false });
const file = `${OUT}/dyn-${which}.jsonl`;
const done = new Set();
if (existsSync(file)) for (const l of readFileSync(file, 'utf8').split('\n')) if (l.trim()) { try { const r = JSON.parse(l); done.add(`${r.tag}|${r.seed}`); } catch {} }
const todo = jobs.filter(j => !done.has(`${j.tag}|${j.seed}`)).sort((a, b) => b.hours - a.hours);
console.log(`${which}: ${jobs.length} jobs, ${todo.length} to run, PAR ${P}`);
let next = 0, running = 0; const t0 = Date.now();
function launch() {
  while (running < P && next < todo.length) {
    const j = todo[next++]; running++;
    const c = spawn(TSX, ['--tsconfig', 'CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json', 'CLAUDE_REVIEW/next-gen/simulations/dyn-run.ts', JSON.stringify(j), `dyn-${which}.jsonl`], { stdio: ['ignore', 'inherit', 'inherit'] });
    c.on('exit', () => { running--; if (next >= todo.length && running === 0) console.log(`done ${todo.length} jobs in ${((Date.now() - t0) / 1000).toFixed(0)} s`); launch(); });
  }
}
launch();
