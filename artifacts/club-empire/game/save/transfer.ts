// Save export / import - technical capability for test builds only (Master spec A §4.6,
// A-SAV-40–45). NOT an approved player feature.
//
//  - Export: JSON envelope { format, formatVersion, schemaVersion, appVersion, bundleVariant,
//    createdAt, sha256, save } with the save as text; at most 400 KB. Purchase history, ledger
//    entries and anything that looks like an identifier are left out (A-SAV-41, A-TEK-32).
//  - Import: only when the import gate is fully open (D7-guarded test build + flag + test
//    environment; fail closed) and only into the D7 test-slot storage (R5). Checksum, validation
//    with the real loader (parseSave), migration through the normal chain, automatic backup of
//    the current save first. Purchases are never credited from a file (only the server credits),
//    and the imported save takes over the device's purchase history (R1): shopReceiptIds (store
//    transaction ids and applied clawback ids) are the union of the current save(s) on the device
//    and the file - never emptied - so a credit or clawback the server re-sends because it was
//    not yet acknowledged is recognised and not applied twice. No network, no upload.
//  - This module is not re-exported by game/save/index.ts: import it explicitly, behind the D7
//    build-time gate, so it is never in a production bundle (R6).
//  - Transport (iOS share sheet on the player's initiative, A-SAV-42) and the UI are not here;
//    see CLAUDE_REVIEW/impl/kontrakter/wp02-integration.md.
import { parseSave } from '../engine';
import { BACKUP_KEY, SAVE_KEY, type SaveStorage } from '../savePersistence';
import { utf8ByteLength } from './budget';
import { PRE_IMPORT_PREFIX, recordCopy } from './copies';
import { sha256Hex } from './hash';
import { migrateSave } from './migrations';
import { CURRENT_SCHEMA, isTooNewForBuild, readSchema, type SchemaMarker } from './schema';

export const EXPORT_FORMAT = 'fci-save-export';
export const EXPORT_FORMAT_VERSION = 1;
/** Whole envelope, UTF-8 (A-SAV-40; 400 KB = 400 000 bytes, = TUNING save.maxBytes). */
export const EXPORT_MAX_BYTES = 400_000;
/** Backup of the current save written before an import (see game/save/copies.ts). */
export { PRE_IMPORT_PREFIX };

/** The D7 test-slot storage (testSlotStorage of the D7 test-save module): maps every save key into the test
 *  namespace and can never reach a production key. The only storage importSave writes to. */
export type TestSlotStorage = SaveStorage & { readonly testSlot: true };

export type BundleVariant = 'test-app' | 'internal' | 'production';
const VARIANTS: readonly BundleVariant[] = ['test-app', 'internal', 'production'];

export type ExportEnvelope = {
  format: typeof EXPORT_FORMAT;
  formatVersion: typeof EXPORT_FORMAT_VERSION;
  schemaVersion: string;
  appVersion: string;
  bundleVariant: BundleVariant;
  createdAt: number;
  /** SHA-256 (hex) of `save` (UTF-8). */
  sha256: string;
  /** The save as JSON text. */
  save: string;
};

export class TransferError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TransferError';
  }
}

/** Top-level keys that may hold purchases, ledgers or identifiers. `shopReceiptIds` and
 *  `testAdClaimedAt` are required by parseSave and are reset instead of removed. */
const IDENTIFIER_FIELD = /receipt|purchase|entitle|transaction|wallet|revenue.?cat|ad.?free|remove.?ads|subscription|session|token|user.?id|device|install.?id|advertis|idfa|idfv|email|ledger|clawback/i;

/**
 * Removes purchases, ledgers and identifiers at every nesting level (A-SAV-41, R9). At the top
 * level `shopReceiptIds` (store transaction ids + clawback ledger `<clawbackId>=<amount>`) becomes
 * [] and `testAdClaimedAt` 0 so the save still validates; an import restores them from the device
 * (mergeDeviceShop). Pure; returns new objects. `stripped` lists dotted paths.
 */
export function stripIdentifiers(save: Record<string, unknown>): { save: Record<string, unknown>; stripped: string[] } {
  const stripped: string[] = [];
  const walk = (v: unknown, path: string): unknown => {
    if (Array.isArray(v)) return v.map((x, i) => walk(x, `${path}[${i}]`));
    if (!v || typeof v !== 'object') return v;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(v)) {
      const p = path ? `${path}.${key}` : key;
      if (IDENTIFIER_FIELD.test(key)) { stripped.push(p); continue; }
      out[key] = walk(value, p);
    }
    return out;
  };
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(save)) {
    if (key === 'shopReceiptIds') {
      if (!Array.isArray(value) || value.length) stripped.push(key);
      out[key] = [];
    } else if (key === 'testAdClaimedAt') {
      if (value !== 0) stripped.push(key);
      out[key] = 0;
    } else if (IDENTIFIER_FIELD.test(key)) stripped.push(key);
    else out[key] = walk(value, key);
  }
  if (!('shopReceiptIds' in out)) out.shopReceiptIds = [];
  if (!('testAdClaimedAt' in out)) out.testAdClaimedAt = 0;
  return { save: out, stripped };
}

/** Purchase state an imported save must carry over from the device (R1). */
export type DeviceShopState = { shopReceiptIds: readonly string[]; testAdClaimedAt: number };

const validReceipt = (id: unknown): id is string => typeof id === 'string' && id.length > 0 && id.length <= 255;

/** Shop state of a stored save text; null when there is none; throws when it cannot be read. */
export function shopStateOf(raw: string | null): DeviceShopState | null {
  if (raw === null || raw === '') return null;
  const o = JSON.parse(raw) as Record<string, unknown>;
  if (!o || typeof o !== 'object' || !Array.isArray(o.shopReceiptIds)) throw new Error('The save has no readable purchase history.');
  const at = typeof o.testAdClaimedAt === 'number' && Number.isSafeInteger(o.testAdClaimedAt) && o.testAdClaimedAt >= 0 ? o.testAdClaimedAt : 0;
  return { shopReceiptIds: o.shopReceiptIds.filter(validReceipt), testAdClaimedAt: at };
}

/** Union of receipt ids (first-seen order) and the latest ad claim. Never empties anything. */
export function mergeDeviceShop(...states: (DeviceShopState | null)[]): DeviceShopState {
  const ids: string[] = [];
  const seen = new Set<string>();
  let at = 0;
  for (const s of states) {
    if (!s) continue;
    for (const id of s.shopReceiptIds) if (validReceipt(id) && !seen.has(id)) { seen.add(id); ids.push(id); }
    at = Math.max(at, s.testAdClaimedAt);
  }
  return { shopReceiptIds: ids, testAdClaimedAt: at };
}

/** Builds the export envelope (text). Throws TransferError when the result exceeds 400 KB. */
export function buildExport(game: object, meta: { appVersion: string; bundleVariant: BundleVariant; now: number }): string {
  if (!game || typeof game !== 'object' || Array.isArray(game)) throw new TransferError('There is no save to export.');
  if (!VARIANTS.includes(meta.bundleVariant)) throw new TransferError('Unknown bundle variant.');
  const { save } = stripIdentifiers(game as Record<string, unknown>);
  const text = JSON.stringify(save);
  const envelope: ExportEnvelope = {
    format: EXPORT_FORMAT,
    formatVersion: EXPORT_FORMAT_VERSION,
    schemaVersion: readSchema(save).id,
    appVersion: String(meta.appVersion).slice(0, 32),
    bundleVariant: meta.bundleVariant,
    createdAt: Math.floor(meta.now),
    sha256: sha256Hex(text),
    save: text,
  };
  const out = JSON.stringify(envelope);
  if (utf8ByteLength(out) > EXPORT_MAX_BYTES) throw new TransferError('This save is too large to export (over 400 KB).');
  return out;
}

/** Reads and verifies an export envelope (format, size, checksum). Does not validate the save. */
export function parseExport(text: string): { envelope: ExportEnvelope; save: string } {
  if (typeof text !== 'string' || !text.trim()) throw new TransferError('The file is empty.');
  if (utf8ByteLength(text) > EXPORT_MAX_BYTES) throw new TransferError('The file is too large (over 400 KB).');
  let e: Record<string, unknown>;
  try {
    e = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new TransferError('The file is not valid JSON.');
  }
  if (!e || typeof e !== 'object' || Array.isArray(e) || e.format !== EXPORT_FORMAT) throw new TransferError('This is not a Football Club Inc save export.');
  if (e.formatVersion !== EXPORT_FORMAT_VERSION) throw new TransferError('This export format version is not supported.');
  if (typeof e.save !== 'string' || typeof e.sha256 !== 'string' || typeof e.schemaVersion !== 'string'
    || typeof e.appVersion !== 'string' || !VARIANTS.includes(e.bundleVariant as BundleVariant)
    || typeof e.createdAt !== 'number' || !Number.isFinite(e.createdAt)) throw new TransferError('The export is incomplete.');
  if (sha256Hex(e.save) !== e.sha256.toLowerCase()) throw new TransferError('The export checksum does not match; the file was changed or damaged.');
  return { envelope: e as unknown as ExportEnvelope, save: e.save };
}

export type ImportGate = {
  /** EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD === 'passed' (set only by testSaveBuildPolicy.js, D7). */
  buildGuardPassed: boolean;
  /** EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT === 'true'. */
  importFlag: boolean;
  /** Runtime check passed: non-production API host and a sandbox (TestFlight) install. */
  environmentOk: boolean;
};

/**
 * Gate from build-time env values. Without `env` the literal `process.env.EXPO_PUBLIC_*` reads are
 * used, which babel-preset-expo inlines at build time (a production bundle gets constant false).
 * `environmentOk` must come from the runtime check (currentTestEnvironment() of the D7 test-save runtime).
 */
export function importGateFromEnv(env?: Record<string, string | undefined>, environmentOk = false): ImportGate {
  const guard = env ? env.EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD : process.env.EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD;
  const flag = env ? env.EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT : process.env.EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT;
  return { buildGuardPassed: guard === 'passed', importFlag: flag === 'true', environmentOk: environmentOk === true };
}

/** Fail closed: every part must be exactly true (A-SAV-44). */
export function importAllowed(gate: ImportGate | null | undefined): boolean {
  return !!gate && gate.buildGuardPassed === true && gate.importFlag === true && gate.environmentOk === true;
}

/**
 * Pure part of an import: verify, strip, validate with parseSave, migrate with the normal chain,
 * take over the device's purchase history (union with any receipt ids in the file), validate
 * again. Returns the save text to store.
 */
export function prepareImport(text: string, now: number, device: DeviceShopState): { raw: string; schema: SchemaMarker; stripped: string[] } {
  if (!device || !Array.isArray(device.shopReceiptIds)) throw new TransferError('The device purchase history is required for an import.');
  const { save } = parseExport(text);
  let parsed: unknown;
  try { parsed = JSON.parse(save); } catch { throw new TransferError('The exported save is not valid JSON.'); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new TransferError('The exported save is not a club save.');
  if (isTooNewForBuild(readSchema(parsed))) throw new TransferError('This save was made by a newer version of the game.');
  const fileShop = (() => { try { return shopStateOf(save); } catch { return null; } })();
  const shop = mergeDeviceShop(device, fileShop && { ...fileShop, testAdClaimedAt: 0 });
  const { save: clean, stripped } = stripIdentifiers(parsed as Record<string, unknown>);
  try {
    const game = parseSave(JSON.stringify(clean));
    const migrated = migrateSave(game as unknown as Record<string, unknown>, CURRENT_SCHEMA).save;
    // An imported save starts "now": no offline payout for the time it spent as a file.
    const stamped = { ...migrated, lastSeen: Math.floor(now), clockDebtSeconds: 0, shopReceiptIds: [...shop.shopReceiptIds], testAdClaimedAt: shop.testAdClaimedAt };
    const raw = JSON.stringify(stamped);
    const final = parseSave(raw);
    return { raw: JSON.stringify(final), schema: readSchema(final), stripped };
  } catch (error) {
    if (error instanceof TransferError) throw error;
    throw new TransferError(`The exported save cannot be loaded: ${error instanceof Error ? error.message : 'invalid save'}`);
  }
}

/**
 * Imports into the D7 test slot. Order: gate -> slot check (R5) -> device purchase history from
 * the slot's save and backup and, read-only, `deviceStorage`'s (the base/production storage; required) -> pure
 * prepareImport -> backup of the slot's current save (read back; if it fails nothing is changed)
 * -> write the slot's SAVE_KEY -> prune old pre-import copies (newest 2 kept). A current save
 * whose purchase history cannot be read stops the import.
 */
export async function importSave(slot: TestSlotStorage, text: string, opts: { now: number; gate: ImportGate; deviceStorage: SaveStorage }): Promise<{ backupKey: string | null; schema: SchemaMarker }> {
  if (!importAllowed(opts.gate)) throw new TransferError('Importing a save is only available in test builds.');
  if (!slot || (slot as { testSlot?: unknown }).testSlot !== true) throw new TransferError('A save can only be imported into the test save slot.');
  const current = await slot.getItem(SAVE_KEY);
  let device: DeviceShopState;
  try {
    if (!opts.deviceStorage || typeof opts.deviceStorage.getItem !== 'function') throw new Error('no device storage given');
    const primary = [shopStateOf(current), shopStateOf(await opts.deviceStorage.getItem(SAVE_KEY))];
    const backups: (DeviceShopState | null)[] = [];
    for (const store of [slot, opts.deviceStorage]) {
      try { backups.push(shopStateOf(await store.getItem(BACKUP_KEY))); } catch { /* an unreadable backup adds nothing */ }
    }
    device = mergeDeviceShop(...primary, ...backups);
  } catch (error) {
    throw new TransferError(`The current save's purchase history cannot be read, so nothing was imported (${error instanceof Error ? error.message : 'unreadable'}).`);
  }
  const prepared = prepareImport(text, opts.now, device);
  let backupKey: string | null = null;
  if (current !== null && current !== '') {
    backupKey = `${PRE_IMPORT_PREFIX}${Math.floor(opts.now)}`;
    const there = await slot.getItem(backupKey);
    if (there !== null && there !== '' && there !== current) backupKey = `${backupKey}-${sha256Hex(current).slice(0, 8)}`;
    await slot.setItem(backupKey, current);
    if ((await slot.getItem(backupKey)) !== current) throw new TransferError('The current save could not be backed up. Nothing was changed.');
  }
  await slot.setItem(SAVE_KEY, prepared.raw);
  if (backupKey) {
    try { await recordCopy(slot, 'preImport', backupKey); } catch { /* clean-up is best effort */ }
  }
  return { backupKey, schema: prepared.schema };
}
