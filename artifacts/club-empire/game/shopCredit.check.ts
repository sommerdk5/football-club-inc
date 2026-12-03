import assert from 'node:assert/strict';
import { createGame, parseSave } from './engine';
import { applyShopClawback, applyShopCredit, applyShopRestore, shopClawbackApplied } from './shopCredit';
import { CASH_SHOP_PACKS } from '@workspace/api-zod';

let game = createGame(0);
let expected = game.cash;
for (const [index, pack] of CASH_SHOP_PACKS.entries()) {
  const amount = [53, 134, 312, 668, 1513][index];
  const id = `receipt-${index}`;
  game = applyShopCredit(game, id, pack.identifier, amount, 1)!;
  expected += amount;
  assert.equal(game.cash, expected);
  // Simulate the saved app reopening before its acknowledgement reaches the API.
  game = parseSave(JSON.stringify(game));
  assert.equal(applyShopCredit(game, id, pack.identifier, amount, 2), game);
  assert.equal(game.cash, expected);
}
assert.equal(applyShopCredit(game, 'invalid', 'unknown-product', 50, 3), null);
assert.equal(applyShopCredit(game, 'invalid', CASH_SHOP_PACKS[0].identifier, -1, 3), null);
assert.equal(applyShopCredit(game, 'invalid', CASH_SHOP_PACKS[0].identifier, 1.5, 3), null);
assert.equal(applyShopCredit(game, 'invalid', 'admob_reward', 999, 3), null);
const ad = applyShopCredit(game, 'ad-receipt', 'admob_reward', 20, 123)!;
assert.equal(ad.cash, expected + 20);
assert.equal(ad.testAdClaimedAt, 123);
assert.equal(game.testAdClaimedAt, 0);

// Refund clawbacks of claimed credits: clamped at 0, idempotent across save/reload,
// and the amount actually removed is kept for reporting and restoration.
const refundId = (n: number) => `refund_${n.toString(16).padStart(40, '0')}`;
const restoreId = (n: number) => `restore_${n.toString(16).padStart(40, '0')}`;
const small = CASH_SHOP_PACKS[0].identifier;
const reload = (g: typeof game) => parseSave(JSON.stringify(g));

// Unspent: the whole refund is removed.
let refunded = applyShopClawback({ ...game, cash: 1000 }, refundId(1), small, 300)!;
assert.equal(refunded.cash, 700);
assert.equal(shopClawbackApplied(refunded, refundId(1)), 300);
refunded = reload(refunded);
assert.equal(applyShopClawback(refunded, refundId(1), small, 300), refunded, 'replay after reload is a no-op');
assert.equal(shopClawbackApplied(refunded, refundId(1)), 300, 'removed amount survives reload');
assert.equal(refunded.cash, 700);

// Fully spent: clamp at 0 and record only what was removed.
const spent = reload(applyShopClawback({ ...refunded, cash: 120 }, refundId(2), small, 1513)!);
assert.equal(spent.cash, 0, 'clawback never takes cash below 0');
assert.equal(shopClawbackApplied(spent, refundId(2)), 120);
assert.equal(applyShopClawback(spent, refundId(2), small, 1513), spent);
// Restoring gives back exactly the removed amount, once.
const restored = reload(applyShopRestore(spent, restoreId(2), small, 120)!);
assert.equal(restored.cash, 120);
assert.equal(applyShopRestore(restored, restoreId(2), small, 120), restored, 'restore replay is a no-op');

// Partially spent with a fraction: only whole cash is removed, never below 0.
const fractional = applyShopClawback({ ...refunded, cash: 10.5 }, refundId(4), small, 300)!;
assert.equal(fractional.cash, 0.5);
assert.equal(shopClawbackApplied(fractional, refundId(4)), 10);
const partial = applyShopClawback({ ...refunded, cash: 10.5 }, refundId(5), small, 4)!;
assert.equal(partial.cash, 6.5);
assert.equal(shopClawbackApplied(partial, refundId(5)), 4);

// Already in debt: nothing removed, nothing raised, recorded as 0.
const inDebt = applyShopClawback({ ...refunded, cash: -50 }, refundId(3), small, 100)!;
assert.equal(inDebt.cash, -50, 'the clamp never raises a negative balance');
assert.equal(shopClawbackApplied(inDebt, refundId(3)), 0);
assert.equal(applyShopClawback(inDebt, refundId(3), small, 100), inDebt);

// Refund -> reinstate -> refund: each cycle has its own ids; the net is one removal.
let cycle = applyShopCredit(refunded, 'store-tx-9', small, 53, 5)!;
const beforePurchase = refunded.cash;
cycle = applyShopClawback(cycle, refundId(91), small, 53)!;
cycle = applyShopRestore(cycle, restoreId(91), small, 53)!;
cycle = reload(applyShopClawback(cycle, refundId(92), small, 53)!);
assert.equal(cycle.cash, beforePurchase);
assert.equal(applyShopCredit(cycle, 'store-tx-9', small, 53, 6), cycle, 'a clawed-back credit cannot be re-applied');

assert.equal(shopClawbackApplied(game, refundId(77)), null);
assert.equal(applyShopClawback(game, 'refund_not-hex', small, 10), null);
assert.equal(applyShopClawback(game, 'store-tx-9', small, 10), null, 'credit ids are not clawback ids');
assert.equal(applyShopClawback(game, restoreId(5), small, 10), null);
assert.equal(applyShopRestore(game, refundId(5), small, 10), null);
assert.equal(applyShopClawback(game, refundId(5), 'admob_reward', 20), null, 'ad rewards are never clawed back');
assert.equal(applyShopClawback(game, refundId(5), small, 0), null);
assert.equal(applyShopClawback(game, refundId(5), small, 1.5), null);
assert.equal(applyShopRestore(game, restoreId(5), small, 0), null);
console.log('Shop save checks passed: all five amounts, save/reload/replay, invalid credits, sponsor cooldown, clamped refund clawbacks and exact restorations.');
