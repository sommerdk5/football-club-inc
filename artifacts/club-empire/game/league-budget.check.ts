import assert from 'node:assert/strict';
import { advance, parseSave, type Game } from './engine';
import { LEAGUE_CONFIG, migrateLeague, playMatchdays, validateLeague } from './league';
import { clone, clubWith, json, PERIOD, stripLeague } from './league/testSupport';

// Save-size and performance budget (T4, 05 §6). Node only: the iPhone is NOT measured here.
// Targets: whole save at 1000 active hours <= 160 KB (budget 130-150 KB), stress <= 220 KB
// (was 200 KB; the Ladder Playoff lets Development teams earn ladder seasons, so in the 60-team
// churn stress ~3x more teams carry a 40-season ladder history: 169 -> 207 KB. Tuple-encoded
// careers would save ~28-32 KB there; documented, not implemented: 09 §12),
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

// 3. Timings.
timing('parse+migrate+validate (1000 h save)', time(() => parseSave(raw1000), 30), 15);
timing('league part of load (migrate+validate)', time(() => migrateLeague(JSON.parse(raw1000), PERIOD), 30), 15);
timing('one matchday (league-rich)', time(() => playMatchdays(at1000, 1), 200), 2);
timing('one matchday (40 youth teams)', time(() => playMatchdays(stress40.g, 1), 100), 2);
timing('one matchday (60 youth teams)', time(() => playMatchdays(s, 1), 100), 2);
timing('parse+migrate+validate (60 teams, 1000 h)', time(() => parseSave(stress60.raw), 20), 15);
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
for (const x of [stress40, stress60]) {
  const L = x.g.ls!;
  console.log(`  stress ${x.teams} youth teams, 1000 h: save ${KB(x.raw).toFixed(1)} KB (ls ${KB(json(L)).toFixed(1)} KB: careers ${KB(json(L.car ?? [])).toFixed(1)}, ` +
    `alumni ${KB(json(L.alu ?? [])).toFixed(1)}, teams ${KB(json(L.teams)).toFixed(1)}, groups ${KB(json(L.divs)).toFixed(1)}; without ls ${KB(json(stripLeague(x.g))).toFixed(1)} KB; ` +
    `${L.teams.length} team entries, ${x.g.players.length} players; 12 000 matchdays in ${(x.ms / 1000).toFixed(1)} s)`);
}
for (const line of log) console.log(`  ${line}`);
console.log(`  simulated 12 000 engine matchdays in ${simSeconds.toFixed(1)} s`);
