// Squad & youth, player card & career, transition group & transfers (S3 content + S2 accordion + S1 level disc).
const K = require('./kit');
const { S, SENIOR_1000, value } = require('./data');
const { hud, tabbar, B, arrow, form, page, ico, illus, lv, prow, sell, flag, hgI, stars, starc, posc } = K;

const SEGCSS = `<style>.dseg{display:flex;background:var(--muted);border-radius:24px;flex:none;padding:0}
.dseg div{flex:1;height:52px;border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:12px;font-weight:600;color:#3D4134;position:relative;line-height:14px}
.dseg div b{font-family:var(--font-display);font-size:19px;line-height:20px;color:var(--navy)}
.dseg div.on{background:var(--navy);color:#C9CEDA}.dseg div.on b{color:#fff}
.dseg i{position:absolute;top:31px;right:8px;width:10px;height:10px;border-radius:5px;font-style:normal;box-shadow:0 0 0 2px var(--muted)}.dseg div.on i{box-shadow:0 0 0 2px var(--navy)}
.lines{display:flex;gap:6px}.lines div{flex:1;border-radius:12px;padding:6px 8px;background:#F6F3E4}.lines b{display:block;font-family:var(--font-display);font-size:22px;line-height:24px}.lines span{font-size:12px;font-weight:700;color:var(--muted-fg)}
.lines .thin{background:#FCE0D7}.lines .thin span{color:var(--destructive)}
.secl{display:flex;justify-content:space-between;align-items:baseline;padding:2px 2px 0}.secl .t{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted-fg)}.secl .r{font-size:13px;font-weight:600;color:var(--muted-fg)}
</style>`;
const dseg = (on, counts, badges = {}) => `<div class="dseg">${['Children', 'Youth', 'Talent', 'Academy', 'Senior'].map((d, i) => `<div class="${i === on ? 'on' : ''}">${d}<b>${counts[i]}</b>${badges[i] ? `<i role="img" aria-label="${badges[i][0]} ready" style="background:${badges[i][1]}"></i>` : ''}</div>`).join('')}</div>`;
const secl = (t, r = '') => `<div class="secl"><span class="t">${t}</span><span class="r">${r}</span></div>`;

// ---------- Senior · 1000 h ----------
function senior1000() {
  const st = S.h1000;
  const P = SENIOR_1000;
  const status = (p) => p.name === 'Paul Schneider' ? '<span class="tag p">Farewell</span>' : p.age >= 33 ? '<span class="tag n">Veteran</span>' : '';
  const rows = P.slice(0, 9).map(p => prow({ ...p, status: status(p) }, sell(value(p)))).join('');
  return page(`${SEGCSS}${hud(st, 'Squad · Div 2', 'SQUAD · SENIOR · 1000 H')}
  <div class="scroll">
    ${dseg(4, [0, 1, 0, 174, 25], { 3: ['174', 'var(--positive)'], 4: ['1', 'var(--c-transition)'] })}
    <div class="card" style="gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><div><div class="ck">Senior squad · auto XI</div><div class="ct">25/25 · strength 105.8</div></div><div class="cb">Div avg 106.8</div></div>
      <div class="lines"><div><span>GK</span><b>3</b></div><div><span>DEF</span><b>9</b></div><div><span>MID</span><b>8</b></div><div class="thin"><span>FWD</span><b>5 <small style="font:700 12px/16px Inter;letter-spacing:.06em;color:var(--destructive)">THIN</small></b></div></div>
      <div class="cb" style="color:#3D4134"><b>One tip:</b> FWD is your thinnest line and Paul Schneider retires after this season. Move up a forward from the transition group.</div>
      <div class="row" style="padding:2px 0"><span class="tag t">Transition 4/6</span><div class="grow rs">4 wait for a slot</div>${arrow}</div>
    </div>
    ${secl('Squad · 25', 'Level ▾ · Select')}
    <div class="card" style="padding:2px 14px;gap:0">${rows}</div>
  </div>
  ${tabbar('squad')}${illus('Positions, ★ and prices illustrative')}`);
}

// ---------- Children · 10 h (S2 accordion, S3 rows) ----------
function children10h() {
  const st = S.h10;
  const ps = [['Gao Ning', 3, 110, 28], ['Olumide Adesina', 3, 109, 30], ['Marcelo Machado', 3, 109, 27], ['Mikkel Andersen', 2, 109, 37], ['Enzo Rocha', 2, 109, 33], ['Diogo Ribeiro', 2, 108, 21], ['Kato Yuki', 2, 104, 19]];
  const teamRow = (l, name, sub, f, open) => `<div class="row"><div style="width:32px;height:32px;border-radius:9px;background:var(--d0);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;flex:none">${l}</div><div class="grow"><div class="rt">${name}</div><div class="rs">${sub}</div></div>${f ? form(f) : ''}<div class="arrow" style="transform:rotate(${open ? 90 : 0}deg)">›</div></div>`;
  return page(`${SEGCSS}${hud(st, 'Squad · Div 15', 'SQUAD · CHILDREN · 10 H')}
  <div class="scroll">
    ${dseg(0, [79, 7, 4, 2, 13])}
    <div class="card dark" style="gap:10px"><div style="display:flex;justify-content:space-between"><div class="ck">Local League · 5v5</div><div class="rs">Round 1 of 10</div></div>
      <div class="ct l">8 teams · 79 players</div>
      <div style="display:flex;gap:8px">${B('flex', 'Train all ×1', 'up to $168')}${B('off flex', 'Move up', 'none ready')}</div></div>
    <div class="card" style="gap:0;padding-top:10px">${secl('Teams', 'Tables ›')}
      ${teamRow('A', 'Frostwick Beacons', 'Div 2 · 5th · 10 players', 'DDD', true)}
      <div style="background:#F6F3E4;border-radius:14px;padding:0 10px;margin:2px 0 6px">
        ${ps.map(([n, l, a, g]) => `<div class="row">${lv(l, 0)}<div class="grow"><div class="rt">${n}</div><div class="meta"><span>${a} apps · ${g} goals</span><span class="tag n" style="height:22px">★ ?</span></div></div><div class="act go"><span>Train</span><small>$3.00</small></div></div>`).join('')}
        <div class="row"><div class="grow rs">+3 more in Frostwick Beacons</div>${arrow}</div></div>
      ${teamRow('B', 'Meadowcross Pioneers', 'Div 3 · 5th · 10 players', 'WWW')}
      ${teamRow('C', 'Yewbank Plovers', 'Div 4 · 4th · 10 players', 'LWW')}
      ${teamRow('D–H', '5 more teams', 'Development League · 49 players', '')}
    </div>
  </div>
  ${tabbar('squad')}${illus('★ hidden until Youth (owner question 9)')}`);
}

// ---------- Academy · 60 teams (needs you + collapsed teams) ----------
function academy60() {
  const st = S.t60;
  const teamRow = (l, name, sub, f, extra = '') => `<div class="row"><div style="width:32px;height:32px;border-radius:9px;background:var(--d3);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;flex:none">${l}</div><div class="grow"><div class="rt">${name}</div><div class="rs">${sub}</div></div>${extra}${f ? form(f) : ''}${arrow}</div>`;
  return page(`${SEGCSS}${hud(st, 'Squad · Div 20', 'SQUAD · ACADEMY · 60 TEAMS')}
  <div class="scroll">
    ${dseg(3, [150, 225, 225, 300, 25], { 3: ['50', 'var(--positive)'] })}
    <div class="card gold" style="gap:6px"><div class="ck" style="color:var(--c-gold-ink)">Needs you · 2</div>
      <div class="row"><div class="grow"><div class="rt">50 players ready to move up</div><div class="rs">Senior has room for 0 · transition group 6</div></div><div class="act gold"><span>Review</span></div></div>
      <div class="row"><div class="grow"><div class="rt">Development League · cooldown</div><div class="rs">Briarwood Kites can challenge in 2 seasons</div></div>${arrow}</div></div>
    <div class="card dark" style="gap:10px"><div style="display:flex;justify-content:space-between"><div class="ck">Academy League · 11v11</div><div class="rs">Round 5 of 10</div></div>
      <div class="ct l">15 teams · 300 players</div>
      <div style="display:flex;gap:8px">${B('flex', 'Train all ×1', 'up to $3000')}${B('goldb flex', 'Move up 50', 'eligible · free')}</div></div>
    <div class="card" style="gap:0;padding-top:10px">${secl('League teams · 3', 'Tables ›')}
      ${teamRow('A', 'Quillmere Ambers', 'Div 8 · 1st · 11 ready', 'WWW')}
      ${teamRow('B', 'Kilnbrook Avocets', 'Div 8 · 1st · 9 ready', 'WWW')}
      ${teamRow('C', 'Hollyquay Wagtails', 'Div 8 · 1st · 8 ready', 'WWW')}</div>
    <div class="card" style="gap:0;padding-top:10px">${secl('Development League · 12 teams', '2W 8D 2L')}
      ${teamRow('D', 'Gorsefield Goldcrests', '3rd of 6 · 20 players', 'W')}
      ${teamRow('E', 'Briarwood Kites', '1st of 6 · 20 players', 'D')}
      <div class="row"><div class="grow"><div class="rt">10 more teams</div><div class="rs">Best: 3rd in its group</div></div>${arrow}</div></div>
  </div>
  ${tabbar('squad')}`);
}

// ---------- Player card (one sheet, S3 + S1 level disc + career dots) ----------
const CARDCSS = `<style>.pc-hero{border-radius:20px;padding:14px 16px;color:var(--chalk);display:flex;flex-direction:column;gap:8px;background:var(--mat-floodlight),var(--mat-navy)}
.pc-hero.talent{background:var(--mat-floodlight),linear-gradient(160deg,#B8336A,#7E1F4A)}.pc-hero.fare{background:var(--mat-floodlight),linear-gradient(160deg,#3A2C5A,#2B2141)}
.pc-top{display:flex;gap:14px;align-items:center}.pc-name{font-size:24px;line-height:28px;font-weight:800}.pc-sub{font-size:13px;color:#DCE1EC;display:flex;gap:6px;align-items:center}
.pc-hero .tag{background:#FFFFFF1F;color:#fff}.pc-hero .tag.y{background:var(--gold);color:var(--navy)}
.stats{display:flex;gap:6px}</style>`;
function cardShell(st, proto, hero, body, actions, tabKey = 'squad') {
  return page(`${CARDCSS}${hud(st, 'Squad', proto)}<div class="scroll" style="opacity:.35"><div class="card" style="height:300px"></div></div>
  <div class="scrim" style="background:#0A122680"></div>
  <div class="sheet" style="top:62px;gap:12px;padding-bottom:30px"><div class="grab"></div>${hero}${body}<div style="flex:1"></div><div style="display:flex;gap:8px">${actions}</div></div>`);
}
const journey = (nodes) => `<div class="journey">${nodes.map(([l, c, fg, name, v, dim]) => `<div class="jn" style="${dim ? 'opacity:.45' : ''}"><i style="background:${c};color:${fg}">${l}</i><b>${name}</b><span class="rs" style="font-size:12px">${v}</span></div>`).join('')}</div>`;
const medal = (c, t, s) => `<div class="medal"><svg width="38" height="44" viewBox="0 0 38 44"><path d="M10 2h7l3 12h-8zM28 2h-7l-3 12h8z" fill="${c}" opacity=".6"/><circle cx="19" cy="27" r="14" fill="${c}"/><circle cx="19" cy="27" r="10" fill="none" stroke="#FFFFFF88" stroke-width="2"/><path d="m19 20 2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z" fill="#fff"/></svg><b>${t}</b><span class="rs wrap" style="font-size:12px;line-height:15px">${s}</span></div>`;
const DN = (i) => [['C', 'var(--d0)', '#14213D', 'Children'], ['Y', 'var(--d1)', '#14213D', 'Youth'], ['T', 'var(--d2)', '#fff', 'Talent'], ['A', 'var(--d3)', '#fff', 'Academy'], ['S', 'var(--navy)', '#fff', 'Senior']][i];

function cardYouth() {
  const hero = `<div class="pc-hero" style="background:var(--mat-floodlight),linear-gradient(160deg,#FF8A3D,#C25A14)"><div class="pc-top">${lv(4, 1, 'big').replace('class="lv big"', 'class="lv big" style="background:#fff;color:#A84A0C"')}<div><div class="pc-name">Wesley de Souza</div><div class="pc-sub">${flag('BR')} Brazil · 10 y · Youth</div><div class="pc-sub" style="margin-top:4px">${posc('MID')} ${stars(4)} <span>potential</span></div></div></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="tag">${'Homegrown'}</span><span class="tag">Youth · ages 9–12</span></div></div>`;
  const body = `<div class="stats"><div class="stat"><div class="k">Age</div><div class="v">10</div><div class="s">Youth 9–12</div></div><div class="stat"><div class="k">Fee</div><div class="v">$3.00</div><div class="s">per min</div></div><div class="stat"><div class="k">Next step</div><div class="v">Lv 6</div><div class="s">free move up</div></div></div>
   <div class="secl" style="display:flex;justify-content:space-between"><span class="ck" style="color:var(--muted-fg)">Journey</span><span class="rs">apps · goals</span></div>
   ${journey([[...DN(0), '40 · 23'], [...DN(1), '7 · 2'], [...DN(2), 'ages 13–15', 1], [...DN(3), 'ages 16–18', 1], [...DN(4), 'ages 19–40', 1]])}
   <div class="cb" style="color:#3D4134">Free move up to Talent at level 6. Plays in the Youth League (8v8) – the best players play automatically.</div>`;
  return cardShell(S.h10, 'PLAYER CARD · YOUTH · 10 H', hero, body, `${B('flex', 'Train ×1', '$2.00 · to level 5')}${B('ghost', 'Release', 'free')}`) + '';
}

function cardPrime() {
  const hero = `<div class="pc-hero"><div class="pc-top">${lv(135, 4, 'big')}<div><div class="pc-name">António Santos</div><div class="pc-sub">${flag('PT')} Portugal · 30 y · Senior</div><div class="pc-sub" style="margin-top:4px">${posc('MID')} ${stars(4)} <span>potential</span></div></div></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="tag">Homegrown</span><span class="tag y">Starting XI</span><span class="tag">12 senior seasons</span></div></div>`;
  const body = `<div class="stats"><div class="stat"><div class="k">Wage</div><div class="v">$4.85</div><div class="s">per min</div></div><div class="stat"><div class="k">Value</div><div class="v">${value({ lv: 135, age: 30 })}</div><div class="s">fixed price</div></div><div class="stat"><div class="k">At club</div><div class="v">25 y</div><div class="s">joined at 5</div></div></div>
   <div><div style="display:flex;justify-content:space-between"><span class="ck" style="color:var(--muted-fg)">Career stage · Prime</span><span class="rs">value eases from 31</span></div>
   <div style="position:relative;height:28px;margin-top:6px"><div style="position:absolute;top:10px;left:0;right:0;height:8px;border-radius:4px;background:linear-gradient(90deg,#9BE5AE 0 24%,#3FA35B 24% 57%,#F4C430 57% 81%,#FFA594 81%)"></div><div style="position:absolute;left:52%;top:0;width:28px;height:28px;border-radius:14px;background:var(--navy);color:#fff;font:700 13px/28px var(--font-display);text-align:center">30</div></div>
   <div style="display:flex;justify-content:space-between" class="rs"><span>Rising 19</span><span>Prime 24–30</span><span>Veteran 33+</span></div></div>
   <div style="display:flex;justify-content:space-between"><span class="ck" style="color:var(--muted-fg)">Journey</span><span class="rs">apps · goals · senior S988–S999</span></div>
   ${journey([[...DN(0), '44 · 9'], [...DN(1), '46 · 12'], [...DN(2), '34 · 8'], [...DN(3), '33 · 10'], [...DN(4), '131 · 22']])}
   <div style="display:flex;gap:4px">${medal('#C99A0E', 'Div 3 champion', 'Season 989')}${medal('#2F5BD3', 'Promoted', 'Div 3 → Div 2')}${medal('#3FA35B', 'Club servant', '12 senior seasons')}</div>`;
  return cardShell(S.h1000, 'PLAYER CARD · PRIME · 1000 H', hero, body, `${B('flex', 'Train ×1', '$105.8K · to Lv 136')}${B('ghost', 'Sell', value({ lv: 135, age: 30 }) + ' · fair value')}`) ;
}

function cardFarewell() {
  const hero = `<div class="pc-hero fare"><div style="display:flex"><span class="tag y">Farewell Season</span></div><div class="pc-top">${lv(160, 4, 'big')}<div><div class="pc-name">Paul Schneider</div><div class="pc-sub">${flag('DE')} Germany · 36 y · Senior</div><div class="pc-sub" style="margin-top:4px">${posc('FWD')} ${stars(4)} <span>potential</span></div></div></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="tag">Homegrown</span><span class="tag">One-club player</span><span class="tag">31 years at Testbridge</span></div></div>`;
  const body = `<div class="stats"><div class="stat"><div class="k">Senior apps</div><div class="v">204</div><div class="s">18 seasons</div></div><div class="stat"><div class="k">Goals</div><div class="v">61</div><div class="s">senior</div></div><div class="stat"><div class="k">Wage</div><div class="v">$7.70</div><div class="s">per min</div></div></div>
   <div class="card plum" style="flex-direction:row;align-items:center;gap:12px;padding:10px 14px"><div style="text-align:center"><div class="num" style="font-size:34px;color:var(--gold);line-height:36px">11</div><div class="kick" style="color:#C9CEDA">matches left</div></div><div class="cb wrap" style="color:#E6E1F2">He plays as long as he makes the XI. At season end: a farewell card in the season review, then Club History › Former Players.</div></div>
   <div style="display:flex;justify-content:space-between"><span class="ck" style="color:var(--muted-fg)">Journey</span><span class="rs">apps · goals · senior S982–S999</span></div>
   ${journey([[...DN(0), '46 · 20'], [...DN(1), '44 · 25'], [...DN(2), '35 · 14'], [...DN(3), '34 · 12'], [...DN(4), '204 · 61']])}
   <div style="display:flex;gap:4px">${medal('#C99A0E', 'Div 3 champion', 'Season 989')}${medal('#3FA35B', 'Club servant', '18 senior seasons')}${medal('#7A5A00', 'One-club legend', 'qualifies at farewell')}</div>`;
  return cardShell(S.h1000, 'PLAYER CARD · FAREWELL SEASON · 1000 H', hero, body, `${B('dark flex', 'Farewell plan ›', 'card at season end')}${B('ghost', 'Sell', value({ lv: 160, age: 36 }))}`);
}

// ---------- Sell: 2 taps + consequences, then Undo ----------
function sellConfirm() {
  const st = S.h1000; const p = SENIOR_1000.find(x => x.name === 'Gonçalo Vieira');
  const rows = SENIOR_1000.slice(18, 24).map(x => prow({ ...x }, sell(value(x)))).join('');
  return page(`${SEGCSS}${hud(st, 'Squad · Div 2', 'SELL · CONFIRM · 1000 H')}
  <div class="scroll"><div class="card" style="padding:2px 14px;gap:0">${rows}</div></div>
  <div class="scrim"></div>
  <div class="sheet"><div class="grab"></div>
    <div style="display:flex;gap:12px;align-items:center">${lv(45)}<div class="grow"><div class="ct l">Sell Gonçalo Vieira?</div><div class="rs">${posc('DEF')} 32 y · Veteran · not homegrown</div></div></div>
    <div class="card" style="padding:4px 14px;gap:0;background:#F6F3E4">
      <div class="row"><div class="grow rt">Club cash</div><div class="rv" style="color:var(--positive)">+${value(p)}</div></div>
      <div class="row"><div class="grow rt">Senior squad</div><div class="rv">25 → 24</div></div>
      <div class="row"><div class="grow rt">Wages</div><div class="rv" style="color:var(--positive)">−$1.78/min</div></div>
      <div class="row"><div class="grow"><div class="rt">His slot goes to</div><div class="rs">1st in transition group · DEF</div></div><div class="rv">He Peng</div></div></div>
    <div class="rs wrap">Fixed price – fair value for level and age. You can undo for 5 seconds.</div>
    <div style="display:flex;gap:8px">${B('ghost flex', 'Keep him')}${B('dark flex', 'Confirm sale', '+' + value(p))}</div>
  </div>
  ${illus('Price illustrative')}`);
}
function sellUndo() {
  const st = { ...S.h1000, cash: '$723.8K' };
  const P = SENIOR_1000.filter(x => x.name !== 'Gonçalo Vieira');
  const rows = P.slice(16, 23).map(x => prow({ ...x, status: x.age >= 33 ? '<span class="tag n">Veteran</span>' : '' }, sell(value(x)))).join('');
  return page(`${SEGCSS}${hud(st, 'Squad · Div 2', 'SELL · UNDO 5 S · 1000 H')}
  <div class="scroll">${dseg(4, [0, 1, 0, 174, 24], { 3: ['174', 'var(--positive)'] })}${secl('Squad · 24', 'Level ▾ · Select')}<div class="card" style="padding:2px 14px;gap:0">${rows}</div></div>
  <div class="toast" style="bottom:104px"><div class="grow"><div class="rt" style="color:#fff">Gonçalo Vieira sold · +$21.9K</div><div class="rs" style="color:#C9CEDA">He Peng moves up from the transition group</div></div><div class="btn goldb sm" style="min-width:96px">Undo 4 s</div></div>
  ${tabbar('squad')}${illus('Price illustrative')}`);
}

// ---------- Transition group 6 x 6 (per-row clock, shown once when deadlines match) ----------
function transition() {
  const st = S.h1000;
  const tr = (n, name, cc, pos, s, l, val, extra = '') => `<div class="row" style="align-items:flex-start;padding:10px 0"><div style="width:36px;text-align:center;flex:none"><div class="num" style="font-size:22px;line-height:24px;color:var(--c-transition)">${n}</div><div style="font-size:12px;color:var(--muted-fg)">in line</div></div>
    <div class="grow"><div class="l1"><span class="rt">${name}</span>${flag(cc)}${K.hgI}</div><div class="meta">${posc(pos)}<span>19 y · Lv ${l}</span>${K.starc(s)}</div>${extra}</div>${sell(val)}</div>`;
  return page(`${SEGCSS}${hud(st, 'Squad · Div 2', 'TRANSITION GROUP · 1000 H')}
  <div class="scroll">
    ${dseg(4, [0, 1, 0, 174, 25], { 3: ['174', 'var(--positive)'], 4: ['1', 'var(--c-transition)'] })}
    <div class="card trans" style="gap:8px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><div class="ck">Transition group</div><div class="num" style="font-size:26px;color:var(--c-transition)">4/6</div></div>
      <div class="cb" style="color:#3B2C6E">Graduates waiting for a Senior slot. Not part of the 25 · no matches · no fee.</div>
      <div style="display:flex;gap:12px;align-items:center;background:#fff;border-radius:14px;padding:10px 12px">
        <svg width="44" height="44" viewBox="0 0 44 44" style="flex:none"><circle cx="22" cy="22" r="18" stroke="#ECE6FA" stroke-width="5" fill="none"/><circle cx="22" cy="22" r="18" stroke="#5B3FA8" stroke-width="5" fill="none" stroke-dasharray="${113 * .5} 113" transform="rotate(-90 22 22)" stroke-linecap="round"/><text x="22" y="27" text-anchor="middle" font-family="Inter" font-weight="800" font-size="14" fill="#5B3FA8">3</text></svg>
        <div class="cb wrap" style="color:#14213D"><b>3 of 6 matchdays left</b> for the 3 who graduated together. When a Senior slot frees up, 1st in line moves up. Anyone still here after 6 matchdays is sold at fair value.</div></div>
      <div style="background:#fff;border-radius:14px;padding:0 12px">
        ${tr(1, 'He Peng', 'CN', 'DEF', 4, 19, '$6.5K')}
        ${tr(2, 'Pablo León Cortés', 'ES', 'FWD', 4, 18, '$5.8K')}
        ${tr(3, 'Marcelo de Souza', 'BR', 'MID', 3, 17, '$5.2K')}
        ${tr(4, 'Murilo da Silva', 'BR', 'GK', 3, 16, '$4.6K', '<div class="rs wrap" style="margin-top:4px;color:var(--c-transition);font-weight:600">Own clock: moved up mid-season · 5 of 6 matchdays left</div>')}
      </div>
      <div class="rs wrap" style="color:#3B2C6E">If you do nothing: auto-sold for the same fair price and listed in Club History › Season Archive.</div>
    </div>
  </div>
  ${tabbar('squad')}${illus('Names real · values illustrative')}`);
}

// ---------- Talent event, toned down: "Academy news" (K-kritik S3.8/K) ----------
function talentNews() {
  const st = S.h1000;
  return page(`${CARDCSS}${hud(st, 'Squad', 'ACADEMY NEWS · RARE TALENT')}<div class="scroll" style="opacity:.35"><div class="card" style="height:300px"></div></div>
  <div class="scrim" style="background:#0A1226B0"></div>
  <div class="sheet" style="top:170px"><div class="grab"></div>
    <div class="ck" style="color:var(--d2);color:var(--c-dept-talent-ink)">Academy news · Season 999</div>
    <div class="title">A rare talent joins Talent</div>
    <div class="pc-hero talent" style="flex-direction:row;align-items:center;gap:14px">${lv(9, 2, 'big').replace('class="lv big"', 'class="lv big" style="background:#fff;color:#A3254F"')}<div><div class="pc-name">Kwame Asante</div><div class="pc-sub">${flag('GH')} Ghana · 14 y · Talent</div><div class="pc-sub" style="margin-top:4px">${posc('FWD')} ${stars(5)} <span>potential</span></div></div></div>
    <div class="cb" style="color:#3D4134;font-size:15px;line-height:21px">Your first 5★ talent since legend <b>Aksel Thorsen</b> arrived in Season 611. Recruitment Office level 9 makes talents like him more likely – level still comes from training.</div>
    <div class="card" style="padding:4px 14px;gap:0;background:#F6F3E4"><div class="row"><div class="grow"><div class="rt">Expected senior debut</div><div class="rs">at 18–19 · around Season 1004</div></div></div><div class="row"><div class="grow"><div class="rt">Shown like this</div><div class="rs wrap">once per club year at most · first 5★ or a new “highest since…”</div></div></div></div>
    <div style="display:flex;gap:8px">${B('ghost flex', 'Later')}${B('flex', 'View player')}</div>
    <div class="rs wrap" style="text-align:center">No odds · no purchase link · no ad · static with Reduce Motion</div>
  </div>${illus('Illustrative player')}`);
}

module.exports = {
  'squad-senior-1000h': senior1000, 'squad-children-10h': children10h, 'squad-academy-60teams': academy60,
  'card-youth-10h': cardYouth, 'card-prime-1000h': cardPrime, 'card-farewell-1000h': cardFarewell,
  'transfer-sell-confirm': sellConfirm, 'transfer-sell-undo': sellUndo, 'transfer-transition-group': transition, 'squad-talent-news': talentNews,
};
