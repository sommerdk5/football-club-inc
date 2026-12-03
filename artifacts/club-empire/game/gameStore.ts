// Small external store for the live game, plus the pure helpers behind the
// selector hooks in context/GameContext.tsx. No React or React Native imports,
// so the logic is covered by game/gameStore.check.ts under plain Node.
//
// Why: the engine clones the whole game on every 1 s tick. Publishing that
// through a single React context re-rendered every consumer (all mounted tabs,
// the SVG grounds map) each second. Components now subscribe to the slice they
// read and only re-render when that slice changes.

export type Listener = () => void;

export interface Store<T> {
  getState: () => T;
  setState: (next: T) => void;
  subscribe: (listener: Listener) => () => void;
}

export function createStore<T>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<Listener>();
  return {
    getState: () => state,
    setState: (next) => {
      if (Object.is(next, state)) return;
      state = next;
      for (const l of [...listeners]) l();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

/**
 * Returns `next`, but reuses every subtree of `prev` that is deep-equal to the
 * corresponding subtree of `next` (plain JSON data only: objects, arrays,
 * primitives). Values are unchanged, so saves serialize identically; unchanged
 * parts (players, stadium, events, ...) keep their identity across ticks, which
 * lets selectors compare with Object.is. Returns `prev` itself when nothing changed.
 */
export function shareStructure<T>(prev: T, next: T): T {
  if (Object.is(prev, next)) return prev;
  if (typeof prev !== 'object' || typeof next !== 'object' || prev === null || next === null) return next;
  const prevArr = Array.isArray(prev), nextArr = Array.isArray(next);
  if (prevArr !== nextArr) return next;
  if (prevArr) {
    const a = prev as unknown as unknown[], b = next as unknown as unknown[];
    let same = a.length === b.length;
    const out = b.map((v, i) => {
      const s = i < a.length ? shareStructure(a[i], v) : v;
      if (!Object.is(s, a[i])) same = false;
      return s;
    });
    return (same ? prev : out) as T;
  }
  if (Object.getPrototypeOf(prev) !== Object.prototype || Object.getPrototypeOf(next) !== Object.prototype) return next;
  const a = prev as Record<string, unknown>, b = next as Record<string, unknown>;
  const bKeys = Object.keys(b);
  let same = Object.keys(a).length === bKeys.length;
  const out: Record<string, unknown> = {};
  for (const k of bKeys) {
    const s = Object.prototype.hasOwnProperty.call(a, k) ? shareStructure(a[k], b[k]) : b[k];
    if (!Object.prototype.hasOwnProperty.call(a, k) || !Object.is(s, a[k])) same = false;
    out[k] = s;
  }
  return (same ? prev : out) as T;
}

export type Equality<T> = (a: T, b: T) => boolean;

/**
 * Memoized selection, the same contract as use-sync-external-store/with-selector:
 * for an unchanged (state, selector) pair it returns the cached value, and a
 * recomputed value that `isEqual` to the previous one returns the previous one,
 * so React (which compares snapshots with Object.is) skips the re-render.
 */
export function createSelection<S, T>(isEqual: Equality<T> = Object.is) {
  let hasValue = false;
  let lastState: S;
  let lastSelector: ((s: S) => T) | undefined;
  let lastValue: T;
  return {
    get(state: S, selector: (s: S) => T): T {
      if (hasValue && Object.is(state, lastState) && selector === lastSelector) return lastValue;
      const next = selector(state);
      lastState = state;
      lastSelector = selector;
      if (hasValue && isEqual(lastValue, next)) return lastValue;
      hasValue = true;
      lastValue = next;
      return next;
    },
    /** Last state the selection was computed from (used to hold a paused screen still). */
    lastState(): S | undefined { return hasValue ? lastState : undefined; },
  };
}

/** Store subscription that only calls `onChange` when the selected value changes. */
export function subscribeSelected<S, T>(store: Store<S>, selector: (s: S) => T, onChange: (value: T) => void, isEqual: Equality<T> = Object.is) {
  const selection = createSelection<S, T>(isEqual);
  let current = selection.get(store.getState(), selector);
  return store.subscribe(() => {
    const next = selection.get(store.getState(), selector);
    if (Object.is(next, current)) return;
    current = next;
    onChange(next);
  });
}

/** Shallow equality for flat records/arrays of primitives or shared subtrees. */
export function shallowEqual<T>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const ka = Object.keys(a as object), kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;
  for (const k of ka) {
    if (!Object.prototype.hasOwnProperty.call(b, k) || !Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])) return false;
  }
  return true;
}
