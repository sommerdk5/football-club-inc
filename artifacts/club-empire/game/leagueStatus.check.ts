import assert from 'node:assert/strict';
import { act, advance, createGame, leagueEligibility, matchSeconds, type Game } from './engine';
import { leagueHold } from './leagueStatus';

// GD-5: when retirements take the senior squad below 11, the League screen must
// say matches are paused and how to resume, not call the season "historical".
// Display only: the league rules themselves are unchanged.

function seniorClub(seed: number): Game {
  const g = createGame(seed);
  g.cash = 10_000;
  g.stadiumOwned = true;
  g.unlocked = [true, true, true, true, true];
  g.teams = [1, 1, 1, 1, 1];
  g.facilities = { ...g.facilities, coaches: 6, balls: 30, equipment: 30, lockers: 5, pitch: 5, clubhouse: 5 };
  g.players = Array.from({ length: 11 }, (_, i) => ({
    id: i + 1, name: `Senior ${String.fromCharCode(65 + i)}`, nationality: 'ZZ', level: g.config.promotion[3] + 5, department: 4, team: 0,
    age: i < 2 ? 37 : 25, retiring: i < 2,
  }));
  g.nextId = 12;
  return g;
}
const forbidden = /before the current league rules|Historical|not active standings/i;

// A club that never registered keeps the existing "build your senior team" copy.
{
  const fresh = createGame(1);
  const hold = leagueHold(fresh);
  assert.equal(hold.paused, false);
  assert.match(hold.kicker, /NOT YET REGISTERED/);
  assert.equal(hold.title, 'Build your Senior team');
}

// Two announced retirements end the season with 9 seniors: matches pause.
{
  let g = seniorClub(2);
  assert.equal(leagueEligibility(g).eligible, true);
  g = advance(g, matchSeconds(g) * g.config.matchesPerSeason);
  assert.equal(g.league.season, 2);
  assert.equal(g.players.filter(p => p.department === 4).length, 9, 'fixture: retirements left 9 seniors');
  assert.equal(leagueEligibility(g).eligible, false);
  const before = JSON.stringify(g.league);
  const later = advance(g, matchSeconds(g) * 5);
  assert.equal(JSON.stringify(later.league), before, 'rules unchanged: no matches while short of seniors');

  const hold = leagueHold(g);
  assert.equal(hold.paused, true);
  assert.match(hold.kicker, /^LEAGUE PAUSED · DIV \d+ · SEASON 2 · ROUND 1\/12$/);
  assert.equal(hold.title, 'Matches paused: 2 Senior players short');
  assert.match(hold.detail, /paused until you have 11 Senior players \(9\/11 now\)/);
  assert.match(hold.detail, /resume from round 1/);
  assert.match(hold.fix, /Develop players up to the Academy, train them to level 15/);
  assert.equal(hold.action, 'Promote players in Squad');
  for (const text of Object.values(hold)) assert.doesNotMatch(String(text), forbidden);

  // With Academy players the advice names them; with enough ready players, promoting is the fix.
  const academy = structuredClone(g);
  academy.players.push({ id: academy.nextId++, name: 'Academy A', nationality: 'ZZ', level: 3, department: 3, team: 0 });
  assert.match(leagueHold(academy).fix, /Train 2 Academy players to level 15 and promote them to Senior in Squad/);
  const ready = structuredClone(g);
  for (let i = 0; i < 3; i++) ready.players.push({ id: ready.nextId++, name: `Academy ${i}`, nationality: 'ZZ', level: ready.config.promotion[3], department: 3, team: 0 });
  assert.match(leagueHold(ready).fix, /^Promote 2 of your 3 ready Academy players to Senior in Squad\.$/);
  // Promoting them resumes the league with the same season and table.
  const resumed = act(ready, { type: 'promote', ids: ready.players.filter(p => p.department === 3).slice(0, 2).map(p => p.id) }).game;
  assert.equal(leagueEligibility(resumed).eligible, true);
  assert.equal(advance(resumed, matchSeconds(resumed)).league.round, 1);
}

// Mid-season shortfall (a senior sold): standings are kept and the copy says which round resumes.
{
  let g = seniorClub(3);
  g.players.forEach(p => { p.retiring = false; p.age = 25; });
  g = advance(g, matchSeconds(g) * 4);
  assert.equal(g.league.round, 4);
  g = act(g, { type: 'sell', id: g.players[0].id }).game;
  const hold = leagueHold(g);
  assert.equal(hold.paused, true);
  assert.equal(hold.title, 'Matches paused: 1 Senior player short');
  assert.match(hold.kicker, /ROUND 5\/12$/);
  assert.match(hold.detail, /resume from round 5/);
  for (const text of Object.values(hold)) assert.doesNotMatch(String(text), forbidden);
}

console.log('League pause copy checks passed: unregistered club, retirement shortfall after season end, Academy advice, resume, mid-season shortfall.');
