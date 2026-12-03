/* Grounds V2 – organic layout (DESIGN MOCK, not app code).
 * layoutV2(state, opt) is a PURE, DETERMINISTIC function of the real game state:
 * what is owned and at which level. No stage labels, no randomness except integer hashes
 * of fixed coordinates, no new save fields. Same input -> same picture, and nothing that
 * is already built ever moves when something else is bought (fixed anchors; pitches use a
 * fixed slot sequence).
 * World units = the game's plot units; screen = game/grounds.ts project(): ((x-y)*17, (x+y)*8.5).
 */
'use strict';
(function (root) {
  const TIER_STEPS = [1, 3, 6, 12];
  const vt = lv => TIER_STEPS.filter(s => lv >= s).length;
  const OFFICE_DEPT = { recruitment: 0, hr: 1, finance: 1, scouting: 2, maintenance: 2, marketing: 3, sponsorship: 3, ticket: 4, commercial: 4, logistics: 4, headquarters: 4 };
  const OFFICE_KEYS = Object.keys(OFFICE_DEPT);
  /* integer hash -> [0,1) (stable across platforms) */
  function h01(a, b, c = 0) { let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); x ^= x >>> 16; return (x >>> 0) / 4294967296; }
  const R = (x, y, w, d) => ({ x, y, w, d });
  const hit = (a, b, m = 0) => a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.d + m && a.y + a.d + m > b.y;
  const union = rs => { const x0 = Math.min(...rs.map(r => r.x)), y0 = Math.min(...rs.map(r => r.y)), x1 = Math.max(...rs.map(r => r.x + r.w)), y1 = Math.max(...rs.map(r => r.y + r.d)); return R(x0, y0, x1 - x0, y1 - y0); };

  /* ------------------------------------------------------------------ fixed anchors (one per purchase key) */
  const ROAD_Y = 8.2, ROAD_W = 1.6;              // Club Road (east-west), the spine every district hangs off
  const WAY_X = 16.2, WAY_W = 1.6;               // Stadium Way (north-south), exists once the stadium is owned
  const S = { x: 3.0, y: 14.2 };                  // senior field origin (stadium core)
  const ANCHOR = {
    // clubhouse / admin quarter (the club's heart, present from minute one)
    clubhouse: { d: 'core', x: 0.5, y: 0.4 }, lockers: { d: 'core', x: 0.5, y: 4.2 },
    social: { d: 'core', x: 7.0, y: 0.8 }, recruitment: { d: 'core', x: 6.6, y: 4.9 },
    academy: { d: 'academy', x: -21.4, y: 3.0 },
    // office park (admin quarter east), fixed slot per office (never re-ordered by purchase order)
    headquarters: { d: 'offices', x: 18.6, y: 1.8 },
    ticket: { d: 'offices', x: 25.4, y: 4.8 }, commercial: { d: 'offices', x: 29.2, y: 4.8 }, sponsorship: { d: 'offices', x: 33.0, y: 4.8 },
    marketing: { d: 'offices', x: 25.4, y: 1.0 }, logistics: { d: 'offices', x: 29.2, y: 1.0 }, finance: { d: 'offices', x: 33.0, y: 1.0 },
    hr: { d: 'offices', x: 25.4, y: -2.8 }, scouting: { d: 'offices', x: 29.2, y: -2.8 }, maintenance: { d: 'offices', x: 33.0, y: -2.8 },
    // fan street (service/commercial strip) along the stadium's east side, facing Stadium Way
    's-marketing': { d: 'fanstreet', x: 13.2, y: 11.2 }, shop: { d: 'fanstreet', x: 13.2, y: 14.0 }, food: { d: 'fanstreet', x: 13.2, y: 16.8 },
    toilets: { d: 'fanstreet', x: 13.2, y: 19.6 }, staff: { d: 'fanstreet', x: 13.2, y: 22.4 },
    parking: { d: 'transport', x: 19.4, y: 11.0 },
  };
  const OFFICE_FOOT = { headquarters: [5, 5.6], ticket: [3, 2.4], commercial: [3, 2.4], sponsorship: [3, 2.4], logistics: [3, 2.4], hr: [3, 2.6], finance: [3, 2.6], scouting: [3, 2.6], maintenance: [3, 2.6], marketing: [3, 2.6], recruitment: [3, 2] };
  /* district rectangles (reserved space; land grows to include active districts) */
  const DIST = {
    core: R(-1.4, -1.2, 12.6, 9.2),
    academy: R(-24.4, 0.6, 8.4, 7.4),
    offices: R(17.6, -4.0, 20.6, 11.8),
    stadium: R(-1.0, 10.0, 13.8, 20.4),
    fanstreet: R(12.6, 10.0, 3.4, 15.4),
    transport: R(18.0, 10.0, 10.0, 8.6),
    plaza: R(-1.0, 25.8, 17.0, 3.8),
    frontage: R(-1.4, 9.8, 13.0, 3.6),
  };

  /* ------------------------------------------------------------------ pitch slots (fixed sequence) */
  const PW = 6, PD = 8, GAP = 1.4, CW = PW * 2 + GAP, CD = PD * 2 + GAP;     // 2x2 cluster 13.4 x 17.4
  // hand-composed first clusters around the core (staggered, never a grid); procedural rings afterwards
  const HAND = [[-15.2, -9.6], [0.2, -19.4], [-16.6, -29.6], [-38.4, -11.0], [15.0, -23.2], [-35.6, -31.6], [1.6, -39.4], [16.4, -43.0], [-17.4, 11.6], [-35.0, 13.2], [-19.0, -50.0], [-37.0, -52.0]];
  // within a cluster: nearest-to-core slot first; small per-cluster stagger so rows never line up
  const SLOT_ORDER = [[1, 1], [1, 0], [0, 1], [0, 0]];
  function clusterOrigins(n) {
    const out = HAND.slice(0, n).map(([x, y]) => ({ x, y }));
    if (n <= out.length) return out;
    const reserved = [...Object.values(DIST), R(-60, ROAD_Y - 0.6, 140, ROAD_W + 1.2), R(WAY_X - 0.6, ROAD_Y, WAY_W + 1.2, 80)];
    const cand = [];
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 5; j++) {
      const x = -1 + i * 17.2 + (h01(i, j, 1) - 0.5) * 2.4, y = -10 + j * 21 + (h01(i, j, 2) - 0.5) * 2.4;
      cand.push({ x, y, k: Math.hypot(x + CW / 2 - 6, (y + CD / 2 - 6) * 0.9) + h01(i, j, 3) });
    }
    cand.sort((a, b) => a.k - b.k);
    for (const c of cand) {
      if (out.length >= n) break;
      const r = R(c.x, c.y, CW, CD);
      if (reserved.some(z => hit(r, z, 1.2)) || out.some(o => hit(r, R(o.x, o.y, CW, CD), 1.8))) continue;
      out.push({ x: c.x, y: c.y });
    }
    return out;
  }
  const PITCH_CAP = 48;          // individually drawn pitches (12 clusters); beyond: compact campus blocks
  const BLOCK = 16;              // pitches summarised per compact block (each purchase = one more mini-pitch)
  const MAX_BLOCKS = 10;         // beyond this the last block carries a running "+N" counter

  /* ------------------------------------------------------------------ main */
  function layoutV2(st, opt = {}) {
    const md = !!opt.matchday, man = opt.manifest;
    const sp = k => man && man[k];
    const F = st.facilities, Sd = st.stadium;
    const owns = k => k === 'recruitment' ? F.recruitment > 0 || !!(st.offices || {}).recruitment : !!(st.offices || {})[k];
    const academyLv = st.unlocked[3] ? Math.max(1, st.teams[3]) : 0;
    const standSum = Sd.north + Sd.south + Sd.east + Sd.west;
    const stage = {
      pitch: vt(F.pitch), clubhouse: vt(F.clubhouse), lockers: vt(F.lockers), academy: vt(academyLv), social: vt(F.social),
      stands: { north: vt(Sd.north), south: vt(Sd.south), east: vt(Sd.east), west: vt(Sd.west) },
      floodlights: st.stadiumOwned && standSum >= 8,
      stadium: st.stadiumOwned ? Math.max(1, vt(Math.floor(standSum / 4))) : 0,
    };
    const L = { items: [], ground: [], roads: [], paths: [], paved: [], hedges: [], fences: [], trees: [], props: [], actors: [], signs: [], targets: [], drawn: [], banners: [], blocks: [], lots: [], districts: [], pitches: [] };
    const occupied = [];
    const put = (id, key, x, y, extra = {}) => {
      const s = sp(key); if (!s) return null;
      const o = s.origin || [0, 0];
      const it = { id, key, x: x + o[0], y: y + o[1], w: s.plot.w, d: s.plot.d, ground: s.ground, ...extra };
      L.items.push(it); occupied.push(R(it.x, it.y, it.w, it.d)); return it;
    };
    const target = (kind, key, r, h) => L.targets.push({ kind, key, ...r, h });
    const drawn = (group, key, label, level, shownAs, ok = true) => L.drawn.push({ group, key, label, level, shownAs, ok });
    // level dressing: every purchased level adds one small prop until the next sprite tier; beyond L12 log-scaled
    const dressing = lv => { const t = vt(lv); if (!t) return 0; const base = TIER_STEPS[t - 1]; return t < 4 ? lv - base : Math.min(10, Math.floor(Math.log2(lv - 11)) + 1); };
    const addDressing = (id, x, y, w, d, lv) => { const n = dressing(lv); for (let i = 0; i < n; i++) { const f = (i + 0.5) / Math.max(n, 3); L.props.push({ kind: i % 3 === 2 ? 'lamp' : 'planter', x: x + w * Math.min(0.96, f), y: y + d + 0.25, of: id }); } return n; };

    /* ---- core: clubhouse quarter (always) ---- */
    const active = new Set(['core']);
    const A = ANCHOR;
    if (stage.clubhouse) { const it = put('clubhouse', `clubhouse.t${stage.clubhouse}`, A.clubhouse.x, A.clubhouse.y); target('facility', 'clubhouse', it, 30); const n = addDressing('clubhouse', it.x, it.y, it.w, it.d, F.clubhouse); drawn('facility', 'clubhouse', 'Clubhouse', F.clubhouse, `clubhouse.t${stage.clubhouse} + ${n} level props`); }
    if (stage.lockers) { const it = put('lockers', `lockers.t${stage.lockers}`, A.lockers.x, A.lockers.y); target('facility', 'lockers', it, 20); const n = addDressing('lockers', it.x, it.y, it.w, it.d, F.lockers); drawn('facility', 'lockers', 'Changing rooms', F.lockers, `lockers.t${stage.lockers} + ${n} level props`); }
    if (F.social > 0) { const it = put('social', `social.t${stage.social}`, A.social.x, A.social.y); target('facility', 'social', it, 20); const n = addDressing('social', it.x, it.y, it.w, it.d, F.social); drawn('facility', 'social', 'SoMe center', F.social, `social.t${stage.social} + ${n} level props`); }
    else if (st.unlocked[1]) { L.lots.push({ id: 'social', ...R(A.social.x, A.social.y, 2, 2), label: 'SoMe' }); target('facility', 'social', R(A.social.x, A.social.y, 2, 2), 6); }
    if (owns('recruitment')) { const it = put('office-recruitment', 'office-recruitment.t1', A.recruitment.x, A.recruitment.y); target('office', 'recruitment', it, 20); drawn('office', 'recruitment', 'Recruitment Office', 1, 'office-recruitment.t1'); }
    else { L.lots.push({ id: 'recruitment', ...R(A.recruitment.x, A.recruitment.y, 3, 2), label: 'Recruitment' }); target('office', 'recruitment', R(A.recruitment.x, A.recruitment.y, 3, 2), 6); }
    // paving: forecourt between the club buildings and the road, lane from road to the clubhouse door
    L.paved.push({ ...R(-0.6, 7.6, 11.2, 0.6), kind: 'stone' }, { ...R(4.7, 0.6, 1.4, 7.2), kind: 'stone' }, { ...R(-0.6, 3.5, 6.4, 0.6), kind: 'stone' });
    L.signs.push({ kind: 'gate', x: 5.4, y: ROAD_Y - 0.15 });     // crest gate over the club lane (identity anchor)

    /* ---- academy ---- */
    if (academyLv) {
      active.add('academy');
      const it = put('academy', `academy.t${stage.academy}`, A.academy.x, A.academy.y); target('academy', 'academy', it, 30);
      const n = addDressing('academy', it.x, it.y, it.w, it.d, academyLv);
      L.paved.push({ ...R(-22.2, 7.3, 5.2, 0.6), kind: 'stone' }, { ...R(-19.9, 7.3, 1.0, 0.9), kind: 'stone' });
      drawn('derived', 'academy', 'Academy (teams)', academyLv, `academy.t${stage.academy} + ${n} level props`);
    }

    /* ---- training campus: pitches in organic clusters ---- */
    const nP = F.pitch, nInd = Math.min(nP, PITCH_CAP), nClusters = Math.ceil(Math.max(nInd, 1) / 4) + (nP < PITCH_CAP && nP % 4 === 0 ? 1 : 0);
    const origins = clusterOrigins(Math.min(12, Math.max(1, nClusters)) + (nP > PITCH_CAP ? Math.min(MAX_BLOCKS, Math.ceil((nP - PITCH_CAP) / BLOCK)) : 0));
    const slot = i => { const c = origins[Math.floor(i / 4)], [sx, sy] = SLOT_ORDER[i % 4], ci = Math.floor(i / 4); const stag = (sx ? 1 : -1) * (h01(ci, 7) - 0.5) * 1.0; return { x: c.x + sx * (PW + GAP), y: c.y + sy * (PD + GAP) + stag * (sy ? 0 : 1), cluster: ci }; };
    for (let i = 0; i < nInd; i++) {
      const p = slot(i);
      const it = put(`pitch-${i}`, stage.pitch ? `pitch.t${stage.pitch}` : 'senior-field.t0', p.x, p.y, { cluster: p.cluster });
      L.pitches.push({ i, x: p.x, y: p.y, cluster: p.cluster });
      target('pitch', i, it, 4);
    }
    const usedClusters = Math.ceil(nInd / 4);
    for (let c = 0; c < usedClusters; c++) {
      const o = origins[c], inC = Math.min(4, nInd - c * 4);
      // hedge + paths wrap only what is built in this cluster (plus the surveyed next slot if it is here):
      // a cluster never shows as a big empty hedged box
      const slots = Array.from({ length: inC }, (_, k) => slot(c * 4 + k));
      if (nP < PITCH_CAP && Math.floor(nP / 4) === c) slots.push(slot(nP));
      const ub = union(slots.map(p => R(p.x, p.y, PW, PD)));
      active.add(`cluster-${c}`); L.districts.push({ id: `cluster-${c}`, ...ub });
      const two = ub.w > PW + 1, tall = ub.d > PD + 1;
      if (two) L.paths.push({ ...R(o.x + PW, ub.y - 0.6, GAP, ub.d + 1.2), kind: 'gravel' });
      if (tall) L.paths.push({ ...R(ub.x - 0.4, o.y + PD, ub.w + 0.8, GAP), kind: 'gravel' });
      L.paths.push({ ...R(ub.x - 0.5, ub.y + ub.d + 0.1, ub.w + 1.0, 0.7), kind: 'gravel' });   // walkway along the front
      L.hedges.push({ ...R(ub.x - 0.9, ub.y - 0.9, ub.w + 1.8, ub.d + 1.8), gapAt: 'S' });
      if (inC >= 3) L.props.push({ kind: 'pavilion', x: o.x + PW + 0.2, y: o.y + PD + 0.2, w: 1.0, d: 1.0 });
    }
    // the NEXT pitch slot is a surveyed build site (also the "buy pitch" target): growth is announced, not empty
    if (nP < PITCH_CAP) { const p = slot(nP); L.lots.push({ id: 'next-pitch', ...R(p.x, p.y, PW, PD), label: 'Next pitch', survey: true }); target('pitch-buy', nP, R(p.x, p.y, PW, PD), 2); }
    // beyond the cap: compact campus blocks (16 mini-pitches each); every purchase fills one more mini-pitch
    if (nP > PITCH_CAP) {
      let rest = nP - PITCH_CAP, b = 0;
      while (rest > 0) {
        const o = origins[12 + b], last = b === MAX_BLOCKS - 1, filled = last ? rest : Math.min(BLOCK, rest);
        L.blocks.push({ x: o.x, y: o.y, w: CW, d: CD, filled: Math.min(BLOCK, filled), total: filled, first: PITCH_CAP + b * BLOCK + 1 });
        L.hedges.push({ ...R(o.x - 0.9, o.y - 0.9, CW + 1.8, CD + 1.8), gapAt: 'S' }); active.add(`block-${b}`); L.districts.push({ id: `block-${b}`, ...R(o.x, o.y, CW, CD) });
        occupied.push(R(o.x, o.y, CW, CD)); target('pitch-block', b, R(o.x, o.y, CW, CD), 4);
        rest -= filled; b++; if (last) break;
      }
    }
    drawn('facility', 'pitch', 'Pitches', nP, nP > PITCH_CAP ? `${nInd} pitch sprites + ${nP - PITCH_CAP} mini-pitches in ${L.blocks.length} campus block(s)` : `${nInd} pitch sprites (pitch.t${stage.pitch})`, L.pitches.length + L.blocks.reduce((a, b) => a + b.total, 0) === nP);
    // hidden-on-map business purchases show as activity on the pitches (unchanged rule)
    drawn('activity', 'coaches', 'Coaches', F.coaches, `${Math.min(F.coaches, nInd * 2)} coach figures on pitches`);
    drawn('activity', 'balls', 'Balls', F.balls, `ball sprite per active pitch + ball bags (${Math.min(nInd, Math.ceil(F.balls / 10))})`);
    drawn('activity', 'equipment', 'Equipment', F.equipment, `cone rows / goals on ${Math.min(nInd, Math.ceil(F.equipment / 10))} pitches`);

    /* ---- stadium core ---- */
    const O = S;
    if (!st.stadiumOwned) {
      // future stadium: a signboard on the road frontage until the academy is open (next big goal),
      // then a hedged meadow site. Never a grid of empty lots. Both are the "build stadium" tap target.
      if (st.unlocked[3]) { L.lots.push({ id: 'stadium-site', ...R(O.x - 1.4, O.y - 1.6, 8.8, 11.2), label: 'Stadium site', sign: true }); active.add('stadium-site'); target('stadium-build', 'stadium', R(O.x - 1.4, O.y - 1.6, 8.8, 11.2), 8); }
      else { L.signs.push({ kind: 'board', x: O.x + 3, y: ROAD_Y + ROAD_W + 0.8, label: 'Future stadium' }); target('stadium-build', 'stadium', R(O.x + 2, ROAD_Y + ROAD_W + 0.4, 2, 1), 12); active.add('frontage'); }
    } else {
      active.add('stadium'); active.add('fanstreet'); active.add('transport'); active.add('plaza');
      put('senior-field', 'senior-field.t0', O.x, O.y); drawn('stadium', 'stadiumOwned', 'Stadium (senior field)', 1, 'senior-field.t0');
      const dep = {};
      for (const k of ['north', 'south', 'west', 'east']) {
        const t = stage.stands[k]; if (!t) { L.lots.push({ id: `stand-${k}`, ...(k === 'north' ? R(O.x, O.y - 1.45, 6, 1.25) : k === 'south' ? R(O.x, O.y + 8.2, 6, 1.25) : k === 'west' ? R(O.x - 1.45, O.y, 1.25, 8) : R(O.x + 6.2, O.y, 1.25, 8)), label: k }); continue; }
        const key = `stand-${k}${md ? '-md' : ''}.t${t}`, s = sp(key); dep[k] = k === 'north' || k === 'south' ? s.plot.d : s.plot.w;
        const [x, y] = k === 'north' ? [O.x, O.y - 0.2 - dep[k]] : k === 'south' ? [O.x, O.y + 8.2] : k === 'west' ? [O.x - 0.2 - dep[k], O.y] : [O.x + 6.2, O.y];
        const it = put(`stand-${k}`, key, x, y); target('stadium', k, it, 40); drawn('stadium', k, `Stand ${k}`, Sd[k], key);
      }
      for (const k of ['north', 'south', 'west', 'east']) if (!Sd[k]) target('stadium', k, R(O.x, O.y, 1, 1), 1);
      if (stage.stadium >= 3) {
        const ck = `stadium-corner.t${stage.stadium >= 4 ? 4 : 3}`, c = sp(ck).plot.w;
        [['north', 'west', O.x - 0.2 - c, O.y - 0.2 - c], ['north', 'east', O.x + 6.2, O.y - 0.2 - c], ['south', 'west', O.x - 0.2 - c, O.y + 8.2], ['south', 'east', O.x + 6.2, O.y + 8.2]]
          .forEach(([a, b, x, y], i) => { if (dep[a] && dep[b]) put(`corner-${i}`, ck, x, y); });
        if (dep.north && dep.east) put('big-screen', 'big-screen.t3', O.x + 6.4, O.y - 0.6 - c);
      }
      if (stage.stadium >= 4) put('arch', 'arch.t4', O.x, O.y);
      if (stage.floodlights) { const m = Math.max(1.3, ...Object.values(dep)) + 0.6; [[O.x - m, O.y - m], [O.x + 6 + m, O.y - m], [O.x - m, O.y + 8 + m], [O.x + 6 + m, O.y + 8 + m]].forEach(([x, y], i) => put(`flood-${i}`, md ? 'floodlight-on.t0' : 'floodlight.t0', x, y)); }
      const nd = dep.north ?? 1.25;
      if (Sd.vip > 0) { const it = put('vip', `vip.t${vt(Sd.vip)}`, O.x + 1.8, O.y - 0.2 - nd - 0.75); target('stadium', 'vip', it, 40); drawn('stadium', 'vip', 'VIP box', Sd.vip, `vip.t${vt(Sd.vip)}`); }
      else target('stadium', 'vip', R(O.x + 1.8, O.y - 0.2 - nd - 0.75, 2.4, 0.7), 10);
      // concourse ring around the bowl + forecourt plaza (crowd space on matchdays)
      const dN = (dep.north ?? 1.25) + 0.2, dS = (dep.south ?? 1.25) + 0.2, dW = (dep.west ?? 1.25) + 0.2, dE = (dep.east ?? 1.25) + 0.2;
      const conc = R(O.x - dW - 1.0, O.y - dN - 1.0, 6 + dW + dE + 2.0, 8 + dN + dS + 2.0);
      L.plaza = R(conc.x - 0.6, conc.y + conc.d, Math.max(14.0, 13.2 + 2.6 - conc.x), 3.8);   // forecourt grows with the south stand
      L.paved.push({ ...conc, kind: 'concourse' }, { ...L.plaza, kind: 'plaza' });
      // fan street services – a lot only when the stadium exists and the service is not yet bought
      for (const [k, ak, label] of [['marketing', 's-marketing', 'Marketing'], ['shop', 'shop', 'Fan shop'], ['food', 'food', 'Food'], ['toilets', 'toilets', 'WC'], ['staff', 'staff', 'Stewards']]) {
        const a = A[ak], lv = Sd[k];
        if (lv > 0) { const it = put(`svc-${k}`, `${k}.t${vt(lv)}`, a.x, a.y); target('stadium', k, it, 30); const n = addDressing(`svc-${k}`, it.x, it.y, it.w, it.d, lv); drawn('stadium', k, label, lv, `${k}.t${vt(lv)} + ${n} level props`); }
        else { L.lots.push({ id: `svc-${k}`, ...R(a.x, a.y, 2, 2), label }); target('stadium', k, R(a.x, a.y, 2, 2), 6); }
      }
      L.paved.push({ ...R(12.6, 10.0, 3.4, 15.6), kind: 'stone' });
      // transport: Stadium Way, parking, bus bay
      L.roads.push({ ...R(WAY_X, ROAD_Y + ROAD_W, WAY_W, 60), axis: 'y', name: 'Stadium Way' });
      const pa = A.parking;
      if (Sd.parking > 0) { const t = vt(Sd.parking); const it = put('parking', `parking.t${t}`, pa.x, pa.y); target('stadium', 'parking', it, t >= 4 ? 30 : 8); L.parking = { ...it, spaces: Sd.parking * 4, tier: t }; drawn('stadium', 'parking', 'Parking', Sd.parking, `parking.t${t} (${Sd.parking * 4} bays)`); }
      else { L.lots.push({ id: 'parking', ...R(pa.x, pa.y, 8, 3.8), label: 'Parking' }); target('stadium', 'parking', R(pa.x, pa.y, 8, 3.8), 4); }
      L.paved.push({ ...R(WAY_X + WAY_W, 20.0, 1.4, 5.0), kind: 'busbay' });
    }

    /* ---- office park: lots appear when the office's department is open (officeReason), buildings when owned ---- */
    for (const k of OFFICE_KEYS) {
      if (k === 'recruitment') continue;
      const a = A[k], [w, d] = OFFICE_FOOT[k];
      const open = st.unlocked[OFFICE_DEPT[k]] && (k !== 'headquarters' || OFFICE_KEYS.every(o => o === 'headquarters' || owns(o)));
      if (owns(k)) { active.add('offices'); const it = put(`office-${k}`, `office-${k}.t1`, a.x, a.y); target('office', k, it, 30); drawn('office', k, `${k} office`, 1, `office-${k}.t1`); }
      else if (open) { L.lots.push({ id: `office-${k}`, ...R(a.x, a.y, w, d), label: k, office: true }); target('office', k, R(a.x, a.y, w, d), 4); }
    }
    // unowned-but-open offices: no grid of empty lots – one "Office park" board on the road + corner stakes per site
    if (!active.has('offices') && L.lots.some(l => l.office)) L.signs.push({ kind: 'board', x: 24.4, y: ROAD_Y - 0.5, label: 'Office park' });
    if (active.has('offices')) {
      L.paved.push({ ...R(24.4, 7.6, 13.0, 0.6), kind: 'stone' }, { ...R(28.4, -3.4, 0.8, 11.0), kind: 'stone' }, { ...R(32.2, -3.4, 0.8, 11.0), kind: 'stone' }, { ...R(17.8, 7.6, 6.0, 0.6), kind: 'stone' });
    }

    /* ---- land: organic union of active districts on a 2-unit cell grid (+2.5 margin, concavities closed).
     * The outline grows in visible steps exactly where something was bought; never a big empty rectangle. ---- */
    const rects = [...active].map(a => DIST[a] || (a === 'stadium-site' ? R(O.x - 2.4, O.y - 2.6, 10.8, 13.2) : L.districts.find(d => d.id === a))).filter(Boolean);
    const nextLot = L.lots.find(l => l.id === 'next-pitch'); if (nextLot) rects.push(R(nextLot.x - 1, nextLot.y - 1, nextLot.w + 2, nextLot.d + 2));
    const CS = 2, M = 2.5, cells = new Set(), key = (i, j) => i + ',' + j;
    for (const r of rects) for (let i = Math.floor((r.x - M) / CS); i < Math.ceil((r.x + r.w + M) / CS); i++) for (let j = Math.floor((r.y - M) / CS); j < Math.ceil((r.y + r.d + M) / CS); j++) cells.add(key(i, j));
    // close concavities up to 3 cells wide (both directions), so the outline reads as one estate
    const has = (i, j) => cells.has(key(i, j));
    for (let pass = 0; pass < 2; pass++) { const add = []; const ks = [...cells].map(k => k.split(',').map(Number)); const i0 = Math.min(...ks.map(k => k[0])), i1 = Math.max(...ks.map(k => k[0])), j0 = Math.min(...ks.map(k => k[1])), j1 = Math.max(...ks.map(k => k[1]));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { if (has(i, j)) continue; let h = false, v = false; for (let a = 1; a <= 3 && !h; a++) for (let b = 1; b <= 3 && !h; b++) h = has(i - a, j) && has(i + b, j); for (let a = 1; a <= 3 && !v; a++) for (let b = 1; b <= 3 && !v; b++) v = has(i, j - a) && has(i, j + b); if (h && v) add.push(key(i, j)); }
      add.forEach(k => cells.add(k)); }
    L.cells = cells; L.cellSize = CS;
    const ks = [...cells].map(k => k.split(',').map(Number));
    const land = { x: Math.min(...ks.map(k => k[0])) * CS, y: Math.min(...ks.map(k => k[1])) * CS }; land.w = (Math.max(...ks.map(k => k[0])) + 1) * CS - land.x; land.d = (Math.max(...ks.map(k => k[1])) + 1) * CS - land.y;
    L.land = land;
    const inLand = (x, y) => has(Math.floor(x / CS), Math.floor(y / CS));
    const edgeDist = (x, y) => { const i = Math.floor(x / CS), j = Math.floor(y / CS); for (let r = 1; r <= 2; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (!has(i + a, j + b)) return r; return 3; };
    L.roads.push({ ...R(land.x - 40, ROAD_Y, land.w + 80, ROAD_W), axis: 'x', name: 'Club Road' });

    /* ---- connective tissue (auto-generated from what exists) ---- */
    // footpaths from each cluster to the nearest road/plaza (axis-aligned L)
    for (const d of L.districts) {
      const cx = d.x + PW + GAP / 2, toRoad = d.y + d.d < ROAD_Y ? R(cx - 0.4, d.y + d.d, 0.8, ROAD_Y - (d.y + d.d)) : R(cx - 0.4, ROAD_Y + ROAD_W, 0.8, Math.max(0, d.y - ROAD_Y - ROAD_W));
      if (toRoad.d > 0 && toRoad.d < 40) L.paths.push({ ...toRoad, kind: 'path' });
    }
    // trees: avenue along Club Road, then infill on free land cells by district density (hash, fixed cells)
    const blockers = [...occupied, ...L.paved, ...L.paths, ...L.roads, ...L.lots, ...L.blocks, ...L.districts.map(d => R(d.x - 0.6, d.y - 0.6, d.w + 1.2, d.d + 1.2))];
    const free = (x, y, r = 0.6) => !blockers.some(b => hit(R(x - r, y - r, 2 * r, 2 * r), b, 0.15));
    for (let x = land.x + 1; x < land.x + land.w - 1; x += 3.2) for (const y of [ROAD_Y - 0.7, ROAD_Y + ROAD_W + 0.7]) if (inLand(x, y) && free(x, y, 0.45) && h01(Math.round(x * 10), Math.round(y * 10), 11) < 0.8) L.trees.push({ k: 'tree', x, y, avenue: true });
    if (st.stadiumOwned) for (let y = ROAD_Y + 3; y < land.y + land.d - 1; y += 3.2) { const x = WAY_X - 0.6; if (inLand(x, y) && free(x, y, 0.45)) L.trees.push({ k: 'tree', x, y, avenue: true }); }
    // windbreaks: tree rows along the back (north/west) sides of every pitch cluster / campus block
    for (const dd of L.districts) { for (let x = dd.x; x <= dd.x + dd.w; x += 2.3) { const y = dd.y - 1.9; if (inLand(x, y) && free(x, y, 0.4)) L.trees.push({ k: h01(x * 10, y, 5) < 0.3 ? 'conifer' : 'tree', x, y }); } for (let y = dd.y; y <= dd.y + dd.d; y += 2.3) { const x = dd.x - 1.9; if (inLand(x, y) && free(x, y, 0.4)) L.trees.push({ k: h01(x, y * 10, 6) < 0.3 ? 'conifer' : 'tree', x, y }); } }
    for (let x = land.x + 0.8; x < land.x + land.w - 0.8; x += 1.7) for (let y = land.y + 0.8; y < land.y + land.d - 0.8; y += 1.7) {
      const jx = x + (h01(x * 10, y * 10, 1) - 0.5) * 1.1, jy = y + (h01(x * 10, y * 10, 2) - 0.5) * 1.1;
      if (!inLand(jx, jy)) continue;
      const edge = edgeDist(jx, jy) * CS - 1;
      const nearCore = jx > DIST.core.x - 4 && jx < DIST.core.x + DIST.core.w + 4 && jy > DIST.core.y - 4 && jy < DIST.core.y + DIST.core.d + 5;
      const p = edge < 2.6 ? 0.55 : nearCore ? 0.3 : 0.12;                      // dense green buffer on the boundary, sparse inside
      if (h01(x * 10, y * 10, 3) < p && free(jx, jy)) { const r = h01(x * 10, y * 10, 4); L.trees.push({ k: r < 0.55 ? 'tree' : r < 0.8 ? 'conifer' : 'blossom', x: jx, y: jy }); }
    }
    // home camera focus: the club's heart (clubhouse quarter + stadium if owned + first cluster)
    L.home = union([DIST.core, ...(L.districts[0] ? [R(L.districts[0].x + L.districts[0].w - PW, L.districts[0].y + L.districts[0].d - PD, PW, PD)] : []), ...(st.stadiumOwned ? [R(-1, 10, 22, 17)] : [])]);
    L.stage = stage; L.matchday = md;

    /* ---- actors: deterministic slots; the renderer picks a subset by LOD budget ---- */
    const DEPT = ['#F4C430', '#FF8A3D', '#E4482F', '#4F7CFF', st.club.primary];
    const players = (st.playersN ?? 0);
    L.pitches.forEach((p, pi) => {
      const on = Math.max(0, Math.min(10, players - pi * 10)); if (!on) return;
      const dept = Math.min(4, Math.floor(pi * 5 / Math.max(1, L.pitches.length)));
      for (let k = 0; k < on; k++) L.actors.push({ kind: 'player', x: p.x + 0.8 + h01(pi, k, 5) * 4.4, y: p.y + 0.8 + h01(pi, k, 6) * 6.4, shirt: DEPT[4 - dept], prio: 2 + (k > 5 ? 1 : 0) });
      if (F.coaches > pi * 2) L.actors.push({ kind: 'coach', x: p.x + 0.4, y: p.y + 4, shirt: '#1D2433', prio: 2 });
      if (F.balls > pi * 10) L.actors.push({ kind: 'ball', x: p.x + 3 + h01(pi, 9) * 1.4, y: p.y + 3.2 + h01(pi, 10) * 2, prio: 3 });
    });
    if (md && st.stadiumOwned) {
      const cap = Math.min(900, standSum * 12 + 60);
      for (let i = 0; i < cap; i++) {            // crowd: plaza, fan street queue, concourse, walking from parking
        const zone = i % 10 < 5 ? 'plaza' : i % 10 < 7 ? 'fan' : i % 10 < 9 ? 'concourse' : 'walk';
        let x, y;
        if (zone === 'plaza') { x = L.plaza.x + 0.3 + h01(i, 1) * (L.plaza.w - 0.6); y = L.plaza.y + 0.2 + h01(i, 2) * 3.4; }
        else if (zone === 'fan') { x = 15.4 + h01(i, 1) * 0.7; y = 10.6 + h01(i, 2) * 14.6; }
        else if (zone === 'concourse') { const a = h01(i, 3) * 4, t = h01(i, 4); [x, y] = a < 1 ? [O.x - 3.2 + t * 12.4, O.y - 3.3] : a < 2 ? [O.x + 9.0, O.y - 3.3 + t * 14.8] : a < 3 ? [O.x - 3.2 + t * 12.4, O.y + 11.4] : [O.x - 3.3, O.y - 3.3 + t * 14.8]; }
        else { x = WAY_X + 0.2 + h01(i, 1) * 1.2; y = ROAD_Y + 2 + h01(i, 2) * 16; }
        const away = h01(i, 8) < 0.12;
        L.actors.push({ kind: 'fan', x, y, shirt: away ? '#E9EEF5' : h01(i, 9) < 0.7 ? st.club.primary : st.club.secondary, shorts: away ? '#3A4256' : '#1D2433', prio: zone === 'plaza' && i < 120 ? 1 : 3 });
      }
      for (let i = 0; i < 6 + Math.min(10, Sd.staff); i++) L.actors.push({ kind: 'steward', x: i % 2 ? 15.0 : O.x - 1 + (i * 1.7) % 14, y: i % 2 ? 11 + (i * 1.9) % 14 : L.plaza.y - 0.1, shirt: '#E8F531', shorts: '#1D2433', prio: 1 });
      L.buses = [{ x: WAY_X + WAY_W + 0.1, y: 20.5 }, { x: WAY_X + WAY_W + 0.1, y: 23.0 }];
      L.banners.push(...Array.from({ length: 10 }, (_, i) => ({ x: -12 + i * 4.4, y: ROAD_Y - 0.25 })).filter(b => b.x > land.x && b.x < land.x + land.w));
      L.banners.push(...Array.from({ length: 5 }, (_, i) => ({ x: WAY_X - 0.25, y: ROAD_Y + 3 + i * 4.2 })));
    } else {
      L.banners.push({ x: 4.2, y: ROAD_Y - 0.25 }, { x: 6.6, y: ROAD_Y - 0.25 });
      L.buses = [];
    }
    // cars: matchday fills the real parking capacity; normal days a few staff cars
    if (L.parking) {
      const bays = L.parking.spaces, fill = md ? Math.min(bays, 64) : Math.min(bays, 3 + (Sd.staff > 0 ? 2 : 0));
      const P0 = L.parking;
      for (let i = 0; i < fill; i++) L.actors.push({ kind: 'car', x: P0.x + 0.35 + (i % 9) * 0.85, y: P0.y + 0.3 + Math.floor(i / 9) % 6 * 0.95, z: Math.floor(i / 54) * 14, body: ['#D64545', '#3D6FD6', '#F2F2F2', '#2A2F3A', '#E0B43A', '#59A86B'][i % 6], prio: i < 12 ? 1 : 3 });
    }
    const roadCars = md ? 14 : 4;
    for (let i = 0; i < roadCars; i++) L.actors.push({ kind: 'car-road', x: land.x + 2 + h01(i, 21) * (land.w - 4), y: ROAD_Y + (i % 2 ? 0.95 : 0.15), body: ['#D64545', '#3D6FD6', '#F2F2F2', '#2A2F3A'][i % 4], prio: 2 });
    if (!md) for (let i = 0; i < 8; i++) L.actors.push({ kind: 'walker', x: 0 + h01(i, 31) * 10, y: 7.7 + h01(i, 32) * 0.4, shirt: i % 3 ? st.club.primary : '#E9EEF5', shorts: '#1D2433', prio: 2 });
    return L;
  }
  root.layoutV2 = layoutV2; root.LAYOUT_V2 = { ANCHOR, DIST, HAND, PITCH_CAP, BLOCK, ROAD_Y, WAY_X, vt };
})(typeof window !== 'undefined' ? window : globalThis);
