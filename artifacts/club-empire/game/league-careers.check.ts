import assert from 'node:assert/strict';
import { advance, parseSave, type Game } from './engine';
import {
  careerTotals, createLeague, isHomegrown, LEAGUE_CONFIG, pathMask, playMatchdays, seasonTopScorer, teamAmbition, registeredIds, activeTeams,
  clubFirsts, TROPHY_KIND,
} from './league';
import { clone, clubWith, json, PERIOD, playActive } from './league/testSupport';

// Player careers (A12/C1 homegrown path, C4 Top Scorer of the Season), alumni, and the
// "ambition" view model. Careers change only on matchdays, use the league RNG and are
// honest about players that existed before the league tracked them.

const cfg = LEAGUE_CONFIG;
const R = 10;

// 1. New club vs migrated save: nothing invented.
{
  const old = clubWith(1, [20, 30, 30, 40, 0]);
  assert.equal(old.ls!.car!.length, old.players.length, 'one career per player');
  assert.ok(old.ls!.car!.every(c => c.o === 1), 'pre-league players: path before the league is unknown');
  assert.ok(old.ls!.car!.every(c => !isHomegrown(c)), 'never assumed homegrown');
  for (const c of old.ls!.car!) assert.equal(c.k, old.players.find(p => p.id === c.id)!.department, 'tracked from the current department');
  const fresh = clone(old);
  delete fresh.ls; fresh.ls = createLeague(fresh, PERIOD, cfg, false);
  assert.ok(fresh.ls!.car!.every(c => c.o === undefined), 'new club: tracked from the start');
  assert.ok(fresh.ls!.car!.filter(c => c.k === 0).every(isHomegrown), 'Children players of a new club are homegrown');
}

// 2. Apps and goals add up to the team results (walkovers excluded).
{
  let g = clubWith(2, [20, 30, 30, 40, 0], { level: () => 6 });
  delete g.ls; g.ls = createLeague(g, PERIOD, cfg, false);
  g = parseSave(json(g));
  const ls = playMatchdays(g, 3 * R)!;
  for (let d = 0; d < 4; d++) {
    const teams = ls.teams.filter(t => t.d === d);
    const goals = teams.reduce((n, t) => n + t.tot[3] - cfg.forfeitGoals * t.fo[1], 0);
    const games = teams.reduce((n, t) => n + t.tot[0] + t.tot[1] + t.tot[2] - t.fo[0] - t.fo[1], 0);
    const credited = ls.car!.filter(c => c.st.at(-1)![0] === d).reduce((a, c) => [a[0] + careerTotals(c, d)[0], a[1] + careerTotals(c, d)[1]], [0, 0]);
    assert.equal(credited[1], goals, `dept ${d}: every goal has a scorer`);
    assert.equal(credited[0], games * cfg.format[d], `dept ${d}: format apps per match`);
  }
  // Top Scorer of the Season per department, and the department record.
  assert.ok((ls.tsc ?? []).length >= 4, 'top scorers recorded at season end');
  for (const [season, d, id, goals] of ls.tsc!) {
    assert.ok(goals > 0 && season >= 1 && d < 4);
    assert.ok(ls.car!.some(c => c.id === id) || (ls.alu ?? []).some(a => a[0] === id), 'scorer is a known player');
    assert.ok((ls.rec[d].scorer ?? [])[0]! >= goals, 'season scorer record');
  }
  // Season counters reset per season; the live top scorer is the max of the counters.
  const live = seasonTopScorer(ls, 0, ls.cal.season);
  if (live) assert.equal(live.cs[2], Math.max(...ls.car!.filter(c => c.st.at(-1)![0] === 0 && c.cs[0] === ls.cal.season).map(c => c.cs[2])));
}

// 3. Department change = new stint; leaving = alumnus; reload never changes careers.
{
  let g = clubWith(3, [20, 30, 0, 0, 0], { level: () => 6 });
  delete g.ls; g.ls = createLeague(g, PERIOD, cfg, false);
  g = parseSave(json(g));
  g = playActive(g, 5);
  const mover = g.players.find(p => p.department === 0)!;
  const x = clone(g);
  x.players.find(p => p.id === mover.id)!.department = 1;
  const leaver = x.players.find(p => p.department === 1 && p.id !== mover.id)!;
  x.players = x.players.filter(p => p.id !== leaver.id);
  x.ls = g.ls;
  const before = json(x.ls);
  assert.equal(json(parseSave(json(x)).ls), before, 'load never touches careers');
  assert.equal(json(advance(x, 1).ls), before, 'ordinary ticks never touch careers');
  const y = playActive(x, 1);
  const c = y.ls!.car!.find(c => c.id === mover.id)!;
  assert.deepEqual(c.st.map(s => s[0]), [0, 1], 'new stint on a department change');
  assert.equal(pathMask(c), 3);
  assert.ok(isHomegrown(c), 'homegrown: tracked from Children');
  assert.ok(!y.ls!.car!.some(c => c.id === leaver.id), 'leaver has no career');
  const alu = y.ls!.alu!.find(a => a[0] === leaver.id)!;
  assert.ok(alu && alu[1] === leaver.name, 'leaver kept as alumnus by name');
}

// 4. Senior apps and goals from the Senior league score (league RNG, engine untouched).
{
  let g = clubWith(4, [10, 15, 15, 20, 20], { senior: true });
  const reports0 = g.league.reports.length;
  g = playActive(g, 12);
  const reports = g.league.reports.slice(reports0);
  assert.equal(reports.length, 12, 'twelve Senior matches');
  const seniors = g.ls!.car!.filter(c => c.st.at(-1)![0] === 4);
  const [apps, goals] = seniors.reduce((a, c) => [a[0] + careerTotals(c, 4)[0], a[1] + careerTotals(c, 4)[1]], [0, 0]);
  assert.equal(goals, reports.reduce((n, r) => n + r.gf, 0), 'every Senior goal has a scorer');
  assert.equal(apps, 11 * reports.length, '11 apps per Senior match');
}

// 5. Alumni are bounded; the rest is counted.
{
  let g = clubWith(5, [30, 0, 0, 0, 0], { level: () => 4 });
  let next = g.nextId;
  for (let i = 0; i < 80; i++) {
    const x = { ...g, players: g.players.slice(5) };
    for (let k = 0; k < 5; k++) x.players.push({ id: next, name: `Recruit ${next++}`, nationality: 'ZZ', department: 0, team: 0, level: 4 });
    x.nextId = next;
    g = { ...x, ls: playMatchdays(x, 1, { ...cfg, alumniKeep: 50 }) };
  }
  assert.equal(g.ls!.alu!.length, 50);
  assert.equal(g.ls!.alu!.length + g.ls!.alg![0], 80 * 5 - 0, 'every former player is either an alumnus or counted');
  assert.equal(g.ls!.car!.length, g.players.length);
}

// 6. Ambition (view model) and club firsts.
{
  const g = playActive(clubWith(6, [80, 0, 0, 0, 0], { level: () => 5 }), 2 * R + 1);
  const ls = g.ls!, reg = registeredIds(ls);
  for (const t of activeTeams(ls, 0)) {
    const a = teamAmbition(ls, t, cfg, reg);
    if (!reg.has(t.id)) assert.equal(a.key, 'field-a-side');
    else if (t.t === 1) assert.equal(a.key, 'win-dev-group');
    else assert.ok(a.key === 'promotion' || a.key === 'win-title');
    assert.ok(a.text.length > 0);
  }
  const dev = activeTeams(ls, 0).find(t => t.t === 1 && reg.has(t.id))!;
  assert.equal(teamAmbition(ls, dev, { ...cfg, ladderSwap: 'strongest' }, reg).key, 'earn-ladder-place');
  const firsts = clubFirsts(ls);
  assert.ok(firsts.every(f => f.kind !== TROPHY_KIND.devGroup), 'group wins are not club-first trophies');
  for (let i = 1; i < firsts.length; i++) assert.ok(firsts[i - 1].season <= firsts[i].season);
}

// 7. Season-start ladder swap hook (owner study, default off): a Development team stronger
//    than the weakest ladder team by more than the margin takes its place and division; no
//    save change needed. (A negative margin forces the swap to test the mechanics.)
{
  const g = clubWith(7, [40, 0, 0, 0, 0], { level: () => 4 });
  const swapCfg = { ...cfg, ladderSwap: 'strongest' as const, ladderSwapMargin: -0.5 };
  g.ls = createLeague(g, PERIOD, swapCfg, false);
  const ls = playMatchdays(g, R, swapCfg)!;
  const toL = (ls.sev ?? []).filter(e => e[0] === ls.cal.season && e[1] === 4);
  const toD = (ls.sev ?? []).filter(e => e[0] === ls.cal.season && e[1] === 5);
  assert.equal(toL.length, 1, 'one swap per department and season');
  assert.equal(toD.length, 1);
  assert.equal(toL[0][5], toD[0][2], 'partners recorded');
  const up = ls.teams.find(t => t.id === toL[0][2])!, down = ls.teams.find(t => t.id === toD[0][2])!;
  assert.ok(up.t === undefined && up.div >= 1 && down.t === 1 && down.div === 0, 'tiers swapped');
  assert.equal(toL[0][4], up.div, 'took over the division');
  assert.ok(registeredIds(ls).has(up.id) && registeredIds(ls).has(down.id), 'both play');
  const off = playMatchdays(g, R, cfg)!;
  assert.equal((off.sev ?? []).filter(e => e[1] === 4 || e[1] === 5).length, 0, 'off (default): no swaps');
}

console.log('league-careers checks passed');
