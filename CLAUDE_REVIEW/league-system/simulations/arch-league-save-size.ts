/**
 * Arkitektur: save-størrelse og performance for liga-systemet over 1.000 spilletimer.
 *
 * 12.000 kampdage à 5 min = 1.000 timer (= 1.000 seniorsæsoner à 12 kampe).
 * Pr. kampdag: den eksisterende motor (manager-autopilot + advance) spiller seniorkampen,
 * derefter migrateLeague (sync) og én fælles ungdomskampdag for alle ungdomsdivisioner.
 *
 * Kør fra repo-roden:
 *   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/arch-league-save-size.ts \
 *     --bundle --platform=node --format=esm --outfile=/var/tmp/arch-league-save-size.mjs \
 *     --banner:js="import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" \
 *   && node /var/tmp/arch-league-save-size.mjs [timer=1000]
 */
import historic from '../../../artifacts/club-empire/game/fixtures/historic-saves.json';
import baselines from '../../../artifacts/club-empire/game/office-baseline.json';
import { advance, createGame, matchSeconds, parseSave, type Game } from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';
import { migrateLeague, playYouthMatchday, validateLeague, type G } from '../prototype-migration/league-core';

const HOURS = Number(process.argv[2] ?? 1000);
const MD_PER_HOUR = 12; // 5-minute matchdays
const CHECK = [1, 5, 10, 25, 50, 100, 250, 500, 1000].filter(h => h <= HOURS);
const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };
const time = (f: () => void, n: number) => { const xs: number[] = []; for (let i = 0; i < n; i++) { const t = performance.now(); f(); xs.push(performance.now() - t); } return med(xs); };
const bytes = (x: unknown) => JSON.stringify(x)?.length ?? 0;
const kb = (n: number) => (n / 1024).toFixed(1);

// Baseline: current save sizes from fixtures
const fx = [...historic, ...baselines].map(x => x.save.length).sort((a, b) => a - b);
console.log(`Nuværende saves i fixtures (${fx.length}): min ${kb(fx[0])} KB, median ${kb(fx[fx.length >> 1])} KB, max ${kb(fx.at(-1)!)} KB`);

function parseAndMigrate(raw: string) {
  const g = migrateLeague(parseSave(raw));
  const e = validateLeague(g);
  if (e.length) throw new Error(e.join(','));
  return g;
}

let g: G = migrateLeague(createGame(1_700_000_000_000));
const t0 = performance.now();
let engineMs = 0, syncMs = 0, youthMs: number[] = [];
console.log('\n| timer | sæson | hold (C/Y/T/A/S) | spillere | save KB | heraf ls KB | g.league KB | teams | careers | alumni | HoF | book | recent | parse+migrate+validate ms | stringify ms | tick ms (med ls) | tick ms (uden ls) | tick ms (ls delt, foreslået) | ungdomskampdag ms |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (let md = 1; md <= HOURS * MD_PER_HOUR; md++) {
  let t = performance.now();
  g = autopilot(g) as G;
  g = advance(g, matchSeconds(g)) as G;
  engineMs += performance.now() - t;
  t = performance.now();
  g = migrateLeague(g);
  syncMs += performance.now() - t;
  t = performance.now();
  playYouthMatchday(g);
  youthMs.push(performance.now() - t);
  const h = md / MD_PER_HOUR;
  if (Number.isInteger(h) && CHECK.includes(h)) {
    const raw = JSON.stringify(g);
    const ls = g.ls!;
    const parseMs = time(() => parseAndMigrate(raw), 15);
    const strMs = time(() => JSON.stringify(g), 15);
    const tickWith = time(() => advance(g, 1), 30);
    const { ls: _x, ...plain } = g; const tickWithout = time(() => advance(plain as Game, 1), 30);
    // Proposed: advance() clones everything except ls and re-attaches the same ls object (ls is only changed on matchdays).
    const tickShared = time(() => { const { ls: keep, ...rest } = g; const n = advance(rest as Game, 1) as G; n.ls = keep; }, 30);
    const per = g.teams.join('/');
    console.log(`| ${h} | ${g.league.season} | ${per} | ${g.players.length} | ${kb(raw.length)} | ${kb(bytes(ls))} | ${kb(bytes(g.league))} | ${kb(bytes(ls.teams))} | ${kb(bytes(ls.car))} | ${kb(bytes(ls.alu))} | ${kb(bytes(ls.hof))} | ${kb(bytes(ls.book))} | ${kb(bytes(ls.recent))} | ${parseMs.toFixed(2)} | ${strMs.toFixed(2)} | ${tickWith.toFixed(2)} | ${tickWithout.toFixed(2)} | ${tickShared.toFixed(2)} | ${med(youthMs).toFixed(3)} |`);
    youthMs = [];
  }
}
const total = (performance.now() - t0) / 1000;
console.log(`\nKørsel: ${total.toFixed(0)} s. Motor (autopilot+advance) ${(engineMs / 1000).toFixed(0)} s, sync (migrateLeague inkl. structuredClone) ${(syncMs / 1000).toFixed(1)} s = ${(syncMs / (HOURS * MD_PER_HOUR)).toFixed(2)} ms/kampdag.`);
const ls = g.ls!;
console.log(`Slut: ${ls.teams.length} hold-id'er (${ls.teams.filter(t => t.x !== undefined).length} opløst), nextTeamId ${ls.nextTeamId}, ${ls.car.length} aktive karrierer, ${ls.alu.length} alumner (+${ls.aluAgg[0]} aggregeret), HoF ${ls.hof.length}, trofælinjer ${ls.cab.length}, nextId ${g.nextId}, youth season ${ls.cal.season}`);
console.log(`Rekorder: ${JSON.stringify(ls.rec)}`);

// ---------------------------------------------------------------------------
// Stress: 10 hold i hver ungdomsafdeling (40 ungdomshold) og fuld historik i alle ringbuffere.
// ---------------------------------------------------------------------------
{
  const s = structuredClone(g);
  s.teams = [...s.teams.slice(0, 4).map(n => Math.max(n, 10)), s.teams[4]];
  let x = migrateLeague(s);
  // force everyone into leagues now (pending teams would otherwise wait a season)
  for (let i = 0; i < 12_000; i++) playYouthMatchday(x);
  x = migrateLeague(x);
  const raw = JSON.stringify(x);
  const copies = Array.from({ length: 31 }, () => structuredClone(x)); let ci = 0;
  const yms = time(() => playYouthMatchday(copies[ci++]), 31);
  console.log(`\nSTRESS ≥40 ungdomshold (${s.teams.join("/")}) + senior efter 12.000 ekstra kampdage: save ${kb(raw.length)} KB, ls ${kb(bytes(x.ls))} KB (teams ${kb(bytes(x.ls!.teams))} KB), divisioner ${x.ls!.divs.length}, parse+migrate+validate ${time(() => parseAndMigrate(raw), 15).toFixed(2)} ms, tick ${time(() => advance(x, 1), 30).toFixed(2)} ms, ungdomskampdag ≈ ${yms.toFixed(3)} ms, valid=${validateLeague(x).length === 0}`);
  console.log('  ls-sektioner KB: ' + Object.entries(x.ls!).map(([k, v]) => `${k}=${kb(bytes(v))}`).join(' '));
}

// Klon-/stringify-omkostning som funktion af save-størrelse (advance() kloner via JSON hvert sekund).
{
  console.log('\n| save KB | JSON.parse(JSON.stringify) ms | JSON.stringify ms |');
  console.log('|---|---|---|');
  const base = JSON.stringify(g);
  for (const extraKb of [0, 50, 150, 450]) {
    const fat = { ...g, pad: Array.from({ length: Math.round(extraKb * 1024 / 40) }, (_, i) => [i, i * 3, i % 7, 1, 0, 2]) };
    const raw = JSON.stringify(fat);
    console.log(`| ${kb(raw.length)} | ${time(() => JSON.parse(JSON.stringify(fat)), 30).toFixed(2)} | ${time(() => JSON.stringify(fat), 30).toFixed(2)} |`);
  }
  void base;
}
