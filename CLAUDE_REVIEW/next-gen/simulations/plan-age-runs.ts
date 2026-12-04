// Plan alder: one full-engine run of the age model (plan-age-lib.ts) -> one JSON line in out/plan-age-runs.jsonl.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/plan-age-runs.ts job <model> <strategy> <profile> <seed> <hours> [centrePlan] [outfile]
// Batch: node CLAUDE_REVIEW/next-gen/simulations/plan-age-batch.mjs <matrix>
import { appendFileSync, mkdirSync } from 'node:fs';
import { runAge, type Strategy, type Profile, type CentrePlan } from './plan-age-lib';
if (process.argv[2] === 'job') {
  const [, , , model, strategy, profile, seed, hours, centrePlan, outfile] = process.argv;
  const t0 = Date.now();
  const r = runAge({ model, strategy: strategy as Strategy, profile: profile as Profile, seed: Number(seed), hours: Number(hours), centrePlan: (centrePlan || 'balanced') as CentrePlan });
  const out = 'CLAUDE_REVIEW/next-gen/simulations/out';
  mkdirSync(out, { recursive: true });
  const { g, st, ...rest } = r;
  appendFileSync(`${out}/${outfile || 'plan-age-runs.jsonl'}`, JSON.stringify({ ...rest, wall: (Date.now() - t0) / 1000 }) + '\n');
  const last = r.cps.at(-1);
  console.log(`${model} ${strategy} ${profile} s${seed} ${centrePlan || 'balanced'}: div1@${r.firstDiv1} div${last.div} titles ${last.titles}/${last.div1Seasons} S ${last.S}/${last.Spos} cash ${last.cash} tr ${(last.transferShare * 100).toFixed(1)}% bott ${last.c.bottleneckYears}/${last.c.years} lost ${last.c.lost} debt ${last.c.debtSteps} wall ${(Date.now() - t0) / 1000}s`);
}
