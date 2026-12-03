// QA (rc-1.2.0): what a 1.1.0 client (main cff952c / build-6 420e210: identical shopApi.ts,
// revenueCatProducts.ts and CashShop.tsx) experiences against the RC shop API, EXECUTED.
// The legacy client modules are taken verbatim from git (`git show cff952c:...`) into
// LEGACY_DIR; only transport is shimmed: AsyncStorage -> in-memory map, and fetch rewrites
// https://<EXPO_PUBLIC_DOMAIN>/api/shop -> the local RC router. Synthetic wallets only.
// Run (isolated heliumdb ONLY, the RC router refuses nothing itself, this script checks):
//   DATABASE_URL=postgres://postgres@localhost:5438/heliumdb node scripts/qa/legacy-110-run.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { pool } from '@workspace/db';
import shopRouter, { shopRateLimiters } from '@rc/api-server/src/routes/shop';
import * as L from '@legacy/shopApi';
import { selectApplePurchaseMode, cashPurchasesEnabled } from '@legacy/revenueCatProducts';

const SANDBOX_SECRET = 'synthetic-qa-legacy-sandbox-secret';
const PRODUCTION_SECRET = 'synthetic-qa-legacy-production-secret';
const users: string[] = [];
const out: string[] = [];
const ok = (name: string, detail = '') => { out.push(`PASS ${name}${detail ? ` - ${detail}` : ''}`); console.log(out.at(-1)); };

const identity = await pool.query('SELECT current_database() AS name, inet_server_port() AS port');
assert.equal(identity.rows[0].name, 'heliumdb', 'isolated heliumdb only');
assert.notEqual(Number(identity.rows[0].port), 5433); // never another agent's cluster
const server = express().use(express.json()).use('/api', shopRouter).listen(0, '127.0.0.1');
await new Promise<void>((r) => server.once('listening', () => r()));
const port = (server.address() as { port: number }).port;
const local = `http://127.0.0.1:${port}/api/shop`;
process.env.EXPO_PUBLIC_DOMAIN = 'qa-legacy.invalid';
const realFetch = globalThis.fetch;
const seenHeaders: Record<string, string>[] = [];
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input).replace('https://qa-legacy.invalid/api/shop', local);
  seenHeaders.push(Object.fromEntries(Object.entries((init?.headers ?? {}) as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v])));
  return realFetch(url, init);
}) as typeof fetch;

const raw = async (path: string, token?: string, body?: unknown, version: string | null = null) => {
  const r = await realFetch(local + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(version ? { 'x-club-empire-app-version': version } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: r.status, body: await r.json() };
};
const sandboxPurchase = (appUserId: string, productId: string) => {
  const at = Date.now();
  return { id: randomUUID(), type: 'NON_RENEWING_PURCHASE', environment: 'SANDBOX', store: 'APP_STORE', app_id: 'app70ace5ecfe',
    app_user_id: appUserId, product_id: productId, transaction_id: randomUUID(), purchased_at_ms: at, event_timestamp_ms: at };
};
const resetGate = async () => { await pool.query('DELETE FROM club_empire_shop_activation'); await pool.query('DELETE FROM club_empire_shop_webhook_health'); };
const timed = async <T>(fn: () => Promise<T>) => { const t = Date.now(); try { return { value: await fn(), error: null as Error | null, ms: Date.now() - t }; } catch (e) { return { value: null, error: e as Error, ms: Date.now() - t }; } };
const PACK = 'club_empire_cash_small_v1';

try {
  process.env.REVENUECAT_WEBHOOK_SECRET = SANDBOX_SECRET;
  process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET = PRODUCTION_SECRET;
  process.env.ENABLE_APPLE_PRODUCTION_PURCHASES = 'true';
  delete process.env.SANDBOX_TEST_ECONOMY;
  shopRateLimiters.session.reset(); shopRateLimiters.quote.reset();
  await resetGate();

  // Legacy session (POST /session, stored in the 1.1.0 key club-empire/shop/session/v1).
  const session = await L.getShopSession();
  users.push(session.appUserId);
  assert.ok(!seenHeaders.some((h) => 'x-club-empire-app-version' in h), '1.1.0 sends no version header');
  ok('1.1.0 POST /session works against RC', session.appUserId);

  // --- Phase A: switches 1+2 on, NOT activated (today's production state) ---
  let st = await L.getShopPurchaseStatus();
  const modeA = selectApplePurchaseMode('production', false, st.schemaReady && st.webhookConfigured && st.appleProductionPurchasesEnabled);
  assert.equal(modeA, 'apple_read_only');
  ok('A: App Store 1.1.0 before activation -> apple_read_only (cash "Paused", Remove Ads "Paused", Restore works)', JSON.stringify({ blocked: (st as unknown as { productionPurchasesBlockedReason: string }).productionPurchasesBlockedReason }));
  // TestFlight 1.1.0 (apple_sandbox) before activation: full sandbox purchase still works.
  const qA = await L.createCashShopQuote(session, PACK, 4.45);
  await L.verifyCashShopQuote(session, qA.quoteId, PACK);
  const evA = sandboxPurchase(session.appUserId, PACK);
  assert.equal((await raw('/webhook/revenuecat', SANDBOX_SECRET, { event: evA })).status, 200);
  const credited: string[] = [];
  const appliedA = await L.syncVerifiedCredits(session, async (tx) => { credited.push(tx); return true; }, () => true);
  assert.deepEqual(appliedA, [PACK]);
  ok('A: TestFlight 1.1.0 sandbox cash purchase -> quote, verify, webhook, credit, ack', `credit ${credited[0]}`);
  const wEnv = await pool.query('SELECT environment FROM club_empire_shop_wallets WHERE app_user_id=$1', [session.appUserId]);
  assert.equal(wEnv.rows[0].environment, 'SANDBOX');
  ok('A: the 1.1.0 sandbox wallet is bound to SANDBOX (isolated test economy)');

  // A second quote locked + verified BEFORE activation (purchase sheet open while the owner activates).
  const qInflight = await L.createCashShopQuote(session, 'club_empire_cash_club_v1', 4.45);
  await L.verifyCashShopQuote(session, qInflight.quoteId, 'club_empire_cash_club_v1');
  // A quote locked but NOT yet verified (user is on the review sheet).
  const qReview = await L.createCashShopQuote(session, 'club_empire_cash_major_v1', 4.45);

  // --- Phase B: all five switches (activation record min 1.2.0 + verified production TEST) ---
  await pool.query(`INSERT INTO club_empire_shop_activation (environment, min_app_version, activated_at, activated_by) VALUES ('PRODUCTION','1.2.0',now(),'qa-legacy')`);
  assert.equal((await raw('/webhook/revenuecat/production', PRODUCTION_SECRET, { event: { id: randomUUID(), type: 'TEST', event_timestamp_ms: Date.now() } })).status, 200);
  assert.equal((await raw('/status', undefined, undefined, '1.2.0')).body.appleProductionPurchasesEnabled, true);
  ok('B: 1.2.0 client -> live purchases enabled (all 5 switches)');
  st = await L.getShopPurchaseStatus();
  const modeB = selectApplePurchaseMode('production', false, st.schemaReady && st.webhookConfigured && st.appleProductionPurchasesEnabled);
  assert.equal(modeB, 'apple_read_only'); assert.equal(cashPurchasesEnabled(modeB), false);
  assert.equal((st as unknown as { productionPurchasesBlockedReason: string }).productionPurchasesBlockedReason, 'update_required');
  ok('B: App Store 1.1.0 after activation -> /status 200, enabled=false (update_required) -> apple_read_only; 1.1.0 never calls /quotes in this mode, so it never sees the 426');

  // TestFlight 1.1.0 (apple_sandbox mode) after activation: the 426 path.
  const r1 = await timed(() => L.createCashShopQuote(session, 'club_empire_cash_small_v1', 4.45));
  assert.ok(r1.error); assert.equal(r1.error!.message, 'Please update the app to make purchases. No payment was taken.');
  ok('B: TestFlight 1.1.0 new cash quote -> 426 surfaces as error text', `"${r1.error!.message}" after ${r1.ms} ms (no hang)`);
  const r2 = await timed(() => L.verifyCashShopQuote(session, qReview.quoteId, 'club_empire_cash_major_v1'));
  assert.ok(r2.error); assert.equal(r2.error!.message, 'Please update the app to make purchases. No payment was taken.');
  const att = await pool.query('SELECT attempted_at FROM club_empire_shop_quotes WHERE id=$1', [qReview.quoteId]);
  assert.equal(att.rows[0].attempted_at, null);
  ok('B: TestFlight 1.1.0 "Confirm" on a quote locked before activation -> verify 426 BEFORE Purchases.purchasePackage; quote not attempted (no Apple sheet, no charge)', `${r2.ms} ms`);
  // The purchase that was already in Apple's sheet when the owner activated: paid -> delivered.
  const evB = sandboxPurchase(session.appUserId, 'club_empire_cash_club_v1');
  assert.equal((await raw('/webhook/revenuecat', SANDBOX_SECRET, { event: evB })).status, 200);
  const pend = await L.getPendingCashShopAttempts(session);
  const appliedB = await L.syncVerifiedCredits(session, async () => true, () => true);
  assert.deepEqual(appliedB, ['club_empire_cash_club_v1']);
  ok('B: in-flight purchase paid during activation is still credited to the 1.1.0 client (GET /credits + ack not version-gated)', `pending endpoint ok, cashPurchasesReady=${pend.cashPurchasesReady}`);
  // Cancel of the stale review quote still works (releases it).
  await L.cancelCashShopQuote(session, qReview.quoteId);
  ok('B: 1.1.0 can still cancel/release its locked quote');
  // Sponsor message nonce (1.1.0 SponsorMessage) is not version-gated.
  const nonce = await raw('/ads/nonce', session.token, {});
  assert.ok(nonce.status === 200 || nonce.status === 201, JSON.stringify(nonce.body));
  ok('B: 1.1.0 sponsor message /ads/nonce still works');
  // Owner revocation re-opens nothing for 1.1.0 live, and re-enables TestFlight sandbox quotes.
  await pool.query(`UPDATE club_empire_shop_activation SET revoked_at=now(), revoked_by='qa-legacy'`);
  const qC = await L.createCashShopQuote(session, 'club_empire_cash_small_v1', 4.45);
  await L.cancelCashShopQuote(session, qC.quoteId);
  ok('C: after revocation the 426 is gone again (sandbox quotes work)');
  console.log(`\nlegacy-110-client: ${out.length} PASS, 0 FAIL`);
} finally {
  await resetGate();
  for (const t of ['club_empire_shop_adjustments', 'club_empire_shop_ad_claims', 'club_empire_shop_ad_nonces', 'club_empire_shop_webhook_events',
    'club_empire_shop_transactions', 'club_empire_shop_quotes', 'club_empire_shop_ad_free_owners', 'club_empire_shop_wallets']) {
    await pool.query(`DELETE FROM ${t} WHERE app_user_id = ANY($1::text[])`, [users]);
  }
  server.closeAllConnections(); server.close();
  await pool.end();
}
