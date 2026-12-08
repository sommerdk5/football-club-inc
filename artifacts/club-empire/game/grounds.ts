/** Read-only presentation model. Nothing here mutates a save, RNG or economy. */
import type { OfficeKey } from './offices';
import { leagueEligibility, matchdayForecast, matchSeconds, type Game, type StadiumKey } from './engine';

export type Point = { x: number; y: number };
export type Bounds = Point & { width: number; height: number };
export type Camera = Point & { scale: number };
export type FacilityKey = keyof Game['facilities'];
export type GroundTarget = { kind: 'facility'; key: FacilityKey } | { kind: 'stadium'; key: StadiumKey } | { kind: 'office'; key: OfficeKey };
export type PitchPlot = {
  /** Inclusive zero-based indices. Summary plots represent real fields, not one large field. */
  first: number; last: number; count: number;
  x: number; y: number; w: number; d: number;
};
export const FIELD_COLUMNS = 4;
export const FIELD_STEP_X = 10;
export const FIELD_STEP_Y = 12;
export const FIELD_WIDTH = 6;
export const FIELD_DEPTH = 8;
export const SENIOR_ORIGIN: Point = { x: -15, y: 3 };
export const GROUND_FACILITIES: { key: FacilityKey; label: string; x: number; y: number; w: number; d: number }[] = [
  { key: 'clubhouse', label: 'Clubhouse', x: -6, y: -4, w: 4, d: 3 },
  { key: 'lockers', label: 'Changing rooms', x: -6, y: -0.6, w: 4, d: 2.3 },
  { key: 'social', label: 'SoMe center', x: 8, y: -7, w: 2, d: 2 },
  { key: 'recruitment', label: 'Recruitment', x: 4, y: -7, w: 3, d: 2 },
];
/**
 * Coaches, balls and kit are bought in the Business menu and appear as activity on
 * the pitches (coaches, balls, drills), never as separate buildings on the map.
 */
export const HIDDEN_ON_MAP: FacilityKey[] = ['coaches', 'balls', 'equipment'];

/** Visual stage from a real purchased level. 0 = not owned. Thresholds never skip a purchase. */
export const TIER_STEPS = [1, 3, 6, 12] as const;
export type Tier = 0 | 1 | 2 | 3 | 4;
export function visualTier(level: number): Tier {
  let t = 0;
  for (const step of TIER_STEPS) if (level >= step) t++;
  return t as Tier;
}
export const PITCH_STAGE = ['', 'Worn grass', 'Maintained', 'Professional', 'Elite floodlit'] as const;
export const CLUBHOUSE_STAGE = ['', 'Club pavilion', 'Brick clubhouse', 'Modern clubhouse', 'Flagship club centre'] as const;
export const ACADEMY_STAGE = ['', 'Academy house', 'Academy building', 'Talent centre', 'Elite talent campus'] as const;
export const PARKING_STAGE = ['', 'Gravel lot', 'Asphalt car park', 'Lit car park', 'Multi-storey'] as const;
export const SHOP_STAGE = ['', 'Merch stall', 'Kiosk', 'Club store', 'Megastore'] as const;
export const FOOD_STAGE = ['', 'Food cart', 'Food stalls', 'Food court', 'Food hall'] as const;

/** Academy grows with its actual teams (automatic, free), not with an invented level. */
export const academyLevel = (g: Game) => (g.unlocked[3] ? Math.max(1, g.teams[3]) : 0);

/** Every visual stage on the map, from real state only. */
export function visualStages(g: Game) {
  return {
    pitch: visualTier(g.facilities.pitch),
    clubhouse: visualTier(g.facilities.clubhouse),
    lockers: visualTier(g.facilities.lockers),
    academy: visualTier(academyLevel(g)),
    parking: visualTier(g.stadium.parking),
    shop: visualTier(g.stadium.shop),
    food: visualTier(g.stadium.food),
    stands: { north: visualTier(g.stadium.north), south: visualTier(g.stadium.south), east: visualTier(g.stadium.east), west: visualTier(g.stadium.west) },
    floodlights: g.stadiumOwned && (g.stadium.north + g.stadium.south + g.stadium.east + g.stadium.west) >= 8,
    /** Whole-ground stage from the average stand level: 1 boards & markings, 2 seat rows & flags,
     *  3 closed corners & big screen, 4 landmark arch. 0 = not built. */
    stadium: (g.stadiumOwned ? Math.max(1, visualTier(Math.floor((g.stadium.north + g.stadium.south + g.stadium.east + g.stadium.west) / 4))) : 0) as Tier,
  };
}

/** Office district: north of the clubhouse road, outside the field/stadium/academy growth area
 *  (fields grow to +y). Recruitment reuses its existing plot, so it never appears twice. */
export const DISTRICT_TOP = -18;
export const OFFICE_PLOTS: { key: Exclude<OfficeKey, 'recruitment'>; x: number; y: number; w: number; d: number }[] = [
  { key: 'hr', x: -18, y: -16.6, w: 3, d: 2.6 },
  { key: 'finance', x: -13.6, y: -16.6, w: 3, d: 2.6 },
  { key: 'scouting', x: -9.2, y: -16.6, w: 3, d: 2.6 },
  { key: 'maintenance', x: -4.8, y: -16.6, w: 3, d: 2.6 },
  { key: 'marketing', x: -0.4, y: -16.6, w: 3, d: 2.6 },
  { key: 'sponsorship', x: -18, y: -12.6, w: 3, d: 2.4 },
  { key: 'ticket', x: -13.6, y: -12.6, w: 3, d: 2.4 },
  { key: 'commercial', x: -9.2, y: -12.6, w: 3, d: 2.4 },
  { key: 'logistics', x: -4.8, y: -12.6, w: 3, d: 2.4 },
  { key: 'headquarters', x: 4.4, y: -16.8, w: 5, d: 5.6 },
];
export const ACADEMY_PLOT = { x: -11, y: -5, w: 3.5, d: 4 };
export const SERVICE_PLOTS: { key: StadiumKey; label: string; x: number; y: number; w: number; d: number }[] = [
  { key: 'food', label: 'Food', x: -18.5, y: 4, w: 2, d: 2 },
  { key: 'shop', label: 'Fan shop', x: -18.5, y: 7, w: 2, d: 2 },
  { key: 'toilets', label: 'WC', x: -18.5, y: 10, w: 2, d: 2 },
  { key: 'parking', label: 'Parking', x: -14, y: 15, w: 8, d: 3 },
  { key: 'staff', label: 'Stewards', x: -8, y: 13, w: 2, d: 2 },
  { key: 'marketing', label: 'Marketing', x: -18.5, y: 0, w: 2, d: 2 },
];

export function project(x: number, y: number): Point { return { x: (x - y) * 17, y: (x + y) * 8.5 }; }
export function unproject(x: number, y: number): Point { return { x: (x / 17 + y / 8.5) / 2, y: (y / 8.5 - x / 17) / 2 }; }
export function plotBounds(x: number, y: number, w: number, d: number, height = 0): Bounds {
  const p = [project(x, y), project(x + w, y), project(x, y + d), project(x + w, y + d)];
  const xs = p.map(v => v.x), ys = p.map(v => v.y);
  return { x: Math.min(...xs), y: Math.min(...ys) - height, width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) + height };
}
export function pitchPlot(index: number): PitchPlot {
  return { first: index, last: index, count: 1, x: (index % FIELD_COLUMNS) * FIELD_STEP_X, y: Math.floor(index / FIELD_COLUMNS) * FIELD_STEP_Y, w: FIELD_WIDTH, d: FIELD_DEPTH };
}
export const intersects = (a: Bounds, b: Bounds) => a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y;
export function prismOutline(x: number, y: number, w: number, d: number, h: number): Point[] {
  const a = project(x, y), b = project(x + w, y), c = project(x + w, y + d), e = project(x, y + d);
  return [{ x: a.x, y: a.y - h }, { x: b.x, y: b.y - h }, b, c, e, { x: e.x, y: e.y - h }];
}
export function pointInPolygon(p: Point, vertices: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const a = vertices[i], b = vertices[j];
    if (((a.y > p.y) !== (b.y > p.y)) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
/** Smooth positive visual growth; high upgrades do not hit a fake visual ceiling. */
export function standGeometry(level: number) {
  return { depth: 0.8 + Math.log2(level + 1) * 0.45, tiers: Math.min(4, level),
    tierHeight: 5 + Math.log2(level + 1) * 2 };
}
export function facilityGeometry(key: FacilityKey, level: number, baseDepth: number) {
  const t = visualTier(level);
  return { height: level ? 10 + Math.log2(level + 1) * 7 : 0,
    depth: baseDepth + (key === 'lockers' && level > 0 ? 1 - 1 / (level + 1) : 0),
    /** Clubhouse footprint widens with its stage (uses the space freed by kit/ball/coach boxes). */
    width: key === 'clubhouse' ? [4, 3, 3.6, 4.4, 5][t] : undefined,
    tier: t };
}

/** O(visible plots), including for millions of purchased fields. Never create an array of every field. */
export function visiblePitchPlots(count: number, viewport: Bounds, budget = 48): PitchPlot[] {
  if (count <= 0) return [];
  const rows = Math.ceil(count / FIELD_COLUMNS);
  const corners = [unproject(viewport.x, viewport.y), unproject(viewport.x + viewport.width, viewport.y),
    unproject(viewport.x, viewport.y + viewport.height), unproject(viewport.x + viewport.width, viewport.y + viewport.height)];
  const r0 = Math.max(0, Math.floor((Math.min(...corners.map(p => p.y)) - FIELD_DEPTH) / FIELD_STEP_Y));
  const r1 = Math.min(rows - 1, Math.ceil(Math.max(...corners.map(p => p.y)) / FIELD_STEP_Y));
  if (r1 < r0) return [];
  const c0 = Math.max(0, Math.floor((Math.min(...corners.map(p => p.x)) - FIELD_WIDTH) / FIELD_STEP_X));
  const c1 = Math.min(FIELD_COLUMNS - 1, Math.ceil(Math.max(...corners.map(p => p.x)) / FIELD_STEP_X));
  if (c1 < c0) return [];
  const result: PitchPlot[] = [];
  // Group complete rows in distant views. Labels always retain the exact number.
  const rowSpan = Math.pow(2, Math.max(0, Math.ceil(Math.log2(((r1 - r0 + 1) * FIELD_COLUMNS) / Math.max(8, budget - 4)))));
  if (rowSpan === 1) {
    for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) {
      const index = row * FIELD_COLUMNS + col;
      if (index >= count) break;
      const plot = pitchPlot(index);
      if (intersects(plotBounds(plot.x, plot.y, plot.w, plot.d, 24), viewport)) result.push(plot);
    }
  } else {
    for (let row = Math.floor(r0 / rowSpan) * rowSpan; row <= r1; row += rowSpan) {
      const first = row * FIELD_COLUMNS;
      const last = Math.min(count - 1, (row + rowSpan) * FIELD_COLUMNS - 1);
      const actualRows = Math.ceil((last - first + 1) / FIELD_COLUMNS);
      const actualCols = Math.min(FIELD_COLUMNS, last - first + 1);
      const plot = { first, last, count: last - first + 1, x: 0, y: row * FIELD_STEP_Y,
        w: (actualCols - 1) * FIELD_STEP_X + FIELD_WIDTH, d: (actualRows - 1) * FIELD_STEP_Y + FIELD_DEPTH };
      if (intersects(plotBounds(plot.x, plot.y, plot.w, plot.d, 24), viewport)) result.push(plot);
    }
  }
  return result;
}

export function worldBounds(pitches: number, home = false, padding = 0): Bounds {
  const n = home ? Math.min(pitches, FIELD_COLUMNS) : pitches;
  const cols = Math.min(FIELD_COLUMNS, Math.max(1, n)), rows = Math.max(1, Math.ceil(n / FIELD_COLUMNS));
  return plotBounds(-20 - padding, DISTRICT_TOP - padding, 20 + (cols - 1) * FIELD_STEP_X + FIELD_WIDTH + 3 + padding * 2,
    -DISTRICT_TOP + Math.max(20, (rows - 1) * FIELD_STEP_Y + FIELD_DEPTH + 3) + padding * 2, 60);
}
export function cameraViewport(camera: Camera, width: number, height: number): Bounds {
  return { x: camera.x - width / (2 * camera.scale), y: camera.y - height / (2 * camera.scale), width: width / camera.scale, height: height / camera.scale };
}
export function fitCamera(bounds: Bounds, width: number, height: number): Camera {
  return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2,
    scale: Math.min(2.5, Math.max(1e-10, Math.min(width / (bounds.width + 48), height / (bounds.height + 48)))) };
}
export function boundCamera(camera: Camera, bounds: Bounds): Camera {
  return { x: Math.max(bounds.x, Math.min(bounds.x + bounds.width, camera.x)),
    y: Math.max(bounds.y, Math.min(bounds.y + bounds.height, camera.y)), scale: Math.min(3, Math.max(1e-10, camera.scale)) };
}
/** Anchor is a screen point relative to the viewport centre. */
export function zoomCamera(camera: Camera, factor: number, anchor: Point, minScale: number): Camera {
  const scale = Math.min(3, Math.max(minScale, camera.scale * factor));
  return { x: camera.x + anchor.x / camera.scale - anchor.x / scale,
    y: camera.y + anchor.y / camera.scale - anchor.y / scale, scale };
}

export function groundsState(g: Game) {
  const eligible = leagueEligibility(g).eligible;
  const timer = g.league.matchTimer, duration = matchSeconds(g);
  const report = g.league.reports[g.league.reports.length - 1];
  // No save fields or imaginary match simulation: a short celebration follows
  // each actual report; approaching the real timer brings supporters in.
  const justPlayed = report?.activeAt !== undefined && g.activeSeconds >= report.activeAt && g.activeSeconds - report.activeAt < 12;
  const phase: 'quiet' | 'arriving' | 'matchday' = !eligible ? 'quiet'
    : timer >= Math.max(0, duration - 30) ? 'arriving'
    : justPlayed && timer < 12 ? 'matchday' : 'quiet';
  const attendance = phase === 'matchday' ? report!.attendance : phase === 'arriving' ? matchdayForecast(g).attendance : 0;
  const stadiumBuilt = g.stadiumOwned;
  const parkingSpaces = g.stadium.parking * g.config.parkingPerLevel;
  const cars = phase === 'quiet' ? 0 : Math.min(parkingSpaces, Math.ceil(attendance * g.config.parkingRatio));
  return { pitchCount: g.facilities.pitch, playerCount: g.players.length, coachCount: g.facilities.coaches,
    academyBuilt: g.unlocked[3], changingRooms: g.facilities.lockers,
    stadiumBuilt, stands: { north: g.stadium.north, south: g.stadium.south, east: g.stadium.east, west: g.stadium.west },
    phase, attendance, parkingSpaces, cars, report: phase === 'matchday' ? report : undefined };
}

/** Index range for a real group, without duplicating the roster on every field. */
export const DEPT_SHORT = ['Children', 'Youth', 'Talent', 'Academy', 'Senior'] as const;
export type PitchGroup = { department: number; team: number; count: number };

/** Training rota: Senior first, then Academy → Children, each team kept together. Read-only copy. */
export function trainingOrder(g: Game) {
  return g.players.slice().sort((a, b) => b.department - a.department || a.team - b.team || a.id - b.id);
}

/** Contiguous team groups inside a slice of the rota (a team can span pitches; pitches can be shared). */
export function groupsOf(players: Game['players']): PitchGroup[] {
  const out: PitchGroup[] = [];
  for (const p of players) {
    const last = out[out.length - 1];
    if (last && last.department === p.department && last.team === p.team) last.count++;
    else out.push({ department: p.department, team: p.team, count: 1 });
  }
  return out;
}

export const groupLabel = (g: PitchGroup, teams: number) =>
  g.department === 4 || teams <= 1 ? DEPT_SHORT[g.department] : `${DEPT_SHORT[g.department]} ${g.team + 1}`;

export function pitchOccupancy(g: Game, plot: PitchPlot, order: Game['players'] = trainingOrder(g)) {
  const places = 10; // existing pitch capacity, not a new resource rule
  const first = plot.first * places, end = (plot.last + 1) * places;
  const users = order.slice(first, Math.min(end, order.length));
  return {
    players: users.length,
    coaches: Math.max(0, Math.min(g.facilities.coaches, (plot.last + 1) * 2) - plot.first * 2),
    samples: users.slice(0, 10),
    groups: groupsOf(users),
  };
}

/** Main-club focus area (clubhouse, academy, stadium, first row of fields) without the office quarter.
 *  Pure layout helper for the Home camera; Whole club still uses worldBounds. */
export function coreBounds(_pitches: number, padding = 0): Bounds {
  // Home focuses the clubhouse and first real field, not every future grid
  // column. The whole-club control still uses worldBounds, including offices.
  return plotBounds(-9 - padding, -7 - padding, 16 + padding * 2, 14 + padding * 2, 46);
}
/** Responsive map size from the window: taller on tall phones, bounded on small/landscape/tablet. */
export function mapSize(width: number, height: number) {
  const landscape = width > height;
  const W = Math.round(Math.min(width - 28, landscape ? 900 : 760));
  const target = landscape ? height * 0.78 : height * 0.64;
  const H = Math.round(Math.max(landscape ? 280 : 340, Math.min(landscape ? 560 : 720, target, W * 1.5)));
  return { W, H };
}

// ---------------------------------------------------------------------------------------------
// TF-A-02 (flag grounds.layoutV2): roads, paths and parking inside the club's land. Display only:
// the plots, what is built, costs and capacity are unchanged. With the flag OFF Grounds.tsx keeps
// the RC geometry (roads past the west/south edge, parking growing over the access road).
// ---------------------------------------------------------------------------------------------
/** Axis-aligned rectangle in world units (x east, y south), the same shape `quad` draws. */
export type Rect = { x: number; y: number; w: number; d: number };
/** Gap kept between anything drawn on the land and the land's edge. */
export const LAND_MARGIN = 0.2;
/** Parking stage 3+ draws a 0.4-deep hedge on its north and south sides (GroundsArt.ParkingArt). */
export const PARKING_HEDGE = 0.4;
/** The parking plot itself (SERVICE_PLOTS) is unchanged; only how far its drawing grows. */
const PARKING_BASE = SERVICE_PLOTS.find(p => p.key === 'parking')!;
/** Headquarters is the eastern-most building plot (x 4.4–9.4): the land always contains it. */
const HQ_PLOT = OFFICE_PLOTS.find(p => p.key === 'headquarters')!;

/** RC land plane (Grounds.tsx): x from -20, y from DISTRICT_TOP, grows with field columns/rows. */
export function landRectRC(pitches: number): Rect {
  const cols = Math.min(FIELD_COLUMNS, Math.max(1, pitches)), rows = Math.max(1, Math.ceil(pitches / FIELD_COLUMNS));
  return { x: -20, y: DISTRICT_TOP, w: 20 + (cols - 1) * FIELD_STEP_X + FIELD_WIDTH + 3, d: -DISTRICT_TOP + Math.max(20, (rows - 1) * FIELD_STEP_Y + 11) };
}

export const rectInside = (inner: Rect, outer: Rect, margin = 0) =>
  inner.x >= outer.x + margin - 1e-9 && inner.y >= outer.y + margin - 1e-9
  && inner.x + inner.w <= outer.x + outer.w - margin + 1e-9 && inner.y + inner.d <= outer.y + outer.d - margin + 1e-9;
export const rectsOverlap = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.d && a.y + a.d > b.y;

export type GroundsLayoutV2 = {
  land: Rect;
  /** Paved access road: enters at the land's west edge (a gated driveway) and ends at the promenade. */
  road: Rect;
  /** Where the road meets the edge of the land: gate posts stand either side. */
  entrance: { x: number; y0: number; y1: number; posts: Rect[] };
  /** Light footpaths: clubhouse road (west–east), the north link, the promenade along the fields. */
  paths: Rect[];
  /** Office quarter: plaza (only when an office is owned), street, link path. */
  plaza: Rect; officeStreet: Rect; officeLink: Rect;
  /** Drawn parking area for this level. Grows south to the road, then west, then stops. */
  parking: Rect;
  /** Animated arrival lanes (GroundsMotion.Arriver): x from x0 to x1, car body CAR_W × CAR_D. */
  cars: { x0: number; x1: number; lanes: number[] };
  trees: [number, number][];
};
export const CAR_W = 0.9, CAR_D = 0.5;
/** Gate posts (GroundsArt.Entrance): size and distance from the land edge. */
export const ENTRANCE_POST = 0.15, ENTRANCE_INSET = 0.1;

export function groundsLayoutV2(pitches: number, parkingLevel: number): GroundsLayoutV2 {
  const rc = landRectRC(pitches);
  // With one field column the RC land ends at x = 9, inside the HQ plot: widen it just enough.
  const east = Math.max(rc.x + rc.w, HQ_PLOT.x + HQ_PLOT.w + 1);
  const land: Rect = { ...rc, w: east - rc.x };
  const south = land.y + land.d;
  const rows = Math.max(1, Math.ceil(pitches / FIELD_COLUMNS));
  // The road runs just inside the south-west corner of the one-row land (south edge y = 20).
  const road: Rect = { x: land.x, y: 18.5, w: -1.2 - land.x, d: 1.3 };
  const promenadeEnd = Math.max(road.y + road.d, (rows - 1) * FIELD_STEP_Y + FIELD_DEPTH + 1);
  const paths: Rect[] = [
    { x: land.x, y: -2.2, w: land.w, d: 1.2 },
    { x: -2.6, y: -9.6, w: 1.4, d: 7.4 },
    { x: -2.6, y: -1, w: 1.4, d: Math.min(promenadeEnd, south - LAND_MARGIN) + 1 },
  ];
  const plaza: Rect = { x: -19, y: -17.4, w: Math.min(30, east - LAND_MARGIN + 19), d: 7.6 };
  // Parking: same plot and the same growth curve as RC (log2(level + 1) × 0.8), but the growth goes
  // south only until the hedge would touch the road, then west until the land edge, then stops.
  const growth = parkingLevel > 0 ? Math.log2(parkingLevel + 1) * 0.8 : 0;
  const p = PARKING_BASE;
  const south0 = Math.max(0, road.y - PARKING_HEDGE - 0.05 - (p.y + p.d));
  const dExtra = Math.min(growth, south0);
  // West limit: the hedge stays east of the gate posts (they stand ENTRANCE_INSET in from the edge).
  const westRoom = Math.max(0, p.x - (land.x + ENTRANCE_INSET + ENTRANCE_POST + LAND_MARGIN + PARKING_HEDGE));
  const wExtra = Math.min((growth - dExtra) * 1.5, westRoom);
  const parking: Rect = { x: p.x - wExtra, y: p.y, w: p.w + wExtra, d: p.d + dExtra };
  const lane = road.y + (road.d - 2 * CAR_D - 0.1) / 2;
  // Cars appear just inside the gate, so the gate posts (drawn on the ground layer) never sit on top of them.
  const cars = { x0: road.x + ENTRANCE_INSET + ENTRANCE_POST + 0.05, x1: -10, lanes: [lane, lane + CAR_D + 0.1] };
  const trees: [number, number][] = [[-19, -8], [-14, -8.2], [-9.5, -8], [-2.5, -8], [Math.min(11, east - 0.8), -8],
    [-19.4, 13], [-17.6, 13.3], [-4.2, 17.2], [-3, 6]];
  return { land, road, entrance: { x: land.x, y0: road.y, y1: road.y + road.d, posts: [
    { x: land.x + ENTRANCE_INSET, y: road.y - ENTRANCE_POST, w: ENTRANCE_POST, d: ENTRANCE_POST },
    { x: land.x + ENTRANCE_INSET, y: road.y + road.d, w: ENTRANCE_POST, d: ENTRANCE_POST }] }, paths, plaza,
    officeStreet: { x: -19, y: -13.6, w: 21, d: 0.8 }, officeLink: { x: 2.9, y: -17.2, w: 0.9, d: 8.2 }, parking, cars, trees };
}
