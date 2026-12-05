// Stadium (S4 hero + next ring + max 2 problems on top, S2 rows below – K-kritik D) and the ring milestone.
const K = require('./kit');
const { S } = require('./data');
const { hud, tabbar, B, arrow, page, ico, illus, A, coin } = K;

const STCSS = `<style>.hero{position:relative;height:200px;border-radius:22px;overflow:hidden;border:1px solid var(--border);border-bottom-width:4px;flex:none}
.hero img{width:100%;height:100%;object-fit:cover;display:block}
.hero .cap{position:absolute;left:0;right:0;bottom:0;padding:40px 14px 10px;background:linear-gradient(#0E183000,#0E1830D9 45%,#0E1830F2);color:#fff;display:flex;align-items:flex-end;gap:10px}
.hero .cap .num{font-size:36px;line-height:36px}
.hero .recol{position:absolute;right:8px;top:8px;background:#14213DCC;color:#FFF0BF;border-radius:8px;padding:2px 8px;font-size:12px;font-weight:700}
.ringb{width:64px;height:64px;flex:none}
.prob{display:flex;gap:10px;align-items:center;padding:6px 0;border-top:1px solid #E6E3CF}.prob:first-of-type{border-top:0}
.prob i{width:8px;height:8px;border-radius:4px;background:var(--alert);flex:none}
.standg{display:flex;gap:8px}.standg>div{flex:1;min-width:0;background:#F6F3E4;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:6px}</style>`;
// signature ring badge (S4.2): 10 concentric rings, filled in club colour
function ringBadge(filled, next, c1 = '#B3261E', size = 64) {
  let s = '';
  for (let i = 0; i < 10; i++) { const r = 30 - i * 2; s += `<circle cx="32" cy="32" r="${r}" fill="none" stroke="${i < filled ? c1 : i === filled && next ? '#F4C430' : '#D6D6BE'}" stroke-width="1.6" ${i === filled && next ? 'stroke-dasharray="3 2"' : ''}/>`; }
  return `<svg class="ringb" width="${size}" height="${size}" viewBox="0 0 64 64">${s}<rect x="22" y="24" width="20" height="16" rx="3" fill="#3FA35B" stroke="#fff" stroke-width="1.5"/><circle cx="32" cy="32" r="3" fill="none" stroke="#fff" stroke-width="1.2"/></svg>`;
}
const buy = (p, off) => `<div class="btn sm ${off ? 'off' : ''}" style="min-width:88px">${p}</div>`;
const seg = (on) => `<div class="seg">${['Stadium', 'Training ground', 'Club shop'].map((t, i) => `<span class="${i === on ? 'on' : ''}">${t}</span>`).join('')}</div>`;

function stadium1000() {
  const st = S.h1000;
  return page(`${STCSS}${hud(st, 'Business · Div 2', 'BUSINESS · STADIUM · 1000 H')}
  <div class="scroll">
    ${seg(0)}
    <div class="hero"><img src="${A('stand-L4.jpg')}" style="object-position:50% 40%"><div class="recol">Art not recoloured · shown in default palette</div>
      <div class="cap"><div class="grow"><div class="kick">Testbridge Park · full bowl</div><div><span class="num">7,960</span> <span style="font-size:15px;font-weight:600">seats</span></div></div><span class="tag y">Sold out</span></div></div>
    <div class="card" style="gap:10px"><div style="display:flex;gap:12px;align-items:center">${ringBadge(0, true, st.c1)}
      <div class="grow"><div class="ck">Next stadium ring · 1 of 10</div><div class="ct">Ring 1 · East upper tier</div><div class="rs wrap">+796 seats → 8,756 · toilets, food and stewards sized to match</div></div></div>
      <div style="display:flex;justify-content:space-between" class="rs"><span><b style="color:var(--navy)">$701.9K</b> of $1.20M</span><span>≈ 4 h of play at +$2071/min</span></div>
      <div class="bar"><i style="width:58%"></i></div>
      ${B('off', 'Build Ring 1 · $498K to go')}
      <div class="rs wrap">Paid only from money your club earns – Club Cash packs cannot pay for rings.</div></div>
    <div class="card" style="gap:4px"><div style="display:flex;justify-content:space-between"><div class="ck" style="color:var(--destructive)">Top 2 problems</div><div class="rs">2 more in Fan comfort</div></div>
      <div class="prob"><i></i><div class="grow"><div class="rt">Sold out · 22,706 fans turned away</div><div class="rs">The next ring adds 796 seats</div></div></div>
      <div class="prob"><i></i><div class="grow"><div class="rt">Long toilet queues</div><div class="rs">Toilets cover 92% of the crowd</div></div>${buy('$41.2K')}</div></div>
    <div class="card" style="padding:4px 16px">
      <div class="row"><div class="grow"><div class="rt">Next matchday forecast</div><div class="rs">Fans 51,111 · want in 30,666 · happy 66%</div></div><div class="rv">7,960</div>${arrow}</div>
      <div class="row"><div class="grow"><div class="rt">The four stands</div><div class="rs">All at level 4 · full bowl</div></div>${arrow}</div>
      <div class="row"><div class="grow"><div class="rt">Fan comfort · money makers</div><div class="rs">Toilets, food, parking, VIP, fan shop</div></div>${arrow}</div>
      <div class="row"><div class="grow"><div class="rt">Matchday stock</div><div class="rs">8 items · refill what cash allows</div></div>${arrow}</div></div>
  </div>
  ${tabbar('business')}${illus('Ring price illustrative · feature flag')}`);
}

function stadium10h() {
  const st = S.h10;
  const stand = (n, l, p) => `<div><div class="rt">${n}</div><div class="rs">Level ${l} · +60 seats</div>${buy(p)}</div>`;
  return page(`${STCSS}${hud(st, 'Business · Div 15', 'BUSINESS · STADIUM · 10 H')}
  <div class="scroll">
    ${seg(0)}
    <div class="hero" style="height:180px"><img src="${A('stand-L1.jpg')}" style="object-position:50% 45%"><div class="recol">Art not recoloured</div>
      <div class="cap"><div class="grow"><div class="kick">Testbridge Park · terraces</div><div><span class="num">580</span> <span style="font-size:15px;font-weight:600">seats</span></div></div><span class="tag g">556 expected</span></div></div>
    <div class="card" style="gap:8px"><div class="ck">Next stadium goal</div><div class="ct">North End · level 4</div><div class="rs wrap">+60 seats → 640 · about 1 min of income at +$91.83/min</div>${B('', 'Upgrade North End', '$74.00')}</div>
    <div class="card" style="gap:4px"><div class="ck">No problems</div><div class="cb">Everything runs smoothly. Happy fans (100%) bring friends.</div></div>
    <div style="display:flex;gap:10px">
      <div class="card" style="flex:1;background:#E8F4EA;border-color:#B9DCC2"><div class="ck">Campaign</div><div class="rt">Fill the ground</div><div class="rs wrap">+40% crowd next match</div>${B('sm', 'Book', '$45.00')}</div>
      <div class="card" style="flex:1;background:#FFF5D6;border-color:var(--gold)"><div class="ck" style="color:var(--c-gold-ink)">Sponsor</div><div class="rt">Bonus ready</div><div class="rs wrap">$500–$1000, capped</div>${B('sm goldb', 'Collect')}</div></div>
    <div class="card"><div style="display:flex;justify-content:space-between"><div class="ct">The four stands</div><div class="rv" style="color:var(--positive)">580 seats</div></div>
      <div class="standg">${stand('North End', 3, '$74.00')}${stand('South End', 2, '$55.00')}</div></div>
  </div>
  ${tabbar('business')}`);
}

function stadium10min() {
  const st = S.m10;
  return page(`${STCSS}${hud(st, 'Business · Senior locked', 'BUSINESS · STADIUM · 10 MIN')}
  <div class="scroll">
    ${seg(0)}
    <div class="hero" style="height:220px"><img src="${A('g-10min.jpg')}"><div class="recol">Art not recoloured</div>
      <div class="cap"><div class="grow"><div class="kick">Future stadium</div><div style="font-size:20px;font-weight:800">Grass pitch &amp; rail</div></div></div></div>
    <div class="card gold" style="gap:8px"><div class="ck" style="color:var(--c-gold-ink)">Senior ground · step 3 of 5</div><div class="ct">Build your Senior stadium</div>
      <div class="cb" style="color:#3D4134">League football needs it: one-time $150 game cash. Stands and VIP boxes are separate upgrades.</div>
      <div class="rs">You have $26.57 · about 8 min at +$15.30/min</div><div class="bar"><i style="width:18%"></i></div>
      ${B('off', 'Build Senior stadium', '$150 game cash')}</div>
    <div class="card" style="padding:4px 16px"><div class="row"><div class="grow"><div class="rt">Next matchday forecast</div><div class="rs">Fans 20 · want in 12 · happy 100%</div></div><div class="rv">12 / 40</div>${arrow}</div></div>
  </div>
  ${tabbar('business')}`);
}

// Level-2 reward: ring opened (half sheet, badge fills 600 ms, then -> History)
function ringOpen() {
  const st = { ...S.h1000, cash: '$1.4K' };
  return page(`${STCSS}${hud(st, 'Business · Div 2', 'RING MILESTONE · LEVEL 2 REWARD')}
  <div class="scroll" style="opacity:.4">${seg(0)}<div class="hero"><img src="${A('stand-L4.jpg')}"></div></div>
  <div class="scrim"></div>
  <div class="sheet" style="align-items:center;text-align:center;padding-top:10px"><div class="grab"></div>
    <div class="ck">Stadium milestone</div>
    ${ringBadge(1, false, st.c1, 132).replace('class="ringb"', 'style="width:132px;height:132px"')}
    <div class="title">Ring 1 is open</div><div class="rs">East upper tier · Season 1003</div>
    <div style="display:flex;gap:8px;width:100%">${[['8,756', 'Seats'], ['+796', 'New seats'], ['9', 'Rings left']].map(([v, l]) => `<div class="stat"><div class="v">${v}</div><div class="k">${l}</div></div>`).join('')}</div>
    ${B('', 'See it on the grounds').replace('class="btn "', 'class="btn" style="width:100%"')}
    <div class="rs">Added to Club History › Trophy Room · milestones</div></div>
  ${illus('Illustrative · later save state')}`);
}

module.exports = { 'stadium-10min': stadium10min, 'stadium-10h': stadium10h, 'stadium-1000h': stadium1000, 'stadium-ring-open': ringOpen, ringBadge };
