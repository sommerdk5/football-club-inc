// Player card (sheet) – youth prospect, prime senior, veteran in Farewell Season. Reusable by Club History › Former Players.
const B = require('./base');
const { page, header, tabs, flag, pitch, stars } = B;
const SQ = require('./squad');
const bg = () => `<div class="body">${SQ.seniorTop()}${SQ.toolbar()}${SQ.seniorList(SQ.SENIORS)}</div>`;

const MEDAL = {
  servant: ['#1B7A43', 'Club servant', '12+ senior seasons'],
  ocl: ['#B8860B', 'One-club legend', 'qualifies at farewell'],
  top: ['#E4482F', 'Top scorer ×3', 'S31 · S33 · S38'],
  title: ['#14213D', 'Div 3 champion', 'Season 31'],
  promo: ['#4F7CFF', '4 promotions', 'Div 6 → Div 2'],
  youthTop: ['#FF8A3D', 'Youth top scorer', 'Y-season 27'],
  rare: ['#5B3FA8', 'Rare talent', 'arrived Y-season 30'],
  cap: ['#1B7A43', 'Captain', 'most apps in XI'],
  rec: ['#B8860B', 'Club record', 'most senior goals: 214'],
};
function medal(k, dim) {
  const [c, t, s] = MEDAL[k];
  return `<div style="flex:none;width:84px;text-align:center;opacity:${dim ? .55 : 1}">
  <svg width="44" height="50" viewBox="0 0 44 50"><path d="M14 30 L8 49 L16 44 L20 49 L24 32Z M30 30 L36 49 L28 44 L24 49 L20 32Z" fill="${c}" opacity=".75"/><circle cx="22" cy="20" r="17" fill="${c}"/><circle cx="22" cy="20" r="13" fill="none" stroke="#FFF0BF" stroke-width="1.6" ${dim ? 'stroke-dasharray="3 3"' : ''}/><path d="M22 11 L24.6 17.2 L31 17.6 L26 21.7 L27.7 28 L22 24.4 L16.3 28 L18 21.7 L13 17.6 L19.4 17.2Z" fill="#F4C430"/></svg>
  <div style="font:700 11.5px/1.2 Inter;margin-top:2px">${t}</div><div style="font:500 11px/1.2 Inter;color:var(--mfg)">${s}</div></div>`;
}

function journey(stages, cur) {
  // stages: [dept, apps, goals, note] ; future stages: null
  return `<div style="display:flex;align-items:flex-start;position:relative;margin-top:6px">
  <div style="position:absolute;left:28px;right:28px;top:15px;height:4px;background:linear-gradient(90deg,${B.DEPT_C.slice(0, cur + 1).join(',')} ${cur < 4 ? `,#D6D6BE` : ''});border-radius:2px"></div>
  ${[0, 1, 2, 3, 4].map(d => {
    const s = stages[d]; const fut = d > cur; const now = d === cur;
    return `<div style="flex:1;text-align:center;position:relative">
    <div style="width:${now ? 34 : 28}px;height:${now ? 34 : 28}px;margin:${now ? 0 : 3}px auto 0;border-radius:50%;background:${fut ? 'var(--card)' : B.DEPT_C[d]};border:${fut ? '2px dashed #B3B7A8' : now ? '3px solid #fff' : '0'};box-shadow:${now ? '0 0 0 2px ' + B.DEPT_C[d] : 'none'};color:${fut ? 'var(--mfg)' : B.DEPT_FG[d]};font:800 12px/${now ? 28 : fut ? 24 : 28}px Inter">${B.DEPT[d][0]}</div>
    <div style="font:700 11.5px Inter;margin-top:4px;color:${fut ? 'var(--mfg)' : 'var(--navy)'}">${B.DEPT[d]}</div>
    <div style="font:500 11px/1.25 Inter;color:var(--mfg)">${s ? s : fut ? 'ages ' + B.BANDS[d] : ''}</div></div>`;
  }).join('')}</div>`;
}

function ageBar(kind, age) {
  if (kind === 'senior') {
    const seg = [['Rising', 19, 23, '#9BE5AE'], ['Prime', 24, 30, '#3FA35B'], ['Seasoned', 31, 34, '#F4C430'], ['Veteran', 35, 40, '#FFA594']];
    const x = (a) => ((a - 19) / 21 * 100);
    return `<div style="position:relative;height:40px;margin-top:6px">
    <div style="display:flex;height:10px;border-radius:5px;overflow:hidden">${seg.map(([n, a, b, c]) => `<div style="width:${x(b + 1) - x(a)}%;background:${c}"></div>`).join('')}</div>
    <div style="display:flex;font:600 11px Inter;color:var(--mfg);margin-top:4px">${seg.map(([n, a, b]) => `<div style="width:${x(b + 1) - x(a)}%">${n}</div>`).join('')}</div>
    <div style="position:absolute;left:calc(${x(age + .5)}% - 15px);top:-7px;width:30px;height:24px;border-radius:7px;background:var(--navy);color:var(--chalk);font:800 12px/24px Inter;text-align:center;box-shadow:0 2px 0 #000">${age}</div></div>`;
  }
  return '';
}

function sheet({ hero, tiles, blocks, actions, dark }) {
  return `<div class="scrim"></div><div class="sheet" style="top:54px;padding:8px 14px 0;overflow:hidden;background:${dark ? '#F7F2E6' : 'var(--card)'}">
  <div class="grab"></div>${hero}
  <div style="display:flex;gap:6px;margin-top:10px">${tiles.map(([k, v, s, hl]) => `<div style="flex:1;background:${hl ? 'var(--goldSoft)' : '#F2F0E0'};border-radius:12px;padding:7px 8px"><div style="font:700 11px Inter;letter-spacing:1px;color:var(--mfg)">${k}</div><div style="font:800 16px Inter;margin-top:1px;white-space:nowrap">${v}</div><div style="font:500 11px Inter;color:var(--mfg);white-space:nowrap">${s}</div></div>`).join('')}</div>
  ${blocks.map(([t, r, body]) => `<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="kicker">${t}</span><span style="font:600 12px Inter;color:var(--mfg)">${r || ''}</span></div>${body}</div>`).join('')}
  <div style="position:absolute;left:0;right:0;bottom:0;padding:10px 14px 28px;background:linear-gradient(transparent,${dark ? '#F7F2E6' : 'var(--card)'} 22%);display:flex;gap:8px">${actions}</div></div>`;
}

function heroCard({ name, nat, country, level, dept, posn, st, age, chips, dark, sub, ribbon }) {
  const bg = dark ? 'linear-gradient(150deg,#2B2141 0%,#14213D 70%)' : `linear-gradient(150deg,${B.DEPT_C[dept]} 0%,${dept === 4 ? '#24345E' : B.DEPT_C[dept]} 45%,#14213D 120%)`;
  const fg = '#FFF8EC';
  return `<div style="position:relative;border-radius:20px;padding:14px 14px 12px;background:${bg};color:${fg};overflow:hidden;box-shadow:0 4px 0 rgba(0,0,0,.25)">
  <svg style="position:absolute;right:-30px;top:-20px;opacity:.10" width="190" height="220" viewBox="0 0 36 42"><path d="M3 4 Q18 -1 33 4 L33 20 Q33 34 18 41 Q3 34 3 20 Z" fill="#fff"/></svg>
  ${ribbon ? `<div style="display:inline-block;margin:-2px 0 8px;background:#F4C430;color:#14213D;border-radius:8px;padding:3px 8px;font:800 11px Inter;letter-spacing:.8px">${ribbon}</div>` : ''}
  <div style="display:flex;gap:12px;align-items:center">
    <div style="flex:none;width:66px;height:66px;border-radius:50%;background:${dark ? '#F4C430' : '#FFF8EC'};color:#14213D;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 0 4px rgba(255,255,255,.25)"><div style="font:700 11px Inter;letter-spacing:1px;opacity:.7">LV</div><div class="num" style="font-size:32px;line-height:1">${level}</div></div>
    <div style="min-width:0;flex:1"><div style="font:800 22px/1.1 Inter;letter-spacing:-.3px">${name}</div>
    <div style="display:flex;align-items:center;gap:6px;margin-top:5px;font:600 12.5px Inter;opacity:.95">${flag(nat)}${country} · ${age} y · ${sub}</div>
    <div style="display:flex;align-items:center;gap:8px;margin-top:6px"><span style="display:inline-flex;align-items:center;gap:4px;background:#fff;color:#14213D;border-radius:7px;padding:2px 7px 2px 4px;font:800 12px Inter">${pitch(posn, 11)}${posn}</span><span style="font-size:16px;color:#F4C430;letter-spacing:-1px">${'★'.repeat(st)}<span style="color:rgba(255,255,255,.3)">${'★'.repeat(5 - st)}</span></span><span style="font:600 11px Inter;opacity:.85">potential</span></div></div>
  </div>
  <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">${chips}</div></div>`;
}
const hchip = (t, bg = 'rgba(255,255,255,.16)', fg = '#FFF8EC') => `<span style="border-radius:7px;padding:3px 8px;font:700 11px Inter;letter-spacing:.6px;background:${bg};color:${fg}">${t}</span>`;

function curveSvg() {
  // level by age (placeholder shape): rises with training, gentle decline from 31
  const pts = [[19, 40], [21, 62], [23, 85], [25, 100], [27, 108], [30, 115]];
  const fut = [[30, 115], [32, 114], [34, 110], [36, 104], [38, 97]];
  const X = a => 8 + (a - 19) / 19 * 344, Y = l => 70 - (l - 30) / 95 * 62;
  const p = (arr) => arr.map(([a, l], i) => `${i ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(l).toFixed(1)}`).join(' ');
  return `<svg width="362" height="86" viewBox="0 0 362 86" style="display:block;margin-top:4px">
  <rect x="${X(24)}" y="2" width="${X(31) - X(24)}" height="70" fill="#DCEFD2" rx="4"/><text x="${X(27.5)}" y="14" text-anchor="middle" font-family="Inter" font-weight="700" font-size="11" fill="#2E7F45" dy="54">PRIME 24–30</text><text x="${X(30)+10}" y="${Y(115)-10}" font-family="Inter" font-weight="800" font-size="11" fill="#14213D">now</text>
  <path d="${p(pts)}" fill="none" stroke="#14213D" stroke-width="3" stroke-linecap="round"/>
  <path d="${p(fut)}" fill="none" stroke="#8E95A6" stroke-width="2.5" stroke-dasharray="5 5"/>
  <circle cx="${X(30)}" cy="${Y(115)}" r="6" fill="#F4C430" stroke="#14213D" stroke-width="2"/>
  ${[19, 23, 27, 31, 35, 38].map(a => `<text x="${X(a)}" y="84" text-anchor="middle" font-family="Inter" font-weight="600" font-size="11" fill="#5E6253">${a}</text>`).join('')}</svg>`;
}

function youthProspect() {
  const hero = heroCard({ name: 'Kwame Asante', nat: 'GH', country: 'Ghana', level: 9, dept: 2, posn: 'FWD', st: 5, age: 14, sub: 'Talent', ribbon: '★ RARE TALENT',
    chips: hchip('HOMEGROWN', '#DCEFD2', '#12592F') + hchip('TALENT · AGES 13–15') + hchip('YOUTH TOP SCORER') });
  return page(`${header({ kicker: 'SQUAD · DIV 2' })}${bg()}${tabs()}${sheet({
    hero,
    tiles: [['AGE', '14', 'Talent 13–15'], ['FEE', '+$0.50', 'per min'], ['NEXT STEP', 'Lv 9/10', '1 level to Academy', true], ['AT CLUB', '6 yrs', 'joined at 8']],
    blocks: [
      ['Journey', 'apps · goals', journey(['—', '62 · 41', '19 · 14'], 2)],
      ['What to expect', '', `<div class="note" style="margin-top:4px;color:var(--navy)">Moves up to Academy at <b>Lv 10</b> – or one year early, at 15. <b>Senior debut expected at 18–19</b> (about Season 49). A 5★ potential trains a little cheaper and keeps more value later. <span style="color:var(--mfg)">No guarantee: level comes from training.</span></div><div style="margin-top:8px;background:#ECE6FA;border-radius:12px;padding:8px 10px;font:600 12.5px/1.35 Inter;color:#3D2A78">★ Highest potential to come through your academy since <b>Paul Schneider</b> (Season 12).</div>`],
      ['Honours', '2', `<div style="display:flex;gap:4px;margin-top:6px">${medal('rare')}${medal('youthTop')}${medal('servant', true)}</div>`],
    ],
    actions: `<div class="btn b-green" style="flex:1.4">Train +1<small>$0.80 → Lv 10 · Ready ↑</small></div><div class="btn b-ghost" style="flex:1">Sell<small>potential fee $1.2K</small></div>`,
  })}`);
}

function primeSenior() {
  const hero = heroCard({ name: 'António Santos', nat: 'PT', country: 'Portugal', level: 135, dept: 4, posn: 'MID', st: 4, age: 30, sub: 'Senior · Starting XI',
    chips: hchip('HOMEGROWN', '#DCEFD2', '#12592F') + hchip('STARTING XI', '#F4C430', '#14213D') + hchip('11 SENIOR SEASONS') });
  return page(`${header({ kicker: 'SQUAD · DIV 2' })}${bg()}${tabs()}${sheet({
    hero,
    tiles: [['AGE', '30', 'Prime'], ['WAGE', '$4.85', 'per min'], ['VALUE', '$378K', 'fixed price', true], ['AT CLUB', '25 yrs', 'joined at 5']],
    blocks: [
      ['Career stage', 'value eases from 24', ageBar('senior', 30)],
      ['Journey', 'apps · goals · 974 · 136 total', journey(['40 · 23', '58 · 31', '41 · 19', '52 · 21', '783 · 42'], 4)],
      ['Level by age', 'expected curve · individual', curveSvg()],
      ['Honours', '5', `<div style="display:flex;gap:0;margin-top:6px;overflow:hidden">${medal('title')}${medal('promo')}${medal('cap')}${medal('servant', true)}</div>`],
    ],
    actions: `<div class="btn b-green" style="flex:1.2">Train +1<small>$105.8K</small></div><div class="btn b-soft" style="flex:1">Sell<small>$378K · 2 taps</small></div>`,
  })}`);
}

function veteranFarewell() {
  const hero = heroCard({ name: 'Paul Schneider', nat: 'DE', country: 'Germany', level: 160, dept: 4, posn: 'FWD', st: 4, age: 36, sub: 'Senior', dark: true, ribbon: 'FAREWELL SEASON',
    chips: hchip('HOMEGROWN', '#DCEFD2', '#12592F') + hchip('ONE-CLUB PLAYER') + hchip('31 YEARS AT TESTBRIDGE', '#F4C430', '#14213D') });
  const left = `<div style="margin-top:6px;background:#2B2141;color:#FFF8EC;border-radius:14px;padding:10px 12px;display:flex;align-items:center;gap:12px">
   <div style="flex:none;text-align:center"><div style="font:800 26px/1 Inter;color:#F4C430">7</div><div style="font:700 11px Inter;letter-spacing:1px;opacity:.8">MATCHES<br>LEFT</div></div>
   <div style="flex:1"><div style="display:flex;gap:3px">${Array.from({ length: 12 }, (_, i) => `<span style="flex:1;height:8px;border-radius:2px;background:${i < 5 ? '#F4C430' : 'rgba(255,255,255,.18)'}"></span>`).join('')}</div>
   <div style="font:500 12px/1.35 Inter;margin-top:6px;opacity:.92">This season: 5 apps · 3 goals. Last match: <b>MD 12 vs Kilnbrook</b> (home). He plays as long as he makes the XI.</div></div></div>`;
  return page(`${header({ kicker: 'SQUAD · DIV 2' })}${bg()}${tabs()}${sheet({
    dark: true, hero,
    tiles: [['AGE', '36', 'Veteran'], ['SENIOR', '950', 'apps'], ['GOALS', '214', 'club record', true], ['SEASONS', '18', 'as senior']],
    blocks: [
      ['Final season', 'chosen by the calendar', left],
      ['Journey', 'apps · goals', journey(['38 · 29', '61 · 44', '40 · 31', '55 · 37', '950 · 214'], 4)],
      ['At season end', '', `<div class="note" style="margin-top:4px;color:var(--navy)">Farewell card in the season review · stays in <b>Club History › Former Players</b> · qualifies for the <b>Hall of Legends</b> – you decide whether to induct him.</div>`],
      ['Honours', 'legend status at farewell', `<div style="display:flex;gap:0;margin-top:6px;overflow:hidden">${medal('rec')}${medal('top')}${medal('servant')}${medal('ocl', true)}</div>`],
    ],
    actions: `<div class="btn b-navy" style="flex:1.5">Farewell plan ›<small>farewell card at season end</small></div><div class="btn b-ghost" style="flex:1">Sell<small>$232K</small></div>`,
  })}`);
}

function register(add) {
  add('b01-card-youth-prospect', youthProspect());
  add('b02-card-prime-senior', primeSenior());
  add('b03-card-veteran-farewell', veteranFarewell());
}
module.exports = { register, heroCard, hchip, medal, journey, MEDAL };
