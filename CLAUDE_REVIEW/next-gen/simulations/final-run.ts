// FINAL calibration (plan/13): one run of final-lib.ts -> one JSON line in out/<outfile>.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/final-run.ts '<json opts>' <outfile>
import { appendFileSync, mkdirSync } from 'node:fs';
import { runLaunch, RHO_TABLE } from './final-lib';
const opts = JSON.parse(process.argv[2]);
if (opts.rhoTable) RHO_TABLE.splice(0, RHO_TABLE.length, ...opts.rhoTable);
const outfile = process.argv[3] ?? 'final-dev.jsonl';
const t0 = Date.now();
const r: any = runLaunch(opts);
const out = 'CLAUDE_REVIEW/next-gen/simulations/out';
mkdirSync(out, { recursive: true });
const { hourlyLite, ...lean } = r;
appendFileSync(`${out}/${outfile}`, JSON.stringify({ tag: opts.tag, buyAt: opts.buyAt, ...lean, hourlyLite: opts.keepHourly ? hourlyLite : undefined, wall: (Date.now() - t0) / 1000 }) + '\n');
const last = r.cps.at(-1);
console.log(`${opts.tag ?? ''} ${r.strategy} ${r.pay} ${r.profile} s${r.seed} ${r.hours}h: div1@${r.firstDiv1} T ${r.titles}/${r.div1Seasons} S ${last.S} rings ${r.rings} waived ${r.waived} debt ${r.debtSteps} wall ${(Date.now() - t0) / 1000}s`);
