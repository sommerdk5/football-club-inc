// Single R1 research run. From repo root (after bundling, see research-run-all.sh):
//   node /var/tmp/fci-research/run.cjs <strategy> <base|r1|r1x3|r1all|r1nosale> <seed> <hours> [packs none|start|hourly]
// Writes CLAUDE_REVIEW/league-system/simulations/research-out/r1-<strategy>-<variant>-s<seed>-<hours>h[-packs].json
import { writeFileSync, mkdirSync } from 'node:fs';
import { STRATEGIES, RULES } from './economy-league-lib';
import { runR1, R1_VARIANTS, R1_CHECKPOINTS } from './research-r1-lib';

const [strategy = 'balanced', variant = 'r1', seedS = '0', hoursS = '100', packs = 'none'] = process.argv.slice(2);
const minutes = Number(hoursS) * 60;
const t0 = Date.now();
const cps = [...new Set([...R1_CHECKPOINTS.filter(m => m <= minutes), minutes])];
const r = runR1({ strategy: STRATEGIES[strategy], rule: RULES.proposal, r1: R1_VARIANTS[variant], variant: 'main', seed: Number(seedS), minutes, checkpoints: cps, packs: packs as any });
const out = 'CLAUDE_REVIEW/league-system/simulations/research-out';
mkdirSync(out, { recursive: true });
const file = `${out}/r1-${strategy}-${variant}-s${seedS}-${hoursS}h${packs !== 'none' ? '-' + packs : ''}.json`;
const offerSample = r.r1.offerLog.slice(0, 40);
writeFileSync(file, JSON.stringify({ strategy, variant, seed: Number(seedS), hours: Number(hoursS), packs, ms: Date.now() - t0, checks: r.checks, offerSample, idLog: r.r1.idLog.filter((_, i) => i % 5 === 0) }, null, 1));
console.log(file, `${Date.now() - t0} ms`);
