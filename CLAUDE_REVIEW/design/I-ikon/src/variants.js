// Football Club Inc. – ROUND 3: direction A only ("Projektørskjold"), no football anywhere.
// A3a = two floodlight heads + wide beams · A3b = beams only (light comes from the corners) · A3c = A3b with a small crown instead of the star.
// One light source logic: the two floodlights (top-left/top-right) + a key light from top-left on all metal.
'use strict';
const { f, mix, GOLD, star, crown2, svgDoc, GRAIN } = require('./lib');

const CX = 512, TOP = 300, W = 650, H = 640;

// shield outline (flatter arch, fuller belly than round 2 – a calmer, more "institution" silhouette)
function sh(ins = 0) {
  const hw = W / 2 - ins, t = TOP + ins, b = TOP + H - ins * 1.4, arch = 26 * (hw / (W / 2));
  const ys = TOP + H * 0.36;
  return `M${f(CX - hw)} ${f(t)} Q${f(CX)} ${f(t - arch * 2)} ${f(CX + hw)} ${f(t)} L${f(CX + hw)} ${f(ys)} ` +
    `C${f(CX + hw)} ${f(ys + H * 0.33)} ${f(CX + hw * 0.55)} ${f(b - H * 0.11)} ${f(CX)} ${f(b)} ` +
    `C${f(CX - hw * 0.55)} ${f(b - H * 0.11)} ${f(CX - hw)} ${f(ys + H * 0.33)} ${f(CX - hw)} ${f(ys)} Z`;
}

function defsCommon() {
  return `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#091330"/><stop offset=".55" stop-color="#14254F"/><stop offset="1" stop-color="#081028"/></linearGradient>
  <radialGradient id="skyGlow" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="#2C4C92" stop-opacity=".55"/><stop offset="1" stop-color="#2C4C92" stop-opacity="0"/></radialGradient>
  <radialGradient id="turfGlow" cx=".5" cy="1" r=".6"><stop offset="0" stop-color="#2FAE5E" stop-opacity=".35"/><stop offset="1" stop-color="#2FAE5E" stop-opacity="0"/></radialGradient>
  <!-- gold rim: one key light from top-left -> diagonal gradient with a single specular band -->
  <linearGradient id="rimG" gradientUnits="userSpaceOnUse" x1="200" y1="260" x2="830" y2="960">
    <stop offset="0" stop-color="#FFF4C8"/><stop offset=".12" stop-color="#FFE07A"/><stop offset=".3" stop-color="#F4C430"/>
    <stop offset=".52" stop-color="#D9A514"/><stop offset=".62" stop-color="#F2CC4E"/><stop offset=".7" stop-color="#C08C0C"/><stop offset="1" stop-color="#7A5602"/></linearGradient>
  <linearGradient id="rimIn" gradientUnits="userSpaceOnUse" x1="200" y1="260" x2="830" y2="960">
    <stop offset="0" stop-color="#6E4E02"/><stop offset=".55" stop-color="#A97A06"/><stop offset="1" stop-color="#FFE48A"/></linearGradient>
  <linearGradient id="beamL" gradientUnits="userSpaceOnUse" x1="180" y1="150" x2="620" y2="720"><stop offset="0" stop-color="#FFF6DC" stop-opacity=".85"/><stop offset=".5" stop-color="#FFEBB8" stop-opacity=".3"/><stop offset="1" stop-color="#FFEBB8" stop-opacity="0"/></linearGradient>
  <linearGradient id="beamR" gradientUnits="userSpaceOnUse" x1="844" y1="150" x2="404" y2="720"><stop offset="0" stop-color="#FFF6DC" stop-opacity=".85"/><stop offset=".5" stop-color="#FFEBB8" stop-opacity=".3"/><stop offset="1" stop-color="#FFEBB8" stop-opacity="0"/></linearGradient>
  <radialGradient id="bloom" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset=".25" stop-color="#FFF4D2" stop-opacity=".55"/><stop offset="1" stop-color="#FFF4D2" stop-opacity="0"/></radialGradient>
  <radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F4FFE6" stop-opacity=".34"/><stop offset=".6" stop-color="#E6FFD2" stop-opacity=".12"/><stop offset="1" stop-color="#E6FFD2" stop-opacity="0"/></radialGradient>
  <radialGradient id="pitchFall" cx=".5" cy=".42" r=".62"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#03140A" stop-opacity=".62"/></radialGradient>
  <linearGradient id="pitchFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#021008" stop-opacity=".55"/><stop offset=".35" stop-color="#021008" stop-opacity="0"/></linearGradient>
  <linearGradient id="rimHi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="lampF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0B0"/><stop offset=".3" stop-color="#F4C430"/><stop offset=".7" stop-color="#C08C0C"/><stop offset="1" stop-color="#7A5602"/></linearGradient>
  <clipPath id="inC"><path d="${sh(44)}"/></clipPath>
  <filter id="b3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="mono" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="gamma" exponent=".85" amplitude="1.06"/><feFuncG type="gamma" exponent=".85" amplitude="1.06"/><feFuncB type="gamma" exponent=".85" amplitude="1.06"/></feComponentTransfer></filter>`;
}

// wide beam polygons: axis from source s toward target t, near half-width n, far half-width w
function beam(s, t, n, w) {
  const dx = t[0] - s[0], dy = t[1] - s[1], l = Math.hypot(dx, dy), px = -dy / l, py = dx / l;
  return `M${f(s[0] + px * n)} ${f(s[1] + py * n)} L${f(t[0] + px * w)} ${f(t[1] + py * w)} L${f(t[0] - px * w)} ${f(t[1] - py * w)} L${f(s[0] - px * n)} ${f(s[1] - py * n)}Z`;
}

function pitch() {
  // mowing stripes converging to a far vanishing point (gentle perspective, seen from the stand)
  const vp = [512, -900], n = 14; let s = '';
  for (let i = 0; i < n; i++) {
    const xa = -700 + i * (2424 / n), xb = xa + 2424 / n;
    s += `<path d="M${vp[0]} ${vp[1]} L${f(xa)} 1000 L${f(xb)} 1000Z" fill="${i % 2 ? '#24A055' : '#17783E'}"/>`;
  }
  // faint cross-mowing (checker) for richness at 1024 – invisible when small
  let x = ''; for (let y = 330, k = 0; y < 960; k++) { const hgt = 46 + k * 7; if (k % 2) x += `<rect x="150" y="${y}" width="724" height="${hgt}" fill="#fff" opacity=".035"/>`; y += hgt; }
  const lines = `<g fill="none" stroke="#F8F6EC" stroke-width="11" stroke-linecap="round">
      <path d="M170 596 L854 596"/><ellipse cx="${CX}" cy="596" rx="134" ry="84"/></g>
    <circle cx="${CX}" cy="596" r="13" fill="#F8F6EC"/>`;
  return `<rect x="150" y="250" width="724" height="760" fill="#1A8243"/>${s}${x}
    <rect x="150" y="250" width="724" height="760" fill="url(#pitchFar)"/>
    <ellipse cx="${CX}" cy="610" rx="330" ry="300" fill="url(#pool)" style="mix-blend-mode:screen"/>
    ${lines}
    <rect x="150" y="250" width="724" height="760" fill="url(#pitchFall)"/>`;
}

function rim() {
  return `
  <path d="${sh(-4)}" fill="#3A2900" opacity=".9"/>
  <path d="${sh()}" fill="url(#rimG)"/>
  <path d="${sh(2)}" fill="none" stroke="url(#rimHi)" stroke-width="5"/>
  <path d="${sh(20)}" fill="none" stroke="#7A5602" stroke-width="3" opacity=".55"/>
  <path d="${sh(23)}" fill="none" stroke="#FFF1B8" stroke-width="2" opacity=".55"/>
  <path d="${sh(36)}" fill="url(#rimIn)"/>`;
}

// one simple, bold floodlight head: gold frame, 2 x 2 large lenses, short dark mast going out of frame
function lampHead(x, y, rot, mastTo) {
  return `<path d="M${x - 8} ${y} L${mastTo[0] - 14} ${mastTo[1]} L${mastTo[0] + 14} ${mastTo[1]} L${x + 8} ${y}Z" fill="#050916"/>
  <path d="M${x + 6} ${y} L${mastTo[0] + 12} ${mastTo[1]}" stroke="#5A78C4" stroke-width="3" opacity=".55"/>
  <g transform="rotate(${rot} ${x} ${y})">
    <rect x="${x - 108}" y="${y - 70}" width="216" height="140" rx="26" fill="url(#lampF)"/>
    <rect x="${x - 96}" y="${y - 58}" width="192" height="116" rx="17" fill="#060B1A"/>
    ${[-1, 1].map((i) => [-1, 1].map((j) => `<circle cx="${x + i * 47}" cy="${y + j * 29}" r="25" fill="#FFF9E8"/><circle cx="${x + i * 47 - 6}" cy="${y + j * 29 - 6}" r="9" fill="#fff"/>`).join('')).join('')}
  </g>`;
}


// ---------- ROUND 4: bold crown for small sizes (n = 3 or 5 points, deep gaps, strong band, dark outline, no tiny jewels) ----------
function crown3(cx, base, w, h, n) {
  const x0 = cx - w / 2, x1 = cx + w / 2, bandH = h * 0.24, c = w * 0.035;
  const bt = (x) => base - bandH + c * (1 - ((x - cx) / (w / 2)) ** 2); // band top, arcs down in the middle
  const hs = n === 3 ? [0.84, 1.0, 0.84] : [0.8, 0.9, 1.0, 0.9, 0.8];
  const flare = w * 0.05;
  const tips = hs.map((k, i) => [n === 1 ? cx : x0 - flare + (w + 2 * flare) * i / (n - 1), base - h * k]);
  const vDepth = (base - bandH) - (n === 3 ? h * 0.13 : h * 0.15); // valley height: deep, clear V-gaps
  const vals = tips.slice(0, -1).map((t, i) => { const x = (t[0] + tips[i + 1][0]) / 2; return [x, vDepth + c * (1 - ((x - cx) / (w / 2)) ** 2)]; });
  let body = `M${f(x0 + w * 0.02)} ${f(bt(x0) + 4)} L${f(tips[0][0])} ${f(tips[0][1])}`;
  vals.forEach((v, i) => { body += ` L${f(v[0])} ${f(v[1])} L${f(tips[i + 1][0])} ${f(tips[i + 1][1])}`; });
  body += ` L${f(x1 - w * 0.02)} ${f(bt(x1) + 4)} Z`;
  const band = `M${f(x0)} ${f(bt(x0))} Q${f(cx)} ${f(bt(cx) + c)} ${f(x1)} ${f(bt(x1))} L${f(x1)} ${f(bt(x1) + bandH)} Q${f(cx)} ${f(bt(cx) + c + bandH)} ${f(x0)} ${f(bt(x0) + bandH)} Z`;
  // right-hand facet of each point darker (key light top-left)
  const facets = tips.map((t, i) => {
    const r = i < vals.length ? vals[i] : [x1 - w * 0.02, bt(x1) + 4]; const tb = Math.min(Math.max(t[0], x0 + 2), x1 - 2);
    return `<path d="M${f(t[0])} ${f(t[1])} L${f(r[0])} ${f(r[1])} L${f(r[0])} ${f(bt(r[0]) + 4)} L${f(tb)} ${f(bt(tb) + 4)}Z" fill="#5C3F00" opacity=".30"/>` +
      `<path d="M${f(t[0])} ${f(t[1] + 14)} L${f(Math.min(Math.max(t[0], x0 + 16), x1 - 16))} ${f(bt(t[0]))}" stroke="#FFF6D2" stroke-width="4" opacity=".65"/>`;
  }).join('');
  const fr = n === 3 ? w * 0.085 : w * 0.068;
  const fin = tips.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(fr)}" fill="url(#c3fin)"/>`).join('');
  const finO = tips.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(fr)}"/>`).join('');
  const groove = `M${f(x0 + 14)} ${f(bt(x0) + bandH * 0.5)} Q${f(cx)} ${f(bt(cx) + c + bandH * 0.5)} ${f(x1 - 14)} ${f(bt(x1) + bandH * 0.5)}`;
  const hi = `M${f(x0 + 12)} ${f(bt(x0) + bandH * 0.18)} Q${f(cx)} ${f(bt(cx) + c + bandH * 0.18)} ${f(x1 - 12)} ${f(bt(x1) + bandH * 0.18)}`;
  const defs = `
  <linearGradient id="c3body" gradientUnits="userSpaceOnUse" x1="${x0}" y1="${base - h}" x2="${x1}" y2="${base}"><stop offset="0" stop-color="#FFF3C2"/><stop offset=".3" stop-color="#FFD54A"/><stop offset=".65" stop-color="#E0A812"/><stop offset="1" stop-color="#A27206"/></linearGradient>
  <linearGradient id="c3band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFEFA8"/><stop offset=".4" stop-color="#F4C430"/><stop offset="1" stop-color="#9E6E04"/></linearGradient>
  <radialGradient id="c3fin" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FFFDF0"/><stop offset=".3" stop-color="#FFE07A"/><stop offset=".75" stop-color="#D19C10"/><stop offset="1" stop-color="#7A5602"/></radialGradient>`;
  const OUT = '#241800';
  const svg = `
  <g opacity=".6" filter="url(#b14)" transform="translate(0 18)"><path d="${body}"/><path d="${band}"/>${finO}</g>
  <g fill="${OUT}" stroke="${OUT}" stroke-width="16" stroke-linejoin="round"><path d="${body}"/><path d="${band}"/>${finO}</g>
  <path d="${body}" fill="url(#c3body)"/>${facets}
  <path d="${band}" fill="url(#c3band)"/>
  <path d="${groove}" fill="none" stroke="#7A5602" stroke-width="5" opacity=".55"/>
  <path d="${hi}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>
  ${fin}`;
  return { defs, svg };
}

function topMark(kind) {
  if (kind === 'crown3') return crown3(CX, 352, 320, 250, 3);
  if (kind === 'crown5') return crown3(CX, 352, 340, 250, 5);
  if (kind === 'crown') {
    const C = crown2('cr', CX, 338, 300, 196);
    return { defs: C.defs, svg: `<g filter="url(#dropS)">${C.svg}</g>` };
  }
  const ST = star(CX, 302, 128, 54);
  return { defs: '', svg: `
  <path d="${ST.outline}" fill="#000" opacity=".5" filter="url(#b14)" transform="translate(0 14)"/>
  <path d="${ST.outline}" fill="#3A2900" stroke="#3A2900" stroke-width="12" stroke-linejoin="round"/>
  ${ST.facets}
  <path d="${ST.outline}" fill="none" stroke="#FFF6D2" stroke-width="2.5" stroke-linejoin="round" opacity=".55"/>` };
}

/** kind: 'masts' | 'beams'; mark: 'star' | 'crown'; mode: 'default' | 'dark' | 'tinted' */
function A3({ kind = 'masts', mark = 'star', mode = 'default' } = {}) {
  const M = topMark(mark);
  const masts = kind === 'masts';
  const sL = masts ? [196, 176] : [-30, -30], sR = [1024 - sL[0], sL[1]];
  const tL = [600, 720], tR = [424, 720];
  const nw = masts ? 70 : 60, fw = masts ? 230 : 250;
  const beams = (op, blur) => `<g style="mix-blend-mode:screen" opacity="${op}">
    <g ${blur ? `filter="url(#${blur})"` : ''} opacity=".75"><path d="${beam(sL, tL, nw, fw)}" fill="url(#beamL)"/><path d="${beam(sR, tR, nw, fw)}" fill="url(#beamR)"/></g>
    <g filter="url(#b6)" opacity=".7"><path d="${beam(sL, tL, nw * 0.45, fw * 0.4)}" fill="url(#beamL)"/><path d="${beam(sR, tR, nw * 0.45, fw * 0.4)}" fill="url(#beamR)"/></g></g>`;
  const bg = mode === 'default' ? `
  <rect width="1024" height="1024" fill="url(#sky)"/>
  <rect width="1024" height="1024" fill="url(#skyGlow)"/>
  <rect y="620" width="1024" height="404" fill="url(#turfGlow)"/>
  <g fill="#fff">${[[330, 92, 2.2], [702, 70, 1.8], [470, 40, 1.5], [880, 420, 1.6], [128, 470, 1.8], [610, 150, 1.3], [380, 190, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity=".55"/>`).join('')}</g>`
    : mode === 'tinted' ? '<rect width="1024" height="1024" fill="#000"/>' : '';
  const sources = masts
    ? `<circle cx="${sL[0]}" cy="${sL[1]}" r="190" fill="url(#bloom)"/><circle cx="${sR[0]}" cy="${sR[1]}" r="190" fill="url(#bloom)"/>
       ${lampHead(sL[0], sL[1], 37, [-40, 1024])}${lampHead(sR[0], sR[1], -37, [1064, 1024])}`
    : `<circle cx="${sL[0] + 40}" cy="${sL[1] + 40}" r="300" fill="url(#bloom)"/><circle cx="${sR[0] - 40}" cy="${sR[1] + 40}" r="300" fill="url(#bloom)"/>`;
  const art = `
  ${beams(mode === 'dark' ? 0.8 : 1, 'b14')}
  ${sources}
  <path d="${sh()}" fill="#000" opacity=".55" filter="url(#b30)" transform="translate(0 26)"/>
  ${rim()}
  <g clip-path="url(#inC)">${pitch()}
    <path d="${sh(44)}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="34" filter="url(#b14)" transform="translate(6 10)"/></g>
  ${beams(0.16)}
  ${M.svg}`;
  const body = mode === 'tinted' ? `${bg}<g filter="url(#mono)">${art}</g>` : `${bg}${art}${mode === 'default' ? GRAIN : ''}`;
  return svgDoc(body, defsCommon() + M.defs);
}

module.exports = {
  'A3a-to-master': () => A3({ kind: 'masts' }),
  'A3b-kun-straaler': () => A3({ kind: 'beams' }),
  'A3c-krone': () => A3({ kind: 'beams', mark: 'crown' }),
  'A3b-kun-straaler-dark': () => A3({ kind: 'beams', mode: 'dark' }),
  'A3b-kun-straaler-tinted': () => A3({ kind: 'beams', mode: 'tinted' }),
  'A3c2-krone-3takker': () => A3({ kind: 'beams', mark: 'crown3' }),
  'A3c2-krone-5takker': () => A3({ kind: 'beams', mark: 'crown5' }),
  'A3c2-krone-3takker-dark': () => A3({ kind: 'beams', mark: 'crown3', mode: 'dark' }),
  'A3c2-krone-3takker-tinted': () => A3({ kind: 'beams', mark: 'crown3', mode: 'tinted' }),
};
Object.defineProperty(module.exports, 'A3', { value: A3, enumerable: false });
