// Player careers (C1 homegrown path, C4 Top Scorer of the Season, alumni). Part of `ls`, so
// it follows the league's rules: changed only on matchdays (never on ordinary ticks or on
// load), stateless RNG (goal attribution), bounded lists.
//
// Honesty (05 §2.3): careers start when the league first sees a player. Players that existed
// before (an old save, or careers added to an existing league) get o = 1, so the UI can say
// "Tracked from Talent" instead of inventing a path.

import type { Game, Player } from '../engine';
import type { LeagueConfig } from './config';
import { pushRing } from './archive';
import { hashInts, RNG, stream } from './rng';
import type { Alumnus, Career, ClubTeam, LeagueState, TopScorer } from './types';

const seasonKey = (g: Game, ls: LeagueState, d: number) => (d === 4 ? g.league.season : ls.cal.season);

/** Path mask: bit d set for every department the player played in (1 = Children ... 16 = Senior). */
export const pathMask = (c: Pick<Career, 'st'>) => c.st.reduce((m, s) => m | (1 << s[0]), 0);
/** Homegrown: tracked from Children by the league itself (never assumed for old players). */
export const isHomegrown = (c: Pick<Career, 'k' | 'o'>) => c.k === 0 && c.o !== 1;
export const careerTotals = (c: Pick<Career, 'st'>, dept?: number) =>
  c.st.reduce((a, s) => (dept === undefined || s[0] === dept ? [a[0] + s[3], a[1] + s[4]] : a), [0, 0]);

function alumnusScore(a: Alumnus) {
  const homegrownSenior = a[12] !== 1 && a[5] === 0 && (a[7] & 16) !== 0;
  return (homegrownSenior ? 1_000_000 : 0) + a[8] + 3 * a[9] + 2 * a[10] + 6 * a[11];
}

function retire(ls: LeagueState, c: Career, cfg: LeagueConfig) {
  const [apps, goals] = careerTotals(c), [sApps, sGoals] = careerTotals(c, 4);
  const a: Alumnus = [c.id, c.n, c.na, c.st[0]?.[2] ?? ls.cal.season, ls.cal.season, c.k, c.pk, pathMask(c), apps, goals, sApps, sGoals, c.o === 1 ? 1 : 0];
  const alu = ls.alu ?? (ls.alu = []);
  alu.push(a);
  if (alu.length > cfg.alumniKeep) {
    let worst = 0;
    for (let i = 1; i < alu.length; i++) if (alumnusScore(alu[i]) < alumnusScore(alu[worst])) worst = i;
    const [gone] = alu.splice(worst, 1);
    const alg = ls.alg ?? (ls.alg = [0, 0, 0]);
    alg[0]++; alg[1] += gone[8]; alg[2] += gone[9];
  }
}

/**
 * Brings ls.car in line with g.players (IN PLACE): careers for new players, a new stint on a
 * department change, peak level, and departed players to the alumni. `teamOf` maps player id
 * -> club team id of this matchday's allocation. `old` = players are pre-league players.
 */
export function reconcileCareers(g: Game, ls: LeagueState, cfg: LeagueConfig, teamOf: Map<number, number>, old = false) {
  syncCareers(g, ls, cfg, teamOf, old);
  retireMissing(g, ls, cfg);
}

/** First half of reconcileCareers (B1/B1b, A-FIX-22): careers for new players, new stints and
 *  peak levels. Adds only: departed players keep their career until retireMissing. */
export function syncCareers(g: Game, ls: LeagueState, cfg: LeagueConfig, teamOf: Map<number, number>, old = false) {
  const o = old || ls.car === undefined;
  const car = ls.car ?? [];
  const byId = new Map(car.map(c => [c.id, c]));
  for (const p of g.players) {
    const d = p.department, team = teamOf.get(p.id) ?? 0;
    let c = byId.get(p.id);
    if (!c) {
      c = { id: p.id, n: p.name, na: p.nationality ?? '', k: d, pk: p.level, st: [[d, team, ls.cal.season, 0, 0]], cs: [seasonKey(g, ls, d), 0, 0] };
      if (o) c.o = 1;
      car.push(c); byId.set(p.id, c);
      continue;
    }
    if (c.n !== p.name) c.n = p.name;
    if (p.level > c.pk) c.pk = p.level;
    const last = c.st[c.st.length - 1];
    if (!last || last[0] !== d) {
      c.st.push([d, team, ls.cal.season, 0, 0]);
      if (c.st.length > cfg.maxStints) c.st.splice(1, c.st.length - cfg.maxStints); // keep the first (path start)
      c.cs = [seasonKey(g, ls, d), 0, 0];
    } else if (last[1] === 0 && team) last[1] = team;
  }
  ls.car = car;
}

/** Second half of reconcileCareers: careers of players no longer at the club go to the alumni
 *  (in career order). */
export function retireMissing(g: Game, ls: LeagueState, cfg: LeagueConfig) {
  const present = new Set(g.players.map(p => p.id));
  const kept: Career[] = [];
  for (const c of ls.car ?? []) if (present.has(c.id)) kept.push(c); else retire(ls, c, cfg);
  ls.car = kept;
}

/** Apps for the starters and goals (weighted by level, league RNG) of one club result. */
export function creditMatch(g: Game, ls: LeagueState, byId: Map<number, Career>, starters: readonly Player[], gf: number, key: number, teamId: number, countSeason: boolean, seasonOverride?: number) {
  const season = (d: number) => seasonOverride ?? seasonKey(g, ls, d);
  const credit = (p: Player, apps: number, goals: number) => {
    const c = byId.get(p.id);
    if (!c) return;
    const s = c.st[c.st.length - 1];
    if (!s || s[0] !== p.department) return;
    s[3] += apps; s[4] += goals;
    if (s[1] === 0) s[1] = teamId;
    if (countSeason) {
      const k = season(p.department);
      if (c.cs[0] !== k) c.cs = [k, 0, 0];
      c.cs[1] += apps; c.cs[2] += goals;
    }
  };
  for (const p of starters) credit(p, 1, 0);
  if (gf <= 0 || !starters.length) return;
  const total = starters.reduce((n, p) => n + Math.max(1, p.level), 0);
  const r = stream(key);
  for (let i = 0; i < gf; i++) {
    let x = r() * total;
    let pick = starters[starters.length - 1];
    for (const p of starters) { x -= Math.max(1, p.level); if (x < 0) { pick = p; break; } }
    credit(pick, 0, 1);
  }
}

export const scorerKey = (seed: number, teamId: number, md: number) => hashInts(seed, RNG.scorer, teamId, md);
export const seniorScorerKey = (seed: number, reportId: number) => hashInts(seed, RNG.seniorScorer, reportId);

/** Top Scorer of the Season for department d / season key (ladder league matches; Senior:
 *  Senior league). Most goals, then fewer apps, then lower id. Null when nobody scored. */
export function seasonTopScorer(ls: LeagueState, d: number, key: number): Career | null {
  let best: Career | null = null;
  for (const c of ls.car ?? []) {
    const s = c.st[c.st.length - 1];
    if (!s || s[0] !== d || c.cs[0] !== key || c.cs[2] <= 0) continue;
    if (!best || c.cs[2] > best.cs[2] || (c.cs[2] === best.cs[2] && (c.cs[1] < best.cs[1] || (c.cs[1] === best.cs[1] && c.id < best.id)))) best = c;
  }
  return best;
}

/** Records the season's top scorer of department d (and the department scorer record). */
export function closeScorerSeason(ls: LeagueState, d: number, key: number, cfg: LeagueConfig) {
  const c = seasonTopScorer(ls, d, key);
  if (!c) return;
  const s = c.st[c.st.length - 1];
  pushRing(ls.tsc ?? (ls.tsc = []), [key, d, c.id, c.cs[2], c.cs[1], s[1], c.n] as TopScorer, cfg.topScorerSeasons);
  if (d < ls.rec.length) {
    const R = ls.rec[d];
    const cur = R.scorer ?? [];
    if (cur.length === 0 || c.cs[2] > cur[0]) R.scorer = [c.cs[2], c.id, key, 0, c.cs[1]];
  }
}

/** Player id -> club team id from a matchday allocation. */
export function teamOfPlayers(rosters: Map<number, Player[]>, senior: ClubTeam | undefined, g: Game): Map<number, number> {
  const out = new Map<number, number>();
  for (const [id, roster] of rosters) for (const p of roster) out.set(p.id, id);
  if (senior) for (const p of g.players) if (p.department === 4) out.set(p.id, senior.id);
  return out;
}
