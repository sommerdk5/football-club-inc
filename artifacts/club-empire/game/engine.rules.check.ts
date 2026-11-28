import assert from 'node:assert/strict';
import { act, advance, capacities, capacityBottlenecks, clubStrength, count, createGame, economy, leagueEligibility, matchSeconds, parseSave, teamCount, type Game } from './engine';
import { autopilot } from './sim';

function supported(size: number): Game {
  const g = createGame(0);
  g.facilities = { ...g.facilities, coaches: Math.ceil(size / 5), balls: size, equipment: size, lockers: Math.ceil(size / 10), pitch: Math.ceil(size / 10), clubhouse: Math.ceil(size / 10) };
  return g;
}
function roster(g: Game, department: number, size: number, level = 1) {
  g.unlocked = [true, true, true, true, true];
  g.teams = [1, 1, 1, 1, 1];
  g.players = Array.from({ length: size }, (_, i) => ({ id: i + 1, name: `Player ${i + 1}`, department, team: 0, level }));
  g.nextId = size + 1;
}

// Resource capacity is shared, not multiplied by departments or teams.
let children = supported(25);
children.cash = 100;
assert.equal(capacities(children).total, 25);
const startCash = children.cash;
for (let i = 5; i < 25; i++) children = act(children, { type: 'recruit' }).game;
assert.equal(children.teams[0], 3);
assert.deepEqual([0, 1, 2].map(t => teamCount(children, 0, t)), [10, 10, 5]);
assert.equal(children.cash, startCash - 20 * children.config.recruitCost, 'only normal recruitment cost is charged');
assert.strictEqual(act(children, { type: 'recruit' }).game, children);
assert.deepEqual(capacityBottlenecks(children), ['coaches', 'balls', 'equipment']);
assert.equal(count(children), 25);

for (const key of ['coaches', 'balls', 'equipment', 'lockers', 'pitch', 'clubhouse'] as const) {
  const g = supported(30);
  g.facilities[key] = key === 'coaches' ? 1 : key === 'balls' || key === 'equipment' ? 5 : 0;
  assert.equal(capacities(g).total, key === 'lockers' || key === 'pitch' || key === 'clubhouse' ? 0 : 5);
  assert.ok(capacityBottlenecks(g).includes(key), `${key} actually constrains the entire club`);
}

// Promotions conserve total resource use and create destination teams for free,
// even with zero cash or debt. The former department is compacted automatically.
for (const [d, size] of [10, 15, 15, 20].entries()) {
  const g = supported(100);
  roster(g, d, size + 1, d < 4 ? g.config.promotion[d] : 1);
  const normalized = advance(g, 0);
  assert.equal(normalized.teams[d], 2);
  assert.deepEqual([teamCount(normalized, d, 0), teamCount(normalized, d, 1)], [size, 1]);
  const promoted = act({ ...normalized, cash: -1 }, { type: 'promote', ids: normalized.players.map(p => p.id) }).game;
  assert.equal(count(promoted), size + 1);
  assert.equal(count(promoted, d), 0);
  assert.equal(promoted.cash, -1, 'free promotion/automatic teams do not check balance');
  assert.equal(capacities(promoted).total, capacities(normalized).total);
}
const g = supported(100);
roster(g, 3, 30, g.config.promotion[3]);
const capped = act(g, { type: 'promote', ids: g.players.map(p => p.id) }).game;
assert.equal(count(capped, 4), 25);
assert.equal(count(capped, 3), 5);
assert.equal(capped.teams[4], 1);

// Closing the final slot in a team creates another automatically, without any
// additional fee. A normal recruit still needs its normal recruitment cost.
const justEnough = supported(25);
roster(justEnough, 0, 10);
justEnough.cash = justEnough.config.recruitCost;
const eleven = act(justEnough, { type: 'recruit' }).game;
assert.equal(count(eleven, 0), 11);
assert.equal(eleven.teams[0], 2);
assert.equal(eleven.cash, 0);

// All non-senior departments are development-only. No fixtures, rewards,
// rounds, timer or fan growth after hours of active waiting.
for (let d = 0; d < 4; d++) {
  const locked = supported(30);
  roster(locked, d, 25, 500);
  locked.league.matchTimer = 299;
  const later = advance(locked, 7200);
  assert.equal(later.league.matchTimer, 0);
  assert.equal(later.league.round, 0);
  assert.equal(later.league.history.length, 0);
  assert.equal(later.league.reports.length, 0);
  assert.equal(later.fans, locked.fans);
  assert.ok(Math.abs(later.cash - (locked.cash + economy(locked).net * 120)) < 1e-6);
}

const senior = supported(40);
senior.stadiumOwned = true;
roster(senior, 4, 10, senior.config.promotion[3]);
assert.equal(leagueEligibility(senior).eligible, false);
assert.equal(advance(senior, 7200).league.reports.length, 0);
senior.players.push({ id: senior.nextId++, name: 'Eleventh', department: 4, team: 0, level: senior.config.promotion[3] });
assert.equal(leagueEligibility(senior).eligible, true);
assert.equal(senior.league.division, 20);
let match = advance(senior, 299);
assert.equal(match.league.reports.length, 0);
match = advance(match, 1);
assert.equal(match.league.reports.length, 1);
assert.deepEqual(match.league.reports[0].youth, []);
assert.equal(match.league.reports[0].youthGate, 0);
assert.equal(advance(match, 7200, true).league.reports.length, 1);
const strength = clubStrength(match);
match.players.push({ id: match.nextId++, name: 'Junior star', department: 0, team: 0, level: 9999 });
assert.equal(clubStrength(match), strength, 'juniors do not influence senior strength');
match.league.matchTimer = 299;
match = act(match, { type: 'sell', id: 1 }).game;
assert.equal(leagueEligibility(match).eligible, false);
assert.equal(match.league.matchTimer, 0);
assert.equal(advance(match, 3600).league.reports.length, 1, 'losing eligibility pauses but retains history');
match.players.push({ id: match.nextId++, name: 'Replacement', department: 4, team: 0, level: match.config.promotion[3] });
assert.equal(advance(match, 299).league.reports.length, 1, 'no catch-up match on re-entry');
assert.equal(advance(match, 300).league.reports.length, 2);
const insufficient = { ...senior, facilities: { ...senior.facilities, coaches: 1 } };
assert.equal(leagueEligibility(insufficient).eligible, false);

// Existing save resources, levels, cash, paid-for teams, results, receipts and
// custom settings survive. Invalid data is rejected before normalization.
const legacy = { ...children, cash: 123.45, teams: [5, 1, 1, 1, 1], unlocked: [true, true, true, true, true] };
legacy.config = { ...legacy.config, promotion: [10, 25, 50, 100] };
legacy.shopReceiptIds = ['test-receipt'];
const restored = parseSave(JSON.stringify(legacy));
assert.equal(restored.cash, legacy.cash);
assert.deepEqual(restored.facilities, legacy.facilities);
assert.deepEqual(restored.players.map(p => [p.id, p.level, p.department]), legacy.players.map(p => [p.id, p.level, p.department]));
assert.deepEqual(restored.teams, legacy.teams);
assert.deepEqual(restored.config.promotion, legacy.config.promotion);
assert.deepEqual(restored.shopReceiptIds, legacy.shopReceiptIds);
assert.throws(() => parseSave(JSON.stringify({ ...legacy, players: 'invalid' })));
assert.throws(() => parseSave(JSON.stringify({ ...legacy, players: [{ ...legacy.players[0], team: -1 }] })));

// Reproducible early-game measurements: actions once every active minute,
// all costs paid normally, no store packs, test ads, dev money or time skips.
for (const seed of [0, 1, 2]) {
  let game = createGame(seed);
  let firstYouth: number | null = null, firstSenior: number | null = null, firstXI: number | null = null;
  for (let minute = 0; minute <= 1440; minute++) {
    game = autopilot(game);
    if (firstYouth === null && count(game, 1)) firstYouth = minute;
    if (firstSenior === null && count(game, 4)) firstSenior = minute;
    if (leagueEligibility(game).eligible) { firstXI = minute; break; }
    game = advance(game, 60);
  }
  console.log('early progression, active minutes', { seed, firstYouth, firstSenior, firstXI, cash: Math.round(game.cash), strength: clubStrength(game) });
  assert.ok(firstYouth !== null && firstYouth <= 15, 'first development success should come quickly');
  assert.ok(firstSenior !== null && firstSenior <= 120, 'first senior should not take hours');
  assert.ok(firstXI !== null, 'senior XI must be reachable without purchases');
}
// A club with high-level seniors meets a field lifted toward its strength, not division-20 minnows.
{
  const strong = supported(40);
  strong.stadiumOwned = true;
  roster(strong, 4, 11, 105);
  const S = clubStrength(strong);
  const avg = (g: Game) => g.league.opponents.reduce((n, o) => n + o.strength, 0) / g.league.opponents.length;
  assert.ok(avg(strong) < S * 0.1, 'fixture: old field is far weaker than the club');
  const lifted = parseSave(JSON.stringify(strong));
  assert.ok(Math.abs(avg(lifted) - S * strong.config.opponentMatch) < 1e-6, 'loading lifts a grossly outmatched field');
  assert.deepEqual(lifted.league.opponents.map(o => o.name), strong.league.opponents.map(o => o.name), 'names and table survive the lift');
  assert.ok(Math.max(...lifted.league.opponents.map(o => o.strength)) < S, 'the strong club stays the favourite');
  assert.deepEqual(parseSave(JSON.stringify(lifted)).league.opponents, lifted.league.opponents, 'lift is one-time, not on every load');
}
console.log('capacity, free teams, senior-only league and save checks passed');
