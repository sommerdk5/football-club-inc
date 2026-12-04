// Plan 02: runs the Division 1 variant matrix 4 at a time (repo root):
//   [VARIANTS=B0,V1,V2,V3] node CLAUDE_REVIEW/next-gen/simulations/plan-div1-batch.mjs [hours=250] [seeds=0..7] [casualSeeds=0..3]
// Uses tsx from the RC checkout (this worktree has no node_modules). Appends to out/plan-div1-runs.jsonl
// (delete the file first for a clean run).
import { spawn } from 'node:child_process';
const TSX = process.env.TSX ?? '/home/user/fci-rc120/scripts/node_modules/.bin/tsx';
const hours = process.argv[2] ?? '250';
const seeds = (process.argv[3] ?? '0,1,2,3,4,5,6,7').split(',');
const casualSeeds = (process.argv[4] ?? '0,1,2,3').split(',');
const jobs = [];
for (const v of (process.env.VARIANTS ?? 'B0,V1,V2,V3').split(',')) {
  for (const p of ['free', 'dolphin', 'whale']) for (const s of seeds) jobs.push([v, p, s, hours]);
  for (const s of casualSeeds) jobs.push([v, 'casual', s, hours]);
}
let next = 0, running = 0;
const t0 = Date.now();
function launch() {
  while (running < 4 && next < jobs.length) {
    const j = jobs[next++]; running++;
    const c = spawn(TSX, ['--tsconfig', 'CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json', 'CLAUDE_REVIEW/next-gen/simulations/plan-div1-runs.ts', 'job', ...j], { stdio: ['ignore', 'inherit', 'inherit'] });
    c.on('exit', () => { running--; if (next >= jobs.length && running === 0) console.log(`done ${jobs.length} jobs in ${(Date.now() - t0) / 1000}s`); launch(); });
  }
}
launch();
