/* Direction A – building & prop art. Every draw function is pure (state in, pixels out) and
 * recolours from the club palette, so the same code renders all clubs/identities. */
'use strict';
const C = {
  grass: '#86C96B', grass2: '#79BD5F', grassDeep: '#5FA94C', locked: '#DCE6CC', lockedLine: '#C9D7B6',
  path: '#EFE7D6', pathEdge: '#D8CDB5', road: '#5A6472', roadLine: '#F4F1E8', kerb: '#DDE2E8',
  wall: '#F6F3EC', brick: '#C9725A', wood: '#C58E5B', woodDark: '#8E5D36', glass: '#93CFEE', glassDark: '#5D9CC6',
  concrete: '#C7CDD5', slate: '#4E5869', steel: '#8892A1', navy: '#1D2744', gold: '#F2C14E', white: '#FFFFFF',
  dirt: '#C7A774', water: '#7CC7E8', asphalt: '#6B7482', sand: '#E9D9AE',
};
const SKIN = ['#F1C9A5', '#D9A47A', '#A86F4C', '#7A4B32', '#F5D7BE'];

/* ---------------- people & vehicles ---------------- */
function person(x, y, shirt, shorts, ph, s = 1, skin = 0, z = 0, opt = {}) {
  at(x, y, z, c => {
    const sw = R.motion ? Math.sin(ph) * 1.4 * s : 0;
    c.fillStyle = 'rgba(20,30,60,0.22)'; c.beginPath(); c.ellipse(1.2 * s, 0, 3.6 * s, 1.6 * s, 0, 0, 7); c.fill();
    c.fillStyle = opt.socks || '#2a2f45';
    c.fillRect(-1.7 * s + sw * 0.4, -5 * s, 1.4 * s, 5 * s); c.fillRect(0.3 * s - sw * 0.4, -5 * s, 1.4 * s, 5 * s);
    c.fillStyle = shorts; c.fillRect(-2 * s, -7.2 * s, 4 * s, 2.6 * s);
    c.fillStyle = shirt; c.beginPath(); c.roundRect(-2.4 * s, -12.6 * s, 4.8 * s, 5.8 * s, 1.2 * s); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-2.4 * s, -12.6 * s, 1.5 * s, 5.4 * s);
    c.fillStyle = SKIN[skin % SKIN.length]; c.beginPath(); c.arc(0, -14.8 * s, 2.1 * s, 0, 7); c.fill();
    if (opt.cap) { c.fillStyle = opt.cap; c.fillRect(-2.2 * s, -17.3 * s, 4.4 * s, 1.4 * s); }
  });
}
function ball(x, y, z = 0) { at(x, y, 0, c => { c.fillStyle = 'rgba(20,30,60,0.25)'; c.beginPath(); c.ellipse(0, 0, 1.6, 0.8, 0, 0, 7); c.fill(); }); at(x, y, z, c => { c.fillStyle = '#fff'; c.strokeStyle = '#333'; c.lineWidth = 0.4; c.beginPath(); c.arc(0, -1.3, 1.3, 0, 7); c.fill(); c.stroke(); }); }
function car(x, y, axis, col, s = 1) {
  const w = axis === 'x' ? 0.9 * s : 0.45 * s, d = axis === 'x' ? 0.45 * s : 0.9 * s;
  shadow(x, y, w, d, 0.25, 0.2);
  box(x, y, 0.06, w, d, 0.2, col, { lw: 0.7 });
  const iw = axis === 'x' ? w * 0.5 : w * 0.8, id = axis === 'x' ? d * 0.8 : d * 0.5;
  box(x + (w - iw) / 2, y + (d - id) / 2, 0.26, iw, id, 0.14, '#cfe6f5', { top: col, lw: 0.6, rim: false });
}
function bus(x, y, axis, pal, coach) {
  const L = 2.3, Wd = 0.62, w = axis === 'x' ? L : Wd, d = axis === 'x' ? Wd : L;
  shadow(x, y, w, d, 0.7, 0.22);
  const body = coach ? pal.primary : '#F4F1EA';
  box(x, y, 0.08, w, d, 0.62, body, { lw: 0.8 });
  const side = axis === 'x' ? 'L' : 'R', len = axis === 'x' ? w : d;
  onFace(side, x, y, 0.08, w, d, 0.62, c => {
    c.fillStyle = '#2d3c55'; c.fillRect(0.12, 0.1, len - 0.24, 0.22);
    c.fillStyle = coach ? pal.secondary : pal.primary; c.fillRect(0, 0.4, len, 0.1);
    if (coach) { crest(c, len * 0.5, 0.48, 0.1, pal); }
  });
}

/* ---------------- nature & props ---------------- */
function tree(x, y, kind = 0, s = 1) {
  at(x, y, 0, c => {
    c.fillStyle = 'rgba(20,40,40,0.18)'; c.beginPath(); c.ellipse(9 * s, 1, 13 * s, 6 * s, 0, 0, 7); c.fill();
    c.fillStyle = '#8A5A3B'; c.fillRect(-1.6 * s, -10 * s, 3.2 * s, 10 * s);
    if (kind === 1) { // conifer
      const g = [['#3F8C55', 0], ['#4FA163', 1]];
      c.fillStyle = '#3B8250'; c.beginPath(); c.moveTo(-10 * s, -6 * s); c.lineTo(0, -38 * s); c.lineTo(10 * s, -6 * s); c.closePath(); c.fill();
      c.fillStyle = '#58AD6A'; c.beginPath(); c.moveTo(-10 * s, -6 * s); c.lineTo(0, -38 * s); c.lineTo(0, -6 * s); c.closePath(); c.fill();
      return g;
    }
    const sw = R.motion ? Math.sin(R.t * 1.3 + x * 0.7 + y) * 0.6 : 0;
    const blob = (dx, dy, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(dx * s + sw, dy * s, r * s, 0, 7); c.fill(); };
    const base = kind === 2 ? '#E69AAE' : '#4E9E58', mid = kind === 2 ? '#F2B5C4' : '#63B566', hi = kind === 2 ? '#FBD3DD' : '#82CB78';
    blob(0, -20, 11, base); blob(-5, -24, 8, mid); blob(4, -27, 7.5, mid); blob(-3, -29, 4.5, hi);
  });
}
function bush(x, y) { at(x, y, 0, c => { c.fillStyle = '#4E9E58'; c.beginPath(); c.arc(0, -3, 5, 0, 7); c.arc(5, -2, 4, 0, 7); c.fill(); c.fillStyle = '#7CC573'; c.beginPath(); c.arc(-1, -5, 2.5, 0, 7); c.fill(); }); }
function lamp(x, y, on) {
  at(x, y, 0, c => { c.strokeStyle = '#5b6478'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -30); c.lineTo(4, -32); c.stroke(); c.fillStyle = on ? '#FFE7A3' : '#dfe4ea'; c.fillRect(2.5, -33, 4, 2); });
}
function flag(x, y, h, colA, colB, scale = 1, stripes = 't', colC) {
  const t = R.t, base = P3(x, y, 0), top = P3(x, y, h);
  at(x, y, 0, c => { c.fillStyle = 'rgba(20,30,60,0.2)'; c.beginPath(); c.ellipse(2, 0, 3, 1.4, 0, 0, 7); c.fill(); });
  line(base, top, '#d9dee6', 1.3); line(base, top, 'rgba(60,70,90,.35)', 0.5);
  const c = R.ctx, W = 15 * scale, H = 10 * scale, n = 8;
  const pt = (u, v) => { const w = R.motion ? Math.sin(t * 4.2 - u * 0.42 + x) * (u / W) * 2.2 * scale : (u / W) * 1.2; return [top[0] + u, top[1] + v + w]; };
  const strip = (v0, v1, col, u0 = 0, u1 = W) => { c.beginPath(); for (let i = 0; i <= n; i++) { const p = pt(u0 + (u1 - u0) * i / n, v0); i ? c.lineTo(...p) : c.moveTo(...p); } for (let i = n; i >= 0; i--) c.lineTo(...pt(u0 + (u1 - u0) * i / n, v1)); c.closePath(); c.fillStyle = col; c.fill(); };
  if (stripes === 'v') { strip(0, H, colA, 0, W / 3); strip(0, H, colB, W / 3, 2 * W / 3); strip(0, H, colC || colA, 2 * W / 3, W); }
  else if (stripes === 't') { strip(0, H / 3, colA); strip(H / 3, 2 * H / 3, colB); strip(2 * H / 3, H, colC || colA); }
  else { strip(0, H / 2, colA); strip(H / 2, H, colB); }
}
function bench(x, y) { box(x, y, 0.12, 0.7, 0.18, 0.06, C.wood, { lw: 0.5, rim: false }); }
function cone(x, y, col = '#FF8A3D') { at(x, y, 0, c => { c.fillStyle = col; c.beginPath(); c.moveTo(-1.6, 0); c.lineTo(0, -4.5); c.lineTo(1.6, 0); c.fill(); }); }
function floodlight(x, y, h, on, lv = 2) {
  const b = P3(x, y, 0), t = P3(x, y, h);
  at(x, y, 0, c => { c.fillStyle = 'rgba(20,30,60,0.15)'; c.beginPath(); c.ellipse(h * 9, 2, h * 9, 2.4, 0, 0, 7); c.fill(); });
  line(b, t, '#7d8796', 2.4); line([b[0] + 0.8, b[1]], [t[0] + 0.8, t[1]], '#aab3c0', 0.8);
  at(x, y, h, c => {
    c.fillStyle = '#3f4859'; c.fillRect(-8, -9, 16, 9);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { c.fillStyle = on ? '#FFF6CF' : '#c8d0db'; c.fillRect(-7 + i * 3.6, -8 + j * 4, 2.8, 3); }
    if (on) { const g = c.createRadialGradient(0, -4, 1, 0, -4, 40); g.addColorStop(0, 'rgba(255,246,200,0.55)'); g.addColorStop(1, 'rgba(255,246,200,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -4, 40, 0, 7); c.fill(); }
  });
}
function billboard(x, y, axis, pal, kind = 0) {
  const w = axis === 'x' ? 2 : 0.15, d = axis === 'x' ? 0.15 : 2;
  const p1 = P3(x + w * 0.2, y + d * 0.2, 0), p2 = P3(x + w * 0.8, y + d * 0.8, 0);
  line(p1, [p1[0], p1[1] - 1.1 * HZ], '#6b7385', 1.6); line(p2, [p2[0], p2[1] - 1.1 * HZ], '#6b7385', 1.6);
  box(x, y, 1.1, w, d, 0.9, '#2b3550', { lw: 0.6 });
  onFace(axis === 'x' ? 'L' : 'R', x, y, 1.1, w, d, 0.9, c => {
    const g = c.createLinearGradient(0, 0, 2, 0); g.addColorStop(0, pal.primary); g.addColorStop(1, shade(pal.primary, -0.3));
    c.fillStyle = g; c.fillRect(0.06, 0.08, 1.88, 0.74);
    crest(c, 0.4, 0.45, 0.25, pal);
    faceText(c, ['MATCHDAY', 'NEW KIT', 'SEASON PASS', 'FAN STORE'][kind % 4], 1.2, 0.42, 0.22, pal.secondary === '#FFFFFF' ? '#fff' : pal.secondary);
  });
}
function bunting(a, b, z, cols) {
  const c = R.ctx, A = P3(a[0], a[1], z), B = P3(b[0], b[1], z), n = 12;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 0.7) / n, sag = (t) => Math.sin(t * Math.PI) * 10;
    const p0 = [A[0] + (B[0] - A[0]) * t0, A[1] + (B[1] - A[1]) * t0 + sag(t0)], p1 = [A[0] + (B[0] - A[0]) * t1, A[1] + (B[1] - A[1]) * t1 + sag(t1)];
    const wv = R.motion ? Math.sin(R.t * 3 + i) * 0.8 : 0;
    poly([p0, p1, [(p0[0] + p1[0]) / 2 + wv, (p0[1] + p1[1]) / 2 + 5]], cols[i % cols.length]);
  }
  line(A, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 10], 'rgba(80,80,90,.5)', 0.5); line([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 10], B, 'rgba(80,80,90,.5)', 0.5);
}

/* ---------------- roofs ---------------- */
function gable(x, y, z, w, d, rh, roof, wall, axis = 'x', o = 0.12) {
  if (axis === 'x') {
    poly([P3(x - o, y - o, z), P3(x + w + o, y - o, z), P3(x + w + o, y + d / 2, z + rh), P3(x - o, y + d / 2, z + rh)], shade(roof, -0.18), shade(roof, -0.35), 0.6);
    poly([P3(x + w, y, z), P3(x + w, y + d, z), P3(x + w, y + d / 2, z + rh)], shade(wall, LIGHT.right), shade(wall, -0.3), 0.6);
    poly([P3(x - o, y + d + o, z), P3(x + w + o, y + d + o, z), P3(x + w + o, y + d / 2, z + rh), P3(x - o, y + d / 2, z + rh)], roof, shade(roof, -0.35), 0.6);
    line(P3(x - o, y + d / 2, z + rh), P3(x + w + o, y + d / 2, z + rh), rgba('#ffffff', 0.5), 1);
  } else {
    poly([P3(x - o, y - o, z), P3(x - o, y + d + o, z), P3(x + w / 2, y + d + o, z + rh), P3(x + w / 2, y - o, z + rh)], shade(roof, 0.02), shade(roof, -0.35), 0.6);
    poly([P3(x, y + d, z), P3(x + w, y + d, z), P3(x + w / 2, y + d, z + rh)], shade(wall, LIGHT.left), shade(wall, -0.3), 0.6);
    poly([P3(x + w + o, y - o, z), P3(x + w + o, y + d + o, z), P3(x + w / 2, y + d + o, z + rh), P3(x + w / 2, y - o, z + rh)], shade(roof, -0.2), shade(roof, -0.35), 0.6);
    line(P3(x + w / 2, y - o, z + rh), P3(x + w / 2, y + d + o, z + rh), rgba('#ffffff', 0.5), 1);
  }
}
function flatRoof(x, y, z, w, d, col, parapet = 0.12) {
  box(x, y, z, w, d, parapet, col, { lw: 0.6 });
  quad(x + 0.12, y + 0.12, w - 0.24, d - 0.24, z + parapet, shade(col, -0.14));
}
function hvac(x, y, z) { box(x, y, z, 0.5, 0.4, 0.22, '#cfd5dd', { lw: 0.5 }); at(x + 0.25, y + 0.2, z + 0.22, c => { c.fillStyle = '#7d8796'; c.beginPath(); c.ellipse(0, 0, 3.5, 1.8, 0, 0, 7); c.fill(); }); }
function solar(x, y, z, w, d) { for (let i = 0; i < w; i += 0.5) quad(x + i + 0.04, y, 0.42, d, z + 0.05, '#2f4f86', '#9fb6dc', 0.4); }

/* ---------------- pitches ---------------- */
function pitch(o) {
  const { x, y, w, d, lv } = o, t = R.t;
  const g1 = ['#9CC46E', '#7FC46A', '#6DC15E', '#5DBE57'][lv - 1], g2 = shade(g1, -0.08);
  quad(x - 0.35, y - 0.35, w + 0.7, d + 0.7, 0, lv >= 3 ? '#4E9A4B' : '#7AB862');
  quad(x, y, w, d, 0, g1);
  const n = lv >= 3 ? 12 : 8;
  for (let i = 0; i < n; i += 2) quad(x + w * i / n, y, w / n, d, 0, g2);
  if (lv >= 4) for (let j = 0; j < 6; j += 2) quad(x, y + d * j / 6, w, d / 6, 0, 'rgba(255,255,255,0.05)');
  if (lv === 1) { const r = rng(x * 31 + y); for (let i = 0; i < 9; i++) ellipseG(x + 0.6 + r() * (w - 1.2), y + 0.6 + r() * (d - 1.2), 0.25 + r() * 0.5, 0.2 + r() * 0.3, 0, 'rgba(176,150,96,0.55)'); ellipseG(x + 0.7, y + d / 2, 0.6, 0.9, 0, 'rgba(176,150,96,0.6)'); ellipseG(x + w - 0.7, y + d / 2, 0.6, 0.9, 0, 'rgba(176,150,96,0.6)'); }
  const lc = lv === 1 ? 'rgba(255,255,255,0.65)' : '#ffffff', lw = (o.small ? 0.9 : 1.4) * (lv === 1 ? 0.8 : 1), m = o.small ? 0.25 : 0.35;
  quad(x + m, y + m, w - 2 * m, d - 2 * m, 0, null, lc, lw);
  line(P3(x + w / 2, y + m, 0), P3(x + w / 2, y + d - m, 0), lc, lw);
  ringG(x + w / 2, y + d / 2, d * 0.13, 0, lc, lw);
  const bw = w * 0.15, bd = d * 0.5;
  quad(x + m, y + (d - bd) / 2, bw, bd, 0, null, lc, lw); quad(x + w - m - bw, y + (d - bd) / 2, bw, bd, 0, null, lc, lw);
  if (!o.small) { quad(x + m, y + (d - bd * 0.45) / 2, bw * 0.4, bd * 0.45, 0, null, lc, lw); quad(x + w - m - bw * 0.4, y + (d - bd * 0.45) / 2, bw * 0.4, bd * 0.45, 0, null, lc, lw); ringG(x + m + bw, y + d / 2, d * 0.1, 0, lc, lw, -Math.PI / 2.6, Math.PI / 2.6); ringG(x + w - m - bw, y + d / 2, d * 0.1, 0, lc, lw, Math.PI - Math.PI / 2.6, Math.PI + Math.PI / 2.6); }
  goal(x + m - 0.02, y + d / 2, 'W', o.small ? 0.7 : 1); goal(x + w - m + 0.02, y + d / 2, 'E', o.small ? 0.7 : 1);
  if (o.sprinkler && R.motion) { // groundsman sprinkler arcs (non-matchday, maintained+)
    for (const sx of [x + w * 0.3, x + w * 0.7]) { const a = t * 1.5 + sx; for (let k = 0; k < 5; k++) { const aa = a + k * 0.12, rr = 1.2 + k * 0.08; at(sx + Math.cos(aa) * rr, y + d / 2 + Math.sin(aa) * rr, 0.15 + Math.sin(k / 4 * Math.PI) * 0.25, c => { c.fillStyle = 'rgba(200,235,255,0.75)'; c.beginPath(); c.arc(0, 0, 1.3, 0, 7); c.fill(); }); } }
  }
}
function goal(x, y, side, s) {
  const hw = 0.55 * s, hh = 0.32 * s, dd = 0.25 * s * (side === 'W' ? -1 : 1);
  const a = P3(x, y - hw, 0), b = P3(x, y + hw, 0), at_ = P3(x, y - hw, hh), bt = P3(x, y + hw, hh);
  poly([a, P3(x + dd, y - hw, 0), P3(x + dd, y + hw, 0), b], 'rgba(255,255,255,0.25)');
  poly([at_, P3(x + dd, y - hw, hh * 0.5), P3(x + dd, y + hw, hh * 0.5), bt], 'rgba(255,255,255,0.3)', 'rgba(255,255,255,.6)', 0.5);
  line(a, at_, '#fff', 1.4); line(b, bt, '#fff', 1.4); line(at_, bt, '#fff', 1.4);
}

/* ---------------- stands ---------------- */
function stand(o) {
  const { x, y, w, d, lv, side, pal } = o, rows = [3, 5, 7, 9][lv - 1] + (o.extra || 0), hs = 0.2, top = rows * hs + 0.15;
  const rd = (side === 'N' || side === 'S' ? d : w) / (rows + 0.6);
  const seatA = pal.primary, seatB = shade(pal.primary, -0.12), crowdOn = R.matchday;
  const cr = rng(Math.round(x * 13 + y * 7));
  const fanCols = [pal.primary, pal.secondary, pal.primary, '#ffffff', '#2c3550', pal.primary, shade(pal.secondary, -0.1)];
  const roofH = top + (lv >= 3 ? 1.1 : 0.8);
  const cladding = shade(pal.primary, -0.05);
  const drawRow = (i, rx, ry, rw, rdp, zt) => {
    box(rx, ry, 0, rw, rdp, zt, C.concrete, { top: i % 2 ? seatA : seatB, rim: false, lw: 0.4 });
    if (crowdOn) { // seated crowd: heads + shirts, with a periodic Mexican wave
      const len = side === 'N' || side === 'S' ? rw : rdp, fill = Math.min(1, 0.55 + lv * 0.12 + (o.extra ? 0.1 : 0));
      for (let u = 0.08; u < len; u += 0.16) {
        if (cr() > fill) continue;
        const px = side === 'N' || side === 'S' ? rx + u : rx + rw * 0.5, py = side === 'N' || side === 'S' ? ry + rdp * 0.5 : ry + u;
        const wave = R.motion ? Math.max(0, Math.sin(((side === 'N' || side === 'S' ? px : py) * 0.6 - R.t * 2.2)) ** 20) : 0;
        const bob = R.motion ? Math.sin(R.t * 5 + u * 9 + i) * 0.4 : 0;
        const col = fanCols[(cr() * fanCols.length) | 0];
        at(px, py, zt, c => { c.fillStyle = col; c.fillRect(-1.2, -4 - wave * 3 + bob, 2.4, 3.2); c.fillStyle = SKIN[(u * 10 | 0) % 5]; c.fillRect(-1, -6.3 - wave * 4 + bob, 2, 2); if (wave > 0.5) { c.fillStyle = col; c.fillRect(-2, -9 - wave * 3, 0.8, 3); c.fillRect(1.2, -9 - wave * 3, 0.8, 3); } });
      }
    }
  };
  if (side === 'N') {
    box(x, y, 0, w, 0.25, roofH - 0.1, cladding, { lw: 0.5 });
    for (let i = rows - 1; i >= 0; i--) drawRow(i, x, y + d - (i + 1) * rd, w, rd, (i + 1) * hs + 0.15);
    if (lv >= 2) standRoof(x, y, w, d * (lv >= 3 ? 0.6 : 0.45), roofH, pal, 'N', lv);
  } else if (side === 'W') {
    box(x, y, 0, 0.25, d, roofH - 0.1, cladding, { lw: 0.5 });
    for (let i = rows - 1; i >= 0; i--) drawRow(i, x + w - (i + 1) * rd, y, rd, d, (i + 1) * hs + 0.15);
    if (lv >= 2) standRoof(x, y, w * (lv >= 3 ? 0.6 : 0.45), d, roofH, pal, 'W', lv);
  } else if (side === 'S') {
    for (let i = 0; i < rows; i++) drawRow(i, x, y + i * rd, w, rd, (i + 1) * hs + 0.15);
    facade(x, y + d - 0.3, w, 0.3, lv >= 2 ? roofH : top + 0.15, pal, 'L', lv, o);
  } else {
    for (let i = 0; i < rows; i++) drawRow(i, x + i * rd, y, rd, d, (i + 1) * hs + 0.15);
    facade(x + w - 0.3, y, 0.3, d, lv >= 2 ? roofH : top + 0.15, pal, 'R', lv, o);
  }
}
function standRoof(x, y, w, d, z, pal, side, lv) {
  const sup = (px, py) => line(P3(px, py, 0), P3(px, py, z), '#9aa3b1', 1.2);
  if (side === 'N') { for (let i = 0; i <= 4; i++) sup(x + w * i / 4, y + d); } else { for (let i = 0; i <= 4; i++) sup(x + w, y + d * i / 4); }
  box(x - 0.1, y - 0.1, z, w + 0.2, d + 0.2, 0.14, lv >= 3 ? '#E8ECF1' : '#BFC7D2', { lw: 0.6 });
  onFace(side === 'N' ? 'L' : 'R', x - 0.1, y - 0.1, z, w + 0.2, d + 0.2, 0.14, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, side === 'N' ? w + 0.2 : d + 0.2, 0.14); });
  if (lv >= 3) { const n = Math.floor((side === 'N' ? w : d) / 1.2); for (let i = 0; i < n; i++) { const u = 0.6 + i * 1.2; side === 'N' ? quad(x + u - 0.25, y + 0.05, 0.5, d - 0.1, z + 0.14, 'rgba(160,200,230,0.35)') : quad(x + 0.05, y + u - 0.25, w - 0.1, 0.5, z + 0.14, 'rgba(160,200,230,0.35)'); } }
}
function facade(x, y, w, d, h, pal, face, lv, o) {
  const wall = lv >= 3 ? '#F3F5F8' : lv === 2 ? '#E2E6EC' : '#C9CFD8';
  box(x, y, 0, w, d, h, wall, { lw: 0.6 });
  const len = face === 'L' ? w : d;
  onFace(face, x, y, 0, w, d, h, c => {
    if (lv >= 2) { for (let u = 0.3; u < len - 0.2; u += 0.55) { c.fillStyle = (Math.round(u / 0.55) % 2) ? pal.primary : shade(pal.primary, -0.18); c.fillRect(u, 0.15, 0.32, h - 0.6); } }
    c.fillStyle = pal.primary; c.fillRect(0, 0, len, 0.12);
    // turnstile gates
    for (let u = 1; u < len - 0.5; u += Math.max(2.2, len / 5)) { c.fillStyle = '#2f3a52'; c.fillRect(u, h - 0.55, 0.45, 0.55); c.fillStyle = pal.secondary; c.fillRect(u, h - 0.62, 0.45, 0.07); }
    if (lv >= 2) {
      c.fillStyle = 'rgba(29,39,68,0.85)'; c.beginPath(); c.roundRect(len / 2 - 2.3, 0.28, 4.6, 0.62, 0.1); c.fill();
      crest(c, len / 2 - 1.85, 0.59, 0.27, pal);
      faceText(c, (o.clubName || 'CLUB').toUpperCase(), len / 2 + 0.25, 0.6, 0.36, '#ffffff');
    }
  });
}
function stadiumCorner(x, y, w, d, h, pal) { box(x, y, 0, w, d, h, shade(pal.primary, -0.1), { lw: 0.6 }); onFace('L', x, y, 0, w, d, h, c => { c.fillStyle = 'rgba(255,255,255,0.18)'; for (let v = 0.3; v < h - 0.3; v += 0.4) c.fillRect(0, v, w, 0.12); }); onFace('R', x, y, 0, w, d, h, c => { c.fillStyle = 'rgba(255,255,255,0.12)'; for (let v = 0.3; v < h - 0.3; v += 0.4) c.fillRect(0, v, d, 0.12); }); }
function arch(x0, x1, y, zBase, peak, pal) {
  const c = R.ctx, n = 40, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, xx = x0 + (x1 - x0) * t, zz = zBase + peak * 4 * t * (1 - t); pts.push(P3(xx, y, zz)); }
  for (let i = 2; i < n - 1; i += 3) { line(pts[i], P3(x0 + (x1 - x0) * i / n, y + 3.2, zBase), 'rgba(200,210,225,0.7)', 0.6); }
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = shade(pal.primary, -0.25); c.lineWidth = 12; c.lineCap = 'round'; c.stroke();
  c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.stroke(); c.strokeStyle = rgba(pal.primary, 0.9); c.lineWidth = 3; c.stroke();
}
function bigScreen(x, y, z, pal, on) {
  line(P3(x + 0.3, y, 0), P3(x + 0.3, y, z), '#7d8796', 2); line(P3(x + 1.7, y, 0), P3(x + 1.7, y, z), '#7d8796', 2);
  box(x, y, z, 2, 0.2, 1.1, '#232b3e', { lw: 0.6 });
  onFace('L', x, y, z, 2, 0.2, 1.1, c => {
    c.fillStyle = on ? '#0f1830' : '#30384b'; c.fillRect(0.08, 0.08, 1.84, 0.94);
    if (on) { const fl = R.motion ? (Math.sin(R.t * 2) > 0.6 ? 0.15 : 0) : 0; c.fillStyle = rgba(pal.primary, 0.85 + fl); c.fillRect(0.08, 0.08, 0.9, 0.94); faceText(c, '2', 0.53, 0.55, 0.6, '#fff'); faceText(c, '1', 1.47, 0.55, 0.6, '#fff'); crest(c, 0.53, 0.25, 0.1, pal); }
  });
}

/* ---------------- buildings (lv 1..4) ---------------- */
const B = {};
B.clubhouse = {
  name: 'Clubhouse', levels: ['Wooden pavilion', 'Brick clubhouse', 'Modern clubhouse', 'Flagship club centre'],
  effect: ['+5 fans / match', '+8% sponsor value', '+15% sponsor value, VIP lounge', 'Hospitality boxes, +25% sponsors'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o;
    if (lv === 1) {
      const bx = x + 0.3, by = y + 0.3, bw = w - 0.8, bd = d - 1.2;
      shadow(bx, by, bw, bd + 0.6, 1.4);
      box(bx - 0.1, by + bd, 0, bw + 0.2, 0.7, 0.08, C.woodDark, { rim: false });
      box(bx, by, 0, bw, bd, 0.9, C.wood);
      onFace('L', bx, by, 0, bw, bd, 0.9, c => { c.strokeStyle = 'rgba(90,50,20,.25)'; c.lineWidth = 0.02; for (let v = 0.15; v < 0.9; v += 0.15) { c.beginPath(); c.moveTo(0, v); c.lineTo(bw, v); c.stroke(); } windows(c, 0.3, bw - 1.2, 0.2, 0.55, 2, 1, C.glass); c.fillStyle = '#6E4428'; c.fillRect(bw - 0.9, 0.25, 0.4, 0.65); });
      for (const u of [0.1, bw / 2, bw - 0.1]) line(P3(bx + u, by + bd + 0.6, 0.08), P3(bx + u, by + bd + 0.6, 0.85), '#7a4e2d', 1.4);
      gable(bx, by, 0.9, bw, bd + 0.6, 0.7, pal.primary, C.wood, 'x', 0.15);
      onFace('R', bx, by, 0.9, bw, bd, 0, c => { crest(c, bd / 2 + 0.3, -0.25, 0.16, pal); });
    } else if (lv === 2) {
      const bx = x + 0.2, by = y + 0.2, bw = w - 0.4, bd = d - 0.8;
      shadow(bx, by, bw, bd, 2.2);
      box(bx, by, 0, bw, bd, 1.5, C.brick);
      onFace('L', bx, by, 0, bw, bd, 1.5, c => { windows(c, 0.2, bw - 0.2, 0.15, 0.65, 4, 1, C.glass, null); windows(c, 0.2, bw - 1.1, 0.85, 1.4, 3, 1, C.glass); c.fillStyle = '#3c2a22'; c.fillRect(bw - 0.85, 0.85, 0.5, 0.65); c.fillStyle = pal.primary; c.fillRect(bw - 0.95, 0.78, 0.7, 0.1); });
      onFace('R', bx, by, 0, bw, bd, 1.5, c => windows(c, 0.2, bd - 0.2, 0.2, 1.3, 2, 2, C.glass));
      gable(bx, by, 1.5, bw, bd, 0.8, C.slate, C.brick, 'x');
      box(bx + 0.5, by + 0.3, 1.8, 0.25, 0.25, 0.6, C.brick, { lw: 0.5 });
      onFace('R', bx, by, 1.5, bw, bd, 0, c => crest(c, bd / 2, -0.32, 0.2, pal));
      flag(x + w - 0.2, y + d - 0.3, 2.2, pal.primary, pal.secondary, 0.8);
    } else if (lv === 3) {
      const bx = x + 0.1, by = y + 0.15, bw = w - 0.2, bd = d - 0.4;
      shadow(bx, by, bw, bd, 2.4);
      box(bx, by, 0, bw, bd, 0.9, C.glass, { top: C.wall });
      onFace('L', bx, by, 0, bw, bd, 0.9, c => { c.fillStyle = 'rgba(255,255,255,.35)'; for (let u = 0.6; u < bw; u += 0.6) c.fillRect(u, 0, 0.04, 0.9); c.fillStyle = '#2f3a52'; c.fillRect(bw / 2 - 0.3, 0.35, 0.6, 0.55); });
      onFace('R', bx, by, 0, bw, bd, 0.9, c => { c.fillStyle = 'rgba(255,255,255,.35)'; for (let u = 0.5; u < bd; u += 0.5) c.fillRect(u, 0, 0.04, 0.9); });
      box(bx - 0.15, by - 0.1, 0.9, bw + 0.3, bd + 0.2, 0.9, C.wall);
      onFace('L', bx - 0.15, by - 0.1, 0.9, bw + 0.3, bd + 0.2, 0.9, c => { windows(c, 0.2, bw + 0.1, 0.25, 0.75, 6, 1, C.glass); c.fillStyle = pal.primary; c.fillRect(0, 0, bw + 0.3, 0.16); });
      onFace('R', bx - 0.15, by - 0.1, 0.9, bw + 0.3, bd + 0.2, 0.9, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, bd + 0.2, 0.16); crest(c, (bd + 0.2) / 2, 0.5, 0.28, pal); });
      flatRoof(bx - 0.15, by - 0.1, 1.8, bw + 0.3, bd + 0.2, '#e2e6ec');
      hvac(bx + 0.4, by + 0.3, 1.92); solar(bx + 1.3, by + 0.25, 1.92, 1.5, 0.8);
      flag(x + w - 0.1, y + d - 0.1, 2.6, pal.primary, pal.secondary, 0.9);
    } else {
      const bx = x, by = y + 0.1, bw = w, bd = d - 0.2;
      shadow(bx, by, bw, bd, 3.5);
      box(bx + 0.3, by + 0.3, 0, bw - 0.6, bd - 0.6, 1, C.glass, { top: '#ddd' });
      onFace('L', bx + 0.3, by + 0.3, 0, bw - 0.6, bd - 0.6, 1, c => { c.fillStyle = 'rgba(255,255,255,.4)'; for (let u = 0.4; u < bw; u += 0.4) c.fillRect(u, 0, 0.03, 1); c.fillStyle = 'rgba(255,220,150,.5)'; c.fillRect(0.3, 0.4, bw - 1.5, 0.6); });
      box(bx - 0.2, by - 0.1, 1, bw + 0.4, bd + 0.2, 1.4, C.wall);
      onFace('L', bx - 0.2, by - 0.1, 1, bw + 0.4, bd + 0.2, 1.4, c => { c.fillStyle = C.glassDark; c.fillRect(0.2, 0.2, bw, 0.45); c.fillStyle = C.glass; c.fillRect(0.2, 0.75, bw, 0.45); c.fillStyle = 'rgba(255,255,255,.4)'; for (let u = 0.4; u < bw; u += 0.35) c.fillRect(u, 0.2, 0.03, 1); c.fillStyle = pal.primary; c.fillRect(0, 1.25, bw + 0.4, 0.15); });
      onFace('R', bx - 0.2, by - 0.1, 1, bw + 0.4, bd + 0.2, 1.4, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, bd + 0.2, 1.4); crest(c, (bd + 0.2) / 2, 0.7, 0.5, pal); });
      box(bx - 0.4, by - 0.3, 2.4, bw + 0.8, bd + 0.6, 0.14, '#f2f4f7');
      onFace('L', bx - 0.4, by - 0.3, 2.4, bw + 0.8, bd + 0.6, 0.14, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, bw + 0.8, 0.14); });
      for (const [u, v] of [[0.4, 0.6], [1.6, 0.9], [2.6, 0.5]]) { at(bx + u, by + v, 2.54, c => { c.strokeStyle = '#888'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -8); c.stroke(); c.fillStyle = pal.secondary === '#FFFFFF' ? '#fff' : pal.secondary; c.beginPath(); c.moveTo(-6, -7); c.lineTo(0, -11); c.lineTo(6, -7); c.closePath(); c.fill(); }); }
      at(bx + bw / 2, by + bd / 2, 2.54, c => { c.save(); c.translate(0, -16); crest(c, 0, 0, 10, pal); c.restore(); });
      flag(x + w + 0.1, y + d, 3.2, pal.primary, pal.secondary, 1);
    }
  }
};
B.lockers = {
  name: 'Changing rooms', levels: ['Container rooms', 'Brick changing block', 'Modern dressing rooms', 'Performance centre'],
  effect: ['+2% player morale', '+5% training speed', '+10% training speed, physio room', 'Recovery pools, +18% training speed'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o;
    if (lv === 1) {
      shadow(x + 0.1, y + 0.2, w - 0.3, 0.9, 1);
      box(x + 0.1, y + 0.2, 0, w - 0.3, 0.9, 0.8, '#3F7FB5');
      onFace('L', x + 0.1, y + 0.2, 0, w - 0.3, 0.9, 0.8, c => { c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 0.03; for (let u = 0.1; u < w; u += 0.12) { c.beginPath(); c.moveTo(u, 0); c.lineTo(u, 0.8); c.stroke(); } c.fillStyle = '#e8eef4'; c.fillRect(0.4, 0.25, 0.35, 0.55); });
      box(x + 0.1, y + 1.15, 0, w - 0.3, 0.9, 0.8, '#D9783D');
      onFace('L', x + 0.1, y + 1.15, 0, w - 0.3, 0.9, 0.8, c => { c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 0.03; for (let u = 0.1; u < w; u += 0.12) { c.beginPath(); c.moveTo(u, 0); c.lineTo(u, 0.8); c.stroke(); } c.fillStyle = '#e8eef4'; c.fillRect(w - 0.9, 0.25, 0.35, 0.55); faceText(c, 'HOME', 0.8, 0.15, 0.13, '#fff'); });
    } else if (lv === 2) {
      shadow(x + 0.1, y + 0.2, w - 0.2, d - 0.4, 1.1);
      box(x + 0.1, y + 0.2, 0, w - 0.2, d - 0.4, 1, C.brick);
      onFace('L', x + 0.1, y + 0.2, 0, w - 0.2, d - 0.4, 1, c => { windows(c, 0.2, w - 0.5, 0.15, 0.4, 5, 1, C.glass); c.fillStyle = pal.primary; c.fillRect(0.4, 0.5, 0.45, 0.5); c.fillStyle = '#ddd'; c.fillRect(w - 1.1, 0.5, 0.45, 0.5); });
      flatRoof(x + 0.1, y + 0.2, 1, w - 0.2, d - 0.4, '#a7b0bd');
    } else {
      const h = lv === 3 ? 1.1 : 1.7;
      shadow(x, y + 0.1, w, d - 0.2, h);
      box(x, y + 0.1, 0, w, d - 0.2, h, lv === 3 ? '#eef1f5' : C.wall);
      onFace('L', x, y + 0.1, 0, w, d - 0.2, h, c => { c.fillStyle = pal.primary; c.fillRect(0, h - 0.25, w, 0.25); windows(c, 0.15, w - 0.15, 0.15, h - 0.4, lv === 3 ? 5 : 7, lv === 3 ? 1 : 2, C.glass); });
      onFace('R', x, y + 0.1, 0, w, d - 0.2, h, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, d, 0.15); if (lv === 4) faceText(c, 'PERFORMANCE', (d - 0.2) / 2, h / 2, 0.2, '#2f3a52'); });
      flatRoof(x, y + 0.1, h, w, d - 0.2, '#dfe4ea');
      if (lv === 4) { quad(x + 0.4, y + 0.5, 1.4, 0.7, h + 0.12, C.water, '#fff', 0.8); hvac(x + w - 0.9, y + 0.4, h + 0.12); }
    }
  }
};
B.academy = {
  name: 'Youth academy', levels: ['Academy house', 'Academy building', 'Talent centre', 'Elite talent campus'],
  effect: ['1 youth team', '2 youth teams, +5% talent', '3 youth teams, +12% talent', 'Boarding school, +25% talent'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o;
    if (lv === 1) {
      shadow(x + 0.4, y + 0.4, 2.2, 1.8, 1.6);
      box(x + 0.4, y + 0.4, 0, 2.2, 1.8, 0.9, '#F1E6CF');
      onFace('L', x + 0.4, y + 0.4, 0, 2.2, 1.8, 0.9, c => { windows(c, 0.2, 1.4, 0.25, 0.6, 2, 1, C.glass); c.fillStyle = pal.primary; c.fillRect(1.6, 0.3, 0.4, 0.6); });
      gable(x + 0.4, y + 0.4, 0.9, 2.2, 1.8, 0.75, '#B5553F', '#F1E6CF', 'y');
      bush(x + 0.4, y + 2.5); bush(x + 2.7, y + 2.4);
    } else {
      const blocks = lv === 2 ? [[0.2, 0.3, w - 0.4, d - 0.8, 1.4]] : lv === 3 ? [[0.1, 0.2, w * 0.55, d - 0.4, 1.8], [w * 0.55 + 0.2, d * 0.35, w * 0.45 - 0.3, d * 0.65 - 0.2, 1.1]] : [[0.1, 0.1, w * 0.45, d - 0.2, 2.6], [w * 0.5, 0.2, w * 0.5 - 0.1, d * 0.45, 1.6], [w * 0.5, d * 0.55, w * 0.5 - 0.1, d * 0.45 - 0.1, 1.2]];
      for (const [bx, by, bw, bd, h] of blocks) shadow(x + bx, y + by, bw, bd, h);
      for (const [bx, by, bw, bd, h] of blocks) {
        box(x + bx, y + by, 0, bw, bd, h, lv >= 3 ? C.wall : '#ECE3D0');
        onFace('L', x + bx, y + by, 0, bw, bd, h, c => { windows(c, 0.15, bw - 0.15, 0.15, h - 0.2, Math.max(2, Math.round(bw / 0.5)), Math.max(1, Math.round(h / 0.6)), C.glass); c.fillStyle = shade(pal.primary, 0.1); c.fillRect(0, 0, 0.18, h); });
        onFace('R', x + bx, y + by, 0, bw, bd, h, c => { windows(c, 0.15, bd - 0.15, 0.15, h - 0.2, Math.max(1, Math.round(bd / 0.6)), Math.max(1, Math.round(h / 0.6)), C.glass); });
        flatRoof(x + bx, y + by, h, bw, bd, lv >= 3 ? '#e4e8ee' : '#cfc3a8');
      }
      const main = blocks[0];
      onFace('R', x + main[0], y + main[1], 0, main[2], main[3], main[4], c => { c.fillStyle = pal.primary; c.fillRect(0, 0, main[3], 0.18); faceText(c, 'ACADEMY', main[3] / 2, 0.42, 0.22, '#2b3550'); });
      if (lv === 4) { box(x + main[0] + main[2], y + 0.9, 1.2, w * 0.5 - main[2] + 0.1, 0.4, 0.35, C.glass); solar(x + 0.3, y + 0.4, 2.72, 1.5, 0.8); }
      flag(x + w - 0.2, y + d - 0.1, 2.2, pal.secondary, pal.primary, 0.8);
    }
  }
};
B.shop = {
  name: 'Fan shop', levels: ['Merch stall', 'Kiosk', 'Club store', 'Megastore'],
  effect: ['+40 coins / match', '+90 coins / match', '+12% merchandise income', 'Global e-shop hub, +30% merch'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o;
    if (lv === 1) { tent(x + 0.4, y + 0.5, 1.4, 1, pal.primary, pal.secondary); scarfRack(x + 0.6, y + 1.7, pal); }
    else if (lv === 2) {
      shadow(x + 0.3, y + 0.4, 1.6, 1.3, 1);
      box(x + 0.3, y + 0.4, 0, 1.6, 1.3, 0.85, C.wall);
      onFace('L', x + 0.3, y + 0.4, 0, 1.6, 1.3, 0.85, c => { c.fillStyle = '#2f3a52'; c.fillRect(0.2, 0.3, 1.2, 0.4); for (let u = 0.25; u < 1.4; u += 0.25) { c.fillStyle = u % 0.5 < 0.25 ? pal.primary : pal.secondary; c.fillRect(u, 0.38, 0.16, 0.25); } });
      awning(x + 0.3, y + 1.7, 1.6, pal);
      flatRoof(x + 0.3, y + 0.4, 0.85, 1.6, 1.3, pal.primary);
    } else {
      const h = lv === 3 ? 1.2 : 2.1, bw = lv === 3 ? w - 0.3 : w, bd = lv === 3 ? d - 0.5 : d - 0.2;
      shadow(x + 0.1, y + 0.1, bw, bd, h);
      box(x + 0.1, y + 0.1, 0, bw, bd, h, C.glass, { top: C.wall });
      onFace('L', x + 0.1, y + 0.1, 0, bw, bd, h, c => {
        c.fillStyle = 'rgba(255,255,255,.4)'; for (let u = 0.35; u < bw; u += 0.35) c.fillRect(u, 0.3, 0.025, h);
        for (let u = 0.3; u < bw - 0.3; u += 0.42) { c.fillStyle = pal.primary; c.fillRect(u, h - 0.55, 0.22, 0.32); c.fillStyle = pal.secondary; c.fillRect(u + 0.05, h - 0.5, 0.12, 0.05); }
        c.fillStyle = shade(pal.primary, -0.1); c.fillRect(0, 0, bw, 0.32);
        faceText(c, lv === 4 ? 'MEGASTORE' : 'CLUB STORE', bw / 2, 0.17, 0.2, '#fff');
      });
      onFace('R', x + 0.1, y + 0.1, 0, bw, bd, h, c => { c.fillStyle = shade(pal.primary, -0.1); c.fillRect(0, 0, bd, 0.32); if (lv === 4) { c.fillStyle = pal.primary; c.fillRect(0, 0.32, bd, h - 0.32); crest(c, bd / 2, h / 2 + 0.15, 0.55, pal); } });
      flatRoof(x + 0.1, y + 0.1, h, bw, bd, '#e5e9ee');
      if (lv === 4) { // giant shirt on roof
        at(x + bw / 2, y + bd / 2, h + 0.1, c => { c.fillStyle = pal.primary; c.beginPath(); c.moveTo(-12, -20); c.lineTo(-5, -24); c.lineTo(5, -24); c.lineTo(12, -20); c.lineTo(9, -14); c.lineTo(6, -15); c.lineTo(6, 0); c.lineTo(-6, 0); c.lineTo(-6, -15); c.lineTo(-9, -14); c.closePath(); c.fill(); c.fillStyle = pal.secondary; c.fillRect(-6, -12, 12, 3); c.font = '800 7px system-ui'; c.textAlign = 'center'; c.fillStyle = pal.secondary; c.fillText('10', 0, -2); });
      }
    }
  }
};
function tent(x, y, w, d, a, b) {
  shadow(x, y, w, d, 0.9);
  for (const [px, py] of [[x, y + d], [x + w, y + d], [x + w, y]]) line(P3(px, py, 0), P3(px, py, 0.7), '#9aa3b1', 1);
  box(x, y + d - 0.1, 0, w, 0.1, 0.4, '#fff', { lw: 0.4 });
  const n = 6, c = R.ctx;
  for (let i = 0; i < n; i++) { const u0 = x + w * i / n, u1 = x + w * (i + 1) / n; poly([P3(u0, y, 0.7), P3(u1, y, 0.7), P3(u1, y + d / 2, 1.0), P3(u0, y + d / 2, 1.0)], i % 2 ? shade(a, -0.15) : shade(b, -0.15)); poly([P3(u0, y + d, 0.7), P3(u1, y + d, 0.7), P3(u1, y + d / 2, 1.0), P3(u0, y + d / 2, 1.0)], i % 2 ? a : b, rgba('#000', 0.1), 0.4); }
}
function awning(x, y, w, pal) { const n = 8; for (let i = 0; i < n; i++) { const u0 = x + w * i / n, u1 = x + w * (i + 1) / n; poly([P3(u0, y, 0.75), P3(u1, y, 0.75), P3(u1, y + 0.35, 0.55), P3(u0, y + 0.35, 0.55)], i % 2 ? pal.primary : '#ffffff', rgba('#000', 0.1), 0.4); } }
function scarfRack(x, y, pal) { line(P3(x, y, 0), P3(x, y, 0.5), '#888', 0.8); line(P3(x + 0.8, y, 0), P3(x + 0.8, y, 0.5), '#888', 0.8); line(P3(x, y, 0.5), P3(x + 0.8, y, 0.5), '#888', 0.8); for (let i = 0; i < 4; i++) { const p = P3(x + 0.1 + i * 0.2, y, 0.5); R.ctx.fillStyle = i % 2 ? pal.primary : pal.secondary; R.ctx.fillRect(p[0] - 1, p[1], 2.2, 8); } }
B.food = {
  name: 'Food & drink', levels: ['Food cart', 'Food stalls', 'Food court', 'Food hall'],
  effect: ['+20 coins / match', '+60 coins / match', '+15% matchday spend', 'Premium dining, +28% spend'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o;
    if (lv === 1) { cart(x + 0.6, y + 0.8, pal); }
    else if (lv === 2) { tent(x + 0.1, y + 0.2, 1, 0.8, '#F2C14E', '#ffffff'); tent(x + 1.3, y + 0.2, 1, 0.8, pal.primary, '#ffffff'); tent(x + 0.1, y + 1.4, 1, 0.8, '#E86A50', '#ffffff'); umbrellaTable(x + 1.8, y + 1.8, pal.secondary === '#FFFFFF' ? pal.primary : pal.secondary); }
    else {
      const h = lv === 3 ? 0.9 : 1.5;
      shadow(x + 0.1, y + 0.1, w - 0.2, d * 0.55, h);
      box(x + 0.1, y + 0.1, 0, w - 0.2, d * 0.55, h, lv === 3 ? '#F4E2C4' : C.wall);
      onFace('L', x + 0.1, y + 0.1, 0, w - 0.2, d * 0.55, h, c => { c.fillStyle = '#2f3a52'; c.fillRect(0.15, 0.3, w - 0.5, h - 0.4); for (let u = 0.2; u < w - 0.5; u += 0.5) { c.fillStyle = '#F2C14E'; c.fillRect(u, 0.38, 0.3, 0.12); } faceText(c, lv === 3 ? 'FOOD COURT' : 'FOOD HALL', (w - 0.2) / 2, 0.15, 0.17, pal.primary); });
      if (lv === 4) { for (let i = 0; i < 4; i++) { const u = x + 0.1 + i * (w - 0.2) / 4; poly([P3(u, y + 0.1, h), P3(u, y + 0.1 + d * 0.55, h), P3(u + (w - 0.2) / 4, y + 0.1 + d * 0.55, h + 0.4), P3(u + (w - 0.2) / 4, y + 0.1, h + 0.4)], i % 2 ? '#e4e8ee' : C.glass, '#9aa3b1', 0.5); } }
      else flatRoof(x + 0.1, y + 0.1, h, w - 0.2, d * 0.55, '#e6d3b0');
      awning(x + 0.1, y + 0.1 + d * 0.55, w - 0.2, pal);
      umbrellaTable(x + 0.6, y + d - 0.5, pal.primary); umbrellaTable(x + 1.7, y + d - 0.5, '#F2C14E'); if (w > 2.6) umbrellaTable(x + 2.7, y + d - 0.5, pal.primary);
    }
  }
};
function cart(x, y, pal) { shadow(x, y, 1, 0.6, 0.6); box(x, y, 0.12, 1, 0.6, 0.45, '#F4F1EA'); onFace('L', x, y, 0.12, 1, 0.6, 0.45, c => { c.fillStyle = pal.primary; c.fillRect(0, 0.18, 1, 0.1); faceText(c, 'HOT FOOD', 0.5, 0.1, 0.09, '#333'); }); umbrellaTable(x + 0.5, y + 0.3, pal.primary, true); }
function umbrellaTable(x, y, col, noTable) {
  if (!noTable) box(x - 0.15, y - 0.15, 0.3, 0.3, 0.3, 0.04, '#fff', { lw: 0.4, rim: false });
  line(P3(x, y, 0), P3(x, y, 0.9), '#888', 0.8);
  at(x, y, 0.9, c => { c.fillStyle = col; c.beginPath(); c.moveTo(-10, 3); c.quadraticCurveTo(0, -8, 10, 3); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(-10, 3); c.quadraticCurveTo(-4, -6, 0, -4.5); c.lineTo(-3, 3); c.closePath(); c.fill(); });
}
B.parkade = {
  name: 'Car park', levels: ['Gravel lot', 'Asphalt car park', 'Lit car park', 'Multi-storey car park'],
  effect: ['+30 spectators', '+120 spectators', '+250 spectators, evening games', '+600 spectators'],
  draw(o) {
    const { x, y, w, d, pal } = o, floors = 3, fh = 0.55;
    shadow(x, y, w, d, floors * fh);
    for (let f = 0; f < floors; f++) {
      box(x, y, f * fh, w, d, 0.12, '#b4bcc8', { lw: 0.5 });
      if (f < floors) { box(x, y, f * fh + 0.12, w, d, fh - 0.12, '#556073', { lw: 0.3, noTop: true, rim: false }); onFace('L', x, y, f * fh + 0.12, w, d, fh - 0.12, c => { const r = rng(f * 9 + 3); for (let u = 0.2; u < w - 0.4; u += 0.55) if (r() < (R.matchday ? 0.9 : 0.35)) { c.fillStyle = ['#e2574c', '#f5f5f5', '#3b6fb6', '#f2c14e', '#2d3340'][(r() * 5) | 0]; c.fillRect(u, 0.18, 0.4, 0.2); } }); onFace('R', x, y, f * fh + 0.12, w, d, fh - 0.12, c => { const r = rng(f * 5 + 1); for (let u = 0.2; u < d - 0.4; u += 0.55) if (r() < (R.matchday ? 0.9 : 0.35)) { c.fillStyle = ['#e2574c', '#f5f5f5', '#3b6fb6', '#f2c14e', '#2d3340'][(r() * 5) | 0]; c.fillRect(u, 0.18, 0.4, 0.2); } }); }
    }
    box(x, y, floors * fh, w, d, 0.15, '#c9d0da', { lw: 0.5 });
    quad(x + 0.2, y + 0.2, w - 0.4, d - 0.4, floors * fh + 0.15, '#7c8593');
    for (let u = 0.5; u < w - 0.5; u += 0.6) line(P3(x + u, y + 0.3, floors * fh + 0.15), P3(x + u, y + 1.2, floors * fh + 0.15), '#fff', 0.6);
    box(x + w - 1, y + d - 1, 0, 1, 1, floors * fh + 0.6, pal.primary, { lw: 0.6 });
    onFace('L', x + w - 1, y + d - 1, 0, 1, 1, floors * fh + 0.6, c => faceText(c, 'P', 0.5, 0.35, 0.45, '#fff'));
  }
};
B.offices = {
  name: 'Club offices', levels: ['Portakabin office', 'Admin building', 'Office block', 'Global headquarters'],
  effect: ['1 staff role', '3 staff roles', '6 staff roles, finance dept.', 'All departments, +10% income'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o;
    if (lv <= 3) {
      const h = [0.8, 1.4, 2.4][lv - 1];
      shadow(x + 0.2, y + 0.2, w - 0.4, d - 0.4, h);
      box(x + 0.2, y + 0.2, 0, w - 0.4, d - 0.4, h, lv === 3 ? '#E9EDF2' : '#F1EEE6');
      onFace('L', x + 0.2, y + 0.2, 0, w - 0.4, d - 0.4, h, c => windows(c, 0.15, w - 0.55, 0.15, h - 0.15, Math.round((w - 0.4) / 0.45), Math.round(h / 0.45), C.glass));
      onFace('R', x + 0.2, y + 0.2, 0, w - 0.4, d - 0.4, h, c => { windows(c, 0.15, d - 0.55, 0.15, h - 0.15, Math.round((d - 0.4) / 0.45), Math.round(h / 0.45), C.glass); c.fillStyle = pal.primary; c.fillRect(0, 0, d, 0.14); });
      flatRoof(x + 0.2, y + 0.2, h, w - 0.4, d - 0.4, '#d7dde5');
      if (lv === 3) hvac(x + 0.6, y + 0.6, h + 0.12);
    } else {
      const h = 6;
      shadow(x + 0.3, y + 0.3, w - 0.6, d - 0.6, h, 0.2);
      box(x, y, 0, w, d, 0.8, C.wall);
      box(x + 0.4, y + 0.4, 0.8, w - 0.8, d - 0.8, h - 0.8, C.glassDark, { top: '#e8ecf1' });
      onFace('L', x + 0.4, y + 0.4, 0.8, w - 0.8, d - 0.8, h - 0.8, c => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#a9dbf3'); g.addColorStop(0.5, '#6fb1db'); g.addColorStop(1, '#4f8fbf'); c.fillStyle = g; c.fillRect(0, 0, w - 0.8, h - 0.8); c.fillStyle = 'rgba(255,255,255,.35)'; for (let v = 0.35; v < h; v += 0.35) c.fillRect(0, v, w, 0.025); for (let u = 0.4; u < w; u += 0.4) c.fillRect(u, 0, 0.02, h); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(0.3, 0); c.lineTo(1.2, 0); c.lineTo(0.2, 2.5); c.lineTo(-0.5, 2.5); c.fill(); });
      onFace('R', x + 0.4, y + 0.4, 0.8, w - 0.8, d - 0.8, h - 0.8, c => { c.fillStyle = '#5f97c3'; c.fillRect(0, 0, d, h); c.fillStyle = 'rgba(255,255,255,.25)'; for (let v = 0.35; v < h; v += 0.35) c.fillRect(0, v, d, 0.025); c.fillStyle = pal.primary; c.fillRect(0, 0, d - 0.8, 1); crest(c, (d - 0.8) / 2, 0.5, 0.38, pal); });
      onFace('L', x, y, 0, w, d, 0.8, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, w, 0.15); c.fillStyle = '#2f3a52'; c.fillRect(w / 2 - 0.4, 0.3, 0.8, 0.5); faceText(c, 'HQ', w / 2, 0.55, 0.22, '#fff'); });
      flatRoof(x + 0.4, y + 0.4, h, w - 0.8, d - 0.8, '#dfe4ea');
      at(x + w / 2, y + d / 2, h + 0.12, c => { c.beginPath(); c.arc(0, -2, 3, 0, 7); c.fillStyle = pal.primary; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.8; c.stroke(); c.fillStyle = '#fff'; c.font = '700 3px system-ui'; c.textAlign = 'center'; c.fillText('H', 0, -1); });
      const blink = !R.motion || Math.sin(R.t * 3) > 0; at(x + 0.6, y + 0.6, h + 0.12, c => { c.strokeStyle = '#888'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -14); c.stroke(); c.fillStyle = blink ? '#ff4d4d' : '#802222'; c.beginPath(); c.arc(0, -14, 1.4, 0, 7); c.fill(); });
    }
  }
};
/* identity landmarks */
B.scouting = {
  name: 'Scouting & data lab', levels: ['Video room', 'Scouting office', 'Data lab', 'Global scouting network'],
  effect: ['See 3 prospects', 'See 6 prospects', '+15% transfer value', '+30% transfer value, worldwide scouting'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o, h = 0.8 + lv * 0.35;
    shadow(x + 0.2, y + 0.2, w - 0.4, d - 0.4, h);
    box(x + 0.2, y + 0.2, 0, w - 0.4, d - 0.4, h, '#2E3A55', { top: '#e8ecf1' });
    onFace('L', x + 0.2, y + 0.2, 0, w - 0.4, d - 0.4, h, c => { for (let u = 0.2; u < w - 0.7; u += 0.5) { c.fillStyle = (Math.round(u * 2) % 3) ? '#4FC3F7' : pal.primary; c.fillRect(u, 0.2, 0.36, h - 0.4); } faceText(c, 'DATA LAB', (w - 0.4) / 2, h - 0.12, 0.16, '#fff'); });
    onFace('R', x + 0.2, y + 0.2, 0, w - 0.4, d - 0.4, h, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, d, 0.15); });
    flatRoof(x + 0.2, y + 0.2, h, w - 0.4, d - 0.4, '#d3d9e2');
    const rot = R.motion ? R.t * 0.8 : 0.6;
    at(x + w / 2, y + d / 2, h + 0.12, c => { c.strokeStyle = '#9aa3b1'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -10); c.stroke(); c.save(); c.translate(0, -12); c.scale(Math.cos(rot), 1); c.fillStyle = '#f2f4f7'; c.strokeStyle = '#9aa3b1'; c.beginPath(); c.arc(0, 0, 7, 0.2, Math.PI - 0.2); c.closePath(); c.fill(); c.stroke(); c.restore(); });
  }
};
B.dorms = {
  name: 'Academy residence', levels: ['Host families', 'Dormitory', 'Residence hall', 'Talent village'],
  effect: ['+2 youth intake', '+4 youth intake', '+6 youth intake, schooling', '+10 youth intake, international intake'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o, h = 0.8 + lv * 0.5;
    shadow(x + 0.1, y + 0.3, w - 0.2, d - 0.6, h);
    box(x + 0.1, y + 0.3, 0, w - 0.2, d - 0.6, h, '#F3EEE3');
    onFace('L', x + 0.1, y + 0.3, 0, w - 0.2, d - 0.6, h, c => { const cols = Math.round((w - 0.2) / 0.45), rows = Math.round(h / 0.45); windows(c, 0.15, w - 0.35, 0.15, h - 0.1, cols, rows, C.glass); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i += 2) { c.fillStyle = [pal.primary, '#F2C14E', '#7CC573', pal.primary][(i + j) % 4]; c.fillRect(0.15 + i * (w - 0.5) / cols, 0.15 + (j + 0.82) * (h - 0.25) / rows, (w - 0.5) / cols * 0.8, 0.05); } });
    onFace('R', x + 0.1, y + 0.3, 0, w - 0.2, d - 0.6, h, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, d, h); faceText(c, 'RESIDENCE', (d - 0.6) / 2, h / 2, 0.16, '#fff'); });
    if (lv >= 2) gable(x + 0.1, y + 0.3, h, w - 0.2, d - 0.6, 0.5, shade(pal.primary, -0.25), '#F3EEE3', 'x', 0.08); else flatRoof(x + 0.1, y + 0.3, h, w - 0.2, d - 0.6, '#ddd');
  }
};
B.community = {
  name: 'Community hub', levels: ['Volunteer hut', 'Community café', 'Community centre', 'Foundation campus'],
  effect: ['+3% fan loyalty', '+8% fan loyalty', '+15% loyalty, school visits', 'Foundation, +25% loyalty, city grants'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o;
    const bw = Math.min(w - 0.4, 1.8 + lv * 0.5), h = 0.7 + lv * 0.25;
    shadow(x + 0.2, y + 0.2, bw, 1.4, h);
    box(x + 0.2, y + 0.2, 0, bw, 1.4, h, '#D9A066');
    onFace('L', x + 0.2, y + 0.2, 0, bw, 1.4, h, c => { c.strokeStyle = 'rgba(80,40,10,.2)'; c.lineWidth = 0.03; for (let u = 0.15; u < bw; u += 0.15) { c.beginPath(); c.moveTo(u, 0); c.lineTo(u, h); c.stroke(); } c.fillStyle = C.glass; c.fillRect(0.2, 0.2, bw - 0.9, h - 0.45); c.fillStyle = '#5b3a22'; c.fillRect(bw - 0.55, h - 0.6, 0.35, 0.6); faceText(c, lv >= 3 ? 'COMMUNITY' : 'CAFÉ', (bw - 0.9) / 2 + 0.2, 0.1, 0.13, '#5b3a22'); });
    gable(x + 0.2, y + 0.2, h, bw, 1.4, 0.55, '#4F9F6A', '#D9A066', 'x');
    if (lv >= 2) { for (let i = 0; i < Math.min(lv, 3); i++) tent(x + 0.3 + i * 1.15, y + 2.2, 0.9, 0.7, ['#F2C14E', pal.primary, '#E86A50'][i], '#fff'); }
    // playground
    const px = x + w - 1.6, py = y + d - 1.6; quad(px, py, 1.4, 1.4, 0, C.sand);
    line(P3(px + 0.3, py + 0.3, 0), P3(px + 0.3, py + 0.3, 0.7), '#E86A50', 1.4); line(P3(px + 1.1, py + 0.3, 0), P3(px + 1.1, py + 0.3, 0.7), '#E86A50', 1.4); line(P3(px + 0.3, py + 0.3, 0.7), P3(px + 1.1, py + 0.3, 0.7), '#E86A50', 1.4);
    const sw = R.motion ? Math.sin(R.t * 2.4) * 0.15 : 0; line(P3(px + 0.6, py + 0.3, 0.7), P3(px + 0.6 + sw, py + 0.3, 0.25), '#555', 0.6);
    poly([P3(px + 0.3, py + 0.9, 0.5), P3(px + 0.6, py + 0.9, 0.5), P3(px + 1.2, py + 1.3, 0), P3(px + 0.9, py + 1.3, 0)], '#F2C14E', '#c99a2a', 0.5);
    if (lv >= 3) for (let i = 0; i < 3; i++) quad(x + 0.3 + i * 0.6, y + d - 1, 0.45, 0.8, 0.05, '#8B6A4A', '#6b4e33', 0.4), quad(x + 0.35 + i * 0.6, y + d - 0.95, 0.35, 0.7, 0.07, '#79BF5E');
  }
};
B.museum = {
  name: 'Hall of fame', levels: ['Trophy cabinet', 'Club museum', 'Hall of fame', 'Legends arena'],
  effect: ['+2% prestige', '+5% prestige', '+10% prestige, tours', '+18% prestige, global tours'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o, h = 0.9 + lv * 0.3;
    shadow(x + 0.2, y + 0.2, w - 0.4, d - 0.4, h);
    box(x + 0.2, y + 0.2, 0, w - 0.4, d - 0.4, 0.2, '#e8e3d6');
    box(x + 0.4, y + 0.4, 0.2, w - 0.8, d - 0.8, h - 0.2, '#F7F3EA');
    onFace('L', x + 0.4, y + 0.4, 0.2, w - 0.8, d - 0.8, h - 0.2, c => { for (let u = 0.2; u < w - 0.9; u += 0.4) { c.fillStyle = '#e3dccb'; c.fillRect(u, 0.15, 0.14, h - 0.35); } c.fillStyle = '#2f3a52'; c.fillRect((w - 0.8) / 2 - 0.25, h - 0.75, 0.5, 0.55); });
    box(x + 0.3, y + 0.3, h, w - 0.6, d - 0.6, 0.18, pal.primary);
    at(x + w / 2, y + d / 2, h + 0.18, c => { c.fillStyle = C.gold; c.beginPath(); c.moveTo(-4, -18); c.lineTo(4, -18); c.quadraticCurveTo(4, -9, 1, -8); c.lineTo(1, -4); c.lineTo(3, -2); c.lineTo(-3, -2); c.lineTo(-1, -4); c.lineTo(-1, -8); c.quadraticCurveTo(-4, -9, -4, -18); c.fill(); c.strokeStyle = C.gold; c.lineWidth = 1; c.beginPath(); c.arc(-4.5, -14, 2.4, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(4.5, -14, 2.4, -Math.PI * 0.5, Math.PI * 0.5); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-2.5, -17, 1.2, 6); });
  }
};
B.hotel = {
  name: 'Club hotel', levels: ['Guest house', 'Boutique hotel', 'Matchday hotel', 'Five-star club resort'],
  effect: ['+40 coins / day', '+120 coins / day', '+300 coins / day', '+800 coins / day, events'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o, h = 1.5 + lv * 1.0;
    shadow(x + 0.3, y + 0.3, w - 0.6, d - 0.6, h);
    box(x + 0.3, y + 0.3, 0, w - 0.6, d - 0.6, h, '#F5F0E6');
    onFace('L', x + 0.3, y + 0.3, 0, w - 0.6, d - 0.6, h, c => { windows(c, 0.15, w - 0.75, 0.3, h - 0.6, Math.round((w - 0.6) / 0.4), Math.round(h / 0.4), C.glass, null, { lit: true }); c.fillStyle = '#2f3a52'; c.fillRect(0.2, h - 0.5, w - 1, 0.5); faceText(c, 'HOTEL', (w - 0.6) / 2, h - 0.25, 0.22, C.gold); });
    onFace('R', x + 0.3, y + 0.3, 0, w - 0.6, d - 0.6, h, c => { c.fillStyle = pal.primary; c.fillRect(0, 0, 0.3, h); windows(c, 0.45, d - 0.75, 0.3, h - 0.6, Math.round((d - 0.9) / 0.4), Math.round(h / 0.4), C.glass); });
    flatRoof(x + 0.3, y + 0.3, h, w - 0.6, d - 0.6, '#dde2e8');
    quad(x + 0.7, y + 0.7, 1.2, 0.6, h + 0.12, C.water, '#fff', 0.6);
  }
};
B.indoor = {
  name: 'Indoor training hall', levels: ['Gym tent', 'Sports hall', 'Indoor pitch', 'Climate-controlled dome'],
  effect: ['Winter training', '+5% training', '+10% training', '+15% training, injury -20%'],
  draw(o) {
    const { x, y, w, d, lv, pal } = o, h = 1.2, n = 10;
    shadow(x, y, w, d, 2);
    box(x, y, 0, w, d, h, '#E9EDF2');
    onFace('L', x, y, 0, w, d, h, c => { c.fillStyle = pal.primary; c.fillRect(0, h - 0.2, w, 0.2); windows(c, 0.2, w - 0.2, 0.2, 0.7, Math.round(w / 0.6), 1, C.glass); });
    for (let i = 0; i < n; i++) { // barrel vault in strips
      const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, r = d / 2;
      const p = (a, xx) => P3(xx, y + d / 2 + Math.cos(a) * r, h + Math.sin(a) * 1.1);
      const lit = 0.25 - Math.abs(i - n * 0.4) * 0.05;
      poly([p(a0, x), p(a1, x), p(a1, x + w), p(a0, x + w)], shade('#cfe3f1', lit - 0.15), 'rgba(120,140,170,.35)', 0.4);
    }
    const pe = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; pe.push(P3(x + w, y + d / 2 + Math.cos(a) * d / 2, h + Math.sin(a) * 1.1)); } poly(pe, shade('#E9EDF2', -0.2), 'rgba(120,140,170,.5)', 0.5);
  }
};
