const fs = require('fs');
const path = require('path');
const OUT = '/home/user/fci-league/CLAUDE_REVIEW/league-system/mockups';
fs.mkdirSync(OUT, { recursive: true });

// Real tokens from artifacts/club-empire/constants/colors.ts + DEPT_COLORS from components/Grounds.tsx
const C = { text:'#14213D', bg:'#EEF1E2', card:'#FFFBF0', primary:'#1B7A43', primaryEdge:'#12592F', primarySoft:'#DDF2E3', alert:'#E4482F',
  unavailable:'#CDD0C4', unavailableFg:'#4F5346', fgOnDark:'#FFF8EC', secondary:'#14213D', muted:'#E3E3CF', mutedFg:'#5E6253', accent:'#F4C430',
  destructive:'#B3261E', border:'#D6D6BE', turf:'#3FA35B', turfDark:'#2E7F45', navySoft:'#24345E', goldSoft:'#FFF0BF', coralSoft:'#FCE0D7',
  turfSoft:'#DCEFD2', mint:'#9BE5AE', rose:'#FFA594' };
const DEPT = { Children:'#F4C430', Youth:'#FF8A3D', Talent:'#E4482F', Academy:'#4F7CFF', Senior:'#14213D' };

const css = `
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,'Inter Display',-apple-system,'SF Pro Text',Helvetica,Arial,sans-serif;background:${C.bg};color:${C.text};width:390px;min-height:844px;position:relative;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.status{height:47px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 28px 6px;color:${C.fgOnDark};font-weight:600;font-size:15px}
.header{background:${C.secondary};border-radius:0 0 26px 26px;padding:0 14px 12px}
.row{display:flex;align-items:center;gap:8px}
.kicker{font-weight:700;font-size:11px;letter-spacing:1.6px}
.club{font-weight:700;font-size:19px;color:${C.fgOnDark}}
.cash{font-weight:700;font-size:24px;color:${C.fgOnDark}}
.pill{display:flex;align-items:center;gap:8px;border-radius:999px;padding:7px 12px;background:${C.navySoft};min-height:44px}
.hl{font-weight:700;font-size:10px;letter-spacing:1.2px;color:${C.accent}}
.hv{font-weight:700;font-size:13px;color:${C.fgOnDark}}
.track{flex:1;height:6px;border-radius:3px;background:#FFF8EC22;overflow:hidden}.track i{display:block;height:6px;border-radius:3px;background:${C.primary}}
.content{padding:14px 14px 110px;display:flex;flex-direction:column;gap:12px}
.card{background:${C.card};border:1px solid ${C.border};border-bottom-width:3px;border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:10px}
.card.dark{background:${C.secondary};border-color:${C.navySoft};color:${C.fgOnDark}}
.ck{font-weight:700;font-size:11px;letter-spacing:1.6px;color:${C.primary}}
.h{font-weight:700;font-size:16px}
.muted{font-size:13px;line-height:19px;color:${C.mutedFg}}
.seg{display:flex;background:${C.muted};border-radius:999px;padding:3px}
.seg div{flex:1;text-align:center;padding:8px 0;border-radius:999px;font-weight:600;font-size:12px;color:${C.mutedFg};min-height:38px;display:flex;align-items:center;justify-content:center}
.seg .on{background:${C.secondary};color:${C.fgOnDark}}
.chips{display:flex;gap:6px;overflow:hidden}
.chip{flex:none;display:flex;align-items:center;gap:6px;border-radius:999px;padding:0 12px;height:36px;background:${C.muted};font-weight:600;font-size:12px;color:${C.text};border:1px solid transparent}
.chip.on{background:${C.secondary};color:${C.fgOnDark}}
.chip .n{font-weight:700;font-size:11px;opacity:.75}
.dot{width:9px;height:9px;border-radius:3px;flex:none}
.res{width:28px;height:28px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;color:${C.fgOnDark};flex:none}
.W{background:${C.turfDark}}.D{background:${C.mutedFg}}.L{background:${C.destructive}}
.form{display:flex;gap:4px}.form .res{width:22px;height:22px;border-radius:6px;font-size:11px}
.mrow{display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 0;border-top:1px solid ${C.border}}
.mrow:first-of-type{border-top:none}
.stripe{width:4px;align-self:stretch;border-radius:2px;flex:none}
.tname{font-weight:700;font-size:14px}
.tsub{font-size:12px;color:${C.mutedFg};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.score{font-weight:700;font-size:17px;width:44px;text-align:right}
.pos{width:46px;text-align:right;font-weight:600;font-size:12px;color:${C.mutedFg}}
.up{color:${C.turfDark}}.down{color:${C.destructive}}
.chev{color:${C.mutedFg};font-size:18px;width:10px}
.grp{font-weight:700;font-size:10px;letter-spacing:1.4px;color:${C.mutedFg};display:flex;align-items:center;gap:6px;margin-top:4px}
.tag{white-space:nowrap;border-radius:999px;padding:2px 8px;font-weight:700;font-size:10px;letter-spacing:.6px}
.btn{border-radius:999px;padding:11px 16px;text-align:center;font-weight:700;font-size:15px;border-bottom:3px solid}
.btn.ghost{background:${C.muted};border-color:${C.border};color:${C.text}}
.btn.primary{background:${C.primary};border-color:${C.primaryEdge};color:${C.fgOnDark}}
.bar{height:8px;border-radius:4px;background:${C.muted};overflow:hidden}.bar i{display:block;height:8px;border-radius:4px}
table{width:100%;border-collapse:separate;border-spacing:0 2px;font-size:12px}
th{font-weight:700;font-size:10px;color:${C.mutedFg};text-align:center;padding:0 0 4px}
td{text-align:center;padding:7px 0;font-weight:500}
td.cl{text-align:left;font-weight:500;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
tr.me td{background:${C.goldSoft};font-weight:700}
td:first-child{border-left:3px solid transparent;border-radius:10px 0 0 10px;font-weight:700;width:38px;white-space:nowrap;text-align:left;padding-left:6px}
td:last-child{border-radius:0 10px 10px 0;font-weight:700}
tr.pz td:first-child{border-left-color:${C.turfDark}} tr.rz td:first-child{border-left-color:${C.destructive}}
tr.cut td{border-bottom:1px dashed ${C.border}}
.tabbar{position:absolute;left:0;right:0;bottom:0;height:83px;background:rgba(255,251,240,.94);border-top:1px solid ${C.border};display:flex;padding-top:8px;backdrop-filter:blur(10px)}
.tab{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-weight:600;font-size:11px;color:${C.mutedFg}}
.tab.on{color:${C.primary}}
.banner{position:fixed;left:12px;right:12px;bottom:95px;border-radius:20px;padding:12px;border:2px solid ${C.navySoft};border-bottom-width:5px;background:${C.secondary};box-shadow:0 6px 12px rgba(20,33,61,.25);color:${C.fgOnDark}}
.anno{position:absolute;right:-2px;background:#7B2CBF;color:#fff;font:700 10px/1 Inter,sans-serif;border-radius:999px;width:18px;height:18px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #fff}
.navbar{display:flex;align-items:center;gap:8px;padding:2px 0 10px}
.back{color:${C.accent};font-weight:600;font-size:15px;min-height:44px;display:flex;align-items:center}
.trophy{background:${C.card};border:1px solid ${C.border};border-bottom-width:3px;border-radius:16px;padding:10px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}
.trophy.locked{background:${C.muted};border-style:dashed;border-bottom-width:1px}
.tt{font-weight:700;font-size:11px;line-height:14px}.ts{font-size:10px;color:${C.mutedFg};line-height:13px}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.stat{flex:1}.stat .l{font-weight:500;font-size:11px;color:${C.mutedFg};letter-spacing:.6px}.stat .v{font-weight:700;font-size:18px}
`;

const icons = {
  Club:'<path d="M3 11l9-7 9 7v9H3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  Squad:'<circle cx="8" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2 20c1-4 11-4 12 0M10 20c1-4 11-4 12 0" fill="none" stroke="currentColor" stroke-width="2"/>',
  League:'<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v4M8 21h8" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  Business:'<rect x="4" y="6" width="16" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 6V4h6v2" fill="none" stroke="currentColor" stroke-width="2"/>',
  More:'<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="16" cy="12" r="1.4" fill="currentColor"/>' };
const mkTabbar = (act) => `<nav class="tabbar">${Object.keys(icons).map(k=>`<div class="tab ${k===act?'on':''}"><svg width="26" height="26" viewBox="0 0 24 24">${icons[k]}</svg>${k}</div>`).join('')}</nav>`;
const tabbar = mkTabbar('League');

const crest = (s=40) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><path d="M10 8 H90 V48 C90 74 70 88 50 96 C30 88 10 74 10 48 Z" fill="#1E5AA8" stroke="#FFF8EC" stroke-width="8" stroke-linejoin="round"/><rect x="22" y="44" width="56" height="6" fill="#FFF8EC" opacity=".5"/><text x="50" y="58" text-anchor="middle" font-family="Inter" font-weight="700" font-size="24" fill="#FFF8EC">HAR</text></svg>`;
const ring = (frac,label,sub,size=84) => { const R=34,Cc=2*Math.PI*R; return `<div style="width:${size}px;height:${size}px;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;flex:none"><svg width="84" height="84" style="position:absolute;inset:0"><circle cx="42" cy="42" r="${R}" stroke="#ffffff22" stroke-width="7" fill="none"/><circle cx="42" cy="42" r="${R}" stroke="${C.accent}" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${Cc}" stroke-dashoffset="${Cc*(1-frac)}" transform="rotate(-90 42 42)"/></svg><div style="font-weight:700;font-size:17px;color:${C.fgOnDark}">${label}</div><div style="font-weight:500;font-size:9px;letter-spacing:1px;color:${C.accent}">${sub}</div></div>`; };
const anno = (n, top) => `<span class="anno" style="top:${top}px">${n}</span>`;

function header({ title, cash, net, md, clock, frac, quick }) {
  return `<div class="header"><div class="status"><span>9:41</span><span>●●● ▮</span></div>
  <div class="row">${crest()}<div style="flex:1;margin-left:6px"><div class="kicker" style="color:${C.accent}">${title}</div><div class="club">Harbourside FC</div></div><div class="cash">${cash}</div></div>
  <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px"><div class="row">
   <div class="pill"><span class="hl">NET</span><span class="hv" style="color:${C.mint}">${net}</span></div>
   <div class="pill" style="flex:1"><span class="hl">MATCHDAY ${md}</span><span class="hv">${clock}</span><div class="track"><i style="width:${frac*100}%"></i></div></div>
  </div>${quick||''}</div></div>`;
}
const page = (title, body) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=390"><title>${title}</title><style>${css}</style></head><body>${body}</body></html>`;

function resultRow(t) {
  return `<div class="mrow"><div class="stripe" style="background:${DEPT[t.dept]}"></div>
   <div style="flex:1;min-width:0"><div class="tname">${t.name} <span style="font-weight:500;font-size:12px;color:${C.mutedFg}">· Div ${t.div}</span>${t.tag||''}</div><div class="tsub">${t.home?'vs':'at'} ${t.opp}</div>${t.wo?`<div style="font-size:12px;font-weight:600;color:${C.destructive}">⚠ ${t.wo}</div>`:''}</div>
   <div class="score">${t.gf}–${t.ga}${t.wo?`<div style="font-size:9px;letter-spacing:1px;color:${C.destructive}">W/O</div>`:''}</div><div class="res ${t.r}">${t.r}</div>
   <div class="pos"><div style="color:${C.text};font-weight:700;font-size:13px">${t.pos}</div><div class="${t.mv>0?'up':t.mv<0?'down':''}">${t.mv>0?'▲'+t.mv:t.mv<0?'▼'+(-t.mv):'–'}</div></div><div class="chev">›</div></div>`;
}

// ---------- 1. Matchday hub, early game ----------
{
  const body = header({ title:'LEAGUE · CHILDREN A · DIV 5', cash:'$84.20', net:'+$6.40/min', md:3, clock:'2:41', frac:.46 }) + `
  <div class="content">
   <div class="seg"><div class="on">Matchday</div><div>Trophies</div></div>
   <div class="card dark"><div class="row" style="gap:14px"><div style="flex:1;display:flex;flex-direction:column;gap:3px">
     <div class="kicker" style="color:${C.accent}">MATCHDAY 3 · DIV 5</div>
     <div style="font-weight:700;font-size:22px">Children A</div>
     <div style="font-size:13px;font-weight:500;opacity:.8">vs Millbrook Minnows · you sit 2nd of 8</div></div>${ring(.46,'2:41','KICK-OFF')}</div>
     <div class="row" style="justify-content:space-between;background:${C.navySoft};border-radius:12px;padding:10px"><span style="font-size:13px;font-weight:500">Win chance</span><span style="font-weight:700;font-size:20px;color:${C.mint}">58%</span></div>
     <div style="font-size:12px;line-height:17px;opacity:.75">Every team you field plays on the same matchday. Train Children in Squad to tip the odds.</div></div>
   <div class="card"><div><div class="ck">MATCHDAY 2 · FULL TIME</div><div class="h">Latest result</div></div>
     ${resultRow({dept:'Children',name:'Children A',div:5,opp:'Oakfield Juniors',home:true,gf:4,ga:1,r:'W',pos:'2nd',mv:3})}
     <div class="row" style="gap:8px"><span class="muted" style="font-size:12px">Form</span><div class="form"><div class="res L">L</div><div class="res W">W</div></div></div></div>
   <div class="card"><div class="row"><div style="flex:1"><div class="ck">LOCAL LEAGUE · DIV 5</div><div class="h">Table</div></div><span style="font-weight:600;font-size:13px;color:${C.primary}">Full table ›</span></div>
    <table><tr><th style="text-align:left">#</th><th style="text-align:left">Club</th><th>P</th><th>GD</th><th>Pts</th></tr>
     <tr class="pz"><td>1</td><td class="cl"><span class="dot" style="display:inline-block;background:#6A4C93;margin-right:6px"></span>Ashby Vale Colts</td><td>2</td><td>+5</td><td>6</td></tr>
     <tr class="pz me cut"><td>2</td><td class="cl"><span class="dot" style="display:inline-block;background:#1E5AA8;margin-right:6px"></span>Harbourside A</td><td>2</td><td>+2</td><td>3</td></tr>
     <tr><td>3</td><td class="cl"><span class="dot" style="display:inline-block;background:#2A9D8F;margin-right:6px"></span>Millbrook Minnows</td><td>2</td><td>+1</td><td>3</td></tr>
    </table>
    <div class="row" style="gap:14px;font-size:11px;font-weight:500;color:${C.mutedFg}"><span><b class="up">▲</b> Top 2 go up</span><span>Lowest division: nobody goes down</span></div></div>
   <div class="card" style="border-style:dashed;border-bottom-width:1px;background:${C.card}"><div><div class="ck">GROW THE MATCHDAY</div><div class="h">One team today. A full matchday soon.</div></div>
     <div class="row"><div class="stripe" style="background:${DEPT.Children};height:34px"></div><div style="flex:1"><div style="font-weight:600;font-size:14px">Children B forms with player 11</div><div class="bar" style="margin-top:6px"><i style="width:70%;background:${C.primary}"></i></div></div><span style="font-weight:700;font-size:13px">7 of 10</span></div>
     <div class="row"><div class="stripe" style="background:${C.unavailable};height:34px"></div><div style="flex:1"><div style="font-weight:600;font-size:14px;color:${C.unavailableFg}">Youth League</div><div class="muted" style="font-size:12px">Opens with the Youth department</div></div></div>
     <div class="btn primary">Sign a player · $25.00</div></div>
  </div>` + tabbar;
  fs.writeFileSync(path.join(OUT,'matchday-early.html'), page('Matchday hub – early game', body));
}

// ---------- 2. Matchday hub, mid game (8 teams) ----------
const mid = [
  { dept:'Senior', name:'Senior', div:14, opp:'Kestrel Town', home:true, gf:2, ga:1, r:'W', pos:'5th', mv:2 },
  { dept:'Talent', name:'Talent A', div:6, opp:'Brindle United U19', home:false, gf:1, ga:1, r:'D', pos:'3rd', mv:0 },
  { dept:'Talent', name:'Talent B', div:10, opp:'Saltmarsh Town U19', home:true, gf:0, ga:2, r:'L', pos:'9th', mv:-1, tag:` <span class="tag" style="background:${C.coralSoft};color:${C.destructive}">▼ DROP</span>` },
  { dept:'Youth', name:'Youth A', div:7, opp:'Northgate Rovers U16', home:true, gf:3, ga:0, r:'W', pos:'1st', mv:0, tag:` <span class="tag" style="background:${C.goldSoft};color:${C.text}">TOP</span>` },
  { dept:'Youth', name:'Youth B', div:10, opp:'Fenwick Athletic U16', home:false, gf:2, ga:2, r:'D', pos:'6th', mv:0 },
  { dept:'Children', name:'Children A', div:3, opp:'Copper Lane Cubs', home:true, gf:4, ga:1, r:'W', pos:'2nd', mv:1 },
  { dept:'Children', name:'Children B', div:4, opp:'Westmere Sporting', home:false, gf:0, ga:3, r:'L', pos:'7th', mv:-2, wo:'Walkover · only 4 of 5 players' },
  { dept:'Children', name:'Children C', div:5, opp:'Holloway Park Kids', home:true, gf:5, ga:2, r:'W', pos:'3rd', mv:2 },
];
function midBody(withBanner) {
  const groups = ['Senior','Talent','Youth','Children'];
  const list = groups.map(g => `<div class="grp"><span class="dot" style="background:${DEPT[g]}"></span>${g.toUpperCase()}</div>` + mid.filter(t=>t.dept===g).map(resultRow).join('')).join('');
  return header({ title:'LEAGUE · SENIOR DIV 14', cash:'$48.6K', net:'+$1.9K/min', md:9, clock:'3:42', frac:.26 }) + `
  <div class="content" style="position:relative">
   <div class="seg"><div class="on">Matchday</div><div>Trophies</div></div>
   <div class="card dark" style="gap:8px"><div class="row" style="gap:14px"><div style="flex:1;display:flex;flex-direction:column;gap:3px">
     <div class="kicker" style="color:${C.accent}">MATCHDAY 9 OF 14 · 8 FIXTURES</div>
     <div style="font-weight:700;font-size:20px;line-height:24px">Youth A can clinch the title</div>
     <div style="font-size:13px;font-weight:500;opacity:.8">Children B needs 1 more player to avoid a walkover</div></div>${ring(.26,'3:42','KICK-OFF')}</div></div>
   <div class="chips"><div class="chip on">All <span class="n">8</span></div><div class="chip"><span class="dot" style="background:${DEPT.Children}"></span>Children <span class="n">3</span></div><div class="chip"><span class="dot" style="background:${DEPT.Youth}"></span>Youth <span class="n">2</span></div><div class="chip"><span class="dot" style="background:${DEPT.Talent}"></span>Talent <span class="n">2</span></div><div class="chip"><span class="dot" style="background:${DEPT.Senior}"></span>Senior <span class="n">1</span></div></div>
   <div class="card" style="gap:6px"><div class="row"><div style="flex:1"><div class="ck">MATCHDAY 8 · FULL TIME</div><div class="h">Results</div></div>
     <div class="row" style="gap:4px"><div class="res W" style="width:auto;padding:0 8px;height:24px;font-size:12px">4W</div><div class="res D" style="width:auto;padding:0 8px;height:24px;font-size:12px">2D</div><div class="res L" style="width:auto;padding:0 8px;height:24px;font-size:12px">2L</div></div></div>
     ${list}
     <div class="muted" style="font-size:12px;border-top:1px solid ${C.border};padding-top:8px">Senior gate +$2.4K · youth matches pay reputation, not cash</div></div>
   <div class="card"><div class="row"><div style="flex:1"><div class="ck">SEASON 4</div><div class="h">Title races &amp; danger</div></div></div>
     <div class="row" style="font-size:13px"><span class="tag" style="background:${C.goldSoft}">TITLE</span><span style="flex:1;font-weight:600">Youth A · 4 pts clear</span><span class="muted" style="font-size:12px">5 to play</span></div>
     <div class="row" style="font-size:13px"><span class="tag" style="background:${C.turfSoft};color:${C.turfDark}">▲ UP</span><span style="flex:1;font-weight:600">Children A · 2nd, 1 pt above 3rd</span></div>
     <div class="row" style="font-size:13px"><span class="tag" style="background:${C.coralSoft};color:${C.destructive}">▼ DOWN</span><span style="flex:1;font-weight:600">Talent B · 9th of 10</span></div></div>
  </div>` + (withBanner ? `
  <div class="banner"><div class="row" style="gap:12px">
    <div style="border-radius:14px;background:${C.navySoft};padding:6px 10px;display:flex;flex-direction:column;align-items:center;gap:3px">
      <div class="row" style="gap:3px"><div class="res W" style="width:24px;height:24px;font-size:12px">4</div><div class="res D" style="width:24px;height:24px;font-size:12px">2</div><div class="res L" style="width:24px;height:24px;font-size:12px">2</div></div>
      <div style="font-weight:700;font-size:9px;letter-spacing:1.4px">W · D · L</div></div>
    <div style="flex:1;min-width:0"><div class="kicker" style="color:${C.accent};font-size:11px;letter-spacing:1.4px">MATCHDAY 8</div>
      <div style="font-weight:700;font-size:15px">Senior won 2–1</div>
      <div style="font-weight:500;font-size:12px;opacity:.8">Youth A top · Children B walkover</div></div>
    <div style="text-align:right"><div style="font-weight:700;font-size:18px;color:${C.mint}">+$2.4K</div><div style="font-weight:600;font-size:11px;color:${C.accent}">All results ›</div></div>
  </div></div>` : '') + tabbar;
}
fs.writeFileSync(path.join(OUT,'matchday-mid.html'), page('Matchday hub – mid game', midBody(false)));
fs.writeFileSync(path.join(OUT,'matchday-banner.html'), page('Shared matchday banner', midBody(true)).replace('</style>','.tabbar{position:fixed}</style>'));

// ---------- 3. Team detail ----------
{
  const rows = [
    ['Harbourside A','#1E5AA8',8,6,1,1,'+14',19,'pz me'],
    ['Northgate Rovers U16','#C1121F',8,5,0,3,'+6',15,'pz cut'],
    ['Pellbrook Academy U16','#2A9D8F',8,4,2,2,'+4',14,''],
    ['Fenwick Athletic U16','#6A4C93',8,4,1,3,'+2',13,''],
    ['Copper Lane U16','#E76F51',8,3,3,2,'+1',12,''],
    ['Westmere Sporting U16','#264653',8,3,1,4,'-2',10,''],
    ['Ashby Vale U16','#8D6A9F',8,2,2,4,'-4',8,''],
    ['Holloway Park U16','#F4A261',8,2,1,5,'-6',7,'cut'],
    ['Saltmarsh Town U16','#457B9D',8,1,3,4,'-7',6,'rz'],
    ['Brindle United U16','#6D597A',8,1,0,7,'-8',3,'rz'],
  ];
  const tbl = `<table><tr><th style="text-align:left">#</th><th style="text-align:left">Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>${rows.map((r,i)=>`<tr class="${r[8]}"><td>${i+1}${i<2?' <span class="up" style="font-size:9px">▲</span>':i>7?' <span class="down" style="font-size:9px">▼</span>':''}</td><td class="cl" style="max-width:140px"><span class="dot" style="display:inline-block;background:${r[1]};margin-right:6px"></span>${r[0]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]}</td><td>${r[6]}</td><td>${r[7]}</td></tr>`).join('')}</table>`;
  const body = `<div class="header" style="padding-bottom:16px"><div class="status"><span>9:41</span><span>●●● ▮</span></div>
   <div class="navbar"><div class="back">‹ League</div><div style="flex:1"></div><div class="back" style="color:${C.fgOnDark};opacity:.8;font-size:13px">Squad ›</div></div>
   <div class="row" style="gap:12px"><div style="width:6px;height:58px;border-radius:3px;background:${DEPT.Youth}"></div>
    <div style="flex:1"><div class="kicker" style="color:${C.accent}">YOUTH LEAGUE · DIVISION 7 · SEASON 4</div>
     <div style="font-weight:700;font-size:24px;color:${C.fgOnDark}">Youth A</div>
     <div class="row" style="margin-top:4px"><span style="font-size:12px;color:${C.fgOnDark};opacity:.75">Form</span><div class="form"><div class="res W">W</div><div class="res W">W</div><div class="res D">D</div><div class="res W">W</div><div class="res W">W</div></div></div></div>
    <div style="text-align:right;color:${C.fgOnDark}"><div style="font-weight:700;font-size:30px;line-height:32px">1st</div><div style="font-size:12px;opacity:.75">19 pts · 6 to play</div></div></div>
   <div class="row" style="margin-top:12px;gap:6px">
    ${[['STRENGTH','31.4'],['AVG LEVEL','6.2'],['PLAYERS','13/15']].map(([l,v])=>`<div style="flex:1;background:${C.navySoft};border-radius:12px;padding:8px 10px"><div class="hl" style="font-size:9px">${l}</div><div class="hv" style="font-size:15px">${v}</div></div>`).join('')}</div></div>
  <div class="content">
   <div class="seg"><div class="on">Table</div><div>Fixtures</div><div>History</div></div>
   <div class="card" style="gap:6px"><div class="row"><div style="flex:1"><div class="ck">AFTER MATCHDAY 8</div><div class="h">Division 7 table</div></div><span class="tag" style="background:${C.goldSoft}">TITLE RACE</span></div>
     ${tbl}
     <div class="row" style="gap:14px;font-size:11px;font-weight:500;color:${C.mutedFg};flex-wrap:wrap"><span class="row" style="gap:5px"><i style="width:4px;height:12px;background:${C.turfDark};border-radius:2px;display:inline-block"></i>▲ Top 2 promoted</span><span class="row" style="gap:5px"><i style="width:4px;height:12px;background:${C.destructive};border-radius:2px;display:inline-block"></i>▼ Bottom 2 relegated</span></div></div>
   <div class="card"><div class="row"><div style="flex:1"><div class="ck">NEXT UP · MATCHDAY 9</div><div class="h">vs Pellbrook Academy U16</div></div><span style="font-weight:700;font-size:15px">3:42</span></div>
     <div class="row" style="justify-content:space-between;background:${C.bg};border-radius:12px;padding:10px"><span style="font-size:13px;font-weight:500">Win chance</span><span style="font-weight:700;font-size:18px;color:${C.turfDark}">64%</span></div>
     <div class="muted" style="font-size:12px">A win and a Northgate slip seals the title with 4 to play.</div></div>
   <div class="card"><div><div class="ck">RECENT</div><div class="h">Results</div></div>
     ${[['W','3–0','Northgate Rovers U16','MD 8'],['W','2–1','Ashby Vale U16','MD 7'],['D','1–1','Copper Lane U16','MD 6']].map(([r,s,o,m])=>`<div class="row" style="min-height:44px;border-top:1px solid ${C.border}"><div class="res ${r}">${r}</div><div style="flex:1;font-weight:600;font-size:14px">${s} vs ${o}</div><span class="muted" style="font-size:12px">${m}</span></div>`).join('')}</div>
  </div>` + tabbar;
  fs.writeFileSync(path.join(OUT,'team-detail.html'), page('Team detail – Youth A', body));
}

// ---------- 4. Trophy cabinet ----------
{
  const cup = (col, big) => `<svg width="${big?40:34}" height="${big?40:34}" viewBox="0 0 24 24"><path d="M7 3h10v6a5 5 0 01-10 0zM7 5H4a3 3 0 003 4.5M17 5h3a3 3 0 01-3 4.5" fill="${col}" stroke="${C.text}" stroke-width="1.2" stroke-linejoin="round"/><path d="M12 14v4M8 21h8M9 18h6v3H9z" fill="${col}" stroke="${C.text}" stroke-width="1.2"/></svg>`;
  const medal = (col) => `<svg width="34" height="34" viewBox="0 0 24 24"><path d="M8 2l2 7M16 2l-2 7" stroke="${C.text}" stroke-width="1.4"/><circle cx="12" cy="15" r="6" fill="${col}" stroke="${C.text}" stroke-width="1.2"/><text x="12" y="18" font-size="7" font-weight="700" text-anchor="middle" fill="${C.text}" font-family="Inter">▲</text></svg>`;
  const T = (icon,t,s,locked) => `<div class="trophy ${locked?'locked':''}">${icon}<div class="tt" ${locked?`style="color:${C.unavailableFg}"`:''}>${t}</div><div class="ts">${s}</div></div>`;
  const shelf = (dept, count, items) => `<div class="card" style="gap:8px"><div class="row"><span class="stripe" style="background:${DEPT[dept]};height:18px"></span><div style="flex:1" class="h">${dept}</div><span style="font-weight:600;font-size:12px;color:${C.mutedFg}">${count}</span></div><div class="grid3">${items}</div></div>`;
  const body = header({ title:'LEAGUE · SENIOR DIV 14', cash:'$48.6K', net:'+$1.9K/min', md:9, clock:'3:42', frac:.26 }) + `
  <div class="content">
   <div class="seg"><div>Matchday</div><div class="on">Trophies</div></div>
   <div class="card dark"><div class="kicker" style="color:${C.accent}">TROPHY CABINET · 4 SEASONS</div>
     <div class="row" style="gap:6px">${[['TITLES','6'],['PROMOTIONS','7'],['MATCHES','312']].map(([l,v])=>`<div style="flex:1;background:${C.navySoft};border-radius:12px;padding:8px 10px"><div class="hl" style="font-size:9px">${l}</div><div class="hv" style="font-size:20px">${v}</div></div>`).join('')}</div>
     <div style="font-size:12px;opacity:.75">Latest: Children A · Local League Div 4 champions, Season 3</div></div>
   ${shelf('Senior','1 trophy', T(medal('#E9EEF6'),'Promoted','Pro League Div 15 · S3') + T(cup(C.unavailable),'Div 14 title','Not won yet',true) + T(cup(C.unavailable),'National Cup','Coming later',true))}
   ${shelf('Talent','1 trophy', T(cup('#D8DDE6'),'Runners-up','Talent League Div 7 · S3') + T(cup(C.unavailable),'Div 6 title','Not won yet',true) + '<div></div>')}
   ${shelf('Youth','3 trophies', T(cup(C.accent),'Champions','Youth League Div 9 · S2') + T(cup(C.accent),'Champions','Youth League Div 8 · S3') + T(medal('#E9EEF6'),'Promoted','Youth B · Div 10 · S3'))}
   ${shelf('Children','6 trophies', T(cup(C.accent),'Champions','Local League Div 5 · S1') + T(cup(C.accent),'Champions','Local League Div 4 · S3') + T(cup(C.accent),'Champions','Children C · Div 5 · S3') + `<div class="trophy" style="justify-content:center;background:${C.bg}"><div style="font-weight:700;font-size:15px">+3</div><div class="ts">Show all</div></div>`)}
   <div class="card"><div><div class="ck">CLUB RECORDS</div><div class="h">Record book</div></div>
     ${[['Biggest win','Children C 9–0 Holloway Park Kids','S3 MD 4'],['Longest unbeaten run','Youth A · 14 matches','S2–S3'],['Top scorer, all teams','Mika Danvers · 41 goals','Children → Talent'],['Highest Senior finish','5th · Pro League Div 14','S4']].map(([a,b,c2])=>`<div class="row" style="min-height:44px;border-top:1px solid ${C.border}"><div style="flex:1"><div style="font-size:11px;font-weight:600;color:${C.mutedFg};letter-spacing:.4px">${a.toUpperCase()}</div><div style="font-weight:600;font-size:14px">${b}</div></div><span class="muted" style="font-size:12px">${c2}</span></div>`).join('')}</div>
  </div>` + tabbar;
  fs.writeFileSync(path.join(OUT,'trophy-cabinet.html'), page('Trophy cabinet', body));
}
console.log('html written');

// ---------- 5. Department page (Squad tab · Youth) ----------
{
  const tabbarSquad = mkTabbar('Squad');
  const rows = [
    ['Harbourside A','#1E5AA8',8,19,'pz me'],['Northgate Rovers U16','#C1121F',8,15,'pz cut'],['Pellbrook Academy U16','#2A9D8F',8,14,''],
    ['Fenwick Athletic U16','#6A4C93',8,13,''],['Copper Lane U16','#E76F51',8,12,'']];
  const mini = `<table><tr><th style="text-align:left">#</th><th style="text-align:left">Club</th><th>P</th><th>Pts</th></tr>${rows.map((r,i)=>`<tr class="${r[4]}"><td>${i+1}</td><td class="cl" style="max-width:200px"><span class="dot" style="display:inline-block;background:${r[1]};margin-right:6px"></span>${r[0]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</table>`;
  const body = header({ title:'SQUAD · YOUTH', cash:'$48.6K', net:'+$1.9K/min', md:9, clock:'3:42', frac:.26 }) + `
  <div class="content">
   <div class="seg"><div>Children</div><div class="on">Youth</div><div>Talent</div><div>Academy</div><div>Senior</div></div>
   <div class="card dark" style="gap:8px"><div class="row" style="gap:12px"><div style="width:6px;height:52px;border-radius:3px;background:${DEPT.Youth}"></div>
     <div style="flex:1"><div class="kicker" style="color:${C.accent}">YOUTH LEAGUE · 8v8 · SEASON 4</div>
     <div style="font-weight:700;font-size:21px">2 teams · 19 players</div>
     <div style="font-size:12px;opacity:.8">Next matchday in 3:42 · both teams play</div></div></div>
     <div class="row" style="gap:6px">
      <div style="flex:1;background:${C.navySoft};border-radius:12px;padding:8px 10px"><div class="hl" style="font-size:9px">YOUTH A · DIV 7</div><div class="row" style="gap:6px"><span class="hv" style="font-size:16px">1st</span><div class="form"><div class="res W">W</div><div class="res W">W</div><div class="res D">D</div></div></div></div>
      <div style="flex:1;background:${C.navySoft};border-radius:12px;padding:8px 10px"><div class="hl" style="font-size:9px">YOUTH B · DIV 10</div><div class="row" style="gap:6px"><span class="hv" style="font-size:16px">6th</span><div class="form"><div class="res D">D</div><div class="res L">L</div><div class="res W">W</div></div></div></div></div></div>
   <div class="card" style="gap:8px">
     <div class="row"><div style="flex:1"><div class="ck">YOUR LEAGUE TABLES</div><div class="h">Youth League</div></div></div>
     <div class="seg"><div class="on">Youth A · Div 7</div><div>Youth B · Div 10</div></div>
     ${mini}
     <div class="row" style="justify-content:space-between"><span style="font-size:11px;font-weight:500;color:${C.mutedFg}"><b class="up">▲</b> Top 2 up · <b class="down">▼</b> bottom 2 down</span><span style="font-weight:600;font-size:13px;color:${C.primary}">Full table &amp; fixtures ›</span></div>
     <div class="row" style="min-height:44px;border-top:1px solid ${C.border}"><span class="muted" style="font-size:12px;width:52px">NEXT</span><span style="flex:1;font-weight:600;font-size:14px">vs Pellbrook Academy U16</span><span style="font-weight:700;color:${C.turfDark}">64%</span></div></div>
   <div class="card" style="border-color:${C.destructive};background:${C.coralSoft};gap:8px">
     <div class="row"><div style="flex:1"><div class="ck" style="color:${C.destructive}">⚠ WALKOVER RISK · YOUTH B</div><div class="h">Only 6 of 8 players</div></div><span style="font-weight:700;font-size:20px">6/8</span></div>
     <div style="font-size:13px;line-height:18px">If Youth B is still short at kick-off it loses <b>0–3 by walkover</b>. Promote two Children players to fill the squad.</div>
     <div class="row" style="gap:8px"><div class="btn primary" style="flex:1;font-size:14px">Promote from Children</div><div class="btn ghost" style="flex:1;font-size:14px">Players ›</div></div></div>
   <div class="seg"><div class="on">Players</div><div>Teams</div></div>
   <div class="card" style="gap:4px"><div class="muted" style="font-size:12px">Existing player list continues below (unchanged)…</div>
     ${[['Mika Danvers','Lv 7 · Youth A · ready for Talent'],['Theo Brannick','Lv 6 · Youth A'],['Ola Westgaard','Lv 5 · Youth B']].map(([n,d],i)=>`<div class="row" style="min-height:48px;border-top:${i?'1px solid '+C.border:'none'}"><div style="width:34px;height:34px;border-radius:17px;background:${DEPT.Youth};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px">${[7,6,5][i]}</div><div style="flex:1"><div style="font-weight:600;font-size:14px">${n}</div><div class="muted" style="font-size:12px">${d}</div></div></div>`).join('')}</div>
  </div>` + tabbarSquad;
  fs.writeFileSync(path.join(OUT,'department-youth.html'), page('Department page – Youth (Squad tab)', body));
}
console.log('dept written');
