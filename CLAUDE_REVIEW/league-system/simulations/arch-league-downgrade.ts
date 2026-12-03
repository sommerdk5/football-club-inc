/**
 * Arkitektur: hvad sker der, når den NUVÆRENDE build (= "ældre build") åbner en save fra liga-buildet?
 * Bruger den ægte loadSave/parseSave med falsk AsyncStorage.
 *  A) additiv: version 2 + nyt felt `ls`        B) versionsbump: version 3 + `ls`
 *
 * Kør fra repo-roden:
 *   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/arch-league-downgrade.ts \
 *     --bundle --platform=node --format=esm --outfile=/var/tmp/arch-league-downgrade.mjs \
 *     --banner:js="import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" \
 *   && node /var/tmp/arch-league-downgrade.mjs
 */
import { createGame } from '../../../artifacts/club-empire/game/engine';
import { simulateSeasonsCarry } from '../../../artifacts/club-empire/game/sim';
import { BACKUP_KEY, loadSave, SAVE_KEY } from '../../../artifacts/club-empire/game/savePersistence';
import { migrateLeague, playYouthMatchday } from '../prototype-migration/league-core';

const mem = () => { const m = new Map<string, string>(); return { m, getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); } }; };
const START = 1_700_000_000_000;

async function scenario(label: string, bump: boolean) {
  const s = mem();
  const old = simulateSeasonsCarry(createGame(START), 5).game;
  s.m.set(SAVE_KEY, JSON.stringify(old));
  // 1. New build starts: loadSave writes BACKUP = the raw v2 save it read.
  await loadSave(s, START);
  // 2. New build plays 3 seasons + youth league and saves.
  const played = migrateLeague(simulateSeasonsCarry(old, 3).game);
  for (let i = 0; i < 40; i++) playYouthMatchday(played);
  const written = bump ? { ...played, version: 3 } : played;
  s.m.set(SAVE_KEY, JSON.stringify(written));
  // 3. User reinstalls/rolls back to the current build and opens the app.
  try {
    const r = await loadSave(s, START + 1);
    if (r.kind !== 'loaded') { console.log(`${label}: ${r.kind}`); return; }
    const lost = played.league.season - r.game.league.season;
    console.log(`${label}: loaded from ${r.source}; senior season ${r.game.league.season} (new build was at ${played.league.season}, ${lost} seasons rolled back); ls kept=${'ls' in r.game}; cash ${r.game.cash === played.cash ? 'identical' : 'DIFFERENT'}${r.source === 'backup' ? `; unreadable primary preserved as ${r.preservedKey}` : ''}`);
    console.log(`  backup now = ${JSON.parse(s.m.get(BACKUP_KEY)!).version === 3 ? 'v3' : 'v2'} raw`);
  } catch (e) { console.log(`${label}: ERROR ${(e as Error).message}`); }
}
await scenario('A additiv (version 2 + ls)', false);
await scenario('B versionsbump (version 3)', true);
