// Game-design review: trace an engaged ("manager") player's first hours.
// Read-only use of the engine; nothing in the repo is modified.
// Usage (from repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/design-early-timeline.ts --bundle --platform=node --outfile=/tmp/early.cjs && node /tmp/early.cjs <seeds,comma> <minutes>
import { createGame, advance, economy, count, capacities, leagueEligibility, clubStrength, matchdayForecast, MILESTONES, suggestions, type Game } from '../../artifacts/club-empire/game/engine';
import { autopilot } from '../../artifacts/club-empire/game/sim';

const TICK = 10; // seconds between player "looks"
const SNAP = new Set([1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300, 360, 480, 600]);
const seeds = (process.argv[2] ?? '1700000000000,1700000123457,1712345678901').split(',').map(Number);
const horizonMin = Number(process.argv[3] ?? 360);
const quiet = process.argv[4] === 'quiet';

function deptCounts(g: Game) { return [0, 1, 2, 3, 4].map(d => count(g, d)).join('/'); }
function sig(g: Game) {
  return JSON.stringify([g.facilities, g.stadium, g.unlocked, g.stadiumOwned, g.offices, g.players.map(p => [p.id, p.department, p.level]), g.claimed, g.stock]);
}

for (const seed of seeds) {
  let g = createGame(seed);
  console.log(`\n=== seed ${seed} === start cash $${g.cash} net $${economy(g).net.toFixed(2)}/min cap ${capacities(g).total} players ${count(g)}`);
  const firsts: Record<string, number> = {};
  const mark = (k: string, t: number) => { if (firsts[k] === undefined) firsts[k] = t; };
  let lastAction = 0, longestIdle = 0, longestIdleAt = 0;
  const idleGaps: [number, number][] = [];
  for (let t = 0; t <= horizonMin * 60; t += TICK) {
    const before = sig(g);
    g = autopilot(g);
    const acted = sig(g) !== before;
    if (acted) {
      const gap = t - lastAction;
      if (gap >= 120) idleGaps.push([lastAction / 60, gap / 60]);
      if (gap > longestIdle) { longestIdle = gap; longestIdleAt = lastAction; }
      lastAction = t;
    }
    const m = t / 60;
    if (count(g) > 5) mark('first recruit', m);
    if (g.players.some(p => p.level >= 2)) mark('first level 2', m);
    for (let d = 1; d < 5; d++) if (g.unlocked[d]) mark(`unlock ${['', 'Youth', 'Talent', 'Academy', 'Senior'][d]}`, m);
    if (count(g, 4) > 0) mark('first senior', m);
    if (g.stadiumOwned) mark('stadium built', m);
    if (g.offices.recruitment || g.facilities.recruitment > 0) mark('recruitment office', m);
    if (g.facilities.social > 0) mark('first SoMe', m);
    if (g.stadium.marketing > 0) mark('first marketing', m);
    if (count(g, 4) >= 11) mark('11 seniors', m);
    if (leagueEligibility(g).eligible) mark('league eligible', m);
    if (g.league.reports.length > 0) mark('first match', m);
    if (g.league.history.length > 0) mark('first season end', m);
    if (g.league.history.some(h => h.promoted)) mark('first promotion', m);
    for (const ms of MILESTONES) if (g.claimed.includes(ms.id)) mark(`ms:${ms.id}`, m);
    if (SNAP.has(m) && !quiet) {
      const e = economy(g), el = leagueEligibility(g), f = matchdayForecast(g);
      const sug = suggestions(g).map(s => `${s.label}($${s.cost.toFixed(0)})`).join(', ');
      console.log(`t=${String(m).padStart(3)}m cash $${g.cash.toFixed(0).padStart(6)} net ${e.net.toFixed(2).padStart(7)}/min (fees ${e.fees.toFixed(1)} SoMe ${e.social.toFixed(1)} spons ${e.sponsors.toFixed(1)} wages ${e.wages.toFixed(1)}) players ${deptCounts(g)} cap ${capacities(g).total} str ${clubStrength(g).toFixed(1)} div ${g.league.division} S${g.league.season}R${g.league.round} fans ${g.fans} seats ${f.capacity} ${el.eligible ? 'ELIGIBLE' : 'locked: ' + el.reason}`);
      console.log(`        HUD chips: ${sug}`);
    }
    g = advance(g, TICK);
  }
  console.log('firsts (minutes):', Object.entries(firsts).map(([k, v]) => `${k}=${v.toFixed(1)}`).join(' | '));
  console.log(`longest gap without any autopilot action: ${(longestIdle / 60).toFixed(1)} min starting at ${(longestIdleAt / 60).toFixed(1)} min`);
  console.log('gaps >=2 min (start+len):', idleGaps.slice(0, 30).map(([s, l]) => `${s.toFixed(1)}+${l.toFixed(1)}`).join(' '));
}
