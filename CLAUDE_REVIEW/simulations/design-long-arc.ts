// Game-design review: the long arc (league seasons) for the engine's own "manager" autopilot,
// plus what is left to buy once Division 1 is reached. Read-only use of the engine.
// Usage (from repo root):
//   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/design-long-arc.ts --bundle --platform=node --outfile=/tmp/arc.cjs && node /tmp/arc.cjs <seeds,comma> <seasons>
import { createGame, economy, count, clubStrength, matchdayForecast, facilityPrice, stadiumPrice, MILESTONES, leagueEligibility, advance, type Game } from '../../artifacts/club-empire/game/engine';
import { simulateSeasonsCarry, autopilot } from '../../artifacts/club-empire/game/sim';
import { OFFICES, officePrice, ownsOffice } from '../../artifacts/club-empire/game/offices';

const seeds = (process.argv[2] ?? '1,2,3,4,5,6').split(',').map(Number);
const seasons = Number(process.argv[3] ?? 60);

// Reach league eligibility first with the same autopilot, 10-second looks.
function toLeague(seed: number) {
  let g = createGame(seed);
  let t = 0;
  while (!leagueEligibility(g).eligible && t < 24 * 3600) { g = autopilot(g); g = advance(g, 10); t += 10; }
  return { g, minutes: t / 60 };
}

for (const seed of seeds) {
  const { g: start, minutes: pre } = toLeague(seed);
  const { game, rows } = simulateSeasonsCarry(start, seasons, 'manager');
  console.log(`\n=== seed ${seed}: league eligible after ${pre.toFixed(0)} active min ===`);
  console.log('season div pos   cash        net/min  seniors fans    str   seats  cumHours');
  let firstDiv1 = -1, first10 = -1, relegations = 0, promotions = 0;
  let prevDiv = 20;
  for (const r of rows) {
    if (r.division < prevDiv || (rows.indexOf(r) > 0 && r.division < rows[rows.indexOf(r) - 1].division)) { /* noop */ }
    prevDiv = r.division;
    const show = r.season <= 5 || r.season % 5 === 0 || r.division === 1;
    if (show && (r.season <= 60)) console.log(`${String(r.season).padStart(6)} ${String(r.division).padStart(3)} ${String(r.position).padStart(3)} ${r.cash.toFixed(0).padStart(11)} ${r.net.toFixed(1).padStart(10)} ${String(r.players).padStart(7)} ${String(r.fans).padStart(6)} ${r.strength.toFixed(1).padStart(6)} ${String(r.capacity).padStart(6)} ${((pre + r.minutes) / 60).toFixed(1).padStart(8)}`);
  }
  const h = game.league.history;
  for (const s of h) { if (s.promoted) promotions++; if (s.relegated) relegations++; }
  const d1 = h.find(s => s.division === 1); if (d1) firstDiv1 = d1.season;
  const d10 = h.find(s => s.division <= 10); if (d10) first10 = d10.season;
  const titlesInDiv1 = h.filter(s => s.division === 1 && s.position === 1).length;
  console.log(`promotions ${promotions}, relegations ${relegations}, first season played in Div<=10: ${first10}, first season in Div 1: ${firstDiv1}, Div-1 titles: ${titlesInDiv1}`);
  // Endgame spend check: what is the most expensive meaningful thing left vs. cash/net?
  const e = economy(game);
  const offLeft = OFFICES.filter(o => !ownsOffice(game, o.key)).map(o => officePrice(game, o.key));
  const cheapStand = Math.min(...(['north', 'south', 'east', 'west'] as const).map(k => stadiumPrice(game, k)));
  console.log(`end: cash $${game.cash.toFixed(0)}, net $${e.net.toFixed(0)}/min, offices owned ${OFFICES.length - offLeft.length}/11, next stand $${cheapStand}, next coach $${facilityPrice(game, 'coaches').toFixed(0)}, seats ${matchdayForecast(game).capacity}, fans ${game.fans}, seniors ${count(game, 4)}, str ${clubStrength(game).toFixed(1)}`);
  console.log(`end milestones claimed: ${game.claimed.length}/${MILESTONES.length}; minutes of net income in cash: ${(game.cash / Math.max(1, e.net)).toFixed(0)}`);
}
