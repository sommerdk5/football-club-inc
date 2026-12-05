// H-opfoelgning · new phone screens for the owner's follow-up (decisions 1, 4, 6, 7, 8, 10 + direct actions).
// PROTOTYPE ONLY. Economic numbers use the real 1.2.0 formulas where they exist (game/config.ts, engine.ts):
//   fees per junior/min [1, 3, 2, 0.5, 0] · promotion levels [3, 6, 10, 15] · upgrade cost base[d] x 1.075^(lv - entry)
//   senior wage = lv x 0.02 x 1.05^(senior seasons) · Talent 10 h players/levels/prices REAL (00-baseline sq-04).
// Sale values keep F-samlet's ILLUSTRATIVE fair-value formula (today's engine: floor(level x 0.5), see README).
const K = require('./kit');
const { S, SENIOR_1000, value } = require('./data');
const SQ = require('./screens-squad');
const { hud, hudClub, tabbar, B, dock, arrow, page, ico, illus, lv, flag, hgI, starc, posc, windowArt, coin, A } = K;

// ---------- shared economics ----------
const money = (n) => n >= 1e6 ? `$${(Math.floor(n / 1e4) / 100).toFixed(2)}M` : n >= 1e5 ? `$${(Math.floor(n / 100) / 10).toFixed(1)}K` : n >= 100 ? '$' + Math.round(n).toLocaleString('en-US') : '$' + n.toFixed(2);
const wage = (p) => p.lv * 0.02 * Math.pow(1.05, Math.max(0, p.age - 18));          // senior seasons ≈ age − 18 (matches 7.70 / 4.85 / 1.78)
const trainCost = (lvl) => 105.8e3 * Math.pow(1.075, lvl - 135);                        // calibrated on Santos (Lv 135 → $105.8K)
const valK = (p) => { const k = p.lv * p.lv * 0.018 * (p.age > 30 ? 0.6 : p.age < 23 ? 0.8 : 1); return k * 1000; };

const SEGCSS = `<style>.dseg{display:flex;background:var(--muted);border-radius:24px;flex:none;padding:0}
.dseg div{flex:1;height:52px;border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:12px;font-weight:600;color:#3D4134;position:relative;line-height:14px}
.dseg div b{font-family:var(--font-display);font-size:19px;line-height:20px;color:var(--navy)}
.dseg div.on{background:var(--navy);color:#C9CEDA}.dseg div.on b{color:#fff}
.dseg i{position:absolute;top:31px;right:8px;width:10px;height:10px;border-radius:5px;box-shadow:0 0 0 2px var(--muted)}.dseg div.on i{box-shadow:0 0 0 2px var(--navy)}
.secl{display:flex;justify-content:space-between;align-items:baseline;padding:2px 2px 0}.secl .t{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted-fg)}.secl .r{font-size:13px;font-weight:600;color:var(--muted-fg)}
.cons{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px;line-height:16px;font-weight:600;color:var(--muted-fg);margin-top:3px}.cons b{font-weight:700}.cons .p{color:var(--positive)}.cons .n{color:var(--destructive)}
.swipe{position:relative;overflow:hidden;margin:0 -14px;padding:0 14px;background:#F6F3E4}
.tray{position:absolute;top:0;bottom:0;right:0;display:flex}
.tray div{width:100px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px;line-height:17px;text-align:center;padding:0 6px}
.tray small{font-size:12px;font-weight:600;line-height:15px;opacity:.95}
.chk{width:26px;height:26px;border-radius:13px;border:2px solid #9AA0B2;flex:none;display:flex;align-items:center;justify-content:center}
.chk.on{background:var(--navy);border-color:var(--navy)}
.selbar{position:absolute;left:0;right:0;bottom:92px;z-index:6;background:var(--navy);color:var(--chalk);border-radius:24px 24px 0 0;padding:12px 16px 12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 -8px 24px #0A122640}
.selbar .cons{color:#C9CEDA;font-size:13px;line-height:18px}.selbar .cons .p{color:var(--mint)}.selbar .cons .n{color:var(--rose)}
.hint{position:absolute;z-index:12;background:#FFF8DE;border:1.5px solid var(--gold);color:var(--navy);border-radius:12px;padding:6px 10px;font-size:12px;line-height:16px;font-weight:600;box-shadow:0 4px 14px #0003}
</style>`;
const dseg = (on, counts, dots = {}) => `<div class="dseg">${['Children', 'Youth', 'Talent', 'Academy', 'Senior'].map((d, i) => `<div class="${i === on ? 'on' : ''}">${d}<b>${counts[i]}</b>${dots[i] ? `<i role="img" aria-label="${dots[i][0]}" style="background:${dots[i][1]}"></i>` : ''}</div>`).join('')}</div>`;
const secl = (t, r = '') => `<div class="secl"><span class="t">${t}</span><span class="r">${r}</span></div>`;

// ---------- Talent · 10 h (REAL players, levels, prices: baseline sq-04) ----------
// fee: Talent $2.00/player/min, Academy $0.50 → moving up costs −$1.50/min income. Free move-up at Lv 10.
const TALENT10 = [['Javier Marín Morales', 9, 'ES', 28, 9], ['Jung Si-woo', 7, 'KR', 35, 14], ['Ishikawa Masato', 7, 'JP', 36, 13], ['George Wilson', 6, 'GB', 31, 10]];
const tCost = (l) => Math.ceil(7 * Math.pow(1.075, l - 6));
function talentRows({ actions = false, afterTrain = false } = {}) {
  return TALENT10.map(([n, l0, cc, apps, goals], i) => {
    const l = afterTrain && i === 0 ? 10 : l0;
    let act = `<div class="act"><span>Train</span><small>$${tCost(l)}.00</small></div>`;
    let cons = '';
    if (actions) {
      if (l >= 10) { act = `<div class="act gold"><span>Move up</span><small>free</small></div>`; cons = `<div class="cons"><span>→ Academy</span><span class="n">fee −$1.50/min</span><span>Talent 4→3 · Academy 2→3</span></div>`; }
      else { act = `<div class="act go"><span>Train</span><small>$${tCost(l)}.00</small></div>`; cons = `<div class="cons"><span>→ Lv ${l + 1}</span>${l + 1 >= 10 ? '<span class="p"><b>then moves up free</b></span>' : `<span>${10 - l} levels to move-up</span>`}</div>`; }
    }
    return `<div class="row" style="align-items:center">${lv(l, 2)}<div class="grow"><div class="l1"><span class="rt">${n}</span>${flag(cc)}${hgI}</div><div class="meta"><span>${apps} apps · ${goals} goals</span>${starc([4, 3, 3, 3][i])}</div>${cons}</div>${act}</div>`;
  }).join('');
}
function talent10h({ old = false, actions = false, afterTrain = false, proto = 'SQUAD · TALENT · 10 H' } = {}) {
  const st = { ...S.h10, cash: afterTrain ? '$2578' : S.h10.cash };
  const over = old ? `<style>:root{--c-dept-talent:#E4482F;--c-dept-talent-ink:#B3261E}</style>` : '';
  return page(`${over}${SEGCSS}${hud(st, 'Squad · Div 15', proto)}
  <div class="scroll">
    ${dseg(2, [79, 7, 4, 2, 13], actions && afterTrain ? { 2: ['1 can move up', 'var(--positive)'] } : {})}
${actions ? '' : `    <div class="card" style="padding:10px 14px;gap:8px"><div class="ck" style="color:var(--muted-fg)">Department colours</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${['Children', 'Youth', 'Talent', 'Academy', 'Senior'].map((d, i) => `<span class="tag" style="background:#F6F3E4;color:var(--navy);text-transform:none;letter-spacing:0;font-size:13px;gap:6px"><i style="width:10px;height:10px;border-radius:5px;background:var(--d${i});display:block"></i>${d}</span>`).join('')}</div>
      <div class="journey" style="margin-top:4px">${[['C', 'var(--d0)', '#14213D', 'Children'], ['Y', 'var(--d1)', '#14213D', 'Youth'], ['T', 'var(--d2)', '#fff', 'Talent'], ['A', 'var(--d3)', '#fff', 'Academy'], ['S', 'var(--navy)', '#fff', 'Senior']].map(([l, c, fg, nm]) => `<div class="jn"><i style="background:${c};color:${fg}">${l}</i><b>${nm}</b></div>`).join('')}</div></div>
`}
    <div class="card dark" style="gap:8px"><div style="display:flex;justify-content:space-between;align-items:center"><div class="ck">Talent League · 11v11</div><span class="tag" style="background:#FFFFFF1F;color:#fff">Not registered</span></div>
      <div class="ct l">1 team · 4 players</div>${actions ? '<div class="rs wrap">Needs 7 more players to enter the league next season. Moves up free at level 10 · fee $2.00 per player/min.</div>' : ''}
      <div style="display:flex;gap:8px">${B('flex', 'Train all ×1', '$32.00 · 4 players')}${actions && afterTrain ? B('goldb flex', 'Move up 1', 'free · fee −$1.50/min') : B('off flex', 'Move up', 'none at Lv 10')}</div></div>
    ${secl('Talent · 4', actions ? 'Level ▾ · <b style="color:var(--primary)">Select</b>' : 'Level ▾')}
    <div class="card" style="padding:2px 14px;gap:0">${talentRows({ actions, afterTrain })}</div>
  </div>
  ${tabbar('squad')}${illus(old ? 'Talent = today\'s red #E4482F' : 'Talent = raspberry #D9467A')}`);
}

// ---------- Senior · 1000 h: swipe tray + multi-select (direct actions) ----------
function seniorRow(p, { swipe = false, check = null } = {}) {
  const status = check !== null ? '' : p.name === 'Paul Schneider' ? '<span class="tag p">Farewell</span>' : p.age >= 33 ? '<span class="tag n">Veteran</span>' : '';
  const v = value(p);
  const left = check === null ? '' : `<div class="chk ${check ? 'on' : ''}">${check ? ico('check', 16, '#fff', 3) : ''}</div>`;
  const body = `<div class="row">${left}${lv(p.lv)}<div class="grow"><div class="l1"><span class="rt">${p.name}</span>${flag(p.cc)}${p.hg ? hgI : ''}</div>
    <div class="meta">${posc(p.pos)}<span>${p.age} y</span>${starc(p.st)}${status}</div></div>${check === null ? `<div class="act"><span>Sell</span><small>${v}</small></div>` : `<div style="text-align:right;flex:none"><div class="rv">${v}</div><div class="rs" style="font-size:12px">−${money(wage(p))}/min</div></div>`}</div>`;
  if (!swipe) return body;
  const tc = trainCost(p.lv), dw = 0.02 * Math.pow(1.05, p.age - 18);
  return `<div style="background:#F6F3E4;margin:0 -14px;padding:0 14px 10px;border-top:1px solid #E6E3CF">${body.replace('<div class="row" style="', '<div class="row" style="border-top:0;').replace(/<div class="act">[\s\S]*?<\/div>$/, '<div class="arrow" style="transform:rotate(90deg)">›</div></div>')}
    <div style="display:flex;gap:6px">
      <div class="btn sm flex" style="min-width:0"><span class="bt">Train ${money(tc)}</span><small style="white-space:nowrap">→ Lv ${p.lv + 1} · +${money(dw)}/min</small></div>
      <div class="btn sm dark flex" style="min-width:0"><span class="bt">Sell +${v}</span><small style="white-space:nowrap">wages −${money(wage(p))}/min</small></div>
      <div class="btn sm ghost" style="min-width:56px;padding:2px 8px"><span class="bt">Card</span></div></div>
    <div class="rs wrap" style="font-size:12px;margin-top:6px">Senior 25 → 24 if sold · his slot goes to He Peng (transition group) · Undo 5 s</div></div>`;
}
function seniorSwipe() {
  const st = S.h1000; const P = SENIOR_1000;
  const rows = P.slice(5, 13).map((p, i) => seniorRow(p, { swipe: p.name === 'Thomas Jones' })).join('');
  return page(`${SEGCSS}${hud(st, 'Squad · Div 2', 'ROW ACTIONS · 1000 H')}
  <div class="scroll">
    ${dseg(4, [0, 1, 0, 174, 25], { 3: ['174 ready', 'var(--positive)'], 4: ['transition 4', 'var(--c-transition)'] })}
    <div class="card" style="gap:6px;padding:12px 14px"><div style="display:flex;justify-content:space-between;align-items:baseline"><div class="ck">Senior squad · auto XI</div><div class="cb">Wages $91.67/min</div></div>
      <div class="ct">25/25 · strength 105.8 · FWD thin</div></div>
    <div class="card gold" style="padding:10px 14px"><div class="cb" style="color:#3D4134">Tap a row for <b>Train</b> and <b>Sell</b> with cash and wage change (swipe left = same actions). <b>Sell</b> on the row is still one tap + Undo. <b>Select</b> = several at once.</div></div>
    ${secl('Squad · 25', 'Level ▾ · <b style="color:var(--primary)">Select</b>')}
    <div class="card" style="padding:2px 14px;gap:0">${rows}</div>
  </div>
  ${tabbar('squad')}${illus('Sale values illustrative · wages/train costs from engine formulas')}`);
}
function seniorSelect() {
  const st = S.h1000; const P = SENIOR_1000;
  const pick = ['Paul Braun', 'Alfie Robinson', 'Gonçalo Vieira'];
  const list = P.filter(p => p.age >= 30 && p.name !== 'Paul Schneider');
  const rows = list.slice(0, 8).map(p => seniorRow(p, { check: pick.includes(p.name) })).join('');
  const sel = P.filter(p => pick.includes(p.name));
  const cash = sel.reduce((a, p) => a + valK(p), 0), wOut = sel.reduce((a, p) => a + wage(p), 0);
  const wIn = [19, 18, 17].reduce((a, l) => a + l * 0.02, 0);
  return page(`${SEGCSS}${hud(st, 'Squad · Div 2', 'MULTI-SELECT · 1000 H')}
  <div class="scroll">
    ${dseg(4, [0, 1, 0, 174, 25], { 3: ['174 ready', 'var(--positive)'], 4: ['transition 4', 'var(--c-transition)'] })}
    <div style="display:flex;gap:8px;flex:none">${['Age 30+', 'Veterans', 'Not in XI', 'Lowest level'].map((t, i) => `<span class="tag ${i === 0 ? 'k' : 'n'}" style="height:36px;border-radius:18px;text-transform:none;letter-spacing:0;font-size:13px">${t}</span>`).join('')}</div>
    ${secl('Selecting · 3 of 25', '<b style="color:var(--primary)">Done</b>')}
    <div class="card" style="padding:2px 14px;gap:0">${rows}</div>
  </div>
  <div class="selbar"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:17px">3 selected</b><span style="font-size:13px;color:#C9CEDA">1 is in the auto XI</span></div>
    <div class="cons"><span>Cash <b class="p">+${money(cash)}</b></span><span>Wages <b class="p">−${money(wOut - wIn)}/min</b> net</span><span>Senior 25 → 25</span><span>3 from transition group move up (He Peng, Pablo León, Marcelo de S.)</span></div>
    <div style="display:flex;gap:8px">${B('ghost flex', 'Train 3', money(trainCost(138) + trainCost(58) + trainCost(45)) + ' · +1 Lv')}${B('goldb flex', 'Sell 3 · review', '+' + money(cash))}</div></div>
  ${tabbar('squad')}${illus('Sale values illustrative · wages from engine formula')}`);
}
function talentDirect() { return talent10h({ actions: true, afterTrain: true, proto: 'ROW ACTIONS · TALENT · 10 H' }); }

// ---------- Decision 8 · Talent event: calm, rare, meaningful ----------
const TECSS = `<style>.te{position:absolute;left:0;right:0;bottom:0;top:118px;z-index:10;border-radius:24px 24px 0 0;background:radial-gradient(90% 50% at 50% 0%,#2A3D6B 0%,#14213D 60%,#0E1830 100%);color:var(--chalk);padding:8px 18px 30px;display:flex;flex-direction:column;gap:11px;border-top:1.5px solid #F4C43066}
.te .grab{background:#FFFFFF33}.te .rs,.te .cb{color:#C9CEDA}
.fact{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid #FFFFFF14}.fact:first-child{border-top:0}
.fact .ic{width:30px;height:30px;border-radius:15px;background:#FFFFFF12;display:flex;align-items:center;justify-content:center;flex:none;color:var(--gold);font-weight:800;font-size:14px}
.path{display:flex;gap:8px}.path>div{flex:1;border-radius:16px;padding:10px 12px;border:1.5px solid #FFFFFF26;display:flex;flex-direction:column;gap:4px;min-width:0}
.path>div.on{border-color:var(--gold);background:#F4C43014}
.path b{font-size:15px}.path .rs{font-size:12px;line-height:16px;white-space:normal}
.tl{display:flex;justify-content:space-between;position:relative;padding:0 4px}.tl:before{content:'';position:absolute;left:18px;right:18px;top:9px;height:2px;background:#3A4C7A}
.tl div{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px;line-height:15px;color:#C9CEDA;text-align:center;width:80px}
.tl i{width:18px;height:18px;border-radius:9px;border:3px solid #14213D;display:block}</style>`;
function talentEvent() {
  const st = S.h1000;
  return page(`${TECSS}${hud(st, 'Squad', 'TALENT EVENT · 1000 H')}
  <div class="scroll" style="opacity:.3"><div class="card" style="height:300px"></div></div><div class="scrim" style="background:#0A1226C0"></div>
  <div class="te"><div class="grab"></div>
    <div style="display:flex;justify-content:space-between;align-items:center"><div class="kick">Academy news · S999</div><span class="tag" style="background:#FFFFFF14;color:#C9CEDA">1st this club year</span></div>
    <div style="display:flex;gap:14px;align-items:center">${lv(9, 2, 'big').replace('class="lv big"', 'class="lv big" style="background:var(--c-dept-talent);color:#fff;box-shadow:0 0 0 2px var(--gold);border-color:#14213D"')}
      <div><div style="font-size:24px;line-height:28px;font-weight:800">Kwame Asante</div><div class="rs" style="display:flex;gap:6px;align-items:center">${flag('GH')} 14 y · Talent · ${posc('FWD')}</div><div style="margin-top:4px"><span class="stars" style="font-size:16px">★★★★★</span> <span class="rs">potential</span></div></div></div>
    <div style="font-size:17px;line-height:23px;font-weight:600">The club's first 5★ since Aksel Thorsen – 388 seasons ago.</div>
    <div style="background:#FFFFFF0A;border-radius:16px;padding:2px 12px">
      <div class="fact"><div class="ic">★</div><div class="grow"><div class="rt">Why he's special</div><div class="rs wrap">Highest potential of all 200 players at the club. Thorsen went on to 140 senior goals – the club record.</div></div></div>
      <div class="fact"><div class="ic">9</div><div class="grow"><div class="rt">Top of his class</div><div class="rs wrap">Class of S1004 (6 players) · next best Lv 6</div></div></div>
      <div class="fact"><div class="ic">F</div><div class="grow"><div class="rt">The generation he can lead</div><div class="rs wrap">Forward line after Schneider (36) and Dupont (34) – your thinnest line today</div></div></div></div>
    <div class="ck" style="color:var(--gold);margin-bottom:-4px">Projected senior debut</div>
    <div class="tl"><div><i style="background:var(--c-dept-talent)"></i>Now<br>Talent · Lv 9</div><div><i style="background:var(--c-dept-academy)"></i>Academy<br>at Lv 10</div><div><i style="background:#fff"></i>Senior<br>at Lv 15</div><div><i style="background:var(--gold)"></i>Debut<br>≈ S1002–S1004</div></div>
    <div class="path"><div class="on"><b>Fast-track</b><span class="rs">Trained first each matchday while cash allows (normal price, from $9.00). Moves up the moment he is eligible. Debut ≈ S1002.</span></div>
      <div><b>Normal path</b><span class="rs">You train him as usual and he moves up with his class. Debut ≈ S1004.</span></div></div>
    <div style="display:flex;gap:8px;margin-top:auto">${B('line flex', 'Decide later')}${B('goldb flex', 'Fast-track him')}</div>
    <div class="rs" style="text-align:center;font-size:12px">No confetti · no odds · no purchase link · at most once per club year</div>
  </div>${illus('Illustrative player · fast-track = new setting (engine decision)')}`);
}
// Fallback when the bar is not met (not first 5★ / not "highest since…", or already shown this club year)
function talentFallback() {
  const st = { ...S.h1000 };
  return page(`${SEGCSS}${hud(st, 'Squad · Div 2', 'TALENT · FALLBACK (NO SHEET)')}
  <div class="scroll">
    ${dseg(2, [0, 1, 1, 174, 25], { 2: ['new', 'var(--c-dept-talent)'] })}
    <div class="card" style="flex-direction:row;gap:12px;align-items:center;border-color:#E9B3C8;background:#FFF5F8">${lv(7, 2)}<div class="grow"><div class="ck" style="color:var(--c-dept-talent-ink)">New in Talent</div><div class="rt">Ama Owusu · 13 y · ★★★★</div><div class="rs wrap">Good prospect – not shown as a news sheet (bar: first 5★ or a new "highest since…", max once per club year).</div></div>${arrow}</div>
    ${secl('Talent · 1')}<div class="card" style="padding:2px 14px;gap:0"><div class="row">${lv(7, 2)}<div class="grow"><div class="l1"><span class="rt">Ama Owusu</span>${flag('GH')}${hgI}</div><div class="meta">${posc('MID')}<span>13 y</span>${starc(4)}<span class="tag" style="height:22px;background:#FCE4EE;color:var(--c-dept-talent-ink)">New</span></div></div><div class="act go"><span>Train</span><small>$8.00</small></div></div></div>
  </div>${tabbar('squad')}${illus('Illustrative player')}`);
}

// ---------- Decision 6 + 1 · Shop reachable in one tap; honest "what this can buy now" ----------
const PACKS = [['Small Investment', '$0.99', 12], ['Club Investment', '$2.99', 30], ['Major Investment', '$4.99', 70], ['Elite Investment', '$9.99', 150], ['Empire Investment', '$19.99', 340]];
const stack = (n) => `<svg width="36" height="40" viewBox="0 0 40 40">${Array.from({ length: n }, (_, i) => `<ellipse cx="20" cy="${33 - i * 4}" rx="13" ry="4.5" fill="#C99A0E"/><ellipse cx="20" cy="${31.5 - i * 4}" rx="13" ry="4.5" fill="#F4C430"/>`).join('')}</svg>`;
// REAL prices at the two save states (10 h: bz-05; 1000 h: bz-06, all six capacity items tied)
const GOALS = {
  h10: { cash: 2587, net: 91.83, goal: 'Squad capacity 105 → 110', why: 'Squad is full – this lets you sign 5 more', parts: [['Coaches', 3235], ['Ball pack', 1213], ['Kit & equipment', 1213]],
    already: [['North End · level 4', 74], ['Locker room', 202], ['Clubhouse', 403], ['Training pitch', 503]] },
  h1000: { cash: 701900, net: 2071, goal: 'Squad capacity 200 → 210', why: 'All six capacity items are at their limit', parts: [['Coaches', 968500], ['Ball pack', 363200], ['Kit & equipment', 363200], ['Training pitch', 7487], ['Clubhouse', 5990], ['Changing rooms', 2995]],
    already: [['SoMe center · +$28.11/min', 2227], ['Changing rooms', 2995], ['Clubhouse', 5990]] },
};
const fmtMin = (m) => m < 90 ? `≈ ${Math.ceil(m)} min` : `≈ ${(m / 60).toFixed(1)} h`;
function goalCalc(key) {
  const g = GOALS[key]; const total = g.parts.reduce((a, [, p]) => a + p, 0);
  return { ...g, total, short: Math.max(0, total - g.cash), pctNow: g.cash / total };
}
function packLine(g, mins) {
  const amt = mins * g.net, after = g.cash + amt;
  if (after >= g.total) return { amt, txt: `<span style="color:var(--positive);font-weight:700">✓ Covers the goal</span> · ${money(after - g.total)} left over`, pct: 1 };
  const short = g.total - after;
  return { amt, txt: `Goal ${Math.round(g.pctNow * 100)}% → <b>${Math.floor(after / g.total * 100)}%</b> · still ${money(short)} short (${fmtMin(short / g.net)})`, pct: after / g.total };
}
const SHCSS = `<style>.goal{background:#F6F3E4;border-radius:16px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}
.mbar{height:6px;border-radius:3px;background:#E3E3CF;position:relative;overflow:hidden;margin-top:4px}.mbar i{position:absolute;top:0;bottom:0;left:0;border-radius:3px}
.prow{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid #E6E3CF}.prow:first-of-type{border-top:0}
.prow .rs{white-space:normal;font-size:12.5px;line-height:16px}</style>`;
function shopBody(key, { compact = false } = {}) {
  const g = goalCalc(key);
  const rows = PACKS.map(([n, p, m], i) => { const L = packLine(g, m);
    return `<div class="prow">${stack(i + 1)}<div class="grow"><div class="rt">${n}</div><div class="rs"><b style="color:var(--positive)">${money(L.amt)}</b> · ≈ ${m} min of income</div><div class="rs">${L.txt}</div>
      <div class="mbar"><i style="width:${Math.min(100, L.pct * 100)}%;background:var(--gold)"></i><i style="width:${g.pctNow * 100}%;background:var(--turf)"></i></div></div><div class="btn sm ghost" style="min-width:76px">${p}</div></div>`; }).join('');
  const covers = PACKS.filter(([, , m]) => g.cash + m * g.net >= g.total).length;
  return `<div class="card" style="gap:8px"><div class="ck">Optional · one-time packs</div><div class="ct l">Club investments</div>
    <div class="goal"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ck" style="color:var(--muted-fg)">Your next goal · prices now</span><span class="rs" style="font-size:12px">updates live</span></div>
      <div class="rt">${g.goal}</div><div class="rs wrap">${g.why}: ${g.parts.map(([n, p]) => `${n} ${money(p)}`).join(' + ')} = <b>${money(g.total)}</b></div>
      <div class="rs wrap">You have ${money(g.cash)} (${Math.round(g.pctNow * 100)}%). <b>Without a pack: ${fmtMin(g.short / g.net)} of play</b> at +${money(g.net)}/min.</div></div>
    ${rows}
    <div class="rs wrap" style="font-size:12.5px">${covers ? `${covers === 1 ? 'Only the largest pack covers' : 'Packs from ' + PACKS[5 - covers][0].split(' ')[0] + ' up cover'} this goal; bigger packs don't unlock anything extra today – the rest stays as club cash.` : 'No pack reaches this goal today. Coaches alone do not raise capacity – all six must rise.'}</div>
    ${compact ? '' : `<div class="rs wrap" style="font-size:12.5px">Already affordable without a pack: ${g.already.map(([n, p]) => `${n} (${money(p)})`).join(' · ')}.</div>`}
  </div>`;
}
const bizSeg = `<div class="seg"><span>Stadium</span><span>Training ground</span><span class="on">Shop</span></div>`;
function shopPage(key) {
  const st = key === 'h10' ? S.h10 : S.h1000;
  return page(`${SHCSS}${hud(st, 'Business · Shop', `SHOP · HONEST EXAMPLES · ${key === 'h10' ? '10 H' : '1000 H'}`)}
  <div class="scroll">${bizSeg}${shopBody(key)}</div>
  ${tabbar('business')}${illus('Packs & prices unchanged = placeholders')}`);
}
function shopFull(key) { return shopPage(key).replace('<div class="app ', '<div class="app full ').replace('<div class="app"', '<div class="app full"'); }
// Club tab: the cash in the HUD is the shop's 1-tap door (every tab has the same cash spot)
function hudShopDoor(st, proto) {
  return hudClub(st, proto).replace(`<div class="cash">${st.cash}</div>`, `<div class="cash" style="min-height:44px;gap:6px" aria-label="Cash ${st.cash}. Opens Shop">${st.cash}<span style="display:inline-flex;width:22px;height:22px;border-radius:11px;border:1.5px solid var(--gold);color:var(--gold);align-items:center;justify-content:center;font:800 16px/1 Inter">+</span></div>`);
}
function clubShopDoor() {
  const st = S.h10;
  return page(`${hudShopDoor(st, 'SHOP DOOR · CASH IN HUD · 10 H')}
  <div class="scroll dockpad">
    ${windowArt('map-10h.png', 300, '11 fields · 105 players', 'Full time · 548 attended', [['Children', 79], ['Youth', 7], ['Talent', 4], ['Academy', 2], ['Senior', 13]])}
    <div class="card dark" style="flex-direction:row;align-items:center;gap:12px"><div class="grow"><div class="ck">Next · Div 15 · R3</div><div class="ct">Senior vs Marston Athletic</div><div class="rs">6th · crowd 556/580</div></div>${K.winBand(74, { dark: true })}${arrow}</div>
  </div>
  <div class="hint" style="right:14px;top:128px;max-width:230px">Tap cash → Shop (1 tap, same spot on every tab). Net/min pill → Finances. No badge, no red dot, no timer.</div>
  ${dock(B('', 'Train Noah Weber', '$2.00 · next level'), B('off', '+ Coaches', '$3235 · need $648'))}
  ${tabbar('club')}`);
}
function shopSheet() {
  const st = S.h10;
  return page(`${SHCSS}${hudShopDoor(st, 'SHOP AS SHEET OVER CLUB · 10 H')}
  <div class="scrim" style="background:#0A122680"></div>
  <div class="sheet" style="top:96px;padding:8px 16px 30px;gap:10px;background:var(--bg);overflow:hidden"><div class="grab"></div>
    <div style="display:flex;justify-content:space-between;align-items:center"><div class="title">Shop</div><div class="btn sm ghost" style="min-width:44px">Close</div></div>
    ${shopBody('h10', { compact: true })}
  </div>${illus('Packs & prices unchanged = placeholders')}`);
}
function shopReview() {
  const st = S.h10; const g = goalCalc('h10'); const amt = 30 * g.net; const after = g.cash + amt;
  return page(`${SHCSS}${hud(st, 'Business · Shop', 'SHOP · REVIEW WITH EXAMPLE · 10 H')}
  <div class="scroll" style="opacity:.4">${bizSeg}<div class="card" style="height:400px"></div></div><div class="scrim"></div>
  <div class="sheet"><div class="grab"></div>
    <div class="ck">Review purchase</div>
    <div style="display:flex;gap:12px;align-items:center">${stack(2)}<div><div class="ct l">Club Investment</div><div class="rs">One-time · consumable</div></div></div>
    <div class="card" style="background:var(--primary-soft);border-color:#B9DCC2;gap:4px"><div class="ck">You get exactly</div>
      <div style="display:flex;align-items:center;gap:8px">${coin(30)}<span class="num" style="font-size:44px;line-height:46px">${Math.round(amt).toLocaleString('en-US')}</span></div>
      <div class="cb" style="color:#12592F">≈ 30 minutes of your current income (+$91.83/min). Locked for this review.</div></div>
    <div class="goal"><div class="ck" style="color:var(--muted-fg)">What this can buy now</div>
      <div class="rs wrap" style="font-size:13px;line-height:18px">Cash after purchase: <b>${money(after)}</b>. Enough for <b>Coaches → 110 ($3,235)</b>. Capacity 110 also needs Ball pack + Kit ($2,426): <b>still ${money(g.total - after)} short</b>, ${fmtMin((g.total - after) / g.net)} of play.</div>
      <div class="rs wrap" style="font-size:13px;line-height:18px">Without a pack you reach the goal in ${fmtMin(g.short / g.net)} of play.</div></div>
    <div class="rs">✓ Added to your club cash straight away · ✓ Nothing repeats</div>
    <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="rt">Price</span><span class="rv">$2.99</span></div>
    ${B('', 'Buy for $2.99')}${B('ghost', 'Not now')}
  </div>${illus('Price is a placeholder')}`);
}

// ---------- Decision 7 · win chance as a band (detail sheet) ----------
function winDetail() {
  const st = S.h10;
  const rowB = (min, max, w, n, me) => `<div class="row" style="min-height:44px;${me ? 'background:var(--c-gold-soft);margin:0 -12px;padding:6px 12px;border-radius:12px;border-top:0' : ''}"><div style="display:flex;gap:3px;width:66px">${Array.from({ length: 5 }, (_, i) => `<i style="display:block;width:10px;height:6px;border-radius:3px;background:${i < n ? 'var(--positive)' : '#D6D6BE'}"></i>`).join('')}</div><div class="grow rt">${w}</div><div class="rs">${min}–${max} %</div></div>`;
  return page(`${hud(st, 'League · Div 15', 'WIN CHANCE · DETAIL SHEET · 10 H')}
  <div class="scroll" style="opacity:.4"><div class="card" style="height:300px"></div></div><div class="scrim"></div>
  <div class="sheet"><div class="grab"></div>
    <div class="ck">Next match · Div 15 · Round 3</div>
    <div style="display:flex;justify-content:space-between;align-items:center"><div><div class="ct l">vs Marston Athletic</div><div class="rs">Home · 6th vs 5th</div></div>${K.winBand(74, { size: 'l' })}</div>
    <div class="card" style="background:#F6F3E4;padding:8px 12px;gap:0">${rowB(75, 100, 'Strong favourite', 5)}${rowB(60, 74, 'Favourite', 4, 1)}${rowB(40, 59, 'Even match', 3)}${rowB(25, 39, 'Underdog', 2)}${rowB(0, 24, 'Big underdog', 1)}</div>
    <div class="cb">Estimated from both sides' strength (yours 41.2, theirs 36.0). The best players play automatically. It is an estimate, not a promise – upsets happen.</div>
    <div class="rs wrap">Cup ties use the same bands as "chance to go through".</div>
    ${B('ghost', 'Close')}
  </div>${illus('Strengths illustrative')}`);
}

// ---------- Decision 10 · stadium stage-up (level-2 reward) and stage pips on the Stadium hero ----------
const STAGES = [['Grass & rail', 'g-10min.jpg', '50% 50%'], ['Senior ground', 'stand-L1.jpg', '50% 45%'], ['Seated stands', 'stand-L2.jpg', '50% 45%'], ['Enclosed ground', 'stand-L3.jpg', '50% 45%'], ['Landmark bowl', 'stand-L4.jpg', '50% 40%'], ['Ring stadium', null, '']];
const pips = (n, dark) => `<div style="display:flex;gap:4px;align-items:center">${STAGES.map((s, i) => `<i style="display:block;width:${i === n ? 22 : 14}px;height:6px;border-radius:3px;background:${i <= n ? 'var(--gold)' : dark ? '#FFFFFF33' : '#D6D6BE'}"></i>`).join('')}</div>`;
function stageUp() {
  const st = { ...S.h10, kicker: 'Div 13 · Season 12', cash: '$1190', net: '+$138.40', md: '170' };
  return page(`${hud(st, 'Business · Div 13', 'STADIUM STAGE-UP · LEVEL 2 REWARD')}
  <div class="scroll" style="opacity:.35"><div class="card" style="height:300px"></div></div><div class="scrim"></div>
  <div class="sheet" style="gap:10px"><div class="grab"></div>
    <div style="display:flex;justify-content:space-between;align-items:center"><div class="ck">Stage 3 of 6</div>${pips(2)}</div>
    <div class="title">Your ground grows: Seated stands</div>
    <div style="display:flex;gap:8px;align-items:center"><div style="flex:1;height:118px;border-radius:14px;overflow:hidden;position:relative;opacity:.8"><img src="${A('stand-L1.jpg')}" style="width:100%;height:100%;object-fit:cover;object-position:50% 45%;filter:saturate(.7)"><span class="tag n" style="position:absolute;left:6px;bottom:6px">Before</span></div>
      <b style="font-size:22px;color:var(--muted-fg)">›</b>
      <div style="flex:1.25;height:140px;border-radius:14px;overflow:hidden;position:relative;border:2px solid var(--gold)"><img src="${A('stand-L2.jpg')}" style="width:100%;height:100%;object-fit:cover;object-position:50% 45%"><span class="tag y" style="position:absolute;left:6px;bottom:6px">Now</span></div></div>
    <div style="display:flex;gap:8px">${[['1,160', 'Seats'], ['+260', 'Since stage 2'], ['4', 'Stands Lv 3+']].map(([v, l]) => `<div class="stat"><div class="v">${v}</div><div class="k">${l}</div></div>`).join('')}</div>
    <div class="cb">All four stands reached level 3: seat rows in club colours, flags and the club name on the main stand. Next stage: <b>Enclosed ground</b> when the stands average level 6.</div>
    ${B('', 'See it on the grounds')}
    <div class="rs wrap" style="text-align:center">Saved in Club History › Milestones · Reduce Motion: cross-fade only</div>
  </div>${illus('Illustrative · art not recoloured')}`);
}
function stadiumStage() {
  const html = require('./screens-stadium')['stadium-10h']();
  return html.replace('BUSINESS · STADIUM · 10 H', 'STADIUM HERO WITH STAGE · 10 H')
    .replace('<div class="kick">Testbridge Park · terraces</div>', `<div class="kick">Senior ground · stage 2/6</div><div style="margin:2px 0 4px">${pips(1, true)}</div>`)
    .replace('<div class="ct">North End · level 4</div>', '<div class="ct">North End · level 4</div><div class="rs wrap" style="color:var(--c-gold-ink);font-weight:600">Stage 3 · Seated stands at average stand level 3</div>')
    .replace(/Club shop<\/span>/, 'Shop</span>');
}

module.exports = {
  'h2-talent-old-red': () => talent10h({ old: true, proto: 'TALENT COLOUR · TODAY (RED) · 10 H' }),
  'h2-talent-raspberry': () => talent10h({ proto: 'TALENT COLOUR · RASPBERRY · 10 H' }),
  'h4-club-shop-door': clubShopDoor, 'h4-shop-sheet': shopSheet, 'h4-shop-10h': () => shopPage('h10'), 'h4-shop-1000h': () => shopPage('h1000'), 'h4-shop-review': shopReview,
  'h5-win-detail': winDetail,
  'h6-talent-event': talentEvent, 'h6-talent-fallback': talentFallback,
  'h7-stage-up': stageUp, 'h7-stadium-stage': stadiumStage,
  'h8-senior-swipe': seniorSwipe, 'h8-senior-select': seniorSelect, 'h8-talent-direct': talentDirect,
  GOALS, goalCalc, PACKS, money, wage, trainCost, STAGES,
};
