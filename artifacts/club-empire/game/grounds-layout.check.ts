import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isFeatureEnabled } from './contracts';
import {
  ACADEMY_PLOT, CAR_D, CAR_W, FIELD_COLUMNS, GROUND_FACILITIES, LAND_MARGIN, OFFICE_PLOTS, PARKING_HEDGE, SENIOR_ORIGIN, SERVICE_PLOTS, TIER_STEPS,
  groundsLayoutV2, landRectRC, pitchPlot, rectInside, rectsOverlap, standGeometry, type Rect,
} from './grounds';

// Round 3 TF-A-02 (flag grounds.layoutV2): roads, paths and parking stay inside the club's land for every
// field count and every parking / stand level; arriving cars stay on the road. Display only: plots unchanged.

assert.equal(isFeatureEnabled('grounds.layoutV2'), false, 'grounds.layoutV2 is OFF by default');

// RC (flag OFF) reproduces the TF-A observation: the road and path leave the land; parking runs onto the road.
{
  const land = landRectRC(1);
  assert.equal(rectInside({ x: -27, y: 19, w: 26, d: 1.6 }, land), false, 'RC access road sticks out west/south (observation 2)');
  assert.equal(rectInside({ x: -2.6, y: -1, w: 1.4, d: land.d - 8 }, land), false, 'RC path runs 9 units past the south edge');
  const rcParking = { x: -14, y: 15, w: 8, d: 3 + Math.log2(8) * 0.8 };
  assert.ok(rectsOverlap(rcParking, { x: -27, y: 19, w: 26, d: 1.6 }), 'RC parking at level 7 covers the road');
}

const FIELD_COUNTS = [0, 1, 2, 3, 4, 5, 7, 8, 9, 12, 13, 17, 40, 999, 10_000, 1_000_000];
const PARKING_LEVELS = [...new Set([0, ...TIER_STEPS, 2, 4, 5, 7, 9, 15, 20, 31, 50, 63, 100, 255, 1000, 1e6, 1e9])].sort((a, b) => a - b);
const hedged = (p: Rect): Rect => ({ x: p.x - PARKING_HEDGE, y: p.y - PARKING_HEDGE, w: p.w + 2 * PARKING_HEDGE, d: p.d + 2 * PARKING_HEDGE });
const atPoint = (x: number, y: number, r = 0.3): Rect => ({ x: x - r, y: y - r, w: 2 * r, d: 2 * r });
const parkingBase = SERVICE_PLOTS.find(p => p.key === 'parking')!;
let cases = 0;

for (const pitches of FIELD_COUNTS) {
  let lastArea = -1;
  const rows = Math.max(1, Math.ceil(pitches / FIELD_COLUMNS));
  for (const level of PARKING_LEVELS) {
    const L = groundsLayoutV2(pitches, level);
    const where = `${pitches} fields, parking ${level}`;
    const { land, road } = L;
    // Land: the RC land, widened only where the HQ plot would otherwise stick out.
    const rc = landRectRC(pitches);
    assert.ok(land.x === rc.x && land.y === rc.y && land.d === rc.d && land.w >= rc.w, `${where}: land extends RC land`);
    // Every road, path, lot and gate post is inside the land (with a margin for the drawn ones).
    for (const [name, r] of [['road', road], ['plaza', L.plaza], ['office street', L.officeStreet], ['office link', L.officeLink],
      ...L.paths.map((p, i) => [`path ${i}`, p] as const)] as const) {
      assert.ok(rectInside(r, land, name === 'road' || name.startsWith('path') && r.x === land.x ? 0 : LAND_MARGIN), `${where}: ${name} inside the land ${JSON.stringify(r)}`);
      assert.ok(r.w > 0 && r.d > 0, `${where}: ${name} has an area`);
    }
    assert.ok(road.y + road.d <= land.y + land.d - LAND_MARGIN + 1e-9, `${where}: road keeps off the south edge`);
    for (const post of L.entrance.posts) assert.ok(rectInside(post, land), `${where}: gate post inside the land`);
    for (const post of L.entrance.posts) assert.ok(!rectsOverlap(hedged(L.parking), post), `${where}: parking hedge clear of the gate posts`);
    assert.equal(road.x, land.x, `${where}: the road starts at the land edge (gated entrance)`);
    // Parking (drawn area + hedges) inside the land, never on the road, and always covers its unchanged plot.
    assert.ok(rectInside(hedged(L.parking), land, LAND_MARGIN - 1e-9), `${where}: parking with hedges inside the land ${JSON.stringify(L.parking)}`);
    assert.ok(!rectsOverlap(hedged(L.parking), road), `${where}: parking stays off the road`);
    assert.ok(L.parking.x <= parkingBase.x && L.parking.y === parkingBase.y && Math.abs(L.parking.x + L.parking.w - (parkingBase.x + parkingBase.w)) < 1e-9
      && L.parking.d >= parkingBase.d, `${where}: drawn parking contains its plot`);
    const area = L.parking.w * L.parking.d;
    assert.ok(area >= lastArea, `${where}: parking never shrinks with a higher level`);
    lastArea = area;
    if (level === 0) assert.deepEqual(L.parking, { x: parkingBase.x, y: parkingBase.y, w: parkingBase.w, d: parkingBase.d }, `${where}: empty lot = plot`);
    // The road is connected: it ends at the promenade, which crosses or reaches it.
    const prom = L.paths[2];
    assert.ok(Math.abs(road.x + road.w - (prom.x + prom.w)) < 1e-9 && prom.y + prom.d >= road.y + road.d - 1e-9, `${where}: road joins the promenade`);
    // Promenade reaches the last row of fields (not past the land).
    assert.ok(prom.y + prom.d >= (rows - 1) * 12 + 8, `${where}: promenade runs along every field row`);
    // Animated cars: every position of the car body is on the road surface.
    for (const lane of L.cars.lanes) for (const u of [L.cars.x0, (L.cars.x0 + L.cars.x1) / 2, L.cars.x1]) {
      assert.ok(rectInside({ x: u, y: lane, w: CAR_W, d: CAR_D }, road), `${where}: car at x ${u}, lane ${lane} on the road`);
    }
    assert.ok(L.cars.x0 < L.cars.x1 && L.cars.lanes.length === 2 && L.cars.lanes[1] >= L.cars.lanes[0] + CAR_D, `${where}: two separate lanes, driving in`);
    for (const post of L.entrance.posts) assert.ok(L.cars.x0 >= post.x + post.w, `${where}: cars start east of the gate posts (never drawn under them)`);
    // Trees stand on the land, not on the road or the parking.
    for (const [x, y] of L.trees) {
      assert.ok(rectInside(atPoint(x, y), land), `${where}: tree (${x}, ${y}) inside the land`);
      assert.ok(!rectsOverlap(atPoint(x, y, 0.1), road) && !rectsOverlap(atPoint(x, y, 0.1), hedged(L.parking)), `${where}: tree (${x}, ${y}) off road and parking`);
    }
    // Building plots are unchanged and all inside the land; the road crosses none of them.
    const plots: [string, Rect][] = [
      ...GROUND_FACILITIES.map(f => [f.key, f] as [string, Rect]), ...OFFICE_PLOTS.map(o => [o.key, o] as [string, Rect]),
      ...SERVICE_PLOTS.map(s => [s.key, s] as [string, Rect]), ['academy', ACADEMY_PLOT],
      ['stadium site', { x: SENIOR_ORIGIN.x - 1.2, y: SENIOR_ORIGIN.y - 1.2, w: 8.4, d: 10.4 }],
    ];
    for (const [name, r] of plots) {
      assert.ok(rectInside(r, land), `${where}: ${name} plot inside the land`);
      assert.ok(!rectsOverlap(r, road), `${where}: road clear of the ${name} plot`);
    }
    // Fields: first row and the last field are inside; the road never crosses a field (with its border).
    for (const i of new Set([0, Math.min(3, Math.max(0, pitches - 1)), Math.max(0, pitches - 1)])) {
      if (pitches === 0) break;
      const p = pitchPlot(i), border = { x: p.x - 0.5, y: p.y - 0.5, w: 7, d: 9 };
      assert.ok(rectInside(border, land), `${where}: field ${i + 1} inside the land`);
      assert.ok(!rectsOverlap(border, road) && !rectsOverlap(border, prom), `${where}: road and promenade clear of field ${i + 1}`);
    }
    cases++;
  }
}

// Stadium growth (all visual stages, stand levels 0..100 on every side): the bowl, its corner fills and
// floodlight masts stay inside the land and off the road; up to level 50 they also leave the parking free.
for (const lv of [0, 1, 2, 3, 5, 6, 11, 12, 20, 30, 50, 75, 100]) {
  const dep = standGeometry(lv).depth;
  const O = SENIOR_ORIGIN, mast = dep + 0.6;
  const bowl: Rect = { x: O.x - 0.2 - dep, y: O.y - 0.2 - dep, w: 6.4 + 2 * dep, d: 8.4 + 2 * dep };
  const masts: Rect = { x: O.x - mast, y: O.y - mast, w: 6 + 2 * mast, d: 8 + 2 * mast };
  for (const pitches of [1, 5, 1_000_000]) {
    const L = groundsLayoutV2(pitches, 1000);
    assert.ok(rectInside(bowl, L.land), `stands level ${lv}: stadium bowl inside the land`);
    assert.ok(!rectsOverlap(bowl, L.road) && !rectsOverlap(masts, L.road), `stands level ${lv}: stadium clear of the road`);
    if (lv <= 50) assert.ok(!rectsOverlap(bowl, hedged(L.parking)), `stands level ${lv}: stadium clear of the parking`);
  }
}

// Flag OFF keeps the RC geometry in Grounds.tsx (source scan; the V2 branch is only taken with the flag).
{
  const src = readFileSync('components/Grounds.tsx', 'utf8');
  for (const rc of ['quad(-27, 19, 26, 1.6)', 'quad(-2.6, -1, 1.4, landD - 8)', 'x0={-26} x1={-10} y={19.2 + (i % 2) * 0.6}', 'sp.d += Math.log2(lv + 1) * 0.8',
    '[[-19, -8], [-14, -8.2], [-9.5, -8], [-2.5, -8], [11, -8], [-19.4, 13], [-19.6, 19], [-1.8, 20], [-3, 6]]']) {
    assert.ok(src.includes(rc), `flag OFF path still draws the RC geometry: ${rc}`);
  }
  assert.ok(/useFeatureFlag\('grounds\.layoutV2'\)/.test(src) && /layoutV2 \? groundsLayoutV2\(count, parkingLevel\)/.test(src), 'V2 layout only with grounds.layoutV2');
  assert.ok(src.includes('x0={lay.cars.x0} x1={lay.cars.x1} y={lay.cars.lanes[i % 2]}'), 'arriving cars follow the V2 road lanes');
}

console.log(`grounds-layout: ${cases} layout cases (${FIELD_COUNTS.length} field counts × ${PARKING_LEVELS.length} parking levels) + stadium growth + flag-off scan OK`);
