import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

// TF-A build profile (eas.json `tf-a`, CLAUDE_REVIEW/testflight/30-tf-a-hjemme.md): never the
// production API, local credentials only, modelled exactly on staging-a, Part A + L1-plus flags
// without the privacy flag, version 2.0.0 (9) applied only to this profile. No build, no network.
// The profile keeps its name for TF-B (CLAUDE_REVIEW/testflight/31-tf-b-hjemme.md): TF-A was 2.0.0 (8)
// from 77794eb; TF-B is the same profile at build 9, so every guard keyed on `tf-a` still applies.

const appDir = process.cwd();
const req = createRequire(join(appDir, 'package.json'));
type Env = Record<string, string>;
type Profile = { distribution: string; credentialsSource: string; autoIncrement: boolean; pnpm: string; env: Env; extends?: string };
const eas = JSON.parse(readFileSync(join(appDir, 'eas.json'), 'utf8')) as { cli: { appVersionSource: string }; build: Record<string, Profile>; submit: Record<string, { ios: { ascAppId: string } }> };
const policy = req('./testSaveBuildPolicy.js') as {
  normalizeDomain(raw: unknown): string | null; isProductionDomain(host: string): boolean; isPlaceholderDomain(host: string): boolean;
  TEST_SAVE_PROFILES: readonly string[];
  testSaveBuildDecision(env: Record<string, string | undefined>): { enabled: boolean; fatal: boolean };
};
const appConfig = req('./app.config.js') as { releaseVersion(env: Record<string, string | undefined>, config: Record<string, unknown>): { version: string; ios: { buildNumber: string; bundleIdentifier: string } } };
const appJson = (JSON.parse(readFileSync(join(appDir, 'app.json'), 'utf8')) as { expo: { version: string; ios: { buildNumber: string; bundleIdentifier: string } } }).expo;

const tfa = eas.build['tf-a'];
const sa = eas.build['staging-a'];
assert.ok(tfa, 'eas.json has a tf-a profile');

// 1. Never production; local credentials only.
const host = policy.normalizeDomain(tfa.env.EXPO_PUBLIC_DOMAIN);
assert.ok(host, 'tf-a has a parseable EXPO_PUBLIC_DOMAIN');
assert.equal(policy.isProductionDomain(host), false, 'tf-a must never point at the production API');
assert.equal(policy.isPlaceholderDomain(host), false);
assert.equal(host, 'fci-staging.replit.app');
assert.equal(tfa.credentialsSource, 'local', 'tf-a uses local credentials only');
// Only the App Store profile `production` may point at the production API (game/production-profile.check.ts
// requires exactly club-empire.replit.app there).
for (const [name, p] of Object.entries(eas.build)) {
  const h = policy.normalizeDomain(p.env?.EXPO_PUBLIC_DOMAIN);
  if (h && name !== 'production') assert.equal(policy.isProductionDomain(h), false, `${name}: production host`);
}

// 2. Modelled exactly on staging-a: same keys and values, env = staging-a env + three additions.
assert.equal(tfa.extends, undefined);
const { env: tfaEnv, ...tfaRest } = tfa;
const { env: saEnv, ...saRest } = sa;
assert.deepEqual(tfaRest, saRest);
for (const [k, v] of Object.entries(saEnv)) assert.equal(tfaEnv[k], v, `tf-a env ${k} = staging-a`);
assert.deepEqual(Object.keys(tfaEnv).filter(k => !(k in saEnv)).sort(), ['EXPO_PUBLIC_FCI_FLAGS', 'FCI_APP_VERSION', 'FCI_IOS_BUILD_NUMBER']);
assert.deepEqual(eas.submit['tf-a'], eas.submit['staging-a'], 'same App Store Connect app');
// staging-a itself is unchanged (RC 1.2.0 profile).
assert.deepEqual(sa, {
  distribution: 'store', credentialsSource: 'local', autoIncrement: false, pnpm: '10.26.1',
  env: { EXPO_PUBLIC_DOMAIN: 'fci-staging.replit.app', EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT: 'true', EXPO_PUBLIC_ENABLE_APPLE_SANDBOX: 'true', EXPO_PUBLIC_REVENUECAT_IOS_API_KEY: 'appl_SigxahlExZHirqRPJPOTgWBfNck' },
});

// 3. Flags: exactly the launch list of tf-a (flagBuildPolicy.js launchFlags, read here, never copied) =
//    register minus LAUNCH_EXCLUDED (owner decision D2 6.12.2026: squad.directActions,
//    squad.multiSelectUndo, ui.consequences, save.exportInternal) minus settings.privacyPolicy
//    (coordination 5.12.2026: OFF in TestFlight until the owner publishes the final policy).
//    A flag appended to the register is required here unless it is excluded with a reason.
type FlagPolicy = {
  KNOWN_FLAGS: readonly string[]; FLAG_DEPENDENCIES: Record<string, readonly string[]>; INTERNAL_ONLY_FLAGS: readonly string[];
  LAUNCH_EXCLUDED: Record<string, string>; launchFlags(profile: string): string[];
  featureFlagBuildDecision(env: Record<string, string | undefined>): { refusal: string | null; fatal: boolean };
};
const flagPolicy = req('./game/contracts/flagBuildPolicy.js') as FlagPolicy;
const FLAGS = flagPolicy.launchFlags('tf-a');
assert.ok(flagPolicy.KNOWN_FLAGS.includes('settings.privacyPolicy'), 'settings.privacyPolicy is in the register');
const listed = tfaEnv.EXPO_PUBLIC_FCI_FLAGS.split(',');
assert.deepEqual(listed, FLAGS, 'tf-a flags = launchFlags(tf-a), in register order');
assert.equal(new Set(listed).size, listed.length, 'no duplicates');
assert.ok(listed.every(f => flagPolicy.KNOWN_FLAGS.includes(f)), 'every flag is registered');
assert.ok(!listed.includes('settings.privacyPolicy'), 'privacy flag stays OFF');
for (const f of ['squad.directActions', 'squad.multiSelectUndo', 'ui.consequences', 'save.exportInternal']) assert.ok(!listed.includes(f), `D2: ${f} not in TF-B`);
assert.ok(listed.every(f => !flagPolicy.INTERNAL_ONLY_FLAGS.includes(f)), 'no internal-only flag');
for (const f of listed) for (const p of flagPolicy.FLAG_DEPENDENCIES[f] ?? []) assert.ok(listed.includes(p), `${f} with ${p}`);
assert.equal(flagPolicy.featureFlagBuildDecision({ ...tfaEnv, EAS_BUILD_PROFILE: 'tf-a' }).refusal, null, 'WP04 flag guard accepts tf-a');
// app.config.js order (review R1): D7 guard, then flag guard, then the release version.
{
  const src = readFileSync(join(appDir, 'app.config.js'), 'utf8');
  const at = (s: string) => src.indexOf(s);
  assert.ok(at('assertTestSaveBuildAllowed(process.env') > 0 && at('assertTestSaveBuildAllowed(process.env') < at('assertFeatureFlagBuildAllowed(process.env')
    && at('assertFeatureFlagBuildAllowed(process.env') < at('return releaseVersion(process.env, config)'), 'app.config.js: D7 -> flags -> releaseVersion');
}
assert.ok(!Object.keys(eas.build).filter(n => n !== 'tf-a' && n !== 'production').some(n => eas.build[n].env.EXPO_PUBLIC_FCI_FLAGS), 'only tf-a (and the App Store production profile) turn flags on');

// 4. D7: tf-a is a test-save profile and passes the guard with its own env; production fails.
assert.ok(policy.TEST_SAVE_PROFILES.includes('tf-a'));
assert.equal(policy.testSaveBuildDecision({ ...tfaEnv, EAS_BUILD_PROFILE: 'tf-a' }).enabled, true);
assert.equal(policy.testSaveBuildDecision({ ...tfaEnv, EXPO_PUBLIC_DOMAIN: 'club-empire.replit.app', EAS_BUILD_PROFILE: 'tf-a' }).fatal, true);

// 5. Version 2.0.0 (9) only for tf-a (TF-B; TF-A used 8, which App Store Connect will not accept again); app.json (staging-a) unchanged; invalid values fail.
assert.equal(eas.cli.appVersionSource, 'local');
const base = appJson as unknown as Record<string, unknown>;
const v = appConfig.releaseVersion(tfaEnv, base);
assert.deepEqual([v.version, v.ios.buildNumber, v.ios.bundleIdentifier], ['2.0.0', '9', 'dk.asstudio.footballclubinc']);
assert.ok(Number(v.ios.buildNumber) > 8, 'TF-B build number above TF-A (2.0.0 build 8, 77794eb)');
assert.ok(Number(v.ios.buildNumber) > Number(appJson.ios.buildNumber), 'build number above app.json');
assert.equal(appConfig.releaseVersion(saEnv, base), base, 'staging-a: app.json as is');
assert.deepEqual([appJson.version, appJson.ios.buildNumber], ['1.2.0', '7']);
for (const bad of [{ FCI_APP_VERSION: '2.0.0' }, { FCI_IOS_BUILD_NUMBER: '8' }, { FCI_APP_VERSION: '2.0', FCI_IOS_BUILD_NUMBER: '8' }, { FCI_APP_VERSION: '2.0.0', FCI_IOS_BUILD_NUMBER: '7' }, { FCI_APP_VERSION: '2.0.0', FCI_IOS_BUILD_NUMBER: '08x' }]) {
  assert.throws(() => appConfig.releaseVersion(bad, base), JSON.stringify(bad));
}

console.log(`tfa-profile: staging host only, local credentials, = staging-a + flags/version, ${FLAGS.length} flags (launch list: register minus D2 exclusions minus privacy), D7 guard, 2.0.0 (9) ok`);
