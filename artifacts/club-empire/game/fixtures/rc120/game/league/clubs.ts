// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/league/clubs.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
// Fictitious club pool (G9): a stable pool of clubs per save, derived from ls.seed and
// therefore never stored. Every pool club has a side in every youth league
// ("Ashmere Rovers U13" in the Youth League, "Ashmere Rovers U9" in the Local League).
//
// EXTENSIBILITY (owner requirement): the pool is a list of versioned NAME BLOCKS.
//  - A save records how many blocks it uses in ls.pv. Pool index i always maps to the same
//    name in the same save, forever.
//  - Never edit, reorder or remove a published block (league-table.check.ts freezes the
//    hash of block 1). To extend the pool, APPEND a new block with new towns; saves that
//    move to the new pv keep every existing club name and gain indexes after the old ones.
//  - All names are invented. Town names are fictional compounds and the suffixes are generic
//    words, so no real club or competition name is used on purpose.

import { hashInts, RNG, unit } from './rng';

export type NameBlock = { towns: readonly string[]; suffixes: readonly string[]; size: number };

/** Block 1 (pv = 1): 48 towns x 8 suffixes = 384 combinations, 120 chosen per save. FROZEN. */
const BLOCK_1: NameBlock = {
  towns: [
    'Ashmere', 'Brambleford', 'Copperbrook', 'Dunhollow', 'Elderwick', 'Fernwater', 'Glenhaven', 'Hollowmere',
    'Ironvale', 'Juniper Bay', 'Kestrelton', 'Larkspur', 'Marrowick', 'Northbrook', 'Oakhaven', 'Pebbleton',
    'Quarrytown', 'Ravenmoor', 'Saltmarsh', 'Thornbury Vale', 'Umberfield', 'Valewood', 'Willowmere', 'Yarrowby',
    'Amberly Cross', 'Birchcombe', 'Cindergate', 'Drakesford', 'Emberton', 'Foxwell', 'Greyhaven', 'Heatherfield',
    'Ivywick', 'Kingsmere', 'Lindenholt', 'Mistlebrook', 'Nettlecombe', 'Orchard Vale', 'Pinehollow', 'Redwater',
    'Stonebridge Vale', 'Tidewell', 'Upper Fallow', 'Westmarsh', 'Wrenfield', 'Bluefen', 'Coldharbour Vale', 'Swanmere',
  ],
  suffixes: ['United', 'Rovers', 'Athletic', 'Town', 'Wanderers', 'FC', 'Harriers', 'Borough'],
  size: 120,
};

/** Append-only. ls.pv = number of blocks a save uses. */
export const NAME_BLOCKS: readonly NameBlock[] = [BLOCK_1];
export const CURRENT_POOL_VERSION = NAME_BLOCKS.length;

const KIT = ['#D7263D', '#1B998B', '#2E86DE', '#F46036', '#6A4C93', '#E9B44C', '#3D5A80', '#8AC926', '#FF5D8F', '#0B3954', '#C1292E', '#00A6A6'];
export const AGE_GROUP = [' U9', ' U13', ' U16', ' U19', ''] as const;

/** Number of pool clubs a save with pool version `pv` can use. */
export function poolSize(pv: number): number {
  let n = 0;
  for (let b = 0; b < Math.min(pv, NAME_BLOCKS.length); b++) n += NAME_BLOCKS[b].size;
  return n;
}

const blockCache = new Map<string, string[]>();
/** The `size` names block `b` contributes to a save with this seed (seeded choice, no repeats). */
function blockNames(seed: number, b: number): string[] {
  const key = `${seed}:${b}`;
  const hit = blockCache.get(key);
  if (hit) return hit;
  const block = NAME_BLOCKS[b];
  const combos: { name: string; h: number }[] = [];
  block.towns.forEach((town, ti) => block.suffixes.forEach((suffix, si) => {
    combos.push({ name: `${town} ${suffix}`, h: hashInts(seed, RNG.names, b, ti, si) });
  }));
  combos.sort((x, y) => x.h - y.h || (x.name < y.name ? -1 : x.name > y.name ? 1 : 0));
  const names = combos.slice(0, block.size).map(c => c.name);
  if (blockCache.size > 64) blockCache.clear();
  blockCache.set(key, names);
  return names;
}

/** Base name of pool club `idx` (no age group). Same inputs, same name, on every device. */
export function poolClubName(seed: number, idx: number): string {
  let b = 0, local = idx;
  while (b < NAME_BLOCKS.length && local >= NAME_BLOCKS[b].size) { local -= NAME_BLOCKS[b].size; b++; }
  if (b >= NAME_BLOCKS.length || local < 0) return `Club ${idx + 1}`;
  return blockNames(seed, b)[local];
}

export const poolClubColor = (seed: number, idx: number) => KIT[hashInts(seed, RNG.club, idx, 1) % KIT.length];

/** Stable quality factor of a pool club in [1 - spread, 1 + spread]. */
export const poolClubFactor = (seed: number, idx: number, spread: number) =>
  1 - spread + 2 * spread * unit(hashInts(seed, RNG.club, idx, 0));

/** Display name in a department's league, e.g. "Ashmere Rovers U13". */
export const poolClubLabel = (seed: number, idx: number, d: number) => `${poolClubName(seed, idx)}${AGE_GROUP[d] ?? ''}`;

/** Stable hash of a block's published contents (used to freeze published blocks). */
export function blockFingerprint(b: number): number {
  const block = NAME_BLOCKS[b];
  let h = hashInts(block.size, block.towns.length, block.suffixes.length);
  for (const s of [...block.towns, '|', ...block.suffixes]) for (let i = 0; i < s.length; i++) h = hashInts(h, s.charCodeAt(i));
  return h;
}
