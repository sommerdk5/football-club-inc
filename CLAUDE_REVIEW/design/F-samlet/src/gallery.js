// Owner gallery: galleri/index.html (self-contained, relative paths) + one PNG sheet per area (<= 3 MB).
// Run after render.js: cd F-samlet && nice -n 19 node src/gallery.js
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const P = require('./panels');
const ROOT = path.resolve(__dirname, '..');
const BASE = path.resolve(ROOT, '../00-baseline/screens');
const G = path.join(ROOT, 'galleri');

const RECON = ['sh-02', 'sh-03', 'sh-04', 'sh-05', 'sh-06'];
const AREAS = [
  { id: '01-identitet', t: 'Identitet', intro: 'Samme palet, Inter og navy-header som i dag. Nyt: 12 pt-gulv, 7 tekststørrelser, rettet klubmærke, tal i Big Shoulders, SF Symbols + 10 egne spilglyffer, League-ikon = tabel.',
    before: [['nav-03-club-10h', 'Club-fanen i dag: 18 tekststørrelser, mindst 9 pt; "TBR" ligner overstreget.']],
    after: [['panel-identity', 'Designsystemet samlet: farveroller, typeskala, komponenter, klubmærke, glyffer, én header.', 'wide'], ['home-club-10h', 'Samme skærm med det samlede system.']] },
  { id: '02-hjem-navigation', t: 'Hjem & navigation', intro: 'Én header: Club = identitet + 2 piller (168 pt), alle andre faner én række med kasse, netto/min og kampdagsring (114 pt). History erstatter More. Handlingsdok kun på Club.',
    before: [['nav-01-club-10min', '10 min: handling i headeren øverst.'], ['nav-03-club-10h', '10 t: næste kamp gemt under "Finances".'], ['nav-05-club-1000h', '1000 t.'], ['bz-05-training-10h', 'Training ground: 4,8–5,3 skærme scroll.'], ['nav-10-more-10h', 'More: identitet, milestones, reset.']],
    after: [['home-club-10min', '10 min: kort, ét næste skridt, dok i tommelzonen.'], ['home-club-10h', '10 t: næste kamp på første skærm; kort ≥ 300 pt.'], ['home-club-1000h', '1000 t: Season 999 (ikke 1201); pokal-rækken er illustrativ.'], ['home-business-training-10h', 'Flaskehals øverst, rækker, kompakt header.'], ['home-history-tab-10h', 'History-fanen; indstillinger bag tandhjulet.']] },
  { id: '03-foerstegang', t: 'Førstegangsoplevelse', intro: 'Lær ved at gøre: ét tip ad gangen, 3–4 tip i alt, ingen interstitials i første session (beslutning 19). "Since you left" erstatter Welcome back og offline-noten.',
    before: [['ob-01-found-your-club', 'Found your club i dag.'], ['ob-04-new-club-first-steps', 'FirstSteps som tekstliste.'], ['ob-06-welcome-back', 'Welcome back + offline-note: 2,8 skærme.']],
    after: [['ftue-1-found-club', '44 pt-felter, automatisk kortnavn.'], ['ftue-2-first-tap', 'Første tip peger på dokken.'], ['ftue-3-grounds', '"Dette er din klub."'], ['ftue-4-first-matchday', 'Første sejr som banner (illustrativt).'], ['ftue-5-long-goal', '"The long climb": 26 min ved +$4.45/min.'], ['home-since-you-left', 'Since you left: $51.23 × 120 = $6148, ét tal, én knap.']] },
  { id: '04-trup-ungdom', t: 'Trup & ungdom', intro: 'Ét rækkedesign (S3) med S2\'s sammenklappede hold og S1\'s niveau-disk. Rækken: navn, niveau, position, alder, ★ og én status; løn er flyttet til kortet. Sell er en neutral knap.',
    before: [['sq-02-children-10h', 'Children 10 t: 14,8 skærme scroll.'], ['sq-14-senior-1000h', 'Senior 1000 t: 0 spillere på første skærm; "950 apps" tæller alle afdelinger.'], ['sq-15-academy-60teams', 'Academy 15 hold: 49,2 skærme.']],
    after: [['squad-children-10h', 'Ét hold åbent ad gangen; ★ skjult til Youth (spørgsmål 9).'], ['squad-senior-1000h', 'Trupkort GK/DEF/MID/FWD, ét tip, spillere synlige.'], ['squad-academy-60teams', '"Needs you" øverst, holdrækker.'], ['a11y-dynamic-type-senior', 'Dynamic Type xxxLarge: rækker vokser, header loftet ved 1,3×.']] },
  { id: '05-spillerkort-karriere', t: 'Spillerkort & karriere', intro: 'Ét kort (S3\'s ark) med alder, ★, karrierefase, rejse C→Y→T→A→S og hæder. Seniorkampe ≤ 12 × seniorsæsoner. Ingen "Captain". Talent-begivenheden er en rolig "Academy news".',
    before: [['sq-07-player-card-10h', 'Kortet i dag: navn, land, Lv og 3 knapper; ingen alder eller karriere.']],
    after: [['card-youth-10h', 'Wesley de Souza, Youth: rejse 40·23 / 7·2 (rigtige tal).'], ['card-prime-1000h', 'António Santos, 30: 12 seniorsæsoner, 131 kampe.'], ['card-farewell-1000h', 'Paul Schneider, 36: 18 sæsoner, 204 kampe (ikke 950).'], ['squad-talent-news', 'Talent som nyhed: ingen stråler, konfetti eller odds.']] },
  { id: '06-overgang-transfer', t: 'Overgangsgruppe & transfers', intro: 'Salg på 2 tryk med konsekvenser og Undo 5 s. Overgangsgruppe 6 × 6 med ur pr. række, vist som ét ur når fristen er ens. Auto-salg står i Club History.',
    before: [['sq-08-sell-confirm', 'Salg i dag: window.confirm/Alert uden konsekvenser.'], ['sq-06-senior-10h', 'Ingen overgangsgruppe i 1.2.0.']],
    after: [['transfer-sell-confirm', 'Pris, trup, løn og hvem der overtager.'], ['transfer-sell-undo', 'Undo i 5 s.'], ['transfer-transition-group', '4/6 · fælles ur + én række med eget ur.'], ['history-season-archive', 'Auto-salg logget med årsag og pris.']] },
  { id: '07-stadion', t: 'Stadion', intro: 'Ét Stadium-design: S4 øverst (kunst, næste ring, højst 2 problemer), S2\'s rækker nedenunder. Kunsten er vist uomfarvet (mærket). Ring-pris er illustrativ; ringe er bag funktionsflag.',
    before: [['bz-01-stadium-10min', '10 min: grå knap, intet billede.'], ['bz-02-stadium-10h', '10 t: 556/580.'], ['bz-03-stadium-1000h', '1000 t: 4 advarsler, 7.960 pladser.']],
    after: [['stadium-10min', 'Fremtidigt stadion + vejen til $150.'], ['stadium-10h', '580 pladser, næste mål, ingen problemer.'], ['stadium-1000h', 'Ring 1: ≈ 4 t spil ved +$2071/min (defineret).'], ['stadium-ring-open', 'Niveau 2-belønning: Ring 1 åbnet.']] },
  { id: '08-kamp-pokal', t: 'Kamp & pokal', intro: 'League = Matchday | Cup. Banneret ligger over dokkens overkant (≤ 72 pt). Målscorere uden minutter. Op-/playoff-linjer efter beslutning 12. Pokalnavnet er en pladsholder.',
    before: [['nav-08-matchday-banner', 'Banner i dag: score-boks + tekst.'], ['lg-03-hub-10h', 'Matchday-hub 10 t.'], ['lg-10-senior-table-10h', 'Tabellen på holdsiden.']],
    after: [['match-banner-club-10h', 'Banner v2: scorere, ▲ tabelplads.'], ['match-table-moment-10h', 'Tabeløjeblik: 1. op, 2. playoff.'], ['match-hub-1000h', 'Hub 1000 t: 44 % mod Stonehill (rigtigt).'], ['cup-draw-10h', 'Båndet lodtrækning, 31 % vist.'], ['cup-giant-killing', 'Giant killing gemt i historikken.']] },
  { id: '09-club-history', t: 'Club History', intro: 'History-fanen er klubbens museum. Tomme tilstande for nye klubber; totaler fra baseline (1.189 titler = 94 senior + 1.095 ungdom, intet dobbelttalt). Legends XI er en hylde, ikke en opstilling.',
    before: [['lg-08-trophies-10h', 'Trophies 10 t: 4,5 skærme.'], ['lg-09-trophies-1000h', 'Trophies 1000 t: 1.189 ens kasser.'], ['nav-11-more-1000h', 'Milestones under More.']],
    after: [['history-hub-new-club', 'Ny klub: tomme hylder giver et mål.'], ['history-hub-1000h', '999 sæsoner i 4 kapitler.'], ['history-trophy-room-1000h', 'Senior: 10 + 47 + 20 + 7 + 10 = 94.'], ['history-hall-of-legends', 'Plaketvæg + Legends XI-hylde.'], ['history-records-1000h', 'Rekorder med "record watch".'], ['history-former-players', 'Alle der forlader klubben huskes.'], ['history-farewell-card', 'Afskedskort: tak-tone, ingen styrketal.'], ['history-induct', 'Ejeren optager; kun sande indskrifter.']] },
  { id: '10-beloenning-bevaegelse', t: 'Belønninger & bevægelse', intro: 'Tre niveauer, én ad gangen. Trofæet flyver til History-fanen. Reducer bevægelse: fades ≤ 120 ms, ingen konfetti eller skalering.',
    before: [['nav-08-matchday-banner', 'I dag: oprykning = samme banner i guld.']],
    after: [['panel-motion', 'Regler og tider for de tre niveauer.', 'wide'], ['match-promotion-banner', 'Niveau 2: oprykning; prik på History.'], ['match-era-div1', 'Niveau 3: æra, kan springes over efter 0,6 s.'], ['match-era-div1-reduce-motion', 'Samme med Reducer bevægelse.']] },
  { id: '11-butik', t: 'Butik', intro: 'Kun præsentation: samme 5 pakker + Remove ads, samme navne, priser og Review-trin. Beløb i dag og "min" pr. pakke, pris på knappen, "Not now" lige så stor. Priser er pladsholdere.',
    before: [['sh-02-shop-ios-sandbox', 'Butik i dag (REKONSTRUERET iOS-sandbox).'], ['sh-03-shop-ios-confirm-cash', 'Bekræft (REKONSTRUERET).'], ['sh-05-shop-ios-ad-free', 'Ad-free ejet (REKONSTRUERET).']],
    after: [['shop-10h', '$91.83 × 12/30/70/150/340 min.'], ['shop-review', '"You get exactly 2,755".'], ['shop-ad-free-owned', 'Tydelig ejet-tilstand.']] },
];

const KEEP = ['Paletten Floodlit Saturday, Inter som UI-skrift, navy-header med mærke til venstre og kasse til højre.', 'Chunky pilleknapper med farvet bundkant; kridtkort med 3 pt bundkant.', 'Isometrisk grounds-kunst som Club-fanens helt; tryk på en bygning for at opgradere.', 'Kampdagsrytmen (hvert 5. aktive minut), bannerets placering og timing (4,8/7 s), ikke-blokerende, tryk → detaljer.', 'Fem faner, Matchday-hubben, afdelingssegmenterne i Squad og Department/Team view.', 'Win chance i % med forklaringen "from both sides\' strength. The best players play automatically" (også i pokalen).', 'Automatisk startopstilling: ingen taktik, intet attributgitter.', 'Butikkens produkter, navne, priser, "Optional", Review-trinnet og den ærlige tekst ("never a shortcut to success").', 'Offline-loftet på 2 timer og "equally for every club" (flyttet til "Since you left").', 'FirstSteps-indholdet (5 trin) og tonen "The long climb".'];
const DECIDE = [['Club History som 5. fane i stedet for More (indstillinger bag tandhjul)?', 'Ja, fane. Prototyperne er bygget sådan.'], ['Big Shoulders til tal og wordmark, eller kun Inter?', 'Big Shoulders (OFL), kun til tal.'], ['App-ikon: retning A, B eller det nuværende?', 'A – men vurdér på en rigtig iPhone-hjemmeskærm ved 60 pt før det endelige valg.'], ['Talent-farven fra rød til hindbær?', 'Ja. Rød betyder så kun tab/advarsel.'], ['Grounds-kortet som vindue på Club-fanen (≥ 300 pt) med fuldskærm ved tryk?', 'Ja, 300 pt (vist sådan).'], ['Butik: "min of income" ved hver pakke? (afslører at Club Investment giver færrest min/$)', 'Ja – ærligt. Skævheden sendes til den økonomiske simulering.'], ['Pokalens navn, og skal sejrschancen vises?', 'Vis sejrschancen. Vælg et eget navn uden varemærke ("Floodlight Cup" er kun pladsholder).'], ['Talent-begivenhed: hvor ofte?', 'Højst én gang pr. klubår og kun ved første 5★ / ny "highest since…"; ellers banner. Ingen konfetti/stråler.'], ['Vis ★-potentiale allerede i Children (5–8 år)?', 'Nej – "?" indtil Youth (vist sådan).'], ['Ring-sprites før lanceringen eller kun badge + tal?', 'Badge + tal ved lanceringen; sprites senere.']];

const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;background:#1E2330;color:#EEF1E2;-webkit-font-smoothing:antialiased}
.wrap{max-width:1500px;margin:0 auto;padding:28px 24px 60px}h1{font-size:30px;font-weight:800}h2{font-size:24px;font-weight:800;margin:0 0 4px}
.warn{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 18px}.warn span{background:#B3261E;color:#fff;border-radius:8px;padding:4px 10px;font-size:13px;font-weight:700}.warn span.y{background:#F4C430;color:#14213D}
.area{background:#262C3B;border-radius:20px;padding:20px;margin:18px 0}.intro{font-size:15px;line-height:21px;color:#C9CEDA;max-width:1100px;margin-bottom:12px}
.lab{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.08em;border-radius:6px;padding:3px 8px;margin:8px 0}.lab.b{background:#5E6253;color:#fff}.lab.a{background:#1B7A43;color:#fff}
.row{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}.ph{width:250px}.ph img{width:250px;border-radius:22px;display:block;border:1px solid #3A4260}.ph.wide{width:1040px;max-width:100%}.ph.wide img{width:100%;border-radius:12px}
.sep{width:3px;align-self:stretch;background:#1B7A43;border-radius:2px;margin:0 4px}
.cap{font-size:13px;line-height:17px;color:#DCE1EC;margin-top:6px}.cap b{color:#fff}.recon{color:#FFA594;font-weight:700}
.toc a{color:#F4C430;margin-right:12px;font-size:14px;line-height:24px;text-decoration:none}
.list li{font-size:15px;line-height:22px;margin:4px 0 4px 18px;color:#DCE1EC}.q{background:#1E2330;border-radius:12px;padding:10px 14px;margin:8px 0}.q b{display:block;font-size:15px}.q span{font-size:14px;color:#9BE5AE}
.cols{display:flex;gap:16px;align-items:flex-start}.cols>div{flex:1;min-width:0}
.sheet .wrap{max-width:none;width:1360px;padding:24px}`;
const WARN = `<div class="warn"><span>PROTOTYPE – ikke testet på iPhone</span><span class="y">Illustrative data er mærket på skærmen</span><span class="y">Priser er pladsholdere</span><span class="y">Butik "før" er delvist rekonstrueret</span></div>`;

const img = (kind, id) => `img/${kind}/${id}.png`;
function areaHTML(a) {
  const ph = (kind, [id, cap, wide]) => `<div class="ph${wide ? ' wide' : ''}"><div class="lab ${kind === 'before' ? 'b' : 'a'}">${kind === 'before' ? 'FØR · RC 1.2.0' : 'EFTER · prototype'}</div><img src="${img(kind, id)}" alt="${id}"><div class="cap"><b>${id}</b>${RECON.some(r => id.startsWith(r)) ? ' <span class="recon">REKONSTRUERET</span>' : ''}<br>${cap}</div></div>`;
  const phones = a.after.filter(x => !x[2]), wides = a.after.filter(x => x[2]);
  return `<section class="area" id="${a.id}"><h2>${a.t}</h2><div class="intro">${a.intro}</div>
  <div class="row">${a.before.map(x => ph('before', x)).join('')}<div class="sep"></div>${phones.map(x => ph('after', x)).join('')}</div>
  ${wides.length ? `<div class="row" style="margin-top:14px">${wides.map(x => ph('after', x)).join('')}</div>` : ''}</section>`;
}
const keepHTML = () => `<section class="area" id="12-behold"><h2>Behold som i dag</h2><ul class="list">${KEEP.map(k => `<li>${k}</li>`).join('')}</ul></section>`;
const decideHTML = () => `<section class="area" id="13-beslutninger"><h2>Beslutninger til ejeren (anbefaling i grønt)</h2>${DECIDE.map(([q, r], i) => `<div class="q"><b>${i + 1}. ${q}</b><span>Anbefaling: ${r}</span></div>`).join('')}
  <div class="intro" style="margin-top:10px">Besluttet af kritikeren (ikke til afstemning): 12 pt-gulv · pilleknapper bevares · S2's kompakte header · dok kun på Club · Legends XI som væg/hylde · ingen målminutter. Ingen interstitials i første session er allerede godkendt (beslutning 19).</div></section>`;

function doc(body, { sheet = false, title = '' } = {}) {
  return `<!doctype html><html lang="da"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title || 'Football Club Inc. · samlet design · før/efter'}</title><style>${CSS}</style></head><body class="${sheet ? 'sheet' : ''}"><div class="wrap">${body}</div></body></html>`;
}

(async () => {
  for (const d of ['img/before', 'img/after']) fs.mkdirSync(path.join(G, d), { recursive: true });
  const browser = await chromium.launch();
  // 1) wide panels
  for (const [id, fn] of [['panel-identity', P.identity], ['panel-motion', P.motion]]) {
    const f = path.join(ROOT, 'proto', id + '.html'); fs.writeFileSync(f, fn());
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    await p.goto('file://' + f); await p.evaluate(() => document.fonts.ready);
    await (await p.$('.pn')).screenshot({ path: path.join(ROOT, 'png', id + '.png') }); await ctx.close();
  }
  // 2) gallery images: downscale + quantize (Pillow)
  const jobs = [];
  for (const a of AREAS) {
    for (const [id] of a.before) jobs.push([path.join(BASE, id + '.png'), path.join(G, img('before', id)), 500]);
    for (const [id, , wide] of a.after) jobs.push([path.join(ROOT, 'png', id + '.png'), path.join(G, img('after', id)), wide ? 2080 : 500]);
  }
  fs.writeFileSync('/tmp/claude-0/crops/jobs.json', JSON.stringify(jobs));
  execFileSync('python3', ['-c', `import json
from PIL import Image
for s,d,w in json.load(open('/tmp/claude-0/crops/jobs.json')):
  im=Image.open(s).convert('RGB'); h=round(im.height*w/im.width); im=im.resize((w,h),Image.LANCZOS)
  im.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).save(d,optimize=True)`]);
  // 3) index.html
  const toc = `<div class="toc">${AREAS.map(a => `<a href="#${a.id}">${a.t}</a>`).join('')}<a href="#12-behold">Behold</a><a href="#13-beslutninger">Beslutninger</a></div>`;
  fs.writeFileSync(path.join(G, 'index.html'), doc(`<h1>Football Club Inc. · ét samlet design (fase 3)</h1>${WARN}
  <div class="intro">Grå mærke = FØR (rigtige renders af RC 1.2.0), grønt mærke = EFTER. Før = rigtige renders af RC 1.2.0 (00-baseline). Efter = samlet prototype (F-samlet), samme header, fanebar, komponenter, typeskala og data pr. spiltilstand (10 min / 10 t / 100 t / 1000 t). PNG-ark til telefonen ligger i samme mappe (01-…13-…png).</div>${toc}
  ${AREAS.map(areaHTML).join('')}${keepHTML()}${decideHTML()}`));
  // 4) PNG sheets mirroring the page
  const sheets = [...AREAS.map(a => [a.id, areaHTML(a)]), ['12-behold-og-beslutninger', keepHTML() + decideHTML()]];
  for (const [id, html] of sheets) {
    const f = path.join(G, `_sheet-${id}.html`);
    fs.writeFileSync(f, doc(`<h1 style="font-size:22px">Football Club Inc. · samlet design · før/efter</h1>${WARN}${html}`, { sheet: true }));
    const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    await p.goto('file://' + f); await p.waitForLoadState('load');
    const out = path.join(G, id + '.png');
    await p.screenshot({ path: out, fullPage: true }); await ctx.close(); fs.unlinkSync(f);
    execFileSync('python3', ['-c', `from PIL import Image
import os
p='${out}'; im=Image.open(p).convert('RGB')
im.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).save(p,optimize=True)
s=os.path.getsize(p)
if s>3e6:
  im=im.resize((im.width*3//4,im.height*3//4),Image.LANCZOS); im.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).save(p,optimize=True)
print(p.split('/')[-1], im.size, round(os.path.getsize(p)/1e6,2),'MB')`], { stdio: 'inherit' });
  }
  await browser.close();
})();
