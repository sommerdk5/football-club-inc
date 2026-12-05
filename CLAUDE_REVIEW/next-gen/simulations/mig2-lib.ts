// MIG2 (plan/14-migration-og-finjustering.md): COPY of final-lib.ts. With default options (no cfg.mig2, no o.diag,
// no cfg.wagePh, no cfg.report.q) it is bit-identical to final-lib.ts (mig2-regress.ts). New, all off by default:
//   - cfg.mig2: migration models for old saves (structured positions from the squad, division-neutral star weight for
//     migrated players, rank-based stars, protected first season) - see migrate2();
//   - cfg.wagePh: F5 wage phase-in variants (convex / affordability-start / grace in played matchdays);
//   - cfg.report.q: F3a dimensioning (candidate quality band / strong-candidate rate / free-slot rule);
//   - o.diag: hourly diagnostics (club strength, positional strength, talent factor, seniors, holes, retired, sold).
// FINAL integrated calibration (plan/13-afsluttende-kalibrering.md). Three-way merge of dyn-lib.ts (plan/10) and
// ses-lib.ts (plan/11), both copies of launch2-lib.ts (plan/07); with default options it is bit-identical to launch2-lib.
// New in final-lib (all off by default): starPhase (gradual star-power phase-in Div 20 -> 1), talent report F3a with a
// trade-off candidate generator, overflow decision list counted in PLAYED matchdays, F2-reactive wage behaviour,
// pack test scale in Empire-minutes of active income, birthday ageing trace.
// plan/10 (workstream A: dynasty, F5 phase-in, Div-1 share, overflow). COPY of launch2-lib.ts (plan/07, unchanged there) with:
//   - rivalP: partial override of the V2 rival parameters (existing mechanic: Division 1 rivals with life cycle);
//   - starPow: ⚠F "star power" (stars weight a player's strength contribution) - NOT existing mechanics, labelled ⚠F;
//   - DYN strategy (skilled manager: plans generations, keeps/promotes high-star talents, uses F1 profiles, times
//     over-cap spending to open title windows) and planSpend switch;
//   - F5: migTaxFree (no luxury tax for N seasons after migration), migMod (rich/poor/high-wage/few-seniors saves),
//     pre (cfg of the old save phase, e.g. RC110 = 1.1.0-style without V2 rivals);
//   - extended season log and hourly wage/tax/waived columns.
// Workstream B (plan/11-korte-sessioner-og-koebsvaerdi.md): COPY of launch2-lib.ts (plan/07) with
//   - session log for short-session analysis (per session: cash, income, investments, strength change from actions,
//     squad decisions, taps, forced decisions, cup ties, season ends), extra session patterns (micro/five/mixed);
//   - F3 levers: staggered birthdays (squad decisions spread over the season), ring built in stand sections,
//     transfer bids mid-season (F3b), scout report choice (F3a, decision only);
//   - F4: pack scaling (passive rate vs share of active income, cap in ME), single purchases at a given hour (buyAt),
//     stage snapshots (1 h, 10 h, Div 10/5/1, 250 h, 500 h) with the price of concrete items.
// Original launch2 header:
// Launch package simulator v2 (plan/07-fornyet-simulering.md). Copy of launch-lib.ts (plan/05) with:
//   - owner decisions 26-30 locked into the baseline (rings 10 x +10 % x2.5, upkeep 0.005 %, fund 0, R7, tg 6 slots,
//     cup 0.3/0.6/0.4/0.1 + giant bonus 0.5 ME x band gap, Empire 400, rewarded 0.5 ME / rolling 24 h);
//   - SOFT wage cap (E1 over the cap: training is not blocked; an over-cap training pass paid from a training pot,
//     levels cost x multT, and the wage bill above the cap is charged x multX = luxury tax);
//   - star premium on the sale value of 4-5 star seniors in prime age (<= 27);
//   - rewarded-ad behaviours (watch / never / Remove Ads), short-session profile (8 x 2-5 min/day, sub-step time);
//   - per-season log (position, strength vs Division 1 field) for dynasty/runaway analysis, ROI probes at checkpoints.
// Original header (plan/05):
// Launch package simulator (plan/05-samlet-oekonomisimulering.md).
// ONE integrated model of the proposed LAUNCH package on top of the unchanged, read-only RC 1.2.0 engine:
//   - age + club year + positions + need-based recruitment + transition group + value curve + sales + departure fee
//     (plan-age-lib.ts, reused as is: placeRecruits, autopilotStep, matchdayTick, sellPlayers, posStrength, ...);
//   - recruitment centre with DIVISION LOCK (level k needs best division <= 21-2k) and ME price fixed at unlock,
//     paid from EARNED income only (same ledger rule as R7);
//   - E1 wage budget (market wage k*mm*1.08^(L-100) per senior per league matchday, cap = share x ME, ME = league
//     matchdays only, enforced from the first full ME window), with optional phase-in after migration;
//   - stadium rings (E2 + R4 price by best division + complete stand incl. services + matchday upkeep) and R7
//     (rings only from earned income: Club Cash is tracked in a paid-first ledger and can never pay a ring);
//   - build-fund slider (share of positive matchday net set aside for the next ring / centre level);
//   - senior cup with the owner's BANDED draw (player + 3 clubs from each of 5 bands of 4 divisions), 16 teams,
//     ties after league rounds 3/6/9/12 in the same matchday, lower-ranked club hosts, prizes in ME, home matchday cost;
//   - Division 1 V2 rivals + promotion playoff (plan-div1-lib.ts);
//   - E4 sponsor tiers (season contract by band + top 3), E7 pack value locked to passive net (real shop function),
//     Empire 340 or 400 minutes, rewarded ad = 10 min of the reference rate, max 1 per rolling 24 h;
//   - interstitial cadence = max one after every second senior league match (playoff/cup add none), daily cap,
//     new-player protection, no ads on big moments;
//   - limited buying (1 per club year, FFP 30 % of earned, blocked over the wage budget, no Club Cash) as a variant;
//   - session calendars (casual, regular, very active, weekend, lapsed-returning) with real offline settlement.
// Nothing here runs during offline settlement (engine reconcile), so offline earnings are unchanged by construction.
import {
  act, createGame, clubStrength, count, matchSeconds, leagueEligibility, moneyMult, activeAdvance, offlineSettle, emptyFlows,
  cashShopReferenceRate, calculateCashShopReward, CASH_SHOP_PACKS, stadiumCapacity, economy, ownsOffice, type Game, type Flows,
} from '../../simulations/economy-lib';
import { divisionStrength, upgradeCost, retirementChance, STANDS, type Player } from '../../../artifacts/club-empire/game/engine';
import {
  MODELS, newAgeState, migrateMeta, placeRecruits, autopilotStep, matchdayTick, sellPlayers, posStrength, pickXI, potentialFee, R, ME,
  ageFactor, STAR_VALUE, STAR_P0, STAR_P10, centreS, ENTRY, starDist, POS_SHARE, canPromoteAge, seniorValue, type Model, type AgeState, type Meta, type Pos,
} from './plan-age-lib';
import { RivalPool, RIVALS_V2, applyRivals, expectedGoals, baselineField, emptyRow, mulberry, type RivalParams } from './plan-div1-lib';

// ---------------------------------------------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------------------------------------------
export type E1Cfg = { k: number; growth: number; cap: number };
export type RingCfg = { base: number; growth: number; max: number; gain: number; upkeep: number; r7: 'off' | 'ledger' };
export type CupCfg = { gamma: number; round: number; title: number; gate: number; homeCost: number; giant: number };
export type SoftCfg = { multT: number; multX: number; ovr: number | null; reserve: number; prog?: number; grandfather?: boolean };
/** Wage cost with the soft cap: the part of the bill above the cap is charged x multX x (1 + prog x over/cap) (progressive luxury tax). */
export function taxCost(bill: number, cap: number, s: SoftCfg) { const over = Math.max(0, bill - cap); return Math.min(bill, cap) + s.multX * over * (1 + (s.prog ?? 0) * over / Math.max(1e-9, cap)); }
export type SaleCfg = { prem: number; floorME: number; maxAge: number };
export type LaunchCfg = {
  soft?: SoftCfg | null; sale?: SaleCfg | null;
  /** Career profiles (owner Q A): per-player shift d of decline onset and retirement window; early/late shares. */
  career?: { spread: number; pEarly: number; pLate: number } | null;
  /** Fair auto-sale (owner Q B): every auto-sale (overflow or transition-group expiry) pays at least the graduate fee. */
  fairAuto?: boolean; tgSlots?: number; ads?: 'watch' | 'never' | 'removeAds';
  rivalP?: Partial<RivalParams> | null; starPow?: number[] | null; planSpend?: boolean; migTaxFree?: number; fairTenure?: number; farm?: boolean; starPowDiv1?: boolean; vintage?: { enter: number; stay: number; p5: number; p4: number } | null;
  /** FINAL: gradual star-power phase-in. phi(d) = clamp((from-d)/(from-1),0,1)^pow; factor = 1 + phi x (wbar/rho(d) - 1),
   *  rho(1) = 1 (Div 1 = calibrated D1); rho(d>1) = E[w | centre level reachable in d] / E[w | centre 10] ('centre') or 1 ('one'). */
  starPhase?: { from: number; pow?: number; rho?: 'centre' | 'one' | 'table'; cap?: number; maxF?: number } | null;
  /** FINAL F3a talent report: every N played senior matchdays, 1 of 2 candidates replaces the next auto-recruit. */
  report?: { every: number; gen: 'indep' | 'trade'; lens?: 'stars' | 'need' | 'ready' | 'value' | 'random' | 'auto';
    /** MIG2 F3a dimensioning: frac = start-level multiplier; low = extra start level (share of range) while division >= low.div;
     *  top = star cap of both candidates while division <= top.div; swap = allow the voluntary-release swap (default true). */
    q?: { frac?: number; low?: { div: number; add: number }; top?: { div: number; cap: number }; topFrac?: { div: number; mult: number }; swap?: boolean } } | null;
  /** FINAL overflow decision list: deadline in PLAYED (shared-clock) matchdays; react = when the owner decides. */
  ovList?: { deadline: number; react: 'immediate' | 'session' | 'never' } | null;
  /** FINAL F2: player reacts to wage-pressure warnings (unpaid wages) by stopping over-cap training and selling bench wages. */
  f2?: { react: boolean; keep?: number } | null;
  starMig?: number;   // FINAL: star-power phase-in for migrated saves (league seasons)
  /** MIG2 migration model. pos 'xi': top-11 seniors by level fill the XI slots, the bench fills the target shares;
   *  stars 'neutral': migrated players count with the division-typical weight rho(d) in star power while they stay;
   *  stars 'rank': visible stars from level rank so the XI mean weight equals rho(d) at migration (bench/juniors hash);
   *  calm: no strategy sales of migrated seniors in the first N club years; juniorAge 'level': junior ages from level progress. */
  mig2?: { pos?: 'hash' | 'xi'; stars?: 'hash' | 'neutral' | 'rank'; calm?: number; juniorAge?: 'hash' | 'level'; wave?: number; grace?: number;
    /** rel: grace/decline-spare counted in club years SINCE the update (FIN keys them to absolute club year 1-2, which never applies to a
     *  save older than ~2 h); declGrace: club years without age decline for migrated players; declPh: decline phased in linearly over N club years. */
    rel?: boolean; declGrace?: number; declPh?: number;
    /** capFix: the grandfathered cap (legacy wages = cap room, F5) also governs the training block / hard undo / over-cap pass. */
    capFix?: boolean } | null;
  /** MIG2 wage phase-in. shape: 'lin' (= FIN e1Phase) | 'convex' (phase^p) ; start: share of the target paid at migration
   *  ('afford' = min(1, ME x a / wage cost)); graceMd: played league matchdays with today's affordability before the phase-in starts. */
  wagePh?: { seasons: number; pow?: number; start?: 'zero' | 'afford'; afford?: number; graceMd?: number; exposedOnly?: number;
    /** legacyAfford A: grandfathered legacy wages are scaled by lambda = min(1, A x ME / legacy bill) fixed at the update (legacy contracts
     *  start at today's affordability; new players and levels bought after the update pay the normal wage). */
    legacyAfford?: number } | null;
  /** FINAL dry-start fixes (existing mechanics): founding squad may play up one extra year; rings/centre before the first league. */
  firstSquad?: boolean; preLeagueInvest?: boolean;
  /** Workstream B levers. stagger: squad decisions due on individual birthdays (spread over 12 matchdays);
   *  ringSec: sections per ring (1 = whole ring); bids: mean matchdays between transfer bids (0 = off);
   *  scout: matchdays between scout-report choices (0 = off). */
  ses?: { stagger?: boolean; ringSec?: number; bids?: number; bidAccept?: number; bidMin?: number; bidAge?: number; scout?: number; tgDec?: boolean } | null;
  /** F4 pack value: rate = max(refRate, s x active income per active minute); amount capped at capME x ME (per pack idx scale). */
  packScale?: { s: number; capME?: number } | null;
  /** MIG2 B6 ladder test: pack minutes per pack (Small..Empire) used by packAmount (packScale only). */
  packMins?: number[] | null;
  /** MIG2 E1 balance test: the cap's ME reference is the rolling mean of the last N league matchday nets (0/undefined = ME of the season). */
  meRoll?: number;
  key: string; age: boolean; e1: E1Cfg | null; rings: RingCfg | null; cup: CupCfg | null; rivals: boolean; centre: boolean;
  buy: boolean; e4: boolean; rewarded: 'rc' | 'ref10' | 'me'; rewardME?: number; empireMin: number; e1Phase: number; fund?: number; centreEarned: boolean;
};
export const E1_DEFAULT: E1Cfg = { k: 50, growth: 1.08, cap: 0.4 };
export const RINGS_DEFAULT: RingCfg = { base: 2e4, growth: 1.9, max: 12, gain: 0.15, upkeep: 0.00005, r7: 'ledger' };
export const CUP_DEFAULT: CupCfg = { gamma: 0.35, round: 0.3, title: 0.6, gate: 0.4, homeCost: 0.1, giant: 0 };
const L0: LaunchCfg = {
  key: 'L', age: true, e1: E1_DEFAULT, rings: RINGS_DEFAULT, cup: CUP_DEFAULT, rivals: true, centre: true, buy: false, e4: true,
  rewarded: 'ref10', empireMin: 340, e1Phase: 10, centreEarned: true,
};
export const CFGS: Record<string, LaunchCfg> = {
  // RC 1.2.0 + V2 rivals/playoff (the D1-gate reference, as in plan 02 / plan alder baseline).
  // v2 baseline: owner decisions locked; soft cap / sale premium set by override (see launch2-batch.mjs N2).
  N: { ...L0, key: 'N', rings: { ...RINGS_DEFAULT, gain: 0.1, growth: 2.5, max: 10 }, cup: { ...CUP_DEFAULT, giant: 0.5 }, empireMin: 400, rewarded: 'me', rewardME: 0.5, tgSlots: 6, ads: 'watch',
       soft: { multT: 1, multX: 5, prog: 20, ovr: null, reserve: 12 }, sale: { prem: 2, floorME: 0.25, maxAge: 27 } },
  // previous package (plan/05 B): hard cap, 5 tg slots, rewarded = 10 min reference, Empire 340, no giant bonus.
  PB: { ...L0, key: 'PB', rings: { ...RINGS_DEFAULT, gain: 0.1, growth: 2.5, max: 10 } },
  RCV2: { ...L0, key: 'RCV2', age: false, e1: null, rings: null, cup: null, centre: false, e4: false, rewarded: 'rc' },
  RC110: { ...L0, key: 'RC110', age: false, e1: null, rings: null, cup: null, centre: false, e4: false, rewarded: 'rc', rivals: false },
  L: L0,                                                              // launch package, rings ON (flag on)
  Lnr: { ...L0, key: 'Lnr', rings: null },                           // launch package, rings OFF (flag off)
  Lbuy: { ...L0, key: 'Lbuy', buy: true },                            // + limited buying (S3)
  Lr7off: { ...L0, key: 'Lr7off', rings: { ...RINGS_DEFAULT, r7: 'off' }, centreEarned: false }, // control: no R7
  Lnoe1: { ...L0, key: 'Lnoe1', e1: null },                          // control: package without E1
  Lnocup: { ...L0, key: 'Lnocup', cup: null },
};
/** Deep-ish override from env (LAUNCH_OVERRIDE='{"e1":{"cap":0.45}}') for sweeps. */
export function resolveCfg(key: string, override?: any): LaunchCfg {
  const base = CFGS[key]; if (!base) throw new Error(`unknown cfg ${key}`);
  const o = override ?? (process.env.LAUNCH_OVERRIDE ? JSON.parse(process.env.LAUNCH_OVERRIDE) : null);
  if (!o) return base;
  const out: any = { ...base };
  for (const [k, v] of Object.entries(o)) out[k] = v && typeof v === 'object' && base[k] ? { ...base[k], ...v } : v;
  out.key = base.key + '*';
  return out;
}

// Launch age model: plan-age model A with the decided star training prices (K3, +-5 %), migration phase-in (A_mig).
export const LAUNCH_MODEL: Model = { ...MODELS.A, key: 'LA', starCost: [1.04, 1.02, 1, 0.98, 0.95], grace: 2, migWave: 8, e1: false, coach: false, centre: true };
const RC_MODEL: Model = MODELS.BASE;

export type Strategy = 'AUTO' | 'TF' | 'SK' | 'HK' | 'HK2' | 'BAL' | 'NAIVE' | 'BASE' | 'DYN';
/** Investment behaviour per strategy: build-fund slider, max share of available earned cash per ring / centre level, centre target. */
// ovr = share of positive matchday net put in the over-cap training pot (soft cap only); the rest saves for rings/centre.
// Soft cap behaviour per strategy: wageT = target wage COST as share of ME; spendH = seasons over which cash above the
// reserve and the next saving goal (ring/centre) is spent down on over-cap wages. (ovr: legacy pot share, reporting only.)
type StratP = { fund: number; ringShare: number; centreShare: number; centreMax: number; ringFirst: boolean; ovr: number; wageT: number; spendH: number };
export const STRAT: Record<Strategy, StratP> = {
  AUTO: { fund: 0, ringShare: 0.5, centreShare: 0.25, centreMax: 6, ringFirst: true, ovr: 0.25, wageT: 0.5, spendH: 40 },
  TF: { fund: 0.1, ringShare: 0.5, centreShare: 0.8, centreMax: 10, ringFirst: false, ovr: 0.3, wageT: 0.55, spendH: 20 },
  SK: { fund: 0.2, ringShare: 0.8, centreShare: 0.3, centreMax: 6, ringFirst: true, ovr: 0.6, wageT: 0.7, spendH: 10 },
  HK: { fund: 0, ringShare: 0.5, centreShare: 0.7, centreMax: 10, ringFirst: false, ovr: 0.5, wageT: 0.6, spendH: 20 },
  HK2: { fund: 0, ringShare: 0.5, centreShare: 0.7, centreMax: 10, ringFirst: false, ovr: 0.7, wageT: 0.65, spendH: 10 },
  BAL: { fund: 0, ringShare: 0.6, centreShare: 0.4, centreMax: 8, ringFirst: true, ovr: 0.4, wageT: 0.6, spendH: 20 },
  DYN: { fund: 0, ringShare: 0.6, centreShare: 0.6, centreMax: 10, ringFirst: false, ovr: 0.4, wageT: 0.6, spendH: 20 },
  NAIVE: { fund: 0.5, ringShare: 1, centreShare: 1, centreMax: 10, ringFirst: true, ovr: 1, wageT: 1.0, spendH: 3 },
  BASE: { fund: 0, ringShare: 0, centreShare: 0, centreMax: 0, ringFirst: true, ovr: 0, wageT: 0, spendH: 1 },
};
export type Pay = 'free' | 'paid1' | 'dolphin' | 'whale';
export type SessionProfile = 'casual' | 'short' | 'regular' | 'active' | 'weekend' | 'lapsed' | 'nonstop' | 'micro' | 'five' | 'mixed';
export const PRICE_DKK = [9, 19, 39, 79, 179];
export const BANDS: [number, number][] = [[16, 20], [11, 15], [6, 10], [2, 5], [1, 1]];
export const bandOf = (div: number) => div >= 16 ? 0 : div >= 11 ? 1 : div >= 6 ? 2 : div >= 2 ? 3 : 4;
const CUP_BANDS: [number, number][] = [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20]];
const cupBand = (div: number) => Math.min(4, Math.floor((div - 1) / 4));
const CHECKPOINTS = [1, 5, 10, 25, 40, 50, 60, 100, 200, 250, 300, 500, 1000, 1500, 2000];

// ---------------------------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------------------------
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
function poisson(rng: () => number, lambda: number) { const limit = Math.exp(-lambda); let k = 0, p = 1; do { k++; p *= rng(); } while (p > limit && k < 12); return k - 1; }
const pickW = (p: number[], u: number) => { let a = 0; for (let i = 0; i < p.length; i++) { a += p[i]; if (u < a) return i; } return p.length - 1; };
const seniorsOf = (g: Game) => g.players.filter(p => p.department === 4);
export const mmBest = (g: Game) => Math.pow(g.config.moneyGrowth, Math.max(0, g.config.divisions - g.league.best));
export function wageBill(g: Game, e: E1Cfg) {
  let n = 0; for (const p of g.players) if (p.department === 4) n += Math.pow(e.growth, p.level - 100);
  return e.k * moneyMult(g) * n;
}
const wageOf = (g: Game, e: E1Cfg, level: number) => e.k * moneyMult(g) * Math.pow(e.growth, level - 100);
const e1Live = (g: Game) => g.league.reports.length >= 12 || g.league.history.length > 0;
/** E1: undo senior training made this step beyond the cap (highest levels first, refunded). Incremental bill. */
function enforceE1(before: Game, g: Game, e: E1Cfg, capOv?: number): { g: Game; refunded: number } {
  const cap = capOv ?? e.cap * ME(g); let bill = wageBill(g, e);
  if (bill <= cap) return { g, refunded: 0 };
  const was = new Map(before.players.map(p => [p.id, p.level]));
  g = { ...g, players: g.players.map(p => ({ ...p })) } as Game;
  const ups = g.players.filter(p => p.department === 4 && was.has(p.id) && p.level > was.get(p.id)!);
  const unit = e.k * moneyMult(g); let refunded = 0;
  while (bill > cap && ups.length) {
    let bi = 0; for (let i = 1; i < ups.length; i++) if (ups[i].level > ups[bi].level) bi = i;
    const up = ups[bi];
    bill -= unit * (Math.pow(e.growth, up.level - 100) - Math.pow(e.growth, up.level - 101));
    up.level--; refunded += upgradeCost(g, up);
    if (up.level <= was.get(up.id)!) ups.splice(bi, 1);
  }
  return { g: { ...g, cash: g.cash + refunded } as Game, refunded };
}

// ---------------------------------------------------------------------------------------------------------------
// Cup (banded draw)
// ---------------------------------------------------------------------------------------------------------------
export type CupClub = { div: number; S: number; you: boolean };
/** Compressed cup match: strength ratio^gamma enters the engine goal formula. gamma=1 is the league formula. */
export function cupTie(rng: () => number, a: number, b: number, gamma: number) {
  const r = Math.pow(a / Math.max(0.05, b), gamma);
  const la = clamp(1.35 * Math.pow(r, 0.9), 0.08, 6), lb = clamp(1.35 * Math.pow(1 / r, 0.9), 0.08, 6);
  const x = poisson(rng, la), y = poisson(rng, lb);
  if (x !== y) return { aWins: x > y, gf: x, ga: y, pens: false };
  return { aWins: rng() < 0.5 + clamp((a - b) / Math.max(a, b) * 0.5, -0.1, 0.1), gf: x, ga: y, pens: true };
}
/** AI club strength in division d as seen from the player's club (same lift as the league's opponentMatch). */
export function aiStrength(g: Game, d: number, ownS: number, rng: () => number, pool: RivalPool | null) {
  if (d === g.league.division && g.league.opponents.length) return g.league.opponents[Math.floor(rng() * g.league.opponents.length)].strength;
  if (d === 1 && pool) { const r = pool.rivals.filter(x => x.inDiv1); return divisionStrength(g, 1) * r[Math.floor(rng() * r.length)].q; }
  const base = Math.max(divisionStrength(g, d), ownS * g.config.opponentMatch * Math.pow(g.config.divisionSteepness, g.league.division - d));
  return base * (0.85 + rng() * 0.3);
}
export function drawCup(g: Game, ownS: number, rng: () => number, pool: RivalPool | null): CupClub[] {
  const clubs: CupClub[] = [{ div: g.league.division, S: ownS, you: true }];
  for (const [a, b] of CUP_BANDS) for (let i = 0; i < 3; i++) {
    const d = a + Math.floor(rng() * (b - a + 1));
    clubs.push({ div: d, S: aiStrength(g, d, ownS, rng, pool), you: false });
  }
  for (let i = clubs.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [clubs[i], clubs[j]] = [clubs[j], clubs[i]]; }
  return clubs;
}

// ---------------------------------------------------------------------------------------------------------------
// Strategy helpers (copied from plan-age-lib where not exported; extended: buy checks E1, 1 per club year, naive)
// ---------------------------------------------------------------------------------------------------------------
type Rank = (p: Player, m: Meta) => number;
function seniorIntake(g: Game, st: AgeState, M: Model, rank: Rank, onGrad?: (m: Meta) => void): Game {
  const free = 25 - count(g, 4);
  if (free <= 0 || !g.unlocked[4]) return g;
  const ready = g.players.filter(p => p.department === 3 && canPromoteAge(g, st, M, p)).sort((a, b) => rank(b, st.meta.get(b.id)!) - rank(a, st.meta.get(a.id)!)).slice(0, free);
  if (!ready.length) return g;
  const r = act(g, { type: 'promote', ids: ready.map(p => p.id) });
  if (r.game === g) return g;
  const out = { ...r.game, players: r.game.players.map(p => ({ ...p })) } as Game;
  for (const p of out.players) {
    const m = st.meta.get(p.id);
    if (p.department === 4 && m && m.se === undefined) {
      p.age = m.age; m.se = m.age; m.snr = 0; delete m.tg; st.c.promotedS++; if (!m.bought) { st.c.homegrownS++; onGrad?.(m); }
    }
  }
  return out;
}
function needRank(g: Game, st: AgeState, M: Model): Rank {
  const n = [0, 0, 0, 0]; for (const p of seniorsOf(g)) n[st.meta.get(p.id)?.pos ?? 2]++;
  const target = [3, 8, 8, 6];
  return (p, m) => p.level + 4 * m.stars + (M.positions && n[m.pos] < target[m.pos] ? 12 : 0) - (m.age > 30 ? 2 * (m.age - 30) : 0);
}
function offers(g: Game, st: AgeState) {
  const xi = seniorsOf(g).map(p => p.level).sort((a, b) => b - a).slice(0, 11);
  const avg = xi.length ? xi.reduce((a, b) => a + b, 0) / xi.length : 30;
  return Array.from({ length: 6 }, () => {
    const age = 20 + Math.floor(st.rng() * 12); const stars = 1 + pickW(STAR_P0, st.rng());
    const level = Math.max(15, Math.round(avg * (0.85 + 0.25 * st.rng())));
    const price = 1.15 * R(g, level) * Math.max(ageFactor(age), 0.45) * STAR_VALUE[stars - 1] + 0.05 * ME(g);
    return { age, stars, level, pos: pickW(POS_SHARE, st.rng()) as Pos, price };
  });
}
const countTg = (g: Game, st: AgeState) => g.players.filter(p => st.meta.get(p.id)?.tg !== undefined && p.department < 4).length;

// ---------------------------------------------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------------------------------------------
export type Shock = { at: number; kind: 'oversell' | 'overbuild' | 'wagesReleg' | 'zeroGK' };
export type RunOpts = {
  cfg: string; override?: any; strategy: Strategy; pay: Pay; profile: SessionProfile; seed: number; hours: number;
  migrateAt?: number; shock?: Shock; series?: boolean; sp?: Partial<StratP>;
  pre?: string; migMod?: { cash?: 'rich' | 'poor'; wage?: 'high'; seniors?: 'few' | 'many' };
  buyAt?: { h: number; idx: number }[]; sesLog?: boolean; probe?: boolean; sesTrace?: number; diag?: boolean; probeAt?: number[];
};
type Ev = { h: number; t: string; b: number };
const MILESTONES = new Set(['promotion', 'title', 'cupFinal', 'cupTitle', 'giantKill', 'ring', 'centre', 'record', 'gradStar', 'bigSale', 'legend', 'unlock', 'playoffWin', 'podium', 'firstLeague']);

export function runLaunch(o: RunOpts) {
  const finalCfg = resolveCfg(o.cfg, o.override);
  const migrating = o.migrateAt !== undefined;
  let cfg: LaunchCfg = migrating ? CFGS[o.pre ?? 'RCV2'] : finalCfg;
  const launchModel = (c: LaunchCfg): Model => ({ ...LAUNCH_MODEL, tgSlots: c.tgSlots ?? LAUNCH_MODEL.tgSlots, ...(c.mig2?.wave !== undefined ? { migWave: c.mig2.wave } : {}), ...(c.mig2?.grace !== undefined ? { grace: c.mig2.grace } : {}) });
  let M: Model = cfg.age ? launchModel(cfg) : RC_MODEL;
  let strategy: Strategy = migrating ? 'BASE' : o.strategy;
  let g: Game = createGame(o.seed);
  if (cfg.age) g = { ...g, config: { ...g.config, retirementFromAge: M.retire.from, retirementRisk: M.retire.risk } } as Game;
  let st = newAgeState(g, M, o.seed);
  const mkPool = (c: LaunchCfg) => new RivalPool(c.rivalP ? { ...RIVALS_V2, ...c.rivalP } as RivalParams : RIVALS_V2, o.seed * 7919 + 17);
  let pool: RivalPool | null = cfg.rivals ? mkPool(finalCfg) : null;
  // star power (⚠F): mean weight of the XI's stars, applied to the positional strength
  const talentF = (): number => { const w = cfg.starPow; if (!w || !cfg.age) return 1;
    const sp = cfg.starPhase, d = g.league.division;
    if (!sp && cfg.starPowDiv1 && d !== 1) return 1;
    const phi = sp ? (d <= 1 ? 1 : Math.min(sp.cap ?? 1, Math.pow(clamp((sp.from - d) / Math.max(1, sp.from - 1), 0, 1), sp.pow ?? 1))) : 1;
    // FINAL: migrated saves phase star power in over cfg.starMig league seasons (no star shock on top of the age migration)
    const phiM = cfg.starMig && migSeason >= 0 ? clamp((g.league.season - migSeason + 1) / cfg.starMig, 0, 1) : 1;
    if (phi * phiM <= 0) return 1;
    const xi = pickXI(g, st, M); if (!xi.length) return 1; let n = 0; const neu = cfg.mig2?.stars === 'neutral' ? (sp ? rhoOf(d, w, sp.rho ?? 'centre') : 1) : 0;
    for (const x of xi) { const mm = st.meta.get(x.id); n += neu && mm?.migrated ? neu : w[(mm?.stars ?? 3) - 1]; }
    const wbar = n / xi.length; if (!sp) return phiM === 1 ? wbar : 1 + phiM * (wbar - 1);
    const fx = 1 + phi * phiM * (wbar / rhoOf(d, w, sp.rho ?? 'centre') - 1); return d > 1 && sp.maxF ? Math.min(sp.maxF, fx) : fx; };
  let wageHour = 0, waivedHour = 0, taxHour = 0, lastTF = 1;
  // ⚠F "golden vintages": birth years form a Markov chain (golden spells); recruits born in a golden year get a
  // boosted 4-5 star distribution (own RNG stream, no effect on other draws). Off unless cfg.vintage is set.
  const vin = (() => { const v = cfg.vintage ?? finalCfg.vintage; if (!v) return null; const r = mulberry(o.seed * 104729 + 3); const gold = new Map<number, boolean>(); let on = false;
    for (let b = -60; b < 4000; b++) { on = on ? r() < v.stay : r() < v.enter; gold.set(b, on); } return { v, gold, r: mulberry(o.seed * 7727 + 11) }; })();
  const placeR0 = (x: Game): Game => { const k0 = st.knownNext; const y = placeRecruits(x, st, M); if (vin && cfg.age) for (const p of y.players) { if (p.id < k0) continue; const m = st.meta.get(p.id); if (!m || m.joined !== st.year) continue;
      if (vin.gold.get(st.year - m.age)) { const u = vin.r(); m.stars = u < vin.v.p5 ? 5 : u < vin.v.p5 + vin.v.p4 ? 4 : Math.max(m.stars, 3); (m as any).gold = 1; } } return y; };
  // ---- FINAL F3a talent report: candidate generator, lenses, dominance statistics; the chosen candidate replaces the
  // next auto-recruit (no extra player, no extra cost). Own RNG stream (no effect on other draws).
  type Cand = { d: number; age: number; pos: number; stars: number; frac: number; gold: boolean };
  const rrng = mulberry(o.seed * 31337 + 5);
  const rep = { n: 0, swaps: 0, passed: 0, releasedFree: 0, releaseValue: 0, pareto: 0, consensus: 0, chosenFirst: 0, hiddenOffered: 0, hiddenChosen: 0, applied: 0, axes: { starsNeed: 0, youngReady: 0, hidden: 0, ageLevel: 0, indep: 0 } as Record<string, number>,
    lensPick: { stars: 0, need: 0, ready: 0, value: 0 } as Record<string, number>, pairsByLensDisagree: 0, starsChosen: 0, starsOther: 0 };
  const drawStars = (age: number) => { if (vin && vin.gold.get(st.year - age)) { const u = rrng(); return { s: u < vin.v.p5 ? 5 : u < vin.v.p5 + vin.v.p4 ? 4 : Math.max(1 + pickW(starDist(st, M), rrng()), 3), gold: true }; } return { s: 1 + pickW(starDist(st, M), rrng()), gold: false }; };
  const drawCand = (dForced?: number): Cand => {
    const open = [0, 1, 2, 3].filter(d => g.unlocked[d]); const w = open.map(d => M.recruitW[d]); const tw = w.reduce((a, b) => a + b, 0);
    const d = dForced ?? open[pickW(w.map(x => x / tw), rrng())]; const [lo, hi] = M.bands[d]; const age = lo + Math.floor(rrng() * (hi - lo + 1));
    const st0 = drawStars(age);
    return { d, age, pos: pickW(POS_SHARE, rrng()), stars: st0.s, gold: st0.gold, frac: clamp(0.45 * centreS(st.centre) + (rrng() + rrng() - 1) * 0.2, 0, 0.6) };
  };
  const posNeed = (): number[] => { const n = [0, 0, 0, 0]; let tot = 0; for (const p of g.players) { const m = st.meta.get(p.id); if (m) { const wt = p.department >= 2 ? 1.5 : 1; n[m.pos] += wt; tot += wt; } } return POS_SHARE.map((sh, i) => (sh * tot - n[i]) / Math.max(1, sh * tot)); };
  const expStars = (c: Cand) => c.d === 0 ? starDist(st, M).reduce((n, p, i) => n + p * (i + 1), 0) : c.stars; // Children: hidden (decision 9)
  const pHigh = (c: Cand) => c.d === 0 ? starDist(st, M)[3] + starDist(st, M)[4] : c.stars >= 4 ? 1 : 0;
  const lensU = (lens: string, c: Cand, need: number[]) => {
    const yrs = Math.max(0, 18 - M.playUp - c.age), es = expStars(c);
    if (lens === 'stars') return es * 10 + (40 - c.age) * 0.3;
    if (lens === 'need') return need[c.pos] * 10 + es * 2;
    if (lens === 'ready') return -yrs * 10 + c.frac * 5 + es;
    if (lens === 'value') return pHigh(c) * 10 + es * 2 - Math.abs(c.age - 16) * 0.2;
    return rrng();
  };
  const talentReport = () => {
    const R = cfg.report!; const need = posNeed();
    let A = drawCand(), B: Cand, axis = 'indep';
    if (R.gen === 'trade') {
      const order = need.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]); const pNeed = order[0][1], pSur = order[3][1];
      const u = rrng();
      if (u < 1 / 3 && g.unlocked[1]) { axis = 'hidden'; A = drawCand(0); B = drawCand(1); B.stars = clamp(Math.round(expStars(A)), 1, 5); B.pos = A.pos; }
      else if (u < 2 / 3 && A.d <= 2 && g.unlocked[A.d + 1]) { axis = 'youngReady'; if (A.stars < 2) A.stars = 2; B = drawCand(A.d + 1); B.pos = A.pos; B.stars = A.stars - 1; B.frac = Math.min(0.6, A.frac + 0.2); }
      else if (Math.max(...need) - Math.min(...need) < 0.1 || A.d === 0) { axis = 'ageLevel'; const [lo, hi] = M.bands[A.d]; B = { ...A, pos: A.pos, age: Math.min(hi, A.age + 1 + Math.floor(rrng() * Math.max(1, hi - A.age))), frac: Math.min(0.6, A.frac + 0.2) }; A.age = lo; if (B.age === A.age) B.age = Math.min(hi, A.age + 1); if (A.d > 0 && A.stars < 5) A.stars++; if (B.age === A.age) { B.frac = A.frac; A.stars = B.stars; B.pos = pNeed; A.pos = pSur; } }
      else { axis = 'starsNeed'; if (A.stars >= 2) { A.pos = pSur; B = { ...A, pos: pNeed, stars: A.stars - 1 }; } else { A.pos = pNeed; B = { ...A, pos: pSur, stars: A.stars + 1 }; } }
    } else B = drawCand();
    const Q = R.q; if (Q) for (const c of [A, B]) {
      if (Q.frac !== undefined) c.frac = clamp(c.frac * Q.frac, 0, 0.6);
      if (Q.low && g.league.division >= Q.low.div) c.frac = clamp(c.frac + Q.low.add, 0, 0.6);
      if (Q.top && g.league.division <= Q.top.div && c.stars > Q.top.cap) c.stars = Q.top.cap;
      if (Q.topFrac && g.league.division <= Q.topFrac.div) c.frac = clamp(c.frac * Q.topFrac.mult, 0, 0.6);
    }
    rep.n++; rep.axes[axis]++;
    // objective dominance 1: Pareto on (expected stars, position need, level, career years, readiness)
    const vec = (c: Cand) => [expStars(c), need[c.pos], c.frac, 40 - c.age, c.age];
    const va = vec(A), vb = vec(B); const ge = (x: number[], y: number[]) => x.every((v, i) => v >= y[i] - 1e-9) && x.some((v, i) => v > y[i] + 1e-9);
    if (ge(va, vb) || ge(vb, va)) rep.pareto++;
    // objective dominance 2: every strategy lens prefers the same candidate
    const picks = ['stars', 'need', 'ready', 'value'].map(l => lensU(l, A, need) >= lensU(l, B, need) ? 0 : 1);
    if (picks.every(x => x === picks[0])) rep.consensus++; else rep.pairsByLensDisagree++;
    ['stars', 'need', 'ready', 'value'].forEach((l, i) => { if (picks[i] === 0) rep.lensPick[l]++; });
    if (A.d === 0 || B.d === 0) rep.hiddenOffered++;
    const lens = R.lens === 'auto' || !R.lens ? (strategy === 'BAL' ? 'need' : strategy === 'DYN' || strategy === 'TF' ? 'stars' : strategy === 'HK' || strategy === 'HK2' ? 'value' : strategy === 'NAIVE' ? 'ready' : 'random') : R.lens;
    const c = lensU(lens, A, need) >= lensU(lens, B, need) ? A : B;
    if (c === A) rep.chosenFirst++; if (c.d === 0) rep.hiddenChosen++;
    rep.starsChosen += c.stars; rep.starsOther += (c === A ? B : A).stars;
    // Sign: a free academy place takes him at the normal recruit price; otherwise he replaces the junior of the same
    // department the lens values least (released at his potential fee) - or the owner passes.
    const juniors = g.players.filter(p => p.department < 4);
    let room = juniors.length < (Number.isFinite(st.recruitCap) ? st.recruitCap : 1e9) && g.cash >= g.config.recruitCost;
    if (!room && R.q?.swap !== false) {
      const pool0 = juniors.filter(p => p.department === c.d && st.meta.get(p.id) && st.meta.get(p.id)!.tg === undefined && !st.meta.get(p.id)!.migrated);
      const asC = (p: Player): Cand => { const m = st.meta.get(p.id)!; const e = ENTRY(g, p.department), cp = g.config.promotion[p.department]; return { d: p.department, age: m.age, pos: m.pos, stars: m.stars, gold: false, frac: cp > e ? (p.level - e) / (cp - e) : 0 }; };
      const worst = pool0.map(p => ({ p, u: lensU(lens, asC(p), need) })).sort((a, b) => a.u - b.u)[0];
      if (worst && g.cash >= g.config.recruitCost && lensU(lens, c, need) > worst.u + 1) { const l0 = st.c.lost, lv0 = st.c.lostValuable, c0 = g.cash; g = sellPlayers(g, st, [worst.p.id], M, 'opt'); if (st.c.lost > l0) { rep.releasedFree++; st.c.lost = l0; st.c.lostValuable = lv0; } rep.releaseValue += g.cash - c0; rep.swaps++; room = true; } // voluntary release, shown before the choice: not an involuntary loss
    }
    if (!room) { rep.passed++; return; }
    const id = g.nextId, entry = ENTRY(g, c.d), cap = g.config.promotion[c.d];
    st.meta.set(id, { age: c.age, pos: c.pos as Pos, stars: c.stars, joined: st.year, ...(c.gold ? { gold: 1 } : {}) } as Meta); st.knownNext = Math.max(st.knownNext, id + 1);
    g = { ...g, cash: g.cash - g.config.recruitCost, nextId: id + 1, players: [...g.players, { id, name: `Scouted ${id}`, department: c.d, team: 0, level: Math.round(entry + c.frac * (cap - entry)) } as Player] } as Game;
    rep.applied++;
  };
  const placeR = placeR0;
  // ---- FINAL overflow decision list (deadline in played shared-clock matchdays; matches never run offline).
  const ovl: { p: Player; left: number; created: number; createdAct: number; offline: number; md0: number; fee: number }[] = []; (st as any).ovl = ovl; (st as any).ovlCfg = cfg.ovList;
  const ovStat = { entries: 0, byOwner: 0, auto: 0, autoEarly: 0, pendingOffline: 0, maxOfflineH: 0, belowFee: 0, valueME: 0, feeME: 0, offlineMdAdvance: 0, maxMdAtResolve: 0, sessionsWithList: 0 };
  const resolveOv = (i: number, why: 'owner' | 'auto') => {
    const e = ovl[i]; ovl.splice(i, 1);
    g = { ...g, players: [...g.players, e.p] } as Game;
    const c0 = g.cash, lost0 = st.c.lost; const m = st.meta.get(e.p.id); const stars = m?.stars ?? 3;
    g = sellPlayers(g, st, [e.p.id], M, why === 'owner' ? 'opt' : 'auto'); if (why === 'auto') st.c.tgAuto++;
    if (st.c.lost > lost0 && cfg.fairAuto) { st.c.lost--; if (stars >= 4) st.c.lostValuable--; const v = ME(g) * M.gradFee * STAR_VALUE[stars - 1]; g = { ...g, cash: g.cash + v } as Game; st.c.incGrad += v; cvOf(st).fairPaid++; }
    const got = g.cash - c0; const md = (g.ls?.cal.md ?? 0) - e.md0;
    if (got + 1e-6 < e.fee) { const top = e.fee - got; g = { ...g, cash: g.cash + top } as Game; st.c.incGrad += top; ovStat.belowFee++; }
    ovStat.valueME += Math.max(got, e.fee) / Math.max(1, ME(g)); ovStat.feeME += e.fee / Math.max(1, ME(g));
    if (why === 'owner') ovStat.byOwner++; else { ovStat.auto++; if (md < (cfg.ovList?.deadline ?? 6)) ovStat.autoEarly++; }
    ovStat.maxMdAtResolve = Math.max(ovStat.maxMdAtResolve, md);
    if (e.offline > 0) { ovStat.pendingOffline++; ovStat.maxOfflineH = Math.max(ovStat.maxOfflineH, e.offline / 3600); }
  };
  // ---- FINAL F2 reaction state
  let f2Warn = 0; const f2s = { warnings: 0, stopSteps: 0, sold: 0, soldME: 0, wageCut: 0 };
  const crng = mulberry(o.seed * 15485863 + 101);   // isolated cup RNG (derived RNG in the game)
  const step = matchSeconds(g), stepsPerHour = 3600 / step;
  const clock = { now: 1_700_000_000_000 + o.seed * 1000 };
  const f: Flows = emptyFlows();
  const inc: Record<string, number> = {}, exp: Record<string, number> = {};
  const addI = (k: string, v: number) => { inc[k] = (inc[k] ?? 0) + v; };
  const addE = (k: string, v: number) => { exp[k] = (exp[k] ?? 0) + v; };
  const SP = { ...STRAT[strategy], ...(o.sp ?? {}) };
  let fundShare = cfg.fund ?? SP.fund;
  // Money buckets: paid = unspent Club Cash (paid-first ledger); jar = build fund (earned only).
  let paid = 0, jar = 0, packs = 0, packCash = 0, dkk = 0;
  // Rings / centre
  let rings = 0, ringSecs = 0; const builds: { cost: number; mm: number }[] = [];
  const RSEC = Math.max(1, finalCfg.ses?.ringSec ?? 1);
  // ---- Workstream B: session log (aggregated per stage window) ----
  type Sess = { h: number; dur: number; cash0: number; goal: number; inv: number; nInv: number; dS: number; sq: number; bid: number; scout: number; taps: number; forced: number; cup: number; se: number; train: number; earned0: number; act: boolean };
  let cur: Sess | null = null; const trace: any[] = [];
  const STAGES: [string, number, number][] = [['1t', 0, 3], ['10t', 7, 13], ['40t', 35, 45], ['100t', 90, 110], ['250t', 230, 270], ['500t', 460, 500], ['alle', 0, 1e9]];
  const DEFS = ['any', 'S', 'VS'] as const;
  const agg = STAGES.map(([k]) => ({ k, n: 0, any: 0, S: 0, VS: 0, streak: { any: 0, S: 0, VS: 0 }, maxDry: { any: 0, S: 0, VS: 0 }, taps: 0, forced: 0, ma: 0, inv: 0, train: 0, sqS: 0, bid: 0, scout: 0, cupS: 0, seS: 0, sqInSE: 0, sqAll: 0,
    dryNothing: 0, dryTrivial: 0, dryRatio: [0, 0, 0, 0], incME: 0, cash0ME: 0, goalME: [] as number[], dS: 0, evS: 0 }));
  let sqPrev = 0, bidSold = 0, yearEndFlag = 0; const due: number[] = []; const stagRng = mulberry(o.seed * 7477 + 3);
  const sqCount = () => st.c.promotedS + st.c.sold + st.c.soldPot + st.c.bought - st.c.tgAuto - bidSold;
  const closeSession = () => {
    if (!cur) return; const S = cur; cur = null;
    const me = Math.max(1, ME(g)); const inc = (earnedNow() - S.earned0) / me;
    const isS = (S.inv / me >= 0.25 && S.nInv > 0) || S.dS >= 0.003 || S.sq >= 1 || S.bid >= 1 || S.scout >= 1;
    const isVS = (S.inv / me >= 1 && S.nInv > 0) || S.dS >= 0.01 || S.sq >= 2 || S.bid >= 1;
    const flags = { any: S.act || S.sq > 0 || S.bid > 0 || S.scout > 0, S: isS, VS: isVS };
    const maN = (S.inv / me >= 0.25 ? S.nInv : 0) + (S.dS >= 0.003 ? 1 : 0) + S.sq + S.bid + S.scout;
    if (o.sesTrace && S.h < o.sesTrace) trace.push({ h: +S.h.toFixed(3), dur: S.dur, S: isS, any: flags.any, cash: Math.round(g.cash), me: Math.round(me), goal: Number.isFinite(S.goal) ? Math.round(S.goal) : null, inv: Math.round(S.inv), nInv: S.nInv, train: Math.round(S.train), dS: +S.dS.toFixed(4), sq: S.sq, scout: S.scout, taps: S.taps,
      elig: leagueEligibility(g).eligible, unl: g.unlocked.map(x => x ? 1 : 0).join(''), sen: count(g, 4), jun: g.players.filter(p => p.department < 4).length, paused: g.recruitmentPaused, centre: st.centre, rings, md: g.ls?.cal.md ?? 0, offices: (g as any).offices ? Object.keys((g as any).offices).length : null, fac: JSON.stringify(g.facilities) });
    for (let i = 0; i < STAGES.length; i++) {
      const [, a, b] = STAGES[i]; if (S.h < a || S.h >= b) continue; const A = agg[i];
      A.n++; A.taps += S.taps; A.forced += S.forced; A.ma += maN; A.inv += S.inv / me; A.train += S.train / me; A.bid += S.bid; A.scout += S.scout; A.dS += S.dS;
      if (S.sq > 0) A.sqS++; if (S.cup > 0) A.cupS++; if (S.se > 0) { A.seS++; A.sqInSE += S.sq; } A.sqAll += S.sq; if (S.cup > 0 || S.se > 0) A.evS++;
      A.incME += inc; A.cash0ME += S.cash0 / me; if (Number.isFinite(S.goal)) A.goalME.push(S.goal / me);
      for (const d of DEFS) { if (flags[d]) { A[d]++; A.streak[d] = 0; } else { A.streak[d]++; A.maxDry[d] = Math.max(A.maxDry[d], A.streak[d]); } }
      if (!isS) { if (S.taps === 0) A.dryNothing++; else A.dryTrivial++; const r = Number.isFinite(S.goal) ? (S.cash0 / me + inc) / Math.max(1e-9, S.goal / me) : 9; A.dryRatio[r < 0.25 ? 0 : r < 0.5 ? 1 : r < 1 ? 2 : 3]++; }
    }
  };
  const openSession = (dur: number) => { cur = { h: actSec / 3600, dur, cash0: g.cash + jar, goal: nextGoalPrice() * RSEC, inv: 0, nInv: 0, dS: 0, sq: 0, bid: 0, scout: 0, taps: 0, forced: 0, cup: 0, se: 0, train: 0, earned0: earnedNow(), act: false }; };
  const snaps: any[] = []; const snapDone = new Set<string>();
  const centreUnlockME: Record<number, number> = {};
  // Cup
  let cupBracket: CupClub[] = [], cupRound = 0, cupAlive = false, cupSeason = -1;
  const cupByBand = [0, 1, 2, 3, 4].map(() => ({ seasons: 0, ties: 0, wins: 0, finals: 0, titles: 0, kills: 0 }));
  const cupStat = { bigUpsets: 0, played: 0, won: 0, titles: 0, finals: 0, sf: 0, qf: 0, giantKills: 0, bandKills: 0, exitsR16: 0, seasons: 0, home: 0 };
  const cupGap: Record<string, [number, number]> = {}; // division-gap bucket -> [ties, underdog wins] (all ties incl. AI)
  const cupWinnerBand = [0, 0, 0, 0, 0];
  // League / D1
  let prevSeason = g.league.season, titles = 0, div1Seasons = 0, relegD1 = 0, playoffs = 0, playoffWins = 0, relegations = 0, promotions = 0;
  let firstDiv1: number | null = null;
  const firstBest: Record<number, number> = {};
  // Ads
  let sinceAd = 0, adsRC = 0, adsL = 0, seniorMatches = 0, adDay = -1, adsToday = 0, rewardedN = 0, rewardedCash = 0, lastReward = -Infinity;
  // Metrics
  const ev: Ev[] = []; const evt = (h: number, t: string) => ev.push({ h: +h.toFixed(3), t, b: bandOf(g.league.division) });
  let legends = 0, sessions = 0, sessAct = false, sessEv0 = 0, sessWithAct = 0, sessWithEv = 0, sessDry = 0, sessDryStreak = 0, maxSessDry = 0;
  let waitSave = 0, waitCapped = 0, waitOther = 0, saveStreak = 0, maxSave = 0, waitHour = 0;
  const stepsByBand = [0, 0, 0, 0, 0], waitByBand = [0, 0, 0, 0, 0], decByBand = [0, 0, 0, 0, 0];
  let noOption = 0, choseWait = 0, noOptHour = 0, actHour = 0; const noOptByBand = [0, 0, 0, 0, 0];
  let waitSteps = 0, waitStreak = 0, maxWait = 0, steps = 0, blockedSteps = 0, decisions = 0, trainSteps = 0, required = 0, wageCharged = 0, upkeepCharged = 0, waived = 0;
  let debtSteps = 0, minCash = Infinity, bestME = 0, bestDivAt: Record<number, number> = {};
  const hoursInBand = [0, 0, 0, 0, 0];
  const winD1 = { '50-200': [0, 0], '200-500': [0, 0], '200-1000': [0, 0], post: [0, 0] } as Record<string, [number, number]>;
  const hourly: number[][] = []; const hourlyD: number[][] = []; const sqLog: any[] = [];
  let earnedHour = 0, earnedTotal = 0, Swin: number[] = [];
  const cps: any[] = [];
  let migMd0 = 0; let maxWageShare = 0, migSeason = -1, migInfo: any = null, migInfo0: any = null;
  const seasonLog: number[][] = []; // [h, division, position, S, S/B1, best rival q, ME]
  let shockInfo: any = null, shockDone = false, overbuildUntil = -1;
  // Sessions
  const plan = (day: number): number[] => {
    switch (o.profile) {
      case 'casual': return [5, 5, 5];
      case 'short': return [0, 0, 0, 0, 0, 0, 0, 0].map(() => 2 + Math.floor(srng() * 4)); // 8 sessions of 2-5 min
      case 'micro': return Array.from({ length: 12 }, () => 2);                                // 12 x 2 min
      case 'five': return Array.from({ length: 6 }, () => 5);                                  // 6 x 5 min
      case 'mixed': return [3, 3, 3, 3, 20];                                                   // 4 x 3 min + 20 min evening
      case 'regular': return [20, 20, 20];
      case 'active': return [90, 90];
      case 'weekend': return day % 7 >= 5 ? [60, 60] : [10];
      case 'lapsed': return day >= 14 && day < 44 ? [] : [20, 20, 20];
      default: return [];
    }
  };
  const srng = mulberry(o.seed * 2654435761 + 7);
  const SUBSTEP = ['short', 'micro', 'five', 'mixed'].includes(o.profile);
  let day = 0, sessIdx = 0, sessLeft = 0, dayStart = clock.now, dayPlan: number[] | null = null;
  const nextSession = (): number => {
    // Returns absence seconds before the next session and positions clock at its start.
    if (o.profile === 'nonstop') { sessLeft = Infinity; return 0; }
    if (!dayPlan) dayPlan = plan(day);
    let p = dayPlan;
    while (sessIdx >= p.length) { day++; sessIdx = 0; dayStart += 86400_000; p = dayPlan = plan(day); }
    const offsets = p.map((_, i) => (8 + i * (14 / Math.max(1, p.length))) * 3600_000);
    const startAt = dayStart + offsets[sessIdx];
    const absence = Math.max(0, (startAt - clock.now) / 1000);
    sessLeft = p[sessIdx] * 60; sessIdx++; // seconds
    return absence;
  };
  const totalSec = o.hours * 3600; void stepsPerHour;
  let actSec = 0, it = 0, lastH = -1;
  let lastHourTotals = { earned: 0 };
  const sessProg: number[] = []; let sessEarn0 = 0, goalPrice0 = NaN, sessStartPending = false;
  const earnedNow = () => f.matchNet + f.prize + f.passiveIncome + f.sponsor + f.claims + (inc.cupPrize ?? 0) + (inc.cupGate ?? 0) + (inc.cupGiant ?? 0) + (inc.e4 ?? 0) + (inc.rewarded ?? 0);
  // Price helpers
  const ringPrice = () => cfg.rings && rings < cfg.rings.max ? cfg.rings.base * mmBest(g) * Math.pow(cfg.rings.growth, rings) / RSEC : Infinity;
  const centreUnlocked = (k: number) => g.league.best <= 21 - 2 * k;
  const centrePrice = (k: number) => centreUnlockME[k] !== undefined ? 0.5 * centreUnlockME[k] * Math.pow(1.6, k - 1) : Infinity;
  const available = (earnedOnly: boolean) => jar + Math.max(0, g.cash - (earnedOnly ? paid : 0));
  const spendFrom = (amount: number) => { const j = Math.min(jar, amount); jar -= j; g = { ...g, cash: g.cash - (amount - j) } as Game; };
  const nextGoalPrice = () => { const k = st.centre + 1; return Math.min(ringPrice(), cfg.centre && cfg.age && k <= Math.min(10, SP.centreMax) ? centrePrice(k) : Infinity); };
  // Soft cap: over-cap training pot (earned matchday net share; Club Cash share only if trainR7 is off) and wage cost.
  let pot = 0, overLevels = 0, overSpent = 0, overSteps = 0, overActs = 0, taxCharged = 0;
  const nothingLeft = () => !Number.isFinite(ringPrice()) && (!cfg.centre || st.centre >= Math.min(10, SP.centreMax));
  // Migration grandfathering (soft cap): a migrated save's legacy wage ratio counts as its cap, falling linearly to the
  // normal cap over the E1 phase-in (decision 26: respect existing clubs). legacyRatio is set at the migration switch.
  // Grandfathering = the wages of players who were seniors at migration, at their migration level (or lower), count as cap
  // room until they leave; only levels bought after the update can be taxed (decision 26: respect past investments).
  let legacyRatio = 0; const legacy = new Map<number, number>();
  // MIG2 meRoll: the wage cap's ME reference = rolling mean of the last N league matchday nets (across seasons), same floor as ME.
  const roll: number[] = [];
  const meCap = () => cfg.meRoll && roll.length ? Math.max(g.config.prizeBase * moneyMult(g) / 12, roll.reduce((a, b) => a + b, 0) / roll.length) : ME(g);
  const capEff = (e: E1Cfg) => {
    let cap = e.cap * meCap();
    if (migSeason >= 0 && cfg.soft?.grandfather !== false && legacy.size) {
      let lb = 0; for (const p of g.players) { const l0 = legacy.get(p.id); if (p.department === 4 && l0 !== undefined) lb += Math.pow(e.growth, Math.min(p.level, l0) - 100); }
      cap = cap + e.k * moneyMult(g) * lb; // additive: legacy wages never use up the normal 40 % room
    }
    return cap;
  };
  const taxFreeNow = () => migSeason >= 0 && (cfg.migTaxFree ?? 0) > 0 && g.league.season - migSeason < (cfg.migTaxFree ?? 0);
  let legLambda = 1;
  const legacyPart = (e: E1Cfg) => { let lb = 0; for (const p of g.players) { const l0 = legacy.get(p.id); if (p.department === 4 && l0 !== undefined) lb += Math.pow(e.growth, Math.min(p.level, l0) - 100); } return e.k * moneyMult(g) * lb; };
  const wageCost = (e: E1Cfg) => { let b = wageBill(g, e), cap = capEff(e);
    if (legLambda < 1 && migSeason >= 0) { const lp = legacyPart(e); b -= (1 - legLambda) * lp; cap -= (1 - legLambda) * lp; }
    return cfg.soft && !taxFreeNow() ? taxCost(b, cap, cfg.soft) : b; };

  while (actSec < totalSec - 1e-6) {
    it++;
    const hour = actSec / 3600, h = Math.floor(hour + 1e-9);
    const newHour = h !== lastH; lastH = h;
    let hh = (actSec + step) / 3600;
    steps++;
    // ---- Migration switch: RC phase -> launch package.
    if (migrating && !migInfo && hour >= o.migrateAt!) {
      const before = { S: clubStrength(g), div: g.league.division, best: g.league.best, players: [0, 1, 2, 3, 4].map(d => count(g, d)), cash: g.cash, ME: ME(g) };
      cfg = finalCfg; M = launchModel(cfg); strategy = o.strategy; Object.assign(SP, STRAT[strategy], o.sp ?? {}); fundShare = cfg.fund ?? SP.fund;
      g = { ...g, config: { ...g.config, retirementFromAge: M.retire.from, retirementRisk: M.retire.risk } } as Game;
      st.meta.clear(); for (const p of g.players) st.meta.set(p.id, migrateMeta(g, p, M, st, true)); st.knownNext = g.nextId; st.lastTickMd = g.ls?.cal.md ?? 0;
      if (cfg.mig2) migrate2(g, st, M, cfg);
      st.centre = Math.max(1, g.facilities.recruitment);
      // Levels already earned by the old save are unlocked at today's ME (deterministic, no back-pay).
      for (let k = 2; k <= 10; k++) if (centreUnlocked(k)) centreUnlockME[k] = ME(g);
      const e1 = cfg.e1;
      migMd0 = st.c.matchdays; migSeason = g.league.season; legacyRatio = e1 ? wageBill(g, e1) / Math.max(1, ME(g)) : 0; void legacyRatio;
      if (!pool && finalCfg.rivals) pool = mkPool(finalCfg);
      if (o.migMod?.cash === 'rich') g = { ...g, cash: g.cash * 4 + 50 * ME(g) } as Game;
      if (o.migMod?.cash === 'poor') g = { ...g, cash: 0 } as Game;
      if (o.migMod?.wage === 'high') g = { ...g, players: g.players.map(p => p.department === 4 ? { ...p, level: p.level + 10 } : p) } as Game;
      if (o.migMod?.seniors === 'few') { const keep = new Set(seniorsOf(g).sort((a, b) => b.level - a.level).slice(0, 12).map(p => p.id)); g = { ...g, players: g.players.filter(p => p.department !== 4 || keep.has(p.id)) } as Game; for (const id of [...st.meta.keys()]) if (!g.players.some(p => p.id === id)) st.meta.delete(id); }
      migInfo0 = { cash: g.cash, ME: ME(g), seniors: count(g, 4), bill: cfg.e1 ? wageBill(g, cfg.e1) / Math.max(1, ME(g)) : 0, S: clubStrength(g), div: g.league.division, earnedPerH: hourly.slice(-5).reduce((n, x) => n + x[1], 0) / Math.max(1, Math.min(5, hourly.length)), h: hour };
      for (const p of g.players) if (p.department === 4) legacy.set(p.id, p.level);
      if (cfg.wagePh?.legacyAfford && cfg.e1 && (cfg.wagePh.exposedOnly === undefined || migInfo0.bill >= cfg.wagePh.exposedOnly)) legLambda = clamp(cfg.wagePh.legacyAfford * ME(g) / Math.max(1, wageBill(g, cfg.e1)), 0, 1);
      migInfo = { ...before, billOverME: e1 ? wageBill(g, e1) / Math.max(1, ME(g)) : 0, lost0: st.c.lost, firstSeasonWageShare: [] as number[] };
    }
    // ---- Shock scenarios.
    if (o.shock && !shockDone && hour >= o.shock.at) {
      shockDone = true;
      const pre = { div: g.league.division, S: clubStrength(g), seniors: count(g, 4), earnedPerH: hourly.slice(-5).reduce((n, x) => n + x[1], 0) / 5 };
      if (o.shock.kind === 'oversell') {
        const keep = new Set(seniorsOf(g).sort((a, b) => a.level - b.level).slice(0, 8).map(p => p.id));
        g = sellPlayers(g, st, seniorsOf(g).filter(p => !keep.has(p.id)).map(p => p.id), M, 'opt');
      } else if (o.shock.kind === 'overbuild') {
        overbuildUntil = hour + 30; fundShare = 0.9; SP.ringShare = 1;
        while (cfg.rings && ringPrice() <= g.cash + jar) { const p = ringPrice(); spendFrom(p); addE('rings', p); buildRing(p); }
      } else if (o.shock.kind === 'wagesReleg') {
        if (cfg.e1) { // fill the wage budget (bill = cap), then three forced relegations
          g = { ...g, players: g.players.map(p => ({ ...p })) } as Game;
          const xi = seniorsOf(g).sort((a, b) => b.level - a.level).slice(0, 11);
          for (let i = 0; i < 400 && wageBill(g, cfg.e1) < cfg.e1.cap * ME(g); i++) xi[i % xi.length].level++;
        }
        g = setDivision(g, Math.min(20, g.league.division + 3), pool);
      } else if (o.shock.kind === 'zeroGK') {
        const gk = new Set(g.players.filter(p => st.meta.get(p.id)?.pos === 0).map(p => p.id));
        g = { ...g, players: g.players.filter(p => !gk.has(p.id)) } as Game; for (const id of gk) st.meta.delete(id);
      }
      shockInfo = { kind: o.shock.kind, at: hour, pre, postDiv: [] as number[], recoveredDiv: null as number | null, recoveredIncome: null as number | null, minDivAfter: g.league.division, ineligibleSteps: 0, debtAfter: 0, maxWaitAfter: 0 };
    }
    if (overbuildUntil > 0 && hour >= overbuildUntil) { overbuildUntil = -1; fundShare = cfg.fund ?? STRAT[strategy].fund; SP.ringShare = STRAT[strategy].ringShare; }
    // ---- Session boundary: offline settlement + rewarded ad.
    if (sessLeft <= 0 || (o.profile === 'nonstop' && (it - 1) % 4 === 0)) {
      if (sessions > 0) sessProg.push(goalPrice0 > 0 && Number.isFinite(goalPrice0) ? (earnedNow() - sessEarn0) / goalPrice0 : NaN);
      closeSession();
      if (sessions > 0) { if (sessAct) sessWithAct++; else { sessDry++; sessDryStreak++; maxSessDry = Math.max(maxSessDry, sessDryStreak); } if (sessAct) sessDryStreak = 0; if (ev.length > sessEv0) sessWithEv++; }
      sessions++; sessAct = false; sessEv0 = ev.length;
      sessStartPending = true;
    }
    if (sessLeft <= 0) {
      const absence = nextSession();
      if (absence > 0) { const mdOff0 = g.ls?.cal.md ?? 0, sn0 = g.league.reports.length; const r = offlineSettle(g, clock, absence, f); g = r.game; addI('offline', r.credited); g = placeR(g);
        if ((g.ls?.cal.md ?? 0) !== mdOff0 || g.league.reports.length !== sn0) ovStat.offlineMdAdvance++; for (const e of ovl) e.offline += absence; }
      if (ovl.length) { ovStat.sessionsWithList++; if (cfg.ovList?.react === 'session') while (ovl.length) resolveOv(0, 'owner'); }
      if (cfg.ads === 'never') { /* never watches the rewarded ad */ }
      else if (cfg.rewarded === 'ref10' && clock.now - lastReward >= 86400_000 && g.league.history.length + g.league.reports.length > 0) {
        const amount = 10 * Math.max(4.45, cashShopReferenceRate(g));
        g = { ...g, cash: g.cash + amount } as Game; addI('rewarded', amount); rewardedN++; rewardedCash += amount; lastReward = clock.now;
      } else if (cfg.rewarded === 'me' && clock.now - lastReward >= 86400_000 && g.league.reports.length >= 12) {
        // Alternative definition: a share of a matchday equivalent (10 active minutes = 2 ME), never below the ref10 value.
        const amount = Math.max(10 * Math.max(4.45, cashShopReferenceRate(g)), (cfg.rewardME ?? 0.5) * ME(g));
        g = { ...g, cash: g.cash + amount } as Game; addI('rewarded', amount); rewardedN++; rewardedCash += amount; lastReward = clock.now;
      } else if (cfg.rewarded === 'rc' && clock.now - lastReward >= 86400_000 && g.league.history.length + g.league.reports.length > 0) {
        g = { ...g, cash: g.cash + 20 } as Game; addI('rewarded', 20); rewardedN++; rewardedCash += 20; lastReward = clock.now;
      }
    }
    if (sessStartPending) { sessStartPending = false; sessEarn0 = earnedNow(); goalPrice0 = nextGoalPrice(); openSession(sessLeft / 60); }
    const dt = SUBSTEP ? Math.min(step, sessLeft) : step;
    hh = (actSec + dt) / 3600;
    sessLeft -= o.profile === 'nonstop' ? 0 : dt;
    // ---- Payment.
    const buyPack = (idx: number) => {
      const rw = calculateCashShopReward(CASH_SHOP_PACKS[idx].identifier, cashShopReferenceRate(g))!;
      let amount = idx === 4 ? Math.round(rw.cashAmount * cfg.empireMin / 340) : rw.cashAmount;
      if (cfg.packScale) amount = packAmount(idx);
      g = { ...g, cash: g.cash + amount, shopReceiptIds: [...g.shopReceiptIds, `l-${packs}`] } as Game;
      paid += amount; packs++; packCash += amount; dkk += PRICE_DKK[idx];
      if (cfg.soft) pot += amount * (cfg.soft.ovr ?? SP.ovr); // worst case: Club Cash may fund over-cap training (no R7 on training)
    };
    if (o.pay === 'paid1' && packs === 0) buyPack(4);
    if (o.pay === 'dolphin' && h % 10 === 0 && newHour) buyPack(3);
    if (o.pay === 'whale' && newHour) buyPack(4);
    if (o.buyAt && newHour) for (const b of o.buyAt) if (b.h === h) buyPack(b.idx);
    const cashStart = g.cash;
    let actedBuild = false; const S0step = clubStrength(g);
    // ---- Release build fund in debt; investments (rings / centre) from earned money.
    if (g.cash < 0 && jar > 0) { const x = Math.min(jar, -g.cash); jar -= x; g = { ...g, cash: g.cash + x } as Game; }
    if (cfg.centre && cfg.age) for (let k = st.centre + 1; k <= 10; k++) if (centreUnlockME[k] === undefined && centreUnlocked(k) && g.league.reports.length) centreUnlockME[k] = ME(g);
    const elig = leagueEligibility(g).eligible;
    if (g.cash >= 0 && (elig || (cfg.preLeagueInvest && g.unlocked[4])) && strategy !== 'BASE') {
      for (let i = 0; i < 3; i++) {
        const rp = ringPrice();
        const k = st.centre + 1;
        const cp = cfg.centre && cfg.age && k <= Math.min(10, SP.centreMax) ? centrePrice(k) : Infinity;
        if (!Number.isFinite(rp) && !Number.isFinite(cp)) break;
        // Order: strategy preference; buy what fits the share of available earned money.
        const order = SP.ringFirst ? ['ring', 'centre'] : ['centre', 'ring'];
        let did = false;
        for (const what of order) {
          if (what === 'ring' && Number.isFinite(rp) && rp <= available(cfg.rings!.r7 === 'ledger') * SP.ringShare) { spendFrom(rp); addE('rings', rp); const r0 = rings; buildRing(rp); if (rings > r0) evt(hh, 'ring'); if (cur) { cur.inv += rp; cur.nInv++; cur.taps++; } did = true; break; }
          if (what === 'centre' && Number.isFinite(cp) && cp <= available(cfg.centreEarned) * SP.centreShare) {
            spendFrom(cp); addE('centre', cp); st.centre = k; st.c.centreLevel = k; g = { ...g, facilities: { ...g.facilities, recruitment: k } } as Game; evt(hh, 'centre'); if (cur) { cur.inv += cp; cur.nInv++; cur.taps++; } did = true; break;
          }
        }
        if (!did) break; actedBuild = true;
      }
    }
    // Nothing left to build: release the fund.
    if (jar > 0 && !Number.isFinite(ringPrice()) && (!cfg.centre || st.centre >= Math.min(10, SP.centreMax))) { g = { ...g, cash: g.cash + jar } as Game; jar = 0; }
    // ---- Need-based auto-recruitment (as plan-age runAge).
    if (cfg.age && M.needRecruit > 0 && ownsOffice(g, 'recruitment')) {
      const years = g.unlocked.slice(0, 4).reduce((n, u, d) => n + (u ? M.bands[d][1] - M.bands[d][0] + 1 : 0), 0);
      const juniors = g.players.filter(p => p.department < 4).length, target = M.needRecruit * years;
      if (!g.recruitmentPaused && juniors >= target) g = act(g, { type: 'recruitment-toggle' }).game;
      else if (g.recruitmentPaused && juniors < target * 0.9) g = act(g, { type: 'recruitment-toggle' }).game;
      st.recruitCap = target;
      if (cfg.farm) { if (g.recruitmentPaused) g = act(g, { type: 'recruitment-toggle' }).game; st.recruitCap = Infinity; }
    } else st.recruitCap = Infinity;
    // ---- E1: block senior training in the UI when the bill has reached the budget.
    const e1 = cfg.e1 && e1Live(g) ? cfg.e1 : null;
    const ub = g.config.upgradeBase;
    // MIG2 capFix: for a migrated save the training block, the hard undo and the over-cap pass use the grandfathered cap (capEff)
    const capB = (x: E1Cfg) => cfg.mig2?.capFix && migSeason >= 0 ? capEff(x) : x.cap * meCap();
    const blocked = !!e1 && wageBill(g, e1) >= capB(e1);
    if (blocked) { blockedSteps++; g = { ...g, config: { ...g.config, upgradeBase: [...ub.slice(0, 4), 1e15] } } as Game; }
    const before = g;
    const facBefore = JSON.stringify([g.facilities, g.stadium, g.unlocked, g.stadiumOwned, g.offices]);
    const levelsBefore = g.players.reduce((n, p) => n + p.level, 0);
    const stockBefore = JSON.stringify(g.stock), claimedBefore = g.claimed.length;
    const cashAP = g.cash, claimed0 = g.claimed.length, stock0 = JSON.stringify(g.stock), facAP = JSON.stringify([g.facilities, g.stadium, g.unlocked, g.stadiumOwned, g.offices]);
    const r = autopilotStep(g, st, M); g = r.g;
    if (cur) {
      const spendAP = Math.max(0, cashAP - g.cash);
      const builtAP = JSON.stringify([g.facilities, g.stadium, g.unlocked, g.stadiumOwned, g.offices]) !== facAP;
      if (builtAP) { cur.inv += spendAP; cur.nInv++; } else cur.train += spendAP;
      cur.taps += r.decisions + r.train;
      if (g.claimed.length > claimed0 || JSON.stringify(g.stock) !== stock0) cur.forced += 0; // claims/refills: admin taps (already in taps)
    }
    if (blocked) g = { ...g, config: { ...g.config, upgradeBase: ub } } as Game;
    let refundedNow = false;
    if (e1) { const e = enforceE1(before, g, e1, cfg.mig2?.capFix && migSeason >= 0 ? capEff(e1) : cfg.meRoll ? e1.cap * meCap() : undefined); g = e.g; if (e.refunded) { addE('e1Refund', -e.refunded); refundedNow = true; } }
    // ---- Soft cap: over-cap training pass (lowest-level XI player first), paid from the pot, keeps a wage reserve.
    let overActed = false;
    const f2Stop = !!cfg.f2?.react && f2Warn > 0; if (f2Stop && e1 && wageBill(g, e1) >= capB(e1) * 0.999) f2s.stopSteps++;
    if (!f2Stop && e1 && cfg.soft && strategy !== 'BASE' && g.cash > 0 && wageBill(g, e1) >= capB(e1) * 0.999) {
      overSteps++;
      pot = Math.min(pot, g.cash);
      const reserve = cfg.soft.reserve * wageCost(e1);
      const ubx = g.config.upgradeBase;
      let gg = { ...g, config: { ...g.config, upgradeBase: [...ubx.slice(0, 4), ubx[4] * cfg.soft.multT] } } as Game;
      const xiSet = new Set(pickXI(gg, st, M).map(x => x.id));
      let spent = 0;
      for (let i = 0; i < 40; i++) {
        const budget = gg.cash - reserve;
        const p = gg.players.filter(x => xiSet.has(x.id) && x.department === 4 && !x.retiring).sort((a, b) => a.level - b.level)[0];
        if (!p) break;
        const cost = upgradeCost(gg, p);
        if (cost > budget) break;
        // Wage ambition: the wage COST after this level (cap part + multX x over-cap part) must stay within
        // T x ME plus a spend-down of the cash above the reserve and the next saving goal over H seasons.
        const capV = capEff(e1), billA = wageBill(gg, e1) + e1.k * moneyMult(gg) * (Math.pow(e1.growth, p.level + 1 - 100) - Math.pow(e1.growth, p.level - 100));
        let costA: number; if (legLambda < 1 && migSeason >= 0) { const lp = (1 - legLambda) * legacyPart(e1); costA = taxCost(billA - lp, capV - lp, cfg.soft); } else costA = taxCost(billA, capV, cfg.soft);
        // the saving goal is what the strategy needs on hand to buy the next ring/centre level (price / share)
        const goal = nothingLeft() ? 0 : Math.min(ringPrice() / SP.ringShare, (() => { const k = st.centre + 1; return cfg.centre && cfg.age && k <= Math.min(10, SP.centreMax) ? centrePrice(k) / SP.centreShare : Infinity; })(), 1e18);
        const plan = (cfg.planSpend || strategy === 'DYN') && g.league.division === 1 && pool;
        const wT = plan ? (pool!.peakActive ? SP.wageT - 0.1 : SP.wageT + 0.15) : SP.wageT, sH = plan ? (pool!.peakActive ? SP.spendH * 3 : Math.max(2, SP.spendH / 4)) : SP.spendH;
        const allow = wT * ME(gg) + Math.max(0, gg.cash + jar - reserve - goal) / (sH * 12);
        if (costA > allow) break;
        const rr = act(gg, { type: 'upgrade', ids: [p.id], amount: 1 });
        if (rr.game === gg) break;
        spent += gg.cash - rr.game.cash; gg = rr.game; overLevels++;
      }
      g = { ...gg, config: { ...gg.config, upgradeBase: ubx } } as Game;
      if (spent > 0) { pot -= spent; overSpent += spent; addE('overcapTrain', spent); overActs++; overActed = true; if (cur) { cur.train += spent; cur.taps++; } }
    }
    if (cfg.age) { const Mi = cfg.firstSquad && !g.league.history.length && !g.league.reports.length && count(g, 4) < 11 ? { ...M, playUp: M.playUp + 1 } : M;
      g = seniorIntake(g, st, Mi, needRank(g, st, M), m => { if (m.stars >= 4) evt(hh, 'gradStar'); }); }
    if (cur) { const S1 = clubStrength(g); cur.dS += (S1 - S0step) / Math.max(1e-9, S0step); }
    // Step categorisation (waiting, decisions, admin).
    const facAfter = JSON.stringify([g.facilities, g.stadium, g.unlocked, g.stadiumOwned, g.offices]);
    const lvUp = g.players.reduce((n, p) => n + p.level, 0) > levelsBefore;
    const built = facAfter !== facBefore;
    if (built) { decisions++; if (JSON.stringify([g.unlocked, g.stadiumOwned, g.offices]) !== JSON.stringify([before.unlocked, before.stadiumOwned, before.offices])) evt(hh, 'unlock'); }
    if (lvUp) trainSteps++;
    if (JSON.stringify(g.stock) !== stockBefore) required++;
    if (g.claimed.length > claimedBefore) required += g.claimed.length - claimedBefore;
    const meaningful = lvUp || built || actedBuild || overActed;
    const bnd = bandOf(g.league.division); stepsByBand[bnd]++;
    if (built) decByBand[bnd]++; if (actedBuild) { decisions++; decByBand[bnd]++; }
    if (!meaningful) {
      // "No option": nothing affordable improves the club (hard-capped training, no ring/centre in reach, and with the
      // soft cap: not even one over-cap level is affordable above the wage reserve). Else the autopilot chose to save.
      let opt = false;
      if (e1 && cfg.soft && (blocked || refundedNow)) { const xp = seniorsOf(g).sort((a, b) => a.level - b.level)[0]; opt = !!xp && upgradeCost(g, xp) * cfg.soft.multT <= g.cash - cfg.soft.reserve * wageCost(e1); }
      if (!(blocked || refundedNow)) opt = true;
      if (opt) choseWait++; else { noOption++; noOptHour++; noOptByBand[bandOf(g.league.division)]++; }
    }
    if (meaningful) { waitStreak = 0; } else {
      waitSteps++; waitStreak++; maxWait = Math.max(maxWait, waitStreak); waitByBand[bnd]++; waitHour++;
      // Why: saving for a wanted ring/centre level (waiting for money) vs E1-capped with nothing left to buy vs other.
      const k = st.centre + 1;
      const want = Math.min(ringPrice(), cfg.centre && cfg.age && k <= Math.min(10, SP.centreMax) ? centrePrice(k) : Infinity);
      if (blocked || refundedNow) { waitCapped++; if (Number.isFinite(want)) { waitSave++; saveStreak++; maxSave = Math.max(maxSave, saveStreak); } } else if (Number.isFinite(want)) { waitSave++; saveStreak++; maxSave = Math.max(maxSave, saveStreak); } else { waitOther++; saveStreak = 0; }
    }
    if (meaningful) { saveStreak = 0; sessAct = true; actHour++; if (cur) cur.act = true; }
    if (shockInfo) shockInfo.maxWaitAfter = Math.max(shockInfo.maxWaitAfter, waitStreak);
    // Paid-first ledger: any spending this step consumes unspent Club Cash first.
    if (g.cash < cashStart) paid = Math.max(0, paid - (cashStart - g.cash));
    paid = Math.min(paid, Math.max(0, g.cash));
    // ---- Positions: scale opponents for this matchday (exactly equivalent to playing with S_pos).
    const retiring = new Set(g.players.filter(p => p.department === 4 && p.retiring).map(p => p.id));
    const retMeta = new Map([...retiring].map(id => [id, st.meta.get(id)]));
    let factor = 1, Spos = clubStrength(g);
    const mdBefore = g.ls?.cal.md ?? 0, seasonBefore = g.league.season, repBefore = g.league.reports.at(-1)?.id ?? -1;
    if (cfg.age && M.positions && leagueEligibility(g).eligible) {
      const ps = posStrength(g, st, M), se = clubStrength(g); lastTF = talentF(); Spos = ps.S * lastTF;
      factor = se / Spos; if (ps.noGk) st.c.noGkMatchdays++;
      g = { ...g, league: { ...g.league, opponents: g.league.opponents.map(x => ({ ...x, strength: x.strength * factor })) } } as Game;
    }
    const cashPreAdv = g.cash;
    g = activeAdvance(g, dt, f);
    if (factor !== 1 && g.league.season === seasonBefore) g = { ...g, league: { ...g.league, opponents: g.league.opponents.map(x => ({ ...x, strength: x.strength / factor })) } } as Game;
    void cashPreAdv;
    g = placeR(g);
    clock.now += dt * 1000;
    for (const id of retiring) if (!g.players.some(x => x.id === id)) { st.c.retired++; const m = retMeta.get(id); if (m) cvOf(st).ret.push([m.age, profOf(id, cfg), m.stars]); if (m && !m.bought && (m.snr ?? 0) >= 10) { legends++; if (m.stars >= 4) evt(hh, 'legend'); } st.meta.delete(id); }
    // ---- Matchday hooks.
    const newRep = g.league.reports.filter(x => x.id > repBefore);
    for (const rep of newRep) {
      st.c.matchdays++; seniorMatches++; if (cfg.meRoll) { roll.push(rep.net); if (roll.length > cfg.meRoll) roll.shift(); }
      if (due.length) { let n = 0; for (let i = due.length - 1; i >= 0; i--) if (due[i] <= st.c.matchdays) { due.splice(i, 1); n++; } if (cur) cur.sq += n; }
      const SES = cfg.ses;
      if (SES?.scout && cfg.age && st.c.matchdays % SES.scout === 0 && ownsOffice(g, 'recruitment') && cur) cur.scout++;
      if (SES?.bids && cfg.age && stagRng() < 1 / SES.bids) {
        const xi = new Set(pickXI(g, st, M).map(x => x.id));
        const cands = seniorsOf(g).filter(p => !xi.has(p.id) && !p.retiring && (st.meta.get(p.id)?.age ?? 0) >= (SES.bidAge ?? 23) && st.meta.get(p.id)?.boughtYear === undefined);
        if (cands.length) {
          const p = cands[Math.floor(stagRng() * cands.length)]; const val = seniorValue(g, st, p);
          const offer = val * (0.85 + 0.5 * stagRng());
          if (val >= (SES.bidMin ?? 0.05) * ME(g)) {
            if (cur) cur.bid++;
            if (offer >= (SES.bidAccept ?? 1.1) * val && count(g, 4) > 18) {
              const c0 = g.cash; g = sellPlayers(g, st, [p.id], M, 'opt'); bidSold++; const got = g.cash - c0;
              if (offer > got) { g = { ...g, cash: g.cash + (offer - got) } as Game; st.c.incSenior += offer - got; }
            }
          }
        }
      }
      if (!firstBest[-1]) { firstBest[-1] = hh; evt(hh, 'firstLeague'); }
      const me = ME(g);
      // Records: ME +25 % over the previous record.
      if (g.league.reports.length >= 12) { if (bestME > 0 && me > bestME * 1.25) { evt(hh, 'record'); bestME = me; } else if (bestME === 0) bestME = me; }
      // E1 wages (phase-in after migration).
      if (cfg.e1 && e1Live(g)) {
        let phase = migSeason >= 0 && cfg.e1Phase > 0 ? clamp((g.league.season - migSeason + 1) / cfg.e1Phase, 0, 1) : 1;
        let want = wageCost(cfg.e1) * phase;
        const WP = cfg.wagePh; if (WP && migSeason >= 0 && (WP.exposedOnly === undefined || (migInfo0?.bill ?? 0) >= WP.exposedOnly)) {
          // MIG2 wage phase-in variants (old saves only: migSeason is set once, at the update; a new save never has it).
          const mdSince = st.c.matchdays - migMd0; const raw = clamp((g.league.season - migSeason + 1) / WP.seasons, 0, 1);
          phase = WP.graceMd && mdSince <= WP.graceMd ? 0 : Math.pow(raw, WP.pow ?? 1);
          want = wageCost(cfg.e1) * phase;
          if (WP.start === 'afford' && raw < 1) want = Math.min(want, (WP.afford ?? 0.6) * me);
        }
        const pay = Math.min(Math.max(0, g.cash), want);
        if (cfg.soft) taxCharged += Math.max(0, want - wageBill(g, cfg.e1) * phase) * (pay / Math.max(1e-9, want));
        if (f2Warn > 0) f2Warn--;
        if (want - pay > 1e-6) { f2Warn = 12; f2s.warnings++; }
        g = { ...g, cash: g.cash - pay } as Game; wageCharged += pay; addE('wagesE1', pay); waived += want - pay; wageHour += pay; waivedHour += want - pay; if (cfg.soft) taxHour += Math.max(0, want - wageBill(g, cfg.e1) * phase) * (pay / Math.max(1e-9, want));
        if (cfg.f2?.react && want - pay > 1e-6 && strategy !== 'BASE') {
          // F2-reactive owner: the warning shows the unpaid wage and the saving per bench player; sell up to 3 non-XI
          // seniors with the highest wages (never below keep seniors, never retiring/just bought) until the cost fits ME.
          const xi = new Set(pickXI(g, st, M).map(x => x.id)); const keep = cfg.f2.keep ?? 18; let k = 0;
          const bench = seniorsOf(g).filter(p => !xi.has(p.id) && !p.retiring && st.meta.get(p.id)?.boughtYear === undefined).sort((a, b) => b.level - a.level);
          for (const p of bench) { if (k >= 3 || count(g, 4) <= keep || wageCost(cfg.e1) <= 0.9 * me) break;
            const b0 = wageBill(g, cfg.e1), c0 = g.cash; g = sell2(g, st, [p.id], M, cfg.sale); k++; f2s.sold++; f2s.soldME += (g.cash - c0) / Math.max(1, me); f2s.wageCut += (b0 - wageBill(g, cfg.e1)) / Math.max(1, me); }
        }
        // Over-cap pot: while the bill is at/over the cap, a share of the positive matchday net is earmarked for over-cap training.
        if (cfg.soft && rep.net > 0 && wageBill(g, cfg.e1) >= cfg.e1.cap * me * 0.999) pot += rep.net * (nothingLeft() ? 1 : (cfg.soft.ovr ?? SP.ovr));
        if (migSeason >= 0 && g.league.season - migSeason < 3) maxWageShare = Math.max(maxWageShare, want / Math.max(1, me));
      }
      // Ring upkeep (scaled to today's division), never below 0.
      if (builds.length && cfg.rings) {
        const want = builds.reduce((n, b) => n + b.cost * moneyMult(g) / b.mm, 0) * cfg.rings.upkeep;
        const pay = Math.min(Math.max(0, g.cash), want); g = { ...g, cash: g.cash - pay } as Game; upkeepCharged += pay; addE('upkeep', pay); waived += want - pay;
      }
      // Build fund (slider): share of positive matchday net while something is left to build.
      if (fundShare > 0 && rep.net > 0 && g.cash > rep.net && (Number.isFinite(ringPrice()) || (cfg.centre && st.centre < Math.min(10, SP.centreMax)))) { const x = rep.net * fundShare; g = { ...g, cash: g.cash - x } as Game; jar += x; }
      // Cup tie after league rounds 3/6/9/12.
      if (cfg.cup && cupBracket.length && rep.round % 3 === 0 && rep.round / 3 - 1 === cupRound) playCupRound(rep, hh, me);
      // Interstitials: RC = every 2nd senior match; launch adds suppression (protection, big moments, daily cap).
      sinceAd++;
      if (sinceAd >= 2) {
        sinceAd = 0; adsRC++;
        const dayIdx = Math.floor((clock.now - 1_700_000_000_000) / 86400_000);
        if (dayIdx !== adDay) { adDay = dayIdx; adsToday = 0; }
        const bigMoment = rep.round === 12 || (!!cfg.cup && rep.round === 9 && cupAlive);
        if (seniorMatches > 12 && !bigMoment && adsToday < 15) { if (cfg.ads !== 'removeAds') adsL++; adsToday++; }
      }
      if (cfg.age && (g.ls?.cal.md ?? 0) > mdBefore) { /* handled below */ }
    }
    if (cfg.age && (g.ls?.cal.md ?? 0) > mdBefore) {
      const dmd = (g.ls?.cal.md ?? 0) - mdBefore;
      if (cfg.report && ownsOffice(g, 'recruitment')) for (let x = mdBefore + 1; x <= mdBefore + dmd; x++) if (x % cfg.report.every === 0) { talentReport(); if (cur) cur.scout++; }
      if (ovl.length) { for (const e of ovl) e.left -= dmd; for (let i = ovl.length - 1; i >= 0; i--) if (ovl[i].left <= 0) resolveOv(i, 'auto'); }
      const cv = cvOf(st); const tgStars = new Map(g.players.filter(p => p.department < 4 && st.meta.get(p.id)?.tg !== undefined).map(p => [p.id, st.meta.get(p.id)!.stars])); const tgJoined = new Map(g.players.filter(p => p.department < 4 && st.meta.get(p.id)?.tg !== undefined).map(p => [p.id, st.meta.get(p.id)!.joined]));
      const lost0 = st.c.lost, auto0 = st.c.tgAuto;
      g = matchdayTick(g, st, M, 'BAL' as any);
      const expired = st.c.tgAuto - auto0, lostN = st.c.lost - lost0; cv.tgExpiry += expired; cv.tgExpiryLost += lostN; cv.autoLog += expired;
      if (cfg.fairAuto && lostN > 0) {
        const gone = [...tgStars.entries()].filter(([id]) => !g.players.some(p => p.id === id) && st.year - (tgJoined.get(id) ?? 0) >= (cfg.fairTenure ?? 0)).map(([, s]) => s).slice(0, lostN);
        for (const s of gone) { st.c.lost--; if (s >= 4) st.c.lostValuable--; const v = ME(g) * M.gradFee * STAR_VALUE[s - 1]; g = { ...g, cash: g.cash + v } as Game; st.c.incGrad += v; cv.fairPaid++; }
      }
    }
    // ---- Senior season end (+ rivals V2 and playoff) and club year.
    let seniorEnded = false;
    if (g.league.season > prevSeason) {
      seniorEnded = true; if (cur) cur.se++;
      for (const hs of g.league.history.slice(-(g.league.season - prevSeason))) {
        { const B1 = divisionStrength(g, 1); const qs = pool ? pool.rivals.filter(x => x.inDiv1).map(x => x.q) : [1];
          const xi = cfg.age ? pickXI(g, st, M) : []; const xm = xi.map(x => st.meta.get(x.id)).filter(Boolean) as Meta[];
          const eff = cfg.age && M.positions ? posStrength(g, st, M).S * talentF() : clubStrength(g);
          seasonLog.push([+hh.toFixed(2), hs.division, hs.position, +clubStrength(g).toFixed(1), +(clubStrength(g) / B1).toFixed(3), +Math.max(...qs).toFixed(3), Math.round(ME(g)),
            +(eff / B1).toFixed(3), +((g.cash + jar) / Math.max(1, ME(g))).toFixed(1), rings, st.centre, xm.length ? +(xm.reduce((n, m) => n + m.stars, 0) / xm.length).toFixed(2) : 0,
            xm.length ? +(xm.reduce((n, m) => n + m.age, 0) / xm.length).toFixed(1) : 0, pool && pool.peakActive ? 1 : 0, xm.filter(m => m.stars === 5).length,
            cfg.e1 ? +(wageBill(g, cfg.e1) / Math.max(1, ME(g))).toFixed(3) : 0, xm.length ? +(xm.filter(m => !m.bought && !m.migrated).length / xm.length).toFixed(2) : 0,
            cfg.starPow && xm.length ? +(xm.reduce((n, m) => n + cfg.starPow![m.stars - 1], 0) / xm.length).toFixed(3) : 0, +talentF().toFixed(3)]); }
        if (hs.promoted) { promotions++; evt(hh, 'promotion'); }
        if (hs.relegated) { relegations++; evt(hh, 'relegation'); }
        if (hs.division === 1) { div1Seasons++; if (hs.position === 1) { titles++; evt(hh, 'title'); } else if (hs.position <= 3) evt(hh, 'podium'); if (hs.relegated) relegD1++; }
        if (cfg.e4) { const me = ME(g); const tier = [0.25, 0.5, 0.75, 1, 1.5][bandOf(hs.division)]; const a = tier * me + (hs.position <= 3 ? 0.5 * me : 0); g = { ...g, cash: g.cash + a } as Game; addI('e4', a); }
        if (pool) {
          pool.step(hs.division === 1 && hs.position === 1);
          const S = cfg.age && M.positions ? posStrength(g, st, M).S * talentF() : clubStrength(g);
          if (hs.division === 2 && hs.position === 2 && g.league.division === 2) {
            playoffs++;
            const d1 = pool.rivals.filter(x => x.inDiv1).sort((a, c) => a.q - c.q);
            if (playoff(S, divisionStrength(g, 1) * d1[1].q, pool.rng)) { g = setDivision(g, 1, pool); playoffWins++; promotions++; evt(hh, 'playoffWin'); }
          } else if (hs.division === 1 && hs.position === 6) {
            playoffs++;
            if (!playoff(S, divisionStrength(g, 2) * (0.9 + 0.2 * pool.rng()), pool.rng)) { g = setDivision(g, 2, pool); relegD1++; relegations++; evt(hh, 'relegation'); }
          }
        }
        if (migSeason >= 0 && migInfo && hs.season - migSeason < 3 && cfg.e1) migInfo.firstSeasonWageShare.push(+(wageBill(g, cfg.e1) / Math.max(1, ME(g))).toFixed(3));
      }
      prevSeason = g.league.season;
      if (pool && g.league.division === 1 && g.league.round === 0) g = applyRivals(g, pool);
      if (firstDiv1 === null && g.league.best <= 1) firstDiv1 = +hh.toFixed(2);
      // New cup draw for the new season.
      if (cfg.cup) { if (cupAlive && cupBracket.length) { /* unfinished: closes without prize */ } cupBracket = []; cupAlive = false; }
    }
    if (cfg.cup && !cupBracket.length && leagueEligibility(g).eligible && g.league.round === 0 && cupSeason !== g.league.season) {
      cupSeason = g.league.season; cupBracket = drawCup(g, Spos, crng, pool); cupRound = 0; cupAlive = true; cupStat.seasons++;
    }
    for (let d = 20; d >= 1; d--) if (firstBest[d] === undefined && g.league.best <= d && g.league.history.length) { firstBest[d] = +hh.toFixed(2); if (o.probe && (d === 10 || d === 5 || d === 1)) snap(`Div ${d}`, hh); }
    // Club year: Senior season end when active, else every 12 shared matchdays.
    const md = g.ls?.cal.md ?? 0;
    const active = leagueEligibility(g).eligible;
    if (seniorEnded || (!active && md - st.lastTickMd >= 12)) {
      st.lastTickMd = md;
      const e = earnedNow(); st.earnedYear = e - lastHourTotals.earned; lastHourTotals.earned = e;
      const soldBefore = st.c.incSenior + st.c.incPot;
      g = clubYearEnd(g, st, M, strategy, seniorEnded, cfg);
      const soldNow = st.c.incSenior + st.c.incPot - soldBefore;
      if (cfg.soft && soldNow > 0) pot += soldNow * (cfg.soft.ovr ?? SP.ovr);
      if (soldNow >= 0.5 * ME(g) && soldNow > 0) evt(hh, 'bigSale');
      required += cfg.age ? 1 : 0; decisions += cfg.age ? 1 : 0; if (cfg.age) decByBand[bandOf(g.league.division)]++;
      yearEndFlag = 2; if (cur && cfg.age) cur.forced++;
    }
    { const sqNow = sqCount() + (cfg.ses?.tgDec ? st.c.tgEntries : 0), d = sqNow - sqPrev; sqPrev = sqNow;
      if (d > 0) { if (cfg.ses?.stagger && yearEndFlag > 0) for (let i = 0; i < d; i++) due.push(st.c.matchdays + 1 + Math.floor(stagRng() * 12)); else if (cur) cur.sq += d; }
      if (yearEndFlag > 0) yearEndFlag--;
      const tgE = st.c.tgEntries; if (cur && !cfg.ses?.tgDec && tgE > (st as any)._tg0) cur.forced += tgE - (st as any)._tg0; (st as any)._tg0 = tgE; }
    if (g.cash < 0) debtSteps++;
    minCash = Math.min(minCash, g.cash + jar);
    // Shock tracking.
    if (shockInfo) {
      shockInfo.minDivAfter = Math.max(shockInfo.minDivAfter, g.league.division);
      if (!leagueEligibility(g).eligible) shockInfo.ineligibleSteps++;
      if (g.cash < 0) shockInfo.debtAfter++;
    }
    // ---- Hourly bookkeeping.
    const hourCross = Math.floor(hh + 1e-9) > Math.floor(actSec / 3600 + 1e-9);
    actSec += dt;
    if (hourCross) {
      const hh = Math.floor(actSec / 3600 + 1e-9);
      const e = earnedNow(); earnedHour = e - earnedTotal; earnedTotal = e;
      const div = g.league.division; hoursInBand[bandOf(div)]++;
      const S = clubStrength(g);
      if ((o as any).diagSq && hh >= (o as any).diagSq[0] && hh <= (o as any).diagSq[1]) sqLog.push([hh, seniorsOf(g).map(p => { const m = st.meta.get(p.id); return [p.id, p.level, p.age ?? 0, m?.pos ?? -1, m?.stars ?? 0, p.retiring ? 1 : 0]; }), g.players.filter(p => p.department < 4).length, g.league.division]);
      if (o.diag) { const ps = cfg.age && M.positions ? posStrength(g, st, M) : null; hourlyD.push([hh, +S.toFixed(1), ps ? +ps.S.toFixed(1) : 0, cfg.age ? +talentF().toFixed(3) : 1, count(g, 4), ps ? ps.holes : 0, st.c.retired, st.c.sold, div, g.league.position ?? 0, f2s.sold, Math.round(paid), Math.round(g.cash + jar), Math.round(ME(g)), +(st.c.incSenior + st.c.incPot + st.c.incAuto + st.c.incGrad).toFixed(0), cfg.e1 ? +(wageBill(g, cfg.e1) / ME(g)).toFixed(3) : 0, cfg.e1 && migSeason >= 0 ? +(legacyPart(cfg.e1) / ME(g)).toFixed(3) : 0, cfg.e1 ? +(capEff(cfg.e1) / ME(g)).toFixed(3) : 0, cfg.e1 ? +(wageCost(cfg.e1) / ME(g)).toFixed(3) : 0, g.league.season]); }
      hourly.push([hh, Math.round(earnedHour), div, Math.round(g.cash + jar), +S.toFixed(1), stadiumCapacity(g), rings, Math.round(ME(g)), waitHour, noOptHour, actHour, Math.round(wageHour), Math.round(waivedHour), Math.round(taxHour), g.league.position ?? 0]); waitHour = 0; noOptHour = 0; actHour = 0; wageHour = 0; waivedHour = 0; taxHour = 0;
      const inWin = (a: number, b: number, k: string) => { if (hh > a && hh <= b) { winD1[k][0]++; if (div === 1) winD1[k][1]++; } };
      inWin(50, 200, '50-200'); inWin(200, 500, '200-500'); inWin(200, 1000, '200-1000');
      if (firstDiv1 !== null) { winD1.post[0]++; if (div === 1) winD1.post[1]++; }
      if (shockInfo) shockInfo.postDiv.push(div);
      if (shockInfo && shockInfo.recoveredIncome === null && hh > shockInfo.at + 1 && earnedHour >= 0.9 * shockInfo.pre.earnedPerH) shockInfo.recoveredIncome = +(hh - shockInfo.at).toFixed(1);
      if (o.probe && (o.probeAt ?? [1, 10, 40, 100, 250, 500]).includes(hh)) snap(`${hh} t`, hh);
      if (CHECKPOINTS.includes(hh) || hh === o.hours) {
        const recent = hourly.slice(Math.max(0, hourly.length - Math.max(1, Math.round(hh * 0.2))));
        cps.push({
          h: hh, div, best: g.league.best, S: +S.toFixed(1), Smean: +(recent.reduce((n, x) => n + x[4], 0) / recent.length).toFixed(1), Spos: +Spos.toFixed(1),
          cash: Math.round(g.cash), jar: Math.round(jar), paid: Math.round(paid), ME: Math.round(ME(g)), earned: Math.round(e), earnedPerH: Math.round(recent.reduce((n, x) => n + x[1], 0) / recent.length),
          refRate: +cashShopReferenceRate(g).toFixed(1), passiveNet: +economy(g).net.toFixed(1), cap: stadiumCapacity(g), rings, centre: st.centre,
          wageBillME: cfg.e1 ? +(wageBill(g, cfg.e1) / Math.max(1, ME(g))).toFixed(3) : 0, titles, div1Seasons, relegD1, packs, packCash: Math.round(packCash), dkk,
          seniors: count(g, 4), players: g.players.length, lost: st.c.lost, lostValuable: st.c.lostValuable, years: st.c.years, adsRC, adsL, rewardedN, rewardedCash: Math.round(rewardedCash),
          waitShare: +(waitSteps / steps).toFixed(4), maxWaitMin: maxWait * 5, decisions, trainSteps, required, blockedShare: +(blockedSteps / steps).toFixed(4),
          inc: Object.fromEntries(Object.entries({ ...inc, matchNet: f.matchNet, prize: f.prize, passive: f.passiveIncome - (inc.offline ?? 0), sponsor: f.sponsor, claims: f.claims, sales: st.c.incSenior + st.c.incPot + st.c.incAuto + st.c.incGrad }).map(([k, v]) => [k, Math.round(v as number)])),
          exp: Object.fromEntries(Object.entries({ ...exp, passiveExp: f.passiveExpense, recruit: f.recruitAuto, ...f.spend, buys: st.c.spendBuy }).map(([k, v]) => [k, Math.round(v as number)])),
          cup: { ...cupStat },
          roi: (() => {
            const me = Math.max(1, ME(g)); const rp = ringPrice(); const k = st.centre + 1;
            const cp = cfg.centre && cfg.age && k <= 10 ? centrePrice(k) : Infinity;
            let lvl = NaN;
            if (cfg.e1) { const xi = pickXI(g, st, M).map(x => g.players.find(p => p.id === x.id)!).filter(Boolean);
              const avgL = xi.reduce((n, p) => n + p.level, 0) / Math.max(1, xi.length);
              const dW = 11 * (wageOf(g, cfg.e1, avgL + 1) - wageOf(g, cfg.e1, avgL)) * 12 * (cfg.soft ? cfg.soft.multX : 1);
              lvl = dW / (12 * me); }
            return { ringME: Number.isFinite(rp) ? +(rp / me).toFixed(1) : null, ringPayback: Number.isFinite(rp) && cfg.rings ? +(rp / (cfg.rings.gain * me * 12)).toFixed(1) : null,
              centreME: Number.isFinite(cp) ? +(cp / me).toFixed(2) : null, xiLevelSeasonCostME: Number.isFinite(lvl) ? +lvl.toFixed(3) : null, cashME: +((g.cash + jar) / me).toFixed(1),
              pot: Math.round(pot), overLevels, overSpent: Math.round(overSpent), taxCharged: Math.round(taxCharged), overSteps, overActs, wait10: hourly.slice(-10).reduce((n, x) => n + x[8], 0) };
          })(),
        });
      }
    }
  }

  closeSession();
  // ---- inner functions (closures over run state) ----
  function activeRate() { const w = hourly.slice(-3); return w.length ? w.reduce((n, x) => n + x[1], 0) / (60 * w.length) : 0; }
  function packAmount(idx: number, ps = cfg.packScale) {
    const mins = cfg.packMins ? cfg.packMins[idx] : idx === 4 ? cfg.empireMin : CASH_SHOP_PACKS[idx].rewardMinutes;
    const ref = cashShopReferenceRate(g); if (!ps) return Math.round(ref * mins);
    let a = mins * Math.max(ref, ps.s * activeRate());
    if (ps.capME) a = Math.min(a, ps.capME * ME(g) * mins / 400);
    return Math.max(Math.round(ref * mins), Math.round(a));
  }
  function snap(label: string, hh: number) {
    if (snapDone.has(label)) return; snapDone.add(label);
    const me = Math.max(1, ME(g)); const xi = pickXI(g, st, M).map(x => g.players.find(p => p.id === x.id)!).filter(Boolean);
    const avgL = xi.reduce((n, p) => n + p.level, 0) / Math.max(1, xi.length);
    const tmp = xi.length ? { ...xi[Math.floor(xi.length / 2)], level: Math.round(avgL) } : null;
    const trainCost = tmp ? upgradeCost(g, tmp as Player) : NaN;
    const wageSeason = cfg.e1 ? 12 * (wageOf(g, cfg.e1, avgL + 1) - wageOf(g, cfg.e1, avgL)) : 0;
    const k = st.centre + 1; const cp = cfg.centre && cfg.age && k <= 10 ? centrePrice(k) : Infinity;
    const variants: Record<string, number[]> = { cur: [0, 1, 2, 3, 4].map(i => packAmount(i, null)) };
    for (const s of [0.05, 0.1, 0.2]) variants[`s${s}`] = [0, 1, 2, 3, 4].map(i => packAmount(i, { s }));
    variants['s0.1cap10'] = [0, 1, 2, 3, 4].map(i => packAmount(i, { s: 0.1, capME: 10 }));
    snaps.push({ label, h: +hh.toFixed(2), div: g.league.division, best: g.league.best, ME: Math.round(me), ref: +cashShopReferenceRate(g).toFixed(1), activePerMin: Math.round(activeRate()),
      ringFull: Number.isFinite(ringPrice()) ? Math.round(ringPrice() * RSEC) : null, rings, centreNext: Number.isFinite(cp) ? Math.round(cp) : null, centre: st.centre,
      trainCost: Math.round(trainCost), wageSeason: Math.round(wageSeason), cash: Math.round(g.cash + jar), earnedCash: Math.round(available(true)), packs: variants,
      wageBillME: cfg.e1 ? +(wageBill(g, cfg.e1) / me).toFixed(3) : 0, rewarded: Math.round(Math.max(10 * Math.max(4.45, cashShopReferenceRate(g)), (cfg.rewardME ?? 0.5) * me)),
      ...(o.probeAt ? (() => {
        // B4: concrete prices of what Club Cash can buy (rings and centre levels cannot: R7 / earned-only).
        const xiP = xi.filter(p => p.department === 4); const xiOne = xiP.reduce((n, p) => n + upgradeCost(g, p), 0);
        const u19 = g.players.filter(p => p.department === 3 && p.level < g.config.promotion[3]);
        const toCap = (p: Player) => { let n = 0; const q = { ...p }; for (let l = p.level; l < g.config.promotion[p.department]; l++) { q.level = l; n += upgradeCost(g, q); } return n; };
        const youth = u19.map(toCap).sort((a, b) => a - b); const youthMed = youth.length ? youth[Math.floor(youth.length / 2)] : null;
        const wc = cfg.e1 ? wageCost(cfg.e1) : 0, bill = cfg.e1 ? wageBill(g, cfg.e1) : 0, capV = cfg.e1 ? capEff(cfg.e1) : 0;
        const dWlvl = cfg.e1 ? (wageOf(g, cfg.e1, avgL + 1) - wageOf(g, cfg.e1, avgL)) : 0;
        const overNow = bill > capV; const dCostLvl = cfg.e1 && cfg.soft ? taxCost(bill + dWlvl, capV, cfg.soft) - taxCost(bill, capV, cfg.soft) : dWlvl;
        const centreK = st.centre + 1; const cpx = cfg.centre && cfg.age && centreK <= 10 ? centrePrice(centreK) : null;
        return { b4: { xiOneLevel: Math.round(xiOne), youthToCapMed: youthMed === null ? null : Math.round(youthMed), u19Below: u19.length, wageCostMD: Math.round(wc), wageSeason: Math.round(12 * wc), overCap: overNow,
          capRoomLevels: cfg.e1 && !overNow && dWlvl > 0 ? Math.floor((capV - bill) / dWlvl) : 0, dCostLvlSeason: Math.round(12 * dCostLvl), recruitCost: g.config.recruitCost, centreNext: cpx === null || !Number.isFinite(cpx) ? null : Math.round(cpx),
          paid: Math.round(paid), earnedPerMin: Math.round(activeRate()), refRate: +cashShopReferenceRate(g).toFixed(2), seniors: count(g, 4) } };
      })() : {}) });
  }
  function buildRing(price: number) {
    builds.push({ cost: price, mm: moneyMult(g) });
    g = { ...g, stadium: { ...g.stadium } } as Game;
    const seats = stadiumCapacity(g) * (Math.pow(1 + cfg.rings!.gain, 1 / RSEC) - 1);
    const levels = Math.ceil(seats / g.config.standCapacity);
    for (let k = 0; k < levels; k++) g.stadium[STANDS[k % 4]]++;
    const cap = stadiumCapacity(g), c = g.config;
    g.stadium.toilets = Math.max(g.stadium.toilets, Math.ceil((cap - c.baseService) / c.serviceCapacity));
    g.stadium.food = Math.max(g.stadium.food, Math.ceil((cap - c.baseService) / c.serviceCapacity));
    g.stadium.parking = Math.max(g.stadium.parking, Math.ceil((cap * c.parkingRatio - 20) / c.parkingPerLevel));
    g.stadium.staff = Math.max(g.stadium.staff, Math.ceil((cap - 100) / c.staffCapacity));
    ringSecs++; if (ringSecs % RSEC === 0) rings++;
  }
  function playCupRound(rep: any, hh: number, me: number) {
    const C = cfg.cup!;
    const next: CupClub[] = [];
    const final = cupRound === 3;
    for (let i = 0; i < cupBracket.length; i += 2) {
      const a = cupBracket[i], b = cupBracket[i + 1];
      const res = cupTie(crng, a.S, b.S, C.gamma);
      const w = res.aWins ? a : b, l = res.aWins ? b : a;
      // Global statistics: underdog = higher division number (same division: skip).
      if (a.div !== b.div) {
        const gap = Math.abs(a.div - b.div), key = gap <= 3 ? '1-3' : gap <= 7 ? '4-7' : gap <= 11 ? '8-11' : '12+';
        const under = a.div > b.div ? a : b; cupGap[key] = cupGap[key] ?? [0, 0]; cupGap[key][0]++; if (w === under) cupGap[key][1]++;
      }
      if (a.you || b.you) {
        const you = a.you ? a : b, opp = a.you ? b : a, won = w === you; if (cur) cur.cup++;
        cupStat.played++; const yb = cupByBand[bandOf(you.div)]; yb.ties++; if (cupRound === 0) yb.seasons++;
        const home = final || opp.div < you.div || (opp.div === you.div && crng() < 0.5);
        if (home) { cupStat.home++; const gate = C.gate * me, cost = C.homeCost * me; g = { ...g, cash: g.cash + gate } as Game; addI('cupGate', gate); const pay = Math.min(Math.max(0, g.cash), cost); g = { ...g, cash: g.cash - pay } as Game; addE('cupCost', pay); }
        if (won) {
          cupStat.won++; yb.wins++; if (cupRound === 2) yb.finals++; if (final) yb.titles++; if (cupBand(opp.div) < cupBand(you.div)) yb.kills++;
          const prize = C.round * me + (final ? C.title * me : 0); g = { ...g, cash: g.cash + prize } as Game; addI('cupPrize', prize);
          if (opp.div < you.div) cupStat.giantKills++;
          const bandGap = cupBand(you.div) - cupBand(opp.div);
          if (bandGap >= 2) { cupStat.bigUpsets++; evt(hh, 'bigUpset'); }
          if (bandGap > 0) { cupStat.bandKills++; evt(hh, 'giantKill'); if (C.giant > 0) { const x = C.giant * bandGap * me; g = { ...g, cash: g.cash + x } as Game; addI('cupGiant', x); } }
          if (cupRound === 1) cupStat.sf++;
          if (cupRound === 0) cupStat.qf++;
          
          if (cupRound === 2) { cupStat.finals++; evt(hh, 'cupFinal'); }
          if (final) { cupStat.titles++; evt(hh, 'cupTitle'); }
        } else { if (cupRound === 0) { cupStat.exitsR16++; evt(hh, 'cupExit'); } cupAlive = false; }
      }
      next.push({ ...w, S: w.you ? Spos_now() : w.S });
      if (final) cupWinnerBand[cupBand(w.div)]++;
    }
    cupBracket = final ? [] : next; cupRound++;
    if (final) cupAlive = false;
  }
  function Spos_now() { return cfg.age && M.positions ? posStrength(g, st, M).S * talentF() : clubStrength(g); }

  // ---- Fun analytics (proxies, see plan/05 §2)
  const msT = ev.filter(e => MILESTONES.has(e.t)).map(e => e.h).sort((a, b) => a - b);
  const gapsOf = (ts: number[], a: number, b: number) => { const t = [a, ...ts.filter(x => x > a && x <= b), b]; const gs: number[] = []; for (let i = 1; i < t.length; i++) gs.push(t[i] - t[i - 1]); return gs; };
  const q = (xs: number[], p: number) => { if (!xs.length) return null; const y = [...xs].sort((a, b) => a - b); return +y[Math.min(y.length - 1, Math.floor(p * (y.length - 1) + 0.5))].toFixed(2); };
  const gapStats = (a: number, b: number) => { const gs = gapsOf(msT, a, b); return { n: gs.length - 1, median: q(gs, 0.5), p90: q(gs, 0.9), max: q(gs, 1) }; };
  const journeyEnd = firstDiv1 ?? o.hours;
  // Entropy of event types per 10 h window.
  const ent: number[] = [], distinct: number[] = [];
  for (let a = 0; a < o.hours; a += 10) {
    const c: Record<string, number> = {}; for (const e of ev) if (e.h > a && e.h <= a + 10) c[e.t] = (c[e.t] ?? 0) + 1;
    const n = Object.values(c).reduce((x, y) => x + y, 0); if (!n) { ent.push(0); distinct.push(0); continue; }
    ent.push(-Object.values(c).reduce((x, k) => x + k / n * Math.log2(k / n), 0)); distinct.push(Object.keys(c).length);
  }
  // Bands: hours, milestones/h, max milestone gap inside the band, first-seen event types.
  const seen = new Set<string>(); const bands = [0, 1, 2, 3, 4].map(() => ({ hours: 0, ms: 0, newTypes: [] as string[], maxGap: 0 }));
  for (let b = 0; b < 5; b++) bands[b].hours = hoursInBand[b];
  for (const e of ev) { if (MILESTONES.has(e.t)) bands[e.b].ms++; if (!seen.has(e.t)) { seen.add(e.t); bands[e.b].newTypes.push(e.t); } }
  { let last = 0, lastB = -1; for (const e of ev.filter(x => MILESTONES.has(x.t))) { if (e.b === lastB) bands[e.b].maxGap = Math.max(bands[e.b].maxGap, +(e.h - last).toFixed(2)); last = e.h; lastB = e.b; } }
  // Setbacks: relegations (recovery = back to the division left), income dips (>30 % below the previous 5 h).
  const relegRec: number[] = []; let unrecovered = 0;
  { const div = hourly.map(x => x[2]); const rel = ev.filter(e => e.t === 'relegation');
    for (const r of rel) { const hIdx = Math.ceil(r.h); const before = div[Math.max(0, hIdx - 2)] ?? 20; const target = Math.min(before, (div[hIdx - 1] ?? 20) - 1);
      let k = hIdx; while (k < div.length && div[k] > target) k++; if (k < div.length) relegRec.push(k - hIdx + 1); else unrecovered++; } }
  const dips: number[] = []; let dipOpen = -1, dipRef = 0;
  for (let i = 5; i < hourly.length; i++) { const avg = (hourly[i - 1][1] + hourly[i - 2][1] + hourly[i - 3][1] + hourly[i - 4][1] + hourly[i - 5][1]) / 5;
    if (dipOpen < 0 && avg > 0 && hourly[i][1] < 0.7 * avg) { dipOpen = i; dipRef = avg; } else if (dipOpen >= 0 && hourly[i][1] >= 0.9 * dipRef) { dips.push(i - dipOpen); dipOpen = -1; } }
  const growth = (a: number, b: number) => hourly[b - 1] && hourly[a - 1] ? +(Math.max(1, avgE(b)) / Math.max(1, avgE(a))).toFixed(2) : null;
  function avgE(h1: number) { const w = hourly.slice(Math.max(0, h1 - 5), h1); return w.reduce((n, x) => n + x[1], 0) / Math.max(1, w.length); }
  const funX = {
    milestones: msT.length, gapAll: gapStats(0, o.hours), gapJourney: gapStats(0, journeyEnd), gapPost: firstDiv1 !== null ? gapStats(firstDiv1, o.hours) : null,
    entropyMean: +(ent.reduce((a, b) => a + b, 0) / Math.max(1, ent.length)).toFixed(3), distinctMean: +(distinct.reduce((a, b) => a + b, 0) / Math.max(1, distinct.length)).toFixed(2),
    entropyFirst100: +(ent.slice(0, 10).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(10, ent.length))).toFixed(3), entropyAfter200: ent.length > 20 ? +(ent.slice(20).reduce((a, b) => a + b, 0) / (ent.length - 20)).toFixed(3) : null,
    bands, relegRecovery: { n: relegRec.length, median: q(relegRec, 0.5), max: q(relegRec, 1), unrecovered }, dips: { n: dips.length, median: q(dips, 0.5), max: q(dips, 1), open: dipOpen >= 0 },
    incomeGrowth: { '10-25': growth(10, 25), '25-50': growth(25, 50), '50-100': growth(50, 100), '100-250': growth(100, 250), '250-500': growth(250, 500), '500-1000': growth(500, 1000) },
    sessions, sessWithAct, sessWithEv, maxSessDry,
    sessProg: { median: q(sessProg.filter(Number.isFinite), 0.5), p10: q(sessProg.filter(Number.isFinite), 0.1), share5: +(sessProg.filter(x => x >= 0.05).length / Math.max(1, sessProg.length)).toFixed(3), noGoal: sessProg.filter(x => !Number.isFinite(x)).length },
  };
  if (shockInfo) {
    const pd: number[] = shockInfo.postDiv; const worst = Math.max(shockInfo.pre.div, ...pd); const tw = pd.indexOf(worst);
    shockInfo.worstDiv = worst; shockInfo.hoursToWorst = tw + 1;
    if (worst <= shockInfo.pre.div) shockInfo.recoveredDiv = 0;
    else { const k = pd.findIndex((d, i) => i > tw && d <= shockInfo.pre.div); shockInfo.recoveredDiv = k >= 0 ? k + 1 - (tw + 1) : null; }
    delete shockInfo.postDiv;
  }
  // ---- Summary
  const evCount: Record<string, number> = {}; for (const e of ev) evCount[e.t] = (evCount[e.t] ?? 0) + 1;
  return {
    cfg: finalCfg.key, override: o.override ?? (process.env.LAUNCH_OVERRIDE ? JSON.parse(process.env.LAUNCH_OVERRIDE) : undefined), strategy: o.strategy, pay: o.pay, profile: o.profile, seed: o.seed, hours: o.hours,
    migrateAt: o.migrateAt, shock: o.shock?.kind, firstDiv1, firstBest, titles, div1Seasons, relegD1, playoffs, playoffWins, promotions, relegations,
    winD1, hoursInBand, debtSteps, minCash: Math.round(minCash), waived: Math.round(waived), wageCharged: Math.round(wageCharged), upkeepCharged: Math.round(upkeepCharged),
    cup: { ...cupStat, gap: cupGap, winnerBand: cupWinnerBand, byBand: cupByBand }, rings, centre: st.centre, packs, packCash: Math.round(packCash), dkk,
    ads: { rc: adsRC, launch: adsL, seniorMatches, rewardedN, rewardedCash: Math.round(rewardedCash) },
    fun: { noOption: +(noOption / steps).toFixed(4), choseWait: +(choseWait / steps).toFixed(4), noOptByBand, waitShare: +(waitSteps / steps).toFixed(4), maxWaitMin: maxWait * 5, waitSave: +(waitSave / steps).toFixed(4), waitCapped: +(waitCapped / steps).toFixed(4), waitOther: +(waitOther / steps).toFixed(4), maxSaveMin: maxSave * 5,
      decisions: decisions + st.c.decisionsOpt, trainSteps, required, blockedShare: +(blockedSteps / steps).toFixed(4), stepsByBand, waitByBand, decByBand },
    age: { legends, lost: st.c.lost, lostValuable: st.c.lostValuable, years: st.c.years, sold: st.c.sold, soldPot: st.c.soldPot, bought: st.c.bought, grads: st.c.grads, multiBlock: st.c.multiBlock, posHoleYears: st.c.posHoleYears, noGkMatchdays: st.c.noGkMatchdays, bottleneckYears: st.c.bottleneckYears, tgEntries: st.c.tgEntries, homegrownS: st.c.homegrownS, retired: st.c.retired },
    evCount, funX, events: o.series ? ev : undefined, cps, hourly: o.series ? hourly : undefined, hourlyLite: hourly.map(x => [x[1], x[2], x[4], x[5], x[8], x[9], x[10], x[3]]),
    migInfo: migInfo ? { ...migInfo, after: { S: +clubStrength(g).toFixed(1), div: g.league.division, lost: st.c.lost - migInfo.lost0, lostValuable: st.c.lostValuable, maxWageShare: +maxWageShare.toFixed(3) } } : undefined,
    shockInfo, seasonLog,
    soft: { overLevels, overSpent: Math.round(overSpent), taxCharged: Math.round(taxCharged), overSteps, overActs, pot: Math.round(pot) },
    career: (() => { const cv = cvOf(st); return { ret: cv.ret, declStart: cv.declStart, overflowN: cv.overflowN, overflowLost: cv.overflowLost, overflowYears: cv.overflowYears, maxOverflow: cv.maxOverflow, tgFullYears: cv.tgFullYears, fairPaid: cv.fairPaid, autoLog: cv.autoLog, tgExpiry: cv.tgExpiry, tgExpiryLost: cv.tgExpiryLost, tgEntries: st.c.tgEntries, ovList: (cv as any).ovList ?? [], years: st.c.years, incGrad: Math.round(st.c.incGrad), incAuto: Math.round(st.c.incAuto) }; })(),
    prem: { n: (st.c as any).premSales ?? 0, inc: Math.round((st.c as any).incPrem ?? 0) },
    trace: o.sesTrace ? trace : undefined, talentReport: cfg.report ? rep : undefined, ovStat: cfg.ovList ? { ...ovStat, open: ovl.length } : undefined, f2: cfg.f2 ? f2s : undefined,
    migInfo0: migInfo0 && cfg.wagePh ? { ...migInfo0, legLambda } : migInfo0, hourlyW: migrating ? hourly.map(x => [x[0], x[1], x[2], x[3], x[4], x[7], x[11], x[12], x[13], x[14]]) : undefined,
    ses: agg.map(A => ({ ...A, streak: undefined, goalME: A.goalME.length ? +[...A.goalME].sort((x, y) => x - y)[Math.floor(A.goalME.length / 2)].toFixed(2) : null })),
    snaps, bidSold, ...(o.diag ? { hourlyD } : {}), ...((o as any).diagSq ? { sqLog } : {}),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Club year end: ageing, decline, strategy sales/buys, overage handling (plan-age-lib clubYearEnd, extended)
// ---------------------------------------------------------------------------------------------------------------
/** FINAL star-phase reference: expected star weight of a recruit at the centre level reachable in division d
 *  (level k needs best division <= 21-2k), relative to centre 10; Div 1 = 1 (raw D1 calibration). */
// Typical XI mean star weight by division (final-wbar: 12 seeds x 150 h, D1-only GV4n x 0.98; smoothed). Div 1 = raw.
export let RHO_TABLE: number[] = [1, 0.89, 0.78, 0.70, 0.675, 0.675, 0.67, 0.665, 0.665, 0.66, 0.66, 0.65, 0.65, 0.645, 0.64, 0.635, 0.635, 0.63, 0.63, 0.63];
function rhoOf(d: number, w: number[], mode: 'centre' | 'one' | 'table'): number {
  if (d <= 1 || mode === 'one') return 1;
  const E = (k: number) => { const s = centreS(k); return STAR_P0.reduce((n, p, i) => n + (p + (STAR_P10[i] - p) * s) * w[i], 0); };
  if (mode === 'centre') { const k = clamp(Math.floor((21 - d) / 2), 1, 10); return E(k) / E(10); }
  // 'table': typical XI mean star weight by division (final-wbar run, GV4n weights x 0.98 where w3 = 0.580), rescaled.
  return RHO_TABLE[Math.min(RHO_TABLE.length - 1, d - 1)] * (w[2] / 0.580);
}
/** MIG2 migration model (applied once at the update, after migrateMeta). Deterministic from ids (no RNG draws). */
const h32m = (a: number, b: number) => { let x = (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x27d4eb2f, 0xc2b2ae35)) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0; x ^= x >>> 12; return (x >>> 0) / 4294967296; };
function migrate2(g: Game, st: AgeState, M: Model, cfg: LaunchCfg) {
  const m2 = cfg.mig2!; const sen = g.players.filter(p => p.department === 4).sort((a, b) => b.level - a.level || a.id - b.id);
  if (m2.pos === 'xi') {
    // XI first: the 11 best seniors fill 1 GK / 4 DEF / 4 MID / 2 FWD (order inside the XI by id hash = identity, no strength effect);
    // the bench fills the target shares 3/8/8/6 (per 25), best remaining first -> every position has cover.
    const top = sen.slice(0, 11).sort((a, b) => h32m(a.id, 0x51) - h32m(b.id, 0x51)); const slots = [0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3];
    const n = [0, 0, 0, 0];
    top.forEach((p, i) => { const pos = slots[i] ?? 2; st.meta.get(p.id)!.pos = pos as Pos; n[pos]++; });
    const T = [3, 8, 8, 6];
    for (const p of sen.slice(11)) { let best = 0, gap = -Infinity; for (let i = 0; i < 4; i++) { const gp = T[i] / 25 * sen.length - n[i]; if (gp > gap) { gap = gp; best = i; } } st.meta.get(p.id)!.pos = best as Pos; n[best]++; }
  }
  if (m2.stars === 'rank' && cfg.starPow) {
    // Visible stars from level rank: the XI's mean star weight equals the division-typical rho(d) at the update (no star shock,
    // no star bonus). Upgrades go to the best players first, downgrades to the weakest; bench/juniors keep their hash stars.
    const w = cfg.starPow, d = g.league.division, target = cfg.starPhase ? rhoOf(d, w, cfg.starPhase.rho ?? 'centre') : 1;
    const xi = pickXI(g, st, M).map(x => st.meta.get(x.id)!).filter(Boolean); const lv = new Map(g.players.map(p => [p.id, p.level]));
    const ids = pickXI(g, st, M).map(x => x.id).sort((a, b) => (lv.get(b) ?? 0) - (lv.get(a) ?? 0));
    const mean = () => xi.reduce((n, m) => n + w[m.stars - 1], 0) / Math.max(1, xi.length);
    for (let k = 0; k < 60 && mean() < target - 0.01; k++) { const id = ids.find(i => st.meta.get(i)!.stars < 5 && w[st.meta.get(i)!.stars] - w[st.meta.get(i)!.stars - 1] <= (target - mean()) * xi.length + 0.05) ?? ids.find(i => st.meta.get(i)!.stars < 5); if (id === undefined) break; st.meta.get(id)!.stars++; }
    for (let k = 0; k < 60 && mean() > target + 0.03; k++) { const id = [...ids].reverse().find(i => st.meta.get(i)!.stars > 1); if (id === undefined) break; st.meta.get(id)!.stars--; }
  }
  if (m2.juniorAge === 'level') {
    // Junior ages from level progress inside the band (progress -> older), hash only breaks ties: the squad structure decides who ages out first.
    for (const p of g.players) { if (p.department >= 4) continue; const m = st.meta.get(p.id)!; const [lo, hi] = M.bands[p.department]; const e = ENTRY(g, p.department), c = g.config.promotion[p.department];
      const pr = c > e ? Math.min(1, Math.max(0, (p.level - e) / (c - e))) : 0; const wdt = hi - lo + 1; m.age = lo + Math.min(wdt - 1, Math.floor((0.6 * pr + 0.4 * h32m(p.id, 0x77)) * wdt)); }
  }
  if (m2.calm) (st as any).calmUntil = st.year + m2.calm;
  if (m2.rel) (st as any).migYear = st.year;
  if (m2.declGrace !== undefined) (st as any).declGrace = m2.declGrace;
  if (m2.declPh) (st as any).declPh = m2.declPh;
}
function clubYearEnd(g: Game, st: AgeState, M: Model, S: Strategy, seniorSeasonEnded: boolean, cfg: LaunchCfg): Game {
  st.year++; st.c.years++;
  st.earnedLast = st.earnedYear; st.earnedYear = 0; st.ffpSpent = 0; st.buysYear = 0; st.potSalesYear = 0; st.gradYear = 0; st.seniorSalesYear = 0; st.scoutsYear = 0;
  if (!M.age) return g;
  g = { ...g, players: g.players.map(p => ({ ...p })) } as Game;
  for (const p of g.players) {
    const m = st.meta.get(p.id); if (!m) continue;
    if (p.department === 4) { if (seniorSeasonEnded) m.age = p.age ?? m.age; else { m.age++; p.age = m.age; } m.snr = (m.snr ?? 0) + 1; }
    else m.age++;
  }
  // Career profiles: re-draw this season's retirement announcement with the profile-shifted age (separate RNG stream).
  if (cfg.career && seniorSeasonEnded) {
    const cv = cvOf(st);
    for (const p of g.players) { if (p.department !== 4) continue; const dd = profOf(p.id, cfg); if (!dd) continue; p.retiring = cv.rng() < retirementChance(g, (p.age ?? 18) - dd); }
  }
  // Decline only for players who BECOME 31+ in the age model (migrated veterans are spared retroactive decline).
  const migY = (st as any).migYear ?? 0, declG = (st as any).declGrace ?? 1, declPh = (st as any).declPh ?? 0;
  if (M.decline) for (const p of g.players) {
    const m = st.meta.get(p.id); if (!m || p.department !== 4) continue;
    const dd = profOf(p.id, cfg), ea = m.age - dd;
    if (ea < 31) continue;
    if (m.migrated && ((m.se ?? 18) + (m.snr ?? 0) - 1 >= 31 || (st as any).declGrace !== undefined) && st.year - migY <= declG) continue;
    let r = ea >= 35 ? M.decline[2] : ea >= 33 ? M.decline[1] : M.decline[0];
    if (declPh && m.migrated) r *= clamp((st.year - migY - declG) / declPh, 0, 1);
    const cv = cvOf(st); if (!(m as any).declined) { (m as any).declined = true; cv.declStart.push([m.age, dd]); }
    if (r <= 0) continue;
    p.level = Math.max(15, p.level - Math.max(1, Math.round(p.level * r)));
  }
  const rank = needRank(g, st, M);
  const sens = () => seniorsOf(g).map(p => ({ p, m: st.meta.get(p.id)! })).filter(x => x.m);
  const readyN = () => g.players.filter(p => p.department === 3 && p.level >= g.config.promotion[3] && (st.meta.get(p.id)?.age ?? 0) >= M.bands[4][0] - M.playUp).length;
  const xiIds = () => new Set(pickXI(g, st, M).map(x => x.id));
  const calm = (st as any).calmUntil !== undefined && st.year <= (st as any).calmUntil;
  const sellBatch = (ids0: number[]) => { const ids = calm ? ids0.filter(id => !(g.players.find(p => p.id === id)?.department === 4 && st.meta.get(id)?.migrated)) : ids0; if (ids.length) { g = sell2(g, st, ids, M, cfg.sale); st.c.decisionsOpt++; } };
  const ofs = cfg.buy ? offers(g, st) : [];
  const buy = (o: ReturnType<typeof offers>[number]) => {
    const budget = 0.3 * st.earnedLast - st.ffpSpent;
    if (!cfg.buy || st.buysYear >= 1 || o.price > budget || o.price > g.cash || count(g, 4) >= 25) return;
    if (cfg.e1 && wageBill(g, cfg.e1) + wageOf(g, cfg.e1, o.level) > cfg.e1.cap * ME(g)) { st.c.decisionsOpt++; return; } // blocked by the wage budget
    const id = g.nextId;
    st.meta.set(id, { age: o.age, pos: o.pos, stars: o.stars, joined: st.year, se: o.age, snr: 0, bought: o.price, boughtYear: st.year });
    st.buysYear++; st.ffpSpent += o.price; st.c.bought++; st.c.spendBuy += o.price; st.c.decisionsOpt++; st.knownNext = id + 1;
    g = { ...g, cash: g.cash - o.price, nextId: id + 1, players: [...g.players, { id, name: `Signing ${id}`, department: 4, team: 0, level: o.level, age: o.age } as Player] } as Game;
  };
  if (S === 'TF') {
    const xi = xiIds(); const room = readyN() - (25 - count(g, 4));
    sellBatch(sens().filter(x => !xi.has(x.p.id) && x.m.age >= 25).sort((a, b) => b.m.age - a.m.age).slice(0, Math.max(0, room + 1)).map(x => x.p.id));
    const surplus = g.players.filter(p => p.department === 3 && (st.meta.get(p.id)?.stars ?? 0) <= 3 && potentialFee(g, st, p, M) > 0).sort((a, b) => potentialFee(g, st, b, M) - potentialFee(g, st, a, M)).slice(0, Math.max(0, M.quota - 2));
    sellBatch(surplus.map(p => p.id));
  } else if (S === 'SK') {
    for (const o of ofs.sort((a, b) => b.level - a.level)) {
      if (count(g, 4) >= 25) { const xi = xiIds(); const old = sens().filter(x => !xi.has(x.p.id) && x.m.age >= 31).sort((a, b) => b.m.age - a.m.age)[0]; if (old) sellBatch([old.p.id]); }
      buy(o);
    }
    // Without a market the big club keeps its veterans; it frees a slot only for 4-5 star talents.
    const star = g.players.filter(p => p.department === 3 && p.level >= g.config.promotion[3] && (st.meta.get(p.id)?.stars ?? 0) >= 4).length;
    if (star > 25 - count(g, 4)) { const xi = xiIds(); sellBatch(sens().filter(x => !xi.has(x.p.id)).sort((a, b) => rank(a.p, a.m) - rank(b.p, b.m)).slice(0, star - (25 - count(g, 4))).map(x => x.p.id)); }
  } else if (S === 'HK') {
    const xi = xiIds();
    sellBatch(sens().filter(x => (!xi.has(x.p.id) && x.m.age >= 26) || (xi.has(x.p.id) && x.m.age >= 28 && readyN() > 0)).map(x => x.p.id));
    for (const o of ofs.filter(o => o.age <= 23).sort((a, b) => b.stars - a.stars || b.level - a.level)) buy(o);
    const surplus = g.players.filter(p => p.department === 3 && potentialFee(g, st, p, M) > 0).sort((a, b) => potentialFee(g, st, b, M) - potentialFee(g, st, a, M)).slice(0, M.quota);
    sellBatch(surplus.map(p => p.id));
  } else if (S === 'HK2') {
    // Value-aware trading club: sells surplus seniors from 25, and up to two 4-5 star XI players aged 24-27 at peak
    // value when a ready replacement waits in the U19 (the money goes to the over-cap pot when the soft cap is on).
    const xi = xiIds();
    sellBatch(sens().filter(x => !xi.has(x.p.id) && x.m.age >= 25).map(x => x.p.id));
    const peak = sens().filter(x => xi.has(x.p.id) && x.m.stars >= 4 && x.m.age >= 24 && x.m.age <= 27).sort((a, b) => b.p.level - a.p.level).slice(0, Math.min(2, readyN()));
    sellBatch(peak.map(x => x.p.id));
    const surplus = g.players.filter(p => p.department === 3 && potentialFee(g, st, p, M) > 0).sort((a, b) => potentialFee(g, st, b, M) - potentialFee(g, st, a, M)).slice(0, M.quota);
    sellBatch(surplus.map(p => p.id));
  } else if (S === 'BAL') {
    const xi = xiIds();
    const goodReady = g.players.filter(p => p.department === 3 && p.level >= g.config.promotion[3] && (st.meta.get(p.id)?.stars ?? 0) >= 3 && (st.meta.get(p.id)?.age ?? 0) >= 18).length;
    const room = goodReady - (25 - count(g, 4));
    sellBatch(sens().filter(x => !xi.has(x.p.id) && x.m.age >= 29).sort((a, b) => rank(a.p, a.m) - rank(b.p, b.m)).slice(0, Math.max(0, room)).map(x => x.p.id));
    const ps = posStrength(g, st, M);
    if (ps.holes > 0 || sens().filter(x => !x.p.retiring).length < 11) { const o = ofs.sort((a, b) => b.level - a.level)[0]; if (o) buy(o); }
    const surplus = g.players.filter(p => p.department === 3 && (st.meta.get(p.id)?.stars ?? 0) <= 2 && potentialFee(g, st, p, M) > 0).slice(0, 3);
    sellBatch(surplus.map(p => p.id));
  } else if (S === 'DYN') {
    // Skilled manager: room for every ready talent with >= 3 stars by selling the weakest-potential non-XI seniors
    // (low stars, early-peak profile, old first); never sells 4-5 star players <= 29; keeps the squad young.
    const xi = xiIds();
    const goodReady = g.players.filter(p => p.department === 3 && p.level >= g.config.promotion[3] && (st.meta.get(p.id)?.stars ?? 0) >= 3 && (st.meta.get(p.id)?.age ?? 0) >= 18 - M.playUp).length;
    const room = goodReady - (25 - count(g, 4));
    const keepScore = (x: { p: Player; m: Meta }) => 10 * x.m.stars + 3 * profOf(x.p.id, cfg) - Math.max(0, x.m.age - 26) * 2 + (xi.has(x.p.id) ? 15 : 0);
    sellBatch(sens().filter(x => !(x.m.stars >= 4 && x.m.age <= 29)).sort((a, b) => keepScore(a) - keepScore(b)).slice(0, Math.max(0, room)).map(x => x.p.id));
    const ps = posStrength(g, st, M);
    if (ps.holes > 0 || sens().filter(x => !x.p.retiring).length < 11) { const o = ofs.sort((a, b) => b.level - a.level)[0]; if (o) buy(o); }
    const surplus = g.players.filter(p => p.department === 3 && (st.meta.get(p.id)?.stars ?? 0) <= 2 && potentialFee(g, st, p, M) > 0).slice(0, 3);
    sellBatch(surplus.map(p => p.id));
  } else if (S === 'NAIVE') {
    // Mistake-prone: sells the two most valuable YOUNG XI players for quick cash, keeps the veterans,
    // and tries to buy the most expensive offer regardless of the wage budget (blocked by E1).
    const xi = xiIds();
    sellBatch(sens().filter(x => xi.has(x.p.id) && x.m.age <= 25).sort((a, b) => b.p.level - a.p.level).slice(0, 2).map(x => x.p.id));
    const o = ofs.sort((a, b) => b.price - a.price)[0]; if (o) buy(o);
  }
  g = seniorIntake(g, st, M, rank);
  const over0 = () => g.players.filter(p => p.department < 4 && (st.meta.get(p.id)?.age ?? 0) > M.bands[p.department][1] && !(st.meta.get(p.id)!.migrated && st.year - migY <= M.grace));
  const over = () => {
    const all = over0();
    if (!M.migWave) return all;
    const mig = all.filter(p => st.meta.get(p.id)!.migrated).sort((a, b) => st.meta.get(b.id)!.age - st.meta.get(a.id)!.age || b.level - a.level).slice(0, M.migWave);
    return [...all.filter(p => !st.meta.get(p.id)!.migrated), ...mig];
  };
  let overNow = 0, ov4 = 0, ovVal = 0, ovNew = 0, ovAge = 0;
  for (const p of over()) {
    const m = st.meta.get(p.id); if (!m) continue;
    if (p.level < g.config.promotion[p.department]) { const r = act(g, { type: 'upgrade', ids: [p.id], amount: 'max' }); if (r.game !== g) g = r.game; }
    const q = g.players.find(x => x.id === p.id); if (!q) continue;
    if (q.department < 3 && canPromoteAge(g, st, M, q)) { const r = act(g, { type: 'promote', ids: [q.id] }); if (r.game !== g) g = r.game; continue; }
    if (m.tg === undefined && countTg(g, st) < M.tgSlots) { m.tg = M.tgMatchdays; st.c.tgEntries++; continue; }
    if (m.tg === undefined) {
      const cv = cvOf(st); cv.overflowN++; overNow++; const cash0 = g.cash; if (m.stars >= 4) ov4++; ovAge += m.age; if (st.year - m.joined < 1) ovNew++;
      const lost0 = st.c.lost; const stars = m.stars;
      const OVL = (st as any).ovl as any[] | undefined, oc = (st as any).ovlCfg;
      if (OVL && oc && oc.react !== 'immediate') {
        // FINAL decision list: off the squad (no training, match, wage or capacity), countdown in played matchdays.
        const fee = (st.year - m.joined >= (cfg.fairTenure ?? 0) ? ME(g) * M.gradFee * STAR_VALUE[stars - 1] : 0);
        OVL.push({ p: { ...q }, left: oc.deadline, created: 0, createdAct: 0, offline: 0, md0: g.ls?.cal.md ?? 0, fee });
        g = { ...g, players: g.players.filter(x => x.id !== q.id) } as Game; cv.autoLog++; continue;
      }
      g = sellPlayers(g, st, [q.id], M, 'auto'); st.c.tgAuto++;
      if (st.c.lost > lost0) { cv.overflowLost++; if (cfg.fairAuto && st.year - m.joined >= (cfg.fairTenure ?? 0)) { st.c.lost--; if (stars >= 4) st.c.lostValuable--; const v = ME(g) * M.gradFee * STAR_VALUE[stars - 1]; g = { ...g, cash: g.cash + v } as Game; st.c.incGrad += v; cv.fairPaid++; } }
      cv.autoLog++; ovVal += g.cash - cash0;
    }
  }
  { const cv = cvOf(st) as any; if (overNow) (cv.ovList ??= []).push([overNow, ov4, +(ovVal / Math.max(1, ME(g))).toFixed(4), ovNew, +(ovAge / overNow).toFixed(1), g.league.division]); }
  { const cv = cvOf(st); if (overNow) { cv.overflowYears++; cv.maxOverflow = Math.max(cv.maxOverflow, overNow); } cv.tgFullYears += countTg(g, st) >= M.tgSlots ? 1 : 0; }
  const blocked = [0, 1, 2, 3].filter(d => g.players.some(p => p.department === d && (st.meta.get(p.id)?.age ?? 0) > M.bands[d][1] && st.meta.get(p.id)?.tg === undefined && !st.meta.get(p.id)?.migrated)).length;
  if (blocked >= 2) st.c.multiBlock++;
  const free = 25 - count(g, 4);
  const readyAll = g.players.filter(p => p.department === 3 && p.level >= g.config.promotion[3] && (st.meta.get(p.id)?.age ?? 0) >= 18).length;
  if (readyAll > free) { st.c.bottleneckYears++; st.c.bottleneckSize += readyAll - free; }
  const ps = posStrength(g, st, M); if (M.positions && ps.holes > 0) { st.c.posHoleYears++; st.c.posHoles += ps.holes; }
  return g;
}

/** Career profile shift (years) of a player, deterministic from the id (own stream: no effect on other RNG). */
function profOf(id: number, cfg: LaunchCfg) {
  const c = cfg.career; if (!c) return 0;
  const u = mulberry(id * 2654435761 + 0x9e3779b9)();
  return u < c.pEarly ? -c.spread : u > 1 - c.pLate ? c.spread : 0;
}
type CV = { rng: () => number; declStart: number[][]; ret: number[][]; overflowN: number; overflowLost: number; overflowYears: number; maxOverflow: number; tgFullYears: number; fairPaid: number; autoLog: number; tgExpiry: number; tgExpiryLost: number };
function cvOf(st: AgeState): CV {
  const a = st as any;
  if (!a.cv) a.cv = { rng: mulberry(0x1234567 + st.knownNext), declStart: [], ret: [], overflowN: 0, overflowLost: 0, overflowYears: 0, maxOverflow: 0, tgFullYears: 0, fairPaid: 0, autoLog: 0, tgExpiry: 0, tgExpiryLost: 0 };
  return a.cv;
}
/** Sale with the v2 star premium: 4-5 star seniors aged <= maxAge sell for max(prem x value, floorME x ME x A(age) x star). */
function sell2(g: Game, st: AgeState, ids: number[], M: Model, sale: SaleCfg | null | undefined): Game {
  let extra = 0, k = 0;
  if (sale) for (const id of ids) {
    const p = g.players.find(x => x.id === id), m = st.meta.get(id);
    if (!p || !m || p.department !== 4) continue;
    if (m.boughtYear !== undefined && st.year - m.boughtYear < 2) continue;
    const sv = seniorValue(g, st, p, k); const pf = potentialFee(g, st, p, M);
    if (pf > sv) continue;
    k++;
    if (m.stars >= 4 && m.age <= sale.maxAge) {
      const n = st.seniorSalesYear + k - 1, sat = n < 4 ? 1 : Math.pow(0.85, n - 3);
      extra += Math.max(sv * sale.prem, sale.floorME * ME(g) * ageFactor(m.age) * STAR_VALUE[m.stars - 1] * sat) - sv;
      st.c.premSales = (st.c.premSales ?? 0) + 1;
    }
  }
  g = sellPlayers(g, st, ids, M, 'opt');
  if (extra > 0) { st.c.incSenior += extra; st.c.incPrem = (st.c.incPrem ?? 0) + extra; g = { ...g, cash: g.cash + extra } as Game; }
  return g;
}
function playoff(S: number, opp: number, rng: () => number) {
  const gf = poisson(rng, expectedGoals(S, opp)), ga = poisson(rng, expectedGoals(opp, S));
  if (gf !== ga) return gf > ga;
  return rng() < Math.max(0.4, Math.min(0.6, 0.5 + 0.1 * (S - opp) / Math.max(S, opp)));
}
function setDivision(x: Game, d: number, pool: RivalPool | null): Game {
  const L = { ...x.league, division: d, best: Math.min(x.league.best, d) };
  const y = { ...x, league: L } as Game;
  const r = pool?.rng ?? mulberry(d * 977 + x.league.season);
  const field = baselineField(divisionStrength(y, d), clubStrength(y), r, y.config.opponentMatch).map((o, i) => ({ name: x.league.opponents[i]?.name ?? o.name, color: x.league.opponents[i]?.color ?? '#888888', strength: o.strength }));
  return { ...y, league: { ...L, opponents: field, table: [emptyRow(y.club.name, y.club.primary, true), ...field.map(o => emptyRow(o.name, o.color, false))] } } as Game;
}
export { MILESTONES };
