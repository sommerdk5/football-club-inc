// MIG2 (plan/14): one run of mig2-lib.ts -> one JSON line in out/<outfile> (same format as final-run.ts, + hourlyD with o.diag).
import { appendFileSync, mkdirSync } from 'node:fs';
import { runLaunch } from './mig2-lib';
const opts = JSON.parse(process.argv[2]);
const outfile = process.argv[3] ?? 'mig2-dev.jsonl';
const t0 = Date.now();
const r: any = runLaunch(opts);
const out = 'CLAUDE_REVIEW/next-gen/simulations/out';
mkdirSync(out, { recursive: true });
const { hourlyLite, ...lean } = r;
if (!opts.keepSeason) delete lean.seasonLog;
appendFileSync(`${out}/${outfile}`, JSON.stringify({ tag: opts.tag, buyAt: opts.buyAt, ...lean, hourlyLite: opts.keepHourly ? hourlyLite : undefined, wall: (Date.now() - t0) / 1000 }) + '\n');
console.log(`${opts.tag ?? ''} s${r.seed} ${r.hours}h div1@${r.firstDiv1} T ${r.titles}/${r.div1Seasons} debt ${r.debtSteps} wall ${(Date.now() - t0) / 1000}s`);
