// Permanent team names (owner-approved, L1 finish). Every club team has ONE invented name for
// life, e.g. "Harbourside Kestrels" ("Harbourside Youth Kestrels" with the department). The
// name carries the team's identity, history, trophies and records whatever its letter or tier:
// the letter (A, B, ...) is only its current role.
//
// The name is DERIVED from (ls.seed, team id), never stored, so every save has it at once
// (saves from earlier branch heads included) and nothing can corrupt it:
//  - an affine bijection over the PLACES x NICKS grid maps ids 1..1200 to distinct names in a
//    club; ids are never re-used, and a club would need 1200 team slots before a name repeats;
//  - the word lists are FROZEN (league-careers.check.ts pins their fingerprint): changing them
//    would rename every team in every save. All words are invented or generic; no real club.

import { hashInts, RNG } from './rng';
import type { ClubTeam, LeagueState } from './types';

const PLACES = [
  'Harbourside', 'Millbrook', 'Fairhollow', 'Brightwater', 'Copperfield', 'Hazelwick', 'Meadowcross', 'Stillwater',
  'Rookhaven', 'Silverdale', 'Moorgate', 'Brackenridge', 'Lanternhill', 'Ashcombe Green', 'Briarwood', 'Cobblestone',
  'Dovecote', 'Eastwharf', 'Fallowmere', 'Gorsefield', 'Hearthstone', 'Kilnbrook', 'Lockside', 'Maplecroft',
  'Netherby', 'Oldwharf', 'Puddingstone', 'Quayside', 'Rushmere', 'Sandhollow', 'Tannery Row', 'Underhill',
  'Vinegate', 'Wheatley Cross', 'Yewbank', 'Bellmoor', 'Clayhithe', 'Dewfield', 'Elmstead', 'Frostwick',
] as const;
const NICKS = [
  'Blues', 'Reds', 'Greens', 'Golds', 'Silvers', 'Ambers', 'Violets', 'Herons', 'Otters', 'Kestrels',
  'Larks', 'Stags', 'Hares', 'Badgers', 'Swifts', 'Wrens', 'Falcons', 'Comets', 'Sparks', 'Pioneers',
  'Mariners', 'Lanterns', 'Oaks', 'Thistles', 'Anchors', 'Beacons', 'Martins', 'Kites', 'Plovers', 'Pikes',
] as const;
const N = PLACES.length * NICKS.length;
const DEPT_WORD = ['Children', 'Youth', 'Talent', 'Academy'] as const;

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const stepCache = new Map<number, [number, number]>();
function affine(seed: number): [number, number] {
  const hit = stepCache.get(seed);
  if (hit) return hit;
  let a = (hashInts(seed, RNG.teamNames, 1) % N) | 1;
  while (gcd(a, N) !== 1) a = (a + 2) % N;
  const out: [number, number] = [a, hashInts(seed, RNG.teamNames, 2) % N];
  if (stepCache.size > 64) stepCache.clear();
  stepCache.set(seed, out);
  return out;
}

/** Name parts of team `id` in the save with this league seed. */
export function teamNameParts(seed: number, id: number): { place: string; nick: string } {
  const [a, b] = affine(seed);
  const k = (a * ((Math.max(1, id) - 1) % N) + b) % N;
  return { place: PLACES[k % PLACES.length], nick: NICKS[Math.floor(k / PLACES.length)] };
}

/** Permanent short name, e.g. "Harbourside Kestrels". Senior is the club itself: null. */
export function teamIdentityName(ls: Pick<LeagueState, 'seed'>, t: Pick<ClubTeam, 'id' | 'd'>): string | null {
  if (t.d >= DEPT_WORD.length) return null;
  const { place, nick } = teamNameParts(ls.seed, t.id);
  return `${place} ${nick}`;
}

/** Permanent full name with the department, e.g. "Harbourside Youth Kestrels". */
export function teamIdentityFullName(ls: Pick<LeagueState, 'seed'>, t: Pick<ClubTeam, 'id' | 'd'>): string | null {
  if (t.d >= DEPT_WORD.length) return null;
  const { place, nick } = teamNameParts(ls.seed, t.id);
  return `${place} ${DEPT_WORD[t.d]} ${nick}`;
}

/** Fingerprint of the frozen word lists (checks fail if they change). */
export function teamNameFingerprint(): number {
  let h = hashInts(PLACES.length, NICKS.length);
  for (const s of [...PLACES, '|', ...NICKS]) for (let i = 0; i < s.length; i++) h = hashInts(h, s.charCodeAt(i));
  return h;
}
