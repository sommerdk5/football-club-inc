import assert from 'node:assert/strict';
import { advance, parseSave, type Game } from './engine';
import { LEAGUE_CONFIG, migrateLeague, playMatchdays, validateLeague } from './league';
import { budgetVerdict, CAL_REF_MS, clone, clubWith, json, measureRelative, PERIOD, stripLeague } from './league/testSupport';

// Save-size and performance budget (T4, 05 §6). Node only: the iPhone is NOT measured here.
// Targets: whole save at 1000 active hours <= 160 KB (budget 130-150 KB), stress <= 220 KB
// (was 200 KB; the Ladder Playoff lets Development teams earn ladder seasons, so in the 60-team
// churn stress ~3x more teams carry a 40-season ladder history: 169 -> 207 KB. Tuple-encoded
// careers would save ~28-32 KB there; documented, not implemented: 09 §12),
// parse + migrate + validate <= 15 ms, one matchday <= 2 ms, an ordinary 1 s tick <= 1 ms of
// league overhead. Sizes are deterministic and asserted exactly against the targets.
//
// Timings (QA L1: the 60-team matchday measured 1.29 ms in one run and 1.978 ms in the next on
// the same machine, so a fixed threshold was flaky; the old 3x fail margin hid regressions).
// Method (testSupport measureRelative / budgetVerdict):
//  - warm-up of 10 runs per workload; 7 interleaved rounds of [calibration median, subject
//    median]; the verdict uses the median ratio subject/calibration x CAL_REF_MS ("normalised":
//    the time on the reference machine), so machine speed and load spikes cancel out;
//  - FAIL if normalised > target (tolerance 1.0: the target itself) or raw > 5 x target (hard
//    upper bound on any machine);
//  - a failed timing is measured again, up to 3 attempts, and the BEST attempt counts: noise
//    only ever makes a run slower, a real regression fails every attempt;
//  - self-test: the same method applied to the 60-team matchday run TWICE per call (a 2x
//    slowdown) must FAIL, so the check demonstrably still catches a real regression.

const KB = (s: string) => Buffer.byteLength(s, 'utf8') / 1024;
const log: string[] = [];
type Measured = { ms: number; normalised: number; cal: number };
/** Best of up to `attempts` relative measurements: stops at the first that meets the budget. */
function measured(fn: () => void, n: number, target: number, attempts = 3): Measured & { tries: number } {
  let best: Measured | null = null, tries = 0;
  for (; tries < attempts; ) {
    tries++;
    const t = measureRelative(fn, n);
    if (!best || t.normalised < best.normalised) best = t;
    if (budgetVerdict(best, target).ok) break;
  }
  return { ...best!, tries };
}
const timing = (label: string, t: Measured & { tries?: number }, target: number) => {
  const v = budgetVerdict(t, target, 1.0);
  log.push(`${label} ${t.normalised.toFixed(3)} ms normalised (raw ${t.ms.toFixed(3)} ms, calibration ${t.cal.toFixed(3)} ms${t.tries && t.tries > 1 ? `, best of ${t.tries}` : ''}; target ${target} ms${v.over ? ', OVER' : ''})`);
  assert.ok(v.ok, `${label}: ${v.why}`);
};

// 1. Typical league-rich club with Senior, played through the engine (1 matchday = 5 min).
const HOURS = [1, 100, 1000];
let g: Game = clubWith(91, [30, 45, 45, 60, 25], { senior: true });
let played = 0;
const sizes: string[] = [];
let at1000 = g;
const t0 = performance.now();
for (const h of HOURS) {
  const target = h * 12;
  while (played < target) { g = advance(g, PERIOD); played++; }
  const raw = json(g);
  sizes.push(`${h} h: save ${KB(raw).toFixed(1)} KB (ls ${KB(json(g.ls)).toFixed(1)} KB, without ls ${KB(json(stripLeague(g))).toFixed(1)} KB)`);
  at1000 = g;
}
const simSeconds = (performance.now() - t0) / 1000;
const raw1000 = json(at1000);
assert.equal(at1000.ls!.cal.md, 12_000, '12 000 youth matchdays in 1000 active hours');
assert.ok(KB(raw1000) <= 160, `1000 h save ${KB(raw1000).toFixed(1)} KB > 160 KB`);
assert.deepEqual(validateLeague(at1000.ls, at1000), []);

// 2. Stress: 40 and 60 youth teams (A-C ladder, the rest Development League), team churn
// every second season and 10 % player turnover per season (fills the alumni ring), 1000 h.
type Stress = { teams: number; g: Game; raw: string; ms: number };
function stress(perDept: number, seed: number): Stress {
  const size = [10, 15, 15, 20];
  let s: Game = clubWith(seed, [...size.map(n => n * perDept), 25], { senior: true });
  const full = clone(s);
  let nextId = s.nextId;
  const t0 = performance.now();
  for (let season = 0; season < 1200; season++) {
    // Player turnover: the weakest 10 % of every youth department leave, new players arrive.
    const x = { ...s, players: [...s.players] }; // league code never mutates players
    for (let d = 0; d < 4; d++) {
      const dept = x.players.filter(p => p.department === d).sort((a, b) => a.level - b.level || a.id - b.id);
      const gone = new Set(dept.slice(0, Math.ceil(dept.length / 10)).map(p => p.id));
      x.players = x.players.filter(p => !gone.has(p.id));
      for (const _ of gone) x.players.push({ id: nextId++, name: `Recruit ${nextId}`, nationality: 'ZZ', department: d, team: 0, level: dept[dept.length - 1].level });
    }
    x.nextId = nextId; x.ls = s.ls; s = x;
    if (season % 2 === 1) { // dissolve and recreate the last two teams of every youth department
      const cut = { ...s, teams: s.teams.map((n, d) => (d < 4 ? Math.max(1, n - 2) : n)) };
      s = { ...s, ls: playMatchdays(cut, 1) };
      s = { ...s, teams: full.teams, ls: playMatchdays({ ...s, teams: full.teams }, 9) };
    } else s = { ...s, ls: playMatchdays(s, 10) };
  }
  const ms = performance.now() - t0;
  assert.equal(s.ls!.cal.md, 12_000);
  assert.deepEqual(validateLeague(s.ls, s), []);
  const youthTeams = s.teams.slice(0, 4).reduce((a, b) => a + b, 0);
  assert.equal(youthTeams, perDept * 4);
  assert.ok(s.ls!.divs.length === youthTeams, `all ${youthTeams} youth teams play (${s.ls!.divs.length} groups)`);
  assert.ok(s.ls!.teams.length <= 1 + youthTeams + LEAGUE_CONFIG.dissolvedKeep + 4, `team list bounded (${s.ls!.teams.length})`);
  assert.ok((s.ls!.alu ?? []).length <= LEAGUE_CONFIG.alumniKeep, 'alumni bounded');
  const parts = Object.entries(s.ls!).map(([k, v]) => `${k} ${KB(json(v)).toFixed(1)}`).join(', ');
  assert.ok(KB(json(s.ls)) <= 220, `stress ls ${KB(json(s.ls)).toFixed(1)} KB > 220 KB (${parts})`);
  return { teams: youthTeams, g: s, raw: json(s), ms };
}
const stress40 = stress(10, 92), stress60 = stress(15, 93);
const s = stress60.g;

// 3. Timings (method: header). Normalised to the reference machine (CAL_REF_MS).
const T = (label: string, fn: () => void, n: number, target: number) => timing(label, measured(fn, n, target), target);
T('parse+migrate+validate (1000 h save)', () => parseSave(raw1000), 30, 15);
T('league part of load (migrate+validate)', () => migrateLeague(JSON.parse(raw1000), PERIOD), 30, 15);
T('one matchday (league-rich)', () => playMatchdays(at1000, 1), 60, 2);
T('one matchday (40 youth teams)', () => playMatchdays(stress40.g, 1), 40, 2);
T('one matchday (60 youth teams)', () => playMatchdays(s, 1), 40, 2);
T('parse+migrate+validate (60 teams, 1000 h)', () => parseSave(stress60.raw), 20, 15);
{
  // An ordinary 1 s tick: with and without the league (the league adds a sync check only).
  const quiet = advance(at1000, 1);
  const noLs = stripLeague(quiet);
  let best: Measured & { tries: number } = { ms: Infinity, normalised: Infinity, cal: 0, tries: 0 };
  let w = 0, wo = 0;
  for (let k = 0; k < 3 && best.normalised > 1; k++) {
    const a = measureRelative(() => advance(quiet, 1), 150), b = measureRelative(() => advance(noLs, 1), 150);
    const d = { ms: Math.max(0, a.ms - b.ms), normalised: Math.max(0, a.normalised - b.normalised), cal: a.cal, tries: k + 1 };
    if (d.normalised < best.normalised) { best = d; w = a.normalised; wo = b.normalised; }
  }
  timing(`1 s tick league overhead (tick ${w.toFixed(3)} vs ${wo.toFixed(3)} ms normalised)`, best, 1);
}
{
  // Self-test: a 2x slowdown of the 60-team matchday must fail the same budget, every attempt.
  const slow = measured(() => { playMatchdays(s, 1); playMatchdays(s, 1); }, 40, 2);
  const v = budgetVerdict(slow, 2, 1.0);
  log.push(`self-test: 60-team matchday x2 ${slow.normalised.toFixed(3)} ms normalised -> ${v.ok ? 'PASSED (method too lenient!)' : 'FAILS as it must'}`);
  assert.ok(!v.ok, 'the timing method must catch a 2x slowdown of the 60-team matchday');
}

console.log(`league-budget (Node ${process.version}, iPhone not measured; timings normalised to CAL_REF_MS ${CAL_REF_MS} ms):`);
for (const line of sizes) console.log(`  typical ${line}`);
for (const x of [stress40, stress60]) {
  const L = x.g.ls!;
  console.log(`  stress ${x.teams} youth teams, 1000 h: save ${KB(x.raw).toFixed(1)} KB (ls ${KB(json(L)).toFixed(1)} KB: careers ${KB(json(L.car ?? [])).toFixed(1)}, ` +
    `alumni ${KB(json(L.alu ?? [])).toFixed(1)}, teams ${KB(json(L.teams)).toFixed(1)}, groups ${KB(json(L.divs)).toFixed(1)}; without ls ${KB(json(stripLeague(x.g))).toFixed(1)} KB; ` +
    `${L.teams.length} team entries, ${x.g.players.length} players; 12 000 matchdays in ${(x.ms / 1000).toFixed(1)} s)`);
}
for (const line of log) console.log(`  ${line}`);
console.log(`  simulated 12 000 engine matchdays in ${simSeconds.toFixed(1)} s`);
