/**
 * Arkitektur-review: falsk "clock moved backwards" ved korte baggrund/forgrund-skift.
 *
 * Kør fra repo-roden:
 *   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/arch-clock-skew.ts \
 *     --bundle --platform=node --outfile=/tmp/arch-clock-skew.cjs && node /tmp/arch-clock-skew.cjs
 *
 * Model: den ægte components/gameClock.ts + game/saveCheckpoint.ts + engine.reconcile køres med en
 * falsk fetch (HTTP Date-header har sekund-opløsning, som RFC 7231 kræver) og en falsk performance.now().
 * Sekvensen er præcis den i GameContext.tsx:
 *   load: refreshGameClock()  ->  spil X s  ->  AppState 'inactive'/'background': save() => saveCheckpoint(g, gameNow())
 *   -> d sekunder senere 'active': refreshGameClock(); reconcile(g, gameNow()); if (clockChanged || seconds>=60) vis offline-modal
 */
import { createGame, reconcile } from '../../artifacts/club-empire/game/engine';
import { saveCheckpoint } from '../../artifacts/club-empire/game/saveCheckpoint';

let trueNow = 1_700_000_000_000; // ægte UTC i ms
let perf = 0;                    // monotont ur i ms
const latencyMs = 80;            // round-trip
(globalThis as any).performance = { now: () => perf };
(globalThis as any).fetch = async () => {
  // Serveren stempler Date midt i round-trip, afkortet til hele sekunder.
  const stamped = Math.floor((trueNow + latencyMs / 2) / 1000) * 1000;
  trueNow += latencyMs; perf += latencyMs;
  return { ok: true, headers: { get: (h: string) => h.toLowerCase() === 'date' ? new Date(stamped).toUTCString() : null } };
};
process.env.EXPO_PUBLIC_DOMAIN = 'example.invalid';

async function main() {
  const { gameNow, refreshGameClock } = await import('../../artifacts/club-empire/components/gameClock');
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  const tick = (ms: number) => { trueNow += ms; perf += ms; };
  const durations = [0.2, 0.5, 1, 1.5, 2, 5, 30];
  console.log('| fravær (s) | forsøg | falsk clockChanged | offline-modal vist | gns. krediterede sekunder |');
  console.log('|---|---|---|---|---|');
  for (const away of durations) {
    let changed = 0, modal = 0, credited = 0;
    const N = 2000;
    for (let i = 0; i < N; i++) {
      tick(rnd() * 5000);                        // tilfældig sub-sekund fase
      await refreshGameClock();                  // load / sidste resume
      let g = createGame(gameNow());
      tick(5000 + rnd() * 60_000);               // spil i forgrunden
      g = saveCheckpoint(g, gameNow());          // AppState -> inactive/background: save()
      tick(away * 1000);                         // fx Face ID, kontrolcenter, App Store-købsark, ATT-prompt
      await refreshGameClock();                  // resume
      const r = reconcile(g, gameNow());
      if (r.clockChanged) changed++;
      if (r.clockChanged || r.seconds >= 60) modal++;
      credited += r.seconds;
    }
    console.log(`| ${away} | ${N} | ${(100 * changed / N).toFixed(1)} % | ${(100 * modal / N).toFixed(1)} % | ${(credited / N).toFixed(3)} (ægte ${away}) |`);
  }
}
main();
