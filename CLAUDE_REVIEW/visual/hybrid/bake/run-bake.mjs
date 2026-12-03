// node run-bake.mjs [hy=1|0] -> hy=1 writes ../prototype/assets/{sprites/*.png, manifest.json}; hy=0 only times plain A-lean on the same specs.
// Specs: tl-100h (stage-4 overview) + clubhouse and stand close-ups L1-L4 from ../../lean/specs.json.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync, rmSync, readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const hy = (process.argv[2] || 'hy=1') !== 'hy=0';
const out = resolve(here, hy ? '../prototype/assets' : '../renders/_lean-timing');
rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, 'sprites'), { recursive: true });
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage();
page.on('pageerror', e => console.log('[pageerror]', String(e)));
await page.goto('file://' + join(here, 'bake.html') + `?id=emerging&hy=${hy ? 1 : 0}`);
const want = /^(tl-100h|cu-clubhouse-L\d|cu-stand-L\d)$/;
const specs = JSON.parse(readFileSync(resolve(here, '../../lean/specs.json'), 'utf8')).filter(s => want.test(s.name));
const res = await page.evaluate(sp => window.bakeSome(sp), specs);
let bytes = 0, files = 0; const per = {};
const writeUrl = (name, url) => { const b = Buffer.from(url.split(',')[1], 'base64'); if (hy) writeFileSync(join(out, 'sprites', name), b); bytes += b.length; files++; return { path: 'sprites/' + name, n: b.length }; };
const pack = (id, sp) => ({ ...sp, hash: undefined, frames: sp.frames.map((fr, i) => Object.fromEntries(Object.entries(fr).map(([k, url]) => { const r = writeUrl(`${id}_${i}_${k}.png`, url); per[id] = (per[id] || 0) + r.n; return [k, r.path]; }))) });
const manifest = { identity: res.identity, layouts: res.layouts, sprites: {}, actors: {}, validation: res.validation };
for (const [h, sp] of Object.entries(res.sprites)) manifest.sprites[h] = pack(h, sp);
for (const [k, sp] of Object.entries(res.actors)) manifest.actors[k] = pack('a_' + k, sp);
// per-building PNG bytes (K+P+S layers) for the focused building in each close-up
const focusBytes = {};
for (const L of res.layouts) { const f = L.name.startsWith('cu-stand') ? /^stand/ : /^clubhouse$/; const ids = L.statics.filter(s => s.id && f.test(s.id)).map(s => s.s); focusBytes[L.name] = { sprites: ids.length, KB: +(ids.reduce((a, h) => a + (per[h] || 0), 0) / 1024).toFixed(1), bakeMs: L.bakeMs }; }
if (hy) writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest));
const stats = { hy, bakeMs: res.ms, layouts: res.layouts.length, sprites: Object.keys(res.sprites).length, files, MB: +(bytes / 1048576).toFixed(2), hyCalls: res.hyCalls, validation: { ...res.validation, pixelsOff: res.validation.pixelsOff.length }, focus: focusBytes };
writeFileSync(resolve(here, `../renders/bake-stats-${hy ? 'hybrid' : 'lean'}.json`), JSON.stringify(stats, null, 1));
console.log(JSON.stringify(stats, null, 1));
await browser.close();
if (!hy) rmSync(out, { recursive: true, force: true });
