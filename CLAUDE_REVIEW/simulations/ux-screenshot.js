// Serverer web-eksporten (/var/tmp/fci-web) statisk og tager screenshots i 390x844 @1x.
// Kør: node CLAUDE_REVIEW/simulations/ux-screenshot.js  (kræver forudgående `npx expo export --platform web --output-dir /var/tmp/fci-web`)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const root = '/var/tmp/fci-web';
const out = path.join(__dirname, '..', 'screenshots');
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.json': 'application/json' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f = f + '.html';
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
srv.listen(8099, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const logs = [];
    page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`));
    page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
    for (const [route, name] of [['/', 'web-landing-index'], ['/squad', 'web-landing-squad']]) {
      await page.goto(`http://localhost:8099${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(out, `${name}.png`) });
      const text = await page.evaluate(() => document.body.innerText);
      console.log(route, '=>', JSON.stringify(text.slice(0, 300)));
    }
    console.log('console:', logs.slice(0, 10));
  } finally { await browser.close(); srv.close(); }
});
