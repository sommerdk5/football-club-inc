// Render S1 HTML prototypes to PNG. Usage: nice -n 19 node tools/render.js <html> <out.png> [w] [h] [full]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [html, out, w = 390, h = 844, full, dsf = 2] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dsf });
  page.on('pageerror', e => console.error('PAGEERROR', e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
  await page.goto('file://' + path.resolve(html));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: out, fullPage: !!full });
  await browser.close();
  console.log('ok', out);
})();
