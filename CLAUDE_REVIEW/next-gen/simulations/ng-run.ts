// One next-gen economy run -> JSON in out/.
// Usage (repo root): npx tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.json CLAUDE_REVIEW/next-gen/simulations/ng-run.ts <design> <strategy> <seed> <hours> <active|casual>
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ngRun, type Strategy, type Profile } from './ng-econ-lib';

const [design = 'base', strategy = 'manager', seedS = '0', hoursS = '100', profile = 'active'] = process.argv.slice(2);
const hours = Number(hoursS);
const checkpoints = [1, 2, 5, 10, 15, 25, 35, 50, 75, 100, 150, 200, 300, 500, 750, 1000].filter(h => h <= hours);
const t0 = Date.now();
const r = ngRun({ design, strategy: strategy as Strategy, seed: Number(seedS), hours, profile: profile as Profile, checkpoints });
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'out', 'runs');
mkdirSync(out, { recursive: true });
const { game, ...rest } = r;
void game;
const file = join(out, `${design}-${strategy}-${profile}-s${seedS}-h${hours}.json`);
writeFileSync(file, JSON.stringify({ ...rest, ms: Date.now() - t0 }));
console.log(`${design} ${strategy} ${profile} s${seedS} ${hours}h ${Date.now() - t0}ms div1=${r.firsts.div1?.toFixed(1) ?? '-'}`);
