// Regression: mig2-lib with options off must reproduce final-lib bit-identically (whole result JSON except wall/diag).
//   tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json CLAUDE_REVIEW/next-gen/simulations/mig2-regress.ts
import { runLaunch as runA } from './final-lib';
import { runLaunch as runB } from './mig2-lib';
import { readFileSync } from 'node:fs';
const FIN = JSON.parse(readFileSync('CLAUDE_REVIEW/next-gen/simulations/final-vars-mig.json', 'utf8'))[0].o; // FIN prog30 + e1Phase 20
const cases: [string, any][] = [
  ['default regular s1 80 h', { cfg: 'N', strategy: 'BAL', pay: 'free', profile: 'regular', seed: 1, hours: 80, series: true }],
  ['FIN free s2 150 h', { cfg: 'N', strategy: 'BAL', pay: 'free', profile: 'regular', seed: 2, hours: 150, override: FIN, series: true }],
  ['FIN whale s3 60 h', { cfg: 'N', strategy: 'BAL', pay: 'whale', profile: 'regular', seed: 3, hours: 60, override: { ...FIN, packScale: { s: 0.1 } } }],
  ['FIN mig @40 s4 +30 h', { cfg: 'N', strategy: 'BAL', pay: 'free', profile: 'regular', seed: 4, hours: 70, migrateAt: 40, override: { ...FIN, f2: { react: true } }, keepHourly: true }],
  ['FIN mig @40 v110poor s5 +30 h', { cfg: 'N', strategy: 'BAL', pay: 'free', profile: 'regular', seed: 5, hours: 70, migrateAt: 40, pre: 'RC110', migMod: { cash: 'poor', wage: 'high' }, override: { ...FIN, starMig: 20 } }],
];
let ok = true;
for (const [k, o] of cases) { const a = JSON.stringify(runA(o)), b = JSON.stringify(runB({ ...o, diag: false })); const same = a === b; ok &&= same; console.log(`${k}: ${same ? 'BIT-IDENTICAL' : 'DIFFERENT'} (${a.length} chars)`); }
console.log(ok ? 'mig2 regression: ALL BIT-IDENTICAL' : 'mig2 regression: FAILED'); process.exit(ok ? 0 : 1);
