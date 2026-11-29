import assert from 'node:assert/strict';
import { advance, capacities, createGame, economy, MAX_OFFLINE_SECONDS, parseSave, reconcile } from './engine';
import { persistSettlement, saveCheckpoint } from './saveCheckpoint';
import { gameNow, refreshGameClock } from '../components/gameClock';

async function main() {
const start = 1_700_000_000_000;
const baseline = createGame(start);
const before = JSON.stringify(baseline);
for (const [away, counted] of [[900, 900], [3600, 3600], [7200, 7200], [28800, 7200], [86400, 7200]]) {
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

// Even an ineligible club's existing timer/history is untouched by offline accounting.
baseline.league.matchTimer = 123;
baseline.league.round = 3;
assert.deepEqual(reconcile(baseline, start + 86400_000).game.league, baseline.league);
baseline.shopReceiptIds = ['previous-purchase'];
baseline.testAdClaimedAt = start;
const backwards = reconcile(baseline, start - 3600_000);
assert.equal(backwards.clockChanged, true);
assert.equal(backwards.amount, 0);
const snapAfterRollback = saveCheckpoint(backwards.game, start - 3500_000);
assert.equal(snapAfterRollback.lastSeen, start);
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
try {
  process.env.EXPO_PUBLIC_DOMAIN ||= 'time-test.invalid';
  Date.now = () => start + 30 * 86400_000;
  globalThis.fetch = async () => new Response('{}', { headers: { date: new Date(start + 3600_000).toUTCString() } });
  assert.equal(await refreshGameClock(), 'server');
  assert.ok(Math.abs(gameNow() - (start + 3600_000)) < 1000);
  assert.equal(Math.floor(reconcile(baseline, gameNow()).seconds), 3600);
  globalThis.fetch = async () => { throw new Error('offline'); };
  assert.equal(await refreshGameClock(), 'device');
  assert.ok(gameNow() >= Date.now(), 'documented device-time fallback remains playable offline');
} finally {
  globalThis.fetch = realFetch;
  Date.now = realNow;
}
console.log('Offline checks passed: five periods, both cash flows, recruitment/full capacity, unchanged league, old saves, clock replay, failed writes and server time.');
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
