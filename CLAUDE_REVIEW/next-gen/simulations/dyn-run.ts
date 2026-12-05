// plan/10 dynasty/F5 simulator (dyn-lib.ts, copy of launch2-run.ts): one run -> one JSON line.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/launch-run.ts '<json opts>' <outfile>
// opts = RunOpts of launch-lib.ts, e.g. {"cfg":"L","strategy":"BAL","pay":"free","profile":"regular","seed":1,"hours":250}
// plus optional "tag" (matrix label). Batch: node CLAUDE_REVIEW/next-gen/simulations/launch-batch.mjs <matrix>
import { appendFileSync, mkdirSync } from 'node:fs';
import { runLaunch } from './dyn-lib';
const opts = JSON.parse(process.argv[2]);
const outfile = process.argv[3] ?? 'dyn-dev.jsonl';
const t0 = Date.now();
const r = runLaunch(opts);
const out = 'CLAUDE_REVIEW/next-gen/simulations/out';
mkdirSync(out, { recursive: true });
appendFileSync(`${out}/${outfile}`, JSON.stringify({ tag: opts.tag, ...r, wall: (Date.now() - t0) / 1000 }) + '\n');
const last = r.cps.at(-1);
console.log(`${opts.tag ?? ''} ${r.cfg} ${r.strategy} ${r.pay} ${r.profile} s${r.seed} ${r.hours}h: div1@${r.firstDiv1} D${last.div} T ${r.titles}/${r.div1Seasons} S ${last.S} ME ${last.ME} rings ${r.rings} ctr ${r.centre} cup ${r.cup.titles}/${r.cup.seasons} wait ${(r.fun.waitShare*100).toFixed(1)}% max ${r.fun.maxWaitMin}m debt ${r.debtSteps} lost ${r.age.lost} wall ${(Date.now() - t0) / 1000}s`);
