// Generates the age/squad prototypes (HTML) and renders PNGs with Playwright.
const fs = require('fs');
const path = require('path');
const OUT = '/home/user/fci-nextgen/CLAUDE_REVIEW/next-gen/plan/prototypes/alder';

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,system-ui,sans-serif;background:#d9dccb;-webkit-font-smoothing:antialiased}
.phone{width:390px;height:844px;background:#EEF1E2;position:relative;overflow:hidden;color:#14213D}
.status{height:47px;display:flex;justify-content:space-between;align-items:flex-end;padding:0 28px 6px;font-weight:600;font-size:15px;color:#FFF8EC}
.header{background:#14213D;padding:0 14px 12px;border-bottom-left-radius:26px;border-bottom-right-radius:26px}
.row{display:flex;align-items:center;gap:8px}
.kicker{font-weight:700;font-size:11px;letter-spacing:1.6px}
.clubname{font-weight:700;font-size:19px;color:#FFF8EC}
.cash{font-weight:700;font-size:24px;color:#F4C430;font-variant-numeric:tabular-nums}
.content{padding:12px 14px 110px;display:flex;flex-direction:column;gap:10px}
.card{background:#FFFBF0;border-radius:18px;border:1px solid #D6D6BE;border-bottom-width:3px;padding:12px 14px;display:flex;flex-direction:column;gap:8px}
.card.dark{background:#14213D;border-color:#24345E;color:#FFF8EC}
.ck{font-weight:700;font-size:11px;letter-spacing:1.6px;color:#1B7A43;text-transform:uppercase}
.h{font-weight:700;font-size:16px}
.muted{font-size:13px;line-height:18px;color:#5E6253}
.small{font-size:12px;color:#5E6253}
.tiny{font-size:11px;color:#5E6253}
.btn{border-radius:999px;padding:11px 16px;text-align:center;border-bottom:3px solid #12592F;background:#1B7A43;color:#FFF8EC;font-weight:700;font-size:15px}
.btn .sub{display:block;font-weight:500;font-size:11px;opacity:.85}
.btn.ghost{background:#E3E3CF;border-bottom-color:#D6D6BE;color:#14213D}
.btn.gold{background:#F4C430;border-bottom-color:#C99A12;color:#14213D}
.btn.dark{background:#14213D;border-bottom-color:#0A1428;color:#FFF8EC}
.btn.danger{background:#B3261E;border-bottom-color:#7E1A14;color:#FFF8EC}
.btn.soft{background:#FCE0D7;border-bottom-color:#E9B8A8;color:#B3261E}
.btn.off{background:#CDD0C4;border-bottom-color:#B3B7A8;color:#4F5346}
.btn.small{padding:7px 12px;font-size:13px}
.seg{display:flex;background:#E3E3CF;border-radius:999px;padding:3px}
.seg div{flex:1;text-align:center;padding:6px 0;border-radius:999px;font-weight:600;font-size:12px;color:#5E6253;line-height:14px}
.seg .on{background:#14213D;color:#FFF8EC}
.chip{display:inline-block;border-radius:999px;padding:2px 7px;font-weight:700;font-size:9.5px;letter-spacing:.8px;white-space:nowrap}
.tabbar{position:absolute;left:0;right:0;bottom:0;height:84px;background:rgba(255,251,240,.94);border-top:1px solid #D6D6BE;display:flex;justify-content:space-around;padding-top:8px;backdrop-filter:blur(12px)}
.tab{display:flex;flex-direction:column;align-items:center;gap:3px;font-weight:600;font-size:11px;color:#5E6253;width:70px}
.tab.on{color:#1B7A43}
.tab svg{width:24px;height:24px}
.back{color:#F4C430;font-weight:700;font-size:15px}
.note{position:absolute;left:50%;transform:translateX(-50%);top:3px;white-space:nowrap;background:#14213DCC;color:#FFF8EC;font-size:9px;font-weight:600;padding:3px 8px;border-radius:8px;letter-spacing:.5px;z-index:50}
.lv{width:34px;height:34px;border-radius:17px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;flex-shrink:0}
.pr{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #E6E6D2;min-height:56px}
.pr:first-child{border-top:none}
.pr .nm{font-weight:600;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pr .mt{font-size:12px;color:#5E6253;font-variant-numeric:tabular-nums}
.sellb{min-width:74px;height:44px;border-radius:14px;background:#FCE0D7;color:#B3261E;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;font-size:13px;border-bottom:3px solid #E9B8A8;flex-shrink:0}
.sellb .v{font-size:11px;font-weight:600;font-variant-numeric:tabular-nums}
.promb{min-width:74px;height:44px;border-radius:14px;background:#1B7A43;color:#FFF8EC;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;font-size:13px;border-bottom:3px solid #12592F;flex-shrink:0}
.promb .v{font-size:10.5px;font-weight:600}
.grouph{display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:10.5px;letter-spacing:1.4px;color:#5E6253;padding:6px 0 2px}
.pips{display:flex;gap:3px;flex-wrap:nowrap}
.pip{width:10px;height:14px;border-radius:3px}
.overlay{position:absolute;inset:0;background:rgba(20,33,61,.48);z-index:20}
.sheet{position:absolute;left:0;right:0;bottom:0;background:#FFFBF0;border-top-left-radius:26px;border-top-right-radius:26px;z-index:30;padding:8px 16px 34px;display:flex;flex-direction:column;gap:10px;box-shadow:0 -8px 30px rgba(0,0,0,.25)}
.grab{width:40px;height:5px;border-radius:3px;background:#CDD0C4;margin:0 auto 4px}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tile{background:#EEF1E2;border-radius:14px;padding:8px 10px}
.tile .l{font-weight:700;font-size:9.5px;letter-spacing:1.2px;color:#5E6253}
.tile .b{font-size:12px;color:#5E6253;font-variant-numeric:tabular-nums}
.tile .a{font-weight:700;font-size:17px;font-variant-numeric:tabular-nums}
.pos{color:#2E7F45}.neg{color:#B3261E}
.footer{position:absolute;left:0;right:0;bottom:84px;background:#FFFBF0;border-top:1px solid #D6D6BE;padding:10px 14px 12px;z-index:10;box-shadow:0 -6px 18px rgba(20,33,61,.12);display:flex;flex-direction:column;gap:8px}
.cb{width:24px;height:24px;border-radius:7px;border:2px solid #B3B7A8;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-weight:800;font-size:14px;color:#FFF8EC}
.cb.on{background:#B3261E;border-color:#B3261E}
.cb.ong{background:#1B7A43;border-color:#1B7A43}
.toast{position:absolute;left:12px;right:12px;bottom:96px;background:#14213D;color:#FFF8EC;border-radius:16px;padding:10px 12px;z-index:40;display:flex;align-items:center;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,.3)}
.hl{background:#FFF0BF;border-radius:12px;margin:0 -6px;padding-left:6px;padding-right:6px}
.flag{font-size:11px;color:#5E6253;font-weight:500}
.sect{font-weight:800;font-size:17px;display:flex;align-items:center;gap:8px}
.av{width:44px;height:44px;border-radius:22px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;color:#FFF8EC;border:3px solid #F4C430}
`;

const DEPT = ['#F4C430', '#FF8A3D', '#E4482F', '#4F7CFF', '#14213D'];
const DL = ['C', 'Y', 'T', 'A', 'S'];
const CHIP = {
  ready: ['#DDF2E3', '#12592F', 'READY ↑'],
  agelimit: ['#FFF0BF', '#6B4E00', 'AGE LIMIT'],
  veteran: ['#E3E3CF', '#4F5346', 'VETERAN'],
  retiring: ['#FCE0D7', '#B3261E', 'LAST SEASON'],
  new: ['#14213D', '#FFF8EC', 'NEW'],
  noslot: ['#FCE0D7', '#B3261E', 'NO SLOT'],
  home: ['#DCEFD2', '#12592F', 'HOMEGROWN'],
  xi: ['#14213D', '#F4C430', 'XI'],
  trans: ['#E8E4F7', '#4A3A8C', 'TRANSITION'],
  nomatch: ['#E3E3CF', '#4F5346', 'NO MATCHES'],
  legend: ['#F4C430', '#14213D', '★ LEGEND'],
};
const POS = { GK: ['#D8F0F2', '#0B5F66'], DEF: ['#E1E8F5', '#1F3B73'], MID: ['#DCEFD2', '#12592F'], FWD: ['#FDE7C8', '#8A4A00'] };
const pos = (k, soft) => k ? `<span class="chip" style="${soft ? `background:transparent;border:1.5px dashed ${POS[k][1]}88;color:${POS[k][1]};padding:1px 6px` : `background:${POS[k][0]};color:${POS[k][1]}`};font-size:10px;letter-spacing:.6px">${soft ? '~' : ''}${k}</span>` : '';
const chip = (k, txt) => { const [b, f, t] = CHIP[k]; return `<span class="chip" style="background:${b};color:${f}">${txt ?? t}</span>`; };
const lv = (n, d = 4) => `<div class="lv" style="background:${DEPT[d]};color:${d >= 3 ? '#FFF8EC' : '#14213D'}">${n}</div>`;

const crest = `<svg width="40" height="40" viewBox="0 0 100 100" aria-hidden="true">
  <path d="M10 8 L90 8 L90 48 C90 74 70 88 50 96 C30 88 10 74 10 48 Z" fill="#14213D" opacity=".25" transform="translate(4,5)"/>
  <path d="M10 8 L90 8 L90 48 C90 74 70 88 50 96 C30 88 10 74 10 48 Z" fill="#2E86DE" stroke="#F4C430" stroke-width="7" stroke-linejoin="round"/>
  <rect x="22" y="44" width="56" height="7" fill="#F4C430" opacity=".55"/>
  <text x="50" y="40" font-family="Inter" font-weight="800" font-size="22" fill="#FFFBF0" text-anchor="middle">HAR</text></svg>`;

function header({ kicker, back, cash = '$48.2K', extra = '' }) {
  return `<div class="header"><div class="status"><span>9:41</span><span>●●● ▮</span></div>
  ${back ? `<div class="row" style="margin-top:2px"><span class="back">‹ ${back}</span></div>` : ''}
  <div class="row" style="margin-top:6px">${crest}
    <div style="flex:1;margin-left:6px"><div class="kicker" style="color:#F4C430">${kicker}</div><div class="clubname">Harbourside FC</div></div>
    <div class="cash">${cash}</div></div>${extra}</div>`;
}
const ICONS = {
  Club: '<path d="M3 11 12 4l9 7v9H3z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 20v-6h6v6" fill="none" stroke="currentColor" stroke-width="2"/>',
  Squad: '<circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="9" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M16 14c3 0 6 2 6 5" fill="none" stroke="currentColor" stroke-width="2"/>',
  League: '<path d="M7 4h10v5a5 5 0 0 1-10 0z M7 6H4a3 3 0 0 0 3 4 M17 6h3a3 3 0 0 1-3 4 M12 14v4 M8 20h8" fill="none" stroke="currentColor" stroke-width="2"/>',
  Business: '<rect x="3" y="7" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="2"/>',
  More: '<circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/>',
};
const tabbar = (on = 'Squad') => `<div class="tabbar">${Object.keys(ICONS).map(k => `<div class="tab ${k === on ? 'on' : ''}"><svg viewBox="0 0 24 24">${ICONS[k]}</svg>${k}</div>`).join('')}</div>`;

function page(title, note, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<meta name="viewport" content="width=390"><style>${CSS}</style></head><body>
<div class="phone">${body}<div class="note">PROTOTYPE · ${note} · PLACEHOLDER NUMBERS</div></div></body></html>`;
}

// Department segment with counts and "needs you" badges.
function deptSeg(active, counts = ['38', '22', '14', '17', '23/25'], badges = [0, 0, 0, 3, 1]) {
  const names = ['Children', 'Youth', 'Talent', 'Academy', 'Senior'];
  return `<div class="seg" style="padding:3px">${names.map((n, i) => `<div class="${i === active ? 'on' : ''}" style="position:relative;padding:5px 0">
    <span style="font-size:11.5px">${n}</span><br><span style="font-size:10.5px;font-weight:700;opacity:.8;font-variant-numeric:tabular-nums">${counts[i]}</span>
    ${badges[i] ? `<span style="position:absolute;top:-4px;right:2px;min-width:17px;height:17px;border-radius:9px;background:${i === 4 ? '#B3261E' : '#1B7A43'};color:#FFF8EC;font-size:10px;font-weight:800;line-height:17px;padding:0 4px">${badges[i]}</span>` : ''}</div>`).join('')}</div>`;
}

// Senior capacity card: 25 pips + incoming from Academy.
function capacity({ used = 23, cap = 25, incoming = 3, trans = 0, strength = '74.2', wages = '$412/min', hi = false, posData = null, tips = '' }) {
  let pips = '';
  for (let i = 0; i < cap; i++) pips += `<div class="pip" style="background:${i < used ? '#14213D' : '#FFFBF0'};border:${i < used ? 'none' : '2px solid #1B7A43'}"></div>`;
  const free = cap - used;
  const short = Math.max(0, incoming - free);
  return `<div class="card" style="gap:7px;${hi ? 'box-shadow:0 0 0 3px #F4C430' : ''}">
    <div class="row" style="justify-content:space-between"><div class="ck" style="color:#14213D">Senior squad</div>
      <div style="font-weight:800;font-size:20px;font-variant-numeric:tabular-nums">${used}<span style="color:#5E6253;font-size:15px">/${cap}</span></div></div>
    <div class="pips">${pips}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap">
      <span class="small"><b style="color:#1B7A43">${free} free</b></span><span class="small">·</span>
      <span class="small"><b style="color:#4F7CFF">${incoming} ready in Academy</b></span>
      ${short ? `<span class="chip" style="background:#FCE0D7;color:#B3261E">${short} WITHOUT SLOT</span>` : `<span class="chip" style="background:#DDF2E3;color:#12592F">ALL FIT</span>`}
      ${trans ? `<span class="chip" style="background:#E8E4F7;color:#4A3A8C">+${trans} IN TRANSITION</span>` : ''}
    </div>
    <div class="row" style="justify-content:space-between;border-top:1px solid #E6E6D2;padding-top:6px">
      <span class="small">Strength <b style="color:#14213D">${strength}</b></span><span class="small">Wages <b style="color:#14213D">${wages}</b></span><span class="small"><b style="color:#B3261E">2</b> retiring</span></div>
    ${posData === false ? '' : posStrip(posData || undefined)}${tips}
  </div>`;
}

// Position filter (All/GK/DEF/MID/FWD) + one sort button (menu) + Select.
function sortBar(active = 'Level', extra = '', filt = 'All') {
  const opts = ['All', 'GK', 'DEF', 'MID', 'FWD'];
  return `<div class="row" style="justify-content:space-between;gap:6px">
    <div class="seg" style="flex:1;padding:2px">${opts.map(o => `<div class="${o === filt ? 'on' : ''}" style="padding:7px 0;font-size:11.5px">${o}</div>`).join('')}</div>
    <span style="padding:7px 9px;border-radius:999px;font-weight:700;font-size:12px;background:#E3E3CF;white-space:nowrap">⇅ ${active}</span>
    ${extra || `<span style="padding:6px 9px;border-radius:999px;font-weight:700;font-size:12px;border:2px solid #14213D">Select</span>`}</div>`;
}

// Position strip: count + strength per position, weakest highlighted.
function posStrip(data = [['GK', 2, 52, 1], ['DEF', 8, 61], ['MID', 8, 64], ['FWD', 5, 58]], label = 'Positions · count · strength') {
  return `<div><div class="tiny" style="font-weight:700;letter-spacing:1px;margin-bottom:4px">${label.toUpperCase()}</div>
  <div style="display:flex;gap:4px">${data.map(([k, n, st, weak]) => `<div style="flex:1;border-radius:12px;padding:5px 6px;background:${weak ? '#FFF0BF' : POS[k][0]};${weak ? 'box-shadow:inset 0 0 0 2px #C99A12' : ''}">
    <div class="row" style="justify-content:space-between"><b style="font-size:11px;color:${POS[k][1]};letter-spacing:.6px">${k}</b><span style="font-size:11px;font-weight:700;color:#5E6253">${n}</span></div>
    <div style="font-weight:800;font-size:18px;font-variant-numeric:tabular-nums;color:#14213D">${st}${weak ? '<span style="font-size:11px;color:#8A4A00"> ▼</span>' : ''}</div>
    <div style="height:4px;border-radius:2px;background:#FFFFFF99"><div style="width:${st}%;height:4px;border-radius:2px;background:${weak ? '#C99A12' : POS[k][1]}"></div></div></div>`).join('')}</div></div>`;
}
const tip = (icon, html, action) => `<div class="row" style="gap:8px;background:#EEF1E2;border-radius:12px;padding:7px 9px;align-items:center">
  <span style="font-size:14px">${icon}</span><div class="small" style="flex:1;line-height:16px;color:#14213D">${html}</div>${action ? `<span style="padding:7px 10px;border-radius:999px;background:#1B7A43;color:#FFF8EC;font-weight:700;font-size:12px;white-space:nowrap;border-bottom:2px solid #12592F">${action}</span>` : ''}</div>`;

// One senior row.
function srow(p, opt = {}) {
  const chips = (p.chips || []).map(k => chip(k)).join(' ');
  const left = opt.select ? `<div class="cb ${p.sel ? 'on' : ''}">${p.sel ? '✓' : ''}</div>` : '';
  const right = opt.select ? `<div style="text-align:right;min-width:64px"><div style="font-weight:700;font-size:14px;font-variant-numeric:tabular-nums">${p.val}</div><div class="tiny">value</div></div>`
    : `<div class="sellb">Sell<span class="v">${p.val}</span></div>`;
  return `<div class="pr ${p.hl ? 'hl' : ''}" style="${p.sel ? 'background:#FCE0D7;margin:0 -6px;padding-left:6px;padding-right:6px;border-radius:12px' : ''}">${left}${lv(p.lv, p.d ?? 4)}
    <div style="flex:1;min-width:0"><div class="row" style="gap:5px">${pos(p.pos)}<span class="nm">${p.name}</span><span class="flag">${p.nat}</span>${p.xi ? chip('xi') : ''}</div>
    <div class="mt"><b style="color:#14213D">${p.age} y</b> · ${p.wage}/min${chips ? ' ' : ''}</div>${chips ? `<div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap">${chips}</div>` : ''}</div>${right}</div>`;
}

const SENIORS = [
  { lv: 52, name: 'Aksel Thorsen', nat: 'DK', pos: 'FWD', age: 27, wage: '$26', val: '$9.4K', xi: 1, chips: ['home'] },
  { lv: 49, name: 'Oscar Lindholm', nat: 'DK', pos: 'MID', age: 32, wage: '$31', val: '$4.6K', xi: 1, chips: ['veteran'] },
  { lv: 47, name: 'Felix Aurand', nat: 'DE', pos: 'DEF', age: 24, wage: '$21', val: '$8.8K', xi: 1 },
  { lv: 45, name: 'Gareth Vale', nat: 'GB', pos: 'GK', age: 36, wage: '$34', val: '$1.2K', xi: 1, chips: ['retiring'] },
  { lv: 44, name: 'Noah Brightwater', nat: 'GB', pos: 'MID', age: 20, wage: '$15', val: '$8.1K', xi: 1, chips: ['new', 'home'] },
  { lv: 42, name: 'Mads Kirkegaard', nat: 'DK', pos: 'DEF', age: 30, wage: '$24', val: '$6.1K', xi: 1 },
  { lv: 41, name: 'Ruben Haas', nat: 'NL', pos: 'DEF', age: 33, wage: '$27', val: '$2.4K', xi: 1, chips: ['veteran'] },
];
const BENCH = [
  { lv: 34, name: 'Liam Hartwell', nat: 'GB', pos: 'MID', age: 29, wage: '$18', val: '$4.1K' },
  { lv: 33, name: 'Jonas Engell', nat: 'DK', pos: 'DEF', age: 35, wage: '$22', val: '$0.9K', chips: ['retiring'] },
  { lv: 31, name: 'Elias Morrow', nat: 'SE', pos: 'FWD', age: 22, wage: '$12', val: '$4.9K' },
  { lv: 30, name: 'Tobias Kragh', nat: 'DK', pos: 'GK', age: 34, wage: '$19', val: '$1.1K', chips: ['veteran'] },
];

const listCard = (rows, opt = {}) => `<div class="card" style="gap:0;padding:6px 14px">
  <div class="grouph"><span>STARTING XI · 11</span><span>best 11 play automatically</span></div>
  ${rows.xi.map(p => srow(p, opt)).join('')}
  <div class="grouph" style="border-top:2px solid #D6D6BE;margin-top:4px;padding-top:8px"><span>SQUAD · 12</span><span></span></div>
  ${rows.bench.map(p => srow(p, opt)).join('')}</div>`;

const GKTIP = tip('🧤', '<b>GK is weak.</b> Vale (36) retires this season · Rask (Academy GK) ready in ~1 season.', 'Train GKs first') + `<div class="row" style="justify-content:space-between"><span class="tiny">+2: four seniors 33+ · no FWD in Talent</span><span style="font-weight:700;font-size:12px;color:#1B7A43">Tips ›</span></div>`;
const files = {};

// 01 Senior overview -----------------------------------------------------------
files['01-trup-senior'] = page('Squad Senior', 'ALDER · SQUAD SENIOR', `
${header({ kicker: 'SQUAD · DIV 3 · MD 8/12' })}
<div class="content" style="padding-top:10px">
  ${deptSeg(4)}
  ${capacity({ tips: GKTIP })}
  ${sortBar('Level')}
  ${listCard({ xi: SENIORS, bench: BENCH })}
</div>${tabbar()}`);

// 02 Quick sell sheet --------------------------------------------------------------
const sellSheet = `<div class="overlay"></div><div class="sheet">
  <div class="grab"></div>
  <div class="row" style="gap:12px">${lv(42)}<div style="flex:1"><div class="kicker" style="color:#B3261E">SELL PLAYER · FINAL</div>
    <div style="font-weight:800;font-size:20px">Mads Kirkegaard</div><div class="small">30 y · Level 42 · Starting XI · 9 seasons at the club</div></div></div>
  <div style="background:#14213D;color:#FFF8EC;border-radius:16px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center">
    <div><div class="kicker" style="color:#F4C430;font-size:10px">FIXED PRICE · PAID NOW</div><div style="font-weight:800;font-size:28px;font-variant-numeric:tabular-nums">$6,100</div></div>
    <div style="text-align:right" class="tiny"><span style="color:#CFE6E0">No bids, no waiting.<br>Price shown = price paid.</span></div></div>
  <div class="tiles">
    <div class="tile"><div class="l">CASH</div><div class="b">$48.2K →</div><div class="a pos">$54.3K</div></div>
    <div class="tile"><div class="l">SENIOR SQUAD</div><div class="b">23/25 →</div><div class="a">22/25 <span style="font-size:12px;color:#1B7A43">3 free</span></div></div>
    <div class="tile"><div class="l">WAGES</div><div class="b">$412/min →</div><div class="a pos">$388/min</div></div>
    <div class="tile"><div class="l">TEAM STRENGTH</div><div class="b">74.2 →</div><div class="a neg">73.1 ▼</div></div>
  </div>
  <div class="small" style="background:#EEF1E2;border-radius:12px;padding:8px 10px">${pos('DEF')} DEF 8 → 7 · strength 61 → 59. ↺ <b style="color:#14213D">Liam Hartwell</b> (MID, Lv 34) moves into the XI; the match engine fills the line-up itself. Academy ready: 3 → all fit.</div>
  <div class="row" style="gap:10px;margin-top:2px">
    <div class="btn ghost" style="flex:1">Cancel</div>
    <div class="btn danger" style="flex:1.6">Confirm sale<span class="sub">+$6,100 · leaves for good</span></div></div>
</div>`;
files['02-hurtigsalg-bekraeft'] = page('Quick sell confirm', 'ALDER · SELL TAP 2/2', `
${header({ kicker: 'SQUAD · DIV 3 · MD 8/12' })}
<div class="content" style="padding-top:10px">
  ${deptSeg(4)}
  ${capacity({})}
  ${sortBar('Level')}
  ${listCard({ xi: SENIORS.map(p => p.name === 'Mads Kirkegaard' ? { ...p, hl: 1 } : p), bench: BENCH })}
</div>${tabbar()}${sellSheet}`);

// 03 After sale --------------------------------------------------------------------
const XI2 = SENIORS.filter(p => p.name !== 'Mads Kirkegaard').concat([{ ...BENCH[0], xi: 1, hl: 1, chips: [] }]);
files['03-efter-salg'] = page('After sale', 'ALDER · AFTER SALE', `
${header({ kicker: 'SQUAD · DIV 3 · MD 8/12', cash: '<span style="background:#1B7A4355;border-radius:10px;padding:0 6px">$54.3K</span>' })}
<div class="content" style="padding-top:10px">
  ${deptSeg(4, ['38', '22', '14', '17', '22/25'], [0, 0, 0, 3, 1])}
  ${capacity({ posData: [['GK', 2, 52, 1], ['DEF', 7, 59], ['MID', 8, 64], ['FWD', 5, 58]], used: 22, strength: '73.1 <span style="color:#B3261E">▼1.1</span>', wages: '$388/min <span style="color:#2E7F45">▼24</span>', hi: true })}
  ${sortBar('Level')}
  ${listCard({ xi: XI2, bench: BENCH.slice(1) })}
</div>${tabbar()}
<div class="toast"><div style="width:30px;height:30px;border-radius:15px;background:#1B7A43;display:flex;align-items:center;justify-content:center;font-weight:800">$</div>
  <div style="flex:1"><div style="font-weight:700;font-size:14px">Mads Kirkegaard sold · +$6,100</div><div style="font-size:12px;color:#CFE6E0">Liam Hartwell joins the XI · 3 Senior slots free</div>
  <div style="height:3px;background:#24345E;border-radius:2px;margin-top:6px"><div style="width:62%;height:3px;background:#F4C430;border-radius:2px"></div></div></div>
  <div style="border:2px solid #F4C430;color:#F4C430;font-weight:800;font-size:14px;border-radius:999px;padding:8px 14px">Undo 3s</div></div>`);

// 04 Bulk mode ---------------------------------------------------------------------
const selXI = SENIORS.map(p => p.name === 'Gareth Vale' ? { ...p, sel: 1 } : p);
const selB = BENCH.map(p => (p.name === 'Jonas Engell' || p.name === 'Tobias Kragh') ? { ...p, sel: 1 } : p);
files['04-massesalg'] = page('Bulk sell', 'ALDER · BULK SELL', `
${header({ kicker: 'SQUAD · BULK SELL' })}
<div class="content" style="padding-top:10px;padding-bottom:300px">
  <div class="card" style="gap:6px;padding:10px 12px"><div class="row" style="justify-content:space-between"><span class="ck" style="color:#14213D">Quick select</span><span style="font-weight:700;font-size:13px;color:#1B7A43">Done</span></div>
  <div class="row" style="gap:6px;flex-wrap:nowrap">
    <span style="padding:7px 10px;border-radius:999px;font-weight:700;font-size:12px;background:#FCE0D7;color:#B3261E;white-space:nowrap">✓ Last season (2)</span>
    <span style="padding:7px 10px;border-radius:999px;font-weight:600;font-size:12px;background:#E3E3CF;white-space:nowrap">33+ (4)</span>
    <span style="padding:7px 10px;border-radius:999px;font-weight:600;font-size:12px;background:#E3E3CF;white-space:nowrap">Lowest (3)</span>
    <span style="padding:7px 10px;border-radius:999px;font-weight:600;font-size:12px;background:#E3E3CF">Clear</span></div></div>
  ${sortBar('Status', `<span style="padding:6px 10px;border-radius:999px;font-weight:700;font-size:12px;background:#14213D;color:#FFF8EC">3 selected</span>`)}
  <div class="card" style="gap:0;padding:6px 14px"><div class="grouph"><span>SELECTED · 3</span><span>tap a row to toggle</span></div>
  ${[...selXI, ...selB].filter(p => p.sel).map(p => srow(p, { select: true })).join('')}
  <div class="grouph" style="border-top:2px solid #D6D6BE;margin-top:4px;padding-top:8px"><span>OTHERS · 20</span><span></span></div>
  ${[...selXI, ...selB].filter(p => !p.sel).map(p => srow(p, { select: true })).join('')}</div>
</div>
<div class="footer">
  <div class="row" style="justify-content:space-between"><div><div class="kicker" style="color:#B3261E;font-size:10px">SELL 3 PLAYERS · FIXED PRICES</div>
    <div style="font-weight:800;font-size:24px;font-variant-numeric:tabular-nums">+$3,200</div></div>
    <div class="small" style="text-align:right">Gareth Vale, Jonas Engell,<br>Tobias Kragh</div></div>
  <div class="tiles" style="grid-template-columns:1fr 1fr 1fr">
    <div class="tile"><div class="l">SQUAD</div><div class="a" style="font-size:15px">23 → 20</div><div class="b" style="color:#1B7A43">5 free</div></div>
    <div class="tile"><div class="l">WAGES</div><div class="a pos" style="font-size:15px">−$75/min</div><div class="b">$412 → $337</div></div>
    <div class="tile"><div class="l">STRENGTH</div><div class="a neg" style="font-size:15px">74.2 → 71.8</div><div class="b">1 from XI</div></div></div>
  <div class="small" style="color:#6B4E00;background:#FFF0BF;border-radius:10px;padding:6px 9px">🧤 <b>No goalkeeper left</b> (GK 2 → 0). An outfield player will play in goal at lower strength until you promote or sign one. You can still sell.</div>
  <div class="btn danger">Sell 3 players · $3,200<span class="sub">Next: one confirmation (2 retire anyway: +$2,100 vs $0)</span></div>
</div>${tabbar()}`);

// 05 Academy -----------------------------------------------------------------------
function arow(p) {
  const chips = (p.chips || []).map(k => chip(k)).join(' ');
  const prog = p.ready ? '' : `<div class="row" style="gap:6px;margin-top:4px"><div style="flex:1;height:6px;border-radius:3px;background:#E3E3CF"><div style="width:${Math.round(p.lv / 15 * 100)}%;height:6px;border-radius:3px;background:#4F7CFF"></div></div><span class="tiny" style="font-variant-numeric:tabular-nums">Lv ${p.lv}/15</span></div>`;
  const right = p.ready ? `<div style="display:flex;flex-direction:column;gap:6px"><div class="promb">Promote<span class="v">→ Senior</span></div></div>` : `<div class="sellb" style="min-width:64px;background:#EEF1E2;color:#5E6253;border-bottom-color:#D6D6BE">Sell<span class="v">${p.val}</span></div>`;
  return `<div class="pr">${lv(p.lv, 3)}<div style="flex:1;min-width:0"><div class="row" style="gap:5px">${pos(p.pos)}<span class="nm">${p.name}</span><span class="flag">${p.nat}</span></div>
  <div class="mt"><b style="color:#14213D">${p.age} y</b> · fee +$0.5/min · value ${p.val}</div>${chips ? `<div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap">${chips}</div>` : ''}${prog}</div>${right}</div>`;
}
const ACAD = [
  { lv: 15, name: 'Theo Whitlock', nat: 'GB', pos: 'MID', age: 18, val: '$3.1K', ready: 1, chips: ['ready', 'agelimit'] },
  { lv: 15, name: 'Emil Sand', nat: 'SE', pos: 'DEF', age: 18, val: '$2.6K', ready: 1, chips: ['ready', 'agelimit'] },
  { lv: 15, name: 'Malthe Kjærgaard', nat: 'DK', pos: 'FWD', age: 17, val: '$3.4K', ready: 1, chips: ['ready', 'home'] },
  { lv: 13, name: 'Jakob Rask', nat: 'DK', pos: 'GK', age: 18, val: '$1.9K', chips: ['agelimit'] },
  { lv: 11, name: 'Luca Brenner', nat: 'DE', pos: 'DEF', age: 17, val: '$1.6K' },
  { lv: 9, name: 'Arlo Penrose', nat: 'GB', pos: 'GK', age: 16, val: '$1.2K', chips: ['new'] },
];
files['05-akademi-oprykning'] = page('Academy promote', 'ALDER · ACADEMY CONFLICT', `
${header({ kicker: 'SQUAD · ACADEMY 16–18' })}
<div class="content" style="padding-top:10px;padding-bottom:260px">
  ${deptSeg(3)}
  <div class="card" style="gap:6px;padding:10px 14px">
    <div class="row" style="justify-content:space-between"><div class="ck" style="color:#14213D">Academy · 17/20</div><span class="small">Season ends in <b style="color:#14213D">4 matchdays</b></span></div>
    <div class="row" style="gap:6px;flex-wrap:wrap">${chip('ready', '3 READY ↑')} ${chip('agelimit', '3 TURN 19 AT SEASON END')} ${chip('home', '5 ARRIVING FROM TALENT')}</div>
    <div class="small">Age limit: 18-year-olds must leave the Academy at season end (promote, transition group or sell).</div></div>
  ${sortBar('Status', `<span style="padding:6px 10px;border-radius:999px;font-weight:700;font-size:12px;border:2px solid #14213D">Select</span>`)}
  <div class="card" style="gap:0;padding:6px 14px">
    <div class="grouph"><span>NEEDS YOU · 4</span><span></span></div>
    ${ACAD.slice(0, 4).map(arow).join('')}
    <div class="grouph" style="border-top:2px solid #D6D6BE;margin-top:4px;padding-top:8px"><span>DEVELOPING · 13</span><span>tap to expand</span></div>
    ${ACAD.slice(4).map(arow).join('')}</div>
</div>
<div class="footer">
  <div class="row" style="gap:10px"><div style="width:36px;height:36px;border-radius:18px;background:#FFF0BF;display:flex;align-items:center;justify-content:center;font-weight:800;color:#6B4E00">!</div>
    <div style="flex:1"><div style="font-weight:700;font-size:14px">3 ready · Senior has 2 free slots</div><div class="small">Senior 23/25 · one graduate needs a decision</div></div></div>
  <div class="row" style="gap:8px"><div class="btn ghost" style="flex:1;padding:10px 8px">Promote best 2<span class="sub">Emil Sand waits</span></div>
    <div class="btn" style="flex:1.3;padding:10px 8px">Promote 3 ›<span class="sub">choose how to make room</span></div></div>
</div>${tabbar()}`);

// 06 Make-room decision sheet --------------------------------------------------------
function opt(on, title, sub, conseq, tag) {
  return `<div style="border:2px solid ${on ? '#1B7A43' : '#D6D6BE'};background:${on ? '#F1FAF3' : '#FFFBF0'};border-radius:16px;padding:9px 11px;display:flex;gap:10px;align-items:flex-start">
  <div style="width:22px;height:22px;border-radius:11px;border:2px solid ${on ? '#1B7A43' : '#B3B7A8'};display:flex;align-items:center;justify-content:center;margin-top:2px;flex-shrink:0">${on ? '<div style="width:11px;height:11px;border-radius:6px;background:#1B7A43"></div>' : ''}</div>
  <div style="flex:1"><div class="row" style="justify-content:space-between"><span style="font-weight:700;font-size:14px">${title}</span>${tag || ''}</div><div class="small">${sub}</div><div class="tiny" style="margin-top:3px;font-variant-numeric:tabular-nums">${conseq}</div></div></div>`;
}
files['06-plads-beslutning'] = page('Make room', 'ALDER · MAKE ROOM', `
${header({ kicker: 'SQUAD · ACADEMY 16–18' })}
<div class="content" style="padding-top:10px">${deptSeg(3)}</div>${tabbar()}
<div class="overlay"></div><div class="sheet" style="gap:8px">
  <div class="grab"></div>
  <div class="kicker" style="color:#1B7A43">3 GRADUATES · 2 SENIOR SLOTS</div>
  <div style="font-weight:800;font-size:20px;line-height:24px">How do you make room for the third?</div>
  <div class="row" style="gap:6px">
    ${['Theo Whitlock', 'Malthe Kjærgaard', 'Emil Sand'].map((n, i) => `<div style="flex:1;background:#EEF1E2;border-radius:12px;padding:6px;text-align:center"><div class="lv" style="margin:0 auto;background:#4F7CFF;color:#FFF8EC;width:30px;height:30px">15</div><div style="font-weight:600;font-size:12px;margin-top:3px">${n.split(' ')[0]} ${n.split(' ')[1][0]}.</div><div class="tiny">${[18, 17, 18][i]} y · ${['$3.1K', '$3.4K', '$2.6K'][i]}</div></div>`).join('')}</div>
  ${opt(true, 'Sell a senior', 'Suggested: <b style="color:#14213D">Gareth Vale</b>, 36 · last season · Lv 45', 'Cash +$1,200 · wages −$34/min · GK 2 → 1 · strength 74.2 → 73.6 · all 3 promoted', chip('retiring'))}
  ${opt(false, 'Sell a graduate', '<b style="color:#14213D">Emil Sand</b>, 18 · lowest value of the three', 'Cash +$2,600 · 2 promoted · strength unchanged', '')}
  ${opt(false, 'Transition group', 'Emil Sand waits 1 season · trains, no matches', 'Slots 1/3 · wage $6/min · must leave by end of Season 15', chip('trans', '1 SEASON'))}
  ${opt(false, 'Promote best 2 only', 'Emil Sand stays until season end (4 matchdays)', 'Decide later · he must leave the Academy at 19', '')}
  <div class="row" style="gap:10px;margin-top:2px">
    <div class="btn ghost" style="flex:1">Cancel</div>
    <div class="btn danger" style="flex:2">Sell Vale & promote 3<span class="sub">+$1,200 · 1 sale, 3 promotions</span></div></div>
</div>`);

// 07 Transition group ------------------------------------------------------------------
files['07-overgangsgruppe'] = page('Transition group', 'ALDER · TRANSITION GROUP', `
${header({ kicker: 'SQUAD · DIV 3 · S15 · MD 3/12' })}
<div class="content" style="padding-top:10px">
  ${deptSeg(4, ['36', '24', '15', '16', '25/25'], [0, 0, 0, 1, 1])}
  ${capacity({ used: 25, incoming: 1, trans: 1, strength: '75.0', wages: '$436/min', posData: false })}
  <div class="card" style="background:#F4F1FC;border-color:#CFC6EE;border-bottom-color:#B7ABE3;gap:8px">
    <div class="row" style="justify-content:space-between"><div class="ck" style="color:#4A3A8C">Transition group · 1/3</div><span class="tiny" style="font-weight:700;color:#4A3A8C">NOT PART OF THE 25</span></div>
    <div class="row" style="gap:10px">
      <div style="position:relative;width:56px;height:56px;flex-shrink:0"><svg width="56" height="56" viewBox="0 0 56 56"><circle cx="28" cy="28" r="24" fill="none" stroke="#E3DEF5" stroke-width="6"/><circle cx="28" cy="28" r="24" fill="none" stroke="#6A55C2" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * 24 * 9 / 12).toFixed(1)} 999" transform="rotate(-90 28 28)"/></svg>
        <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font-weight:800;font-size:17px;line-height:17px">9</span><span style="font-size:8.5px;font-weight:700;color:#4A3A8C">MD LEFT</span></div></div>
      <div style="flex:1;min-width:0"><div class="row" style="gap:5px"><span style="font-weight:600;font-size:15px">Emil Sand</span><span class="flag">SE</span></div>
        <div class="mt"><b style="color:#14213D">19 y</b> · Lv 16 · wage $6/min · value $2.6K</div>
        <div style="margin-top:3px;display:flex;gap:4px">${chip('nomatch')} ${chip('trans', 'ENDS SEASON 15')}</div></div></div>
    <div class="small" style="background:#FFFBF0;border-radius:10px;padding:7px 9px">Trains but plays no matches. If no Senior slot is free when the season ends, he is <b style="color:#14213D">sold automatically for $1,950</b> (75% of value).</div>
    <div class="row" style="gap:8px"><div class="btn off" style="flex:1;padding:9px 8px;font-size:14px">Promote<span class="sub">needs 1 free slot</span></div>
      <div class="btn soft" style="flex:1;padding:9px 8px;font-size:14px">Sell now<span class="sub">$2,600 (full value)</span></div></div>
  </div>
  ${sortBar('Status')}
  <div class="card" style="gap:0;padding:6px 14px"><div class="grouph"><span>NEEDS YOU · 2</span><span></span></div>
    ${srow({ lv: 46, name: 'Oscar Lindholm', nat: 'DK', pos: 'MID', age: 33, wage: '$32', val: '$3.9K', xi: 1, chips: ['retiring'] })}
    ${srow({ lv: 32, name: 'Tobias Kragh', nat: 'DK', pos: 'GK', age: 35, wage: '$20', val: '$0.7K', chips: ['veteran'] })}</div>
</div>${tabbar()}`);

// 08 Season end summary ---------------------------------------------------------------
const flow = [['Children', 'Youth', 8, 0, 1], ['Youth', 'Talent', 5, 1, 2], ['Talent', 'Academy', 5, 2, 3], ['Academy', 'Senior', 2, 3, 4]];
const conf = Array.from({ length: 26 }, (_, i) => `<div style="position:absolute;left:${(i * 37) % 380}px;top:${(i * 53) % 150 + 50}px;width:${i % 3 ? 6 : 9}px;height:${i % 2 ? 10 : 6}px;background:${['#F4C430', '#3FA35B', '#FF8A3D', '#FFF8EC', '#4F7CFF'][i % 5]};transform:rotate(${i * 29}deg);border-radius:1px;opacity:.85"></div>`).join('');
files['08-saesonafslutning'] = page('Season review', 'ALDER · SEASON REVIEW', `
<div style="background:linear-gradient(170deg,#14213D 0%,#1d3a6e 70%,#2E86DE 100%);padding:0 16px 18px;position:relative;overflow:hidden;border-bottom-left-radius:26px;border-bottom-right-radius:26px">${conf}
  <div class="status" style="padding:0 12px 6px"><span>9:41</span><span>●●● ▮</span></div>
  <div class="row" style="justify-content:space-between;margin-top:4px;position:relative"><span class="kicker" style="color:#F4C430">SEASON 14 · REVIEW</span><span style="color:#CFE6E0;font-weight:700;font-size:14px">Club Book ›</span></div>
  <div style="color:#FFF8EC;font-weight:800;font-size:27px;line-height:31px;margin-top:8px;position:relative">2nd in Division 3.<br>Promoted! 🏆</div>
  <div class="row" style="gap:6px;margin-top:10px;position:relative;flex-wrap:wrap">
    ${['41 players a year older', '20 moving up', '1 farewell', '+$14.2K sales'].map(t => `<span style="background:#FFFFFF22;color:#FFF8EC;border-radius:999px;padding:5px 10px;font-weight:700;font-size:12px">${t}</span>`).join('')}</div></div>
<div class="content" style="padding-top:12px;padding-bottom:190px;gap:12px">
  <div class="card" style="gap:8px">
    <div class="sect">🎓 Class of Season 14</div>
    <div class="row" style="gap:14px;justify-content:center;padding:4px 0">
      ${[['TW', 'Theo Whitlock', '18 → Senior'], ['MK', 'Malthe Kjærgaard', '17 → Senior']].map(([i, n, s]) => `<div style="text-align:center"><div class="av" style="background:#4F7CFF;margin:0 auto;width:56px;height:56px;border-radius:28px;font-size:17px">${i}</div><div style="font-weight:700;font-size:13px;margin-top:4px">${n}</div><div class="tiny">${s}</div></div>`).join('')}
      <div style="text-align:center"><div class="av" style="background:#E3E3CF;color:#5E6253;border-color:#D6D6BE;margin:0 auto;width:56px;height:56px;border-radius:28px">+18</div><div style="font-weight:700;font-size:13px;margin-top:4px">juniors</div><div class="tiny">moved up</div></div></div>
    ${flow.map(([a, b, n, da, db]) => `<div class="row" style="gap:8px;border-top:1px solid #E6E6D2;padding-top:6px"><span class="lv" style="width:22px;height:22px;font-size:10px;background:${DEPT[da]};color:${da >= 3 ? '#FFF8EC' : '#14213D'}">${DL[da]}</span><span style="font-size:13px;flex:1">${a} → ${b}</span><span style="height:8px;width:${n * 12}px;border-radius:4px;background:${DEPT[db]}"></span><b style="font-size:14px;width:22px;text-align:right">${n}</b></div>`).join('')}
    <div class="tiny">Every player is one year older. 20 moved up automatically by age; no one was lost.</div></div>

  <div class="card" style="gap:8px;border-color:#F4C430;border-bottom-color:#C99A12;background:#FFFBEA">
    <div class="row" style="justify-content:space-between"><div class="sect">⚖️ One decision</div>${chip('noslot', '1 WITHOUT SLOT')}</div>
    <div class="row" style="gap:10px">${lv(15, 3)}<div style="flex:1"><div style="font-weight:600;font-size:15px">Emil Sand <span class="flag">SE</span></div><div class="mt">19 y · too old for Academy · Senior is 25/25</div></div></div>
    <div class="row" style="gap:6px">
      <div class="btn small soft" style="flex:1;padding:8px 4px;font-size:12px">Sell a senior<span class="sub">Engell $0.9K</span></div>
      <div class="btn small" style="flex:1;padding:8px 4px;font-size:12px;background:#6A55C2;border-bottom-color:#4A3A8C">Transition<span class="sub">1 season</span></div>
      <div class="btn small soft" style="flex:1;padding:8px 4px;font-size:12px">Sell him<span class="sub">$2,600</span></div></div>
    <div class="tiny">Undecided? He waits in the transition group by default (no matches).</div></div>

  <div class="card" style="gap:8px;background:#14213D;border-color:#24345E;color:#FFF8EC">
    <div class="sect">👏 Farewell, Gareth Vale</div>
    <div class="row" style="gap:12px"><div class="av" style="background:#E4482F;width:52px;height:52px;border-radius:26px">GV</div>
      <div style="flex:1"><div style="font-size:13px;color:#CFE6E0">Retires at 36 · 18 seasons at the club · joined at age 18</div>
      <div class="row" style="gap:12px;margin-top:4px">${[['412', 'APPS'], ['98', 'GOALS'], ['2', 'TITLES']].map(([v, l]) => `<div><div style="font-weight:800;font-size:18px">${v}</div><div class="kicker" style="font-size:9px;color:#F4C430">${l}</div></div>`).join('')}</div></div></div>
    <div class="row" style="justify-content:space-between"><span class="chip" style="background:#F4C430;color:#14213D">NEW ON THE LEGENDS WALL · #5</span><span style="font-weight:700;font-size:13px;color:#F4C430">Tribute ›</span></div></div>

  <div class="card" style="gap:6px">
    <div class="sect">⏳ Next season's goodbyes</div>
    ${srow({ lv: 33, name: 'Jonas Engell', nat: 'DK', pos: 'DEF', age: 36, wage: '$23', val: '$0.9K', chips: ['retiring'] })}
    ${srow({ lv: 48, name: 'Oscar Lindholm', nat: 'DK', pos: 'MID', age: 33, wage: '$32', val: '$3.9K', xi: 1, chips: ['veteran'] })}
  </div>

  <div class="card" style="gap:6px">
    <div class="sect">📦 Room next season</div>
    ${[['Senior', 25, 25, 4, '+1 waiting'], ['Academy', 16, 20, 3, '4 free'], ['Talent', 15, 15, 2, 'full · 5 arriving'], ['Youth', 24, 30, 1, '6 free'], ['Children', 36, 40, 0, '4 free']].map(([n, u, c, d, t]) => `<div class="row" style="gap:8px"><span style="width:62px;font-size:13px;font-weight:600">${n}</span><div style="flex:1;height:10px;border-radius:5px;background:#E3E3CF"><div style="width:${u / c * 100}%;height:10px;border-radius:5px;background:${u >= c ? '#B3261E' : DEPT[d]}"></div></div><span style="width:46px;text-align:right;font-weight:700;font-size:13px;font-variant-numeric:tabular-nums">${u}/${c}</span><span class="tiny" style="width:86px;${u >= c ? 'color:#B3261E;font-weight:700' : ''}">${t}</span></div>`).join('')}
    <div class="small" style="background:#FCE0D7;color:#7E1A14;border-radius:10px;padding:7px 9px">Next squeeze: <b>Talent</b> is full and 5 Youth players turn 13 next season. Club capacity 116/120 (lockers).</div></div>

  <div class="card" style="gap:6px">
    <div class="sect">💰 Money after the season</div>
    ${[['Senior pay raises', '−$18/min', 'neg'], ['Vale retires · wage freed', '+$34/min', 'pos'], ['2 new seniors · wages', '−$30/min', 'neg'], ['Division 2 sponsors', '+$60/min', 'pos'], ['Player sales this season (one-off)', '+$14,200', 'pos']].map(([l, v, k]) => `<div class="row" style="justify-content:space-between;border-top:1px solid #E6E6D2;padding-top:5px"><span style="font-size:13px">${l}</span><b class="${k}" style="font-size:14px;font-variant-numeric:tabular-nums">${v}</b></div>`).join('')}
    <div class="row" style="justify-content:space-between;border-top:2px solid #14213D;padding-top:6px"><b style="font-size:14px">Net per minute</b><b style="font-size:16px;font-variant-numeric:tabular-nums">$212 → <span class="pos">$258</span></b></div></div>
</div>
<div class="footer" style="bottom:0;padding-bottom:30px">
  <div class="btn gold">Resolve all suggested (3)<span class="sub">Preview first · nothing is sold without your OK</span></div>
  <div class="btn">Start Season 15 ›</div></div>`);

// 09 Resolve preview ---------------------------------------------------------------------
function prow(on, kind, title, sub, val) {
  return `<div class="row" style="gap:10px;padding:8px 0;border-top:1px solid #E6E6D2;min-height:52px"><div class="cb ${on ? (kind === 'sell' ? 'on' : 'ong') : ''}">${on ? '✓' : ''}</div>
  <div style="flex:1"><div class="row" style="gap:6px"><span style="font-weight:600;font-size:14px">${title}</span>${kind === 'sell' ? '<span class="chip" style="background:#FCE0D7;color:#B3261E">SALE</span>' : ''}</div><div class="small">${sub}</div></div><b style="font-size:14px;font-variant-numeric:tabular-nums" class="${val.startsWith('+') ? 'pos' : val.startsWith('−') ? 'neg' : ''}">${val}</b></div>`;
}
files['09-loes-alle-preview'] = page('Resolve preview', 'ALDER · RESOLVE PREVIEW', `
<div style="background:linear-gradient(170deg,#14213D 0%,#1d3a6e 70%,#2E86DE 100%);height:200px;padding:0 16px"><div class="status" style="padding:0 12px 6px"><span>9:41</span><span>●●● ▮</span></div>
  <div class="kicker" style="color:#F4C430;margin-top:8px">SEASON 14 · REVIEW</div><div style="color:#FFF8EC;font-weight:800;font-size:27px;line-height:31px;margin-top:8px">2nd in Division 3.<br>Promoted! 🏆</div></div>
<div class="overlay"></div><div class="sheet" style="gap:6px">
  <div class="grab"></div>
  <div class="kicker" style="color:#1B7A43">SUGGESTED MOVES · PREVIEW</div>
  <div style="font-weight:800;font-size:20px">3 moves to start Season 15 clean</div>
  <div class="small">Untick anything you disagree with. Suggestions never choose your best players for sale.</div>
  <div>
  ${prow(true, 'sell', 'Sell Jonas Engell', '36 · retires after next season · bench', '+$900')}
  ${prow(true, 'promote', 'Promote Emil Sand to Senior', 'Takes the slot Engell frees · 19 y · Lv 16', '25/25')}
  ${prow(true, 'buy', 'Expand lockers (level 12)', 'Club capacity 120 → 130 · fixes Talent squeeze', '−$1,800')}
  ${prow(false, 'sell', 'Sell Oscar Lindholm', '33 · in XI · value falls ~25% per season', '+$3,900')}
  </div>
  <div class="tiles" style="grid-template-columns:1fr 1fr 1fr">
    <div class="tile"><div class="l">CASH</div><div class="a neg" style="font-size:15px">−$900</div><div class="b">$62.4K → $61.5K</div></div>
    <div class="tile"><div class="l">SENIOR</div><div class="a" style="font-size:15px">25/25</div><div class="b">0 waiting</div></div>
    <div class="tile"><div class="l">STRENGTH</div><div class="a" style="font-size:15px">75.0 → 75.0</div><div class="b">XI unchanged</div></div></div>
  <div class="row" style="gap:10px;margin-top:4px">
    <div class="btn ghost" style="flex:1">Back</div>
    <div class="btn danger" style="flex:2">Apply 3 moves<span class="sub">includes 1 sale · +$900</span></div></div>
</div>`);

// 10 Player history card ------------------------------------------------------------------
const journey = [
  [0, 'Children', '5–8', 'Joined at 5 · Season 1 · local recruit', '46 apps · 31 goals', ''],
  [1, 'Youth', '9–12', 'Youth League top scorer Y5', '58 apps · 44 goals', 'TOP SCORER'],
  [2, 'Talent', '13–15', '', '41 apps · 23 goals', ''],
  [3, 'Academy', '16–18', 'Academy League champion Y9', '52 apps · 29 goals', 'CHAMPION'],
  [4, 'Senior', '19–27', 'Debut S12 · 2 league titles · 4× top scorer', '388 apps · 140 goals', '2 TITLES'],
];
files['10-spillerhistorik'] = page('Player history', 'ALDER · PLAYER HISTORY', `
${header({ kicker: 'PLAYER · SENIOR · DIV 3', back: 'Squad' })}
<div class="content" style="padding-top:10px;padding-bottom:180px">
  <div class="card" style="background:linear-gradient(160deg,#2E86DE,#1d5fa3);border-color:#1d5fa3;border-bottom-color:#13406f;color:#FFF8EC;gap:8px">
    <div class="row" style="gap:12px"><div class="av" style="background:#14213D;width:60px;height:60px;border-radius:30px;font-size:19px">AT</div>
      <div style="flex:1"><div class="kicker" style="color:#F4C430">ONE-CLUB PLAYER · 23 SEASONS</div><div style="font-weight:800;font-size:23px">Aksel Thorsen</div>
      <div style="font-size:13px;opacity:.9">Forward · 27 y · Level 52 · DK · Starting XI</div></div></div>
    <div class="row" style="gap:6px">${pos('FWD')} ${chip('legend', '★ LEGENDS WALL #1')} ${chip('home')}</div>
    <div style="display:flex;gap:8px">${[['585', 'APPS'], ['267', 'GOALS'], ['3', 'TITLES'], ['$0', 'TRANSFERS']].map(([v, l]) => `<div style="flex:1;background:#FFFFFF22;border-radius:12px;padding:6px;text-align:center"><div style="font-weight:800;font-size:18px">${v}</div><div class="kicker" style="font-size:8.5px;letter-spacing:1px">${l}</div></div>`).join('')}</div></div>
  <div class="card" style="gap:0">
    <div class="ck" style="margin-bottom:6px">Journey · age 5 → 27</div>
    ${journey.map(([d, n, a, t, s, c], i) => `<div class="row" style="gap:10px;align-items:stretch">
      <div style="display:flex;flex-direction:column;align-items:center;width:28px"><div class="lv" style="width:28px;height:28px;font-size:11px;background:${DEPT[d]};color:${d >= 3 ? '#FFF8EC' : '#14213D'}">${DL[d]}</div>${i < 4 ? `<div style="flex:1;width:3px;background:linear-gradient(${DEPT[d]},${DEPT[d + 1]});min-height:22px"></div>` : ''}</div>
      <div style="flex:1;padding-bottom:10px"><div class="row" style="justify-content:space-between"><span style="font-weight:700;font-size:14px">${n} <span class="tiny">age ${a}</span></span>${c ? `<span class="chip" style="background:#FFF0BF;color:#6B4E00">${c}</span>` : ''}</div>
      <div class="small" style="font-variant-numeric:tabular-nums">${s}</div>${t ? `<div class="tiny">${t}</div>` : ''}</div></div>`).join('')}
    <div class="row" style="gap:10px;align-items:center;opacity:.6"><div style="width:28px;height:28px;border-radius:14px;border:2px dashed #B3B7A8"></div><span class="small">Career end · expected 33–38 · could become a coach</span></div>
  </div>
  <div class="card" style="gap:6px"><div class="ck">Value over the career</div>
    <svg width="334" height="70" viewBox="0 0 334 70"><path d="M0 66 L60 62 L120 50 L170 28 L210 12 L240 10 L270 22 L334 58" fill="none" stroke="#1B7A43" stroke-width="3" stroke-linejoin="round"/><circle cx="240" cy="10" r="5" fill="#F4C430" stroke="#14213D" stroke-width="2"/><text x="248" y="14" font-size="11" font-family="Inter" font-weight="700" fill="#14213D">now $9.4K · peak</text><text x="0" y="69" font-size="9" font-family="Inter" fill="#5E6253">5</text><text x="322" y="69" font-size="9" font-family="Inter" fill="#5E6253">38</text></svg>
    <div class="tiny">Placeholder curve: value peaks around 24–28 and falls after 30.</div></div>
</div>
<div class="footer" style="gap:8px">
  <div class="row" style="gap:8px"><div class="btn ghost" style="flex:1;font-size:14px">Club Book ›<span class="sub">Chapter 4</span></div><div class="btn dark" style="flex:1;font-size:14px">Legends Wall ›<span class="sub">#1 of 2,034</span></div></div>
  <div class="row" style="gap:8px"><div class="btn" style="flex:1.4;font-size:14px">Train<span class="sub">$1,240</span></div><div class="btn soft" style="flex:1;font-size:14px">Sell<span class="sub">$9,400</span></div></div>
</div>${tabbar()}`);

// 11 Dynamic Type / VoiceOver row variant (AX sizes) -----------------------------------------
files['11-tilgaengelighed-ax'] = page('Accessibility AX row', 'ALDER · AX3 + VOICEOVER', `
${header({ kicker: 'SQUAD · SENIOR' })}
<div class="content" style="padding-top:10px">
  <div class="card" style="gap:10px;padding:12px 14px">
    <div style="font-size:22px;font-weight:700;line-height:28px">Mads Kirkegaard <span style="font-size:16px;color:#5E6253">DK</span></div>
    <div style="font-size:19px;line-height:26px;color:#14213D">Defender · Age 30 · Level 42 · Starting XI</div>
    <div style="font-size:19px;line-height:26px;color:#5E6253">Wage $24/min</div>
    <div class="row" style="gap:8px"><div class="btn soft" style="flex:1;font-size:20px;padding:14px">Sell · $6,100</div></div></div>
  <div class="card" style="gap:10px;padding:12px 14px">
    <div style="font-size:22px;font-weight:700;line-height:28px">Gareth Vale <span style="font-size:16px;color:#5E6253">GB</span></div>
    <div style="font-size:19px;line-height:26px">Goalkeeper · Age 36 · Level 45 · Starting XI</div>
    <div><span class="chip" style="font-size:15px;padding:4px 10px;background:#FCE0D7;color:#B3261E">LAST SEASON</span></div>
    <div class="row" style="gap:8px"><div class="btn soft" style="flex:1;font-size:20px;padding:14px">Sell · $1,200</div></div></div>
  <div class="card dark" style="gap:6px;background:#000;border-color:#333">
    <div class="kicker" style="color:#9BE5AE">VOICEOVER · ROW FOCUSED</div>
    <div style="font-size:14px;line-height:20px;color:#FFF8EC">"Mads Kirkegaard, defender, age 30, level 42, starting eleven. Wage 24 dollars per minute. Sale value 6,100 dollars. Button."</div>
    <div style="font-size:13px;line-height:19px;color:#CFE6E0">Swipe up/down: <b>Sell for 6,100 dollars</b> · <b>Show history</b> · <b>Select for bulk sale</b></div>
    <div class="kicker" style="color:#9BE5AE;margin-top:4px">AFTER CONFIRM</div>
    <div style="font-size:14px;line-height:20px;color:#FFF8EC">"Sold. Plus 6,100 dollars. Senior squad 22 of 25. Undo available for 5 seconds."</div></div>
</div>${tabbar()}`);


// 01b Sort menu open ---------------------------------------------------------------
files['01b-sortering'] = page('Sort menu', 'ALDER · SORT + POSITION FILTER', `
${header({ kicker: 'SQUAD · DIV 3 · MD 8/12' })}
<div class="content" style="padding-top:10px">
  ${deptSeg(4)}
  ${sortBar('Status', '', 'GK')}
  <div class="card" style="gap:0;padding:6px 14px"><div class="grouph"><span>GOALKEEPERS · 2 OF 23</span><span>strength 52</span></div>
    ${srow(SENIORS[3])}${srow(BENCH[3])}
    <div style="padding:8px 0;border-top:1px solid #E6E6D2" class="small">Replacements coming: <b style="color:#14213D">Jakob Rask</b> (Academy, 18, Lv 13/15) · <b style="color:#14213D">Arlo Penrose</b> (Academy, 16)</div></div>
</div>${tabbar()}
<div class="overlay" style="background:rgba(20,33,61,.25)"></div>
<div style="position:absolute;right:14px;top:206px;width:230px;background:#FFFBF0;border-radius:18px;z-index:30;box-shadow:0 12px 30px rgba(0,0,0,.25);padding:6px 0">
  <div class="tiny" style="padding:6px 14px;font-weight:700;letter-spacing:1px">SORT BY</div>
  ${[['Status', 'needs you first', 1], ['Level', 'best first', 0], ['Age', 'oldest first', 0], ['Sale value', 'highest first', 0], ['Wage', 'highest first', 0], ['Position', 'GK · DEF · MID · FWD', 0]].map(([a, b, on]) => `<div class="row" style="padding:9px 14px;min-height:44px;border-top:1px solid #E6E6D2;justify-content:space-between"><div><div style="font-weight:${on ? 800 : 600};font-size:15px">${a}</div><div class="tiny">${b}</div></div>${on ? '<b style="color:#1B7A43;font-size:16px">✓</b>' : ''}</div>`).join('')}
</div>`);

// 12 Recruitment sheet -------------------------------------------------------------
const ropt = (on, t, s, price, extra = '') => `<div style="border:2px solid ${on ? '#1B7A43' : '#D6D6BE'};background:${on ? '#F1FAF3' : '#FFFBF0'};border-radius:16px;padding:9px 11px;display:flex;gap:10px;align-items:center">
  <div style="width:22px;height:22px;border-radius:11px;border:2px solid ${on ? '#1B7A43' : '#B3B7A8'};display:flex;align-items:center;justify-content:center;flex-shrink:0">${on ? '<div style="width:11px;height:11px;border-radius:6px;background:#1B7A43"></div>' : ''}</div>
  <div style="flex:1"><div style="font-weight:700;font-size:14px">${t}</div><div class="small">${s}</div>${extra}</div><b style="font-size:15px;font-variant-numeric:tabular-nums">${price}</b></div>`;
files['12-rekruttering'] = page('Recruit', 'ALDER · RECRUIT', `
${header({ kicker: 'CLUB · DIV 3' })}
<div class="content" style="padding-top:10px"></div>${tabbar('Club')}
<div class="overlay"></div><div class="sheet" style="gap:8px">
  <div class="grab"></div>
  <div class="kicker" style="color:#1B7A43">SIGN A PLAYER · JOINS CHILDREN (AGE 5–8)</div>
  <div style="font-weight:800;font-size:20px">Which position?</div>
  ${ropt(false, 'Random position', 'Any of GK · DEF · MID · FWD', '$120')}
  ${ropt(true, 'Choose position', 'Costs 50% more (placeholder)', '$180', `<div class="row" style="gap:6px;margin-top:7px">${['GK', 'DEF', 'MID', 'FWD'].map(k => `<div style="flex:1;text-align:center;border-radius:12px;padding:7px 0;font-weight:800;font-size:13px;${k === 'GK' ? 'background:#0B5F66;color:#FFF8EC' : `background:${POS[k][0]};color:${POS[k][1]}`}">${k}${k === 'GK' ? '<div style="font-size:9px;font-weight:700;letter-spacing:.6px">SUGGESTED</div>' : `<div style="font-size:9px;font-weight:600;opacity:.8">${{ DEF: '21 in club', MID: '24 in club', FWD: '17 in club' }[k]}</div>`}</div>`).join('')}</div>`)}
  <div style="background:#EEF1E2;border-radius:12px;padding:7px 10px"><div class="row" style="justify-content:space-between"><span class="tiny" style="font-weight:700;letter-spacing:1px">EXPECTED START LEVEL · CENTRE LV 4</span><span class="tiny">same for all positions</span></div>
    <div class="row" style="justify-content:space-between;margin-top:3px"><span style="font-size:13px"><b>Children</b> · age 5–6</span><b style="font-size:15px;font-variant-numeric:tabular-nums">Lv 1–2</b></div>
    <div class="row" style="justify-content:space-between;opacity:.55"><span style="font-size:12px">Youth intake · age 9 · Lv 3–5 · centre Lv 8</span><span style="font-size:12px;font-weight:700">locked</span></div></div>
  <div class="small">🧤 Only 6 keepers in the club. A GK signed now needs ~14 seasons to reach Senior; short term: Jakob Rask (Academy).</div>
  <div class="row" style="justify-content:space-between;border-top:1px solid #E6E6D2;padding-top:8px">
    <div style="flex:1"><div style="font-weight:700;font-size:14px">Auto-recruit: <span style="color:#1B7A43">ON · by need</span></div><div class="small">Every 34 s · fills the weakest position first (now: GK) · random price.</div></div>
    <div style="width:51px;height:31px;border-radius:16px;background:#1B7A43;position:relative;flex-shrink:0"><div style="position:absolute;right:2px;top:2px;width:27px;height:27px;border-radius:14px;background:#fff"></div></div></div>
  <div class="row" style="gap:10px;margin-top:2px">
    <div class="btn ghost" style="flex:1">Cancel</div>
    <div class="btn" style="flex:2">Sign a GK · $180<span class="sub">Children 36/40</span></div></div>
</div>`);

// 13 Youth view: positions as a soft leaning -------------------------------------------
const yrow = (lvl, name, nat, age, p, soft, sub) => `<div class="pr">${lv(lvl, 1)}<div style="flex:1;min-width:0"><div class="row" style="gap:5px">${pos(p, soft)}<span class="nm">${name}</span><span class="flag">${nat}</span></div><div class="mt"><b style="color:#14213D">${age} y</b> · ${sub}</div></div>
  <div class="sellb" style="min-width:64px;background:#EEF1E2;color:#5E6253;border-bottom-color:#D6D6BE">Train<span class="v">$14</span></div></div>`;
files['13-ungdom-positioner'] = page('Youth leaning', 'ALDER · YOUTH LEANING', `
${header({ kicker: 'SQUAD · YOUTH 9–12' })}
<div class="content" style="padding-top:10px">
  ${deptSeg(1)}
  <div class="card" style="gap:8px">
    <div class="row" style="justify-content:space-between"><div class="ck" style="color:#14213D">Youth · 22 players</div><span class="tiny">positions settle at 16</span></div>
    ${posStrip([['GK', 1, 23, 1], ['DEF', 7, 31], ['MID', 8, 34], ['FWD', 6, 30]], 'Leaning · count · strength')}
    ${tip('🧤', '<b>Only 1 young keeper.</b> Prioritise GK training so Mila keeps pace, or sign a GK.', 'Train GKs first')}
    <div class="row" style="gap:6px;align-items:center"><span class="tiny" style="font-weight:700;letter-spacing:1px">PRIORITY</span>
      ${['None', 'GK', 'DEF', 'MID', 'FWD'].map(k => `<span style="padding:6px 10px;border-radius:999px;font-weight:700;font-size:12px;${k === 'None' ? 'background:#14213D;color:#FFF8EC' : 'background:#E3E3CF;color:#5E6253'}">${k}</span>`).join('')}</div>
  </div>
  <div class="card" style="gap:0;padding:6px 14px">
    <div class="grouph"><span>~ = LEANING</span><span>fixed from Academy</span></div>
    ${yrow(5, 'Mila Fenwick', 'GB', 11, 'GK', 1, 'Lv 5/6 · leans GK')}
    ${yrow(6, 'Oskar Dahl', 'DK', 12, 'MID', 1, 'Lv 6/6 · ready ↑ · leans MID')}
    ${yrow(4, 'Jamie Corrin', 'GB', 10, 'FWD', 1, 'Lv 4/6 · leans FWD')}
    ${yrow(3, 'Lasse Holt', 'DK', 9, null, 1, 'Lv 3/6 · no leaning yet')}
    ${yrow(5, 'Ben Ostrander', 'NL', 12, 'DEF', 1, 'Lv 5/6 · leans DEF')}
  </div>
</div>${tabbar()}`);

// 14 Recruitment centre upgrade --------------------------------------------------------
files['14-rekrutteringscenter'] = page('Recruitment centre', 'ALDER · RECRUIT CENTRE', `
${header({ kicker: 'BUSINESS · FACILITIES' })}
<div class="content" style="padding-top:10px">
  <div class="card" style="gap:10px">
    <div class="row" style="justify-content:space-between"><div><div class="ck">Recruitment centre</div><div class="h">Level 4 → 5</div></div>
      <div style="width:51px;height:31px;border-radius:16px;background:#1B7A43;position:relative"><div style="position:absolute;right:2px;top:2px;width:27px;height:27px;border-radius:14px;background:#fff"></div></div></div>
    <div class="row" style="justify-content:space-between;margin-top:-6px"><span class="small">Auto-recruit <b style="color:#1B7A43">ON</b> · by need (GK first)</span><span class="tiny">tap to pause</span></div>
    <div class="tiles" style="grid-template-columns:1fr">
      <div class="tile" style="display:flex;justify-content:space-between;align-items:center"><div><div class="l">NEW RECRUITS START AT</div><div class="b">a plain range · no odds</div></div><div class="a">Lv 1–2 → <span class="pos">Lv 1–3</span></div></div>
      <div class="tile" style="display:flex;justify-content:space-between;align-items:center"><div><div class="l">ONE RECRUIT EVERY</div><div class="b">active and offline time</div></div><div class="a">40 s → <span class="pos">34 s</span></div></div>
      <div class="tile" style="display:flex;justify-content:space-between;align-items:center"><div><div class="l">UPKEEP</div><div class="b">running cost</div></div><div class="a">$0.5 → <span class="neg">$0.6/min</span></div></div></div>
    <div class="small">A head start, not a shortcut: start level stays below the Children cap (Lv 3), so every recruit still needs training. Training stays the main way up.</div>
    <div class="btn">Upgrade to level 5<span class="sub">$2,400</span></div>
  </div>
  <div class="card" style="gap:6px"><div class="ck" style="color:#14213D">Coming at higher levels</div>
    ${[['Lv 6', 'Recruits start at Lv 2–3 · every 29 s'], ['Lv 8', 'Youth intake: also sign 9-year-olds (Lv 3–5)'], ['Lv 10', 'Youth intake Lv 4–5 (below Youth cap 6)']].map(([a, b]) => `<div class="row" style="gap:10px;border-top:1px solid #E6E6D2;padding-top:6px"><b style="width:44px;font-size:13px">${a}</b><span style="font-size:13px">${b}</span></div>`).join('')}</div>
  <div class="card" style="gap:0;padding:6px 14px"><div class="grouph"><span>JUST ARRIVED · CHILDREN</span><span>last 5 min</span></div>
    ${[['Freya Lund', 'DK', 5, 2, 'GK'], ['Kit Marlowe', 'GB', 6, 2, null], ['Noel Weiss', 'DE', 5, 1, null]].map(([n, f, a, l, p]) => `<div class="pr">${lv(l, 0)}<div style="flex:1"><div class="row" style="gap:5px"><span class="nm">${n}</span><span class="flag">${f}</span><span class="chip" style="background:#14213D;color:#FFF8EC">NEW · LV ${l}</span></div><div class="mt"><b style="color:#14213D">${a} y</b> · fee +$1/min${p ? ` · <span style="color:#0B5F66;font-weight:600">signed as ${p}</span>` : ''}</div></div><div class="sellb" style="min-width:64px;background:#EEF1E2;color:#5E6253;border-bottom-color:#D6D6BE">Train<span class="v">$2</span></div></div>`).join('')}</div>
</div>${tabbar('Business')}`);

fs.mkdirSync(OUT, { recursive: true });
for (const [k, v] of Object.entries(files)) fs.writeFileSync(path.join(OUT, k + '.html'), v);

(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const k of Object.keys(files)) {
    await p.goto('file://' + path.join(OUT, k + '.html'));
    await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(OUT, k + '.png'), clip: { x: 0, y: 0, width: 390, height: 844 } });
  }
  // Long versions: whole scroll length, footer pinned at the end.
  for (const k of ['01-trup-senior', '08-saesonafslutning']) {
    await p.goto('file://' + path.join(OUT, k + '.html'));
    await p.addStyleTag({ content: '.phone{height:auto!important;overflow:visible!important}.tabbar,.footer{position:relative!important;bottom:auto!important}.content{padding-bottom:12px!important}' });
    await p.waitForTimeout(150);
    await p.locator('.phone').screenshot({ path: path.join(OUT, k + '-lang.png') });
  }
  await b.close();
  console.log('done', Object.keys(files).length);
})();
