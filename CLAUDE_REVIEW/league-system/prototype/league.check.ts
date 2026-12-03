// Self-checks for the league prototype. Run from repo root:
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/prototype/league.check.ts --bundle --platform=node --outfile=/var/tmp/lc.cjs && node /var/tmp/lc.cjs
import assert from 'node:assert/strict';
import { createLeague, playMatchday, roundRobin, rounds, teamStrength, allocate, table, DEFAULT_LEAGUE_CONFIG, NEUTRAL_FACTORS, type ClubSnapshot, type LeagueConfig, type LeagueState } from './league';
import { createGame, advance } from '../../../artifacts/club-empire/game/engine';

const cfg = DEFAULT_LEAGUE_CONFIG;
// 1. Schedule: every pair meets exactly twice (home+away), every team once per round.
for (const n of [4, 6, 8, 10]) {
  const rr = roundRobin(n);
  assert.equal(rr.length, 2 * (n - 1));
  const meet = new Map<string, number>();
  for (const r of rr) {
    const seen = new Set<number>();
    for (const [a, b] of r) { assert.ok(!seen.has(a) && !seen.has(b)); seen.add(a); seen.add(b); meet.set(`${a}-${b}`, (meet.get(`${a}-${b}`) ?? 0) + 1); }
    assert.equal(seen.size, n);
  }
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b) assert.equal(meet.get(`${a}-${b}`), 1, `home ${a} v ${b} once`);
}
// 2. Strength formula.
assert.equal(teamStrength(cfg, 0, [1, 1, 1, 1], NEUTRAL_FACTORS), null, '4 children cannot field 5v5');
assert.equal(teamStrength(cfg, 0, [1, 1, 1, 1, 1], NEUTRAL_FACTORS), 1);
assert.equal(teamStrength(cfg, 0, [3, 3, 3, 3, 3, 1, 1], NEUTRAL_FACTORS), 3, 'top 5 of 7, capped rating 3');
assert.equal(teamStrength(cfg, 1, [3, 3, 3, 3, 3, 3, 3], NEUTRAL_FACTORS), null, 'youth plays 8v8');
assert.ok(Math.abs(teamStrength(cfg, 0, [1, 1, 1, 1, 1], { coachRatio: 9, pitch: 99, clubhouse: 99, equipmentRatio: 9 })! - 1.15 * 1.15) < 1e-9, 'boosts are capped');

const snap = (teams: ClubSnapshot['teams'], open = false): ClubSnapshot => ({ teams, factors: NEUTRAL_FACTORS, seniorLeagueOpen: open });
const five = (l = 1) => Array(5).fill(l);
// 3. First match on the first matchday with the starting 5 children; table sums are consistent.
let L = createLeague(1);
let lines = playMatchday(L, snap([{ dept: 0, index: 0, levels: five() }]));
assert.equal(lines.length, 1); assert.equal(lines[0].kind, 'league'); assert.equal(L.milestones['first-match'], 1);
for (let i = 1; i < rounds(cfg); i++) playMatchday(L, snap([{ dept: 0, index: 0, levels: five() }]));
assert.equal(L.season, 2, 'season ends after 2(n-1) matchdays');
assert.equal(L.teams['0:0'].history.length, 1);
const g0 = L.groups[0];
assert.ok(table(g0).every(r => r.p === 0));

// 4. Determinism + isolation from Game.rng.
function run(seed: number, c: LeagueConfig = cfg, n = 200) {
  const S = createLeague(seed, c);
  for (let i = 0; i < n; i++) playMatchday(S, snap([{ dept: 0, index: 0, levels: five(3) }, { dept: 0, index: 1, levels: five(2) }, { dept: 4, index: 0, levels: Array(11).fill(30) }], true));
  return S;
}
assert.equal(JSON.stringify(run(7)), JSON.stringify(run(7)), 'same seed -> identical league');
assert.notEqual(JSON.stringify(run(7)), JSON.stringify(run(8)));
const game = createGame(0); const rngBefore = game.rng;
run(0, cfg, 30);
assert.equal(game.rng, rngBefore, 'league never touches Game.rng');
assert.equal(JSON.stringify(advance(createGame(0), 600)), JSON.stringify(advance(createGame(0), 600)));

// 5. Forfeit: registered team that becomes short loses 0-3 and it counts in the table.
L = createLeague(3);
playMatchday(L, snap([{ dept: 0, index: 0, levels: five() }]));
lines = playMatchday(L, snap([{ dept: 0, index: 0, levels: [1, 1, 1] }]));
assert.equal(lines[0].kind, 'forfeit'); assert.equal(lines[0].gf, 0); assert.equal(lines[0].ga, 3);
assert.equal(L.teams['0:0'].stats.forfeits, 1);
const row = L.groups[0].slots.find(s => s.teamId)!.row; assert.equal(row.p, 2);

// 6. Senior short: forfeit vs pause.
for (const rule of ['forfeit', 'pause'] as const) {
  const S = createLeague(4, { ...cfg, seniorShortRule: rule });
  playMatchday(S, snap([{ dept: 4, index: 0, levels: Array(11).fill(20) }], true));
  const l2 = playMatchday(S, snap([{ dept: 4, index: 0, levels: Array(10).fill(20) }], true));
  assert.equal(l2[0].kind, rule === 'forfeit' ? 'forfeit' : 'postponed');
  const r = S.groups[0].slots.find(s => s.teamId)!.row;
  assert.equal(r.p, rule === 'forfeit' ? 2 : 1);
}

// 7. New team mid-season: friendly now, registered at next season in the bottom division.
L = createLeague(5);
playMatchday(L, snap([{ dept: 0, index: 0, levels: five() }]));
lines = playMatchday(L, snap([{ dept: 0, index: 0, levels: five() }, { dept: 0, index: 1, levels: five() }]));
assert.ok(lines.some(l => l.teamId === '0:1' && l.kind === 'friendly'));
assert.equal(L.teams['0:1'].registered, false);
for (let i = 2; i < rounds(cfg); i++) playMatchday(L, snap([{ dept: 0, index: 0, levels: five() }, { dept: 0, index: 1, levels: five() }]));
assert.equal(L.teams['0:1'].registered, true); assert.equal(L.teams['0:1'].division, 5);

// 8. Reserve-team rule: B can never share a non-bottom division with A; bottom division splits into groups.
function siblingsOk(S: LeagueState, max: number) {
  for (let d = 0; d < 5; d++) for (let div = 1; div < S.cfg.divisions[d]; div++)
    assert.ok(Object.values(S.teams).filter(t => t.registered && t.dept === d && t.division === div).length <= max);
  for (const g of S.groups) assert.ok(g.slots.filter(s => s.teamId).length <= S.cfg.maxClubPerGroup);
}
const many = () => snap([0, 1, 2, 3, 4, 5].map(i => ({ dept: 0, index: i, levels: five(3) })));
L = createLeague(9);
for (let i = 0; i < 14 * 40; i++) { playMatchday(L, many()); siblingsOk(L, 1); }
assert.ok(L.counters.blocked > 0, 'block rule exercised');
const allow = createLeague(9, { ...cfg, maxClubPerGroup: 4, maxClubPerDivision: 99 });
for (let i = 0; i < 14 * 20; i++) playMatchday(allow, many());
assert.ok(allow.counters.derbies > 0, 'allow rule produces derbies');

// 9. Allocation: best players go to the highest-division team.
L.teams['0:1'].division = 1; L.teams['0:0'].division = 4;
const al = allocate(L, 0, [{ id: 1, level: 1 }, { id: 2, level: 3 }, { id: 3, level: 2 }], 2, 2);
assert.deepEqual(al[1], [3, 2]); assert.deepEqual(al[0], [1]);

console.log('league prototype checks passed');
