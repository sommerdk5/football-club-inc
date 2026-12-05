import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import historic from './fixtures/historic-saves.json';
import { advance, createGame, matchSeconds, parseSave, type Game } from './engine';
import { simulateSeasonsCarry } from './sim';
import {
  CURRENT_SCHEMA, MIGRATION_STEPS, MigrationError, RC_SCHEMA, SAVE_BUDGET, SAVE_BUDGET_TUNING, SCHEMA_KEY, SCHEMAS, SECTION_MAX_BYTES, SECTIONS,
  compareWatermark, currentWatermark, isTooNewForBuild, loadSection, measureSave, migrateSave, readSchema, saveHash,
  sectionSizes, sha256Hex, utf8ByteLength,
} from './save';

// WP02 internal checks (pure parts of the save framework). The independent spec tests are WP03's.
type Raw = Record<string, unknown>;
const START = 1_700_000_000_000;
const deepFreeze = <T>(o: T): T => {
  if (o && typeof o === 'object') { for (const v of Object.values(o)) deepFreeze(v); Object.freeze(o); }
  return o;
};
const rcSaves: [string, string][] = [
  ...historic.map(h => [`${h.commit} ${h.label}`, JSON.stringify(parseSave(h.save))] as [string, string]),
  ['fresh', JSON.stringify(parseSave(JSON.stringify(createGame(START))))],
  ['3 seasons', JSON.stringify(parseSave(JSON.stringify(simulateSeasonsCarry(createGame(START), 3).game)))],
];

// 1. SHA-256 matches node:crypto (test vectors, unicode, block boundaries).
{
  assert.equal(sha256Hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  for (const s of ['æøå FC Ünïcødé 😀', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'x'.repeat(1000), rcSaves[0][1], '\ud800 lone']) {
    assert.equal(sha256Hex(s), createHash('sha256').update(Buffer.from(s, 'utf8')).digest('hex'), `sha256 of ${s.slice(0, 20)}`);
    assert.equal(utf8ByteLength(s), Buffer.byteLength(s, 'utf8'), `utf8 length of ${s.slice(0, 20)}`);
  }
}

// 2. Schema table and marker reading.
{
  assert.equal(RC_SCHEMA.n, 0); assert.equal(CURRENT_SCHEMA.id, 'TF1'); assert.equal(CURRENT_SCHEMA.n, 1);
  assert.deepEqual(SCHEMAS.map(s => s.n), SCHEMAS.map((_, i) => i), 'schema ordinals are 0..N');
  assert.ok(SCHEMAS.every(s => s.min <= s.n));
  assert.deepEqual(CURRENT_SCHEMA.sections, { clk: 1 });
  for (const bad of [undefined, null, 1, 'TF1', [], {}, { id: 'TF1' }, { id: '', n: 1, min: 0 }, { id: 'TF1', n: -1, min: 0 }, { id: 'TF1', n: 1.5, min: 0 }, { id: 'TF1', n: 1, min: 2 }]) {
    assert.deepEqual(readSchema({ [SCHEMA_KEY]: bad }), { id: 'RC1.2.0', n: 0, min: 0 }, `malformed marker ${JSON.stringify(bad)}`);
  }
  assert.deepEqual(readSchema(null), { id: 'RC1.2.0', n: 0, min: 0 });
  assert.deepEqual(readSchema({ sch: { id: 'TF7', n: 7, min: 3 } }), { id: 'TF7', n: 7, min: 3 });
  assert.equal(isTooNewForBuild({ id: 'TF7', n: 7, min: 0 }), false, 'a newer save that 1.2.0-era readers may play is not refused');
  assert.equal(isTooNewForBuild({ id: 'TF7', n: 7, min: 2 }), true);
  assert.equal(isTooNewForBuild({ id: 'TF1', n: 1, min: 1 }), false);
}

// 3. loadSection: missing/invalid recreated idempotently, newer kept untouched, pure.
{
  const base = deepFreeze({ a: 1 } as Raw);
  const r1 = loadSection(base, 'clk', 1);
  assert.equal(r1.load.state, 'created');
  assert.deepEqual(r1.save, { a: 1, clk: { rev: 1 } });
  assert.deepEqual(base, { a: 1 }, 'input not mutated');
  const r2 = loadSection(r1.save, 'clk', 1);
  assert.equal(r2.load.state, 'ok'); assert.equal(r2.save, r1.save, 'ok returns the same object');
  for (const invalid of [null, 5, 'x', [], { rev: 0 }, { rev: '1' }, { nope: true }]) {
    const r = loadSection({ clk: invalid } as Raw, 'clk', 1);
    assert.equal(r.load.state, 'created', JSON.stringify(invalid)); assert.deepEqual(r.save.clk, { rev: 1 });
    assert.ok(r.load.state === 'created' && 'replaced' in r.load && r.load.replaced === invalid, 'invalid value handed back for quarantine');
  }
  assert.ok(r1.load.state === 'created' && !('replaced' in r1.load), 'missing section: nothing to quarantine');
  // Rev-bump rule: every shape ever written for (section, rev) must stay valid forever. Add a
  // sample here whenever a build writes a new shape; a stricter `valid` without a rev bump fails.
  // clk rev 1: the WP02 frame and the WP05 filled shape (game/save/clk.ts).
  const SECTION_SHAPE_SAMPLES: Record<string, Record<number, unknown[]>> = { clk: { 1: [
    { rev: 1 },
    { rev: 1, cp: [], ym: 0, yb: 0, hs: 0, wm: { md: -1, season: 1, round: 0 } },
    { rev: 1, cp: [[0, 1, 0, 0], [7, 1, 0, 1], [40, 3, 9, 0]], ym: 812, yb: 790, hs: 13, wm: { md: 55, season: 4, round: 2 } },
    { rev: 1, cp: [[0, 1, 0, 0]], ym: 5, yb: 5, hs: 0, hm: 1203, wm: { md: 0, season: 1, round: 0 } },
  ] } };
  for (const [name, byRev] of Object.entries(SECTION_SHAPE_SAMPLES)) {
    for (const [rev, samples] of Object.entries(byRev)) {
      if (Number(rev) !== SECTIONS[name].rev) continue;
      for (const v of samples) assert.ok(SECTIONS[name].valid(v), `${name} rev ${rev}: written shape ${JSON.stringify(v)} must stay valid`);
    }
    assert.ok(byRev[SECTIONS[name].rev]?.length, `${name}: samples for the current rev`);
    assert.ok(byRev[SECTIONS[name].rev].some(v => JSON.stringify(v) === JSON.stringify(SECTIONS[name].create({}))), `${name}: create() shape is sampled`);
  }
  assert.ok(Object.keys(SECTIONS).every(n => n in SECTION_SHAPE_SAMPLES), 'every section has shape samples');
  const future = deepFreeze({ clk: { rev: 2, data: [1, 2, 3] } } as Raw);
  const r3 = loadSection(future, 'clk', 1);
  assert.equal(r3.load.state, 'newer'); assert.equal(r3.load.value, null); assert.equal(r3.save, future, 'newer rev kept untouched');
  const extra = { clk: { rev: 1, wm: { md: 3, season: 1, round: 2 }, cp: [[1, 1, 0, 1]], later: { x: 1 } } } as Raw;
  assert.equal(loadSection(extra, 'clk', 1).load.state, 'ok', 'rev 1 keeps WP05 fields and unknown extra fields');
  assert.throws(() => loadSection({}, 'nope', 1), /Unknown save section/);
  assert.throws(() => loadSection({}, 'clk', 2), /rev 2/);
  assert.ok(utf8ByteLength(JSON.stringify(SECTIONS.clk.create({}))) < SECTION_MAX_BYTES, 'clk frame < 1 KB (A-SAV-32)');
}

// 4. Migration chain: RC 1.2.0 -> TF1 for every corpus save. Pure, idempotent (same hash),
//    nothing outside the new keys changes, and the result is still a valid RC 1.2.0 save.
{
  assert.deepEqual(MIGRATION_STEPS.map(s => [s.id, s.from, s.to]), [['rc120-to-tf1', 0, 1]]);
  for (let i = 0; i < MIGRATION_STEPS.length; i++) assert.equal(MIGRATION_STEPS[i].from, i, 'steps are contiguous');
  for (const [label, text] of rcSaves) {
    const save = deepFreeze(JSON.parse(text) as Raw);
    const r = migrateSave(save);
    assert.deepEqual(r.applied, ['rc120-to-tf1'], label);
    assert.deepEqual([r.from.id, r.to.id], ['RC1.2.0', 'TF1'], label);
    assert.equal(JSON.stringify(save), text, `${label}: input not mutated`);
    // Exactly two new keys; every RC key byte-identical (A-SAV-01, A-SAV-14).
    const out = r.save as Raw;
    assert.deepEqual(Object.keys(out), [...Object.keys(save), 'clk', 'sch'], `${label}: key order`);
    for (const k of Object.keys(save)) assert.equal(JSON.stringify(out[k]), JSON.stringify(save[k]), `${label}: ${k} unchanged`);
    assert.deepEqual(out.clk, { rev: 1 }); assert.deepEqual(out.sch, { id: 'TF1', n: 1, min: 0 });
    // Idempotent: the chain and the step itself, twice, give the same hash.
    const h = saveHash(out);
    const again = migrateSave(out);
    assert.deepEqual(again.applied, [], `${label}: second run is a no-op`);
    assert.equal(again.save, out);
    assert.equal(saveHash(MIGRATION_STEPS[0].apply(out)), h, `${label}: step applied twice`);
    assert.equal(saveHash(migrateSave(JSON.parse(text)).save), h, `${label}: deterministic`);
    // RC 1.2.0's loader (engine.ts is unchanged from 390eac2) still accepts it and keeps the keys.
    const rc = parseSave(JSON.stringify(out)) as Game & Raw;
    assert.deepEqual([rc.clk, rc.sch], [out.clk, out.sch], `${label}: 1.2.0 keeps sections`);
    assert.equal(JSON.stringify(rc), JSON.stringify(out), `${label}: 1.2.0 parse is byte-stable`);
  }
}

// 5. Never migrate down; newer marker kept; repair recreates a dropped section once.
{
  const tf1 = migrateSave(JSON.parse(rcSaves[1][1])).save as Raw;
  const newer = { ...tf1, sch: { id: 'TF3', n: 3, min: 0 }, clk: { rev: 4, x: 1 }, future: { rev: 1 } };
  const r = migrateSave(newer);
  assert.deepEqual(r.applied, []); assert.equal(r.save, newer, 'newer save untouched');
  const dropped = { ...tf1 }; delete dropped.clk;
  const fixed = migrateSave(dropped);
  assert.deepEqual(fixed.applied, ['repair:clk']); assert.deepEqual((fixed.save as Raw).clk, { rev: 1 });
  assert.deepEqual(fixed.quarantine, [], 'a missing section is not quarantined');
  assert.deepEqual(migrateSave(fixed.save).applied, []);
  // Invalid section values are reported for quarantine (by the repair pass and by a step).
  const broken = migrateSave({ ...tf1, clk: { rev: 'x', counters: [9] } });
  assert.deepEqual(broken.applied, ['repair:clk']);
  assert.deepEqual(broken.quarantine, [{ name: 'clk', value: { rev: 'x', counters: [9] } }]);
  const rcBroken = migrateSave({ ...(JSON.parse(rcSaves[1][1]) as Raw), clk: 7 });
  assert.deepEqual(rcBroken.applied, ['rc120-to-tf1']);
  assert.deepEqual(rcBroken.quarantine, [{ name: 'clk', value: 7 }]);
  assert.deepEqual(migrateSave({ ...tf1, clk: { rev: 9 } }).quarantine, [], 'newer rev is not quarantined');
  // Injected step list (checks only) is honoured.
  assert.throws(() => migrateSave(JSON.parse(rcSaves[1][1]), CURRENT_SCHEMA, []), MigrationError);
  assert.throws(() => migrateSave(null as unknown as Raw), MigrationError);
  assert.throws(() => migrateSave([] as unknown as Raw), MigrationError);
  // RC target: nothing to do for an RC save.
  assert.deepEqual(migrateSave(JSON.parse(rcSaves[1][1]), RC_SCHEMA).applied, []);
}

// 6. Round trip TF1 -> 1.2.0 (load, play, save) -> TF1: sections survive and nothing re-migrates.
{
  const tf1 = migrateSave(JSON.parse(rcSaves[rcSaves.length - 1][1])).save as Raw;
  const playedIn120 = JSON.stringify(advance(parseSave(JSON.stringify(tf1)), matchSeconds(parseSave(JSON.stringify(tf1))) * 3 + 1));
  const back = parseSave(playedIn120) as Game & Raw;
  assert.deepEqual([back.clk, back.sch], [tf1.clk, tf1.sch], 'sections survive play in 1.2.0');
  assert.deepEqual(migrateSave(back).applied, [], 'nothing to migrate after the round trip');
  // Watermark helper sees that the save was played on elsewhere.
  const before = currentWatermark(tf1), after = currentWatermark(back);
  assert.equal(compareWatermark(before, after), 'ahead');
  assert.equal(compareWatermark(after, after), 'same');
  assert.equal(compareWatermark(after, before), 'unknown', 'going backwards is never reconstructed');
  assert.equal(compareWatermark({ md: 'x' }, after), 'unknown');
}

// 7. Budget measurement hook.
{
  const g = simulateSeasonsCarry(createGame(START), 10).game;
  let t = 0;
  const { text, m } = measureSave(g, () => (t += 5));
  assert.equal(text, JSON.stringify(g));
  assert.equal(m.serializeMs, 5); assert.equal(m.bytes, Buffer.byteLength(text, 'utf8'));
  assert.deepEqual([SAVE_BUDGET.hardLimitBytes, SAVE_BUDGET.targetBytes, SAVE_BUDGET.saveMs, SAVE_BUDGET.yearChangeMs], [400_000, 250_000, 16, 50], '= WP04 TUNING save.maxBytes / perf.*');
  assert.deepEqual({ ...SAVE_BUDGET_TUNING }, { 'save.maxBytes': 400_000, 'perf.saveWriteMs': 16, 'perf.clubYearRolloverMs': 50 }, 'exact WP04 TUNING names and values');
  assert.equal(m.overHardLimit, m.bytes > 400_000); assert.equal(m.overSaveMs, false);
  assert.equal(measureSave(g, () => (t += 20)).m.overSaveMs, true);
  assert.equal(measureSave({ s: 'x'.repeat(SAVE_BUDGET.hardLimitBytes) }).m.overHardLimit, true);
  const sizes = sectionSizes(migrateSave(g as unknown as Raw).save as Raw);
  assert.equal(sizes.clk, utf8ByteLength('{"rev":1}'));
  const real = measureSave(migrateSave(g as unknown as Raw).save);
  console.log(`  10-season save: ${real.m.bytes} bytes, serialize ${real.m.serializeMs.toFixed(2)} ms (budget ${SAVE_BUDGET.hardLimitBytes} B / ${SAVE_BUDGET.saveMs} ms)`);
}

console.log(`Save framework checks passed: ${rcSaves.length} corpus saves migrated RC1.2.0 -> TF1 idempotently, sections, schema markers, sha256, budgets.`);
