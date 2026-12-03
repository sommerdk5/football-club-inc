// Security-review probes (read-only towards repo source). Synthetic data only, local DB only.
// Never contacts RevenueCat, Apple, Google or production. Run via security-run.mjs.
import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import express from 'express';
import { test } from 'node:test';
import { pool } from '@workspace/db';
import shopRouter, { createAdMobSsvHandler } from '../../artifacts/api-server/src/routes/shop';

const results: Record<string, unknown> = {};
const record = (name: string, value: unknown) => {
  results[name] = value;
  console.log(`PROBE ${name}: ${JSON.stringify(value)}`);
};

test('security probes', async () => {
  const identity = await pool.query('SELECT current_database() AS name');
  if (identity.rows[0]?.name !== 'heliumdb') {
    await pool.end();
    throw new Error('Refusing to run outside the local heliumdb database.');
  }
  const saved = {
    s: process.env.REVENUECAT_WEBHOOK_SECRET,
    p: process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET,
    g: process.env.ENABLE_APPLE_PRODUCTION_PURCHASES,
  };
  const SANDBOX = 'synthetic-sandbox-probe-secret';
  const PROD = 'synthetic-production-probe-secret';
  process.env.REVENUECAT_WEBHOOK_SECRET = SANDBOX;
  process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = PROD;
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';

  const pair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const pem = pair.publicKey.export({ type: 'spki', format: 'pem' }).toString();
  let keyFetches = 0;
  const keys = async () => { keyFetches++; return new Map([[777, pem]]); };
  const signSsv = (values: Record<string, string>, keyId = 777) => {
    const content = Object.entries(values)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
    const sig = sign('sha256', Buffer.from(content), { key: pair.privateKey, dsaEncoding: 'der' })
      .toString('base64url');
    return `/webhook/admob?${content}&signature=${sig}&key_id=${keyId}`;
  };

  const app = express()
    .use(express.json())
    .get('/api/shop/webhook/admob', createAdMobSsvHandler(keys))
    .use('/api', shopRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', r));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  const base = `http://127.0.0.1:${addr.port}/api/shop`;
  const users: string[] = [];
  const req = async (path: string, token?: string, body?: unknown, raw?: string) => {
    const r = await fetch(base + path, {
      method: body === undefined && raw === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      ...(raw !== undefined ? { body: raw } : body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await r.text();
    let parsed: unknown = text;
    try { parsed = JSON.parse(text); } catch { /* keep text */ }
    return { status: r.status, body: parsed as any, headers: r.headers };
  };
  const session = async () => {
    const r = await req('/session', undefined, {});
    users.push(r.body.appUserId);
    return r.body as { appUserId: string; token: string };
  };

  try {
    // P1: Sandbox (TestFlight) Apple purchase still credits cash while production gate is ON.
    const s1 = await session();
    const productId = 'club_empire_cash_small_v1';
    const q1 = (await req('/quotes', s1.token, { productId, referenceRate: 4.45 })).body;
    await req('/quotes/verify', s1.token, { quoteId: q1.quoteId, productId });
    const sandboxEvent = {
      id: randomUUID(), transaction_id: randomUUID(), type: 'NON_RENEWING_PURCHASE',
      environment: 'SANDBOX', store: 'APP_STORE', app_id: 'app70ace5ecfe',
      app_user_id: s1.appUserId, product_id: productId, purchased_at_ms: Date.now(),
    };
    const p1 = await req('/webhook/revenuecat', SANDBOX, { event: sandboxEvent });
    const p1credits = (await req('/credits', s1.token)).body.credits;
    record('P1_sandbox_cash_credited_with_production_gate_on', { status: p1.status, body: p1.body, credits: p1credits.length });

    // P1b: same with Test Store app (free test purchases) while gate ON.
    await req('/credits/ack', s1.token, { transactionIds: [sandboxEvent.transaction_id] });
    const q1b = (await req('/quotes', s1.token, { productId, referenceRate: 4.45 })).body;
    await req('/quotes/verify', s1.token, { quoteId: q1b.quoteId, productId });
    const p1b = await req('/webhook/revenuecat', SANDBOX, { event: {
      ...sandboxEvent, id: randomUUID(), transaction_id: randomUUID(), store: 'TEST_STORE', app_id: 'appd12e54454b',
      purchased_at_ms: Date.now(),
    } });
    record('P1b_test_store_cash_credited_with_production_gate_on', { status: p1b.status, body: p1b.body });

    // P2: client-controlled referenceRate inflates quote.
    const s2 = await session();
    const big = await req('/quotes', s2.token, { productId: 'club_empire_cash_empire_v1', referenceRate: 5_000_000 });
    record('P2_reference_rate_inflation', { status: big.status, cashAmount: big.body.cashAmount });

    // P3: Refund after acknowledgement: reversal recorded but nothing tells the client.
    const s3 = await session();
    const q3 = (await req('/quotes', s3.token, { productId, referenceRate: 4.45 })).body;
    await req('/quotes/verify', s3.token, { quoteId: q3.quoteId, productId });
    const ev3 = { ...sandboxEvent, id: randomUUID(), transaction_id: randomUUID(), app_user_id: s3.appUserId, purchased_at_ms: Date.now() };
    await req('/webhook/revenuecat', SANDBOX, { event: ev3 });
    const c3 = (await req('/credits', s3.token)).body.credits;
    await req('/credits/ack', s3.token, { transactionIds: c3.map((c: any) => c.transactionId) });
    const refund = await req('/webhook/revenuecat', SANDBOX, { event: {
      ...ev3, id: randomUUID(), type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT', event_timestamp_ms: Date.now() + 500,
    } });
    const after = (await req('/credits', s3.token)).body.credits;
    record('P3_refund_after_ack', { appliedBeforeRefund: c3.length, refundStatus: refund.status, refundBody: refund.body, pendingAfter: after.length,
      note: 'no endpoint exposes the reversal to the client; already-applied cash stays' });

    // P4: Remove Ads as NON_RENEWING_PURCHASE (how RevenueCat reports non-consumables) is not an entitlement.
    const s4 = await session();
    process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'false';
    await req('/webhook/revenuecat', SANDBOX, { event: {
      id: randomUUID(), transaction_id: randomUUID(), type: 'NON_RENEWING_PURCHASE', environment: 'SANDBOX',
      store: 'APP_STORE', app_id: 'app70ace5ecfe', app_user_id: s4.appUserId,
      product_id: 'dk.asstudio.footballclubinc.remove_ads', purchased_at_ms: Date.now(),
    } });
    const st4 = (await req('/ads/status', s4.token)).body;
    record('P4_adfree_non_renewing_purchase_entitled', st4.adFreeEntitled);
    process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';

    // P5: AdMob SSV without any timestamp, and with a 1-year-old timestamp, using a fresh nonce.
    const s5 = await session();
    const n5 = (await req('/ads/nonce', s5.token, {})).body.nonce;
    const p5 = await req(signSsv({
      ad_network: 'synthetic', ad_unit: '1942362858', custom_data: n5, reward_amount: '1', reward_item: 'x',
      timestamp: String(Date.now() - 365 * 24 * 3600_000), transaction_id: randomUUID(), user_id: s5.appUserId,
    }));
    record('P5_ssv_stale_timestamp_accepted', p5.body);

    // P6: AdMob demo ad unit is on the server allow-list.
    const s6 = await session();
    const n6 = (await req('/ads/nonce', s6.token, {})).body.nonce;
    const p6 = await req(signSsv({
      ad_network: 'synthetic', ad_unit: 'ca-app-pub-3940256099942544/1712485313', custom_data: n6,
      reward_amount: '1', reward_item: 'x', timestamp: String(Date.now()), transaction_id: randomUUID(), user_id: s6.appUserId,
    }));
    record('P6_demo_ad_unit_credits', p6.body);

    // P7: unknown key_id -> no refresh of the key cache (key rotation).
    const before = keyFetches;
    const p7 = await req(signSsv({ ad_unit: '1942362858', user_id: 'x', custom_data: 'y', transaction_id: 'z' }, 999));
    record('P7_unknown_key_id', { status: p7.status, extraKeyFetches: keyFetches - before });

    // P8: user_id / nonce binding: nonce of A presented with user_id B.
    const a = await session(); const b = await session();
    const na = (await req('/ads/nonce', a.token, {})).body.nonce;
    const p8 = await req(signSsv({ ad_unit: '1942362858', custom_data: na, timestamp: String(Date.now()),
      transaction_id: randomUUID(), user_id: b.appUserId }));
    record('P8_cross_user_nonce', p8.body);

    // P9: unauthenticated session minting (no rate limit).
    const t0 = Date.now();
    const minted = await Promise.all(Array.from({ length: 100 }, () => session()));
    record('P9_sessions_minted_without_auth', { count: minted.filter((m) => m.token).length, ms: Date.now() - t0 });

    // P10: CORS + headers.
    const h = await fetch(base + '/status', { headers: { origin: 'https://evil.example' } });
    record('P10_cors_and_headers', {
      acao: h.headers.get('access-control-allow-origin'), xPoweredBy: h.headers.get('x-powered-by'),
      hsts: h.headers.get('strict-transport-security'),
    });

    // P11: malformed JSON -> error leakage (NODE_ENV of this run).
    const p11 = await req('/webhook/revenuecat', undefined, undefined, '{bad json');
    record('P11_malformed_json', { nodeEnv: process.env.NODE_ENV ?? null, status: p11.status,
      leaksStack: typeof p11.body === 'string' && /at .*\(.*\.(c?js|ts)/.test(p11.body) });

    // P12: Reversal for a transaction never credited -> permanent 503 (retry storm / lost refund).
    const p12 = await req('/webhook/revenuecat', SANDBOX, { event: {
      ...sandboxEvent, id: randomUUID(), transaction_id: randomUUID(), app_user_id: s1.appUserId,
      type: 'CANCELLATION', event_timestamp_ms: Date.now(),
    } });
    record('P12_orphan_reversal', { status: p12.status });

    // P13: identical secrets collapse sandbox/production separation.
    process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = SANDBOX;
    const s13 = await session();
    const p13 = await req('/webhook/revenuecat', SANDBOX, { event: {
      ...sandboxEvent, id: randomUUID(), transaction_id: randomUUID(), environment: 'PRODUCTION', app_user_id: s13.appUserId,
    } });
    record('P13_same_secret_accepts_production_with_sandbox_token', { status: p13.status, body: p13.body,
      note: '503 = authenticated, awaiting quote (i.e. not 401)' });
    process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = PROD;

    // P14: POST /shop/session accepts no body and returns token; GET credits with garbage token.
    const p14 = await req('/credits', 'A'.repeat(43));
    record('P14_bad_token', p14.status);
  } finally {
    try {
      for (const table of [
        'club_empire_shop_ad_claims', 'club_empire_shop_ad_nonces', 'club_empire_shop_webhook_events',
        'club_empire_shop_transactions', 'club_empire_shop_quotes', 'club_empire_shop_wallets',
      ]) {
        await pool.query(`DELETE FROM ${table} WHERE app_user_id = ANY($1::text[])`, [users]);
      }
    } finally {
      for (const [k, v] of [
        ['REVENUECAT_WEBHOOK_SECRET', saved.s], ['REVENUECAT_PRODUCTION_WEBHOOK_SECRET', saved.p],
        ['ENABLE_APPLE_PRODUCTION_PURCHASES', saved.g],
      ] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
      server.closeAllConnections();
      await new Promise<void>((r) => server.close(() => r()));
      await pool.end();
      console.log('PROBE_RESULTS ' + JSON.stringify(results));
    }
  }
});
