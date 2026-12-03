#!/usr/bin/env node
// QA (rc-1.2.0): migrations 0001 + 0002 on a database that starts from MAIN's (cff952c) schema
// with synthetic rows, then up -> down -> up -> up (idempotency). Compares the schema signature
// with (a) a drizzle push of main's schema and (b) a drizzle push of the RC schema.
//   node scripts/qa/migrations-rc.mjs <admin-url> <db-with-main-schema> <db-with-rc-schema> <db-with-main-schema-clean>
// ISOLATED TEST SERVER ONLY. Refuses anything that is not localhost.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const dbDir = join(root, 'lib/db');
const { Client } = createRequire(join(dbDir, 'package.json'))('pg');
const [admin, work, target, mainClean] = process.argv.slice(2);
const host = new URL(admin).hostname;
if (!['localhost', '127.0.0.1'].includes(host)) { console.error('refusing non-local DB'); process.exit(2); }
const urlFor = (n) => { const u = new URL(admin); u.pathname = `/${n}`; return u.toString(); };
const q = async (db, sql, params) => { const c = new Client({ connectionString: urlFor(db) }); await c.connect(); try { return await c.query(sql, params); } finally { await c.end(); } };
const mig = (f) => readFileSync(join(dbDir, 'migrations', f), 'utf8');
const UP = ['0001_shop_refund_adjustments.up.sql', '0002_wallet_environment_ownership_activation.up.sql'];
const DOWN = ['0002_wallet_environment_ownership_activation.down.sql', '0001_shop_refund_adjustments.down.sql'];
const sig = async (db) => {
  const columns = await q(db, `SELECT table_name, column_name, data_type, character_maximum_length, is_nullable, column_default
    FROM information_schema.columns WHERE table_schema='public' ORDER BY 1,2`);
  const indexes = await q(db, `SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname='public' ORDER BY 1,2`);
  const cons = await q(db, `SELECT conrelid::regclass::text t, contype, pg_get_constraintdef(oid) d FROM pg_constraint
    WHERE connamespace='public'::regnamespace ORDER BY 1,2,3`);
  return JSON.stringify({ c: columns.rows, i: indexes.rows, k: cons.rows });
};
const data = async (db) => {
  const out = {};
  for (const t of ['club_empire_shop_wallets', 'club_empire_shop_webhook_events', 'club_empire_shop_transactions', 'club_empire_shop_ad_claims']) {
    const cols = (await q(db, `SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1
      AND column_name NOT IN ('environment','purchaser_key') ORDER BY 1`, [t])).rows.map(r => r.column_name);
    out[t] = JSON.stringify((await q(db, `SELECT ${cols.join(',')} FROM ${t} ORDER BY ${cols.join(',')}`)).rows);
  }
  return out;
};
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`); };

// Synthetic rows on main's schema (no real users; ids prefixed qa-).
const RA = 'dk.asstudio.footballclubinc.remove_ads';
await q(work, `INSERT INTO club_empire_shop_wallets (app_user_id, token_hash) VALUES
  ('qa-prod','${'a'.repeat(64)}'), ('qa-sandbox','${'b'.repeat(64)}'), ('qa-none','${'c'.repeat(64)}'), ('qa-mixed','${'d'.repeat(64)}')`);
const ev = (id, tx, user, product, type, env, at) =>
  `('${id}','${tx}','${user}','${product}','${type}','${env}','APP_STORE','qa-app','${at}')`;
await q(work, `INSERT INTO club_empire_shop_webhook_events (event_id, transaction_id, app_user_id, product_id, event_type, environment, store, app_id, occurred_at) VALUES
  ${ev('qa-e1', 'qa-t1', 'qa-prod', 'club_empire_cash_small', 'NON_RENEWING_PURCHASE', 'PRODUCTION', '2026-11-01T10:00:00Z')},
  ${ev('qa-e2', 'qa-t2', 'qa-sandbox', RA, 'NON_RENEWING_PURCHASE', 'SANDBOX', '2026-11-02T10:00:00Z')},
  ${ev('qa-e3', 'qa-t3', 'qa-mixed', 'club_empire_cash_small', 'NON_RENEWING_PURCHASE', 'SANDBOX', '2026-11-03T10:00:00Z')},
  ${ev('qa-e4', 'qa-t4', 'qa-mixed', RA, 'NON_RENEWING_PURCHASE', 'PRODUCTION', '2026-11-04T10:00:00Z')}`);
await q(work, `INSERT INTO club_empire_shop_ad_claims (transaction_id, app_user_id, cash_amount, reward_day) VALUES ('qa-ad1','qa-prod',10,'2026-11-01')`);

const sMain = await sig(mainClean), sRc = await sig(target);
check('start: work DB has main schema', (await sig(work)) === sMain);
const d0 = await data(work);

const up = async () => { for (const f of UP) await q(work, mig(f)); };
const down = async () => { for (const f of DOWN) await q(work, mig(f)); };
const backfill = async () => ({
  env: (await q(work, `SELECT app_user_id, environment FROM club_empire_shop_wallets ORDER BY 1`)).rows,
  owners: (await q(work, `SELECT purchaser_key, app_user_id, environment FROM club_empire_shop_ad_free_owners ORDER BY 1`)).rows,
});

await up();
check('up #1: schema == drizzle push of RC schema', (await sig(work)) === sRc);
const b1 = await backfill();
console.log('backfill after up #1:', JSON.stringify(b1));
const envOf = Object.fromEntries(b1.env.map(r => [r.app_user_id, r.environment]));
check('backfill: wallet environments', envOf['qa-prod'] === 'PRODUCTION' && envOf['qa-sandbox'] === 'SANDBOX'
  && envOf['qa-mixed'] === 'PRODUCTION' && envOf['qa-none'] === null, JSON.stringify(envOf));
check('backfill: Remove Ads owners (one per purchaser_key)', b1.owners.length === 2
  && b1.owners.some(o => o.purchaser_key === 'SANDBOX:qa-t2') && b1.owners.some(o => o.purchaser_key === 'PRODUCTION:qa-t4'));
check('up #1: pre-existing rows unchanged', JSON.stringify(await data(work)) === JSON.stringify(d0));

await down();
check('down: schema == main schema', (await sig(work)) === sMain);
check('down: pre-existing rows unchanged', JSON.stringify(await data(work)) === JSON.stringify(d0));

await up();
check('up #2 (after down): schema == RC schema', (await sig(work)) === sRc);
check('up #2: backfill identical', JSON.stringify(await backfill()) === JSON.stringify(b1));
await up();
check('up #3 (repeat, idempotent): schema == RC schema', (await sig(work)) === sRc);
check('up #3: backfill identical, rows unchanged', JSON.stringify(await backfill()) === JSON.stringify(b1)
  && JSON.stringify(await data(work)) === JSON.stringify(d0));
await down(); await down();
check('down twice (idempotent): schema == main schema', (await sig(work)) === sMain);
await up();
check('final up: schema == RC schema', (await sig(work)) === sRc);

const failed = results.filter(r => !r.ok).length;
console.log(`\nmigrations-rc: ${results.length - failed}/${results.length} PASS`);
process.exit(failed ? 1 : 0);
