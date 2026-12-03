/**
 * Arkitektur-review: målrettede kant-tilfælde i engine.ts.
 *
 * Kør fra repo-roden:
 *   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/arch-engine-edges.ts \
 *     --bundle --platform=node --outfile=/tmp/arch-engine-edges.cjs && node /tmp/arch-engine-edges.cjs
 */
import { act, advance, clubStrength, createGame, matchSeconds, parseSave, reconcile, winChance, type Game } from '../../artifacts/club-empire/game/engine';
import { saveCheckpoint } from '../../artifacts/club-empire/game/saveCheckpoint';
import { simulateSeasonsCarry } from '../../artifacts/club-empire/game/sim';

const START = 1_700_000_000_000;
const base = simulateSeasonsCarry(createGame(START), 12).game;

// E1. Genstart midt i sæsonen ændrer modstanderne (liftOpponents kører i parseSave, ikke i advance).
{
  let g: Game = JSON.parse(JSON.stringify(base));
  g = advance(g, matchSeconds(g) * 2 + 1); // midt i sæsonen
  // Træn seniorerne kraftigt midt i sæsonen (lovlig spilhandling).
  g = { ...g, cash: 1e12 };
  const seniors = g.players.filter(p => p.department === 4).map(p => p.id);
  for (let i = 0; i < 30; i++) g = act(g, { type: 'upgrade', ids: seniors, amount: 'max' }).game;
  const before = g.league.opponents.map(o => o.strength);
  const wcBefore = winChance(g);
  const inSession = advance(g, 1); // samme session: ingen løft
  const restarted = parseSave(JSON.stringify(g)); // app-genstart
  const after = restarted.league.opponents.map(o => o.strength);
  const avg = (a: number[]) => a.reduce((n, x) => n + x, 0) / a.length;
  console.log(`E1 liftOpponents ved genstart: klubstyrke=${clubStrength(g).toFixed(1)}; modstander-gns i session=${avg(inSession.league.opponents.map(o => o.strength)).toFixed(2)}, efter genstart=${avg(after).toFixed(2)} (før ${avg(before).toFixed(2)}); winChance ${wcBefore.toFixed(2)} -> ${winChance(restarted).toFixed(2)}; tabel uændret=${JSON.stringify(g.league.table) === JSON.stringify(restarted.league.table)}`);
}

// E2. Ulige antal øvrige hold: én modstander får en ekstra ensidig kamp hver runde.
{
  let g: Game = JSON.parse(JSON.stringify(base));
  const season = g.league.season;
  while (g.league.season === season) g = advance(g, matchSeconds(g));
  // Se på sidste sæsons tabel via en kopi lige før sæsonslut.
  let h: Game = JSON.parse(JSON.stringify(g));
  for (let i = 0; i < h.config.matchesPerSeason - 1; i++) h = advance(h, matchSeconds(h));
  const played = h.league.table.map(r => `${r.club ? 'KLUB' : r.name.split(' ')[0]}:${r.p}`);
  console.log(`E2 kampe spillet efter ${h.config.matchesPerSeason - 1} runder (teamsPerDivision=${h.config.teamsPerDivision}): ${played.join(', ')}`);
}

// E3. lastSeen i fremtiden (ur stillet frem én gang) -> offline-progression slået fra indtil ægte tid indhenter.
{
  let g: Game = JSON.parse(JSON.stringify(base));
  g.lastSeen = START;
  // Brugeren stiller uret 1 år frem, åbner appen (får 2 t), stiller det tilbage.
  const ahead = START + 365 * 86400_000;
  const first = reconcile(g, ahead);
  g = saveCheckpoint(first.game, ahead);
  let credited = 0, modals = 0, now = START;
  for (let day = 0; day < 30; day++) {
    now += 86400_000; // ét dagligt besøg efter 24 t væk
    const r = reconcile(g, now);
    credited += r.seconds; if (r.clockChanged) modals++;
    g = saveCheckpoint(r.game, now);
  }
  console.log(`E3 ur-frem-og-tilbage: første besøg krediteret ${first.seconds} s; derefter 30 daglige besøg: krediteret ${credited} s i alt (forventet 30*7200=${30 * 7200}), "clock moved backwards"-modal vist ${modals}/30 gange; lastSeen ligger stadig ${(g.lastSeen - now) / 86400_000} dage i fremtiden`);
}

// E4. NaN i hukommelsen nulstilles tavst af JSON-klonen i advance()/act().
{
  const g = { ...base, cash: NaN } as Game;
  const a = advance(g, 1);
  const b = act(g, { type: 'campaign' });
  console.log(`E4 cash=NaN -> advance(1s).cash=${a.cash.toFixed(3)} (NaN blev til null -> 0 + indtægt); act(campaign) besked="${b.message}", cash=${b.game.cash}`);
}

// E5. config.offlineHours er død konfiguration: værdien gemmes og valideres (<=4) men ignoreres.
{
  const g = { ...base, config: { ...base.config, offlineHours: 0.5 } };
  console.log(`E5 offlineHours=0.5 i save -> reconcile(24t).seconds=${reconcile(g, g.lastSeen + 86400_000).seconds} (MAX_OFFLINE_SECONDS bruges altid)`);
}

// E6. Dev-config kan skrive en save som parseSave selv afviser (permanent låst).
{
  const g0: Game = JSON.parse(JSON.stringify(base));
  const cfg = { ...g0.config, seniorStartAge: 61, retirementFromAge: 70 };
  let g = act(g0, { type: 'config', config: cfg }).game;
  g = { ...g, cash: 1e12 };
  const juniors = g.players.filter(p => p.department === 3).map(p => p.id);
  g = act(g, { type: 'upgrade', ids: juniors, amount: 'max' }).game;
  g = act(g, { type: 'promote', ids: juniors }).game;
  let res: string;
  try { parseSave(JSON.stringify(g)); res = 'indlæst'; } catch (e) { res = 'AFVIST: ' + (e as Error).message; }
  console.log(`E6 dev-config seniorStartAge=61 accepteret af validConfig, promote gemmes -> genindlæsning: ${res}`);
  const cfg2 = { ...g0.config, teamSize: [10, 15, 15, 20, 5] };
  const g2 = act(g0, { type: 'config', config: cfg2 });
  let res2: string;
  try { parseSave(JSON.stringify(g2.game)); res2 = 'indlæst'; } catch (e) { res2 = 'AFVIST: ' + (e as Error).message; }
  console.log(`E6b dev-config teamSize[4]=5 med ${g0.players.filter(p => p.department === 4).length} seniorer: act-besked="${g2.message}" -> genindlæsning: ${res2}`);
}
