import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { advance, parseSave, type Game } from './engine';
import { boosts, LEAGUE_CONFIG, matchdayContext, playMatchdays, strengthInputs } from './league';
import { clone, clubWith, json, PERIOD, playActive, withoutLeague } from './league/testSupport';

// G10: league strength never reads purchase data. A club that bought everything and a club
// that bought nothing (same players and facilities) get the same strength and the same
// league results, and the boost caps hold.

const cfg = LEAGUE_CONFIG;

function withPurchases(g: Game): Game {
  const x = clone(g);
  x.shopReceiptIds = Array.from({ length: 50 }, (_, i) => `receipt-${i}`);
  x.cashShopRateHistory = Array.from({ length: 20 }, (_, i) => ({ activeSeconds: i * 60, netCashPerMinute: 1e6 + i }));
  x.testAdClaimedAt = 123_456;
  x.claimed = [...x.claimed, 'shop:starter-pack', 'shop:cash-1', 'ls.kickoff'];
  x.cash = 9e12;
  return x;
}

let checked = 0;
for (const [seed, counts] of [[1, [10, 0, 0, 0, 0]], [2, [30, 45, 45, 60, 20]], [3, [12, 16, 15, 25, 0]], [4, [80, 120, 120, 160, 20]]] as const) {
  const plain = playActive(clubWith(seed, [...counts]), 15);
  const paid = withPurchases(plain);
  assert.deepEqual(strengthInputs(paid), strengthInputs(plain), 'strength inputs ignore purchases');
  const a = matchdayContext(plain, plain.ls!, cfg), b = matchdayContext(paid, paid.ls!, cfg);
  assert.deepEqual([...b.strengthOf], [...a.strengthOf], 'team strengths identical');
  assert.equal(json(playMatchdays(paid, 25)), json(playMatchdays(plain, 25)), 'league results identical');
  // Through the engine: same league after active play, whatever was bought.
  let p = plain, q = paid;
  for (let i = 0; i < 12; i++) { p = advance(p, PERIOD); q = advance(q, PERIOD); }
  assert.equal(json(q.ls), json(p.ls), 'engine: ls identical with and without purchases');
  assert.equal(json(parseSave(json(q)).ls), json(p.ls), 'reload: ls identical');
  assert.notEqual(json(withoutLeague(q)), json(withoutLeague(p)), 'sanity: the clubs do differ');
  checked++;
}

// Boost caps (G10 provisional: +15 % coaches, +15 % facilities).
const maxed = boosts(cfg, { facilities: { coaches: 1e6, pitch: 1e6, clubhouse: 1e6, equipment: 1e6 }, playerCount: 1, promotion: [10, 20, 30, 40] });
assert.ok(maxed.total <= (1 + cfg.coachCap) * (1 + cfg.facilityCap) + 1e-12, `boost cap ${maxed.total}`);
assert.ok(Math.abs(maxed.total - 1.3225) < 1e-12, 'caps reached at 1.15 x 1.15');
const none = boosts(cfg, { facilities: { coaches: 0, pitch: 1, clubhouse: 1, equipment: 0 }, playerCount: 100, promotion: [10, 20, 30, 40] });
assert.equal(none.total, 1);

// Static guard: league source never names purchase fields. Only milestones.ts may touch
// g.claimed and cash (the Ø1 one-time flags).
const dir = join('game', 'league');
for (const f of readdirSync(dir).filter(f => f.endsWith('.ts') && f !== 'testSupport.ts')) {
  const src = readFileSync(join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const banned of [/shopReceiptIds/, /cashShopRate/, /testAdClaimedAt/, /\bshop\b/i]) assert.ok(!banned.test(src), `${f}: must not read ${banned}`);
  if (f !== 'milestones.ts') for (const banned of [/\.claimed\b/, /\.cash\b/]) assert.ok(!banned.test(src), `${f}: must not read ${banned}`);
}

console.log(`league-purchase: ${checked} clubs identical with and without purchase data; boost cap ${maxed.total.toFixed(4)}`);
