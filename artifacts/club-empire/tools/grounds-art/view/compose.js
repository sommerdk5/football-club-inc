/* Browser-side compositor for contact sheets and stage overviews (build/review tool only).
 * Mirrors what the app runtime does: exact K/P/S recolour + vector crest/text/flags from the manifest. */
'use strict';
const G = { man: null, root: '', img: {}, tinted: {} };
const proj = (x, y) => [(x - y) * 17, (x + y) * 8.5];
function loadImg(src) { return new Promise((res, rej) => { if (G.img[src]) return res(G.img[src]); const i = new Image(); i.onload = () => { G.img[src] = i; res(i); }; i.onerror = () => rej(new Error('img ' + src)); i.src = G.root + src; }); }
function pixels(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, c.width, c.height); }
const rgb = h => { h = h.replace('#', ''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
function triCol(c, pal) { if (!c || typeof c === 'string') return c; const K = rgb(c[0]), P = rgb(c[1]), S = rgb(c[2]), p = rgb(pal.primary), s = rgb(pal.secondary); const o = [0, 1, 2].map(i => Math.max(0, Math.min(255, Math.round(K[i] + p[i] / 255 * (P[i] - K[i]) + s[i] / 255 * (S[i] - K[i]))))); return '#' + o.map(v => v.toString(16).padStart(2, '0')).join(''); }
async function tint(layers, pal, slots) { // slots: {P: hex, S: hex} or actor/flag slot map
  const key = JSON.stringify(layers) + JSON.stringify(slots);
  if (G.tinted[key]) return G.tinted[key];
  const K = pixels(await loadImg(layers.K)); const L = {};
  for (const s of Object.keys(slots)) if (layers[s]) L[s] = pixels(await loadImg(layers[s])).data;
  const d = K.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]; if (!a) continue; const fa = a / 255;
    for (let ch = 0; ch < 3; ch++) { let v = d[i + ch] * fa; for (const [s, hex] of Object.entries(slots)) { const Ld = L[s]; if (Ld) v += rgb(hex)[ch] / 255 * (Ld[i + ch] * Ld[i + 3] / 255 - d[i + ch] * fa); } d[i + ch] = Math.max(0, Math.min(255, v / fa)); }
  }
  const c = document.createElement('canvas'); c.width = K.width; c.height = K.height; c.getContext('2d').putImageData(K, 0, 0);
  G.tinted[key] = c; return c;
}
/* draw one manifest sprite whose plot origin sits at game px (gx, gy); ctx is in game px */
async function drawSprite(ctx, key, gx, gy, pal, opt = {}) {
  const m = G.man[key]; if (!m) { console.warn('missing', key); return; }
  const img = await tint(m.layers, pal, { P: pal.primary, S: pal.secondary });
  ctx.drawImage(img, gx + m.ox, gy + m.oy, m.width / m.scale, m.height / m.scale);
  for (const v of m.vec) {
    if (v.k === 'flag') { const f = G.man[v.sprite]; const fr = f.frames[opt.frame || 0]; const fi = await tint(fr, pal, { A: triCol(v.colA, pal), B: triCol(v.colB, pal), C: triCol(v.colC, pal) }); const [px, py] = proj(v.x, v.y); ctx.drawImage(fi, gx + px + f.ox, gy + py + f.oy, f.width / f.scale, f.height / f.scale); continue; }
    ctx.save(); ctx.translate(gx, gy); ctx.transform(...v.m);
    if (v.k === 'crest') _crest(ctx, v.cx, v.cy, v.r, pal, pal.crest);
    else { const txt = v.txt === '{club}' ? (pal.short || 'RIVERSIDE').toUpperCase() : v.txt; _faceText(ctx, txt, v.u, v.v, v.size, triCol(v.col, pal), v.align, v.weight); }
    ctx.restore();
  }
}
async function drawActor(ctx, key, gx, gy, slots) { const m = G.man['actor.' + key]; const img = await tint(m.layers, null, slots); ctx.drawImage(img, gx + m.ox, gy + m.oy, m.width / m.scale, m.height / m.scale); }
function plotOutline(ctx, x, y, w, d, gx = 0, gy = 0, fill = 'rgba(20,33,61,0.06)', stroke = 'rgba(20,33,61,0.35)') {
  const p = [proj(x, y), proj(x + w, y), proj(x + w, y + d), proj(x, y + d)];
  ctx.beginPath(); p.forEach(([a, b], i) => i ? ctx.lineTo(gx + a, gy + b) : ctx.moveTo(gx + a, gy + b)); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.setLineDash([3, 3]); ctx.lineWidth = 0.6; ctx.strokeStyle = stroke; ctx.stroke(); ctx.setLineDash([]);
}
