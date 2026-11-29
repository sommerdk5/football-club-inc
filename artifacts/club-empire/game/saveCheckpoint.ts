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
