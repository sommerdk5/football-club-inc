import assert from 'node:assert/strict';
import {
  createShopSessionManager,
  isShopUnauthorized,
  LEGACY_SHOP_SESSION_ORIGINS,
  MAX_RETIRED_SHOP_SESSIONS,
  normalizeShopOrigin,
  SHOP_SESSION_LEGACY_KEY,
  SHOP_SESSIONS_KEY,
  SHOP_SESSIONS_UNREADABLE_KEY,
  ShopHttpError,
  ShopSessionStoreTooNewError,
  shopSessionSlot,
  syncAllShopSessions,
  walletBoundToOtherEnvironment,
  type ShopSession,
  type ShopSessionStorage,
} from './shopSessionCore';

// Shop session store per API origin, against in-memory storage and fake servers (no network).

const memoryStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  const storage: ShopSessionStorage & { data: Map<string, string>; failReads: boolean } = {
    data,
    failReads: false,
    async getItem(key) {
      if (storage.failReads) throw new Error('storage unavailable');
      return data.get(key) ?? null;
    },
    async setItem(key, value) { data.set(key, value); },
  };
  return storage;
};

/** A fake API server: its own wallet table (one per origin / database). */
const fakeServer = (prefix: string) => {
  const wallets = new Map<string, string>(); // token -> appUserId
  const credits = new Map<string, number>(); // appUserId -> pending cash
  const seenTokens = new Set<string>(); // every token this server was ever sent
  let next = 0;
  const server = {
    wallets,
    credits,
    seenTokens,
    created: 0,
    async create(): Promise<ShopSession> {
      await new Promise((resolve) => setTimeout(resolve, 2));
      next += 1;
      server.created += 1;
      const session = { appUserId: `ce_${prefix}_${next}`, token: `${prefix}-token-${next}` };
      wallets.set(session.token, session.appUserId);
      return session;
    },
    /** An authenticated call: 401 unless this server knows the token. */
    async call(session: ShopSession) {
      seenTokens.add(session.token);
      const appUserId = wallets.get(session.token);
      if (!appUserId || appUserId !== session.appUserId) throw new ShopHttpError(401, 'Shop session is invalid.');
      return appUserId;
    },
  };
  return server;
};

const STAGING = 'staging.example.test';
// The production origin the pre-origin builds used (the default legacy owner).
// Only a string here: the checks never contact any network host.
const PRODUCTION = LEGACY_SHOP_SESSION_ORIGINS[0];
assert.equal(PRODUCTION, 'club-empire.replit.app');

// Origin normalisation.
assert.equal(normalizeShopOrigin('https://API.Example.test/'), 'api.example.test');
assert.equal(normalizeShopOrigin('api.example.test'), 'api.example.test');
assert.equal(normalizeShopOrigin('  http://localhost:8080// '), 'localhost:8080');
assert.equal(normalizeShopOrigin(''), null);
assert.equal(normalizeShopOrigin(undefined), null);
assert.ok(isShopUnauthorized(new ShopHttpError(401, 'x')));
assert.ok(!isShopUnauthorized(new ShopHttpError(503, 'x')));
assert.ok(!isShopUnauthorized(new Error('401')));

// 1. Sessions are kept per API origin: a staging session is never sent to production.
{
  const storage = memoryStorage();
  const staging = fakeServer('stg');
  const production = fakeServer('prd');
  const stagingManager = createShopSessionManager(storage, STAGING, staging.create);
  const stagingSession = await stagingManager.getOrCreate();
  assert.equal(await staging.call(stagingSession), stagingSession.appUserId);

  // Same device, production build: its own session, created on production.
  const productionManager = createShopSessionManager(storage, PRODUCTION, production.create);
  assert.equal(await productionManager.getExisting(), null, 'no session for a new origin');
  const { session: productionSession } = await productionManager.withSession((s) => production.call(s));
  assert.notEqual(productionSession.token, stagingSession.token);
  assert.equal(production.created, 1);
  assert.equal((await productionManager.sessions()).retired.length, 0, 'nothing retired: no 401 happened');

  // Back on staging (new process): the staging wallet is still there, unchanged.
  const stagingAgain = createShopSessionManager(storage, STAGING, staging.create);
  assert.deepEqual(await stagingAgain.getExisting(), stagingSession);
  assert.equal(staging.created, 1);
}

// 2. Legacy v1 session: only the production origin adopts it; staging never sees it (R11).
{
  const legacy = { appUserId: 'ce_legacy', token: 'legacy-token' };
  const legacyRaw = JSON.stringify(legacy);
  const storage = memoryStorage({ [SHOP_SESSION_LEGACY_KEY]: legacyRaw });
  const staging = fakeServer('stg');
  const stagingManager = createShopSessionManager(storage, STAGING, staging.create);
  assert.equal(stagingManager.ownsLegacy, false);
  assert.equal(await stagingManager.getExisting(), null, 'staging does not adopt the legacy session');
  const { session: stagingSession } = await stagingManager.withSession((s) => staging.call(s));
  assert.notEqual(stagingSession.token, legacy.token);
  assert.ok(!staging.seenTokens.has(legacy.token), 'the production token is never sent to staging');

  const production = fakeServer('prd');
  production.wallets.set(legacy.token, legacy.appUserId);
  const productionManager = createShopSessionManager(storage, PRODUCTION, production.create);
  assert.equal(productionManager.ownsLegacy, true);
  const { session } = await productionManager.withSession((s) => production.call(s));
  assert.deepEqual(session, legacy, 'a valid legacy session keeps its wallet');
  assert.equal(production.created, 0);
  assert.equal(storage.data.get(SHOP_SESSION_LEGACY_KEY), legacyRaw, 'legacy key is left byte-identical');
  assert.equal(JSON.parse(storage.data.get(SHOP_SESSIONS_KEY)!).legacyAdoptedBy, PRODUCTION);

  // Custom legacy origins (e.g. a future production host) are honoured; normalised.
  const custom = createShopSessionManager(memoryStorage({ [SHOP_SESSION_LEGACY_KEY]: legacyRaw }),
    'api.new-prod.test', production.create, { legacyOrigins: ['https://API.new-prod.test/'] });
  assert.deepEqual(await custom.getExisting(), legacy);
  const none = createShopSessionManager(memoryStorage({ [SHOP_SESSION_LEGACY_KEY]: legacyRaw }),
    PRODUCTION, production.create, { legacyOrigins: [] });
  assert.equal(await none.getExisting(), null, 'no legacy origins: nobody adopts');
}

// 3. 401 (staging session against production): retired (kept), replaced once, then works.
{
  const stale = { appUserId: 'ce_stg_old', token: 'stg-old-token' };
  const storage = memoryStorage({ [SHOP_SESSION_LEGACY_KEY]: JSON.stringify(stale) });
  const production = fakeServer('prd');
  const manager = createShopSessionManager(storage, PRODUCTION, production.create);
  const { session, value } = await manager.withSession((s) => production.call(s));
  assert.equal(value, session.appUserId);
  assert.notEqual(session.token, stale.token);
  assert.equal(production.created, 1, 'exactly one new session');
  const state = await manager.sessions();
  assert.deepEqual(state.current, session);
  assert.deepEqual(state.retired, [stale], 'the rejected session is kept, not deleted');

  // Later calls keep using the new session; no further sessions are created.
  await manager.withSession((s) => production.call(s));
  assert.equal(production.created, 1);
}

// 4. Recreate only once: if the new session is also rejected, the error propagates.
{
  const storage = memoryStorage();
  const broken = fakeServer('brk');
  const manager = createShopSessionManager(storage, PRODUCTION, broken.create);
  let calls = 0;
  await assert.rejects(
    manager.withSession(async () => { calls += 1; throw new ShopHttpError(401, 'Shop session is invalid.'); }),
    (error) => isShopUnauthorized(error),
  );
  assert.equal(calls, 2, 'operation retried exactly once');
  assert.equal(broken.created, 2, 'initial session + one replacement, no loop');
  // Other errors never replace the session.
  const before = await manager.getExisting();
  await assert.rejects(manager.withSession(async () => { throw new ShopHttpError(503, 'down'); }));
  assert.deepEqual(await manager.getExisting(), before);
  assert.equal(broken.created, 2);
}

// 5. Concurrency: parallel callers with a stale session create one new session, not several.
{
  const stale = { appUserId: 'ce_old', token: 'old-token' };
  const storage = memoryStorage({ [SHOP_SESSION_LEGACY_KEY]: JSON.stringify(stale) });
  const production = fakeServer('prd');
  const manager = createShopSessionManager(storage, PRODUCTION, production.create);
  const results = await Promise.all(Array.from({ length: 6 }, () => manager.withSession((s) => production.call(s))));
  assert.equal(production.created, 1, 'one replacement for all callers');
  assert.equal(new Set(results.map((r) => r.session.token)).size, 1);
  assert.deepEqual((await manager.sessions()).retired, [stale]);

  const fresh = memoryStorage();
  const server = fakeServer('new');
  const freshManager = createShopSessionManager(fresh, PRODUCTION, server.create);
  const created = await Promise.all(Array.from({ length: 6 }, () => freshManager.getOrCreate()));
  assert.equal(server.created, 1, 'concurrent first use creates one wallet');
  assert.equal(new Set(created.map((s) => s.token)).size, 1);
}

// 6. No orphaned purchases: a retired wallet that becomes reachable again is still drained.
{
  const storage = memoryStorage();
  const production = fakeServer('prd');
  const manager = createShopSessionManager(storage, PRODUCTION, production.create);
  const original = await manager.getOrCreate();
  production.credits.set(original.appUserId, 1513); // a paid purchase credited to the original wallet
  // Server temporarily does not recognise it (e.g. misconfigured deploy): it is replaced.
  production.wallets.delete(original.token);
  const { session: replacement } = await manager.withSession((s) => production.call(s));
  assert.notEqual(replacement.token, original.token);
  production.credits.set(replacement.appUserId, 53);

  let collected = 0;
  const signals: boolean[] = [];
  const syncOne = async (session: ShopSession, isCurrent: boolean) => {
    const appUserId = await production.call(session);
    collected += production.credits.get(appUserId) ?? 0;
    production.credits.delete(appUserId);
    signals.push(isCurrent);
  };
  await syncAllShopSessions(manager, syncOne);
  assert.equal(collected, 53, 'retired wallet still unreachable: its failure is ignored, current syncs');
  assert.deepEqual(signals, [true]);

  // The original wallet becomes reachable again: its paid credit is collected.
  production.wallets.set(original.token, original.appUserId);
  await syncAllShopSessions(manager, syncOne);
  assert.equal(collected, 53 + 1513, 'credit paid to the original wallet is not lost');
  assert.deepEqual(signals, [true, false, true], 'retired sessions are synced as non-current');

  // A 401 on the current session during background sync retires it without creating one.
  production.wallets.delete(replacement.token);
  const createdBefore = production.created;
  await syncAllShopSessions(manager, syncOne);
  assert.equal(production.created, createdBefore, 'background sync never creates sessions');
  const after = await manager.sessions();
  assert.equal(after.current, null);
  assert.deepEqual(after.retired.map((s) => s.token), [replacement.token, original.token]);

  // Other errors on the current session propagate (for backoff) and do not retire it.
  const next = await manager.getOrCreate();
  await assert.rejects(syncAllShopSessions(manager, async (s, isCurrent) => {
    if (isCurrent) throw new ShopHttpError(500, 'boom');
    void s;
  }));
  assert.deepEqual((await manager.sessions()).current, next);
}

// 7. A storage read error propagates and never replaces a saved session.
{
  const storage = memoryStorage();
  const production = fakeServer('prd');
  const manager = createShopSessionManager(storage, PRODUCTION, production.create);
  const saved = await manager.getOrCreate();
  storage.failReads = true;
  await assert.rejects(manager.getOrCreate(), /storage unavailable/);
  await assert.rejects(manager.withSession((s) => production.call(s)), /storage unavailable/);
  storage.failReads = false;
  assert.deepEqual(await manager.getExisting(), saved);
  assert.equal(production.created, 1);
}

// 8. Malformed stored data is treated as no session; the retired list is capped.
{
  const storage = memoryStorage({ [SHOP_SESSIONS_KEY]: '{not json' });
  const production = fakeServer('prd');
  const manager = createShopSessionManager(storage, PRODUCTION, production.create);
  assert.equal(await manager.getExisting(), null);
  for (let i = 0; i < MAX_RETIRED_SHOP_SESSIONS + 3; i += 1) {
    const session = await manager.getOrCreate();
    assert.equal(await manager.retire(session), true);
    assert.equal(await manager.retire(session), false, 'retiring twice is a no-op');
  }
  const { retired } = await manager.sessions();
  assert.deepEqual(JSON.parse(storage.data.get(SHOP_SESSIONS_UNREADABLE_KEY)!), ['{not json'],
    'the unreadable store is copied before it is replaced');
  assert.equal(retired.length, MAX_RETIRED_SHOP_SESSIONS);
  assert.equal(retired[0].appUserId, `ce_prd_${MAX_RETIRED_SHOP_SESSIONS + 3}`, 'newest first');
  // A stale caller cannot retire a session that already replaced it.
  const current = await manager.getOrCreate();
  assert.equal(await manager.retire({ appUserId: 'ce_other', token: 'other' }), false);
  assert.deepEqual(await manager.getExisting(), current);
}

// ---------------------------------------------------------------------------
// Device transition matrix (R11/D5). One `storage` = one device's AsyncStorage
// across app updates; a new manager = a new build/process. Synthetic data only.
// ---------------------------------------------------------------------------
const servers = () => {
  const staging = fakeServer('stg');
  const production = fakeServer('prd');
  return {
    staging,
    production,
    stagingBuild: (storage: ShopSessionStorage) => createShopSessionManager(storage, STAGING, staging.create),
    productionBuild: (storage: ShopSessionStorage) => createShopSessionManager(storage, PRODUCTION, production.create),
  };
};
/** A device that ran 1.1.0 (pre-origin): one production wallet in the v1 key, with a paid credit. */
const upgradedDevice = (production: ReturnType<typeof fakeServer>, credit = 668) => {
  const legacy = { appUserId: 'ce_prd_legacy', token: 'prd-legacy-token' };
  production.wallets.set(legacy.token, legacy.appUserId);
  if (credit) production.credits.set(legacy.appUserId, credit);
  const legacyRaw = JSON.stringify(legacy);
  return { legacy, legacyRaw, storage: memoryStorage({ [SHOP_SESSION_LEGACY_KEY]: legacyRaw }) };
};
/** Background ShopSync as the app runs it at start (never creates a session). */
const shopSync = async (manager: ReturnType<typeof createShopSessionManager>, server: ReturnType<typeof fakeServer>) => {
  let collected = 0;
  await syncAllShopSessions(manager, async (session) => {
    const appUserId = await server.call(session);
    collected += server.credits.get(appUserId) ?? 0;
    server.credits.delete(appUserId);
  });
  return collected;
};
const openShop = async (manager: ReturnType<typeof createShopSessionManager>, server: ReturnType<typeof fakeServer>) =>
  (await manager.withSession((s) => server.call(s))).session;

// M1. Fresh install, production build: one new wallet, nothing else written.
{
  const { production, productionBuild } = servers();
  const storage = memoryStorage();
  const build = productionBuild(storage);
  assert.equal(await shopSync(build, production), 0);
  assert.equal(production.created, 0, 'app start without opening the shop creates no wallet');
  const session = await openShop(build, production);
  assert.equal(production.created, 1);
  assert.deepEqual(await productionBuild(storage).getExisting(), session, 'same wallet after restart');
  assert.ok(!storage.data.has(SHOP_SESSION_LEGACY_KEY), 'the v1 key is never written');
}

// M2. Fresh install, staging build: own wallet; production entry untouched/absent.
{
  const { staging, stagingBuild } = servers();
  const storage = memoryStorage();
  const session = await openShop(stagingBuild(storage), staging);
  assert.equal(staging.created, 1);
  const store = JSON.parse(storage.data.get(SHOP_SESSIONS_KEY)!);
  assert.deepEqual(Object.keys(store.origins), [STAGING]);
  assert.deepEqual(store.origins[STAGING].current, session);
  assert.equal(store.legacyAdoptedBy, null);
}

// M3. Upgrade 1.1.0 -> production: the original wallet and its paid credit are kept.
{
  const { production, productionBuild } = servers();
  const { legacy, legacyRaw, storage } = upgradedDevice(production);
  const build = productionBuild(storage);
  assert.equal(await shopSync(build, production), 668, 'credit paid to the 1.1.0 wallet is collected');
  assert.deepEqual(await openShop(build, production), legacy);
  assert.equal(production.created, 0);
  assert.equal(storage.data.get(SHOP_SESSION_LEGACY_KEY), legacyRaw);
}

// M4. Upgrade 1.1.0 -> staging build A -> production build B: wallet is still the original.
{
  const { staging, production, stagingBuild, productionBuild } = servers();
  const { legacy, legacyRaw, storage } = upgradedDevice(production);
  const buildA = stagingBuild(storage);
  assert.equal(await shopSync(buildA, staging), 0);
  assert.equal(staging.created, 0, 'ShopSync on A creates nothing');
  const stagingWallet = await openShop(buildA, staging);
  assert.equal(staging.created, 1, 'A gets exactly one staging wallet');
  assert.ok(!staging.seenTokens.has(legacy.token), 'A never sends the production token to staging');
  assert.equal(storage.data.get(SHOP_SESSION_LEGACY_KEY), legacyRaw, 'A leaves the v1 key alone');

  const buildB = productionBuild(storage);
  assert.equal(await shopSync(buildB, production), 668, 'B collects the original wallet credit');
  assert.deepEqual(await openShop(buildB, production), legacy, 'B uses the ORIGINAL production wallet');
  assert.equal(production.created, 0, 'B creates no new production wallet');
  assert.ok(!production.seenTokens.has(stagingWallet.token), 'B never sends the staging token to production');
  assert.deepEqual(await stagingBuild(storage).getExisting(), stagingWallet, 'staging wallet still intact');
}

// M5. production -> staging -> production (upgraded device).
{
  const { staging, production, stagingBuild, productionBuild } = servers();
  const { legacy, storage } = upgradedDevice(production, 0);
  assert.deepEqual(await openShop(productionBuild(storage), production), legacy);
  const stagingWallet = await openShop(stagingBuild(storage), staging);
  assert.ok(!staging.seenTokens.has(legacy.token));
  assert.deepEqual(await openShop(productionBuild(storage), production), legacy);
  assert.deepEqual(await stagingBuild(storage).getExisting(), stagingWallet);
  assert.equal(production.created + staging.created, 1, 'only the staging wallet was ever created');
}

// M6. staging -> production -> staging (upgraded device, and fresh device).
for (const upgraded of [true, false]) {
  const { staging, production, stagingBuild, productionBuild } = servers();
  const device = upgraded ? upgradedDevice(production, 0) : null;
  const storage = device?.storage ?? memoryStorage();
  const stagingWallet = await openShop(stagingBuild(storage), staging);
  const productionWallet = await openShop(productionBuild(storage), production);
  if (device) assert.deepEqual(productionWallet, device.legacy);
  assert.deepEqual(await openShop(stagingBuild(storage), staging), stagingWallet);
  assert.deepEqual(await productionBuild(storage).getExisting(), productionWallet);
  assert.equal(staging.created, 1);
  assert.equal(production.created, upgraded ? 0 : 1);
  if (device) assert.ok(!staging.seenTokens.has(device.legacy.token));
}

// M7. Repair of stores written by 238e840 (legacy adopted into STAGING first).
for (const variant of ['current', 'retired', 'production-has-new-wallet'] as const) {
  const { staging, production, stagingBuild, productionBuild } = servers();
  const { legacy, legacyRaw } = upgradedDevice(production, 1513);
  const stagingWallet = { appUserId: 'ce_stg_9', token: 'stg-token-9' };
  staging.wallets.set(stagingWallet.token, stagingWallet.appUserId);
  const newerProduction = { appUserId: 'ce_prd_new', token: 'prd-new-token' };
  production.wallets.set(newerProduction.token, newerProduction.appUserId);
  const origins: Record<string, unknown> = {
    [STAGING]: variant === 'current'
      ? { current: legacy, retired: [] }
      : { current: stagingWallet, retired: [legacy] },
  };
  if (variant === 'production-has-new-wallet') origins[PRODUCTION] = { current: newerProduction, retired: [] };
  const storage = memoryStorage({
    [SHOP_SESSION_LEGACY_KEY]: legacyRaw,
    [SHOP_SESSIONS_KEY]: JSON.stringify({ version: 2, legacyAdoptedBy: STAGING, origins }),
  });
  // New staging build: the production token is removed from staging's entry.
  const repairedStaging = await stagingBuild(storage).sessions();
  assert.ok(repairedStaging.current?.token !== legacy.token);
  assert.ok(!repairedStaging.retired.some((s) => s.token === legacy.token));
  await shopSync(stagingBuild(storage), staging);
  assert.ok(!staging.seenTokens.has(legacy.token), `${variant}: staging no longer receives the production token`);
  // Production build: the original wallet is adopted and its credit collected.
  const build = productionBuild(storage);
  assert.equal(await shopSync(build, production), 1513, `${variant}: original wallet credit collected`);
  const state = await build.sessions();
  if (variant === 'production-has-new-wallet') {
    assert.deepEqual(state.current, newerProduction, 'an existing production wallet stays current');
    assert.deepEqual(state.retired, [legacy], 'the original wallet is kept and synced');
  } else {
    assert.deepEqual(state.current, legacy, `${variant}: original wallet is current again`);
  }
  assert.equal(JSON.parse(storage.data.get(SHOP_SESSIONS_KEY)!).legacyAdoptedBy, PRODUCTION);
  assert.equal(storage.data.get(SHOP_SESSION_LEGACY_KEY), legacyRaw);
  assert.equal(production.created, 0);
}

// M8. A 238e840 build reading a store written by the fixed staging build does not adopt
// (legacyAdoptedBy is reserved for production as soon as any build sees the v1 key).
{
  const { staging, stagingBuild } = servers();
  const { storage } = upgradedDevice(fakeServer('unused'), 0);
  await openShop(stagingBuild(storage), staging);
  assert.equal(JSON.parse(storage.data.get(SHOP_SESSIONS_KEY)!).legacyAdoptedBy, PRODUCTION);
}

// M9. Reinstall (iOS deletes AsyncStorage): a new wallet; the old one is only reachable
// through the restore paths (RevenueCat restorePurchases for Remove Ads; support lookup
// by transaction id for unclaimed consumables, see docs/revenuecat-event-verification.md).
{
  const { production, productionBuild } = servers();
  const { legacy, storage } = upgradedDevice(production, 0);
  assert.deepEqual(await openShop(productionBuild(storage), production), legacy);
  const reinstalled = memoryStorage();
  const fresh = await openShop(productionBuild(reinstalled), production);
  assert.notEqual(fresh.token, legacy.token);
  assert.equal(production.created, 1);
  assert.equal(production.wallets.get(legacy.token), legacy.appUserId, 'the server never deletes the old wallet');
}

// M10. 401 retirement is per domain: it never touches the other origin's sessions.
{
  const { staging, production, stagingBuild, productionBuild } = servers();
  const { legacy, storage } = upgradedDevice(production, 0);
  const stagingWallet = await openShop(stagingBuild(storage), staging);
  assert.deepEqual(await openShop(productionBuild(storage), production), legacy);
  // Staging is reset (staging DB wiped): only staging's session is retired and replaced.
  staging.wallets.clear();
  const newStaging = await openShop(stagingBuild(storage), staging);
  assert.notEqual(newStaging.token, stagingWallet.token);
  assert.deepEqual((await stagingBuild(storage).sessions()).retired, [stagingWallet]);
  assert.deepEqual(await productionBuild(storage).sessions(), { current: legacy, retired: [] },
    'production untouched by a staging 401');
  // Production answers 401 for the legacy wallet: retired under production only, pinned.
  production.wallets.delete(legacy.token);
  const prodBuild = productionBuild(storage);
  await shopSync(prodBuild, production);
  assert.equal((await prodBuild.sessions()).current, null, 'background 401 retires without creating');
  for (let i = 0; i < MAX_RETIRED_SHOP_SESSIONS + 2; i += 1) {
    const s = await prodBuild.getOrCreate();
    await prodBuild.retire(s);
  }
  const prodState = await prodBuild.sessions();
  assert.ok(prodState.retired.some((s) => s.token === legacy.token), 'the legacy wallet is never evicted');
  assert.equal(prodState.retired.length, MAX_RETIRED_SHOP_SESSIONS + 1);
  assert.deepEqual(await stagingBuild(storage).getExisting(), newStaging, 'staging untouched by production 401s');
  // A staging manager can never retire a production session.
  assert.equal(await stagingBuild(storage).retire(legacy), false);
}

// M11. Corrupted keys.
{
  // a) Corrupt v2 store on an upgraded device: copy kept, production re-adopts the original wallet.
  {
    const { production, productionBuild } = servers();
    const { legacy, storage } = upgradedDevice(production, 0);
    storage.data.set(SHOP_SESSIONS_KEY, '{"version":2,"origins":');
    assert.deepEqual(await openShop(productionBuild(storage), production), legacy);
    assert.deepEqual(JSON.parse(storage.data.get(SHOP_SESSIONS_UNREADABLE_KEY)!), ['{"version":2,"origins":']);
    assert.equal(production.created, 0);
  }
  // b) Corrupt / wrong-shape v1 key: ignored, never rewritten; a new wallet is created.
  for (const bad of ['{oops', '"text"', '{"appUserId":5,"token":"x"}', '{"appUserId":"","token":""}', 'null']) {
    const { production, productionBuild } = servers();
    const storage = memoryStorage({ [SHOP_SESSION_LEGACY_KEY]: bad });
    await openShop(productionBuild(storage), production);
    assert.equal(production.created, 1);
    assert.equal(storage.data.get(SHOP_SESSION_LEGACY_KEY), bad, 'corrupt v1 key left as is');
  }
  // c) Wrong-shape entries are dropped; valid sessions of other origins survive.
  {
    const { production, productionBuild } = servers();
    const keep = { appUserId: 'ce_stg_keep', token: 'stg-keep' };
    const storage = memoryStorage({
      [SHOP_SESSIONS_KEY]: JSON.stringify({ version: 2, legacyAdoptedBy: 7, origins: {
        [STAGING]: { current: keep, retired: [null, 5, { token: 'x' }] },
        [PRODUCTION]: { current: { appUserId: 1 }, retired: 'nope' },
      } }),
    });
    await openShop(productionBuild(storage), production);
    const store = JSON.parse(storage.data.get(SHOP_SESSIONS_KEY)!);
    assert.deepEqual(store.origins[STAGING], { current: keep, retired: [] });
    assert.equal(production.created, 1);
  }
  // d) Store from a newer build: never overwritten; the shop fails closed.
  {
    const { production, productionBuild } = servers();
    const newer = JSON.stringify({ version: 3, origins: { [PRODUCTION]: { current: { appUserId: 'ce_x', token: 't' } } } });
    const storage = memoryStorage({ [SHOP_SESSIONS_KEY]: newer });
    const build = productionBuild(storage);
    await assert.rejects(build.getOrCreate(), ShopSessionStoreTooNewError);
    await assert.rejects(syncAllShopSessions(build, async () => undefined), ShopSessionStoreTooNewError);
    assert.equal(storage.data.get(SHOP_SESSIONS_KEY), newer);
    assert.equal(production.created, 0);
  }
  // e) Repeated identical corruption keeps one copy; at most three distinct copies.
  {
    const storage = memoryStorage();
    const build = createShopSessionManager(storage, STAGING, fakeServer('stg').create);
    for (const raw of ['a', 'a', 'b', 'c', 'd']) {
      storage.data.set(SHOP_SESSIONS_KEY, raw);
      await build.sessions();
    }
    assert.deepEqual(JSON.parse(storage.data.get(SHOP_SESSIONS_UNREADABLE_KEY)!), ['d', 'c', 'b']);
  }
}

// M12. Downgrade to 1.1.0 (TestFlight "previous build") after a fresh production install,
// a purchase there, then the new build again: the 1.1.0 wallet is drained, nothing lost.
{
  const { production, productionBuild } = servers();
  const storage = memoryStorage();
  const current = await openShop(productionBuild(storage), production);
  // 1.1.0 finds no v1 key and writes its own wallet there, with a paid purchase.
  const old = { appUserId: 'ce_prd_110', token: 'prd-110' };
  production.wallets.set(old.token, old.appUserId);
  production.credits.set(old.appUserId, 312);
  storage.data.set(SHOP_SESSION_LEGACY_KEY, JSON.stringify(old));
  const build = productionBuild(storage);
  assert.equal(await shopSync(build, production), 312, 'purchase made in 1.1.0 is collected');
  const state = await build.sessions();
  assert.deepEqual(state.current, current, 'current wallet (RevenueCat identity) unchanged');
  assert.deepEqual(state.retired, [old]);
}

// M13. Store-environment slots (F-01 test economy): TestFlight/App Review (sandbox)
// and App Store (production) builds on the same device never share a wallet.
{
  assert.equal(shopSessionSlot(PRODUCTION, 'production'), PRODUCTION, 'production slot keeps the existing key');
  assert.equal(shopSessionSlot(PRODUCTION, 'sandbox'), `${PRODUCTION}#sandbox`);
  for (const [bound, env, expected] of [
    ['SANDBOX', 'production', true], ['PRODUCTION', 'sandbox', true],
    ['SANDBOX', 'sandbox', false], ['PRODUCTION', 'production', false],
    [null, 'production', false], [undefined, 'sandbox', false], ['garbage', 'production', false],
  ] as const) {
    assert.equal(walletBoundToOtherEnvironment(bound, env), expected, `${bound} on ${env}`);
  }
  const production = fakeServer('prd');
  const v1 = { appUserId: 'ce_prd_v1', token: 'prd-v1' };
  production.wallets.set(v1.token, v1.appUserId);
  const storage = memoryStorage({ [SHOP_SESSION_LEGACY_KEY]: JSON.stringify(v1) });
  const sandbox = createShopSessionManager(storage, shopSessionSlot(PRODUCTION, 'sandbox'), production.create);
  const live = createShopSessionManager(storage, shopSessionSlot(PRODUCTION, 'production'), production.create);
  assert.equal(sandbox.ownsLegacy, false, 'the sandbox slot never adopts the v1 production wallet');
  const testWallet = await sandbox.getOrCreate();
  assert.notEqual(testWallet.token, v1.token);
  assert.deepEqual(await live.getOrCreate(), v1, 'the App Store build keeps the original wallet');
  assert.deepEqual(await sandbox.getOrCreate(), testWallet, 'each slot keeps its own wallet');
  // A TestFlight wallet found in the production slot (server says SANDBOX) is retired,
  // still synced, and replaced; nothing is deleted.
  assert.equal(await live.retire(v1), true);
  const fresh = await live.getOrCreate();
  assert.notEqual(fresh.token, v1.token);
  const drained: string[] = [];
  await syncAllShopSessions(live, async (session) => { drained.push(session.token); });
  assert.deepEqual(drained, [v1.token, fresh.token]);
  assert.equal(storage.data.get(SHOP_SESSION_LEGACY_KEY), JSON.stringify(v1), 'v1 key untouched');
}

console.log('Shop session checks passed: per-origin sessions, production-only legacy adoption, transition matrix M1-M13 (incl. store-environment slots), 401 recreate-once, concurrency, retired wallets drained, storage errors fail closed.');
