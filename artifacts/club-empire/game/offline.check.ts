import assert from 'node:assert/strict';
import { advance, capacities, createGame, economy, leagueEligibility, matchSeconds, MAX_OFFLINE_SECONDS, parseSave, reconcile, recruitInterval } from './engine';
import { persistSettlement, saveCheckpoint } from './saveCheckpoint';
import { gameNow, refreshGameClock } from '../components/gameClock';

async function main() {
const start = 1_700_000_000_000;
const baseline = createGame(start);
const before = JSON.stringify(baseline);
const periods = [[900, 900], [3600, 3600], [7200, 7200], [28800, 7200], [86400, 7200]] as const;
for (const [away, counted] of periods) {
  const result = reconcile(baseline, start + away * 1000);
  const rate = economy(baseline);
  assert.equal(result.seconds, counted);
  assert.ok(Math.abs(result.income - rate.income * counted / 60) < 1e-7);
  assert.ok(Math.abs(result.expenses - rate.expenses * counted / 60) < 1e-7);
  assert.ok(Math.abs(result.amount - (result.income - result.expenses - result.recruitmentCost)) < 1e-7);
  assert.equal(result.discardedSeconds, away - counted);
  assert.deepEqual(result.game.league, baseline.league);
  assert.equal(result.game.activeSeconds, baseline.activeSeconds);
  const reloaded = parseSave(JSON.stringify(result.game));
  assert.equal(reconcile(reloaded, start + away * 1000).amount, 0);
  assert.equal(reconcile(reloaded, start + away * 1000).seconds, 0);
}
assert.equal(JSON.stringify(baseline), before, 'settlement never mutates the source save');
const oldConfig = { ...baseline, config: { ...baseline.config, offlineHours: 4 } };
assert.equal(reconcile(parseSave(JSON.stringify(oldConfig)), start + 86400_000).seconds, MAX_OFFLINE_SECONDS);
assert.equal(advance(oldConfig, 86400, true).cash, advance(oldConfig, 7200, true).cash);
const losing = createGame(start);
losing.facilities.coaches = 100;
const loss = reconcile(losing, start + 86400_000);
assert.ok(loss.amount < 0);
assert.equal(loss.seconds, 7200);
assert.ok(Math.abs(loss.expenses - economy(losing).expenses * 120) < 1e-7);

const recruiting = createGame(start);
recruiting.cash = 100_000;
recruiting.facilities = {
  ...recruiting.facilities, recruitment: 1, coaches: 20, balls: 100, equipment: 100,
  pitch: 20, clubhouse: 20, lockers: 20,
};
const auto = reconcile(recruiting, start + 86400_000);
const twoHours = reconcile(recruiting, start + 7200_000);
assert.deepEqual(auto.game.players, twoHours.game.players);
assert.ok(auto.recruited > 0);
assert.ok(auto.game.players.length <= capacities(auto.game).total);
assert.equal(auto.recruited, auto.game.players.length - recruiting.players.length);
assert.ok(Math.abs(auto.amount - (auto.income - auto.expenses - auto.recruitmentCost)) < 1e-6);
const full = createGame(start);
full.facilities.recruitment = 1;
const fullResult = reconcile(full, start + 86400_000);
assert.equal(fullResult.recruited, 0);
assert.deepEqual(fullResult.game.players, full.players);
assert.equal(fullResult.recruitmentCost, 0);

// All five periods, independently calculated event-by-event roster economics.
// Each new junior adds fees and maintenance only for time after their arrival.
for (const [away, counted] of periods) {
  const result = reconcile(recruiting, start + away * 1000);
  const expectedRecruits = Math.min(
    capacities(recruiting).total - recruiting.players.length,
    Math.floor(counted / recruitInterval(recruiting)),
  );
  const newPlayerSeconds = Array.from({ length: expectedRecruits },
    (_, index) => counted - (index + 1) * recruitInterval(recruiting)).reduce((sum, seconds) => sum + seconds, 0);
  const initialRate = economy(recruiting);
  const expectedIncome = initialRate.income * counted / 60 + recruiting.config.fees[0] * newPlayerSeconds / 60;
  const expectedExpenses = initialRate.expenses * counted / 60 + recruiting.config.maintenancePerPlayer * newPlayerSeconds / 60;
  assert.equal(result.seconds, counted);
  assert.equal(result.recruited, expectedRecruits);
  assert.ok(Math.abs(result.income - expectedIncome) < 1e-6);
  assert.ok(Math.abs(result.expenses - expectedExpenses) < 1e-6);
  assert.equal(result.recruitmentCost, expectedRecruits * recruiting.config.recruitCost);
  assert.ok(Math.abs(result.amount - (expectedIncome - expectedExpenses - result.recruitmentCost)) < 1e-6);
  assert.deepEqual(result.game.players.slice(0, recruiting.players.length), recruiting.players);
  for (const source of [full, losing]) {
    const settled = reconcile(source, start + away * 1000);
    assert.equal(settled.seconds, counted);
    assert.equal(settled.recruited, 0);
    assert.ok(Math.abs(settled.income - economy(source).income * counted / 60) < 1e-6);
    assert.ok(Math.abs(settled.expenses - economy(source).expenses * counted / 60) < 1e-6);
  }
}

// A match-ready senior squad one second before season end must also remain frozen.
const senior = createGame(start);
senior.stadiumOwned = true;
senior.cash = 100_000;
senior.unlocked = [true, true, true, true, true];
senior.teams = [1, 1, 1, 1, 1];
senior.facilities = { ...senior.facilities, coaches: 4, balls: 20, equipment: 20, pitch: 2, clubhouse: 2, lockers: 2 };
senior.players = Array.from({ length: 11 }, (_, index) => ({
  id: index + 1, name: `Preserved senior ${String.fromCharCode(65 + index)}`, nationality: 'ZZ',
  department: 4, team: 0, level: 40, age: 35, retiring: true,
}));
senior.nextId = 12;
senior.league.round = 11;
senior.league.matchTimer = matchSeconds(senior) - 1;
assert.equal(leagueEligibility(senior).eligible, true);
for (const [away, counted] of periods) {
  const settled = reconcile(senior, start + away * 1000);
  assert.equal(settled.seconds, counted);
  assert.deepEqual(settled.game.league, senior.league);
  assert.deepEqual(settled.game.players, senior.players, 'no ageing, retirement or automatic promotion offline');
  assert.equal(settled.game.rng, senior.rng);
}

// Balances and stored purchase/reward receipts cannot extend the cap.
const purchased = {
  ...baseline, cash: 1_000_000,
  shopReceiptIds: ['test-small', 'test-club', 'test-major', 'test-elite', 'test-empire'],
  testAdClaimedAt: start, sponsorReadyAt: 600,
};
for (const [away, counted] of periods) {
  const settled = reconcile(parseSave(JSON.stringify(purchased)), start + away * 1000);
  assert.equal(settled.seconds, counted);
  assert.deepEqual(settled.game.shopReceiptIds, purchased.shopReceiptIds);
  assert.equal(settled.game.testAdClaimedAt, purchased.testAdClaimedAt);
  assert.equal(settled.game.sponsorReadyAt, purchased.sponsorReadyAt);
}

// Even an ineligible club's existing timer/history is untouched by offline accounting.
baseline.league.matchTimer = 123;
baseline.league.round = 3;
assert.deepEqual(reconcile(baseline, start + 86400_000).game.league, baseline.league);
baseline.shopReceiptIds = ['previous-purchase'];
baseline.testAdClaimedAt = start;
const backwards = reconcile(baseline, start - 3600_000);
assert.equal(backwards.clockChanged, true);
assert.equal(backwards.amount, 0);
// A rollback rebases lastSeen to the current clock and records the hour as owed,
// so winding forward again over the same hour still pays nothing.
assert.equal(backwards.game.lastSeen, start - 3600_000);
assert.equal(backwards.game.clockDebtSeconds, 3600);
const snapAfterRollback = saveCheckpoint(backwards.game, start - 3500_000);
assert.equal(snapAfterRollback.lastSeen, start - 3500_000);
assert.equal(reconcile(parseSave(JSON.stringify(snapAfterRollback)), start).seconds, 0);
const forward = reconcile(baseline, start + 86400_000);
const restarted = parseSave(JSON.stringify(saveCheckpoint(forward.game, start)));
assert.equal(reconcile(restarted, start + 86400_000).seconds, 0, 'forward/back/restart cannot reuse an interval');
assert.deepEqual(restarted.shopReceiptIds, ['previous-purchase']);
assert.equal(restarted.testAdClaimedAt, start);
assert.equal(reconcile(baseline, Number.NaN).seconds, 0);

// A failed write never exposes a payable settlement; retry starts from the intact old save.
let durable = JSON.stringify(baseline);
const candidate = reconcile(parseSave(durable), start + 86400_000);
await assert.rejects(persistSettlement(candidate.game, async () => { throw new Error('simulated interrupted write'); }));
assert.equal(durable, JSON.stringify(baseline));
await persistSettlement(reconcile(parseSave(durable), start + 86400_000).game, async (value) => { durable = value; });
assert.equal(parseSave(durable).cash, candidate.game.cash);
assert.equal(reconcile(parseSave(durable), start + 86400_000).amount, 0);
assert.deepEqual(parseSave(durable).players, baseline.players);

// Trusted time wins over a falsely advanced local clock when a server is reachable.
const realFetch = globalThis.fetch;
const realNow = Date.now;
const realDomain = process.env.EXPO_PUBLIC_DOMAIN;
try {
  process.env.EXPO_PUBLIC_DOMAIN ||= 'time-test.invalid';
  Date.now = () => start + 30 * 86400_000;
  globalThis.fetch = async () => new Response('{}', { headers: { date: new Date(start + 3600_000).toUTCString() } });
  assert.equal(await refreshGameClock(), 'server');
  assert.ok(Math.abs(gameNow() - (start + 3600_000)) < 1000);
  assert.equal(Math.floor(reconcile(baseline, gameNow()).seconds), 3600);
  const trustedSettlement = parseSave(JSON.stringify(reconcile(baseline, gameNow()).game));
  assert.equal(await refreshGameClock(), 'server', 'a restarted clock is anchored to server time again');
  assert.ok(reconcile(trustedSettlement, gameNow()).seconds < 1, 'a false forward device clock cannot replay the trusted hour');
  for (const response of [
    new Response('{}', { status: 503, headers: { date: new Date(start).toUTCString() } }),
    new Response('{}', { headers: { date: 'not-a-date' } }),
  ]) {
    globalThis.fetch = async () => response;
    assert.equal(await refreshGameClock(), 'device', 'invalid/non-successful server replies are never trusted');
  }
  globalThis.fetch = async () => { throw new Error('offline'); };
  assert.equal(await refreshGameClock(), 'device');
  assert.ok(gameNow() >= Date.now(), 'documented device-time fallback remains playable offline');
} finally {
  globalThis.fetch = realFetch;
  Date.now = realNow;
  if (realDomain === undefined) delete process.env.EXPO_PUBLIC_DOMAIN;
  else process.env.EXPO_PUBLIC_DOMAIN = realDomain;
}
console.log('Offline checks passed: all five periods with independently calculated income/costs, recruiting/full/loss-making/purchased clubs, eligible senior season freeze, old saves, replay/restart, interrupted writes and server-time validation.');
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
