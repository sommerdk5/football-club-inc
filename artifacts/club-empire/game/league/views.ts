// View models for the youth league UI (L1-b). Pure functions over the game: no React, no
// React Native, so game/league-ui-data.check.ts covers them under plain Node.
//
// Performance rules (04-ux-ui.md §8):
//  - Everything here is O(teams + groups) per call (plus the players of one department where
//    a roster is needed). Nothing walks the history book except the team/trophy pages.
//  - Screens call these from a game selected with sameIgnoringTick, so they recompute only
//    when the league state (`ls`, replaced on matchdays only) or the squad changes, never on
//    the 1 s tick. Values the HUD needs every second go through memoBy (reference-keyed).
//  - Nothing here writes the game or `ls`.

import { DEPARTMENTS } from '../config';
import { canPromote, clubStrength, leagueEligibility, matchSeconds, nextOpponent, ordinal, sortTable, winChance, type Game, type Player } from '../engine';
import { poolClubColor, poolClubLabel } from './clubs';
import { LEAGUE_CONFIG, LEAGUE_NAMES, YOUTH_DEPTS, rounds, type LeagueConfig } from './config';
import { activeTeams, allocate, leagueOrder, pairings, points, poolStrength, registeredIds, rowOf, standings, teamAmbition, teamLetter } from './core';
import { careerTotals, isHomegrown, seasonTopScorer } from './careers';
import { hashInts, poisson, RNG, stream } from './rng';
import { expectedGoals, strengthInputs, teamStrength } from './strength';
import { LS_REV, RESULT_FLAGS, SEASON_EVENT, SEASON_FLAGS, TROPHY_KIND, type Career, type ClubTeam, type DivState, type LeagueState, type RecordSlot } from './types';

const CFG = LEAGUE_CONFIG;

/** Club-feel features (R2 C1–C6), approved by the owner as part of L1. Display-only switches:
 *  they never touch the save, economy, RNG or ads. C1/C4 read the core's careers (ls.car). */
export const UI_EXTRAS = { nextAmbition: true, clubFirsts: true, records: true, goals: true, badges: true, careers: true, topScorer: true };

/** Development League (R3/A1–A3): division-0 groups or teams marked t = 1. No ladder, no
 *  promotion; the UI shows them as one compact, expandable section per department. */
export const isDevelopment = (div: number | null | undefined, t?: Pick<ClubTeam, 't'>) => div === 0 || t?.t === 1;
export const DEV_LABEL = 'Development League';

/** Display order of departments in every list: Senior first (the commercial engine), then down. */
export const DEPT_ORDER = [4, 3, 2, 1, 0] as const;
/** Collapsed matchday list: hard cap on visible rows (A7) and the size from which it folds (U3). */
export const MAX_COLLAPSED_ROWS = 12;
export const FOLD_OVER = 8;

/** The league state, or null when there is none or it is a frozen newer revision (never read). */
export const usableLeague = (g: Pick<Game, 'ls'>): LeagueState | null => (g.ls && g.ls.rev === LS_REV ? g.ls : null);

export const formatLabel = (d: number, cfg: LeagueConfig = CFG) => {
  const n = d < YOUTH_DEPTS ? cfg.format[d] : 11;
  return `${n}v${n}`;
};
export const leagueName = (d: number) => LEAGUE_NAMES[d] ?? 'League';
export const teamName = (t: Pick<ClubTeam, 'd' | 's'>) => (t.d === 4 ? 'Senior' : `${DEPARTMENTS[t.d]} ${teamLetter(t.s)}`);
const findTeam = (ls: LeagueState, id: number) => ls.teams.find(t => t.id === id);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Single-slot cache: recomputes `fn(g)` only when one of `keys(g)` changes identity
 *  (store values keep identity across ticks, see gameStore.shareStructure). */
export function memoBy<G, R>(keys: (g: G) => readonly unknown[], fn: (g: G) => R): (g: G) => R {
  let last: readonly unknown[] | null = null;
  let value: R;
  return (g: G) => {
    const k = keys(g);
    if (last && last.length === k.length && k.every((x, i) => Object.is(x, last![i]))) return value;
    value = fn(g);
    last = k;
    return value;
  };
}

// ---------------------------------------------------------------------------
// Zones (promotion / relegation)
// ---------------------------------------------------------------------------
export type Zone = 'up' | 'down' | null;

export function zoneOf(d: number, div: number, pos: number, n: number, cfg: LeagueConfig = CFG): Zone {
  if (div < 1) return null; // Development League: no promotion or relegation
  const bottom = cfg.divisions[d];
  const up = div === bottom ? cfg.promoteFromBottom : cfg.promote;
  if (div > 1 && pos <= up) return 'up';
  if (div < bottom && pos > n - cfg.relegate) return 'down';
  return null;
}

export function zoneLegend(d: number, div: number, cfg: LeagueConfig = CFG): { up: string; down: string } {
  if (div < 1) return { up: 'No promotion: matched opponents', down: 'Nobody goes down' };
  const bottom = cfg.divisions[d];
  const up = div === bottom ? cfg.promoteFromBottom : cfg.promote;
  return {
    up: div > 1 ? `Top ${up} promoted` : 'Winner is champion',
    down: div < bottom ? `Bottom ${cfg.relegate} relegated` : 'Lowest division: nobody goes down',
  };
}

// ---------------------------------------------------------------------------
// Rosters and walkover risk
// ---------------------------------------------------------------------------
/** Players each active team of department d would field now (league allocation). */
export function deptRosterSizes(g: Game, ls: LeagueState, d: number, registered = registeredIds(ls)): Map<number, number> {
  const out = new Map<number, number>();
  for (const [id, roster] of allocate(g, d, leagueOrder(ls, d, registered), CFG.allocation, CFG.format[d])) out.set(id, roster.length);
  return out;
}

export type WalkoverRisk = { teamId: number; d: number; name: string; have: number; need: number; text: string };

/** Registered youth teams that cannot field their format: the next match is a walkover. */
export function walkoverRisks(g: Game): WalkoverRisk[] {
  const ls = usableLeague(g);
  if (!ls) return [];
  const reg = registeredIds(ls);
  const out: WalkoverRisk[] = [];
  for (let d = 0; d < YOUTH_DEPTS; d++) {
    if (!ls.divs.some(D => D.d === d)) continue;
    const sizes = deptRosterSizes(g, ls, d, reg);
    for (const t of leagueOrder(ls, d, reg)) {
      if (!reg.has(t.id)) continue;
      const have = sizes.get(t.id) ?? 0, need = CFG.format[d];
      if (have < need) out.push({ teamId: t.id, d, name: teamName(t), have, need, text: `${teamName(t)} has ${have}/${need} players – next match is a walkover` });
    }
  }
  return out;
}
/** Memoised on the inputs the allocation reads, so the HUD can ask every tick. */
export const walkoverRisksCached = memoBy((g: Game) => [g.ls, g.players, g.config], walkoverRisks);

/**
 * Warning for the Promote button (07 §3.5): promoting `ids` would take a registered team of
 * the players' current department below its format. Null when nothing would break.
 */
export function promotionWarning(g: Game, ids: readonly number[]): string | null {
  const ls = usableLeague(g);
  if (!ls) return null;
  const moving = new Set(g.players.filter(p => ids.includes(p.id) && canPromote(g, p)).map(p => p.id));
  if (!moving.size) return null;
  const depts = new Set(g.players.filter(p => moving.has(p.id)).map(p => p.department).filter(d => d < YOUTH_DEPTS));
  const after = { ...g, players: g.players.map(p => (moving.has(p.id) ? { ...p, department: p.department + 1 } : p)) } as Game;
  const reg = registeredIds(ls);
  const msgs: string[] = [];
  for (const d of depts) {
    const before = deptRosterSizes(g, ls, d, reg), now = deptRosterSizes(after, ls, d, reg), need = CFG.format[d];
    for (const t of leagueOrder(ls, d, reg)) {
      if (!reg.has(t.id)) continue;
      const b = before.get(t.id) ?? 0, a = now.get(t.id) ?? 0;
      if (a < need && b >= need) msgs.push(`${teamName(t)} will have ${a}/${need} players – next match is a walkover`);
    }
  }
  return msgs.length ? msgs.join('. ') : null;
}

// ---------------------------------------------------------------------------
// Latest matchday results
// ---------------------------------------------------------------------------
export type Res = 'W' | 'D' | 'L';
export type News = 'walkover' | 'final' | 'debut' | null;
export type ResultRow = {
  key: string;
  teamId: number;
  d: number;
  s: number;
  name: string;
  /** Division the match was played in (null = friendly). */
  div: number | null;
  opponent: string;
  home: boolean;
  gf: number;
  ga: number;
  res: Res;
  walkover: 'conceded' | 'received' | null;
  friendly: boolean;
  /** Development League result (no ladder): folded into its own compact section. */
  development: boolean;
  /** False for Development rows: core keeps only a per-department summary (ls.dsm) and the
   *  team's form, so the score is not known and never invented. */
  scored: boolean;
  /** Table position after the matchday (final position on a season's last matchday). */
  pos: number | null;
  /** Places gained (+) or lost (-) on this matchday; null when unknown. */
  move: number | null;
  zone: Zone;
  /** Short status tag, e.g. 'TOP', 'DROP', 'CHAMPIONS', 'PROMOTED', 'RELEGATED', 'DEBUT'. */
  tag: string | null;
  news: News;
  /** Walkover detail: players available now vs needed. */
  short: { have: number; need: number } | null;
  senior: boolean;
  /** Senior matchday income (Senior only, U7). */
  amount: number | null;
  a11y: string;
};

/** Goals of every group member on one round (used to recover the previous table). */
function roundDelta(ls: LeagueState, D: DivState, round: number, clubGoals: Map<number, [number, number]>, cfg: LeagueConfig): number[] | null {
  const n = D.m.length;
  const delta = new Array(n * 5).fill(0);
  const add = (i: number, gf: number, ga: number) => {
    const o = i * 5;
    if (gf > ga) delta[o]++; else if (gf === ga) delta[o + 1]++; else delta[o + 2]++;
    delta[o + 3] += gf; delta[o + 4] += ga;
  };
  const season = ls.cal.season, base = cfg.goalBase[D.d];
  for (const [[h, a], mi] of pairings(n, round % (2 * (n - 1))).map((p, i) => [p, i] as const)) {
    const hid = D.m[h], aid = D.m[a];
    if (hid > 0 || aid > 0) {
      const club = hid > 0 ? hid : aid;
      const r = clubGoals.get(club);
      if (!r) return null;
      const [gf, ga] = r;
      if (hid > 0) { add(h, gf, ga); add(a, ga, gf); } else { add(a, gf, ga); add(h, ga, gf); }
      continue;
    }
    const hs = poolStrength(cfg, ls.seed, D.d, D.div, -hid - 1, season), as = poolStrength(cfg, ls.seed, D.d, D.div, -aid - 1, season);
    const rng = stream(hashInts(ls.seed, RNG.match, D.d, D.div, D.grp, season, round, mi));
    const hg = poisson(rng, expectedGoals(base, hs * cfg.homeAdvantage, as));
    const ag = poisson(rng, expectedGoals(base, as, hs * cfg.homeAdvantage));
    add(h, hg, ag); add(a, ag, hg);
  }
  return delta;
}

/** Position of the club team in a group (1-based) and the group size. */
function positionIn(ls: LeagueState, D: DivState, id: number, clubName: string) {
  const order = standings(ls, D, clubName);
  return order.findIndex(i => D.m[i] === id) + 1;
}

/** True when the Senior side played on the latest shared matchday. */
export function seniorPlayedLatest(g: Game, ls: LeagueState): boolean {
  const r = g.league.reports[g.league.reports.length - 1];
  if (!r || r.activeAt === undefined || ls.cal.md <= 0) return false;
  return Math.abs(r.activeAt - (ls.cal.next - matchSeconds(g))) < 0.01;
}

const resOf = (gf: number, ga: number): Res => (gf > ga ? 'W' : gf === ga ? 'D' : 'L');
const verb = { W: 'Won', D: 'Drew', L: 'Lost' } as const;

/**
 * Every result of the latest matchday, in display order (Senior → Children, A → C).
 * Cost: O(results + groups) plus one roster allocation per department with a walkover.
 */
export function matchdayResults(g: Game): ResultRow[] {
  const ls = usableLeague(g);
  if (!ls || ls.cal.md <= 0) return [];
  const lastMd = ls.cal.md - 1;
  const latest = ls.recent.filter(r => r[0] === lastMd);
  const seasonEnded = ls.cal.round === 0;
  const finishedSeason = ls.cal.season - 1;
  const clubName = g.club.name;
  const groups = new Map<number, DivState>();
  for (const D of ls.divs) { const id = D.m.find(x => x > 0); if (id) groups.set(id, D); }
  const goals = new Map<number, [number, number]>();
  for (const r of latest) if (!(r[5] & RESULT_FLAGS.friendly)) goals.set(r[1], [r[2], r[3]]);
  const reg = registeredIds(ls);
  const shortCache = new Map<number, Map<number, number>>();
  const rows: ResultRow[] = [];

  for (const r of latest) {
    const [, id, gf, ga, opp, flags] = r;
    const t = findTeam(ls, id);
    if (!t) continue;
    const friendly = (flags & RESULT_FLAGS.friendly) !== 0;
    const walkover = flags & RESULT_FLAGS.forfeitLoss ? 'conceded' : flags & RESULT_FLAGS.walkoverWin ? 'received' : null;
    const opponent = opp > 0 ? teamName(findTeam(ls, opp) ?? { d: t.d, s: 0 }) : poolClubLabel(ls.seed, -opp - 1, t.d);
    let pos: number | null = null, move: number | null = null, zone: Zone = null, tag: string | null = null, news: News = null, div: number | null = null;
    if (!friendly) {
      if (seasonEnded) {
        const h = t.hist[t.hist.length - 1];
        if (h && h[0] === finishedSeason) {
          div = h[1]; pos = h[2]; news = 'final';
          tag = h[8] & SEASON_FLAGS.champion ? 'CHAMPIONS' : h[8] & SEASON_FLAGS.promoted ? 'PROMOTED' : h[8] & SEASON_FLAGS.relegated ? 'RELEGATED' : 'SEASON OVER';
          zone = h[8] & SEASON_FLAGS.promoted ? 'up' : h[8] & SEASON_FLAGS.relegated ? 'down' : null;
        }
      } else {
        const D = groups.get(id);
        if (D) {
          div = D.div;
          const n = D.m.length;
          pos = positionIn(ls, D, id, clubName);
          zone = zoneOf(D.d, D.div, pos, n);
          // Development groups use matched opponents (DivState.ref): places moved are not
          // reconstructed there (no ladder, nothing to move towards).
          const delta = D.div >= 1 ? roundDelta(ls, D, ls.cal.round - 1, goals, CFG) : null;
          if (delta) {
            const prev = { ...D, r: D.r.map((v, i) => v - delta[i]) };
            const played = rowOf(prev, D.m.indexOf(id));
            if (played[0] + played[1] + played[2] > 0) {
              const before = positionIn(ls, prev, id, clubName);
              move = before - pos;
              const zb = zoneOf(D.d, D.div, before, n);
              if (zone !== zb) tag = zone === 'up' ? 'UP' : zone === 'down' ? 'DROP' : null;
            }
          }
          if (pos === 1 && !tag) tag = 'TOP';
        }
      }
    }
    if (walkover === 'conceded') news = 'walkover';
    const debut = friendly ? t.fr[0] === 1 : t.tot[0] + t.tot[1] + t.tot[2] === 1;
    if (debut && !news) { news = 'debut'; tag = tag ?? (friendly ? 'FIRST MATCH' : 'DEBUT'); }
    let short: ResultRow['short'] = null;
    if (walkover === 'conceded') {
      if (!shortCache.has(t.d)) shortCache.set(t.d, deptRosterSizes(g, ls, t.d, reg));
      const have = shortCache.get(t.d)!.get(t.id) ?? 0, need = CFG.format[t.d];
      short = have < need ? { have, need } : null;
    }
    const res = resOf(gf, ga);
    rows.push({
      key: `${lastMd}:${id}`, teamId: id, d: t.d, s: t.s, name: teamName(t), div, opponent, home: (flags & RESULT_FLAGS.home) !== 0,
      gf, ga, res, walkover, friendly, development: !friendly && isDevelopment(div, t), scored: true, pos, move, zone, tag, news, short, senior: false, amount: null, a11y: '',
    });
  }

  // Development League (core: not in `recent`, one summary per department in ls.dsm): one
  // row per Development team that played, result from its form, no score.
  for (const sm of ls.dsm ?? []) {
    if (sm[0] !== lastMd) continue;
    const d = sm[1];
    let left = sm[2] + sm[3] + sm[4];
    const dev = activeTeams(ls, d).filter(t => t.t === 1 && t.form.length > 0).sort((a, b) => a.s - b.s || a.id - b.id);
    for (const t of dev) {
      if (left-- <= 0) break;
      const ch = t.form[t.form.length - 1];
      const res: Res = ch === 'W' || ch === 'X' ? 'W' : ch === 'D' ? 'D' : 'L';
      const walkover = ch === 'F' ? 'conceded' : ch === 'X' ? 'received' : null;
      const D = groups.get(t.id);
      const pos = D && !seasonEnded ? positionIn(ls, D, t.id, clubName) : null;
      rows.push({
        key: `${lastMd}:${t.id}`, teamId: t.id, d, s: t.s, name: teamName(t), div: 0, opponent: 'a matched opponent', home: false,
        gf: 0, ga: 0, res, walkover, friendly: false, development: true, scored: false, pos, move: null, zone: null,
        tag: pos === 1 ? 'TOP' : null, news: walkover === 'conceded' ? 'walkover' : null, short: null, senior: false, amount: null, a11y: '',
      });
    }
  }

  if (seniorPlayedLatest(g, ls)) {
    const rep = g.league.reports[g.league.reports.length - 1];
    const t = ls.teams.find(x => x.d === 4 && x.x === undefined);
    const h = g.league.history[g.league.history.length - 1];
    const ended = !!h && h.season === rep.season;
    const pos = ended ? h.position : sortTable(g.league.table).findIndex(x => x.club) + 1;
    rows.push({
      key: `${lastMd}:senior`, teamId: t?.id ?? 0, d: 4, s: 0, name: 'Senior', div: rep.division, opponent: rep.opponent, home: true,
      gf: rep.gf, ga: rep.ga, res: resOf(rep.gf, rep.ga), walkover: null, friendly: false, development: false, scored: true, pos: pos || null, move: null,
      zone: ended ? (h.promoted ? 'up' : h.relegated ? 'down' : null) : null,
      tag: ended ? (h.position === 1 ? 'CHAMPIONS' : h.promoted ? 'PROMOTED' : h.relegated ? 'RELEGATED' : 'SEASON OVER') : pos === 1 ? 'TOP' : null,
      news: ended ? 'final' : null, short: null, senior: true, amount: rep.net, a11y: '',
    });
  }

  const rank = (d: number) => DEPT_ORDER.indexOf(d as 4);
  const tier = (r: ResultRow) => (r.friendly ? 2 : r.development ? 1 : 0);
  rows.sort((a, b) => rank(a.d) - rank(b.d) || tier(a) - tier(b) || (a.div ?? 99) - (b.div ?? 99) || a.s - b.s);
  for (const r of rows) r.a11y = resultSentence(r);
  return rows;
}

/** One VoiceOver sentence per result row (04 §7). */
export function resultSentence(r: ResultRow): string {
  const where = r.friendly ? 'Friendly' : r.development ? DEV_LABEL : r.senior ? `${leagueName(4)} division ${r.div}` : `${leagueName(r.d)} division ${r.div}`;
  const how = !r.scored ? (r.walkover === 'conceded' ? 'Lost by walkover' : r.walkover === 'received' ? 'Won by walkover' : verb[r.res])
    : r.walkover === 'conceded' ? `Lost ${r.gf} to ${r.ga} by walkover` : r.walkover === 'received' ? `Won ${r.gf} to ${r.ga} by walkover` : `${verb[r.res]} ${r.gf} to ${r.ga}`;
  const parts = [r.scored ? `${r.name}, ${where}. ${how} ${r.home ? 'against' : 'at'} ${r.opponent}` : `${r.name}, ${where}. ${how}`];
  if (r.short) parts[0] += `, only ${r.short.have} of ${r.short.need} players`;
  parts[0] += '.';
  if (r.pos) {
    const mv = r.move ? `, ${r.move > 0 ? 'up' : 'down'} ${plural(Math.abs(r.move), 'place')}` : '';
    parts.push(r.news === 'final' ? `Finished ${ordinal(r.pos)}${r.tag && r.tag !== 'SEASON OVER' ? `, ${r.tag.toLowerCase()}` : ''}.` : `Now ${ordinal(r.pos)}${mv}.`);
  }
  if (r.zone === 'up' && r.news !== 'final') parts.push('Promotion place.');
  if (r.zone === 'down' && r.news !== 'final') parts.push('Relegation place.');
  if (r.amount !== null) parts.push(`Matchday income ${r.amount >= 0 ? 'plus' : 'minus'} $${Math.abs(r.amount).toFixed(0)}.`);
  return parts.join(' ');
}

// ---------------------------------------------------------------------------
// Matchday hub: grouping, filter, collapse (A7, U3)
// ---------------------------------------------------------------------------
export type HubGroup = {
  d: number;
  label: string;
  rows: ResultRow[];
  /** Rows folded into the summary line (0 = no summary line). */
  hidden: number;
  /** Folded rows of the department. While the hub is collapsed, the Development teams fold
   *  in here too (`dev` = how many of `teams` are Development teams), so a department never
   *  takes more than two rows: best team + this line. */
  summary: { teams: number; w: number; d: number; l: number; dev?: number } | null;
  /** Development League section of this department ("Development League · 4 teams · 3W 1D"):
   *  folded into one row until expanded (any number of teams). */
  dev: { teams: number; w: number; d: number; l: number; rows: ResultRow[]; expanded: boolean } | null;
  expanded: boolean;
  /** Development rows folded into `summary` (collapsed hub only). */
  folded?: ResultRow[];
};
export type HubView = {
  /** Number of the matchday shown (1-based), 0 = none played yet. */
  md: number;
  early: boolean;
  showChips: boolean;
  chips: { d: number | 'all'; label: string; count: number }[];
  groups: HubGroup[];
  counts: { w: number; d: number; l: number };
  collapsed: boolean;
  /** Visible result rows + summary rows (the A7 cap applies when collapsed). */
  visibleRows: number;
  seniorAmount: number | null;
};

/** Key used in `expanded` for a department's Development League section. */
export const devKey = (d: number) => 100 + d;
const newsRank = (n: News) => (n === 'walkover' ? 3 : n === 'final' ? 2 : n === 'debut' ? 1 : 0);

export function countWDL(rows: readonly ResultRow[]) {
  const ladder = rows.filter(r => !r.friendly && !r.development);
  const use = ladder.length ? ladder : rows;
  return { w: use.filter(r => r.res === 'W').length, d: use.filter(r => r.res === 'D').length, l: use.filter(r => r.res === 'L').length };
}

/**
 * Groups the latest results per department. With filter 'all' and more than FOLD_OVER rows,
 * each department shows its best team plus news rows (walkover, season finale, debut); the
 * rest fold into one summary row. Folding continues until at most MAX_COLLAPSED_ROWS rows are
 * visible (5 departments x (best + summary) = 10 always fits). `expanded` departments show
 * everything (the user asked for it with one tap).
 */
export function hubView(results: readonly ResultRow[], opts: { md: number; filter: number | 'all'; expanded: ReadonlySet<number>; activeTeams: number; maxRows?: number; foldOver?: number }): HubView {
  const maxRows = opts.maxRows ?? MAX_COLLAPSED_ROWS, foldOver = opts.foldOver ?? FOLD_OVER;
  const byDept = new Map<number, ResultRow[]>();
  for (const r of results) { const a = byDept.get(r.d) ?? []; a.push(r); byDept.set(r.d, a); }
  const depts = DEPT_ORDER.filter(d => byDept.has(d));
  const early = opts.activeTeams <= 1 && results.length <= 1;
  const showChips = !early && depts.length >= 2;
  const filter = showChips ? opts.filter : 'all';
  const chips: HubView['chips'] = showChips
    ? [{ d: 'all', label: 'All', count: results.length }, ...depts.map(d => ({ d, label: DEPARTMENTS[d], count: byDept.get(d)!.length }))]
    : [];
  const collapsed = filter === 'all' && results.length > foldOver;
  const groups: HubGroup[] = [];
  for (const d of depts) {
    if (filter !== 'all' && filter !== d) continue;
    const everything = byDept.get(d)!;
    const devRows = everything.filter(r => r.development);
    const all = everything.filter(r => !r.development);
    // Development teams: one compact row per department; one tap (expanded) shows them all.
    const devOpen = opts.expanded.has(devKey(d));
    const dev = devRows.length ? { teams: devRows.length, ...countWDL(devRows), rows: devOpen ? devRows : [], expanded: devOpen } : null;
    const expanded = !collapsed || opts.expanded.has(d);
    if (!all.length) { groups.push({ d, label: DEPARTMENTS[d], rows: [], hidden: 0, summary: null, dev, expanded: true }); continue; }
    if (expanded) { groups.push({ d, label: DEPARTMENTS[d], rows: all, hidden: 0, summary: null, dev, expanded: collapsed }); continue; }
    const [best, ...rest] = all;
    const news = rest.filter(r => r.news);
    const shown = [best, ...news];
    // Collapsed: the Development teams join the department's summary line (no extra row).
    groups.push({ d, label: DEPARTMENTS[d], rows: shown, hidden: all.length - shown.length, summary: null, dev: null, expanded: false, folded: devRows });
  }
  const visible = () => groups.reduce((n, gr) => n + gr.rows.length + (gr.hidden > 0 || gr.folded?.length ? 1 : 0) + (gr.dev ? 1 + gr.dev.rows.length : 0), 0);
  if (collapsed) {
    // Fold the lowest-priority news rows, preferring groups that already have a summary line.
    while (visible() > maxRows) {
      const candidates = groups.filter(gr => !gr.expanded && gr.rows.length > 1);
      if (!candidates.length) break;
      candidates.sort((a, b) => Number(b.hidden > 0) - Number(a.hidden > 0)
        || newsRank(a.rows[a.rows.length - 1].news) - newsRank(b.rows[b.rows.length - 1].news)
        || DEPT_ORDER.indexOf(b.d as 4) - DEPT_ORDER.indexOf(a.d as 4));
      const gr = candidates[0];
      // Remove the least important news row of that group (rows[0] = best team stays).
      let k = 1;
      for (let i = 2; i < gr.rows.length; i++) if (newsRank(gr.rows[i].news) <= newsRank(gr.rows[k].news)) k = i;
      gr.rows = gr.rows.filter((_, i) => i !== k);
      gr.hidden++;
    }
  }
  for (const gr of groups) {
    const devFolded = gr.folded ?? [];
    if (gr.hidden > 0 || devFolded.length) {
      const shownKeys = new Set(gr.rows.map(r => r.key));
      const folded = byDept.get(gr.d)!.filter(r => !r.development && !shownKeys.has(r.key));
      const a = countWDL(folded), b = countWDL(devFolded);
      gr.summary = { teams: folded.length + devFolded.length, w: (folded.length ? a.w : 0) + b.w, d: (folded.length ? a.d : 0) + b.d, l: (folded.length ? a.l : 0) + b.l, ...(devFolded.length ? { dev: devFolded.length } : {}) };
    }
    delete gr.folded;
  }
  const senior = results.find(r => r.senior);
  return {
    md: opts.md, early, showChips, chips, groups, counts: countWDL(results), collapsed,
    visibleRows: visible(), seniorAmount: senior?.amount ?? null,
  };
}

/** Matchday hub of a game (convenience wrapper). */
export function hubForGame(g: Game, filter: number | 'all', expanded: ReadonlySet<number>): { view: HubView; results: ResultRow[] } {
  const ls = usableLeague(g);
  const results = matchdayResults(g);
  const teams = ls ? activeTeams(ls).filter(t => t.d < 4 || leagueEligibility(g).eligible).length : 0;
  return { results, view: hubView(results, { md: ls ? ls.cal.md : 0, filter, expanded, activeTeams: teams }) };
}

// ---------------------------------------------------------------------------
// One banner per matchday (U2, U7)
// ---------------------------------------------------------------------------
export type MatchdaySummary = {
  md: number;
  results: number;
  w: number;
  d: number;
  l: number;
  headline: string;
  consequence: string | null;
  /** Senior matchday income only (U7); youth matches never show money. */
  seniorAmount: number | null;
  /** Exactly one result: shown like today's single-match banner. */
  single: { gf: number; ga: number; res: Res } | null;
  a11y: string;
};

// ---------------------------------------------------------------------------
// Club moments of the latest matchday (C3 record breaks, C5 CLUB FIRST)
// ---------------------------------------------------------------------------
const FIRST_TEXT: Record<string, string> = {
  'first-match': 'first match', 'first-league-match': 'first league match', 'first-goal': 'first league goal', 'first-win': 'first league win',
  'first-clean-sheet': 'first clean sheet', 'two-leagues': 'teams in two leagues', 'four-leagues': 'teams in all four youth leagues',
  'first-title': 'first league title', 'first-promotion': 'first promotion',
};
export function milestoneText(id: string): string {
  if (FIRST_TEXT[id]) return FIRST_TEXT[id];
  const m = /^(title|champion|div1)-d(\d)$/.exec(id);
  if (!m) return id;
  const lg = leagueName(Number(m[2]));
  return m[1] === 'title' ? `first ${lg} title` : m[1] === 'champion' ? `${lg} champions` : `first team in ${lg} Division 1`;
}
/** Most important first (a title beats a goal). */
const FIRST_RANK = (id: string) => (/^champion-/.test(id) ? 9 : id === 'first-title' ? 8 : /^title-/.test(id) ? 7 : /^div1-/.test(id) ? 6 : id === 'four-leagues' ? 5
  : id === 'first-promotion' ? 4 : id === 'two-leagues' ? 3 : id === 'first-win' ? 2 : 1);

export type ClubMoments = { firsts: string[]; records: string[] };
const RECORD_LABEL = { bigWin: 'biggest win', winStreak: 'longest winning run', unbeaten: 'longest unbeaten run', seasonPts: 'most points in a season', seasonGoals: 'most goals in a season' } as const;

/** CLUB FIRSTs (milestones reached on the latest matchday) and club records broken on it. */
export function matchdayMoments(g: Game): ClubMoments {
  const ls = usableLeague(g);
  if (!ls || ls.cal.md <= 0) return { firsts: [], records: [] };
  const lastMd = ls.cal.md - 1;
  // A league created on an old save gets every milestone as a badge at once: no "firsts" then.
  const firsts = Object.entries(ls.ms).filter(([, md]) => md === lastMd).map(([id]) => id)
    .filter(id => id !== 'first-match' || ls.cal.md === 1).sort((a, b) => FIRST_RANK(b) - FIRST_RANK(a)).map(milestoneText);
  const ended = ls.cal.round === 0;
  const season = ended ? ls.cal.season - 1 : ls.cal.season, round = ended ? rounds(CFG) : ls.cal.round;
  const records: string[] = [];
  ls.rec.forEach((R, d) => {
    for (const k of Object.keys(RECORD_LABEL) as (keyof typeof RECORD_LABEL)[]) {
      const e = R[k];
      if (!e.length || e[2] !== season) continue;
      const atSeasonEnd = k === 'seasonPts' || k === 'seasonGoals';
      if (atSeasonEnd ? !ended : e[3] !== round) continue;
      // A record that is just the first value ever is not news.
      if (k === 'bigWin' && e[0] < 3) continue;
      if ((k === 'winStreak' || k === 'unbeaten') && e[0] < 4) continue;
      const t = findTeam(ls, e[1]);
      const who = t ? teamName(t) : DEPARTMENTS[d];
      const what = k === 'bigWin' ? `${Math.floor(e[4] / 100)}–${e[4] % 100}` : k === 'seasonPts' ? `${e[0]} pts` : k === 'seasonGoals' ? `${e[0]} goals` : `${e[0]} matches`;
      records.push(`${leagueName(d)} record: ${RECORD_LABEL[k]} · ${who} ${what}`);
    }
  });
  return { firsts: UI_EXTRAS.clubFirsts ? firsts : [], records: UI_EXTRAS.records ? records : [] };
}

const scoreText = (r: ResultRow) => `${r.gf}–${r.ga}`;
const lineFor = (r: ResultRow) => r.walkover === 'conceded' ? `${r.name} lost by walkover`
  : `${r.name} ${r.res === 'W' ? 'won' : r.res === 'D' ? 'drew' : 'lost'} ${scoreText(r)}`;

export function matchdaySummary(results: readonly ResultRow[], md: number, moments: ClubMoments = { firsts: [], records: [] }): MatchdaySummary | null {
  if (!results.length) return null;
  // A7: the banner counts ladder teams and Senior only (no friendlies, no Development League),
  // unless nothing else played (early game: Children A's friendlies).
  const ladder = results.filter(r => !r.friendly && !r.development);
  const counted = ladder.length ? ladder : [...results];
  const { w, d, l } = countWDL(counted);
  const champ = counted.find(r => r.tag === 'CHAMPIONS');
  const promo = counted.find(r => r.tag === 'PROMOTED');
  const senior = counted.find(r => r.senior);
  const bigWin = [...counted].filter(r => r.res === 'W' && !r.walkover).sort((a, b) => (b.gf - b.ga) - (a.gf - a.ga))[0];
  // Headline rules (C3): title > CLUB FIRST > promotion > record > Senior > biggest win.
  const head = champ ?? promo ?? senior ?? bigWin ?? counted[0];
  const first = moments.firsts[0], record = moments.records[0];
  const headline = head === champ ? `${head.name} are champions!`
    : first ? `CLUB FIRST: ${first}`
    : head === promo ? `${head.name} promoted to Division ${(head.div ?? 2) - 1}`
    : record ? record
    : counted.length === 1 ? `${lineFor(head)} ${head.home ? 'vs' : 'at'} ${head.opponent}${head.friendly ? ' · friendly' : ''}`
    : lineFor(head);
  const notes: string[] = [];
  if (champ && first) notes.push(`CLUB FIRST: ${first}`);
  if (record && headline !== record) notes.push(record);
  const used = headline.startsWith('CLUB FIRST') || headline === record ? null : head;
  for (const r of counted) {
    if (r === used || notes.length >= 2) continue;
    if (r.walkover === 'conceded') notes.push(`${r.name} walkover`);
  }
  for (const r of counted) {
    if (r === used || notes.length >= 2) continue;
    if (r.tag === 'RELEGATED') notes.push(`${r.name} relegated`);
    else if (r.tag === 'DROP') notes.push(`${r.name} in the drop zone`);
  }
  for (const r of counted) {
    if (r === used || notes.length >= 2) continue;
    if (r.tag === 'CHAMPIONS' || r.tag === 'PROMOTED') notes.push(`${r.name} ${r.tag.toLowerCase()}`);
    else if (r.tag === 'TOP' && r.move !== null && r.move > 0) notes.push(`${r.name} top`);
    else if (r.tag === 'UP') notes.push(`${r.name} in a promotion place`);
  }
  const consequence = notes.length ? notes.join(' · ') : null;
  const seniorAmount = senior?.amount ?? null;
  const single = counted.length === 1 ? { gf: counted[0].gf, ga: counted[0].ga, res: counted[0].res } : null;
  const money = seniorAmount === null ? '' : ` ${seniorAmount >= 0 ? 'Plus' : 'Minus'} $${Math.abs(seniorAmount).toFixed(0)}.`;
  const a11y = `Matchday ${md} full time. ${plural(w, 'win')}, ${plural(d, 'draw')}, ${plural(l, 'loss', 'losses')}. ${headline}.${consequence ? ` ${consequence.replace(/ · /g, '. ')}.` : ''}${money}`;
  return { md, results: counted.length, w, d, l, headline, consequence, seniorAmount, single, a11y };
}

// ---------------------------------------------------------------------------
// HUD pill (U5) and header kicker (U6)
// ---------------------------------------------------------------------------
export type HudMatchday = { label: string; value: string; frac: number; a11y: string; warn: boolean; waiting: boolean };

/** Can anyone play on the next matchday? (registered group, friendly side, or Senior) */
const playable = memoBy((g: Game) => [g.ls, g.players, g.config], (g: Game) => {
  const ls = usableLeague(g);
  if (!ls) return false;
  if (ls.divs.length) return true;
  const reg = registeredIds(ls);
  for (let d = 0; d < YOUTH_DEPTS; d++) {
    for (const n of deptRosterSizes(g, ls, d, reg).values()) if (n >= CFG.format[d]) return true;
  }
  return false;
});

const clockText = (sec: number) => {
  const t = Math.max(0, Math.ceil(sec));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

/** The HUD's matchday pill. Called every tick: cheap, the roster work is memoised. */
export function hudMatchday(g: Game): HudMatchday {
  const ls = usableLeague(g);
  const senior = leagueEligibility(g).eligible;
  const period = matchSeconds(g);
  if (!ls) {
    const left = period - g.league.matchTimer;
    return { label: senior ? 'KICK-OFF' : 'MATCHDAY', value: senior ? clockText(left) : '–', frac: senior ? Math.min(1, g.league.matchTimer / period) : 0, a11y: senior ? `Kick-off in ${clockText(left)}` : 'No matchday scheduled', warn: false, waiting: !senior };
  }
  if (!senior && !playable(g)) {
    const have = g.players.filter(p => p.department === 0).length, need = CFG.format[0];
    return { label: 'LOCAL LEAGUE', value: `${Math.min(have, need)}/${need}`, frac: Math.min(1, have / need), a11y: `Local League: ${have} of ${need} Children players needed to play`, warn: false, waiting: true };
  }
  const left = senior ? period - g.league.matchTimer : ls.cal.next - g.activeSeconds;
  const frac = Math.max(0, Math.min(1, 1 - left / period));
  const md = ls.cal.md + 1;
  const risks = walkoverRisksCached(g);
  const sec = Math.max(0, Math.ceil(left));
  const a11y = `Matchday ${md} in ${Math.floor(sec / 60)} minutes ${sec % 60} seconds${risks.length ? `, ${plural(risks.length, 'team')} short of players` : ''}`;
  return { label: `MATCHDAY ${md}`, value: clockText(left), frac, a11y, warn: risks.length > 0, waiting: false };
}

/** Header kicker team (U6): Senior's division if Senior exists, else the best-placed team. */
export function headerKicker(g: Game): string {
  if (g.unlocked[4] && (g.teams[4] ?? 0) > 0) return `DIV ${g.league.division}`;
  const ls = usableLeague(g);
  if (!ls) return `DIV ${g.league.division}`;
  let best: { t: ClubTeam; div: number; pos: number } | null = null;
  for (const D of ls.divs) {
    const id = D.m.find(x => x > 0)!;
    const t = findTeam(ls, id);
    if (!t || isDevelopment(D.div, t)) continue;
    const pos = positionIn(ls, D, id, g.club.name);
    // Higher department first, then higher division, then better position.
    if (!best || t.d > best.t.d || (t.d === best.t.d && (D.div < best.div || (D.div === best.div && pos < best.pos)))) best = { t, div: D.div, pos };
  }
  return best ? `${teamName(best.t).toUpperCase()} · DIV ${best.div}` : leagueName(0).toUpperCase();
}
export const headerKickerCached = memoBy((g: Game) => [g.ls, g.league.division, g.unlocked, g.teams, g.club.name], headerKicker);

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------
export type TableRow = {
  pos: number; name: string; color: string; own: boolean; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number; zone: Zone; a11y: string;
};

function youthTable(g: Game, ls: LeagueState, D: DivState): TableRow[] {
  const n = D.m.length, letterOf = (id: number) => teamLetter(findTeam(ls, id)?.s ?? 0);
  return standings(ls, D, g.club.name).map((i, k) => {
    const id = D.m[i], row = rowOf(D, i), own = id > 0, pos = k + 1;
    const name = own ? `${g.club.name} ${letterOf(id)}` : poolClubLabel(ls.seed, -id - 1, D.d);
    const zone = zoneOf(D.d, D.div, pos, n);
    const p = row[0] + row[1] + row[2], pts = points(row), gd = row[3] - row[4];
    return {
      pos, name, own, color: own ? g.club.primary : poolClubColor(ls.seed, -id - 1), p, w: row[0], d: row[1], l: row[2], gf: row[3], ga: row[4], pts, zone,
      a11y: `${ordinal(pos)}, ${name}${own ? ', your team' : ''}, ${p} played, ${pts} points, goal difference ${gd >= 0 ? 'plus' : 'minus'} ${Math.abs(gd)}${zone === 'up' ? ', promotion place' : zone === 'down' ? ', relegation place' : ''}`,
    };
  });
}

function seniorTable(g: Game): TableRow[] {
  const t = sortTable(g.league.table), n = t.length;
  return t.map((r, k) => {
    const pos = k + 1;
    const zone: Zone = pos === 1 && g.league.division > 1 ? 'up' : pos === n && g.league.division < g.config.divisions ? 'down' : null;
    const gd = r.gf - r.ga;
    return {
      pos, name: r.name, color: r.color, own: !!r.club, p: r.p, w: r.w, d: r.d, l: r.l, gf: r.gf, ga: r.ga, pts: r.pts, zone,
      a11y: `${ordinal(pos)}, ${r.name}${r.club ? ', your team' : ''}, ${r.p} played, ${r.pts} points, goal difference ${gd >= 0 ? 'plus' : 'minus'} ${Math.abs(gd)}${zone === 'up' ? ', promotion place' : zone === 'down' ? ', relegation place' : ''}`,
    };
  });
}

/** Rows around the own team (mini table on the department page). */
export function tableWindow(rows: readonly TableRow[], size = 5): TableRow[] {
  const i = rows.findIndex(r => r.own);
  if (rows.length <= size || i < 0) return rows.slice(0, size);
  const start = Math.max(0, Math.min(rows.length - size, i - Math.floor(size / 2)));
  return rows.slice(start, start + size);
}

// ---------------------------------------------------------------------------
// Department page (Squad) and team page
// ---------------------------------------------------------------------------
/** P(team scoring more than opponent) with independent Poisson goals. */
export function winProbability(a: number, b: number): number {
  const pmf = (l: number) => { const out: number[] = []; let p = Math.exp(-l); for (let k = 0; k <= 15; k++) { out.push(p); p = p * l / (k + 1); } return out; };
  const A = pmf(a), B = pmf(b);
  let win = 0, below = 0;
  for (let k = 0; k <= 15; k++) { win += A[k] * below; below += B[k]; }
  return win;
}

export type NextMatch = { round: number; opponent: string; home: boolean; winPct: number | null; walkover: boolean };
export type TeamSummary = {
  id: number; d: number; s: number; name: string; registered: boolean; div: number; pos: number | null; n: number;
  form: string; roster: number; need: number; status: string; ambition: string; zone: Zone;
  /** Development League team (matched opponents, no ladder). */
  development: boolean;
};

function nextMatchOf(g: Game, ls: LeagueState, D: DivState, id: number, strength: number | null): NextMatch | null {
  const n = D.m.length, R = rounds(CFG);
  if (ls.cal.round >= R) return null;
  const pair = pairings(n, ls.cal.round % (2 * (n - 1)));
  const me = D.m.indexOf(id);
  const p = pair.find(([h, a]) => h === me || a === me);
  if (!p) return null;
  const home = p[0] === me, oi = home ? p[1] : p[0], oid = D.m[oi];
  const os = oid > 0 || D.div < 1 ? null : poolStrength(CFG, ls.seed, D.d, D.div, -oid - 1, ls.cal.season);
  const base = CFG.goalBase[D.d];
  const winPct = strength === null || os === null ? null
    : winProbability(expectedGoals(base, home ? strength * CFG.homeAdvantage : strength, home ? os : os * CFG.homeAdvantage),
      expectedGoals(base, home ? os : os * CFG.homeAdvantage, home ? strength * CFG.homeAdvantage : strength));
  return { round: ls.cal.round + 1, opponent: oid > 0 ? g.club.name : poolClubLabel(ls.seed, -oid - 1, D.d), home, winPct, walkover: strength === null };
}


export type DeptLeagueView = {
  d: number; league: string; format: string; season: number; round: number; rounds: number; players: number;
  teams: TeamSummary[]; warnings: WalkoverRisk[];
  tables: { teamId: number; label: string; rows: TableRow[]; legend: { up: string; down: string }; next: NextMatch | null }[];
  /** Development League teams of the department, as one compact section. */
  dev: { teams: TeamSummary[]; w: number; d: number; l: number } | null;
};

/** League card of a youth department (Squad tab). Null for Senior or without a league. */
export function departmentLeague(g: Game, d: number): DeptLeagueView | null {
  const ls = usableLeague(g);
  if (!ls || d >= YOUTH_DEPTS) return null;
  const reg = registeredIds(ls);
  const order = leagueOrder(ls, d, reg);
  const players = g.players.filter(p => p.department === d);
  const rosters = allocate(g, d, order, CFG.allocation, CFG.format[d]);
  const inputs = strengthInputs(g);
  const need = CFG.format[d];
  const groups = new Map<number, DivState>();
  for (const D of ls.divs) if (D.d === d) groups.set(D.m.find(x => x > 0)!, D);
  const teams: TeamSummary[] = [];
  const tables: DeptLeagueView['tables'] = [];
  for (const t of order) {
    const D = groups.get(t.id);
    const roster = rosters.get(t.id)?.length ?? 0;
    const registered = !!D;
    const pos = D ? positionIn(ls, D, t.id, g.club.name) : null;
    const n = D ? D.m.length : CFG.teamsPerGroup;
    const div = D ? D.div : t.div;
    const development = registered && isDevelopment(div, t);
    const status = development ? `${DEV_LABEL} · ${ordinal(pos!)} of ${n}`
      : registered ? `Division ${div} · ${ordinal(pos!)} of ${n}`
      : roster >= need ? `Friendlies until Season ${ls.cal.season + 1}` : `Needs ${need - roster} more ${need - roster === 1 ? 'player' : 'players'} to play`;
    teams.push({
      id: t.id, d, s: t.s, name: teamName(t), registered, div, pos, n, form: t.form, roster, need, status,
      ambition: teamAmbition(ls, t, CFG, reg, { pos, n }).text,
      zone: pos ? zoneOf(d, div, pos, n) : null, development,
    });
    if (D && !development) {
      const strength = teamStrength(CFG, inputs, d, (rosters.get(t.id) ?? []).map(p => p.level));
      tables.push({ teamId: t.id, label: `${teamName(t)} · Div ${D.div}`, rows: youthTable(g, ls, D), legend: zoneLegend(d, D.div), next: nextMatchOf(g, ls, D, t.id, strength) });
    }
  }
  const warnings = teams.filter(t => t.registered && t.roster < need).map(t => ({
    teamId: t.id, d, name: t.name, have: t.roster, need, text: `${t.name} has ${t.roster}/${need} players – next match is a walkover`,
  }));
  const devTeams = teams.filter(t => t.development);
  const devForm = devTeams.map(t => t.form.slice(-1)).join('');
  const dev = devTeams.length ? { teams: devTeams, w: (devForm.match(/[WX]/g) ?? []).length, d: (devForm.match(/D/g) ?? []).length, l: (devForm.match(/[LF]/g) ?? []).length } : null;
  return { d, league: leagueName(d), format: formatLabel(d), season: ls.cal.season, round: ls.cal.round, rounds: rounds(CFG), players: players.length, teams, warnings, tables, dev };
}

export type RecentRow = { key: string; res: Res; score: string; opponent: string; home: boolean; label: string; walkover: boolean; friendly: boolean; a11y: string };
export type HistoryRow = { key: string; season: number; text: string; tag: string | null; tone: 'up' | 'down' | 'gold' | null };
export type TeamDetail = {
  id: number; d: number; name: string; league: string; format: string; season: number; div: number | null; pos: number | null; n: number;
  played: number; toPlay: number; pts: number; form: string; registered: boolean; status: string;
  strength: number | null; divAvg: number | null; roster: number; need: number;
  table: TableRow[]; legend: { up: string; down: string } | null; next: NextMatch | null;
  recent: RecentRow[]; history: HistoryRow[];
  /** C2 "Next ambition" (null when the feature is off). */
  ambition: string | null;
  /** A2: season events of this team (letter changes, blocked promotions, tier moves). */
  events: TeamEvent[];
  /** "Was Youth B last season" right after a letter change. */
  formerly: string | null;
  totals: { played: number; w: number; d: number; l: number; titles: number; promotions: number; bestDiv: number };
  senior: boolean;
};

const seasonTag = (flags: number): [string | null, HistoryRow['tone']] =>
  flags & SEASON_FLAGS.champion ? ['CHAMPIONS', 'gold'] : flags & SEASON_FLAGS.promoted ? ['▲ UP', 'up'] : flags & SEASON_FLAGS.relegated ? ['▼ DOWN', 'down'] : [null, null];

export function teamDetail(g: Game, id: number): TeamDetail | null {
  const ls = usableLeague(g);
  if (!ls) return null;
  const t = findTeam(ls, id);
  if (!t) return null;
  if (t.d === 4) return seniorDetail(g, ls, t);
  const D = ls.divs.find(x => x.m.includes(id)) ?? null;
  const reg = registeredIds(ls);
  const rosters = allocate(g, t.d, leagueOrder(ls, t.d, reg), CFG.allocation, CFG.format[t.d]);
  const roster = rosters.get(id) ?? [];
  const strength = t.x === undefined ? teamStrength(CFG, strengthInputs(g), t.d, roster.map(p => p.level)) : null;
  const n = D ? D.m.length : CFG.teamsPerGroup;
  const pos = D ? positionIn(ls, D, id, g.club.name) : null;
  const row = D ? rowOf(D, D.m.indexOf(id)) : null;
  const played = row ? row[0] + row[1] + row[2] : 0;
  const pool = D && D.div >= 1 ? D.m.filter(x => x < 0).map(x => poolStrength(CFG, ls.seed, D.d, D.div, -x - 1, ls.cal.season)) : [];
  const recent = ls.recent.filter(r => r[1] === id).slice(-6).reverse().map((r): RecentRow => {
    const [md, , gf, ga, opp, flags] = r;
    const friendly = (flags & RESULT_FLAGS.friendly) !== 0, wo = (flags & (RESULT_FLAGS.forfeitLoss | RESULT_FLAGS.walkoverWin)) !== 0;
    const opponent = opp > 0 ? teamName(findTeam(ls, opp) ?? { d: t.d, s: 0 }) : poolClubLabel(ls.seed, -opp - 1, t.d);
    const res = resOf(gf, ga), home = (flags & RESULT_FLAGS.home) !== 0;
    return {
      key: `${md}`, res, score: `${gf}–${ga}`, opponent, home, label: `MD ${md + 1}${friendly ? ' · friendly' : ''}`, walkover: wo, friendly,
      a11y: `Matchday ${md + 1}${friendly ? ', friendly' : ''}. ${verb[res]} ${gf} to ${ga}${wo ? ' by walkover' : ''} ${home ? 'against' : 'at'} ${opponent}.`,
    };
  });
  const history = [...t.hist].reverse().map((h): HistoryRow => {
    const [tag, tone] = seasonTag(h[8]);
    const pts = h[3] * 3 + h[4];
    const where = h[1] === 0 ? DEV_LABEL : `Div ${h[1]}`;
    const devWin = h[8] & SEASON_FLAGS.devGroupWin ? 'GROUP WIN' : null;
    return { key: `${h[0]}`, season: h[0], text: `${where} · ${ordinal(h[2])} · ${h[3]}W ${h[4]}D ${h[5]}L · ${pts} pts`, tag: tag ?? devWin, tone: tone ?? (devWin ? 'gold' : null) };
  });
  const status = D ? (isDevelopment(D.div, t) ? `${leagueName(t.d)} · ${DEV_LABEL}` : `${leagueName(t.d)} · Division ${D.div}`) : t.x !== undefined ? `Team dissolved in Season ${t.x}`
    : roster.length >= CFG.format[t.d] ? `Plays friendlies until Season ${ls.cal.season + 1}, then enters Division ${CFG.divisions[t.d]}`
    : `Needs ${CFG.format[t.d] - roster.length} more players to play (${formatLabel(t.d)})`;
  return {
    id, d: t.d, name: teamName(t), league: leagueName(t.d), format: formatLabel(t.d), season: ls.cal.season, div: D ? D.div : null, pos, n,
    played, toPlay: D ? Math.max(0, rounds(CFG) - ls.cal.round) : 0, pts: row ? points(row) : 0, form: t.form, registered: !!D, status,
    strength, divAvg: pool.length ? pool.reduce((a, b) => a + b, 0) / pool.length : null, roster: roster.length, need: CFG.format[t.d],
    table: D ? youthTable(g, ls, D) : [], legend: D ? zoneLegend(t.d, D.div) : null, next: D ? nextMatchOf(g, ls, D, id, strength) : null,
    recent, history, events: teamEvents(g, id), formerly: formerLetter(g, id),
    ambition: !UI_EXTRAS.nextAmbition || t.x !== undefined ? null : teamAmbition(ls, t, CFG, reg, { pos, n }).text,
    totals: { played: t.tot[0] + t.tot[1] + t.tot[2], w: t.tot[0], d: t.tot[1], l: t.tot[2], titles: t.ttl[0], promotions: t.ttl[1], bestDiv: t.best },
    senior: false,
  };
}

function seniorDetail(g: Game, ls: LeagueState, t: ClubTeam): TeamDetail {
  const L = g.league, el = leagueEligibility(g);
  const table = seniorTable(g);
  const me = table.find(r => r.own);
  const opp = nextOpponent(g);
  const form = L.reports.slice(-5).map(r => resOf(r.gf, r.ga)).join('');
  const recent = [...L.reports].reverse().slice(0, 6).map((r): RecentRow => {
    const res = resOf(r.gf, r.ga);
    return { key: `${r.id}`, res, score: `${r.gf}–${r.ga}`, opponent: r.opponent, home: true, label: `S${r.season} R${r.round}`, walkover: false, friendly: false,
      a11y: `Season ${r.season} round ${r.round}. ${verb[res]} ${r.gf} to ${r.ga} against ${r.opponent}.` };
  });
  const history = [...L.history].reverse().slice(0, 40).map((h): HistoryRow => ({
    key: `${h.season}`, season: h.season, text: `Div ${h.division} · ${ordinal(h.position)}`,
    tag: h.position === 1 ? 'CHAMPIONS' : h.promoted ? '▲ UP' : h.relegated ? '▼ DOWN' : null,
    tone: h.position === 1 ? 'gold' : h.promoted ? 'up' : h.relegated ? 'down' : null,
  }));
  const avg = L.opponents.length ? L.opponents.reduce((a, o) => a + o.strength, 0) / L.opponents.length : null;
  return {
    id: t.id, d: 4, name: 'Senior', league: leagueName(4), format: '11v11', season: L.season, div: L.division, pos: me ? me.pos : null, n: table.length,
    played: me?.p ?? 0, toPlay: Math.max(0, g.config.matchesPerSeason - L.round), pts: me?.pts ?? 0, form, registered: el.eligible,
    status: el.eligible ? `${leagueName(4)} · Division ${L.division}` : `Matches paused: ${el.reason}`,
    strength: clubStrength(g), divAvg: avg, roster: g.players.filter(p => p.department === 4).length, need: el.minimum,
    table, legend: { up: L.division > 1 ? 'Champion goes up' : 'Winner is champion', down: L.division < g.config.divisions ? 'Last place goes down' : 'Lowest division: nobody goes down' },
    next: el.eligible ? { round: L.round + 1, opponent: opp.name, home: true, winPct: winChance(g), walkover: false } : null,
    recent, history, events: [], formerly: null,
    ambition: !UI_EXTRAS.nextAmbition ? null : teamAmbition(ls, t, CFG, registeredIds(ls), { senior: { eligible: el.eligible, division: L.division } }).text,
    totals: { played: L.history.length * g.config.matchesPerSeason + L.round, w: 0, d: 0, l: 0, titles: t.ttl[0], promotions: t.ttl[1], bestDiv: L.best },
    senior: true,
  };
}

/** Stable ids of the active club teams of department d (for links from the Squad page). */
export const teamIdOf = (g: Game, d: number, s: number): number | null => {
  const ls = usableLeague(g);
  return ls?.teams.find(t => t.d === d && t.s === s && t.x === undefined)?.id ?? null;
};

// ---------------------------------------------------------------------------
// Early game: "Grow the matchday"
// ---------------------------------------------------------------------------
export type GrowStep = { key: string; title: string; detail: string; have: number; need: number; available: boolean };

/** Next steps that add teams to the matchday (shown while only Children A plays). */
export function growTheMatchday(g: Game): GrowStep[] {
  const children = g.players.filter(p => p.department === 0).length;
  const size = g.config.teamSize[0];
  const out: GrowStep[] = [];
  const ls = usableLeague(g);
  const childrenTeams = ls ? activeTeams(ls, 0).length : g.teams[0] ?? 1;
  if (children < CFG.format[0]) {
    out.push({ key: 'children-a', title: 'Children A enters the Local League', detail: `Needs ${CFG.format[0]} players (${formatLabel(0)})`, have: children, need: CFG.format[0], available: true });
  }
  out.push({ key: 'children-b', title: `Children ${teamLetter(childrenTeams)} forms with player ${childrenTeams * size + 1}`, detail: `${children} of ${childrenTeams * size + 1} Children players`, have: children, need: childrenTeams * size + 1, available: true });
  if (!g.unlocked[1]) out.push({ key: 'youth', title: `${leagueName(1)} opens with Youth`, detail: `Unlock Youth in Squad, then field ${CFG.format[1]} players (${formatLabel(1)})`, have: 0, need: 1, available: false });
  return out;
}

// ---------------------------------------------------------------------------
// Trophies (permanent archive, U8: no future tournaments shown)
// ---------------------------------------------------------------------------
export type TrophyItem = { key: string; kind: 'title' | 'promotion'; title: string; sub: string; count: number; reserve: boolean; team: string };
export type RecordItem = { key: string; label: string; value: string; sub: string };
export type GoalItem = { key: string; title: string; detail: string; done: boolean; progress: string };
export type BadgeItem = { key: string; title: string; tier: number; tiers: number; next: string | null; value: number };
export type TrophyView = {
  titles: number; promotions: number; matches: number; seasons: number;
  /** C5: locked club goals (Junior Double / Treble / Crown) with best progress so far. */
  goals: GoalItem[];
  /** C6: money-free badge ladders. */
  badges: BadgeItem[];
  latest: string | null;
  shelves: { d: number; label: string; items: TrophyItem[] }[];
  records: RecordItem[];
  empty: boolean;
};

export function trophyCabinet(g: Game): TrophyView | null {
  const ls = usableLeague(g);
  if (!ls) return null;
  const nameOf = (id: number) => { const t = id > 0 ? findTeam(ls, id) : undefined; return t ? teamName(t) : 'Former team'; };
  const reserveOf = (id: number) => (findTeam(ls, id)?.s ?? 0) > 0;
  const items: (TrophyItem & { d: number; last: number })[] = ls.arc.tro.filter(c => c[1] !== TROPHY_KIND.devGroup).map(c => {
    const [id, kind, d, div, count, first, last] = c;
    const title = kind === TROPHY_KIND.title ? (div === 1 ? `${leagueName(d)} champions` : `Division ${div} title`) : `Promoted from Div ${div}`;
    return {
      key: `${id}:${kind}:${d}:${div}`, d, last, kind: kind === TROPHY_KIND.title ? 'title' : 'promotion', title,
      sub: `${nameOf(id)} · ${count > 1 ? `${count}× · S${first}–S${last}` : `S${last}`}`, count, reserve: kind === TROPHY_KIND.title && reserveOf(id), team: nameOf(id),
    };
  });
  const shelves = DEPT_ORDER.map(d => ({
    d, label: DEPARTMENTS[d],
    items: items.filter(x => x.d === d).sort((a, b) => Number(a.kind === 'promotion') - Number(b.kind === 'promotion') || b.last - a.last),
  })).filter(s => s.items.length > 0);
  const titles = items.filter(x => x.kind === 'title').reduce((n, x) => n + x.count, 0);
  const promotions = items.filter(x => x.kind === 'promotion').reduce((n, x) => n + x.count, 0);
  const youthMatches = ls.teams.reduce((n, t) => n + t.tot[0] + t.tot[1] + t.tot[2], 0);
  const seniorMatches = g.league.history.length * g.config.matchesPerSeason + g.league.round;
  const latestItem = [...items].sort((a, b) => b.last - a.last || Number(a.kind === 'promotion') - Number(b.kind === 'promotion'))[0];

  const records: RecordItem[] = [];
  const bestOf = (key: 'bigWin' | 'winStreak' | 'unbeaten' | 'seasonPts') => {
    let best: { v: RecordSlot; d: number } | null = null;
    ls.rec.forEach((R, d) => { const v = R[key]; if (v.length && (!best || v[0] > (best.v as number[])[0])) best = { v, d }; });
    return best as { v: [number, number, number, number, number]; d: number } | null;
  };
  const bw = bestOf('bigWin');
  if (bw) records.push({ key: 'bigWin', label: 'Biggest win', value: `${Math.floor(bw.v[4] / 100)}–${bw.v[4] % 100}`, sub: `${nameOf(bw.v[1])} · S${bw.v[2]} MD ${bw.v[3]}` });
  const ws = bestOf('winStreak');
  if (ws) records.push({ key: 'winStreak', label: 'Longest winning run', value: plural(ws.v[0], 'win'), sub: `${nameOf(ws.v[1])} · S${ws.v[2]}` });
  const ub = bestOf('unbeaten');
  if (ub) records.push({ key: 'unbeaten', label: 'Longest unbeaten run', value: plural(ub.v[0], 'match', 'matches'), sub: `${nameOf(ub.v[1])} · S${ub.v[2]}` });
  const sp = bestOf('seasonPts');
  if (sp) records.push({ key: 'seasonPts', label: 'Most points in a season', value: `${sp.v[0]} pts`, sub: `${nameOf(sp.v[1])} · S${sp.v[2]}` });
  records.push(...scorerRecords(g));
  const senior = ls.arc.best[4];
  if (senior.length) records.push({ key: 'senior', label: 'Highest Senior finish', value: `${ordinal(senior[1])} · Div ${senior[0]}`, sub: `Season ${senior[2]}` });
  // C5 goals: per finished season, youth leagues won (any division) and Division 1 titles.
  const perSeason = new Map<number, { won: Set<number>; top: Set<number> }>();
  for (const tm of ls.teams) for (const h of tm.hist) {
    if (tm.d >= YOUTH_DEPTS || !(h[8] & SEASON_FLAGS.champion)) continue;
    const e = perSeason.get(h[0]) ?? { won: new Set<number>(), top: new Set<number>() };
    e.won.add(tm.d); if (h[1] === 1) e.top.add(tm.d);
    perSeason.set(h[0], e);
  }
  const bestWon = Math.max(0, ...[...perSeason.values()].map(e => e.won.size));
  const bestTop = Math.max(0, ...[...perSeason.values()].map(e => e.top.size));
  const whenWon = (n: number) => [...perSeason.entries()].filter(([, e]) => e.won.size >= n).map(([s]) => s).sort((a, b) => a - b)[0];
  const whenTop = [...perSeason.entries()].filter(([, e]) => e.top.size >= YOUTH_DEPTS).map(([s]) => s).sort((a, b) => a - b)[0];
  const goals: GoalItem[] = UI_EXTRAS.goals ? [
    { key: 'double', title: 'Junior Double', detail: 'Win two youth leagues in the same season', done: bestWon >= 2, progress: bestWon >= 2 ? `Won in Season ${whenWon(2)}` : `Best: ${bestWon} of 2 in one season` },
    { key: 'treble', title: 'Junior Treble', detail: 'Win three youth leagues in the same season', done: bestWon >= 3, progress: bestWon >= 3 ? `Won in Season ${whenWon(3)}` : `Best: ${bestWon} of 3 in one season` },
    { key: 'crown', title: 'Junior Crown', detail: 'Win Division 1 of all four youth leagues in the same season', done: bestTop >= YOUTH_DEPTS, progress: whenTop ? `Won in Season ${whenTop}` : `Best: ${bestTop} of 4 in one season` },
  ] : [];
  const ladderOf = (key: string, title: string, value: number, tiers: number[], unit: string): BadgeItem => {
    const tier = tiers.filter(x => value >= x).length;
    return { key, title, tier, tiers: tiers.length, value, next: tier < tiers.length ? `${value}/${tiers[tier]} ${unit}` : null };
  };
  const badges: BadgeItem[] = UI_EXTRAS.badges ? [
    ladderOf('titles', 'Title collector', titles, [1, 5, 25, 100], 'titles'),
    ladderOf('promotions', 'Climber', promotions, [1, 10, 50, 200], 'promotions'),
    ladderOf('matches', 'Matchday regular', youthMatches + seniorMatches, [100, 1000, 10000, 50000], 'matches'),
    ladderOf('seasons', 'Club history', ls.arc.seasons, [5, 25, 100, 500], 'seasons'),
  ] : [];
  return {
    goals, badges,
    titles, promotions, matches: youthMatches + seniorMatches, seasons: ls.arc.seasons,
    latest: latestItem ? `${latestItem.title} · ${latestItem.team} · S${latestItem.last}` : null,
    shelves, records, empty: items.length === 0,
  };
}

// ---------------------------------------------------------------------------
// C1 Homegrown + career trail, C4 Top Scorer of the Season (core: ls.car / ls.tsc)
// ---------------------------------------------------------------------------
/** Shown with every Top Scorer line, so the award is never a mystery. */
export const TOP_SCORER_RULE = 'Most league goals in the season; ties go to fewer matches.';

const careerIndex = memoBy((g: Game) => [g.ls], (g: Game): Map<number, Career> => {
  const ls = usableLeague(g);
  return new Map((ls?.car ?? []).map(c => [c.id, c]));
});

export type CareerView = {
  /** Tracked by the league from Children (never assumed for players that existed before). */
  homegrown: boolean;
  /** False when the path before `k` is unknown (o = 1): the trail says "Tracked from …". */
  fullPath: boolean;
  /** "Children → Youth → Talent" or "Tracked from Youth → Talent". */
  trail: string;
  apps: number;
  goals: number;
  /** One line per department spell, oldest first. */
  stints: { key: string; dept: string; team: string | null; from: number; apps: number; goals: number }[];
  /** Current-season league numbers of the current department ("7 goals in 6 matches"). */
  season: string | null;
  a11y: string;
};

const goalsIn = (goals: number, apps: number) => `${plural(goals, 'goal')} in ${plural(apps, 'match', 'matches')}`;

/** Career of one current player, or null when the league has not seen the player yet (a
 *  career starts at the next matchday). Nothing is invented: unknown paths are labelled. */
export function careerOf(g: Game, playerId: number): CareerView | null {
  if (!UI_EXTRAS.careers) return null;
  const ls = usableLeague(g);
  const c = careerIndex(g).get(playerId);
  if (!ls || !c || !c.st.length) return null;
  const depts: number[] = [];
  for (const s of c.st) if (depts[depts.length - 1] !== s[0]) depts.push(s[0]);
  const fullPath = c.o !== 1;
  const names = depts.map(d => DEPARTMENTS[d]);
  const trail = fullPath ? names.join(' → ') : `Tracked from ${names.join(' → ')}`;
  const [apps, goals] = careerTotals(c);
  const cur = c.st[c.st.length - 1];
  const seasonKey = cur[0] === 4 ? g.league.season : ls.cal.season;
  const season = c.cs[0] === seasonKey && c.cs[1] > 0 ? `This season: ${goalsIn(c.cs[2], c.cs[1])}` : null;
  const homegrown = isHomegrown(c);
  const stints = c.st.map((s, i) => {
    const t = s[1] > 0 ? findTeam(ls, s[1]) : undefined;
    return { key: `${i}:${s[0]}`, dept: DEPARTMENTS[s[0]], team: t ? (t.d === 4 ? 'Senior' : `first team ${DEPARTMENTS[t.d]} ${teamLetter(t.s)}`) : null, from: s[2], apps: s[3], goals: s[4] };
  });
  const a11y = `${homegrown ? 'Homegrown. ' : ''}Career: ${trail.replace(/ → /g, ', then ')}. ${plural(apps, 'league match', 'league matches')}, ${plural(goals, 'goal')}.`;
  return { homegrown, fullPath, trail, apps, goals, stints, season, a11y };
}

/** Compact row data for the squad list: chip + one-line trail. Cheap (map lookup). */
export function careerLine(g: Game, playerId: number): { homegrown: boolean; text: string } | null {
  const v = careerOf(g, playerId);
  if (!v) return null;
  return { homegrown: v.homegrown, text: `${v.trail} · ${plural(v.apps, 'app')} · ${plural(v.goals, 'goal')}` };
}

export type TopScorerLine = { key: string; d: number; dept: string; season: number; name: string; playerId: number; goals: number; apps: number; text: string; current: boolean; a11y: string };

/** C4: the current race (leader so far) of department d, or null when nobody has scored. */
export function topScorerRace(g: Game, d: number): TopScorerLine | null {
  const ls = usableLeague(g);
  if (!ls || !UI_EXTRAS.topScorer) return null;
  const key = d === 4 ? g.league.season : ls.cal.season;
  const c = seasonTopScorer(ls, d, key);
  if (!c) return null;
  const text = goalsIn(c.cs[2], c.cs[1]);
  return { key: `race:${d}`, d, dept: DEPARTMENTS[d], season: key, name: c.n, playerId: c.id, goals: c.cs[2], apps: c.cs[1], text, current: true,
    a11y: `Top scorer so far this season in ${DEPARTMENTS[d]}: ${c.n}, ${text}.` };
}

/** C4: Top Scorer of the Season per department (latest finished season first) + the races. */
export function topScorers(g: Game): { races: TopScorerLine[]; winners: TopScorerLine[]; rule: string } | null {
  const ls = usableLeague(g);
  if (!ls || !UI_EXTRAS.topScorer) return null;
  const races = DEPT_ORDER.map(d => topScorerRace(g, d)).filter((x): x is TopScorerLine => !!x);
  const winners = [...(ls.tsc ?? [])].reverse().slice(0, 10).map(([season, d, pid, goals, apps, , name]): TopScorerLine => {
    const text = goalsIn(goals, apps);
    return { key: `${season}:${d}`, d, dept: DEPARTMENTS[d], season, name, playerId: pid, goals, apps, text, current: false,
      a11y: `Top Scorer of the Season, ${DEPARTMENTS[d]}, season ${season}: ${name}, ${text}.` };
  });
  return { races, winners, rule: TOP_SCORER_RULE };
}

/** Name of a player id from careers, alumni or the scorer list (records store ids only). */
function playerNameIn(ls: LeagueState, id: number): string {
  return ls.car?.find(c => c.id === id)?.n ?? ls.alu?.find(a => a[0] === id)?.[1] ?? ls.tsc?.find(t => t[2] === id)?.[6] ?? 'Former player';
}

/** Scorer records (most league goals by one player in a season) per department. */
export function scorerRecords(g: Game): RecordItem[] {
  const ls = usableLeague(g);
  if (!ls || !UI_EXTRAS.topScorer) return [];
  const out: RecordItem[] = [];
  ls.rec.forEach((R, d) => {
    const v = R.scorer;
    if (!v || !v.length) return;
    out.push({ key: `scorer:${d}`, label: `Most goals in a season · ${DEPARTMENTS[d]}`, value: plural(v[0], 'goal'), sub: `${playerNameIn(ls, v[1])} · S${v[2]} · ${plural(v[4], 'match', 'matches')}` });
  });
  return out;
}

// ---------------------------------------------------------------------------
// Season events (A2 letters by standing, blocked promotions, tier moves)
// ---------------------------------------------------------------------------
export type TeamEvent = { key: string; season: number; text: string; kind: number };

/** Honest season events of one team, newest first. Team names use today's letters, except
 *  the letter change itself, which names both letters. */
export function teamEvents(g: Game, id: number): TeamEvent[] {
  const ls = usableLeague(g);
  if (!ls) return [];
  const nameOf = (tid: number) => { const t = tid > 0 ? findTeam(ls, tid) : undefined; return t ? teamName(t) : 'another team'; };
  return (ls.sev ?? []).filter(e => e[2] === id).map(([season, kind, , d, a, b], i): TeamEvent => {
    const dept = DEPARTMENTS[d];
    const text = kind === SEASON_EVENT.relabel ? `Became ${dept} ${teamLetter(b)} (was ${dept} ${teamLetter(a)}): letters follow the standing`
      : kind === SEASON_EVENT.blocked ? `Earned Division ${a}, but ${nameOf(b)} holds the club's place there`
      : kind === SEASON_EVENT.movedDown ? `Moved to Division ${a}: ${nameOf(b)} kept the club's place`
      : kind === SEASON_EVENT.withdrew ? `Withdrew: could not field ${formatLabel(d)}`
      : kind === SEASON_EVENT.toLadder ? `Joined the ladder in Division ${a}`
      : kind === SEASON_EVENT.toDevelopment ? `Moved to the ${DEV_LABEL}`
      : 'Season change';
    return { key: `${season}:${kind}:${i}`, season, text, kind };
  }).reverse();
}

/** "Was Youth B last season" when the letter changed at the latest season start. */
export function formerLetter(g: Game, id: number): string | null {
  const ls = usableLeague(g);
  if (!ls) return null;
  const e = [...(ls.sev ?? [])].reverse().find(x => x[2] === id && x[1] === SEASON_EVENT.relabel);
  if (!e || e[0] < ls.cal.season) return null;
  return `Was ${DEPARTMENTS[e[3]]} ${teamLetter(e[4])} last season`;
}

// ---------------------------------------------------------------------------
// Squad › Team view: the league's allocation is the source of truth (open point 5)
// ---------------------------------------------------------------------------
export type SquadTeam = { id: number; name: string; status: string; players: Player[]; starters: number; need: number };
export type SquadTeams = { teams: SquadTeam[]; spare: Player[]; label: Map<number, string> };

/** Who plays for which league team right now (same allocation as the matchday), plus a
 *  per-player label for the department list. Engine `p.team` is not used. */
export const squadTeams = memoBy((g: Game) => [g.ls, g.players, g.config], (g: Game) => {
  const out = new Map<number, SquadTeams>();
  const ls = usableLeague(g);
  if (!ls) return out;
  const reg = registeredIds(ls);
  const groups = new Map<number, DivState>();
  for (const D of ls.divs) groups.set(D.m.find(x => x > 0)!, D);
  for (let d = 0; d < YOUTH_DEPTS; d++) {
    const order = leagueOrder(ls, d, reg);
    const rosters = allocate(g, d, order, CFG.allocation, CFG.format[d]);
    const need = CFG.format[d];
    const used = new Set<number>();
    const label = new Map<number, string>();
    const teams: SquadTeam[] = order.map(t => {
      const players = rosters.get(t.id) ?? [];
      const D = groups.get(t.id);
      const name = teamName(t);
      players.forEach((p, i) => { used.add(p.id); label.set(p.id, `${name} · ${i < need ? 'starter' : 'bench'}`); });
      const status = D ? (isDevelopment(D.div, t) ? DEV_LABEL : `Division ${D.div}`) : players.length >= need ? 'Friendlies' : `Needs ${need - players.length} more to play`;
      return { id: t.id, name, status, players, starters: Math.min(need, players.length), need };
    });
    const spare = g.players.filter(p => p.department === d && !used.has(p.id)).sort((a, b) => b.level - a.level || a.id - b.id);
    for (const p of spare) label.set(p.id, 'Training squad · no team yet');
    out.set(d, { teams, spare, label });
  }
  return out;
});

// ---------------------------------------------------------------------------
// Scalable team overview (Squad › Team view): five departments, A–C ladder first, the rest
// in a nested Development League section. Built for 5–100+ teams.
// ---------------------------------------------------------------------------
/** A team's identity on screen. PLACEHOLDER SHAPE for permanent names (core, pending): today
 *  `name` is "Youth A" and `role` the ladder letter; when core adds a permanent name, only
 *  this function changes (name = permanent name, role = the A/B/C letter of the season). */
export function teamIdentity(t: Pick<ClubTeam, 'd' | 's' | 't'>): { name: string; role: string | null } {
  if (t.d >= YOUTH_DEPTS) return { name: 'Senior', role: null };
  return { name: teamName(t), role: t.t === 1 ? null : teamLetter(t.s) };
}

export type OverviewTeam = {
  id: number; name: string; role: string | null; status: string; pos: number | null;
  players: number; need: number; short: boolean; development: boolean; playerIds: number[];
};
export type OverviewDept = {
  d: number; label: string; teams: number; players: number;
  ladder: OverviewTeam[];
  /** Development League teams (any number), collapsed by default. */
  dev: { count: number; best: string | null; playing: number; teams: OverviewTeam[] } | null;
  /** Players without a team this matchday (training squad). */
  spareIds: number[];
};

/** Memoised on the inputs it reads (ls, players, config, Senior division): stable references
 *  across ticks, so collapsed sections never re-render on the 1 s tick. */
export const teamOverview = memoBy((g: Game) => [g.ls, g.players, g.config, g.league.division, g.unlocked], (g: Game): OverviewDept[] => {
  const ls = usableLeague(g);
  const sq = squadTeams(g);
  const out: OverviewDept[] = [];
  const groups = new Map<number, DivState>();
  if (ls) for (const D of ls.divs) groups.set(D.m.find(x => x > 0)!, D);
  for (let d = 0; d < DEPARTMENTS.length; d++) {
    const deptPlayers = g.players.filter(p => p.department === d);
    if (!g.unlocked[d] && !deptPlayers.length) { out.push({ d, label: DEPARTMENTS[d], teams: 0, players: 0, ladder: [], dev: null, spareIds: [] }); continue; }
    if (d >= YOUTH_DEPTS) {
      const sen = ls?.teams.find(t => t.d === 4 && t.x === undefined);
      const el = leagueEligibility(g);
      const team: OverviewTeam = { id: sen?.id ?? 0, name: 'Senior', role: null, status: el.eligible ? `${leagueName(4)} · Div ${g.league.division}` : 'Matches paused',
        pos: null, players: deptPlayers.length, need: el.minimum, short: !el.eligible, development: false, playerIds: deptPlayers.map(p => p.id) };
      out.push({ d, label: DEPARTMENTS[d], teams: deptPlayers.length ? 1 : 0, players: deptPlayers.length, ladder: deptPlayers.length ? [team] : [], dev: null, spareIds: [] });
      continue;
    }
    const st = sq.get(d);
    const byId = new Map((st?.teams ?? []).map(t => [t.id, t]));
    const act = ls ? activeTeams(ls, d).sort((a, b) => a.s - b.s || a.id - b.id) : [];
    const card = (t: ClubTeam): OverviewTeam => {
      const s = byId.get(t.id);
      const D = groups.get(t.id);
      const pos = D ? positionIn(ls!, D, t.id, g.club.name) : null;
      const n = s?.players.length ?? 0, need = CFG.format[d];
      const dev = t.t === 1;
      const status = D ? (dev ? `Development · ${ordinal(pos!)} of ${D.m.length}` : `Div ${D.div} · ${ordinal(pos!)} of ${D.m.length}`)
        : n >= need ? 'Friendlies until next season' : `Needs ${need - n} more to play`;
      return { id: t.id, ...teamIdentity(t), status, pos, players: n, need, short: n < need, development: dev, playerIds: (s?.players ?? []).map(p => p.id) };
    };
    const ladder = act.filter(t => t.t !== 1).map(card);
    const devTeams = act.filter(t => t.t === 1).map(card);
    const playing = devTeams.filter(t => t.pos !== null);
    const bestPos = playing.length ? Math.min(...playing.map(t => t.pos!)) : null;
    const leaders = playing.filter(t => t.pos === 1).length;
    const best = bestPos === null ? null : bestPos === 1 ? `${plural(leaders, 'group leader')}` : `best: ${ordinal(bestPos)} in its group`;
    out.push({ d, label: DEPARTMENTS[d], teams: act.length, players: deptPlayers.length, ladder, dev: devTeams.length ? { count: devTeams.length, best, playing: playing.length, teams: devTeams } : null, spareIds: (st?.spare ?? []).map(p => p.id) });
  }
  return out;
});
