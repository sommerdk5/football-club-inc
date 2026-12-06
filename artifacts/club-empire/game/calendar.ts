// WP05: one public club calendar (Master spec A §6.6 A-UX-50-52, §7.1-7.2 A-FIX-01-05, 10-13).
//
// "Season N" is the SENIOR season (the club year) everywhere. Before the senior league has played
// its first match the club is in "Pre-season" (club season 0). Youth tournaments keep their own
// internal season key (ls.cal.season, 10 rounds) and are shown as "Youth round x/10"; finished
// youth seasons are shown under the club season in which they ended (`clubSeasonOfYouth`), with
// "Y{n}" added only where two youth seasons ended in the same club season.
//
// Pure: no React, no writes, no clock. The calendar is derived only from matchdays played in the
// app (A-UX-52): nothing is predicted or played offline. The youth -> club mapping reads the
// `clk` checkpoints when they exist; without them (section missing or not filled yet) the same
// backfill is computed on the fly, so the result is identical to a freshly filled section.
import type { Game } from './engine';
import { LEAGUE_CONFIG, rounds, type LeagueConfig } from './league/config';
import { LS_REV } from './league/types';
import { youthSeasonLabelOn, type CalendarEventId } from './calendarFlags';
import {
  clkCatchUp, clkFilled, fillClk, matchesPerSeasonOf, predictAt, seniorIndex, youthPlayedTotal,
  type ClkCheckpoint, type ClkV1,
} from './save/clk';

type CalGame = Pick<Game, 'league' | 'config'> & { ls?: Game['ls']; clk?: unknown };

/** The two clocks of a save, as one value (cheap: O(checkpoints)). */
export type ClubClock = {
  /** Senior matches per season (12 in RC). */
  mps: number;
  /** Youth rounds per youth season (10 in RC). */
  rounds: number;
  /** Checkpoints (stored, or the on-the-fly backfill). */
  cp: readonly ClkCheckpoint[];
  /** Youth matchday counter (next youth matchday to play); -1 without a league. */
  md: number;
  /** Youth matchday on which youth season 1 started (md - matchdays of earlier seasons). */
  youthBase: number;
  youthSeason: number;
  youthRound: number;
  /** Current club season (0 = pre-season). */
  season: number;
};

/** The senior league has played at least one match (otherwise: pre-season). */
export const seniorStarted = (g: Pick<Game, 'league'>) => g.league.season > 1 || g.league.round > 0 || g.league.history.length > 0;
/** Current public season number: the senior season, 0 in pre-season. */
export const currentClubSeason = (g: Pick<Game, 'league'>) => (seniorStarted(g) ? g.league.season : 0);

export function clubClock(g: CalGame, cfg: LeagueConfig = LEAGUE_CONFIG): ClubClock {
  const ls = g.ls && g.ls.rev === LS_REV ? g.ls : null;
  const R = rounds(cfg), mps = matchesPerSeasonOf(g);
  const clk = clkFilled(g.clk) ? g.clk : fillClk(g);
  const md = ls ? ls.cal.md : -1;
  const youthSeason = ls ? ls.cal.season : 0, youthRound = ls ? ls.cal.round : 0;
  return { mps, rounds: R, cp: clk.cp, md, youthBase: md - ((youthSeason - 1) * R + youthRound), youthSeason, youthRound, season: currentClubSeason(g) };
}

/** Club season (0 = pre-season) in which youth matchday m was played. */
export function clubSeasonAtMd(clock: ClubClock, m: number): number {
  if (m >= clock.md) return clock.season;
  const p = predictAt(clock.cp, m, clock.mps);
  if (!p) return clock.season;
  if (p.idx < 0 || (p.active === 0 && p.idx === 0)) return 0;
  return Math.min(clock.season, Math.floor(p.idx / clock.mps) + 1);
}

/** Club season of youth season `ys`: the club season of its last matchday ('end', default: when
 *  titles were decided) or of its first matchday ('start'). In-progress seasons: current season. */
export function clubSeasonOfYouthAt(clock: ClubClock, ys: number, at: 'end' | 'start' = 'end'): number {
  const m = clock.youthBase + (at === 'end' ? ys * clock.rounds - 1 : (ys - 1) * clock.rounds);
  return clubSeasonAtMd(clock, m);
}

/** Another FINISHED youth season ended in the same club season: such labels get "Y{n}" (R1). */
export function youthSeasonAmbiguous(clock: ClubClock, ys: number): boolean {
  const s = clubSeasonOfYouthAt(clock, ys);
  return (ys > 1 && clubSeasonOfYouthAt(clock, ys - 1) === s) || (ys + 1 < clock.youthSeason && clubSeasonOfYouthAt(clock, ys + 1) === s);
}

// ---------------------------------------------------------------------------
// Labels (A-FIX-01-03, owner §15 nr. 1)
// ---------------------------------------------------------------------------
export const PRE_SEASON = 'Pre-season';
export const PRE_SEASON_DETAIL = 'Season 1 starts when your senior team is ready';
/** "Season 8" / "Pre-season". */
export const seasonLabel = (season: number) => (season > 0 ? `Season ${season}` : PRE_SEASON);
/** "S8" / "Pre". */
export const seasonShort = (season: number) => (season > 0 ? `S${season}` : 'Pre');
/** "Youth round 4/10" (round = matchdays already played this youth season, 0-based next). */
export const youthRoundLabel = (round: number, total: number) => `Youth round ${Math.min(round + 1, total)}/${total}`;

/** Round 3 D5: "Youth season 13 · Round 4/10" (A-FIX-02 wording; ys = the internal youth season
 *  key ls.cal.season, shown as is, never renumbered). */
export const youthSeasonRoundLabel = (youthSeason: number, round: number, total: number) =>
  `Youth season ${youthSeason} · Round ${Math.min(round + 1, total)}/${total}`;
/** Youth part of the League labels: "Youth round 4/10", or with calendar.youthSeasonLabel
 *  "Youth season 13 · Round 4/10" (short: "Y13 · Round 4/10", owner decision 6 "Y31" form). */
export const youthPartLabel = (youthSeason: number, round: number, total: number, withYouthSeason: boolean = youthSeasonLabelOn(), short = false) =>
  (!withYouthSeason ? youthRoundLabel(round, total)
    : short ? `Y${youthSeason} · Round ${Math.min(round + 1, total)}/${total}` : youthSeasonRoundLabel(youthSeason, round, total));

/** Hub header (S1): "Season 8 · Youth round 4/10" / "Pre-season · Youth round 4/10"; with
 *  calendar.youthSeasonLabel (D5) "Season 8 · Youth season 13 · Round 4/10". "Season N" is always
 *  the senior season. */
export function hubSeasonLabel(g: CalGame, cfg: LeagueConfig = LEAGUE_CONFIG, withYouthSeason: boolean = youthSeasonLabelOn()): string {
  return hubSeasonLabels(g, cfg, withYouthSeason).full;
}
/** Both forms of the hub header; `short` = `full` unless the youth season is shown (D5 review R2). */
export function hubSeasonLabels(g: CalGame, cfg: LeagueConfig = LEAGUE_CONFIG, withYouthSeason: boolean = youthSeasonLabelOn()): { full: string; short: string } {
  const ls = g.ls && g.ls.rev === LS_REV ? g.ls : null;
  const head = seasonLabel(currentClubSeason(g));
  if (!ls) return { full: head, short: head };
  return {
    full: `${head} · ${youthPartLabel(ls.cal.season, ls.cal.round, rounds(cfg), withYouthSeason)}`,
    short: `${head} · ${youthPartLabel(ls.cal.season, ls.cal.round, rounds(cfg), withYouthSeason, true)}`,
  };
}

// ---------------------------------------------------------------------------
// Counters (A-FIX-10-13)
// ---------------------------------------------------------------------------
/** A-FIX-10: senior league matches played, not limited by the 120-season history ring. */
export const seniorMatchesPlayed = (g: Pick<Game, 'league' | 'config'>) => seniorIndex(g.league.season, g.league.round, matchesPerSeasonOf(g));

/** A-FIX-11/12: permanent youth matches played (walkovers excluded). Uses `clk` when present
 *  (caught up for play elsewhere), otherwise today's teams. */
export function youthMatchesPlayed(g: CalGame): number {
  if (g.clk !== undefined && clkFilled(g.clk)) return clkCatchUp(g.clk, g).ym;
  return youthPlayedTotal(g.ls && g.ls.rev === LS_REV ? g.ls : null);
}

/** Review R1: the corrected counters need the permanent counter in `clk`. Without a filled section
 *  (save.partASections off, or not integrated yet) the trophy cabinet keeps the exact RC formulas,
 *  so nothing it shows can drop because of WP05. */
export const countersHaveClk = (g: CalGame) => g.clk !== undefined && clkFilled(g.clk);

/** Review R3: the old "Matchday regular" value kept from the backfill (tiers reached stay). */
export function legacyMatchesValue(g: CalGame): number {
  if (g.clk !== undefined && clkFilled(g.clk)) return clkCatchUp(g.clk, g).hm ?? 0;
  return 0;
}

/** A-FIX-13: "Club history" = finished senior seasons. */
export const clubHistorySeasons = (g: Pick<Game, 'league'>) => Math.max(0, g.league.season - 1);
/** The old "Club history" value kept from the backfill (badge tiers reached stay reached). */
export function legacyHistorySeasons(g: CalGame): number {
  if (g.clk !== undefined && clkFilled(g.clk)) return g.clk.hs;
  return g.ls && g.ls.rev === LS_REV ? g.ls.arc.seasons : 0;
}

// ---------------------------------------------------------------------------
// The club calendar (A-UX-50/51): an extendable event list, newest first
// ---------------------------------------------------------------------------
export type CalendarEvent = {
  key: string;
  type: CalendarEventId;
  /** Club season (0 = pre-season). */
  season: number;
  /** Position on the club timeline (senior match index; youth matchdays map onto it). */
  at: number;
  title: string;
  detail: string;
};

const TYPE_ORDER: Record<CalendarEventId, number> = { seasonStart: 0, seniorMatchday: 1, youthRound: 2, seasonEnd: 3 };

/**
 * Recent events from what was played in the app: senior matchdays (last match reports), youth
 * rounds (last `youthRounds` matchdays), season ends and starts. Sorted on one club timeline.
 * Part B adds event types (birthdays, cup rounds, ...) by appending producers here.
 */
export function clubCalendar(g: CalGame, opts: { limit?: number; youthRounds?: number } = {}, cfg: LeagueConfig = LEAGUE_CONFIG): CalendarEvent[] {
  const clock = clubClock(g, cfg);
  const L = g.league, mps = clock.mps;
  const out: CalendarEvent[] = [];
  for (const r of L.reports) {
    const at = seniorIndex(r.season, r.round - 1, mps);
    out.push({ key: `senior:${r.id}`, type: 'seniorMatchday', season: r.season, at, title: `Senior matchday · Round ${r.round}/${mps}`, detail: `${r.gf}–${r.ga} vs ${r.opponent}` });
  }
  for (const h of L.history.slice(-3)) {
    const end = seniorIndex(h.season, mps - 1, mps);
    out.push({ key: `end:${h.season}`, type: 'seasonEnd', season: h.season, at: end, title: `${seasonLabel(h.season)} finished`, detail: `Division ${h.division} · position ${h.position}` });
    out.push({ key: `start:${h.season + 1}`, type: 'seasonStart', season: h.season + 1, at: end + 1, title: `${seasonLabel(h.season + 1)} started`, detail: `Division ${h.promoted ? h.division - 1 : h.relegated ? h.division + 1 : h.division}` });
  }
  if (clock.md > 0) {
    const n = Math.min(clock.md, Math.max(0, opts.youthRounds ?? 3));
    for (let m = clock.md - n; m < clock.md; m++) {
      const off = m - clock.youthBase;
      const ys = Math.floor(off / clock.rounds) + 1, round = (off % clock.rounds) + 1;
      const p = predictAt(clock.cp, m, mps);
      const season = clubSeasonAtMd(clock, m);
      out.push({ key: `youth:${m}`, type: 'youthRound', season, at: p ? Math.max(-1, p.idx) : seniorIndex(L.season, L.round, mps), title: `Youth round ${round}/${clock.rounds}`, detail: `Matchday ${m + 1}` });
      if (round === clock.rounds) out.push({ key: `yend:${ys}`, type: 'seasonEnd', season, at: p ? Math.max(-1, p.idx) : 0, title: 'Youth season finished', detail: `Youth tournaments decided · ${seasonLabel(season)}` });
    }
  }
  out.sort((a, b) => b.at - a.at || TYPE_ORDER[b.type] - TYPE_ORDER[a.type] || (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
  return out.slice(0, Math.max(0, opts.limit ?? 20));
}

export type { ClkV1 };
