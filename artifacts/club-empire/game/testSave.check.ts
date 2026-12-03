import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import { advance, createGame, matchSeconds, parseSave, reconcile } from './engine';
import { autopilot } from './sim';
import { BACKUP_KEY, loadSave, SAVE_KEY, type SaveStorage } from './savePersistence';
import {
  META_KEY, PENDING_SAVE_KEY, PRODUCTION_BACKUP_KEY, readMeta, resolveSaveStorage, sanitizeTestSave, stageRestore, stageTestSave,
  TEST_PREFIX, testEnvironment, testSlotKey, testSlotStorage, type TestEnvironment,
} from '../testtools/testSave';

// "Load test save" (test builds only, owner decision D7; CLAUDE_REVIEW/testflight/09-load-test-save.md).
// Run from artifacts/club-empire (scripts/run-checks.mjs does).

const FLAG = 'EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT';
const appDir = process.cwd();
const repoRoot = join(appDir, '../..');

class FakeStorage implements SaveStorage {
  data = new Map<string, string>();
  writes: string[] = [];
  async getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null; }
  async setItem(key: string, value: string) { this.writes.push(key); this.data.set(key, value); }
}
const START = 1_700_000_000_000;
const STAGING: TestEnvironment = { ok: true, host: 'fci-staging.example.app' };
const fixturesDir = join(appDir, 'testtools/fixtures');
const fixtures = (JSON.parse(readFileSync(join(fixturesDir, 'index.json'), 'utf8')) as { id: string; label: string; file: string; bytes: number; sha256: string }[])
  .map(f => ({ ...f, raw: readFileSync(join(fixturesDir, f.file), 'utf8') }));

/** A real player's production save: a played club with purchases. */
function productionSave(): string {
  let g = createGame(START);
  for (let i = 0; i < 40; i++) g = advance(autopilot(g), 60);
  g = { ...g, shopReceiptIds: ['real-receipt-1', 'real-receipt-2'], testAdClaimedAt: START + 5 };
  return JSON.stringify(parseSave(JSON.stringify(g)));
}

/** Mirrors GameContext's load effect + play: resolve storage, load, settle, play, write. */
async function appSession(base: FakeStorage, env: TestEnvironment, now: number, playSeconds: number) {
  const storage = await resolveSaveStorage(base, env, now);
  const loaded = await loadSave(storage, now);
  assert.equal(loaded.kind, 'loaded');
  if (loaded.kind !== 'loaded') throw new Error('not loaded');
  let g = reconcile(loaded.game, now).game;
  await storage.setItem(SAVE_KEY, JSON.stringify(g));
  for (let t = 0; t < playSeconds; t += 5) {
    g = advance(g, 5);
    await storage.setItem(SAVE_KEY, JSON.stringify({ ...g, lastSeen: now + t * 1000 }));
  }
  return { storage, game: g };
}

const policy = createRequire(join(appDir, 'package.json'))('./testSaveBuildPolicy.js') as {
  applyTestSaveBuildGuard(env: Record<string, string | undefined>, log?: unknown): { enabled: boolean };
  TEST_SAVE_GUARD_VAR: string; TEST_SAVE_PROFILES: readonly string[]; normalizeDomain(raw: unknown): string | null; isProductionDomain(host: string): boolean;
};

/**
 * Bundles the two build-time gates the way a production/test build would see them: the env first
 * goes through testSaveBuildPolicy (as metro.config.js does), unless `rawGuard` is given, which
 * simulates a bundle that bypassed metro.config.js with that guard value.
 */
async function bundleGates(flag: string | undefined, domain: string | undefined, rawGuard?: string) {
  const env: Record<string, string | undefined> = { [FLAG]: flag, EXPO_PUBLIC_DOMAIN: domain };
  if (rawGuard === undefined) policy.applyTestSaveBuildGuard(env, {});
  else env[policy.TEST_SAVE_GUARD_VAR] = rawGuard === '' ? undefined : rawGuard;
  const lit = (v: string | undefined) => v === undefined ? 'undefined' : JSON.stringify(v);
  const { build } = createRequire(join(repoRoot, 'artifacts/api-server/package.json'))('esbuild') as typeof import('esbuild');
  const r = await build({
    entryPoints: [join(appDir, 'game/testSaveGate.ts'), join(appDir, 'components/testSaveEntry.ts')],
    bundle: true, write: false, outdir: join(appDir, '.check-build/gates'), format: 'esm', platform: 'neutral', logLevel: 'error', minifySyntax: true,
    define: {
      [`process.env.${FLAG}`]: lit(env[FLAG]),
      'process.env.EXPO_PUBLIC_DOMAIN': lit(env.EXPO_PUBLIC_DOMAIN),
      [`process.env.${policy.TEST_SAVE_GUARD_VAR}`]: lit(env[policy.TEST_SAVE_GUARD_VAR]),
    },
    // Packages and '@/...' stay external: only the gates' own reachability is measured.
    plugins: [{ name: 'external', setup(b) { b.onResolve({ filter: /^[^./]/ }, a => ({ path: a.path, external: true })); } }],
  });
  return r.outputFiles.map(f => f.text).join('\n');
}
const FEATURE_STRINGS = ['club-empire/test-slot', 'Load test save', 'Restore previous save', 'TestSavePanel', 'Testbridge', 'early-10min'];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    if (['node_modules', '.check-build', '.expo', 'dist', 'testtools', 'scripts'].includes(f)) return [];
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}

async function main() {
  // 1. Flag off → the loader is unreachable. -------------------------------------------------
  // Every spelling of the production host (QA L1), no/unparseable host and the placeholder fold out.
  const refusedDomains = [
    'club-empire.replit.app', 'https://club-empire.replit.app', 'https://club-empire.replit.app/', 'HTTPS://CLUB-EMPIRE.REPLIT.APP/',
    'http://club-empire.replit.app:443/api', 'club-empire.replit.app.', 'www.club-empire.replit.app', ' Club-Empire.Replit.App ',
    'https://user@club-empire.replit.app?x=1', 'api.club-empire.replit.app', 'SET-STAGING-DOMAIN.invalid', '', '   ', 'https://', 'not a host', undefined,
  ];
  for (const [flag, domain] of [
    [undefined, 'fci-staging.example.app'], ['1', 'fci-staging.example.app'], ['false', 'fci-staging.example.app'], ['TRUE', 'fci-staging.example.app'],
    [undefined, 'club-empire.replit.app'], [undefined, undefined], ...refusedDomains.map(d => ['true', d] as const),
  ] as const) {
    const text = await bundleGates(flag, domain);
    for (const s of FEATURE_STRINGS) assert.ok(!text.includes(s), `flag=${flag} domain=${domain}: "${s}" must not be bundled`);
    assert.ok(!text.includes('testtools'), `flag=${flag} domain=${domain}: testtools must not be referenced`);
  }
  // Fail closed: a bundle that bypassed the guard (metro.config.js) never contains the feature,
  // even with the flag and a staging host; a forged guard value cannot re-enable a production host.
  for (const [guard, domain] of [['', 'fci-staging.example.app'], ['yes', 'fci-staging.example.app'], ['passed', 'club-empire.replit.app']] as const) {
    const text = await bundleGates('true', domain, guard);
    for (const s of FEATURE_STRINGS) assert.ok(!text.includes(s), `guard=${guard} domain=${domain}: "${s}" must not be bundled`);
  }
  // Positive control: the same bundling does include it for build A.
  const buildA = await bundleGates('true', 'fci-staging.example.app');
  for (const s of FEATURE_STRINGS) assert.ok(buildA.includes(s), `build A must bundle "${s}"`);
  // Nothing else in the app imports testtools/ (only the two gates, behind the flag).
  const importers = walk(appDir).filter(f => /testtools/.test(readFileSync(f, 'utf8'))).map(f => relative(appDir, f)).sort();
  assert.deepEqual(importers, ['components/testSaveEntry.ts', 'game/testSave.check.ts', 'game/testSaveGate.ts'], `unexpected importers of testtools: ${importers}`);
  // Release-env guard (13 §6.1): the flag is never set in committed build/app config, except in the
  // env of the dedicated EAS test profiles (eas.json build.staging-a), whose host must not be production.
  for (const f of ['.replit', 'artifacts/club-empire/app.json', 'eas.json', 'artifacts/club-empire/.env', '.env']) {
    const p = join(repoRoot, f);
    if (existsSync(p)) assert.ok(!readFileSync(p, 'utf8').includes(FLAG), `${f} must not set ${FLAG} (set it only in the staging Repl for build A)`);
  }
  const easPath = join(appDir, 'eas.json');
  if (existsSync(easPath)) {
    const eas = JSON.parse(readFileSync(easPath, 'utf8')) as { build?: Record<string, { env?: Record<string, string> }> };
    const outside = { ...eas, build: Object.fromEntries(Object.entries(eas.build ?? {}).map(([k, v]) => [k, policy.TEST_SAVE_PROFILES.includes(k) ? { ...v, env: {} } : v])) };
    assert.ok(!JSON.stringify(outside).includes(FLAG), `eas.json: ${FLAG} may only appear in the env of ${policy.TEST_SAVE_PROFILES.join(', ')}`);
    for (const name of policy.TEST_SAVE_PROFILES) {
      const host = policy.normalizeDomain(eas.build?.[name]?.env?.EXPO_PUBLIC_DOMAIN);
      assert.ok(host === null || host === '' || !policy.isProductionDomain(host), `eas.json ${name} must not point at production`);
    }
  }

  // 2. Production environment → refuses. -----------------------------------------------------
  const refused: TestEnvironment[] = [
    testEnvironment('club-empire.replit.app', 'sandbox', 'ios'),
    testEnvironment('https://Club-Empire.replit.app/', 'unknown', 'web'),
    testEnvironment(undefined, 'sandbox', 'ios'),
    testEnvironment('', 'sandbox', 'web'),
    testEnvironment('fci-staging.example.app', 'production', 'ios'),
    testEnvironment('fci-staging.example.app', 'production', 'ios', true),
    testEnvironment('fci-staging.example.app', 'unknown', 'ios'),
    ...['www.club-empire.replit.app', 'club-empire.replit.app.', 'HTTP://CLUB-EMPIRE.REPLIT.APP:443/x', 'https://u@club-empire.replit.app?q', 'api.club-empire.replit.app']
      .map(d => testEnvironment(d, 'sandbox', 'ios')),
  ];
  for (const env of refused) assert.equal(env.ok, false);
  assert.deepEqual(testEnvironment('fci-staging.example.app', 'sandbox', 'ios'), { ok: true, host: 'fci-staging.example.app' });
  assert.equal(testEnvironment('fci-staging.example.app', 'unknown', 'ios', true).ok, true, 'Xcode/Metro dev build');
  {
    const base = new FakeStorage();
    const prod = productionSave();
    base.data.set(SAVE_KEY, prod);
    await assert.rejects(stageTestSave(base, fixtures[0].raw, 'x', START, refused[0]), /production API/);
    assert.deepEqual(base.writes, [], 'refused stage writes nothing');
    // Even with a staged activation already on the device, a refused env never switches slots.
    await stageTestSave(base, fixtures[0].raw, 'x', START, STAGING);
    const before = new Map(base.data);
    base.writes = [];
    for (const env of refused) assert.equal(await resolveSaveStorage(base, env, START), base);
    assert.deepEqual(base.writes, []);
    assert.deepEqual(base.data, before);
  }

  // 3. Backup + restore round trip, production save key never written. ------------------------
  for (const fixture of fixtures) {
    const base = new FakeStorage();
    const prod = productionSave();
    base.data.set(SAVE_KEY, prod);
    base.data.set(BACKUP_KEY, prod);
    base.data.set('club-empire/onboarded', '1');
    const prodKeys = new Map([...base.data].filter(([k]) => k.startsWith('club-empire/save/')));
    base.writes = [];

    await stageTestSave(base, fixture.raw, fixture.label, START + 1e9, STAGING);
    const { storage, game } = await appSession(base, STAGING, START + 1e9, matchSeconds(createGame(1)) + 10);
    assert.equal((storage as { testSlot?: boolean }).testSlot, true);
    assert.equal(game.club.name, 'Testbridge Rovers');
    // Load a second test save while the first is active: backup stays the original.
    await stageTestSave(base, fixtures[(fixtures.indexOf(fixture) + 1) % fixtures.length].raw, 'second', START + 2e9, STAGING);
    await appSession(base, STAGING, START + 2e9, 20);

    const touched = base.writes.filter(k => !k.startsWith(TEST_PREFIX));
    assert.deepEqual(touched, [], `${fixture.id}: writes outside the test namespace: ${touched}`);
    for (const [k, v] of prodKeys) assert.equal(base.data.get(k), v, `${fixture.id}: ${k} changed`);
    assert.equal(base.data.get(PRODUCTION_BACKUP_KEY), prod, 'backup is byte-identical');

    assert.equal(await stageRestore(base), true);
    const restored = await resolveSaveStorage(base, STAGING, START + 3e9);
    assert.equal(restored, base, 'restore switches back to the production keys');
    assert.equal(base.data.get(SAVE_KEY), prod, 'production save byte-identical after restore');
    assert.equal(base.data.get(PRODUCTION_BACKUP_KEY), prod, 'backup kept after restore');
    assert.deepEqual(await readMeta(base), { active: false, lastRestore: 'identical', productionSave: 'present' });
    const back = await loadSave(base, START + 3e9);
    assert.ok(back.kind === 'loaded' && JSON.stringify(back.game) === JSON.stringify(parseSave(prod)));
    assert.deepEqual(back.kind === 'loaded' && back.game.shopReceiptIds, ['real-receipt-1', 'real-receipt-2'], 'real purchases untouched');
  }
  {
    // A device without any save: restore reports it and the (empty) production key stays unwritten.
    const base = new FakeStorage();
    await stageTestSave(base, fixtures[0].raw, 'x', START, STAGING);
    await appSession(base, STAGING, START, 10);
    await stageRestore(base);
    assert.equal(await resolveSaveStorage(base, STAGING, START), base);
    assert.ok(!base.writes.includes(SAVE_KEY) && !base.data.has(SAVE_KEY));
    assert.equal((await readMeta(base)).lastRestore, 'no-production-save');
    assert.equal((await loadSave(base, START)).kind, 'new');
  }
  // The slot storage itself cannot reach any key outside the save namespace.
  {
    const base = new FakeStorage();
    const slot = testSlotStorage(base);
    assert.throws(() => testSlotKey('club-empire/shop/sessions/v2'));
    await assert.rejects(Promise.resolve().then(() => slot.setItem('club-empire/ad-free', '1')));
    await slot.setItem(SAVE_KEY, '{}');
    assert.deepEqual(base.writes, [`${TEST_PREFIX}slot/v1`]);
    assert.ok(![META_KEY, PENDING_SAVE_KEY, PRODUCTION_BACKUP_KEY, testSlotKey(SAVE_KEY), testSlotKey(BACKUP_KEY)].some(k => k.startsWith('club-empire/save/')));
  }

  // 4. Purchase fields are stripped. ----------------------------------------------------------
  {
    const g = JSON.parse(fixtures[1].raw);
    Object.assign(g, {
      shopReceiptIds: ['rc_tx_1', 'rc_tx_2'], testAdClaimedAt: START, adFree: true, removeAds: true, entitlements: ['remove_ads'],
      revenueCatAppUserId: 'ce_abc', walletId: 'ce_abc', shopSession: { token: 't' }, purchases: [{ id: 'p' }],
    });
    const { raw, stripped } = sanitizeTestSave(JSON.stringify(g), START + 42);
    const out = JSON.parse(raw);
    assert.deepEqual(out.shopReceiptIds, []);
    assert.equal(out.testAdClaimedAt, 0);
    for (const k of ['adFree', 'removeAds', 'entitlements', 'revenueCatAppUserId', 'walletId', 'shopSession', 'purchases']) assert.ok(!(k in out), `${k} stripped`);
    assert.deepEqual([...stripped].sort(), ['adFree', 'entitlements', 'purchases', 'removeAds', 'revenueCatAppUserId', 'shopReceiptIds', 'shopSession', 'testAdClaimedAt', 'walletId']);
    assert.equal(out.lastSeen, START + 42, 'clock re-stamped: no offline payout on import');
    assert.equal(out.cash, g.cash, 'game data itself is kept');
    assert.throws(() => sanitizeTestSave('not json', START), /valid JSON/);
    assert.throws(() => sanitizeTestSave('[]', START), /not a Football Club Inc save/);
    assert.throws(() => sanitizeTestSave(JSON.stringify({ ...g, version: 9 }), START));
    assert.throws(() => sanitizeTestSave(JSON.stringify({ ...g, cash: 'lots' }), START));
  }

  // 5. Each fixture: integrity, loads through the real loader and plays a matchday. -----------
  assert.deepEqual(fixtures.map(f => f.id), ['early-10min', 'mid-10h', 'late-1000h', 'teams-60', 'teams-100']);
  for (const f of fixtures) {
    assert.equal(createHash('sha256').update(f.raw).digest('hex'), f.sha256, `${f.id}: index.json hash`);
    assert.equal(Buffer.byteLength(f.raw), f.bytes);
    assert.deepEqual(JSON.parse(f.raw).shopReceiptIds, [], `${f.id}: fixture carries no receipts`);
    const base = new FakeStorage();
    await stageTestSave(base, f.raw, f.label, START, STAGING);
    const storage = await resolveSaveStorage(base, STAGING, START);
    const loaded = await loadSave(storage, START);
    assert.ok(loaded.kind === 'loaded' && loaded.source === 'primary', `${f.id}: loads`);
    if (loaded.kind !== 'loaded') continue;
    const g0 = loaded.game;
    const md0 = g0.ls?.cal.md ?? -1, round0 = g0.league.round, season0 = g0.league.season;
    let g = g0;
    for (let i = 0; i < Math.ceil((matchSeconds(g0) + 30) / 5); i++) g = advance(g, 5);
    const played = (g.ls?.cal.md ?? -1) > md0 || g.league.round !== round0 || g.league.season !== season0;
    assert.ok(played, `${f.id}: a matchday was played`);
    await storage.setItem(SAVE_KEY, JSON.stringify(g));
    parseSave((await storage.getItem(SAVE_KEY))!);
    assert.ok(!base.writes.includes(SAVE_KEY), `${f.id}: production key untouched`);
    console.log(`  ${f.id}: ${(f.bytes / 1024).toFixed(1)} KB, matchday ${md0} → ${g.ls?.cal.md}, round ${round0} → ${g.league.round}`);
  }

  console.log('Test save loader checks passed: flag off/production host → loader not bundled, production env refused, backup + restore byte-identical, production save keys never written, purchase fields stripped, every fixture loads and plays a matchday.');
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
