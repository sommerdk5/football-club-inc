/* app.js – baking (static layers), per-frame compositing, ambient life, camera & UI. */
'use strict';
const Q = new URLSearchParams(location.search);
const S = {
  stage: +(Q.get('stage') || 2), match: Q.get('match') === '1', ident: Q.get('id') || 'talent', pal: +(Q.get('pal') || 0), crest: Q.get('crest') || 'shield',
  season: Q.get('season') || 'summer', reduced: Q.get('motion') === '0' || matchMedia('(prefers-reduced-motion: reduce)').matches, tilt: Q.get('tilt') !== '0',
  over: {}, sel: null, preview: false, freezeT: Q.get('t') ? +Q.get('t') : null, ui: Q.get('ui') !== '0',
};
/* Timeline: ?state=10min|1h|10h|100h loads the SAME club as produced by the real engine (timeline.js). */
const CLUB0 = { ...CLUB };
function applyTimeline(key) {
  S.tl = key && TIMELINE[key] ? key : null;
  if (!S.tl) { CLUB = { ...CLUB0 }; return; }
  const ts = TIMELINE[S.tl]; S.stage = ts.stage; S.ident = 'balanced'; S.pal = 5; S.crest = ts.club.crest || 'shield';
  CLUB = { name: ts.club.name, short: ts.club.name.replace(/ FC$/, '').toUpperCase(), abbr: ts.club.shortName };
}
const curView = () => (S.tl ? stateView(TIMELINE[S.tl]) : null);
applyTimeline(Q.get('state'));
const cv = document.getElementById('view'), ctx = cv.getContext('2d');
let DPR = Math.min(2, window.devicePixelRatio || 1), VW = 0, VH = 0;
const cam = { x: 0, y: 0, z: 1 };
let B = null;   // baked state
let texSeason = null;

/* ------------------------------------------------------------ hull heights for tap targets */
const HT = { clubhouse: [0, 1.9, 2.6, 2.1, 3.6], lockers: [0, 0.7, 1, 1, 1], academy: [0, 1.7, 2.3, 2.2, 2.8], shop: [0, 0.9, 1, 1.4, 1.9], food: [0, 0.8, 1.1, 1.4, 1.7], parking: [0, 0.3, 0.3, 1.3, 2.5], training: [0, 0.3, 0.4, 0.5, 0.5], transport: [0, 0.6, 0.6, 0.6, 1.1] };
function entH(e) {
  if (HT[e.type]) return HT[e.type][e.lvl];
  return { stand: 0.22 + (e.n || 1) * 0.3 + 1.0, hq: 6.8, hall: 2.1, offices: 2.2, plaza: 1.2, feature: 2.4, railing: 0.3, boards: 0.15, mast: e.h, dugout: 0.35, screen: 2.6 }[e.type] ?? 0.4;
}
function entHull(e) { const h = entH(e), P = []; for (const z of [0, h]) for (const [x, y] of [[e.x, e.y], [e.x + (e.w || 0.2), e.y], [e.x + (e.w || 0.2), e.y + (e.d || 0.2)], [e.x, e.y + (e.d || 0.2)]]) P.push(pt(x, y, z)); return hull(P); }
function inPoly(p, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }

/* ------------------------------------------------------------ bake */
function awayKit(p) { return lum(p) < 0.55 ? '#f1f1ec' : '#25324a'; }
function newL(g, e, extra = {}) {
  const pal = PALETTES[S.pal];
  return Object.assign({ b: g, e, sh: [], pal, crest: S.crest, season: S.season, match: S.match, night: S.match, r: rng(S.stage * 977 + 3), crowd: [], flags: [], masts: [], lamps: [], steam: [], pitches: [], sprinklers: [], fountain: [], sparkles: [], roofLights: [],
    fill: [0, 0.55, 0.8, 0.9, 0.96][S.stage], awayCol: awayKit(pal.p), giant: S.ident === 'giant', community: S.ident === 'community', snow: S.season === 'winter' }, extra);
}
function drawShadowList(g, list, night) {
  g.fillStyle = '#000';
  for (const s of list) {
    const k = night ? 0.12 : 1.05;
    if (s.t === 'b') {
      const P = []; for (const [x, y] of [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.d], [s.x, s.y + s.d]]) { P.push(pt(x - 0.06, y - 0.06)); P.push(pt(x + SUN[0] * s.h * k, y + SUN[1] * s.h * k)); }
      poly(g, hull(P)); g.fill();
    } else {
      const [cx, cy] = pt(s.x + SUN[0] * s.h * k * 0.6, s.y + SUN[1] * s.h * k * 0.6); g.beginPath(); g.ellipse(cx, cy, s.r * HW * 1.6 + s.h * k * 6, s.r * HH * 1.6 + 2, 0, 0, 7); g.fill();
    }
  }
}
function bake() {
  const t0 = performance.now();
  if (texSeason !== S.season) { buildTextures(S.season); texSeason = S.season; }
  const W = buildWorld(S.stage, S.ident, S.preview && S.sel ? { [S.selType]: 1 } : {}, curView());
  const next = STAGES[S.stage + 1], OW = next ? W.W + 3.5 : W.W, OD = next ? W.D + 3 : W.D;
  const minX = pt(0, OD)[0] - 50, maxX = pt(OW, 0)[0] + 50, minY = pt(0, 0, 8)[1] - 30, maxY = pt(OW, OD, -1.6)[1] + 40;
  const scale = S.bakeScale || 1.5, cw = Math.ceil((maxX - minX) * scale), ch = Math.ceil((maxY - minY) * scale);
  const mk = () => { const c = mkCanvas(cw, ch), g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, -minX * scale, -minY * scale); return [c, g]; };
  const [G, gG] = mk(), [O, gO] = mk(), [F, gF] = mk(); let Em = null, gE = null; if (S.match) [Em, gE] = mk();
  const L = newL(gG, gE);
  // ground pass: plinth, expansion terrace, slab, flats
  const pname = CLUB.name.toUpperCase() + '  ·  ' + STAGES[S.stage].name.toUpperCase();
  if (next) {
    plinth(L, OW, OD, -1.2, pname); slabBlock(L, OW, OD, -0.5, -1.2, 'meadow');
    face(gG, 'T', 0, 0, -0.5, f => { f.strokeStyle = 'rgba(255,250,230,0.55)'; f.setLineDash([0.3, 0.25]); f.lineWidth = 0.06; f.strokeRect(0.15, 0.15, OW - 0.3, OD - 0.3); });
    for (const [sx, sy] of [[W.W + 1.2, 1.5], [W.W + 1.2, OD - 1.2], [2, W.D + 1.0], [OW - 1.2, OD - 1.2]]) { box(L, sx, sy, -0.5, 0.08, 0.08, 0.45, '#c89a5a', { noShadow: true }); }
    const sp = [W.W + (OW - W.W) / 2 - 0.4, W.D * 0.45]; box(L, sp[0], sp[1], -0.5, 0.06, 0.06, 0.7, '#6b4a32', { noShadow: true }); box(L, sp[0] - 0.4, sp[1], 0.0, 1.0, 0.06, 0.45, '#f4ecd8', { noShadow: true });
    face(gG, 'L', sp[0] - 0.4, sp[1] + 0.06, 0.0, f => { ftext(f, 'EXPANSION PLOT', 0.5, 0.3, 0.1, '#5a3a24'); ftext(f, 'Stage ' + (S.stage + 1), 0.5, 0.14, 0.09, PALETTES[S.pal].p); });
    W.signAt = sp;
    slabBlock(L, W.W, W.D, 0, -0.5, 'grass');
  } else { plinth(L, W.W, W.D, -1.2, pname); slabBlock(L, W.W, W.D, 0, -1.2, 'grass'); }
  for (const e of W.ents) if (e.flat) FLAT[e.type](L, e);
  // matchday rail spectators (stages 1–2)
  if (S.match && S.stage <= 2) {
    const r = rng(5), P = L.pal, rail = W.ents.find(e => e.type === 'railing'), pts = [];
    const sideY = rail.y + rail.d + 0.22, sideX = rail.x + rail.w + 0.22;
    for (let u = rail.x + 0.3; u < rail.x + rail.w - 0.2; u += 0.2) if (r() < 0.8) pts.push([u + r() * 0.08, sideY + r() * 0.25, r() < 0.6 ? P.p : CLOTHES[(r() * 8) | 0]]);
    for (let v = rail.y + 0.4; v < rail.y + rail.d - 0.2; v += 0.22) if (r() < 0.75) pts.push([sideX + r() * 0.25, v, r() < 0.6 ? P.p : CLOTHES[(r() * 8) | 0]]);
    pts.sort((a, b) => a[0] + a[1] - b[0] - b[1]); W.ents.push({ type: 'pcrowd', pts, x: rail.x, y: rail.y + rail.d, w: rail.w, d: 0.5 });
  }
  // object pass (painter's order)
  const objs = W.ents.filter(e => !e.flat).sort((a, b) => (a.x + (a.w || 0) / 2 + a.y + (a.d || 0) / 2) - (b.x + (b.w || 0) / 2 + b.y + (b.d || 0) / 2));
  // anything standing in front of a pitch with live players goes to the foreground layer (players are drawn between layers)
  const live = [W.pitch, ...W.ents.filter(e => e.type === 'training' || (e.type === 'feature' && S.ident === 'talent')).map(e => [e.x, e.y, e.w, e.d])];
  const inFront = e => { const ew = e.w || 0.3, ed = e.d || 0.3; return live.some(([px, py, pw, pd]) => (e.y >= py + pd - 0.2 && e.x < px + pw + 1 && e.x + ew > px - 1 - (e.y - py - pd)) || (e.x >= px + pw - 0.2 && e.y < py + pd + 1 && e.y + ed > py - 1 - (e.x - px - pw))); };
  for (const e of objs) if (!e.fore && e.id !== 'stadium' && e.type !== 'training' && !(e.type === 'feature' && S.ident === 'talent') && inFront(e)) e.fore = true;
  for (const e of objs) { L.b = e.fore ? gF : gO; DRAW[e.type](L, e); }
  // shadows (half-res, blurred), composited under objects
  const [Sh, gS] = [mkCanvas(cw / 2, ch / 2), null]; const gs = Sh.getContext('2d'); gs.setTransform(scale / 2, 0, 0, scale / 2, -minX * scale / 2, -minY * scale / 2); drawShadowList(gs, L.sh, S.match);
  gG.save(); gG.setTransform(1, 0, 0, 1, 0, 0); gG.filter = `blur(${(3 * scale).toFixed(1)}px)`; gG.globalAlpha = S.match ? 0.32 : 0.3; gG.globalCompositeOperation = 'multiply';
  gG.drawImage(Sh, 0, 0, cw, ch); gG.restore();
  gG.save(); gG.setTransform(1, 0, 0, 1, 0, 0); gG.drawImage(O, 0, 0); gG.restore();
  const fit = slabFit(W);
  B = { W, G, F, Em, minX, minY, scale, L, objs, fit, ms: performance.now() - t0, routes: fanRoutes(W) };
  document.getElementById('perf').textContent = `bake ${B.ms | 0} ms · ${cw}×${ch} @${scale.toFixed(2)}`;
}
function slabFit(W) { return { x0: pt(0, W.D)[0], x1: pt(W.W, 0)[0], y0: pt(0, 0, 4)[1], y1: pt(W.W, W.D, -1.2)[1] }; }
function fanRoutes(W) {
  return ({
    1: [[[16.5, 12.0], [11.2, 12.0], [11.2, 10.0], [3, 10.0]], [[-0.5, 12.4], [11.2, 12.4], [11.2, 10.0]]],
    2: [[[22.5, 15.4], [14.2, 15.4], [14.2, 11.55], [3.5, 11.55]], [[-0.5, 16.3], [14.2, 16.3], [14.2, 11.55]]],
    3: [[[28.5, 20.4], [17.6, 20.4], [17.6, 14.3], [2, 14.3]], [[-0.5, 21.3], [17.6, 21.3], [17.6, 14.3]]],
    4: [[[36.5, 26.4], [20.35, 26.4], [20.35, 17.2], [1, 17.2]], [[-0.5, 27.3], [20.35, 27.3], [20.35, 17.2]]],
  })[W.stage];
}

/* ------------------------------------------------------------ frame */
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1); VW = window.innerWidth; VH = window.innerHeight;
  cv.width = VW * DPR; cv.height = VH * DPR; cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
}
function fitCamera(mult) {
  const f = B.fit, topPad = 70, botPad = S.ui ? 200 : 20, aw = VW - 16, ah = VH - topPad - botPad;
  const z = Math.min(aw / (f.x1 - f.x0), ah / (f.y1 - f.y0)) * (mult || (VW < 600 ? 1.45 : 1.0));
  cam.z = z; cam.x = (f.x0 + f.x1) / 2 + (VW < 600 ? (f.x1 - f.x0) * 0.02 : 0); cam.y = (f.y0 + f.y1) / 2 + (botPad - topPad) / 2 / z;
}
const worldToScreenK = () => cam.z * DPR;
function setWorldTransform() { const k = worldToScreenK(); ctx.setTransform(k, 0, 0, k, cv.width / 2 - cam.x * k, cv.height / 2 - cam.y * k); }
let T = 0, lastNow = performance.now();
function frame(now) {
  requestAnimationFrame(frame); // queue first: an exception in render() must never stop the loop (that froze a half-drawn frame = 'missing buildings')
  // rAF 'now' can precede lastNow on the first frame -> negative T; clamp to >= 0.
  const dt = Math.max(0, Math.min(0.05, (now - lastNow) / 1000)); lastNow = now; if (!S.reduced) T += dt;
  const t = S.freezeT != null ? S.freezeT : S.reduced ? 7.3 : T;
  render(t);
  if (!S.reduced || needsFrame) { needsFrame = false; }
}
let needsFrame = true;
function render(t) {
  if (!B) return;
  const g = ctx, W = B.W, P = PALETTES[S.pal], night = S.match;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none';
  // table / backdrop
  const bg = g.createRadialGradient(cv.width * 0.45, cv.height * 0.35, 10, cv.width * 0.5, cv.height * 0.5, Math.max(cv.width, cv.height) * 0.8);
  if (night) { bg.addColorStop(0, '#3b3440'); bg.addColorStop(1, '#16121a'); } else { bg.addColorStop(0, '#f3e2c4'); bg.addColorStop(1, '#b98d62'); }
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  setWorldTransform();
  const sc = 1 / B.scale; g.drawImage(B.G, B.minX, B.minY, B.G.width * sc, B.G.height * sc);
  drawGroundLife(g, t);
  g.drawImage(B.F, B.minX, B.minY, B.F.width * sc, B.F.height * sc);
  drawUpperLife(g, t);
  if (!night) clouds(g, t);
  // lighting / grade (screen space)
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (night) {
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#7c82bb'; g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'lighter'; setWorldTransform(); if (B.Em) g.drawImage(B.Em, B.minX, B.minY, B.Em.width * sc, B.Em.height * sc);
    floodlights(g, t); g.setTransform(1, 0, 0, 1, 0, 0);
  } else {
    g.globalCompositeOperation = 'soft-light'; const gr = g.createLinearGradient(0, 0, cv.width, cv.height); gr.addColorStop(0, 'rgba(255,214,140,0.85)'); gr.addColorStop(1, 'rgba(190,110,60,0.6)'); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
  }
  g.globalCompositeOperation = 'source-over';
  if (S.tilt) tiltShift(g);
  const vg2 = g.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * 0.45, cv.width / 2, cv.height / 2, Math.max(cv.width, cv.height) * 0.75);
  vg2.addColorStop(0, 'rgba(40,20,10,0)'); vg2.addColorStop(1, night ? 'rgba(5,5,15,0.55)' : 'rgba(60,30,10,0.35)'); g.fillStyle = vg2; g.fillRect(0, 0, cv.width, cv.height);
  g.globalAlpha = 0.05; g.fillStyle = g.createPattern(TEX.noise, 'repeat'); g.fillRect(0, 0, cv.width, cv.height); g.globalAlpha = 1;
  if (S.sel) selection(g, t);
}
let tsA = null, tsB = null;
function tiltShift(g) {
  const w = Math.ceil(cv.width / 6), h = Math.ceil(cv.height / 6);
  if (!tsA || tsA.width !== w || tsA.height !== h) { tsA = mkCanvas(w, h); tsB = mkCanvas(w, h); }
  const a = tsA.getContext('2d'), b = tsB.getContext('2d');
  a.globalCompositeOperation = 'copy'; a.filter = 'blur(1.2px)'; a.drawImage(cv, 0, 0, w, h); a.filter = 'none';
  b.globalCompositeOperation = 'copy'; b.drawImage(tsA, 0, 0); b.globalCompositeOperation = 'destination-in';
  const m = b.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.22, 'rgba(0,0,0,0.55)'); m.addColorStop(0.4, 'rgba(0,0,0,0)'); m.addColorStop(0.66, 'rgba(0,0,0,0)'); m.addColorStop(0.86, 'rgba(0,0,0,0.6)'); m.addColorStop(1, 'rgba(0,0,0,1)');
  b.fillStyle = m; b.fillRect(0, 0, w, h);
  g.imageSmoothingQuality = 'high'; g.drawImage(tsB, 0, 0, cv.width, cv.height);
}

/* ------------------------------------------------------------ ambient life */
const tmpL = () => ({ b: ctx, e: null, sh: [], pal: PALETTES[S.pal], season: S.season, r: Math.random });
function kitPlayer(g, x, y, body, shorts, s, t, ph) {
  const [sx, sy] = pt(x, y, 0), bob = Math.sin(t * 9 + ph) * 0.5 * s;
  g.fillStyle = 'rgba(25,30,10,0.35)'; g.beginPath(); g.ellipse(sx, sy, 2.3 * s, 1.0 * s, 0, 0, 7); g.fill();
  g.fillStyle = '#2a2420'; g.fillRect(sx - 1.1 * s, sy - 2.8 * s + Math.max(0, bob), 0.9 * s, 2.6 * s); g.fillRect(sx + 0.2 * s, sy - 2.8 * s + Math.max(0, -bob), 0.9 * s, 2.6 * s);
  g.fillStyle = shorts; g.fillRect(sx - 1.4 * s, sy - 4.2 * s, 2.8 * s, 1.6 * s);
  g.fillStyle = body; g.fillRect(sx - 1.6 * s, sy - 7.4 * s, 3.2 * s, 3.4 * s); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(sx - 1.6 * s, sy - 7.4 * s, 1.0 * s, 3.4 * s);
  g.fillStyle = SKIN[(ph * 10 | 0) % 6]; g.beginPath(); g.arc(sx, sy - 8.8 * s, 1.4 * s, 0, 7); g.fill();
}
function ball(g, x, y, z) { const [sx, sy] = pt(x, y, 0), [bx, by] = pt(x, y, z); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(sx, sy, 1.4, 0.7, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by - 1.1, 1.1, 0, 7); g.fill(); }
const F442 = [[0.05, 0.5], [0.2, 0.18], [0.18, 0.4], [0.18, 0.6], [0.2, 0.82], [0.38, 0.15], [0.36, 0.4], [0.36, 0.6], [0.38, 0.85], [0.47, 0.4], [0.47, 0.62]];
function drawGroundLife(g, t) {
  const W = B.W, P = PALETTES[S.pal], away = awayKit(P.p);
  // main pitch
  const [px, py, pw, pd] = W.pitch;
  if (S.match) {
    const bxn = 0.5 + 0.36 * Math.sin(t * 0.23) * Math.cos(t * 0.11), byn = 0.5 + 0.32 * Math.sin(t * 0.31 + 1);
    const items = [];
    for (const team of [0, 1]) F442.forEach(([fx, fy], i) => {
      let x = team ? 1 - fx : fx, y = fy; if (i) { x += (bxn - 0.5) * 0.42 + Math.sin(t * 0.7 + i * 1.7) * 0.02; y += (byn - 0.5) * 0.25 + Math.cos(t * 0.6 + i) * 0.03; }
      items.push({ x, y, team, gk: i === 0, ph: i + team * 11 });
    });
    for (const team of [0, 1]) { let best = null, bd = 9; for (const it of items) if (it.team === team && !it.gk) { const d = Math.hypot(it.x - bxn, it.y - byn); if (d < bd) { bd = d; best = it; } } best.x += (bxn - best.x) * 0.75; best.y += (byn - best.y) * 0.75; }
    items.push({ x: bxn - 0.06, y: byn + 0.12, ref: true, ph: 3.3 });
    items.sort((a, b) => a.x + a.y - b.x - b.y);
    for (const it of items) { const body = it.ref ? '#222' : it.gk ? (it.team ? '#7fd14a' : '#f1d53a') : it.team ? away : P.p, sh = it.ref ? '#222' : it.team ? shade(away, 0.6) : P.s; kitPlayer(g, px + it.x * pw, py + it.y * pd, body, sh, 1.05, t, it.ph); }
    ball(g, px + bxn * pw, py + byn * pd, Math.abs(Math.sin(t * 2.3)) * 0.25);
  } else {
    drill(g, { x: px, y: py, w: pw, d: pd, mode: S.stage === 1 ? 'kids' : 'train' }, t, P);
    // groundsman with mower stripes on pitch edge
    const mx = px + 0.4 + ((t * 0.25) % 1) * (pw - 0.8); kitPlayer(g, mx, py + pd - 0.35, '#e0782c', '#3a3a3a', 1, t, 7);
  }
  for (const pi of B.L.pitches) drill(g, pi, t, P, S.match);
  // sprinklers on training pitches (afternoon, non-matchday)
  if (!S.match) for (const [sx0, sy0] of B.L.sprinklers.slice(0, 2)) { const a = t * 1.6, [cx, cy] = pt(sx0, sy0, 0); g.fillStyle = 'rgba(220,240,255,0.55)'; for (let i = 0; i < 14; i++) { const r = 4 + i * 2.4, aa = a + i * 0.04; g.beginPath(); g.arc(cx + Math.cos(aa) * r * 1.4, cy + Math.sin(aa) * r * 0.7 - Math.sin((i / 14) * Math.PI) * 10, 0.9, 0, 7); g.fill(); } }
  // fans / walkers
  const n = S.match ? [0, 26, 40, 60, 80][S.stage] : 6;
  B.routes.forEach((route, ri) => {
    const lens = []; let tot = 0; for (let i = 1; i < route.length; i++) { const l = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); lens.push(l); tot += l; }
    for (let k = 0; k < n / 2; k++) {
      const r1 = ((k * 0.6180339 + ri * 0.37) % 1), sp = 0.55 + (k % 5) * 0.08; let d = ((t * sp / tot) + r1) % 1 * tot, i = 0; while (i < lens.length - 1 && d > lens[i]) { d -= lens[i]; i++; }
      const a = route[i], b = route[i + 1], f = Math.min(1, d / lens[i]), off = ((k % 3) - 1) * 0.16;
      const x = a[0] + (b[0] - a[0]) * f + (a[1] === b[1] ? 0 : off), y = a[1] + (b[1] - a[1]) * f + (a[1] === b[1] ? off : 0);
      if (x < 0.1 || y < 0.1 || x > W.W - 0.1 || y > W.D - 0.1) continue;
      const [sx, sy] = pt(x, y, 0), bob = Math.abs(Math.sin(t * 7 + k)) * 0.6, c = S.match ? (k % 3 ? P.p : k % 2 ? P.s : CLOTHES[k % 8]) : CLOTHES[k % 8];
      person(g, sx, sy - bob, c, S.ident === 'community' && k % 4 === 0 ? 0.7 : 0.95, SKIN[k % 6]);
    }
  });
  // road traffic
  const R = W.road, nCars = S.match ? 7 : 4, L = tmpL(); L.b = g;
  for (let i = 0; i < nCars + (S.match ? 2 : 1); i++) {
    const isBus = i >= nCars, dir = i % 2 ? -1 : 1, sp = isBus ? 1.1 : 1.6 + (i % 3) * 0.4, span = W.W + 6;
    let x = ((t * sp + i * 5.3) % span) - 3; if (dir < 0) x = W.W - x;
    const y = R.y + (dir > 0 ? 0.88 : 0.12), len = isBus ? 1.9 : 0.8;
    if (x < 0.05 || x > W.W - len - 0.05) continue;
    if (isBus) { bus(L, x, y, 'x', P.p, len); } else car(L, x, y, 'x', CARCOL[(i * 3) % CARCOL.length]);
    if (S.match) B._lights = (B._lights || []);
  }
}
function drill(g, pi, t, P, quiet) {
  const { x, y, w, d, mode } = pi;
  if (mode === 'kids') {
    const n = quiet ? 4 : 12, bxn = 0.5 + 0.3 * Math.sin(t * 0.5 + x), byn = 0.5 + 0.3 * Math.cos(t * 0.37 + y);
    const pts = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + t * 0.3, r = 0.08 + (i % 4) * 0.06; pts.push([bxn + Math.cos(a) * r * 1.3, byn + Math.sin(a) * r, i]); }
    pts.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    for (const [u, v, i] of pts) kitPlayer(g, x + Math.min(0.95, Math.max(0.05, u)) * w, y + Math.min(0.95, Math.max(0.05, v)) * d, pi.bib && i % 2 ? pi.bib : i % 2 ? P.p : P.s, '#2a2a2a', 0.72, t, i);
    ball(g, x + bxn * w, y + byn * d, 0); kitPlayer(g, x + 0.1 * w, y + 0.9 * d, '#2c2f36', '#2c2f36', 1, 0, 4);
    return;
  }
  if (quiet) { kitPlayer(g, x + w * 0.5, y + d * 0.5, '#e0782c', '#333', 1, t, 2); return; }
  const talent = S.ident === 'talent' || S.ident === 'academy';
  // rondo
  const cx = x + w * 0.3, cy = y + d * 0.5, r = Math.min(w, d) * 0.22, nR = talent ? 8 : 6, pts = [];
  for (let i = 0; i < nR; i++) { const a = (i / nR) * Math.PI * 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, i]); }
  const seg = Math.floor(t * 1.4), f = (t * 1.4) % 1, from = pts[(((seg * 3) % nR) + nR) % nR], to = pts[(((seg * 3 + 3) % nR) + nR) % nR];
  const bx = from[0] + (to[0] - from[0]) * f, by = from[1] + (to[1] - from[1]) * f;
  pts.push([bx + Math.sin(t * 3) * 0.2, by + 0.15, 98], [cx + Math.cos(t * 1.3) * r * 0.4, cy + Math.sin(t * 1.1) * r * 0.4, 99]);
  pts.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  for (const [u, v, i] of pts) kitPlayer(g, u, v, i >= 98 ? '#c8f04a' : P.p, P.s, 0.95, t, i);
  ball(g, bx, by, Math.sin(f * Math.PI) * 0.12);
  // shuttle runs
  const nS = talent ? 6 : 4; for (let i = 0; i < nS; i++) { const u = 0.62 + 0.26 * Math.abs(Math.sin(t * 0.9 + i * 0.6)); kitPlayer(g, x + u * w, y + (0.2 + (i / nS) * 0.65) * d, talent && i % 2 ? '#c8f04a' : P.s, P.p, 0.95, t * 1.4, i + 20); }
  kitPlayer(g, x + w * 0.5, y + d * 0.12, '#2c2f36', '#2c2f36', 1, 0, 5);
}
function drawUpperLife(g, t) {
  const P = PALETTES[S.pal], L = B.L;
  // flags
  for (const [i, f] of L.flags.entries()) {
    const [sx, sy] = pt(f.x, f.y, f.z), fw = 11, fh = 7, n = 8, ph = i * 0.7;
    for (let k = 0; k < n; k++) {
      const u0 = k / n, u1 = (k + 1) / n, w0 = Math.sin(t * 4 + ph - u0 * 4) * 1.6 * u0, w1 = Math.sin(t * 4 + ph - u1 * 4) * 1.6 * u1;
      const sh = 0.8 + 0.25 * Math.cos(t * 4 + ph - u0 * 4);
      g.fillStyle = shade(P.p, sh); g.beginPath(); g.moveTo(sx + u0 * fw, sy + w0); g.lineTo(sx + u1 * fw, sy + w1); g.lineTo(sx + u1 * fw, sy + w1 + fh / 2); g.lineTo(sx + u0 * fw, sy + w0 + fh / 2); g.fill();
      g.fillStyle = shade(P.s, sh); g.beginPath(); g.moveTo(sx + u0 * fw, sy + w0 + fh / 2); g.lineTo(sx + u1 * fw, sy + w1 + fh / 2); g.lineTo(sx + u1 * fw, sy + w1 + fh); g.lineTo(sx + u0 * fw, sy + w0 + fh); g.fill();
    }
  }
  // crowd scarves / bounce
  if (S.match && L.crowd.length) { const r = rng((t * 6) | 0); for (let i = 0; i < Math.min(160, L.crowd.length / 6); i++) { const c = L.crowd[(r() * L.crowd.length) | 0]; g.fillStyle = r() < 0.5 ? P.s : P.p; g.fillRect(c[0] - 2.2, c[1] - 4.2 - r() * 1.5, 4.4, 1.2); } }
  // steam from food
  for (const [x, y, z] of L.steam) for (let k = 0; k < 5; k++) { const ph = (t * 0.4 + k / 5) % 1, [sx, sy] = pt(x, y, z + ph * 0.9); g.fillStyle = `rgba(255,255,255,${0.32 * (1 - ph)})`; g.beginPath(); g.arc(sx + Math.sin(t + k) * 2, sy, 1.5 + ph * 3.5, 0, 7); g.fill(); }
  // fountain
  for (const [x, y, z] of L.fountain) { const [sx, sy] = pt(x, y, z); for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, ph = (t * 0.9 + k * 0.13) % 1, r = ph * 12, hgt = Math.sin(ph * Math.PI) * 10; g.fillStyle = 'rgba(225,245,255,0.75)'; g.beginPath(); g.arc(sx + Math.cos(a) * r, sy + Math.sin(a) * r * 0.5 - hgt - 6, 0.9, 0, 7); g.fill(); } }
  for (const [x, y, z] of L.sparkles) { const [sx, sy] = pt(x, y, z), a = Math.max(0, Math.sin(t * 2.5 + x)); g.fillStyle = `rgba(255,245,200,${a})`; g.beginPath(); g.moveTo(sx, sy - 4); g.lineTo(sx + 1, sy - 1); g.lineTo(sx + 4, sy); g.lineTo(sx + 1, sy + 1); g.lineTo(sx, sy + 4); g.lineTo(sx - 1, sy + 1); g.lineTo(sx - 4, sy); g.lineTo(sx - 1, sy - 1); g.fill(); }
  // blimp (commercial identity)
  if (S.ident === 'commercial' && S.stage >= 2) {
    const W = B.W, u = ((t * 0.02) % 1.4) - 0.2, x = u * W.W, y = W.D * 0.35, z = 7;
    const [gx, gy] = pt(x, y, 0); g.fillStyle = 'rgba(40,20,10,0.12)'; g.beginPath(); g.ellipse(gx + 30, gy, 30, 10, 0, 0, 7); g.fill();
    const [sx, sy] = pt(x, y, z), gr = g.createLinearGradient(0, sy - 12, 0, sy + 12); gr.addColorStop(0, '#fbf7ee'); gr.addColorStop(1, '#b9b2a6');
    g.fillStyle = gr; g.beginPath(); g.ellipse(sx, sy, 34, 12, 0.18, 0, 7); g.fill(); g.fillStyle = P.p; g.beginPath(); g.ellipse(sx, sy, 34, 4, 0.18, 0, 7); g.fill();
    g.save(); g.translate(sx, sy); g.rotate(0.18); g.fillStyle = P.s; g.font = '800 6px system-ui'; g.textAlign = 'center'; g.fillText(CLUB.short, 0, 2); g.restore();
    g.fillStyle = '#555'; g.fillRect(sx - 5, sy + 11, 10, 4);
  }
  // birds
  if (!S.match) { g.strokeStyle = 'rgba(50,35,25,0.7)'; g.lineWidth = 0.9; for (let i = 0; i < 4; i++) { const x = ((t * 14 + i * 37) % 900) - 300 + B.fit.x0 * 0.3, y = B.fit.y0 + 40 + i * 9 + Math.sin(t + i) * 4, fl = Math.sin(t * 8 + i) * 2.4; g.beginPath(); g.moveTo(x - 4, y - fl); g.lineTo(x, y); g.lineTo(x + 4, y - fl); g.stroke(); } }
}
function clouds(g, t) {
  const W = B.W; g.save(); poly(g, [pt(0, 0), pt(W.W, 0), pt(W.W, W.D), pt(0, W.D)]); g.clip(); g.globalCompositeOperation = 'multiply';
  for (let i = 0; i < 3; i++) { const u = ((t * 0.012 + i * 0.37) % 1.3) - 0.15, [cx, cy] = pt(u * W.W * 1.2, W.D * (0.2 + i * 0.3)), r = 120 + i * 30; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(90,80,110,0.22)'); gr.addColorStop(1, 'rgba(90,80,110,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, r, r * 0.5, 0, 0, 7); g.fill(); }
  g.restore();
}
function floodlights(g, t) {
  setWorldTransform(); const W = B.W, [px, py, pw, pd] = W.pitch;
  const lvl = W.stage; if (lvl < 2 && !B.L.masts.length) { /* stage 1: lamps only */ }
  const strength = [0, 0.18, 0.3, 0.42, 0.5][lvl];
  // pitch wash
  g.save(); poly(g, [pt(px - 0.4, py - 0.4), pt(px + pw + 0.4, py - 0.4), pt(px + pw + 0.4, py + pd + 0.4), pt(px - 0.4, py + pd + 0.4)]); g.clip();
  const [cx, cy] = pt(px + pw / 2, py + pd / 2), gr = g.createRadialGradient(cx, cy, 10, cx, cy, pw * HW * 0.9); gr.addColorStop(0, `rgba(255,250,225,${strength})`); gr.addColorStop(1, `rgba(255,240,200,${strength * 0.4})`); g.fillStyle = gr; g.fillRect(cx - 600, cy - 400, 1200, 800); g.restore();
  for (const p of B.L.pitches) { if (lvl < 3) continue; const [qx, qy] = pt(p.x + p.w / 2, p.y + p.d / 2), gg = g.createRadialGradient(qx, qy, 4, qx, qy, p.w * HW * 0.7); gg.addColorStop(0, 'rgba(255,250,225,0.12)'); gg.addColorStop(1, 'rgba(255,250,225,0)'); g.fillStyle = gg; g.beginPath(); g.ellipse(qx, qy, p.w * HW, p.d * HH * 1.6, 0, 0, 7); g.fill(); }
  // beams
  for (const m of B.L.masts) {
    const [hx, hy] = pt(m.x, m.y, m.z), [tx, ty] = pt(Math.min(Math.max(m.x, px + 1), px + pw - 1), Math.min(Math.max(m.y, py + 1), py + pd - 1)), ang = Math.atan2(ty - hy, tx - hx), len = Math.hypot(tx - hx, ty - hy) * 1.1;
    g.save(); g.translate(hx, hy); g.rotate(ang); const bg = g.createLinearGradient(0, 0, len, 0); bg.addColorStop(0, 'rgba(255,250,225,0.22)'); bg.addColorStop(1, 'rgba(255,250,225,0)'); g.fillStyle = bg; g.beginPath(); g.moveTo(0, -3); g.lineTo(len, -len * 0.28); g.lineTo(len, len * 0.28); g.lineTo(0, 3); g.fill(); g.restore();
  }
  for (const rl of B.L.roofLights) { const [ax, ay] = pt(rl.rr[0], rl.rr[1] + rl.rr[3], rl.z), [bx2, by2] = pt(rl.rr[0] + rl.rr[2], rl.rr[1] + (rl.side === 'W' ? 0 : rl.rr[3]), rl.z); const gl = g.createLinearGradient(ax, ay, ax, ay + 60); gl.addColorStop(0, 'rgba(255,250,225,0.25)'); gl.addColorStop(1, 'rgba(255,250,225,0)'); g.fillStyle = gl; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx2, by2); g.lineTo(bx2, by2 + 60); g.lineTo(ax, ay + 60); g.fill(); }
  // camera flashes + headlights
  if (B.L.crowd.length && !S.reduced) { const r = rng((t * 10) | 0); for (let i = 0; i < 4; i++) { const c = B.L.crowd[(r() * B.L.crowd.length) | 0]; if (r() < 0.6) { const fg = g.createRadialGradient(c[0], c[1] - 4, 0, c[0], c[1] - 4, 5); fg.addColorStop(0, 'rgba(255,255,255,1)'); fg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = fg; g.fillRect(c[0] - 5, c[1] - 9, 10, 10); } } }
  const R = W.road; for (let i = 0; i < 9; i++) { const isBus = i >= 7, dir = i % 2 ? -1 : 1, sp = isBus ? 1.1 : 1.6 + (i % 3) * 0.4, span = W.W + 6; let x = ((t * sp + i * 5.3) % span) - 3; if (dir < 0) x = W.W - x; const len = isBus ? 1.9 : 0.8; if (x < 0.05 || x > W.W - len - 0.05) continue; const fx = dir > 0 ? x + len : x, y = R.y + (dir > 0 ? 0.88 : 0.12) + 0.2, [hx, hy] = pt(fx, y, 0.12); g.save(); g.translate(hx, hy); g.rotate(Math.atan2(HH, HW) + (dir < 0 ? Math.PI : 0)); const hg = g.createLinearGradient(0, 0, 18, 0); hg.addColorStop(0, 'rgba(255,240,200,0.55)'); hg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = hg; g.beginPath(); g.moveTo(0, -1.5); g.lineTo(18, -5); g.lineTo(18, 5); g.lineTo(0, 1.5); g.fill(); g.restore(); }
}
function selection(g, t) {
  setWorldTransform(); const ents = [...B.W.ents.filter(e => e.id === S.sel)];
  const a = 0.55 + 0.35 * Math.sin((S.reduced ? 1 : t) * 4);
  for (const e of ents) { if (['mast', 'boards', 'dugout', 'railing'].includes(e.type)) continue; const m = 0.12; poly(g, [pt(e.x - m, e.y - m), pt(e.x + e.w + m, e.y - m), pt(e.x + e.w + m, e.y + e.d + m), pt(e.x - m, e.y + e.d + m)]); g.fillStyle = `rgba(255,226,140,${a * 0.22})`; g.fill(); g.setLineDash([6 / cam.z, 4 / cam.z]); g.lineWidth = 2.2 / cam.z; g.strokeStyle = `rgba(255,240,190,${a})`; g.shadowColor = 'rgba(255,200,90,0.9)'; g.shadowBlur = 10; g.stroke(); g.shadowBlur = 0; g.setLineDash([]); }
  const e0 = selEnt(); if (e0) { const [sx, sy] = pt(e0.x + e0.w / 2, e0.y + e0.d / 2, entH(e0) + 0.6 + 0.15 * Math.sin((S.reduced ? 1 : t) * 3)); g.fillStyle = '#ffd66b'; g.strokeStyle = '#7a4a12'; g.lineWidth = 1.5 / cam.z; const r = 7 / Math.sqrt(cam.z); g.beginPath(); g.moveTo(sx, sy + r * 1.6); g.lineTo(sx - r, sy); g.lineTo(sx + r, sy); g.closePath(); g.fill(); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

/* ------------------------------------------------------------ input: pan, pinch, wheel, tap */
const ptrs = new Map(); let pinch0 = null, moved = 0, rebakeTimer = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.z }; } });
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 1) { cam.x -= (e.clientX - prev[0]) / cam.z; cam.y -= (e.clientY - prev[1]) / cam.z; moved += Math.abs(e.clientX - prev[0]) + Math.abs(e.clientY - prev[1]); }
  else if (ptrs.size === 2 && pinch0) { const [a, b] = [...ptrs.values()]; zoomTo(pinch0.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch0.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); moved += 10; }
  clampCam();
});
cv.addEventListener('pointerup', e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = null; if (moved < 6 && ptrs.size === 0) tap(e.clientX, e.clientY); });
cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch0 = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); zoomTo(cam.z * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
function zoomTo(z, sx, sy) {
  const f = B.fit, zMin = Math.min(VW / (f.x1 - f.x0), VH / (f.y1 - f.y0)) * 0.7, zMax = 4.5; z = Math.max(zMin, Math.min(zMax, z));
  const wx = cam.x + (sx - VW / 2) / cam.z, wy = cam.y + (sy - VH / 2) / cam.z; cam.z = z; cam.x = wx - (sx - VW / 2) / z; cam.y = wy - (sy - VH / 2) / z; clampCam(); scheduleRebake();
}
function clampCam() { const f = B.fit; cam.x = Math.max(f.x0, Math.min(f.x1, cam.x)); cam.y = Math.max(f.y0 - 100, Math.min(f.y1 + 100, cam.y)); }
function desiredScale() { return Math.max(0.9, Math.min(2.6, cam.z * DPR * 1.25)); }
function scheduleRebake() { clearTimeout(rebakeTimer); rebakeTimer = setTimeout(() => { const d = desiredScale(); if (Math.abs(d - B.scale) / B.scale > 0.3) { S.bakeScale = d; bake(); } }, 220); }
function screenToWorld(sx, sy) { return [cam.x + (sx - VW / 2) / cam.z, cam.y + (sy - VH / 2) / cam.z]; }
function tap(sx, sy) {
  const p = screenToWorld(sx, sy);
  const cand = B.W.ents.filter(e => e.id && !e.flat).slice().sort((a, b) => (b.x + (b.w || 0) / 2 + b.y + (b.d || 0) / 2) - (a.x + (a.w || 0) / 2 + a.y + (a.d || 0) / 2));
  let hit = cand.find(e => inPoly(p, entHull(e)));
  if (!hit) hit = B.W.ents.find(e => e.id && e.flat && inPoly(p, entHull(e)));
  if (hit) select(hit.id); else closePanel();
}

/* ------------------------------------------------------------ UI */
const $ = id => document.getElementById(id);
function drawHudCrest() { const c = $('crest'), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height / 2); drawCrest(g, PALETTES[S.pal], S.crest, c.height * 0.9); }
function syncUI() {
  $('clubName').textContent = CLUB.name;
  const ts = S.tl && TIMELINE[S.tl];
  $('stageName').textContent = ts ? `${ts.label} played · Stage ${S.stage} · Div ${ts.league.division} · ${ts.fans.toLocaleString('en-GB')} fans` : `Stage ${S.stage} · ${STAGES[S.stage].name}`;
  document.querySelectorAll('[data-tl]').forEach(b => b.classList.toggle('on', (b.dataset.tl || null) === S.tl));
  $('identName').textContent = IDENTITIES[S.ident].name; $('emph').textContent = IDENTITIES[S.ident].emph;
  document.querySelectorAll('[data-stage]').forEach(b => b.classList.toggle('on', +b.dataset.stage === S.stage));
  document.querySelectorAll('[data-id]').forEach(b => b.classList.toggle('on', b.dataset.id === S.ident));
  document.querySelectorAll('[data-pal]').forEach(b => b.classList.toggle('on', +b.dataset.pal === S.pal));
  document.querySelectorAll('[data-crest]').forEach(b => b.classList.toggle('on', b.dataset.crest === S.crest));
  document.querySelectorAll('[data-season]').forEach(b => b.classList.toggle('on', b.dataset.season === S.season));
  $('match').classList.toggle('on', S.match); $('match').textContent = S.match ? 'Matchday · evening' : 'Matchday off'; $('motion').classList.toggle('on', S.reduced); $('tilt').classList.toggle('on', S.tilt);
  document.documentElement.style.setProperty('--team', PALETTES[S.pal].p); document.documentElement.style.setProperty('--team2', PALETTES[S.pal].s);
  document.body.classList.toggle('night', S.match); document.body.classList.toggle('noui', !S.ui);
  drawHudCrest();
}
function buildUI() {
  $('stages').innerHTML = [1, 2, 3, 4].map(s => `<button data-stage="${s}" title="${STAGES[s].name}"><b>${s}</b><span>${STAGES[s].short}</span></button>`).join('');
  $('timeline').innerHTML = `<span style="font-size:11px;font-weight:800;opacity:.75">Played</span>` + ['10min', '1h', '10h', '100h'].map(k => `<button class="chip" data-tl="${k}">${TIMELINE[k].label.replace('min', ' min').replace(/(\d)h/, '$1 h')}</button>`).join('') + `<button class="chip" data-tl="">Free play</button>`;
  $('idents').innerHTML = Object.entries(IDENTITIES).map(([k, v]) => `<button class="chip" data-id="${k}">${v.name}</button>`).join('');
  $('pals').innerHTML = PALETTES.map((p, i) => `<button class="sw" data-pal="${i}" title="${p.name}" style="--a:${p.p};--b:${p.s}"></button>`).join('');
  $('crests').innerHTML = ['shield', 'round', 'badge'].map(c => `<button class="mini" data-crest="${c}">${c[0].toUpperCase() + c.slice(1)}</button>`).join('');
  $('seasons').innerHTML = ['summer', 'autumn', 'winter'].map(c => `<button class="mini" data-season="${c}">${c[0].toUpperCase() + c.slice(1)}</button>`).join('');
  document.body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; let re = false, refit = false;
    if (b.dataset.tl !== undefined) { applyTimeline(b.dataset.tl || null); re = refit = true; closePanel(); }
    if (b.dataset.stage) { applyTimeline(null); S.stage = +b.dataset.stage; re = refit = true; closePanel(); }
    if (b.dataset.id) { applyTimeline(null); S.ident = b.dataset.id; re = true; if (S.sel) { S.preview = false; } }
    if (b.dataset.pal) { S.pal = +b.dataset.pal; re = true; }
    if (b.dataset.crest) { S.crest = b.dataset.crest; re = true; }
    if (b.dataset.season) { S.season = b.dataset.season; re = true; }
    if (b.id === 'match') { S.match = !S.match; re = true; }
    if (b.id === 'motion') S.reduced = !S.reduced;
    if (b.id === 'tilt') S.tilt = !S.tilt;
    if (b.id === 'zin') zoomTo(cam.z * 1.35, VW / 2, VH / 2);
    if (b.id === 'zout') zoomTo(cam.z / 1.35, VW / 2, VH / 2);
    if (b.id === 'fit') { fitCamera(); scheduleRebake(); }
    if (b.id === 'close') closePanel();
    if (b.id === 'preview') { S.preview = !S.preview; re = true; }
    if (b.id === 'tray-toggle') document.body.classList.toggle('collapsed');
    if (re) { bake(); if (refit) { fitCamera(); } if (S.sel) fillPanel(); }
    syncUI();
  });
}
function selEnt() { return B.W.ents.find(e => e.id === S.sel && e.type !== 'mast' && e.type !== 'boards' && e.type !== 'railing' && e.type !== 'dugout') || B.W.ents.find(e => e.id === S.sel); }
function select(id) { S.sel = id; S.preview = false; const e = selEnt(); S.selType = id === 'stadium' ? 'stadium' : e.type; bake(); fillPanel(); $('panel').classList.add('open'); syncUI(); }
function closePanel() { const had = S.preview; S.sel = null; S.preview = false; $('panel').classList.remove('open'); if (had) bake(); }
function catKey(e) { return e.id === 'stadium' ? 'stadium' : e.id === 'pitch' ? 'pitch' : e.type; }
function fillPanel() {
  const e = selEnt(); if (!e) return; const ck = catKey(e), C = CATALOG[ck];
  let lvl = ck === 'stadium' ? S.stage : e.lvl; if (S.preview && ck !== 'stadium' && ck !== 'feature') lvl -= 1;
  const name = ck === 'feature' ? IDENTITIES[S.ident].feat || 'Identity feature' : C.name, max = ck === 'stadium' || ck === 'feature' ? 4 : 4;
  $('pTitle').textContent = name; $('pLevel').textContent = `Level ${lvl} · ${ck === 'feature' ? C.lv[lvl - 1] : C.lv[lvl - 1]}`;
  $('pDesc').textContent = ck === 'feature' ? `${IDENTITIES[S.ident].name} signature: ${IDENTITIES[S.ident].emph}.` : C.desc;
  const canUp = lvl < max && !(ck === 'offices' || ck === 'hq' || ck === 'hall' || ck === 'plaza');
  $('pNextName').textContent = canUp ? `Next: ${C.lv[lvl]}` : 'Max level for this stage';
  $('pEff').textContent = canUp ? `${C.eff[lvl - 1] || ''}` : ''; $('pCost').textContent = canUp ? `£${COSTS[lvl + 0].toLocaleString('en-GB')} · ${[0, '2m', '45m', '6h', '1d'][lvl]} build` : '';
  $('preview').style.display = canUp && ck !== 'stadium' && ck !== 'feature' ? '' : 'none'; $('preview').textContent = S.preview ? 'Hide preview' : 'Preview on map';
  $('preview').classList.toggle('on', S.preview);
  thumb($('tCur'), e, lvl, ck); if (canUp) { thumb($('tNext'), e, lvl + 1, ck); $('tNext').style.opacity = 1; } else { $('tNext').getContext('2d').clearRect(0, 0, 999, 999); $('tNext').style.opacity = 0.3; }
}
function thumb(c, e, lvl, ck) {
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
  let ents;
  if (ck === 'stadium' || ck === 'pitch') { const Wd = buildWorld(lvl, S.ident); ents = Wd.ents.filter(x => x.id === 'stadium' || x.id === 'pitch'); if (ck === 'pitch') ents = Wd.ents.filter(x => x.id === 'pitch').map(x => ({ ...x, lvl })); }
  else if (ck === 'feature') { const Wd = buildWorld(lvl, S.ident); ents = Wd.ents.filter(x => x.id === 'feature'); }
  else ents = B.W.ents.filter(x => x.id === e.id).map(x => ({ ...x, lvl }));
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const x of ents) for (const p of entHull(x)) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const s = Math.min((c.width - 16) / (x1 - x0), (c.height - 16) / (y1 - y0));
  g.setTransform(s, 0, 0, s, c.width / 2 - ((x0 + x1) / 2) * s, c.height / 2 - ((y0 + y1) / 2) * s);
  const L = newL(g, null, { match: false, crowd: null, flags: null, masts: null, lamps: null, steam: null, pitches: null, sprinklers: null, fountain: null, sparkles: null, roofLights: null });
  let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; for (const x of ents) { bx0 = Math.min(bx0, x.x); by0 = Math.min(by0, x.y); bx1 = Math.max(bx1, x.x + (x.w || 0)); by1 = Math.max(by1, x.y + (x.d || 0)); }
  flat(L, bx0 - 0.4, by0 - 0.4, bx1 - bx0 + 0.8, by1 - by0 + 0.8, pat(g, 'grass', 0.42));
  for (const x of ents) if (x.flat) FLAT[x.type](L, x);
  const objs = ents.filter(x => !x.flat).sort((a, b) => (a.x + (a.w || 0) / 2 + a.y + (a.d || 0) / 2) - (b.x + (b.w || 0) / 2 + b.y + (b.d || 0) / 2));
  for (const x of objs) DRAW[x.type](L, x);
}

/* ------------------------------------------------------------ close-up mode: ?closeup=<building>&lvl=1..4
 * Renders ONE building at one upgrade level, large, on a small diorama tile (same art code as the map). */
const CU_NAMES = { stadium: 'Stadium & main stand', clubhouse: 'Clubhouse', academy: 'Academy', training: 'Training ground', shop: 'Fan shop / megastore', offices: 'Club offices', food: 'Food & drink', lockers: 'Changing rooms', parking: 'Parking', hq: 'Headquarters' };
function closeupEnts(kind, lvl) {
  if (kind === 'stadium') return buildWorld(lvl, 'balanced').ents.filter(e => e.id === 'stadium' || e.id === 'pitch');
  if (kind === 'offices' && lvl <= 2) return [{ type: 'offices', id: 'offices', x: 0, y: 0, w: 2.4, d: 1.2, lvl: 2, names: ['RECRUITMENT'] }];
  if (kind === 'offices' && lvl === 3) return [{ type: 'offices', id: 'offices', x: 0, y: 0, w: 9.0, d: 2.2, lvl: 3 }];
  const st = { clubhouse: lvl, academy: Math.max(2, lvl), shop: lvl, food: lvl, training: lvl, lockers: Math.min(2, lvl), parking: lvl, offices: 4, hq: 4 }[kind] || 4;
  return buildWorld(st, 'balanced').ents.filter(e => e.id === kind).map(e => ({ ...e, lvl }));
}
function renderCloseup(kind, lvl) {
  const ents = closeupEnts(kind, lvl), W2 = cv.width, H2 = cv.height;
  let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; for (const x of ents) { bx0 = Math.min(bx0, x.x); by0 = Math.min(by0, x.y); bx1 = Math.max(bx1, x.x + (x.w || 0.3)); by1 = Math.max(by1, x.y + (x.d || 0.3)); }
  const m = kind === 'stadium' ? 0.5 : 0.7; bx0 -= m; by0 -= m; bx1 += m; by1 += m;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const P = [pt(bx0, by1, -0.4), pt(bx1, by0, 0), pt(bx0, by0, 0), pt(bx1, by1, -0.4)]; for (const x of ents) P.push(...entHull(x));
  for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const top = 74 * DPR, bot = 20 * DPR, s = Math.min((W2 - 30 * DPR) / (x1 - x0), (H2 - top - bot) / (y1 - y0));
  const T = [s, 0, 0, s, W2 / 2 - ((x0 + x1) / 2) * s, top + (H2 - top - bot) / 2 - ((y0 + y1) / 2) * s];
  const mk = () => { const c = mkCanvas(W2, H2), g = c.getContext('2d'); g.setTransform(...T); return [c, g]; };
  const [Gc, gG] = mk(), [Oc, gO] = mk();
  const L = newL(gG, null, { match: false, night: false, crowd: null, flags: [], masts: [], lamps: [], steam: [], pitches: [], sprinklers: [], fountain: [], sparkles: [], roofLights: [] });
  box(L, bx0, by0, -0.4, bx1 - bx0, by1 - by0, 0.4, '#8a6440', { topFill: pat(gG, 'grass', 0.42), noShadow: true });
  face(gG, 'L', bx0, by1, -0.4, f => { f.fillStyle = 'rgba(60,35,15,0.25)'; for (let v = 0.08; v < 0.4; v += 0.12) f.fillRect(0, v, bx1 - bx0, 0.03); });
  for (const x of ents) if (x.flat) FLAT[x.type](L, x);
  L.b = gO; const objs = ents.filter(x => !x.flat).sort((a, b) => (a.x + (a.w || 0) / 2 + a.y + (a.d || 0) / 2) - (b.x + (b.w || 0) / 2 + b.y + (b.d || 0) / 2));
  for (const x of objs) DRAW[x.type](L, x);
  const Sh = mkCanvas(W2, H2), gs = Sh.getContext('2d'); gs.setTransform(...T); drawShadowList(gs, L.sh, false);
  const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0);
  const bg = g.createRadialGradient(W2 * 0.45, H2 * 0.35, 10, W2 * 0.5, H2 * 0.5, Math.max(W2, H2) * 0.8); bg.addColorStop(0, '#f3e2c4'); bg.addColorStop(1, '#b98d62'); g.fillStyle = bg; g.fillRect(0, 0, W2, H2);
  g.drawImage(Gc, 0, 0); g.save(); g.filter = `blur(${(0.045 * s).toFixed(1)}px)`; g.globalAlpha = 0.3; g.globalCompositeOperation = 'multiply'; g.drawImage(Sh, 0, 0); g.restore(); g.drawImage(Oc, 0, 0);
  // flags as static pennants (no animation in close-ups)
  g.setTransform(...T); for (const f of L.flags) { const [sx, sy] = pt(f.x, f.y, f.z); g.fillStyle = PALETTES[S.pal].p; g.fillRect(sx, sy, 11, 3.5); g.fillStyle = PALETTES[S.pal].s; g.fillRect(sx, sy + 3.5, 11, 3.5); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'soft-light'; const gr = g.createLinearGradient(0, 0, W2, H2); gr.addColorStop(0, 'rgba(255,214,140,0.85)'); gr.addColorStop(1, 'rgba(190,110,60,0.6)'); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
  g.globalCompositeOperation = 'source-over'; const v2 = g.createRadialGradient(W2 / 2, H2 / 2, Math.min(W2, H2) * 0.45, W2 / 2, H2 / 2, Math.max(W2, H2) * 0.75); v2.addColorStop(0, 'rgba(40,20,10,0)'); v2.addColorStop(1, 'rgba(60,30,10,0.3)'); g.fillStyle = v2; g.fillRect(0, 0, W2, H2);
  const C = CATALOG[kind === 'stadium' ? 'stadium' : kind];
  $('cuTitle').textContent = CU_NAMES[kind] || kind; $('cuLevel').textContent = `Level ${lvl}` + (C && C.lv[lvl - 1] && C.lv[lvl - 1] !== '–' ? ` · ${C.lv[lvl - 1]}` : '');
}

/* ------------------------------------------------------------ boot */
window.addEventListener('resize', () => { resize(); if (!Q.get('closeup')) fitCamera(); });
if (Q.get('closeup')) {
  S.ui = false; document.body.classList.add('closeup', 'noui'); resize(); buildTextures(S.season); texSeason = S.season; syncUI();
  renderCloseup(Q.get('closeup'), +(Q.get('lvl') || 1)); window.__ready = true;
} else {
resize(); buildUI(); S.bakeScale = 1.2; bake();
fitCamera(Q.get('fz') ? +Q.get('fz') : undefined);
if (Q.get('cx')) { const [wx, wy] = pt(+Q.get('cx'), +Q.get('cy'), 0); cam.x = wx; cam.y = wy; }
if (Q.get('z')) cam.z = +Q.get('z');
S.bakeScale = desiredScale(); bake();
syncUI();
if (Q.get('sel')) select(Q.get('sel'));
if (Q.get('preview') === '1' && S.sel) { S.preview = true; bake(); fillPanel(); syncUI(); }
requestAnimationFrame(frame);
setTimeout(() => { window.__ready = true; }, 400);
}
