/**
 * Arkitektur-review: tilfældige handlinger + tid + urskift; efter HVERT skridt gemmes og genindlæses
 * savet med parseSave (samme sti som GameContext: JSON.stringify -> AsyncStorage -> parseSave).
 * Formål: finde en tilstand som act/advance/reconcile kan skrive, men som parseSave afviser
 * (= permanent låst save, da Gate kun tilbyder "Try again").
 *
 * Kør fra repo-roden:
 *   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/arch-fuzz-actions.ts \
 *     --bundle --platform=node --outfile=/tmp/arch-fuzz-actions.cjs && node /tmp/arch-fuzz-actions.cjs [runs] [steps]
 */
import { act, advance, createGame, GOODS, parseSave, reconcile, STADIUM_KEYS, type Action, type Game } from '../../artifacts/club-empire/game/engine';
import { OFFICE_KEYS } from '../../artifacts/club-empire/game/offices';
import { saveCheckpoint } from '../../artifacts/club-empire/game/saveCheckpoint';
import { autopilot } from '../../artifacts/club-empire/game/sim';

const RUNS = Number(process.argv[2] ?? 20), STEPS = Number(process.argv[3] ?? 2000);
let seed = 7;
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const FAC = ['coaches', 'balls', 'equipment', 'lockers', 'pitch', 'clubhouse', 'recruitment', 'social'] as const;

function randomAction(g: Game): Action {
  const ids = g.players.map(p => p.id);
  const some = ids.filter(() => rnd() < 0.5);
  const r = rnd();
  if (r < 0.15) return { type: 'upgrade', ids: some, amount: pick([1, 5, 10, 'max'] as const) };
  if (r < 0.25) return { type: 'promote', ids };
  if (r < 0.35) return { type: 'buy', key: pick(FAC) };
  if (r < 0.45) return { type: 'stadium', key: pick(STADIUM_KEYS) };
  if (r < 0.5) return { type: 'recruit' };
  if (r < 0.55) return { type: 'unlock', department: 1 + Math.floor(rnd() * 4) };
  if (r < 0.6) return { type: 'office', key: pick(OFFICE_KEYS) };
  if (r < 0.63) return { type: 'recruitment-toggle' };
  if (r < 0.66) return { type: 'build-stadium' };
  if (r < 0.7) return { type: 'sell', id: pick(ids.length ? ids : [0]) };
  if (r < 0.74) return { type: 'downsize', key: pick(['coaches', 'recruitment', 'staff', 'marketing'] as const) };
  if (r < 0.77) return { type: 'campaign' };
  if (r < 0.8) return { type: 'sponsor' };
  if (r < 0.85) return { type: 'stock', key: pick(GOODS).key, amount: Math.floor(rnd() * 500) - 10 };
  if (r < 0.88) return { type: 'refill' };
  if (r < 0.9) return { type: 'claim', id: pick(['first-level', 'first-win', 'ten-players', 'fans-100', 'youth', 'promoted', 'stadium-500', 'academy', 'senior', 'div-10', 'div-1']) };
  return { type: 'club', club: { ...g.club, name: pick(['Evergreen FC', 'Ærø Boldklub', '  ', 'A'.repeat(33), 'Riverside United']) } };
}

let rejects = 0, checks = 0, nonFiniteWrites = 0;
const firstFailures: string[] = [];
const t0 = Date.now();
for (let run = 0; run < RUNS; run++) {
  let now = 1_700_000_000_000 + run * 1e9;
  let g = createGame(now);
  if (run % 2) g = { ...g, cash: 10 ** (2 + Math.floor(rnd() * 7)) };
  for (let step = 0; step < STEPS; step++) {
    const r = rnd();
    if (r < 0.5) g = act(g, randomAction(g)).game;
    else if (r < 0.7) g = autopilot(g, 5);
    else if (r < 0.9) { const s = rnd() * 400; g = advance(g, s); now += s * 1000; }
    else {
      // Baggrund -> evt. urskift -> resume
      g = saveCheckpoint(g, now);
      const jump = rnd() < 0.2 ? -rnd() * 86400_000 : rnd() * 5 * 3600_000;
      now += jump;
      g = reconcile(g, now).game;
    }
    g = saveCheckpoint(g, now);
    const raw = JSON.stringify(g);
    checks++;
    if (raw.includes('null')) nonFiniteWrites++;
    try { g = parseSave(raw); } catch (e) {
      rejects++;
      if (firstFailures.length < 5) firstFailures.push(`run ${run} step ${step}: ${(e as Error).message}`);
      g = JSON.parse(raw);
    }
  }
}
console.log(`SUMMARY: ${checks} gem/indlæs-cyklusser, ${rejects} afvist af parseSave, ${nonFiniteWrites} skrivninger indeholdt null (NaN/Infinity), ${((Date.now() - t0) / 1000).toFixed(1)} s`);
for (const f of firstFailures) console.log('  ' + f);
