// WP02 integration (kontrakter/wp02-integration.md #3): the save-storage part of GameContext's
// load, kept free of React so a headless check covers it. Flag `save.partASections` OFF = the
// RC 1.2.0 calls exactly (loadSave / startNewClub / createGame via newClub without framework).
import type { Game } from '@/game/engine';
import { loadSave, newClub, NewerSaveError, startNewClub, UnreadableSaveError, type LoadOptions, type LoadResult, type SaveStorage } from '@/game/savePersistence';
import { isFeatureEnabled } from './featureFlagAdapter';

/** Options for every WP02 call: the framework only with save.partASections ON. */
export const saveOptions = (flag: (name: 'save.partASections') => boolean = isFeatureEnabled): LoadOptions =>
  ({ framework: flag('save.partASections') });

/** Reads the stored club (null = an explicit new club was requested). Throws like loadSave. */
export function loadClub(storage: SaveStorage, fresh: boolean, now: number, warn: (m: string, e: unknown) => void, options: LoadOptions): Promise<LoadResult> | null {
  return fresh ? null : loadSave(storage, now, warn, options);
}

/** A new club: after "Start a new club" (the unreadable save is preserved first) or at first
 *  start (R3: newClub, so a framework club starts on the current schema). */
export async function createClub(storage: SaveStorage, fresh: boolean, now: number, options: LoadOptions): Promise<{ game: Game; preservedKey: string | null }> {
  if (fresh) return startNewClub(storage, now, options);
  return { game: newClub(now, options), preservedKey: null };
}

export type LoadFailure = { kind: 'newer' | 'unreadable' | 'other'; message: string; canStartNewClub: boolean; schemaId: string | null };
/** A-SAV-05: a newer save never offers "Start new club" (nothing was preserved or written). */
export function classifyLoadError(e: unknown): LoadFailure {
  const message = e instanceof Error ? e.message : 'Save could not be read.';
  if (e instanceof NewerSaveError) return { kind: 'newer', message, canStartNewClub: false, schemaId: e.schemaId };
  if (e instanceof UnreadableSaveError) return { kind: 'unreadable', message, canStartNewClub: e.preservedKey !== null, schemaId: null };
  return { kind: 'other', message, canStartNewClub: false, schemaId: null };
}
