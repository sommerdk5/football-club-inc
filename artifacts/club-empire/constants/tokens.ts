// Design tokens v1.1 (A-DS-14, A-DS-20–24; WP06b). Source: tokens.css v1.1 (design team,
// claude/design-team:CLAUDE_REVIEW/design/H-opfoelgning/tokens.css). Pure data, no React Native.
// The base palette ("Floodlit Saturday", constants/colors.ts) is NOT changed here: v1.1 is additive.
// Values that differ from colors.ts are marked CHANGED and are only used behind ui.designTokensV2.

/** A-DS-14: seven text sizes (pt) and line heights. */
export const TYPE = Object.freeze({
  caption: { size: 12, line: 16 },
  footnote: { size: 13, line: 18 },
  body: { size: 15, line: 21 },
  headline: { size: 17, line: 22 },
  title3: { size: 20, line: 25 },
  title2: { size: 24, line: 30 },
  title1: { size: 32, line: 38 },
} as const);

/** A-DS-14: four display numeral sizes (Big Shoulders). */
export const DISPLAY_SIZES = Object.freeze({ s: 22, m: 30, l: 44, xl: 64 } as const);

/** A-DS-13: text floor; A-DS-11: Big Shoulders from this size, Inter below. */
export const TEXT_FLOOR = 12;
export const DISPLAY_FROM = 15;
/** A-DS-23: minimum touch target (pt) and text contrast. */
export const TAP_MIN = 44;
export const MIN_TEXT_CONTRAST = 4.5;

/** A-DS-21: semantic colour roles. */
export const SEMANTIC = Object.freeze({
  /** CHANGED: +income on light = turf #1B7A43 (colors.ts positive #2E7F45 is 4.3:1 on the background). */
  positive: '#1B7A43',
  positiveOnNavy: '#9BE5AE',
  /** Negative TEXT uses destructive red. */
  negative: '#B3261E',
  negativeOnNavy: '#FFA594',
  /** Fills, dots and badges only; never text on a light background (3.9:1). */
  alert: '#E4482F',
  info: '#2F5BD3',
  goldInk: '#7A5A00',
  navy300: '#A9B3C9',
  navy500: '#3A4C7A',
  navy900: '#0E1830',
} as const);

/**
 * A-DS-22: department colours as tokens (Children, Youth, Talent, Academy, Senior). Talent keeps the
 * current colour until the owner approves raspberry visually (TALENT_PROPOSAL, not used).
 */
export const DEPT = Object.freeze(['#F4C430', '#FF8A3D', '#E4482F', '#4F7CFF', '#14213D'] as const);
export const TALENT_PROPOSAL = Object.freeze({ fill: '#D9467A', ink: '#A3254F' } as const);

/** A-DS-24: defined in Part A, used by Part B features only. */
export const PART_B = Object.freeze({
  transition: '#5B3FA8', transitionSoft: '#ECE6FA',
  farewell: '#2B2141', farewellInk: '#F4C430',
} as const);

/** WCAG relative-luminance contrast ratio of two #RRGGBB colours (A-DS-23 checks). */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
