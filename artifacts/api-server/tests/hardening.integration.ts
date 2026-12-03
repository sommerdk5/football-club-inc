import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';
import { pool } from '@workspace/db';
import app from '../src/app';
import { createShutdownHandler } from '../src/lib/shutdown';
import { clientKey, createRateLimiter, shopRateLimitConfig } from '../src/middlewares/rate-limit';
import { shopRateLimiters } from '../src/routes/shop';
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
