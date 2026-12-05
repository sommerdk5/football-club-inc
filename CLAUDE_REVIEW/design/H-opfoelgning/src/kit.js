// F-samlet · unified prototype kit (phase 3). PROTOTYPE ONLY – not app code.
// One header system (S2 compact HUD, K-kritik C), one tab bar (Club · Squad · League · Business · History),
// one type scale (S1 tokens v1.1: 12 pt floor), pill buttons with bottom edge (kept), S1 crest + icons,
// S3 player row/card language, S4 history/stadium language.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const A = (f) => `../assets/${f}`; // proto/*.html -> ../assets

// ---- S1 icons + crest (copied, loaded unchanged in a fake window) ----
const win = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 's1-icons.js'), 'utf8'), { window: win });
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 's1-crest.js'), 'utf8'), { window: win, Math });
const ico = (n, s = 22, c = 'currentColor', w = 2) => win.icon(n, s, c, w);
const badge = (n, s = 40) => win.badge(n, s);
const coin = (s = 18) => win.coin(s);
const crestSVG = (st, size = 44) => win.crestSVG({ shape: 'shield', primary: st.c1, secondary: st.c2, label: st.short, size });
// League tab: a table glyph (K-kritik S2.4: League must not be a trophy). SF Symbol: list.number
const LEAGUE_D = '<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9.3h17M3.5 14.6h17M8.5 4v16"/>';

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#2a2f3a}
body{font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;color:var(--c-navy);font-variant-numeric:tabular-nums}
:root{--navy:var(--c-navy);--navy-soft:var(--c-navy-700);--gold:var(--c-gold);--primary:var(--c-turf);--primary-edge:var(--c-turf-edge);
--primary-soft:var(--c-turf-soft);--turf:var(--c-turf-500);--positive:var(--c-positive);--bg:var(--c-bg);--card:var(--c-chalk);--muted:var(--c-muted);
--muted-fg:var(--c-ink-2);--border:var(--c-border);--alert:var(--c-alert);--destructive:var(--c-destructive);--mint:var(--c-mint);--chalk:var(--c-chalk-2);
--d0:var(--c-dept-children);--d1:var(--c-dept-youth);--d2:var(--c-dept-talent);--d3:var(--c-dept-academy);--d4:var(--c-dept-senior);
--cap:var(--t-caption);--foot:var(--t-footnote);--fbody:var(--t-body);--head:var(--t-headline)}
.app{width:390px;height:844px;background:var(--bg);position:relative;overflow:hidden;display:flex;flex-direction:column}
.full .app{height:auto;overflow:visible}
.full .scroll{overflow:visible;flex:none}
.proto{position:absolute;top:3px;left:0;right:0;text-align:center;font-size:12px;line-height:14px;font-weight:700;letter-spacing:1.2px;color:#FFFFFF99;z-index:20;pointer-events:none}
.light .proto{color:#14213D88}
.status{height:54px;flex:none;display:flex;align-items:flex-end;justify-content:space-between;padding:0 30px 10px 36px;font-weight:600;font-size:16px;color:#fff}
.status .ind{display:flex;gap:5px;align-items:center}.status .ind i{display:block;width:6px;height:6px;border-radius:3px;background:#fff}.status .ind b{display:block;width:22px;height:11px;border-radius:3px;background:#fff;margin-left:4px}
.light .status{color:var(--navy)}.light .status .ind i,.light .status .ind b{background:var(--navy)}
/* ---------- HUD (single system) ---------- */
.hud{background:var(--mat-floodlight),var(--mat-mow),var(--mat-navy);flex:none;border-radius:0 0 var(--r-xl) var(--r-xl);padding-bottom:12px;position:relative;z-index:4;color:var(--chalk)}
.hud-top{display:flex;align-items:center;gap:10px;padding:0 16px;height:48px}
.hud-id{flex:1;min-width:0}
.kick{font-size:var(--cap);line-height:16px;font-weight:700;letter-spacing:var(--kicker-tracking);text-transform:uppercase;color:var(--gold);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.club{font-size:19px;line-height:24px;font-weight:700;color:var(--chalk);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cash{font-family:var(--font-display);font-size:32px;line-height:34px;font-weight:700;color:var(--chalk);letter-spacing:.3px;display:flex;align-items:center;gap:5px;white-space:nowrap}
.num{font-family:var(--font-display);font-weight:700;letter-spacing:.2px}
.hud-row{display:flex;gap:8px;padding:10px 16px 0}
.pill{height:44px;border-radius:22px;background:var(--navy-soft);display:flex;align-items:center;gap:7px;padding:0 14px;color:var(--chalk);font-size:var(--foot);font-weight:600;white-space:nowrap}
.pill .lab{font-size:var(--cap);font-weight:700;letter-spacing:.8px;color:var(--gold)}
.pill .val{font-family:var(--font-display);font-size:22px;font-weight:700}
.pill .pos{color:var(--mint)}
.pill.md{flex:1;min-width:0}
.ring{width:26px;height:26px;flex:none}
.chev{opacity:.6;font-weight:700;margin-left:auto}
.hud.compact .club{font-size:17px;line-height:22px}
.hud.compact .cash{font-size:26px;line-height:26px;justify-content:flex-end}
.cash-col{text-align:right;display:flex;flex-direction:column;align-items:flex-end}
.netline{font-size:var(--cap);line-height:16px;font-weight:700;color:var(--mint);white-space:nowrap}
.netline span{color:var(--c-navy-300);font-weight:600}
.mini-md{width:48px;height:48px;border-radius:24px;background:var(--navy-soft);color:var(--chalk);flex:none;position:relative;display:flex;align-items:center;justify-content:center}
.mini-md svg{position:absolute;inset:2px;width:44px;height:44px}
.mini-md span{font-family:var(--font-display);font-size:15px;font-weight:700;position:relative}
.gear{width:44px;height:44px;border-radius:22px;background:var(--navy-soft);display:flex;align-items:center;justify-content:center;flex:none}
/* ---------- content ---------- */
.scroll{flex:1;overflow:hidden;padding:12px 16px 120px;display:flex;flex-direction:column;gap:12px;position:relative}
.scroll.dockpad{padding-bottom:0;margin-bottom:164px} /* H-FIX: content clipped at dock top (680 pt) */
.card{background:var(--card);border:1px solid var(--border);border-bottom-width:3px;border-radius:var(--r-lg);padding:14px 16px;display:flex;flex-direction:column;gap:8px;flex:none}
.card.dark{background:var(--mat-navy);border-color:var(--navy-soft);color:var(--chalk)}
.card.gold{border-color:var(--gold);background:#FFF8DE}
.card.trans{background:var(--c-transition-soft);border-color:#CFC2F2}
.card.plum{background:var(--c-farewell);border-color:#3D2F5C;color:var(--chalk)}
.ck{font-size:var(--cap);line-height:16px;font-weight:700;letter-spacing:var(--kicker-tracking);text-transform:uppercase;color:var(--primary)}
.dark .ck,.plum .ck{color:var(--gold)} .trans .ck{color:var(--c-transition)}
.ct{font-size:var(--head);font-weight:700;line-height:22px}
.ct.l{font-size:20px;line-height:25px}
.cb{font-size:var(--foot);line-height:18px;color:var(--muted-fg)}
.dark .cb,.plum .cb{color:#C9CEDA}
.body{font-size:var(--fbody);line-height:21px}
.row{min-height:52px;display:flex;align-items:center;gap:12px;padding:6px 0;border-top:1px solid #E6E3CF}
.row:first-child{border-top:0}
.dark .row{border-color:#FFFFFF18}
.grow{flex:1;min-width:0}
.rt{font-size:15px;font-weight:600;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rs{font-size:var(--foot);color:var(--muted-fg);line-height:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dark .rs,.plum .rs{color:#C9CEDA}
.wrap{white-space:normal}
.rv{font-size:15px;font-weight:700;text-align:right;white-space:nowrap}
.arrow{width:24px;height:44px;display:flex;align-items:center;justify-content:center;color:var(--muted-fg);font-size:22px;font-weight:600;flex:none}
.dark .arrow{color:#A9B3C9}
.bar{height:8px;border-radius:4px;background:var(--muted);overflow:hidden;flex:none}
.bar i{display:block;height:100%;border-radius:4px;background:var(--turf)}
.dark .bar{background:#FFF8EC22}
/* buttons: chunky PILL with bottom edge (kept from 1.2.0, K-kritik S1.10) */
.btn{min-height:48px;border-radius:999px;background:var(--primary);border-bottom:4px solid var(--primary-edge);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;font-size:15px;line-height:19px;padding:4px 16px;text-align:center;flex:none}
.btn small{font-size:var(--cap);font-weight:600;opacity:.92;line-height:15px}
.btn .bt{display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.btn.sm{min-height:44px;font-size:14px;padding:2px 14px}
.btn.ghost{background:var(--muted);border-bottom-color:#C9C9B0;color:var(--navy)}
.btn.dark{background:var(--navy);border-bottom-color:#0A1226}
.btn.goldb{background:var(--gold);border-bottom-color:var(--c-gold-600);color:var(--navy)}
.btn.off{background:#E2E3D6;border-bottom-color:#CDD0C4;color:#4F5346}
.btn.line{background:transparent;border:2px solid #FFFFFF33;border-bottom-width:2px;color:var(--chalk)}
.btn.flex{flex:1}
.tag{display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:12px;font-size:var(--cap);font-weight:700;letter-spacing:.5px;text-transform:uppercase;white-space:nowrap;flex:none}
.tag.g{background:var(--primary-soft);color:var(--primary-edge)}.tag.y{background:var(--c-gold-soft);color:var(--c-gold-ink)}.tag.n{background:var(--muted);color:#4F5346}.tag.r{background:#FCE0D7;color:var(--destructive)}
.tag.t{background:var(--c-transition-soft);color:var(--c-transition)}.tag.p{background:var(--c-farewell);color:var(--gold)}.tag.k{background:var(--navy);color:var(--gold)}
.wdl{display:inline-flex;width:24px;height:24px;border-radius:6px;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#fff}
.wdl.W{background:var(--positive)}.wdl.D{background:#6B6F60}.wdl.L{background:var(--destructive)}
.seg{display:flex;background:var(--muted);border-radius:22px;flex:none}
.seg span{flex:1;height:44px;border-radius:22px;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:600;color:#3D4134;white-space:nowrap;padding:0 6px;gap:5px}
.seg span.on{background:var(--navy);color:#fff}
.seg span b{font-family:var(--font-display);font-size:17px;font-weight:700}
.dot{width:10px;height:10px;border-radius:5px;flex:none}
.back{display:flex;align-items:center;gap:4px;height:44px;font-size:15px;font-weight:600;color:var(--primary);flex:none;margin:-4px 0 -6px}
.back b{font-size:24px;font-weight:500;margin-top:-2px}
.title{font-size:24px;line-height:30px;font-weight:800}
/* grounds window */
.window{position:relative;border-radius:22px;overflow:hidden;border:1px solid var(--border);border-bottom-width:4px;background:#CFE6E0;flex:none}
.window img{display:block;width:100%;height:100%;object-fit:cover}
.w-chip{position:absolute;left:10px;top:10px;background:#14213DE6;border-radius:12px;padding:6px 10px;color:var(--chalk);max-width:calc(100% - 76px)}
.w-chip .kick{white-space:nowrap}
.w-chip b{display:block;font-size:15px;line-height:19px}
.w-exp{position:absolute;right:10px;top:10px;width:44px;height:44px;border-radius:22px;background:#FFFBF0EE;display:flex;align-items:center;justify-content:center;border:1px solid var(--border)}
.w-depts{position:absolute;left:8px;right:8px;bottom:8px;display:flex;gap:5px;justify-content:center;flex-wrap:wrap}
.w-depts span{display:flex;align-items:center;gap:5px;background:#FFFBF0EE;border-radius:12px;padding:3px 8px;font-size:12px;font-weight:600}
.w-depts i{width:9px;height:9px;border-radius:5px;display:block}
.w-note{position:absolute;right:8px;bottom:44px;background:#14213DCC;color:#fff;border-radius:8px;padding:2px 6px;font-size:12px;font-weight:600}
/* dock (Club tab only) + floating glass tab bar (iOS 26 NativeTabs look; blur fallback < iOS 26) */
.dock{position:absolute;left:0;right:0;bottom:92px;padding:8px 16px;display:flex;gap:8px;z-index:6;background:#EEF1E2}
.dock:before{content:'';position:absolute;left:0;right:0;top:-18px;height:18px;background:linear-gradient(#EEF1E200,#EEF1E2)}
.dock:after{content:'';position:absolute;left:0;right:0;top:72px;height:24px;background:#EEF1E2}
.dock .btn{min-height:56px;border-radius:999px}
.dock .p{flex:1.45}.dock .s{flex:1}
.tabbar{position:absolute;left:12px;right:12px;bottom:28px;height:62px;border-radius:31px;background:#FFFBF0D9;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid #FFFFFF;box-shadow:var(--shadow-2);display:flex;padding:4px;z-index:7}
.tab{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#5E6253;font-size:11px;font-weight:600;border-radius:27px;min-width:44px}
.tab.on{color:var(--primary);background:var(--primary-soft)}
.homeind{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:var(--navy);z-index:8}
.fade-bottom{position:absolute;left:0;right:0;bottom:0;height:110px;background:linear-gradient(#EEF1E200,#EEF1E2 60%);z-index:5;pointer-events:none}
/* overlays */
.scrim{position:absolute;inset:0;background:#0A1226A6;z-index:9}
.sheet{position:absolute;left:0;right:0;bottom:0;background:var(--card);border-radius:24px 24px 0 0;z-index:10;padding:8px 20px 40px;display:flex;flex-direction:column;gap:12px}
.grab{width:40px;height:5px;border-radius:3px;background:#CFCDB8;margin:0 auto 2px}
.toast{position:absolute;left:16px;right:16px;z-index:8;background:var(--navy);color:var(--chalk);border-radius:20px;padding:12px 14px;display:flex;gap:12px;align-items:center;border:2px solid var(--navy-soft);box-shadow:var(--shadow-3)}
.score{width:58px;height:58px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;flex:none}
.score b{font-family:var(--font-display);font-size:28px;line-height:28px}.score small{font-size:12px;font-weight:700;letter-spacing:1px}
.tip{position:absolute;z-index:11;background:var(--card);border-radius:16px;padding:12px 14px;box-shadow:0 8px 30px #0006;font-size:15px;line-height:20px}
.tip b{display:block;font-size:17px;margin-bottom:2px}
.tip:after{content:'';position:absolute;width:16px;height:16px;background:var(--card);transform:rotate(45deg);left:var(--ax,40px)}
.tip.down:after{bottom:-7px}.tip.up:after{top:-7px}
.lift{position:relative;z-index:10}
/* player language (S3, merged with S1 level disc) */
.lv{flex:none;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 19px/1 var(--font-display);box-shadow:inset 0 -2px 0 rgba(0,0,0,.18)}
.lv.big{width:84px;height:84px;font-size:40px;border:4px solid #FFFFFF;box-shadow:0 0 0 3px var(--gold)}
.flag{display:inline-block;width:18px;height:12px;border-radius:2px;flex:none;box-shadow:0 0 0 .5px rgba(0,0,0,.25)}
.hg{display:inline-flex;width:20px;height:20px;border-radius:6px;background:var(--primary-soft);color:var(--primary-edge);align-items:center;justify-content:center;flex:none}
.posc{display:inline-flex;align-items:center;height:22px;padding:0 6px;border-radius:6px;border:1.5px solid #9AA0B2;background:#fff;font-size:12px;font-weight:700;letter-spacing:.3px;color:var(--navy);flex:none}
.stars{color:var(--c-star-on);-webkit-text-stroke:.6px var(--c-star-edge);letter-spacing:-.5px;font-size:13px;white-space:nowrap}.stars i{color:var(--c-star-off);-webkit-text-stroke:0;font-style:normal}
.meta{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted-fg);white-space:nowrap;margin-top:2px;min-width:0;overflow:hidden}/* H-FIX: meta is clipped at the row action, never runs under it */
.l1{display:flex;align-items:center;gap:6px;min-width:0}
.act{flex:none;min-width:76px;height:44px;border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;font-size:14px;line-height:16px;padding:0 10px;background:var(--muted);color:var(--navy);border-bottom:3px solid #C9C9B0}
.act small{font-size:12px;font-weight:600;color:var(--muted-fg)}
.act.go{background:var(--primary);color:#fff;border-bottom-color:var(--primary-edge)}.act.go small{color:#E4F3E8}
.act.gold{background:var(--gold);border-bottom-color:var(--c-gold-600)}.act.gold small{color:#5A4300}
.stat{flex:1;min-width:0;background:#F6F3E4;border-radius:14px;padding:8px 10px}
.stat .k{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--muted-fg)}
.stat .v{font-family:var(--font-display);font-size:24px;line-height:28px;font-weight:700}
.stat .s{font-size:12px;color:var(--muted-fg)}
.dark .stat,.museum .stat,.plum .stat{background:#FFFFFF12}.dark .stat .k,.museum .stat .k,.plum .stat .k{color:#A9B3C9}.dark .stat .s,.museum .stat .s{color:#C9CEDA}
.medal{display:flex;flex-direction:column;align-items:center;gap:4px;flex:1;text-align:center;font-size:12px;line-height:15px}
.medal b{font-size:13px}
.journey{display:flex;justify-content:space-between;position:relative;padding:0 6px}
.journey:before{content:'';position:absolute;left:28px;right:28px;top:17px;height:4px;border-radius:2px;background:linear-gradient(90deg,var(--d0),var(--d1),var(--d2),var(--d3),var(--navy))}
.jn{display:flex;flex-direction:column;align-items:center;gap:3px;position:relative;font-size:12px;line-height:15px;text-align:center;min-width:56px}
.jn i{width:36px;height:36px;border-radius:18px;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:800;font-size:14px;border:3px solid var(--card)}
.jn b{font-size:13px}
/* history / museum */
.museum .kick{white-space:normal}
.museum{background:radial-gradient(120% 70% at 50% -10%,#2A3D6B 0%,#14213D 55%,#0E1830 100%);color:var(--chalk);border-radius:var(--r-lg);padding:14px 16px;display:flex;flex-direction:column;gap:10px;border:1px solid #2B3B66;border-bottom:3px solid #0A1226;flex:none}
.foil{color:var(--gold)}
.shelf{display:flex;justify-content:space-around;align-items:flex-end;padding:10px 4px 0;border-bottom:6px solid #3A4C7A;border-radius:0 0 4px 4px;background:radial-gradient(60% 90% at 50% 100%,#FFF0BF22,transparent)}
.troph{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;line-height:15px;text-align:center;color:#C9CEDA;position:relative}
.troph b{color:var(--chalk);font-size:13px}
.xn{position:absolute;top:-6px;right:-8px;background:var(--gold);color:var(--navy);border-radius:10px;padding:0 6px;font-size:12px;font-weight:800;line-height:18px}
.plaque{background:linear-gradient(180deg,#2A3B66,#1A2A4D);border:1px solid #4A5C8C;border-radius:12px;padding:8px 10px;display:flex;gap:10px;align-items:center;color:var(--chalk);box-shadow:inset 0 1px 0 #FFFFFF22, 0 3px 0 #0A1226}
.plaque.icon{border-color:var(--gold);box-shadow:inset 0 1px 0 #FFFFFF33,0 3px 0 #7A5A00}
.illus{position:absolute;top:26px;left:50%;transform:translateX(-50%);white-space:nowrap;z-index:12;background:#14213DE0;color:#FFF0BF;border-radius:8px;padding:3px 8px;font-size:12px;font-weight:700}
`;

function status(label) {
  return `<div class="proto">PROTOTYPE · ${label}</div><div class="status"><span>9:41</span><span class="ind"><i></i><i></i><i></i><b></b></span></div>`;
}
function ring(frac, color = '#F4C430') {
  const r = 10, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 26 26"><circle cx="13" cy="13" r="${r}" stroke="#FFF8EC33" stroke-width="4" fill="none"/><circle cx="13" cy="13" r="${r}" stroke="${color}" stroke-width="4" fill="none" stroke-dasharray="${c * frac} ${c}" transform="rotate(-90 13 13)" stroke-linecap="round"/></svg>`;
}

// Club tab header: identity row + two 44 pt pills (net/min, matchday). Same height in every state.
function hudClub(st, proto) {
  return `<div class="hud" data-hud="club">${status(proto)}
  <div class="hud-top">${crestSVG(st, 44)}<div class="hud-id"><div class="kick">${st.kicker}</div><div class="club">${st.club}</div></div><div class="cash">${st.cash}</div></div>
  <div class="hud-row"><div class="pill"><span class="val pos">${st.net}</span><span style="color:#A9B3C9">/min</span></div>
  <div class="pill md"><span class="lab">MATCHDAY ${st.md}</span><span class="val">${st.mdTime || '4:58'}</span><span style="flex:1"></span>${ring(st.mdFrac ?? .03)}</div></div></div>`;
}
// Every other tab (and pushed screens): ONE row – crest, section + club, cash with net/min under it, matchday ring.
function hud(st, section, proto, { gear = false } = {}) {
  return `<div class="hud compact" data-hud="compact">${status(proto)}
  <div class="hud-top">${crestSVG(st, 36)}<div class="hud-id"><div class="kick">${section}</div><div class="club">${st.club}</div></div>
  <div class="cash-col"><div class="cash">${st.cash}</div><div class="netline">${st.net}<span>/min</span></div></div>
  ${gear ? `<div class="gear">${ico('settings', 22, '#FFF8EC')}</div>` : `<div class="mini-md" aria-label="Next matchday in ${st.mdTime || '4:58'}">${ring(st.mdFrac ?? .03)}<span>${st.mdTime || '4:58'}</span></div>`}</div></div>`;
}

const TABS = [['club', 'Club', ico('club', 25)], ['squad', 'Squad', ico('squad', 25)], ['league', 'League', `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">${LEAGUE_D}</svg>`], ['business', 'Business', ico('business', 25)], ['history', 'History', ico('history', 25)]];
function tabbar(active) {
  return `<div class="fade-bottom"></div><nav class="tabbar">${TABS.map(([k, l, svg]) => `<div class="tab${k === active ? ' on' : ''}">${svg}<span>${l}</span></div>`).join('')}</nav><div class="homeind"></div>`;
}

const B = (cls, t, sub) => `<div class="btn ${cls}"><span class="bt">${t}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
const dock = (p, s) => `<div class="dock">${p.replace('class="btn ', 'class="btn p ')}${s ? s.replace('class="btn ', 'class="btn s ') : ''}</div>`;
const arrow = '<div class="arrow">›</div>';
const form = (f) => `<span style="display:inline-flex;gap:3px;flex:none">${f.split('').map(x => `<span class="wdl ${x}">${x}</span>`).join('')}</span>`;
const illus = (t = 'Illustrative data') => `<div class="illus">${t}</div>`;
const back = (t) => `<div class="back"><b>‹</b>${t}</div>`;

function windowArt(img, h, chipKicker, chipTitle, depts, note) {
  return `<div class="window" style="height:${h}px"><img src="${A(img)}">
  <div class="w-chip"><div class="kick">${chipKicker}</div><b>${chipTitle}</b></div>
  <div class="w-exp"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#14213D" stroke-width="2.2" stroke-linecap="round"><path d="M12 3h5v5M8 17H3v-5M17 3l-6 6M3 17l6-6"/></svg></div>
  ${note ? `<div class="w-note">${note}</div>` : ''}
  <div class="w-depts">${depts.map(([n, v], i) => v > 0 ? `<span><i style="background:var(--d${i})"></i>${n} ${v}</span>` : '').join('')}</div></div>`;
}

// ---- player language ----
const FLAGS = {
  DE: 'linear-gradient(#111 0 33%,#DD0000 33% 66%,#FFCE00 66%)', FR: 'linear-gradient(90deg,#0055A4 0 33%,#fff 33% 66%,#EF4135 66%)',
  PT: 'linear-gradient(90deg,#006600 0 40%,#FF0000 40%)', NG: 'linear-gradient(90deg,#008751 0 33%,#fff 33% 66%,#008751 66%)',
  DK: 'linear-gradient(90deg,transparent 0 30%,#fff 30% 42%,transparent 42%),linear-gradient(transparent 0 42%,#fff 42% 58%,transparent 58%),#C8102E',
  GB: 'linear-gradient(90deg,transparent 0 42%,#C8102E 42% 58%,transparent 58%),linear-gradient(transparent 0 38%,#C8102E 38% 62%,transparent 62%),linear-gradient(90deg,transparent 0 36%,#fff 36% 64%,transparent 64%),linear-gradient(transparent 0 30%,#fff 30% 70%,transparent 70%),#012169',
  BR: 'radial-gradient(circle at 50% 50%,#002776 0 22%,transparent 23%),linear-gradient(135deg,transparent 0 30%,#FFDF00 30% 70%,transparent 70%),#009C3B',
  JP: 'radial-gradient(circle,#BC002D 0 28%,#fff 30%)', ES: 'linear-gradient(#AA151B 0 25%,#F1BF00 25% 75%,#AA151B 75%)',
  SE: 'linear-gradient(90deg,transparent 0 30%,#FECC00 30% 42%,transparent 42%),linear-gradient(transparent 0 40%,#FECC00 40% 60%,transparent 60%),#006AA7',
  KR: 'radial-gradient(circle,#CD2E3A 0 24%,#0047A0 25% 30%,#fff 31%)', GH: 'linear-gradient(#CE1126 0 33%,#FCD116 33% 66%,#006B3F 66%)',
  CN: 'radial-gradient(circle at 25% 35%,#FFDE00 0 13%,transparent 14%),#DE2910',
  NL: 'linear-gradient(#AE1C28 0 33%,#fff 33% 66%,#21468B 66%)',
};
const flag = (c) => `<span class="flag" style="background:${FLAGS[c] || '#ccc'}"></span>`;
const DEPT_C = ['var(--d0)', 'var(--d1)', 'var(--d2)', 'var(--d3)', 'var(--navy)'];
const DEPT_FG = ['#14213D', '#14213D', '#FFF8EC', '#FFF8EC', '#FFF8EC'];
const lv = (n, d = 4, cls = '') => `<div class="lv ${cls}" style="background:${DEPT_C[d]};color:${DEPT_FG[d]}">${n}</div>`;
const hgI = `<span class="hg">${ico('homegrown', 15, 'currentColor', 2.2)}</span>`;
const stars = (n) => n === '?' ? '<span class="tag n" style="height:22px">★ ?</span>' : `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
// compact potential for rows (the card shows all five stars)
const starc = (n) => n === '?' ? '<span class="tag n" style="height:22px">★ ?</span>' : `<span style="display:inline-flex;align-items:center;gap:2px;font-weight:700;color:var(--navy)"><span class="stars">★</span>${n}</span>`;
const posc = (p) => `<span class="posc">${p}</span>`;
// One row = name, level, position, age, ★, ONE status, ONE action (K-kritik S3.1/E). Wage lives on the card.
function prow(p, action = '') {
  return `<div class="row">${lv(p.lv, p.d ?? 4)}<div class="grow"><div class="l1"><span class="rt">${p.name}</span>${p.cc ? flag(p.cc) : ''}${p.hg ? hgI : ''}</div>
  <div class="meta">${p.pos ? posc(p.pos) : ''}<span>${p.age} y</span>${p.st !== undefined ? starc(p.st) : ''}${p.status || ''}</div></div>${action}</div>`;
}
const sell = (price) => `<div class="act"><span>Sell</span><small>${price}</small></div>`;

// ---- Win chance without false precision (decision 7). Same engine number, shown as a band. ----
const BANDS = [[75, 'Strong favourite', 5], [60, 'Favourite', 4], [40, 'Even match', 3], [25, 'Underdog', 2], [0, 'Big underdog', 1]];
const band = (pct) => BANDS.find(([min]) => pct >= min);
const bandRange = (pct) => { const lo = Math.floor(pct / 10) * 10; return `${lo}–${lo + 10} %`; };
function winBand(pct, { dark = false, label = 'win chance', size = 'm' } = {}) {
  const [, word, n] = band(pct);
  const on = dark ? '#9BE5AE' : 'var(--positive)', off = dark ? '#FFFFFF2E' : '#D6D6BE';
  const pips = Array.from({ length: 5 }, (_, i) => `<i style="display:block;width:${size === 'l' ? 14 : 10}px;height:${size === 'l' ? 8 : 6}px;border-radius:3px;background:${i < n ? on : off}"></i>`).join('');
  return `<div class="wband" style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none"><div style="font-weight:800;font-size:${size === 'l' ? 20 : 17}px;line-height:22px;color:${dark ? '#FFF8EC' : 'var(--navy)'};white-space:nowrap">${word}</div><div style="display:flex;gap:3px">${pips}</div><div class="rs" style="font-size:12px;line-height:14px">${label}</div></div>`;
}
function page(inner, { light = false, cls = '' } = {}) {
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../tokens.css"><style>${CSS}</style></head><body><div class="app${light ? ' light' : ''} ${cls}">${inner}</div></body></html>`;
}

module.exports = { BANDS, band, bandRange, winBand, CSS, A, ico, badge, coin, crestSVG, status, ring, hudClub, hud, tabbar, B, dock, arrow, form, illus, back, windowArt, flag, lv, hgI, stars, starc, posc, prow, sell, page, win, LEAGUE_D, ROOT };
