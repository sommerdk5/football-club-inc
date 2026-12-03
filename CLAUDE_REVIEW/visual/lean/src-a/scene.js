/* Direction A – club layout per stage (1–4) and identity. Pure data + small draw closures.
 * Coordinates are tiles on a 44×44 world; the playable area expands outward with each stage. */
'use strict';
const STAGES = [
  null,
  { label: 'Small grassroots club', short: 'Grassroots', bounds: [15, 13, 33, 36] },
  { label: 'Growing talent club', short: 'Talent club', bounds: [9, 7, 37, 38] },
  { label: 'Professional football club', short: 'Professional', bounds: [3, 3, 42, 42] },
  { label: 'International football empire', short: 'Empire', bounds: [0, 0, 44, 44] },
];
const IDENTITIES = {
  talent: { label: 'Talent Factory', blurb: 'Scouting lab, extra small-sided pitches, data screens.' },
  academy: { label: 'Academy Powerhouse', blurb: 'Bigger academy, residence, many youth pitches.' },
  community: { label: 'Community Club', blurb: 'Community hub, market stalls, playground, bunting.' },
  commercial: { label: 'Commercial Powerhouse', blurb: 'Megastore early, billboards, hotel, LED.' },
  giant: { label: 'Sporting Giant', blurb: 'Bigger stands, hall of fame, extra floodlights & flags.' },
};
const PALETTES = [
  { id: 'crimson', name: 'Crimson & White', primary: '#C8102E', secondary: '#FFFFFF' },
  { id: 'navy', name: 'Navy & Gold', primary: '#1E3F7A', secondary: '#F2B705' },
  { id: 'emerald', name: 'Emerald & Black', primary: '#0E8A4F', secondary: '#111827' },
  { id: 'violet', name: 'Violet & Lime', primary: '#5B2A86', secondary: '#B8E62B' },
  { id: 'sky', name: 'Sky & Navy', primary: '#4BA3E3', secondary: '#13254A' },
];
/* Extra catalogue entries for non-building targets */
const CAT = {
  stand: { name: 'Stand', levels: ['Terrace', 'Covered stand', 'Two-tier stand', 'Bowl section'], effect: ['+150 seats', '+600 seats', '+2,400 seats', '+6,000 seats, hospitality'] },
  pitch: { name: 'Main pitch', levels: ['Worn grass', 'Maintained', 'Professional', 'Elite hybrid turf'], effect: ['Base match income', '+5% performance', '+10% performance', '+15% performance, TV-ready'] },
  training: { name: 'Training pitch', levels: ['Worn grass', 'Maintained', 'Professional', 'Elite floodlit'], effect: ['+1 squad slot', '+2% training', '+5% training', '+8% training, night sessions'] },
  lot: { name: 'Car park', levels: ['Gravel lot', 'Asphalt car park', 'Lit car park', 'Multi-storey car park'], effect: ['+30 spectators', '+120 spectators', '+250 spectators', '+600 spectators'] },
};

function buildScene(stage, identity, pal, clubName, overrides = {}) {
  const S = stage, I = identity, ground = [], objs = [], dyn = { trainingPitches: [], lots: [], fanPaths: [], busBays: [] };
  const [bx0, by0, bx1, by1] = STAGES[S].bounds;
  const inA = (x, y) => x >= bx0 && x <= bx1 && y >= by0 && y <= by1;
  const lvOf = (id, base) => Math.max(1, Math.min(4, overrides[id] ?? base));
  const addB = (id, key, x, y, w, d, base, hh, extra = {}) => { const lv = lvOf(id, base); objs.push({ id, kind: 'b', key, x, y, w, d, lv, hh: hh[lv - 1] ?? hh[hh.length - 1], pal, draw: o => B[key].draw({ ...o, pal }), ...extra }); };
  const prop = (x, y, w, d, fn, hh = 1) => { if (inA(x, y)) objs.push({ kind: 'p', x, y, w, d, hh, draw: fn }); };

  /* --- ground layers --- */
  const roadAx0 = bx0, roadAx1 = bx1;
  ground.push({ draw: () => road(roadAx0, 31, roadAx1 - roadAx0, 2, 'x', S) });
  if (S >= 2) ground.push({ draw: () => road(34, by0, 2, 31 - by0, 'y', S) });
  if (S >= 2) ground.push({ draw: () => { quad(15.3, 26.5, 18.4, 4.3, 0, C.path, C.pathEdge, 0.8); paving(15.3, 26.5, 18.4, 4.3); } });
  else ground.push({ draw: () => { quad(19.6, 30.2, 1.2, 0.8, 0, C.dirt); quad(16.5, 25.4, 13, 0.7, 0, 'rgba(199,167,116,.6)'); } });
  if (S >= 3) ground.push({ draw: () => { quad(15.2, 13.8, 17.6, 0.6, 0, C.path); quad(15, 13.8, 0.7, 13, 0, C.path); quad(32.4, 13.8, 0.9, 13, 0, C.path); } });

  // main pitch (ground) – clickable
  const pitchLv = lvOf('pitch', [1, 2, 3, 4][S - 1]);
  ground.push({ id: 'pitch', cat: 'pitch', x: 18, y: 17, w: 12, d: 8, lv: pitchLv, draw: () => pitch({ x: 18, y: 17, w: 12, d: 8, lv: pitchLv, sprinkler: !R.matchday && pitchLv >= 2 }) });
  dyn.mainPitch = { x: 18, y: 17, w: 12, d: 8, lv: pitchLv };

  // training pitches
  const slots = [[9.8, 17.5], [9.8, 22.2], [3.8, 17.5], [3.8, 22.2], [9.8, 12.9], [9.8, 8.2], [3.8, 12.9], [3.8, 8.2]];
  let nT = [0, 2, 4, 6][S - 1];
  if (I === 'talent' || I === 'academy') nT += [0, 1, 2, 2][S - 1];
  for (let i = 0; i < Math.min(nT, 8); i++) {
    const [tx, ty] = slots[i], lv = lvOf('train' + i, Math.max(1, S - (i > 3 ? 1 : 0)));
    const youth = (I === 'academy' && i % 2 === 0) || (I === 'talent' && i >= 2) || i >= 4;
    ground.push({ id: 'train' + i, cat: 'training', x: tx, y: ty, w: 5, d: 4, lv, draw: () => pitch({ x: tx, y: ty, w: 5, d: 4, lv, small: true }) });
    dyn.trainingPitches.push({ x: tx, y: ty, w: 5, d: 4, lv, drill: i % 4, youth, seed: i * 17 + 3 });
    if (lv >= 4) { prop(tx - 0.3, ty - 0.3, 0.2, 0.2, () => floodlight(tx - 0.2, ty - 0.2, 2.2, R.matchday)); prop(tx + 5.1, ty + 4.1, 0.2, 0.2, () => floodlight(tx + 5.2, ty + 4.2, 2.2, R.matchday)); }
  }
  if (S === 1) dyn.kidsOnMain = true;

  // car parks (ground) with parked cars
  const lot = (id, x, y, w, d, lv) => { ground.push({ id, cat: 'lot', x, y, w, d, lv, draw: () => carPark(x, y, w, d, lv, id) }); dyn.lots.push({ x, y, w, d }); };
  if (S === 1) lot('lot', 18, 33.6, 7, 2.2, lvOf('lot', 1));
  if (S === 2) { lot('lot', 16, 33.6, 12, 3.6, lvOf('lot', 2)); lot('lot2', 30, 26.8, 3.6, 3.8, lvOf('lot', 2)); }
  if (S >= 3) { lot('lot', 10, 33.6, 20, 5, lvOf('lot', 3)); lot('lot2', 30, 26.8, 3.6, 3.8, 3); }

  /* --- stadium --- */
  const giant = I === 'giant' ? 2 : 0;
  const clubCtx = { pal, clubName };
  if (S === 1) {
    objs.push({ kind: 'p', x: 17.6, y: 16.6, w: 12.8, d: 0.1, hh: 0.4, draw: () => rail(17.6, 16.6, 12.8, 'x') });
    objs.push({ kind: 'p', x: 17.6, y: 25.3, w: 12.8, d: 0.1, hh: 0.4, draw: () => rail(17.6, 25.3, 12.8, 'x') });
    objs.push({ kind: 'p', x: 17.6, y: 16.6, w: 0.1, d: 8.8, hh: 0.4, draw: () => rail(17.6, 16.6, 8.8, 'y') });
    objs.push({ kind: 'p', x: 30.4, y: 16.6, w: 0.1, d: 8.8, hh: 0.4, draw: () => rail(30.4, 16.6, 8.8, 'y') });
    prop(22.5, 15.6, 1.2, 0.5, () => dugout(22.5, 15.6, pal)); prop(24.6, 15.6, 1.2, 0.5, () => dugout(24.6, 15.6, pal));
  } else {
    const N = S === 2 ? { x: 19, y: 14.8, w: 10, d: 2, lv: 2 } : { x: 18, y: 14.3, w: 12, d: 2.5, lv: S };
    objs.push({ id: 'standN', kind: 's', cat: 'stand', label: 'North stand', x: N.x, y: N.y, w: N.w, d: N.d, lv: lvOf('standN', N.lv), hh: 3, draw: o => stand({ ...o, side: 'N', pal, extra: giant, clubName }) });
    const Sd = S === 2 ? { x: 19, y: 25.3, w: 10, d: 1.3, lv: 1 } : { x: 18, y: 25.2, w: 12, d: 1.5, lv: S };
    objs.push({ id: 'standS', kind: 's', cat: 'stand', label: 'South stand', x: Sd.x, y: Sd.y, w: Sd.w, d: Sd.d, lv: lvOf('standS', Sd.lv), hh: 3, draw: o => stand({ ...o, side: 'S', pal, extra: giant ? 1 : 0, clubName }) });
    if (S >= 3) {
      const sideLv = S === 3 ? (giant ? 3 : 2) : 4;
      objs.push({ id: 'standW', kind: 's', cat: 'stand', label: 'West stand', x: 15.6, y: 17, w: 2.2, d: 8, lv: lvOf('standW', sideLv), hh: 3, draw: o => stand({ ...o, side: 'W', pal, extra: giant, clubName }) });
      objs.push({ id: 'standE', kind: 's', cat: 'stand', label: 'East stand', x: 30.2, y: 17, w: 2.2, d: 8, lv: lvOf('standE', sideLv), hh: 3, draw: o => stand({ ...o, side: 'E', pal, extra: giant ? 1 : 0, clubName }) });
    }
    if (S === 4) {
      const ch = 9 * 0.2 + 0.15 + 1.1 + giant * 0.2;
      for (const [cx, cy, cw, cd] of [[15.6, 14.3, 2.4, 2.7], [30, 14.3, 2.4, 2.7], [15.6, 25, 2.4, 1.7], [30, 25, 2.4, 1.7]]) objs.push({ kind: 'p', x: cx, y: cy, w: cw, d: cd, hh: ch, draw: () => stadiumCorner(cx, cy, cw, cd, ch, pal) });
      objs.push({ kind: 'p', x: 15.5, y: 14.2, w: 0.01, d: 0.01, hh: 6, late: true, draw: () => arch(15.8, 32.2, 15.2, ch + 0.2, 3.2 + giant * 0.4, pal) });
    }
    // floodlights
    const fl = S === 2 ? [[17.4, 16.4], [30.6, 16.4], [17.4, 25.6], [30.6, 25.6]] : [[15.2, 13.9], [32.8, 13.9], [15.2, 26.6], [32.8, 26.6]];
    const fh = S === 2 ? 2.6 : S === 3 ? 4 : 0;
    if (fh) for (const [fx, fy] of fl) prop(fx, fy, 0.2, 0.2, () => floodlight(fx, fy, fh, R.matchday));
    if (giant && S >= 3) for (const [fx, fy] of [[24, 13.6], [24, 27]]) prop(fx, fy, 0.2, 0.2, () => floodlight(fx, fy, S === 4 ? 6 : 4.4, R.matchday));
    if (S === 3) prop(15.4, 14.4, 2, 0.2, () => bigScreen(15.4, 14.4, 2, pal, R.matchday));
    dyn.gates = S === 2 ? [[24, 27]] : [[20, 26.9], [24, 26.9], [28, 26.9]];
  }
  if (S === 1) dyn.gates = [[19.5, 26]];

  /* --- core buildings (fixed plots, visibly upgrading) --- */
  addB('clubhouse', 'clubhouse', 16, 26.8, 3.6, 3.2, S, [2, 2.6, 2.2, 3]);
  addB('lockers', 'lockers', 20.2, 27, 2.6, 2.4, S, [1, 1.2, 1.3, 1.9]);
  addB('food', 'food', 23.4, 27, 2.8, 2.6, S, [1, 1, 1.2, 1.8]);
  addB('shop', 'shop', 26.8, 27, 2.8, 2.6, I === 'commercial' && S >= 2 ? S + 1 : S, [1, 1, 1.4, 2.4]);
  if (S >= 2) addB('academy', 'academy', 9.8, 26.8, 4.6, 3.4, (I === 'academy' ? 1 : 0) + S - 1, [1.6, 1.6, 2, 2.8]);
  if (S >= 2) addB('offices', 'offices', S === 2 ? 30.6 : 37, S === 2 ? 11.5 : 12, S === 2 ? 2.8 : 4, S === 2 ? 2.4 : 3.5, S === 2 ? 1 : 3, [1, 1.5, 2.6, 2.6]);
  if (S === 4) addB('hq', 'offices', 37.5, 3.6, 4, 4, 4, [6, 6, 6, 6.6]);
  if (S === 4) addB('parkade', 'parkade', 3.5, 33.6, 5.5, 5, 4, [2.4]);
  if (S === 4) addB('indoor', 'indoor', 3.8, 3.6, 5, 3.8, S, [2.3]);

  /* --- identity landmark --- */
  const landLv = [0, 1, 2, 4][S - 1] + (S === 3 && I !== 'commercial' ? 1 : 0);
  if (S >= 2) {
    if (I === 'talent') addB('scouting', 'scouting', 21, 8.6, 4, 3.6, landLv, [1.5, 1.8, 2.2, 2.6]);
    if (I === 'academy') addB('dorms', 'dorms', 19.6, 8.6, 6, 3.8, landLv, [1.6, 2.2, 2.6, 3.2]);
    if (I === 'community') addB('community', 'community', 19, 8.2, 7, 5, landLv, [1.4, 1.6, 1.9, 2.1]);
    if (I === 'commercial') addB('hotel', 'hotel', 21, 8.4, 4.4, 4.4, landLv, [2.5, 3.5, 4.5, 5.5]);
    if (I === 'giant') addB('museum', 'museum', 21.2, 8.8, 3.6, 3.6, landLv, [1.5, 1.8, 2.1, 2.4]);
  }
  if (I === 'academy' && S >= 3) addB('academy2', 'academy', 3.8, 26.8, 5, 3.4, S - 1, [1.6, 1.6, 2, 2.8], { label: 'Academy annexe' });
  if (I === 'commercial' && S >= 3) addB('megastore', 'shop', 37, 25.6, 5, 4.4, 4, [2.4], { label: 'Flagship megastore' });
  if (I === 'commercial' && S === 4) addB('hotel2', 'hotel', 37, 17.6, 4.4, 4.4, 3, [4.5], { label: 'Matchday hotel' });
  if (I === 'talent' && S === 4) addB('scout2', 'scouting', 37, 17.8, 4, 3.6, 3, [2.2], { label: 'Performance lab' });
  if (I === 'giant' && S >= 3) prop(24, 29.9, 0.6, 0.6, () => statue(24.3, 30.2, pal));
  if (I === 'community') {
    if (S === 1) { prop(15.6, 19, 1.2, 1, () => tent(15.6, 19, 1.2, 1, '#F2C14E', '#fff')); prop(15.6, 21, 1.2, 1, () => tent(15.6, 21, 1.2, 1, pal.primary, '#fff')); }
    prop(16, 31.0, 0.1, 0.1, () => bunting([16, 30.9], [23, 30.9], 1.1, [pal.primary, pal.secondary, '#F2C14E', '#7CC573']));
    if (S >= 3) for (let i = 0; i < 4; i++) prop(36.8 + (i % 2) * 2.3, 26 + Math.floor(i / 2) * 2, 1.4, 1.1, () => tent(36.8 + (i % 2) * 2.3, 26 + Math.floor(i / 2) * 2, 1.4, 1.1, ['#F2C14E', pal.primary, '#E86A50', '#7CC573'][i], '#fff'));
  }
  if (I === 'commercial') {
    const bbs = S === 1 ? [[24, 30.7]] : S === 2 ? [[17, 30.9], [21, 30.9], [27, 33.3]] : [[11, 30.9], [17, 33.3], [21, 33.3], [25, 33.3], [36.4, 10]];
    bbs.forEach(([bx, by], k) => prop(bx, by, 2, 0.15, () => billboard(bx, by, 'x', pal, k)));
    if (S >= 3) prop(33.2, 27.2, 0.4, 0.4, () => ledTotem(33.2, 27.2, pal));
  }
  if (I === 'talent' && S >= 2) for (let i = 0; i < 6; i++) prop(15.9, 7.6 + S * 3 + i * 0.6, 0.1, 0.1, () => cone(15.9, 7.6 + S * 3 + i * 0.6));

  /* --- flags & signage --- */
  prop(21.4, 30.4, 0.2, 0.2, () => flag(21.4, 30.4, S >= 3 ? 2.6 : 2, pal.primary, pal.secondary, 1));
  if (S >= 3) {
    const n = I === 'giant' ? 10 : 6;
    for (let i = 0; i < n; i++) { const fx = 15 + i * (18 / (n - 1)); prop(fx, 33.1, 0.1, 0.1, () => (S === 4 && i % 2) ? flag(fx, 33.1, 2.2, ...nationFlag(i), 0.9, nationFlag(i)[3], nationFlag(i)[2]) : flag(fx, 33.1, 2.2, pal.primary, pal.secondary, 0.9)); }
  }
  if (S === 4) {
    // fan zone east-south
    ground.push({ draw: () => { quad(37, 33.6, 6, 9, 0, C.path, C.pathEdge, 0.8); paving(37, 33.6, 6, 9); } });
    prop(37.6, 34.4, 2, 0.2, () => bigScreen(37.6, 34.4, 1.4, pal, true));
    for (let i = 0; i < 3; i++) prop(37.6 + i * 1.7, 37.2, 1.2, 0.9, () => tent(37.6 + i * 1.7, 37.2, 1.2, 0.9, [pal.primary, '#F2C14E', pal.primary][i], '#fff'));
    prop(38.5, 40.3, 2.5, 0.6, () => bus(38.5, 40.3, 'x', pal, true));
    for (let i = 0; i < 8; i++) { const fx = 1 + i * 0.6; prop(36.8, 33.8 + i * 1.1, 0.1, 0.1, () => flag(36.8, 33.8 + i * 1.1, 1.8, ...nationFlag(i), 0.75, nationFlag(i)[3], nationFlag(i)[2])); }
    dyn.fanZone = { x: 37, y: 33.6, w: 6, d: 9 };
  }
  // bus stop / bus bays
  if (S >= 2) prop(36.3, 22, 1.2, 0.5, () => busStop(36.3, 22, pal));
  if (S >= 3) dyn.busBays = [[11, 37.2], [14, 37.2], [17, 37.2]];
  if (S === 2) dyn.busBays = [[36.5, 24]];
  dyn.teamCoach = S >= 2 ? [16.8, 30.55] : null;

  /* --- trees & greenery (deterministic, avoid occupied tiles) --- */
  const occ = [...objs, ...ground.filter(g => g.x !== undefined)].map(o => [o.x - 0.4, o.y - 0.4, o.x + o.w + 0.4, o.y + o.d + 0.4]);
  const busy = (x, y) => occ.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]) || (y > 30.6 && y < 33.4) || (S >= 2 && x > 33.6 && x < 36.4) || (S >= 2 && x > 15 && x < 34 && y > 26.3 && y < 31) || (S >= 3 && y > 13.6 && y < 27 && x > 15 && x < 33) || (S === 4 && x > 36.6 && y > 33.4);
  const r = rng(99 + S);
  const nTrees = [40, 70, 110, 140][S - 1] + (I === 'community' ? 25 : 0);
  for (let k = 0, placed = 0; k < 1200 && placed < nTrees; k++) {
    const tx = bx0 + 0.6 + r() * (bx1 - bx0 - 1.2), ty = by0 + 0.6 + r() * (by1 - by0 - 1.2);
    const edge = Math.min(tx - bx0, bx1 - tx, ty - by0, by1 - ty);
    if (edge > 2.4 && r() < 0.75) continue; // prefer border belts
    if (busy(tx, ty)) continue;
    occ.push([tx - 0.5, ty - 0.5, tx + 0.5, ty + 0.5]); placed++;
    const kind = r() < 0.3 ? 1 : (r() < 0.12 ? 2 : 0), s = 0.8 + r() * 0.4;
    objs.push({ kind: 'p', x: tx - 0.2, y: ty - 0.2, w: 0.4, d: 0.4, hh: 1.2, draw: () => tree(tx, ty, kind, s) });
  }
  // lamps along road
  if (S >= 2) for (let lx = bx0 + 2; lx < bx1 - 1; lx += 4) prop(lx, 30.7, 0.1, 0.1, () => lamp(lx, 30.7, R.matchday && S >= 3));

  return { ground, objs: depthSort(objs), dyn, stage: S, identity: I, bounds: STAGES[S].bounds };
}
function nationFlag(i) { // generic, non-specific tricolours / bicolours
  const F = [['#1E5AA8', '#FFFFFF', '#D62828', 't'], ['#2A9D8F', '#F4F1DE', '#E76F51', 'v'], ['#111827', '#F2C14E', '#C8102E', 't'], ['#0E8A4F', '#FFFFFF', '#F28C28', 'v'], ['#5B2A86', '#FFFFFF', '#5B2A86', 't'], ['#F2C14E', '#1E3F7A', '#F2C14E', 'v'], ['#D62828', '#FFFFFF', '#D62828', 't'], ['#4BA3E3', '#FFFFFF', '#4BA3E3', 't']];
  const f = F[i % F.length]; return [f[0], f[1], f[3], f[2]];
}

/* ---------- ground helpers ---------- */
function road(x, y, w, d, axis, S) {
  quad(x, y, w, d, 0, C.road);
  if (axis === 'x') { quad(x, y - 0.15, w, 0.15, 0, C.kerb); quad(x, y + d, w, 0.15, 0, C.kerb); for (let u = x + 0.3; u < x + w - 0.6; u += 1.2) quad(u, y + d / 2 - 0.04, 0.6, 0.08, 0, C.roadLine); }
  else { quad(x - 0.15, y, 0.15, d, 0, C.kerb); quad(x + w, y, 0.15, d, 0, C.kerb); for (let v = y + 0.3; v < y + d - 0.6; v += 1.2) quad(x + w / 2 - 0.04, v, 0.08, 0.6, 0, C.roadLine); }
  if (S >= 3 && axis === 'x') for (let u = 16; u < 32; u += 0.35) quad(u, y + 0.2, 0.2, d - 0.4, 0, 'rgba(255,255,255,0.0)');
  if (axis === 'x' && S >= 2) for (let k = 0; k < 6; k++) quad(23 + k * 0.35, y + 0.15, 0.2, d - 0.3, 0, 'rgba(255,255,255,0.85)'); // zebra crossing
}
function paving(x, y, w, d) { const c = R.ctx; for (let u = x + 1; u < x + w; u += 1) line(P3(u, y, 0), P3(u, y + d, 0), 'rgba(170,150,110,0.18)', 0.6); for (let v = y + 1; v < y + d; v += 1) line(P3(x, v, 0), P3(x + w, v, 0), 'rgba(170,150,110,0.18)', 0.6); }
function carPark(x, y, w, d, lv, seed) {
  quad(x, y, w, d, 0, lv === 1 ? '#CDBE9C' : C.asphalt, lv === 1 ? '#b5a57f' : '#4a5260', 0.8);
  if (lv === 1) { const r = rng(5); for (let i = 0; i < 30; i++) ellipseG(x + r() * w, y + r() * d, 0.08, 0.05, 0, 'rgba(120,100,70,.4)'); }
  const along = w >= d, n = along ? Math.floor(w / 0.7) : Math.floor(d / 0.7);
  const rows = along ? Math.max(1, Math.floor(d / 1.7)) : Math.max(1, Math.floor(w / 1.7));
  const r = rng(seed.length * 31 + Math.round(x)); const fillP = R.matchday ? 0.88 : 0.22;
  const cols = ['#E2574C', '#F5F5F5', '#3B6FB6', '#F2C14E', '#2D3340', '#8E9AAF', '#58B368'];
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const cx = along ? x + 0.15 + i * 0.7 : x + 0.25 + j * 1.7, cy = along ? y + 0.25 + j * 1.7 : y + 0.15 + i * 0.7;
    if (lv >= 2) along ? line(P3(cx - 0.05, cy - 0.1, 0), P3(cx - 0.05, cy + 1.1, 0), 'rgba(255,255,255,.7)', 0.6) : line(P3(cx - 0.1, cy - 0.05, 0), P3(cx + 1.1, cy - 0.05, 0), 'rgba(255,255,255,.7)', 0.6);
    if (r() < fillP) car(along ? cx + 0.05 : cx, along ? cy : cy + 0.05, along ? 'y' : 'x', cols[(r() * cols.length) | 0]);
  }
  if (lv >= 3) for (let u = x + 1; u < x + w; u += 4) lamp(u, y + d - 0.1, R.matchday);
}
function rail(x, y, len, axis) {
  for (let i = 0; i <= len; i += 0.8) { const px = axis === 'x' ? x + i : x, py = axis === 'x' ? y : y + i; line(P3(px, py, 0), P3(px, py, 0.3), '#f4f4f4', 1.1); }
  line(P3(x, y, 0.3), axis === 'x' ? P3(x + len, y, 0.3) : P3(x, y + len, 0.3), '#ffffff', 1.4);
  line(P3(x, y, 0.3), axis === 'x' ? P3(x + len, y, 0.3) : P3(x, y + len, 0.3), 'rgba(0,0,0,.12)', 0.4);
}
function dugout(x, y, pal) { box(x, y, 0, 1.2, 0.5, 0.45, '#E9EDF2', { lw: 0.5 }); onFace('L', x, y, 0, 1.2, 0.5, 0.45, c => { c.fillStyle = '#2f3a52'; c.fillRect(0.08, 0.1, 1.04, 0.3); c.fillStyle = pal.primary; c.fillRect(0, 0, 1.2, 0.07); }); }
function busStop(x, y, pal) { box(x, y, 0.55, 1.2, 0.5, 0.06, pal.primary, { lw: 0.5 }); line(P3(x + 0.05, y + 0.05, 0), P3(x + 0.05, y + 0.05, 0.55), '#888', 0.8); line(P3(x + 1.15, y + 0.05, 0), P3(x + 1.15, y + 0.05, 0.55), '#888', 0.8); box(x, y, 0, 1.2, 0.06, 0.5, '#bfe3f5', { lw: 0.3, rim: false }); }
function statue(x, y, pal) { box(x - 0.3, y - 0.3, 0, 0.6, 0.6, 0.35, '#dcd6c8'); at(x, y, 0.35, c => { c.fillStyle = '#C79A3A'; c.beginPath(); c.arc(0, -17, 2.4, 0, 7); c.fill(); c.fillRect(-2.5, -14.5, 5, 7); c.fillRect(-2.2, -7.5, 1.6, 7); c.fillRect(0.8, -7.5, 1.6, 7); c.save(); c.translate(2.5, -13.5); c.rotate(-0.9); c.fillRect(0, 0, 1.4, 6); c.restore(); c.fillStyle = '#f5d27a'; c.fillRect(-2.5, -14.5, 1.4, 7); }); }
function ledTotem(x, y, pal) { box(x, y, 0, 0.4, 0.4, 2.4, '#232b3e'); const ph = R.motion ? Math.floor(R.t / 2) % 3 : 0; onFace('L', x, y, 0, 0.4, 0.4, 2.4, c => { c.fillStyle = [pal.primary, '#F2C14E', shade(pal.primary, 0.3)][ph]; c.fillRect(0.05, 0.1, 0.3, 2.1); crest(c, 0.2, 0.5, 0.13, pal); }); }

/* ---------- painter's ordering for footprints (topological, falls back to x+y) ---------- */
function behind(a, b) { const ax = a.x + a.w <= b.x + 0.001, ay = a.y + a.d <= b.y + 0.001, bx = b.x + b.w <= a.x + 0.001, by = b.y + b.d <= a.y + 0.001; if ((ax && by) || (ay && bx)) return (a.x + a.y + a.w + a.d) < (b.x + b.y + b.w + b.d); return ax || ay; }
function depthSort(list) {
  const n = list.length, out = [], state = new Uint8Array(n);
  const order = list.map((o, i) => i).sort((i, j) => (list[i].x + list[i].y) - (list[j].x + list[j].y));
  const visit = i => { if (state[i] === 2) return; if (state[i] === 1) return; state[i] = 1; for (const j of order) if (j !== i && state[j] !== 2 && behind(list[j], list[i])) visit(j); state[i] = 2; out.push(list[i]); };
  for (const i of order) visit(i);
  out.forEach((o, i) => o.order = i);
  return out;
}
