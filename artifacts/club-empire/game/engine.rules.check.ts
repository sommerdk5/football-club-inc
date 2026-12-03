import assert from 'node:assert/strict';
import { act, advance, capacities, capacityBottlenecks, clubStrength, count, createGame, economy, expectedDemand, goodBuyPrice, goodSellPrice, GOODS, leagueEligibility, matchSeconds, parseSave, refillPlan, retirementChance, seniorWage, stockCapacity, teamCount, upcomingWageRise, type Game } from './engine';
import { autopilot } from './sim';
import { LEAGUE_CONFIG } from './league/config';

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
  // Youth leagues pay only the one-time club milestones (Ø1, $60 once; 14-milepaele-oekonomi.md).
  const milestones = LEAGUE_CONFIG.milestones.filter(m => later.claimed.includes(m.key) && !locked.claimed.includes(m.key)).reduce((n, m) => n + m.reward, 0);
  assert.ok(Math.abs(later.cash - (locked.cash + economy(locked).net * 120 + milestones)) < 1e-6);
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
  let firstEligible: number | null = null, firstCompetitive: number | null = null;
  for (let minute = 0; minute <= 1440; minute++) {
    game = autopilot(game);
    if (firstYouth === null && count(game, 1)) firstYouth = minute;
    if (firstSenior === null && count(game, 4)) firstSenior = minute;
    if (firstXI === null && count(game, 4) >= 11) firstXI = minute;
    if (leagueEligibility(game).eligible) {
      if (firstEligible === null) firstEligible = minute;
      const averageOpponent = game.league.opponents.reduce((sum, opponent) => sum + opponent.strength, 0) / game.league.opponents.length;
      // A reproducible strength benchmark, not a promise of winning a fixture.
      if (game.league.division === game.config.divisions && clubStrength(game) >= averageOpponent) {
        firstCompetitive = minute;
        break;
      }
    }
    game = advance(game, 60);
  }
  const averageOpponent = game.league.opponents.reduce((sum, opponent) => sum + opponent.strength, 0) / game.league.opponents.length;
  console.log('early progression, active minutes', { seed, firstYouth, firstSenior, firstXI, firstEligible, firstCompetitive, cash: Math.round(game.cash), strength: clubStrength(game), averageOpponent });
  assert.ok(firstYouth !== null && firstYouth <= 15, 'first development success should come quickly');
  assert.ok(firstSenior !== null && firstSenior <= 120, 'first senior should not take hours');
  assert.ok(firstXI !== null && firstEligible !== null && firstCompetitive !== null, 'a competitive, registered senior XI must be reachable without purchases');
  assert.ok(firstSenior <= firstXI && firstXI <= firstEligible && firstEligible <= firstCompetitive);
}
// A club with high-level seniors meets a field lifted toward its strength, not division-20 minnows.
{
  const strong = supported(40);
  // Saves written before 1.1.1 carry no liftedSeason marker.
  delete strong.league.liftedSeason;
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
  assert.equal(lifted.league.liftedSeason, lifted.league.season, 'the lifted season is recorded in the save');
}
// Opponent strength is set once per season: training seniors mid-season and then
// restarting the app (= parseSave) must not lift the current field again.
{
  const club = supported(41);
  club.stadiumOwned = true;
  roster(club, 4, 11, 20);
  const avg = (g: Game) => g.league.opponents.reduce((n, o) => n + o.strength, 0) / g.league.opponents.length;
  let g = parseSave(JSON.stringify(club));
  const field = structuredClone(g.league.opponents);
  g = advance(g, matchSeconds(g) * 3);
  assert.ok(g.league.round >= 1 && g.league.round < g.config.matchesPerSeason, 'fixture: mid-season');
  for (const p of g.players) if (p.department === 4) p.level = 105;
  assert.ok(avg(g) < clubStrength(g) * g.config.opponentMatch * 0.5, 'fixture: the trained club now far outclasses the field');
  for (let reload = 0; reload < 5; reload++) g = parseSave(JSON.stringify(g));
  assert.deepEqual(g.league.opponents, field, 'mid-season reloads never lift the current season');
  // The next season is generated from the trained club as before (newSeason uses seasonStrength).
  g = advance(g, matchSeconds(g) * (g.config.matchesPerSeason - g.league.round));
  assert.equal(g.league.liftedSeason, g.league.season);
  assert.ok(avg(g) > avg({ ...g, league: { ...g.league, opponents: field } }), 'next season meets a stronger field');
  assert.deepEqual(parseSave(JSON.stringify(g)).league.opponents, g.league.opponents);
}
console.log('capacity, free teams, senior-only league and save checks passed');

// ---------------------------------------------------------------------------
// Senior careers: age, 5% seasonal wage rise, retirement, season end once.
// ---------------------------------------------------------------------------
function leagueClub(seed = 0): Game {
  const g = supported(60);
  g.rng = seed;
  g.stadiumOwned = true;
  roster(g, 4, 11, g.config.promotion[3]);
  g.players.forEach(p => { p.age = 18; });
  return g;
}
{
  // Promotion into Senior starts the career at 18; development departments never age.
  const g = supported(40);
  roster(g, 3, 2, g.config.promotion[3]);
  const promoted = act(g, { type: 'promote', ids: [1] }).game;
  assert.equal(promoted.players.find(p => p.id === 1)!.age, 18);
  assert.equal(promoted.players.find(p => p.id === 2)!.age, undefined, 'academy players have no age');

  // Wage = level x seniorWage x 1.05^(seasons as senior), charged once inside economy().
  const club = leagueClub();
  const base = economy(club);
  assert.ok(Math.abs(base.seniorWages - 11 * 15 * club.config.seniorWage) < 1e-9);
  club.players[0].age = 20;
  assert.ok(Math.abs(seniorWage(club, club.players[0]) - 15 * club.config.seniorWage * 1.05 ** 2) < 1e-12);
  const e = economy(club);
  assert.ok(Math.abs(e.wages - (club.facilities.coaches * club.config.coachWage + club.stadium.staff * club.config.staffWage + e.seniorWages)) < 1e-9, 'senior wages counted exactly once');
  assert.ok(Math.abs(upcomingWageRise(club) - e.seniorWages * 0.05) < 1e-9, 'upcoming raise is 5% of current senior wages');
  // Over five minutes of play the club pays exactly the per-minute wage, no extra.
  const devOnly = { ...club, stadiumOwned: false };
  assert.ok(Math.abs(advance(devOnly, 60).cash - (devOnly.cash + economy(devOnly).net)) < 1e-9);
}
{
  // Season transition runs exactly once: ages +1 on the final match only.
  let g = leagueClub(3);
  g.league.round = g.config.matchesPerSeason - 1;
  g.league.matchTimer = 0;
  const season = g.league.season;
  g = advance(g, matchSeconds(g) - 1);
  assert.equal(g.league.season, season, 'no season change before the final match');
  assert.ok(g.players.every(p => p.age === 18));
  g = advance(g, 1);
  assert.equal(g.league.season, season + 1);
  assert.equal(g.league.history.length, 1);
  assert.ok(g.players.filter(p => p.department === 4).every(p => p.age === 19), 'every senior ages exactly one year');
  const wageAfter = economy(g).seniorWages;
  g = advance(g, matchSeconds(g) * 3);
  assert.equal(g.league.season, season + 1, 'a few matches later still the same season');
  assert.ok(g.players.filter(p => p.department === 4).every(p => p.age === 19), 'no extra ageing within a season');
  assert.ok(Math.abs(economy(g).seniorWages - wageAfter) < 1e-9, 'no extra wage rise within a season');
  // Juniors on the same club do not age at season end.
  let mixed = leagueClub(4);
  mixed.players.push({ id: 99, name: 'Kid', department: 0, team: 0, level: 1 });
  mixed.league.round = mixed.config.matchesPerSeason - 1;
  mixed = advance(mixed, matchSeconds(mixed));
  assert.equal(mixed.players.find(p => p.id === 99)!.age, undefined);
}
{
  // Retirement: no risk before 33, certain by 37 (announced), gone after the next season (38 at the latest).
  const g = leagueClub();
  assert.equal(retirementChance(g, 32), 0);
  assert.ok(retirementChance(g, 33) > 0 && retirementChance(g, 35) < 1);
  assert.equal(retirementChance(g, 37), 1);
  const endSeason = (x: Game) => { x.league.round = x.config.matchesPerSeason - 1; x.league.matchTimer = 0; return advance(x, matchSeconds(x)); };
  let old = leagueClub(5);
  old.players.push({ id: 50, name: 'Veteran', department: 4, team: 0, level: 40, age: 36 });
  old.players.push({ id: 51, name: 'Young', department: 4, team: 0, level: 40, age: 25 });
  old = endSeason(old);
  const vet = old.players.find(p => p.id === 50)!;
  assert.equal(vet.age, 37);
  assert.equal(vet.retiring, true, 'announced a season in advance');
  assert.ok(old.events.some(e => e.title === 'Retirement announced' && e.text.includes('Veteran')));
  assert.ok(!old.players.find(p => p.id === 51)!.retiring);
  old = endSeason(old);
  assert.equal(old.players.find(p => p.id === 50), undefined, 'retired after the announced season');
  assert.ok(old.events.some(e => e.title === 'Veteran retired'));
  // Long run: no senior ever plays at 39 or older.
  let long = leagueClub(6);
  for (let s = 0; s < 25; s++) { long = endSeason(long); assert.ok(long.players.every(p => (p.age ?? 18) <= 38)); }
  assert.ok(count(long, 4) < 11, 'a squad that is never renewed eventually retires');
}

// ---------------------------------------------------------------------------
// Matchday stock: real purchases with game cash, sales only on senior matchdays.
// ---------------------------------------------------------------------------
function stockClub(): Game {
  const g = leagueClub(7);
  g.stadium = { ...g.stadium, north: 10, south: 10, food: 3, shop: 2, toilets: 10, parking: 40, staff: 10 };
  g.fans = 2000;
  g.cash = 10_000;
  return g;
}
{
  const g = stockClub();
  assert.equal(stockCapacity(g, 'water'), 300);
  assert.equal(stockCapacity(g, 'shirt'), 200);
  const bought = act(g, { type: 'stock', key: 'beer', amount: 100 }).game;
  assert.equal(bought.stock.beer, 100);
  assert.ok(Math.abs(bought.cash - (g.cash - 100 * goodBuyPrice(g, 'beer'))) < 1e-9, 'cash and stock move together');
  assert.equal(g.stock.beer, 0, 'original state is untouched');
  // Orders are capped at storage space; a full store refuses further orders.
  const capped = act(bought, { type: 'stock', key: 'beer', amount: 500 }).game;
  assert.equal(capped.stock.beer, 300);
  assert.ok(Math.abs(capped.cash - (g.cash - 300 * goodBuyPrice(g, 'beer'))) < 1e-9);
  assert.strictEqual(act(capped, { type: 'stock', key: 'beer', amount: 10 }).game, capped);
  // Insufficient funds: nothing changes, no partial order, no negative balance.
  const poor = { ...g, cash: 9 * goodBuyPrice(g, 'shirt') };
  const r = act(poor, { type: 'stock', key: 'shirt', amount: 10 });
  assert.strictEqual(r.game, poor);
  assert.match(r.message, /Need/);
  // No storage without a stall or shop.
  const noShop = { ...g, stadium: { ...g.stadium, shop: 0 } };
  assert.strictEqual(act(noShop, { type: 'stock', key: 'cap', amount: 10 }).game, noShop);
  assert.strictEqual(act(g, { type: 'stock', key: 'cap', amount: -5 }).game, g);
  // Refill all: fills every store when affordable, for exactly the quoted price.
  const plan = refillPlan(g);
  const full = act(g, { type: 'refill' }).game;
  assert.ok(GOODS.every(x => full.stock[x.key] === stockCapacity(g, x.key)));
  assert.ok(Math.abs(full.cash - (g.cash - plan.cost)) < 1e-9);
  // With little cash it buys only what the balance covers and never goes below zero.
  const tight = { ...g, cash: 100 };
  const tPlan = refillPlan(tight);
  const partial = act(tight, { type: 'refill' }).game;
  assert.ok(!tPlan.complete && tPlan.cost <= 100 && partial.cash >= 0);
  assert.ok(Math.abs(partial.cash - (100 - tPlan.cost)) < 1e-9);
  assert.strictEqual(act({ ...g, cash: 0 }, { type: 'refill' }).game.cash, 0);
  assert.strictEqual(act(full, { type: 'refill' }).game, full, 'nothing to refill when full');
}
{
  // Matchday income: no stock means no food or shop revenue, and a sell-out warning.
  const empty = stockClub();
  const m0 = advance(empty, matchSeconds(empty));
  const r0 = m0.league.reports.at(-1)!;
  assert.equal(r0.food, 0); assert.equal(r0.shop, 0);
  assert.ok(r0.warnings.some(w => w.startsWith('Sold out:')));
  assert.ok(r0.satisfaction < matchdayHappy(empty), 'sell-outs cost satisfaction');
  // With stock: sales are limited by demand, revenue equals units x sell price.
  const stocked = act(stockClub(), { type: 'refill' }).game;
  const before = { ...stocked.stock };
  const m1 = advance(stocked, matchSeconds(stocked));
  const r1 = m1.league.reports.at(-1)!;
  let food = 0, shop = 0;
  for (const x of GOODS) {
    const sold = before[x.key] - m1.stock[x.key];
    assert.equal(sold, r1.sold?.[x.key] ?? 0);
    assert.equal(sold, Math.min(before[x.key], expectedDemand(stocked, x.key)));
    if (x.kind === 'food') food += sold * goodSellPrice(stocked, x.key); else shop += sold * goodSellPrice(stocked, x.key);
  }
  assert.ok(food > 0 && shop > 0);
  assert.ok(Math.abs(r1.food - food) < 1e-9 && Math.abs(r1.shop - shop) < 1e-9);
  assert.equal(r1.stock, 0, 'stock cost was paid at purchase, not again on matchday');
  assert.ok(r1.satisfaction > r0.satisfaction);
  // Between matchdays nothing sells.
  assert.deepEqual(advance(stocked, matchSeconds(stocked) - 1).stock, stocked.stock);
  // Development-only clubs never sell stock.
  const dev = { ...stocked, stadiumOwned: false };
  assert.deepEqual(advance(dev, 3600).stock, stocked.stock);
}
function matchdayHappy(g: Game) { return advance(act(g, { type: 'refill' }).game, matchSeconds(g)).league.reports.at(-1)!.satisfaction; }
{
  // Save/load: stock, ages and retirement flags round-trip; older saves get empty stock
  // and a senior starting age, keeping identity, level and cash. Bad data is rejected.
  const g = act(stockClub(), { type: 'stock', key: 'water', amount: 42 }).game;
  g.players[0].age = 34; g.players[0].retiring = true;
  g.config.goodsSell.water = 2.5;
  const back = parseSave(JSON.stringify(g));
  assert.equal(back.stock.water, 42);
  assert.equal(back.players[0].age, 34);
  assert.equal(back.players[0].retiring, true);
  assert.equal(back.config.goodsSell.water, 2.5, 'dev-panel prices survive');
  assert.equal(back.cash, g.cash);
  const old = JSON.parse(JSON.stringify(g));
  delete old.stock; delete old.config.goodsBuy; delete old.config.retirementRisk;
  old.players.forEach((p: { age?: number; retiring?: boolean }) => { delete p.age; delete p.retiring; });
  const migrated = parseSave(JSON.stringify(old));
  assert.ok(GOODS.every(x => migrated.stock[x.key] === 0), 'no free stock for old saves');
  assert.ok(migrated.players.every(p => p.age === 18));
  assert.deepEqual(migrated.players.map(p => [p.id, p.name, p.level]), g.players.map(p => [p.id, p.name, p.level]));
  assert.deepEqual(migrated.config.goodsBuy, migrated.config.goodsBuy && createGame(0).config.goodsBuy);
  assert.equal(migrated.cash, g.cash);
  assert.throws(() => parseSave(JSON.stringify({ ...g, stock: { ...g.stock, beer: -1 } })), /not been overwritten/);
  assert.throws(() => parseSave(JSON.stringify({ ...g, players: [{ ...g.players[0], age: 'old' }, ...g.players.slice(1)] })), /not been overwritten/);
  assert.throws(() => parseSave(JSON.stringify({ ...g, config: { ...g.config, retirementRisk: [0.1, 0.2] } })), /not been overwritten/);
}
console.log('senior career, wage, retirement, stock, matchday income and save checks passed');

{
  // SoMe center replaces scouts: income per minute grows with its level, no upkeep.
  const g = supported(20);
  g.cash = 1000;
  const base = economy(g);
  assert.equal(base.social, 0);
  const one = act(g, { type: 'buy', key: 'social' }).game;
  assert.equal(one.facilities.social, 1);
  assert.equal(one.cash, g.cash - g.config.prices.social);
  const two = act(one, { type: 'buy', key: 'social' }).game;
  assert.ok(Math.abs(economy(two).social - 2 * g.config.socialIncome) < 1e-9);
  assert.equal(economy(two).upkeep, base.upkeep, 'no running cost');
  assert.ok(Math.abs(economy(two).net - (base.net + 2 * g.config.socialIncome)) < 1e-9);
  // Old saves: scout levels carry over as SoMe levels and the scout key disappears.
  const old = JSON.parse(JSON.stringify(g));
  delete old.facilities.social; old.facilities.scouts = 3; old.config.prices.scout = 40;
  const migrated = parseSave(JSON.stringify(old));
  assert.equal(migrated.facilities.social, 3);
  assert.equal((migrated.facilities as Record<string, number>).scouts, undefined);
  assert.equal((migrated.config.prices as Record<string, number>).scout, undefined);
  assert.equal(migrated.cash, g.cash);
}
console.log('SoMe center checks passed');
