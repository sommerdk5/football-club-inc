/* Grounds catalog bake (build time only, runs in headless Chrome via run-bake.mjs; never shipped).
 * Adapted from the A-lean bake (CLAUDE_REVIEW/visual/lean/bake/bake.js on claude/visual-research).
 *
 * For every CATALOG entry (catalog.js) the drawing is rendered three times:
 *   K = club colours black, P = primary white, S = secondary white (near-white, see PAL).
 * A's colour model is linear in the club colour, so any palette is recovered exactly as
 *   out = K + primary * (P - K) + secondary * (S - K)     (premultiplied RGB, per channel)
 * Vector parts are NOT baked: crests, ALL text (club name + signage, ART_LICENSE.md) and flags are intercepted and
 * stored as `vec` entries. Their colours are stored as [K, P, S] triples so the runtime recolours them the same way.
 * Output units are GAME px (game/grounds.ts project(): 34 x 17 px per tile): A px * 17/32.
 */
'use strict';
const BAKE_SCALE = 4;                 // sprite px per GAME px (sharp to camera scale ~1.3 on a @3x phone)
const A2G = 17 / 32;                  // A px -> game px
const PAL = { K: { primary: '#000000', secondary: '#000000', crest: 'shield' }, P: { primary: '#FFFFFF', secondary: '#000000', crest: 'shield' }, S: { primary: '#000000', secondary: '#FFFFFE', crest: 'shield' } };
const TEST_PAL = { primary: '#1E3F7A', secondary: '#F2B705', crest: 'shield' };

/* ---- vector interception (crest, text, flag) ---- */
const rec = { on: false, list: [], base: null };
const _crest = crest, _faceText = faceText, _flag = flag;
crest = function (c, cx, cy, r, pal, shape) { if (rec.on) rec.list.push({ k: 'crest', m: rel(c), cx: +cx.toFixed(4), cy: +cy.toFixed(4), r: +r.toFixed(4) }); };
faceText = function (c, txt, u, v, size, col, align = 'center', weight = 800) {
  if (rec.on) rec.list.push({ k: 'text', txt: txt === CLUB ? '{club}' : txt, m: rel(c), u: +u.toFixed(4), v: +v.toFixed(4), size: +size.toFixed(4), col: normCol(col), align, weight });
};
flag = function (x, y, h, colA, colB, scale = 1, stripes = 't', colC) {
  if (rec.on) rec.list.push({ k: 'flag', x: +x.toFixed(3), y: +y.toFixed(3), h: +(h * 34 * A2G).toFixed(2), scale, stripes, colA: normCol(colA), colB: normCol(colB), colC: normCol(colC || colA) });
};
function normCol(c) { if (!c) return null; if (c[0] === '#') { const [r, g, b] = hexRgb(c); return rgbHex(r, g, b); } return c; }
function rel(c) { // canvas matrix -> GAME px relative to the sprite anchor (plot origin)
  const M = c.getTransform(), b = rec.base;
  const W = new DOMMatrix().scale(A2G).translate(b.a0x, b.a0y).scale(1 / b.scale).multiply(M);
  return [W.a, W.b, W.c, W.d, W.e, W.f].map(v => +v.toFixed(5));
}

/* ---- canvas helpers ---- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function drawInto(cv, scale, a0x, a0y, fn) {
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, -a0x * scale, -a0y * scale);
  R.ctx = ctx; rec.base = { a0x, a0y, scale }; fn(); return ctx;
}
function alphaBox(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
}
const same = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1) return false; return true; };
function compose(K, L, cols) {
  const out = new Uint8ClampedArray(K.length);
  for (let i = 0; i < K.length; i += 4) {
    const a = K[i + 3]; if (!a) continue; const fa = a / 255;
    for (let ch = 0; ch < 3; ch++) { let v = K[i + ch] * fa; for (const [slot, rgb] of cols) { const Ld = L[slot]; if (Ld) v += rgb[ch] / 255 * (Ld[i + ch] * Ld[i + 3] / 255 - K[i + ch] * fa); } out[i + ch] = v / fa; }
    out[i + 3] = a;
  }
  return out;
}
const err = { n: 0, sum: 0, max: 0, worst: '', bad: [] };
function validate(name, K, L, direct) {
  const out = compose(K, L, [['P', hexRgb(TEST_PAL.primary)], ['S', hexRgb(TEST_PAL.secondary)]]);
  let s = 0, n = 0, mx = 0, nb = 0;
  for (let i = 0; i < out.length; i += 4) { if (direct[i + 3] < 250 || K[i + 3] < 250) continue; let e3 = 0; for (let ch = 0; ch < 3; ch++) { const e = Math.abs(out[i + ch] - direct[i + ch]); s += e; e3 += e; if (e > mx) mx = e; } n += 3; if (e3 > 24) nb++; }
  err.n += n; err.sum += s; if (mx > err.max) { err.max = mx; err.worst = name; }
  if (nb) err.bad.push(name + ': ' + nb + ' px > 24/765, max ' + mx);
}

/* ---- bake one entry ---- */
function bakeEntry(e) {
  const t0 = performance.now();
  const o = which => ({ x: 0, y: 0, w: e.plot.w, d: e.plot.d, lv: e.tier, pal: which === 'T' ? TEST_PAL : PAL[which] });
  const drawWith = which => { R.pal = o(which).pal; R.motion = false; R.t = 0; e.draw(o(which)); };
  const anchor = [0, 0];
  // 1. bbox at low res (A px)
  const lo = 0.5, span = 2600, a0x = anchor[0] - 1300, a0y = anchor[1] - 1500;
  const cv0 = canvas(span * lo, span * lo);
  const ctx0 = drawInto(cv0, lo, a0x, a0y, () => drawWith('K'));
  const bb = alphaBox(ctx0, cv0.width, cv0.height);
  if (!bb) return null;
  if (bb[0] === 0 || bb[1] === 0 || bb[2] === cv0.width || bb[3] === cv0.height) console.warn('bbox touches edge', e.key);
  const rect = [a0x + bb[0] / lo - 3, a0y + bb[1] / lo - 3, a0x + bb[2] / lo + 3, a0y + bb[3] / lo + 3];
  const scale = BAKE_SCALE * A2G;      // sprite px per A px
  const cv = canvas((rect[2] - rect[0]) * scale, (rect[3] - rect[1]) * scale);
  const grab = which => { const ctx = drawInto(cv, scale, rect[0], rect[1], () => drawWith(which)); return { data: ctx.getImageData(0, 0, cv.width, cv.height).data, url: cv.toDataURL('image/png') }; };
  const vecs = {}, g = {};
  for (const k of ['K', 'P', 'S']) { rec.on = true; rec.list = []; g[k] = grab(k); vecs[k] = rec.list; rec.on = false; }
  const { K, P, S } = g;
  const layers = { K: K.url }, L = {};
  if (!same(P.data, K.data)) { layers.P = P.url; L.P = P.data; }
  if (!same(S.data, K.data)) { layers.S = S.url; L.S = S.data; }
  const D = grab('T'); validate(e.key + '@' + e.tier, K.data, L, D.data);
  // merge vector lists: colours become [K, P, S] triples when they depend on the palette
  const vec = vecs.K.map((v, i) => {
    const out = { ...v };
    for (const f of ['col', 'colA', 'colB', 'colC']) if (f in v) { const tri = [v[f], vecs.P[i] && vecs.P[i][f], vecs.S[i] && vecs.S[i][f]]; out[f] = tri[0] === tri[1] && tri[0] === tri[2] ? tri[0] : tri; }
    return out;
  });
  if (vecs.P.length !== vecs.K.length || vecs.S.length !== vecs.K.length) console.warn('vec mismatch', e.key);
  // ground hull: how far the sprite rises above the plot's back corner (for hit tests), in game px
  return {
    key: e.key, tier: e.tier, plot: e.plot, origin: e.origin || [0, 0], ground: !!e.ground, isNew: !!e.isNew, group: e.group, label: e.label,
    width: cv.width, height: cv.height, scale: BAKE_SCALE,
    ox: +(rect[0] * A2G).toFixed(2), oy: +(rect[1] * A2G).toFixed(2), rise: +Math.max(0, -rect[1] * A2G).toFixed(1),
    layers, vec, bakeMs: Math.round(performance.now() - t0),
  };
}

/* ---- flag frames (vector-placed, baked cloth + pole, 6 frames, colour slots A/B/C) ---- */
function bakeFlags(list) {
  const seen = {}, out = {};
  for (const v of list) {
    const id = `flag_${v.h}_${v.scale}_${v.stripes}`; if (seen[id]) continue; seen[id] = 1;
    const hA = v.h / (34 * A2G), frames = [];
    const lo = 2, cv0 = canvas(200 * lo, 200 * lo);
    const drawF = (cols, t) => { R.motion = true; R.t = t; _flag(0, 0, hA, cols.A, cols.B, v.scale, v.stripes, cols.C); R.motion = false; R.t = 0; };
    const blk = { A: '#000000', B: '#000000', C: '#000000' };
    const c0 = drawInto(cv0, lo, -60, -180, () => drawF(blk, 0));
    const bb = alphaBox(c0, cv0.width, cv0.height);
    const rect = [-60 + bb[0] / lo - 4, -180 + bb[1] / lo - 4, -60 + bb[2] / lo + 4, -180 + bb[3] / lo + 4];
    const scale = BAKE_SCALE * A2G, cv = canvas((rect[2] - rect[0]) * scale, (rect[3] - rect[1]) * scale);
    for (let f = 0; f < 6; f++) {
      const t = f * (2 * Math.PI / 4.2) / 6, fr = {};
      const g = cols => drawInto(cv, scale, rect[0], rect[1], () => drawF(cols, t)).getImageData(0, 0, cv.width, cv.height).data;
      const K = g(blk); fr.K = cv.toDataURL('image/png');
      for (const s of ['A', 'B', 'C']) { const Ld = g({ ...blk, [s]: '#FFFFFF' }); if (!same(Ld, K)) fr[s] = cv.toDataURL('image/png'); }
      frames.push(fr);
    }
    out[id] = { width: cv.width, height: cv.height, scale: BAKE_SCALE, ox: +(rect[0] * A2G).toFixed(2), oy: +(rect[1] * A2G).toFixed(2), frames, period: 2 * Math.PI / 4.2 };
  }
  return out;
}

/* ---- actor sprites (people, ball, cars, bus) for the figure atlas, colour slots ---- */
function bakeSlots(slots, drawFn) {
  const black = Object.fromEntries(slots.map(s => [s, '#000000']));
  const draw = which => drawFn(which === 'K' ? black : { ...black, [which]: '#FFFFFF' });
  R.motion = true;
  const lo = 2, cv0 = canvas(160 * lo, 160 * lo);
  const c0 = drawInto(cv0, lo, -80, -110, () => draw('K'));
  const bb = alphaBox(c0, cv0.width, cv0.height);
  const rect = [-80 + bb[0] / lo - 2, -110 + bb[1] / lo - 2, -80 + bb[2] / lo + 2, -110 + bb[3] / lo + 2];
  const scale = BAKE_SCALE * A2G;
  const cv = canvas((rect[2] - rect[0]) * scale, (rect[3] - rect[1]) * scale);
  const grab = which => { const ctx = drawInto(cv, scale, rect[0], rect[1], () => draw(which)); return { data: ctx.getImageData(0, 0, cv.width, cv.height).data, url: cv.toDataURL('image/png') }; };
  const K = grab('K'), fr = { K: K.url };
  for (const s of slots) { const L = grab(s); if (!same(L.data, K.data)) fr[s] = L.url; }
  R.motion = false;
  return { width: cv.width, height: cv.height, scale: BAKE_SCALE, ox: +(rect[0] * A2G).toFixed(2), oy: +(rect[1] * A2G).toFixed(2), layers: fr, slots };
}
function bakeActors() {
  const A = {}, PH = [-Math.PI / 2, 0, Math.PI / 2];
  for (let f = 0; f < 3; f++) for (let skin = 0; skin < 5; skin++) A[`person_${f}_${skin}`] = bakeSlots(['shirt', 'shorts'], c => person(0, 0, c.shirt, c.shorts, PH[f], 1, skin, 0, {}));
  A.ball = bakeSlots([], () => ball(0, 0, 0));
  A.car_x = bakeSlots(['body'], c => car(0, 0, 'x', c.body));
  A.car_y = bakeSlots(['body'], c => car(0, 0, 'y', c.body));
  A.bus = bakeSlots(['P', 'S'], c => bus(0, 0, 'x', { primary: c.P, secondary: c.S, crest: 'shield' }, true));
  return A;
}

window.bakeCatalog = function (filter) {
  const t0 = performance.now(), entries = [];
  for (const e of CATALOG) { if (filter && !filter.includes(e.key)) continue; const r = bakeEntry(e); if (r) entries.push(r); }
  const flags = bakeFlags(entries.flatMap(e => e.vec.filter(v => v.k === 'flag')));
  for (const e of entries) for (const v of e.vec) if (v.k === 'flag') v.sprite = `flag_${v.h}_${v.scale}_${v.stripes}`;
  const actors = bakeActors();
  return { entries, flags, actors, validation: { meanAbsErr: err.sum / Math.max(1, err.n), maxAbsErr: err.max, worst: err.worst, channelsCompared: err.n, pixelsOff: err.bad }, ms: Math.round(performance.now() - t0) };
};
