import { chrome, page, writeOut, hdr, subhdr, tabs, status, crest, ic, bigcup, asset } from './lib.mjs';

const css = `
.band{display:flex;align-items:center;gap:6px;padding:5px 0;border-top:1px solid var(--border)}
.band:first-of-type{border-top:0}
.bl{width:62px;flex:none}
.bl b{display:block;font-size:13px}.bl span{font-size:11px;color:var(--mutedFg);font-weight:600}
.tm{display:flex;align-items:center;gap:3px;font-size:11.5px;font-weight:600;background:var(--muted);border-radius:10px;padding:4px 7px 4px 5px;white-space:nowrap}
.tm.me{background:var(--goldSoft);box-shadow:inset 0 0 0 1.5px var(--gold)}
.tm i{font-style:normal;font-size:11px;color:var(--mutedFg);font-weight:700}
.tie{display:flex;align-items:center;gap:10px}
.tie .side{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}
.vs{font-family:var(--font-display);font-weight:800;font-size:20px;color:rgba(255,255,255,.5)}
.path{display:flex;align-items:flex-start;gap:0;margin-top:10px}
.st{flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;position:relative;text-align:center}
.st:after{content:"";position:absolute;top:17px;left:calc(50% + 18px);right:calc(-50% + 18px);height:2px;background:rgba(255,255,255,.18)}
.st:last-child:after{display:none}
.st.done:after{background:var(--gold)}
.node{width:36px;height:36px;border-radius:99px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;background:rgba(255,255,255,.1);color:rgba(255,255,255,.7);border:2px solid rgba(255,255,255,.18)}
.done .node{background:var(--gold);color:var(--navy);border-color:var(--gold)}
.now .node{background:#fff;color:var(--navy);border-color:var(--gold);box-shadow:0 0 0 4px rgba(244,196,48,.25)}
.st small{font-size:11px;font-weight:700;letter-spacing:.8px;color:rgba(255,255,255,.65)}
.st em{font-style:normal;font-size:12px;font-weight:600}
.br{display:flex;align-items:center;gap:6px;height:36px;font-size:13px;border-top:1px solid var(--border)}
.br .d{font-size:11px;font-weight:700;color:var(--mutedFg);width:44px}
.br .s{font-weight:700;width:36px;text-align:center}
.br .w{font-weight:700}
.br.me{background:var(--goldSoft);margin:0 -10px;padding:0 10px;border-radius:10px;border-top-color:transparent}
.stamp{display:inline-flex;flex-direction:column;align-items:center;border:3px solid var(--gold);border-radius:14px;padding:6px 16px;transform:rotate(-4deg);color:var(--gold)}
.stamp b{font-family:var(--font-display);font-weight:900;font-size:28px;letter-spacing:1px;line-height:1}
.stamp span{font-size:11px;font-weight:800;letter-spacing:2px}
.gk{display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--border);align-items:center}
.gk .n{width:28px;height:28px;border-radius:9px;background:var(--navy);color:var(--gold);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;flex:none}
`;

const T = (name, div, me = false) => `<span class="tm ${me ? 'me' : ''}"><i>D${div}</i>${name}</span>`;

function draw() {
  const bands = [
    ['Band A', 'Div 1–4', [['Harbor', 1], ['Elmwood', 2], ['Granite', 3]]],
    ['Band B', 'Div 5–8', [['Bayview', 5], ['Ashmere', 6], ['Pinecrest', 8]]],
    ['Band C', 'Div 9–12', [['Stonehill', 9], ['Copperbr.', 11], ['Quayside', 12]]],
    ['Band D', 'Div 13–16', [['Millbrook', 13], ['Larkspur', 15], ['Tidewell', 16]]],
    ['Band E', 'Div 17–20', [['Coldharb.', 17], ['Hollowm.', 18], ['Ironvale', 20]]],
  ];
  return `<div class="phone" id="cp-01-cup-draw">${hdr({ kicker: 'LEAGUE · DIV 14', cash: '$14,820', net: '+$402/min', md: 'MATCHDAY 373', t: '3:12' })}
  <div class="body">
    <div class="seg"><div>Matchday</div><div class="on">Cup</div><div>History</div></div>
    <div class="card navy" style="padding:14px">
      <div class="rowx"><div><div class="kicker">Challenge Cup · S31 · Round of 16</div><div class="h2">The draw is made</div></div><div class="sp"></div><div style="margin-top:-4px">${bigcup('gold', 34)}</div></div>
      <div class="tie" style="margin-top:10px">
        <div class="side">${crest(42)}<b style="font-size:14px">Testbridge Rovers</b><span class="chip" style="background:rgba(255,255,255,.12);color:#fff">DIV 14 · HOME</span></div>
        <div class="vs">vs</div>
        <div class="side">${crest(42, '#2F5BD3', '#FFFBF0', 'AH')}<b style="font-size:14px">Ashmere Harriers</b><span class="chip" style="background:rgba(255,255,255,.12);color:#fff">DIV 6</span></div></div>
      <div class="rowx" style="margin-top:12px;font-size:13px"><span class="chip gold">UNDERDOG · 31%</span><span class="muted" style="font-size:12px">Plays in 2 matchdays</span></div>
      <div class="muted" style="font-size:12px;margin-top:8px">Lower-ranked club hosts · $900 per round won + home gate</div>
    </div>
    <div class="card" style="padding:10px 14px">
      <div class="rowx" style="margin-bottom:4px"><div class="kicker">16 clubs · you + 3 per band</div><div class="sp"></div><span class="chip gold">YOU · BAND D</span></div>
      ${bands.map(([b, d, ts]) => `<div class="band" ${b === 'Band D' ? 'style="background:var(--goldSoft);margin:0 -14px;padding:5px 14px;border-top-color:transparent"' : ''}><div class="bl"><b>${b}</b><span>${d}</span></div><div style="display:flex;gap:4px">${ts.map(([n, v, me]) => T(n, v, me)).join('')}</div></div>`).join('')}
    </div>
  </div>${tabs('League')}</div>`;
}

function bracket() {
  const r16 = [['Testbridge', 14, 2, 1, 'Ashmere H.', 6, 'me'], ['Harbor Utd', 1, 3, 0, 'Ironvale', 20], ['Coldharbour', 17, 1, 2, 'Granite C.', 3], ['Larkspur', 15, 0, 1, 'Bayview', 5], ['Tidewell', 16, 2, 2, 'Elmwood', 2, '', 'Tidewell on pens'], ['Quayside', 12, 1, 0, 'Millbrook', 13], ['Hollowmere', 18, 0, 2, 'Pinecrest', 8], ['Stonehill', 9, 1, 0, 'Copperbrook', 11]];
  return `<div class="phone" id="cp-02-cup-bracket">${subhdr('Challenge Cup', 'SEASON 31 · QUARTER-FINALS NEXT')}
  <div class="body">
    <div class="card navy" style="padding:14px 10px 12px">
      <div class="kicker" style="padding-left:4px">Your path to the final</div>
      <div class="path">
        <div class="st done"><div class="node">${ic.check}</div><small>R16</small><em>2–1 vs D6</em></div>
        <div class="st now"><div class="node">QF</div><small>NEXT · R6</small><em>Granite C. · D3</em></div>
        <div class="st"><div class="node">SF</div><small>ROUND 9</small><em>—</em></div>
        <div class="st"><div class="node" style="padding:6px">${bigcup('ghost', 16)}</div><small>FINAL · R12</small><em>—</em></div>
      </div>
    </div>
    <div class="card" style="padding:10px">
      <div class="rowx" style="padding:0 0 6px"><div class="kicker">Round of 16 · results</div><div class="sp"></div><span class="chip">8 TIES</span></div>
      ${r16.map(([a, da, ga, gb, b, db, me, pen]) => `<div class="br ${me ? 'me' : ''}"><span class="d">D${da}</span><span class="${ga > gb || pen?.startsWith(a) ? 'w' : ''}" style="flex:1">${a}</span><span class="s tn">${ga}–${gb}</span><span class="${gb > ga ? 'w' : ''}" style="flex:1;text-align:right">${b}</span><span class="d" style="text-align:right">D${db}</span></div>`).join('')}
      <div class="muted" style="font-size:12px;padding-top:8px">Tidewell (D16) beat Elmwood (D2) on penalties. Upsets marked in Club History.</div>
    </div>
  </div>${tabs('League')}</div>`;
}

function giantKilling() {
  return `<div class="phone dark" id="cp-03-giant-killing" style="background:radial-gradient(110% 60% at 50% 30%,#22386a 0%,#0D172E 62%)">${status()}
  <div style="position:absolute;inset:0 0 auto 0;height:300px;opacity:.22"><img src="${asset('close-100h-md.jpg')}" style="width:100%;height:100%;object-fit:cover;object-position:50% 70%"></div>
  <div style="position:absolute;left:0;right:0;top:150px;height:160px;background:linear-gradient(transparent,#0D172E)"></div>
  <div style="position:relative;z-index:2;padding:0 22px;display:flex;flex-direction:column;align-items:center;text-align:center;flex:1">
    <div class="chip" style="background:rgba(255,255,255,.12);color:#fff;margin-top:10px">CHALLENGE CUP · ROUND OF 16</div>
    <div style="margin-top:22px" class="stamp"><span>CUP SHOCK</span><b>GIANT KILLING</b></div>
    <div class="rowx" style="gap:16px;margin-top:22px">
      <div style="width:100px">${crest(52)}<div style="font-size:13px;font-weight:700;margin-top:6px">Testbridge</div><div style="font-size:12px;color:rgba(255,255,255,.65)">Div 14</div></div>
      <div class="big tn" style="font-size:52px">2–1</div>
      <div style="width:100px;opacity:.75">${crest(52, '#2F5BD3', '#FFFBF0', 'AH')}<div style="font-size:13px;font-weight:700;margin-top:6px">Ashmere H.</div><div style="font-size:12px;color:rgba(255,255,255,.65)">Div 6</div></div></div>
    <div style="font-size:16px;font-weight:600;margin-top:16px;line-height:1.4">Eight divisions apart. The biggest cup upset in club history.</div>
    <div style="font-size:13px;color:rgba(255,255,255,.7);margin-top:6px;display:flex;gap:5px;align-items:center">${ic.ball} Valdemar Lund 54', 88' · 1,240 at Testbridge Park</div>
    <div style="width:100%;margin-top:18px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:12px 14px;text-align:left;font-size:14px">
      <div class="rowx" style="padding:3px 0"><span style="flex:1">Round won</span><b class="tn">+$900</b></div>
      <div class="rowx" style="padding:3px 0"><span style="flex:1">Home gate</span><b class="tn">+$1,180</b></div>
      <div class="rowx" style="padding:3px 0"><span style="flex:1">Giant-killing bonus · 2 bands up</span><b class="tn" style="color:var(--gold)">+$2,990</b></div>
      <div class="hr"></div>
      <div class="rowx" style="font-size:13px;color:var(--mint)">${ic.check}<span>Saved to Club History › Cup · record set</span></div>
    </div>
    <div style="width:100%;margin-top:10px;display:flex;align-items:center;gap:10px;font-size:13px;text-align:left;color:rgba(255,255,255,.8)"><span class="chip" style="background:rgba(255,255,255,.12);color:#fff">NEXT</span>Quarter-final vs Granite Celtic (Div 3) · round 6</div>
    <div class="sp"></div>
    <div class="btn gold" style="width:100%">Continue</div>
    <div class="btn line" style="width:100%;margin:12px 0 40px">${ic.share}&nbsp;Share the result</div>
  </div>${chrome()}</div>`;
}

function cupHistory() {
  return `<div class="phone" id="cp-04-cup-history-entry">${subhdr('Cup history', 'CLUB HISTORY')}
  <div class="body">
    <div class="card navy" style="padding:14px"><div class="rowx" style="gap:14px"><div>${bigcup('silver', 48)}</div><div style="flex:1"><div class="kicker">Best run</div><div class="h2">Semi-final · Season 31</div><div class="muted" style="font-size:12px">Lost 0–1 to Harbor United (Div 1)</div></div></div>
      <div class="rowx" style="margin-top:12px;gap:8px"><div style="flex:1;text-align:center"><div class="big tn" style="font-size:22px">0</div><div class="muted" style="font-size:11px;letter-spacing:1px;font-weight:700">TITLES</div></div><div style="flex:1;text-align:center"><div class="big tn" style="font-size:22px">9</div><div class="muted" style="font-size:11px;letter-spacing:1px;font-weight:700">TIES WON</div></div><div style="flex:1;text-align:center"><div class="big tn" style="font-size:22px;color:var(--gold)">3</div><div class="muted" style="font-size:11px;letter-spacing:1px;font-weight:700">GIANT KILLINGS</div></div></div></div>
    <div class="card" style="padding:12px 14px">
      <div class="kicker">Greatest giant killings</div>
      <div class="gk" style="border-top:0"><div class="n">1</div><div style="flex:1"><b style="font-size:14px">2–1 vs Ashmere Harriers</b><div class="muted" style="font-size:12px">S31 · Round of 16 · Div 14 beat Div 6 · Lund 2</div></div><span class="chip gold">8 DIVS</span></div>
      <div class="gk"><div class="n">2</div><div style="flex:1"><b style="font-size:14px">1–0 vs Stonehill Wanderers</b><div class="muted" style="font-size:12px">S24 · Quarter-final · Div 17 beat Div 11</div></div><span class="chip gold">6 DIVS</span></div>
      <div class="gk"><div class="n">3</div><div style="flex:1"><b style="font-size:14px">3–3 (4–2 pens) vs Quayside</b><div class="muted" style="font-size:12px">S19 · Round of 16 · Div 19 beat Div 15</div></div><span class="chip gold">4 DIVS</span></div>
    </div>
    <div class="card" style="padding:12px 14px">
      <div class="kicker">Season by season</div>
      ${[['S31', 'Semi-final', 'Harbor Utd 0–1', 'gold'], ['S30', 'Round of 16', 'Granite C. 0–2', ''], ['S29', 'Quarter-final', 'Elmwood 1–3', '']].map(([s, r, x, g]) => `<div class="rowx" style="height:38px;border-top:1px solid var(--border);font-size:14px"><b style="width:40px">${s}</b><span style="flex:1">${r}</span><span class="muted" style="font-size:12px">${x}</span></div>`).join('')}
    </div>
  </div>${tabs('League')}</div>`;
}

writeOut('cup.html', page([draw(), bracket(), giantKilling(), cupHistory()].join('\n'), css));
