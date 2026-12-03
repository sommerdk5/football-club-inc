// node shoot.mjs -> renders/hybrid-*.png with exactly the same viewports/params as ../lean/shoot-real.mjs (so rows line up
// with ../lean/renders/{closeups,timeline}/A-* and lean-*). Also renders a phone-zoom crop set (overview at cam.z of the app).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '..'), out = join(here, 'renders'); mkdirSync(out, { recursive: true });
const specs = JSON.parse(readFileSync(join(root, 'lean/specs.json'), 'utf8')).filter(s => /^(tl-100h|cu-clubhouse-L\d|cu-stand-L\d)$/.test(s.name));
const club = JSON.parse(JSON.parse(readFileSync(join(root, 'harness/timeline/state-100h.json'), 'utf8')).save).club;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}`;
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const jobs = [];
for (const sp of specs) {
  if (sp.name.startsWith('tl-')) { jobs.push({ sp, vp: { width: 390, height: 844 }, dpr: 2, tag: 'portrait' }); jobs.push({ sp, vp: { width: 1280, height: 800 }, dpr: 1.5, tag: 'landscape' }); }
  else jobs.push({ sp, vp: { width: 390, height: 520 }, dpr: 2, tag: 'close' });
}
// phone-zoom check: same buildings at the app's normal (not max) zoom, for lean and hybrid
for (const sp of specs.filter(s => s.name.startsWith('cu-'))) jobs.push({ sp, vp: { width: 390, height: 520 }, dpr: 3, tag: 'phonezoom', zoom: 0.6 });
for (const { sp, vp, dpr, tag, zoom } of jobs) for (const who of tag === 'phonezoom' ? ['lean', 'hybrid'] : ['hybrid']) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: dpr });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
  const focus = sp.focus ? `&focus=${sp.focus}&zoom=${zoom || sp.zoom}` : '';
  const dir = who === 'lean' ? 'lean/prototype' : 'hybrid/prototype';
  await page.goto(`${base}/${dir}/index.html?layout=${sp.name}&ui=none&t=12&p1=${encodeURIComponent(club.primary)}&p2=${encodeURIComponent(club.secondary)}&crest=${club.crest}&name=${encodeURIComponent(club.name)}${focus}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(out, `${who}-${sp.name}-${tag}.png`) });
  if (errors.length) console.log(who, sp.name, errors[0]);
  await ctx.close();
}
console.log('done', jobs.length); await browser.close(); server.close();
