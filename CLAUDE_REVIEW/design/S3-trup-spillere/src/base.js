// S3 · shared prototype kit (HTML/CSS only). Prototype – not app code.
// Tokens: current app palette "Floodlit Saturday" (constants/colors.ts) + DEPT_COLORS.
const FONT = '/home/user/fci-design/node_modules/.pnpm/@expo-google-fonts+inter@0.4.2/node_modules/@expo-google-fonts/inter';

const DEPT = ['Children', 'Youth', 'Talent', 'Academy', 'Senior'];
// Talent = #D9467A per S1 tokens v1 proposal (alert red reserved for warnings)
const DEPT_C = ['#F4C430', '#FF8A3D', '#D9467A', '#4F7CFF', '#14213D'];
const DEPT_FG = ['#14213D', '#14213D', '#FFF8EC', '#FFF8EC', '#FFF8EC'];
const BANDS = ['5–8', '9–12', '13–15', '16–18', '19–40'];

const css = `
@font-face{font-family:Inter;font-weight:400;src:url(file://${FONT}/400Regular/Inter_400Regular.ttf)}
@font-face{font-family:Inter;font-weight:500;src:url(file://${FONT}/500Medium/Inter_500Medium.ttf)}
@font-face{font-family:Inter;font-weight:600;src:url(file://${FONT}/600SemiBold/Inter_600SemiBold.ttf)}
@font-face{font-family:Inter;font-weight:700;src:url(file://${FONT}/700Bold/Inter_700Bold.ttf)}
@font-face{font-family:Inter;font-weight:800;src:url(file://${FONT}/800ExtraBold/Inter_800ExtraBold.ttf)}
:root{--navy:#14213D;--navySoft:#24345E;--gold:#F4C430;--goldSoft:#FFF0BF;--turf:#1B7A43;--turfEdge:#12592F;
--turfSoftA:#DDF2E3;--turfSoft:#DCEFD2;--pos:#1B7A43;--bg:#EEF1E2;--card:#FFFBF0;--muted:#E3E3CF;--mfg:#5E6253;
--border:#D6D6BE;--alert:#E4482F;--red:#B3261E;--coral:#FCE0D7;--un:#CDD0C4;--unE:#B3B7A8;--unF:#4F5346;--chalk:#FFF8EC;
--trans:#5B3FA8;--transSoft:#ECE6FA}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter;color:var(--navy);background:#2a2f3a;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.phone{width:390px;height:844px;position:relative;overflow:hidden;background:var(--bg)}
.phone.tall{height:auto;overflow:visible}
.proto{position:absolute;top:0;left:0;right:0;height:18px;background:#000;color:#F4C430;font:700 9.5px/18px Inter;letter-spacing:1.2px;text-align:center;z-index:99;opacity:.82}
/* header (kept from RC 1.2.0: navy, crest, kicker, cash, pills, HUD) */
.hdr{background:var(--mat-floodlight),var(--mat-mow),var(--mat-navy);border-radius:0 0 28px 28px;padding:62px 16px 14px;color:var(--chalk);position:relative;z-index:5}
.hdr .row1{display:flex;align-items:center;gap:12px}
.crest{width:36px;height:42px;flex:none}
.kick{font:700 11px Inter;letter-spacing:1.6px;color:var(--gold);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.club{font:700 19px Inter;margin-top:1px}
.cash{margin-left:auto;font:700 34px/1 'FCI Display',Inter;letter-spacing:.3px}
.num{font-family:'FCI Display',Inter!important;font-weight:700!important;letter-spacing:.2px}
.pills{display:flex;gap:8px;margin-top:11px}
.pill{white-space:nowrap;background:var(--navySoft);border-radius:999px;height:30px;display:flex;align-items:center;gap:8px;padding:0 13px;font:700 12px Inter}
.pill .k{color:var(--gold);letter-spacing:1.2px;font-size:11px}
.pill .g{color:#9BE5AE}
.pill .bar{width:54px;height:6px;border-radius:3px;background:#3a4a74}
.hud{display:flex;gap:7px;margin-top:9px}
.hudb{border-radius:12px;padding:6px 10px;font:600 12px/1.2 Inter;color:var(--chalk)}
.hudb small{display:block;font:500 11px Inter;opacity:.85}
.hudb.gold{background:var(--gold);color:var(--navy)} .hudb.grey{background:#3a4566} .hudb.green{background:var(--turf)}
.hdr.compact{padding-bottom:12px}
/* tab bar (web baseline: white-ish bar, 84pt) */
.tabs{position:absolute;bottom:0;left:0;right:0;height:84px;background:linear-gradient(transparent,var(--bg) 30%);display:flex;padding:6px 12px 22px;z-index:20}
.tabs .bar{position:absolute;left:10px;right:10px;top:4px;bottom:20px;background:var(--card);border-radius:999px;box-shadow:var(--shadow-2)}
.tab{flex:1;text-align:center;font:600 11px Inter;color:var(--mfg);position:relative;padding-top:7px;border-radius:999px;margin:2px 0} .tab.on{color:var(--turf);background:var(--turfSoftA)}
.tab svg{display:block;margin:0 auto 3px}
/* content */
.body{position:absolute;top:208px;left:0;right:0;bottom:84px;overflow:hidden;padding:12px 12px 0}
.tall .body{position:relative;top:0;bottom:auto;overflow:visible;padding-bottom:110px}
.card{background:var(--card);border:1px solid var(--border);border-radius:16px;box-shadow:0 2px 0 #D6D6BE}
.seg{display:flex;background:var(--muted);border-radius:999px;padding:3px;gap:2px}
.seg div{flex:1;text-align:center;border-radius:999px;padding:5px 0 4px;font:600 11px/1.15 Inter;color:var(--mfg);min-height:40px;display:flex;flex-direction:column;justify-content:center}
.seg div b{display:block;font:700 13px Inter;color:var(--navy)}
.seg div.on{background:var(--navy);color:#C9CFDD} .seg div.on b{color:var(--chalk)}
.seg .badge{position:absolute;top:-6px;right:-3px;min-width:17px;height:17px;border-radius:9px;font:700 11px/17px Inter;color:#fff;padding:0 4px}
.kicker{font:700 11px Inter;letter-spacing:1.4px;color:var(--mfg);text-transform:uppercase}
.muted{color:var(--mfg)}
.chip{display:inline-flex;align-items:center;gap:3px;border-radius:6px;padding:2px 6px;font:700 11px/14px Inter;letter-spacing:.6px;white-space:nowrap}
.c-hg{background:var(--turfSoft);color:var(--turfEdge)} .c-ready{background:#CFEFD9;color:#0F5A2C}
.c-age{background:var(--goldSoft);color:#6B4E00} .c-vet{background:var(--muted);color:var(--unF)}
.c-fare{background:#2B2141;color:#F4C430} .c-new{background:var(--navy);color:var(--gold)} .c-xi{background:var(--navy);color:var(--chalk)}
.c-slot{background:var(--coral);color:var(--red)} .c-trans{background:var(--transSoft);color:var(--trans)}
.pos{display:inline-flex;align-items:center;gap:3px;border:1.5px solid #9AA0B2;border-radius:6px;padding:0 5px 0 3px;height:18px;font:700 11px Inter;letter-spacing:.4px;color:var(--navy);background:#fff}
.lv{flex:none;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 17px 'FCI Display',Inter;position:relative}
.lv.sm{width:34px;height:34px;font-size:16px}
.stars{color:#F4C430;-webkit-text-stroke:.5px #C99A0E;letter-spacing:-1px;font-size:11.5px;white-space:nowrap} .stars i{color:#D6D6BE;-webkit-text-stroke:0;font-style:normal}
.btn{border-radius:999px;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 14px/1.15 Inter;min-height:44px;padding:0 14px;text-align:center}
.btn small{font:600 11px Inter;opacity:.9}
.b-green{background:var(--turf);color:var(--chalk);box-shadow:0 3px 0 var(--turfEdge)}
.b-navy{background:var(--navy);color:var(--chalk);box-shadow:0 3px 0 #000}
.b-gold{background:var(--gold);color:var(--navy);box-shadow:0 3px 0 #C99A00}
.b-red{background:var(--red);color:var(--chalk);box-shadow:0 3px 0 #7d1a14}
.b-soft{background:var(--coral);color:var(--red)}
.b-grey{background:var(--un);color:var(--unF);box-shadow:0 3px 0 var(--unE)}
.b-ghost{background:var(--muted);color:var(--navy)}
.sell{flex:none;width:70px;height:44px;border-radius:12px;background:var(--coral);color:var(--red);display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 12.5px/1.15 Inter}
.sell small{font:700 11px Inter;color:#8E1D17}
.promo{flex:none;width:76px;height:44px;border-radius:12px;background:var(--turf);color:var(--chalk);display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 12.5px/1.15 Inter;box-shadow:0 2px 0 var(--turfEdge)}
.promo small{font:600 11px Inter;opacity:.9}
.prow{display:flex;align-items:center;gap:9px;padding:6px 10px;min-height:56px;border-top:1px solid #ECEAD8}
.prow:first-child{border-top:0}
.nm{font:600 14.5px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.meta{font:500 12px Inter;color:var(--mfg);margin-top:2px;display:flex;align-items:center;gap:6px;white-space:nowrap}
.l1{display:flex;align-items:center;gap:6px;min-width:0}
.grow{flex:1;min-width:0}
.hg{flex:none;display:inline-block;width:19px;height:19px;border-radius:6px;background:#DDF2E3 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2312592F' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 11 12 4l8.5 7'/%3E%3Cpath d='M5.5 9.5V20h13V9.5'/%3E%3Cpath d='M12 20v-4.5'/%3E%3Cpath d='M12 15.5c0-2.3 1.5-3.8 4-4 0 2.4-1.6 4-4 4z'/%3E%3C/svg%3E") no-repeat center/14px}
.flag{display:inline-block;width:16px;height:11px;border-radius:2px;flex:none;box-shadow:0 0 0 .5px rgba(0,0,0,.25)}
.sec{display:flex;align-items:baseline;justify-content:space-between;padding:10px 12px 6px}
.sec .t{font:700 11px Inter;letter-spacing:1.4px;color:var(--mfg)}
.sec .r{font:600 12px Inter;color:var(--mfg)}
.toast{position:absolute;left:12px;right:12px;bottom:96px;background:var(--navy);color:var(--chalk);border-radius:16px;padding:11px 12px 11px 14px;display:flex;align-items:center;gap:10px;z-index:30;box-shadow:0 8px 24px rgba(0,0,0,.3)}
.scrim{position:absolute;inset:0;background:rgba(10,16,32,.55);z-index:25}
.sheet{position:absolute;left:0;right:0;bottom:0;background:var(--card);border-radius:24px 24px 0 0;z-index:26;padding:8px 16px 30px}
.grab{width:40px;height:5px;border-radius:3px;background:#CFCDB8;margin:0 auto 10px}
.note{font:500 12.5px/1.4 Inter;color:var(--mfg)}
.ann{position:absolute;z-index:60;background:#FF3EA5;color:#fff;font:700 11px/1.3 Inter;padding:4px 7px;border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,.3)}
`;

const FLAGS = {
  DE: 'linear-gradient(#111 0 33%,#DD0000 33% 66%,#FFCE00 66%)',
  FR: 'linear-gradient(90deg,#0055A4 0 33%,#fff 33% 66%,#EF4135 66%)',
  IT: 'linear-gradient(90deg,#009246 0 33%,#fff 33% 66%,#CE2B37 66%)',
  NG: 'linear-gradient(90deg,#008751 0 33%,#fff 33% 66%,#008751 66%)',
  NL: 'linear-gradient(#AE1C28 0 33%,#fff 33% 66%,#21468B 66%)',
  ES: 'linear-gradient(#AA151B 0 25%,#F1BF00 25% 75%,#AA151B 75%)',
  PT: 'linear-gradient(90deg,#006600 0 40%,#FF0000 40%)',
  DK: 'linear-gradient(90deg,transparent 0 30%,#fff 30% 42%,transparent 42%),linear-gradient(transparent 0 42%,#fff 42% 58%,transparent 58%),#C8102E',
  SE: 'linear-gradient(90deg,transparent 0 30%,#FECC00 30% 42%,transparent 42%),linear-gradient(transparent 0 40%,#FECC00 40% 60%,transparent 60%),#006AA7',
  NO: 'linear-gradient(90deg,transparent 0 28%,#fff 28% 31%,#00205B 31% 41%,#fff 41% 44%,transparent 44%),linear-gradient(transparent 0 36%,#fff 36% 40%,#00205B 40% 60%,#fff 60% 64%,transparent 64%),#BA0C2F',
  GB: 'linear-gradient(90deg,transparent 0 42%,#C8102E 42% 58%,transparent 58%),linear-gradient(transparent 0 38%,#C8102E 38% 62%,transparent 62%),linear-gradient(90deg,transparent 0 36%,#fff 36% 64%,transparent 64%),linear-gradient(transparent 0 30%,#fff 30% 70%,transparent 70%),#012169',
  BR: 'radial-gradient(circle at 50% 50%,#002776 0 22%,transparent 23%),linear-gradient(135deg,transparent 0 30%,#FFDF00 30% 70%,transparent 70%),#009C3B',
  JP: 'radial-gradient(circle,#BC002D 0 28%,#fff 30%)',
  KR: 'radial-gradient(circle,#CD2E3A 0 24%,#0047A0 25% 30%,#fff 31%)',
  AR: 'linear-gradient(#74ACDF 0 33%,#fff 33% 66%,#74ACDF 66%)',
  HR: 'linear-gradient(#FF0000 0 33%,#fff 33% 66%,#171796 66%)',
  GH: 'linear-gradient(#CE1126 0 33%,#FCD116 33% 66%,#006B3F 66%)',
};
const flag = (c) => `<span class="flag" style="background:${FLAGS[c] || '#ccc'}" title="${c}"></span>`;

// Mini-pitch position glyph (own art): highlights the line of the pitch the player covers.
const POS_ROW = { FWD: 0, MID: 1, DEF: 2, GK: 3 };
function pitch(p, size = 11) {
  const r = POS_ROW[p]; const h = size * 1.3;
  const ys = [0, 1, 2, 3].map(i => `<rect x="1.5" y="${1.5 + i * (h - 3) / 4}" width="${size - 3}" height="${(h - 3) / 4 - .6}" rx=".8" fill="${i === r ? '#1B7A43' : '#D9DCCB'}"/>`).join('');
  return `<svg width="${size}" height="${h}" viewBox="0 0 ${size} ${h}"><rect x=".5" y=".5" width="${size - 1}" height="${h - 1}" rx="2" fill="#fff" stroke="#8E95A6"/>${ys}</svg>`;
}
const pos = (p) => `<span class="pos">${pitch(p, 10)}${p}</span>`;
const stars = (n, of = 5) => `<span class="stars" aria-label="${n} of 5 potential">${'★'.repeat(n)}<i>${'★'.repeat(of - n)}</i></span>`;
const lv = (level, dept = 4, cls = '') => `<div class="lv ${cls}" style="background:${DEPT_C[dept]};color:${DEPT_FG[dept]}">${level}</div>`;

function crest(color = '#C62B2B', label = 'TBR') {
  return `<svg class="crest" viewBox="0 0 36 42"><path d="M3 4 Q18 -1 33 4 L33 20 Q33 34 18 41 Q3 34 3 20 Z" fill="#F4C430"/><path d="M6 7 Q18 3 30 7 L30 20 Q30 31 18 37 Q6 31 6 20 Z" fill="${color}"/><text x="18" y="23" text-anchor="middle" font-family="Inter" font-weight="800" font-size="9" fill="#FFF0BF">${label}</text></svg>`;
}

function header({ kicker = 'SQUAD · DIV 2', cash = '$701.9K', net = '+$2071/min', md = 'MATCHDAY 12001', t = '4:58', hud = true } = {}) {
  return `<div class="hdr">
  <div class="row1">${crest()}<div style="min-width:0"><div class="kick">${kicker}</div><div class="club">Testbridge Rovers</div></div><div class="cash">${cash}</div></div>
  <div class="pills"><div class="pill"><span class="k">NET</span><span class="g">${net}</span></div><div class="pill" style="flex:1"><span class="k">${md}</span><span>${t}</span><span class="bar"></span></div></div>
  ${hud ? `<div class="hud">${(hud === true ? [['gold','Promote 2','ready'],['grey','+ Coaches','$968.5K'],['green','Train Valdemar Lund','$5.00']] : hud).map(([c,a,b]) => `<div class="hudb ${c}">${a}<small>${b}</small></div>`).join('')}</div>` : ''}
</div>`;
}

const ICONS = {
  Club: '<path d="M3 11 L12 4 L21 11 V20 H3 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 20 V14 H15 V20" fill="none" stroke="currentColor" stroke-width="2"/>',
  Squad: '<circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20 C3 15 15 15 15.5 20" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="7.5" r="2.8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M17.5 13 C20 13.5 21.5 15.5 21.5 19" fill="none" stroke="currentColor" stroke-width="2"/>',
  League: '<circle cx="12" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 13.5 L7 21 L12 18.5 L17 21 L15.5 13.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  Business: '<rect x="3" y="7.5" width="18" height="12.5" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 7.5 V4.5 H15.5 V7.5 M9 7.5 V20 M15 7.5 V20" fill="none" stroke="currentColor" stroke-width="2"/>',
  More: '<circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/>',
};
function tabs(on = 'Squad') {
  return `<div class="tabs"><div class="bar"></div>${Object.keys(ICONS).map(k => `<div class="tab ${k === on ? 'on' : ''}"><svg width="25" height="25" viewBox="0 0 24 24">${ICONS[k]}</svg>${k}</div>`).join('')}</div>`;
}

// Department selector with counts + badges (green = ready to move up, red = needs a decision)
function deptSeg(on, counts, badges = {}) {
  return `<div class="seg">${DEPT.map((d, i) => {
    const b = badges[i];
    return `<div class="${i === on ? 'on' : ''}" style="position:relative"><span><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${DEPT_C[i]};margin-right:3px;vertical-align:1px;${i === 4 ? 'box-shadow:0 0 0 1px #A9B3C9' : ''}"></span>${d}</span><b class="num" style="font-size:17px">${counts[i]}</b>${b ? `<span class="badge" style="background:${b[1] === 'r' ? 'var(--alert)' : 'var(--turf)'}">${b[0]}</span>` : ''}</div>`;
  }).join('')}</div>`;
}

function page(inner, { tall = false, label = 'PROTOTYPE · S3 · NOT IN THE APP' } = {}) {
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../../../S1-identitet/tokens.css"><style>${css}</style></head><body><div class="phone ${tall ? 'tall' : ''}">${label ? `<div class="proto">${label}</div>` : ''}${inner}</div></body></html>`;
}

module.exports = { css, page, header, tabs, deptSeg, flag, pos, pitch, stars, lv, crest, DEPT, DEPT_C, DEPT_FG, BANDS };
