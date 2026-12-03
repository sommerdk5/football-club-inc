// Direction C – club world layout + building catalogue (4 visual levels per building).
import * as THREE from 'three';
import { box, cyl, gable, pyramid, plane, vplane, dome, halfCyl, block } from './kit.js';

export const STAGES = ['Small grassroots club', 'Growing talent club', 'Professional football club', 'International football empire'];
export const IDENTITIES = {
  balanced: { label: 'Balanced (default)', slogan: null, bonus: {} },
  talent: { label: 'Talent Factory', slogan: 'TALENT FIRST', bonus: { training: 2, recruitment: 2, academy: 1 } },
  academy: { label: 'Academy Powerhouse', slogan: 'BUILT FROM WITHIN', bonus: { academy: 2, training: 1, performance: 1 } },
  community: { label: 'Community Club', slogan: 'OUR TOWN · OUR CLUB', bonus: { community: 2, food: 1 } },
  commercial: { label: 'Commercial Powerhouse', slogan: 'MEGASTORE OPEN', bonus: { shop: 2, hotel: 2, hq: 1, parking: 1 } },
  giant: { label: 'Sporting Giant', slogan: 'CHAMPIONS', bonus: { stadium: 1, plaza: 2, performance: 1 } },
};

// Plot bounds per stage [xmin, xmax, zmin, zmax] – the club area visibly expands.
export const PLOTS = [[-58, 26, -30, 50], [-60, 60, -48, 50], [-64, 80, -52, 52], [-84, 104, -56, 56]];
const NEXT_SITE = [[38, -4], [70, -2], [92, 30], null];
export const ROAD_Z = 64;

export const CATALOGUE = {
  stadium: { name: 'Stadium', pos: [0, 0], base: [1, 2, 3, 4], levels: ['Grass pitch & rail', 'Community ground', 'Club stadium (12k)', 'International arena (45k)'], desc: 'Home of the first team. Capacity drives matchday income and atmosphere.' },
  training: { name: 'Training ground', pos: [44, -16], base: [0, 2, 3, 4], levels: ['Worn practice pitch', 'Maintained pitches', 'Pro training pitches', 'Elite floodlit pitches'], desc: 'Each pitch trains one squad. Players drill here all day.' },
  clubhouse: { name: 'Clubhouse', pos: [-44, -14], base: [1, 2, 3, 4], levels: ['Club pavilion', 'Brick clubhouse', 'Modern clubhouse', 'Flagship club centre'], desc: 'Changing rooms, bar and committee room. Boosts morale and members.' },
  academy: { name: 'Academy', pos: [24, -40], base: [0, 1, 2, 3], levels: ['Academy house', 'Academy building', 'Talent centre', 'Elite talent campus'], desc: 'Develops youth players faster. Grows with academy teams.' },
  parking: { name: 'Parking', pos: [4, 40], base: [1, 2, 3, 4], levels: ['Gravel lot', 'Asphalt car park', 'Lit car park + bus bay', 'Multi-storey + bus station'], desc: 'More spaces = more matchday visitors.' },
  shop: { name: 'Fan shop', pos: [-36, 38], base: [1, 2, 3, 4], levels: ['Merch stall', 'Kiosk', 'Club store', 'Megastore'], desc: 'Sells shirts, scarves and souvenirs.' },
  food: { name: 'Food', pos: [-50, 38], base: [1, 1, 2, 4], levels: ['Food cart', 'Food stalls', 'Food court', 'Food hall'], desc: 'Matchday catering income.' },
  hq: { name: 'Headquarters', pos: [-44, -40], base: [0, 1, 2, 4], levels: ['Portakabin office', 'Office block', 'Headquarters', 'HQ tower'], desc: 'Finance, HR and marketing departments.' },
  performance: { name: 'Performance centre', pos: [0, -40], base: [0, 0, 2, 4], levels: ['Gym', 'Performance centre', 'Sports-science lab', 'Indoor dome'], desc: 'Fitness, medical and recovery.' },
  recruitment: { name: 'Recruitment', pos: [48, -40], base: [0, 1, 1, 3], levels: ['Scout hut', 'Scouting office', 'Analytics centre', 'Global scouting hub'], desc: 'Finds new talent locally and abroad.' },
  hotel: { name: 'Hotel & media', pos: [-22, -40], base: [0, 0, 1, 3], levels: ['Club café', 'Media room', 'Club hotel', 'Hotel & media centre'], desc: 'Hospitality and broadcast revenue.' },
  community: { name: 'Community park', pos: [-44, 12], base: [1, 1, 2, 2], levels: ['Playground', 'Five-a-side cage', 'Community park', 'Community hub'], desc: 'Free activities for local families. Grows the fan base.' },
  plaza: { name: 'Fan plaza', pos: [-20, 38], base: [0, 1, 2, 3], levels: ['Club statue', 'Fan plaza', 'Plaza & museum', 'Hall of fame'], desc: 'Meeting point before kick-off; museum and trophies.' },
};
const TRAIN_SLOTS = [[44, -16], [44, 2], [44, 20], [66, -16], [66, 2], [66, 20], [88, -16], [88, 2], [88, 20]];
const TRAIN_COUNT = [0, 2, 3, 5];
const TRAIN_SLOTS_COMPACT2 = [[38, -22], [52, -22], [38, -10], [52, -10], [38, 2], [52, 2], [38, 14], [52, 14]];

/**
 * Maps one real-engine timeline state (src/timeline.js) to C's building levels. 0 = not built (not drawn).
 * Rules follow CLAUDE_REVIEW/visual/harness/timeline/README.md §3; C-specific choices are documented in the README.
 */
export function stateLevels(ts) {
  const v = ts.visualStages, f = ts.facilities, o = ts.offices, base = levelsFor(ts.stage, 'balanced');
  const train = Math.max(0, f.pitch - 1), oc = o.count - (o.owned.includes('recruitment') ? 1 : 0);
  return {
    ...base,
    stadium: ts.stadiumOwned ? Math.max(2, v.stadium) : 1, pitch: Math.max(1, v.pitch), flood: v.floodlights,
    clubhouse: v.clubhouse, academy: v.academy, food: v.food, shop: v.shop, parking: Math.max(1, v.parking),
    training: Math.max(1, Math.min(4, v.pitch)), trainingCount: train,
    recruitment: o.owned.includes('recruitment') ? 1 : 0, hq: o.headquarters ? 4 : oc <= 0 ? 0 : oc <= 3 ? 1 : oc <= 6 ? 2 : 3,
    performance: 0, hotel: 0, // nothing in the engine save drives these yet
  };
}
export function levelsFor(stage, identity, override) {
  const b = IDENTITIES[identity].bonus, L = {};
  for (const k in CATALOGUE) {
    const base = CATALOGUE[k].base[stage - 1], bon = Math.min(b[k] || 0, k === 'stadium' ? 1 : 2);
    let l = base > 0 ? base + bon : (bon ? 1 : 0);
    L[k] = Math.max(0, Math.min(4, l));
  }
  L.trainingCount = stage === 1 ? 0 : TRAIN_COUNT[stage - 1] + (b.training || 0);
  L.training = Math.max(1, Math.min(4, CATALOGUE.training.base[stage - 1] || 1));
  if (override) L[override.key] = override.level;
  return L;
}

/** Builds the whole world for (stage, identity). Returns static root + marker registry for dynamic layers. */
export function buildWorld(M, stage, identity, override, fixed = null) {
  const root = new THREE.Group();
  const ctx = { M, stage, identity, markers: [], drills: [], pick: [] };
  const L = fixed ? { ...fixed } : levelsFor(stage, identity, override);
  if (fixed && override) L[override.key] = override.level;
  ctx.L = L;
  const [x0, x1, z0, z1] = PLOTS[stage - 1];

  // Ground: countryside, owned plot, roads.
  plane(root, 700, 700, M.grassOut, 0, -0.06, 0);
  fields(root, M, stage);
  box(root, x1 - x0, 0.06, z1 - z0, M.grass, (x0 + x1) / 2, -0.06, (z0 + z1) / 2);
  perimeter(root, M, stage, x0, x1, z0, z1);
  box(root, 700, 0.08, 9, M.asphalt, 0, -0.05, ROAD_Z);
  for (let x = -340; x < 340; x += 6) box(root, 3, 0.1, 0.25, M.line, x, -0.04, ROAD_Z);
  box(root, 7, 0.08, ROAD_Z - 46, M.asphalt, 4, -0.05, (ROAD_Z + 46) / 2 - 0.5);
  // paths inside the plot
  box(root, 1.6, 0.07, 54, M.path, -30, -0.03, 10);
  box(root, (stage >= 2 ? 90 : 56), 0.07, 1.6, M.path, stage >= 2 ? -15 : -28, -0.03, 30);
  if (stage >= 2) box(root, 1.6, 0.07, 20, M.path, 30, -0.03, -38 + 10);
  if (stage >= 2) box(root, 100, 0.07, 1.6, M.path, 0, -0.03, -30);

  const add = (key, fn, pos = CATALOGUE[key].pos, lvl = L[key], extra = {}) => {
    if (!lvl) return;
    const g = new THREE.Group(); g.position.set(pos[0], 0, pos[1]); if (extra.scale) g.scale.setScalar(extra.scale); root.add(g);
    const bb = (fn(g, M, lvl, ctx, extra) || [10, 6, 10]).map(v => v * (extra.scale || 1));
    ctx.pick.push({ key, level: lvl, center: new THREE.Vector3(pos[0], bb[1] / 2, pos[1]), size: new THREE.Vector3(bb[0], Math.max(bb[1], 1.5), bb[2]), group: g });
  };
  add('stadium', buildStadium);
  // timeline states can own more pitches than the stage-2 strip holds: use a compact 2-column campus (62 % scale) inside the plot
  const compact = fixed && stage === 2 && L.trainingCount > 3, slots = compact ? TRAIN_SLOTS_COMPACT2 : TRAIN_SLOTS;
  for (let i = 0; i < Math.min(L.trainingCount, slots.length); i++) add('training', buildTraining, slots[i], L.training, { i, scale: compact ? 0.62 : undefined });
  add('clubhouse', buildClubhouse); add('academy', buildAcademy); add('parking', buildParking);
  add('shop', buildShop); add('food', buildFood); add('hq', buildHQ); add('performance', buildPerformance);
  add('recruitment', buildRecruitment); add('hotel', buildHotel); add('community', buildCommunity); add('plaza', buildPlaza);

  // identity emphasis billboards by the entrance road
  const slogan = IDENTITIES[identity].slogan;
  const nb = identity === 'commercial' ? 3 : 1;
  for (let i = 0; i < nb; i++) billboard(root, M, ctx, 14 + i * 12, 54 + (i % 2) * 0.5);
  if (identity === 'talent') for (const [x, z] of TRAIN_SLOTS.slice(0, L.trainingCount)) scoutTower(root, M, x + 10, z - 5);
  if (identity === 'community') { for (let i = 0; i < 10; i++) bikeRack(root, M, -30 + (i % 5) * 1.2, 33 + Math.floor(i / 5) * 2.2); }
  if (identity === 'commercial' && stage >= 2) { ledScreen(root, M, ctx, -30, -24, Math.PI / 4); ledScreen(root, M, ctx, 32, 26, -Math.PI * 0.75); }

  // dynamic expansion: construction site on the next plot
  const site = NEXT_SITE[stage - 1]; if (site) construction(root, M, ctx, site[0], site[1]);

  trees(ctx, stage, identity, x0, x1, z0, z1);
  return { root, ctx };
}

/** Close-up: one building at one level on a small diorama tile (same builder code as the map). */
export function buildOne(M, key, lvl, identity = 'balanced') {
  const root = new THREE.Group(), ctx = { M, stage: 4, identity, markers: [], drills: [], pick: [], trees: [], L: { pitch: lvl } };
  const fn = { stadium: buildStadium, training: (g, M2, l, c) => buildTraining(g, M2, l, c, { i: 0 }), clubhouse: buildClubhouse, academy: buildAcademy, parking: buildParking, shop: buildShop, food: buildFood, hq: buildHQ, performance: buildPerformance, recruitment: buildRecruitment, hotel: buildHotel, community: buildCommunity, plaza: buildPlaza }[key];
  const g = new THREE.Group(); root.add(g); const bb = fn(g, M, lvl, ctx) || [10, 6, 10];
  const b3 = new THREE.Box3().setFromObject(g); const sx = b3.max.x - b3.min.x + 6, sz = b3.max.z - b3.min.z + 6, cx = (b3.max.x + b3.min.x) / 2, cz = (b3.max.z + b3.min.z) / 2;
  box(root, sx, 1.2, sz, M.soil, cx, -1.26, cz); box(root, sx, 0.06, sz, M.grass, cx, -0.06, cz);
  ctx.pick.push({ key, level: lvl, center: new THREE.Vector3(cx, bb[1] / 2, cz), size: new THREE.Vector3(bb[0], bb[1], bb[2]), group: g });
  return { root, ctx, box: new THREE.Box3().setFromObject(root) };
}
function fields(root, M, stage) {
  const rnd = mulberry(7); const mats = [M.field1, M.field2, M.field3];
  for (let i = 0; i < 26; i++) {
    const x = -260 + (i % 7) * 80 + rnd() * 10, z = -230 + Math.floor(i / 7) * 120 + rnd() * 10;
    if (Math.abs(x) < 130 && z > -110 && z < 100) continue;
    plane(root, 60 + rnd() * 10, 40 + rnd() * 30, mats[i % 3], x, -0.04, z, rnd() * 0.3);
  }
}
function perimeter(root, M, stage, x0, x1, z0, z1) {
  const mat = stage === 1 ? M.hedge : M.metal, h = stage === 1 ? 1.1 : 1.4;
  const seg = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az); const g = new THREE.Group(); g.position.set((ax + bx) / 2, 0, (az + bz) / 2); g.rotation.y = -Math.atan2(bz - az, bx - ax); root.add(g);
    if (stage === 1) box(g, len, h, 0.8, mat); else { box(g, len, 0.12, 0.12, mat, 0, h, 0); box(g, len, 0.12, 0.12, mat, 0, h * 0.5, 0); for (let s = -len / 2; s <= len / 2; s += 4) box(g, 0.15, h, 0.15, M.dark, s, 0, 0); if (stage === 4) box(g, len, 0.9, 0.06, M.primary, 0, 0.3, 0.08); } };
  // gap for entrance road at x≈4 on south side
  seg(x0, z1, 0, z1); seg(8, z1, x1, z1); seg(x1, z1, x1, z0); seg(x1, z0, x0, z0); seg(x0, z0, x0, z1);
  // gate pillars
  for (const gx of [-0.5, 8.5]) { box(root, 1, 3, 1, M.primary, gx, 0, z1); box(root, 1.2, 0.3, 1.2, M.secondary, gx, 3, z1); }
}

// ---------------- detail kit (v2 close-up pass) ----------------
// Framed windows with sills, doors, canopies, gutters, chimneys, roof plant, solar, planters, benches, bins.
// All static boxes -> merged by batchStatic() into the existing per-material draw calls (no extra draw calls per prop).
/** Row of framed windows on a wall whose outer face is local z = Z, centred on x (row group rotated by ry). */
function winRow(g, M, { len, n, y, h, ww, Z, x = 0, z = 0, ry = 0, frame = M.white, mull = true, sill = true }) {
  const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = ry; g.add(r);
  const gap = len / n;
  for (let i = 0; i < n; i++) {
    const cx = -len / 2 + gap * (i + 0.5);
    box(r, ww, h, 0.1, M.glass, cx, y, Z);
    box(r, ww + 0.26, 0.13, 0.2, frame, cx, y - 0.13, Z); box(r, ww + 0.26, 0.13, 0.2, frame, cx, y + h, Z);
    box(r, 0.13, h, 0.2, frame, cx - ww / 2 - 0.065, y, Z); box(r, 0.13, h, 0.2, frame, cx + ww / 2 + 0.065, y, Z);
    if (mull) box(r, 0.08, h, 0.16, frame, cx, y, Z);
    if (sill) box(r, ww + 0.4, 0.1, 0.36, M.sill, cx, y - 0.2, Z + 0.1);
  }
  return r;
}
/** Windows on all four walls of a W x D box (front/back n, sides ns). */
function winsAround(g, M, W, D, rows, { n, ns, h = 1.3, ww = 1.3, frame = M.white, x = 0, z = 0, sides = true }) {
  for (const y of rows) {
    winRow(g, M, { len: W - 1.2, n, y, h, ww, Z: D / 2, x, z, frame }); winRow(g, M, { len: W - 1.2, n, y, h, ww, Z: D / 2, x, z, ry: Math.PI, frame });
    if (sides && ns) { winRow(g, M, { len: D - 1.2, n: ns, y, h, ww, Z: W / 2, x, z, ry: Math.PI / 2, frame }); winRow(g, M, { len: D - 1.2, n: ns, y, h, ww, Z: W / 2, x, z, ry: -Math.PI / 2, frame }); }
  }
}
function doorC(g, M, x, z, w, h, mat, ry = 0) { const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = ry; g.add(r); box(r, w + 0.3, h + 0.15, 0.16, M.frame, 0, 0, 0); box(r, w, h, 0.22, mat, 0, 0, 0); box(r, w * 0.6, h * 0.35, 0.26, M.glass, 0, h * 0.55, 0); box(r, w + 0.8, 0.18, 0.7, M.concrete, 0, 0, 0.35); return r; }
function canopyC(g, M, x, z, w, d, y, mat, posts = true) { box(g, w, 0.22, d, mat, x, y, z); box(g, w + 0.1, 0.08, d + 0.1, M.white, x, y + 0.22, z); if (posts) for (const s of [-1, 1]) box(g, 0.14, y, 0.14, M.metal, x + s * (w / 2 - 0.2), 0, z + d / 2 - 0.2); }
function gutterC(g, M, W, D, y, sidesX = false) { for (const s of [-1, 1]) { if (sidesX) box(g, 0.18, 0.18, D + 0.3, M.frame, s * (W / 2 + 0.05), y - 0.18, 0); else box(g, W + 0.3, 0.18, 0.18, M.frame, 0, y - 0.18, s * (D / 2 + 0.05)); } for (const [a, b] of [[1, 1], [-1, 1]]) box(g, 0.12, y - 0.2, 0.12, M.frame, a * (W / 2 - 0.15), 0, b * (D / 2 + 0.08)); }
function chimneyC(g, M, x, y, z, h = 2) { box(g, 0.9, h, 0.9, M.brick, x, y, z); box(g, 1.1, 0.18, 1.1, M.concrete, x, y + h, z); for (const o of [-0.2, 0.2]) cyl(g, 0.12, 0.14, 0.45, 6, M.roofRed, x + o, y + h + 0.18, z); }
function roofUnitC(g, M, x, y, z, s = 1) { box(g, 1.6 * s, 0.9 * s, 1.1 * s, M.metal, x, y, z); cyl(g, 0.38 * s, 0.38 * s, 0.08, 8, M.dark, x, y + 0.9 * s, z); box(g, 1.4 * s, 0.4 * s, 0.05, M.dark, x, y + 0.2 * s, z + 0.56 * s); }
function ventC(g, M, x, y, z) { cyl(g, 0.15, 0.15, 0.7, 6, M.metal, x, y, z); cyl(g, 0.32, 0.32, 0.12, 6, M.metal, x, y + 0.7, z); }
function solarC(g, M, x, y, z, w, d, n = 3) { for (let i = 0; i < n; i++) { const p = box(g, w / n - 0.15, 0.08, d, M.solar, x - w / 2 + (i + 0.5) * w / n, y + 0.35, z); p.rotation.x = -0.3; box(g, 0.08, 0.35, 0.08, M.metal, x - w / 2 + (i + 0.5) * w / n, y, z + d / 2 - 0.2); } }
function planterC(g, M, x, z, w = 2, d = 0.8) { box(g, w, 0.6, d, M.concrete, x, 0, z); const n = Math.max(1, Math.round(w / 0.8)); for (let i = 0; i < n; i++) { const b = new THREE.Mesh(BUSH, i % 2 ? M.hedge : M.hedgeLight); b.position.set(x - w / 2 + (i + 0.5) * w / n, 0.85, z); b.scale.setScalar(0.5 + (i % 3) * 0.08); g.add(b); } }
function benchC(g, M, x, z, ry = 0) { const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = ry; g.add(r); box(r, 1.8, 0.1, 0.5, M.wood, 0, 0.45, 0); box(r, 1.8, 0.45, 0.08, M.wood, 0, 0.55, -0.25); for (const s of [-0.75, 0.75]) box(r, 0.08, 0.45, 0.45, M.dark, s, 0, 0); }
function binC(g, M, x, z) { cyl(g, 0.3, 0.26, 0.9, 8, M.primaryDark, x, 0, z); cyl(g, 0.33, 0.33, 0.08, 8, M.dark, x, 0.9, z); }
function bikesC(g, M, x, z, n = 3) { for (let i = 0; i < n; i++) { const bx = x + i * 0.55; box(g, 0.06, 0.06, 1.5, [M.red, M.primary, M.dark, M.yellow][i % 4], bx, 0.62, z); for (const o of [-0.55, 0.55]) { const w = cyl(g, 0.34, 0.34, 0.05, 10, M.dark, bx, 0.34, z + o); w.rotation.z = Math.PI / 2; w.position.y = 0.34; } } box(g, n * 0.55 + 0.2, 0.08, 0.08, M.metal, x + (n - 1) * 0.275, 0.7, z + 0.9); }
function lampC(g, M, ctx, x, z, h = 4) { cyl(g, 0.07, 0.1, h, 5, M.dark, x, 0, z); const hd = new THREE.Group(); hd.position.set(x, h, z); g.add(hd); box(hd, 0.7, 0.18, 0.35, M.lamp); ctx.markers.push({ kind: 'flood', obj: hd, street: true }); }
function railC(g, M, x, y, z, len, ry = 0) { const r = new THREE.Group(); r.position.set(x, y, z); r.rotation.y = ry; g.add(r); box(r, len, 0.9, 0.06, M.glassRail); box(r, len + 0.1, 0.08, 0.14, M.metal, 0, 0.9, 0); }
function signBoxC(g, M, x, y, z, w, h, ry = 0) { const r = new THREE.Group(); r.position.set(x, y, z); r.rotation.y = ry; g.add(r); box(r, w + 0.2, h + 0.2, 0.3, M.dark, 0, 0, 0); vplane(r, w, h, M.sign, 0, 0.1, 0.16); return r; }
function crateC(g, M, x, z, s = 0.7) { box(g, s, s, s, M.wood, x, 0, z); }
const BUSH = new THREE.IcosahedronGeometry(1, 0);

// ---------------- stadium ----------------
function stand(parent, M, ctx, { x, z, ry, len, rows, depth = 0.85, rise = 0.5, y0 = 0, roof = false, seats = true, roofMat }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const slots = [];
  for (let i = 0; i < rows; i++) {
    const top = y0 + rise * (i + 1);
    box(g, len, top, depth, i % 2 ? M.concrete : M.concreteDark, 0, 0, i * depth + depth / 2);
    if (seats) box(g, len, 0.16, depth * 0.4, (i % 5 === 4) ? M.secondary : M.primary, 0, top, i * depth + depth * 0.75);
    for (let s = -len / 2 + 0.35; s < len / 2 - 0.2; s += 0.62) slots.push([s, top, i * depth + depth * 0.55]);
  }
  const back = rows * depth, H = y0 + rise * rows;
  box(g, len, H + 1.2, 0.4, M.concreteDark, 0, 0, back + 0.2);
  if (roof) {
    const rh = H + 3.2;
    box(g, len + 1, 0.35, back + 1.6, roofMat || M.roofGrey, 0, rh, back / 2 - 0.4);
    box(g, len + 1.1, 0.8, 0.25, M.secondary, 0, rh - 0.3, -1.3);
    for (let s = -len / 2; s <= len / 2 + 0.01; s += len / Math.max(2, Math.round(len / 8))) box(g, 0.35, rh, 0.35, M.metal, s, 0, back + 0.3);
  }
  ctx.markers.push({ kind: 'seats', obj: g, slots });
  return g;
}
function mast(parent, M, ctx, x, z, h, big, aimX = 0, aimZ = 0) {
  cyl(parent, 0.25, big ? 0.6 : 0.35, h, 6, M.metal, x, 0, z);
  const g = new THREE.Group(); g.position.set(x, h, z); g.rotation.y = Math.atan2(aimX - x, aimZ - z); parent.add(g);
  box(g, big ? 4.2 : 2.4, big ? 2.4 : 1.4, 0.4, M.dark, 0, 0, 0);
  box(g, big ? 3.8 : 2.1, big ? 2.0 : 1.1, 0.12, M.lamp, 0, 0.2, 0.25);
  ctx.markers.push({ kind: 'flood', obj: g, big });
}
function adBoards(p, M, w, d) {
  const n = Math.round(w / 3);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) box(p, 2.8, 0.7, 0.15, i % 2 ? M.primary : M.secondary, -w / 2 + 1.5 + i * 3, 0, s * d / 2);
}
function goals(p, M, half) {
  for (const s of [-1, 1]) {
    const x = s * half; box(p, 0.15, 1.6, 0.15, M.white, x, 0, -2.2); box(p, 0.15, 1.6, 0.15, M.white, x, 0, 2.2); box(p, 0.15, 0.15, 4.5, M.white, x, 1.55, 0);
    box(p, 0.9, 0.05, 4.4, M.white, x + s * 0.45, 0.02, 0);
  }
}
function buildStadium(g, M, lvl, ctx) {
  plane(g, 30, 20, M.pitch[Math.min(ctx.L && ctx.L.pitch || lvl, 4) - 1], 0, 0.03, 0);
  const floodOn = !(ctx.L && ctx.L.flood === false);
  goals(g, M, 14.2);
  ctx.drills.push({ kind: 'main', obj: g, w: 28, d: 18 });
  ctx.markers.push({ kind: 'mainPitch', obj: g });
  const flags = (pts) => pts.forEach(([x, z, h]) => flagPole(g, M, ctx, x, z, h));
  if (lvl === 1) {
    for (let s = -16; s <= 16; s += 2) for (const zz of [-11.5, 11.5]) box(g, 0.12, 1, 0.12, M.white, s, 0, zz);
    for (const zz of [-11.5, 11.5]) box(g, 32, 0.1, 0.1, M.white, 0, 0.95, zz);
    for (const xx of [-16, 16]) box(g, 0.1, 0.1, 23, M.white, xx, 0.95, 0);
    for (const s of [-1, 1]) { box(g, 3, 1.4, 1.2, M.wood, s * 4, 0, 12.6); box(g, 3.3, 0.15, 1.5, M.primary, s * 4, 1.4, 12.5); }
    const bench = new THREE.Group(); bench.position.set(-9, 0, 13.4); g.add(bench);
    for (let r = 0; r < 2; r++) { box(bench, 9, 0.12, 0.5, M.wood, 0, 0.45 + r * 0.4, r * 0.9); for (const x of [-4.2, 0, 4.2]) box(bench, 0.12, 0.45 + r * 0.4, 0.12, M.woodDark, x, 0, r * 0.9); }
    ctx.markers.push({ kind: 'seats', obj: bench, slots: Array.from({ length: 26 }, (_, i) => [-4.1 + (i % 13) * 0.65, 0.5 + Math.floor(i / 13) * 0.4, Math.floor(i / 13) * 0.9]) });
    flags([[-17, 13, 6], [17, 13, 6]]);
    const hut = new THREE.Group(); hut.position.set(12, 0, -14.5); g.add(hut); box(hut, 3.4, 2.2, 2.4, M.wood); gable(hut, 3.8, 2.8, 1.0, M.roofTileP, 0, 2.2, 0); box(hut, 1.8, 0.8, 0.1, M.dark, -0.4, 1, 1.22); box(hut, 2.2, 0.1, 0.5, M.sill, -0.4, 0.95, 1.4); box(hut, 3.6, 0.5, 0.1, M.secondary, 0, 2.0, 1.3); box(hut, 0.7, 0.6, 0.5, M.primaryDark, 1.9, 0, 1.6);
    const sb = new THREE.Group(); sb.position.set(-12, 0, -14.5); g.add(sb); for (const s2 of [-1.4, 1.4]) box(sb, 0.2, 3.2, 0.2, M.woodDark, s2, 0, 0); box(sb, 3.4, 1.6, 0.3, M.dark, 0, 2.4, 0); for (const s2 of [-0.8, 0.8]) box(sb, 1.1, 1.0, 0.1, M.white, s2, 2.7, 0.16);
    return [34, 3, 30];
  }
  adBoards(g, M, 32, 23.5);
  if (lvl === 2) {
    stand(g, M, ctx, { x: 0, z: 12.8, ry: 0, len: 26, rows: 6, roof: true });
    stand(g, M, ctx, { x: 0, z: -12.8, ry: Math.PI, len: 22, rows: 4, seats: false });
    if (floodOn) for (const [x, z] of [[-17, -13], [17, -13], [-17, 13], [17, 13]]) mast(g, M, ctx, x, z, 13, false);
    flags([[-14, 19.5, 7], [14, 19.5, 7]]);
    vplane(g, 7, 1.3, M.sign, 0, 7.8, 11.4);
    const tg = new THREE.Group(); tg.position.set(-17, 0, 17.5); g.add(tg); box(tg, 5, 2.8, 2.6, M.brick); box(tg, 5.3, 0.3, 2.9, M.primary, 0, 2.8, 0); for (const x of [-1.5, 0, 1.5]) { box(tg, 0.9, 2.1, 0.12, M.dark, x, 0, 1.31); box(tg, 0.5, 0.6, 0.5, M.metal, x, 0, 1.7); } vplane(tg, 4, 0.5, M.sign, 0, 2.2, 1.46);
    return [36, 9, 36];
  }
  if (lvl === 3) {
    stand(g, M, ctx, { x: 0, z: 12.6, ry: 0, len: 32, rows: 10, roof: true });
    stand(g, M, ctx, { x: 0, z: -12.6, ry: Math.PI, len: 32, rows: 9, roof: true });
    stand(g, M, ctx, { x: 16.6, z: 0, ry: Math.PI / 2, len: 22, rows: 7, roof: true });
    stand(g, M, ctx, { x: -16.6, z: 0, ry: -Math.PI / 2, len: 22, rows: 7, roof: true });
    box(g, 20, 2.4, 1.6, M.glass, 0, 5.2, 22); // executive boxes
    for (const [x, z] of [[-21, -18], [21, -18], [-21, 18], [21, 18]]) mast(g, M, ctx, x, z, 22, true);
    box(g, 4.5, 2.6, 0.4, M.dark, -19, 7, -16.5); box(g, 4.1, 2.2, 0.1, M.led, -19, 7.2, -16.25);
    vplane(g, 6, 6, M.crest, 0, 9.5, 22.7);
    vplane(g, 12, 2.2, M.sign, 0, 6.8, 22.7);
    flags([[-14, 24.5, 8], [-7, 24.5, 8], [7, 24.5, 8], [14, 24.5, 8]]);
    ctx.markers.push({ kind: 'gate', obj: g, pts: [[-10, 23], [10, 23], [-23, 8], [23, 8]] });
    return [44, 13, 46];
  }
  // lvl 4 – international arena: two tiers, corner fills, continuous roof with LED ribbon.
  const sides = [[0, 12.4, 0, 32], [0, -12.4, Math.PI, 32], [16.4, 0, Math.PI / 2, 22], [-16.4, 0, -Math.PI / 2, 22]];
  for (const [x, z, ry, len] of sides) {
    stand(g, M, ctx, { x, z, ry, len, rows: 9 });
    const ux = x + Math.sin(ry) * 9.6, uz = z + Math.cos(ry) * 9.6;
    stand(g, M, ctx, { x: ux, z: uz, ry, len: len + 6, rows: 8, y0: 6.6, rise: 0.62 });
    const bx = x + Math.sin(ry) * 7.9, bz = z + Math.cos(ry) * 7.9;
    const band = new THREE.Group(); band.position.set(bx, 0, bz); band.rotation.y = ry; g.add(band);
    box(band, len + 4, 0.7, 0.3, M.led, 0, 6.0, 0);
  }
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    stand(g, M, ctx, { x: sx * 18.6, z: sz * 14.6, ry: Math.atan2(sx, sz), len: 9, rows: 12, rise: 0.75 });
  }
  // outer facade + roof ring
  for (const [x, z, w, d] of [[0, 29.5, 64, 1], [0, -29.5, 64, 1], [33, 0, 1, 60], [-33, 0, 1, 60]]) {
    box(g, w, 12, d, M.white, x, 0, z);
    for (let i = -0.5; i <= 0.5; i += 1 / 12) { if (w > d) box(g, 0.5, 12.6, d + 0.4, M.primary, x + i * w, 0, z); else box(g, w + 0.4, 12.6, 0.5, M.primary, x, 0, z + i * d); }
  }
  for (const [x, z, w, d] of [[0, 25.5, 66, 8.4], [0, -25.5, 66, 8.4], [28.8, 0, 8.4, 43], [-28.8, 0, 8.4, 43]]) {
    box(g, w, 0.5, d, M.white, x, 15.5, z);
  }
  for (const [x, z, w, d] of [[0, 21.3, 50, 0.5], [0, -21.3, 50, 0.5], [24.6, 0, 0.5, 42.6], [-24.6, 0, 0.5, 42.6]]) { box(g, w, 0.9, d, M.led, x, 15.2, z); }
  for (const [x, z] of [[-16, 21.3], [0, 21.3], [16, 21.3], [-16, -21.3], [0, -21.3], [16, -21.3]]) { const h = new THREE.Group(); h.position.set(x, 15, z); h.rotation.y = z > 0 ? Math.PI : 0; g.add(h); box(h, 3, 0.6, 0.6, M.lamp); ctx.markers.push({ kind: 'flood', obj: h, big: true, roof: true }); }
  for (const s of [-1, 1]) { box(g, 7, 4, 0.5, M.dark, s * 24, 9, s * -19.5, s > 0 ? Math.PI / 4 : Math.PI / 4); }
  vplane(g, 9, 9, M.crest, 0, 13.3, 30.05); vplane(g, 18, 3.4, M.sign, 0, 8.5, 30.05);
  flags([[-24, 31.5, 9], [-16, 31.5, 9], [-8, 31.5, 9], [8, 31.5, 9], [16, 31.5, 9], [24, 31.5, 9]]);
  ctx.markers.push({ kind: 'gate', obj: g, pts: [[-14, 31], [14, 31], [-34, 10], [34, 10], [0, 31]] });
  if (ctx.identity === 'giant') { for (const s of [-1, 1]) { cyl(g, 0.3, 0.6, 26, 6, M.metal, s * 31, 0, -28); box(g, 1, 1, 1, M.gold, s * 31, 26, -28); } }
  return [68, 16, 62];
}

// ---------------- training pitches ----------------
function buildTraining(g, M, q, ctx, { i }) {
  plane(g, 18, 12, M.mini[q - 1], 0, 0.03, 0);
  for (const s of [-1, 1]) { box(g, 0.1, 1, 0.1, M.white, s * 8.3, 0, -1.2); box(g, 0.1, 1, 0.1, M.white, s * 8.3, 0, 1.2); box(g, 0.1, 0.1, 2.5, M.white, s * 8.3, 0.95, 0); }
  if (q >= 2) { for (const [w, d, x, z] of [[20, 0.1, 0, -7], [20, 0.1, 0, 7], [0.1, 14, -10, 0], [0.1, 14, 10, 0]]) box(g, w, 1.2, d, M.metal, x, 0, z); }
  if (q >= 3) for (const [x, z] of [[-10, -7], [10, -7], [-10, 7], [10, 7]]) { cyl(g, 0.12, 0.18, 7, 5, M.metal, x, 0, z); const h = new THREE.Group(); h.position.set(x, 7, z); h.rotation.y = Math.atan2(-x, -z); g.add(h); box(h, 1.2, 0.6, 0.25, M.lamp, 0, 0, 0); ctx.markers.push({ kind: 'flood', obj: h, small: true }); }
  if (q >= 4) { box(g, 4, 1.6, 1.2, M.primary, 0, 0, -8); box(g, 4.4, 0.15, 1.5, M.glass, 0, 1.6, -8.1); }
  // v2 detail: kit container + dugout benches (q>=2), coaches' hut (q>=3), video tower (q>=4)
  if (q >= 2) { box(g, 4.2, 2.4, 2.2, M.steel, -7, 0, -9.4); box(g, 4.25, 0.1, 2.25, M.primary, -7, 2.4, -9.4); for (const x of [3.5, 6.5]) { box(g, 2.4, 1.4, 0.9, M.wall, x, 0, -8.6); box(g, 2.6, 0.12, 1.2, M.primary, x, 1.4, -8.5); box(g, 2.2, 0.1, 0.4, M.wood, x, 0.45, -8.4); } }
  if (q >= 3) { const h = new THREE.Group(); h.position.set(-2, 0, -9.6); g.add(h); box(h, 3.4, 2.4, 2.4, M.wood); gable(h, 3.8, 2.8, 1.0, M.roofTileP, 0, 2.4, 0); box(h, 1, 1.9, 0.1, M.primary, 0.6, 0, 1.22); box(h, 1, 0.8, 0.1, M.glass, -0.8, 1, 1.22); }
  if (q >= 4) { for (const [a, b] of [[0, 0], [1.2, 0], [0, 1.2], [1.2, 1.2]]) box(g, 0.12, 5, 0.12, M.metal, 9 + a, 0, -9.8 + b); box(g, 1.6, 1.4, 1.6, M.dark, 9.6, 5, -9.2); box(g, 1.2, 0.5, 0.1, M.glass, 9.6, 5.6, -8.4); }
  ctx.drills.push({ kind: ['rondo', 'lines', 'pairs', 'shoot'][i % 4], obj: g, w: 16, d: 10, youth: ctx.identity === 'academy' && i % 2 === 1 });
  return [20, 2, 14];
}

// ---------------- clubhouse ----------------
function buildClubhouse(g, M, lvl, ctx) {
  if (lvl === 1) { // club pavilion: timber, tiled roof, veranda, clock gable, changing container
    box(g, 10, 3, 7, M.wood); box(g, 10.1, 0.35, 7.1, M.woodDark, 0, 0, 0); gable(g, 11, 8, 2.4, M.roofTileP, 0, 3, 0);
    box(g, 10, 0.2, 2.6, M.woodDark, 0, 0, 4.6); for (const x of [-4.8, -1.6, 1.6, 4.8]) box(g, 0.2, 2.8, 0.2, M.white, x, 0, 5.7);
    box(g, 10.4, 0.2, 2.8, M.secondary, 0, 2.8, 4.6); for (let x = -4.9; x < 5; x += 0.8) box(g, 0.4, 0.25, 0.1, x % 1.6 < 0.8 ? M.primary : M.white, x, 2.55, 5.95);
    winRow(g, M, { len: 9, n: 2, y: 1.1, h: 1.2, ww: 1.8, Z: 3.5 }); winRow(g, M, { len: 6, n: 2, y: 1.1, h: 1.1, ww: 1.3, Z: 5, ry: Math.PI / 2 }); winRow(g, M, { len: 6, n: 2, y: 1.1, h: 1.1, ww: 1.3, Z: 5, ry: -Math.PI / 2 });
    doorC(g, M, 0, 3.5, 1.2, 2.2, M.primary);
    box(g, 1.3, 1.3, 0.2, M.white, 5.1, 3.6, 0, Math.PI / 2); box(g, 1.0, 1.0, 0.25, M.sill, 5.12, 3.75, 0, Math.PI / 2); // gable clock
    cyl(g, 0.12, 0.12, 2.2, 6, M.dark, -3, 4.4, -1.5); // stove pipe
    vplane(g, 5, 0.95, M.sign, 0, 3.15, 5.92);
    for (const x of [-3.4, 3.4]) box(g, 1.6, 0.3, 0.35, M.roofRed, x, 0.85, 3.75); // flower boxes
    benchC(g, M, -3, 5.1); benchC(g, M, 2.6, 5.1); binC(g, M, 6, 4.2);
    const nb = new THREE.Group(); nb.position.set(-6.4, 0, 4.5); g.add(nb); for (const s of [-0.6, 0.6]) box(nb, 0.12, 1.6, 0.12, M.woodDark, s, 0, 0); box(nb, 1.6, 1.0, 0.15, M.primary, 0, 1.2, 0); box(nb, 1.3, 0.75, 0.18, M.white, 0, 1.32, 0);
    flagPole(g, M, ctx, 7, 5, 7);
    box(g, 2.4, 2.3, 4, M.steel, 8, 0, -1); box(g, 0.9, 1.9, 0.1, M.primary, 9.25, 0, -1, Math.PI / 2); box(g, 2.5, 0.12, 4.1, M.metal, 8, 2.3, -1); // changing container
    return [14, 6, 12];
  }
  if (lvl === 2) { // brick clubhouse: slate roof, chimneys, porch, sash windows
    box(g, 14, 6, 9, M.brick); box(g, 14.2, 0.6, 9.2, M.concrete, 0, 0, 0); box(g, 14.2, 0.25, 9.2, M.sill, 0, 3, 0);
    gable(g, 15, 10, 3, M.slate, 0, 6, 0); gutterC(g, M, 14.4, 9.4, 6.15);
    chimneyC(g, M, -4.5, 6.5, -1.5, 2.6); chimneyC(g, M, 4.5, 6.5, -1.5, 2.6);
    winRow(g, M, { len: 13, n: 4, y: 3.7, h: 1.6, ww: 1.4, Z: 4.5 }); winRow(g, M, { len: 13, n: 4, y: 0.9, h: 1.6, ww: 1.4, Z: 4.5 });
    winRow(g, M, { len: 13, n: 4, y: 3.7, h: 1.6, ww: 1.4, Z: 4.5, ry: Math.PI }); winRow(g, M, { len: 13, n: 4, y: 0.9, h: 1.6, ww: 1.4, Z: 4.5, ry: Math.PI });
    for (const ry of [Math.PI / 2, -Math.PI / 2]) { winRow(g, M, { len: 8, n: 2, y: 3.7, h: 1.6, ww: 1.4, Z: 7, ry }); winRow(g, M, { len: 8, n: 2, y: 0.9, h: 1.6, ww: 1.4, Z: 7, ry }); }
    box(g, 4, 0.3, 2.4, M.primary, 0, 2.7, 5.5); box(g, 0.2, 2.7, 0.2, M.white, -1.8, 0, 6.5); box(g, 0.2, 2.7, 0.2, M.white, 1.8, 0, 6.5);
    doorC(g, M, 0, 4.5, 1.6, 2.4, M.primary); box(g, 3.2, 0.2, 1.4, M.concrete, 0, 0, 5.4); box(g, 2.6, 0.2, 0.9, M.concrete, 0, 0.2, 5.2);
    vplane(g, 6, 1.1, M.sign, 0, 3.1, 6.72); vplane(g, 2.4, 2.4, M.crest, 7.55, 6.4, 0, Math.PI / 2);
    planterC(g, M, -3.4, 5.6, 2.4); planterC(g, M, 3.4, 5.6, 2.4);
    lampC(g, M, ctx, -6.5, 6.5, 3.6); lampC(g, M, ctx, 6.5, 6.5, 3.6); benchC(g, M, 8.6, 1.5, -Math.PI / 2); bikesC(g, M, -7.6, 1.6, 3); binC(g, M, 8.4, 4.4);
    flagPole(g, M, ctx, 8.5, 5.5, 8); flagPole(g, M, ctx, -8.5, 5.5, 8);
    return [17, 9, 13];
  }
  if (lvl === 3) { // modern clubhouse: glazed ground floor, timber upper box, roof terrace
    box(g, 16, 3.6, 9, M.wall); box(g, 16.2, 0.5, 9.2, M.primary, 0, 3.6, 0);
    winRow(g, M, { len: 15, n: 6, y: 0.5, h: 2.6, ww: 2.1, Z: 4.5, frame: M.frame, mull: false, sill: false }); winRow(g, M, { len: 8, n: 3, y: 0.5, h: 2.6, ww: 2.1, Z: 8, ry: Math.PI / 2, frame: M.frame, mull: false, sill: false });
    winRow(g, M, { len: 15, n: 6, y: 0.5, h: 2.6, ww: 2.1, Z: 4.5, ry: Math.PI, frame: M.frame, mull: false, sill: false }); winRow(g, M, { len: 8, n: 3, y: 0.5, h: 2.6, ww: 2.1, Z: 8, ry: -Math.PI / 2, frame: M.frame, mull: false, sill: false });
    const up = new THREE.Group(); up.position.set(-2, 4.1, -0.6); g.add(up);
    box(up, 11, 3.2, 7.4, M.clad); box(up, 11.4, 0.4, 7.8, M.dark, 0, 3.2, 0);
    winRow(up, M, { len: 10, n: 4, y: 0.6, h: 1.8, ww: 1.8, Z: 3.7, frame: M.frame }); winRow(up, M, { len: 6.6, n: 2, y: 0.6, h: 1.8, ww: 1.8, Z: 5.5, ry: Math.PI / 2, frame: M.frame });
    winRow(up, M, { len: 10, n: 4, y: 0.6, h: 1.8, ww: 1.8, Z: 3.7, ry: Math.PI, frame: M.frame });
    for (let x = -4; x <= 3; x += 1.7) box(up, 1.4, 0.08, 2.6, M.solar, x, 3.75, -1.5).rotation.x = -0.25;
    roofUnitC(up, M, 3.8, 3.6, 1.8); ventC(up, M, -4.5, 3.6, 2);
    railC(g, M, 5.2, 4.1, 4.45, 5.4); railC(g, M, 7.95, 4.1, 1, 6.9, Math.PI / 2); railC(g, M, -2, 4.1, 4.45, 11, 0);
    for (const [x, z] of [[5.5, 2], [6.5, -1.5]]) { cyl(g, 0.05, 0.05, 2, 4, M.white, x, 4.1, z); pyramid(g, 1.3, 0.6, M.secondary, x, 6.1, z, 6); cyl(g, 0.5, 0.5, 0.08, 6, M.white, x, 4.8, z); }
    vplane(g, 8, 1.4, M.sign, -2, 7.4, 3.15); vplane(g, 3, 3, M.crest, 8.05, 0.4, 1.5, Math.PI / 2);
    canopyC(g, M, -4.5, 5.6, 4.5, 2.4, 3.0, M.primary);
    doorC(g, M, -4.5, 4.5, 2, 2.6, M.glass);
    planterC(g, M, 0.5, 5.8, 3.2); planterC(g, M, 4.5, 5.8, 3.2); bikesC(g, M, -8.5, 6.2, 4); benchC(g, M, 9.2, 4, -Math.PI / 2); binC(g, M, -1.6, 6.2);
    for (const x of [-9, -7, 9]) flagPole(g, M, ctx, x, 6.5, 9);
    return [18, 11, 12];
  }
  // flagship club centre: podium + glass tower with fins, rooftop sign, plaza with planters
  box(g, 20, 7.2, 12, M.render); box(g, 20.4, 0.5, 12.4, M.secondary, 0, 7.2, 0); box(g, 20.2, 0.5, 12.2, M.concreteDark, 0, 0, 0);
  winRow(g, M, { len: 19, n: 7, y: 0.6, h: 2.8, ww: 2.2, Z: 6, frame: M.frame, mull: false, sill: false }); winRow(g, M, { len: 19, n: 7, y: 4.1, h: 2.2, ww: 2.2, Z: 6, frame: M.frame });
  winRow(g, M, { len: 11, n: 4, y: 0.6, h: 2.8, ww: 2.2, Z: 10, ry: Math.PI / 2, frame: M.frame, mull: false, sill: false }); winRow(g, M, { len: 11, n: 4, y: 4.1, h: 2.2, ww: 2.2, Z: 10, ry: Math.PI / 2, frame: M.frame });
  block(g, M, { x: 3, z: -1, w: 10, d: 8, floors: 7, fh: 3.4, y: 7.7, wall: M.glass, roof: M.dark, glass: M.glass, band: M.primary });
  for (let i = -4; i <= 4; i += 2) box(g, 0.4, 24, 0.5, M.primary, 3 + i, 7.7, 3.2);
  box(g, 6, 3.5, 0.3, M.dark, 3, 32.1, 3); vplane(g, 3.4, 3.4, M.crest, 3, 32.2, 3.2);
  roofUnitC(g, M, 0.5, 31.9, -3); roofUnitC(g, M, 5.5, 31.9, -3); ventC(g, M, 6.5, 31.9, 0);
  for (const [x, z] of [[-6, -3], [-6, 2], [-2.5, -3.5]]) { const b = new THREE.Mesh(BUSH, M.hedge); b.position.set(x, 8.3, z); b.scale.setScalar(0.9); g.add(b); } box(g, 6, 0.3, 9, M.grass, -5.6, 7.7, -0.5); // roof garden
  vplane(g, 12, 2, M.sign, -3, 7.8, 6.25);
  canopyC(g, M, -3, 7.4, 8, 2.8, 3.4, M.primary);
  box(g, 22, 0.1, 5, M.plaza, 0, 0, 8.6); for (let i = 0; i < 4; i++) planterC(g, M, -8 + i * 5.3, 10.4, 2.6);
  benchC(g, M, -5.4, 9); benchC(g, M, 5.4, 9); bikesC(g, M, 8, 8.2, 4); lampC(g, M, ctx, -10.5, 10.4, 4); lampC(g, M, ctx, 10.5, 10.4, 4);
  for (const x of [-12, -10, -8, 12]) flagPole(g, M, ctx, x, 7.5, 10);
  return [22, 35, 16];
}

// ---------------- academy ----------------
function buildAcademy(g, M, lvl, ctx) {
  if (lvl === 1) { // academy house: rendered cottage, tiled roof, shutters, kick-about goal
    box(g, 8, 3, 6, M.wallWarm); box(g, 8.1, 0.35, 6.1, M.concreteDark); gable(g, 9, 7, 2.2, M.roofTileS, 0, 3, 0); gutterC(g, M, 8.2, 6.2, 3.1);
    winRow(g, M, { len: 7, n: 2, y: 1.1, h: 1.2, ww: 1.3, Z: 3 }); winRow(g, M, { len: 5, n: 2, y: 1.1, h: 1.1, ww: 1.1, Z: 4, ry: Math.PI / 2 });
    for (const x of [-2.5, 2.5]) for (const s of [-1, 1]) box(g, 0.45, 1.25, 0.1, M.primary, x + s * 0.95, 1.05, 3.08);
    doorC(g, M, 0, 3, 1.2, 2.1, M.primary); chimneyC(g, M, 2.2, 3.8, -1.2, 1.8);
    vplane(g, 3.4, 0.6, M.sign, 0, 2.35, 3.2);
    const gl = new THREE.Group(); gl.position.set(-1, 0, 6.5); g.add(gl); for (const s of [-1, 1]) box(gl, 0.1, 1, 0.1, M.white, s * 1.2, 0, 0); box(gl, 2.5, 0.1, 0.1, M.white, 0, 1, 0);
    bikesC(g, M, 4.3, 3.2, 2); benchC(g, M, -3.6, 4.1);
    flagPole(g, M, ctx, 5.5, 3, 6); return [10, 5, 9];
  }
  if (lvl === 2) { // academy building: brick, parapet, entrance canopy, roof plant
    box(g, 14, 6, 8, M.brick); box(g, 14.4, 0.4, 8.4, M.primary, 0, 6, 0); box(g, 14.2, 0.5, 8.2, M.concrete, 0, 0, 0);
    winsAround(g, M, 14, 8, [0.9, 3.8], { n: 4, ns: 2, h: 1.5, ww: 1.4 });
    doorC(g, M, 0, 4, 1.8, 2.5, M.primary); canopyC(g, M, 0, 5.1, 4.4, 2.2, 3.0, M.secondary);
    roofUnitC(g, M, -3.5, 6.4, -1.5); roofUnitC(g, M, 3.5, 6.4, -1.5); ventC(g, M, 0, 6.4, -2.5);
    vplane(g, 2.4, 2.4, M.crest, 7.05, 6.5, 0, Math.PI / 2); vplane(g, 6, 1, M.sign, 0, 6.5, 4.25);
    planterC(g, M, -3.6, 5, 2.4); planterC(g, M, 3.6, 5, 2.4); bikesC(g, M, 7.8, 2.2, 4); binC(g, M, -6.4, 5);
    flagPole(g, M, ctx, 8.5, 3, 7); return [16, 7, 11];
  }
  block(g, M, { x: -3, w: 14, d: 9, floors: 3, fh: 3.2, wall: M.white, band: M.secondary });
  block(g, M, { x: 7, z: 1, w: 6, d: 12, floors: lvl === 4 ? 5 : 3, fh: 3, wall: M.wallWarm, band: M.primary });
  vplane(g, 3, 3, M.crest, -3, 9.8, 0);
  canopyC(g, M, -3, 5.9, 6, 2.4, 3.0, M.primary); doorC(g, M, -3, 4.55, 2.2, 2.6, M.glass);
  roofUnitC(g, M, -7, 9.95, -2); roofUnitC(g, M, -4.6, 9.95, -2); ventC(g, M, 0.5, 9.95, -3);
  if (lvl === 3) solarC(g, M, -4, 9.95, 2, 7, 2.2, 4);
  planterC(g, M, -8, 6.2, 2.8); planterC(g, M, 2, 6.2, 2.8); bikesC(g, M, 5, 8.3, 4); benchC(g, M, -10.6, 3, Math.PI / 2);
  if (lvl === 4) { halfCyl(g, 5, 14, M.glass, -13, 0, 0, Math.PI / 2); box(g, 10, 0.2, 14, M.concrete, -13, 0, 0); for (let z = -6; z <= 6; z += 3) { const r = new THREE.Group(); r.position.set(-13, 0, z); r.rotation.y = Math.PI / 2; g.add(r); halfCyl(r, 5.1, 0.3, M.primary, 0, 0, 0); } flagPole(g, M, ctx, 11, 7, 9); flagPole(g, M, ctx, 11, 9, 9); }
  flagPole(g, M, ctx, -11, 5, 8);
  return [lvl === 4 ? 32 : 22, lvl === 4 ? 15 : 10, 14];
}

// ---------------- parking ----------------
function carSlots(ctx, g, rows, cols, x0, z0, dx = 2.4, dz = 6, y = 0, ry = 0) {
  const slots = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) slots.push([x0 + c * dx, y, z0 + r * dz, ry + (r % 2 ? Math.PI : 0)]);
  ctx.markers.push({ kind: 'cars', obj: g, slots });
}
function buildParking(g, M, lvl, ctx) {
  if (lvl === 1) { box(g, 18, 0.06, 10, M.gravel, 0, 0, 0); carSlots(ctx, g, 2, 7, -7.2, -2.5, 2.4, 5); return [18, 1, 10]; }
  box(g, 34, 0.06, 14, M.asphalt, 0, 0, 0);
  for (let c = 0; c < 14; c++) for (const z of [-3, 3]) box(g, 0.12, 0.07, 3, M.line, -15.6 + c * 2.4, 0.01, z * 1.4);
  carSlots(ctx, g, 2, 13, -14.4, -4.2, 2.4, 8.4);
  for (const x of [-16, 0, 16]) { cyl(g, 0.1, 0.12, 5, 5, M.dark, x, 0, 0); const h = new THREE.Group(); h.position.set(x, 5, 0); g.add(h); box(h, 1.2, 0.25, 0.4, M.lamp); ctx.markers.push({ kind: 'flood', obj: h, street: true }); }
  if (lvl >= 3) { // bus bay
    const b = new THREE.Group(); b.position.set(34, 0, 0); g.add(b);
    box(b, 22, 0.06, 12, M.asphalt); box(b, 20, 0.25, 2, M.concrete, 0, 0, -5); box(b, 20, 0.25, 2.6, lvl === 4 ? M.glass : M.primary, 0, 3.2, -5); for (let x = -9; x <= 9; x += 6) box(b, 0.2, 3.2, 0.2, M.dark, x, 0, -4);
    ctx.markers.push({ kind: 'buses', obj: b, slots: [[-7, 0, 0, Math.PI / 2], [0, 0, 0, Math.PI / 2], [7, 0, 0, Math.PI / 2], [-7, 0, 3.2, Math.PI / 2], [0, 0, 3.2, Math.PI / 2], [7, 0, 3.2, Math.PI / 2]].slice(0, lvl === 4 ? 6 : 3) });
  }
  if (lvl === 4) { // multi-storey deck
    const d = new THREE.Group(); d.position.set(-27, 0, 0); g.add(d);
    for (let f = 0; f < 3; f++) { box(d, 16, 0.5, 13, M.concrete, 0, f * 3.2, 0); if (f) for (const [x, z] of [[-7.5, -6], [7.5, -6], [-7.5, 6], [7.5, 6], [0, -6], [0, 6]]) box(d, 0.5, 3.2, 0.5, M.concreteDark, x, (f - 1) * 3.2, z); }
    box(d, 16.4, 0.7, 13.4, M.primary, 0, 9.6, 0);
    for (let f = 1; f < 3; f++) carSlots(ctx, d, 2, 6, -6, -3, 2.4, 6, f * 3.2 + 0.5);
    return [62, 10, 14];
  }
  return [lvl >= 3 ? 58 : 34, 2, 14];
}

// ---------------- shop / food ----------------
function buildShop(g, M, lvl, ctx) {
  if (lvl === 1) { // merch stall: trestle, scarves, crates, A-board
    box(g, 3, 1, 2, M.wood); for (const [x, z] of [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]]) box(g, 0.1, 2.4, 0.1, M.white, x, 0, z); pyramid(g, 2.4, 1.2, M.primary, 0, 2.4, 0); box(g, 3.2, 0.3, 0.05, M.secondary, 0, 2.3, 1.05);
    for (let i = 0; i < 5; i++) box(g, 0.25, 0.9, 0.04, i % 2 ? M.secondary : M.primary, -1.2 + i * 0.6, 1.3, 1.08);
    for (let i = 0; i < 3; i++) box(g, 0.7, 0.08, 0.5, i % 2 ? M.secondary : M.primary, -0.9 + i * 0.9, 1.0, 0.2);
    crateC(g, M, 2.3, 0.4); crateC(g, M, 2.4, -0.5, 0.55); const ab = box(g, 0.8, 1.1, 0.08, M.dark, -2.2, 0, 1.6); ab.rotation.x = -0.15;
    flagPole(g, M, ctx, 1.8, -1.5, 3.4); return [5, 4, 4];
  }
  if (lvl === 2) { // kiosk: serving hatch + counter, awning, roof sign, poster
    box(g, 5, 3, 4, M.wall); box(g, 5.4, 0.3, 4.4, M.primary, 0, 3, 0); box(g, 5.1, 0.4, 4.1, M.concreteDark);
    box(g, 3.2, 1.2, 0.1, M.dark, 0, 1.15, 2.02); box(g, 3.6, 0.12, 0.5, M.sill, 0, 1.05, 2.2); box(g, 5, 0.2, 1.6, M.secondary, 0, 2.3, 2.6);
    for (let x = -2.3; x < 2.5; x += 0.6) box(g, 0.3, 0.3, 0.05, M.primary, x, 2.05, 3.42);
    for (let i = 0; i < 4; i++) box(g, 0.45, 0.6, 0.05, i % 2 ? M.secondary : M.primary, -1.2 + i * 0.8, 1.5, 1.97);
    signBoxC(g, M, 0, 3.3, 0.5, 4, 0.8); box(g, 0.9, 1.2, 0.08, M.primary, 2.53, 1, -0.6, Math.PI / 2);
    binC(g, M, -2.9, 2.4); flagPole(g, M, ctx, 3.2, 2.4, 4); return [6, 4, 5];
  }
  if (lvl === 3) { // club store: framed shopfront, canopy, roof plant
    box(g, 9, 4.2, 7, M.primary); box(g, 9.4, 0.8, 7.4, M.secondary, 0, 4.2, 0); box(g, 9.1, 0.4, 7.1, M.concreteDark);
    winRow(g, M, { len: 8.2, n: 3, y: 0.5, h: 2.6, ww: 2.2, Z: 3.5, frame: M.dark, mull: false, sill: false }); winRow(g, M, { len: 6, n: 2, y: 0.8, h: 2.2, ww: 2.2, Z: 4.5, ry: Math.PI / 2, frame: M.dark, sill: false });
    for (let i = 0; i < 3; i++) { box(g, 0.5, 1.1, 0.3, M.white, -2.8 + i * 2.8, 0.5, 3.1); box(g, 0.25, 0.25, 0.25, M.sill, -2.8 + i * 2.8, 1.6, 3.1); } // mannequins
    canopyC(g, M, 0, 4.3, 9.2, 1.6, 3.2, M.secondary, false); vplane(g, 2.8, 2.8, M.crest, 0, 5, 0.1); vplane(g, 6, 1, M.sign, 0, 3.4, 3.6);
    roofUnitC(g, M, -2.5, 5, -1.5); roofUnitC(g, M, 1, 5, -1.5); planterC(g, M, -3.5, 5.6, 1.8); planterC(g, M, 3.5, 5.6, 1.8); binC(g, M, 5.2, 3.5);
    flagPole(g, M, ctx, 5.3, 1.5, 6); flagPole(g, M, ctx, 5.3, -1, 6); return [11, 8, 9];
  }
  block(g, M, { w: 13, d: 10, floors: 2, fh: 4.4, wall: M.white, band: M.primary, win: 0.7 });
  box(g, 13.4, 1.2, 10.4, M.led, 0, 8.8, 0); vplane(g, 5, 5, M.crest, 0, 10, 0.1); vplane(g, 9, 1.4, M.sign, 0, 4.5, 5.1);
  box(g, 6, 3.2, 0.2, M.glass, 0, 0, 5.1); for (const s of [-1, 1]) box(g, 0.2, 3.2, 0.3, M.dark, s * 3, 0, 5.15);
  canopyC(g, M, 0, 6.3, 8, 2.4, 3.5, M.dark); // glass entrance canopy
  const shirt = new THREE.Group(); shirt.position.set(-3.5, 10, -2); g.add(shirt); box(shirt, 2.4, 2.6, 0.4, M.primary); box(shirt, 4.2, 1.0, 0.4, M.primary, 0, 1.6, 0); box(shirt, 2.4, 0.4, 0.45, M.secondary, 0, 1.1, 0); box(g, 0.2, 1, 0.2, M.metal, -3.5, 10, -2);
  roofUnitC(g, M, 2.5, 10, -2.5); roofUnitC(g, M, 4.6, 10, -2.5);
  for (let i = 0; i < 4; i++) flagPole(g, M, ctx, -6 + i * 4, 8, 7); planterC(g, M, -5, 7.6, 2.4); planterC(g, M, 5, 7.6, 2.4); benchC(g, M, 0, 8.4); binC(g, M, 7, 6.5);
  return [14, 15, 13];
}
function umbrella(g, M, x, z, mat) { cyl(g, 0.05, 0.05, 2, 4, M.white, x, 0, z); pyramid(g, 1.2, 0.6, mat, x, 2, z, 6); cyl(g, 0.6, 0.6, 0.08, 6, M.white, x, 0.75, z); }
function buildFood(g, M, lvl, ctx) {
  if (lvl === 1) { box(g, 2.2, 1.4, 1.3, M.red); box(g, 2.4, 0.15, 1.5, M.white, 0, 1.4, 0); umbrella(g, M, 1.8, 1, M.secondary); return [4, 3, 4]; }
  if (lvl === 2) { for (let i = -1; i <= 1; i++) { box(g, 2.6, 2.2, 2, i ? M.wallWarm : M.white, i * 3.2, 0, 0); gable(g, 2.8, 2.6, 0.9, i % 2 ? M.primary : M.secondary, i * 3.2, 2.2, 0); } umbrella(g, M, -2, 3, M.primary); umbrella(g, M, 2, 3.2, M.secondary); return [10, 4, 7]; }
  if (lvl === 3) { box(g, 10, 3.4, 5, M.wallWarm, 0, 0, -2); box(g, 11, 0.4, 7, M.primary, 0, 3.4, -1); for (let i = 0; i < 4; i++) umbrella(g, M, -4 + i * 2.6, 3.6, i % 2 ? M.primary : M.secondary); return [12, 5, 10]; }
  box(g, 14, 5, 9, M.brick, 0, 0, -1); for (let i = -3; i <= 3; i++) gable(g, 9.4, 2, 1.4, M.glass, i * 2, 5, -1, Math.PI / 2);
  box(g, 10, 3, 0.1, M.glass, 0, 0.6, 3.55); vplane(g, 7, 1.1, M.sign, 0, 3.8, 3.65);
  for (let i = 0; i < 5; i++) umbrella(g, M, -6 + i * 3, 6, i % 2 ? M.primary : M.secondary);
  return [15, 7, 14];
}
// ---------------- offices ----------------
function buildHQ(g, M, lvl, ctx) {
  if (lvl === 1) { // portakabin office on blocks: ribbed steel, steps, AC unit
    for (const x of [-2.8, 2.8]) box(g, 0.6, 0.4, 2.6, M.concreteDark, x, 0, 0);
    box(g, 7, 2.6, 3, M.steel, 0, 0.4, 0); box(g, 7.2, 0.15, 3.2, M.primary, 0, 3.0, 0); box(g, 7.05, 0.25, 3.05, M.primary, 0, 0.4, 0);
    winRow(g, M, { len: 4.4, n: 2, y: 1.5, h: 0.9, ww: 1.4, Z: 1.5, x: -1.2, frame: M.white, mull: false }); doorC(g, M, 2.4, 1.5, 0.9, 2.0, M.metal);
    for (const yy of [0, 0.2]) box(g, 1.4, 0.2, 0.6 - yy, M.concreteDark, 2.4, yy, 1.85 - yy / 2);
    roofUnitC(g, M, -2, 3.15, -0.4, 0.8); signBoxC(g, M, -1.2, 3.25, 1.2, 3.2, 0.6); binC(g, M, 3.9, 2.1);
    return [8, 4, 5];
  }
  if (lvl === 2) { block(g, M, { w: 12, d: 8, floors: 2, fh: 3.2, wall: M.wallWarm, band: M.primary }); vplane(g, 2, 2, M.crest, 0, 6.8, 0); canopyC(g, M, 0, 5, 3.6, 2, 2.8, M.primary); doorC(g, M, 0, 4.05, 1.6, 2.4, M.glass); roofUnitC(g, M, -3, 6.75, -1.5); planterC(g, M, -3.6, 4.9, 2.2); planterC(g, M, 3.6, 4.9, 2.2); bikesC(g, M, 6.6, 2, 3); return [14, 8, 10]; }
  if (lvl === 3) { block(g, M, { w: 14, d: 10, floors: 4, fh: 3.2, wall: M.white, band: M.primary }); vplane(g, 3, 3, M.crest, 0, 13.2, 0); vplane(g, 8, 1.2, M.sign, 0, 0.8, 5.1); canopyC(g, M, 0, 6.3, 6, 2.4, 3, M.primary); doorC(g, M, 0, 5.05, 2, 2.6, M.glass); roofUnitC(g, M, -4, 13.15, -2); roofUnitC(g, M, -1.5, 13.15, -2); solarC(g, M, 3.5, 13.15, -1.5, 5, 2.4, 3); planterC(g, M, -4.5, 6.3, 2.6); planterC(g, M, 4.5, 6.3, 2.6); flagPole(g, M, ctx, 7.6, 5.6, 8); flagPole(g, M, ctx, -7.6, 5.6, 8); return [16, 16, 13]; }
  block(g, M, { w: 16, d: 12, floors: 3, fh: 3.4, wall: M.white, band: M.secondary });
  block(g, M, { z: -1, w: 10, d: 9, floors: 9, fh: 3.2, y: 10.2, wall: M.primaryDark, glass: M.glass, band: M.secondary });
  pyramid(g, 4, 4, M.metal, 0, 39.3, -1); vplane(g, 4, 4, M.crest, 0, 33, 3.6);
  canopyC(g, M, 0, 7.4, 8, 2.8, 3.4, M.secondary); doorC(g, M, 0, 6.05, 2.4, 2.8, M.glass); roofUnitC(g, M, -6, 10.55, 3.8); roofUnitC(g, M, 6, 10.55, 3.8);
  box(g, 18, 0.1, 4, M.plaza, 0, 0, 8.2); planterC(g, M, -6, 9.2, 3); planterC(g, M, 6, 9.2, 3); lampC(g, M, ctx, -8.5, 9.5, 4); lampC(g, M, ctx, 8.5, 9.5, 4);
  for (const x of [-3, 0, 3]) flagPole(g, M, ctx, x, 9.8, 8);
  return [18, 43, 15];
}
function buildPerformance(g, M, lvl, ctx) {
  if (lvl === 1) { box(g, 8, 3.5, 6, M.concrete); box(g, 8.2, 0.3, 6.2, M.dark, 0, 3.5, 0); box(g, 6, 1.4, 0.1, M.glass, 0, 1.4, 3.02); return [9, 4, 7]; }
  if (lvl === 2) { block(g, M, { w: 14, d: 8, floors: 2, fh: 3.4, wall: M.concrete, band: M.primary }); return [15, 7, 9]; }
  if (lvl === 3) { block(g, M, { w: 16, d: 9, floors: 2, fh: 3.6, wall: M.white, band: M.primary, win: 0.75 }); box(g, 6, 0.6, 9.4, M.glass, -4, 7.2, 0); return [17, 8, 10]; }
  halfCyl(g, 7, 22, M.white, 0, 0, -1); for (let x = -10; x <= 10; x += 4) box(g, 0.4, 0.2, 14.2, M.primary, x, 0, -1); // ribs drawn as floor strips
  for (let x = -9; x <= 9; x += 3) { const r = new THREE.Group(); r.position.set(x, 0, -1); g.add(r); halfCyl(r, 7.15, 0.35, M.primary, 0, 0, 0); }
  block(g, M, { x: 0, z: 9, w: 14, d: 5, floors: 2, fh: 3.4, wall: M.white, band: M.secondary });
  vplane(g, 4, 4, M.crest, 0, 6.8, 11.6);
  return [24, 8, 22];
}
function buildRecruitment(g, M, lvl, ctx) {
  if (lvl === 1) { box(g, 4, 2.6, 3, M.wood); gable(g, 4.6, 3.6, 1.2, M.roofRed, 0, 2.6, 0); return [5, 4, 4]; }
  if (lvl === 2) { block(g, M, { w: 8, d: 6, floors: 2, fh: 3, wall: M.wallWarm, band: M.primary }); cyl(g, 0.08, 0.1, 5, 4, M.metal, 2.5, 6, -1.5); return [9, 11, 7]; }
  const dish = (x, z, y, s = 1) => { const d = new THREE.Group(); d.position.set(x, y, z); d.rotation.x = -0.7; g.add(d); dome(d, 1.6 * s, M.white, 0, 0, 0, 1, 1); cyl(g, 0.2, 0.3, y, 5, M.metal, x, 0, z); };
  if (lvl === 3) { block(g, M, { w: 10, d: 8, floors: 3, fh: 3.2, wall: M.white, band: M.primary }); dish(3, -2, 10.5); return [11, 13, 9]; }
  block(g, M, { w: 14, d: 10, floors: 4, fh: 3.2, wall: M.glass, band: M.primary }); dish(4, -2, 13.6, 1.3); dish(-4, -2, 13.6); box(g, 8, 4, 0.3, M.led, 0, 6, 5.2);
  return [15, 17, 11];
}
function buildHotel(g, M, lvl, ctx) {
  if (lvl === 1) { box(g, 7, 3, 5, M.wallWarm); box(g, 7.6, 0.3, 6, M.secondary, 0, 3, 0.4); umbrella(g, M, -2, 4, M.primary); umbrella(g, M, 2, 4, M.primary); return [8, 4, 9]; }
  if (lvl === 2) { block(g, M, { w: 10, d: 7, floors: 2, fh: 3.2, wall: M.white, band: M.primary }); dome(g, 1.4, M.white, 3, 6.6, 0); return [11, 8, 8]; }
  const floors = lvl === 3 ? 6 : 11;
  block(g, M, { w: 12, d: 8, floors, fh: 3, wall: M.wallWarm, band: M.primary });
  box(g, 6, 1.5, 0.3, M.sign, 0, floors * 3 - 0.5, 4.1); vplane(g, 6, 1.1, M.sign, 0, floors * 3 - 1, 4.3);
  if (lvl === 4) { block(g, M, { x: 11, z: 1, w: 8, d: 10, floors: 2, fh: 3.6, wall: M.white, band: M.secondary }); dome(g, 2, M.white, 11, 7.2, 1); }
  return [lvl === 4 ? 22 : 13, floors * 3 + 1, 11];
}
// ---------------- community / plaza ----------------
function buildCommunity(g, M, lvl, ctx) {
  // playground
  const pg = new THREE.Group(); pg.position.set(0, 0, 4); g.add(pg);
  box(pg, 9, 0.06, 6, M.sand);
  box(pg, 0.15, 2.2, 0.15, M.red, -3.5, 0, -1); box(pg, 0.15, 2.2, 0.15, M.red, -1.5, 0, -1); box(pg, 2.2, 0.15, 0.15, M.red, -2.5, 2.2, -1);
  box(pg, 1, 1.6, 1, M.yellow, 2, 0, 0); gable(pg, 1.3, 1.3, 0.8, M.teal, 2, 1.6, 0); const sl = box(pg, 0.8, 0.12, 2.6, M.teal, 2, 0.8, 1.7); sl.rotation.x = 0.55;
  cyl(pg, 0.9, 0.9, 0.25, 8, M.primary, -1, 0, 2);
  if (lvl >= 2) { const c = new THREE.Group(); c.position.set(0, 0, -6); g.add(c); plane(c, 12, 8, M.cage, 0, 0.03, 0); for (const [w, d, x, z] of [[12, 0.08, 0, -4], [12, 0.08, 0, 4], [0.08, 8, -6, 0], [0.08, 8, 6, 0]]) { box(c, w, 0.12, d, M.dark, x, 3, z); box(c, w, 0.6, d, M.dark, x, 0, z); } for (const [x, z] of [[-6, -4], [6, -4], [-6, 4], [6, 4], [0, -4], [0, 4]]) box(c, 0.12, 3, 0.12, M.dark, x, 0, z); ctx.drills.push({ kind: 'cage', obj: c, w: 10, d: 6, casual: true }); }
  if (lvl >= 3) { for (const [x, z] of [[7, 3], [7, 6], [-7, 6]]) { box(g, 1.8, 0.7, 0.8, M.wood, x, 0, z); box(g, 1.8, 0.08, 0.4, M.wood, x, 0.45, z - 0.7); box(g, 1.8, 0.08, 0.4, M.wood, x, 0.45, z + 0.7); } }
  if (lvl >= 4) { const h = new THREE.Group(); h.position.set(10, 0, -6); g.add(h); box(h, 7, 3.5, 6, M.wood); gable(h, 7.4, 6.6, 2, M.primary, 0, 3.5, 0); vplane(h, 3.6, 0.8, M.sign, 0, 2.6, 3.05); flagPole(g, M, ctx, 14, -1, 7); }
  return [lvl >= 4 ? 26 : 14, 4, 20];
}
function buildPlaza(g, M, lvl, ctx) {
  if (lvl >= 2) box(g, 14, 0.08, 10, M.plaza, 0, 0, 0);
  box(g, 1.6, 1.6, 1.6, M.concrete); const s = new THREE.Group(); s.position.set(0, 1.6, 0); g.add(s);
  box(s, 0.45, 0.9, 0.3, M.gold, -0.15, 0, 0); box(s, 0.45, 0.8, 0.3, M.gold, 0.2, 0, 0.1); box(s, 0.7, 0.9, 0.4, M.gold, 0, 0.8, 0); box(s, 0.38, 0.38, 0.38, M.gold, 0, 1.7, 0); box(s, 0.2, 0.7, 0.2, M.gold, 0.45, 1.3, 0);
  if (lvl >= 2) for (let a = 0; a < 6; a++) flagPole(g, M, ctx, Math.cos(a / 6 * Math.PI * 2) * 5, Math.sin(a / 6 * Math.PI * 2) * 3.5, 6);
  if (lvl >= 3) { const m = new THREE.Group(); m.position.set(0, 0, -8); g.add(m); block(m, M, { w: lvl === 4 ? 14 : 9, d: 5, floors: lvl === 4 ? 2 : 1, fh: 3.6, wall: M.white, band: M.secondary, win: 0.7 }); vplane(m, 2.6, 2.6, M.crest, 0, lvl === 4 ? 7.6 : 4, 0); }
  if (lvl === 4) { const t = new THREE.Group(); t.position.set(-6, 0, 2); g.add(t); box(t, 2, 1, 2, M.dark); cyl(t, 0.6, 0.3, 1.6, 8, M.gold, 0, 1, 0); dome(t, 1.4, M.gold, 0, 2.6, 0, 1, 1); box(t, 0.3, 1, 1.6, M.gold, 0, 2.4, 0); }
  return [16, lvl >= 3 ? 9 : 4, lvl >= 3 ? 20 : 10];
}

// ---------------- props ----------------
export function flagPole(g, M, ctx, x, z, h) { cyl(g, 0.06, 0.08, h, 4, M.white, x, 0, z); const f = new THREE.Object3D(); f.position.set(x + 0.05, h - 1.05, z); g.add(f); ctx.markers.push({ kind: 'flag', obj: f }); }
function billboard(root, M, ctx, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = 0; root.add(g); box(g, 0.3, 3, 0.3, M.dark, -3, 0, 0); box(g, 0.3, 3, 0.3, M.dark, 3, 0, 0); box(g, 8.4, 2.4, 0.3, M.dark, 0, 2.8, -0.1); vplane(g, 8, 2, M.board, 0, 3, 0.07); }
function ledScreen(root, M, ctx, x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); box(g, 0.6, 6, 0.6, M.dark); box(g, 7, 4, 0.4, M.dark, 0, 6, 0); vplane(g, 6.6, 3.6, M.board, 0, 6.2, 0.22); }
function scoutTower(root, M, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(g, 0.12, 4, 0.12, M.metal, a, 0, b); box(g, 1.8, 0.2, 1.8, M.wood, 0, 4, 0); box(g, 1.8, 1, 0.08, M.primary, 0, 4.2, 0.9); box(g, 2, 0.15, 2, M.secondary, 0, 5.6, 0); for (const [a, b] of [[-0.85, -0.85], [0.85, -0.85]]) box(g, 0.08, 1.6, 0.08, M.metal, a, 4, b); }
function bikeRack(root, M, x, z) { box(root, 0.05, 0.6, 1.5, M.dark, x, 0, z); cyl(root, 0.3, 0.3, 0.05, 6, M.red, x + 0.1, 0.1, z - 0.4).rotation.z = Math.PI / 2; }
function construction(root, M, ctx, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
  box(g, 16, 0.06, 12, M.sand, 0, 0, 0);
  for (const [w, d, px, pz] of [[16, 0.1, 0, -6], [16, 0.1, 0, 6], [0.1, 12, -8, 0], [0.1, 12, 8, 0]]) { const n = Math.max(w, d) / 2; for (let i = 0; i < n; i++) { const o = -Math.max(w, d) / 2 + 1 + i * 2; box(g, w > d ? 1.7 : 0.12, 0.9, w > d ? 0.12 : 1.7, i % 2 ? M.orange : M.white, px + (w > d ? o : 0), 0, pz + (w > d ? 0 : o)); } }
  for (const [px, pz, r] of [[-4, 2, 2], [-1, 3, 1.4]]) pyramid(g, r, r * 0.8, M.gravel, px, 0, pz, 6);
  box(g, 4, 0.5, 4, M.concrete, 3, 0, -1); for (const [a, b] of [[1.5, -2.5], [4.5, -2.5], [1.5, 0.5], [4.5, 0.5]]) box(g, 0.3, 5, 0.3, M.concreteDark, a, 0, b);
  box(g, 1, 16, 1, M.yellow, -5, 0, -3);
  const jib = new THREE.Group(); jib.position.set(x - 5, 16, z - 3); ctx.markers.push({ kind: 'crane', obj: jib, world: true });
  box(jib, 18, 0.7, 0.7, M.yellow, 5, 0, 0); box(jib, 2.5, 1.5, 1.5, M.concreteDark, -4, -0.6, 0); box(jib, 1.4, 1.2, 1.2, M.dark, 0, -1.2, 0); box(jib, 0.05, 6, 0.05, M.dark, 11, -6, 0); box(jib, 1.2, 0.4, 1.2, M.wood, 11, -6.4, 0);
  const sg = new THREE.Group(); sg.position.set(0, 0, 6.3); g.add(sg); box(sg, 0.2, 2.6, 0.2, M.dark, -2, 0, 0); box(sg, 0.2, 2.6, 0.2, M.dark, 2, 0, 0); box(sg, 4.6, 1.4, 0.15, M.orange, 0, 1.6, 0);
  ctx.pick.push({ key: 'expansion', level: 0, center: new THREE.Vector3(x, 4, z), size: new THREE.Vector3(16, 8, 12), group: g });
}
function trees(ctx, stage, identity, x0, x1, z0, z1) {
  const rnd = mulberry(42 + stage), list = []; const dens = identity === 'community' ? 1.6 : 1;
  const free = (x, z) => !(x > x0 - 3 && x < x1 + 3 && z > z0 - 3 && z < z1 + 3) && Math.abs(z - ROAD_Z) > 7 && !(Math.abs(x - 4) < 6 && z > z1 && z < ROAD_Z);
  for (let i = 0; i < 520 * dens; i++) { const x = -190 + rnd() * 380, z = -150 + rnd() * 300; if (free(x, z) && !(NEXT_SITE[stage - 1] && Math.abs(x - NEXT_SITE[stage - 1][0]) < 10 && Math.abs(z - NEXT_SITE[stage - 1][1]) < 8)) list.push([x, z, 0.7 + rnd() * 0.7, rnd()]); }
  // a row of trees inside the plot border
  for (let x = x0 + 4; x < x1 - 4; x += 7 / dens) { list.push([x, z0 + 2.5, 0.6 + rnd() * 0.3, rnd()]); }
  for (let z = z0 + 6; z < z1 - 6; z += 7 / dens) list.push([x0 + 2.5, z, 0.6 + rnd() * 0.3, rnd()]);
  ctx.trees = list;
}
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
