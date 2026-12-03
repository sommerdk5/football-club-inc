/**
 * PROTOTYPE check – league-system migration against ALL historic fixtures.
 *
 * Run from the repository root (bundle goes to /var/tmp, nothing is written in the repo):
 *   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/prototype-migration/league-migrate.check.ts \
 *     --bundle --platform=node --format=esm --outfile=/var/tmp/league-migrate.check.mjs \
 *     --banner:js="import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" \
 *   && node /var/tmp/league-migrate.check.mjs [fuzzIterations]
 */
import assert from 'node:assert/strict';
import historic from '../../../artifacts/club-empire/game/fixtures/historic-saves.json';
import baselines from '../../../artifacts/club-empire/game/office-baseline.json';
import { act, advance, createGame, matchSeconds, parseSave, type Game } from '../../../artifacts/club-empire/game/engine';
import { autopilot, simulateSeasonsCarry } from '../../../artifacts/club-empire/game/sim';
import { hashInts, migrateLeague, playYouthMatchday, stream, validateLeague, type G } from './league-core';
import { LEAGUE_DIVISIONS, MIN_PLAYERS } from './league-schema';

const FUZZ = Number(process.argv[2] ?? 300);
const t0 = performance.now();
const stable = (x: unknown) => JSON.stringify(x);
const withoutLs = (g: G) => { const { ls: _ls, ...rest } = g; return rest; };

type Fx = { label: string; raw: string };
const fixtures: Fx[] = [
  ...historic.map(h => ({ label: `${h.commit} ${h.label}`, raw: h.save })),
  ...baselines.map(b => ({ label: `office-baseline ${b.label}`, raw: b.save })),
];
// v1 shape (rebuilt by engine.migrate) – the same 4 cases save-compat.check.ts uses, 2 representative here.
{
  const first = (label: string) => JSON.parse(historic.find(h => h.commit === '292a67e' && h.label === label)!.save);
  fixtures.push({ label: 'v1 20 seasons', raw: JSON.stringify({ ...first('20 seasons'), version: 1 }) });
  fixtures.push({ label: 'v1 fresh', raw: JSON.stringify({ ...first('fresh'), version: 1 }) });
}
// Current-engine saves (with nationality/identitySeed, offices, many teams).
fixtures.push({ label: 'current fresh', raw: JSON.stringify(createGame(1_700_000_000_000)) });
fixtures.push({ label: 'current 30 seasons', raw: JSON.stringify(simulateSeasonsCarry(createGame(1_700_000_000_000), 30).game) });

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks++; };

// ---------------------------------------------------------------------------
// A. Every fixture: additive, valid, idempotent, JSON-stable, downgrade-safe.
// ---------------------------------------------------------------------------
const summary: string[] = [];
for (const fx of fixtures) {
  const g = parseSave(fx.raw);
  const before = stable(g);
  const m1 = migrateLeague(g);
  ok(stable(g) === before, `${fx.label}: input not mutated`);
  const m2 = migrateLeague(m1);
  assert.deepEqual(m2, m1, `${fx.label}: idempotent (object)`); checks++;
  ok(stable(m2) === stable(m1), `${fx.label}: idempotent (bytes)`);
  ok(stable(withoutLs(m1)) === before, `${fx.label}: additive – no existing field changed`);
  assert.deepEqual(validateLeague(m1), [], `${fx.label}: valid`); checks++;
  const ls = m1.ls!;
  // stable team ids: one per team slot, unique, departments in order
  const slots = g.teams.reduce((n, t) => n + t, 0);
  ok(ls.teams.length === slots, `${fx.label}: one team id per slot (${ls.teams.length} vs ${slots})`);
  ok(new Set(ls.teams.map(t => t.id)).size === ls.teams.length, `${fx.label}: unique team ids`);
  for (const t of ls.teams) {
    if (t.d === 4) ok(t.div === g.league.division, `${fx.label}: senior keeps division`);
    else ok(t.div === LEAGUE_DIVISIONS[t.d], `${fx.label}: youth team starts in bottom division`);
  }
  // players / careers preserved 1:1
  ok(ls.car.length === g.players.length && ls.car.every((c, i) => c.id === [...g.players].sort((a, b) => a.id - b.id)[i].id), `${fx.label}: one career per player`);
  // senior history mirrored once (trophies == promotions + titles in g.league.history)
  const senior = ls.teams.find(t => t.d === 4);
  if (senior) {
    ok(senior.ttl[1] === g.league.history.filter(h => h.promoted).length, `${fx.label}: promotions mirrored`);
    ok(senior.tot.slice(0, 3).reduce((a, b) => a + b, 0) === g.league.reports.length, `${fx.label}: senior reports mirrored once`);
  }
  // older build (= current engine) opens the migrated save: accepted, ls kept byte-identical, gameplay unchanged
  const old = parseSave(stable(m1)) as G;
  ok(stable(old.ls) === stable(ls), `${fx.label}: older build keeps ls untouched`);
  ok(stable(withoutLs(old)) === stable(parseSave(before)), `${fx.label}: older build plays exactly as before`);
  // re-migration after a reload is a no-op
  ok(stable(migrateLeague(old)) === stable(m1), `${fx.label}: reload + migrate is a no-op`);
  // RNG isolation: migration and youth matchdays never touch g.rng or any non-ls field
  let y = structuredClone(m1);
  for (let i = 0; i < 30; i++) playYouthMatchday(y);
  ok(y.rng === g.rng, `${fx.label}: g.rng untouched by league`);
  ok(stable(withoutLs(y)) === before, `${fx.label}: youth matchdays change nothing outside ls`);
  assert.deepEqual(validateLeague(y), [], `${fx.label}: valid after 30 matchdays`); checks++;
  ok(stable(migrateLeague(y)) === stable(y), `${fx.label}: migrate after play is a no-op`);
  summary.push(`${fx.label}: teams=${ls.teams.length} careers=${ls.car.length} seniorDiv=${senior?.div ?? '-'} trophies=${ls.cab.length} bytes(save)=${before.length} bytes(ls)=${stable(ls).length}`);
}

// ---------------------------------------------------------------------------
// B. Golden-test safety: the existing engine produces identical results with ls present.
// ---------------------------------------------------------------------------
{
  const base = simulateSeasonsCarry(createGame(1_700_000_000_000), 5).game;
  const m = migrateLeague(base);
  const a = simulateSeasonsCarry(base, 3).game, b = simulateSeasonsCarry(m, 3).game as G;
  ok(stable(withoutLs(b)) === stable(a), 'existing engine: identical 3-season run with ls present');
  ok(stable(b.ls) === stable(m.ls), 'existing engine never writes ls');
}

// ---------------------------------------------------------------------------
// C. Older build played on (downgrade, then upgrade again): sync catches up once.
// ---------------------------------------------------------------------------
{
  const m = migrateLeague(simulateSeasonsCarry(createGame(1_700_000_000_000), 8).game);
  const s0 = m.ls!.teams.find(t => t.d === 4)!;
  const played0 = s0.tot[0] + s0.tot[1] + s0.tot[2];
  const old = simulateSeasonsCarry(parseSave(stable(m)), 1).game; // exactly 12 matches by "old build"
  const back = migrateLeague(parseSave(stable(old)));
  const s1 = back.ls!.teams.find(t => t.d === 4)!;
  ok(s1.tot[0] + s1.tot[1] + s1.tot[2] === played0 + 12, 'old-build season mirrored exactly once (12 matches)');
  ok(s1.hist.length === s0.hist.length + 1, 'old-build season added to senior history once');
  ok(stable(migrateLeague(back)) === stable(back), 'catch-up is idempotent');
  assert.deepEqual(validateLeague(back), []); checks++;
  ok(back.ls!.car.length === back.players.length, 'players recruited by old build got careers');
  ok(back.ls!.nextTeamId >= m.ls!.nextTeamId, 'team ids never reused');
}

// ---------------------------------------------------------------------------
// D. Determinism of the youth league.
// ---------------------------------------------------------------------------
{
  const base = migrateLeague(simulateSeasonsCarry(createGame(1_700_000_000_000), 10).game);
  const run = (g: G) => { const x = structuredClone(g); for (let i = 0; i < 200; i++) playYouthMatchday(x); return stable(x.ls); };
  ok(run(base) === run(base), 'same save -> same 200 matchdays');
  const other = structuredClone(base); other.ls!.seed ^= 1;
  ok(run(other) !== run(base), 'different seed -> different results');
  ok(run(parseSave(stable(base)) as G) === run(base), 'reload does not change future results');
}

// ---------------------------------------------------------------------------
// E. Forfeits: recorded distinctly, never in records or streaks.
// ---------------------------------------------------------------------------
{
  let g = simulateSeasonsCarry(createGame(1_700_000_000_000), 6).game;
  const m = migrateLeague(g);
  const youth = m.ls!.teams.find(t => t.d === 1 && t.x === undefined)!;
  ok(!!youth, 'fixture has a youth team');
  // drop youth players below the 8v8 minimum (as if promoted/sold), keep everything else
  const keep = m.players.filter(p => p.department === 1).slice(0, MIN_PLAYERS[1] - 1).map(p => p.id);
  m.players = m.players.filter(p => p.department !== 1 || keep.includes(p.id));
  for (let i = 0; i < 5; i++) playYouthMatchday(m);
  ok(youth && m.ls!.teams.find(t => t.id === youth.id)!.form === 'FFFFF', 'short-handed team forfeits (F)');
  ok(m.ls!.teams.find(t => t.id === youth.id)!.fo[0] === 5, 'forfeit counter');
  const R = m.ls!.rec[1];
  for (const r of [R.bigLoss, R.winStreak, R.unbeaten, R.bigWin]) ok(!r || r[1] !== youth.id || r === R.bigWin, 'forfeits never set records');
  ok(m.ls!.recent.filter(r => r[1] === youth.id).every(r => (r[5] & 1) === 1 && r[2] === 0 && r[3] === 3), 'forfeit stored as 0-3 with flag');
  void g; g = m;
}

// ---------------------------------------------------------------------------
// F. Corrupt league data is rejected (parseSave would throw "not overwritten").
// ---------------------------------------------------------------------------
{
  const m = migrateLeague(simulateSeasonsCarry(createGame(1_700_000_000_000), 6).game);
  const bad: [string, (g: any) => void][] = [
    ['ls null', g => { g.ls = null; }],
    ['duplicate team id', g => { g.ls.teams.push({ ...g.ls.teams[0] }); }],
    ['team id >= nextTeamId', g => { g.ls.teams[0].id = g.ls.nextTeamId; }],
    ['row NaN->null', g => { g.ls.teams[0].tot[0] = null; }],
    ['form garbage', g => { g.ls.teams[0].form = 'WWZ'; }],
    ['div out of range', g => { const t = g.ls.teams.find((t: any) => t.d === 0); t.div = 99; }],
    ['div member unknown', g => { g.ls.divs[0].m[0] = 9999; }],
    ['div rows wrong length', g => { g.ls.divs[0].r.pop(); }],
    ['history over cap', g => { g.ls.teams[0].hist = new Array(999).fill([1, 1, 1, 0, 0, 0, 0, 0, 0]); }],
    ['career id >= nextId', g => { g.ls.car[0].id = g.nextId + 5; }],
    ['round out of range', g => { g.ls.cal.round = 99; }],
    ['sen wrong', g => { g.ls.sen = [1]; }],
    ['records not per department', g => { g.ls.rec = g.ls.rec[0]; }],
  ];
  for (const [label, f] of bad) {
    const x = JSON.parse(stable(m)); f(x);
    ok(validateLeague(x).length > 0, `corrupt rejected: ${label}`);
  }
  // newer revision is tolerated (kept, not validated) -> older build can open a newer-rev save
  const fut = JSON.parse(stable(m)); fut.ls.rev = 99; fut.ls.newThing = { a: 1 };
  assert.deepEqual(validateLeague(fut), []); checks++;
}

// ---------------------------------------------------------------------------
// G. Property/fuzz: random interleavings of old-engine play, actions, youth matchdays,
//    reloads and migrations. Invariants after every migrate.
// ---------------------------------------------------------------------------
{
  let migrations = 0;
  for (let it = 0; it < FUZZ; it++) {
    const r = stream(hashInts(0xf00d, it));
    const fx = fixtures[Math.floor(r() * fixtures.length)];
    let g: G = migrateLeague(parseSave(fx.raw));
    let lastNext = g.ls!.nextTeamId;
    for (let step = 0; step < 12; step++) {
      const op = Math.floor(r() * 6);
      if (op === 0) g = advance(g, matchSeconds(g) * (1 + Math.floor(r() * 3))) as G;
      else if (op === 1) g = autopilot({ ...g, cash: g.cash + 1e6 } as Game) as G;
      else if (op === 2) for (let k = 0, n = 1 + Math.floor(r() * 20); k < n; k++) playYouthMatchday(g);
      else if (op === 3) g = parseSave(stable(g)) as G;
      else if (op === 4) { const ids = g.players.map(p => p.id); g = act(g, { type: 'promote', ids }).game as G; }
      else { const p = g.players[Math.floor(r() * g.players.length)]; if (p && p.department === 4) g = act(g, { type: 'sell', id: p.id }).game as G; }
      g = migrateLeague(g); migrations++;
      const again = migrateLeague(g);
      if (stable(again) !== stable(g)) throw new Error(`fuzz ${it}/${step} (${fx.label}): not idempotent`);
      const errs = validateLeague(g);
      if (errs.length) throw new Error(`fuzz ${it}/${step} (${fx.label}): ${errs.join(', ')}`);
      if (g.ls!.nextTeamId < lastNext) throw new Error('team id counter went backwards');
      lastNext = g.ls!.nextTeamId;
      const active = g.ls!.teams.filter(t => t.x === undefined);
      if (active.length !== g.teams.reduce((n, t) => n + t, 0)) throw new Error(`fuzz ${it}/${step}: active teams != slots`);
      if (g.ls!.car.length !== g.players.length) throw new Error(`fuzz ${it}/${step}: careers != players`);
    }
  }
  checks += migrations;
  console.log(`fuzz: ${FUZZ} sequences, ${migrations} migrations, all idempotent + valid`);
}

console.log(summary.join('\n'));
console.log(`\nLEAGUE MIGRATION PROTOTYPE: ${fixtures.length} fixtures (${historic.length} historic + ${baselines.length} office-baseline + 2 v1 + 2 current), ${checks} assertions passed in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
