// Regression: final-lib with default options must reproduce launch2-lib bit-identically (checkpoints, season log
// first 7 columns, hourly first 11 columns, event series, summary counters).
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/final-regress.ts [hours] [profile] [seed]
import { runLaunch as runA } from './launch2-lib';
import { runLaunch as runB } from './final-lib';
const hours = Number(process.argv[2] ?? 80), profile = (process.argv[3] ?? 'regular') as any, seed = Number(process.argv[4] ?? 1);
const o: any = { cfg: 'N', strategy: 'BAL', pay: 'free', profile, seed, hours, series: true };
const a: any = runA(o), b: any = runB(o);
const strip = (c: any) => JSON.stringify(c);
const checks: [string, any, any][] = [
  ['cps (excl. extra h=1 checkpoint of ses-lib)', a.cps, b.cps.filter((c: any) => c.h !== 1 || a.cps.some((x: any) => x.h === 1))], ['seasonLog', a.seasonLog, b.seasonLog.map((x: number[]) => x.slice(0, 7))],
  ['hourly', a.hourly, b.hourly.map((x: number[]) => x.slice(0, 11))], ['events', a.events, b.events],
  ['summary', [a.titles, a.div1Seasons, a.firstDiv1, a.rings, a.centre, a.waived, a.wageCharged, a.ads, a.age, a.fun, a.funX, a.cup], [b.titles, b.div1Seasons, b.firstDiv1, b.rings, b.centre, b.waived, b.wageCharged, b.ads, b.age, b.fun, b.funX, b.cup]],
];
let ok = true;
for (const [k, x, y] of checks) { const same = strip(x) === strip(y); ok &&= same; console.log(`${k}: ${same ? 'IDENTICAL' : 'DIFFERENT'} (${strip(x).length} chars)`); }
console.log(`regression ${profile} seed ${seed} ${hours} h: ${ok ? 'BIT-IDENTICAL' : 'FAILED'}`);
process.exit(ok ? 0 : 1);
