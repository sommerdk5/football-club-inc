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
