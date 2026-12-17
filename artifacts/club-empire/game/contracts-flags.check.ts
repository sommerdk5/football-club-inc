// WP04: feature-flag register, build policy and kill-switch (MASTER-del-A §2.3, §2.4; A-TEK-20..32).
// The real tests for game/contracts/** live here because run-checks.mjs only discovers game/*.check.ts
// and tsconfig only excludes that pattern from typecheck.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { FLAG_NAMES, FLAG_REGISTRY, isFlagName, type FlagDef } from './contracts/flagRegistry';
import { TUNING_SCHEMA, isTuningKey } from './contracts/tuningSchema';
import { ACTIVE_TUNING } from './contracts/tuning';
import { findForbiddenIdentifiers, PRIVACY_POLICY_URL } from './contracts/privacy';

const appDir = process.cwd(); // run-checks.mjs runs checks with cwd = artifacts/club-empire
const req = createRequire(join(appDir, 'package.json'));
const policy = req('./game/contracts/flagBuildPolicy.js');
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
  // Part A: a WP. Round 3 (6.12.2026): the track, "R3-<track>" (R3-A1, R3-B, R3-C2, R3-E, ...).
  // After launch: "R4-<version>" (R4-201 = 2.0.1, owner order 17.12.2026).
  ok(/^(WP\d\d|R3-[A-F]\d?|R4-\d{3})$/.test(d.owner), `${name}: owner is a WP, a round-3 track or a post-launch version`);
  ok(typeof d.serverMayDisable === 'boolean', `${name}: serverMayDisable stated`);
  ok(['TF1', 'TF2', 'TF3', 'TF4', 'TF5'].includes(d.enableInTF), `${name}: TF stated`);
  ok(['TF1', 'TF2'].includes(d.enableInTF), `${name}: Part A features are planned for TF1/TF2 (§9)`);
  // Part A: MASTER-del-A IDs. Round 3: the owner's decision, "R3-D5", "R3-F1", "R3-L2", "R3-TFA-01".
  // Post-launch: "R4-<version>-<item>" (R4-201-1 = 2.0.1 item 1 of the owner order 17.12.2026).
  ok(d.reqIds.length > 0 && d.reqIds.every(r => /^A-[A-Z]+-\d\d$/.test(r) || /^R3-(?:[DFL]\d+|TFA-0[1-6])$/.test(r) || /^R4-\d{3}-\d+$/.test(r)), `${name}: requirement IDs`);
  ok(d.requiresTuning.every(isTuningKey), `${name}: requiresTuning lists only known TUNING keys`);
  ok(Object.isFrozen(d) && Object.isFrozen(FLAG_REGISTRY) && Object.isFrozen(d.reqIds) && Object.isFrozen(d.requiresTuning) && Object.isFrozen(d.requiresFlags), `${name}: frozen, incl. arrays`);
  ok(d.requiresFlags.every(p => isFlagName(p) && p !== name), `${name}: requiresFlags lists other known flags`);
  // One feature, one flag: a requirement (other than shared A-CFG/A-BEV references) is gated once.
  for (const r of d.reqIds) {
    if (r.startsWith('A-CFG-') || r.startsWith('A-BEV-')) continue;
    ok(!reqSeen.has(r), `${r} gated by both ${reqSeen.get(r)} and ${name}`);
    reqSeen.set(r, name);
  }
}
// requiresFlags is acyclic, and a parent is never planned for a later TF than its child.
{
  const tfIdx = (n: string) => Number(FLAG_REGISTRY[n as keyof typeof FLAG_REGISTRY].enableInTF.slice(2));
  const visit = (n: string, path: string[]): void => {
    ok(!path.includes(n), `requiresFlags cycle: ${[...path, n].join(' → ')}`);
    for (const p of FLAG_REGISTRY[n as keyof typeof FLAG_REGISTRY].requiresFlags) { ok(tfIdx(p) <= tfIdx(n), `${n} (TF${tfIdx(n)}) needs ${p} planned no later`); visit(p, [...path, n]); }
  };
  for (const name of FLAG_NAMES) visit(name, []);
}
// save.partASections is WP02's save flag (coordinator 5.12.2026): TF1, OFF, never server-disableable.
{
  const d = FLAG_REGISTRY['save.partASections'];
  ok(d.owner === 'WP02' && d.enableInTF === 'TF1' && d.serverMayDisable === false && d.defaultValue === false, 'save.partASections: WP02, TF1, OFF, not server-disableable');
  ok(!isFlagName('save.framework'), 'no separate save.framework flag (coordinator correction)');
}

// A-CFG-03: no Part A flag needs an economic key (they could never be switched on in Part A).
for (const name of FLAG_NAMES) {
  for (const k of FLAG_REGISTRY[name].requiresTuning) ok(TUNING_SCHEMA[k].category !== 'economic', `${name} must not need economic key ${k} in Part A`);
}

// --- JS build policy mirrors the register ------------------------------------------------------------
ok(JSON.stringify([...policy.KNOWN_FLAGS].sort()) === JSON.stringify([...FLAG_NAMES].sort()), 'flagBuildPolicy.KNOWN_FLAGS == flagRegistry');
{
  const fromRegistry = Object.fromEntries(FLAG_NAMES.filter(f => FLAG_REGISTRY[f].requiresFlags.length).map(f => [f, [...FLAG_REGISTRY[f].requiresFlags]]));
  assert.deepEqual(JSON.parse(JSON.stringify(policy.FLAG_DEPENDENCIES)), fromRegistry, 'flagBuildPolicy.FLAG_DEPENDENCIES == requiresFlags'); n++;
}
ok(JSON.stringify([...policy.INTERNAL_ONLY_FLAGS].sort()) === JSON.stringify(FLAG_NAMES.filter(f => FLAG_REGISTRY[f].internalOnly).sort()), 'INTERNAL_ONLY_FLAGS == internalOnly in register');

// --- resolution: defaults OFF, unknown fail closed (pure functions) -------------------------------
const ff = await import('./contracts/featureFlags'); // dynamic: env above is in place before module state is computed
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

// --- store semantics (review R2, R3, R5) -----------------------------------------------------------------
{
  const mk = (flags: string, onErr?: (e: unknown) => void) => ff.createFeatureFlagStore(resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: flags }), FLAG_REGISTRY, onErr);
  // R2: each server answer REPLACES the previous one; never more ON than the build value.
  const st = mk('nav.tabsV2,ui.hudV2');
  st.applyKillSwitch({ version: 1, disable: ['nav.tabsV2'] });
  ok(!st.isEnabled('nav.tabsV2') && st.isEnabled('ui.hudV2'), 'first answer kills nav.tabsV2 only');
  st.applyKillSwitch({ version: 1, disable: ['ui.hudV2'] });
  ok(st.isEnabled('nav.tabsV2'), 'R2: a later answer replaces the earlier one (catches "union instead of replace")');
  ok(!st.isEnabled('ui.hudV2'), 'R2: the later answer applies');
  st.applyKillSwitch({ version: 1, disable: [] });
  ok(st.isEnabled('nav.tabsV2') && st.isEnabled('ui.hudV2'), 'R2: an empty answer returns every flag to its build value');
  st.applyKillSwitch({ version: 1, disable: ['nav.tabsV2', 'ui.hudV2'] });
  st.clearKillSwitch();
  ok(st.isEnabled('nav.tabsV2') && st.isEnabled('ui.hudV2'), 'R2: clear returns to build values');
  // Opposite direction: never above the build value.
  for (const payload of [{ version: 1, disable: [] }, { version: 1, disable: ['ui.typographyV2'], enable: FLAG_NAMES }, { version: 1, disable: [], enable: ['nav.shopFromBalance'] }]) {
    st.applyKillSwitch(payload);
    ok(FLAG_NAMES.filter(f => st.isEnabled(f)).every(f => f === 'nav.tabsV2' || f === 'ui.hudV2'), 'R2: no answer turns on a flag the build left OFF');
  }
  st.clearKillSwitch();
  ok(FLAG_NAMES.filter(f => st.isEnabled(f)).sort().join() === 'nav.tabsV2,ui.hudV2', 'R2: clear never goes above the build value');
  ok(FLAG_NAMES.every(f => !mk('').isEnabled(f)), 'store without build flags: all OFF');

  // R3: a throwing listener does not stop the others or reach the caller.
  const errors: unknown[] = [];
  const st3 = mk('nav.tabsV2', e => errors.push(e));
  const order: string[] = [];
  st3.subscribe(() => { order.push('a'); });
  st3.subscribe(() => { order.push('boom'); throw new Error('listener failed'); });
  st3.subscribe(() => { order.push('c'); });
  let threw = false;
  try { st3.applyKillSwitch({ version: 1, disable: ['nav.tabsV2'] }); } catch { threw = true; }
  ok(!threw, 'R3: applyKillSwitch does not throw when a listener throws');
  ok(order.join() === 'a,boom,c' && errors.length === 1, 'R3: listeners after the failing one are still notified; error reported');
  ok(!st3.isEnabled('nav.tabsV2'), 'R3: state updated despite the failing listener');
  try { st3.clearKillSwitch(); } catch { threw = true; }
  ok(!threw && order.join() === 'a,boom,c,a,boom,c' && errors.length === 2, 'R3: clearKillSwitch isolates listeners too');
  const st3b = mk('nav.tabsV2', () => { throw new Error('reporter fails too'); });
  st3b.subscribe(() => { throw new Error('x'); });
  try { st3b.applyKillSwitch({ version: 1, disable: ['nav.tabsV2'] }); } catch { threw = true; }
  ok(!threw, 'R3: a failing error reporter is contained as well');

  // R5: requiresFlags. A child counts as OFF while a parent is OFF (build or kill-switch).
  const child = resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'club.stadiumStages' });
  ok(!child.enabled.has('club.stadiumStages') && /required flag/.test(child.refused.get('club.stadiumStages') ?? ''), 'R5: child without parent is OFF at build resolution');
  const st5 = mk('club.stadiumCard,club.stadiumStages,squad.multiSelectUndo');
  ok(st5.isEnabled('club.stadiumStages') && st5.isEnabled('club.stadiumCard'), 'R5: child ON with parent ON');
  ok(!st5.isEnabled('squad.multiSelectUndo'), 'R5: multiSelectUndo needs directActions');
  st5.applyKillSwitch({ version: 1, disable: ['club.stadiumCard'] });
  ok(!st5.isEnabled('club.stadiumStages'), 'R5: killing the parent turns the child OFF');
  st5.clearKillSwitch();
  ok(st5.isEnabled('club.stadiumStages'), 'R5: child back with its parent');
  const fake = { 'x.parent': { ...FLAG_REGISTRY['nav.tabsV2'] }, 'x.child': { ...FLAG_REGISTRY['nav.tabsV2'], requiresFlags: ['x.parent'] }, 'x.grand': { ...FLAG_REGISTRY['nav.tabsV2'], requiresFlags: ['x.child'] } } as unknown as Record<string, FlagDef>;
  ok(resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'x.grand,x.child' }, fake).enabled.size === 0, 'R5: dependencies resolve transitively');
  const stF = ff.createFeatureFlagStore(resolveCompiledFlags({ EXPO_PUBLIC_FCI_FLAGS: 'x.parent,x.child,x.grand' }, fake), fake);
  stF.applyKillSwitch({ version: 1, disable: ['x.parent'] });
  ok(!stF.isEnabled('x.grand' as never) && !stF.isEnabled('x.child' as never), 'R5: killing a grandparent turns the chain OFF');
}

// --- A-TEK-24: config code never touches save data, storage or network --------------------------------
const configDir = join(appDir, 'game/contracts');
for (const f of readdirSync(configDir)) {
  const src = readFileSync(join(configDir, f), 'utf8');
  for (const bad of ['AsyncStorage', 'savePersistence', 'saveCheckpoint', 'setItem(', 'getItem(', 'fetch(', 'XMLHttpRequest', 'g.config =', 'Math.random', 'rand(']) {
    ok(!src.includes(bad), `game/contracts/${f} must not use ${bad}`);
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
ok(throwsBuild({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_FCI_FLAGS: 'club.stadiumStages' }), 'EAS + child flag without its parent: fails');
ok(!throwsBuild({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_FCI_FLAGS: 'club.stadiumStages,club.stadiumCard' }), 'EAS + child with parent: builds');
ok(throwsBuild({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_FCI_FLAGS: '__proto__,constructor' }), 'EAS + prototype names: fails, no crash');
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
// eas.json: only the launch profiles tf-a (TF-B) and production carry a flag selection, and each is
// EXACTLY policy.launchFlags(profile) = register minus LAUNCH_EXCLUDED minus PROFILE_EXCLUDED[profile],
// in register order (round 3, owner decision D2 6.12.2026; semantics in flagBuildPolicy.js). A flag
// appended to the register is therefore required in both lists unless it is excluded with a reason.
{
  const eas = JSON.parse(readFileSync(join(appDir, 'eas.json'), 'utf8')) as { build: Record<string, { env?: Record<string, string> }> };
  const withFlags = Object.keys(eas.build).filter(name => eas.build[name].env?.EXPO_PUBLIC_FCI_FLAGS !== undefined);
  ok(JSON.stringify(withFlags) === JSON.stringify([...policy.LAUNCH_PROFILES]), `only the launch profiles (tf-a, production) set EXPO_PUBLIC_FCI_FLAGS (got ${withFlags.join(', ') || 'none'})`);
  const known = policy.KNOWN_FLAGS as readonly string[];
  const excluded = policy.LAUNCH_EXCLUDED as Record<string, string>;
  const perProfile = policy.PROFILE_EXCLUDED as Record<string, Record<string, string>>;
  // The exclusion lists themselves: known flags, a written reason, frozen, no overlap.
  ok(Object.isFrozen(excluded) && Object.isFrozen(perProfile), 'exclusion lists are frozen');
  ok(JSON.stringify(Object.keys(perProfile).sort()) === JSON.stringify([...policy.LAUNCH_PROFILES].sort()), 'PROFILE_EXCLUDED has exactly the launch profiles');
  for (const [where, list] of [['LAUNCH_EXCLUDED', excluded], ...Object.entries(perProfile).map(([p, l]) => [`PROFILE_EXCLUDED.${p}`, l] as const)] as const) {
    for (const [f, why] of Object.entries(list)) {
      ok(known.includes(f), `${where}: ${f} is a registered flag`);
      ok(typeof why === 'string' && why.trim().length >= 20, `${where}: ${f} has a written reason`);
      ok(where === 'LAUNCH_EXCLUDED' || !(f in excluded), `${where}: ${f} is already in LAUNCH_EXCLUDED`);
    }
  }
  // D2 (6.12.2026): these four stay registered (code kept) but are in no launch list.
  for (const f of ['squad.directActions', 'squad.multiSelectUndo', 'ui.consequences', 'save.exportInternal']) {
    ok(known.includes(f) && f in excluded, `D2: ${f} registered and launch-excluded`);
  }
  // Internal-only flags never reach a launch list (production must exclude save.exportInternal).
  for (const f of policy.INTERNAL_ONLY_FLAGS as readonly string[]) ok(f in excluded, `internal-only ${f} is launch-excluded`);
  // A flag whose required flag is excluded is excluded too (otherwise the EAS guard refuses the list).
  for (const profile of policy.LAUNCH_PROFILES as readonly string[]) {
    const expected = policy.launchFlags(profile) as string[];
    const listed = policy.parseFlagList(eas.build[profile]?.env?.EXPO_PUBLIC_FCI_FLAGS) as string[];
    ok(new Set(listed).size === listed.length, `${profile}: no duplicate flags`);
    const unknown = listed.filter(f => !known.includes(f));
    ok(unknown.length === 0, `${profile}: unknown flag(s) ${unknown.join(', ')}`);
    const extra = listed.filter(f => !expected.includes(f)), missing = expected.filter(f => !listed.includes(f));
    ok(extra.length === 0, `${profile}: excluded flag(s) listed: ${extra.join(', ')} (remove them, or take them out of the exclusion list with an owner decision)`);
    ok(missing.length === 0, `${profile}: missing flag(s) ${missing.join(', ')} (append them last, or exclude them with a reason in flagBuildPolicy.js)`);
    ok(JSON.stringify(listed) === JSON.stringify(expected), `${profile}: flags in register order`);
    for (const f of expected) for (const p of (policy.FLAG_DEPENDENCIES as Record<string, readonly string[]>)[f] ?? []) ok(expected.includes(p), `${profile}: ${f} needs ${p}, which is excluded`);
    ok(policy.featureFlagBuildDecision({ EXPO_PUBLIC_FCI_FLAGS: listed.join(','), EAS_BUILD_PROFILE: profile }).refusal === null, `${profile}: the EAS flag guard accepts the list without a test-save build`);
  }
  ok(!(policy.launchFlags('production') as string[]).includes('save.exportInternal'), 'production excludes save.exportInternal');
  ok((policy.launchFlags('production') as string[]).includes('settings.privacyPolicy') && !(policy.launchFlags('tf-a') as string[]).includes('settings.privacyPolicy'), 'privacy link: production ON, tf-a OFF');
  // The rule is strict in both directions: a simulated new flag is required, an excluded one refused.
  {
    const sim = (extraKnown: string[], extraExcluded: Record<string, string>, profile: string) => {
      const k = [...known, ...extraKnown];
      return k.filter(f => !(f in excluded) && !(f in extraExcluded) && !(f in perProfile[profile]));
    };
    ok(sim(['x.newFeature'], {}, 'production').at(-1) === 'x.newFeature' && sim(['x.newFeature'], {}, 'tf-a').at(-1) === 'x.newFeature', 'a newly appended flag is required last in both lists');
    ok(!sim(['x.newFeature'], { 'x.newFeature': 'why' }, 'production').includes('x.newFeature'), 'an excluded new flag is not expected');
    ok(JSON.stringify(sim([], {}, 'production')) === JSON.stringify(policy.launchFlags('production')), 'launchFlags = register minus exclusions');
  }
  let threw = false; try { policy.launchFlags('staging-a'); } catch { threw = true; }
  ok(threw, 'launchFlags refuses a non-launch profile');
}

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
ok(JSON.stringify(findForbiddenIdentifiers({ s: { token: 't' } })) === JSON.stringify(['s.token']), 'a loose shop-session token is found (review info)');
{
  const { createGame } = await import('./engine');
  ok(findForbiddenIdentifiers(createGame(1)).length === 0, 'a fresh RC game contains no forbidden identifiers');
}

console.log(`contracts-flags checks passed (${n} assertions)`);
