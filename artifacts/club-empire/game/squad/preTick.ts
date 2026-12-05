// WP16-lite: the two GameContext call points of the pending queue (coordinator decisions).
//
//  1. applySquadPreTick(g, seconds): called by GameContext BEFORE every advance(g, seconds)
//     (foreground tick, devAdvance). If that advance would play a matchday or change the season,
//     the staged actions are committed first, on the pre-match state - exactly as if they had been
//     tapped directly before the matchday. Otherwise the game is returned unchanged (same object).
//  2. flushSquadQueue(g): called by GameContext when the app goes to the background, BEFORE its
//     immediate save. Returns the game with everything staged committed (same object if nothing
//     was staged), so the save written right after includes it.
//
// The registered handler (usePendingSquadActions) owns the queue; with no handler both are the
// identity, so RC behaviour is unchanged. Nothing here is persisted.

import { advance, type Game } from '../engine';
import { commit, lapseKey, type PendingQueue } from './queue';

export type SquadQueueHandler = {
  /** Current queue (read). */
  get: () => PendingQueue;
  /** Replaces the queue after a commit made through these call points; `messages` for toasts. */
  set: (q: PendingQueue, messages: string[]) => void;
};

let handler: SquadQueueHandler | null = null;

/** Registers the queue owner; returns the unregister function. Only one owner at a time. */
export function registerSquadQueue(h: SquadQueueHandler): () => void {
  handler = h;
  return () => { if (handler === h) handler = null; };
}

/** True when advancing `seconds` from `g` plays a matchday or changes the season. */
export const advanceLapses = (g: Game, seconds: number): boolean => lapseKey(advance(g, seconds)) !== lapseKey(g);

/** Pure core of applySquadPreTick: [game to advance from, queue left]. */
export function preTick(g: Game, q: PendingQueue, seconds: number): { game: Game; queue: PendingQueue; messages: string[] } {
  if (!q.groups.length || !advanceLapses(g, seconds)) return { game: g, queue: q, messages: [] };
  const c = commit(g, q);
  return { game: c.game, queue: c.queue, messages: c.messages };
}

export function applySquadPreTick(g: Game, seconds: number): Game {
  if (!handler) return g;
  const r = preTick(g, handler.get(), seconds);
  if (r.game !== g || r.queue !== handler.get()) handler.set(r.queue, r.messages);
  return r.game;
}

export function flushSquadQueue(g: Game): Game {
  if (!handler) return g;
  const q = handler.get();
  if (!q.groups.length) return g;
  const c = commit(g, q);
  handler.set(c.queue, c.messages);
  return c.game;
}
