// Win chance as five understandable tiers instead of a percentage (A-DS-30/31, WP06).
// Pure: no React Native imports. Bands and labels come from TUNING `ui.winChanceBands`
// (provisional, A-CFG-10); the engine's winChance() is not changed. Flag: ui.winChanceTiers.
import type { WinChanceBands } from '@/game/contracts/tuningSchema';

export type WinChanceTier = {
  /** 0 = best (Strong favourite) … 4 = worst (Big underdog). */
  readonly index: 0 | 1 | 2 | 3 | 4;
  readonly label: string;
  /** Filled pips out of 5: 5 for the best tier, 1 for the worst. */
  readonly pips: 1 | 2 | 3 | 4 | 5;
  /** VoiceOver text: the tier word, never a number (no false precision). */
  readonly a11y: string;
};

/**
 * Tier for an engine win chance p in [0, 1]. The percentage is rounded exactly like the RC display
 * (Math.round(p * 100)), then compared with the lower bounds: ≥ t0 → tier 0, ≥ t1 → tier 1, …
 */
export function winChanceTier(p: number, bands: WinChanceBands): WinChanceTier {
  const pct = Math.round((Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : 0) * 100);
  let index = bands.thresholds.findIndex(t => pct >= t);
  if (index < 0) index = 4;
  const label = bands.labels[index];
  return { index: index as WinChanceTier['index'], label, pips: (5 - index) as WinChanceTier['pips'], a11y: `Win chance: ${label}` };
}
