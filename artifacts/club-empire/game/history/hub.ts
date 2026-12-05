// WP14a: History hub basis (A-NAV-05/06). Pure view models over data the save ALREADY holds:
//  - Trophy Room: trophy lines (ls.arc.tro, incl. Senior), club goals and badges (trophyCabinet),
//    club firsts (ls.ms) and the claimable milestones (MILESTONES + g.claimed; claiming uses the
//    existing 'claim' action, nothing new is stored).
//  - Records: the record book (ls.rec, ls.arc.best), the current Top Scorer races with the rule
//    text, and Top Scorer of the Season winners (ls.tsc) - exactly topScorers(g) (review R1).
//  - Season Archive: Senior seasons from g.league.history (a ring: the view says honestly which
//    seasons are still kept).
// Nothing here writes, caches into or extends the save. Former players / legends are Part B.

import { MILESTONES, ordinal, type Game } from '../engine';
import { clubMilestones } from '../league/view';
import {
  milestoneText, topScorers, trophyCabinet, usableLeague,
  type BadgeItem, type GoalItem, type RecordItem, type TopScorerLine, type TrophyView,
} from '../league/views';

export const HISTORY_SECTIONS = ['trophies', 'records', 'seasons'] as const;
export type HistorySection = typeof HISTORY_SECTIONS[number];
export const HISTORY_SECTION_LABELS: Record<HistorySection, string> = { trophies: 'Trophy Room', records: 'Records', seasons: 'Season Archive' };

export type MilestoneState = 'claimed' | 'ready' | 'locked';
export type MilestoneRow = { id: string; title: string; description: string; reward: number; state: MilestoneState };
export type ClubFirstRow = { key: string; text: string };
export type TrophyRoom = {
  /** null = no league data yet (new club before its first matchday, or a frozen newer league). */
  cabinet: Pick<TrophyView, 'titles' | 'promotions' | 'matches' | 'latest' | 'shelves' | 'empty'> | null;
  goals: GoalItem[];
  badges: BadgeItem[];
  firsts: ClubFirstRow[];
  milestones: MilestoneRow[];
  /** Milestones that can be claimed now. */
  ready: number;
  empty: string | null;
};
export type RecordsView = {
  items: RecordItem[];
  /** Current-season leaders per department (topScorers(g).races). */
  races: TopScorerLine[];
  /** Finished-season winners (topScorers(g).winners). */
  scorers: TopScorerLine[];
  /** How the award is decided (topScorers(g).rule); null without league data. */
  rule: string | null;
  youthSeasons: number; empty: string | null; note: string;
};
export type SeasonRow = { key: string; season: number; title: string; detail: string; tag: 'Champions' | 'Promoted' | 'Relegated' | null; tone: 'gold' | 'up' | 'down' | null };
export type SeasonArchive = { rows: SeasonRow[]; coverage: string | null; empty: string | null };
export type HistoryHub = { trophies: TrophyRoom; records: RecordsView; seasons: SeasonArchive };

export function milestoneRows(g: Game): MilestoneRow[] {
  return MILESTONES.map(m => ({
    id: m.id, title: m.title, description: m.description, reward: m.reward,
    state: g.claimed.includes(m.id) ? 'claimed' : m.eligible(g) ? 'ready' : 'locked',
  }));
}

export function trophyRoom(g: Game): TrophyRoom {
  const t = trophyCabinet(g);
  const ls = usableLeague(g);
  const firsts = ls ? clubMilestones(ls).map(([id]) => ({ key: id, text: milestoneText(id) })).filter(f => f.text !== f.key) : [];
  const milestones = milestoneRows(g);
  const cabinet = t ? { titles: t.titles, promotions: t.promotions, matches: t.matches, latest: t.latest, shelves: t.shelves, empty: t.empty } : null;
  return {
    cabinet, goals: t?.goals ?? [], badges: t?.badges ?? [], firsts, milestones,
    ready: milestones.filter(m => m.state === 'ready').length,
    empty: !t ? 'Trophies appear here once your teams play in a league.' : t.empty ? 'Win your first league to start the cabinet.' : null,
  };
}

export function recordsView(g: Game): RecordsView {
  const t = trophyCabinet(g);
  const items = t?.records ?? [];
  const ts = topScorers(g);
  const races = ts?.races ?? [];
  const scorers = ts?.winners ?? [];
  return {
    items, races, scorers, rule: ts?.rule ?? null, youthSeasons: t?.seasons ?? 0,
    empty: items.length === 0 && races.length === 0 && scorers.length === 0 ? 'Records are set as your teams play.' : null,
    note: 'League matches only: walkovers and friendlies never count.',
  };
}

/** Senior seasons, newest first. g.league.history is a ring: when its oldest kept season is not
 *  Season 1, the older seasons are no longer in the save and the view says so (A-NAV-06). */
export function seasonArchive(g: Game): SeasonArchive {
  const h = [...g.league.history].sort((a, b) => b.season - a.season);
  const rows: SeasonRow[] = h.map(s => {
    const tag = s.position === 1 ? 'Champions' : s.promoted ? 'Promoted' : s.relegated ? 'Relegated' : null;
    return {
      key: `s${s.season}`, season: s.season, title: `Season ${s.season}`,
      detail: `Division ${s.division} · ${ordinal(s.position)}${s.position === 1 && s.promoted ? ' · promoted' : ''}`,
      tag, tone: tag === 'Champions' ? 'gold' : tag === 'Promoted' ? 'up' : tag === 'Relegated' ? 'down' : null,
    };
  });
  const oldest = h.length ? h[h.length - 1].season : null;
  const coverage = oldest !== null && oldest > 1
    ? `Showing the latest ${h.length} seasons (Season ${oldest}–${h[0].season}). Older seasons are no longer kept.`
    : null;
  return { rows, coverage, empty: rows.length ? null : 'Your first finished Senior season appears here.' };
}

export function historyHub(g: Game): HistoryHub {
  return { trophies: trophyRoom(g), records: recordsView(g), seasons: seasonArchive(g) };
}
