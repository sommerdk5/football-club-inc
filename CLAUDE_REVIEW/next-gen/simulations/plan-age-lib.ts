// Plan alder (01-aldersmodel-og-oekonomi.md): age model, positions, recruitment centre quality, transition group,
// transfer value curve and club strategies as an OVERLAY on the unchanged RC 1.2.0 engine.
//
// Never modifies game code, config defaults or saves. What the overlay does (and an implementation would do in the engine):
//   - side-car state per player (age, position, stars = potential, years in club, senior entry age, purchase info);
//   - "club year" clock: ends with the Senior season when the Senior league is active, otherwise every 12 shared
//     matchdays (ls.cal.md). Offline never plays matchdays, so nobody ages offline (offline settlement unchanged);
//   - re-places new recruits (engine adds Children L1) into an age-appropriate junior department, start level and position;
//   - promotes juniors only when level cap AND age allow it; Senior intake is a policy decision (25 cap kept);
//   - overage juniors: promote -> transition group (no match play, time limited) -> auto-sale at a fair value;
//   - senior decline after 31 (optional) and a retirement table to age 40 (engine's own retirement draw, config patched);
//   - transfer value V = min(0.75 R(L), 0.6 R(L) A(age) T(stars) Msat) for seniors (R = senior training cost 15 -> L),
//     plus a quota-limited "potential fee" for juniors/young seniors (ME-scaled, >= 2 club years in the club);
//   - market purchases (FFP 30 % of last club year's earned income, max 2/yr, 2-yr resale cooldown);
//   - positions (GK/DEF/MID/FWD) with an auto-picked XI: own strength is position-weighted. Because the engine's match
//     formula only uses the ratio own/opponent (expectedGoals(a/b)), the overlay scales all opponents by S_engine/S_pos
//     for the matchday, which is exactly equivalent to playing with S_pos;
//   - optional E1 market wages + wage budget (02 E1), legend coaches, recruitment centre levels (Tillæg 2).
// The engine's auto-recruit, matches, prizes, fans, offline reconcile and g.rng are used as they are.
import {
  act, createGame, economy, clubStrength, count, matchSeconds, leagueEligibility, capacities, moneyMult,
  activeAdvance, offlineSettle, emptyFlows, cashShopReferenceRate, calculateCashShopReward, CASH_SHOP_PACKS, OFFICES, ownsOffice,
  type Game, type Flows,
} from '../../simulations/economy-lib';
import { officeReason, officePrice } from '../../../artifacts/club-empire/game/offices';
import {
  sponsorReady, upgradeCost, divisionStrength, MILESTONES, facilityPrice, stadiumPrice, matchdayForecast, GOODS, expectedDemand, STANDS,
  type Action, type Player, type StadiumKey,
} from '../../../artifacts/club-empire/game/engine';
import { RivalPool, RIVALS_V2, applyRivals, expectedGoals, baselineField, emptyRow, mulberry } from './plan-div1-lib';

// ---------------------------------------------------------------------------------------------------------------
// Model parameters
// ---------------------------------------------------------------------------------------------------------------
export const POS = ['GK', 'DEF', 'MID', 'FWD'] as const;
export type Pos = 0 | 1 | 2 | 3;
/** Auto-picked XI (no formations): 1 GK, 4 DEF, 4 MID, 2 FWD. */
export const XI_SLOTS = [1, 4, 4, 2];
/** Target squad shares (auto-balance + random draw). 25 seniors ~ 3 GK, 8 DEF, 8 MID, 6 FWD. */
export const POS_SHARE = [0.12, 0.32, 0.32, 0.24];

export type Model = {
  key: string;
  age: boolean;               // false = RC 1.2.0 squad model (baseline)
  bands: [number, number][];  // age band per department 0..4
  playUp: number;             // promotion allowed when age >= band min of next dept - playUp
  recruitW: number[];         // recruitment weights over unlocked junior departments 0..3
  retire: { from: number; risk: number[] };
  decline: number[] | null;   // level loss per club year at age >= 31,33,35 (share of level)
  tgSlots: number; tgMatchdays: number; // transition group
  quota: number;              // potential-fee sales per club year
  positions: boolean; posPenalty: { out: number; gk: number }; gkWeight: number;
  recruitMode: 'random' | 'balance';
  e1: boolean;                // 02 E1 market wages + 40 % wage budget
  coach: boolean;             // legend coaches
  centre: boolean;            // recruitment centre levels raise start level + stars (Tillæg 2)
  /** need-based auto-recruitment: pause the engine's auto-recruit while juniors >= perYear x junior age years */
  needRecruit: number;
  /** graduate fee (ME x star factor) for auto-sales beyond the potential quota, max gradCap per club year */
  gradFee: number; gradCap: number;
  /** migration grace: juniors that existed before the age model do not age out during the first N club years */
  grace: number;
  /** star-based training discount (potential) */
  stars: boolean;
  /** training cost multiplier per star (1..5); > 1 is charged (never below 0 cash) */
  starCost: number[];
  /** migration phase-in: migrated overage juniors processed per club year (undefined = all at once) */
  migWave?: number;
};
const RETIRE_40 = { from: 33, risk: [0.08, 0.12, 0.18, 0.25, 0.35, 0.5, 0.7, 1] };
const RETIRE_RC = { from: 33, risk: [0.1, 0.2, 0.35, 0.6, 1] };
export const BANDS_OWNER: [number, number][] = [[5, 8], [9, 12], [13, 15], [16, 18], [19, 40]];
const BASE_MODEL: Model = {
  key: 'A', age: true, bands: BANDS_OWNER, playUp: 2, recruitW: [0.45, 0.25, 0.17, 0.13], retire: RETIRE_40,
  decline: [0.005, 0.01, 0.02], tgSlots: 5, tgMatchdays: 6, quota: 6, positions: true, posPenalty: { out: 0.85, gk: 0.55 }, gkWeight: 1.5,
  recruitMode: 'balance', e1: false, coach: false, centre: true, grace: 3, needRecruit: 5, gradFee: 0.01, gradCap: 12, stars: true, starCost: [1.06, 1.02, 1, 0.95, 0.9],
};
export const MODELS: Record<string, Model> = {
  BASE: { ...BASE_MODEL, key: 'BASE', age: false, positions: false, decline: null, retire: RETIRE_RC, centre: false },
  A: BASE_MODEL,                                                          // recommended package
  A_nopos: { ...BASE_MODEL, key: 'A_nopos', positions: false },
  A_nodecl: { ...BASE_MODEL, key: 'A_nodecl', decline: null },
  A_rc37: { ...BASE_MODEL, key: 'A_rc37', retire: RETIRE_RC },             // engine retirement table (max 37)
  A_notg: { ...BASE_MODEL, key: 'A_notg', tgSlots: 0 },                   // no transition group: overage = immediate auto-sale
  A_strict: { ...BASE_MODEL, key: 'A_strict', playUp: 0 },               // no playing up: promotion only at band age
  A_random: { ...BASE_MODEL, key: 'A_random', recruitMode: 'random' },
  A_e1: { ...BASE_MODEL, key: 'A_e1', e1: true },
  BASE_e1: { ...BASE_MODEL, key: 'BASE_e1', age: false, positions: false, decline: null, retire: RETIRE_RC, centre: false, e1: true },
  A_coach: { ...BASE_MODEL, key: 'A_coach', coach: true },
  A_nocentre: { ...BASE_MODEL, key: 'A_nocentre', centre: false },
  A_noneed: { ...BASE_MODEL, key: 'A_noneed', needRecruit: 0 },
  A_nograd: { ...BASE_MODEL, key: 'A_nograd', gradFee: 0 },
  A_nostars: { ...BASE_MODEL, key: 'A_nostars', stars: false },
  A_gen: { ...BASE_MODEL, key: 'A_gen', starCost: [1, 1, 0.95, 0.9, 0.85] },   // generous star discount (first draft)
  A_min: { ...BASE_MODEL, key: 'A_min', stars: false, decline: null, positions: false, centre: false, needRecruit: 0, retire: RETIRE_RC, gradFee: 0 },
};

// Stars (potential, 1..5): training cost multiplier (refund) and value factor. Hard rule: value <= 0.6 R(L) < min production cost 0.9 * 0.955 R(L) = 0.86 R(L) (5 stars + 3 legend coaches).
export const STAR_P0 = [0.25, 0.35, 0.25, 0.12, 0.03];
export const STAR_P10 = [0.05, 0.2, 0.35, 0.28, 0.12];
export const STAR_COST = [1.06, 1.02, 1, 0.95, 0.9]; // recommended (A); A_gen = [1,1,.95,.9,.85]
export const STAR_VALUE = [0.85, 0.95, 1, 1.1, 1.25];
export const VALUE_K = Number(process.env.AGE_K ?? 0.45), VALUE_CAP = 0.6;
/** Remaining-career factor A(age): non-increasing, so no player can be bought and later sold dearer at the same level. */
export function ageFactor(age: number) {
  const t: Record<number, number> = { 24: 0.95, 25: 0.9, 26: 0.82, 27: 0.74, 28: 0.65, 29: 0.56, 30: 0.47, 31: 0.38, 32: 0.3, 33: 0.22, 34: 0.15, 35: 0.1 };
  return age <= 23 ? 1 : t[age] ?? 0.06;
}
/** Potential fee (ME units) by department for the quota sale, per star; diminishing per sale in the club year. */
export const POT_FEE = [0, 0, 0.03, 0.06, 0.06];
export const POT_DIMIN = [1, 0.8, 0.6, 0.45, 0.35, 0.25];
/** Recruitment centre: price of level k -> k+1 (game $), effect s(k) = 1 - 0.85^(k-1) (diminishing, max 0.77). */
export const CENTRE_MAX = 10;
export const centrePrice = (k: number) => 60 * Math.pow(4, k - 1);
export const centreS = (k: number) => 1 - Math.pow(0.85, Math.max(0, k - 1));

// ---------------------------------------------------------------------------------------------------------------
// Side-car state
// ---------------------------------------------------------------------------------------------------------------
export type Meta = { age: number; pos: Pos; stars: number; joined: number; se?: number; bought?: number; boughtYear?: number; tg?: number; migrated?: boolean; snr?: number };
export type Counters = {
  years: number; bottleneckYears: number; bottleneckSize: number; maxBottleneck: number; tgEntries: number; tgAuto: number; tgResolved: number;
  lost: number; lostValuable: number; retired: number; sold: number; soldPot: number; bought: number; overQuotaRelease: number;
  incSenior: number; incPot: number; incAuto: number; incGrad: number; grads: number; spendBuy: number; spendCentre: number; starRefund: number; wages: number; wageRefund: number;
  coachCost: number; decisionsReq: number; decisionsOpt: number; promotedS: number; homegrownS: number; posHoles: number; posHoleYears: number;
  noGkMatchdays: number; matchdays: number; multiBlock: number; capBlockedYears: number; debtSteps: number; centreLevel: number;
};
export const emptyCounters = (): Counters => ({
  years: 0, bottleneckYears: 0, bottleneckSize: 0, maxBottleneck: 0, tgEntries: 0, tgAuto: 0, tgResolved: 0, lost: 0, lostValuable: 0, retired: 0,
  sold: 0, soldPot: 0, bought: 0, overQuotaRelease: 0, incSenior: 0, incPot: 0, incAuto: 0, incGrad: 0, grads: 0, spendBuy: 0, spendCentre: 0, starRefund: 0, wages: 0, wageRefund: 0,
  coachCost: 0, decisionsReq: 0, decisionsOpt: 0, promotedS: 0, homegrownS: 0, posHoles: 0, posHoleYears: 0, noGkMatchdays: 0, matchdays: 0,
  multiBlock: 0, capBlockedYears: 0, debtSteps: 0, centreLevel: 1,
});
export type AgeState = {
  meta: Map<number, Meta>; year: number; lastTickMd: number; knownNext: number; rng: () => number;
  potSalesYear: number; gradYear: number; seniorSalesYear: number; buysYear: number; earnedYear: number; earnedLast: number; ffpSpent: number;
  coaches: number; coachCandidates: number; centre: number; c: Counters; scoutsYear: number; recruitCap: number;
};

const h32 = (a: number, b: number) => { let x = (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x27d4eb2f, 0xc2b2ae35)) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0; x ^= x >>> 12; return (x >>> 0) / 4294967296; };
const pick = (p: number[], u: number) => { let a = 0; for (let i = 0; i < p.length; i++) { a += p[i]; if (u < a) return i; } return p.length - 1; };
export const ENTRY = (g: Game, d: number) => d === 0 ? 1 : g.config.promotion[d - 1];

export function starDist(st: AgeState, M: Model) {
  const s = M.centre ? centreS(st.centre) : 0;
  return STAR_P0.map((p, i) => p + (STAR_P10[i] - p) * s);
}
function posDeficit(g: Game, st: AgeState): Pos {
  const n = [0, 0, 0, 0];
  for (const p of g.players) { const m = st.meta.get(p.id); if (m) n[m.pos] += p.department >= 2 ? 1.5 : 1; } // weight the near-senior pipeline
  const tot = n.reduce((a, b) => a + b, 0) || 1;
  let best: Pos = 0, gap = -Infinity;
  for (let i = 0; i < 4; i++) { const d = POS_SHARE[i] - n[i] / tot; if (d > gap) { gap = d; best = i as Pos; } }
  return best;
}

export function newAgeState(g: Game, M: Model, seed: number): AgeState {
  const st: AgeState = {
    meta: new Map(), year: 0, lastTickMd: g.ls?.cal.md ?? 0, knownNext: g.nextId, rng: mulberry(seed * 104729 + 7),
    potSalesYear: 0, gradYear: 0, seniorSalesYear: 0, buysYear: 0, earnedYear: 0, earnedLast: 0, ffpSpent: 0, coaches: 0, coachCandidates: 0,
    centre: Math.max(1, g.facilities.recruitment), c: emptyCounters(), scoutsYear: 0, recruitCap: Infinity,
  };
  // Starting five (createGame: Children L1) get ages/positions like recruits.
  for (const p of g.players) st.meta.set(p.id, migrateMeta(g, p, M, st));
  return st;
}

/** Deterministic assignment for players that exist before the age model (also used for the 5 starters):
 *  age from department band, level progress and an id hash; position balanced per department by hash rank; stars by hash. */
export function migrateMeta(g: Game, p: Player, M: Model, st: AgeState, migrated = false): Meta {
  const d = p.department, [lo, hi] = M.bands[d];
  const u = h32(g.identitySeed ?? 1, p.id);
  let age: number;
  if (d === 4) age = p.age ?? 18;
  else {
    const entry = ENTRY(g, d), cap = g.config.promotion[d];
    const prog = cap > entry ? Math.min(1, Math.max(0, (p.level - entry) / (cap - entry))) : 0;
    const w = hi - lo + 1;
    // Mostly hash (spreads cohorts), nudged by level progress; players at the cap are never put at the very top
    // of the band by progress alone (spreads the first age-out wave).
    age = lo + Math.min(w - 1, Math.floor(u * w * 0.75 + prog * w * 0.25));
  }
  const pos = (Math.floor(h32(p.id, 0x5eed) * 1e6) % 100) / 100;
  return { age, pos: pick(POS_SHARE, pos) as Pos, stars: 1 + pick(STAR_P0, h32(p.id, 0x57a2)), joined: st.year - (migrated ? 2 : 0), migrated, se: d === 4 ? Math.min(age, 18) : undefined, snr: d === 4 ? Math.max(0, age - 18) : undefined };
}

// ---------------------------------------------------------------------------------------------------------------
// Values
// ---------------------------------------------------------------------------------------------------------------
const Rcache = new Map<number, number>();
/** Senior training cost from the senior entry level (15) to level L, exactly with engine.upgradeCost (stars ignored). */
export function R(g: Game, L: number) {
  if (Rcache.has(L)) return Rcache.get(L)!;
  let n = 0; const p = { id: -1, name: '', department: 4, team: 0, level: 15 } as Player;
  for (let l = g.config.promotion[3]; l < L; l++) { p.level = l; n += upgradeCost(g, p); }
  Rcache.set(L, n); return n;
}
export function ME(g: Game) {
  const r = g.league.reports;
  const mean = r.length ? r.reduce((n, x) => n + x.net, 0) / r.length : 0;
  return Math.max(g.config.prizeBase * moneyMult(g) / 12, mean);
}
export function seniorValue(g: Game, st: AgeState, p: Player, extraSales = 0) {
  const m = st.meta.get(p.id)!; const n = st.seniorSalesYear + extraSales;
  const sat = n < 4 ? 1 : Math.pow(0.85, n - 3);
  const v = Math.min(VALUE_CAP * R(g, p.level), VALUE_K * R(g, p.level) * ageFactor(m.age) * STAR_VALUE[m.stars - 1] * sat);
  return Math.max(Math.floor(p.level * g.config.transferPerLevel), v);
}
/** Potential fee: juniors in Talent/Academy (and seniors <= 21 at level < 40) after >= 2 club years in the club; quota per year. */
export function potentialFee(g: Game, st: AgeState, p: Player, M: Model, extra = 0) {
  const m = st.meta.get(p.id)!; const k = st.potSalesYear + extra;
  if (!M.age || k >= Math.min(M.quota, POT_DIMIN.length) || st.year - m.joined < 2) return 0;
  const d = p.department === 4 ? (m.age <= 21 && p.level < 40 ? 4 : -1) : p.department;
  if (d < 0 || !POT_FEE[d]) return 0;
  return ME(g) * POT_FEE[d] * STAR_VALUE[m.stars - 1] * (m.stars >= 4 ? (m.stars === 5 ? 2 : 1.4) : 1) * POT_DIMIN[k];
}
export function saleValue(g: Game, st: AgeState, p: Player, M: Model) {
  if (!M.age) return p.department === 4 ? Math.floor(p.level * g.config.transferPerLevel) : 0;
  const m = st.meta.get(p.id);
  if (m?.boughtYear !== undefined && st.year - m.boughtYear < 2) return 0; // resale cooldown (only a release is possible)
  const pf = potentialFee(g, st, p, M);
  const sv = p.department === 4 ? seniorValue(g, st, p) : 0;
  return Math.max(pf, sv);
}

/** Sell (remove) players at their current value. kind: 'senior' | 'pot' | 'auto'. Returns the new game. */
export function sellPlayers(g: Game, st: AgeState, ids: number[], M: Model, why: 'opt' | 'auto'): Game {
  let cash = g.cash; const gone = new Set<number>();
  for (const id of ids) {
    const p = g.players.find(x => x.id === id); if (!p) continue;
    const pf = potentialFee(g, st, p, M), sv = p.department === 4 ? seniorValue(g, st, p) : 0;
    const m = st.meta.get(id);
    const cooldown = m?.boughtYear !== undefined && st.year - m.boughtYear < 2;
    let v = 0;
    if (!cooldown && M.age) {
      if (pf > sv) { v = pf; st.potSalesYear++; st.c.soldPot++; if (why === 'auto') st.c.incAuto += v; else st.c.incPot += v; }
      else if (sv > 0) { v = sv; if (p.department === 4) { st.seniorSalesYear++; st.c.sold++; st.c.incSenior += v; } }
      // Graduate fee: an auto-sale beyond the quota still pays a small fair fee (bounded per club year).
      // Migration phase-in (optional, M.migWave): migrated players leaving at age-out always get the graduate fee (no cap).
      if (v <= 0 && why === 'auto' && M.migWave && m?.migrated) { v = ME(g) * M.gradFee * STAR_VALUE[m.stars - 1]; st.c.grads++; st.c.incGrad += v; }
      if (v <= 0 && why === 'auto' && M.gradFee > 0 && st.gradYear < M.gradCap && m && st.year - m.joined >= 2) { v = ME(g) * M.gradFee * STAR_VALUE[m.stars - 1]; st.gradYear++; st.c.grads++; st.c.incGrad += v; }
    } else if (!M.age) { v = p.department === 4 ? Math.floor(p.level * g.config.transferPerLevel) : 0; st.c.incSenior += v; }
    if (v <= 0) { st.c.lost++; if (m && m.stars >= 4) st.c.lostValuable++; if (why === 'auto') st.c.overQuotaRelease++; }
    cash += v; gone.add(id); st.earnedYear += 0; // transfer income is not FFP "earned" income
  }
  if (!gone.size) return g;
  for (const id of gone) st.meta.delete(id);
  return { ...g, cash, players: g.players.filter(p => !gone.has(p.id)) } as Game;
}

// ---------------------------------------------------------------------------------------------------------------
// Positions and strength
// ---------------------------------------------------------------------------------------------------------------
export function pickXI(g: Game, st: AgeState, M: Model) {
  const entry = Math.min(g.config.promotion[3], 15);
  const sen = g.players.filter(p => p.department === 4).map(p => ({ p, r: Math.max(1, p.level - entry + 1), pos: st.meta.get(p.id)?.pos ?? 2 }));
  const used = new Set<number>(); const slots: { slot: number; id: number; eff: number; out: boolean }[] = [];
  for (let s = 0; s < 4; s++) {
    const own = sen.filter(x => x.pos === s).sort((a, b) => b.r - a.r).slice(0, XI_SLOTS[s]);
    for (const x of own) { used.add(x.p.id); slots.push({ slot: s, id: x.p.id, eff: x.r, out: false }); }
  }
  // Fallback: empty slots get the best remaining players out of position (never a permanent block).
  for (let s = 0; s < 4; s++) {
    let need = XI_SLOTS[s] - slots.filter(x => x.slot === s).length;
    while (need-- > 0) {
      const rest = sen.filter(x => !used.has(x.p.id)).map(x => ({ x, eff: x.r * (s === 0 || x.pos === 0 ? M.posPenalty.gk : M.posPenalty.out) })).sort((a, b) => b.eff - a.eff)[0];
      if (!rest) break;
      used.add(rest.x.p.id); slots.push({ slot: s, id: rest.x.p.id, eff: rest.eff, out: true });
    }
  }
  return slots;
}
export function posStrength(g: Game, st: AgeState, M: Model) {
  const xi = pickXI(g, st, M);
  if (!xi.length) return { S: 0.1, holes: 0, noGk: true };
  const w = (s: number) => s === 0 ? M.gkWeight : 1;
  const S = xi.reduce((n, x) => n + w(x.slot) * x.eff, 0) / xi.reduce((n, x) => n + w(x.slot), 0) * Math.sqrt(xi.length / 11);
  return { S: Math.max(0.1, S), holes: xi.filter(x => x.out).length, noGk: !xi.some(x => x.slot === 0 && !x.out) };
}

// ---------------------------------------------------------------------------------------------------------------
// Recruits: re-place engine recruits (Children L1) into an age-appropriate department, start level, position, stars
// ---------------------------------------------------------------------------------------------------------------
export function placeRecruits(g: Game, st: AgeState, M: Model, forcedPos?: Pos): Game {
  if (g.nextId <= st.knownNext) return g;
  const fresh = g.players.filter(p => p.id >= st.knownNext);
  st.knownNext = g.nextId;
  if (!fresh.length) return g;
  if (!M.age) { for (const p of fresh) st.meta.set(p.id, { age: 18, pos: 2, stars: 3, joined: st.year }); return g; }
  const players = g.players.map(p => ({ ...p }));
  let cash = g.cash;
  const extraCost = [0, 4, 13, 38];
  const freshIds = new Set(fresh.map(p => p.id));
  for (const p of players) {
    if (!freshIds.has(p.id) || p.department !== 0) continue;
    const open = [0, 1, 2, 3].filter(d => g.unlocked[d]);
    const w = open.map(d => M.recruitW[d]); const tw = w.reduce((a, b) => a + b, 0);
    const d = open[pick(w.map(x => x / tw), st.rng())];
    const [lo, hi] = M.bands[d];
    const age = lo + Math.floor(st.rng() * (hi - lo + 1));
    const entry = ENTRY(g, d), cap = g.config.promotion[d], range = cap - entry;
    let level = entry;
    if (M.centre) {
      // Start level: entry + 45 % of the range x s(k), +-20 % triangular spread, clipped to <= entry + 60 % of the range (never the cap).
      const s = centreS(st.centre);
      const tri = (st.rng() + st.rng() - 1) * 0.2 * range;
      level = Math.round(Math.min(entry + 0.6 * range, Math.max(entry, entry + 0.45 * range * s + tri)));
    }
    if (d > 0 && cash >= extraCost[d]) cash -= extraCost[d];
    p.department = d; p.level = level; p.team = 0;
    const pos: Pos = forcedPos ?? (M.recruitMode === 'balance' ? posDeficit({ ...g, players } as Game, st) : pick(POS_SHARE, st.rng()) as Pos);
    st.meta.set(p.id, { age, pos, stars: 1 + pick(starDist(st, M), st.rng()), joined: st.year });
  }
  return { ...g, cash, players } as Game;
}

// ---------------------------------------------------------------------------------------------------------------
// Autopilot (copy of RC sim.ts choose(), made age- and position-aware). Promotions into Senior are left to the policy.
// ---------------------------------------------------------------------------------------------------------------
function tryAct(g: Game, a: Action): Game | null { const r = act(g, a); return r.game !== g ? r.game : null; }
export function canPromoteAge(g: Game, st: AgeState, M: Model, p: Player) {
  if (p.department >= 4 || p.level < g.config.promotion[p.department] || !g.unlocked[p.department + 1]) return false;
  if (!M.age) return true;
  const m = st.meta.get(p.id); if (!m || m.tg !== undefined && p.department !== 3) return false;
  return m.age >= M.bands[p.department + 1][0] - M.playUp;
}
function choose(g: Game, st: AgeState, M: Model): Game | null {
  if (g.cash < 0) return null;
  const juniorsReady = g.players.filter(p => p.department < 3 && canPromoteAge(g, st, M, p)).map(p => p.id);
  const attempts: Action[] = [];
  if (!M.age) attempts.push({ type: 'promote', ids: g.players.map(p => p.id) });
  else if (juniorsReady.length) attempts.push({ type: 'promote', ids: juniorsReady });
  for (const milestone of MILESTONES) if (!g.claimed.includes(milestone.id) && milestone.eligible(g)) attempts.push({ type: 'claim', id: milestone.id });
  const next = g.unlocked.findIndex(u => !u);
  if (next > 0 && g.players.some(p => p.department === next - 1 && p.level >= g.config.promotion[next - 1])) {
    for (const k of ['clubhouse', 'lockers', 'pitch'] as const) if (g.facilities[k] < next + 1) return tryAct(g, { type: 'buy', key: k });
    return tryAct(g, { type: 'unlock', department: next });
  }
  if (!g.stadiumOwned && count(g, 4) >= 11) return tryAct(g, { type: 'build-stadium' });
  const cap = capacities(g);
  if (count(g) >= cap.total) {
    const order = ['coaches', 'balls', 'equipment', 'lockers', 'clubhouse', 'pitch'] as const;
    attempts.push({ type: 'buy', key: order.reduce((a, k) => cap[k] < cap[a] ? k : a, order[0]) });
  } else if (g.players.filter(p => p.department < 4).length < st.recruitCap) attempts.push({ type: 'recruit' });
  if (g.facilities.recruitment === 0 && g.cash > facilityPrice(g, 'recruitment') * 2) attempts.push({ type: 'buy', key: 'recruitment' });
  if (facilityPrice(g, 'social') < g.cash * 0.3 && facilityPrice(g, 'social') < g.config.socialIncome * moneyMult(g) * 60) attempts.push({ type: 'buy', key: 'social' });
  const f = matchdayForecast(g); const fixes: StadiumKey[] = []; const elig = leagueEligibility(g).eligible;
  if (elig && f.demand > f.capacity) fixes.push(STANDS.reduce((a, k) => g.stadium[k] < g.stadium[a] ? k : a, STANDS[0]));
  if (f.cover.toilets < 1) fixes.push('toilets'); if (f.cover.food < 1) fixes.push('food');
  if (f.cover.parking < 1) fixes.push('parking'); if (f.cover.staff < 1) fixes.push('staff');
  if (g.stadium.shop < g.stadium.food / 2) fixes.push('shop');
  if (g.stadium.marketing < 1 + g.league.history.length / 4) fixes.push('marketing');
  if (elig && GOODS.some(x => g.stock[x.key] < expectedDemand(g, x.key) * 2)) attempts.push({ type: 'refill' });
  for (const k of fixes) if (elig && stadiumPrice(g, k) < g.cash * 0.5) attempts.push({ type: 'stadium', key: k });
  for (const a of attempts) { const r = tryAct(g, a); if (r) return r; }
  // Training: the XI first (position-picked when positions are on), then successors, then juniors below their cap.
  let lead: Player[];
  if (M.positions) { const xi = new Set(pickXI(g, st, M).map(x => x.id)); lead = g.players.filter(p => xi.has(p.id) && !p.retiring); }
  else lead = g.players.filter(p => p.department === 4 && !p.retiring).sort((a, b) => b.level - a.level).slice(0, 11);
  if (!lead.length) lead = g.players.filter(p => p.department < 4 && p.level < g.config.promotion[p.department]).sort((a, b) => b.department - a.department || b.level - a.level).slice(0, 1);
  const ageing = lead.some(p => p.department === 4 && (p.age ?? 18) >= g.config.retirementFromAge - 4);
  const succ = ageing ? g.players.filter(p => p.department === 4 && !p.retiring && !lead.includes(p)).sort((a, b) => (a.age ?? 18) - (b.age ?? 18)).slice(0, 6) : [];
  const juniors = M.age ? g.players.filter(p => p.department < 4 && p.level < g.config.promotion[p.department]).map(p => p.id) : [];
  return tryAct(g, { type: 'upgrade', ids: [...lead, ...succ].map(p => p.id), amount: 1 })
    ?? (juniors.length ? tryAct(g, { type: 'upgrade', ids: juniors, amount: 1 }) : null)
    ?? tryAct(g, { type: 'upgrade', ids: g.players.map(p => p.id), amount: 1 });
}
/** Star discount on training (refund of the level costs paid this action) + legend-coach discount. */
function refundTraining(before: Game, after: Game, st: AgeState, M: Model) {
  if (!M.age || !M.stars) return after;
  const was = new Map(before.players.map(p => [p.id, p.level]));
  let refund = 0; const tmp = { id: -1, name: '', department: 0, team: 0, level: 1 } as Player;
  const coachDisc = M.coach ? 0.015 * st.coaches : 0;
  for (const p of after.players) {
    const l0 = was.get(p.id); if (l0 === undefined || p.level <= l0) continue;
    const m = st.meta.get(p.id); const disc = 1 - (m ? M.starCost[m.stars - 1] : 1) * (1 - coachDisc);
    if (disc === 0) continue;
    tmp.department = p.department;
    for (let l = l0; l < p.level; l++) { tmp.level = l; refund += upgradeCost(after, tmp) * disc; }
  }
  if (refund === 0) return after;
  if (refund < 0) refund = Math.max(refund, -Math.max(0, after.cash)); // surcharge never pushes cash below 0
  st.c.starRefund += refund;
  return { ...after, cash: after.cash + refund } as Game;
}
/** E1 wage budget: undo senior training beyond 40 % of ME (02 enforceWageBudget). */
export const wageBill = (g: Game) => 50 * moneyMult(g) * g.players.reduce((n, p) => n + (p.department === 4 ? Math.pow(1.08, p.level - 100) : 0), 0);
function enforceE1(before: Game, g: Game, st: AgeState) {
  const cap = 0.4 * ME(g);
  if (wageBill(g) <= cap) return g;
  const was = new Map(before.players.map(p => [p.id, p.level]));
  g = { ...g, players: g.players.map(p => ({ ...p })) } as Game;
  let refunded = 0;
  for (let i = 0; i < 5000 && wageBill(g) > cap; i++) {
    const up = g.players.filter(p => p.department === 4 && was.has(p.id) && p.level > was.get(p.id)!).sort((a, b) => b.level - a.level)[0];
    if (!up) break;
    up.level--; refunded += upgradeCost(g, up);
  }
  st.c.wageRefund += refunded;
  return { ...g, cash: g.cash + refunded } as Game;
}
export function autopilotStep(g: Game, st: AgeState, M: Model, maxActions = 40) {
  let decisions = 0, train = 0;
  if (sponsorReady(g)) { const r = act(g, { type: 'sponsor' }); if (r.game !== g) { g = r.game; decisions++; } }
  for (const o of OFFICES) {
    if (ownsOffice(g, o.key) || officeReason(g, o.key)) continue;
    if (g.cash >= officePrice(g, o.key) * 3) { const r = act(g, { type: 'office', key: o.key }); if (r.game !== g) { g = r.game; decisions++; } }
  }
  for (let i = 0; i < maxActions; i++) {
    const n = choose(g, st, M);
    if (!n) break;
    let n2 = refundTraining(g, n, st, M);
    if (M.e1) n2 = enforceE1(g, n2, st);
    if (n2.players.length !== g.players.length || n2.nextId !== g.nextId) n2 = placeRecruits(n2, st, M);
    if (JSON.stringify(n2.facilities) !== JSON.stringify(g.facilities) || n2.players.length !== g.players.length) decisions++; else train++;
    g = n2;
  }
  return { g, decisions, train };
}

// ---------------------------------------------------------------------------------------------------------------
// Strategies (policies). Decisions are counted: required = season-end confirm + forced choices; optional = sales/buys.
// ---------------------------------------------------------------------------------------------------------------
export type Strategy = 'BASE' | 'AUTO' | 'TF' | 'SK' | 'HK' | 'BAL';
export type CentrePlan = 'none' | 'balanced' | 'heavy' | 'dev' | 'meBal' | 'meHeavy';
type Rank = (p: Player, m: Meta) => number;
const seniorsOf = (g: Game) => g.players.filter(p => p.department === 4);

/** Promote ready Academy players into free Senior slots, best first (rank). */
function seniorIntake(g: Game, st: AgeState, M: Model, rank: Rank, limit = 25): Game {
  const free = Math.min(limit, 25) - count(g, 4);
  if (free <= 0 || !g.unlocked[4]) return g;
  const ready = g.players.filter(p => p.department === 3 && canPromoteAge(g, st, M, p)).sort((a, b) => rank(b, st.meta.get(b.id)!) - rank(a, st.meta.get(a.id)!)).slice(0, free);
  if (!ready.length) return g;
  const r = act(g, { type: 'promote', ids: ready.map(p => p.id) });
  if (r.game === g) return g;
  const out = { ...r.game, players: r.game.players.map(p => ({ ...p })) } as Game;
  for (const p of out.players) {
    const m = st.meta.get(p.id);
    if (p.department === 4 && m && m.se === undefined) {
      p.age = m.age; m.se = m.age; m.snr = 0; delete m.tg; st.c.promotedS++; if (!m.bought) st.c.homegrownS++;
    }
  }
  return out;
}
/** Value of a senior to the club's sport: level, younger better, needed position better. */
function needRank(g: Game, st: AgeState, M: Model): Rank {
  const n = [0, 0, 0, 0]; for (const p of seniorsOf(g)) n[st.meta.get(p.id)?.pos ?? 2]++;
  const target = [3, 8, 8, 6];
  return (p, m) => p.level + 4 * m.stars + (M.positions && n[m.pos] < target[m.pos] ? 12 : 0) - (m.age > 30 ? 2 * (m.age - 30) : 0);
}
/** Market offers for this club year (seeded on the overlay RNG). */
function offers(g: Game, st: AgeState) {
  const xi = seniorsOf(g).map(p => p.level).sort((a, b) => b - a).slice(0, 11);
  const avg = xi.length ? xi.reduce((a, b) => a + b, 0) / xi.length : 30;
  return Array.from({ length: 6 }, () => {
    const age = 20 + Math.floor(st.rng() * 12); const stars = 1 + pick(STAR_P0, st.rng());
    const level = Math.max(15, Math.round(avg * (0.85 + 0.25 * st.rng())));
    const price = 1.15 * R(g, level) * Math.max(ageFactor(age), 0.45) * STAR_VALUE[stars - 1] + 0.05 * ME(g);
    return { age, stars, level, pos: pick(POS_SHARE, st.rng()) as Pos, price };
  });
}
function buy(g: Game, st: AgeState, M: Model, o: ReturnType<typeof offers>[number]): Game {
  const budget = 0.3 * st.earnedLast - st.ffpSpent;
  if (st.buysYear >= 2 || o.price > budget || o.price > g.cash || count(g, 4) >= 25) return g;
  const id = g.nextId;
  const p: Player = { id, name: `Signing ${id}`, department: 4, team: 0, level: o.level, age: o.age };
  st.meta.set(id, { age: o.age, pos: o.pos, stars: o.stars, joined: st.year, se: o.age, snr: 0, bought: o.price, boughtYear: st.year });
  st.buysYear++; st.ffpSpent += o.price; st.c.bought++; st.c.spendBuy += o.price; st.c.decisionsOpt++;
  st.knownNext = id + 1;
  return { ...g, cash: g.cash - o.price, nextId: id + 1, players: [...g.players, p] } as Game;
}

/** Club-year end: age juniors, decline, strategy sales/buys, overage handling, metrics. */
export function clubYearEnd(g: Game, st: AgeState, M: Model, S: Strategy, seniorSeasonEnded: boolean): Game {
  st.year++; st.c.years++;
  st.earnedLast = st.earnedYear; st.earnedYear = 0; st.ffpSpent = 0; st.buysYear = 0; st.potSalesYear = 0; st.gradYear = 0; st.seniorSalesYear = 0; st.scoutsYear = 0;
  if (!M.age) return g;
  g = { ...g, players: g.players.map(p => ({ ...p })) } as Game;
  // 1) Ageing. Seniors were aged by the engine at its season end; sync. Otherwise (no senior season) age everyone here.
  for (const p of g.players) {
    const m = st.meta.get(p.id); if (!m) continue;
    if (p.department === 4) { if (seniorSeasonEnded) m.age = p.age ?? m.age; else { m.age++; p.age = m.age; } m.snr = (m.snr ?? 0) + 1; }
    else m.age++;
  }
  // 2) Decline (level loss) for older seniors.
  if (M.decline) for (const p of g.players) {
    const m = st.meta.get(p.id); if (!m || p.department !== 4 || m.age < 31) continue;
    const r = m.age >= 35 ? M.decline[2] : m.age >= 33 ? M.decline[1] : M.decline[0];
    p.level = Math.max(15, p.level - Math.max(1, Math.round(p.level * r)));
  }
  // 3) Legend coaches: retired homegrown seniors with >= 10 senior seasons become candidates (max 3 coaches).
  // (candidates are counted at retirement in the run loop; here the club hires one if a slot is free)
  if (M.coach && st.coachCandidates > 0 && st.coaches < 3) { st.coaches++; st.coachCandidates--; st.c.decisionsOpt++; }
  // 4) Strategy: sales and buys (optional decisions; a mass sale counts as one decision).
  const rank = needRank(g, st, M);
  const sens = () => seniorsOf(g).map(p => ({ p, m: st.meta.get(p.id)! })).filter(x => x.m);
  const readyN = () => g.players.filter(p => p.department === 3 && p.level >= g.config.promotion[3] && (st.meta.get(p.id)?.age ?? 0) >= M.bands[4][0] - M.playUp).length;
  const xiIds = () => new Set(pickXI(g, st, M).map(x => x.id));
  const sellBatch = (ids: number[]) => { if (ids.length) { g = sellPlayers(g, st, ids, M, 'opt'); st.c.decisionsOpt++; } };
  const ofs = offers(g, st);
  if (S === 'TF') {
    // Talent factory: keep the squad young. Sell non-XI seniors >= 25 to open slots for ready talents; quota-sell surplus academy.
    const xi = xiIds(); const room = readyN() - (25 - count(g, 4));
    sellBatch(sens().filter(x => !xi.has(x.p.id) && x.m.age >= 25).sort((a, b) => b.m.age - a.m.age).slice(0, Math.max(0, room + 1)).map(x => x.p.id));
    const surplus = g.players.filter(p => p.department === 3 && (st.meta.get(p.id)?.stars ?? 0) <= 3 && potentialFee(g, st, p, M) > 0).sort((a, b) => potentialFee(g, st, b, M) - potentialFee(g, st, a, M)).slice(0, Math.max(0, M.quota - 2));
    sellBatch(surplus.map(p => p.id));
  } else if (S === 'SK') {
    // Big club: buy the best offers within FFP, make room by selling the oldest non-XI seniors (>= 31).
    for (const o of ofs.sort((a, b) => b.level - a.level)) {
      if (count(g, 4) >= 25) { const xi = xiIds(); const old = sens().filter(x => !xi.has(x.p.id) && x.m.age >= 31).sort((a, b) => b.m.age - a.m.age)[0]; if (old) sellBatch([old.p.id]); }
      g = buy(g, st, M, o);
    }
  } else if (S === 'HK') {
    // Trading club: sell everyone outside the XI at 26+, and XI players at 28+ when a replacement is ready; buy young (<= 23) offers.
    const xi = xiIds();
    sellBatch(sens().filter(x => (!xi.has(x.p.id) && x.m.age >= 26) || (xi.has(x.p.id) && x.m.age >= 28 && readyN() > 0)).map(x => x.p.id));
    for (const o of ofs.filter(o => o.age <= 23).sort((a, b) => b.stars - a.stars || b.level - a.level)) g = buy(g, st, M, o);
    const surplus = g.players.filter(p => p.department === 3 && potentialFee(g, st, p, M) > 0).sort((a, b) => potentialFee(g, st, b, M) - potentialFee(g, st, a, M)).slice(0, M.quota);
    sellBatch(surplus.map(p => p.id));
  } else if (S === 'BAL') {
    // Balanced: open a slot for each ready 3+ star talent by selling the weakest-value non-XI senior aged >= 29; buy one if the XI has a hole.
    const xi = xiIds();
    const goodReady = g.players.filter(p => p.department === 3 && p.level >= g.config.promotion[3] && (st.meta.get(p.id)?.stars ?? 0) >= 3 && (st.meta.get(p.id)?.age ?? 0) >= 18).length;
    const room = goodReady - (25 - count(g, 4));
    sellBatch(sens().filter(x => !xi.has(x.p.id) && x.m.age >= 29).sort((a, b) => rank(a.p, a.m) - rank(b.p, b.m)).slice(0, Math.max(0, room)).map(x => x.p.id));
    const ps = posStrength(g, st, M);
    if (ps.holes > 0 || sens().filter(x => !x.p.retiring).length < 11) { const o = ofs.sort((a, b) => b.level - a.level)[0]; if (o) g = buy(g, st, M, o); }
    const surplus = g.players.filter(p => p.department === 3 && (st.meta.get(p.id)?.stars ?? 0) <= 2 && potentialFee(g, st, p, M) > 0).slice(0, 3);
    sellBatch(surplus.map(p => p.id));
  }
  // 5) Junior promotions (level + age) and Senior intake into free slots.
  g = seniorIntake(g, st, M, rank);
  // 6) Overage juniors.
  const over0 = () => g.players.filter(p => p.department < 4 && (st.meta.get(p.id)?.age ?? 0) > M.bands[p.department][1] && !(st.meta.get(p.id)!.migrated && st.year <= M.grace));
  // Migration phase-in: at most M.migWave migrated overage juniors are processed per club year (oldest, best first); the rest wait.
  const over = () => {
    const all = over0();
    if (!M.migWave) return all;
    const mig = all.filter(p => st.meta.get(p.id)!.migrated).sort((a, b) => st.meta.get(b.id)!.age - st.meta.get(a.id)!.age || b.level - a.level).slice(0, M.migWave);
    return [...all.filter(p => !st.meta.get(p.id)!.migrated), ...mig];
  };
  let ready = 0, forced = 0;
  for (const p of over()) {
    const m = st.meta.get(p.id)!;
    // Under-levelled overage juniors are trained to the cap (cheap) so they can move on.
    if (p.level < g.config.promotion[p.department]) { const r = act(g, { type: 'upgrade', ids: [p.id], amount: 'max' }); if (r.game !== g) { g = refundTraining(g, r.game, st, M); } }
    const q = g.players.find(x => x.id === p.id)!;
    if (q.department < 3 && canPromoteAge(g, st, M, q)) { const r = act(g, { type: 'promote', ids: [q.id] }); if (r.game !== g) g = r.game; continue; }
    if (q.department === 3) ready++;
    if (m.tg === undefined && countTg(g, st) < M.tgSlots) { m.tg = M.tgMatchdays; st.c.tgEntries++; continue; }
    if (m.tg === undefined) { forced++; g = sellPlayers(g, st, [q.id], M, 'auto'); st.c.tgAuto++; }
  }
  // Players still too young/low for their next step but overage below Academy are rare (trained above); no cascade possible.
  const blocked = [0, 1, 2, 3].filter(d => g.players.some(p => p.department === d && (st.meta.get(p.id)?.age ?? 0) > M.bands[d][1] && st.meta.get(p.id)?.tg === undefined && !st.meta.get(p.id)?.migrated)).length;
  if (blocked >= 2) st.c.multiBlock++;
  const free = 25 - count(g, 4);
  const readyAll = g.players.filter(p => p.department === 3 && p.level >= g.config.promotion[3] && (st.meta.get(p.id)?.age ?? 0) >= 18).length;
  if (readyAll > free) { st.c.bottleneckYears++; st.c.bottleneckSize += readyAll - free; st.c.maxBottleneck = Math.max(st.c.maxBottleneck, readyAll - free); }
  const ps = posStrength(g, st, M); if (M.positions && ps.holes > 0) { st.c.posHoleYears++; st.c.posHoles += ps.holes; }
  // Required decision: one season-end overview confirm per club year (all defaults pre-filled); +1 if forced sales happened.
  st.c.decisionsReq += 1 + (forced > 0 ? 1 : 0);
  void ready;
  return g;
}
const countTg = (g: Game, st: AgeState) => g.players.filter(p => st.meta.get(p.id)?.tg !== undefined && p.department < 4).length;

/** Per matchday: transition group countdown -> auto-sale; resolve by promotion when a Senior slot is free. */
export function matchdayTick(g: Game, st: AgeState, M: Model, S: Strategy): Game {
  if (!M.age) return g;
  const tg = g.players.filter(p => p.department < 4 && st.meta.get(p.id)?.tg !== undefined);
  if (!tg.length) return g;
  const rank = needRank(g, st, M);
  const before = count(g, 4);
  g = seniorIntake(g, st, M, (p, m) => rank(p, m) + (m.tg !== undefined ? 1000 : 0));
  if (count(g, 4) > before) st.c.tgResolved += count(g, 4) - before;
  const due: number[] = [];
  for (const p of g.players) { const m = st.meta.get(p.id); if (!m || m.tg === undefined || p.department >= 4) continue; m.tg--; if (m.tg <= 0) due.push(p.id); }
  if (due.length) { g = sellPlayers(g, st, due, M, 'auto'); st.c.tgAuto += due.length; }
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------------------------------------------
export type Profile = 'free' | 'dolphin' | 'whale' | 'casual';
export const PRICE_DKK: Record<number, number> = { 0: 9, 1: 19, 2: 39, 3: 79, 4: 179 };
export const CHECKPOINTS = [10, 25, 50, 100, 250, 500, 1000];
export type RunOpts = { model: string; strategy: Strategy; profile: Profile; seed: number; hours: number; centrePlan?: CentrePlan; start?: { g: Game; st?: AgeState; migrate?: boolean }; rivals?: boolean; onYear?: (g: Game, st: AgeState, h: number) => void };

export function runAge(o: RunOpts) {
  const M = MODELS[o.model];
  let g: Game = o.start ? o.start.g : createGame(o.seed);
  if (M.age) g = { ...g, config: { ...g.config, retirementFromAge: M.retire.from, retirementRisk: M.retire.risk } } as Game;
  const st = o.start?.st ?? newAgeState(g, M, o.seed);
  if (o.start?.migrate) { st.meta.clear(); for (const p of g.players) st.meta.set(p.id, migrateMeta(g, p, M, st, true)); st.knownNext = g.nextId; st.lastTickMd = g.ls?.cal.md ?? 0; }
  const pool = o.rivals === false ? null : new RivalPool(RIVALS_V2, o.seed * 7919 + 17);
  const step = matchSeconds(g), stepsPerHour = 3600 / step;
  const clock = { now: o.seed }; const f: Flows = emptyFlows();
  const centrePlan: CentrePlan = o.centrePlan ?? 'balanced';
  let spent = 0, packCash = 0, packs = 0, lastPackHour = -1, autoDec = 0, train = 0;
  let prevSeason = g.league.season, minCash = Infinity;
  const seasons: { h: number; division: number; position: number }[] = [];
  const cps: any[] = [];
  let titles = 0, div1Seasons = 0, firstDiv1: number | null = null, relegD1 = 0;
  const startEarned = () => f.matchNet + f.prize + f.passiveIncome + f.sponsor + f.claims;
  let lastEarned = 0;
  const total = Math.round(o.hours * stepsPerHour);
  for (let s = 1; s <= total; s++) {
    const hour = (s - 1) / stepsPerHour, h = Math.floor(hour);
    if (o.profile === 'dolphin' && h % 10 === 0 && h !== lastPackHour) { g = buyPack(g, 3); lastPackHour = h; }
    if (o.profile === 'whale' && h !== lastPackHour) { g = buyPack(g, 4); lastPackHour = h; }
    // Recruitment centre investment (Tillæg 2): buy the next level when it costs <= share of cash.
    if (M.centre && centrePlan !== 'none' && st.centre < (centrePlan === 'dev' ? 2 : centrePlan === 'balanced' || centrePlan === 'meBal' ? 6 : CENTRE_MAX) && g.facilities.recruitment > 0) {
      // 'meBal'/'meHeavy': recommended pricing in matchday equivalents (0.5 ME x 1.6^(k-1)), so the centre stays a decision late.
      const mePriced = centrePlan === 'meBal' || centrePlan === 'meHeavy';
      const price = mePriced ? (g.league.reports.length ? 0.5 * ME(g) * Math.pow(1.6, st.centre - 1) : Infinity) : centrePrice(st.centre), share = centrePlan === 'heavy' || centrePlan === 'meHeavy' ? 0.6 : 0.25;
      if (g.cash > 0 && price <= g.cash * share) { g = { ...g, cash: g.cash - price, facilities: { ...g.facilities, recruitment: st.centre + 1 } } as Game; st.centre++; st.c.spendCentre += price; st.c.centreLevel = st.centre; st.c.decisionsOpt++; }
    }
    if (M.age && M.needRecruit > 0 && ownsOffice(g, 'recruitment')) {
      const years = g.unlocked.slice(0, 4).reduce((n, u, d) => n + (u ? M.bands[d][1] - M.bands[d][0] + 1 : 0), 0);
      const juniors = g.players.filter(p => p.department < 4).length, target = M.needRecruit * years;
      if (!g.recruitmentPaused && juniors >= target) g = act(g, { type: 'recruitment-toggle' }).game;
      else if (g.recruitmentPaused && juniors < target * 0.9) g = act(g, { type: 'recruitment-toggle' }).game;
      st.recruitCap = target;
    } else st.recruitCap = Infinity;
    const r = autopilotStep(g, st, M); g = r.g; autoDec += r.decisions; train += r.train;
    if (M.age) g = seniorIntake(g, st, M, needRank(g, st, M));
    else g = g; // baseline promotes inside the RC autopilot
    const retiring = new Set(g.players.filter(p => p.department === 4 && p.retiring).map(p => p.id));
    const retMeta = new Map([...retiring].map(id => [id, st.meta.get(id)]));
    // Position-weighted strength: scale opponents for this matchday (exactly equivalent, see header).
    let factor = 1;
    const mdBefore = g.ls?.cal.md ?? 0, seasonBefore = g.league.season, repBefore = g.league.reports.at(-1)?.id ?? -1;
    if (M.positions && leagueEligibility(g).eligible) {
      const ps = posStrength(g, st, M), se = clubStrength(g);
      factor = se / ps.S;
      if (ps.noGk) st.c.noGkMatchdays++;
      g = { ...g, league: { ...g.league, opponents: g.league.opponents.map(x => ({ ...x, strength: x.strength * factor })) } } as Game;
    }
    const cashBeforeAdv = g.cash;
    g = activeAdvance(g, step, f);
    if (factor !== 1 && g.league.season === seasonBefore) g = { ...g, league: { ...g.league, opponents: g.league.opponents.map(x => ({ ...x, strength: x.strength / factor })) } } as Game;
    void cashBeforeAdv;
    g = placeRecruits(g, st, M);
    if (o.profile === 'casual' && s % 3 === 0) { g = offlineSettle(g, clock, 5.75 * 3600, f).game; g = placeRecruits(g, st, M); } else clock.now += step * 1000;
    // Retirements (engine) + legend-coach candidates.
    for (const id of retiring) if (!g.players.some(x => x.id === id)) { st.c.retired++; const m = retMeta.get(id); if (m && !m.bought && (m.snr ?? 0) >= 10) st.coachCandidates = Math.min(3, st.coachCandidates + 1); st.meta.delete(id); }
    // Matchday hooks.
    const newRep = g.league.reports.filter(x => x.id > repBefore);
    if (newRep.length) {
      st.c.matchdays += newRep.length;
      if (M.e1) { const w = Math.min(Math.max(0, g.cash), wageBill(g)); g = { ...g, cash: g.cash - w } as Game; st.c.wages += w; }
      if (M.coach && st.coaches) { const c = Math.min(Math.max(0, g.cash), 0.01 * ME(g) * st.coaches); g = { ...g, cash: g.cash - c } as Game; st.c.coachCost += c; }
    }
    if (M.age && (g.ls?.cal.md ?? 0) > mdBefore) g = matchdayTick(g, st, M, o.strategy);
    // Senior season end (+ rivals V2 and playoff, as plan 02).
    let seniorEnded = false;
    if (g.league.season > prevSeason) {
      seniorEnded = true;
      for (const hs of g.league.history.slice(-(g.league.season - prevSeason))) {
        seasons.push({ h: +(s / stepsPerHour).toFixed(2), division: hs.division, position: hs.position });
        if (hs.division === 1) { div1Seasons++; if (hs.position === 1) titles++; if (hs.relegated) relegD1++; }
        if (pool) {
          pool.step(hs.division === 1 && hs.position === 1);
          const S = clubStrength(g);
          if (hs.division === 2 && hs.position === 2 && g.league.division === 2) {
            const d1 = pool.rivals.filter(x => x.inDiv1).sort((a, c) => a.q - c.q);
            if (playoff(S, divisionStrength(g, 1) * d1[1].q, pool.rng)) g = setDivision(g, 1, pool);
          } else if (hs.division === 1 && hs.position === 6) {
            if (!playoff(S, divisionStrength(g, 2) * (0.9 + 0.2 * pool.rng()), pool.rng)) { g = setDivision(g, 2, pool); relegD1++; }
          }
        }
      }
      prevSeason = g.league.season;
      if (pool && g.league.division === 1 && g.league.round === 0) g = applyRivals(g, pool);
      if (firstDiv1 === null && g.league.best <= 1) firstDiv1 = +(s / stepsPerHour).toFixed(2);
    }
    // Club year: Senior season end when active, else every 12 shared matchdays.
    const md = g.ls?.cal.md ?? 0;
    const active = leagueEligibility(g).eligible;
    if ((seniorEnded && M.age) || (seniorEnded && !M.age) || (!active && md - st.lastTickMd >= 12)) {
      st.lastTickMd = md;
      const e = startEarned(); st.earnedYear = e - lastEarned; lastEarned = e;
      g = clubYearEnd(g, st, M, o.strategy, seniorEnded);
      o.onYear?.(g, st, hour);
    }
    if (g.cash < 0) st.c.debtSteps++;
    minCash = Math.min(minCash, g.cash);
    const hh = s / stepsPerHour;
    if (CHECKPOINTS.includes(hh) || hh === o.hours) {
      const earned = startEarned();
      const transfers = st.c.incSenior + st.c.incPot + st.c.incAuto + st.c.incGrad;
      const ps = posStrength(g, st, M);
      const byD = [0, 1, 2, 3, 4].map(d => count(g, d));
      const ages = seniorsOf(g).map(p => st.meta.get(p.id)?.age ?? p.age ?? 18);
      cps.push({
        h: hh, cash: Math.round(g.cash), minCash: Math.round(minCash), div: g.league.division, best: g.league.best, titles, div1Seasons, relegD1, firstDiv1,
        S: +clubStrength(g).toFixed(1), Spos: +ps.S.toFixed(1), holes: ps.holes, ME: Math.round(ME(g)), earned: Math.round(earned), transfers: Math.round(transfers),
        transferShare: +(transfers / Math.max(1, earned + transfers)).toFixed(4), packs, packCash: Math.round(packCash), spent,
        dec: { auto: autoDec, req: st.c.decisionsReq, opt: st.c.decisionsOpt, train }, c: { ...st.c }, byD, seniorAgeMean: ages.length ? +(ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1) : 0,
        training: Math.round(f.spend.training ?? 0), centre: st.centre, coaches: st.coaches,
      });
    }
  }
  function buyPack(x: Game, idx: number): Game {
    const rw = calculateCashShopReward(CASH_SHOP_PACKS[idx].identifier, cashShopReferenceRate(x))!;
    spent += PRICE_DKK[idx]; packCash += rw.cashAmount; packs++;
    return { ...x, cash: x.cash + rw.cashAmount, shopReceiptIds: [...x.shopReceiptIds, `age-${packs}`] } as Game;
  }
  return { model: o.model, strategy: o.strategy, profile: o.profile, seed: o.seed, hours: o.hours, centrePlan, firstDiv1, cps, seasons: seasons.length, g, st };
}
function playoff(S: number, opp: number, rng: () => number) {
  const pg = (l: number) => { const lim = Math.exp(-l); let k = 0, p = 1; do { k++; p *= rng(); } while (p > lim && k < 12); return k - 1; };
  const gf = pg(expectedGoals(S, opp)), ga = pg(expectedGoals(opp, S));
  if (gf !== ga) return gf > ga;
  return rng() < Math.max(0.4, Math.min(0.6, 0.5 + 0.1 * (S - opp) / Math.max(S, opp)));
}
function setDivision(x: Game, d: number, pool: RivalPool): Game {
  const L = { ...x.league, division: d, best: Math.min(x.league.best, d) };
  const y = { ...x, league: L } as Game;
  const field = baselineField(divisionStrength(y, d), clubStrength(y), pool.rng, y.config.opponentMatch).map((o, i) => ({ name: x.league.opponents[i]?.name ?? o.name, color: x.league.opponents[i]?.color ?? '#888888', strength: o.strength }));
  return { ...y, league: { ...L, opponents: field, table: [emptyRow(y.club.name, y.club.primary, true), ...field.map(o => emptyRow(o.name, o.color, false))] } } as Game;
}
export { economy };
