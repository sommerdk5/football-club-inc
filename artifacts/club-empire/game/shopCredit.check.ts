import assert from 'node:assert/strict';
import { createGame, parseSave } from './engine';
import { applyShopCredit } from './shopCredit';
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
console.log('Shop save checks passed: all five amounts, save/reload/replay, invalid credits and sponsor cooldown.');
