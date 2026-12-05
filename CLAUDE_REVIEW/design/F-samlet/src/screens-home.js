// Home & navigation + first-time experience (ported from S2, re-skinned on the unified kit).
const K = require('./kit');
const { S } = require('./data');
const { hudClub, hud, tabbar, B, dock, arrow, form, windowArt, page, ico, illus, crestSVG, status, coin } = K;

const nextMatch = (kick, title, sub, pct) => `<div class="card dark" style="flex-direction:row;align-items:center;gap:12px">
  <div class="grow" style="display:flex;flex-direction:column;gap:3px"><div class="ck">${kick}</div><div class="ct">${title}</div><div class="rs">${sub}</div></div>
  <div style="text-align:right"><div class="num" style="font-size:32px;line-height:34px;color:var(--mint)">${pct}</div><div class="rs">win chance</div></div>${arrow}</div>`;
const nextStep = (kick, title, body, btn) => `<div class="card gold"><div class="ck" style="color:var(--c-gold-ink)">${kick}</div><div class="ct">${title}</div><div class="cb" style="color:#3D4134">${body}</div>${btn || ''}</div>`;
const shortcuts = (rows) => `<div class="card" style="padding:4px 16px">${rows.map(([t, s, v]) => `<div class="row"><div class="grow"><div class="rt">${t}</div><div class="rs">${s}</div></div>${v ? `<div class="rv" style="color:var(--positive)">${v}</div>` : ''}${arrow}</div>`).join('')}</div>`;

function club10min() {
  const st = S.m10;
  return page(`${hudClub(st, 'CLUB · 10 MIN')}
  <div class="scroll dockpad">
    ${windowArt('map-10min.png', 300, '2 fields · 15 players · 4 coaches', 'Grassroots ground', [['Children', 14], ['Youth', 1]])}
    ${nextStep('Club guide · step 3 of 5', 'Build your Senior stadium', 'League football needs a stadium: one-time $150 game cash. You have $26.57 – about 8 min at +$15.30/min.', `<div style="display:flex;justify-content:flex-end">${B('dark sm', 'Open stadium')}</div>`)}
    <div class="card" style="padding:4px 16px">
      <div class="row"><span class="dot" style="background:var(--d0)"></span><div class="grow"><div class="rt">Children A · Sandhollow Larks</div><div class="rs">3rd in Div 5 · next match in 4:59</div></div>${form('LW')}${arrow}</div>
      <div class="row"><span class="dot" style="background:var(--navy)"></span><div class="grow"><div class="rt">Senior league · 0/11 players</div><div class="rs">Develop players up through the academy</div></div>${arrow}</div>
    </div>
  </div>
  ${dock(B('', 'Train Valdemar Thomsen', '$2.00 · to level 2'), B('', '+ Kit', '$6.00 · room for 5'))}
  ${tabbar('club')}`);
}

function club10h({ banner = false } = {}) {
  const st = S.h10;
  return page(`${hudClub(st, banner ? 'CLUB · MATCH RESULT BANNER' : 'CLUB · 10 H')}
  <div class="scroll dockpad">
    ${windowArt('map-10h.png', 300, '11 fields · 105 players · 21 coaches', 'Full time · 548 attended', [['Children', 79], ['Youth', 7], ['Talent', 4], ['Academy', 2], ['Senior', 13]])}
    ${nextMatch('Next match · Div 15 · Round 3', 'Senior vs Marston Athletic', '6th · crowd 556/580', '74%')}
    ${nextStep('Next step', 'Squad is full (105/105)', 'Raise Coaches, Balls and Kit to 110 to sign more players. Coaches: $648 more · about 7 min.')}
    ${shortcuts([['Finances', 'Income $116 · costs $24.60 per min', '+$91.83'], ['Club History', '16 titles · 18 promotions · 796 matches']])}
  </div>
  ${banner ? `<div class="toast" style="bottom:168px;height:72px;padding:8px 12px;border-radius:18px"><div class="score" style="background:var(--positive);width:52px;height:52px"><b style="font-size:24px">2–1</b><small>WIN</small></div>
     <div class="grow"><div class="kick">Full time · Div 15 · R3</div><div class="rt" style="color:#fff">vs Marston Athletic</div><div class="rs" style="color:#C9CEDA">Yamada 2, Weber · ▲ now 4th</div></div>
     <div style="text-align:right"><div class="num" style="font-size:22px;color:var(--mint)">+$2156</div><div class="rs" style="color:var(--gold);font-weight:700">Details ›</div></div></div>` : ''}
  ${dock(B('', 'Train Noah Weber', '$2.00 · next level'), B('off', '+ Coaches', '$3235 · need $648'))}
  ${tabbar('club')}${banner ? illus('Scorers illustrative · no minutes') : ''}`);
}

function club1000h() {
  const st = S.h1000;
  return page(`${hudClub(st, 'CLUB · 1000 H')}
  <div class="scroll dockpad">
    ${windowArt('map-1000h.png', 300, '20 fields · 200 players · 40 coaches', 'Full time · 7,960 attended', [['Children', 0], ['Youth', 1], ['Talent', 0], ['Academy', 174], ['Senior', 25]])}
    <div class="card dark" style="padding:6px 16px;gap:0">
      <div class="row"><div class="grow"><div class="ck">Next match · Div 2 · Round 2</div><div class="rt">Senior vs Stonehill Wanderers</div><div class="rs">2nd · title race · last: 5–2 W</div></div><div style="text-align:right"><div class="num" style="font-size:32px;color:var(--mint)">44%</div><div class="rs">win chance</div></div></div>
      <div class="row"><span class="dot" style="background:var(--gold)"></span><div class="grow"><div class="rt">Floodlight Cup · quarter-final</div><div class="rs">Round 6 · draw ready · name TBD</div></div><span class="tag y">Cup</span></div>
    </div>
    ${nextStep('Needs you', '174 Academy players ready to move up', 'Senior has 0 free slots. Paul Schneider retires after this season – his Farewell Season has 11 matches left.')}
    ${shortcuts([['Club History', '1,189 titles · 960 promotions · 122,841 matches'], ['Finances', 'Net per minute', '+$2071']])}
  </div>
  ${dock(B('goldb', 'Promote 174', 'ready · free'), B('', 'Train Valdemar Lund', '$5.00'))}
  ${tabbar('club')}${illus('Cup row illustrative')}`);
}

// "Since you left" (REAL numbers: ob-06 / h1, 3 h away, 2 h counted: $51.23 x 120 = $6148)
function sinceYouLeft() {
  const st = S.h1;
  return page(`${hudClub(st, 'SINCE YOU LEFT · 1 H')}
  <div class="scroll dockpad">
    <div class="card gold" style="gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center"><div class="ck" style="color:var(--c-gold-ink)">Since you left · 3 h away</div><span class="tag y">2 h counted</span></div>
      <div style="display:flex;align-items:baseline;gap:8px"><span class="num" style="font-size:44px;line-height:46px;color:var(--positive)">+$6148</span><span style="font-size:17px;color:var(--muted-fg);font-weight:600">net</span></div>
      <div style="display:flex;gap:8px">${[['Income', '$6840', 'var(--positive)'], ['Costs', '$692', 'var(--destructive)'], ['Matches', '0', 'var(--navy)']].map(([l, v, c]) => `<div class="stat" style="background:#FFFBF0;border:1px solid var(--border)"><div class="k">${l}</div><div class="v" style="color:${c}">${v}</div></div>`).join('')}</div>
      <div class="cb" style="color:#3D4134">Offline time counts up to 2 hours, equally for every club. No matches are played while you are away.</div>
      ${B('', 'Continue')}
    </div>
    ${windowArt('map-10min.png', 300, '5 fields · 50 players · 11 coaches', 'Grassroots ground', [['Children', 45], ['Youth', 3], ['Talent', 0], ['Academy', 0], ['Senior', 2]])}
  </div>
  ${dock(B('', 'Train Hwang Jae-min', '$2.00 · next level'), B('', '+ Pitch', '$84.00'))}
  ${tabbar('club')}`);
}

// Business › Training ground (S2.7) – no dock outside Club
const facRow = (n, name, sub, btn) => `<div class="row"><div style="width:44px;height:44px;border-radius:12px;background:var(--navy);color:var(--gold);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex:none">${n}</div><div class="grow"><div class="rt">${name}</div><div class="rs">${sub}</div></div>${btn}</div>`;
const buy = (p, off) => `<div class="btn sm ${off ? 'off' : ''}" style="min-width:92px">${p}</div>`;
function businessTraining() {
  const st = S.h10;
  return page(`${hud(st, 'Business · Div 15', 'BUSINESS · TRAINING GROUND · 10 H')}
  <div class="scroll">
    <div class="seg"><span>Stadium</span><span class="on">Training ground</span><span>Club shop</span></div>
    <div class="card gold">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><div><div class="ck" style="color:var(--destructive)">Bottleneck · squad is full</div><div class="ct">Capacity 105/105</div></div><div class="cb">next: 110</div></div>
      <div>${facRow('21', 'Coaches', '105 → 110 · paid a wage', buy('$3235', 1))}${facRow('105', 'Ball pack', '105 → 110', buy('$1213'))}${facRow('105', 'Kit & equipment', '105 → 110', buy('$1213'))}</div>
      <div class="rs wrap">Coaches: $648 more needed · about 7 min at +$91.83/min</div>
    </div>
    <div class="card" style="padding:4px 16px"><div class="row"><div class="grow"><div class="rt">Money per minute</div><div class="rs">Fees $116 · costs $24.60 · SoMe $1.86</div></div><div class="rv" style="color:var(--positive)">+$91.83</div>${arrow}</div></div>
    <div class="card" style="gap:0"><div class="ck" style="padding-bottom:4px">Facilities</div>
      ${facRow('11', 'Locker room', 'Supports 110 players', buy('$202'))}
      ${facRow('11', 'Training pitch', 'Supports 110 · one pitch on the grounds', buy('$503'))}
      ${facRow('11', 'Clubhouse', 'Supports 110 players', buy('$403'))}
      <div class="row"><div class="grow"><div class="rt">Club offices · 1/11 built</div><div class="rs">Next: HR Office · $35.00</div></div>${arrow}</div>
    </div>
  </div>
  ${tabbar('business')}`);
}

// History tab root (replaces More; settings behind the gear) – 10 h, REAL totals from lg-08
function historyTab10h() {
  const st = S.h10;
  const sec = (ic, title, sub, extra = '') => `<div class="row"><span style="width:40px;flex:none">${K.badge(ic, 40)}</span><div class="grow"><div class="rt">${title}</div><div class="rs">${sub}</div></div>${extra}${arrow}</div>`;
  return page(`${hud(st, 'Club History · founded S1', 'HISTORY TAB · 10 H')}
  <div class="scroll">
    <div class="museum"><div style="display:flex;justify-content:space-between;align-items:center"><div class="kick">Chapter 1 · The Climb</div><div class="gear" style="background:#FFFFFF14">${ico('settings', 22, '#FFF8EC')}</div></div>
      <div style="font-size:22px;line-height:27px;font-weight:800">Div 20 → Div 15 in 8 seasons</div>
      <div style="display:flex;gap:8px">${[['16', 'Titles'], ['18', 'Promotions'], ['796', 'Matches']].map(([v, l]) => `<div class="stat"><div class="v foil">${v}</div><div class="k">${l}</div></div>`).join('')}</div>
      <div class="rs">Latest: Division 5 title · Yewbank Children Plovers</div></div>
    <div class="card" style="padding:4px 16px">
      ${sec('trophy', 'Trophy Room', '5 senior titles · 11 youth titles', '<span class="tag y">16</span>')}
      ${sec('legend', 'Hall of Legends', 'No legends yet · long careers qualify')}
      ${sec('records', 'Club Records', 'Most points in a season: 25 pts')}
      ${sec('history', 'Season Archive', '8 senior seasons')}
      ${sec('fans', 'Former Players', 'Sold, released and retired players')}
    </div>
  </div>
  ${tabbar('history')}`);
}

// ---------------- First-time experience (S2 content, unified kit) ----------------
const COLORS = ['#E4482F', '#14213D', '#F4C430', '#3FA35B', '#4F7CFF', '#8C5CF0', '#FF8A3D', '#2BB3A8'];
function ob1() {
  const sw = (sel) => COLORS.map((c, i) => `<div class="sw" style="width:44px;height:44px;border-radius:22px;background:${c};flex:none;border:${i === sel ? '3px solid var(--navy);box-shadow:0 0 0 2px #fff inset' : '1px solid #0002'}"></div>`).join('');
  return page(`<div style="background:var(--card);height:100%;display:flex;flex-direction:column">${status('FTUE 1 · FOUND YOUR CLUB')}
   <div style="padding:8px 20px 0;display:flex;flex-direction:column;gap:14px;flex:1">
    <div style="font-size:32px;font-weight:800;line-height:38px">Found your club</div>
    <div class="body" style="color:var(--muted-fg);margin-top:-6px">Name it and pick colours. You can change everything later.</div>
    <div style="display:flex;justify-content:center">${crestSVG(S.fresh, 110)}</div>
    <div><div class="ck" style="color:var(--muted-fg)">Club name</div><div class="sw" style="margin-top:6px;height:52px;border-radius:14px;border:2px solid var(--navy);display:flex;align-items:center;padding:0 14px;font-size:17px;font-weight:600;background:#fff">Evergreen FC<span style="margin-left:auto;font-size:13px;color:var(--muted-fg);font-weight:600">Short name: EFC (auto)</span></div></div>
    <div><div class="ck" style="color:var(--muted-fg)">Crest</div><div style="display:flex;gap:12px;margin-top:6px">${['shield', 'round', 'diamond'].map((k, i) => `<div class="sw" style="flex:1;height:64px;border-radius:16px;border:${i === 0 ? '3px solid var(--navy)' : '1px solid var(--border)'};display:flex;align-items:center;justify-content:center;background:#fff">${K.win.crestSVG({ shape: k, primary: '#3FA35B', secondary: '#F4C430', label: 'EFC', size: 44 })}</div>`).join('')}</div></div>
    <div><div class="ck" style="color:var(--muted-fg)">Main colour</div><div style="display:flex;gap:10px;margin-top:6px">${sw(3)}</div></div>
    <div><div class="ck" style="color:var(--muted-fg)">Second colour</div><div style="display:flex;gap:10px;margin-top:6px">${sw(2)}</div></div>
    <div style="margin-top:auto;display:flex;flex-direction:column;gap:6px;padding-bottom:40px">${B('', 'Open the gates').replace('class="btn "', 'class="btn" style="min-height:56px;font-size:17px"')}<div style="height:44px;display:flex;align-items:center;justify-content:center;font-weight:600;color:var(--primary);font-size:15px">Skip · use a ready-made club</div></div>
   </div></div>`, { light: true });
}
const freshWindow = (h, players = 5, coaches = 1) => windowArt('map-fresh.png', h, `1 field · ${players} players · ${coaches} coach${coaches > 1 ? 'es' : ''}`, 'Grassroots ground', [['Children', players]]);
function ob2() {
  return page(`${hudClub(S.fresh, 'FTUE 2 · FIRST TAP')}
  <div class="scroll dockpad">${freshWindow(300)}
   <div class="card" style="padding:4px 16px"><div class="row"><span class="dot" style="background:var(--d0)"></span><div class="grow"><div class="rt">Children A · Saltwhistle Ambers</div><div class="rs">First match in 4:57 · Local League Div 5</div></div>${arrow}</div></div></div>
  <div class="scrim"></div>
  <div class="tip down" style="left:16px;right:60px;bottom:180px;--ax:70px"><b>Welcome to Evergreen FC</b>Train your players: higher levels win more matches. Tap to train Nathan.</div>
  <div class="lift">${dock(B('', 'Train Nathan André', '$2.00 · to level 2'), B('', '+ Coaches', '$8.00 · room for 5'))}</div>
  ${tabbar('club')}`);
}
function ob4() {
  return page(`${hudClub({ ...S.fresh, cash: '$13.95', mdTime: '3:10' }, 'FTUE 3 · YOUR GROUNDS')}
  <div class="scroll dockpad">${freshWindow(340, 6, 2)}
   <div class="card" style="padding:4px 16px"><div class="row"><span class="dot" style="background:var(--d0)"></span><div class="grow"><div class="rt">Children A · Saltwhistle Ambers</div><div class="rs">First match in 3:10 · 6 players</div></div>${arrow}</div></div></div>
  <div class="tip up" style="left:40px;right:16px;top:318px;--ax:210px"><b>This is your club</b>Every coach, pitch and building you buy appears here. Tap one to upgrade it.</div>
  ${dock(B('', 'Sign a player', '$2.00 · 6/10'), B('', 'Train Nathan André', '$3.00 · to level 3'))}
  ${tabbar('club')}`);
}
function ob5() {
  return page(`${hudClub({ ...S.fresh, cash: '$31.40', mdTime: '4:59', md: '2' }, 'FTUE 4 · FIRST MATCHDAY')}
  <div class="scroll dockpad">${freshWindow(300, 8, 2)}
   <div class="card" style="padding:4px 16px"><div class="row"><span class="dot" style="background:var(--d0)"></span><div class="grow"><div class="rt">Children A · Saltwhistle Ambers</div><div class="rs">2nd in Div 5 · next: Mistlebrook Rovers U9</div></div>${form('W')}${arrow}</div></div></div>
  <div class="toast" style="bottom:168px;height:72px;padding:8px 12px"><div class="score" style="background:var(--positive);width:52px;height:52px"><b style="font-size:24px">1–0</b><small>WIN</small></div><div class="grow"><div class="kick">Matchday 1 · club first</div><div class="rt" style="color:#fff">First win! vs Emberton U9</div></div><div class="rs" style="color:var(--gold);font-weight:700">Results ›</div></div>
  ${dock(B('', 'Sign a player', '$2.00 · 8/10'), B('', 'Train Nathan André', '$3.00'))}
  ${tabbar('club')}${illus('Result illustrative')}`);
}
function ob6() {
  const stp = (s, t, d) => `<div class="row" style="min-height:48px"><div style="width:28px;height:28px;border-radius:14px;flex:none;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;background:${s === 'done' ? 'var(--turf)' : s === 'now' ? 'var(--gold)' : 'var(--muted)'};color:${s === 'done' ? '#fff' : 'var(--navy)'}">${s === 'done' ? '✓' : t}</div><div class="grow"><div class="rt" style="${s === 'done' ? 'color:var(--muted-fg);text-decoration:line-through' : ''}">${d[0]}</div>${s === 'now' ? `<div class="rs wrap">${d[1]}</div>` : ''}</div></div>`;
  return page(`${hudClub({ ...S.fresh, cash: '$34.10', mdTime: '4:40', md: '3' }, 'FTUE 5 · THE LONG GOAL')}
  <div class="scroll dockpad">
   <div class="card gold" style="gap:2px"><div style="display:flex;justify-content:space-between"><div class="ck" style="color:var(--c-gold-ink)">Club guide · The long climb</div><div class="cb" style="font-weight:700;color:var(--navy)">2/5</div></div><div class="ct" style="margin-bottom:4px">Road to league football</div>
    ${stp('done', 1, ['Training ground fits your squad'])}${stp('done', 2, ['Train your first player'])}
    ${stp('now', 3, ['Build your Senior stadium', '$150 game cash · about 26 min at +$4.45/min'])}
    ${stp('', 4, ['Build a Senior squad of 11'])}${stp('', 5, ['Watch your first league result'])}</div>
   ${freshWindow(240, 8, 2)}</div>
  ${dock(B('', 'Sign a player', '$2.00 · 8/10'), B('', 'Train Nathan André', '$3.00 · to level 3'))}
  ${tabbar('club')}`);
}

module.exports = {
  'home-club-10min': club10min, 'home-club-10h': () => club10h(), 'home-club-1000h': club1000h, 'home-since-you-left': sinceYouLeft,
  'home-business-training-10h': businessTraining, 'home-history-tab-10h': historyTab10h, 'match-banner-club-10h': () => club10h({ banner: true }),
  'ftue-1-found-club': ob1, 'ftue-2-first-tap': ob2, 'ftue-3-grounds': ob4, 'ftue-4-first-matchday': ob5, 'ftue-5-long-goal': ob6,
};
