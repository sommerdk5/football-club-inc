// Renders prototype screenshots + per-shot render stats with headless Chromium (SwiftShader WebGL).
// Usage: NODE_PATH=$(npm root -g) node shoot.js [filterSubstring]. JPEG q88 output (folder size); overviews at DPR 1, phone shots at DPR 2.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = path.resolve(__dirname, '../screenshots');
const URL0 = 'file://' + path.resolve(__dirname, 'index.html');
const P = { w: 390, h: 844 };
const shots = [
  ['01-stage1-grassroots', 'stage=1'],
  ['02-stage2-growing-talent', 'stage=2'],
  ['03-stage3-professional', 'stage=3'],
  ['04-stage4-international-empire', 'stage=4'],
  ['05-stage3-matchday-day', 'stage=3&match=1&time=day'],
  ['06-stage3-matchday-night-floodlights', 'stage=3&match=1&time=night'],
  ['07-stage4-matchday-dusk', 'stage=4&match=1&time=dusk'],
  ['08-stage2-matchday-dusk', 'stage=2&match=1&time=dusk'],
  ['09-stage3-identity-talent-factory', 'stage=3&id=talent'],
  ['10-stage3-identity-community-club', 'stage=3&id=community'],
  ['11-stage3-identity-commercial-powerhouse', 'stage=3&id=commercial'],
  ['12-stage3-identity-academy-powerhouse', 'stage=3&id=academy'],
  ['13-stage3-identity-sporting-giant', 'stage=3&id=giant'],
  ['14-stage3-colours-crimson-round', 'stage=3&pal=1&crest=1&match=1&time=day'],
  ['15-stage3-colours-violet-diamond', 'stage=3&pal=3&crest=2&match=1&time=day'],
  ['16-stage3-tap-clubhouse-info', 'stage=3&sel=clubhouse'],
  ['17-stage3-tap-clubhouse-upgrade-preview', 'stage=3&sel=clubhouse&preview=1'],
  ['18-stage4-tap-stadium-zoom-night', 'stage=4&sel=stadium&match=1&time=night'],
  ['19-stage4-rotated-view', 'stage=4&rot=2&match=1&time=day'],
  ['20-stage1-closeup-training-life', 'stage=1&zoom=4&tx=0&tz=6'],
  ['21-stage3-reduced-motion-forest', 'stage=3&pal=2&reduced=1&id=community'],
  ['overview-stage4-matchday-dusk-1280', 'stage=4&match=1&time=dusk&zoom=1.05', { w: 1280, h: 800, dpr: 1 }],
  ['overview-stage3-day-1280', 'stage=3&zoom=1.05', { w: 1280, h: 800, dpr: 1 }],
];
// timeline: the same club (real engine, seed 7) after 10 min / 1 h / 10 h / 100 h
for (const k of ['10min', '1h', '10h', '100h']) {
  shots.push([`timeline/tl-${k}-portrait`, `state=${k}&ui=top&stats=0&zoom=1.3`]);
  shots.push([`timeline/tl-${k}-landscape`, `state=${k}&ui=top&stats=0&zoom=1.0`, { w: 1440, h: 900, dpr: 1 }]);
}
shots.push(['timeline/tl-100h-matchday-portrait', 'state=100h&ui=top&stats=0&zoom=1.3&match=1&time=dusk']);
// close-ups: building x upgrade level (same builder code as the map)
const CU = { clubhouse: [1, 2, 3, 4], stadium: [1, 2, 3, 4], academy: [1, 2, 3, 4], training: [1, 2, 3, 4], shop: [1, 2, 3, 4], hq: [1, 2, 3, 4] };
for (const [b, lv] of Object.entries(CU)) for (const l of lv) shots.push([`closeups/${b}-L${l}`, `closeup=${b}&lvl=${l}`, { w: 600, h: 600 }]);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const filter = process.argv[2];
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const stats = {};
  for (const [name, q, vp = P] of shots) {
    if (filter && !name.includes(filter)) continue;
    fs.mkdirSync(path.dirname(path.join(OUT, name)), { recursive: true });
    const page = await browser.newPage({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.dpr || 2 });
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(`${URL0}?${q}&t=12`);
    await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
    await page.waitForTimeout(4000);
    stats[name] = await page.evaluate(() => window.__info());
    await page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 88 });
    if (errs.length) console.log(name, 'ERRORS', errs.slice(0, 3));
    console.log(name, JSON.stringify(stats[name]));
    await page.close();
  }
  if (!filter) fs.writeFileSync(path.join(OUT, 'render-stats.json'), JSON.stringify(stats, null, 2));
  await browser.close();
})();
