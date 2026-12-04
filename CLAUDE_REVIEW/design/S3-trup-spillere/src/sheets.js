// Before/after + NEW sheets. Before = real RC 1.2.0 baseline renders (00-baseline/screens). After = S3 prototypes.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const BASE = path.resolve(ROOT, '../00-baseline/screens');
const OLD = '/home/user/fci-nextgen/CLAUDE_REVIEW/next-gen/plan/prototypes/alder';
const S = (f) => 'file://' + path.join(ROOT, 'screens', f + '.png');
const Bf = (f) => 'file://' + path.join(BASE, f + '.png');

const col = (kind, src, cap, w = 390) => {
  const tag = { before: ['FØR · RC 1.2.0 · rigtig render', '#B3261E'], after: ['EFTER · prototype', '#1B7A43'], new: ['NY · prototype', '#5B3FA8'], old: ['TIDLIGERE PROTOTYPE (forældet)', '#7A5A00'] }[kind];
  return `<div style="width:${w}px;flex:none"><div style="font:800 13px Inter;letter-spacing:1px;color:${tag[1]};margin-bottom:8px">${tag[0]}</div>
  <img src="${src}" style="width:${w}px;border-radius:22px;box-shadow:0 6px 18px rgba(0,0,0,.25);display:block">
  <div style="font:500 14px/1.45 Inter;color:#2b2f3a;margin-top:10px">${cap}</div></div>`;
};

function sheet(title, sub, cols, notes) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Inter;font-weight:500;src:url(file:///home/user/fci-design/node_modules/.pnpm/@expo-google-fonts+inter@0.4.2/node_modules/@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf)}
@font-face{font-family:Inter;font-weight:800;src:url(file:///home/user/fci-design/node_modules/.pnpm/@expo-google-fonts+inter@0.4.2/node_modules/@expo-google-fonts/inter/800ExtraBold/Inter_800ExtraBold.ttf)}
body{margin:0;background:#EEF1E2;font-family:Inter} b{font-weight:800}</style></head><body>
<div id="s" style="display:inline-block;padding:28px 32px 30px">
<div style="font:800 26px Inter;color:#14213D">${title}</div><div style="font:500 15px Inter;color:#5E6253;margin:4px 0 20px">${sub}</div>
<div style="display:flex;gap:28px;align-items:flex-start">${cols.join('')}</div>
${notes ? `<div style="margin-top:18px;font:500 14px/1.5 Inter;color:#14213D;max-width:${cols.length * 418}px">${notes}</div>` : ''}
<div style="margin-top:14px;font:500 12px Inter;color:#5E6253">S3 · Football Club Inc. · Alle "efter"/"ny" er HTML-prototyper (Playwright, Chromium, 390×844 pt) – ikke testet på iPhone. Tal er pladsholdere.</div></div></body></html>`;
}

const SHEETS = [
  ['01-foer-efter-senior-1000h', 'Senior-truppen ved ~1000 t', 'Samme klub (late-1000h), samme 25 spillere. Header urørt (S2\'s ansvar).', [
    col('before', Bf('sq-14-senior-1000h'), '<b>0 spillere</b> på første skærm. Upgrade-kort, Seg og 6 tekstlinjer før listen. Salg = 3 tryk + scroll. Indhold 5,1 skærme.'),
    col('after', S('a01-senior-1000h'), '<b>3–4 spillere</b> på første skærm. Trupkort med 25 pladser, linjestyrke og én anbefaling; overgangsgruppe synlig. Alder, potentiale ★, løn og fast salgspris i rækken. Indhold <b>3,2 skærme</b>.'),
    col('after', S('full/a01-senior-1000h-full'), 'Fuld længde: XI (vælges automatisk) + resten; "Development" (træn alle, x1/x5/x10/Max) flyttet under listen.', 300),
  ]],
  ['02-foer-efter-children-10h', 'Mange spillere: Children ved ~10 t (79 spillere, 8 hold)', 'Én lang liste → "Needs you" + sammenklappede hold.', [
    col('before', Bf('sq-02-children-10h'), 'Ligakortet viser hver af 8 hold som stort kort; derefter 79 rækker. Indhold <b>14,8 skærme</b>.'),
    col('after', S('a02-children-10h'), 'Hold som kompakt strip. "Needs you" viser kun dem, der kræver handling (klar, aldersgrænse). Hold åbnes ved tryk. Indhold <b>2,7 skærme</b> med ét hold åbent.'),
    col('after', S('full/a02-children-10h-full'), 'Fuld længde med hold A åbent; de 7 andre hold er én række hver (division, placering, form, klar-tal).', 300),
  ]],
  ['03-foer-efter-academy-60hold', 'Ekstrem klub: Academy med 15 hold / 300 spillere (teams-60)', 'Fra 49 skærme til ~2,5.', [
    col('before', Bf('sq-15-academy-60teams'), 'Alle 15 hold og 300 spillere i én kolonne. Indhold <b>49,2 skærme</b> (50,4 med Development League).'),
    col('after', S('a03-academy-60teams'), 'Opsummering af hold (1st / 2nd–3rd / 4th+ / Dev). "Ready for Senior" med positions-bevidst forslag. Indhold <b>2,5 skærme</b>; alle spillere er stadig ét tryk væk.'),
    col('after', S('full/a03-academy-60teams-full'), 'Fuld længde: 15 holdrækker à 50 pt + Development League som én række.', 300),
  ]],
  ['04-foer-efter-spillerkort', 'Spillerkortet: ungt talent, senior i sin bedste alder, veteran i Farewell Season', 'Ark nederst fra (åbner ved rækken, ikke over listen). Ingen attributgitter.', [
    col('before', Bf('sq-07-player-card-10h'), 'Kort renderes over listen (uden for skærmen ved spiller nr. 20). Navn, land, Lv, 3 knapper og karriere som tekst. Ingen alder, position, potentiale, værdi eller hæder.'),
    col('after', S('b01-card-youth-prospect'), '<b>Ungt talent (14, Talent):</b> aldersbånd, næste skridt, forventet seniordebut, rejse C→S med tomme fremtidstrin, "bedste siden Schneider".'),
    col('after', S('b02-card-prime-senior'), '<b>Senior i bedste alder (30):</b> karrierefase 19–40, forventet kurve (individuel), værdi, rejse med kampe·mål pr. afdeling, hæder som medaljer.'),
    col('after', S('b03-card-veteran-farewell'), '<b>Veteran (36) i Farewell Season:</b> kampe tilbage, sidste kamp, klubrekord, One-club legend-kvalifikation; salg nedtonet. Samme kort genbruges i Club History (S4).'),
  ]],
  ['05-foer-efter-salg-og-oprykning', 'Salg (2 tryk), fortryd, massesalg og positions-bevidst oprykning', 'Før: native Alert uden konsekvenser (kan ikke fotograferes på web; teksten er registreret).', [
    col('before', Bf('sq-08-sell-confirm'), 'Tryk række → kort over listen → "Release" → Alert: <i>"Release Wesley de Souza? The player leaves your club for good. No transfer fee is paid."</i> 3 tryk + scroll; intet om trup, løn eller styrke.'),
    col('after', S('e01-sell-confirm'), '<b>Tryk 2 af 2</b>: fast pris, kontant/trup/løn før→efter, hvem der overtager pladsen (også fra overgangsgruppen).'),
    col('after', S('e02-after-sale-undo'), 'Efter salg: alt opdateres straks, toast med <b>Undo 5 s</b> (vender kontant, plads og oprykning).'),
    col('new', S('e03-bulk-sell'), '<b>Massesalg</b>: hurtigvalg vælger kun; footer viser sum og konsekvenser; én bekræftelse.'),
    col('new', S('e04-promote-suggest'), '<b>Oprykningsforslag</b> efter niveau + potentiale + manglende position, med grund pr. spiller; brugeren kan ændre.'),
  ]],
  ['06-ny-stort-talent', 'NY: Når et stort talent dukker op i akademiet', 'Beslutning 31: "skal føles som en særlig begivenhed". Ingen før-version findes.', [
    col('new', S('c01-talent-event'), 'Fuldskærm én gang pr. 5★-ankomst: spotlight, samlekort, hvorfor han betyder noget (GK = tyndeste linje), hvem der fandt ham. Ingen odds, intet køb, ingen reklame; statisk ved Reduce Motion.'),
    col('after', S('b01-card-youth-prospect'), 'Bagefter lever begivenheden videre som medaljen "Rare talent" og linjen "highest potential since …" på spillerkortet.'),
  ]],
  ['07-ny-overgangsgruppe', 'NY: Overgangsgruppen – 6 pladser × 6 kampdage (retter prototype 07)', 'Beslutning 30/34: hvem, tid tilbage, salgsværdi og hvad der sker ved passivitet; ingen forsvinder ubemærket.', [
    col('old', 'file://' + OLD + '/07-overgangsgruppe.png', 'Gammel 07: 1/3 pladser, 9 MD, auto-salg til 75 %. <b>Forældet</b> efter beslutning 30/34.'),
    col('new', S('d01-transition-group'), '<b>6 pladser × 6 kampdage</b>; ét fælles ur (alle kommer ind ved sæsonslut); rækkefølge for ledig seniorplads; pris nu = auto-salgspris (fair værdi); "If you do nothing" på hver række.'),
    col('new', S('d02-transition-full'), '<b>Fuld gruppe</b>: 9 bliver 19 på én gang → 2 til Senior, 6 venter, 1 uden plads med 3 tydelige valg og standardudfald.'),
    col('new', S('d03-auto-sold-log'), '<b>Auto-salg i historikken</b>: eget mærke, årsag, pris og spillerens rejse. Rammen er S4\'s Club History.'),
  ]],
  ['08-ny-saesonafslutning-generationer', 'NY: Sæsonafslutning – generationsoverblik', 'Én skærm, fejring først: debutanter, afsked, aldersfordeling, ingen forsvundne spillere.', [
    col('new', S('f01-season-end-generations'), 'Første skærm: årgangen der debuterer, flow pr. afdeling, afsked med legenden (Induct = ejerens valg).'),
    col('new', S('full/f01-season-end-generations-full'), 'Fuld længde: aldersfordeling i Senior og næste års sandsynlige farvel, overgang/auto-salg, penge næste sæson. Kun én knap: Start Season 45.', 390),
    col('old', 'file://' + OLD + '/08-saesonafslutning.png', 'Tidligere prototype 08 (reference). Ny version: generationsfokus, overgangsgruppe 6×6, aldersfordeling, S1-tokens.'),
  ]],
];

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [name, title, sub, cols, notes] of SHEETS) {
      const f = path.join(__dirname, 'html', 'sheet-' + name + '.html');
      fs.writeFileSync(f, sheet(title, sub, cols, notes));
      const pg = await browser.newPage({ viewport: { width: 2400, height: 1200 }, deviceScaleFactor: 1.5 });
      await pg.goto('file://' + f);
      await pg.waitForLoadState('networkidle');
      const out = path.join(ROOT, name + '.png');
      await pg.locator('#s').screenshot({ path: out });
      await pg.close();
      console.log(name, (fs.statSync(out).size / 1e6).toFixed(2) + ' MB');
    }
  } finally { await browser.close(); }
})();
