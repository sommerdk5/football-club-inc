// Gallery sheets for G (same look as F-samlet/galleri): galleri/01-…png, 02-…png (≤ 3 MB each).
// Run after render.js: cd G-saesonslut-overloeb && nice -n 19 node src/gallery.js
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const BASE = path.resolve(ROOT, '../00-baseline/screens');
const FS = path.resolve(ROOT, '../F-samlet/png');
const G = path.join(ROOT, 'galleri');
const D = require('./gdata');

const FLOW = [['Sæsonslut', 'Review viser 9/6 og et forslag. "Continue" er altid aktiv.'], ['Beslut (valgfrit)', 'Ark: forslag anvendt, multi-valg, Promote/Wait/Sell, totaler.'], ['Springer over', 'Sæsonen kører. Kort på Club + prik på Squad + nedtælling i kampdage.'], ['Efter MD 12018', 'Alle uafklarede sælges til fair værdi (≥ afgangsgebyr). Gruppen er tom igen.'], ['Club History', 'Én samlet linje pr. frist med beløb og navne. Alle står i Former Players.']];
const AREAS = [
  { id: '01-saesonslut-overloeb', t: 'Sæsonslut · overløb og beslutning', intro: `1.2.0 har ingen sæsonafslutning: spillerne ruller bare videre, og overløb ses ikke. NYT: overløb vises ved sæsonslut med alder, position, niveau, ★, løn og salgsværdi i selve rækken. Forslaget er forvalgt og kan bekræftes med ét tryk. Intet blokerer sæsonskiftet. Data: 10 dimittender; 1 får Schneiders plads, 6 passer i gruppen og 3 er over kapaciteten (plan/07 §5.2: gns. 3). Forslag +${D.k(D.sugCash)} og −$${Math.abs(D.sugWage).toFixed(2)}/min i løn. Gør ejeren intet, sælges de 9 for +${D.k(D.allAuto)}.`,
    before: [['b:sq-14-senior-1000h', '1.2.0 Senior 1000 t: ingen sæsonslut, ingen overgangsgruppe.'], ['f:transfer-transition-group', 'F-samlet i dag: gruppen 4/6 midt i sæsonen. Overløb ved sæsonslut er ikke vist.']],
    after: [['se-1-season-review', 'NY · Season review. Overløbskortet: 9/6, frist, forslag og "hvis du intet gør".'], ['se-2-decision-suggestion', 'NY · Beslutningsark med forslaget anvendt. Kapacitet 25/25 og 6/6, kasse og løn.'], ['se-3-decision-multiselect', 'NY · Multi-valg og massehandling. Promote er grå uden ledig plads.'], ['se-4-pending-club', 'NY · Ejeren sprang over: ikke-blokerende kort, ur i kampdage, prik på Squad.'], ['se-5-autosale-history', 'NY · Auto-salg: ÉN linje i Season Archive og en toast.'], ['a11y-dt-decision-sheet', 'NY · Dynamic Type xxxLarge: rækker ombrydes, valget falder under.']], flow: true },
  { id: '02-karriereprofiler-generationsplan', t: 'F1 karriereprofiler · generationsplan', intro: 'Profilen afsløres ved seniordebut (Mathis Laurent i review) og ses i rækken, på kortet og i planen. Tal fra plan/07 §5.1 (d = 2): tidlig top falder fra ca. 29 og stopper 31–38, normal fra 31 og 33–40, sen blomstring fra 33 og 35–42. Pension varsles altid en sæson før. Planen er bevidst lille: fire linjetal, hvem der falder først, og hvem i akademiet der er klar.',
    before: [['b:sq-07-player-card-10h', '1.2.0-kort: ingen alder eller karriere.'], ['f:card-prime-1000h', 'F-samlet-kort: fasebjælke uden profil.'], ['b:sq-14-senior-1000h', '1.2.0 Senior: ingen planlægning af generationsskifte.']],
    after: [['cp-1-squad-profiles', 'NY · Rækken: profil og fase som én statuslinje. Indgang til planen.'], ['cp-2-card-profile', 'NY · Kort: profilbjælke 19–42 med pensionsvindue og de tre profiler sammenlignet.'], ['cp-3-planner', 'NY · Generationsplan: stærke spillere pr. linje S999–S1002 og hvem der falder først.'], ['cp-4-planner-academy', 'NY · Planen nedenfor: klar i akademiet, ét tip, link til varsler.']] },
];

const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;background:#1E2330;color:#EEF1E2;-webkit-font-smoothing:antialiased}
.wrap{width:1360px;padding:24px}h1{font-size:22px;font-weight:800}h2{font-size:24px;font-weight:800;margin:0 0 4px}
.warn{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 18px}.warn span{background:#B3261E;color:#fff;border-radius:8px;padding:4px 10px;font-size:13px;font-weight:700}.warn span.y{background:#F4C430;color:#14213D}
.area{background:#262C3B;border-radius:20px;padding:20px;margin:18px 0}.intro{font-size:15px;line-height:21px;color:#C9CEDA;max-width:1300px;margin-bottom:12px}
.lab{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.08em;border-radius:6px;padding:3px 8px;margin:8px 0}.lab.b{background:#5E6253;color:#fff}.lab.f{background:#3A4C7A;color:#fff}.lab.a{background:#5B3FA8;color:#fff}
.row{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}.ph{width:250px}.ph img{width:250px;border-radius:22px;display:block;border:1px solid #3A4260}
.sep{width:3px;align-self:stretch;background:#5B3FA8;border-radius:2px;margin:0 4px}
.cap{font-size:13px;line-height:17px;color:#DCE1EC;margin-top:6px}.cap b{color:#fff}
.flow{display:flex;gap:10px;margin:4px 0 14px}.flow div{flex:1;background:#1E2330;border-radius:12px;padding:10px 12px;font-size:13px;line-height:18px;color:#C9CEDA;position:relative}.flow b{display:block;color:#F4C430;font-size:14px;margin-bottom:2px}
.flow div:not(:last-child):after{content:'›';position:absolute;right:-9px;top:30%;color:#F4C430;font-size:22px;font-weight:800}`;
const WARN = `<div class="warn"><span>PROTOTYPE – ikke testet på iPhone</span><span class="y">Dimittender, profiler, ★, værdier og løn er illustrative (mærket på skærmen)</span><span class="y">F1 er et designprincip, ikke en implementeringsordre</span></div>`;
const src = (key) => key.startsWith('b:') ? [path.join(BASE, key.slice(2) + '.png'), 'b'] : key.startsWith('f:') ? [path.join(FS, key.slice(2) + '.png'), 'f'] : [path.join(ROOT, 'png', key + '.png'), 'a'];
const imgName = (key) => `img/${key.replace(':', '-')}.png`;
function areaHTML(a) {
  const ph = ([key, cap]) => { const [, kind] = src(key); const lab = { b: 'FØR · RC 1.2.0', f: 'FØR · F-samlet', a: 'NY · prototype' }[kind];
    return `<div class="ph"><div class="lab ${kind}">${lab}</div><img src="${imgName(key)}"><div class="cap"><b>${key.replace(/^[bf]:/, '')}</b><br>${cap}</div></div>`; };
  return `<section class="area"><h2>${a.t}</h2><div class="intro">${a.intro}</div>
  ${a.flow ? `<div class="flow">${FLOW.map(([t, s]) => `<div><b>${t}</b>${s}</div>`).join('')}</div>` : ''}
  <div class="row">${a.before.map(ph).join('')}<div class="sep"></div>${a.after.map(ph).join('')}</div></section>`;
}

(async () => {
  fs.mkdirSync(path.join(G, 'img'), { recursive: true });
  const jobs = [];
  for (const a of AREAS) for (const [key] of [...a.before, ...a.after]) jobs.push([src(key)[0], path.join(G, imgName(key)), 500]);
  const jf = path.join(G, '_jobs.json'); fs.writeFileSync(jf, JSON.stringify(jobs));
  execFileSync('python3', ['-c', `import json,sys
from PIL import Image
for s,d,w in json.load(open(sys.argv[1])):
  im=Image.open(s).convert('RGB'); h=round(im.height*w/im.width); im=im.resize((w,h),Image.LANCZOS)
  im.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).save(d,optimize=True)`, jf]);
  fs.unlinkSync(jf);
  const browser = await chromium.launch();
  for (const a of AREAS) {
    const f = path.join(G, `_sheet-${a.id}.html`);
    fs.writeFileSync(f, `<!doctype html><html lang="da"><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="wrap"><h1>Football Club Inc. · G · sæsonslut, overløb og karriereprofiler</h1>${WARN}${areaHTML(a)}</div></body></html>`);
    const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    await p.goto('file://' + f); await p.waitForLoadState('load');
    const out = path.join(G, a.id + '.png');
    await p.screenshot({ path: out, fullPage: true }); await ctx.close(); fs.unlinkSync(f);
    execFileSync('python3', ['-c', `from PIL import Image
import os,sys
p=sys.argv[1]; im=Image.open(p).convert('RGB')
im.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).save(p,optimize=True)
if os.path.getsize(p)>3e6:
  im=im.resize((im.width*3//4,im.height*3//4),Image.LANCZOS); im.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).save(p,optimize=True)
print(p.split('/')[-1], im.size, round(os.path.getsize(p)/1e6,2),'MB')`, out], { stdio: 'inherit' });
  }
  await browser.close();
})();
