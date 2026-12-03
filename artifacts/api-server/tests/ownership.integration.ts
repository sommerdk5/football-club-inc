import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import express from 'express';
import { pool } from '@workspace/db';
import shopRouter, { shopRateLimiters } from '../src/routes/shop';

// Synthetic local tests (never contacts RevenueCat, Apple or Google) for:
//  - F-01 App Review: the isolated sandbox test economy,
//  - Remove Ads ownership across reinstall/restore/devices (RevenueCat TRANSFER only),
//  - one sponsor bonus per purchaser per day,
//  - the independent live-purchase activation guard (5 switches) and the version gate.
// See artifacts/club-empire/docs/payments-app-review-and-activation.md.

const SANDBOX_SECRET = 'synthetic-ownership-sandbox-secret-not-a-credential';
const PRODUCTION_SECRET = 'synthetic-ownership-production-secret-not-a-credential';
const REMOVE_ADS = 'dk.asstudio.footballclubinc.remove_ads';
const saved = {
  sandbox: process.env.REVENUECAT_WEBHOOK_SECRET,
  production: process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET,
  gate: process.env.ENABLE_APPLE_PRODUCTION_PURCHASES,
};
let base = '';
let server: ReturnType<ReturnType<typeof express>['listen']>;
const users: string[] = [];
let clock = Date.now() - 10 * 60_000;
const tick = () => (clock += 1_000);

before(async () => {
  const identity = await pool.query('SELECT current_database() AS name');
  if (identity.rows[0]?.name !== 'heliumdb') {
    await pool.end();
    throw new Error('Refusing fixtures outside the verified local development database.');
  }
  server = express().use(express.json()).use('/api', shopRouter).listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  base = `http://127.0.0.1:${address.port}/api/shop`;
});

beforeEach(async () => {
  process.env.REVENUECAT_WEBHOOK_SECRET = SANDBOX_SECRET;
  process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = PRODUCTION_SECRET;
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'false';
  delete process.env.SANDBOX_TEST_ECONOMY;
  shopRateLimiters.session.reset();
  shopRateLimiters.quote.reset();
  await resetGate();
});

after(async () => {
  try {
    await resetGate();
    await pool.query('DELETE FROM club_empire_shop_ownership_transfers WHERE to_app_user_id = ANY($1::text[]) OR to_app_user_id IS NULL', [users]);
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
      await pool.query(`DELETE FROM ${table} WHERE app_user_id = ANY($1::text[])`, [users]);
    }
  } finally {
    for (const [key, value] of [
      ['REVENUECAT_WEBHOOK_SECRET', saved.sandbox],
      ['REVENUECAT_PRODUCTION_WEBHOOK_SECRET', saved.production],
      ['ENABLE_APPLE_PRODUCTION_PURCHASES', saved.gate],
    ] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    server?.closeAllConnections();
    await new Promise<void>((resolve) => server ? server.close(() => resolve()) : resolve());
    await pool.end();
  }
});

async function resetGate() {
  await pool.query('DELETE FROM club_empire_shop_activation');
  await pool.query('DELETE FROM club_empire_shop_webhook_health');
}

async function request(path: string, token?: string, body?: unknown, version: string | null = '1.2.0') {
  const response = await fetch(base + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(version ? { 'x-club-empire-app-version': version } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, body: await response.json() };
}

async function wallet() {
  const response = await request('/session', undefined, {});
  assert.equal(response.status, 201);
  users.push(response.body.appUserId);
  return response.body as { token: string; appUserId: string };
}

const production = (event: unknown, secret = PRODUCTION_SECRET) => request('/webhook/revenuecat/production', secret, { event });
const generic = (event: unknown, secret: string) => request('/webhook/revenuecat', secret, { event });

function removeAdsPurchase(appUserId: string, environment: 'PRODUCTION' | 'SANDBOX', originalTransactionId = randomUUID()) {
  const at = tick();
  return {
    id: randomUUID(), type: 'NON_RENEWING_PURCHASE', environment, store: 'APP_STORE', app_id: 'app70ace5ecfe',
    app_user_id: appUserId, product_id: REMOVE_ADS, transaction_id: originalTransactionId,
    original_transaction_id: originalTransactionId, purchased_at_ms: at, event_timestamp_ms: at,
  };
}

// Remove Ads purchase events always answer { ignored: true } (RevenueCat CustomerInfo
// grants the entitlement on device); the server records the purchaser and owner.

/** RevenueCat TRANSFER: sent only for the destination; `environment` only "Sometimes"; no app_user_id. */
function transfer(from: string[], to: string[], environment?: 'PRODUCTION' | 'SANDBOX', at = tick()) {
  return {
    id: randomUUID(), type: 'TRANSFER', store: 'APP_STORE', app_id: 'app70ace5ecfe',
    transferred_from: from, transferred_to: to, event_timestamp_ms: at,
    ...(environment ? { environment } : {}),
  };
}

const entitled = async (token: string) => (await request('/ads/status', token)).body.adFreeEntitled as boolean;
const claim = (token: string) => request('/ads/ad-free-claim', token, {});
const owner = async (originalTransactionId: string, env = 'PRODUCTION') =>
  (await pool.query('SELECT app_user_id FROM club_empire_shop_ad_free_owners WHERE purchaser_key = $1',
    [`${env}:${originalTransactionId}`])).rows[0]?.app_user_id as string | undefined;
const walletEnvironment = async (appUserId: string) =>
  (await pool.query('SELECT environment FROM club_empire_shop_wallets WHERE app_user_id = $1', [appUserId])).rows[0]?.environment;
/** Moves this purchaser's sponsor claims 25 hours into the past (instead of waiting a day). */
const ageClaims = (originalTransactionId: string, env = 'PRODUCTION') => pool.query(
  `UPDATE club_empire_shop_ad_claims SET created_at = created_at - interval '25 hours',
     reward_day = to_char((created_at - interval '25 hours') AT TIME ZONE 'UTC', 'YYYY-MM-DD')
   WHERE purchaser_key = $1`, [`${env}:${originalTransactionId}`]);

test('F-01 App Review: sandbox purchases are delivered in an isolated test economy, never into production wallets', async () => {
  // The released build is the reviewed build; no reviewer accounts or special rules:
  // any fresh wallet whose first verified purchase is SANDBOX is a test wallet.
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';
  const status = (await request('/status')).body;
  assert.equal(status.sandboxTestEconomy, true);
  assert.equal(status.walletEnvironmentIsolation, true);

  const reviewer = await wallet();
  const quote = await request('/quotes', reviewer.token, { productId: 'club_empire_cash_small_v1', referenceRate: 4.45, storeEnvironment: 'sandbox' });
  assert.ok([200, 201].includes(quote.status), JSON.stringify(quote));
  assert.equal((await request('/quotes/verify', reviewer.token, { quoteId: quote.body.quoteId, productId: 'club_empire_cash_small_v1', storeEnvironment: 'sandbox' })).status, 200);
  const cash = {
    id: randomUUID(), transaction_id: randomUUID(), type: 'NON_RENEWING_PURCHASE', environment: 'SANDBOX',
    store: 'APP_STORE', app_id: 'app70ace5ecfe', app_user_id: reviewer.appUserId,
    product_id: 'club_empire_cash_small_v1', purchased_at_ms: Date.now(), event_timestamp_ms: tick(),
  };
  const cashResponse = await generic(cash, SANDBOX_SECRET);
  assert.equal(cashResponse.body.ignored, false, JSON.stringify(cashResponse));
  assert.equal((await request('/credits', reviewer.token)).body.credits.length, 1, 'the reviewer receives the product');
  assert.equal(await walletEnvironment(reviewer.appUserId), 'SANDBOX');
  const adFree = removeAdsPurchase(reviewer.appUserId, 'SANDBOX');
  assert.equal((await generic(adFree, SANDBOX_SECRET)).status, 200);
  assert.equal(await entitled(reviewer.token), true, 'Remove Ads works for the reviewer');
  assert.equal((await claim(reviewer.token)).status, 201, 'the daily sponsor bonus works for the reviewer');

  // The sandbox secret can never authenticate production deliveries.
  assert.equal((await production({ ...cash, id: randomUUID(), environment: 'PRODUCTION' }, SANDBOX_SECRET)).status, 401);
  assert.equal((await generic({ ...cash, id: randomUUID(), environment: 'PRODUCTION' }, SANDBOX_SECRET)).status, 401);

  // Test-economy Remove Ads cannot be moved into a production wallet.
  const realPlayer = await wallet();
  const realPurchase = removeAdsPurchase(realPlayer.appUserId, 'PRODUCTION');
  assert.equal((await production(realPurchase)).status, 200);
  assert.equal(await walletEnvironment(realPlayer.appUserId), 'PRODUCTION');
  for (const env of ['SANDBOX', undefined] as const) {
    assert.equal((await generic(transfer([reviewer.appUserId], [realPlayer.appUserId], env), SANDBOX_SECRET)).body.ignored, true);
  }
  assert.equal(await owner(adFree.original_transaction_id, 'SANDBOX'), reviewer.appUserId);
  // A sandbox purchase reported for the production wallet is refused (no credit, no ownership).
  assert.equal((await generic(removeAdsPurchase(realPlayer.appUserId, 'SANDBOX'), SANDBOX_SECRET)).body.ignored, true);
  assert.equal((await request('/credits', realPlayer.token)).body.credits.length, 0);
  // ...and the app refuses before the Apple sheet when the environments differ.
  assert.equal((await request('/quotes', realPlayer.token, { productId: 'club_empire_cash_small_v1', referenceRate: 4.45, storeEnvironment: 'sandbox' })).status, 409);
  assert.equal((await request('/quotes', reviewer.token, { productId: 'club_empire_cash_small_v1', referenceRate: 4.45, storeEnvironment: 'production' })).status, 409);
});

test('Remove Ads survives reinstall, downgrade->update, multiple devices and repeated restores (TRANSFER only)', async () => {
  const first = await wallet();
  const purchase = removeAdsPurchase(first.appUserId, 'PRODUCTION');
  const otx = purchase.original_transaction_id;
  assert.equal((await production(purchase)).status, 200);
  assert.equal(await entitled(first.token), true);
  assert.equal((await claim(first.token)).status, 201);

  // Reinstall: a new wallet. Without a verified TRANSFER it owns nothing.
  const reinstall = await wallet();
  assert.equal(await entitled(reinstall.token), false, 'a client cannot claim ownership by itself');
  assert.equal(await owner(otx), first.appUserId);
  assert.equal((await request('/ads/ad-free-claim', reinstall.token, { appUserId: first.appUserId, originalTransactionId: otx })).status, 403,
    'client-supplied ownership claims are ignored');
  // Restore Purchases -> RevenueCat "Transfer to new App User ID" -> TRANSFER to the new wallet
  // (environment omitted, as RevenueCat documents it is only sent "Sometimes").
  assert.equal((await production(transfer([first.appUserId], [reinstall.appUserId]))).body.ignored, false);
  assert.equal(await owner(otx), reinstall.appUserId);
  assert.equal(await entitled(reinstall.token), true, 'restored after reinstall');
  assert.equal(await entitled(first.token), false, 'only one customer at a time');
  assert.equal(await walletEnvironment(reinstall.appUserId), 'PRODUCTION', 'the restored wallet is bound to production');
  assert.equal((await claim(reinstall.token)).status, 429, 'no second sponsor bonus on the same day for the same purchaser');

  // Duplicate delivery of the same event id is a no-op.
  const backToFirst = transfer([reinstall.appUserId], [first.appUserId], 'PRODUCTION');
  assert.equal((await production(backToFirst)).body.ignored, false);
  assert.equal((await production(backToFirst)).body.ignored, true);
  assert.equal(await owner(otx), first.appUserId, 'second device restores: ownership follows the latest restore');
  // Repeated restores ping-pong between two devices.
  for (let i = 0; i < 3; i += 1) {
    assert.equal((await production(transfer([first.appUserId], [reinstall.appUserId], 'PRODUCTION'))).body.ignored, false);
    assert.equal((await production(transfer([reinstall.appUserId], [first.appUserId], 'PRODUCTION'))).body.ignored, false);
  }
  assert.equal(await owner(otx), first.appUserId);
  assert.equal((await claim(first.token)).status, 429, 'restoring back and forth never resets the cooldown');

  // Downgrade (reinstall of an older build) creates a fresh wallet; restore moves it there;
  // the later update keeps that wallet (same session), so ownership stays.
  const downgraded = await wallet();
  assert.equal((await production(transfer([first.appUserId], [downgraded.appUserId]))).body.ignored, false);
  assert.equal(await entitled(downgraded.token), true);

  // After the cooldown the purchaser gets exactly one bonus per day, whichever wallet asks.
  await ageClaims(otx);
  const racers = await Promise.all([
    claim(downgraded.token), claim(downgraded.token), claim(first.token), claim(reinstall.token), claim(downgraded.token),
  ]);
  assert.equal(racers.filter((r) => r.status === 201).length, 1, JSON.stringify(racers.map((r) => r.status)));
});

test('TRANSFER replay is independent of delivery order, duplicates and purchase-event lateness', async () => {
  const [p, q, r] = [await wallet(), await wallet(), await wallet()];
  const purchase = removeAdsPurchase(p.appUserId, 'PRODUCTION');
  assert.equal((await production(purchase)).status, 200);
  const t1 = transfer([p.appUserId], [q.appUserId], 'PRODUCTION');
  const t2 = transfer([q.appUserId], [r.appUserId], 'PRODUCTION');
  // Delivered out of order: t2 first (nothing to move yet), then t1.
  const t2Response = await production(t2);
  assert.equal(t2Response.body.ignored, true, JSON.stringify(t2Response));
  await production(t1);
  assert.equal(await owner(purchase.original_transaction_id), r.appUserId, 'the event-time order wins');

  // A TRANSFER that arrives before its purchase event is applied when the purchase arrives.
  const [s, u] = [await wallet(), await wallet()];
  const late = removeAdsPurchase(s.appUserId, 'PRODUCTION');
  const early = transfer([s.appUserId], [u.appUserId], 'PRODUCTION');
  assert.equal((await production(early)).body.ignored, true);
  assert.equal((await production(late)).status, 200);
  assert.equal(await owner(late.original_transaction_id), u.appUserId);

  // A transfer older than the purchase cannot move it.
  const [v, w] = [await wallet(), await wallet()];
  const stale = transfer([v.appUserId], [w.appUserId], 'PRODUCTION', tick());
  const afterStale = removeAdsPurchase(v.appUserId, 'PRODUCTION');
  await production(stale);
  await production(afterStale);
  assert.equal(await owner(afterStale.original_transaction_id), v.appUserId);
});

test('refunds and reversed refunds follow the purchaser across transfers', async () => {
  const [a, b] = [await wallet(), await wallet()];
  const purchase = removeAdsPurchase(a.appUserId, 'PRODUCTION');
  await production(purchase);
  await production(transfer([a.appUserId], [b.appUserId]));
  assert.equal(await entitled(b.token), true);
  // RevenueCat may report the refund for either App User ID; the purchaser is the same.
  const refund = { ...purchase, id: randomUUID(), type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT', event_timestamp_ms: tick() };
  assert.equal((await production(refund)).status, 200);
  assert.equal(await entitled(b.token), false, 'a refund revokes on the current owner');
  assert.equal((await claim(b.token)).status, 403);
  await production(transfer([b.appUserId], [a.appUserId]));
  assert.equal(await entitled(a.token), false, 'restoring a refunded purchase does not resurrect it');
  const reversal = { ...purchase, id: randomUUID(), type: 'REFUND_REVERSED', app_user_id: a.appUserId, event_timestamp_ms: tick() };
  assert.equal((await production(reversal)).status, 200);
  assert.equal(await entitled(a.token), true, 'a reversed refund restores it');
  assert.equal(await entitled(b.token), false);
});

test('takeover protection: no wallet can take another player\'s Remove Ads without a verified TRANSFER', async () => {
  const [victim, attacker, extra] = [await wallet(), await wallet(), await wallet()];
  const purchase = removeAdsPurchase(victim.appUserId, 'PRODUCTION');
  await production(purchase);
  const steal = transfer([victim.appUserId], [attacker.appUserId], 'PRODUCTION');
  assert.equal((await production(steal, 'wrong-secret')).status, 401);
  assert.equal((await generic(steal, '')).status, 401);
  assert.equal((await generic(steal, SANDBOX_SECRET)).status, 401, 'the sandbox secret cannot authenticate a production transfer');
  const { environment: _drop, ...noEnvironment } = steal;
  assert.equal((await generic({ ...noEnvironment, id: randomUUID() }, SANDBOX_SECRET)).body.ignored, true,
    'a sandbox-authenticated transfer never moves production ownership');
  assert.equal((await production(transfer([victim.appUserId], [`ce_${randomUUID()}`]))).body.ignored, true, 'unknown destination');
  assert.equal((await production(transfer([victim.appUserId], [attacker.appUserId, extra.appUserId]))).body.ignored, true,
    'ambiguous destination');
  assert.equal((await production(transfer([`ce_${randomUUID()}`], [attacker.appUserId]))).body.ignored, true, 'wrong source');
  // A wallet already bound to the test economy cannot receive production ownership.
  const tester = await wallet();
  await generic(removeAdsPurchase(tester.appUserId, 'SANDBOX'), SANDBOX_SECRET);
  assert.equal((await production(transfer([victim.appUserId], [tester.appUserId]))).body.ignored, true);
  assert.equal((await production({ ...steal, transferred_from: undefined })).status, 400);
  assert.equal(await owner(purchase.original_transaction_id), victim.appUserId);
  assert.equal(await entitled(attacker.token), false);
  assert.equal((await claim(attacker.token)).status, 403);
});

test('activation guard: every switch is required, and 1.1.0 / old versions are refused before payment', async () => {
  const player = await wallet();
  const reason = async (version: string | null = '1.2.0') => {
    const status = (await request('/status', undefined, undefined, version)).body;
    return status.appleProductionPurchasesEnabled ? 'enabled' : status.productionPurchasesBlockedReason;
  };
  assert.equal(await reason(), 'flag_off');
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';
  delete process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET;
  assert.equal(await reason(), 'webhook_secret_missing');
  process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = PRODUCTION_SECRET;
  assert.equal(await reason(), 'not_activated');
  await pool.query(`INSERT INTO club_empire_shop_activation (environment, min_app_version, activated_at, activated_by)
    VALUES ('PRODUCTION', '1.2.0', now(), 'synthetic-test')`);
  assert.equal(await reason(), 'webhook_unverified', 'no verified RevenueCat production webhook yet');
  // A sandbox-authenticated TEST is not production health.
  assert.equal((await generic({ id: randomUUID(), type: 'TEST', event_timestamp_ms: Date.now() }, SANDBOX_SECRET)).status, 200);
  assert.equal(await reason(), 'webhook_unverified');
  assert.equal((await production({ id: randomUUID(), type: 'TEST', event_timestamp_ms: Date.now() })).status, 200);
  assert.equal(await reason(), 'enabled');
  for (const version of [null, '1.1.0', '1.1.9', 'garbage']) {
    assert.equal(await reason(version), 'update_required', String(version));
    const quote = await request('/quotes', player.token, { productId: 'club_empire_cash_small_v1', referenceRate: 4.45 }, version);
    assert.equal(quote.status, 426);
    assert.equal(quote.body.code, 'update_required');
    const verify = await request('/quotes/verify', player.token, { quoteId: randomUUID(), productId: 'club_empire_cash_small_v1' }, version);
    assert.equal(verify.status, 426);
  }
  for (const version of ['1.2.0', '1.2.1', '1.10.0', '2.0']) assert.equal(await reason(version), 'enabled', version);
  // Owner deactivation closes immediately.
  await pool.query(`UPDATE club_empire_shop_activation SET revoked_at = now(), revoked_by = 'synthetic-test'`);
  assert.equal(await reason(), 'not_activated');
});

test('missing webhook configuration can never lead to a paid purchase without delivery', async () => {
  // RevenueCat production webhook not configured: no authenticated TEST/event ever arrives,
  // so the gate stays closed and the app never shows live purchases (nothing to pay for).
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';
  await pool.query(`INSERT INTO club_empire_shop_activation (environment, min_app_version, activated_at, activated_by)
    VALUES ('PRODUCTION', '1.2.0', now(), 'synthetic-test')`);
  assert.equal((await request('/status')).body.appleProductionPurchasesEnabled, false);
  // Server secret missing: RevenueCat's deliveries are rejected, so no health can be recorded either.
  delete process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET;
  assert.equal((await production({ id: randomUUID(), type: 'TEST', event_timestamp_ms: Date.now() })).status, 401);
  process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = PRODUCTION_SECRET;
  assert.equal((await request('/status')).body.productionPurchasesBlockedReason, 'webhook_unverified');

  // Once a verified production purchase arrives it is always delivered, also while the gate is closed.
  await pool.query('DELETE FROM club_empire_shop_activation');
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'false';
  const buyer = await wallet();
  const quote = await request('/quotes', buyer.token, { productId: 'club_empire_cash_small_v1', referenceRate: 4.45 });
  await request('/quotes/verify', buyer.token, { quoteId: quote.body.quoteId, productId: 'club_empire_cash_small_v1' });
  const paid = {
    id: randomUUID(), transaction_id: randomUUID(), type: 'NON_RENEWING_PURCHASE', environment: 'PRODUCTION',
    store: 'APP_STORE', app_id: 'app70ace5ecfe', app_user_id: buyer.appUserId,
    product_id: 'club_empire_cash_small_v1', purchased_at_ms: Date.now(), event_timestamp_ms: tick(),
  };
  const paidResponse = await production(paid);
  assert.equal(paidResponse.body.ignored, false, JSON.stringify(paidResponse));
  assert.equal((await request('/credits', buyer.token)).body.credits.length, 1);
});

test('owner activation script: refuses the wrong database, missing confirmation and unverified webhooks', () => {
  const script = process.env.SHOP_ACTIVATION_SCRIPT;
  assert.ok(script, 'run via tests/run-shop-tests.mjs');
  const run = (...args: string[]) => {
    const result = spawnSync(process.execPath, [script!, ...args], { encoding: 'utf8', env: process.env });
    return { code: result.status, out: result.stdout + result.stderr };
  };
  const activate = ['activate', '--database', 'heliumdb', '--min-version', '1.2.0', '--by', 'synthetic-test'];
  assert.match(run('status', '--database', 'production_db').out, /REFUSED: connected to "heliumdb"/);
  assert.equal(run(...activate).code, 2, 'confirmation phrase required');
  const unverified = run(...activate, '--confirm', 'ACTIVATE-LIVE-PURCHASES');
  assert.equal(unverified.code, 2);
  assert.match(unverified.out, /no authenticated RevenueCat Production webhook TEST event/);
  return (async () => {
    assert.equal((await production({ id: randomUUID(), type: 'TEST', event_timestamp_ms: Date.now() })).status, 200);
    const ok = run(...activate, '--confirm', 'ACTIVATE-LIVE-PURCHASES');
    assert.equal(ok.code, 0, ok.out);
    assert.match(ok.out, /"activationRecord": "ACTIVE"/);
    process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';
    assert.equal((await request('/status')).body.appleProductionPurchasesEnabled, true);
    const off = run('deactivate', '--database', 'heliumdb', '--by', 'synthetic-test');
    assert.match(off.out, /"activationRecord": "REVOKED"/);
    assert.equal((await request('/status')).body.productionPurchasesBlockedReason, 'not_activated');
  })();
});
