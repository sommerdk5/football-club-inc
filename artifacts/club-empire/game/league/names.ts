// Permanent team names (owner-approved, L1 finish). Every club team has ONE invented name for
// life, e.g. "Harbourside Kestrels" ("Harbourside Youth Kestrels" with the department). The
// name carries the team's identity, history, trophies and records whatever its letter or tier:
// the letter (A, B, ...) is only its current role.
//
// The name is DERIVED from (ls.seed, team id), never stored, so every save has it at once
// (saves from earlier branch heads included) and nothing can corrupt it:
//  - an affine bijection over the PLACES x NICKS grid maps ids 1..1200 to distinct names in a
//    club; ids are never re-used, and a club would need 1200 team slots before a name repeats;
//  - the word lists are FROZEN (league-careers.check.ts pins their fingerprint). A word may only
//    be REPLACED IN PLACE (same index), never added, removed or moved: the grid and the
//    bijection stay the same, so every team whose name does not use a replaced word keeps
//    exactly its name, and a team that did gets the replacement word, deterministically and
//    still unique (league-names.check.ts proves both over 2000 seeds x 1200 ids).
//  - D12 review (1.2.0 release candidate, owner-approved): words that are a trademark, a real
//    stadium, a real place name or a nickname of a known club were replaced; REPLACED_WORDS below
//    records each with its reason. Replacements are invented words (web search: no club,
//    place or brand of that name found).

import { hashInts, RNG } from './rng';
import type { ClubTeam, LeagueState } from './types';

const PLACES = [
  'Harbourside', 'Kettlemere', 'Fairhollow', 'Brightwater', 'Copperfield', 'Gullhaven', 'Meadowcross', 'Starlingford',
  'Rookhaven', 'Brindlecote', 'Pennywharf', 'Brackenridge', 'Lanternhill', 'Ashcombe Green', 'Briarwood', 'Cobblestone',
  'Dovecote', 'Eastwharf', 'Fallowmere', 'Gorsefield', 'Thimblewick', 'Kilnbrook', 'Lockside', 'Cloverhithe',
  'Wickerby', 'Oldwharf', 'Puddingstone', 'Quayside', 'Quillmere', 'Sandhollow', 'Tannery Row', 'Tinderholt',
  'Vinegate', 'Wheatley Cross', 'Yewbank', 'Bellmoor', 'Saltwhistle', 'Dewfield', 'Hollyquay', 'Frostwick',
] as const;
const NICKS = [
  'Lapwings', 'Avocets', 'Rowans', 'Golds', 'Silvers', 'Ambers', 'Goldcrests', 'Bitterns', 'Otters', 'Kestrels',
  'Larks', 'Hedgehogs', 'Hares', 'Badgers', 'Bramblings', 'Wrens', 'Nightjars', 'Curlews', 'Compasses', 'Pioneers',
  'Kittiwakes', 'Lanterns', 'Oaks', 'Wagtails', 'Anchors', 'Beacons', 'Martins', 'Kites', 'Plovers', 'Pikes',
] as const;
const N = PLACES.length * NICKS.length;
/** D12: [old word, replacement at the same index, reason]. Documentation and checks only. */
export const REPLACED_WORDS: readonly (readonly [string, string, string])[] = [
  ['Hearthstone', 'Thimblewick', 'registered trademark (Blizzard\'s card game)'],
  ['Underhill', 'Tinderholt', 'Underhill was Barnet FC\'s stadium until 2013'],
  ['Millbrook', 'Kettlemere', 'real place name (Cornwall, Bedfordshire; QA L5)'],
  ['Silverdale', 'Brindlecote', 'real place name (Lancashire, Staffordshire; QA L5)'],
  ['Moorgate', 'Pennywharf', 'real place (City of London street and station; QA L5)'],
  ['Netherby', 'Wickerby', 'real place name (Cumbria, North Yorkshire; QA L5)'],
  ['Elmstead', 'Hollyquay', 'real place name (Elmstead Market, Essex; Elmstead, London; QA L5)'],
  ['Rushmere', 'Quillmere', 'real place name (Rushmere St Andrew, Suffolk; QA L5)'],
  ['Stillwater', 'Starlingford', 'real city (Stillwater, Oklahoma / Minnesota)'],
  ['Maplecroft', 'Cloverhithe', 'company brand (Verisk Maplecroft) and a well-known historic house'],
  ['Hazelwick', 'Gullhaven', 'real place (Hazelwick, Crawley; Hazelwick School)'],
  ['Clayhithe', 'Saltwhistle', 'real place (Clayhithe, Cambridgeshire)'],
  ['Blues', 'Lapwings', 'nickname of many pro clubs (Chelsea, Everton, Birmingham City, ...)'],
  ['Reds', 'Avocets', 'nickname of many pro clubs (Liverpool, Man Utd, Nottingham Forest, ...)'],
  ['Greens', 'Rowans', 'Plymouth Argyle supporters\' name; also a political party name'],
  ['Stags', 'Hedgehogs', 'nickname of Mansfield Town'],
  ['Mariners', 'Kittiwakes', 'nickname of Grimsby Town; Seattle Mariners (MLB)'],
  ['Falcons', 'Nightjars', 'Atlanta Falcons (NFL), Newcastle Falcons (rugby)'],
  ['Sparks', 'Compasses', 'Los Angeles Sparks (WNBA)'],
  ['Comets', 'Curlews', 'Kansas City Comets (pro indoor soccer)'],
  ['Herons', 'Bitterns', 'nickname of Inter Miami CF (MLS)'],
  ['Violets', 'Goldcrests', 'nickname of Toulouse FC (Les Violets)'],
  ['Thistles', 'Wagtails', 'Partick Thistle / Inverness Caledonian Thistle'],
  ['Swifts', 'Bramblings', 'Dungannon Swifts (NIFL Premiership)'],
];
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
