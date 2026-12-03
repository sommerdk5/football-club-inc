// node shoot.mjs <A-prototype-dir> <out-dir>
// Renders direction A and A-lean at the same stages/camera (390x844 @2x, frozen t=12) + measures frame time.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const aDir = resolve(process.argv[2]), out = resolve(process.argv[3]); mkdirSync(out, { recursive: true });
const roots = { '/a/': aDir, '/lean/': here };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const server = createServer((req, res) => { const p = decodeURIComponent(new URL(req.url, 'http://x').pathname); const pre = Object.keys(roots).find(k => p.startsWith(k)); const f = pre && join(roots[pre], p.slice(pre.length));
  if (!f || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}`;
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const shots = [[1, 0], [2, 0], [3, 0], [4, 0], [3, 1], [4, 1]];
const pal = process.env.PAL || '0', crest = process.env.CREST || 'shield', suffix = process.env.SUFFIX || '';
const result = [];
for (const [stage, md] of shots) for (const who of ['A', 'lean']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
  const q = `stage=${stage}&md=${md}&id=talent&pal=${pal}&crest=${crest}&ui=none`;
  const url = who === 'A' ? `${base}/a/index.html?${q}` : `${base}/lean/prototype/index.html?${q}`;
  // 1) live animation: measure JS frame time over 4 s (headless software rendering: relative numbers only)
  await page.goto(url); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await page.waitForTimeout(4500);
  const ms = await page.evaluate(w => { const s = w === 'A' ? window.proto.stats.ms : window.lean.stats.ms; const a = s.slice(10); return { mean: a.reduce((x, y) => x + y, 0) / a.length, p95: a.sort((x, y) => x - y)[Math.floor(a.length * 0.95)] }; }, who);
  const extra = who === 'lean' ? await page.evaluate(() => ({ draws: window.lean.stats.draws, vec: window.lean.stats.vec, loadMs: window.lean.stats.loadMs, uniqueImages: window.lean.stats.images })) : {};
  // 2) frozen screenshot
  await page.goto(url + '&t=12'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await page.waitForTimeout(1500);
  const file = `${who}-s${stage}${md ? '-md' : ''}${suffix}.png`; await page.screenshot({ path: join(out, file) });
  result.push({ who, stage, md, file, frameMsMean: +ms.mean.toFixed(2), frameMsP95: +ms.p95.toFixed(2), ...extra, errors });
  console.log(JSON.stringify(result.at(-1)));
  await ctx.close();
}
writeFileSync(join(out, `render-stats${suffix}.json`), JSON.stringify(result, null, 1));
await browser.close(); server.close();
