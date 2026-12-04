// Plan 02, Part A: title odds in Division 1 as a function of the club's senior strength S,
// for baseline and the proposed variants. Fast model: copies the engine's match formula
// (see plan-div1-lib.ts quickSeason) and the engine's Division 1 field (makeOpponents).
// It answers "what strength does a club need to win the league" independent of the autopilot.
//
// Run from repo root (no node_modules in this worktree; tsx from the RC checkout):
//   /home/user/fci-rc120/scripts/node_modules/.bin/tsx --tsconfig CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json \
//     CLAUDE_REVIEW/next-gen/simulations/plan-div1-curve.ts [seasonsPerPoint=4000] > CLAUDE_REVIEW/next-gen/simulations/out/plan-div1-curve.txt
import { DEFAULT_CONFIG } from '../../../artifacts/club-empire/game/config';
import { RivalPool, RIVALS_V2, RIVALS_V3, quickSeason, baselineField, mulberry, type RivalParams } from './plan-div1-lib';

const N = Number(process.argv[2] ?? 4000);
const c = DEFAULT_CONFIG;
const ladder = (growth: number) => c.divisionBase * Math.pow(c.divisionSteepness, c.divisions - 1) * growth;
const B1_BASE = ladder(c.opponentGrowthCap); // growth reaches the cap long before Division 1 (1.05^10 > 1.6)
const B1_V1 = ladder(1.35);
const STRENGTHS = [90, 100, 110, 115, 120, 125, 130, 140, 150, 160, 175];

type Res = { title: number; top2: number; last: number; sixth: number; pos: number; window?: number; titleInWindow?: number; titleOutWindow?: number; maxStreak: number };
function runField(S: number, kind: 'B0' | 'V1' | RivalParams, seed: number): Res {
  const r = mulberry(seed);
  let title = 0, top2 = 0, last = 0, sixth = 0, pos = 0, win = 0, tin = 0, tout = 0, streak = 0, maxStreak = 0;
  const pool = typeof kind === 'object' ? new RivalPool(kind, seed) : null;
  let prevTitle = false;
  for (let s = 0; s < N; s++) {
    let opps;
    let windowOpen = true;
    if (pool) { pool.step(prevTitle); windowOpen = !pool.peakActive; opps = pool.opponents(B1_BASE); }
    else opps = baselineField(kind === 'V1' ? B1_V1 : B1_BASE, S, r);
    const q = quickSeason(S, opps, r);
    const t = q.pos === 1;
    title += +t; top2 += +(q.pos <= 2); last += +(q.pos === 7); sixth += +(q.pos === 6); pos += q.pos;
    if (windowOpen) { win++; tin += +t; } else tout += +t;
    streak = t ? streak + 1 : 0; maxStreak = Math.max(maxStreak, streak);
    prevTitle = t;
  }
  return { title: title / N, top2: top2 / N, last: last / N, sixth: sixth / N, pos: pos / N, window: pool ? win / N : undefined, titleInWindow: pool ? tin / Math.max(1, win) : undefined, titleOutWindow: pool ? tout / Math.max(1, N - win) : undefined, maxStreak };
}

const pct = (x?: number) => x === undefined ? '   –  ' : (x * 100).toFixed(1).padStart(5) + '%';
console.log(`# plan-div1-curve  seasons/point=${N}  B1(baseline, growth cap ${c.opponentGrowthCap}) = ${B1_BASE.toFixed(1)}  B1(V1, cap 1.35) = ${B1_V1.toFixed(1)}`);
console.log('# S = club strength (clubStrength, top-11 seniors). RC autopilot plateau: S ~115 (02 summary T1), expert ~119-127 with extra income.');
for (const [name, kind] of [['B0 baseline', 'B0'], ['V1 cap 1.35', 'V1'], ['V2 rivaler', RIVALS_V2], ['V3 rivaler hård', RIVALS_V3]] as const) {
  console.log(`\n## ${name}`);
  console.log('   S | titel/sæson | top-2 | sidst (nedrykning) | nr. 6 (playoff) | snitplads | vindue-andel | titel i vindue | titel u. vindue | længste titelstime');
  for (const S of STRENGTHS) {
    const x = runField(S, kind as any, 1000 + S);
    console.log(`${String(S).padStart(4)} | ${pct(x.title).padStart(11)} | ${pct(x.top2)} | ${pct(x.last).padStart(18)} | ${pct(x.sixth).padStart(15)} | ${x.pos.toFixed(2).padStart(9)} | ${pct(x.window).padStart(12)} | ${pct(x.titleInWindow).padStart(14)} | ${pct(x.titleOutWindow).padStart(15)} | ${String(x.maxStreak).padStart(5)}`);
  }
}
