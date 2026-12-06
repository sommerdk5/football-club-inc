// TF-A-01 (round 3, flag squad.youthCollapse): the compact, collapsed header of the Youth League
// box on Squad. Pure, no React Native: game/league-squad-r3.check.ts tests it headlessly. Everything
// comes from departmentLeague() (game/league/views.ts); nothing new is stored.
import { ordinal } from '@/game/engine';
import type { DeptLeagueView } from '@/game/league/views';

export type YouthSummary = {
  /** "LOCAL LEAGUE · 5v5 · SEASON 8" (the expanded kicker without the round, which is on `next`). */
  kicker: string;
  /** Division and position per ladder team: "A 5th in Div 3 · B 2nd in Div 5". */
  standing: string;
  /** "Round 4 of 10 · Next: A vs Frostwick Beacons". */
  next: string;
  /** Ladder teams' league record this season: "Season 5W 2D 3L" / "No league matches yet". */
  record: string;
  /** One VoiceOver sentence with the same facts. */
  a11y: string;
};

export function youthKicker(v: DeptLeagueView): string {
  return `${v.league.toUpperCase()} · ${v.format} · ${v.seasonText !== undefined ? v.seasonText.split(' · ')[0].toUpperCase() : `SEASON ${v.season}`}`;
}

/** Season and round for VoiceOver: the full WP05 season text when set ("Season 8 · Youth season 13 ·
 *  Round 4/10"), else "Season 8, Round 4 of 10". */
export function youthSeasonA11y(v: DeptLeagueView): string {
  return v.seasonText !== undefined ? v.seasonText.replace(/ · /g, ', ')
    : `Season ${v.season}, Round ${Math.min(v.round + 1, v.rounds)} of ${v.rounds}`;
}

/** Fold button of the open box: league, format, season and round, then the team count. */
export function youthOpenA11y(v: DeptLeagueView): string {
  const n = v.teams.length, p = v.players;
  return `${v.league}, ${v.format}, ${youthSeasonA11y(v)}, ${n} ${n === 1 ? 'team' : 'teams'}, ${p} ${p === 1 ? 'player' : 'players'}`;
}

export function youthSummary(v: DeptLeagueView): YouthSummary {
  const ladder = v.teams.filter((t) => !t.development);
  const reg = ladder.filter((t) => t.registered);
  const tag = (t: { role: string | null; display: string }) => t.role && t.role !== 'Dev' ? t.role : t.display;
  const standing = reg.length
    ? reg.map((t) => `${tag(t)} ${t.pos ? ordinal(t.pos) : '–'} in Div ${t.div}`).join(' · ')
    : ladder[0]?.status ?? `Field ${v.format} to play`;
  let w = 0, d = 0, l = 0;
  for (const tb of v.tables) {
    const team = ladder.find((t) => t.id === tb.teamId);
    const own = tb.rows.find((r) => r.own && (!team || r.name === team.display)) ?? tb.rows.find((r) => r.own);
    if (own) { w += own.w; d += own.d; l += own.l; }
  }
  const record = w + d + l ? `Season ${w}W ${d}D ${l}L` : 'No league matches yet';
  const round = `Round ${Math.min(v.round + 1, v.rounds)} of ${v.rounds}`;
  const first = v.tables.find((t) => t.next);
  const firstTeam = first ? ladder.find((t) => t.id === first.teamId) : undefined;
  const nx = first?.next;
  const next = nx ? `${round} · Next: ${firstTeam ? `${tag(firstTeam)} ` : ''}${nx.home ? 'vs' : 'at'} ${nx.opponent}${nx.walkover ? ' (walkover risk)' : ''}` : round;
  const words = w + d + l ? `this season ${w} won, ${d} drawn, ${l} lost` : 'no league matches yet';
  const a11yStanding = reg.length
    ? reg.map((t) => `${t.name}${t.role && t.role !== 'Dev' ? ` (${t.role})` : ''} ${t.pos ? ordinal(t.pos) : 'unplaced'} in Division ${t.div}`).join(', ')
    : standing;
  const a11yNext = nx ? `, next match ${firstTeam ? `${firstTeam.name} ` : ''}${nx.home ? 'at home against' : 'away at'} ${nx.opponent}${nx.walkover ? ', walkover risk' : ''}` : '';
  const a11y = `${v.league}, ${v.format}, ${youthSeasonA11y(v)}. ${a11yStanding}${a11yNext}. ${words}.`;
  return { kicker: youthKicker(v), standing, next, record, a11y };
}

/** Session memory (no save field): the open state per youth department, collapsed by default. */
const openState = new Map<number, boolean>();
export const youthBoxOpen = (d: number): boolean => openState.get(d) ?? false;
export const setYouthBoxOpen = (d: number, open: boolean): void => { openState.set(d, open); };
