/* Football Club Inc – grounds sprite catalog, "A + C" (build-time only, never shipped as code).
 *
 * Every entry is drawn at the GAME's own plot size (game/grounds.ts: GROUND_FACILITIES, OFFICE_PLOTS, ACADEMY_PLOT,
 * SERVICE_PLOTS, stand/stadium geometry) with its origin at the plot's back corner (x = 0, y = 0).
 * World units are the game's tiles; A's projection (64 x 32 px per tile, 34 px per height unit) is exactly the game's
 * project() (34 x 17 px per tile) times 32/17, so a sprite baked here lands 1:1 on the game's plot.
 * Levels follow visualTier(): tier t is baked at the first real level of that tier, TIER_STEPS = [1, 3, 6, 12].
 *
 * Style = direction A (geometry, palette, light model; ./src-a verbatim) + direction C's extra geometry
 * (plinths, parapets, canopies, porches, chimneys, roof units, planters, benches, bins, signage boards) + only the
 * C surface textures that read at phone zoom (./hybrid.js: brick bond, roof tiles, boards, window frames).
 * All colours that depend on the club are A's pal.primary / pal.secondary, so the K/P/S recolour stays exact.
 * Crests, club names, signage text and flags are recorded as vector by bake.js and never baked into pixels.
 */
'use strict';
const TIER_STEPS = [1, 3, 6, 12];
const CLUB = 'RIVERSIDE FC';            // sentinel: bake.js records it as {club} text, runtime prints the real short name
const log2 = Math.log2;
const standDepth = lv => 0.8 + log2(lv + 1) * 0.45;          // game/grounds.ts standGeometry().depth
const lockersDepth = lv => 2.3 + (lv > 0 ? 1 - 1 / (lv + 1) : 0); // facilityGeometry('lockers').depth
const parkingDepth = lv => 3 + log2(lv + 1) * 0.8;            // Grounds.tsx: sp.d += log2(lv + 1) * 0.8
const CLUBHOUSE_W = [0, 3, 3.6, 4.4, 5];                      // facilityGeometry('clubhouse').width

/* ---------------- shared C-style geometry helpers (A primitives only) ---------------- */
const STONE = '#C9C1AE', PAVE = '#E6DCC6', DARK = '#2f3a52', STEEL2 = '#8b94a3', HIVIS = '#E9D22B';
function plinth(x, y, w, d, h = 0.12, col = STONE) { box(x - 0.06, y - 0.06, 0, w + 0.12, d + 0.12, h, col, { lw: 0.5, rim: false }); }
function pad(x, y, w, d, col = PAVE) { quad(x, y, w, d, 0.005, col, shade(col, -0.12), 0.5); }
function postL(x, y, z0, z1, col = '#8e97a6', lw = 1.1) { line(P3(x, y, z0), P3(x, y, z1), col, lw); }
/* entrance canopy over the L face (front, y + d side): thin slab with two posts */
function canopyL(x, y, w, z, depth, col, posts = true) {
  if (posts) { postL(x + 0.08, y + depth - 0.06, 0, z); postL(x + w - 0.08, y + depth - 0.06, 0, z); }
  box(x, y, z, w, depth, 0.07, col, { lw: 0.5 });
}
function canopyR(x, y, d, z, depth, col, posts = true) {
  if (posts) { postL(x + depth - 0.06, y + 0.08, 0, z); postL(x + depth - 0.06, y + d - 0.08, 0, z); }
  box(x, y, z, depth, d, 0.07, col, { lw: 0.5 });
}
function planter(x, y, w, axis = 'x') { const bw = axis === 'x' ? w : 0.28, bd = axis === 'x' ? 0.28 : w; box(x, y, 0, bw, bd, 0.16, '#B8AE98', { lw: 0.4, rim: false }); const n = Math.max(1, Math.round(w / 0.45)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; at(axis === 'x' ? x + w * t : x + 0.14, axis === 'x' ? y + 0.14 : y + w * t, 0.16, c => { c.fillStyle = '#4E9E58'; c.beginPath(); c.arc(0, -2.4, 3.6, 0, 7); c.fill(); c.fillStyle = '#7CC573'; c.beginPath(); c.arc(-1, -3.6, 1.8, 0, 7); c.fill(); }); } }
function benchX(x, y) { box(x, y, 0.14, 0.6, 0.16, 0.05, C.wood, { lw: 0.4, rim: false }); postL(x + 0.05, y + 0.14, 0, 0.14, '#5b6478', 0.8); postL(x + 0.55, y + 0.14, 0, 0.14, '#5b6478', 0.8); }
function bin(x, y, col = '#3d6b4e') { box(x, y, 0, 0.16, 0.16, 0.26, col, { lw: 0.4 }); }
function bollards(x, y, n, dx, dy) { for (let i = 0; i < n; i++) box(x + dx * i, y + dy * i, 0, 0.07, 0.07, 0.2, '#5b6478', { lw: 0.3, rim: false }); }
function chimney(x, y, z, h = 0.5) { box(x, y, z, 0.24, 0.24, h, C.brick, { lw: 0.5 }); box(x - 0.03, y - 0.03, z + h, 0.3, 0.3, 0.05, '#9a8f84', { lw: 0.4 }); }
function lampPost(x, y) { lamp(x, y, false); }
function dish(x, y, z, r = 5) { at(x, y, z, c => { c.strokeStyle = '#8b94a3'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -4); c.stroke(); c.save(); c.translate(0, -6); c.rotate(-0.5); c.fillStyle = '#eef1f5'; c.strokeStyle = '#9aa3b1'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0, 0, r, r * 0.55, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#c9d0da'; c.beginPath(); c.ellipse(0.6, 0.3, r * 0.6, r * 0.3, 0, 0, 7); c.fill(); c.restore(); }); }
function mast(x, y, z, h, col = '#9aa3b1') { line(P3(x, y, z), P3(x, y, z + h), col, 1.1); for (let k = 1; k < 4; k++) line(P3(x - 0.06, y, z + h * k / 4), P3(x + 0.06, y, z + h * k / 4), col, 0.7); at(x, y, z + h, c => { c.fillStyle = '#ff5a4d'; c.beginPath(); c.arc(0, -1, 1.2, 0, 7); c.fill(); }); }
function signBoard(face, x, y, z, w, d, h, text, bg, fg, u0, u1, v0, v1) {
  onFace(face, x, y, z, w, d, h, c => { c.fillStyle = bg; c.beginPath(); c.roundRect(u0, v0, u1 - u0, v1 - v0, 0.05); c.fill(); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(u0, v0, u1 - u0, 0.03); if (text) faceText(c, text, (u0 + u1) / 2, (v0 + v1) / 2 + 0.01, Math.min(0.2, (v1 - v0) * 0.62), fg); });
}
function ledScreen(face, x, y, z, w, d, h, u0, u1, v0, v1, pal) {
  onFace(face, x, y, z, w, d, h, c => { c.fillStyle = '#121a2e'; c.fillRect(u0, v0, u1 - u0, v1 - v0); c.fillStyle = rgba(pal.primary, 0.9); c.fillRect(u0 + 0.05, v0 + 0.05, (u1 - u0) * 0.45, v1 - v0 - 0.1); c.fillStyle = 'rgba(120,200,255,0.55)'; c.fillRect(u0 + (u1 - u0) * 0.52, v0 + 0.05, (u1 - u0) * 0.43, v1 - v0 - 0.1); crest(c, u0 + (u1 - u0) * 0.24, (v0 + v1) / 2, Math.min(0.18, (v1 - v0) * 0.32), pal); });
}
function portaloo(x, y, col) { box(x, y, 0, 0.42, 0.42, 0.72, col, { lw: 0.5 }); box(x - 0.02, y - 0.02, 0.72, 0.46, 0.46, 0.05, '#eef1f5', { lw: 0.4 }); onFace('L', x, y, 0, 0.42, 0.42, 0.72, c => { c.fillStyle = shade(col, -0.18); c.fillRect(0.08, 0.12, 0.26, 0.6); c.fillStyle = '#e8eef4'; c.fillRect(0.12, 0.18, 0.18, 0.06); c.fillStyle = '#d33'; c.fillRect(0.27, 0.4, 0.04, 0.05); }); }
function gazebo(x, y, w, d, colA, colB, z = 0.62) {
  for (const [px, py] of [[x, y + d], [x + w, y + d], [x + w, y], [x, y]]) postL(px, py, 0, z, '#9aa3b1', 0.9);
  const n = 4;
  for (let i = 0; i < n; i++) { const u0 = x + w * i / n, u1 = x + w * (i + 1) / n; poly([P3(u0, y, z), P3(u1, y, z), P3(u1, y + d / 2, z + 0.28), P3(u0, y + d / 2, z + 0.28)], shade(i % 2 ? colA : colB, -0.15)); poly([P3(u0, y + d, z), P3(u1, y + d, z), P3(u1, y + d / 2, z + 0.28), P3(u0, y + d / 2, z + 0.28)], i % 2 ? colA : colB, rgba('#000', 0.1), 0.4); }
  for (let i = 0; i < n; i++) { const u0 = x + w * i / n; poly([P3(u0, y + d, z), P3(u0 + w / n, y + d, z), P3(u0 + w / n * 0.5, y + d, z - 0.1)], i % 2 ? colA : colB); }
}
function crate(x, y, z, s = 0.32) { box(x, y, z, s, s, s * 0.8, '#B9875A', { lw: 0.4 }); onFace('L', x, y, z, s, s, s * 0.8, c => { c.strokeStyle = 'rgba(90,50,20,.35)'; c.lineWidth = 0.02; c.strokeRect(0.03, 0.03, s - 0.06, s * 0.8 - 0.06); c.beginPath(); c.moveTo(0.03, 0.03); c.lineTo(s - 0.03, s * 0.8 - 0.03); c.stroke(); }); }
function rollerDoor(c, u0, u1, v0, v1) { c.fillStyle = '#AEB5C2'; c.fillRect(u0, v0, u1 - u0, v1 - v0); c.fillStyle = 'rgba(60,70,90,0.3)'; for (let v = v0 + 0.08; v < v1; v += 0.08) c.fillRect(u0, v, u1 - u0, 0.015); c.fillStyle = '#5b6478'; c.fillRect(u0 - 0.03, v0 - 0.05, u1 - u0 + 0.06, 0.05); }
function door(c, u, v1, w = 0.32, h = 0.55, col = '#3c2a22') { c.fillStyle = col; c.fillRect(u, v1 - h, w, h); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(u + 0.04, v1 - h + 0.06, w * 0.35, h * 0.4); }

/* ---------------- pitches (game orientation: long axis along y, goals at the y ends) ---------------- */
function pitchV(o) {
  const { x, y, w, d, lv } = o;
  const g1 = ['#9CC46E', '#7FC46A', '#6DC15E', '#5DBE57'][lv - 1], g2 = shade(g1, -0.08);
  quad(x - 0.35, y - 0.35, w + 0.7, d + 0.7, 0, o.apron || (lv >= 3 ? '#4E9A4B' : '#7AB862'));
  quad(x, y, w, d, 0, g1);
  const n = lv >= 3 ? 12 : 8;
  for (let i = 0; i < n; i += 2) quad(x, y + d * i / n, w, d / n, 0, g2);
  if (lv >= 4) for (let j = 0; j < 6; j += 2) quad(x + w * j / 6, y, w / 6, d, 0, 'rgba(255,255,255,0.05)');
  if (lv === 1) { const r = rng(x * 31 + y + 7); for (let i = 0; i < 9; i++) ellipseG(x + 0.6 + r() * (w - 1.2), y + 0.6 + r() * (d - 1.2), 0.2 + r() * 0.3, 0.25 + r() * 0.5, 0, 'rgba(176,150,96,0.55)'); ellipseG(x + w / 2, y + 0.7, 0.9, 0.6, 0, 'rgba(176,150,96,0.6)'); ellipseG(x + w / 2, y + d - 0.7, 0.9, 0.6, 0, 'rgba(176,150,96,0.6)'); }
  const lc = lv === 1 ? 'rgba(255,255,255,0.65)' : '#ffffff', lw = 1.1 * (lv === 1 ? 0.8 : 1), m = 0.3;
  quad(x + m, y + m, w - 2 * m, d - 2 * m, 0, null, lc, lw);
  line(P3(x + m, y + d / 2, 0), P3(x + w - m, y + d / 2, 0), lc, lw);
  ringG(x + w / 2, y + d / 2, w * 0.13, 0, lc, lw);
  const bw = w * 0.5, bd = d * 0.15;
  quad(x + (w - bw) / 2, y + m, bw, bd, 0, null, lc, lw); quad(x + (w - bw) / 2, y + d - m - bd, bw, bd, 0, null, lc, lw);
  quad(x + (w - bw * 0.45) / 2, y + m, bw * 0.45, bd * 0.4, 0, null, lc, lw); quad(x + (w - bw * 0.45) / 2, y + d - m - bd * 0.4, bw * 0.45, bd * 0.4, 0, null, lc, lw);
  goalV(x + w / 2, y + m - 0.02, 'N', 0.8); goalV(x + w / 2, y + d - m + 0.02, 'S', 0.8);
}
function goalV(x, y, side, s) {
  const hw = 0.55 * s, hh = 0.32 * s, dd = 0.25 * s * (side === 'N' ? -1 : 1);
  const a = P3(x - hw, y, 0), b = P3(x + hw, y, 0), at_ = P3(x - hw, y, hh), bt = P3(x + hw, y, hh);
  poly([a, P3(x - hw, y + dd, 0), P3(x + hw, y + dd, 0), b], 'rgba(255,255,255,0.25)');
  poly([at_, P3(x - hw, y + dd, hh * 0.5), P3(x + hw, y + dd, hh * 0.5), bt], 'rgba(255,255,255,0.3)', 'rgba(255,255,255,.6)', 0.5);
  line(a, at_, '#fff', 1.4); line(b, bt, '#fff', 1.4); line(at_, bt, '#fff', 1.4);
}
function trainingPitch(lv) {
  return o => {
    pitchV({ x: 0, y: 0, w: 6, d: 8, lv });
    if (lv >= 2) { dugoutV(-0.32, 2.6); }                                    // C: dugout / shelter on the touchline
    if (lv >= 3) { for (const [x, y] of [[-0.45, -0.45], [6.3, -0.45], [-0.45, 8.3], [6.3, 8.3]]) postL(x, y, 0, 0.55, '#f4f4f4', 1); line(P3(-0.45, -0.45, 0.55), P3(6.3, -0.45, 0.55), 'rgba(255,255,255,.8)', 0.6); line(P3(6.3, -0.45, 0.55), P3(6.3, 8.3, 0.55), 'rgba(255,255,255,.8)', 0.6); }
  };
}
function dugoutV(x, y) { box(x, y, 0, 0.28, 1.1, 0.42, '#E9EDF2', { lw: 0.5 }); onFace('R', x, y, 0, 0.28, 1.1, 0.42, c => { c.fillStyle = DARK; c.fillRect(0.08, 0.1, 0.94, 0.28); }); }

/* ---------------- parking (cars are live actors in the game: lots are baked empty) ---------------- */
function parkingLot(w, d, lv) {
  quad(0, 0, w, d, 0, lv === 1 ? '#CDBE9C' : C.asphalt, lv === 1 ? '#b5a57f' : '#4a5260', 0.8);
  if (lv === 1) { const r = rng(5); for (let i = 0; i < 40; i++) ellipseG(r() * w, r() * d, 0.08, 0.05, 0, 'rgba(120,100,70,.4)'); for (let u = 0.2; u < w; u += 0.9) box(u, d - 0.12, 0, 0.12, 0.08, 0.12, '#8E5D36', { lw: 0.3, rim: false }); return; }
  for (let j = 0; j < Math.floor(d / 1.7); j++) for (let u = 0.15; u < w - 0.4; u += 0.7) line(P3(u, 0.25 + j * 1.7 - 0.1, 0), P3(u, 0.25 + j * 1.7 + 1.1, 0), 'rgba(255,255,255,.7)', 0.6);
  quad(0.2, d - 0.55, w - 0.4, 0.25, 0.01, 'rgba(255,255,255,0.12)');
  if (lv >= 2) { box(-0.05, d - 0.08, 0, w + 0.1, 0.08, 0.1, '#DDE2E8', { lw: 0.3, rim: false }); }
  if (lv >= 3) { for (let u = 1; u < w; u += 3) lampPost(u, d - 0.15); box(w - 0.9, 0.15, 0, 0.6, 0.45, 0.5, '#E9EDF2', { lw: 0.5 }); onFace('L', w - 0.9, 0.15, 0, 0.6, 0.45, 0.5, c => { c.fillStyle = DARK; c.fillRect(0.1, 0.1, 0.4, 0.22); }); }
}

/* ---------------- stands (A's stand(): game sides, game depth per tier) ---------------- */
const STAND_SIDE = { north: 'N', south: 'S', west: 'W', east: 'E' };
function standPlot(k, lv) { const dep = standDepth(lv); return k === 'north' || k === 'south' ? { w: 6, d: dep } : { w: dep, d: 8 }; }

/* ---------------- new: VIP box (behind north stand, game plot 2.4 x 0.7) ---------------- */
function vipBox(t) {
  return o => {
    const { pal } = o, w = 2.4, d = 0.7, base = [0, 1.3, 1.9, 2.5, 3.1][t], h = [0, 0.55, 0.6, 0.95, 1.05][t];
    shadow(0, 0, w, d, base + h, 0.12);
    for (const u of [0.15, w - 0.15]) for (const v of [0.12, d - 0.12]) postL(u, v, 0, base, '#7d8796', 1.6);           // steel frame
    if (t >= 2) { line(P3(0.15, d - 0.12, 0), P3(w - 0.15, d - 0.12, base), 'rgba(110,120,140,.8)', 0.8); line(P3(w - 0.15, d - 0.12, 0), P3(0.15, d - 0.12, base), 'rgba(110,120,140,.8)', 0.8); }
    box(-0.05, -0.05, base - 0.12, w + 0.1, d + 0.1, 0.12, '#2b3550', { lw: 0.5 });
    box(0, 0, base, w, d, h, '#1D2744', { top: '#2b3550' });
    onFace('L', 0, 0, base, w, d, h, c => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a9dbf3'); g.addColorStop(1, '#5f97c3'); c.fillStyle = g; c.fillRect(0.08, 0.1, w - 0.16, h - 0.2); c.fillStyle = 'rgba(255,220,150,0.45)'; c.fillRect(0.08, h * 0.55, w - 0.16, h * 0.35 - 0.1); c.fillStyle = 'rgba(255,255,255,0.5)'; for (let u = 0.3; u < w; u += 0.3) c.fillRect(u, 0.1, 0.02, h - 0.2); c.fillStyle = C.gold; c.fillRect(0, 0, w, 0.06); });
    onFace('R', 0, 0, base, w, d, h, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, d, h); crest(c, d / 2, h / 2, Math.min(0.22, h * 0.32), pal); });
    if (t >= 2) { box(0.1, d, base, w - 0.2, 0.28, 0.05, '#e8ecf1', { lw: 0.4 }); line(P3(0.1, d + 0.28, base + 0.22), P3(w - 0.1, d + 0.28, base + 0.22), 'rgba(200,230,250,.9)', 1.2); } // balcony + glass rail
    if (t >= 3) { box(-0.1, -0.1, base + h, w + 0.2, d + 0.25, 0.1, '#f2f4f7', { lw: 0.5 }); onFace('L', -0.1, -0.1, base + h, w + 0.2, d + 0.25, 0.1, c => { c.fillStyle = C.gold; c.fillRect(0, 0, w + 0.2, 0.1); }); }
    if (t >= 4) { for (const u of [0.45, 1.2, 1.95]) at(u, 0.3, base + h + 0.1, c => { c.strokeStyle = '#888'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -6); c.stroke(); c.fillStyle = C.gold; c.beginPath(); c.moveTo(-5, -5); c.lineTo(0, -8.5); c.lineTo(5, -5); c.closePath(); c.fill(); }); signBoard('L', 0, 0, base - 0.12, w, d, 0.12, 'VIP', DARK, C.gold, w / 2 - 0.3, w / 2 + 0.3, 0.0, 0.12); }
  };
}

/* ---------------- new: SoMe centre (social, 2 x 2) ---------------- */
function socialArt(t) {
  return o => {
    const { pal } = o, teal = '#2BB3A8';
    pad(0.1, 1.45, 1.8, 0.45);
    if (t === 1) {
      shadow(0.3, 0.3, 1.3, 1, 0.8);
      box(0.3, 0.3, 0, 1.3, 1, 0.75, '#E9EDF2');
      onFace('L', 0.3, 0.3, 0, 1.3, 1, 0.75, c => { windows(c, 0.15, 0.75, 0.15, 0.5, 2, 1, C.glass); door(c, 0.88, 0.75, 0.28, 0.55, DARK); c.fillStyle = teal; c.fillRect(0, 0, 1.3, 0.08); });
      flatRoof(0.3, 0.3, 0.75, 1.3, 1, '#cfd5dd', 0.08);
      mast(1.4, 0.45, 0.83, 0.9);
      at(0.4, 1.7, 0, c => { c.strokeStyle = '#5b6478'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-2, 0); c.lineTo(0, -13); c.lineTo(2, 0); c.moveTo(0, -13); c.lineTo(0, 0); c.stroke(); c.strokeStyle = '#fff8d8'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -16, 3.2, 0, 7); c.stroke(); }); // ring light on tripod
      signBoard('L', 0.3, 0.3, 0, 1.3, 1, 0.75, 'SOME', teal, '#fff', 0.1, 0.7, 0.56, 0.72);
    } else if (t === 2) {
      shadow(0.2, 0.3, 1.6, 0.9, 0.9);
      box(0.2, 0.3, 0, 1.6, 0.9, 0.8, teal);
      onFace('L', 0.2, 0.3, 0, 1.6, 0.9, 0.8, c => { c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 0.03; for (let u = 0.1; u < 1.6; u += 0.12) { c.beginPath(); c.moveTo(u, 0); c.lineTo(u, 0.8); c.stroke(); } c.fillStyle = C.glass; c.fillRect(0.15, 0.2, 0.8, 0.42); door(c, 1.15, 0.8, 0.3, 0.6, DARK); });
      ledScreen('R', 0.2, 0.3, 0, 1.6, 0.9, 0.8, 0.1, 0.8, 0.12, 0.55, pal);
      flatRoof(0.2, 0.3, 0.8, 1.6, 0.9, '#d5dae1', 0.06);
      dish(0.6, 0.6, 0.86, 4.5); mast(1.6, 0.45, 0.86, 1.0);
      signBoard('L', 0.2, 0.3, 0.8, 1.6, 0.9, 0.22, 'SOCIAL MEDIA', DARK, '#fff', 0.05, 1.55, 0.0, 0.2);
    } else {
      const h = t === 3 ? 1.2 : 1.9;
      shadow(0.1, 0.2, 1.8, 1.25, h);
      plinth(0.1, 0.2, 1.8, 1.25);
      box(0.1, 0.2, 0, 1.8, 1.25, h, C.glass, { top: '#e8ecf1' });
      onFace('L', 0.1, 0.2, 0, 1.8, 1.25, h, c => { c.fillStyle = 'rgba(255,255,255,.35)'; for (let u = 0.3; u < 1.8; u += 0.3) c.fillRect(u, 0, 0.025, h); for (let v = 0.4; v < h; v += 0.4) c.fillRect(0, v, 1.8, 0.025); c.fillStyle = teal; c.fillRect(0, 0, 1.8, 0.1); door(c, 0.75, h, 0.32, 0.55, DARK); });
      ledScreen('R', 0.1, 0.2, 0, 1.8, 1.25, h, 0.08, 1.17, 0.18, h * 0.62, pal);
      flatRoof(0.1, 0.2, h, 1.8, 1.25, '#dfe4ea', 0.1);
      dish(0.5, 0.55, h + 0.1, 5); dish(1.0, 0.5, h + 0.1, 4);
      mast(1.65, 0.45, h + 0.1, t === 4 ? 1.8 : 1.1);
      canopyL(0.45, 1.45, 1.0, 0.55, 0.3, '#eef1f5');
      if (t === 4) { signBoard('L', 0.1, 0.2, h, 1.8, 1.25, 0.26, 'MEDIA CENTRE', DARK, '#fff', 0.15, 1.65, 0.0, 0.24); }
      else signBoard('L', 0.1, 0.2, 0, 1.8, 1.25, h, 'SOCIAL', DARK, '#fff', 0.2, 0.7, h - 0.5, h - 0.33);
      bin(1.75, 1.6);
    }
  };
}

/* ---------------- new: toilets (WC, 2 x 2) ---------------- */
function toiletsArt(t) {
  return o => {
    const { pal } = o;
    pad(0.05, 1.5, 1.9, 0.4);
    if (t === 1) { portaloo(0.35, 0.5, '#3F7FB5'); portaloo(0.85, 0.5, '#3F7FB5'); portaloo(1.35, 0.5, '#2E7F45'); signBoard('L', 0.35, 0.5, 0.72, 0.42, 0.42, 0.2, 'WC', DARK, '#fff', 0.02, 0.4, 0.0, 0.18); return; }
    if (t === 2) {
      shadow(0.2, 0.4, 1.6, 1, 0.9);
      box(0.2, 0.4, 0, 1.6, 1, 0.8, C.wood);
      onFace('L', 0.2, 0.4, 0, 1.6, 1, 0.8, c => { door(c, 0.2, 0.8, 0.3, 0.58, '#5a3a22'); door(c, 1.05, 0.8, 0.3, 0.58, '#5a3a22'); c.fillStyle = '#e8eef4'; c.fillRect(0.6, 0.2, 0.35, 0.14); });
      gable(0.2, 0.4, 0.8, 1.6, 1, 0.4, '#2BB3A8', C.wood, 'x', 0.1);
      signBoard('L', 0.2, 0.4, 0, 1.6, 1, 0.8, 'WC', '#2BB3A8', '#fff', 0.6, 0.95, 0.44, 0.6);
      return;
    }
    const h = t === 3 ? 0.95 : 1.1;
    shadow(0.1, 0.3, 1.8, 1.15, h);
    plinth(0.1, 0.3, 1.8, 1.15);
    box(0.1, 0.3, 0, 1.8, 1.15, h, t === 3 ? C.brick : '#E9EDF2');
    onFace('L', 0.1, 0.3, 0, 1.8, 1.15, h, c => { door(c, 0.2, h, 0.32, 0.6, DARK); door(c, 1.25, h, 0.32, 0.6, DARK); c.fillStyle = 'rgba(200,230,250,0.85)'; for (let u = 0.62; u < 1.15; u += 0.18) c.fillRect(u, 0.18, 0.14, 0.14); });
    onFace('R', 0.1, 0.3, 0, 1.8, 1.15, h, c => windows(c, 0.15, 1.0, 0.15, 0.4, 3, 1, C.glass));
    if (t === 3) { flatRoof(0.1, 0.3, h, 1.8, 1.15, '#7DBA6A', 0.08); }
    else { flatRoof(0.1, 0.3, h, 1.8, 1.15, '#dfe4ea', 0.1); canopyL(-0.05, 1.45, 2.1, 0.75, 0.32, pal.primary); onFace('L', -0.05, 1.45, 0.75, 2.1, 0.32, 0.07, c => { c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(0, 0, 2.1, 0.02); }); }
    signBoard('L', 0.1, 0.3, 0, 1.8, 1.15, h, 'WC', '#2BB3A8', '#fff', 0.68, 1.08, 0.38, 0.56);
    bin(1.8, 1.6, '#4a5568');
  };
}

/* ---------------- new: stewards (staff, 2 x 2) ---------------- */
function stewardsArt(t) {
  return o => {
    const { pal } = o;
    pad(0.05, 1.45, 1.9, 0.45);
    if (t === 1) { gazebo(0.35, 0.45, 1.3, 1, HIVIS, '#1D2744'); box(0.55, 0.9, 0.3, 0.9, 0.35, 0.05, '#eef1f5', { lw: 0.4 }); for (let i = 0; i < 4; i++) cone(0.2 + i * 0.5, 1.75); return; }
    if (t === 2) {
      shadow(0.2, 0.4, 1.6, 0.85, 0.85);
      box(0.2, 0.4, 0, 1.6, 0.85, 0.78, HIVIS);
      onFace('L', 0.2, 0.4, 0, 1.6, 0.85, 0.78, c => { c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 0.03; for (let u = 0.1; u < 1.6; u += 0.12) { c.beginPath(); c.moveTo(u, 0); c.lineTo(u, 0.78); c.stroke(); } c.fillStyle = '#1D2744'; c.fillRect(0, 0.42, 1.6, 0.08); c.fillStyle = C.glass; c.fillRect(0.15, 0.14, 0.6, 0.24); door(c, 1.1, 0.78, 0.3, 0.6, DARK); });
      flatRoof(0.2, 0.4, 0.78, 1.6, 0.85, '#cfd5dd', 0.06);
      at(1.65, 0.55, 0.84, c => { c.fillStyle = '#ff8a3d'; c.beginPath(); c.arc(0, -1.6, 1.6, 0, 7); c.fill(); });
      signBoard('L', 0.2, 0.4, 0.78, 1.6, 0.85, 0.2, 'STEWARDS', '#1D2744', HIVIS, 0.1, 1.5, 0.0, 0.18);
      for (let i = 0; i < 3; i++) cone(0.3 + i * 0.6, 1.8);
      return;
    }
    const h = t === 3 ? 1.0 : 1.45;
    shadow(0.15, 0.25, 1.7, 1.15, h);
    plinth(0.15, 0.25, 1.7, 1.15);
    box(0.15, 0.25, 0, 1.7, 1.15, h * 0.55, '#E9EDF2');
    onFace('L', 0.15, 0.25, 0, 1.7, 1.15, h * 0.55, c => { c.fillStyle = HIVIS; c.fillRect(0, 0, 1.7, 0.07); door(c, 0.2, h * 0.55, 0.3, 0.45, DARK); windows(c, 0.65, 1.6, 0.12, h * 0.5, 3, 1, C.glass); });
    box(0.05, 0.15, h * 0.55, 1.9, 1.35, h * 0.45, '#1D2744', { top: '#e8ecf1' });                // glazed control room
    onFace('L', 0.05, 0.15, h * 0.55, 1.9, 1.35, h * 0.45, c => { c.fillStyle = 'rgba(140,200,235,0.9)'; c.fillRect(0.08, 0.06, 1.74, h * 0.45 - 0.14); c.fillStyle = 'rgba(255,255,255,0.4)'; for (let u = 0.35; u < 1.8; u += 0.35) c.fillRect(u, 0.06, 0.02, h * 0.45 - 0.14); });
    onFace('R', 0.05, 0.15, h * 0.55, 1.9, 1.35, h * 0.45, c => { c.fillStyle = 'rgba(110,170,210,0.9)'; c.fillRect(0.08, 0.06, 1.19, h * 0.45 - 0.14); });
    flatRoof(0.05, 0.15, h, 1.9, 1.35, '#dfe4ea', 0.08);
    mast(1.75, 0.35, h + 0.08, t === 4 ? 1.6 : 1.0);
    if (t === 4) { at(0.3, 0.35, h + 0.08, c => { c.fillStyle = '#5b6478'; c.fillRect(-0.5, -9, 1, 9); c.fillStyle = '#eef1f5'; c.fillRect(-2.6, -11, 5, 2.4); c.fillStyle = '#1D2744'; c.fillRect(2.2, -10.6, 1, 1.6); }); dish(0.9, 0.5, h + 0.08, 4); signBoard('L', 0.05, 0.15, h * 0.55, 1.9, 1.35, h * 0.45, 'MATCH CONTROL', HIVIS, '#1D2744', 0.3, 1.6, -0.02, 0.12); }
    else signBoard('L', 0.15, 0.25, 0, 1.7, 1.15, h * 0.55, 'STEWARDS', HIVIS, '#1D2744', 0.6, 1.6, h * 0.55 - 0.2, h * 0.55 - 0.06);
    bollards(0.1, 1.75, 4, 0.5, 0);
  };
}

/* ---------------- new: marketing stand (2 x 2) ---------------- */
function marketingArt(t) {
  return o => {
    const { pal } = o;
    pad(0.05, 1.4, 1.9, 0.5);
    if (t === 1) {
      at(0.7, 1.3, 0, c => { c.fillStyle = '#5b6478'; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-2, -16); c.lineTo(2, -16); c.lineTo(6, 0); c.lineTo(4.6, 0); c.lineTo(1.2, -14); c.lineTo(-1.2, -14); c.lineTo(-4.6, 0); c.closePath(); c.fill(); c.fillStyle = pal.primary; c.beginPath(); c.moveTo(-5.2, -1); c.lineTo(-1.6, -15); c.lineTo(1.6, -15); c.lineTo(5.2, -1); c.closePath(); c.fill(); c.fillStyle = pal.secondary; c.fillRect(-3, -9, 6, 2); });
      box(1.05, 0.7, 0, 0.7, 0.4, 0.42, '#eef1f5', { lw: 0.4 }); onFace('L', 1.05, 0.7, 0, 0.7, 0.4, 0.42, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, 0.7, 0.12); });
      flag(1.8, 1.4, 1.6, pal.primary, pal.secondary, 0.7, 'h');
      return;
    }
    if (t === 2) {
      gazebo(0.3, 0.4, 1.4, 1, pal.primary, '#ffffff');
      box(0.45, 0.9, 0, 1.1, 0.4, 0.45, '#eef1f5', { lw: 0.4 });
      onFace('L', 0.45, 0.9, 0, 1.1, 0.4, 0.45, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, 1.1, 0.45); crest(c, 0.25, 0.22, 0.14, pal); c.fillStyle = pal.secondary; c.fillRect(0.45, 0.17, 0.55, 0.1); });
      for (const u of [0.25, 1.75]) { postL(u, 1.75, 0, 1.0, '#9aa3b1', 0.9); }
      flag(1.75, 1.75, 1.6, pal.primary, pal.secondary, 0.7, 'v');
      return;
    }
    const z = t === 3 ? 0.9 : 1.5, bw = t === 3 ? 1.5 : 1.9, bh = t === 3 ? 0.7 : 1.0;
    // booth
    shadow(0.25, 0.65, 1.3, 0.75, 0.6);
    box(0.25, 0.65, 0, 1.3, 0.75, 0.55, '#F4F1EA');
    onFace('L', 0.25, 0.65, 0, 1.3, 0.75, 0.55, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, 1.3, 0.12); c.fillStyle = DARK; c.fillRect(0.12, 0.2, 0.7, 0.22); c.fillStyle = pal.secondary; c.fillRect(0.9, 0.2, 0.28, 0.3); });
    awning(0.25, 1.4, 1.3, pal);
    flatRoof(0.25, 0.65, 0.55, 1.3, 0.75, pal.primary, 0.05);
    // billboard / LED on two posts behind
    const bx = (2 - bw) / 2;
    for (const u of [bx + 0.2, bx + bw - 0.2]) box(u - 0.05, 0.2, 0, 0.1, 0.1, z, '#5b6478', { lw: 0.3, rim: false });
    box(bx, 0.15, z, bw, 0.15, bh, '#232b3e', { lw: 0.5 });
    ledScreen('L', bx, 0.15, z, bw, 0.15, bh, 0.06, bw - 0.06, 0.06, bh - 0.06, pal);
    if (t === 4) { box(bx - 0.05, 0.1, z + bh, bw + 0.1, 0.25, 0.08, '#e8ecf1', { lw: 0.4 }); for (const u of [bx + 0.3, bx + bw - 0.3]) at(u, 0.22, z + bh + 0.08, c => { c.fillStyle = '#FFF6CF'; c.fillRect(-1.5, -2.5, 3, 2.5); }); signBoard('L', 0.25, 0.65, 0, 1.3, 0.75, 0.55, 'FAN ZONE', DARK, '#fff', 0.1, 0.8, 0.22, 0.42); }
    flag(1.85, 1.75, 1.5, pal.primary, pal.secondary, 0.65, 't');
  };
}

/* ---------------- offices: 3 shared bodies + per-office character (11 variants) ---------------- */
const OFFICE_STYLE = {
  recruitment: { accent: '#FF8A3D', sign: 'RECRUITMENT', body: 'pavilion' },
  hr: { accent: '#2BB3A8', sign: 'HR', body: 'townhouse' },
  finance: { accent: '#24345E', sign: 'FINANCE', body: 'block' },
  scouting: { accent: '#2E7F45', sign: 'SCOUTING', body: 'lab' },
  maintenance: { accent: '#E0A21B', sign: 'MAINTENANCE', body: 'shed' },
  marketing: { accent: '#E4482F', sign: 'MARKETING', body: 'block' },
  sponsorship: { accent: '#1D2744', sign: 'SPONSORS', body: 'block' },
  ticket: { accent: '#4F7CFF', sign: 'TICKETS', body: 'townhouse' },
  commercial: { accent: '#B9875A', sign: 'COMMERCIAL', body: 'townhouse' },
  logistics: { accent: '#FF8A3D', sign: 'LOGISTICS', body: 'shed' },
};
function officeArt(key, w, d) {
  return o => {
    const { pal } = o, s = OFFICE_STYLE[key], A = s.accent;
    const bx = 0.2, by = 0.15, bw = w - 0.4, bd = d - 0.6;          // body; front strip (y + d) is a paved forecourt
    pad(0, d - 0.45, w, 0.45);
    let h = 1.2, roofZ;
    if (s.body === 'townhouse') {                                    // brick, 2 floors, pitched roof, chimney
      h = key === 'ticket' ? 0.9 : 1.25;
      shadow(bx, by, bw, bd, h + 0.6); plinth(bx, by, bw, bd);
      box(bx, by, 0, bw, bd, h, key === 'commercial' ? '#E9D3C1' : C.brick);
      onFace('L', bx, by, 0, bw, bd, h, c => { windows(c, 0.15, bw - 0.15, 0.12, h * 0.42, Math.round(bw / 0.55), 1, C.glass); if (key !== 'ticket') windows(c, 0.15, bw * 0.4, h * 0.5, h - 0.05, 2, 1, C.glass); door(c, bw * 0.45, h, 0.34, 0.55, DARK); });
      onFace('R', bx, by, 0, bw, bd, h, c => windows(c, 0.15, bd - 0.15, 0.15, h - 0.15, Math.max(1, Math.round(bd / 0.55)), 2, C.glass));
      gable(bx, by, h, bw, bd, 0.55, key === 'hr' ? '#2E7F45' : key === 'commercial' ? pal.primary : C.slate, key === 'commercial' ? '#E9D3C1' : C.brick, 'x', 0.1);
      chimney(bx + bw * 0.75, by + 0.15, h + 0.15, 0.55);
      roofZ = h + 0.55;
    } else if (s.body === 'block') {                                 // rendered/glass modern block, flat roof with parapet
      h = key === 'finance' ? 2.2 : key === 'sponsorship' ? 1.7 : 1.5;
      shadow(bx, by, bw, bd, h); plinth(bx, by, bw, bd, 0.16, '#b9b2a3');
      box(bx, by, 0, bw, bd, h, key === 'finance' ? '#DCE6F5' : C.wall);
      const ribbon = key === 'finance';
      onFace('L', bx, by, 0, bw, bd, h, c => { if (ribbon) { for (let v = 0.25; v < h - 0.2; v += 0.42) { c.fillStyle = C.glassDark; c.fillRect(0.1, v, bw - 0.2, 0.26); c.fillStyle = 'rgba(255,255,255,0.35)'; for (let u = 0.35; u < bw; u += 0.35) c.fillRect(u, v, 0.02, 0.26); } } else windows(c, 0.15, bw - 0.15, 0.15, h - 0.35, Math.round(bw / 0.45), Math.max(2, Math.round(h / 0.5)), C.glass); c.fillStyle = A; c.fillRect(0, h - 0.18, bw, 0.18); door(c, bw / 2 - 0.2, h, 0.4, 0.5, DARK); });
      onFace('R', bx, by, 0, bw, bd, h, c => { if (ribbon) { c.fillStyle = C.glass; c.fillRect(0.1, 0.2, bd - 0.2, h - 0.5); } else windows(c, 0.15, bd - 0.15, 0.15, h - 0.35, Math.max(1, Math.round(bd / 0.45)), Math.max(2, Math.round(h / 0.5)), C.glass); });
      flatRoof(bx, by, h, bw, bd, '#d7dde5');
      roofZ = h + 0.12;
      if (key === 'finance') { for (const u of [0.35, bw / 2, bw - 0.35]) box(bx + u - 0.08, by + bd + 0.05, 0, 0.16, 0.16, 0.75, '#EDE6D6', { lw: 0.4 }); box(bx + 0.1, by + bd - 0.05, 0.75, bw - 0.2, 0.4, 0.1, '#EDE6D6', { lw: 0.4 }); }
    } else if (s.body === 'shed') {                                  // clad workshop / warehouse with roller doors
      h = 1.05;
      shadow(bx, by, bw, bd, h + 0.3); plinth(bx, by, bw, bd, 0.08, '#9aa3b1');
      box(bx, by, 0, bw, bd, h, key === 'logistics' ? '#D8CFB6' : '#C9CFD9');
      onFace('L', bx, by, 0, bw, bd, h, c => { c.fillStyle = 'rgba(0,0,0,0.08)'; for (let u = 0.1; u < bw; u += 0.3) c.fillRect(u, 0, 0.03, h); rollerDoor(c, 0.15, 0.95, 0.28, h); if (key === 'logistics') rollerDoor(c, 1.05, 1.85, 0.28, h); else { door(c, 1.2, h, 0.3, 0.55, DARK); windows(c, 1.6, bw - 0.1, 0.2, 0.55, 1, 1, C.glass); } c.fillStyle = A; c.fillRect(0, 0, bw, 0.1); });
      onFace('R', bx, by, 0, bw, bd, h, c => { c.fillStyle = 'rgba(0,0,0,0.08)'; for (let u = 0.1; u < bd; u += 0.3) c.fillRect(u, 0, 0.03, h); windows(c, 0.2, bd - 0.2, 0.2, 0.5, 2, 1, C.glass); });
      // saw-tooth roof
      const n = 3; for (let i = 0; i < n; i++) { const u0 = bx + bw * i / n, u1 = bx + bw * (i + 1) / n; poly([P3(u0, by, h), P3(u1, by, h), P3(u1, by, h + 0.35), P3(u0, by, h + 0.35)], 'rgba(160,200,230,0.9)', '#7d8796', 0.5); poly([P3(u0, by, h + 0.35), P3(u1, by, h + 0.35), P3(u1, by + bd, h), P3(u0, by + bd, h)], '#AEB5C2', '#7d8796', 0.5); }
      poly([P3(bx + bw, by, h), P3(bx + bw, by + bd, h), P3(bx + bw, by, h + 0.35)], shade('#C9CFD9', LIGHT.right), '#7d8796', 0.5);
      roofZ = h + 0.35;
      if (key === 'logistics') { box(bx + 0.05, by + bd, 0, bw * 0.55, 0.35, 0.22, '#9a8f84', { lw: 0.4 }); crate(w - 0.55, d - 0.75, 0); crate(w - 0.55, d - 0.75, 0.26, 0.28); crate(w - 0.95, d - 0.7, 0); }
      else { box(w - 0.18, 0.4, 0, 0.5, 0.75, 0.5, '#3E8E4E', { lw: 0.4 }); onFace('L', w - 0.18, 0.4, 0, 0.5, 0.75, 0.5, c => { c.fillStyle = 'rgba(200,240,210,0.6)'; c.fillRect(0.06, 0.06, 0.38, 0.38); }); }
    } else if (s.body === 'lab') {                                    // dark data lab with screens, dish and antenna
      h = 1.35;
      shadow(bx, by, bw, bd, h); plinth(bx, by, bw, bd, 0.12, '#9aa3b1');
      box(bx, by, 0, bw, bd, h, '#2E3A55', { top: '#e8ecf1' });
      onFace('L', bx, by, 0, bw, bd, h, c => { for (let u = 0.15; u < bw - 0.45; u += 0.42) { c.fillStyle = (Math.round(u * 3) % 3) ? '#4FC3F7' : pal.primary; c.fillRect(u, 0.2, 0.3, h - 0.75); } c.fillStyle = A; c.fillRect(0, h - 0.14, bw, 0.14); door(c, bw - 0.45, h, 0.32, 0.55, '#121a2e'); });
      onFace('R', bx, by, 0, bw, bd, h, c => { c.fillStyle = 'rgba(79,195,247,0.6)'; c.fillRect(0.12, 0.2, bd - 0.24, 0.3); });
      flatRoof(bx, by, h, bw, bd, '#d3d9e2');
      roofZ = h + 0.12; dish(bx + bw - 0.45, by + 0.35, roofZ, 6); mast(bx + 0.3, by + 0.3, roofZ, 1.0);
    } else {                                                          // recruitment pavilion: timber + big glass, low and friendly
      h = 0.95;
      shadow(bx, by, bw, bd, h + 0.4); plinth(bx, by, bw, bd, 0.1, '#b9b2a3');
      box(bx, by, 0, bw, bd, h, C.wood);
      onFace('L', bx, by, 0, bw, bd, h, c => { c.fillStyle = C.glass; c.fillRect(0.15, 0.18, bw * 0.55, h - 0.28); c.fillStyle = 'rgba(255,255,255,0.35)'; for (let u = 0.45; u < bw * 0.55; u += 0.3) c.fillRect(u, 0.18, 0.02, h - 0.28); door(c, bw * 0.66, h, 0.34, 0.6, '#5a3a22'); });
      gable(bx, by, h, bw, bd, 0.45, A, C.wood, 'x', 0.12);
      roofZ = h + 0.45;
      box(bx + bw + 0.05, by + bd - 0.55, 0, 0.12, 0.5, 0.65, '#5b6478', { lw: 0.4 });                   // notice board
      onFace('R', bx + bw + 0.05, by + bd - 0.55, 0.2, 0.12, 0.5, 0.45, c => { c.fillStyle = '#F4F1EA'; c.fillRect(0.04, 0.04, 0.42, 0.37); c.fillStyle = A; c.fillRect(0.08, 0.08, 0.15, 0.1); c.fillStyle = '#9aa3b1'; c.fillRect(0.26, 0.1, 0.16, 0.04); c.fillRect(0.08, 0.25, 0.34, 0.04); });
    }
    // per-office character
    if (key === 'hr') { planter(bx + 0.1, by + bd + 0.08, bw * 0.4); benchX(bx + bw * 0.6, by + bd + 0.12); }
    if (key === 'ticket') { const n = 3; for (let i = 0; i < n; i++) { const u0 = bx + 0.1 + i * (bw - 0.2) / n, u1 = u0 + (bw - 0.2) / n; poly([P3(u0, by + bd, h * 0.72), P3(u1, by + bd, h * 0.72), P3(u1, by + bd + 0.35, h * 0.52), P3(u0, by + bd + 0.35, h * 0.52)], i % 2 ? '#ffffff' : A, rgba('#000', 0.12), 0.4); } bollards(bx + 0.1, by + bd + 0.55, 5, (bw - 0.2) / 4, 0); }
    if (key === 'commercial') { awning(bx, by + bd + 0.02, bw, pal); planter(bx + bw - 0.6, by + bd + 0.42, 0.55); }
    if (key === 'marketing') { for (const u of [0.35, bw - 0.35]) box(bx + u - 0.05, by + 0.45, roofZ, 0.1, 0.1, 0.55, DARK, { lw: 0.3, rim: false }); box(bx + 0.1, by + 0.4, roofZ + 0.55, bw - 0.2, 0.15, 0.6, '#232b3e', { lw: 0.5 }); ledScreen('L', bx + 0.1, by + 0.4, roofZ + 0.55, bw - 0.2, 0.15, 0.6, 0.05, bw - 0.25, 0.05, 0.55, pal); }
    if (key === 'sponsorship') { for (let i = 0; i < 3; i++) { const u = 0.35 + i * (w - 0.7) / 2; flag(u, d - 0.12, 1.5, [pal.primary, '#F2C14E', pal.secondary][i], i === 1 ? '#1D2744' : '#ffffff', 0.6, 'h'); } }
    if (key === 'finance') { at(bx + bw / 2, by + bd / 2, roofZ, c => { c.fillStyle = '#5b6478'; c.fillRect(-0.4, -6, 0.8, 6); }); }
    if (key === 'scouting') { benchX(bx + 0.2, by + bd + 0.12); }
    if (key === 'recruitment') { flag(w - 0.15, d - 0.2, 1.7, pal.primary, pal.secondary, 0.7, 't'); }
    // signage board above the entrance (vector text)
    signBoard('L', bx, by, 0, bw, bd, h, s.sign, s.body === 'lab' ? '#121a2e' : A, '#ffffff', Math.max(0.05, bw / 2 - 0.12 - s.sign.length * 0.055), Math.min(bw - 0.05, bw / 2 + 0.12 + s.sign.length * 0.055), Math.max(0.02, h * 0.42), Math.max(0.02, h * 0.42) + 0.2);
    bin(w - 0.2, d - 0.3, '#4a5568');
  };
}
function headquartersArt(o) {
  const { pal } = o, w = 5, d = 5.6;
  pad(-0.1, d - 0.9, w + 0.2, 0.9);
  const podH = 1.0, tx = 0.9, ty = 0.7, tw = w - 2.1, td = d - 2.4, th = 3.8;
  shadow(0.2, 0.2, w - 0.4, d - 1.2, podH + th, 0.2);
  plinth(0.15, 0.15, w - 0.3, d - 1.15, 0.14, '#b9b2a3');
  box(0.15, 0.15, 0, w - 0.3, d - 1.15, podH, C.wall);
  onFace('L', 0.15, 0.15, 0, w - 0.3, d - 1.15, podH, c => { c.fillStyle = C.glass; c.fillRect(0.2, 0.25, w - 0.7, podH - 0.35); c.fillStyle = 'rgba(255,255,255,.4)'; for (let u = 0.5; u < w - 0.5; u += 0.4) c.fillRect(u, 0.25, 0.02, podH - 0.35); c.fillStyle = pal.primary; c.fillRect(0, 0, w - 0.3, 0.14); c.fillStyle = DARK; c.fillRect((w - 0.3) / 2 - 0.35, 0.42, 0.7, podH - 0.42); });
  onFace('R', 0.15, 0.15, 0, w - 0.3, d - 1.15, podH, c => { c.fillStyle = C.glassDark; c.fillRect(0.2, 0.25, d - 1.55, podH - 0.35); c.fillStyle = pal.primary; c.fillRect(0, 0, d - 1.15, 0.14); });
  flatRoof(0.15, 0.15, podH, w - 0.3, d - 1.15, '#dfe4ea');
  quad(w - 1.35, 0.4, 0.9, d - 1.8, podH + 0.13, '#7DBA6A');                     // green roof terrace (C)
  // tower
  box(tx, ty, podH, tw, td, th, C.glassDark, { top: '#e8ecf1' });
  onFace('L', tx, ty, podH, tw, td, th, c => { const g = c.createLinearGradient(0, 0, tw, th); g.addColorStop(0, '#a9dbf3'); g.addColorStop(0.5, '#6fb1db'); g.addColorStop(1, '#4f8fbf'); c.fillStyle = g; c.fillRect(0, 0, tw, th); c.fillStyle = 'rgba(255,255,255,.35)'; for (let v = 0.38; v < th; v += 0.38) c.fillRect(0, v, tw, 0.03); for (let u = 0.35; u < tw; u += 0.35) c.fillRect(u, 0, 0.02, th); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(0.3, 0); c.lineTo(1.1, 0); c.lineTo(0.2, 2.2); c.lineTo(-0.5, 2.2); c.fill(); c.fillStyle = DARK; c.fillRect(0, 0, tw, 0.22); });
  onFace('R', tx, ty, podH, tw, td, th, c => { c.fillStyle = '#5f97c3'; c.fillRect(0, 0, td, th); c.fillStyle = 'rgba(255,255,255,.25)'; for (let v = 0.38; v < th; v += 0.38) c.fillRect(0, v, td, 0.03); c.fillStyle = pal.primary; c.fillRect(0, 0, td, 0.9); crest(c, td / 2, 0.45, 0.34, pal); });
  flatRoof(tx, ty, podH + th, tw, td, '#dfe4ea', 0.16);
  hvac(tx + 0.3, ty + 0.3, podH + th + 0.16); hvac(tx + 0.9, ty + 0.3, podH + th + 0.16);
  at(tx + tw / 2, ty + td / 2, podH + th + 0.16, c => { c.beginPath(); c.arc(0, -2.4, 3.4, 0, 7); c.fillStyle = pal.primary; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.8; c.stroke(); });
  at(tx + tw - 0.3, ty + 0.3, podH + th + 0.16, c => { c.strokeStyle = '#888'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -16); c.stroke(); c.fillStyle = '#ff4d4d'; c.beginPath(); c.arc(0, -16, 1.4, 0, 7); c.fill(); });
  canopyL(1.4, d - 1.0, w - 2.8, 0.75, 0.45, '#f2f4f7');
  onFace('L', 1.4, d - 1.0, 0.75, w - 2.8, 0.45, 0.07, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, w - 2.8, 0.07); });
  signBoard('L', 0.15, 0.15, 0, w - 0.3, d - 1.15, podH, 'CLUB HEADQUARTERS', DARK, '#ffffff', 0.4, 2.0, 0.18, 0.38);
  for (let i = 0; i < 3; i++) flag(0.4 + i * 0.55, d - 0.25, 2.3, i === 1 ? pal.primary : pal.secondary, i === 1 ? pal.secondary : pal.primary, 0.8, i === 1 ? 't' : 'h');
  planter(w - 1.6, d - 0.4, 1.2); benchX(w - 1.0, d - 0.85); bollards(1.3, d - 0.2, 6, 0.48, 0);
}
function officeLot(w, d) {
  return () => {
    quad(0.1, 0.1, w - 0.2, d - 0.2, 0, '#D9C99E', '#b5a57f', 0.6);
    const r = rng(Math.round(w * 13 + d * 7)); for (let i = 0; i < 26; i++) ellipseG(0.3 + r() * (w - 0.6), 0.3 + r() * (d - 0.6), 0.07, 0.05, 0, 'rgba(120,100,70,.35)');
    for (const [x, y] of [[0.1, 0.1], [w - 0.1, 0.1], [0.1, d - 0.1], [w - 0.1, d - 0.1]]) { postL(x, y, 0, 0.35, '#FF8A3D', 1.3); }
    line(P3(0.1, d - 0.1, 0.3), P3(w - 0.1, d - 0.1, 0.3), 'rgba(255,138,61,0.8)', 0.6); line(P3(w - 0.1, 0.1, 0.3), P3(w - 0.1, d - 0.1, 0.3), 'rgba(255,138,61,0.8)', 0.6);
    postL(0.6, d - 0.4, 0, 0.7, '#5b6478', 1); postL(1.4, d - 0.4, 0, 0.7, '#5b6478', 1);
    box(0.5, d - 0.42, 0.45, 1.0, 0.04, 0.35, '#F4F1EA', { lw: 0.4 });
    onFace('L', 0.5, d - 0.42, 0.45, 1.0, 0.04, 0.35, c => { c.fillStyle = '#FF8A3D'; c.fillRect(0, 0, 1.0, 0.08); });
  };
}

/* ---------------- C extras around A's existing core buildings ---------------- */
function clubhouseArt(t) {
  const w = CLUBHOUSE_W[t], d = 3;
  return o => {
    const { pal } = o;
    pad(-0.1, d - 0.55, w + 0.2, 0.55);
    if (t >= 3) plinth(0.05, 0.1, w - 0.1, d - 0.25, 0.1, '#b9b2a3');
    B.clubhouse.draw({ x: 0, y: 0, w, d, lv: t, pal });
    if (t === 1) { benchX(0.4, d - 0.35); bin(w - 0.35, d - 0.3); signBoard('L', 0.3, 0.3, 0, w - 0.8, d - 1.2, 0.9, CLUB, pal.primary, '#ffffff', 0.2, w - 1.45, 0.02, 0.17); }
    if (t === 2) { chimney(0.2 + (w - 0.4) * 0.75, 0.45, 1.75, 0.6); canopyL(w * 0.62, d - 0.6, 0.9, 0.85, 0.32, pal.primary); planter(0.25, d - 0.5, 1.1); bin(w - 0.25, d - 0.3); signBoard('L', 0.2, 0.2, 0, w - 0.4, d - 0.8, 1.5, CLUB, DARK, '#ffffff', 0.25, w - 1.4, 0.72, 0.84); }
    if (t === 3) { canopyL(0.35, d - 0.25, w - 0.7, 0.85, 0.28, '#f2f4f7'); onFace('L', 0.35, d - 0.25, 0.85, w - 0.7, 0.28, 0.07, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, w - 0.7, 0.07); }); for (const [u, v] of [[0.6, 1.0], [1.4, 1.0]]) at(u, v, 1.92, c => { c.strokeStyle = '#888'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -7); c.stroke(); c.fillStyle = '#F2C14E'; c.beginPath(); c.moveTo(-5, -6); c.lineTo(0, -9.5); c.lineTo(5, -6); c.closePath(); c.fill(); }); planter(w - 1.3, d - 0.05, 1.1); signBoard('L', -0.05, 0.05, 0.9, w + 0.3, d - 0.2, 0.9, CLUB, DARK, '#ffffff', 0.3, Math.min(2.4, w - 0.3), 0.2, 0.36); }
    if (t === 4) { canopyL(0.6, d - 0.05, w - 1.2, 1.0, 0.35, '#f2f4f7'); planter(0.1, d - 0.05, 1.2); planter(w - 1.3, d - 0.05, 1.2); bollards(0.4, d + 0.25, 8, (w - 0.8) / 7, 0); signBoard('L', -0.2, 0, 1, w + 0.4, d - 0.1, 1.4, CLUB, '#ffffff', DARK, 0.3, 2.6, 0.02, 0.18); }
  };
}
function lockersArt(t) {
  const L = TIER_STEPS[t - 1], w = 4, d = lockersDepth(L);
  return o => {
    const { pal } = o;
    if (t >= 2) plinth(0.1, 0.2, w - 0.2, d - 0.4, 0.1, '#b9b2a3');
    B.lockers.draw({ x: 0, y: 0, w, d, lv: t, pal });
    if (t === 1) { benchX(0.5, d - 0.25); }
    if (t === 2) { canopyL(0.3, d - 0.2, 0.7, 0.62, 0.3, pal.primary); bin(w - 0.3, d - 0.2); }
    if (t >= 3) { canopyL(0.2, d - 0.12, 1.4, t === 3 ? 0.75 : 1.05, 0.32, '#f2f4f7'); planter(w - 1.6, d - 0.05, 1.3); signBoard('L', 0, 0.1, 0, w, d - 0.2, t === 3 ? 1.1 : 1.7, t === 3 ? 'DRESSING ROOMS' : 'PERFORMANCE CENTRE', DARK, '#ffffff', 1.8, w - 0.2, 0.06, 0.2); }
  };
}
function academyArt(t) {
  return o => {
    const { pal } = o, w = 3.5, d = 4;
    pad(0, d - 0.5, w, 0.5);
    B.academy.draw({ x: 0, y: 0, w, d, lv: t, pal });
    if (t === 1) { benchX(1.4, d - 0.45); chimney(0.9, 0.9, 1.3, 0.45); }
    if (t >= 2) { canopyL(0.5, t === 2 ? d - 0.5 : d - 0.2, 1.2, 0.8, 0.3, pal.primary); bin(w - 0.3, d - 0.3); }
    if (t >= 3) { planter(1.9, d - 0.15, 1.3); for (let i = 0; i < 4; i++) at(2.1 + i * 0.3, d - 0.6, 0, c => { c.fillStyle = '#5b6478'; c.fillRect(-0.4, -4, 0.8, 4); c.beginPath(); c.arc(0, -4.5, 1.6, 0, 7); c.strokeStyle = '#5b6478'; c.lineWidth = 0.5; c.stroke(); }); }
  };
}
function shopArt(t) { return o => { pad(0, 1.55, 2, 0.45); if (t >= 3) plinth(0.1, 0.1, t === 3 ? 1.7 : 2, t === 3 ? 1.5 : 1.8, 0.08, '#b9b2a3'); B.shop.draw({ x: 0, y: 0, w: 2, d: 2, lv: t, pal: o.pal }); if (t >= 3) bin(1.85, 1.75); }; }
function foodArt(t) { return o => { pad(0, 1.5, 2, 0.5); B.food.draw({ x: 0, y: 0, w: 2, d: 2, lv: t, pal: o.pal }); if (t >= 2) bin(0.1, 1.85, '#4a5568'); }; }
function parkingArt(t) {
  const L = TIER_STEPS[t - 1], w = 8, d = parkingDepth(L);
  return o => { parkingLot(w, d, Math.min(t, 3)); if (t === 4) B.parkade.draw({ x: 0.6, y: 0.4, w: 4.2, d: d - 1.0, lv: 4, pal: o.pal }); };
}
function standArt(k, t, md) {
  const L = TIER_STEPS[t - 1], p = standPlot(k, L);
  return o => { R.matchday = md; stand({ x: 0, y: 0, w: p.w, d: p.d, lv: t, side: STAND_SIDE[k], pal: o.pal, clubName: CLUB }); R.matchday = false; };
}
function seniorField(o) {
  const { pal } = o;
  pitchV({ x: 0, y: 0, w: 6, d: 8, lv: 4, apron: '#4E9A4B' });
  // perimeter ad boards in club colours (static), dugouts
  for (let i = 0; i < 4; i++) { box(0.2 + i * 1.45, -0.42, 0, 1.3, 0.06, 0.16, i % 2 ? pal.primary : '#1D2744', { lw: 0.3, rim: false }); box(0.2 + i * 1.45, 8.36, 0, 1.3, 0.06, 0.16, i % 2 ? '#1D2744' : pal.primary, { lw: 0.3, rim: false }); }
  for (let i = 0; i < 5; i++) { box(6.36, 0.2 + i * 1.55, 0, 0.06, 1.4, 0.16, i % 2 ? pal.primary : '#1D2744', { lw: 0.3, rim: false }); }
  dugoutV(-0.4, 2.4); dugoutV(-0.4, 4.6);
}
const STAND4 = standDepth(12), STAND3 = standDepth(6);
function cornerArt(dep) { return o => stadiumCorner(0, 0, dep, dep, 1.95, o.pal); }
function bigScreenArt(o) { bigScreen(0, 0, 1.9, o.pal, true); }
function archArt(o) { arch(-STAND4 - 0.4, 6 + STAND4 + 0.4, 4, 3.2, 3.6, o.pal); }        // spans E-W over the pitch (game: Arch at stage 4)
function floodlightArt(on) { return () => floodlight(0, 0, 4.6, on); }

/* ---------------- catalog ---------------- */
const CATALOG = [];
const add = (key, tier, plot, draw, extra = {}) => CATALOG.push({ key, tier, plot, draw, ...extra });
for (let t = 1; t <= 4; t++) {
  add('clubhouse', t, { w: CLUBHOUSE_W[t], d: 3 }, clubhouseArt(t), { group: 'core', label: ['', 'Club pavilion', 'Brick clubhouse', 'Modern clubhouse', 'Flagship club centre'][t] });
  add('lockers', t, { w: 4, d: lockersDepth(TIER_STEPS[t - 1]) }, lockersArt(t), { group: 'core', label: ['', 'Container rooms', 'Brick changing block', 'Modern dressing rooms', 'Performance centre'][t] });
  add('academy', t, { w: 3.5, d: 4 }, academyArt(t), { group: 'core', label: ['', 'Academy house', 'Academy building', 'Talent centre', 'Elite talent campus'][t] });
  add('pitch', t, { w: 6, d: 8 }, trainingPitch(t), { group: 'pitch', ground: true, label: ['', 'Worn grass', 'Maintained', 'Professional', 'Elite'][t] });
  add('parking', t, { w: 8, d: parkingDepth(TIER_STEPS[t - 1]) }, parkingArt(t), { group: 'service', ground: t < 4, label: ['', 'Gravel lot', 'Asphalt car park', 'Lit car park', 'Multi-storey'][t] });
  add('shop', t, { w: 2, d: 2 }, shopArt(t), { group: 'service', label: ['', 'Merch stall', 'Kiosk', 'Club store', 'Megastore'][t] });
  add('food', t, { w: 2, d: 2 }, foodArt(t), { group: 'service', label: ['', 'Food cart', 'Food stalls', 'Food court', 'Food hall'][t] });
  add('toilets', t, { w: 2, d: 2 }, toiletsArt(t), { group: 'new', isNew: true, label: ['', 'Portable WCs', 'WC hut', 'WC block', 'WC pavilion'][t] });
  add('staff', t, { w: 2, d: 2 }, stewardsArt(t), { group: 'new', isNew: true, label: ['', 'Steward gazebo', 'Steward cabin', 'Control room', 'Match control centre'][t] });
  add('marketing', t, { w: 2, d: 2 }, marketingArt(t), { group: 'new', isNew: true, label: ['', 'A-board & flag', 'Promo gazebo', 'Promo booth + screen', 'LED tower + fan zone'][t] });
  add('social', t, { w: 2, d: 2 }, socialArt(t), { group: 'new', isNew: true, label: ['', 'Creator cabin', 'Container studio', 'Glass studio', 'Media centre'][t] });
  add('vip', t, { w: 2.4, d: 0.7 }, vipBox(t), { group: 'new', isNew: true, label: ['', 'VIP box', 'VIP box + balcony', 'Hospitality lounge', 'Sky lounge'][t] });
  for (const k of ['north', 'south', 'west', 'east']) {
    add(`stand-${k}`, t, standPlot(k, TIER_STEPS[t - 1]), standArt(k, t, false), { group: 'stadium', label: `${k} L${t}` });
    add(`stand-${k}-md`, t, standPlot(k, TIER_STEPS[t - 1]), standArt(k, t, true), { group: 'stadium-md', label: `${k} L${t} matchday` });
  }
}
add('senior-field', 0, { w: 6, d: 8 }, seniorField, { group: 'stadium', ground: true, label: 'Senior field' });
add('stadium-corner', 3, { w: STAND3, d: STAND3 }, cornerArt(STAND3), { group: 'stadium', label: 'Corner (stage 3)' });
add('stadium-corner', 4, { w: STAND4, d: STAND4 }, cornerArt(STAND4), { group: 'stadium', label: 'Corner (stage 4)' });
add('big-screen', 3, { w: 2, d: 0.2 }, bigScreenArt, { group: 'stadium', label: 'Big screen' });
add('arch', 4, { w: 6 + 2 * STAND4 + 0.8, d: 0.2 }, archArt, { group: 'stadium', label: 'Landmark arch', origin: [-STAND4 - 0.4, 4] });
add('floodlight', 0, { w: 0.2, d: 0.2 }, floodlightArt(false), { group: 'stadium', label: 'Floodlight' });
add('floodlight-on', 0, { w: 0.2, d: 0.2 }, floodlightArt(true), { group: 'stadium-md', label: 'Floodlight (on)' });
const OFFICE_PLOT = { recruitment: [3, 2], hr: [3, 2.6], finance: [3, 2.6], scouting: [3, 2.6], maintenance: [3, 2.6], marketing: [3, 2.6], sponsorship: [3, 2.4], ticket: [3, 2.4], commercial: [3, 2.4], logistics: [3, 2.4] };
for (const [k, [w, d]] of Object.entries(OFFICE_PLOT)) add(`office-${k}`, 1, { w, d }, officeArt(k, w, d), { group: 'office', isNew: k !== 'scouting', label: OFFICE_STYLE[k].sign });
add('office-headquarters', 1, { w: 5, d: 5.6 }, headquartersArt, { group: 'office', label: 'CLUB HQ' });
for (const [w, d] of [[3, 2], [3, 2.6], [3, 2.4], [5, 5.6]]) add(`office-lot-${w}x${d}`, 0, { w, d }, officeLot(w, d), { group: 'office', isNew: true, label: `Lot ${w}x${d}` });
add('tree', 0, { w: 1, d: 1 }, () => tree(0.5, 0.5, 0), { group: 'nature', label: 'Tree' });
add('blossom', 0, { w: 1, d: 1 }, () => tree(0.5, 0.5, 2), { group: 'nature', label: 'Blossom' });
add('conifer', 0, { w: 1, d: 1 }, () => tree(0.5, 0.5, 1), { group: 'nature', label: 'Conifer' });
