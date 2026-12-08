// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/league/milestones.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
// One-time league milestones (Ø1: no money from youth matches; R3 §10).
//
// Two permanent records, kept apart on purpose:
//  - REACHED lives in ls.ms (id -> matchday). Ids are CLUB-level ('first-match', 'first-win',
//    'two-leagues', 'first-title', ...), never team, slot or season ids, so dissolving and
//    recreating teams or re-registering cannot produce a "new" milestone. The set only grows;
//    a quarantine re-initialisation salvages it.
//  - PAID/FLAGGED lives OUTSIDE ls, in the existing g.claimed list with club keys 'ls.*'
//    (LEAGUE_CONFIG.milestones). The flag and the cash change in the SAME state transition
//    (settleLeagueMilestones runs inside advance()/act() on the cloned game), so a save holds
//    either both or neither. A lost, repaired or re-initialised `ls` can reach a milestone
//    again, but the key in g.claimed blocks a second payout. Older builds keep unknown
//    g.claimed strings (parseSave only checks they are strings) and cannot pay them.
//  - A league created on an existing save (pre-league team slots, cm = -1) gets every key as
//    a badge without cash.
// Conditions (R3 §10.3): two/four-leagues and first-trophy count ladder teams only (division
// >= 1; no friendlies, no Development groups); youth-win only real wins (applyResult never
// marks walkovers); kickoff may be a friendly.

import type { Game } from '../engine';
import { LEAGUE_CONFIG, type LeagueConfig } from './config';
import { LS_REV } from './types';

export function leagueMilestoneReached(g: Pick<Game, 'ls'>, id: string): boolean {
  return !!g.ls && g.ls.rev === LS_REV && Object.prototype.hasOwnProperty.call(g.ls.ms, id);
}

/** True when the league was created on a save that existed before the league system. */
export function leagueFromOldSave(g: Pick<Game, 'ls'>): boolean {
  return !!g.ls && g.ls.rev === LS_REV && g.ls.teams.some(t => t.cm === -1);
}

/** Milestones reached (or badge-eligible) whose key is not in g.claimed yet. */
export function pendingLeagueMilestones(g: Pick<Game, 'ls' | 'claimed'>, cfg: LeagueConfig = LEAGUE_CONFIG): { key: string; reward: number; badge: boolean }[] {
  // A frozen (newer-revision) league is not read at all: its meaning is unknown here.
  if (!g.ls || g.ls.rev !== LS_REV) return [];
  const badge = leagueFromOldSave(g);
  return cfg.milestones
    .filter(m => !g.claimed.includes(m.key) && (badge || leagueMilestoneReached(g, m.when)))
    .map(m => ({ key: m.key, reward: badge ? 0 : m.reward, badge }));
}

/**
 * Sets the one-time flags and pays their cash IN PLACE on `g` (callers pass the game they
 * are building in this transition). Returns the amount paid. No-op unless cfg.milestonePayouts.
 */
export function settleLeagueMilestones(g: Game, cfg: LeagueConfig = LEAGUE_CONFIG): number {
  if (!cfg.milestonePayouts) return 0;
  let paid = 0;
  for (const m of pendingLeagueMilestones(g, cfg)) {
    g.claimed.push(m.key);
    if (m.reward > 0) { g.cash += m.reward; paid += m.reward; }
  }
  return paid;
}
