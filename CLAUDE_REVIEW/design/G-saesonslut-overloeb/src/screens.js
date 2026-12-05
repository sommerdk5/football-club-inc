// G · Season-end overflow decision + F1 career profiles. PROTOTYPE ONLY – not app code.
// Reuses the F-samlet kit unchanged (header 114 pt, tab bar, rows, pill buttons, tokens v1.1); only adds a few
// local styles (checkbox, decision chip, capacity meter, phase cells, profile bar).
const K = require('../../F-samlet/src/kit');
const D = require('./gdata');
const { hud, hudClub, tabbar, B, arrow, illus, lv, flag, hgI, stars, starc, posc, back, windowArt, sell } = K;
const { SEN, PROFILES, phase, WAIT, DEBUT, ALFIE, ST, k } = D;

// F-samlet's page() points at ../tokens.css and ../assets – rewrite for this folder (proto/ -> ../../F-samlet/)
const page = (inner, o) => K.page(inner, o).replace(/\.\.\/tokens\.css/g, '../../F-samlet/tokens.css').replace(/\.\.\/assets\//g, '../../F-samlet/assets/');

const GCSS = `<style>
.chk{width:44px;height:44px;display:flex;align-items:center;justify-content:center;flex:none;margin:0 -10px 0 -12px}
.chk i{width:24px;height:24px;border-radius:7px;border:2px solid #9AA0B2;background:#fff;display:flex;align-items:center;justify-content:center;font-style:normal;color:#fff;font-weight:800;font-size:15px}
.chk.on i{background:var(--navy);border-color:var(--navy)}
.dec{flex:none;min-width:80px;height:44px;border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;font-size:14px;line-height:16px;padding:0 10px;border-bottom:3px solid}
.dec small{font-size:12px;font-weight:600}
.dec.pro{background:var(--primary);color:#fff;border-color:var(--primary-edge)}.dec.pro small{color:#E4F3E8}
.dec.keep{background:var(--c-transition-soft);color:var(--c-transition);border-color:#CFC2F2}.dec.keep small{color:#5B4A8C}
.dec.sel{background:var(--muted);color:var(--navy);border-color:#C9C9B0}.dec.sel small{color:var(--muted-fg)}
.dec.stay{background:#fff;color:var(--navy);border:1.5px solid var(--border);border-bottom:3px solid var(--border)}
.m2{font-size:13px;line-height:17px;color:var(--muted-fg);margin-top:2px}.m2 b{color:var(--navy);font-weight:700}
.mtrs{display:flex;gap:8px}.mtr{flex:1;background:#F6F3E4;border-radius:14px;padding:7px 10px}
.mtr .k{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--muted-fg)}
.mtr .v{font-family:var(--font-display);font-size:24px;line-height:26px;font-weight:700}
.mtr .v s{text-decoration:none;color:var(--muted-fg);font-size:18px}
.mtr .bar{height:6px;margin-top:4px}
.over{color:var(--c-transition);font-weight:700}
.chipx{display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius:6px;font-size:12px;font-weight:700;background:var(--c-transition-soft);color:var(--c-transition);flex:none}
.foot{position:absolute;left:0;right:0;bottom:0;background:var(--card);border-top:1px solid var(--border);padding:10px 16px 30px;z-index:12;display:flex;flex-direction:column;gap:8px;box-shadow:0 -8px 24px #14213D18}
.tot{display:flex;gap:6px}.tot div{flex:1;min-width:0;text-align:center;background:#F6F3E4;border-radius:12px;padding:5px 4px}
.tot b{display:block;font-family:var(--font-display);font-size:20px;line-height:22px}.tot span{font-size:12px;font-weight:700;color:var(--muted-fg);white-space:nowrap}
.pos{color:var(--positive)}
.cells{display:flex;gap:3px;flex:none}
.cells i{width:42px;height:28px;border-radius:7px;font:700 12px/28px Inter;text-align:center;font-style:normal}
.cells i.s{background:#CDEFD6;color:#155C33}.cells i.d{background:var(--c-gold-soft);color:var(--c-gold-ink)}
.cells i.w{background:repeating-linear-gradient(135deg,#E6E1F2 0 5px,#D5CCEA 5px 10px);color:var(--c-farewell)}
.cells i.x{background:var(--c-farewell);color:var(--gold)}.cells i.g{background:transparent;border:1.5px dashed #C9C9B0;color:#8A8E7E;line-height:25px}
.cells i.h{background:transparent;color:var(--muted-fg);height:18px;line-height:18px}
.lg{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--muted-fg);font-weight:600}.lg span{display:inline-flex;align-items:center;gap:4px}
.lg i{display:inline-block;width:14px;height:14px;border-radius:4px}
.pline{font-size:13px;line-height:17px;font-weight:600;margin-top:2px;white-space:nowrap}
.pline.s{color:#155C33}.pline.d{color:var(--c-gold-ink)}.pline.w{color:var(--c-transition)}.pline.x{color:var(--c-farewell)}
.pbar{position:relative;height:30px;margin-top:6px}
.pbar .t{position:absolute;top:12px;left:0;right:0;height:10px;border-radius:5px;overflow:hidden;display:flex}
.pbar .win{position:absolute;top:6px;height:22px;border-radius:6px;border:2px solid var(--c-farewell);background:repeating-linear-gradient(135deg,#2B214122 0 4px,transparent 4px 8px)}
.pbar .me{position:absolute;top:0;width:30px;height:30px;border-radius:15px;background:var(--navy);color:#fff;font:700 13px/30px var(--font-display);text-align:center;margin-left:-15px;box-shadow:0 0 0 2px #fff}
.ticks{display:flex;justify-content:space-between;font-size:12px;color:var(--muted-fg);margin-top:2px}
.cmp{display:flex;gap:6px}.cmp div{flex:1;border-radius:12px;padding:6px 8px;background:#F6F3E4;font-size:12px;line-height:16px;color:var(--muted-fg)}
.cmp div b{display:block;font-size:13px;color:var(--navy)}.cmp div.on{background:var(--navy);color:#C9CEDA}.cmp div.on b{color:#fff}
.dseg{display:flex;background:var(--muted);border-radius:24px;flex:none}
.dseg div{flex:1;height:52px;border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:12px;font-weight:600;color:#3D4134;position:relative;line-height:14px}
.dseg div b{font-family:var(--font-display);font-size:19px;line-height:20px;color:var(--navy)}
.dseg div.on{background:var(--navy);color:#C9CEDA}.dseg div.on b{color:#fff}
.dseg i{position:absolute;top:-5px;right:2px;min-width:20px;height:20px;border-radius:10px;font:700 12px/20px Inter;color:#fff;font-style:normal;padding:0 5px;text-align:center}
.secl{display:flex;justify-content:space-between;align-items:baseline;padding:2px 2px 0}.secl .t{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted-fg)}.secl .r{font-size:13px;font-weight:600;color:var(--muted-fg)}
.clock{display:flex;gap:12px;align-items:center;background:#fff;border-radius:14px;padding:10px 12px}
</style>`;
const dseg = (on, counts, badges = {}) => `<div class="dseg">${['Children', 'Youth', 'Talent', 'Academy', 'Senior'].map((d, i) => `<div class="${i === on ? 'on' : ''}">${d}<b>${counts[i]}</b>${badges[i] ? `<i style="background:${badges[i][1]}">${badges[i][0]}</i>` : ''}</div>`).join('')}</div>`;
const secl = (t, r = '') => `<div class="secl"><span class="t">${t}</span><span class="r">${r}</span></div>`;
const clockSVG = (left, of = 6, size = 44) => { const r = size / 2 - 4, c = 2 * Math.PI * r; return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="flex:none"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="#ECE6FA" stroke-width="5" fill="none"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="#5B3FA8" stroke-width="5" fill="none" stroke-dasharray="${c * left / of} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})" stroke-linecap="round"/><text x="${size / 2}" y="${size / 2 + 5}" text-anchor="middle" font-family="Inter" font-weight="800" font-size="14" fill="#5B3FA8">${left}</text></svg>`; };
const PH_TXT = { s: 'Strong', d: 'Declining', w: 'Retire window', x: 'Farewell', g: '—' };
const profLine = (p, age = p.age) => {
  const ph = phase(p, age), P = p.prof;
  const t = ph === 'x' ? 'Farewell Season · retires at season end'
    : ph === 'w' ? `${P.name} · may retire (${P.win[0]}–${P.win[1]})`
      : ph === 'd' ? `${P.name} · declining since ${P.decline}`
        : `${P.name} · decline from ~${P.decline}`;
  return `<div class="pline ${ph}">${t}</div>`;
};

// ---------------------------------------------------------------- 1 · Season review with overflow card
function review() {
  const st = ST.review;
  const top = WAIT.filter(p => ['Lucas Ferreira', 'Kofi Mensah'].includes(p.name));
  const mini = (p) => `<div class="row" style="min-height:48px;padding:4px 0">${lv(p.lv, 3)}<div class="grow"><div class="l1"><span class="rt">${p.name}</span>${flag(p.cc)}${p.over ? '<span class="chipx">Over capacity</span>' : ''}</div><div class="meta">${posc(p.pos)}<span>19 y</span>${starc(p.st)}<span>· sells <b style="color:var(--navy)">${p.v}</b></span></div></div></div>`;
  return page(`${GCSS}${hud(st, 'Season 999 review', 'SEASON END · REVIEW · 1000 H')}
  <div class="scroll" style="padding-bottom:110px;gap:10px">
    <div class="card dark" style="gap:4px;flex-direction:row;align-items:center"><div class="grow"><div class="ck">Season 999 · complete</div><div class="ct l">3rd in Division 2</div><div class="rs">1 senior debut · 1 farewell · 10 graduates</div></div></div>
    <div class="card trans" style="gap:8px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><div class="ck">Squad changes · decide by MD 12018</div><div class="num" style="font-size:26px;color:var(--c-transition)">9/6</div></div>
      <div class="ct">9 graduates have no Senior slot</div>
      <div class="cb" style="color:#3B2C6E">6 fit in the transition group, 3 over capacity. All wait 6 matchdays – the season goes on.</div>
      <div style="background:#fff;border-radius:14px;padding:0 12px">${top.slice(1).map(mini).join('')}<div class="row" style="min-height:44px"><div class="grow rs wrap">+8 more · Lv 15–23 · Lucas Ferreira 4★</div>${arrow}</div></div>
      <div class="cb wrap" style="color:#14213D;background:var(--c-gold-soft);border-radius:12px;padding:8px 10px"><b>Suggested:</b> promote Kofi Mensah (5★) in Alfie Robinson's slot, keep 6, sell 2 → <b class="pos">+${k(D.sugCash)}</b>, group back to 6/6.</div>
      <div style="display:flex;gap:8px">${B('flex', 'Review 9 players')}${B('ghost', 'Later')}</div>
      <div class="rs wrap" style="color:#3B2C6E">If you do nothing: all 9 are sold at fair value after MD 12018 (+${k(D.allAuto)}) and listed in Club History.</div>
    </div>
    <div class="card" style="padding:2px 14px;gap:0">
      <div class="row">${lv(DEBUT.lv)}<div class="grow"><div class="l1"><span class="rt">Mathis Laurent</span>${flag('FR')}${hgI}<span class="tag g" style="height:22px">Debut</span></div><div class="meta">${posc('MID')}<span>19 y</span>${starc(4)}<span>· takes Schneider's slot</span></div><div class="pline s">Profile revealed: Normal · decline from ~31</div></div></div>
      <div class="row">${lv(160)}<div class="grow"><div class="l1"><span class="rt">Paul Schneider</span>${flag('DE')}${hgI}</div><div class="rs">Retires · 204 apps · 31 years at Testbridge</div></div><div class="act" style="background:var(--c-farewell);color:var(--gold);border-color:#120C20"><span>Farewell</span><small style="color:#D8D2E8">card ›</small></div></div>
    </div>
  </div>
  <div class="foot" style="padding:10px 16px 26px">${B('dark', 'Continue · Season 1000 is under way', 'squad changes can wait until MD 12018')}</div>
  ${illus('Graduates & values illustrative')}`);
}

// ---------------------------------------------------------------- 2 · Decision sheet
const decChip = (d, p) => d === 'pro' ? `<div class="dec pro"><span>Promote</span><small>wage ${p.w}</small></div>`
  : d === 'sel' ? `<div class="dec sel"><span>Sell</span><small>+${p.v}</small></div>`
    : d === 'stay' ? `<div class="dec stay"><span>Keep</span><small>in Senior</small></div>`
      : `<div class="dec keep"><span>Wait</span><small>line ${p.line}${p.over ? ' · over' : ''}</small></div>`;
function grow(p, d, chk = false, senior = false, selMode = true) {
  return `<div class="row" style="padding:8px 0;align-items:center">${selMode ? `<div class="chk${chk ? ' on' : ''}"><i>${chk ? '✓' : ''}</i></div>` : ''}${lv(p.lv, senior ? 4 : 3)}
  <div class="grow"><div class="l1"><span class="rt">${p.name}</span>${flag(p.cc)}</div>
  <div class="meta">${posc(p.pos)}<span>${senior ? 34 : 19} y</span>${starc(p.st)}</div>
  <div class="m2">Sale <b>${p.v}</b> · <b>${p.w}</b>/min</div>${senior ? profLine(p, 34) : ''}</div>${decChip(d, p)}</div>`;
}
const decOf = (p) => D.SUG.promote.includes(p.name) ? 'pro' : D.SUG.sell.includes(p.name) ? 'sel' : 'keep';
function sheetShell(st, proto, body, foot) {
  return page(`${GCSS}${hud(st, 'Squad · Div 2', proto)}<div class="scroll" style="opacity:.35"><div class="card" style="height:300px"></div></div>
  <div class="scrim" style="background:#0A122680"></div>
  <div class="sheet" style="top:62px;bottom:0;gap:10px;padding:8px 16px 0;overflow:hidden"><div class="grab"></div>${body}</div>${foot}`);
}
function decision() {
  const body = `<div style="display:flex;align-items:baseline;justify-content:space-between"><div class="title" style="font-size:22px;line-height:28px">Squad changes · S1000</div><div class="rs">Due MD 12018</div></div>
    <div class="mtrs"><div class="mtr"><div class="k">Senior</div><div class="v">25/25</div><div class="bar"><i style="width:100%;background:var(--navy)"></i></div></div>
      <div class="mtr"><div class="k">Transition group</div><div class="v"><s>9/6</s> → 6/6</div><div class="bar"><i style="width:100%;background:var(--c-transition)"></i></div></div></div>
    <div class="card gold" style="gap:4px;padding:10px 14px;flex-direction:row;align-items:center"><div class="grow"><div class="ck" style="color:var(--c-gold-ink)">Suggestion applied</div><div class="cb wrap" style="color:#3D4134">FWD loses Schneider and Kofi is 5★: he takes the slot of Alfie Robinson (34, past his peak). Two 2★ keepers are sold – you have 3 GKs.</div></div><div class="act" style="min-width:64px"><span>Reset</span></div></div>
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="t" style="font-size:12px;font-weight:700;letter-spacing:.08em;color:var(--muted-fg)">GRADUATES · 9 · BY LINE</span><span class="rs" style="font-weight:600">Select</span></div>
    <div class="card" style="padding:0 14px;gap:0">${WAIT.slice(0, 2).map(p => grow(p, decOf(p), false, false, false)).join('')}${grow(WAIT[6], 'pro', false, false, false)}</div>`;
  const foot = `<div class="foot"><div class="tot"><div><b class="pos">+${k(D.sugCash)}</b><span>cash now</span></div><div><b class="pos">−$${Math.abs(D.sugWage).toFixed(2)}</b><span>wages /min</span></div><div><b>25/25</b><span>Senior</span></div><div><b>6/6</b><span>group</span></div></div>
    ${B('', 'Confirm 4 changes', 'promote 1 · sell 1 senior + 2 graduates · 6 wait')}</div>`;
  return sheetShell(ST.review, 'OVERFLOW DECISION · SUGGESTION', body, foot);
}
function decisionMulti() {
  const sel = ['Diego Navarro', 'Tiago Nunes', 'Ryo Tanaka'];
  const rows = WAIT.slice(5).map(p => grow(p, sel.includes(p.name) ? 'keep' : decOf(p) === 'sel' ? 'keep' : decOf(p), sel.includes(p.name))).join('');
  const body = `<div style="display:flex;align-items:baseline;justify-content:space-between"><div class="title" style="font-size:22px;line-height:28px">3 selected</div><div class="rs" style="font-weight:700;color:var(--primary)">Done</div></div>
    <div style="display:flex;gap:6px;flex:none">${['All 9', 'Over capacity 3', 'GK 2', '4–5★ 2'].map((t, i) => `<span class="tag ${i === 0 ? 'k' : 'n'}" style="height:44px;border-radius:22px;padding:0 12px;text-transform:none;letter-spacing:0;font-size:13px">${t}</span>`).join('')}</div>
    <div class="card" style="padding:0 14px;gap:0">${rows}</div>
    ${secl('Make room in Senior', 'oldest first')}
    <div class="card" style="padding:0 14px;gap:0">${grow({ ...ALFIE, cc: 'GB' }, 'stay', false, true)}</div>`;
  const foot = `<div class="foot"><div class="cb wrap" style="color:#3D4134"><b>Sell 3 now: +$12.6K</b> – the same fair price as the auto-sale, just today. Group 9/6 → 6/6.</div>
    <div style="display:flex;gap:8px">${B('ghost flex', 'Wait', 'keep in line')}${B('off flex', 'Promote', 'no Senior slot')}${B('dark flex', 'Sell 3', '+$12.6K')}</div></div>`;
  return sheetShell(ST.review, 'OVERFLOW DECISION · MULTI-SELECT', body, foot);
}

// ---------------------------------------------------------------- 3 · Owner skipped: non-blocking state on Club
function pending() {
  const st = ST.s1000;
  return page(`${GCSS}${hudClub(st, 'CLUB · DECISION PENDING · S1000')}
  <div class="scroll dockpad">
    <div class="card trans" style="gap:8px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><div class="ck">Squad changes · pending</div><span class="tag t">Season goes on</span></div>
      <div class="clock">${clockSVG(3)}<div class="grow"><div class="rt">3 matchdays left · ≈ 15 min</div><div class="rs wrap">9 graduates wait for a Senior slot (group 9/6)</div></div></div>
      <div class="cb wrap" style="color:#14213D"><b>If you do nothing:</b> after MD 12018 all 9 are sold at fair value, <b class="pos">+${k(D.allAuto)}</b>. Kofi Mensah (5★) and Lucas Ferreira (4★) would leave. One line in Club History.</div>
      <div style="display:flex;gap:8px">${B('flex', 'Decide now', '≈ 1 min')}${B('ghost', 'Use suggestion', '+' + k(D.sugCash))}</div>
    </div>
    <div class="card dark" style="padding:6px 16px;gap:0">
      <div class="row"><div class="grow"><div class="ck">Next match · Div 2 · Round 4</div><div class="rt">Senior vs Ironvale Town</div><div class="rs">5th · 2W 1D · Mathis Laurent debuted</div></div><div style="text-align:right"><div class="num" style="font-size:32px;color:var(--mint)">51%</div><div class="rs">win chance</div></div></div></div>
    ${windowArt('map-1000h.png', 200, 'Season 1000 · round 4', 'Testbridge Park', [['Children', 0], ['Youth', 1], ['Talent', 0], ['Academy', 165], ['Senior', 25]])}
  </div>
  ${K.dock(B('goldb', 'Review 9', 'due MD 12018'), B('', 'Train Valdemar Lund', '$5.00'))}
  ${tabbar('club').replace('<span>Squad</span>', '<span>Squad</span><i style="position:absolute;margin:-30px 0 0 26px;width:10px;height:10px;border-radius:5px;background:var(--c-transition);border:2px solid #fff"></i>')}
  ${illus('Illustrative · S1000 MD 12016')}`);
}

// ---------------------------------------------------------------- 4 · Auto-sale result: one Club History entry
function autoResult() {
  const st = ST.after;
  const ar = (s, d, f, x, cls = '') => `<div class="ar ${cls}" style="display:flex;align-items:center;gap:10px;min-height:44px;border-top:1px solid #E6E3CF;font-size:14px"><span style="width:52px;font-weight:700">${s}</span><span class="tag n" style="height:22px">${d}</span><span style="width:34px;font-weight:700">${f}</span><span class="grow rs">${x}</span></div>`;
  const mini = (p) => `<div style="display:flex;align-items:center;gap:8px;min-height:30px;font-size:13px"><span class="rt" style="font-size:14px;flex:1;min-width:0">${p.name}</span>${posc(p.pos)}${starc(p.st)}<span style="width:52px;text-align:right;font-weight:700" class="pos">+${p.v}</span></div>`;
  return page(`${GCSS}${hud(st, 'Club History', 'AUTO-SALE · ONE HISTORY ENTRY')}
  <div class="scroll">
    ${back('Club History')}<div class="title">Season Archive</div>
    <div class="card" style="gap:6px;border-color:#CFC2F2">
      <div style="display:flex;gap:8px;align-items:center"><span class="tag t">Auto-sold · S1000 · MD 12018</span></div>
      <div class="ct">9 graduates left after the transition group</div>
      <div class="rs wrap">No Senior slot after 6 matchdays and no choice made · sold at fair value (never below the leaving fee)</div>
      <div style="display:flex;gap:6px"><div class="stat"><div class="k">Total</div><div class="v pos">+${k(D.allAuto)}</div></div><div class="stat"><div class="k">Players</div><div class="v">9</div><div class="s">all homegrown</div></div><div class="stat"><div class="k">Best</div><div class="v">5★</div><div class="s">Kofi Mensah</div></div></div>
      <div style="background:#F6F3E4;border-radius:12px;padding:4px 10px">${WAIT.slice(0, 3).map(mini).join('')}${mini(WAIT[6])}<div class="rs" style="min-height:30px;display:flex;align-items:center">+5 more · all in Former Players</div></div>
    </div>
    <div class="card" style="gap:0;padding:6px 14px">
      ${ar('S1000', 'DIV 2', '5th', 'In progress · round 7 of 12')}
      ${ar('S999', 'DIV 2', '3rd', 'Farewell Paul Schneider · debut Mathis Laurent')}
      ${ar('S998', 'DIV 2', '4th', 'Auto-sold: Lucas Moreau · fair value')}
    </div>
  </div>
  <div class="toast" style="bottom:104px"><div class="grow"><div class="rt" style="color:#fff">9 graduates sold · +${k(D.allAuto)}</div><div class="rs" style="color:#C9CEDA">Transition group cleared · back to 0/6</div></div><div class="btn goldb sm" style="min-width:84px">OK</div></div>
  ${tabbar('history')}${illus('Illustrative · after MD 12018')}`);
}

// ---------------------------------------------------------------- 5 · Senior list with career profiles
function squadProfiles() {
  const st = D.S.h1000;
  const order = ['Paul Schneider', 'Noé Dupont', 'Paul Braun', 'Alfie Robinson', 'Gonçalo Vieira', 'George Thompson', 'Ben Klein'];
  const rows = order.map(n => SEN.find(p => p.name === n)).map(p => `<div class="row" style="padding:7px 0">${lv(p.lv)}<div class="grow"><div class="l1"><span class="rt">${p.name}</span>${flag(p.cc)}${p.hg ? hgI : ''}</div><div class="meta">${posc(p.pos)}<span>${p.age} y</span>${starc(p.st)}</div>${profLine(p)}</div>${sell(D.val(p))}</div>`).join('');
  return page(`${GCSS}${hud(st, 'Squad · Div 2', 'SQUAD · SENIOR · CAREER PROFILES')}
  <div class="scroll">
    ${dseg(4, [0, 1, 0, 174, 25], { 3: ['174', 'var(--positive)'] })}
    <div class="card dark" style="flex-direction:row;align-items:center;gap:12px;padding:12px 16px"><div class="grow"><div class="ck">Generation plan · next 3 seasons</div><div class="rt">6 enter their retirement window</div><div class="rs wrap">DEF thins out first · 10 graduate at season end</div></div><div class="act gold"><span>Plan</span></div></div>
    ${secl('Squad · 25', 'Age ▾ · Select')}
    <div class="card" style="padding:2px 14px;gap:0">${rows}</div>
  </div>
  ${tabbar('squad')}${illus('Profiles, positions, ★ & prices illustrative')}`);
}

// ---------------------------------------------------------------- 6 · Player card with career profile
function cardProfile() {
  const p = SEN.find(x => x.name === 'Ben Klein');
  const CARD = `<style>.pc-hero{border-radius:20px;padding:14px 16px;color:var(--chalk);display:flex;flex-direction:column;gap:8px;background:var(--mat-floodlight),var(--mat-navy)}
  .pc-top{display:flex;gap:14px;align-items:center}.pc-name{font-size:24px;line-height:28px;font-weight:800}.pc-sub{font-size:13px;color:#DCE1EC;display:flex;gap:6px;align-items:center}.pc-hero .tag{background:#FFFFFF1F;color:#fff}.stats{display:flex;gap:6px}</style>`;
  const A0 = 19, A1 = 42, pct = (a) => ((a - A0) / (A1 - A0) * 100).toFixed(1) + '%';
  const seg = (a, b, c) => `<i style="display:block;width:${((b - a) / (A1 - A0) * 100).toFixed(1)}%;background:${c}"></i>`;
  const hero = `<div class="pc-hero"><div class="pc-top">${lv(p.lv, 4, 'big')}<div><div class="pc-name">Ben Klein</div><div class="pc-sub">${flag('DE')} Germany · 29 y · Senior</div><div class="pc-sub" style="margin-top:4px">${posc('DEF')} ${stars(4)} <span>potential</span></div></div></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="tag">Homegrown</span><span class="tag" style="background:var(--gold);color:var(--navy)">Starting XI</span><span class="tag">11 senior seasons</span></div></div>`;
  const body = `<div class="stats"><div class="stat"><div class="k">Wage</div><div class="v">${D.wage(p.lv)}</div><div class="s">per min</div></div><div class="stat"><div class="k">Value</div><div class="v">${D.val(p)}</div><div class="s">fixed price</div></div><div class="stat"><div class="k">Senior</div><div class="v">121</div><div class="s">apps · 7 goals</div></div></div>
   <div><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ck">Career profile · Early peak</span><span class="rs">since debut S989</span></div>
   <div class="pbar"><div class="t">${seg(19, 24, '#9BE5AE')}${seg(24, 29, '#3FA35B')}${seg(29, 42, '#F4C430')}</div>
     <div class="win" style="left:${pct(31)};width:calc(${pct(38)} - ${pct(31)})"></div><div class="me" style="left:${pct(29)}">29</div></div>
   <div class="ticks"><span>19</span><span style="margin-left:14%">Peak 24–28</span><span>Retires 31–38</span><span>42</span></div></div>
   <div class="cb wrap" style="color:#3D4134;font-size:15px;line-height:21px"><b>Decline started this season.</b> His level eases a little each season. He can retire between 31 and 38 – you always get one season's notice.</div>
   <div class="cmp"><div class="on"><b>Early peak</b>decline ~29 · retires 31–38</div><div><b>Normal</b>decline ~31 · retires 33–40</div><div><b>Late bloomer</b>decline ~33 · retires 35–42</div></div>
   <div class="card" style="padding:4px 12px;gap:0;background:#F6F3E4"><div class="row" style="min-height:44px"><div class="grow"><div class="rt" style="font-size:14px">Ready to replace him</div><div class="rs">DEF · Emil Sørensen 18 y Lv 23 · Academy</div></div>${arrow}</div></div>`;
  return page(`${CARD}${GCSS}${hud(D.S.h1000, 'Squad', 'PLAYER CARD · CAREER PROFILE')}<div class="scroll" style="opacity:.35"><div class="card" style="height:300px"></div></div>
  <div class="scrim" style="background:#0A122680"></div>
  <div class="sheet" style="top:62px;gap:12px;padding-bottom:30px"><div class="grab"></div>${hero}${body}<div style="flex:1"></div><div style="display:flex;gap:8px">${B('flex', 'Train ×1', '$98.4K · to Lv 128')}${B('ghost', 'Sell', D.val(p) + ' · fair value')}</div></div>
  ${illus('Profile & numbers illustrative')}`);
}

// ---------------------------------------------------------------- 7 · Generation planner (2 scroll positions)
const SEASONS = ['S999', 'S1000', 'S1001', 'S1002'];
const cellsFor = (p) => `<div class="cells">${[0, 1, 2, 3].map(i => { const a = p.age + i; const ph = phase(p, a); return `<i class="${ph}">${ph === 'g' ? '' : a}</i>`; }).join('')}</div>`;
const legend = `<div class="lg"><span><i style="background:#CDEFD6"></i>Strong</span><span><i style="background:var(--c-gold-soft);border:1px solid #E8D48A"></i>Declining</span><span><i style="background:repeating-linear-gradient(135deg,#E6E1F2 0 4px,#D5CCEA 4px 8px)"></i>May retire</span><span><i style="background:var(--c-farewell)"></i>Leaving</span></div>`;
function lineCounts() {
  const L = ['GK', 'DEF', 'MID', 'FWD'];
  return L.map(pos => [pos, [0, 1, 2, 3].map(i => SEN.filter(p => p.pos === pos && phase(p, p.age + i) === 's').length)]);
}
function planner() {
  const st = D.S.h1000;
  const fade = ['Paul Schneider', 'Noé Dupont', 'Paul Braun', 'Alfie Robinson', 'Gonçalo Vieira', 'Ben Klein'].map(n => SEN.find(p => p.name === n));
  const lc = lineCounts();
  const prow2 = (p) => `<div class="row" style="padding:5px 0;gap:8px"><div class="grow"><div class="l1"><span class="rt" style="font-size:14px">${p.name}</span></div><div class="meta" style="font-size:12px">${posc(p.pos)}<span>${p.prof.name}</span></div></div>${cellsFor(p)}</div>`;
  return page(`${GCSS}${hud(st, 'Squad · Senior', 'GENERATION PLAN · 1000 H')}
  <div class="scroll" style="gap:10px">
    ${back('Senior')}<div class="title">Generation plan</div>
    <div class="card" style="gap:6px;padding:10px 14px">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="ck">Strong players per line</span><div class="cells">${SEASONS.map(s => `<i class="h">${s}</i>`).join('')}</div></div>
      ${lc.map(([pos, n]) => `<div style="display:flex;align-items:center;gap:8px;min-height:34px;border-top:1px solid #E6E3CF"><span class="grow" style="font-weight:700">${pos}</span><div class="cells">${n.map((x, i) => `<i style="background:${x <= 2 ? '#FCE0D7' : '#F6F3E4'};color:${x <= 2 ? 'var(--destructive)' : 'var(--navy)'};font:700 17px/28px var(--font-display)">${x}</i>`).join('')}</div></div>`).join('')}
      <div class="rs wrap"><b style="color:var(--destructive)">DEF thins out:</b> 5 strong now, 2 by S1002.</div>
    </div>
    <div class="card" style="gap:0;padding:8px 14px">
      <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:4px"><span class="ck">Who fades first</span><div class="cells">${SEASONS.map(s => `<i class="h">${s}</i>`).join('')}</div></div>
      ${fade.map(prow2).join('')}
      <div class="row" style="min-height:44px"><div class="grow rs">+6 more fade by S1002 · 13 steady</div>${arrow}</div>
      <div style="padding:6px 0 2px">${legend}</div>
    </div>
  </div>
  ${tabbar('squad')}${illus('Profiles illustrative · ages real')}`);
}
function plannerAcademy() {
  const st = D.S.h1000;
  const grads = [DEBUT, ...WAIT];
  const need = { DEF: 'DEF thins out', FWD: 'Schneider leaves', MID: '', GK: '3 GKs already' };
  const pick = ['Kofi Mensah', 'Emil Sørensen', 'Lucas Ferreira', 'Mathis Laurent', 'Yuto Mori'].map(n => grads.find(p => p.name === n));
  const ar = (p) => `<div class="row" style="padding:6px 0">${lv(p.lv, 3)}<div class="grow"><div class="l1"><span class="rt">${p.name}</span>${flag(p.cc)}${hgI}</div><div class="meta">${posc(p.pos)}<span>18 y</span>${starc(p.st)}${need[p.pos] ? `<span style="color:var(--c-transition);font-weight:700">· ${need[p.pos]}</span>` : ''}</div></div></div>`;
  return page(`${GCSS}${hud(st, 'Squad · Senior', 'GENERATION PLAN · ACADEMY READY')}
  <div class="scroll" style="gap:10px">
    <div class="card" style="gap:6px;padding:10px 14px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="ck">Ready in the Academy</span><span class="rs">graduate at season end</span></div>
      <div class="ct">10 turn 19 · 1 Senior slot frees</div>
      <div style="background:#fff;border-radius:14px">${pick.map(ar).join('')}<div class="row" style="min-height:44px"><div class="grow rs">+5 more · Lv 15–20</div>${arrow}</div></div>
      <div class="rs wrap">Career profiles are revealed at senior debut – not before.</div>
    </div>
    <div class="card gold" style="gap:6px"><div class="ck" style="color:var(--c-gold-ink)">Plan ahead · one tip</div>
      <div class="cb wrap" style="color:#3D4134">Selling one veteran before season end gives Kofi Mensah (5★ FWD) a slot. Otherwise 9 graduates will wait in a full transition group.</div>
      <div style="display:flex;gap:8px">${B('flex sm', 'Compare veterans')}${B('ghost sm', 'Not now')}</div></div>
    <div class="card" style="gap:0;padding:4px 14px">
      <div class="row"><div class="grow"><div class="rt">Retirement notices</div><div class="rs">always one season ahead · Schneider now</div></div>${arrow}</div>
      <div class="row"><div class="grow"><div class="rt">Transition group</div><div class="rs">0/6 now · 6 × 6 matchdays</div></div>${arrow}</div>
    </div>
  </div>
  ${tabbar('squad')}${illus('Graduates & profiles illustrative')}`);
}

// ---------------------------------------------------------------- 8 · Dynamic Type xxxLarge on the decision sheet
const DT = `<style>
.sheet .rt{font-size:20px;line-height:25px;white-space:normal}
.sheet .rs,.sheet .cb,.sheet .meta,.sheet .m2{font-size:17.5px;line-height:23px;white-space:normal}
.sheet .meta{flex-wrap:wrap;row-gap:4px}
.sheet .ck,.mtr .k,.tot span{font-size:16px;line-height:21px}
.sheet .posc{font-size:16px;height:26px}.sheet .stars{font-size:17px}.sheet .chipx{font-size:16px;height:26px}
.dec{font-size:18px;min-width:100px;height:auto;min-height:56px;padding:4px 10px}.dec small{font-size:16px}
.mtr .v{font-size:30px;line-height:32px}.tot b{font-size:24px;line-height:26px}
.foot .btn{font-size:19px;line-height:23px}.foot .btn small{font-size:16px;line-height:20px}.foot .btn .bt{white-space:normal}
.hud .kick,.hud .netline{font-size:15.6px;line-height:19px}.hud .club{font-size:22px;line-height:27px}.hud .cash{font-size:33.8px;line-height:34px}.hud .hud-top{height:58px}
.sheet .row{flex-wrap:wrap;row-gap:6px}.sheet .row .grow{flex-basis:calc(100% - 64px)}.sheet .row .dec{margin-left:52px;flex-direction:row;gap:8px;min-height:48px;padding:0 16px}
</style>`;
function dynamicType() {
  return decision().replace('</head>', DT + '</head>').replace('PROTOTYPE · OVERFLOW DECISION · SUGGESTION', 'PROTOTYPE · LARGER TEXT · xxxLARGE (≈135 %)');
}

module.exports = {
  'se-1-season-review': review, 'se-2-decision-suggestion': decision, 'se-3-decision-multiselect': decisionMulti,
  'se-4-pending-club': pending, 'se-5-autosale-history': autoResult,
  'cp-1-squad-profiles': squadProfiles, 'cp-2-card-profile': cardProfile, 'cp-3-planner': planner, 'cp-4-planner-academy': plannerAcademy,
  'a11y-dt-decision-sheet': dynamicType,
};
