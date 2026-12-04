// S2 prototype screens. Data copied from the 1.2.0 baseline renders (00-baseline/screens + full)
// and fixtures (testtools/fixtures). Where a launch feature does not exist in 1.2.0 (cup, season
// goals, Club History), the text is marked "illustrative" in the README.
const K = require('./kit');
const { hud, hudCompact, tabbar, windowArt, page, icon, crest, status } = K;

const TBR10 = { c1: '#7A2E8E', c2: '#F4C430', short: 'TBR', club: 'Testbridge Rovers' };   // mid-10h
const TBR1K = { c1: '#B3261E', c2: '#FFFFFF', short: 'TBR', club: 'Testbridge Rovers' };   // late-1000h
const TBRE = { c1: '#2E5EAA', c2: '#FFFFFF', short: 'TBR', club: 'Testbridge Rovers' };    // early-10min
const TBR60 = { c1: '#1B7A43', c2: '#F4C430', short: 'TBR', club: 'Testbridge Rovers' };   // teams-60
const EFC = { c1: '#1B7A43', c2: '#F4C430', short: 'EFC', club: 'Evergreen FC' };          // fresh

const dock = (p, s) => `<div class="dock">${p}${s || ''}</div>`;
const B = (cls, t, sub) => `<div class="btn ${cls}"><span class="bt">${t}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
const arrow = '<div class="arrow">›</div>';
const form = (f) => `<span style="display:inline-flex;gap:3px">${f.split('').map(x => `<span class="wdl ${x}">${x}</span>`).join('')}</span>`;
const goalRow = (bar, title, sub, tag, pct) => `<div style="display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--border)">
  <div style="width:4px;border-radius:2px;background:${bar};flex:none"></div><div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px">
  <div style="display:flex;gap:8px;align-items:flex-start"><div class="rt" style="flex:1;white-space:normal">${title}</div>${tag}</div>
  <div class="rs" style="white-space:normal">${sub}</div><div class="bar"><i style="width:${pct}%;background:${bar}"></i></div></div></div>`;

// ---------------------------------------------------------------- Club tab
function club10h() {
  return page(`${hud({ ...TBR10, proto: 'CLUB · 10 H', kicker: 'Division 15 · Season 13', cash: '$2587', net: '+$91.83', mdLabel: 'MATCHDAY 121', mdTime: '4:58', mdFrac: .02 })}
  <div class="scroll">
    ${windowArt('map-10h.png', 286, '11 fields · 105 players · 21 coaches', 'Full time · 548 attended', [['Children', 79], ['Youth', 7], ['Talent', 4], ['Academy', 2], ['Senior', 13]])}
    <div class="card dark" style="flex-direction:row;align-items:center;gap:12px">
      <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px"><div class="ck">Next match · Div 15 · Round 3</div>
      <div class="ct">Senior vs Marston Athletic</div><div class="rs">6th · 1 pt from 2 · crowd 556/580</div></div>
      <div style="text-align:right"><div class="num" style="font-size:30px;color:var(--mint)">74%</div><div class="rs">win chance</div></div>${arrow}</div>
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><div><div class="ck">This season · S13</div><div class="ct">Season goals</div></div><div class="cb">1 of 3 on track</div></div>
      ${goalRow('var(--navy)', 'Finish 1st to reach Division 14', '6th · 1 pt from 2 matches · 8 left', '<span class="tag y">Chase</span>', 15)}
      ${goalRow('var(--d0)', 'Frostwick Beacons: win Division 2', 'Children A · 5th · 9 matches left', '<span class="tag n">Open</span>', 10)}
      ${goalRow('var(--d1)', 'Beat the Local League points record', 'Meadowcross Children Pioneers 25 pts', '<span class="tag g">On track</span>', 60)}
    </div>
    <div class="card" style="padding:4px 16px">
      <div class="row"><div class="grow"><div class="rt">Finances</div><div class="rs">Income $116 · costs $24.60 per min</div></div><div class="rv" style="color:var(--positive)">+$91.83</div>${arrow}</div>
      <div class="row"><div class="grow"><div class="rt">Club History</div><div class="rs">16 titles · 18 promotions · 796 matches</div></div>${arrow}</div>
    </div>
  </div>
  ${dock(B('p', 'Train Noah Weber', '$2.00 · next level'), B('s off', '+ Coaches', '$3235 · need $648'))}
  ${tabbar('club')}`);
}

function club10min() {
  return page(`${hud({ ...TBRE, proto: 'CLUB · 10 MIN', kicker: 'Season 1 · Senior locked', cash: '$27.01', net: '+$15.30', mdLabel: 'MATCHDAY 3', mdTime: '4:57', mdFrac: .02 })}
  <div class="scroll">
    ${windowArt('map-10min.png', 236, '2 fields · 15 players · 4 coaches', 'Grassroots ground', [['Children', 14], ['Youth', 1], ['Talent', 0], ['Academy', 0], ['Senior', 0]])}
    <div class="card gold">
      <div style="display:flex;justify-content:space-between;align-items:center"><div class="ck">Club guide · step 3 of 5</div>
      <div style="display:flex;gap:4px">${[1, 1, 0, 0, 0].map((d, i) => `<i style="display:block;width:22px;height:6px;border-radius:3px;background:${d ? 'var(--turf)' : i === 2 ? 'var(--gold)' : 'var(--muted)'}"></i>`).join('')}</div></div>
      <div class="ct">Build your Senior stadium</div>
      <div class="cb" style="color:#3D4134">League football needs a stadium. One-time cost $150 game cash; stands come later.</div>
      <div style="display:flex;gap:8px;align-items:center"><div style="flex:1;white-space:normal" class="rs">You have $27.01 · ready in about 8 min</div>${B('dark sm', 'Open stadium')}</div>
    </div>
    <div class="card" style="padding:4px 16px">
      <div class="row"><span class="dot" style="background:var(--d0)"></span><div class="grow"><div class="rt">Children A · Sandhollow Larks</div><div class="rs">Matchday 3 in 4:57 · 3rd in Div 5</div></div>${form('LW')}${arrow}</div>
      <div class="row"><span class="dot" style="background:var(--navy)"></span><div class="grow"><div class="rt">Senior league · 0/11 players</div><div class="rs">Develop players up through the academy</div></div>${arrow}</div>
    </div>
  </div>
  ${dock(B('p', 'Train Valdemar Thomsen', '$2.00 · to level 2'), B('s', '+ Kit', '$6.00 · room for 5'))}
  ${tabbar('club')}`);
}

function club1000h() {
  return page(`${hud({ ...TBR1K, proto: 'CLUB · 1000 H', kicker: 'Division 2 · Season 1201', cash: '$701.9K', net: '+$2071', mdLabel: 'MATCHDAY 12001', mdTime: '4:58', mdFrac: .02 })}
  <div class="scroll">
    ${windowArt('map-1000h.png', 270, '20 fields · 200 players · 40 coaches', 'Full time · 7,960 attended', [['Children', 0], ['Youth', 1], ['Talent', 0], ['Academy', 174], ['Senior', 25]])}
    <div class="card dark" style="padding:6px 16px;gap:0">
      <div class="row" style="border-color:#FFFFFF18"><div class="grow"><div class="ck">Next match · Div 2 · Round 2</div><div class="rt">Senior vs Stonehill Wanderers</div><div class="rs">2nd · title race · last: 5–2 W</div></div><div style="text-align:right"><div class="num" style="font-size:30px;color:var(--mint)">44%</div><div class="rs">win chance</div></div></div>
      <div class="row" style="border-color:#FFFFFF18"><span class="dot" style="background:var(--gold)"></span><div class="grow"><div class="rt">Senior Cup · quarter-final</div><div class="rs">Matchday 12003 · draw ready</div></div><span class="tag y">Cup</span></div>
    </div>
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><div><div class="ck">This season · S1201</div><div class="ct">Season goals</div></div><div class="cb">2 of 3 on track</div></div>
      ${goalRow('var(--navy)', 'Finish 1st to reach Division 1', '2nd · 1 pt behind · 10 left', '<span class="tag y">Close</span>', 40)}
      ${goalRow('var(--gold)', 'Reach the Senior Cup semi-final', 'Quarter-final on matchday 12003', '<span class="tag g">On track</span>', 70)}
    </div>
    <div class="card" style="padding:4px 16px">
      <div class="row"><div class="grow"><div class="rt">Club History</div><div class="rs">1189 titles · 960 promotions · 122,841 matches</div></div>${arrow}</div>
      <div class="row"><div class="grow"><div class="rt">Finances</div><div class="rs">Net per minute</div></div><div class="rv" style="color:var(--positive)">+$2071</div>${arrow}</div>
    </div>
  </div>
  ${dock(B('p goldb', 'Promote 174', 'ready · free'), B('s', 'Train Valdemar Lund', '$5.00'))}
  ${tabbar('club')}`);
}

// "Since you left" (data: baseline ob-06, h1 club, 3 h away). Replaces the Welcome back card + offline note.
function clubWelcome() {
  return page(`${hud({ ...TBRE, proto: 'SINCE YOU LEFT', kicker: 'Division 20 · Season 2', cash: '$6201', net: '+$51.23', mdLabel: 'MATCHDAY 13', mdTime: '4:58', mdFrac: .02 })}
  <div class="scroll">
    <div class="card gold" style="gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center"><div class="ck">Since you left · 3 h away</div><span class="tag y">2 h counted</span></div>
      <div style="font-size:28px;font-weight:700;line-height:34px"><span class="num" style="font-size:40px;color:var(--positive)">+$6148</span> <span style="font-size:17px;color:var(--muted-fg);font-weight:600">net</span></div>
      <div style="display:flex;gap:8px">
        ${[['Income', '$6840', 'var(--positive)'], ['Costs', '$692', 'var(--destructive)'], ['New players', '0', 'var(--navy)']].map(([l, v, c]) => `<div style="flex:1;background:#FFFBF0;border:1px solid var(--border);border-radius:12px;padding:8px 10px"><div class="rs">${l}</div><div class="num" style="font-size:24px;color:${c}">${v}</div></div>`).join('')}
      </div>
      <div class="cb" style="color:#3D4134">Offline time counts up to 2 hours, the same for every club. No matches are played while you are away.</div>
      <div style="display:flex;gap:8px">${B('p', 'Continue').replace('class="btn p"', 'class="btn" style="flex:1"')}</div>
      <div class="rs" style="text-align:center">Time checked with the server · <u>details</u></div>
    </div>
    ${windowArt('map-10min.png', 250, '5 fields · 50 players · 11 coaches', 'Grassroots ground', [['Children', 45], ['Youth', 3], ['Talent', 0], ['Academy', 0], ['Senior', 2]])}
  </div>
  ${dock(B('p', 'Train Hwang Jae-min', '$2.00 · next level'), B('s', '+ Pitch', '$84.00'))}
  ${tabbar('club')}`);
}

// ---------------------------------------------------------------- Business
const facRow = (n, name, sub, btn) => `<div class="row"><div style="width:44px;height:44px;border-radius:12px;background:var(--navy);color:var(--gold);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex:none">${n}</div><div class="grow"><div class="rt">${name}</div><div class="rs">${sub}</div></div>${btn}</div>`;
const buy = (p, off) => `<div class="btn sm ${off ? 'off' : ''}" style="min-width:92px">${p}</div>`;

function businessTraining() {
  return page(`${hudCompact({ ...TBR10, proto: 'BUSINESS · TRAINING GROUND', section: 'Business', cash: '$2588', mdTime: '4:58' })}
  <div class="scroll">
    <div class="seg"><span>Stadium</span><span class="on">Training ground</span><span>Shop</span></div>
    <div class="card gold">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><div><div class="ck" style="color:var(--destructive)">Squad is full</div><div class="ct">Capacity 105/105</div></div><div class="cb">next: 110</div></div>
      <div class="cb" style="color:#3D4134">Coaches, Balls and Kit are all at 105. Raise all three to fit more players.</div>
      <div>${facRow('21', 'Coaches', '105 → 110 · paid a wage', buy('$3235', 1))}${facRow('105', 'Ball pack', '105 → 110', buy('$1213'))}${facRow('105', 'Kit & equipment', '105 → 110', buy('$1213'))}</div>
      <div class="rs" style="white-space:normal">Coaches: $648 more needed · about 7 min at +$91.83/min</div>
    </div>
    <div class="card" style="padding:4px 16px"><div class="row"><div class="grow"><div class="rt">Money per minute</div><div class="rs">Fees $116 · costs $24.60 · SoMe $1.86</div></div><div class="rv" style="color:var(--positive)">+$91.83</div>${arrow}</div></div>
    <div class="card" style="gap:0"><div class="ck" style="padding-bottom:4px">Facilities</div>
      ${facRow('11', 'Locker room', 'Supports 110 players', buy('$202'))}
      ${facRow('11', 'Training pitch', 'Supports 110 · one pitch on the grounds', buy('$503'))}
      ${facRow('11', 'Clubhouse', 'Supports 110 players', buy('$403'))}
      ${facRow('2', 'SoMe center', '$1.86/min · +$0.93 per level', buy('$61.00'))}
      <div class="rs" style="padding-top:6px">Tap a row for details and “Let one go”.</div>
    </div>
    <div class="card" style="gap:0"><div style="display:flex;justify-content:space-between;padding-bottom:4px"><div class="ck">Club offices · one-time builds</div><div class="cb" style="font-weight:700;color:var(--navy)">1/11</div></div>
      ${facRow('HR', 'Next: HR Office', 'Youth · $35.00', buy('$35.00'))}
      <div class="row"><div class="grow"><div class="rt">All offices</div><div class="rs">Recruitment Office owned · 9 to build</div></div>${arrow}</div>
    </div>
  </div>
  ${tabbar('business')}`);
}

function businessStadium() {
  const stand = (n, l, p) => `<div style="flex:1;min-width:0;background:#F6F3E4;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:6px"><div class="rt">${n}</div><div class="rs">Level ${l} · +60 seats</div>${buy(p)}</div>`;
  return page(`${hudCompact({ ...TBR10, proto: 'BUSINESS · STADIUM', section: 'Business', cash: '$2586', mdTime: '4:59' })}
  <div class="scroll">
    <div class="seg"><span class="on">Stadium</span><span>Training ground</span><span>Shop</span></div>
    <div class="card dark"><div class="ck">Next matchday forecast</div>
      <div style="display:flex;align-items:baseline;gap:8px"><span class="num" style="font-size:44px">556</span><span class="rs">/ 580 seats</span><span style="margin-left:auto" class="rs">Fans 928 · Happy 100%</span></div>
      <div class="bar"><i style="width:96%"></i></div><div class="rs">Everything runs smoothly. Happy fans bring friends.</div></div>
    <div style="display:flex;gap:10px">
      <div class="card" style="flex:1;background:#E8F4EA;border-color:#B9DCC2"><div class="ck">Campaign</div><div class="rt">Fill the ground</div><div class="rs" style="white-space:normal">+40% crowd next match</div>${B('sm', 'Book', '$45.00')}</div>
      <div class="card" style="flex:1;background:#FFF5D6;border-color:var(--gold)"><div class="ck" style="color:#7A5A00">Sponsor</div><div class="rt">Bonus ready</div><div class="rs" style="white-space:normal">$500–$1000, capped</div>${B('sm goldb', 'Collect')}</div>
    </div>
    <div class="card"><div style="display:flex;justify-content:space-between"><div class="ct">The four stands</div><div class="rv" style="color:var(--positive)">580 seats</div></div>
      <div style="display:flex;gap:8px">${stand('North End', 3, '$74.00')}${stand('South End', 2, '$55.00')}</div>
      <div style="display:flex;gap:8px">${stand('East Stand', 2, '$55.00')}${stand('Main Stand', 2, '$55.00')}</div></div>
    <div class="card" style="gap:0"><div class="ck" style="padding-bottom:4px">Fan comfort</div>
      ${facRow('4', 'Toilets', 'Covered · 150 fans each', buy('$50.00'))}
      ${facRow('4', 'Food stalls', 'Covered · 150 fans each', buy('$67.00'))}
      ${facRow('5', 'Parking', '<span style="color:#7A5A00">99% of need</span> · +40 spaces', buy('$54.00'))}
      ${facRow('3', 'Stewards', 'Covered · wage $0.30/min', buy('$45.00'))}</div>
    <div class="card" style="gap:0"><div class="ck" style="padding-bottom:4px">Money makers</div>
      ${facRow('0', 'VIP boxes', '+10 seats at 8× price · needs stand Lv 4', buy('$150', 1))}
      ${facRow('2', 'Fan shop', '150 fans each · 100 of each item', buy('$110'))}
      ${facRow('3', 'Marketing center', '$5.57/min in total', buy('$173'))}</div>
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><div><div class="ck">Matchday stock</div><div class="ct">Stalls and shop</div></div><div class="cb">~556 fans</div></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="tag r">Water 73/400</span><span class="tag r">Soda 97/400</span><span class="tag y">Beer 124/400</span><span class="tag g">6 items OK</span></div>
      ${B('', 'Refill what cash allows', '341 items · $2532 of $10.5K')}
      <div class="row"><div class="grow"><div class="rt">Manage stock</div><div class="rs">8 items · buy ×10 / ×100 / ×500</div></div>${arrow}</div></div>
  </div>
  ${tabbar('business')}`);
}

// ---------------------------------------------------------------- Squad (scroll pattern: team rows, one open at a time)
const teamRow = (letter, name, sub, f, open, dept = 'var(--d0)') => `<div class="row"><div style="width:30px;height:30px;border-radius:8px;background:${dept};color:${dept === 'var(--d3)' ? '#fff' : 'var(--navy)'};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;flex:none">${letter}</div><div class="grow"><div class="rt">${name}</div><div class="rs">${sub}</div></div>${f ? form(f) : ''}<div class="arrow" style="transform:rotate(${open ? 90 : 0}deg)">›</div></div>`;
const pRow = (lv, name, sub, right, col = 'var(--d0)') => `<div class="row" style="min-height:52px;padding:4px 0"><div style="width:32px;height:32px;border-radius:16px;background:${col};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;color:${col === 'var(--d3)' ? '#fff' : 'var(--navy)'};flex:none">${lv}</div><div class="grow"><div class="rt">${name}</div><div class="rs">${sub}</div></div>${right}</div>`;

function squadChildren() {
  const ps = [['Gao Ning', 110, 28], ['Olumide Adesina', 109, 30], ['Marcelo Machado', 109, 27], ['Mikkel Andersen', 109, 37], ['Enzo Rocha', 109, 33], ['Diogo Ribeiro', 108, 21], ['Kato Yuki', 104, 19], ['Jonas Hofmann', 96, 14], ['Stanley Edwards', 71, 9], ['Felipe Rodríguez Medina', 40, 6]];
  return page(`${hudCompact({ ...TBR10, proto: 'SQUAD · CHILDREN · 10 H', section: 'Squad', cash: '$2586', mdTime: '4:59' })}
  <div class="scroll">
    <div class="seg"><span class="on">Children</span><span>Youth</span><span>Talent</span><span>Academy</span><span>Senior</span></div>
    <div class="card dark"><div style="display:flex;justify-content:space-between"><div class="ck">Local League · 5v5 · S13</div><div class="rs">Round 1/10</div></div>
      <div class="ct" style="font-size:20px">8 teams · 79 players</div>
      <div style="display:flex;gap:8px">${B('', 'Train all ×1', 'up to $168').replace('class="btn "', 'class="btn" style="flex:1"')}${B('off', 'Promote', 'none ready').replace('class="btn off"', 'class="btn off" style="flex:1"')}</div>
      <div class="seg" style="background:#FFF8EC1A"><span class="on" style="background:var(--chalk);color:var(--navy)">×1</span><span style="color:#C9CEDA">×5</span><span style="color:#C9CEDA">×10</span><span style="color:#C9CEDA">Max</span></div></div>
    <div class="card" style="gap:0;padding-top:10px"><div style="display:flex;justify-content:space-between"><div class="ck">Teams</div><div class="rs">Tables ›</div></div>
      ${teamRow('A', 'Frostwick Beacons', 'Div 2 · 5th · 10 players', 'DDD', true)}
      <div style="background:#F6F3E4;border-radius:14px;padding:0 12px;margin:2px 0 6px">
        ${ps.map(([n, a, g]) => pRow(2, n, `${a} apps · ${g} goals · next level $3.00`, '<div class="btn sm" style="min-width:64px">Train</div>')).join('')}</div>
      ${teamRow('B', 'Meadowcross Pioneers', 'Div 3 · 5th · 10 players', 'WWW')}
      ${teamRow('C', 'Yewbank Plovers', 'Div 4 · 4th · 10 players', 'LWW')}
      ${teamRow('D', 'Development League', '5 teams · 49 players · 1W 2D 2L', '', false, 'var(--muted)')}
    </div>
    <div class="card" style="padding:4px 16px"><div class="row"><div class="grow"><div class="rt">Ladder playoff</div><div class="rs">Yewbank Children Plovers took the ladder place (S11)</div></div>${arrow}</div></div>
  </div>
  ${tabbar('squad')}`);
}

function squadAcademy60({ open = false } = {}) {
  const ps = ['EXA', 'KXA', 'QXA', 'WXA', 'CYA', 'IYA', 'OYA', 'UYA', 'AZA', 'GZA', 'MZA', 'SZA', 'YZA', 'EAB', 'KAB', 'QAB', 'WAB', 'CBB', 'IBB', 'OBB'];
  const goals = [16, 13, 9, 9, 13, 12, 14, 13, 12, 12, 9, 15, 11, 8, 7, 6, 5, 4, 3, 2];
  const dev = ['Gorsefield Academy Goldcrests', 'Briarwood Academy Kites', 'Starlingford Wagtails', 'Harbourside Pioneers'];
  return page(`${hudCompact({ ...TBR60, proto: 'SQUAD · ACADEMY · 60 TEAMS', section: 'Squad', cash: '$2.50M', mdTime: '4:58' })}
  <div class="scroll">
    <div class="seg"><span>Children</span><span>Youth</span><span>Talent</span><span class="on">Academy</span><span>Senior</span></div>
    <div class="card dark"><div style="display:flex;justify-content:space-between"><div class="ck">Academy League · 11v11 · S3</div><div class="rs">Round 5/10</div></div>
      <div class="ct" style="font-size:20px">15 teams · 300 players</div>
      <div class="rs">Top scorer: Player GZA · 5 goals in 4 matches</div>
      <div style="display:flex;gap:8px">${B('', 'Train all ×1', 'up to $3000').replace('class="btn "', 'class="btn" style="flex:1"')}${B('goldb', 'Promote 50', 'eligible · free').replace('class="btn goldb"', 'class="btn goldb" style="flex:1"')}</div></div>
    <div class="card" style="gap:0;padding-top:10px"><div style="display:flex;justify-content:space-between"><div class="ck">League teams</div><div class="rs">Tables ›</div></div>
      ${teamRow('A', 'Quillmere Ambers', 'Div 8 · 1st · 20 players · 11 ready', 'WWW', open, 'var(--d3)')}
      ${open ? `<div style="background:#F6F3E4;border-radius:14px;padding:0 12px;margin:2px 0 6px">${ps.map((p, i) => pRow(15, 'Player ' + p, `${i < 11 ? 'starter' : 'bench'} · 24 apps · ${goals[i]} goals`, i < 11 ? '<span class="tag g">Ready</span>' : '<div class="btn sm" style="min-width:64px">Train</div>', 'var(--d3)')).join('')}</div>` : ''}
      ${teamRow('B', 'Kilnbrook Avocets', 'Div 8 · 1st · 20 players', 'WWW', false, 'var(--d3)')}
      ${teamRow('C', 'Hollyquay Wagtails', 'Div 8 · 1st · 20 players', 'WWW', false, 'var(--d3)')}
    </div>
    <div class="card" style="gap:0;padding-top:10px"><div style="display:flex;justify-content:space-between"><div class="ck">Development League</div><div class="rs">12 teams · 2W 8D 2L</div></div>
      ${dev.map((d, i) => teamRow(String.fromCharCode(68 + i), d, ['3rd of 6 · can challenge in 2 seasons', '1st of 6', '5th of 6', '5th of 6'][i] + ' · 20 players', ['W', 'D', 'D', 'L'][i], false, 'var(--muted)')).join('')}
      <div class="row"><div class="grow"><div class="rt">8 more teams</div><div class="rs">Best: 3rd in its group</div></div>${arrow}</div>
    </div>
    <div class="card" style="padding:4px 16px"><div class="row"><div class="grow"><div class="rt">Ladder playoff</div><div class="rs">Hollyquay Wagtails beat Briarwood Kites 1–0 (S2)</div></div>${arrow}</div></div>
  </div>
  ${tabbar('squad')}`);
}

// ---------------------------------------------------------------- History tab (replaces More)
function historyTab() {
  const sec = (title, sub, extra = '') => `<div class="row"><div class="grow"><div class="rt">${title}</div><div class="rs">${sub}</div></div>${extra}${arrow}</div>`;
  return page(`<div class="hud" style="padding-bottom:16px">${status('HISTORY TAB · 10 H')}
    <div class="hud-top">${crest(TBR10.c1, TBR10.c2, 'TBR')}<div class="hud-id"><div class="kick">Club History · founded S1</div><div class="club">Testbridge Rovers</div></div><div style="width:44px;height:44px;border-radius:22px;background:var(--navy-soft);display:flex;align-items:center;justify-content:center">${icon.gear}</div></div>
    <div style="display:flex;gap:8px;padding:12px 16px 0">${[['16', 'Titles'], ['18', 'Promotions'], ['796', 'Matches']].map(([v, l]) => `<div style="flex:1;background:var(--navy-soft);border-radius:14px;padding:8px 10px;color:var(--chalk)"><div class="num" style="font-size:30px;color:var(--gold)">${v}</div><div class="kick" style="color:#C9CEDA">${l}</div></div>`).join('')}</div></div>
  <div class="scroll">
    <div class="card gold" style="flex-direction:row;align-items:center;gap:12px"><svg width="40" height="40" viewBox="0 0 26 26" fill="#F4C430" stroke="#14213D" stroke-width="1.6" stroke-linejoin="round"><path d="M8 4h10v6a5 5 0 0 1-10 0z"/><path d="M8 6H4.5c0 3 1.5 5 4 5.2M18 6h3.5c0 3-1.5 5-4 5.2" fill="none"/><path d="M13 15v4M9 22h8M10.5 19h5" fill="none"/></svg><div style="flex:1"><div class="ck">Latest</div><div class="rt" style="white-space:normal">Division 5 title · Yewbank Children Plovers</div><div class="rs">Season 12</div></div></div>
    <div class="card" style="padding:4px 16px">
      ${sec('Trophy Room', '16 titles · 18 promotions', '<span class="tag y">16</span>')}
      ${sec('Hall of Legends', 'No legends yet · long careers qualify')}
      ${sec('Club Records', 'Most points in a season: 25 pts')}
      ${sec('Season Archive', '13 seasons · Senior from S8')}
      ${sec('Former Players', 'Released, sold and retired players')}
      ${sec('Milestones', '11 of 13 claimed · next: Halfway up', '<span class="tag g">$2000</span>')}
    </div>
    <div class="card" style="padding:4px 16px">
      ${sec('Club identity', 'Testbridge Rovers (TBR) · shield crest')}
      ${sec('Settings', 'Sound, haptics, privacy, reset club')}
    </div>
  </div>
  ${tabbar('history')}`);
}

// ---------------------------------------------------------------- Onboarding storyboard frames (fresh club)
const COLORS = ['#E4482F', '#14213D', '#F4C430', '#3FA35B', '#4F7CFF', '#8C5CF0', '#FF8A3D', '#2BB3A8', '#FFFBF0', '#1B1B1F'];
function ob1() {
  const sw = (sel) => COLORS.map((c, i) => `<div class="sw" style="width:44px;height:44px;border-radius:22px;background:${c};flex:none;border:${i === sel ? '3px solid var(--navy);box-shadow:0 0 0 2px #fff inset' : '1px solid #0002'}"></div>`).join('');
  return page(`<div style="background:var(--card);height:100%;display:flex;flex-direction:column">${status('ONBOARDING 1 · FOUND YOUR CLUB')}
   <div style="padding:8px 20px 0;display:flex;flex-direction:column;gap:14px;flex:1">
    <div style="font-size:30px;font-weight:800;line-height:34px">Found your club</div>
    <div class="body" style="color:var(--muted-fg);margin-top:-6px">Name it and pick colours. You can change everything later.</div>
    <div style="display:flex;justify-content:center;padding:4px 0">${crest('#3FA35B', '#F4C430', 'EFC').replace('class="crest"', 'style="width:96px;height:112px"')}</div>
    <div><div class="kick" style="color:var(--muted-fg)">Club name</div><div class="sw" style="margin-top:6px;height:52px;border-radius:14px;border:2px solid var(--navy);display:flex;align-items:center;padding:0 14px;font-size:17px;font-weight:600;background:#fff">Evergreen FC<span style="margin-left:auto;font-size:13px;color:var(--muted-fg);font-weight:600">Short: EFC</span></div></div>
    <div><div class="kick" style="color:var(--muted-fg)">Crest</div><div style="display:flex;gap:12px;margin-top:6px">${['shield', 'round', 'diamond'].map((k, i) => `<div class="sw" style="flex:1;height:64px;border-radius:16px;border:${i === 0 ? '3px solid var(--navy)' : '1px solid var(--border)'};display:flex;align-items:center;justify-content:center;background:#fff">${k === 'shield' ? crest('#3FA35B', '#F4C430', 'EFC') : k === 'round' ? '<svg width="40" height="40"><circle cx="20" cy="20" r="18" fill="#F4C430"/><circle cx="20" cy="20" r="14" fill="#3FA35B"/></svg>' : '<svg width="40" height="40"><path d="M20 2 38 20 20 38 2 20z" fill="#F4C430"/><path d="M20 7 33 20 20 33 7 20z" fill="#3FA35B"/></svg>'}</div>`).join('')}</div></div>
    <div><div class="kick" style="color:var(--muted-fg)">Main colour</div><div style="display:flex;gap:10px;margin-top:6px;overflow:hidden">${sw(3)}</div></div>
    <div><div class="kick" style="color:var(--muted-fg)">Second colour</div><div style="display:flex;gap:10px;margin-top:6px;overflow:hidden">${sw(2)}</div></div>
    <div style="margin-top:auto;display:flex;flex-direction:column;gap:6px;padding-bottom:40px">${B('', 'Open the gates').replace('class="btn "', 'class="btn" style="min-height:56px;font-size:17px"')}<div style="height:44px;display:flex;align-items:center;justify-content:center;font-weight:600;color:var(--primary);font-size:15px">Skip · use a ready-made club</div></div>
   </div></div>`, { light: true });
}

const freshHud = (cash, mdt, proto) => hud({ ...EFC, proto, kicker: 'Season 1 · Local League', cash, net: '+$4.45', mdLabel: 'MATCHDAY 1', mdTime: mdt, mdFrac: (300 - (parseInt(mdt) * 60 + parseInt(mdt.split(':')[1]))) / 300 });
const freshWindow = (h, players = 5, coaches = 1) => windowArt('map-fresh.png', h, `1 field · ${players} players · ${coaches} coach${coaches > 1 ? 'es' : ''}`, 'Grassroots ground', [['Children', players], ['Youth', 0], ['Talent', 0], ['Academy', 0], ['Senior', 0]]);

function ob2() {
  return page(`${freshHud('$25.22', '4:57', 'ONBOARDING 2 · FIRST TAP')}
  <div class="scroll">${freshWindow(300)}
   <div class="card" style="padding:4px 16px"><div class="row"><span class="dot" style="background:var(--d0)"></span><div class="grow"><div class="rt">Children A · Saltwhistle Ambers</div><div class="rs">First match in 4:57 · Local League Div 5</div></div>${arrow}</div></div></div>
  <div class="scrim"></div>
  <div class="tip down" style="left:16px;right:60px;bottom:166px;--ax:70px"><b>Welcome to Evergreen FC</b>Train your players: higher levels win more matches. Tap to train Nathan.</div>
  <div class="lift">${dock(B('p', 'Train Nathan André', '$2.00 · to level 2'), B('s', '+ Coaches', '$8.00 · room for 5'))}</div>
  ${tabbar('club')}`);
}

function ob3() {
  return page(`${freshHud('$23.33', '4:31', 'ONBOARDING 3 · FIRST GOAL')}
  <div class="toast" style="top:176px"><div class="score" style="background:var(--positive)"><b>2</b><small>LEVEL</small></div><div style="flex:1"><div class="kick">Trained</div><div class="rt">Nathan André is level 2</div><div class="rs" style="color:#C9CEDA">Your best 5 play automatically</div></div></div>
  <div class="scroll" style="padding-top:96px">
   <div class="card gold"><div class="ck">Club guide · next</div><div class="ct">Make room for more players</div><div class="cb" style="color:#3D4134">One coach looks after 5 players. Hire a coach, then sign a new Children player.</div></div>
   ${freshWindow(230)}</div>
  ${dock(B('p', '+ Coaches', '$8.00 · room for 5'), B('s', 'Train Nathan André', '$3.00 · to level 3'))}
  ${tabbar('club')}`);
}

function ob4() {
  return page(`${freshHud('$13.95', '3:10', 'ONBOARDING 4 · GROUNDS')}
  <div class="scroll">${freshWindow(330, 6, 2)}
   <div class="card" style="padding:4px 16px"><div class="row"><span class="dot" style="background:var(--d0)"></span><div class="grow"><div class="rt">Children A · Saltwhistle Ambers</div><div class="rs">First match in 3:10 · 6 players</div></div>${arrow}</div></div></div>
  <div class="tip up" style="left:40px;right:16px;top:300px;--ax:210px;z-index:7"><b>This is your club</b>Every coach, pitch and building you buy appears here. Tap one to upgrade it.</div>
  ${dock(B('p', 'Sign a player', '$2.00 · 6/10'), B('s', 'Train Nathan André', '$3.00 · to level 3'))}
  ${tabbar('club')}`);
}

function ob5() {
  return page(`${freshHud('$31.40', '4:59', 'ONBOARDING 5 · FIRST MATCHDAY')}
  <div class="scroll">${freshWindow(300, 8, 2)}
   <div class="card" style="padding:4px 16px"><div class="row"><span class="dot" style="background:var(--d0)"></span><div class="grow"><div class="rt">Children A · Saltwhistle Ambers</div><div class="rs">2nd in Div 5 · next: Mistlebrook Rovers U9</div></div>${form('W')}${arrow}</div></div></div>
  <div class="toast" style="bottom:166px"><div class="score" style="background:var(--positive)"><b>1–0</b><small>WIN</small></div><div style="flex:1;min-width:0"><div class="kick">Matchday 1 · club first</div><div class="rt" style="white-space:normal">First win! Saltwhistle Ambers beat Emberton Athletic U9</div></div><div class="rs" style="color:var(--gold);font-weight:700">Results ›</div></div>
  ${dock(B('p', 'Sign a player', '$2.00 · 8/10'), B('s', 'Train Nathan André', '$3.00'))}
  ${tabbar('club')}`);
}

function ob6() {
  const st = (s, t, d) => `<div class="row" style="min-height:48px"><div style="width:26px;height:26px;border-radius:13px;flex:none;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;background:${s === 'done' ? 'var(--turf)' : s === 'now' ? 'var(--gold)' : 'var(--muted)'};color:${s === 'done' ? '#fff' : 'var(--navy)'}">${s === 'done' ? '✓' : t}</div><div class="grow"><div class="rt" style="${s === 'done' ? 'color:var(--muted-fg);text-decoration:line-through' : ''}">${d[0]}</div>${s === 'now' ? `<div class="rs">${d[1]}</div>` : ''}</div></div>`;
  return page(`${freshHud('$34.10', '4:40', 'ONBOARDING 6 · THE LONG GOAL')}
  <div class="scroll">
   <div class="card gold" style="gap:4px"><div style="display:flex;justify-content:space-between"><div class="ck">Club guide</div><div class="cb" style="font-weight:700;color:var(--navy)">2/5</div></div><div class="ct">Road to league football</div>
    ${st('done', 1, ['Training ground fits your squad'])}${st('done', 2, ['Train your first player'])}
    ${st('now', 3, ['Build your Senior stadium', '$150 game cash · about 26 min at +$4.45/min'])}
    ${st('', 4, ['Build a Senior squad of 11'])}${st('', 5, ['Watch your first league result'])}</div>
   ${freshWindow(200, 8, 2)}</div>
  ${dock(B('p', 'Sign a player', '$2.00 · 8/10'), B('s', 'Train Nathan André', '$3.00 · to level 3'))}
  ${tabbar('club')}`);
}

module.exports = {
  after: {
    'club-10min': club10min, 'club-10h': club10h, 'club-1000h': club1000h, 'club-since-you-left': clubWelcome,
    'business-training-10h': businessTraining, 'business-stadium-10h': businessStadium,
    'squad-children-10h': squadChildren, 'squad-academy-60teams': () => squadAcademy60(), 'squad-academy-60teams-open': () => squadAcademy60({ open: true }),
    'history-tab-10h': historyTab,
  },
  onboarding: { 'ob1-found-your-club': ob1, 'ob2-first-tap': ob2, 'ob3-first-goal': ob3, 'ob4-grounds': ob4, 'ob5-first-matchday': ob5, 'ob6-long-goal': ob6, 'ob7-since-you-left': clubWelcome },
};
