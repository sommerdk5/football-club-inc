import assert from 'node:assert/strict';
import { generateKeyPairSync, randomBytes, randomUUID, sign } from 'node:crypto';
import { after, before, test } from 'node:test';
import express from 'express';
import { pool } from '@workspace/db';
import app from '../src/app';
import { createShutdownHandler } from '../src/lib/shutdown';
import { clientKey, createRateLimiter, shopRateLimitConfig } from '../src/middlewares/rate-limit';
import shopRouter, {
  ADMOB_SSV_MAX_AGE_MS,
  ADMOB_SSV_MAX_FUTURE_SKEW_MS,
  createAdMobKeyProvider,
  constantTimeTextEquals,
  createAdMobSsvHandler,
  purgeExpiredAdNonces,
  revenueCatSecretsShareValue,
  shopRateLimiters,
} from '../src/routes/shop';
import { logger } from '../src/lib/logger';
import { createJsonErrorHandler, describeErrorForLog, jsonNotFound } from '../src/middlewares/security';

// Synthetic local tests for backend hardening. Never contacts RevenueCat, Apple or Google.

before(async () => {
  // Same guard as shop.integration.ts: only ever run against the isolated local dev DB.
  const identity = await pool.query('SELECT current_database() AS name');
  if (identity.rows[0]?.name !== 'heliumdb') {
    await pool.end();
    throw new Error('Refusing fixtures outside the verified local development database.');
  }
});

after(async () => {
  await pool.end();
});

test('pg pool: an idle client killed by the database does not crash the process', async () => {
  assert.ok(pool.listenerCount('error') >= 1, 'pool must have an error listener');
  const client = await pool.connect();
  const { rows } = await client.query('SELECT pg_backend_pid() AS pid');
  client.release();
  const idleErrors: Error[] = [];
  const observe = (err: Error) => idleErrors.push(err);
  pool.on('error', observe);
  const originalConsoleError = console.error;
  const logged: string[] = [];
  console.error = (...args: unknown[]) => { logged.push(args.map(String).join(' ')); };
  try {
    // A separate, non-pooled client (pg itself is not a direct dependency of api-server).
    const AdminClient = (pool as unknown as { Client: new (options: object) => {
      connect(): Promise<void>; query(text: string, values: unknown[]): Promise<unknown>; end(): Promise<void>;
    } }).Client;
    const admin = new AdminClient({ connectionString: process.env.DATABASE_URL });
    await admin.connect();
    try {
      await admin.query('SELECT pg_terminate_backend($1)', [rows[0].pid]);
    } finally {
      await admin.end();
    }
    for (let i = 0; i < 50 && idleErrors.length === 0; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  } finally {
    console.error = originalConsoleError;
    pool.off('error', observe);
  }
  assert.equal(idleErrors.length, 1, 'the idle client error was emitted (and handled)');
  assert.ok(logged.some((line) => line.includes('pg pool idle client error') && line.includes('57P01')));
  assert.ok(!logged.some((line) => line.includes(process.env.DATABASE_URL!)), 'never logs the connection string');
  assert.equal((await pool.query('SELECT 1 AS ok')).rows[0].ok, 1, 'the pool recovers with a fresh client');
});

type Listening = { base: string; close: () => Promise<void> };
async function listenOn(target: import('express').Express): Promise<Listening> {
  const server = target.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  return {
    base: `http://127.0.0.1:${address.port}`,
    close: async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) => server.close((e) => e ? reject(e) : resolve()));
    },
  };
}

test('app: security headers, no x-powered-by, JSON 404 and JSON 400 for malformed bodies', async () => {
  const { base, close } = await listenOn(app);
  try {
    const health = await fetch(`${base}/api/healthz`);
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('x-powered-by'), null);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');
    assert.match(health.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/);
    assert.equal(health.headers.get('access-control-allow-origin'), '*', 'CORS unchanged (owner decision)');

    const missing = await fetch(`${base}/api/does-not-exist`);
    assert.equal(missing.status, 404);
    assert.match(missing.headers.get('content-type') ?? '', /application\/json/);
    assert.deepEqual(await missing.json(), { error: 'Not found.' });

    const malformed = await fetch(`${base}/api/shop/quotes`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer synthetic' },
      body: '{"productId": ',
    });
    assert.equal(malformed.status, 400);
    assert.deepEqual(await malformed.json(), { error: 'Invalid request.' });

    const tooLarge = await fetch(`${base}/api/shop/quotes`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ padding: 'x'.repeat(200_000) }),
    });
    assert.equal(tooLarge.status, 413);
    assert.deepEqual(await tooLarge.json(), { error: 'Request body too large.' });
  } finally {
    await close();
  }
});

test('error handler: 500 responses and logs never contain SQL params, pg detail or stack', async () => {
  const logs: unknown[] = [];
  const stubLogger = { error: (obj: object, msg: string) => { logs.push({ obj, msg }); } };
  const secretHash = 'a'.repeat(64);
  const mini = express()
    .get('/boom', async () => {
      const cause = Object.assign(new Error('duplicate key value violates unique constraint "wallets_pkey"'), {
        code: '23505',
        detail: `Key (token_hash)=(${secretHash}) already exists.`,
      });
      const err = new Error(`Failed query: insert into "wallets" ("token_hash") values ($1)\nparams: ${secretHash}`);
      err.name = 'DrizzleQueryError';
      (err as Error & { cause?: unknown }).cause = cause;
      throw err;
    })
    .use(jsonNotFound)
    .use(createJsonErrorHandler(stubLogger));
  const { base, close } = await listenOn(mini);
  try {
    const response = await fetch(`${base}/boom`);
    assert.equal(response.status, 500);
    const text = await response.text();
    assert.deepEqual(JSON.parse(text), { error: 'Internal server error.' });
    assert.ok(!text.includes(secretHash) && !text.includes('insert into') && !text.includes(' at '));
  } finally {
    await close();
  }
  assert.equal(logs.length, 1);
  const serialized = JSON.stringify(logs);
  assert.ok(!serialized.includes(secretHash), 'SQL params / pg detail are not logged');
  assert.ok(serialized.includes('23505') && serialized.includes('DrizzleQueryError'), 'useful codes are logged');
  assert.equal(describeErrorForLog(new Error('first line\nparams: secret')).message, 'first line');
});

test('graceful shutdown: in-flight request finishes, then server closes, pool ends, exit(0)', async () => {
  let releaseSlow!: () => void;
  const slowGate = new Promise<void>((resolve) => { releaseSlow = resolve; });
  let slowStarted!: () => void;
  const slowStartedPromise = new Promise<void>((resolve) => { slowStarted = resolve; });
  const mini = express().get('/slow', async (_req, res) => {
    slowStarted();
    await slowGate;
    res.json({ done: true });
  });
  const server = mini.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  const order: string[] = [];
  let exited!: (code: number) => void;
  const exitCode = new Promise<number>((resolve) => { exited = resolve; });
  const shutdown = createShutdownHandler({
    server,
    pool: { end: async () => { order.push('pool.end'); } },
    logger: { info: () => {}, error: () => {} },
    exit: (code) => { order.push(`exit(${code})`); exited(code); },
    beforePoolEnd: () => order.push('beforePoolEnd'),
  });
  server.on('close', () => order.push('server.close'));

  const inFlight = fetch(`${base}/slow`).then((r) => r.json());
  await slowStartedPromise;
  shutdown('SIGTERM');
  shutdown('SIGTERM'); // repeated signal is ignored
  await assert.rejects(fetch(`${base}/slow`), 'no new connections after shutdown starts');
  assert.deepEqual(order, [], 'nothing is torn down while a request is in flight');
  releaseSlow();
  assert.deepEqual(await inFlight, { done: true });
  assert.equal(await exitCode, 0);
  assert.deepEqual(order, ['server.close', 'beforePoolEnd', 'pool.end', 'exit(0)']);
});

test('graceful shutdown: a stuck request cannot block exit beyond the timeout', async () => {
  const mini = express().get('/stuck', () => { /* never responds */ });
  const server = mini.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const stuck = fetch(`http://127.0.0.1:${address.port}/stuck`).catch(() => 'aborted');
  await new Promise((resolve) => setTimeout(resolve, 50));
  const codes: number[] = [];
  let exited!: () => void;
  const done = new Promise<void>((resolve) => { exited = resolve; });
  createShutdownHandler({
    server,
    pool: { end: async () => {} },
    logger: { info: () => {}, error: () => {} },
    exit: (code) => { codes.push(code); exited(); },
    timeoutMs: 100,
  })('SIGINT');
  await done;
  assert.equal(codes[0], 1);
  assert.equal(await stuck, 'aborted');
});

test('rate limiter unit: per-client buckets, Retry-After, window reset, fail-open, disable, env', async () => {
  let clock = 1_000_000;
  const limiter = createRateLimiter({ name: 'unit', max: 3, windowMs: 60_000, maxKeys: 2, now: () => clock });
  const mini = express().post('/x', limiter, (_req, res) => { res.json({ ok: true }); });
  const { base, close } = await listenOn(mini);
  const hit = (ip: string) => fetch(`${base}/x`, { method: 'POST', headers: { 'x-forwarded-for': `${ip}, 10.0.0.1` } });
  try {
    for (let i = 0; i < 3; i += 1) assert.equal((await hit('203.0.113.1')).status, 200);
    const limited = await hit('203.0.113.1');
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get('retry-after'), '60');
    assert.deepEqual(await limited.json(), { error: 'Too many requests. Please try again shortly.' });
    assert.equal((await hit('203.0.113.2')).status, 200, 'another client has its own bucket');
    assert.equal((await hit('203.0.113.3')).status, 200, 'key table full: fail open, never block');
    assert.equal(limiter.size(), 2);
    clock += 60_001;
    assert.equal((await hit('203.0.113.1')).status, 200, 'window reset');
    assert.equal((await hit('203.0.113.3')).status, 200, 'expired buckets are swept to make room');
  } finally {
    await close();
  }
  const disabled = createRateLimiter({ name: 'off', max: 0, windowMs: 60_000 });
  let passed = 0;
  for (let i = 0; i < 5; i += 1) disabled({ headers: {}, socket: {} } as never, {} as never, () => { passed += 1; });
  assert.equal(passed, 5, 'max=0 disables the limiter');
  assert.deepEqual(shopRateLimitConfig({}), {
    session: { max: 120, windowMs: 600_000 },
    quote: { max: 600, windowMs: 600_000 },
  });
  const custom = shopRateLimitConfig({ SHOP_RATE_LIMIT_SESSION_MAX: '5', SHOP_RATE_LIMIT_QUOTE_WINDOW_MS: 'junk' });
  assert.equal(custom.session.max, 5);
  assert.equal(custom.quote.windowMs, 600_000, 'invalid values fall back to safe defaults');
  assert.equal(clientKey({ headers: {}, socket: { remoteAddress: '198.51.100.7' } } as never), '198.51.100.7');
  assert.equal(clientKey({ headers: { 'x-forwarded-for': '198.51.100.9' }, socket: { remoteAddress: '10.0.0.1' } } as never, 'socket'), '10.0.0.1');
});

test('rate limiter wiring: session and quote endpoints limited, webhooks never limited', async () => {
  shopRateLimiters.session.reset();
  shopRateLimiters.quote.reset();
  const { base, close } = await listenOn(app);
  const createdUsers: string[] = [];
  const post = (path: string, ip: string, body: unknown = {}, token?: string) => fetch(`${base}/api/shop${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  try {
    const { max: sessionMax } = shopRateLimitConfig().session;
    for (let i = 0; i < sessionMax; i += 1) {
      const response = await post('/session', '192.0.2.10');
      assert.equal(response.status, 201);
      createdUsers.push((await response.json()).appUserId);
    }
    assert.equal((await post('/session', '192.0.2.10')).status, 429, 'session creation is limited per client');
    const other = await post('/session', '192.0.2.11');
    assert.equal(other.status, 201, 'other players are unaffected');
    createdUsers.push((await other.json()).appUserId);

    const { max: quoteMax } = shopRateLimitConfig().quote;
    const paths = ['/quotes', '/quotes/verify', '/quotes/cancel', '/quotes/reset-attempt', '/ads/nonce'];
    for (let i = 0; i < quoteMax; i += 1) {
      assert.equal((await post(paths[i % paths.length], '192.0.2.20', {}, 'synthetic-invalid')).status, 401);
    }
    for (const path of paths) {
      assert.equal((await post(path, '192.0.2.20', {}, 'synthetic-invalid')).status, 429, `${path} shares the quote limit`);
    }

    // Provider deliveries are never rate limited, even far above every limit.
    for (let i = 0; i < quoteMax + sessionMax + 10; i += 1) {
      const rc = await post(i % 2 ? '/webhook/revenuecat' : '/webhook/revenuecat/production', '192.0.2.20',
        { event: { type: 'TEST' } }, 'synthetic-wrong-secret');
      assert.equal(rc.status, 401);
    }
    for (let i = 0; i < quoteMax + 10; i += 1) {
      const ssv = await fetch(`${base}/api/shop/webhook/admob?ad_unit=x&user_id=y`, { headers: { 'x-forwarded-for': '192.0.2.20' } });
      assert.equal(ssv.status, 401, 'unsigned SSV is rejected without contacting Google, never 429');
    }
  } finally {
    await close();
    shopRateLimiters.session.reset();
    shopRateLimiters.quote.reset();
    await pool.query('DELETE FROM club_empire_shop_wallets WHERE app_user_id = ANY($1::text[])', [createdUsers]);
  }
});

test('AdMob key provider: cache, rate-limited forced refresh, stale fallback, de-duplication', async () => {
  let clock = 0;
  let fetches = 0;
  let fail = false;
  const provider = createAdMobKeyProvider(async () => {
    fetches += 1;
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (fail) throw new Error('synthetic key service outage');
    return new Map([[fetches, `pem-${fetches}`]]);
  }, { ttlMs: 3_600_000, refreshCooldownMs: 60_000, now: () => clock });

  const [a, b] = await Promise.all([provider(), provider()]);
  assert.equal(fetches, 1, 'concurrent loads share one fetch');
  assert.equal(a, b);
  await provider();
  assert.equal(fetches, 1, 'cached within TTL');
  assert.ok((await provider({ forceRefresh: true })).has(2), 'first forced refresh fetches rotated keys');
  assert.equal(fetches, 2);
  for (let i = 0; i < 20; i += 1) await provider({ forceRefresh: true });
  assert.equal(fetches, 2, 'unknown key_id floods cannot hammer Google');
  clock += 60_001;
  assert.ok((await provider({ forceRefresh: true })).has(3), 'forced refresh allowed again after cooldown');
  assert.equal(fetches, 3);
  clock += 60_001;
  assert.ok((await provider()).has(3), 'still cached within TTL');
  assert.equal(fetches, 3);
  fail = true;
  clock += 60_001;
  assert.ok((await provider({ forceRefresh: true })).has(3), 'failed refresh keeps previous keys');
  assert.equal(fetches, 4);
  await provider({ forceRefresh: true });
  assert.equal(fetches, 4, 'failed attempts also respect the cooldown');
  clock += 3_600_001;
  assert.ok((await provider()).has(3), 'failed scheduled refresh falls back to stale keys');

  const empty = createAdMobKeyProvider(async () => { throw new Error('down'); });
  await assert.rejects(empty(), /down/, 'no keys at all still fails (503 upstream)');
});

test('AdMob SSV: key rotation refetch and timestamp window', async () => {
  const oldPair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const newPair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const pem = (pair: typeof oldPair) => pair.publicKey.export({ type: 'spki', format: 'pem' }).toString();
  let fetches = 0;
  const provider = createAdMobKeyProvider(async () => {
    fetches += 1;
    return fetches === 1
      ? new Map([[111, pem(oldPair)]])
      : new Map([[111, pem(oldPair)], [222, pem(newPair)]]);
  });
  const now = new Date();
  const appUserId = `ce_hardening_${randomUUID()}`;
  await pool.query('INSERT INTO club_empire_shop_wallets (app_user_id, token_hash) VALUES ($1, $2)',
    [appUserId, randomBytes(32).toString('hex')]);
  const makeNonce = async () => {
    const nonce = randomBytes(32).toString('base64url');
    await pool.query(
      'INSERT INTO club_empire_shop_ad_nonces (nonce, app_user_id, expires_at, created_at) VALUES ($1, $2, $3, $4)',
      [nonce, appUserId, new Date(now.getTime() + 30 * 60_000), now],
    );
    return nonce;
  };
  const signed = (values: Record<string, string>, keyId: number, pair = newPair) => {
    const content = Object.entries(values)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');
    const signature = sign('sha256', Buffer.from(content), { key: pair.privateKey, dsaEncoding: 'der' })
      .toString('base64url');
    return `/ssv?${content}&signature=${signature}&key_id=${keyId}`;
  };
  const callback = (nonce: string, timestamp: string | null) => {
    const values: Record<string, string> = {
      ad_unit: 'ca-app-pub-9821583598062006/1942362858',
      ad_network: 'synthetic-test',
      custom_data: nonce,
      reward_amount: '20',
      reward_item: 'club_cash',
    };
    if (timestamp !== null) values.timestamp = timestamp;
    values.transaction_id = randomUUID();
    values.user_id = appUserId;
    return values;
  };
  const mini = express().get('/ssv', createAdMobSsvHandler(provider, () => new Date(now)));
  const { base, close } = await listenOn(mini);
  const get = async (path: string) => {
    const response = await fetch(base + path);
    return { status: response.status, body: await response.json() };
  };
  const consumed = async (nonce: string) =>
    (await pool.query('SELECT consumed_at FROM club_empire_shop_ad_nonces WHERE nonce = $1', [nonce])).rows[0].consumed_at !== null;
  try {
    // Old (cached) key verifies; slightly-future timestamp outside the skew is ignored (200, not 401).
    assert.deepEqual(
      await get(signed(callback(await makeNonce(), String(now.getTime() + ADMOB_SSV_MAX_FUTURE_SKEW_MS + 1)), 111, oldPair)),
      { status: 200, body: { received: true, ignored: true } },
    );
    assert.equal(fetches, 1);
    // From here on callbacks are signed with key 222, which Google "rotated in" after our cache was filled.

    const tooOld = await makeNonce();
    assert.deepEqual(
      await get(signed(callback(tooOld, String(now.getTime() - ADMOB_SSV_MAX_AGE_MS - 1_000)), 222)),
      { status: 200, body: { received: true, ignored: true } },
      'validly signed but stale callback is acknowledged without credit',
    );
    assert.equal(fetches, 2, 'unknown key_id triggered exactly one refetch');
    assert.equal(await consumed(tooOld), false, 'stale callback does not burn the nonce');

    const future = await makeNonce();
    assert.equal((await get(signed(callback(future, String(now.getTime() + ADMOB_SSV_MAX_FUTURE_SKEW_MS + 60_000)), 222))).body.ignored, true);
    assert.equal(await consumed(future), false);

    assert.equal((await get(signed(callback(await makeNonce(), null), 222))).status, 400, 'missing timestamp');
    assert.equal((await get(signed(callback(await makeNonce(), 'abc'), 222))).status, 400, 'non-numeric timestamp');

    const forged = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    assert.equal((await get(signed(callback(await makeNonce(), String(now.getTime())), 999, forged))).status, 401);
    assert.equal((await get(signed(callback(await makeNonce(), String(now.getTime())), 998, forged))).status, 401);
    assert.equal(fetches, 2, 'unknown key_ids within the cooldown do not refetch');

    // 50 minutes old, rotated key: accepted and credited exactly once.
    const fresh = await makeNonce();
    const accepted = await get(signed(callback(fresh, String(now.getTime() - 50 * 60_000)), 222));
    assert.deepEqual(accepted, { status: 200, body: { received: true, ignored: false } });
    assert.equal(await consumed(fresh), true);
    const claims = await pool.query('SELECT cash_amount FROM club_empire_shop_ad_claims WHERE app_user_id = $1', [appUserId]);
    assert.equal(claims.rows.length, 1);
    assert.equal(claims.rows[0].cash_amount, 20);
  } finally {
    await close();
    for (const table of ['club_empire_shop_ad_claims', 'club_empire_shop_ad_nonces', 'club_empire_shop_wallets']) {
      await pool.query(`DELETE FROM ${table} WHERE app_user_id = $1`, [appUserId]);
    }
  }
});

test('secret comparison: digest-based, empty never matches, identical-secret detection', () => {
  assert.equal(constantTimeTextEquals('synthetic-a', 'synthetic-a'), true);
  assert.equal(constantTimeTextEquals('synthetic-a', 'synthetic-ab'), false, 'different lengths compare safely');
  assert.equal(constantTimeTextEquals('', ''), false);
  assert.equal(constantTimeTextEquals('x', ''), false);
  assert.equal(revenueCatSecretsShareValue({}), false);
  assert.equal(revenueCatSecretsShareValue({ REVENUECAT_WEBHOOK_SECRET: 's1', REVENUECAT_PRODUCTION_WEBHOOK_SECRET: 's2' }), false);
  assert.equal(revenueCatSecretsShareValue({ REVENUECAT_WEBHOOK_SECRET: 's1', REVENUECAT_PRODUCTION_WEBHOOK_SECRET: 's1' }), true);
});

test('purgeExpiredAdNonces: deletes only nonces expired longer than the grace period', async () => {
  const appUserId = `ce_hardening_${randomUUID()}`;
  await pool.query('INSERT INTO club_empire_shop_wallets (app_user_id, token_hash) VALUES ($1, $2)',
    [appUserId, randomBytes(32).toString('hex')]);
  const longExpired = randomBytes(16).toString('hex');
  const recentlyExpired = randomBytes(16).toString('hex');
  try {
    // Dates far in the past so this can never touch any other fixture or real data.
    await pool.query(
      `INSERT INTO club_empire_shop_ad_nonces (nonce, app_user_id, expires_at) VALUES
       ($1, $3, '2001-01-01T00:00:00Z'), ($2, $3, '2001-06-01T12:00:00Z')`,
      [longExpired, recentlyExpired, appUserId],
    );
    const deleted = await purgeExpiredAdNonces(new Date('2001-06-02T00:00:00Z'));
    assert.ok(deleted >= 1);
    const remaining = await pool.query('SELECT nonce FROM club_empire_shop_ad_nonces WHERE app_user_id = $1', [appUserId]);
    assert.deepEqual(remaining.rows.map((row) => row.nonce), [recentlyExpired], 'within 24 h grace is kept');
  } finally {
    await pool.query('DELETE FROM club_empire_shop_ad_nonces WHERE app_user_id = $1', [appUserId]);
    await pool.query('DELETE FROM club_empire_shop_wallets WHERE app_user_id = $1', [appUserId]);
  }
});

test('RevenueCat events answered 503 are logged with a reason and no secrets', async () => {
  const originalSecret = process.env.REVENUECAT_WEBHOOK_SECRET;
  const originalWarn = logger.warn;
  const warnings: unknown[] = [];
  const secret = 'synthetic-hardening-secret-not-a-credential';
  process.env.REVENUECAT_WEBHOOK_SECRET = secret;
  (logger as unknown as { warn: (...args: unknown[]) => void }).warn = (...args: unknown[]) => { warnings.push(args); };
  // Without pino-http there is no req.log, so the handler falls back to the module logger.
  const { base, close } = await listenOn(express().use(express.json()).use('/api', shopRouter));
  try {
    const response = await fetch(`${base}/api/shop/webhook/revenuecat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` },
      body: JSON.stringify({
        event: {
          id: randomUUID(), transaction_id: randomUUID(), type: 'NON_RENEWING_PURCHASE',
          environment: 'SANDBOX', store: 'APP_STORE', app_id: 'app70ace5ecfe',
          app_user_id: `ce_missing_${randomUUID()}`, product_id: 'club_empire_cash_small_v1',
          purchased_at_ms: Date.now(),
        },
      }),
    });
    assert.equal(response.status, 503);
  } finally {
    await close();
    logger.warn = originalWarn;
    if (originalSecret === undefined) delete process.env.REVENUECAT_WEBHOOK_SECRET;
    else process.env.REVENUECAT_WEBHOOK_SECRET = originalSecret;
  }
  const serialized = JSON.stringify(warnings);
  assert.equal(warnings.length, 1);
  assert.ok(serialized.includes('wallet_missing') && serialized.includes('club_empire_cash_small_v1'));
  assert.ok(!serialized.includes(secret));
});

test('payments integrity: production-only crediting, refund cancel/clawback, replay safety, ad-free revocation', async () => {
  const saved = {
    sandbox: process.env.REVENUECAT_WEBHOOK_SECRET,
    production: process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET,
    gate: process.env.ENABLE_APPLE_PRODUCTION_PURCHASES,
  };
  const sandboxSecret = 'synthetic-integrity-sandbox-secret-not-a-credential';
  const productionSecret = 'synthetic-integrity-production-secret-not-a-credential';
  process.env.REVENUECAT_WEBHOOK_SECRET = sandboxSecret;
  process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = productionSecret;
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';
  shopRateLimiters.session.reset();
  shopRateLimiters.quote.reset();
  const originalInfo = logger.info;
  const originalWarn = logger.warn;
  const infos: unknown[] = [];
  const warnings: unknown[] = [];
  (logger as unknown as { info: (...args: unknown[]) => void }).info = (...args: unknown[]) => { infos.push(args); };
  (logger as unknown as { warn: (...args: unknown[]) => void }).warn = (...args: unknown[]) => { warnings.push(args); };
  const { base, close } = await listenOn(express().use(express.json()).use('/api', shopRouter));
  const users: string[] = [];
  const request = async (path: string, token?: string, body?: unknown) => {
    const response = await fetch(`${base}/api/shop${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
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
  const productId = 'club_empire_cash_major_v1';
  const lockQuote = async (token: string, product = productId) => {
    const quote = await request('/quotes', token, { productId: product, referenceRate: 4.45 });
    assert.ok([200, 201].includes(quote.status), JSON.stringify(quote));
    assert.equal((await request('/quotes/verify', token, { quoteId: quote.body.quoteId, productId: product })).status, 200);
    return quote.body as { quoteId: string; cashAmount: number };
  };
  let clock = Date.now() - 60_000;
  const purchaseEvent = (appUserId: string, overrides: Record<string, unknown> = {}) => {
    clock += 10;
    return {
      id: randomUUID(), transaction_id: randomUUID(), type: 'NON_RENEWING_PURCHASE',
      environment: 'PRODUCTION', store: 'APP_STORE', app_id: 'app70ace5ecfe',
      app_user_id: appUserId, product_id: productId, purchased_at_ms: Date.now(), event_timestamp_ms: clock,
      ...overrides,
    };
  };
  const refundOf = (event: Record<string, unknown>, type = 'CANCELLATION') => {
    clock += 10;
    return { ...event, id: randomUUID(), type, cancel_reason: 'CUSTOMER_SUPPORT', event_timestamp_ms: clock };
  };
  const production = (event: unknown) => request('/webhook/revenuecat/production', productionSecret, { event });
  const sandbox = (event: unknown) => request('/webhook/revenuecat', sandboxSecret, { event });
  try {
    const player = await makeSession();
    const other = await makeSession();
    assert.equal((await request('/status')).body.sandboxCreditsAccepted, false);

    // 1. Production enabled: sandbox / TestFlight / Test Store events never credit (200, ignored, logged).
    await lockQuote(player.token);
    const sandboxApple = purchaseEvent(player.appUserId, { environment: 'SANDBOX' });
    const sandboxTestStore = purchaseEvent(player.appUserId, {
      environment: 'SANDBOX', store: 'TEST_STORE', app_id: 'appd12e54454b',
    });
    for (const event of [sandboxApple, sandboxTestStore, sandboxApple]) {
      const response = await sandbox(event);
      assert.equal(response.status, 200, 'acknowledged so RevenueCat stops retrying');
      assert.equal(response.body.ignored, true);
    }
    assert.ok(JSON.stringify(infos).includes('sandbox_event_on_production_server'));
    assert.equal((await request('/credits', player.token)).body.credits.length, 0, 'sandbox purchases never credit in production');
    const sandboxRemoveAds = purchaseEvent(player.appUserId, {
      environment: 'SANDBOX', type: 'INITIAL_PURCHASE', product_id: 'dk.asstudio.footballclubinc.remove_ads',
    });
    assert.equal((await sandbox(sandboxRemoveAds)).body.ignored, true);
    // Fail closed: the flag alone keeps sandbox out even if the production secret is missing.
    delete process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET;
    assert.equal((await sandbox({ ...sandboxApple, id: randomUUID() })).body.ignored, true);
    process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = productionSecret;
    assert.equal((await request('/credits', player.token)).body.credits.length, 0);

    // 2. A real production purchase for the same locked quote is credited exactly once.
    const credited = purchaseEvent(player.appUserId);
    const deliveries = await Promise.all(Array.from({ length: 4 }, () => production(credited)));
    assert.equal(deliveries.filter((r) => r.status === 200 && r.body.ignored === false).length, 1);
    let credits = (await request('/credits', player.token)).body.credits;
    assert.equal(credits.length, 1);
    assert.equal(credits[0].transactionId, credited.transaction_id);

    // 3. Refund before the client claims it: cancelled server-side, quote released, no reversal.
    assert.equal((await production(refundOf(credited))).body.ignored, false);
    assert.equal((await request('/credits', player.token)).body.credits.length, 0);
    assert.equal((await request('/reversals', player.token)).body.reversals.length, 0, 'nothing to claw back');
    assert.equal((await request('/quotes/pending', player.token)).body.quotes.length, 0, 'refunded quote no longer pending');
    assert.equal((await request('/quotes', player.token, { productId, referenceRate: 4.45 })).status, 201,
      'a refund before claim does not block the next purchase of the pack');

    // 4. Refund after claim: exactly one reversal with the credited amount; replays are idempotent.
    const claimedQuote = (await request('/quotes', player.token, { productId, referenceRate: 4.45 })).body;
    await request('/quotes/verify', player.token, { quoteId: claimedQuote.quoteId, productId });
    const claimed = purchaseEvent(player.appUserId);
    assert.equal((await production(claimed)).body.ignored, false);
    await request('/credits/ack', player.token, { transactionIds: [claimed.transaction_id] });
    assert.equal((await request('/credits', player.token)).body.credits.length, 0);
    assert.equal((await request('/reversals', player.token)).body.reversals.length, 0);
    const refund = refundOf(claimed);
    const refundDeliveries = await Promise.all(Array.from({ length: 5 }, () => production(refund)));
    assert.ok(refundDeliveries.every((r) => r.status === 200));
    assert.equal(refundDeliveries.filter((r) => r.body.ignored === false).length, 1, 'replayed refund webhooks record once');
    assert.equal((await production(refundOf(claimed))).status, 200, 'a second refund event id is harmless');
    let reversals = (await request('/reversals', player.token)).body;
    assert.equal(reversals.reversals.length, 1);
    assert.equal(reversals.reversals[0].transactionId, claimed.transaction_id);
    assert.equal(reversals.reversals[0].cashAmount, claimedQuote.cashAmount);
    assert.equal(reversals.reversals[0].productId, productId);
    assert.match(reversals.reversals[0].reversalId, /^refund_[0-9a-f]{40}$/);
    assert.equal(reversals.adFreeRevoked, false);
    const reversalId = reversals.reversals[0].reversalId;
    assert.equal((await request('/reversals', other.token)).body.reversals.length, 0, 'reversals are per wallet');
    assert.equal((await request('/reversals/ack', other.token, { reversalIds: [reversalId] })).body.acknowledged, 0);
    assert.equal((await request('/reversals/ack', player.token, { reversalIds: ['not-a-reversal'] })).status, 400);
    assert.equal((await request('/reversals', player.token)).body.reversals.length, 1, 'other wallet cannot acknowledge');
    assert.equal((await request('/reversals/ack', player.token, { reversalIds: [reversalId] })).body.acknowledged, 1);
    assert.equal((await request('/reversals/ack', player.token, { reversalIds: [reversalId] })).body.acknowledged, 0);
    assert.equal((await request('/reversals', player.token)).body.reversals.length, 0);
    assert.equal((await production(refund)).body.ignored, true, 'replay after clawback is ignored');
    assert.equal((await production(refundOf(claimed))).status, 200);
    assert.equal((await request('/reversals', player.token)).body.reversals.length, 0, 'a clawback is issued only once');
    // A refund reversed after the clawback is logged for support, never auto re-credited.
    assert.equal((await production(refundOf(claimed, 'REFUND_REVERSED'))).status, 200);
    assert.ok(JSON.stringify(warnings).includes('refund_reversed_after_clawback'));
    assert.equal((await request('/credits', player.token)).body.credits.length, 0);
    assert.equal((await request('/reversals', player.token)).body.reversals.length, 0);

    // 5. Race: credit fetched and saved by the client, refund lands before the ack.
    const raceQuote = await lockQuote(player.token, 'club_empire_cash_small_v1');
    const raced = purchaseEvent(player.appUserId, { product_id: 'club_empire_cash_small_v1' });
    assert.equal((await production(raced)).body.ignored, false);
    credits = (await request('/credits', player.token)).body.credits;
    assert.equal(credits.length, 1);
    assert.equal((await production(refundOf(raced))).status, 200);
    await request('/credits/ack', player.token, { transactionIds: [raced.transaction_id] });
    reversals = (await request('/reversals', player.token)).body;
    assert.equal(reversals.reversals.length, 1, 'a credit acknowledged after its refund is clawed back');
    assert.equal(reversals.reversals[0].cashAmount, raceQuote.cashAmount);
    // Refund reversed before the client applied the clawback: the pending reversal disappears.
    assert.equal((await production(refundOf(raced, 'REFUND_REVERSED'))).status, 200);
    assert.equal((await request('/reversals', player.token)).body.reversals.length, 0);

    // 6. Remove Ads refund revokes ad-free (direct bonus and client revocation signal).
    const adFreePlayer = await makeSession();
    const removeAds = purchaseEvent(adFreePlayer.appUserId, { product_id: 'dk.asstudio.footballclubinc.remove_ads' });
    assert.equal((await production(removeAds)).body.ignored, true, 'Remove Ads never grants cash');
    assert.equal((await request('/ads/status', adFreePlayer.token)).body.adFreeEntitled, true,
      'a NON_RENEWING_PURCHASE of Remove Ads is a verified entitlement');
    assert.equal((await request('/reversals', adFreePlayer.token)).body.adFreeRevoked, false);
    const adFreeRefund = refundOf(removeAds);
    assert.equal((await production(adFreeRefund)).status, 200);
    assert.equal((await production(adFreeRefund)).status, 200, 'replayed ad-free refund is harmless');
    assert.equal((await request('/ads/status', adFreePlayer.token)).body.adFreeEntitled, false);
    assert.equal((await request('/ads/ad-free-claim', adFreePlayer.token, {})).status, 403);
    const revoked = (await request('/reversals', adFreePlayer.token)).body;
    assert.equal(revoked.adFreeRevoked, true);
    assert.equal(revoked.reversals.length, 0, 'ad-free revocation removes no cash');
    assert.equal((await request('/credits', adFreePlayer.token)).body.credits.length, 0);

    // 7. Production disabled (TestFlight test server): sandbox behaviour unchanged.
    process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'false';
    assert.equal((await request('/status')).body.sandboxCreditsAccepted, true);
    const testFlightPlayer = await makeSession();
    await lockQuote(testFlightPlayer.token);
    const testFlight = purchaseEvent(testFlightPlayer.appUserId, { environment: 'SANDBOX' });
    assert.equal((await sandbox(testFlight)).body.ignored, false);
    assert.equal((await request('/credits', testFlightPlayer.token)).body.credits.length, 1);
  } finally {
    await close();
    logger.info = originalInfo;
    logger.warn = originalWarn;
    shopRateLimiters.session.reset();
    shopRateLimiters.quote.reset();
    for (const table of [
      'club_empire_shop_ad_claims',
      'club_empire_shop_ad_nonces',
      'club_empire_shop_webhook_events',
      'club_empire_shop_transactions',
      'club_empire_shop_quotes',
      'club_empire_shop_wallets',
    ]) {
      await pool.query(`DELETE FROM ${table} WHERE app_user_id = ANY($1::text[])`, [users]);
    }
    for (const [key, value] of [
      ['REVENUECAT_WEBHOOK_SECRET', saved.sandbox],
      ['REVENUECAT_PRODUCTION_WEBHOOK_SECRET', saved.production],
      ['ENABLE_APPLE_PRODUCTION_PURCHASES', saved.gate],
    ] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
