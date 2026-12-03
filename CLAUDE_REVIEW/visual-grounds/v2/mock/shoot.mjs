// Renders the V2 organic-layout mock for the REAL timeline states (seed 7) + one synthetic stress state.
// node CLAUDE_REVIEW/visual-grounds/v2/mock/shoot.mjs   (needs global playwright + /usr/bin/google-chrome)
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..');
const app = join(repo, 'artifacts/club-empire');
const assets = join(app, 'assets/grounds-v2');
const out = resolve(here, '../renders'); mkdirSync(out, { recursive: true });
const man = JSON.parse(readFileSync(join(assets, 'sprite-manifest.json'), 'utf8'));
const STATES = {};
for (const k of ['10min', '1h', '10h', '100h']) {
  const sv = JSON.parse(JSON.parse(readFileSync(join(app, `components/grounds-v2/fixtures/state-${k}.json`), 'utf8')).save);
  STATES[k] = { club: sv.club, facilities: sv.facilities, stadium: sv.stadium, stadiumOwned: sv.stadiumOwned, unlocked: sv.unlocked, teams: sv.teams, offices: sv.offices || {}, playersN: sv.players.length };
}
// synthetic (NOT a real save): 100 h + 90 pitches + all 11 offices + VIP 12 -> shows caps / campus blocks / office park
const s = structuredClone(STATES['100h']); s.facilities.pitch = 90; s.stadium.vip = 12; s.offices = Object.fromEntries(['recruitment', 'hr', 'finance', 'scouting', 'maintenance', 'marketing', 'sponsorship', 'ticket', 'commercial', 'logistics', 'headquarters'].map(k => [k, true])); s.playersN = 400; STATES.stress = s;
writeFileSync(join(out, 'states.json'), JSON.stringify(STATES, null, 1));

const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
page.on('pageerror', e => { console.log('[pageerror]', String(e)); process.exitCode = 1; });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text()); });
await page.goto('file://' + join(here, 'index.html'));
await page.evaluate(([m, root]) => { G.man = m; G.root = root; }, [man, 'file://' + assets + '/']);
const save = (name, url) => { writeFileSync(join(out, name), Buffer.from(url.split(',')[1], 'base64')); console.log('wrote', name); };
const only = process.argv[2];
const report = {};
for (const k of ['10min', '1h', '10h', '100h', 'stress']) {
  if (only && only !== k) continue;
  report[k] = {};
  for (const md of [false, true]) {
    const tag = md ? 'kampdag' : 'hverdag';
    for (const mode of ['home', 'overview']) {
      const r = await page.evaluate(([st, k, md, mode]) => shot(st, k, md, 390, 844, mode), [STATES[k], k, md, mode]);
      save(`portrait-${k}-${tag}-${mode}.png`, r.url); report[k][`${tag}-${mode}`] = r.stats; report[k].drawn = r.drawn; report[k].targets = r.targets;
    }
    const f = await page.evaluate(([st, k, md]) => full(st, k, md), [STATES[k], k, md]);
    save(`full-${k}-${tag}.png`, f.url);
  }
  if (k === '100h' || k === '10h') for (const md of [false, true]) {
    const r = await page.evaluate(([st, k, md]) => shot(st, k, md, 844, 390, 'home'), [STATES[k], k, md]);
    save(`landscape-${k}-${md ? 'kampdag' : 'hverdag'}.png`, r.url);
  }
}
// close-zoom detail frames (LOD close) for 100 h
if (!only || only === '100h') for (const md of [false, true]) {
  const r = await page.evaluate(([st, md]) => shot(st, '100h', md, 390, 844, 'home', { focus: { x: 6, y: 17, w: 12, d: 10 } }), [STATES['100h'], md]);
  save(`portrait-100h-${md ? 'kampdag' : 'hverdag'}-close.png`, r.url);
}
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
await browser.close();
