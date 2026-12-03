// Permanent team names after the D12 word-list review (names.ts REPLACED_WORDS).
// Proves, over 2000 seeds x team ids 1..1200 (every name a club can have before a repeat):
//  1. a team whose name under the ORIGINAL lists used no replaced word keeps EXACTLY its name;
//  2. a team whose name used a replaced word gets the same name with only that word replaced
//     (deterministic: the same seed and id always give the same new name);
//  3. names stay unique within a club (1200 distinct names per seed);
//  4. no replaced word appears in any name any more.
// The original lists and the name mapping are copied here verbatim (independent of names.ts).
import assert from 'node:assert/strict';
import { hashInts, RNG } from './league/rng';
import { REPLACED_WORDS, teamIdentityFullName, teamIdentityName, teamNameParts } from './league/names';

const OLD_PLACES = [
  'Harbourside', 'Millbrook', 'Fairhollow', 'Brightwater', 'Copperfield', 'Hazelwick', 'Meadowcross', 'Stillwater',
  'Rookhaven', 'Silverdale', 'Moorgate', 'Brackenridge', 'Lanternhill', 'Ashcombe Green', 'Briarwood', 'Cobblestone',
  'Dovecote', 'Eastwharf', 'Fallowmere', 'Gorsefield', 'Hearthstone', 'Kilnbrook', 'Lockside', 'Maplecroft',
  'Netherby', 'Oldwharf', 'Puddingstone', 'Quayside', 'Rushmere', 'Sandhollow', 'Tannery Row', 'Underhill',
  'Vinegate', 'Wheatley Cross', 'Yewbank', 'Bellmoor', 'Clayhithe', 'Dewfield', 'Elmstead', 'Frostwick',
];
const OLD_NICKS = [
  'Blues', 'Reds', 'Greens', 'Golds', 'Silvers', 'Ambers', 'Violets', 'Herons', 'Otters', 'Kestrels',
  'Larks', 'Stags', 'Hares', 'Badgers', 'Swifts', 'Wrens', 'Falcons', 'Comets', 'Sparks', 'Pioneers',
  'Mariners', 'Lanterns', 'Oaks', 'Thistles', 'Anchors', 'Beacons', 'Martins', 'Kites', 'Plovers', 'Pikes',
];
const N = OLD_PLACES.length * OLD_NICKS.length;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
function oldParts(seed: number, id: number) {
  let a = (hashInts(seed, RNG.teamNames, 1) % N) | 1;
  while (gcd(a, N) !== 1) a = (a + 2) % N;
  const b = hashInts(seed, RNG.teamNames, 2) % N;
  const k = (a * ((Math.max(1, id) - 1) % N) + b) % N;
  return { place: OLD_PLACES[k % OLD_PLACES.length], nick: OLD_NICKS[Math.floor(k / OLD_PLACES.length)] };
}

const swap = new Map(REPLACED_WORDS.map(([o, n]) => [o, n]));
assert.equal(REPLACED_WORDS.length, swap.size, 'each word replaced once');
for (const [o, n, why] of REPLACED_WORDS) {
  assert.ok(OLD_PLACES.includes(o) || OLD_NICKS.includes(o), `${o} was in the original lists`);
  assert.ok(why.length > 10, `${o}: reason documented`);
  assert.ok(!OLD_PLACES.includes(n) && !OLD_NICKS.includes(n), `${n}: a new word, not an existing one`);
}
const removed = new Set(swap.keys());
const SEEDS = 2000, IDS = 1200;
let kept = 0, renamed = 0;
for (let s = 0; s < SEEDS; s++) {
  const seed = hashInts(0xd12, s);
  const seen = new Set<string>();
  for (let id = 1; id <= IDS; id++) {
    const o = oldParts(seed, id), n = teamNameParts(seed, id);
    const name = teamIdentityName({ seed }, { id, d: 1 })!;
    if (!removed.has(o.place) && !removed.has(o.nick)) {
      assert.deepEqual(n, o, `seed ${seed} id ${id}: unchanged name`);
      kept++;
    } else {
      assert.deepEqual(n, { place: swap.get(o.place) ?? o.place, nick: swap.get(o.nick) ?? o.nick }, `seed ${seed} id ${id}: only the replaced word changes`);
      renamed++;
    }
    assert.ok(!removed.has(n.place) && !removed.has(n.nick), 'no replaced word remains');
    assert.equal(name, `${n.place} ${n.nick}`);
    seen.add(name);
  }
  assert.equal(seen.size, IDS, `seed ${seed}: ${IDS} distinct names`);
  assert.equal(teamIdentityName({ seed }, { id: 7, d: 0 }), teamIdentityName({ seed }, { id: 7, d: 3 }), 'deterministic, department-independent short name');
}
// Spot check of the full form and of a fixed seed (deterministic across runs and devices).
assert.match(teamIdentityFullName({ seed: 1 }, { id: 1, d: 0 })!, /^\S.* Children \S+$/);
const total = SEEDS * IDS;
console.log(`league-names: ${SEEDS} seeds x ${IDS} ids: ${kept} names unchanged (${(100 * kept / total).toFixed(1)} %), ${renamed} renamed only in a replaced word, all unique; ${REPLACED_WORDS.length} words replaced`);
