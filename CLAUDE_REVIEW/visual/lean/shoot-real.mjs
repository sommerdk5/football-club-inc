// node shoot-real.mjs <A-prototype-dir> <out-dir> [filter]
// Renders the real-progression timeline (portrait 390x844 @2x + landscape 1280x800) and building close-ups,
// in direction A (its own prototype, spec injected via ../src-a/specscene.js) and in A-lean (baked sprites).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const aDir = resolve(process.argv[2]), out = resolve(process.argv[3]), filter = process.argv[4] || ''; mkdirSync(out, { recursive: true });
const specs = JSON.parse(readFileSync(join(here, 'specs.json'), 'utf8'));
const club = JSON.parse(JSON.parse(readFileSync(join(here, '../harness/timeline/state-100h.json'), 'utf8')).save).club; // the simulated club's real identity
const roots = { '/a/': aDir, '/lean/': here };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const server = createServer((req, res) => { const p = decodeURIComponent(new URL(req.url, 'http://x').pathname); const pre = Object.keys(roots).find(k => p.startsWith(k)); const f = pre && join(roots[pre], p.slice(pre.length));
  if (!f || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}`;
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const jobs = [];
for (const sp of specs.filter(s => s.name.startsWith('tl-'))) {
  jobs.push({ sp, vp: { width: 390, height: 844 }, dpr: 2, tag: 'portrait' });
  jobs.push({ sp, vp: { width: 1280, height: 800 }, dpr: 1.5, tag: 'landscape' });
}
for (const sp of specs.filter(s => s.name.startsWith('cu-'))) jobs.push({ sp, vp: { width: 390, height: 520 }, dpr: 2, tag: 'close' });
const stats = [];
for (const { sp, vp, dpr, tag } of jobs) for (const who of ['A', 'lean']) {
  if (filter && !sp.name.includes(filter)) continue;
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: dpr });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
  const focus = sp.focus ? `&focus=${sp.focus}&zoom=${sp.zoom}` : '';
  if (who === 'A') {
    await page.goto(`${base}/a/index.html?stage=${sp.stage}&id=community&ui=none&t=12&name=${encodeURIComponent(club.name)}`);
    await page.waitForFunction(() => window.__ready === true);
    await page.addScriptTag({ url: `${base}/lean/src-a/specscene.js` });
    await page.evaluate(([spec, club]) => {
      IDENTITIES.emerging = { label: 'Emerging club', blurb: '' };
      PALETTES[0] = { ...PALETTES[0], primary: club.primary, secondary: club.secondary };
      proto.state.pal = 0; proto.state.crest = club.crest; proto.state.identity = 'emerging'; proto.state.stage = spec.stage; proto.state.matchday = spec.md;
      proto.rebuild();
      scene = buildSpecScene(spec, R.pal, proto.state.clubName); dirty = true; // eslint-disable-line
      if (spec.focus) proto.focus(spec.focus, spec.zoom);
    }, [sp, club]);
  } else {
    await page.goto(`${base}/lean/prototype/index.html?layout=${sp.name}&ui=none&t=12&p1=${encodeURIComponent(club.primary)}&p2=${encodeURIComponent(club.secondary)}&crest=${club.crest}&name=${encodeURIComponent(club.name)}${focus}`);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  }
  await page.waitForTimeout(1200);
  const file = `${who}-${sp.name}-${tag}.png`; await page.screenshot({ path: join(out, file) });
  stats.push({ who, layout: sp.name, tag, file, errors }); if (errors.length) console.log(who, sp.name, errors[0]);
  await ctx.close();
}
writeFileSync(join(out, `render-real-stats.json`), JSON.stringify({ club, stats }, null, 1));
console.log('done', stats.length, 'renders,', stats.filter(s => s.errors.length).length, 'with errors');
await browser.close(); server.close();
