// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/league/strength.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
// Team strength (G6, G10). Transparent, no tactics, no manual line-up.
//
//   strength = mean rating of the best `format` players x coach bonus x facility bonus
//
// G10 principle: purchases may only give an INDIRECT head start through investments made
// with in-game cash (coaches, pitch, clubhouse, kit). The inputs below are deliberately
// typed as narrow Picks of the game: this module cannot read cash, shopReceiptIds,
// purchase history, pack counts, claimed rewards or Remove Ads (the latter is not even in
// the save). league-purchase.check.ts proves strength is identical with and without them.

import type { Game } from '../engine';
import type { LeagueConfig } from './config';

export type StrengthInputs = {
  facilities: Pick<Game['facilities'], 'coaches' | 'pitch' | 'clubhouse' | 'equipment'>;
  /** Only the head count is used (capacity per player). */
  playerCount: number;
  /** g.config.promotion: department entry/cap levels used to normalise ratings. */
  promotion: readonly number[];
};

export function strengthInputs(g: Pick<Game, 'facilities' | 'players' | 'config'>): StrengthInputs {
  const f = g.facilities;
  return {
    facilities: { coaches: f.coaches, pitch: f.pitch, clubhouse: f.clubhouse, equipment: f.equipment },
    playerCount: g.players.length,
    promotion: g.config.promotion,
  };
}

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** Rating 1..span of a player in youth department d. */
export function playerRating(cfg: LeagueConfig, promotion: readonly number[], d: number, level: number): number {
  const entry = d === 0 ? 1 : promotion[d - 1];
  const cap = promotion[d];
  const span = cfg.ratingSpan[d];
  if (!(cap > entry)) return 1;
  return 1 + (span - 1) * clamp((level - entry) / (cap - entry), 0, 1);
}

export function boosts(cfg: LeagueConfig, x: StrengthInputs) {
  const n = Math.max(1, x.playerCount);
  const coachRatio = (x.facilities.coaches * 5) / n;
  const equipmentRatio = x.facilities.equipment / n;
  const coach = 1 + Math.min(cfg.coachCap, cfg.coachPerSlack * Math.max(0, coachRatio - 1));
  const facility = 1 + Math.min(cfg.facilityCap,
    cfg.pitchPerLevel * Math.max(0, x.facilities.pitch - 1)
    + cfg.clubhousePerLevel * Math.max(0, x.facilities.clubhouse - 1)
    + cfg.equipmentPerSlack * clamp(equipmentRatio - 1, 0, 1));
  return { coach, facility, total: coach * facility };
}

/** Strength of a side, or null when it cannot field `format` players (walkover). */
export function teamStrength(cfg: LeagueConfig, x: StrengthInputs, d: number, levels: readonly number[]): number | null {
  const n = cfg.format[d];
  if (levels.length < n) return null;
  const best = [...levels].sort((a, b) => b - a).slice(0, n);
  const q = best.reduce((s, l) => s + playerRating(cfg, x.promotion, d, l), 0) / n;
  return q * boosts(cfg, x).total;
}

/** Median opponent strength of division `div` (geometric ladder, bottom -> top). */
export function ladder(cfg: LeagueConfig, d: number, div: number): number {
  const D = cfg.divisions[d], lo = cfg.juniorBottom[d], hi = cfg.juniorTop[d];
  if (D <= 1) return hi;
  return lo * Math.pow(hi / lo, (D - clamp(div, 1, D)) / (D - 1));
}

export const expectedGoals = (base: number, a: number, b: number) => clamp(base * Math.pow(a / Math.max(0.05, b), 0.9), 0.08, 6);

