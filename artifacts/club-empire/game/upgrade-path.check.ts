// Round 3 QA (track F): upgrade path RC 1.2.0 -> current and TF-A -> current.
//
// Every fixture is loaded the way the app loads it (savePersistence.loadSave with
// { framework: save.partASections }, context/clubLoad.ts) in three flag environments, each in its
// own child process because flags are compiled at module load (contracts/featureFlags.ts):
//   off  no flags (as RC 1.2.0, and as any flag after a kill-switch)
//   tfb  the `tf-a` profile list in eas.json (the TF-B build)
//   on   every flag in the registry (internal guard passed), so new round 3 flags are included
// and must keep, exactly: club, cash, players, facilities/stadium, division/season/round/table,
// history, trophies (ls archive, club firsts, the whole youth league), claimed milestones and
// purchases. Shown values: trophy-cabinet titles/promotions exactly; badge tiers never lower than
// what the WRITING build showed (exact when the counters work the same way); season display.
// New data fields: framework on migrates to CURRENT_SCHEMA with a byte-identical pre-schema copy;
// off leaves the stored save untouched and loads it as RC 1.2.0 does (unknown keys kept).
// Then plays on, round-trips and reloads.
//
// Fixtures: game/fixtures/upgrade-saves.json (fixtures/generate-upgrade-saves.mjs: RC 1.2.0 at
// 390eac2 and TF-A at 77794eb with its flags, run in temporary worktrees) and the five Build A
// test saves (testtools/fixtures, RC 1.2.0, pinned by tests/save/corpus.ts).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import upgradeSaves from './fixtures/upgrade-saves.json';
import { BUILD_A_FIXTURES } from '../../../tests/save/corpus';
import { sha256, FakeStorage } from '../../../tests/save/harness';
import { advance, matchSeconds, parseSave, type Game } from './engine';
import { BACKUP_KEY, loadSave, SAVE_KEY } from './savePersistence';
import { PRE_SCHEMA_PREFIX } from './save/copies';
import { CURRENT_SCHEMA, readSchema } from './save/schema';
import { FLAG_REGISTRY } from './contracts/flagRegistry';
import { isFeatureEnabled } from './contracts/featureFlags';
import { clubCalendarOn, matchCountersOn } from './calendarFlags';
import { seasonDisplay, trophyCabinet } from './league/views';

type Raw = Record<string, any>;
type Expect = { cabinet: { titles: number; promotions: number; matches: number; seasons: number; badges: { key: string; tier: number; value: number }[] } | null; seasonCurrent: number | null };
type Fixture = { id: string; writer: 'rc120' | 'tfa' | 'buildA'; raw: string; expect: Expect | null };
const START = 1_700_000_000_000;
const MODES = ['off', 'tfb', 'on'] as const;

const mode = process.env.UPGRADE_PATH_MODE;
if (!mode) {
  // Parent: one child per flag environment.
  const eas = JSON.parse(readFileSync(join(process.cwd(), 'eas.json'), 'utf8'));
  const lists: Record<string, string> = { off: '', tfb: eas.build['tf-a'].env.EXPO_PUBLIC_FCI_FLAGS, on: Object.keys(FLAG_REGISTRY).join(',') };
  let failed = 0;
  for (const m of MODES) {
    const r = spawnSync(process.execPath, [process.argv[1]], {
      stdio: 'inherit',
      env: { ...process.env, UPGRADE_PATH_MODE: m, EXPO_PUBLIC_FCI_FLAGS: lists[m], EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD: m === 'off' ? '' : 'passed', CHECK_REPORT_FILE: '' },
    });
    if (r.status !== 0) failed++;
  }
  if (failed) { console.error(`upgrade-path: ${failed} of ${MODES.length} flag environment(s) failed`); process.exit(1); }
  console.log(`upgrade-path: all ${MODES.length} flag environments passed`);
  process.exit(0);
}

// ---- child -------------------------------------------------------------------------------------
const fixtures: Fixture[] = [
  ...(upgradeSaves as unknown as Fixture[]),
  ...Object.entries(BUILD_A_FIXTURES).map(([id, pinned]) => {
    const text = readFileSync(join(process.cwd(), 'testtools/fixtures', `${id}.json`), 'utf8');
    assert.equal(sha256(text), pinned, `Build A fixture ${id} changed`);
    return { id: `buildA-${id}`, writer: 'buildA' as const, raw: JSON.stringify(JSON.parse(text)), expect: null };
  }),
];
assert.ok(fixtures.filter(f => f.writer === 'rc120').length >= 2 && fixtures.filter(f => f.writer === 'tfa').length >= 3, 'fixture set incomplete');

const framework = isFeatureEnabled('save.partASections');
const failures: string[] = [];
let passed = 0;
const step = (label: string, fn: () => void) => {
  try { fn(); passed++; } catch (error) { failures.push(`${label}: ${(error as Error).message.split('\n')[0]}`); }
};
const nonFinite = (v: unknown, path = 'g', out: string[] = []): string[] => {
  if (typeof v === 'number' && !Number.isFinite(v)) out.push(path);
  else if (Array.isArray(v)) v.forEach((x, i) => nonFinite(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) nonFinite(x, `${path}.${k}`, out);
  return out;
};
/** The league state without its calendar deadline (a load may restart a stale deadline). */
const lsCore = (ls: Raw | undefined) => (ls ? { ...ls, cal: { ...ls.cal, next: undefined } } : ls);

async function one(f: Fixture) {
  const L = `[${mode}] ${f.id}`;
  const old: Raw = JSON.parse(f.raw);
  const storage = new FakeStorage([[SAVE_KEY, f.raw]]);
  const r = await loadSave(storage, START + 5e9, () => {}, { framework });
  if (r.kind !== 'loaded') { failures.push(`${L}: not loaded (${r.kind})`); return; }
  const g: Game = r.game;
  const G = g as unknown as Raw;
  step(`${L} source`, () => assert.equal(r.source, 'primary'));
  // Progress the player owns.
  step(`${L} club`, () => assert.deepEqual(g.club, old.club));
  step(`${L} cash`, () => assert.equal(g.cash, old.cash));
  step(`${L} players`, () => assert.deepEqual(g.players, old.players));
  step(`${L} teams`, () => assert.deepEqual([g.teams, g.unlocked], [old.teams, old.unlocked]));
  step(`${L} facilities/stadium`, () => assert.deepEqual([g.facilities, g.stadium, g.stadiumOwned, g.offices, g.stock], [old.facilities, old.stadium, old.stadiumOwned, old.offices, old.stock]));
  step(`${L} fans/clock`, () => assert.deepEqual([g.fans, g.activeSeconds, g.lastSeen, g.identitySeed], [old.fans, old.activeSeconds, old.lastSeen, old.identitySeed]));
  step(`${L} division/season`, () => assert.deepEqual(
    [g.league.division, g.league.season, g.league.round, g.league.best, g.league.table, g.league.opponents],
    [old.league.division, old.league.season, old.league.round, old.league.best, old.league.table, old.league.opponents]));
  step(`${L} history`, () => assert.deepEqual(g.league.history, old.league.history));
  step(`${L} reports`, () => assert.deepEqual(g.league.reports, old.league.reports));
  step(`${L} claimed milestones`, () => assert.deepEqual(g.claimed, old.claimed));
  step(`${L} purchases`, () => assert.deepEqual([g.shopReceiptIds, g.testAdClaimedAt], [old.shopReceiptIds, old.testAdClaimedAt]));
  step(`${L} trophies (ls archive)`, () => assert.deepEqual(G.ls?.arc, old.ls?.arc));
  step(`${L} club firsts (ls.ms)`, () => assert.deepEqual(G.ls?.ms, old.ls?.ms));
  step(`${L} youth league`, () => assert.deepEqual(lsCore(G.ls), lsCore(old.ls)));
  // What the player sees.
  const cab = trophyCabinet(g);
  if (f.expect?.cabinet) {
    const e = f.expect.cabinet;
    step(`${L} cabinet titles/promotions`, () => assert.deepEqual([cab?.titles, cab?.promotions], [e.titles, e.promotions]));
    // Counters work as in the writer: RC 1.2.0 never had fix.matchCounters, TF-A had it on.
    const sameCounters = matchCountersOn() === (f.writer === 'tfa');
    for (const b of e.badges) step(`${L} badge ${b.key}`, () => {
      const now = cab?.badges.find(x => x.key === b.key);
      assert.ok(now, `badge ${b.key} missing`);
      assert.ok(now.tier >= b.tier, `tier ${now.tier} < ${b.tier} shown by the writing build`);
      if (sameCounters) assert.deepEqual([now.tier, now.value], [b.tier, b.value]);
    });
  }
  step(`${L} season display`, () => {
    const sd = seasonDisplay(g);
    assert.ok(Number.isInteger(sd.current) && sd.current >= 0, `current ${sd.current}`);
    if (!clubCalendarOn()) return;
    if (f.expect?.seasonCurrent != null) assert.equal(sd.current, f.expect.seasonCurrent, 'differs from the writing build');
    else if (g.league.history.length > 0 || g.league.round > 0) assert.equal(sd.current, g.league.season, 'Season N must be the senior season');
  });
  // New data fields.
  const stored = await storage.getItem(SAVE_KEY);
  if (framework) {
    step(`${L} schema`, () => assert.equal(readSchema(g).n, CURRENT_SCHEMA.n));
    step(`${L} stored migrated save`, () => assert.equal(stored, JSON.stringify(g)));
    if (readSchema(old).n < CURRENT_SCHEMA.n) step(`${L} pre-schema copy`, () => {
      assert.ok(r.migration, 'no migration reported');
      const copies = [...storage.data].filter(([k]) => k.startsWith(PRE_SCHEMA_PREFIX));
      assert.ok(copies.some(([, v]) => v === f.raw), 'no byte-identical pre-schema copy of the old save');
    });
    else step(`${L} no migration needed`, () => assert.equal(r.migration, undefined));
  } else {
    step(`${L} stored save untouched`, () => assert.equal(stored, f.raw));
    step(`${L} RC load`, () => assert.equal(JSON.stringify(g), JSON.stringify(parseSave(f.raw))));
    step(`${L} newer fields kept`, () => assert.deepEqual([G.sch, G.clk], [old.sch, old.clk]));
  }
  step(`${L} backup`, () => assert.equal(storage.data.get(BACKUP_KEY), f.raw));
  // Play on, round trip, reload.
  step(`${L} play on`, () => {
    const played = advance(g, matchSeconds(g) * 2 + 1);
    assert.deepEqual(nonFinite(played), [], 'non-finite values');
    const again = parseSave(JSON.stringify(played));
    assert.equal(JSON.stringify(parseSave(JSON.stringify(again))), JSON.stringify(again), 'round trip is not stable');
  });
  const reload = new FakeStorage([[SAVE_KEY, JSON.stringify(g)]]);
  const r2 = await loadSave(reload, START + 6e9, () => {}, { framework });
  step(`${L} reload is a no-op`, () => {
    assert.equal(r2.kind, 'loaded');
    if (r2.kind === 'loaded') { assert.equal(r2.migration, undefined); assert.equal(JSON.stringify(r2.game), JSON.stringify(g)); }
  });
}

for (const f of fixtures) await one(f);
for (const x of failures) console.error(`  ✘ ${x}`);
console.log(`upgrade-path [${mode}] framework=${framework} calendar=${clubCalendarOn()} counters=${matchCountersOn()}: ${fixtures.length} fixtures, ${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
