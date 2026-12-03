import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';
import { after, before, test } from 'node:test';
import express from 'express';
import { pool } from '@workspace/db';
import shopRouter from '../src/routes/shop';
import {
  createShopSessionManager,
  LEGACY_SHOP_SESSION_ORIGINS,
  SHOP_SESSION_LEGACY_KEY,
  SHOP_SESSIONS_KEY,
  ShopHttpError,
  syncAllShopSessions,
  type ShopSession,
  type ShopSessionStorage,
} from '../../club-empire/game/shopSessionCore';

// D5/R11: the app's real session store (game/shopSessionCore.ts) against TWO real
// shop API servers with separate isolated databases: "production" = this process
// on heliumdb, "staging" = a child process on a throw-away heliumdb_staging_*
// database (created and dropped by run-shop-tests.mjs). Origins are only map keys:
// nothing contacts a real host, RevenueCat, Apple or Google. Synthetic data only.

const PRODUCTION = LEGACY_SHOP_SESSION_ORIGINS[0];
const STAGING = 'staging.example.test';
const WEBHOOK_AUTH = 'synthetic-local-domain-test-only-not-a-credential';

const originalSecret = process.env.REVENUECAT_WEBHOOK_SECRET;
const originalGate = process.env.ENABLE_APPLE_PRODUCTION_PURCHASES;
let productionServer: ReturnType<ReturnType<typeof express>['listen']>;
let stagingProcess: ChildProcess | null = null;
// pg is a dependency of @workspace/db, not of this package: use the pool's own Client class.
type PgClient = InstanceType<typeof pool.Client>;
let stagingDb: PgClient | null = null;
const bases: Record<string, string> = {};
const productionUsers: string[] = [];
/** Every bearer token each origin was ever sent. */
const sent: Record<string, Set<string>> = { [PRODUCTION]: new Set(), [STAGING]: new Set() };

before(async () => {
  const identity = await pool.query('SELECT current_database() AS name');
  if (identity.rows[0]?.name !== 'heliumdb') {
    await pool.end();
    throw new Error('Refusing fixtures outside the verified local development database.');
  }
  const stagingUrl = process.env.SHOP_TEST_STAGING_DATABASE_URL;
  const stagingBundle = process.env.SHOP_TEST_STAGING_SERVER;
  if (!stagingUrl || !stagingBundle || !/\/heliumdb_staging_[0-9a-f]{8}(\?|$)/.test(stagingUrl)) {
    throw new Error('Run via tests/run-shop-tests.mjs: it creates the throw-away staging database.');
  }
  process.env.REVENUECAT_WEBHOOK_SECRET = WEBHOOK_AUTH;
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'false';

  productionServer = express().use(express.json()).use('/api', shopRouter).listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => productionServer.once('listening', resolve));
  const address = productionServer.address();
  assert.ok(address && typeof address !== 'string');
  bases[PRODUCTION] = `http://127.0.0.1:${address.port}/api/shop`;

  stagingProcess = spawn(process.execPath, [stagingBundle], {
    env: { ...process.env, DATABASE_URL: stagingUrl, REVENUECAT_WEBHOOK_SECRET: 'synthetic-staging-only' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const line = await new Promise<string>((resolve, reject) => {
    const lines = createInterface({ input: stagingProcess!.stdout! });
    lines.once('line', resolve);
    stagingProcess!.once('exit', (code) => reject(new Error(`staging server exited (${code})`)));
  });
  bases[STAGING] = `http://127.0.0.1:${(JSON.parse(line) as { port: number }).port}/api/shop`;
  stagingDb = new pool.Client({ connectionString: stagingUrl });
  await stagingDb.connect();
});

after(async () => {
  try {
    for (const table of [
      'club_empire_shop_adjustments',
      'club_empire_shop_ad_claims',
      'club_empire_shop_ad_nonces',
      'club_empire_shop_webhook_events',
      'club_empire_shop_transactions',
      'club_empire_shop_quotes',
      'club_empire_shop_ad_free_owners',
      'club_empire_shop_wallets',
    ]) {
      await pool.query(`DELETE FROM ${table} WHERE app_user_id = ANY($1::text[])`, [productionUsers]);
    }
  } finally {
    if (originalSecret === undefined) delete process.env.REVENUECAT_WEBHOOK_SECRET;
    else process.env.REVENUECAT_WEBHOOK_SECRET = originalSecret;
    if (originalGate === undefined) delete process.env.ENABLE_APPLE_PRODUCTION_PURCHASES;
    else process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = originalGate;
    await stagingDb?.end();
    if (stagingProcess && stagingProcess.exitCode === null) {
      const exited = new Promise((resolve) => stagingProcess!.once('exit', resolve));
      stagingProcess.kill('SIGTERM');
      await exited;
    }
    productionServer?.closeAllConnections();
    await new Promise<void>((resolve) => productionServer ? productionServer.close(() => resolve()) : resolve());
    await pool.end();
  }
});

/** The app's shopRequest, per origin (a 401 becomes ShopHttpError like on device). */
async function call<T = any>(origin: string, path: string, session?: ShopSession | string, body?: unknown): Promise<T> {
  const token = typeof session === 'string' ? session : session?.token;
  if (token && origin in sent) sent[origin].add(token);
  const response = await fetch(bases[origin] + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) throw new ShopHttpError(response.status, json?.error ?? `HTTP ${response.status}`);
  return json as T;
}

async function createWallet(origin: string): Promise<ShopSession> {
  const created = await call<ShopSession>(origin, '/session', undefined, {});
  if (origin === PRODUCTION) productionUsers.push(created.appUserId);
  return created;
}

const memoryStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  const storage: ShopSessionStorage & { data: Map<string, string> } = {
    data,
    async getItem(key) { return data.get(key) ?? null; },
    async setItem(key, value) { data.set(key, value); },
  };
  return storage;
};

/** One app build (its EXPO_PUBLIC_DOMAIN origin) on a device. */
const build = (storage: ShopSessionStorage, origin: string) =>
  createShopSessionManager(storage, origin, () => createWallet(origin));

/** CashShop.getVerifiedShopSession: the session the purchase flow (and RevenueCat logIn) uses. */
const openShop = async (storage: ShopSessionStorage, origin: string) =>
  (await build(storage, origin).withSession((s) => call(origin, '/quotes/pending', s))).session;

/** ShopSync at app start: drains credits of current + retired sessions, acknowledges them. */
async function shopSync(storage: ShopSessionStorage, origin: string) {
  let collected = 0;
  await syncAllShopSessions(build(storage, origin), async (session) => {
    const { credits } = await call<{ credits: { transactionId: string; cashAmount: number }[] }>(origin, '/credits', session);
    collected += credits.reduce((sum, c) => sum + c.cashAmount, 0);
    if (credits.length) await call(origin, '/credits/ack', session, { transactionIds: credits.map((c) => c.transactionId) });
  });
  return collected;
}

/** A verified sandbox cash purchase on production (as RevenueCat would deliver it). */
async function paidCashPurchase(session: ShopSession, productId = 'club_empire_cash_elite_v1') {
  const quote = await call(PRODUCTION, '/quotes', session, { productId, referenceRate: 4.45 });
  await call(PRODUCTION, '/quotes/verify', session, { quoteId: quote.quoteId, productId });
  const event = {
    id: randomUUID(), transaction_id: `synthetic-${randomUUID()}`, type: 'NON_RENEWING_PURCHASE',
    environment: 'SANDBOX', store: 'APP_STORE', app_id: 'app70ace5ecfe',
    app_user_id: session.appUserId, product_id: productId, purchased_at_ms: Date.now(),
  };
  const delivered = await call(PRODUCTION, '/webhook/revenuecat', WEBHOOK_AUTH, { event });
  assert.equal(delivered.ignored, false);
  return { cashAmount: quote.cashAmount as number, transactionId: event.transaction_id };
}

async function removeAdsPurchase(session: ShopSession) {
  const event = {
    id: randomUUID(), transaction_id: `synthetic-${randomUUID()}`, type: 'NON_RENEWING_PURCHASE',
    environment: 'SANDBOX', store: 'APP_STORE', app_id: 'app70ace5ecfe',
    app_user_id: session.appUserId, product_id: 'dk.asstudio.footballclubinc.remove_ads', purchased_at_ms: Date.now(),
  };
  await call(PRODUCTION, '/webhook/revenuecat', WEBHOOK_AUTH, { event });
}

/** A device that ran 1.1.0: one production wallet in the v1 key, with a paid credit and Remove Ads. */
async function upgradedDevice() {
  const legacy = await createWallet(PRODUCTION);
  const purchase = await paidCashPurchase(legacy);
  await removeAdsPurchase(legacy);
  const legacyRaw = JSON.stringify(legacy);
  return { legacy, legacyRaw, purchase, storage: memoryStorage({ [SHOP_SESSION_LEGACY_KEY]: legacyRaw }) };
}

const stagingWalletCount = async () =>
  Number((await stagingDb!.query('SELECT count(*)::int AS n FROM club_empire_shop_wallets')).rows[0].n);
const stagingHasWallet = async (appUserId: string) =>
  (await stagingDb!.query('SELECT 1 FROM club_empire_shop_wallets WHERE app_user_id = $1', [appUserId])).rowCount === 1;

test('upgrade 1.1.0 -> staging build A -> production build B keeps the original production wallet', async () => {
  const { legacy, legacyRaw, purchase, storage } = await upgradedDevice();
  const stagingBefore = await stagingWalletCount();

  // Build A (staging): app start runs ShopSync; it must not create or adopt anything.
  assert.equal(await shopSync(storage, STAGING), 0);
  assert.equal(await stagingWalletCount(), stagingBefore, 'ShopSync on A creates no staging wallet');
  const stagingWallet = await openShop(storage, STAGING);
  assert.equal(await stagingWalletCount(), stagingBefore + 1, 'opening the shop on A creates exactly one staging wallet');
  assert.ok(await stagingHasWallet(stagingWallet.appUserId));
  assert.ok(!sent[STAGING].has(legacy.token), 'the production token is never sent to staging');
  assert.equal(storage.data.get(SHOP_SESSION_LEGACY_KEY), legacyRaw, 'A leaves the v1 key byte-identical');

  // Build B (production): adopts the ORIGINAL wallet, collects its paid credit, keeps Remove Ads.
  const walletsBefore = productionUsers.length;
  assert.equal(await shopSync(storage, PRODUCTION), purchase.cashAmount, 'paid 1.1.0 credit is collected by B');
  const productionWallet = await openShop(storage, PRODUCTION);
  assert.deepEqual(productionWallet, legacy, 'B uses the original production wallet (RevenueCat App User ID)');
  assert.equal(productionUsers.length, walletsBefore, 'B creates no new production wallet');
  const ads = await call(PRODUCTION, '/ads/status', productionWallet);
  assert.equal(ads.adFreeEntitled, true, 'server-side Remove Ads entitlement is still on the current wallet');
  assert.ok(!sent[PRODUCTION].has(stagingWallet.token), 'the staging token is never sent to production');
  assert.equal(await shopSync(storage, PRODUCTION), 0, 'nothing is credited twice');

  // Back to A: its own staging wallet, unchanged.
  assert.deepEqual(await openShop(storage, STAGING), stagingWallet);
});

test('fresh installs and round trips: production <-> staging keep one wallet per domain', async () => {
  // Fresh production install.
  const prodDevice = memoryStorage();
  assert.equal(await shopSync(prodDevice, PRODUCTION), 0);
  const p1 = await openShop(prodDevice, PRODUCTION);
  assert.ok(!prodDevice.data.has(SHOP_SESSION_LEGACY_KEY));
  // production -> staging -> production
  const s1 = await openShop(prodDevice, STAGING);
  assert.deepEqual(await openShop(prodDevice, PRODUCTION), p1);
  assert.deepEqual(await openShop(prodDevice, STAGING), s1);

  // Fresh staging install, then staging -> production -> staging.
  const stagingDevice = memoryStorage();
  const before = await stagingWalletCount();
  const s2 = await openShop(stagingDevice, STAGING);
  assert.equal(await stagingWalletCount(), before + 1);
  const p2 = await openShop(stagingDevice, PRODUCTION);
  assert.deepEqual(await openShop(stagingDevice, STAGING), s2);
  assert.deepEqual(await openShop(stagingDevice, PRODUCTION), p2);
  assert.ok(!sent[STAGING].has(p1.token) && !sent[STAGING].has(p2.token));
  assert.ok(!sent[PRODUCTION].has(s1.token) && !sent[PRODUCTION].has(s2.token));

  // Upgraded device: production -> staging -> production.
  const { legacy, storage } = await upgradedDevice();
  assert.deepEqual(await openShop(storage, PRODUCTION), legacy);
  await openShop(storage, STAGING);
  assert.deepEqual(await openShop(storage, PRODUCTION), legacy);
  assert.ok(!sent[STAGING].has(legacy.token));
});

test('stores written by 238e840 (legacy adopted into staging) are repaired', async () => {
  const { legacy, legacyRaw, purchase } = await upgradedDevice();
  const storage = memoryStorage({
    [SHOP_SESSION_LEGACY_KEY]: legacyRaw,
    [SHOP_SESSIONS_KEY]: JSON.stringify({
      version: 2, legacyAdoptedBy: STAGING, origins: { [STAGING]: { current: null, retired: [legacy] } },
    }),
  });
  sent[STAGING].delete(legacy.token);
  await shopSync(storage, STAGING);
  await openShop(storage, STAGING);
  assert.ok(!sent[STAGING].has(legacy.token), 'the repaired staging entry no longer uses the production token');
  assert.equal(await shopSync(storage, PRODUCTION), purchase.cashAmount);
  assert.deepEqual(await openShop(storage, PRODUCTION), legacy);
});

test('a 401 retires only the current domain session', async () => {
  const { legacy, storage } = await upgradedDevice();
  const stagingWallet = await openShop(storage, STAGING);
  assert.deepEqual(await openShop(storage, PRODUCTION), legacy);
  // Staging database reset: the staging wallet disappears there (a staging-only event).
  await stagingDb!.query('DELETE FROM club_empire_shop_wallets WHERE app_user_id = $1', [stagingWallet.appUserId]);
  const replaced = await openShop(storage, STAGING);
  assert.notEqual(replaced.token, stagingWallet.token);
  assert.deepEqual((await build(storage, STAGING).sessions()).retired, [stagingWallet]);
  assert.deepEqual(await build(storage, PRODUCTION).sessions(), { current: legacy, retired: [] },
    'production entry untouched by the staging 401');
  assert.deepEqual(await openShop(storage, PRODUCTION), legacy);
});

test('corrupt store and reinstall: the original wallet stays reachable', async () => {
  // Corrupt v2 store: production re-adopts the original wallet from the v1 key.
  const { legacy, purchase, storage } = await upgradedDevice();
  storage.data.set(SHOP_SESSIONS_KEY, '{"version":2,"origins":{');
  assert.equal(await shopSync(storage, PRODUCTION), purchase.cashAmount);
  assert.deepEqual(await openShop(storage, PRODUCTION), legacy);

  // Reinstall (iOS deletes the app's storage): a new wallet. The old wallet and every
  // purchase on it remain on the server; support finds it by the store transaction id
  // (docs/revenuecat-event-verification.md, "Gendannelse").
  const reinstall = await upgradedDevice();
  const fresh = await openShop(memoryStorage(), PRODUCTION);
  assert.notEqual(fresh.appUserId, reinstall.legacy.appUserId);
  const lookup = await pool.query(
    'SELECT app_user_id FROM club_empire_shop_transactions WHERE transaction_id = $1',
    [reinstall.purchase.transactionId],
  );
  assert.equal(lookup.rows[0]?.app_user_id, reinstall.legacy.appUserId, 'support lookup by transaction id');
});

test('R12 step 1: ENABLE without the production webhook secret keeps live purchases off; the test economy stays isolated', async () => {
  const savedProductionSecret = process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET;
  delete process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET;
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';
  try {
    const status = await call(PRODUCTION, '/status');
    assert.equal(status.appleProductionPurchasesEnabled, false, 'no App Store build (old or new) enables live purchases');
    assert.equal(status.productionPurchasesBlockedReason, 'webhook_secret_missing');
    assert.equal(status.walletEnvironmentIsolation, true);
    assert.equal(status.sandboxOnly, true);

    // A TestFlight / App Review (sandbox) purchase in a fresh wallet is delivered
    // inside the isolated test economy and binds that wallet to SANDBOX.
    const wallet = await createWallet(PRODUCTION);
    const productId = 'club_empire_cash_small_v1';
    const quote = await call(PRODUCTION, '/quotes', wallet, { productId, referenceRate: 4.45 });
    await call(PRODUCTION, '/quotes/verify', wallet, { quoteId: quote.quoteId, productId });
    const event = {
      id: randomUUID(), transaction_id: `synthetic-${randomUUID()}`, type: 'NON_RENEWING_PURCHASE',
      environment: 'SANDBOX', store: 'APP_STORE', app_id: 'app70ace5ecfe',
      app_user_id: wallet.appUserId, product_id: productId, purchased_at_ms: Date.now(),
    };
    assert.equal((await call(PRODUCTION, '/webhook/revenuecat', WEBHOOK_AUTH, { event })).ignored, false);
    assert.equal((await call(PRODUCTION, '/credits', wallet)).credits.length, 1);
    const bound = await pool.query('SELECT environment FROM club_empire_shop_wallets WHERE app_user_id = $1', [wallet.appUserId]);
    assert.equal(bound.rows[0].environment, 'SANDBOX');
    // A production event cannot even authenticate without the production secret.
    await assert.rejects(
      call(PRODUCTION, '/webhook/revenuecat', WEBHOOK_AUTH, { event: { ...event, id: randomUUID(), environment: 'PRODUCTION' } }),
      (error) => error instanceof ShopHttpError && error.status === 401,
    );
  } finally {
    process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'false';
    if (savedProductionSecret !== undefined) process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = savedProductionSecret;
  }
});
