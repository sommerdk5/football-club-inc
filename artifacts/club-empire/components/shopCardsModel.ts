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

/**
 * Pack card geometry (pt), shared by components/ShopCards.tsx and the layout check (review R1).
 * Two rows: [icon | badge, name, contents] then [price … action], wrapping when they do not fit.
 * outerInset = screen padding (2×14) + the surrounding Card (2×14 padding + 2×1 border).
 */
export const PACK_CARD = Object.freeze({ outerInset: 58, padding: 12, border: 2, icon: 40, gap: 12, rowGap: 8 });

export function packCardWidths(screenWidth: number): { inner: number; text: number } {
  const inner = screenWidth - PACK_CARD.outerInset - 2 * (PACK_CARD.padding + PACK_CARD.border);
  return { inner, text: inner - PACK_CARD.icon - PACK_CARD.gap };
}

/** Conservative width of Inter text (average advance 0.62 em bold, 0.56 em regular; real Inter is narrower). */
export const textWidth = (text: string, size: number, scale: number, bold: boolean): number =>
  text.length * size * scale * (bold ? 0.62 : 0.56);

/** VoiceOver label of a pack card: name, best value, contents, price (review R2). */
export function packCardA11y(name: string, contents: string, price: string | undefined, bestValue: boolean): string {
  return `${name}${bestValue ? ', best value: most club cash for the price' : ''}. ${contents}. Price ${price ?? 'unavailable'}.`;
}
