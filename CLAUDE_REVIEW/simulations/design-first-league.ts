// Game-design review: the first league matches as the player experiences them
// (score, crowd, matchday money vs. passive income), plus first retirements and
// whether the league ever freezes again. Read-only use of the engine.
// Usage (from repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/design-first-league.ts --bundle --platform=node --outfile=/tmp/fl.cjs && node /tmp/fl.cjs
import { createGame, advance, economy, count, leagueEligibility, clubStrength, winChance, matchSeconds, matchdayForecast, type Game } from '../../artifacts/club-empire/game/engine';
import { autopilot, simulateSeasonsCarry } from '../../artifacts/club-empire/game/sim';

for (const seed of [1, 2, 3]) {
  let g: Game = createGame(seed);
  let t = 0;
  while (!leagueEligibility(g).eligible) { g = autopilot(g); g = advance(g, 10); t += 10; }
  console.log(`\n=== seed ${seed}: eligible at ${(t / 60).toFixed(1)} min, strength ${clubStrength(g).toFixed(2)}, win chance ${(winChance(g) * 100).toFixed(0)}%, fans ${g.fans}, forecast ${matchdayForecast(g).attendance}/${matchdayForecast(g).capacity}`);
  for (let m = 0; m < 14; m++) {
    g = autopilot(g);
    const before = g.league.reports.length;
    let guard = 0;
    while (g.league.reports.length === before && guard++ < 100) { g = advance(g, 10); g = autopilot(g); }
    const r = g.league.reports[g.league.reports.length - 1];
    const e = economy(g);
    console.log(`  S${r.season}R${r.round} ${r.gf}-${r.ga} vs ${r.opponent.padEnd(20)} crowd ${String(r.attendance).padStart(4)}/${r.capacity} matchday net $${r.net.toFixed(1).padStart(6)} | passive net $${(e.net * matchSeconds(g) / 60).toFixed(1).padStart(6)} per 5 min | str ${r.strength.toFixed(1)} vs ${r.opponentStrength.toFixed(1)} | cash $${g.cash.toFixed(0)}`);
  }
  // Careers: when do retirements start, and does eligibility ever drop again?
  const { game, rows } = simulateSeasonsCarry(g, 40, 'manager');
  const firstRet = game.events.find(e => e.title === 'Retirement announced');
  let frozen = 0;
  for (const _ of rows) { /* rows are season ends only */ }
  if (!leagueEligibility(game).eligible) frozen++;
  console.log(`  after 40 more seasons: seniors ${count(game, 4)}, retiring flagged now ${game.players.filter(p => p.retiring).length}, any retirement event in last 30 events: ${firstRet ? 'yes' : 'no'}, eligible at end: ${leagueEligibility(game).eligible}`);
}

// Minimal-squad club: exactly 11 seniors. How long until a retirement takes it below 11?
{
  let g: Game = createGame(7);
  while (!leagueEligibility(g).eligible) { g = autopilot(g); g = advance(g, 10); }
  // keep exactly the best 11 seniors (a player who stops promoting once registered)
  const seniors = g.players.filter(p => p.department === 4).sort((a, b) => b.level - a.level);
  const keep = new Set(seniors.slice(0, 11).map(p => p.id));
  g = { ...g, players: g.players.filter(p => p.department !== 4 || keep.has(p.id)) };
  let s = 0;
  while (leagueEligibility(g).eligible && s < 60 * 12) { g = advance(g, matchSeconds(g)); s++; }
  console.log(`\nminimal 11-senior club that never promotes again: league ${leagueEligibility(g).eligible ? 'still open' : 'FROZE'} after ${s} matches (~${(s / 12).toFixed(1)} seasons, ~${(s * 5 / 60).toFixed(1)} active hours); reason: "${leagueEligibility(g).reason}"`);
}
