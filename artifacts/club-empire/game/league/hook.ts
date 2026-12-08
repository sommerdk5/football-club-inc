// The two engine touch points of the youth league (kept here so engine.ts changes stay small).
//
// 1. leagueStep: called by advance() after each event step, ACTIVE time only (offline time
//    never plays matches). Youth matchdays run on the shared matchday clock:
//      - while the Senior league is active, the youth matchday is played right after the
//        Senior matchday (one shared matchday, one banner, at most +1 ad count);
//      - otherwise at the deadline ls.cal.next (every matchSeconds of active time; the first
//        one 5 active minutes after the league starts).
//    `ls` changes only on matchdays (or when its deadline is stale, below) and is replaced, never
//    mutated: callers that hold the old object (React store, saves in flight) keep a consistent
//    snapshot.
// 2. cloneSharingLeague: advance()/act() clone the game every call; `ls` is re-attached by
//    reference instead of being deep-cloned (05 §6.3).
// 3. leagueSyncSlots: at the end of advance()/act(), give new team slots their identity and
//    mirror a finished Senior season (event-driven sync). It returns the SAME object unless
//    something changed, so ordinary ticks never touch `ls`, and loading a save written by
//    this build is a no-op.
// 4. staleDeadline: ONE rule for a deadline more than one period in the past (time in which no
//    youth league ran: an older build, or the Senior league's matchdays carrying the youth
//    league). It is reset to now + period instead of being caught up. Used on load
//    (syncCalendar), after every advance()/act() (leagueSyncSlots) and before the catch-up in
//    leagueStep, so the state after each step is one that load leaves alone (analyse-cal-next).

import type { Game, Player } from '../engine';
import { LEAGUE_CONFIG, type LeagueConfig } from './config';
import { activeTeam, cloneLeague, playMatchdayInPlace, syncSenior, syncTeams } from './core';
import { LS_REV, type LeagueState } from './types';

const EPS = 1e-8;

/** JSON clone of the game that shares `ls` and `lsq` by reference. */
export function cloneSharingLeague<T extends { ls?: unknown; lsq?: unknown }>(g: T): T {
  if (g.ls === undefined && g.lsq === undefined) return JSON.parse(JSON.stringify(g));
  const { ls, lsq, ...rest } = g;
  const out = JSON.parse(JSON.stringify(rest)) as T;
  if (ls !== undefined) out.ls = ls;
  if (lsq !== undefined) out.lsq = lsq;
  return out;
}

/** The youth matchday period: engine matchSeconds(g) (kept equal by league-calnext.check). */
export const leaguePeriod = (g: Pick<Game, 'config'>): number => Math.max(6, g.config.matchMinutes * 60);

/** A deadline more than one period before `now` restarts at now + period (no catch-up for time
 *  in which no youth league ran). Same object when the deadline is not stale. */
export function staleDeadline(ls: LeagueState, now: number, period: number): LeagueState {
  if (!(period > 0) || !(ls.cal.next < now - period)) return ls;
  const out = cloneLeague(ls);
  out.cal.next = now + period;
  return out;
}

/** Returns the (possibly new) league state after `now` seconds of active time.
 *  `xi`: the senior XI taken right before the senior match of this step (B1/B1b; only passed
 *  while fix.lastMatchCredit is on, never saved).
 *  `stepStart`: the active time at which this engine step began (default `now`): a deadline is
 *  "dead" only if it was already stale then; catch-up inside one long active step is ordinary play. */
export function leagueStep(g: Game, now: number, period: number, seniorActive: boolean, seniorPlayed: boolean, cfg: LeagueConfig = LEAGUE_CONFIG, xi?: readonly Player[], stepStart?: number): LeagueState | undefined {
  const ls = g.ls;
  if (!ls || ls.rev !== LS_REV || !(period > 0)) return ls;
  if (seniorActive) {
    if (!seniorPlayed) return ls;
    const out = cloneLeague(ls);
    const r = g.league.reports[g.league.reports.length - 1];
    playMatchdayInPlace(g, out, cfg, r ? (xi ? { id: r.id, gf: r.gf, season: r.season, xi } : { id: r.id, gf: r.gf, season: r.season }) : undefined);
    out.cal.next = now + period;
    return out;
  }
  // No burst for dead time: a deadline already stale when this step began restarts instead.
  const base = staleDeadline(ls, stepStart ?? now, period);
  if (now + EPS < base.cal.next) return base;
  const out = base === ls ? cloneLeague(ls) : base;
  for (let n = 0; now + EPS >= out.cal.next; n++) {
    if (n >= cfg.maxMatchdaysPerAdvance) { out.cal.next = now + period; break; }
    const due = out.cal.next;
    playMatchdayInPlace(g, out, cfg);
    out.cal.next = due + period;
  }
  return out;
}

function needsSync(g: Game, ls: LeagueState): boolean {
  for (let d = 0; d < 5; d++) {
    const slots = Math.max(0, g.teams[d] ?? 0);
    let active = 0;
    for (const t of ls.teams) if (t.d === d && t.x === undefined) { if (t.s >= slots) return true; active++; }
    if (active !== slots) return true;
  }
  const senior = activeTeam(ls, 4, 0);
  if (!senior) return false;
  const last = g.league.history.length ? g.league.history[g.league.history.length - 1].season : 0;
  return last > ls.sen || senior.div !== g.league.division || senior.best > Math.min(g.league.best, g.league.division);
}

/** Team identities for new slots + Senior mirror; same object when nothing changed. */
export function leagueSyncSlots(g: Game, cfg: LeagueConfig = LEAGUE_CONFIG): LeagueState | undefined {
  const current = g.ls;
  if (!current || current.rev !== LS_REV) return current;
  const ls = staleDeadline(current, g.activeSeconds, leaguePeriod(g));
  if (!needsSync(g, ls)) return ls;
  const out = ls === current ? cloneLeague(ls) : ls;
  syncTeams(g, out, cfg);
  syncSenior(g, out, cfg);
  return out;
}

/** Plays `count` matchdays immediately (tools, checks, simulations). Pure on `ls`. */
export function playMatchdays(g: Game, count: number, cfg: LeagueConfig = LEAGUE_CONFIG): LeagueState | undefined {
  if (!g.ls || g.ls.rev !== LS_REV) return g.ls;
  const out = cloneLeague(g.ls);
  for (let i = 0; i < count; i++) playMatchdayInPlace(g, out, cfg);
  return out;
}
