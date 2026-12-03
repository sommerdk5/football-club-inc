import assert from 'node:assert/strict';
import type { Game } from './engine';
import {
  activeTeams, allocate, blockFingerprint, createLeague, divisionCap, groupPoolStrength, LEAGUE_CONFIG, ladder, leagueOrder, NAME_BLOCKS, pairings, playMatchdays,
  poolClubName, poolSize, registeredIds, RESULT_FLAGS, rounds, SEASON_EVENT, SEASON_FLAGS, seasonHonours, standings, TROPHY_KIND,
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
  let sharedAbove = 0, promotedFromBottom = 0, blocked = 0, movedDown = 0, devSeasons = 0, devWins = 0;
  for (let s = 0; s < seasons; s++) {
    g = { ...g, ls: playMatchdays(g, R, c) };
    const ls = g.ls!;
    const problems = invariants(g, c);
    assert.deepEqual(problems, [], `${label} season ${s}: ${problems.join('; ')}`);
    for (let d = 0; d < 4; d++) {
      const reg = activeTeams(ls, d).filter(t => registeredIds(ls).has(t.id));
      assert.ok(reg.filter(t => t.t !== 1).length <= c.maxLeagueTeamsPerDept, `${label}: ladder teams`);
      if (c.developmentLeague && c.allocation === 'format-first') assert.equal(reg.length, activeTeams(ls, d).length, `${label}: every team with a side plays (no cap)`);
      const per = new Map<number, number>();
      for (const D of ls.divs.filter(x => x.d === d)) per.set(D.div, (per.get(D.div) ?? 0) + 1);
      for (const [div, n] of per) {
        assert.ok(n <= divisionCap(c, d, div), `${label}: ${n} club teams in dept ${d} div ${div}`);
        if (div >= 1 && div < c.divisions[d] && n > 1) sharedAbove++;
      }
      // Letters follow the standing: A is the highest-placed ladder team.
      const ladderRegs = reg.filter(t => t.t !== 1).sort((a, b) => a.s - b.s);
      for (let i = 1; i < ladderRegs.length; i++) assert.ok(ladderRegs[i - 1].div <= ladderRegs[i].div, `${label}: letters by division`);
      for (const t of activeTeams(ls, d)) if (t.t === 1) assert.ok(t.s >= c.maxLeagueTeamsPerDept, `${label}: D+ are Development teams`);
    }
  }
  for (const t of g.ls!.teams.filter(x => x.d < 4)) {
    for (let i = 0; i < t.hist.length; i++) {
      const [season, div, pos, , , , , , flags] = t.hist[i];
      if (div === 0) {
        devSeasons++;
        assert.ok(!(flags & (SEASON_FLAGS.promoted | SEASON_FLAGS.relegated | SEASON_FLAGS.champion)), `${label}: no promotion/relegation/title in the Development League`);
        assert.equal(!!(flags & SEASON_FLAGS.devGroupWin), pos === 1, `${label}: group win = first place`);
        if (pos === 1) devWins++;
        continue;
      }
      const bottom = c.divisions[t.d], up = div === bottom ? c.promoteFromBottom : c.promote;
      if (pos <= up && div > 1) assert.ok(flags & (SEASON_FLAGS.promoted | SEASON_FLAGS.blocked), `${label}: pos ${pos} in div ${div} goes up or is blocked`);
      if (pos > up) assert.ok(!(flags & SEASON_FLAGS.promoted), `${label}: pos ${pos} never promoted`);
      if (pos > c.teamsPerGroup - c.relegate && div < bottom) assert.ok(flags & SEASON_FLAGS.relegated, `${label}: last place goes down`);
      if (div === bottom) assert.ok(!(flags & SEASON_FLAGS.relegated), 'no relegation from the bottom');
      if (pos === 2 && div === bottom && flags & SEASON_FLAGS.promoted) promotedFromBottom++;
      if (flags & SEASON_FLAGS.blocked) blocked++;
      if (flags & SEASON_FLAGS.movedDown) movedDown++;
      const next = t.hist[i + 1];
      if (!next || next[0] !== season + 1 || next[1] === 0) continue;
      if (flags & SEASON_FLAGS.promoted) assert.equal(next[1], div - 1, `${label}: promoted = one division up`);
      else if (flags & SEASON_FLAGS.movedDown) assert.ok(next[1] > div, `${label}: moved down`);
      else if (flags & SEASON_FLAGS.relegated) assert.equal(next[1], div + 1, `${label}: relegated = one division down`);
      else assert.equal(next[1], div, `${label}: stays`);
    }
    if (t.dw) assert.equal(t.dw, g.ls!.arc.tro.filter(x => x[0] === t.id && x[1] === TROPHY_KIND.devGroup).reduce((n, x) => n + x[4], 0), 'group wins archived');
  }
  // Blocked/moved-down seasons are recorded as season events with the sibling (honest UI).
  const ev = g.ls!.sev ?? [];
  for (const e of ev) if (e[1] === SEASON_EVENT.blocked || e[1] === SEASON_EVENT.movedDown) assert.ok(e[5] > 0 && e[5] !== e[2], 'blocked by another own team');
  return { sharedAbove, promotedFromBottom, blocked, movedDown, devSeasons, devWins, g };
}
const base = run('default', cfg, [30, 45, 45, 60, 0], 40);
const wide = { ...cfg, maxLeagueTeamsPerDept: 6, maxClubTeamsPerDivision: 2 };
const big = run('6 ladder teams / 2 per division', wide, [60, 90, 90, 120, 0], 40);
assert.ok(big.g.ls!.divs.filter(D => D.d === 0 && D.div > 0).length > 3, 'more than 3 ladder teams per department (configurable)');
assert.ok(big.sharedAbove > 0, 'parallel club groups above the bottom division');
const reserve = run('reserve rule (1 per division)', { ...cfg, maxClubTeamsPerDivision: 1 }, [30, 45, 45, 60, 0], 40);
assert.ok(reserve.blocked > 0 && reserve.movedDown >= 0, 'reserve rule blocks some promotions');
const dev = run('development (8 teams per department)', cfg, [80, 120, 120, 160, 0], 30);
assert.ok(dev.devSeasons > 0 && dev.devWins > 0, 'Development seasons and group wins');
const bestFirst = run('best-first', { ...cfg, allocation: 'best-first' as const }, [25, 30, 30, 50, 0], 20);
{ // G4: the bottom division promotes two (synthetic second place).
  const g = clubWith(78, [10, 0, 0, 0, 0], { level: () => 3 });
  const ls = clone(g.ls!);
  const D = ls.divs[0], id = D.m.find(x => x > 0)!;
  let k = 0;
  D.r = D.m.flatMap(x => (x > 0 ? [8, 0, 1, 30, 5] : k++ === 0 ? [9, 0, 0, 40, 0] : [1, 0, 8, 5, 30]));
  ls.cal.round = R - 1;
  const after = playMatchdays({ ...g, ls } as Game, 1)!;
  const t = after.teams.find(x => x.id === id)!;
  assert.equal(t.hist.at(-1)![2], 2, 'second');
  assert.ok(t.hist.at(-1)![8] & SEASON_FLAGS.promoted, 'second place in the bottom division goes up');
  assert.equal(t.div, cfg.divisions[0] - 1);
}
console.log(`league-table: default ${JSON.stringify({ blocked: base.blocked, movedDown: base.movedDown, up2: base.promotedFromBottom })}, ` +
  `6/2 ${JSON.stringify({ shared: big.sharedAbove, blocked: big.blocked })}, reserve ${JSON.stringify({ blocked: reserve.blocked, movedDown: reserve.movedDown })}, ` +
  `development ${JSON.stringify({ seasons: dev.devSeasons, groupWins: dev.devWins, rate: +(dev.devWins / Math.max(1, dev.devSeasons)).toFixed(2) })}, best-first groups ${bestFirst.g.ls!.divs.length}`);

// 5b. Development League details: matched opponents, no records, no ladder results ring.
{
  const ls = dev.g.ls!;
  const devGroups = ls.divs.filter(D => D.div === 0);
  assert.ok(devGroups.length >= 4 * 5, 'D+ of every department play');
  for (const D of devGroups) assert.ok(D.ref! >= 1, 'reference strength stored');
  const devIds = new Set(ls.teams.filter(t => t.t === 1).map(t => t.id));
  const devKeys = new Set((ls.dr ?? []).map(r => `${r[0]}/${r[1]}`));
  assert.ok(ls.recent.every(r => !devKeys.has(`${r[0]}/${r[1]}`)), 'Development results are not in the ladder ring');
  assert.ok((ls.dsm ?? []).length > 0, 'Development summaries per department');
  assert.ok((ls.dr ?? []).length > 0 && ls.dr!.every(r => r[4] < 0), 'Development results with their score, vs pool clubs');
  const lastMd = Math.max(...ls.dr!.map(r => r[0]));
  for (const sm of ls.dsm!.filter(x => x[0] === lastMd && x.length === 8)) {
    const rs = ls.dr!.filter(r => r[0] === lastMd && ls.teams.find(t => t.id === r[1])!.d === sm[1]);
    if (rs.length === sm[2] + sm[3] + sm[4]) assert.deepEqual([sm[6], sm[7]], [rs.reduce((n, r) => n + r[2], 0), rs.reduce((n, r) => n + r[3], 0)], 'summary goals = sum of results');
  }
  for (const R of ls.rec) for (const k of ['bigWin', 'bigLoss', 'winStreak', 'unbeaten', 'seasonPts', 'seasonGoals'] as const) {
    const x = R[k];
    if (x.length) assert.ok(!devIds.has(x[1]) || ls.teams.find(t => t.id === x[1])!.hist.some(h => h[1] > 0), `record ${k} from a ladder season`);
  }
  // Opponents are matched: a Development group's pool clubs are around the team's strength.
  const D = devGroups[0];
  const pool = D.m.filter(x => x < 0).map(x => groupPoolStrength(cfg, ls.seed, D, -x - 1, ls.cal.season));
  const mid = [...pool].sort((a, b) => a - b)[2];
  assert.ok(mid > (D.ref! / 1000) * 0.6 && mid < (D.ref! / 1000) * 1.6, 'matched opponents');
}

// 5c. A2: sporting outcome beats the letter. A (Division 1) goes down, B wins Division 2:
// B takes the Division 1 place and becomes "A". capPriority 'merit' (default, owner): if A
// stays up instead, B still goes up (it earned it) and A yields one division. 'letter' (old
// rule): A keeps the place and B is blocked. Both are recorded with the reason.
function twoTeams(aLast: boolean, c: LeagueConfig = cfg, bothUp = false) {
  const g = clubWith(77, [bothUp ? 30 : 20, 0, 0, 0, 0], { level: () => 3 });
  const ls = clone(g.ls!);
  const [A, B, C] = activeTeams(ls, 0).sort((x, y) => x.s - y.s);
  const DA = ls.divs.find(D => D.m.includes(A.id))!, DB = ls.divs.find(D => D.m.includes(B.id))!;
  A.div = DA.div = bothUp ? 2 : 1; B.div = DB.div = 2; DA.grp = 0; DB.grp = bothUp ? 1 : 0;
  const rows = (D: DivState, own: number[], other: number[]) => { D.r = D.m.flatMap(x => (x > 0 ? own : other)); };
  if (bothUp) {
    rows(DA, [8, 1, 0, 30, 5], [3, 0, 6, 10, 20]);
    rows(DB, [9, 0, 0, 40, 0], [3, 0, 6, 10, 20]);
    const DC = ls.divs.find(D => D.m.includes(C.id))!;
    C.div = DC.div = c.divisions[0]; rows(DC, [0, 0, 9, 0, 30], [5, 0, 4, 20, 10]);
  } else {
    rows(DA, aLast ? [0, 0, 9, 0, 40] : [5, 0, 4, 20, 20], aLast ? [5, 0, 4, 20, 10] : [4, 0, 5, 15, 15]);
    rows(DB, [9, 0, 0, 40, 0], [3, 0, 6, 10, 20]);
  }
  ls.cal.round = R - 1;
  return { g: { ...g, ls } as Game, A: A.id, B: B.id };
}
{
  const { g, A, B } = twoTeams(true);
  const after = playMatchdays(g, 1)!;
  const a = after.teams.find(t => t.id === A)!, b = after.teams.find(t => t.id === B)!;
  assert.deepEqual([b.div, a.div], [1, 2], 'B goes up, A goes down');
  assert.deepEqual([b.s, a.s], [0, 1], 'letters follow the standing: B is now "A"');
  assert.ok((after.sev ?? []).some(e => e[1] === SEASON_EVENT.relabel && e[2] === B && e[4] === 1 && e[5] === 0), 'letter change recorded');
  assert.ok(a.hist.at(-1)![8] & SEASON_FLAGS.relegated && b.hist.at(-1)![8] & SEASON_FLAGS.promoted, 'histories stay with the teams');
}
{ // merit (default): B earned Division 1, A only stayed -> A yields.
  const { g, A, B } = twoTeams(false);
  const after = playMatchdays(g, 1)!;
  const a = after.teams.find(t => t.id === A)!, b = after.teams.find(t => t.id === B)!;
  assert.deepEqual([b.div, a.div], [1, 2], 'merit: B goes up, A yields its Division 1 place');
  assert.ok(b.hist.at(-1)![8] & SEASON_FLAGS.promoted, 'B promoted');
  assert.ok(a.hist.at(-1)![8] & SEASON_FLAGS.movedDown && !(a.hist.at(-1)![8] & SEASON_FLAGS.relegated), 'A moved down (not relegated)');
  assert.ok((after.sev ?? []).some(e => e[1] === SEASON_EVENT.movedDown && e[2] === A && e[4] === 2 && e[5] === B), 'moved-down event with reason (B earned the place)');
}
{ // letter (old rule): A keeps the place, B is blocked.
  const letter = { ...cfg, capPriority: 'letter' as const };
  const { g, A, B } = twoTeams(false, letter);
  const after = playMatchdays(g, 1, letter)!;
  const a = after.teams.find(t => t.id === A)!, b = after.teams.find(t => t.id === B)!;
  assert.deepEqual([a.div, b.div], [1, 2], 'letter: A stays up, B cannot join it in Division 1');
  assert.ok(b.hist.at(-1)![8] & SEASON_FLAGS.blocked, 'B blocked');
  assert.ok((after.sev ?? []).some(e => e[1] === SEASON_EVENT.blocked && e[2] === B && e[4] === 1 && e[5] === A), 'blocked event with reason (A holds the place)');
}
{ // Unavoidable block under merit: A and B both win parallel Division 2 groups. The better
  // record (position, then points) goes up; the other is "Champions - promotion blocked".
  const { g, A, B } = twoTeams(false, cfg, true);
  const after = playMatchdays(g, 1)!;
  const a = after.teams.find(t => t.id === A)!, b = after.teams.find(t => t.id === B)!;
  assert.deepEqual([b.div, a.div], [1, 2], 'more points goes up');
  const f = a.hist.at(-1)![8];
  assert.ok(f & SEASON_FLAGS.champion && f & SEASON_FLAGS.blocked && !(f & SEASON_FLAGS.promoted), 'champion, blocked');
  assert.ok(seasonHonours(a).some(h => h.key === 'champions-blocked' && h.text === 'Champions \u2013 promotion blocked'), 'honour');
  assert.ok((after.sev ?? []).some(e => e[1] === SEASON_EVENT.blocked && e[2] === A && e[4] === 1 && e[5] === B), 'blocked event names the team that took the place');
}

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

// 7. friendlyStrength (R3, A6): matched opponents make friendlies competitive.
{
  const winRate = (c: LeagueConfig) => {
    let w = 0, n = 0;
    for (let seed = 0; seed < 20; seed++) {
      let g = clubWith(60 + seed, [10, 0, 0, 0, 0], { level: () => 3 });
      g.ls = createLeague(g, PERIOD, c, false);
      g = { ...g, players: [...g.players, ...Array.from({ length: 10 }, (_, i) => ({ id: g.nextId + i, name: `New ${i}`, nationality: 'ZZ', department: 0, team: 1, level: 3 }))], teams: [2, 0, 0, 0, 0] };
      const ls = playMatchdays(g, R - 1, c)!; // the new team waits for the next season
      for (const t of ls.teams) if (t.d === 0) { w += t.fr[1]; n += t.fr[0]; }
    }
    return { rate: w / Math.max(1, n), n };
  };
  const proto = winRate({ ...cfg, friendlyStrength: null }), matched = winRate(cfg);
  assert.equal(cfg.friendlyStrength, 0.8);
  assert.ok(proto.n > 100 && matched.n > 100, 'friendlies were played');
  assert.ok(matched.rate < proto.rate, `matched friendlies are harder (${matched.rate.toFixed(2)} < ${proto.rate.toFixed(2)})`);
  console.log(`league-table: friendly win rate prototype ${(proto.rate * 100).toFixed(0)} %, friendlyStrength 0.8 ${(matched.rate * 100).toFixed(0)} % (${matched.n} matches)`);
}

// 8. League order: registered teams first (ladder by division, then Development), waiting teams after them.
{
  const g = base.g;
  for (let d = 0; d < 4; d++) {
    const order = leagueOrder(g.ls!, d), reg = registeredIds(g.ls!);
    const k = order.findIndex(t => !reg.has(t.id));
    if (k >= 0) assert.ok(order.slice(k).every(t => !reg.has(t.id)));
  }
}
