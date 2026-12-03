// Regression sweep (direction C): every stage x identity x matchday x time, every timeline state, every close-up.
// Fails on any pageerror / console error, or if a building with level > 0 in world.ctx.L has no pick entry (= not built).
// Usage: NODE_PATH=$(npm root -g) node sweep.js
const { chromium } = require('playwright');
const path = require('path');
const base = 'file://' + path.join(__dirname, 'index.html') + '?';
const IDS = ['balanced', 'talent', 'academy', 'community', 'commercial', 'giant'];
const KEYS = ['stadium', 'clubhouse', 'academy', 'parking', 'shop', 'food', 'hq', 'performance', 'recruitment', 'hotel', 'community', 'plaza'];
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const jobs = [];
  for (const stage of [1, 2, 3, 4]) for (const id of IDS) for (const m of [0, 1]) jobs.push(`stage=${stage}&id=${id}&match=${m}&time=${m ? 'night' : 'day'}`);
  for (const st of ['10min', '1h', '10h', '100h']) for (const m of [0, 1]) jobs.push(`state=${st}&match=${m}&time=${m ? 'dusk' : 'day'}`);
  for (const k of [...KEYS, 'training']) for (const l of [1, 2, 3, 4]) jobs.push(`closeup=${k}&lvl=${l}`);
  let fails = 0;
  for (const q of jobs) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await page.goto(base + q + '&t=12');
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await page.waitForTimeout(700);
    const r = await page.evaluate(KEYS => { const { keys, L } = window.__picks(); if (!L || location.search.includes('closeup')) return { missing: keys.length ? [] : ['(nothing built)'] }; const miss = KEYS.filter(k => L[k] > 0 && !keys.includes(k)); if (L.trainingCount > 0 && !keys.includes('training')) miss.push('training'); return { missing: miss }; }, KEYS);
    if (errs.length || r.missing.length) { fails++; console.log('FAIL', q, errs.join(' | '), r.missing.join(',')); }
    await page.close();
  }
  console.log(`${jobs.length} loads, ${fails} failures`);
  await browser.close(); process.exit(fails ? 1 : 0);
})();
