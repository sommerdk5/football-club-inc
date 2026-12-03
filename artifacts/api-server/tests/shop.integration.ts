import assert from 'node:assert/strict';
import { generateKeyPairSync, randomBytes, randomUUID, sign } from 'node:crypto';
import express from 'express';
import { test } from 'node:test';
import { pool } from '@workspace/db';
import shopRouter, { createAdMobSsvHandler } from '../src/routes/shop';

// Synthetic HTTP/DB tests only. Never contacts RevenueCat, Apple, or production.
test('sandbox locked quotes: all products, replay, concurrency, retry and ownership', async () => {
  // The workspace can report REPLIT_ENVIRONMENT=production, so verify the DB itself.
  // This project's dev DB is heliumdb; the managed published DB is neondb.
  const identity = await pool.query('SELECT current_database() AS name');
  if (identity.rows[0]?.name !== 'heliumdb') {
    await pool.end();
    throw new Error('Refusing fixtures outside the verified local development database.');
  }
  const originalSecret = process.env.REVENUECAT_WEBHOOK_SECRET;
  const originalProductionSecret = process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET;
  const originalProductionGate = process.env.ENABLE_APPLE_PRODUCTION_PURCHASES;
  const testAuthorization = 'synthetic-local-test-only-not-a-real-credential';
  const productionTestAuthorization = 'synthetic-local-production-test-only-not-a-credential';
  const verificationPair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const verificationPublicKey = verificationPair.publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const testAdMobKeys = async () => new Map([[54321, verificationPublicKey]]);
  let ssvNow = new Date();
  const signSsvPath = (
    values: Record<string, string>,
    privateKey = verificationPair.privateKey,
  ) => {
    const content = Object.entries(values)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');
    const signature = sign('sha256', Buffer.from(content), {
      key: privateKey,
      dsaEncoding: 'der',
    }).toString('base64url');
    return `/webhook/admob?${content}&signature=${signature}&key_id=54321`;
  };
  process.env.REVENUECAT_WEBHOOK_SECRET = testAuthorization;
  delete process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET;
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'false';
  const createServer = () => express()
    .use(express.json())
    .get(
      '/api/shop/webhook/admob',
      createAdMobSsvHandler(testAdMobKeys, () => new Date(ssvNow)),
    )
    .use('/api', shopRouter)
    .listen(0, '127.0.0.1');
  let server = createServer();
  const listen = async (current: typeof server) => {
    await new Promise<void>((resolve) => current.once('listening', resolve));
    const address = current.address();
    assert.ok(address && typeof address !== 'string');
    return `http://127.0.0.1:${address.port}/api/shop`;
  };
  let base = await listen(server);
  const restartServer = async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => error ? reject(error) : resolve()));
    server = createServer();
    base = await listen(server);
  };
  const users: string[] = [];
  const request = async (path: string, token?: string, body?: unknown) => {
    const response = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json() };
  };
  const makeSession = async () => {
    const response = await request('/session', undefined, {});
    assert.equal(response.status, 201);
    users.push(response.body.appUserId);
    return response.body as { token: string; appUserId: string };
  };
  try {
    assert.equal((await request('/status')).body.ready, true);
    assert.equal((await request('/status')).body.appleProductionPurchasesEnabled, false);
    const session = await makeSession();
    const other = await makeSession();
    assert.equal((await request('/quotes', undefined, {})).status, 401);
    assert.equal((await request('/webhook/revenuecat', undefined, { event: { type: 'TEST' } })).status, 401);
    assert.equal((await request('/webhook/revenuecat', 'wrong', {})).status, 401);
    assert.equal((await request('/webhook/revenuecat', testAuthorization, { event: { type: 'TEST' } })).body.test, true);
    const ids = ['small', 'club', 'major', 'elite', 'empire'];
    const rewards = [53, 134, 312, 668, 1513];
    for (const [index, id] of ids.entries()) {
      const productId = `club_empire_cash_${id}_v1`;
      const create = () => request('/quotes', session.token, { productId, referenceRate: 4.45 });
      const [first, raced] = await Promise.all([create(), create()]);
      assert.equal(first.body.quoteId, raced.body.quoteId, 'concurrent quote creation reuses locked amount');
      const quoteId = first.body.quoteId;
      assert.equal(first.body.cashAmount, rewards[index]);
      assert.equal((await request('/quotes/verify', other.token, { quoteId, productId })).status, 409);
      assert.equal((await request('/quotes/verify', session.token, { quoteId, productId })).status, 200);
      assert.equal((await request('/quotes/verify', session.token, { quoteId, productId })).status, 409);
      assert.equal((await request('/quotes/cancel', session.token, { quoteId })).body.cancelled, false);
      const event = {
        id: randomUUID(), transaction_id: randomUUID(),
        type: 'NON_RENEWING_PURCHASE', environment: 'SANDBOX',
        store: index % 2 ? 'TEST_STORE' : 'APP_STORE',
        app_id: index % 2 ? 'appd12e54454b' : 'app70ace5ecfe',
        app_user_id: session.appUserId, product_id: productId, purchased_at_ms: Date.now(),
      };
      const webhook = (overrides = {}) => request('/webhook/revenuecat', testAuthorization, { event: { ...event, ...overrides } });
      assert.equal((await webhook({ environment: 'PRODUCTION' })).status, 401, 'sandbox secret cannot authenticate a production event');
      assert.equal((await webhook({ app_id: 'unapproved-app' })).body.ignored, true);
      assert.equal((await webhook({ purchased_at_ms: 1 })).status, 503, 'old receipt cannot take a newer quote');
      const deliveries = await Promise.all(Array.from({ length: 6 }, () => webhook()));
      assert.ok(deliveries.every((response) => response.status === 200));
      assert.equal(deliveries.filter((response) => !response.body.ignored).length, 1);
      assert.equal((await request('/quotes/reset-attempt', session.token, { quoteId })).status, 409);
      let credits = (await request('/credits', session.token)).body.credits;
      assert.equal(credits.length, 1);
      assert.equal(credits[0].cashAmount, rewards[index]);
      assert.equal((await request('/quotes/pending', session.token)).body.quotes.length, 1);
      assert.equal((await request('/credits', other.token)).body.credits.length, 0);
      await request('/credits/ack', other.token, { transactionIds: [event.transaction_id] });
      assert.equal((await request('/credits', session.token)).body.credits.length, 1, 'other user cannot acknowledge');
      await request('/credits/ack', session.token, { transactionIds: [event.transaction_id] });
      await request('/credits/ack', session.token, { transactionIds: [event.transaction_id] });
      assert.equal((await request('/credits', session.token)).body.credits.length, 0);
      assert.equal((await request('/quotes/pending', session.token)).body.quotes.length, 0);
      assert.equal((await webhook()).body.ignored, true, 'replay after acknowledgement is harmless');
      assert.equal((await webhook({ id: randomUUID() })).body.ignored, true, 'a new event ID cannot replay an acknowledged transaction');
      assert.equal((await create()).status, 201, 'next genuine purchase receives a fresh quote');
    }

    const productionProbe = {
      id: randomUUID(),
      transaction_id: randomUUID(),
      type: 'NON_RENEWING_PURCHASE',
      environment: 'PRODUCTION',
      store: 'APP_STORE',
      app_id: 'app70ace5ecfe',
      app_user_id: session.appUserId,
      product_id: 'club_empire_cash_small_v1',
      purchased_at_ms: Date.now(),
      event_timestamp_ms: Date.now(),
    };
    assert.equal(
      (await request('/webhook/revenuecat', testAuthorization, { event: productionProbe })).status,
      401,
      'sandbox authorization cannot authenticate a production transaction',
    );
    process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = productionTestAuthorization;
    assert.equal((await request('/status')).body.appleProductionPurchasesEnabled, false);
    assert.equal(
      (await request('/webhook/revenuecat/production', testAuthorization, {
        event: { type: 'TEST' },
      })).status,
      401,
      'production endpoint rejects the sandbox authorization',
    );
    assert.equal(
      (await request('/webhook/revenuecat/production', productionTestAuthorization, {
        event: { type: 'TEST' },
      })).body.test,
      true,
      'RevenueCat connection test succeeds with the production authorization',
    );
    assert.equal(
      (await request('/webhook/revenuecat/production', productionTestAuthorization, {
        event: { ...productionProbe, environment: 'SANDBOX' },
      })).status,
      400,
      'production endpoint rejects sandbox-environment events',
    );
    assert.equal(
      (await request('/webhook/revenuecat/production', productionTestAuthorization, { event: productionProbe })).status,
      503,
      'production event is retained for retry while the separate server switch is off',
    );
    assert.equal((await request('/credits', session.token)).body.credits.length, 0);
    process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';
    const productionStatus = await request('/status');
    assert.equal(productionStatus.body.appleProductionPurchasesEnabled, true, JSON.stringify(productionStatus));
    assert.equal(
      (await request('/webhook/revenuecat', 'wrong-production-secret', { event: productionProbe })).status,
      401,
    );

    const productionTransactions: Array<Record<string, unknown>> = [];
    for (const [index, id] of ids.entries()) {
      const productId = `club_empire_cash_${id}_v1`;
      const quote = await request('/quotes', session.token, { productId, referenceRate: 4.45 });
      assert.ok(quote.status === 200 || quote.status === 201);
      assert.equal(quote.body.attemptedAt, null);
      assert.equal(quote.body.cashAmount, rewards[index]);
      assert.equal(
        (await request('/quotes/verify', session.token, { quoteId: quote.body.quoteId, productId })).status,
        200,
      );
      const event = {
        ...productionProbe,
        id: randomUUID(),
        transaction_id: randomUUID(),
        product_id: productId,
        purchased_at_ms: Date.now(),
        event_timestamp_ms: Date.now(),
      };
      productionTransactions.push(event);
      const post = (payload = event, token = productionTestAuthorization) =>
        request('/webhook/revenuecat/production', token, { event: payload });
      assert.equal((await post({ ...event, store: 'TEST_STORE', app_id: 'appd12e54454b' })).body.ignored, true);
      assert.equal((await post({ ...event, app_id: 'unapproved-app' })).body.ignored, true);
      assert.equal((await post({ ...event, app_user_id: other.appUserId })).status, 503);
      const deliveries = await Promise.all(Array.from({ length: index === 0 ? 6 : 1 }, () => post()));
      assert.ok(deliveries.every((response) => response.status === 200));
      assert.equal(deliveries.filter((response) => !response.body.ignored).length, 1);
      if (index === 0) {
        await restartServer();
        assert.equal((await post()).body.ignored, true, 'database idempotency survives an API process restart');
        const cancellation = {
          ...event,
          id: randomUUID(),
          type: 'CANCELLATION',
          cancel_reason: 'CUSTOMER_SUPPORT',
          event_timestamp_ms: Date.now() + 1_000,
        };
        assert.equal((await post(cancellation)).status, 200);
        assert.equal((await request('/credits', session.token)).body.credits.length, 0, 'refunded cash is withheld before local delivery');
        assert.equal((await post(cancellation)).body.ignored, true, 'repeated refund webhook is idempotent');
        const refundReversed = {
          ...event,
          id: randomUUID(),
          type: 'REFUND_REVERSED',
          event_timestamp_ms: Date.now() + 2_000,
        };
        assert.equal((await post(refundReversed)).status, 200);
        const restoredCredit = (await request('/credits', session.token)).body.credits;
        assert.equal(restoredCredit.length, 1);
        assert.equal(restoredCredit[0].cashAmount, rewards[index]);
        await request('/credits/ack', session.token, { transactionIds: [event.transaction_id] });
      } else {
        const credits = (await request('/credits', session.token)).body.credits;
        assert.equal(credits.length, 1);
        assert.equal(credits[0].cashAmount, rewards[index]);
        await request('/credits/ack', session.token, { transactionIds: [event.transaction_id] });
      }
      assert.equal((await request('/credits', session.token)).body.credits.length, 0);
    }

    process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'false';
    const refundWhileDisabled = {
      ...productionTransactions[1],
      id: randomUUID(),
      type: 'CANCELLATION',
      cancel_reason: 'CUSTOMER_SUPPORT',
      event_timestamp_ms: Date.now() + 1_000,
    };
    assert.equal((await request('/webhook/revenuecat/production', productionTestAuthorization, {
      event: refundWhileDisabled,
    })).status, 200, 'refunds must still reconcile after new production purchases are paused');
    assert.equal((await request('/status')).body.appleProductionPurchasesEnabled, false);

    const removeAdsTransaction = {
      ...productionProbe,
      id: randomUUID(),
      transaction_id: randomUUID(),
      product_id: 'dk.asstudio.footballclubinc.remove_ads',
      purchased_at_ms: Date.now(),
      event_timestamp_ms: Date.now(),
    };
    assert.equal((await request('/webhook/revenuecat/production', productionTestAuthorization, {
      event: { ...removeAdsTransaction, product_id: 'club_empire_remove_ads_v1' },
    })).body.ignored, true, 'Test Store product IDs cannot be used with the Apple app');
    assert.equal((await request('/webhook/revenuecat/production', productionTestAuthorization, {
      event: removeAdsTransaction,
    })).body.ignored, true, 'Remove Ads never grants club cash');
    assert.equal((await request('/webhook/revenuecat/production', productionTestAuthorization, {
      event: {
        ...removeAdsTransaction,
        id: randomUUID(),
        type: 'CANCELLATION',
        cancel_reason: 'CUSTOMER_SUPPORT',
        event_timestamp_ms: Date.now() + 1_000,
      },
    })).body.ignored, true, 'RevenueCat remains authoritative for ad-free revocation');
    assert.equal((await request('/webhook/revenuecat', testAuthorization, {
      event: {
        ...removeAdsTransaction,
        id: randomUUID(),
        transaction_id: randomUUID(),
        type: 'INITIAL_PURCHASE',
        environment: 'SANDBOX',
        store: 'TEST_STORE',
        app_id: 'appd12e54454b',
        product_id: 'club_empire_remove_ads_v1',
      },
    })).body.ignored, true, 'Test Store Remove Ads mapping remains separate and grants no cash');
    assert.equal((await request('/credits', session.token)).body.credits.length, 0);

    const productId = 'club_empire_cash_small_v1';
    const quote = (await request('/quotes', session.token, { productId, referenceRate: 200 })).body;
    const lockedCashAmount = quote.cashAmount;
    await request('/quotes/verify', session.token, { quoteId: quote.quoteId, productId });
    assert.equal((await request('/quotes/reset-attempt', session.token, { quoteId: quote.quoteId })).body.reset, true);
    const retry = await request('/quotes', session.token, { productId, referenceRate: 999 });
    assert.equal(retry.body.quoteId, quote.quoteId);
    assert.equal(retry.body.cashAmount, lockedCashAmount, 'cancel/retry retains original quote, not new income');
    assert.equal((await request('/quotes/cancel', session.token, { quoteId: quote.quoteId })).body.cancelled, true);
    assert.equal((await request('/credits', session.token)).body.credits.length, 0, 'no credit on cancel');
    const raceQuoteResponse = await request('/quotes', session.token, { productId, referenceRate: 4.45 });
    assert.equal(raceQuoteResponse.status, 201, 'a cancelled quote must not block the next purchase');
    const raceQuote = raceQuoteResponse.body;
    await request('/quotes/verify', session.token, { quoteId: raceQuote.quoteId, productId });
    const raceEvent = {
      id: randomUUID(), transaction_id: randomUUID(), type: 'NON_RENEWING_PURCHASE',
      environment: 'SANDBOX', store: 'APP_STORE', app_id: 'app70ace5ecfe',
      app_user_id: session.appUserId, product_id: productId, purchased_at_ms: Date.now(),
    };
    const [delivery, reset] = await Promise.all([
      request('/webhook/revenuecat', testAuthorization, { event: raceEvent }),
      request('/quotes/reset-attempt', session.token, { quoteId: raceQuote.quoteId }),
    ]);
    assert.ok(delivery.status === 200 || delivery.status === 503);
    if (reset.body.reset) {
      assert.equal(delivery.status, 503, 'reset first makes the unretained delivery retryable');
      await request('/quotes/verify', session.token, { quoteId: raceQuote.quoteId, productId });
      assert.equal((await request('/webhook/revenuecat', testAuthorization, { event: raceEvent })).status, 200);
    } else {
      assert.equal(reset.status, 409, 'a retained receipt prevents reset');
    }
    assert.equal((await request('/credits', session.token)).body.credits.length, 1, 'race retains exactly one credit');
    const missingQuoteEvent = {
      id: randomUUID(), transaction_id: randomUUID(), type: 'INITIAL_PURCHASE',
      environment: 'SANDBOX', store: 'APP_STORE', app_id: 'app70ace5ecfe',
      app_user_id: other.appUserId, product_id: productId, purchased_at_ms: Date.now(),
    };
    assert.equal((await request('/webhook/revenuecat', testAuthorization, { event: missingQuoteEvent })).status, 503);
    assert.equal((await request('/webhook/revenuecat', testAuthorization, {
      event: { ...missingQuoteEvent, product_id: 'dk.asstudio.footballclubinc.remove_ads' },
    })).body.ignored, true, 'Remove Ads never grants cash');
    delete process.env.REVENUECAT_WEBHOOK_SECRET;
    assert.equal((await request('/status')).status, 503);
    assert.equal((await request('/quotes', session.token, { productId, referenceRate: 4.45 })).status, 503);
    assert.equal((await request('/quotes/pending', session.token)).body.cashPurchasesReady, false);

    // Sponsor rewards: signed SSV, duplicate nonces, race-safe cooldown across UTC midnight,
    // exact 24-hour expiry, server-verified ad-free claims and refunds.
    const adSession = await makeSession();
    const [issuedA, issuedB] = await Promise.all([
      request('/ads/nonce', adSession.token, {}),
      request('/ads/nonce', adSession.token, {}),
    ]);
    assert.ok([200, 201].includes(issuedA.status));
    assert.equal(issuedA.body.nonce, issuedB.body.nonce, 'simultaneous nonce requests reuse one active nonce');

    const boundary = new Date('2026-12-02T23:59:30.000Z');
    ssvNow = boundary;
    const makeNonce = async (expiresAt: Date) => {
      const nonce = randomBytes(32).toString('base64url');
      await pool.query(
        `INSERT INTO club_empire_shop_ad_nonces (nonce, app_user_id, expires_at, created_at)
         VALUES ($1, $2, $3, $4)`,
        [nonce, adSession.appUserId, expiresAt, ssvNow],
      );
      return nonce;
    };
    const nonceA = await makeNonce(new Date(boundary.getTime() + 30 * 60_000));
    const nonceB = await makeNonce(new Date(boundary.getTime() + 30 * 60_000));
    const makeSsv = (nonce: string, transactionId: string) => signSsvPath({
      ad_unit: 'ca-app-pub-9821583598062006/1942362858',
      ad_network: 'synthetic-test',
      custom_data: nonce,
      reward_amount: '20',
      reward_item: 'club_cash',
      timestamp: String(ssvNow.getTime()),
      transaction_id: transactionId,
      user_id: adSession.appUserId,
    });
    const forgedPath = signSsvPath({
      ad_unit: 'ca-app-pub-9821583598062006/1942362858',
      ad_network: 'synthetic-test',
      custom_data: nonceA,
      reward_amount: '20',
      reward_item: 'club_cash',
      timestamp: String(ssvNow.getTime()),
      transaction_id: randomUUID(),
      user_id: adSession.appUserId,
    }, generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey);
    assert.equal((await request(forgedPath)).status, 401, 'invalid SSV signature is rejected before credit');

    const transactionA = randomUUID();
    const transactionB = randomUUID();
    const [ssvA, ssvB] = await Promise.all([
      request(makeSsv(nonceA, transactionA)),
      request(makeSsv(nonceB, transactionB)),
    ]);
    assert.ok([ssvA, ssvB].every((result) => result.status === 200));
    assert.equal([ssvA, ssvB].filter((result) => !result.body.ignored).length, 1,
      'concurrent legacy nonces can credit only once');
    await restartServer();
    assert.equal((await request(makeSsv(nonceA, transactionA))).body.ignored, true,
      'replay remains harmless after an API process restart');
    const firstAdCredits = (await request('/credits', adSession.token)).body.credits;
    assert.equal(firstAdCredits.length, 1);
    assert.equal(firstAdCredits[0].cashAmount, 20);

    const justAfterMidnight = new Date('2026-12-03T00:00:30.000Z');
    ssvNow = justAfterMidnight;
    const midnightNonce = await makeNonce(new Date(justAfterMidnight.getTime() + 30 * 60_000));
    assert.equal((await request(makeSsv(midnightNonce, randomUUID()))).body.ignored, true,
      'a new UTC date does not reset the rolling 24-hour limit');

    const afterCooldown = new Date(boundary.getTime() + 24 * 60 * 60_000 + 1_000);
    ssvNow = afterCooldown;
    const expiredCooldownNonce = await makeNonce(new Date(afterCooldown.getTime() + 30 * 60_000));
    assert.equal((await request(makeSsv(expiredCooldownNonce, randomUUID()))).body.ignored, false,
      'a new reward is available after 24 hours');
    assert.equal((await request('/credits', adSession.token)).body.credits.length, 2);

    const adFreeSession = await makeSession();
    process.env.REVENUECAT_WEBHOOK_SECRET = testAuthorization;
    const adFreePurchaseAt = Date.now();
    const adFreePurchase = {
      id: randomUUID(),
      transaction_id: randomUUID(),
      type: 'INITIAL_PURCHASE',
      environment: 'SANDBOX',
      store: 'APP_STORE',
      app_id: 'app70ace5ecfe',
      app_user_id: adFreeSession.appUserId,
      product_id: 'dk.asstudio.footballclubinc.remove_ads',
      purchased_at_ms: adFreePurchaseAt,
      event_timestamp_ms: adFreePurchaseAt,
    };
    const adFreeEventResponse = await request('/webhook/revenuecat', testAuthorization, {
      event: adFreePurchase,
    });
    assert.equal(adFreeEventResponse.body.ignored, true, JSON.stringify(adFreeEventResponse));
    const adFreeStatus = await request('/ads/status', adFreeSession.token);
    assert.equal(adFreeStatus.body.adFreeEntitled, true, JSON.stringify(adFreeStatus));
    process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';
    assert.equal((await request('/ads/status', adFreeSession.token)).body.adFreeEntitled, false,
      'sandbox Remove Ads cannot authorize a direct reward when production purchases are enabled');
    assert.equal((await request('/ads/ad-free-claim', adFreeSession.token, {})).status, 403);
    process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'false';
    const directClaims = await Promise.all(Array.from({ length: 6 }, () =>
      request('/ads/ad-free-claim', adFreeSession.token, {})));
    assert.equal(directClaims.filter((result) => result.status === 201).length, 1,
      'concurrent direct claims credit once');
    assert.equal(directClaims.filter((result) => result.status === 429).length, 5);
    const adFreeCredits = (await request('/credits', adFreeSession.token)).body.credits;
    assert.equal(adFreeCredits.length, 1);
    assert.equal(adFreeCredits[0].cashAmount, 20);
    assert.equal((await request('/ads/nonce', adFreeSession.token, {})).status, 429,
      'SSV and ad-free bonuses share the same server cooldown');

    const adFreeCancellation = {
      ...adFreePurchase,
      id: randomUUID(),
      type: 'CANCELLATION',
      event_timestamp_ms: adFreePurchaseAt + 1_000,
    };
    assert.equal((await request('/webhook/revenuecat', testAuthorization, {
      event: adFreeCancellation,
    })).body.ignored, true);
    assert.equal((await request('/ads/status', adFreeSession.token)).body.adFreeEntitled, false,
      'a verified cancellation revokes direct bonus eligibility');
    assert.equal((await request('/ads/ad-free-claim', adFreeSession.token, {})).status, 403);

    const adFreeRestored = {
      ...adFreePurchase,
      id: randomUUID(),
      type: 'REFUND_REVERSED',
      event_timestamp_ms: adFreePurchaseAt + 2_000,
    };
    assert.equal((await request('/webhook/revenuecat', testAuthorization, {
      event: adFreeRestored,
    })).body.ignored, true);
    assert.equal((await request('/ads/status', adFreeSession.token)).body.adFreeEntitled, true,
      'a refund reversal restores verified eligibility');
  } finally {
    // Only delete this run's anonymous fixtures; existing game/wallet data is untouched.
    try {
      for (const table of [
        'club_empire_shop_adjustments',
        'club_empire_shop_ad_claims',
        'club_empire_shop_ad_nonces',
        'club_empire_shop_webhook_events',
        'club_empire_shop_transactions',
        'club_empire_shop_quotes',
        'club_empire_shop_wallets',
      ]) {
        await pool.query(`DELETE FROM ${table} WHERE app_user_id = ANY($1::text[])`, [users]);
      }
    } finally {
      if (originalSecret === undefined) delete process.env.REVENUECAT_WEBHOOK_SECRET;
      else process.env.REVENUECAT_WEBHOOK_SECRET = originalSecret;
      if (originalProductionSecret === undefined) delete process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET;
      else process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = originalProductionSecret;
      if (originalProductionGate === undefined) delete process.env.ENABLE_APPLE_PRODUCTION_PURCHASES;
      else process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = originalProductionGate;
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
      await pool.end();
    }
  }
});
