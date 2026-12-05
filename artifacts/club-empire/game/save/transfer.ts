// Save export / import - technical capability for test builds only (Master spec A §4.6,
// A-SAV-40–45). NOT an approved player feature.
//
//  - Export: JSON envelope { format, formatVersion, schemaVersion, appVersion, bundleVariant,
//    createdAt, sha256, save } with the save as text; at most 400 KB. Purchase history, ledger
//    entries and anything that looks like an identifier are left out (A-SAV-41, A-TEK-32).
//  - Import: only when the import gate is fully open (D7-guarded test build + flag + test
//    environment; fail closed). Checksum, validation with the real loader (parseSave),
//    migration through the normal chain, automatic backup of the current save first. Purchases
//    are never credited from a file (only the server credits). No network, no upload.
//  - Transport (iOS share sheet on the player's initiative, A-SAV-42) and the UI are not here;
//    see CLAUDE_REVIEW/impl/kontrakter/wp02-integration.md.
import { parseSave } from '../engine';
import { SAVE_KEY, type SaveStorage } from '../savePersistence';
import { utf8ByteLength } from './budget';
import { sha256Hex } from './hash';
import { migrateSave } from './migrations';
import { CURRENT_SCHEMA, isTooNewForBuild, readSchema, type SchemaMarker } from './schema';

export const EXPORT_FORMAT = 'fci-save-export';
export const EXPORT_FORMAT_VERSION = 1;
/** Whole envelope, UTF-8 (A-SAV-40). */
export const EXPORT_MAX_BYTES = 400 * 1024;
/** Backup of the current save written before an import: `${PRE_IMPORT_PREFIX}${now}`. */
export const PRE_IMPORT_PREFIX = 'club-empire/save/v1:pre-import:';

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
const IDENTIFIER_FIELD = /receipt|purchase|entitle|transaction|wallet|revenue.?cat|ad.?free|remove.?ads|subscription|session|token|user.?id|device|install.?id|advertis|idfa|idfv|email/i;

/**
 * Removes purchases, ledgers and identifiers (A-SAV-41). `shopReceiptIds` holds both store
 * transaction ids and the clawback ledger (`<clawbackId>=<amount>`): it becomes [] so the save
 * still validates, and an imported save can never re-credit or block a purchase - credits only
 * ever come from the server. Pure; returns a new object.
 */
export function stripIdentifiers(save: Record<string, unknown>): { save: Record<string, unknown>; stripped: string[] } {
  const out: Record<string, unknown> = {};
  const stripped: string[] = [];
  for (const [key, value] of Object.entries(save)) {
    if (key === 'shopReceiptIds') {
      if (!Array.isArray(value) || value.length) stripped.push(key);
      out[key] = [];
    } else if (key === 'testAdClaimedAt') {
      if (value !== 0) stripped.push(key);
      out[key] = 0;
    } else if (IDENTIFIER_FIELD.test(key)) stripped.push(key);
    else out[key] = value;
  }
  if (!('shopReceiptIds' in out)) out.shopReceiptIds = [];
  if (!('testAdClaimedAt' in out)) out.testAdClaimedAt = 0;
  return { save: out, stripped };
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
 * validate again. Returns the save text to store.
 */
export function prepareImport(text: string, now: number): { raw: string; schema: SchemaMarker; stripped: string[] } {
  const { save } = parseExport(text);
  let parsed: unknown;
  try { parsed = JSON.parse(save); } catch { throw new TransferError('The exported save is not valid JSON.'); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new TransferError('The exported save is not a club save.');
  if (isTooNewForBuild(readSchema(parsed))) throw new TransferError('This save was made by a newer version of the game.');
  const { save: clean, stripped } = stripIdentifiers(parsed as Record<string, unknown>);
  try {
    const game = parseSave(JSON.stringify(clean));
    const migrated = migrateSave(game as unknown as Record<string, unknown>, CURRENT_SCHEMA).save;
    // An imported save starts "now": no offline payout for the time it spent as a file.
    const stamped = { ...migrated, lastSeen: Math.floor(now), clockDebtSeconds: 0, shopReceiptIds: [], testAdClaimedAt: 0 };
    const raw = JSON.stringify(stamped);
    const final = parseSave(raw);
    return { raw: JSON.stringify(final), schema: readSchema(final), stripped };
  } catch (error) {
    if (error instanceof TransferError) throw error;
    throw new TransferError(`The exported save cannot be loaded: ${error instanceof Error ? error.message : 'invalid save'}`);
  }
}

/**
 * Imports into `storage` (in the app: the D7 test slot storage). Order: gate -> prepareImport ->
 * backup of the current save (read back; if it fails nothing is changed) -> write SAVE_KEY.
 */
export async function importSave(storage: SaveStorage, text: string, opts: { now: number; gate: ImportGate }): Promise<{ backupKey: string | null; schema: SchemaMarker }> {
  if (!importAllowed(opts.gate)) throw new TransferError('Importing a save is only available in test builds.');
  const prepared = prepareImport(text, opts.now);
  const current = await storage.getItem(SAVE_KEY);
  let backupKey: string | null = null;
  if (current !== null && current !== '') {
    backupKey = `${PRE_IMPORT_PREFIX}${Math.floor(opts.now)}`;
    const there = await storage.getItem(backupKey);
    if (there !== null && there !== '' && there !== current) backupKey = `${backupKey}-${sha256Hex(current).slice(0, 8)}`;
    await storage.setItem(backupKey, current);
    if ((await storage.getItem(backupKey)) !== current) throw new TransferError('The current save could not be backed up. Nothing was changed.');
  }
  await storage.setItem(SAVE_KEY, prepared.raw);
  return { backupKey, schema: prepared.schema };
}
