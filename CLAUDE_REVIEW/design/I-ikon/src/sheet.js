// Builds the Danish comparison sheet: ark/01-ikon-sammenligning.{html,png,pdf}
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const CUR = '../../../../artifacts/club-empire/assets/images/icon.png';
const IC = {
  cur: { src: CUR, tag: 'I DAG', name: 'Nuværende ikon', cls: 'b' },
  E: { src: '../png/E2-kronet-skjold.png', tag: '1 · E', name: 'Kronet skjold', cls: 'a' },
  K: { src: '../png/K2-kronebolden.png', tag: '2 · K', name: 'Kronebolden', cls: 'r' },
  A: { src: '../png/A2-projektoerskjold.png', tag: '3 · A', name: 'Projektørskjold', cls: 'r' },
};
const ORDER = ['cur', 'E', 'K', 'A'];
const sq = (src, css, extra = '') => `<div class="ic" style="width:${css}px;height:${css}px;border-radius:${(css * 0.2237).toFixed(2)}px;${extra}"><img src="${src}"></div>`;

// generic placeholder apps (no real brands)
const PH = [['#4A90E2', 'Vejr', '<circle cx="12" cy="12" r="5" fill="#fff"/>'], ['#F2C94C', 'Noter', '<path d="M6 8h12M6 12h12M6 16h8" stroke="#fff" stroke-width="2"/>'],
  ['#EB5757', 'Musik', '<path d="M10 17V7l8-2v10" stroke="#fff" stroke-width="2" fill="none"/>'], ['#6FCF97', 'Kort', '<path d="M12 5a5 5 0 0 1 5 5c0 4-5 9-5 9s-5-5-5-9a5 5 0 0 1 5-5z" fill="none" stroke="#fff" stroke-width="2"/>'],
  ['#8E8E93', 'Kamera', '<rect x="5" y="8" width="14" height="10" rx="2" fill="none" stroke="#fff" stroke-width="2"/>'], ['#333', 'Ur', '<circle cx="12" cy="12" r="7" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 8v4l3 2" stroke="#fff" stroke-width="2"/>'],
  ['#F2994A', 'Træning', '<path d="M7 12a5 5 0 1 0 5-5" stroke="#fff" stroke-width="2" fill="none"/>'], ['#BB6BD9', 'Spil', '<rect x="6" y="6" width="5" height="5" fill="#fff"/><rect x="13" y="6" width="5" height="5" fill="#fff"/><rect x="6" y="13" width="5" height="5" fill="#fff"/><rect x="13" y="13" width="5" height="5" fill="#fff"/>'],
  ['#27AE60', 'Budget', '<path d="M7 17v-4M12 17V8M17 17v-6" stroke="#fff" stroke-width="2"/>'], ['#2D9CDB', 'Bøger', '<path d="M6 6h5v12H6zM13 6h5v12h-5z" fill="none" stroke="#fff" stroke-width="2"/>'],
  ['#56CCF2', 'Post', '<path d="M5 8h14v9H5zM5 8l7 5 7-5" fill="none" stroke="#fff" stroke-width="2"/>'], ['#9B51E0', 'Podcast', '<path d="M6 12q3-6 6 0t6 0" stroke="#fff" stroke-width="2" fill="none"/>']];
const phApp = ([c, n, g], dark) => `<div class="app"><div class="ic" style="width:60px;height:60px;border-radius:13.4px;background:${c}"><svg viewBox="0 0 24 24" width="60" height="60">${g}</svg></div><div class="lbl">${n}</div></div>`;
const fcApp = (k) => `<div class="app">${sq(IC[k].src, 60)}<div class="lbl">FC Inc.</div></div>`;
function phone(dark) {
  const wall = dark ? 'radial-gradient(120% 80% at 20% 10%,#2B3550 0%,#10131C 55%,#05060A 100%)' : 'radial-gradient(120% 80% at 20% 10%,#FFE6C7 0%,#DCE7F7 50%,#B9CBEA 100%)';
  const rows = [PH.slice(0, 4), PH.slice(4, 8), null, PH.slice(8, 12)];
  return `<div class="phone ${dark ? '' : 'lt'}" style="background:${wall}"><div class="time" style="color:${dark ? '#fff' : '#111'}">9:41</div>
  ${rows.map((r) => `<div class="grid">${r ? r.map((a) => phApp(a, dark)).join('') : ORDER.map(fcApp).join('')}</div>`).join('')}</div>`;
}
function listRows(dark, size) {
  const rowH = size === 40 ? 'Spotlight · 40 pt' : 'Indstillinger · 29 pt';
  return `<div class="list ${dark ? 'dk' : ''}"><div class="lh">${rowH}</div>${ORDER.map((k) => `<div class="li">${sq(IC[k].src, size)}<div><div class="lt">FC Inc.</div><div class="ls">${IC[k].name}</div></div></div>`).join('')}</div>`;
}

const R1 = [
  ['E-kronet-skjold', 'E · Kronet skjold', 'ok', 'Beholdt → E2. Stærkest genkendelse.'],
  ['K-kronebolden', 'K · Kronebolden', 'ok', 'Beholdt → K2. Tydeligst i små størrelser.'],
  ['A-projektoerskjold', 'A · Projektørskjold', 'ok', 'Beholdt → A2. Banen var for bleg, tribunen så billig ud.'],
  ['T-lystaarnet', 'T · Lystårnet', 'bad', 'Fravalgt: tydelig, men ligner "et hvilket som helst sportsapp". Ingen klub, ingen guld-følelse.'],
  ['M-klubmoenten', 'M · Klubmønten', 'bad', 'Fravalgt: læses som "mønt/casino", ikke fodbold. Guldstjerne på guld forsvinder småt.'],
  ['S-guldstadion', 'S · Guldstadion', 'bad', 'Fravalgt: originalt, men bliver en flad oval "tallerken" ved 58 px.'],
];

const html = `<!doctype html><html lang="da"><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;background:#1E2330;color:#EEF1E2;-webkit-font-smoothing:antialiased}
.wrap{width:1600px;padding:30px 30px 40px}h1{font-size:32px;line-height:38px;font-weight:800}h2{font-size:21px;line-height:27px;font-weight:800;margin:0 0 10px}
.warn{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px}.warn span{background:#B3261E;color:#fff;border-radius:8px;padding:4px 10px;font-size:13px;font-weight:700}.warn span.y{background:#F4C430;color:#14213D}
.intro{font-size:15.5px;line-height:23px;color:#C9CEDA;max-width:1400px}
.area{background:#262C3B;border-radius:20px;padding:20px 22px;margin:16px 0}
.row{display:flex;gap:22px;align-items:flex-start;flex-wrap:wrap}
.ic{overflow:hidden;flex:none}.ic img{width:100%;height:100%;display:block}
.lab{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.07em;border-radius:6px;padding:3px 8px;margin:0 0 8px}.lab.b,.mini.b{background:#5E6253;color:#fff}.lab.a,.mini.a{background:#1B7A43;color:#fff}.lab.r,.mini.r{background:#F4C430;color:#14213D}
.cap{font-size:14px;line-height:20px;color:#DCE1EC;margin-top:8px;max-width:340px}.cap b{color:#fff}
.sizes{display:flex;gap:22px;align-items:flex-end}.sz{text-align:center;font-size:12px;color:#A9B3C9}
.phone{width:372px;height:520px;border-radius:44px;padding:20px 22px;position:relative;overflow:hidden;border:6px solid #0B0D12}
.time{font-weight:700;font-size:15px;margin:0 0 16px 12px}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:4px 0;margin-bottom:16px}
.app{display:flex;flex-direction:column;align-items:center;position:relative}.lbl{font-size:11px;line-height:13px;margin-top:5px;color:#fff;text-shadow:0 1px 2px #0008;font-weight:500}
.phone.lt .lbl{color:#1C1C1E;text-shadow:none}.mini{position:absolute;top:-15px;font-size:8.5px;font-weight:800;border-radius:4px;padding:1px 4px;letter-spacing:.04em}
.list{width:350px;background:#F2F2F7;border-radius:14px;padding:8px 0;color:#000}.list.dk{background:#1C1C1E;color:#fff}
.lh{font-size:12px;font-weight:600;color:#6C6C70;padding:4px 14px 6px;text-transform:uppercase;letter-spacing:.04em}.list.dk .lh{color:#98989F}
.li{display:flex;gap:12px;align-items:center;padding:6px 14px;border-top:1px solid #0001}.list.dk .li{border-top:1px solid #fff1}.lt{font-size:16px;font-weight:500}.ls{font-size:12.5px;color:#8E8E93}
.rec{background:#1B7A4333;border:1.5px solid #1B7A43;border-radius:14px;padding:14px 18px;font-size:15.5px;line-height:23px}.rec b{color:#9BE5AE}
.ok{color:#9BE5AE;font-weight:700}.bad{color:#FFA594;font-weight:700}
ol.rank li{font-size:15.5px;line-height:23px;margin:4px 0 4px 22px;color:#DCE1EC}ol.rank b{color:#fff}
ul.l li{font-size:14.5px;line-height:21px;margin:3px 0 3px 20px;color:#DCE1EC}
</style></head><body><div class="wrap">
<h1>App-ikon: nye, mere professionelle bud</h1>
<div class="warn"><span>PROTOTYPE – ikke testet på en rigtig iPhone</span><span class="y">Håndtegnet SVG – ikke en bestilt illustration</span><span class="y">Ingen tekst i ikonet · navnet under ikonet er "FC Inc."</span></div>
<div class="intro">Du bad om noget, der ser mere professionelt ud. Her er tre bud, der klarede min egen gennemgang (seks blev tegnet, tre er fravalgt – se nederst). Alle er ét tydeligt motiv uden tekst, med lys fra samme side, ægte guld-glans og fylder hele firkanten – iPhone runder selv hjørnerne, så der er ingen ekstra ramme.</div>

<div class="area"><h2>Stort format (1024 px, vist med iPhones afrundede hjørner)</h2><div class="row">
${ORDER.map((k) => `<div><div class="lab ${IC[k].cls}">${IC[k].tag} · ${IC[k].name.toUpperCase()}</div>${sq(IC[k].src, 340)}<div class="cap">${{
    cur: '<b>I dag:</b> flot i stort format, men tre linjer tekst, krone, laurbær, pokal, mønter og taktiktavle bliver til grød i små størrelser. Egen guldramme giver dobbeltramme.',
    E: '<b>Min anbefaling.</b> Dagens kendte dele – skjold, krone, bold, guld – men kun dem, tegnet rent. Eksisterende spillere genkender det straks.',
    K: '<b>Det dristige valg.</b> Kun bold + krone: "den største klub". Den stærkeste silhuet i små størrelser, men mindre "klub/firma" og mindre genkendelse.',
    A: '<b>Retning A, gjort ordentligt.</b> Skjold med oplyst bane og projektører. Fortæller "stadion om aftenen", men har flere små dele end E og K.',
  }[k]}</div></div>`).join('')}
</div></div>

<div class="area"><h2>Faktisk størrelse (1 billedpunkt = 1 skærmpunkt på telefonen)</h2><div class="row" style="gap:26px 30px">
${ORDER.map((k) => `<div><div class="lab ${IC[k].cls}">${IC[k].tag}</div><div class="sizes">${[[180, '180 px · hjemmeskærm (store iPhones)'], [120, '120 px · hjemmeskærm'], [80, '80 px · Spotlight'], [58, '58 px · Indstillinger']].map(([px, t]) => `<div class="sz">${sq(IC[k].src, px / 2)}<div style="margin-top:6px;max-width:${Math.max(56, px / 2 + 10)}px">${t}</div></div>`).join('')}</div></div>`).join('')}
</div><div class="cap" style="max-width:1400px;margin-top:12px">Ved 58 px kan man i dag kun se en guldklat. E og K kan stadig genkendes som "skjold med krone og bold" og "bold med krone". A kan ses som "skjold med grøn bane", men projektørerne bliver til prikker.</div></div>

<div class="area"><h2>Hjemmeskærm (60 pt) – lyst og mørkt baggrundsbillede</h2><div class="row" style="gap:30px">${phone(false)}${phone(true)}
<div class="cap" style="max-width:520px;font-size:15px;line-height:22px">Tredje række viser de fire ikoner side om side – fra venstre: I dag, 1 · E, 2 · K, 3 · A. Navnet "FC Inc." står fuldt ud uden at blive forkortet.<br><br>Alle tre nye bud har mørk navy-baggrund med lys i midten, så de står tydeligt på både lyse og mørke baggrundsbilleder. Det nuværende ikon "flyder ud" på det mørke baggrundsbillede, fordi kanten er lige så lys og rodet som motivet.</div></div></div>

<div class="area"><h2>Nyt i iOS 18: mørkt og tonet ikon (kun for anbefalingen E)</h2><div class="row" style="gap:34px">
<div><div class="lab a">STANDARD</div>${sq(IC.E.src, 220)}</div>
<div><div class="lab b">MØRK</div><div style="background:linear-gradient(#2C2C2E,#000);border-radius:49px;width:220px;height:220px;overflow:hidden">${sq('../png/E2-kronet-skjold-dark.png', 220)}</div></div>
<div><div class="lab b">TONET · GULD</div><div class="ic" style="width:220px;height:220px;border-radius:49px;background:#D9A441"><img src="../png/E2-kronet-skjold-tinted.png" style="mix-blend-mode:luminosity"></div></div>
<div><div class="lab b">TONET · BLÅ</div><div class="ic" style="width:220px;height:220px;border-radius:49px;background:#4F86D9"><img src="../png/E2-kronet-skjold-tinted.png" style="mix-blend-mode:luminosity"></div></div>
<div class="cap" style="max-width:380px;font-size:15px;line-height:22px"><b>Mørk:</b> samme skjold uden baggrund – iPhone lægger selv sin mørke baggrund bag. <b>Tonet:</b> en grå udgave, som iPhone farver i brugerens valgte farve (her vist med guld og blå som eksempel). Fordi E er ét tydeligt motiv, holder det i alle tre – det kunne det nuværende ikon ikke.</div>
</div></div>

<div class="area"><h2>Spotlight (40 pt) og Indstillinger (29 pt)</h2><div class="row" style="gap:18px;flex-wrap:nowrap">${listRows(false, 40)}${listRows(true, 40)}${listRows(false, 29)}${listRows(true, 29)}</div></div>

<div class="area"><h2>Min egen gennemgang: runde 1 → runde 2</h2>
<div class="intro" style="margin-bottom:12px">Jeg tegnede seks idéer, kiggede selv på dem i 120 px og 58 px og var hård: tre holdt ikke. De tre, der holdt, fik en runde mere (renere krone, rettet bold, rigere bane, mindre "grå tåge" i baggrunden).</div>
<div class="row" style="gap:18px">${R1.map(([f, n, c, t]) => `<div style="width:232px"><div style="display:flex;gap:10px;align-items:flex-end">${sq('../runde1/png/' + f + '.png', 120)}${sq('../runde1/png/' + f + '.png', 29)}</div><div class="cap" style="max-width:232px"><b>${n}</b><br><span class="${c}">${t}</span></div></div>`).join('')}</div></div>

<div class="area"><h2>Rangering</h2><ol class="rank">
<li><b>E · Kronet skjold – anbefales.</b> Ser ud som det, spillerne kender (skjold, krone, bold, guld), men rent og tydeligt i alle størrelser. Klarer også mørk og tonet udgave.</li>
<li><b>K · Kronebolden.</b> Stærkest i de mindste størrelser og mest "spil-agtig". Vælg den, hvis I hellere vil skille jer ud end bevare genkendelsen.</li>
<li><b>A · Projektørskjold.</b> Pænest til "aftenkamp på stadion"-stemningen, men flest små dele, og den ligner mere et nyt mærke end det kendte ikon.</li></ol>
<div class="rec" style="margin-top:14px"><b>Anbefaling:</b> vælg E som retning. Den fjerner det, der gør dagens ikon uprofessionelt (tekst, rod, dobbeltramme), og beholder det, spillerne genkender. Ærlig begrænsning: dette er håndtegnet SVG fra en kodeassistent, ikke en bestilt illustration, og det er ikke set på en rigtig iPhone. Den endelige 1024-fil bør males færdig af en illustrator (bold, krone og guld i højere detalje) og tjekkes på en telefon.</div>
</div>
</div></body></html>`;

(async () => {
  const dir = path.join(ROOT, 'ark'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, '01-ikon-sammenligning.html');
  fs.writeFileSync(file, html);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
  await page.goto('file://' + file); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(dir, '01-ikon-sammenligning.png'), fullPage: true });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.pdf({ path: path.join(dir, '01-ikon-sammenligning.pdf'), width: '1600px', height: (h + 2) + 'px', printBackground: true, pageRanges: '1' });
  await browser.close();
  console.log('sheet ok, height', h);
})();
