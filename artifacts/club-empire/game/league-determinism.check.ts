import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { advance, createGame, parseSave } from './engine';
import { playMatchdays, poolClubLabel, poolClubName, poolSize } from './league';
import { clubWith, fnv, json, PERIOD, playActive } from './league/testSupport';

// Determinism (06 §2.4): same save -> same matchdays, tables and history on every device,
// also across reloads; a different seed gives a different league; golden hashes pin the
// result model so any change to it is deliberate.

// A. Same input, same league (200 matchdays through the real advance()).
const base = clubWith(11, [30, 30, 30, 30, 0]);
const a = playActive(base, 200), b = playActive(base, 200);
assert.equal(json(a.ls), json(b.ls), 'same save + 200 matchdays -> identical ls');
assert.equal(a.ls!.cal.md, 200);

// B. Reload between every matchday changes nothing.
let r = base;
for (let i = 0; i < 200; i++) r = parseSave(json(advance(r, PERIOD)));
assert.equal(json(r.ls), json(a.ls), 'reload between matchdays -> identical ls');
// ...and neither does splitting the active time into 1 s ticks (first 3 matchdays).
let ticks = base;
for (let s = 0; s < 3 * PERIOD; s++) ticks = advance(ticks, 1);
assert.equal(json(ticks.ls), json(playActive(base, 3).ls), '1 s ticks -> identical ls');

// C. The seed is really used.
const other = clubWith(12, [30, 30, 30, 30, 0]);
const o = playActive({ ...base, identitySeed: other.identitySeed, ls: { ...base.ls!, seed: other.ls!.seed } }, 50);
assert.notEqual(json(o.ls!.divs), json(playActive(base, 50).ls!.divs), 'different seed -> different league');

// D. Fictitious opponents are regenerated identically.
for (let i = 0; i < poolSize(1); i++) {
  assert.equal(poolClubName(base.ls!.seed, i), poolClubName(base.ls!.seed, i));
  assert.equal(poolClubLabel(base.ls!.seed, i, 1), `${poolClubName(base.ls!.seed, i)} U13`);
}

// E. Clock: first matchday after exactly 5 ACTIVE minutes; never offline.
{
  const g = createGame(42);
  assert.equal(g.ls!.cal.md, 0);
  assert.equal(advance(g, 299).ls!.cal.md, 0, 'no matchday before 5 active minutes');
  assert.equal(advance(g, 300).ls!.cal.md, 1, 'first matchday at 5 active minutes');
  assert.equal(advance(g, 3 * 3600, true).ls, g.ls, 'offline time plays no matches and leaves ls untouched');
  assert.equal(advance(g, 10).ls, g.ls, 'ls is shared by reference between matchdays');
  const after = advance(advance(g, 3 * 3600, true), 300);
  assert.equal(after.ls!.cal.md, 1, 'offline time does not bring the next matchday forward');
}

// F. Golden hashes (game/fixtures/league-golden.json). Regenerate deliberately with
//    UPDATE_LEAGUE_GOLDEN=1 and explain the change in the PR.
const goldenFile = 'game/fixtures/league-golden.json';
const golden: Record<string, string> = {};
for (const seed of [1, 2, 3]) {
  const g = clubWith(seed, [25, 40, 40, 40, 0]);
  for (const n of [1, 10, 140]) golden[`seed ${seed} after ${n} matchdays`] = fnv(json(playMatchdays(g, n)));
}
if (process.env.UPDATE_LEAGUE_GOLDEN === '1' || !existsSync(goldenFile)) {
  writeFileSync(goldenFile, `${JSON.stringify(golden, null, 2)}\n`);
  console.log(`wrote ${goldenFile}`);
}
assert.deepEqual(golden, JSON.parse(readFileSync(goldenFile, 'utf8')), 'league golden hashes changed: regenerate deliberately (UPDATE_LEAGUE_GOLDEN=1) and explain why');

console.log('league-determinism checks passed');
