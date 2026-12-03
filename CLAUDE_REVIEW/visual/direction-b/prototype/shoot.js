// Renders all direction-B screenshots with Playwright (Chromium). Usage: NODE_PATH=$(npm root -g) node shoot.js [filter]
// Output is JPEG (q88) to keep the folder small; overviews are rendered at DPR 1, phone shots at DPR 2 (390x844 -> 780x1688).
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'screenshots');
const only = process.argv[2];
const url = q => 'file://' + path.join(__dirname, 'index.html') + '?' + q;
const M = { width: 390, height: 844 }, D = { width: 1440, height: 900, dpr: 1 }, SQ = { width: 600, height: 600 };
const shots = [
  ['01-stage1-grassroots-day', 'stage=1&id=community&pal=0', M],
  ['02-stage2-growing-day', 'stage=2&id=talent&pal=0', M],
  ['03-stage3-professional-day', 'stage=3&id=talent&pal=0', M],
  ['04-stage4-empire-day', 'stage=4&id=talent&pal=0', M],
  ['05-stage1-grassroots-matchday', 'stage=1&id=community&pal=0&match=1', M],
  ['06-stage2-growing-matchday', 'stage=2&id=talent&pal=0&match=1', M],
  ['07-stage3-professional-matchday', 'stage=3&id=talent&pal=0&match=1', M],
  ['08-stage4-empire-matchday', 'stage=4&id=talent&pal=0&match=1', M],
  ['09-identity-community-stage3', 'stage=3&id=community&pal=2&cx=13&cy=15&z=1.0', M],
  ['10-identity-commercial-stage3', 'stage=3&id=commercial&pal=1&cx=13&cy=15&z=1.0', M],
  ['11-identity-giant-stage3', 'stage=3&id=giant&pal=4&cx=10&cy=12&z=0.95', M],
  ['12-colour-royalblue-stage3-matchday', 'stage=3&id=academy&pal=1&crest=round&match=1', M],
  ['13-colour-amber-stage3', 'stage=3&id=academy&pal=3&crest=badge', M],
  ['14-building-tap-clubhouse-zoom', 'stage=2&id=talent&pal=0&sel=clubhouse&cx=17&cy=8&z=2.4', M],
  ['15-building-preview-academy-zoom', 'stage=3&id=academy&pal=2&sel=academy&preview=1&cx=24.5&cy=8&z=2.2', M],
  ['16-stage4-winter-commercial', 'stage=4&id=commercial&pal=4&season=winter', M],
  ['17-stage2-autumn-academy', 'stage=2&id=academy&pal=2&season=autumn', M],
  ['20-overview-stage4-desktop', 'stage=4&id=giant&pal=0&ui=1', D],
  ['21-overview-stage4-matchday-desktop', 'stage=4&id=commercial&pal=1&match=1', D],
  ['22-overview-stage3-desktop', 'stage=3&id=community&pal=0', D],
];
// timeline: the same club (real engine, seed 7) after 10 min / 1 h / 10 h / 100 h
for (const k of ['10min', '1h', '10h', '100h']) {
  shots.push([`timeline/tl-${k}-portrait`, `state=${k}&ui=0`, M]);
  shots.push([`timeline/tl-${k}-landscape`, `state=${k}&ui=0`, D]);
}
shots.push(['timeline/tl-100h-matchday-portrait', 'state=100h&ui=0&match=1', M]);
// close-ups: building x upgrade level
const CU = { clubhouse: [1, 2, 3, 4], stadium: [1, 2, 3, 4], academy: [1, 2, 3, 4], training: [1, 2, 3, 4], shop: [1, 2, 3, 4], offices: [2, 3, 4], hq: [4] };
for (const [b, lv] of Object.entries(CU)) for (const l of lv) shots.push([`closeups/${b}-L${l}`, `closeup=${b}&lvl=${l}`, SQ]);
(async () => {
  const browser = await chromium.launch();
  for (const [name, q, vp] of shots) {
    if (only && !name.includes(only)) continue;
    fs.mkdirSync(path.dirname(path.join(OUT, name)), { recursive: true });
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr || 2 });
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await page.goto(url(q + '&t=14.2&motion=1'));
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 88 });
    const perf = await page.textContent('#perf');
    console.log(name, perf, errs.length ? 'ERR ' + errs.join(' | ') : '');
    await page.close();
  }
  await browser.close();
})();
