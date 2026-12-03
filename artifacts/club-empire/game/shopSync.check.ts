import assert from 'node:assert/strict';
import { CASH_SHOP_PACKS } from '@workspace/api-zod';
import { createGame, parseSave, type Game } from './engine';
import { applyShopClawback, applyShopCredit, applyShopRestore } from './shopCredit';
import {
  adFreeAfterServerSignal,
  clawbackAmountFromSaveJson,
  createExclusiveRunner,
  nextShopSyncDelayMs,
  SHOP_SYNC_INTERVAL_MS,
  SHOP_SYNC_JITTER_MS,
  SHOP_SYNC_MAX_BACKOFF_MS,
  syncAdjustmentsCore,
  syncCreditsCore,
  type ShopAdjustment,
  type ShopLedgerApply,
  type ShopRequest,
} from './shopSyncCore';

// Client-side shop ledger sync against an in-memory fake API (no network).
const pack = CASH_SHOP_PACKS[4].identifier;
const refundId = `refund_${'a'.repeat(40)}`;
const restoreId = `restore_${'a'.repeat(40)}`;

// A tiny "device": the live game plus its persisted JSON save.
let game: Game = createGame(0);
let saved = JSON.stringify(game);
const apply: ShopLedgerApply = async (id, productId, amount, kind) => {
  const next = kind === 'clawback' ? applyShopClawback(game, id, productId, amount)
    : kind === 'restore' ? applyShopRestore(game, id, productId, amount)
    : applyShopCredit(game, id, productId, amount, 1);
  if (!next) return false;
  game = next;
  saved = JSON.stringify(game);
  return true;
};
const reloadDevice = () => { game = parseSave(saved); };
const readSavedClawback = async (id: string) => clawbackAmountFromSaveJson(saved, id);

// The fake server state.
let online = false;
let ackFails = false;
let credits = [{ transactionId: 'tx-1', productId: pack, cashAmount: 1513 }];
let adjustments: ShopAdjustment[] = [];
const acked: { credits: string[]; adjustments: { adjustmentId: string; appliedAmount: number }[] } = { credits: [], adjustments: [] };
let adFree = { adFreeRevoked: false, adFreeEntitled: false };
const request: ShopRequest = async <T,>(path: string, body?: unknown): Promise<T> => {
  if (!online) throw new TypeError('Network request failed');
  if (path === '/credits') return { credits } as T;
  if (path === '/adjustments') return { adjustments, ...adFree } as T;
  if (ackFails) throw new TypeError('Network request failed');
  if (path === '/credits/ack') {
    const ids = (body as { transactionIds: string[] }).transactionIds;
    acked.credits.push(...ids);
    credits = credits.filter((c) => !ids.includes(c.transactionId));
    return {} as T;
  }
  if (path === '/adjustments/ack') {
    const entries = (body as { adjustments: { adjustmentId: string; appliedAmount: number }[] }).adjustments;
    acked.adjustments.push(...entries);
    adjustments = adjustments.filter((a) => !entries.some((e) => e.adjustmentId === a.adjustmentId));
    return {} as T;
  }
  throw new Error(`unexpected ${path}`);
};
const known = (productId: string) => !!CASH_SHOP_PACKS.find((p) => p.identifier === productId);
const syncAll = async () => {
  await syncCreditsCore(request, apply, known);
  return syncAdjustmentsCore(request, apply, readSavedClawback);
};

// Offline: the sync fails quietly for the caller to retry; the game is untouched.
const startCash = game.cash;
await assert.rejects(syncAll());
assert.equal(game.cash, startCash, 'offline play is unaffected');

// Online: the credit is applied once and acknowledged.
online = true;
await syncAll();
assert.equal(game.cash, startCash + 1513);
assert.deepEqual(acked.credits, ['tx-1']);

// Player spends most of it; then a refund clawback arrives.
game = { ...game, cash: 400 };
saved = JSON.stringify(game);
adjustments = [{ adjustmentId: refundId, kind: 'clawback', transactionId: 'tx-1', productId: pack, cashAmount: 1513 }];
// The ack is lost and the app restarts before the next sync.
ackFails = true;
await assert.rejects(syncAll());
assert.equal(game.cash, 0, 'clawback is clamped at 0');
reloadDevice();
ackFails = false;
await syncAll();
assert.equal(game.cash, 0, 'reload + replay does not deduct twice');
assert.deepEqual(acked.adjustments, [{ adjustmentId: refundId, appliedAmount: 400 }],
  'the amount actually removed is reported, not the refund amount');

// Apple reverses the refund: exactly the removed amount comes back, once.
adjustments = [{ adjustmentId: restoreId, kind: 'restore', transactionId: 'tx-1', productId: pack, cashAmount: 400 }];
await syncAll();
assert.equal(game.cash, 400);
adjustments = [{ adjustmentId: restoreId, kind: 'restore', transactionId: 'tx-1', productId: pack, cashAmount: 400 }];
await syncAll();
assert.equal(game.cash, 400, 'a replayed restoration is a no-op');

// Ad-free signals.
adFree = { adFreeRevoked: true, adFreeEntitled: false };
assert.equal((await syncAll()).adFree, 'revoked');
assert.deepEqual(adFreeAfterServerSignal(true, false, 'revoked'), { adFree: false, revokedByServer: true });
assert.deepEqual(adFreeAfterServerSignal(false, true, 'entitled'), { adFree: true, revokedByServer: false },
  'a reinstated Remove Ads purchase restores what the server revoked');
assert.deepEqual(adFreeAfterServerSignal(false, false, 'entitled'), { adFree: false, revokedByServer: false },
  'the server never grants ad-free on its own');
assert.deepEqual(adFreeAfterServerSignal(true, false, 'none'), { adFree: true, revokedByServer: false });

// Scheduling: ~12 min with jitter, exponential backoff capped at 60 min.
assert.equal(nextShopSyncDelayMs(0, () => 0.5), SHOP_SYNC_INTERVAL_MS);
assert.equal(nextShopSyncDelayMs(0, () => 0), SHOP_SYNC_INTERVAL_MS - SHOP_SYNC_JITTER_MS);
assert.equal(nextShopSyncDelayMs(0, () => 1), SHOP_SYNC_INTERVAL_MS + SHOP_SYNC_JITTER_MS);
assert.equal(nextShopSyncDelayMs(1, () => 0.5), 2 * SHOP_SYNC_INTERVAL_MS);
assert.equal(nextShopSyncDelayMs(50, () => 1), SHOP_SYNC_MAX_BACKOFF_MS);

// Concurrent triggers (start + resume + shop open) share one run.
let runs = 0;
const exclusive = createExclusiveRunner(async () => { runs += 1; await new Promise((r) => setTimeout(r, 5)); });
await Promise.all([exclusive(), exclusive(), exclusive()]);
assert.equal(runs, 1);
await exclusive();
assert.equal(runs, 2);
console.log('Shop sync checks passed: offline no-op, credit, clamped clawback reported after reload, exact restoration, ad-free signals, backoff and single-flight.');
