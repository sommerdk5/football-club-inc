// Safety copies of whole saves written by the framework (pre-migration, pre-import) and their
// clean-up rule (coordinator 5.12.2026, review R11): per kind at most the COPIES_KEEP newest
// (section quarantine: QUARANTINE_KEEP) are kept, plus - for pre-migration copies - every copy that belongs to the active club. A copy is
// "deleted" by writing '' (RC's "no save" value; SaveStorage has no remove). Copies that are not
// listed in the index are never touched.
import type { SaveStorage } from '../savePersistence';
import { sha256Hex } from './hash';

/** `${PRE_SCHEMA_PREFIX}${fromSchemaId}:${clubId}:${sha256(raw) first 12 hex}`. */
export const PRE_SCHEMA_PREFIX = 'club-empire/save/v1:pre-schema:';
/** `${PRE_IMPORT_PREFIX}${now}` (+ `-${sha256(current) first 8 hex}` on a collision). */
export const PRE_IMPORT_PREFIX = 'club-empire/save/v1:pre-import:';
/** `${SECTION_QUARANTINE_PREFIX}${section}:${sha256(JSON value) first 16 hex}`. */
export const SECTION_QUARANTINE_PREFIX = 'club-empire/save/v1:section-quarantine:';
/** JSON `{ v: 1, preSchema: string[], preImport: string[], quarantine: string[] }`, oldest first. */
export const COPIES_INDEX_KEY = 'club-empire/save/v1:copies';
export const COPIES_KEEP = 2;
/** Section quarantine copies kept (coordinator 5.12.2026). */
export const QUARANTINE_KEEP = 5;

export type CopyKind = 'preSchema' | 'preImport' | 'quarantine';
type CopyIndex = { v: 1; preSchema: string[]; preImport: string[]; quarantine: string[] };
const KIND_PREFIX: Record<CopyKind, string> = { preSchema: PRE_SCHEMA_PREFIX, preImport: PRE_IMPORT_PREFIX, quarantine: SECTION_QUARANTINE_PREFIX };
const KIND_KEEP: Record<CopyKind, number> = { preSchema: COPIES_KEEP, preImport: COPIES_KEEP, quarantine: QUARANTINE_KEEP };

/** Club id used in copy keys: the save's identitySeed (stable for the life of a club). */
export function clubIdOf(save: unknown): string {
  const seed = save && typeof save === 'object' ? (save as { identitySeed?: unknown }).identitySeed : undefined;
  return typeof seed === 'number' && Number.isSafeInteger(seed) && seed >= 0 ? String(seed) : 'none';
}

/** True when `content` hashes to the sha named in pre-schema key `key` (a real copy, never
 *  overwritten). False = the value under the key is provably garbage (torn write, lying disk). */
export function preSchemaContentMatches(key: string, content: string): boolean {
  const sha = key.slice(key.lastIndexOf(':') + 1);
  return sha.length === 12 && sha256Hex(content).slice(0, 12) === sha;
}

export function preSchemaKey(fromSchemaId: string, save: unknown, raw: string): string {
  return `${PRE_SCHEMA_PREFIX}${fromSchemaId}:${clubIdOf(save)}:${sha256Hex(raw).slice(0, 12)}`;
}

export function quarantineKey(section: string, value: unknown): string {
  return `${SECTION_QUARANTINE_PREFIX}${section}:${sha256Hex(JSON.stringify(value) ?? 'undefined').slice(0, 16)}`;
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string') : []);

async function readIndex(storage: SaveStorage): Promise<CopyIndex> {
  const raw = await storage.getItem(COPIES_INDEX_KEY);
  try {
    const o = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
    if (o && typeof o === 'object') return { v: 1, preSchema: strings(o.preSchema), preImport: strings(o.preImport), quarantine: strings(o.quarantine) };
  } catch { /* unreadable index: start a new one; unlisted copies are never deleted */ }
  return { v: 1, preSchema: [], preImport: [], quarantine: [] };
}

/**
 * Records a verified copy and prunes its kind. `protect(key)` marks copies that must never be
 * deleted (the active club's). Index first, then deletion: a kill in between only leaves an
 * orphaned copy, never a deleted one that is still listed as kept. Returns the deleted keys.
 */
export async function recordCopy(storage: SaveStorage, kind: CopyKind, key: string, protect: (key: string) => boolean = () => false): Promise<string[]> {
  const index = await readIndex(storage);
  const prefix = KIND_PREFIX[kind];
  if (!key.startsWith(prefix)) throw new Error(`Not a ${kind} copy key: ${key}`);
  // A tampered index can never make this delete anything but copies of this kind.
  const list = [...index[kind].filter(k => k !== key && k.startsWith(prefix)), key];
  const newest = new Set(list.slice(-KIND_KEEP[kind]));
  const kept = list.filter(k => newest.has(k) || k === key || protect(k));
  const removed = list.filter(k => !kept.includes(k));
  await storage.setItem(COPIES_INDEX_KEY, JSON.stringify({ ...index, [kind]: kept }));
  for (const k of removed) await storage.setItem(k, '');
  return removed;
}
