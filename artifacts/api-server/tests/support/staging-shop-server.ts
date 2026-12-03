import express from 'express';
import { pool } from '@workspace/db';
import shopRouter from '../../src/routes/shop';

// Child process for shopSessionDomains.integration.ts: the real shop router on a
// SECOND isolated database ("staging"). Started with DATABASE_URL pointing at a
// throw-away database created by tests/run-shop-tests.mjs. Synthetic data only.
async function main() {
  const identity = await pool.query('SELECT current_database() AS name');
  const name = String(identity.rows[0]?.name ?? '');
  if (!/^heliumdb_staging_[0-9a-f]{8}$/.test(name)) {
    await pool.end();
    console.error('Refusing to serve outside a throw-away heliumdb_staging_* database.');
    process.exit(1);
  }

  const server = express().use(express.json()).use('/api', shopRouter).listen(0, '127.0.0.1', () => {
    const address = server.address();
    if (!address || typeof address === 'string') process.exit(1);
    process.stdout.write(`${JSON.stringify({ port: address.port })}\n`);
  });

  const stop = () => {
    server.closeAllConnections();
    server.close(() => { void pool.end().finally(() => process.exit(0)); });
  };
  process.on('SIGTERM', stop);
  process.on('disconnect', stop);
}

void main();
