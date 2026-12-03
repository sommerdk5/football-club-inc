// node run.mjs <three-package-dir> <kenney-extract-dir> <out-dir>   (dev demo, not shipped)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const [threeDir, modelsDir, out] = process.argv.slice(2).map(p => resolve(p)); mkdirSync(out, { recursive: true });
const roots = { '/three/': threeDir, '/models/': modelsDir, '/': here };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const server = createServer((req, res) => { const p = decodeURIComponent(new URL(req.url, 'http://x').pathname); const pre = Object.keys(roots).find(k => p.startsWith(k)); const f = join(roots[pre], p.slice(pre.length));
  if (!existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}`;
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
await page.goto(base + '/index.html'); await page.waitForFunction(() => window.__ready === true);
const S = '/models/kenney_city-kit-suburban_2.0/Models/GLB format/', C = '/models/kenney_city-kit-commercial_2.1/Models/GLB format/', V = '/models/kenney_car-kit_3.1/Models/GLB format/';
const list = [];
for (const a of [true, false]) {
  list.push([`house-a${a ? '-Astyle' : '-orig'}`, S + 'building-type-a.glb', 3, a], [`house-f${a ? '-Astyle' : '-orig'}`, S + 'building-type-f.glb', 3, a],
    [`shop-b${a ? '-Astyle' : '-orig'}`, C + 'building-b.glb', 3, a], [`sedan${a ? '-Astyle' : '-orig'}`, V + 'sedan.glb', 0.9, a], [`van${a ? '-Astyle' : '-orig'}`, V + 'van.glb', 0.9, a]);
}
const res = await page.evaluate(l => window.run(l), list);
for (const [k, url] of Object.entries(res)) writeFileSync(join(out, k + '.png'), Buffer.from(url.split(',')[1], 'base64'));
console.log(Object.keys(res).length, 'renders', errs);
await browser.close(); server.close();
