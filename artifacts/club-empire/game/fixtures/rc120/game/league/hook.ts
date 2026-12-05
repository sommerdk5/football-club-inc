// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/league/hook.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
// The two engine touch points of the youth league (kept here so engine.ts changes stay small).
//
// 1. leagueStep: called by advance() after each event step, ACTIVE time only (offline time
//    never plays matches). Youth matchdays run on the shared matchday clock:
//      - while the Senior league is active, the youth matchday is played right after the
//        Senior matchday (one shared matchday, one banner, at most +1 ad count);
//      - otherwise at the deadline ls.cal.next (every matchSeconds of active time; the first
//        one 5 active minutes after the league starts).
//    `ls` changes only on matchdays and is replaced, never mutated: callers that hold the old
//    object (React store, saves in flight) keep a consistent snapshot.
// 2. cloneSharingLeague: advance()/act() clone the game every call; `ls` is re-attached by
//    reference instead of being deep-cloned (05 §6.3).
// 3. leagueSyncSlots: at the end of advance()/act(), give new team slots their identity and
//    mirror a finished Senior season (event-driven sync). It returns the SAME object unless
//    something changed, so ordinary ticks never touch `ls`, and loading a save written by
//    this build is a no-op.

import type { Game } from '../engine';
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

/** Returns the (possibly new) league state after `now` seconds of active time. */
export function leagueStep(g: Game, now: number, period: number, seniorActive: boolean, seniorPlayed: boolean, cfg: LeagueConfig = LEAGUE_CONFIG): LeagueState | undefined {
  const ls = g.ls;
  if (!ls || ls.rev !== LS_REV || !(period > 0)) return ls;
  if (seniorActive) {
    if (!seniorPlayed) return ls;
    const out = cloneLeague(ls);
    const r = g.league.reports[g.league.reports.length - 1];
    playMatchdayInPlace(g, out, cfg, r ? { id: r.id, gf: r.gf, season: r.season } : undefined);
    out.cal.next = now + period;
    return out;
  }
  if (now + EPS < ls.cal.next) return ls;
  const out = cloneLeague(ls);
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
  const ls = g.ls;
  if (!ls || ls.rev !== LS_REV || !needsSync(g, ls)) return ls;
  const out = cloneLeague(ls);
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
