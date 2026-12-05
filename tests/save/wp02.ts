// The WP02 save framework as seen through its published contract
// (CLAUDE_REVIEW/impl/kontrakter/wp02-save-api.md, contract version 1.1), NOT its implementation.
// Imported with 'optional:' (tests/save/optional-module.mjs): before WP02 is in the build the
// modules are empty stubs, WP02_PRESENT is false and contract cases are reported as PENDING.
// Once WP02 is in the build every contract case runs as an ACTIVE test that must pass.
import * as saveIndex from 'optional:../../artifacts/club-empire/game/save/index';
import * as watermarkModule from 'optional:../../artifacts/club-empire/game/save/watermark';
import * as persistence from '../../artifacts/club-empire/game/savePersistence';
import { FakeStorage } from './harness';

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
  migrateSave<T extends Obj>(save: T, target?: SchemaDef): { save: T; from: SchemaMarker; to: SchemaMarker; applied: string[] };
  saveHash(save: unknown): string;
  EXPORT_MAX_BYTES: number;
  buildExport(game: object, meta: { appVersion: string; bundleVariant: BundleVariant; now: number }): string;
  parseExport(text: string): { envelope: Obj & { sha256: string; save: string; schemaVersion: string }; save: string };
  importAllowed(gate: ImportGate): boolean;
  importSave(storage: persistence.SaveStorage, text: string, opts: { now: number; gate: ImportGate }): Promise<{ backupKey: string | null; schema: SchemaMarker }>;
}
export interface PersistenceApi {
  PRE_SCHEMA_PREFIX: string;
  MIGRATION_STAGING_KEY: string;
  NewerSaveError: new (...a: never[]) => Error;
  loadSave(storage: persistence.SaveStorage, now: number, warn?: (m: string, e: unknown) => void, options?: { framework?: boolean }): ReturnType<typeof persistence.loadSave>;
}

const p = persistence as unknown as Partial<PersistenceApi>;
export const WP02_PRESENT = !(saveIndex as Obj).__optionalModuleMissing && typeof (saveIndex as Obj).migrateSave === 'function'
  && typeof p.PRE_SCHEMA_PREFIX === 'string';
export const save = saveIndex as unknown as SaveApi;
export const persist = persistence as unknown as PersistenceApi;
export type Watermark = { md: number; season: number; round: number };
export interface WatermarkApi {
  currentWatermark(save: unknown): Watermark;
  validWatermark(value: unknown): value is Watermark;
  compareWatermark(stored: unknown, now: Watermark): 'same' | 'ahead' | 'unknown';
}
/** Contract v1.1 (game/save/watermark.ts). */
export const WATERMARK_PRESENT = typeof (watermarkModule as Obj).compareWatermark === 'function';
export const watermark = watermarkModule as unknown as WatermarkApi;
export const NOT_IN_BUILD = 'WP02 save framework (contract wp02-save-api v1.1) is not in this build yet';

/** What a build with the framework switched on writes after one app start on `raw`. */
export async function frameworkWrites(raw: string, now: number): Promise<string> {
  const disk = new FakeStorage([[persistence.SAVE_KEY, raw]]);
  const r = await persist.loadSave(disk, now, undefined, { framework: true });
  if (r.kind !== 'loaded') throw new Error(`framework load returned ${r.kind}`);
  return JSON.stringify(r.game);
}
