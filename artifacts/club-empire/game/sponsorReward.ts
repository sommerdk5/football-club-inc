// 2.0.2 (owner decision 30.12.2026; flag sponsor.incomeReward): the optional sponsor message (rewarded ad,
// or the ad-free daily claim) gives 10 minutes of the club's income instead of a flat $20.
// The server still verifies that the ad was watched and keeps its cooldown; it keeps reporting
// TEST_AD_REWARD_CASH (old app versions credit exactly that). This build turns one verified claim into
// SPONSOR_INCOME_MINUTES x the same income rate the cash shop uses (cashShopReferenceRate, floored), never
// less than the old $20. Cash lives in the local save, so a local amount is no weaker than the rest of it.
// Flag OFF: $20, as in 2.0.0.
import { CASH_SHOP_MAX_REWARD, TEST_AD_REWARD_CASH } from '@workspace/api-zod';
import { cashShopReferenceRate, type Game } from './engine';
import { isFeatureEnabled } from './contracts/featureFlags';

export const SPONSOR_INCOME_MINUTES = 10;

export function sponsorIncomeRewardOn(): boolean {
  try { return isFeatureEnabled('sponsor.incomeReward') === true; } catch { return false; }
}

/** Cash one verified sponsor claim gives this club now. */
export function sponsorRewardCash(g: Game | null | undefined, incomeOn: boolean): number {
  if (!incomeOn || !g) return TEST_AD_REWARD_CASH;
  const amount = Math.round(SPONSOR_INCOME_MINUTES * cashShopReferenceRate(g));
  return Number.isSafeInteger(amount) ? Math.min(CASH_SHOP_MAX_REWARD, Math.max(TEST_AD_REWARD_CASH, amount)) : TEST_AD_REWARD_CASH;
}
