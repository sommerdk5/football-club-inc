// Youth league core: team identities, best-first allocation, registration, the shared
// matchday, season end with promotion/relegation and the Senior history mirror.
//
// Rules of this module:
//  - Pure functions over (Game, LeagueState). They READ the game and WRITE only the
//    LeagueState they are given; the caller decides whether that state is a fresh copy.
//  - No g.rng, no Math.random, no Date: all randomness is hashInts/stream (rng.ts).
//  - String comparisons use code units (never localeCompare), so every device sorts alike.

import type { Game, Player } from '../engine';
import { identityHash } from '../playerIdentity';
import {
  addTrophy, applyResult, emptyArchive, emptyRecords, noteBestFinish, pushRing, pushSeason, reachMilestone, seasonRecords, zero5,
} from './archive';
import { CURRENT_POOL_VERSION, poolClubFactor, poolClubName, poolSize } from './clubs';
import { YOUTH_DEPTS, rounds, type LeagueConfig } from './config';
import { hashInts, poisson, RNG, stream, unit } from './rng';
import { expectedGoals, ladder, strengthInputs, teamStrength, type StrengthInputs } from './strength';
import {
  LS_REV, RESULT_FLAGS, SEASON_FLAGS, TROPHY_KIND,
  type ClubTeam, type DivState, type LeagueState, type Row5, type TeamSeason,
} from './types';

const byCode = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
export const cloneLeague = (ls: LeagueState): LeagueState => JSON.parse(JSON.stringify(ls));
export const leagueSeed = (g: Pick<Game, 'identitySeed' | 'club'>) =>
  identityHash(`league:${g.identitySeed ?? identityHash(`legacy-club:${g.club.name}:${g.club.shortName}`)}`);

// ---------------------------------------------------------------------------
// Team identities
// ---------------------------------------------------------------------------
export const activeTeams = (ls: LeagueState, d?: number) => ls.teams.filter(t => t.x === undefined && (d === undefined || t.d === d));
export const activeTeam = (ls: LeagueState, d: number, s: number) => ls.teams.find(t => t.d === d && t.s === s && t.x === undefined);
export const teamLetter = (s: number): string => (s < 26 ? String.fromCharCode(65 + s) : teamLetter(Math.floor(s / 26) - 1) + teamLetter(s % 26));
/** Ids of the club teams registered this season (members of a league group). */
export const registeredIds = (ls: LeagueState) => new Set(ls.divs.map(D => D.m.find(x => x > 0) ?? 0));

function newTeam(ls: LeagueState, d: number, s: number, div: number, cm: number): ClubTeam {
  const t: ClubTeam = {
    id: ls.nextTeamId++, d, s, c: ls.cal.season, cm, div, best: div, form: '',
    tot: zero5(), fo: [0, 0], stk: [0, 0, 0, 0], ttl: [0, 0, 0], fr: [0, 0, 0, 0], hist: [], top: [],
  };
  ls.teams.push(t);
  return t;
}

/** One active team per team slot (department, index). New slots get new ids (never re-used),
 *  vanished slots are dissolved (kept for history). Idempotent. */
export function syncTeams(g: Game, ls: LeagueState, cfg: LeagueConfig, initial = false) {
  for (let d = 0; d < 5; d++) {
    const slots = Math.max(0, g.teams[d] ?? 0);
    for (let s = 0; s < slots; s++) {
      if (activeTeam(ls, d, s)) continue;
      const div = d === 4 ? g.league.division : cfg.divisions[d];
      newTeam(ls, d, s, div, initial ? -1 : ls.cal.md);
    }
    for (const t of ls.teams) {
      if (t.d !== d || t.x !== undefined || t.s < slots) continue;
      t.x = ls.cal.season;
      ls.divs = ls.divs.filter(D => !D.m.includes(t.id));
    }
  }
  pruneDissolved(ls, cfg);
}

/** Bounds the history book against team churn (T4): only the newest `dissolvedKeep`
 *  dissolved teams keep their own entry. Older ones are removed; their trophy lines are
 *  merged into team id 0 ("former teams"), so trophy counts stay permanent and bounded by
 *  kinds x departments x divisions. Records, best finishes and recent results may keep a
 *  removed id (shown as a former team). Deterministic and idempotent. */
export function pruneDissolved(ls: LeagueState, cfg: LeagueConfig) {
  const gone = ls.teams.filter(t => t.x !== undefined);
  if (gone.length <= cfg.dissolvedKeep) return;
  gone.sort((a, b) => b.x! - a.x! || b.id - a.id);
  const drop = new Set(gone.slice(cfg.dissolvedKeep).map(t => t.id));
  ls.teams = ls.teams.filter(t => !drop.has(t.id));
  const tro = ls.arc.tro;
  ls.arc.tro = [];
  for (const c of tro) {
    if (!drop.has(c[0])) { ls.arc.tro.push(c); continue; }
    const x = ls.arc.tro.find(o => o[0] === 0 && o[1] === c[1] && o[2] === c[2] && o[3] === c[3]);
    if (x) { x[4] += c[4]; x[5] = Math.min(x[5], c[5]); x[6] = Math.max(x[6], c[6]); }
    else ls.arc.tro.push([0, c[1], c[2], c[3], c[4], c[5], c[6]]);
  }
}

/** Mirrors Senior (canonical in g.league) into the history book once per finished season. */
export function syncSenior(g: Game, ls: LeagueState, cfg: LeagueConfig) {
  const t = activeTeam(ls, 4, 0);
  if (!t) return;
  t.div = g.league.division;
  t.best = Math.min(t.best, g.league.best, g.league.division);
  const fresh = g.league.history.filter(h => h.season > ls.sen).sort((a, b) => a.season - b.season);
  for (const h of fresh) {
    const flags = (h.position === 1 ? SEASON_FLAGS.champion : 0) | (h.promoted ? SEASON_FLAGS.promoted : 0)
      | (h.relegated ? SEASON_FLAGS.relegated : 0) | SEASON_FLAGS.noResults;
    pushSeason(t, [h.season, h.division, h.position, 0, 0, 0, 0, 0, flags], cfg);
    if (h.position === 1) { t.ttl[0]++; addTrophy(ls.arc, t.id, TROPHY_KIND.title, 4, h.division, h.season); }
    if (h.promoted) { t.ttl[1]++; addTrophy(ls.arc, t.id, TROPHY_KIND.promotion, 4, h.division, h.season); }
    if (h.relegated) t.ttl[2]++;
    noteBestFinish(ls.arc, 4, h.division, h.position, h.season, t.id);
    ls.sen = h.season;
  }
}

// ---------------------------------------------------------------------------
// Allocation (best first, automatic: nothing to select, nothing to manipulate)
// ---------------------------------------------------------------------------
/** League order of a department: registered teams by division (then id), then the rest by id. */
export function leagueOrder(ls: LeagueState, d: number, registered = registeredIds(ls)): ClubTeam[] {
  const all = activeTeams(ls, d);
  const reg = all.filter(t => registered.has(t.id)).sort((a, b) => a.div - b.div || a.id - b.id);
  const rest = all.filter(t => !registered.has(t.id)).sort((a, b) => a.id - b.id);
  return [...reg, ...rest];
}

export const deptPlayers = (g: Game, d: number) =>
  g.players.filter(p => p.department === d).sort((a, b) => b.level - a.level || a.id - b.id);

/** Deals the department's players to the teams in `order` (best players first), at most
 *  `teamSize` each. Players beyond these rosters form development groups (no matches).
 *  - 'best-first' (default): each team in turn takes up to teamSize of the best remaining
 *    players. The highest team always gets the best players, so only the lowest team of a
 *    department can be short of its format.
 *  - 'format-first' (R3, provisional): every team first takes `format` players in order, then
 *    the benches fill in the same order. More teams can field their format. */
export function allocate(g: Game, d: number, order: readonly ClubTeam[], mode: LeagueConfig['allocation'] = 'best-first', format = 0): Map<number, Player[]> {
  const players = deptPlayers(g, d);
  const size = Math.max(1, Math.min(d === 4 ? 25 : Infinity, g.config.teamSize[d] ?? 1));
  const out = new Map<number, Player[]>();
  let k = 0;
  if (mode === 'format-first' && format > 0) {
    const first = Math.min(format, size);
    for (const t of order) { const r = players.slice(k, k + first); k += r.length; out.set(t.id, r); }
    for (const t of order) { const r = out.get(t.id)!, add = players.slice(k, k + size - r.length); k += add.length; r.push(...add); }
    return out;
  }
  for (const t of order) {
    const roster = players.slice(k, k + size);
    k += roster.length;
    out.set(t.id, roster);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Fictitious opponents
// ---------------------------------------------------------------------------
export function poolStrength(cfg: LeagueConfig, seed: number, d: number, div: number, idx: number, season: number) {
  return ladder(cfg, d, div) * poolClubFactor(seed, idx, cfg.opponentSpread)
    * (0.92 + 0.16 * unit(hashInts(seed, RNG.clubSeason, d, idx, season)));
}

// ---------------------------------------------------------------------------
// Season start: registration and groups
// ---------------------------------------------------------------------------
/** Pool clubs that move with a club team into its next group ("light continuity"). */
export type Carry = Map<number, number[]>;

function buildGroup(ls: LeagueState, cfg: LeagueConfig, d: number, div: number, grp: number, t: ClubTeam, carry: number[], used: Set<number>): DivState {
  const n = cfg.teamsPerGroup, season = ls.cal.season, total = poolSize(ls.pv);
  const m = [t.id];
  for (const idx of carry) {
    if (m.length >= n) break;
    if (used.has(idx) || idx >= total) continue;
    used.add(idx); m.push(-(idx + 1));
  }
  const need = n - m.length;
  if (need > 0) {
    const key = (idx: number) => hashInts(ls.seed, RNG.fill, d, div, grp, season, idx);
    const all = Array.from({ length: total }, (_, i) => i).sort((a, b) => key(a) - key(b) || a - b);
    const inGroup = new Set(m);
    const fresh = all.filter(i => !used.has(i));
    // A very large club can exhaust the pool within one league; clubs may then repeat
    // across groups (never within one group).
    const picks = [...fresh, ...all.filter(i => used.has(i))].filter(i => !inGroup.has(-(i + 1))).slice(0, need);
    for (const idx of picks) { used.add(idx); m.push(-(idx + 1)); }
  }
  const r = stream(hashInts(ls.seed, RNG.memberOrder, d, div, grp, season));
  for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
  return { d, div, grp, m, r: new Array(m.length * 5).fill(0) };
}

/**
 * Registers teams for the new season and builds its groups (G5, G7, own teams never meet).
 *  - Teams registered last season stay registered if the best-first allocation still gives
 *    them their full format; otherwise they withdraw (no season full of 0-3) and re-enter
 *    later at the bottom.
 *  - Other teams register (in the bottom division) only here, only with full format, and
 *    only while the department is below maxLeagueTeamsPerDept.
 */
export function startSeason(g: Game, ls: LeagueState, cfg: LeagueConfig, prev: Set<number>, carry: Carry, allowNew = true) {
  const groups: DivState[] = [];
  for (let d = 0; d < YOUTH_DEPTS; d++) {
    const bottom = cfg.divisions[d];
    const active = activeTeams(ls, d);
    let regs = active.filter(t => prev.has(t.id)).sort((a, b) => a.div - b.div || a.id - b.id);
    const withdraw = (t: ClubTeam) => { t.div = bottom; };
    for (const t of regs.slice(cfg.maxLeagueTeamsPerDept)) withdraw(t);
    regs = regs.slice(0, cfg.maxLeagueTeamsPerDept);
    for (;;) {
      const rosters = allocate(g, d, regs, cfg.allocation, cfg.format[d]);
      const short = regs.filter(t => (rosters.get(t.id)?.length ?? 0) < cfg.format[d]);
      if (!short.length) break;
      for (const t of short) withdraw(t);
      regs = regs.filter(t => !short.includes(t));
    }
    if (allowNew) {
      for (const c of active.filter(t => !prev.has(t.id)).sort((a, b) => a.id - b.id)) {
        if (regs.length >= cfg.maxLeagueTeamsPerDept) break;
        const rosters = allocate(g, d, [...regs, c], cfg.allocation, cfg.format[d]);
        if ((rosters.get(c.id)?.length ?? 0) < cfg.format[d]) continue;
        c.div = bottom;
        regs.push(c);
      }
    }
    // Safety net (repaired or reconfigured saves): above the bottom, at most
    // maxClubTeamsPerDivision club teams per division; the bottom uses parallel groups.
    regs.sort((a, b) => a.div - b.div || a.id - b.id);
    const perDiv = new Map<number, number>();
    for (const t of regs) {
      if (!(t.div >= 1 && t.div <= bottom)) t.div = bottom;
      while (t.div < bottom && (perDiv.get(t.div) ?? 0) >= cfg.maxClubTeamsPerDivision) t.div++;
      perDiv.set(t.div, (perDiv.get(t.div) ?? 0) + 1);
    }
    const used = new Set<number>();
    const groupsInDiv = new Map<number, number>();
    for (const t of regs) {
      const grp = groupsInDiv.get(t.div) ?? 0;
      groupsInDiv.set(t.div, grp + 1);
      groups.push(buildGroup(ls, cfg, d, t.div, grp, t, carry.get(t.id) ?? [], used));
      t.best = Math.min(t.best, t.div);
    }
  }
  ls.divs = groups;
  ls.cal.round = 0;
}

// ---------------------------------------------------------------------------
// Fixtures and tables
// ---------------------------------------------------------------------------
/** Double round robin (circle method): [home, away] member indexes for `round`. */
export function pairings(n: number, round: number): [number, number][] {
  const half = n - 1, r = round % half, second = round >= half;
  const order = [0, ...Array.from({ length: half }, (_, i) => ((i + r) % half) + 1)];
  const out: [number, number][] = [];
  for (let i = 0; i < n / 2; i++) {
    const a = order[i], b = order[n - 1 - i];
    out.push(((r + i) % 2 === 0) !== second ? [a, b] : [b, a]);
  }
  return out;
}

export const rowOf = (D: DivState, i: number): Row5 => D.r.slice(i * 5, i * 5 + 5) as Row5;
export const points = (row: Row5) => row[0] * 3 + row[1];

export function memberName(ls: LeagueState, D: DivState, i: number, clubName: string) {
  const id = D.m[i];
  return id > 0 ? clubName : poolClubName(ls.seed, -id - 1);
}

/** Member indexes in table order: points, goal difference, goals for, name, member id. */
export function standings(ls: LeagueState, D: DivState, clubName: string): number[] {
  const idx = D.m.map((_, i) => i);
  const key = idx.map(i => ({ row: rowOf(D, i), name: memberName(ls, D, i, clubName) }));
  return idx.sort((a, b) => {
    const A = key[a].row, B = key[b].row;
    return points(B) - points(A) || (B[3] - B[4]) - (A[3] - A[4]) || B[3] - A[3] || byCode(key[a].name, key[b].name) || D.m[a] - D.m[b];
  });
}

function addRow(D: DivState, i: number, gf: number, ga: number) {
  const o = i * 5;
  if (gf > ga) D.r[o]++; else if (gf === ga) D.r[o + 1]++; else D.r[o + 2]++;
  D.r[o + 3] += gf; D.r[o + 4] += ga;
}

// ---------------------------------------------------------------------------
// Matchday
// ---------------------------------------------------------------------------
export type MatchdayContext = { inputs: StrengthInputs; strengthOf: Map<number, number | null>; rosters: Map<number, Player[]> };

/** Strength of every active youth team for this matchday (null = cannot field its format). */
export function matchdayContext(g: Game, ls: LeagueState, cfg: LeagueConfig): MatchdayContext {
  const inputs = strengthInputs(g);
  const registered = registeredIds(ls);
  const strengthOf = new Map<number, number | null>();
  const rosters = new Map<number, Player[]>();
  for (let d = 0; d < YOUTH_DEPTS; d++) {
    for (const [id, roster] of allocate(g, d, leagueOrder(ls, d, registered), cfg.allocation, cfg.format[d])) {
      rosters.set(id, roster);
      strengthOf.set(id, teamStrength(cfg, inputs, d, roster.map(p => p.level)));
    }
  }
  return { inputs, strengthOf, rosters };
}

/** Plays one shared matchday for every youth group, plus friendlies, IN PLACE on `ls`.
 *  Reads `g`, never writes it. */
export function playMatchdayInPlace(g: Game, ls: LeagueState, cfg: LeagueConfig) {
  syncTeams(g, ls, cfg);
  syncSenior(g, ls, cfg);
  const ctx = matchdayContext(g, ls, cfg);
  const teams = new Map(ls.teams.map(t => [t.id, t]));
  const { season, round } = ls.cal;
  const F = cfg.forfeitGoals;
  for (const D of ls.divs) {
    const n = D.m.length, base = cfg.goalBase[D.d];
    const strength = (i: number): number | null => {
      const id = D.m[i];
      return id > 0 ? ctx.strengthOf.get(id) ?? null : poolStrength(cfg, ls.seed, D.d, D.div, -id - 1, season);
    };
    pairings(n, round % (2 * (n - 1))).forEach(([h, a], mi) => {
      const hs = strength(h), as = strength(a);
      let hg: number, ag: number, hf = 0, af = 0;
      if (hs === null || as === null) {
        hg = hs === null ? 0 : F; ag = as === null ? 0 : F;
        if (hs === null && as === null) { hg = 0; ag = 0; }
        hf = hs === null ? RESULT_FLAGS.forfeitLoss : RESULT_FLAGS.walkoverWin;
        af = as === null ? RESULT_FLAGS.forfeitLoss : RESULT_FLAGS.walkoverWin;
      } else {
        const rng = stream(hashInts(ls.seed, RNG.match, D.d, D.div, D.grp, season, round, mi));
        hg = poisson(rng, expectedGoals(base, hs * cfg.homeAdvantage, as));
        ag = poisson(rng, expectedGoals(base, as, hs * cfg.homeAdvantage));
      }
      // A double walkover is a 0-3 defeat for both sides in the table.
      const both = hs === null && as === null;
      addRow(D, h, hg, both ? F : ag);
      addRow(D, a, ag, both ? F : hg);
      for (const [i, o, gf, ga, flags] of [[h, a, hg, both ? F : ag, hf | RESULT_FLAGS.home], [a, h, ag, both ? F : hg, af]] as const) {
        const id = D.m[i];
        if (id <= 0) continue;
        const t = teams.get(id);
        if (t) applyResult(ls, t, gf, ga, D.m[o], flags, cfg);
      }
    });
  }
  // Club milestones (Ø1, R3 §10.3): departments with a LADDER team (division >= 1) in play.
  const ladderDepts = new Set(ls.divs.filter(D => D.div >= 1 && D.d < YOUTH_DEPTS).map(D => D.d)).size;
  if (ladderDepts >= 2) reachMilestone(ls, 'two-leagues');
  if (ladderDepts >= YOUTH_DEPTS) reachMilestone(ls, 'four-leagues');
  if (cfg.friendlies) playFriendlies(ls, cfg, ctx);
  ls.cal.md++;
  ls.cal.round++;
  if (ls.cal.round >= rounds(cfg)) endSeason(g, ls, cfg);
}

/** Teams waiting for registration (and inside the department's league-team allowance) play a
 *  friendly against a bottom-division pool club: no table, no records, no reward. */
function playFriendlies(ls: LeagueState, cfg: LeagueConfig, ctx: MatchdayContext) {
  const registered = registeredIds(ls), total = poolSize(ls.pv), md = ls.cal.md;
  for (let d = 0; d < YOUTH_DEPTS; d++) {
    const regCount = activeTeams(ls, d).filter(t => registered.has(t.id)).length;
    const waiting = activeTeams(ls, d).filter(t => !registered.has(t.id)).sort((a, b) => a.id - b.id)
      .slice(0, Math.max(0, cfg.maxLeagueTeamsPerDept - regCount));
    for (const t of waiting) {
      const st = ctx.strengthOf.get(t.id) ?? null;
      if (st === null || total <= 0) continue;
      const idx = hashInts(ls.seed, RNG.friendlyOpponent, t.id, md) % total;
      // Prototype: a bottom-division club. friendlyStrength (R3): matched to the team itself.
      const os = cfg.friendlyStrength === null
        ? poolStrength(cfg, ls.seed, d, cfg.divisions[d], idx, ls.cal.season)
        : st * cfg.friendlyStrength * poolClubFactor(ls.seed, idx, cfg.opponentSpread);
      const rng = stream(hashInts(ls.seed, RNG.friendly, t.id, md));
      const home = md % 2 === 0;
      const a = home ? st * cfg.homeAdvantage : st, b = home ? os : os * cfg.homeAdvantage;
      const gf = poisson(rng, expectedGoals(cfg.goalBase[d], a, b));
      const ga = poisson(rng, expectedGoals(cfg.goalBase[d], b, a));
      t.fr[0]++;
      if (gf > ga) t.fr[1]++; else if (gf === ga) t.fr[2]++; else t.fr[3]++;
      reachMilestone(ls, 'first-match');
      pushRing(ls.recent, [md, t.id, gf, ga, -(idx + 1), RESULT_FLAGS.friendly | (home ? RESULT_FLAGS.home : 0)], cfg.recentResults);
    }
  }
}

// ---------------------------------------------------------------------------
// Season end
// ---------------------------------------------------------------------------
type Outcome = { t: ClubTeam; D: DivState; pos: number; row: Row5; origDir: number; dir: number; flags: number; mi: number };

/** Own teams never meet: above the bottom division a club has at most
 *  maxClubTeamsPerDivision teams per division. Teams that kept their division come first,
 *  then teams that came down, then teams that came up (lowest id breaks ties). A promoted
 *  team that does not fit stays down ("blocked"); anyone else moves one division further down. */
function resolveDivisionCaps(cfg: LeagueConfig, d: number, outs: Outcome[]) {
  const bottom = cfg.divisions[d];
  const rank = (o: Outcome) => (o.dir === 0 ? 0 : o.dir > 0 ? 1 : 2);
  for (let div = 1; div < bottom; div++) {
    const here = outs.filter(o => o.t.div === div).sort((a, b) => rank(a) - rank(b) || a.t.id - b.t.id);
    for (const o of here.slice(cfg.maxClubTeamsPerDivision)) {
      o.t.div = div + 1;
      if (o.dir < 0) { o.dir = 0; o.flags |= SEASON_FLAGS.blocked; }
      else { o.dir += 1; o.flags |= SEASON_FLAGS.movedDown; }
    }
  }
}

export function endSeason(g: Game, ls: LeagueState, cfg: LeagueConfig) {
  const season = ls.cal.season, clubName = g.club.name;
  const teams = new Map(ls.teams.map(t => [t.id, t]));
  const outs: Outcome[] = [];
  const poolNext = new Map<DivState, Map<number, number>>(); // group -> pool idx -> next division
  for (const D of ls.divs) {
    const n = D.m.length, bottom = cfg.divisions[D.d];
    const up = D.div === bottom ? cfg.promoteFromBottom : cfg.promote;
    const next = new Map<number, number>();
    standings(ls, D, clubName).forEach((i, k) => {
      const pos = k + 1, id = D.m[i];
      const dir = pos <= up && D.div > 1 ? -1 : pos > n - cfg.relegate && D.div < bottom ? 1 : 0;
      if (id < 0) { next.set(-id - 1, D.div + dir); return; }
      const t = teams.get(id);
      if (!t) return;
      t.div = D.div + dir;
      outs.push({ t, D, pos, row: rowOf(D, i), origDir: dir, dir, flags: 0, mi: i });
    });
    poolNext.set(D, next);
  }
  for (let d = 0; d < YOUTH_DEPTS; d++) resolveDivisionCaps(cfg, d, outs.filter(o => o.t.d === d));
  const carry: Carry = new Map();
  for (const o of outs) {
    const { t, D, pos, row } = o;
    let flags = o.flags;
    if (pos === 1) {
      flags |= SEASON_FLAGS.champion;
      t.ttl[0]++;
      addTrophy(ls.arc, t.id, TROPHY_KIND.title, t.d, D.div, season);
      reachMilestone(ls, 'first-title');
      reachMilestone(ls, `title-d${t.d}`);
      if (D.div === 1) reachMilestone(ls, `champion-d${t.d}`);
    }
    if (o.dir < 0) {
      flags |= SEASON_FLAGS.promoted;
      t.ttl[1]++;
      addTrophy(ls.arc, t.id, TROPHY_KIND.promotion, t.d, D.div, season);
      reachMilestone(ls, 'first-promotion');
      if (t.div === 1) reachMilestone(ls, `div1-d${t.d}`);
    }
    if (o.origDir > 0) { flags |= SEASON_FLAGS.relegated; t.ttl[2]++; }
    pushSeason(t, [season, D.div, pos, row[0], row[1], row[2], row[3], row[4], flags] as TeamSeason, cfg);
    seasonRecords(ls, t, row, season);
    noteBestFinish(ls.arc, t.d, D.div, pos, season, t.id);
    t.best = Math.min(t.best, t.div);
    const moving = [...(poolNext.get(D) ?? new Map<number, number>()).entries()].filter(([, div]) => div === t.div).map(([idx]) => idx);
    carry.set(t.id, moving);
  }
  const prev = new Set(outs.map(o => o.t.id));
  ls.arc.seasons++;
  ls.cal.season++;
  ls.cal.round = 0;
  startSeason(g, ls, cfg, prev, carry);
}

// ---------------------------------------------------------------------------
// Creation
// ---------------------------------------------------------------------------
/** A new league system. `migrated` = first load of a save written before the league
 *  existed (team slots get cm = -1). Season 1 starts now; the first matchday is due one
 *  matchday period of ACTIVE time later (5 active minutes by default). */
export function createLeague(g: Game, period: number, cfg: LeagueConfig, migrated: boolean): LeagueState {
  const ls: LeagueState = {
    rev: LS_REV,
    seed: leagueSeed(g),
    pv: CURRENT_POOL_VERSION,
    cal: { season: 1, round: 0, md: 0, next: (Number.isFinite(g.activeSeconds) ? g.activeSeconds : 0) + period },
    nextTeamId: 1,
    teams: [], divs: [], recent: [],
    rec: Array.from({ length: YOUTH_DEPTS }, emptyRecords),
    arc: emptyArchive(), ms: {}, sen: 0,
  };
  syncTeams(g, ls, cfg, migrated);
  startSeason(g, ls, cfg, new Set(), new Map(), cfg.registerAtLeagueStart);
  syncSenior(g, ls, cfg);
  return ls;
}
