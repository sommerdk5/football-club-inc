// Render all F-samlet screens: proto/<id>.html -> png/<id>.png (390x844 @2x) + metrics.json (DOM measurements).
// Run: cd F-samlet && nice -n 19 node src/render.js [filter]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const MODS = ['screens-h', 'screens-home', 'screens-squad', 'screens-stadium', 'screens-match', 'screens-history', 'screens-shop', 'screens-a11y'];
const filter = process.argv[2];

const MEASURE = () => {
  let min = 99, minEl = ''; const hist = {};
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('.proto') || el.closest('.tabbar') || el.closest('svg') || el.closest('.illus') || el.closest('.status')) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const f = parseFloat(getComputedStyle(el).fontSize);
    if (f < min) { min = f; minEl = el.textContent.trim().slice(0, 30); }
    hist[f] = (hist[f] || 0) + 1;
  }
  const targets = [...document.querySelectorAll('.btn,.pill,.mini-md,.gear,.seg span,.w-exp,.tab,.act,.sw,.back,.row,.tap,.dseg div')].filter(e => !e.closest('.proto'));
  const small = targets.filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5); })
    .map(e => ({ cls: e.className, w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height), t: e.textContent.trim().slice(0, 30) }));
  const hudEl = document.querySelector('.hud');
  const hud = hudEl ? { kind: hudEl.dataset.hud, h: Math.round(hudEl.getBoundingClientRect().height) } : null;
  return { minFont: min, minEl, fontHist: hist, targets: targets.length, smallTargets: small.length, small, hud };
};

(async () => {
  const browser = await chromium.launch();
  const metrics = fs.existsSync(path.join(ROOT, 'metrics.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'metrics.json'))) : {};
  for (const m of MODS) {
    if (!fs.existsSync(path.join(__dirname, m + '.js'))) continue;
    const S = require('./' + m);
    for (const [id, fn] of Object.entries(S)) { if (!id.includes('-')) continue;
      if (filter && !id.includes(filter)) continue;
      const file = path.join(ROOT, 'proto', id + '.html');
      fs.writeFileSync(file, fn());
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      const p = await ctx.newPage();
      await p.goto('file://' + file); await p.waitForLoadState('load'); await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: path.join(ROOT, 'png', id + '.png') });
      metrics[id] = await p.evaluate(MEASURE);
      await ctx.close();
      const mm = metrics[id];
      console.log(id.padEnd(34), 'hud', mm.hud ? mm.hud.kind + ':' + mm.hud.h : '-', 'min', mm.minFont, mm.minFont < 12 ? '<<' + mm.minEl : '', 'small', mm.smallTargets + '/' + mm.targets, mm.small.slice(0, 3).map(x => `${x.t}(${x.w}x${x.h})`).join(' '));
    }
  }
  fs.writeFileSync(path.join(ROOT, 'metrics.json'), JSON.stringify(metrics, null, 1));
  await browser.close();
})();
