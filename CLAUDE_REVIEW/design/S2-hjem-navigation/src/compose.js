// Compose before/after sheets, scroll comparisons, storyboard, evolution strip and nav map.
// Run after render.js: nice -n 19 node src/compose.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const BASE = path.resolve(ROOT, '../00-baseline');
const inv = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(BASE, 'inventory.json'))).map(x => [x.id, x]));
const met = JSON.parse(fs.readFileSync(path.join(ROOT, 'metrics.json')));
const f = (p) => 'file://' + p;
const nf = (n) => String(n).replace('.', ',');

const CSS = `*{margin:0;padding:0;box-sizing:border-box}body{background:#1c2029;color:#EDEFF4;font-family:Inter,sans-serif;padding:0}body>div{padding:36px;background:#1c2029}
h1{font-size:30px;font-weight:800}h2{font-size:20px;font-weight:700;margin-bottom:8px}.sub{color:#A8AEBD;font-size:16px;margin-top:6px}
.k{font-size:14px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase}.before{color:#FF9A85}.after{color:#9BE5AE}
.ph{border-radius:28px;overflow:hidden;box-shadow:0 10px 40px #0008;display:block}
ul{margin:10px 0 0 20px;font-size:16px;line-height:24px;color:#D5D9E3}li{margin-bottom:4px}
.m{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}.m span{background:#2b3140;border-radius:10px;padding:6px 10px;font-size:15px}.m b{color:#fff}
.note{color:#8D93A3;font-size:13px;margin-top:18px}`;

async function shot(browser, html, out, w, scale = 1) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 400 }, deviceScaleFactor: scale });
  const p = await ctx.newPage();
  const tmp = path.join(ROOT, 'proto', '_compose.html');
  fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`);
  await p.goto(f(tmp)); await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(150);
  await p.locator('body > div').first().screenshot({ path: out });
  await ctx.close();
  const kb = Math.round(fs.statSync(out).size / 1024); console.log(path.relative(ROOT, out), kb + ' KB');
}

const PAIRS = [
  ['club-10min', 'nav-01-club-10min', 'Club-fanen · 10 min', ['Quick-chips flyttet fra HUD (y≈190) til handlingsdok over fanebjælken (tommelzonen)', 'Offline-note og "Senior league locked" samlet i ét Club guide-kort med næste skridt og tid til råd', 'Kortet er et vindue (236 pt) med udvid-knap; scroller ikke længere siden væk under fingeren']],
  ['club-10h', 'nav-03-club-10h', 'Club-fanen · 10 t', ['HUD: to 44 pt piller (indtægt, kampdag) i stedet for 30 pt; quick-chips → dok', 'Næste kamp synlig på første skærm (før: skjult under "Finances and matchday")', 'Sæsonmål og Club History får fast plads under kortet']],
  ['club-1000h', 'nav-05-club-1000h', 'Club-fanen · 1000 t', ['Samme skelet som ved 10 min: kun indholdet i kortene vokser', 'Pokal vises som række i "næste kamp"-kortet, ikke som ny fane (illustrativt: findes ikke i 1.2.0)', '"Promote 174" bliver primær handling (guld = gratis)']],
  ['club-since-you-left', 'ob-06-welcome-back', '"Since you left" · 3 t væk', ['Ét tal først (+$6148), tre nøgletal, én knap', 'Den permanente offline-note forsvinder fra forsiden og står kun her', 'Teknisk tekst (serverur, 2-timers-loft) samlet i én linje + "details"']],
  ['business-training-10h', 'bz-05-training-10h', 'Business › Training ground · 10 t', ['Flaskehalsen øverst: de 3 begrænsende ressourcer med køb direkte i kortet', 'Faciliteter som rækker (64 pt) i stedet for kort à ~170 pt; "Let one go" flyttet til rækkens detaljeark', 'Kontorer foldet sammen til "næste kontor" + "All offices ›"']],
  ['business-stadium-10h', 'bz-02-stadium-10h', 'Business › Stadium · 10 t', ['Lagerlisten (8 varer × 3 knapper) foldet sammen bag "Manage stock"; mangler vises som mærker', 'Service og indtægtskilder som rækker; tribuner som kompakt 2×2', 'Kompakt HUD på alle andre faner end Club: +110 pt indhold']],
  ['squad-children-10h', 'sq-02-children-10h', 'Squad › Children · 10 t (79 spillere)', ['Hold-rækker, ét hold åbent ad gangen (accordion) i stedet for én lang liste', 'Træn/opgraderingsmængde samlet i afdelingskortet', 'Spillerrækker 52 pt; detaljer ved tryk (spillerkort: S3)']],
  ['squad-academy-60teams', 'sq-15-academy-60teams', 'Squad › Academy · 60-holds-klub', ['300 spillere → 3 ligahold + 12 udviklingshold som rækker', 'Ét hold åbnes ad gangen: 1,4 skærme lukket, 3,1 med ét hold åbent (før 49,2)', 'Ladder playoff som én række (detaljer i League)']],
  ['history-tab-10h', 'nav-10-more-10h', 'More → History-fanen · 10 t', ['5. fane bliver Club History (Trophy Room, Legends, Records, Season Archive, Former Players)', 'Milestones flytter med; identitet og indstillinger nederst + tandhjul', 'Indholdet i sektionerne designes af S4; her kun indgang og hierarki']],
  ['ob1-found-your-club', 'ob-01-found-your-club', 'Found your club', ['Alle trykflader ≥ 44 pt (før: 20/27 under 44, farvefelter 30×30)', 'Kortnavn udfyldes automatisk; skjult felt frigør plads', '"Skip" omdøbt til "use a ready-made club" så det er tydeligt hvad der sker']],
];

function metricsHTML(m, side) {
  return `<div class="m"><span>Scroll: <b>${nf(m.screens)}</b> skærme</span><span>Mindste tekst: <b>${nf(m.minFont)} pt</b></span><span>Trykflader &lt; 44 pt: <b>${m.small}/${m.total}</b></span></div>`;
}

async function compares(browser) {
  for (const [after, before, title, notes] of PAIRS) {
    const b = inv[before]; const a = met[after];
    const grp = after.startsWith('ob') ? 'onboarding' : 'after';
    const html = `<div style="width:1340px"><h1>${title}</h1><div class="sub">Før: rigtig web-render af 1.2.0 RC (<code>${before}</code>) · Efter: HTML-prototype, 390×844 pt. Ikke testet på iPhone.</div>
    <div style="display:flex;gap:40px;margin-top:24px">
      <div style="width:600px"><div class="k before">Før · 1.2.0</div><img class="ph" style="width:600px;margin-top:10px" src="${f(path.join(BASE, 'screens', before + '.png'))}">${metricsHTML({ screens: b.screens, minFont: b.minFont, small: b.smallTargets, total: b.tapTargets })}</div>
      <div style="width:600px"><div class="k after">Efter · prototype</div><img class="ph" style="width:600px;margin-top:10px" src="${f(path.join(ROOT, 'png', grp, after + '.png'))}">${metricsHTML({ screens: a.screens, minFont: a.minFont, small: a.smallTargets, total: a.targets })}</div>
    </div><ul>${notes.map(n => `<li>${n}</li>`).join('')}</ul>
    <div class="note">Målinger: "før" fra 00-baseline/inventory.json (synlig DOM-boks, uden hitSlop). "Efter" målt i prototypen på samme måde (knapper, rækker, piller, segmenter; fanebjælken er native og ikke talt med). Scroll = indholdshøjde / synlig højde af scroll-området.</div></div>`;
    await shot(browser, html, path.join(ROOT, 'png', 'compare', `${after}.png`), 1412);
  }
}

// Scroll comparison: content cut into columns of 4 phone screens (4 × 844 pt), same scale for before and after.
const COLH = 844 * 4;
function columns(img, height, s, label, cls, truncatedTo) {
  const n = Math.ceil(height / COLH); let out = '';
  for (let i = 0; i < n; i++) {
    const top = i * COLH; const h = Math.min(COLH, height - top);
    const missing = truncatedTo && top >= truncatedTo;
    const partial = truncatedTo && top < truncatedTo && top + h > truncatedTo ? truncatedTo - top : null;
    let lines = ''; for (let y = 844 - (top % 844); y < h; y += 844) lines += `<div style="position:absolute;left:-4px;right:-4px;top:${y * s}px;border-top:2px dashed #FF9A85"></div>`;
    out += `<div style="position:relative;width:${390 * s}px;height:${h * s}px;background:#3a2a2a;flex:none">
      ${missing ? '' : `<div style="position:absolute;inset:0;overflow:hidden;height:${(partial ?? h) * s}px"><img src="${f(img)}" style="width:${390 * s}px;position:absolute;top:${-top * s}px"></div>`}
      ${missing || partial ? `<div style="position:absolute;left:0;right:0;top:${(partial ?? 0) * s}px;bottom:0;background:repeating-linear-gradient(45deg,#3b3f4c 0 8px,#2b2f3a 8px 16px);display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;color:#A8AEBD;font-size:13px">ikke fanget i baseline</div>` : ''}
      ${lines}</div>`;
  }
  return `<div><div class="k ${cls}" style="margin-bottom:10px;white-space:nowrap">${label}</div><div style="display:flex;gap:14px;align-items:flex-start">${out}</div></div>`;
}

const SCROLLS = [
  ['business-training-10h', [['business-training-10h']], 'bz-05-training-10h', 'Business › Training ground · 10 t'],
  ['business-stadium-10h', [['business-stadium-10h']], 'bz-02-stadium-10h', 'Business › Stadium · 10 t'],
  ['squad-children-10h', [['squad-children-10h', 'ét hold åbent']], 'sq-02-children-10h', 'Squad › Children · 10 t (79 spillere)'],
  ['squad-academy-60teams', [['squad-academy-60teams', 'alle hold lukket'], ['squad-academy-60teams-open', 'ét hold åbent']], 'sq-15-academy-60teams', 'Squad › Academy · 60-holds-klub (300 spillere)'],
];

async function scrolls(browser) {
  const { imageSize } = { imageSize: (p) => { const b = fs.readFileSync(p); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; } };
  for (const [name, afters, before, title] of SCROLLS) {
    const b = inv[before];
    const bImg = path.join(BASE, 'full', before + '.png'); const bh = imageSize(bImg).h;
    // true total height of the before view: captured height, or (header+scroll) when the capture was cut at 16 000 pt
    const bTotal = bh >= 16000 ? b.scrollHeight + (bh - 16000 > 0 ? 0 : 300) : bh;
    const s = 0.4;
    const bCols = columns(bImg, bTotal, s, `Før · ${nf(b.screens)} skærme (${b.scrollHeight.toLocaleString('da-DK')} pt indhold)`, 'before', bh >= 16000 ? 16000 : null);
    const aCols = afters.map(([a, sub]) => { const p = path.join(ROOT, 'png', 'full', a + '.png'); return columns(p, imageSize(p).h, s, `Efter${sub ? ' · ' + sub : ''} · ${nf(met[a].screens)} skærme (${met[a].scrollHeight.toLocaleString('da-DK')} pt)`, 'after'); }).join('');
    const html = `<div style="display:inline-block;min-width:1000px"><h1>Scroll-dybde · ${title}</h1><div class="sub">Hele indholdet i samme skala (0,4×). Hver søjle = 4 telefonskærme (4 × 844 pt); stiplet linje = hver 844 pt. Før = baseline full-capture; efter = prototype.</div>
      <div style="display:flex;gap:56px;margin-top:24px;align-items:flex-start">${bCols}${aCols}</div></div>`;
    await shot(browser, html, path.join(ROOT, 'png', 'scroll', `${name}.png`), 1800);
  }
}

async function storyboard(browser) {
  const frames = [
    ['ob1-found-your-club', '0:00', 'Found your club', 'Navn, mærke, 2 farver. Store trykflader. Ét grønt valg.'],
    ['ob2-first-tap', '0:20', 'Første tryk', 'Ét coach-mark peger på dokken: "Train Nathan". Intet andet er dæmpet væk for altid.'],
    ['ob3-first-goal', '0:30', 'Første belønning', 'Niveau 2 bekræftes. Guiden viser kun næste skridt: plads til flere.'],
    ['ob4-grounds', '1:30', 'Klubben vokser', 'Træner købt → ses på kortet. Ét tip: "tryk på en bygning for at opgradere".'],
    ['ob5-first-matchday', '4:57', 'Første kampdag', 'Børneholdet spiller selv. Banner: første sejr (club first).'],
    ['ob6-long-goal', '5:10', 'Det lange mål', 'Først nu vises hele "Road to league football" – med tid til råd.'],
    ['ob7-since-you-left', 'næste dag', 'Velkommen tilbage', '"Since you left": ét tal, én knap. (Data: baseline ob-06, 1 t-klub.)'],
  ];
  const before = ['ob-01-found-your-club', 'ob-03-new-club-grounds', 'ob-04-new-club-first-steps', 'ob-07-new-club-squad', 'ob-08-new-club-league'];
  const html = `<div style="width:2700px"><h1>Førstegangsoplevelse · storyboard (prototype)</h1><div class="sub">Princip: lær ved at gøre. Højst ét tip ad gangen, ingen tutorial-skærme, ingen tvungen rækkefølge. Første kamp kommer af sig selv ved 4:57 (børneligaen kører fra start i 1.2.0). Tidspunkter er anslåede.</div>
  <div style="display:flex;gap:20px;margin-top:28px">${frames.map(([id, t, h, d], i) => `<div style="width:356px"><div class="k after">${i + 1} · ${t}</div><div style="font-size:20px;font-weight:700;margin:4px 0 10px">${h}</div><img class="ph" style="width:356px" src="${f(path.join(ROOT, 'png', 'onboarding', id + '.png'))}"><div style="font-size:15px;line-height:21px;color:#D5D9E3;margin-top:10px">${d}</div></div>`).join('')}</div>
  <div style="margin-top:40px"><div class="k before">I dag · 1.2.0 (samme start)</div><div class="sub" style="margin-bottom:12px">Formular med 30 pt farvefelter → kort fylder skærmen → guiden (5 trin på én gang) ligger under folden → Squad/League viser tabeller før spilleren ved, hvad et hold er.</div>
  <div style="display:flex;gap:20px">${before.map(id => `<div style="width:230px"><img class="ph" style="width:230px;border-radius:18px" src="${f(path.join(BASE, 'screens', id + '.png'))}"><div style="font-size:13px;color:#A8AEBD;margin-top:6px">${id}</div></div>`).join('')}</div></div></div>`;
  await shot(browser, html, path.join(ROOT, 'png', 'onboarding', 'storyboard.png'), 2720);
}

async function evolution(browser) {
  const cols = [['club-10min', '10 min', 'Guide: ét næste skridt'], ['club-since-you-left', '1 t (tilbage efter 3 t)', '"Since you left" øverst'], ['club-10h', '10 t', 'Næste kamp + sæsonmål'], ['club-1000h', '1000 t', 'Pokal, titelræs, historik']];
  const html = `<div style="width:1772px"><h1>Club-fanen over tid · samme skelet, voksende indhold</h1><div class="sub">HUD (44 pt piller) → kortvindue → ét "hvad nu"-kort → sæsonmål → genveje · handlingsdok i tommelzonen. Prototype.</div>
  <div style="display:flex;gap:28px;margin-top:24px">${cols.map(([id, t, d]) => `<div style="width:400px"><div class="k after">${t}</div><div style="font-size:17px;margin:4px 0 10px;color:#D5D9E3">${d}</div><img class="ph" style="width:400px" src="${f(path.join(ROOT, 'png', 'after', id + '.png'))}"></div>`).join('')}</div></div>`;
  await shot(browser, html, path.join(ROOT, 'png', 'club-evolution.png'), 1800);
}

async function navmap(browser) {
  const tab = (n, t, items, color = '#2b3140', badge) => `<div style="background:${color};border-radius:16px;padding:14px 16px;width:300px"><div style="font-size:19px;font-weight:800">${n}${badge ? ` <span style="font-size:12px;background:#9BE5AE;color:#14213D;border-radius:8px;padding:2px 7px;vertical-align:middle">${badge}</span>` : ''}</div><div style="color:#A8AEBD;font-size:14px;margin:2px 0 8px">${t}</div>${items.map(i => `<div style="font-size:15px;line-height:22px;color:#D5D9E3">· ${i}</div>`).join('')}</div>`;
  const html = `<div style="width:1660px"><h1>Navigation · fem faner bevares, én skifter rolle</h1><div class="sub">Regel: nye systemer får rækker og segmenter, ikke nye faner. iOS viser højst 5 faner før "More" opstår.</div>
  <div class="k before" style="margin-top:28px">I dag · 1.2.0</div>
  <div style="display:flex;gap:16px;margin-top:10px">
    ${tab('Club', 'kort + guide + finanser', ['Offline-note (altid)', 'Senior locked-kort', 'Grounds-kort (540 pt)', 'Sign / Upgrade', 'FirstSteps (under folden)', 'Finances and matchday (foldet)'])}
    ${tab('Squad', '5 afdelinger', ['Department view / Team view', 'Alle spillere i én liste', 'Spillerkort åbner i listen'])}
    ${tab('League', 'Matchday | Trophies', ['Kampdags-hub', 'Trophies: skab + rekordbog', 'Holdsider: Table | Results | History'])}
    ${tab('Business', 'Stadium | Training ground | Club shop', ['Alt som kort under hinanden', 'Kontorliste', 'Butik'])}
    ${tab('More', 'identitet, milestones, danger zone', ['Club identity', 'Milestones (claim)', 'Reset club'])}
  </div>
  <div class="k after" style="margin-top:32px">Forslag · lancering</div>
  <div style="display:flex;gap:16px;margin-top:10px">
    ${tab('Club', '"Hvad gør jeg nu?"', ['Since you left (kun efter fravær)', 'Kortvindue 236–300 pt + udvid', 'Ét guide-/næste-kamp-kort', 'Sæsonmål (lancering)', 'Genveje: Finances · Club History', 'Handlingsdok over fanebjælken'], '#1f3a2c')}
    ${tab('Squad', '"Hvem er mine spillere?"', ['Afdelinger som i dag', 'Hold-rækker, ét åbent ad gangen', 'Rekrutteringscenter + salg + overgangsgruppe: rækker/ark i afdelingen (S3)'], '#1f3a2c')}
    ${tab('League', 'Matchday | Cup', ['Kampdags-hub uændret', 'Cup-segment vises først når Senior er registreret', 'Trophies flytter til History'], '#1f3a2c')}
    ${tab('Business', 'Stadium | Training ground | Shop', ['Flaskehals øverst', 'Rækker i stedet for kort', 'Lager og kontorer foldet', 'Butik: uændret indhold og priser'], '#1f3a2c')}
    ${tab('History', '"Hvem er vi?" (erstatter More)', ['Trophy Room · Hall of Legends', 'Club Records · Season Archive', 'Former Players · Milestones', 'Identitet + indstillinger (tandhjul)'], '#1f3a2c', 'ny rolle')}
  </div>
  <div style="display:flex;gap:16px;margin-top:28px;align-items:center">
    <img src="${f(path.join(ROOT, 'png', 'after', 'squad-children-10h.png'))}" style="width:390px;height:170px;object-fit:cover;object-position:top;border-radius:14px">
    <div style="font-size:16px;line-height:24px;color:#D5D9E3;max-width:1100px">HUD på øvrige faner: én række (mærke · navn · cash · kampdagsring, 44 pt) i stedet for tre rækker. Kampdagsringen åbner League som i dag. Quick-chips lever kun i Club-fanens dok. <b>Ejerspørgsmål:</b> skal dokken også vises på Squad?</div></div></div>`;
  await shot(browser, html, path.join(ROOT, 'png', 'nav-map.png'), 1700);
}

(async () => {
  const browser = await chromium.launch();
  const only = process.argv[2];
  if (!only || only === 'compare') await compares(browser);
  if (!only || only === 'scroll') await scrolls(browser);
  if (!only || only === 'story') await storyboard(browser);
  if (!only || only === 'evo') await evolution(browser);
  if (!only || only === 'nav') await navmap(browser);
  await browser.close();
})();
