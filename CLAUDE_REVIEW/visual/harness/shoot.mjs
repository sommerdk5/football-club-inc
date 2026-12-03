import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
const dist = resolve('dist'), out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json' };
const server = createServer((req, res) => { const p = decodeURIComponent(new URL(req.url, 'http://x').pathname); let f = join(dist, p);
  if (!f.startsWith(dist) || !existsSync(f) || statSync(f).isDirectory()) f = join(dist, 'index.html');
  res.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const { chromium } = createRequire(process.env.NODE_PATH + '/')('playwright');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const saves = JSON.parse(readFileSync('saves.json', 'utf8'));
const stats = [];
for (const sc of saves) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([save]) => { const g = JSON.parse(save); g.lastSeen = Date.now(); localStorage.setItem('club-empire/save/v1', JSON.stringify(g)); localStorage.setItem('club-empire/onboarded/v1', '1'); }, [sc.save]);
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(base + '/'); await page.waitForTimeout(5000);
  await page.screenshot({ path: join(out, `${sc.key}-home.png`) });
  const count = async () => page.evaluate(() => ({ svgNodes: document.querySelectorAll('svg *').length, images: document.querySelectorAll('svg image').length }));
  const home = await count();
  const btn = page.getByLabel('Show whole club');
  let whole = null;
  if (await btn.count()) { await btn.first().click(); await page.waitForTimeout(1500); await page.screenshot({ path: join(out, `${sc.key}-whole.png`) }); whole = await count(); }
  const zin = page.getByLabel('Zoom in');
  if (await zin.count()) { await page.getByLabel('Home view').first().click(); await page.waitForTimeout(500); await zin.first().click(); await page.waitForTimeout(400); await zin.first().click(); await page.waitForTimeout(1500); await page.screenshot({ path: join(out, `${sc.key}-zoom.png`) }); }
  stats.push({ key: sc.key, home, whole, errors: errors.slice(0, 3) });
  await ctx.close();
}
writeFileSync(join(out, 'render-stats.json'), JSON.stringify(stats, null, 2));
console.log(JSON.stringify(stats, null, 1));
await browser.close(); server.close();
