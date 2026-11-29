import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { test } from 'node:test';
import { pool } from '@workspace/db';
import shopRouter from '../src/routes/shop';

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
  const testAuthorization = 'synthetic-local-test-only-not-a-real-credential';
  process.env.REVENUECAT_WEBHOOK_SECRET = testAuthorization;
  const app = express().use(express.json()).use('/api', shopRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}/api/shop`;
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
      assert.equal((await webhook({ environment: 'PRODUCTION' })).body.ignored, true);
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
    const productId = 'club_empire_cash_small_v1';
    const quote = (await request('/quotes', session.token, { productId, referenceRate: 200 })).body;
    await request('/quotes/verify', session.token, { quoteId: quote.quoteId, productId });
    assert.equal((await request('/quotes/reset-attempt', session.token, { quoteId: quote.quoteId })).body.reset, true);
    const retry = await request('/quotes', session.token, { productId, referenceRate: 999 });
    assert.equal(retry.body.quoteId, quote.quoteId);
    assert.equal(retry.body.cashAmount, 53, 'cancel/retry retains original quote, not new income');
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
  } finally {
    // Only delete this run's anonymous fixtures; existing game/wallet data is untouched.
    try {
      for (const table of ['club_empire_shop_transactions', 'club_empire_shop_quotes', 'club_empire_shop_wallets']) {
        await pool.query(`DELETE FROM ${table} WHERE app_user_id = ANY($1::text[])`, [users]);
      }
    } finally {
      if (originalSecret === undefined) delete process.env.REVENUECAT_WEBHOOK_SECRET;
      else process.env.REVENUECAT_WEBHOOK_SECRET = originalSecret;
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
      await pool.end();
    }
  }
});
