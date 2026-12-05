// WP04: feature-flag register, build policy and kill-switch (MASTER-del-A §2.3, §2.4; A-TEK-20..32).
// The real tests for game/config/** live here because run-checks.mjs only discovers game/*.check.ts
// and tsconfig only excludes that pattern from typecheck.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { FLAG_NAMES, FLAG_REGISTRY, isFlagName, type FlagDef } from './config/flagRegistry';
import { TUNING_SCHEMA, isTuningKey } from './config/tuningSchema';
import { ACTIVE_TUNING } from './config/tuning';
import { findForbiddenIdentifiers, PRIVACY_POLICY_URL } from './config/privacy';

const appDir = process.cwd(); // run-checks.mjs runs checks with cwd = artifacts/club-empire
const req = createRequire(join(appDir, 'package.json'));
const policy = req('./game/config/flagBuildPolicy.js');
const testSavePolicy = req('./testSaveBuildPolicy.js');
let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };

// The run must not inherit a flag selection (otherwise "defaults OFF" below would be meaningless).
assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
delete process.env.EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD;

// --- A-TEK-20: one register, every entry complete --------------------------------------------------
ok(FLAG_NAMES.length >= 20, 'register lists the Part A features');
const reqSeen = new Map<string, string>();
for (const name of FLAG_NAMES) {
  const d: FlagDef = FLAG_REGISTRY[name];
  ok(/^[a-z0-9]+\.[a-zA-Z0-9]+$/.test(name), `${name}: name is area.camelCase`);
  ok(d.defaultValue === false, `${name}: compiled default is OFF (A-TEK-21/22)`);
  ok(/^WP\d\d$/.test(d.owner), `${name}: owner is a WP`);
  ok(typeof d.serverMayDisable === 'boolean', `${name}: serverMayDisable stated`);
  ok(['TF1', 'TF2', 'TF3', 'TF4', 'TF5'].includes(d.enableInTF), `${name}: TF stated`);
  ok(['TF1', 'TF2'].includes(d.enableInTF), `${name}: Part A features are planned for TF1/TF2 (§9)`);
  ok(d.reqIds.length > 0 && d.reqIds.every(r => /^A-[A-Z]+-\d\d$/.test(r)), `${name}: requirement IDs`);
  ok(d.requiresTuning.every(isTuningKey), `${name}: requiresTuning lists only known TUNING keys`);
  ok(Object.isFrozen(d) && Object.isFrozen(FLAG_REGISTRY), `${name}: frozen`);
  // One feature, one flag: a requirement (other than shared A-CFG/A-BEV references) is gated once.
  for (const r of d.reqIds) {
    if (r.startsWith('A-CFG-') || r.startsWith('A-BEV-')) continue;
    ok(!reqSeen.has(r), `${r} gated by both ${reqSeen.get(r)} and ${name}`);
    reqSeen.set(r, name);
  }
}
// A-CFG-03: no Part A flag needs an economic key (they could never be switched on in Part A).
for (const name of FLAG_NAMES) {
  for (const k of FLAG_REGISTRY[name].requiresTuning) ok(TUNING_SCHEMA[k].category !== 'economic', `${name} must not need economic key ${k} in Part A`);
}

// --- JS build policy mirrors the register ------------------------------------------------------------
ok(JSON.stringify([...policy.KNOWN_FLAGS].sort()) === JSON.stringify([...FLAG_NAMES].sort()), 'flagBuildPolicy.KNOWN_FLAGS == flagRegistry');
ok(JSON.stringify([...policy.INTERNAL_ONLY_FLAGS].sort()) === JSON.stringify(FLAG_NAMES.filter(f => FLAG_REGISTRY[f].internalOnly).sort()), 'INTERNAL_ONLY_FLAGS == internalOnly in register');

// --- resolution: defaults OFF, unknown fail closed (pure functions) -------------------------------
const ff = await import('./config/featureFlags'); // dynamic: env above is in place before module state is computed
const { resolveCompiledFlags, parseKillSwitch, parseFlagList } = ff;
ok(resolveCompiledFlags({}).enabled.size === 0, 'no build variable → every flag OFF');
ok(resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: '' }).enabled.size === 0, 'empty build variable → every flag OFF');
ok(resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: '  , ,' }).enabled.size === 0, 'separators only → OFF');
for (const bad of ['bogus', 'NAV.SHOPFROMBALANCE', 'nav.shopfrombalance', ' nav.shopFromBalance.x', 'all', '*', 'true', '1', '__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
  const r = resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: bad });
  ok(r.enabled.size === 0, `unknown flag ${JSON.stringify(bad)} enables nothing`);
  ok(r.refused.get(bad.trim()) === 'unknown flag', `unknown flag ${JSON.stringify(bad)} is reported`);
  ok(!isFlagName(bad), `${bad} is not a flag name`);
}
{
  const r = resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'nav.shopFromBalance, bogus\nsettings.privacyPolicy' });
  ok(r.enabled.has('nav.shopFromBalance') && r.enabled.has('settings.privacyPolicy') && r.enabled.size === 2, 'listed known flags ON, unknown ignored');
  ok(JSON.stringify(parseFlagList('a, b\tc,,d')) === JSON.stringify(['a', 'b', 'c', 'd']), 'list parsing');
}
// internal-only flag needs the D7 guard
ok(!resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'save.exportInternal' }).enabled.has('save.exportInternal'), 'export OFF without D7 guard');
ok(!resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'save.exportInternal', EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD: 'true' }).enabled.size, 'export OFF unless guard is exactly "passed"');
ok(resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'save.exportInternal', EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD: 'passed' }).enabled.has('save.exportInternal'), 'export ON in a D7-passed build');
// A-CFG-03: a required TUNING key without a value keeps the flag OFF
{
  const noBands = { ...ACTIVE_TUNING, 'ui.winChanceBands': undefined };
  const r = resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'ui.winChanceTiers' }, FLAG_REGISTRY, noBands);
  ok(!r.enabled.has('ui.winChanceTiers') && /TUNING not set/.test(r.refused.get('ui.winChanceTiers') ?? ''), 'missing TUNING value keeps flag OFF');
  const econ = { 'x.econFeature': { ...FLAG_REGISTRY['ui.consequences'], requiresTuning: ['economy.wageBudget'] } } as unknown as Record<string, FlagDef>;
  ok(!resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'x.econFeature' }, econ).enabled.size, 'feature needing an (unset) economic key cannot be switched on');
  ok(resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'ui.winChanceTiers' }).enabled.has('ui.winChanceTiers'), 'provisional display key suffices');
}

// --- module state in this (flag-less) process ----------------------------------------------------
for (const name of FLAG_NAMES) ok(ff.isFeatureEnabled(name) === false, `${name} is OFF by default`);
ok(ff.isFeatureEnabled('bogus' as never) === false, 'unknown name read → false');
ok(ff.featureFlagSnapshot().every(s => !s.enabled && !s.compiled), 'snapshot: all OFF');

// --- kill-switch: only OFF, only serverMayDisable, malformed ignored (A-TEK-21/24) ------------------
ok(!parseKillSwitch(null).accepted && !parseKillSwitch('x').accepted && !parseKillSwitch([]).accepted, 'non-object ignored');
ok(!parseKillSwitch({ disable: ['nav.tabsV2'] }).accepted, 'missing version ignored');
ok(!parseKillSwitch({ version: 2, disable: ['nav.tabsV2'] }).accepted, 'unknown version ignored');
ok(!parseKillSwitch({ version: 1, disable: [1] }).accepted, 'non-string names ignored');
{
  const r = parseKillSwitch({ version: 1, disable: ['nav.tabsV2', 'nav.tabsV2', 'settings.privacyPolicy', 'save.partASections', 'bogus'], enable: ['ui.hudV2'] });
  ok(r.accepted && JSON.stringify(r.disabled) === JSON.stringify(['nav.tabsV2']), 'only server-disableable known flags are disabled');
  ok(r.ignored.includes('settings.privacyPolicy') && r.ignored.includes('save.partASections') && r.ignored.includes('bogus'), 'others reported as ignored');
}
// Effective state of a build with two flags ON (pure functions; the module copy here is flag-less).
{
  const compiled = resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'nav.shopFromBalance,settings.privacyPolicy' });
  const kill = parseKillSwitch({ version: 1, disable: ['nav.shopFromBalance', 'settings.privacyPolicy'], enable: ['ui.hudV2'] });
  const eff = (f: string) => compiled.enabled.has(f as never) && !kill.disabled.includes(f as never);
  ok(!eff('nav.shopFromBalance'), 'kill-switch turns a server-disableable flag OFF');
  ok(eff('settings.privacyPolicy'), 'kill-switch cannot turn off a non-disableable flag');
  ok(!eff('ui.hudV2'), 'kill-switch can never turn a flag ON');
}
// Module kill-switch path (in memory, listeners, never ON).
{
  let calls = 0;
  const off = ff.subscribeFeatureFlags(() => { calls++; });
  const r = ff.applyKillSwitch({ version: 1, disable: ['nav.tabsV2'], enable: FLAG_NAMES });
  ok(r.accepted && calls === 1, 'listener notified on change');
  ok(FLAG_NAMES.every(f => !ff.isFeatureEnabled(f)), 'kill-switch payload enabled nothing');
  ff.applyKillSwitch({ version: 1, disable: ['nav.tabsV2'] });
  ok(calls === 1, 'no notification without change');
  ff.applyKillSwitch({ garbage: true });
  ok(ff.featureFlagSnapshot().find(s => s.name === 'nav.tabsV2')?.killed === true, 'malformed payload leaves state unchanged');
  ff.clearKillSwitch();
  ok(calls === 2 && ff.featureFlagSnapshot().every(s => !s.killed), 'clear restores compiled values');
  off();
}

// --- A-TEK-24: config code never touches save data, storage or network --------------------------------
const configDir = join(appDir, 'game/config');
for (const f of readdirSync(configDir)) {
  const src = readFileSync(join(configDir, f), 'utf8');
  for (const bad of ['AsyncStorage', 'savePersistence', 'saveCheckpoint', 'setItem(', 'getItem(', 'fetch(', 'XMLHttpRequest', 'g.config =', 'Math.random', 'rand(']) {
    ok(!src.includes(bad), `game/config/${f} must not use ${bad}`);
  }
}

// --- build policy (app.config.js) -------------------------------------------------------------------
const throwsBuild = (env: Record<string, string>) => { try { policy.assertFeatureFlagBuildAllowed(env); return false; } catch { return true; } };
const STAGING = 'fci-staging.example.app';
ok(!throwsBuild({}), 'no flags: builds');
ok(!throwsBuild({ EAS_BUILD_PROFILE: 'production' }), 'EAS production without flags: builds');
ok(!throwsBuild({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_FCI_FLAGS: 'nav.shopFromBalance,ui.hudV2' }), 'EAS + known flags: builds');
ok(throwsBuild({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_FCI_FLAGS: 'nav.shopFromBalance,typo.flag' }), 'EAS + unknown flag: fails');
ok(throwsBuild({ EAS_BUILD: 'true', EXPO_PUBLIC_FCI_FLAGS: 'Nav.ShopFromBalance' }), 'EAS (no profile name) + unknown flag: fails');
ok(!throwsBuild({ EXPO_PUBLIC_FCI_FLAGS: 'typo.flag' }), 'local + unknown flag: no throw (runtime ignores it)');
ok(throwsBuild({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_FCI_FLAGS: 'save.exportInternal', EXPO_PUBLIC_DOMAIN: STAGING }), 'export flag in production profile: fails');
ok(throwsBuild({ EAS_BUILD_PROFILE: 'staging-a', EXPO_PUBLIC_FCI_FLAGS: 'save.exportInternal', EXPO_PUBLIC_DOMAIN: STAGING }), 'export flag without test-save import: fails');
ok(!throwsBuild({ EAS_BUILD_PROFILE: 'staging-a', EXPO_PUBLIC_FCI_FLAGS: 'save.exportInternal', EXPO_PUBLIC_DOMAIN: STAGING, EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT: 'true' }), 'export flag in D7 test build: builds');
ok(throwsBuild({ EAS_BUILD_PROFILE: 'staging-a', EXPO_PUBLIC_FCI_FLAGS: 'save.exportInternal', EXPO_PUBLIC_DOMAIN: 'club-empire.replit.app', EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT: 'true' }), 'export flag with production domain: fails');

// app.config.js: both guards active, config passed through untouched, D7 guard intact (A-BEV-04).
{
  const appConfig = req('./app.config.js');
  const saved = { ...process.env };
  const run = (env: Record<string, string>) => {
    process.env = { ...saved, ...env };
    for (const k of Object.keys(process.env)) if (k.startsWith('EAS_') && !(k in env)) delete process.env[k];
    try { const cfg = { name: 'x' }; return appConfig({ config: cfg }) === cfg ? 'same' : 'changed'; } catch (e) { return String((e as Error).message); } finally { process.env = saved; }
  };
  ok(run({}) === 'same', 'app.config.js returns the config unchanged');
  ok(run({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_FCI_FLAGS: 'ui.hudV2' }) === 'same', 'app.config.js: known flag OK');
  ok(/feature-flag guard/.test(run({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_FCI_FLAGS: 'nope' })), 'app.config.js: unknown flag fails the EAS build');
  ok(/test-save guard/.test(run({ EAS_BUILD_PROFILE: 'production', [testSavePolicy.FLAG]: 'true', EXPO_PUBLIC_DOMAIN: STAGING })), 'app.config.js: D7 guard still fails production + test-save flag');
  ok(/test-save guard/.test(run({ EAS_BUILD_PROFILE: 'staging-a', [testSavePolicy.FLAG]: 'true', EXPO_PUBLIC_DOMAIN: 'club-empire.replit.app' })), 'app.config.js: D7 guard still fails staging-a + production domain');
  ok(run({ EAS_BUILD_PROFILE: 'staging-a', [testSavePolicy.FLAG]: 'true', EXPO_PUBLIC_DOMAIN: STAGING }) === 'same', 'app.config.js: D7 test build still builds');
  const src = readFileSync(join(appDir, 'app.config.js'), 'utf8');
  ok(src.indexOf('assertTestSaveBuildAllowed(process.env') < src.indexOf('assertFeatureFlagBuildAllowed(process.env'), 'D7 guard runs first');
}
// eas.json carries no flag selection (owner decides per build).
ok(!readFileSync(join(appDir, 'eas.json'), 'utf8').includes('EXPO_PUBLIC_FCI_FLAGS'), 'eas.json sets no Part A flags');

// --- privacy (A-TEK-30..32) -----------------------------------------------------------------------
ok(/^https:\/\/as-studio\.dk\//.test(PRIVACY_POLICY_URL), 'privacy policy URL is the owner-hosted https page');
const appJson = JSON.parse(readFileSync(join(appDir, 'app.json'), 'utf8')).expo;
// A-TEK-31: app privacy manifest unchanged from RC 1.2.0 (app.json:15-37 at 390eac2).
assert.deepEqual(appJson.ios.privacyManifests, {
  NSPrivacyTracking: false,
  NSPrivacyTrackingDomains: [],
  NSPrivacyAccessedAPITypes: [
    { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults', NSPrivacyAccessedAPITypeReasons: ['CA92.1'] },
    { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp', NSPrivacyAccessedAPITypeReasons: ['C617.1'] },
    { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime', NSPrivacyAccessedAPITypeReasons: ['35F9.1'] },
  ],
}, 'privacy manifest is the RC 1.2.0 manifest'); n++;
ok(JSON.stringify(findForbiddenIdentifiers({ a: 1, game: { walletId: 'w', list: [{ AppUserId: 'x' }] }, shopReceiptIds: ['r'] })) === JSON.stringify(['game.walletId', 'game.list[0].AppUserId']), 'identifier scan finds nested ids (case-insensitive), not receipts');
{
  const { createGame } = await import('./engine');
  ok(findForbiddenIdentifiers(createGame(1)).length === 0, 'a fresh RC game contains no forbidden identifiers');
}

console.log(`config-flags checks passed (${n} assertions)`);
