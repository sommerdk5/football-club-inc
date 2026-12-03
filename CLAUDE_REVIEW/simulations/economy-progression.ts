// Usage (from repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/economy-progression.ts --bundle --platform=node --outfile=CLAUDE_REVIEW/simulations/economy-out/progression.cjs --log-level=warning
//   node CLAUDE_REVIEW/simulations/economy-out/progression.cjs <policy> <seed> <hours> <active|casual> [patch]
// Writes CLAUDE_REVIEW/simulations/economy-out/prog-<policy>-<profile>-s<seed>[-<patch>].json
import { writeFileSync, mkdirSync } from 'node:fs';
import { run, type PolicyName, type Profile } from './economy-lib';
import { PATCHES } from './economy-patches';

const [policy = 'manager', seedS = '0', hoursS = '100', profile = 'active', patch = ''] = process.argv.slice(2);
const checkpoints = [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 300, 500, 750, 1000].filter(h => h <= Number(hoursS));
const t0 = Date.now();
const r = run({ policy: policy as PolicyName, seed: Number(seedS), hours: Number(hoursS), checkpoints, profile: profile as Profile, configPatch: patch ? PATCHES[patch] : undefined, hourlyRows: true });
const out = 'CLAUDE_REVIEW/simulations/economy-out';
mkdirSync(out, { recursive: true });
const file = `${out}/prog-${policy}-${profile}-s${seedS}${patch ? '-' + patch : ''}.json`;
writeFileSync(file, JSON.stringify({ policy, seed: Number(seedS), hours: Number(hoursS), profile, patch, ms: Date.now() - t0, firsts: r.firsts, rows: r.rows, hourly: r.hourly, packs: r.ctx.packs, packCash: r.ctx.packCash }, null, 1));
console.log(file, `${Date.now() - t0} ms`, r.firsts);
