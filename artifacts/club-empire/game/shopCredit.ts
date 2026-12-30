import { CASH_SHOP_MAX_REWARD, findCashShopPack, TEST_AD_CREDIT_ID, TEST_AD_REWARD_CASH } from '@workspace/api-zod';
import type { Game } from './engine';
import { sponsorRewardCash } from './sponsorReward';

/** Apply only server-provided credits. Persist the returned save before acknowledging. */
export function applyShopCredit(
  current: Game,
  transactionId: string,
  productId: string,
  amount: number,
  now: number,
  /** 2.0.2 (flag sponsor.incomeReward): a verified sponsor claim gives 10 min of income instead of $20. */
  incomeReward = false,
): Game | null {
  const adReward = productId === TEST_AD_CREDIT_ID;
  if ((!adReward && !findCashShopPack(productId)) ||
      !transactionId || transactionId.length > 255 ||
      !Number.isSafeInteger(amount) || amount < 1 || amount > CASH_SHOP_MAX_REWARD ||
      (adReward && amount !== TEST_AD_REWARD_CASH) ||
      !Number.isFinite(current.cash + amount)) return null;
  if (current.shopReceiptIds.includes(transactionId)) return current;
  const credit = adReward ? sponsorRewardCash(current, incomeReward) : amount;
  if (!Number.isFinite(current.cash + credit)) return null;
  return {
    ...current,
    cash: current.cash + credit,
    shopReceiptIds: [...current.shopReceiptIds, transactionId],
    testAdClaimedAt: adReward ? Math.max(current.testAdClaimedAt, now) : current.testAdClaimedAt,
  };
}

export type ShopLedgerKind = 'credit' | 'clawback' | 'restore';

const SHOP_CLAWBACK_ID = /^refund_[0-9a-f]{40}$/;
const SHOP_RESTORE_ID = /^restore_[0-9a-f]{40}$/;

/**
 * The amount a previously applied clawback actually removed, read from the
 * save's receipt history (entry `<clawbackId>=<amount>`), or null when it has
 * not been applied to this save.
 */
export function shopClawbackApplied(current: Game, clawbackId: string): number | null {
  const prefix = `${clawbackId}=`;
  const entry = current.shopReceiptIds.find((id) => id.startsWith(prefix));
  if (!entry) return null;
  const amount = Number(entry.slice(prefix.length));
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : 0;
}

/**
 * Apply a server-verified refund clawback of a store cash credit that was
 * already claimed. It removes at most the whole-number positive balance, so
 * cash never goes below 0 and a save already in debt is untouched. The amount
 * actually removed is stored with the id in the receipt history (which
 * survives reloads and new clubs): a replay is a no-op returning the same save,
 * and the amount is what gets reported back (and later restored if Apple
 * reverses the refund). Returns null for invalid input. Persist before acking.
 */
export function applyShopClawback(
  current: Game,
  clawbackId: string,
  productId: string,
  amount: number,
): Game | null {
  if (!SHOP_CLAWBACK_ID.test(clawbackId) || !findCashShopPack(productId) ||
      !Number.isSafeInteger(amount) || amount < 1 || amount > CASH_SHOP_MAX_REWARD) return null;
  if (shopClawbackApplied(current, clawbackId) !== null) return current;
  const removed = current.cash >= 1 ? Math.min(amount, Math.floor(current.cash)) : 0;
  return {
    ...current,
    cash: current.cash - removed,
    shopReceiptIds: [...current.shopReceiptIds, `${clawbackId}=${removed}`],
  };
}

/**
 * Give back a clawed-back amount after the store reversed the refund. The
 * server sets the amount to exactly what the clawback reported removing.
 * Idempotent through the receipt history. Returns null for invalid input.
 */
export function applyShopRestore(
  current: Game,
  restoreId: string,
  productId: string,
  amount: number,
): Game | null {
  if (!SHOP_RESTORE_ID.test(restoreId) || !findCashShopPack(productId) ||
      !Number.isSafeInteger(amount) || amount < 1 || amount > CASH_SHOP_MAX_REWARD ||
      !Number.isFinite(current.cash + amount)) return null;
  if (current.shopReceiptIds.includes(restoreId)) return current;
  return {
    ...current,
    cash: current.cash + amount,
    shopReceiptIds: [...current.shopReceiptIds, restoreId],
  };
}
