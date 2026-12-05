// Two wide panels for the gallery: the unified design system (Identity) and the reward/motion rules.
const K = require('./kit');
const { S } = require('./data');
const { ico, badge, coin, crestSVG, hudClub, hud, B } = K;

const PCSS = `<style>body{background:#EEF1E2}.pn{width:1200px;padding:28px 32px;display:flex;flex-direction:column;gap:18px;font-family:Inter}
.pn h2{font-size:26px;font-weight:800}.pn h3{font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#5E6253;margin-bottom:8px}
.box{background:#FFFBF0;border:1px solid #D6D6BE;border-bottom-width:3px;border-radius:20px;padding:16px 18px}
.grid{display:flex;gap:16px;align-items:flex-start}.sw{width:92px}.sw i{display:block;height:52px;border-radius:12px;border:1px solid #0001}.sw b{display:block;font-size:13px;margin-top:4px}.sw span{font-size:12px;color:#5E6253}
.ts div{display:flex;align-items:baseline;gap:14px;border-top:1px solid #E6E3CF;padding:4px 0}.ts code{width:150px;font-size:12px;color:#5E6253}
.gl{display:flex;flex-direction:column;align-items:center;gap:4px;width:86px;font-size:12px;text-align:center}
.phonehud{width:390px;border-radius:0 0 28px 28px;overflow:hidden;position:relative}
.phonehud .proto{display:none}
.note{font-size:13px;color:#5E6253;line-height:18px}</style>`;

function identity() {
  const pal = [['#14213D', 'Navy', 'header, ink'], ['#F4C430', 'Gold', 'kickers, trophies'], ['#1B7A43', 'Turf', 'actions, +money'], ['#FFFBF0', 'Chalk', 'cards'], ['#EEF1E2', 'Pitch bg', 'background'],
    ['#B3261E', 'Negative', 'loss text only'], ['#E4482F', 'Alert', 'fills/dots only'], ['#5B3FA8', 'Transition', 'v1.1 · 6.34:1'], ['#2B2141', 'Farewell', 'v1.1 · plum']];
  const dept = [['#F4C430', 'Children'], ['#FF8A3D', 'Youth'], ['#D9467A', 'Talent*'], ['#4F7CFF', 'Academy'], ['#14213D', 'Senior']];
  const ts = [['32 / 38 · 800', 'title1 · celebration', 'Welcome to Division 1'], ['24 / 30 · 800', 'title2 · screen title', 'Hall of Legends'], ['20 / 25 · 700', 'title3 · card title', '8 teams · 79 players'],
    ['17 / 22 · 700', 'headline · row title', 'Senior vs Marston Athletic'], ['15 / 21 · 500', 'body', 'Win chance from both sides’ strength.'], ['13 / 18 · 500', 'footnote · min running text', '6th · crowd 556/580'], ['12 / 16 · 700', 'caption · FLOOR (was 11)', 'NEXT MATCH · DIV 15']];
  const glyphs = ['cash', 'homegrown', 'stadium', 'legend', 'trophy', 'matchday', 'training', 'fans', 'ticket', 'records'];
  const oldC = K.win.crestOld({ primary: '#7A2E8E', secondary: '#F4C430', label: 'TBR', size: 64 });
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../tokens.css"><style>${K.CSS}</style>${PCSS}</head><body><div class="pn">
  <h2>Ét designsystem · tokens v1.1 (S1, rettet af kritikeren)</h2>
  <div class="grid"><div class="box" style="flex:1.3"><h3>Farveroller (Floodlit Saturday bevaret)</h3><div style="display:flex;gap:10px;flex-wrap:wrap">${pal.map(([c, n, r]) => `<div class="sw"><i style="background:${c}"></i><b>${n}</b><span>${r}</span></div>`).join('')}</div>
    <h3 style="margin-top:12px">Afdelinger</h3><div style="display:flex;gap:10px">${dept.map(([c, n]) => `<div class="sw" style="width:80px"><i style="background:${c};height:28px"></i><b>${n}</b></div>`).join('')}</div><div class="note">* Talent rød → hindbær (ejerspørgsmål 4). Rød betyder så kun tab.</div></div>
   <div class="box" style="flex:1"><h3>Typeskala · 7 størrelser · gulv 12 pt</h3><div class="ts">${ts.map(([s, r, t]) => `<div><code>${s}<br>${r}</code><span style="font-size:${parseInt(s)}px;font-weight:${s.split('· ')[1]}">${t}</span></div>`).join('')}</div>
    <div style="margin-top:8px;display:flex;align-items:baseline;gap:12px"><span class="num" style="font-size:44px">$2587 · 4:58 · 2–1</span><span class="note">Big Shoulders (OFL) kun til tal</span></div></div></div>
  <div class="grid"><div class="box" style="flex:1"><h3>Komponenter · pilleknap med bundkant bevaret · alle mål ≥ 44 pt</h3>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">${B('', 'Train Noah Weber', '$2.00 · next level')}${B('goldb', 'Promote 174', 'ready · free')}${B('ghost', 'Not now')}${B('dark', 'Confirm sale')}${B('off', '+ Coaches', 'need $648')}<div class="act"><span>Sell</span><small>$21.9K</small></div></div>
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><span class="tag g">On track</span><span class="tag y">2 h counted</span><span class="tag t">Transition 4/6</span><span class="tag p">Farewell</span><span class="tag r">Squad full</span><span class="tag k">Legend</span>${K.lv(160)}${K.lv(4, 1)}${K.lv(9, 2)}${K.lv(15, 3)}</div>
    <div class="seg" style="margin-top:12px;width:420px"><span class="on">Matchday</span><span>Cup</span></div></div>
   <div class="box" style="width:430px"><h3>Klubmærke · baren under initialerne</h3><div style="display:flex;gap:18px;align-items:center">${oldC}<span style="font-size:24px">→</span>${crestSVG(S.h10, 64)}${crestSVG(S.h1000, 64)}${crestSVG(S.m10, 64)}${crestSVG(S.h10, 28)}</div><div class="note">I dag løber baren gennem "TBR" (ligner overstreget). Auto-kontur ved svage farvepar; ≤ 28 pt uden bogstaver.</div></div></div>
  <div class="grid"><div class="box" style="flex:1"><h3>10 egne spilglyffer · alt andet UI = SF Symbols (expo-symbols)</h3><div style="display:flex;gap:6px;flex-wrap:wrap">${glyphs.map(g => `<div class="gl">${g === 'cash' ? coin(40) : badge(g, 40)}<span>${g}</span></div>`).join('')}</div>
    <div class="note" style="margin-top:8px">Fanebar: Club <b>house.fill</b> · Squad <b>person.2.fill</b> · League <b>list.number</b> (tabel, ikke trofæ) · Business <b>building.2.fill</b> · History <b>book.closed.fill</b>. Øvrige: chevron.right, gearshape, magnifyingglass, checkmark.circle.fill, lock.fill …</div></div>
   <div class="box" style="width:430px"><h3>Én header · to varianter</h3><div class="note" style="margin-bottom:6px">Club-fanen: 168 pt (identitet + 2 piller). Alle andre faner og undersider: 114 pt (kasse, netto/min, kampdagsring). Målt i DOM på alle 46 skærme.</div>
     <div class="phonehud" style="transform:scale(.95);transform-origin:left top;margin-bottom:-8px">${hud(S.h10, 'Squad · Div 15', '')}</div></div></div>
  <div class="box"><h3>App-ikon · S1's retninger uændret (ejerspørgsmål 3: vurdér A på en rigtig hjemmeskærm ved 60 pt)</h3><img src="../assets/s1-app-icons.png" style="width:100%;border-radius:12px"></div>
  </div></body></html>`;
}

function motion() {
  const rows = [['1 · Kamp', 'Kampbanner over dokkens overkant (≤ 72 pt)', '4,8 s / 7 s som i dag · ikke-blokerende · tryk → detaljer', 'Statisk banner, fade 120 ms'],
    ['2 · Titel / oprykning / ring', 'Guld-banner eller halvt ark · trofæet flyver til History-fanen', 'Ind 240 ms · trofæ-flyv 600 ms · haptik "success" · prik på History', 'Ingen flyv/skalering · fade 120 ms · prikken vises stadig'],
    ['3 · Æra (fx første Div 1)', 'Fuldskærm, sjældent', 'Kan springes over efter 0,6 s · ≤ 60 forbagte konfetti · ingen reklame (beslutning 19)', 'Ingen konfetti · ingen skalering · krydsfade 120 ms']];
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../tokens.css"><style>${K.CSS}</style>${PCSS}<style>td,th{border-top:1px solid #E6E3CF;padding:8px 10px;font-size:14px;line-height:19px;text-align:left;vertical-align:top}th{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#5E6253}</style></head><body><div class="pn">
  <h2>Belønninger · tre niveauer, én ad gangen (kø) · Reducer bevægelse</h2>
  <div class="box"><table style="border-collapse:collapse;width:100%"><tr><th>Niveau</th><th>Form</th><th>Standard</th><th>Reducer bevægelse</th></tr>${rows.map(r => `<tr>${r.map((c, i) => `<td style="${i === 0 ? 'font-weight:700;width:190px' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table>
  <div class="note" style="margin-top:8px">Tider fra tokens: tap 90 · quick 160 · base 240 · reward 600 ms. Talent-nyheden er et ark uden stråler/konfetti (højst én gang pr. klubår). Ingen belønning dækker dokkens knapper.</div></div></div></body></html>`;
}
module.exports = { identity, motion };
