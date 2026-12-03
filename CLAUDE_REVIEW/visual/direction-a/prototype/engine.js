/* Direction A – "Clean modern isometric". Rendering core: 2:1 isometric projection,
 * colour helpers and flat-vector primitives. All art is generated in code (no assets). */
'use strict';
const TW = 64, TH = 32, HZ = 34;           // tile width / height (2:1) and px per height unit at zoom 1
const iso = (x, y, z = 0) => [(x - y) * TW / 2, (x + y) * TH / 2 - z * HZ];

/* ---------- colour ---------- */
function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
/* shade: amt<0 darkens toward a cool navy (not black, keeps palette clean), amt>0 lightens toward warm white */
function shade(c, amt) { return amt < 0 ? mix(c, '#1b2340', -amt) : mix(c, '#fffaf0', amt); }
function lum(c) { const [r, g, b] = hexRgb(c); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
function rgba(c, a) { const [r, g, b] = hexRgb(c); return `rgba(${r},${g},${b},${a})`; }

/* ---------- light model (sun from upper-left) ---------- */
const LIGHT = { top: 0.06, left: -0.06, right: -0.26, edge: -0.35, rim: 0.45 };

/* ---------- deterministic random ---------- */
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* ---------- drawing state ---------- */
const R = { ctx: null, t: 0, zoom: 1, motion: true, matchday: false, pal: null };

function poly(pts, fill, stroke, lw) {
  const c = R.ctx; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.lineJoin = 'round'; c.stroke(); }
}
function line(a, b, col, lw, cap) { const c = R.ctx; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = cap || 'round'; c.stroke(); }
const P3 = (x, y, z) => iso(x, y, z);
/* flat quad on the ground (or at height z) */
function quad(x, y, w, d, z, fill, stroke, lw) { poly([P3(x, y, z), P3(x + w, y, z), P3(x + w, y + d, z), P3(x, y + d, z)], fill, stroke, lw); }
function ellipseG(x, y, rx, ry, z, fill) { // world-space circle/ellipse on ground plane
  const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; pts.push(P3(x + Math.cos(a) * rx, y + Math.sin(a) * ry, z)); } poly(pts, fill);
}
function ringG(x, y, r, z, col, lw, a0 = 0, a1 = Math.PI * 2) {
  const c = R.ctx; c.beginPath(); const n = 32;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const p = P3(x + Math.cos(a) * r, y + Math.sin(a) * r, z); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
  c.strokeStyle = col; c.lineWidth = lw; c.stroke();
}

/* Box with three lit faces, crisp edge strokes and a rim highlight on the two front top edges. */
function box(x, y, z, w, d, h, col, o = {}) {
  const top = o.top || shade(col, LIGHT.top), L = o.left || shade(col, LIGHT.left), Rt = o.right || shade(col, LIGHT.right);
  const edge = o.edge === false ? null : shade(col, LIGHT.edge);
  const lw = o.lw || 1;
  if (h > 0) {
    poly([P3(x, y + d, z), P3(x + w, y + d, z), P3(x + w, y + d, z + h), P3(x, y + d, z + h)], L, edge, lw * 0.6);
    poly([P3(x + w, y, z), P3(x + w, y + d, z), P3(x + w, y + d, z + h), P3(x + w, y, z + h)], Rt, edge, lw * 0.6);
  }
  if (o.noTop) return;
  poly([P3(x, y, z + h), P3(x + w, y, z + h), P3(x + w, y + d, z + h), P3(x, y + d, z + h)], top, edge, lw * 0.6);
  if (o.rim !== false && h > 0) { // sun rim on front edges
    const rim = rgba('#ffffff', 0.55);
    line(P3(x, y + d, z + h), P3(x + w, y + d, z + h), rim, lw * 0.9);
    line(P3(x + w, y + d, z + h), P3(x + w, y, z + h), rgba('#ffffff', 0.3), lw * 0.9);
  }
}

/* Face-space drawing. fn(ctx) receives a context where 1 unit = 1 tile horizontally, 1 height unit vertically,
 * origin = top-left of the face as seen by the viewer, v grows downward (so text reads correctly). */
function onFace(side, x, y, z, w, d, h, fn) {
  const c = R.ctx; c.save();
  if (side === 'L') { const o = P3(x, y + d, z + h); c.transform(TW / 2, TH / 2, 0, HZ, o[0], o[1]); }
  else if (side === 'R') { const o = P3(x + w, y + d, z + h); c.transform(TW / 2, -TH / 2, 0, HZ, o[0], o[1]); }
  else if (side === 'T') { const o = P3(x, y, z + h); c.transform(TW / 2, TH / 2, -TW / 2, TH / 2, o[0], o[1]); }
  fn(c); c.restore();
}
/* Window grid in face space (u across, v down) */
function windows(c, u0, u1, v0, v1, cols, rows, col, frame, opts = {}) {
  const gw = (u1 - u0) / cols, gh = (v1 - v0) / rows, m = opts.m ?? 0.18;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = u0 + i * gw + gw * m / 2, y = v0 + j * gh + gh * m;
    c.fillStyle = col; c.fillRect(x, y, gw * (1 - m), gh * (1 - m * 2));
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x, y, gw * (1 - m) * 0.35, gh * (1 - m * 2));
    if (opts.lit && ((i * 7 + j * 3) % 5 === 0)) { c.fillStyle = 'rgba(255,214,120,0.85)'; c.fillRect(x, y, gw * (1 - m), gh * (1 - m * 2)); }
  }
}
/* Crest in a local 2D context (centre cx,cy, radius r), shape: shield | round | diamond */
function crestPath(c, shape, cx, cy, r) {
  c.beginPath();
  if (shape === 'round') c.arc(cx, cy, r, 0, Math.PI * 2);
  else if (shape === 'diamond') { c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.closePath(); }
  else { c.moveTo(cx - r * 0.82, cy - r * 0.9); c.lineTo(cx + r * 0.82, cy - r * 0.9); c.lineTo(cx + r * 0.82, cy - r * 0.05); c.quadraticCurveTo(cx + r * 0.8, cy + r * 0.7, cx, cy + r); c.quadraticCurveTo(cx - r * 0.8, cy + r * 0.7, cx - r * 0.82, cy - r * 0.05); c.closePath(); }
}
function crest(c, cx, cy, r, pal, shape) {
  shape = shape || pal.crest;
  c.save(); crestPath(c, shape, cx, cy, r); c.fillStyle = pal.primary; c.fill();
  c.lineWidth = r * 0.16; c.strokeStyle = pal.secondary; c.stroke();
  c.clip(); c.fillStyle = pal.secondary; c.fillRect(cx - r, cy - r * 0.12, r * 2, r * 0.26); // sash
  c.beginPath(); c.arc(cx, cy - r * 0.42, r * 0.2, 0, Math.PI * 2); c.fillStyle = pal.secondary; c.fill(); // ball star
  c.restore();
}
function faceText(c, txt, u, v, size, col, align = 'center', weight = 800) {
  c.save(); c.scale(1 / 24, 1 / 24); c.font = `${weight} ${size * 24}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(txt, u * 24, v * 24); c.restore();
}

/* Ground shadow: footprint stretched toward +x (sun from -x) */
function shadow(x, y, w, d, h, a = 0.16) { if (h <= 0) return; const s = Math.min(h * 0.55, 4); quad(x + 0.05, y + 0.1, w + s, d, 0, `rgba(20,30,60,${a})`); }

/* Small upright billboard sprite helpers in screen space at world point */
function at(x, y, z, fn) { const p = P3(x, y, z); const c = R.ctx; c.save(); c.translate(p[0], p[1]); fn(c); c.restore(); }
