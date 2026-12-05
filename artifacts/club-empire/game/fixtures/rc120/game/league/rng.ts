// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/league/rng.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
// Stateless league randomness. It never reads or writes g.rng, so the existing engine's
// random stream (and every golden test built on it) is untouched, and no RNG state is
// stored in the save: a matchday can be recomputed from (ls.seed, keys) alone.

/** Domain-separation keys: one per kind of draw, so different draws never correlate. */
export const RNG = {
  match: 1,
  friendly: 2,
  memberOrder: 3,
  fill: 4,
  club: 5,
  clubSeason: 6,
  names: 7,
  friendlyOpponent: 8,
  scorer: 9,
  seniorScorer: 10,
  playoff: 11,
  teamNames: 12,
} as const;

function fmix(h: number) {
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Order-sensitive hash of 32-bit integers to a uint32. */
export function hashInts(...xs: number[]): number {
  let h = 0x9e3779b9;
  for (const x of xs) h = fmix((h ^ (x | 0)) + 0x6d2b79f5 + (h << 6) + (h >>> 2));
  return h >>> 0;
}

/** Uniform [0, 1) from a key. */
export const unit = (key: number) => key / 4294967296;

/** Local mulberry32 stream seeded from a key; its state lives only in this closure. */
export function stream(key: number): () => number {
  let a = key >>> 0;
  return () => {
    let t = (a = (a + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function poisson(r: () => number, lambda: number): number {
  const limit = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= r(); } while (p > limit && k < 12);
  return k - 1;
}
