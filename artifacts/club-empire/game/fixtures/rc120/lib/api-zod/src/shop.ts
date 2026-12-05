// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of lib/api-zod/src/shop.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
export const CASH_SHOP_PACKS = [
  {
    identifier: 'club_empire_cash_small_v1',
    key: 'small_investment',
    name: 'Small Investment',
    rewardMinutes: 12,
  },
  {
    identifier: 'club_empire_cash_club_v1',
    key: 'club_investment',
    name: 'Club Investment',
    rewardMinutes: 30,
  },
  {
    identifier: 'club_empire_cash_major_v1',
    key: 'major_investment',
    name: 'Major Investment',
    rewardMinutes: 70,
  },
  {
    identifier: 'club_empire_cash_elite_v1',
    key: 'elite_investment',
    name: 'Elite Investment',
    rewardMinutes: 150,
  },
  {
    identifier: 'club_empire_cash_empire_v1',
    key: 'empire_investment',
    name: 'Empire Investment',
    rewardMinutes: 340,
  },
] as const;

export const CASH_SHOP_REFERENCE_RATE_FLOOR = 4.45;
export const CASH_SHOP_MAX_REWARD = 2_000_000_000;

export type CashShopPack = (typeof CASH_SHOP_PACKS)[number];

export function findCashShopPack(productId: string): CashShopPack | undefined {
  return CASH_SHOP_PACKS.find((pack) => pack.identifier === productId);
}

export function calculateCashShopReward(productId: string, netCashPerMinute: number) {
  const pack = findCashShopPack(productId);
  if (!pack || !Number.isFinite(netCashPerMinute)) return undefined;
  const referenceRate = Math.max(CASH_SHOP_REFERENCE_RATE_FLOOR, netCashPerMinute);
  const cashAmount = Math.round(referenceRate * pack.rewardMinutes);
  if (!Number.isSafeInteger(cashAmount) || cashAmount < 1 || cashAmount > CASH_SHOP_MAX_REWARD) {
    return undefined;
  }
  return { cashAmount, referenceRate, rewardMinutes: pack.rewardMinutes };
}

export const TEST_AD_CREDIT_ID = 'admob_reward';
export const TEST_AD_REWARD_CASH = 20;
