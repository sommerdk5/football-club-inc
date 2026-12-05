import { chrome, page, writeOut, hdr, subhdr, tabs, status, crest, ic, cup, bigcup, plate, medal, asset } from './lib.mjs';

const flag = (cc) => `<img src="../../../../artifacts/club-empire/assets/flags/${cc}.png" style="width:20px;height:14px;border-radius:3px;object-fit:cover;box-shadow:0 0 0 1px rgba(20,33,61,.12);flex:none">`;

const css = `
.foil{background:linear-gradient(100deg,#B8860B 0%,#FFE38A 28%,#F4C430 50%,#FFF3C4 62%,#C99A0E 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.heritage{background:radial-gradient(130% 90% at 100% 0%,rgba(255,240,191,.16),transparent 55%),linear-gradient(180deg,#1A2A4D,#0E1830);color:var(--c-chalk-2);border-radius:20px;padding:14px 16px;position:relative;overflow:hidden;box-shadow:0 3px 0 #0E1830}
.heritage:after{content:"";position:absolute;right:-30px;top:-30px;width:140px;height:140px;border-radius:50%;border:1px solid rgba(244,196,48,.18);box-shadow:0 0 0 14px rgba(244,196,48,.04),0 0 0 28px rgba(244,196,48,.03)}
.chap{display:flex;gap:0;margin-top:12px;position:relative}
.chap>div{flex:1;position:relative;padding-top:16px}
.chap>div:before{content:"";position:absolute;top:5px;left:0;right:0;height:2px;background:rgba(255,255,255,.18)}
.chap>div.d:before{background:var(--gold)}
.chap>div:after{content:"";position:absolute;top:0;left:0;width:12px;height:12px;border-radius:50%;background:#0E1830;border:2px solid rgba(255,255,255,.35)}
.chap>div.d:after{background:var(--gold);border-color:var(--gold)}
.chap>div.now:after{background:#fff;border-color:var(--gold);box-shadow:0 0 0 4px rgba(244,196,48,.25)}
.chap b{display:block;font-size:12px;line-height:15px}
.chap span{font-size:11px;color:var(--c-navy-300);font-weight:600}
.tile{background:var(--chalk);border:1px solid var(--border);border-radius:20px;box-shadow:var(--edge-card);padding:12px 14px;position:relative;overflow:hidden}
.tile .tt{font:700 17px/22px var(--font-ui)}
.tile .ts{font:500 13px/18px var(--font-ui);color:var(--mutedFg)}
.tile .go{position:absolute;right:12px;top:12px;color:var(--mutedFg)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.shelf{background:linear-gradient(180deg,#1A2A4D 0%,#14213D 70%,#0E1830 100%);border-radius:20px;padding:12px 12px 0;position:relative;overflow:hidden;color:var(--c-chalk-2);box-shadow:0 3px 0 #0E1830}
.shelf .lights{position:absolute;inset:0;background:radial-gradient(60px 90px at 18% 0%,rgba(255,240,191,.22),transparent),radial-gradient(60px 90px at 50% 0%,rgba(255,240,191,.18),transparent),radial-gradient(60px 90px at 82% 0%,rgba(255,240,191,.22),transparent);pointer-events:none}
.ledge{height:12px;margin:0 -12px;background:linear-gradient(180deg,#3A4C7A,#24345E);box-shadow:0 -1px 0 rgba(255,255,255,.15)}
.tro{display:flex;flex-direction:column;align-items:center;gap:2px;position:relative}
.tro .x{position:absolute;top:-4px;right:-8px;background:var(--gold);color:var(--navy);font:800 11px/1 var(--font-ui);padding:3px 5px;border-radius:7px}
.tro .l{font:700 11px/13px var(--font-ui);text-align:center;margin-top:4px;color:var(--c-chalk-2)}
.tro .s{font:600 11px/13px var(--font-ui);color:var(--c-navy-300);text-align:center}
.ghost{opacity:.45;filter:grayscale(1)}
.tier{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border-radius:6px;font:800 10.5px/1 var(--font-ui);letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.t-serv{background:var(--muted);color:var(--navy);box-shadow:inset 0 0 0 1px #C9C9B0}
.t-leg{background:var(--goldSoft);color:var(--goldText);box-shadow:inset 0 0 0 1px #E7C860}
.t-ocl{background:var(--club);color:var(--club2);box-shadow:inset 0 0 0 1px #5b1f6b}
.t-icon{background:var(--c-elite);color:var(--navy);box-shadow:0 0 0 1px #C99A0E}
.pitch{position:relative;height:318px;border-radius:20px;overflow:hidden;background:repeating-linear-gradient(0deg,#2a8a4c 0 30px,#2f9652 30px 60px);box-shadow:0 3px 0 #12592F;border:1px solid #12592F}
.pitch .lines{position:absolute;inset:10px;border:2px solid rgba(255,255,255,.45);border-radius:6px}
.pitch .lines:before{content:"";position:absolute;left:0;right:0;top:50%;border-top:2px solid rgba(255,255,255,.45)}
.pitch .lines:after{content:"";position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px;border:2px solid rgba(255,255,255,.45);border-radius:50%}
.pl{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;width:84px}
.pl .p{width:38px;height:43px;background:linear-gradient(180deg,#1A2A4D,#0E1830);clip-path:polygon(50% 0,100% 14%,100% 70%,50% 100%,0 70%,0 14%);display:flex;align-items:center;justify-content:center;font:700 17px/1 var(--font-display);color:var(--gold);position:relative}
.pl.icon .p{background:var(--c-elite);color:var(--navy)}
.pl.empty .p{background:rgba(255,255,255,.18);color:rgba(255,255,255,.8)}
.pl .n{margin-top:3px;font:700 11px/13px var(--font-ui);color:#fff;background:rgba(14,24,48,.72);padding:2px 6px;border-radius:6px;white-space:nowrap}
.lrow{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid #E8E6D2;min-height:64px}
.lv{width:44px;height:44px;border-radius:50%;flex:none;display:grid;place-items:center;font:700 20px/1 var(--font-display);background:var(--navy);color:var(--gold);box-shadow:0 0 0 3px #fff,0 0 0 4px var(--border)}
.lv.g{background:var(--gold);color:var(--navy)}
.pos{display:inline-flex;height:18px;padding:0 5px;border-radius:5px;font:800 10.5px/18px var(--font-ui);background:#fff;box-shadow:inset 0 0 0 1px var(--border);color:var(--navy)}
.rec{display:flex;gap:12px;align-items:center;padding:11px 0;border-top:1px solid #E8E6D2}
.rec .v{width:76px;flex:none;font:700 32px/1 var(--font-display);text-align:center}
.rec .t{font:700 15px/19px var(--font-ui)}
.rec .s{font:500 13px/17px var(--font-ui);color:var(--mutedFg)}
.sea{display:flex;align-items:center;gap:10px;height:46px;border-top:1px solid #E8E6D2;font-size:14px}
.dvb{width:46px;height:26px;border-radius:7px;font:800 11px/26px var(--font-ui);text-align:center;letter-spacing:.04em;flex:none}
.d1{background:var(--c-tier-1);color:var(--c-tier-1-ink)}.d2{background:var(--c-tier-2);color:var(--navy)}.d3{background:var(--c-tier-3);color:var(--navy)}.d4{background:var(--c-tier-4);color:var(--c-tier-4-ink)}
.eh{display:flex;align-items:center;gap:10px;margin:4px 0 2px}
.eh .num{font:700 13px/1 var(--font-ui);background:var(--navy);color:var(--gold);padding:5px 8px;border-radius:8px}
.input{height:44px;border-radius:14px;background:var(--chalk);border:1px solid var(--border);display:flex;align-items:center;gap:8px;padding:0 12px;color:var(--mutedFg);font-size:15px}
.fchips{display:flex;gap:6px;overflow:hidden}
.fchip{height:36px;padding:0 12px;border-radius:12px;background:var(--muted);font:600 13px/36px var(--font-ui);white-space:nowrap}
.fchip.on{background:var(--navy);color:#fff}
.plaque{border-radius:18px;padding:16px;background:linear-gradient(180deg,#1A2A4D,#0E1830);color:var(--c-chalk-2);position:relative;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.plaque:before{content:"";position:absolute;inset:6px;border:1.5px solid rgba(244,196,48,.55);border-radius:13px;pointer-events:none}
.plaque:after{content:"";position:absolute;inset:10px;border:1px solid rgba(244,196,48,.25);border-radius:10px;pointer-events:none}
.opt{display:flex;align-items:center;gap:10px;min-height:46px;border-top:1px solid #E8E6D2;font-size:15px}
.radio{width:22px;height:22px;border-radius:50%;border:2px solid var(--border);flex:none}
.radio.on{border:7px solid var(--turf)}
.jour{display:flex;align-items:flex-start;margin-top:8px}
.jour>div{flex:1;display:flex;flex-direction:column;align-items:center;position:relative;font:600 11px/13px var(--font-ui);color:var(--c-navy-300);text-align:center}
.jour>div:before{content:"";position:absolute;top:14px;left:50%;width:100%;height:3px;background:var(--jc,#3A4C7A)}
.jour>div:last-child:before{display:none}
.jour i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font:800 13px/1 var(--font-ui);font-style:normal;color:#fff;position:relative;z-index:1;margin-bottom:4px}
.jour b{color:var(--c-chalk-2);font-size:12px}
.ros{display:flex;flex-direction:column;align-items:center;text-align:center;flex:1;font:700 12px/15px var(--font-ui)}
.shelf .kicker,.heritage .kicker{color:var(--gold)}
.sheet .kicker{color:var(--turf)}
.ros small{font:500 11px/14px var(--font-ui);color:var(--c-navy-300)}
`;

const tierChip = (t) => ({ servant: '<span class="tier t-serv">Club servant</span>', legend: '<span class="tier t-leg">★ Club legend</span>', ocl: '<span class="tier t-ocl">★ One-club legend</span>', icon: '<span class="tier t-icon">✦ Icon</span>' })[t];

// ---------------------------------------------------------------- HUB (100 h)
function hub100() {
  return `<div class="phone" id="ch-01-hub-100h">${hdr({ kicker: 'LEAGUE · DIV 2', cash: '$701.9K', net: '+$2,071', md: 'MATCHDAY 1205', t: '4:12' })}
  <div class="body" style="gap:10px">
    <div class="seg"><div>Matchday</div><div>Cup</div><div class="on">History</div></div>
    <div class="heritage">
      <div class="kicker">Club History · 121 seasons</div>
      <div style="font:800 24px/30px var(--font-ui);margin-top:2px" class="foil">Chapter 3 · The Div 1 Era</div>
      <div class="muted" style="color:var(--c-navy-300);margin-top:2px">Since Season 47 · 2 league titles · 3 cups</div>
      <div class="chap"><div class="d"><b>The Founding</b><span>Y1–S1</span></div><div class="d"><b>The Climb</b><span>S1–S46</span></div><div class="now"><b>The Div 1 Era</b><span>S47–now</span></div></div>
    </div>
    <div class="shelf" style="padding-bottom:0"><div class="lights"></div>
      <div class="rowx" style="position:relative"><div><div class="kicker">Trophy Room</div><div style="font:700 17px/22px var(--font-ui)">31 senior honours</div></div><div class="sp"></div><span style="color:var(--gold)">${ic.chev}</span></div>
      <div style="display:flex;justify-content:space-around;align-items:flex-end;margin-top:8px;position:relative">
        <div class="tro">${cup('gold', 40)}<span class="x">×2</span></div><div class="tro">${bigcup('gold', 40)}<span class="x">×3</span></div><div class="tro">${cup('silver', 34)}<span class="x">×9</span></div><div class="tro">${plate('bronze', 32)}<span class="x">×17</span></div></div>
      <div class="ledge" style="margin-top:4px"></div></div>
    <div class="grid2">
      <div class="tile"><span class="go">${ic.chev}</span><div class="kicker">Hall of Legends</div><div class="tt" style="margin-top:2px">18 legends</div><div class="ts">Legends XI 11/11</div><div style="margin-top:6px"><span class="tier t-leg" style="background:#FCE0D7;color:var(--destructive);box-shadow:none">2 await induction</span></div></div>
      <div class="tile"><span class="go">${ic.chev}</span><div class="kicker">Club Records</div><div class="tt num" style="font-size:28px;line-height:30px;margin-top:2px">24</div><div class="ts">1 broken this season</div></div>
      <div class="tile"><span class="go">${ic.chev}</span><div class="kicker">Season Archive</div><div class="tt" style="margin-top:2px">121 seasons</div><div class="ts">3 chapters</div></div>
      <div class="tile"><span class="go">${ic.chev}</span><div class="kicker">Former Players</div><div class="tt" style="margin-top:2px">112 players</div><div class="ts">74 homegrown</div></div>
    </div>
    <div class="card" style="padding:10px 14px"><div class="kicker">Latest entry · Season 121</div><div style="font:600 15px/20px var(--font-ui);margin-top:2px">Noé Dupont scores his 100th senior goal</div></div>
  </div>${tabs('League')}</div>`;
}

// ---------------------------------------------------------------- HUB empty (new club)
function hubEmpty() {
  return `<div class="phone" id="ch-02-hub-empty-new-club">${hdr({ kicker: 'LEAGUE · CHILDREN DIV 20', cash: '$26.73', net: '+$15.30', md: 'MATCHDAY 1', t: '3:48', frac: .24 })}
  <div class="body" style="gap:10px">
    <div class="seg"><div>Matchday</div><div>Cup</div><div class="on">History</div></div>
    <div class="heritage">
      <div class="kicker">Club History · Season 1</div>
      <div style="font:800 24px/30px var(--font-ui);margin-top:2px" class="foil">Chapter 1 · The Founding</div>
      <div class="muted" style="color:var(--c-navy-300);margin-top:2px">Every match, trophy and player from today is kept here – for good.</div>
      <div class="chap"><div class="now"><b>The Founding</b><span>today</span></div><div><b style="color:var(--c-navy-300)">?</b><span>&nbsp;</span></div><div><b style="color:var(--c-navy-300)">?</b><span>&nbsp;</span></div></div>
    </div>
    <div class="shelf"><div class="lights"></div>
      <div class="kicker" style="position:relative">Trophy Room</div>
      <div style="display:flex;justify-content:space-around;align-items:flex-end;margin-top:6px;position:relative" class="ghost"><div class="tro">${cup('ghost', 34)}</div><div class="tro">${plate('ghost', 30)}</div><div class="tro">${bigcup('ghost', 34)}</div></div>
      <div style="position:relative;font:600 13px/18px var(--font-ui);text-align:center;margin:6px 0 8px">Your first trophy is waiting: win a youth league.</div>
      <div class="ledge"></div></div>
    <div class="tile"><div class="kicker">Hall of Legends</div><div class="ts" style="color:var(--navy);margin-top:2px">Legends are made over many seasons. These academy players are writing the first chapter:</div>
      <div class="rowx" style="margin-top:8px;gap:8px;font:600 13px var(--font-ui)">${flag('dk')} V. Lund <span class="pos">LV 8</span><span class="sp"></span>${flag('de')} N. Weber <span class="pos">LV 7</span><span class="sp"></span>${flag('kr')} J. Hwang <span class="pos">LV 7</span></div></div>
    <div class="grid2">
      <div class="tile"><div class="kicker">Club Records</div><div class="tt num" style="font-size:28px;color:var(--c-border)">—</div><div class="ts">Set the first record</div></div>
      <div class="tile"><div class="kicker">Season Archive</div><div class="ts" style="margin-top:4px">Season 1 starts when your senior team is ready.</div></div>
    </div>
    <div class="card" style="padding:10px 14px;display:flex;align-items:center;gap:10px"><span style="color:var(--turf)">${ic.sparkle}</span><div style="flex:1;font:600 15px/20px var(--font-ui)">First entry: your first match<div class="muted">Children A · in 3:48</div></div></div>
  </div>${tabs('League')}</div>`;
}

// ---------------------------------------------------------------- HUB 1000 h
function hub1000() {
  return `<div class="phone" id="ch-03-hub-1000h">${hdr({ kicker: 'LEAGUE · DIV 2', cash: '$9.84B', net: '+$1.21M', md: 'MD 12005', t: '2:30', frac: .5 })}
  <div class="body" style="gap:10px">
    <div class="seg"><div>Matchday</div><div>Cup</div><div class="on">History</div></div>
    <div class="heritage">
      <div class="kicker">Club History · 1,001 seasons · 12 chapters</div>
      <div style="font:800 24px/30px var(--font-ui);margin-top:2px" class="foil">Chapter 12 · The Comeback</div>
      <div class="muted" style="color:var(--c-navy-300);margin-top:2px">Relegated in S994 – top of Div 2 again today.</div>
      <div class="chap"><div class="d"><b>The Climb</b><span>S1–S46</span></div><div class="d"><b>First Dynasty</b><span>S47–S133</span></div><div class="d"><b>· · · 8 more</b><span>S134–S993</span></div><div class="now"><b>Comeback</b><span>S994–</span></div></div>
    </div>
    <div class="shelf"><div class="lights"></div>
      <div class="rowx" style="position:relative"><div><div class="kicker">Trophy Room</div><div style="font:700 17px/22px var(--font-ui)">218 senior honours</div></div><div class="sp"></div><span class="chip" style="background:rgba(255,255,255,.1);color:#fff">+1,189 youth</span></div>
      <div style="display:flex;justify-content:space-around;align-items:flex-end;margin-top:8px;position:relative">
        <div class="tro">${cup('gold', 40)}<span class="x">×41</span></div><div class="tro">${bigcup('gold', 40)}<span class="x">×64</span></div><div class="tro">${medal('gold', 26)}<span class="x">×6</span></div><div class="tro">${cup('silver', 34)}<span class="x">×53</span></div></div>
      <div class="ledge" style="margin-top:4px"></div></div>
    <div class="tile" style="padding:12px 14px"><div class="rowx"><div><div class="kicker">Hall of Legends · Legends XI</div><div class="tt">52 inducted · 2 Icons</div></div><div class="sp"></div><span class="go" style="position:static">${ic.chev}</span></div>
      <div class="rowx" style="gap:6px;margin-top:8px">${['AT', 'OL', 'TW', 'PS', 'MK', 'ND', 'JE', 'HP', 'GS', 'LD', 'VL'].map((x, i) => `<div style="width:27px;height:31px;clip-path:polygon(50% 0,100% 14%,100% 70%,50% 100%,0 70%,0 14%);background:${i < 2 ? 'var(--c-elite)' : 'linear-gradient(#1A2A4D,#0E1830)'};color:${i < 2 ? 'var(--navy)' : 'var(--gold)'};font:800 10px/31px var(--font-ui);text-align:center">${x}</div>`).join('')}</div></div>
    <div class="grid2">
      <div class="tile"><span class="go">${ic.chev}</span><div class="kicker">Records</div><div class="tt">31 records</div><div class="ts">Oldest: S88</div></div>
      <div class="tile"><span class="go">${ic.chev}</span><div class="kicker">Former Players</div><div class="tt">1,339</div><div class="ts">+ 4,102 academy</div></div>
    </div>
  </div>${tabs('League')}</div>`;
}

// ---------------------------------------------------------------- TROPHY ROOM
function trophyRoom() {
  const row = (items) => `<div style="display:flex;justify-content:space-around;align-items:flex-end;margin-top:10px;position:relative">${items}</div><div class="ledge" style="margin-top:4px"></div>`;
  return `<div class="phone" id="ch-04-trophy-room">${subhdr('Trophy Room', 'CLUB HISTORY · 100 H')}
  <div class="body" style="gap:10px">
    <div class="shelf" style="padding-bottom:0"><div class="lights"></div>
      <div class="kicker" style="position:relative">Major honours</div>
      ${row(`<div class="tro">${cup('gold', 52)}<span class="x">×2</span><div class="l">Division 1</div><div class="s">S63 · S88</div></div>
        <div class="tro">${bigcup('gold', 50)}<span class="x">×3</span><div class="l">Challenge Cup</div><div class="s">S52 · S88 · S112</div></div>
        <div class="tro ghost">${medal('ghost', 30)}<div class="l" style="color:#fff">Back-to-back</div><div class="s">Not yet</div></div>`)}
      <div class="kicker" style="position:relative;margin-top:12px">The climb · league titles</div>
      ${row(`<div class="tro">${cup('silver', 36)}<span class="x">×9</span><div class="l">Div 2–5</div><div class="s">first S38</div></div>
        <div class="tro">${cup('bronze', 34)}<span class="x">×11</span><div class="l">Div 6–10</div><div class="s">first S22</div></div>
        <div class="tro">${plate('bronze', 30)}<span class="x">×6</span><div class="l">Div 11–20</div><div class="s">first S2</div></div>`)}
    </div>
    <div class="card" style="padding:4px 16px 8px">
      ${[['Youth honours', '967 titles · Academy 612 · Youth 201 · …', '›'], ['Club firsts', '14 of 18 · next: “Back-to-back titles”', '›'], ['Cup history', 'Best: winners ×3 · 6 giant killings', '›']].map(([t, s]) => `<div class="rowx" style="min-height:56px;border-top:1px solid #E8E6D2"><div style="flex:1"><div style="font:700 15px/20px var(--font-ui)">${t}</div><div class="muted">${s}</div></div><span style="color:var(--mutedFg)">${ic.chev}</span></div>`).join('').replace('border-top:1px solid #E8E6D2', 'border-top:0')}
    </div>
  </div>${tabs('League')}</div>`;
}

// ---------------------------------------------------------------- HALL OF LEGENDS
function legends() {
  const xi = [['A. Thorsen', 33, 82, 'icon'], ['O. Lindholm', 67, 82, 'icon'], ['T. Okoro', 13, 58], ['G. Silva', 38, 58], ['L. Dubois', 62, 58], ['M. Kjærgaard', 87, 58], ['T. Whitlock', 13, 36], ['F. Aurand', 38, 36], ['J. Engell', 62, 36], ['K. Brandt', 87, 36], ['R. Castro', 50, 15]];
  return `<div class="phone" id="ch-05-hall-of-legends">${subhdr('Hall of Legends', 'CLUB HISTORY · 18 LEGENDS')}
  <div class="body" style="gap:10px">
    <div class="card" style="padding:10px 14px;display:flex;align-items:center;gap:10px;background:var(--goldSoft);border-color:#E7C860"><span style="color:var(--goldText)">${ic.sparkle}</span><div style="flex:1;font:600 14px/19px var(--font-ui)">2 legends await induction<div class="muted" style="color:var(--goldText)">Paul Schneider · Marcelo de Souza</div></div><div class="btn sm gold">Review</div></div>
    <div class="rowx"><div class="kicker">Legends XI · your pick</div><div class="sp"></div><span class="muted" style="font-weight:700;color:var(--turf)">Edit</span></div>
    <div class="pitch"><div class="lines"></div>
      ${xi.map(([n, x, y, t]) => `<div class="pl ${t || ''}" style="left:${x}%;top:${100 - y}%"><div class="p">${n.split(' ')[1][0]}${n[0]}</div><div class="n">${n}</div></div>`).join('')}
    </div>
    <div class="card" style="padding:2px 14px">
      ${[['A', 'Aksel Thorsen', 'dk', 'S1–S29 · 312 apps · 140 goals', 'icon', 165], ['O', 'Oscar Lindholm', 'dk', 'S41–S70 · 289 apps · 118 goals', 'icon', 162]].map(([a, n, f, s, t, lv], i) => `<div class="lrow" style="${i ? '' : 'border-top:0'}"><div class="lv ${t === 'icon' ? 'g' : ''}">${lv}</div><div style="flex:1;min-width:0"><div class="rowx" style="gap:6px;font:700 16px/20px var(--font-ui)">${n} ${flag(f)}</div><div class="muted">${s}</div></div>${tierChip(t)}</div>`).join('')}
    </div>
  </div>${tabs('League')}</div>`;
}

// ---------------------------------------------------------------- INDUCTION
function induct() {
  const opts = ['Born at Testbridge. Retired a Rover.', 'Thirty-one seasons, one shirt.', 'The heartbeat of the climb.', 'He never let the club down.'];
  return `<div class="phone dark" id="ch-06-induct-legend" style="background:radial-gradient(110% 60% at 50% 18%,#22386a 0%,#0D172E 62%)">${status()}
  <div style="padding:6px 22px 0;position:relative;z-index:2">
    <div class="kicker" style="text-align:center">Hall of Legends · Induction</div>
    <div class="plaque" style="margin-top:12px;text-align:center">
      <div style="display:flex;justify-content:center">${crest(44)}</div>
      <div style="font:700 11px/14px var(--font-ui);letter-spacing:.2em;color:var(--gold);margin-top:6px">INDUCTED · SEASON 121</div>
      <div class="foil" style="font:800 30px/34px var(--font-ui);margin-top:4px">PAUL SCHNEIDER</div>
      <div style="display:flex;justify-content:center;gap:6px;margin-top:6px">${flag('de')}<span class="pos" style="background:transparent;color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.4)">FWD</span><span class="tier t-ocl">★ One-club legend</span></div>
      <div style="display:flex;justify-content:center;gap:20px;margin-top:12px">
        <div><div class="num" style="font-size:30px">204</div><div class="kicker" style="color:var(--c-navy-300)">Senior apps</div></div>
        <div><div class="num" style="font-size:30px">61</div><div class="kicker" style="color:var(--c-navy-300)">Goals</div></div>
        <div><div class="num" style="font-size:30px">Y90–S120</div><div class="kicker" style="color:var(--c-navy-300)">At the club</div></div></div>
      <div style="font:italic 500 16px/22px var(--font-ui);margin-top:12px;color:var(--c-chalk-2)">“Born at Testbridge. Retired a Rover.”</div>
    </div>
  </div>
  <div class="sheet" style="padding-bottom:40px"><div class="grab"></div>
    <div class="kicker">Choose the inscription</div>
    <div style="margin-top:4px">${opts.map((o, i) => `<div class="opt" style="color:var(--navy);${i ? '' : 'border-top:0'}"><span class="radio ${i ? '' : 'on'}"></span>${o}</div>`).join('')}</div>
    <div class="btn gold" style="margin-top:12px">Induct into the Hall of Legends</div>
    <div class="btn ghost" style="margin-top:12px;box-shadow:none;background:transparent;color:var(--mutedFg);min-height:44px">Not now – he stays qualified</div>
  </div>${chrome()}</div>`;
}

// ---------------------------------------------------------------- RECORDS
function records() {
  const r = [
    ['312', 'Most senior appearances', 'Aksel Thorsen · S1–S29', '', ''],
    ['140', 'Most senior goals', 'Aksel Thorsen · S1–S29', '', ''],
    ['17', 'Most goals in a season', 'Noé Dupont · Season 88', '', ''],
    ['11–0', 'Biggest win', 'vs Tidewell Town · Div 18 · S6', '', ''],
    ['54', 'Longest unbeaten run', 'matches · S61–S66', '', ''],
    ['8', 'Biggest giant killing', 'divisions · Div 14 beat Div 6 · S31', 'chip gold', 'CUP'],
    ['9,640', 'Record attendance', 'vs Elmwood United · S118', 'chip turf', 'NEW'],
  ];
  return `<div class="phone" id="ch-07-club-records">${subhdr('Club Records', 'CLUB HISTORY · 24 RECORDS')}
  <div class="body" style="gap:10px">
    <div class="seg" style="height:40px"><div class="on">Senior</div><div>Youth</div><div>Cup</div><div>Club</div></div>
    <div class="card navy" style="padding:12px 16px"><div class="kicker">Record watch</div><div style="font:600 15px/20px var(--font-ui);margin-top:2px">Noé Dupont (104 goals, still playing) is <b style="color:var(--gold)">15 goals</b> from passing Lindholm (118) for #2 all-time.</div></div>
    <div class="card" style="padding:0 16px">
      ${r.map(([v, t, s, cc, cl], i) => `<div class="rec" style="${i ? '' : 'border-top:0'}"><div class="v" style="${v.length > 4 ? 'font-size:26px' : ''}">${v}</div><div style="flex:1;min-width:0"><div class="t">${t}</div><div class="s">${s}</div></div>${cl ? `<span class="${cc}">${cl}</span>` : ''}</div>`).join('')}
    </div>
  </div>${tabs('League')}</div>`;
}

// ---------------------------------------------------------------- SEASON ARCHIVE
function seasons() {
  const s = [['S121', 'd2', 'DIV 2', '2nd', '', 'In progress · R5 of 12', 'Dupont 6'], ['S120', 'd1', 'DIV 1', '6th', 'down', 'Lost playoff to Div 2 runner-up', 'Dupont 11'], ['S119', 'd1', 'DIV 1', '4th', '', 'Cup quarter-final', 'Peng 9'], ['S118', 'd1', 'DIV 1', '3rd', '', 'Record crowd 9,640', 'Dupont 12'], ['S117', 'd1', 'DIV 1', '5th', '', 'Farewell: J. Engell', 'Silva 8']];
  return `<div class="phone" id="ch-08-season-archive">${subhdr('Season Archive', 'CLUB HISTORY · 121 SEASONS')}
  <div class="body" style="gap:10px">
    <div class="eh"><span class="num">3</span><div style="flex:1"><div style="font:700 17px/22px var(--font-ui)">The Div 1 Era</div><div class="muted">S47–now · 2 titles · 3 cups</div></div></div>
    <div class="card" style="padding:0 14px">
      ${s.map(([n, c, d, p, m, note, ts], i) => `<div class="sea" style="${i ? '' : 'border-top:0'}${i === 0 ? ';background:var(--goldSoft);margin:0 -14px;padding:0 14px;border-radius:20px 20px 0 0' : ''}"><b style="width:40px">${n}</b><span class="dvb ${c}">${d}</span><b style="width:34px">${p}</b><span style="width:14px;color:${m === 'down' ? 'var(--destructive)' : 'var(--turf)'}">${m === 'down' ? ic.down : m === 'up' ? ic.up : ''}</span><span style="flex:1;min-width:0;font:500 13px/16px var(--font-ui);color:var(--mutedFg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${note}</span></div>`).join('')}
      ${[['S89–S116', '28 seasons · Cup S112 · best 2nd']].map(([a, b]) => `<div class="sea"><b style="width:86px">${a}</b><span style="flex:1;font:500 13px var(--font-ui);color:var(--mutedFg)">${b}</span><span style="color:var(--mutedFg)">${ic.down}</span></div>`).join('')}
      <div class="sea" style="background:#FFF7DB;margin:0 -14px;padding:0 14px"><b style="width:40px">S88</b><span class="dvb d1">DIV 1</span><b style="width:34px">1st</b><span style="width:14px;color:var(--goldText)">${ic.star}</span><span style="flex:1;font:600 13px var(--font-ui);color:var(--goldText)">Champions + Cup · The Double</span></div>
      <div class="sea"><b style="width:86px">S47–S87</b><span style="flex:1;font:500 13px var(--font-ui);color:var(--mutedFg)">41 seasons · title S63 · Cup S52</span><span style="color:var(--mutedFg)">${ic.down}</span></div>
    </div>
    <div class="eh"><span class="num">2</span><div style="flex:1"><div style="font:700 17px/22px var(--font-ui)">The Climb</div><div class="muted">S1–S46 · Div 20 → Div 1 · 26 titles</div></div><span style="color:var(--mutedFg)">${ic.down}</span></div>
    <div class="eh"><span class="num">1</span><div style="flex:1"><div style="font:700 17px/22px var(--font-ui)">The Founding</div><div class="muted">Youth seasons Y1–Y11 · first senior XI</div></div><span style="color:var(--mutedFg)">${ic.down}</span></div>
  </div>${tabs('League')}</div>`;
}

// ---------------------------------------------------------------- FORMER PLAYERS
function former() {
  const p = [['160', 'Paul Schneider', 'de', 'FWD', 'Y90–S120 · 204 apps · 61 goals', 'ocl', 'Induct ›'], ['141', 'Marcelo de Souza', 'br', 'MID', 'S22–S39 · 188 apps · 34 goals', 'legend', 'Induct ›'], ['129', 'Jonas Engell', 'dk', 'DEF', 'S1–S29 · 198 apps · 22 goals', 'ocl'], ['112', 'Wesley de Souza', 'br', 'MID', 'S9–S14 · 41 apps · 6 goals · released', null], ['96', 'Daniel Johnson', 'gb', 'DEF', 'S3–S16 · 150 apps · 4 goals', 'servant']];
  return `<div class="phone" id="ch-09-former-players">${subhdr('Former Players', 'CLUB HISTORY · 112 PLAYERS')}
  <div class="body" style="gap:10px">
    <div class="input">${ic.search} Search 112 former players</div>
    <div class="fchips"><div class="fchip on">All</div><div class="fchip">Legends 18</div><div class="fchip">Homegrown 74</div><div class="fchip">Released 9</div><div class="fchip">By decade</div></div>
    <div class="card" style="padding:0 14px">
      ${p.map(([lv, n, f, pos, s, t, act], i) => `<div class="lrow" style="${i ? '' : 'border-top:0'}"><div class="lv ${t === 'ocl' || t === 'legend' ? 'g' : ''}">${lv}</div><div style="flex:1;min-width:0"><div class="rowx" style="gap:6px;font:700 16px/20px var(--font-ui)">${n} ${flag(f)} <span class="pos">${pos}</span></div><div class="muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${s}</div>${t ? `<div style="margin-top:4px;display:flex;gap:6px;align-items:center">${tierChip(t)}${act ? `<span style="font:700 13px var(--font-ui);color:var(--turf);margin-left:auto">${act}</span>` : ''}</div>` : ''}</div></div>`).join('')}
    </div>
    <div class="muted" style="text-align:center">Every player who leaves is remembered here. Peak level shown in the circle.</div>
  </div>${tabs('League')}</div>`;
}

// ---------------------------------------------------------------- FAREWELL CARD
function farewell() {
  const j = [['C', '#F4C430', 'Children', 'Y90'], ['Y', '#FF8A3D', 'Youth', 'Y93'], ['T', '#D9467A', 'Talent', 'Y95'], ['A', '#4F7CFF', 'Academy', 'Y97'], ['S', '#14213D', 'Senior', 'S99–120']];
  return `<div class="phone dark" id="ch-10-farewell-card" style="background:radial-gradient(110% 60% at 50% 10%,#2a2150 0%,#0D172E 65%)">${status()}
  <div style="position:absolute;inset:0;background:repeating-linear-gradient(105deg,rgba(122,46,142,.10) 0 22px,transparent 22px 44px);pointer-events:none"></div>
  <div style="padding:4px 18px 0;position:relative;z-index:2;display:flex;flex-direction:column;flex:1">
    <div class="kicker" style="text-align:center">Season 120 · Season review · Farewell</div>
    <div class="plaque" style="margin-top:10px;padding:18px 16px 14px">
      <div class="rowx" style="gap:14px">
        <div style="width:76px;height:76px;border-radius:50%;background:var(--gold);color:var(--navy);display:grid;place-items:center;box-shadow:0 0 0 5px rgba(244,196,48,.25);flex:none"><div style="text-align:center"><div style="font:800 11px/1 var(--font-ui)">PEAK</div><div class="num" style="font-size:32px;line-height:1">160</div></div></div>
        <div style="flex:1;min-width:0"><div style="font:600 13px/16px var(--font-ui);color:var(--c-navy-300)">Thank you,</div><div class="foil" style="font:800 28px/32px var(--font-ui)">Paul Schneider</div>
          <div class="rowx" style="gap:6px;margin-top:4px;font:600 13px var(--font-ui)">${flag('de')} FWD · 36 · homegrown</div></div></div>
      <div class="jour" style="margin-top:14px">${j.map(([k, c, n, y], i) => `<div style="--jc:${j[i + 1]?.[1] || c}"><i style="background:${c};${k === 'S' ? 'box-shadow:0 0 0 2px #fff' : ''}">${k}</i><b>${n}</b>${y}</div>`).join('')}</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px;text-align:center">
        <div style="background:rgba(255,255,255,.06);border-radius:12px;padding:8px 4px"><div class="num" style="font-size:28px">204</div><div class="kicker" style="color:var(--c-navy-300)">Senior apps</div></div>
        <div style="background:rgba(255,255,255,.06);border-radius:12px;padding:8px 4px"><div class="num" style="font-size:28px">61</div><div class="kicker" style="color:var(--c-navy-300)">Senior goals</div></div>
        <div style="background:rgba(255,255,255,.06);border-radius:12px;padding:8px 4px"><div class="num" style="font-size:28px">31</div><div class="kicker" style="color:var(--c-navy-300)">Seasons here</div></div></div>
      <div style="display:flex;gap:4px;margin-top:14px">
        <div class="ros">${medal('gold', 24)}Cup winner<small>Season 112</small></div>
        <div class="ros">${medal('silver', 24)}Top scorer ×3<small>S104 · S108 · S115</small></div>
        <div class="ros">${medal('bronze', 24)}#3 all-time<small>senior apps</small></div></div>
      <div style="margin-top:12px;font:500 13px/18px var(--font-ui);color:var(--c-chalk-2);text-align:center">Final appearance: MD 12 vs Kilnbrook · scored ${ic.ball}</div>
    </div>
    <div style="display:flex;justify-content:center;margin-top:12px">${tierChip('ocl')}</div>
    <div class="sp"></div>
    <div class="btn gold">Induct into the Hall of Legends</div>
    <div class="rowx" style="gap:10px;margin:12px 0 40px"><div class="btn line" style="flex:1">${ic.share} Share</div><div class="btn line" style="flex:1">Later</div></div>
  </div>${chrome()}</div>`;
}

writeOut('history.html', page([hub100(), hubEmpty(), hub1000(), trophyRoom(), legends(), induct(), records(), seasons(), former(), farewell()].join('\n'), css));
