// Research R2 = R1 lib + L2 Academy choices (Promote/Sell/Release, no automatic outflow), Talent Network cap,
// coaching-attention lever, Sporting Giant redesign, development-cost and income decomposition tracking.
// For CLAUDE_REVIEW/league-system/research/R1b-academy-valg-og-identiteter.md. Derived from research-r1-lib.ts:
// Research R1 (talent attraction, strategy divergence, sell-vs-keep, reputation) for
// CLAUDE_REVIEW/league-system/research/R1-talent-strategi-dilemmaer-omdoemme.md.
// Analysis only. Nothing here edits game source or economy-league-lib.ts.
//
// What is REAL engine: senior league, matchday economy, fees/wages, offline settlement, act()/advance(),
//   cashShopReferenceRate, cash-pack reward formula (all unchanged, imported).
// What is MODEL: the youth-league layer + Club Reputation + strategy bots from economy-league-lib.ts (03), and the
//   NEW research mechanics below (department "Talent Magnet", scouting invitations, recruit quality, timed sale
//   offers with optional sell-on clause, homegrown legacy, youth cups, tournament access gates). All new
//   randomness uses its own RNG, so with every R1 switch off the run is identical to 03's runStrategy.
import {
  act, advance, createGame, economy, count, capacities, matchSeconds, cashShopReferenceRate, leagueEligibility,
  fanCeiling, recruitInterval, standLevels, type Game, type OfflineAccounting,
} from '../../../artifacts/club-empire/game/engine';
import { OFFICES, ownsOffice } from '../../../artifacts/club-empire/game/offices';
import { youthMatchdayB as youthMatchday, BONUS } from './research-r2-youth';
import {
  newLeague, strategyStep, seniorSeasonHook, computeReputation, repFactor, REP, YOUTH, YOUTH_MILESTONES,
  clubTeams, teamStrength, mulberry, applyVariant, calculateCashShopReward, CASH_SHOP_PACKS, RULES,
  type Strategy, type RewardRule, type LeagueState, type Variant, type Book,
} from './economy-league-lib';

// ---------------------------------------------------------------------------
// R1 switches and numbers (the recommendation = R1_PACKAGE)
// ---------------------------------------------------------------------------
export type R1 = {
  name: string;
  // 03's reputation effects, split so we can drop the income multipliers (Q4)
  repSponsor: boolean; repFans: boolean; repRecruitSpeed: boolean; repRecruitQuality: boolean;
  magnets: boolean;          // department Talent Magnet 0..100 (A-team only)
  magnetQuality: number;     // Children magnet: P(new Children recruit starts at level 2) at magnet 100
  invitations: boolean;      // 1 free entry-level player into Youth/Talent/Academy per season if magnet >= inviteAt
  inviteAt: number;
  sales: boolean;            // timed sale offers on Ready players (1 per department per season)
  saleMinutes: number[];     // value in minutes of the reference rate (passive net/min) per department
  sellOn: boolean;           // allow sell-on clause (bot policy decides)
  homegrownLegacy: number;   // legacy points per homegrown senior debut (max 3 debuts counted per season)
  cups: boolean;             // youth cups (3-round knockout) for departments with magnet >= cupAt
  cupAt: number;
  allTeamsCount: boolean;    // exploit variant: magnets count every team, not only A (uncapped)
  // Owner scope extension (A-D)
  teamW: 'a25' | 'geo' | 'sqrt' | 'all'; // weight per extra team (A,B,C..): 03 = A 1/B .25/C+ 0; geo = 0.5^i; sqrt = 1/sqrt(i+1); all = 1 (uncapped)
  deptCapMul: number;        // per-department cap on youth standing / magnet, as a multiple of one A-team's maximum
  outflow: boolean;          // Academy surplus graduates (beyond 22 Ready when Senior is full) leave for free at season end (E6)
  dims: boolean;             // multi-dimensional reputation drives effects (YD, SS, FA, FS, FE, CH)
  identity: boolean;         // emergent identity computed (hysteresis)
  perks: boolean;            // identity perks applied
  // R2 (L2 Academy round)
  acad: boolean;             // Academy offers scale with Youth Development; bots choose Release per policy (never automatic)
  saleCapMin: number;        // per-season cap on sale revenue in reference-rate minutes (0 = none): market saturates
  netCap: number;            // Talent Network cap: sum of the four department magnets is scaled down to this (0 = none)
  attention: boolean;        // coaching attention: +min(0.1, 0.2/n) team strength in the n departments the club focuses on
  sgV2: boolean;             // Sporting Giant redesign (recent senior title rate + first-team focus) as a regular specialisation
  goodwill: boolean;         // released players add community goodwill (Community Club score, max +10)
  idle: boolean;             // 'do nothing' player: declines every offer and never releases
  floorMul: number;
  allRelease: boolean;       // every strategy uses Release (bot-policy sensitivity)          // sale price floor = floorMul x cumulative training cost to Ready (fixed USD; 0 = off)
};
export const R1_OFF: R1 = {
  name: 'base', repSponsor: true, repFans: true, repRecruitSpeed: true, repRecruitQuality: true,
  magnets: false, magnetQuality: 0, invitations: false, inviteAt: 60, sales: false, saleMinutes: [2, 4, 6, 8], sellOn: false,
  homegrownLegacy: 0, cups: false, cupAt: 50, allTeamsCount: false,
  teamW: 'a25', deptCapMul: 1, outflow: false, dims: false, identity: false, perks: false,
  acad: false, saleCapMin: 0, netCap: 0, attention: false, sgV2: false, goodwill: false, idle: false, floorMul: 0, allRelease: false,
};
export const R1_PACKAGE: R1 = {
  ...R1_OFF, name: 'r1',
  repSponsor: false, repFans: false,        // reputation is NOT an income multiplier (Q4)
  repRecruitSpeed: true, repRecruitQuality: false, // quality moves to the Children magnet (Q1)
  magnets: true, magnetQuality: 0.3, invitations: true, inviteAt: 60,
  sales: true, saleMinutes: [2, 4, 6, 8], sellOn: true, homegrownLegacy: 2, cups: true, cupAt: 50,
};
// Exploit/sensitivity variants
export const R1_VARIANTS: Record<string, R1> = {
  base: R1_OFF,
  r1: R1_PACKAGE,
  r1x3: { ...R1_PACKAGE, name: 'r1x3', saleMinutes: [6, 12, 18, 24] },          // 3x sale values (sensitivity)
  r1all: { ...R1_PACKAGE, name: 'r1all', allTeamsCount: true },                 // magnets count B/C too (exploit)
  r1nosale: { ...R1_PACKAGE, name: 'r1nosale', sales: false },                  // isolates the sale mechanic
  // Owner extension: geometric team weights + department cap, Academy outflow, multi-dimensional reputation, identity
  r1b: { ...R1_PACKAGE, name: 'r1b', teamW: 'geo', deptCapMul: 1.5, outflow: true, dims: true, identity: true, perks: true },
  r1bnoperk: { ...R1_PACKAGE, name: 'r1bnoperk', teamW: 'geo', deptCapMul: 1.5, outflow: true, dims: true, identity: true, perks: false },
  r1bnoflow: { ...R1_PACKAGE, name: 'r1bnoflow', teamW: 'geo', deptCapMul: 1.5, outflow: false, dims: true, identity: true, perks: true },
  // Farm check for A: reputation/magnet weighting only (no other R1 change in the comparison except weights)
  wA25: { ...R1_PACKAGE, name: 'wA25', teamW: 'a25', deptCapMul: 1 },
  wGeo: { ...R1_PACKAGE, name: 'wGeo', teamW: 'geo', deptCapMul: 1.5 },
  wSqrt: { ...R1_PACKAGE, name: 'wSqrt', teamW: 'sqrt', deptCapMul: 1.5 },
  wSqrtNoCap: { ...R1_PACKAGE, name: 'wSqrtNoCap', teamW: 'sqrt', deptCapMul: 99 },
  wAll: { ...R1_PACKAGE, name: 'wAll', teamW: 'all', deptCapMul: 99 },
};
const R2_BASE: R1 = { ...R1_VARIANTS.r1b, name: 'r2', outflow: false, acad: true, saleCapMin: 40, netCap: 250, attention: true, sgV2: true, goodwill: true };
Object.assign(R1_VARIANTS, {
  r2: R2_BASE,                                                          // recommendation for L2
  r2nolever: { ...R2_BASE, name: 'r2nolever', netCap: 0, attention: false }, // isolates the two anti-dominance levers
  r2nocap: { ...R2_BASE, name: 'r2nocap', netCap: 0 },
  r2noatt: { ...R2_BASE, name: 'r2noatt', attention: false },
  r2nosale: { ...R2_BASE, name: 'r2nosale', sales: false },             // counterfactual: no sale offers at all
  r2idle: { ...R2_BASE, name: 'r2idle', idle: true },                   // player never sells or releases (fair default check)
  r2nocapsale: { ...R2_BASE, name: 'r2nocapsale', saleCapMin: 0 },
  r2floor: { ...R2_BASE, name: 'r2floor', floorMul: 1.5 },
  r2rel: { ...R2_BASE, name: 'r2rel', allRelease: true },               // senior/commercial bots also use Release               // early-game price floor: 1.5x training cost      // sale-cap sensitivity
});
export const teamWeight = (w: R1['teamW'], i: number) => w === 'a25' ? (i === 0 ? 1 : i === 1 ? 0.25 : 0) : w === 'geo' ? Math.pow(0.5, i) : w === 'sqrt' ? 1 / Math.sqrt(i + 1) : 1;
export const IDENTITIES = ['Emerging Club', 'Talent Factory', 'Academy Powerhouse', 'Community Club', 'Sporting Giant', 'Commercial Powerhouse'] as const;

// Bot policy for the new decisions (one per strategy; documented in the report)
export type Policy = { sell: boolean[]; clause: boolean; invites: boolean; showcase: boolean; release?: boolean; focus?: number[] };
export const POLICY: Record<string, Policy> = {
  youth: { sell: [false, false, true, true], clause: true, invites: false, showcase: false, release: true, focus: [0, 1] },   // keeps C/Y stars, purist homegrown
  talent: { sell: [true, true, true, true], clause: true, invites: false, showcase: true, release: true, focus: [3] },     // exporter: showcases + sell-on
  elite: { sell: [true, true, false, false], clause: false, invites: true, showcase: false, release: true, focus: [2, 3] },   // keeps T/A, buys speed with invites
  senior: { sell: [true, true, true, true], clause: false, invites: true, showcase: false, release: false, focus: [] },    // cash now, takes invitations
  commercial: { sell: [true, true, true, true], clause: false, invites: true, showcase: false, release: false, focus: [] },
  balanced: { sell: [true, true, true, true], clause: true, invites: true, showcase: false, release: true, focus: [0, 1, 2, 3] },   // sells only surplus (see surplusOnly)
  farm: { sell: [true, false, false, false], clause: true, invites: true, showcase: false, release: false, focus: [0] },     // exploit: sell every Children offer
};
const SURPLUS_ONLY = new Set(['balanced']);

export type Offer = { minute: number; dept: number; value: number; divFactor: number; sold: boolean; clause: boolean; level: number };
export type R1State = {
  rng: () => number;
  magnet: number[]; magnetPrev: number[]; titleLegacy: number[]; titleCount: Record<string, number>;
  quota: number[]; lastSeason: number; aTitlesSeen: number[]; teamTitlesSeen: Record<string, number>;
  scouted: Set<number>; seenSenior: Set<number>; debutsThisSeason: number;
  homegrownDebuts: number; scoutedDebuts: number; invitations: number[];
  offers: number; sold: number[]; saleCash: number; sellOnCash: number; sellOnPending: { season: number; p: number; value: number; ref: number }[];
  sellOnPaid: number; sellOnLapsed: number;
  cupsPlayed: number[]; cupsWon: number[]; cupEligibleSeasons: number[];
  nationalEligible: number; continentalEligible: number; seasons: number;
  offerLog: Offer[];
  // owner extension
  debutsBySeason: number[]; exportsBySeason: number[]; seasonDebuts: number; seasonExports: number;
  seniorTitleLegacy: number; seniorTitlesSeen: number; seniorTitleCount: Record<string, number>; debtFree: number; seasonMinCash: number;
  dims: Dims; scores: number[]; identity: number; idCand: number; idStreak: number; idSwitches: number; idSeasons: number[]; graduatesReleased: number;
  idLog: [number, number][];
  released: number; releasedBySeason: number[]; seasonReleased: number; seasonSaleCash: number; capHits: number; capBlocked: number;
  devCost: number; recruitCost: number;
  dec: { min: Record<number, number>; gross: Record<number, number>; matchday: number; prize: number; passive: number; sales: number; other: number; total: number };
};
export type Dims = { YD: number; SS: number; FA: number; FS: number; FE: number; CH: number };
function newR1State(seed: number): R1State {
  return {
    rng: mulberry(seed * 7919 + 101), magnet: [0, 0, 0, 0], magnetPrev: [0, 0, 0, 0], titleLegacy: [0, 0, 0, 0], titleCount: {},
    quota: [1, 1, 1, 1], lastSeason: 1, aTitlesSeen: [0, 0, 0, 0], teamTitlesSeen: {},
    scouted: new Set(), seenSenior: new Set(), debutsThisSeason: 0, homegrownDebuts: 0, scoutedDebuts: 0, invitations: [0, 0, 0, 0],
    offers: 0, sold: [0, 0, 0, 0], saleCash: 0, sellOnCash: 0, sellOnPending: [], sellOnPaid: 0, sellOnLapsed: 0,
    cupsPlayed: [0, 0, 0, 0], cupsWon: [0, 0, 0, 0], cupEligibleSeasons: [0, 0, 0, 0], nationalEligible: 0, continentalEligible: 0, seasons: 0,
    offerLog: [],
    debutsBySeason: [], exportsBySeason: [], seasonDebuts: 0, seasonExports: 0,
    seniorTitleLegacy: 0, seniorTitlesSeen: 0, seniorTitleCount: {}, debtFree: 0, seasonMinCash: 0,
    dims: { YD: 0, SS: 0, FA: 0, FS: 0, FE: 0, CH: 0 }, scores: [0, 0, 0, 0, 0, 0], identity: 0, idCand: 0, idStreak: 0, idSwitches: 0, idSeasons: [0, 0, 0, 0, 0, 0], graduatesReleased: 0,
    idLog: [],
    released: 0, releasedBySeason: [], seasonReleased: 0, seasonSaleCash: 0, capHits: 0, capBlocked: 0, devCost: 0, recruitCost: 0,
    dec: { min: {}, gross: {}, matchday: 0, prize: 0, passive: 0, sales: 0, other: 0, total: 0 },
  };
}
const sum5 = (a: number[]) => a.slice(-5).reduce((n, x) => n + x, 0);
const mean = (a: number[]) => a.reduce((n, x) => n + x, 0) / Math.max(1, a.length);
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** Six reputation dimensions, each 0..100, from existing game state + league layer (see report §B). */
export function computeDims(g: Game, L: LeagueState, S: R1State, r1?: R1): Dims {
  const e = economy(g);
  const YD = 0.5 * mean(S.magnet.map(m => Math.min(100, m))) + 25 * c01(sum5(S.debutsBySeason) / 8) + 25 * c01(sum5(S.exportsBySeason) / 8);
  const inSenior = g.league.history.length > 0 || g.league.reports.length > 0;
  const recentTitles = g.league.history.slice(-10).filter(h => h.position === 1).length;
  const SS = (inSenior ? 60 * (g.config.divisions - g.league.division) / (g.config.divisions - 1) : 0)
    + (r1?.sgV2 ? 40 * c01(recentTitles / 3) : Math.min(40, S.seniorTitleLegacy));
  const offices = OFFICES.filter(o => ownsOffice(g, o.key)).length;
  const FA = 40 * c01(standLevels(g) / 40) + 30 * c01((g.facilities.pitch + g.facilities.clubhouse + g.facilities.lockers) / 45) + 30 * c01(offices / OFFICES.length);
  const FS = 40 * (e.net > 0 ? 1 : 0) + 30 * c01(g.cash / (60 * Math.max(1, e.expenses))) + 30 * c01(S.debtFree / 10);
  const FE = 70 * c01(g.fans / Math.max(1, fanCeiling(g))) + 30 * c01(g.stadium.vip / 10);
  const CH = Math.min(100, L.legacy / 3);
  return { YD, SS, FA, FS, FE, CH };
}
/** Identity scores 0..100: [Emerging, Talent Factory, Academy Powerhouse, Community Club, Sporting Giant, Commercial Powerhouse].
 *  Specialisations (TF, AP, CC, CP) are what the club does differently; Sporting Giant is the fallback for a club whose
 *  standing comes from the first team (late-game Senior success saturates for every strategy, so it cannot be a specialisation). */
export function identityScores(D: Dims, S: R1State, r1?: R1): number[] {
  const M = S.magnet.map(m => Math.min(100, m));
  return [
    0,
    100 * c01((sum5(S.exportsBySeason) - 4) / 12),
    0.6 * M[2] + 0.4 * M[3],
    0.8 * mean([M[0], M[1]]) + 0.2 * D.FE + (r1?.goodwill ? Math.min(10, sum5(S.releasedBySeason) / 10) : 0),
    r1?.sgV2 ? 0.5 * D.SS + 0.5 * (100 - mean([M[0], M[1], M[2]])) : 0.6 * D.SS + 0.4 * D.CH,
    0.5 * D.FE + 0.5 * D.FA,
  ];
}
export const ID_RULE = { enter: 65, leave: 55, giant: 55, adoptSeasons: 2, margin: 10, switchSeasons: 3 };
/** Hysteresis band (v3; v1 used a single 70 threshold, v2 a 10-point margin against any candidate incl. the fallback):
 *  - a specialisation (TF/AP/CC/CP) is entered at score >= 65 and only left when it drops below 55;
 *  - another specialisation takes over only if it is >= 65 AND leads the current one by >= 10;
 *  - Sporting Giant (fallback) is used only while no specialisation qualifies; it never "out-scores" a specialisation;
 *  - every change needs the same verdict 3 seasons in a row (2 for the first adoption). */
function updateIdentity(S: R1State, r1?: R1) {
  const sc = S.scores; let spec = 1;
  for (const k of (r1?.sgV2 ? [2, 3, 4, 5] : [2, 3, 5])) if (sc[k] > sc[spec]) spec = k;
  const giantAt = r1?.sgV2 ? 999 : ID_RULE.giant; // v2: Sporting Giant is a regular specialisation, no fallback
  const cur = S.identity;
  let cand = cur;
  if (cur === 0) cand = sc[spec] >= ID_RULE.enter ? spec : sc[4] >= giantAt ? 4 : 0;
  else if (cur === 4 && !r1?.sgV2) cand = sc[spec] >= ID_RULE.enter ? spec : 4;
  else if (sc[cur] < ID_RULE.leave) cand = sc[spec] >= ID_RULE.enter ? spec : sc[4] >= giantAt ? 4 : 0;
  else if (spec !== cur && sc[spec] >= ID_RULE.enter && sc[spec] >= sc[cur] + ID_RULE.margin) cand = spec;
  if (cand === cur) { S.idCand = cur; S.idStreak = 0; }
  else {
    if (S.idCand === cand) S.idStreak++; else { S.idCand = cand; S.idStreak = 1; }
    if (S.idStreak >= (cur === 0 ? ID_RULE.adoptSeasons : ID_RULE.switchSeasons)) { if (cur !== 0) S.idSwitches++; S.identity = cand; S.idStreak = 0; }
  }
  S.idSeasons[S.identity]++;
}
function poisson(r: () => number, lambda: number) {
  const limit = Math.exp(-lambda); let k = 0, p = 1;
  do { k++; p *= r(); } while (p > limit && k < 12);
  return k - 1;
}
const xg = (a: number, b: number) => Math.max(0.08, Math.min(6, 1.35 * Math.pow(a / Math.max(0.05, b), 0.9)));
const cap = (g: Game, d: number) => g.config.promotion[d];
const aTeam = (L: LeagueState, d: number) => L.teams.find(t => t.dept === d && t.idx === 0 && t.active);

/** Department Talent Magnet 0..100: 70 x A-team standing + up to 30 title legacy.
 *  teamW 'a25' = A-team only (as first R1 pass); geo/sqrt/all = every team weighted by teamWeight, standing capped at 70 x deptCapMul. */
function updateMagnets(L: LeagueState, S: R1State, r1: R1) {
  const weighted = r1.allTeamsCount || r1.teamW !== 'a25';
  const wOf = (i: number) => r1.allTeamsCount ? 1 : r1.teamW === 'a25' ? (i === 0 ? 1 : 0) : teamWeight(r1.teamW, i);
  for (let d = 0; d < 4; d++) {
    const D = YOUTH.divisions[d];
    const teams = L.teams.filter(t => t.dept === d && t.active);
    let standing = 0;
    for (const t of teams) standing += wOf(t.idx) * 70 * (D - t.division) / (D - 1);
    if (weighted && !r1.allTeamsCount) standing = Math.min(70 * r1.deptCapMul, standing);
    S.titleLegacy[d] *= 0.85;
    for (const t of L.teams.filter(x => x.dept === d)) {
      const k = `${d}:${t.idx}`; const seen = S.teamTitlesSeen[k] ?? 0;
      const nt = Math.max(0, t.titles - seen); S.teamTitlesSeen[k] = t.titles;
      const w = wOf(t.idx); if (!w) continue;
      for (let i = 0; i < nt; i++) {
        const key = `${d}-${t.division}`; const n = S.titleCount[key] ?? 0; S.titleCount[key] = n + 1;
        S.titleLegacy[d] += 10 * w * (r1.allTeamsCount ? 1 : Math.max(0.1, Math.pow(0.5, n)));
      }
    }
    if (!r1.allTeamsCount) S.titleLegacy[d] = Math.min(30, S.titleLegacy[d]);
    const m = standing + S.titleLegacy[d];
    S.magnet[d] = r1.allTeamsCount ? m : Math.min(100, m);
  }
  // Talent Network cap: the club's scouting network is shared; the four magnets together cannot exceed netCap
  const tot = S.magnet.reduce((n, x) => n + x, 0);
  if (r1.netCap > 0 && tot > r1.netCap) for (let d = 0; d < 4; d++) S.magnet[d] *= r1.netCap / tot;
}

function playCup(g: Game, S: R1State, d: number, oppMul = 1) {
  const levels = clubTeams(g, d)[0] ?? [];
  const st0 = teamStrength(g, d, levels);
  const st = st0 === null ? null : st0 + BONUS[d];
  S.cupsPlayed[d]++;
  if (st === null) return; // cannot field: out in round 1
  const top = 0.5 + YOUTH.ladderHigh; // Division 1 median in the model
  for (const k of [0.92, 1.0, 1.08]) {
    const o = top * k * oppMul * (0.95 + 0.1 * S.rng());
    const a = poisson(S.rng, xg(st, o)), b = poisson(S.rng, xg(o, st));
    if (a < b || (a === b && S.rng() < 0.5)) return;
  }
  S.cupsWon[d]++;
}

export type RunR1Opts = {
  strategy: Strategy; rule: RewardRule; r1: R1; variant: Variant; seed: number; minutes: number; checkpoints: number[];
  packs?: 'none' | 'start' | 'hourly';
};
export type R1Check = {
  minute: number; hours: number; cash: number; grossTotal: number; incomePerHour: number; seniorDivision: number | null;
  reputation: number; magnet: number[]; seniorTitles: number; aTitles: number[]; youthTitlesA: number; aDivisions: (number | null)[];
  dept: number[]; players: number; capacity: number; forfeits: number; refRate: number; passiveNet: number;
  offers: number; sold: number[]; saleCash: number; sellOnCash: number; sellOnPaid: number; sellOnLapsed: number;
  invitations: number[]; homegrownDebuts: number; scoutedDebuts: number; homegrownXI: number;
  cupsWon: number[]; cupsPlayed: number[]; cupEligibleSeasons: number[]; nationalEligible: number; continentalEligible: number; seasons: number;
  repSponsorCash: number; packCash: number; minCash: number;
  dims: Dims; scores: number[]; identity: string; idSwitches: number; idSeasons: number[]; graduatesReleased: number; teams: number[];
  released: number; devCost: number; recruitCost: number; capHits: number; capBlocked: number; seasonSaleCap: number;
};

export function runR2(o: RunR1Opts) {
  let g = createGame(o.seed * 1_000_003 + 17);
  const c = JSON.parse(JSON.stringify(g.config)); applyVariant(c, o.variant); g.config = c;
  const r1 = o.r1;
  const pol0 = POLICY[o.strategy.name] ?? POLICY.senior;
  const pol: Policy = r1.idle ? { ...pol0, sell: [false, false, false, false], showcase: false, release: false } : r1.allRelease ? { ...pol0, release: true } : pol0;
  const focus = pol0.focus ?? [];
  for (let d = 0; d < 4; d++) BONUS[d] = r1.attention && focus.includes(d) ? Math.min(0.1, 0.2 / focus.length) : 0;
  const upCost = (g0: Game, d: number, level: number) => { const entry = d === 0 ? 1 : g0.config.promotion[d - 1]; return Math.ceil(g0.config.upgradeBase[d] * Math.pow(g0.config.upgradeGrowth, Math.max(0, level - entry))); };
  const rule: RewardRule = r1.teamW === 'a25' ? o.rule
    : { ...o.rule, name: o.rule.name + '-' + r1.teamW, repTeamWeight: Array.from({ length: 40 }, (_, i) => teamWeight(r1.teamW, i)), repCap: r1.teamW !== 'all', diminishing: r1.teamW !== 'all' };
  const L = newLeague(rule, o.seed);
  const S = newR1State(o.seed);
  const perk = (k: number) => r1.perks && S.identity === k;
  /** Reputation youth standing with a per-department cap (deptCapMul x 75) for weighted variants. */
  const reputation = () => {
    const parts = computeReputation(g, L);
    if (r1.teamW === 'a25' || r1.teamW === 'all') return;
    let youth = 0;
    for (let d = 0; d < 4; d++) {
      const D = YOUTH.divisions[d]; let y = 0;
      for (const t of L.teams.filter(x => x.dept === d && x.active)) y += teamWeight(r1.teamW, t.idx) * REP.youthStandingMaxPerDept * (D - t.division) / (D - 1);
      youth += Math.min(REP.youthStandingMaxPerDept * r1.deptCapMul, y);
    }
    youth = Math.min(4 * REP.youthStandingMaxPerDept, youth);
    L.reputation = Math.min(REP.total, parts.senior + youth + L.legacy);
  };
  const step = matchSeconds(g);
  const book: Book = { spent: 0, gained: 0 };
  const rr = mulberry(o.seed * 31 + 5);
  const checks: R1Check[] = [];
  const grossAt: number[] = [];
  let minCash = g.cash, packCash = 0;
  const total = Math.round(o.minutes * 60 / step);
  for (let s = 1; s <= total; s++) {
    const minute = s * step / 60;
    if ((o.packs === 'start' && s === 1) || (o.packs === 'hourly' && (s - 1) % 12 === 0)) {
      const rw = calculateCashShopReward(CASH_SHOP_PACKS[4].identifier, cashShopReferenceRate(g))!;
      g = { ...g, cash: g.cash + rw.cashAmount }; packCash += rw.cashAmount;
    }
    // ---- R1: showcase (exporter keeps the best near-Ready player per department until this season's offer)
    if (r1.sales && pol.showcase) for (let d = 0; d < 4; d++) {
      if (!pol.sell[d] || S.quota[d] <= 0) continue;
      const best = g.players.filter(p => p.department === d && p.level >= cap(g, d) - 1).sort((a, b) => b.level - a.level)[0];
      if (best) L.held.add(best.id);
    }
    const lvBefore = new Map(g.players.filter(p => p.department < 4).map(p => [p.id, p.level]));
    const idBefore = g.nextId;
    g = strategyStep(g, o.strategy, L, book);
    for (const p of g.players) {
      if (p.department < 4 && lvBefore.has(p.id)) for (let l = lvBefore.get(p.id)!; l < p.level; l++) S.devCost += upCost(g, p.department, l);
      if (p.id >= idBefore) S.recruitCost += g.config.recruitCost;
    }
    // ---- R1: timed sale offer (1 per department per youth season, on the best Ready player)
    if (r1.sales) for (let d = 0; d < 4; d++) {
      if (S.quota[d] <= 0) continue;
      const ready = g.players.filter(p => p.department === d && p.level >= cap(g, d));
      if (!ready.length) continue;
      if (r1.saleCapMin > 0 && S.seasonSaleCash >= r1.saleCapMin * cashShopReferenceRate(g)) { S.capBlocked++; continue; }
      S.quota[d]--; S.offers++;
      const a = aTeam(L, d); const D = YOUTH.divisions[d];
      const divFactor = 0.25 + 0.75 * (a ? (D - a.division) / (D - 1) : 0);
      const ref = cashShopReferenceRate(g);
      const noise = 0.85 + 0.3 * S.rng();
      const value = Math.round(Math.max(ref * r1.saleMinutes[d] * divFactor, r1.floorMul * [7, 21, 54, 114][d]) * noise);
      const surplusOk = !SURPLUS_ONLY.has(o.strategy.name) || ready.length > YOUTH.format[d];
      const sell = pol.sell[d] && surplusOk;
      const p = ready[0];
      S.offerLog.length < 400 && S.offerLog.push({ minute, dept: d, value, divFactor, sold: sell, clause: sell && r1.sellOn && pol.clause, level: p.level });
      if (sell) {
        const rs = act(g, { type: 'sell', id: p.id });
        if (rs.game !== g) {
          g = rs.game; L.held.delete(p.id); S.sold[d]++; S.seasonExports++;
          if (r1.sellOn && pol.clause) {
            const now = Math.round(value * 0.65);
            const pSucc = 0.35 + 0.3 * (r1.dims ? S.dims.YD : Math.min(100, S.magnet[d])) / 100 + (perk(1) ? 0.1 : 0);
            S.sellOnPending.push({ season: L.youthSeason + 2, p: pSucc, value: Math.round(value * 0.8), ref });
            g.cash += now; book.gained += now; S.saleCash += now; S.seasonSaleCash += now; if (r1.saleCapMin > 0 && S.seasonSaleCash >= r1.saleCapMin * ref) S.capHits++;
          } else { g.cash += value; book.gained += value; S.saleCash += value; S.seasonSaleCash += value; if (r1.saleCapMin > 0 && S.seasonSaleCash >= r1.saleCapMin * ref) S.capHits++; }
        }
      } else if (pol.showcase) L.held.delete(p.id);
    }
    // ---- advance one matchday window (senior engine unchanged)
    const repF = repFactor(L);
    const reportsBefore = g.league.reports.at(-1)?.id ?? -1;
    const nextBefore = g.nextId;
    const acc: OfflineAccounting = { income: 0, expenses: 0, recruitmentCost: 0, recruited: 0 };
    const eBefore = economy(g);
    const divBefore = g.league.division, histBefore = g.league.history.length ? g.league.history[g.league.history.length - 1].season : 0;
    const grossBefore = g.cash + book.spent, salesBefore = S.saleCash + S.sellOnCash;
    g = advance(g, step, false, acc);
    if (repF > 0) {
      if (r1.repSponsor) { const sp = eBefore.sponsors * REP.effects.sponsors * repF * step / 60; g.cash += sp; book.gained += sp; L.repSponsorCash += sp; }
      if (r1.repRecruitSpeed && !r1.dims && g.facilities.recruitment > 0 && !g.recruitmentPaused) g.recruitProgress = Math.min(recruitInterval(g), g.recruitProgress + step * REP.effects.recruitSpeed * repF);
      if (r1.repRecruitQuality) for (const p of g.players) if (p.id >= nextBefore && p.department === 0 && p.level === 1 && rr() < REP.effects.recruitQuality * repF) p.level = 2;
    }
    if (r1.dims && g.facilities.recruitment > 0 && !g.recruitmentPaused) {
      const sp = REP.effects.recruitSpeed * S.dims.FE / 100 + (perk(3) ? 0.15 : 0);
      g.recruitProgress = Math.min(recruitInterval(g), g.recruitProgress + step * sp);
    }
    if (r1.magnets && r1.magnetQuality > 0) {
      const q = (r1.magnetQuality + (perk(3) ? 0.15 : 0)) * Math.min(1, S.magnet[0] / 100);
      for (const p of g.players) if (p.id >= nextBefore && p.department === 0 && p.level === 1 && S.rng() < q) p.level = 2;
    }
    for (const r of g.league.reports) if (r.id > reportsBefore) {
      if (repF > 0 && r1.repFans && r.fansDelta > 0) { const f0 = g.fans; g.fans = Math.max(g.fans, Math.min(Math.floor(fanCeiling(g)), Math.floor(g.fans + r.fansDelta * REP.effects.fans * repF))); L.repFans += g.fans - f0; }
    }
    // ---- youth matchday
    const seasonBefore = L.youthSeason;
    const md = youthMatchday(g, L, minute);
    if (md.cash) { g.cash += md.cash; L.cashFromLeague += md.cash; book.gained += md.cash; }
    if (o.rule.milestones) for (const m of YOUTH_MILESTONES) if (!L.milestones.includes(m.id) && m.test(L)) { L.milestones.push(m.id); g.cash += m.cash; L.milestoneCash += m.cash; book.gained += m.cash; }
    // ---- R1: homegrown debuts (senior entries); scouted = arrived by invitation
    for (const p of g.players) if (p.department === 4 && !S.seenSenior.has(p.id)) {
      S.seenSenior.add(p.id);
      if (S.scouted.has(p.id)) S.scoutedDebuts++;
      else {
        S.homegrownDebuts++; S.seasonDebuts++;
        if (r1.homegrownLegacy > 0 && S.debutsThisSeason < 3 && s > 1) { L.legacy = Math.min(REP.legacyMax, L.legacy + r1.homegrownLegacy); S.debutsThisSeason++; }
      }
    }
    // ---- R1: youth-season end hooks
    if (L.youthSeason !== seasonBefore) {
      S.seasons++;
      S.quota = [1, 1, 1, r1.acad ? 1 + Math.floor(S.dims.YD / 40) + (perk(1) ? 2 : 0) : perk(1) ? 2 : 1]; S.debutsThisSeason = 0;
      S.seasonSaleCash = 0;
      // Release (player's choice, never automatic): bots with release=true let Ready Academy players beyond 22 go when Senior is full
      if (r1.acad && pol.release && count(g, 4) >= 25) {
        const ready = g.players.filter(p => p.department === 3 && p.level >= cap(g, 3)).sort((a, b) => b.level - a.level || a.id - b.id);
        const leave = new Set(ready.slice(22).map(p => p.id));
        if (leave.size) { g = { ...g, players: g.players.filter(p => !leave.has(p.id)) }; S.released += leave.size; S.seasonReleased += leave.size; for (const id of leave) L.held.delete(id); }
      }
      S.releasedBySeason.push(S.seasonReleased); S.seasonReleased = 0; if (S.releasedBySeason.length > 10) S.releasedBySeason.shift();
      S.debutsBySeason.push(S.seasonDebuts); S.exportsBySeason.push(S.seasonExports); S.seasonDebuts = 0; S.seasonExports = 0;
      if (S.debutsBySeason.length > 10) { S.debutsBySeason.shift(); S.exportsBySeason.shift(); }
      // senior title legacy for Sporting Success (10 per title, 0.5^n for repeats in the same division, -10 %/season)
      S.seniorTitleLegacy *= 0.9;
      for (const h of g.league.history) if (h.season > S.seniorTitlesSeen) {
        if (h.position === 1) { const k = String(h.division); const n = S.seniorTitleCount[k] ?? 0; S.seniorTitleCount[k] = n + 1; S.seniorTitleLegacy += 10 * Math.max(0.1, Math.pow(0.5, n)); }
      }
      if (g.league.history.length) S.seniorTitlesSeen = g.league.history[g.league.history.length - 1].season;
      S.debtFree = S.seasonMinCash >= 0 ? S.debtFree + 1 : 0; S.seasonMinCash = g.cash;
      const rep = L.reputation;
      if (r1.dims) {
        const nat = perk(4) ? 30 : 40, cont = perk(4) ? 60 : 70;
        if (S.dims.SS >= nat) S.nationalEligible++;
        if (S.dims.SS >= cont && g.league.division === 1) S.continentalEligible++;
      } else {
        if (rep >= 400) S.nationalEligible++;
        if (rep >= 700 && g.league.division === 1 && (g.league.history.length > 0)) S.continentalEligible++;
      }
      // Academy outflow (E6): surplus Ready graduates leave for free when Senior is full
      if (r1.outflow && count(g, 4) >= 25) {
        const ready = g.players.filter(p => p.department === 3 && p.level >= cap(g, 3)).sort((a, b) => b.level - a.level || a.id - b.id);
        const leave = new Set(ready.slice(22).map(p => p.id));
        if (leave.size) { g = { ...g, players: g.players.filter(p => !leave.has(p.id)) }; S.graduatesReleased += leave.size; for (const id of leave) L.held.delete(id); }
      }
      if (r1.magnets) {
        S.magnetPrev = [...S.magnet];
        for (let d = 0; d < 4; d++) if (S.magnetPrev[d] >= r1.cupAt) { S.cupEligibleSeasons[d]++; if (r1.cups) playCup(g, S, d, perk(2) ? 0.95 : 1); }
        updateMagnets(L, S, r1);
        if (r1.invitations && pol.invites) for (let d = 1; d < 4; d++) {
          const extra = perk(5) && d === 3; // Commercial Powerhouse: one brand-scouted Academy invitation per season
          if ((S.magnet[d] < (perk(2) ? 45 : r1.inviteAt) && !extra) || !g.unlocked[d] || count(g) >= capacities(g).total) continue;
          const rr2 = act({ ...g, cash: g.cash + g.config.recruitCost }, { type: 'recruit' });
          if (rr2.game.players.length > g.players.length) {
            const ng = rr2.game; const np = ng.players[ng.players.length - 1];
            np.department = d; np.level = g.config.promotion[d - 1]; np.team = 0;
            S.scouted.add(np.id); S.invitations[d]++;
            g = { ...ng, cash: g.cash };
          }
        }
      }
      // sell-on payouts due this season (indexed to today's reference rate, index capped at x2)
      const due = S.sellOnPending.filter(x => x.season <= L.youthSeason);
      S.sellOnPending = S.sellOnPending.filter(x => x.season > L.youthSeason);
      for (const x of due) {
        if (S.rng() < x.p) { const v = Math.round(x.value * Math.min(2, cashShopReferenceRate(g) / Math.max(1, x.ref))); g.cash += v; book.gained += v; S.sellOnCash += v; S.sellOnPaid++; }
        else S.sellOnLapsed++;
      }
    }
    seniorSeasonHook(g, L);
    reputation();
    // income decomposition over 500-1000 h (by senior division at the start of the window step, and by component)
    if (minute > 30000 && minute <= 60000) {
      const dg = g.cash + book.spent - grossBefore;
      S.dec.min[divBefore] = (S.dec.min[divBefore] ?? 0) + step / 60; S.dec.gross[divBefore] = (S.dec.gross[divBefore] ?? 0) + dg;
      let md = 0; for (const r of g.league.reports) if (r.id > reportsBefore) md += r.net;
      let pr = 0; for (const h of g.league.history) if (h.season > histBefore) pr += h.prize;
      const pas = acc.income - acc.expenses, sal = S.saleCash + S.sellOnCash - salesBefore;
      S.dec.matchday += md; S.dec.prize += pr; S.dec.passive += pas; S.dec.sales += sal; S.dec.total += dg; S.dec.other += dg - md - pr - pas - sal;
    }
    if (L.youthSeason !== seasonBefore && (r1.dims || r1.identity)) {
      S.dims = computeDims(g, L, S, r1);
      if (r1.identity) { S.scores = identityScores(S.dims, S, r1); updateIdentity(S, r1); if (S.idLog.length < 2000) S.idLog.push([Math.round(minute / 60 * 10) / 10, S.identity]); }
    }
    S.seasonMinCash = Math.min(S.seasonMinCash, g.cash);
    minCash = Math.min(minCash, g.cash);
    const gross = g.cash + book.spent;
    grossAt[s] = gross;
    if (o.checkpoints.includes(minute)) {
      const windowSteps = Math.min(s, Math.round(3600 / step));
      const prev = s - windowSteps === 0 ? 25 : grossAt[s - windowSteps];
      const eligible = leagueEligibility(g).eligible || g.league.history.length > 0 || g.league.reports.length > 0;
      const xi = g.players.filter(p => p.department === 4).sort((a, b) => b.level - a.level).slice(0, 11);
      checks.push({
        minute, hours: minute / 60, cash: g.cash, grossTotal: gross, incomePerHour: (gross - prev) / (windowSteps * step / 3600),
        seniorDivision: eligible ? g.league.division : null, reputation: L.reputation, magnet: S.magnet.map(x => Math.round(x)),
        seniorTitles: L.seniorTitles, aTitles: [0, 1, 2, 3].map(d => L.teams.filter(t => t.dept === d && t.idx === 0).reduce((n, t) => n + t.titles, 0)),
        youthTitlesA: L.youthTitlesA, aDivisions: [0, 1, 2, 3].map(d => aTeam(L, d)?.division ?? null),
        dept: [0, 1, 2, 3, 4].map(d => count(g, d)), players: count(g), capacity: capacities(g).total, forfeits: L.forfeits,
        refRate: cashShopReferenceRate(g), passiveNet: economy(g).net,
        offers: S.offers, sold: [...S.sold], saleCash: S.saleCash, sellOnCash: S.sellOnCash, sellOnPaid: S.sellOnPaid, sellOnLapsed: S.sellOnLapsed,
        invitations: [...S.invitations], homegrownDebuts: S.homegrownDebuts, scoutedDebuts: S.scoutedDebuts,
        homegrownXI: xi.length ? xi.filter(p => !S.scouted.has(p.id)).length / xi.length : 1,
        cupsWon: [...S.cupsWon], cupsPlayed: [...S.cupsPlayed], cupEligibleSeasons: [...S.cupEligibleSeasons],
        nationalEligible: S.nationalEligible, continentalEligible: S.continentalEligible, seasons: S.seasons,
        repSponsorCash: L.repSponsorCash, packCash, minCash,
        dims: Object.fromEntries(Object.entries(computeDims(g, L, S, r1)).map(([k, v]) => [k, Math.round(v)])) as Dims,
        scores: S.scores.map(x => Math.round(x)), identity: IDENTITIES[S.identity], idSwitches: S.idSwitches, idSeasons: [...S.idSeasons],
        released: S.released, devCost: S.devCost, recruitCost: S.recruitCost, capHits: S.capHits, capBlocked: S.capBlocked, seasonSaleCap: r1.saleCapMin * cashShopReferenceRate(g),
        graduatesReleased: S.graduatesReleased, teams: [0, 1, 2, 3].map(d => L.teams.filter(t => t.dept === d && t.active).length),
      });
    }
  }
  return { game: g, league: L, r1: S, checks };
}

export const R2_CHECKPOINTS = [60, 300, 600, 1500, 3000, 6000, 30000, 60000];
