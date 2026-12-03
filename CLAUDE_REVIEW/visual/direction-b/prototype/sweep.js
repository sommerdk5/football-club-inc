// Regression sweep: every stage x identity x matchday combo (live clock AND frozen clocks), every timeline state, every close-up.
// Fails on any pageerror / console error, or if a building expected from buildWorld() is not in the baked object list.
// Usage: node sweep.js   (needs global playwright: NODE_PATH=$(npm root -g))
const { chromium } = require('playwright');
const path = require('path');
const base = 'file://' + path.join(__dirname, 'index.html') + '?';
const IDS = ['balanced', 'talent', 'academy', 'community', 'commercial', 'giant'];
(async () => {
  const browser = await chromium.launch();
  let fails = 0, n = 0;
  const extra = (process.argv[2] || '').trim();
  const jobs = [];
  for (const stage of [1, 2, 3, 4]) for (const id of IDS) for (const match of [0, 1]) for (const tq of ['', '&t=0', '&t=37.9', '&t=1234.5']) jobs.push(`stage=${stage}&id=${id}&match=${match}${tq}`);
  for (const st of ['10min', '1h', '10h', '100h']) for (const match of [0, 1]) for (const tq of ['', '&t=14.2']) jobs.push(`state=${st}&match=${match}${tq}`);
  for (const q of jobs) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await page.goto(base + q + extra); const tq = q.includes('&t=') ? 't' : '';
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    await page.waitForTimeout(tq ? 150 : 1200);
    const r = await page.evaluate(() => {
      const want = buildWorld(S.stage, S.ident, {}, curView()).ents.filter(e => e.id && !e.flat).map(e => e.id);
      const have = new Set(B.objs.map(e => e.id).concat(B.W.ents.filter(e => e.flat).map(e => e.id)));
      return { missing: [...new Set(want)].filter(i => !have.has(i)), count: B.objs.length };
    });
    n++;
    if (errs.length || r.missing.length) { fails++; console.log('FAIL', q, errs.join(' | '), r.missing.join(',')); }
    await page.close();
  }
  // close-up mode: every building x level
  for (const b of ['clubhouse', 'stadium', 'academy', 'training', 'shop', 'offices', 'food', 'parking', 'lockers', 'hq']) for (const l of [1, 2, 3, 4]) {
    const page = await browser.newPage({ viewport: { width: 400, height: 400 } }); const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await page.goto(base + `closeup=${b}&lvl=${l}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 }); n++;
    if (errs.length) { fails++; console.log('FAIL closeup', b, l, errs.join(' | ')); } await page.close();
  }
  console.log(`${n} loads, ${fails} failures`);
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
