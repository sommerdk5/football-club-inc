import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { act, advance, createGame, leagueEligibility, parseSave, type Game } from './engine';
import { boundCamera, cameraViewport, groupLabel, trainingOrder, visualTier, visualStages, GROUND_FACILITIES, HIDDEN_ON_MAP, facilityGeometry, fitCamera, groundsState, pitchOccupancy, pitchPlot, plotBounds, pointInPolygon, prismOutline, project, standGeometry, unproject, visiblePitchPlots, worldBounds, zoomCamera } from './grounds';

const initial = createGame(0);
const original = JSON.stringify(initial);
assert.equal(groundsState(initial).stadiumBuilt, false);
assert.equal(groundsState(initial).pitchCount, 1);
assert.equal(groundsState(initial).academyBuilt, false);
assert.equal(groundsState(initial).cars, 0);
assert.equal(groundsState(initial).attendance, 0);
assert.equal(groundsState(initial).report, undefined);
for (const [x, y] of [[0, 0], [-30, 50], [1e7, 3e7], [9.2, -4.7]]) {
  const p = project(x, y), back = unproject(p.x, p.y);
  assert.ok(Math.abs(back.x - x) < 1e-7 && Math.abs(back.y - y) < 1e-7);
}

const start = performance.now();
for (const n of [1, 2, 4, 5, 25, 999, 10_000, 1_000_000]) {
  const all = visiblePitchPlots(n, worldBounds(n));
  assert.ok(all.length <= 48, `bounded scene for ${n} fields`);
  assert.equal(all.reduce((sum, p) => sum + p.count, 0), n, 'overview represents every purchased field exactly once');
  assert.equal(all[0].first, 0);
  assert.equal(all.at(-1)!.last, n - 1);
  for (let i = 1; i < all.length; i++) assert.equal(all[i].first, all[i - 1].last + 1);
  for (const index of new Set([0, Math.floor(n / 2), n - 1])) {
    const p = pitchPlot(index);
    const focus = plotBounds(p.x, p.y, p.w, p.d, 24);
    const detail = visiblePitchPlots(n, focus);
    assert.ok(detail.some(q => q.count === 1 && q.first === index), `exact field ${index + 1} reachable`);
    assert.ok(detail.length <= 48);
  }
  const fit = fitCamera(worldBounds(n), 375, 390);
  assert.ok(Number.isFinite(fit.scale) && fit.scale > 0);
}
const layoutMs = performance.now() - start;
assert.deepEqual(visiblePitchPlots(0, worldBounds(0)), []);
assert.deepEqual(visiblePitchPlots(1e6, { x: 1e12, y: 1e12, width: 100, height: 100 }), []);
assert.equal(pointInPolygon(project(3, 4), prismOutline(0, 0, 6, 8, 0)), true);
assert.equal(pointInPolygon({ x: -130, y: 5 }, prismOutline(0, 0, 6, 8, 0)), false, 'AABB corner is not part of the isometric pitch');
const roof = project(-3, -2);
assert.equal(pointInPolygon({ x: roof.x, y: roof.y - 20 }, prismOutline(-6, -4, 4, 3, 30)), true);
for (const n of [1, 6, 12, 20, 99, 1000]) {
  assert.ok(standGeometry(n + 1).depth > standGeometry(n).depth);
  assert.ok(standGeometry(n + 1).tierHeight > standGeometry(n).tierHeight);
  assert.ok(facilityGeometry('lockers', n + 1, 2.3).height > facilityGeometry('lockers', n, 2.3).height);
  assert.ok(facilityGeometry('lockers', n + 1, 2.3).depth > facilityGeometry('lockers', n, 2.3).depth);
}

const camera = { x: -25, y: 93, scale: 0.8 }, finger = { x: 87, y: -63 };
const zoom = zoomCamera(camera, 1.8, finger, 0.01);
assert.ok(Math.abs((camera.x + finger.x / camera.scale) - (zoom.x + finger.x / zoom.scale)) < 1e-9);
assert.ok(Math.abs((camera.y + finger.y / camera.scale) - (zoom.y + finger.y / zoom.scale)) < 1e-9);
assert.equal(zoomCamera(camera, 1e6, finger, 0.01).scale, 3);
assert.equal(zoomCamera(camera, 1e-9, finger, 0.01).scale, 0.01);
assert.equal(cameraViewport(camera, 375, 390).width, 375 / camera.scale);
assert.deepEqual(boundCamera({ x: 1e9, y: -1e9, scale: 10 }, { x: -10, y: 0, width: 20, height: 20 }), { x: 10, y: 0, scale: 3 });

const club = createGame(0);
club.cash = 149;
assert.strictEqual(act(club, { type: 'build-stadium' }).game, club);
assert.strictEqual(act(club, { type: 'stadium', key: 'north' }).game, club, 'stands cannot bypass the stadium purchase');
club.cash = 150;
const owned = act(club, { type: 'build-stadium' }).game;
assert.equal(owned.cash, 0);
assert.equal(owned.stadiumOwned, true);
assert.equal(groundsState(owned).stadiumBuilt, true);
assert.equal(owned.stadium.north, 0, 'stadium construction does not invent a purchased stand');
assert.strictEqual(act(owned, { type: 'build-stadium' }).game, owned, 'no repeat charge');
assert.equal(leagueEligibility(owned).eligible, false, 'stadium alone does not unlock the league');

function seniorClub(): Game {
  const g = createGame(0);
  g.unlocked = [true, true, true, true, true];
  g.teams = [1, 1, 1, 1, 1];
  g.players = Array.from({ length: 11 }, (_, i) => ({ id: i + 1, name: `Senior ${i + 1}`, nationality: 'ZZ', department: 4, team: 0, level: 15 }));
  g.nextId = 12;
  g.facilities = { ...g.facilities, coaches: 4, balls: 20, equipment: 20, lockers: 5, pitch: 5, clubhouse: 5 };
  g.cash = 10_000;
  return g;
}
const seniors = seniorClub();
assert.equal(leagueEligibility(seniors).eligible, false, 'eleven supported seniors also need the separately purchased stadium');
assert.equal(advance(seniors, 900).league.reports.length, 0);
assert.equal(advance(seniors, 900).league.matchTimer, 0);
const eligible = act(seniors, { type: 'build-stadium' }).game;
assert.equal(leagueEligibility(eligible).eligible, true);
assert.equal(groundsState(eligible).phase, 'quiet', 'no fake matchday before any fixture');
const arriving = advance(eligible, 275);
assert.equal(groundsState(arriving).phase, 'arriving');
assert.ok(groundsState(arriving).attendance > 0);
assert.equal(groundsState(arriving).cars, 0, 'unowned parking has no cars');
arriving.stadium.parking = 1;
assert.ok(groundsState(arriving).cars <= groundsState(arriving).parkingSpaces);
const played = advance(arriving, 25);
assert.equal(groundsState(played).phase, 'matchday');
assert.equal(groundsState(played).report?.id, played.league.reports.at(-1)?.id);
assert.equal(played.league.reports.at(-1)?.activeAt, 300);
assert.equal(groundsState(advance(played, 13)).phase, 'quiet');
assert.equal(groundsState(advance(played, 13)).cars, 0);
const batched = advance(eligible, 610);
assert.equal(batched.league.reports.at(-1)?.activeAt, 600, 'timestamp belongs to the actual event, not end of a simulation batch');
const oldReport = JSON.parse(JSON.stringify(played)) as Game;
delete oldReport.league.reports[0].activeAt;
assert.equal(groundsState(oldReport).phase, 'quiet', 'loading a historical result does not fabricate a live match');
assert.equal(groundsState({ ...played, players: played.players.slice(0, 10) }).attendance, 0);

for (const level of [1, 2, 8, 32]) {
  const state = groundsState({ ...owned, stadium: { ...owned.stadium, east: level } });
  assert.deepEqual(state.stands, { north: 0, south: 0, east: level, west: 0 });
}
assert.equal(groundsState({ ...initial, unlocked: [true, true, true, true, false] }).academyBuilt, true);
const training = seniorClub();
training.players = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: `P${i}`, department: 0, team: Math.floor(i / 10), level: 1 }));
training.facilities.coaches = 5;
assert.deepEqual([0, 1, 2].map(i => pitchOccupancy(training, pitchPlot(i)).players), [10, 10, 5]);
assert.deepEqual([0, 1, 2].map(i => pitchOccupancy(training, pitchPlot(i)).coaches), [2, 2, 1]);
const ids = [0, 1, 2].flatMap(i => pitchOccupancy(training, pitchPlot(i)).samples.map(p => p.id));
assert.equal(new Set(ids).size, ids.length, 'representative players are not cloned across fields');

for (const mode of ['fresh', 'investment', 'established'] as const) {
  const saved = JSON.parse(JSON.stringify(mode === 'established' ? played : initial));
  delete saved.stadiumOwned;
  delete saved.config.prices.stadium;
  if (mode === 'investment') saved.stadium.shop = 2;
  const migrated = parseSave(JSON.stringify(saved));
  assert.equal(migrated.stadiumOwned, mode !== 'fresh');
  assert.equal(migrated.config.prices.stadium, 150);
  assert.equal(migrated.cash, saved.cash, 'no charge when migrating old investments');
  // Identity and levels survive; legacy seniors only gain a starting career age.
  assert.deepEqual(migrated.players.map(({ age: _a, ...p }) => p), saved.players);
  assert.ok(migrated.players.every(p => p.department !== 4 || p.age === migrated.config.seniorStartAge));
  assert.deepEqual(migrated.stadium, saved.stadium);
  assert.deepEqual(migrated.league.reports, saved.league.reports);
  assert.equal(parseSave(JSON.stringify(migrated)).stadiumOwned, migrated.stadiumOwned);
}
assert.equal(parseSave(JSON.stringify(initial)).stadiumOwned, false);
assert.throws(() => parseSave(JSON.stringify({ ...initial, stadiumOwned: 'yes' })), /not been overwritten/);
assert.equal(JSON.stringify(initial), original, 'presentation helpers never mutate the original save');
console.log(`grounds checks passed; exact/culling layout queries through 1,000,000 fields took ${layoutMs.toFixed(2)}ms (not a native FPS measurement)`);

// Pitch signs show real department/team users, Senior first, teams kept together.
const mixed = createGame(0);
mixed.players = [
  ...Array.from({ length: 12 }, (_, i) => ({ id: 100 + i, name: `S${i}`, department: 4, team: 0, level: 5 })),
  ...Array.from({ length: 13 }, (_, i) => ({ id: 200 + i, name: `Y${i}`, department: 1, team: i < 8 ? 1 : 0, level: 2 })),
];
mixed.teams = [1, 2, 0, 0, 1];
const order = trainingOrder(mixed);
const g0 = pitchOccupancy(mixed, pitchPlot(0), order).groups;
const g1 = pitchOccupancy(mixed, pitchPlot(1), order).groups;
const g2 = pitchOccupancy(mixed, pitchPlot(2), order).groups;
assert.deepEqual(g0, [{ department: 4, team: 0, count: 10 }]);
assert.deepEqual(g1, [{ department: 4, team: 0, count: 2 }, { department: 1, team: 0, count: 5 }, { department: 1, team: 1, count: 3 }]);
assert.deepEqual(g2, [{ department: 1, team: 1, count: 5 }]);
assert.deepEqual(pitchOccupancy(mixed, pitchPlot(3), order).groups, []);
assert.equal(groupLabel(g1[0], 1), 'Senior');
assert.equal(groupLabel(g1[2], 2), 'Youth 2');
assert.equal(groupLabel({ department: 0, team: 0, count: 3 }, 1), 'Children');
assert.equal(mixed.players[0].id, 100, 'rota is a copy; save order untouched');
console.log('pitch team labels ok');

// Visual stages come only from real levels; kit/balls/coaching are not map buildings.
assert.deepEqual([0, 1, 2, 3, 5, 6, 11, 12, 500].map(visualTier), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
assert.ok(!GROUND_FACILITIES.some(f => HIDDEN_ON_MAP.includes(f.key)), 'kit, balls and coaching are not drawn as boxes');
const fresh = visualStages(createGame(0));
assert.equal(fresh.pitch, 1); assert.equal(fresh.clubhouse, 1); assert.equal(fresh.academy, 0);
assert.equal(fresh.parking, 0); assert.equal(fresh.shop, 0); assert.equal(fresh.floodlights, false);
const grown = createGame(0);
grown.facilities.pitch = 12; grown.facilities.clubhouse = 6; grown.stadium.parking = 3; grown.stadium.shop = 12;
grown.stadiumOwned = true; grown.stadium.north = 6; grown.stadium.south = 2;
const gs = visualStages(grown);
assert.deepEqual([gs.pitch, gs.clubhouse, gs.parking, gs.shop, gs.stands.north, gs.stands.south, gs.stands.east], [4, 3, 2, 4, 3, 1, 0]);
assert.equal(gs.floodlights, true);
grown.stadiumOwned = false;
assert.equal(visualStages(grown).floodlights, false, 'no stadium lights without a bought stadium');
assert.equal(visualStages(grown).stadium, 0, 'no stadium art stage without a bought stadium');
grown.stadiumOwned = true;
assert.equal(visualStages(grown).stadium, 1, 'a fresh stadium starts at the first stage');
for (const k of ['north', 'south', 'east', 'west'] as const) grown.stadium[k] = 12;
assert.equal(visualStages(grown).stadium, 4, 'landmark stage needs every stand averaging 12 levels');
console.log('visual stages ok');
