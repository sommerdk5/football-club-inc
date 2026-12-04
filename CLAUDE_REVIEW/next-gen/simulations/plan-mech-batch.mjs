// Runs the mechanics-dossier matrix 4 at a time and appends one JSON line per run to out/plan-mech-runs.txt
// (single writer; runs already in the file are skipped). Usage (repo root):
//   TSX=/home/user/fci-rc120/node_modules/.pnpm/tsx@4.23.15/node_modules/tsx/dist/cli.mjs \
//   node CLAUDE_REVIEW/next-gen/simulations/plan-mech-batch.mjs [core|casual|paid|abuse|all]
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const TSX = process.env.TSX ?? '/home/user/fci-rc120/node_modules/.pnpm/tsx@4.23.15/node_modules/tsx/dist/cli.mjs';
const OUT = join(here, 'out', 'plan-mech-runs.txt');
const which = process.argv[2] ?? 'all';
const W = Number(process.env.WORKERS ?? 4);
const jobs = [];
const add = (m, s, seed, h, p = 'active') => jobs.push([m, s, String(seed), String(h), p]);
const FEAT = ['cup', 'intl', 'rings', 'tr'];
if (which === 'core' || which === 'all') {
  for (const m of ['base', 'E1', ...FEAT, ...FEAT.map(x => x + 'E1'), 'allE1']) for (const seed of [0, 1, 2]) add(m, 'manager', seed, 500);
  add('base', 'idle', 0, 100); add('allE1', 'idle', 0, 100);
}
if (which === 'casual' || which === 'all') {
  for (const m of ['base', 'E1', ...FEAT.map(x => x + 'E1')]) for (const seed of [0, 1]) add(m, 'manager', seed, 500, 'casual');
}
if (which === 'paid' || which === 'all') {
  for (const m of ['base', ...FEAT.map(x => x + 'E1'), 'tr']) for (const st of ['manager', 'paid1', 'whale']) for (const seed of [0, 1, 2, 3, 4, 5]) add(m, st, seed, 200);
  for (const m of ['base', 'trE1']) for (const seed of [0, 1, 2, 3, 4, 5]) add(m, 'paid10', seed, 200);
}
if (which === 'abuse' || which === 'all') {
  for (const m of ['tr', 'trE1', 'trOpen', 'base']) for (const seed of [0, 1, 2, 3, 4, 5]) add(m, 'whaleGross', seed, 200);
  for (const seed of [0, 1, 2, 3, 4, 5]) { add('trOpen', 'manager', seed, 200); add('trOpen', 'whale', seed, 200); }
}
const key = r => `${r[0]}|${r[1]}|${r[2]}|${r[3]}|${r[4]}`;
const done = new Set(existsSync(OUT) ? readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => { const j = JSON.parse(l); return key([j.mech, j.strategy, String(j.seed), String(j.hours), j.profile]); }) : []);
const todo = jobs.filter(j => !done.has(key(j)));
console.log(`${todo.length}/${jobs.length} runs to do`);
let i = 0;
const worker = () => new Promise(res => {
  const next = () => {
    if (i >= todo.length) return res();
    const args = todo[i++];
    let buf = '';
    const c = spawn('node', [TSX, '--tsconfig', join(here, 'tsconfig.json'), join(here, 'plan-mech-run.ts'), ...args], { stdio: ['ignore', 'pipe', 'inherit'] });
    c.stdout.on('data', d => { buf += d; });
    c.on('exit', () => {
      const line = buf.split('\n').find(l => l.startsWith('@@'));
      if (line) { appendFileSync(OUT, line.slice(2) + '\n'); const j = JSON.parse(line.slice(2)); console.log(`${args.join(' ')} ${j.ms} ms div1=${j.firsts.div1?.toFixed(1) ?? '-'}`); }
      else console.log(`FAILED ${args.join(' ')}`);
      next();
    });
  };
  next();
});
await Promise.all(Array.from({ length: W }, worker));
