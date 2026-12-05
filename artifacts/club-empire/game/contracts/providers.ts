// Provider functions Part B replaces (MASTER-del-A §3.2, A-CFG-13..16; WP04).
//
// In Part A every provider points at the existing RC 1.2.0 formula in game/engine.ts: no new
// numbers, no new rules. UI code reads economic quantities only through these functions, so Part B
// can swap the implementation (installProviders) without touching the UI (P12d §3.1).
// Providers are pure reads: they never mutate the game.

import { canPromote, capacities, count, saleValue as rcSaleValue, seniorWage, type Game, type Player } from '../engine';

export type PromoteSuggestion = {
  /** Player ids in suggested order (best first). The user may always pick others (A-UX-12). */
  readonly playerIds: readonly number[];
  /** Short English explanation shown next to "Promote best". */
  readonly explanation: string;
};

export type CapacityInfo = {
  /** Shared squad places (RC capacities(g).total; every player uses each shared resource once). */
  readonly total: number;
  /** Players currently using them. */
  readonly used: number;
};

export interface Providers {
  /** A-CFG-13: cash received when selling the player ($). */
  saleValue(g: Game, p: Player): number;
  /** A-CFG-14: the player's wage ($/min). */
  wagePerMin(g: Game, p: Player): number;
  /** A-CFG-15: capacity relevant to a department (places). */
  capacity(g: Game, department: number): CapacityInfo;
  /** A-CFG-16: suggested players to promote out of a department. */
  promoteSuggestion(g: Game, department: number): PromoteSuggestion;
}

/** RC 1.2.0 behaviour, unchanged. */
export const RC_PROVIDERS: Providers = Object.freeze({
  saleValue: (g: Game, p: Player) => rcSaleValue(g, p),
  wagePerMin: (g: Game, p: Player) => seniorWage(g, p),
  // RC has one shared capacity for the whole squad; the department does not change it in Part A.
  capacity: (g: Game, _department: number) => ({ total: capacities(g).total, used: count(g) }),
  promoteSuggestion: (g: Game, department: number) => ({
    playerIds: g.players
      .filter(p => p.department === department && canPromote(g, p))
      .sort((a, b) => b.level - a.level || a.id - b.id)
      .map(p => p.id),
    explanation: 'Highest level first.',
  }),
});

let active: Providers = RC_PROVIDERS;

/** Part B (or a test) installs replacements; missing entries keep the RC implementation. */
export function installProviders(replacements: Partial<Providers>): void {
  active = Object.freeze({ ...RC_PROVIDERS, ...replacements });
}
/** Restores the RC implementation (tests). */
export function resetProviders(): void { active = RC_PROVIDERS; }

export const saleValue = (g: Game, p: Player): number => active.saleValue(g, p);
export const wagePerMin = (g: Game, p: Player): number => active.wagePerMin(g, p);
export const capacity = (g: Game, department: number): CapacityInfo => active.capacity(g, department);
export const promoteSuggestion = (g: Game, department: number): PromoteSuggestion => active.promoteSuggestion(g, department);
