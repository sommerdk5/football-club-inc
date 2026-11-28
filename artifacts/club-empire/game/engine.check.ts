import assert from 'node:assert/strict';
import { act, advance, capacities, createGame, economy, parseSave, reconcile, simulate } from './engine';

let g = createGame(0);
assert.equal(g.cash, 25);
assert.equal(g.players.length, 5);
assert.ok(economy(g).net > 0, 'starting economy must be positive');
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
assert.equal(once.seconds, 4 * 3600);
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
console.log('engine checks passed', { purchases, players: g.players.length, cash: g.cash.toFixed(2), sim });
