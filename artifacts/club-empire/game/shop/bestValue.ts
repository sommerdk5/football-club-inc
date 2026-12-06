// F5 "Best value" badge for the cash packs (flag shop.cardsV2; round 3, product review 2.0.0 issue 7).
// Pure display helper, tested headlessly by game/shop-cards.check.ts. Nothing here buys, quotes,
// credits or changes a price, a pack or rewardMinutes.
//
// Rule (owner master order 6.12.2026, F5: "documentable best value"):
//  - value = the pack's actual club cash (the amount a quote would credit now) / the store price SHOWN
//    for that pack (the same product's localized price string);
//  - every pack needs a usable shown price in ONE currency, otherwise no badge;
//  - the shown string must contain the product's numeric price (any common locale format), so the
//    ranking uses exactly what the player sees; if it cannot be matched, no badge;
//  - the best pack must lead the runner-up by at least BEST_VALUE_MIN_LEAD, otherwise (ties, near
//    ties) no badge.
// Never a discount, a "% off", a timer or urgency: the badge only names the pack, nothing else.

export type ValueCandidate = {
  id: string;
  /** Club cash this pack credits now (calculateCashShopReward). */
  cash: number | null | undefined;
  /** The localized store price string exactly as shown (localizedStorePrice); undefined = not shown. */
  priceString: string | null | undefined;
  /** The same store product's numeric price, when the store gives one. */
  price?: number | null;
  /** The same store product's currency code, when the store gives one. */
  currencyCode?: string | null;
};

/** The best pack must give at least 5 % more cash per price unit than the next one. */
export const BEST_VALUE_MIN_LEAD = 0.05;

const NUMBER_RE = /\d(?:[\d.,'   ]*\d)?/g;

/**
 * Every value a localized price string can mean: "$0.99" -> [0.99], "1.299,00 kr" -> [1299],
 * "¥160" -> [160], "1.299" -> [1.299, 1299] (3-decimal currencies vs. a thousands separator).
 * Exactly one number must be in the string; otherwise [] (unknown).
 */
export function storePriceValues(shown: string | null | undefined): number[] {
  if (typeof shown !== 'string') return [];
  const tokens = shown.match(NUMBER_RE) ?? [];
  if (tokens.length !== 1) return [];
  const t = tokens[0].replace(/['   ]/g, '');
  const dots = (t.match(/\./g) ?? []).length;
  const commas = (t.match(/,/g) ?? []).length;
  const num = (s: string) => (/^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN);
  let out: number[];
  if (dots && commas) {
    const dec = t.lastIndexOf('.') > t.lastIndexOf(',') ? '.' : ',';
    const grp = dec === '.' ? ',' : '.';
    if ((t.split(dec).length - 1) !== 1) return [];
    out = [num(t.split(grp).join('').replace(dec, '.'))];
  } else if (dots || commas) {
    const sep = dots ? '.' : ',';
    const parts = t.split(sep);
    if (parts.length > 2) out = parts.slice(1).every(p => p.length === 3) ? [num(parts.join(''))] : [];
    else if (parts[1].length === 3) out = [num(`${parts[0]}.${parts[1]}`), num(parts.join(''))];
    else out = [num(`${parts[0]}.${parts[1]}`)];
  } else out = [num(t)];
  return out.filter(v => Number.isFinite(v) && v > 0);
}

const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(a, b) * 1e-6 + 1e-9;

/** The price the ranking uses: the shown string's value, matched to the numeric price when there is one. */
export function shownPriceValue(c: Pick<ValueCandidate, 'priceString' | 'price'>): number | null {
  const values = storePriceValues(c.priceString);
  if (c.price !== undefined && c.price !== null) {
    if (!Number.isFinite(c.price) || c.price <= 0) return null;
    return values.some(v => close(v, c.price as number)) ? (c.price as number) : null;
  }
  return values.length === 1 ? values[0] : null;
}

/** The id of the pack with clearly the most cash per shown price, or null (no badge). */
export function bestValuePackId(candidates: readonly ValueCandidate[]): string | null {
  if (candidates.length < 2) return null;
  const currencies = new Set(candidates.map(c => (c.currencyCode ?? '').trim().toUpperCase()));
  if (currencies.size !== 1) return null;
  const ranked: { id: string; ratio: number }[] = [];
  for (const c of candidates) {
    const price = shownPriceValue(c);
    if (price === null || typeof c.cash !== 'number' || !Number.isFinite(c.cash) || c.cash <= 0) return null;
    ranked.push({ id: c.id, ratio: c.cash / price });
  }
  ranked.sort((a, b) => b.ratio - a.ratio);
  return ranked[0].ratio >= ranked[1].ratio * (1 + BEST_VALUE_MIN_LEAD) ? ranked[0].id : null;
}
