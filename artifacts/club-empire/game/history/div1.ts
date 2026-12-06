// L2 (round 3, flag history.div1Records): Division 1 records for the Senior team. A pure view over
// data the save ALREADY holds; nothing is written, cached or backfilled.
//  - g.league.history: one row per finished Senior season (division, position, promoted, relegated).
//    It is a ring of the latest 120 seasons (engine.ts endSeason), so everything counted from it is
//    only complete while it still reaches back far enough. When it does not, the view says
//    "since Season X" and never extrapolates.
//  - ls.arc.tro / ls.arc.best[4]: the permanent trophy archive (never trimmed). Used for the first
//    arrival in Division 1 (a promotion from Division 2) and the best Senior finish.
// Completeness: the ring covers every Division 1 season when it still starts at Season 1, or when
// the club's first arrival in Division 1 (permanent archive) lies inside the ring and that archive
// was written from Season 1 on (the Senior team did not exist before the league system: cm !== -1).
// A save that had more than 120 seasons before the league system existed is never called complete.

import { ordinal, type Game, type SeasonRecord } from '../engine';
import { usableLeague } from '../league/views';
import { TROPHY_KIND } from '../league/types';

const SENIOR = 4;

export type Div1Stay = { seasons: number; from: number; to: number; /** Starts at the ring's edge: the real stay may be longer. */ atLeast: boolean };
export type Div1Return = { away: number; down: number; back: number };
export type Div1Coverage = { complete: boolean; /** Oldest kept Senior season (null = no finished season). */ since: number | null };
export type Div1Records = {
  /** The Senior team has reached Division 1 at some point (g.league.best, permanent). */
  reached: boolean;
  /** Best division ever (g.league.best). */
  bestDivision: number;
  inDiv1Now: boolean;
  /** Finished Division 1 seasons in the kept history. */
  seasons: number;
  longest: Div1Stay | null;
  /** The current stay including the season being played now (null when not in Division 1). */
  current: { season: number; from: number; atLeast: boolean } | null;
  /** Best finish in Division 1. allTime = from the permanent archive (ls.arc.best). */
  best: { position: number; season: number; allTime: boolean } | null;
  /** Fewest seasons outside Division 1 between a relegation from it and the return. */
  fastestReturn: Div1Return | null;
  /** First season played in Division 1 (only when it is known for certain). */
  firstSeason: number | null;
  coverage: Div1Coverage;
};

/** Seasons are consecutive when their numbers are (the ring never has gaps, but be safe). */
function runs(h: SeasonRecord[]): { from: number; to: number; seasons: number }[] {
  const out: { from: number; to: number; seasons: number }[] = [];
  let cur: { from: number; to: number; seasons: number } | null = null;
  for (const s of h) {
    if (s.division === 1 && cur && s.season === cur.to + 1) { cur.to = s.season; cur.seasons++; continue; }
    if (cur) { out.push(cur); cur = null; }
    if (s.division === 1) cur = { from: s.season, to: s.season, seasons: 1 };
  }
  if (cur) out.push(cur);
  return out;
}

export function div1Records(g: Game): Div1Records {
  const h = [...g.league.history].sort((a, b) => a.season - b.season);
  const ls = usableLeague(g);
  const oldest = h.length ? h[0].season : null;
  const seniorTeams = ls ? ls.teams.filter(t => t.d === SENIOR) : [];
  const archiveFromStart = !!ls && seniorTeams.length > 0 && seniorTeams.every(t => t.cm !== -1);
  // Promotions out of Division 2 = arrivals in Division 1 (permanent archive, all Senior team ids).
  const arrivals = ls ? ls.arc.tro.filter(c => c[2] === SENIOR && c[1] === TROPHY_KIND.promotion && c[3] === 2) : [];
  const firstArrival = arrivals.length ? Math.min(...arrivals.map(c => c[5])) : null;
  // The archive holds every Senior season when it was written from Season 1 on: either the Senior
  // team was created by this league system, or the ring still starts at Season 1 (it only moves
  // forward, so it also started there when a migrated save was mirrored).
  const archiveComplete = archiveFromStart || oldest === null || oldest === 1;
  const complete = oldest === null || oldest === 1
    || (archiveComplete && (firstArrival === null ? g.league.best > 1 : firstArrival >= oldest));
  const coverage: Div1Coverage = { complete, since: oldest };

  const rs = runs(h);
  const edge = (from: number) => !complete && from === oldest;
  const longestRun = rs.reduce<typeof rs[number] | null>((b, r) => (!b || r.seasons > b.seasons ? r : b), null);
  const longest = longestRun ? { ...longestRun, atLeast: edge(longestRun.from) } : null;

  const inDiv1Now = g.league.division === 1;
  const last = rs.at(-1);
  const lastSeason = h.at(-1)?.season ?? 0;
  const current = inDiv1Now
    ? last && last.to === lastSeason
      ? { season: last.seasons + 1, from: last.from, atLeast: edge(last.from) }
      : { season: 1, from: g.league.season, atLeast: false }
    : null;

  let fastestReturn: Div1Return | null = null;
  for (let i = 0; i < h.length; i++) {
    const s = h[i];
    if (s.division !== 1 || !s.relegated) continue;
    const back = h.slice(i + 1).find(x => x.division === 1) ?? (inDiv1Now && h.slice(i + 1).every(x => x.division !== 1) ? { season: g.league.season } : null);
    if (!back) continue;
    const away = back.season - s.season - 1;
    if (!fastestReturn || away < fastestReturn.away) fastestReturn = { away, down: s.season, back: back.season };
  }

  const arcBest = ls?.arc.best[SENIOR] ?? [];
  let best: Div1Records['best'] = null;
  if (archiveComplete && arcBest.length && arcBest[0] === 1) best = { position: arcBest[1], season: arcBest[2], allTime: true };
  else {
    const d1 = h.filter(s => s.division === 1).sort((a, b) => a.position - b.position || a.season - b.season)[0];
    if (d1) best = { position: d1.position, season: d1.season, allTime: complete };
  }

  // First season in Division 1: certain only from a complete picture.
  const firstInRing = h.find(s => s.division === 1)?.season ?? null;
  const firstSeason = complete
    ? firstArrival !== null && archiveComplete ? firstArrival + 1 : firstInRing ?? (inDiv1Now ? g.league.season : null)
    : null;

  return {
    reached: g.league.best <= 1, bestDivision: g.league.best, inDiv1Now,
    seasons: h.filter(s => s.division === 1).length, longest, current, best, fastestReturn, firstSeason, coverage,
  };
}

export type Div1Row = { key: string; label: string; value: string; sub: string };
export type Div1View = { rows: Div1Row[]; note: string | null; empty: string | null };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Text rows for the Records tab (and the honesty note). */
export function div1View(g: Game): Div1View {
  const r = div1Records(g);
  if (!r.reached) {
    return { rows: [], note: null, empty: `Reach Division 1 to open the top-flight record book. Best so far: Division ${r.bestDivision}.` };
  }
  const since = !r.coverage.complete && r.coverage.since !== null ? `since Season ${r.coverage.since}` : null;
  const rows: Div1Row[] = [];
  rows.push({ key: 'd1-seasons', label: 'Seasons in Division 1', value: `${r.seasons}`, sub: since ? `Finished seasons ${since}` : 'Finished seasons, all time' });
  // Review S1: with an incomplete history any earlier stay (or the stay cut off at the oldest kept
  // season) may have been longer, so the record is only ever "the longest since Season X".
  if (r.longest) rows.push({ key: 'd1-longest', label: 'Longest stay', value: `${r.longest.atLeast ? '≥ ' : ''}${plural(r.longest.seasons, 'season')}`, sub: `Season ${r.longest.from}–${r.longest.to}${r.longest.atLeast ? ` · began before Season ${r.coverage.since}` : since ? ` · longest ${since}` : ''}` });
  if (r.current) rows.push({ key: 'd1-current', label: 'Current stay', value: `${r.current.atLeast ? '≥ ' : ''}${ordinal(r.current.season)} season`, sub: r.current.season === 1 ? 'First season of this stay' : `In Division 1 since Season ${r.current.from}${r.current.atLeast ? ' or earlier' : ''}` });
  if (r.best) rows.push({ key: 'd1-best', label: 'Best finish', value: ordinal(r.best.position), sub: r.best.allTime ? `First reached in Season ${r.best.season}` : `Season ${r.best.season} · best ${since ?? 'so far'}` });
  if (r.fastestReturn) rows.push({ key: 'd1-return', label: 'Fastest return', value: r.fastestReturn.away === 0 ? 'At once' : plural(r.fastestReturn.away, 'season'), sub: `Down after Season ${r.fastestReturn.down} · back in Season ${r.fastestReturn.back}${since ? ` · fastest ${since}` : ''}` });
  if (r.firstSeason !== null) rows.push({ key: 'd1-first', label: 'First season in Division 1', value: `Season ${r.firstSeason}`, sub: 'The club’s top-flight debut' });
  const note = since ? `Counted from the seasons the save still keeps (Season ${r.coverage.since} onwards). Earlier seasons are not included.` : null;
  return { rows, note, empty: null };
}

/** Review S2: the Records list hides the general "Highest Senior finish" only when the Division 1
 *  card really shows a best finish (it has none right after promotion, before a Division 1 season ends). */
export function recordItemsBesideDiv1<T extends { key: string }>(items: T[], view: Div1View | null): T[] {
  return view && view.rows.some(r => r.key === 'd1-best') ? items.filter(r => r.key !== 'senior') : items;
}

/** Season Archive context: "3rd straight top-flight season" for a Division 1 row, only when the
 *  whole stay up to that season is in the kept history (never a guessed count). */
export function div1StreakAt(g: Game): Map<number, number> {
  const r = div1Records(g);
  const out = new Map<number, number>();
  const h = [...g.league.history].sort((a, b) => a.season - b.season);
  for (const run of runs(h)) {
    if (!r.coverage.complete && run.from === r.coverage.since) continue;
    for (let s = run.from; s <= run.to; s++) out.set(s, s - run.from + 1);
  }
  return out;
}
