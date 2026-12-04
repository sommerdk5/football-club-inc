// Renders HTML strings to PNG (390x844 @2x) with Playwright; one browser at a time.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const OUT = path.resolve(__dirname, '..');

async function renderAll(shots) {
  const browser = await chromium.launch();
  const metrics = {};
  try {
    for (const s of shots) {
      const file = path.join(__dirname, 'html', s.name + '.html');
      fs.writeFileSync(file, s.html);
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: s.scale || 2 });
      const pg = await ctx.newPage();
      await pg.goto('file://' + file);
      await pg.evaluate(() => document.fonts.ready);
      const m = await pg.evaluate(() => {
        const body = document.querySelector('.body');
        const ph = document.querySelector('.phone');
        const rows = [...document.querySelectorAll('.prow,.trow')];
        const vis = rows.filter(r => { const b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= 760; }).length;
        const fonts = [...document.querySelectorAll('.phone *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !e.closest('.proto') && !e.closest('.ann'))
          .map(e => parseFloat(getComputedStyle(e).fontSize));
        return { phoneH: ph.getBoundingClientRect().height, bodyScroll: body ? body.scrollHeight : null, rowsVisible: vis, rows: rows.length, minFont: Math.min(...fonts) };
      });
      metrics[s.name] = m;
      const outFile = path.join(OUT, s.dir || 'screens', s.name + '.png');
      if (s.tall) await pg.locator('.phone').screenshot({ path: outFile });
      else await pg.screenshot({ path: outFile });
      await ctx.close();
      console.log('rendered', s.name, JSON.stringify(m));
    }
  } finally { await browser.close(); }
  return metrics;
}
module.exports = { renderAll, OUT };
