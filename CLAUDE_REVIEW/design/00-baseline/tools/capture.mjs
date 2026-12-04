#!/usr/bin/env node
// Design baseline capture: serves the web export from build-web.mjs, injects game states from
// gen-saves.mjs into localStorage (= AsyncStorage on web) and captures every shot in shots.mjs
// with Playwright at 390x844 CSS px, deviceScaleFactor 2.
//
// Per shot it writes:
//   screens/<id>.png        viewport (what the player sees first), 780x1688 px
//   full/<id>.png           whole scroll content of the active scroll view (1x, CSS px)
//   + a row in inventory.json: scroll height, screens of scrolling, tap targets < 44 pt,
//     smallest font size, page errors, window.confirm texts.
//
//   nice -n 19 node CLAUDE_REVIEW/design/00-baseline/tools/capture.mjs [--only <prefix>]
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHOTS } from './shots.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '..');
const work = process.env.FCI_BASELINE_WORK ?? join(tmpdir(), 'fci-baseline-harness');
const dist = join(work, 'project/dist');
const { states } = JSON.parse(readFileSync(join(work, 'saves.json'), 'utf8'));
const onlyIdx = process.argv.indexOf('--only');
const only = onlyIdx > 0 ? process.argv[onlyIdx + 1] : null;

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = join(dist, p);
  if (!f.startsWith(dist) || !existsSync(f) || statSync(f).isDirectory()) f = join(dist, 'index.html');
  res.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// Runs in the page: finds the active scroll view, its size, tap targets and text sizes.
function measure(opts) {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0; };
  // RN-web portals a Modal to the end of <body>: for modal shots only that subtree counts.
  const modalRoot = opts.modal ? [...document.querySelectorAll('[role="dialog"]')].pop() ?? null : null;
  const scrollers = [...(modalRoot ?? document).querySelectorAll('div')].filter((el) => {
    const s = getComputedStyle(el);
    return /(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 2 && vis(el);
  });
  let sc = null;
  if (scrollers.length) sc = opts.modal ? scrollers[scrollers.length - 1] : scrollers.reduce((a, b) => (b.scrollHeight > a.scrollHeight ? b : a));
  const root = modalRoot ?? document.body;
  const interactive = [...root.querySelectorAll('[role="button"],[role="link"],[role="tab"],[role="switch"],[role="checkbox"],[role="radio"],a[href],button,input,textarea,[tabindex="0"]')]
    .filter((el) => vis(el) && !el.closest('[aria-hidden="true"]'));
  const uniq = interactive.filter((el) => !interactive.some((o) => o !== el && o.contains(el) && o.getAttribute('role') === el.getAttribute('role')));
  const small = uniq.map((el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), label: (el.getAttribute('aria-label') || el.innerText || el.getAttribute('data-testid') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 50), testId: el.getAttribute('data-testid') }; })
    .filter((x) => x.w < 44 || x.h < 44);
  const sizes = {};
  let min = Infinity;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent.trim() || !el || el.closest('svg') || !vis(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    sizes[fs] = (sizes[fs] ?? 0) + 1;
    if (fs < min) min = fs;
  }
  const svgText = [...root.querySelectorAll('svg text')].filter(vis).map((t) => t.getBoundingClientRect().height).filter((h) => h > 0);
  return {
    scrollHeight: sc ? sc.scrollHeight : innerHeight,
    clientHeight: sc ? sc.clientHeight : innerHeight,
    tapTargets: uniq.length,
    smallTargets: small,
    minFont: Number.isFinite(min) ? min : null,
    fontSizes: sizes,
    svgTextMinHeight: svgText.length ? Math.round(Math.min(...svgText) * 10) / 10 : null,
    text: document.body.innerText.slice(0, 300) + ' ... ' + document.body.innerText.slice(-400),
  };
}

const { chromium } = createRequire(import.meta.url)('playwright');
for (const d of ['screens', 'full']) mkdirSync(join(outDir, d), { recursive: true });
const invPath = join(outDir, 'inventory.json');
const previous = existsSync(invPath) ? JSON.parse(readFileSync(invPath, 'utf8')) : [];
const inventory = only ? previous.filter((x) => !x.id.startsWith(only)) : [];
const browser = await chromium.launch();
for (const shot of SHOTS.filter((s) => !only || s.id.startsWith(only))) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const save = shot.state === 'fresh' ? null : states[shot.state];
  if (shot.state !== 'fresh' && !save) throw new Error(`unknown state ${shot.state}`);
  await ctx.addInitScript(([raw, s]) => {
    if (sessionStorage.getItem('fci-baseline-init')) return; // only on the first load of this tab
    sessionStorage.setItem('fci-baseline-init', '1');
    localStorage.clear();
    if (raw) {
      const g = JSON.parse(raw);
      g.lastSeen = Date.now() - (s.offlineSeconds ?? 0) * 1000;
      if (s.patch) Object.assign(g, s.patch);
      localStorage.setItem('club-empire/save/v1', JSON.stringify(g));
    }
    if (!s.notOnboarded) localStorage.setItem('club-empire/onboarded/v1', '1');
  }, [save, { offlineSeconds: shot.offlineSeconds, notOnboarded: shot.notOnboarded || shot.state === 'fresh', patch: shot.patch }]);
  if (shot.mockShop) await ctx.addInitScript(([adFree]) => { globalThis.__FCI_MOCK_IOS_SHOP__ = true; globalThis.__FCI_MOCK_AD_FREE__ = adFree; }, [!!shot.adFree]);
  const page = await ctx.newPage();
  const errors = [];
  const dialogs = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|fetch/i.test(m.text())) errors.push(`console: ${m.text().slice(0, 200)}`); });
  page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${d.message()}`); await d.dismiss(); });
  // The page must never reach the network: only the local static server is allowed.
  await page.route('**/*', (route) => (route.request().url().startsWith(base) ? route.continue() : route.abort()));
  await page.goto(base + shot.route);
  await page.waitForTimeout(shot.wait ?? 2500);
  for (const a of shot.actions ?? []) {
    try {
      if (a.click) await page.getByTestId(a.click).first().click({ timeout: 5000 });
      else if (a.text) await page.getByText(a.text, { exact: a.exact ?? true }).first().click({ timeout: 5000 });
      else if (a.css) await page.locator(a.css).nth(a.nth ?? 0).click({ timeout: 5000 });
      else if (a.role) await page.getByRole('button', { name: a.role }).first().click({ timeout: 5000 });
      else if (a.xy) await page.mouse.click(a.xy[0], a.xy[1]);
      else if (a.fill) await page.getByTestId(a.fill[0]).first().fill(a.fill[1]);
      else if (a.scrollTo) await page.getByTestId(a.scrollTo).first().evaluate((el, block) => el.scrollIntoView({ block }), a.block ?? 'start', { timeout: 5000 });
      else if (a.scrollBy) await page.evaluate((dy) => { const s = [...document.querySelectorAll('div')].filter((el) => /(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 2); s.reduce((x, y) => (y.scrollHeight > x.scrollHeight ? y : x)).scrollBy(0, dy); }, a.scrollBy);
      else if (a.goto) await page.goto(base + a.goto);
      await page.waitForTimeout(a.wait ?? 700);
    } catch (e) {
      errors.push(`action ${JSON.stringify(a)}: ${String(e.message).split('\n')[0]}`);
    }
  }
  const m = await page.evaluate(measure, { modal: !!shot.modal });
  await page.screenshot({ path: join(outDir, 'screens', `${shot.id}.png`) });
  // Full content: grow the viewport by the hidden scroll height so everything is laid out at once.
  const extra = Math.max(0, m.scrollHeight - m.clientHeight);
  if (shot.full !== false && extra > 0) {
    await page.setViewportSize({ width: 390, height: Math.min(844 + extra, 16000) });
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(outDir, 'full', `${shot.id}.png`), scale: 'css' });
  }
  inventory.push({
    id: shot.id, area: shot.area, state: shot.state, route: shot.route, title: shot.title, note: shot.note ?? '',
    kind: shot.mockShop ? 'reconstructed (web render, iOS shop branch with offline mocks)' : 'real web render',
    screen: `screens/${shot.id}.png`, full: shot.full !== false && extra > 0 ? `full/${shot.id}.png` : null,
    scrollHeight: Math.round(m.scrollHeight), visibleHeight: Math.round(m.clientHeight),
    screens: Math.round((m.scrollHeight / m.clientHeight) * 10) / 10,
    tapTargets: m.tapTargets, smallTargets: m.smallTargets.length, smallTargetSamples: m.smallTargets.slice(0, 12),
    minFont: m.minFont, fontSizes: m.fontSizes, svgTextMinHeight: m.svgTextMinHeight,
    dialogs, errors,
  });
  console.log(`${shot.id}: ${shot.route} screens=${(m.scrollHeight / m.clientHeight).toFixed(1)} small=${m.smallTargets.length}/${m.tapTargets} minFont=${m.minFont}${errors.length ? ` ERR ${errors.join(' | ')}` : ''}${dialogs.length ? ` DIALOG ${dialogs.join(' | ')}` : ''}`);
  if (process.env.FCI_DEBUG) console.log(m.text.replace(/\n+/g, ' / ').slice(0, 400));
  await ctx.close();
}
await browser.close();
server.close();
const order = new Map(SHOTS.map((s, i) => [s.id, i]));
inventory.sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999));
writeFileSync(invPath, `${JSON.stringify(inventory, null, 1)}\n`);
console.log(`${inventory.length} shots -> ${invPath}`);
