// Render before/after sheets. Usage: nice -n 19 node tools/render-compare.js
const { chromium } = require('playwright'); const path = require('path');
const map = { club: '04-foer-efter-club-home', squad: '05-foer-efter-squad-senior', player: '06-foer-efter-spillerkort', shop: '07-foer-efter-shop' };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 2 });
  for (const [k, out] of Object.entries(map)) {
    await p.goto('file://' + path.resolve('src/compare.html') + '?k=' + k);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    await p.screenshot({ path: `png/${out}.png`, fullPage: true }); console.log('ok', out);
  }
  await b.close();
})();
