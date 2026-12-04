// Plan alder: runs the age-model matrices 4 at a time (from the repo root /home/user/fci-nextgen):
//   node CLAUDE_REVIEW/next-gen/simulations/plan-age-batch.mjs main|ablation|e1|centre|all
// Appends to out/plan-age-<matrix>.jsonl (delete first for a clean run). Uses tsx from the RC checkout.
import { spawn } from 'node:child_process';
const TSX = process.env.TSX ?? '/home/user/fci-rc120/scripts/node_modules/.bin/tsx';
const which = process.argv[2] ?? 'all';
const P = Number(process.env.PAR ?? 4);
const jobs = [];
const add = (file, model, strat, prof, seed, hours, centre = 'balanced') => jobs.push([model, strat, prof, String(seed), String(hours), centre, `plan-age-${file}.jsonl`]);
const seeds = [1, 2, 3];
if (which === 'main' || which === 'all') for (const s of seeds) for (const prof of ['free', 'casual', 'dolphin', 'whale']) {
  const hrs = prof === 'free' || prof === 'casual' ? 1000 : 250; // paid profiles: 250 h like plan 02's pay-gap gates
  add('main', 'BASE', 'BASE', prof, s, hrs);
  for (const st of ['AUTO', 'TF', 'SK', 'HK', 'BAL']) add('main', 'A', st, prof, s, hrs);
}
if (which === 'ablation' || which === 'all') for (const s of [1, 2, 3, 4]) for (const m of ['BASE', 'A_min', 'A_nostars', 'A_gen', 'A_nopos', 'A_nodecl', 'A_rc37', 'A_notg', 'A_strict', 'A_random', 'A_noneed', 'A_nocentre', 'A_nograd', 'A'])
  add('ablation', m, m === 'BASE' ? 'BASE' : 'AUTO', 'free', s, 250);
if (which === 'e1' || which === 'all') for (const s of seeds) { add('e1', 'BASE_e1', 'BASE', 'free', s, 250); for (const st of ['AUTO', 'TF', 'SK', 'HK', 'BAL']) add('e1', 'A_e1', st, 'free', s, 250); }
if (which === 'centre' || which === 'all') for (const s of seeds) {
  for (const c of ['none', 'balanced', 'heavy', 'dev']) add('centre', 'A', 'BAL', 'free', s, 250, c);
  add('centre', 'A', 'HK', 'free', s, 250, 'heavy');
  add('centre', 'A', 'BAL', 'whale', s, 250, 'heavy');
  add('centre', 'A', 'BAL', 'whale', s, 250, 'none');
  add('centre', 'A_coach', 'BAL', 'free', s, 250, 'balanced');
}
if (which === 'centre2') for (const s of seeds) {
  // Recommended ME-priced centre (0.5 ME x 1.6^(k-1)); free vs whale; balanced vs heavy.
  for (const c of ['meBal', 'meHeavy']) add('centre', 'A', 'BAL', 'free', s, 250, c);
  add('centre', 'A', 'BAL', 'whale', s, 250, 'meHeavy');
  add('centre', 'A', 'HK', 'free', s, 250, 'meHeavy');
}
let next = 0, running = 0; const t0 = Date.now();
function launch() {
  while (running < P && next < jobs.length) {
    const j = jobs[next++]; running++;
    const c = spawn(TSX, ['--tsconfig', 'CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json', 'CLAUDE_REVIEW/next-gen/simulations/plan-age-runs.ts', 'job', ...j], { stdio: ['ignore', 'inherit', 'inherit'] });
    c.on('exit', () => { running--; if (next >= jobs.length && running === 0) console.log(`done ${jobs.length} jobs in ${(Date.now() - t0) / 1000}s`); launch(); });
  }
}
console.log(`${jobs.length} jobs`); launch();
