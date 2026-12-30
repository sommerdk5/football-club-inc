// Equality functions for game selectors: "has anything this view shows changed?"
// Pure (no React), covered by game/gameStore.check.ts.
//
// The 1 s tick only moves a handful of fields (TICK_FIELDS and league.matchTimer).
// Views that do not display those fields compare with `sameIgnoringTick`, which
// with structural sharing (gameStore.shareStructure) is a cheap reference check.
// Views that read a tick field through a derived value (an affordability flag,
// a match phase) add that derived value to their comparison.
import { matchSeconds, refillPlan, type Game } from './engine';
import { groundsState } from './grounds';
import { OFFICE_KEYS, officeReason } from './offices';
import { shallowEqual } from './gameStore';

/** Top-level fields that change on (almost) every tick. league.matchTimer also does. */
// 3.0 prototype: `mgr` holds Children training points that move every tick; views that show the
// manager derive what they need (groundsSignature, ManagerCard).
export const TICK_FIELDS = ['cash', 'activeSeconds', 'recruitProgress', 'lastSeen', 'clockDebtSeconds', 'cashShopRateHistory', 'mgr'] as const satisfies readonly (keyof Game)[];
const TICK = new Set<string>(TICK_FIELDS);

/** True when a and b differ at most in the per-second fields (cash, clocks, timers). */
export function sameIgnoringTick(a: Game | null, b: Game | null): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) {
    if (TICK.has(k)) continue;
    const va = (a as Record<string, unknown>)[k], vb = (b as Record<string, unknown>)[k];
    if (k === 'league') {
      const { matchTimer: _a, ...la } = va as Game['league'];
      const { matchTimer: _b, ...lb } = vb as Game['league'];
      if (!shallowEqual(la, lb)) return false;
      continue;
    }
    if (!Object.is(va, vb)) return false;
  }
  return true;
}

/** Everything the grounds map derives from tick fields (match phase, countdown, buildable office lots). */
export function groundsSignature(g: Game): string {
  const s = groundsState(g);
  const remaining = s.phase === 'arriving' ? Math.max(0, Math.ceil(matchSeconds(g) - g.league.matchTimer)) : -1;
  const ready = OFFICE_KEYS.map((k) => (officeReason(g, k) ? 0 : 1)).join('');
  const m = g.mgr ? `${g.mgr.pos}|${g.activeSeconds < g.mgr.arriveAt ? 'walk' : 'here'}|${g.mgr.coach}|${g.mgr.sellers.join(',')}` : '';
  return `${s.phase}|${s.attendance}|${s.cars}|${s.report?.id ?? ''}|${remaining}|${ready}|${m}`;
}

/** Grounds re-render only when structure changes or what the map shows from the tick changes. */
export function groundsViewEqual(a: Game | null, b: Game | null): boolean {
  if (!a || !b) return Object.is(a, b);
  return sameIgnoringTick(a, b) && groundsSignature(a) === groundsSignature(b);
}

/** Stock card: the refill plan is limited by available cash. */
export function stockViewEqual(a: Game | null, b: Game | null): boolean {
  if (!a || !b) return Object.is(a, b);
  return sameIgnoringTick(a, b) && JSON.stringify(refillPlan(a)) === JSON.stringify(refillPlan(b));
}

/** Same test as the screens' `disabled={g.cash < cost}`, inverted; a free action (cost 0, e.g. the rescue recruit) is affordable even in debt. */
export const affordable = (g: Game, cost: number) => cost <= 0 || !(g.cash < cost);
