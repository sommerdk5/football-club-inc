import { createGame, parseSave, type Game } from './engine';
import { quarantineOk } from './league/migrate';
import { clubIdOf, PRE_SCHEMA_PREFIX, preSchemaContentMatches, preSchemaKey, quarantineKey, recordCopy, SECTION_QUARANTINE_PREFIX } from './save/copies';
import { migrateSave, MIGRATION_STEPS, type MigrationStep } from './save/migrations';
import { CURRENT_SCHEMA, isTooNewForBuild, readSchema } from './save/schema';

export { PRE_SCHEMA_PREFIX, SECTION_QUARANTINE_PREFIX };

// Save slot handling, kept free of React Native so it can be checked with a fake
// storage. Rules:
//  - the primary save is only ever replaced after it was read successfully, or
//    after an unreadable copy of it has been durably preserved under its own key;
//  - nothing here deletes a save;
//  - the last save that loaded and validated is kept as a backup and used when
//    the primary cannot be read.

export const SAVE_KEY = 'club-empire/save/v1';
/** Last save that loaded and validated (written on every successful load). */
export const BACKUP_KEY = 'club-empire/save/v1:backup';
/** Unreadable saves are preserved as `${UNREADABLE_PREFIX}${timestamp}` for recovery. */
export const UNREADABLE_PREFIX = 'club-empire/save/v1:unreadable:';
/** Name of the most recently preserved unreadable save, to avoid duplicate copies on retries. */
export const UNREADABLE_LATEST_KEY = 'club-empire/save/v1:unreadable-latest';
/** League (L1, T3): defective league data the loader re-initialised is also kept under
 *  `${LEAGUE_QUARANTINE_PREFIX}${at}` (at = the save's lastSeen when it was quarantined). */
export const LEAGUE_QUARANTINE_PREFIX = 'club-empire/save/v1:league-quarantine:';
/** League (L1): the raw save as it was before its first load by a league build. Written once,
 *  never overwritten (05 §3.4), so both an older and this build can always fall back to it. */
export const PRE_LEAGUE_KEY = 'club-empire/save/v1:pre-league';
// Save framework (A-SAV-13): PRE_SCHEMA_PREFIX (re-exported from game/save/copies.ts) holds the
// raw save before a migration, one key per save: `${PRE_SCHEMA_PREFIX}${fromId}:${clubId}:${hash12}`.
/** Save framework (A-SAV-12): the migrated save is written and read back here before the
 *  primary is replaced (write-then-swap). '' when no migration is in progress. */
export const MIGRATION_STAGING_KEY = 'club-empire/save/v1:migrating';

export interface SaveStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

/**
 * `framework` (default false) = the flag `save.partASections` (WP04 register, serverMayDisable
 * false). Off, an RC 1.2.0 save loads exactly as in RC 1.2.0: no new keys are written and the save
 * is not changed. The newer-save refusal (A-SAV-05) runs whatever the flag (a no-op for RC saves).
 * `migrationSteps` is for checks only (mutation tests).
 */
export type LoadOptions = { framework?: boolean; migrationSteps?: readonly MigrationStep[] };

/** What the framework did on this load. `swapped` = the primary now holds the migrated save. */
export type MigrationInfo = { from: string; to: string; applied: string[]; swapped: boolean };

export type LoadResult =
  | { kind: 'new' }
  | { kind: 'loaded'; game: Game; source: 'primary'; migration?: MigrationInfo }
  /** The primary was missing or unreadable; the backup loaded. `preservedKey` holds the unreadable primary, if any. */
  | { kind: 'loaded'; game: Game; source: 'backup'; preservedKey: string | null; primaryError: string | null; migration?: MigrationInfo };

export class UnreadableSaveError extends Error {
  constructor(message: string, readonly preservedKey: string | null) {
    super(message);
    this.name = 'UnreadableSaveError';
  }
}

/**
 * The save needs a newer build (its schema's `min` is above this build's schema, A-SAV-05).
 * Nothing was written and the backup was not used, so the save cannot be replaced by older data.
 */
export class NewerSaveError extends Error {
  readonly preservedKey = null;
  constructor(readonly schemaId: string) {
    super(`This save was made by a newer version of Football Club Inc. Update the app to continue playing it. Your stored save has not been overwritten.`);
    this.name = 'NewerSaveError';
  }
}

/** Only a missing key or a zero-length value counts as "no save". */
const isEmpty = (raw: string | null): raw is null | '' => raw === null || raw === '';
const message = (error: unknown) => error instanceof Error ? error.message : 'Save could not be read.';

/** FNV-1a of a string, hex (distinguishes two different copies with the same time stamp). */
function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}

/**
 * League (L1) safety copies, best effort (a failure never blocks loading; the quarantined
 * copy is also inside the save itself, g.lsq):
 *  - every VALID quarantined `ls` copy gets its own storage key (idempotent). Copies are read
 *    from the loaded game AND from the raw save text, so a valid copy the loader trimmed
 *    (lsq is capped at quarantineKeep) is still kept; junk entries are never written;
 *  - a different copy with the same time stamp never overwrites an existing key: it gets
 *    `${at}-${hash}` instead;
 *  - the first time a pre-league save is loaded, its raw text is kept under PRE_LEAGUE_KEY.
 */
export async function preserveLeagueCopies(storage: SaveStorage, raw: string, game: Game, warn: (message: string, error: unknown) => void = () => {}) {
  let rawList: unknown[] = [];
  try {
    const parsed = JSON.parse(raw) as { lsq?: unknown };
    if (parsed && Array.isArray(parsed.lsq)) rawList = parsed.lsq;
  } catch { /* the game itself was parsed from this text; nothing more to read */ }
  const seen = new Set<string>();
  // One entry at a time: an invalid entry is skipped and a failing copy never stops the
  // copies of later entries.
  for (const q of [...rawList, ...(Array.isArray(game.lsq) ? (game.lsq as unknown[]) : [])]) {
    if (!quarantineOk(q)) continue;
    try {
      const value = JSON.stringify(q);
      if (seen.has(value)) continue;
      seen.add(value);
      const key = `${LEAGUE_QUARANTINE_PREFIX}${Math.floor(q.at) || 0}`;
      const there = await storage.getItem(key);
      if (there === value) continue;
      if (isEmpty(there)) { await storage.setItem(key, value); continue; }
      const alt = `${key}-${fnv(value)}`;
      if ((await storage.getItem(alt)) !== value) await storage.setItem(alt, value);
    } catch (error) {
      warn('Quarantined league data could not be copied', error);
    }
  }
  try {
    if (isEmpty(await storage.getItem(PRE_LEAGUE_KEY))) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && !('ls' in parsed)) await storage.setItem(PRE_LEAGUE_KEY, raw);
    }
  } catch (error) {
    warn('Pre-league save copy could not be written', error);
  }
}

/** Copies an unreadable save to its own key and returns that key. Throws if it could not be stored. */
export async function preserveUnreadable(storage: SaveStorage, raw: string, now: number): Promise<string> {
  const latest = await storage.getItem(UNREADABLE_LATEST_KEY);
  if (latest && (await storage.getItem(latest)) === raw) return latest;
  const key = `${UNREADABLE_PREFIX}${Math.floor(now)}`;
  await storage.setItem(key, raw);
  if ((await storage.getItem(key)) !== raw) throw new Error('The unreadable save could not be preserved.');
  await storage.setItem(UNREADABLE_LATEST_KEY, key);
  return key;
}

/** Throws NewerSaveError when the raw save needs a newer build. Unparseable text passes (parseSave reports it). */
function refuseNewer(raw: string | null) {
  if (isEmpty(raw)) return;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return; }
  const marker = readSchema(parsed);
  if (isTooNewForBuild(marker)) throw new NewerSaveError(marker.id);
}

const sameShop = (a: Game, b: Game) =>
  a.cash === b.cash && a.testAdClaimedAt === b.testAdClaimedAt
  && JSON.stringify(a.shopReceiptIds) === JSON.stringify(b.shopReceiptIds);

/** Writes `value` under `key` unless it is already there, and reads it back. Throws on mismatch. */
async function writeVerified(storage: SaveStorage, key: string, value: string) {
  if ((await storage.getItem(key)) === value) return;
  await storage.setItem(key, value);
  if ((await storage.getItem(key)) !== value) throw new Error(`${key} could not be verified.`);
}

/**
 * Save framework (A-SAV-10–14): migrates a loaded game to CURRENT_SCHEMA. Returns the game to use
 * and what was done. Any failure returns the unmigrated game (RC behaviour); the next start tries
 * again, since every step is idempotent. Order:
 *  1. migrate in memory; the result must pass parseSave, carry the target marker and keep cash
 *     and shop history (shopReceiptIds, testAdClaimedAt) unchanged (A-SAV-14);
 *  2. invalid sections that were replaced are kept under SECTION_QUARANTINE_PREFIX (R4);
 *  3. on a schema change the raw save is kept under its own pre-schema key (read back; a value
 *     there is never overwritten unless it does not hash to the key's sha, i.e. is garbage), then older copies are pruned (at most 2 + the active club's, R11);
 *  4. `swap` (primary only): the result is written to MIGRATION_STAGING_KEY and read back, then to
 *     SAVE_KEY, then staging is cleared. Staging is a write probe, not a recovery source: the
 *     protection against a torn SAVE_KEY write is RC's BACKUP_KEY, which loadSave wrote with the
 *     unmigrated raw save before any of this.
 * Every write in 2–4 is read back; a copy that does not read back stops the migration.
 */
async function applyFramework(storage: SaveStorage, raw: string, game: Game, swap: boolean, warn: (message: string, error: unknown) => void, steps: readonly MigrationStep[]): Promise<{ game: Game; migration?: MigrationInfo }> {
  let result: ReturnType<typeof migrateSave<Game & Record<string, unknown>>>;
  try {
    result = migrateSave(game as Game & Record<string, unknown>, CURRENT_SCHEMA, steps);
  } catch (error) {
    warn('Save migration failed; the save was loaded unchanged', error);
    return { game };
  }
  if (result.applied.length === 0) {
    // A kill between the swap and the clean-up leaves a stale staging copy; drop it.
    if (swap) {
      try {
        if (!isEmpty(await storage.getItem(MIGRATION_STAGING_KEY))) await storage.setItem(MIGRATION_STAGING_KEY, '');
      } catch (error) {
        warn('Migration staging copy could not be cleared', error);
      }
    }
    return { game };
  }
  const info = (swapped: boolean): MigrationInfo => ({ from: result.from.id, to: result.to.id, applied: result.applied, swapped });
  let text: string;
  let migrated: Game;
  try {
    text = JSON.stringify(result.save);
    migrated = parseSave(text);
    if (readSchema(migrated).n !== result.to.n || !sameShop(game, migrated)) throw new Error('The migrated save changed protected data.');
  } catch (error) {
    warn('Migrated save failed validation; the save was loaded unchanged', error);
    return { game };
  }
  try {
    for (const q of result.quarantine) await writeVerified(storage, quarantineKey(q.name, q.value), JSON.stringify(q.value));
  } catch (error) {
    warn('Invalid save section could not be kept in quarantine; the save was not migrated', error);
    return { game };
  }
  for (const q of result.quarantine) {
    try {
      await recordCopy(storage, 'quarantine', quarantineKey(q.name, q.value));
    } catch (error) {
      warn('Old section quarantine copies could not be cleaned up', error);
    }
  }
  if (result.from.n < result.to.n) {
    const key = preSchemaKey(result.from.id, game, raw);
    try {
      const there = await storage.getItem(key);
      // v2.1: the key names the sha256 of its content. A value that hashes to that name is a real
      // copy and is never overwritten. One that does not (a torn write, a lying disk) is provably
      // garbage: it is replaced by the verified copy (write + read-back) before SAVE_KEY is touched.
      if (!isEmpty(there) && there !== raw && preSchemaContentMatches(key, there)) throw new Error('A different pre-migration copy already uses this key.');
      await writeVerified(storage, key, raw);
    } catch (error) {
      warn('Pre-migration copy could not be written; the save was not migrated', error);
      return { game };
    }
    try {
      const club = `:${clubIdOf(game)}:`;
      await recordCopy(storage, 'preSchema', key, k => k.includes(club));
    } catch (error) {
      warn('Old pre-migration copies could not be cleaned up', error);
    }
  }
  if (!swap) return { game: migrated, migration: info(false) };
  try {
    await writeVerified(storage, MIGRATION_STAGING_KEY, text);
    await storage.setItem(SAVE_KEY, text);
  } catch (error) {
    warn('Migrated save could not be stored; the save was loaded unchanged', error);
    return { game };
  }
  try {
    await storage.setItem(MIGRATION_STAGING_KEY, '');
  } catch (error) {
    warn('Migration staging copy could not be cleared', error);
  }
  return { game: migrated, migration: info(true) };
}

export async function loadSave(
  storage: SaveStorage,
  now: number,
  warn: (message: string, error: unknown) => void = () => {},
  options: LoadOptions = {},
): Promise<LoadResult> {
  const framework = options.framework === true;
  const steps = options.migrationSteps ?? MIGRATION_STEPS;
  const raw = await storage.getItem(SAVE_KEY);
  let primaryError: string | null = null;
  let preservedKey: string | null = null;
  let backup: string | null | undefined;
  if (!isEmpty(raw)) {
    // A save from a newer schema is never read, backed up or replaced (A-SAV-05), flag or not.
    refuseNewer(raw);
    try {
      const game = parseSave(raw);
      try {
        await storage.setItem(BACKUP_KEY, raw);
      } catch (error) {
        warn('Save backup could not be written', error);
      }
      await preserveLeagueCopies(storage, raw, game, warn);
      if (!framework) return { kind: 'loaded', game, source: 'primary' };
      const done = await applyFramework(storage, raw, game, true, warn, steps);
      return done.migration
        ? { kind: 'loaded', game: done.game, source: 'primary', migration: done.migration }
        : { kind: 'loaded', game: done.game, source: 'primary' };
    } catch (error) {
      primaryError = message(error);
    }
    // A newer backup is refused before anything (even the unreadable copy) is written (R10).
    backup = await storage.getItem(BACKUP_KEY);
    if (backup !== raw) refuseNewer(backup);
    // Keep the unreadable save before anything can replace it. If this fails,
    // stop here: the primary stays untouched and the player sees the error.
    try {
      preservedKey = await preserveUnreadable(storage, raw, now);
    } catch (error) {
      warn('Unreadable save could not be preserved', error);
      throw new UnreadableSaveError(primaryError, null);
    }
  }
  if (backup === undefined) backup = await storage.getItem(BACKUP_KEY);
  if (!isEmpty(backup) && backup !== raw) {
    refuseNewer(backup);
    try {
      const game = parseSave(backup);
      await preserveLeagueCopies(storage, backup, game, warn);
      if (!framework) return { kind: 'loaded', game, source: 'backup', preservedKey, primaryError };
      const done = await applyFramework(storage, backup, game, false, warn, steps);
      return done.migration
        ? { kind: 'loaded', game: done.game, source: 'backup', preservedKey, primaryError, migration: done.migration }
        : { kind: 'loaded', game: done.game, source: 'backup', preservedKey, primaryError };
    } catch (error) {
      warn('Save backup could not be read', error);
    }
  }
  if (isEmpty(raw)) return { kind: 'new' };
  throw new UnreadableSaveError(primaryError ?? 'Save could not be read.', preservedKey);
}

/**
 * A new club. With the framework on (R3) it starts on CURRENT_SCHEMA (`sch` + sections) at once,
 * so it is never mistaken for an RC 1.2.0 save and needs no migration (nothing to copy). Pure.
 */
export function newClub(now: number, options: LoadOptions = {}): Game {
  const game = createGame(now);
  if (options.framework !== true) return game;
  return migrateSave(game as Game & Record<string, unknown>, CURRENT_SCHEMA, options.migrationSteps ?? MIGRATION_STEPS).save;
}

/**
 * Explicit "start a new club" from the error screen: the current primary is
 * preserved first (when it holds anything), then a fresh club is returned for
 * the caller to write. Throws, writing nothing, if the old save cannot be kept.
 */
export async function startNewClub(storage: SaveStorage, now: number, options: LoadOptions = {}): Promise<{ game: Game; preservedKey: string | null }> {
  const raw = await storage.getItem(SAVE_KEY);
  const preservedKey = isEmpty(raw) ? null : await preserveUnreadable(storage, raw, now);
  return { game: newClub(now, options), preservedKey };
}
