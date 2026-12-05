// WP16-lite call points (kontrakter/wp16-entry.md) with the SAME names and signatures as
// game/squad/preTick.ts, which is not on this base. Identity here = RC behaviour.
// SWAP when combined:  export { applySquadPreTick, flushSquadQueue } from '@/game/squad/preTick';
import type { Game } from '@/game/engine';

/** Before every advance(g, seconds): commits staged squad actions on the pre-matchday state. */
export function applySquadPreTick(g: Game, _seconds: number): Game { return g; }
/** On background, before the immediate save: commits everything staged. */
export function flushSquadQueue(g: Game): Game { return g; }
