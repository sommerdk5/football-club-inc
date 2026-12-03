import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';
import { pool } from '@workspace/db';
import app from '../src/app';
import { createShutdownHandler } from '../src/lib/shutdown';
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
