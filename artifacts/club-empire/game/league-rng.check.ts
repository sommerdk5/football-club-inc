import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import historic from './fixtures/historic-saves.json';
import baselines from './office-baseline.json';
import { advance, createGame, parseSave } from './engine';
import { createLeague, LEAGUE_CONFIG, playMatchdays } from './league';
import { simulateSeasonsCarry } from './sim';
import { allFixtures, clubWith, json, stripLeague, withoutLeague } from './league/testSupport';

// RNG isolation and golden safety (06 §2.3): the league never reads or writes g.rng and
// never changes anything outside g.ls. The ONE deliberate coupling is the one-time milestone
// payout (Ø1, $60 once per club, flags in g.claimed; ON since the L1 finish): B runs with
// payouts off and proves the engine is byte-identical; B2 proves that with payouts on the
// only differences are g.cash (+ exactly the paid rewards) and the 'ls.*' keys in g.claimed.
// (With the manager autopilot the extra cash changes later purchases: 14-milepaele-oekonomi.md.)
const cfgM = LEAGUE_CONFIG as { milestonePayouts: boolean };
const PAYOUTS = cfgM.milestonePayouts;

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
cfgM.milestonePayouts = false;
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

cfgM.milestonePayouts = PAYOUTS;

// B2. Payouts on vs off without a reacting policy (plain advance, as an idle player): the
//     games differ only in cash (+ the rewards) and the 'ls.*' claimed keys.
{
  const start = clubWith(9, [30, 45, 45, 60, 20], { senior: true });
  start.ls = createLeague(start, 300, LEAGUE_CONFIG, false); // a new club (not a pre-league save: those get badges, $0)
  const runIt = (on: boolean) => {
    cfgM.milestonePayouts = on;
    let g = start;
    for (let i = 0; i < 400; i++) g = advance(g, 300);
    cfgM.milestonePayouts = PAYOUTS;
    return g;
  };
  const on = runIt(true), off = runIt(false);
  const paid = LEAGUE_CONFIG.milestones.filter(m => on.claimed.includes(m.key)).reduce((n, m) => n + m.reward, 0);
  assert.ok(on.claimed.filter(k => k.startsWith('ls.')).length === 5 && paid === 60, `B2: all five milestones paid ($${paid})`);
  assert.ok(Math.abs(on.cash - off.cash - paid) < 1e-6, `B2: cash differs by exactly the rewards (${on.cash - off.cash})`);
  const norm = (g: typeof on) => json({ ...withoutLeague(g), cash: 0, claimed: g.claimed.filter(k => !k.startsWith('ls.')) });
  assert.equal(norm(on), norm(off), 'B2: nothing else differs');
  assert.equal(json(on.ls), json(off.ls), 'B2: the league itself is identical');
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
