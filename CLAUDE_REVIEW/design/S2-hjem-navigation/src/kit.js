// S2 prototype kit: shared CSS + small HTML helpers. Tokens = current app palette
// ("Floodlit Saturday", constants/colors.ts) + a proposed type scale with a 12 pt floor.
// PROTOTYPE ONLY – not app code.
const path = require('path');
const ASSETS = path.resolve(__dirname, '../assets');

const CSS = `
:root{
  /* mapped onto S1 tokens (S1-identitet/tokens.css v1) */
  --navy:var(--c-navy); --navy-soft:var(--c-navy-700); --gold:var(--c-gold); --gold-soft:var(--c-gold-soft);
  --primary:var(--c-turf); --primary-edge:var(--c-turf-edge); --primary-soft:var(--c-turf-soft); --turf:var(--c-turf-500); --positive:var(--c-positive);
  --bg:var(--c-bg); --card:var(--c-chalk); --muted:var(--c-muted); --muted-fg:var(--c-ink-2); --border:var(--c-border);
  --alert:var(--c-alert); --destructive:var(--c-destructive); --mint:var(--c-mint); --rose:var(--c-rose); --chalk:var(--c-chalk-2);
  --d0:var(--c-dept-children); --d1:var(--c-dept-youth); --d2:var(--c-dept-talent); --d3:var(--c-dept-academy); --d4:var(--c-dept-senior);
  /* S2 floor: 12 pt everywhere in-game (S1 allows 11 for kickers; S2 keeps 12 – stricter, compatible) */
  --t-cap:12px; --t-foot:var(--t-footnote); --t-body:15px; --t-head:var(--t-headline); --t-title:22px; --t-cash:30px;
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#2a2f3a}
body{font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;color:var(--navy)}
.app{width:390px;height:844px;background:var(--bg);display:flex;flex-direction:column;overflow:hidden;position:relative}
.full .app{height:auto;overflow:visible}
.full .scroll{overflow:visible;flex:none}
.status{height:54px;flex:none;display:flex;align-items:flex-end;justify-content:space-between;padding:0 30px 10px 36px;font-weight:600;font-size:16px;color:#fff}
.status .ind{display:flex;gap:5px;align-items:center}
.status .ind i{display:block;width:6px;height:6px;border-radius:3px;background:#fff}
.status .ind b{display:block;width:22px;height:11px;border-radius:3px;background:#fff;margin-left:4px}
.light .status{color:var(--navy)} .light .status .ind i,.light .status .ind b{background:var(--navy)}
/* HUD */
.hud{background:var(--mat-mow),var(--mat-navy);flex:none;border-radius:0 0 var(--r-xl) var(--r-xl);padding-bottom:12px;position:relative;z-index:2}
.hud-top{display:flex;align-items:center;gap:10px;padding:2px 16px 0}
.crest{width:38px;height:44px;flex:none}
.hud-id{flex:1;min-width:0}
.kick{font-size:var(--t-cap);font-weight:700;letter-spacing:var(--kicker-tracking);text-transform:uppercase;color:var(--gold);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.club{font-size:19px;font-weight:700;color:var(--chalk);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:24px}
.cash{font-family:var(--font-display);font-size:var(--t-cash);font-weight:700;color:var(--chalk);font-variant-numeric:tabular-nums;letter-spacing:.2px}
.num{font-family:var(--font-display);font-weight:700;letter-spacing:.2px}
.hud-row{display:flex;gap:8px;padding:10px 16px 0}
.pill{height:44px;border-radius:22px;background:var(--navy-soft);display:flex;align-items:center;gap:8px;padding:0 14px;color:var(--chalk);font-size:var(--t-foot);font-weight:600;white-space:nowrap}
.pill .lab{font-size:var(--t-cap);font-weight:700;letter-spacing:1px;color:var(--gold)}
.pill .val{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums}
.pill .pos{color:var(--mint)}
.pill.md{flex:1}
.ring{width:26px;height:26px;flex:none}
.chev{opacity:.6;font-weight:700;margin-left:auto}
/* compact HUD (non-home tabs) */
.hud.compact .hud-top{padding-top:0}
.hud.compact .crest{width:30px;height:35px}
.hud.compact .club{font-size:17px}
.hud.compact .cash{font-size:26px}
.mini-md{height:44px;display:flex;align-items:center;gap:6px;padding:0 10px;border-radius:22px;background:var(--navy-soft);color:var(--chalk);font-weight:700;font-size:var(--t-foot);font-variant-numeric:tabular-nums}
/* scroll area */
.scroll{flex:1;overflow:hidden;padding:12px 16px 16px;display:flex;flex-direction:column;gap:12px}
.card{background:var(--card);border:1px solid var(--border);border-bottom-width:3px;border-radius:var(--r-lg);padding:14px 16px;display:flex;flex-direction:column;gap:8px}
.card.dark{background:var(--navy);border-color:var(--navy-soft);color:var(--chalk)}
.card.gold{border-color:var(--gold);background:#FFF8DE}
.ck{font-size:var(--t-cap);font-weight:700;letter-spacing:var(--kicker-tracking);text-transform:uppercase;color:var(--primary)}
.dark .ck{color:var(--gold)}
.ct{font-size:var(--t-head);font-weight:700;line-height:22px}
.cb{font-size:var(--t-foot);line-height:18px;color:var(--muted-fg)}
.dark .cb{color:#C9CEDA}
.body{font-size:var(--t-body);line-height:20px}
.row{min-height:56px;display:flex;align-items:center;gap:12px;padding:8px 0;border-top:1px solid var(--border)}
.row:first-child{border-top:0}
.row .grow{flex:1;min-width:0}
.rt{font-size:15px;font-weight:600;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rs{font-size:var(--t-foot);color:var(--muted-fg);line-height:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dark .rs{color:#C9CEDA}
.rv{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;text-align:right}
.arrow{width:24px;height:44px;display:flex;align-items:center;justify-content:center;color:var(--muted-fg);font-size:20px;font-weight:600}
.bar{height:6px;border-radius:3px;background:var(--muted);overflow:hidden}
.bar i{display:block;height:100%;border-radius:3px;background:var(--turf)}
.dark .bar{background:#FFF8EC22}
.btn{min-height:48px;border-radius:24px;background:var(--primary);border-bottom:3px solid var(--primary-edge);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;font-size:15px;line-height:19px;padding:4px 14px;text-align:center}
.btn small{font-size:var(--t-cap);font-weight:600;opacity:.9;line-height:15px}
.btn .bt{display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.btn.sm{min-height:44px;font-size:14px;border-radius:22px;padding:2px 14px}
.btn.ghost{background:var(--muted);border-bottom-color:#C9C9B0;color:var(--navy)}
.btn.dark{background:var(--navy);border-bottom-color:#0A1226}
.btn.goldb{background:var(--gold);border-bottom-color:#C99A0B;color:var(--navy)}
.btn.off{background:#E2E3D6;border-bottom-color:#CDD0C4;color:#4F5346}
.tag{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:11px;font-size:var(--t-cap);font-weight:700;letter-spacing:.6px;text-transform:uppercase;white-space:nowrap}
.tag.g{background:var(--primary-soft);color:var(--primary-edge)} .tag.y{background:var(--gold-soft);color:#7A5A00} .tag.n{background:var(--muted);color:#4F5346} .tag.r{background:#FCE0D7;color:var(--destructive)}
.wdl{display:inline-flex;width:22px;height:22px;border-radius:6px;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#fff}
.wdl.W{background:var(--positive)} .wdl.D{background:#6B6F60} .wdl.L{background:var(--destructive)}
.seg{display:flex;background:var(--muted);border-radius:22px;padding:0;flex:none}
.seg span{flex:1;height:44px;border-radius:22px;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:600;color:#3D4134;white-space:nowrap;padding:0 6px}
.seg span.on{background:var(--navy);color:#fff}
.seg-wrap{padding:0 0 0;position:relative}
.dot{width:10px;height:10px;border-radius:5px;flex:none}
/* grounds window */
.window{position:relative;border-radius:22px;overflow:hidden;border:1px solid var(--border);border-bottom-width:4px;background:var(--sky,#CFE6E0);flex:none}
.window img{display:block;width:100%;height:100%;object-fit:cover}
.w-chip{position:absolute;left:10px;top:10px;background:#14213DE6;border-radius:12px;padding:6px 10px;color:var(--chalk)}
.w-chip .kick{font-size:12px}
.w-chip b{display:block;font-size:15px;line-height:19px}
.w-exp{position:absolute;right:10px;top:10px;width:44px;height:44px;border-radius:22px;background:#FFFBF0EE;display:flex;align-items:center;justify-content:center;border:1px solid var(--border)}
.w-depts{position:absolute;left:8px;right:8px;bottom:8px;display:flex;gap:5px;justify-content:center;flex-wrap:wrap}
.w-depts span{display:flex;align-items:center;gap:5px;background:#FFFBF0EE;border-radius:12px;padding:3px 8px;font-size:12px;font-weight:600}
.w-depts i{width:9px;height:9px;border-radius:5px;display:block}
/* dock + tabbar */
.dock{flex:none;background:linear-gradient(#EEF1E200,#EEF1E2 14px);padding:8px 16px 8px;display:flex;gap:8px;position:relative;z-index:3}
.dock .btn{min-height:56px;border-radius:18px}
.dock .p{flex:1.45}
.dock .s{flex:1}
.tabbar{height:83px;flex:none;background:#FFFBF0F5;border-top:1px solid var(--border);display:flex;padding:6px 4px 0;position:relative;z-index:3}
.tab{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;color:#5E6253;font-size:11px;font-weight:600;height:49px;justify-content:center}
.tab.on{color:var(--primary)}
.tab svg{width:26px;height:26px}
.tabbar:after{content:'';position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:var(--navy)}
.badge-new{position:absolute;margin:-30px 0 0 26px;background:var(--alert);color:#fff;border-radius:8px;font-size:10px;font-weight:700;padding:1px 5px}
.proto{position:absolute;top:4px;left:0;right:0;text-align:center;font-size:10px;font-weight:700;letter-spacing:1.4px;color:#FFFFFFAA;z-index:9}
.light .proto{color:#14213D88}
/* coach mark */
.scrim{position:absolute;inset:0;background:#0A1226A6;z-index:5}
.tip{position:absolute;z-index:7;background:var(--card);border-radius:16px;padding:12px 14px;box-shadow:0 8px 30px #0006;font-size:15px;line-height:20px}
.tip b{display:block;font-size:17px;margin-bottom:2px}
.tip:after{content:'';position:absolute;width:16px;height:16px;background:var(--card);transform:rotate(45deg);left:var(--ax,40px)}
.tip.down:after{bottom:-7px} .tip.up:after{top:-7px}
.lift{position:relative;z-index:6}
.toast{position:absolute;left:16px;right:16px;z-index:8;background:var(--navy);color:var(--chalk);border-radius:18px;padding:12px 14px;display:flex;gap:12px;align-items:center;border:2px solid var(--navy-soft)}
.score{width:58px;height:58px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;flex:none}
.score b{font-family:var(--font-display);font-size:26px} .score small{font-size:12px;font-weight:700;letter-spacing:1px}
`;

const icon = {
  club: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11.5 13 4l10 7.5V22H3z"/><path d="M10 22v-6h6v6"/></svg>',
  squad: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9.5" cy="9" r="3.6"/><circle cx="18" cy="10" r="2.9"/><path d="M3 21c.6-4 3.2-6 6.5-6s5.9 2 6.5 6M15.5 15.6c.8-.4 1.6-.6 2.5-.6 2.7 0 4.6 1.8 5 5"/></svg>',
  league: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 4h10v6a5 5 0 0 1-10 0z"/><path d="M8 6H4.5c0 3 1.5 5 4 5.2M18 6h3.5c0 3-1.5 5-4 5.2M13 15v4M9 22h8M10.5 19h5"/></svg>',
  business: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="8" width="19" height="13" rx="2.5"/><path d="M9.5 8V5.5h7V8M3.5 13.5h19"/></svg>',
  history: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 4.5h11.5a3 3 0 0 1 3 3V22H8a3 3 0 0 1-3-3z"/><path d="M5 19a3 3 0 0 1 3-3h11.5"/><path d="M12.3 7.6l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z" fill="currentColor" stroke-width="1"/></svg>',
  more: '<svg viewBox="0 0 26 26" fill="currentColor"><circle cx="6" cy="13" r="2"/><circle cx="13" cy="13" r="2"/><circle cx="20" cy="13" r="2"/></svg>',
  expand: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#14213D" stroke-width="2.2" stroke-linecap="round"><path d="M12 3h5v5M8 17H3v-5M17 3l-6 6M3 17l6-6"/></svg>',
  gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFF8EC" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>',
};

function crest(primary = '#7A2E8E', secondary = '#F4C430', short = 'TBR') {
  return `<svg class="crest" viewBox="0 0 38 44"><path d="M3 4h32v17c0 11-8 17-16 20C11 38 3 32 3 21z" fill="${secondary}"/><path d="M6.5 7h25v14c0 8.6-6 13.4-12.5 16C12.5 34.4 6.5 29.6 6.5 21z" fill="${primary}"/><text x="19" y="25" text-anchor="middle" font-family="Inter" font-weight="800" font-size="10" fill="${secondary}">${short}</text></svg>`;
}

function ring(frac, color = '#F4C430') {
  const r = 10, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 26 26"><circle cx="13" cy="13" r="${r}" stroke="#FFF8EC33" stroke-width="4" fill="none"/><circle cx="13" cy="13" r="${r}" stroke="${color}" stroke-width="4" fill="none" stroke-dasharray="${c * frac} ${c}" transform="rotate(-90 13 13)" stroke-linecap="round"/></svg>`;
}

function status(label) {
  return `<div class="proto">PROTOTYPE · ${label}</div><div class="status"><span>9:41</span><span class="ind"><i></i><i></i><i></i><b></b></span></div>`;
}

// Full HUD for the Club tab: identity + cash, then two 44 pt pills (income, matchday).
function hud(s) {
  return `<div class="hud">${status(s.proto)}
  <div class="hud-top">${crest(s.c1, s.c2, s.short)}<div class="hud-id"><div class="kick">${s.kicker}</div><div class="club">${s.club}</div></div><div class="cash">${s.cash}</div></div>
  <div class="hud-row"><div class="pill"><span class="val pos">${s.net}</span><span style="opacity:.75">/min</span></div>
  <div class="pill md"><span class="lab">${s.mdLabel}</span><span class="val">${s.mdTime}</span>${ring(s.mdFrac ?? .05)}<span class="chev">›</span></div></div></div>`;
}

// Compact HUD for every other tab: one 44 pt row (crest, name, cash, matchday).
function hudCompact(s) {
  return `<div class="hud compact">${status(s.proto)}
  <div class="hud-top" style="padding-bottom:0">${crest(s.c1, s.c2, s.short)}<div class="hud-id"><div class="kick">${s.section}</div><div class="club">${s.club}</div></div>
  <div style="text-align:right"><div class="cash">${s.cash}</div></div>
  <div class="mini-md">${ring(s.mdFrac ?? .05)}${s.mdTime}</div></div></div>`;
}

function tabbar(active, set = 'after') {
  const tabs = set === 'after'
    ? [['club', 'Club'], ['squad', 'Squad'], ['league', 'League'], ['business', 'Business'], ['history', 'History']]
    : [['club', 'Club'], ['squad', 'Squad'], ['league', 'League'], ['business', 'Business'], ['more', 'More']];
  return `<div class="tabbar">${tabs.map(([k, l]) => `<div class="tab${k === active ? ' on' : ''}">${icon[k]}<span>${l}</span></div>`).join('')}</div>`;
}

function windowArt(img, h, chipKicker, chipTitle, depts) {
  return `<div class="window" style="height:${h}px"><img src="file://${ASSETS}/${img}">
  <div class="w-chip"><div class="kick">${chipKicker}</div><b>${chipTitle}</b></div>
  <div class="w-exp">${icon.expand}</div>
  <div class="w-depts">${depts.map(([n, v], i) => v > 0 ? `<span><i style="background:var(--d${i})"></i>${n} ${v}</span>` : '').join('')}</div></div>`;
}

function page(inner, { light = false } = {}) {
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../../S1-identitet/tokens.css"><style>${CSS}</style></head><body><div class="app${light ? ' light' : ''}">${inner}</div></body></html>`;
}

module.exports = { CSS, icon, crest, ring, status, hud, hudCompact, tabbar, windowArt, page, ASSETS };
