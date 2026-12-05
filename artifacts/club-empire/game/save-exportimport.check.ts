// WP03 independent save test: save export/import, test builds only (MASTER-del-A §4.6).
//   A-SAV-40  JSON envelope: format, schemaVersion, appVersion, bundleVariant, createdAt, sha256 of
//             the content, the save; max 400 KB (400,000 bytes)
//   A-SAV-41  never exported: receipts/clawback ledger, ad claim, wallet/user/session identifiers
//             (at any depth); on import the DEVICE's purchase history is kept, so no purchase or
//             clawback is ever applied twice
//   A-TEK-32  the export contains no identifiers
//   A-SAV-44  import only behind the fail-closed gate, only into the test slot
//   A-SAV-45  import: checksum, validation, migration via the normal chain, automatic backup of the
//             current save; purchases are never credited from an imported file
// Contract: kontrakter/wp02-save-api.md v2 (game/save/transfer.ts, not re-exported by the index).
// All cases are contract cases: PENDING until WP02 v2 is in the build, then ACTIVE.
import { createHash } from 'node:crypto';
import * as cur from './engine';
import * as curPersist from './savePersistence';
import { applyShopCredit, shopClawbackApplied } from './shopCredit';
import { buildASaves, rc120Saves } from '../../../tests/save/corpus';
import { assert, FakeStorage, START, Suite, utf8Bytes } from '../../../tests/save/harness';
import { NOT_IN_BUILD_V2, save as api, transfer as tx, TRANSFER_V2_PRESENT } from '../../../tests/save/wp02';

type Raw = Record<string, any>;
const suite = new Suite('save-exportimport');
const G = (ids: string, name: string, fn: () => unknown) => suite.gated(ids, name, TRANSFER_V2_PRESENT, NOT_IN_BUILD_V2, fn);
const { SAVE_KEY, BACKUP_KEY } = curPersist;
const ENVELOPE_KEYS = ['format', 'formatVersion', 'schemaVersion', 'appVersion', 'bundleVariant', 'createdAt', 'sha256', 'save'].sort();
const IDENTIFIER = /receipt|purchase|entitle|transaction|wallet|revenue.?cat|ad.?free|remove.?ads|subscription|session|token|user.?id|device|install.?id|advertis|idfa|idfv|email|ledger|clawback/i;
const META = { appVersion: '1.3.0-test', bundleVariant: 'test-app' as const, now: START };
const isTransferError = (e: Error) => e.name === 'TransferError';
const OPEN = { buildGuardPassed: true, importFlag: true, environmentOk: true };
const PACK = 'club_empire_cash_small_v1';
const hex40 = (n: number) => createHash('sha1').update(`wp03-${n}`).digest('hex');

/** The test slot (D7 testSlotStorage) as the contract requires it: a SaveStorage marked testSlot. */
class TestSlot extends FakeStorage { readonly testSlot = true as const; }

/** Every key (with path) at any depth of a JSON value. */
const keysDeep = (v: unknown, path = ''): string[] => v && typeof v === 'object'
  ? Object.entries(v as Raw).flatMap(([k, x]) => [`${path}${k}`, ...keysDeep(x, `${path}${k}.`)]) : [];

async function main() {
  const saves = TRANSFER_V2_PRESENT ? [...buildASaves(), ...rc120Saves([5])] : [];
  const withShop = (raw: string, ids: string[], ad = 0) => JSON.stringify({ ...JSON.parse(raw), shopReceiptIds: ids, testAdClaimedAt: ad });
  // Identifier-like data at depth, as a future section might carry it.
  const withNested = (raw: string) => JSON.stringify({ ...JSON.parse(raw), zzFuture: { rev: 1, meta: { deviceId: 'synthetic-device', inner: { walletId: 'w', keep: 1 } }, purchaseLedger: ['x'] } });

  await G('A-SAV-40', 'export envelope has exactly the specified fields, a correct sha256 of the save and is <= 400,000 bytes', () => {
    for (const c of saves) {
      const text = tx.buildExport(cur.parseSave(c.raw), META);
      const env = JSON.parse(text) as Raw;
      assert.deepEqual(Object.keys(env).sort(), ENVELOPE_KEYS, `${c.id}: envelope fields`);
      assert.equal(typeof env.save, 'string', `${c.id}: save is carried as text`);
      assert.equal(env.sha256, createHash('sha256').update(env.save, 'utf8').digest('hex'), `${c.id}: sha256 of the content`);
      assert.equal(env.createdAt, META.now); assert.equal(env.appVersion, META.appVersion); assert.equal(env.bundleVariant, META.bundleVariant);
      assert.ok(utf8Bytes(text) <= 400_000, `${c.id}: export ${utf8Bytes(text)} bytes > 400,000`);
      assert.equal(tx.parseExport(text).save, env.save, `${c.id}: parseExport returns the save`);
    }
  });

  await G('A-SAV-41/A-TEK-32', 'the export carries no receipts, ledger, ad claim or identifier-like key at any depth', () => {
    for (const c of saves) {
      const game = cur.parseSave(withNested(withShop(c.raw, ['synthetic-tx-1', `refund_${hex40(1)}=100`], 12345)));
      const env = JSON.parse(tx.buildExport(game, META)) as Raw;
      const s = JSON.parse(env.save) as Raw;
      assert.deepEqual(s.shopReceiptIds, [], `${c.id}: receipts / clawback ledger exported`);
      assert.equal(s.testAdClaimedAt, 0, `${c.id}: ad claim exported`);
      for (const k of keysDeep(s)) {
        const leaf = k.split('.').pop()!;
        assert.ok(!IDENTIFIER.test(leaf) || k === 'shopReceiptIds' || k === 'testAdClaimedAt', `${c.id}: identifier-like key "${k}" exported`);
      }
      assert.equal(s.zzFuture?.meta?.inner?.keep, 1, `${c.id}: harmless nested data is kept`);
      assert.ok(!/synthetic-tx|refund_|synthetic-device/.test(env.save), `${c.id}: an identifier leaked into the export text`);
    }
  });

  await G('A-SAV-40/45', 'a tampered, truncated, foreign or oversized file is rejected with TransferError', () => {
    const env = JSON.parse(tx.buildExport(cur.parseSave(saves[1].raw), META)) as Raw;
    const text = JSON.stringify(env);
    const cases: [string, string][] = [
      ['one byte of the save changed', JSON.stringify({ ...env, save: env.save.replace('"cash":', '"cash": ') })],
      ['sha256 changed', JSON.stringify({ ...env, sha256: '0'.repeat(64) })],
      ['truncated', text.slice(0, -10)],
      ['wrong format', JSON.stringify({ ...env, format: 'something-else' })],
      ['not JSON', 'hello'],
      ['oversized', JSON.stringify({ ...env, padding: 'x'.repeat(tx.EXPORT_MAX_BYTES) })],
    ];
    for (const [label, bad] of cases) assert.throws(() => tx.parseExport(bad), isTransferError, label);
  });

  await G('A-SAV-44', 'import gate is fail-closed: allowed only when build guard, flag and environment are all true', () => {
    for (let bits = 0; bits < 8; bits++) {
      const gate = { buildGuardPassed: !!(bits & 1), importFlag: !!(bits & 2), environmentOk: !!(bits & 4) };
      assert.equal(tx.importAllowed(gate), bits === 7, JSON.stringify(gate));
    }
  });

  await G('A-SAV-44/45', 'closed gate or a storage that is not the test slot: refused, nothing written to slot or device', async () => {
    const text = tx.buildExport(cur.parseSave(saves[0].raw), META);
    for (const gate of [{ ...OPEN, buildGuardPassed: false }, { ...OPEN, importFlag: false }, { ...OPEN, environmentOk: false }]) {
      const slot = new TestSlot([[SAVE_KEY, saves[1].raw]]), device = new FakeStorage([[SAVE_KEY, saves[2].raw]]);
      await assert.rejects(tx.importSave(slot, text, { now: START, gate, deviceStorage: device }), isTransferError, JSON.stringify(gate));
      assert.deepEqual([slot.writes, device.writes], [[], []], 'nothing may be written behind a closed gate');
    }
    // The real (base) storage passed as the slot: refused before anything is read or written.
    const base = new FakeStorage([[SAVE_KEY, saves[1].raw]]);
    await assert.rejects(tx.importSave(base as never, text, { now: START, gate: OPEN, deviceStorage: base }), isTransferError, 'non-test-slot storage');
    assert.deepEqual([base.reads, base.writes], [[], []], 'nothing read or written when the target is not the test slot');
  });

  await G('A-SAV-45', 'import: current slot save backed up first, imported club validated and migrated, cash from the file, device storage untouched', async () => {
    for (const c of saves) {
      const current = saves[0].raw;
      const text = tx.buildExport(cur.parseSave(c.raw), META);
      const slot = new TestSlot([[SAVE_KEY, current]]), device = new FakeStorage([[SAVE_KEY, saves[1].raw]]);
      const r = await tx.importSave(slot, text, { now: START + 5, gate: OPEN, deviceStorage: device });
      assert.ok(r.backupKey && r.backupKey.startsWith(tx.PRE_IMPORT_PREFIX) && slot.data.get(r.backupKey) === current, `${c.id}: current slot save not backed up byte-identical under pre-import`);
      assert.ok(slot.writes.indexOf(r.backupKey!) < slot.writes.lastIndexOf(SAVE_KEY), `${c.id}: backup must be written before the primary`);
      assert.deepEqual(device.writes, [], `${c.id}: the device (base) storage must only be read`);
      const imported = cur.parseSave(slot.data.get(SAVE_KEY)!);
      assert.equal(imported.cash, (JSON.parse(c.raw) as Raw).cash, `${c.id}: cash is the exported club's cash, nothing credited`);
      assert.equal(r.schema.id, api.CURRENT_SCHEMA.id, `${c.id}: imported save migrated to the current schema`);
      assert.equal(api.readSchema(JSON.parse(slot.data.get(SAVE_KEY)!)).id, api.CURRENT_SCHEMA.id, `${c.id}: stored schema`);
    }
  });

  await G('A-SAV-41', 'import keeps the device purchase history (union of slot + device, primary + backup): no purchase or clawback is applied twice', async () => {
    const tx1 = `wp03-tx-${hex40(1).slice(0, 12)}`, tx2 = `wp03-tx-${hex40(2).slice(0, 12)}`, tx3 = `wp03-tx-${hex40(3).slice(0, 12)}`, tx4 = `wp03-tx-${hex40(4).slice(0, 12)}`;
    const clawback = `refund_${hex40(9)}`;
    for (const c of saves) {
      // The exported club itself had purchases on another device: they never travel in the file.
      const text = tx.buildExport(cur.parseSave(withShop(c.raw, [`wp03-tx-file-${hex40(7).slice(0, 8)}`], 5)), META);
      const slot = new TestSlot([[SAVE_KEY, withShop(saves[0].raw, [tx1], 100)], [BACKUP_KEY, withShop(saves[0].raw, [tx2], 200)]]);
      const device = new FakeStorage([[SAVE_KEY, withShop(saves[1].raw, [tx3, `${clawback}=50`], 300)], [BACKUP_KEY, withShop(saves[1].raw, [tx4], 50)]]);
      await tx.importSave(slot, text, { now: START + 5, gate: OPEN, deviceStorage: device });
      const g = cur.parseSave(slot.data.get(SAVE_KEY)!);
      for (const id of [tx1, tx2, tx3, tx4, `${clawback}=50`]) assert.ok(g.shopReceiptIds.includes(id), `${c.id}: device receipt ${id} lost on import`);
      assert.ok(!g.shopReceiptIds.some(id => id.startsWith('wp03-tx-file-')), `${c.id}: a receipt came from the file`);
      assert.equal(g.testAdClaimedAt, 300, `${c.id}: ad claim is the highest found on the device`);
      // The server re-sends unacknowledged credits / clawbacks: none applies again.
      for (const id of [tx1, tx2, tx3, tx4]) assert.equal(applyShopCredit(g, id, PACK, 1000, START + 10)?.cash, g.cash, `${c.id}: ${id} credited twice after import`);
      assert.equal(shopClawbackApplied(g, clawback), 50, `${c.id}: applied clawback forgotten after import`);
      // A genuinely new purchase still credits.
      assert.equal(applyShopCredit(g, `wp03-tx-new-${c.id.length}`, PACK, 1000, START + 10)?.cash, g.cash + 1000, `${c.id}: new purchase must still credit`);
    }
  });

  await G('A-SAV-41/45', 'an unreadable device primary stops the import (history unknown); an unreadable backup does not', async () => {
    const text = tx.buildExport(cur.parseSave(saves[1].raw), META);
    const slot = new TestSlot([[SAVE_KEY, saves[0].raw]]);
    const device = new FakeStorage([[SAVE_KEY, '{"version":2,"cash":']]);
    await assert.rejects(tx.importSave(slot, text, { now: START, gate: OPEN, deviceStorage: device }), isTransferError, 'unreadable device primary');
    assert.deepEqual(slot.writes, [], 'nothing written when the device history cannot be read');
    const slot2 = new TestSlot([[SAVE_KEY, withShop(saves[0].raw, ['wp03-tx-keep'])], [BACKUP_KEY, 'garbage']]);
    await tx.importSave(slot2, text, { now: START, gate: OPEN, deviceStorage: new FakeStorage([[SAVE_KEY, saves[2].raw]]) });
    assert.ok(cur.parseSave(slot2.data.get(SAVE_KEY)!).shopReceiptIds.includes('wp03-tx-keep'), 'import proceeds and keeps the readable history');
  });

  suite.finish();
}
main().catch((error) => { console.error(error); process.exit(1); });
