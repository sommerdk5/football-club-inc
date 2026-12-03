/* A-lean runtime prototype.
 * Draws ONLY pre-baked images (drawImage) + two tiny vector overlays (crest, club name), i.e. exactly what
 * react-native-svg <Image>, expo-image or Skia drawImage/drawAtlas can do on a phone.
 * No building/ground drawing code ships: that ran once in ../bake (direction A's own art code).
 * Layers: 1 ground image per stage, depth-sorted static sprites, and 3 cheap animated layers:
 *   (1) players/ball on pitches (A's own actor logic in ../src-a/actors.js, drawn with sprites),
 *   (2) flag/bunting flipbooks (6 frames) + matchday crowd (2 frames),
 *   (3) traffic, buses and walking fans on matchday.
 * Club colours: exact runtime recolour from K/P/S layers (see bake.js); done once per palette, cached. */
'use strict';
const Q = new URLSearchParams(location.search);
const TW = 64, TH = 32, HZ = 34;
const iso = (x, y, z = 0) => [(x - y) * TW / 2, (x + y) * TH / 2 - z * HZ];
const P3 = iso;
function hexRgb(h) { h = h.replace('#', ''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function lum(c) { const [r, g, b] = hexRgb(c); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function behind(a, b) { const ax = a.x + a.w <= b.x + 0.001, ay = a.y + a.d <= b.y + 0.001, bx = b.x + b.w <= a.x + 0.001, by = b.y + b.d <= a.y + 0.001; if ((ax && by) || (ay && bx)) return (a.x + a.y + a.w + a.d) < (b.x + b.y + b.w + b.d); return ax || ay; }
/* crest + name: the only vector drawing at runtime (same code as A's engine.js / app ClubBrand) */
function crestPath(c, shape, cx, cy, r) {
  c.beginPath();
  if (shape === 'round') c.arc(cx, cy, r, 0, Math.PI * 2);
  else if (shape === 'diamond') { c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.closePath(); }
  else { c.moveTo(cx - r * 0.82, cy - r * 0.9); c.lineTo(cx + r * 0.82, cy - r * 0.9); c.lineTo(cx + r * 0.82, cy - r * 0.05); c.quadraticCurveTo(cx + r * 0.8, cy + r * 0.7, cx, cy + r); c.quadraticCurveTo(cx - r * 0.8, cy + r * 0.7, cx - r * 0.82, cy - r * 0.05); c.closePath(); }
}
function crest(c, cx, cy, r, pal) {
  c.save(); crestPath(c, pal.crest, cx, cy, r); c.fillStyle = pal.primary; c.fill();
  c.lineWidth = r * 0.16; c.strokeStyle = pal.secondary; c.stroke();
  c.clip(); c.fillStyle = pal.secondary; c.fillRect(cx - r, cy - r * 0.12, r * 2, r * 0.26);
  c.beginPath(); c.arc(cx, cy - r * 0.42, r * 0.2, 0, Math.PI * 2); c.fillStyle = pal.secondary; c.fill(); c.restore();
}
function faceText(c, txt, u, v, size, col, align = 'center', weight = 800) {
  c.save(); c.scale(1 / 24, 1 / 24); c.font = `${weight} ${size * 24}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(txt, u * 24, v * 24); c.restore();
}

const PALETTES = [ // same five as direction A
  { primary: '#C8102E', secondary: '#FFFFFF' }, { primary: '#1E3F7A', secondary: '#F2B705' }, { primary: '#0E8A4F', secondary: '#111827' },
  { primary: '#5B2A86', secondary: '#B8E62B' }, { primary: '#4BA3E3', secondary: '#13254A' },
];
const state = {
  stage: +(Q.get('stage') || 1), md: Q.get('md') === '1', pal: +(Q.get('pal') || 0), crest: Q.get('crest') || 'shield',
  name: Q.get('name') || 'Riverside FC', freeze: Q.has('t') ? +Q.get('t') : null,
  motion: !(Q.get('rm') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches),
};
const R = { t: 0, motion: state.motion, matchday: state.md, pal: { ...PALETTES[state.pal], ...(Q.has('p1') ? { primary: Q.get('p1'), secondary: Q.get('p2') } : {}), crest: state.crest } };
let scene = null, layout = null, M = null;
const cv = document.getElementById('map'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1; const cam = { x: 0, y: 0, z: 0.5 };

/* ---------- image loading + exact recolour ---------- */
const imgCache = new Map();
function loadImg(src) { if (!imgCache.has(src)) imgCache.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'assets/' + src; })); return imgCache.get(src); }
function pixels(img) { const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return { c, x, d: x.getImageData(0, 0, c.width, c.height) }; }
async function tintFrame(fr, cols) { // cols: [[layerName, '#hex'], ...]
  const K = pixels(await loadImg(fr.K)); const used = cols.filter(([k]) => fr[k]);
  if (!used.length) return K.c;
  const L = await Promise.all(used.map(async ([k, hex]) => [pixels(await loadImg(fr[k])).d.data, hexRgb(hex).map(v => v / 255)]));
  const d = K.d.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]; if (!a) continue; const fa = a / 255;
    for (let ch = 0; ch < 3; ch++) { let v = d[i + ch] * fa; for (const [Ld, rgb] of L) v += rgb[ch] * (Ld[i + ch] * Ld[i + 3] / 255 - d[i + ch] * fa); d[i + ch] = v / fa; }
  }
  K.x.putImageData(K.d, 0, 0); return K.c;
}
const tinted = new Map(); // key -> canvas[] (frames)
async function prepStatic(id) {
  if (tinted.has(id)) return; const sp = M.sprites[id];
  tinted.set(id, await Promise.all(sp.frames.map(fr => tintFrame(fr, [['P', R.pal.primary], ['S', R.pal.secondary]]))));
}
const actorTint = new Map(); const pending = new Set();
function actorImg(key, cols) { // sync getter; tints lazily (first frame it may be missing for a few ms)
  const ck = key + '|' + cols.map(c => c[1]).join(','); const hit = actorTint.get(ck); if (hit) return hit;
  if (!pending.has(ck)) { pending.add(ck); tintFrame(M.actors[key].frames[0], cols).then(c => { actorTint.set(ck, c); dirty = true; }); }
  return null;
}
async function prepActors() { // pre-tint the colour combinations A's actor logic uses, so frame 1 is complete
  const pal = R.pal, kits = [pal.primary, pal.secondary, '#FFFFFF', '#F4F4F4', '#1D2744', '#F2C14E', '#FF8A3D', '#58B368', '#111', '#2c3550', '#8E9AAF'];
  const shorts = [pal.secondary === '#FFFFFF' ? '#FFFFFF' : pal.secondary, '#1D2744', '#111', '#2c3550', '#3a4256'];
  const jobs = [];
  for (let f = 0; f < 3; f++) for (let s = 0; s < 5; s++) for (const sh of kits) for (const so of shorts) jobs.push([`person_${f}_${s}_0`, [['shirt', sh], ['shorts', so]]]);
  for (const col of ['#E2574C', '#F5F5F5', '#3B6FB6', '#F2C14E', '#2D3340', '#58B368', '#8E9AAF']) { jobs.push(['car_x', [['body', col]]]); jobs.push(['car_y', [['body', col]]]); }
  for (const b of ['bus_0', 'bus_1']) jobs.push([b, [['P', pal.primary], ['S', pal.secondary]]]);
  await Promise.all(jobs.map(([k, cols]) => { const ck = k + '|' + cols.map(c => c[1]).join(','); pending.add(ck); return tintFrame(M.actors[k].frames[0], cols).then(c => actorTint.set(ck, c)); }));
}

/* ---------- sprite blits (replace A's vector person/car/bus/ball/cone) ---------- */
function blit(img, sp, ax, ay, s = 1) { ctx.drawImage(img, ax + sp.ox * s, ay + sp.oy * s, sp.w / sp.scale * s, sp.h / sp.scale * s); stats.draws++; }
function vec(sp, ax, ay, s = 1) {
  for (const r of sp.vec) {
    ctx.save(); ctx.translate(ax, ay); ctx.scale(s, s); ctx.transform(...r.m);
    if (r.k === 'crest') crest(ctx, r.cx, r.cy, r.r, R.pal); else faceText(ctx, state.name.toUpperCase(), r.u, r.v, r.size, r.col, r.align, r.weight);
    ctx.restore(); stats.vec++;
  }
}
function person(x, y, shirt, shorts, ph, s = 1, skin = 0, z = 0, opt = {}) {
  const sn = Math.sin(ph), f = !R.motion ? 1 : sn < -0.33 ? 0 : sn > 0.33 ? 2 : 1;
  const key = `person_${f}_${skin % 5}_${opt.cap ? 1 : 0}`, cols = [['shirt', shirt], ['shorts', shorts]]; if (opt.cap) cols.push(['cap', opt.cap]);
  const img = actorImg(key, cols); if (!img) return; const p = P3(x, y, z); blit(img, M.actors[key], p[0], p[1], s);
}
function ball(x, y, z = 0) { const img = actorImg('ball', []); if (img) { const p = P3(x, y, z); blit(img, M.actors.ball, p[0], p[1]); } }
function cone(x, y) { const img = actorImg('cone', []); if (img) { const p = P3(x, y, 0); blit(img, M.actors.cone, p[0], p[1]); } }
function car(x, y, axis, col) { const k = 'car_' + axis, img = actorImg(k, [['body', col]]); if (img) { const p = P3(x, y, 0); blit(img, M.actors[k], p[0], p[1]); } }
function bus(x, y, axis, pal, coach) { const k = 'bus_' + (coach ? 1 : 0), img = actorImg(k, [['P', pal.primary], ['S', pal.secondary]]); if (img) { const p = P3(x, y, 0); blit(img, M.actors[k], p[0], p[1]); vec(M.actors[k], p[0], p[1]); } }

/* ---------- camera (same fit rule as direction A, ui hidden) ---------- */
function resize() { DPR = Math.min(window.devicePixelRatio || 1, 3); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); dirty = true; }
function projectedBounds(b) { const pts = [iso(b[0], b[1]), iso(b[2], b[1]), iso(b[2], b[3]), iso(b[0], b[3])]; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys) - 120, Math.max(...xs), Math.max(...ys)]; }
function fitCamera() {
  const [x0, y0, x1, y1] = projectedBounds(layout.bounds), S = layout.stage;
  cam.z = Math.min(W / (x1 - x0) * 1.02, (H - 70) / (y1 - y0));
  const portrait = H > W * 1.2; if (portrait) cam.z *= [1, 1.8, 2.0, 2.45, 2.75][S];
  const c = portrait ? (S === 1 ? iso(21.5, 23.5) : iso(22, S >= 3 ? 21 : 23)) : [(x0 + x1) / 2, (y0 + y1) / 2];
  cam.x = c[0]; cam.y = c[1] - 20 / cam.z;
  if (Q.has('zoom')) cam.z = +Q.get('zoom');
  if (Q.has('cx')) { const p = iso(+Q.get('cx'), +Q.get('cy')); cam.x = p[0]; cam.y = p[1] - 20 / cam.z; }
  if (Q.has('focus')) { // same rule as A's focusOn(id, zoom) with the dock hidden
    const o = layout.statics.find(s => s.id === Q.get('focus')); const z = +(Q.get('zoom') || 1.3);
    if (o) { const p = P3(o.x + o.w / 2, o.y + o.d / 2, (o.hh || 0) / 2); cam.z = z; cam.x = p[0]; cam.y = p[1] - 30 / z; }
  }
}

/* ---------- render ---------- */
const stats = { draws: 0, vec: 0, ms: [] }; let dirty = true;
function render(now) {
  const t = state.freeze ?? now / 1000; R.t = t; stats.draws = 0; stats.vec = 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#CFEAF7'); g.addColorStop(1, '#EAF5E4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, DPR * (W / 2 - cam.x * cam.z), DPR * (H / 2 - cam.y * cam.z));
  // layer 0: ground (one image per stage)
  const gsp = M.sprites[layout.ground]; blit(tinted.get(layout.ground)[0], gsp, 0, 0);
  // static sprites + actors, depth-bucketed exactly like direction A
  const statics = layout.statics, acts = R.motion || state.freeze !== null ? actors(t) : actors(0), buckets = new Map();
  for (const s of acts) { let idx = -1; for (const o of statics) if (o.order > idx && behind(o, s)) idx = o.order; (buckets.get(idx) || buckets.set(idx, []).get(idx)).push(s); }
  const sortS = a => a.sort((p, q) => (p.x + p.y) - (q.x + q.y));
  (buckets.get(-1) ? sortS(buckets.get(-1)) : []).forEach(s => s.draw());
  const late = [];
  for (const o of statics) { if (o.late) late.push(o); else drawStatic(o, t); const b = buckets.get(o.order); if (b) sortS(b).forEach(s => s.draw()); }
  late.forEach(o => drawStatic(o, t));
}
function drawStatic(o, t) {
  const sp = M.sprites[o.s], fr = tinted.get(o.s), n = fr.length;
  const f = n > 1 && R.motion ? Math.floor(((t / sp.period) * n) % n + n) % n : 0;
  const a = P3(o.x, o.y, 0); blit(fr[f], sp, a[0], a[1]); if (sp.vec.length) vec(sp, a[0], a[1]);
}
let last = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const animate = R.motion && state.freeze === null; if (!animate && !dirty) return;
  if (animate && now - last < 1000 / 30 - 2) return; last = now;
  const t0 = performance.now(); render(now); stats.ms.push(performance.now() - t0); if (stats.ms.length > 120) stats.ms.shift(); dirty = false;
  if (Q.get('debug') === '1') document.getElementById('dbg').textContent = `frame ${(stats.ms.reduce((a, b) => a + b, 0) / stats.ms.length).toFixed(1)} ms · images ${stats.draws} · vector ${stats.vec}`;
}
/* simple pan / wheel zoom for the live prototype */
let drag = null;
cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!drag) return; cam.x -= (e.clientX - drag[0]) / cam.z; cam.y -= (e.clientY - drag[1]) / cam.z; drag = [e.clientX, e.clientY]; dirty = true; });
cv.addEventListener('pointerup', () => drag = null);
cv.addEventListener('wheel', e => { e.preventDefault(); cam.z = Math.max(0.12, Math.min(3, cam.z * Math.exp(-e.deltaY * 0.0015))); dirty = true; }, { passive: false });

(async function init() {
  const tl = performance.now();
  M = await (await fetch('assets/manifest.json')).json();
  layout = M.layouts.find(l => l.name === (Q.get('layout') || `s${state.stage}${state.md ? '-md' : ''}`));
  state.stage = layout.stage; state.md = layout.md; R.matchday = layout.md;
  scene = { stage: layout.stage, dyn: layout.dyn, bounds: layout.bounds };
  const ids = new Set([layout.ground, ...layout.statics.map(s => s.s)]);
  await Promise.all([...ids].map(prepStatic)); await prepActors();
  stats.loadMs = Math.round(performance.now() - tl); stats.images = ids.size;
  document.getElementById('chip').textContent = `A-lean · ${Q.get('layout') || 'stage ' + state.stage}${state.md ? ' · matchday' : ''}`;
  resize(); fitCamera(); requestAnimationFrame(loop);
  addEventListener('resize', () => { resize(); fitCamera(); });
  window.lean = { stats, cam, state };
  window.__ready = true;
})();
