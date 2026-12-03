// Read-only view helpers for the UI (L1-b/L1-c). Derived from `ls`; nothing here is stored.

import { SEASON_FLAGS, TROPHY_KIND, type ClubTeam, type LeagueState, type TeamSeason, type Trophy } from './types';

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

/** Honours of one finished season line (newest first in the UI). 'champions-blocked' =
 *  "Champions – promotion blocked": the team won its group, but the club's place one division
 *  up was taken by another own team that also earned it (season event `blocked` names it). */
export type SeasonHonour = { season: number; div: number; key: 'champions' | 'champions-blocked' | 'promoted' | 'dev-group' | 'playoff-won' | 'playoff-lost'; text: string };
export function seasonHonours(t: Pick<ClubTeam, 'hist'>): SeasonHonour[] {
  const out: SeasonHonour[] = [];
  const add = (h: TeamSeason, key: SeasonHonour['key'], text: string) => out.push({ season: h[0], div: h[1], key, text });
  for (const h of t.hist) {
    const f = h[8];
    if (f & SEASON_FLAGS.champion) {
      if (f & SEASON_FLAGS.blocked) add(h, 'champions-blocked', 'Champions \u2013 promotion blocked');
      else add(h, 'champions', `Division ${h[1]} champions`);
    }
    if (f & SEASON_FLAGS.promoted) add(h, 'promoted', `Promoted from Division ${h[1]}`);
    if (f & SEASON_FLAGS.devGroupWin) add(h, 'dev-group', 'Development group winners');
    if (f & SEASON_FLAGS.enteredLadder) add(h, 'playoff-won', 'Won the Ladder Playoff');
    if (f & SEASON_FLAGS.droppedToDevelopment) add(h, 'playoff-lost', 'Lost the Ladder Playoff');
  }
  return out;
}
