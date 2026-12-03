// Contact sheets for every catalog entry at every tier. node tools/grounds-art/view/sheets.mjs <outDir>
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const assets = resolve(here, '../../../assets/grounds-v2/');
const outDir = resolve(process.argv[2] || join(here, '../../../../../CLAUDE_REVIEW/visual-grounds/sheets'));
mkdirSync(outDir, { recursive: true });
const man = JSON.parse(readFileSync(join(assets, 'sprite-manifest.json'), 'utf8'));
const NAVY_GOLD = { primary: '#1E3F7A', secondary: '#F2B705', crest: 'shield', short: 'Riverside' };
const T = [1, 2, 3, 4];
const row = (label, key, caps) => ({ label, cells: T.map(t => man[`${key}.t${t}`] ? { key: `${key}.t${t}`, cap: `L${t} ${man[`${key}.t${t}`].label}` } : null) });
const sheets = [
  { file: '01-kerne-klubhus-omklaedning-akademi.png', title: 'Kernebygninger L1–4 (A + C) – klubhus, omklædning, akademi', zoom: 2.2, rows: [row('Klubhus\nclubhouse', 'clubhouse'), row('Omklædning\nlockers', 'lockers'), row('Akademi\nacademy', 'academy')] },
  { file: '02-service-shop-mad-parkering.png', title: 'Service L1–4 – fanshop, mad, parkering', zoom: 2.2, rows: [row('Fanshop\nshop (2×2)', 'shop'), row('Mad & drikke\nfood (2×2)', 'food'), row('Parkering\nparking (8×d)', 'parking')] },
  { file: '03-nye-smaabygninger.png', title: 'NYE sprites L1–4 – VIP, SoMe-center, toiletter, stewards, marketing-stand', zoom: 2.6, rows: [row('VIP-boks\nvip (2,4×0,7)', 'vip'), row('SoMe-center\nsocial (2×2)', 'social'), row('Toiletter\ntoilets (2×2)', 'toilets'), row('Stewards\nstaff (2×2)', 'staff'), row('Marketing-stand\nmarketing (2×2)', 'marketing')] },
  { file: '04-tribuner.png', title: 'Tribuner L1–4 (spillets dybde pr. trin) – N/S/V/Ø', zoom: 1.7, rows: ['north', 'south', 'west', 'east'].map(k => row(`Tribune ${k}`, `stand-${k}`)) },
  { file: '05-tribuner-kampdag.png', title: 'Tribuner L1–4 på kampdag (publikum bagt, 1 frame)', zoom: 1.7, rows: ['north', 'south', 'west', 'east'].map(k => row(`Tribune ${k}\nkampdag`, `stand-${k}-md`)) },
  { file: '06-stadion-ekstra.png', title: 'Stadion-ekstra – seniorbane, hjørner, storskærm, bue, flodlys', zoom: 1.4, rows: [{ label: 'Stadion', cells: ['senior-field.t0', 'stadium-corner.t3', 'stadium-corner.t4', 'big-screen.t3'].map(k => ({ key: k, cap: man[k].label })) }, { label: 'Stadion 2', cells: ['arch.t4', 'floodlight.t0', 'floodlight-on.t0'].map(k => ({ key: k, cap: man[k].label })) }] },
  { file: '07-baner.png', title: 'Træningsbaner L1–4 (6×8, spillets orientering)', zoom: 1.2, rows: [row('Bane\npitch', 'pitch')] },
  { file: '08-kontorer.png', title: 'Kontorkvarter – 11 kontorer (3 kroppe + kendetegn) + tomme grunde + træer', zoom: 2.4, rows: [
    { label: 'Kontorer 1', cells: ['recruitment', 'hr', 'finance', 'scouting'].map(k => ({ key: `office-${k}.t1`, cap: k })) },
    { label: 'Kontorer 2', cells: ['maintenance', 'marketing', 'sponsorship', 'ticket'].map(k => ({ key: `office-${k}.t1`, cap: k })) },
    { label: 'Kontorer 3', cells: ['commercial', 'logistics', 'headquarters'].map(k => ({ key: `office-${k}.t1`, cap: k })) },
    { label: 'Grunde + natur', cells: ['office-lot-3x2.t0', 'office-lot-3x2.6.t0', 'office-lot-5x5.6.t0', 'tree.t0', 'blossom.t0', 'conifer.t0'].map(k => ({ key: k, cap: man[k].label })) }] },
];
const PALS = [NAVY_GOLD, { primary: '#C8102E', secondary: '#FFFFFF', crest: 'round', short: 'Redcastle' }, { primary: '#0B6E4F', secondary: '#111111', crest: 'diamond', short: 'Forest' }, { primary: '#6A2C91', secondary: '#F4C430', crest: 'shield', short: 'Violet' }];
const palRow = (k, label) => ({ label, cells: PALS.map(p => ({ key: k, cap: p.short })) });
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
page.on('pageerror', e => { console.log('[pageerror]', String(e)); process.exitCode = 1; });
page.on('console', m => { if (m.type() !== 'log') console.log('[page]', m.text()); });
await page.goto('file://' + join(here, 'sheet.html'));
await page.evaluate(([m, root]) => { G.man = m; G.root = root; }, [man, 'file://' + assets + '/']);
const sub = 'Bagt med spillets egne plot-mål (stiplet = spillets plot). Navy/Gold. Crest, navne, skilte og flag tegnes som vektor ovenpå. NY = ny sprite.';
for (const s of sheets) {
  const url = await page.evaluate(spec => window.renderSheet(spec), { ...s, sub, pal: NAVY_GOLD });
  writeFileSync(join(outDir, s.file), Buffer.from(url.split(',')[1], 'base64')); console.log('wrote', s.file);
}
// recolour proof: same sprites, 4 palettes (per-row palette)
for (const [file, rows] of [['09-genfarvning-4-paletter.png', [['clubhouse.t3', 'Klubhus L3'], ['social.t4', 'SoMe L4'], ['vip.t4', 'VIP L4'], ['stand-south.t3', 'Tribune S L3']]]]) {
  const parts = [];
  for (const [k, label] of rows) parts.push(await page.evaluate(async ([k, label, pals]) => { const out = []; for (const p of pals) out.push(await window.renderSheet({ title: label, sub: p.short, zoom: 2, pal: p, rows: [{ label, cells: [{ key: k, cap: p.short }] }] })); return out; }, [k, label, PALS]));
  // stitch in browser
  const url = await page.evaluate(async parts => { const imgs = await Promise.all(parts.flat().map(u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; }))); const n = 4, rows = imgs.length / n; const cw = Math.max(...imgs.map(i => i.width)), ch = Math.max(...imgs.map(i => i.height)); const c = document.createElement('canvas'); c.width = cw * n; c.height = ch * rows + 40; const x = c.getContext('2d'); x.fillStyle = '#F4F6F8'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#14213D'; x.font = '800 22px system-ui'; x.fillText('Eksakt genfarvning: samme bagte lag (K/P/S), fire klubpaletter + tre crest-former (vektor)', 14, 28); imgs.forEach((im, i) => x.drawImage(im, (i % n) * cw, 40 + Math.floor(i / n) * ch)); return c.toDataURL('image/png'); }, parts);
  writeFileSync(join(outDir, file), Buffer.from(url.split(',')[1], 'base64')); console.log('wrote', file);
}
await browser.close();
