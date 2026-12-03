// Game-design review: compare the engine's goal-led "manager" autopilot with a degenerate
// "Youth farm" that never develops beyond Youth (membership fees: Children 1, Youth 3,
// Talent 2, Academy 0.5, Senior 0 + wage). Also: what a FirstSteps-follower who buys the
// stadium as soon as step 3 is shown loses. Read-only use of the engine.
// Usage (from repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/design-fee-paradox.ts --bundle --platform=node --outfile=/tmp/fee.cjs && node /tmp/fee.cjs
import { act, advance, createGame, economy, count, capacities, leagueEligibility, MILESTONES, type Action, type Game } from '../../artifacts/club-empire/game/engine';
import { autopilot } from '../../artifacts/club-empire/game/sim';

const tryAct = (g: Game, a: Action) => { const r = act(g, a); return r.game !== g ? r.game : null; };

function farmStep(g: Game): Game | null {
  for (const m of MILESTONES) if (!g.claimed.includes(m.id) && m.eligible(g)) { const r = tryAct(g, { type: 'claim', id: m.id }); if (r) return r; }
  if (!g.unlocked[1] && g.players.some(p => p.level >= 3)) {
    for (const k of ['clubhouse', 'lockers', 'pitch'] as const) if (g.facilities[k] < 2) return tryAct(g, { type: 'buy', key: k });
    return tryAct(g, { type: 'unlock', department: 1 });
  }
  const promo = tryAct(g, { type: 'promote', ids: g.players.filter(p => p.department === 0).map(p => p.id) });
  if (promo) return promo;
  const cap = capacities(g);
  if (count(g) >= cap.total) {
    const order = ['coaches', 'balls', 'equipment', 'lockers', 'clubhouse', 'pitch'] as const;
    const limit = order.reduce((a, k) => cap[k] < cap[a] ? k : a, order[0]);
    const r = tryAct(g, { type: 'buy', key: limit }); if (r) return r;
  } else { const r = tryAct(g, { type: 'recruit' }); if (r) return r; }
  return tryAct(g, { type: 'upgrade', ids: g.players.filter(p => p.department === 0).map(p => p.id), amount: 1 });
}
function farm(g: Game) { for (let i = 0; i < 40; i++) { const n = farmStep(g); if (!n) break; g = n; } return g; }

// FirstSteps follower: identical to autopilot except it buys the stadium the moment cash allows
// once the guide shows step 3 (a player has reached level 2), and saves for it until then.
function follower(g: Game) {
  if (!g.stadiumOwned && g.players.some(p => p.level >= 2)) {
    const r = tryAct(g, { type: 'build-stadium' });
    if (r) return autopilot(r);
    // save: only free actions (claims, promotions)
    let x = g;
    for (const m of MILESTONES) if (!x.claimed.includes(m.id) && m.eligible(x)) x = tryAct(x, { type: 'claim', id: m.id }) ?? x;
    return tryAct(x, { type: 'promote', ids: x.players.map(p => p.id) }) ?? x;
  }
  return autopilot(g);
}

const runs: [string, (g: Game) => Game][] = [['manager autopilot', autopilot], ['Youth farm', farm], ['FirstSteps stadium-first', follower]];
for (const [name, policy] of runs) {
  let g = createGame(1_700_000_000_000);
  let eligibleAt = -1;
  const out: string[] = [];
  for (let t = 0; t <= 6 * 3600; t += 10) {
    g = policy(g);
    if (eligibleAt < 0 && leagueEligibility(g).eligible) eligibleAt = t / 60;
    if ([600, 1800, 3600, 7200, 10800, 14400, 21600].includes(t)) {
      const e = economy(g);
      out.push(`t=${t / 60}m net $${e.net.toFixed(1)}/min cash $${g.cash.toFixed(0)} players ${[0, 1, 2, 3, 4].map(d => count(g, d)).join('/')} cap ${capacities(g).total}`);
    }
    g = advance(g, 10);
  }
  console.log(`\n=== ${name} === league eligible at ${eligibleAt < 0 ? 'never (6h)' : eligibleAt.toFixed(1) + ' min'}`);
  for (const l of out) console.log('  ' + l);
}
