import assert from 'node:assert/strict';
import { createGame, parseSave, type Game } from './engine';
import { BACKUP_KEY, SAVE_KEY, type SaveStorage } from './savePersistence';
import { applyShopClawback, applyShopCredit } from './shopCredit';
import { simulateSeasonsCarry } from './sim';
import { COPIES_INDEX_KEY, migrateSave, sha256Hex } from './save';
import * as barrel from './save';
import {
  buildExport, EXPORT_MAX_BYTES, importAllowed, importGateFromEnv, importSave, mergeDeviceShop, parseExport, prepareImport,
  PRE_IMPORT_PREFIX, stripIdentifiers, TransferError, type ImportGate, type TestSlotStorage,
} from './save/transfer';

// WP02 internal checks of save export / import (test builds only, A-SAV-40–45; review R1, R5, R6, R9).
type Raw = Record<string, unknown>;
const START = 1_700_000_000_000;
class FakeStorage implements SaveStorage {
  data = new Map<string, string>();
  writes: string[] = [];
  fail = new Set<string>();
  async getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null; }
  async setItem(key: string, value: string) {
    if ([...this.fail].some(p => key.startsWith(p))) throw new Error(`disk full (${key})`);
    this.writes.push(key); this.data.set(key, value);
  }
}
/** Same mapping as the D7 testSlotStorage: save keys live under the test namespace. */
const SLOT_PREFIX = 'club-empire/test-slot/v1/slot/';
const slotOf = (base: SaveStorage): TestSlotStorage => {
  const map = (key: string) => {
    if (!key.startsWith('club-empire/save/')) throw new Error(`slot refuses ${key}`);
    return SLOT_PREFIX + key.slice('club-empire/save/'.length);
  };
  return { testSlot: true, getItem: k => base.getItem(map(k)), setItem: (k, v) => base.setItem(map(k), v) };
};
const OPEN: ImportGate = { buildGuardPassed: true, importFlag: true, environmentOk: true };
const META = { appVersion: '1.3.0', bundleVariant: 'test-app' as const, now: START };
const NO_SHOP = { shopReceiptIds: [], testAdClaimedAt: 0 };
const PACK = 'club_empire_cash_small_v1';

async function main() {
  const base = simulateSeasonsCarry(createGame(START), 3).game;
  const withShop = {
    ...(migrateSave(base as unknown as Raw).save),
    shopReceiptIds: ['2000000123456789', 'refund_' + 'c'.repeat(40) + '=500'], testAdClaimedAt: START - 5,
    revenueCatAppUserId: '$RCAnonymousID:abc', walletId: 'w_123', shopSessionToken: 'tok', purchaseLedger: [{ id: 1 }], deviceId: 'd',
    futureData: { keep: 1, inner: { sessionToken: 'tok2', keep: 2 }, list: [{ walletId: 'w2', keep: 3 }], clawbackLedger: [1] },
  } as Raw;

  // 0. R6: transfer is not reachable through the save barrel.
  for (const name of ['buildExport', 'importSave', 'prepareImport', 'EXPORT_FORMAT', 'stripIdentifiers']) assert.ok(!(name in barrel), `barrel exports ${name}`);

  // 1. Export: envelope fields, checksum, identifiers stripped at every level (R9), game keys kept.
  const text = buildExport(withShop, META);
  const env = JSON.parse(text) as Raw;
  assert.deepEqual(Object.keys(env), ['format', 'formatVersion', 'schemaVersion', 'appVersion', 'bundleVariant', 'createdAt', 'sha256', 'save']);
  assert.equal(env.format, 'fci-save-export'); assert.equal(env.schemaVersion, 'TF1'); assert.equal(env.createdAt, START);
  assert.equal(env.sha256, sha256Hex(env.save as string));
  for (const secret of ['2000000123456789', 'refund_', '$RCAnonymousID', 'w_123', '"tok"', 'tok2', 'w2', 'purchaseLedger', 'deviceId', 'clawbackLedger', 'sessionToken', 'walletId']) {
    assert.ok(!text.includes(secret), `export leaks ${secret}`);
  }
  const exported = JSON.parse(env.save as string) as Raw;
  assert.deepEqual(exported.shopReceiptIds, []); assert.equal(exported.testAdClaimedAt, 0);
  assert.deepEqual(exported.futureData, { keep: 1, inner: { keep: 2 }, list: [{ keep: 3 }] }, 'nested non-identifiers kept');
  assert.deepEqual(Object.keys(exported), [...Object.keys(migrateSave(base as unknown as Raw).save), 'futureData'], 'all game keys (incl. sch/clk) kept');
  assert.deepEqual(stripIdentifiers(withShop).stripped.sort(), ['deviceId', 'futureData.clawbackLedger', 'futureData.inner.sessionToken', 'futureData.list[0].walletId',
    'purchaseLedger', 'revenueCatAppUserId', 'shopReceiptIds', 'shopSessionToken', 'testAdClaimedAt', 'walletId']);
  const plain = parseSave(JSON.stringify(base));
  assert.deepEqual(stripIdentifiers(plain as unknown as Raw).stripped, [], 'a normal save has no identifiers anywhere');
  assert.equal(EXPORT_MAX_BYTES, 400_000);
  assert.throws(() => buildExport({ blob: 'x'.repeat(EXPORT_MAX_BYTES) }, META), TransferError);
  assert.throws(() => buildExport(withShop, { ...META, bundleVariant: 'store' as never }), TransferError);

  // 2. parseExport: tampering, wrong format and size are refused.
  assert.equal(parseExport(text).save, env.save);
  const tampered = JSON.stringify({ ...env, save: (env.save as string).replace('"cash":', '"cash":9e9,"x":') });
  for (const bad of [tampered, '', 'nope', '[]', JSON.stringify({ ...env, format: 'x' }), JSON.stringify({ ...env, formatVersion: 2 }),
    JSON.stringify({ ...env, sha256: undefined }), JSON.stringify({ ...env, bundleVariant: 'x' }), 'x'.repeat(EXPORT_MAX_BYTES + 1)]) {
    assert.throws(() => parseExport(bad), TransferError, bad.slice(0, 40));
  }

  // 3. Gate: fail closed.
  assert.equal(importAllowed(OPEN), true);
  for (const k of Object.keys(OPEN) as (keyof ImportGate)[]) assert.equal(importAllowed({ ...OPEN, [k]: false }), false, k);
  assert.equal(importAllowed({ ...OPEN, importFlag: 'true' as never }), false);
  assert.equal(importAllowed(null), false);
  assert.deepEqual(importGateFromEnv({}), { buildGuardPassed: false, importFlag: false, environmentOk: false });
  assert.deepEqual(importGateFromEnv({ EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD: 'passed', EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT: 'true' }, true), OPEN);
  assert.equal(importAllowed(importGateFromEnv(undefined, true)), false, 'no env in this process: closed');

  // 4. prepareImport: validated, migrated, clock re-stamped, device purchase history taken over.
  const device = { shopReceiptIds: ['dev-1', 'refund_' + 'd'.repeat(40) + '=3'], testAdClaimedAt: START - 1 };
  const prepared = prepareImport(text, START + 99_000, device);
  const g = parseSave(prepared.raw) as Game & Raw;
  assert.equal(prepared.schema.id, 'TF1'); assert.deepEqual(g.clk, { rev: 1 });
  assert.deepEqual(g.shopReceiptIds, device.shopReceiptIds, 'receipts = device history, never emptied');
  assert.equal(g.testAdClaimedAt, START - 1);
  assert.equal(g.lastSeen, START + 99_000); assert.equal(g.clockDebtSeconds, 0);
  assert.equal(g.cash, base.cash, 'cash as exported');
  assert.throws(() => prepareImport(text, START, undefined as never), TransferError, 'device history is required');
  // Receipt ids in the file itself (hand-built envelope) are merged, never dropped.
  const withIds = { ...JSON.parse(env.save as string), shopReceiptIds: ['file-1', 'dev-1'] };
  const idsText = JSON.stringify({ ...env, save: JSON.stringify(withIds), sha256: sha256Hex(JSON.stringify(withIds)) });
  assert.deepEqual(parseSave(prepareImport(idsText, START, device).raw).shopReceiptIds, ['dev-1', device.shopReceiptIds[1], 'file-1']);
  assert.deepEqual(mergeDeviceShop(null, { shopReceiptIds: ['a', '', 'a', 'b'], testAdClaimedAt: 4 }, { shopReceiptIds: ['c'], testAdClaimedAt: 2 }),
    { shopReceiptIds: ['a', 'b', 'c'], testAdClaimedAt: 4 });
  // An RC 1.2.0 save exported by an old-schema build is migrated by the normal chain.
  const rcExport = buildExport(base, META);
  assert.equal(JSON.parse(rcExport).schemaVersion, 'RC1.2.0');
  assert.equal(prepareImport(rcExport, START, NO_SHOP).schema.id, 'TF1');
  // Invalid game data and newer schemas are refused.
  const invalid = { ...JSON.parse(env.save as string), cash: 'lots' };
  const invalidText = JSON.stringify({ ...env, save: JSON.stringify(invalid), sha256: sha256Hex(JSON.stringify(invalid)) });
  assert.throws(() => prepareImport(invalidText, START, NO_SHOP), (e: Error) => e instanceof TransferError && /cannot be loaded/.test(e.message));
  const newer = { ...JSON.parse(env.save as string), sch: { id: 'TF9', n: 9, min: 9 } };
  assert.throws(() => prepareImport(JSON.stringify({ ...env, save: JSON.stringify(newer), sha256: sha256Hex(JSON.stringify(newer)) }), START, NO_SHOP), /newer version/);

  // 5. R1: an unacknowledged credit / clawback that the server re-sends after an import is not
  //    applied twice. (With emptied receipts - the old behaviour - it was: 1099 -> 1599, 9700 -> 9400.)
  {
    const g0 = { ...parseSave(JSON.stringify(base)), cash: 599 } as Game;
    const credited = applyShopCredit(g0, 'tx-unacked', PACK, 500, START)!;
    assert.equal(credited.cash, 1099);
    const clawId = 'refund_' + 'e'.repeat(40);
    const clawed = applyShopClawback({ ...credited, cash: 10_000 }, clawId, PACK, 300)!;
    assert.equal(clawed.cash, 9700);
    for (const [label, current, resend, expected, oldBehaviour] of [
      ['credit', credited, (x: Game) => applyShopCredit(x, 'tx-unacked', PACK, 500, START)!, 1099, 1599],
      ['clawback', clawed, (x: Game) => applyShopClawback(x, clawId, PACK, 300)!, 9700, 9400],
    ] as [string, Game, (x: Game) => Game, number, number][]) {
      const exportText = buildExport(current, META);
      // Reproduce the bug the old import had (receipts emptied):
      assert.equal(resend(parseSave(prepareImport(exportText, START, NO_SHOP).raw)).cash, oldBehaviour, `${label}: old behaviour reproduced`);
      // Fixed: import into the D7 slot on the device that holds the current save.
      const disk = new FakeStorage(); disk.data.set(SAVE_KEY, JSON.stringify(current));
      await importSave(slotOf(disk), exportText, { now: START + 1, gate: OPEN, deviceStorage: disk });
      const imported = parseSave(disk.data.get(SLOT_PREFIX + 'v1')!);
      assert.equal(imported.cash, expected, `${label}: imported cash`);
      assert.equal(resend(imported).cash, expected, `${label}: re-sent ${label} is not applied twice`);
      assert.equal(disk.data.get(SAVE_KEY), JSON.stringify(current), `${label}: production save untouched`);
      // Same when the current save is already in the slot (a second import).
      const disk2 = new FakeStorage(); disk2.data.set(SLOT_PREFIX + 'v1', JSON.stringify(current));
      await importSave(slotOf(disk2), exportText, { now: START + 1, gate: OPEN, deviceStorage: disk2 });
      assert.equal(resend(parseSave(disk2.data.get(SLOT_PREFIX + 'v1')!)).cash, expected, `${label}: slot save history kept`);
      // And when only the backup still holds it.
      const disk3 = new FakeStorage(); disk3.data.set(BACKUP_KEY, JSON.stringify(current));
      await importSave(slotOf(disk3), exportText, { now: START + 1, gate: OPEN, deviceStorage: disk3 });
      assert.equal(resend(parseSave(disk3.data.get(SLOT_PREFIX + 'v1')!)).cash, expected, `${label}: backup history kept`);
    }
  }

  // 6. importSave: gate and slot first (R5: nothing read or written otherwise), backup before
  //    the write (verified), old pre-import copies pruned to the newest 2.
  {
    const disk = new FakeStorage(); disk.data.set(SLOT_PREFIX + 'v1', JSON.stringify(base));
    const slot = slotOf(disk);
    await assert.rejects(importSave(slot, text, { now: START, gate: { ...OPEN, environmentOk: false }, deviceStorage: disk }), TransferError);
    await assert.rejects(importSave(disk as unknown as TestSlotStorage, text, { now: START, gate: OPEN, deviceStorage: disk }), /test save slot/);
    await assert.rejects(importSave({ ...slot, testSlot: 'yes' } as unknown as TestSlotStorage, text, { now: START, gate: OPEN, deviceStorage: disk }), /test save slot/);
    await assert.rejects(importSave(slot, text, { now: START, gate: OPEN } as never), /purchase history/);
    assert.equal(disk.writes.length, 0, 'refusals write nothing');
    const r = await importSave(slot, text, { now: START, gate: OPEN, deviceStorage: disk });
    assert.equal(r.backupKey, `${PRE_IMPORT_PREFIX}${START}`);
    assert.ok(disk.writes.every(k => k.startsWith(SLOT_PREFIX)), `only slot keys written: ${disk.writes}`);
    assert.equal(disk.data.get(SLOT_PREFIX + `v1:pre-import:${START}`), JSON.stringify(base));
    assert.ok(disk.writes.indexOf(SLOT_PREFIX + `v1:pre-import:${START}`) < disk.writes.indexOf(SLOT_PREFIX + 'v1'), 'backup before write');
    // A second import in the same millisecond never overwrites the first backup.
    const r2 = await importSave(slot, text, { now: START, gate: OPEN, deviceStorage: disk });
    assert.notEqual(r2.backupKey, r.backupKey);
    assert.equal(disk.data.get(SLOT_PREFIX + `v1:pre-import:${START}`), JSON.stringify(base));
    // R11: after 4 imports only the 2 newest pre-import copies remain.
    await importSave(slot, text, { now: START + 10, gate: OPEN, deviceStorage: disk });
    await importSave(slot, text, { now: START + 20, gate: OPEN, deviceStorage: disk });
    const index = JSON.parse(disk.data.get(SLOT_PREFIX + COPIES_INDEX_KEY.slice('club-empire/save/'.length))!);
    assert.deepEqual(index.preImport, [`${PRE_IMPORT_PREFIX}${START + 10}`, `${PRE_IMPORT_PREFIX}${START + 20}`]);
    assert.equal(disk.data.get(SLOT_PREFIX + `v1:pre-import:${START}`), '', 'oldest copy deleted');
    // A current save whose purchase history cannot be read stops the import.
    const bad = new FakeStorage(); bad.data.set(SAVE_KEY, '{broken');
    await assert.rejects(importSave(slotOf(bad), text, { now: START, gate: OPEN, deviceStorage: bad }), /purchase history/);
    assert.deepEqual(bad.writes, []);
    // Backup failure: nothing changed.
    const f = new FakeStorage(); f.data.set(SLOT_PREFIX + 'v1', JSON.stringify(base)); f.fail.add(SLOT_PREFIX + 'v1:pre-import:');
    await assert.rejects(importSave(slotOf(f), text, { now: START, gate: OPEN, deviceStorage: f }));
    assert.equal(f.data.get(SLOT_PREFIX + 'v1'), JSON.stringify(base));
    // No current save: no backup needed.
    const e = new FakeStorage();
    assert.equal((await importSave(slotOf(e), text, { now: START, gate: OPEN, deviceStorage: e })).backupKey, null);
  }

  console.log('Save export/import checks passed: envelope + sha256, identifiers stripped at every level, tamper/size refused, fail-closed gate, slot-only import, device purchase history kept (no double credit/clawback), backup + pruning.');
}

main().catch((error) => { console.error(error); process.exit(1); });
