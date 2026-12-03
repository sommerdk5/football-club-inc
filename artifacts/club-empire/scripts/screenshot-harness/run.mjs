#!/usr/bin/env node
// Dev-only screenshot harness for the league UI (L1-b). NOT part of the app bundle: it builds
// a separate Expo web project in a temp dir whose routes re-export the REAL app layout and
// screens (react-native-web), loads synthetic saves through localStorage (AsyncStorage on
// web) and captures PNGs with Playwright at 390x844 @2x.
// These are web renders, not iOS device screenshots (fonts, blur, native tabs differ).
//
//   NODE_PATH=$(npm root -g) node artifacts/club-empire/scripts/screenshot-harness/run.mjs [outDir]
import { createRequire } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = resolve(here, '../..');
const repo = resolve(appDir, '../..');
const outDir = resolve(process.argv[2] ?? join(repo, 'CLAUDE_REVIEW/league-system/screenshots-l1'));
const work = join(process.env.FCI_HARNESS_DIR ?? tmpdir(), 'fci-screenshot-harness');

// 1. Harness project from the template (.tpl files keep the app's typecheck clean).
rmSync(work, { recursive: true, force: true });
cpSync(join(here, 'template'), work, { recursive: true });
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const f of walk(work)) if (f.endsWith('.tpl')) renameSync(f, f.slice(0, -4));
writeFileSync(join(work, 'tsconfig.json'), JSON.stringify({ compilerOptions: { jsx: 'react-jsx', paths: { '@/*': [`${appDir}/*`], '@app/*': [`${appDir}/app/*`] } } }, null, 2));
symlinkSync(join(appDir, 'node_modules'), join(work, 'node_modules'));

// 2. Synthetic saves (real engine + league core).
const { build } = createRequire(join(repo, 'artifacts/api-server/package.json'))('esbuild');
const savesJs = join(work, 'saves.mjs');
await build({ entryPoints: [join(here, 'saves.ts')], outfile: savesJs, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
const scenarios = JSON.parse(execFileSync(process.execPath, [savesJs], { cwd: appDir, maxBuffer: 1 << 28 }).toString());

// 3. Web export of the harness project.
const env = { ...process.env, FCI_APP_DIR: appDir, FCI_REPO_ROOT: repo, CI: '1', EXPO_OFFLINE: '1', EXPO_NO_TELEMETRY: '1' };
const exp = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', 'dist', '--clear'], { cwd: work, env, stdio: 'inherit' });
if (exp.status !== 0) process.exit(exp.status ?? 1);

// 4. Static server with SPA fallback.
const dist = join(work, 'dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = join(dist, p);
  if (!f.startsWith(dist) || !existsSync(f) || statSync(f).isDirectory()) f = join(dist, 'index.html');
  res.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// 5. Screenshots.
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const index = [];
for (const sc of scenarios.filter((x) => !process.env.FCI_ONLY || x.key.startsWith(process.env.FCI_ONLY))) {
  for (const shot of sc.shots) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(([save]) => {
      const g = JSON.parse(save);
      g.lastSeen = Date.now();
      localStorage.setItem('club-empire/save/v1', JSON.stringify(g));
      localStorage.setItem('club-empire/onboarded/v1', '1');
      globalThis.__FCI_RENDERS__ = {};
    }, [sc.save]);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    await page.goto(base + shot.route);
    await page.waitForTimeout(shot.wait ?? 3500);
    // Optional taps (testID or visible text) and an element to scroll into view.
    if (shot.focusBefore) {
      await page.getByTestId(shot.focusBefore).first().evaluate((el) => el.scrollIntoView({ block: 'start' }), undefined, { timeout: 8000 }).catch((e) => errors.push(`focus: ${e.message.split('\n')[0]}`));
      await page.waitForTimeout(400);
    }
    for (const c of shot.clicks ?? []) {
      const el = c.testId ? page.getByTestId(c.testId).first() : page.getByText(c.text, { exact: true }).first();
      await el.click();
      await page.waitForTimeout(700);
    }
    if (shot.focus) {
      await page.getByTestId(shot.focus).first().evaluate((el) => el.scrollIntoView({ block: 'center' }), undefined, { timeout: 8000 }).catch((e) => errors.push(`focus: ${e.message.split('\n')[0]}`));
      await page.waitForTimeout(500);
    }
    // Render counts (components/renderCount.ts): after load, then after 5 more seconds of
    // game ticks with no input. Collapsed sections must not render again.
    let renders;
    if (shot.measureRenders) {
      const r0 = await page.evaluate(() => ({ ...globalThis.__FCI_RENDERS__ }));
      await page.waitForTimeout(5000);
      const r1 = await page.evaluate(() => ({ ...globalThis.__FCI_RENDERS__ }));
      renders = { initial: r0, after5s: r1, extraPerSection: Object.fromEntries(Object.keys(r1).map((k) => [k, r1[k] - (r0[k] ?? 0)])) };
    }
    const file = join(outDir, `${shot.name}.png`);
    await page.screenshot({ path: file, fullPage: false });
    // Full scroll content: the app scrolls inside a ScrollView, so also capture a tall render.
    await page.setViewportSize({ width: 390, height: 4000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(outDir, `${shot.name}-full.png`) });
    index.push({ file: `${shot.name}.png`, full: `${shot.name}-full.png`, scenario: sc.key, route: shot.route, note: shot.note, errors, ...(renders ? { renders } : {}) });
    console.log(`${shot.name}: ${shot.route}${errors.length ? ` (page errors: ${errors.length})` : ''}`);
    await ctx.close();
  }
}
await browser.close();
server.close();
writeFileSync(join(outDir, 'index.json'), JSON.stringify(index, null, 2));
// Short human index (README.md): one line per screenshot, with page/console error counts.
const readme = [
  '# League UI screenshots (L1-b)',
  '',
  'Web renders (react-native-web, Playwright, 390 x 844 pt @2x) of synthetic saves built by',
  '`artifacts/club-empire/scripts/screenshot-harness/saves.ts` with the real engine and league core.',
  'Not iOS device screenshots (fonts, blur and native tabs differ). Each PNG also has a tall',
  '`-full.png` render of the whole scroll content. Regenerate:',
  '`NODE_PATH=$(npm root -g) node artifacts/club-empire/scripts/screenshot-harness/run.mjs`.',
  '',
  '| Screenshot | Route | What it shows | Errors |',
  '|---|---|---|---|',
  ...index.map((x) => `| \`${x.file}\` | \`${x.route}\` | ${x.note.replace(/\|/g, '/')}${x.renders ? ` (extra renders in 5 s of ticks: ${Object.entries(x.renders.extraPerSection).map(([k, v]) => `${k} ${v}`).join(', ')})` : ''} | ${x.errors.length} |`),
  '',
  `Total: ${index.length} screenshots, ${index.reduce((n, x) => n + x.errors.length, 0)} page/console errors.`,
  '',
];
writeFileSync(join(outDir, 'README.md'), readme.join('\n'));
console.log(`screenshots in ${outDir}`);
// A page or console error (e.g. a second React copy: white pages) must never look like a pass.
const failed = index.filter((x) => x.errors.length);
if (failed.length) {
  console.error(`${failed.length} screenshot(s) with page/console errors: ${failed.map((x) => x.file).join(', ')}`);
  process.exitCode = 1;
}
