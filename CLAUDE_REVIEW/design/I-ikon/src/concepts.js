// Football Club Inc. – app-icon concepts, ROUND 2 (refined survivors of round 1).
// 1024 x 1024 full-bleed square, no own frame/corners (iOS applies the mask).
// Round-1 source is kept as ../runde1/concepts-runde1.js.
'use strict';
const { f, GOLD, goldLinear, shield, star, ball, crown2, svgDoc, GRAIN } = require('./lib');

const NAVY_BG = (id = 'bg', cy = '40%') => `<radialGradient id="${id}" cx="50%" cy="${cy}" r="78%">
  <stop offset="0" stop-color="#2D477F"/><stop offset=".42" stop-color="#16264A"/><stop offset="1" stop-color="#060B1A"/></radialGradient>`;
const COMMON = `
  <linearGradient id="hiEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="coolRim" x1="0" y1="0" x2="1" y2="0"><stop offset=".55" stop-color="#9CC0FF" stop-opacity="0"/><stop offset="1" stop-color="#9CC0FF" stop-opacity=".75"/></linearGradient>
  <radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD978" stop-opacity=".5"/><stop offset=".5" stop-color="#FFC94A" stop-opacity=".14"/><stop offset="1" stop-color="#FFC94A" stop-opacity="0"/></radialGradient>
  <radialGradient id="turf" cx=".5" cy="1" r=".72"><stop offset="0" stop-color="#2FAE5E" stop-opacity=".7"/><stop offset=".6" stop-color="#1B7A43" stop-opacity=".18"/><stop offset="1" stop-color="#1B7A43" stop-opacity="0"/></radialGradient>
  <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A0" stop-opacity=".6"/><stop offset="1" stop-color="#FFE3A0" stop-opacity="0"/></linearGradient>`;

// gold shield rim, bevel, engraved line, enamel – shared by E and A
function shieldRim(cx, top, w, h, enamelFill, innerIns = 44) {
  return `
  <path d="${shield(cx, top, w, h)}" fill="url(#rim)" stroke="${GOLD.d3}" stroke-width="4" stroke-linejoin="round" filter="url(#drop)"/>
  <path d="${shield(cx, top, w, h, 3)}" fill="none" stroke="url(#hiEdge)" stroke-width="6" stroke-linejoin="round"/>
  <path d="${shield(cx, top, w, h, 3)}" fill="none" stroke="url(#coolRim)" stroke-width="6" stroke-linejoin="round"/>
  <path d="${shield(cx, top, w, h, 21)}" fill="none" stroke="${GOLD.d2}" stroke-width="5" stroke-linejoin="round" opacity=".85"/>
  <path d="${shield(cx, top, w, h, 24)}" fill="none" stroke="${GOLD.hi}" stroke-width="2.5" stroke-linejoin="round" opacity=".6" transform="translate(0 3)"/>
  <path d="${shield(cx, top, w, h, innerIns - 5)}" fill="${GOLD.d3}"/>
  <path d="${shield(cx, top, w, h, innerIns)}" fill="${enamelFill}"/>`;
}

// =====================================================================
// E2 – "Kronet skjold" (evolution). mode: 'default' | 'dark' | 'tinted'
// =====================================================================
function evolution(mode = 'default') {
  const cx = 512, top = 334, w = 620, h = 588;
  const B = ball('bl', cx, 618, 196, { tiltX: -18, tiltY: 12, pent: '#14213D', hex: '#FBF7EA', inset: 0.06 });
  const C = crown2('cr', cx, 352, 384, 236);
  const dark = mode !== 'default';
  const defs = `${NAVY_BG()}${COMMON}${goldLinear('rim', 0, 0, 0.55, 1)}${B.defs}${C.defs}
  <radialGradient id="ena" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="${dark ? '#1F3463' : '#2F4A84'}"/><stop offset=".55" stop-color="${dark ? '#0F1A38' : '#15244B'}"/><stop offset="1" stop-color="${dark ? '#050A1A' : '#09122E'}"/></radialGradient>
  <clipPath id="inC"><path d="${shield(cx, top, w, h, 44)}"/></clipPath>`;
  const bg = mode === 'default' ? `
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect x="0" y="520" width="1024" height="504" fill="url(#turf)"/>
  <g style="mix-blend-mode:screen" opacity=".16" filter="url(#b14)"><path d="M90 0 L190 0 L540 620 L480 630Z" fill="url(#shaft)"/><path d="M934 0 L834 0 L484 620 L544 630Z" fill="url(#shaft)"/></g>
  <ellipse cx="512" cy="470" rx="470" ry="420" fill="url(#halo)"/>` : mode === 'tinted' ? `<rect width="1024" height="1024" fill="#000"/>` : '';
  const art = `
  ${shieldRim(cx, top, w, h, 'url(#ena)')}
  <g clip-path="url(#inC)">
    <g opacity="${dark ? 0.05 : 0.075}" fill="#fff">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${244 + i * 80}" y="250" width="40" height="700"/>`).join('')}</g>
    <path d="${shield(cx, top, w, h, 44)}" fill="none" stroke="#000" stroke-opacity=".75" stroke-width="44" filter="url(#b14)" transform="translate(0 12)"/>
    <ellipse cx="${cx}" cy="580" rx="250" ry="230" fill="url(#halo)" opacity="${dark ? 0.6 : 0.9}"/>
    <ellipse cx="${cx + 14}" cy="826" rx="170" ry="30" fill="#000" opacity=".6" filter="url(#b14)"/>
  </g>
  ${B.body}
  <g filter="url(#dropS)">${C.svg}</g>`;
  const body = mode === 'tinted'
    ? `${bg}<g filter="url(#mono)">${art}</g>`
    : `${bg}${art}${mode === 'default' ? GRAIN : ''}`;
  const mono = `<filter id="mono" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="gamma" exponent=".8" amplitude="1.08"/><feFuncG type="gamma" exponent=".8" amplitude="1.08"/><feFuncB type="gamma" exponent=".8" amplitude="1.08"/></feComponentTransfer></filter>`;
  return svgDoc(body, defs + mono);
}

// =====================================================================
// A2 – "Projektørskjold" (direction A at real craft level)
// =====================================================================
function floodlitCrest() {
  const cx = 512, top = 318, w = 600, h = 604;
  const ST = star(cx, 318, 118, 50);
  const hz = 488; // horizon inside the shield
  const lamp = (x, y, rot) => `<g transform="rotate(${rot} ${x} ${y})">
    <rect x="${x - 14}" y="${y - 6}" width="28" height="120" rx="8" fill="#0A1124" transform="rotate(${rot > 0 ? -18 : 18} ${x} ${y})"/>
    <rect x="${x - 84}" y="${y - 46}" width="168" height="92" rx="16" fill="url(#rim)" />
    <rect x="${x - 76}" y="${y - 38}" width="152" height="76" rx="11" fill="#0A1124"/>
    ${[-1, 0, 1].map((i) => [-1, 1].map((j) => `<circle cx="${x + i * 48}" cy="${y + j * 18}" r="16" fill="url(#lampG)"/>`).join('')).join('')}</g>`;
  // converging stripes toward a vanishing point above the shield
  let stripes = ''; const vp = [512, 80], n = 12;
  for (let i = 0; i < n; i++) { const xa = -500 + i * (2024 / n), xb = xa + 2024 / n; stripes += `<path d="M${vp[0]} ${vp[1]} L${f(xa)} 1100 L${f(xb)} 1100Z" fill="${i % 2 ? '#1F9150' : '#187D43'}"/>`; }
  const defs = `${NAVY_BG('bg', '28%')}${COMMON}${goldLinear('rim', 0, 0, 0.55, 1)}
  <radialGradient id="lampG" cx=".42" cy=".4" r=".6"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#FFF6D6"/><stop offset="1" stop-color="#F4C430"/></radialGradient>
  <linearGradient id="beam" gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2="760"><stop offset="0" stop-color="#FFF7DE" stop-opacity=".95"/><stop offset=".6" stop-color="#FFF7DE" stop-opacity=".35"/><stop offset="1" stop-color="#FFF7DE" stop-opacity="0"/></linearGradient>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A132E"/><stop offset="1" stop-color="#22386B"/></linearGradient>
  <linearGradient id="pitchDepth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
  <radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#E9FFD9" stop-opacity=".3"/><stop offset="1" stop-color="#E9FFD9" stop-opacity="0"/></radialGradient>
  <radialGradient id="bloom" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF8E2" stop-opacity=".95"/><stop offset=".4" stop-color="#FFF1C4" stop-opacity=".35"/><stop offset="1" stop-color="#FFF1C4" stop-opacity="0"/></radialGradient>
  <clipPath id="inC"><path d="${shield(cx, top, w, h, 42)}"/></clipPath>`;
  const beams = (op) => `<g style="mix-blend-mode:screen" filter="url(#b14)" opacity="${op}">
    <path d="M170 120 L250 150 L640 760 L430 790Z" fill="url(#beam)"/><path d="M854 120 L774 150 L384 760 L594 790Z" fill="url(#beam)"/></g>`;
  const inner = `
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect x="0" y="560" width="1024" height="464" fill="url(#turf)" opacity=".6"/>
  ${beams(0.7)}
  <circle cx="196" cy="150" r="170" fill="url(#bloom)"/><circle cx="828" cy="150" r="170" fill="url(#bloom)"/>
  ${lamp(196, 150, 34)}${lamp(828, 150, -34)}
  ${shieldRim(cx, top, w, h, '#0A1228', 42)}
  <g clip-path="url(#inC)">
    <rect x="150" y="250" width="724" height="${hz - 250}" fill="url(#sky)"/>
    <rect x="150" y="${hz - 22}" width="724" height="22" fill="#FFD978" opacity=".35" filter="url(#b6)"/><rect x="150" y="${hz - 10}" width="724" height="4" fill="#FFE9B0" opacity=".9"/>
    <rect x="150" y="${hz - 6}" width="724" height="10" fill="#0A1228"/>
    <g clip-path="url(#inC)"><svg x="0" y="${hz}" width="1024" height="600" viewBox="0 ${hz} 1024 600" overflow="hidden">${stripes}</svg></g>
    <rect x="150" y="${hz}" width="724" height="520" fill="url(#pitchDepth)"/>
    <g fill="none" stroke="#F7F4E8" stroke-width="7" opacity=".95"><path d="M150 652 L874 652"/><ellipse cx="${cx}" cy="652" rx="132" ry="46"/></g>
    <circle cx="${cx}" cy="652" r="10" fill="#F7F4E8"/>
    <g style="mix-blend-mode:screen"><ellipse cx="440" cy="690" rx="200" ry="90" fill="url(#pool)"/><ellipse cx="584" cy="690" rx="200" ry="90" fill="url(#pool)"/></g>
    <path d="${shield(cx, top, w, h, 42)}" fill="none" stroke="#000" stroke-opacity=".65" stroke-width="40" filter="url(#b14)" transform="translate(0 10)"/>
  </g>
  ${beams(0.18)}
  <g filter="url(#dropS)"><path d="${ST.outline}" fill="${GOLD.d3}" stroke="${GOLD.d3}" stroke-width="12" stroke-linejoin="round"/>${ST.facets}</g>
  ${GRAIN}`;
  return svgDoc(inner, defs);
}

// =====================================================================
// K2 – "Kronebolden" (crowned 3D ball)
// =====================================================================
function crownedBall() {
  const B = ball('bl', 512, 612, 296, { tiltX: -20, tiltY: 18, spin: 12, pent: '#14213D', hex: '#FBF7EA', inset: 0.05 });
  const C = crown2('cr', 500, 372, 420, 262);
  const defs = `${NAVY_BG('bg', '42%')}${COMMON}${B.defs}${C.defs}`;
  const inner = `
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect x="0" y="560" width="1024" height="464" fill="url(#turf)"/>
  <g style="mix-blend-mode:screen" opacity=".2" filter="url(#b14)"><path d="M330 0 L694 0 L860 900 L164 900Z" fill="url(#shaft)"/></g>
  <ellipse cx="512" cy="520" rx="500" ry="470" fill="url(#halo)"/>
  <ellipse cx="530" cy="938" rx="250" ry="38" fill="#000" opacity=".65" filter="url(#b14)"/>
  ${B.body}
  <g transform="rotate(-11 500 280)" filter="url(#drop)">${C.svg}</g>
  ${GRAIN}`;
  return svgDoc(inner, defs);
}

module.exports = {
  'E2-kronet-skjold': () => evolution('default'),
  'E2-kronet-skjold-dark': () => evolution('dark'),
  'E2-kronet-skjold-tinted': () => evolution('tinted'),
  'A2-projektoerskjold': floodlitCrest,
  'K2-kronebolden': crownedBall,
};
