/* Direction B – "Warm miniature diorama"
 * art.js: isometric primitives, procedural textures, lighting helpers and all building art.
 * Everything is drawn in code (no external assets). In production these draw calls are replaced
 * by pre-rendered sprite-atlas frames; the layer structure (base / team-colour mask / emissive /
 * shadow) mirrors the proposed pipeline.
 */
'use strict';
const HW = 24, HH = 12, ZH = 26;               // iso half-tile width/height, px per height unit
const pt = (x, y, z = 0) => [(x - y) * HW, (x + y) * HH - z * ZH];
const SUN = [0.78, -0.36];                       // world shadow direction per unit height (golden afternoon)

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const _h2r = {};
function h2r(h) { if (_h2r[h]) return _h2r[h]; let s = h.replace('#', ''); if (s.length === 3) s = [...s].map(c => c + c).join(''); const n = parseInt(s, 16); return (_h2r[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]); }
const WARM = [40, 24, 18];
/** Warm shading: darker tones drift towards warm umber (diorama look), lighter towards cream. */
function shade(h, f, a = 1) {
  const c = h2r(h); let r, g, b;
  if (f <= 1) { const t = Math.min(0.92, (1 - f) * 1.3); r = c[0] + (WARM[0] - c[0]) * t; g = c[1] + (WARM[1] - c[1]) * t; b = c[2] + (WARM[2] - c[2]) * t; }
  else { const t = Math.min(1, f - 1); r = c[0] + (255 - c[0]) * t; g = c[1] + (250 - c[1]) * t; b = c[2] + (235 - c[2]) * t; }
  return a < 1 ? `rgba(${r | 0},${g | 0},${b | 0},${a})` : `rgb(${r | 0},${g | 0},${b | 0})`;
}
function mix(h1, h2, t) { const a = h2r(h1), b = h2r(h2); return '#' + [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t).toString(16).padStart(2, '0')).join(''); }
function lum(h) { const c = h2r(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
function poly(g, P) { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath(); }
function vg(g, y0, y1, c0, c1) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; }
function lerp2(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
function hull(P) {
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }

/* ------------------------------------------------------------------ textures */
const TEX = {};
const SEASONS = {
  summer: { grass: '#86b04f', grassHi: '#a3c862', grassLo: '#6c9840', meadow: '#a7b46a', tree: ['#3f6b2c', '#5d8f38', '#8cbf55'], flowers: ['#fff6d8', '#f3d35a', '#e98aa0'], roofSnow: 0 },
  autumn: { grass: '#8ea54d', grassHi: '#adb85e', grassLo: '#72893c', meadow: '#b5a560', tree: ['#8a3f1c', '#c9692a', '#efaa3c'], flowers: ['#e9b04a', '#c0582b', '#f6e0a0'], roofSnow: 0 },
  winter: { grass: '#8fa58a', grassHi: '#c9d6cf', grassLo: '#6f8670', meadow: '#c9d2cc', tree: ['#2f4f3a', '#466c4e', '#dfe9ea'], flowers: ['#ffffff', '#eef4f6', '#dfe8ec'], roofSnow: 1 },
};
function speckTex(name, size, base, specks, seed) {
  const c = mkCanvas(size, size), g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, size, size);
  const r = rng(seed);
  for (const [col, n, len, wid] of specks) {
    g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = r() * size, y = r() * size, dx = (r() - 0.5) * len * 0.7, dy = -len * (0.5 + r() * 0.5);
      for (const ox of [0, -size, size]) for (const oy of [0, -size, size]) {
        if (len) { g.lineWidth = wid; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + dx, y + oy + dy); g.stroke(); }
        else { g.beginPath(); g.arc(x + ox, y + oy, wid, 0, 7); g.fill(); }
      }
    }
  }
  TEX[name] = c; return c;
}
function buildTextures(season) {
  const S = SEASONS[season];
  speckTex('grass', 192, S.grass, [[S.grassLo, 900, 4, 1], [S.grassHi, 700, 3.5, 0.9], [shade(S.grass, 0.8), 220, 0, 1.4], [shade(S.grass, 1.12), 160, 0, 1.1]], 11);
  speckTex('meadow', 192, S.meadow, [[shade(S.meadow, 0.8), 800, 5, 1], [shade(S.meadow, 1.15), 700, 4, 1], [S.flowers[0], 40, 0, 1.1], [S.flowers[1], 40, 0, 1.1], [S.flowers[2], 25, 0, 1.1]], 12);
  speckTex('pitchgrass', 192, season === 'winter' ? '#7fa06a' : '#5fa043', [[season === 'winter' ? '#90ad7c' : '#6cad4b', 1100, 2.6, 0.8], ['#538f3a', 900, 2.4, 0.8]], 13);
  speckTex('turf', 128, '#3f8a4a', [['#4a9855', 700, 1.6, 0.7], ['#367c40', 500, 1.6, 0.7]], 14);
  speckTex('gravel', 128, '#c7b393', [['#a8936f', 500, 0, 1.0], ['#e2d3b5', 400, 0, 0.9], ['#8d7a5c', 160, 0, 1.3]], 15);
  speckTex('asphalt', 128, '#5d5b5e', [['#6c6a6d', 600, 0, 0.8], ['#4c4a4d', 600, 0, 0.8], ['#77746f', 80, 0, 1.1]], 16);
  speckTex('soil', 128, '#7b5236', [['#8e6343', 300, 0, 1.4], ['#62402a', 300, 0, 1.2], ['#a98763', 60, 0, 1.6]], 17);
  speckTex('paving', 128, '#d8cbb3', [['#cbbca2', 400, 0, 1.2], ['#e6dbc6', 300, 0, 1.0]], 18);
  speckTex('wood', 128, '#6b4630', [['#5a3a27', 120, 70, 1.2], ['#7a5338', 90, 60, 1]], 19);
  speckTex('noise', 128, 'rgba(0,0,0,0)', [['rgba(255,255,255,0.5)', 900, 0, 0.5], ['rgba(0,0,0,0.5)', 900, 0, 0.5]], 20);
}
function pat(g, name, scale = 0.4, rot = 0) { const p = g.createPattern(TEX[name], 'repeat'); let m = new DOMMatrix(); if (rot) m = m.rotate(rot); p.setTransform(m.scale(scale, scale)); return p; }

/* ------------------------------------------------------------------ primitives
 * L = { b: base ctx, e: emissive ctx | null, sh: shadow list, pal, season, match, night, r: rng, crowd: [] }
 */
function face(g, k, x, y, z, fn) {
  g.save(); const o = pt(x, y, z);
  if (k === 'L') g.transform(HW, HH, 0, -ZH, o[0], o[1]);        // +y facing wall, u along +x, v up
  else if (k === 'R') g.transform(HW, -HH, 0, -ZH, o[0], o[1]);  // +x facing wall, origin at front (x, y+d), u along -y, v up
  else g.transform(HW, HH, -HW, HH, o[0], o[1]);                 // top, u along x, v along y
  fn(g); g.restore();
}
function ftext(g, s, u, v, size, col, align = 'center', weight = '800') {
  g.save(); g.translate(u, v); g.scale(size / 20, -size / 20); g.font = `${weight} 20px ui-rounded, "Trebuchet MS", system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
}
function box(L, x, y, z, w, d, h, col, o = {}) {
  const g = L.b;
  const a0 = pt(x, y + d, z), b0 = pt(x + w, y + d, z), c0 = pt(x + w, y, z);
  const a1 = pt(x, y + d, z + h), b1 = pt(x + w, y + d, z + h), c1 = pt(x + w, y, z + h), d1 = pt(x, y, z + h);
  const lc = o.left || col, rc = o.right || col, tc = o.top || col;
  if (h > 0.001) {
    poly(g, [a0, b0, b1, a1]); g.fillStyle = vg(g, a0[1], a1[1], shade(lc, o.flat ? 0.84 : 0.7), shade(lc, 0.9)); g.fill();
    poly(g, [b0, c0, c1, b1]); g.fillStyle = vg(g, b0[1], b1[1], shade(rc, o.flat ? 0.62 : 0.5), shade(rc, 0.66)); g.fill();
  }
  poly(g, [d1, c1, b1, a1]); g.fillStyle = o.topFill || shade(tc, 1.04); g.fill();
  if (!o.noEdge) {
    g.lineWidth = 0.7; g.strokeStyle = shade(tc, 1.35, 0.65); g.beginPath(); g.moveTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]); g.lineTo(c1[0], c1[1]); g.stroke();
    if (h > 0.05) { g.strokeStyle = 'rgba(255,240,215,0.25)'; g.beginPath(); g.moveTo(b0[0], b0[1]); g.lineTo(b1[0], b1[1]); g.stroke(); }
  }
  if (L.e) { poly(L.e, [a0, b0, c0, c1, d1, a1]); L.e.fillStyle = '#000'; L.e.fill(); }
  if ((z <= 0.05 || o.shadow) && h > 0.04 && !o.noShadow) L.sh.push({ t: 'b', x, y, w, d, h: h + z });
}
/** Gable roof, ridge along x. */
function gable(L, x, y, z, w, d, h, col, o = {}) {
  const ov = o.ov ?? 0.16; x -= ov; y -= ov; w += ov * 2; d += ov * 2; const ym = y + d / 2, g = L.b;
  const r0 = pt(x, ym, z + h), r1 = pt(x + w, ym, z + h), bA = pt(x, y, z), bB = pt(x + w, y, z), fA = pt(x, y + d, z), fB = pt(x + w, y + d, z);
  poly(g, [bA, bB, r1, r0]); g.fillStyle = shade(col, 0.74); g.fill();
  poly(g, [bB, fB, r1]); g.fillStyle = shade(o.wall || col, 0.6); g.fill();
  poly(g, [fA, fB, r1, r0]); g.fillStyle = vg(g, r0[1], fA[1], shade(col, 1.1), shade(col, 0.86)); g.fill();
  g.strokeStyle = shade(col, 0.6, 0.35); g.lineWidth = 0.6; const n = Math.max(3, Math.round(d * 2.6));
  for (let k = 1; k < n; k++) { const t = k / n, p = lerp2(fA, r0, t), q = lerp2(fB, r1, t); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
  if (L.snow) { poly(g, [lerp2(fA, r0, 0.45), lerp2(fB, r1, 0.45), r1, r0]); g.fillStyle = 'rgba(250,252,255,0.85)'; g.fill(); }
  g.lineWidth = 1.2; g.strokeStyle = shade(col, 0.45, 0.7); g.beginPath(); g.moveTo(fA[0], fA[1]); g.lineTo(fB[0], fB[1]); g.lineTo(r1[0], r1[1]); g.stroke();
  g.strokeStyle = shade(col, 1.4, 0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(r0[0], r0[1]); g.lineTo(r1[0], r1[1]); g.stroke();
  if (L.e) { poly(L.e, hull([bA, bB, fA, fB, r0, r1])); L.e.fillStyle = '#000'; L.e.fill(); }
}
/** Gable roof, ridge along y. */
function gableY(L, x, y, z, w, d, h, col, o = {}) {
  const ov = o.ov ?? 0.16; x -= ov; y -= ov; w += ov * 2; d += ov * 2; const xm = x + w / 2, g = L.b;
  const r0 = pt(xm, y, z + h), r1 = pt(xm, y + d, z + h), a = pt(x, y, z), b = pt(x, y + d, z), c = pt(x + w, y, z), e = pt(x + w, y + d, z);
  poly(g, [a, b, r1, r0]); g.fillStyle = vg(g, r0[1], b[1], shade(col, 1.1), shade(col, 0.9)); g.fill();
  poly(g, [c, e, r1, r0]); g.fillStyle = shade(col, 0.66); g.fill();
  g.strokeStyle = shade(col, 0.55, 0.35); g.lineWidth = 0.6; const n = Math.max(3, Math.round(w * 2.6));
  for (let k = 1; k < n; k++) { const t = k / n; for (const [p0, p1, q0, q1] of [[b, r1, a, r0], [e, r1, c, r0]]) { const p = lerp2(p0, p1, t), q = lerp2(q0, q1, t); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } }
  if (L.snow) { poly(g, [lerp2(b, r1, 0.45), lerp2(a, r0, 0.45), r0, r1]); g.fillStyle = 'rgba(250,252,255,0.85)'; g.fill(); }
  poly(g, [b, e, r1]); g.fillStyle = shade(o.wall || col, 0.86); g.fill();
  g.lineWidth = 1.2; g.strokeStyle = shade(col, 0.45, 0.7); g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(r1[0], r1[1]); g.lineTo(e[0], e[1]); g.stroke();
  if (L.e) { poly(L.e, hull([a, b, c, e, r0, r1])); L.e.fillStyle = '#000'; L.e.fill(); }
}
function flat(L, x, y, w, d, fill, z = 0) { const g = L.b; poly(g, [pt(x, y, z), pt(x + w, y, z), pt(x + w, y + d, z), pt(x, y + d, z)]); g.fillStyle = fill; g.fill(); }
const lit = (x, y, i) => ((Math.abs(Math.round(x * 131 + y * 71 + i * 7919)) % 10) < 7);
/** Row of windows on a wall face. k: 'L' (origin x,y+d) or 'R' (origin x+w,y+d). */
function wins(L, k, ox, oy, oz, len, o) {
  const n = o.n ?? Math.max(1, Math.round(len / (o.step || 0.62))), gap = len / n, ww = o.w ?? gap * 0.52, v = o.v, hh = o.h;
  face(L.b, k, ox, oy, oz, g => {
    for (let i = 0; i < n; i++) {
      const u = gap * (i + 0.5) - ww / 2;
      g.fillStyle = o.frame || '#f6eddc'; g.fillRect(u - 0.045, v - 0.045, ww + 0.09, hh + 0.09);
      const gr = g.createLinearGradient(0, v, 0, v + hh); gr.addColorStop(0, o.glass0 || '#4d6573'); gr.addColorStop(1, o.glass1 || '#a9c9d2'); g.fillStyle = gr; g.fillRect(u, v, ww, hh);
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.moveTo(u + ww * 0.15, v); g.lineTo(u + ww * 0.45, v); g.lineTo(u + ww * 0.75, v + hh); g.lineTo(u + ww * 0.45, v + hh); g.fill();
      if (o.mull !== false && ww > 0.22) { g.fillStyle = o.frame || '#f6eddc'; g.fillRect(u + ww / 2 - 0.02, v, 0.04, hh); }
      if (o.sill !== false) { g.fillStyle = 'rgba(40,25,15,0.35)'; g.fillRect(u - 0.06, v - 0.08, ww + 0.12, 0.05); }
    }
  });
  if (L.e) face(L.e, k, ox, oy, oz, g => {
    for (let i = 0; i < n; i++) { if (!lit(ox + i, oy + v, i) && !o.allLit) continue; const u = gap * (i + 0.5) - ww / 2; g.fillStyle = o.glow || (i % 3 ? '#ffc86e' : '#ffdc96'); g.fillRect(u, v, ww, hh); }
  });
}
function planks(L, k, ox, oy, oz, len, hgt, step = 0.13, col = 'rgba(70,40,20,0.22)') {
  face(L.b, k, ox, oy, oz, g => { g.strokeStyle = col; g.lineWidth = 0.025; for (let v = step; v < hgt; v += step) { g.beginPath(); g.moveTo(0, v); g.lineTo(len, v); g.stroke(); } });
}
function bricks(L, k, ox, oy, oz, len, hgt) {
  face(L.b, k, ox, oy, oz, g => {
    g.strokeStyle = 'rgba(255,230,200,0.18)'; g.lineWidth = 0.018; let row = 0;
    for (let v = 0.09; v < hgt; v += 0.09, row++) { g.beginPath(); g.moveTo(0, v); g.lineTo(len, v); g.stroke(); for (let u = (row % 2) * 0.11; u < len; u += 0.22) { g.beginPath(); g.moveTo(u, v - 0.09); g.lineTo(u, v); g.stroke(); } }
  });
}
function ribs(L, k, ox, oy, oz, len, hgt, step, col) { face(L.b, k, ox, oy, oz, g => { g.fillStyle = col; for (let u = step / 2; u < len; u += step) g.fillRect(u - 0.025, 0, 0.05, hgt); }); }
function door(L, k, ox, oy, oz, u, w, h, col) {
  face(L.b, k, ox, oy, oz, g => { g.fillStyle = shade(col, 0.55); g.fillRect(u - 0.04, 0, w + 0.08, h + 0.04); g.fillStyle = shade(col, 0.9); g.fillRect(u, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(u + w * 0.15, h * 0.55, w * 0.7, h * 0.3); });
  if (L.e) face(L.e, k, ox, oy, oz, g => { g.fillStyle = '#ffd590'; g.fillRect(u + w * 0.15, h * 0.55, w * 0.7, h * 0.3); });
}
/** Crest (club badge). Drawn in a y-down local space centred at 0,0 with height s. */
function crestPath(g, shape, s) {
  g.beginPath();
  if (shape === 'round') g.arc(0, 0, s * 0.5, 0, Math.PI * 2);
  else if (shape === 'badge') { for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(Math.cos(a) * s * 0.52, Math.sin(a) * s * 0.52); } g.closePath(); }
  else { g.moveTo(-s * 0.42, -s * 0.5); g.lineTo(s * 0.42, -s * 0.5); g.lineTo(s * 0.42, -s * 0.02); g.quadraticCurveTo(s * 0.4, s * 0.34, 0, s * 0.52); g.quadraticCurveTo(-s * 0.4, s * 0.34, -s * 0.42, -s * 0.02); g.closePath(); }
}
function drawCrest(g, pal, shape, s, detail = true) {
  g.save(); crestPath(g, shape, s); g.fillStyle = pal.s; g.fill();
  g.save(); g.scale(0.84, 0.84); crestPath(g, shape, s); g.fillStyle = pal.p; g.fill(); g.clip();
  g.fillStyle = shade(pal.p, 0.78); g.fillRect(-s, s * 0.12, s * 2, s);                     // lower band
  if (detail) {
    // stylised kestrel: two swept wings + body
    g.fillStyle = pal.s; g.beginPath(); g.moveTo(0, -s * 0.06); g.quadraticCurveTo(-s * 0.2, -s * 0.28, -s * 0.38, -s * 0.18); g.quadraticCurveTo(-s * 0.2, -s * 0.12, -s * 0.06, s * 0.06);
    g.lineTo(0, s * 0.26); g.lineTo(s * 0.06, s * 0.06); g.quadraticCurveTo(s * 0.2, -s * 0.12, s * 0.38, -s * 0.18); g.quadraticCurveTo(s * 0.2, -s * 0.28, 0, -s * 0.06); g.fill();
    g.fillStyle = pal.a; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.035 : s * 0.085; g.lineTo(Math.cos(a) * r, -s * 0.33 + Math.sin(a) * r); } g.fill();
  }
  g.restore();
  g.lineWidth = s * 0.03; g.strokeStyle = shade(pal.p, 0.5, 0.6); crestPath(g, shape, s); g.stroke();
  g.restore();
}
function crestOnFace(L, k, ox, oy, oz, u, v, s) { face(L.b, k, ox, oy, oz, g => { g.save(); g.translate(u, v); g.scale(1, -1); drawCrest(g, L.pal, L.crest, s); g.restore(); }); }

/* ------------------------------------------------------------------ small props */
function tree(L, x, y, s, kind) {
  const g = L.b, [sx, sy] = pt(x, y, 0), T = SEASONS[L.season].tree;
  g.fillStyle = '#6b4a32'; g.fillRect(sx - 1.3 * s, sy - 9 * s, 2.6 * s, 9 * s);
  if (kind === 'pine') {
    const cols = L.season === 'autumn' ? ['#2f4f30', '#40643a', '#5c8048'] : ['#2c4c33', '#3d6744', '#5f8d59'];
    for (let i = 0; i < 3; i++) { const yy = sy - 6 * s - i * 7 * s, ww = (11 - i * 2.6) * s; g.beginPath(); g.moveTo(sx - ww, yy); g.lineTo(sx, yy - 13 * s); g.lineTo(sx + ww, yy); g.closePath(); g.fillStyle = vg(g, yy - 13 * s, yy, cols[2], cols[0]); g.fill(); g.beginPath(); g.moveTo(sx, yy - 13 * s); g.lineTo(sx + ww, yy); g.lineTo(sx + ww * 0.2, yy); g.closePath(); g.fillStyle = 'rgba(30,20,10,0.25)'; g.fill(); if (L.season === 'winter') { g.beginPath(); g.moveTo(sx - ww * 0.4, yy - 7 * s); g.lineTo(sx, yy - 13 * s); g.lineTo(sx + ww * 0.15, yy - 8 * s); g.closePath(); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fill(); } }
    if (L.e) { L.e.fillStyle = '#000'; L.e.fillRect(sx - 11 * s, sy - 30 * s, 22 * s, 30 * s); }
  } else {
    const balls = [[-4.5, -15, 7.5], [4.5, -14, 7], [0, -21, 8], [-1, -12, 6.5]];
    for (const [bx, by, br] of balls) {
      const cx = sx + bx * s, cy = sy + by * s, r = br * s, gr = g.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r * 1.05);
      gr.addColorStop(0, T[2]); gr.addColorStop(0.55, T[1]); gr.addColorStop(1, T[0]); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(255,250,220,0.25)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(sx + (L.r() - 0.6) * 10 * s, sy - (16 + L.r() * 8) * s, 1.1 * s, 0, 7); g.fill(); }
    if (L.e) { L.e.fillStyle = '#000'; L.e.beginPath(); L.e.arc(sx, sy - 16 * s, 12 * s, 0, 7); L.e.fill(); }
  }
  L.sh.push({ t: 'e', x, y, r: 0.42 * s, h: 1.3 * s });
}
function bush(L, x, y, s = 1) {
  const g = L.b, [sx, sy] = pt(x, y, 0), T = SEASONS[L.season].tree;
  for (const [bx, by, br] of [[-3, -3, 4], [3, -3, 3.6], [0, -5, 4.2]]) { const cx = sx + bx * s, cy = sy + by * s, r = br * s, gr = g.createRadialGradient(cx - r * 0.4, cy - r * 0.5, 0.5, cx, cy, r); gr.addColorStop(0, T[2]); gr.addColorStop(1, T[0]); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
  L.sh.push({ t: 'e', x, y, r: 0.2 * s, h: 0.3 });
}
function person(g, sx, sy, body, s = 1, skin = '#e8b894', legs) {
  g.fillStyle = 'rgba(30,20,10,0.25)'; g.beginPath(); g.ellipse(sx, sy, 2.2 * s, 1 * s, 0, 0, 7); g.fill();
  g.fillStyle = legs || '#3b3340'; g.fillRect(sx - 1.2 * s, sy - 3 * s, 2.4 * s, 3 * s);
  g.fillStyle = body; g.fillRect(sx - 1.6 * s, sy - 6.4 * s, 3.2 * s, 3.8 * s);
  g.fillStyle = skin; g.beginPath(); g.arc(sx, sy - 7.8 * s, 1.35 * s, 0, 7); g.fill();
}
const CLOTHES = ['#3f5a7a', '#d9d2c0', '#7a3b33', '#4f6b3a', '#c9a24a', '#2e2a30', '#8f8a86', '#b5644a'];
const SKIN = ['#f1c9a5', '#e0ac85', '#c68863', '#9b6444', '#6e4630', '#f6d6bd'];
function car(L, x, y, axis, col) {
  const w = axis === 'x' ? 0.8 : 0.42, d = axis === 'x' ? 0.42 : 0.8;
  box(L, x, y, 0.05, w, d, 0.2, col, { shadow: true });
  const cw = axis === 'x' ? 0.42 : 0.36, cd = axis === 'x' ? 0.36 : 0.42;
  box(L, x + (w - cw) / 2, y + (d - cd) / 2, 0.25, cw, cd, 0.15, '#bcd0d8', { top: col, noShadow: true });
}
function bus(L, x, y, axis, col, len = 2.1) {
  const w = axis === 'x' ? len : 0.62, d = axis === 'x' ? 0.62 : len;
  box(L, x, y, 0.06, w, d, 0.6, '#f4efe4', { top: '#e9e3d6', shadow: true });
  face(L.b, axis === 'x' ? 'L' : 'R', axis === 'x' ? x : x + w, y + d, 0.06, g => { const len2 = axis === 'x' ? w : d; g.fillStyle = L.pal.p; g.fillRect(0, 0.04, len2, 0.2); g.fillStyle = '#3d5260'; g.fillRect(0.1, 0.3, len2 - 0.2, 0.2); g.fillStyle = L.pal.s; g.fillRect(0, 0.24, len2, 0.04); });
}
function lamp(L, x, y, h = 1.1) {
  const g = L.b, a = pt(x, y, 0), b = pt(x, y, h); g.strokeStyle = '#3f3a36'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(b[0], b[1], 1.8, 0, 7); g.fill();
  if (L.e) { const gr = L.e.createRadialGradient(b[0], b[1], 0, b[0], b[1], 14); gr.addColorStop(0, 'rgba(255,215,140,1)'); gr.addColorStop(0.2, 'rgba(255,190,110,0.5)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); L.e.fillStyle = gr; L.e.beginPath(); L.e.arc(b[0], b[1], 14, 0, 7); L.e.fill(); }
  L.lamps && L.lamps.push([x, y]);
}
function fenceLine(L, x0, y0, x1, y1, col = '#f4efe2', h = 0.22, posts = true) {
  const g = L.b, n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.5));
  g.strokeStyle = shade(col, 0.75); g.lineWidth = 1;
  if (posts) for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = pt(x, y, 0), b = pt(x, y, h); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  g.strokeStyle = col; g.lineWidth = 1.3; for (const hh of [h, h * 0.55]) { const a = pt(x0, y0, hh), b = pt(x1, y1, hh); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
}
function bench(L, x, y, axis = 'x') { box(L, x, y, 0.08, axis === 'x' ? 0.5 : 0.16, axis === 'x' ? 0.16 : 0.5, 0.05, '#9a6a42', { noEdge: true }); }
function umbrella(L, x, y, col) {
  const g = L.b, a = pt(x, y, 0), b = pt(x, y, 0.55); g.strokeStyle = '#5a4a3a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  g.fillStyle = col; g.beginPath(); g.ellipse(b[0], b[1], 7, 3.6, 0, Math.PI, 0); g.lineTo(b[0] + 7, b[1] + 1.5); g.lineTo(b[0] - 7, b[1] + 1.5); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(b[0] - 2, b[1] - 1.5, 3, 1.4, 0, 0, 7); g.fill();
  L.sh.push({ t: 'e', x, y, r: 0.25, h: 0.5 });
}
function awning(L, k, ox, oy, oz, u0, len, col, col2, depth = 0.35) {
  // striped sloping awning projecting from a wall face (drawn as face-local stripes + front valance)
  face(L.b, k, ox, oy, oz, g => {
    const n = Math.max(3, Math.round(len / 0.16));
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? col2 : col; g.fillRect(u0 + (i * len) / n, 0, len / n + 0.005, 0.18); g.beginPath(); g.arc(u0 + ((i + 0.5) * len) / n, 0, len / n / 2, Math.PI, 0); g.fill(); }
  });
}
function flagPole(L, x, y, h) { const g = L.b, a = pt(x, y, 0), b = pt(x, y, h); g.strokeStyle = '#d8d4cc'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.fillStyle = '#e8c35a'; g.beginPath(); g.arc(b[0], b[1], 1.2, 0, 7); g.fill(); L.flags && L.flags.push({ x, y, z: h - 0.05 }); }
function cones(L, x, y, w, d, n) { const g = L.b; for (let i = 0; i < n; i++) { const [sx, sy] = pt(x + L.r() * w, y + L.r() * d, 0); g.fillStyle = i % 2 ? '#f08a2c' : '#f4d23c'; g.beginPath(); g.moveTo(sx - 1.4, sy); g.lineTo(sx, sy - 3.2); g.lineTo(sx + 1.4, sy); g.fill(); } }
function goal(L, x, y, axis, wid = 0.75, h = 0.28, col = '#ffffff') {
  // goal on a pitch end line. axis 'y': line runs along y at x. depth direction outward handled by sign of wid? use dir
  const g = L.b; const P = axis === 'y' ? [[x, y - wid / 2], [x, y + wid / 2]] : [[x - wid / 2, y], [x + wid / 2, y]];
  const a = pt(P[0][0], P[0][1], 0), b = pt(P[1][0], P[1][1], 0), a1 = pt(P[0][0], P[0][1], h), b1 = pt(P[1][0], P[1][1], h);
  g.fillStyle = 'rgba(255,255,255,0.22)'; poly(g, [a, b, b1, a1]); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.4; for (let i = 1; i < 6; i++) { const p = lerp2(a, b, i / 6), q = lerp2(a1, b1, i / 6); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
  g.strokeStyle = col; g.lineWidth = 1.4; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]); g.lineTo(b[0], b[1]); g.stroke();
}

/* ------------------------------------------------------------------ ground pieces */
function pitchSurface(L, x, y, w, d, lvl, o = {}) {
  const g = L.b, worn = lvl <= 1;
  face(g, 'T', x, y, 0, f => {
    f.fillStyle = pat(f, o.turf ? 'turf' : 'pitchgrass', 1 / 40); f.fillRect(-0.3, -0.3, w + 0.6, d + 0.6);
    const n = lvl >= 3 ? 14 : lvl === 2 ? 10 : 0;
    for (let i = 0; i < n; i++) { f.fillStyle = i % 2 ? 'rgba(255,255,210,0.09)' : 'rgba(0,40,0,0.07)'; f.fillRect((i * w) / n, 0, w / n, d); }
    if (lvl >= 4) for (let j = 0; j < 8; j++) { f.fillStyle = j % 2 ? 'rgba(255,255,220,0.05)' : 'rgba(0,30,0,0.04)'; f.fillRect(0, (j * d) / 8, w, d / 8); }
    if (worn) for (const [cx, cy, r] of [[0.06, 0.5, 0.18], [0.94, 0.5, 0.18], [0.5, 0.5, 0.14], [0.3, 0.3, 0.1], [0.7, 0.65, 0.09]]) {
      const gr = f.createRadialGradient(cx * w, cy * d, 0, cx * w, cy * d, r * d * 1.4); gr.addColorStop(0, 'rgba(150,115,70,0.55)'); gr.addColorStop(1, 'rgba(150,115,70,0)'); f.fillStyle = gr; f.fillRect(0, 0, w, d);
    }
    const m = 0.3, W = w - 2 * m, D = d - 2 * m; f.translate(m, m);
    f.strokeStyle = worn ? 'rgba(255,255,245,0.6)' : '#fbfaf1'; f.lineWidth = worn ? 0.05 : 0.065;
    f.strokeRect(0, 0, W, D); f.beginPath(); f.moveTo(W / 2, 0); f.lineTo(W / 2, D); f.stroke();
    f.beginPath(); f.arc(W / 2, D / 2, D * 0.13, 0, 7); f.stroke();
    const pa = W * 0.157, pw = D * 0.59, ga = W * 0.052, gw = D * 0.27;
    f.strokeRect(0, (D - pw) / 2, pa, pw); f.strokeRect(W - pa, (D - pw) / 2, pa, pw); f.strokeRect(0, (D - gw) / 2, ga, gw); f.strokeRect(W - ga, (D - gw) / 2, ga, gw);
    f.beginPath(); f.arc(W * 0.105, D / 2, D * 0.13, -0.93, 0.93); f.stroke(); f.beginPath(); f.arc(W * 0.895, D / 2, D * 0.13, Math.PI - 0.93, Math.PI + 0.93); f.stroke();
    f.fillStyle = f.strokeStyle; for (const [cx, cy] of [[W / 2, D / 2], [W * 0.105, D / 2], [W * 0.895, D / 2]]) { f.beginPath(); f.arc(cx, cy, 0.05, 0, 7); f.fill(); }
  });
  const m = 0.3; goal(L, x + m, y + d / 2, 'y'); goal(L, x + w - m, y + d / 2, 'y');
  if (o.cones) cones(L, x + 0.4, y + 0.4, w - 0.8, d - 0.8, o.cones);
}
function road(L, x, y, w, d) {
  flat(L, x, y, w, d, pat(L.b, 'asphalt', 0.5));
  face(L.b, 'T', x, y, 0, f => { f.fillStyle = '#efe7cf'; for (let u = 0.3; u < w; u += 0.9) f.fillRect(u, d / 2 - 0.03, 0.45, 0.06); f.fillStyle = 'rgba(0,0,0,0.12)'; f.fillRect(0, 0.06, w, 0.04); f.fillRect(0, d - 0.1, w, 0.04); });
  box(L, x, y - 0.12, 0, w, 0.12, 0.05, '#d9d2c4', { noShadow: true, flat: true }); // kerb
}
function paving(L, x, y, w, d, col = '#d8cbb3', step = 0.5) {
  flat(L, x, y, w, d, pat(L.b, 'paving', 0.5));
  face(L.b, 'T', x, y, 0, f => { f.fillStyle = col === '#d8cbb3' ? 'rgba(0,0,0,0)' : col; f.fillRect(0, 0, w, d); f.strokeStyle = 'rgba(120,95,70,0.25)'; f.lineWidth = 0.025; for (let u = step; u < w; u += step) { f.beginPath(); f.moveTo(u, 0); f.lineTo(u, d); f.stroke(); } for (let v = step; v < d; v += step) { f.beginPath(); f.moveTo(0, v); f.lineTo(w, v); f.stroke(); } });
}
function pathStrip(L, x, y, w, d, kind = 'gravel') { flat(L, x, y, w, d, pat(L.b, kind, 0.45)); }
function slabBlock(L, W, D, ztop, zbot, tex, o = {}) {
  const g = L.b, s = SEASONS[L.season];
  // soil sides
  const a0 = pt(0, D, zbot), b0 = pt(W, D, zbot), c0 = pt(W, 0, zbot), a1 = pt(0, D, ztop), b1 = pt(W, D, ztop), c1 = pt(W, 0, ztop);
  poly(g, [a0, b0, b1, a1]); g.fillStyle = pat(g, 'soil', 0.6); g.fill(); g.fillStyle = vg(g, a1[1], a0[1], 'rgba(255,220,170,0.12)', 'rgba(30,15,5,0.35)'); g.fill();
  poly(g, [b0, c0, c1, b1]); g.fillStyle = pat(g, 'soil', 0.6); g.fill(); g.fillStyle = vg(g, c1[1], b0[1], 'rgba(20,10,5,0.35)', 'rgba(20,10,5,0.55)'); g.fill();
  // strata
  for (const t of [0.35, 0.62, 0.8]) { const z = ztop + (zbot - ztop) * t; g.strokeStyle = 'rgba(40,20,10,0.25)'; g.lineWidth = 1; const p = pt(0, D, z), q = pt(W, D, z), r = pt(W, 0, z); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1] + 0.5); g.lineTo(r[0], r[1]); g.stroke(); }
  // grass lip
  const l = 0.09; const a2 = pt(0, D, ztop - l), b2 = pt(W, D, ztop - l), c2 = pt(W, 0, ztop - l);
  poly(g, [a2, b2, b1, a1]); g.fillStyle = shade(s.grass, 0.8); g.fill(); poly(g, [b2, c2, c1, b1]); g.fillStyle = shade(s.grass, 0.62); g.fill();
  // top
  poly(g, [pt(0, 0, ztop), c1, b1, a1]); g.fillStyle = pat(g, tex, 0.42); g.fill();
  const r = rng(W * 13 + D); for (let i = 0; i < W * D / 6; i++) { const [sx, sy] = pt(r() * W, r() * D, ztop), rad = 20 + r() * 40, gr = g.createRadialGradient(sx, sy, 0, sx, sy, rad); const c = r() < 0.5 ? 'rgba(255,245,190,0.10)' : 'rgba(40,60,10,0.09)'; gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); poly(g, [pt(0, 0, ztop), c1, b1, a1]); g.clip(); g.fillStyle = gr; g.fillRect(sx - rad, sy - rad, rad * 2, rad * 2); g.restore(); }
  if (L.e) { poly(L.e, [pt(0, 0, ztop), c1, c0, b0, a0, a1]); L.e.fillStyle = '#000'; L.e.fill(); }
}
function plinth(L, W, D, z, name) {
  const g = L.b, o = 0.35, x = -o, y = -o, w = W + 2 * o, d = D + 2 * o, h = 0.38;
  box(L, x, y, z - h, w, d, h, '#5b3a26', { top: '#6e4a31', noShadow: true });
  face(g, 'L', x, y + d, z - h, f => { f.fillStyle = pat(f, 'wood', 1 / 50); f.globalAlpha = 0.6; f.fillRect(0, 0, w, h); f.globalAlpha = 1; f.fillStyle = 'rgba(255,220,170,0.25)'; f.fillRect(0, h - 0.04, w, 0.04); });
  // brass nameplate
  face(g, 'L', x, y + d, z - h, f => { const pw = Math.min(5.2, w * 0.4), u = w * 0.5 - pw / 2; const gr = f.createLinearGradient(0, 0.06, 0, h - 0.08); gr.addColorStop(0, '#8a6a2c'); gr.addColorStop(0.5, '#e6c46e'); gr.addColorStop(1, '#a8823a'); f.fillStyle = gr; f.fillRect(u, 0.07, pw, h - 0.15); ftext(f, name, w * 0.5, h / 2 - 0.005, 0.15, '#4a3412', 'center', '700'); });
}

/* ------------------------------------------------------------------ buildings */
const STONE = '#e7dcc7', CREAM = '#efe4cf', BRICK = '#b8613f', SLATE = '#4f5763', TIMBER = '#b98352', GLASS = '#8fb1bc', CONCRETE = '#cfc6b6';

function bClubhouse(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal;
  if (lvl <= 1) {
    const bx = x + 0.2, by = y + 0.2, bw = w - 0.4, bd = d - 0.9, h = 0.95;
    box(L, bx, by, 0, bw, bd, h, '#eadcc0'); planks(L, 'L', bx, by + bd, 0, bw, h); planks(L, 'R', bx + bw, by + bd, 0, bd, h);
    wins(L, 'L', bx, by + bd, 0, bw, { n: 3, v: 0.36, h: 0.36, w: 0.4, frame: '#fdf8ec' }); wins(L, 'R', bx + bw, by + bd, 0, bd, { n: 2, v: 0.36, h: 0.36, w: 0.4 });
    door(L, 'L', bx, by + bd, 0, bw * 0.46, 0.28, 0.62, P.p);
    box(L, bx - 0.1, by + bd, 0, bw + 0.2, 0.55, 0.08, '#a87a4c', { top: '#c09060' });                       // veranda deck
    for (const px of [bx, bx + bw - 0.06]) box(L, px, by + bd + 0.47, 0.08, 0.06, 0.06, 0.78, '#f4ecdc', { noShadow: true });
    gable(L, bx, by, h, bw, bd, 0.62, mix(P.p, '#4d3b30', 0.35), { wall: '#eadcc0' });
    box(L, bx - 0.12, by + bd, 0.86, bw + 0.24, 0.6, 0.05, mix(P.p, '#4d3b30', 0.2), { shadow: true });   // veranda roof
    face(L.b, 'L', bx - 0.12, by + bd + 0.6, 0.86, f => { const n = 9; for (let i = 0; i < n; i++) { f.fillStyle = i % 2 ? P.s : P.p; f.fillRect((i * (bw + 0.24)) / n, -0.08, (bw + 0.24) / n, 0.1); } });
    box(L, bx + bw / 2 - 0.15, by + bd / 2 - 0.15, h + 0.45, 0.3, 0.3, 0.35, '#f4ecdc', { noShadow: true }); gable(L, bx + bw / 2 - 0.15, by + bd / 2 - 0.15, h + 0.8, 0.3, 0.3, 0.22, mix(P.p, '#4d3b30', 0.35), { ov: 0.05 });
    face(L.b, 'L', bx + bw / 2 - 0.15, by + bd / 2 + 0.15, h + 0.45, f => { f.fillStyle = '#fffaf0'; f.beginPath(); f.arc(0.15, 0.18, 0.1, 0, 7); f.fill(); f.strokeStyle = '#333'; f.lineWidth = 0.02; f.beginPath(); f.moveTo(0.15, 0.18); f.lineTo(0.15, 0.26); f.moveTo(0.15, 0.18); f.lineTo(0.2, 0.18); f.stroke(); });
    bench(L, bx + 0.3, by + bd + 0.15); flagPole(L, x + w - 0.1, y + d - 0.15, 1.9);
  } else if (lvl === 2) {
    const bx = x + 0.15, by = y + 0.2, bw = w - 0.3, bd = d - 0.4, h = 1.55;
    box(L, bx, by, 0, bw, bd, h, BRICK); bricks(L, 'L', bx, by + bd, 0, bw, h); bricks(L, 'R', bx + bw, by + bd, 0, bd, h);
    wins(L, 'L', bx, by + bd, 0, bw, { v: 0.95, h: 0.38, step: 0.6 }); wins(L, 'L', bx, by + bd, 0, bw, { v: 0.25, h: 0.42, step: 0.75 });
    wins(L, 'R', bx + bw, by + bd, 0, bd, { v: 0.95, h: 0.38, step: 0.6 }); wins(L, 'R', bx + bw, by + bd, 0, bd, { v: 0.25, h: 0.42, step: 0.6 });
    door(L, 'L', bx, by + bd, 0, bw * 0.45, 0.34, 0.68, P.p);
    awning(L, 'L', bx, by + bd, 0.72, bw * 0.38, bw * 0.3, P.p, P.s);
    gable(L, bx, by, h, bw, bd, 0.85, SLATE, { wall: BRICK });
    box(L, bx + bw * 0.75, by + bd * 0.3, h + 0.2, 0.25, 0.25, 0.75, '#9c5236', { noShadow: true });
    face(L.b, 'L', bx, by + bd, 0, f => { f.fillStyle = '#f6eedd'; f.fillRect(bw * 0.3, 1.38, bw * 0.4, 0.13); ftext(f, 'CLUBHOUSE', bw * 0.5, 1.445, 0.1, '#5a3a24'); });
    flagPole(L, x + w - 0.05, y + d - 0.05, 2.4);
  } else if (lvl === 3) {
    const bx = x + 0.1, by = y + 0.15, bw = w - 0.2, bd = d - 0.3;
    box(L, bx, by, 0, bw, bd, 1.0, '#f3ede2'); wins(L, 'L', bx, by + bd, 0, bw, { v: 0.15, h: 0.72, step: 0.55, w: 0.46, frame: '#3e4248' }); wins(L, 'R', bx + bw, by + bd, 0, bd, { v: 0.15, h: 0.72, step: 0.55, w: 0.46, frame: '#3e4248' });
    box(L, bx, by, 1.0, bw, bd, 0.12, P.p, { noShadow: true });
    box(L, bx + 0.2, by, 1.12, bw - 0.9, bd - 0.2, 0.85, TIMBER); planks(L, 'L', bx + 0.2, by + bd - 0.2, 1.12, bw - 0.9, 0.85, 0.08, 'rgba(60,30,10,0.25)');
    wins(L, 'L', bx + 0.2, by + bd - 0.2, 1.12, bw - 0.9, { v: 0.18, h: 0.5, step: 0.8, w: 0.6, frame: '#3e4248' }); wins(L, 'R', bx + bw - 0.7, by + bd - 0.2, 1.12, bd - 0.2, { v: 0.18, h: 0.5, step: 0.7, frame: '#3e4248' });
    box(L, bx + 0.1, by - 0.05, 1.97, bw - 0.7, bd - 0.1, 0.08, '#e6e1d8', { noShadow: true });
    for (const [ux, uy, c] of [[bw - 0.45, 0.4, P.p], [bw - 0.45, bd - 0.5, P.s], [bw - 0.2, bd * 0.5, P.p]]) { const [sx, sy] = pt(bx + ux, by + uy, 1.12); L.b.fillStyle = c; L.b.beginPath(); L.b.ellipse(sx, sy - 9, 6, 3, 0, Math.PI, 0); L.b.fill(); L.b.strokeStyle = '#555'; L.b.beginPath(); L.b.moveTo(sx, sy); L.b.lineTo(sx, sy - 9); L.b.stroke(); }
    crestOnFace(L, 'L', bx, by + bd, 0, bw * 0.85, 0.55, 0.55); flagPole(L, x + w, y + d, 2.9);
  } else {
    const bx = x, by = y + 0.1, bw = w, bd = d - 0.2;
    box(L, bx, by, 0, bw, bd, 0.9, STONE); wins(L, 'L', bx, by + bd, 0, bw, { v: 0.1, h: 0.65, step: 0.5, w: 0.44, frame: '#2f3338', allLit: true }); wins(L, 'R', bx + bw, by + bd, 0, bd, { v: 0.1, h: 0.65, step: 0.5, w: 0.44, frame: '#2f3338', allLit: true });
    const tx = bx + 0.4, ty = by + 0.1, tw = bw * 0.62, td = bd - 0.6;
    box(L, tx, ty, 0.9, tw, td, 2.5, GLASS, { top: '#dfe4e2', shadow: true }); for (let i = 0; i < 4; i++) { wins(L, 'L', tx, ty + td, 0.9 + i * 0.62, tw, { v: 0.06, h: 0.5, step: 0.32, w: 0.29, frame: '#e9eef0', glass0: '#3e5a68', glass1: '#a6cbd6', mull: false, sill: false }); wins(L, 'R', tx + tw, ty + td, 0.9 + i * 0.62, td, { v: 0.06, h: 0.5, step: 0.32, w: 0.29, frame: '#e9eef0', glass0: '#3e5a68', glass1: '#a6cbd6', mull: false, sill: false }); }
    for (let u = 0.25; u < tw; u += 0.75) box(L, tx + u, ty + td, 0.9, 0.08, 0.08, 2.55, P.p, { noShadow: true });
    box(L, tx + tw + 0.15, ty, 0.9, bw - tw - 0.6, td * 0.7, 1.2, '#efe8db'); wins(L, 'L', tx + tw + 0.15, ty + td * 0.7, 0.9, bw - tw - 0.6, { v: 0.3, h: 0.5, step: 0.5 });
    flat(L, tx + 0.1, ty + 0.1, tw - 0.2, td - 0.2, shade(SEASONS[L.season].grass, 0.95), 3.42);
    crestOnFace(L, 'L', tx, ty + td, 0.9, tw / 2, 1.95, 0.8);
    face(L.b, 'L', bx, by + bd, 0, f => { f.fillStyle = P.p; f.fillRect(0, 0.78, bw, 0.12); ftext(f, CLUB.short + ' FC · CLUB CENTRE', bw / 2, 0.84, 0.08, P.s); });
    for (let i = 0; i < 3; i++) flagPole(L, x + 0.3 + i * 0.5, y + d + 0.05, 2.2);
  }
}
function bLockers(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal;
  if (lvl <= 1) {
    box(L, x, y, 0, w, d, 0.62, P.p); ribs(L, 'L', x, y + d, 0, w, 0.62, 0.12, 'rgba(0,0,0,0.12)'); ribs(L, 'R', x + w, y + d, 0, d, 0.62, 0.12, 'rgba(0,0,0,0.14)');
    door(L, 'L', x, y + d, 0, w * 0.15, 0.3, 0.5, '#e8e0cc'); door(L, 'L', x, y + d, 0, w * 0.6, 0.3, 0.5, '#e8e0cc');
    face(L.b, 'L', x, y + d, 0, f => ftext(f, 'HOME · AWAY', w / 2, 0.56, 0.08, P.s));
  } else {
    box(L, x, y, 0, w, d, 0.95, lvl === 2 ? BRICK : '#f1ebe0'); if (lvl === 2) bricks(L, 'L', x, y + d, 0, w, 0.95);
    wins(L, 'L', x, y + d, 0, w, { v: 0.6, h: 0.22, step: 0.5 }); door(L, 'L', x, y + d, 0, w * 0.4, 0.32, 0.55, P.p);
    box(L, x - 0.06, y - 0.06, 0.95, w + 0.12, d + 0.12, 0.1, lvl === 2 ? '#7d6a5c' : P.p, { noShadow: true });
  }
}
function bAcademy(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal;
  if (lvl <= 1) {
    const bx = x + 0.2, by = y + 0.3, bw = w - 0.4, bd = d - 0.7;
    box(L, bx, by, 0, bw, bd, 0.9, '#f2e6cf'); wins(L, 'L', bx, by + bd, 0, bw, { n: 2, v: 0.35, h: 0.34 }); wins(L, 'R', bx + bw, by + bd, 0, bd, { n: 2, v: 0.35, h: 0.34 });
    door(L, 'L', bx, by + bd, 0, bw * 0.43, 0.26, 0.55, P.p); gableY(L, bx, by, 0.9, bw, bd, 0.7, '#a2553a', { wall: '#f2e6cf' });
    face(L.b, 'L', bx, by + bd, 0, f => { f.fillStyle = P.p; f.fillRect(bw * 0.15, 0.8, bw * 0.7, 0.18); ftext(f, 'ACADEMY', bw / 2, 0.89, 0.12, P.s); });
    fenceLine(L, x, y + d, x + w, y + d, '#e8dcc0', 0.2);
  } else if (lvl === 2) {
    box(L, x + 0.1, y + 0.1, 0, w - 0.2, d - 0.2, 1.5, '#e9d9bb'); wins(L, 'L', x + 0.1, y + d - 0.1, 0, w - 0.2, { v: 0.2, h: 0.4, step: 0.55 }); wins(L, 'L', x + 0.1, y + d - 0.1, 0, w - 0.2, { v: 0.9, h: 0.4, step: 0.55 });
    wins(L, 'R', x + w - 0.1, y + d - 0.1, 0, d - 0.2, { v: 0.9, h: 0.4, step: 0.55 }); gable(L, x + 0.1, y + 0.1, 1.5, w - 0.2, d - 0.2, 0.7, '#7b4a3a');
    face(L.b, 'L', x + 0.1, y + d - 0.1, 0, f => { f.fillStyle = P.p; f.fillRect(0.2, 0.68, w - 0.6, 0.14); ftext(f, 'YOUTH ACADEMY', (w - 0.2) / 2, 0.75, 0.1, P.s); });
  } else {
    const n = lvl === 3 ? 1 : 2;
    box(L, x, y, 0, w * 0.55, d, 1.7, '#f4efe6'); for (let r = 0; r < 2; r++) { wins(L, 'L', x, y + d, 0, w * 0.55, { v: 0.2 + r * 0.8, h: 0.5, step: 0.45, frame: '#33373c' }); wins(L, 'R', x + w * 0.55, y + d, 0, d, { v: 0.2 + r * 0.8, h: 0.5, step: 0.45, frame: '#33373c' }); }
    box(L, x, y, 1.7, w * 0.55, d, 0.1, P.p, { noShadow: true });
    // indoor dome / pitch hall
    const hx = x + w * 0.6, hw = w * 0.4; box(L, hx, y + 0.2, 0, hw, d - 0.4, 0.6, '#dcd6cc');
    const g = L.b; for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6, a0 = Math.sin(t0 * Math.PI) * 0.8, a1 = Math.sin(t1 * Math.PI) * 0.8; const p = [pt(hx, y + 0.2 + t0 * (d - 0.4), 0.6 + a0), pt(hx + hw, y + 0.2 + t0 * (d - 0.4), 0.6 + a0), pt(hx + hw, y + 0.2 + t1 * (d - 0.4), 0.6 + a1), pt(hx, y + 0.2 + t1 * (d - 0.4), 0.6 + a1)]; poly(g, p); g.fillStyle = shade('#e9eef0', 0.75 + 0.25 * Math.cos((t0 - 0.35) * 3)); g.fill(); g.strokeStyle = 'rgba(80,80,90,0.25)'; g.stroke(); }
    if (L.e) { poly(L.e, hull([pt(hx, y + 0.2, 0), pt(hx + hw, y + d - 0.2, 0), pt(hx + hw, y + 0.2, 0), pt(hx, y + d - 0.2, 1.4), pt(hx + hw, y + d / 2, 1.4), pt(hx, y + d / 2, 1.4)])); L.e.fillStyle = '#000'; L.e.fill(); }
    if (n === 2) { box(L, x + 0.3, y - 0.05, 1.8, w * 0.35, d * 0.6, 0.9, GLASS, { top: '#e8ece9' }); wins(L, 'L', x + 0.3, y + d * 0.55, 1.8, w * 0.35, { v: 0.1, h: 0.65, step: 0.35, w: 0.3, frame: '#eef2f2', allLit: true }); }
    crestOnFace(L, 'L', x, y + d, 0, w * 0.27, 1.25, 0.42);
    face(L.b, 'L', x, y + d, 0, f => ftext(f, lvl === 3 ? 'TALENT CENTRE' : 'ELITE TALENT CAMPUS', w * 0.27, 0.12, 0.09, '#3a3d42'));
  }
}
function bShop(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal;
  if (lvl <= 1) {
    box(L, x + 0.2, y + 0.2, 0, w - 0.4, d - 0.4, 0.42, '#c8a272'); planks(L, 'L', x + 0.2, y + d - 0.2, 0, w - 0.4, 0.42, 0.1);
    for (const [px, py] of [[x + 0.2, y + 0.2], [x + w - 0.26, y + 0.2], [x + 0.2, y + d - 0.26], [x + w - 0.26, y + d - 0.26]]) box(L, px, py, 0.42, 0.06, 0.06, 0.4, '#8a6240', { noShadow: true });
    stripedRoof(L, x + 0.1, y + 0.1, 0.82, w - 0.2, d - 0.2, P.p, P.s);
    shirts(L, x + 0.2, y + d - 0.2, 0.45, w - 0.4, 2);
  } else if (lvl === 2) {
    box(L, x + 0.1, y + 0.1, 0, w - 0.2, d - 0.2, 0.85, P.p); wins(L, 'L', x + 0.1, y + d - 0.1, 0, w - 0.2, { n: 1, v: 0.2, h: 0.45, w: (w - 0.2) * 0.7, frame: P.s, mull: false });
    shirts(L, x + 0.1, y + d - 0.1, 0.25, w - 0.2, 2); box(L, x, y, 0.85, w, d, 0.1, P.s, { noShadow: true });
    face(L.b, 'L', x, y + d, 0.85, f => ftext(f, 'CLUB SHOP', w / 2, 0.05, 0.08, P.p));
  } else if (lvl === 3) {
    box(L, x, y, 0, w, d, 1.2, '#f2ece2'); wins(L, 'L', x, y + d, 0, w, { n: 3, v: 0.08, h: 0.7, w: (w / 3) * 0.86, frame: '#33373c', allLit: true }); wins(L, 'R', x + w, y + d, 0, d, { n: 2, v: 0.08, h: 0.7, frame: '#33373c', allLit: true });
    shirts(L, x, y + d, 0.15, w, 5); box(L, x - 0.05, y - 0.05, 1.2, w + 0.1, d + 0.1, 0.22, P.p, { noShadow: true });
    face(L.b, 'L', x - 0.05, y + d + 0.05, 1.2, f => ftext(f, 'CLUB STORE', (w + 0.1) / 2, 0.11, 0.14, P.s));
    awning(L, 'L', x, y + d, 0.85, 0.1, w - 0.2, P.p, '#fff8ea');
  } else {
    box(L, x, y, 0, w, d, 1.9, '#2f3236'); wins(L, 'L', x, y + d, 0, w, { n: 4, v: 0.08, h: 0.8, w: (w / 4) * 0.9, frame: '#1f2124', allLit: true, glass1: '#d6e8ec' }); wins(L, 'R', x + w, y + d, 0, d, { n: 3, v: 0.08, h: 0.8, frame: '#1f2124', allLit: true });
    shirts(L, x, y + d, 0.12, w, 7);
    face(L.b, 'L', x, y + d, 0, f => { f.fillStyle = P.p; f.fillRect(0, 1.0, w, 0.8); ftext(f, 'MEGASTORE', w / 2, 1.42, 0.3, P.s); f.fillStyle = P.s; f.fillRect(0, 0.98, w, 0.04); });
    if (L.e) face(L.e, 'L', x, y + d, 0, f => { f.fillStyle = shade(P.p, 1.1, 0.7); f.fillRect(0, 1.0, w, 0.8); ftext(f, 'MEGASTORE', w / 2, 1.42, 0.3, '#fff'); });
    face(L.b, 'R', x + w, y + d, 0, f => { f.save(); f.translate(d / 2, 1.35); f.scale(1, -1); shirtShape(f, 0, 0, 0.55, P.p, P.s); f.restore(); });
  }
}
function shirtShape(g, cx, cy, s, c1, c2) { g.fillStyle = c1; g.beginPath(); g.moveTo(cx - s * 0.25, cy - s * 0.4); g.lineTo(cx - s * 0.5, cy - s * 0.2); g.lineTo(cx - s * 0.38, cy - s * 0.02); g.lineTo(cx - s * 0.3, cy - s * 0.1); g.lineTo(cx - s * 0.3, cy + s * 0.42); g.lineTo(cx + s * 0.3, cy + s * 0.42); g.lineTo(cx + s * 0.3, cy - s * 0.1); g.lineTo(cx + s * 0.38, cy - s * 0.02); g.lineTo(cx + s * 0.5, cy - s * 0.2); g.lineTo(cx + s * 0.25, cy - s * 0.4); g.quadraticCurveTo(cx, cy - s * 0.25, cx - s * 0.25, cy - s * 0.4); g.fill(); g.fillStyle = c2; g.fillRect(cx - s * 0.3, cy - s * 0.02, s * 0.6, s * 0.1); }
function shirts(L, ox, oy, oz, len, n) { face(L.b, 'L', ox, oy, oz, f => { for (let i = 0; i < n; i++) { f.save(); f.translate(((i + 0.5) * len) / n, 0.2); f.scale(1, -1); shirtShape(f, 0, 0, 0.26, i % 2 ? L.pal.s : L.pal.p, i % 2 ? L.pal.p : L.pal.s); f.restore(); } }); }
function stripedRoof(L, x, y, z, w, d, c1, c2) {
  const g = L.b, n = Math.max(4, Math.round(w / 0.18)), xm = y + d / 2;
  for (let i = 0; i < n; i++) { const x0 = x + (i * w) / n, x1 = x + ((i + 1) * w) / n; poly(g, [pt(x0, y, z), pt(x1, y, z), pt(x1, xm, z + 0.25), pt(x0, xm, z + 0.25)]); g.fillStyle = shade(i % 2 ? c2 : c1, 0.8); g.fill(); poly(g, [pt(x0, y + d, z), pt(x1, y + d, z), pt(x1, xm, z + 0.25), pt(x0, xm, z + 0.25)]); g.fillStyle = shade(i % 2 ? c2 : c1, 1.05); g.fill(); }
  face(g, 'L', x, y + d, z, f => { for (let i = 0; i < n; i++) { f.fillStyle = i % 2 ? c2 : c1; f.beginPath(); f.arc(((i + 0.5) * w) / n, 0, w / n / 2, Math.PI, 0); f.fill(); } });
  poly(g, [pt(x + w, y, z), pt(x + w, y + d, z), pt(x + w, xm, z + 0.25)]); g.fillStyle = shade(c1, 0.6); g.fill();
  if (L.e) { poly(L.e, hull([pt(x, y, z), pt(x + w, y, z), pt(x + w, y + d, z), pt(x, y + d, z), pt(x, xm, z + 0.25), pt(x + w, xm, z + 0.25)])); L.e.fillStyle = '#000'; L.e.fill(); }
}
function bFood(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal;
  if (lvl <= 1) {
    box(L, x + 0.2, y + 0.3, 0.12, w - 0.4, d - 0.6, 0.38, '#f3e4c4', { left: '#e9734a' }); face(L.b, 'L', x + 0.2, y + d - 0.3, 0.12, f => ftext(f, 'HOT FOOD', (w - 0.4) / 2, 0.2, 0.09, '#fff6e0'));
    for (const cx of [x + 0.35, x + w - 0.35]) { const [sx, sy] = pt(cx, y + d - 0.3, 0.1); L.b.fillStyle = '#3a2e28'; L.b.beginPath(); L.b.arc(sx, sy, 2.6, 0, 7); L.b.fill(); }
    umbrella(L, x + w / 2, y + d / 2, P.p); L.steam && L.steam.push([x + w / 2, y + d / 2, 0.6]);
  } else if (lvl === 2) {
    for (let i = 0; i < 3; i++) { const sx = x + i * (w / 3) + 0.08, sw = w / 3 - 0.16; box(L, sx, y + 0.3, 0, sw, d - 0.6, 0.45, '#cfa678'); stripedRoof(L, sx - 0.05, y + 0.25, 0.85, sw + 0.1, d - 0.5, i === 1 ? P.s : P.p, i === 1 ? P.p : '#fff6e6'); for (const [px, py] of [[sx, y + d - 0.36], [sx + sw - 0.05, y + d - 0.36]]) box(L, px, py, 0.45, 0.05, 0.05, 0.4, '#7a5538', { noShadow: true }); }
    L.steam && L.steam.push([x + w / 2, y + d / 2, 1.1]);
  } else if (lvl === 3) {
    box(L, x, y, 0, w * 0.55, d * 0.7, 0.9, '#f0e2c4'); wins(L, 'L', x, y + d * 0.7, 0, w * 0.55, { n: 2, v: 0.12, h: 0.5, frame: '#5b4636', allLit: true }); gable(L, x, y, 0.9, w * 0.55, d * 0.7, 0.45, P.p, { wall: '#f0e2c4' });
    paving(L, x + w * 0.58, y, w * 0.42, d); for (let i = 0; i < 4; i++) umbrella(L, x + w * 0.66 + (i % 2) * w * 0.2, y + 0.5 + Math.floor(i / 2) * d * 0.45, i % 2 ? P.p : P.s);
    face(L.b, 'L', x, y + d * 0.7, 0, f => ftext(f, 'FOOD COURT', w * 0.275, 0.78, 0.1, '#5a3a24')); L.steam && L.steam.push([x + w * 0.4, y + 0.4, 1.4]);
  } else {
    box(L, x, y, 0, w, d, 1.2, '#efe6d7'); wins(L, 'L', x, y + d, 0, w, { n: 4, v: 0.1, h: 0.85, w: (w / 4) * 0.8, frame: '#463a30', allLit: true }); wins(L, 'R', x + w, y + d, 0, d, { n: 4, v: 0.1, h: 0.85, frame: '#463a30', allLit: true });
    for (let i = 0; i < 3; i++) gableY(L, x + (i * w) / 3, y, 1.2, w / 3, d, 0.45, i % 2 ? P.p : '#5a5f66', { ov: 0.02, wall: '#efe6d7' });
    face(L.b, 'L', x, y + d, 0, f => { f.fillStyle = '#3a3330'; f.fillRect(w * 0.2, 1.0, w * 0.6, 0.16); ftext(f, 'FOOD HALL', w / 2, 1.08, 0.11, '#ffe4a6'); }); L.steam && L.steam.push([x + w * 0.5, y + 0.5, 1.8]);
  }
}
function bParking(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal, r = L.r;
  const nCars = L.match ? 0.92 : 0.28;
  if (lvl <= 3) {
    flat(L, x, y, w, d, pat(L.b, lvl === 1 ? 'gravel' : 'asphalt', 0.45));
    const bays = []; const bw = 0.55, rows = d > 3.8 ? 2 : 1;
    if (lvl >= 2) face(L.b, 'T', x, y, 0, f => { f.strokeStyle = 'rgba(255,255,240,0.8)'; f.lineWidth = 0.035; for (let row = 0; row < rows; row++) { const y0 = row ? d - 1.1 : 0.15; for (let u = 0.2; u < w - 0.2; u += bw) { f.beginPath(); f.moveTo(u, y0); f.lineTo(u, y0 + 0.95); f.stroke(); } } });
    for (let row = 0; row < rows; row++) for (let u = 0.25; u < w - 0.5; u += bw) bays.push([x + u + 0.06, y + (row ? d - 1.05 : 0.2)]);
    if (lvl === 1) { for (const [i, p] of bays.entries()) if (r() < nCars) car(L, x + 0.3 + (i % 4) * 0.95, y + 0.3 + Math.floor(i / 4) * 0.62, 'x', CARCOL[(r() * CARCOL.length) | 0]); }
    else for (const [bx, by] of bays) if (r() < nCars) car(L, bx, by, 'y', CARCOL[(r() * CARCOL.length) | 0]);
    if (lvl >= 3) for (let u = 0.6; u < w; u += 2.4) lamp(L, x + u, y + d / 2, 1.3);
    if (lvl === 1) fenceLine(L, x, y, x + w, y, '#a98a62', 0.18);
  } else {
    // multi-storey
    for (let lv = 0; lv < 3; lv++) {
      const z = lv * 0.62; box(L, x, y, z, w, d, 0.1, CONCRETE, { top: lv === 2 ? '#7b7877' : CONCRETE, noShadow: lv > 0 });
      for (let u = 0.2; u < w; u += 1.2) box(L, x + u, y + d - 0.12, z + 0.1, 0.1, 0.1, 0.52, '#bdb4a6', { noShadow: true });
      face(L.b, 'L', x, y + d, z + 0.1, f => { for (let u = 0.35; u < w - 0.6; u += 0.6) if (r() < nCars + 0.1) { const c = CARCOL[(r() * CARCOL.length) | 0]; f.fillStyle = shade(c, 0.8); f.fillRect(u, 0.02, 0.42, 0.16); f.fillStyle = '#5c6e78'; f.fillRect(u + 0.08, 0.18, 0.26, 0.1); } });
      face(L.b, 'L', x, y + d, z + 0.1, f => { f.fillStyle = 'rgba(20,15,10,0.45)'; f.fillRect(0, 0.3, w, 0.22); });
    }
    box(L, x, y, 1.86, w, d, 0.1, CONCRETE, { top: '#77736f', noShadow: true });
    for (const [bx, by] of [[0.4, 0.3], [1.3, 0.3], [2.2, 0.3], [0.4, 1.3]]) if (r() < nCars) car(L, x + bx, y + by, 'y', CARCOL[(r() * CARCOL.length) | 0]);
    box(L, x + w - 0.8, y, 0, 0.8, d, 2.5, P.p, { shadow: true }); face(L.b, 'L', x + w - 0.8, y + d, 0, f => { ftext(f, 'P', 0.4, 1.9, 0.5, P.s); });
    if (L.e) face(L.e, 'L', x + w - 0.8, y + d, 0, f => ftext(f, 'P', 0.4, 1.9, 0.5, '#fff6d0'));
    L.sh.push({ t: 'b', x, y, w, d, h: 1.95 });
    for (let u = 0.5; u < w; u += 1.8) lamp(L, x + u, y + d + 0.2, 1);
  }
}
const CARCOL = ['#c74a3a', '#3e6ea8', '#e8e2d4', '#2f3134', '#9aa3a8', '#e0b443', '#5d8a5a', '#6f4a7a', '#d9d2c6'];
function bTraining(L, e) {
  let { x, y, w, d, lvl } = e; const P = L.pal;
  if (lvl <= 1) {
    face(L.b, 'T', x, y, 0, f => { f.strokeStyle = 'rgba(255,255,255,0.55)'; f.lineWidth = 0.04; f.strokeRect(0.2, 0.2, w - 0.4, d - 0.4); });
    goal(L, x + 0.3, y + d / 2, 'y', 0.5, 0.2); goal(L, x + w - 0.3, y + d / 2, 'y', 0.5, 0.2); cones(L, x + 0.4, y + 0.4, w - 0.8, d - 0.8, 10);
    L.pitches && L.pitches.push({ x, y, w, d, mode: 'kids' }); dressTraining(L, e, 0);
    return;
  }
  const pitches = [], strip = Math.min(0.6, d * 0.14); y += strip; d -= strip;
  if (lvl === 2) pitches.push([x, y, w, d]);
  else if (lvl === 3) { const pw = (w - 0.4) / 2; pitches.push([x, y, pw, d], [x + pw + 0.4, y, pw, d]); }
  else {
    // level 4: a campus grid. e.count (real number of training pitches from the engine) adds columns; max 8 drawn.
    const n = Math.min(8, Math.max(4, e.count || 4)), cols = n <= 4 ? 2 : n <= 6 ? 3 : 4, rows = 2, gp = 0.4;
    const pw = (w - gp * (cols - 1)) / cols, pd = (d - gp) / rows;
    for (let i = 0; i < n; i++) { const c = i % cols, r = (i / cols) | 0; pitches.push([x + c * (pw + gp), y + r * (pd + gp), pw, pd]); }
    for (let c = 1; c < cols; c++) paving(L, x + c * (pw + gp) - gp, y, gp, d, '#d8cbb3'); paving(L, x, y + pd, w, gp, '#d8cbb3');
    if ((e.count || 0) > 8) signBoard(L, x + w - 0.7, y + d + 0.1, `${e.count} PITCHES`, P.p, P.s);
  }
  pitches.forEach(([px, py, pw, pd], i) => {
    pitchSurface(L, px, py, pw, pd, lvl, { cones: 6, turf: lvl === 4 && i === 3 });
    L.pitches && L.pitches.push({ x: px, y: py, w: pw, d: pd, mode: 'train', i });
    if (L.sprinklers && i % 2 === 0) L.sprinklers.push([px + pw * 0.5, py + pd * 0.5]);
  });
  if (lvl >= 3) { fenceLine(L, x - 0.15, e.y - 0.15, x + w + 0.15, e.y - 0.15, '#4a6a52', 0.45); fenceLine(L, x - 0.15, e.y - 0.15, x - 0.15, y + d + 0.15, '#4a6a52', 0.45); }
  if (lvl >= 3) for (const [px, py, pw] of pitches.slice(0, 2)) { for (const [mx, my] of [[px, py], [px + pw, py]]) mast(L, mx, my, 2.4, 0.5); }
  dressTraining(L, e, strip);
}
/** Floodlight mast. */
function mast(L, x, y, h, s = 1, aim) {
  const g = L.b, a = pt(x, y, 0), b = pt(x, y, h);
  g.strokeStyle = '#9b9a98'; g.lineWidth = 2.2 * s; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.strokeStyle = '#d6d3cd'; g.lineWidth = 0.8 * s; g.beginPath(); g.moveTo(a[0] - 0.5, a[1]); g.lineTo(b[0] - 0.5, b[1]); g.stroke();
  const hw = 7 * s, hh = 5 * s; g.fillStyle = '#4a4a4c'; g.fillRect(b[0] - hw, b[1] - hh, hw * 2, hh * 1.4); g.fillStyle = '#f7f3e3'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(b[0] - hw + 1 + i * (hw * 2 - 2) / 3, b[1] - hh + 1 + j * hh * 0.65, (hw * 2 - 4) / 3, hh * 0.5);
  if (L.e) { L.e.fillStyle = '#fffbe8'; L.e.fillRect(b[0] - hw, b[1] - hh, hw * 2, hh * 1.4); const gr = L.e.createRadialGradient(b[0], b[1], 0, b[0], b[1], 30 * s); gr.addColorStop(0, 'rgba(255,250,225,0.9)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); L.e.fillStyle = gr; L.e.fillRect(b[0] - 30 * s, b[1] - 30 * s, 60 * s, 60 * s); }
  L.sh.push({ t: 'e', x, y, r: 0.1, h: h * 0.9 });
  L.masts && L.masts.push({ x, y, z: h, aim });
}

/* ---------------- stadium pieces */
function stand(L, e) {
  const { x, y, w, d, side, n, roof, lvl } = e, P = L.pal, th = 0.3, h0 = 0.22;
  const wood = lvl <= 1, seat = wood ? '#a97b4f' : P.p, seat2 = wood ? '#8a6240' : (lum(P.p) > 0.6 ? mix(P.p, '#000000', 0.15) : P.s);
  const gold = L.giant && lvl >= 3;
  const parts = [];
  for (let i = 0; i < n; i++) {
    const hh = h0 + (n - i) * th; let r;
    if (side === 'N') { const dt = d / n; r = [x, y + i * dt, w, dt]; }
    if (side === 'S') { const dt = d / n; r = [x, y + d - (i + 1) * dt, w, dt]; }
    if (side === 'W') { const dt = w / n; r = [x + i * dt, y, dt, d]; }
    if (side === 'E') { const dt = w / n; r = [x + w - (i + 1) * dt, y, dt, d]; }
    if (side === 'C') { const k = (n - i) / n; r = [x + w * (1 - k), y + d * (1 - k), w * k, d * k]; }
    parts.push({ r, hh, i, k: r[0] + r[2] / 2 + r[1] + r[3] / 2 });
  }
  const wallH = h0 + n * th + (lvl >= 3 ? 0.55 : 0.3), clad = lvl >= 3 ? mix(P.p, '#3a2a22', 0.18) : '#d9cfbe';
  let wall = null;
  if (!wood) {
    if (side === 'N') wall = [x, y - 0.22, w, 0.22]; if (side === 'W') wall = [x - 0.22, y, 0.22, d];
    if (side === 'S') wall = [x, y + d, w, 0.22]; if (side === 'E') wall = [x + w, y, 0.22, d];
    if (wall) parts.push({ wall: true, r: wall, k: wall[0] + wall[2] / 2 + wall[1] + wall[3] / 2 });
  }
  parts.sort((a, b) => a.k - b.k);
  for (const p of parts) {
    const [px, py, pw, pd] = p.r;
    if (p.wall) {
      box(L, px, py, 0, pw, pd, wallH, clad, { top: '#e8e2d6' });
      if (side === 'S' || side === 'E') facade(L, side, px, py, pw, pd, wallH);
      else if (lvl >= 2) { const k = side === 'N' ? 'L' : 'R', ox = side === 'N' ? px : px + pw, oy = side === 'N' ? py + pd : py + pd, len = side === 'N' ? pw : pd; face(L.b, k, ox, oy, 0, f => { f.fillStyle = gold ? '#d6aa3e' : P.s; f.fillRect(0, wallH - 0.3, len, 0.04); ftext(f, CLUB.short, len / 2, wallH - 0.16, 0.2, gold ? '#f3d27a' : P.s); }); }
      continue;
    }
    box(L, px, py, 0, pw, pd, p.hh, wood ? '#9a7048' : CONCRETE, { top: p.i % 2 ? seat2 : seat });
    // seat-row lines on the tier tread
    face(L.b, 'T', px, py, p.hh, f => { f.strokeStyle = 'rgba(30,15,10,0.25)'; f.lineWidth = 0.03; if (side === 'N' || side === 'S') { for (let v = 0.12; v < pd; v += 0.16) { f.beginPath(); f.moveTo(0, v); f.lineTo(pw, v); f.stroke(); } } else if (side !== 'C') { for (let u = 0.12; u < pw; u += 0.16) { f.beginPath(); f.moveTo(u, 0); f.lineTo(u, pd); f.stroke(); } } });
    crowdOn(L, side, px, py, pw, pd, p.hh, e);
  }
  if (roof) {
    const zr = h0 + n * th + 0.75; let rr;
    if (side === 'N') rr = [x - 0.15, y - 0.3, w + 0.3, d * 0.58 + 0.3]; else if (side === 'W') rr = [x - 0.3, y - 0.15, w * 0.58 + 0.3, d + 0.3]; else if (side === 'C') rr = [x - 0.3, y - 0.3, w * 0.6, d * 0.6];
    if (rr) {
      const postsAt = side === 'N' ? (u => [rr[0] + u, rr[1] + rr[3] - 0.1]) : (u => [rr[0] + rr[2] - 0.1, rr[1] + u]); const len = side === 'N' ? rr[2] : rr[3];
      if (side !== 'C') for (let u = 0.3; u < len; u += 2.6) { const [px, py] = postsAt(u); box(L, px, py, 0, 0.06, 0.06, zr, '#d8d2c8', { noShadow: true }); }
      const fas = gold ? '#d9ad44' : P.p;
      box(L, rr[0], rr[1], zr, rr[2], rr[3], 0.12, '#dcd8d0', { left: fas, right: fas, top: L.snow ? '#f4f7f8' : '#d6d3cc', shadow: true });
      face(L.b, 'T', rr[0], rr[1], zr + 0.12, f => { f.strokeStyle = 'rgba(80,80,90,0.2)'; f.lineWidth = 0.03; if (side === 'N') for (let u = 0.4; u < rr[2]; u += 0.4) { f.beginPath(); f.moveTo(u, 0); f.lineTo(u, rr[3]); f.stroke(); } else for (let v = 0.4; v < rr[3]; v += 0.4) { f.beginPath(); f.moveTo(0, v); f.lineTo(rr[2], v); f.stroke(); } });
      if (lvl >= 4 && L.e) { const k = side === 'W' ? 'R' : 'L', ox = side === 'W' ? rr[0] + rr[2] : rr[0], oy = rr[1] + rr[3]; face(L.e, k, ox, oy, zr, f => { f.fillStyle = '#fffbe6'; f.fillRect(0, 0, side === 'W' ? rr[3] : rr[2], 0.05); }); }
      if (lvl >= 4) L.roofLights && L.roofLights.push({ side, rr, z: zr });
      if (side === 'N' && lvl >= 3) face(L.b, 'L', rr[0], rr[1] + rr[3], zr, f => { ftext(f, CLUB.short + ' FOOTBALL CLUB', rr[2] / 2, 0.06, 0.09, P.s); });
    }
  }
}
function facade(L, side, px, py, pw, pd, h) {
  const P = L.pal, k = side === 'S' ? 'L' : 'R', ox = side === 'S' ? px : px + pw, oy = py + pd, len = side === 'S' ? pw : pd;
  face(L.b, k, ox, oy, 0, f => {
    f.fillStyle = 'rgba(255,255,255,0.07)'; for (let u = 0.15; u < len; u += 0.3) f.fillRect(u, 0, 0.12, h);
    f.fillStyle = L.giant ? '#d6aa3e' : P.s; f.fillRect(0, h - 0.12, len, 0.05);
    for (let u = 1.2; u < len - 0.8; u += 2.6) { f.fillStyle = '#2d2622'; f.fillRect(u, 0, 0.42, 0.34); f.fillStyle = P.s; f.fillRect(u - 0.05, 0.34, 0.52, 0.05); ftext(f, String.fromCharCode(65 + ((u / 2.6) | 0)), u + 0.21, 0.48, 0.1, P.s); }
    if (len > 5) { ftext(f, CLUB.short, len * 0.3, h * 0.55, Math.min(0.24, h * 0.35), P.s); }
  });
  if (len > 5) crestOnFace(L, k, ox, oy, 0, len * 0.7, h * 0.52, Math.min(0.6, h * 0.8));
  if (L.e) face(L.e, k, ox, oy, 0, f => { for (let u = 1.2; u < len - 0.8; u += 2.6) { f.fillStyle = '#ffcf7e'; f.fillRect(u, 0, 0.42, 0.34); } });
}
function crowdOn(L, side, px, py, pw, pd, z, e) {
  const g = L.b, fill = L.match ? L.fill : 0.035, P = L.pal;
  const along = side === 'N' || side === 'S' || side === 'C' ? pw : pd, across = side === 'N' || side === 'S' || side === 'C' ? pd : pw;
  const rows = Math.max(1, Math.floor(across / 0.2)), step = 0.15;
  const away = L.awayCol;
  for (let rI = 0; rI < rows; rI++) for (let u = step / 2; u < along; u += step) {
    if (L.r() > fill) continue;
    const v = (rI + 0.5) * (across / rows) + (L.r() - 0.5) * 0.04;
    const wx = side === 'N' || side === 'S' || side === 'C' ? px + u : px + v, wy = side === 'N' || side === 'S' || side === 'C' ? py + v : py + u;
    const [sx, sy] = pt(wx, wy, z);
    const awayEnd = side === 'E' && L.match;
    const q = L.r(), c = awayEnd ? (q < 0.7 ? away : CLOTHES[(L.r() * 8) | 0]) : q < (L.community ? 0.4 : 0.55) ? P.p : q < 0.72 ? P.s : CLOTHES[(L.r() * 8) | 0];
    g.fillStyle = c; g.fillRect(sx - 1.3, sy - 3.3, 2.6, 3.1); g.fillStyle = SKIN[(L.r() * 6) | 0]; g.beginPath(); g.arc(sx, sy - 4.3, 1.05, 0, 7); g.fill();
    if (L.crowd && L.match) L.crowd.push([sx, sy - 3, c === P.p ? 1 : 0]);
  }
}
function boards(L, e) {
  const { x, y, w, d } = e, P = L.pal, g = L.b, axis = w > d ? 'x' : 'y';
  box(L, x, y, 0, w, d, 0.14, '#2a2c30', { noShadow: true, top: '#3a3c40' });
  const k = axis === 'x' ? 'L' : 'R', ox = axis === 'x' ? x : x + w, oy = y + d, len = axis === 'x' ? w : d;
  const draw = (f, glow) => { for (let u = 0, i = 0; u < len; u += 1.3, i++) { f.fillStyle = i % 2 ? P.p : (glow ? '#e8f0ff' : '#f2efe6'); f.fillRect(u + 0.03, 0.02, 1.24, 0.1); f.fillStyle = i % 2 ? P.s : P.p; f.fillRect(u + 0.25, 0.05, 0.6, 0.04); } };
  face(g, k, ox, oy, 0, f => draw(f, false)); if (L.e) face(L.e, k, ox, oy, 0, f => { f.globalAlpha = 0.85; draw(f, true); });
}
function dugout(L, x, y, axis) { const w = axis === 'x' ? 0.9 : 0.35, d = axis === 'x' ? 0.35 : 0.9; box(L, x, y, 0, w, d, 0.32, '#e6e2da', { left: '#9fb8c4', top: L.pal.p }); }
function railing(L, e) { const { x, y, w, d } = e; fenceLine(L, x, y, x + w, y); fenceLine(L, x, y, x, y + d); fenceLine(L, x + w, y, x + w, y + d); fenceLine(L, x, y + d, x + w, y + d); }
function screenBig(L, e) {
  const { x, y, w, d } = e, P = L.pal; box(L, x + w / 2 - 0.05, y + d / 2 - 0.05, 0, 0.1, 0.1, 1.6, '#555', { shadow: true });
  box(L, x, y + d / 2 - 0.1, 1.6, w, 0.2, 1.0, '#1f2124', { noShadow: true });
  const draw = f => { f.fillStyle = '#18304a'; f.fillRect(0.06, 0.06, w - 0.12, 0.88); f.fillStyle = P.p; f.fillRect(0.06, 0.06, w - 0.12, 0.2); ftext(f, CLUB.abbr + ' 2 – 1 RVL', w / 2, 0.6, 0.22, '#ffffff'); ftext(f, "67'", w / 2, 0.16, 0.12, P.s); };
  face(L.b, 'L', x, y + d / 2 + 0.1, 1.6, draw); if (L.e) face(L.e, 'L', x, y + d / 2 + 0.1, 1.6, f => { f.globalAlpha = 0.8; draw(f); });
}
function plaza(L, e) {
  const { x, y, w, d } = e, P = L.pal; paving(L, x, y, w, d, '#d8cbb3', 0.45);
  face(L.b, 'T', x, y, 0, f => { f.fillStyle = shade(P.p, 1.0, 0.35); f.beginPath(); f.ellipse(w / 2, d / 2, d * 0.42, d * 0.42, 0, 0, 7); f.fill(); f.strokeStyle = P.s; f.lineWidth = 0.06; f.stroke(); });
  // fountain + statue
  const cx = x + w / 2, cy = y + d / 2; box(L, cx - 0.6, cy - 0.6, 0, 1.2, 1.2, 0.18, '#d9d0bf', { top: '#7fb6c8' });
  box(L, cx - 0.18, cy - 0.18, 0.18, 0.36, 0.36, 0.45, '#c9bfae'); statue(L, cx, cy, 0.63, L.giant ? '#d9ad44' : '#8d8a84');
  L.fountain && L.fountain.push([cx, cy, 0.2]);
  for (let u = 1; u < w; u += 2.5) { umbrella(L, x + u, y + d - 0.5, (u | 0) % 2 ? P.p : P.s); }
  for (let u = 0.6; u < w; u += 1.6) { lamp(L, x + u, y + 0.2, 1.1); }
  for (let u = 1.6; u < w - 1; u += 3.6) flagPole(L, x + u, y + d - 0.1, 2.0);
}
function statue(L, x, y, z, col) { const g = L.b, [sx, sy] = pt(x, y, z); g.fillStyle = col; g.fillRect(sx - 2.2, sy - 9, 4.4, 9); g.beginPath(); g.arc(sx, sy - 11, 2.2, 0, 7); g.fill(); g.fillRect(sx + 1.5, sy - 13, 1.6, 6); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(sx - 2.2, sy - 9, 1.4, 9); }
function bOffices(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal, names = e.names || ['SCOUTING', 'FINANCE', 'MARKETING'];
  if (lvl <= 2) { // portakabin office: ribbed prefab on blocks, steps, AC unit, name board
    const bx = x + 0.1, by = y + 0.1, bw = w - 0.2, bd = d - 0.35;
    for (const u of [0.15, bw - 0.35]) box(L, bx + u, by + 0.1, 0, 0.2, bd - 0.2, 0.08, '#9b958c', { noShadow: true });
    box(L, bx, by, 0.08, bw, bd, 0.72, '#e7e2d6', { top: '#cfcac0' }); ribs(L, 'L', bx, by + bd, 0.08, bw, 0.72, 0.11, 'rgba(0,0,0,0.08)'); ribs(L, 'R', bx + bw, by + bd, 0.08, bd, 0.72, 0.11, 'rgba(0,0,0,0.1)');
    face(L.b, 'L', bx, by + bd, 0.08, f => { f.fillStyle = P.p; f.fillRect(0, 0.6, bw, 0.12); f.fillRect(0, 0, bw, 0.05); });
    wins(L, 'L', bx, by + bd, 0.08, bw * 0.55, { n: 2, v: 0.22, h: 0.3, w: 0.42, frame: '#f8f6f0' }); wins(L, 'R', bx + bw, by + bd, 0.08, bd, { n: 1, v: 0.22, h: 0.3, w: 0.36, frame: '#f8f6f0' });
    door(L, 'L', bx, by + bd, 0.08, bw * 0.7, 0.26, 0.5, '#6d7580');
    box(L, bx + bw * 0.68, by + bd, 0, 0.36, 0.22, 0.08, '#8f8a82', { noShadow: true }); box(L, bx + bw * 0.68, by + bd + 0.1, 0, 0.36, 0.12, 0.04, '#a8a39a', { noShadow: true });
    box(L, bx + bw - 0.45, by + 0.15, 0.8, 0.3, 0.22, 0.14, '#b9b6b0', { noShadow: true });
    face(L.b, 'L', bx, by + bd, 0.08, f => ftext(f, names[0] || 'OFFICE', bw * 0.5, 0.66, 0.075, P.s));
    box(L, x + w - 0.12, y + d - 0.2, 0, 0.05, 0.05, 0.5, '#6b4a32', { noShadow: true });
    return;
  }
  const n = names.length, bw = (w - (n - 1) * 0.3) / n;
  names.forEach((nm, i) => {
    const bx = x + i * (bw + 0.3), h = lvl >= 4 ? 1.6 + (i % 2) * 0.5 : 1.2 + (i % 2) * 0.3, col = [BRICK, '#e8dcc4', '#d3c3a8'][i % 3];
    box(L, bx, y, 0, bw, d, h, col); if (col === BRICK) bricks(L, 'L', bx, y + d, 0, bw, h);
    for (let r = 0; r < Math.floor(h / 0.5); r++) wins(L, 'L', bx, y + d, 0, bw, { v: 0.15 + r * 0.5, h: 0.3, step: 0.45 });
    wins(L, 'R', bx + bw, y + d, 0, d, { v: 0.6, h: 0.3, step: 0.5 });
    box(L, bx - 0.04, y - 0.04, h, bw + 0.08, d + 0.08, 0.08, '#cfc9c0', { noShadow: true }); box(L, bx + bw * 0.25, y + d * 0.3, h + 0.08, bw * 0.3, d * 0.35, 0.18, '#a9a7a3', { noShadow: true }); box(L, bx + bw * 0.65, y + d * 0.25, h + 0.08, 0.25, 0.25, 0.3, '#8d8a86', { noShadow: true });
    face(L.b, 'L', bx, y + d, 0, f => { f.fillStyle = P.p; f.fillRect(0.1, 0.02, bw - 0.2, 0.1); ftext(f, nm, bw / 2, 0.07, 0.065, P.s); });
  });
}
function bHQ(L, e) {
  const { x, y, w, d } = e, P = L.pal;
  box(L, x, y, 0, w, d, 1.0, STONE); wins(L, 'L', x, y + d, 0, w, { v: 0.1, h: 0.7, step: 0.6, frame: '#2f3338', allLit: true });
  const tx = x + 0.3, ty = y + 0.3, tw = w - 0.6, td = d - 0.6;
  box(L, tx, ty, 1.0, tw, td, 4.6, '#7fa2b0', { top: '#d9dedd', shadow: true });
  for (let i = 0; i < 8; i++) { wins(L, 'L', tx, ty + td, 1.0 + i * 0.57, tw, { v: 0.05, h: 0.45, step: 0.28, w: 0.25, frame: '#e9eef0', glass0: '#35505e', glass1: '#a9ced8', mull: false, sill: false }); wins(L, 'R', tx + tw, ty + td, 1.0 + i * 0.57, td, { v: 0.05, h: 0.45, step: 0.28, w: 0.25, frame: '#e9eef0', glass0: '#35505e', glass1: '#a9ced8', mull: false, sill: false }); }
  box(L, tx - 0.05, ty - 0.05, 5.6, tw + 0.1, td + 0.1, 0.15, P.p, { noShadow: true });
  crestOnFace(L, 'L', tx, ty + td, 5.2, tw / 2, 0.15, 0.0001);
  face(L.b, 'L', tx, ty + td, 5.0, f => { f.fillStyle = P.p; f.fillRect(0.15, 0.08, tw - 0.3, 0.5); }); crestOnFace(L, 'L', tx, ty + td, 5.0, tw / 2, 0.33, 0.42);
  if (L.e) face(L.e, 'L', tx, ty + td, 5.0, f => { f.globalAlpha = 0.5; f.fillStyle = P.p; f.fillRect(0.15, 0.08, tw - 0.3, 0.5); });
  face(L.b, 'L', x, y + d, 0, f => ftext(f, 'HEADQUARTERS', w / 2, 0.9, 0.09, '#3a3d42'));
  flagPole(L, x + w / 2, y + d / 2, 6.8);
}
function bHall(L, e) {
  const { x, y, w, d } = e, P = L.pal, g = L.b;
  box(L, x, y, 0, w, d, 0.9, '#e6e1d8'); wins(L, 'L', x, y + d, 0, w, { v: 0.15, h: 0.55, step: 0.6, frame: '#3a3d42' });
  const N = 10; for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, h0 = Math.sin(t0 * Math.PI) * 1.2, h1 = Math.sin(t1 * Math.PI) * 1.2; poly(g, [pt(x + t0 * w, y, 0.9 + h0), pt(x + t1 * w, y, 0.9 + h1), pt(x + t1 * w, y + d, 0.9 + h1), pt(x + t0 * w, y + d, 0.9 + h0)]); g.fillStyle = shade(i % 2 ? '#d8dde0' : '#cfd5d9', 0.8 + 0.3 * Math.cos((t0 - 0.2) * 3.1)); g.fill(); }
  face(g, 'L', x, y + d, 0.9, f => { f.fillStyle = '#e6e1d8'; f.beginPath(); f.moveTo(0, 0); for (let i = 0; i <= 20; i++) f.lineTo((i / 20) * w, Math.sin((i / 20) * Math.PI) * 1.2); f.fill(); f.fillStyle = P.p; f.fillRect(w * 0.2, 0.25, w * 0.6, 0.3); ftext(f, 'PERFORMANCE CENTRE', w / 2, 0.4, 0.12, P.s); });
  if (L.e) { poly(L.e, hull([pt(x, y, 0), pt(x + w, y, 0), pt(x + w, y + d, 0), pt(x, y + d, 0), pt(x + w / 2, y, 2.1), pt(x + w / 2, y + d, 2.1)])); L.e.fillStyle = '#000'; L.e.fill(); }
  L.sh.push({ t: 'b', x, y, w, d, h: 1.8 });
}
function bTransport(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal;
  if (lvl <= 2) { box(L, x + 0.2, y + 0.1, 0, w - 0.4, 0.25, 0.55, '#9fbac4', { top: P.p }); face(L.b, 'L', x + 0.2, y + 0.35, 0, f => ftext(f, 'BUS', 0.25, 0.45, 0.08, '#fff')); bench(L, x + 0.4, y + 0.38); return; }
  paving(L, x, y, w, d, '#d8cbb3');
  if (lvl === 3) { face(L.b, 'T', x, y, 0, f => { f.strokeStyle = '#f1e9d2'; f.lineWidth = 0.04; for (let u = 0.4; u < w; u += 2.4) { f.strokeRect(u, 0.3, 2.2, 0.8); } }); box(L, x + 0.2, y + 1.3, 0, w - 0.4, 0.3, 0.6, '#a9c2cc', { top: P.p }); if (L.match) { bus(L, x + 0.45, y + 0.4, 'x', P.p, 1.9); bus(L, x + 2.85, y + 0.4, 'x', P.p, 1.9); } return; }
  box(L, x + 0.1, y + 0.2, 0, w - 0.2, d - 0.4, 0.1, '#cfc8bb');
  for (let u = 0.3; u < w; u += 1.6) box(L, x + u, y + d / 2, 0.1, 0.08, 0.08, 0.9, '#dad6cf', { noShadow: true });
  box(L, x - 0.1, y + 0.3, 1.0, w + 0.2, d - 0.6, 0.12, '#e9ecec', { left: P.p, right: P.p, shadow: true });
  face(L.b, 'L', x - 0.1, y + d - 0.3, 1.0, f => ftext(f, CLUB.short + ' · TRANSIT HUB', (w + 0.2) / 2, 0.06, 0.08, P.s));
  if (L.match) bus(L, x + 0.4, y + d - 0.1, 'x', P.p, 2.2);
}

/* ------------------------------------------------------------------ identity features */
function bFeature(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal, id = e.ident;
  if (id === 'talent') {
    const pw = w * 0.66; face(L.b, 'T', x, y, 0, f => { f.fillStyle = pat(f, 'turf', 1 / 40); f.fillRect(0, 0, pw, d); f.strokeStyle = '#f4f4ea'; f.lineWidth = 0.05; f.strokeRect(0.15, 0.15, pw - 0.3, d - 0.3); f.beginPath(); f.moveTo(pw / 2, 0.15); f.lineTo(pw / 2, d - 0.15); f.stroke(); });
    goal(L, x + 0.2, y + d / 2, 'y', 0.45, 0.2); goal(L, x + pw - 0.2, y + d / 2, 'y', 0.45, 0.2);
    fenceLine(L, x, y, x + pw, y, '#39553f', 0.4); fenceLine(L, x, y, x, y + d, '#39553f', 0.4); fenceLine(L, x + pw, y, x + pw, y + d, '#39553f', 0.4); fenceLine(L, x, y + d, x + pw, y + d, '#39553f', 0.4);
    L.pitches && L.pitches.push({ x, y, w: pw, d, mode: 'kids', bib: '#c8f04a' });
    const hx = x + pw + 0.25, hw = w - pw - 0.3; box(L, hx, y + 0.3, 0, hw, Math.min(1.6, d - 0.6), 0.8, '#eee3c9'); wins(L, 'L', hx, y + 0.3 + Math.min(1.6, d - 0.6), 0, hw, { n: 1, v: 0.3, h: 0.3 }); gableY(L, hx, y + 0.3, 0.8, hw, Math.min(1.6, d - 0.6), 0.45, '#6a7a52');
    const [sx, sy] = pt(hx + hw / 2, y + 0.6, 1.25); const g = L.b; g.fillStyle = '#f2f2f0'; g.beginPath(); g.ellipse(sx, sy, 4, 2.4, -0.5, 0, 7); g.fill(); g.strokeStyle = '#777'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 2, sy - 4); g.stroke();
    signBoard(L, x + pw + 0.2, y + d - 0.2, 'TALENT ID', '#c8f04a', '#24321c');
  } else if (id === 'academy') {
    const st = Math.min(3, 1 + Math.floor(lvl / 1.5)), bw = w * 0.62;
    box(L, x, y, 0, bw, d * 0.7, st * 0.6, '#c98f66'); bricks(L, 'L', x, y + d * 0.7, 0, bw, st * 0.6);
    for (let r = 0; r < st; r++) { wins(L, 'L', x, y + d * 0.7, 0, bw, { v: 0.15 + r * 0.6, h: 0.32, step: 0.42 }); wins(L, 'R', x + bw, y + d * 0.7, 0, d * 0.7, { v: 0.15 + r * 0.6, h: 0.32, step: 0.45 }); }
    gable(L, x, y, st * 0.6, bw, d * 0.7, 0.5, '#5d4c46', { wall: '#c98f66' });
    face(L.b, 'L', x, y + d * 0.7, 0, f => { f.fillStyle = P.p; f.fillRect(bw * 0.1, st * 0.6 - 0.22, bw * 0.8, 0.16); ftext(f, 'ACADEMY RESIDENCE', bw / 2, st * 0.6 - 0.14, 0.09, P.s); });
    const cx = x + bw + 0.3, cw = w - bw - 0.3; box(L, cx, y + 0.2, 0, cw, d * 0.5, 0.8, '#f1ebdf'); wins(L, 'L', cx, y + 0.2 + d * 0.5, 0, cw, { v: 0.2, h: 0.4, step: 0.5 }); box(L, cx, y + 0.2, 0.8, cw, d * 0.5, 0.08, P.p, { noShadow: true });
    paving(L, x, y + d * 0.75, w, d * 0.25); for (let u = 0.4; u < w; u += 1.2) bench(L, x + u, y + d * 0.82);
    for (let i = 0; i < 2; i++) flagPole(L, x + w - 0.2 - i * 0.5, y + d - 0.1, 1.7);
  } else if (id === 'community') {
    // allotments
    const aw = w * 0.45; face(L.b, 'T', x, y, 0, f => { for (let i = 0; i < 5; i++) { f.fillStyle = '#7a5236'; f.fillRect(0.1, 0.15 + i * (d * 0.5 / 5), aw - 0.2, d * 0.5 / 5 - 0.1); } });
    for (let i = 0; i < 5; i++) for (let u = 0.25; u < aw - 0.2; u += 0.3) { const [sx, sy] = pt(x + u, y + 0.2 + i * (d * 0.5 / 5) + 0.05, 0); L.b.fillStyle = L.season === 'winter' ? '#cfd8d0' : i % 2 ? '#6aa548' : '#9cc85a'; L.b.beginPath(); L.b.arc(sx, sy - 1.5, 1.8, 0, 7); L.b.fill(); }
    box(L, x + 0.1, y + d * 0.55, 0, 0.7, 0.5, 0.45, '#8f6a48'); gable(L, x + 0.1, y + d * 0.55, 0.45, 0.7, 0.5, 0.25, '#4c6a44');
    // playground
    const px = x + aw + 0.2, pw = w - aw - 0.2; flat(L, px, y, pw, d * 0.55, '#c7744a'); face(L.b, 'T', px, y, 0, f => { f.fillStyle = 'rgba(255,255,255,0.08)'; f.fillRect(0.1, 0.1, pw - 0.2, d * 0.55 - 0.2); });
    box(L, px + 0.3, y + 0.3, 0, 0.3, 0.3, 0.5, P.p); const g = L.b, a = pt(px + 0.6, y + 0.45, 0.5), b = pt(px + 1.2, y + 0.45, 0.05); g.strokeStyle = '#f2c84b'; g.lineWidth = 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    fenceLine(L, px + pw - 1.0, y + 0.4, px + pw - 0.2, y + 0.4, '#d84a3a', 0.6, true);
    // market stalls with bunting
    for (let i = 0; i < Math.max(1, Math.floor(w / 1.4)); i++) { const sx = x + 0.1 + i * 1.3; box(L, sx, y + d - 0.9, 0, 1.0, 0.6, 0.4, '#c49a6c'); stripedRoof(L, sx - 0.05, y + d - 0.95, 0.75, 1.1, 0.7, i % 2 ? P.p : '#5d9a6a', '#fff8e8'); }
    bunting(L, x, y + d - 1.25, x + w, y + d - 1.25, 0.95);
    for (let u = 0.4; u < pw - 0.3; u += 0.9) bench(L, px + u, y + d * 0.62);
    signBoard(L, x + aw - 0.2, y + d * 0.58, 'COMMUNITY', P.s, P.p);
  } else if (id === 'commercial') {
    const hw = w * 0.42, hd = d * 0.7, hh = 1.4 + lvl * 0.7;
    box(L, x, y, 0, hw, hd, hh, '#e9e3d8'); for (let r = 0; r < Math.floor(hh / 0.5); r++) { wins(L, 'L', x, y + hd, 0, hw, { v: 0.15 + r * 0.5, h: 0.32, step: 0.4 }); wins(L, 'R', x + hw, y + hd, 0, hd, { v: 0.15 + r * 0.5, h: 0.32, step: 0.4 }); }
    box(L, x - 0.05, y - 0.05, hh, hw + 0.1, hd + 0.1, 0.2, P.p, { noShadow: true }); face(L.b, 'L', x - 0.05, y + hd + 0.05, hh, f => ftext(f, 'CLUB HOTEL', (hw + 0.1) / 2, 0.1, 0.12, P.s));
    if (L.e) face(L.e, 'L', x - 0.05, y + hd + 0.05, hh, f => ftext(f, 'CLUB HOTEL', (hw + 0.1) / 2, 0.1, 0.12, '#fff2c8'));
    const bx = x + hw + 0.4, bw = w - hw - 0.5; for (let i = 0; i < 2; i++) billboard(L, bx + i * (bw / 2), y + 0.4 + i * (d * 0.4), bw / 2 - 0.15, i);
    paving(L, x, y + hd + 0.1, w, d - hd - 0.1); for (let u = 0.3; u < w; u += 0.8) flagPole(L, x + u, y + d - 0.15, 1.5);
  } else if (id === 'giant') {
    const mw = w * 0.55, md = d * 0.6;
    box(L, x, y, 0, mw, md, 1.0, '#ebe2cf'); for (let u = 0.25; u < mw; u += 0.45) box(L, x + u, y + md - 0.05, 0, 0.12, 0.12, 1.0, '#f7f1e4', { noShadow: true });
    box(L, x - 0.08, y - 0.08, 1.0, mw + 0.16, md + 0.16, 0.18, '#ddd3be', { noShadow: true });
    const [cx, cy] = pt(x + mw / 2, y + md / 2, 1.18), r = Math.min(mw, md) * 16, g = L.b, gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.6, 1, cx, cy - r * 0.3, r * 1.1); gr.addColorStop(0, '#fff1b8'); gr.addColorStop(0.4, '#e2b44c'); gr.addColorStop(1, '#8a6420'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, r, r * 0.5, 0, 0, Math.PI); g.ellipse(cx, cy, r, r * 0.95, 0, Math.PI, 0); g.fill();
    face(L.b, 'L', x - 0.08, y + md + 0.08, 1.0, f => ftext(f, 'HALL OF FAME', (mw + 0.16) / 2, 0.09, 0.11, '#7a5a1a'));
    const sx = x + mw + 0.6; paving(L, sx - 0.3, y, w - mw - 0.3, d); for (let i = 0; i < 3; i++) { box(L, sx + i * 0.7, y + d * 0.3, 0, 0.35, 0.35, 0.35, '#cbbfa8'); statue(L, sx + i * 0.7 + 0.17, y + d * 0.3 + 0.17, 0.35, i === 1 ? '#d9ad44' : '#9a958c'); }
    // giant trophy
    const [tx, ty] = pt(x + mw / 2, y + d * 0.85, 0); box(L, x + mw / 2 - 0.3, y + d * 0.85 - 0.3, 0, 0.6, 0.6, 0.3, '#3b3633'); const tg = g.createLinearGradient(tx - 8, 0, tx + 8, 0); tg.addColorStop(0, '#8a6420'); tg.addColorStop(0.4, '#ffe9a0'); tg.addColorStop(1, '#a87a28'); g.fillStyle = tg; const zy = ty - 0.3 * ZH; g.beginPath(); g.moveTo(tx - 3, zy); g.lineTo(tx + 3, zy); g.lineTo(tx + 1.5, zy - 6); g.lineTo(tx + 7, zy - 16); g.quadraticCurveTo(tx, zy - 22, tx - 7, zy - 16); g.lineTo(tx - 1.5, zy - 6); g.fill();
    L.sparkles && L.sparkles.push([x + mw / 2, y + d * 0.85, 0.9], [x + mw / 2, y + md / 2, 1.6]);
  }
}
function signBoard(L, x, y, text, bg, fg) { box(L, x, y, 0, 0.05, 0.05, 0.45, '#6b4a32', { noShadow: true }); box(L, x + 0.4, y, 0, 0.05, 0.05, 0.45, '#6b4a32', { noShadow: true }); box(L, x - 0.05, y, 0.4, 0.55, 0.06, 0.25, bg, { shadow: true }); face(L.b, 'L', x - 0.05, y + 0.06, 0.4, f => ftext(f, text, 0.275, 0.125, 0.09, fg)); }
function bunting(L, x0, y0, x1, y1, z) { const g = L.b, n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.25), cols = [L.pal.p, L.pal.s, '#f2c84b', '#5d9a6a']; for (let i = 0; i < n; i++) { const t = i / n, t2 = (i + 1) / n, sag = Math.sin(t * Math.PI) * 0.15, a = pt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z - sag), b = pt(x0 + (x1 - x0) * t2, y0 + (y1 - y0) * t2, z - Math.sin(t2 * Math.PI) * 0.15); g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 4); g.fill(); } }
function billboard(L, x, y, w, i) {
  const P = L.pal; box(L, x + w * 0.2, y, 0, 0.06, 0.06, 0.9, '#666', { shadow: true }); box(L, x + w * 0.8, y, 0, 0.06, 0.06, 0.9, '#666', { noShadow: true });
  box(L, x, y, 0.9, w, 0.08, 0.6, '#222', { noShadow: true });
  const draw = (f, glow) => { const gr = f.createLinearGradient(0, 0, w, 0.6); gr.addColorStop(0, i ? P.p : '#2b4a7a'); gr.addColorStop(1, i ? shade(P.p, 0.7) : '#18263f'); f.fillStyle = gr; f.fillRect(0.04, 0.04, w - 0.08, 0.52); ftext(f, i ? 'NEW HOME KIT' : 'SEASON TICKETS', w / 2, 0.36, 0.11, '#fff'); ftext(f, i ? 'IN STORE NOW' : 'ON SALE', w / 2, 0.17, 0.07, glow ? '#fff4c2' : P.s); };
  face(L.b, 'L', x, y + 0.08, 0.9, f => draw(f, false)); if (L.e) face(L.e, 'L', x, y + 0.08, 0.9, f => { f.globalAlpha = 0.75; draw(f, true); });
}

/* ------------------------------------------------------------------ detail kit v2 (close-up pass)
 * Small architectural props drawn AFTER each building ("dressing") so every upgrade level reads as a
 * richer, more lived-in building: window trims, gutters, downpipes, canopies, planters, roof plant,
 * solar panels, signage, bikes, bins. Only visible faces (+y front 'L', +x side 'R') and roofs are dressed,
 * so painter order stays valid. */
const winLayout = (len, o) => { const n = o.n ?? Math.max(1, Math.round(len / (o.step || 0.62))), gap = len / n, ww = o.w ?? gap * 0.52; return Array.from({ length: n }, (_, i) => [gap * (i + 0.5) - ww / 2, ww]); };
/** Stone lintels + sills (and optional shutters / flower boxes) matching a wins() call. */
function trims(L, k, ox, oy, oz, len, o) {
  face(L.b, k, ox, oy, oz, f => {
    for (const [u, ww] of winLayout(len, o)) {
      const v = o.v, hh = o.h;
      if (o.lintel !== false) { f.fillStyle = o.stone || '#eadfca'; f.fillRect(u - 0.05, v + hh + 0.03, ww + 0.1, 0.06); f.fillStyle = 'rgba(60,40,25,0.25)'; f.fillRect(u - 0.05, v + hh + 0.03, ww + 0.1, 0.012); }
      if (o.sill !== false) { f.fillStyle = o.stone || '#eadfca'; f.fillRect(u - 0.06, v - 0.075, ww + 0.12, 0.045); }
      if (o.shut) { f.fillStyle = o.shut; f.fillRect(u - 0.13, v, 0.1, hh); f.fillRect(u + ww + 0.03, v, 0.1, hh); f.fillStyle = 'rgba(0,0,0,0.18)'; for (const su of [u - 0.13, u + ww + 0.03]) for (let s = 0.05; s < hh; s += 0.07) f.fillRect(su, v + s, 0.1, 0.012); }
      if (o.flowers) { f.fillStyle = '#7a5134'; f.fillRect(u - 0.03, v - 0.16, ww + 0.06, 0.09); const cols = SEASONS[L.season].flowers; for (let s = 0; s < ww; s += 0.07) { f.fillStyle = cols[((s * 37) | 0) % 3]; f.beginPath(); f.arc(u + s + 0.03, v - 0.06, 0.035, 0, 7); f.fill(); f.fillStyle = SEASONS[L.season].tree[1]; f.beginPath(); f.arc(u + s + 0.06, v - 0.08, 0.03, 0, 7); f.fill(); } }
    }
  });
}
function gutter(L, k, ox, oy, oz, len, h, pipes = [0.06]) {
  face(L.b, k, ox, oy, oz, f => { f.fillStyle = '#4c4642'; f.fillRect(-0.04, h - 0.06, len + 0.08, 0.05); f.fillStyle = 'rgba(255,255,255,0.25)'; f.fillRect(-0.04, h - 0.025, len + 0.08, 0.012); for (const p of pipes) { const u = p < 0 ? len + p : p; f.fillStyle = '#4c4642'; f.fillRect(u - 0.02, 0, 0.04, h - 0.04); f.fillRect(u - 0.035, 0.0, 0.07, 0.05); } });
}
function plinthBand(L, k, ox, oy, oz, len, h = 0.12, col = 'rgba(60,40,30,0.28)') { face(L.b, k, ox, oy, oz, f => { f.fillStyle = col; f.fillRect(0, 0, len, h); }); }
function planter(L, x, y, w = 0.5, d = 0.2, flowers = true) {
  box(L, x, y, 0, w, d, 0.14, '#b9a88c', { top: '#5b4030', noShadow: true });
  const g = L.b, T = SEASONS[L.season].tree, F = SEASONS[L.season].flowers;
  for (let u = 0.07; u < w; u += 0.12) { const [sx, sy] = pt(x + u, y + d / 2, 0.14); g.fillStyle = T[1]; g.beginPath(); g.arc(sx, sy - 1.6, 2.3, 0, 7); g.fill(); g.fillStyle = T[2]; g.beginPath(); g.arc(sx - 0.7, sy - 2.4, 1.1, 0, 7); g.fill(); if (flowers) { g.fillStyle = F[((u * 31) | 0) % 3]; g.beginPath(); g.arc(sx + 0.8, sy - 2.6, 0.75, 0, 7); g.fill(); } }
}
function roofUnit(L, x, y, z, w = 0.34, d = 0.26, h = 0.18) {
  box(L, x, y, z, w, d, h, '#b8b5ae', { top: '#cfccc5', noShadow: true });
  face(L.b, 'L', x, y + d, z, f => { f.fillStyle = 'rgba(40,40,45,0.5)'; for (let u = 0.04; u < w - 0.03; u += 0.05) f.fillRect(u, 0.03, 0.025, h - 0.07); });
  const [cx, cy] = pt(x + w * 0.5, y + d * 0.5, z + h); L.b.fillStyle = '#6e6b66'; L.b.beginPath(); L.b.ellipse(cx, cy, w * 7, w * 3.5, 0, 0, 7); L.b.fill();
}
function vent(L, x, y, z) { box(L, x, y, z, 0.08, 0.08, 0.16, '#9d9891', { noShadow: true }); box(L, x - 0.03, y - 0.03, z + 0.16, 0.14, 0.14, 0.03, '#7c7771', { noShadow: true }); }
function solar(L, x, y, z, w, d) {
  box(L, x, y, z, w, d, 0.05, '#27364f', { top: '#2f4566', noShadow: true });
  face(L.b, 'T', x, y, z + 0.05, f => { f.strokeStyle = 'rgba(200,220,245,0.6)'; f.lineWidth = 0.018; for (let u = 0.18; u < w; u += 0.18) { f.beginPath(); f.moveTo(u, 0); f.lineTo(u, d); f.stroke(); } for (let v = 0.26; v < d; v += 0.26) { f.beginPath(); f.moveTo(0, v); f.lineTo(w, v); f.stroke(); } f.fillStyle = 'rgba(255,255,255,0.14)'; f.beginPath(); f.moveTo(0, 0); f.lineTo(w * 0.45, 0); f.lineTo(w * 0.15, d); f.lineTo(0, d); f.fill(); });
}
function glassRail(L, x0, y0, x1, y1, z, h = 0.2) {
  const g = L.b, a = pt(x0, y0, z), b = pt(x1, y1, z), c = pt(x1, y1, z + h), d2 = pt(x0, y0, z + h);
  poly(g, [a, b, c, d2]); g.fillStyle = 'rgba(205,232,240,0.38)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(d2[0], d2[1]); g.lineTo(c[0], c[1]); g.stroke();
  g.strokeStyle = 'rgba(80,90,95,0.5)'; g.lineWidth = 0.6; const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.4)); for (let i = 0; i <= n; i++) { const t = i / n, p = lerp2(a, b, t), q = lerp2(d2, c, t); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
}
/** Entrance canopy projecting from the front (+y) wall, with two slim posts. */
function canopyL(L, x, y, u, len, z, col, depth = 0.38, posts = true) {
  if (posts) for (const px of [x + u + 0.03, x + u + len - 0.07]) box(L, px, y + depth - 0.07, 0, 0.04, 0.04, z, '#d9d6cf', { noShadow: true });
  box(L, x + u, y, z, len, depth, 0.06, '#e9e6df', { left: col, right: shade(col, 0.9), top: '#ecebe6', shadow: true });
  if (L.e) { const a = pt(x + u, y + depth, z), b = pt(x + u + len, y + depth, z); const gr = L.e.createLinearGradient(0, a[1], 0, a[1] + 14); gr.addColorStop(0, 'rgba(255,214,150,0.8)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); L.e.fillStyle = gr; L.e.fillRect(a[0], a[1], b[0] - a[0], 16); }
}
function wallLamp(L, k, ox, oy, oz, u, v) {
  face(L.b, k, ox, oy, oz, f => { f.fillStyle = '#3a3532'; f.fillRect(u - 0.03, v - 0.02, 0.06, 0.1); f.fillStyle = '#ffe7b0'; f.fillRect(u - 0.025, v, 0.05, 0.06); });
  if (L.e) face(L.e, k, ox, oy, oz, f => { const gr = f.createRadialGradient(u, v + 0.03, 0, u, v + 0.03, 0.3); gr.addColorStop(0, 'rgba(255,220,150,0.95)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); f.fillStyle = gr; f.fillRect(u - 0.3, v - 0.27, 0.6, 0.6); });
}
function bikeRack(L, x, y, n = 3) {
  const g = L.b, cols = ['#c8352e', '#2a5fb0', '#3d3d3d', '#e0b443', '#4f7a4a'];
  for (let i = 0; i < n; i++) { const bx = x + i * 0.16, [a0, a1] = [pt(bx, y, 0.02), pt(bx, y + 0.26, 0.02)]; g.strokeStyle = '#2b2b2b'; g.lineWidth = 0.7; for (const c of [a0, a1]) { g.beginPath(); g.ellipse(c[0], c[1] - 1.6, 1.6, 1.6, 0, 0, 7); g.stroke(); } g.strokeStyle = cols[i % 5]; g.lineWidth = 0.9; g.beginPath(); g.moveTo(a0[0], a0[1] - 1.6); g.lineTo((a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2 - 3.4); g.lineTo(a1[0], a1[1] - 1.6); g.stroke(); }
  box(L, x - 0.05, y + 0.1, 0, n * 0.16 + 0.05, 0.03, 0.12, '#9a9a9a', { noShadow: true });
}
function bin(L, x, y, col = '#3f5f45') { box(L, x, y, 0, 0.13, 0.13, 0.2, col, { noShadow: true, top: '#2a2a2a' }); }
function crate(L, x, y, z = 0, s = 0.2, col = '#b98a58') { box(L, x, y, z, s, s, s * 0.8, col, { noShadow: true }); face(L.b, 'L', x, y + s, z, f => { f.strokeStyle = 'rgba(60,35,15,0.4)'; f.lineWidth = 0.015; f.strokeRect(0.02, 0.02, s - 0.04, s * 0.8 - 0.04); f.beginPath(); f.moveTo(0.02, 0.02); f.lineTo(s - 0.02, s * 0.8 - 0.02); f.stroke(); }); }
/** Raised box letters on a roof edge; glows at night. */
function roofSign(L, x, y, z, w, text, col, txt, h = 0.28) {
  for (const px of [x + 0.1, x + w - 0.14]) box(L, px, y, z, 0.04, 0.04, 0.12, '#777', { noShadow: true });
  box(L, x, y, z + 0.1, w, 0.05, h, col, { noShadow: true });
  face(L.b, 'L', x, y + 0.05, z + 0.1, f => ftext(f, text, w / 2, h / 2, h * 0.62, txt));
  if (L.e) face(L.e, 'L', x, y + 0.05, z + 0.1, f => ftext(f, text, w / 2, h / 2, h * 0.62, '#fff4d0'));
}
function hut(L, e) {
  const { x, y, w, d } = e, P = L.pal, big = L.b && e.lvl >= 2;
  box(L, x, y, 0, w, d, 0.5, '#c79a63'); planks(L, 'L', x, y + d, 0, w, 0.5, 0.08); planks(L, 'R', x + w, y + d, 0, d, 0.5, 0.08);
  face(L.b, 'L', x, y + d, 0, f => { f.fillStyle = '#3a2a20'; f.fillRect(w * 0.15, 0.22, w * 0.42, 0.2); f.fillStyle = '#f2e2b8'; f.fillRect(w * 0.15, 0.19, w * 0.46, 0.04); f.fillStyle = '#5b3d28'; f.fillRect(w * 0.7, 0, 0.18, 0.42); });
  box(L, x + w * 0.12, y + d, 0.2, w * 0.5, 0.08, 0.03, '#a77b4c', { noShadow: true });
  gable(L, x, y, 0.5, w, d, 0.3, mix(P.p, '#4d3b30', 0.3), { wall: '#c79a63', ov: 0.08 });
  face(L.b, 'L', x - 0.08, y + d + 0.08, 0.5, f => { f.fillStyle = P.s; f.fillRect(0.05, -0.12, w + 0.06, 0.1); ftext(f, big ? 'TICKETS' : 'TEAS · TICKETS', (w + 0.16) / 2, -0.07, 0.06, P.p); });
  signBoard(L, x + w + 0.12, y + d - 0.05, 'PAY HERE', '#2f2a26', '#f5e6c4');
}
function dressClubhouse(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal;
  if (lvl <= 1) {
    const bx = x + 0.2, by = y + 0.2, bw = w - 0.4, bd = d - 0.9, h = 0.95;
    trims(L, 'R', bx + bw, by + bd, 0, bd, { n: 2, v: 0.36, h: 0.36, w: 0.4, lintel: false, shut: mix(P.p, '#3b2a20', 0.25), flowers: true, stone: '#fdf8ec' });
    gutter(L, 'R', bx + bw, by + bd, 0, bd, h, [0.05]);
    box(L, bx + bw * 0.22, by + bd * 0.3, h + 0.2, 0.08, 0.08, 0.55, '#4a4440', { noShadow: true });               // stove pipe
    face(L.b, 'R', bx + bw, by + bd, 0, f => { f.fillStyle = '#2f2a26'; f.fillRect(bd * 0.5 - 0.22, h + 0.12, 0.44, 0.13); ftext(f, 'EST. 1921', bd * 0.5, h + 0.185, 0.07, '#f2d48a'); });
    for (const px of [bx + 0.03, bx + bw - 0.03]) { const [sx, sy] = pt(px, by + bd + 0.5, 0.72); L.b.fillStyle = '#7a5134'; L.b.beginPath(); L.b.arc(sx, sy, 2.4, 0, Math.PI); L.b.fill(); L.b.fillStyle = SEASONS[L.season].flowers[1]; L.b.beginPath(); L.b.arc(sx, sy - 0.6, 2.2, Math.PI, 0); L.b.fill(); }
    signBoard(L, x + 0.15, y + d - 0.12, 'MEMBERS', '#2f4f3a', '#f5e6c4'); bin(L, bx + bw + 0.12, by + bd - 0.25);
    crate(L, bx + bw + 0.1, by + 0.2, 0, 0.22, '#9a7048'); crate(L, bx + bw + 0.12, by + 0.22, 0.18, 0.18, '#a87e50');
  } else if (lvl === 2) {
    const bx = x + 0.15, by = y + 0.2, bw = w - 0.3, bd = d - 0.4, h = 1.55;
    trims(L, 'L', bx, by + bd, 0, bw, { v: 0.95, h: 0.38, step: 0.6 }); trims(L, 'L', bx, by + bd, 0, bw, { v: 0.25, h: 0.42, step: 0.75, flowers: true });
    trims(L, 'R', bx + bw, by + bd, 0, bd, { v: 0.95, h: 0.38, step: 0.6 }); trims(L, 'R', bx + bw, by + bd, 0, bd, { v: 0.25, h: 0.42, step: 0.6 });
    plinthBand(L, 'L', bx, by + bd, 0, bw, 0.12); plinthBand(L, 'R', bx + bw, by + bd, 0, bd, 0.12);
    gutter(L, 'L', bx, by + bd, 0, bw, h, [0.06, -0.06]); gutter(L, 'R', bx + bw, by + bd, 0, bd, h, [-0.06]);
    box(L, bx + bw * 0.45 - 0.06, by + bd, 0, 0.46, 0.2, 0.06, '#d9cfbd', { noShadow: true }); box(L, bx + bw * 0.45 - 0.02, by + bd, 0.06, 0.38, 0.1, 0.05, '#e3d9c6', { noShadow: true });
    wallLamp(L, 'L', bx, by + bd, 0, bw * 0.45 - 0.12, 0.55); wallLamp(L, 'L', bx, by + bd, 0, bw * 0.45 + 0.46, 0.55);
    planter(L, bx + bw * 0.45 - 0.42, by + bd + 0.04, 0.3, 0.16); planter(L, bx + bw * 0.45 + 0.46, by + bd + 0.04, 0.3, 0.16);
    const cx = bx + bw * 0.75, cy = by + bd * 0.3; for (const o of [0.04, 0.14]) box(L, cx + o, cy + 0.08, h + 0.95, 0.07, 0.07, 0.1, '#b0563a', { noShadow: true });
    crestOnFace(L, 'R', bx + bw, by + bd, 0, bd / 2, h + 0.32, 0.34);
    bench(L, bx + bw + 0.1, by + bd - 0.7, 'y'); bikeRack(L, bx + 0.25, by + bd + 0.12, 3);
  } else if (lvl === 3) {
    const bx = x + 0.1, by = y + 0.15, bw = w - 0.2, bd = d - 0.3, tz = 1.12;
    glassRail(L, bx + bw - 0.7, by + bd, bx + bw, by + bd, tz); glassRail(L, bx + bw, by, bx + bw, by + bd, tz);
    glassRail(L, bx + 0.2, by + bd, bx + bw - 0.7, by + bd, tz, 0.14);
    solar(L, bx + 0.25, by + 0.05, 2.05, (bw - 0.7) * 0.55, bd - 0.45); roofUnit(L, bx + 0.25 + (bw - 0.7) * 0.66, by + 0.15, 2.05); vent(L, bx + bw - 1.0, by + bd - 0.55, 2.05);
    face(L.b, 'L', bx + 0.2, by + bd - 0.2, tz, f => { ftext(f, 'CLUBHOUSE', (bw - 0.9) * 0.5, 0.76, 0.1, '#fff3dc'); });
    canopyL(L, bx, by + bd, bw * 0.08, 0.95, 0.72, P.p);
    planter(L, bx + bw * 0.42, by + bd + 0.06, 0.7, 0.18); planter(L, bx + bw + 0.06, by + bd - 1.2, 0.18, 0.9, false);
    bikeRack(L, bx + bw * 0.12, by + bd + 0.5, 4); bin(L, bx + bw * 0.36, by + bd + 0.1);
  } else {
    const bx = x, by = y + 0.1, bw = w, bd = d - 0.2, tx = bx + 0.4, ty = by + 0.1, tw = bw * 0.62, td = bd - 0.6;
    roofSign(L, tx + 0.25, ty + td - 0.1, 3.42, tw - 0.5, CLUB.short, P.p, P.s, 0.3);
    for (const [ux, uy] of [[0.4, 0.4], [tw - 0.8, 0.5]]) { const [sx, sy] = pt(tx + ux, ty + uy, 3.42); L.b.fillStyle = SEASONS[L.season].tree[1]; L.b.beginPath(); L.b.arc(sx, sy - 4, 5, 0, 7); L.b.fill(); L.b.fillStyle = SEASONS[L.season].tree[2]; L.b.beginPath(); L.b.arc(sx - 1.5, sy - 6, 2.5, 0, 7); L.b.fill(); }
    const ax = tx + tw + 0.15, aw = bw - tw - 0.6; roofUnit(L, ax + 0.15, ty + 0.15, 2.1); roofUnit(L, ax + 0.15, ty + 0.55, 2.1); vent(L, ax + aw - 0.3, ty + 0.3, 2.1);
    canopyL(L, bx, by + bd, bw * 0.38, 1.5, 0.6, P.p, 0.55);
    for (let i = 0; i < 3; i++) planter(L, bx + 0.2 + i * 0.95, by + bd + 0.65, 0.55, 0.18);
    bench(L, bx + bw - 1.3, by + bd + 0.7); bikeRack(L, bx + bw - 0.75, by + bd + 0.15, 4);
  }
}
function dressAcademy(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal;
  if (lvl <= 1) {
    const bx = x + 0.2, by = y + 0.3, bw = w - 0.4, bd = d - 0.7;
    trims(L, 'L', bx, by + bd, 0, bw, { n: 2, v: 0.35, h: 0.34, lintel: false, flowers: true }); trims(L, 'R', bx + bw, by + bd, 0, bd, { n: 2, v: 0.35, h: 0.34, lintel: false, shut: '#5d7f5a' });
    box(L, bx + bw * 0.62, by + bd * 0.3, 1.25, 0.18, 0.18, 0.45, '#9c5236', { noShadow: true });
    gutter(L, 'L', bx, by + bd, 0, bw, 0.9, [0.05, -0.05]);
    goal(L, x + w - 0.25, y + d - 0.05, 'x', 0.35, 0.14); bikeRack(L, bx + 0.05, by + bd + 0.08, 2); bin(L, bx + bw + 0.06, by + bd - 0.2);
  } else if (lvl === 2) {
    const bx = x + 0.1, by = y + 0.1, bw = w - 0.2, bd = d - 0.2;
    trims(L, 'L', bx, by + bd, 0, bw, { v: 0.2, h: 0.4, step: 0.55 }); trims(L, 'L', bx, by + bd, 0, bw, { v: 0.9, h: 0.4, step: 0.55, flowers: true });
    trims(L, 'R', bx + bw, by + bd, 0, bd, { v: 0.9, h: 0.4, step: 0.55 }); plinthBand(L, 'L', bx, by + bd, 0, bw); plinthBand(L, 'R', bx + bw, by + bd, 0, bd);
    gutter(L, 'L', bx, by + bd, 0, bw, 1.5, [0.06, -0.06]); gutter(L, 'R', bx + bw, by + bd, 0, bd, 1.5, [-0.06]);
    door(L, 'L', bx, by + bd, 0, bw / 2 - 0.18, 0.36, 0.56, P.p); canopyL(L, bx, by + bd, bw / 2 - 0.35, 0.7, 0.6, P.p, 0.32);
    for (const o of [0.2, 0.55]) box(L, bx + bw * o, by + bd * 0.35, 1.75, 0.2, 0.2, 0.5, '#9c5236', { noShadow: true });
    planter(L, bx + bw / 2 - 0.75, by + bd + 0.05, 0.35, 0.16); planter(L, bx + bw / 2 + 0.4, by + bd + 0.05, 0.35, 0.16);
    bikeRack(L, bx + bw + 0.1, by + bd - 0.9, 3); signBoard(L, bx + 0.1, by + bd + 0.25, 'U9 – U16', P.p, P.s);
  } else {
    const mw = w * 0.55;
    if (lvl === 3) solar(L, x + 0.2, y + 0.2, 1.8, mw - 0.9, d * 0.45);
    roofUnit(L, x + mw - 0.6, y + 0.25, 1.8); roofUnit(L, x + mw - 0.6, y + 0.7, 1.8); vent(L, x + 0.3, y + d - 0.5, 1.8);
    canopyL(L, x, y + d, w * 0.27 - 0.55, 1.1, 0.72, P.p, 0.42);
    face(L.b, 'R', x + mw, y + d, 0, f => { f.fillStyle = P.p; f.fillRect(0.15, 1.62, d - 0.3, 0.05); });
    for (let i = 0; i < 2; i++) planter(L, x + 0.15 + i * (mw - 0.75), y + d + 0.05, 0.6, 0.18);
    bikeRack(L, x + mw - 0.05, y + d + 0.1, 4); flagPole(L, x + 0.1, y + d + 0.45, 1.6); flagPole(L, x + 0.45, y + d + 0.45, 1.6);
    goal(L, x + w * 0.8, y + d + 0.15, 'x', 0.4, 0.15);
  }
}
function dressShop(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal;
  if (lvl <= 1) {
    crate(L, x + w - 0.45, y + d - 0.15, 0, 0.2); crate(L, x + w - 0.25, y + d - 0.2, 0, 0.18, '#a8794a');
    face(L.b, 'L', x + 0.1, y + d - 0.1, 0.82, f => { for (let i = 0; i < 5; i++) { f.fillStyle = i % 2 ? P.s : P.p; f.fillRect(0.15 + i * 0.18, -0.32, 0.07, 0.3); } });
    box(L, x + 0.05, y + d - 0.05, 0, 0.18, 0.04, 0.32, '#2f2a26', { noShadow: true }); face(L.b, 'L', x + 0.05, y + d - 0.01, 0, f => ftext(f, '£', 0.09, 0.2, 0.12, '#f5e6c4'));
    flagPole(L, x + 0.15, y + 0.15, 1.3);
  } else if (lvl === 2) {
    box(L, x + w - 0.1, y + 0.3, 0.38, 0.12, d - 0.6, 0.04, '#e6dccb', { noShadow: true });
    face(L.b, 'R', x + w - 0.1, y + d - 0.1, 0, f => { f.fillStyle = '#2b2725'; f.fillRect(0.2, 0.42, d - 0.6, 0.3); f.fillStyle = P.s; f.fillRect(0.2, 0.42, d - 0.6, 0.03); });
    box(L, x + w - 0.1, y + 0.25, 0.76, 0.26, d - 0.5, 0.04, P.s, { noShadow: true });
    roofSign(L, x + 0.3, y + d * 0.45, 0.95, w - 0.6, 'CLUB SHOP', P.s, P.p, 0.26);
    bin(L, x + 0.05, y + d + 0.02, '#3d3d3d'); flagPole(L, x + w + 0.15, y + d + 0.05, 1.4);
    face(L.b, 'R', x + w - 0.1, y + d - 0.1, 0, f => { f.save(); f.translate(d - 0.32, 0.6); f.scale(1, -1); shirtShape(f, 0, 0, 0.22, P.p, P.s); f.restore(); });
  } else if (lvl === 3) {
    roofUnit(L, x + 0.3, y + 0.3, 1.42); roofUnit(L, x + 0.8, y + 0.3, 1.42); vent(L, x + w - 0.5, y + 0.5, 1.42);
    gutter(L, 'R', x + w, y + d, 0, d, 1.2, [-0.06]);
    planter(L, x + 0.1, y + d + 0.35, 0.5); planter(L, x + w - 0.6, y + d + 0.35, 0.5);
    flagPole(L, x + w + 0.15, y + d, 1.8); flagPole(L, x + w + 0.15, y + d - 0.6, 1.8); bin(L, x + w * 0.5, y + d + 0.4, '#3d3d3d');
  } else {
    for (let i = 0; i < 3; i++) roofUnit(L, x + 0.3 + i * 0.55, y + 0.3, 1.9);
    const g = L.b, [sx, sy] = pt(x + w * 0.62, y + d * 0.7, 1.9); box(L, x + w * 0.62 - 0.05, y + d * 0.7, 1.9, 0.06, 0.06, 0.4, '#777', { noShadow: true });
    g.save(); g.translate(sx, sy - 22); shirtShape(g, 0, 0, 24, P.p, P.s); g.restore();
    if (L.e) { L.e.save(); L.e.translate(sx, sy - 22); L.e.globalAlpha = 0.6; shirtShape(L.e, 0, 0, 24, P.p, P.s); L.e.restore(); }
    canopyL(L, x, y + d, w * 0.3, w * 0.4, 0.95, '#2b2d31', 0.45);
    if (L.e) face(L.e, 'L', x, y + d, 0, f => { f.fillStyle = shade(P.s, 1, 0.9); f.fillRect(0, 1.86, w, 0.04); });
    face(L.b, 'L', x, y + d, 0, f => { f.fillStyle = P.s; f.fillRect(0, 1.86, w, 0.04); });
    for (let i = 0; i < 4; i++) flagPole(L, x + 0.15 + i * 0.35, y + d + 0.55, 1.7);
    planter(L, x + w - 1.2, y + d + 0.5, 0.8); bin(L, x + w - 0.2, y + d + 0.5, '#3d3d3d');
  }
}
function dressOffices(L, e) {
  const { x, y, w, d, lvl } = e, P = L.pal, names = e.names || ['SCOUTING', 'FINANCE', 'MARKETING'];
  if (lvl <= 2) return;
  const n = names.length, bw = (w - (n - 1) * 0.3) / n;
  names.forEach((nm, i) => {
    const bx = x + i * (bw + 0.3), h = lvl >= 4 ? 1.6 + (i % 2) * 0.5 : 1.2 + (i % 2) * 0.3;
    for (let r = 0; r < Math.floor(h / 0.5); r++) trims(L, 'L', bx, y + d, 0, bw, { v: 0.15 + r * 0.5, h: 0.3, step: 0.45, stone: i % 3 === 0 ? '#eadfca' : '#bfb6a6' });
    face(L.b, 'L', bx, y + d, 0, f => { f.fillStyle = P.p; f.fillRect(0, h - 0.08, bw, 0.05); });
    door(L, 'L', bx, y + d, 0, bw / 2 - 0.14, 0.28, 0.42, '#3b434c'); canopyL(L, bx, y + d, bw / 2 - 0.3, 0.6, 0.48, P.p, 0.26);
    planter(L, bx + 0.08, y + d + 0.08, Math.min(0.5, bw / 2 - 0.4), 0.16);
    if (i === 0) flagPole(L, bx + bw - 0.1, y + d + 0.3, 1.6);
  });
  bikeRack(L, x + w - 0.6, y + d + 0.35, 3);
}
function dressTraining(L, e, strip) {
  const { x, y, w, lvl } = e, P = L.pal, g = L.b;
  if (lvl <= 1) {
    bench(L, x + 0.25, y + e.d - 0.3); const [sx, sy] = pt(x + 0.95, y + e.d - 0.25, 0); g.fillStyle = '#2b2b2b'; g.beginPath(); g.ellipse(sx, sy - 2, 3.2, 2.6, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; for (const [a, b] of [[-1.2, -2.5], [1, -2.2], [0, -3.6]]) { g.beginPath(); g.arc(sx + a, sy + b, 1, 0, 7); g.fill(); }
    return;
  }
  // service strip along the back edge (y .. y+strip): kit container, dugouts, pavilion hut, video tower
  paving(L, x, y, w, strip, '#cdbf9f');
  box(L, x + 0.15, y + 0.06, 0, 1.0, 0.38, 0.38, '#4d7a5c', { top: '#5d8a6a' }); ribs(L, 'L', x + 0.15, y + 0.44, 0, 1.0, 0.38, 0.08, 'rgba(0,0,0,0.12)'); face(L.b, 'L', x + 0.15, y + 0.44, 0, f => ftext(f, 'KIT', 0.5, 0.2, 0.1, '#e9f0e0'));
  for (let i = 0; i < (lvl >= 4 ? 3 : lvl >= 3 ? 2 : 1); i++) { const dx = x + 1.5 + i * 1.3; box(L, dx, y + 0.1, 0, 0.9, 0.32, 0.3, '#e6e2da', { left: '#9fb8c4', top: P.p }); }
  if (lvl >= 3) { const hx = x + w - 1.3; box(L, hx, y + 0.05, 0, 1.1, 0.42, 0.5, '#efe6d4'); wins(L, 'L', hx, y + 0.47, 0, 1.1, { n: 2, v: 0.2, h: 0.2, w: 0.25 }); gable(L, hx, y + 0.05, 0.5, 1.1, 0.42, 0.22, mix(P.p, '#4d3b30', 0.3), { ov: 0.06 }); face(L.b, 'L', hx, y + 0.47, 0, f => { f.fillStyle = P.p; f.fillRect(0.38, 0, 0.2, 0.38); }); }
  if (lvl >= 4) { const tx = x + w * 0.5; for (const [a, b] of [[0, 0], [0.3, 0], [0, 0.3], [0.3, 0.3]]) box(L, tx + a, y + 0.05 + b, 0, 0.04, 0.04, 1.3, '#8d8d8d', { noShadow: true }); box(L, tx - 0.05, y, 1.3, 0.42, 0.42, 0.25, '#3d4248', { top: P.p }); face(L.b, 'L', tx - 0.05, y + 0.42, 1.3, f => { f.fillStyle = '#9fc4d0'; f.fillRect(0.06, 0.06, 0.3, 0.12); }); L.sh.push({ t: 'e', x: tx + 0.15, y: y + 0.2, r: 0.2, h: 1.4 }); }
}

const DRAW = {
  clubhouse: (L, e) => { bClubhouse(L, e); dressClubhouse(L, e); }, lockers: bLockers, academy: (L, e) => { bAcademy(L, e); dressAcademy(L, e); },
  shop: (L, e) => { bShop(L, e); dressShop(L, e); }, food: bFood, parking: bParking, training: bTraining, hall: bHall, hut,
  stand, boards, railing, screen: screenBig, plaza, offices: (L, e) => { bOffices(L, e); dressOffices(L, e); }, hq: bHQ, transport: bTransport, feature: bFeature,
  dugout: (L, e) => dugout(L, e.x, e.y, e.axis), mast: (L, e) => mast(L, e.x, e.y, e.h, e.s || 1, e.aim),
  tree: (L, e) => tree(L, e.x, e.y, e.s, e.kind), bush: (L, e) => bush(L, e.x, e.y, e.s), lamp: (L, e) => lamp(L, e.x, e.y, e.h || 1.1), flag: (L, e) => flagPole(L, e.x, e.y, e.h),
  bench: (L, e) => bench(L, e.x, e.y, e.axis), car: (L, e) => car(L, e.x, e.y, e.axis, e.col), bus: (L, e) => bus(L, e.x, e.y, e.axis, L.pal.p, e.len || 2.1),
  pcrowd: (L, e) => { const g = L.b; for (const [x, y, c] of e.pts) { const [sx, sy] = pt(x, y, 0); person(g, sx, sy, c, 1, SKIN[((x * 7 + y * 13) | 0) % 6]); } },
};
const FLAT = {
  pitch: (L, e) => pitchSurface(L, e.x, e.y, e.w, e.d, e.lvl), road: (L, e) => road(L, e.x, e.y, e.w, e.d), path: (L, e) => pathStrip(L, e.x, e.y, e.w, e.d, e.kind || 'gravel'), paving: (L, e) => paving(L, e.x, e.y, e.w, e.d),
};
