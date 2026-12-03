// Stage 1-4 overview from REAL timeline states (claude/visual-research harness/timeline, seed 7, real engine + autopilot).
// node tools/grounds-art/view/overview.mjs <layouts.json> <outDir>
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const assets = resolve(here, '../../../assets/grounds-v2/');
const L = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const outDir = resolve(process.argv[3]); mkdirSync(outDir, { recursive: true });
const man = JSON.parse(readFileSync(join(assets, 'sprite-manifest.json'), 'utf8'));
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
page.on('pageerror', e => { console.log('[pageerror]', String(e)); process.exitCode = 1; });
await page.goto('file://' + join(here, 'sheet.html'));
await page.evaluate(([m, root]) => { G.man = m; G.root = root; }, [man, 'file://' + assets + '/']);
const render = (lay, Z, title) => page.evaluate(async ([lay, Z, title]) => {
  const b = lay.bounds, pad = 30, W = Math.ceil((b.x1 - b.x0) * Z + pad * 2), H = Math.ceil((b.y1 - b.y0) * Z + pad * 2 + 50);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(W / 2, H * 0.35, 10, W / 2, H * 0.35, W * 0.8); g.addColorStop(0, '#E9F1DC'); g.addColorStop(1, '#9FC4BD'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#14213D'; ctx.font = '800 22px system-ui'; ctx.fillText(title, 16, 32);
  ctx.save(); ctx.translate(pad - b.x0 * Z, pad + 50 - b.y0 * Z); ctx.scale(Z, Z);
  const pal = { ...lay.club, short: lay.club.short || lay.club.name };
  for (const gp of lay.ground) { ctx.beginPath(); gp.pts.forEach(([x, y, z], i) => { const [a, c] = proj(x, y); i ? ctx.lineTo(a, c - z) : ctx.moveTo(a, c - z); }); ctx.closePath(); ctx.fillStyle = gp.fill; ctx.fill(); }
  const DEPT = ['#F4C430', '#FF8A3D', '#E4482F', '#4F7CFF', '#14213D'];
  for (const it of lay.items) {
    const m = G.man[it.key], o = m.origin || [0, 0]; const [gx, gy] = proj(it.x - o[0], it.y - o[1]);
    await drawSprite(ctx, it.key, gx, gy, pal);
    if (it.key.startsWith('pitch.')) { for (let i = 0; i < 6; i++) { const [px, py] = proj(it.x + 1 + (i * 37 % 40) / 10, it.y + 1.2 + (i * 53 % 60) / 10); await drawActor(ctx, `person_${i % 3}_${i % 5}`, px, py, { shirt: DEPT[(i + it.x) % 5 | 0] || DEPT[0], shorts: '#14213D' }); } }
  }
  ctx.restore(); return cv.toDataURL('image/png');
}, [lay, Z, title]);
const names = { '10min': '10 min · trin 1', '1h': '1 t · trin 2', '10h': '10 t · trin 2 (stadion bygget)', '100h': '100 t · trin 4' };
const parts = [];
for (const k of ['10min', '1h', '10h', '100h']) { const url = await render(L[k], 1.0, `${names[k]} – ${L[k].items.length} sprites (rigtig tilstand, seed 7)`); writeFileSync(join(outDir, `oversigt-${k}.png`), Buffer.from(url.split(',')[1], 'base64')); parts.push(url); console.log('wrote', k); }
for (const k of ['100h-md', '100h-showcase-md']) { const url = await render(L[k], 1.6, k === '100h-md' ? '100 t · trin 4 · kampdag (publikum, flodlys tændt)' : '100 t · trin 4 · kampdag + showcase (alle kontorer + VIP L4, som V0-spikens stresstest)'); writeFileSync(join(outDir, `oversigt-${k}.png`), Buffer.from(url.split(',')[1], 'base64')); console.log('wrote', k); }
const grid = await page.evaluate(async parts => { const imgs = await Promise.all(parts.map(u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; }))); const cw = Math.max(...imgs.map(i => i.width)), ch = Math.max(...imgs.map(i => i.height)); const c = document.createElement('canvas'); c.width = cw * 2; c.height = ch * 2 + 46; const x = c.getContext('2d'); x.fillStyle = '#F4F6F8'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#14213D'; x.font = '800 28px system-ui'; x.fillText('Trin 1–4 fra rigtige tidslinje-tilstande (10 min / 1 t / 10 t / 100 t) – A + C-katalog på spillets plots', 16, 34); imgs.forEach((im, i) => x.drawImage(im, (i % 2) * cw, 46 + Math.floor(i / 2) * ch)); return c.toDataURL('image/png'); }, parts);
writeFileSync(join(outDir, 'kontaktark-trin-1-4-oversigt.png'), Buffer.from(grid.split(',')[1], 'base64'));
await browser.close();
