import assert from 'node:assert/strict';
import { advance, parseSave, type Game } from './engine';
import { withWp05Flags } from './calendarFlags';
import { careerTotals, validateLeague } from './league';
import { clubWith, json, PERIOD, playActive, withoutLeague } from './league/testSupport';

// WP05 B1/B1b (A-FIX-20-24, flag fix.lastMatchCredit): the XI that kicked off gets the last
// senior match of a season, also a player who retires right after it, and a departing leader
// can still win the Top Scorer of the Season. Tests (i)-(vi) of plan/09 §4.4.

const LAST = ['fix.lastMatchCredit'] as const;

/** A senior squad of 16; player `star` (the best, so always in the XI) retires at season end. */
function club(seed: number): { g: Game; star: number; bench: number[] } {
  const g = clubWith(seed, [10, 15, 15, 20, 16], { senior: true, level: (d, i) => (d === 4 ? (i === 0 ? 95 : 40 + i) : 6 + (i % 4)) });
  const seniors = g.players.filter(p => p.department === 4).sort((a, b) => b.level - a.level || a.id - b.id);
  const star = seniors[0].id;
  const players = g.players.map(p => (p.id === star ? { ...p, retiring: true } : p));
  return { g: parseSave(json({ ...g, players })), star, bench: seniors.slice(11).map(p => p.id) };
}

/** Senior apps/goals of a player from careers or alumni. */
function seniorLine(g: Game, id: number): [number, number] {
  const c = g.ls!.car!.find(x => x.id === id);
  if (c) return careerTotals(c, 4) as [number, number];
  const a = (g.ls!.alu ?? []).find(x => x[0] === id);
  return a ? [a[10], a[11]] : [0, 0];
}

let leaderWins = 0;
for (const seed of [1, 2, 3, 4]) {
  const { g, star, bench } = club(seed);
  const off = withWp05Flags('none', () => playActive(g, 12));
  const on = withWp05Flags(LAST, () => playActive(g, 12));
  const reports = on.league.reports.slice(-12);
  assert.equal(on.league.season, 2, 'one full senior season');
  assert.ok(!on.players.some(p => p.id === star), 'the star retired at season end');

  // (i) The retiree played all 12 matches; RC lost the last one.
  assert.equal(seniorLine(on, star)[0], 12, `seed ${seed}: retiree credited with the 12th match`);
  assert.equal(seniorLine(off, star)[0], 11, `seed ${seed}: RC behaviour (B1)`);

  // (ii) Apps per senior match = min(11, seniors at kickoff) = 11, every match.
  const ids = new Set([...on.ls!.car!.map(c => c.id), ...(on.ls!.alu ?? []).map(a => a[0])]);
  const apps = [...ids].reduce((n, id) => n + seniorLine(on, id)[0], 0);
  assert.equal(apps, 11 * 12, `seed ${seed}: 11 apps per match`);

  // (iii) Goals only to the XI: the bench never played and never scored; all goals credited.
  for (const id of bench) assert.deepEqual(seniorLine(on, id), [0, 0], `seed ${seed}: bench player ${id}`);
  const goals = [...ids].reduce((n, id) => n + seniorLine(on, id)[1], 0);
  assert.equal(goals, reports.reduce((n, r) => n + r.gf, 0), `seed ${seed}: every goal has a scorer`);

  // (iv) The departing leader (the star scores most: highest level) wins the award (B1b).
  const award = on.ls!.tsc!.find(t => t[0] === 1 && t[1] === 4);
  assert.ok(award, 'senior season 1 has a top scorer');
  const best = Math.max(...[...ids].map(id => seniorLine(on, id)[1]));
  assert.equal(award![3], best, 'award = most goals');
  if (seniorLine(on, star)[1] === best && award![2] === star) leaderWins++;
  if (seniorLine(on, star)[1] > Math.max(...[...ids].filter(id => id !== star).map(id => seniorLine(on, id)[1]))) assert.equal(award![2], star, `seed ${seed}: departing leader wins`);
  const rcAward = off.ls!.tsc!.find(t => t[0] === 1 && t[1] === 4);
  assert.notEqual(rcAward?.[2], star, 'RC: the departed player could not win (B1b)');

  // (v) g.rng and the economy are byte-identical; only ls.car/alu/tsc differ.
  assert.equal(json(withoutLeague(on)), json(withoutLeague(off)), `seed ${seed}: outside ls identical`);
  const strip = (x: Game) => { const { car: _c, alu: _a, tsc: _t, ...rest } = x.ls!; return json(rest); };
  assert.equal(strip(on), strip(off), `seed ${seed}: ls identical apart from car/alu/tsc`);

  // (vi) Round trip new -> 1.2.0 (all flags off = RC, see calendar-flags-off) -> new.
  const rc = withWp05Flags('none', () => { let x = parseSave(json(on)); for (let i = 0; i < 12; i++) x = advance(x, PERIOD); return parseSave(json(x)); });
  assert.deepEqual(validateLeague(rc.ls, rc), [], '1.2.0 reads and plays the league written with the flag on');
  const back = withWp05Flags(LAST, () => playActive(parseSave(json(rc)), 12));
  assert.deepEqual(validateLeague(back.ls, back), []);
  assert.equal(back.league.season, 4);
  assert.equal(seniorLine(back, star)[0], 12, 'history kept across the round trip');
}

assert.ok(leaderWins >= 2, `the departing leader won in ${leaderWins} of 4 seeds`);

// No snapshot (no senior match in the step, or an old report): RC behaviour.
{
  const { g } = club(5);
  const a = withWp05Flags(LAST, () => advance(parseSave(json({ ...g, stadiumOwned: false })), PERIOD * 3));
  const b = withWp05Flags('none', () => advance(parseSave(json({ ...g, stadiumOwned: false })), PERIOD * 3));
  assert.equal(json(a), json(b), 'youth-only matchdays are unchanged');
}

console.log('calendar-b1: (i)-(vi) ok for 4 seeds');
