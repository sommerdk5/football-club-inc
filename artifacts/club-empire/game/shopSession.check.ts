import assert from 'node:assert/strict';
import {
  createShopSessionManager,
  isShopUnauthorized,
  MAX_RETIRED_SHOP_SESSIONS,
  normalizeShopOrigin,
  SHOP_SESSION_LEGACY_KEY,
  SHOP_SESSIONS_KEY,
  ShopHttpError,
  syncAllShopSessions,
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
  let next = 0;
  const server = {
    wallets,
    credits,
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
      const appUserId = wallets.get(session.token);
      if (!appUserId || appUserId !== session.appUserId) throw new ShopHttpError(401, 'Shop session is invalid.');
      return appUserId;
    },
  };
  return server;
};

const STAGING = 'staging.example.test';
const PRODUCTION = 'api.example.test';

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

// 2. Legacy v1 session (no origin) is adopted by the first origin only; never deleted.
{
  const legacy = { appUserId: 'ce_legacy', token: 'legacy-token' };
  const storage = memoryStorage({ [SHOP_SESSION_LEGACY_KEY]: JSON.stringify(legacy) });
  const production = fakeServer('prd');
  production.wallets.set(legacy.token, legacy.appUserId);
  const productionManager = createShopSessionManager(storage, PRODUCTION, production.create);
  const { session } = await productionManager.withSession((s) => production.call(s));
  assert.deepEqual(session, legacy, 'a valid legacy session keeps its wallet');
  assert.equal(production.created, 0);
  const staging = fakeServer('stg');
  const stagingManager = createShopSessionManager(storage, STAGING, staging.create);
  assert.equal(await stagingManager.getExisting(), null, 'another origin does not reuse the legacy session');
  assert.ok(storage.data.has(SHOP_SESSION_LEGACY_KEY), 'legacy key is left in place');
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
  assert.equal(retired.length, MAX_RETIRED_SHOP_SESSIONS);
  assert.equal(retired[0].appUserId, `ce_prd_${MAX_RETIRED_SHOP_SESSIONS + 3}`, 'newest first');
  // A stale caller cannot retire a session that already replaced it.
  const current = await manager.getOrCreate();
  assert.equal(await manager.retire({ appUserId: 'ce_other', token: 'other' }), false);
  assert.deepEqual(await manager.getExisting(), current);
}

console.log('Shop session checks passed: per-origin sessions, legacy adoption, 401 recreate-once, concurrency, retired wallets drained, storage errors fail closed.');
