// FCI crest system – PROTOTYPE (S1). Same 3 shapes as ui.tsx Crest (shield/round/diamond)
// and the same data (primary, secondary, shortName). Fixes:
//  1) the band no longer crosses the initials (today it reads as strike-through "T̶B̶R̶"),
//  2) auto-contrast: low-contrast colour pairs get a navy keyline and readable initials,
//  3) size LOD: <= 28 px drops the initials (shape + band only) so tiny crests stay crisp,
//  4) a subtle top-light "enamel" sheen so the crest reads as a badge, not a flat shape.
(function () {
  let uid = 0;
  const lum = (h) => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const SHAPES = {
    shield: 'M12 9 H88 V47 C88 72 70 86 50 95 C30 86 12 72 12 47 Z',
    round: 'M50 6 A44 44 0 1 1 49.99 6 Z',
    diamond: 'M50 4 L96 50 L50 96 L4 50 Z',
  };
  // band (secondary) sits BELOW the initials
  const BAND = { shield: [16, 60, 68, 11], round: [8, 60, 84, 11], diamond: [20, 60, 60, 11] };
  const NAVY = '#14213D', CHALK = '#FFFBF0';
  function crestSVG({ shape = 'shield', primary, secondary, label = '', size = 44, pattern = 'band' }) {
    const id = 'cr' + (uid++);
    const d = SHAPES[shape];
    const low = cr(primary, secondary) < 1.9;
    const ink = low ? (cr(primary, NAVY) > cr(primary, CHALK) ? NAVY : CHALK) : secondary;
    const rim = secondary;
    const keyline = low || cr(primary, '#EEF1E2') < 1.5 || cr(rim, '#EEF1E2') < 1.3;
    const [bx, by, bw, bh] = BAND[shape];
    const showText = size > 28 && label;
    const t = label.slice(0, 3).toUpperCase();
    const fs = t.length >= 3 ? 25 : 30;
    let pat = '';
    if (pattern === 'band') pat = `<rect x="${bx}" y="${showText ? by : 44}" width="${bw}" height="${bh}" fill="${secondary}"/>`;
    if (pattern === 'sash') pat = `<path d="M-5 20 L20 -5 L105 80 L80 105 Z" fill="${secondary}" opacity=".9"/>`;
    if (pattern === 'halves') pat = `<rect x="50" y="0" width="50" height="100" fill="${secondary}"/>`;
    if (pattern === 'hoops') pat = `<rect x="0" y="30" width="100" height="10" fill="${secondary}"/><rect x="0" y="62" width="100" height="10" fill="${secondary}"/>`;
    const txt = showText ? `<text x="50" y="${shape === 'round' || shape === 'diamond' ? 53 : 51}" text-anchor="middle" font-family="Inter" font-weight="800" font-size="${fs}" letter-spacing="0.5" fill="${pattern === 'band' ? ink : CHALK}" ${pattern !== 'band' ? `stroke="${NAVY}" stroke-width="5" paint-order="stroke" stroke-linejoin="round"` : ''}>${t}</text>` : '';
    return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="Club crest ${label}">
      <defs><clipPath id="${id}"><path d="${d}"/></clipPath>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
      <path d="${d}" fill="${NAVY}" opacity=".22" transform="translate(0 4)"/>
      ${keyline ? `<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="13" stroke-linejoin="round"/>` : ''}
      <path d="${d}" fill="${primary}"/>
      <g clip-path="url(#${id})">${pat}<rect width="100" height="100" fill="url(#${id}g)"/></g>
      <path d="${d}" fill="none" stroke="${rim}" stroke-width="7" stroke-linejoin="round"/>
      ${txt}
    </svg>`;
  }
  // Today's crest (ui.tsx) reproduced for before/after comparison.
  function crestOld({ shape = 'shield', primary, secondary, label = '', size = 44 }) {
    const s = shape === 'round' ? `<circle cx="50" cy="50" r="44" fill="${primary}" stroke="${secondary}" stroke-width="8"/>`
      : shape === 'diamond' ? `<path d="M50 4 L96 50 L50 96 L4 50 Z" fill="${primary}" stroke="${secondary}" stroke-width="8" stroke-linejoin="round"/>`
      : `<path d="M10 8 H90 V48 C90 74 70 88 50 96 C30 88 10 74 10 48 Z" fill="${primary}" stroke="${secondary}" stroke-width="8" stroke-linejoin="round"/>`;
    return `<span style="position:relative;display:inline-grid;place-items:center;width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 100 100" style="position:absolute;inset:0">${s}<rect x="22" y="44" width="56" height="6" fill="${secondary}" opacity=".5"/></svg><b style="position:relative;font:700 ${size * 0.24}px Inter;color:${secondary}">${label.slice(0, 3)}</b></span>`;
  }
  window.crestSVG = crestSVG; window.crestOld = crestOld; window.contrastRatio = cr;
})();
