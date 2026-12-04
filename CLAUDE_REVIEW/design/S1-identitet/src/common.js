// Shared chrome for S1 screen prototypes (status bar, header/HUD, tab bar). PROTOTYPE.
(function () {
  const CLUB = { name: 'Testbridge Rovers', shortName: 'TBR', primary: '#7A2E8E', secondary: '#FFD466', crest: 'shield' };
  const flag = (cc) => `<img class="flag" src="../../../../artifacts/club-empire/assets/flags/${cc}.png" alt="">`;
  const statusBar = () => `<div class="statusbar"><span>9:41</span><div class="di"></div><span class="sys">
    <svg width="18" height="12" viewBox="0 0 18 12" fill="#fff"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
    <svg width="26" height="13" viewBox="0 0 26 13"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="#fff" opacity=".5"/><rect x="2" y="2" width="18" height="9" rx="2" fill="#fff"/><rect x="24" y="4" width="1.6" height="5" rx=".8" fill="#fff" opacity=".5"/></svg></span></div>`;
  const ring = (frac) => { const r = 10, c = 2 * Math.PI * r; return `<svg class="ring" viewBox="0 0 26 26"><circle cx="13" cy="13" r="${r}" fill="none" stroke="#3A4C7A" stroke-width="3.5"/><circle cx="13" cy="13" r="${r}" fill="none" stroke="#F4C430" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${c * frac} ${c}" transform="rotate(-90 13 13)"/></svg>`; };
  function header({ kicker = 'CLUB GROUNDS · DIV 15', cash = '2,587', net = '+$91.83', md = 'Matchday 121', time = '4:58', frac = 0.04, quick = true } = {}) {
    return `<div class="hdr">
      <div class="hdr-top">${crestSVG({ shape: CLUB.crest, primary: CLUB.primary, secondary: CLUB.secondary, label: CLUB.shortName, size: 46 })}
        <div class="hdr-id"><div class="kicker">${kicker}</div><div class="hdr-name">${CLUB.name}</div></div>
        <div class="cash">${coin(21)}<span>$${cash}</span></div></div>
      <div class="hud">
        <div class="hud-pill">${icon('income', 20, '#9BE5AE', 2.4)}<span class="lbl">Net</span><span class="val pos" style="margin-left:auto">${net}<small style="font:600 12px var(--font-ui);color:#A9B3C9">/min</small></span></div>
        <div class="hud-pill"><span class="lbl" style="color:#F4C430">${md}</span><span class="val" style="margin-left:auto">${time}</span><div class="hud-bar"><span style="width:${Math.max(4,frac*100)}%"></span></div></div>
      </div>
      ${quick ? `<div class="quick">
        <button class="btn sm ghost-navy left" style="min-height:52px">+ Coaches<small>${coin(14)} $3,235</small></button>
        <button class="btn sm turf left" style="min-height:52px;flex:1">Train Noah Weber<small>${coin(14)} $2.00</small></button>
      </div>` : ''}
    </div>`;
  }
  const TABS = [['club', 'Club'], ['squad', 'Squad'], ['league', 'League'], ['business', 'Business'], ['more', 'More']];
  const tabbar = (active) => `<div class="tabbar">${TABS.map(([k, l]) => `<div class="tab ${k === active ? 'on' : ''}">${icon(k, 25, 'currentColor', k === active ? 2.3 : 2)}<span>${l}</span></div>`).join('')}</div><div class="homebar"></div>`;
  window.FCI = { CLUB, flag, statusBar, header, tabbar, ring };
})();
