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

/**
 * A-DS-11: money with at most 4 significant digits: "$1.235M", "$123.5M", "$12.35K", "$4560", "$12.34".
 * Same units as game/money.ts formatMoney; from 1e18 the RC scientific form.
 */
export function moneySig4(n: number): string {
  if (!Number.isFinite(n)) return n < 0 ? '-$∞' : '$∞';
  const s = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a < 1e4) return `${s}$${a.toFixed(a < 100 ? 2 : 0)}`;
  for (let i = 0; i < UNITS.length; i++) {
    const [v, u] = UNITS[i];
    if (a < v) continue;
    const x = a / v;
    let text = x.toFixed(Math.max(0, 4 - String(Math.floor(x)).length));
    // Rounding can add an integer digit (99.996 -> "100.00"): drop one decimal again.
    text = Number(text).toFixed(Math.max(0, 4 - String(Math.floor(Number(text))).length));
    // Rounding can reach 1000 (999.96K): show it in the next larger unit instead.
    if (Number(text) >= 1000) return i > 0 ? `${s}$${(a / UNITS[i - 1][0]).toFixed(3)}${UNITS[i - 1][1]}` : `${s}$${a.toExponential(2)}`;
    return `${s}$${text}${u}`;
  }
  return `${s}$${a.toExponential(2)}`;
}

/**
 * A-DS-11 on buttons, whose captions arrive as text from formatMoney: re-rounds every "$x.yyU" with
 * more than 4 significant digits ("$123.45M" -> "$123.5M"). Display only; at most 0.05 of the last
 * unit off because the input is already rounded. OFF: the text unchanged.
 */
export function sig4Text(text: string, on: boolean = typographyOn()): string {
  if (!on) return text;
  return text.replace(/\$(\d{3})\.(\d{2})(Qa|[KMBT])/g, (_m, i: string, f: string, u: string) => `$${(Number(`${i}.${f}`)).toFixed(1)}${u}`);
}
