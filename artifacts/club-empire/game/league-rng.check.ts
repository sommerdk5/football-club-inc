import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import historic from './fixtures/historic-saves.json';
import baselines from './office-baseline.json';
import { createGame, parseSave } from './engine';
import { playMatchdays } from './league';
import { simulateSeasonsCarry } from './sim';
import { allFixtures, clubWith, json, stripLeague, withoutLeague } from './league/testSupport';

// RNG isolation and golden safety (06 §2.3): the league never reads or writes g.rng and
// never changes anything outside g.ls, so the existing engine (and its golden numbers in
// engine.check.ts, office-balance, ...) is byte-identical with and without the league.

// A. Matchdays change nothing outside ls, for every fixture.
for (const { label, raw } of allFixtures(historic, baselines)) {
  const g = parseSave(raw);
  const outside = json(withoutLeague(g));
  const ls = playMatchdays(g, 30);
  assert.equal(json(withoutLeague(g)), outside, `${label}: 30 matchdays leave everything outside ls untouched`);
  assert.notEqual(json(ls), json(g.ls), `${label}: matchdays were played`);
  assert.equal(g.rng, JSON.parse(outside).rng, `${label}: g.rng untouched`);
}

// B. The existing engine plays byte-identically with and without the league over 3 Senior
//    seasons of the manager autopilot (economy, matches, events, rng).
for (const seed of [0, 1_700_000_000_000]) {
  const withLeague = simulateSeasonsCarry(createGame(seed), 3).game;
  const without = simulateSeasonsCarry(stripLeague(createGame(seed)), 3).game;
  assert.ok(withLeague.ls && withLeague.ls.cal.md > 30, 'youth matchdays were played alongside');
  assert.equal(without.ls, undefined);
  assert.equal(json(withoutLeague(withLeague)), json(without), `seed ${seed}: engine byte-identical with and without the league`);
}
{
  // A club where youth leagues are busy (12 league teams) and Senior plays too.
  const g = clubWith(5, [30, 45, 45, 60, 20], { senior: true });
  const a = simulateSeasonsCarry(g, 2).game, b = simulateSeasonsCarry(stripLeague(g), 2).game;
  assert.ok(a.ls!.cal.md >= 20);
  assert.equal(json(withoutLeague(a)), json(b), 'busy youth leagues: engine byte-identical');
}

// C. Static guard: league code uses only its own stateless hash.
const dir = join('game', 'league');
for (const f of readdirSync(dir).filter(f => f.endsWith('.ts') && f !== 'testSupport.ts')) {
  const src = readFileSync(join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const banned of [/\brand\(/, /\.rng\b/, /Math\.random/, /Date\.now/, /localeCompare/, /new Date/]) {
    assert.ok(!banned.test(src), `${f}: must not use ${banned}`);
  }
}

console.log('league-rng checks passed');
