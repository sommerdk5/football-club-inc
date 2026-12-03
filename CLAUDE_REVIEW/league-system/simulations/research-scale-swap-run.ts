// R3b: one simulation run (swap rules) (engine economy + research copy of the league prototype).
// Usage (repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-scale-swap-run.ts --bundle --platform=node --outfile=/var/tmp/fci-r3/swap-run.cjs
//   node /var/tmp/fci-r3/swap-run.cjs <strategy> <active|sporadic> <seed> <maxMinutes> <rule>
// rule: see RULES in research-scale-swap-lib.ts (none strength entry playoff playoffcd playoffbot merit meritHalf capPlayoff c1letter c1merit c1meritHalf combo)
// Writes CLAUDE_REVIEW/league-system/simulations/research-scale-swap-out/run-<strategy>-<profile>-s<seed>-<rule>-<minutes>.json
import { writeFileSync, mkdirSync } from 'node:fs';
import { runScale, RULES } from './research-scale-swap-lib';
import type { StrategyKey, Profile } from './engine-lib';

const [strategy = 'balanced', profile = 'active', seed = '0', minutes = '6000', rule = 'none'] = process.argv.slice(2);
if (!RULES[rule]) throw new Error(`unknown rule ${rule}`);
const res = runScale(strategy as StrategyKey, profile as Profile, Number(seed), Number(minutes), rule);
const dir = 'CLAUDE_REVIEW/league-system/simulations/research-scale-swap-out';
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/run-${strategy}-${profile}-s${seed}-${rule}-${minutes}.json`, JSON.stringify(res));
const last = res.checkpoints[res.checkpoints.length - 1];
const c = last.counters;
console.log(`${strategy} ${profile} s${seed} ${rule} ${minutes}: ${res.wallSeconds.toFixed(1)}s; ${last.divisions}; swaps ${c.swaps} flicker ${c.flicker} playoffs ${c.playoffs}/${c.playoffDevWins}; titles A/BC/dev ${c.titlesA}/${c.titlesBC}/${c.titlesDev}; blocked ${c.blocked} (champions ${c.blockedChampions}); cap conflicts ${c.capConflicts} sibling-down ${c.capSwaps} cap-flicker ${c.capFlicker} club-playoffs ${c.capPlayoffs}/${c.capPlayoffUpsets} letter-changes ${c.letterChanges}; W/O main/dev ${c.forfeitsMain}/${c.forfeitsDev}; rows raw ${last.rawRows.max} col ${last.collapsedRows.max}`);
