import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '@workspace/db';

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
