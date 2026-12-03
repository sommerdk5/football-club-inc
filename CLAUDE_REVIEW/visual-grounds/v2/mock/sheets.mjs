// Contact sheets + "every purchase visible" check sheet for the V2 mock. Run after shoot.mjs.
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..'), app = join(repo, 'artifacts/club-empire'), assets = join(app, 'assets/grounds-v2');
const rend = resolve(here, '../renders'), sheetsOut = resolve(here, '..');
const man = JSON.parse(readFileSync(join(assets, 'sprite-manifest.json'), 'utf8'));
const STATES = JSON.parse(readFileSync(join(rend, 'states.json'), 'utf8'));
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
page.on('pageerror', e => { console.log('[pageerror]', String(e)); process.exitCode = 1; });
await page.goto('file://' + join(here, 'index.html'));
await page.evaluate(([m, root]) => { G.man = m; G.root = root; }, [man, 'file://' + assets + '/']);
const save = (name, url) => { writeFileSync(join(sheetsOut, name), Buffer.from(url.split(',')[1], 'base64')); console.log('wrote', name); };
const NAMES = { '10min': '10 min', '1h': '1 t', '10h': '10 t', '100h': '100 t', stress: 'Syntetisk stresstest (90 baner, alle kontorer, VIP 12)' };
const img = f => 'file://' + f;
// generic grid composer: rows of {label, cells:[{src, cap}]}, each cell scaled to cellW
const compose = (title, sub, rows, cellW) => page.evaluate(async ([title, sub, rows, cellW]) => {
  const load = s => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error(s)); i.src = s; });
  const R = []; for (const r of rows) R.push({ label: r.label, cells: await Promise.all(r.cells.map(async c => ({ ...c, im: await load(c.src) }))) });
  const LW = 150, TH = 80, CAP = 26, G = 14;
  const rowH = R.map(r => Math.max(...r.cells.map(c => c.im.height * cellW / c.im.width)) + CAP);
  const ncol = Math.max(...R.map(r => r.cells.length));
  const W = LW + ncol * (cellW + G) + G, H = TH + rowH.reduce((a, b) => a + b + G, 0) + G;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  x.fillStyle = '#F4F6F8'; x.fillRect(0, 0, W, H); x.fillStyle = '#14213D'; x.font = '800 30px system-ui'; x.fillText(title, 16, 40); x.fillStyle = '#5b6478'; x.font = '600 16px system-ui'; x.fillText(sub, 16, 66);
  let y = TH; R.forEach((r, i) => { x.fillStyle = '#14213D'; x.font = '800 20px system-ui'; r.label.split('\n').forEach((l, k) => x.fillText(l, 14, y + 34 + k * 24));
    r.cells.forEach((c, j) => { const cx = LW + j * (cellW + G), h = c.im.height * cellW / c.im.width; x.fillStyle = '#14213D'; x.font = '700 15px system-ui'; x.fillText(c.cap, cx, y + 18); x.drawImage(c.im, cx, y + CAP, cellW, h); x.strokeStyle = 'rgba(20,33,61,0.15)'; x.strokeRect(cx, y + CAP, cellW, h); });
    y += rowH[i] + G; });
  return cv.toDataURL('image/png');
}, [title, sub, rows, cellW]);

const old = join(repo, 'CLAUDE_REVIEW/visual-grounds/oversigt');
// 1) current game-plot layout vs V2 organic layout (same real states)
save('kontaktark-v2-nu-vs-organisk.png', await compose('Nuværende plot-layout vs. V2 organisk layout – samme rigtige tilstande (seed 7)',
  'Venstre: spillets nuværende plots (V0-oversigt). Midt/højre: V2-mock, hverdag og kampdag. Alt ejet er tegnet; intet er opfundet.',
  ['10min', '1h', '10h', '100h'].map(k => ({ label: NAMES[k], cells: [
    { src: img(join(old, `oversigt-${k}.png`)), cap: 'Nu: spillets plots' },
    { src: img(join(rend, `full-${k}-hverdag.png`)), cap: 'V2: hverdag' },
    { src: img(join(rend, `full-${k}-kampdag.png`)), cap: 'V2: kampdag' }] })), 1000));
// 2) phone portraits: home + overview, hverdag vs kampdag
save('kontaktark-v2-telefon-portraet.png', await compose('V2-mock på telefon (390×844 @2x) – hjem-visning og hele klubben, hverdag vs. kampdag',
  'Samme rigtige tilstande. LOD-trin, figurbudget og culling står i bunden af hvert billede (estimater, ikke målt på enhed).',
  ['10min', '1h', '10h', '100h', 'stress'].map(k => ({ label: NAMES[k].split(' (')[0].replace('Syntetisk stresstest', 'Stress\n(syntetisk)'), cells: [
    { src: img(join(rend, `portrait-${k}-hverdag-home.png`)), cap: 'Hjem · hverdag' }, { src: img(join(rend, `portrait-${k}-kampdag-home.png`)), cap: 'Hjem · kampdag' },
    { src: img(join(rend, `portrait-${k}-hverdag-overview.png`)), cap: 'Hele klubben · hverdag' }, { src: img(join(rend, `portrait-${k}-kampdag-overview.png`)), cap: 'Hele klubben · kampdag' }] })), 340));
// 3) landscape + close-up
save('kontaktark-v2-landskab-og-naer.png', await compose('V2-mock: landskab (844×390 @2x) og nærbillede (LOD close)', '100 t og 10 t. Nærbilledet viser fuld figurdetalje i forpladsen; over budget droppes figurer i stedet for at blive prikker.',
  [{ label: '100 t', cells: [{ src: img(join(rend, 'landscape-100h-hverdag.png')), cap: 'Landskab · hverdag' }, { src: img(join(rend, 'landscape-100h-kampdag.png')), cap: 'Landskab · kampdag' }] },
   { label: '10 t', cells: [{ src: img(join(rend, 'landscape-10h-hverdag.png')), cap: 'Landskab · hverdag' }, { src: img(join(rend, 'landscape-10h-kampdag.png')), cap: 'Landskab · kampdag' }] },
   { label: '100 t\nnær', cells: [{ src: img(join(rend, 'portrait-100h-hverdag-close.png')), cap: 'Nær · hverdag' }, { src: img(join(rend, 'portrait-100h-kampdag-close.png')), cap: 'Nær · kampdag' }] }], 840));
// 4) every purchase visible
const checks = {}; for (const k of Object.keys(STATES)) checks[k] = await page.evaluate(st => check(st), STATES[k]);
writeFileSync(join(rend, 'check.json'), JSON.stringify(checks, null, 1));
const html = `<html><body style="margin:0;font-family:system-ui;background:#F4F6F8;color:#14213D;padding:18px;width:1500px">
<h1 style="margin:0 0 4px;font-size:26px">"Alt købt er synligt" – kontrolark</h1>
<div style="color:#5b6478;font-weight:600;margin-bottom:14px">Ejet liste udledt af spiltilstanden (ikke af layoutet). Grøn = fundet som tegnet sprite og inden for hele-klubben-kameraet (390×844). Tap-mål = antal trykflader i layoutet (inkl. byggegrunde).</div>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">
${Object.entries(checks).map(([k, c]) => `<div style="background:#fff;border-radius:12px;padding:12px"><h2 style="margin:0 0 6px;font-size:18px">${NAMES[k]} · ${c.rows.filter(r => r.ok).length}/${c.rows.length} synlige · ${c.targets} tap-mål</h2>
<table style="border-collapse:collapse;font-size:12.5px;width:100%">${c.rows.map(r => `<tr style="border-top:1px solid #E6E9EE"><td style="padding:3px 4px;color:#5b6478">${r.group}</td><td style="padding:3px 4px;font-weight:700">${r.label}</td><td style="padding:3px 4px">L${r.level}</td><td style="padding:3px 4px;color:#3d4659">${r.drawnAs}</td><td style="padding:3px 6px;font-weight:800;color:${r.ok ? '#147D50' : '#C0392B'}">${r.ok ? 'OK' : 'FEJL'}</td></tr>`).join('')}</table></div>`).join('')}
</div></body></html>`;
const p2 = await browser.newPage({ viewport: { width: 1536, height: 800 } }); await p2.setContent(html);
await p2.screenshot({ path: join(sheetsOut, 'kontrolark-alt-koebt-er-synligt.png'), fullPage: true }); console.log('wrote kontrolark');
for (const [k, c] of Object.entries(checks)) console.log(k, c.rows.filter(r => r.ok).length + '/' + c.rows.length, c.rows.filter(r => !r.ok).map(r => r.label).join(','));
await browser.close();
