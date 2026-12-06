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
import { LEAGUE_NAMES, YOUTH_DEPTS, divisionCap, rounds, type LeagueConfig } from './config';
import { closeScorerSeason, creditMatch, reconcileCareers, retireMissing, scorerKey, seniorScorerKey, syncCareers, teamOfPlayers } from './careers';
import { hashInts, poisson, RNG, stream, unit } from './rng';
import { expectedGoals, ladder, strengthInputs, teamStrength, type StrengthInputs } from './strength';
import {
  LS_REV, PLAYOFF_HOW, RESULT_FLAGS, SEASON_EVENT, SEASON_FLAGS, TROPHY_KIND,
  type ClubTeam, type DivState, type LeagueState, type Row5, type TeamSeason,
} from './types';

const byCode = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
/** Deep copy of plain JSON data (no undefined values, no cycles): same result as a JSON
 *  round trip, about 3x faster on the league state (it is copied once per matchday). */
function copyJson<T>(v: T): T {
  if (Array.isArray(v)) {
    const out = new Array(v.length);
    for (let i = 0; i < v.length; i++) { const x = v[i]; out[i] = x !== null && typeof x === 'object' ? copyJson(x) : x; }
    return out as T;
  }
  const out: Record<string, unknown> = {};
  for (const k in v as Record<string, unknown>) {
    const x = (v as Record<string, unknown>)[k];
    if (x === undefined) continue;
    out[k] = x !== null && typeof x === 'object' ? copyJson(x) : x;
  }
  return out as T;
}
export const cloneLeague = (ls: LeagueState): LeagueState => copyJson(ls);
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
/** 'dev' = Development League tier (D, E, ... by default), 'ladder' = the normal divisions. */
export const tierOf = (t: ClubTeam): 'ladder' | 'dev' => (t.t === 1 ? 'dev' : 'ladder');

function newTeam(ls: LeagueState, d: number, s: number, div: number, cm: number, cfg: LeagueConfig): ClubTeam {
  const t: ClubTeam = {
    id: ls.nextTeamId++, d, s, c: ls.cal.season, cm, div, best: div, form: '',
    tot: zero5(), fo: [0, 0], stk: [0, 0, 0, 0], ttl: [0, 0, 0], fr: [0, 0, 0, 0], hist: [], top: [],
  };
  // Tier by slot until the next season start decides (A-C ladder, D+ Development).
  if (d < YOUTH_DEPTS && s >= cfg.maxLeagueTeamsPerDept) { t.t = 1; t.div = 0; }
  ls.teams.push(t);
  return t;
}

/** Season events ring (blocked promotions, tier changes, letters): shown honestly by the UI. */
export function seasonEvent(ls: LeagueState, cfg: LeagueConfig, kind: number, t: ClubTeam, a: number, b: number, season = ls.cal.season) {
  pushRing(ls.sev ?? (ls.sev = []), [season, kind, t.id, t.d, a, b], cfg.seasonEvents);
}

/** Moves a team between tiers. Ladder teams re-enter at the bottom division. */
function setTier(ls: LeagueState, t: ClubTeam, ladder: boolean, cfg: LeagueConfig, partner = 0) {
  if (ladder && t.t === 1) {
    delete t.t; t.div = cfg.divisions[t.d];
    seasonEvent(ls, cfg, SEASON_EVENT.toLadder, t, t.div, partner);
  } else if (!ladder && t.t !== 1) {
    t.t = 1; t.div = 0;
    seasonEvent(ls, cfg, SEASON_EVENT.toDevelopment, t, 0, partner);
  }
}

/** Letters follow the standing (owner, A2): at every season start the department's teams are
 *  re-lettered: ladder teams by division (within one division they keep last season's
 *  order, R3b: less letter flicker), then waiting ladder teams, then Development teams by
 *  age (id). Slots stay a permutation of 0..g.teams[d]-1; ids, names and histories never
 *  change. `prev` = the ladder teams that count as registered (their division orders them).
 *  `prevPos` is kept for callers; the order no longer depends on it. With `emit` false no
 *  season event is written (startSeason emits the net change once, see there). */
export function relabel(ls: LeagueState, d: number, cfg: LeagueConfig, prev: Set<number>, prevPos: Map<number, number>, emit = true) {
  void prevPos;
  const act = activeTeams(ls, d);
  const bySlot = (a: ClubTeam, b: ClubTeam) => a.s - b.s || a.id - b.id;
  const order = [
    ...act.filter(t => t.t !== 1 && prev.has(t.id)).sort((a, b) => a.div - b.div || a.s - b.s || a.id - b.id),
    ...act.filter(t => t.t !== 1 && !prev.has(t.id)).sort(bySlot),
    ...act.filter(t => t.t === 1).sort((a, b) => a.id - b.id),
  ];
  order.forEach((t, i) => {
    if (t.s === i) return;
    if (emit) seasonEvent(ls, cfg, SEASON_EVENT.relabel, t, t.s, i);
    t.s = i;
  });
}

/** Season-start tiers of department d: maxLeagueTeamsPerDept ladder teams, the rest
 *  Development teams. Current ladder teams keep their place (a Ladder Playoff result
 *  persists); free places go to the lowest slots (after relabel: the oldest Development
 *  teams). Never limits the number of teams. */
export function assignTiers(ls: LeagueState, d: number, cfg: LeagueConfig) {
  const act = activeTeams(ls, d).sort((a, b) => a.s - b.s || a.id - b.id);
  const cap = cfg.maxLeagueTeamsPerDept;
  const ladder = new Set<ClubTeam>();
  for (const t of act) if (t.t !== 1 && ladder.size < cap) ladder.add(t);
  for (const t of act) if (ladder.size < cap) ladder.add(t);
  for (const t of act) setTier(ls, t, ladder.has(t), cfg);
}

/** One active team per team slot (department, index). New slots get new ids (never re-used),
 *  vanished slots are dissolved (kept for history). Idempotent. */
export function syncTeams(g: Game, ls: LeagueState, cfg: LeagueConfig, initial = false) {
  for (let d = 0; d < 5; d++) {
    const slots = Math.max(0, g.teams[d] ?? 0);
    for (let s = 0; s < slots; s++) {
      if (activeTeam(ls, d, s)) continue;
      const div = d === 4 ? g.league.division : cfg.divisions[d];
      newTeam(ls, d, s, div, initial ? -1 : ls.cal.md, cfg);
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
    closeScorerSeason(ls, 4, h.season, cfg);
    ls.sen = h.season;
  }
}

// ---------------------------------------------------------------------------
// Allocation (best first, automatic: nothing to select, nothing to manipulate)
// ---------------------------------------------------------------------------
/** League order of a department (who gets players first): registered ladder teams by
 *  division (then id), registered Development teams by slot, then waiting ladder teams and
 *  waiting Development teams by slot. Teams in a competition are served before teams that
 *  only play friendlies, so a new slot never causes walkovers. */
export function leagueOrder(ls: LeagueState, d: number, registered = registeredIds(ls)): ClubTeam[] {
  const all = activeTeams(ls, d);
  const bySlot = (a: ClubTeam, b: ClubTeam) => a.s - b.s || a.id - b.id;
  const reg = all.filter(t => registered.has(t.id));
  const wait = all.filter(t => !registered.has(t.id));
  return [
    ...reg.filter(t => t.t !== 1).sort((a, b) => a.div - b.div || a.id - b.id),
    ...reg.filter(t => t.t === 1).sort(bySlot),
    ...wait.filter(t => t.t !== 1).sort(bySlot),
    ...wait.filter(t => t.t === 1).sort(bySlot),
  ];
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
const seasonForm = (seed: number, d: number, idx: number, season: number) => 0.92 + 0.16 * unit(hashInts(seed, RNG.clubSeason, d, idx, season));

/** A pool club's strength in a LADDER division. */
export function poolStrength(cfg: LeagueConfig, seed: number, d: number, div: number, idx: number, season: number) {
  return ladder(cfg, d, div) * poolClubFactor(seed, idx, cfg.opponentSpread) * seasonForm(seed, d, idx, season);
}

/** A pool club's strength in group D: ladder groups by division, Development groups matched
 *  to the club team's strength at season start (D.ref / 1000 x devMatch). */
export function groupPoolStrength(cfg: LeagueConfig, seed: number, D: DivState, idx: number, season: number) {
  if (D.div !== 0) return poolStrength(cfg, seed, D.d, D.div, idx, season);
  return ((D.ref ?? 1000) / 1000) * cfg.devMatch * poolClubFactor(seed, idx, cfg.opponentSpread) * seasonForm(seed, D.d, idx, season);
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
    const keys = Array.from({ length: total }, (_, idx) => hashInts(ls.seed, RNG.fill, d, div, grp, season, idx));
    const all = Array.from({ length: total }, (_, i) => i).sort((a, b) => keys[a] - keys[b] || a - b);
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
 * Every team that can field its format plays; there is no cap on the number of teams.
 *  - Tiers first (assignTiers): ladder teams (A-C) and Development teams (D+).
 *  - Ladder teams registered last season stay registered if the allocation still gives them
 *    their full format; otherwise they withdraw (no season full of 0-3) and re-enter later at
 *    the bottom. Other ladder teams register in the bottom division, only here, only with
 *    full format.
 *  - Development teams register (again) every season with full format: each gets its own
 *    6-team group with opponents matched to its strength now (DivState.ref).
 *  Development teams reach the ladder through the Ladder Playoff at season end (endSeason).
 */
export function startSeason(g: Game, ls: LeagueState, cfg: LeagueConfig, prev: Set<number>, carry: Carry, allowNew = true, prevPos: Map<number, number> = new Map()) {
  const groups: DivState[] = [];
  const inputs = strengthInputs(g);
  for (let d = 0; d < YOUTH_DEPTS; d++) {
    const bottom = cfg.divisions[d], F = cfg.format[d];
    // Letters are settled twice, events once (QA L3): a provisional pass orders the slots
    // assignTiers reads (free ladder places go to the oldest Development teams), the final
    // pass below runs after withdrawals and registration, so a team that withdrew is a
    // WAITING ladder team and never keeps a letter ahead of a registered team.
    const slotBefore = new Map(activeTeams(ls, d).map(t => [t.id, t.s]));
    relabel(ls, d, cfg, prev, prevPos, false);
    assignTiers(ls, d, cfg);
    const active = activeTeams(ls, d);
    const bySlot = (a: ClubTeam, b: ClubTeam) => a.s - b.s || a.id - b.id;
    const fields = (order: ClubTeam[]) => {
      const rosters = allocate(g, d, order, cfg.allocation, F);
      return (t: ClubTeam) => (rosters.get(t.id)?.length ?? 0) >= F;
    };
    let regs = active.filter(t => t.t !== 1 && prev.has(t.id)).sort((a, b) => a.div - b.div || a.id - b.id);
    for (;;) {
      const ok = fields(regs);
      const short = regs.filter(t => !ok(t));
      if (!short.length) break;
      for (const t of short) { seasonEvent(ls, cfg, SEASON_EVENT.withdrew, t, t.div, 0); t.div = bottom; }
      regs = regs.filter(t => !short.includes(t));
    }
    if (allowNew) {
      for (const c of active.filter(t => t.t !== 1 && !prev.has(t.id)).sort(bySlot)) {
        if (!fields([...regs, c])(c)) continue;
        c.div = bottom;
        regs.push(c);
      }
    }
    let devs = cfg.developmentLeague ? active.filter(t => t.t === 1 && (allowNew || prev.has(t.id))).sort(bySlot) : [];
    const dropShortDevs = () => {
      const ok = fields([...regs, ...devs]);
      for (const t of devs) if (!ok(t) && prev.has(t.id)) seasonEvent(ls, cfg, SEASON_EVENT.withdrew, t, 0, 0);
      devs = devs.filter(ok);
    };
    dropShortDevs();
    const strengths = () => {
      const rosters = allocate(g, d, [...regs, ...devs], cfg.allocation, F);
      return (t: ClubTeam) => teamStrength(cfg, inputs, d, (rosters.get(t.id) ?? []).map(p => p.level)) ?? 0;
    };
    // Own teams never meet: at most divisionCap own teams per division (parallel groups);
    // the bottom division is unlimited.
    regs.sort((a, b) => a.div - b.div || a.id - b.id);
    const perDiv = new Map<number, number>();
    for (const t of regs) {
      if (!(t.div >= 1 && t.div <= bottom)) t.div = bottom;
      while (t.div < bottom && (perDiv.get(t.div) ?? 0) >= divisionCap(cfg, d, t.div)) t.div++;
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
    const st = strengths();
    devs.forEach((t, grp) => {
      const D = buildGroup(ls, cfg, d, 0, grp, t, [], used);
      D.ref = Math.max(1, Math.round(st(t) * 1000));
      groups.push(D);
    });
    // Final letters: registered ladder teams by their division this season, then waiting
    // ladder teams (incl. withdrawn ones), then Development teams. One event per net change.
    relabel(ls, d, cfg, new Set(regs.map(t => t.id)), prevPos, false);
    for (const t of activeTeams(ls, d).sort((a, b) => a.s - b.s)) {
      const was = slotBefore.get(t.id);
      if (was !== undefined && was !== t.s) seasonEvent(ls, cfg, SEASON_EVENT.relabel, t, was, t.s);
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
/** `xi` (B1/B1b, A-FIX-22, flag fix.lastMatchCredit): the senior starting XI taken by the engine
 *  right before the match was played. Volatile, never saved. Without it (RC behaviour) the XI is
 *  read after the match, when retirements and departures have already happened. */
export type SeniorMatch = { id: number; gf: number; season: number; xi?: readonly Player[] };

export function playMatchdayInPlace(g: Game, ls: LeagueState, cfg: LeagueConfig, senior?: SeniorMatch) {
  syncTeams(g, ls, cfg);
  const ctx = matchdayContext(g, ls, cfg);
  const seniorTeam = activeTeam(ls, 4, 0);
  const teamOf = teamOfPlayers(ctx.rosters, seniorTeam, g);
  if (senior?.xi) {
    // B1/B1b order: add careers -> credit the XI that played -> close the senior season (top
    // scorer) -> only then move departed players to the alumni. Only ls.car/alu/tsc differ.
    syncCareers(g, ls, cfg, teamOf);
    const careers = new Map((ls.car ?? []).map(c => [c.id, c]));
    if (seniorTeam) creditMatch(g, ls, careers, senior.xi, senior.gf, seniorScorerKey(ls.seed, senior.id), seniorTeam.id, true, senior.season);
    syncSenior(g, ls, cfg);
    retireMissing(g, ls, cfg);
  } else {
    reconcileCareers(g, ls, cfg, teamOf);
    const careers = new Map((ls.car ?? []).map(c => [c.id, c]));
    // Senior apps/goals from the Senior match just played (score from g.league; scorers drawn
    // with the league RNG, so g.rng and the engine stay untouched). Before syncSenior, so a
    // season-ending match counts for that season's top scorer.
    if (senior && seniorTeam) creditMatch(g, ls, careers, deptPlayers(g, 4).slice(0, 11), senior.gf, seniorScorerKey(ls.seed, senior.id), seniorTeam.id, true, senior.season);
    syncSenior(g, ls, cfg);
  }
  const careers = new Map((ls.car ?? []).map(c => [c.id, c]));
  const teams = new Map(ls.teams.map(t => [t.id, t]));
  const { season, round } = ls.cal;
  const F = cfg.forfeitGoals;
  for (const D of ls.divs) {
    const n = D.m.length, base = cfg.goalBase[D.d];
    const strength = (i: number): number | null => {
      const id = D.m[i];
      return id > 0 ? ctx.strengthOf.get(id) ?? null : groupPoolStrength(cfg, ls.seed, D, -id - 1, season);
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
        if (!t) continue;
        applyResult(ls, t, gf, ga, D.m[o], flags, cfg);
        if (!(flags & (RESULT_FLAGS.forfeitLoss | RESULT_FLAGS.walkoverWin))) {
          const starters = (ctx.rosters.get(id) ?? []).slice(0, cfg.format[D.d]);
          creditMatch(g, ls, careers, starters, gf, scorerKey(ls.seed, id, ls.cal.md), id, D.div >= 1);
        }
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

/** Every team waiting for registration that can field its format plays a friendly against a
 *  named pool club: no table, no records, no reward, no ads. Development-tier friendlies are
 *  counted on the team only (not in `recent`). */
function playFriendlies(ls: LeagueState, cfg: LeagueConfig, ctx: MatchdayContext) {
  const registered = registeredIds(ls), total = poolSize(ls.pv), md = ls.cal.md;
  for (let d = 0; d < YOUTH_DEPTS; d++) {
    const waiting = activeTeams(ls, d).filter(t => !registered.has(t.id)).sort((a, b) => a.id - b.id);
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
      if (t.t !== 1) pushRing(ls.recent, [md, t.id, gf, ga, -(idx + 1), RESULT_FLAGS.friendly | (home ? RESULT_FLAGS.home : 0)], cfg.recentResults);
    }
  }
}

// ---------------------------------------------------------------------------
// Season end
// ---------------------------------------------------------------------------
type Outcome = { t: ClubTeam; D: DivState; pos: number; row: Row5; origDir: number; dir: number; flags: number; mi: number; by?: number; earned?: number };

/** Own teams never meet; above the bottom division a club has at most divisionCap()
 *  teams per division (config: Division 1 / other divisions). Who holds a capped place:
 *   - capPriority 'merit' (default, owner): teams that came UP first (they earned it), then
 *     teams that kept the division, then teams that came down; ties by league position,
 *     points, letter, id. The sibling that only stayed yields and moves one division down.
 *   - 'letter': kept first, then came down, then came up (lowest id breaks ties).
 *  A promoted team that does not fit stays down ("blocked": only when two own teams both
 *  earn the same place under 'merit'); anyone else moves one division further down. */
function resolveDivisionCaps(cfg: LeagueConfig, d: number, outs: Outcome[]) {
  const bottom = cfg.divisions[d];
  const merit = cfg.capPriority === 'merit';
  const rank = (o: Outcome) => (merit ? (o.dir < 0 ? 0 : o.dir === 0 ? 1 : 2) : (o.dir === 0 ? 0 : o.dir > 0 ? 1 : 2));
  const tie = (a: Outcome, b: Outcome) => (merit ? a.pos - b.pos || points(b.row) - points(a.row) || a.t.s - b.t.s : 0) || a.t.id - b.t.id;
  for (let div = 1; div < bottom; div++) {
    const here = outs.filter(o => o.t.div === div).sort((a, b) => rank(a) - rank(b) || tie(a, b));
    const cap = divisionCap(cfg, d, div);
    for (const o of here.slice(cap)) {
      o.by = here[0].t.id; o.earned = div;
      o.t.div = div + 1;
      if (o.dir < 0) { o.dir = 0; o.flags |= SEASON_FLAGS.blocked; }
      else { o.dir += 1; o.flags |= SEASON_FLAGS.movedDown; }
    }
  }
}

/** Season-end move of table position `pos` in ladder group D: -1 promoted, +1 relegated,
 *  0 stays (before divisionCap resolution). */
function seasonDir(cfg: LeagueConfig, D: DivState, pos: number): number {
  const n = D.m.length, bottom = cfg.divisions[D.d];
  const up = D.div === bottom ? cfg.promoteFromBottom : cfg.promote;
  return pos <= up && D.div > 1 ? -1 : pos > n - cfg.relegate && D.div < bottom ? 1 : 0;
}

/** Own ladder teams of department d with the division they will hold after this season's
 *  promotion, relegation and divisionCap resolution if the season ended on the current
 *  tables (pure: endSeason's own rules on copies, nothing in `ls` changes). */
export function projectedLadder(ls: LeagueState, cfg: LeagueConfig, d: number, clubName: string): PlayoffHolder[] {
  const teams = new Map(ls.teams.map(t => [t.id, t]));
  const outs: Outcome[] = [];
  for (const D of ls.divs) {
    if (D.d !== d || D.div === 0) continue;
    standings(ls, D, clubName).forEach((i, k) => {
      const t = D.m[i] > 0 ? teams.get(D.m[i]) : undefined;
      if (!t) return;
      const pos = k + 1, dir = seasonDir(cfg, D, pos);
      outs.push({ t: { ...t, div: D.div + dir }, D, pos, row: rowOf(D, i), origDir: dir, dir, flags: 0, mi: i });
    });
  }
  resolveDivisionCaps(cfg, d, outs);
  return outs.map(o => ({ t: o.t, pos: o.pos }));
}

export function endSeason(g: Game, ls: LeagueState, cfg: LeagueConfig) {
  const season = ls.cal.season, clubName = g.club.name;
  const teams = new Map(ls.teams.map(t => [t.id, t]));
  const outs: Outcome[] = [];
  const poolNext = new Map<DivState, Map<number, number>>(); // group -> pool idx -> next division
  const prev = new Set<number>();
  const devWinners: DevWinner[] = [];
  for (const D of ls.divs) {
    if (D.div === 0) {
      const w = endDevelopmentGroup(ls, D, teams, clubName, season, cfg, prev);
      if (w) devWinners.push(w);
      continue;
    }
    const next = new Map<number, number>();
    standings(ls, D, clubName).forEach((i, k) => {
      const pos = k + 1, id = D.m[i];
      const dir = seasonDir(cfg, D, pos);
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
    if (flags & SEASON_FLAGS.blocked) seasonEvent(ls, cfg, SEASON_EVENT.blocked, t, o.earned ?? 0, o.by ?? 0, season);
    if (flags & SEASON_FLAGS.movedDown) seasonEvent(ls, cfg, SEASON_EVENT.movedDown, t, t.div, o.by ?? 0, season);
    pushSeason(t, [season, D.div, pos, row[0], row[1], row[2], row[3], row[4], flags] as TeamSeason, cfg);
    seasonRecords(ls, t, row, season);
    noteBestFinish(ls.arc, t.d, D.div, pos, season, t.id);
    t.best = Math.min(t.best, t.div);
    const moving = [...(poolNext.get(D) ?? new Map<number, number>()).entries()].filter(([, div]) => div === t.div).map(([idx]) => idx);
    carry.set(t.id, moving);
  }
  for (const o of outs) prev.add(o.t.id);
  const prevPos = new Map(outs.map(o => [o.t.id, o.pos]));
  if (cfg.devSwap === 'playoff') {
    for (let d = 0; d < YOUTH_DEPTS; d++) ladderPlayoff(g, ls, cfg, d, outs.filter(o => o.t.d === d), devWinners.filter(w => w.t.d === d), carry, prevPos);
  }
  for (let d = 0; d < YOUTH_DEPTS; d++) closeScorerSeason(ls, d, season, cfg);
  ls.arc.seasons++;
  ls.cal.season++;
  ls.cal.round = 0;
  startSeason(g, ls, cfg, prev, carry, true, prevPos);
}

type DevWinner = { t: ClubTeam; row: Row5; ref: number };

// Ladder Playoff selection: the ONE source of the rules, used by core ladderPlayoff at season
// end and by the "if the season ended now" forecast (views.ladderPlayoffView).
/** A Development group winner (its table row; ref = the group's strength reference). */
export type PlayoffChallenger = { t: Pick<ClubTeam, 'id' | 't' | 'c' | 'cd' | 'x'>; row: Row5; ref: number };
/** A ladder team; t.div = its division AFTER the season-end moves (see projectedLadder). */
export type PlayoffHolder = { t: Pick<ClubTeam, 'id' | 'div'>; pos: number };
/** Challenger: the best eligible Development group winner by points, goal difference, goals
 *  for, strength reference, lowest id. */
export function pickChallenger<W extends PlayoffChallenger>(winners: readonly W[], season: number): W | undefined {
  const pts = (r: Row5) => r[0] * 3 + r[1];
  return winners.filter(w => playoffEligible(w.t, season) && w.t.x === undefined)
    .sort((a, b) => pts(b.row) - pts(a.row) || (b.row[3] - b.row[4]) - (a.row[3] - a.row[4]) || b.row[3] - a.row[3] || b.ref - a.ref || a.t.id - b.t.id)[0];
}
/** Holder: the lowest-placed ladder team, i.e. the lowest division after the season-end
 *  moves, then the worst table position, then the highest id. */
export function pickHolder<H extends PlayoffHolder>(outs: readonly H[]): H | undefined {
  return [...outs].sort((a, b) => b.t.div - a.t.div || b.pos - a.pos || b.t.id - a.t.id)[0];
}

/** Development group: no promotion/relegation, no trophy cabinet, no records, no
 *  milestones. The winner gets a group win (team counter, season flag, archive line) and is
 *  returned (Ladder Playoff candidate). */
function endDevelopmentGroup(ls: LeagueState, D: DivState, teams: Map<number, ClubTeam>, clubName: string, season: number, cfg: LeagueConfig, prev: Set<number>): DevWinner | undefined {
  let winner: DevWinner | undefined;
  standings(ls, D, clubName).forEach((i, k) => {
    const t = D.m[i] > 0 ? teams.get(D.m[i]) : undefined;
    if (!t) return;
    const pos = k + 1, row = rowOf(D, i);
    let flags = 0;
    if (pos === 1) {
      flags |= SEASON_FLAGS.devGroupWin;
      t.dw = (t.dw ?? 0) + 1;
      addTrophy(ls.arc, t.id, TROPHY_KIND.devGroup, t.d, 0, season);
      winner = { t, row, ref: D.ref ?? 0 };
    }
    pushSeason(t, [season, 0, pos, row[0], row[1], row[2], row[3], row[4], flags] as TeamSeason, cfg);
    prev.add(t.id);
  });
  return winner;
}

/** Whether a Development team may play the Ladder Playoff at the end of `season`: not in its
 *  first season (created this season) and not in cooldown after losing its ladder place. */
export const playoffEligible = (t: Pick<ClubTeam, 't' | 'c' | 'cd'>, season: number) => t.t === 1 && t.c < season && (t.cd ?? 0) < season;

/** Marks the newest history line of `t` for `season` with extra season flags. */
function flagSeason(t: ClubTeam, season: number, flags: number) {
  const h = t.hist[t.hist.length - 1];
  if (h && h[0] === season) h[8] |= flags;
}

/**
 * Ladder Playoff (owner-approved, R3b): at season end the best eligible Development group
 * winner of department d plays the club's lowest-placed ladder team once, on neutral ground.
 * A draw is decided on penalties (50 %). A side that cannot field its format loses on a
 * walkover; if NEITHER can, nothing is played and the holder keeps its place (PLAYOFF_HOW).
 * Only when every ladder place is taken (otherwise assignTiers fills a free place anyway). The winner holds the ladder place next season
 * (devSwapPlace 'keep': in the division the ladder team earned); a ladder team that loses
 * drops to the Development League with a `devSwapCooldown`-season cooldown. The result is
 * stored in ls.po and as season events; it does not count in tables, totals or records.
 */
function ladderPlayoff(g: Game, ls: LeagueState, cfg: LeagueConfig, d: number, outs: Outcome[], winners: DevWinner[], carry: Carry, prevPos: Map<number, number>) {
  const season = ls.cal.season;
  const best = pickChallenger(winners, season);
  if (!best || !outs.length) return;
  if (activeTeams(ls, d).filter(t => t.t !== 1).length < cfg.maxLeagueTeamsPerDept) return;
  const ch = best.t;
  const hold = pickHolder(outs)!;
  const ho = hold.t;
  const ctx = matchdayContext(g, ls, cfg);
  const cs = ctx.strengthOf.get(ch.id) ?? null, hs = ctx.strengthOf.get(ho.id) ?? null;
  let cg: number, hg: number, how: number, chWins: boolean;
  if (cs === null && hs === null) {
    // Neither side can field its format: no match, no penalties, no coin toss. The holder
    // keeps its place because nobody took it (L2: honest "not played", never "0-0 on pens").
    cg = 0; hg = 0; how = PLAYOFF_HOW.noShow; chWins = false;
  } else if (cs === null || hs === null) {
    cg = cs === null ? 0 : cfg.forfeitGoals; hg = hs === null ? 0 : cfg.forfeitGoals;
    how = PLAYOFF_HOW.walkover; chWins = cs !== null;
  } else {
    const rng = stream(hashInts(ls.seed, RNG.playoff, d, season, 0));
    cg = poisson(rng, expectedGoals(cfg.goalBase[d], cs, hs));
    hg = poisson(rng, expectedGoals(cfg.goalBase[d], hs, cs));
    how = cg === hg ? PLAYOFF_HOW.penalties : PLAYOFF_HOW.played;
    chWins = cg > hg || (how === PLAYOFF_HOW.penalties && unit(hashInts(ls.seed, RNG.playoff, d, season, 1)) < 0.5);
  }
  pushRing(ls.po ?? (ls.po = []), [season, d, ch.id, ho.id, cg, hg, how, chWins ? ch.id : ho.id], cfg.playoffs);
  seasonEvent(ls, cfg, SEASON_EVENT.playoff, ch, how === PLAYOFF_HOW.noShow ? 2 : chWins ? 1 : 0, ho.id, season);
  if (!chWins) return;
  const div = cfg.devSwapPlace === 'keep' ? ho.div : cfg.divisions[d];
  delete ch.t; ch.div = div; ch.best = Math.min(ch.best, div);
  seasonEvent(ls, cfg, SEASON_EVENT.toLadder, ch, div, ho.id, season);
  ho.t = 1; ho.div = 0; ho.cd = season + cfg.devSwapCooldown;
  seasonEvent(ls, cfg, SEASON_EVENT.toDevelopment, ho, 0, ch.id, season);
  flagSeason(ch, season, SEASON_FLAGS.enteredLadder);
  flagSeason(ho, season, SEASON_FLAGS.droppedToDevelopment);
  carry.set(ch.id, cfg.devSwapPlace === 'keep' ? carry.get(ho.id) ?? [] : []);
  carry.delete(ho.id);
  prevPos.set(ch.id, hold.pos);
}

// ---------------------------------------------------------------------------
// Ambition (view model): what a team plays for this season. Derived, never stored.
// ---------------------------------------------------------------------------
export type TeamAmbition =
  | { key: 'field-a-side'; text: string }
  | { key: 'win-dev-group'; text: string }
  | { key: 'earn-ladder-place'; text: string }
  | { key: 'win-title'; text: string }
  | { key: 'stay-up'; text: string }
  | { key: 'promotion'; text: string }
  | { key: 'senior'; text: string };

/** Optional context for a standing-aware ambition: the team's current table position (youth)
 *  or the Senior league state (Senior lives in g.league, not in ls). */
export type AmbitionContext = { pos?: number | null; n?: number; senior?: { eligible: boolean; division: number } };

/** "Next ambition" (C2): the ONE source of the wording, used by every screen. */
export function teamAmbition(ls: LeagueState, t: ClubTeam, cfg: LeagueConfig, registered = registeredIds(ls), ctx: AmbitionContext = {}): TeamAmbition {
  if (t.d >= YOUTH_DEPTS) {
    const s = ctx.senior;
    if (!s) return { key: 'senior', text: 'Compete in the Professional League' };
    if (!s.eligible) return { key: 'senior', text: 'Field 11 Seniors to resume league football' };
    return { key: 'senior', text: s.division === 1 ? `Win the ${LEAGUE_NAMES[4]}` : `Finish 1st to reach Division ${s.division - 1}` };
  }
  if (!registered.has(t.id)) {
    return { key: 'field-a-side', text: t.t === 1 ? 'Field a full side to join the Development League next season' : 'Field a full side to join the league next season' };
  }
  if (t.t === 1) {
    if (cfg.devSwap !== 'playoff') return { key: 'win-dev-group', text: 'Win the Development group' };
    const season = ls.cal.season;
    return playoffEligible(t, season)
      ? { key: 'win-dev-group', text: 'Win the Development group to reach the Ladder Playoff' }
      : { key: 'win-dev-group', text: `Win the Development group (Ladder Playoff from season ${Math.max(t.c, t.cd ?? 0) + 1})` };
  }
  const pos = ctx.pos ?? null, n = ctx.n ?? cfg.teamsPerGroup;
  if (t.div <= 1) return { key: 'win-title', text: pos === 1 ? `Defend top spot to win the ${LEAGUE_NAMES[t.d]}` : `Win the ${LEAGUE_NAMES[t.d]}` };
  if (pos !== null && t.div < cfg.divisions[t.d] && pos > n - cfg.relegate) return { key: 'stay-up', text: `Climb out of the drop zone to stay in Division ${t.div}` };
  const up = t.div === cfg.divisions[t.d] ? cfg.promoteFromBottom : cfg.promote;
  return { key: 'promotion', text: up === 1 ? `Win the group to reach Division ${t.div - 1}` : `Finish in the top ${up} to reach Division ${t.div - 1}` };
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
    arc: emptyArchive(), ms: {}, sen: 0, car: [],
  };
  syncTeams(g, ls, cfg, migrated);
  startSeason(g, ls, cfg, new Set(), new Map(), cfg.registerAtLeagueStart);
  ls.sev = []; // letters and tiers at creation are the starting point, not events
  syncSenior(g, ls, cfg);
  reconcileCareers(g, ls, cfg, teamOfPlayers(matchdayContext(g, ls, cfg).rosters, activeTeam(ls, 4, 0), g), migrated);
  return ls;
}
