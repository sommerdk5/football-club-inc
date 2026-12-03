import assert from 'node:assert/strict';
import { advance, parseSave, type Game } from './engine';
import { LEAGUE_CONFIG, migrateLeague, playMatchdays, validateLeague } from './league';
import { clone, clubWith, json, PERIOD, stripLeague } from './league/testSupport';

// Save-size and performance budget (T4, 05 §6). Node only: the iPhone is NOT measured here.
// Targets: whole save at 1000 active hours <= 160 KB (budget 130-150 KB), stress <= 200 KB,
// parse + migrate + validate <= 15 ms, one matchday <= 2 ms, an ordinary 1 s tick <= 1 ms of
// league overhead. Sizes are deterministic and asserted exactly against the targets; timings
// fail only beyond 3x the target (shared CI machines) and are logged against the target.

const KB = (s: string) => Buffer.byteLength(s, 'utf8') / 1024;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
function time(fn: () => void, n: number): number {
  for (let i = 0; i < 3; i++) fn();
  const xs: number[] = [];
  for (let i = 0; i < n; i++) { const t = performance.now(); fn(); xs.push(performance.now() - t); }
  return median(xs);
}
const log: string[] = [];
const timing = (label: string, ms: number, target: number) => {
  log.push(`${label} ${ms.toFixed(3)} ms (target ${target} ms${ms > target ? ', OVER' : ''})`);
  assert.ok(ms <= target * 3, `${label}: ${ms.toFixed(2)} ms is far beyond ${target} ms`);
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

// 2. Stress: 6 league teams per department, 2 per division, team churn every season.
const stressCfg = { ...LEAGUE_CONFIG, maxLeagueTeamsPerDept: 6, maxClubTeamsPerDivision: 2 };
let s: Game = clubWith(92, [70, 105, 105, 140, 25], { senior: true });
const full = clone(s);
for (let season = 0; season < 1200; season++) {
  if (season % 2 === 1) { // dissolve and recreate the last teams of every youth department
    const x = clone(s);
    x.teams = x.teams.map((n, d) => (d < 4 ? Math.max(1, n - 2) : n));
    x.ls = s.ls;
    s = { ...x, ls: playMatchdays(x, 1, stressCfg) };
    s = { ...s, teams: full.teams, ls: playMatchdays({ ...s, teams: full.teams }, 9, stressCfg) };
  } else s = { ...s, ls: playMatchdays(s, 10, stressCfg) };
}
const stressRaw = json(s);
assert.equal(s.ls!.cal.md, 12_000);
assert.deepEqual(validateLeague(s.ls, s, stressCfg), []);
assert.ok(KB(stressRaw) <= 200, `stress save ${KB(stressRaw).toFixed(1)} KB > 200 KB`);
const stressTeams = s.ls!.teams.length;
assert.ok(stressTeams <= 1 + 4 * 7 + LEAGUE_CONFIG.dissolvedKeep + 4, `team list bounded (${stressTeams})`);

// 3. Timings.
timing('parse+migrate+validate (1000 h save)', time(() => parseSave(raw1000), 30), 15);
timing('league part of load (migrate+validate)', time(() => migrateLeague(JSON.parse(raw1000), PERIOD), 30), 15);
timing('one matchday (league-rich)', time(() => playMatchdays(at1000, 1), 200), 2);
timing('one matchday (stress, 6 teams/dept)', time(() => playMatchdays(s, 1, stressCfg), 200), 2);
{
  // An ordinary 1 s tick: with and without the league (the league adds a sync check only).
  const quiet = advance(at1000, 1);
  const withLs = time(() => advance(quiet, 1), 300);
  const noLs = stripLeague(quiet);
  const without = time(() => advance(noLs, 1), 300);
  timing(`1 s tick league overhead (tick ${withLs.toFixed(3)} vs ${without.toFixed(3)} ms)`, Math.max(0, withLs - without), 1);
}

console.log(`league-budget (Node ${process.version}, iPhone not measured):`);
for (const line of sizes) console.log(`  typical ${line}`);
console.log(`  stress 1000 h: save ${KB(stressRaw).toFixed(1)} KB (ls ${KB(json(s.ls)).toFixed(1)} KB, ${stressTeams} team entries)`);
for (const line of log) console.log(`  ${line}`);
console.log(`  simulated 12 000 engine matchdays in ${simSeconds.toFixed(1)} s`);
