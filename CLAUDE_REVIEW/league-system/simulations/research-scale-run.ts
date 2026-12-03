// R3: one simulation run (engine economy + research copy of the league prototype).
// Usage (repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-scale-run.ts --bundle --platform=node --outfile=/var/tmp/fci-r3/run.cjs
//   node /var/tmp/fci-r3/run.cjs <strategy> <active|sporadic> <seed> <maxMinutes> <rule>
// rule: see RULES in research-scale-lib.ts (cap3 nocap par div2 devbottom dev devff dev2ff cap3ff)
// Writes CLAUDE_REVIEW/league-system/simulations/research-scale-out/run-<strategy>-<profile>-s<seed>-<rule>-<minutes>.json
import { writeFileSync, mkdirSync } from 'node:fs';
import { runScale, RULES } from './research-scale-lib';
import type { StrategyKey, Profile } from './engine-lib';

const [strategy = 'balanced', profile = 'active', seed = '0', minutes = '6000', rule = 'dev'] = process.argv.slice(2);
if (!RULES[rule]) throw new Error(`unknown rule ${rule}`);
const res = runScale(strategy as StrategyKey, profile as Profile, Number(seed), Number(minutes), rule);
const dir = 'CLAUDE_REVIEW/league-system/simulations/research-scale-out';
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/run-${strategy}-${profile}-s${seed}-${rule}-${minutes}.json`, JSON.stringify(res));
const last = res.checkpoints[res.checkpoints.length - 1];
const c = last.counters;
console.log(`${strategy} ${profile} s${seed} ${rule} ${minutes}: ${res.wallSeconds.toFixed(1)}s; ${last.divisions}; titles A/BC/dev ${c.titlesA}/${c.titlesBC}/${c.titlesDev}; blocked ${c.blocked}; W/O main/dev ${c.forfeitsMain}/${c.forfeitsDev}; rows raw ${last.rawRows.max} col ${last.collapsedRows.max}`);
