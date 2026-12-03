import assert from 'node:assert/strict';
import { act, advance, clubStrength, createGame, economy, parseSave, reconcile, saleValue, seniorWage, type Game } from './engine';
import { generatePlayerIdentity, identityAt, migratePlayerIdentities, NameSpaceExhaustedError, normalizePlayerName, poolSize } from './playerIdentity';
import { NAME_POOLS, validNationality, type NamePool } from './playerNames';

const normalize = normalizePlayerName;
assert.equal(normalize('  ÉMILE \t DUPONT '), normalize('E\u0301mile\u00a0Dupont'));
assert.equal(normalize('Ｆｕｌｌ Width'), normalize('full width'));
assert.equal(normalize('Straße Weiß'), normalize('STRASSE WEISS'));

// Count actual normalized strings, including duplicates across national pools.
const globalNames = new Set<string>();
const poolCounts: Record<string, number> = {};
for (const pool of NAME_POOLS) {
  const unique = new Set<string>();
  for (let index = 0; index < poolSize(pool); index++) {
    const identity = identityAt(pool, index);
    assert.equal(identity.nationality, pool.country);
    assert.ok(!/\p{N}/u.test(identity.name));
    unique.add(normalize(identity.name));
    if (pool.familyFirst) assert.ok(pool.family.some(family => identity.name.startsWith(`${family} `)));
    else assert.ok(pool.given.some(given => identity.name.startsWith(`${given} `)));
    if (pool.twoFamilies) {
      const parts = identity.name.split(' ');
      assert.equal(parts.length, 3);
      assert.notEqual(parts[1], parts[2]);
      assert.ok(pool.family.includes(parts[1]) && pool.family.includes(parts[2]));
    }
  }
  poolCounts[pool.country] = unique.size;
  for (const name of unique) globalNames.add(name);
}
assert.ok(globalNames.size >= 100_000);
console.log('Verified normalized name space', { total: globalNames.size, cultures: NAME_POOLS.length, perCountry: poolCounts });

// Exhaustive bounded collision path, including a pool whose raw entries collapse.
const tiny: NamePool[] = [{ country: 'FR', label: 'France', culture: 'test', given: ['Émile', 'E\u0301mile'], family: ['Dupont', 'DUPONT'] }];
const first = generatePlayerIdentity(4, 8, new Set(), tiny);
assert.throws(() => generatePlayerIdentity(4, 8, new Set([normalize(first.name)]), tiny), NameSpaceExhaustedError);
assert.throws(() => generatePlayerIdentity(4, 8, new Set(), []), NameSpaceExhaustedError);
const four: NamePool[] = [{ ...tiny[0], given: ['Léo', 'Jules'], family: ['Petit', 'Martin'] }];
const available = identityAt(four[0], 2);
const blocked = new Set([0, 1, 3].map(index => normalize(identityAt(four[0], index).name)));
assert.deepEqual(generatePlayerIdentity(5, 99, blocked, four), available);
assert.deepEqual(generatePlayerIdentity(5, 99, blocked, four), available);

// Starting and repeated manual/automatic recruitment create stable, diverse identities.
let club = createGame(42);
club.cash = 1_000_000;
club.facilities = { ...club.facilities, coaches: 250, balls: 1250, equipment: 1250, lockers: 125, pitch: 125, clubhouse: 125 };
const originalRng = club.rng;
for (let i = 5; i < 300; i++) club = act(club, { type: 'recruit' }).game;
assert.equal(club.players.length, 300);
assert.equal(new Set(club.players.map(p => normalize(p.name))).size, 300);
assert.ok(new Set(club.players.map(p => p.nationality)).size >= 8);
assert.ok(club.players.every(p => validNationality(p.nationality) && !/\p{N}/u.test(p.name)));
assert.equal(club.rng, originalRng, 'recruiting identities never consumes match RNG');
const known = club.players.map(p => [p.id, p.name, p.nationality]);
club.facilities.recruitment = 1;
club = advance(club, 900, true);
assert.ok(club.players.length > 300);
assert.deepEqual(club.players.slice(0, 300).map(p => [p.id, p.name, p.nationality]), known);
assert.deepEqual(parseSave(JSON.stringify(club)), club);
assert.deepEqual(reconcile(club, club.lastSeen).game.players, club.players);

// Deterministic, minimal legacy migration: preserve the first custom name/known country.
const old = createGame(123);
const legacy = JSON.parse(JSON.stringify(old));
delete legacy.identitySeed;
legacy.players.forEach((p: { nationality?: string }) => { delete p.nationality; });
legacy.players[0].name = 'Alex 1';
legacy.players[1].name = 'Émile Dupont';
legacy.players[1].nationality = 'FR';
legacy.players[2].name = ' E\u0301MILE   DUPONT ';
legacy.players[2].nationality = 'FR';
legacy.players[3].name = 'My Custom Name';
legacy.players[4].name = 'Kai 13';
legacy.cash = 1234.56;
legacy.shopReceiptIds = ['keep-receipt'];
const migrated = parseSave(JSON.stringify(legacy));
assert.equal(migrated.players[1].name, 'Émile Dupont');
assert.equal(migrated.players[1].nationality, 'FR');
assert.equal(migrated.players[2].nationality, 'FR', 'collision repair keeps an already stored nationality');
assert.equal(migrated.players[3].name, 'My Custom Name');
assert.equal(migrated.players[3].nationality, 'ZZ', 'unknown nationality is not guessed from a preserved name');
assert.ok(migrated.players.every(p => !/^(Alex 1|Kai 13)$/u.test(p.name)));
assert.equal(new Set(migrated.players.map(p => normalize(p.name))).size, 5);
assert.deepEqual(migrated, parseSave(JSON.stringify(legacy)));
assert.deepEqual(migrated, parseSave(JSON.stringify(migrated)));
const gameplayOnly = (g: Game) => {
  const copy = JSON.parse(JSON.stringify(g));
  delete copy.identitySeed;
  copy.players.forEach((p: { name?: string; nationality?: string }) => { delete p.name; delete p.nationality; });
  // League careers copy the display name/nationality (players leave g.players); not gameplay.
  copy.ls?.car?.forEach((c: { n?: string; na?: string }) => { delete c.n; delete c.na; });
  copy.ls?.alu?.forEach((a: unknown[]) => { a[1] = ''; a[2] = ''; });
  copy.ls?.tsc?.forEach((t: unknown[]) => { t[6] = ''; });
  return copy;
};
assert.deepEqual(gameplayOnly(migrated), gameplayOnly(legacy));
assert.throws(() => parseSave(JSON.stringify({ ...legacy, identitySeed: -1 })), /not been overwritten/);
assert.throws(() => parseSave(JSON.stringify({ ...legacy, players: [{ ...legacy.players[0], nationality: 'INVALID' }, ...legacy.players.slice(1)] })), /not been overwritten/);
assert.throws(() => parseSave(JSON.stringify({ ...legacy, players: [{ ...legacy.players[0], level: -1 }, ...legacy.players.slice(1)] })), /not been overwritten/);

// Every department promotion and training/selling other players preserve identity.
let developed = createGame(77);
developed.cash = 1_000_000;
developed.unlocked = [true, true, true, true, true];
developed.teams = [1, 1, 1, 1, 1];
const identity = { ...developed.players[0] };
for (let department = 0; department < 4; department++) {
  developed = act(developed, { type: 'upgrade', ids: [identity.id], amount: 'max' }).game;
  developed = act(developed, { type: 'promote', ids: [identity.id] }).game;
  const player = developed.players.find(p => p.id === identity.id)!;
  assert.equal(player.department, department + 1);
  assert.equal(player.name, identity.name);
  assert.equal(player.nationality, identity.nationality);
}
developed = act(developed, { type: 'sell', id: 2 }).game;
assert.equal(developed.players[0].name, identity.name);
assert.equal(developed.players[0].nationality, identity.nationality);

// Same gameplay state, all different identities: economics and full match outcomes agree.
let a = createGame(11);
a.stadiumOwned = true;
a.unlocked = [true, true, true, true, true];
a.teams = [1, 1, 1, 1, 1];
a.facilities = { ...a.facilities, coaches: 3, balls: 15, equipment: 15, lockers: 2, pitch: 2, clubhouse: 2 };
a.players = Array.from({ length: 11 }, (_, index) => ({
  id: index + 1, ...generatePlayerIdentity(19, index + 1, new Set()), department: 4, team: 0, level: 20, age: 18,
}));
a.nextId = 12;
const b = JSON.parse(JSON.stringify(a)) as Game;
b.players.forEach((p, index) => { p.name = `Custom preserved name ${String.fromCharCode(65 + index)}`; p.nationality = index % 2 ? 'DK' : 'JP'; });
assert.deepEqual(economy(a), economy(b));
assert.equal(clubStrength(a), clubStrength(b));
assert.equal(seniorWage(a, a.players[0]), seniorWage(b, b.players[0]));
assert.equal(saleValue(a, a.players[0]), saleValue(b, b.players[0]));
assert.deepEqual(gameplayOnly(advance(a, 3600)), gameplayOnly(advance(b, 3600)));

// Force true engine exhaustion with a temporary tiny test catalog, then restore it.
const savedPools = [...NAME_POOLS];
const testPools = NAME_POOLS as NamePool[];
try {
  const exhausted = createGame(81);
  exhausted.facilities = { ...exhausted.facilities, coaches: 2, balls: 10, equipment: 10 };
  exhausted.cash = 100;
  exhausted.players[0].name = 'Only Name';
  testPools.splice(0, testPools.length, { country: 'GB', label: 'United Kingdom', culture: 'test', given: ['Only'], family: ['Name'] });
  const snapshot = JSON.stringify(exhausted);
  const result = act(exhausted, { type: 'recruit' });
  assert.strictEqual(result.game, exhausted);
  assert.match(result.message, /No unique player names/);
  assert.equal(JSON.stringify(exhausted), snapshot, 'no charge, player, ID increment, team allocation or mutation on failure');
  exhausted.facilities.recruitment = 1;
  const automatic = advance(exhausted, 45, true);
  assert.equal(automatic.players.length, exhausted.players.length);
  assert.equal(automatic.nextId, exhausted.nextId);
  assert.ok(Math.abs(automatic.cash - (exhausted.cash + economy(exhausted).net * 45 / 60)) < 1e-9);
  assert.ok(automatic.events.some(event => event.title === 'Recruitment paused'));
} finally {
  testPools.splice(0, testPools.length, ...savedPools);
}
console.log('Player identity checks passed: actual name space, culture/order, collisions, exhaustion, migration, all promotions, saves and unchanged match/economic results.');
