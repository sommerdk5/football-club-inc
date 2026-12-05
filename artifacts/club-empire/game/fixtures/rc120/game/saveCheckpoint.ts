// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/saveCheckpoint.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
import type { Game } from './engine';

/** Used for every write, so a device-clock rollback never lowers settled time. */
export function saveCheckpoint(game: Game, now: number): Game {
  return { ...game, lastSeen: Math.max(game.lastSeen, Number.isFinite(now) ? now : game.lastSeen) };
}

/** An offline settlement is not playable until the entire updated save is durable. */
export async function persistSettlement(
  game: Game,
  write: (snapshot: string) => Promise<void>,
): Promise<Game> {
  await write(JSON.stringify(game));
  return game;
}
