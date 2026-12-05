// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/savePersistence.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
import { createGame, parseSave, type Game } from './engine';
import { quarantineOk } from './league/migrate';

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

export interface SaveStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export type LoadResult =
  | { kind: 'new' }
  | { kind: 'loaded'; game: Game; source: 'primary' }
  /** The primary was missing or unreadable; the backup loaded. `preservedKey` holds the unreadable primary, if any. */
  | { kind: 'loaded'; game: Game; source: 'backup'; preservedKey: string | null; primaryError: string | null };

export class UnreadableSaveError extends Error {
  constructor(message: string, readonly preservedKey: string | null) {
    super(message);
    this.name = 'UnreadableSaveError';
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

export async function loadSave(
  storage: SaveStorage,
  now: number,
  warn: (message: string, error: unknown) => void = () => {},
): Promise<LoadResult> {
  const raw = await storage.getItem(SAVE_KEY);
  let primaryError: string | null = null;
  let preservedKey: string | null = null;
  if (!isEmpty(raw)) {
    try {
      const game = parseSave(raw);
      try {
        await storage.setItem(BACKUP_KEY, raw);
      } catch (error) {
        warn('Save backup could not be written', error);
      }
      await preserveLeagueCopies(storage, raw, game, warn);
      return { kind: 'loaded', game, source: 'primary' };
    } catch (error) {
      primaryError = message(error);
    }
    // Keep the unreadable save before anything can replace it. If this fails,
    // stop here: the primary stays untouched and the player sees the error.
    try {
      preservedKey = await preserveUnreadable(storage, raw, now);
    } catch (error) {
      warn('Unreadable save could not be preserved', error);
      throw new UnreadableSaveError(primaryError, null);
    }
  }
  const backup = await storage.getItem(BACKUP_KEY);
  if (!isEmpty(backup) && backup !== raw) {
    try {
      const game = parseSave(backup);
      await preserveLeagueCopies(storage, backup, game, warn);
      return { kind: 'loaded', game, source: 'backup', preservedKey, primaryError };
    } catch (error) {
      warn('Save backup could not be read', error);
    }
  }
  if (isEmpty(raw)) return { kind: 'new' };
  throw new UnreadableSaveError(primaryError ?? 'Save could not be read.', preservedKey);
}

/**
 * Explicit "start a new club" from the error screen: the current primary is
 * preserved first (when it holds anything), then a fresh club is returned for
 * the caller to write. Throws, writing nothing, if the old save cannot be kept.
 */
export async function startNewClub(storage: SaveStorage, now: number): Promise<{ game: Game; preservedKey: string | null }> {
  const raw = await storage.getItem(SAVE_KEY);
  const preservedKey = isEmpty(raw) ? null : await preserveUnreadable(storage, raw, now);
  return { game: createGame(now), preservedKey };
}
