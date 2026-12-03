// Single R2 research run (R1b report). node /var/tmp/fci-research/run2.cjs <strategy> <variant> <seed> <hours> [packs]
// Writes research-out/r2-<strategy>-<variant>-s<seed>-<hours>h[-packs].json (run from repo root).
import { writeFileSync, mkdirSync } from 'node:fs';
import { STRATEGIES, RULES } from './economy-league-lib';
import { runR2, R1_VARIANTS, R2_CHECKPOINTS } from './research-r2-lib';

const [strategy = 'balanced', variant = 'r1', seedS = '0', hoursS = '100', packs = 'none'] = process.argv.slice(2);
const minutes = Number(hoursS) * 60;
const t0 = Date.now();
const cps = [...new Set([...R2_CHECKPOINTS.filter(m => m <= minutes), minutes])];
const r = runR2({ strategy: STRATEGIES[strategy], rule: RULES.proposal, r1: R1_VARIANTS[variant], variant: 'main', seed: Number(seedS), minutes, checkpoints: cps, packs: packs as any });
const out = 'CLAUDE_REVIEW/league-system/simulations/research-out';
mkdirSync(out, { recursive: true });
const file = `${out}/r2-${strategy}-${variant}-s${seedS}-${hoursS}h${packs !== 'none' ? '-' + packs : ''}.json`;
const offerSample = r.r1.offerLog.slice(0, 40);
writeFileSync(file, JSON.stringify({ strategy, variant, seed: Number(seedS), hours: Number(hoursS), packs, ms: Date.now() - t0, checks: r.checks, offerSample, idLog: r.r1.idLog.filter((_, i) => i % 5 === 0), dec: r.r1.dec }, null, 1));
console.log(file, `${Date.now() - t0} ms`);
