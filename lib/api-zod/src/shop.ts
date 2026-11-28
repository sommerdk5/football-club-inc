export const CASH_SHOP_PACKS = [
  {
    identifier: 'club_empire_cash_small_v1',
    key: 'small_investment',
    name: 'Small Investment',
    cash: 10,
  },
  {
    identifier: 'club_empire_cash_club_v1',
    key: 'club_investment',
    name: 'Club Investment',
    cash: 20,
  },
  {
    identifier: 'club_empire_cash_major_v1',
    key: 'major_investment',
    name: 'Major Investment',
    cash: 30,
  },
  {
    identifier: 'club_empire_cash_elite_v1',
    key: 'elite_investment',
    name: 'Elite Investment',
    cash: 40,
  },
  {
    identifier: 'club_empire_cash_empire_v1',
    key: 'empire_investment',
    name: 'Empire Investment',
    cash: 60,
  },
] as const;

export type CashShopPack = (typeof CASH_SHOP_PACKS)[number];

export function findCashShopPack(productId: string): CashShopPack | undefined {
  return CASH_SHOP_PACKS.find((pack) => pack.identifier === productId);
}

export const TEST_AD_CREDIT_ID = 'admob_reward';
export const TEST_AD_REWARD_CASH = 20;
