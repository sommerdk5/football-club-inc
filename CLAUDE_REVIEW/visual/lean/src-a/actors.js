function actors(t) {
  const S = scene.stage, pal = R.pal, md = R.matchday, out = [], dy = scene.dyn;
  const away = lum(pal.primary) > 0.55 ? ['#1D2744', '#1D2744'] : ['#F4F4F4', '#1D2744'];
  const kitA = [pal.primary, pal.secondary === '#FFFFFF' ? '#FFFFFF' : pal.secondary];
  const P = (x, y, fn) => out.push({ x, y, w: 0.2, d: 0.2, draw: fn });
  const mp = dy.mainPitch;
  // main pitch
  if (md) {
    const bu = 0.5 + 0.33 * Math.sin(t * 0.37) + 0.07 * Math.sin(t * 1.7), bv = 0.5 + 0.3 * Math.sin(t * 0.53 + 1) + 0.05 * Math.sin(t * 2.1);
    const form = [[0.05, 0.5], [0.2, 0.18], [0.18, 0.4], [0.18, 0.6], [0.2, 0.82], [0.33, 0.3], [0.35, 0.5], [0.33, 0.7], [0.45, 0.2], [0.47, 0.5], [0.45, 0.8]];
    let nearest = null, nd = 9;
    for (let side = 0; side < 2; side++) form.forEach(([u, v], k) => {
      let pu = side ? 1 - u : u, pv = v;
      if (k) { pu += (bu - 0.5) * 0.45 + Math.sin(t * 0.9 + k * 2 + side) * 0.02; pv += (bv - 0.5) * 0.3 + Math.cos(t * 0.8 + k) * 0.03; }
      else pv = 0.5 + (bv - 0.5) * 0.3;
      const dd = Math.hypot(pu - bu, (pv - bv) * 0.66); if (k && dd < nd) { nd = dd; nearest = [side, k, pu, pv]; }
      const x = mp.x + pu * mp.w, y = mp.y + pv * mp.d, kit = side ? away : kitA, gk = !k;
      P(x, y, () => person(x, y, gk ? (side ? '#F2C14E' : '#58B368') : kit[0], kit[1], t * 9 + k, 1, k + side * 2));
    });
    const bx = mp.x + bu * mp.w, by = mp.y + bv * mp.d, hop = R.motion ? Math.abs(Math.sin(t * 3)) * 0.25 : 0;
    P(bx, by, () => ball(bx, by, hop));
    const rx = bx - 1.2, ry = by + 0.9; P(rx, ry, () => person(rx, ry, '#111', '#111', t * 7, 1, 1));
    for (const [lu, lv] of [[bu, -0.03], [1 - bu, 1.03]]) { const x = mp.x + lu * mp.w, y = mp.y + lv * mp.d; P(x, y, () => person(x, y, '#111', '#111', t * 6, 1, 0)); }
  } else {
    const kids = S === 1, s = kids ? 0.72 : 1, n = kids ? 8 : 6, cx = mp.x + mp.w * 0.3, cy = mp.y + mp.d * 0.5;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, x = cx + Math.cos(a) * 1.5, y = cy + Math.sin(a) * 1.5; P(x, y, () => person(x, y, k % 2 ? '#F2C14E' : kitA[0], kitA[1], t * 2 + k, s, k)); }
    const f = (t * 0.9) % 1, i0 = Math.floor(t * 0.9) % n, i1 = (i0 + 3) % n, a0 = i0 / n * 6.283, a1 = i1 / n * 6.283;
    const bx = cx + (Math.cos(a0) * (1 - f) + Math.cos(a1) * f) * 1.5, by = cy + (Math.sin(a0) * (1 - f) + Math.sin(a1) * f) * 1.5; P(bx, by, () => ball(bx, by, R.motion ? Math.sin(f * Math.PI) * 0.3 : 0));
    for (let k = 0; k < 2; k++) { const x = cx + Math.sin(t * 1.3 + k * 3) * 0.6, y = cy + Math.cos(t * 1.1 + k) * 0.6; P(x, y, () => person(x, y, '#FF8A3D', kitA[1], t * 8 + k, s, k + 2)); }
    P(cx + 2.2, cy + 2, () => person(cx + 2.2, cy + 2, '#2c3550', '#2c3550', 0, 1, 3, 0, { cap: pal.primary }));
    // shooting drill at the other goal
    if (!kids) for (let k = 0; k < 4; k++) { const ph = ((t * 0.35) + k * 0.25) % 1, x = mp.x + mp.w * (0.78 - (ph < 0.5 ? 0 : (ph - 0.5) * 0.3)) + (ph < 0.5 ? k * 0.4 - 0.6 : 0), y = mp.y + mp.d * 0.5 + (k - 1.5) * 0.5 * (ph < 0.5 ? 1 : 0.3); P(x, y, () => person(x, y, kitA[0], kitA[1], t * 7 + k, 1, k)); }
    if (!kids) { const gx = mp.x + mp.w - 0.5, gy = mp.y + mp.d / 2 + Math.sin(t * 1.6) * 0.4; P(gx, gy, () => person(gx, gy, '#58B368', '#111', t * 4, 1, 4)); const ph = (t * 0.7) % 1, sx = mp.x + mp.w * 0.82 + ph * mp.w * 0.13, sy = mp.y + mp.d / 2 + Math.sin(t) * 0.3; P(sx, sy, () => ball(sx, sy, Math.sin(ph * Math.PI) * 0.6)); }
    // groundsman with mower
    // [lean] mower removed: drawn with vector box(); not part of the lean sprite set
  }
  // training pitches
  dy.trainingPitches.forEach((tp, idx) => {
    const s = tp.youth ? 0.75 : 0.9, r = rng(tp.seed), bib = idx % 2 ? '#FF8A3D' : '#F2C14E';
    const cx = tp.x + tp.w / 2, cy = tp.y + tp.d / 2;
    if (tp.drill === 0) { // rondo
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, x = cx + Math.cos(a) * 1.3, y = cy + Math.sin(a) * 1.1; P(x, y, () => person(x, y, kitA[0], kitA[1], t * 2 + k, s, k)); }
      for (let k = 0; k < 2; k++) { const x = cx + Math.sin(t * 1.7 + k * 2) * 0.5, y = cy + Math.cos(t * 1.4 + k) * 0.4; P(x, y, () => person(x, y, bib, kitA[1], t * 9 + k, s, k + 1)); }
      const f = (t * 1.1 + idx) % 1, i0 = Math.floor(t * 1.1 + idx) % 6, i1 = (i0 + 2) % 6; const bx = cx + (Math.cos(i0 / 6 * 6.283) * (1 - f) + Math.cos(i1 / 6 * 6.283) * f) * 1.3, by = cy + (Math.sin(i0 / 6 * 6.283) * (1 - f) + Math.sin(i1 / 6 * 6.283) * f) * 1.1; P(bx, by, () => ball(bx, by));
    } else if (tp.drill === 1) { // cone slalom
      for (let k = 0; k < 6; k++) { const x = tp.x + 0.8 + k * 0.6, y = cy; P(x, y, () => cone(x, y)); }
      for (let k = 0; k < 5; k++) { const u = ((t * 0.12 + k * 0.2) % 1), x = tp.x + 0.6 + u * 3.6, y = cy + Math.sin(u * 30) * 0.35; P(x, y, () => person(x, y, bib, kitA[1], t * 8 + k, s, k)); }
      P(tp.x + 4.4, cy + 1, () => person(tp.x + 4.4, cy + 1, '#2c3550', '#2c3550', 0, 0.95, 3, 0, { cap: pal.primary }));
    } else if (tp.drill === 2) { // small-sided game
      const bu = 0.5 + Math.sin(t * 0.6 + idx) * 0.3, bv = 0.5 + Math.sin(t * 0.8 + idx * 2) * 0.28;
      for (let k = 0; k < 8; k++) { const side = k % 2, u = 0.2 + r() * 0.6 + (bu - 0.5) * 0.4 + Math.sin(t * 0.9 + k) * 0.05, v = 0.15 + r() * 0.7 + Math.cos(t + k) * 0.05; const x = tp.x + u * tp.w, y = tp.y + v * tp.d; P(x, y, () => person(x, y, side ? bib : kitA[0], kitA[1], t * 8 + k, s, k)); }
      const bx = tp.x + bu * tp.w, by = tp.y + bv * tp.d; P(bx, by, () => ball(bx, by));
    } else { // shooting / keeper
      const gx = tp.x + tp.w - 0.4, gy = cy + Math.sin(t * 2 + idx) * 0.35; P(gx, gy, () => person(gx, gy, '#58B368', '#111', t * 4, s, 2));
      for (let k = 0; k < 4; k++) { const x = tp.x + 1.4, y = cy - 0.9 + k * 0.6; P(x, y, () => person(x, y, kitA[0], kitA[1], 0.3 * k, s, k)); }
      const ph = (t * 0.6 + idx) % 1, bx = tp.x + 1.8 + ph * 2.6, by = cy + Math.sin(ph * 3) * 0.2; P(bx, by, () => ball(bx, by, Math.sin(ph * Math.PI) * 0.5));
    }
  });
  // road traffic
  const [bx0, , bx1] = scene.bounds, len = bx1 - bx0 + 2;
  const carCols = ['#E2574C', '#F5F5F5', '#3B6FB6', '#F2C14E', '#2D3340', '#58B368', '#8E9AAF'];
  const nCars = S * 2 + (md ? 4 : 0);
  for (let k = 0; k < nCars; k++) {
    const dir = k % 2 ? -1 : 1, sp = 1.4 + (k % 3) * 0.25, u = ((t * sp + k * len / nCars * 1.7) % len + len) % len;
    const x = dir > 0 ? bx0 - 1 + u : bx1 + 1 - u, y = dir > 0 ? 31.25 : 32.25; const col = carCols[k % carCols.length];
    if (x > bx0 - 0.2 && x < bx1 - 0.8) out.push({ x, y, w: 0.9, d: 0.45, draw: () => car(x, y, 'x', col) });
  }
  if (S >= 2) { const by0 = scene.bounds[1], L2 = 31 - by0 + 1; for (let k = 0; k < S + (md ? 2 : 0); k++) { const dir = k % 2 ? -1 : 1, u = ((t * 1.3 + k * 7.3) % L2 + L2) % L2, y = dir > 0 ? by0 - 1 + u : 31 - u, x = dir > 0 ? 34.95 : 34.15; const col = carCols[(k + 3) % carCols.length]; if (y > by0 && y < 30.2) out.push({ x, y, w: 0.45, d: 0.9, draw: () => car(x, y, 'y', col) }); } }
  if (md) {
    for (let k = 0; k < Math.min(S, 3); k++) { const u = ((t * 1.1 + k * len / 3) % len), x = bx0 - 2 + u, y = 31.15; if (x > bx0 && x < bx1 - 2.4) out.push({ x, y, w: 2.3, d: 0.62, draw: () => bus(x, y, 'x', pal, false) }); }
    (dy.busBays || []).forEach(([x, y], k) => out.push({ x, y, w: 2.3, d: 0.62, draw: () => bus(x, y, 'x', pal, false) }));
    if (dy.teamCoach) { const [x, y] = dy.teamCoach; out.push({ x, y, w: 2.3, d: 0.62, draw: () => bus(x, y, 'x', pal, true) }); }
    // fans walking from car parks / bus bays to the gates
    const nF = [18, 45, 80, 120][S - 1], fanCols = [pal.primary, pal.primary, pal.secondary, '#ffffff', '#2c3550'];
    const gates = dy.gates || [[24, 27]];
    for (let k = 0; k < nF; k++) {
      const lot = dy.lots[k % dy.lots.length] || { x: 20, y: 34, w: 4, d: 2 }, g = gates[k % gates.length];
      const sx = lot.x + ((k * 0.37) % 1) * lot.w, sy = lot.y + ((k * 0.61) % 1) * lot.d;
      const path = [[sx, sy], [23 + (k % 5) * 0.35, 33.2], [23 + (k % 5) * 0.35, 30.9], [g[0] + (k % 3) * 0.3 - 0.3, g[1] + 0.4]];
      const p = ((t * 0.035 + k * 0.618) % 1), seg = p * 3, i = Math.min(2, Math.floor(seg)), f = seg - i;
      const x = path[i][0] + (path[i + 1][0] - path[i][0]) * f + Math.sin(k) * 0.2, y = path[i][1] + (path[i + 1][1] - path[i][1]) * f + Math.cos(k) * 0.2;
      const col = fanCols[k % fanCols.length]; P(x, y, () => person(x, y, col, '#2c3550', t * 8 + k, 0.85, k));
    }
    if (S === 1) for (let k = 0; k < 34; k++) { // grassroots: spectators leaning on the rail
      const x = 18.2 + (k % 17) * 0.7 + Math.sin(k * 7) * 0.15, y = k < 17 ? 25.75 : 16.2, col = fanCols[k % fanCols.length];
      P(x, y, () => person(x, y, col, '#3a4256', 0, 0.85, k, R.motion ? Math.abs(Math.sin(t * 3 + k)) * 0.06 : 0));
    }
    if (dy.fanZone) for (let k = 0; k < 40; k++) { const z = dy.fanZone, x = z.x + 0.6 + (k % 8) * 0.6 + Math.sin(k * 3) * 0.1, y = z.y + 1.4 + Math.floor(k / 8) * 0.5; const col = fanCols[k % fanCols.length]; P(x, y, () => person(x, y, col, '#2c3550', 0, 0.8, k, R.motion ? Math.abs(Math.sin(t * 4 + k)) * 0.12 : 0)); }
  } else {
    // weekday life: staff and visitors strolling on the forecourt
    const n = [4, 7, 10, 14][S - 1];
    for (let k = 0; k < n; k++) { const u = (Math.sin(t * 0.08 + k * 1.9) * 0.5 + 0.5), x = 16 + u * 16, y = 30.3 - (k % 3) * 0.3; const col = ['#2c3550', '#ffffff', pal.primary, '#8E9AAF'][k % 4]; P(x, y, () => person(x, y, col, '#3a4256', t * 6 + k, 0.85, k)); }
    if (dy.teamCoach && S >= 3) { const [x, y] = [dy.teamCoach[0] + 3, dy.teamCoach[1]]; }
  }
  return out;
}
