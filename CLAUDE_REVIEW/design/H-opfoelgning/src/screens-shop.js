// Shop (S4 presentation + S1 coin stacks). Products, names and prices UNCHANGED (baseline sh-02, prices are
// placeholders). Value = rewardMinutes [12,30,70,150,340] x current net ($91.83/min). No countdowns, no
// "best value", no pre-selection; "Not now" as large as Buy; price on the button. "SANDBOX" only in TestFlight.
const K = require('./kit');
const { S } = require('./data');
const { hud, tabbar, B, page, ico, illus, coin } = K;

const NET = 91.83;
const PACKS = [['Small Investment', '$0.99', 12], ['Club Investment', '$2.99', 30], ['Major Investment', '$4.99', 70], ['Elite Investment', '$9.99', 150], ['Empire Investment', '$19.99', 340]];
const fmt = (n) => '$' + Math.round(n).toLocaleString('en-US');
const stack = (n) => `<svg width="40" height="40" viewBox="0 0 40 40">${Array.from({ length: n }, (_, i) => `<ellipse cx="20" cy="${33 - i * 4}" rx="13" ry="4.5" fill="#C99A0E"/><ellipse cx="20" cy="${31.5 - i * 4}" rx="13" ry="4.5" fill="#F4C430"/>`).join('')}</svg>`;
const seg = `<div class="seg"><span>Stadium</span><span>Training ground</span><span class="on">Club shop</span></div>`;

function shop() {
  const st = S.h10;
  return page(`${hud(st, 'Business · Div 15', 'BUSINESS · CLUB SHOP · 10 H')}
  <div class="scroll">
    ${seg}
    <div class="card" style="gap:6px"><div class="ck">Optional · one-time packs</div><div class="ct l">Club investments</div>
      <div class="cb">Game cash sized to your income today. A head start – never a shortcut to success. Everything can also be earned by playing.</div>
      <div class="rs wrap">Amount = minutes of your income now (+$91.83/min).</div>
      ${PACKS.map(([n, p, m], i) => `<div class="row">${stack(i + 1)}<div class="grow"><div class="rt">${n}</div><div class="rs"><b style="color:var(--positive)">${fmt(m * NET)}</b> · ${m} min</div></div><div class="btn sm ghost" style="min-width:84px">${p}</div></div>`).join('')}
    </div>
    <div class="card" style="gap:6px"><div style="display:flex;justify-content:space-between;align-items:baseline"><div><div class="ck">Optional · buy once</div><div class="ct">Remove ads</div></div><div class="rv">$3.99</div></div>
      <div class="rs">✓ No ad after every second senior match</div><div class="rs">✓ Sponsor bonus collected without watching</div><div class="rs">✗ No cash, facilities or sporting progress</div>
      <div style="display:flex;gap:8px">${B('flex', 'Review · $3.99')}${B('ghost', 'Restore')}</div></div>
  </div>
  ${tabbar('business')}${illus('Prices are placeholders')}`);
}

function review() {
  const st = S.h10;
  return page(`${hud(st, 'Business · Div 15', 'SHOP · REVIEW PURCHASE')}
  <div class="scroll" style="opacity:.4">${seg}<div class="card" style="height:400px"></div></div>
  <div class="scrim"></div>
  <div class="sheet"><div class="grab"></div>
    <div class="ck">Review purchase</div>
    <div style="display:flex;gap:12px;align-items:center">${stack(2)}<div><div class="ct l">Club Investment</div><div class="rs">One-time · consumable</div></div></div>
    <div class="card" style="background:var(--primary-soft);border-color:#B9DCC2;gap:4px"><div class="ck">You get exactly</div>
      <div style="display:flex;align-items:center;gap:8px">${coin(30)}<span class="num" style="font-size:44px;line-height:46px">2,755</span></div>
      <div class="cb" style="color:#12592F">30 minutes of your current income ($91.83/min). Locked for this review.</div></div>
    <div class="rs">✓ Added to your club cash straight away</div><div class="rs">✓ No subscription, nothing repeats</div><div class="rs">ⓘ Cash packs can't be restored on a new device</div>
    <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="rt">Price</span><span class="rv">$2.99</span></div>
    ${B('', 'Buy for $2.99')}${B('ghost', 'Not now')}
  </div>${illus('Price is a placeholder')}`);
}

function adFree() {
  const st = S.h10;
  return page(`${hud(st, 'Business · Div 15', 'SHOP · AD-FREE OWNED')}
  <div class="scroll">
    ${seg}
    <div class="card" style="background:var(--primary-soft);border-color:#B9DCC2;flex-direction:row;gap:12px;align-items:flex-start">
      <span style="width:44px;height:44px;border-radius:12px;background:var(--primary);display:flex;align-items:center;justify-content:center;flex:none">${ico('check', 26, '#fff', 2.4)}</span>
      <div class="grow"><div class="ck">Owned · thank you</div><div class="ct">Ad-free club</div><div class="cb wrap" style="color:#12592F">No ads after matches. Your sponsor bonus is collected without an ad. Restores on any device with the same Apple ID.</div></div></div>
    <div class="card" style="gap:6px"><div class="ck">Optional · one-time packs</div><div class="ct l">Club investments</div>
      ${PACKS.slice(0, 3).map(([n, p, m], i) => `<div class="row">${stack(i + 1)}<div class="grow"><div class="rt">${n}</div><div class="rs"><b style="color:var(--positive)">${fmt(m * NET)}</b> · ${m} min</div></div><div class="btn sm ghost" style="min-width:84px">${p}</div></div>`).join('')}
      <div class="row"><div class="grow rs">2 more packs</div><div class="arrow">›</div></div></div>
  </div>
  ${tabbar('business')}${illus('Prices are placeholders')}`);
}

module.exports = { 'shop-10h': shop, 'shop-review': review, 'shop-ad-free-owned': adFree };
