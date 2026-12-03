// Renders prototype screenshots with Playwright (chromium). Usage: node shoot.js [outDir] [filter]
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || path.join(__dirname, '..', 'screenshots');
const only = process.argv[3];
const url = q => 'file://' + path.join(__dirname, 'index.html') + '?' + q;
const M = { width: 390, height: 844 };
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
  ['20-overview-stage4-desktop', 'stage=4&id=giant&pal=0&ui=1', { width: 1440, height: 900 }],
  ['21-overview-stage4-matchday-desktop', 'stage=4&id=commercial&pal=1&match=1', { width: 1440, height: 900 }],
  ['22-overview-stages-1-3-desktop-s3', 'stage=3&id=community&pal=0', { width: 1440, height: 900 }],
];
(async () => {
  const browser = await chromium.launch();
  for (const [name, q, vp] of shots) {
    if (only && !name.includes(only)) continue;
    const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 2 });
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await page.goto(url(q + '&t=14.2&motion=1'));
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(out, name + '.png') });
    const perf = await page.textContent('#perf');
    console.log(name, perf, errs.length ? 'ERR ' + errs.join(' | ') : '');
    await page.close();
  }
  await browser.close();
})();
