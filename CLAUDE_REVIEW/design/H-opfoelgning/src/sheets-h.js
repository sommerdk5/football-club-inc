// H-opfoelgning · owner sheets (PNG ≤ 3 MB). Run after render.js:  nice -n 19 node src/sheets-h.js [filter]
// Sheet text is Danish (owner), UI copy in the phones is English. One browser, one page at a time.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const K = require('./kit');
const { S } = require('./data');
const C = require('./colour');
const H = require('./screens-h');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'ark');
const FPNG = '../../F-samlet/png/';   // "before" = F-samlet renders (read-only)
const HPNG = '../png/';

const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;background:#1E2330;color:#EEF1E2;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.wrap{width:var(--w,1500px);padding:28px 28px 40px}h1{font-size:30px;line-height:36px;font-weight:800}h2{font-size:21px;line-height:27px;font-weight:800;margin:0 0 8px}
.warn{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 16px}.warn span{background:#B3261E;color:#fff;border-radius:8px;padding:4px 10px;font-size:13px;font-weight:700}.warn span.y{background:#F4C430;color:#14213D}
.area{background:#262C3B;border-radius:20px;padding:18px 20px;margin:14px 0}.intro{font-size:15px;line-height:22px;color:#C9CEDA;max-width:1300px}
.row{display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start}.ph{width:var(--pw,300px)}.ph img{width:100%;border-radius:22px;display:block;border:1px solid #3A4260}
.cap{font-size:13px;line-height:18px;color:#DCE1EC;margin-top:6px}.cap b{color:#fff}
.lab{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.08em;border-radius:6px;padding:3px 8px;margin:0 0 8px}.lab.b{background:#5E6253;color:#fff}.lab.a{background:#1B7A43;color:#fff}.lab.r{background:#F4C430;color:#14213D}
.sep{width:3px;align-self:stretch;background:#1B7A43;border-radius:2px}
table{border-collapse:collapse;font-size:14px;line-height:19px}th{text-align:left;color:#A9B3C9;font-weight:700;font-size:12px;letter-spacing:.06em;text-transform:uppercase;padding:6px 10px;border-bottom:1px solid #3A4260}td{padding:7px 10px;border-bottom:1px solid #313850;vertical-align:top}
.ok{color:#9BE5AE;font-weight:700}.bad{color:#FFA594;font-weight:700}.mid{color:#F4C430;font-weight:700}
ul.l li{font-size:14.5px;line-height:21px;margin:3px 0 3px 18px;color:#DCE1EC}
.rec{background:#1B7A4333;border:1.5px solid #1B7A43;border-radius:14px;padding:10px 14px;font-size:15px;line-height:22px}.rec b{color:#9BE5AE}
.q{background:#1E2330;border-radius:12px;padding:8px 12px;font-size:14px;line-height:20px;color:#DCE1EC}
.cols{display:flex;gap:18px;align-items:flex-start}.cols>div{flex:1;min-width:0}`;
const WARN = (x = []) => `<div class="warn"><span>PROTOTYPE – ikke testet på iPhone</span>${x.map(t => `<span class="y">${t}</span>`).join('')}</div>`;
const doc = (w, body, extraHead = '') => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../tokens.css">${extraHead}<style>${CSS}</style></head><body><div class="wrap" style="--w:${w}px">${body}</div></body></html>`;
const ph = (src, cap, w = 300) => `<div class="ph" style="--pw:${w}px"><img src="${src}"><div class="cap">${cap}</div></div>`;

// =====================================================================================
// 1 · App icon (decision 3)
// =====================================================================================
function iconA(s, id = 'a') {   // S1-identitet/src/sheet-identity.html iconA (unchanged geometry, unique ids)
  return `<svg width="${s}" height="${s}" viewBox="0 0 200 200" style="display:block">
  <defs><linearGradient id="bg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24345E"/><stop offset="1" stop-color="#0E1830"/></linearGradient>
  <linearGradient id="be${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0BF" stop-opacity=".55"/><stop offset="1" stop-color="#FFF0BF" stop-opacity="0"/></linearGradient>
  <linearGradient id="go${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset=".5" stop-color="#F4C430"/><stop offset="1" stop-color="#C99A0E"/></linearGradient>
  <clipPath id="sh${id}"><path d="M52 50 H148 V104 C148 136 126 156 100 168 C74 156 52 136 52 104 Z"/></clipPath></defs>
  <rect width="200" height="200" fill="url(#bg${id})"/>
  <path d="M18 0 L40 0 L100 120 L70 130Z" fill="url(#be${id})"/><path d="M182 0 L160 0 L100 120 L130 130Z" fill="url(#be${id})"/>
  <circle cx="29" cy="12" r="7" fill="#FFF8EC"/><circle cx="171" cy="12" r="7" fill="#FFF8EC"/>
  <path d="M52 50 H148 V104 C148 136 126 156 100 168 C74 156 52 136 52 104 Z" fill="#0E1830" transform="translate(0 6)" opacity=".5"/>
  <path d="M52 50 H148 V104 C148 136 126 156 100 168 C74 156 52 136 52 104 Z" fill="#1B7A43"/>
  <g clip-path="url(#sh${id})"><path d="M100 74 L160 104 L100 134 L40 104Z" fill="#3FA35B"/>
    <path d="M100 74 L115 81.5 L55 111.5 L40 104Z M130 89 L145 96.5 L85 126.5 L70 119Z" fill="#4DB368"/>
    <path d="M100 74 L160 104 L100 134 L40 104Z M70 89 L130 119" fill="none" stroke="#FFFBF0" stroke-width="2.4" stroke-linejoin="round"/>
    <ellipse cx="100" cy="104" rx="12" ry="6" fill="none" stroke="#FFFBF0" stroke-width="2.4"/></g>
  <path d="M52 50 H148 V104 C148 136 126 156 100 168 C74 156 52 136 52 104 Z" fill="none" stroke="url(#go${id})" stroke-width="10" stroke-linejoin="round"/>
  <path d="m100 26 5 10 11 1.6-8 7.8 1.9 11L100 51.2l-9.9 5.2 1.9-11-8-7.8 11-1.6z" fill="url(#go${id})"/></svg>`;
}
// A′ = A with K-kritik S1.7's correction: floodlights + navy/gold carry the mark, pitch reduced to a band, bigger shapes
function iconA2(s, id = 'b') {
  return `<svg width="${s}" height="${s}" viewBox="0 0 200 200" style="display:block">
  <defs><linearGradient id="bg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A3D6B"/><stop offset=".6" stop-color="#14213D"/><stop offset="1" stop-color="#0E1830"/></linearGradient>
  <linearGradient id="be${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".75"/><stop offset="1" stop-color="#FFF0BF" stop-opacity="0"/></linearGradient>
  <linearGradient id="go${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset=".55" stop-color="#F4C430"/><stop offset="1" stop-color="#C99A0E"/></linearGradient>
  <clipPath id="sh${id}"><path d="M46 56 H154 V108 C154 142 130 162 100 176 C70 162 46 142 46 108 Z"/></clipPath></defs>
  <rect width="200" height="200" fill="url(#bg${id})"/>
  <path d="M8 4 L44 4 L112 128 L74 136Z" fill="url(#be${id})"/><path d="M192 4 L156 4 L88 128 L126 136Z" fill="url(#be${id})"/>
  <g fill="#FFF8EC"><rect x="12" y="2" width="30" height="14" rx="4" fill="#0E1830"/><circle cx="19" cy="9" r="4"/><circle cx="27" cy="9" r="4"/><circle cx="35" cy="9" r="4"/>
  <rect x="158" y="2" width="30" height="14" rx="4" fill="#0E1830"/><circle cx="165" cy="9" r="4"/><circle cx="173" cy="9" r="4"/><circle cx="181" cy="9" r="4"/></g>
  <path d="M46 56 H154 V108 C154 142 130 162 100 176 C70 162 46 142 46 108 Z" fill="#0E1830" transform="translate(0 6)" opacity=".55"/>
  <path d="M46 56 H154 V108 C154 142 130 162 100 176 C70 162 46 142 46 108 Z" fill="#14213D"/>
  <g clip-path="url(#sh${id})"><path d="M30 132 L100 104 L170 132 L100 176Z" fill="#1B7A43"/><path d="M30 132 L100 104 L170 132" fill="none" stroke="#FFFBF0" stroke-width="3"/>
    <text x="100" y="108" text-anchor="middle" font-family="FCI Display" font-size="50" fill="#FFF8EC" letter-spacing="1">FC</text></g>
  <path d="M46 56 H154 V108 C154 142 130 162 100 176 C70 162 46 142 46 108 Z" fill="none" stroke="url(#go${id})" stroke-width="11" stroke-linejoin="round"/>
  <path d="m100 24 6 12 13 1.9-9.5 9.2 2.2 13L100 54l-11.7 6.1 2.2-13-9.5-9.2 13-1.9z" fill="url(#go${id})"/></svg>`;
}
const ICON_CUR = '../../../../artifacts/club-empire/assets/images/icon.png';   // ark/ → repo root
const mask = (inner, s, extra = '') => `<div style="width:${s}px;height:${s}px;border-radius:${s * 0.2237}px;overflow:hidden;flex:none;${extra}">${inner}</div>`;
const icoCur = (s) => mask(`<img src="${ICON_CUR}" style="width:100%;height:100%;display:block">`, s);
const icoA = (s, id) => mask(iconA(s, id), s);
const icoA2 = (s, id) => mask(iconA2(s, id), s);
// generic placeholder icons (no brands): abstract glyphs on flat colours
const PH = [['Weather', '#5AA9E6', 'circle'], ['Notes', '#F2D06B', 'lines'], ['Music', '#E0607E', 'note'], ['Maps', '#7BC47F', 'pin'], ['Camera', '#8E8E93', 'lens'], ['Clock', '#2C2C2E', 'clock'],
  ['Fitness', '#FF7A45', 'ring'], ['Recipes', '#C9A27E', 'bowl'], ['Budget', '#2E9E8F', 'bars'], ['Puzzle', '#9B6CE0', 'grid'], ['Podcasts', '#7A4FBF', 'wave'], ['Books', '#E8913A', 'book'],
  ['Translate', '#3D6FD9', 'aa'], ['Chess', '#6B7280', 'tri'], ['Travel', '#18A0B5', 'plane'], ['Files', '#4A90E2', 'folder'], ['Mail', '#3BA4F6', 'env'], ['Sleep', '#3A3F7A', 'moon']];
function glyph(k) {
  const W = 'stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  return ({ circle: `<circle cx="50" cy="50" r="18" fill="#fff"/>`, lines: `<path d="M30 38h40M30 50h40M30 62h28" ${W}/>`, note: `<path d="M44 66V34l22-6v30" ${W}/><circle cx="40" cy="66" r="6" fill="#fff"/><circle cx="62" cy="58" r="6" fill="#fff"/>`,
    pin: `<path d="M50 74s-16-16-16-28a16 16 0 0 1 32 0c0 12-16 28-16 28z" ${W}/>`, lens: `<rect x="28" y="36" width="44" height="32" rx="6" ${W}/><circle cx="50" cy="52" r="8" ${W}/>`, clock: `<circle cx="50" cy="50" r="22" ${W}/><path d="M50 38v13l9 6" ${W}/>`,
    ring: `<circle cx="50" cy="50" r="20" ${W} stroke-width="8" stroke-dasharray="90 40"/>`, bowl: `<path d="M28 48h44a22 22 0 0 1-44 0z" fill="#fff"/>`, bars: `<path d="M34 66V50M50 66V36M66 66V44" ${W} stroke-width="8"/>`,
    grid: `<rect x="30" y="30" width="17" height="17" rx="3" fill="#fff"/><rect x="53" y="30" width="17" height="17" rx="3" fill="#fff" opacity=".7"/><rect x="30" y="53" width="17" height="17" rx="3" fill="#fff" opacity=".7"/><rect x="53" y="53" width="17" height="17" rx="3" fill="#fff"/>`,
    wave: `<path d="M30 50q5-14 10 0t10 0 10 0 10 0" ${W}/>`, book: `<path d="M30 34h18v34H30zM52 34h18v34H52z" ${W}/>`, aa: `<text x="50" y="62" text-anchor="middle" font-family="Inter" font-weight="800" font-size="30" fill="#fff">Aa</text>`,
    tri: `<path d="M50 30l18 36H32z" fill="#fff"/>`, plane: `<path d="M30 56l40-16-12 30-8-10z" fill="#fff"/>`, folder: `<path d="M28 38h16l5 5h23v25H28z" fill="#fff"/>`, env: `<rect x="28" y="36" width="44" height="30" rx="4" ${W}/><path d="M30 39l20 14 20-14" ${W}/>`,
    moon: `<path d="M58 30a20 20 0 1 0 12 30A16 16 0 0 1 58 30z" fill="#fff"/>` })[k];
}
const phIcon = (s, [, c, g]) => mask(`<svg width="${s}" height="${s}" viewBox="0 0 100 100"><rect width="100" height="100" fill="${c}"/>${glyph(g)}</svg>`, s);
function homeScreen(which, dark) {   // 390 x 520 pt section of a home screen, drawn at 2x CSS scale (= @2x pixels)
  const z = 1, icon = 60 * z;
  const wall = dark ? 'radial-gradient(120% 90% at 20% 0%,#2B3550 0%,#121726 55%,#07090F 100%)' : 'radial-gradient(120% 90% at 20% 0%,#FFE3C7 0%,#D9E7F5 50%,#B9CFE8 100%)';
  const cell = (inner, lab) => `<div style="width:${icon}px;display:flex;flex-direction:column;align-items:center;gap:${6 * z}px">${inner}<div style="width:${(icon + 16 * z)}px;text-align:center;font:500 ${12 * z}px/1.2 Inter;color:${dark ? '#F2F2F7' : '#1C1C1E'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${dark ? '' : 'text-shadow:0 1px 2px #fff8'}">${lab}</div></div>`;
  const ours = which === 'cur' ? icoCur(icon) : icoA(icon, (dark ? 'hd' : 'hl') + which);
  const cells = [];
  let k = 0;
  for (let i = 0; i < 16; i++) cells.push(i === 9 ? cell(ours, 'Football Club Inc') : cell(phIcon(icon, PH[k]), PH[k++][0]));
  return `<div style="width:${390 * z}px;height:${470 * z}px;background:${wall};border-radius:${36 * z}px ${36 * z}px 0 0;padding:${70 * z}px ${27 * z}px 0;display:grid;grid-template-columns:repeat(4,${icon}px);justify-content:space-between;row-gap:${30 * z}px;align-content:start;position:relative;overflow:hidden">
    <div style="position:absolute;top:${16 * z}px;left:${36 * z}px;font:600 ${17 * z}px Inter;color:${dark ? '#fff' : '#000'}">9:41</div>${cells.join('')}</div>`;
}
function sheetIcon() {
  const big = (lab, inner, note) => `<div><div class="lab ${lab[1]}">${lab[0]}</div><div style="background:#fff2;border-radius:20px;padding:16px">${inner}</div><div class="cap" style="max-width:512px">${note}</div></div>`;
  const sizes = (f, id) => `<div style="display:flex;gap:28px;align-items:flex-end">${[[90, '180 px = 60 pt @3x'], [60, '120 px = 60 pt @2x / 40 pt @3x'], [40, '80 px = 40 pt @2x'], [29, '58 px = 29 pt @2x']].map(([s, t], i) => `<div style="text-align:center">${f(s, id + i)}<div class="cap" style="font-size:12px">${t}</div></div>`).join('')}</div>`;
  const spot = (dark) => { const bg = dark ? '#1C1C1E' : '#F2F2F7', fg = dark ? '#fff' : '#000', sub = dark ? '#98989F' : '#6C6C70';
    const row = (ic, t, s2) => `<div style="display:flex;gap:12px;align-items:center;padding:8px 12px;border-top:1px solid ${dark ? '#38383A' : '#D1D1D6'}">${ic}<div><div style="font:600 17px Inter;color:${fg}">${t}</div><div style="font:400 13px Inter;color:${sub}">${s2}</div></div></div>`;
    return `<div style="width:390px;background:${bg};border-radius:14px;overflow:hidden"><div style="padding:9px 12px;font:700 13px Inter;color:${sub};letter-spacing:.04em">SPOTLIGHT · 40 pt (80 px @2x)</div>${row(icoCur(40), 'Football Club Inc', 'Today')}${row(icoA(40, 'sp' + dark), 'Football Club Inc', 'Direction A')}
      <div style="padding:9px 12px;font:700 13px Inter;color:${sub};letter-spacing:.04em;border-top:4px solid ${dark ? '#000' : '#E5E5EA'}">SETTINGS · 29 pt (58 px @2x)</div>${row(icoCur(29), 'Football Club Inc', 'Today')}${row(icoA(29, 'se' + dark), 'Football Club Inc', 'Direction A')}</div>`; };
  const body = `<h1>1 · App-ikon: nuværende mod retning A (beslutning 3)</h1>${WARN(['Ikoner tegnet i HTML/SVG – endelig 1024-master laves i designværktøj', 'Pladsholder-ikoner er generiske (ingen mærker)'])}
  <div class="intro">Øverst: masters i 1024 × 1024 px (1:1). iOS lægger selv den afrundede maske på – derfor vises det nuværende ikon med iOS-masken: dets egen guldramme og sorte hjørner giver en dobbeltramme. Nederst: samme ikoner i hjemmeskærmens 60 pt (vist i @2x-pixels = 120 px pr. ikon; @3x-telefoner bruger 180 px, se størrelsesrækken), lyst og mørkt baggrundsbillede, og 40 pt Spotlight / 29 pt Indstillinger.</div>
  <div class="area"><div class="row" style="gap:28px">
    ${big(['I DAG · icon.png', 'b'], icoCur(512), '<b>Nuværende:</b> fotoagtigt motiv med tre linjer tekst, krone, laurbær, pokal, mønter og taktiktavle. Fint i 1024, men teksten er ulæselig under 60 pt, og iOS-masken skærer i guldrammen (dobbeltramme).')}
    ${big(['RETNING A · S1 "Floodlit crest"', 'a'], icoA(512, 'big'), '<b>A:</b> skjold med guldkant, isometrisk bane, to projektørstråler, guldstjerne. Ingen tekst. Navy/guld = spillets palet (Floodlit Saturday).')}
    ${big(['A′ · KRITIKERENS RETTELSE', 'r'], icoA2(256, 'big2'), '<b>A′ (valgfri):</b> K-kritik S1.7 bad om at gøre projektørerne og navy/guld bærende. Stærkere stråler, navy skjold, "FC" i Big Shoulders, banen som bånd. Vist i 512 px.')}
  </div></div>
  <div class="area"><h2>Faktisk størrelse (1:1 pixels)</h2><div class="cols">
    <div><div class="lab b">I DAG</div>${sizes((s, id) => icoCur(s), 'c')}</div><div><div class="lab a">A</div>${sizes((s, id) => icoA(s, id), 'z')}</div><div><div class="lab r">A′</div>${sizes((s, id) => icoA2(s, id), 'y')}</div></div>
    <div class="cap" style="margin-top:8px">Ved 60 pt kan man i dag kun se en guldklat med lys midte og en pokal; "FOOTBALL CLUB INC." kan ikke læses. A læses som "skjold + bane + projektører" helt ned til 29 pt; A′ står endnu stærkere ved 29–40 pt (større former, mere kontrast).</div></div>
  <div class="area"><h2>Hjemmeskærm (60 pt = 120 px @2x, som på en iPhone-skærm) – lyst og mørkt baggrundsbillede</h2><div style="display:grid;grid-template-columns:repeat(4,390px);gap:20px">
    <div><div class="lab b">I DAG · LYS</div>${homeScreen('cur', false)}</div><div><div class="lab a">A · LYS</div>${homeScreen('A', false)}</div><div><div class="lab b">I DAG · MØRK</div>${homeScreen('cur', true)}</div><div><div class="lab a">A · MØRK</div>${homeScreen('A', true)}</div></div>
    <div class="cap" style="margin-top:8px">Navnet "Football Club Inc" afkortes på hjemmeskærmen ("Football Club…") ved 12 pt. Overvej et kortere visningsnavn (CFBundleDisplayName), fx "Football Club" eller "FC Inc" – ejerens valg.</div></div>
  <div class="area"><h2>Spotlight (40 pt) og Indstillinger (29 pt)</h2><div class="row" style="gap:24px">${spot(false)}${spot(true)}</div></div>
  <div class="rec"><b>Anbefaling:</b> skift til <b>A</b> (eller A′, hvis ejeren vil have projektørerne endnu tydeligere). A er tydeligere end i dag i alle størrelser fra 29 pt, har ingen tekst, passer til paletten og fungerer på både lys og mørk baggrund. iOS 18-varianter (mørk og tonet) er lette at lave for A: den er allerede navy, mens det nuværende fotomotiv skal gentegnes. Indsats: ca. 1 dag til endelig 1024-master og varianter.</div>`;
  return doc(1760, body);
}

// =====================================================================================
// 2 · Talent colour (decision 4)
// =====================================================================================
function sheetTalent() {
  const D = [['Children', '#F4C430', '#7A5A00'], ['Youth', '#FF8A3D', '#A84A0C'], ['Talent · i dag', '#E4482F', '#B3261E'], ['Talent · hindbær', '#D9467A', '#A3254F'], ['Academy', '#4F7CFF', '#2F5BD3'], ['Senior', '#14213D', '#14213D']];
  const chalk = '#FFFBF0', bg = '#EEF1E2', navy = '#14213D', white = '#FFFFFF';
  const cr = (a, b, min) => { const v = C.contrast(a, b); return `<span class="${v >= min ? 'ok' : v >= 3 ? 'mid' : 'bad'}">${v.toFixed(2)}</span>`; };
  const best = (f) => C.contrast(white, f) >= C.contrast(navy, f) ? white : navy;
  const rows = D.map(([n, f, ink]) => `<tr style="${n.includes('hindbær') ? 'background:#D9467A1F' : n.includes('i dag') ? 'background:#E4482F14' : ''}"><td><b>${n}</b></td>
    <td><div style="display:flex;gap:8px;align-items:center"><span style="width:44px;height:28px;border-radius:8px;background:${f};display:block"></span><code>${f}</code></div></td>
    <td><span style="display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:13px;background:${f};color:${best(f)};font-weight:800;font-size:13px">${n.split(' ')[0]}</span> <span style="display:inline-flex;width:30px;height:30px;border-radius:15px;background:${f};color:${best(f)};font:700 16px/30px var(--font-display);justify-content:center;margin-left:6px">9</span></td>
    <td>hvid ${cr(white, f, 4.5)} · navy ${cr(navy, f, 4.5)}</td>
    <td>fyld som tekst: ${cr(f, chalk, 4.5)} · ${cr(f, bg, 4.5)}</td>
    <td><span style="color:${ink};background:${chalk};padding:2px 8px;border-radius:6px;font-weight:700">${ink}</span> ${cr(ink, chalk, 4.5)} · ${cr(ink, bg, 4.5)}</td></tr>`).join('');
  const KINDS = [['none', 'Normalt syn'], ['deutan', 'Deuteranopi'], ['protan', 'Protanopi'], ['tritan', 'Tritanopi']];
  const NB = [['Children', '#F4C430'], ['Youth', '#FF8A3D'], ['Academy', '#4F7CFF'], ['Senior', '#14213D'], ['Tab/rød (#B3261E)', '#B3261E'], ['Alarm (#E4482F)', '#E4482F'], ['Overgang (#5B3FA8)', '#5B3FA8']];
  const strip = (k) => `<div style="display:flex;gap:4px">${D.filter(d => !d[0].includes('i dag')).map(([n, f]) => `<div style="text-align:center;width:66px"><div style="height:34px;border-radius:8px;background:${C.simulate(f, k)}"></div><div style="font-size:11.5px;color:#C9CEDA;margin-top:2px">${n.replace('Talent · hindbær', 'Talent')}</div></div>`).join('')}</div>`;
  const stripOld = (k) => `<div style="display:flex;gap:4px">${D.filter(d => !d[0].includes('hindbær')).map(([n, f]) => `<div style="text-align:center;width:66px"><div style="height:34px;border-radius:8px;background:${C.simulate(f, k)}"></div><div style="font-size:11.5px;color:#C9CEDA;margin-top:2px">${n.replace('Talent · i dag', 'Talent')}</div></div>`).join('')}</div>`;
  const de = (a, b, k) => C.de2000(C.simulate(a, k), C.simulate(b, k));
  const cls = (v) => v >= 20 ? 'ok' : v >= 10 ? 'mid' : 'bad';
  const deTable = `<table><tr><th>ΔE2000 til</th>${KINDS.map(([, l]) => `<th colspan="2">${l}<br><span style="font-weight:600">i dag · hindbær</span></th>`).join('')}</tr>
    ${NB.map(([n, h]) => `<tr><td>${n}</td>${KINDS.map(([k]) => { const o = de('#E4482F', h, k), r = de('#D9467A', h, k); return `<td class="${h === '#E4482F' ? '' : cls(o)}">${h === '#E4482F' ? '–' : o.toFixed(1)}</td><td class="${cls(r)}">${r.toFixed(1)}</td>`; }).join('')}</tr>`).join('')}</table>`;
  const filt = `<svg width="0" height="0" style="position:absolute">${['deutan', 'protan', 'tritan'].map(k => `<filter id="f-${k}" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="${C.M[k].map(r => r.join(' ') + ' 0 0').join(' ')} 0 0 0 1 0"/></filter>`).join('')}</svg>`;
  const phf = (src, k, cap) => `<div class="ph" style="--pw:250px"><img src="${src}" style="${k ? `filter:url(#f-${k})` : ''}"><div class="cap">${cap}</div></div>`;
  const body = `${filt}<h1>2 · Talent-farve: hindbær #D9467A mod i dag #E4482F (beslutning 4)</h1>${WARN(['Kontrast efter WCAG 2.x', 'Farveblindhed simuleret (Machado 2009, fuld styrke) – ikke målt på skærm'])}
  <div class="intro">Hvorfor: i dag deler Talent farve med alarmrødt (#E4482F) – rød betyder både "Talent" og "problem/tab". Hindbær holder Talent i den varme familie (Children → Youth → Talent → Academy-blå → Senior-navy), men skiller den fra tab/fejl. Farven bruges kun som prik, stribe, niveau-disk og chip; tekst i Talent-farve bruger altid ink-varianten <b>#A3254F</b>.</div>
  <div class="area"><h2>Farver, chips og kontrast (krav: tekst ≥ 4,5 · stor/fed tekst og grafik ≥ 3)</h2>
    <table><tr><th>Afdeling</th><th>Fyld</th><th>Chip / niveau-disk</th><th>Tekst på farven</th><th>Farven som tekst (kridt · baggrund)</th><th>Tekst-ink (kridt · baggrund)</th></tr>${rows}</table>
    <div class="cap" style="margin-top:8px">Hvid på hindbær = 4,11: ok til niveau-diskens tal (Big Shoulders 19 pt fed = "stor tekst", krav 3), ikke til brødtekst – derfor ink-varianten til tekst. Hindbær som tekst på kridt (3,98) bruges ikke; ink #A3254F giver 6,92 på kridt og 6,24 på baggrunden.</div></div>
  <div class="area"><div class="cols"><div><h2>Adskillelse ved farveblindhed</h2>
    ${KINDS.map(([k, l]) => `<div style="display:flex;gap:16px;align-items:center;margin:6px 0"><div style="width:110px;font-size:13px;font-weight:700">${l}</div><div><div style="font-size:11px;color:#A9B3C9">i dag</div>${stripOld(k)}</div><div><div style="font-size:11px;color:#A9B3C9">hindbær</div>${strip(k)}</div></div>`).join('')}</div>
    <div><h2>ΔE2000 (≥ 20 tydelig · 10–20 synlig · &lt; 10 svær)</h2>${deTable}
    <div class="cap" style="margin-top:6px">Hindbær er bedre end i dag mod Youth (35,9 mod 18,8), mod tab-rød (22,8 mod 13,5) og mod Youth/tab-rød ved deuteranopi og protanopi. Til gengæld rykker hindbær tættere på Academy (24,0) og overgangs-lilla (18,2) ved protanopi – stadig synligt. Svagest: <b>tritanopi Talent ↔ Youth (12,2)</b> – men den samme svaghed findes i dag (12,9), og afdelingen står altid med navn/forbogstav (segment, "T"-prik, kolonne), så farven er aldrig eneste kendetegn.</div></div></div></div>
  <div class="area"><h2>I en rigtig trupskærm (Talent 10 t, rigtige spillere og priser fra baseline)</h2><div class="row">
    ${phf(HPNG + 'h2-talent-old-red.png', '', '<b>I dag:</b> rød niveau-disk ligner fejl/tab')}<div class="sep"></div>
    ${phf(HPNG + 'h2-talent-raspberry.png', '', '<b>Hindbær</b> (forslag)')}
    ${phf(HPNG + 'h2-talent-raspberry.png', 'deutan', 'Hindbær · deuteranopi (simuleret)')}
    ${phf(HPNG + 'h2-talent-raspberry.png', 'protan', 'Hindbær · protanopi (simuleret)')}
    ${phf(HPNG + 'h2-talent-raspberry.png', 'tritan', 'Hindbær · tritanopi (simuleret)')}</div></div>
  <div class="rec"><b>Anbefaling:</b> godkend hindbær #D9467A (fyld) + #A3254F (tekst). Rød (#B3261E/#E4482F) reserveres til tab, fejl og alarmer. Kræver kun ændring af én token og afdelingsfarven i koden (ca. ½ dag inkl. snapshots). Åbent: test på fysisk telefon i dagslys (OLED-mætning gør hindbær mere pink).</div>`;
  return doc(1700, body);
}

// =====================================================================================
// 3 · Big Shoulders readability (decision 2)
// =====================================================================================
function sheetNumbers() {
  const st = (cash, net) => ({ ...S.h1000, cash, net });
  const hudBox = (html, font) => `<div class="app" style="width:390px;height:auto;overflow:hidden;border-radius:0 0 28px 28px;${font === 'inter' ? '--font-display:Inter;' : ''}">${html}</div>`;
  const interFix = `<style>.inter .cash,.inter .num,.inter .pill .val,.inter .mini-md span,.inter .stat .v{font-family:Inter!important;font-weight:800!important;letter-spacing:-.02em!important}</style>`;
  const VALS = [['$701.9K', '+$2071', 'I dag (1000 t)'], ['$9,999,999', '+$2,071', 'Fuldt beløb (7 cifre)'], ['$9.99M', '+$2,071', 'Forkortet (anbefalet i HUD)'], ['$1.21B', '+$1.21M', 'Milliard']];
  const club = (v, f) => `<div class="${f}">${hudBox(K.hudClub(st(v[0], v[1]), 'CLUB HUD · ' + v[2]).replace('<div class="proto">', '<div class="proto" style="display:none">'), f)}</div>`;
  const comp = (v, f) => `<div class="${f}">${hudBox(K.hud(st(v[0], v[1]), 'Squad · Div 2', 'x').replace('<div class="proto">', '<div class="proto" style="display:none">'), f)}</div>`;
  const grid = VALS.map(v => `<tr><td style="width:150px"><b>${v[2]}</b><br><code>${v[0]}</code></td><td>${club(v, 'bs')}<div style="height:8px"></div>${comp(v, 'bs')}</td><td>${club(v, 'inter')}<div style="height:8px"></div>${comp(v, 'inter')}</td></tr>`).join('');
  // cards + Dynamic Type
  const statCard = (scale, f) => `<div class="${f}" style="width:${Math.round(358)}px;background:var(--c-chalk);border-radius:20px;padding:14px;color:var(--c-navy);font-size:${15 * scale}px">
    <div style="font-size:${12 * scale}px;font-weight:700;letter-spacing:.08em;color:var(--c-turf)">MONEY PER MINUTE</div>
    <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">${[['Fees in', '$2170'], ['Costs', '$99.87'], ['Net', '+$2,071']].map(([k, v]) => `<div class="stat" style="background:#F6F3E4;border-radius:14px;padding:8px 10px;flex:1;min-width:${scale > 1.6 ? 300 : 0}px"><div style="font-size:${12 * scale}px;font-weight:700;color:var(--c-ink-2)">${k.toUpperCase()}</div><div class="v" style="font-family:var(--font-display);font-weight:700;font-size:${24 * scale}px;line-height:1.15">${v}</div></div>`).join('')}</div>
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:8px;gap:8px;flex-wrap:wrap"><span style="font-weight:600">Club Investment</span><span class="v" style="font-family:var(--font-display);font-weight:700;font-size:${22 * scale}px">$62,130</span></div></div>`;
  const dt = [1, 1.35, 2.0].map(s => `<div><div class="lab ${s === 1 ? 'b' : 'a'}">${s === 1 ? 'STANDARD (100 %)' : s === 1.35 ? 'xxxLARGE (≈135 %)' : 'AX3 (≈200 %)'}</div><div class="row" style="gap:10px">${statCard(s, 'bs')}${statCard(s, 'inter')}</div><div class="cap">Venstre: Big Shoulders · højre: Inter 800</div></div>`).join('');
  const glyphs = [12, 15, 22, 28].map(px => `<tr><td>${px} pt</td><td style="font-family:var(--font-display);font-weight:700;font-size:${px * 2}px;line-height:1.1;white-space:nowrap">$0123456789.,KMB</td><td style="font-family:Inter;font-weight:800;font-size:${px * 2}px;line-height:1.1;white-space:nowrap">$0123456789.,KMB</td><td id="mm${px}"></td></tr>`).join('');
  const body = `${interFix}<h1>3 · Big Shoulders: læsbarhed ved store pengebeløb (beslutning 2)</h1>${WARN(['Renderet i Chromium – iOS tegner skrift lidt anderledes', 'Fysisk størrelse beregnet for iPhone 15 (1 pt = 0,166 mm)'])}
  <div class="intro">HUD'en i de to rigtige varianter (Club 168 pt og kompakt 114 pt) med fire beløb, i Big Shoulders (venstre) og Inter 800 (højre). Samme bredde (390 pt). Nederst kort med tal ved Dynamic Type og en ciffer-test (vist 2× forstørret).</div>
  <div class="area"><table><tr><th>Beløb</th><th>Big Shoulders (forslag)</th><th>Inter 800 (alternativ)</th></tr>${grid}</table>
    <div class="cap" style="margin-top:8px"><b>Fund:</b> "$9,999,999" passer i begge HUD'er med Big Shoulders, men klubnavnet afkortes ("Testbridge Rov…"); med Inter er kassen markant bredere – klubnavnet afkortes allerede ved $701.9K og kraftigt ved 7 cifre. Big Shoulders er smal og er derfor <b>bedre</b> til lange beløb. Problemet er ikke skriften, men 7 cifre i en HUD: vis højst 4 betydende cifre ($9.99M, $1.21B) og rund <b>ned</b> (aldrig mere, end man har). Det fulde beløb står i Finances.</div></div>
  <div class="area"><h2>Kort og Dynamic Type (HUD'en har loft på 1,3×, kort skalerer fuldt)</h2><div style="display:flex;flex-direction:column;gap:14px">${dt}</div>
    <div class="cap" style="margin-top:8px">Ved xxxLarge klipper Inter allerede "+$2,071" i det smalle felt – Big Shoulders passer. Ved AX3 ombrydes felterne til én pr. linje; beløb i kort må aldrig afkortes med "…" – brug ombrydning eller formatet $62.1K.</div></div>
  <div class="area"><h2>Ciffer-test (vist 2×) og fysisk cifferhøjde</h2><table><tr><th>Størrelse</th><th>Big Shoulders</th><th>Inter 800</th><th>Cifferhøjde på iPhone</th></tr>${glyphs}</table>
    <div class="cap" style="margin-top:8px">Big Shoulders har høje cifre (større cifferhøjde end Inter ved samme punktstørrelse) og tydelig 1/7, 3/8, 6/9 fra 15 pt. Ved 12 pt er komma og punktum små → brug <b>ikke</b> Big Shoulders under 15 pt (netto/min-linjen under kassen er allerede Inter).</div></div>
  <div class="rec"><b>Anbefaling:</b> behold Big Shoulders til tal ≥ 15 pt med tabelcifre; Inter til alt under 15 pt. Regel for beløb: højst 4 betydende cifre i HUD og knapper ($701.9K, $9.99M, $1.21B), rundet ned; fulde beløb kun i Finances og Review. Afgøres endeligt ved test på 2–3 fysiske iPhones (SE, 15, Pro Max) i dagslys.</div>
  <script>
  const mm = (font, px) => { const c = document.createElement('canvas').getContext('2d'); c.font = font.replace('PX', px + 'px'); const m = c.measureText('8'); return m.actualBoundingBoxAscent; };
  document.fonts.ready.then(() => { for (const px of [12, 15, 22, 28]) { const b = mm('700 PX "FCI Display"', px), i = mm('800 PX Inter', px);
    document.getElementById('mm' + px).innerHTML = 'Big Shoulders <b>' + (b * 0.1657).toFixed(2) + ' mm</b> · Inter <b>' + (i * 0.1657).toFixed(2) + ' mm</b>'; } document.body.dataset.ready = 1; });
  </script>`;
  return doc(1500, body, `<style>${K.CSS.replace(/html,body\{background:#2a2f3a\}/, '')}</style>`).replace(`<style>${CSS}</style>`, `<style>${CSS}.wrap .app{display:block}.wrap .row{border-top:0;min-height:0;padding:0}</style>`);
}

// =====================================================================================
// 4 · Shop (decision 6 + "Shop easily accessible")
// =====================================================================================
function sheetShop() {
  const g10 = H.goalCalc('h10'), g1k = H.goalCalc('h1000'), m = H.money;
  const tbl = (g) => `<table><tr><th>Pakke</th><th>Beløb (min × netto)</th><th>Kasse efter</th><th>Mål ${m(g.total)}</th></tr>${H.PACKS.map(([n, p, mins]) => { const a = mins * g.net, af = g.cash + a; return `<tr><td>${n} <span style="color:#A9B3C9">${p}*</span></td><td>${m(a)} · ${mins} min</td><td>${m(af)}</td><td class="${af >= g.total ? 'ok' : ''}">${af >= g.total ? '✓ dækket · ' + m(af - g.total) + ' tilbage' : Math.floor(af / g.total * 100) + ' % · mangler ' + m(g.total - af)}</td></tr>`; }).join('')}</table>`;
  const body = `<h1>4 · Butik: let adgang og ærlige eksempler (beslutning 1 og 6)</h1>${WARN(['Pakker, navne og priser uændrede = pladsholdere (*)', 'Investeringspriser = rigtige baseline-priser (bz-05 10 t, bz-06 1000 t)'])}
  <div class="intro">I dag ligger butikken i Business › "Club shop" (2 tryk fra Club, og navnet kan forveksles med stadionets Fan shop/Megastore). History erstatter More, så butikken skal have en fast, synlig dør.</div>
  <div class="area"><h2>Hvor ligger Shop? (tryk fra Club-fanen)</h2><table><tr><th>Mulighed</th><th>Tryk</th><th>Vurdering</th></tr>
    <tr><td><b>A · Kassebeløbet i HUD'en → Shop</b> (lille ⊕ ved beløbet)</td><td class="ok">1 – fra alle faner</td><td>Anbefalet. Samme sted på alle 5 faner, konvention i idle-spil, intet badge/rød prik/nedtælling. Netto/min-pillen → Finances.</td></tr>
    <tr><td>B · Business › <b>Shop</b> (segmentet omdøbes fra "Club shop")</td><td>2 (1 hvis Business husker segmentet)</td><td>Bevares som det "rigtige" hjem; omdøbning fjerner forveksling med Fan shop.</td></tr>
    <tr><td>C · Genvejsrække på Club ("Shop · optional packs")</td><td>1 + scroll</td><td>Ikke nødvendig, når A findes; tilføjer støj på Club.</td></tr></table></div>
  <div class="area"><div class="row">
    ${ph(HPNG + 'h4-club-shop-door.png', '<b>A:</b> kassen i HUD\'en er døren (⊕). 44 pt trykflade')}
    ${ph(HPNG + 'h4-shop-sheet.png', '<b>A:</b> Shop åbner som ark over Club – luk = tilbage, hvor man var')}
    ${ph(HPNG + 'h4-shop-10h.png', '<b>B:</b> Business › Shop · 10 t. "Dit næste mål" + pr. pakke: ≈ min indtægt og hvad det rækker til')}
    ${ph(HPNG + 'h4-shop-1000h.png', '1000 t: ingen pakke når målet – det står der ærligt')}
    ${ph(HPNG + 'h4-shop-review.png', 'Review: "What this can buy now" låses sammen med beløbet')}</div></div>
  <div class="area"><div class="cols"><div><h2>Beregning · 10 t (kasse ${m(g10.cash)}, +${m(g10.net)}/min)</h2><div class="cap" style="margin-bottom:6px">Mål: ${g10.goal} = ${g10.parts.map(([n, p]) => n + ' ' + m(p)).join(' + ')}. Uden pakke: ≈ ${Math.ceil(g10.short / g10.net)} min spil.</div>${tbl(g10)}</div>
    <div><h2>Beregning · 1000 t (kasse ${m(g1k.cash)}, +${m(g1k.net)}/min)</h2><div class="cap" style="margin-bottom:6px">Mål: ${g1k.goal} – alle seks kapacitetsposter skal hæves (${m(g1k.total)}). Uden pakke: ≈ ${(g1k.short / g1k.net / 60).toFixed(1)} t spil.</div>${tbl(g1k)}</div></div></div>
  <div class="area"><h2>Regler for "What this can buy now" (ingen vildledning)</h2><ul class="l">
    <li>Kun køb, der findes <b>nu</b>, med den <b>aktuelle</b> pris – beregnet når butikken åbnes og låst i Review sammen med beløbet.</li>
    <li>Målet vælges af spillet efter fast rækkefølge: 1) flaskehals (fx fuld trup), 2) næste stadiontrin/ring (når funktionen er godkendt), 3) største synlige opgradering. Målet vælges uafhængigt af pakkerne – aldrig et mål, der er valgt for at få en pakke til at se god ud (ved 1000 t flytter små pakker kun 1–3 %, og det står der).</li>
    <li>Vis altid "<b>Without a pack: ≈ X of play</b>" – spilleren ser, at det også kan nås gratis.</li>
    <li>Hvis en pakke er større end målet: "Covers the goal · $X left over" og én linje: "bigger packs don't unlock anything extra today".</li>
    <li>Hvis ingen pakke når målet: sig det ("No pack reaches this goal today"). Sammensatte mål forklares ("Coaches alone do not raise capacity").</li>
    <li>Ord, der ikke bruges: "unlock", "boost", "best value", "limited", "only today". Ingen nedtælling, ingen forvalgt pakke, "Not now" lige så stor som køb.</li>
    <li>Allerede råd til uden pakke? List det ("Already affordable without a pack: …") – så ingen køber noget, de allerede kan betale.</li></ul></div>
  <div class="rec"><b>Anbefaling:</b> A (kassen → Shop, 1 tryk overalt) + B (Business › Shop som hjem, omdøbt). Pakkerne viser "≈ N min of income" og ét ærligt, beregnet mål med "uden pakke ≈ X". Indsats: dør i HUD og ark ½–1 dag; målberegning og tekster 1–1,5 dag (genbruger Business' egne prisfunktioner). Pakker og priser uændrede.</div>`;
  return doc(1720, body);
}

// =====================================================================================
// 5 · Win chance bands (decision 7)
// =====================================================================================
function sheetWin() {
  const rows = K.BANDS.map(([min, w, n], i) => { const max = i === 0 ? 100 : K.BANDS[i - 1][0] - 1; return `<tr><td><span style="display:inline-flex;gap:3px">${Array.from({ length: 5 }, (_, j) => `<i style="display:block;width:12px;height:7px;border-radius:3px;background:${j < n ? '#9BE5AE' : '#FFFFFF2E'}"></i>`).join('')}</span></td><td><b>${w}</b></td><td>${min}–${max} %</td><td>${({ 'Strong favourite': 'Div 15 mod Div 20-hold', Favourite: '74 % (10 t, vs Marston)', 'Even match': '44 % (1000 t, vs Stonehill)', Underdog: '31 % (pokal 10 t, Div 15 vs Div 7)', 'Big underdog': '≈ 12 % (giant killing, 8 divisioner)' })[w]}</td></tr>`; }).join('');
  const body = `<h1>5 · Sejrschance uden falsk præcision (beslutning 7)</h1>${WARN(['Samme motortal som i dag – kun visningen ændres'])}
  <div class="intro">"74 %" lover mere præcision, end motoren har (styrke mod styrke + tilfældighed). Forslag: ét ord + 5 streger overalt (Club-kort, Matchday, pokal). Procent-intervallet vises kun i forklaringsarket ved tryk. Pokalen siger "to go through".</div>
  <div class="area"><div class="cols"><div><h2>Bånd (én komponent: <code>winBand(pct)</code>)</h2><table><tr><th></th><th>Ord</th><th>Motortal</th><th>Eksempel i prototyperne</th></tr>${rows}</table>
    <div class="cap" style="margin-top:8px">Intervallerne i arket er 60–74 % osv., ikke det præcise tal. Grænserne kan justeres efter simulering (hvor ofte vinder en "Favourite" faktisk?).</div></div>
    <div><h2>Tekstregler</h2><ul class="l"><li>Liga: "<b>Favourite</b> · win chance". Pokal: "<b>Underdog</b> · to go through" (inkl. evt. forlænget/straffe – afhænger af pokalmotoren).</li>
    <li>Forklaring bevares: "from both sides' strength. The best players play automatically" + "an estimate, not a promise – upsets happen".</li>
    <li>Ingen farve-alarm ved Underdog (rød = tab). Stregerne er grønne/grå.</li>
    <li>VoiceOver: "Favourite, 4 of 5, win chance".</li></ul></div></div></div>
  <div class="area"><div class="row">
    ${ph(FPNG + 'home-club-10h.png', '<b>Før:</b> "74%"', 260)}${ph(HPNG + 'home-club-10h.png', '<b>Efter:</b> "Favourite"', 260)}<div class="sep"></div>
    ${ph(FPNG + 'cup-draw-10h.png', '<b>Før:</b> pokal "31%"', 260)}${ph(HPNG + 'cup-draw-10h.png', '<b>Efter:</b> "Underdog · to go through"', 260)}<div class="sep"></div>
    ${ph(HPNG + 'match-hub-1000h.png', 'Matchday 1000 t: "Even match"', 260)}${ph(HPNG + 'h5-win-detail.png', 'Tryk → forklaringsark med båndene', 260)}</div></div>
  <div class="rec"><b>Anbefaling:</b> brug båndene både i liga og pokal (konsekvent, ingen falsk præcision). Det ændrer K-kritikkens "behold % i dag" – det er bevidst efter ejerens beslutning 7. Indsats: ½ dag (én komponent, 3 steder, VoiceOver-tekst).</div>`;
  return doc(1880, body);
}

// =====================================================================================
// 6 · Talent event (decision 8)
// =====================================================================================
function sheetTalentEvent() {
  const yrs = Array.from({ length: 12 }, (_, i) => i);
  const ev = { 1: 'sheet', 2: 'banner', 4: 'banner', 6: 'sheet', 7: 'banner', 10: 'sheet' };
  const tl = `<div style="display:flex;gap:6px;align-items:flex-end">${yrs.map(i => `<div style="width:92px;text-align:center"><div style="height:56px;border-radius:10px;background:${ev[i] === 'sheet' ? 'linear-gradient(#2A3D6B,#14213D)' : ev[i] ? '#FCE4EE' : '#313850'};border:${ev[i] === 'sheet' ? '2px solid #F4C430' : '1px solid #3A4260'};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:${ev[i] === 'sheet' ? '#F4C430' : '#A3254F'}">${ev[i] === 'sheet' ? 'NEWS SHEET' : ev[i] ? 'row + banner' : ''}</div><div class="cap" style="font-size:12px">Klubår ${i + 1}</div></div>`).join('')}</div>`;
  const body = `<h1>6 · Talentbegivenhed: sjælden, rolig og med reel betydning (beslutning 8)</h1>${WARN(['Spiller og historik illustrative', '"Fast-track" er en ny indstilling – kræver motorbeslutning'])}
  <div class="intro">Højst én gang pr. klubår, ingen konfetti, stråler eller "★★★★★ POTENTIAL"-kort. Den skal være særlig, fordi den <b>betyder</b> noget: hvorfor han er speciel (sammenlignet med klubbens egen historie), hvilken generation han kan bære, hvornår han forventes at debutere – og ét reelt valg.</div>
  <div class="area"><div class="row">
    ${ph(FPNG + 'squad-talent-news.png', '<b>F-samlet:</b> "Academy news"-ark (godkendt tone)', 280)}<div class="sep"></div>
    ${ph(HPNG + 'h6-talent-event.png', '<b>Ny:</b> mørkt "museums"-ark (History-sproget), guld-hårlinje, tre fakta, debut-tidslinje og valg: Fast-track / Normal path', 280)}
    ${ph(HPNG + 'h6-talent-fallback.png', '<b>Under baren:</b> ingen ark – en rolig "New in Talent"-række og en prik på Talent-segmentet', 280)}
    <div style="flex:1;min-width:380px"><h2>Hvornår vises arket?</h2><ul class="l">
      <li>Klubbens <b>første 5★</b> nogensinde, <b>eller</b> højeste potentiale "since …" (ny rekord over ≥ 50 sæsoner).</li>
      <li>Og højst <b>én gang pr. klubår</b> (= én seniorsæson: 12 kampdage ≈ 1 times aktivt spil – derfor er rekord-baren det, der gør den sjælden). Ellers række + banner (Since you left).</li>
      <li>Aldrig i første session, aldrig oven i en anden belønning (kø), aldrig med reklame bagefter.</li></ul>
      <h2 style="margin-top:12px">Hvad gør den særlig?</h2><ul class="l">
      <li><b>Why he's special</b>: sammenlignet med klubbens egen historie (Thorsen, Hall of Legends) – ikke med en sjældenhedsskala.</li>
      <li><b>Top of his class / generation</b>: årgangen (bruger overgangsgruppens generationssprog) og den linje, han kan bære (tyndeste linje i Senior).</li>
      <li><b>Projected senior debut</b>: niveau 10 → Academy, 15 → Senior (rigtige oprykningsniveauer); sæson beregnes af træningstempo.</li>
      <li><b>Valg</b>: <i>Fast-track</i> = trænes først hver kampdag, så længe kassen rækker (normal pris), og rykker op straks; <i>Normal path</i> = som i dag. Kan ændres på spillerkortet.</li>
      <li>Gemmes i History › Records ("Highest potential since …") og på spillerkortet.</li></ul></div></div></div>
  <div class="area"><h2>Frekvens over 12 klubår (eksempel)</h2>${tl}<div class="cap" style="margin-top:6px">Kun 3 ark på 12 år; resten er stille rækker. Reduce Motion: arket toner ind (≤ 120 ms), ingen bevægelse.</div></div>
  <div class="rec"><b>Anbefaling:</b> brug det nye ark med de tre fakta og debut-tidslinjen. Valget Fast-track/Normal er den "reelle betydning" – men det er en ny motorindstilling (auto-træn én spiller), så ejeren bør godkende den først; uden den vises kun "View player". Indsats: ark 1–1,5 dag; fast-track 1–2 dage (motor + test).</div>`;
  return doc(1700, body);
}

// =====================================================================================
// 7 · Stadium visual stages (decision 10)
// =====================================================================================
function sheetStadium() {
  const ST = [
    ['1 · Grass & rail', 'g-10min.jpg', 'Senior-stadion ikke bygget', 'Før Senior ($150)', 'Græsbane, rækværk, "Future stadium"-skilt', 'Findes (V2)'],
    ['2 · Senior ground', 'g-10h.jpg', 'Stadion bygget · gns. tribuneniveau ≥ 1', '≈ Div 20–14', 'Reklamebander, kridtstreger, lave terrasser; projektører ved tribunesum ≥ 8', 'Findes (V2 10 t / L1)'],
    ['3 · Seated stands', 'stand-L2.jpg', 'gns. tribuneniveau ≥ 3', '≈ Div 14–9', 'Sæderækker i klubfarve, flag, klubnavn på hovedtribunen', 'Findes (L2)'],
    ['4 · Enclosed ground', 'stand-L3.jpg', 'gns. tribuneniveau ≥ 6', '≈ Div 9–4', 'Lukkede hjørner, overdækning, storskærm, to etager', 'Findes (L3)'],
    ['5 · Landmark bowl', 'stand-L4.jpg', 'gns. tribuneniveau ≥ 12', '≈ Div 4–1', 'Fuld skål, bue/landmark, lyst tag', 'Findes (L4)'],
    ['6 · Ring stadium', null, 'Stadionringe 1–10 (funktionsflag)', 'Div 1 + ringe', 'Overetager rundt om skålen; ringe-badge fyldes', 'Ny kunst'],
  ];
  const card = ([t, img, trig, div, vis, art], i) => `<div style="width:260px;background:#FFFBF0;color:#14213D;border-radius:18px;overflow:hidden;border:1px solid #D6D6BE;border-bottom-width:3px">
    <div style="height:170px;position:relative;background:${img ? `url(../assets/${img}) ${img.startsWith('stand') ? '50% 0%/100% auto' : '50% 50%/cover'}` : 'repeating-linear-gradient(135deg,#DCD9C6 0 12px,#E9E6D3 12px 24px)'}">${img ? '' : `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:800;color:#5E6253;font-size:14px;padding:20px">Ny kunst<br>(overetage-ring på L4-skålen)</div>`}
    <span style="position:absolute;left:8px;top:8px;background:#14213DE0;color:#F4C430;border-radius:8px;padding:2px 8px;font-size:12px;font-weight:800">${div}</span></div>
    <div style="padding:10px 12px;display:flex;flex-direction:column;gap:4px"><b style="font-size:16px">${t}</b><div style="display:flex;gap:3px">${ST.map((s, j) => `<i style="display:block;width:${j === i ? 22 : 14}px;height:6px;border-radius:3px;background:${j <= i ? '#F4C430' : '#D6D6BE'}"></i>`).join('')}</div>
    <div style="font-size:12.5px;line-height:17px;color:#5E6253"><b style="color:#14213D">Udløses:</b> ${trig}</div><div style="font-size:12.5px;line-height:17px;color:#5E6253"><b style="color:#14213D">Synligt:</b> ${vis}</div>
    <div style="font-size:12px;font-weight:800;color:${art === 'Ny kunst' ? '#B3261E' : '#1B7A43'}">${art}</div></div></div>`;
  const body = `<h1>7 · Stadionet i få, tydelige visuelle trin (beslutning 10, 5)</h1>${WARN(['Kunsten er ikke omfarvet (standardpalet)', 'Divisioner pr. trin = estimat – verificeres i simulering', 'Indsats = estimat'])}
  <div class="intro"><b>Vigtigt fund:</b> appen har allerede trinlogikken: <code>visualStages(game).stadium</code> i <code>game/grounds.ts</code> giver 0–4 ud fra gennemsnittet af de fire tribuners niveau (trin ved 1, 3, 6 og 12), og den vektor-tegnede Club-kortvisning bruger allerede klubbens primærfarve til sæderækker, hjørner og storskærm. Forslaget navngiver disse trin, tilføjer et 6. trin til stadionringene og bruger de eksisterende A+C-renders (S4: stand L1–L4, grounds V2) som "helt"-billede pr. trin – ingen kunst pr. opgradering.</div>
  <div class="area"><h2>Trin-strip (store investeringer kan ses)</h2><div class="row" style="gap:12px">${ST.map(card).join('')}</div></div>
  <div class="area"><div class="row">
    ${ph(HPNG + 'h7-stadium-stage.png', 'Stadium-fanen: "Senior ground · stage 2/6" med trin-streger og "Stage 3 · Seated stands at average stand level 3" under næste mål', 280)}
    ${ph(HPNG + 'h7-stage-up.png', 'Trinskift = niveau 2-belønning: halvt ark, før/efter, sæder, næste trin. Gemmes i History › Milestones. Reduce Motion: kun krydsfade', 280)}
    ${ph(HPNG + 'stadium-1000h.png', '1000 t: trin 5 (Landmark bowl) + ringe-badge som næste mål (F-samlet, uændret)', 280)}
    <div style="flex:1;min-width:420px"><h2>Klubfarver senere (beslutning 5)</h2>
      <div style="display:flex;gap:12px;align-items:flex-start"><div style="width:200px;height:150px;border-radius:14px;background:url(../assets/map-1000h.png) 0% 30%/220% auto;border:1px solid #3A4260;flex:none"></div>
      <div class="cap" style="margin:0">Club-kortet (vektor) er <b>allerede</b> i klubfarver: TBR's røde sæder ved 1000 t. Kun de rasteriserede A+C-helte (L1–L4) er grønne. Plan: to farvemasker pr. trin (primær = sæder/facade, sekundær = kanter/flag) → omfarvning i appen (V0-ark 09). Ingen ny kunst pr. klub.</div></div>
      <h2 style="margin-top:14px">Indsats (estimat)</h2><table><tr><th>Del</th><th>Estimat</th></tr>
      <tr><td>Navngivne trin + streger på Stadium-helten (logik findes)</td><td>0,5–1 udviklerdag</td></tr>
      <tr><td>Trinskift-ark + History-milepæl (genbruger ring-arkets komponent)</td><td>1–1,5 udviklerdag</td></tr>
      <tr><td>Fælles kamera: L1–L4 er nærbilleder, der mest adskiller sig i tribunehøjde og tag. For tydelige trin bør de 5 eksisterende scener re-renderes i samme oversigtskamera (som g-10h/g-100h)</td><td>1–2 kunstdage</td></tr>
      <tr><td>Farvemasker til klubfarver, 5 trin × 2 masker</td><td>1,5–3 kunstdage</td></tr>
      <tr><td>Trin 6 "Ring stadium" (ny render: overetage-ring)</td><td>3–5 kunstdage (kan vente)</td></tr>
      <tr><td><b>Lancering (trin 1–5 + ark, uden omfarvning)</b></td><td><b>≈ 2,5–4,5 dage</b></td></tr></table></div></div></div>
  <div class="rec"><b>Anbefaling:</b> lancér med 5 navngivne trin (de findes i koden) + trinskift-arket, med eksisterende renders. Omfarvning (beslutning 5) og trin 6 kommer bagefter. Åbent: skal trinnet følge tribunernes gennemsnit (som koden i dag) eller det samlede antal pladser? Gennemsnittet belønner at udbygge alle fire tribuner.</div>`;
  return doc(1720, body);
}

// =====================================================================================
// 8 · Direct actions from the player overview
// =====================================================================================
function sheetDirect() {
  const body = `<h1>8 · Sælg, træn og ryk op direkte fra spilleroversigten</h1>${WARN(['Salgspriser illustrative (F-samlet-formel)', 'Løn, træningspris, gebyr og oprykningsniveau = motorens rigtige formler'])}
  <div class="intro">F-samlets række beholdes (navn, niveau, position, alder, ★, én status, <b>én</b> knap). Nyt: (1) tryk på rækken folder handlingerne ud <i>i listen</i> (swipe venstre = samme), (2) <b>Select</b> til flere på én gang med samlet konsekvens, (3) hver knap viser den økonomiske følge. Ingen ekstra skærm, intet spillerkort nødvendigt.</div>
  <div class="area"><div class="row">
    ${ph(FPNG + 'squad-senior-1000h.png', '<b>F-samlet:</b> én Sell-knap pr. række (beholdes)', 280)}<div class="sep"></div>
    ${ph(HPNG + 'h8-senior-swipe.png', '<b>Tryk på række:</b> Train (pris → niveau, løn +) og Sell (+kasse, løn −), hvem der overtager pladsen, Undo 5 s', 280)}
    ${ph(HPNG + 'h8-senior-select.png', '<b>Select:</b> filtre (30+, Veterans, Not in XI) og bundbjælke med kasse, nettoløn og hvem der rykker op fra overgangsgruppen', 280)}
    ${ph(HPNG + 'h8-talent-direct.png', '<b>Ungdom (Talent 10 t, rigtige spillere):</b> Train viser "→ Lv 10, then moves up free"; Move up viser gebyr −$1.50/min', 280)}
    ${ph(FPNG + 'transfer-sell-undo.png', 'Undo-toast efter salg (F-samlet, uændret)', 280)}</div></div>
  <div class="area"><h2>Handlinger og konsekvenser pr. afdeling (rigtige regler fra game/config.ts)</h2><table>
    <tr><th>Afdeling</th><th>Knap i rækken</th><th>Udfoldet / swipe</th><th>Konsekvens vist</th></tr>
    <tr><td>Children (gebyr $1/min)</td><td>Train</td><td>Train · Move up (niveau 3)</td><td>Move up: gebyr <span class="ok">+$2.00/min</span> (Youth betaler $3)</td></tr>
    <tr><td>Youth ($3/min)</td><td>Train</td><td>Train · Move up (niveau 6)</td><td>Move up: gebyr <span class="bad">−$1.00/min</span></td></tr>
    <tr><td>Talent ($2/min)</td><td>Train / Move up (gul ved niveau 10)</td><td>Train · Move up</td><td>Move up: <span class="bad">−$1.50/min</span> · Talent 4→3 · Academy 2→3</td></tr>
    <tr><td>Academy ($0.50/min)</td><td>Train / Move up (niveau 15)</td><td>Train · Move up</td><td>Move up: <span class="bad">−$0.50/min</span> + løn ≈ niveau × $0.02 · kræver ledig Senior-plads, ellers overgangsgruppen</td></tr>
    <tr><td>Senior (løn)</td><td>Sell</td><td>Train · Sell · Card</td><td>Train: pris, Lv +1, løn +lv-andel · Sell: <span class="ok">+kasse</span>, løn <span class="ok">−</span>, 25→24, hvem der rykker op</td></tr>
    <tr><td>Flere (Select)</td><td>–</td><td>Train N · Sell N · Move up N</td><td>Sum af kasse og løn, antal i startopstillingen, linjer (DEF/MID/FWD) før → efter</td></tr></table>
    <div class="cap" style="margin-top:8px">Massesalg går altid via ét Review-ark (2 tryk) + Undo. Enkeltsalg: 1 tryk + 5 s Undo (som F-samlet). "Sell" er en neutral knap (ikke rød), fordi salg til fair værdi ikke er et tab.</div></div>
  <div class="rec"><b>Anbefaling:</b> tryk-for-at-folde-ud som primær vej (synlig og VoiceOver-venlig; swipe er kun genvej), Select med samlet konsekvens. Alt bruger eksisterende formler. Indsats: 3–4 udviklerdage oven i F-samlets række (udfoldning, swipe, Select-tilstand, bundbjælke, tests). <b>Åbent:</b> i dag er salgsprisen floor(niveau × 0,5) ($80 for Schneider); F-samlets "fair value" ($276K) kræver ejerens godkendelse af en ny prisformel.</div>`;
  return doc(1600, body);
}

// =====================================================================================
// 9 · Overlap fixes (before = F-samlet, after = H)
// =====================================================================================
function sheetFixes() {
  const ov = JSON.parse(fs.readFileSync(path.join(ROOT, 'overlap-before-after.json'), 'utf8'));
  const box = (x, y, w, h) => `<div style="position:absolute;left:${x * 300 / 390}px;top:${y * 300 / 390}px;width:${w * 300 / 390}px;height:${h * 300 / 390}px;border:3px solid #FF3B30;border-radius:10px;box-shadow:0 0 0 2px #fff8"></div>`;
  const pair = (id, cap, boxes) => `<div style="display:flex;gap:10px;align-items:flex-start"><div class="ph" style="--pw:300px;position:relative"><div style="position:relative"><img src="${FPNG}${id}.png">${boxes.map(b => box(...b)).join('')}</div><div class="cap"><b>Før</b> · ${cap}</div></div>
    <div class="ph" style="--pw:300px"><img src="${HPNG}${id}.png"><div class="cap"><b>Efter</b></div></div></div>`;
  const tbl = Object.entries(ov).map(([f, [b, a]]) => `<tr><td>${f.replace('.html', '')}</td><td class="${b ? 'bad' : 'ok'}">${b}</td><td class="${a ? 'mid' : 'ok'}">${a}</td></tr>`).join('');
  const body = `<h1>9 · Rettede prototypefejl: overlappende tekst (F-samlet → H)</h1>${WARN(['Fundet både visuelt og med DOM-tjek (src/overlap-check.js)'])}
  <div class="intro"><b>Hovedfejlen</b> (Club 1000 t, ejerens observation): handlingsdokken havde en gennemsigtig overkant, og indholdet fortsatte under den – teksten i "Needs you"-kortet stod mellem og under knapperne. Samme fejl på alle Club-skærme med dok (10 min, 10 t, 1000 t, Since you left, FTUE). <b>Rettelse:</b> dokken er uigennemsigtig, scroll-området slutter ved dokkens overkant (680 pt) med en kort fade, og på 1000 t står "Needs you" først (det er det, dokkens "Promote 174" handler på).</div>
  <div class="area"><div class="row" style="gap:22px">
    ${pair('home-club-1000h', '"Needs you"-tekst under dokkens knapper', [[16, 640, 358, 120]])}
    ${pair('home-club-10h', '"Next step"-tekst under dokken; chip ombrudt ("21 / COACHES")', [[16, 620, 358, 140], [24, 196, 280, 60]])}
    ${pair('home-club-10min', 'Kort under dokken; "+ Kit" ombrudt i 3 linjer', [[16, 640, 358, 120]])}</div>
    <div class="row" style="gap:22px;margin-top:18px">
    ${pair('squad-senior-1000h', '"174"-badge dækker "Academy"; "FWD · THIN" ombrudt', [[228, 118, 70, 50], [280, 255, 80, 75]])}
    ${pair('history-former-players', '"· 88 goals" løber ind under Induct-knappen', [[250, 345, 130, 45]])}
    ${pair('history-season-archive', '"S990–95" brudt over to linjer', [[22, 650, 70, 50]])}</div>
    <div class="row" style="gap:22px;margin-top:18px">
    ${pair('match-hub-1000h', 'Kicker ombrudt med forældreløst "12"', [[22, 195, 300, 45]])}
    ${pair('cup-draw-10h', 'Kicker ombrudt; "31%" (se ark 5)', [[22, 195, 260, 45]])}
    <div style="flex:1;min-width:420px"><h2>DOM-tjek: tekst over tekst / under dok (alle 46 F-skærme)</h2><table><tr><th>Skærm</th><th>Før</th><th>Efter</th></tr>${tbl}</table>
    <div class="cap" style="margin-top:6px">Tæller reelle fund (synlig tekst over anden tekst eller under dok/toast). Tilbage efter: "CUP SHOCK"-stemplet (bevidst lagt over titlen) og kampbanneret, der med vilje ligger over indhold (uigennemsigtigt, regel H). Indhold, der scroller under den svævende glas-fanebar, tælles ikke (iOS-standard).</div></div></div></div>
  <div class="rec"><b>Rettelser i kit:</b> uigennemsigtig dok + scroll-klip ved 680 pt · chip-kicker på én linje (coaches flyttet til Business) · afdelingsbadge som prik ved tallet (antal i VoiceOver) · meta-linjen klippes ved rækkens knap · arkiv-kolonne uden ombrydning · kortere kickers. Alle 46 F-skærme er genrenderet i <code>H-opfoelgning/png/</code> med rettelserne (og sejrschance-båndet).</div>`;
  return doc(1700, body);
}

const SHEETS = { '01-app-ikon': [sheetIcon, 2], '02-talent-farve': [sheetTalent, 2], '03-big-shoulders': [sheetNumbers, 2], '04-butik': [sheetShop, 2], '05-sejrschance': [sheetWin, 2],
  '06-talent-begivenhed': [sheetTalentEvent, 2], '07-stadion-trin': [sheetStadium, 2], '08-direkte-handlinger': [sheetDirect, 2], '09-rettede-overlap': [sheetFixes, 2] };

(async () => {
  const filter = process.argv[2];
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const [id, [fn, dpr]] of Object.entries(SHEETS)) {
    if (filter && !id.includes(filter)) continue;
    const html = path.join(OUT, id + '.html'); fs.writeFileSync(html, fn());
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: dpr }); const p = await ctx.newPage();
    await p.goto('file://' + html); await p.waitForLoadState('load'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const w = await p.evaluate(() => document.querySelector('.wrap').getBoundingClientRect().width);
    await p.setViewportSize({ width: Math.ceil(w), height: 900 });
    const out = path.join(OUT, id + '.png');
    await p.screenshot({ path: out, fullPage: true }); await ctx.close();
    // ≤ 3 MB: try lossless optimise, then 256-colour quantise (Floyd–Steinberg for photo-heavy sheets), then downscale
    execFileSync('python3', ['-c', `
import os
from PIL import Image
p='${out}'; lim=3*1024*1024
im=Image.open(p).convert('RGB'); im.save(p,optimize=True)
if os.path.getsize(p)>lim:
  im.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.FLOYDSTEINBERG).save(p,optimize=True)
s=1.0
while os.path.getsize(p)>lim:
  s*=0.88; j=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
  j.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.FLOYDSTEINBERG).save(p,optimize=True)
print(os.path.basename(p), Image.open(p).size, round(os.path.getsize(p)/1048576,2),'MB')`], { stdio: 'inherit' });
  }
  await browser.close();
})();
