/**
 * Arkitektur-review: langtidskørsel (1000 sæsoner) med save-round-trip, overløb og tick-omkostning.
 *
 * Kør fra repo-roden:
 *   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/arch-long-run.ts \
 *     --bundle --platform=node --outfile=/tmp/arch-long-run.cjs && node /tmp/arch-long-run.cjs [sæsoner]
 */
import { advance, createGame, economy, parseSave, reconcile, type Game } from '../../artifacts/club-empire/game/engine';
import { simulateSeasonsCarry } from '../../artifacts/club-empire/game/sim';

const SEASONS = Number(process.argv[2] ?? 1000);
const CHUNK = 25;
const start = 1_700_000_000_000;
let g: Game = createGame(start);
let roundTripFailures = 0, nonFinite = 0;
const t0 = Date.now();
console.log('| sæson | division | cash | spillere | seniorer | eventId | nextId | save-bytes | ms pr. 1s-tick | ms parseSave |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (let done = 0; done < SEASONS; done += CHUNK) {
  g = simulateSeasonsCarry(g, CHUNK).game;
  const raw = JSON.stringify(g);
  const p0 = performance.now();
  try { g = parseSave(raw); } catch (e) { roundTripFailures++; console.log('ROUND-TRIP FEJL', (e as Error).message); }
  const parseMs = performance.now() - p0;
  if (!Number.isFinite(g.cash) || !Number.isFinite(economy(g).net)) nonFinite++;
  // Foreground tick: GameContext kalder advance(g, 1) hvert sekund (deep-clone via JSON).
  const k0 = performance.now();
  let h = g; for (let i = 0; i < 20; i++) h = advance(h, 1);
  const tickMs = (performance.now() - k0) / 20;
  if (done % 100 === 0 || done + CHUNK >= SEASONS) {
    console.log(`| ${g.league.season} | ${g.league.division} | ${g.cash.toExponential(3)} | ${g.players.length} | ${g.players.filter(p => p.department === 4).length} | ${g.eventId} | ${g.nextId} | ${raw.length} | ${tickMs.toFixed(2)} | ${parseMs.toFixed(1)} |`);
  }
}
// Offline-afregning på den endelige save
const r = reconcile(g, g.lastSeen + 7200_000);
console.log(`\nSUMMARY: ${SEASONS} sæsoner på ${((Date.now() - t0) / 1000).toFixed(1)} s; round-trip-fejl=${roundTripFailures}; ikke-endelige værdier=${nonFinite}; offline 2t: ${r.amount.toFixed(0)} (finite=${Number.isFinite(r.amount)})`);
console.log(`Overløbsestimat: eventId vokser ~${(g.eventId / SEASONS).toFixed(0)}/sæson -> Number.MAX_SAFE_INTEGER nås efter ~${(Number.MAX_SAFE_INTEGER / Math.max(1, g.eventId / SEASONS)).toExponential(1)} sæsoner.`);
