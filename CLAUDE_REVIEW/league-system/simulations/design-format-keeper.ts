// League-system design (01-game-design.md): cost of "always field a full A team" in every department.
// Compares the engine's manager autopilot (promotes every ready player) with a simple format-aware
// policy that only promotes a ready player when its department keeps >= its match format afterwards.
// Read-only use of the CURRENT engine (no league changes exist yet, so this measures squad flow only).
// Usage (from repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/design-format-keeper.ts \
//     --bundle --platform=node --outfile=/tmp/fk.cjs --log-level=warning && node /tmp/fk.cjs [minutes]
import { act, advance, atCap, canPromote, capacities, count, createGame, facilityPrice, MILESTONES, upgradeCost, type Action, type Game } from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';

const FORMAT = [5, 8, 11, 11, 11];
const NAMES = ['Children', 'Youth', 'Talent', 'Academy', 'Senior'];
const horizon = Number(process.argv[2] ?? 360);
const TICK = 10;

function tryAct(g: Game, a: Action): Game | null { const r = act(g, a); return r.game !== g ? r.game : null; }

// Format-aware policy: one action per call, same priorities as the autopilot where possible.
function keeperStep(g: Game): Game | null {
  if (g.cash < 0) return null;
  for (const m of MILESTONES) if (!g.claimed.includes(m.id) && m.eligible(g)) { const r = tryAct(g, { type: 'claim', id: m.id }); if (r) return r; }
  // Promote only surplus above the department's format (Senior wants 11, so Academy gives up surplus).
  for (let d = 3; d >= 0; d--) {
    const ready = g.players.filter(p => p.department === d && canPromote(g, p));
    const surplus = count(g, d) - FORMAT[d];
    if (ready.length && surplus > 0) { const r = tryAct(g, { type: 'promote', ids: ready.slice(0, surplus).map(p => p.id) }); if (r) return r; }
  }
  const next = g.unlocked.findIndex(u => !u);
  if (next > 0 && g.players.some(p => p.department === next - 1 && p.level >= g.config.promotion[next - 1])) {
    for (const k of ['clubhouse', 'lockers', 'pitch'] as const) if (g.facilities[k] < next + 1) return tryAct(g, { type: 'buy', key: k });
    return tryAct(g, { type: 'unlock', department: next });
  }
  if (!g.stadiumOwned && count(g, 4) >= 11) return tryAct(g, { type: 'build-stadium' });
  const cap = capacities(g);
  if (count(g) >= cap.total) {
    const order = ['coaches', 'balls', 'equipment', 'lockers', 'clubhouse', 'pitch'] as const;
    const limit = order.reduce((a, k) => cap[k] < cap[a] ? k : a, order[0]);
    const r = tryAct(g, { type: 'buy', key: limit }); if (r) return r;
  } else { const r = tryAct(g, { type: 'recruit' }); if (r) return r; }
  if (g.facilities.recruitment === 0 && g.cash > facilityPrice(g, 'recruitment') * 2) { const r = tryAct(g, { type: 'buy', key: 'recruitment' }); if (r) return r; }
  // Train: highest department first (pipeline toward Senior), cheapest within it.
  const trainable = g.players.filter(p => !atCap(g, p)).sort((a, b) => b.department - a.department || upgradeCost(g, a) - upgradeCost(g, b));
  for (const p of trainable.slice(0, 11)) { const r = tryAct(g, { type: 'upgrade', ids: [p.id], amount: 1 }); if (r) return r; }
  return null;
}
function keeper(g: Game) { for (let i = 0; i < 40; i++) { const n = keeperStep(g); if (!n) break; g = n; } return g; }

for (const [label, policy] of [['autopilot (promote all)', autopilot], ['format-keeper', keeper]] as const) {
  let g = createGame(1700000000000);
  const first: Record<string, number> = {};
  const fieldable = [0, 0, 0, 0, 0]; let matchdays = 0;
  for (let t = 0; t <= horizon * 60; t += TICK) {
    g = policy(g);
    const m = t / 60;
    for (let d = 0; d < 5; d++) if (count(g, d) >= FORMAT[d] && first[NAMES[d]] === undefined) first[NAMES[d]] = m;
    if (count(g, 4) >= 11 && g.stadiumOwned && first['Senior registered'] === undefined) first['Senior registered'] = m;
    if (t > 0 && t % 300 === 0) { matchdays++; for (let d = 0; d < 5; d++) if (count(g, d) >= FORMAT[d]) fieldable[d]++; }
    g = advance(g, TICK);
  }
  console.log(`\n== ${label} (${horizon} active min, ${matchdays} matchdays) ==`);
  console.log('first able to field its format (min): ' + Object.entries(first).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(' · '));
  console.log('matchdays with a full A team: ' + NAMES.map((n, d) => `${n} ${fieldable[d]}`).join(' · '));
  console.log(`end: players ${[0, 1, 2, 3, 4].map(d => count(g, d)).join('/')} teams ${g.teams.join('/')} cash $${g.cash.toFixed(0)}`);
}
