// Season-end generational overview (retirements, debutants, moves, transition) – one screen, celebration first.
const B = require('./base');
const { page, flag, pos, stars, lv, pitch } = B;

function avatar(name, init, ps, st, nat, sub) {
  return `<div style="flex:1;text-align:center">
  <div style="width:62px;height:62px;margin:0 auto;border-radius:50%;background:linear-gradient(150deg,#4F7CFF,#14213D);color:#FFF8EC;font:800 21px/62px Inter;box-shadow:0 0 0 3px #F4C430;position:relative">${init}<span style="position:absolute;right:-6px;bottom:-4px;background:#fff;border-radius:6px;padding:1px 4px;box-shadow:0 1px 2px rgba(0,0,0,.2);display:flex;align-items:center;gap:2px;font:800 11px/14px Inter;color:#14213D">${pitch(ps, 8)}${ps}</span></div>
  <div style="font:700 13.5px Inter;margin-top:8px">${name} ${flag(nat)}</div><div>${stars(st)}</div><div style="font:500 11.5px Inter;color:var(--mfg)">${sub}</div></div>`;
}

function seasonEnd(tall) {
  const flow = [['Children → Youth', 9, 0], ['Youth → Talent', 7, 1], ['Talent → Academy', 6, 2], ['Academy → Senior', 2, 3]];
  const ageMap = [['Rising 19–23', 7, '#9BE5AE'], ['Prime 24–30', 11, '#3FA35B'], ['Seasoned 31–34', 5, '#F4C430'], ['Veteran 35+', 2, '#FFA594']];
  return page(`<div style="background:radial-gradient(130% 100% at 50% 0%,#2E3F7A 0%,#14213D 70%);color:#FFF8EC;padding:62px 18px 18px;border-radius:0 0 28px 28px;position:relative;overflow:hidden">
  ${Array.from({ length: 14 }, (_, i) => `<span style="position:absolute;left:${(i * 61) % 380}px;top:${30 + (i * 43) % 150}px;width:7px;height:4px;background:${['#F4C430', '#4F7CFF', '#FFF8EC', '#E4482F'][i % 4]};transform:rotate(${i * 41}deg);opacity:.8"></span>`).join('')}
  <div style="font:800 12px Inter;letter-spacing:2px;color:#F4C430">SEASON 44 REVIEW · TESTBRIDGE ROVERS</div>
  <div style="font:800 27px/1.1 Inter;margin-top:6px">A new generation<br>steps up</div>
  <div style="font:500 13.5px Inter;color:#C9CFDD;margin-top:6px">3rd in Division 2 · everyone is one year older</div>
  <div style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap">${['2 senior debuts', '24 moved up', '2 farewells', '6 waiting', '1 auto-sold'].map(t => `<span style="background:rgba(255,255,255,.12);border-radius:999px;padding:5px 10px;font:700 12px Inter">${t}</span>`).join('')}</div></div>
  <div class="body" style="top:${tall ? 0 : 268}px;padding-top:12px">
  <div class="card" style="padding:12px">
   <div class="kicker" style="color:var(--navy)">🎓 Class of Season 45 · senior debuts</div>
   <div style="display:flex;gap:8px;margin-top:12px">${avatar('Jonas Berg', 'JB', 'FWD', 4, 'NO', '19 · from Children, age 6')}${avatar('Theo Whitlock', 'TW', 'GK', 3, 'GB', '19 · from Youth, age 10')}
   <div style="flex:.8;text-align:center"><div style="width:62px;height:62px;margin:0 auto;border-radius:50%;background:var(--muted);font:800 18px/62px Inter;color:var(--navy)">+22</div><div style="font:600 12.5px/1.3 Inter;margin-top:8px">juniors moved<br>up a step</div></div></div>
   <div style="margin-top:12px;display:flex;flex-direction:column;gap:6px">${flow.map(([t, n, d]) => `<div style="display:flex;align-items:center;gap:8px;font:600 12.5px Inter"><span style="width:128px">${t}</span><span style="flex:1;height:10px;border-radius:5px;background:#ECEAD8;overflow:hidden"><span style="display:block;height:100%;width:${n / 9 * 100}%;background:linear-gradient(90deg,${B.DEPT_C[d]},${B.DEPT_C[d + 1]})"></span></span><b style="width:18px;text-align:right">${n}</b></div>`).join('')}</div>
  </div>
  <div class="card" style="margin-top:10px;overflow:hidden;background:#2B2141;border-color:#2B2141;color:#FFF8EC;box-shadow:0 2px 0 #000">
   <div style="padding:12px 12px 10px"><div style="font:700 11px Inter;letter-spacing:1.4px;color:#F4C430">👏 FAREWELL · ONE-CLUB LEGEND</div>
   <div style="display:flex;gap:12px;align-items:center;margin-top:8px"><div style="flex:none;width:58px;height:58px;border-radius:50%;background:#F4C430;color:#14213D;display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font:700 11px Inter;letter-spacing:1px">LV</span><b style="font:800 20px/1 Inter">160</b></div>
   <div class="grow"><div style="font:800 19px Inter">Paul Schneider ${flag('DE')}</div><div style="font:500 12.5px/1.4 Inter;color:#D8D2EA">FWD · age 5 → 36 · 31 years at Testbridge<br><b style="color:#fff">950 senior apps · 214 goals (club record)</b> · Div 3 title · 3× top scorer</div></div></div>
   <div style="display:flex;gap:8px;margin-top:10px"><div class="btn b-gold" style="flex:1.3;min-height:42px;font-size:13.5px">Induct into Hall of Legends<small>your choice · Club History</small></div><div class="btn" style="flex:1;min-height:42px;font-size:13.5px;background:rgba(255,255,255,.1);color:#fff">Farewell card ›</div></div></div>
   <div style="background:rgba(255,255,255,.06);padding:9px 12px;display:flex;align-items:center;gap:10px;font:500 12.5px Inter;color:#D8D2EA"><span style="flex:none">${lv(58, 4, 'sm').replace('background:#14213D', 'background:#3A3160')}</span><span class="grow"><b style="color:#fff">Alfie Robinson</b> · DEF · 33 · 852 apps · 111 goals · <span style="color:#9BE5AE">Club servant</span></span><span style="font:700 12.5px Inter;color:#F4C430">Card ›</span></div>
  </div>
  <div class="card" style="margin-top:10px;padding:12px">
   <div style="display:flex;justify-content:space-between"><span class="kicker" style="color:var(--navy)">Senior age map · 25 players</span><span style="font:600 12px Inter;color:var(--mfg)">avg 26.4 y (−0.8)</span></div>
   <div style="display:flex;height:22px;border-radius:7px;overflow:hidden;margin-top:8px">${ageMap.map(([t, n, c]) => `<div style="width:${n / 25 * 100}%;background:${c};font:800 12px/22px Inter;text-align:center;color:#14213D">${n}</div>`).join('')}</div>
   <div style="display:flex;margin-top:4px">${ageMap.map(([t, n]) => `<div style="width:${n / 25 * 100}%;font:600 11px/1.2 Inter;color:var(--mfg);overflow:hidden;white-space:nowrap">${t.split(' ')[0]}</div>`).join('')}</div>
   <div style="margin-top:8px;font:500 12.5px/1.4 Inter">Likely goodbyes next year: <b>Noé Dupont</b> (35, FWD) · <b>Paul Braun</b> (34, DEF). FWD reserves: Jonas Berg, Sato Keita.</div>
  </div>
  <div class="card" style="margin-top:10px;overflow:hidden">
   <div class="sec"><span class="t">NO ONE LEFT UNNOTICED</span><span class="r">Season log ›</span></div>
   <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;border-top:1px solid #ECEAD8"><span class="chip c-trans">TRANSITION 6/6</span><span class="grow" style="font:500 12.5px Inter">6 graduates wait up to 6 matchdays for a slot</span><span style="font:700 12.5px Inter;color:var(--trans)">Open ›</span></div>
   <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;border-top:1px solid #ECEAD8"><span class="chip c-trans">AUTO-SOLD</span><span class="grow" style="font:500 12.5px Inter">Kasper Lund (DEF, 19) · no place · +$1,100</span></div>
   <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;border-top:1px solid #ECEAD8"><span class="chip c-slot">SOLD</span><span class="grow" style="font:500 12.5px Inter">3 sales this season · +$15,600</span></div>
  </div>
  <div class="card" style="margin-top:10px;padding:12px;display:flex;gap:10px;font:500 12.5px/1.4 Inter">
   <div class="grow"><div class="kicker" style="color:var(--navy)">Money next season</div>Wages freed +$10.11/min · new seniors −$0.60 · yearly raises −$3.19</div><div style="text-align:right"><div style="font:700 11px Inter;color:var(--mfg)">NET</div><div style="font:800 18px Inter;color:var(--pos)">+$2077</div><div style="font:600 11px Inter;color:var(--mfg)">/min (+6)</div></div></div>
  </div>
  <div style="position:absolute;left:0;right:0;bottom:0;padding:12px 14px 30px;background:linear-gradient(transparent,#EEF1E2 30%);z-index:20"><div class="btn b-green" style="min-height:52px;font-size:16px">Start Season 45 ›<small>nothing is sold without your OK</small></div></div>`, { tall, label: 'PROTOTYPE · S3 · NEW · SEASON-END GENERATIONS' });
}

function register(add) {
  add('f01-season-end-generations', seasonEnd(false));
  add('f01-season-end-generations-full', seasonEnd(true), { tall: true, scale: 1, dir: 'screens/full' });
}
module.exports = { register };
