/* Direction A – app shell: camera (pan/pinch/wheel), render loop, living actors, tap-to-inspect, UI. */
'use strict';
const Q = new URLSearchParams(location.search);
const state = {
  stage: +(Q.get('stage') || 2), matchday: Q.get('md') === '1', identity: Q.get('id') || 'community',
  pal: +(Q.get('pal') || 0), crest: Q.get('crest') || 'shield', motion: !(Q.get('rm') === '1' || (matchMedia('(prefers-reduced-motion: reduce)').matches && Q.get('rm') !== '0')),
  clubName: Q.get('name') || 'Riverside FC', overrides: {}, sel: null, freeze: Q.has('t') ? +Q.get('t') : null, pop: null,
};
const cv = document.getElementById('map'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, scene = null, cam = { x: 0, y: 0, z: 0.5 }, dirty = true;

function palette() { const p = PALETTES[state.pal]; return { ...p, crest: state.crest }; }
function rebuild(keepCam) {
  R.pal = palette();
  scene = buildScene(state.stage, state.identity, R.pal, state.clubName, state.overrides);
  if (!keepCam) fitCamera();
  updateHud(); dirty = true;
}
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 3); W = cv.clientWidth; H = cv.clientHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); dirty = true;
}
function projectedBounds(b) { const pts = [iso(b[0], b[1]), iso(b[2], b[1]), iso(b[2], b[3]), iso(b[0], b[3])]; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys) - 120, Math.max(...xs), Math.max(...ys)]; }
function fitCamera() {
  const [x0, y0, x1, y1] = projectedBounds(scene.bounds);
  const avail = H - dockH() - 70;
  cam.z = Math.min(W / (x1 - x0) * 1.02, avail / (y1 - y0));
  const portrait = H > W * 1.2;
  if (portrait) cam.z *= [1, 1.8, 2.0, 2.45, 2.75][scene.stage]; // phones: crop the diamond's sides, keep the club core readable
  cam.z = Math.max(cam.z, 0.12);
  const c = portrait ? (scene.stage === 1 ? iso(21.5, 23.5) : iso(22, scene.stage >= 3 ? 21 : 23)) : [(x0 + x1) / 2, (y0 + y1) / 2];
  cam.x = c[0]; cam.y = c[1] + (dockH() - 40) / 2 / cam.z;
  if (Q.has('zoom')) { cam.z = +Q.get('zoom'); }
  if (Q.has('cx')) { const p = iso(+Q.get('cx'), +Q.get('cy')); cam.x = p[0]; cam.y = p[1] + (dockH() - 40) / 2 / cam.z; }
}
function dockH() { const d = document.getElementById(state.sel ? 'panel' : 'dock'); return d && d.offsetParent !== null ? d.offsetHeight : 0; }
function clampCam() { cam.z = Math.max(0.12, Math.min(3, cam.z)); const [x0, y0, x1, y1] = projectedBounds([0, 0, 44, 44]); cam.x = Math.max(x0, Math.min(x1, cam.x)); cam.y = Math.max(y0, Math.min(y1, cam.y)); }
const toWorldPx = (sx, sy) => [(sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y];
const pxToTile = (wx, wy) => { const a = wx / (TW / 2), b = wy / (TH / 2); return [(a + b) / 2, (b - a) / 2]; };

/* ---------------- living actors ---------------- */
function actors(t) {
  const S = scene.stage, pal = R.pal, md = R.matchday, out = [], dy = scene.dyn;
  const away = lum(pal.primary) > 0.55 ? ['#1D2744', '#1D2744'] : ['#F4F4F4', '#1D2744'];
  const kitA = [pal.primary, pal.secondary === '#FFFFFF' ? '#FFFFFF' : pal.secondary];
  const P = (x, y, fn) => out.push({ x, y, w: 0.2, d: 0.2, draw: fn });
  const mp = dy.mainPitch;
  // main pitch
  if (md) {
    const bu = 0.5 + 0.33 * Math.sin(t * 0.37) + 0.07 * Math.sin(t * 1.7), bv = 0.5 + 0.3 * Math.sin(t * 0.53 + 1) + 0.05 * Math.sin(t * 2.1);
    const form = [[0.05, 0.5], [0.2, 0.18], [0.18, 0.4], [0.18, 0.6], [0.2, 0.82], [0.33, 0.3], [0.35, 0.5], [0.33, 0.7], [0.45, 0.2], [0.47, 0.5], [0.45, 0.8]];
    let nearest = null, nd = 9;
    for (let side = 0; side < 2; side++) form.forEach(([u, v], k) => {
      let pu = side ? 1 - u : u, pv = v;
      if (k) { pu += (bu - 0.5) * 0.45 + Math.sin(t * 0.9 + k * 2 + side) * 0.02; pv += (bv - 0.5) * 0.3 + Math.cos(t * 0.8 + k) * 0.03; }
      else pv = 0.5 + (bv - 0.5) * 0.3;
      const dd = Math.hypot(pu - bu, (pv - bv) * 0.66); if (k && dd < nd) { nd = dd; nearest = [side, k, pu, pv]; }
      const x = mp.x + pu * mp.w, y = mp.y + pv * mp.d, kit = side ? away : kitA, gk = !k;
      P(x, y, () => person(x, y, gk ? (side ? '#F2C14E' : '#58B368') : kit[0], kit[1], t * 9 + k, 1, k + side * 2));
    });
    const bx = mp.x + bu * mp.w, by = mp.y + bv * mp.d, hop = R.motion ? Math.abs(Math.sin(t * 3)) * 0.25 : 0;
    P(bx, by, () => ball(bx, by, hop));
    const rx = bx - 1.2, ry = by + 0.9; P(rx, ry, () => person(rx, ry, '#111', '#111', t * 7, 1, 1));
    for (const [lu, lv] of [[bu, -0.03], [1 - bu, 1.03]]) { const x = mp.x + lu * mp.w, y = mp.y + lv * mp.d; P(x, y, () => person(x, y, '#111', '#111', t * 6, 1, 0)); }
  } else {
    const kids = S === 1, s = kids ? 0.72 : 1, n = kids ? 8 : 6, cx = mp.x + mp.w * 0.3, cy = mp.y + mp.d * 0.5;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, x = cx + Math.cos(a) * 1.5, y = cy + Math.sin(a) * 1.5; P(x, y, () => person(x, y, k % 2 ? '#F2C14E' : kitA[0], kitA[1], t * 2 + k, s, k)); }
    const f = (t * 0.9) % 1, i0 = Math.floor(t * 0.9) % n, i1 = (i0 + 3) % n, a0 = i0 / n * 6.283, a1 = i1 / n * 6.283;
    const bx = cx + (Math.cos(a0) * (1 - f) + Math.cos(a1) * f) * 1.5, by = cy + (Math.sin(a0) * (1 - f) + Math.sin(a1) * f) * 1.5; P(bx, by, () => ball(bx, by, R.motion ? Math.sin(f * Math.PI) * 0.3 : 0));
    for (let k = 0; k < 2; k++) { const x = cx + Math.sin(t * 1.3 + k * 3) * 0.6, y = cy + Math.cos(t * 1.1 + k) * 0.6; P(x, y, () => person(x, y, '#FF8A3D', kitA[1], t * 8 + k, s, k + 2)); }
    P(cx + 2.2, cy + 2, () => person(cx + 2.2, cy + 2, '#2c3550', '#2c3550', 0, 1, 3, 0, { cap: pal.primary }));
    // shooting drill at the other goal
    if (!kids) for (let k = 0; k < 4; k++) { const ph = ((t * 0.35) + k * 0.25) % 1, x = mp.x + mp.w * (0.78 - (ph < 0.5 ? 0 : (ph - 0.5) * 0.3)) + (ph < 0.5 ? k * 0.4 - 0.6 : 0), y = mp.y + mp.d * 0.5 + (k - 1.5) * 0.5 * (ph < 0.5 ? 1 : 0.3); P(x, y, () => person(x, y, kitA[0], kitA[1], t * 7 + k, 1, k)); }
    if (!kids) { const gx = mp.x + mp.w - 0.5, gy = mp.y + mp.d / 2 + Math.sin(t * 1.6) * 0.4; P(gx, gy, () => person(gx, gy, '#58B368', '#111', t * 4, 1, 4)); const ph = (t * 0.7) % 1, sx = mp.x + mp.w * 0.82 + ph * mp.w * 0.13, sy = mp.y + mp.d / 2 + Math.sin(t) * 0.3; P(sx, sy, () => ball(sx, sy, Math.sin(ph * Math.PI) * 0.6)); }
    // groundsman with mower
    if (S >= 2 && mp.lv >= 2) { const lane = Math.floor(t / 9) % 12, f2 = (t / 9) % 1, dir = lane % 2 ? -1 : 1, mx = mp.x + mp.w * (lane + 0.5) / 12, my = mp.y + 0.6 + (dir > 0 ? f2 : 1 - f2) * (mp.d - 1.2); P(mx, my, () => { box(mx - 0.25, my - 0.2, 0, 0.5, 0.4, 0.25, '#E86A50', { lw: 0.4 }); person(mx + 0.1, my + 0.35, '#2E7D4F', '#2c3550', t * 6, 0.9, 2); }); }
  }
  // training pitches
  dy.trainingPitches.forEach((tp, idx) => {
    const s = tp.youth ? 0.75 : 0.9, r = rng(tp.seed), bib = idx % 2 ? '#FF8A3D' : '#F2C14E';
    const cx = tp.x + tp.w / 2, cy = tp.y + tp.d / 2;
    if (tp.drill === 0) { // rondo
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, x = cx + Math.cos(a) * 1.3, y = cy + Math.sin(a) * 1.1; P(x, y, () => person(x, y, kitA[0], kitA[1], t * 2 + k, s, k)); }
      for (let k = 0; k < 2; k++) { const x = cx + Math.sin(t * 1.7 + k * 2) * 0.5, y = cy + Math.cos(t * 1.4 + k) * 0.4; P(x, y, () => person(x, y, bib, kitA[1], t * 9 + k, s, k + 1)); }
      const f = (t * 1.1 + idx) % 1, i0 = Math.floor(t * 1.1 + idx) % 6, i1 = (i0 + 2) % 6; const bx = cx + (Math.cos(i0 / 6 * 6.283) * (1 - f) + Math.cos(i1 / 6 * 6.283) * f) * 1.3, by = cy + (Math.sin(i0 / 6 * 6.283) * (1 - f) + Math.sin(i1 / 6 * 6.283) * f) * 1.1; P(bx, by, () => ball(bx, by));
    } else if (tp.drill === 1) { // cone slalom
      for (let k = 0; k < 6; k++) { const x = tp.x + 0.8 + k * 0.6, y = cy; P(x, y, () => cone(x, y)); }
      for (let k = 0; k < 5; k++) { const u = ((t * 0.12 + k * 0.2) % 1), x = tp.x + 0.6 + u * 3.6, y = cy + Math.sin(u * 30) * 0.35; P(x, y, () => person(x, y, bib, kitA[1], t * 8 + k, s, k)); }
      P(tp.x + 4.4, cy + 1, () => person(tp.x + 4.4, cy + 1, '#2c3550', '#2c3550', 0, 0.95, 3, 0, { cap: pal.primary }));
    } else if (tp.drill === 2) { // small-sided game
      const bu = 0.5 + Math.sin(t * 0.6 + idx) * 0.3, bv = 0.5 + Math.sin(t * 0.8 + idx * 2) * 0.28;
      for (let k = 0; k < 8; k++) { const side = k % 2, u = 0.2 + r() * 0.6 + (bu - 0.5) * 0.4 + Math.sin(t * 0.9 + k) * 0.05, v = 0.15 + r() * 0.7 + Math.cos(t + k) * 0.05; const x = tp.x + u * tp.w, y = tp.y + v * tp.d; P(x, y, () => person(x, y, side ? bib : kitA[0], kitA[1], t * 8 + k, s, k)); }
      const bx = tp.x + bu * tp.w, by = tp.y + bv * tp.d; P(bx, by, () => ball(bx, by));
    } else { // shooting / keeper
      const gx = tp.x + tp.w - 0.4, gy = cy + Math.sin(t * 2 + idx) * 0.35; P(gx, gy, () => person(gx, gy, '#58B368', '#111', t * 4, s, 2));
      for (let k = 0; k < 4; k++) { const x = tp.x + 1.4, y = cy - 0.9 + k * 0.6; P(x, y, () => person(x, y, kitA[0], kitA[1], 0.3 * k, s, k)); }
      const ph = (t * 0.6 + idx) % 1, bx = tp.x + 1.8 + ph * 2.6, by = cy + Math.sin(ph * 3) * 0.2; P(bx, by, () => ball(bx, by, Math.sin(ph * Math.PI) * 0.5));
    }
  });
  // road traffic
  const [bx0, , bx1] = scene.bounds, len = bx1 - bx0 + 2;
  const carCols = ['#E2574C', '#F5F5F5', '#3B6FB6', '#F2C14E', '#2D3340', '#58B368', '#8E9AAF'];
  const nCars = S * 2 + (md ? 4 : 0);
  for (let k = 0; k < nCars; k++) {
    const dir = k % 2 ? -1 : 1, sp = 1.4 + (k % 3) * 0.25, u = ((t * sp + k * len / nCars * 1.7) % len + len) % len;
    const x = dir > 0 ? bx0 - 1 + u : bx1 + 1 - u, y = dir > 0 ? 31.25 : 32.25; const col = carCols[k % carCols.length];
    if (x > bx0 - 0.2 && x < bx1 - 0.8) out.push({ x, y, w: 0.9, d: 0.45, draw: () => car(x, y, 'x', col) });
  }
  if (S >= 2) { const by0 = scene.bounds[1], L2 = 31 - by0 + 1; for (let k = 0; k < S + (md ? 2 : 0); k++) { const dir = k % 2 ? -1 : 1, u = ((t * 1.3 + k * 7.3) % L2 + L2) % L2, y = dir > 0 ? by0 - 1 + u : 31 - u, x = dir > 0 ? 34.95 : 34.15; const col = carCols[(k + 3) % carCols.length]; if (y > by0 && y < 30.2) out.push({ x, y, w: 0.45, d: 0.9, draw: () => car(x, y, 'y', col) }); } }
  if (md) {
    for (let k = 0; k < Math.min(S, 3); k++) { const u = ((t * 1.1 + k * len / 3) % len), x = bx0 - 2 + u, y = 31.15; if (x > bx0 && x < bx1 - 2.4) out.push({ x, y, w: 2.3, d: 0.62, draw: () => bus(x, y, 'x', pal, false) }); }
    (dy.busBays || []).forEach(([x, y], k) => out.push({ x, y, w: 2.3, d: 0.62, draw: () => bus(x, y, 'x', pal, false) }));
    if (dy.teamCoach) { const [x, y] = dy.teamCoach; out.push({ x, y, w: 2.3, d: 0.62, draw: () => bus(x, y, 'x', pal, true) }); }
    // fans walking from car parks / bus bays to the gates
    const nF = [18, 45, 80, 120][S - 1], fanCols = [pal.primary, pal.primary, pal.secondary, '#ffffff', '#2c3550'];
    const gates = dy.gates || [[24, 27]];
    for (let k = 0; k < nF; k++) {
      const lot = dy.lots[k % dy.lots.length] || { x: 20, y: 34, w: 4, d: 2 }, g = gates[k % gates.length];
      const sx = lot.x + ((k * 0.37) % 1) * lot.w, sy = lot.y + ((k * 0.61) % 1) * lot.d;
      const path = [[sx, sy], [23 + (k % 5) * 0.35, 33.2], [23 + (k % 5) * 0.35, 30.9], [g[0] + (k % 3) * 0.3 - 0.3, g[1] + 0.4]];
      const p = ((t * 0.035 + k * 0.618) % 1), seg = p * 3, i = Math.min(2, Math.floor(seg)), f = seg - i;
      const x = path[i][0] + (path[i + 1][0] - path[i][0]) * f + Math.sin(k) * 0.2, y = path[i][1] + (path[i + 1][1] - path[i][1]) * f + Math.cos(k) * 0.2;
      const col = fanCols[k % fanCols.length]; P(x, y, () => person(x, y, col, '#2c3550', t * 8 + k, 0.85, k));
    }
    if (S === 1) for (let k = 0; k < 34; k++) { // grassroots: spectators leaning on the rail
      const x = 18.2 + (k % 17) * 0.7 + Math.sin(k * 7) * 0.15, y = k < 17 ? 25.75 : 16.2, col = fanCols[k % fanCols.length];
      P(x, y, () => person(x, y, col, '#3a4256', 0, 0.85, k, R.motion ? Math.abs(Math.sin(t * 3 + k)) * 0.06 : 0));
    }
    if (dy.fanZone) for (let k = 0; k < 40; k++) { const z = dy.fanZone, x = z.x + 0.6 + (k % 8) * 0.6 + Math.sin(k * 3) * 0.1, y = z.y + 1.4 + Math.floor(k / 8) * 0.5; const col = fanCols[k % fanCols.length]; P(x, y, () => person(x, y, col, '#2c3550', 0, 0.8, k, R.motion ? Math.abs(Math.sin(t * 4 + k)) * 0.12 : 0)); }
  } else {
    // weekday life: staff and visitors strolling on the forecourt
    const n = [4, 7, 10, 14][S - 1];
    for (let k = 0; k < n; k++) { const u = (Math.sin(t * 0.08 + k * 1.9) * 0.5 + 0.5), x = 16 + u * 16, y = 30.3 - (k % 3) * 0.3; const col = ['#2c3550', '#ffffff', pal.primary, '#8E9AAF'][k % 4]; P(x, y, () => person(x, y, col, '#3a4256', t * 6 + k, 0.85, k)); }
    if (dy.teamCoach && S >= 3) { const [x, y] = [dy.teamCoach[0] + 3, dy.teamCoach[1]]; }
  }
  return out;
}

/* ---------------- render ---------------- */
function render(now) {
  const t = state.freeze ?? now / 1000;
  R.t = t; R.ctx = ctx; R.zoom = cam.z; R.motion = state.motion; R.matchday = state.matchday;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#CFEAF7'); g.addColorStop(1, '#EAF5E4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, DPR * (W / 2 - cam.x * cam.z), DPR * (H / 2 - cam.y * cam.z));
  const T0 = performance.now();
  drawWorldBase();
  for (const gi of scene.ground) gi.draw();
  prof.ground += performance.now() - T0;
  if (state.motion) clouds(t);
  // shadows first (ground pass) – buildings provide their own; nothing else here
  const T1 = performance.now();
  const sprites = actors(t), statics = scene.objs, buckets = new Map();
  for (const s of sprites) { let idx = -1; for (const o of statics) if (o.order > idx && behind(o, s)) idx = o.order; (buckets.get(idx) || buckets.set(idx, []).get(idx)).push(s); }
  const sortS = a => a.sort((p, q) => (p.x + p.y) - (q.x + q.y));
  (buckets.get(-1) ? sortS(buckets.get(-1)) : []).forEach(s => s.draw());
  const late = [];
  for (const o of statics) {
    if (o.late) { late.push(o); } else drawStatic(o, t);
    const b = buckets.get(o.order); if (b) sortS(b).forEach(s => s.draw());
  }
  late.forEach(o => drawStatic(o, t));
  prof.rest += performance.now() - T1; prof.n++;
  if (state.sel) drawSelection(t);
  birds(t);
  if (Q.get('debug') === '1') { stats.frames++; }
}
function drawStatic(o, t) {
  if (state.pop && state.pop.id === o.id) { const k = Math.min(1, (performance.now() - state.pop.start) / 600), s = 1 + Math.sin(k * Math.PI) * 0.08 * (1 - k); const c = P3(o.x + o.w / 2, o.y + o.d, 0); ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(s, s); ctx.translate(-c[0], -c[1]); o.draw(o); ctx.restore(); if (k >= 1) state.pop = null; dirty = true; return; }
  o.draw(o);
}
function drawWorldBase() {
  const [x0, y0, x1, y1] = scene.bounds;
  // island slab
  const T = 0.6;
  poly([P3(0, 44, 0), P3(44, 44, 0), P3(44, 44, -T), P3(0, 44, -T)], '#B7CF98'); poly([P3(44, 0, 0), P3(44, 44, 0), P3(44, 44, -T), P3(44, 0, -T)], '#9FBB80');
  poly([P3(0, 44, -T), P3(44, 44, -T), P3(44, 44, -T - 0.5), P3(0, 44, -T - 0.5)], '#CDB58A'); poly([P3(44, 0, -T), P3(44, 44, -T), P3(44, 44, -T - 0.5), P3(44, 0, -T - 0.5)], '#B89E72');
  quad(0, 0, 44, 44, 0, C.locked);
  for (let i = 2; i < 44; i += 2) { line(P3(i, 0, 0), P3(i, 44, 0), C.lockedLine, 0.6); line(P3(0, i, 0), P3(44, i, 0), C.lockedLine, 0.6); }
  // owned land
  quad(x0 - 0.15, y0 - 0.15, x1 - x0 + 0.3, y1 - y0 + 0.3, 0, '#6FAE58');
  quad(x0, y0, x1 - x0, y1 - y0, 0, C.grass);
  const r = rng(7); for (let i = 0; i < (x1 - x0) * (y1 - y0) / 6; i++) ellipseG(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 0.3, 0.2, 0, 'rgba(255,255,255,0.06)');
  // next expansion
  if (scene.stage < 4) {
    const nb = STAGES[scene.stage + 1].bounds, c = R.ctx; c.save(); c.setLineDash([8, 6]);
    quad(nb[0], nb[1], nb[2] - nb[0], nb[3] - nb[1], 0, 'rgba(255,255,255,0.18)', 'rgba(70,90,60,0.55)', 1.4); c.restore();
    for (const [sx, sy] of [[(nb[0] + x0) / 2, (y0 + y1) / 2], [(x0 + x1) / 2, (nb[1] + y0) / 2], [(x1 + nb[2]) / 2, (y0 + y1) / 2 - 6]]) saleSign(sx, sy);
  }
}
function saleSign(x, y) { at(x, y, 0, c => { c.fillStyle = 'rgba(20,30,60,.2)'; c.beginPath(); c.ellipse(4, 0, 8, 3, 0, 0, 7); c.fill(); c.fillStyle = '#8a6a48'; c.fillRect(-1, -20, 2, 20); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-15, -34, 30, 15, 3); c.fill(); c.strokeStyle = '#E86A50'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#E86A50'; c.font = '800 6px system-ui'; c.textAlign = 'center'; c.fillText('EXPAND', 0, -27.5); c.fillStyle = '#333'; c.font = '600 5px system-ui'; c.fillText('PLOT', 0, -21.5); }); }
function clouds(t) { for (let k = 0; k < 3; k++) { const u = ((t * 0.25 + k * 18) % 70) - 13, v = 6 + k * 13; ellipseG(u, v + u * 0.2, 4.5, 2.6, 0, 'rgba(40,60,90,0.06)'); ellipseG(u + 2.5, v + u * 0.2 + 1, 3.2, 2, 0, 'rgba(40,60,90,0.05)'); } }
function birds(t) {
  if (!state.motion) return; const cyc = 22, p = (t % cyc) / cyc; if (p > 0.6) return;
  const x = -4 + p * 80, y = 4 + p * 30;
  for (let k = 0; k < 6; k++) { const bx = x - (k % 3) * 0.8 - Math.floor(k / 3) * 0.4, by = y + (k % 3) * 0.5 + Math.floor(k / 3) * 1.1, fl = Math.sin(t * 12 + k) * 2.5; at(bx, by, 7, c => { c.strokeStyle = '#33405c'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-4, fl); c.quadraticCurveTo(-2, -2, 0, 0); c.quadraticCurveTo(2, -2, 4, fl); c.stroke(); }); }
}

/* ---------------- selection & hit testing ---------------- */
function hull(o) {
  const h = o.hh || 0.3, pts = [];
  for (const [x, y] of [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.d], [o.x, o.y + o.d]]) { pts.push(P3(x, y, 0)); pts.push(P3(x, y, h)); }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = []; for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function inPoly(p, poly) { let ins = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; }
function targets() { return [...scene.objs.filter(o => o.id), ...scene.ground.filter(g => g.id)]; }
function hitTest(sx, sy) {
  const wp = toWorldPx(sx, sy);
  const objs = scene.objs.filter(o => o.id); for (let i = objs.length - 1; i >= 0; i--) if (inPoly(wp, hull(objs[i]))) return objs[i].id;
  const [tx, ty] = pxToTile(...wp); for (const g of scene.ground) if (g.id && tx >= g.x && tx <= g.x + g.w && ty >= g.y && ty <= g.y + g.d) return g.id;
  return null;
}
function findTarget(id) { return targets().find(o => o.id === id); }
function drawSelection(t) {
  const o = findTarget(state.sel); if (!o) return;
  const hp = hull({ ...o, hh: o.hh || 0.05 }), pulse = state.motion ? 0.5 + 0.5 * Math.sin(t * 4) : 1;
  poly(hp, null, rgba('#ffffff', 0.9), 3 / cam.z); poly(hp, rgba(R.pal.primary, 0.08 + 0.06 * pulse), rgba(R.pal.primary, 0.9), 1.5 / cam.z);
  const top = P3(o.x + o.w / 2, o.y + o.d / 2, (o.hh || 0.3) + 0.6 + (state.motion ? Math.sin(t * 3) * 0.12 : 0));
  ctx.save(); ctx.translate(top[0], top[1]); ctx.scale(1 / Math.max(cam.z, 0.4), 1 / Math.max(cam.z, 0.4));
  ctx.fillStyle = R.pal.primary; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(8, -14); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}

/* ---------------- info panel & upgrade preview ---------------- */
function catFor(o) { return o.kind === 'b' ? B[o.key] : CAT[o.cat]; }
function renderPreview(canvas, o, lv) {
  const c2 = canvas.getContext('2d'), d = 2; canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d;
  const prev = R.ctx; R.ctx = c2;
  const hp = hull({ ...o, hh: (o.hh || 0.3) + 1 }), xs = hp.map(p => p[0]), ys = hp.map(p => p[1]);
  const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
  const s = Math.min(canvas.width / (bw + 30), canvas.height / (bh + 20));
  c2.setTransform(s, 0, 0, s, canvas.width / 2 - (Math.min(...xs) + bw / 2) * s, canvas.height / 2 - (Math.min(...ys) + bh / 2) * s);
  const oo = { ...o, lv, pal: R.pal };
  if (o.kind === 'b' || o.kind === 's') { quad(o.x - 0.3, o.y - 0.3, o.w + 0.6, o.d + 0.6, 0, '#a9d68f'); o.draw(oo); }
  else if (o.cat === 'lot') carPark(o.x, o.y, o.w, o.d, lv, 'pv');
  else pitch({ x: o.x, y: o.y, w: o.w, d: o.d, lv, small: o.cat === 'training' });
  R.ctx = prev;
}
function openPanel(id) {
  state.sel = id; const o = findTarget(id); if (!o) return closePanel();
  const cat = catFor(o), lv = o.lv, el = document.getElementById('panel');
  document.getElementById('dock').hidden = true; el.hidden = false;
  el.querySelector('.p-title').textContent = o.label || cat.name;
  el.querySelector('.p-level').textContent = `Level ${lv} · ${cat.levels[lv - 1]}`;
  el.querySelector('.p-effect').textContent = cat.effect[lv - 1];
  const next = lv < 4 ? lv + 1 : null;
  el.querySelector('.p-next-name').textContent = next ? `Level ${next} · ${cat.levels[next - 1]}` : 'Max level';
  el.querySelector('.p-next-effect').textContent = next ? cat.effect[next - 1] : 'Fully upgraded';
  const btn = el.querySelector('.p-up'); btn.disabled = !next; btn.textContent = next ? `Upgrade · ${(1250 * next * next).toLocaleString('en-US')} coins` : 'Maxed';
  el.querySelector('.p-pips').innerHTML = [1, 2, 3, 4].map(i => `<span class="pip ${i <= lv ? 'on' : ''}"></span>`).join('');
  requestAnimationFrame(() => { renderPreview(el.querySelector('#pvNow'), o, lv); if (next) renderPreview(el.querySelector('#pvNext'), o, next); else el.querySelector('#pvNext').getContext('2d').clearRect(0, 0, 999, 999); });
  dirty = true;
}
function closePanel() { state.sel = null; document.getElementById('panel').hidden = true; document.getElementById('dock').hidden = false; dirty = true; }
function upgradeSelected() { const o = findTarget(state.sel); if (!o || o.lv >= 4) return; state.overrides[o.id] = o.lv + 1; rebuild(true); if (state.motion) state.pop = { id: o.id, start: performance.now() }; openPanel(o.id); }
function focusOn(id, z) { const o = findTarget(id); if (!o) return; const p = P3(o.x + o.w / 2, o.y + o.d / 2, (o.hh || 0) / 2); cam.z = z || 1.3; cam.x = p[0]; cam.y = p[1] + (dockH() - 60) / 2 / cam.z; dirty = true; }

/* ---------------- input ---------------- */
const ptrs = new Map(); let gesture = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.offsetX, e.offsetY]); gesture = { moved: 0, start: [e.offsetX, e.offsetY], cam: { ...cam }, dist: null }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; gesture.dist = Math.hypot(a[0] - b[0], a[1] - b[1]); gesture.mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; } });
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId) || !gesture) return; const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (ptrs.size === 1) { const dx = e.offsetX - prev[0], dy = e.offsetY - prev[1]; gesture.moved += Math.abs(dx) + Math.abs(dy); cam.x -= dx / cam.z; cam.y -= dy / cam.z; }
  else if (ptrs.size === 2 && gesture.dist) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; zoomAt(mid[0], mid[1], gesture.cam.z * d / gesture.dist / cam.z); gesture.moved += 99; }
  clampCam(); dirty = true;
});
const endPtr = e => { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); if (gesture && gesture.moved < 8 && ptrs.size === 0) { const id = hitTest(e.offsetX, e.offsetY); id ? openPanel(id) : (state.sel && closePanel()); } if (ptrs.size === 0) gesture = null; };
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
function zoomAt(sx, sy, f) { const before = toWorldPx(sx, sy); cam.z = Math.max(0.12, Math.min(3, cam.z * f)); const after = toWorldPx(sx, sy); cam.x += before[0] - after[0]; cam.y += before[1] - after[1]; clampCam(); dirty = true; }

/* ---------------- UI ---------------- */
function updateHud() {
  document.getElementById('clubName').textContent = state.clubName;
  document.getElementById('stageLabel').textContent = `Stage ${state.stage} · ${STAGES[state.stage].label}`;
  document.getElementById('identityLabel').textContent = IDENTITIES[state.identity].label;
  const hc = document.getElementById('hudCrest'), c2 = hc.getContext('2d'); hc.width = 64; hc.height = 64; c2.clearRect(0, 0, 64, 64); crest(c2, 32, 32, 26, R.pal);
  document.documentElement.style.setProperty('--club', R.pal.primary); document.documentElement.style.setProperty('--club2', R.pal.secondary);
  const fans = [120, 2400, 18500, 64000][state.stage - 1] * (state.identity === 'giant' ? 1.3 : 1);
  document.getElementById('fans').textContent = Math.round(fans).toLocaleString('en-US');
  document.getElementById('coins').textContent = ([4.2, 86, 1240, 18800][state.stage - 1] * (state.identity === 'commercial' ? 1.4 : 1)).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'k';
  document.querySelectorAll('[data-stage]').forEach(b => b.classList.toggle('on', +b.dataset.stage === state.stage));
  document.querySelectorAll('[data-id]').forEach(b => b.classList.toggle('on', b.dataset.id === state.identity));
  document.querySelectorAll('[data-pal]').forEach(b => b.classList.toggle('on', +b.dataset.pal === state.pal));
  document.querySelectorAll('[data-crest]').forEach(b => b.classList.toggle('on', b.dataset.crest === state.crest));
  document.getElementById('mdToggle').classList.toggle('on', state.matchday);
  document.getElementById('rmToggle').classList.toggle('on', !state.motion);
  document.getElementById('mdToggle').textContent = state.matchday ? 'Matchday ON' : 'Matchday OFF';
}
function initUi() {
  const st = document.getElementById('stages'); for (let s = 1; s <= 4; s++) st.insertAdjacentHTML('beforeend', `<button data-stage="${s}" title="${STAGES[s].label}"><b>${s}</b><small>${STAGES[s].short}</small></button>`);
  const ids = document.getElementById('identities'); for (const [k, v] of Object.entries(IDENTITIES)) ids.insertAdjacentHTML('beforeend', `<button data-id="${k}" title="${v.blurb}">${v.label}</button>`);
  const pl = document.getElementById('palettes'); PALETTES.forEach((p, i) => pl.insertAdjacentHTML('beforeend', `<button data-pal="${i}" title="${p.name}" style="--a:${p.primary};--b:${p.secondary}"></button>`));
  ['shield', 'round', 'diamond'].forEach(s => pl.insertAdjacentHTML('beforeend', `<button class="crestbtn" data-crest="${s}" title="${s} crest">${s === 'shield' ? '⛉' : s === 'round' ? '●' : '◆'}</button>`));
  document.body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.stage) { state.stage = +b.dataset.stage; state.overrides = {}; closePanel(); rebuild(); }
    else if (b.dataset.id) { state.identity = b.dataset.id; closePanel(); rebuild(true); }
    else if (b.dataset.pal) { state.pal = +b.dataset.pal; rebuild(true); }
    else if (b.dataset.crest) { state.crest = b.dataset.crest; rebuild(true); }
    else if (b.id === 'mdToggle') { state.matchday = !state.matchday; updateHud(); dirty = true; }
    else if (b.id === 'rmToggle') { state.motion = !state.motion; updateHud(); dirty = true; }
    else if (b.id === 'zIn') zoomAt(W / 2, H / 2, 1.35); else if (b.id === 'zOut') zoomAt(W / 2, H / 2, 1 / 1.35); else if (b.id === 'zFit') { fitCamera(); dirty = true; }
    else if (b.classList.contains('p-close')) closePanel(); else if (b.classList.contains('p-up')) upgradeSelected();
    else if (b.id === 'dockToggle') { document.getElementById('dock').classList.toggle('mini'); dirty = true; }
  });
}
const stats = { frames: 0, ms: [] }; const prof = { ground: 0, rest: 0, n: 0 }; window.prof = prof;
let last = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const animate = state.motion && state.freeze === null;
  if (!animate && !dirty) return;
  if (animate && now - last < 1000 / 30 - 2) return; // 30 fps cap: tycoon idle scene, saves battery
  last = now; const t0 = performance.now(); render(now); stats.ms.push(performance.now() - t0); if (stats.ms.length > 120) stats.ms.shift(); dirty = false;
  if (Q.get('debug') === '1') document.getElementById('dbg').textContent = `frame ${(stats.ms.reduce((a, b) => a + b, 0) / stats.ms.length).toFixed(1)} ms · statics ${scene.objs.length}`;
}
window.proto = { get cam() { return cam; }, state, open: openPanel, focus: focusOn, rebuild, stats, setCam: (x, y, z) => { const p = iso(x, y); cam.x = p[0]; cam.y = p[1]; cam.z = z; dirty = true; } };
initUi();
if (Q.get('ui') === 'min') document.getElementById('dock').classList.add('mini');
if (Q.get('ui') === 'none') document.body.classList.add('noui');
resize(); rebuild();
let touched = false; cv.addEventListener('pointerdown', () => touched = true); cv.addEventListener('wheel', () => touched = true);
addEventListener('resize', () => { resize(); if (!touched && !state.sel) fitCamera(); else if (state.sel && Q.get('sel')) focusOn(state.sel, +(Q.get('zoom') || 1.3)); dirty = true; });
if (Q.get('sel')) { openPanel(Q.get('sel')); if (Q.get('focus') !== '0') focusOn(Q.get('sel'), +(Q.get('zoom') || 1.3)); }
if (Q.get('ui') === 'min') document.getElementById('dock').classList.add('mini');
if (Q.get('debug') === '1') document.getElementById('dbg').hidden = false;
requestAnimationFrame(loop);
window.__ready = true;
