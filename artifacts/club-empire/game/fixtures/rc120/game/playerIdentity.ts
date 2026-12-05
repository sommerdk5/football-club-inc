// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/playerIdentity.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
import { NAME_POOLS, type NamePool } from './playerNames';

export type PlayerIdentity = { name: string; nationality: string };
export type IdentifiedPlayer = { id: number; name: string; nationality?: string };
export class NameSpaceExhaustedError extends Error {}

/** Compatibility forms, case expansion (including ß/SS), and Unicode whitespace. */
export const normalizePlayerName = (name: string): string =>
  name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toUpperCase().toLowerCase().normalize('NFKC');

/** Independent deterministic hash. Never reads or mutates the match/economy RNG. */
export function identityHash(text: string): number {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  value ^= value >>> 16;
  return value >>> 0;
}
export const poolSize = (pool: NamePool) =>
  pool.given.length * pool.family.length * (pool.twoFamilies ? pool.family.length - 1 : 1);

export function identityAt(pool: NamePool, index: number): PlayerIdentity {
  if (!Number.isSafeInteger(index) || index < 0 || index >= poolSize(pool)) throw new Error('Invalid player-name index.');
  const given = pool.given[index % pool.given.length];
  const familyIndex = Math.floor(index / pool.given.length);
  const first = familyIndex % pool.family.length;
  let family = pool.family[first];
  if (pool.twoFamilies) {
    const second = Math.floor(familyIndex / pool.family.length);
    family += ` ${pool.family[second >= first ? second + 1 : second]}`;
  }
  return { name: pool.familyFirst ? `${family} ${given}` : `${given} ${family}`, nationality: pool.country };
}
const gcd = (a: number, b: number): number => {
  while (b) { const remainder = a % b; a = b; b = remainder; }
  return a;
};

/** Exhaustive finite permutation, preferred country first; never falls back to numbers. */
export function generatePlayerIdentity(
  seed: number,
  id: number,
  occupied: ReadonlySet<string>,
  pools: readonly NamePool[] = NAME_POOLS,
): PlayerIdentity {
  if (!Number.isSafeInteger(seed) || seed < 0 || !Number.isSafeInteger(id) || id < 0) throw new Error('Invalid player identity seed or ID.');
  const hash = identityHash(`${seed}:${id}`);
  const preferred = hash % pools.length;
  for (let country = 0; country < pools.length; country++) {
    const pool = pools[(preferred + country) % pools.length];
    const size = poolSize(pool);
    if (!size) continue;
    let stride = 1 + identityHash(`${hash}:${pool.country}:stride`) % size;
    while (gcd(stride, size) !== 1) stride = stride % size + 1;
    let position = identityHash(`${hash}:${pool.country}:offset`) % size;
    for (let tried = 0; tried < size; tried++, position = (position + stride) % size) {
      const identity = identityAt(pool, position);
      if (!occupied.has(normalizePlayerName(identity.name))) return identity;
    }
  }
  throw new NameSpaceExhaustedError('No unique player names remain. No recruit was charged or added; your stored save has not been overwritten.');
}

// Only the exact documented old generator's names plus integer suffix are retired.
const numberedLegacy = /^(Alex|Jamie|Morgan|Charlie|Sam|Taylor|Jordan|Riley|Casey|Robin|Avery|Drew|Ellis|Frankie|Kai)\s+[1-9]\d*$/iu;

/** Reserve all preserved names first, so migration changes the fewest players. */
export function migratePlayerIdentities(players: readonly IdentifiedPlayer[], seed: number): void {
  const occupied = new Set<string>();
  const rename: IdentifiedPlayer[] = [];
  for (const player of players) {
    const key = normalizePlayerName(player.name);
    if (!key || numberedLegacy.test(player.name.normalize('NFKC').trim()) || occupied.has(key)) {
      rename.push(player);
    } else {
      occupied.add(key);
      // Do not fabricate a nationality from an existing user-preserved name.
      player.nationality ??= 'ZZ';
    }
  }
  for (const player of rename) {
    const pools = player.nationality && player.nationality !== 'ZZ'
      ? NAME_POOLS.filter(pool => pool.country === player.nationality)
      : NAME_POOLS;
    const identity = generatePlayerIdentity(seed, player.id, occupied, pools);
    Object.assign(player, identity);
    occupied.add(normalizePlayerName(identity.name));
  }
}
