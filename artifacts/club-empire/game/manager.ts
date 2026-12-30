// 3.0 prototype (flag manager.prototype; owner decisions 30.12.2026, file 53 + 54): the manager model
// for two stations groups only:
//  - Children training ground: Children no longer train for cash. They get training points every
//    minute from the Children coach, or from the manager while the manager stands there (app open).
//    Coach + manager = "help" x2. Talent (1-5 stars) multiplies the points.
//  - Merchandise stalls (scarves, caps, shirts): a stall sells on matchday only with a seller, or
//    while the manager stands there. Sellers take 20 % commission. Manager at a staffed stall = "help"
//    (demand x1.5).
// Unstaffed stations stand still (owner decision). Offline only staff work (matches never run
// offline anyway). Everything else in the game is unchanged. Flag OFF: nothing here is used.
// Pure: no engine import (engine.ts imports this file).
import { isFeatureEnabled } from './contracts/featureFlags';

export const MGR_STALLS = ['scarf', 'cap', 'shirt'] as const;
export type MgrStall = typeof MGR_STALLS[number];
export type MgrStation = 'train0' | MgrStall;
export const MGR_STATIONS: readonly MgrStation[] = ['train0', ...MGR_STALLS];

export type MgrState = {
  /** Where the manager is (or is walking to). */
  pos: MgrStation;
  /** activeSeconds when the manager arrives at `pos`. Works there only from then on. */
  arriveAt: number;
  /** Children coach level (0 = no coach). */
  coach: number;
  /** Stalls with a hired seller. */
  sellers: MgrStall[];
  /** Training points carried towards each Children player's next level (player id -> points). */
  xp: Record<string, number>;
};

/** Starting values from file 54 (owner approved 30.12.2026). Prices x the division money level. */
export const MGR = Object.freeze({
  walkSeconds: 4,
  coachHire: 32, coachGrowth: 1.3, coachPower: 1.4, coachWage: 0.05,
  sellerHire: 40, commission: 0.2,
  /** Points needed for a level = xpScale x the old cash price of that level. */
  xpScale: 2,
  helpTraining: 2, helpStall: 1.5,
});

export const TALENT_MULT = Object.freeze([0.6, 0.8, 1.0, 1.3, 1.7]);

export function managerOn(): boolean {
  try { return isFeatureEnabled('manager.prototype') === true; } catch { return false; }
}

export const isStall = (s: string): s is MgrStall => (MGR_STALLS as readonly string[]).includes(s);
export const isStation = (s: unknown): s is MgrStation => typeof s === 'string' && (MGR_STATIONS as readonly string[]).includes(s);

/** Talent stars 1..5, fixed per player (20/30/30/15/5 %). */
export function talentStars(identitySeed: number, playerId: number): number {
  // murmur3 finaliser over seed and id: well spread, stable across versions.
  let h = ((identitySeed >>> 0) ^ Math.imul(playerId >>> 0, 0x9e3779b9)) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
  const r = ((h >>> 0) % 1000) / 1000;
  return r < 0.2 ? 1 : r < 0.5 ? 2 : r < 0.8 ? 3 : r < 0.95 ? 4 : 5;
}
export const talentMult = (stars: number) => TALENT_MULT[Math.min(5, Math.max(1, stars)) - 1];

export const coachPower = (level: number) => (level <= 0 ? 0 : Math.pow(MGR.coachPower, level - 1));
/** Price of the next coach level (hire when level = 0). */
export const coachPrice = (level: number, moneyMult: number) => Math.ceil(MGR.coachHire * moneyMult * Math.pow(MGR.coachGrowth, level));
export const coachWage = (level: number, moneyMult: number) => (level <= 0 ? 0 : MGR.coachWage * Math.pow(level, 1.5) * moneyMult);
export const sellerPrice = (moneyMult: number) => Math.ceil(MGR.sellerHire * moneyMult);

export const arrived = (m: MgrState, now: number) => now + 1e-9 >= m.arriveAt;
export const managerAt = (m: MgrState, s: MgrStation, now: number, active: boolean) => active && m.pos === s && arrived(m, now);

/** Training points per minute for one Children player of talent multiplier 1. */
export function childrenPointsPerMinute(m: MgrState, now: number, active: boolean): number {
  const here = managerAt(m, 'train0', now, active);
  if (m.coach > 0) return coachPower(m.coach) * (here ? MGR.helpTraining : 1);
  return here ? 1 : 0;
}

/** How a merchandise stall sells this matchday. */
export function stallMode(m: MgrState, key: MgrStall, now: number, active: boolean): { sells: boolean; demand: number; commission: number } {
  const seller = m.sellers.includes(key), here = managerAt(m, key, now, active);
  if (!seller && !here) return { sells: false, demand: 0, commission: 0 };
  return { sells: true, demand: seller && here ? MGR.helpStall : 1, commission: seller ? MGR.commission : 0 };
}

/**
 * First state when a club first sees the prototype. A brand-new club starts with nothing hired.
 * An existing club keeps what it has (file 53 §5): a Children coach (level 3) and a seller for each
 * stall once its fan shop exists.
 */
export function initialMgr(fresh: boolean, shopBuilt: boolean, now: number): MgrState {
  return { pos: 'train0', arriveAt: now, coach: fresh ? 0 : 3, sellers: !fresh && shopBuilt ? [...MGR_STALLS] : [], xp: {} };
}

export function validMgr(v: unknown): boolean {
  if (v === undefined) return true;
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const m = v as Record<string, unknown>;
  const nat = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
  if (!isStation(m.pos) || !nat(m.arriveAt) || !nat(m.coach) || !Number.isInteger(m.coach) || (m.coach as number) > 200) return false;
  if (!Array.isArray(m.sellers) || !m.sellers.every(isStall) || new Set(m.sellers).size !== m.sellers.length) return false;
  if (!m.xp || typeof m.xp !== 'object' || Array.isArray(m.xp)) return false;
  return Object.entries(m.xp as Record<string, unknown>).every(([k, x]) => /^\d+$/.test(k) && nat(x));
}

export const STATION_LABEL: Record<MgrStation, string> = { train0: 'Children training', scarf: 'Scarf stall', cap: 'Cap stall', shirt: 'Shirt stall' };
