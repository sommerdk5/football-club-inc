// Render every .phone[id] in the given HTML files to ../screens/<id>.png (390x844 @2x),
// and every .sheet-page[id] to ../sheets/<id>.png. One browser, sequential. Run with nice -n 19.
import { createRequire } from 'node:module';
import path from 'node:path';
import { HERE } from './lib.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const files = process.argv.slice(2);
const browser = await chromium.launch();
for (const f of files) {
  const scale = f.includes('sheet') ? Number(process.env.SHEET_SCALE || 1) : 2;
  const ctx = await browser.newContext({ deviceScaleFactor: scale, viewport: { width: 1400, height: 1000 } });
  const page = await ctx.newPage();
  await page.goto('file://' + path.join(HERE, f));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const els = await page.$$('.phone[id], .sheet-page[id]');
  for (const el of els) {
    const id = await el.getAttribute('id');
    const isSheet = await el.evaluate((e) => e.classList.contains('sheet-page'));
    const out = path.join(HERE, '..', isSheet ? 'sheets' : 'screens', id + '.png');
    await el.screenshot({ path: out });
    console.log('wrote', path.relative(path.join(HERE, '..'), out));
  }
  await ctx.close();
}
await browser.close();
