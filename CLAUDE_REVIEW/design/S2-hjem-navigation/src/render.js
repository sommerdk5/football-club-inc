// Render S2 prototypes: 390x844 @2x first screen, 1x full length, and metrics.json.
// Run: nice -n 19 node src/render.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const S = require('./screens');
const ROOT = path.resolve(__dirname, '..');

const MEASURE = () => {
  const sc = document.querySelector('.scroll');
  const screens = sc ? sc.scrollHeight / sc.clientHeight : 1;
  // text size: every element with its own non-empty text, excluding the PROTOTYPE label and the native tab bar
  let min = 99; const hist = {};
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('.proto') || el.closest('.tabbar') || el.closest('svg')) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const f = parseFloat(getComputedStyle(el).fontSize); min = Math.min(min, f); hist[f] = (hist[f] || 0) + 1;
  }
  const targets = [...document.querySelectorAll('.btn,.pill,.mini-md,.seg span,.w-exp,.row,.tab,.sw')].filter(e => !e.closest('.proto'));
  const small = targets.filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); })
    .map(e => ({ cls: e.className, w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height), t: e.textContent.trim().slice(0, 30) }));
  const vis = sc ? sc.clientHeight : 0;
  return { screens: +screens.toFixed(2), scrollHeight: sc ? sc.scrollHeight : 0, visibleHeight: vis, minFont: min, fontHist: hist, targets: targets.length, smallTargets: small.length, small };
};

(async () => {
  const browser = await chromium.launch();
  const metrics = {};
  const all = [...Object.entries(S.after).map(([k, f]) => ['after', k, f]), ...Object.entries(S.onboarding).map(([k, f]) => ['onboarding', k, f])];
  for (const [group, name, fn] of all) {
    const html = fn();
    const file = path.join(ROOT, 'proto', `${name}.html`);
    fs.writeFileSync(file, html);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.goto('file://' + file); await p.waitForLoadState('load');
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(ROOT, 'png', group, `${name}.png`) });
    metrics[name] = await p.evaluate(MEASURE);
    await ctx.close();
    if (group === 'after') {
      const c2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
      const p2 = await c2.newPage();
      await p2.goto('file://' + file); await p2.evaluate(() => { document.body.classList.add('full'); return document.fonts.ready; });
      fs.mkdirSync(path.join(ROOT, 'png', 'full'), { recursive: true });
      await p2.screenshot({ path: path.join(ROOT, 'png', 'full', `${name}.png`), fullPage: true });
      await c2.close();
    }
    console.log(name, metrics[name].screens, 'min', metrics[name].minFont, 'small', metrics[name].smallTargets + '/' + metrics[name].targets);
  }
  fs.writeFileSync(path.join(ROOT, 'metrics.json'), JSON.stringify(metrics, null, 1));
  await browser.close();
})();
