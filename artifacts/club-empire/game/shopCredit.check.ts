import assert from 'node:assert/strict';
import { createGame, parseSave } from './engine';
import { applyShopCredit, applyShopReversal } from './shopCredit';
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

// Refund clawbacks of claimed credits: clamped at 0, idempotent across save/reload.
const reversalId = (n: number) => `refund_${n.toString(16).padStart(40, '0')}`;
const small = CASH_SHOP_PACKS[0].identifier;
let refunded = applyShopReversal({ ...game, cash: 1000 }, reversalId(1), small, 300)!;
assert.equal(refunded.cash, 700);
assert.ok(refunded.shopReceiptIds.includes(reversalId(1)));
refunded = parseSave(JSON.stringify(refunded));
assert.equal(applyShopReversal(refunded, reversalId(1), small, 300), refunded, 'replay after reload is a no-op');
assert.equal(refunded.cash, 700);
const spent = applyShopReversal({ ...refunded, cash: 120 }, reversalId(2), small, 1513)!;
assert.equal(spent.cash, 0, 'clawback never takes cash below 0');
const reloadedSpent = parseSave(JSON.stringify(spent));
assert.equal(applyShopReversal(reloadedSpent, reversalId(2), small, 1513), reloadedSpent);
assert.equal(reloadedSpent.cash, 0);
const inDebt = applyShopReversal({ ...refunded, cash: -50 }, reversalId(3), small, 100)!;
assert.equal(inDebt.cash, -50, 'the clamp never raises a negative balance');
assert.ok(inDebt.shopReceiptIds.includes(reversalId(3)));
const fractional = applyShopReversal({ ...refunded, cash: 10.5 }, reversalId(4), small, 4)!;
assert.equal(fractional.cash, 6.5);
// A credit and its clawback use distinct receipt ids, so neither blocks the other.
const credited = applyShopCredit(refunded, 'store-tx-9', small, 53, 5)!;
const clawed = applyShopReversal(credited, reversalId(9), small, 53)!;
assert.equal(clawed.cash, refunded.cash);
assert.equal(applyShopCredit(clawed, 'store-tx-9', small, 53, 6), clawed, 'a clawed-back credit cannot be re-applied');
assert.equal(applyShopReversal(game, 'refund_not-hex', small, 10), null);
assert.equal(applyShopReversal(game, 'store-tx-9', small, 10), null, 'credit ids are not reversal ids');
assert.equal(applyShopReversal(game, reversalId(5), 'admob_reward', 20), null, 'ad rewards are never clawed back');
assert.equal(applyShopReversal(game, reversalId(5), small, 0), null);
assert.equal(applyShopReversal(game, reversalId(5), small, 1.5), null);
console.log('Shop save checks passed: all five amounts, save/reload/replay, invalid credits, sponsor cooldown and clamped idempotent refund clawbacks.');
