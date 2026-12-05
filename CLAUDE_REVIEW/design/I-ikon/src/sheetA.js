// Builds the round-3 sheet for direction A: ark/02-retning-A.{html,png} (+ PDF only if < 5 MB)
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const IC = {
  cur: { src: '../../../../artifacts/club-empire/assets/images/icon.png', tag: 'I DAG', name: 'Nuværende ikon', cls: 'b' },
  A2: { src: '../png/A2-projektoerskjold.png', tag: 'A2 · FORRIGE RUNDE', name: 'A2', cls: 'b' },
  A3a: { src: '../png/A3a-to-master.png', tag: 'A3a · TO MASTER', name: 'A3a', cls: 'r' },
  A3b: { src: '../png/A3b-kun-straaler.png', tag: 'A3b · KUN STRÅLER · ANBEFALES', name: 'A3b', cls: 'a' },
  A3c: { src: '../png/A3c-krone.png', tag: 'A3c · KRONE · FRAVALGT', name: 'A3c', cls: 'x' },
};
const ALL = ['cur', 'A2', 'A3a', 'A3b', 'A3c'];
const PHONE = ['cur', 'A2', 'A3a', 'A3b'];
const sq = (src, css, extra = '') => `<div class="ic" style="width:${css}px;height:${css}px;border-radius:${(css * 0.2237).toFixed(2)}px;${extra}"><img src="${src}"></div>`;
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
  ${rows.map((r) => `<div class="grid">${r ? r.map((a) => phApp(a, dark)).join('') : PHONE.map(fcApp).join('')}</div>`).join('')}</div>`;
}

const CAP = {
  cur: '<b>I dag:</b> tekst og mange små ting. Bliver til en guldklat i små størrelser.',
  A2: '<b>A2:</b> projektørerne er for små, de bliver til prikker ved 58 px.',
  A3a: '<b>A3a:</b> to store projektører med fire lamper hver og tynde master. Man ser tydeligt, at det er projektører, selv småt.',
  A3b: '<b>A3b (anbefales):</b> kun lyskeglerne, lyset kommer fra hjørnerne. Roligst og tydeligst: skjold, grøn bane, stjerne.',
  A3c: '<b>A3c (fravalgt):</b> krone i stedet for stjerne. Kronens takker bliver uro ved 58 px og trækker tilbage mod det gamle ikon.',
};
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

.lab.x{background:#7A3A33;color:#fff}</style></head><body><div class="wrap">
<h1>Retning A: projektørskjoldet, finpudset</h1>
<div class="warn"><span>PROTOTYPE – ikke testet på en rigtig iPhone</span><span class="y">Håndtegnet SVG – ikke en bestilt illustration</span><span class="y">Ingen bold i ikonet</span></div>
<div class="intro">Du valgte A. Her er en runde mere, kun på A: større og enklere lys, rigere græs med slåmønster, renere guldkant med lys fra samme side, skarp stjerne og en ren nattehimmel uden grå tåge. Tre små varianter – jeg har selv tjekket dem i 120 og 58 px og fravalgt én.</div>

<div class="area"><h2>Stort format (1024 px)</h2><div class="row" style="gap:18px">
${ALL.map((k) => `<div><div class="lab ${IC[k].cls}">${IC[k].tag}</div>${sq(IC[k].src, 280)}<div class="cap" style="max-width:280px">${CAP[k]}</div></div>`).join('')}
</div></div>

<div class="area"><h2>Faktisk størrelse (1 billedpunkt = 1 skærmpunkt på telefonen)</h2><div class="row" style="gap:26px 44px">
${ALL.map((k) => `<div><div class="lab ${IC[k].cls}">${IC[k].tag}</div><div class="sizes">${[[180, '180 px'], [120, '120 px'], [80, '80 px'], [58, '58 px']].map(([px, t]) => `<div class="sz">${sq(IC[k].src, px / 2)}<div style="margin-top:6px">${t}</div></div>`).join('')}</div></div>`).join('')}
</div><div class="cap" style="max-width:1400px;margin-top:12px">180/120 px = hjemmeskærm, 80 px = Spotlight, 58 px = Indstillinger. Ved 58 px kan man i A3a og A3b stadig se skjold, grøn bane, stjerne og lys. I A2 var projektørerne forsvundet.</div></div>

<div class="area"><h2>Hjemmeskærm (60 pt) – lyst og mørkt baggrundsbillede</h2><div class="row" style="gap:30px">${phone(false)}${phone(true)}
<div class="cap" style="max-width:560px;font-size:15px;line-height:22px">Tredje række fra venstre: I dag, A2, A3a, A3b. Alle hedder "FC Inc."<br><br>A3b står roligst ved siden af andre apps: én tydelig form med lys bag. A3a er lige så tydelig, men lamperne giver lidt mere uro i hjørnerne.</div></div></div>

<div class="area"><h2>Nyt i iOS 18: mørkt og tonet ikon (A3b)</h2><div class="row" style="gap:30px">
<div><div class="lab a">STANDARD</div>${sq(IC.A3b.src, 200)}</div>
<div><div class="lab b">MØRK</div><div style="background:linear-gradient(#2C2C2E,#000);border-radius:45px;width:200px;height:200px;overflow:hidden">${sq('../png/A3b-kun-straaler-dark.png', 200)}</div></div>
<div><div class="lab b">TONET · GULD</div><div class="ic" style="width:200px;height:200px;border-radius:45px;background:#D9A441"><img src="../png/A3b-kun-straaler-tinted.png" style="mix-blend-mode:luminosity"></div></div>
<div><div class="lab b">TONET · BLÅ</div><div class="ic" style="width:200px;height:200px;border-radius:45px;background:#4F86D9"><img src="../png/A3b-kun-straaler-tinted.png" style="mix-blend-mode:luminosity"></div></div>
<div class="cap" style="max-width:420px;font-size:15px;line-height:22px"><b>Mørk:</b> uden himmel – iPhone lægger selv sin mørke baggrund bag. <b>Tonet:</b> en grå udgave, som iPhone farver i brugerens farve (her vist med guld og blå). Skjold, bane og lys holder i alle tre.</div>
</div></div>

<div class="area"><h2>Min anbefaling</h2>
<div class="rec"><b>Vælg A3b (kun stråler).</b> Den er den roligste og mest "færdige" af de tre og den tydeligste ved 58 px. Lyskeglerne fortæller "aftenkamp under projektører" uden små lamper, der bliver til prikker. <b>A3a</b> er et godt alternativ, hvis I vil kunne se selve projektørerne. <b>A3c</b> (krone) er fravalgt.<br>Ærligt: håndtegnet SVG, ikke set på en rigtig iPhone. Det endelige ikon bør males færdigt af en illustrator (græs, guld og lys i højere detalje) og tjekkes på en telefon.</div>
</div>
</div></body></html>`;

(async () => {
  const dir = path.join(ROOT, 'ark'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, '02-retning-A.html');
  fs.writeFileSync(file, html);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
  await page.goto('file://' + file); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(dir, '02-retning-A.png'), fullPage: true });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const pdf = path.join(dir, '02-retning-A.pdf');
  await page.pdf({ path: pdf, width: '1600px', height: (h + 2) + 'px', printBackground: true, pageRanges: '1' });
  const mb = fs.statSync(pdf).size / 1e6;
  if (mb > 5) { fs.unlinkSync(pdf); console.log('PDF', mb.toFixed(1), 'MB > 5 MB - removed'); } else console.log('PDF', mb.toFixed(1), 'MB kept');
  await browser.close();
  console.log('sheet A ok, height', h);
})();
