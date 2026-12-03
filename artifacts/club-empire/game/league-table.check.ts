import assert from 'node:assert/strict';
import type { Game } from './engine';
import {
  activeTeams, allocate, blockFingerprint, createLeague, LEAGUE_CONFIG, ladder, leagueOrder, NAME_BLOCKS, pairings, playMatchdays,
  poolClubName, poolSize, registeredIds, RESULT_FLAGS, rounds, SEASON_FLAGS, standings,
  type DivState, type LeagueConfig, type LeagueState,
} from './league';
import type { NameBlock } from './league/clubs';
import { clone, clubWith, invariants, PERIOD, playActive } from './league/testSupport';

// Table mechanics: fixtures, standings, promotion/relegation (1 up / 1 down, 2 up from the
// bottom), own teams never meet, allocation, configurable caps, the frozen name pool,
// registration only at season start, ladder endpoints and friendlies outside the table.

const cfg = LEAGUE_CONFIG;
const R = rounds(cfg);
assert.equal(R, 10, 'G3: 6 teams, double round robin = 10 matchdays');

// 1. Fixtures: every pair meets twice (once at each home), everyone plays every round.
{
  const n = cfg.teamsPerGroup, met = new Map<string, number>();
  for (let r = 0; r < R; r++) {
    const ps = pairings(n, r), seen = new Set<number>();
    assert.equal(ps.length, n / 2);
    for (const [h, a] of ps) {
      assert.ok(!seen.has(h) && !seen.has(a) && h !== a, 'one match per member per round');
      seen.add(h); seen.add(a);
      met.set(`${h}>${a}`, (met.get(`${h}>${a}`) ?? 0) + 1);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) assert.equal(met.get(`${i}>${j}`), 1, `${i} hosts ${j} once`);
}

// 2. Standings: points, goal difference, goals for, name (code units), member id.
{
  const ls = { seed: 1, pv: 1 } as unknown as LeagueState;
  const D: DivState = {
    d: 0, div: 5, grp: 0, m: [7, -1, -2, -3, -4, -5], r: [
      3, 0, 1, 9, 4, //   club: 9 pts, +5
      3, 0, 1, 8, 3, //   9 pts, +5, fewer goals
      3, 0, 1, 10, 5, //  9 pts, +5, most goals -> first
      2, 3, 0, 5, 5, //   9 pts, 0
      0, 0, 4, 0, 8,
      0, 1, 3, 2, 9,
    ],
  };
  const order = standings(ls, D, 'My Club');
  assert.deepEqual(order.slice(0, 4), [2, 0, 1, 3]);
  assert.deepEqual(order.slice(4), [5, 4], 'draw beats nothing');
  const tie: DivState = { ...D, m: [-1, -2, 7, -3, -4, -5], r: Array(30).fill(0) };
  const names = standings(ls, tie, 'Zzz Club').map(i => (tie.m[i] > 0 ? 'Zzz Club' : poolClubName(1, -tie.m[i] - 1)));
  assert.deepEqual(names, [...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)), 'name order by code units');
}

// 3. Ladder endpoints (G6) and pool stability (G9).
for (let d = 0; d < 4; d++) {
  assert.ok(Math.abs(ladder(cfg, d, 1) - cfg.juniorTop[d]) < 1e-12, `dept ${d}: division 1 = juniorTop`);
  assert.ok(Math.abs(ladder(cfg, d, cfg.divisions[d]) - cfg.juniorBottom[d]) < 1e-12, `dept ${d}: bottom = juniorBottom`);
  for (let div = 1; div < cfg.divisions[d]; div++) assert.ok(ladder(cfg, d, div) > ladder(cfg, d, div + 1));
}
const BLOCK_1_FINGERPRINT = 488551399;
assert.equal(blockFingerprint(0), BLOCK_1_FINGERPRINT, 'name block 1 is FROZEN: never edit, reorder or remove it');
assert.equal(poolSize(1), 120);
{
  const seeds = [1, 99, 123456789];
  const before = seeds.map(s => Array.from({ length: 120 }, (_, i) => poolClubName(s, i)));
  for (const names of before) assert.equal(new Set(names).size, 120, '120 distinct clubs per seed');
  // Appending a block (a future pv = 2) keeps every existing name and adds new indexes.
  (NAME_BLOCKS as NameBlock[]).push({ towns: ['Testmere', 'Probewick'], suffixes: ['Albion', 'City'], size: 4 });
  assert.equal(poolSize(2), 124);
  seeds.forEach((s, k) => assert.deepEqual(Array.from({ length: 120 }, (_, i) => poolClubName(s, i)), before[k], 'append-only'));
  assert.ok(/^(Testmere|Probewick) (Albion|City)$/.test(poolClubName(1, 121)));
  (NAME_BLOCKS as NameBlock[]).pop();
}

// 4. Allocation: best-first fills the first team; format-first fields both teams.
{
  const g = clubWith(31, [10, 0, 0, 0, 0], { level: (_d, i) => 1 + (i % 3) });
  const x = g;
  const teams = [{ id: 1 }, { id: 2 }] as never[];
  const bf = allocate(x, 0, teams, 'best-first', 5), ff = allocate(x, 0, teams, 'format-first', 5);
  assert.deepEqual([bf.get(1)!.length, bf.get(2)!.length], [10, 0]);
  assert.deepEqual([ff.get(1)!.length, ff.get(2)!.length], [5, 5]);
  const lv = (ps: { level: number }[]) => ps.map(p => p.level);
  assert.ok(Math.min(...lv(bf.get(1)!)) >= 1 && lv(bf.get(1)!).join() === [...lv(bf.get(1)!)].sort((a, b) => b - a).join(), 'best players first');
  assert.ok(Math.min(...lv(ff.get(1)!)) >= Math.max(...lv(ff.get(2)!)), 'A gets the best starting five');
}

// 5. Long runs: promotion/relegation rules, own teams never meet, caps (incl. configurable).
function run(label: string, c: LeagueConfig, counts: number[], seasons: number) {
  let g: Game = clubWith(40 + seasons, counts);
  g.ls = createLeague(g, PERIOD, c, false);
  let sharedAbove = 0, promotedFromBottom = 0, blocked = 0, movedDown = 0;
  for (let s = 0; s < seasons; s++) {
    g = { ...g, ls: playMatchdays(g, R, c) };
    const ls = g.ls!;
    const problems = invariants(g, c);
    assert.deepEqual(problems, [], `${label} season ${s}: ${problems.join('; ')}`);
    for (let d = 0; d < 4; d++) {
      const reg = activeTeams(ls, d).filter(t => registeredIds(ls).has(t.id));
      assert.ok(reg.length <= c.maxLeagueTeamsPerDept, `${label}: registered cap`);
      const per = new Map<number, number>();
      for (const D of ls.divs.filter(x => x.d === d)) per.set(D.div, (per.get(D.div) ?? 0) + 1);
      for (const [div, n] of per) {
        if (div < c.divisions[d]) assert.ok(n <= c.maxClubTeamsPerDivision, `${label}: ${n} club teams in dept ${d} div ${div}`);
        if (div < c.divisions[d] && n > 1) sharedAbove++;
      }
    }
  }
  for (const t of g.ls!.teams.filter(x => x.d < 4)) {
    for (let i = 0; i < t.hist.length; i++) {
      const [season, div, pos, , , , , , flags] = t.hist[i];
      const bottom = c.divisions[t.d], up = div === bottom ? c.promoteFromBottom : c.promote;
      if (pos <= up && div > 1) assert.ok(flags & (SEASON_FLAGS.promoted | SEASON_FLAGS.blocked), `${label}: pos ${pos} in div ${div} goes up or is blocked`);
      if (pos > up) assert.ok(!(flags & SEASON_FLAGS.promoted), `${label}: pos ${pos} never promoted`);
      if (pos > c.teamsPerGroup - c.relegate && div < bottom) assert.ok(flags & SEASON_FLAGS.relegated, `${label}: last place goes down`);
      if (div === bottom) assert.ok(!(flags & SEASON_FLAGS.relegated), 'no relegation from the bottom');
      if (pos === 2 && div === bottom && flags & SEASON_FLAGS.promoted) promotedFromBottom++;
      if (flags & SEASON_FLAGS.blocked) blocked++;
      if (flags & SEASON_FLAGS.movedDown) movedDown++;
      const next = t.hist[i + 1];
      if (!next || next[0] !== season + 1) continue;
      if (flags & SEASON_FLAGS.promoted) assert.equal(next[1], div - 1, `${label}: promoted = one division up`);
      else if (flags & SEASON_FLAGS.movedDown) assert.ok(next[1] > div, `${label}: moved down`);
      else if (flags & SEASON_FLAGS.relegated) assert.equal(next[1], div + 1, `${label}: relegated = one division down`);
      else assert.equal(next[1], div, `${label}: stays`);
    }
  }
  return { sharedAbove, promotedFromBottom, blocked, movedDown, g };
}
const base = run('default', cfg, [30, 45, 45, 60, 0], 40);
assert.ok(base.promotedFromBottom > 0, 'second place in the bottom division goes up');
const wide = { ...cfg, maxLeagueTeamsPerDept: 6, maxClubTeamsPerDivision: 2 };
const big = run('cap 6 / 2 per division', wide, [60, 90, 90, 120, 0], 40);
assert.ok(big.g.ls!.divs.filter(D => D.d === 0).length > 3, 'more than 3 league teams per department');
assert.ok(big.sharedAbove > 0, 'parallel club groups above the bottom division');
const ff = run('format-first', { ...cfg, allocation: 'format-first' as const }, [25, 30, 30, 50, 0], 20);
console.log(`league-table: default ${JSON.stringify({ blocked: base.blocked, movedDown: base.movedDown, up2: base.promotedFromBottom })}, ` +
  `cap6 ${JSON.stringify({ shared: big.sharedAbove, blocked: big.blocked })}, format-first groups ${ff.g.ls!.divs.length}`);

// 6. Registration only at season start; waiting teams play friendlies outside the table.
{
  let g = clubWith(51, [10, 0, 0, 0, 0], { level: () => 3 });
  g = playActive(g, 3); // mid-season
  const regBefore = registeredIds(g.ls!).size;
  g.players.push(...Array.from({ length: 10 }, (_, i) => ({ id: g.nextId + i, name: `New ${i}`, nationality: 'ZZ', department: 0, team: 1, level: 3 })));
  g.nextId += 10; g.teams[0] = 2;
  g = playActive(g, 1);
  const B = activeTeams(g.ls!, 0).find(t => t.s === 1)!;
  assert.ok(B && !registeredIds(g.ls!).has(B.id), 'a new team waits for the next season');
  assert.equal(registeredIds(g.ls!).size, regBefore);
  const fr = g.ls!.recent.filter(r => r[1] === B.id);
  assert.ok(fr.length === 1 && fr[0][5] & RESULT_FLAGS.friendly && fr[0][4] < 0, 'one friendly vs a named pool club');
  assert.deepEqual(B.tot, [0, 0, 0, 0, 0], 'friendlies are not league totals');
  assert.equal(B.fr[0], 1);
  assert.ok(!g.ls!.divs.some(D => D.m.includes(B.id)), 'not in any table');
  const left = R - g.ls!.cal.round;
  g = playActive(g, left);
  assert.ok(registeredIds(g.ls!).has(B.id), 'registered at the next season start');
  assert.equal(g.ls!.teams.find(t => t.id === B.id)!.fr[0], B.fr[0] + left, 'a friendly every matchday until then (the last one included)');
}

// 7. friendlyStrength (R3): matched opponents make friendlies competitive.
{
  const winRate = (c: LeagueConfig) => {
    let w = 0, n = 0;
    for (let seed = 0; seed < 20; seed++) {
      const g = clubWith(60 + seed, [20, 0, 0, 0, 0], { level: () => 3 });
      g.ls = createLeague(g, PERIOD, { ...c, maxLeagueTeamsPerDept: 1 }, false);
      const ls = playMatchdays(g, 20, { ...c, maxLeagueTeamsPerDept: 2 })!;
      for (const t of ls.teams) if (t.d === 0) { w += t.fr[1]; n += t.fr[0]; }
    }
    return { rate: w / Math.max(1, n), n };
  };
  const proto = winRate(cfg), matched = winRate({ ...cfg, friendlyStrength: 0.8 });
  assert.ok(proto.n > 100 && matched.n > 100, 'friendlies were played');
  assert.ok(matched.rate < proto.rate, `matched friendlies are harder (${matched.rate.toFixed(2)} < ${proto.rate.toFixed(2)})`);
  console.log(`league-table: friendly win rate prototype ${(proto.rate * 100).toFixed(0)} %, friendlyStrength 0.8 ${(matched.rate * 100).toFixed(0)} % (${matched.n} matches)`);
}

// 8. League order: registered teams by division, waiting teams after them.
{
  const g = base.g;
  for (let d = 0; d < 4; d++) {
    const order = leagueOrder(g.ls!, d), reg = registeredIds(g.ls!);
    const k = order.findIndex(t => !reg.has(t.id));
    if (k >= 0) assert.ok(order.slice(k).every(t => !reg.has(t.id)));
  }
}
