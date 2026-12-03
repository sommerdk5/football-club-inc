#!/usr/bin/env node
// Owner-only switch 3 of 5 for live (Apple production) purchases.
// See artifacts/club-empire/docs/payments-app-review-and-activation.md §3 and
// CLAUDE_REVIEW/testflight/14-ejer-vejledning.md. The API never writes this
// record; only this script (or the equivalent SQL in the docs) does.
//
//   DATABASE_URL=... node scripts/shop-activation.mjs status   --database <name>
//   DATABASE_URL=... node scripts/shop-activation.mjs activate --database <name> \
//       --min-version 1.2.0 --by <owner> --confirm ACTIVATE-LIVE-PURCHASES
//   DATABASE_URL=... node scripts/shop-activation.mjs deactivate --database <name> --by <owner>
//
// --database must equal current_database(), so the command cannot hit the
// wrong database by accident. Activation is refused until RevenueCat's
// Production webhook has delivered an authenticated TEST event (webhook health).
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { Client } = createRequire(join(here, '../../../lib/db/package.json'))('pg');

const [command, ...rest] = process.argv.slice(2);
const option = (name) => {
  const index = rest.indexOf(`--${name}`);
  return index >= 0 ? rest[index + 1] : undefined;
};
const fail = (message) => { console.error(`REFUSED: ${message}`); process.exit(2); };

if (!['status', 'activate', 'deactivate'].includes(command)) fail('command must be status, activate or deactivate');
if (!process.env.DATABASE_URL) fail('DATABASE_URL is not set');
const database = option('database');
if (!database) fail('--database <name> is required (must equal the connected database)');

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const current = (await client.query('SELECT current_database() AS name')).rows[0].name;
  if (current !== database) fail(`connected to "${current}", not "${database}"`);
  const read = async () => ({
    activation: (await client.query(
      `SELECT min_app_version, activated_at, activated_by, revoked_at, revoked_by
       FROM club_empire_shop_activation WHERE environment = 'PRODUCTION'`)).rows[0] ?? null,
    health: (await client.query(
      `SELECT last_test_at, last_event_at FROM club_empire_shop_webhook_health WHERE environment = 'PRODUCTION'`,
    )).rows[0] ?? null,
  });

  if (command === 'activate') {
    const minVersion = option('min-version');
    const by = option('by');
    if (option('confirm') !== 'ACTIVATE-LIVE-PURCHASES') fail('--confirm ACTIVATE-LIVE-PURCHASES is required');
    if (!minVersion || !/^\d{1,4}(\.\d{1,4}){0,3}$/.test(minVersion)) fail('--min-version like 1.2.0 is required');
    if (!by || by.length > 120) fail('--by <owner> is required');
    const { health } = await read();
    if (!health?.last_test_at && !health?.last_event_at) {
      fail('no authenticated RevenueCat Production webhook TEST event has reached this server yet');
    }
    await client.query(
      `INSERT INTO club_empire_shop_activation (environment, min_app_version, activated_at, activated_by)
       VALUES ('PRODUCTION', $1, now(), $2)
       ON CONFLICT (environment) DO UPDATE SET min_app_version = EXCLUDED.min_app_version,
         activated_at = EXCLUDED.activated_at, activated_by = EXCLUDED.activated_by,
         revoked_at = NULL, revoked_by = NULL`,
      [minVersion, by],
    );
  } else if (command === 'deactivate') {
    const by = option('by');
    if (!by || by.length > 120) fail('--by <owner> is required');
    await client.query(
      `UPDATE club_empire_shop_activation SET revoked_at = now(), revoked_by = $1
       WHERE environment = 'PRODUCTION' AND revoked_at IS NULL`,
      [by],
    );
  }
  const state = await read();
  const active = !!state.activation && !state.activation.revoked_at;
  console.log(JSON.stringify({
    database: current,
    activationRecord: active ? 'ACTIVE' : state.activation ? 'REVOKED' : 'NONE',
    activation: state.activation,
    productionWebhookHealth: state.health,
    reminder: 'Live purchases also need ENABLE_APPLE_PRODUCTION_PURCHASES=true and REVENUECAT_PRODUCTION_WEBHOOK_SECRET on the API. Check GET /api/shop/status with the app version header.',
  }, null, 2));
} finally {
  await client.end();
}
