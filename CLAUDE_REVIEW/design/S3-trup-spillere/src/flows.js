// Talent event, transition group (6 slots x 6 matchdays), sell/bulk/undo, promote suggestions, auto-sold log.
const B = require('./base');
const { page, header, tabs, deptSeg, flag, pos, stars, lv, pitch } = B;
const SQ = require('./squad');
const { heroCard, hchip } = require('./card');

// ---------- Big talent event ----------
function talentEvent() {
  const card = heroCard({ name: 'Luka Novak', nat: 'HR', country: 'Croatia', level: 11, dept: 3, posn: 'GK', st: 5, age: 16, sub: 'joins Academy', ribbon: '★★★★★ POTENTIAL',
    chips: hchip('NEW ARRIVAL', '#F4C430', '#14213D') + hchip('ACADEMY · AGES 16–18') + hchip('COUNTS AS HOMEGROWN') });
  const rays = `<div style="position:absolute;left:50%;top:330px;width:900px;height:900px;margin:-450px 0 0 -450px;background:repeating-conic-gradient(from 0deg,rgba(244,196,48,.13) 0 7deg,transparent 7deg 18deg);border-radius:50%;-webkit-mask:radial-gradient(circle,#000 0 30%,transparent 62%)"></div>`;
  const confetti = Array.from({ length: 26 }, (_, i) => { const x = (i * 53) % 380, y = 70 + (i * 97) % 300, c = ['#F4C430', '#4F7CFF', '#FFF8EC', '#E4482F', '#9BE5AE'][i % 5]; return `<span style="position:absolute;left:${x}px;top:${y}px;width:${6 + i % 3 * 2}px;height:${4 + i % 2 * 3}px;background:${c};transform:rotate(${i * 37}deg);border-radius:1px;opacity:.9"></span>`; }).join('');
  return page(`<div style="position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 38%,#2E2A6B 0%,#14213D 55%,#0B1226 100%)"></div>${rays}${confetti}
  <div style="position:absolute;left:0;right:0;top:64px;text-align:center;color:#FFF8EC;padding:0 22px">
    <div style="font:800 12px Inter;letter-spacing:2.4px;color:#F4C430">ACADEMY NEWS · SEASON 44</div>
    <div style="font:800 30px/1.1 Inter;margin-top:8px;letter-spacing:-.5px">A rare talent<br>has joined your academy</div>
    <div style="font:500 14px/1.4 Inter;margin-top:8px;color:#C9CFDD">Your scouts have never sent you anyone like him.</div>
  </div>
  <div style="position:absolute;left:22px;right:22px;top:250px;transform:rotate(-1.5deg);box-shadow:0 0 0 3px #F4C430,0 18px 50px rgba(244,196,48,.35);border-radius:20px">${card}</div>
  <div style="position:absolute;left:22px;right:22px;top:470px;color:#FFF8EC">
    <div style="display:flex;gap:8px">${[['16', 'age · Academy'], ['GK', 'your thinnest line next year'], ['5★', 'top potential']].map(([a, b]) => `<div style="flex:1;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:8px;text-align:center"><div style="font:800 18px Inter;color:#F4C430">${a}</div><div style="font:500 11.5px/1.25 Inter;color:#C9CFDD">${b}</div></div>`).join('')}</div>
    <div style="font:500 13px/1.45 Inter;margin-top:12px;color:#DDE2EE">Found by your <b style="color:#fff">Recruitment Centre (Lv 6)</b>. Could debut for the seniors at 18–19. His story starts now – every match he plays is saved to his career.</div>
  </div>
  <div style="position:absolute;left:16px;right:16px;bottom:40px;display:flex;flex-direction:column;gap:6px">
    <div class="btn b-gold" style="min-height:52px;font-size:16px">Welcome to Testbridge<small>adds him to Academy · Team A</small></div>
    <div class="btn" style="min-height:44px;color:#C9CFDD;font-size:14px">See his card ›</div>
  </div>
  <div class="ann" style="left:12px;right:12px;bottom:6px;text-align:center;background:transparent;box-shadow:none;color:#8E95A6;font-weight:600">Shown once · no ads around it · static with Reduce Motion · no odds, no purchase link</div>`, { label: 'PROTOTYPE · S3 · NEW FEATURE · NOT IN THE APP' });
}

// ---------- Transition group ----------
const TG = [
  // name, nat, lvl, age, pos, stars, order, value  (all entered together at season end -> one shared clock)
  ['Kofi Mensah', 'GH', 15, 19, 'MID', 4, 1, '3.4K'],
  ['Elias Lindqvist', 'SE', 14, 19, 'FWD', 3, 2, '2.2K'],
  ['Ivo Marić', 'HR', 15, 19, 'DEF', 3, 3, '2.6K'],
  ['Mateo Ruiz', 'ES', 15, 19, 'GK', 2, 4, '1.6K'],
];
function ring(left, total = 6, size = 46) {
  const r = size / 2 - 4, c = 2 * Math.PI * r, f = left / total;
  const col = left <= 1 ? '#E4482F' : left <= 2 ? '#E0A800' : '#5B3FA8';
  return `<div style="flex:none;position:relative;width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="#fff" stroke="#E4DDF5" stroke-width="5"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="5" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})" stroke-linecap="round"/></svg>
  <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font:800 15px/1 Inter;color:${col}">${left}</b><span style="font:700 11px Inter;color:var(--mfg)">MD</span></div></div>`;
}
function tgRow([name, nat, l, age, ps, st, order, val]) {
  const ord = ['1st', '2nd', '3rd', '4th'][order - 1];
  return `<div style="border-top:1px solid #E4DDF5;padding:8px 12px">
  <div style="display:flex;align-items:center;gap:10px"><div style="flex:none;width:40px;text-align:center"><div style="font:800 15px Inter;color:var(--trans)">${ord}</div><div style="font:700 11px Inter;color:#8C80B0">in line</div></div>
   ${lv(l, 3, 'sm')}<div class="grow"><div class="l1"><span class="nm">${name}</span>${flag(nat)}<span class="hg"></span></div>
   <div class="meta">${pos(ps)}<b style="color:var(--navy)">${age} y</b>${stars(st)}</div></div>
   <div class="sell" style="width:80px;height:42px">Sell now<small>$${val}</small></div></div>
  <div style="margin:5px 0 0 50px;font:600 12px/1.35 Inter;color:#4A3A7A">If you do nothing: <b>auto-sold after MD 6 for $${val}</b> – same fair price</div></div>`;
}
function transitionScreen() {
  const empty = `<div style="border-top:1px solid #E4DDF5;padding:9px 12px;display:flex;align-items:center;gap:10px;color:#8C80B0"><div style="flex:none;width:46px;height:46px;border-radius:50%;border:2px dashed #CFC2F2"></div><div style="font:600 13px Inter">Free slot</div></div>`;
  return page(`${header()}<div class="body">
${deptSeg(4, ['38', '41', '44', '52', '25/25'], { 3: ['5', 'g'], 4: ['4', 'r'] })}
<div class="card" style="margin-top:8px;overflow:hidden;border-color:#CFC2F2;background:#FBF9FF">
 <div style="padding:10px 12px 8px;background:var(--transSoft)">
  <div style="display:flex;align-items:baseline;gap:8px"><span style="font:800 12px Inter;letter-spacing:1.4px;color:var(--trans)">TRANSITION GROUP</span><span style="margin-left:auto;font:800 20px Inter;color:var(--trans)">4<span style="font-size:13px">/6</span></span></div>
  <div style="font:500 12.5px/1.4 Inter;color:#3D2A78;margin-top:2px">Graduates waiting for a Senior slot. <b>Not part of the 25</b> · no matches · no fee · 6 matchdays each.</div>
  <div style="display:flex;align-items:center;gap:10px;margin-top:8px;background:#fff;border-radius:12px;padding:7px 10px">${ring(3)}<div class="grow" style="font:600 12.5px/1.35 Inter;color:#3D2A78"><b>3 of 6 matchdays left.</b> When a Senior slot frees up, 1st in line moves up automatically. After MD 6 everyone still here is sold at fair value.</div></div>
 </div>
 ${TG.map(r => tgRow(r)).join('')}${empty.replace('Free slot', 'Free slot · 2 of 6 empty')}
 <div style="padding:9px 12px 11px;border-top:1px solid #E4DDF5;display:flex;gap:8px;align-items:center"><div style="flex:1;font:500 12px/1.35 Inter;color:var(--mfg)">Senior is <b style="color:var(--navy)">25/25</b>. Sell a senior and Kofi Mensah moves up at once.</div><div class="btn b-ghost" style="min-height:40px;font-size:13px;flex:none">Make room ›</div></div>
</div>
<div class="note" style="padding:8px 6px;font-size:12px">Auto-sales are written to <b>Club History › Season log</b>. No player leaves unnoticed.</div>
</div>${tabs()}
`, { label: 'PROTOTYPE · S3 · NEW · replaces old prototype 07' });
}

// Full group when a whole class graduates at once (season end)
function transitionFull() {
  const av = (n, c, ps, st, ex = '') => `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;${ex}">${lv(15, 3, 'sm')}<div class="grow"><div class="l1"><span class="nm" style="font-size:13.5px">${n}</span>${flag(c)}</div><div class="meta">${pos(ps)}${stars(st)}</div></div></div>`;
  return page(`${header({ hud: false })}<div class="scrim"></div><div class="sheet" style="top:70px;padding:8px 14px 0">
  <div class="grab"></div>
  <div class="kicker" style="color:var(--trans)">SEASON 44 → 45 · GRADUATION</div>
  <div style="font:800 21px/1.2 Inter;margin-top:3px">9 Academy players turn 19</div>
  <div class="note" style="margin-top:3px">Senior has <b style="color:var(--navy)">2 free slots</b> and the transition group has <b style="color:var(--navy)">6</b>. One player has no place yet.</div>
  <div style="display:flex;gap:6px;margin-top:10px">${[['SENIOR', '2/2', 'var(--navy)', '#E8EBF2'], ['TRANSITION', '6/6', 'var(--trans)', 'var(--transSoft)'], ['NO PLACE', '1', 'var(--red)', 'var(--coral)']].map(([a, b, c, bg]) => `<div style="flex:1;border-radius:10px;padding:6px 8px;background:${bg};color:${c}"><div style="font:800 11px Inter;letter-spacing:1px">${a}</div><div style="font:800 18px Inter">${b}</div></div>`).join('')}</div>
  <div style="margin-top:10px;border-radius:14px;border:1.5px solid var(--border);padding:4px 10px">
   <div class="kicker" style="margin-top:6px">→ Senior (suggested: thin lines first)</div>
   ${av('Jonas Berg', 'NO', 'FWD', 4)}${av('Theo Whitlock', 'GB', 'GK', 3)}
  </div>
  <div style="margin-top:8px;border-radius:14px;border:1.5px solid #CFC2F2;background:#FBF9FF;padding:6px 10px">
   <div class="kicker" style="color:var(--trans)">→ Transition group · 6 MD each</div>
   <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${[['Malik Diallo', 'MID', 5], ['Rafael Nunes', 'MID', 3], ['Emil Sand', 'DEF', 2], ['Aron Haas', 'DEF', 3], ['Yuki Tanaka', 'FWD', 3], ['Sven Ek', 'MID', 2]].map(([n, p, s]) => `<span style="display:inline-flex;align-items:center;gap:5px;background:#fff;border:1px solid #DCD2F5;border-radius:9px;padding:4px 7px;font:600 12.5px Inter">${pitch(p, 9)}${n} <span class="stars" style="font-size:11px">${'★'.repeat(s)}</span></span>`).join('')}</div>
  </div>
  <div style="margin-top:8px;border-radius:14px;border:2px solid #F1B3A8;background:#FFF4F1;padding:8px 10px">
   <div style="display:flex;align-items:center;gap:8px">${lv(15, 3, 'sm')}<div class="grow"><div class="l1"><span class="nm">Kasper Lund</span>${flag('DK')}</div><div class="meta">${pos('DEF')}<b style="color:var(--navy)">19 y</b>${stars(2)}<span>Lv 15</span></div></div><span class="chip c-slot">NO PLACE</span></div>
   <div style="font:600 12.5px/1.4 Inter;color:#7A1A14;margin-top:6px">If you do nothing: <b>sold at fair value $1.1K</b> when Season 45 starts, and logged in Club History.</div>
   <div style="display:flex;gap:6px;margin-top:8px"><div class="btn b-ghost" style="flex:1;min-height:40px;font-size:12.5px">Swap with a<br>transition player</div><div class="btn b-ghost" style="flex:1;min-height:40px;font-size:12.5px">Sell a senior<br>to make room</div><div class="btn b-soft" style="flex:1;min-height:40px;font-size:12.5px">Sell now<br>$1.1K</div></div>
  </div>
  <div style="position:absolute;left:14px;right:14px;bottom:28px;display:flex;gap:8px"><div class="btn b-ghost" style="flex:1">Change picks</div><div class="btn b-green" style="flex:1.6">Confirm graduation<small>2 up · 6 wait · 1 sold if unchanged</small></div></div>
  </div>`, { label: 'PROTOTYPE · S3 · NEW · full transition group' });
}

// Auto-sold entry in the season log (Club History is S4's section; entry card is S3's player-level element)
function autoSoldLog() {
  const entry = (tag, tagCls, title, body, md, extra = '') => `<div style="display:flex;gap:10px;padding:10px 12px;border-top:1px solid #ECEAD8;${extra}">
   <div style="flex:none;width:44px;text-align:center;font:700 11px/1.2 Inter;color:var(--mfg)">${md}</div>
   <div class="grow"><span class="chip ${tagCls}">${tag}</span><div style="font:600 14px/1.3 Inter;margin-top:4px">${title}</div><div style="font:500 12.5px/1.4 Inter;color:var(--mfg);margin-top:2px">${body}</div></div></div>`;
  return page(`${header({ kicker: 'CLUB HISTORY · SEASON LOG', hud: false })}<div class="body" style="top:170px">
  <div style="display:flex;gap:6px;margin-bottom:8px">${['All', 'Transfers', 'Debuts', 'Farewells', 'Records'].map((x, i) => `<div style="flex:none;height:36px;padding:0 12px;border-radius:999px;display:flex;align-items:center;font:600 12.5px Inter;${i === 1 ? 'background:var(--navy);color:var(--chalk)' : 'background:var(--card);border:1px solid var(--border)'}">${x}</div>`).join('')}</div>
  <div class="card" style="overflow:hidden">
   <div class="sec"><span class="t">SEASON 44 · TRANSFERS</span><span class="r">4 entries</span></div>
   ${entry('AUTO-SOLD · TRANSITION TIME RAN OUT', 'c-trans', 'Ivo Marić left the club', `DEF · 19 y · ★★★ · waited 6/6 matchdays without a Senior slot · sold at fair value <b style="color:var(--navy)">+$2,600</b>`, 'MD 6', 'background:#FBF9FF')}
   <div style="margin:-2px 12px 10px 66px;border-radius:12px;background:#F2F0E0;padding:8px 10px;display:flex;align-items:center;gap:10px">
    ${lv(15, 3, 'sm')}<div class="grow"><div style="font:700 12.5px Inter">11 years at Testbridge</div><div style="font:500 12px Inter;color:var(--mfg)">Children → Academy · 203 apps · 17 goals · joined at 8</div></div><span style="font:700 12.5px Inter;color:var(--turf)">Career ›</span></div>
   ${entry('SOLD', 'c-slot', 'Eduardo Almeida sold', 'DEF · 29 y · 864 apps · 113 goals · +$6,800 · his slot went to Kofi Mensah (transition)', 'MD 3')}
   ${entry('PROMOTED FROM TRANSITION', 'c-ready', 'Kofi Mensah joins the Senior squad', 'MID · 19 y · ★★★★ · waited 3 matchdays · senior debut MD 4', 'MD 3')}
   ${entry('AUTO-SOLD · NO PLACE AT GRADUATION', 'c-trans', 'Nils Ahl left the club', 'DEF · 19 y · ★★ · Senior and transition group were full · fair value +$1,100 · you were asked at season end', 'S44 start')}
  </div>
  <div class="note" style="padding:10px 6px;font-size:12px">Same entries appear in "Since you were away" when it happens offline. Entries never expire (Club History rule: milestones are permanent).</div>
  </div>${tabs('League')}`, { label: 'PROTOTYPE · S3 entry card · Club History frame = S4' });
}

// ---------- Sell, undo, bulk, promote ----------
function sellConfirm() {
  const rows = SQ.SENIORS.slice(10, 17).map(p => SQ.seniorRow(p, { hl: p[0] === 'Eduardo Almeida' }));
  const tile = (k, a, b, s) => `<div style="flex:1;background:#F2F0E0;border-radius:12px;padding:7px 9px"><div style="font:700 11px Inter;letter-spacing:1px;color:var(--mfg)">${k}</div><div style="font:500 12px Inter;color:var(--mfg)">${a} →</div><div style="font:800 17px Inter">${b}${s ? ` <span style="font:700 11.5px Inter;color:var(--mfg)">${s}</span>` : ''}</div></div>`;
  return page(`${header()}<div class="body"><div class="card" style="overflow:hidden">${rows.join('')}</div></div>${tabs()}<div class="scrim"></div>
  <div class="sheet"><div class="grab"></div>
   <div style="display:flex;align-items:center;gap:10px">${lv(77, 4)}<div class="grow"><div class="kicker" style="color:var(--red)">SELL PLAYER · TAP 2 OF 2</div><div style="font:800 20px Inter">Eduardo Almeida</div><div class="meta" style="font-size:12.5px">${pos('DEF')} 29 y · ${stars(2)} · 9 senior seasons · not in XI</div></div></div>
   <div style="margin-top:10px;background:var(--navy);color:var(--chalk);border-radius:14px;padding:10px 12px;display:flex;align-items:center"><div><div style="font:700 11px Inter;letter-spacing:1.2px;color:var(--gold)">FIXED PRICE · PAID NOW</div><div style="font:800 28px Inter">$6,800</div></div><div style="margin-left:auto;text-align:right;font:500 12px/1.4 Inter;color:#C9CFDD">No bids, no waiting.<br>Price shown = price paid.</div></div>
   <div style="display:flex;gap:6px;margin-top:8px">${tile('CASH', '$701.9K', '$708.7K')}${tile('SENIOR', '25/25', '24/25', '+1 below')}${tile('WAGES', '$71.47', '$68.84')}</div>
   <div style="margin-top:8px;border-radius:12px;background:var(--transSoft);padding:8px 10px;font:500 12.5px/1.4 Inter;color:#3D2A78"><b>Frees a slot:</b> Kofi Mensah (MID, ★★★★) moves up from the transition group (1st in line).</div>
   <div style="margin-top:6px;font:500 12px/1.4 Inter;color:var(--mfg)">DEF line 8 → 7 · strength 118 → 117. The XI is unchanged.</div>
   <div style="display:flex;gap:8px;margin-top:12px"><div class="btn b-ghost" style="flex:1">Cancel</div><div class="btn b-red" style="flex:1.6">Confirm sale<small>+$6,800 · leaves for good</small></div></div>
  </div>
  <div class="ann" style="left:12px;top:228px">Tap 1 = "Sell $6.8K" on the row (highlighted)</div>`, { label: 'PROTOTYPE · S3 · 2-TAP SELL' });
}

function afterSale() {
  const list = SQ.SENIORS.filter(p => p[0] !== 'Eduardo Almeida');
  const mensah = ['Kofi Mensah', 'GH', 15, 19, 'MID', 4, '0.30', '3.4K', ['new']];
  const rows = SQ.seniorRow(mensah, { hl: true }) + list.slice(10, 14).map(p => SQ.seniorRow(p)).join('');
  return page(`${header({ cash: '$708.7K' })}<div class="body">${SQ.seniorTop().replace('25<span style="font-size:12px;color:var(--mfg)">/25', '25<span style="font-size:12px;color:var(--mfg)">/25').replace('TRANSITION 4/6', 'TRANSITION 3/6')}<div style="height:8px"></div><div class="card" style="overflow:hidden">${rows}</div></div>${tabs()}
  <div class="toast"><div class="grow"><div style="font:700 13.5px Inter">Eduardo Almeida sold · +$6,800</div><div style="font:500 12px Inter;color:#C9CFDD">Kofi Mensah moved up from transition</div></div>
  <div style="flex:none;position:relative;width:76px;height:44px;border-radius:12px;background:var(--gold);color:var(--navy);display:flex;align-items:center;justify-content:center;font:800 14px Inter;overflow:hidden">Undo<span style="position:absolute;left:0;bottom:0;height:4px;width:70%;background:#14213D"></span></div></div>
  <div class="ann" style="left:12px;top:652px">Undo 5 s · reverses cash, slot and the promotion · gone at matchday/season end</div>`, { label: 'PROTOTYPE · S3 · AFTER SALE + UNDO' });
}

function bulkSell() {
  const sel = new Set(['Alfie Robinson', 'Gonçalo Vieira', 'George Thompson']);
  const pick = SQ.SENIORS.filter(p => sel.has(p[0]));
  const rest = SQ.SENIORS.slice(12, 17);
  return page(`${header()}<div class="body">
  <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:nowrap">${[['33+ (4)', 0], ['Lowest value (3)', 1], ['Farewell (1)', 0], ['Clear', 0]].map(([x, on]) => `<div style="flex:none;height:36px;padding:0 11px;border-radius:999px;display:flex;align-items:center;font:600 12.5px Inter;${on ? 'background:var(--navy);color:var(--chalk)' : 'background:var(--card);border:1px solid var(--border)'}">${x}</div>`).join('')}</div>
  ${SQ.toolbar('Value ↑', true)}
  <div class="card" style="overflow:hidden"><div class="sec"><span class="t" style="color:var(--red)">SELECTED · 3</span><span class="r">chips only select – never sell</span></div>${pick.map(p => SQ.seniorRow(p, { select: true, on: true })).join('')}
  <div class="sec" style="border-top:1px solid var(--border)"><span class="t">SQUAD</span></div>${rest.map(p => SQ.seniorRow(p, { select: true })).join('')}</div></div>${tabs()}
  <div style="position:absolute;left:0;right:0;bottom:84px;background:var(--card);border-top:1px solid var(--border);border-radius:20px 20px 0 0;padding:10px 14px 12px;z-index:22;box-shadow:0 -6px 20px rgba(0,0,0,.12)">
   <div style="display:flex;gap:10px;font:500 12px/1.35 Inter;color:var(--mfg)"><div><b style="color:var(--navy)">Senior 25 → 22</b><br>3 free slots</div><div><b style="color:var(--navy)">Wages −$6.53/min</b><br>none in XI</div><div><b style="color:var(--navy)">GK 3 → 2</b><br>Klein + Thomsen stay</div></div>
   <div style="margin-top:6px;font:500 12px/1.35 Inter;color:var(--trans)">3 free slots: Mensah, Lindqvist and Marić move up from transition (in line order).</div>
   <div class="btn b-red" style="margin-top:8px">Sell 3 players · $2,040<small>next: one confirmation with names · undo 5 s</small></div></div>`, { label: 'PROTOTYPE · S3 · BULK SELL' });
}

function promoteSuggest() {
  const cand = [
    ['Jonas Berg', 'NO', 15, 18, 'FWD', 4, 'FWD is your thinnest line (104)', true],
    ['Theo Whitlock', 'GB', 15, 18, 'GK', 3, 'Vieira (32, GK) is the last backup', true],
    ['Malik Diallo', 'FR', 15, 17, 'MID', 5, 'Best potential · may wait 1 more year (age 17)', false],
    ['Emil Sand', 'SE', 15, 18, 'DEF', 2, 'DEF is your deepest line (8)', false],
    ['Rafael Nunes', 'BR', 15, 18, 'MID', 3, '', false],
  ];
  const row = ([n, c, l, a, p, s, why, on]) => `<div class="prow" style="${on ? 'background:#EEF8F0' : ''}"><div style="flex:none;width:26px;height:26px;border-radius:8px;border:2px solid ${on ? 'var(--turf)' : '#9AA0B2'};background:${on ? 'var(--turf)' : '#fff'};color:#fff;font:800 16px/22px Inter;text-align:center">${on ? '✓' : ''}</div>${lv(l, 3, 'sm')}
   <div class="grow"><div class="l1"><span class="nm">${n}</span>${flag(c)}${on ? '<span class="chip c-ready">SUGGESTED</span>' : ''}</div><div class="meta">${pos(p)}<b style="color:var(--navy)">${a} y</b>${stars(s)}</div>${why ? `<div style="font:500 12px Inter;color:${on ? 'var(--turfEdge)' : 'var(--mfg)'};margin-top:2px">${why}</div>` : ''}</div></div>`;
  return page(`${header()}<div class="body">
  ${deptSeg(3, ['38', '41', '44', '52', '23/25'], { 3: ['5', 'g'] })}
  <div class="card" style="margin-top:8px;overflow:hidden">
   <div style="padding:10px 12px 6px"><div class="kicker" style="color:var(--turf)">READY FOR SENIOR · 5</div><div style="font:800 18px Inter;margin-top:2px">2 Senior slots free</div>
   <div class="note" style="margin-top:2px">We picked by <b style="color:var(--navy)">level + potential + what the Senior squad lacks</b>. Tap to change – you decide.</div></div>
   ${cand.map(row).join('')}
   <div class="note" style="padding:8px 12px 10px;font-size:12px">The 3 not picked stay in Academy until season end, then go to the transition group if Senior is still full.</div>
  </div></div>${tabs()}
  <div style="position:absolute;left:0;right:0;bottom:84px;background:var(--card);border-top:1px solid var(--border);border-radius:20px 20px 0 0;padding:10px 14px 12px;z-index:22;box-shadow:0 -6px 20px rgba(0,0,0,.12)">
   <div style="font:500 12px Inter;color:var(--mfg)">After: Senior 25/25 · FWD 6 → 7 · GK 3 → 4 · wages +$0.60/min</div>
   <div class="btn b-green" style="margin-top:8px">Promote 2 → Senior<small>Berg + Whitlock · undo 5 s</small></div></div>`, { label: 'PROTOTYPE · S3 · POSITION-AWARE PROMOTE' });
}

function register(add) {
  add('c01-talent-event', talentEvent());
  add('d01-transition-group', transitionScreen());
  add('d02-transition-full', transitionFull());
  add('d03-auto-sold-log', autoSoldLog());
  add('e01-sell-confirm', sellConfirm());
  add('e02-after-sale-undo', afterSale());
  add('e03-bulk-sell', bulkSell());
  add('e04-promote-suggest', promoteSuggest());
}
module.exports = { register };
