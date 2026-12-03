/* A+C hybrid detail pass (research only, build-time).
 * Keeps direction A's geometry, palette and light model untouched (../lean/src-a is loaded verbatim) and
 * wraps a handful of A's global primitives to add direction-C-style surface detail on top:
 *   brick running bond + plinth + soldier course, timber boards, plaster speckle + plinth + coping,
 *   concrete/steel panel joints and ribbed cladding, roof-tile courses on gables, gravel + coping + roof units
 *   on flat roofs, window frames/mullions/sills, seat lines on stand rows and ribs on stand roofs.
 * Every overlay is a FIXED rgba colour drawn over A's faces, i.e. out = base*(1-a) + c*a. That is linear in the
 * club colour, so the A-lean K/P/S recolour stays exact (bake.js validation still applies).
 * Disable with ?hy=0 (used to time plain A-lean on the same specs).
 * Deterministic: all "random" tints are hashed from world position, never Math.random. */
'use strict';
const HY = { on: new URLSearchParams(location.search).get('hy') !== '0', inStand: 0, calls: 0,
  /* A + C decision: micro-textures (plaster speckle, panel joints, cladding ribs, roof gravel) turn to noise at phone zoom -> off.
   * Kept: brick bond, roof tiles, boards, window frames/mullions/sills, plinths, copings, roof units, seat lines. */
  micro: new URLSearchParams(location.search).get('micro') === '1' };
const hyHash = (a, b, c) => { let h = Math.imul(Math.round(a * 997) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(b * 991), 0xc2b2ae35) ^ Math.round(c * 983); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2d); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const MAT = (() => {
  const m = {};
  m[C.brick] = 'brick';
  m[C.wood] = 'boards'; m[C.woodDark] = 'boards';
  for (const k of [C.wall, '#eef1f5', '#F3F5F8', '#f2f4f7', '#F6EBD3']) m[k] = 'plaster';
  for (const k of [C.concrete, '#E2E6EC', '#C9CFD8', '#dfe4ea', '#e2e6ec']) m[k] = 'panels';
  return m;
})();

/* ---- face textures (face space: u across, v down, 1 u = 1 tile, 1 v = 1 height unit) ---- */
function texBrick(c, len, h, seed) {
  const ch = 0.085, bl = 0.19;
  for (let r = 0, v = 0; v < h - 0.001; r++, v += ch) {
    const off = (r % 2) * bl / 2;
    for (let u = -off; u < len; u += bl) {
      const t = hyHash(seed + u, v, r);
      if (t < 0.35) { c.fillStyle = `rgba(40,20,15,${(0.05 + t * 0.12).toFixed(3)})`; c.fillRect(Math.max(0, u), v, Math.min(bl, len - u), ch); }
      else if (t > 0.85) { c.fillStyle = 'rgba(255,235,215,0.10)'; c.fillRect(Math.max(0, u), v, Math.min(bl, len - u), ch); }
      if (u > 0) { c.fillStyle = 'rgba(245,232,215,0.42)'; c.fillRect(u, v, 0.012, ch); }
    }
    c.fillStyle = 'rgba(245,232,215,0.48)'; c.fillRect(0, v + ch - 0.012, len, 0.012);
  }
  c.fillStyle = 'rgba(30,18,14,0.22)'; c.fillRect(0, 0, len, 0.07);           // soldier course / eaves shadow
  c.fillStyle = 'rgba(55,45,45,0.30)'; c.fillRect(0, h - 0.1, len, 0.1);       // engineering-brick plinth
}
function texBoards(c, len, h) {
  for (let v = 0.1; v < h; v += 0.1) { c.fillStyle = 'rgba(60,32,12,0.30)'; c.fillRect(0, v - 0.014, len, 0.014); c.fillStyle = 'rgba(255,240,220,0.16)'; c.fillRect(0, v, len, 0.01); }
  for (let u = 0.7; u < len; u += 1.1) { c.fillStyle = 'rgba(60,32,12,0.18)'; c.fillRect(u, 0, 0.03, h); }   // board butt joints / corner trims
  c.fillStyle = 'rgba(50,40,35,0.28)'; c.fillRect(0, h - 0.07, len, 0.07);
}
function texPlaster(c, len, h, seed) {
  const n = HY.micro ? Math.round(len * h * 70) : 0;
  for (let i = 0; i < n; i++) { const a = hyHash(seed, i, 1), b = hyHash(seed, i, 2); c.fillStyle = i % 2 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.09)'; c.fillRect(a * len, b * h, 0.035, 0.03); }
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, 0, len, 0.025);       // coping highlight
  c.fillStyle = 'rgba(30,40,60,0.12)'; c.fillRect(0, 0.025, len, 0.035);      // shadow under coping
  c.fillStyle = 'rgba(70,75,90,0.26)'; c.fillRect(0, h - 0.09, len, 0.09);    // plinth
}
function texPanels(c, len, h) {
  if (HY.micro) for (let u = 0.8; u < len; u += 0.8) { c.fillStyle = 'rgba(40,45,60,0.20)'; c.fillRect(u, 0, 0.014, h); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(u + 0.014, 0, 0.01, h); }
  if (HY.micro) for (let v = 0.5; v < h; v += 0.5) { c.fillStyle = 'rgba(40,45,60,0.18)'; c.fillRect(0, v, len, 0.012); }
  c.fillStyle = 'rgba(60,65,80,0.22)'; c.fillRect(0, h - 0.07, len, 0.07);
}
function texCladding(c, len, h) { // profiled steel sheet (stand backs, corners)
  for (let u = 0.04; u < len; u += HY.micro ? 0.09 : 0.36) { c.fillStyle = 'rgba(0,0,0,0.10)'; c.fillRect(u, 0, 0.03, h); }
  if (HY.micro) for (let u = 0.04; u < len; u += 0.09) { c.fillStyle = 'rgba(0,0,0,0.10)'; c.fillRect(u, 0, 0.02, h); c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(u + 0.025, 0, 0.012, h); }
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, 0, len, 0.03);
}
const TEX = { brick: texBrick, boards: texBoards, plaster: texPlaster, panels: texPanels, cladding: texCladding };

if (HY.on) {
  /* ---- box: texture the two visible walls right after A draws them (A's windows/doors are drawn later, on top) ---- */
  const _box = box;
  box = function (x, y, z, w, d, h, col, o = {}) {
    _box(x, y, z, w, d, h, col, o);
    if (h <= 0) return;
    if (HY.inStand && o.top && o.rim === false) { // a terrace row: seat lines on the tread
      const along = w >= d;
      onFace('T', x, y, z, w, d, h, c => { c.fillStyle = 'rgba(15,20,35,0.22)'; if (along) for (let u = 0.07; u < w; u += 0.14) c.fillRect(u, 0, 0.025, d); else for (let v = 0.07; v < d; v += 0.14) c.fillRect(0, v, w, 0.025); c.fillStyle = 'rgba(255,255,255,0.20)'; along ? c.fillRect(0, d * 0.15, w, 0.02) : c.fillRect(w * 0.15, 0, 0.02, d); });
      return;
    }
    if (h < 0.3) return;
    let mat = MAT[col];
    if (!mat && HY.inStand && h >= 0.5) mat = 'cladding';
    if (!mat) return;
    HY.calls++;
    const f = TEX[mat];
    onFace('L', x, y, z, w, d, h, c => f(c, w, h, x * 7 + y * 3 + z));
    onFace('R', x, y, z, w, d, h, c => f(c, d, h, x * 5 + y * 11 + z + 0.5));
  };

  /* ---- gable: roof-tile courses on the visible roof plane(s) and boards/brick on the gable end ---- */
  const _gable = gable;
  gable = function (x, y, z, w, d, rh, roof, wall, axis = 'x', o = 0.12) {
    _gable(x, y, z, w, d, rh, roof, wall, axis, o);
    const c = R.ctx, slope = Math.hypot(d / 2 + o, rh), n = Math.max(4, Math.round(slope / 0.13));
    const plane = (e0, e1, r0, r1, dark) => { // eave line e0-e1, ridge line r0-r1 (screen points)
      for (let i = 1; i < n; i++) {
        const t = i / n, a = [e0[0] + (r0[0] - e0[0]) * t, e0[1] + (r0[1] - e0[1]) * t], b = [e1[0] + (r1[0] - e1[0]) * t, e1[1] + (r1[1] - e1[1]) * t];
        line(a, b, `rgba(30,20,20,${dark})`, 0.7, 'butt');
        const t2 = (i - 0.5) / n, a2 = [e0[0] + (r0[0] - e0[0]) * t2, e0[1] + (r0[1] - e0[1]) * t2], b2 = [e1[0] + (r1[0] - e1[0]) * t2, e1[1] + (r1[1] - e1[1]) * t2];
        const m = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
        for (let k = (i % 2) ? 0.5 : 0; k < m; k++) { const s = k / m, s2 = s + 0.5 / n / 4; const p = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], q = [a2[0] + (b2[0] - a2[0]) * s2, a2[1] + (b2[1] - a2[1]) * s2]; line(p, q, `rgba(30,20,20,${dark * 0.6})`, 0.5, 'butt'); }
      }
      line(e0, e1, 'rgba(20,15,15,0.35)', 1.2, 'butt'); // eaves gutter shadow
    };
    const gm = MAT[wall];
    if (gm && gm !== 'panels') { // gable-end triangle gets the wall material (no plinth/coping bands: clipped to the triangle)
      const side = axis === 'x' ? 'R' : 'L', len = axis === 'x' ? d : w;
      onFace(side, x, y, z, w, d, rh, c => { c.beginPath(); c.moveTo(0, rh); c.lineTo(len, rh); c.lineTo(len / 2, 0); c.closePath(); c.clip(); TEX[gm](c, len, rh + 0.2, x * 13 + y); });
    }
    if (axis === 'x') {
      plane(P3(x - o, y + d + o, z), P3(x + w + o, y + d + o, z), P3(x - o, y + d / 2, z + rh), P3(x + w + o, y + d / 2, z + rh), 0.26);
      plane(P3(x - o, y - o, z), P3(x + w + o, y - o, z), P3(x - o, y + d / 2, z + rh), P3(x + w + o, y + d / 2, z + rh), 0.18);
      line(P3(x - o, y + d / 2, z + rh), P3(x + w + o, y + d / 2, z + rh), 'rgba(40,30,30,0.45)', 2.2, 'butt'); // ridge tiles
      line(P3(x - o, y + d / 2, z + rh), P3(x + w + o, y + d / 2, z + rh), 'rgba(255,255,255,0.35)', 0.8, 'butt');
      line(P3(x + w + o, y + d + o, z), P3(x + w + o, y + d / 2, z + rh), 'rgba(250,245,235,0.65)', 1.4); // barge board
      line(P3(x + w + o, y - o, z), P3(x + w + o, y + d / 2, z + rh), 'rgba(250,245,235,0.45)', 1.2);
    } else {
      plane(P3(x + w + o, y - o, z), P3(x + w + o, y + d + o, z), P3(x + w / 2, y - o, z + rh), P3(x + w / 2, y + d + o, z + rh), 0.24);
      plane(P3(x - o, y - o, z), P3(x - o, y + d + o, z), P3(x + w / 2, y - o, z + rh), P3(x + w / 2, y + d + o, z + rh), 0.18);
      line(P3(x + w / 2, y - o, z + rh), P3(x + w / 2, y + d + o, z + rh), 'rgba(40,30,30,0.45)', 2.2, 'butt');
      line(P3(x - o, y + d + o, z), P3(x + w / 2, y + d + o, z + rh), 'rgba(250,245,235,0.65)', 1.4);
    }
  };

  /* ---- flat roofs: gravel, coping highlight, roof units (AC box, vent stacks, hatch) ---- */
  const _flatRoof = flatRoof;
  flatRoof = function (x, y, z, w, d, col, parapet = 0.12) {
    _flatRoof(x, y, z, w, d, col, parapet);
    const zz = z + parapet, n = HY.micro ? Math.round(w * d * 30) : 0;
    for (let i = 0; i < n; i++) { const a = hyHash(x, i, 3), b = hyHash(y, i, 4); quad(x + 0.15 + a * (w - 0.3), y + 0.15 + b * (d - 0.3), 0.05, 0.05, zz, i % 2 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.12)'); }
    line(P3(x, y + d, zz), P3(x + w, y + d, zz), 'rgba(255,255,255,0.7)', 1); line(P3(x + w, y + d, zz), P3(x + w, y, zz), 'rgba(255,255,255,0.5)', 1);
    if (w * d >= 2.2 && w >= 1.4) {
      const ux = x + w - 0.75, uy = y + 0.25;
      _box(ux, uy, zz, 0.45, 0.35, 0.22, '#d5dae1', { lw: 0.4 });
      onFace('L', ux, uy, zz, 0.45, 0.35, 0.22, c => { c.fillStyle = 'rgba(40,45,60,0.35)'; for (let u = 0.05; u < 0.42; u += 0.06) c.fillRect(u, 0.04, 0.02, 0.15); });
      for (const [vx, vy] of [[x + 0.35, y + d - 0.35], [x + 0.55, y + d - 0.35]]) { line(P3(vx, vy, zz), P3(vx, vy, zz + 0.3), '#8b94a3', 1.6, 'butt'); at(vx, vy, zz + 0.3, c => { c.fillStyle = '#5d6676'; c.beginPath(); c.ellipse(0, 0, 1.4, 0.7, 0, 0, 7); c.fill(); }); }
      quad(x + 0.3, y + 0.3, 0.35, 0.35, zz + 0.01, 'rgba(60,70,90,0.35)', 'rgba(255,255,255,0.5)', 0.5); // roof hatch
    }
  };

  /* ---- windows: frames, mullions, transoms and sills on every pane A draws ---- */
  const _windows = windows;
  windows = function (c, u0, u1, v0, v1, cols, rows, col, frame, opts = {}) {
    _windows(c, u0, u1, v0, v1, cols, rows, col, frame, opts);
    const gw = (u1 - u0) / cols, gh = (v1 - v0) / rows, m = opts.m ?? 0.18;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = u0 + i * gw + gw * m / 2, y = v0 + j * gh + gh * m, ww = gw * (1 - m), hh = gh * (1 - m * 2);
      c.strokeStyle = 'rgba(245,245,240,0.9)'; c.lineWidth = 0.022; c.strokeRect(x, y, ww, hh);
      c.fillStyle = 'rgba(245,245,240,0.85)';
      if (ww > 0.22) c.fillRect(x + ww / 2 - 0.01, y, 0.02, hh);              // mullion
      if (hh > 0.3) c.fillRect(x, y + hh * 0.32, ww, 0.018);                  // transom
      c.fillStyle = 'rgba(250,248,240,0.95)'; c.fillRect(x - 0.03, y + hh, ww + 0.06, 0.035);   // sill
      c.fillStyle = 'rgba(20,25,40,0.25)'; c.fillRect(x - 0.03, y + hh + 0.035, ww + 0.06, 0.02); // sill shadow
    }
  };

  /* ---- stands: context flag (cladding + seat lines) and ribbed roof sheets ---- */
  const _stand = stand;
  stand = function (o) { HY.inStand++; try { _stand(o); } finally { HY.inStand--; } };
  const _standRoof = standRoof;
  standRoof = function (x, y, w, d, z, pal, side, lv) {
    _standRoof(x, y, w, d, z, pal, side, lv);
    const zz = z + 0.14;
    if (side === 'N') for (let u = 0.15; u < w; u += 0.22) line(P3(x + u, y - 0.05, zz), P3(x + u, y + d + 0.05, zz), 'rgba(40,50,70,0.16)', 0.6, 'butt');
    else for (let v = 0.15; v < d; v += 0.22) line(P3(x - 0.05, y + v, zz), P3(x + w + 0.05, y + v, zz), 'rgba(40,50,70,0.16)', 0.6, 'butt');
  };
  const _facade = facade;
  facade = function (x, y, w, d, h, pal, face, lv, o) { HY.inStand++; try { _facade(x, y, w, d, h, pal, face, lv, o); } finally { HY.inStand--; } };
  const _corner = stadiumCorner;
  stadiumCorner = function (...a) { HY.inStand++; try { _corner(...a); } finally { HY.inStand--; } };
}
