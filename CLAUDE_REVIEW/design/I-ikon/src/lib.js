// Football Club Inc. – icon toolkit (hand-authored SVG helpers). Original work.
// Light source for every concept: top-left, slightly in front (L below).
'use strict';
const f = (n) => +n.toFixed(2);
const L = norm([-0.45, 0.62, 0.64]); // x right, y up, z toward viewer

function norm(v) { const l = Math.hypot(...v); return v.map((x) => x / l); }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function hex2rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); }
function rgb2hex(c) { return '#' + c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A.map((x, i) => x + (B[i] - x) * t)); }
function shade(c, k) { return k >= 1 ? mix(c, '#ffffff', Math.min(1, k - 1)) : mix('#000000', c, k); }

// ---------- metallic gold ----------
const GOLD = { hi: '#FFF6D2', l1: '#FFE58A', mid: '#F4C430', d1: '#D9A514', d2: '#A97A06', d3: '#6E4E02' };
function goldLinear(id, x1 = 0, y1 = 0, x2 = 0, y2 = 1, units = '') {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${units}>
  <stop offset="0" stop-color="${GOLD.hi}"/><stop offset=".16" stop-color="${GOLD.l1}"/><stop offset=".38" stop-color="${GOLD.mid}"/>
  <stop offset=".55" stop-color="${GOLD.d2}"/><stop offset=".64" stop-color="${GOLD.d1}"/><stop offset=".8" stop-color="${GOLD.l1}"/>
  <stop offset="1" stop-color="${GOLD.d2}"/></linearGradient>`;
}

// ---------- shield (heater shape, arched top) ----------
function shield(cx, top, w, h, ins = 0) {
  const hw = w / 2 - ins, t = top + ins, b = top + h - ins * 1.35;
  const arch = (w * 0.055) * (hw / (w / 2));
  const ys = top + h * 0.40;
  return `M${f(cx - hw)} ${f(t)} Q${f(cx)} ${f(t - arch * 2)} ${f(cx + hw)} ${f(t)} L${f(cx + hw)} ${f(ys)} ` +
    `C${f(cx + hw)} ${f(ys + h * 0.30)} ${f(cx + hw * 0.52)} ${f(b - h * 0.10)} ${f(cx)} ${f(b)} ` +
    `C${f(cx - hw * 0.52)} ${f(b - h * 0.10)} ${f(cx - hw)} ${f(ys + h * 0.30)} ${f(cx - hw)} ${f(ys)} Z`;
}

// ---------- faceted 5-point star (bevelled metal) ----------
function star(cx, cy, R, r, rot = -90, dark = GOLD.d3, light = GOLD.hi, opts = {}) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (rot + i * 36) * Math.PI / 180, rr = i % 2 ? r : R;
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  const lx = -0.6, ly = -0.8; // 2D light dir (screen, y down)
  let s = '';
  for (let i = 0; i < 10; i++) {
    const p = pts[i], q = pts[(i + 1) % 10];
    const mx = (p[0] + q[0]) / 2 - cx, my = (p[1] + q[1]) / 2 - cy;
    // facet normal ~ perpendicular to edge pointing outward
    let nx = q[1] - p[1], ny = -(q[0] - p[0]);
    if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
    const nl = Math.hypot(nx, ny); const d = (nx * lx + ny * ly) / nl; // -1..1
    const t = 0.5 + 0.5 * d;
    const col = t > 0.5 ? mix(GOLD.mid, light, (t - 0.5) * 2) : mix(dark, GOLD.mid, t * 2);
    s += `<path d="M${f(cx)} ${f(cy)} L${f(p[0])} ${f(p[1])} L${f(q[0])} ${f(q[1])} Z" fill="${opts.flat || col}" stroke="${opts.flat || col}" stroke-width="0.6" stroke-linejoin="round"/>`;
  }
  const outline = 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L') + ' Z';
  return { facets: s, outline };
}

// ---------- 3D football: true truncated icosahedron projected on a sphere ----------
const phi = (1 + Math.sqrt(5)) / 2;
function cyc([a, b, c]) { return [[a, b, c], [b, c, a], [c, a, b]]; }
function signs(v) { let out = [[]]; for (const x of v) { const n = []; for (const o of out) { n.push([...o, x]); if (x !== 0) n.push([...o, -x]); } out = n; } return out; }
const TI = (() => {
  const V = [];
  for (const base of [[0, 1, 3 * phi], [1, 2 + phi, 2 * phi], [phi, 2, phi ** 3]]) for (const p of cyc(base)) for (const s of signs(p)) V.push(norm(s));
  const pc = [], hc = [];
  for (const p of cyc([0, 1, phi])) for (const s of signs(p)) pc.push(norm(s));
  for (const s of signs([1, 1, 1])) hc.push(norm(s));
  for (const p of cyc([0, 1 / phi, phi])) for (const s of signs(p)) hc.push(norm(s));
  const face = (c, n, kind) => {
    const vs = V.map((v) => [dot(v, c), v]).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
    const u = norm(cross(c, Math.abs(c[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(c, u);
    vs.sort((a, b) => Math.atan2(dot(a, w), dot(a, u)) - Math.atan2(dot(b, w), dot(b, u)));
    return { c, vs, kind };
  };
  return [...pc.map((c) => face(c, 5, 'p')), ...hc.map((c) => face(c, 6, 'h'))];
})();
function rotM(axis, deg) {
  const a = deg * Math.PI / 180, [x, y, z] = norm(axis), c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
}
function mul(M, v) { return [dot(M[0], v), dot(M[1], v), dot(M[2], v)]; }
function mm(A, B) { return A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])); }

/** ball(cx, cy, R, opts) – returns {defs, body} SVG strings. */
function ball(id, cx, cy, R, o = {}) {
  const pent = o.pent || '#16223F', hexc = o.hex || '#FBF8EE', seam = o.seam || '#0A1122';
  const rim = o.rim || '#7FA6FF';
  // orient: a pentagon facing the viewer, then tilt
  const c0 = norm([0, 1, phi]);
  const ax = cross(c0, [0, 0, 1]); const ang = Math.acos(dot(c0, [0, 0, 1])) * 180 / Math.PI;
  let M = rotM(ax, ang);
  M = mm(rotM([0, 0, 1], o.spin ?? 8), M);
  M = mm(rotM([1, 0, 0], o.tiltX ?? -16), M);
  M = mm(rotM([0, 1, 0], o.tiltY ?? 14), M);
  const P = (v) => [cx + R * v[0], cy - R * v[1]];
  let faces = '';
  const inset = o.inset ?? 0.07;
  for (const F of TI) {
    const c = mul(M, F.c); if (c[2] < -0.45) continue;
    const vs = F.vs.map((v) => mul(M, v));
    const raw = [];
    for (let i = 0; i < vs.length; i++) {
      const a = vs[i], b = vs[(i + 1) % vs.length];
      for (let k = 0; k < 12; k++) { const t = k / 12; let p = norm(a.map((x, j) => x + (b[j] - x) * t)); p = norm(p.map((x, j) => x + (c[j] - x) * inset)); raw.push(p); }
    }
    // clip against the visible hemisphere (z >= 0); crossing points land on the silhouette
    let pts = [];
    for (let i = 0; i < raw.length; i++) {
      const a = raw[i], b = raw[(i + 1) % raw.length];
      if (a[2] >= 0) pts.push(a);
      if ((a[2] >= 0) !== (b[2] >= 0)) {
        const t = a[2] / (a[2] - b[2]); const p = a.map((x, j) => x + (b[j] - x) * t); const l = Math.hypot(p[0], p[1]);
        pts.push([p[0] / l, p[1] / l, 0, a[2] >= 0 ? 'exit' : 'entry']);
      }
    }
    if (pts.length < 3) continue;
    // replace straight chords between an exit and the next entry with an arc along the silhouette
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]; out.push(p);
      if (p[3] === 'exit') {
        const q = pts[(i + 1) % pts.length];
        let a0 = Math.atan2(p[1], p[0]), a1 = Math.atan2(q[1], q[0]), da = a1 - a0;
        while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        for (let k = 1; k < 16; k++) { const a = a0 + da * k / 16; out.push([Math.cos(a), Math.sin(a), 0]); }
      }
    }
    pts = out;
    const d = Math.max(0, dot(c, L));
    const k = F.kind === 'p' ? 0.75 + 0.55 * d : 0.74 + 0.34 * d;
    const col = shade(F.kind === 'p' ? pent : hexc, Math.min(k, F.kind === 'p' ? 1.25 : 1.0));
    faces += `<path d="M${pts.map((p) => P(p).map(f).join(' ')).join(' L')} Z" fill="${col}" stroke="${col}" stroke-width="${f(R * 0.006)}" stroke-linejoin="round"/>`;
  }
  const defs = `
  <clipPath id="${id}c"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>
  <radialGradient id="${id}sh" cx="${cx - R * 0.38}" cy="${cy - R * 0.42}" r="${R * 1.55}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".42" stop-color="#000" stop-opacity="0"/>
    <stop offset=".78" stop-color="#050A18" stop-opacity=".42"/><stop offset="1" stop-color="#050A18" stop-opacity=".78"/></radialGradient>
  <radialGradient id="${id}rim" cx="${cx - R * 0.10}" cy="${cy - R * 0.14}" r="${R * 1.12}" gradientUnits="userSpaceOnUse">
    <stop offset=".88" stop-color="${rim}" stop-opacity="0"/><stop offset=".975" stop-color="${rim}" stop-opacity="${o.rimOp ?? 0.3}"/><stop offset="1" stop-color="${rim}" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}sp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
  const body = `<g clip-path="url(#${id}c)">
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="${seam}"/>${faces}
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#${id}sh)"/>
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#${id}rim)"/>
    <ellipse cx="${f(cx - R * 0.36)}" cy="${f(cy - R * 0.44)}" rx="${f(R * 0.34)}" ry="${f(R * 0.2)}" transform="rotate(-38 ${f(cx - R * 0.36)} ${f(cy - R * 0.44)})" fill="url(#${id}sp)"/>
  </g>`;
  return { defs, body };
}

// ---------- crown (5 points, pearls, gem band) ----------
function crown(id, cx, base, w, h, o = {}) {
  const x0 = cx - w / 2, x1 = cx + w / 2, bandH = h * 0.27, bt = base - bandH; // band top
  const tipY = base - h, sideTipY = base - h * 0.78, valY = bt - h * 0.30;
  const body = `M${f(x0 + w * 0.04)} ${f(bt)} L${f(x0 - w * 0.06)} ${f(sideTipY)} L${f(cx - w * 0.235)} ${f(valY)} L${f(cx)} ${f(tipY)} ` +
    `L${f(cx + w * 0.235)} ${f(valY)} L${f(x1 + w * 0.06)} ${f(sideTipY)} L${f(x1 - w * 0.04)} ${f(bt)} Z`;
  const pr = w * 0.052;
  const pearls = [[x0 - w * 0.06, sideTipY], [cx, tipY], [x1 + w * 0.06, sideTipY]];
  const defs = `${goldLinear(id + 'g', 0, 0, 0.35, 1)}
  <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GOLD.l1}"/><stop offset=".45" stop-color="${GOLD.mid}"/><stop offset="1" stop-color="${GOLD.d2}"/></linearGradient>
  <radialGradient id="${id}p" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#F3EEDD"/><stop offset="1" stop-color="#9C927A"/></radialGradient>
  <radialGradient id="${id}gem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${o.gemHi || '#9DB6FF'}"/><stop offset=".5" stop-color="${o.gem || '#24407E'}"/><stop offset="1" stop-color="#0B1430"/></radialGradient>`;
  // facet lines on the body (centre ridge lines to valleys) for a pressed-metal look
  const ridge = `<path d="M${f(cx)} ${f(tipY + pr)} L${f(cx)} ${f(bt)} M${f(x0 - w * 0.03)} ${f(sideTipY + pr)} L${f(x0 + w * 0.12)} ${f(bt)} M${f(x1 + w * 0.03)} ${f(sideTipY + pr)} L${f(x1 - w * 0.12)} ${f(bt)}" stroke="${GOLD.hi}" stroke-opacity=".55" stroke-width="${f(w * 0.008)}" fill="none"/>`;
  const gems = [-0.3, 0, 0.3].map((k, i) => {
    const gx = cx + k * w, gy = base - bandH / 2, gr = bandH * (i === 1 ? 0.33 : 0.27);
    return `<path d="M${f(gx)} ${f(gy - gr)} L${f(gx + gr)} ${f(gy)} L${f(gx)} ${f(gy + gr)} L${f(gx - gr)} ${f(gy)} Z" fill="url(#${id}gem)" stroke="${GOLD.d3}" stroke-width="${f(w * 0.006)}"/>`;
  }).join('');
  const svg = `<g>
    <path d="${body}" fill="url(#${id}g)" stroke="${GOLD.d3}" stroke-width="${f(w * 0.012)}" stroke-linejoin="round"/>${ridge}
    <rect x="${f(x0)}" y="${f(bt)}" width="${f(w)}" height="${f(bandH)}" rx="${f(bandH * 0.22)}" fill="url(#${id}b)" stroke="${GOLD.d3}" stroke-width="${f(w * 0.012)}"/>
    <rect x="${f(x0 + w * 0.02)}" y="${f(bt + bandH * 0.1)}" width="${f(w * 0.96)}" height="${f(bandH * 0.16)}" rx="${f(bandH * 0.08)}" fill="${GOLD.hi}" opacity=".55"/>
    ${gems}
    ${pearls.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(pr)}" fill="url(#${id}p)" stroke="${GOLD.d3}" stroke-width="${f(w * 0.008)}"/>`).join('')}
  </g>`;
  return { defs, svg };
}

// ---------- crown v2 (round 2): curved band, faceted points, gold finials ----------
function crown2(id, cx, base, w, h, o = {}) {
  const x0 = cx - w / 2, x1 = cx + w / 2, bandH = h * 0.2, c = w * 0.045;
  const bandTop = (x) => base - bandH + c * (1 - ((x - cx) / (w / 2)) ** 2); // arcs down in the middle (seen from slightly above)
  const tipsK = [-1.04, -0.52, 0, 0.52, 1.04], tipsH = [0.74, 0.86, 1.0, 0.86, 0.74];
  const tips = tipsK.map((k, i) => [cx + k * w / 2, base - h * tipsH[i]]);
  const valY = base - bandH - h * 0.17;
  const vals = [-0.78, -0.26, 0.26, 0.78].map((k) => [cx + k * w / 2, valY + Math.abs(k) * h * 0.06]);
  let d = `M${f(x0)} ${f(bandTop(x0))} L${f(tips[0][0])} ${f(tips[0][1])}`;
  for (let i = 0; i < 4; i++) {
    const v = vals[i], t = tips[i + 1];
    d += ` Q${f((tips[i][0] + v[0]) / 2 + 6)} ${f(v[1] - 10)} ${f(v[0])} ${f(v[1])} Q${f((v[0] + t[0]) / 2 - 6)} ${f(v[1] - 10)} ${f(t[0])} ${f(t[1])}`;
  }
  d += ` L${f(x1)} ${f(bandTop(x1))} Q${f(cx)} ${f(bandTop(cx) + c)} ${f(x0)} ${f(bandTop(x0))} Z`;
  // shaded right-hand facet of each point (light from top-left)
  const shadeF = tips.map((t, i) => {
    const vr = i < 4 ? vals[i] : [x1, bandTop(x1)];
    const bx = t[0], b2 = vr[0];
    return `<path d="M${f(t[0])} ${f(t[1])} L${f(vr[0])} ${f(vr[1])} L${f(b2)} ${f(bandTop(b2) + 2)} L${f(bx)} ${f(bandTop(bx) + 2)} Z" fill="${GOLD.d3}" opacity=".26"/>` +
      `<path d="M${f(t[0])} ${f(t[1] + 8)} L${f(t[0])} ${f(bandTop(t[0]))}" stroke="${GOLD.hi}" stroke-width="${f(w * 0.007)}" opacity=".7"/>`;
  }).join('');
  const bandPath = `M${f(x0)} ${f(bandTop(x0))} Q${f(cx)} ${f(bandTop(cx) + c)} ${f(x1)} ${f(bandTop(x1))} L${f(x1)} ${f(bandTop(x1) + bandH)} Q${f(cx)} ${f(bandTop(cx) + c + bandH)} ${f(x0)} ${f(bandTop(x0) + bandH)} Z`;
  const hiLine = `M${f(x0 + 10)} ${f(bandTop(x0) + bandH * 0.22)} Q${f(cx)} ${f(bandTop(cx) + c + bandH * 0.22)} ${f(x1 - 10)} ${f(bandTop(x1) + bandH * 0.22)}`;
  const fr = w * 0.05;
  const gemCol = o.gems || ['#1F4FA8', '#1FA05A', '#1F4FA8'];
  const gems = [-0.42, 0, 0.42].map((k, i) => {
    const gx = cx + k * w / 2, gy = bandTop(gx) + bandH * 0.52, gr = bandH * (i === 1 ? 0.36 : 0.26);
    return `<ellipse cx="${f(gx)}" cy="${f(gy)}" rx="${f(gr * (i === 1 ? 1.25 : 1))}" ry="${f(gr)}" fill="${GOLD.d3}"/>` +
      `<ellipse cx="${f(gx)}" cy="${f(gy)}" rx="${f(gr * (i === 1 ? 1.25 : 1) - 3)}" ry="${f(gr - 3)}" fill="url(#${id}gem${i})"/>` +
      `<ellipse cx="${f(gx - gr * 0.3)}" cy="${f(gy - gr * 0.35)}" rx="${f(gr * 0.32)}" ry="${f(gr * 0.2)}" fill="#fff" opacity=".85"/>`;
  }).join('');
  const defs = `${goldLinear(id + 'g', 0, 0, 0.3, 1)}
  <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GOLD.hi}"/><stop offset=".3" stop-color="${GOLD.l1}"/><stop offset=".6" stop-color="${GOLD.mid}"/><stop offset="1" stop-color="${GOLD.d2}"/></linearGradient>
  <radialGradient id="${id}f" cx=".34" cy=".3" r=".75"><stop offset="0" stop-color="#FFFDF0"/><stop offset=".3" stop-color="${GOLD.l1}"/><stop offset=".7" stop-color="${GOLD.d1}"/><stop offset="1" stop-color="${GOLD.d3}"/></radialGradient>
  ${gemCol.map((g, i) => `<radialGradient id="${id}gem${i}" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="${mix(g, '#ffffff', 0.55)}"/><stop offset=".5" stop-color="${g}"/><stop offset="1" stop-color="${mix(g, '#000000', 0.6)}"/></radialGradient>`).join('')}`;
  const svg = `<g>
    <path d="${d}" fill="url(#${id}g)" stroke="${GOLD.d3}" stroke-width="${f(w * 0.012)}" stroke-linejoin="round"/>
    ${shadeF}
    <path d="${bandPath}" fill="url(#${id}b)" stroke="${GOLD.d3}" stroke-width="${f(w * 0.012)}" stroke-linejoin="round"/>
    <path d="${hiLine}" fill="none" stroke="#fff" stroke-width="${f(w * 0.01)}" stroke-linecap="round" opacity=".6"/>
    ${gems}
    ${tips.map(([x, y], i) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(fr * (i === 2 ? 1.2 : 1))}" fill="url(#${id}f)" stroke="${GOLD.d3}" stroke-width="${f(w * 0.008)}"/>`).join('')}
  </g>`;
  return { defs, svg };
}

// ---------- shared filters ----------
const FILTERS = `
  <filter id="drop" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="22" stdDeviation="22" flood-color="#02060F" flood-opacity=".6"/></filter>
  <filter id="dropS" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#02060F" flood-opacity=".55"/></filter>
  <filter id="b6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="b14" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="b30" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="30"/></filter>
  <filter id="b60" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="60"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;

function svgDoc(inner, defs) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<defs>${FILTERS}${defs}</defs>
${inner}
</svg>\n`;
}
// subtle film grain (premium texture at large sizes, invisible when small)
const GRAIN = `<rect width="1024" height="1024" fill="#fff" filter="url(#grain)" opacity=".035"/>`;

module.exports = { f, mix, shade, GOLD, goldLinear, shield, star, ball, crown, crown2, svgDoc, GRAIN };
