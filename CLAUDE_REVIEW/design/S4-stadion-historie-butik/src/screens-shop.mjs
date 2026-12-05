import { chrome, page, writeOut, hdr, tabs, ic, coin } from './lib.mjs';

// Pack rewards = rewardMinutes x current net/min ($91.83, baseline mid-10h). rewardMinutes from engine.check.ts: [12,30,70,150,340].
// Prices = baseline placeholders ($0.99–$19.99, Remove ads $3.99), NOT App Store tiers.
const NET = 91.83;
const packs = [['Small Investment', 12, '$0.99', 1], ['Club Investment', 30, '$2.99', 2], ['Major Investment', 70, '$4.99', 3], ['Elite Investment', 150, '$9.99', 4], ['Empire Investment', 340, '$19.99', 5]];
const fmt = (n) => '$' + Math.round(n).toLocaleString('en-US');

const css = `
.pk{display:flex;align-items:center;gap:10px;min-height:60px;border-top:1px solid #E8E6D2}
.stack{width:36px;height:40px;flex:none;position:relative}
.stack i{position:absolute;left:6px;width:28px;height:9px;border-radius:50%;background:#F4C430;box-shadow:0 2px 0 #C99A0E}
.pr{font:700 15px/1 var(--font-ui);text-align:right}
.ph{font:600 10.5px/1 var(--font-ui);color:var(--mutedFg);letter-spacing:.04em;text-transform:uppercase;margin-top:3px;text-align:right}
.facts{display:flex;flex-direction:column;gap:6px;font:500 13px/18px var(--font-ui);color:var(--mutedFg)}
.facts div{display:flex;gap:8px;align-items:flex-start}
.facts svg{flex:none;color:var(--turf);margin-top:1px}
.badge-sb{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 8px;border-radius:8px;background:#E7EEFF;color:#2F5BD3;font:700 11px/1 var(--font-ui);letter-spacing:.04em;text-transform:uppercase}
`;
const stack = (n) => `<div class="stack">${Array.from({ length: n }, (_, i) => `<i style="bottom:${4 + i * 6}px"></i>`).join('')}</div>`;

function shop() {
  return `<div class="phone" id="sh-a1-shop-after">${hdr({ kicker: 'BUSINESS · DIV 15', cash: '$2,590', net: '+$91.83', md: 'MATCHDAY 121', t: '4:56' })}
  <div class="body" style="gap:10px">
    <div class="seg"><div>Stadium</div><div>Training ground</div><div class="on">Club shop</div></div>
    <div class="card" style="padding:12px 16px 4px">
      <div class="rowx"><div class="kicker">Optional · one-time packs</div><div class="sp"></div><span class="badge-sb">Sandbox</span></div>
      <div class="h2">Club investments</div>
      <div class="muted" style="margin-top:2px">Game cash sized to your income today. A head start – everything can also be earned by playing.</div>
      <div style="margin-top:6px">${packs.map(([n, m, p, k], i) => `<div class="pk" style="${i ? '' : 'border-top:0'}">${stack(k)}<div style="flex:1;min-width:0"><div style="font:700 15px/20px var(--font-ui);white-space:nowrap">${n}</div><div class="muted" style="white-space:nowrap"><b style="color:var(--turf)">${fmt(m * NET)}</b> · ${m} min of income</div></div><div class="btn sm ghost" style="min-height:48px;width:88px;padding:0;flex-direction:column;gap:1px;font-size:16px">${p}<span class="ph" style="margin:0">placeholder</span></div></div>`).join('')}</div>
    </div>
    <div class="card" style="padding:12px 16px">
      <div class="rowx"><div><div class="kicker">Optional · buy once</div><div class="h2" style="font-size:18px">Remove ads</div></div><div class="sp"></div><div><div class="pr">$3.99</div><div class="ph">placeholder</div></div></div>
      <div class="facts" style="margin-top:8px"><div>${ic.check}No ad after every second senior match</div><div>${ic.check}Sponsor bonus collected without watching</div><div style="color:var(--mutedFg)"><span style="color:var(--mutedFg);display:flex">${ic.x}</span>No cash, facilities or sporting progress included</div></div>
      <div class="rowx" style="margin-top:10px;gap:10px"><div class="btn" style="flex:1">Review · $3.99</div><div class="btn ghost" style="flex:none">Restore</div></div>
    </div>
  </div>${tabs('Business')}</div>`;
}

function confirm() {
  return `<div class="phone" id="sh-a2-confirm-after">${hdr({ kicker: 'BUSINESS · DIV 15', cash: '$2,590', net: '+$91.83', md: 'MATCHDAY 121', t: '4:55' })}
  <div class="body"><div class="seg"><div>Stadium</div><div>Training ground</div><div class="on">Club shop</div></div></div>${tabs('Business')}
  <div class="scrim"></div>
  <div class="sheet"><div class="grab"></div>
    <div class="rowx"><div class="kicker">Review purchase</div><div class="sp"></div><span class="badge-sb">Sandbox · no real money</span></div>
    <div class="rowx" style="margin-top:8px;gap:14px">${stack(2)}<div><div class="h2" style="margin:0">Club Investment</div><div class="muted">One-time · consumable</div></div></div>
    <div style="margin-top:14px;background:var(--turfSoft);border-radius:14px;padding:12px 14px">
      <div class="kicker" style="color:var(--turfEdge)">You get exactly</div>
      <div class="rowx" style="gap:8px;margin-top:4px">${coin(26)}<span class="num" style="font-size:40px;line-height:1">2,755</span></div>
      <div class="muted" style="color:var(--turfEdge)">30 minutes of your current income ($91.83/min). Locked in for this review.</div>
    </div>
    <div class="facts" style="margin-top:12px"><div>${ic.check}Added to your club cash straight away</div><div>${ic.check}No subscription, nothing repeats</div><div>${ic.info}Cash packs can't be restored on a new device</div></div>
    <div class="rowx" style="margin-top:14px;font:700 17px var(--font-ui)"><span>Price</span><div class="sp"></div><span>$2.99 <span class="ph" style="display:inline">placeholder</span></span></div>
    <div class="btn" style="margin-top:12px">Buy for $2.99</div>
    <div class="btn ghost" style="margin-top:12px">Not now</div>
  </div>${chrome()}</div>`;
}

function adFree() {
  return `<div class="phone" id="sh-a3-ad-free-owned-after">${hdr({ kicker: 'BUSINESS · DIV 15', cash: '$2,590', net: '+$91.83', md: 'MATCHDAY 121', t: '4:56' })}
  <div class="body" style="gap:10px">
    <div class="seg"><div>Stadium</div><div>Training ground</div><div class="on">Club shop</div></div>
    <div class="card" style="padding:12px 16px;background:var(--turfSoft);border-color:#B9DEC6">
      <div class="rowx"><div style="width:44px;height:44px;border-radius:14px;background:var(--turf);color:#fff;display:grid;place-items:center">${ic.check}</div><div style="flex:1"><div class="kicker" style="color:var(--turfEdge)">Owned · thank you</div><div style="font:700 18px/22px var(--font-ui)">Ad-free club</div></div></div>
      <div class="muted" style="margin-top:8px;color:var(--turfEdge)">No ads after matches. Your sponsor bonus is collected without an ad. Restores on any device with the same Apple ID.</div>
    </div>
    <div class="card" style="padding:12px 16px 4px">
      <div class="kicker">Optional · one-time packs</div><div class="h2">Club investments</div>
      <div style="margin-top:6px">${packs.slice(0, 3).map(([n, m, p, k], i) => `<div class="pk" style="${i ? '' : 'border-top:0'}">${stack(k)}<div style="flex:1;min-width:0"><div style="font:700 15px/20px var(--font-ui);white-space:nowrap">${n}</div><div class="muted" style="white-space:nowrap"><b style="color:var(--turf)">${fmt(m * NET)}</b> · ${m} min of income</div></div><div class="btn sm ghost" style="min-height:48px;width:88px;padding:0;flex-direction:column;gap:1px;font-size:16px">${p}<span class="ph" style="margin:0">placeholder</span></div></div>`).join('')}</div>
    </div>
  </div>${tabs('Business')}</div>`;
}

writeOut('shop.html', page([shop(), shop().replace('id="sh-a1-shop-after"', 'id="sh-a1-shop-after-full" style="height:1010px"'), confirm(), adFree()].join('\n'), css));
