#!/usr/bin/env node
// Design baseline: builds a static web export of the REAL game (react-native-web) for capture.
//
// The app's own web root (app/_layout.web.tsx) is deliberately a non-playable landing page, so
// this builds a separate throwaway Expo project in a temp dir (same approach as
// artifacts/club-empire/scripts/screenshot-harness): its routes re-export the real native
// layout and screens. Nothing in artifacts/** is modified.
//
//   nice -n 19 node CLAUDE_REVIEW/design/00-baseline/tools/build-web.mjs
//   -> $FCI_BASELINE_WORK (default /tmp/fci-baseline-harness)/project/dist
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..');
const appDir = join(repo, 'artifacts/club-empire');
const template = join(appDir, 'scripts/screenshot-harness/template');
const work = join(process.env.FCI_BASELINE_WORK ?? join(tmpdir(), 'fci-baseline-harness'), 'project');

if (existsSync(work)) rmSync(work, { recursive: true, force: true });
cpSync(template, work, { recursive: true });
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const f of walk(work)) if (f.endsWith('.tpl')) renameSync(f, f.slice(0, -4));
copyFileSync(join(here, 'metro.config.js'), join(work, 'metro.config.js'));
writeFileSync(join(work, 'tsconfig.json'), JSON.stringify({ compilerOptions: { jsx: 'react-jsx', paths: { '@/*': [`${appDir}/*`], '@app/*': [`${appDir}/app/*`] } } }, null, 2));
symlinkSync(join(appDir, 'node_modules'), join(work, 'node_modules'));
// Shop reconstruction: Expo's Babel preset inlines Platform.OS at build time, so CashShop.tsx is
// copied into the harness with Platform.OS replaced by a runtime switch (iOS only while the page
// sets globalThis.__FCI_MOCK_IOS_SHOP__). The copy is otherwise byte-identical to the app file.
const shopSrc = readFileSync(join(appDir, 'components/CashShop.tsx'), 'utf8');
const shopCopy = shopSrc.replace(/Platform\.OS/g, "(globalThis.__FCI_MOCK_IOS_SHOP__ ? 'ios' : 'web')");
if (shopCopy.split('__FCI_MOCK_IOS_SHOP__').length !== 3) throw new Error('CashShop.tsx: expected exactly 2 Platform.OS checks');
mkdirSync(join(work, 'baseline-mocks/components'), { recursive: true });
writeFileSync(join(work, 'baseline-mocks/components/CashShop.tsx'), shopCopy);

const env = {
  ...process.env,
  FCI_APP_DIR: appDir,
  FCI_REPO_ROOT: repo,
  FCI_MOCKS_DIR: join(here, 'mocks'),
  FCI_SHOP_COPY: join(work, 'baseline-mocks/components/CashShop.tsx'),
  // Only read by the (mocked) iOS branch of CashShop.tsx; never a real key.
  EXPO_PUBLIC_REVENUECAT_IOS_API_KEY: 'baseline-capture-placeholder',
  FCI_RESOLVE_DEBUG: process.env.FCI_RESOLVE_DEBUG ?? '',
  CI: '1', EXPO_OFFLINE: '1', EXPO_NO_TELEMETRY: '1',
};
const exp = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', 'dist', '--clear'], { cwd: work, env, stdio: 'inherit' });
if (exp.status !== 0) process.exit(exp.status ?? 1);
console.log(`web export in ${join(work, 'dist')}`);
