/* A-lean bake step (build time only, never shipped).
 * Runs direction A's own drawing code (../src-a, copied verbatim from claude/visual-direction-a @53b93a0)
 * in headless Chrome and turns every static object into a transparent PNG sprite:
 *   K  = object drawn with all club colours = black
 *   P  = primary = white (others black)      -> primary "mask"   (P - K)
 *   S  = secondary = white (others black)    -> secondary "mask" (S - K)
 * A's colour model is linear in the club colour (shade/mix/rgba), so any palette is recovered exactly as
 *   out = K + primary * (P - K) + secondary * (S - K)        (premultiplied RGB, per channel)
 * Club name and crest are NOT baked: the calls are intercepted and stored as a matrix + arguments, and the
 * runtime draws them as vector (ART_LICENSE rule: names/crests never inside images).
 * Static layer is drawn with R.motion = false (no tree sway etc.). Only flags/bunting (6 frames) and
 * matchday crowds (2 frames) get flipbook frames. */
'use strict';
var scene = null;                       // read by A's drawWorldBase()
const BS = 2;                           // sprite bake scale: 2 px per world px (sharp to cam.z 1.0 @2x)
const BG = 1.25;                        // ground bake scale
const SENT = 'RIVERSIDE FC';
const IDENT = new URLSearchParams(location.search).get('id') || 'talent';
const PAL = { K: { primary: '#000000', secondary: '#000000', crest: 'shield' }, P: { primary: '#FFFFFF', secondary: '#000000', crest: 'shield' }, S: { primary: '#000000', secondary: '#FFFFFE', crest: 'shield' } }; // FFFFFE: A has one colour conditional (food Lv2 umbrella: secondary === '#FFFFFF')
const TEST_PAL = { primary: '#1E3F7A', secondary: '#F2B705', crest: 'shield' }; // A's "Navy & Gold" for validation

/* ---- intercept crest + club-name text ---- */
const rec = { mode: 'draw', list: [], base: null };
const _crest = crest, _faceText = faceText;
crest = function (c, cx, cy, r, pal, shape) {
  if (rec.mode === 'skip') return;
  if (rec.mode === 'rec') { rec.list.push({ k: 'crest', m: rel(c), cx, cy, r }); return; }
  _crest(c, cx, cy, r, pal, shape);
};
faceText = function (c, txt, u, v, size, col, align, weight) {
  if (txt === SENT) {
    if (rec.mode === 'skip') return;
    if (rec.mode === 'rec') { rec.list.push({ k: 'name', m: rel(c), u, v, size, col, align, weight }); return; }
  }
  _faceText(c, txt, u, v, size, col, align, weight);
};
function rel(c) { // canvas-pixel matrix -> world px relative to the sprite anchor
  const M = c.getTransform(), b = rec.base;
  const W = new DOMMatrix().translate(b.a0x - b.ax, b.a0y - b.ay).scale(1 / b.scale).multiply(M);
  return [W.a, W.b, W.c, W.d, W.e, W.f].map(v => +v.toFixed(5));
}

/* ---- canvas helpers ---- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function drawInto(cv, scale, a0x, a0y, fn, base) {
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, -a0x * scale, -a0y * scale);
  R.ctx = ctx; rec.base = { ...base, a0x, a0y, scale }; fn(); return ctx;
}
function alphaBox(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
}
const same = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1) return false; return true; };
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i += 7) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + s.length.toString(36); }

/* composite exactly like the runtime does (for validation) */
function compose(K, L, cols) {
  const out = new Uint8ClampedArray(K.length);
  for (let i = 0; i < K.length; i += 4) {
    const a = K[i + 3]; if (!a) continue; const fa = a / 255;
    for (let ch = 0; ch < 3; ch++) {
      let v = K[i + ch] * fa;
      for (const [slot, rgb] of cols) { const Ld = L[slot]; if (Ld) v += rgb[ch] / 255 * (Ld[i + ch] * Ld[i + 3] / 255 - K[i + ch] * fa); }
      out[i + ch] = v / fa;
    }
    out[i + 3] = a;
  }
  return out;
}
const err = { n: 0, sum: 0, max: 0, worst: '', bad: [] };
function validate(name, K, L, direct) {
  const out = compose(K, L, [['P', hexRgb(TEST_PAL.primary)], ['S', hexRgb(TEST_PAL.secondary)]]);
  let s = 0, n = 0, mx = 0;
  for (let i = 0; i < out.length; i += 4) { if (direct[i + 3] < 250 || K[i + 3] < 250) continue; for (let ch = 0; ch < 3; ch++) { const e = Math.abs(out[i + ch] - direct[i + ch]); s += e; if (e > mx) mx = e; } n += 3; }
  err.n += n; err.sum += s; if (mx > err.max) { err.max = mx; err.worst = name; }
  let nb = 0; for (let i = 0; i < out.length; i += 4) { if (direct[i + 3] < 250 || K[i + 3] < 250) continue; if (Math.abs(out[i] - direct[i]) + Math.abs(out[i + 1] - direct[i + 1]) + Math.abs(out[i + 2] - direct[i + 2]) > 24) nb++; }
  if (nb) err.bad.push(name + ': ' + nb + ' px > 24/765, max ' + mx);
}

/* ---- bake one drawable (static object or ground) in K/P/S (+frames) ---- */
function bakeDrawable(name, drawWith, anchor, opts = {}) {
  const scale = opts.scale || BS;
  // 1. bbox at low res
  let rect = opts.rect;
  if (!rect) {
    const lo = 0.5, span = [2400, 2400], a0x = anchor[0] - 1200, a0y = anchor[1] - 1500;
    const cv = canvas(span[0] * lo, span[1] * lo);
    rec.mode = 'draw'; const ctx = drawInto(cv, lo, a0x, a0y, () => drawWith('K'), { ax: anchor[0], ay: anchor[1] });
    const bb = alphaBox(ctx, cv.width, cv.height); if (!bb) return null;
    if (bb[0] === 0 || bb[1] === 0 || bb[2] === cv.width || bb[3] === cv.height) console.warn('bbox touches edge', name);
    rect = [a0x + bb[0] / lo - 4, a0y + bb[1] / lo - 4, a0x + bb[2] / lo + 4, a0y + bb[3] / lo + 4];
  }
  const w = (rect[2] - rect[0]) * scale, h = (rect[3] - rect[1]) * scale, cv = canvas(w, h);
  const grab = (which, mode) => { rec.mode = mode; const ctx = drawInto(cv, scale, rect[0], rect[1], () => drawWith(which), { ax: anchor[0], ay: anchor[1] }); return { data: ctx.getImageData(0, 0, cv.width, cv.height).data, url: cv.toDataURL('image/png') }; };
  rec.list = [];
  const frames = [];
  const nF = opts.frames || 1;
  for (let f = 0; f < nF; f++) {
    if (nF > 1) { R.motion = true; R.t = f * opts.period / nF; } else { R.motion = false; R.t = 0; }
    const K = grab('K', f === 0 ? 'rec' : 'skip');
    const P = grab('P', 'skip'), S = grab('S', 'skip');
    const fr = { K: K.url };
    const L = {};
    if (!same(P.data, K.data)) { fr.P = P.url; L.P = P.data; }
    if (!same(S.data, K.data)) { fr.S = S.url; L.S = S.data; }
    if (f === 0 && opts.validate !== false) { const D = grab('T', 'skip'); validate(name, K.data, L, D.data); }
    frames.push(fr);
  }
  R.motion = false; R.t = 0;
  const sprite = { w: cv.width, h: cv.height, scale, ox: +(rect[0] - anchor[0]).toFixed(2), oy: +(rect[1] - anchor[1]).toFixed(2), frames, vec: rec.list.slice(), period: opts.period || 0 };
  sprite.hash = hashStr(frames.map(f => f.K + (f.P || '') + (f.S || '')).join('|') + JSON.stringify(sprite.vec));
  return sprite;
}

const sprites = {};      // hash -> sprite
function keep(sp) { if (!sp) return null; if (!sprites[sp.hash]) sprites[sp.hash] = sp; return sp.hash; }

/* ---- per stage/matchday ---- */
function bakeLayout(spec) {
  // spec: { name, stage, md, identity? } for A's own stage scenes, or a spec-scene (timeline/close-up, see ../src-a/specscene.js)
  const { stage, md } = spec; R.matchday = md;
  const make = pal => spec.real ? buildSpecScene(spec, pal, SENT) : buildScene(stage, spec.identity || IDENT, pal, SENT);
  const sc = {}; for (const k of ['K', 'P', 'S']) sc[k] = make(PAL[k]);
  sc.T = make(TEST_PAL);
  const n = sc.K.objs.length;
  for (const k of ['P', 'S', 'T']) if (sc[k].objs.length !== n) throw new Error('scene mismatch ' + k);
  // close-ups: bake only around the focused building, at a higher scale
  const sScale = spec.scale || BS, gScale = spec.scale ? spec.scale * 0.75 : BG;
  let focusPt = null, gRect = [-1416, -60, 1416, 1462];
  if (spec.focus) {
    const f = sc.K.objs.find(o => o.id === spec.focus) || sc.K.ground.find(g => g.id === spec.focus);
    focusPt = P3(f.x + f.w / 2, f.y + f.d / 2, (f.hh || 0) / 2);
    gRect = [focusPt[0] - 330, focusPt[1] - 420, focusPt[0] + 330, focusPt[1] + 420];
  }
  const gDraw = which => { scene = sc[which]; R.pal = which === 'T' ? TEST_PAL : PAL[which]; drawWorldBase(); for (const g of scene.ground) g.draw(); };
  const ground = keep(bakeDrawable(`ground ${spec.name}`, gDraw, [0, 0], { scale: gScale, rect: gRect }));
  const statics = [];
  for (let i = 0; i < n; i++) {
    const o = sc.K.objs[i];
    if (focusPt) { const a = P3(o.x, o.y, 0); if (Math.abs(a[0] - focusPt[0]) > 700 || Math.abs(a[1] - focusPt[1]) > 700) continue; }
    const src = String(o.draw);
    const isFlag = /\bflag\(|bunting\(/.test(src);
    const crowd = md && o.kind === 's';
    const opts = isFlag ? { frames: 6, period: /bunting\(/.test(src) ? 2 * Math.PI / 3 : 2 * Math.PI / 4.2 } : crowd ? { frames: 2, period: 2 * Math.PI / 5 } : {};
    opts.scale = sScale;
    const draw = which => { const ob = sc[which].objs[i]; R.pal = which === 'T' ? TEST_PAL : PAL[which]; ob.draw(ob); };
    const id = keep(bakeDrawable(`${spec.name} #${i} ${o.key || o.id || o.kind}`, draw, P3(o.x, o.y, 0), opts));
    if (id) statics.push({ s: id, x: o.x, y: o.y, w: o.w, d: o.d, hh: o.hh || 0, order: o.order, late: !!o.late, id: o.id || null, key: o.key || o.cat || null, lv: o.lv || null });
  }
  const dyn = JSON.parse(JSON.stringify(sc.K.dyn));
  return { name: spec.name, stage, md, ground, statics, dyn, bounds: sc.K.bounds, shownTrain: sc.K.shownTrain ?? null };
}

/* ---- actor sprites (people, ball, cone, cars, buses) with colour slots ---- */
function bakeSlots(name, slots, drawFn) {
  // slots: names; drawFn(colMap) draws at world origin
  const black = Object.fromEntries(slots.map(s => [s, '#000000']));
  const draw = which => drawFn(which === 'K' ? black : { ...black, [which]: '#FFFFFF' });
  // reuse bakeDrawable by mapping K/P/S -> first two slots; handle up to 3 slots manually
  const anchor = [0, 0];
  R.motion = true;
  const lo = 2, span = 160, cv0 = canvas(span * lo, span * lo); rec.mode = 'draw';
  const c0 = drawInto(cv0, lo, -80, -110, () => draw('K'), { ax: 0, ay: 0 });
  const bb = alphaBox(c0, cv0.width, cv0.height);
  const rect = [-80 + bb[0] / lo - 2, -110 + bb[1] / lo - 2, -80 + bb[2] / lo + 2, -110 + bb[3] / lo + 2];
  const scale = 4; // actors are tiny: bake at 4x so they stay crisp when zoomed
  const cv = canvas((rect[2] - rect[0]) * scale, (rect[3] - rect[1]) * scale);
  const grab = (which, mode) => { rec.mode = mode; const ctx = drawInto(cv, scale, rect[0], rect[1], () => draw(which), { ax: 0, ay: 0 }); return { data: ctx.getImageData(0, 0, cv.width, cv.height).data, url: cv.toDataURL('image/png') }; };
  rec.list = [];
  const K = grab('K', 'rec'); const fr = { K: K.url };
  for (const s of slots) { const L = grab(s, 'skip'); if (!same(L.data, K.data)) fr[s] = L.url; }
  return { name, w: cv.width, h: cv.height, scale, ox: rect[0], oy: rect[1], frames: [fr], vec: rec.list.slice(), slots };
}
function bakeActors() {
  const A = {};
  const PH = [-Math.PI / 2, 0, Math.PI / 2];
  for (let f = 0; f < 3; f++) for (let skin = 0; skin < 5; skin++) for (const cap of [0, 1]) {
    A[`person_${f}_${skin}_${cap}`] = bakeSlots('person', ['shirt', 'shorts', 'cap'], c => person(0, 0, c.shirt, c.shorts, PH[f], 1, skin, 0, cap ? { cap: c.cap } : {}));
  }
  A.ball = bakeSlots('ball', [], () => ball(0, 0, 0));
  A.cone = bakeSlots('cone', [], () => cone(0, 0));
  A.car_x = bakeSlots('car', ['body'], c => car(0, 0, 'x', c.body));
  A.car_y = bakeSlots('car', ['body'], c => car(0, 0, 'y', c.body));
  A.bus_0 = bakeSlots('bus', ['P', 'S'], c => bus(0, 0, 'x', { primary: c.P, secondary: c.S, crest: 'shield' }, false));
  A.bus_1 = bakeSlots('bus', ['P', 'S'], c => bus(0, 0, 'x', { primary: c.P, secondary: c.S, crest: 'shield' }, true));
  R.motion = false;
  return A;
}

window.bakeAll = function (extraSpecs = []) {
  const t0 = performance.now();
  const layouts = [];
  for (const s of [1, 2, 3, 4]) for (const md of [false, true]) layouts.push(bakeLayout({ name: `s${s}${md ? '-md' : ''}`, stage: s, md }));
  for (const sp of extraSpecs) layouts.push(bakeLayout(sp));
  const actorsOut = bakeActors();
  return { identity: IDENT, layouts, sprites, actors: actorsOut, validation: { meanAbsErr: err.sum / Math.max(1, err.n), maxAbsErr: err.max, worst: err.worst, channelsCompared: err.n, pixelsOff: err.bad }, ms: Math.round(performance.now() - t0) };
};
