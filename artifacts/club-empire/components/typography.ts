// Typography rules (A-DS-10–15, WP06b). Pure (no React Native), so game/wp06b-typo.check.ts tests
// it headlessly. Everything here returns the RC value unless the flag ui.typographyV2 is ON.
// Flags are build-time; a kill-switch turning ui.typographyV2 OFF applies from the next render
// of each text (module-level StyleSheets keep the start-up value until restart).
import { isFeatureEnabled } from '@/game/contracts/featureFlags';
import { DISPLAY_FROM, TEXT_FLOOR } from '@/constants/tokens';

/** Font family name registered in app/_layout.tsx (assets/fonts/BigShoulders-Bold.ttf, SIL OFL 1.1). */
export const DISPLAY_FONT = 'BigShoulders_700Bold';

export const typographyOn = (): boolean => isFeatureEnabled('ui.typographyV2');

/** A-DS-13: 12 pt floor. OFF: the size unchanged. */
export const fs = (size: number, on: boolean = typographyOn()): number => (on && size < TEXT_FLOOR ? TEXT_FLOOR : size);

/** A-DS-10/11: numbers from 15 pt use Big Shoulders, smaller ones the given Inter family. */
export const numFont = (size: number, inter: string, on: boolean = typographyOn()): string =>
  (on && size >= DISPLAY_FROM ? DISPLAY_FONT : inter);

const UNITS: [number, string][] = [[1e15, 'Qa'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
const UNIT_VALUE: Readonly<Record<string, number>> = Object.freeze({ K: 1e3, M: 1e6, B: 1e9, T: 1e12, Qa: 1e15 });

/**
 * A-DS-11: money with at most 4 significant digits: "$1.235M", "$123.5M", "$12.35K", "$4560", "$12.34".
 * Rounding carries into the next unit ("$999.95M" -> "$1.000B", 9 999.5 -> "$10.00K", 99.995 -> "$100"),
 * so 5 digits are never shown. Same units as game/money.ts formatMoney; from 1e18 the RC scientific form.
 */
export function moneySig4(n: number): string {
  if (!Number.isFinite(n)) return n < 0 ? '-$∞' : '$∞';
  const s = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (Number(a.toFixed(2)) < 100) return `${s}$${a.toFixed(2)}`;
  if (Number(a.toFixed(0)) < 1e4) return `${s}$${a.toFixed(0)}`;
  // Round to 4 significant digits on the value itself (a / 10^(e-3)), not on a / unit, so binary
  // fractions such as 9.9995 do not round down. A carry to 10 000 moves one decade (and maybe a unit) up.
  let e = Math.floor(Math.log10(a));
  let m = Math.round(a / 10 ** (e - 3));
  if (m < 1000) { e -= 1; m = Math.round(a / 10 ** (e - 3)); }
  if (m >= 1e4) { e += 1; m = Math.round(m / 10); }
  if (e >= 18) return `${s}$${a.toExponential(2)}`;
  const unitExp = Math.floor(e / 3) * 3;
  const dec = 3 - (e - unitExp);
  return `${s}$${(m / 10 ** dec).toFixed(dec)}${UNITS[UNITS.length - unitExp / 3][1]}`;
}

/**
 * Exactly the shapes game/money.ts formatMoney produces: "$12.34", "$4560", "$12.3K", "$1.23M" … "$1.23Qa"
 * (optionally "-$"). Anything else is left alone: store prices ("$149.99", "$1,299.00", "$4.900"),
 * other currencies and scientific amounts. The amount must not touch a letter, digit, "$", "." or "," on
 * the left, and on the right neither a letter/digit nor a "." or "," that starts more digits, so sentence
 * punctuation after an amount ("$123.45M.") is fine.
 */
const FORMAT_MONEY_RE = /(^|[^\w.,$-])(-?)\$(\d{1,2}\.\d{2}|\d{3,5}|\d{1,4}\.\dK|\d{1,4}\.\d{2}(?:M|B|T|Qa))(?!\w|[.,]\d)/g;

/**
 * A-DS-11 for text holding formatMoney amounts (button captions). Every formatMoney amount is parsed
 * back and shown again with moneySig4. The HUD goes through the same path (hudMoney in
 * components/ui.tsx = sig4Text(money(n))), so one amount always reads the same in the HUD and on a
 * button. Display only: the input is already rounded, so the result can be up to half a unit of the
 * input's last digit further off. Captions that are not from formatMoney (store prices) must also use
 * Btn's `raw`. OFF: the text unchanged.
 */
export function sig4Text(text: string, on: boolean = typographyOn()): string {
  if (!on) return text;
  return text.replace(FORMAT_MONEY_RE, (_m, pre: string, sign: string, body: string) => {
    const unit = body.match(/(Qa|[KMBT])$/)?.[1];
    const num = Number(unit ? body.slice(0, -unit.length) : body);
    return pre + moneySig4((sign ? -1 : 1) * num * (unit ? UNIT_VALUE[unit] : 1));
  });
}
