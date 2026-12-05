// S4 prototype library: tokens, icons, own SVG art and shared UI pieces.
// PROTOTYPE ONLY. Tokens mirror the app's current palette (constants/colors.ts,
// "Floodlit Saturday"). Swap to S1 tokens when they land (see README).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const asset = (f) => 'file://' + path.join(HERE, 'assets', f);

export const CSS = `
/* Aligned with S1 tokens v1 (../../S1-identitet/tokens.css): palette, FCI Display numerals, radii, edges, floating tab bar. */
:root{
  --navy:var(--c-navy); --navySoft:var(--c-navy-700); --ink:var(--c-navy-900); --gold:var(--c-gold); --goldSoft:var(--c-gold-soft); --goldText:var(--c-gold-ink);
  --turf:var(--c-turf); --turfEdge:var(--c-turf-edge); --turfSoft:var(--c-turf-soft); --turfDark:#2E7F45; --mint:var(--c-mint);
  --bg:var(--c-bg); --chalk:var(--c-chalk); --muted:var(--c-muted); --mutedFg:var(--c-ink-2); --border:var(--c-border);
  --alert:var(--c-alert); --destructive:var(--c-destructive); --rose:var(--c-rose);
  --silver:#C9CFD8; --bronze:#C98B52;
  --club:#7A2E8E; --club2:#FFD466;
}
*{box-sizing:border-box;margin:0;padding:0}
body{background:#1b1f27;font-family:var(--font-ui);color:var(--navy);-webkit-font-smoothing:antialiased}
.tn{font-variant-numeric:tabular-nums}
.num,.big,.sc{font-family:var(--font-display);font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:.01em}
.phone{width:390px;height:844px;position:relative;overflow:hidden;background:var(--bg);display:flex;flex-direction:column}
.phone.dark{background:var(--ink);color:var(--c-chalk-2)}
.status{height:54px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:6px 30px 0 46px;font-weight:600;font-size:17px;color:#fff;position:relative;z-index:40}
.status .di{position:absolute;left:50%;top:11px;transform:translateX(-50%);width:124px;height:36px;border-radius:20px;background:#000}
.status .bat{display:flex;gap:6px;align-items:center}
.proto{position:absolute;left:10px;bottom:4px;z-index:50;font:700 9px/1 var(--font-ui);letter-spacing:.1em;color:#FFF8EC;background:rgba(228,72,47,.9);padding:3px 6px;border-radius:4px}
.hdr{background:var(--mat-floodlight),var(--mat-mow),var(--mat-navy);color:var(--c-chalk-2);border-radius:0 0 28px 28px;padding:59px 16px 14px;margin-top:-54px;flex:none;box-shadow:0 6px 18px rgba(14,24,48,.18);position:relative;z-index:5}
.hdr .row{display:flex;align-items:center;gap:10px;height:52px}
.hdr .kick{font:700 11px/14px var(--font-ui);letter-spacing:.08em;color:var(--gold)}
.hdr .name{font:700 19px/24px var(--font-ui);letter-spacing:-.01em}
.hdr .cash{margin-left:auto;font-family:var(--font-display);font-size:31px;line-height:1;display:flex;align-items:center;gap:5px}
.hdr .pills{display:grid;grid-template-columns:1fr 1.1fr;gap:8px;margin-top:10px}
.pill{position:relative;overflow:hidden;height:44px;border-radius:14px;background:rgba(36,52,94,.9);border:1px solid rgba(255,255,255,.06);display:flex;align-items:center;gap:8px;padding:0 12px;font:700 11px/1 var(--font-ui);letter-spacing:.08em;color:var(--c-navy-300);text-transform:uppercase}
.pill b{font-family:var(--font-display);font-size:22px;line-height:1;color:var(--c-chalk-2);margin-left:auto;letter-spacing:.01em}
.pill .net{font-family:var(--font-display);font-size:22px;color:var(--mint);margin-left:auto;letter-spacing:.01em;text-transform:none}
.pill .net small{font:600 12px var(--font-ui);color:var(--c-navy-300);letter-spacing:0}
.pill .hb{position:absolute;left:0;right:0;bottom:0;height:3px;background:#3A4C7A}.pill .hb i{display:block;height:3px;background:var(--gold)}
.sub{background:var(--mat-floodlight),var(--mat-mow),var(--mat-navy);color:var(--c-chalk-2);margin-top:-54px;padding:59px 10px 12px;display:flex;align-items:center;gap:4px;flex:none;border-radius:0 0 24px 24px;position:relative;z-index:5}
.sub .back{width:44px;height:44px;display:flex;align-items:center;justify-content:center;color:var(--gold)}
.sub .t{font:700 20px/25px var(--font-ui)}
.sub .k{font:700 11px/14px var(--font-ui);letter-spacing:.08em;color:var(--gold)}
.body{flex:1;overflow:hidden;padding:14px 16px 0;display:flex;flex-direction:column;gap:12px;position:relative}
.tabs{position:absolute;left:14px;right:14px;bottom:24px;height:64px;border-radius:32px;background:rgba(255,251,240,.82);backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 8px 28px rgba(20,33,61,.18),inset 0 0 0 1px rgba(255,255,255,.7);display:flex;padding:5px;z-index:30}
.tabs div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:27px;font:600 11px/1 var(--font-ui);color:#4A4F42}
.tabs div.on{background:rgba(27,122,67,.12);color:var(--turf)}
.tabs svg{width:25px;height:25px}
.homebar{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:#14213D;z-index:31}
.dark .homebar{background:#fff}
.seg{display:flex;background:var(--muted);border-radius:14px;padding:3px;height:44px;gap:2px;flex:none}
.seg div{flex:1;border-radius:11px;display:flex;align-items:center;justify-content:center;font:600 15px var(--font-ui);color:var(--mutedFg);white-space:nowrap}
.seg div.on{background:var(--chalk);color:var(--navy);box-shadow:0 1px 2px rgba(20,33,61,.12),0 2px 0 var(--border)}
.card{background:var(--chalk);border:1px solid var(--border);border-radius:20px;padding:14px 16px;box-shadow:var(--edge-card)}
.card.navy{background:var(--mat-floodlight),var(--mat-navy);border-color:#0E1830;box-shadow:0 3px 0 #0E1830;color:var(--c-chalk-2)}
.kicker{font:700 11px/14px var(--font-ui);letter-spacing:.08em;text-transform:uppercase;color:var(--turf)}
.navy .kicker,.dark .kicker{color:var(--gold)}
.h2{font:700 20px/25px var(--font-ui);letter-spacing:-.01em;margin-top:2px}
.muted{color:var(--mutedFg);font-size:13px;line-height:18px;font-weight:500}
.navy .muted,.dark .muted{color:var(--c-navy-300)}
.btn{min-height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;font:700 17px/1.15 var(--font-ui);gap:8px;background:var(--turf);color:var(--c-chalk-2);flex:none;box-shadow:var(--edge-turf);padding:0 16px}
.btn.gold{background:var(--gold);color:var(--navy);box-shadow:var(--edge-gold)}
.btn.ghost{background:var(--muted);color:var(--navy);box-shadow:var(--edge-muted)}
.btn.off{background:var(--c-unavailable);color:var(--c-unavailable-ink);box-shadow:0 4px 0 var(--c-unavailable-edge)}
.btn.line{background:rgba(255,255,255,.08);color:var(--c-chalk-2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.btn.sm{min-height:44px;font-size:15px;padding:0 14px}
.chip{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border-radius:8px;font:700 11px var(--font-ui);letter-spacing:.04em;text-transform:uppercase;background:var(--muted);color:var(--navy);white-space:nowrap}
.chip.gold{background:var(--goldSoft);color:var(--goldText)}
.chip.turf{background:var(--turfSoft);color:var(--turfEdge)}
.chip.navy{background:var(--navySoft);color:var(--c-chalk-2)}
.chip.red{background:#FCE0D7;color:var(--destructive)}
.rowx{display:flex;align-items:center;gap:10px}
.sp{flex:1}
.hr{height:1px;background:#E8E6D2;margin:10px 0}
.navy .hr,.dark .hr{background:rgba(255,255,255,.12)}
.note{display:none}
.t1{font:800 32px/38px var(--font-ui);letter-spacing:-.02em}
.t2{font:700 24px/30px var(--font-ui);letter-spacing:-.01em}
.scrim{position:absolute;inset:0;background:rgba(10,16,32,.55);z-index:32}
.sheet{position:absolute;left:0;right:0;bottom:0;background:var(--chalk);border-radius:28px 28px 0 0;z-index:33;padding:10px 18px 34px;box-shadow:var(--shadow-3)}
.grab{width:40px;height:5px;border-radius:9px;background:var(--border);margin:0 auto 12px}
`;

const I = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
export const ic = {
  home: I('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
  users: I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>'),
  league: I('<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5"/>'),
  brief: I('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>'),
  more: I('<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>'),
  back: I('<path d="M15 18 9 12l6-6"/>', 'width="24" height="24"'),
  chev: I('<path d="m9 6 6 6-6 6"/>', 'width="16" height="16"'),
  up: I('<path d="m6 15 6-6 6 6"/>', 'width="14" height="14"'),
  down: I('<path d="m6 9 6 6 6-6"/>', 'width="14" height="14"'),
  lock: I('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 'width="16" height="16"'),
  search: I('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>', 'width="18" height="18"'),
  share: I('<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>', 'width="18" height="18"'),
  check: I('<path d="m5 12.5 4.5 4.5L19 7"/>', 'width="16" height="16"'),
  x: I('<path d="M6 6l12 12M18 6 6 18"/>', 'width="18" height="18"'),
  star: `<svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>`,
  ball: `<svg viewBox="0 0 24 24" width="13" height="13"><circle cx="12" cy="12" r="10" fill="#fff" stroke="currentColor" stroke-width="1.6"/><path fill="#14213D" d="m12 7.2 3.6 2.6-1.4 4.2H9.8L8.4 9.8z"/></svg>`,
  info: I('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/>', 'width="16" height="16"'),
  filter: I('<path d="M4 6h16M7 12h10M10 18h4"/>', 'width="18" height="18"'),
  sparkle: `<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9z"/></svg>`,
  history: I('<path d="M4 5h11a4 4 0 0 1 4 4v11H8a4 4 0 0 1-4-4z"/><path d="M8 9h7M8 13h5"/>', 'width="18" height="18"'),
  ticket: I('<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/>', 'width="16" height="16"'),
};

export function tabs(on = 'League') {
  const t = [['Club', ic.home], ['Squad', ic.users], ['League', ic.league], ['Business', ic.brief], ['More', ic.more]];
  return `<div class="tabs">${t.map(([n, i]) => `<div class="${n === on ? 'on' : ''}">${i}<span>${n}</span></div>`).join('')}</div><div class="homebar"></div><div class="proto">PROTOTYPE · S4</div>`;
}
export const status = () => `<div class="status"><span>9:41</span><div class="di"></div><span class="bat"><svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg width="26" height="13" viewBox="0 0 26 13"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="18" height="9" rx="2" fill="currentColor"/><rect x="24" y="4" width="1.6" height="5" rx=".8" fill="currentColor" opacity=".5"/></svg></span></div>`;

// Crest: port of S1 crest.js (shield, band below initials, enamel sheen). Club = S1 CLUB.
let cuid = 0;
export function crest(size = 44, primary = '#7A2E8E', secondary = '#FFD466', label = 'TBR') {
  const id = 'cr' + (cuid++); const d = 'M12 9 H88 V47 C88 72 70 86 50 95 C30 86 12 72 12 47 Z';
  const showText = size > 28 && label; const t = label.slice(0, 3).toUpperCase(); const fs = t.length >= 3 ? 25 : 30;
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="flex:none"><defs><clipPath id="${id}"><path d="${d}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
  <path d="${d}" fill="#14213D" opacity=".22" transform="translate(0 4)"/><path d="${d}" fill="${primary}"/><g clip-path="url(#${id})"><rect x="16" y="${showText ? 60 : 44}" width="68" height="11" fill="${secondary}"/><rect width="100" height="100" fill="url(#${id}g)"/></g>
  <path d="${d}" fill="none" stroke="${secondary}" stroke-width="7" stroke-linejoin="round"/>${showText ? `<text x="50" y="51" text-anchor="middle" font-family="Inter" font-weight="800" font-size="${fs}" letter-spacing="0.5" fill="${secondary}">${t}</text>` : ''}</svg>`;
}
export const coin = (s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#F4C430" stroke="#C99A0E" stroke-width="2"/><text x="12" y="16.5" text-anchor="middle" font-family="Inter" font-weight="800" font-size="12" fill="#7A5A00">$</text></svg>`;

export function hdr({ kicker = 'LEAGUE · DIV 2', name = 'Testbridge Rovers', cash = '$701.9K', net = '+$2,071', md = 'MATCHDAY 1201', t = '4:58', pills = true, frac = 0.06 } = {}) {
  net = net.replace('/min', '');
  return `${status()}<div class="hdr"><div class="row">${crest(46)}<div style="flex:1;min-width:0"><div class="kick">${kicker}</div><div class="name">${name}</div></div><div class="cash">${coin(21)}<span>${cash.replace('$', '')}</span></div></div>
  ${pills ? `<div class="pills"><div class="pill">NET <span class="net">${net}<small>/min</small></span></div><div class="pill"><span style="color:var(--gold)">${md}</span><b>${t}</b><div class="hb"><i style="width:${frac * 100}%"></i></div></div></div>` : ''}</div>`;
}
export function subhdr(title, kicker = '', right = '') {
  return `${status()}<div class="sub"><div class="back">${ic.back}</div><div><div class="k">${kicker}</div><div class="t">${title}</div></div><div class="sp"></div>${right}</div>`;
}

// ---------- Trophy art (own, flat with soft gradient) ----------
const metal = {
  gold: ['#FFE38A', '#E9B93A', '#A97A10'],
  silver: ['#F4F6F9', '#C3CAD4', '#7D8796'],
  bronze: ['#F3C79B', '#C98B52', '#86522A'],
  ghost: ['#E9E9DA', '#DCDCCB', '#C8C8B4'],
};
let gid = 0;
function grad(m) { const k = 'g' + (gid++); const [a, b, c] = metal[m]; return [k, `<linearGradient id="${k}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`]; }
export function cup(m = 'gold', w = 56) { // league trophy: cup with handles
  const [k, g] = grad(m); const d = metal[m][2];
  return `<svg width="${w}" height="${w * 1.15}" viewBox="0 0 60 69"><defs>${g}</defs>
  <path d="M14 8c-8 0-11 4-10 10 1 7 6 11 13 12" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round"/>
  <path d="M46 8c8 0 11 4 10 10-1 7-6 11-13 12" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round"/>
  <path d="M12 4h36v12c0 13-8 21-18 21S12 29 12 16z" fill="url(#${k})"/>
  <path d="M18 8h5v10c0 6 2 10 5 12-6-1-10-6-10-12z" fill="#fff" opacity=".35"/>
  <rect x="26" y="36" width="8" height="12" fill="${d}"/><path d="M19 48h22l3 8H16z" fill="url(#${k})"/><rect x="13" y="56" width="34" height="9" rx="2" fill="${m === 'ghost' ? '#D4D4C0' : '#2A3550'}"/></svg>`;
}
export function plate(m = 'silver', w = 56) { // cup competition: shield/plate
  const [k, g] = grad(m);
  return `<svg width="${w}" height="${w * 1.15}" viewBox="0 0 60 69"><defs>${g}</defs>
  <path d="M30 3 52 10v18c0 17-10 28-22 34C18 56 8 45 8 28V10z" fill="url(#${k})"/>
  <path d="M30 10 45 15v13c0 12-7 20-15 24-8-4-15-12-15-24V15z" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>
  <path d="m30 20 2.6 5.4 6 .7-4.4 4.1 1.1 5.9L30 33.2l-5.3 2.9 1.1-5.9-4.4-4.1 6-.7z" fill="#fff" opacity=".8"/></svg>`;
}
export function bigcup(m = 'gold', w = 56) { // the national cup: tall with lid and big ears
  const [k, g] = grad(m); const d = metal[m][2];
  return `<svg width="${w}" height="${w * 1.3}" viewBox="0 0 60 78"><defs>${g}</defs>
  <ellipse cx="30" cy="5" rx="4" ry="3" fill="url(#${k})"/><path d="M19 9h22l-2 5H21z" fill="url(#${k})"/>
  <path d="M15 14c-11-1-14 13-2 18M45 14c11-1 14 13 2 18" fill="none" stroke="${d}" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M14 14h32c0 16-5 26-16 28-11-2-16-12-16-28z" fill="url(#${k})"/><path d="M20 17h4c0 9 2 15 6 20-7-2-10-9-10-20z" fill="#fff" opacity=".35"/>
  <rect x="27" y="42" width="6" height="11" fill="${d}"/><path d="M18 53h24l3 9H15z" fill="url(#${k})"/><rect x="12" y="62" width="36" height="12" rx="2" fill="${m === 'ghost' ? '#D4D4C0' : '#2A3550'}"/></svg>`;
}
export function medal(m = 'gold', w = 40) {
  const [k, g] = grad(m);
  return `<svg width="${w}" height="${w * 1.4}" viewBox="0 0 40 56"><defs>${g}</defs><path d="M10 0h8l4 18h-8zM30 0h-8l-4 18h8z" fill="var(--club)"/><path d="M14 0h4l4 18h-4z" fill="var(--club2)"/><circle cx="20" cy="36" r="16" fill="url(#${k})"/><circle cx="20" cy="36" r="11" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/></svg>`;
}

// Stadium ring badge: top-down schematic, 10 rings, built rings filled.
export function ringBadge(built = 3, size = 120, { next = true, dark = false } = {}) {
  const n = 10; let s = '';
  const cx = 60, cy = 60;
  for (let i = n; i >= 1; i--) {
    const rx = 22 + i * 3.6, ry = 15 + i * 3.6;
    const on = i <= built, isNext = next && i === built + 1;
    const fill = on ? (i % 2 ? 'var(--club)' : '#23944f') : 'none';
    const stroke = on ? 'rgba(0,0,0,.18)' : isNext ? 'var(--gold)' : (dark ? 'rgba(255,255,255,.22)' : 'rgba(20,33,61,.22)');
    s += `<rect x="${cx - rx}" y="${cy - ry}" width="${rx * 2}" height="${ry * 2}" rx="${ry * 0.92}" fill="${fill}" stroke="${stroke}" stroke-width="${isNext ? 2 : 1}" ${!on && !isNext ? 'stroke-dasharray="2 2.5"' : ''}/>`;
  }
  s += `<rect x="${cx - 22}" y="${cy - 15}" width="44" height="30" rx="5" fill="#3FA35B" stroke="#fff" stroke-width="1"/><line x1="${cx}" y1="${cy - 15}" x2="${cx}" y2="${cy + 15}" stroke="#fff" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="5" fill="none" stroke="#fff" stroke-width="1"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120">${s}</svg>`;
}

export const chrome = () => `<div class="homebar"></div><div class="proto">PROTOTYPE · S4</div>`;
export function page(body, extraCss = '') {
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../../S1-identitet/tokens.css"><style>${CSS}${extraCss}</style></head><body>${body}</body></html>`;
}
export function writeOut(file, html) { fs.writeFileSync(path.join(HERE, file), html); }
