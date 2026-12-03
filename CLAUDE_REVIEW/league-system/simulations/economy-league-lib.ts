// League-system economy layer for CLAUDE_REVIEW/league-system/03-economy-monetization.md.
// Analysis only. Reuses the real, unchanged engine (senior league, matchday economy, offline
// settlement, shop reference rate) and adds a SIMULATED youth-league layer on top of it:
//  - Children/Youth/Talent/Academy leagues (5/10/10/10 divisions, 7 teams, 12 rounds = 60 active min),
//    played on the shared 5-minute matchday from the first 5 active minutes (also before Senior exists).
//  - Formats (owner decision): Children 5v5, Youth 8v8, Talent/Academy 11v11. A team that cannot
//    field its format loses 0-3 by forfeit.
//  - A documented probability model for youth results (the Match Engine prototype was not present).
//  - Club Reputation, trophies, milestones and optional reward rules (proposal vs naive variants).
// Youth matches never run offline (same as today's senior league). Nothing here edits game source.
import {
  act, advance, reconcile, createGame, economy, count, capacities, matchdayForecast, fanCeiling, cashShopReferenceRate,
  matchSeconds, leagueEligibility, moneyMult, stadiumPrice, facilityPrice, sponsorReady, expectedDemand, GOODS, STANDS,
  MILESTONES, recruitInterval, type Game, type Action, type StadiumKey, type OfflineAccounting,
} from '../../../artifacts/club-empire/game/engine';
import { OFFICES, officeReason, officePrice, ownsOffice } from '../../../artifacts/club-empire/game/offices';
import { calculateCashShopReward, CASH_SHOP_PACKS } from '../../../lib/api-zod/src/shop';
import type { Config } from '../../../artifacts/club-empire/game/config';

export { createGame, economy, count, moneyMult, cashShopReferenceRate, calculateCashShopReward, CASH_SHOP_PACKS };
export type { Game, Config };

// ---------------------------------------------------------------------------
// Fixed assumptions (see report §2)
// ---------------------------------------------------------------------------
export const YOUTH = {
  divisions: [5, 10, 10, 10],
  format: [5, 8, 11, 11],             // owner input: 5v5, 8v8, 11v11, 11v11
  entry: [1, 3, 6, 10],               // level a player arrives with in the department
  cap: [3, 6, 10, 15],                // = config.promotion (promotion level)
  teamsPerDivision: 7, rounds: 12,
  ladderLow: 0.05, ladderHigh: 0.95,  // opponent quality at bottom / top division (0..1 scale)
};

export function mulberry(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function poisson(r: () => number, lambda: number) {
  const limit = Math.exp(-lambda); let k = 0, p = 1;
  do { k++; p *= r(); } while (p > limit && k < 12);
  return k - 1;
}
// Same goal model as engine.ts expectedGoals.
const xg = (a: number, b: number) => Math.max(0.08, Math.min(6, 1.35 * Math.pow(a / Math.max(0.05, b), 0.9)));

// ---------------------------------------------------------------------------
// Reward rules
// ---------------------------------------------------------------------------
export type RewardRule = {
  name: string;
  /** Share of reputation a team earns by index: A, B, C... (missing = 0). */
  repTeamWeight: number[];
  repCap: boolean;              // apply component caps (standing 400/300, legacy 300, total 1000)
  diminishing: boolean;         // repeated title in the same league+division gives 0.5^n (floor 0.1)
  effects: boolean;             // reputation effects applied (recruit speed/quality, sponsors, fans)
  /** Cash per youth title: 'none' | {minutes: x refRate, aOnly} | {seniorPrizeShare: share of senior prize formula, all teams} | {perWin: $} */
  cash: { kind: 'none' } | { kind: 'refMinutes'; minutes: number; aOnly: boolean } | { kind: 'seniorPrize'; share: number } | { kind: 'perWin'; amount: number } | { kind: 'gate'; perFan: number };
  milestones: boolean;          // proposed early youth milestones (small fixed cash)
  blockBelowA: boolean;         // B can never be promoted into the A-team's division (or above)
};
export const RULES: Record<string, RewardRule> = {
  // The recommendation.
  proposal: { name: 'proposal', repTeamWeight: [1, 0.25], repCap: true, diminishing: true, effects: true, cash: { kind: 'none' }, milestones: true, blockBelowA: true },
  // Recommendation + small development grant for A-team titles (10 min of reference rate).
  proposalGrant: { name: 'proposalGrant', repTeamWeight: [1, 0.25], repCap: true, diminishing: true, effects: true, cash: { kind: 'refMinutes', minutes: 10, aOnly: true }, milestones: true, blockBelowA: true },
  // No league layer rewards at all (pure sport; baseline for "league changes nothing economically").
  none: { name: 'none', repTeamWeight: [], repCap: true, diminishing: true, effects: false, cash: { kind: 'none' }, milestones: false, blockBelowA: true },
  // Naive variants for the exploit analysis.
  naivePrize: { name: 'naivePrize', repTeamWeight: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], repCap: false, diminishing: false, effects: true, cash: { kind: 'seniorPrize', share: 0.25 }, milestones: true, blockBelowA: false },
  naiveWin: { name: 'naiveWin', repTeamWeight: Array(30).fill(1), repCap: false, diminishing: false, effects: true, cash: { kind: 'perWin', amount: 2 }, milestones: true, blockBelowA: false },
  naiveGate: { name: 'naiveGate', repTeamWeight: Array(30).fill(1), repCap: false, diminishing: false, effects: true, cash: { kind: 'gate', perFan: 0.3 }, milestones: true, blockBelowA: false },
  // Proposal reputation without the team weighting / caps (isolates what the caps do).
  repUncapped: { name: 'repUncapped', repTeamWeight: Array(30).fill(1), repCap: false, diminishing: false, effects: true, cash: { kind: 'none' }, milestones: true, blockBelowA: false },
};

// ---------------------------------------------------------------------------
// Club Reputation (0..1000) and its effects
// ---------------------------------------------------------------------------
export const REP = {
  seniorStandingMax: 400, youthStandingMaxPerDept: 75, legacyMax: 300, total: 1000,
  legacyDecayPerSeason: 0.02,
  title: { senior: (div: number) => 20 + 2 * (20 - div), youth: [6, 8, 10, 12] },
  promotion: 5,
  effects: { recruitSpeed: 0.25, recruitQuality: 0.2, sponsors: 0.10, fans: 0.10 }, // at 1000 reputation
};

type Row = { pts: number; gd: number; gf: number; club: boolean };
export type YTeam = {
  dept: number; idx: number; division: number; active: boolean;
  opp: number[]; table: Row[];
  seasons: number; titles: number; promotions: number; relegations: number; forfeits: number; played: number; w: number; d: number; l: number;
  bestDivision: number;
};
export type LeagueState = {
  rule: RewardRule; rng: () => number;
  teams: YTeam[]; round: number; youthSeason: number;
  legacy: number; reputation: number; repTrophyCount: Record<string, number>;
  seniorSeasonsSeen: number; seniorTitles: number; youthTitles: number; youthTitlesA: number; bTitles: number;
  youthMatchdays: number; youthResults: number; cashFromLeague: number; milestoneCash: number; repSponsorCash: number; repFans: number; milestones: string[];
  firstYouthMatchAt?: number; firstYouthWinAt?: number; firstTrophyAt?: number; forfeits: number;
  held: Set<number>;
};
export function newLeague(rule: RewardRule, seed: number): LeagueState {
  return { rule, rng: mulberry(seed * 104729 + 7), teams: [], round: 0, youthSeason: 1, legacy: 0, reputation: 0, repTrophyCount: {},
    seniorSeasonsSeen: 0, seniorTitles: 0, youthTitles: 0, youthTitlesA: 0, bTitles: 0, youthMatchdays: 0, youthResults: 0,
    cashFromLeague: 0, milestoneCash: 0, repSponsorCash: 0, repFans: 0, milestones: [], forfeits: 0, held: new Set() };
}

/** Club teams per department: players sorted by level, chunked by teamSize (A = strongest). */
export function clubTeams(g: Game, d: number) {
  const ps = g.players.filter(p => p.department === d).sort((a, b) => b.level - a.level);
  const size = g.config.teamSize[d];
  const out: number[][] = [];
  for (let i = 0; i < ps.length; i += size) out.push(ps.slice(i, i + size).map(p => p.level));
  if (!out.length && g.unlocked[d]) out.push([]);
  return out;
}
/** Team strength on the 0.5..1.6 scale (quality 0..1 + 0.5 + facility bonus up to 0.1); null = forfeit. */
export function teamStrength(g: Game, d: number, levels: number[]) {
  const n = YOUTH.format[d];
  if (levels.length < n) return null;
  const top = levels.slice(0, n);
  const q = top.reduce((s, l) => s + Math.max(0, Math.min(1, (l - YOUTH.entry[d]) / (YOUTH.cap[d] - YOUTH.entry[d]))), 0) / n;
  const fac = 0.05 * Math.min(1, (g.facilities.pitch - 1) / 5) + 0.05 * Math.min(1, Math.max(0, g.facilities.coaches * 5 / Math.max(1, count(g)) - 1));
  return 0.5 + q + fac;
}
const ladder = (d: number, div: number) => {
  const D = YOUTH.divisions[d];
  return 0.5 + YOUTH.ladderLow + (YOUTH.ladderHigh - YOUTH.ladderLow) * (D - div) / Math.max(1, D - 1);
};
function newYouthSeason(t: YTeam, r: () => number) {
  const base = ladder(t.dept, t.division);
  t.opp = Array.from({ length: YOUTH.teamsPerDivision - 1 }, (_, i) => base * (0.85 + 0.3 * i / (YOUTH.teamsPerDivision - 2)) * (0.95 + 0.1 * r()));
  t.table = Array.from({ length: YOUTH.teamsPerDivision }, (_, i) => ({ pts: 0, gd: 0, gf: 0, club: i === 0 }));
}
function rec(row: Row, gf: number, ga: number) { row.gf += gf; row.gd += gf - ga; row.pts += gf > ga ? 3 : gf === ga ? 1 : 0; }

function syncTeams(g: Game, L: LeagueState) {
  for (let d = 0; d < 4; d++) {
    if (!g.unlocked[d]) continue;
    const n = clubTeams(g, d).length;
    for (let i = 0; i < n; i++) {
      let t = L.teams.find(x => x.dept === d && x.idx === i);
      if (!t) {
        // New teams start in the lowest division (brief §3).
        t = { dept: d, idx: i, division: YOUTH.divisions[d], active: true, opp: [], table: [], seasons: 0, titles: 0, promotions: 0, relegations: 0, forfeits: 0, played: 0, w: 0, d: 0, l: 0, bestDivision: YOUTH.divisions[d] };
        newYouthSeason(t, L.rng); L.teams.push(t);
      }
      t.active = true;
    }
    for (const t of L.teams) if (t.dept === d && t.idx >= n) t.active = false;
  }
}

export type MatchdayResult = { youthResults: number; cash: number };
/** One shared matchday for all youth teams (called every 5 active minutes). */
export function youthMatchday(g: Game, L: LeagueState, minute: number): MatchdayResult {
  syncTeams(g, L);
  const r = L.rng; let results = 0, cash = 0;
  const fanGate = L.rule.cash.kind === 'gate' ? L.rule.cash.perFan : 0;
  for (const t of L.teams) {
    if (!t.active) continue;
    const levels = clubTeams(g, t.dept)[t.idx] ?? [];
    const S = teamStrength(g, t.dept, levels);
    const oi = L.round % t.opp.length; const o = t.opp[oi];
    let gf: number, ga: number;
    if (S === null) { gf = 0; ga = 3; t.forfeits++; L.forfeits++; } else { gf = poisson(r, xg(S, o)); ga = poisson(r, xg(o, S)); }
    rec(t.table[0], gf, ga); rec(t.table[oi + 1], ga, gf);
    // other fixtures
    const rest = t.opp.map((s, i) => ({ s, i: i + 1 })).filter(x => x.i !== oi + 1);
    for (let i = 0; i + 1 < rest.length; i += 2) { const a = rest[i], b = rest[i + 1]; const ag = poisson(r, xg(a.s, b.s)), bg = poisson(r, xg(b.s, a.s)); rec(t.table[a.i], ag, bg); rec(t.table[b.i], bg, ag); }
    t.played++; if (gf > ga) t.w++; else if (gf === ga) t.d++; else t.l++;
    results++;
    if (L.firstYouthMatchAt === undefined) L.firstYouthMatchAt = minute;
    if (gf > ga && L.firstYouthWinAt === undefined) L.firstYouthWinAt = minute;
    if (L.rule.cash.kind === 'perWin' && gf > ga && S !== null) cash += L.rule.cash.amount;
    if (fanGate && S !== null) cash += g.fans * fanGate * g.config.ticketPrice * 0.1; // 10 % of fans watch a youth game
  }
  L.round++; L.youthMatchdays++; L.youthResults += results;
  if (L.round >= YOUTH.rounds) cash += endYouthSeason(g, L, minute);
  return { youthResults: results, cash };
}

function trophyValue(L: LeagueState, key: string, base: number) {
  if (!L.rule.diminishing) return base;
  const n = L.repTrophyCount[key] ?? 0; L.repTrophyCount[key] = n + 1;
  return base * Math.max(0.1, Math.pow(0.5, n));
}
function endYouthSeason(g: Game, L: LeagueState, minute: number) {
  let cash = 0;
  const rule = L.rule;
  for (const t of L.teams) {
    if (!t.active) continue;
    const sorted = [...t.table].sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
    const pos = sorted.findIndex(x => x.club) + 1;
    const D = YOUTH.divisions[t.dept];
    t.seasons++;
    const w = rule.repTeamWeight[t.idx] ?? 0;
    if (pos === 1) {
      t.titles++; L.youthTitles++; if (t.idx === 0) L.youthTitlesA++; else L.bTitles++;
      if (L.firstTrophyAt === undefined) L.firstTrophyAt = minute;
      if (w > 0) L.legacy += w * trophyValue(L, `y${t.dept}-${t.division}-${rule.repCap ? '' : t.idx}`, REP.title.youth[t.dept]);
      if (rule.cash.kind === 'refMinutes' && (!rule.cash.aOnly || t.idx === 0)) cash += Math.round(cashShopReferenceRate(g) * rule.cash.minutes);
      if (rule.cash.kind === 'seniorPrize') cash += Math.round(rule.cash.share * g.config.prizeBase * moneyMult(g));
      const blocked = rule.blockBelowA && t.idx > 0 && (() => { const above = L.teams.find(x => x.dept === t.dept && x.idx === t.idx - 1 && x.active); return !!above && t.division - 1 <= above.division; })();
      if (t.division > 1 && !blocked) { t.division--; t.promotions++; if (w > 0) L.legacy += w * REP.promotion; }
    } else if (rule.cash.kind === 'seniorPrize') {
      cash += Math.round(rule.cash.share * g.config.prizeBase * moneyMult(g) * (YOUTH.teamsPerDivision - pos + 1) / YOUTH.teamsPerDivision);
    }
    if (pos === YOUTH.teamsPerDivision && t.division < D) { t.division++; t.relegations++; }
    t.bestDivision = Math.min(t.bestDivision, t.division);
  }
  if (rule.blockBelowA) {
    for (let d = 0; d < 4; d++) {
      const ts = L.teams.filter(t => t.dept === d && t.active).sort((a, b) => a.idx - b.idx);
      for (let i = 1; i < ts.length; i++) if (ts[i].division <= ts[i - 1].division) ts[i].division = Math.min(YOUTH.divisions[d], ts[i - 1].division + 1);
    }
  }
  for (const t of L.teams) newYouthSeason(t, L.rng);
  L.round = 0; L.youthSeason++;
  L.legacy *= 1 - REP.legacyDecayPerSeason;
  if (rule.repCap) L.legacy = Math.min(REP.legacyMax, L.legacy);
  L.held.clear(); // held players are released (promoted) at the end of every youth season
  return cash;
}

/** Senior titles feed legacy. Call after each step. */
export function seniorSeasonHook(g: Game, L: LeagueState) {
  const h = g.league.history;
  const seen = Math.min(L.seniorSeasonsSeen, h.length);
  // history is capped at 120; track by season number
  for (const x of h) {
    if (x.season <= L.seniorSeasonsSeen) continue;
    if (x.position === 1) { L.seniorTitles++; L.legacy += trophyValue(L, `s-${x.division}`, REP.title.senior(x.division)); }
    if (x.promoted) L.legacy += REP.promotion;
  }
  void seen;
  if (h.length) L.seniorSeasonsSeen = h[h.length - 1].season;
  if (L.rule.repCap) L.legacy = Math.min(REP.legacyMax, L.legacy);
}
export function computeReputation(g: Game, L: LeagueState) {
  const rule = L.rule;
  const senior = g.league.history.length || g.league.reports.length ? REP.seniorStandingMax * (g.config.divisions - g.league.division) / (g.config.divisions - 1) : 0;
  let youth = 0;
  for (let d = 0; d < 4; d++) for (const t of L.teams.filter(x => x.dept === d && x.active)) {
    const w = rule.repTeamWeight[t.idx] ?? 0;
    const D = YOUTH.divisions[d];
    youth += w * REP.youthStandingMaxPerDept * (D - t.division) / (D - 1);
  }
  if (rule.repCap) youth = Math.min(4 * REP.youthStandingMaxPerDept, youth);
  let rep = senior + youth + L.legacy;
  if (rule.repCap) rep = Math.min(REP.total, rep);
  L.reputation = rep;
  return { senior, youth, legacy: L.legacy, total: rep };
}
/** Reputation effects. Multipliers on existing flows only; never raise ceilings, never sporting strength directly. */
export const repFactor = (L: LeagueState) => L.rule.effects ? Math.min(L.rule.repCap ? 1 : Infinity, L.reputation / REP.total) : 0;

// Proposed early milestones (one-time, small fixed cash; non-monetary after the first hour).
export const YOUTH_MILESTONES = [
  { id: 'kickoff', cash: 5, test: (L: LeagueState) => L.youthMatchdays >= 1 },
  { id: 'youth-win', cash: 10, test: (L: LeagueState) => L.firstYouthWinAt !== undefined },
  { id: 'first-trophy', cash: 25, test: (L: LeagueState) => L.youthTitles >= 1 },
  { id: 'two-leagues', cash: 20, test: (L: LeagueState) => new Set(L.teams.filter(t => t.active && t.played > 0).map(t => t.dept)).size >= 2 },
  { id: 'four-leagues', cash: 0, test: (L: LeagueState) => new Set(L.teams.filter(t => t.active && t.played > 0).map(t => t.dept)).size >= 4 },
];

// ---------------------------------------------------------------------------
// Strategies (own copy of sim.ts `choose` with knobs; sim.ts itself is unchanged)
// ---------------------------------------------------------------------------
export type Strategy = {
  name: string; label: string;
  hold: [number, number, number, number]; // A-team core kept at cap (not promoted) during a youth season
  holdNeedsSeniors: number;               // only hold Talent/Academy when the senior squad has at least this many
  trainFocus: 'senior' | 'juniors' | 'children-youth' | 'talent-academy';
  offices: number;                        // 0 = never; otherwise buy offices when cash >= price * this
  officeKeys?: string[];
  vip: number;                            // buy VIP when price < cash * vip (0 = never)
  sponsor: boolean;
};
export const STRATEGIES: Record<string, Strategy> = {
  youth: { name: 'youth', label: 'Børne-/ungdomsfokus', hold: [5, 8, 0, 0], holdNeedsSeniors: 0, trainFocus: 'children-youth', offices: 0, vip: 0, sponsor: false },
  talent: { name: 'talent', label: 'Talentfabrik', hold: [0, 0, 0, 0], holdNeedsSeniors: 0, trainFocus: 'juniors', offices: 1, officeKeys: ['recruitment', 'scouting', 'hr', 'maintenance'], vip: 0, sponsor: false },
  elite: { name: 'elite', label: 'Eliteakademi', hold: [0, 0, 11, 11], holdNeedsSeniors: 11, trainFocus: 'talent-academy', offices: 3, officeKeys: ['recruitment', 'hr', 'scouting'], vip: 0, sponsor: false },
  senior: { name: 'senior', label: 'Seniorfokus', hold: [0, 0, 0, 0], holdNeedsSeniors: 0, trainFocus: 'senior', offices: 0, vip: 0, sponsor: false },
  commercial: { name: 'commercial', label: 'Kommerciel klub', hold: [0, 0, 0, 0], holdNeedsSeniors: 0, trainFocus: 'senior', offices: 3, vip: 0.5, sponsor: true },
  balanced: { name: 'balanced', label: 'Balanceret klub', hold: [5, 8, 11, 11], holdNeedsSeniors: 16, trainFocus: 'senior', offices: 3, vip: 0.2, sponsor: true },
  // Exploit strategy: never promotes beyond Children, buys capacity to maximise the number of Children teams.
  farm: { name: 'farm', label: 'Holdfarm (exploit)', hold: [999, 0, 0, 0], holdNeedsSeniors: 0, trainFocus: 'children-youth', offices: 1, officeKeys: ['recruitment', 'scouting'], vip: 0, sponsor: false },
};

export type Book = { spent: number; gained: number };
function tryAct(g: Game, a: Action, b: Book): Game | null {
  const r = act(g, a);
  if (r.game === g) return null;
  const d = r.game.cash - g.cash;
  if (d < 0) b.spent -= d; else b.gained += d;
  return r.game;
}

function heldIds(g: Game, s: Strategy, L: LeagueState) {
  const seniors = count(g, 4);
  for (let d = 0; d < 4; d++) {
    const n = s.hold[d]; if (!n) continue;
    if (d >= 2 && seniors < s.holdNeedsSeniors) continue;
    if (s.name === 'balanced' && seniors < s.holdNeedsSeniors) continue;
    const top = g.players.filter(p => p.department === d).sort((a, b) => b.level - a.level).slice(0, n);
    for (const p of top) L.held.add(p.id);
  }
  return L.held;
}

function choose(g: Game, s: Strategy, L: LeagueState, b: Book): Game | null {
  if (g.cash < 0) return null;
  const held = heldIds(g, s, L);
  const promotable = g.players.filter(p => !held.has(p.id)).map(p => p.id);
  const attempts: Action[] = [];
  if (s.name !== 'farm') attempts.push({ type: 'promote', ids: promotable });
  for (const m of MILESTONES) if (!g.claimed.includes(m.id) && m.eligible(g)) attempts.push({ type: 'claim', id: m.id });
  const next = g.unlocked.findIndex(u => !u);
  if (next > 0 && s.name !== 'farm') {
    if (g.players.some(p => p.department === next - 1 && p.level >= g.config.promotion[next - 1])) {
      for (const k of ['clubhouse', 'lockers', 'pitch'] as const) if (g.facilities[k] < next + 1) return tryAct(g, { type: 'buy', key: k }, b);
      return tryAct(g, { type: 'unlock', department: next }, b);
    }
  }
  if (!g.stadiumOwned && count(g, 4) >= 11) return tryAct(g, { type: 'build-stadium' }, b);
  const cap = capacities(g);
  if (count(g) >= cap.total) {
    const order = ['coaches', 'balls', 'equipment', 'lockers', 'clubhouse', 'pitch'] as const;
    const limit = order.reduce((a, k) => cap[k] < cap[a] ? k : a, order[0]);
    attempts.push({ type: 'buy', key: limit });
  } else attempts.push({ type: 'recruit' });
  if (g.facilities.recruitment === 0 && g.cash > facilityPrice(g, 'recruitment') * 2) attempts.push({ type: 'buy', key: 'recruitment' });
  if (facilityPrice(g, 'social') < g.cash * 0.3 && facilityPrice(g, 'social') < g.config.socialIncome * moneyMult(g) * 60) attempts.push({ type: 'buy', key: 'social' });
  const f = matchdayForecast(g);
  const fixes: StadiumKey[] = [];
  const elig = leagueEligibility(g).eligible;
  if (elig && f.demand > f.capacity) fixes.push(STANDS.reduce((a, k) => g.stadium[k] < g.stadium[a] ? k : a, STANDS[0]));
  if (f.cover.toilets < 1) fixes.push('toilets');
  if (f.cover.food < 1) fixes.push('food');
  if (f.cover.parking < 1) fixes.push('parking');
  if (f.cover.staff < 1) fixes.push('staff');
  if (g.stadium.shop < g.stadium.food / 2) fixes.push('shop');
  if (g.stadium.marketing < 1 + g.league.history.length / 4) fixes.push('marketing');
  if (elig && GOODS.some(x => g.stock[x.key] < expectedDemand(g, x.key) * 2)) attempts.push({ type: 'refill' });
  for (const k of fixes) if (elig && stadiumPrice(g, k) < g.cash * 0.5) attempts.push({ type: 'stadium', key: k });
  for (const a of attempts) { const r = tryAct(g, a, b); if (r) return r; }
  // Training priority
  const atCap = (p: Game['players'][number]) => p.department < 4 && p.level >= g.config.promotion[p.department];
  let order: Game['players'];
  const notRetiring = g.players.filter(p => (p.department === 4 && !p.retiring) || (p.department < 4 && !atCap(p)));
  if (s.trainFocus === 'senior') {
    const leadCount = count(g, 4) === 0 ? 1 : 11;
    order = [...notRetiring].sort((a, b) => b.department - a.department || b.level - a.level).slice(0, leadCount);
  } else {
    const rank = (d: number) => s.trainFocus === 'juniors' ? (d < 4 ? 0 : 1) : s.trainFocus === 'children-youth' ? (d <= 1 ? 0 : d < 4 ? 1 : 2) : (d === 2 || d === 3 ? 0 : d < 2 ? 1 : 2);
    const seniors = count(g, 4) > 0 ? notRetiring.filter(p => p.department === 4).sort((a, b) => b.level - a.level).slice(0, 11) : [];
    const juniors = notRetiring.filter(p => p.department < 4).sort((a, b) => rank(a.department) - rank(b.department) || b.level - a.level).slice(0, s.trainFocus === 'juniors' ? 30 : 15);
    order = [...juniors, ...seniors];
  }
  const ids = order.map(p => p.id);
  return tryAct(g, { type: 'upgrade', ids, amount: 1 }, b) ?? tryAct(g, { type: 'upgrade', ids: g.players.map(p => p.id), amount: 1 }, b);
}

export function strategyStep(g: Game, s: Strategy, L: LeagueState, b: Book): Game {
  if (s.sponsor && sponsorReady(g)) g = tryAct(g, { type: 'sponsor' }, b) ?? g;
  if (s.offices) for (const o of OFFICES) {
    if (s.officeKeys && !s.officeKeys.includes(o.key)) continue;
    if (ownsOffice(g, o.key) || officeReason(g, o.key)) continue;
    if (g.cash >= officePrice(g, o.key) * s.offices) g = tryAct(g, { type: 'office', key: o.key }, b) ?? g;
  }
  if (s.vip) for (let i = 0; i < 20; i++) { if (stadiumPrice(g, 'vip') > g.cash * s.vip) break; const n = tryAct(g, { type: 'stadium', key: 'vip' }, b); if (!n) break; g = n; }
  for (let i = 0; i < 40; i++) { const n = choose(g, s, L, b); if (!n) break; g = n; }
  return g;
}

// ---------------------------------------------------------------------------
// Config variants (pending owner-approved PRs)
// ---------------------------------------------------------------------------
export type Variant = 'main' | 'rebalance';
export const applyVariant = (c: Config, v: Variant) => { if (v === 'rebalance') { c.moneyGrowth = 1.3; c.costGrowth = 1.35; } };

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
export type Profile = 'active' | 'sporadic';
export type RunOpts = {
  strategy: Strategy; rule: RewardRule; variant: Variant; profile: Profile; seed: number; minutes: number;
  checkpoints: number[]; safetyNet: boolean; youthLeagues?: boolean;
  /** Empire cash packs: none, one at start, or one every active hour (whale). */
  packs?: 'none' | 'start' | 'hourly';
};
export type Check = {
  minute: number; hours: number; cash: number; incomePerHour: number; spentTotal: number; seniorDivision: number | null; bestSenior: number;
  seniors: number; players: number; dept: number[]; reputation: number; repParts: { senior: number; youth: number; legacy: number };
  seniorTitles: number; youthTitles: number; youthTitlesA: number; bTitles: number; youthDivisionsA: (number | null)[]; teams: number[];
  leagueCash: number; milestoneCash: number; repSponsorCash: number; repFans: number; fans: number; capacity: number; grossTotal: number; forfeits: number; refRate: number; passiveNet: number; minCash: number;
  seniorMatches: number; youthMatchdays: number; youthResults: number;
  adsSeniorRule: number; adsPerResultRule: number; adsPerMatchdayRule: number; adsBeforeSeniorPerResult: number;
};

export function runStrategy(o: RunOpts) {
  let g = createGame(o.seed * 1_000_003 + 17);
  const c = JSON.parse(JSON.stringify(g.config)); applyVariant(c, o.variant); g.config = c;
  const L = newLeague(o.rule, o.seed);
  const step = matchSeconds(g); // 300 s = one shared matchday
  const book: Book = { spent: 0, gained: 0 };
  const rr = mulberry(o.seed * 31 + 5);
  const clock = { now: 1_700_000_000_000 + o.seed };
  const checks: Check[] = [];
  const grossAt: number[] = [];
  let minCash = g.cash;
  let firstSeniorAt: number | undefined;
  let seniorMatches = 0, ads = { senior: 0, perResult: 0, perMatchday: 0, beforeSeniorPerResult: 0 }, cnt = { senior: 0, perResult: 0, perMatchday: 0 };
  const total = Math.round(o.minutes * 60 / step);
  let packCash = 0, packCount = 0;
  for (let s = 1; s <= total; s++) {
    const minute = s * step / 60;
    if ((o.packs === 'start' && s === 1) || (o.packs === 'hourly' && (s - 1) % 12 === 0)) {
      const rw = calculateCashShopReward(CASH_SHOP_PACKS[4].identifier, cashShopReferenceRate(g))!;
      g = { ...g, cash: g.cash + rw.cashAmount }; packCash += rw.cashAmount; packCount++;
    }
    g = strategyStep(g, o.strategy, L, book);
    // ---- advance one matchday window (senior engine unchanged)
    const repF = repFactor(L);
    const reportsBefore = g.league.reports.at(-1)?.id ?? -1;
    const nextBefore = g.nextId;
    const acc: OfflineAccounting = { income: 0, expenses: 0, recruitmentCost: 0, recruited: 0 };
    const eBefore = economy(g);
    g = advance(g, step, false, acc);
    // Reputation effects (applied externally as multipliers on existing flows)
    if (repF > 0) {
      const sp = eBefore.sponsors * REP.effects.sponsors * repF * step / 60;
      g.cash += sp; book.gained += sp; L.repSponsorCash += sp;
      if (g.facilities.recruitment > 0 && !g.recruitmentPaused) g.recruitProgress = Math.min(recruitInterval(g), g.recruitProgress + step * REP.effects.recruitSpeed * repF);
      for (const p of g.players) if (p.id >= nextBefore && p.department === 0 && p.level === 1 && rr() < REP.effects.recruitQuality * repF) p.level = 2;
    }
    let newSenior = 0;
    for (const r of g.league.reports) if (r.id > reportsBefore) {
      newSenior++;
      if (repF > 0 && r.fansDelta > 0) { const f0 = g.fans; g.fans = Math.max(g.fans, Math.min(Math.floor(fanCeiling(g)), Math.floor(g.fans + r.fansDelta * REP.effects.fans * repF))); L.repFans += g.fans - f0; }
    }
    seniorMatches += newSenior;
    if (newSenior && firstSeniorAt === undefined) firstSeniorAt = minute;
    // ---- youth matchday (only if leagues are on; never offline)
    let yr = 0;
    if (o.youthLeagues !== false) {
      const md = youthMatchday(g, L, minute);
      yr = md.youthResults;
      if (md.cash) { g.cash += md.cash; L.cashFromLeague += md.cash; book.gained += md.cash; }
      if (o.rule.milestones) for (const m of YOUTH_MILESTONES) if (!L.milestones.includes(m.id) && m.test(L)) { L.milestones.push(m.id); g.cash += m.cash; L.milestoneCash += m.cash; book.gained += m.cash; }
    }
    seniorSeasonHook(g, L);
    computeReputation(g, L);
    // ---- interstitial counting: 1 ad per 2 counted units (upper bound; real pacer also waits for idle)
    cnt.senior += newSenior; cnt.perResult += newSenior + yr; cnt.perMatchday += (newSenior + yr) > 0 ? 1 : 0;
    while (cnt.senior >= 2) { cnt.senior -= 2; ads.senior++; }
    while (cnt.perResult >= 2) { cnt.perResult -= 2; ads.perResult++; if (seniorMatches === 0) ads.beforeSeniorPerResult++; }
    while (cnt.perMatchday >= 2) { cnt.perMatchday -= 2; ads.perMatchday++; }
    // ---- safety net for active play is not needed (purchases are blocked in debt); sporadic absence:
    if (o.profile === 'sporadic' && s % 3 === 0) {
      g = { ...g, lastSeen: Math.max(g.lastSeen, clock.now) };
      clock.now += 5.75 * 3600 * 1000;
      const before = g.cash;
      const sponsorsPerMin = economy(g).sponsors;
      const r = reconcile(g, clock.now);
      g = r.game;
      if (o.safetyNet && g.cash < before && g.cash < 0) g.cash = Math.max(g.cash, Math.min(before, 0));
      if (repF > 0) { const extra = sponsorsPerMin * REP.effects.sponsors * repF * r.seconds / 60; g.cash += extra; book.gained += extra; L.repSponsorCash += extra; }
      if (o.safetyNet && g.cash < 0 && !g.players.some(p => p.department < 4)) {
        const tmp = act({ ...g, cash: g.cash + g.config.recruitCost + 1 }, { type: 'recruit' });
        if (tmp.game !== g) g = { ...tmp.game, cash: g.cash };
      }
    } else clock.now += step * 1000;
    minCash = Math.min(minCash, g.cash);
    const gross = g.cash + book.spent;
    grossAt[s] = gross;
    if (o.checkpoints.includes(minute)) {
      const windowSteps = Math.min(s, Math.round(3600 / step));
      const prev = s - windowSteps === 0 ? 25 : grossAt[s - windowSteps];
      const incomePerHour = (gross - prev) / (windowSteps * step / 3600);
      const eligible = leagueEligibility(g).eligible || g.league.history.length > 0 || g.league.reports.length > 0;
      const aDiv = [0, 1, 2, 3].map(d => L.teams.find(t => t.dept === d && t.idx === 0 && t.active)?.division ?? null);
      const teams = [0, 1, 2, 3].map(d => L.teams.filter(t => t.dept === d && t.active).length);
      checks.push({
        minute, hours: minute / 60, cash: g.cash, incomePerHour, spentTotal: book.spent, seniorDivision: eligible ? g.league.division : null, bestSenior: g.league.best,
        seniors: count(g, 4), players: count(g), dept: [0, 1, 2, 3, 4].map(d => count(g, d)), reputation: L.reputation,
        repParts: computeReputation(g, L), seniorTitles: L.seniorTitles, youthTitles: L.youthTitles, youthTitlesA: L.youthTitlesA, bTitles: L.bTitles,
        youthDivisionsA: aDiv, teams, leagueCash: L.cashFromLeague, milestoneCash: L.milestoneCash, repSponsorCash: L.repSponsorCash, repFans: L.repFans, fans: g.fans, capacity: matchdayForecast(g).capacity, grossTotal: gross, forfeits: L.forfeits,
        refRate: cashShopReferenceRate(g), passiveNet: economy(g).net, minCash, seniorMatches, youthMatchdays: L.youthMatchdays, youthResults: L.youthResults,
        adsSeniorRule: ads.senior, adsPerResultRule: ads.perResult, adsPerMatchdayRule: ads.perMatchday, adsBeforeSeniorPerResult: ads.beforeSeniorPerResult,
      });
    }
  }
  return { game: g, league: L, checks, packCash, packCount, firsts: { seniorMatch: firstSeniorAt, youthMatch: L.firstYouthMatchAt, youthWin: L.firstYouthWinAt, trophy: L.firstTrophyAt } };
}

export const CHECKPOINTS_MIN = [5, 15, 30, 60, 300, 600, 1500, 3000, 6000, 30000, 60000];

export const fmt = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e9) return (n / 1e9).toFixed(2) + ' mia';
  if (a >= 1e6) return (n / 1e6).toFixed(2) + ' mio';
  if (a >= 1e4) return (n / 1e3).toFixed(1) + 'k';
  if (a >= 100) return n.toFixed(0);
  return n.toFixed(1);
};
export const hlabel = (m: number) => m < 60 ? `${m} min` : `${m / 60} t`;
