// Writes SVG masters and renders PNGs (1024 + small review strip) with Playwright/Chromium.
// Usage: node build.js [round]   (round label only affects the review strip file name)
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const round = process.argv[2] || 'r1';
const sets = [require('./concepts')];
try { sets.push(require('./variants')); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }

(async () => {
  const all = Object.assign({}, ...sets);
  fs.mkdirSync(path.join(ROOT, 'svg'), { recursive: true }); fs.mkdirSync(path.join(ROOT, 'png'), { recursive: true });
  for (const [name, fn] of Object.entries(all)) fs.writeFileSync(path.join(ROOT, 'svg', name + '.svg'), fn());
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
  for (const name of Object.keys(all)) {
    await page.goto('file://' + path.join(ROOT, 'svg', name + '.svg'));
    await page.screenshot({ path: path.join(ROOT, 'png', name + '.png'), omitBackground: true });
  }
  // review strip: each concept at 120 and 58 px with iOS mask, on light + dark
  const names = Object.keys(all).filter((n) => !/-(dark|tinted)/.test(n));
  const cell = (n, s) => `<div style="width:${s}px;height:${s}px;border-radius:${s * 0.2237}px;overflow:hidden"><img src="png/${n}.png" style="width:100%;height:100%"></div>`;
  const html = `<html><body style="margin:0;font:13px Inter,sans-serif">${['#E9EDF5', '#15171C'].map((bg) => `<div style="display:flex;gap:26px;padding:16px;background:${bg};align-items:end">${['current', ...names].map((n) => `<div style="display:flex;gap:10px;align-items:end">${n === 'current' ? `<div style="width:120px;height:120px;border-radius:26.8px;overflow:hidden"><img src="../../../artifacts/club-empire/assets/images/icon.png" style="width:100%"></div><div style="width:58px;height:58px;border-radius:13px;overflow:hidden"><img src="../../../artifacts/club-empire/assets/images/icon.png" style="width:100%"></div>` : cell(n, 120) + cell(n, 58)}</div>`).join('')}</div>`).join('')}</body></html>`;
  const strip = path.join(ROOT, `_review-${round}.html`);
  fs.writeFileSync(strip, html);
  await page.setViewportSize({ width: 200 * (names.length + 1) + 40, height: 320 });
  await page.goto('file://' + strip); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(ROOT, 'png', `_review-${round}.png`), fullPage: true });
  fs.unlinkSync(strip);
  await browser.close();
  console.log('ok', names.join(', '));
})();
