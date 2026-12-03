import { CASH_SHOP_MAX_REWARD, findCashShopPack, TEST_AD_CREDIT_ID, TEST_AD_REWARD_CASH } from '@workspace/api-zod';
import type { Game } from './engine';

/** Apply only server-provided credits. Persist the returned save before acknowledging. */
export function applyShopCredit(
  current: Game,
  transactionId: string,
  productId: string,
  amount: number,
  now: number,
): Game | null {
  const adReward = productId === TEST_AD_CREDIT_ID;
  if ((!adReward && !findCashShopPack(productId)) ||
      !transactionId || transactionId.length > 255 ||
      !Number.isSafeInteger(amount) || amount < 1 || amount > CASH_SHOP_MAX_REWARD ||
      (adReward && amount !== TEST_AD_REWARD_CASH) ||
      !Number.isFinite(current.cash + amount)) return null;
  if (current.shopReceiptIds.includes(transactionId)) return current;
  return {
    ...current,
    cash: current.cash + amount,
    shopReceiptIds: [...current.shopReceiptIds, transactionId],
    testAdClaimedAt: adReward ? Math.max(current.testAdClaimedAt, now) : current.testAdClaimedAt,
  };
}

const SHOP_REVERSAL_ID = /^refund_[0-9a-f]{40}$/;

/**
 * Apply a server-verified refund clawback of a store cash credit that was
 * already claimed. A clawback never takes cash below 0. The reversal id is kept in the
 * same receipt history as credits (which survives reloads and new clubs), so
 * a replay is a no-op and returns the unchanged save. Returns null for invalid
 * input. Persist the returned save before acknowledging.
 */
export function applyShopReversal(
  current: Game,
  reversalId: string,
  productId: string,
  amount: number,
): Game | null {
  if (!SHOP_REVERSAL_ID.test(reversalId) || !findCashShopPack(productId) ||
      !Number.isSafeInteger(amount) || amount < 1 || amount > CASH_SHOP_MAX_REWARD) return null;
  if (current.shopReceiptIds.includes(reversalId)) return current;
  return {
    ...current,
    // Remove at most the positive balance; a save already in debt is untouched
    // (the clamp must never raise cash).
    cash: current.cash > 0 ? Math.max(0, current.cash - amount) : current.cash,
    shopReceiptIds: [...current.shopReceiptIds, reversalId],
  };
}
