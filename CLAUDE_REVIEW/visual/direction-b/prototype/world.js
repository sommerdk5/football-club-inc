/* world.js – stage layouts, palettes, identities and the building catalogue (data only). */
'use strict';
const PALETTES = [
  { name: 'Harbour Red', p: '#c8352e', s: '#f6eedb', a: '#f2c230' },
  { name: 'Royal Blue', p: '#2a5fb0', s: '#ffffff', a: '#f2c230' },
  { name: 'Forest & Gold', p: '#2f7a4a', s: '#f1d77a', a: '#ffffff' },
  { name: 'Amber & Black', p: '#f0a224', s: '#24211f', a: '#ffffff' },
  { name: 'Claret & Sky', p: '#7b2340', s: '#9fd2ef', a: '#ffffff' },
  { name: 'Evergreen (timeline club)', p: '#147D50', s: '#FFD466', a: '#ffffff' },
];
/** Club name used on signage. Fictional. Replaced by the timeline club ("Evergreen FC") when ?state= is used. */
let CLUB = { name: 'Kestrel Bay FC', short: 'KESTREL BAY', abbr: 'KBF' };
const STAGES = [null,
  { name: 'Small grassroots club', short: 'Grassroots', W: 16, D: 13 },
  { name: 'Growing talent club', short: 'Growing', W: 22, D: 17 },
  { name: 'Professional football club', short: 'Professional', W: 28, D: 22 },
  { name: 'International football empire', short: 'Empire', W: 36, D: 28 },
];
const IDENTITIES = {
  balanced: { name: 'Balanced', emph: 'No identity yet – neutral club (what main ships today)', bump: {}, feat: null },
  talent: { name: 'Talent Factory', emph: 'Scouting hub + youth mini-pitch, busier training pitches', bump: { training: 1 }, feat: 'Talent ID centre' },
  academy: { name: 'Academy Powerhouse', emph: 'Academy upgraded one level, residence for academy players', bump: { academy: 1 }, feat: 'Academy residence' },
  community: { name: 'Community Club', emph: 'Allotments, playground, market & bunting; families in the crowd', bump: { food: 1 }, feat: 'Community hub' },
  commercial: { name: 'Commercial Powerhouse', emph: 'Shop & parking upgraded, club hotel, LED billboards, sponsor blimp', bump: { shop: 1, parking: 1 }, feat: 'Club hotel & billboards' },
  giant: { name: 'Sporting Giant', emph: 'Extra stand tier, gold trim, Hall of Fame & legends walk', bump: {}, feat: 'Hall of Fame' },
};
/** Building catalogue: level names (1-4) + short description + upgrade effect text. */
const CATALOG = {
  pitch: { name: 'Main pitch', lv: ['Worn grass', 'Maintained', 'Professional', 'Elite floodlit'], desc: 'Where the first team plays. Better turf = better form and bigger gates.', eff: ['+5% match rating', '+8% match rating', '+10% match rating, hybrid turf'] },
  stadium: { name: 'Stadium', lv: ['Rope & rail', 'Covered stand', 'Four-stand ground', 'International arena'], desc: 'Capacity and atmosphere. Drives ticket and matchday income.', eff: ['+600 seats, covered seating', '+6,400 seats, floodlights', '+38,000 seats, roof lights'] },
  clubhouse: { name: 'Clubhouse', lv: ['Club pavilion', 'Brick clubhouse', 'Modern clubhouse', 'Flagship club centre'], desc: 'Heart of the club: members, sponsors and hospitality.', eff: ['+1 sponsor slot', '+hospitality income', '+flagship events'] },
  lockers: { name: 'Changing rooms', lv: ['Changing container', 'Changing rooms', 'Dressing block', 'Player wing'], desc: 'Squad capacity and recovery.', eff: ['+4 squad places', '+recovery', '+squad cap'] },
  academy: { name: 'Academy', lv: ['Academy house', 'Academy building', 'Talent centre', 'Elite talent campus'], desc: 'Produces youth players. Higher level = better prospects.', eff: ['+1 youth intake slot', '+prospect quality', '+elite prospects'] },
  shop: { name: 'Fan shop', lv: ['Merch stall', 'Kiosk', 'Club store', 'Megastore'], desc: 'Shirts, scarves and souvenirs. Sales rise on matchdays.', eff: ['+40% merch sales', '+60% merch sales', '+90% merch sales'] },
  food: { name: 'Food & drink', lv: ['Food cart', 'Food stalls', 'Food court', 'Food hall'], desc: 'Matchday catering income and fan happiness.', eff: ['+catering income', '+fan happiness', '+premium catering'] },
  parking: { name: 'Parking', lv: ['Gravel lot', 'Asphalt car park', 'Lit car park', 'Multi-storey'], desc: 'More spaces means more fans can reach the ground.', eff: ['+40 spaces', '+evening matches', '+1,200 spaces'] },
  training: { name: 'Training ground', lv: ['Training grid', 'Training pitch', 'Training complex', 'Performance campus'], desc: 'Player development speed and injury prevention.', eff: ['+training speed', '+2 pitches', '+4 pitches, indoor hall'] },
  offices: { name: 'Club offices', lv: ['–', 'Portakabin office', 'Office row', 'Business district'], desc: 'Scouting, finance and marketing departments.', eff: ['', '', '+department slots'] },
  hq: { name: 'Headquarters', lv: ['–', '–', '–', 'HQ tower'], desc: 'Global commercial operation. Unlocks international deals.', eff: ['', '', ''] },
  hall: { name: 'Performance centre', lv: ['–', '–', '–', 'Indoor performance hall'], desc: 'Year-round indoor training, sports science.', eff: ['', '', ''] },
  transport: { name: 'Transport', lv: ['–', 'Bus stop', 'Coach bays', 'Transit hub'], desc: 'Bus and coach access for away fans and visitors.', eff: ['+coach access', '+away fans', '+international visitors'] },
  plaza: { name: 'Fan plaza', lv: ['–', '–', '–', 'Fan plaza & statue'], desc: 'Pre-match meeting point, statue of the club legend.', eff: ['', '', ''] },
  feature: { name: 'Identity feature', lv: ['Small', 'Medium', 'Large', 'Landmark'], desc: '', eff: ['Grows with stage', 'Grows with stage', 'Grows with stage'] },
};
const COSTS = [0, 12000, 85000, 640000, 4800000];

/**
 * Maps one engine timeline state (timeline.js, real engine output) to this world: absolute levels per building
 * (0 = not built -> not drawn). Mapping follows CLAUDE_REVIEW/visual/harness/timeline/README.md §3.
 */
function stateView(ts) {
  const v = ts.visualStages, f = ts.facilities, train = Math.max(0, f.pitch - 1);
  return {
    stage: ts.stage, trainCount: train, stadium: v.stadium, flood: v.floodlights,
    lv: { clubhouse: v.clubhouse, lockers: v.lockers, pitch: Math.max(1, v.pitch), academy: v.academy, food: v.food, shop: v.shop,
      parking: Math.max(1, v.parking), training: train === 0 ? 0 : train === 1 ? 2 : train <= 3 ? 3 : 4 },
    stands: { N: v.stands.north, S: v.stands.south, E: v.stands.east, W: v.stands.west },
    offices: ts.offices.count, officeNames: ts.offices.owned.map(o => o.toUpperCase()), hq: ts.offices.headquarters,
  };
}
function buildWorld(stage, ident, overrides = {}, st = null) {
  const S = STAGES[stage], W = S.W, D = S.D, E = [], bump = IDENTITIES[ident].bump;
  const lv = (type, base) => st && st.lv[type] != null ? (st.lv[type] ? Math.min(4, st.lv[type] + (overrides[type] || 0)) : 0)
    : Math.min(4, Math.max(1, base + (bump[type] || 0) + (overrides[type] || 0)));
  const add = (o) => { E.push(o); return o; };
  const flatE = (type, x, y, w, d, extra = {}) => add({ type, x, y, w, d, flat: true, ...extra });
  const bld = (type, id, x, y, w, d, base, extra = {}) => { const l = lv(type, base); return l ? add({ type, id, x, y, w, d, lvl: l, count: st && type === 'training' ? st.trainCount : undefined, ...extra }) : null; };
  const keepPart = p => {
    if (!st) return p;
    const t = p.type || 'stand';
    if (t === 'stand') {
      const l = p.side === 'C' ? Math.min(st.stands.N, st.stands.W) : st.stands[p.side];
      if (!l) return null;
      return { ...p, lvl: l, n: Math.max(1, Math.round(p.n * Math.min(1, l / Math.max(2, stage)))), roof: p.roof && l >= 2 };
    }
    if (t === 'mast') return st.flood ? p : null;
    if (t === 'boards') return st.stadium >= 3 ? p : null;
    if (t === 'screen') return st.stadium >= 4 ? p : null;
    return p;
  };
  const stadium = (parts) => parts.map(keepPart).filter(Boolean).forEach(p => add({ id: 'stadium', type: p.type || 'stand', lvl: stage, ...p }));
  let feat, pitchR;
  if (stage === 1) {
    flatE('road', 0, 11.6, W, 1.4);
    flatE('path', 10.9, 2.5, 0.6, 9.1); flatE('path', 2.2, 9.65, 8.7, 0.5);
    pitchR = [2.2, 3.6, 8.6, 5.6]; flatE('pitch', ...pitchR, { id: 'pitch', lvl: lv('pitch', 1) });
    stadium([{ type: 'railing', x: 1.8, y: 3.2, w: 9.4, d: 6.4, flat: false }, { side: 'N', x: 4.2, y: 2.25, w: 4.4, d: 0.8, n: 2 }, { type: 'dugout', x: 5.4, y: 9.22, axis: 'x' }, { type: 'dugout', x: 7.1, y: 9.22, axis: 'x' }, { type: 'hut', x: 9.2, y: 2.2, w: 0.8, d: 0.6 }]);
    bld('clubhouse', 'clubhouse', 11.8, 2.3, 3.7, 3.1, 1);
    bld('lockers', 'lockers', 12.3, 6.2, 2.8, 1.3, 1);
    bld('parking', 'parking', 11.7, 8.2, 4.0, 3.0, 1);
    bld('food', 'food', 0.5, 9.9, 1.3, 1.1, 1);
    bld('shop', 'shop', 0.5, 2.4, 1.3, 1.0, 1);
    bld('training', 'training', 0.4, 0.3, 3.4, 1.8, 1);
    feat = [8.9, 0.3, 2.6, 1.8];
  } else if (stage === 2) {
    flatE('road', 0, 15.6, W, 1.4);
    flatE('path', 13.9, 1, 0.6, 14.6); flatE('path', 0.4, 11.3, 13.5, 0.5);
    pitchR = [3.4, 4.4, 9.6, 6.2]; flatE('pitch', ...pitchR, { id: 'pitch', lvl: lv('pitch', 2) });
    stadium([{ side: 'N', x: 4.2, y: 2.3, w: 8, d: 1.6, n: 3, roof: true }, { side: 'W', x: 1.5, y: 5.0, w: 1.5, d: 5.0, n: 2 }, { type: 'railing', x: 3.1, y: 4.1, w: 10.2, d: 6.8, flat: false },
      { type: 'dugout', x: 7.0, y: 10.52, axis: 'x' }, { type: 'dugout', x: 8.8, y: 10.52, axis: 'x' }, { type: 'hut', x: 12.3, y: 2.5, w: 0.8, d: 0.6 },
      { type: 'mast', x: 3.0, y: 3.9, h: 2.8, s: 0.8 }, { type: 'mast', x: 13.4, y: 3.9, h: 2.8, s: 0.8 }, { type: 'mast', x: 3.0, y: 11.0, h: 2.8, s: 0.8 }, { type: 'mast', x: 13.4, y: 11.0, h: 2.8, s: 0.8 },
      ...(st ? [{ side: 'E', x: 13.35, y: 5.2, w: 0.5, d: 4.6, n: 1, fore: true }, { side: 'S', x: 9.9, y: 10.95, w: 3.2, d: 0.32, n: 1, fore: true }] : [])]);
    bld('training', 'training', 14.8, 0.8, 6.6, 4.3, 2);
    bld('clubhouse', 'clubhouse', 15.0, 6.4, 4.0, 3.1, 2);
    bld('lockers', 'lockers', 19.4, 6.6, 2.2, 2.8, 2);
    bld('academy', 'academy', 0.5, 12.2, 2.8, 2.7, 1);
    bld('parking', 'parking', 14.7, 10.4, 7.0, 4.6, 2);
    bld('shop', 'shop', 4.2, 12.4, 1.6, 1.5, 2);
    bld('food', 'food', 6.3, 12.3, 3.2, 1.6, 2);
    bld('transport', 'transport', 11.0, 14.6, 1.8, 0.8, 2);
    feat = [9.9, 11.9, 3.7, 2.6];
    if (st && st.offices) add({ type: 'offices', id: 'offices', x: 10.2, y: 12.3, w: 2.4, d: 1.2, lvl: 2, names: st.officeNames.slice(0, 1) });
  } else if (stage === 3) {
    flatE('road', 0, 20.6, W, 1.4);
    flatE('paving', 0.6, 13.9, 17, 0.8); flatE('paving', 17.2, 0.6, 0.8, 20.0);
    pitchR = [4.6, 5.4, 10, 6.6]; flatE('pitch', ...pitchR, { id: 'pitch', lvl: lv('pitch', 3) });
    const g = ident === 'giant' ? 1 : 0;
    stadium([{ side: 'N', x: 4.6, y: 2.4 - g * 0.4, w: 10, d: 2.5 + g * 0.4, n: 5 + g, roof: true }, { side: 'W', x: 1.4, y: 5.4, w: 2.7, d: 6.6, n: 4 + g, roof: true },
      { side: 'E', x: 15.1, y: 5.4, w: 1.5, d: 6.6, n: 2, fore: true }, { side: 'S', x: 4.6, y: 12.4, w: 10, d: 1.4, n: 2, fore: true },
      { type: 'boards', x: 4.6, y: 5.0, w: 10, d: 0.08 }, { type: 'boards', x: 4.2, y: 5.4, w: 0.08, d: 6.6 }, { type: 'boards', x: 4.6, y: 12.1, w: 10, d: 0.08, fore: true }, { type: 'boards', x: 14.85, y: 5.4, w: 0.08, d: 6.6, fore: true },
      { type: 'mast', x: 3.2, y: 3.4, h: 5.2 }, { type: 'mast', x: 16.2, y: 3.4, h: 5.2 }, { type: 'mast', x: 3.2, y: 13.2, h: 5.2, fore: true }, { type: 'mast', x: 16.6, y: 13.2, h: 5.2, fore: true }]);
    bld('training', 'training', 18.4, 0.6, 9.0, 5.0, 3);
    bld('clubhouse', 'clubhouse', 18.4, 6.6, 4.2, 3.4, 3);
    bld('academy', 'academy', 23.2, 6.6, 4.4, 3.4, 3);
    if (!st || st.offices) add({ type: 'offices', id: 'offices', x: 18.4, y: 11.0, w: st ? 3.0 : 9.0, d: 2.2, lvl: 3, names: st ? st.officeNames.slice(0, 3) : undefined });
    bld('shop', 'shop', 0.8, 15.2, 3.2, 2.4, 3);
    bld('food', 'food', 4.6, 15.0, 4.0, 2.8, 3);
    bld('parking', 'parking', 17.0 + 1.2, 14.4, 9.2, 5.4, 3);
    bld('transport', 'transport', 0.8, 18.4, 7.6, 1.8, 3);
    feat = [9.4, 15.0, 7.0, 4.8];
  } else {
    flatE('road', 0, 26.6, W, 1.4);
    flatE('paving', 0.4, 16.8, 19.6, 0.8); flatE('paving', 20.0, 0.4, 0.7, 26.2); flatE('paving', 20.0, 21.4, 15.6, 0.6);
    pitchR = [6.2, 7.2, 10.4, 6.8]; flatE('pitch', ...pitchR, { id: 'pitch', lvl: lv('pitch', 4) });
    const g = ident === 'giant' ? 1 : 0;
    stadium([{ side: 'N', x: 5.4, y: 1.8, w: 12.0, d: 5.0, n: 8 + g, roof: true }, { side: 'W', x: 1.4, y: 7.2, w: 4.4, d: 6.8, n: 6 + g, roof: true }, { side: 'C', x: 1.4, y: 1.8, w: 4.0, d: 5.0, n: 7 + g, roof: true },
      { side: 'E', x: 17.0, y: 7.2, w: 2.2, d: 6.8, n: 3, fore: true }, { side: 'S', x: 6.2, y: 14.4, w: 10.4, d: 2.0, n: 3, fore: true },
      { type: 'boards', x: 6.2, y: 6.85, w: 10.4, d: 0.08 }, { type: 'boards', x: 5.9, y: 7.2, w: 0.08, d: 6.8 }, { type: 'boards', x: 6.2, y: 14.15, w: 10.4, d: 0.08, fore: true }, { type: 'boards', x: 16.75, y: 7.2, w: 0.08, d: 6.8, fore: true },
      { type: 'screen', x: 17.2, y: 14.4, w: 2.2, d: 1.6, fore: true }]);
    add({ type: 'plaza', id: 'plaza', x: 5.2, y: 17.8, w: 13.6, d: 3.2, lvl: 4 });
    bld('shop', 'shop', 0.6, 17.8, 4.0, 3.6, 4);
    bld('food', 'food', 0.6, 22.0, 4.0, 3.8, 4);
    bld('transport', 'transport', 5.2, 22.2, 7.0, 3.6, 4);
    if (!st || st.hq) add({ type: 'hq', id: 'hq', x: 21.2, y: 1.4, w: 3.6, d: 3.6, lvl: 4 });
    bld('clubhouse', 'clubhouse', 25.4, 1.4, 5.0, 4.0, 4);
    if (!st) add({ type: 'hall', id: 'hall', x: 31.0, y: 0.8, w: 4.6, d: 5.0, lvl: 4 });
    bld('training', 'training', 21.0, 6.8, 14.6, 8.8, 4);
    bld('academy', 'academy', 21.0, 16.2, 7.0, 4.6, 4);
    if (!st) add({ type: 'offices', id: 'offices', x: 28.6, y: 16.2, w: 7.0, d: 4.6, lvl: 4, names: ['SCOUTING', 'MEDIA', 'COMMERCIAL'] });
    else if (st.offices) add({ type: 'offices', id: 'offices', x: 28.6, y: 16.2, w: Math.min(7.0, 2.4 * st.offices), d: 4.6, lvl: 4, names: st.officeNames.slice(0, 3) });
    bld('parking', 'parking', 21.0, 22.4, 7.4, 3.8, 4);
    if (!st) add({ type: 'offices', id: 'offices2', x: 29.0, y: 22.6, w: 6.6, d: 3.4, lvl: 4, names: ['FINANCE', 'SPORTS SCIENCE'] });
    feat = [12.8, 22.0, 6.8, 4.2];
  }
  if (!st && IDENTITIES[ident].feat) add({ type: 'feature', id: 'feature', ident, x: feat[0], y: feat[1], w: feat[2], d: feat[3], lvl: stage });
  // identity extras
  if (ident === 'community' && E.find(e => e.id === 'clubhouse')) { E.find(e => e.id === 'clubhouse').bunting = true; }
  // scatter trees & lamps
  const r = rng(stage * 101 + 7), blocked = E.filter(e => !['road'].includes(e.type) || true).map(e => [e.x - 0.45, e.y - 0.45, (e.w || 0.3) + 0.9, (e.d || 0.3) + 0.9]);
  const isFree = (x, y) => !blocked.some(([bx, by, bw, bd]) => x > bx && x < bx + bw && y > by && y < by + bd);
  const nT = [0, 42, 44, 40, 46][stage];
  for (let i = 0, tries = 0; i < nT && tries < 4000; tries++) {
    const edge = r() < 0.7, x = edge ? (r() < 0.5 ? 0.3 + r() * 0.8 : r() * W) : r() * W, y = edge ? (x > 1.2 ? 0.25 + r() * 0.7 : r() * D) : r() * D;
    if (x < 0.25 || y < 0.25 || x > W - 0.3 || y > D - 0.3 || !isFree(x, y)) continue;
    blocked.push([x - 0.35, y - 0.35, 0.7, 0.7]); i++;
    add({ type: r() < 0.25 ? 'bush' : 'tree', kind: r() < 0.3 ? 'pine' : 'round', x, y, s: 0.75 + r() * 0.45 });
  }
  const roadE = E.find(e => e.type === 'road');
  for (let u = 1.5; u < W; u += 3.2) if (isFree(u, roadE.y - 0.3)) add({ type: 'lamp', x: u, y: roadE.y - 0.3, h: 1.2 });
  return { stage, W, D, ents: E, pitch: pitchR, road: roadE, feat };
}
