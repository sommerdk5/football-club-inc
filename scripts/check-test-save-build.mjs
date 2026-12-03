#!/usr/bin/env node
// Release guard for "Load test save" (D7; CLAUDE_REVIEW/testflight/09-load-test-save.md, QA L1).
//
//   node scripts/check-test-save-build.mjs            fast: normalizer, policy, app.config.js and eas.json
//   node scripts/check-test-save-build.mjs --export   also runs `expo export` (iOS) with the flag set and
//                                                      production-domain spellings and asserts that no
//                                                      feature string is in the bundle (several minutes)
//   --export-platforms=ios,web                         platforms for --export (default ios)
//
// Fast mode runs in `pnpm test` (scripts/run-checks.mjs); --export via `pnpm test --with-bundle-export`.
// Never builds, uploads or contacts any service (EXPO_OFFLINE=1).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const appDir = join(root, 'artifacts/club-empire');
const require = createRequire(join(appDir, 'package.json'));
const policy = require('./testSaveBuildPolicy.js');
const { FLAG, normalizeDomain, testSaveBuildDecision, assertTestSaveBuildAllowed, applyTestSaveBuildGuard, PRODUCTION_DOMAINS, STAGING_DOMAIN_PLACEHOLDER, TEST_SAVE_GUARD_VAR } = policy;
const args = process.argv.slice(2);
const withExport = args.includes('--export');
const platforms = (args.find(a => a.startsWith('--export-platforms='))?.split('=')[1] ?? 'ios').split(',');

const FEATURE_STRINGS = ['club-empire/test-slot', 'Load test save', 'load test save', 'Restore previous save', 'test-save-restore',
  'Testbridge', 'early-10min', 'backup/production-save', 'TestSavePanel', 'resolveGameStorage'];
const STAGING = 'fci-staging.example.app';
// Every spelling of the production host that must fold the feature out (QA L1 + variants).
const PROD_SPELLINGS = [
  'club-empire.replit.app', 'https://club-empire.replit.app', 'https://club-empire.replit.app/', 'http://club-empire.replit.app',
  'HTTPS://CLUB-EMPIRE.REPLIT.APP', 'Club-Empire.Replit.App', '  club-empire.replit.app  ', 'club-empire.replit.app.', 'club-empire.replit.app..',
  'club-empire.replit.app/', 'club-empire.replit.app///', 'club-empire.replit.app/api/shop', 'https://club-empire.replit.app/api?x=1#y',
  'club-empire.replit.app:443', 'https://club-empire.replit.app:8080/', 'www.club-empire.replit.app', 'https://www.club-empire.replit.app/',
  'WWW.CLUB-EMPIRE.REPLIT.APP.', 'https://user:pw@club-empire.replit.app', '//club-empire.replit.app', '"club-empire.replit.app"',
  "'https://club-empire.replit.app/'", 'wss://club-empire.replit.app', 'api.club-empire.replit.app', 'https://staging.club-empire.replit.app',
  'club-empire.replit.app?x', 'club-empire.replit.app#x', 'club-empire.replit.app\\x',
];
let passed = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); passed++; };

// (a) Normalizer --------------------------------------------------------------------------------
for (const d of PROD_SPELLINGS) {
  const host = normalizeDomain(d);
  ok(host !== null && policy.isProductionDomain(host), `${JSON.stringify(d)} must normalize to a production host (got ${host})`);
  const dec = testSaveBuildDecision({ [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: d });
  ok(!dec.enabled && !dec.fatal, `${JSON.stringify(d)}: local build folds out, not enabled`);
  ok(testSaveBuildDecision({ [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: d, EAS_BUILD_PROFILE: 'staging-a' }).fatal, `${JSON.stringify(d)}: EAS staging-a must fail`);
}
for (const [raw, want] of [
  [STAGING, STAGING], [`https://${STAGING}/`, STAGING], [`HTTPS://FCI-STAGING.EXAMPLE.APP:443/api`, STAGING], [`www.${STAGING}.`, STAGING],
  ['club-empire-staging.replit.app', 'club-empire-staging.replit.app'], ['xclub-empire.replit.app', 'xclub-empire.replit.app'],
  ['club-empire.replit.app.evil.dev', 'club-empire.replit.app.evil.dev'],
]) {
  ok(normalizeDomain(raw) === want, `normalizeDomain(${JSON.stringify(raw)}) = ${want}`);
  ok(!policy.isProductionDomain(want), `${want} is not production`);
}
// Fail closed: empty / unparseable → treated as production.
for (const d of [undefined, null, '', '   ', 'https://', 'https:///', 'www.', 'not a host', 'localhost', 'club empire', '*.replit.app', '..', 'https://:443', 'ftp://']) {
  const host = normalizeDomain(d);
  ok(host === '' || host === null, `${JSON.stringify(d)} must be empty/unparseable (got ${host})`);
  const dec = testSaveBuildDecision({ [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: d ?? undefined });
  ok(!dec.enabled, `${JSON.stringify(d)}: not enabled`);
}
// Placeholder is never buildable.
for (const d of [STAGING_DOMAIN_PLACEHOLDER, STAGING_DOMAIN_PLACEHOLDER.toLowerCase(), `https://${STAGING_DOMAIN_PLACEHOLDER}/`, 'staging-placeholder.example.app']) {
  ok(!testSaveBuildDecision({ [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: d }).enabled, `placeholder ${d} must not enable`);
}
// Only exactly "true" enables.
for (const f of ['TRUE', 'True', '1', 'yes', ' true', 'true ', 'false', '0']) {
  ok(!testSaveBuildDecision({ [FLAG]: f, EXPO_PUBLIC_DOMAIN: STAGING }).enabled, `flag ${JSON.stringify(f)} must not enable`);
}
ok(testSaveBuildDecision({ [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: STAGING }).enabled, 'local test build with staging host is enabled');
ok(testSaveBuildDecision({ [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: STAGING, EAS_BUILD_PROFILE: 'staging-a' }).enabled, 'EAS staging-a with staging host is enabled');

// The policy's production list covers every production host constant in the app.
const src = f => readFileSync(join(appDir, f), 'utf8');
const listed = (file, name) => {
  if (!existsSync(join(appDir, file))) return [];
  const m = src(file).match(new RegExp(`${name}[^=]*=\\s*\\[([^\\]]*)\\]`));
  assert.ok(m, `${file}: ${name} not found`);
  return [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]);
};
for (const host of [...listed('testtools/testSave.ts', 'PRODUCTION_API_HOSTS'), ...listed('game/shopSessionCore.ts', 'LEGACY_SHOP_SESSION_ORIGINS')]) {
  ok(PRODUCTION_DOMAINS.includes(host), `${host} (app production host constant) must be in testSaveBuildPolicy PRODUCTION_DOMAINS`);
}
for (const gate of ['game/testSaveGate.ts', 'components/testSaveEntry.ts']) {
  ok(src(gate).includes(`process.env.${TEST_SAVE_GUARD_VAR} === 'passed'`), `${gate} must require the build guard`);
}
ok(/applyTestSaveBuildGuard\(process\.env\)/.test(src('metro.config.js')), 'metro.config.js must apply the guard');
ok(/assertTestSaveBuildAllowed\(process\.env/.test(src('app.config.js')), 'app.config.js must assert the guard');

// The guard rewrites the bundler env (what metro.config.js does).
{
  const env = { [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: 'https://club-empire.replit.app', [TEST_SAVE_GUARD_VAR]: 'passed' };
  applyTestSaveBuildGuard(env, {});
  ok(env[FLAG] === 'false' && env[TEST_SAVE_GUARD_VAR] === undefined, 'guard clears flag and forged guard value for a production host');
  const envA = { [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: STAGING };
  applyTestSaveBuildGuard(envA, {});
  ok(envA[FLAG] === 'true' && envA[TEST_SAVE_GUARD_VAR] === 'passed', 'guard passes a staging test build');
}

// (c) EAS / app.config guard ----------------------------------------------------------------------
const throws = (env) => { try { assertTestSaveBuildAllowed(env); return false; } catch { return true; } };
for (const profile of ['production', 'preview', 'development', 'staging', 'Staging-A']) {
  for (const f of ['true', 'false', '1']) ok(throws({ EAS_BUILD_PROFILE: profile, [FLAG]: f, EXPO_PUBLIC_DOMAIN: STAGING }), `EAS ${profile} + flag=${f} must fail`);
  ok(!throws({ EAS_BUILD_PROFILE: profile, EXPO_PUBLIC_DOMAIN: 'club-empire.replit.app' }), `EAS ${profile} without flag builds`);
}
ok(throws({ EAS_BUILD: 'true', [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: STAGING }), 'EAS builder without a profile name + flag must fail');
for (const d of [...PROD_SPELLINGS.slice(0, 6), STAGING_DOMAIN_PLACEHOLDER, '', undefined, 'not a host']) {
  ok(throws({ EAS_BUILD_PROFILE: 'staging-a', [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: d }), `EAS staging-a + ${JSON.stringify(d)} must fail`);
}
ok(!throws({ EAS_BUILD_PROFILE: 'staging-a', [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: STAGING }), 'EAS staging-a + staging host builds');
ok(!throws({ [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: 'https://club-empire.replit.app' }), 'local export with prod host folds out (no throw)');

const cleanEnv = () => {
  const e = { ...process.env, CI: '1', EXPO_OFFLINE: '1', EXPO_NO_TELEMETRY: '1' };
  for (const k of Object.keys(e)) if (k.startsWith('EAS_') || k === FLAG || k === TEST_SAVE_GUARD_VAR || k === 'EXPO_PUBLIC_DOMAIN') delete e[k];
  return e;
};
const expo = (cliArgs, env, timeout = 900_000) => spawnSync('npx', ['expo', ...cliArgs], { cwd: appDir, env, encoding: 'utf8', timeout, maxBuffer: 64 << 20 });
// Real `expo config` through app.config.js (what EAS evaluates).
{
  const base = cleanEnv();
  const plain = expo(['config', '--type', 'public', '--json'], { ...base, EXPO_PUBLIC_DOMAIN: 'club-empire.replit.app' }, 120_000);
  ok(plain.status === 0, `expo config without flag must succeed: ${plain.stderr}`);
  const appJson = JSON.parse(readFileSync(join(appDir, 'app.json'), 'utf8')).expo;
  const cfg = JSON.parse(plain.stdout);
  ok(cfg.version === appJson.version && cfg.ios?.buildNumber === appJson.ios?.buildNumber, 'app.config.js passes app.json version/buildNumber through unchanged');
  const prod = expo(['config', '--type', 'public', '--json'], { ...base, EAS_BUILD_PROFILE: 'production', [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: 'club-empire.replit.app' }, 120_000);
  ok(prod.status !== 0 && /test-save guard/.test(prod.stderr + prod.stdout), 'expo config: EAS production + flag must fail with the guard message');
  const stagingPh = expo(['config', '--type', 'public', '--json'], { ...base, EAS_BUILD_PROFILE: 'staging-a', [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: STAGING_DOMAIN_PLACEHOLDER }, 120_000);
  ok(stagingPh.status !== 0 && /placeholder/.test(stagingPh.stderr + stagingPh.stdout), 'expo config: staging-a with placeholder domain must fail');
}

// eas.json: the flag only in the test profiles; the profiles' env through the guard.
const easPath = join(appDir, 'eas.json');
let easNote = 'no eas.json';
if (existsSync(easPath)) {
  const eas = JSON.parse(readFileSync(easPath, 'utf8'));
  for (const [name, p] of Object.entries(eas.build ?? {})) {
    const env = { ...(p.env ?? {}), EAS_BUILD_PROFILE: name };
    if (!policy.TEST_SAVE_PROFILES.includes(name)) {
      ok(!JSON.stringify(p).includes(FLAG), `eas.json profile ${name} must not carry ${FLAG}`);
      continue;
    }
    ok(!p.extends, `eas.json ${name} must not extend another profile`);
    ok(env.EXPO_PUBLIC_ADMOB_LIVE_ADS === undefined, `eas.json ${name}: no live ads (13 §2.3)`);
    ok(env.EXPO_PUBLIC_ENABLE_APPLE_SANDBOX !== 'false', `eas.json ${name}: sandbox must not be disabled (13 §2.3)`);
    if (env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY !== undefined) {
      const replitKey = readFileSync(join(root, '.replit'), 'utf8').match(/EXPO_PUBLIC_REVENUECAT_IOS_API_KEY\s*=\s*"([^"]+)"/)?.[1];
      ok(env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY === replitKey, `eas.json ${name}: RevenueCat iOS key must be the existing one from .replit (13 §2.1)`);
    }
    const host = normalizeDomain(env.EXPO_PUBLIC_DOMAIN);
    ok(host === null || host === '' || !policy.isProductionDomain(host), `eas.json ${name} must not point at production`);
    const dec = testSaveBuildDecision(env);
    if (policy.isPlaceholderDomain(host ?? '')) {
      ok(dec.fatal, `eas.json ${name}: placeholder domain must make the build fail`);
      easNote = `eas.json ${name}: EXPO_PUBLIC_DOMAIN is still the placeholder → an EAS build of ${name} FAILS by design until the owner supplies the staging host`;
    } else {
      ok(dec.enabled, `eas.json ${name}: ${dec.refusal}`);
      easNote = `eas.json ${name}: staging host ${dec.host}, test save enabled`;
    }
  }
}

// (b) expo export: flag set + production spellings → zero feature strings ----------------------------
function countStrings(dir) {
  const counts = Object.fromEntries(FEATURE_STRINGS.map(s => [s, 0]));
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      const buf = readFileSync(p);
      for (const s of FEATURE_STRINGS) { let i = -1; while ((i = buf.indexOf(s, i + 1)) !== -1) counts[s]++; }
    }
  };
  walk(dir);
  return counts;
}
const exportRows = [];
if (withExport) {
  const tmp = mkdtempSync(join(tmpdir(), 'fci-test-save-export-'));
  try {
    const cases = [
      ...['https://club-empire.replit.app', 'HTTPS://Club-Empire.replit.app/', 'www.club-empire.replit.app', 'club-empire.replit.app.', 'club-empire.replit.app:443/api', ''].map(d => ({ d, want: 0 })),
      { d: STAGING_DOMAIN_PLACEHOLDER, want: 0 },
      { d: STAGING, want: 'all' }, // positive control (build A)
    ];
    for (const platform of platforms) {
      for (const [i, c] of cases.entries()) {
        const out = join(tmp, `${platform}-${i}`);
        const t = Date.now();
        const r = expo(['export', '--platform', platform, '--clear', '--output-dir', out], { ...cleanEnv(), [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: c.d });
        assert.equal(r.status, 0, `expo export ${platform} domain=${JSON.stringify(c.d)} failed:\n${(r.stderr || '').slice(-3000)}`);
        const counts = countStrings(out);
        const found = Object.values(counts).filter(n => n > 0).length;
        if (c.want === 0) ok(found === 0, `export ${platform} flag=true domain=${JSON.stringify(c.d)}: feature strings found ${JSON.stringify(counts)}`);
        else ok(found === FEATURE_STRINGS.length, `positive control ${platform} ${c.d}: only ${found}/${FEATURE_STRINGS.length} strings`);
        exportRows.push(`${platform} flag=true domain=${JSON.stringify(c.d)} → ${found}/${FEATURE_STRINGS.length} feature strings (${((Date.now() - t) / 1000).toFixed(0)}s)`);
        console.log('  ' + exportRows.at(-1));
        rmSync(out, { recursive: true, force: true });
      }
    }
    // An EAS production build carrying the flag fails before bundling.
    const r = expo(['export', '--platform', platforms[0], '--output-dir', join(tmp, 'eas-prod')], { ...cleanEnv(), EAS_BUILD_PROFILE: 'production', [FLAG]: 'true', EXPO_PUBLIC_DOMAIN: 'club-empire.replit.app' });
    ok(r.status !== 0 && /test-save guard/.test(r.stderr + r.stdout), 'expo export with EAS_BUILD_PROFILE=production + flag must fail');
    exportRows.push(`${platforms[0]} EAS_BUILD_PROFILE=production flag=true → export FAILS (guard)`);
    console.log('  ' + exportRows.at(-1));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

console.log(`Test-save build guard: ${passed} assertions passed${withExport ? ` (incl. ${exportRows.length} expo exports)` : ' (fast mode; --export not run)'}.`);
console.log(`  ${easNote}`);
