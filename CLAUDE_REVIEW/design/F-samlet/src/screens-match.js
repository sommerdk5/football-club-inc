// Match & cup: League = Matchday | Cup (no trophy glyph), table moment, promotion banner (level 2),
// era full screen (level 3, skippable after 0.6 s, no ad), cup draw and giant killing. No goal minutes.
const K = require('./kit');
const { S } = require('./data');
const { hud, hudClub, tabbar, B, dock, arrow, form, page, ico, illus, crestSVG, windowArt, status, A } = K;

const TCSS = `<style>.tbl{display:flex;flex-direction:column}.tr{display:flex;align-items:center;gap:8px;height:40px;font-size:15px;border-top:1px solid #E6E3CF}.tr:first-child{border-top:0}
.tr .p{width:22px;text-align:right;font-weight:700}.tr .mv{width:16px;font-size:12px;font-weight:800}.tr .n{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tr .g{width:34px;text-align:right;color:var(--muted-fg);font-size:13px}.tr .pt{width:28px;text-align:right;font-weight:800}
.tr.me{background:var(--c-gold-soft);border-radius:10px;margin:0 -8px;padding:0 8px;border:0;font-weight:700}
.cut{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;height:24px}.cut:before,.cut:after{content:'';flex:1;border-top:1.5px dashed currentColor;opacity:.5}
.band{display:flex;align-items:center;gap:8px;min-height:44px;border-top:1px solid #E6E3CF}.band b{width:64px;font-size:13px}.band span.c{background:#F6F3E4;border-radius:8px;padding:3px 7px;font-size:12px;font-weight:600}
.band.me{background:var(--c-gold-soft);margin:0 -10px;padding:0 10px;border-radius:10px}</style>`;
const lseg = (on) => `<div class="seg"><span class="${on === 0 ? 'on' : ''}">Matchday</span><span class="${on === 1 ? 'on' : ''}">Cup</span></div>`;

// table moment after a win (10 h, Div 15 after round 3) – rule: 1st promoted directly, 2nd to the playoff (decision 12)
function tableMoment() {
  const st = { ...S.h10, cash: '$4743', mdTime: '4:59', md: '122' };
  const rows = [[1, '', 'Elmwood United', '+3', 7], [2, '', 'Millbrook Rovers', '+4', 7], [3, '▲', 'Bayview Town', '+1', 6], [4, '▲', 'Testbridge Rovers', '0', 4, 1], [5, '▼', 'Marston Athletic', '+1', 4], [6, '', 'Harbor United', '−1', 2], [7, '', 'Millbrook United', '−5', 1]];
  const tr = ([p, mv, n, g, pt, me]) => `<div class="tr${me ? ' me' : ''}"><span class="p">${p}</span><span class="mv" style="color:${mv === '▲' ? 'var(--positive)' : 'var(--destructive)'}">${mv}</span><span class="n">${n}</span><span class="g">${g}</span><span class="pt">${pt}</span></div>`;
  return page(`${TCSS}${hud(st, 'League · Div 15', 'LEAGUE · TABLE MOMENT · 10 H')}
  <div class="scroll">
    ${lseg(0)}
    <div class="card dark" style="align-items:center;text-align:center;gap:6px">
      <div class="ck">Full time · Div 15 · Round 3 · 556 attended</div>
      <div style="display:flex;align-items:center;justify-content:center;gap:16px;width:100%">
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">${crestSVG(S.h10, 44)}<span class="rs" style="color:#fff">Testbridge</span></div>
        <div class="num" style="font-size:52px;line-height:52px">2–1</div>
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">${K.win.crestSVG({ shape: 'round', primary: '#14213D', secondary: '#E4482F', label: 'MAR', size: 44 })}<span class="rs" style="color:#fff">Marston Ath.</span></div></div>
      <div class="rs" style="color:#E6E9F0">⚽ Yamada 2, Weber · Marston: Okafor</div></div>
    <div class="card"><div style="display:flex;justify-content:space-between"><div class="ck">League table · after round 3</div><div class="rs">Pts</div></div>
      <div class="tbl">${tr(rows[0])}<div class="cut" style="color:var(--positive)">1st promoted</div>${tr(rows[1])}<div class="cut" style="color:var(--c-gold-ink)">2nd · promotion playoff</div>${rows.slice(2).map(tr).join('')}</div>
      <div class="rs wrap">Up from 6th to 4th · 3 pts behind the playoff place with 9 rounds left.</div></div>
  </div>
  ${tabbar('league')}${illus('Result and table illustrative')}`);
}

// League › Matchday hub 1000 h (REAL: lg-05 "Senior sits 2nd in Division 2", 44 % vs Stonehill)
function hub1000() {
  const st = S.h1000;
  return page(`${TCSS}${hud(st, 'League · Div 2', 'LEAGUE · MATCHDAY · 1000 H')}
  <div class="scroll">
    ${lseg(0)}
    <div class="card dark" style="gap:8px"><div style="display:flex;justify-content:space-between;align-items:center"><div class="ck">Matchday 12001 · Season 999 · R1 of 12</div><span class="tag y">2nd</span></div>
      <div class="ct l">Senior sits 2nd in Division 2</div>
      <div class="rs wrap">1st goes up directly · 2nd plays the promotion playoff.</div>
      ${B('goldb', 'Senior · Division 2 table ›')}</div>
    <div class="card" style="flex-direction:row;align-items:center;gap:12px"><div class="grow"><div class="ck">Next up · Round 2</div><div class="ct">vs Stonehill Wanderers</div><div class="rs wrap">Win chance from both sides' strength. The best players play automatically.</div></div><div class="num" style="font-size:34px;color:var(--positive)">44%</div></div>
    <div class="card" style="gap:0;padding-top:12px"><div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:4px"><div class="ck">Matchday 12000 · results</div><span style="display:flex;gap:4px"><span class="tag g">3W</span><span class="tag n">0D</span><span class="tag r">0L</span></span></div>
      <div class="row"><span class="dot" style="background:var(--navy)"></span><div class="grow"><div class="rt">Senior 5–2 Marston Rovers</div><div class="rs">Dupont 2, Sato, Braun, Santos</div></div>${form('W')}</div>
      <div class="row"><span class="dot" style="background:var(--d3)"></span><div class="grow"><div class="rt">Academy · 3 teams</div><div class="rs">3 wins · Lanternhill Larks top</div></div>${form('W')}${arrow}</div></div>
  </div>
  ${tabbar('league')}${illus('Scorers illustrative · no minutes')}`);
}

// Level 2: promotion – gold banner over the dock's top edge (max 72 pt, never covers the dock buttons)
function promotionBanner() {
  const st = { ...S.h10, kicker: 'Div 14 · Season 9', cash: '$6301', md: '133', mdTime: '4:59' };
  return page(`${hudClub(st, 'LEVEL 2 · PROMOTION BANNER')}
  <div class="scroll dockpad">
    ${windowArt('map-10h.png', 300, '11 fields · 105 players · 21 coaches', 'Full time · 580 attended', [['Children', 79], ['Youth', 7], ['Talent', 4], ['Academy', 2], ['Senior', 13]])}
    <div class="card dark" style="padding:12px 16px"><div class="ck">Next match · Div 14 · Round 1</div><div class="ct">Senior vs Coldharbour Vale</div></div>
  </div>
  <div class="toast" style="bottom:168px;height:72px;padding:8px 12px;background:linear-gradient(180deg,#FFE27A,#F4C430);color:var(--navy);border-color:#C99A0E">
    <div style="width:52px;height:52px;border-radius:12px;background:var(--navy);color:var(--gold);display:flex;flex-direction:column;align-items:center;justify-content:center;flex:none"><span style="font-size:12px;font-weight:700">DIV</span><b class="num" style="font-size:24px;line-height:22px">14</b></div>
    <div class="grow"><div style="font-size:12px;font-weight:800;letter-spacing:.08em;color:#5A4300">CHAMPIONS · SEASON 8</div><div class="rt">Promoted to Division 14</div><div class="rs" style="color:#3D3000">9-2-1 · 29 pts · 1st</div></div>
    <div style="font-weight:700;font-size:13px">Details ›</div></div>
  ${dock(B('', 'Train Noah Weber', '$2.00 · next level'), B('', '+ Coaches', '$3235'))}
  ${tabbar('club').replace('<span>History</span>', '<span>History</span><i style="position:absolute;margin:-34px 0 0 22px;width:10px;height:10px;border-radius:5px;background:var(--alert)"></i>')}
  ${illus('Illustrative · next season of 10 h save')}`);
}

// Level 3: era moment (first time in Division 1) – full screen, skippable after 0.6 s, no ad
function era({ reduce = false } = {}) {
  const conf = reduce ? '' : Array.from({ length: 46 }, (_, i) => { const x = (i * 83) % 390, y = 60 + (i * 137) % 420, r = (i * 47) % 180; const c = ['#F4C430', '#FFF8EC', '#3FA35B', '#B3261E'][i % 4]; return `<i style="position:absolute;left:${x}px;top:${y}px;width:${6 + i % 3 * 2}px;height:${10 + i % 2 * 4}px;background:${c};transform:rotate(${r}deg);border-radius:2px;opacity:.85"></i>`; }).join('');
  return page(`<div style="position:absolute;inset:0;background:linear-gradient(#0E1830CC,#0E1830F2 45%,#0E1830),url(${A('g-100h-md.jpg')}) top center/auto 520px no-repeat,#0E1830"></div>${conf}
  <div style="position:relative;z-index:2;height:100%;display:flex;flex-direction:column;align-items:center;color:#fff;padding:0 20px 40px;text-align:center">${status(reduce ? 'LEVEL 3 · ERA · REDUCE MOTION' : 'LEVEL 3 · ERA MOMENT')}
    <div style="align-self:flex-end;height:44px;min-width:64px;border-radius:22px;background:#FFFFFF1F;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:15px" class="tap">Skip</div>
    <div style="margin-top:6px">${crestSVG(S.h100, 84)}</div>
    <div class="kick" style="margin-top:10px">Promoted · Season 99</div>
    <div style="font-size:34px;line-height:38px;font-weight:800;margin-top:4px">Welcome to<br>Division 1</div>
    <div style="display:flex;align-items:center;gap:14px;margin:16px 0">
      <div style="width:76px;height:84px;border-radius:18px;background:#24345E;display:flex;flex-direction:column;align-items:center;justify-content:center"><span class="kick" style="color:#C9CEDA">DIV</span><b class="num" style="font-size:44px;line-height:44px">2</b></div>
      <span style="font-size:28px;color:var(--gold)">→</span>
      <div style="width:84px;height:92px;border-radius:20px;background:var(--gold);color:var(--navy);display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 0 4px #FFF0BF55"><span style="font-size:12px;font-weight:800">DIV</span><b class="num" style="font-size:50px;line-height:50px">1</b></div></div>
    <div style="font-size:15px;line-height:21px;color:#DCE1EC">The climb is over. A new era starts here:<br>can Testbridge build a dynasty?</div>
    <div style="display:flex;gap:8px;width:100%;margin-top:16px" class="dark">${[['8-3-1', 'W-D-L'], ['27', 'Points'], ['11', 'Top scorer goals']].map(([v, l]) => `<div class="stat"><div class="v">${v}</div><div class="k">${l}</div></div>`).join('')}</div>
    <div style="margin-top:14px;text-align:left;width:100%;background:#FFFFFF12;border-radius:16px;padding:12px 14px;font-size:14px;line-height:20px;color:#E6E9F0"><div class="kick" style="margin-bottom:4px">What changes now</div>★ Six established rivals and one arch-rival<br>★ Club History opens Chapter 3: The Div 1 Era</div>
    <div style="flex:1"></div>
    ${B('goldb', 'Continue').replace('class="btn goldb"', 'class="btn goldb" style="width:100%;min-height:56px"')}
    <div class="rs wrap" style="color:#A9B3C9;margin-top:10px">${reduce ? 'Reduce Motion: no confetti, no scaling · cross-fade 120 ms' : 'Confetti ≤ 60 pre-baked pieces · 600 ms · skippable after 0.6 s · no ad'}</div>
  </div>${illus('Illustrative · 100 h save, next season')}`, { cls: '' });
}

// Cup draw (League › Cup). Name is a placeholder (owner question 7). Win chance shown, as in the league.
function cupDraw() {
  const st = S.h10;
  const band = (b, d, cs, me) => `<div class="band${me ? ' me' : ''}"><b>Band ${b}<br><span class="rs">Div ${d}</span></b><div style="display:flex;gap:4px;flex-wrap:wrap;flex:1">${cs.map(c => `<span class="c">${c}</span>`).join('')}</div></div>`;
  return page(`${TCSS}${hud(st, 'League · Div 15', 'LEAGUE · CUP · DRAW · 10 H')}
  <div class="scroll">
    ${lseg(1)}
    <div class="card dark" style="gap:10px"><div style="display:flex;justify-content:space-between;align-items:center"><div class="ck">Floodlight Cup · Season 8 · round of 16</div><span class="tag y">Name TBD</span></div>
      <div class="ct l">The draw is made</div>
      <div style="display:flex;align-items:center;justify-content:space-around">
        <div style="display:flex;flex-direction:column;align-items:center;gap:4px">${crestSVG(S.h10, 48)}<b>Testbridge</b><span class="tag k" style="background:#24345E">Div 15 · home</span></div>
        <span class="num" style="font-size:22px;color:#A9B3C9">vs</span>
        <div style="display:flex;flex-direction:column;align-items:center;gap:4px">${K.win.crestSVG({ shape: 'shield', primary: '#2F5BD3', secondary: '#FFFFFF', label: 'ASH', size: 48 })}<b>Ashmere Harriers</b><span class="tag k" style="background:#24345E">Div 7</span></div></div>
      <div style="display:flex;align-items:center;gap:10px"><span class="num" style="font-size:30px;color:var(--mint)">31%</span><div class="rs wrap">win chance · plays on matchday 126 · the lower-ranked club hosts</div></div></div>
    <div class="card" style="gap:0"><div style="display:flex;justify-content:space-between;padding-bottom:6px"><div class="ck">16 clubs · you + 3 per band</div><span class="tag y">You: band D</span></div>
      ${band('A', '1–4', ['Harbor Utd', 'Elmwood', 'Granite C.'])}
      ${band('B', '5–8', ['Bayview', 'Ashmere H.', 'Pinecrest'])}
      ${band('C', '9–12', ['Stonehill', 'Copperbrook', 'Quayside'])}
      ${band('D', '13–16', ['Testbridge', 'Millbrook', 'Larkspur', 'Tidewell'], 1)}
      ${band('E', '17–20', ['Coldharbour', 'Ironvale', 'Hollowmere'])}</div>
  </div>
  ${tabbar('league')}${illus('Cup not in 1.2.0 · illustrative')}`);
}

// Giant killing – level 2 result sheet, saved to Club History (no goal minutes)
function giantKilling() {
  const st = { ...S.h10, cash: '$3367' };
  return page(`${TCSS}${hud(st, 'League · Div 15', 'CUP · GIANT KILLING · LEVEL 2')}
  <div class="scroll" style="opacity:.4">${lseg(1)}<div class="card" style="height:300px"></div></div>
  <div class="scrim"></div>
  <div class="sheet" style="align-items:center;text-align:center"><div class="grab"></div>
    <div style="border:3px solid var(--gold);border-radius:14px;padding:4px 14px;transform:rotate(-3deg);background:var(--navy);color:var(--gold)"><div style="font-size:12px;font-weight:800;letter-spacing:.12em">CUP SHOCK</div><div class="num" style="font-size:30px;line-height:30px">GIANT KILLING</div></div>
    <div style="display:flex;align-items:center;gap:14px">${crestSVG(S.h10, 44)}<span class="num" style="font-size:48px">2–1</span>${K.win.crestSVG({ shape: 'shield', primary: '#2F5BD3', secondary: '#FFFFFF', label: 'ASH', size: 44 })}</div>
    <div class="ct">Eight divisions apart – the biggest cup upset in club history</div>
    <div class="rs">⚽ Yamada, Weber · 580 at Testbridge Park</div>
    <div class="card" style="width:100%;padding:4px 14px;gap:0;background:#F6F3E4;text-align:left">
      <div class="row"><div class="grow rt">Round won</div><div class="rv" style="color:var(--positive)">+$290</div></div>
      <div class="row"><div class="grow rt">Home gate</div><div class="rv" style="color:var(--positive)">+$490</div></div>
      <div class="row"><div class="grow"><div class="rt">Saved to Club History</div><div class="rs">Records › biggest giant killing</div></div><span class="tag g">New record</span></div></div>
    <div class="rs">Next: quarter-final vs Granite Celtic (Div 3) · round 9</div>
    ${B('', 'Continue').replace('class="btn "', 'class="btn" style="width:100%"')}
  </div>${illus('Prizes illustrative · after simulation')}`);
}

module.exports = {
  'match-table-moment-10h': tableMoment, 'match-hub-1000h': hub1000, 'match-promotion-banner': promotionBanner,
  'match-era-div1': () => era(), 'match-era-div1-reduce-motion': () => era({ reduce: true }), 'cup-draw-10h': cupDraw, 'cup-giant-killing': giantKilling,
};
