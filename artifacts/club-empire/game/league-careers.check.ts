import assert from 'node:assert/strict';
import { advance, parseSave, type Game } from './engine';
import {
  careerTotals, createLeague, isHomegrown, LEAGUE_CONFIG, pathMask, playMatchdays, seasonTopScorer, teamAmbition, registeredIds, activeTeams,
  clubFirsts, TROPHY_KIND, SEASON_FLAGS, SEASON_EVENT, seasonHonours, validateLeague, teamIdentityName, teamIdentityFullName, teamNameFingerprint,
} from './league';
import { clone, clubWith, json, PERIOD, playActive } from './league/testSupport';

// Player careers (A12/C1 homegrown path, C4 Top Scorer of the Season), alumni, and the
// "ambition" view model. Careers change only on matchdays, use the league RNG and are
// honest about players that existed before the league tracked them.

const cfg = LEAGUE_CONFIG;
const R = 10;
// D12 (1.2.0): 24 words replaced in place (names.ts REPLACED_WORDS, league-names.check.ts);
// before: 364099974.
const TEAM_NAME_FINGERPRINT = 3132487911;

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
  assert.match(teamAmbition(ls, dev, cfg, reg).text, /Ladder Playoff/);
  assert.equal(teamAmbition(ls, dev, { ...cfg, devSwap: 'none' }, reg).text, 'Win the Development group');
  const firsts = clubFirsts(ls);
  assert.ok(firsts.every(f => f.kind !== TROPHY_KIND.devGroup), 'group wins are not club-first trophies');
  for (let i = 1; i < firsts.length; i++) assert.ok(firsts[i - 1].season <= firsts[i].season);
}

// 7. Ladder Playoff (owner-approved): the best eligible Development group winner plays the
//    lowest-placed ladder team once at season end; the winner holds the ladder place, a
//    ladder team that loses drops to the Development League with a 2-season cooldown.
//    (devMatch 0.4 makes Development group wins common, to exercise the mechanics.)
{
  const pc = { ...cfg, devMatch: 0.4 };
  let won: { g: Game; ls: NonNullable<Game['ls']> } | null = null, lost = 0;
  for (let seed = 1; seed <= 30 && !won; seed++) {
    const g = clubWith(700 + seed, [40, 0, 0, 0, 0], { level: () => 4 });
    g.ls = createLeague(g, PERIOD, pc, false);
    const s1 = playMatchdays(g, R, pc)!;
    assert.equal((s1.po ?? []).length, 0, 'no playoff in a team\'s first season');
    const s2 = playMatchdays({ ...g, ls: s1 }, R, pc)!;
    for (const p of s2.po ?? []) {
      assert.equal(p[0], 2);
      assert.equal(p[6] === 1, p[4] === p[5], 'penalties only after a draw');
      if (p[7] === p[3]) lost++;
    }
    if ((s2.po ?? []).some(p => p[7] === p[2])) won = { g, ls: s2 };
  }
  assert.ok(won, 'some challenger wins a playoff');
  const { g, ls } = won!;
  const p = ls.po!.find(x => x[7] === x[2])!;
  const ch = ls.teams.find(t => t.id === p[2])!, ho = ls.teams.find(t => t.id === p[3])!;
  assert.ok(ch.t === undefined && ch.div >= 1 && ch.s < cfg.maxLeagueTeamsPerDept, 'winner is a ladder team (letter A-C)');
  assert.ok(ho.t === 1 && ho.div === 0 && ho.cd === 2 + cfg.devSwapCooldown, 'loser drops with a cooldown');
  assert.ok(ch.hist.at(-1)![8] & SEASON_FLAGS.enteredLadder && ch.hist.at(-1)![8] & SEASON_FLAGS.devGroupWin, 'winner season flags');
  assert.ok(ho.hist.at(-1)![8] & SEASON_FLAGS.droppedToDevelopment, 'loser season flag');
  const ev = (ls.sev ?? []).filter(e => e[0] === 2);
  assert.ok(ev.some(e => e[1] === SEASON_EVENT.playoff && e[2] === ch.id && e[4] === 1 && e[5] === ho.id), 'playoff event');
  assert.ok(ev.some(e => e[1] === SEASON_EVENT.toLadder && e[2] === ch.id && e[4] === ch.div && e[5] === ho.id), 'toLadder event');
  assert.ok(ev.some(e => e[1] === SEASON_EVENT.toDevelopment && e[2] === ho.id && e[5] === ch.id), 'toDevelopment event');
  assert.ok(registeredIds(ls).has(ch.id) && registeredIds(ls).has(ho.id), 'both play next season');
  assert.ok(seasonHonours(ch).some(h => h.key === 'playoff-won') && seasonHonours(ho).some(h => h.key === 'playoff-lost'));
  assert.match(teamAmbition(ls, ho, cfg).text, /Ladder Playoff from season 5/);
  // Cooldown: the dropped team cannot challenge at the end of seasons 3 and 4.
  let x = ls;
  for (let s = 3; s <= 4; s++) {
    x = playMatchdays({ ...g, ls: x }, R, pc)!;
    assert.ok(!(x.po ?? []).some(q => q[0] === s && q[2] === ho.id), `cooldown season ${s}`);
  }
  assert.ok(validateLeague(x, g, pc).length === 0);
  // 'none': no playoffs at all.
  const g2 = clubWith(701, [40, 0, 0, 0, 0], { level: () => 4 });
  const none = { ...pc, devSwap: 'none' as const };
  g2.ls = createLeague(g2, PERIOD, none, false);
  assert.equal((playMatchdays(g2, 4 * R, none)!.po ?? []).length, 0, "'none': no playoffs");
  console.log(`league-careers: playoff found, holder wins seen ${lost}`);
}

// 8. Permanent team names: derived from (seed, id), distinct within a club, independent of
//    the letter, frozen word lists, no storage.
{
  assert.equal(teamNameFingerprint(), TEAM_NAME_FINGERPRINT, 'team name word lists are frozen');
  const g = clubWith(8, [80, 120, 120, 160, 0]);
  const ls = g.ls!;
  const names = ls.teams.filter(t => t.d < 4).map(t => teamIdentityName(ls, t));
  assert.equal(new Set(names).size, names.length, 'distinct within the club');
  const all = Array.from({ length: 1200 }, (_, i) => teamIdentityName(ls, { id: i + 1, d: 0 }));
  assert.equal(new Set(all).size, 1200, 'no repeat before 1200 team ids');
  const t = ls.teams.find(x => x.d === 1)!;
  const before = teamIdentityName(ls, t);
  const moved = { ...t, s: t.s + 3, t: 1 as const, div: 0 };
  assert.equal(teamIdentityName(ls, moved), before, 'the name does not depend on letter or tier');
  assert.match(teamIdentityFullName(ls, t)!, / Youth /);
  assert.equal(teamIdentityName(ls, { id: 1, d: 4 }), null, 'Senior is the club itself');
  assert.ok(!json(ls).includes(before!), 'names are not stored');
  for (const n of all) assert.ok(!/United|Rovers|City|Athletic|Wanderers/.test(n!), 'no pool-club or real-club suffixes');
  console.log(`league-careers: names e.g. ${names.slice(0, 3).join(', ')}`);
}

console.log('league-careers checks passed');
