// Squad overview screens (senior + youth, many-player states). Placeholder numbers.
const B = require('./base');
const { page, header, tabs, deptSeg, flag, pos, stars, lv } = B;

// Senior squad at ~1000 h (names/levels/ages from baseline sq-14 late-1000h; pos/stars/values = placeholders)
const SENIORS = [
  // name, nat, lvl, age, pos, stars, wage, value, chips
  ['Paul Schneider', 'DE', 160, 36, 'FWD', 4, '7.70', '232K', ['fare']],
  ['Noé Dupont', 'FR', 145, 34, 'FWD', 4, '6.33', '130K', ['vet']],
  ['Paul Braun', 'DE', 138, 33, 'DEF', 3, '5.74', '122K', ['vet']],
  ['António Santos', 'PT', 135, 30, 'MID', 4, '4.85', '378K', []],
  ['Ben Klein', 'DE', 127, 29, 'GK', 3, '4.34', '234K', []],
  ['Afonso Rocha', 'PT', 122, 29, 'MID', 3, '4.17', '161K', []],
  ['Nathan Harris', 'GB', 110, 27, 'DEF', 3, '3.41', '81.0K', []],
  ['Freddie Harris', 'GB', 105, 26, 'DEF', 2, '3.10', '58.2K', []],
  ['Thomas Jones', 'GB', 98, 25, 'MID', 3, '2.76', '43.1K', []],
  ['Sato Keita', 'JP', 91, 24, 'FWD', 4, '2.44', '29.7K', []],
  ['Adeola Ogundele', 'NG', 87, 24, 'DEF', 3, '2.33', '22.4K', []],
  ['Suzuki Hayato', 'JP', 78, 24, 'MID', 2, '2.09', '11.0K', []],
  ['Eduardo Almeida', 'BR', 77, 29, 'DEF', 2, '2.63', '6.8K', []],
  ['Adeola Adebisi', 'NG', 76, 28, 'MID', 3, '2.48', '7.9K', []],
  ['Malthe Thomsen', 'DK', 73, 24, 'GK', 3, '1.96', '7.2K', []],
  ['Tomás Costa', 'PT', 63, 27, 'MID', 2, '1.95', '3.1K', []],
  ['George Thompson', 'GB', 62, 31, 'DEF', 2, '2.34', '1.4K', []],
  ['August Johansen', 'DK', 60, 22, 'FWD', 3, '1.46', '3.6K', []],
  ['Alfie Robinson', 'GB', 58, 33, 'DEF', 2, '2.41', '420', ['vet']],
  ['Ismael Cano Romero', 'ES', 58, 30, 'MID', 2, '2.08', '1.1K', []],
  ['Philipp Wagner', 'DE', 53, 21, 'DEF', 3, '1.23', '2.9K', []],
  ['Gonçalo Vieira', 'PT', 45, 32, 'GK', 1, '1.78', '220', ['vet']],
  ['Gabriel Silva', 'BR', 40, 20, 'FWD', 4, '0.88', '2.4K', ['new']],
  ['Francisco Sanz Cruz', 'ES', 33, 19, 'MID', 3, '0.69', '1.2K', ['new']],
  ['Julian Meyer', 'DE', 15, 19, 'DEF', 5, '0.30', '960', ['new']],
];
const HG = new Set(['Paul Schneider', 'Noé Dupont', 'Paul Braun', 'António Santos', 'Ben Klein', 'Afonso Rocha', 'Nathan Harris', 'Eduardo Almeida', 'Adeola Adebisi', 'Malthe Thomsen', 'Tomás Costa', 'Alfie Robinson', 'Gabriel Silva', 'Francisco Sanz Cruz', 'Julian Meyer']);

const CHIP = {
  fare: '<span class="chip c-fare">FAREWELL</span>',
  vet: '<span class="chip c-vet">VETERAN</span>',
  new: '<span class="chip c-new">NEW</span>',
  ready: '<span class="chip c-ready">READY ↑</span>',
  age: '<span class="chip c-age">AGE LIMIT</span>',
  slot: '<span class="chip c-slot">NO SLOT</span>',
  hg: '<span class="hg" title="Homegrown: came through your academy"></span>',
  star: '<span class="chip" style="background:#2B2141;color:#F4C430">★ RARE TALENT</span>',
};

function seniorRow(p, opts = {}) {
  const [name, nat, l, age, ps, st, wage, val, chips] = p;
  const right = opts.select
    ? `<div style="flex:none;text-align:right;font:700 13px Inter;color:${opts.on ? 'var(--red)' : 'var(--navy)'}">$${val}</div>`
    : (opts.right || `<div class="sell">Sell<small>$${val}</small></div>`);
  const check = opts.select ? `<div style="flex:none;width:24px;height:24px;border-radius:7px;border:2px solid ${opts.on ? 'var(--red)' : '#9AA0B2'};background:${opts.on ? 'var(--red)' : '#fff'};color:#fff;font:800 15px/20px Inter;text-align:center">${opts.on ? '✓' : ''}</div>` : '';
  const ch = (chips || []).map(c => CHIP[c]).join('');
  return `<div class="prow" style="${opts.hl ? 'background:#FFF6D6;' : ''}${opts.on ? 'background:#FDEDE8;' : ''}">${check}${lv(l, opts.dept ?? 4, 'sm')}
  <div class="grow"><div class="l1"><span class="nm">${name}</span>${flag(nat)}${HG.has(name) && !opts.nohg ? CHIP.hg : ''}${ch}</div>
  <div class="meta">${ps ? pos(ps) : ''}<b style="color:var(--navy);font-weight:700">${age} y</b>${stars(st)}<span>${opts.fee ? opts.fee : '$' + wage + '/min'}</span></div></div>${right}</div>`;
}

function posStrip(data, weakest) {
  return `<div style="display:flex;gap:6px">${data.map(([p, n, s, trend]) => `<div style="flex:1;border-radius:10px;padding:4px 8px;background:${p === weakest ? 'var(--goldSoft)' : '#F2F0E0'};border:1.5px solid ${p === weakest ? '#E0B020' : 'transparent'}">
  <div style="display:flex;gap:4px;align-items:center;font:700 11px Inter;color:var(--mfg);white-space:nowrap">${B.pitch(p, 8)}${p}<span style="margin-left:auto">×${n}</span></div>
  <span class="num" style="font-size:20px;display:block">${s}${trend ? `<span style="font-size:11px;color:#9A6B00">${trend}</span>` : ''}</span></div>`).join('')}</div>`;
}

function pips(n, cap = 25, extra = 0) {
  let s = '';
  for (let i = 0; i < cap; i++) s += `<span style="flex:1;height:9px;border-radius:2px;background:${i < n ? 'var(--navy)' : 'transparent'};border:${i < n ? '0' : '1.5px solid var(--turf)'}"></span>`;
  return `<div style="display:flex;gap:2px">${s}</div>`;
}

const SEN_COUNTS = ['38', '41', '44', '52', '25/25'];
const SEN_BADGES = { 3: ['5', 'g'], 4: ['2', 'r'] };

function seniorTop() {
  return `${deptSeg(4, SEN_COUNTS, SEN_BADGES)}
<div class="card" style="margin-top:8px;padding:9px 12px 9px">
  <div style="display:flex;align-items:center;gap:10px"><span class="num" style="font-size:24px;flex:none">25<span style="font-size:12px;color:var(--mfg)">/25</span></span><div style="flex:1">${pips(25)}</div><span class="muted" style="font:600 11.5px Inter;flex:none">S44 · 9 MD left</span></div>
  <div style="margin-top:7px">${posStrip([['GK', 3, 127], ['DEF', 8, 118], ['MID', 8, 112], ['FWD', 6, 104, '▼']], 'FWD')}</div>
  <div style="display:flex;align-items:center;gap:8px;margin-top:7px;font:500 12px/1.3 Inter"><span style="flex:none;width:20px;height:20px;border-radius:50%;background:var(--goldSoft);text-align:center;font:800 12px/20px Inter;color:#8A6400">!</span><span style="flex:1"><b>FWD is thin.</b> Schneider leaves after this season; Academy FWD Jonas Berg is ready.</span><span style="flex:none;font:700 12.5px Inter;color:var(--turf)">Show ›</span></div>
  <div style="margin-top:7px;display:flex;align-items:center;gap:6px;background:var(--transSoft);border-radius:10px;padding:6px 9px">
  <span style="font:800 11px Inter;color:var(--trans);letter-spacing:.8px;white-space:nowrap">TRANSITION 4/6</span>
  <span style="font:500 12px Inter;color:#4A3A7A;white-space:nowrap">· waiting for a Senior slot · 3 MD left</span><span style="margin-left:auto;font:700 12.5px Inter;color:var(--trans)">›</span></div>
</div>`;
}

function toolbar(sort = 'Level', select = false) {
  const f = ['All', 'GK', 'DEF', 'MID', 'FWD'];
  return `<div style="display:flex;gap:6px;align-items:center;margin:8px 0 8px">
  <div class="seg" style="flex:1;padding:2px">${f.map((x, i) => `<div class="${i === 0 ? 'on' : ''}" style="min-height:34px;font-size:12px">${x}</div>`).join('')}</div>
  <div style="flex:none;height:38px;border-radius:999px;background:var(--card);border:1px solid var(--border);padding:0 11px;display:flex;align-items:center;font:700 12px Inter">⇅ ${sort}</div>
  <div style="flex:none;height:38px;border-radius:999px;background:${select ? 'var(--navy)' : 'var(--card)'};color:${select ? 'var(--chalk)' : 'var(--navy)'};border:1px solid ${select ? 'var(--navy)' : 'var(--border)'};padding:0 11px;display:flex;align-items:center;font:700 12px Inter">${select ? 'Done' : 'Select'}</div></div>`;
}

function seniorList(rows) {
  const xi = rows.slice(0, 11), rest = rows.slice(11);
  return `<div class="card" style="overflow:hidden">
  <div class="sec"><span class="t">STARTING XI · 11</span><span class="r">picked automatically</span></div>
  ${xi.map(p => seniorRow(p)).join('')}
  <div class="sec" style="border-top:1px solid var(--border);background:#F7F4E4"><span class="t">SQUAD · 14</span><span class="r">sorted by level</span></div>
  ${rest.map(p => seniorRow(p)).join('')}</div>
  <div class="card" style="margin-top:10px;padding:10px 12px;display:flex;align-items:center;gap:10px">
  <div class="grow"><div style="font:700 14px Inter">Development</div><div class="note">Train all x1 · up to $1.25M · amount x1 / x5 / x10 / Max</div></div><div class="btn b-green" style="min-height:40px">Train all</div></div>
  <div class="note" style="padding:10px 4px">Wages $71.47/min · +$3.19/min from next season · Tips ›</div>`;
}

function seniorScreen(tall) {
  return page(`${header()}<div class="body">${seniorTop()}${toolbar()}${seniorList(SENIORS)}</div>${tabs()}`, { tall });
}

module.exports = { SENIORS, seniorRow, seniorTop, toolbar, seniorList, seniorScreen, pips, posStrip, CHIP, SEN_COUNTS, SEN_BADGES };
