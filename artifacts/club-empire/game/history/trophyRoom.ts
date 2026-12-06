// F6 (round 3, flag history.trophyRoomV2): the Trophy Room as the club's own trophy cabinet.
// A pure view over the permanent archive ls.arc.tro (and ls.arc.best, g.league.best); nothing is
// written, cached or recomputed into the save. Every trophy line of the archive is shown exactly
// once: Senior honours first (titles, then promotions), then the automatic youth honours grouped
// per department so they never drown the Senior ones. Development group wins stay out, exactly as
// in the existing cabinet. Lines of the same kind and division (several teams of one department,
// or a pruned team kept as id 0) are merged into one trophy with their summed count.

import { DEPARTMENTS } from '../config';
import { ordinal, type Game } from '../engine';
import { LEAGUE_NAMES, YOUTH_DEPTS } from '../league/config';
import { TROPHY_KIND } from '../league/types';
import { seasonDisplay, usableLeague } from '../league/views';

export type Metal = 'gold' | 'silver' | 'bronze';
export type Honour = {
  key: string; kind: 'title' | 'promotion'; d: number; div: number;
  /** Times won (all teams of the department). */
  count: number;
  title: string;
  /** "Season 6" / "Seasons 6–40" (public season numbers). */
  when: string;
  metal: Metal;
  /** Latest season (public) for ordering "latest". */
  last: number;
};
export type YouthGroup = { d: number; label: string; league: string; titles: number; promotions: number; honours: Honour[]; best: string | null };
export type TrophyRoomV2 = {
  senior: { titles: Honour[]; promotions: Honour[]; titleCount: number; promotionCount: number; best: string | null; div1Titles: number };
  youth: { groups: YouthGroup[]; titles: number; promotions: number };
  /** Whole club, incl. youth (same totals as the existing cabinet). */
  club: { titles: number; promotions: number };
  latest: string | null;
  empty: boolean;
};

const SENIOR = 4;
/** Prestige by division: Division 1 gold, 2–5 silver, the rest bronze. */
export const metalOf = (div: number): Metal => (div <= 1 ? 'gold' : div <= 5 ? 'silver' : 'bronze');

export function honourTitle(kind: 'title' | 'promotion', d: number, div: number): string {
  if (kind === 'promotion') return `Promoted to Division ${div - 1}`;
  if (div === 1) return d === SENIOR ? 'Division 1 champions' : `${LEAGUE_NAMES[d] ?? 'League'} champions`;
  return `Division ${div} champions`;
}

export function trophyRoomV2(g: Game): TrophyRoomV2 | null {
  const ls = usableLeague(g);
  if (!ls) return null;
  const sd = seasonDisplay(g);
  const merged = new Map<string, { kind: 'title' | 'promotion'; d: number; div: number; count: number; first: number; last: number }>();
  for (const c of ls.arc.tro) {
    const [, kind, d, div, count, first, lastKey] = c;
    if (kind !== TROPHY_KIND.title && kind !== TROPHY_KIND.promotion) continue;
    const k = `${kind}:${d}:${div}`;
    const a = sd.dept(d, first, 'end'), b = sd.dept(d, lastKey);
    const x = merged.get(k);
    if (x) { x.count += count; x.first = Math.min(x.first, a); x.last = Math.max(x.last, b); }
    else merged.set(k, { kind: kind === TROPHY_KIND.title ? 'title' : 'promotion', d, div, count, first: a, last: b });
  }
  const honours: Honour[] = [...merged.entries()].map(([key, x]) => ({
    key, kind: x.kind, d: x.d, div: x.div, count: x.count, title: honourTitle(x.kind, x.d, x.div), last: x.last,
    when: x.count > 1 && x.first !== x.last ? `Seasons ${x.first}–${x.last}` : sd.label(x.last),
    // A promotion's prestige is the division it led to.
    metal: metalOf(x.kind === 'promotion' ? x.div - 1 : x.div),
  }));
  const byDiv = (a: Honour, b: Honour) => a.div - b.div;
  const sum = (xs: Honour[]) => xs.reduce((n, x) => n + x.count, 0);
  const of = (d: number, kind: Honour['kind']) => honours.filter(h => h.d === d && h.kind === kind).sort(byDiv);

  const sTitles = of(SENIOR, 'title'), sPromos = of(SENIOR, 'promotion');
  const sb = ls.arc.best[SENIOR];
  const groups: YouthGroup[] = [3, 2, 1, 0].filter(d => d < YOUTH_DEPTS).map(d => {
    const t = of(d, 'title'), p = of(d, 'promotion');
    const b = ls.arc.best[d];
    return {
      d, label: DEPARTMENTS[d], league: LEAGUE_NAMES[d], titles: sum(t), promotions: sum(p), honours: [...t, ...p],
      best: b && b.length ? `Best: ${ordinal(b[1])} in Division ${b[0]}` : null,
    };
  }).filter(x => x.honours.length > 0);
  const latest = [...honours].sort((a, b) => b.last - a.last || Number(b.d === SENIOR) - Number(a.d === SENIOR) || Number(a.kind === 'promotion') - Number(b.kind === 'promotion'))[0];
  const youthAll = honours.filter(h => h.d < YOUTH_DEPTS);
  return {
    senior: {
      titles: sTitles, promotions: sPromos, titleCount: sum(sTitles), promotionCount: sum(sPromos),
      best: sb && sb.length ? `${ordinal(sb[1])} in Division ${sb[0]}` : null,
      div1Titles: sum(sTitles.filter(h => h.div === 1)),
    },
    youth: { groups, titles: sum(youthAll.filter(h => h.kind === 'title')), promotions: sum(youthAll.filter(h => h.kind === 'promotion')) },
    club: { titles: sum(honours.filter(h => h.kind === 'title')), promotions: sum(honours.filter(h => h.kind === 'promotion')) },
    latest: latest ? `${latest.title} · ${latest.d === SENIOR ? 'Senior' : DEPARTMENTS[latest.d]} · ${sd.label(latest.last)}` : null,
    empty: honours.length === 0,
  };
}
