#!/usr/bin/env node
// Builds one PNG contact sheet per area from inventory.json + screens/*.png (Playwright renders an
// HTML grid). Each sheet is kept <= 3 MB by lowering the tile width if needed. Also builds
// contact-sheets/scroll-depth.png: full-content renders side by side at one common scale, with
// a red line at every 844 pt (one phone screen) to show how far each screen scrolls.
//   nice -n 19 node CLAUDE_REVIEW/design/00-baseline/tools/contact-sheets.mjs
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const inv = JSON.parse(readFileSync(join(root, 'inventory.json'), 'utf8'));
const outDir = join(root, 'contact-sheets');
mkdirSync(outDir, { recursive: true });
const AREAS = {
  onboarding: '1 · Onboarding / first-time experience',
  nav: '2 · Navigation & home (Club tab, More, banners)',
  squad: '3 · Squad & youth departments',
  league: '4 · League & match (hub, team pages, tables)',
  business: '5 · Stadium, grounds & business',
  shop: '6 · Shop & monetisation',
};
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();

async function render(html, file, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, deviceScaleFactor: 1 });
  // file:// page so the local screenshots may load (setContent's about:blank cannot read them).
  const tmp = join(tmpdir(), `fci-contact-${process.pid}.html`);
  writeFileSync(tmp, `<!doctype html><meta charset="utf-8">${html}`);
  await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
  return statSync(file).size;
}
const css = `body{margin:0;padding:24px;background:#1b1f27;font-family:Inter,Helvetica,Arial,sans-serif;color:#eee}
h1{font-size:26px;margin:0 0 4px}p.sub{margin:0 0 18px;color:#aab;font-size:14px}
.grid{display:flex;flex-wrap:wrap;gap:18px}.t{background:#2a303b;border-radius:10px;padding:8px}
.t img{display:block;border-radius:6px}.c{font-size:12px;line-height:1.35;margin-top:6px}
.c b{color:#ffd466}.m{color:#9ab;font-size:11px}.r{color:#ff8a7a;font-weight:700}`;

for (const [area, title] of Object.entries(AREAS)) {
  const shots = inv.filter((x) => x.area === area);
  for (const tile of [300, 260, 220, 190]) {
    const cols = Math.min(6, shots.length);
    const width = 48 + cols * (tile + 16 + 18);
    const html = `<style>${css}</style><h1>${esc(title)}</h1><p class="sub">Football Club Inc. 1.2.0 RC (390eac2) · web render 390×844 pt · first screen of each view · ${shots.length} shots</p><div class="grid">${shots.map((x) => `
      <div class="t" style="width:${tile}px"><img src="${pathToFileURL(join(root, x.screen))}" width="${tile}">
      <div class="c"><b>${esc(x.id)}</b><br>${esc(x.title)}${x.kind.startsWith('reconstructed') ? '<br><span class="r">RECONSTRUCTED (mocked iOS store)</span>' : ''}
      <div class="m">state ${esc(x.state)} · ${x.screens} screens · ${x.smallTargets}/${x.tapTargets} targets &lt;44pt · min font ${x.minFont}px</div></div></div>`).join('')}</div>`;
    const file = join(outDir, `${area}.png`);
    const size = await render(html, file, width);
    console.log(`${area}.png tile ${tile}px: ${(size / 1e6).toFixed(2)} MB`);
    if (size <= 3e6) break;
  }
}

// Scroll depth sheet: full-content renders (1x) at one scale.
const deep = inv.filter((x) => x.full && x.screens >= 1.5 && !x.kind.startsWith('reconstructed')).sort((a, b) => b.screens - a.screens);
const pick = deep.filter((x, i, a) => a.findIndex((y) => y.route.split('?')[0] === x.route.split('?')[0] && y.state === x.state && Math.abs(y.screens - x.screens) < 0.2) === i).slice(0, 18);
for (const scale of [0.25, 0.2, 0.16]) {
  const tile = Math.round(390 * scale);
  const html = `<style>${css}.t{position:relative}.ln{position:absolute;left:8px;right:8px;border-top:1px dashed #ff5a5a}</style>
    <h1>Scroll depth (full content of each view, same scale; dashed line = every 844 pt phone screen)</h1>
    <p class="sub">Sorted by depth. Very long lists (e.g. 60-team Academy = ${deep[0]?.screens} screens) are cut at 16 000 pt.</p>
    <div class="grid" style="align-items:flex-start">${pick.map((x) => {
      const h = Math.min(x.scrollHeight + (844 - x.visibleHeight), 16000);
      const lines = Array.from({ length: Math.floor(h / 844) }, (_, i) => `<div class="ln" style="top:${8 + (i + 1) * 844 * scale}px"></div>`).join('');
      return `<div class="t" style="width:${tile}px"><img src="${pathToFileURL(join(root, x.full))}" width="${tile}">${lines}<div class="c" style="font-size:10px"><b>${esc(x.id)}</b><br>${x.screens} screens</div></div>`;
    }).join('')}</div>`;
  const size = await render(html, join(outDir, 'scroll-depth.png'), 48 + pick.length * (tile + 34));
  console.log(`scroll-depth.png scale ${scale}: ${(size / 1e6).toFixed(2)} MB`);
  if (size <= 3e6) break;
}
await browser.close();
