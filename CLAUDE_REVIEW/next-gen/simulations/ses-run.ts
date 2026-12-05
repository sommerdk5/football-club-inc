// Workstream B (plan/11): one run of ses-lib.ts -> one JSON line in out/<outfile>.
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/ses-run.ts '<json opts>' <outfile>
import { appendFileSync, mkdirSync } from 'node:fs';
import { runLaunch } from './ses-lib';
const opts = JSON.parse(process.argv[2]);
const outfile = process.argv[3] ?? 'ses-dev.jsonl';
const t0 = Date.now();
const r = runLaunch(opts);
const out = 'CLAUDE_REVIEW/next-gen/simulations/out';
mkdirSync(out, { recursive: true });
const { hourlyLite, seasonLog, career, ...lean } = r as any; // keep output small
appendFileSync(`${out}/${outfile}`, JSON.stringify({ tag: opts.tag, buyAt: opts.buyAt, ...lean, seasonLog: opts.keepSeason ? seasonLog : undefined, wall: (Date.now() - t0) / 1000 }) + '\n');
const last = r.cps.at(-1); const all = r.ses.at(-1);
console.log(`${opts.tag ?? ''} ${r.profile} s${r.seed} ${r.hours}h: div1@${r.firstDiv1} T ${r.titles}/${r.div1Seasons} rings ${r.rings} S ${last.S} | sess ${all.n} S% ${(100 * all.S / Math.max(1, all.n)).toFixed(1)} any% ${(100 * all.any / Math.max(1, all.n)).toFixed(1)} maxDryS ${all.maxDry.S} wall ${(Date.now() - t0) / 1000}s`);
