import { chrome, page, writeOut, hdr, subhdr, tabs, status, crest, ic, ringBadge, asset, cup, bigcup } from './lib.mjs';

const css = `
.hero{border-radius:18px;overflow:hidden;position:relative;height:178px;flex:none;border:1px solid var(--border)}
.hero img{width:100%;height:100%;object-fit:cover;object-position:50% 62%}
.hero .ov{position:absolute;left:10px;top:10px;display:flex;gap:6px}
.hero .ovb{position:absolute;left:0;right:0;bottom:0;padding:44px 12px 10px;background:linear-gradient(transparent,rgba(13,23,46,.75) 45%,rgba(13,23,46,.95));color:#fff;display:flex;align-items:flex-end;gap:10px}
.cap{font-size:30px;font-weight:800;font-family:var(--font-display)}
.bar{height:8px;border-radius:9px;background:rgba(20,33,61,.12);overflow:hidden}.bar i{display:block;height:100%;border-radius:9px;background:var(--turf)}
.navy .bar{background:rgba(255,255,255,.14)} .navy .bar i{background:var(--gold)}
.stat3{display:flex;gap:8px;margin-top:10px}.stat3>div{flex:1}.stat3 .l{font-size:11px;font-weight:700;letter-spacing:1px;color:var(--mutedFg)}.stat3 .v{font-size:18px;font-weight:700}
.navy .stat3 .l{color:rgba(255,255,255,.6)}
.fix{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--border)}
.fix .d{width:8px;height:8px;border-radius:9px;background:var(--alert);flex:none}
.grounds{position:absolute;inset:0;top:0}
.grounds img{width:100%;height:100%;object-fit:cover}
.banner{position:absolute;left:10px;right:10px;bottom:94px;z-index:7;background:var(--navy);border-radius:22px;color:#fff;padding:12px 14px 12px;box-shadow:0 14px 30px rgba(0,0,0,.35);border:1px solid #2b3b66}
.score{display:flex;align-items:center;gap:8px}
.sc{font-family:var(--font-display);font-weight:800;font-size:34px;letter-spacing:-.5px}
.res{font-size:11px;font-weight:800;letter-spacing:1px;border-radius:7px;padding:3px 7px}
.timer{position:absolute;left:18px;right:18px;bottom:6px;height:3px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}.timer i{display:block;height:100%;width:62%;background:var(--gold)}
.tbl .r{display:flex;align-items:center;height:40px;gap:8px;font-size:14px;padding:0 10px;border-radius:12px}
.tbl .r.me{background:var(--goldSoft);font-weight:700;box-shadow:inset 0 0 0 1.5px var(--gold)}
.tbl .pos{width:22px;font-weight:700;text-align:right}
.tbl .dot{width:10px;height:10px;border-radius:9px}
.tbl .n{flex:1}
.tbl .pts{width:34px;text-align:right;font-weight:700}
.zone{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:1px;color:var(--turf);margin:2px 0}
.zone:before,.zone:after{content:"";flex:1;border-top:1.5px dashed var(--turf)}
.cele{position:absolute;inset:0;z-index:10;display:flex;flex-direction:column;align-items:center;color:#fff;text-align:center;padding:0 22px}
.conf{position:absolute;inset:0;z-index:9;pointer-events:none}
.divb{display:flex;align-items:center;gap:14px;margin-top:16px}
.dv{width:86px;height:86px;border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800}
.dv small{font-size:11px;letter-spacing:1.4px;font-weight:700}
.dv b{font-family:var(--font-display);font-size:40px;line-height:1}
.sumrow{display:flex;gap:8px;width:100%;margin-top:18px}
.sumrow>div{flex:1;background:rgba(255,255,255,.08);border-radius:14px;padding:10px 6px}
.sumrow .v{font-family:var(--font-display);font-size:22px;font-weight:800}
.sumrow .l{font-size:11px;letter-spacing:1px;font-weight:700;color:rgba(255,255,255,.65)}
`;

function stadiumAfter() {
  return `<div class="phone" id="st-01-stadium-after">${hdr({ kicker: 'BUSINESS · DIV 1', cash: '$3.21M', net: '+$9,840', md: 'MATCHDAY 1311', t: '4:41' })}
  <div class="body">
    <div class="seg"><div class="on">Stadium</div><div>Training ground</div><div>Club shop</div></div>
    <div class="hero"><img src="${asset('g-100h-md.jpg')}" style="object-position:22% 58%"><div class="ov"><span class="chip navy">MATCHDAY VIEW</span></div>
      <div class="ovb"><div><div style="font-size:11px;font-weight:700;letter-spacing:1.3px;color:var(--gold)">TESTBRIDGE PARK · RING 2 OF 10</div><div class="cap tn">9,640 <span style="font-size:15px;font-weight:600;opacity:.8">seats</span></div></div><div class="sp"></div><span class="chip gold">SOLD OUT</span></div></div>
    <div class="card"><div class="rowx"><div style="flex:none">${ringBadge(2, 92)}</div><div style="flex:1">
      <div class="kicker">Next stadium ring</div><div class="h2">Ring 3 · East upper tier</div>
      <div class="muted" style="margin-top:3px">+10% seats (+964), with toilets, food, parking and stewards sized to match.</div></div></div>
      <div class="rowx" style="margin-top:10px;font-size:13px"><b class="tn">$2.94M</b><span class="muted">of</span><b class="tn">$4.10M</b><div class="sp"></div><span class="muted">≈ 9 matchdays of income</span></div>
      <div class="bar" style="margin-top:6px"><i style="width:72%"></i></div>
      <div class="btn ghost" style="margin-top:12px;color:var(--mutedFg)">${ic.lock}&nbsp;Build Ring 3 · $1.16M to go</div>
      <div class="muted" style="font-size:12px;margin-top:8px">Paid from money your club earns. Club Cash packs cannot pay for rings.</div>
    </div>
    <div class="card" style="padding:12px 14px"><div class="rowx"><div><div class="kicker">Before kick-off</div><div class="h2" style="font-size:15px">2 things hold the crowd back</div></div><div class="sp"></div><span class="chip red">FANS 66% HAPPY</span></div>
      <div class="fix" style="margin-top:8px"><span class="d"></span><div style="flex:1;font-size:14px"><b>Toilet queues</b><div class="muted" style="font-size:12px">−6% happiness</div></div><div class="btn sm">Build · $86K</div></div>
    </div>
  </div>${tabs('Business')}
  <div class="note"><b>S4 · efter:</b> stadion vises som stadion (kunst fra A+C/V2), én stor næste ring ad gangen, pris i "≈ kampdage", maks. 2 problemer foran. Ringe ligger bag funktionsflag.</div></div>`;
}

function ringBuilt() {
  return `<div class="phone" id="st-02-ring-complete">${hdr({ kicker: 'BUSINESS · DIV 1', cash: '$0.41M', net: '+$10.8K/min', md: 'MATCHDAY 1318', t: '2:10' })}
  <div class="body" style="filter:saturate(.8)"><div class="seg"><div class="on">Stadium</div><div>Training ground</div><div>Club shop</div></div>
  <div class="hero" style="height:200px"><img src="${asset('g-100h-md.jpg')}" style="object-position:30% 70%"></div></div>${tabs('Business')}
  <div class="scrim"></div>
  <div class="sheet" style="padding-bottom:110px;text-align:center"><div class="grab"></div>
    <div class="kicker">Stadium milestone</div>
    <div style="display:flex;justify-content:center;margin:6px 0 2px">${ringBadge(3, 150, { next: false })}</div>
    <div class="t2">Ring 3 is open</div>
    <div class="muted" style="margin-top:4px">East upper tier · Season 128</div>
    <div class="rowx" style="justify-content:center;gap:22px;margin:14px 0">
      <div><div class="big tn" style="font-size:22px">10,604</div><div class="kicker" style="color:var(--mutedFg)">Seats</div></div>
      <div><div class="big tn" style="font-size:22px;color:var(--turf)">+964</div><div class="kicker" style="color:var(--mutedFg)">New seats</div></div>
      <div><div class="big tn" style="font-size:22px">7 / 10</div><div class="kicker" style="color:var(--mutedFg)">Rings left</div></div>
    </div>
    <div class="btn">See it on the grounds</div>
    <div class="muted" style="font-size:12px;margin-top:10px">Added to Club History › Milestones</div>
  </div>
  <div class="note" style="bottom:20px"><b>Milepæl, ikke popup-spam:</b> halvt ark, lukkes med swipe/tryk; badge fylder ringen (600 ms). Ingen reklame omkring øjeblikket.</div></div>`;
}

function groundsBg(img = 'g-100h-md.jpg', pos = '40% 50%') {
  return `<div style="position:relative;flex:1;overflow:hidden"><div class="grounds"><img src="${asset(img)}" style="object-position:${pos}"></div></div>`;
}

function matchBanner() {
  return `<div class="phone" id="mt-01-result-banner">${hdr({ kicker: 'CLUB GROUNDS · DIV 2', cash: '$712.4K', md: 'MATCHDAY 1202', t: '4:59' })}${groundsBg()}${tabs('Club')}
  <div class="banner"><div class="rowx" style="gap:12px">
     <div style="background:var(--turfDark);border-radius:14px;padding:6px 10px;text-align:center;flex:none"><div class="sc tn" style="font-size:28px;line-height:1.05">3–1</div><div style="font-size:10px;font-weight:800;letter-spacing:1.2px;opacity:.9">WIN</div></div>
     <div style="flex:1;min-width:0"><div style="font-size:11px;font-weight:700;letter-spacing:1.3px;color:var(--gold)">FULL TIME · DIV 2 · R5</div>
       <div style="font-size:16px;font-weight:700;margin-top:1px;white-space:nowrap">vs Marston Athletic</div>
       <div style="font-size:12px;color:rgba(255,255,255,.78);margin-top:2px;display:flex;gap:4px;align-items:center;white-space:nowrap">${ic.ball} Dupont 2, He Peng</div></div>
     <div style="text-align:right;flex:none"><div class="big tn" style="font-size:18px;color:var(--mint)">+$24.8K</div><div style="font-size:12px;font-weight:700;color:var(--mint);display:flex;align-items:center;gap:2px;justify-content:flex-end">${ic.up}Now 2nd</div></div>
  </div>
  <div style="display:flex;gap:6px;margin-top:10px;font-size:12px;color:rgba(255,255,255,.75)"><span class="chip" style="background:rgba(255,255,255,.1);color:#fff">YOUTH 9W 2D 1L</span><span class="chip" style="background:rgba(244,196,48,.18);color:var(--gold)">${ic.star} 1 TITLE CLINCHED</span><span class="sp"></span><span style="color:var(--gold);font-weight:700;font-size:13px;align-self:center">Details ›</span></div>
  <div class="timer"><i></i></div></div>
  <div class="note" style="bottom:240px"><b>Efter:</b> samme plads og samme 4,8 s som i dag. Nyt: våbenskjolde, målscorere, tabelbevægelse (▲2nd), ungdom i én linje, synlig nedtælling. Tryk = detaljer, swipe ned = luk.</div></div>`;
}

function tableMoment() {
  const rows = [[1, 'Elmwood United', '#2E7F45', 11, '+9'], [2, 'Testbridge Rovers', 'var(--club)', 10, '+6', true], [3, 'Marston Athletic', '#B3261E', 7, '+1'], [4, 'Millbrook Rovers', '#4F7CFF', 7, '0'], [5, 'Bayview Town', '#FF8A3D', 5, '−3'], [6, 'Harbor United', '#7A5B00', 4, '−5'], [7, 'Granite Celtic', '#5E6253', 3, '−8']];
  return `<div class="phone" id="mt-02-table-moment">${subhdr('Matchday 1202', 'SENIOR · DIV 2 · SEASON 121')}
  <div class="body">
    <div class="card navy" style="text-align:center;padding:16px">
      <div class="kicker">Full time · Testbridge Park · 9,640</div>
      <div class="rowx" style="justify-content:center;gap:16px;margin-top:10px">
        <div style="width:96px">${crest(40)}<div style="font-size:13px;font-weight:600;margin-top:4px">Testbridge</div></div>
        <div class="sc tn" style="font-size:46px">3–1</div>
        <div style="width:96px">${crest(40, '#B3261E', '#FFFBF0', 'MA')}<div style="font-size:13px;font-weight:600;margin-top:4px">Marston Ath.</div></div></div>
      <div class="muted" style="margin-top:8px;display:flex;justify-content:center;gap:6px;align-items:center">${ic.ball} Dupont 12', 67' · He Peng 81'</div>
    </div>
    <div class="card tbl" style="padding:10px 8px">
      <div class="rowx" style="padding:0 8px 6px"><div class="kicker">League table · after round 5</div><div class="sp"></div><span class="muted" style="font-size:12px">Pts</span></div>
      ${rows.map(([p, n, c, pts, gd, me], i) => `${i === 2 ? '<div class="zone">PROMOTION · TOP 2</div>' : ''}${i === 5 ? '<div class="zone" style="color:var(--destructive)">RELEGATION · BOTTOM 2</div>' : ''}<div class="r ${me ? 'me' : ''}"><span class="pos tn">${p}</span>${me ? `<span style="color:var(--turf);display:flex;margin-left:-4px">${ic.up}</span>` : '<span style="width:10px"></span>'}<span class="dot" style="background:${c}"></span><span class="n">${n}</span><span class="muted tn" style="width:30px;text-align:right">${gd}</span><span class="pts tn">${pts}</span></div>`).join('')}
      <div class="muted" style="font-size:12px;padding:8px 10px 0">Up from 3rd · 3 points clear of 3rd with 7 rounds left.</div>
    </div>
  </div>${tabs('League')}
  <div class="note"><b>Tabeløjeblik:</b> rækken glider 3.→2. (350 ms), guld-kant pulserer én gang. Reduce Motion: rækken står direkte på 2. med ▲-markør.</div></div>`;
}

function confetti(n = 70) {
  let s = ''; let seed = 7; const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const cols = ['#F4C430', '#1B7A43', '#FFFBF0', '#9BE5AE', '#F4C430'];
  for (let i = 0; i < n; i++) { let x = r() * 390, y = r() * 520; if (y > 150 && x > 70 && x < 320) x = x < 195 ? x - 120 : x + 110; const w = 5 + r() * 6, h = 8 + r() * 8, a = r() * 180; s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${cols[i % 5]}" transform="rotate(${a} ${x} ${y})" opacity="${0.6 + r() * 0.4}"/>`; }
  return `<svg class="conf" viewBox="0 0 390 844">${s}</svg>`;
}

function promotion(reduce = false) {
  return `<div class="phone dark" id="${reduce ? 'mt-04-promotion-div1-reduce-motion' : 'mt-03-promotion-div1'}" style="background:radial-gradient(120% 70% at 50% 25%,#20345f 0%,#0D172E 60%)">
  ${status()}
  <div style="position:absolute;left:0;right:0;top:0;height:330px;opacity:.28"><img src="${asset('g-stress-md.jpg')}" style="width:100%;height:100%;object-fit:cover;filter:blur(1px)"></div>
  <div style="position:absolute;left:0;right:0;top:160px;height:200px;background:linear-gradient(transparent,#0D172E)"></div>
  ${reduce ? '' : confetti()}
  <div class="cele"><div style="height:58px"></div>
    <div class="chip" style="background:rgba(255,255,255,.12);color:#fff">SEASON 47 · FINAL DAY</div>
    <div style="margin-top:14px">${crest(64)}</div>
    <div style="font-size:12px;letter-spacing:2.4px;font-weight:800;color:var(--gold);margin-top:12px">PROMOTED</div>
    <div class="t1" style="font-size:36px;line-height:1.05;margin-top:4px">Welcome to<br>Division 1</div>
    <div class="divb"><div class="dv" style="background:rgba(255,255,255,.08);color:rgba(255,255,255,.75)"><small>DIV</small><b>2</b></div>
      <svg width="34" height="20" viewBox="0 0 34 20"><path d="M2 10h28M22 2l8 8-8 8" stroke="#F4C430" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <div class="dv" style="background:var(--gold);color:var(--navy);box-shadow:0 0 0 6px rgba(244,196,48,.18)"><small>DIV</small><b>1</b></div></div>
    <div style="font-size:15px;line-height:1.45;margin-top:16px;color:rgba(255,255,255,.85)">The climb is over. A new era starts here:<br>can Testbridge build a dynasty?</div>
    <div class="sumrow"><div><div class="v tn">9-2-1</div><div class="l">W-D-L</div></div><div><div class="v tn">29</div><div class="l">POINTS</div></div><div><div class="v tn">11</div><div class="l">DUPONT GOALS</div></div></div>
    <div style="width:100%;text-align:left;margin-top:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:12px 14px;font-size:14px;line-height:1.35">
      <div class="kicker" style="margin-bottom:6px">What changes now</div>
      <div class="rowx" style="padding:3px 0"><span style="color:var(--gold)">${ic.star}</span>Six established rivals and one arch-rival</div>
      <div class="rowx" style="padding:3px 0"><span style="color:var(--gold)">${ic.star}</span>Finish 6th or lower: a playoff decides your place</div>
      <div class="rowx" style="padding:3px 0"><span style="color:var(--gold)">${ic.star}</span>Club History opens chapter 2: The Div 1 Era</div></div>
    <div class="sp"></div>
    <div class="btn gold" style="width:100%">Continue</div>
    <div class="rowx" style="margin:12px 0 40px;width:100%;gap:10px"><div class="btn line" style="flex:1">${ic.share} Share</div><div class="btn line" style="flex:1">${ic.history} New chapter</div></div>
  </div>${chrome()}
  <div class="note" style="bottom:${reduce ? 182 : 182}px;top:auto;left:14px;right:14px">${reduce ? '<b>Reduce Motion:</b> ingen konfetti, ingen skalering; kortet toner ind på 150 ms. Samme indhold, samme knapper. Haptik bevares (kan slås fra i iOS).' : '<b>Era-øjeblik (niveau 3):</b> kun ved første Div 1, første pokaltitel, første Div 1-titel. Tryk hvor som helst = spring over efter 0,6 s. Ingen reklame før/efter.'}</div>
  </div>`;
}

function promotionCompact() {
  return `<div class="phone" id="mt-05-promotion-regular">${hdr({ kicker: 'CLUB GROUNDS · DIV 15', cash: '$2,586', net: '+$91.83/min', md: 'MATCHDAY 133', t: '4:59' })}${groundsBg('g-10h.jpg', '50% 50%')}${tabs('Club')}
  ${confetti(18).replace('class="conf"', 'class="conf" style="top:300px;height:300px"')}
  <div class="banner" style="background:var(--gold);color:var(--navy);border-color:#d8a91c;padding:14px">
    <div class="rowx" style="gap:12px"><div class="dv" style="width:64px;height:64px;border-radius:18px;background:var(--navy);color:var(--gold)"><small style="font-size:10px">DIV</small><b style="font-size:28px">14</b></div>
      <div style="flex:1"><div style="font-size:11px;font-weight:800;letter-spacing:1.4px;color:var(--turfEdge)">PROMOTED · SEASON 13</div>
      <div style="font-size:19px;font-weight:800;line-height:1.15">Champions of Division 15</div>
      <div style="font-size:12px;font-weight:600;margin-top:2px">8-3-1 · 27 pts · Prize $1,240</div></div></div>
    <div class="rowx" style="margin-top:10px;gap:8px"><span class="chip" style="background:rgba(20,33,61,.1)">${ic.star} Trophy added</span><span class="chip" style="background:rgba(20,33,61,.1)">Next: Division 14</span><div class="sp"></div><b style="font-size:13px">Details ›</b></div>
    <div class="timer" style="background:rgba(20,33,61,.15)"><i style="background:var(--navy);width:35%"></i></div></div>
  <div class="note" style="bottom:258px"><b>Niveau 2 (almindelig oprykning/titel):</b> samme guld-banner som i dag (7 s), nu med divisionsmærke, sæsontal og "Trophy added". Kort konfetti-drys (900 ms), ingen fuldskærm.</div></div>`;
}

const html = page([stadiumAfter(), ringBuilt(), matchBanner(), tableMoment(), promotion(false), promotion(true), promotionCompact()].join('\n'), css);
writeOut('stadium-match.html', html);
