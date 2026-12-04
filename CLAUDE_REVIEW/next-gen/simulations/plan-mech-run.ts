// One mechanics-dossier run -> one JSON line on stdout (collected by plan-mech-batch.mjs).
// Usage (repo root): node $TSX --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.json \
//   CLAUDE_REVIEW/next-gen/simulations/plan-mech-run.ts <mech> <strategy> <seed> <hours> <active|casual>
import { mechRun, type Strategy, type Profile } from './plan-mech-lib';
const [mech = 'base', strategy = 'manager', seed = '0', hours = '100', profile = 'active'] = process.argv.slice(2);
const t0 = Date.now();
const r = mechRun({ mech, strategy: strategy as Strategy, seed: Number(seed), hours: Number(hours), profile: profile as Profile });
process.stdout.write('@@' + JSON.stringify({ ...r, ms: Date.now() - t0 }) + '\n');
