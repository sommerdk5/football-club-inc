// WP16-lite: multi-select + Undo as a PENDING QUEUE (A-UX-20..25; coordinator safety design).
//
// Undo never reverses an economic transaction. A staged group holds EXISTING engine actions
// (sell / upgrade / promote) that have NOT been sent to the engine. They are committed through
// the existing `act` - in staging order, one by one - when the group's Undo window ends, or all
// at once when Undo lapses (matchday, season change, screen left, app to background). Undo just
// drops a staged group (atomic: all of its actions or none, A-UX-24).
//
// Nothing here is persisted: the queue lives in memory only. If the app is killed before a commit,
// the staged actions are simply not performed (no new save data, nothing to repair).

import { act, type Action, type Game } from '../engine';
import { capacity, wagePerMin } from '../contracts/providers';
import { getTuning } from '../contracts/tuning';

/** The existing squad actions that may be staged. */
export type SquadAction = Extract<Action, { type: 'sell' | 'upgrade' | 'promote' }>;
export type StagedGroup = { readonly id: number; readonly label: string; readonly actions: readonly SquadAction[]; readonly stagedAt: number };
export type PendingQueue = { readonly groups: readonly StagedGroup[]; readonly nextId: number };
export const EMPTY_QUEUE: PendingQueue = Object.freeze({ groups: Object.freeze([]) as readonly StagedGroup[], nextId: 1 });

export const SQUAD_ACTION_TYPES: readonly SquadAction['type'][] = ['sell', 'upgrade', 'promote'];
const isSquadAction = (a: Action): a is SquadAction => (SQUAD_ACTION_TYPES as readonly string[]).includes(a.type);

/** A-CFG-12 `ui.undoWindowSeconds` (TUNING, 5 s). null = not set: Undo stays off (A-CFG-03). */
export function undoWindowMs(): number | null {
  const s = getTuning('ui.undoWindowSeconds');
  return typeof s === 'number' && Number.isFinite(s) && s > 0 ? s * 1000 : null;
}

/** Folds the existing engine actions in order (exactly what committing does). */
export function applyActions(g: Game, actions: readonly SquadAction[]): { game: Game; messages: string[]; failed: number } {
  let game = g;
  const messages: string[] = [];
  let failed = 0;
  for (const a of actions) {
    const r = act(game, a);
    if (r.game === game) failed++;
    game = r.game;
    if (r.message) messages.push(r.message);
  }
  return { game, messages, failed };
}

const allActions = (q: PendingQueue) => q.groups.flatMap(x => x.actions);

/** What the squad looks like once everything staged is committed (display only; never saved). */
export const previewGame = (g: Game, q: PendingQueue): Game => applyActions(g, allActions(q)).game;

/**
 * Stages a group. Refused (queue unchanged, message) when any action would fail against the
 * state the user currently sees (the preview), e.g. selling a player already staged for sale.
 */
export function stage(g: Game, q: PendingQueue, label: string, actions: readonly SquadAction[], now: number): { queue: PendingQueue; error: string | null } {
  if (!actions.length) return { queue: q, error: 'Nothing selected.' };
  if (!actions.every(isSquadAction)) return { queue: q, error: 'This action cannot be undone.' };
  let view = previewGame(g, q);
  for (const a of actions) {
    const r = act(view, a);
    if (r.game === view) return { queue: q, error: r.message || 'Action not available.' };
    view = r.game;
  }
  const group: StagedGroup = { id: q.nextId, label, actions: [...actions], stagedAt: now };
  return { queue: { groups: [...q.groups, group], nextId: q.nextId + 1 }, error: null };
}

/** Undo: drops one staged group (all of its actions). Nothing reaches the engine. */
export const undo = (q: PendingQueue, groupId: number): PendingQueue =>
  q.groups.some(x => x.id === groupId) ? { ...q, groups: q.groups.filter(x => x.id !== groupId) } : q;

/** Groups whose Undo window has ended. Groups are staged in time order, so this is a prefix:
 *  committing it keeps the staging order. */
export function dueCount(q: PendingQueue, now: number, windowMs: number): number {
  let n = 0;
  while (n < q.groups.length && now - q.groups[n].stagedAt >= windowMs) n++;
  return n;
}

/** Commits the first `n` groups (default: all) through the existing engine actions, in order. */
export function commit(g: Game, q: PendingQueue, n = q.groups.length): { game: Game; queue: PendingQueue; actions: SquadAction[]; messages: string[]; failed: number } {
  const groups = q.groups.slice(0, n);
  const actions = groups.flatMap(x => [...x.actions]);
  const r = applyActions(g, actions);
  return { ...r, queue: { ...q, groups: q.groups.slice(n) }, actions };
}

/** GameContext's dispatch refuses with this text while offline progress is being settled. */
export const SETTLING_REFUSAL = 'Saving offline progress. Please wait.';

/**
 * Review R2: sends the first `n` groups through `dispatch` (the app's existing path), one action at
 * a time in order. A group leaves the queue only once ALL its actions were accepted: if dispatch
 * refuses with SETTLING_REFUSAL, that action and everything after it stay staged (retried later).
 */
export function dispatchGroups(q: PendingQueue, n: number, dispatch: (a: SquadAction) => string): { queue: PendingQueue; dispatched: SquadAction[]; blocked: boolean } {
  const dispatched: SquadAction[] = [];
  const groups = q.groups.slice(0, Math.max(0, n));
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    for (let j = 0; j < g.actions.length; j++) {
      if (dispatch(g.actions[j]) === SETTLING_REFUSAL) {
        const kept = [{ ...g, actions: g.actions.slice(j) }, ...q.groups.slice(i + 1)];
        return { queue: { ...q, groups: kept }, dispatched, blocked: true };
      }
      dispatched.push(g.actions[j]);
    }
  }
  return { queue: { ...q, groups: q.groups.slice(groups.length) }, dispatched, blocked: false };
}

/** Undo lapses on a matchday (Senior: league round; youth: ls.cal.md) and at a season change
 *  (A-UX-22): this key changes then. */
export const lapseKey = (g: Game): string => `${g.league.season}:${g.league.round}:${g.league.history.length}:${g.ls?.cal.md ?? -1}:${g.ls?.cal.season ?? -1}`;

/** A-UX-30 consequence of everything staged (or of one candidate list): values from providers. */
export type Consequence = { cash: number; wagePerMin: number; capacityUsed: number; capacityTotal: number };
export function consequence(before: Game, after: Game): Consequence {
  const wages = (g: Game) => g.players.reduce((n, p) => n + wagePerMin(g, p), 0);
  const cap = (g: Game) => capacity(g, 0);
  return {
    cash: after.cash - before.cash,
    wagePerMin: wages(after) - wages(before),
    capacityUsed: cap(after).used - cap(before).used,
    capacityTotal: cap(after).total - cap(before).total,
  };
}
