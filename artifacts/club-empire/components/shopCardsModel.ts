// F5 shop cards (flag shop.cardsV2): pure data for components/ShopCards.tsx, tested headlessly by
// game/shop-cards.check.ts. Icons are Feather glyph names (@expo/vector-icons, already bundled).

export type ShopIconName =
  | 'dollar-sign' | 'briefcase' | 'trending-up' | 'award' | 'star' | 'slash' | 'tv' | 'file-text';

export const SHOP_ICON = Object.freeze({
  cash: 'dollar-sign',
  removeAds: 'slash',
  sponsor: 'tv',
  terms: 'file-text',
} as const satisfies Record<string, ShopIconName>);

/** Icon and relative size (1–5) per pack key (lib/api-zod CASH_SHOP_PACKS order). Display only. */
export const PACK_VISUALS: Readonly<Record<string, { icon: ShopIconName; tier: number }>> = Object.freeze({
  small_investment: { icon: 'dollar-sign', tier: 1 },
  club_investment: { icon: 'briefcase', tier: 2 },
  major_investment: { icon: 'trending-up', tier: 3 },
  elite_investment: { icon: 'award', tier: 4 },
  empire_investment: { icon: 'star', tier: 5 },
});

/** How the badge is chosen, shown in "Purchase info and terms" whenever a badge is shown. */
export const BEST_VALUE_NOTE =
  'Best value marks the pack with the most club cash for its store price, compared across the prices shown here.';
