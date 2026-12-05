// The WP02 save framework as seen through its published contract
// (CLAUDE_REVIEW/impl/kontrakter/wp02-save-api.md, contract version 2), NOT its implementation.
// Imported with 'optional:' (tests/save/optional-module.mjs): before WP02 is in the build the
// modules are empty stubs, WP02_PRESENT is false and contract cases are reported as PENDING.
// Once WP02 is in the build every contract case runs as an ACTIVE test that must pass.
// The API is found by its exports, not by one barrel path: the index AND each contract module
// are imported (each may be a stub), and their exports are merged. Renaming the barrel alone
// therefore cannot hide the framework; if the persistence API is there but the modules are not,
// contract cases FAIL (contractExpectation), they do not go PENDING.
import * as saveIndex from 'optional:../../artifacts/club-empire/game/save/index';
import * as schemaModule from 'optional:../../artifacts/club-empire/game/save/schema';
import * as sectionsModule from 'optional:../../artifacts/club-empire/game/save/sections';
import * as migrationsModule from 'optional:../../artifacts/club-empire/game/save/migrations';
import * as hashModule from 'optional:../../artifacts/club-empire/game/save/hash';
import * as copiesModule from 'optional:../../artifacts/club-empire/game/save/copies';
import * as watermarkModule from 'optional:../../artifacts/club-empire/game/save/watermark';
// v2: transfer is NOT re-exported by the index (test builds only); imported explicitly.
import * as transferModule from 'optional:../../artifacts/club-empire/game/save/transfer';
import * as persistence from '../../artifacts/club-empire/game/savePersistence';
import { contractExpectation, FakeStorage } from './harness';

type Obj = Record<string, unknown>;
export type SchemaMarker = { id: string; n: number; min: number };
export type SchemaDef = SchemaMarker & { sections: Readonly<Record<string, number>> };
export type SectionLoad = { state: 'ok' | 'created'; value: Obj & { rev: number } } | { state: 'newer'; value: null };
export type MigrationStep = { id: string; from: number; to: number; apply<T extends Obj>(save: T): T };
export type BundleVariant = 'test-app' | 'internal' | 'production';
export type ImportGate = { buildGuardPassed: boolean; importFlag: boolean; environmentOk: boolean };

export interface SaveApi {
  SCHEMA_KEY: string;
  SCHEMAS: readonly SchemaDef[];
  RC_SCHEMA: SchemaDef;
  CURRENT_SCHEMA: SchemaDef;
  readSchema(save: unknown): SchemaMarker;
  isTooNewForBuild(marker: SchemaMarker, build?: SchemaDef): boolean;
  SECTIONS: Readonly<Record<string, { name: string; rev: number }>>;
  loadSection<T extends Obj>(save: T, name: string, rev: number): { save: T; load: SectionLoad };
  MIGRATION_STEPS: readonly MigrationStep[];
  migrateSave<T extends Obj>(save: T, target?: SchemaDef, steps?: readonly MigrationStep[]): { save: T; from: SchemaMarker; to: SchemaMarker; applied: string[] };
  saveHash(save: unknown): string;
  // copies (v2)
  COPIES_INDEX_KEY: string;
  clubIdOf(save: unknown): string;
  // copies (v2.1)
  preSchemaContentMatches(key: string, content: string): boolean;
}
export type DeviceShopState = { shopReceiptIds: readonly string[]; testAdClaimedAt: number };
export interface TransferApi {
  EXPORT_MAX_BYTES: number;
  PRE_IMPORT_PREFIX: string;
  buildExport(game: object, meta: { appVersion: string; bundleVariant: BundleVariant; now: number }): string;
  parseExport(text: string): { envelope: Obj & { sha256: string; save: string; schemaVersion: string }; save: string };
  importAllowed(gate: ImportGate): boolean;
  prepareImport(text: string, now: number, device: DeviceShopState): { raw: string; schema: SchemaMarker; stripped: string[] };
  importSave(slot: persistence.SaveStorage & { readonly testSlot: true }, text: string,
    opts: { now: number; gate: ImportGate; deviceStorage: persistence.SaveStorage }): Promise<{ backupKey: string | null; schema: SchemaMarker }>;
}
export interface PersistenceApi {
  PRE_SCHEMA_PREFIX: string;
  MIGRATION_STAGING_KEY: string;
  NewerSaveError: new (...a: never[]) => Error;
  SECTION_QUARANTINE_PREFIX: string;
  loadSave(storage: persistence.SaveStorage, now: number, warn?: (m: string, e: unknown) => void, options?: { framework?: boolean; migrationSteps?: readonly MigrationStep[] }): ReturnType<typeof persistence.loadSave>;
  newClub(now: number, options?: { framework?: boolean }): Obj;
  startNewClub(storage: persistence.SaveStorage, now: number, options?: { framework?: boolean }): Promise<{ game: Obj; preservedKey: string | null }>;
}

const p = persistence as unknown as Partial<PersistenceApi>;
const real = (m: Obj) => (m.__optionalModuleMissing ? {} : m);
const merged: Obj = Object.assign({}, ...[schemaModule, sectionsModule, migrationsModule, hashModule, copiesModule, watermarkModule, saveIndex].map(m => real(m as Obj)));
const fn = (o: Obj, k: string) => typeof o[k] === 'function';
/** The persistence side of the WP02 contract (savePersistence.ts) is there. */
const PERSIST_PRESENT = typeof p.PRE_SCHEMA_PREFIX === 'string' && typeof p.NewerSaveError === 'function';
export const WP02_PRESENT = PERSIST_PRESENT && fn(merged, 'migrateSave') && fn(merged, 'readSchema') && fn(merged, 'loadSection');
export const save = merged as unknown as SaveApi;
/** Contract v2: copies index, unique pre-schema keys, newClub, refuseNewer always on. */
export const WP02_V2_PRESENT = WP02_PRESENT && typeof merged.COPIES_INDEX_KEY === 'string' && typeof p.newClub === 'function';
/** Contract v2.1 (additive): garbage under the save's own pre-schema key is replaced, never blocks migration. */
export const WP02_V21_PRESENT = WP02_V2_PRESENT && fn(merged, 'preSchemaContentMatches');
export const NOT_IN_BUILD_V21 = 'WP02 contract wp02-save-api v2.1 (preSchemaContentMatches) is not in this build yet';
export const TRANSFER_V2_PRESENT = WP02_V2_PRESENT && fn(transferModule as Obj, 'importSave') && fn(transferModule as Obj, 'prepareImport');
export const transfer = transferModule as unknown as TransferApi;

if (process.env.SAVE_EXPECT_WP02 === '1') Object.assign(contractExpectation, { expected: true, why: 'SAVE_EXPECT_WP02=1' });
else if (PERSIST_PRESENT && !(WP02_V2_PRESENT && TRANSFER_V2_PRESENT)) {
  Object.assign(contractExpectation, { expected: true, why: 'savePersistence exports the WP02 API but game/save/* modules were not found' });
}
export const NOT_IN_BUILD_V2 = 'WP02 save framework contract wp02-save-api v2 is not in this build yet';
export const persist = persistence as unknown as PersistenceApi;
export type Watermark = { md: number; season: number; round: number };
export interface WatermarkApi {
  currentWatermark(save: unknown): Watermark;
  validWatermark(value: unknown): value is Watermark;
  compareWatermark(stored: unknown, now: Watermark): 'same' | 'ahead' | 'unknown';
}
/** Contract v1.1 (game/save/watermark.ts). */
export const WATERMARK_PRESENT = fn(merged, 'compareWatermark');
export const watermark = merged as unknown as WatermarkApi;
export const NOT_IN_BUILD = 'WP02 save framework (contract wp02-save-api) is not in this build yet';

/** What a build with the framework switched on writes after one app start on `raw`. */
export async function frameworkWrites(raw: string, now: number): Promise<string> {
  const disk = new FakeStorage([[persistence.SAVE_KEY, raw]]);
  const r = await persist.loadSave(disk, now, undefined, { framework: true });
  if (r.kind !== 'loaded') throw new Error(`framework load returned ${r.kind}`);
  return JSON.stringify(r.game);
}
