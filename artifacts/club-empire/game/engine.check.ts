import assert from 'node:assert/strict';
import { act, advance, capacities, cashShopReferenceRate, createGame, economy, facilityPrice, fanCeiling, parseSave, reconcile, matchSeconds, clubStrength, stadiumCapacity, matchdayForecast, unlockPrice, type Game } from './engine';
import { simulate, simulateSeasons } from './sim';
import { CASH_SHOP_PACKS, calculateCashShopReward } from '@workspace/api-zod';

function seniorGame(seed: number): Game {
  const game = createGame(seed);
  game.stadiumOwned = true;
  game.unlocked = [true, true, true, true, true];
  game.teams = [1, 1, 1, 1, 1];
  game.facilities = { ...game.facilities, coaches: 4, balls: 20, equipment: 20, lockers: 5, pitch: 5, clubhouse: 5 };
  game.players = Array.from({ length: 11 }, (_, i) => ({ id: i + 1, name: `Senior ${i + 1}`, nationality: 'ZZ', level: game.config.promotion[3], department: 4, team: 0 }));
  game.nextId = 12;
  return game;
}

let g = createGame(0);
assert.equal(g.cash, 25);
assert.equal(g.players.length, 5);
assert.deepEqual(CASH_SHOP_PACKS.map((pack) => pack.rewardMinutes), [12, 30, 70, 150, 340]);
assert.deepEqual(
  CASH_SHOP_PACKS.map((pack) => calculateCashShopReward(pack.identifier, 4.45)?.cashAmount),
  [53, 134, 312, 668, 1513],
  'early-club quotes round to the approved exact rewards',
);
const firstDepartmentCost =
  facilityPrice(g, 'clubhouse') +
  facilityPrice(g, 'lockers') +
  facilityPrice(g, 'pitch') +
  unlockPrice(g, 1);
assert.equal(firstDepartmentCost, 80, 'first new department requires facilities as well as cash');
const smallPackReward = calculateCashShopReward(CASH_SHOP_PACKS[0].identifier, economy(g).net)!.cashAmount;
assert.ok(smallPackReward + g.cash < firstDepartmentCost, 'the smallest pack plus starting cash stays below the first department unlock');
assert.ok(calculateCashShopReward(CASH_SHOP_PACKS[4].identifier, economy(g).net)!.cashAmount > firstDepartmentCost, 'the largest package is a deliberate time boost, not an unlock guarantee');
const packagePricesDkk = [9, 19, 39, 79, 179];
assert.ok(CASH_SHOP_PACKS.every((pack, index, packs) =>
  index === 0 || pack.rewardMinutes / packagePricesDkk[index] >
    packs[index - 1].rewardMinutes / packagePricesDkk[index - 1],
), 'larger packages provide more income-equivalent minutes per krone');
assert.ok(economy(g).net > 0, 'starting economy must be positive');
assert.equal(cashShopReferenceRate(g), 4.45, 'new-club fallback uses the minimum reference income');
assert.equal(
  cashShopReferenceRate({
    ...g,
    cashShopRateHistory: [
      { activeSeconds: 0, netCashPerMinute: 9 },
      { activeSeconds: 0, netCashPerMinute: 10 },
      { activeSeconds: 0, netCashPerMinute: 11 },
    ],
  }),
  10,
  'income quotes use the median of recent local samples',
);
assert.equal(
  cashShopReferenceRate({
    ...g,
    cashShopRateHistory: [{ activeSeconds: 0, netCashPerMinute: -8.15 }],
  }),
  4.45,
  'loss-making clubs receive the documented minimum reference rate',
);
const sampledGame = advance(g, 60);
assert.equal(sampledGame.cashShopRateHistory.length, 1, 'active play records an income sample');
assert.equal(advance(sampledGame, 60, true).cashShopRateHistory.length, 1, 'offline progress does not pollute quote history');
assert.equal(capacities(g).total, 5);

// First ten active minutes: frequent meaningful purchases are possible.
let purchases = 0;
for (let minute = 0; minute < 10; minute++) {
  g = advance(g, 60);
  for (const action of [
    { type: 'buy', key: 'coaches' }, { type: 'buy', key: 'balls' }, { type: 'buy', key: 'equipment' }, { type: 'recruit' },
    { type: 'upgrade', ids: g.players.map(p => p.id), amount: 1 },
  ] as const) {
    const r = act(g, action as Parameters<typeof act>[1]);
    if (r.game !== g) purchases++;
    g = r.game;
  }
}
assert.ok(purchases >= 8, `expected frequent purchases, got ${purchases}`);
assert.ok(g.players.length > 5);

// Capacity is hard.
const full = createGame(0);
assert.match(act(full, { type: 'recruit' }).message, /Capacity/);

// Negative balance blocks purchases, allows downsizing, and recovers.
let debt = { ...createGame(0), cash: -20 };
debt.facilities.coaches = 3;
assert.match(act(debt, { type: 'buy', key: 'balls' }).message, /debt/);
debt = act(debt, { type: 'downsize', key: 'coaches' }).game;
debt = advance(debt, 600);
assert.ok(debt.cash > 0, 'debt must recover');

// Offline cap and no double-pay after clock regressions.
const base = createGame(0);
const once = reconcile(base, 10 * 3600_000);
assert.equal(once.seconds, 2 * 3600);
const replay = reconcile(once.game, 5 * 3600_000);
assert.equal(replay.seconds, 0);
assert.equal(replay.clockChanged, true);
assert.equal(reconcile(replay.game, 10 * 3600_000).seconds, 0);

// Promotion requires both a qualified player and unlocked facilities.
let promo = createGame(0);
promo.players[0].level = 10;
assert.match(act(promo, { type: 'unlock', department: 1 }).message, /clubhouse/);
promo.facilities.clubhouse = 2; promo.facilities.lockers = 2; promo.facilities.pitch = 2; promo.cash = 100;
promo = act(promo, { type: 'unlock', department: 1 }).game;
promo = act(promo, { type: 'promote', ids: [1] }).game;
assert.equal(promo.players[0].department, 1);

// Persistence round trip and invalid save protection.
assert.deepEqual(parseSave(JSON.stringify(g)), g);
assert.throws(() => parseSave('{"version":99}'));

// Long-run headless economy simulation (100 seasons = 6,000 active minutes).
const sim = simulate(createGame(0), 6000);
assert.ok(Number.isFinite(sim.cash));

// Matches: one every 5 active minutes, never offline; season ends after 12.
let m = seniorGame(1);
m = advance(m, matchSeconds(m) - 1);
assert.equal(m.league.round, 0);
m = advance(m, 1);
assert.equal(m.league.round, 1);
assert.equal(m.league.reports.length, 1);
const off = reconcile(m, m.lastSeen + 3600_000).game;
assert.equal(off.league.round, 1, 'no matches offline');
m = advance(m, matchSeconds(m) * 11);
assert.equal(m.league.season, 2);
assert.equal(m.league.history.length, 1);
assert.ok(m.league.table.every(r => r.p === 0));

// Every team plays once per matchday.
let t = seniorGame(5);
t = advance(t, matchSeconds(t) * 6);
assert.ok(t.league.table.every(r => r.p === 6), JSON.stringify(t.league.table.map(r => r.p)));

// Promotion and relegation.
let strong = seniorGame(2);
strong.players.forEach(p => p.level = 500);
strong = advance(strong, matchSeconds(strong) * 12);
assert.equal(strong.league.division, 19, 'dominant club gets promoted');
let weak = seniorGame(3);
weak.league.division = 10; weak.league.opponents.forEach(o => o.strength = 1000);
weak = advance(weak, matchSeconds(weak) * 12);
assert.equal(weak.league.division, 11, 'last place gets relegated');

// Stadium: stands add capacity, sponsor bonus gated.
let s = createGame(4); s.cash = 1000;
s = act(s, { type: 'build-stadium' }).game;
const cap0 = stadiumCapacity(s);
s = act(s, { type: 'stadium', key: 'north' }).game;
assert.ok(stadiumCapacity(s) > cap0);
assert.match(act(s, { type: 'sponsor' }).message, /first full season/);
s.fans = 5000;
assert.ok(matchdayForecast(s).warnings.length > 0);

// v1 save migrates.
const v1 = JSON.parse(JSON.stringify(createGame(0)));
v1.version = 1; delete v1.league; delete v1.stadium; delete v1.fans; delete v1.events;
for (const k of ['stand','vip','toilets','food','shop','parking','staff','marketing','campaign']) delete v1.config.prices[k];
delete v1.config.divisions;
const migrated = parseSave(JSON.stringify(v1));
assert.equal(migrated.version, 2);
assert.equal(migrated.league.division, 20);
assert.deepEqual(parseSave(JSON.stringify(m)), m);
const older = JSON.parse(JSON.stringify(m)); delete older.config.fanBase; delete older.config.prices.campaign;
assert.equal(parseSave(JSON.stringify(older)).config.fanBase, 500, 'new settings filled into old v2 save');
const preShop = JSON.parse(JSON.stringify(m));
delete preShop.shopReceiptIds; delete preShop.testAdClaimedAt; delete preShop.cashShopRateHistory;
assert.deepEqual(parseSave(JSON.stringify(preShop)).shopReceiptIds, [], 'older v2 saves gain an empty shop receipt list');
assert.equal(parseSave(JSON.stringify(preShop)).testAdClaimedAt, 0, 'older v2 saves gain no ad cooldown');
assert.deepEqual(parseSave(JSON.stringify(preShop)).cashShopRateHistory, [], 'older v2 saves gain empty quote history without losing progress');

// 100 seasons headless: autopilot manager and idle.
const t0 = Date.now();
const rows = simulateSeasons(createGame(7), 100, 'manager');
assert.equal(rows.length, 100);
const idle = simulateSeasons(createGame(7), 20, 'idle');
for (const r of rows) assert.ok(Number.isFinite(r.cash));
const pick = [1, 5, 10, 20, 30, 50, 75, 100].map(n => rows[n - 1]).map(r => ({ s: r.season, div: r.division, pos: r.position, cash: Math.round(r.cash), net: +r.net.toFixed(1), pl: r.players, fans: r.fans, str: +r.strength.toFixed(1), cap: r.capacity }));
console.table(pick);
assert.equal(idle.length, 0, 'idle grassroots club cannot play seasons without a senior squad');
console.log('idle grassroots club: no league seasons');
console.log('sim ms', Date.now() - t0);

// 1.2 rebalance (moneyGrowth 1.3, costGrowth 1.35; docs/economy-rebalance-1.2.md):
// first Division 1 season per seed 29 / - / 24 / - / - / 28 within 30 seasons
// (was - / 25 / 27 / 26 / - / 29); every seed is in Division 1-2 at season 30.
// Balance sweep: fixed, reproducible seeds should progress at a similar pace,
// keep a nonnegative balance, and avoid runaway fan counts.
const seeds = [0, 1, 2, 3, 4, 5];
const sweep = seeds.map(seed => simulateSeasons(createGame(seed), 30, 'manager'));
assert.ok(sweep.every(run => run.length === 30), 'every manager run completes all seasons');
assert.ok(sweep.every(run => run[29].division <= 3), 'all seeds reach the top three divisions by season 30');
assert.ok(sweep.every(run => run.every(r => Number.isFinite(r.cash) && Number.isFinite(r.fans) && r.cash >= 0)), 'manager runs stay financially finite and solvent');
const topSeasons = sweep.map(run => run.find(r => r.division === 1)?.season).filter((n): n is number => n !== undefined).sort((a, b) => a - b);
// Senior ageing and retirement make the top flight contested: some seeds reach Division 1 by
// season 30 and the rest are in Division 2-3 (see top-three check).
// RE-BASELINED (L1 finish, youth league milestone payouts ON: $60 once per club, the first
// $5 at minute 5 when the club has $25-50). The autopilot reacts to the extra cash, so single
// seeds diverge chaotically: first Division 1 season per seed 0-5 was 29 / - / 24 / - / - / 28
// (3 of 6) and is now - / - / 29 / - / - / 29 (2 of 6). Over 48 seeds the rate is 12/48 off vs
// 9/48 on (not a significant shift; 14-milepaele-oekonomi.md). Threshold 3 -> 2 of 6.
assert.ok(topSeasons.length >= 2, 'at least a third of the seeds should reach Division 1 by season 30');
assert.ok(topSeasons[Math.floor(topSeasons.length / 2)] >= 20 && topSeasons[Math.floor(topSeasons.length / 2)] <= 30, 'median Division 1 arrival should remain a long-term goal');
const idleSweep = simulateSeasons(createGame(0), 30, 'idle');
assert.equal(idleSweep.length, 0, 'idle grassroots clubs do not play or climb divisions');
console.log('balance sweep', seeds.map((seed, i) => ({ seed, div30: sweep[i][29].division, topFlightSeason: sweep[i].find(r => r.division === 1)?.season ?? null, lowestCash: Math.round(Math.min(...sweep[i].map(r => r.cash))) })));

// Near the fan ceiling, even a winning, high-marketing club cannot grow without
// limit. Older saves already above a newly lowered ceiling are not clamped down.
let cappedFans = seniorGame(23);
cappedFans.league.division = 1;
cappedFans.players.forEach(p => { p.level = 1000; });
cappedFans.fans = fanCeiling(cappedFans) - 1;
cappedFans.stadium = { ...cappedFans.stadium, north: 1000, south: 1000, east: 1000, west: 1000, toilets: 2000, food: 2000, parking: 3000, staff: 2000, marketing: 100 };
cappedFans = advance(cappedFans, matchSeconds(cappedFans));
assert.ok(cappedFans.fans <= fanCeiling(cappedFans), 'fans stay within the division ceiling');
let legacyFans = seniorGame(24);
legacyFans.fans = fanCeiling(legacyFans) + 100;
const legacyFanCount = legacyFans.fans;
legacyFans = advance(legacyFans, matchSeconds(legacyFans));
assert.ok(legacyFans.fans >= legacyFanCount - 5, 'existing fans are not abruptly reduced by the ceiling');
console.log('engine checks passed', { purchases, players: g.players.length, cash: g.cash.toFixed(2), strength: clubStrength(g).toFixed(2) });
