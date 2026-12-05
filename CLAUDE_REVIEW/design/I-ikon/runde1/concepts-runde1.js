// ROUND 1 SOURCE (frozen record). Rendered outputs are in runde1/svg + runde1/png. lib.js has since been refined for round 2.
// Football Club Inc. – app-icon concepts (round 1). 1024 x 1024 full-bleed, no own frame.
'use strict';
const { f, mix, GOLD, goldLinear, shield, star, ball, crown, svgDoc, GRAIN } = require('../src/lib');

const NAVY_BG = (id = 'bg', cy = '40%') => `<radialGradient id="${id}" cx="50%" cy="${cy}" r="78%">
  <stop offset="0" stop-color="#2C4378"/><stop offset=".45" stop-color="#172648"/><stop offset="1" stop-color="#070D1E"/></radialGradient>`;

// =====================================================================
// 1  E – "Kronet skjold" (evolution of today's icon: shield, crown, ball, gold)
// =====================================================================
function evolution() {
  const cx = 512, top = 330, w = 620, h = 590;
  const B = ball('bl', cx, 618, 178, { tiltX: -18, tiltY: 12 });
  const C = crown('cr', cx, 336, 372, 220);
  const defs = `${NAVY_BG()}${goldLinear('rim', 0, 0, 0.55, 1)}${B.defs}${C.defs}
  <radialGradient id="ena" cx="50%" cy="32%" r="80%"><stop offset="0" stop-color="#2E477E"/><stop offset=".55" stop-color="#15234A"/><stop offset="1" stop-color="#0A1330"/></radialGradient>
  <linearGradient id="hiEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".55"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
  <radialGradient id="turf" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#2FA35A" stop-opacity=".55"/><stop offset="1" stop-color="#2FA35A" stop-opacity="0"/></radialGradient>
  <clipPath id="inC"><path d="${shield(cx, top, w, h, 44)}"/></clipPath>`;
  const inner = `
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect x="0" y="560" width="1024" height="464" fill="url(#turf)"/>
  <circle cx="120" cy="90" r="260" fill="url(#glow)"/><circle cx="904" cy="90" r="260" fill="url(#glow)"/>
  <g opacity=".22" filter="url(#b14)"><path d="M70 40 L190 40 L560 700 L420 720Z" fill="#FFF3CF"/><path d="M954 40 L834 40 L464 700 L604 720Z" fill="#FFF3CF"/></g>
  <!-- shield -->
  <path d="${shield(cx, top, w, h)}" fill="url(#rim)" stroke="${GOLD.d3}" stroke-width="4" stroke-linejoin="round" filter="url(#drop)"/>
  <path d="${shield(cx, top, w, h, 3)}" fill="none" stroke="url(#hiEdge)" stroke-width="5" stroke-linejoin="round"/>
  <path d="${shield(cx, top, w, h, 22)}" fill="none" stroke="${GOLD.d2}" stroke-width="5" stroke-linejoin="round" opacity=".8"/>
  <path d="${shield(cx, top, w, h, 25)}" fill="none" stroke="${GOLD.hi}" stroke-width="2.5" stroke-linejoin="round" opacity=".55" transform="translate(0 3)"/>
  <path d="${shield(cx, top, w, h, 40)}" fill="${GOLD.d3}"/>
  <path d="${shield(cx, top, w, h, 44)}" fill="url(#ena)"/>
  <g clip-path="url(#inC)">
    <g opacity=".07" fill="#fff">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${244 + i * 80}" y="250" width="40" height="700"/>`).join('')}</g>
    <path d="${shield(cx, top, w, h, 44)}" fill="none" stroke="#000" stroke-opacity=".7" stroke-width="40" filter="url(#b14)" transform="translate(0 10)"/>
    <ellipse cx="${cx}" cy="800" rx="170" ry="36" fill="#000" opacity=".55" filter="url(#b14)"/>
    <circle cx="${cx}" cy="600" r="230" fill="url(#glow)" opacity=".7"/>
  </g>
  ${B.body}
  <g filter="url(#dropS)">${C.svg}</g>
  ${GRAIN}`;
  return svgDoc(inner, defs);
}

// =====================================================================
// 2  A+ – "Projektørskjold" (direction A, high-craft: floodlights + pitch crest)
// =====================================================================
function floodlitCrest() {
  const cx = 512, top = 300, w = 600, h = 620;
  const ST = star(cx, 300, 104, 44);
  const lamp = (x, y, rot) => `<g transform="rotate(${rot} ${x} ${y})">
    <rect x="${x - 70}" y="${y - 40}" width="140" height="80" rx="14" fill="#0B1226" stroke="${GOLD.d2}" stroke-width="5"/>
    ${[-1, 0, 1].map((i) => [-1, 1].map((j) => `<circle cx="${x + i * 42}" cy="${y + j * 19}" r="16" fill="url(#lampG)"/>`).join('')).join('')}</g>`;
  const defs = `${NAVY_BG('bg', '30%')}${goldLinear('rim', 0, 0, 0.55, 1)}
  <radialGradient id="lampG" cx=".42" cy=".4" r=".6"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#FFF3C8"/><stop offset="1" stop-color="#F4C430"/></radialGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6DA" stop-opacity=".85"/><stop offset=".7" stop-color="#FFF6DA" stop-opacity=".15"/><stop offset="1" stop-color="#FFF6DA" stop-opacity="0"/></linearGradient>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1634"/><stop offset="1" stop-color="#22386A"/></linearGradient>
  <radialGradient id="pitchLit" cx=".5" cy=".25" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="bloom" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF8E2" stop-opacity=".9"/><stop offset="1" stop-color="#FFF8E2" stop-opacity="0"/></radialGradient>
  <linearGradient id="hiEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <clipPath id="inC"><path d="${shield(cx, top, w, h, 42)}"/></clipPath>`;
  // perspective mowing stripes (horizontal bands growing toward viewer)
  let stripes = ''; const hz = 520; let y = hz, k = 0, step = 26;
  while (y < 1000) { stripes += `<rect x="150" y="${f(y)}" width="724" height="${f(step)}" fill="${k % 2 ? '#1E8A4B' : '#187A41'}"/>`; y += step; step *= 1.28; k++; }
  const inner = `
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <g style="mix-blend-mode:screen" filter="url(#b14)" opacity=".75">
    <path d="M150 150 L230 120 L640 760 L420 800Z" fill="url(#beam)"/>
    <path d="M874 150 L794 120 L384 760 L604 800Z" fill="url(#beam)"/></g>
  <circle cx="190" cy="140" r="130" fill="url(#bloom)"/><circle cx="834" cy="140" r="130" fill="url(#bloom)"/>
  ${lamp(190, 140, 32)}${lamp(834, 140, -32)}
  <path d="${shield(cx, top, w, h)}" fill="url(#rim)" stroke="${GOLD.d3}" stroke-width="4" stroke-linejoin="round" filter="url(#drop)"/>
  <path d="${shield(cx, top, w, h, 3)}" fill="none" stroke="url(#hiEdge)" stroke-width="5"/>
  <path d="${shield(cx, top, w, h, 21)}" fill="none" stroke="${GOLD.d2}" stroke-width="5" opacity=".8"/>
  <path d="${shield(cx, top, w, h, 38)}" fill="${GOLD.d3}"/>
  <g clip-path="url(#inC)">
    <rect x="150" y="250" width="724" height="280" fill="url(#sky)"/>
    <!-- stand silhouette with lit roof edge -->
    <path d="M150 470 L874 470 L874 528 L150 528Z" fill="#0A1228"/>
    <path d="M150 470 L874 470" stroke="#FFE7A0" stroke-width="5" opacity=".9"/>
    <g fill="#FFE7A0" opacity=".55">${Array.from({ length: 22 }, (_, i) => `<rect x="${170 + i * 32}" y="488" width="14" height="6" rx="2"/>`).join('')}</g>
    ${stripes}
    <g fill="none" stroke="#F6F3E6" stroke-width="7" opacity=".92">
      <path d="M150 650 L874 650"/><ellipse cx="${cx}" cy="650" rx="128" ry="44"/></g>
    <circle cx="${cx}" cy="650" r="9" fill="#F6F3E6"/>
    <rect x="150" y="520" width="724" height="420" fill="url(#pitchLit)"/>
    <path d="${shield(cx, top, w, h, 42)}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="36" filter="url(#b14)" transform="translate(0 8)"/>
  </g>
  <g filter="url(#dropS)"><path d="${ST.outline}" fill="${GOLD.d3}" stroke="${GOLD.d3}" stroke-width="10" stroke-linejoin="round"/>${ST.facets}</g>
  ${GRAIN}`;
  return svgDoc(inner, defs);
}

// =====================================================================
// 3  T – "Lystårnet" (one floodlight head, seen from below)
// =====================================================================
function floodlightTower() {
  const cols = 4, rows = 3, px = 222, py = 168, pw = 580, ph = 384, r = 50;
  const lamps = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) lamps.push([px + 95 + i * 130, py + 77 + j * 115]);
  const defs = `${NAVY_BG('bg', '35%')}${goldLinear('rim', 0, 0, 0.5, 1)}
  <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A3B68"/><stop offset="1" stop-color="#0D1631"/></linearGradient>
  <radialGradient id="lampG" cx=".42" cy=".4" r=".6"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#FFF8E4"/><stop offset=".8" stop-color="#FFD873"/><stop offset="1" stop-color="#B9861A"/></radialGradient>
  <radialGradient id="bloom" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF4D6" stop-opacity=".85"/><stop offset=".5" stop-color="#FFE3A0" stop-opacity=".25"/><stop offset="1" stop-color="#FFE3A0" stop-opacity="0"/></radialGradient>
  <linearGradient id="mast" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5D7BC4"/><stop offset=".25" stop-color="#1B2A52"/><stop offset="1" stop-color="#0A1228"/></linearGradient>
  <radialGradient id="turf" cx=".5" cy="1" r=".65"><stop offset="0" stop-color="#3FBF6B" stop-opacity=".75"/><stop offset="1" stop-color="#1B7A43" stop-opacity="0"/></radialGradient>`;
  const lampsSvg = lamps.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r + 6}" fill="#070C1C" stroke="${GOLD.d2}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#lampG)"/>`).join('');
  const inner = `
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect x="0" y="600" width="1024" height="424" fill="url(#turf)"/>
  <!-- mast -->
  <path d="M470 540 L554 540 L600 1024 L424 1024Z" fill="url(#mast)"/>
  <g stroke="#5D7BC4" stroke-opacity=".5" stroke-width="6" fill="none">${Array.from({ length: 6 }, (_, i) => { const y0 = 560 + i * 80, y1 = y0 + 80; const a = (y) => 470 - (y - 540) * 0.095, b = (y) => 554 + (y - 540) * 0.095; return `<path d="M${f(a(y0))} ${y0} L${f(b(y1))} ${y1} M${f(b(y0))} ${y0} L${f(a(y1))} ${y1}"/>`; }).join('')}</g>
  <ellipse cx="512" cy="360" rx="470" ry="380" fill="url(#bloom)"/>
  <g transform="rotate(-7 512 360)">
    <rect x="${px - 12}" y="${py - 12}" width="${pw + 24}" height="${ph + 24}" rx="44" fill="url(#rim)" filter="url(#drop)"/>
    <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="34" fill="url(#panel)"/>
    ${lampsSvg}
    <g style="mix-blend-mode:screen" opacity=".55" filter="url(#b14)">${lamps.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r * 1.1}" fill="#FFF6DD"/>`).join('')}</g>
  </g>
  <g style="mix-blend-mode:screen" opacity=".35"><path d="M120 360 L904 360" stroke="#FFF1CC" stroke-width="10" filter="url(#b6)"/></g>
  ${GRAIN}`;
  return svgDoc(inner, defs);
}

// =====================================================================
// 4  M – "Klubmønten" (gold coin with embossed crest + star)
// =====================================================================
function clubCoin() {
  const cx = 512, cy = 486, rx = 372, ry = 352, th = 64;
  const sq = ry / rx;
  const ST = star(cx, 0, 92, 38);
  const sh = (ins) => shield(cx, 300, 330, 380, ins);
  const defs = `${NAVY_BG('bg', '38%')}
  <radialGradient id="face" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${GOLD.hi}"/><stop offset=".3" stop-color="${GOLD.l1}"/><stop offset=".65" stop-color="${GOLD.mid}"/><stop offset="1" stop-color="${GOLD.d2}"/></radialGradient>
  <radialGradient id="field" cx="60%" cy="70%" r="85%"><stop offset="0" stop-color="${GOLD.l1}"/><stop offset=".55" stop-color="${GOLD.mid}"/><stop offset="1" stop-color="${GOLD.d1}"/></radialGradient>
  <linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${GOLD.d3}"/><stop offset=".3" stop-color="${GOLD.d1}"/><stop offset=".45" stop-color="${GOLD.l1}"/><stop offset=".7" stop-color="${GOLD.d2}"/><stop offset="1" stop-color="#3E2C01"/></linearGradient>
  ${goldLinear('emb', 0, 0, 0.6, 1)}
  <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".5"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
  <clipPath id="edgeC"><path d="M${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy} L${cx + rx} ${cy + th} A${rx} ${ry} 0 0 1 ${cx - rx} ${cy + th}Z"/></clipPath>`;
  const ridges = Array.from({ length: 90 }, (_, i) => { const x = cx - rx + (i + 0.5) * (2 * rx / 90); return `<rect x="${f(x)}" y="${cy}" width="3.4" height="${th + ry}" fill="#3E2C01" opacity=".35"/>`; }).join('');
  const beads = Array.from({ length: 60 }, (_, i) => { const a = i / 60 * Math.PI * 2; const x = cx + (rx - 30) * Math.cos(a), y = cy + (ry - 30) * Math.sin(a); return `<circle cx="${f(x)}" cy="${f(y)}" r="6.5" fill="${GOLD.hi}" opacity=".85"/><circle cx="${f(x + 1.5)}" cy="${f(y + 2)}" r="6.5" fill="${GOLD.d2}" opacity=".5"/>`; }).join('');
  const glint = (x, y, s) => `<path d="M${x} ${y - s} Q${x + s * 0.12} ${y - s * 0.12} ${x + s} ${y} Q${x + s * 0.12} ${y + s * 0.12} ${x} ${y + s} Q${x - s * 0.12} ${y + s * 0.12} ${x - s} ${y} Q${x - s * 0.12} ${y - s * 0.12} ${x} ${y - s}Z" fill="#FFFBEA"/>`;
  const inner = `
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <circle cx="512" cy="500" r="470" fill="url(#glow)"/>
  <ellipse cx="${cx}" cy="${cy + th + 40}" rx="${rx * 0.92}" ry="${ry * 0.6}" fill="#000" opacity=".55" filter="url(#b30)"/>
  <!-- coin edge -->
  <g clip-path="url(#edgeC)"><rect x="${cx - rx}" y="${cy}" width="${2 * rx}" height="${th + ry}" fill="url(#edge)"/>${ridges}</g>
  <!-- face -->
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#face)"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx - 2}" ry="${ry - 2}" fill="none" stroke="${GOLD.hi}" stroke-width="4" opacity=".7"/>
  ${beads}
  <ellipse cx="${cx}" cy="${cy}" rx="${rx - 58}" ry="${ry - 58}" fill="url(#field)"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx - 58}" ry="${ry - 58}" fill="none" stroke="${GOLD.d3}" stroke-width="7" opacity=".55" transform="translate(-3 -4)"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx - 58}" ry="${ry - 58}" fill="none" stroke="${GOLD.hi}" stroke-width="4" opacity=".7" transform="translate(3 4)"/>
  <!-- embossed crest -->
  <g transform="translate(0 ${cy * (1 - sq)}) scale(1 ${sq}) translate(0 ${-0})">
    <path d="${sh(0)}" fill="${GOLD.d3}" opacity=".55" transform="translate(9 12)" filter="url(#b6)"/>
    <path d="${sh(0)}" fill="${GOLD.hi}" transform="translate(-4 -5)"/>
    <path d="${sh(0)}" fill="url(#emb)"/>
    <path d="${sh(26)}" fill="${GOLD.hi}" opacity=".9" transform="translate(2 3)"/>
    <path d="${sh(26)}" fill="${GOLD.d2}"/>
    <path d="${sh(30)}" fill="url(#field)"/>
    <g transform="translate(0 486)"><path d="${ST.outline}" fill="${GOLD.d3}" transform="translate(4 6)" opacity=".6"/>${ST.facets}</g>
  </g>
  <path d="M${cx - rx + 40} ${cy - 120} A${rx} ${ry} 0 0 1 ${cx - 60} ${cy - ry + 8}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".5" filter="url(#b6)"/>
  ${glint(250, 215, 46)}${glint(800, 760, 34)}${glint(845, 250, 22)}
  ${GRAIN}`;
  return svgDoc(inner, defs);
}

// =====================================================================
// 5  K – "Kronebolden" (a crowned 3D ball – the club as royalty)
// =====================================================================
function crownedBall() {
  const B = ball('bl', 512, 600, 300, { tiltX: -20, tiltY: 18, spin: 12 });
  const C = crown('cr', 512, 338, 400, 240);
  const defs = `${NAVY_BG('bg', '42%')}${B.defs}${C.defs}
  <radialGradient id="spot" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF3CF" stop-opacity=".45"/><stop offset="1" stop-color="#FFF3CF" stop-opacity="0"/></radialGradient>
  <radialGradient id="turf" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#2FA35A" stop-opacity=".7"/><stop offset="1" stop-color="#2FA35A" stop-opacity="0"/></radialGradient>`;
  const inner = `
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect x="0" y="620" width="1024" height="404" fill="url(#turf)"/>
  <ellipse cx="512" cy="430" rx="460" ry="420" fill="url(#spot)"/>
  <ellipse cx="530" cy="930" rx="270" ry="44" fill="#000" opacity=".6" filter="url(#b14)"/>
  ${B.body}
  <g transform="rotate(-12 512 300)" filter="url(#drop)">${C.svg}</g>
  ${GRAIN}`;
  return svgDoc(inner, defs);
}

// =====================================================================
// 6  S – "Guldstadion" (your stadium seen from above, gold roof ring)
// =====================================================================
function goldStadium() {
  const cx = 512, cy = 500, rx = 432, ry = 262, wall = 120;
  const defs = `${NAVY_BG('bg', '30%')}${goldLinear('roof', 0, 0, 0.3, 1)}
  <linearGradient id="wallG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0A1228"/><stop offset=".35" stop-color="#22355F"/><stop offset="1" stop-color="#070D1E"/></linearGradient>
  <radialGradient id="stands" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#2A3F73"/><stop offset="1" stop-color="#0E1830"/></radialGradient>
  <radialGradient id="pitchLit" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="bloom" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6DA" stop-opacity=".95"/><stop offset="1" stop-color="#FFF6DA" stop-opacity="0"/></radialGradient>
  <radialGradient id="turf" cx=".5" cy="1" r=".6"><stop offset="0" stop-color="#2FA35A" stop-opacity=".45"/><stop offset="1" stop-color="#2FA35A" stop-opacity="0"/></radialGradient>
  <clipPath id="bowl"><ellipse cx="${cx}" cy="${cy + 14}" rx="${rx - 92}" ry="${ry - 66}"/></clipPath>
  <clipPath id="wallC"><path d="M${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy} L${cx + rx} ${cy + wall} A${rx} ${ry} 0 0 1 ${cx - rx} ${cy + wall}Z"/></clipPath>`;
  // pitch trapezoid (perspective) with stripes
  const P = { tl: [372, 430], tr: [652, 430], br: [700, 616], bl: [324, 616] };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let stripes = '';
  for (let i = 0; i < 8; i++) { const t0 = i / 8, t1 = (i + 1) / 8; const a = lerp(P.tl, P.tr, t0), b = lerp(P.tl, P.tr, t1), c = lerp(P.bl, P.br, t1), d = lerp(P.bl, P.br, t0); stripes += `<path d="M${a.map(f)} L${b.map(f)} L${c.map(f)} L${d.map(f)}Z" fill="${i % 2 ? '#1E8E4D' : '#198043'}"/>`; }
  const mid = [lerp(P.tl, P.tr, 0.5), lerp(P.bl, P.br, 0.5)];
  const windows = Array.from({ length: 34 }, (_, i) => { const a = Math.PI * (0.04 + 0.92 * i / 33); const x = cx - rx * Math.cos(a), y = cy + ry * Math.sin(a) + 58; return `<rect x="${f(x - 9)}" y="${f(y - 14)}" width="18" height="28" rx="3" fill="#FFD873"/>`; }).join('');
  const inner = `
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect x="0" y="560" width="1024" height="464" fill="url(#turf)"/>
  <ellipse cx="${cx}" cy="${cy + wall + 30}" rx="${rx}" ry="${ry * 0.7}" fill="#000" opacity=".55" filter="url(#b30)"/>
  <g clip-path="url(#wallC)"><rect x="${cx - rx}" y="${cy}" width="${2 * rx}" height="${ry + wall}" fill="url(#wallG)"/>
    <g opacity=".95">${windows}</g><g style="mix-blend-mode:screen" opacity=".6" filter="url(#b6)">${windows}</g></g>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#roof)"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx - 3}" ry="${ry - 3}" fill="none" stroke="${GOLD.hi}" stroke-width="5" opacity=".8"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx - 60}" ry="${ry - 44}" fill="url(#stands)" stroke="${GOLD.d3}" stroke-width="6"/>
  <g clip-path="url(#bowl)">
    <ellipse cx="${cx}" cy="${cy + 14}" rx="${rx - 92}" ry="${ry - 66}" fill="url(#stands)"/>
    ${[0, 1, 2, 3].map((i) => `<ellipse cx="${cx}" cy="${cy + 20 + i * 4}" rx="${rx - 110 - i * 22}" ry="${ry - 80 - i * 16}" fill="none" stroke="#3E5A9C" stroke-width="3" opacity=".5"/>`).join('')}
    ${stripes}
    <g fill="none" stroke="#F6F3E6" stroke-width="5"><path d="M${P.tl.map(f)} L${P.tr.map(f)} L${P.br.map(f)} L${P.bl.map(f)}Z"/><path d="M${mid[0].map(f)} L${mid[1].map(f)}"/><ellipse cx="${f((mid[0][0] + mid[1][0]) / 2)}" cy="${f((mid[0][1] + mid[1][1]) / 2)}" rx="44" ry="30"/></g>
    <rect x="300" y="400" width="424" height="240" fill="url(#pitchLit)"/>
  </g>
  ${[[214, 380], [810, 380], [150, 560], [874, 560]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="70" fill="url(#bloom)"/><circle cx="${x}" cy="${y}" r="14" fill="#fff"/>`).join('')}
  ${GRAIN}`;
  return svgDoc(inner, defs);
}

module.exports = {
  'E-kronet-skjold': evolution,
  'A-projektoerskjold': floodlitCrest,
  'T-lystaarnet': floodlightTower,
  'M-klubmoenten': clubCoin,
  'K-kronebolden': crownedBall,
  'S-guldstadion': goldStadium,
};
