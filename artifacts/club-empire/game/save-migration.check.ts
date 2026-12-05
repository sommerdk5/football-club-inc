// WP03 independent save test: migration on load (MASTER-del-A §4.3, M0 = A-SAV-50).
//   A-SAV-11  idempotence: migrating twice gives the same hash; nothing is paid twice
//   A-SAV-12  interrupted migration: a kill at ANY write (clean or torn) leaves a save that loads
//             to the same state at the next start, and 1.2.0 can still load it
//   A-SAV-13  pre-migration copy under its own key, never overwritten
//   A-SAV-14  migration never changes cash or receipts
//   A-SAV-05  a save from a newer build is never overwritten or lost
//   A-SAV-10  chain of pure steps 1.2.0 -> TF1 -> ...
//   A-SAV-02  loadSection(name, rev)
//   A-SAV-03  named schema version ids in a schema table
// The migration under test is whatever the build's load path does: the default loader (flag OFF,
// parseSave inside loadSave) and, once WP02 is in the build, loadSave(..., { framework: true })
// (contract wp02-save-api v1). The tests use only the spec's observable rules and the contract's
// public API, never the WP02 implementation.
import * as rcPersist from './fixtures/rc120/game/savePersistence';
import * as cur from './engine';
import * as curPersist from './savePersistence';
import { buildASaves, corpus, historicSaves, rc120Saves, type CorpusSave } from '../../../tests/save/corpus';
import { assert, canonical, FakeStorage, hashOf, isObject, Killed, START, Suite, TIER } from '../../../tests/save/harness';
import { NOT_IN_BUILD, persist, save as api, WP02_PRESENT } from '../../../tests/save/wp02';

type Raw = Record<string, any>;
const suite = new Suite('save-migration');
const { SAVE_KEY } = curPersist;

type Loader = (storage: FakeStorage, now: number) => ReturnType<typeof curPersist.loadSave>;
const flagOff: Loader = (s, now) => curPersist.loadSave(s, now);
const framework: Loader = (s, now) => persist.loadSave(s, now, undefined, { framework: true });
/** One app start: load, then write the loaded game back as the primary (as GameContext does). */
async function appStart(storage: FakeStorage, now = START, load: Loader = flagOff) {
  const r = await load(storage, now);
  if (r.kind === 'loaded') await storage.setItem(SAVE_KEY, JSON.stringify(r.game));
  return r;
}

/** Saves that really need migrating today, plus 1.2.0 saves (which will need TF1 migration). */
function migrationCorpus(): CorpusSave[] {
  const h = historicSaves();
  const v1 = h.filter(s => JSON.parse(s.raw).version === 1);
  const preLeague = h.filter(s => !('ls' in JSON.parse(s.raw))).slice(0, 4);
  const preBalance = h.filter(s => !('balanceRevision' in JSON.parse(s.raw))).slice(0, 4);
  const pick = TIER === 'T2' ? h : [...new Map([...v1, ...preLeague, ...preBalance].map(s => [s.id, s])).values()];
  return [...pick, ...buildASaves(), ...rc120Saves(TIER === 'T2' ? undefined : [5, 40])];
}

async function main() {
  const all = corpus();
  const mig = migrationCorpus();
  console.log(`corpus: ${all.length} saves; migration/kill corpus: ${mig.length}`);

  await suite.test('A-SAV-11', 'idempotence: migrate(migrate(x)) == migrate(x) and migrate(x) is deterministic', () => {
    for (const c of all) {
      const once = cur.parseSave(c.raw);
      const again = cur.parseSave(c.raw);
      const twice = cur.parseSave(JSON.stringify(once));
      assert.equal(hashOf(again), hashOf(once), `${c.id}: same input, different result`);
      assert.equal(hashOf(twice), hashOf(once), `${c.id}: second migration changed the save`);
      assert.equal(JSON.stringify(cur.parseSave(JSON.stringify(twice))), JSON.stringify(twice), `${c.id}: third load changed bytes`);
    }
  });

  await suite.test('A-SAV-11', 'idempotence through repeated app starts (load + write back) x3: same hash, nothing paid twice', async () => {
    for (const c of all) {
      const disk = new FakeStorage([[SAVE_KEY, c.raw]]);
      const hashes: string[] = [];
      let first: cur.Game | null = null;
      for (let i = 0; i < 3; i++) {
        const r = await appStart(disk);
        assert.ok(r.kind === 'loaded' && r.source === 'primary', `${c.id}: start ${i + 1} did not load the primary`);
        first ??= r.game;
        hashes.push(hashOf(r.game));
        assert.equal(r.game.cash, first.cash, `${c.id}: cash changed on start ${i + 1}`);
        assert.deepEqual(r.game.claimed, first.claimed, `${c.id}: milestones changed on start ${i + 1}`);
        assert.equal(r.game.events.length, first.events.length, `${c.id}: events added on start ${i + 1} (reward paid twice?)`);
      }
      assert.equal(new Set(hashes).size, 1, `${c.id}: app starts are not idempotent`);
    }
  });

  await suite.test('A-SAV-14', 'migration never changes cash or receipts', () => {
    for (const c of all) {
      const raw = JSON.parse(c.raw) as Raw, g = cur.parseSave(c.raw);
      assert.equal(g.cash, raw.cash, `${c.id}: cash`);
      assert.deepEqual(g.shopReceiptIds, raw.shopReceiptIds ?? [], `${c.id}: shopReceiptIds`);
      assert.equal(g.testAdClaimedAt, raw.testAdClaimedAt ?? 0, `${c.id}: testAdClaimedAt`);
    }
  });

  // Kill at every write of the first app start, in two modes: the write never happens, or it is
  // torn (half the value lands). After the kill the app starts again normally.
  async function killMatrix(load: Loader) {
    let scenarios = 0, maxWrites = 0;
    for (const c of mig) {
      const ref = new FakeStorage([[SAVE_KEY, c.raw]]);
      const refResult = await appStart(ref, START, load);
      assert.ok(refResult.kind === 'loaded', `${c.id}: reference start failed`);
      const refHash = hashOf(refResult.game);
      const writes = ref.writes.length;
      maxWrites = Math.max(maxWrites, writes);
      assert.ok(writes >= 1, `${c.id}: the start writes nothing, so the kill test would be vacuous`);
      for (let k = 0; k < writes; k++) {
        for (const tear of ['none', 'torn'] as const) {
          scenarios++;
          const label = `${c.id}: kill at write ${k + 1}/${writes} (${ref.writes[k]}, ${tear})`;
          const disk = new FakeStorage([[SAVE_KEY, c.raw]]);
          disk.killAt = k; disk.tear = tear;
          await assert.rejects(appStart(disk, START, load), (e: Error) => e instanceof Killed, label);
          const after = disk.restart();
          // After a clean kill the primary is either still the original save or a complete,
          // valid save. (A torn write is a harsher storage model than iOS AsyncStorage, which
          // writes whole files atomically; then only the outcome of the next start counts.)
          const primary = after.data.get(SAVE_KEY);
          if (tear === 'none' || ref.writes[k] !== SAVE_KEY) {
            assert.ok(primary === c.raw || (primary !== undefined && hashOf(cur.parseSave(primary)) === refHash), `${label}: primary is neither the original nor a complete migrated save`);
          }
          // 1.2.0 can still open the device (downgrade after an interrupted upgrade, M1).
          const r12 = await rcPersist.loadSave(after.restart(), START);
          assert.ok(r12.kind === 'loaded', `${label}: 1.2.0 cannot load after the kill`);
          // Next start of the new build: same state as an uninterrupted run, and stable after.
          const r = await appStart(after, START, load);
          assert.ok(r.kind === 'loaded', `${label}: next start did not load`);
          assert.equal(hashOf(r.game), refHash, `${label}: state differs from an uninterrupted migration`);
          const r2 = await appStart(after, START, load);
          assert.ok(r2.kind === 'loaded' && hashOf(r2.game) === refHash, `${label}: not idempotent after the interrupted run`);
        }
      }
    }
    console.log(`          ${scenarios} kill scenarios, up to ${maxWrites} writes per start`);
  }
  await suite.test('A-SAV-12', 'interrupted migration (flag off): kill at every write (clean and torn) -> next start loads the same state', () => killMatrix(flagOff));
  await suite.gated('A-SAV-12', 'interrupted migration (framework): kill at every write (clean and torn) -> next start loads the same state', WP02_PRESENT, NOT_IN_BUILD, () => killMatrix(framework));

  await suite.test('A-SAV-12', 'torn write of the primary during play falls back without losing the last good save', async () => {
    for (const c of buildASaves()) {
      const disk = new FakeStorage([[SAVE_KEY, c.raw]]);
      const r = await appStart(disk);
      assert.ok(r.kind === 'loaded');
      const next = JSON.stringify(cur.advance(r.game, 60));
      disk.killAt = disk.writes.length; disk.tear = 'torn';
      await assert.rejects(disk.setItem(SAVE_KEY, next), Killed);
      const again = await curPersist.loadSave(disk.restart(), START);
      assert.ok(again.kind === 'loaded', `${c.id}: torn primary made the club unloadable`);
      assert.equal(hashOf(again.game), hashOf(r.game), `${c.id}: did not fall back to the last good save`);
    }
  });

  await suite.test('A-SAV-05', 'a save from a newer build (unknown version) is never overwritten or lost', async () => {
    const base = JSON.parse(buildASaves()[1].raw) as Raw;
    for (const future of [{ ...base, version: 3 }, { ...base, version: 99, schema: 'TF9' }]) {
      const raw = JSON.stringify(future);
      for (const backup of [null, buildASaves()[0].raw]) {
        const disk = new FakeStorage([[SAVE_KEY, raw], ...(backup ? [[curPersist.BACKUP_KEY, backup] as [string, string]] : [])]);
        let r: Awaited<ReturnType<typeof curPersist.loadSave>> | null = null;
        try { r = await curPersist.loadSave(disk, START); } catch (e) { assert.ok(e instanceof curPersist.UnreadableSaveError, (e as Error).message); }
        assert.ok(!r || r.kind !== 'new', 'a newer save must never be treated as "no save"');
        const kept = [...disk.data.entries()].filter(([, v]) => v === raw).map(([k]) => k);
        assert.ok(kept.length >= 1, 'the newer save must still be stored byte-identical');
        assert.equal(disk.data.get(SAVE_KEY), raw, 'loading must not replace the newer primary');
      }
    }
  });

  // ---- WP02 contract cases (active once WP02 is in the build) -------------------------------
  const G = (ids: string, name: string, fn: () => unknown) => suite.gated(ids, name, WP02_PRESENT, NOT_IN_BUILD, fn);
  const buildA = buildASaves();

  await G('A-SAV-11', 'framework: repeated app starts x3 are idempotent and pay nothing twice', async () => {
    for (const c of all) {
      const disk = new FakeStorage([[SAVE_KEY, c.raw]]);
      const hashes: string[] = [];
      for (let i = 0; i < 3; i++) {
        const r = await appStart(disk, START, framework);
        assert.ok(r.kind === 'loaded', `${c.id}: start ${i + 1}`);
        hashes.push(hashOf(r.game));
        assert.equal(r.game.cash, (JSON.parse(c.raw) as Raw).cash, `${c.id}: cash changed on start ${i + 1}`);
      }
      assert.equal(new Set(hashes).size, 1, `${c.id}: framework starts are not idempotent`);
    }
  });

  await G('A-SAV-13', 'framework: the 1.2.0 save is kept under its own pre-migration key, written once, never overwritten', async () => {
    for (const c of buildA) {
      const disk = new FakeStorage([[SAVE_KEY, c.raw]]);
      await appStart(disk, START, framework);
      const copies = [...disk.data.entries()].filter(([k, v]) => k.startsWith(persist.PRE_SCHEMA_PREFIX) && v === c.raw).map(([k]) => k);
      assert.equal(copies.length, 1, `${c.id}: exactly one pre-migration copy of the 1.2.0 save (found ${copies.length})`);
      const g = cur.parseSave(disk.data.get(SAVE_KEY)!);
      await disk.setItem(SAVE_KEY, JSON.stringify(cur.advance(g, 600)));
      await appStart(disk, START + 1, framework); await appStart(disk, START + 2, framework);
      assert.equal(disk.data.get(copies[0]), c.raw, `${c.id}: pre-migration copy was overwritten`);
      // A different 1.2.0 save reaches the primary later (e.g. restored after a downgrade) and is
      // migrated again: the FIRST pre-migration copy must still never be overwritten.
      const other = buildA.find(o => o.id !== c.id)!.raw;
      await disk.setItem(SAVE_KEY, other);
      await appStart(disk, START + 3, framework);
      assert.equal(disk.data.get(copies[0]), c.raw, `${c.id}: pre-migration copy overwritten by a later migration`);
      assert.equal(disk.data.get(persist.MIGRATION_STAGING_KEY) ?? '', '', `${c.id}: staging key left non-empty after a completed migration`);
    }
  });

  await G('A-SAV-05', 'framework: a save that needs a newer build (min > this build) raises NewerSaveError and nothing is written', async () => {
    const base = JSON.parse(buildA[1].raw) as Raw;
    const tooNew = JSON.stringify({ ...base, [api.SCHEMA_KEY]: { id: 'TF9', n: api.CURRENT_SCHEMA.n + 8, min: api.CURRENT_SCHEMA.n + 1 } });
    for (const backup of [null, buildA[0].raw]) {
      const disk = new FakeStorage([[SAVE_KEY, tooNew], ...(backup ? [[curPersist.BACKUP_KEY, backup] as [string, string]] : [])]);
      await assert.rejects(framework(disk, START), (e: Error) => e instanceof persist.NewerSaveError, 'expected NewerSaveError');
      assert.deepEqual(disk.writes, [], 'nothing may be written for a newer save');
      assert.equal(disk.data.get(SAVE_KEY), tooNew, 'newer primary untouched');
    }
  });

  await G('A-SAV-03', 'schema table: RC1.2.0 (n 0) .. current, ordinals strictly increasing; a save without marker is RC 1.2.0', () => {
    const ns = api.SCHEMAS.map(s => s.n);
    assert.equal(api.SCHEMAS[0].id, 'RC1.2.0'); assert.equal(api.SCHEMAS[0].n, 0);
    assert.deepEqual(api.RC_SCHEMA, api.SCHEMAS[0]);
    assert.ok(ns.every((n, i) => i === 0 || n === ns[i - 1] + 1), `ordinals ${ns}`);
    assert.equal(api.CURRENT_SCHEMA, api.SCHEMAS[api.SCHEMAS.length - 1]);
    assert.ok(new Set(api.SCHEMAS.map(s => s.id)).size === api.SCHEMAS.length, 'ids unique');
    for (const c of buildA) assert.equal(api.readSchema(JSON.parse(c.raw)).n, 0, c.id);
    assert.equal(api.readSchema({ [api.SCHEMA_KEY]: 'garbage' }).n, 0, 'invalid marker reads as RC');
  });

  await G('A-SAV-10/11/14', 'migration chain: contiguous pure steps; migrateSave runs them in order, is idempotent and never touches cash, receipts, rng, ls, config', async () => {
    const steps = api.MIGRATION_STEPS;
    assert.ok(steps.length >= 1 && steps[0].from === 0, 'chain starts at RC 1.2.0');
    steps.forEach((s, i) => { assert.equal(s.to, s.from + 1, `${s.id}: one schema per step`); if (i) assert.equal(s.from, steps[i - 1].to, `${s.id}: contiguous`); });
    assert.equal(steps[steps.length - 1].to, api.CURRENT_SCHEMA.n, 'chain ends at the current schema');
    for (const c of [...buildA, ...historicSaves().slice(0, 6)]) {
      const input = JSON.parse(JSON.stringify(cur.parseSave(c.raw))) as Raw;
      const frozen = canonical(input);
      const once = api.migrateSave(input);
      assert.equal(canonical(input), frozen, `${c.id}: migrateSave mutated its input`);
      assert.deepEqual(once.applied.filter(a => !a.startsWith('repair:')), steps.map(s => s.id), `${c.id}: steps run in order`);
      assert.equal(once.to.n, api.CURRENT_SCHEMA.n, c.id);
      const twice = api.migrateSave(once.save);
      assert.equal(api.saveHash(twice.save), api.saveHash(once.save), `${c.id}: not idempotent`);
      assert.deepEqual(twice.applied, [], `${c.id}: second run applied ${twice.applied}`);
      for (const k of ['cash', 'shopReceiptIds', 'testAdClaimedAt', 'rng', 'ls', 'config']) assert.equal(canonical(once.save[k]), canonical(input[k]), `${c.id}: ${k} changed by migration`);
      // Each step on its own: pure and idempotent.
      let x = input;
      for (const s of steps) {
        const before = canonical(x);
        const y = s.apply(x);
        assert.equal(canonical(x), before, `${s.id}: step mutated its input`);
        assert.equal(canonical(s.apply(JSON.parse(JSON.stringify(x)))), canonical(y), `${s.id}: step is not deterministic`);
        x = y;
      }
      // The migrated save is still valid for both builds.
      assert.doesNotThrow(() => cur.parseSave(JSON.stringify(once.save)), c.id);
      const r12 = await rcPersist.loadSave(new FakeStorage([[SAVE_KEY, JSON.stringify(once.save)]]), START);
      assert.ok(r12.kind === 'loaded' && r12.source === 'primary', `${c.id}: 1.2.0 cannot load the migrated save`);
    }
  });

  await G('A-SAV-02', 'loadSection: missing/invalid -> created (idempotent), higher rev -> kept untouched and not read, input never mutated', () => {
    const base = JSON.parse(buildA[1].raw) as Raw;
    for (const [name, def] of Object.entries(api.SECTIONS)) {
      const missing = { ...base }; delete missing[name];
      const a = api.loadSection(missing, name, def.rev);
      assert.equal(a.load.state, 'created', `${name}: missing`);
      assert.ok(!(name in missing), `${name}: input mutated`);
      const b = api.loadSection(a.save, name, def.rev);
      assert.equal(b.load.state, 'ok', `${name}: second load`);
      assert.equal(canonical(b.save), canonical(a.save), `${name}: not idempotent`);
      for (const bad of [null, 7, 'x', [], { rev: 'one' }]) assert.equal(api.loadSection({ ...base, [name]: bad }, name, def.rev).load.state, 'created', `${name}: invalid ${JSON.stringify(bad)}`);
      const newer = { ...base, [name]: { rev: def.rev + 1, future: { a: 1 } } };
      const n = api.loadSection(newer, name, def.rev);
      assert.equal(n.load.state, 'newer', `${name}: higher rev`);
      assert.equal(n.load.value, null, `${name}: newer section must not be read`);
      assert.equal(canonical(n.save[name]), canonical(newer[name]), `${name}: newer section changed`);
      assert.ok(isObject(a.load.value) && (a.load.value as Raw).rev === def.rev, `${name}: created value has rev ${def.rev}`);
    }
  });

  await suite.pending('A-SAV-05', '"save from a newer version" screen: UI shows the explanation instead of the error screen',
    'WP06 UI on top of NewerSaveError (not a WP02/WP03 check)');

  suite.finish();
}
main().catch((error) => { console.error(error); process.exit(1); });
