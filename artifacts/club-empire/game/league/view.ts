// Read-only view helpers for the UI (L1-b/L1-c). Derived from `ls`; nothing here is stored.

import { TROPHY_KIND, type LeagueState, type Trophy } from './types';

/** C5 "Club first": the first trophy line of each (kind, department, division) across all
 *  teams (incl. former teams), oldest first. `first` = season, `teamId` = who achieved it
 *  (0 = a former team). Development group wins are not trophies and are left out. */
export type ClubFirst = { kind: number; d: number; div: number; season: number; teamId: number };
export function clubFirsts(ls: LeagueState): ClubFirst[] {
  const best = new Map<string, Trophy>();
  for (const t of ls.arc.tro) {
    if (t[1] === TROPHY_KIND.devGroup) continue;
    const k = `${t[1]}/${t[2]}/${t[3]}`;
    const cur = best.get(k);
    if (!cur || t[5] < cur[5] || (t[5] === cur[5] && t[0] < cur[0])) best.set(k, t);
  }
  return [...best.values()].map(t => ({ kind: t[1], d: t[2], div: t[3], season: t[5], teamId: t[0] }))
    .sort((a, b) => a.season - b.season || a.d - b.d || a.div - b.div || a.kind - b.kind);
}

/** Club milestones in the order they were reached: [id, matchday]. */
export const clubMilestones = (ls: LeagueState): [string, number][] =>
  Object.entries(ls.ms).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
