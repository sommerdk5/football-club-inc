// Motion storyboard sheet: promotion (era moment), trophy lift, milestone toast, + Reduce Motion row.
import { page, writeOut, hdr, tabs, status, crest, ic, cup, ringBadge, asset, chrome } from './lib.mjs';

const css = `
body{background:#F3F1E7}
.sheet-page{width:1480px;padding:28px 32px 36px;background:#F3F1E7;font-family:var(--font-ui);color:var(--navy)}
.sheet-page h1{font:800 28px/34px var(--font-ui)}
.sheet-page .lead{font:500 15px/21px var(--font-ui);color:var(--mutedFg);margin-top:4px;max-width:1200px}
.sb{margin-top:22px}
.sb h2{font:800 19px/24px var(--font-ui);display:flex;gap:10px;align-items:baseline}
.sb h2 small{font:600 13px var(--font-ui);color:var(--mutedFg)}
.frames{display:flex;gap:14px;margin-top:10px}
.fr{width:195px;flex:none}
.fr .box{width:195px;height:422px;overflow:hidden;border-radius:22px;box-shadow:0 0 0 1px rgba(20,33,61,.15),0 6px 16px rgba(20,33,61,.12);position:relative;background:#000}
.fr .box>.phone{transform:scale(.5);transform-origin:0 0}
.fr .t{font:800 13px/16px var(--font-ui);margin-top:8px;display:flex;gap:6px;align-items:center}
.fr .t span{background:var(--navy);color:var(--gold);border-radius:6px;padding:2px 6px;font-size:11px}
.fr .d{font:500 12px/16px var(--font-ui);color:var(--mutedFg);margin-top:3px}
.track{position:relative;height:30px;margin-top:10px;border-radius:8px;background:#E3E3CF;overflow:hidden;width:1253px}
.track i{position:absolute;top:0;bottom:0;border-radius:6px;font:700 11px/30px var(--font-ui);font-style:normal;padding:0 8px;color:#fff;white-space:nowrap;overflow:hidden}
.legend{display:flex;gap:18px;margin-top:8px;font:600 12px var(--font-ui);color:var(--mutedFg)}
.rm .box{box-shadow:0 0 0 2px #2F5BD3}
.spec{margin-top:24px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.spec div{background:#FFFBF0;border:1px solid #D6D6BE;border-radius:16px;padding:14px 16px;font:500 13px/19px var(--font-ui)}
.spec b{font-weight:800}
`;

// ---- shared bits
const bgImg = `<div style="position:absolute;left:0;right:0;top:0;height:330px;opacity:.28"><img src="${asset('g-stress-md.jpg')}" style="width:100%;height:100%;object-fit:cover"></div>`;
function conf(n, spread = 1, seedStart = 3) { let s = ''; let seed = seedStart; const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280); const cols = ['#F4C430', '#7A2E8E', '#FFFBF0', '#9BE5AE', '#FFD466']; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = (40 + r() * 180) * spread; const x = 195 + Math.cos(a) * d * 1.1, y = 300 + Math.sin(a) * d * .8 + (spread > 1 ? 80 : 0); s += `<rect x="${x}" y="${y}" width="7" height="11" rx="1.5" fill="${cols[i % 5]}" transform="rotate(${r() * 180} ${x} ${y})" opacity="${spread > 1 ? .55 : .95}"/>`; } return `<svg style="position:absolute;inset:0;z-index:9" viewBox="0 0 390 844">${s}</svg>`; }

function promoFrame(step) {
  const show = (k) => step >= k;
  const divTo = step >= 2 ? '1' : '2';
  return `<div class="phone dark" style="background:radial-gradient(120% 70% at 50% 25%,#20345f 0%,#0D172E 60%)">${status()}${bgImg}
  ${step === 1 ? `<div style="position:absolute;inset:0;background:rgba(238,241,226,.55);z-index:1"></div>` : ''}
  ${step === 3 ? conf(60, 1) : ''}${step === 4 ? conf(40, 1.6) : ''}
  <div style="position:relative;z-index:5;display:flex;flex-direction:column;align-items:center;text-align:center;padding:60px 22px 0;flex:1;${step === 1 ? 'transform:translateY(60px);opacity:.6' : ''}${step === 0 ? 'opacity:0' : ''}">
    <div style="${show(1) ? '' : 'opacity:0'}">${crest(64)}</div>
    <div style="font:800 12px/1 var(--font-ui);letter-spacing:.2em;color:var(--gold);margin-top:14px;${show(2) ? '' : 'opacity:0'}">PROMOTED</div>
    <div class="t1" style="font-size:36px;line-height:1.05;margin-top:6px;${show(2) ? '' : 'opacity:0'}">Welcome to<br>Division 1</div>
    <div style="margin-top:18px;width:96px;height:96px;border-radius:24px;background:${step >= 2 ? 'var(--gold)' : 'rgba(255,255,255,.1)'};color:${step >= 2 ? 'var(--navy)' : '#fff'};display:flex;flex-direction:column;align-items:center;justify-content:center;${step === 2 ? 'transform:scale(1.18) rotateY(25deg);box-shadow:0 0 0 10px rgba(244,196,48,.25)' : ''}"><small style="font:700 11px var(--font-ui);letter-spacing:.14em">DIV</small><b class="num" style="font-size:52px;line-height:1">${divTo}</b></div>
    <div style="display:flex;gap:8px;width:100%;margin-top:22px;${show(4) ? '' : 'opacity:0'}">${[['9-2-1', 'W-D-L'], [step === 4 ? '17' : '29', 'POINTS'], [step === 4 ? '6' : '11', 'GOALS']].map(([v, l]) => `<div style="flex:1;background:rgba(255,255,255,.08);border-radius:14px;padding:10px 4px"><div class="num" style="font-size:26px">${v}</div><div style="font:700 11px var(--font-ui);letter-spacing:.08em;color:var(--c-navy-300)">${l}</div></div>`).join('')}</div>
    <div class="sp"></div>
    <div class="btn gold" style="width:100%;margin-bottom:60px;${show(5) || step === 3 || step === 4 ? '' : 'opacity:.35'}">Continue</div>
  </div>
  ${step === 0 ? `<div style="position:absolute;left:10px;right:10px;bottom:110px;z-index:6;background:var(--navy);border-radius:20px;padding:14px;color:#fff;display:flex;gap:12px;align-items:center"><div style="background:var(--turfDark);border-radius:12px;padding:6px 10px;text-align:center"><div class="num" style="font-size:26px">2–0</div><div style="font:800 10px var(--font-ui)">WIN</div></div><div><div style="font:700 11px var(--font-ui);letter-spacing:.08em;color:var(--gold)">FULL TIME · ROUND 12</div><div style="font:700 16px var(--font-ui)">vs Bayview Town</div></div></div>${tabs('Club')}` : chrome()}
  ${step === 0 ? `<div style="position:absolute;inset:0;z-index:1;background:var(--bg)">${hdr({ kicker: 'CLUB GROUNDS · DIV 2' })}<img src="${asset('g-100h.jpg')}" style="width:100%;height:600px;object-fit:cover"></div>` : ''}
  </div>`;
}

function trophyFrame(step) {
  const cupSize = [0, 120, 150, 60, 0, 0][step];
  return `<div class="phone dark" style="background:radial-gradient(90% 50% at 50% 38%,#2b3f73 0%,#0D172E 65%)">${status()}
  ${step >= 1 && step <= 2 ? `<div style="position:absolute;left:50%;top:300px;width:300px;height:300px;margin-left:-150px;border-radius:50%;background:radial-gradient(rgba(255,227,138,.45),transparent 65%)"></div>` : ''}
  ${step === 2 ? conf(50, 1, 11) : ''}
  <div style="position:relative;z-index:5;text-align:center;padding:70px 22px 0;flex:1;display:flex;flex-direction:column;align-items:center">
    <div style="font:800 12px/1 var(--font-ui);letter-spacing:.2em;color:var(--gold);${step >= 1 && step <= 3 ? '' : 'opacity:0'}">SEASON 88 · DIVISION 1</div>
    <div class="t1" style="margin-top:8px;${step >= 2 && step <= 3 ? '' : 'opacity:0'}">Champions</div>
    ${step >= 1 && step <= 3 ? `<div style="margin-top:${step === 1 ? 120 : step === 3 ? 160 : 30}px;${step === 3 ? 'transform:translate(-72px,330px)' : ''}">${cup('gold', cupSize)}</div>` : ''}
    ${step === 2 ? `<div style="margin-top:14px;font:600 15px/21px var(--font-ui);color:rgba(255,255,255,.85)">Testbridge Rovers · 2nd league title<br>Top scorer: Noé Dupont (17)</div>` : ''}
  </div>
  ${step === 0 ? `<div style="position:absolute;inset:0;z-index:1;background:var(--bg)">${hdr({ kicker: 'LEAGUE · DIV 1', cash: '$1.92M' })}<img src="${asset('g-100h-md.jpg')}" style="width:100%;height:600px;object-fit:cover"><div style="position:absolute;left:10px;right:10px;bottom:110px;background:var(--gold);border-radius:20px;padding:14px;font:800 18px var(--font-ui);color:var(--navy)"><div style="font:800 11px var(--font-ui);letter-spacing:.1em;color:var(--turfEdge)">SEASON COMPLETE · 1ST</div>Division 1 champions</div></div>` : ''}
  ${step >= 3 ? `<div style="position:absolute;inset:0;z-index:${step === 3 ? 4 : 6};${step === 3 ? 'opacity:.0' : ''};background:var(--bg)">${hdr({ kicker: 'LEAGUE · DIV 1', cash: '$1.92M' })}<div style="padding:14px 16px">${step === 5 ? `<div class="seg"><div>Matchday</div><div>Cup</div><div class="on">History</div></div><div class="shelf" style="margin-top:12px;background:linear-gradient(180deg,#1A2A4D,#0E1830);border-radius:20px;padding:12px 12px 0;color:#fff;position:relative;overflow:hidden"><div style="font:700 11px var(--font-ui);letter-spacing:.08em;color:var(--gold)">TROPHY ROOM · NEW</div><div style="display:flex;justify-content:space-around;align-items:flex-end;margin-top:10px"><div style="position:relative">${cup('gold', 52)}<span style="position:absolute;top:-4px;right:-10px;background:var(--gold);color:var(--navy);font:800 11px var(--font-ui);padding:3px 5px;border-radius:7px">×2</span><div style="position:absolute;inset:-10px;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.65) 50%,transparent 60%)"></div></div>${cup('silver', 38)}${cup('bronze', 36)}</div><div style="height:12px;margin:4px -12px 0;background:linear-gradient(#3A4C7A,#24345E)"></div></div>` : `<img src="${asset('g-100h-md.jpg')}" style="width:100%;height:520px;object-fit:cover;border-radius:20px">`}</div>${tabs('League')}${step === 4 ? `<div style="position:absolute;left:204px;bottom:66px;z-index:40;width:22px;height:22px;border-radius:50%;background:var(--alert);color:#fff;font:800 12px/22px var(--font-ui);text-align:center;box-shadow:0 0 0 5px rgba(228,72,47,.25)">1</div>` : ''}</div>` : ''}
  ${chrome()}</div>`;
}

function toastFrame(step) {
  const y = [-120, 64, 64, 64, -120][step];
  return `<div class="phone">${hdr({ kicker: 'CLUB GROUNDS · DIV 1', cash: '$2.10M', net: '+$9,120' })}<div style="flex:1;overflow:hidden"><img src="${asset('g-100h-md.jpg')}" style="width:100%;height:100%;object-fit:cover"></div>${tabs('Club')}
  <div style="position:absolute;left:12px;right:12px;top:${y}px;z-index:35;background:var(--chalk);border-radius:20px;box-shadow:var(--shadow-2);padding:12px 14px;display:flex;gap:12px;align-items:center;border:1px solid var(--border)">
    <div style="width:52px;height:52px;border-radius:14px;background:var(--navy);display:grid;place-items:center;color:var(--gold)"><span class="num" style="font-size:28px;${step === 1 ? 'transform:translateY(-6px);opacity:.5' : ''}">${step >= 2 ? '18' : '17'}</span></div>
    <div style="flex:1"><div style="font:700 11px var(--font-ui);letter-spacing:.08em;color:var(--turf)">CLUB RECORD BROKEN</div><div style="font:700 15px/19px var(--font-ui)">Most goals in a season</div><div class="muted">Noé Dupont · was 17 (S88)</div></div>
  </div>
  ${step === 3 ? `<div style="position:absolute;left:12px;right:12px;top:150px;z-index:34;height:5px;border-radius:3px;background:rgba(20,33,61,.15)"><i style="display:block;width:30%;height:100%;background:var(--navy);border-radius:3px"></i></div>` : ''}
  </div>`;
}

const F = (inner, n, title, d, cls = '') => `<div class="fr ${cls}"><div class="box">${inner}</div><div class="t"><span>${n}</span>${title}</div><div class="d">${d}</div></div>`;
const track = (segs) => `<div class="track">${segs.map(([l, w, c, t]) => `<i style="left:${l}px;width:${w}px;background:${c}">${t}</i>`).join('')}</div>`;

const body = `<div class="sheet-page" id="05-motion-storyboard">
  <h1>Animationer og visuelle belønninger · storyboard (PROTOTYPE)</h1>
  <div class="lead">Tre niveauer: <b>1 · kamp</b> (banner 4,8 s, som i dag) · <b>2 · titel/oprykning/rekord</b> (banner eller toast ≤ 7 s, kort konfetti) · <b>3 · æra-øjeblik</b> (fuldskærm, kun få gange i et klubliv). Alt kan springes over; intet låser idle-spillet; ingen reklame før/efter niveau 2–3 (beslutning 19). Tider følger S1-tokens: tap 90 · quick 160 · base 240 · reward 600 ms.</div>

  <div class="sb"><h2>A · Oprykning til Division 1 (niveau 3) <small>samlet ≤ 2,2 s til hvile · tryk hvor som helst = spring til sidste frame (efter 0,6 s)</small></h2>
  <div class="frames">
    ${F(promoFrame(0), '0 ms', 'Slutfløjt', 'Kampbanner som normalt (niveau 1). Haptik: success.')}
    ${F(promoFrame(1), '0–240', 'Kortet glider op', 'Scrim + kort fra bund, base 240 ms ease-out.')}
    ${F(promoFrame(2), '240–840', 'Divisionsmærket vender', '2 → 1, fjeder 600 ms (reward). Tekst toner ind 160 ms.')}
    ${F(promoFrame(3), '840–1500', 'Konfetti-burst', 'Maks. 60 partikler i klubfarver, 900 ms, ét skud.')}
    ${F(promoFrame(4), '1500–2100', 'Tal tæller op', 'Sæsontal count-up 600 ms; konfetti falder ud.')}
    ${F(promoFrame(5), '2200+', 'Hvile', 'Statisk; knapper aktive. Ingen autolukning ved niveau 3.')}
  </div>
  ${track([[0, 110, '#14213D', 'banner'], [209, 60, '#2F5BD3', 'card 240'], [418, 150, '#C99A0E', 'flip 600'], [627, 170, '#7A2E8E', 'confetti 900'], [836, 150, '#1B7A43', 'count 600'], [1045, 208, '#5E6253', 'rest · skippable']])}
  </div>

  <div class="sb"><h2>B · Trofæløft (niveau 2–3) <small>trofæet "flyver" ind i Trophy Room, så belønningen har et sted at bo</small></h2>
  <div class="frames">
    ${F(trophyFrame(0), '0 ms', 'Sæson slut · 1st', 'Guld-banner (i dag 7 s) bliver indgang.')}
    ${F(trophyFrame(1), '0–600', 'Pokalen stiger op', 'Fra bund, fjeder 600 ms + lysglød.')}
    ${F(trophyFrame(2), '600–1500', '"Champions"', 'Titel + linje (160 ms), konfetti 900 ms, haptik.')}
    ${F(trophyFrame(3), '1500–1900', 'Flyver til fanen', 'Skalerer ned mod League-fanen, 400 ms ease-out.')}
    ${F(trophyFrame(4), '1900–2140', 'Fane-prik', 'Prik på League pulserer én gang (240 ms).')}
    ${F(trophyFrame(5), 'ved besøg', 'Trophy Room', 'Nyt trofæ har én glans-sweep (600 ms) første gang.')}
  </div>
  ${track([[0, 110, '#14213D', 'banner'], [209, 150, '#C99A0E', 'rise 600'], [418, 170, '#7A2E8E', 'confetti 900'], [627, 120, '#2F5BD3', 'fly 400'], [836, 80, '#E4482F', 'dot 240'], [1045, 208, '#5E6253', 'sheen 600 on visit']])}
  </div>

  <div class="sb"><h2>C · Milepæl-toast: rekord slået / ring åbnet (niveau 2) <small>blokerer intet; swipe op = luk</small></h2>
  <div class="frames">
    ${F(toastFrame(0), '0 ms', 'Udløser', 'Efter kampbanner er væk – aldrig to på én gang (kø).')}
    ${F(toastFrame(1), '0–240', 'Toast ind fra top', 'base 240 ms; tallet ruller 17 → 18 (160 ms).')}
    ${F(toastFrame(2), '240–3240', 'Hold 3 s', 'Tryk = Club Records. VoiceOver læser titel + linje.')}
    ${F(toastFrame(3), 'tryk & hold', 'Pause', 'Fingeren på toasten stopper nedtællingen.')}
    ${F(toastFrame(4), '+160', 'Ud', 'quick 160 ms; posten ligger i Club History.')}
  </div></div>

  <div class="sb"><h2>D · Reducer bevægelse (iOS-indstilling) <small>samme indhold og rækkefølge; kun fades ≤ 120 ms; ingen skalering, flip, flyvning eller partikler</small></h2>
  <div class="frames">
    ${F(promoFrame(0), '0 ms', 'Slutfløjt', 'Banner toner ind (120 ms).', 'rm')}
    ${F(promoFrame(5).replace(/transform:[^;"]*;?/g, ''), '120 ms', 'Oprykning – slutbillede', 'Direkte til hvile; ingen konfetti, tal vises færdige.', 'rm')}
    ${F(trophyFrame(2).replace(/<svg style="position:absolute;inset:0;z-index:9"[\s\S]*?<\/svg>/, ''), '120 ms', 'Trofæ – statisk', 'Pokal står stille; ingen flyvning; prik på fanen uden puls.', 'rm')}
    ${F(toastFrame(2), '120 ms', 'Toast', 'Fade ind/ud; tal vises som "18" uden rul.', 'rm')}
  </div></div>

  <div class="spec">
    <div><b>Regler</b><br>• Ét belønningsøjeblik ad gangen (kø).<br>• Niveau 3 højst ved: første Div 1, første Div 1-titel, første pokaltitel, The Double, Legends-induktion.<br>• Alt kan springes over efter 0,6 s; ingen tvungen ventetid.<br>• Ingen interstitial i samme session-øjeblik (beslutning 19).</div>
    <div><b>Teknik (estimat)</b><br>Reanimated (findes) til kort/flip/flyvning; konfetti som ét forbagt Lottie- eller sprite-ark (≤ 60 partikler) – ikke fysik. Haptik: expo-haptics success/selection (findes). Lyd: ingen i v1.</div>
    <div><b>Tilgængelighed</b><br>Respekterer <i>Reduce Motion</i> og <i>Prefer cross-fade</i>. Alle øjeblikke annonceres (useAnnounce findes). Knapper ≥ 44 pt. Kontrast ≥ 4,5:1 på navy og guld.</div>
  </div>
</div>`;

writeOut('sheet-motion.html', page(body, css));
