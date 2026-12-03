// Direction C – shared materials, procedural textures and low-poly geometry helpers.
// Everything here is generated in code: no external models or image files.
import * as THREE from 'three';

export const PALETTES = [
  { name: 'Harbour Town FC', short: 'HTFC', primary: '#1f5fbf', secondary: '#f2c230' },
  { name: 'Crimson Rovers', short: 'CRFC', primary: '#c8282e', secondary: '#ffffff' },
  { name: 'Forest Athletic', short: 'FAFC', primary: '#1d7a46', secondary: '#f4efe0' },
  { name: 'Violet United', short: 'VUFC', primary: '#6a3fb5', secondary: '#39d0c8' },
  { name: 'Evergreen FC', short: 'EFC', primary: '#147D50', secondary: '#FFD466' }, // timeline club (real engine save, seed 7)
];
export const CRESTS = ['shield', 'round', 'diamond'];

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

// ---------- tiled surface textures (v2 detail pass) ----------
// Near-white canvas patterns multiplied by the material colour; UVs are in world units / tile (see box(), gable()).
function tileTex(draw, px = 128) {
  const cv = document.createElement('canvas'); cv.width = cv.height = px; const c = cv.getContext('2d'); draw(c, px);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const rnd0 = (() => { let a = 99; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
const TEX = {
  brick: () => tileTex((c, n) => { c.fillStyle = '#f4ece4'; c.fillRect(0, 0, n, n); const rows = 8, bh = n / rows; for (let r = 0; r < rows; r++) for (let i = -1; i < 4; i++) { const v = 0.8 + rnd0() * 0.14; c.fillStyle = `rgb(${255 * v | 0},${250 * v | 0},${246 * v | 0})`; c.fillRect(i * n / 4 + (r % 2) * n / 8 + 2, r * bh + 2, n / 4 - 4, bh - 4); } }),
  planks: () => tileTex((c, n) => { for (let r = 0; r < 6; r++) { const v = 0.86 + rnd0() * 0.12; c.fillStyle = `rgb(${255 * v | 0},${250 * v | 0},${244 * v | 0})`; c.fillRect(0, r * n / 6, n, n / 6); c.fillStyle = 'rgba(60,35,15,0.45)'; c.fillRect(0, (r + 1) * n / 6 - 3, n, 3); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, r * n / 6, n, 2); } }),
  tiles: () => tileTex((c, n) => { c.fillStyle = '#f2eee8'; c.fillRect(0, 0, n, n); for (let r = 0; r < 5; r++) { const y = r * n / 5; c.fillStyle = 'rgba(70,40,30,0.38)'; c.fillRect(0, y + n / 5 - 4, n, 4); for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(70,40,30,0.22)'; c.fillRect(i * n / 4 + (r % 2) * n / 8, y, 2, n / 5); c.fillStyle = `rgba(255,255,255,${0.1 + rnd0() * 0.15})`; c.fillRect(i * n / 4 + (r % 2) * n / 8 + 3, y + 2, n / 4 - 6, 5); } } }),
  seam: () => tileTex((c, n) => { c.fillStyle = '#f0f0ee'; c.fillRect(0, 0, n, n); for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(40,45,55,0.35)'; c.fillRect(i * n / 4, 0, 3, n); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(i * n / 4 + 3, 0, 2, n); } }),
  panels: () => tileTex((c, n) => { c.fillStyle = '#f2f1ee'; c.fillRect(0, 0, n, n); c.fillStyle = 'rgba(40,40,45,0.28)'; c.fillRect(0, n - 3, n, 3); c.fillRect(n - 3, 0, 3, n); c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 40; i++) c.fillRect(rnd0() * n, rnd0() * n, 3, 3); }),
  render: () => tileTex((c, n) => { c.fillStyle = '#f6f4f0'; c.fillRect(0, 0, n, n); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${rnd0() < 0.5 ? '0,0,0' : '255,255,255'},0.06)`; c.fillRect(rnd0() * n, rnd0() * n, 2, 2); } }),
};
const tiled = (color, tex, tile) => { const m = lam(color, { map: TEX[tex]() }); m.userData.tile = tile; return m; };

export function makeMaterials() {
  const M = {
    grass: lam('#6db24f'), grassOut: lam('#8cb85c'), field1: lam('#c9c46a'), field2: lam('#a6c766'), field3: lam('#d8b86a'),
    path: lam('#e4dccb'), plaza: lam('#d6cfc0'), asphalt: lam('#4b5059'), gravel: lam('#bfae8e'), line: lam('#f7f7f2'),
    wood: tiled('#b07a48', 'planks', 1.4), woodDark: tiled('#6e4a2b', 'planks', 1.2), brick: tiled('#b35a3f', 'brick', 1.6), wall: lam('#f1ece1'), wallWarm: tiled('#e6d4b3', 'render', 3),
    concrete: tiled('#c7c3bb', 'panels', 3), concreteDark: lam('#8f8c86'), glass: lam('#7fb3d5', { emissive: '#000000' }),
    metal: lam('#a9b1ba'), dark: lam('#353a43'), roofGrey: tiled('#6f747c', 'seam', 2), roofRed: tiled('#b9483a', 'tiles', 1.3), white: lam('#fbfbf8'),
    slate: tiled('#5b616b', 'tiles', 1.1), roofTileP: tiled('#1f5fbf', 'tiles', 1.3), roofTileS: tiled('#f2c230', 'tiles', 1.3), frame: lam('#2f343c'), sill: lam('#e8e1d2'),
    clad: tiled('#c48a55', 'planks', 1.0), steel: tiled('#d9dde2', 'seam', 1.5),
    render: tiled('#efe9de', 'render', 3), glassRail: lam('#bfe3f0', { transparent: true, opacity: 0.45 }), hedgeLight: lam('#5aa54a'), soil: tiled('#7b5236', 'planks', 0.8),
    primary: lam('#1f5fbf'), secondary: lam('#f2c230'), primaryDark: lam('#123a75'),
    lamp: lam('#fffbe0', { emissive: '#000000' }), led: lam('#1f5fbf', { emissive: '#000000' }),
    orange: lam('#f08a24'), sand: lam('#e3cf98'), rubber: lam('#c55a3b'), gold: lam('#e3b33b', { emissive: '#2a1d00' }),
    solar: lam('#2c3d66'), water: lam('#5aa6c9'), hedge: lam('#3f8a3c'), red: lam('#d64545'), teal: lam('#3fb6a8'), yellow: lam('#f2c94c'),
  };
  M.crestTex = new THREE.CanvasTexture(document.createElement('canvas'));
  M.signTex = new THREE.CanvasTexture(document.createElement('canvas'));
  M.boardTex = new THREE.CanvasTexture(document.createElement('canvas'));
  for (const t of [M.crestTex, M.signTex, M.boardTex]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
  M.crest = new THREE.MeshLambertMaterial({ map: M.crestTex, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide });
  M.sign = new THREE.MeshLambertMaterial({ map: M.signTex, emissiveMap: M.signTex, emissive: '#000000' });
  M.board = new THREE.MeshLambertMaterial({ map: M.boardTex, emissiveMap: M.boardTex, emissive: '#000000' });
  M.pitch = [1, 2, 3, 4].map(q => { const t = pitchTexture(q, 30, 20); return new THREE.MeshLambertMaterial({ map: t }); });
  M.mini = [1, 2, 3, 4].map(q => new THREE.MeshLambertMaterial({ map: pitchTexture(q, 18, 12, true) }));
  M.cage = new THREE.MeshLambertMaterial({ map: pitchTexture(4, 12, 8, true, '#3f9a5a') });
  for (const m of [M.crest, M.sign, M.board, M.cage, ...M.pitch, ...M.mini]) m.userData.noCast = true; // flat decals: no shadow casting
  return M;
}

export function applyPalette(M, pal, crest, slogan) {
  M.primary.color.set(pal.primary); M.secondary.color.set(pal.secondary);
  M.roofTileP.color.set(pal.primary).multiplyScalar(0.85); M.roofTileS.color.set(pal.secondary);
  M.primaryDark.color.set(pal.primary).multiplyScalar(0.6);
  M.led.color.set(pal.primary);
  drawCrest(M.crestTex.image, pal, crest); M.crestTex.needsUpdate = true;
  drawSign(M.signTex.image, pal, crest); M.signTex.needsUpdate = true;
  drawBoard(M.boardTex.image, pal, slogan); M.boardTex.needsUpdate = true;
}

function crestPath(ctx, shape, cx, cy, r) {
  ctx.beginPath();
  if (shape === 'round') ctx.arc(cx, cy, r, 0, Math.PI * 2);
  else if (shape === 'diamond') { ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); }
  else { ctx.moveTo(cx - r * 0.82, cy - r * 0.88); ctx.lineTo(cx + r * 0.82, cy - r * 0.88); ctx.lineTo(cx + r * 0.82, cy - r * 0.05); ctx.quadraticCurveTo(cx + r * 0.78, cy + r * 0.62, cx, cy + r); ctx.quadraticCurveTo(cx - r * 0.78, cy + r * 0.62, cx - r * 0.82, cy - r * 0.05); }
  ctx.closePath();
}
function drawCrestAt(ctx, pal, shape, cx, cy, r) {
  crestPath(ctx, shape, cx, cy, r); ctx.fillStyle = pal.primary; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = pal.secondary; ctx.fillRect(cx - r, cy - r * 0.12, r * 2, r * 0.3);
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.42, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  crestPath(ctx, shape, cx, cy, r); ctx.lineWidth = r * 0.12; ctx.strokeStyle = pal.secondary; ctx.stroke();
  ctx.fillStyle = pal.secondary; ctx.font = `900 ${r * 0.34}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(pal.short.slice(0, 4), cx, cy + r * 0.48);
}
function drawCrest(cv, pal, shape) {
  cv.width = 256; cv.height = 256; const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 256, 256);
  drawCrestAt(ctx, pal, shape, 128, 128, 112);
}
function drawSign(cv, pal, shape) {
  cv.width = 512; cv.height = 96; const ctx = cv.getContext('2d');
  ctx.fillStyle = '#14213d'; ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = pal.secondary; ctx.fillRect(0, 86, 512, 10);
  drawCrestAt(ctx, pal, shape, 52, 46, 36);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 40px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillText(pal.name.toUpperCase(), 104, 46, 395);
}
function drawBoard(cv, pal, slogan) {
  cv.width = 512; cv.height = 128; const ctx = cv.getContext('2d');
  ctx.fillStyle = pal.primary; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = pal.secondary; ctx.fillRect(0, 0, 512, 12); ctx.fillRect(0, 116, 512, 12);
  ctx.fillStyle = pal.secondary; ctx.font = '900 52px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(slogan, 256, 66, 480);
}

function pitchTexture(q, W, H, mini = false, base) {
  const s = 24, cv = document.createElement('canvas'); cv.width = W * s; cv.height = H * s;
  const ctx = cv.getContext('2d');
  const g1 = base || ['#7fae4c', '#6fae4f', '#4fa552', '#3f9d52'][q - 1], g2 = shade(g1, q >= 3 ? 0.88 : 0.93);
  ctx.fillStyle = g1; ctx.fillRect(0, 0, cv.width, cv.height);
  const n = mini ? 6 : 12; for (let i = 0; i < n; i += 2) { ctx.fillStyle = g2; ctx.fillRect(i * cv.width / n, 0, cv.width / n, cv.height); }
  if (q === 1) { // worn patches
    ctx.fillStyle = 'rgba(150,120,70,0.55)';
    for (const [x, y, r] of [[0.5, 0.5, 0.09], [0.12, 0.5, 0.07], [0.88, 0.5, 0.07], [0.3, 0.3, 0.04], [0.65, 0.7, 0.05]]) { ctx.beginPath(); ctx.ellipse(x * cv.width, y * cv.height, r * cv.width, r * cv.height * 1.4, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = s * 0.18; const m = s * 1.0;
  ctx.strokeRect(m, m, cv.width - 2 * m, cv.height - 2 * m);
  ctx.beginPath(); ctx.moveTo(cv.width / 2, m); ctx.lineTo(cv.width / 2, cv.height - m); ctx.stroke();
  ctx.beginPath(); ctx.arc(cv.width / 2, cv.height / 2, cv.height * 0.16, 0, Math.PI * 2); ctx.stroke();
  const bw = cv.width * 0.14, bh = cv.height * 0.5;
  ctx.strokeRect(m, (cv.height - bh) / 2, bw, bh); ctx.strokeRect(cv.width - m - bw, (cv.height - bh) / 2, bw, bh);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function shade(hex, k) { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); }

// ---------- geometry helpers (all add to a parent Object3D; y = base height) ----------
const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
/** Unit box whose UVs are in world units / tile, so tiled materials (brick, planks, tiles) keep their scale on any box size. */
function tiledBox(w, h, d, t) {
  const g = unitBox.clone(), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
}
export function box(p, w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) {
  const tile = mat.userData && mat.userData.tile;
  const m = new THREE.Mesh(tile ? tiledBox(w, h, d, tile) : unitBox, mat); if (tile) m.userData.own = true;
  m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m;
}
const cylCache = new Map();
export function cyl(p, rTop, rBot, h, seg, mat, x = 0, y = 0, z = 0) {
  const k = `${rTop}|${rBot}|${seg}`; let g = cylCache.get(k);
  if (!g) { g = new THREE.CylinderGeometry(rTop, rBot, 1, seg).translate(0, 0.5, 0); cylCache.set(k, g); }
  const m = new THREE.Mesh(g, mat); m.scale.y = h; m.position.set(x, y, z); p.add(m); return m;
}
export function gable(p, w, d, h, mat, x, y, z, ry = 0) { // ridge along local x
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
  const tile = mat.userData && mat.userData.tile; if (tile) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) / tile, uv.getX(i) / tile); } // swap: tile rows run parallel to the eaves
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m;
}
export function pyramid(p, r, h, mat, x, y, z, seg = 4) {
  const g = new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0); if (seg === 4) g.rotateY(Math.PI / 4);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); p.add(m); return m;
}
export function plane(p, w, d, mat, x, y, z, ry = 0) {
  const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m;
}
export function vplane(p, w, h, mat, x, y, z, ry = 0) { // vertical decal facing +z (local)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y + h / 2, z); m.rotation.y = ry; p.add(m); return m;
}
export function dome(p, r, mat, x, y, z, sx = 1, sz = 1) {
  const g = new THREE.SphereGeometry(r, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.scale.set(sx, 0.6, sz); p.add(m); return m;
}
export function halfCyl(p, r, len, mat, x, y, z, ry = 0) { // barrel roof, axis along local x
  const g = new THREE.CylinderGeometry(r, r, len, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m;
}

/** A generic flat-roof block with window bands on all four sides. */
export function block(p, M, { x = 0, z = 0, w, d, floors = 1, fh = 3, y = 0, wall = M.wall, roof = M.roofGrey, glass = M.glass, band = null, win = 0.55, ry = 0 }) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  const H = floors * fh;
  box(g, w, H, d, wall);
  box(g, w + 0.3, 0.35, d + 0.3, roof, 0, H, 0);
  for (let f = 0; f < floors; f++) {
    const wy = f * fh + fh * 0.32, wh = fh * win;
    box(g, w + 0.08, wh, d * 0.92 - 0.6, glass, 0, wy, 0);
    box(g, w * 0.92 - 0.6, wh, d + 0.08, glass, 0, wy, 0);
    if (band && f < floors - 1) box(g, w + 0.12, 0.25, d + 0.12, band, 0, (f + 1) * fh - 0.15, 0);
    // v2 detail: mullions + sills so window bands read as individual windows at close range
    const fr = M.frame || M.dark, sill = M.sill || M.white;
    for (let u = -w / 2 + 1.6; u < w / 2 - 0.5; u += 1.6) for (const s of [-1, 1]) box(g, 0.14, wh, 0.2, fr, u, wy, s * (d / 2 + 0.04));
    for (let u = -d / 2 + 1.6; u < d / 2 - 0.5; u += 1.6) for (const s of [-1, 1]) box(g, 0.2, wh, 0.14, fr, s * (w / 2 + 0.04), wy, u);
    box(g, w * 0.92 - 0.4, 0.1, d + 0.3, sill, 0, wy - 0.1, 0); box(g, w + 0.3, 0.1, d * 0.92 - 0.4, sill, 0, wy - 0.1, 0);
  }
  // parapet + plinth
  for (const s of [-1, 1]) { box(g, w + 0.3, 0.55, 0.22, wall, 0, H + 0.35, s * (d / 2 + 0.04)); box(g, 0.22, 0.55, d + 0.3, wall, s * (w / 2 + 0.04), H + 0.35, 0); }
  box(g, w + 0.16, 0.45, d + 0.16, M.concreteDark || wall, 0, 0, 0);
  return g;
}

/** A person: legs (part 2), shirt (part 0), head (part 1) – one geometry; colours resolved in shader. */
export function personGeometry(simple = false) {
  const parts = [];
  const add = (w, h, d, y, part) => { const g = new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, 0).toNonIndexed(); g.deleteAttribute('uv'); const n = g.attributes.position.count; g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1)); parts.push(g); };
  if (simple) { add(0.42, 0.85, 0.3, 0, 0); add(0.28, 0.28, 0.28, 0.85, 1); }
  else { add(0.36, 0.42, 0.24, 0, 2); add(0.44, 0.5, 0.28, 0.42, 0); add(0.28, 0.28, 0.28, 0.92, 1); }
  return mergeSimple(parts);
}
export function mergeSimple(geos) {
  const names = Object.keys(geos[0].attributes); const out = new THREE.BufferGeometry();
  for (const n of names) {
    const it = geos[0].attributes[n].itemSize; const total = geos.reduce((s, g) => s + g.attributes[n].array.length, 0);
    const arr = new Float32Array(total); let o = 0; for (const g of geos) { arr.set(g.attributes[n].array, o); o += g.attributes[n].array.length; }
    out.setAttribute(n, new THREE.BufferAttribute(arr, it));
  }
  return out;
}
export function carGeometry(bus = false) {
  const parts = [];
  const add = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z).toNonIndexed(); g.deleteAttribute('uv'); const n = g.attributes.position.count; const col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); parts.push(g); };
  const W = [0.12, 0.12, 0.13], G = [0.28, 0.34, 0.42], B = [1, 1, 1];
  if (bus) {
    add(2.1, 2.3, 7.6, 0, 0.35, 0, B); add(2.14, 0.7, 6.6, 0, 1.35, -0.2, G); add(2.14, 0.9, 0.06, 0, 1.2, 3.8, G);
    for (const z of [-2.6, 2.4]) for (const x of [-1.0, 1.0]) add(0.3, 0.7, 0.7, x, 0, z, W);
  } else {
    add(1.5, 0.6, 3.2, 0, 0.25, 0, B); add(1.3, 0.55, 1.6, 0, 0.85, -0.2, G);
    for (const z of [-1.0, 1.0]) for (const x of [-0.72, 0.72]) add(0.18, 0.5, 0.5, x, 0, z, W);
  }
  return mergeSimple(parts);
}

/** Lambert material for instanced people with crowd bob + Mexican-wave in the vertex shader. */
export function peopleMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const u = { uTime: { value: 0 }, uAmp: { value: 0 }, uWave: { value: 0 }, uWavePhase: { value: 0 } };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPart;\nuniform float uTime, uAmp, uWave, uWavePhase;')
      .replace('#include <color_vertex>', `
#ifdef USE_INSTANCING_COLOR
  float hh = fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);
  vec3 skin = mix(vec3(0.97, 0.79, 0.64), vec3(0.36, 0.23, 0.15), hh * hh);
  vec3 shorts = instanceColor.xyz * 0.25 + vec3(0.06);
  vColor = aPart < 0.5 ? instanceColor.xyz : (aPart < 1.5 ? skin : shorts);
#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  {
    float ph = fract(sin(float(gl_InstanceID) * 78.233) * 43758.5453) * 6.2831;
    vec2 ip = instanceMatrix[3].xz;
    float ang = atan(ip.y, ip.x);
    float w = uWave * smoothstep(0.82, 1.0, cos(ang - uWavePhase));
    transformed.y += uAmp * max(0.0, sin(uTime * 7.0 + ph)) * 0.22 + w * 0.5;
  }
#endif`);
  };
  return m;
}
/** Flag cloth: instanced plane with a travelling sine wave (flat shading picks up the folds). */
export function flagMaterial(map) {
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
  const u = { uTime: { value: 0 }, uAmp: { value: 1 } }; m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  float fx = position.x;
  float fph = float(gl_InstanceID) * 1.7;
  transformed.z += uAmp * sin(fx * 3.2 - uTime * 4.0 + fph) * 0.16 * fx;
  transformed.y += uAmp * sin(fx * 2.0 - uTime * 3.0 + fph) * 0.04 * fx;`);
  };
  return m;
}
