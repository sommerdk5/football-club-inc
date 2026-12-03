// League-system design (01-game-design.md): when would each department be able to field a team
// under the owner's formats (Children 5v5, Youth 8v8, Talent/Academy/Senior 11v11)?
// Read-only use of the CURRENT engine + its "manager" autopilot. Nothing in the repo is modified.
// Usage (from repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/design-league-timeline.ts \
//     --bundle --platform=node --outfile=/tmp/lt.cjs --log-level=warning && node /tmp/lt.cjs [minutes] [seed]
// Output: first time (active minutes) each department reaches its format, team counts at checkpoints,
// and how many 5-minute matchdays each department's LAST team / A team would have been short (=forfeit).
import { createGame, advance, count, teamCount, type Game } from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';

const FORMAT = [5, 8, 11, 11, 11];
const NAMES = ['Children', 'Youth', 'Talent', 'Academy', 'Senior'];
const horizon = Number(process.argv[2] ?? 300);
const seed = Number(process.argv[3] ?? 1700000000000);
const TICK = 10, MATCHDAY = 300;

let g: Game = createGame(seed);
const first: Record<string, number> = {};
const mark = (k: string, m: number) => { if (first[k] === undefined) first[k] = m; };
// Per department: matchdays where the dept was open but (a) best-sorted A team short, (b) any registered team short.
const shortA = [0, 0, 0, 0, 0], shortAny = [0, 0, 0, 0, 0], open = [0, 0, 0, 0, 0];
const snaps: string[] = [];
const SNAP = new Set([5, 10, 15, 20, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480, 600]);
for (let t = 0; t <= horizon * 60; t += TICK) {
  g = autopilot(g);
  const m = t / 60;
  for (let d = 0; d < 5; d++) {
    const n = count(g, d);
    if (g.unlocked[d]) mark(`${NAMES[d]} opened`, m);
    if (n >= 1) mark(`${NAMES[d]} 1st player`, m);
    if (n >= FORMAT[d]) mark(`${NAMES[d]} can field ${FORMAT[d]}`, m);
    if (n >= 2 * FORMAT[d]) mark(`${NAMES[d]} can field 2 teams`, m);
  }
  if (t > 0 && t % MATCHDAY === 0) {
    for (let d = 0; d < 5; d++) {
      if (!g.unlocked[d] || count(g, d) === 0) continue;
      open[d]++;
      // Proposed rule: players auto-sorted best-first, so only the LAST team can be short.
      // A team short = whole department below format. "Any" = engine's current team split (array order).
      if (count(g, d) < FORMAT[d]) shortA[d]++;
      for (let i = 0; i < g.teams[d]; i++) if (teamCount(g, d, i) > 0 && teamCount(g, d, i) < FORMAT[d]) { shortAny[d]++; break; }
    }
  }
  if (SNAP.has(m)) snaps.push(`t=${String(m).padStart(3)}m players ${[0, 1, 2, 3, 4].map(d => count(g, d)).join('/')} teams ${g.teams.join('/')} cash $${g.cash.toFixed(0)}`);
  g = advance(g, TICK);
}
console.log(`seed ${seed}, horizon ${horizon} active min, manager autopilot (promotes every ready player at once)`);
console.log(snaps.join('\n'));
console.log('\nFirst time (active minutes):');
for (const [k, v] of Object.entries(first).sort((a, b) => a[1] - b[1])) console.log(`  ${v.toFixed(1).padStart(6)}  ${k}`);
console.log('\nMatchdays (every 5 min) after the department opened:');
for (let d = 0; d < 5; d++) console.log(`  ${NAMES[d].padEnd(9)} open ${String(open[d]).padStart(3)} · whole dept below format ${String(shortA[d]).padStart(3)} · some non-empty team below format (current split) ${String(shortAny[d]).padStart(3)}`);
