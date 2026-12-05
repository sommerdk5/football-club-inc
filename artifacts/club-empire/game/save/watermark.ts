// Watermarks (A-SAV-07). A section that RC 1.2.0 does not update stores the game position at
// which it was last updated. When a newer build loads the save again it compares the stored mark
// with the current position: if they differ, the save was played in a build that did not
// maintain the section, and the events in between may only be reconstructed when that can be
// done exactly - otherwise they are marked "unknown". Nothing is invented.
//
// Framework only: no section uses this yet (WP05 stores it in `clk`).

export type Watermark = {
  /** Youth league global matchday counter (`ls.cal.md`), -1 when there is no league state. */
  md: number;
  /** Senior league season and round (`league.season`, `league.round`). */
  season: number;
  round: number;
};

const int = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isSafeInteger(v) ? v : fallback);

/** Current position of a save (any shape; missing parts read as -1 / 0). */
export function currentWatermark(save: unknown): Watermark {
  const s = (save && typeof save === 'object' ? save : {}) as Record<string, any>;
  return {
    md: int(s.ls?.cal?.md, -1),
    season: int(s.league?.season, 0),
    round: int(s.league?.round, 0),
  };
}

export function validWatermark(value: unknown): value is Watermark {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const w = value as Record<string, unknown>;
  return [w.md, w.season, w.round].every(v => typeof v === 'number' && Number.isSafeInteger(v) && v >= -1);
}

export function sameWatermark(a: Watermark, b: Watermark): boolean {
  return a.md === b.md && a.season === b.season && a.round === b.round;
}

/**
 * 'same' = nothing was played since the mark; 'ahead' = played on elsewhere (an older build);
 * 'unknown' = the save went backwards or the mark is unusable (treat as not reconstructable).
 */
export function compareWatermark(stored: unknown, now: Watermark): 'same' | 'ahead' | 'unknown' {
  if (!validWatermark(stored)) return 'unknown';
  if (sameWatermark(stored, now)) return 'same';
  const forward = now.md >= stored.md && (now.season > stored.season || (now.season === stored.season && now.round >= stored.round));
  return forward ? 'ahead' : 'unknown';
}
