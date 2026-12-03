/* Grounds V2 mock renderer (Canvas 2D, review tool only). Uses the baked A+C sprites via compose.js
 * (exact K/P/S club-colour recolour) and draws the V2 connective tissue procedurally.
 * LOD tiers mirror 02-lod-performance.md: overview < 0.35 <= mid < 0.9 <= close (css px per game px). */
'use strict';
const V2 = { stats: {} };
const P = (x, y, z = 0) => { const [a, b] = proj(x, y); return [a, b - z]; };
function polyW(ctx, pts, fill, stroke, lw) { ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.5; ctx.stroke(); } }
function quadW(ctx, r, fill, stroke, lw, z = 0) { polyW(ctx, [P(r.x, r.y, z), P(r.x + r.w, r.y, z), P(r.x + r.w, r.y + r.d, z), P(r.x, r.y + r.d, z)], fill, stroke, lw); }
function boxW(ctx, x, y, w, d, h, col, top) {
  polyW(ctx, [P(x, y + d), P(x + w, y + d), P(x + w, y + d, h), P(x, y + d, h)], shade(col, -0.06));
  polyW(ctx, [P(x + w, y), P(x + w, y + d), P(x + w, y + d, h), P(x + w, y, h)], shade(col, -0.26));
  polyW(ctx, [P(x, y, h), P(x + w, y, h), P(x + w, y + d, h), P(x, y + d, h)], top || shade(col, 0.06));
}
const lineW = (ctx, a, b, col, lw) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke(); };
function hash(a, b) { let x = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }

function behindW(a, b) {
  const ax = a.x + a.w <= b.x + 0.001, ay = a.y + a.d <= b.y + 0.001, bx = b.x + b.w <= a.x + 0.001, by = b.y + b.d <= a.y + 0.001;
  if ((ax && by) || (ay && bx)) return a.x + a.y + a.w + a.d < b.x + b.y + b.w + b.d;
  return ax || ay;
}
function depthSortW(list) {
  const n = list.length, out = [], state = new Uint8Array(n), order = list.map((_, i) => i).sort((i, j) => list[i].x + list[i].y - (list[j].x + list[j].y));
  const visit = i => { if (state[i]) return; state[i] = 1; for (const j of order) if (j !== i && state[j] !== 2 && behindW(list[j], list[i])) visit(j); state[i] = 2; out.push(list[i]); };
  for (const i of order) visit(i); return out;
}

/* screen-space bbox of a world rect with height (for culling) */
function bboxW(x, y, w, d, h) { const p = [P(x, y), P(x + w, y), P(x, y + d), P(x + w, y + d)]; const xs = p.map(v => v[0]), ys = p.map(v => v[1]); return [Math.min(...xs), Math.min(...ys) - h, Math.max(...xs), Math.max(...ys)]; }

async function renderV2(ctx, L, st, cam, W, H, opt = {}) {
  const pal = { primary: st.club.primary, secondary: st.club.secondary, crest: st.club.crest, short: st.club.shortName, name: st.club.name };
  const Z = cam.scale, lod = Z < 0.35 ? 'overview' : Z < 0.9 ? 'mid' : 'close';
  const vp = [cam.x - W / 2 / Z, cam.y - H / 2 / Z, cam.x + W / 2 / Z, cam.y + H / 2 / Z];
  const vis = b => !(b[2] < vp[0] || b[0] > vp[2] || b[3] < vp[1] || b[1] > vp[3]);
  const S = { sprites: 0, culled: 0, actors: 0, actorsSkipped: 0, trees: 0, lod };
  // background (sky above the horizon of the land, meadow around it)
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#CFE5EE'); g.addColorStop(0.25, '#DDEBD0'); g.addColorStop(1, '#B9D49A'); ctx.fillStyle = g; ctx.fillRect(0, -H, W, H * 3);
  ctx.save(); ctx.translate(W / 2 - cam.x * Z, H / 2 - cam.y * Z); ctx.scale(Z, Z);
  const land = L.land;
  // surroundings: outer meadow, farmland strips, tree clumps (pure hash of fixed cells; never purchases)
  quadW(ctx, { x: land.x - 70, y: land.y - 70, w: land.w + 140, d: land.d + 140 }, '#BCD79E');
  const crops = ['#D9CF8F', '#C9DA9A', '#B7CF86', '#E3D9A2', '#A9C67E'];
  for (let cx = Math.floor((land.x - 60) / 9); cx < (land.x + land.w + 60) / 9; cx++) for (let cy = Math.floor((land.y - 60) / 9); cy < (land.y + land.d + 60) / 9; cy++) {
    const r = { x: cx * 9 + 0.6, y: cy * 9 + 0.6, w: 7.8, d: 7.8 };
    if (r.x + r.w > land.x - 3 && r.x < land.x + land.w + 3 && r.y + r.d > land.y - 3 && r.y < land.y + land.d + 3) continue;
    if (Math.abs(r.y + 4 - L.roads.find(q => q.name === 'Club Road').y) < 6) continue;
    const hh = hash(cx, cy); if (!vis(bboxW(r.x, r.y, r.w, r.d, 0))) continue;
    if (hh < 0.62) { quadW(ctx, r, crops[Math.floor(hh * 8) % 5]); if (lod !== 'overview') for (let k = 1; k < 7; k++) lineW(ctx, P(r.x + k * r.w / 7, r.y), P(r.x + k * r.w / 7, r.y + r.d), 'rgba(90,110,60,0.18)', 0.6); }
    else if (hh < 0.8) for (let k = 0; k < 7; k++) { const tx = r.x + hash(cx * 7 + k, cy) * r.w, ty = r.y + hash(cx, cy * 7 + k) * r.d; L._outerTrees = L._outerTrees || []; L._outerTrees.push({ k: k % 3 ? 'tree' : 'conifer', x: tx, y: ty }); }
  }
  // land: organic cell union (row runs merged), soil faces on the two viewer-facing edges, lawn bands
  const CS = L.cellSize, has = (i, j) => L.cells.has(i + ',' + j);
  const cl = [...L.cells].map(k => k.split(',').map(Number));
  for (const [i, j] of cl) {
    if (!has(i, j + 1)) polyW(ctx, [P(i * CS, (j + 1) * CS), P((i + 1) * CS, (j + 1) * CS), [P((i + 1) * CS, (j + 1) * CS)[0], P((i + 1) * CS, (j + 1) * CS)[1] + 8], [P(i * CS, (j + 1) * CS)[0], P(i * CS, (j + 1) * CS)[1] + 8]], '#9C7B55');
    if (!has(i + 1, j)) polyW(ctx, [P((i + 1) * CS, j * CS), P((i + 1) * CS, (j + 1) * CS), [P((i + 1) * CS, (j + 1) * CS)[0], P((i + 1) * CS, (j + 1) * CS)[1] + 8], [P((i + 1) * CS, j * CS)[0], P((i + 1) * CS, j * CS)[1] + 8]], '#86684A');
  }
  for (const [i, j] of cl) quadW(ctx, { x: i * CS - 0.02, y: j * CS - 0.02, w: CS + 0.04, d: CS + 0.04 }, (i >> 1) % 2 ? '#CDE3B0' : '#C8E0AA');
  L._edges = [];
  for (const [i, j] of cl) { if (!has(i, j - 1)) L._edges.push([i * CS, j * CS, (i + 1) * CS, j * CS]); if (!has(i, j + 1)) L._edges.push([i * CS, (j + 1) * CS, (i + 1) * CS, (j + 1) * CS]); if (!has(i - 1, j)) L._edges.push([i * CS, j * CS, i * CS, (j + 1) * CS]); if (!has(i + 1, j)) L._edges.push([(i + 1) * CS, j * CS, (i + 1) * CS, (j + 1) * CS]); }
  // roads (asphalt, kerb, centre dashes)
  for (const r of L.roads) {
    quadW(ctx, r, '#4A5163');
    if (r.axis === 'x') { lineW(ctx, P(r.x, r.y), P(r.x + r.w, r.y), '#D8D2C2', 0.8); lineW(ctx, P(r.x, r.y + r.d), P(r.x + r.w, r.y + r.d), '#D8D2C2', 0.8); if (lod !== 'overview') for (let x = r.x; x < r.x + r.w; x += 1.6) lineW(ctx, P(x, r.y + r.d / 2), P(x + 0.7, r.y + r.d / 2), '#F1EBD9', 0.7); }
    else { lineW(ctx, P(r.x, r.y), P(r.x, r.y + r.d), '#D8D2C2', 0.8); lineW(ctx, P(r.x + r.w, r.y), P(r.x + r.w, r.y + r.d), '#D8D2C2', 0.8); if (lod !== 'overview') for (let y = r.y; y < r.y + r.d; y += 1.6) lineW(ctx, P(r.x + r.w / 2, y), P(r.x + r.w / 2, y + 0.7), '#F1EBD9', 0.7); }
  }
  const PAVE = { stone: '#E8DDBF', concourse: '#DCD3BC', plaza: '#E9DFC6', busbay: '#5C6376' };
  for (const r of L.paved) { quadW(ctx, r, PAVE[r.kind]); if (r.kind === 'plaza' && lod !== 'overview') { for (let x = r.x; x < r.x + r.w; x += 1) lineW(ctx, P(x, r.y), P(x, r.y + r.d), 'rgba(120,100,70,0.12)', 0.4); } }
  for (const r of L.paths) quadW(ctx, r, r.kind === 'gravel' ? '#E2D3AC' : '#E8DDBF');
  // club-colour painted crest on the plaza (identity at overview zoom too)
  const plaza = L.paved.find(p => p.kind === 'plaza');
  if (plaza) { ctx.save(); const [px, py] = P(plaza.x + plaza.w / 2, plaza.y + plaza.d / 2); ctx.translate(px, py); ctx.transform(1, 0.5, -1, 0.5, 0, 0); ctx.globalAlpha = 0.9; crest(ctx, 0, 0, 22, pal, pal.crest); ctx.restore(); }
  // build lots: dashed outline; next pitch = survey stakes + sign; stadium site = hedged meadow + board
  for (const l of L.lots) {
    if (l.survey) { quadW(ctx, l, 'rgba(255,255,255,0.18)'); ctx.setLineDash([2, 2]); quadW(ctx, l, null, 'rgba(232,120,40,0.85)', 0.9); ctx.setLineDash([]); }
    else if (l.sign) { quadW(ctx, l, 'rgba(160,200,120,0.35)'); ctx.setLineDash([3, 3]); quadW(ctx, l, null, 'rgba(20,33,61,0.35)', 0.7); ctx.setLineDash([]); }
    else if (l.office) { if (lod === 'overview') continue; for (const [sx, sy] of [[l.x, l.y], [l.x + l.w, l.y], [l.x, l.y + l.d], [l.x + l.w, l.y + l.d]]) { const p = P(sx, sy); lineW(ctx, p, [p[0], p[1] - 4], '#E8782A', 0.8); } }
    else { quadW(ctx, l, 'rgba(232,221,191,0.55)'); ctx.setLineDash([2, 2]); quadW(ctx, l, null, 'rgba(20,33,61,0.35)', 0.6); ctx.setLineDash([]); }
  }
  // compact campus blocks (beyond the individual-pitch cap)
  for (const bl of L.blocks) {
    quadW(ctx, bl, '#B9D49A');
    for (let i = 0; i < 16; i++) { const cx = i % 4, cy = Math.floor(i / 4), r = { x: bl.x + 0.3 + cx * 3.25, y: bl.y + 0.3 + cy * 4.25, w: 2.95, d: 3.9 }; if (i < bl.filled) { quadW(ctx, r, i % 2 ? '#5FAE4E' : '#55A346'); quadW(ctx, { x: r.x + 0.25, y: r.y + 0.25, w: r.w - 0.5, d: r.d - 0.5 }, null, 'rgba(255,255,255,0.85)', 0.5); lineW(ctx, P(r.x + 0.25, r.y + r.d / 2), P(r.x + r.w - 0.25, r.y + r.d / 2), 'rgba(255,255,255,0.85)', 0.5); } else { ctx.setLineDash([1.5, 1.5]); quadW(ctx, r, 'rgba(255,255,255,0.15)', 'rgba(20,33,61,0.3)', 0.4); ctx.setLineDash([]); } }
  }
  // ground sprites (pitches, senior field, flat car parks)
  const items = L.items.filter(i => i.ground), solids = L.items.filter(i => !i.ground);
  for (const it of items) { const m = G.man[it.key], o = m.origin || [0, 0], [gx, gy] = proj(it.x - o[0], it.y - o[1]); if (!vis([gx + m.ox, gy + m.oy, gx + m.ox + m.width / m.scale, gy + m.oy + m.height / m.scale])) { S.culled++; continue; } await drawSprite(ctx, it.key, gx, gy, pal); S.sprites++; }
  // hedges (low green walls with a gate gap on the path side) and perimeter fence
  const hedge = (r, gapAt) => {
    const segs = [[r.x, r.y, r.w, 0.35], [r.x, r.y, 0.35, r.d], [r.x + r.w - 0.35, r.y, 0.35, r.d]];
    const gx = r.x + r.w / 2; segs.push([r.x, r.y + r.d - 0.35, gx - 1.2 - r.x, 0.35], [gx + 1.2, r.y + r.d - 0.35, r.x + r.w - gx - 1.2, 0.35]);
    return segs;
  };
  const deco = [];
  for (const hgt of L.hedges) for (const [x, y, w, d] of hedge(hgt)) deco.push({ kind: 'hedge', x, y, w, d });
  { const fc = 'rgba(70,80,95,0.5)'; for (const [x0, y0, x1, y1] of L._edges) { const p0 = P(x0, y0), p1 = P(x1, y1); lineW(ctx, p0, p1, fc, 0.45); lineW(ctx, [p0[0], p0[1] - 3.5], [p1[0], p1[1] - 3.5], fc, 0.45); if (lod !== 'overview') lineW(ctx, p0, [p0[0], p0[1] - 3.5], fc, 0.45); } }
  // ---------- depth-sorted world objects ----------
  const objs = [];
  for (const it of solids) objs.push({ ...it, t: 'sprite' });
  for (const t of [...L.trees, ...(L._outerTrees || [])]) objs.push({ t: 'tree', key: `${t.k}.t0`, x: t.x - 0.5, y: t.y - 0.5, w: 1, d: 1 });
  for (const p of L.props) objs.push({ t: 'prop', ...p, w: p.w || 0.3, d: p.d || 0.3 });
  for (const dd of deco) objs.push({ t: 'hedge', ...dd });
  for (const bn of L.banners) objs.push({ t: 'banner', x: bn.x, y: bn.y, w: 0.1, d: 0.1, i: objs.length });
  for (const s of L.signs) objs.push(s.kind === 'gate' ? { t: 'gate', x: s.x - 1.2, y: s.y, w: 2.4, d: 0.2 } : { t: 'sign', x: s.x, y: s.y, w: 0.2, d: 0.2, label: s.label });
  for (const l of L.lots) if (l.survey || l.sign) objs.push({ t: 'sign', x: l.x + l.w / 2, y: l.y + l.d - 0.2, w: 0.2, d: 0.2, label: l.label });
  for (const bl of L.blocks) objs.push({ t: 'sign', x: bl.x + bl.w / 2, y: bl.y + bl.d + 0.2, w: 0.2, d: 0.2, label: `${bl.total} pitches · #${bl.first}–${bl.first + bl.total - 1}` });
  for (const bs of L.buses || []) objs.push({ t: 'bus', x: bs.x, y: bs.y, w: 1.2, d: 2.2 });
  // actors by LOD budget (prio 1 first). overview: no sprites, crowd becomes density dots
  const budget = opt.figureBudget ?? (lod === 'overview' ? 0 : lod === 'mid' ? 160 : 320);
  const acts = [...L.actors].sort((p, q) => (p.prio || 2) - (q.prio || 2));
  let used = 0; const dots = [];
  for (const ac of acts) {
    const [sx, sy] = P(ac.x, ac.y), inV = sx > vp[0] - 20 && sx < vp[2] + 20 && sy > vp[1] - 20 && sy < vp[3] + 30;
    if (!inV) { S.culled++; continue; }
    const cheap = ac.kind === 'car' || ac.kind === 'car-road';
    if (!cheap && used >= budget) { S.actorsSkipped++; if (lod !== 'close' && (ac.kind === 'fan' || ac.kind === 'steward')) dots.push(ac); continue; }
    if (!cheap) used++;
    objs.push({ t: 'actor', ...ac, w: cheap ? 0.7 : 0.2, d: cheap ? 0.4 : 0.2 });
  }
  S.actors = used;
  // crowd density (overview / over-budget): one cheap dot per fan, club colours, drawn on the ground
  for (const dt of dots) { const [sx, sy] = P(dt.x, dt.y); ctx.fillStyle = dt.shirt; ctx.fillRect(sx - 0.9, sy - 2.2, 1.8, 2.2); }
  const sorted = depthSortW(objs);
  let fi = 0;
  for (const o of sorted) {
    if (o.t === 'sprite') {
      const m = G.man[o.key], oo = m.origin || [0, 0], [gx, gy] = proj(o.x - oo[0], o.y - oo[1]);
      if (!vis([gx + m.ox - 20, gy + m.oy - 40, gx + m.ox + m.width / m.scale + 20, gy + m.oy + m.height / m.scale])) { S.culled++; continue; }
      await drawSprite(ctx, o.key, gx, gy, pal, { frame: (fi++) % 6 }); S.sprites++;
    } else if (o.t === 'tree') {
      const [gx, gy] = proj(o.x + 0.5, o.y + 0.5); if (!vis([gx - 12, gy - 30, gx + 12, gy + 4])) continue; await drawSprite(ctx, o.key, gx - 8.5, gy - 8.5, pal); S.trees++;
    } else if (o.t === 'hedge') { if (lod === 'overview') quadW(ctx, o, '#6FA65A'); else boxW(ctx, o.x, o.y, o.w, o.d, 3.2, '#5E9B4F', '#78B562'); }
    else if (o.t === 'prop') {
      if (lod === 'overview') continue;
      if (o.kind === 'planter') { boxW(ctx, o.x - 0.15, o.y - 0.15, 0.3, 0.3, 2, '#A07A55', '#6DAE55'); }
      else if (o.kind === 'lamp') { const [x0, y0] = P(o.x, o.y); lineW(ctx, [x0, y0], [x0, y0 - 13], '#3A4256', 0.8); ctx.fillStyle = L.matchday ? '#FFE08A' : '#F4F1E6'; ctx.fillRect(x0 - 1.2, y0 - 14.5, 2.4, 1.6); }
      else if (o.kind === 'pavilion') { boxW(ctx, o.x, o.y, o.w, o.d, 9, '#EDE6D6'); boxW(ctx, o.x - 0.1, o.y - 0.1, o.w + 0.2, o.d + 0.2, 0, pal.primary); const [x0, y0] = P(o.x - 0.1, o.y - 0.1, 9); polyW(ctx, [P(o.x - 0.1, o.y - 0.1, 10), P(o.x + o.w + 0.1, o.y - 0.1, 10), P(o.x + o.w + 0.1, o.y + o.d + 0.1, 10), P(o.x - 0.1, o.y + o.d + 0.1, 10)], pal.primary); }
    } else if (o.t === 'banner') {
      if (lod === 'overview') { const [x0, y0] = P(o.x, o.y); lineW(ctx, [x0, y0], [x0, y0 - 16], pal.primary, 1.4); continue; }
      const fk = 'flag_41.54_0.8_t', fm = G.man[fk], fr = fm.frames[o.i % 6]; const img = await tint(fr, pal, { A: pal.primary, B: pal.secondary, C: pal.primary }); const [x0, y0] = P(o.x, o.y); ctx.drawImage(img, x0 + fm.ox, y0 + fm.oy, fm.width / fm.scale, fm.height / fm.scale);
    } else if (o.t === 'gate') {
      // crest gate: two club-colour posts + lintel with crest and club name (identity anchor at the club lane)
      boxW(ctx, o.x, o.y, 0.3, 0.3, 20, pal.primary); boxW(ctx, o.x + 2.1, o.y, 0.3, 0.3, 20, pal.primary);
      polyW(ctx, [P(o.x, o.y + 0.3, 24), P(o.x + 2.4, o.y + 0.3, 24), P(o.x + 2.4, o.y + 0.3, 18), P(o.x, o.y + 0.3, 18)], pal.secondary);
      const [cx, cy] = P(o.x + 1.2, o.y + 0.3, 21); crest(ctx, cx, cy - 6, 5, pal, pal.crest);
      if (lod !== 'overview') { ctx.save(); ctx.translate(...P(o.x, o.y + 0.3, 24)); ctx.transform(17, 8.5, 0, 6, 0, 0); ctx.fillStyle = shade(pal.primary, -0.4); ctx.font = '800 0.62px system-ui'; ctx.textAlign = 'center'; ctx.fillText(pal.short.toUpperCase(), 1.2, 0.78); ctx.restore(); }
    } else if (o.t === 'sign') {
      const [x0, y0] = P(o.x, o.y); lineW(ctx, [x0, y0], [x0, y0 - 10], '#6B5A45', 0.8);
      ctx.font = '800 5.2px system-ui'; const tw = ctx.measureText(o.label.toUpperCase()).width + 5; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(x0 - tw / 2, y0 - 17, tw, 8, 1.5); ctx.fill(); ctx.strokeStyle = pal.primary; ctx.lineWidth = 0.8; ctx.stroke(); ctx.fillStyle = shade(pal.primary, -0.3); ctx.textAlign = 'center'; ctx.fillText(o.label.toUpperCase(), x0, y0 - 11); ctx.textAlign = 'left';
    } else if (o.t === 'bus') { const m = G.man['actor.bus']; const img = await tint(m.layers, null, { P: pal.primary, S: pal.secondary }); const [x0, y0] = P(o.x, o.y); ctx.drawImage(img, x0 + m.ox, y0 + m.oy, m.width / m.scale, m.height / m.scale); }
    else if (o.t === 'actor') {
      const [x0, y0] = P(o.x, o.y);
      if (o.kind === 'car' || o.kind === 'car-road') { const k = o.kind === 'car-road' ? 'car_x' : 'car_y'; const m = G.man['actor.' + k]; const img = await tint(m.layers, null, { body: o.body }); ctx.drawImage(img, x0 + m.ox * 0.55, y0 + m.oy * 0.55 - (o.z || 0), m.width / m.scale * 0.55, m.height / m.scale * 0.55); }
      else if (o.kind === 'ball') { if (lod === 'close' || lod === 'mid') await drawActor(ctx, 'ball', x0, y0, {}); }
      else { const v = Math.floor(hash(o.x * 100, o.y * 100) * 15); await drawActor(ctx, `person_${v % 3}_${v % 5}`, x0, y0, { shirt: o.shirt, shorts: o.shorts || '#1D2433' }); }
    }
  }
  ctx.restore();
  V2.stats = S; return S;
}
function fitCam(r, W, H, pad = 16) {
  const b = bboxW(r.x, r.y, r.w, r.d, 60);
  const s = Math.min((W - pad * 2) / (b[2] - b[0]), (H - pad * 2) / (b[3] - b[1]));
  return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, scale: s };
}
