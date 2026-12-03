// Copy of the youth-league layer from economy-league-lib.ts (03), unchanged except for one hook:
// BONUS[d] is added to every club team's strength in department d (the "coaching attention" lever in R1b/R2).
// With BONUS = [0,0,0,0] the results are identical to economy-league-lib's youthMatchday (verified in R1b report).
import { cashShopReferenceRate, moneyMult, type Game } from '../../../artifacts/club-empire/game/engine';
import { YOUTH, REP, clubTeams, teamStrength, mulberry, type LeagueState, type YTeam } from './economy-league-lib';
export const BONUS = [0, 0, 0, 0];
type Row = { pts: number; gd: number; gf: number; club: boolean };
function poisson(r: () => number, lambda: number) {
  const limit = Math.exp(-lambda); let k = 0, p = 1;
  do { k++; p *= r(); } while (p > limit && k < 12);
  return k - 1;
}
const xg = (a: number, b: number) => Math.max(0.08, Math.min(6, 1.35 * Math.pow(a / Math.max(0.05, b), 0.9)));
void mulberry;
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
export function youthMatchdayB(g: Game, L: LeagueState, minute: number): MatchdayResult {
  syncTeams(g, L);
  const r = L.rng; let results = 0, cash = 0;
  const fanGate = L.rule.cash.kind === 'gate' ? L.rule.cash.perFan : 0;
  for (const t of L.teams) {
    if (!t.active) continue;
    const levels = clubTeams(g, t.dept)[t.idx] ?? [];
    const S0 = teamStrength(g, t.dept, levels);
    const S = S0 === null ? null : S0 + BONUS[t.dept];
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

