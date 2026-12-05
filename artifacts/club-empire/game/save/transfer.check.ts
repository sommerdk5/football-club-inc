// @ts-nocheck -- Node-only check (node:assert, Buffer); like game/*.check.ts it is excluded from the app typecheck (tsconfig "exclude").
import assert from 'node:assert/strict';
import { createGame, parseSave, type Game } from '../engine';
import { SAVE_KEY, type SaveStorage } from '../savePersistence';
import { simulateSeasonsCarry } from '../sim';
import {
  buildExport, EXPORT_MAX_BYTES, importAllowed, importGateFromEnv, importSave, parseExport, prepareImport, PRE_IMPORT_PREFIX,
  migrateSave, sha256Hex, stripIdentifiers, TransferError, type ImportGate,
} from './index';

// WP02 internal checks of save export / import (test builds only, A-SAV-40–45).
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
const OPEN: ImportGate = { buildGuardPassed: true, importFlag: true, environmentOk: true };
const META = { appVersion: '1.3.0', bundleVariant: 'test-app' as const, now: START };

async function main() {
  const base = simulateSeasonsCarry(createGame(START), 3).game;
  const withShop = {
    ...(migrateSave(base as unknown as Raw).save),
    shopReceiptIds: ['2000000123456789', 'clawback-abc=500'], testAdClaimedAt: START - 5,
    revenueCatAppUserId: '$RCAnonymousID:abc', walletId: 'w_123', shopSessionToken: 'tok', purchaseLedger: [{ id: 1 }], deviceId: 'd',
  } as Raw;

  // 1. Export: envelope fields, checksum, identifiers stripped, every game key kept.
  const text = buildExport(withShop, META);
  const env = JSON.parse(text) as Raw;
  assert.deepEqual(Object.keys(env), ['format', 'formatVersion', 'schemaVersion', 'appVersion', 'bundleVariant', 'createdAt', 'sha256', 'save']);
  assert.equal(env.format, 'fci-save-export'); assert.equal(env.schemaVersion, 'TF1'); assert.equal(env.createdAt, START);
  assert.equal(env.sha256, sha256Hex(env.save as string));
  for (const secret of ['2000000123456789', 'clawback-abc', '$RCAnonymousID', 'w_123', '"tok"', 'purchaseLedger', 'deviceId']) {
    assert.ok(!text.includes(secret), `export leaks ${secret}`);
  }
  const exported = JSON.parse(env.save as string) as Raw;
  assert.deepEqual(exported.shopReceiptIds, []); assert.equal(exported.testAdClaimedAt, 0);
  assert.deepEqual(Object.keys(exported), Object.keys(migrateSave(base as unknown as Raw).save), 'all game keys (incl. sch/clk) kept');
  assert.deepEqual(stripIdentifiers(withShop).stripped.sort(),
    ['deviceId', 'purchaseLedger', 'revenueCatAppUserId', 'shopReceiptIds', 'shopSessionToken', 'testAdClaimedAt', 'walletId']);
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

  // 4. prepareImport: validated with parseSave, migrated, clock re-stamped, purchases empty.
  const prepared = prepareImport(text, START + 99_000);
  const g = parseSave(prepared.raw) as Game & Raw;
  assert.equal(prepared.schema.id, 'TF1'); assert.deepEqual(g.clk, { rev: 1 });
  assert.deepEqual(g.shopReceiptIds, []); assert.equal(g.testAdClaimedAt, 0);
  assert.equal(g.lastSeen, START + 99_000); assert.equal(g.clockDebtSeconds, 0);
  assert.equal(g.cash, base.cash, 'cash as exported');
  // An RC 1.2.0 save exported by an old-schema build is migrated by the normal chain.
  const rcExport = buildExport(base, META);
  assert.equal(JSON.parse(rcExport).schemaVersion, 'RC1.2.0');
  assert.equal(prepareImport(rcExport, START).schema.id, 'TF1');
  // Invalid game data and newer schemas are refused.
  const invalid = { ...JSON.parse(env.save as string), cash: 'lots' };
  const invalidText = JSON.stringify({ ...env, save: JSON.stringify(invalid), sha256: sha256Hex(JSON.stringify(invalid)) });
  assert.throws(() => prepareImport(invalidText, START), (e: Error) => e instanceof TransferError && /cannot be loaded/.test(e.message));
  const newer = { ...JSON.parse(env.save as string), sch: { id: 'TF9', n: 9, min: 9 } };
  assert.throws(() => prepareImport(JSON.stringify({ ...env, save: JSON.stringify(newer), sha256: sha256Hex(JSON.stringify(newer)) }), START), /newer version/);

  // 5. importSave: gate first (nothing read or written), backup before the write, verified.
  {
    const s = new FakeStorage(); s.data.set(SAVE_KEY, 'current-save');
    await assert.rejects(importSave(s, text, { now: START, gate: { ...OPEN, environmentOk: false } }), TransferError);
    assert.deepEqual(s.writes, []);
    const r = await importSave(s, text, { now: START, gate: OPEN });
    assert.equal(r.backupKey, `${PRE_IMPORT_PREFIX}${START}`);
    assert.deepEqual(s.writes, [r.backupKey, SAVE_KEY]);
    assert.equal(s.data.get(r.backupKey!), 'current-save');
    parseSave(s.data.get(SAVE_KEY)!);
    // A second import in the same millisecond never overwrites the first backup.
    const r2 = await importSave(s, text, { now: START, gate: OPEN });
    assert.notEqual(r2.backupKey, r.backupKey);
    assert.equal(s.data.get(r.backupKey!), 'current-save');
    // Backup failure: nothing changed.
    const f = new FakeStorage(); f.data.set(SAVE_KEY, 'keep-me'); f.fail.add(PRE_IMPORT_PREFIX);
    await assert.rejects(importSave(f, text, { now: START, gate: OPEN }));
    assert.equal(f.data.get(SAVE_KEY), 'keep-me');
    // No current save: no backup needed.
    const e = new FakeStorage();
    assert.equal((await importSave(e, text, { now: START, gate: OPEN })).backupKey, null);
  }

  console.log('Save export/import checks passed: envelope + sha256, identifiers stripped, tamper/size refused, fail-closed gate, import validated + migrated + backed up.');
}

main().catch((error) => { console.error(error); process.exit(1); });
