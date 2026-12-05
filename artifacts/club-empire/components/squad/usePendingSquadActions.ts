// WP16-lite: the pending queue in React state (memory only, never saved). Staged groups are sent
// to the engine through the existing `dispatch`, one action at a time in staging order, when:
//  - the group's Undo window (TUNING ui.undoWindowSeconds) ends;
//  - BEFORE a tick that plays a matchday or changes the season (A-UX-22): GameContext calls
//    applySquadPreTick (game/squad/preTick.ts), registered here, before advance();
//  - the app goes to the background: GameContext calls flushSquadQueue, then saves at once;
//  - the screen loses focus or unmounts.
// UI copy rule: while the Undo bar shows a group, its actions are NOT done yet (an app kill then
// means they are not performed).
// Undo = drop the group. With `squad.multiSelectUndo` off, `run` dispatches at once (RC behaviour).
// App killed before a commit: the staged actions are not performed.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useGameActions, useGameSelector } from '@/context/GameContext';
import { registerSquadQueue } from '@/game/squad/preTick';
import { EMPTY_QUEUE, dueCount, lapseKey, previewGame, stage, undo as undoGroup, undoWindowMs, type PendingQueue, type SquadAction } from '@/game/squad/queue';
import type { Game } from '@/game/engine';

export type PendingSquad = {
  queue: PendingQueue;
  /** Stage (Undo on) or dispatch at once (Undo off). Returns an error message or null. */
  run: (label: string, actions: readonly SquadAction[]) => string | null;
  undo: (groupId: number) => void;
  /** The squad as it will be after the staged actions (display only). */
  preview: (g: Game) => Game;
  flush: () => void;
};

export function usePendingSquadActions(undoOn: boolean): PendingSquad {
  const { store, dispatch, notify } = useGameActions();
  const [queue, setQueue] = useState<PendingQueue>(EMPTY_QUEUE);
  const ref = useRef(queue);
  ref.current = queue;

  const commitFirst = useCallback((n: number) => {
    const q = ref.current;
    if (n <= 0 || !q.groups.length) return;
    const groups = q.groups.slice(0, n);
    const rest: PendingQueue = { ...q, groups: q.groups.slice(n) };
    ref.current = rest;
    setQueue(rest);
    // Exactly the existing path: one dispatch per action, in order.
    for (const g of groups) for (const a of g.actions) dispatch(a);
  }, [dispatch]);
  const flush = useCallback(() => commitFirst(ref.current.groups.length), [commitFirst]);

  const run = useCallback((label: string, actions: readonly SquadAction[]) => {
    if (!undoOn) { for (const a of actions) dispatch(a); return null; }
    const g = store.getState();
    if (!g) return 'Game not loaded.';
    const r = stage(g, ref.current, label, actions, Date.now());
    if (r.error) { notify(r.error); return r.error; }
    ref.current = r.queue;
    setQueue(r.queue);
    return null;
  }, [undoOn, dispatch, store, notify]);

  const undo = useCallback((id: number) => {
    const next = undoGroup(ref.current, id);
    ref.current = next;
    setQueue(next);
  }, []);

  // Window end: commit due groups (a prefix, so the order is kept).
  useEffect(() => {
    if (!queue.groups.length) return;
    const windowMs = undoWindowMs() ?? 0;
    const id = setInterval(() => commitFirst(dueCount(ref.current, Date.now(), windowMs)), 250);
    return () => clearInterval(id);
  }, [queue.groups.length, commitFirst]);

  // GameContext call points (pre-tick commit, background flush + immediate save).
  useEffect(() => registerSquadQueue({
    get: () => ref.current,
    set: (q, messages) => { ref.current = q; setQueue(q); if (messages.length) notify(messages[messages.length - 1]); },
  }), [notify]);

  // Fallback only (GameContext not integrated yet): a matchday seen after the tick commits then.
  const key = useGameSelector(lapseKey);
  const lastKey = useRef(key);
  useEffect(() => { if (key !== lastKey.current) { lastKey.current = key; flush(); } }, [key, flush]);

  // Background fallback (dispatch persists at once), blur, unmount, flag switched off.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') flush(); });
    return () => sub.remove();
  }, [flush]);
  useFocusEffect(useCallback(() => () => flush(), [flush]));
  useEffect(() => () => flush(), [flush]);
  useEffect(() => { if (!undoOn) flush(); }, [undoOn, flush]);

  const preview = useCallback((g: Game) => previewGame(g, queue), [queue]);
  return { queue, run, undo, preview, flush };
}
