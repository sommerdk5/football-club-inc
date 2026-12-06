// Template probe for r3-longrun (track F). Copy it per round 3 helper (L1 stadium goal, L2 Div 1
// records, L3 age profile, L4 badges): import the helper from '../game/...' (the probe is copied
// next to the harness inside <worktree>/artifacts/club-empire/), call it in run(), and compare its
// numbers with ctx.ref in verify(). This example checks TODAY's display layer, so it passes on the
// baseline: the stadium forecast (L1 inputs) and trophy-cabinet badge values (L4 inputs).
//   node CLAUDE_REVIEW/simulations/r3-longrun.mjs --probe CLAUDE_REVIEW/simulations/r3-probes/example-today.ts
import { matchdayForecast, type Game } from '../game/engine';
import { trophyCabinet } from '../game/league/views';
import type { Probe, ProbeCtx } from './r3-longrun';

export const probe: Probe = {
  id: 'example-today',
  run(g: Game) {
    const f = matchdayForecast(g);
    const cab = trophyCabinet(g);
    return { capacity: f.capacity, demand: f.demand, badges: cab ? Object.fromEntries(cab.badges.map(b => [b.key, b.value])) : null };
  },
  verify(out: unknown, ctx: ProbeCtx) {
    const o = out as { capacity: number; demand: number; badges: Record<string, number> | null };
    const L1 = ctx.ref.L1 as { capacity: number; demand: number };
    const problems: string[] = [];
    if (o.capacity !== L1.capacity) problems.push(`capacity ${o.capacity} != ref ${L1.capacity}`);
    if (o.demand !== L1.demand) problems.push(`demand ${o.demand} != ref ${L1.demand}`);
    // L4 (badges.extended): a new tier ladder may add badges, but must keep these values.
    for (const [k, v] of Object.entries((ctx.ref.L4 ?? {}) as Record<string, number>)) if (o.badges?.[k] !== v) problems.push(`badge ${k} ${o.badges?.[k]} != ref ${v}`);
    return problems;
  },
};
