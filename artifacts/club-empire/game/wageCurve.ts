// 2.0.2 (owner decision 30.12.2026; flag economy.wageCurveV2): senior wages grow with the SQUARE of
// the level, so every extra level costs more wage than the one before and spreading training pays
// better than maxing one player. Simulated (CLAUDE_REVIEW BESLUTNINGSLOG 30.12.2026): expenses about
// half of income from season 20, net never negative, same progress as 2.0.0.
// Existing clubs (and new ones) move from the old to the new wage over WAGE_PHASE_SEASONS senior
// seasons, counted from the season the curve was first seen (Game.wageCurveFrom).
// Flag OFF: the 2.0.0 wage (level x seniorWage), nothing stored.

import { isFeatureEnabled } from './contracts/featureFlags';

export const WAGE_CURVE_K = 0.0015;
export const WAGE_PHASE_SEASONS = 3;

export function wageCurveOn(): boolean {
  try { return isFeatureEnabled('economy.wageCurveV2') === true; } catch { return false; }
}

/** 0 = old wage, 1 = new wage. Unanchored (curve not seen yet) = 0. */
export function wagePhase(season: number, from: number | undefined): number {
  if (from === undefined || !Number.isFinite(from) || !Number.isFinite(season)) return 0;
  return Math.min(1, Math.max(0, (season - from) / WAGE_PHASE_SEASONS));
}

/** Base wage per minute for a senior of `level` (before the seasonal raise and office discounts). */
export function baseSeniorWage(level: number, oldPerLevel: number, phase: number): number {
  const old = level * oldPerLevel;
  return old + phase * (WAGE_CURVE_K * level * level - old);
}
