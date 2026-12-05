// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/league/archive.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
// History book helpers (T4). Two tiers:
//  - DETAILED, capped: each team's last `histSeasons` seasons (hist), the recent-results ring.
//  - PERMANENT, compact, never trimmed: team totals/titles/streak bests/top seasons, trophy
//    lines aggregated per (team, kind, dept, division), best finish per department, records
//    per department, milestones. These are bounded by teams x divisions, not by play time.

import type { LeagueConfig } from './config';
import { YOUTH_DEPTS } from './config';
import {
  RESULT_FLAGS, TROPHY_KIND,
  type ClubTeam, type LeagueArchive, type LeagueState, type RecordSlot, type Records, type Row5, type TeamSeason,
} from './types';

export const zero5 = (): Row5 => [0, 0, 0, 0, 0];
export const emptyRecords = (): Records => ({ bigWin: [], bigLoss: [], winStreak: [], unbeaten: [], seasonPts: [], seasonGoals: [] });
export const emptyArchive = (): LeagueArchive => ({ tro: [], best: [[], [], [], [], []], seasons: 0 });
export const RECORD_KEYS = ['bigWin', 'bigLoss', 'winStreak', 'unbeaten', 'seasonPts', 'seasonGoals'] as const;

export function pushRing<T>(arr: T[], x: T, cap: number) {
  arr.push(x);
  if (arr.length > cap) arr.splice(0, arr.length - cap);
}

/** Season ranking used for "best seasons": higher division first, then position, then earlier. */
export const seasonOrder = (a: TeamSeason, b: TeamSeason) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0];

/** Adds a finished season to the team's detailed history. Development seasons (division 0)
 *  are capped separately (devHistSeasons, oldest first) and never become "best seasons". */
export function pushSeason(t: ClubTeam, s: TeamSeason, cfg: LeagueConfig) {
  pushRing(t.hist, s, cfg.histSeasons);
  let dev = t.hist.filter(h => h[1] === 0).length;
  while (dev > cfg.devHistSeasons) { t.hist.splice(t.hist.findIndex(h => h[1] === 0), 1); dev--; }
  if (s[1] === 0) return;
  t.top.push([...s] as TeamSeason);
  t.top.sort(seasonOrder);
  if (t.top.length > cfg.topSeasons) t.top.length = cfg.topSeasons;
}

export function addTrophy(arc: LeagueArchive, teamId: number, kind: number, d: number, div: number, season: number) {
  const x = arc.tro.find(c => c[0] === teamId && c[1] === kind && c[2] === d && c[3] === div);
  if (x) { x[4]++; x[6] = season; } else arc.tro.push([teamId, kind, d, div, 1, season, season]);
}

export function noteBestFinish(arc: LeagueArchive, d: number, div: number, pos: number, season: number, teamId: number) {
  const cur = arc.best[d];
  if (cur.length === 0 || div < cur[0] || (div === cur[0] && pos < cur[1])) arc.best[d] = [div, pos, season, teamId];
}

/** Records a milestone once. Returns true the first time. Never removes or rewrites. */
export function reachMilestone(ls: LeagueState, id: string): boolean {
  if (Object.prototype.hasOwnProperty.call(ls.ms, id)) return false;
  ls.ms[id] = ls.cal.md;
  return true;
}

const better = (cur: RecordSlot, value: number) => cur.length === 0 || value > cur[0];

/** Applies one league result to a club team. Walkovers count in the table and totals but
 *  never in records or streaks; a conceded walkover resets the loser's streaks.
 *  Development teams (t === 1) keep their own totals, form and streaks, but never touch the
 *  department records, and their results go to the per-department summary ls.dsm and the
 *  Development results ring ls.dr (with the score) instead of the `recent` ring. */
export function applyResult(ls: LeagueState, t: ClubTeam, gf: number, ga: number, opp: number, flags: number, cfg: LeagueConfig) {
  const forfeit = (flags & RESULT_FLAGS.forfeitLoss) !== 0;
  const walkover = (flags & RESULT_FLAGS.walkoverWin) !== 0;
  const res = forfeit ? 'F' : walkover ? 'X' : gf > ga ? 'W' : gf === ga ? 'D' : 'L';
  t.form = (t.form + res).slice(-cfg.form);
  if (gf > ga) t.tot[0]++; else if (gf === ga) t.tot[1]++; else t.tot[2]++;
  t.tot[3] += gf; t.tot[4] += ga;
  if (forfeit) { t.fo[0]++; t.stk[0] = 0; t.stk[1] = 0; }
  else if (walkover) t.fo[1]++;
  else {
    t.stk[0] = gf > ga ? t.stk[0] + 1 : 0;
    t.stk[1] = gf >= ga ? t.stk[1] + 1 : 0;
    t.stk[2] = Math.max(t.stk[2], t.stk[0]);
    t.stk[3] = Math.max(t.stk[3], t.stk[1]);
    if (t.d < YOUTH_DEPTS && t.t !== 1) {
      const R = ls.rec[t.d], { season, round } = ls.cal;
      if (gf > ga && better(R.bigWin, gf - ga)) R.bigWin = [gf - ga, t.id, season, round + 1, gf * 100 + ga];
      if (ga > gf && better(R.bigLoss, ga - gf)) R.bigLoss = [ga - gf, t.id, season, round + 1, gf * 100 + ga];
      if (t.stk[0] > 0 && better(R.winStreak, t.stk[0])) R.winStreak = [t.stk[0], t.id, season, round + 1, 0];
      if (t.stk[1] > 0 && better(R.unbeaten, t.stk[1])) R.unbeaten = [t.stk[1], t.id, season, round + 1, 0];
    }
    reachMilestone(ls, 'first-league-match');
    if (gf > 0) reachMilestone(ls, 'first-goal');
    if (gf > ga) reachMilestone(ls, 'first-win');
    if (ga === 0) reachMilestone(ls, 'first-clean-sheet');
  }
  reachMilestone(ls, 'first-match');
  if (t.t === 1) {
    addDevSummary(ls, t.d, gf, ga, forfeit, cfg);
    pushRing(ls.dr ?? (ls.dr = []), [ls.cal.md, t.id, gf, ga, opp, flags], cfg.devResults);
  } else pushRing(ls.recent, [ls.cal.md, t.id, gf, ga, opp, flags], cfg.recentResults);
}

/** One Development result into this matchday's summary of department d. */
export function addDevSummary(ls: LeagueState, d: number, gf: number, ga: number, forfeit: boolean, cfg: LeagueConfig) {
  const dsm = ls.dsm ?? (ls.dsm = []);
  let e = dsm.find(x => x[0] === ls.cal.md && x[1] === d);
  if (!e) { e = [ls.cal.md, d, 0, 0, 0, 0, 0, 0]; pushRing(dsm, e, cfg.devSummaries); }
  e[gf > ga ? 2 : gf === ga ? 3 : 4]++;
  if (forfeit) e[5]++;
  if (e.length === 8) { e[6] += gf; e[7] += ga; }
}

/** Season-end records of one finished team row. */
export function seasonRecords(ls: LeagueState, t: ClubTeam, row: Row5, season: number) {
  if (t.d >= YOUTH_DEPTS || t.t === 1) return;
  const R = ls.rec[t.d];
  const games = row[0] + row[1] + row[2];
  if (!games) return;
  const pts = row[0] * 3 + row[1];
  if (better(R.seasonPts, pts)) R.seasonPts = [pts, t.id, season, 0, games];
  if (better(R.seasonGoals, row[3])) R.seasonGoals = [row[3], t.id, season, 0, games];
}

export { TROPHY_KIND };
