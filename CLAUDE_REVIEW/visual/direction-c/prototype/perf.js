// Render-cost matrix: draw calls / triangles / instances per stage, matchday on/off, and renderer options.
// Numbers come from three.js renderer.info (includes the shadow-map pass). FPS in headless SwiftShader is NOT device FPS.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const URL0 = 'file://' + path.resolve(__dirname, 'index.html');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const rows = [];
  for (const stage of [1, 2, 3, 4]) for (const match of [0, 1]) for (const [mode, q] of [['batched+shadows', ''], ['batched, no shadows', '&shadows=0'], ['unbatched+shadows', '&batch=0']]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.goto(`${URL0}?stage=${stage}&match=${match}&time=${match ? 'night' : 'day'}&t=12&zoom=1${q}`);
    await page.waitForFunction(() => window.__ready); await page.waitForTimeout(2500);
    const i = await page.evaluate(() => window.__info());
    rows.push({ stage, match: !!match, mode, calls: i.calls, tris: i.tris, instances: i.instances });
    console.log(stage, match, mode, i.calls, i.tris, i.instances);
    await page.close();
  }
  fs.writeFileSync(path.resolve(__dirname, '../screenshots/perf-matrix.json'), JSON.stringify(rows, null, 2));
  await browser.close();
})();
