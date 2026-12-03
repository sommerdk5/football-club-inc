// Runs the three.js bake page headless (local static server, no network) and writes the atlas + a preview screenshot.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = __dirname, out = path.join(root, 'out'); fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1', async () => {
  const port = srv.address().port, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 1500 }, deviceScaleFactor: 1 }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => console.log('console', m.text()));
  await p.goto(`http://127.0.0.1:${port}/bake.html`); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const d = await p.evaluate(() => window.__atlas); fs.writeFileSync(path.join(out, 'clubhouse-atlas.png'), Buffer.from(d.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(out, 'clubhouse-atlas.json'), JSON.stringify(await p.evaluate(() => window.__frames), null, 1));
  await p.screenshot({ path: path.join(out, 'pipeline-preview.png'), fullPage: true }); await b.close(); srv.close(); console.log('ok');
});
