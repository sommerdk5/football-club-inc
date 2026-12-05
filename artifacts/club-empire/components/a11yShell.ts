// WP18 accessibility rules for the Part A UI (A-DS-40/41, A-DS-23). Pure, no React Native.
// Flags a11y.dynamicType and a11y.reduceMotion (WP18); OFF = RC behaviour.

/** A-DS-41: HUD text may grow with Dynamic Type up to 1.3×; rows elsewhere grow and wrap freely. */
export const HUD_MAX_FONT_SCALE = 1.3;
/** maxFontSizeMultiplier for HUD texts; undefined (= no cap, as in RC) with the flag OFF. */
export const hudFontScale = (dynamicType: boolean): number | undefined => (dynamicType ? HUD_MAX_FONT_SCALE : undefined);

/**
 * The matchday ring is 44 pt wide: its clock ("59:59", 12 pt Inter Bold ≈ 34.5 pt) may grow only to
 * 1.1× (≈ 38 pt) and also shrinks to fit. Undefined (RC) with the flag OFF.
 */
export const RING_MAX_FONT_SCALE = 1.1;
export const ringTextScale = (hudScale: number | undefined): number | undefined =>
  (hudScale === undefined ? undefined : Math.min(hudScale, RING_MAX_FONT_SCALE));

/** A-DS-40: with Reduce Motion only fades of at most 120 ms; no scaling, springs or slides. */
export const REDUCED_FADE_MS = 120;
export const reduceMotion = (flag: boolean, osReduceMotion: boolean): boolean => flag && osReduceMotion;
