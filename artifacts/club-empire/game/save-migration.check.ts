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
// (contract wp02-save-api v2). The tests use only the spec's observable rules and the contract's
// public API, never the WP02 implementation.
import * as rcPersist from './fixtures/rc120/game/savePersistence';
import * as cur from './engine';
import * as curPersist from './savePersistence';
import { buildASaves, corpus, historicSaves, rc120Saves, type CorpusSave } from '../../../tests/save/corpus';
import { assert, canonical, FakeStorage, hashOf, isObject, Killed, START, Suite, TIER } from '../../../tests/save/harness';
import { NOT_IN_BUILD, NOT_IN_BUILD_V2, NOT_IN_BUILD_V21, persist, save as api, WP02_PRESENT, WP02_V2_PRESENT, WP02_V21_PRESENT } from '../../../tests/save/wp02';
import * as rc from './fixtures/rc120/game/engine';
import { sha256 } from '../../../tests/save/harness';
import { readFileSync } from 'node:fs';
import { classifyLoadError, loadClub, saveOptions } from '../context/clubLoad';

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
    const stuck: string[] = [];
    for (const c of mig) {
      const ref = new FakeStorage([[SAVE_KEY, c.raw]]);
      const refResult = await appStart(ref, START, load);
      assert.ok(refResult.kind === 'loaded', `${c.id}: reference start failed`);
      const refHash = hashOf(refResult.game);
      const unmigratedHash = hashOf((await appStart(new FakeStorage([[SAVE_KEY, c.raw]]), START, flagOff) as { game: unknown }).game);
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
          const got = hashOf(r.game);
          const r2 = await appStart(after, START, load);
          assert.ok(r2.kind === 'loaded', `${label}: third start did not load`);
          // Before contract v2.1 a torn pre-schema copy left the save intact but unmigrated (NOTE).
          // With v2.1 in the build that is a regression: strict (review N1).
          if (load === framework && !WP02_V21_PRESENT && tear === 'torn' && got === unmigratedHash && got !== refHash) {
            stuck.push(label);
            assert.ok(hashOf(r2.game) === got || hashOf(r2.game) === refHash, `${label}: not stable after the interrupted run`);
          } else {
            assert.equal(got, refHash, `${label}: state differs from an uninterrupted migration`);
            assert.equal(hashOf(r2.game), got, `${label}: not idempotent after the interrupted run`);
          }
        }
      }
    }
    console.log(`          ${scenarios} kill scenarios, up to ${maxWrites} writes per start`);
    if (stuck.length) console.log(`          NOTE (build without WP02 v2.1): ${stuck.length} torn-write scenario(s) stay unmigrated behind a corrupt pre-schema copy, e.g. ${stuck[0]}`);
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

  // ---- contract v2 additions ------------------------------------------------------------------
  const G2 = (ids: string, name: string, fn: () => unknown) => suite.gated(ids, name, WP02_V2_PRESENT, NOT_IN_BUILD_V2, fn);

  await G2('A-SAV-13', 'v2: one pre-migration key per save, <prefix>RC1.2.0:<identitySeed>:<sha256(raw)[0..12]>, listed in the copies index', async () => {
    for (const c of buildA) {
      const disk = new FakeStorage([[SAVE_KEY, c.raw]]);
      await appStart(disk, START, framework);
      const raw = JSON.parse(c.raw) as Raw;
      const club = Number.isSafeInteger(raw.identitySeed) ? String(raw.identitySeed) : 'none';
      assert.equal(api.clubIdOf(raw), club, `${c.id}: clubId`);
      const key = `${persist.PRE_SCHEMA_PREFIX}RC1.2.0:${club}:${sha256(c.raw).slice(0, 12)}`;
      assert.equal(disk.data.get(key), c.raw, `${c.id}: pre-migration copy under ${key}`);
      const index = JSON.parse(disk.data.get(api.COPIES_INDEX_KEY) ?? 'null') as Raw;
      assert.ok(index && index.v === 1 && Array.isArray(index.preSchema) && index.preSchema.includes(key), `${c.id}: copies index lists the copy`);
    }
  });

  await G2('A-SAV-13', 'v2: a tampered copies index can never delete the save, its backup or an unrelated key', async () => {
    const protectedKeys = [SAVE_KEY, curPersist.BACKUP_KEY, curPersist.PRE_LEAGUE_KEY, 'unrelated/key'];
    for (const c of buildA.slice(0, 3)) {
      const disk = new FakeStorage([[SAVE_KEY, c.raw], [curPersist.PRE_LEAGUE_KEY, 'pre-league copy'], ['unrelated/key', 'keep'],
        [api.COPIES_INDEX_KEY, JSON.stringify({ v: 1, preSchema: [...protectedKeys, ...protectedKeys], preImport: protectedKeys })]]);
      await appStart(disk, START, framework);
      const r = await appStart(disk, START + 1, framework);
      assert.ok(r.kind === 'loaded', c.id);
      for (const k of protectedKeys) assert.ok((disk.data.get(k) ?? '') !== '', `${c.id}: ${k} was emptied through the copies index`);
    }
  });

  await G2('A-SAV-05', 'v2: NewerSaveError also with the framework OFF; nothing written, the backup is not used instead', async () => {
    const base = JSON.parse(buildA[1].raw) as Raw;
    const tooNew = JSON.stringify({ ...base, [api.SCHEMA_KEY]: { id: 'TF9', n: api.CURRENT_SCHEMA.n + 8, min: api.CURRENT_SCHEMA.n + 1 } });
    for (const backup of [null, buildA[0].raw]) {
      const disk = new FakeStorage([[SAVE_KEY, tooNew], ...(backup ? [[curPersist.BACKUP_KEY, backup] as [string, string]] : [])]);
      await assert.rejects(flagOff(disk, START), (e: Error) => e instanceof persist.NewerSaveError, 'expected NewerSaveError with the flag off');
      assert.deepEqual(disk.writes, [], 'nothing may be written for a newer save');
    }
  });

  await G2('A-TEK-22/A-SAV-03', 'v2 newClub: flag OFF = RC 1.2.0 createGame byte for byte; flag ON starts on the current schema (sch + clk)', async () => {
    for (const now of [START, START + 123_456, 1_800_000_000_000]) {
      assert.equal(JSON.stringify(persist.newClub(now)), JSON.stringify(rc.createGame(now)), `newClub(${now}) with the flag off differs from RC 1.2.0`);
      const on = persist.newClub(now, { framework: true }) as Raw;
      assert.deepEqual(on[api.SCHEMA_KEY], { id: api.CURRENT_SCHEMA.id, n: api.CURRENT_SCHEMA.n, min: api.CURRENT_SCHEMA.min }, 'flag on: schema marker');
      assert.ok(isObject(on.clk) && on.clk.rev === 1, 'flag on: clk rev 1');
      assert.doesNotThrow(() => rc.parseSave(JSON.stringify(on)), '1.2.0 can read a new TF1 club');
      const disk = new FakeStorage([[SAVE_KEY, buildA[0].raw]]);
      const started = await persist.startNewClub(disk, now, { framework: true });
      assert.ok(started.preservedKey && disk.data.get(started.preservedKey) === buildA[0].raw, 'startNewClub keeps the old save');
      assert.equal(canonical(started.game[api.SCHEMA_KEY]), canonical(on[api.SCHEMA_KEY]), 'startNewClub honours the flag');
    }
  });

  // A lying disk: from write k on, setItem answers OK but stores half the text (review R5).
  await G2('A-SAV-12/13', 'v2 lying disk from any write on: the primary is never replaced by unverified data, a migrated primary always has its pre-migration copy, the next honest start migrates cleanly', async () => {
    let scenarios = 0;
    const stuck: string[] = [];
    for (const c of mig.filter(x => api.readSchema(JSON.parse(x.raw)).n === 0)) {
      const clean = new FakeStorage([[SAVE_KEY, c.raw]]);
      const cleanStart = await framework(clean, START);
      assert.ok(cleanStart.kind === 'loaded', c.id);
      const migratedPrimary = clean.data.get(SAVE_KEY)!;
      const refHash = hashOf((await appStart(new FakeStorage([[SAVE_KEY, c.raw]]), START, framework) as { game: unknown }).game);
      const unmigratedHash = hashOf((await appStart(new FakeStorage([[SAVE_KEY, c.raw]]), START, flagOff) as { game: unknown }).game);
      for (let k = 0; k < clean.writes.length; k++) {
        scenarios++;
        const label = `${c.id}: disk lies from write ${k + 1}/${clean.writes.length} (${clean.writes[k]})`;
        const disk = new FakeStorage([[SAVE_KEY, c.raw]]);
        disk.killAt = k; disk.tear = 'lie';
        const r = await framework(disk, START);
        assert.ok(r.kind === 'loaded', `${label}: load failed`);
        const primary = disk.data.get(SAVE_KEY)!;
        if (clean.writes[k] !== SAVE_KEY) {
          assert.ok(primary === c.raw || primary === migratedPrimary, `${label}: primary replaced by unverified data`);
        }
        if (primary !== c.raw) {
          const copies = [...disk.data.entries()].filter(([key, v]) => key.startsWith(persist.PRE_SCHEMA_PREFIX) && v === c.raw);
          assert.ok(copies.length >= 1, `${label}: primary migrated without an intact pre-migration copy`);
        }
        const honest = disk.restart();
        const next = await appStart(honest, START, framework);
        assert.ok(next.kind === 'loaded', `${label}: next honest start did not load`);
        // Before contract v2.1 a corrupt copy under the save's own key blocked the migration (NOTE).
        // With v2.1 in the build that is a regression: strict (review N1).
        const garbageCopy = [...honest.data.entries()].some(([key, v]) => key.startsWith(persist.PRE_SCHEMA_PREFIX) && v !== '' && v !== c.raw);
        if (!WP02_V21_PRESENT && hashOf(next.game) === unmigratedHash && hashOf(next.game) !== refHash && garbageCopy) stuck.push(label);
        else assert.equal(hashOf(next.game), refHash, `${label}: next honest start differs from a clean migration`);
      }
    }
    console.log(`          ${scenarios} lying-disk scenarios`);
    if (stuck.length) console.log(`          NOTE (build without WP02 v2.1): ${stuck.length} scenario(s) stay unmigrated behind a corrupt pre-schema copy, e.g. ${stuck[0]}`);
  });

  // ---- contract v2.1 (the corrupt-copy finding from the WP03 round 2 report) -----------------
  await suite.gated('A-SAV-12/13', 'v2.1: garbage under the save\'s own pre-schema key is replaced by the verified copy and the save migrates; a copy whose hash matches is never rewritten', WP02_V21_PRESENT, NOT_IN_BUILD_V21, async () => {
    for (const c of buildA) {
      const raw = JSON.parse(c.raw) as Raw;
      const key = `${persist.PRE_SCHEMA_PREFIX}RC1.2.0:${api.clubIdOf(raw)}:${sha256(c.raw).slice(0, 12)}`;
      assert.equal(api.preSchemaContentMatches(key, c.raw), true, `${c.id}: the save itself matches its key`);
      for (const garbage of [c.raw.slice(0, Math.floor(c.raw.length / 2)), '{}', 'x']) {
        assert.equal(api.preSchemaContentMatches(key, garbage), false, `${c.id}: garbage (${garbage.length} B) does not match the key`);
        const disk = new FakeStorage([[SAVE_KEY, c.raw], [key, garbage]]);
        const r = await appStart(disk, START, framework);
        assert.ok(r.kind === 'loaded', `${c.id}: load`);
        assert.equal(disk.data.get(key), c.raw, `${c.id}: garbage under the own key was not replaced by the save`);
        assert.ok(api.readSchema(JSON.parse(disk.data.get(SAVE_KEY)!)).n === api.CURRENT_SCHEMA.n, `${c.id}: the save did not migrate behind a garbage copy`);
        assert.ok(disk.writes.indexOf(key) < disk.writes.indexOf(SAVE_KEY), `${c.id}: the primary was written before the copy was replaced`);
      }
      // A matching copy is there already: it is not written again.
      const disk = new FakeStorage([[SAVE_KEY, c.raw], [key, c.raw]]);
      await appStart(disk, START, framework);
      assert.equal(disk.writes.includes(key), false, `${c.id}: a matching pre-schema copy was rewritten`);
    }
  });

  await G2('A-SAV-14', 'v2: a migration step that changes cash, receipts or the ad claim is rejected by the loader (unmigrated game, primary untouched)', async () => {
    const good = api.MIGRATION_STEPS[0];
    const evil: [string, (s: Raw) => Raw][] = [
      ['cash', s => ({ ...s, cash: (s.cash as number) + 1 })],
      ['receipts', s => ({ ...s, shopReceiptIds: [...(s.shopReceiptIds as string[]), 'wp03-evil-receipt'] })],
      ['receipt removed', s => ({ ...s, shopReceiptIds: (s.shopReceiptIds as string[]).slice(1) })],
      ['ad claim', s => ({ ...s, testAdClaimedAt: (s.testAdClaimedAt as number) + 1 })],
    ];
    for (const c of buildA.slice(0, 2)) {
      const raw = JSON.stringify({ ...JSON.parse(c.raw), shopReceiptIds: ['wp03-r1', 'wp03-r2'], testAdClaimedAt: 7 });
      const plain = cur.parseSave(raw);
      for (const [what, change] of evil) {
        const step = { ...good, id: `wp03-evil-${what}`, apply: <T extends Raw>(s: T): T => change(good.apply(s)) as T };
        const disk = new FakeStorage([[SAVE_KEY, raw]]);
        const r = await persist.loadSave(disk, START, undefined, { framework: true, migrationSteps: [step] });
        assert.ok(r.kind === 'loaded', `${c.id} ${what}`);
        assert.equal(r.game.cash, plain.cash, `${c.id}: step changing ${what} accepted (cash)`);
        assert.deepEqual(r.game.shopReceiptIds, plain.shopReceiptIds, `${c.id}: step changing ${what} accepted (receipts)`);
        assert.equal(r.game.testAdClaimedAt, plain.testAdClaimedAt, `${c.id}: step changing ${what} accepted (ad claim)`);
        assert.equal(disk.data.get(SAVE_KEY), raw, `${c.id}: primary replaced by a rejected migration (${what})`);
      }
    }
  });

  // Activated with the WP02 GameContext integration (batch 2): context/clubLoad.ts decides, GameProvider
  // renders components/NewerSaveScreen.tsx. Headless: the decision is run, the two screens are read.
  await suite.test('A-SAV-05', '"save from a newer version" screen: a newer save shows the explanation (no "Start new club", nothing written); a damaged save does not', async () => {
    const base = JSON.parse(buildA[1].raw) as Raw;
    const tooNew = JSON.stringify({ ...base, [api.SCHEMA_KEY]: { id: 'TF9', n: api.CURRENT_SCHEMA.n + 8, min: api.CURRENT_SCHEMA.n + 1 } });
    for (const on of [false, true]) {
      const disk = new FakeStorage([[SAVE_KEY, tooNew], [curPersist.BACKUP_KEY, buildA[0].raw]]);
      let failure: ReturnType<typeof classifyLoadError> | null = null;
      try { await loadClub(disk, false, START, () => {}, saveOptions(() => on)); } catch (e) { failure = classifyLoadError(e); }
      assert.ok(failure, `flag ${on ? 'ON' : 'OFF'}: a newer save loaded`);
      assert.equal(failure!.kind, 'newer', `flag ${on ? 'ON' : 'OFF'}: classified as ${failure!.kind}`);
      assert.equal(failure!.canStartNewClub, false, 'a newer save must never offer "Start new club"');
      assert.deepEqual(disk.writes, [], 'nothing may be written for a newer save');
    }
    // A damaged (not newer) save is not shown as "newer".
    const damaged = new FakeStorage([[SAVE_KEY, '{"version":2,"cash":']]);
    let other: ReturnType<typeof classifyLoadError> | null = null;
    try { await loadClub(damaged, false, START, () => {}, saveOptions(() => true)); } catch (e) { other = classifyLoadError(e); }
    assert.ok(other === null || other.kind !== 'newer', 'a damaged save was classified as "newer"');
    // The provider shows the newer screen exactly for kind 'newer'; the screen explains and only retries.
    const ctx = readFileSync('context/GameContext.tsx', 'utf8');
    assert.match(ctx, /setNewerSave\(\s*failure\.kind === 'newer'\s*\)/, 'GameProvider does not derive newerSave from the load failure');
    assert.match(ctx, /newerSave \? <NewerSaveScreen /, 'GameProvider does not render NewerSaveScreen for a newer save');
    const screen = readFileSync('components/NewerSaveScreen.tsx', 'utf8').replace(/^\s*\/\/.*$/gm, '');
    assert.match(screen, /newer version/i, 'the screen does not explain that the save is from a newer version');
    assert.doesNotMatch(screen, /new club|startNewClub|reset\(|createClub/i, 'the newer-save screen offers a way to start over');
    assert.match(screen, /Try again/, 'the screen has no retry');
  });

  suite.finish();
}
main().catch((error) => { console.error(error); process.exit(1); });
