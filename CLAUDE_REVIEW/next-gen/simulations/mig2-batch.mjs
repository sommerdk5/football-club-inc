// MIG2 (plan/14) batch runner (copy of final-batch.mjs). Run from the repo root /home/user/fci-nextgen:
//   VARS="$(cat CLAUDE_REVIEW/next-gen/simulations/mig2-vars-<m>.json)" PAR=4 node CLAUDE_REVIEW/next-gen/simulations/mig2-batch.mjs <m>
// VARS = [{tag, o: cfg override, b: run opts (strategy/pay/profile/migrateAt/pre/migMod/buyAt/...), n: seeds, from, h: hours}]
// Appends one JSON line per run to out/final-<m>.jsonl; resumable (skips tag|seed already present).
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
const TSX = process.env.TSX ?? '/home/user/fci-rc120/scripts/node_modules/.bin/tsx';
const which = process.argv[2];
const P = Number(process.env.PAR ?? 4);
const OUT = 'CLAUDE_REVIEW/next-gen/simulations/out';
const jobs = [];
const seeds = (n, from = 1) => Array.from({ length: n }, (_, i) => i + from);
const base = { cfg: 'N', strategy: 'BAL', pay: 'free', profile: 'regular' };
for (const v of JSON.parse(process.env.VARS)) for (const s of seeds(v.n ?? 20, v.from ?? 1))
  jobs.push({ tag: v.tag, ...base, override: v.o ?? {}, ...(v.b ?? {}), seed: s, hours: v.h ?? 1000 });
const file = `${OUT}/mig2-${which}.jsonl`;
const done = new Set();
if (existsSync(file)) for (const l of readFileSync(file, 'utf8').split('\n')) if (l.trim()) { try { const r = JSON.parse(l); done.add(`${r.tag}|${r.seed}`); } catch {} }
const todo = jobs.filter(j => !done.has(`${j.tag}|${j.seed}`)).sort((a, b) => (b.hours + (b.migrateAt ?? 0)) - (a.hours + (a.migrateAt ?? 0)));
console.log(`${which}: ${jobs.length} jobs, ${todo.length} to run, PAR ${P}`);
let next = 0, running = 0; const t0 = Date.now();
function launch() {
  while (running < P && next < todo.length) {
    const j = todo[next++]; running++;
    const c = spawn(TSX, ['--tsconfig', 'CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json', 'CLAUDE_REVIEW/next-gen/simulations/mig2-run.ts', JSON.stringify(j), `mig2-${which}.jsonl`], { stdio: ['ignore', 'inherit', 'inherit'] });
    c.on('exit', () => { running--; if (next >= todo.length && running === 0) console.log(`done ${todo.length} jobs in ${((Date.now() - t0) / 1000).toFixed(0)} s`); launch(); });
  }
}
launch();
