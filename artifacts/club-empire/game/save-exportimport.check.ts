// WP03 independent save test: save export/import, test builds only (MASTER-del-A §4.6).
//   A-SAV-40  JSON envelope: format, schemaVersion, appVersion, bundleVariant, createdAt, sha256 of
//             the content, the save; max 400 KB
//   A-SAV-41  never exported: receipts/clawback ledger, ad claim, wallet/user/session identifiers
//   A-TEK-32  the export contains no identifiers
//   A-SAV-44  import only behind the fail-closed gate
//   A-SAV-45  import: checksum, validation, migration via the normal chain, automatic backup of the
//             current save; purchases are never credited from an imported file
// Contract: kontrakter/wp02-save-api.md v1 (game/save/transfer.ts). All cases are contract cases:
// PENDING until WP02 is in the build, then ACTIVE.
import { createHash } from 'node:crypto';
import * as cur from './engine';
import * as curPersist from './savePersistence';
import { buildASaves, rc120Saves } from '../../../tests/save/corpus';
import { assert, FakeStorage, START, Suite, utf8Bytes } from '../../../tests/save/harness';
import { NOT_IN_BUILD, save as api, WP02_PRESENT } from '../../../tests/save/wp02';

type Raw = Record<string, any>;
const suite = new Suite('save-exportimport');
const G = (ids: string, name: string, fn: () => unknown) => suite.gated(ids, name, WP02_PRESENT, NOT_IN_BUILD, fn);
const ENVELOPE_KEYS = ['format', 'formatVersion', 'schemaVersion', 'appVersion', 'bundleVariant', 'createdAt', 'sha256', 'save'].sort();
const IDENTIFIER = /receipt|purchase|entitle|transaction|wallet|revenue.?cat|ad.?free|remove.?ads|subscription|session|token|user.?id|device/i;
const META = { appVersion: '1.3.0-test', bundleVariant: 'test-app' as const, now: START };
const isTransferError = (e: Error) => e.name === 'TransferError';
const OPEN = { buildGuardPassed: true, importFlag: true, environmentOk: true };

async function main() {
  const saves = WP02_PRESENT ? [...buildASaves(), ...rc120Saves([5])] : [];
  // A club with purchases on it: receipts and a clawback ledger entry, plus an ad claim.
  const withPurchases = (raw: string) => JSON.stringify({ ...JSON.parse(raw), shopReceiptIds: ['synthetic-tx-1', 'synthetic-tx-2', 'clawback:synthetic-tx-1=100'], testAdClaimedAt: 12345 });

  await G('A-SAV-40', 'export envelope has exactly the specified fields, a correct sha256 of the save and is <= 400 KB', () => {
    for (const c of saves) {
      const text = api.buildExport(cur.parseSave(c.raw), META);
      const env = JSON.parse(text) as Raw;
      assert.deepEqual(Object.keys(env).sort(), ENVELOPE_KEYS, `${c.id}: envelope fields`);
      assert.equal(typeof env.save, 'string', `${c.id}: save is carried as text`);
      assert.equal(env.sha256, createHash('sha256').update(env.save, 'utf8').digest('hex'), `${c.id}: sha256 of the content`);
      assert.equal(env.createdAt, META.now); assert.equal(env.appVersion, META.appVersion); assert.equal(env.bundleVariant, META.bundleVariant);
      assert.ok(utf8Bytes(text) <= 409_600, `${c.id}: export ${utf8Bytes(text)} bytes > 400 KB`);
      const back = api.parseExport(text);
      assert.equal(back.save, env.save, `${c.id}: parseExport returns the save`);
    }
  });

  await G('A-SAV-41/A-TEK-32', 'the export carries no receipts, ledger, ad claim or identifier-like keys', () => {
    for (const c of saves) {
      const env = JSON.parse(api.buildExport(cur.parseSave(withPurchases(c.raw)), META)) as Raw;
      const s = JSON.parse(env.save) as Raw;
      assert.deepEqual(s.shopReceiptIds, [], `${c.id}: receipts / clawback ledger exported`);
      assert.equal(s.testAdClaimedAt, 0, `${c.id}: ad claim exported`);
      for (const k of Object.keys(s)) assert.ok(!IDENTIFIER.test(k) || k === 'shopReceiptIds' || k === 'testAdClaimedAt', `${c.id}: identifier-like key "${k}" exported`);
      assert.ok(!/synthetic-tx/.test(env.save), `${c.id}: a receipt id leaked into the export text`);
    }
  });

  await G('A-SAV-40/45', 'a tampered, truncated, foreign or oversized file is rejected with TransferError', () => {
    const text = api.buildExport(cur.parseSave(saves[1].raw), META);
    const env = JSON.parse(text) as Raw;
    const cases: [string, string][] = [
      ['one byte of the save changed', JSON.stringify({ ...env, save: env.save.replace('"cash":', '"cash": ') })],
      ['sha256 changed', JSON.stringify({ ...env, sha256: '0'.repeat(64) })],
      ['truncated', text.slice(0, -10)],
      ['wrong format', JSON.stringify({ ...env, format: 'something-else' })],
      ['not JSON', 'hello'],
      ['oversized', JSON.stringify({ ...env, padding: 'x'.repeat(api.EXPORT_MAX_BYTES) })],
    ];
    for (const [label, bad] of cases) assert.throws(() => api.parseExport(bad), isTransferError, label);
  });

  await G('A-SAV-44', 'import gate is fail-closed: allowed only when build guard, flag and environment are all true', () => {
    for (let bits = 0; bits < 8; bits++) {
      const gate = { buildGuardPassed: !!(bits & 1), importFlag: !!(bits & 2), environmentOk: !!(bits & 4) };
      assert.equal(api.importAllowed(gate), bits === 7, JSON.stringify(gate));
    }
  });

  await G('A-SAV-44/45', 'closed gate: import is refused and nothing is written', async () => {
    const text = api.buildExport(cur.parseSave(saves[0].raw), META);
    for (const gate of [{ ...OPEN, buildGuardPassed: false }, { ...OPEN, importFlag: false }, { ...OPEN, environmentOk: false }]) {
      const disk = new FakeStorage([[curPersist.SAVE_KEY, saves[1].raw]]);
      await assert.rejects(api.importSave(disk, text, { now: START, gate }), isTransferError, JSON.stringify(gate));
      assert.deepEqual(disk.writes, [], 'nothing may be written behind a closed gate');
    }
  });

  await G('A-SAV-45', 'import: current save backed up first, imported save validated and migrated, purchases never credited from the file', async () => {
    for (const c of saves) {
      const current = withPurchases(saves[0].raw);
      const text = api.buildExport(cur.parseSave(withPurchases(c.raw)), META);
      const disk = new FakeStorage([[curPersist.SAVE_KEY, current]]);
      const r = await api.importSave(disk, text, { now: START + 5, gate: OPEN });
      assert.ok(r.backupKey && disk.data.get(r.backupKey) === current, `${c.id}: current save not backed up byte-identical`);
      assert.ok(disk.writes.indexOf(r.backupKey!) < disk.writes.lastIndexOf(curPersist.SAVE_KEY), `${c.id}: backup must be written before the primary`);
      const imported = cur.parseSave(disk.data.get(curPersist.SAVE_KEY)!);
      assert.deepEqual(imported.shopReceiptIds, [], `${c.id}: receipts must not come from the file`);
      assert.equal(imported.cash, (JSON.parse(c.raw) as Raw).cash, `${c.id}: cash is the exported club's cash, nothing credited`);
      assert.equal(r.schema.id, api.CURRENT_SCHEMA.id, `${c.id}: imported save migrated to the current schema`);
      assert.equal(api.readSchema(JSON.parse(disk.data.get(curPersist.SAVE_KEY)!)).id, api.CURRENT_SCHEMA.id, `${c.id}: stored schema`);
    }
  });

  suite.finish();
}
main().catch((error) => { console.error(error); process.exit(1); });
