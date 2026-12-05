// WP03 independent save test: migration on load (MASTER-del-A §4.3, M0 = A-SAV-50).
//   A-SAV-11  idempotence: migrating twice gives the same hash; nothing is paid twice
//   A-SAV-12  interrupted migration: a kill at ANY write (clean or torn) leaves a save that loads
//             to the same state at the next start, and 1.2.0 can still load it
//   A-SAV-13  pre-migration copy under its own key, never overwritten          (pending WP02)
//   A-SAV-14  migration never changes cash or receipts
//   A-SAV-05  a save from a newer build is never overwritten or lost
//   A-SAV-10  chain of pure steps 1.2.0 -> TF1 -> ...                          (pending WP02)
// The migration under test is whatever the build's load path does (today: parseSave inside
// loadSave). The tests do not assume how WP02 implements it, only the spec's observable rules.
import * as rcPersist from './fixtures/rc120/game/savePersistence';
import * as cur from './engine';
import * as curPersist from './savePersistence';
import { buildASaves, corpus, historicSaves, rc120Saves, type CorpusSave } from '../../../tests/save/corpus';
import { assert, FakeStorage, hashOf, Killed, START, Suite, TIER } from '../../../tests/save/harness';

type Raw = Record<string, any>;
const suite = new Suite('save-migration');
const { SAVE_KEY } = curPersist;

/** One app start: load, then write the loaded game back as the primary (as GameContext does). */
async function appStart(storage: FakeStorage, now = START) {
  const r = await curPersist.loadSave(storage, now);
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
  await suite.test('A-SAV-12', 'interrupted migration: kill at every write (clean and torn) -> next start loads the same state', async () => {
    let scenarios = 0, maxWrites = 0;
    for (const c of mig) {
      const ref = new FakeStorage([[SAVE_KEY, c.raw]]);
      const refResult = await appStart(ref);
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
          await assert.rejects(appStart(disk), (e: Error) => e instanceof Killed, label);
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
          const r = await appStart(after);
          assert.ok(r.kind === 'loaded', `${label}: next start did not load`);
          assert.equal(hashOf(r.game), refHash, `${label}: state differs from an uninterrupted migration`);
          const r2 = await appStart(after);
          assert.ok(r2.kind === 'loaded' && hashOf(r2.game) === refHash, `${label}: not idempotent after the interrupted run`);
        }
      }
    }
    console.log(`          ${scenarios} kill scenarios, up to ${maxWrites} writes per start`);
  });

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

  // ---- Pending until WP02 ------------------------------------------------------------------
  await suite.pending('A-SAV-13', 'pre-migration copy: loading a 1.2.0 save keeps its raw text under its own key; never overwritten',
    'WP02 migration 1.2.0 -> TF1 with a pre-migration key (pattern PRE_LEAGUE_KEY)', async () => {
      for (const c of buildASaves().slice(0, 2)) {
        const disk = new FakeStorage([[SAVE_KEY, c.raw]]);
        await appStart(disk);
        const copies = () => [...disk.data.entries()].filter(([k, v]) => k !== SAVE_KEY && k !== curPersist.BACKUP_KEY && v === c.raw).map(([k]) => k);
        const keys = copies();
        assert.ok(keys.length >= 1, `${c.id}: no pre-migration copy of the 1.2.0 save under its own key`);
        // Play, start again twice: the copy is never overwritten.
        const g = cur.parseSave(disk.data.get(SAVE_KEY)!);
        await disk.setItem(SAVE_KEY, JSON.stringify(cur.advance(g, 600)));
        await appStart(disk); await appStart(disk);
        for (const k of keys) assert.equal(disk.data.get(k), c.raw, `${c.id}: pre-migration copy ${k} was overwritten`);
      }
    });
  await suite.pending('A-SAV-10', 'migration chain: each step 1.2.0 -> TF1 -> ... is a pure function with its own test; skipping versions runs steps in order',
    'WP02 schema table and exported migration steps (contract kontrakter/wp02-save-api.md)');
  await suite.pending('A-SAV-03', 'each build declares a named schema version id registered in a schema table',
    'WP02 schema version id and schema table API');
  await suite.pending('A-SAV-02', 'loadSection(name, rev): missing/invalid section re-created idempotently; higher rev kept untouched and not read',
    'WP02 loadSection API', () => {
      const fn = (curPersist as Record<string, unknown>).loadSection;
      assert.equal(typeof fn, 'function', 'loadSection is not exported from savePersistence');
      assert.fail('loadSection exists: replace this placeholder with the contract-based test');
    });
  await suite.pending('A-SAV-05', '"save from a newer version" screen data: the load result tells the UI the save is newer (not "corrupt")',
    'WP02 newer-schema detection (UI part is WP06)');

  suite.finish();
}
main().catch((error) => { console.error(error); process.exit(1); });
