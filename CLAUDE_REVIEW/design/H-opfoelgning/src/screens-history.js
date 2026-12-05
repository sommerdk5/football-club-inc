// Club History = the History tab (replaces More; settings behind the gear). S4 museum language on the unified kit.
// Totals REAL (lg-08 / lg-09 / lg-12); legends, archive rows and former players ILLUSTRATIVE, within engine limits
// (senior seasons <= 22, senior apps <= 12 x seasons). Youth titles are NOT added on top of the total (K-kritik).
const K = require('./kit');
const { S } = require('./data');
const { hud, tabbar, B, arrow, page, ico, illus, back, lv, flag, posc, badge, crestSVG } = K;

const HCSS = `<style>.chap{display:flex;gap:0;align-items:flex-start;justify-content:space-between;position:relative;padding:4px 4px 0}
.chap:before{content:'';position:absolute;left:18px;right:18px;top:13px;height:3px;background:#3A4C7A}
.chap div{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;line-height:15px;color:#C9CEDA;text-align:center;width:76px}
.chap i{width:20px;height:20px;border-radius:10px;background:var(--gold);border:3px solid #14213D}.chap .now i{background:#fff;box-shadow:0 0 0 3px var(--gold)}
.chap b{color:#fff;font-size:13px}
.wall{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.wall .plaque{flex-direction:column;align-items:flex-start;gap:2px;padding:10px}
.pl-n{font-size:15px;font-weight:700;line-height:19px}.pl-s{font-size:12px;color:#C9CEDA;line-height:15px}
.xi{display:flex;gap:5px;padding:8px 6px 10px;background:linear-gradient(#5A3E1E,#3E2A14);border-radius:12px;border-bottom:5px solid #2A1C0C;flex-wrap:wrap;justify-content:center}
.xi span{width:44px;height:52px;border-radius:6px;background:linear-gradient(#2A3B66,#14213D);border:1.5px solid #C99A0E;color:var(--gold);font:800 13px/1 Inter;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px}
.xi span small{font:600 12px/1 Inter;color:#C9CEDA}
.ar{display:flex;align-items:center;gap:10px;min-height:48px;border-top:1px solid #E6E3CF;font-size:14px}.ar:first-child{border-top:0}
.ar .s{width:46px;font-weight:700;white-space:nowrap;flex:none}.ar .d{background:var(--c-tier-2);border-radius:6px;padding:2px 6px;font-size:12px;font-weight:700;flex:none}.ar .d.t3{background:var(--c-tier-3)}
.ar .f{width:34px;font-weight:700}.ar .x{flex:1;min-width:0;color:var(--muted-fg);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ar.hl{background:var(--c-gold-soft);margin:0 -10px;padding:0 10px;border-radius:10px}
.rec{display:flex;align-items:center;gap:12px;min-height:56px;border-top:1px solid #E6E3CF}.rec:first-child{border-top:0}.rec .num{width:78px;font-size:28px;text-align:right;flex:none}</style>`;
const trophy = (c = '#F4C430', s = 40) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M7 3.5h10v5.5a5 5 0 0 1-10 0z" fill="${c}"/><path d="M7 5.5H4v1.5A3.5 3.5 0 0 0 7.5 10.5M17 5.5h3V7a3.5 3.5 0 0 1-3.5 3.5" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M11 13.5h2v3.5h-2z" fill="${c}"/><path d="M8 20.5h8l-.7-3.5H8.7z" fill="${c}"/><path d="M9 5.5c.2 2 .9 3.4 2 4" stroke="#FFFFFF88" stroke-width="1.2" fill="none"/></svg>`;
const troph = (c, t, s, n) => `<div class="troph">${n ? `<span class="xn">×${n}</span>` : ''}${trophy(c, 44)}<b>${t}</b><span>${s}</span></div>`;
const secRow = (ic, title, sub, extra = '') => `<div class="row"><span style="width:40px;flex:none">${badge(ic, 40)}</span><div class="grow"><div class="rt">${title}</div><div class="rs">${sub}</div></div>${extra}${arrow}</div>`;
const gearRow = `<div class="card" style="padding:4px 16px">${secRow('settings', 'Club identity &amp; settings', 'Name, crest, sound, haptics, reset')}</div>`;

function hubEmpty() {
  const st = S.m10;
  return page(`${HCSS}${hud(st, 'Club History', 'HISTORY · NEW CLUB · 10 MIN')}
  <div class="scroll">
    <div class="museum" style="text-align:center;align-items:center"><div class="kick">Chapter 1 · The Founding</div><div style="font-size:22px;font-weight:800;line-height:27px">Your story starts here</div>
      <div class="shelf" style="width:100%;justify-content:center;gap:28px">${['First title', 'First promotion', 'First legend'].map(t => `<div class="troph" style="opacity:.55">${trophy('#3A4C7A', 44)}<b style="color:#C9CEDA">${t}</b><span>not yet</span></div>`).join('')}</div>
      <div class="rs">Every trophy, record and player will be kept here.</div></div>
    <div class="card" style="padding:4px 16px">
      ${secRow('trophy', 'Trophy Room', 'First goal: win a league with any team')}
      ${secRow('legend', 'Hall of Legends', 'Long, loyal careers qualify')}
      ${secRow('records', 'Club Records', 'Set by your first matches')}
      ${secRow('history', 'Season Archive', 'Season 1 starts when Senior is ready')}
      ${secRow('fans', 'Former Players', 'Everyone who leaves is remembered')}</div>
    ${gearRow}
  </div>${tabbar('history')}`);
}

function hub1000() {
  const st = S.h1000;
  return page(`${HCSS}${hud(st, 'Club History', 'HISTORY · HUB · 1000 H')}
  <div class="scroll">
    <div class="museum"><div class="kick">Chapter 4 · The Comeback</div><div style="font-size:22px;font-weight:800;line-height:27px">Div 3 champions in S989 – back in Division 2</div>
      <div class="chap"><div><i></i><b>The Climb</b>S1–S50</div><div><i></i><b>Div 2 club</b>S51–S261</div><div><i></i><b>Golden Age</b>S262–S871</div><div class="now"><i></i><b>Comeback</b>S989–</div></div>
      <div style="display:flex;gap:8px">${[['1,189', 'Titles'], ['960', 'Promotions'], ['122,841', 'Matches']].map(([v, l]) => `<div class="stat"><div class="v foil" style="font-size:22px">${v}</div><div class="k">${l}</div></div>`).join('')}</div>
      <div class="rs">Titles: 94 senior · 1,095 youth (included in 1,189)</div></div>
    <div class="card plum" style="flex-direction:row;align-items:center;gap:12px;padding:10px 14px">${lv(160)}<div class="grow"><div class="ck">Farewell Season</div><div class="rt" style="color:#fff">Paul Schneider · 11 matches left</div><div class="rs">Qualifies for the Hall of Legends</div></div>${arrow}</div>
    <div class="card" style="padding:4px 16px">
      ${secRow('trophy', 'Trophy Room', '10 Div 1 titles · 47 Div 2 titles', '<span class="tag y">94</span>')}
      ${secRow('legend', 'Hall of Legends', '41 inducted · 3 Icons · 2 qualify', '<span class="tag k">2</span>')}
      ${secRow('records', 'Club Records', 'Highest finish: 1st in Div 1 (S262)')}
      ${secRow('history', 'Season Archive', '999 senior seasons · 4 chapters')}
      ${secRow('fans', 'Former Players', 'Sold, auto-sold, released, retired')}</div>
  </div>${tabbar('history')}${illus('Totals real · chapters/legends illustrative')}`);
}

function trophyRoom() {
  const st = S.h1000;
  return page(`${HCSS}${hud(st, 'Club History', 'HISTORY · TROPHY ROOM · 1000 H')}
  <div class="scroll">
    ${back('Club History')}<div class="title">Trophy Room</div>
    <div class="museum"><div class="kick">Senior honours · 94 titles · 84 promotions</div>
      <div class="shelf">${troph('#F4C430', 'Division 1', 'S262–S871', 10)}${troph('#E3E8F2', 'Division 2', 'S51–S963', 47)}${troph('#E2B48A', 'Division 3', 'S30–S989', 20)}</div>
      <div class="shelf" style="margin-top:6px">${troph('#E2B48A', 'Div 4–10', 'one each', 7)}${troph('#9BE5AE', 'Div 11–20', 'the climb', 10)}<div class="troph" style="opacity:.55">${trophy('#3A4C7A', 44)}<b style="color:#C9CEDA">Cup</b><span>not yet</span></div></div></div>
    <div class="card" style="padding:4px 16px">
      <div class="row"><span class="dot" style="background:var(--d3)"></span><div class="grow"><div class="rt">Academy · 967 titles</div><div class="rs">731 promotions · latest Div 2 (Starlingford Wrens)</div></div>${arrow}</div>
      <div class="row"><span class="dot" style="background:var(--d0)"></span><div class="grow"><div class="rt">Children · 92 titles</div><div class="rs">106 promotions</div></div>${arrow}</div>
      <div class="row"><span class="dot" style="background:var(--d1)"></span><div class="grow"><div class="rt">Youth · 35 titles</div><div class="rs">37 promotions</div></div>${arrow}</div>
      <div class="row"><span class="dot" style="background:var(--d2)"></span><div class="grow"><div class="rt">Talent · 1 title</div><div class="rs">2 promotions</div></div>${arrow}</div></div>
    <div class="rs" style="text-align:center">94 + 967 + 92 + 35 + 1 = 1,189 titles · nothing counted twice</div>
  </div>${tabbar('history')}`);
}

const LEG = [['Aksel Thorsen', 'FWD', 'S611–S632', '22 seasons · 251 apps · 140 goals', 1], ['Tomasz Wójcik', 'DEF', 'S255–S276', '22 seasons · 248 apps · Div 1 title S262', 1], ['Oscar Lindholm', 'MID', 'S841–S860', '20 seasons · 228 apps · 61 goals', 1],
  ['Jonas Engell', 'DEF', 'S701–S717', '17 seasons · 198 apps', 0], ['Kenji Mori', 'GK', 'S905–S922', '18 seasons · 209 apps', 0], ['Luca Ferri', 'MID', 'S940–S956', '17 seasons · 196 apps', 0]];
function hall() {
  const st = S.h1000;
  return page(`${HCSS}${hud(st, 'Club History', 'HISTORY · HALL OF LEGENDS · 1000 H')}
  <div class="scroll">
    ${back('Club History')}<div class="title">Hall of Legends</div>
    <div class="card gold" style="flex-direction:row;align-items:center;gap:10px"><div class="grow"><div class="rt">2 qualify · your choice</div><div class="rs">Rui Matos (S975) · Erik Lund (S984)</div></div>${B('goldb sm', 'Review')}</div>
    <div class="museum" style="gap:8px"><div style="display:flex;justify-content:space-between"><div class="kick">Legends XI · your pick</div><span style="color:var(--gold);font-weight:700;font-size:13px">Edit</span></div>
      <div class="xi">${['AT', 'TW', 'OL', 'JE', 'KM', 'LF', 'RM', 'DJ', 'MS', 'HB', 'PV'].map((x, i) => `<span>${x}<small>${['S611', 'S255', 'S841', 'S701', 'S905', 'S940', 'S958', 'S955', 'S488', 'S330', 'S120'][i]}</small></span>`).join('')}</div>
      <div class="kick" style="margin-top:4px">The wall · 41 inducted · 3 Icons</div>
      <div class="wall">${LEG.map(([n, p, s, d, icon]) => `<div class="plaque${icon ? ' icon' : ''}"><div style="display:flex;gap:6px;align-items:center">${icon ? '<span class="tag y" style="height:22px">Icon</span>' : '<span class="tag k" style="height:22px;background:#24345E">Legend</span>'}${posc(p).replace('class="posc"', 'class="posc" style="background:transparent;color:#fff;border-color:#6B7BA6"')}</div><div class="pl-n">${n}</div><div class="pl-s">${s}</div><div class="pl-s">${d}</div></div>`).join('')}</div>
    </div>
  </div>${tabbar('history')}${illus('Legends illustrative (plan/09)')}`);
}

function records() {
  const st = S.h1000;
  const rec = (v, t, s, tag = '') => `<div class="rec"><span class="num">${v}</span><div class="grow"><div class="rt">${t}</div><div class="rs">${s}</div></div>${tag}</div>`;
  return page(`${HCSS}${hud(st, 'Club History', 'HISTORY · CLUB RECORDS · 1000 H')}
  <div class="scroll">
    ${back('Club History')}<div class="title">Club Records</div>
    <div class="seg"><span class="on">Senior</span><span>Youth</span><span>Cup</span><span>Club</span></div>
    <div class="card dark" style="gap:4px"><div class="ck">Record watch</div><div class="cb" style="color:#fff;font-size:15px;line-height:21px">Noé Dupont has 96 senior goals (still playing) – <b style="color:var(--gold)">44 short</b> of Aksel Thorsen's 140.</div></div>
    <div class="card" style="padding:4px 14px;gap:0">
      ${rec('1st', 'Highest senior finish', 'Division 1 · Season 262')}
      ${rec('251', 'Most senior appearances', 'Aksel Thorsen · S611–S632')}
      ${rec('140', 'Most senior goals', 'Aksel Thorsen · S611–S632')}
      ${rec('12', 'Most goals in a season', 'Rui Matos · 12 matches · S966')}
      ${rec('7,960', 'Record attendance', 'Sold out · Testbridge Park')}
      ${rec('8', 'Biggest giant killing', 'Div 15 beat Div 7 · Floodlight Cup')}
    </div>
  </div>${tabbar('history')}${illus('Senior counters need the fixed apps counter')}`);
}

function archive() {
  const st = S.h1000;
  const ar = (s, d, f, x, cls = '', t3) => `<div class="ar ${cls}"><span class="s">${s}</span><span class="d${t3 ? ' t3' : ''}">${d}</span><span class="f">${f}</span><span class="x">${x}</span></div>`;
  return page(`${HCSS}${hud(st, 'Club History', 'HISTORY · SEASON ARCHIVE · 1000 H')}
  <div class="scroll">
    ${back('Club History')}<div class="title">Season Archive</div>
    <div class="card" style="gap:0;padding:10px 14px"><div style="display:flex;gap:10px;align-items:center;padding-bottom:6px"><span class="tag k">4</span><div class="grow"><div class="rt">The Comeback</div><div class="rs">S989–now · Div 3 → Div 2</div></div></div>
      ${ar('S999', 'DIV 2', '2nd', 'In progress · round 1 of 12', 'hl')}
      ${ar('S998', 'DIV 2', '4th', 'Auto-sold: Lucas Moreau · fair value')}
      ${ar('S997', 'DIV 2', '6th', 'Top scorer Noé Dupont · 4 goals')}
      ${ar('S996', 'DIV 2', '2nd', 'Lost the promotion playoff')}
      ${ar('S990+', 'DIV 2', '—', 'S990–S995 · 6 seasons · best 3rd')}
      ${ar('S989', 'DIV 3', '1st', '★ Champions · promoted', '', 1)}</div>
    <div class="card" style="gap:6px"><div style="display:flex;gap:8px;align-items:center"><span class="tag t">Auto-sold · S998 MD 6</span></div>
      <div class="rt">Lucas Moreau left the club</div><div class="rs wrap">DEF · 19 y · waited 6 of 6 matchdays without a Senior slot · sold at fair value +$4.1K · Children → Academy, 14 years at Testbridge</div>
      <div class="rs" style="color:var(--primary);font-weight:700">Career ›</div></div>
    <div class="card" style="padding:4px 16px">
      <div class="row"><span class="tag k">3</span><div class="grow"><div class="rt">The Golden Age</div><div class="rs">S262–S871 · 10 Division 1 titles</div></div>${arrow}</div>
      <div class="row"><span class="tag k">2</span><div class="grow"><div class="rt">A Division 2 club</div><div class="rs">S51–S261 · first Div 2 title S51</div></div>${arrow}</div></div>
  </div>${tabbar('history')}${illus('Rows illustrative · titles real')}`);
}

function former() {
  const st = S.h1000;
  const fp = (l, n, cc, p, s, tag, act) => `<div class="row">${lv(l)}<div class="grow"><div class="l1"><span class="rt">${n}</span>${flag(cc)}</div><div class="meta">${posc(p)}<span>${s}</span></div>${tag ? `<div style="margin-top:3px">${tag}</div>` : ''}</div>${act || ''}</div>`;
  return page(`${HCSS}${hud(st, 'Club History', 'HISTORY · FORMER PLAYERS · 1000 H')}
  <div class="scroll">
    ${back('Club History')}<div class="title">Former Players</div>
    <div style="height:44px;border-radius:22px;background:#fff;border:1px solid var(--border);display:flex;align-items:center;gap:8px;padding:0 14px;color:var(--muted-fg);font-size:15px;flex:none">${ico('scout', 18)} Search former players</div>
    <div style="display:flex;gap:6px;flex:none">${['All', 'Legends 41', 'Homegrown', 'Retired', 'Sold'].map((t, i) => `<span class="tag ${i === 0 ? 'k' : 'n'}" style="height:44px;border-radius:22px;padding:0 12px;text-transform:none;letter-spacing:0;font-size:13px">${t}</span>`).join('')}</div>
    <div class="card" style="padding:2px 14px;gap:0">
      ${fp(151, 'Rui Matos', 'PT', 'FWD', 'S958–S975 · 205 apps', '<span class="tag y">Qualifies · one-club</span>', '<div class="act gold"><span>Induct</span></div>')}
      ${fp(147, 'Erik Lund', 'DK', 'DEF', 'S967–S984 · 211 apps', '<span class="tag y">Qualifies · club legend</span>', '<div class="act gold"><span>Induct</span></div>')}
      ${fp(129, 'Daniel Johnson', 'GB', 'DEF', 'S955–S970 · 182 apps', '<span class="tag k">Legend · inducted S971</span>')}
      ${fp(58, 'Lucas Moreau', 'FR', 'DEF', 'Auto-sold S998 · never a senior', '<span class="tag t">Auto-sold</span>')}
      ${fp(96, 'Hugo Brandt', 'DE', 'MID', 'S990–S996 · 81 apps · sold', '')}
    </div>
    <div class="rs" style="text-align:center">Every player who leaves is remembered here.</div>
  </div>${tabbar('history')}${illus('Illustrative')}`);
}

// Farewell card in the season review (thank-you tone, no strength numbers) and the owner's own induction.
function farewellCard() {
  const st = { ...S.h1000, kicker: '', md: '12013' };
  return page(`${HCSS}${hud(st, 'Season 999 review', 'FAREWELL CARD · SEASON REVIEW')}
  <div class="scroll" style="opacity:.35"><div class="card" style="height:300px"></div></div>
  <div class="scrim"></div>
  <div class="sheet" style="top:120px;background:var(--c-farewell);color:#fff;align-items:center;text-align:center;gap:10px"><div class="grab" style="background:#5A4A7A"></div>
    <div class="kick">Farewell · one-club player</div>
    ${crestSVG(S.h1000, 56)}
    <div style="font-size:30px;line-height:34px;font-weight:800">Thank you, Paul Schneider</div>
    <div class="rs" style="color:#D8D2E8">${flag('DE')} FWD · joined at 5 · 31 years at Testbridge</div>
    <div style="display:flex;gap:8px;width:100%" class="dark">${[['204', 'Senior apps'], ['61', 'Senior goals'], ['18', 'Senior seasons']].map(([v, l]) => `<div class="stat"><div class="v" style="color:var(--gold)">${v}</div><div class="k">${l}</div></div>`).join('')}</div>
    <div style="background:#FFFFFF14;border-radius:14px;padding:10px 12px;width:100%;text-align:left;font-size:14px;line-height:20px;color:#E6E1F2">
      <div class="kick" style="margin-bottom:2px">Remembered for</div>Div 3 champion in S989 · the comeback to Division 2<br>Final appearance: S999 round 12 vs Ironvale (needs the last-match fix)</div>
    <div class="rs" style="color:#D8D2E8">He qualifies for the Hall of Legends. You decide.</div>
    <div style="display:flex;gap:8px;width:100%">${B('line flex', 'Later')}${B('goldb flex', 'Induct him…')}</div>
  </div>${illus('Illustrative · season end')}`);
}
function induct() {
  const st = S.h1000;
  const ins = [['Born at Testbridge. Retired a Rover.', 'true: homegrown, one club', 1], ['Thirty-one years, one club.', 'true: joined at 5, left at 36'], ['The heartbeat of the comeback.', 'true: senior in S989 title']];
  return page(`${HCSS}${hud(st, 'Hall of Legends', 'INDUCTION · OWNER CHOOSES')}
  <div class="scroll" style="padding-top:16px"><div class="museum" style="align-items:center;text-align:center;gap:6px">
    <div class="kick">Inducted · Season 999</div><div class="num" style="font-size:36px;line-height:38px;color:var(--gold)">PAUL SCHNEIDER</div>
    <div class="rs">${posc('FWD').replace('class="posc"', 'class="posc" style="background:transparent;color:#fff"')} One-club legend · S982–S999</div>
    <div style="display:flex;gap:18px">${[['204', 'Senior apps'], ['61', 'Goals'], ['31 y', 'At the club']].map(([v, l]) => `<div><div class="num" style="font-size:28px">${v}</div><div class="rs" style="font-size:12px">${l}</div></div>`).join('')}</div>
    <div style="font-style:italic;font-size:15px;color:#FFF0BF">“Born at Testbridge. Retired a Rover.”</div></div></div>
  <div class="sheet" style="top:404px"><div class="ck">Choose the inscription · only true lines are offered</div>
    ${ins.map(([t, s, on]) => `<div class="row"><span style="width:24px;height:24px;border-radius:12px;border:2px solid ${on ? 'var(--primary)' : '#B3B7A8'};display:flex;align-items:center;justify-content:center;flex:none">${on ? '<i style="width:12px;height:12px;border-radius:6px;background:var(--primary)"></i>' : ''}</span><div class="grow"><div class="rt">${t}</div><div class="rs">${s}</div></div></div>`).join('')}
    ${B('goldb', 'Induct into the Hall of Legends')}
    <div style="height:44px;display:flex;align-items:center;justify-content:center;color:var(--muted-fg);font-weight:600" class="tap">Not now – he stays qualified</div>
  </div>`);
}

module.exports = {
  'history-hub-new-club': hubEmpty, 'history-hub-1000h': hub1000, 'history-trophy-room-1000h': trophyRoom, 'history-hall-of-legends': hall,
  'history-records-1000h': records, 'history-season-archive': archive, 'history-former-players': former, 'history-farewell-card': farewellCard, 'history-induct': induct,
};
