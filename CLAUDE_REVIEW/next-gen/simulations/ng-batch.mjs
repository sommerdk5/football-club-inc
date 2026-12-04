// Runs the simulation matrix 4 at a time. Usage (repo root): node CLAUDE_REVIEW/next-gen/simulations/ng-batch.mjs [long|paid|stress|all]
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const which = process.argv[2] ?? 'all';
const jobs = [];
const add = (d, s, seed, h, p = 'active') => jobs.push([d, s, String(seed), String(h), p]);
if (which === 'long' || which === 'all') {
  for (const d of ['base', 'A', 'B', 'C']) {
    for (const seed of [0, 1, 2]) add(d, 'manager', seed, 1000);
    for (const seed of [0, 1]) add(d, 'expert', seed, 1000);
    for (const seed of [0, 1]) add(d, 'manager', seed, 1000, 'casual');
    add(d, 'idle', 0, 1000); add(d, 'idle', 0, 1000, 'casual');
    add(d, 'whale', 0, 1000);
  }
  for (const seed of [0, 1]) add('Btc', 'manager', seed, 1000);
}
if (which === 'paid' || which === 'all') {
  for (const d of ['base', 'B', 'C']) for (const st of ['manager', 'paid1', 'paid10', 'whale']) for (const seed of [0, 1, 2, 3, 4, 5]) add(d, st, seed, 200);
}
if (which === 'gross' || which === 'all') {
  for (const d of ['base', 'B', 'C']) for (const seed of [0, 1, 2, 3, 4, 5]) add(d, 'whaleGross', seed, 200);
}
if (which === 'stress' || which === 'all') {
  for (const seed of [0, 1, 2]) add('Bnaive', 'manager', seed, 500);
}
const todo = jobs.filter(([d, s, seed, h, p]) => !existsSync(join(here, 'out', 'runs', `${d}-${s}-${p}-s${seed}-h${h}.json`)));
console.log(`${todo.length}/${jobs.length} runs to do`);
let i = 0;
const worker = () => new Promise(res => {
  const next = () => {
    if (i >= todo.length) return res();
    const args = todo[i++];
    const c = spawn('npx', ['--offline', 'tsx', '--tsconfig', join(here, 'tsconfig.json'), join(here, 'ng-run.ts'), ...args], { stdio: 'inherit' });
    c.on('exit', next);
  };
  next();
});
await Promise.all([worker(), worker(), worker(), worker()]);
