// "≈ N min of income" per cash pack (A-NAV-12, A-CFG-19; flag shop.minutesOfIncome, WP04).
// Pure display helper. The amount is computed by the SAME two functions the purchase uses:
// the client sends cashShopReferenceRate(game) with the quote (components/CashShop.tsx), and the
// server credits calculateCashShopReward(productId, referenceRate) (api-server routes/shop.ts).
// Nothing here buys, quotes, credits or changes pack data; rewardMinutes is read live.

import { CASH_SHOP_PACKS, CASH_SHOP_REFERENCE_RATE_FLOOR, calculateCashShopReward } from '@workspace/api-zod';
import { cashShopReferenceRate, type Game } from '../engine';

export type PackIncomeEstimate = {
  identifier: string;
  key: string;
  /** Pack data (lib/api-zod CASH_SHOP_PACKS), never a copy. */
  rewardMinutes: number;
  /** Exactly what a quote for this pack would credit right now. */
  cashAmount: number;
  referenceRate: number;
  /** The rate is the shop's floor (the club's recent income is at or below it). */
  floored: boolean;
  /** "≈ 12 min of income"; at the floor "≈ 12 min at minimum rate" (the club's income is lower,
   *  so "of income" would overstate it; review R1). */
  minutesText: string;
  /** Short amount, at most 4 significant digits (A-DS-11): "≈ $1.234M". */
  amountText: string;
  /** Exact amount (A-DS-15): "$1,234,567". */
  exactText: string;
  a11y: string;
};

const UNITS: [number, string][] = [[1e15, 'Qa'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];

/** Money with at most 4 significant digits: "$950", "$4560", "$12.35K", "$123.5M". */
export function moneySig4(n: number): string {
  if (!Number.isFinite(n)) return n < 0 ? '-$∞' : '$∞';
  const s = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a < 1e4) return `${s}$${Math.round(a)}`;
  if (a >= 1e18) return `${s}$${a.toExponential(3)}`;
  for (let i = UNITS.length - 1; i >= 0; i--) {
    const [v, u] = UNITS[i];
    if (i > 0 && a >= UNITS[i - 1][0]) continue;
    const p = Number((a / v).toPrecision(4));
    // Rounding can carry into the next unit (999.95K -> 1.000M).
    if (p >= 1000 && i > 0) return `${s}$${Number((a / UNITS[i - 1][0]).toPrecision(4))}${UNITS[i - 1][1]}`;
    return `${s}$${p}${u}`;
  }
  return `${s}$${Math.round(a)}`;
}

const grouped = (n: number) => `$${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

export function packIncomeEstimate(g: Game, identifier: string): PackIncomeEstimate | null {
  const pack = CASH_SHOP_PACKS.find(p => p.identifier === identifier);
  if (!pack) return null;
  const reward = calculateCashShopReward(identifier, cashShopReferenceRate(g));
  if (!reward) return null;
  const floored = reward.referenceRate === CASH_SHOP_REFERENCE_RATE_FLOOR;
  const minutesText = floored ? `≈ ${reward.rewardMinutes} min at minimum rate` : `≈ ${reward.rewardMinutes} min of income`;
  const amountText = `≈ ${moneySig4(reward.cashAmount)}`;
  const exactText = grouped(reward.cashAmount);
  return {
    identifier, key: pack.key, rewardMinutes: reward.rewardMinutes, cashAmount: reward.cashAmount, referenceRate: reward.referenceRate, floored,
    minutesText, amountText, exactText,
    a11y: `About ${reward.rewardMinutes} minutes of income, ${exactText}${floored ? ', at the minimum rate' : ''}.`,
  };
}

export const packIncomeEstimates = (g: Game): PackIncomeEstimate[] =>
  CASH_SHOP_PACKS.map(p => packIncomeEstimate(g, p.identifier)).filter((x): x is PackIncomeEstimate => x !== null);

