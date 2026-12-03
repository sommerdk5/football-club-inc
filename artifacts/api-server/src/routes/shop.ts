import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
  verify as verifySignature,
} from 'node:crypto';
import { and, desc, eq, gt, gte, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm';
import { Router, type IRouter, type Request, type Response } from 'express';
import {
  TEST_AD_CREDIT_ID,
  TEST_AD_REWARD_CASH,
  calculateCashShopReward,
  findCashShopPack,
} from '@workspace/api-zod';
import {
  clubEmpireShopActivation,
  clubEmpireShopAdClaims,
  clubEmpireShopAdFreeOwners,
  clubEmpireShopAdjustments,
  clubEmpireShopAdNonces,
  clubEmpireShopOwnershipTransfers,
  clubEmpireShopQuotes,
  clubEmpireShopTransactions,
  clubEmpireShopWallets,
  clubEmpireShopWebhookEvents,
  clubEmpireShopWebhookHealth,
  clubEmpireShopWebhookSecrets,
  db,
} from '@workspace/db';
import { logger } from '../lib/logger';
import { createRateLimiter, shopRateLimitConfig } from '../middlewares/rate-limit';

const router: IRouter = Router();
// Generous per-client abuse brakes on the endpoints that create rows. The
// RevenueCat and AdMob SSV webhooks are deliberately NOT rate limited.
const rateLimitConfig = shopRateLimitConfig();
export const shopRateLimiters = {
  session: createRateLimiter({ name: 'shop-session', ...rateLimitConfig.session }),
  quote: createRateLimiter({ name: 'shop-quote', ...rateLimitConfig.quote }),
};
const AD_REWARD_NONCE_TTL_MS = 30 * 60 * 1000;
const REVENUECAT_APPLE_APP_ID = 'app70ace5ecfe';
const REVENUECAT_TEST_STORE_APP_ID = 'appd12e54454b';
const APPLE_AD_FREE_PRODUCT_ID = 'dk.asstudio.footballclubinc.remove_ads';
const TEST_AD_FREE_PRODUCT_ID = 'club_empire_remove_ads_v1';
const AD_FREE_PRODUCT_IDS = new Set([APPLE_AD_FREE_PRODUCT_ID, TEST_AD_FREE_PRODUCT_ID]);
const REVENUECAT_PURCHASE_EVENT_TYPES = new Set([
  'INITIAL_PURCHASE',
  'NON_RENEWING_PURCHASE',
]);
/**
 * The single mapping from RevenueCat webhook event type to the store refund
 * state of a cash (consumable) transaction. Assumptions (RevenueCat
 * "Event Types and Fields": https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields):
 * - CANCELLATION is sent when a subscription or non-renewing purchase is
 *   "canceled or refunded". Only cancel_reason CUSTOMER_SUPPORT means a refund
 *   (see revenueCatCancellationIsRefund); any other or a missing cancel_reason
 *   is logged and ignored, so it can never claw back cash or revoke Remove Ads.
 * - REFUND_REVERSED is sent when Apple reverses a refund it granted (App Store
 *   Server Notification REFUND_REVERSED); the purchase is reinstated.
 * The latest of these events for a transaction (by event_timestamp_ms) is its
 * current state, so out-of-order delivery converges to the same result.
 */
export const REVENUECAT_REFUND_STATE_BY_EVENT_TYPE: Readonly<Record<string, 'refunded' | 'reinstated'>> = {
  CANCELLATION: 'refunded',
  REFUND_REVERSED: 'reinstated',
};
const REVENUECAT_REVERSAL_EVENT_TYPES = new Set(Object.keys(REVENUECAT_REFUND_STATE_BY_EVENT_TYPE));
/**
 * RevenueCat cancel_reason values (docs: "Cancellation and Expiration
 * Reasons"): UNSUBSCRIBE, BILLING_ERROR, DEVELOPER_INITIATED, PRICE_INCREASE,
 * CUSTOMER_SUPPORT, UNKNOWN. Only CUSTOMER_SUPPORT is documented as a refund
 * (refund through Apple / Amazon support, or via RevenueCat). All products in this
 * app are consumables or a non-consumable, so a CANCELLATION with any other
 * reason is unexpected: it is ignored (fail safe for the player) and logged.
 * See docs/revenuecat-event-verification.md.
 */
export const REVENUECAT_REFUND_CANCEL_REASONS: ReadonlySet<string> = new Set(['CUSTOMER_SUPPORT']);

/** True only for a CANCELLATION that RevenueCat marks as a refund. */
export function revenueCatCancellationIsRefund(event: { type?: unknown; cancel_reason?: unknown }) {
  return typeof event.type === 'string' && event.type.toUpperCase() === 'CANCELLATION' &&
    typeof event.cancel_reason === 'string' &&
    REVENUECAT_REFUND_CANCEL_REASONS.has(event.cancel_reason.toUpperCase());
}

/**
 * Refund-abuse option C (owner decision 2026-12-03, docs/refund-abuse-options.md):
 * when a refund opens a clawback of a claimed purchase, count the wallet's
 * refunded claimed purchases in the last REFUND_ABUSE_WINDOW_DAYS days; at
 * REFUND_ABUSE_FLAG_THRESHOLD or more, emit one structured `refund_abuse_flag`
 * warning. Log/alert only: no penalty, no purchase block, no client change.
 */
export const REFUND_ABUSE_FLAG_THRESHOLD = 2;
export const REFUND_ABUSE_WINDOW_DAYS = 90;
export const REFUND_ABUSE_ALERT = 'refund_abuse_flag';
// Remove Ads is a non-consumable: RevenueCat reports it as INITIAL_PURCHASE or
// NON_RENEWING_PURCHASE. Either grants (and a later refund revokes) eligibility.
const AD_FREE_GRANT_EVENT_TYPES = new Set(['INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE', 'REFUND_REVERSED']);
const ADJUSTMENT_ID_PATTERN = /^(refund|restore)_[0-9a-f]{40}$/;
const SPONSOR_REWARD_COOLDOWN_MS = 24 * 60 * 60 * 1000;
// Rewarded ad units whose signed SSV callbacks may grant the sponsor-message reward:
// Google's iOS demo unit and the production "sponsor message" unit. The reward is
// in-game cash only and keeps the same 24-hour cooldown and one-time nonce.
const ADMOB_PUBLISHER = 'ca-app-pub-9821583598062006';
const REWARDED_AD_UNIT_IDS = new Set([
  '1712485313',
  'ca-app-pub-3940256099942544/1712485313',
  '1942362858',
  `${ADMOB_PUBLISHER}/1942362858`,
]);
const ADMOB_PUBLIC_KEYS_URL = 'https://www.gstatic.com/admob/reward/verifier-keys.json';
// Accepted age of a signed SSV callback's `timestamp` (ms since epoch, set by
// Google when the reward was earned). One hour is far longer than the 30-minute
// reward nonce TTL, so it never rejects a callback that could still credit; it
// only closes the window for replaying old signed URLs. Ten minutes of future
// skew tolerates server clock drift.
export const ADMOB_SSV_MAX_AGE_MS = 60 * 60 * 1000;
export const ADMOB_SSV_MAX_FUTURE_SKEW_MS = 10 * 60 * 1000;

export type AdMobKeyLoader = (options?: { forceRefresh?: boolean }) => Promise<Map<number, string>>;

/**
 * Caches Google's AdMob SSV verifier keys (1 hour). When a callback names an
 * unknown key_id (Google rotated keys), the verifier asks for a forced
 * refresh; forced refreshes are limited to one fetch attempt per cooldown
 * (successful or not), so forged key_ids cannot hammer Google. A failed
 * scheduled refresh keeps using the previous keys if there are any.
 */
export function createAdMobKeyProvider(
  fetchKeys: () => Promise<Map<number, string>>,
  {
    ttlMs = 60 * 60 * 1000,
    refreshCooldownMs = 60 * 1000,
    now = Date.now,
  }: { ttlMs?: number; refreshCooldownMs?: number; now?: () => number } = {},
): AdMobKeyLoader {
  let cache: { expiresAt: number; keys: Map<number, string> } | null = null;
  let lastForcedAt = -Infinity;
  let inFlight: Promise<Map<number, string>> | null = null;

  const load = () => {
    if (!inFlight) {
      inFlight = fetchKeys()
        .then((keys) => {
          cache = { expiresAt: now() + ttlMs, keys };
          return keys;
        })
        .finally(() => { inFlight = null; });
    }
    return inFlight;
  };

  return async ({ forceRefresh = false } = {}) => {
    if (forceRefresh) {
      if (inFlight) return inFlight;
      if (cache && now() - lastForcedAt < refreshCooldownMs) return cache.keys;
      lastForcedAt = now();
      try {
        return await load();
      } catch (error) {
        if (cache) return cache.keys;
        throw error;
      }
    }
    if (cache && cache.expiresAt > now()) return cache.keys;
    try {
      return await load();
    } catch (error) {
      if (cache) return cache.keys;
      throw error;
    }
  };
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

// Compares fixed-length SHA-256 digests so neither the content nor the length
// of a configured secret leaks through timing. Empty values never match.
export function constantTimeTextEquals(left: string, right: string) {
  if (!left || !right) return false;
  const leftDigest = createHash('sha256').update(left, 'utf8').digest();
  const rightDigest = createHash('sha256').update(right, 'utf8').digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

export type StoreEnvironment = 'SANDBOX' | 'PRODUCTION';

/**
 * Sandbox test economy (App Review F-01, docs/payments-app-review-and-activation.md).
 * Sandbox events (App Review, TestFlight) credit and entitle only wallets that
 * are SANDBOX-bound or not yet bound (they then become SANDBOX-bound); they
 * never credit a PRODUCTION-bound wallet. Isolation is per wallet, bound
 * server-side from the verified event environment, never from the client.
 * Emergency switch: SANDBOX_TEST_ECONOMY=off ignores every sandbox event.
 */
export function sandboxTestEconomyEnabled() {
  return process.env.SANDBOX_TEST_ECONOMY !== 'off';
}

/** @deprecated name kept for /shop/status compatibility: sandbox credits go to sandbox wallets only. */
export function sandboxCreditsAccepted() {
  return sandboxTestEconomyEnabled();
}

/** Header the 1.2.0+ app sends on every shop request (1.1.0 and older send none). */
export const APP_VERSION_HEADER = 'x-club-empire-app-version';
const APP_VERSION_PATTERN = /^\d{1,4}(\.\d{1,4}){0,3}$/;

/** Numeric dotted comparison ("1.10.0" > "1.9.9"); missing parts count as 0. */
export function compareAppVersions(left: string, right: string) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff) return diff < 0 ? -1 : 1;
  }
  return 0;
}

export function clientAppVersion(req: Request): string | null {
  const value = (req.get(APP_VERSION_HEADER) ?? '').trim();
  return APP_VERSION_PATTERN.test(value) ? value : null;
}

function appleProductionSwitchesConfigured() {
  return process.env.ENABLE_APPLE_PRODUCTION_PURCHASES === 'true' &&
    Boolean(process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET);
}

type ShopQueryExecutorBase = Pick<typeof db, 'select'>;

/** The owner's live-purchase activation record (not revoked), or null. */
export async function activeProductionActivation(tx: ShopQueryExecutorBase = db) {
  const [row] = await tx
    .select()
    .from(clubEmpireShopActivation)
    .where(and(eq(clubEmpireShopActivation.environment, 'PRODUCTION'), isNull(clubEmpireShopActivation.revokedAt)))
    .limit(1);
  return row ?? null;
}

async function webhookHealth(environment: StoreEnvironment) {
  const [row] = await db
    .select()
    .from(clubEmpireShopWebhookHealth)
    .where(eq(clubEmpireShopWebhookHealth.environment, environment))
    .limit(1);
  return row ?? null;
}

async function recordWebhookHealth(environment: StoreEnvironment, kind: 'test' | 'event') {
  const now = new Date();
  try {
    await db.insert(clubEmpireShopWebhookHealth)
      .values({ environment, ...(kind === 'test' ? { lastTestAt: now } : { lastEventAt: now }) })
      .onConflictDoUpdate({
        target: clubEmpireShopWebhookHealth.environment,
        set: kind === 'test' ? { lastTestAt: now } : { lastEventAt: now },
      });
  } catch (error) {
    logger.warn({ reason: 'webhook_health_not_recorded', environment, err: (error as Error).name }, 'Webhook health not recorded');
  }
}

export type ProductionGateReason =
  | 'flag_off'
  | 'webhook_secret_missing'
  | 'not_activated'
  | 'webhook_unverified'
  | 'update_required';

/**
 * Live (Apple production) purchases are offered only when ALL independent
 * switches are on (docs/payments-app-review-and-activation.md §3):
 *  1. ENABLE_APPLE_PRODUCTION_PURCHASES=true (server config),
 *  2. REVENUECAT_PRODUCTION_WEBHOOK_SECRET set (server secret),
 *  3. an owner activation record in the database (scripts/shop-activation.mjs),
 *  4. a RevenueCat Production TEST event authenticated with that secret was
 *     received (proves RevenueCat can deliver to this server), and
 *  5. the client sends an app version >= the activation's minimum.
 * This only decides what the app OFFERS before payment. Verified production
 * purchase events are always credited (a paid purchase is never refused).
 */
export async function productionPurchaseGate(appVersion: string | null): Promise<{
  enabled: boolean;
  reason: ProductionGateReason | null;
  minAppVersion: string | null;
}> {
  if (process.env.ENABLE_APPLE_PRODUCTION_PURCHASES !== 'true') return { enabled: false, reason: 'flag_off', minAppVersion: null };
  if (!process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET) {
    return { enabled: false, reason: 'webhook_secret_missing', minAppVersion: null };
  }
  const activation = await activeProductionActivation();
  if (!activation) return { enabled: false, reason: 'not_activated', minAppVersion: null };
  const health = await webhookHealth('PRODUCTION');
  if (!health?.lastTestAt && !health?.lastEventAt) {
    return { enabled: false, reason: 'webhook_unverified', minAppVersion: activation.minAppVersion };
  }
  if (!appVersion || compareAppVersions(appVersion, activation.minAppVersion) < 0) {
    return { enabled: false, reason: 'update_required', minAppVersion: activation.minAppVersion };
  }
  return { enabled: true, reason: null, minAppVersion: activation.minAppVersion };
}

/**
 * Quote endpoints: refuse BEFORE payment (the quote is locked before the
 * Apple sheet opens, also in 1.1.0) when live purchases are activated and the
 * app is older than the activation's minimum version, or when the wallet is
 * bound to the other store environment than the one the app reports.
 */
async function quotePreconditions(req: Request, wallet: { environment: string | null }) {
  const activation = await activeProductionActivation();
  const version = clientAppVersion(req);
  if (activation && (!version || compareAppVersions(version, activation.minAppVersion) < 0)) {
    return {
      status: 426,
      body: {
        error: 'Please update the app to make purchases. No payment was taken.',
        code: 'update_required',
        minAppVersion: activation.minAppVersion,
      },
    };
  }
  const hint = typeof req.body?.storeEnvironment === 'string' ? req.body.storeEnvironment.toUpperCase() : null;
  if (hint === 'SANDBOX' && !sandboxTestEconomyEnabled()) {
    return { status: 503, body: { error: 'Test purchases are paused.', code: 'sandbox_purchases_paused' } };
  }
  if ((hint === 'SANDBOX' || hint === 'PRODUCTION') && wallet.environment && wallet.environment !== hint) {
    return {
      status: 409,
      body: { error: 'This shop wallet belongs to the other store environment.', code: 'wallet_environment_mismatch' },
    };
  }
  return null;
}

export type ShopAdjustmentKind = 'clawback' | 'restore';

/**
 * Stable, save-safe identifier of one refund adjustment (a clawback or its
 * restoration, per refund cycle) of a claimed credit. The client stores it in
 * its receipt history (max 255 chars per id), so it is a fixed-length digest.
 */
export function shopAdjustmentId(kind: ShopAdjustmentKind, transactionId: string, cycle: number) {
  const digest = createHash('sha256').update(`${kind}:${cycle}:${transactionId}`, 'utf8').digest('hex').slice(0, 40);
  return `${kind === 'clawback' ? 'refund' : 'restore'}_${digest}`;
}

async function sandboxWebhookAuthorized(token: string) {
  const configuredSecret = process.env.REVENUECAT_WEBHOOK_SECRET;
  if (configuredSecret) return constantTimeTextEquals(token, configuredSecret);
  if (!token) return false;
  const [secret] = await db
    .select()
    .from(clubEmpireShopWebhookSecrets)
    .where(eq(clubEmpireShopWebhookSecrets.provider, 'revenuecat'))
    .limit(1);
  const actualHash = Buffer.from(hashToken(token), 'hex');
  const expectedHash = Buffer.from(secret?.tokenHash ?? '0'.repeat(64), 'hex');
  return actualHash.length === expectedHash.length &&
    timingSafeEqual(actualHash, expectedHash);
}

function productionWebhookAuthorized(token: string) {
  const secret = process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET ?? '';
  return constantTimeTextEquals(token, secret);
}

function revenueCatProductMatchesStore(productId: string, store: string) {
  if (productId === APPLE_AD_FREE_PRODUCT_ID) return store === 'APP_STORE';
  if (productId === TEST_AD_FREE_PRODUCT_ID) return store === 'TEST_STORE';
  return !!findCashShopPack(productId);
}

function revenueCatStoreMatchesEnvironment(environment: string, store: string, appId: string) {
  if (environment === 'SANDBOX') {
    return (store === 'TEST_STORE' && appId === REVENUECAT_TEST_STORE_APP_ID) ||
      (store === 'APP_STORE' && appId === REVENUECAT_APPLE_APP_ID);
  }
  if (environment === 'PRODUCTION') {
    return store === 'APP_STORE' && appId === REVENUECAT_APPLE_APP_ID;
  }
  return false;
}

type ShopQueryExecutor = Pick<typeof db, 'select'>;

const AD_FREE_STATE_EVENT_TYPES = [...AD_FREE_GRANT_EVENT_TYPES, ...REVENUECAT_REVERSAL_EVENT_TYPES];

/**
 * Remove Ads state of a wallet: the purchasers it currently owns
 * (club_empire_shop_ad_free_owners; moved only by verified TRANSFER events)
 * and, per purchaser, the latest grant/refund/reinstatement event. A SANDBOX
 * purchaser never entitles a PRODUCTION wallet (test economy isolation).
 */
async function adFreeState(
  wallet: { appUserId: string; environment: string | null },
  tx: ShopQueryExecutor = db,
): Promise<{ entitled: boolean; revoked: boolean; purchaserKey: string | null }> {
  const owners = await tx
    .select({ purchaserKey: clubEmpireShopAdFreeOwners.purchaserKey, environment: clubEmpireShopAdFreeOwners.environment })
    .from(clubEmpireShopAdFreeOwners)
    .where(eq(clubEmpireShopAdFreeOwners.appUserId, wallet.appUserId));
  let revoked = false;
  for (const owner of owners) {
    if (wallet.environment === 'PRODUCTION' && owner.environment !== 'PRODUCTION') continue;
    const [latest] = await tx
      .select({ eventType: clubEmpireShopWebhookEvents.eventType })
      .from(clubEmpireShopWebhookEvents)
      .where(and(
        eq(clubEmpireShopWebhookEvents.purchaserKey, owner.purchaserKey),
        inArray(clubEmpireShopWebhookEvents.eventType, AD_FREE_STATE_EVENT_TYPES),
      ))
      .orderBy(desc(clubEmpireShopWebhookEvents.occurredAt), desc(clubEmpireShopWebhookEvents.receivedAt))
      .limit(1);
    if (latest && AD_FREE_GRANT_EVENT_TYPES.has(latest.eventType)) {
      return { entitled: true, revoked: false, purchaserKey: owner.purchaserKey };
    }
    if (latest?.eventType === 'CANCELLATION') revoked = true;
  }
  return { entitled: false, revoked, purchaserKey: null };
}

async function latestPurchaserClaim(purchaserKey: string, tx: ShopQueryExecutor = db) {
  const [claim] = await tx
    .select({ createdAt: clubEmpireShopAdClaims.createdAt })
    .from(clubEmpireShopAdClaims)
    .where(eq(clubEmpireShopAdClaims.purchaserKey, purchaserKey))
    .orderBy(desc(clubEmpireShopAdClaims.createdAt))
    .limit(1);
  return claim;
}

async function latestAdClaim(appUserId: string, tx: ShopQueryExecutor = db) {
  const [claim] = await tx
    .select({
      transactionId: clubEmpireShopAdClaims.transactionId,
      createdAt: clubEmpireShopAdClaims.createdAt,
    })
    .from(clubEmpireShopAdClaims)
    .where(eq(clubEmpireShopAdClaims.appUserId, appUserId))
    .orderBy(desc(clubEmpireShopAdClaims.createdAt))
    .limit(1);
  return claim;
}

async function getWalletFromRequest(req: Request) {
  const match = /^Bearer ([A-Za-z0-9_-]+)$/.exec(req.get('authorization') ?? '');
  if (!match) return null;
  const tokenHash = hashToken(match[1]);
  const [wallet] = await db
    .select()
    .from(clubEmpireShopWallets)
    .where(eq(clubEmpireShopWallets.tokenHash, tokenHash))
    .limit(1);
  return wallet ?? null;
}

async function fetchGoogleAdMobKeys() {
  const response = await fetch(ADMOB_PUBLIC_KEYS_URL, { signal: AbortSignal.timeout(5_000) });
  if (!response.ok) throw new Error(`AdMob key service returned ${response.status}.`);
  const data = (await response.json()) as {
    keys?: { keyId?: number; pem?: string }[];
  };
  const keys = new Map<number, string>();
  for (const key of data.keys ?? []) {
    if (Number.isSafeInteger(key.keyId) && typeof key.pem === 'string') {
      keys.set(key.keyId!, key.pem);
    }
  }
  if (!keys.size) throw new Error('AdMob returned no verification keys.');
  return keys;
}

const getAdMobKeys = createAdMobKeyProvider(fetchGoogleAdMobKeys);

async function verifyAdMobCallback(
  req: Request,
  getKeys: AdMobKeyLoader = getAdMobKeys,
) {
  const rawQuery = req.originalUrl.split('?', 2)[1] ?? '';
  const signatureIndex = rawQuery.lastIndexOf('&signature=');
  if (signatureIndex <= 0) return false;
  const signatureAndKey = rawQuery.slice(signatureIndex + 1);
  if (!/^signature=[^&]+&key_id=\d+$/.test(signatureAndKey)) return false;
  const signedContent = rawQuery.slice(0, signatureIndex);
  const params = new URLSearchParams(signatureAndKey);
  const signature = params.get('signature');
  const keyIdValue = params.get('key_id');
  const keyId = keyIdValue ? Number(keyIdValue) : NaN;
  if (!signature || !Number.isSafeInteger(keyId)) return false;
  // Unknown key_id: Google may have rotated its keys, so refresh once
  // (rate limited inside the provider) before rejecting.
  const publicKey = (await getKeys()).get(keyId) ??
    (await getKeys({ forceRefresh: true })).get(keyId);
  if (!publicKey) return false;
  return verifySignature(
    'sha256',
    Buffer.from(signedContent, 'utf8'),
    { key: publicKey, dsaEncoding: 'der' },
    Buffer.from(signature, 'base64url'),
  );
}

router.post('/shop/session', shopRateLimiters.session, async (_req, res) => {
  const appUserId = `ce_${randomUUID()}`;
  const token = randomBytes(32).toString('base64url');
  await db.insert(clubEmpireShopWallets).values({
    appUserId,
    tokenHash: hashToken(token),
  });
  res.status(201).json({ appUserId, token });
});

// Non-sensitive deployment probe: never returns credentials or wallet data.
router.get('/shop/status', async (req, res) => {
  let schemaReady = false;
  try {
    await db.select({
      attemptedAt: clubEmpireShopQuotes.attemptedAt,
      consumedAt: clubEmpireShopQuotes.consumedAt,
      cancelledAt: clubEmpireShopQuotes.cancelledAt,
      cashAmount: clubEmpireShopQuotes.cashAmount,
    }).from(clubEmpireShopQuotes).limit(0);
    await db.select({
      quoteId: clubEmpireShopTransactions.quoteId,
      lastEventAt: clubEmpireShopTransactions.lastEventAt,
      reversedAt: clubEmpireShopTransactions.reversedAt,
    })
      .from(clubEmpireShopTransactions).limit(0);
    await db.select({
      id: clubEmpireShopAdjustments.id,
      appliedAmount: clubEmpireShopAdjustments.appliedAmount,
      withdrawnAt: clubEmpireShopAdjustments.withdrawnAt,
    }).from(clubEmpireShopAdjustments).limit(0);
    await db.select({
      eventId: clubEmpireShopWebhookEvents.eventId,
      purchaserKey: clubEmpireShopWebhookEvents.purchaserKey,
    }).from(clubEmpireShopWebhookEvents).limit(0);
    await db.select({ environment: clubEmpireShopWallets.environment }).from(clubEmpireShopWallets).limit(0);
    await db.select({ purchaserKey: clubEmpireShopAdClaims.purchaserKey }).from(clubEmpireShopAdClaims).limit(0);
    await db.select({ purchaserKey: clubEmpireShopAdFreeOwners.purchaserKey }).from(clubEmpireShopAdFreeOwners).limit(0);
    await db.select({ eventId: clubEmpireShopOwnershipTransfers.eventId }).from(clubEmpireShopOwnershipTransfers).limit(0);
    await db.select({ environment: clubEmpireShopActivation.environment }).from(clubEmpireShopActivation).limit(0);
    await db.select({ environment: clubEmpireShopWebhookHealth.environment }).from(clubEmpireShopWebhookHealth).limit(0);
    schemaReady = true;
  } catch {
    // Publishing, not startup DDL, owns schema changes.
  }
  const webhookConfigured = Boolean(process.env.REVENUECAT_WEBHOOK_SECRET);
  const gate = schemaReady
    ? await productionPurchaseGate(clientAppVersion(req))
    : { enabled: false, reason: null, minAppVersion: null };
  const appleProductionPurchasesEnabled = schemaReady && gate.enabled;
  return res.status(schemaReady && webhookConfigured ? 200 : 503).json({
    protocol: 'locked-cash-v1',
    sandboxOnly: !appleProductionPurchasesEnabled,
    schemaReady,
    webhookConfigured,
    appleProductionPurchasesEnabled,
    // Why live purchases are not offered to THIS app version (null when they are).
    productionPurchasesBlockedReason: appleProductionPurchasesEnabled ? null : gate.reason,
    minAppVersion: gate.minAppVersion,
    // Sandbox purchases credit only isolated sandbox wallets (test economy).
    sandboxTestEconomy: sandboxTestEconomyEnabled(),
    sandboxCreditsAccepted: sandboxCreditsAccepted(),
    walletEnvironmentIsolation: true,
    ready: schemaReady && webhookConfigured,
  });
});

router.post('/shop/quotes', shopRateLimiters.quote, async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });
  if (!process.env.REVENUECAT_WEBHOOK_SECRET) {
    return res.status(503).json({ error: 'Cash purchases are paused until the RevenueCat webhook is secured.' });
  }
  const refused = await quotePreconditions(req, wallet);
  if (refused) return res.status(refused.status).json(refused.body);

  const productId = typeof req.body?.productId === 'string' ? req.body.productId : '';
  const referenceRate =
    typeof req.body?.referenceRate === 'number' ? req.body.referenceRate : Number.NaN;
  const reward = calculateCashShopReward(productId, referenceRate);
  if (!reward) {
    return res.status(400).json({ error: 'The cash pack or its income quote is invalid.' });
  }

  const [existing] = await db
    .select({
      quoteId: clubEmpireShopQuotes.id,
      productId: clubEmpireShopQuotes.productId,
      cashAmount: clubEmpireShopQuotes.cashAmount,
      attemptedAt: clubEmpireShopQuotes.attemptedAt,
    })
    .from(clubEmpireShopQuotes)
    .where(
      and(
        eq(clubEmpireShopQuotes.appUserId, wallet.appUserId),
        eq(clubEmpireShopQuotes.productId, productId),
        isNull(clubEmpireShopQuotes.consumedAt),
        isNull(clubEmpireShopQuotes.cancelledAt),
      ),
    )
    .limit(1);
  if (existing) return res.json(existing);

  const quoteId = randomUUID();
  const [created] = await db
    .insert(clubEmpireShopQuotes)
    .values({
      id: quoteId,
      appUserId: wallet.appUserId,
      productId,
      cashAmount: reward.cashAmount,
    })
    .onConflictDoNothing()
    .returning({
      quoteId: clubEmpireShopQuotes.id,
      productId: clubEmpireShopQuotes.productId,
      cashAmount: clubEmpireShopQuotes.cashAmount,
      attemptedAt: clubEmpireShopQuotes.attemptedAt,
    });

  if (created) return res.status(201).json(created);
  const [racedQuote] = await db
    .select({
      quoteId: clubEmpireShopQuotes.id,
      productId: clubEmpireShopQuotes.productId,
      cashAmount: clubEmpireShopQuotes.cashAmount,
      attemptedAt: clubEmpireShopQuotes.attemptedAt,
    })
    .from(clubEmpireShopQuotes)
    .where(
      and(
        eq(clubEmpireShopQuotes.appUserId, wallet.appUserId),
        eq(clubEmpireShopQuotes.productId, productId),
        isNull(clubEmpireShopQuotes.consumedAt),
        isNull(clubEmpireShopQuotes.cancelledAt),
      ),
    )
    .limit(1);
  if (!racedQuote) return res.status(503).json({ error: 'A cash quote could not be locked.' });
  return res.json(racedQuote);
});

router.post('/shop/quotes/verify', shopRateLimiters.quote, async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });
  if (!process.env.REVENUECAT_WEBHOOK_SECRET) {
    return res.status(503).json({ error: 'Cash purchases are paused until the RevenueCat webhook is secured.' });
  }
  const refused = await quotePreconditions(req, wallet);
  if (refused) return res.status(refused.status).json(refused.body);

  const quoteId = typeof req.body?.quoteId === 'string' ? req.body.quoteId : '';
  const productId = typeof req.body?.productId === 'string' ? req.body.productId : '';
  if (quoteId.length !== 36 || !findCashShopPack(productId)) {
    return res.status(400).json({ error: 'The cash quote is invalid.' });
  }

  const [quote] = await db
    .update(clubEmpireShopQuotes)
    .set({ attemptedAt: new Date() })
    .where(
      and(
        eq(clubEmpireShopQuotes.id, quoteId),
        eq(clubEmpireShopQuotes.appUserId, wallet.appUserId),
        eq(clubEmpireShopQuotes.productId, productId),
        isNull(clubEmpireShopQuotes.attemptedAt),
        isNull(clubEmpireShopQuotes.consumedAt),
        isNull(clubEmpireShopQuotes.cancelledAt),
      ),
    )
    .returning({
      quoteId: clubEmpireShopQuotes.id,
      productId: clubEmpireShopQuotes.productId,
      cashAmount: clubEmpireShopQuotes.cashAmount,
      attemptedAt: clubEmpireShopQuotes.attemptedAt,
    });
  if (!quote) return res.status(409).json({ error: 'A purchase for this quote is already pending verification.' });
  return res.json(quote);
});

router.get('/shop/quotes/pending', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const quotes = await db
    .select({
      quoteId: clubEmpireShopQuotes.id,
      productId: clubEmpireShopQuotes.productId,
      attemptedAt: clubEmpireShopQuotes.attemptedAt,
    })
    .from(clubEmpireShopQuotes)
    .where(
      and(
        eq(clubEmpireShopQuotes.appUserId, wallet.appUserId),
        isNotNull(clubEmpireShopQuotes.attemptedAt),
        isNull(clubEmpireShopQuotes.consumedAt),
        isNull(clubEmpireShopQuotes.cancelledAt),
      ),
    );
  return res.json({
    quotes,
    cashPurchasesReady: Boolean(process.env.REVENUECAT_WEBHOOK_SECRET),
    // Bound server-side by the first verified purchase (null = not bound yet).
    walletEnvironment: wallet.environment ?? null,
  });
});

router.post('/shop/quotes/cancel', shopRateLimiters.quote, async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const quoteId = typeof req.body?.quoteId === 'string' ? req.body.quoteId : '';
  if (quoteId.length !== 36) return res.status(400).json({ error: 'The cash quote is invalid.' });
  const [cancelled] = await db
    .update(clubEmpireShopQuotes)
    .set({ cancelledAt: new Date() })
    .where(
      and(
        eq(clubEmpireShopQuotes.id, quoteId),
        eq(clubEmpireShopQuotes.appUserId, wallet.appUserId),
        isNull(clubEmpireShopQuotes.attemptedAt),
        isNull(clubEmpireShopQuotes.consumedAt),
        isNull(clubEmpireShopQuotes.cancelledAt),
      ),
    )
    .returning({ quoteId: clubEmpireShopQuotes.id });
  return res.json({ cancelled: Boolean(cancelled) });
});

router.post('/shop/quotes/reset-attempt', shopRateLimiters.quote, async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const quoteId = typeof req.body?.quoteId === 'string' ? req.body.quoteId : '';
  if (quoteId.length !== 36) return res.status(400).json({ error: 'The cash quote is invalid.' });
  // Serialize with webhook delivery: a reset must never race a verified credit.
  const reset = await db.transaction(async (tx) => {
    const [quote] = await tx.select({ id: clubEmpireShopQuotes.id })
      .from(clubEmpireShopQuotes)
      .where(and(
        eq(clubEmpireShopQuotes.id, quoteId),
        eq(clubEmpireShopQuotes.appUserId, wallet.appUserId),
        isNotNull(clubEmpireShopQuotes.attemptedAt),
        isNull(clubEmpireShopQuotes.consumedAt),
        isNull(clubEmpireShopQuotes.cancelledAt),
      )).for('update');
    if (!quote) return 'unavailable';
    const [verifiedTransaction] = await tx
      .select({ transactionId: clubEmpireShopTransactions.transactionId })
      .from(clubEmpireShopTransactions)
      .where(eq(clubEmpireShopTransactions.quoteId, quoteId))
      .limit(1);
    if (verifiedTransaction) return 'verified';
    await tx.update(clubEmpireShopQuotes).set({ attemptedAt: null })
      .where(eq(clubEmpireShopQuotes.id, quoteId));
    return 'reset';
  });
  if (reset === 'verified') {
    return res.status(409).json({ error: 'A verified transaction is already tied to this quote.' });
  }
  return res.json({ reset: reset === 'reset' });
});

router.get('/shop/credits', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const credits = await db
    .select({
      transactionId: clubEmpireShopTransactions.transactionId,
      productId: clubEmpireShopTransactions.productId,
      cashAmount: clubEmpireShopTransactions.cashAmount,
    })
    .from(clubEmpireShopTransactions)
    .where(
      and(
        eq(clubEmpireShopTransactions.appUserId, wallet.appUserId),
        isNull(clubEmpireShopTransactions.acknowledgedAt),
        isNull(clubEmpireShopTransactions.reversedAt),
      ),
    );

  const adCredits = await db
    .select({
      transactionId: clubEmpireShopAdClaims.transactionId,
      cashAmount: clubEmpireShopAdClaims.cashAmount,
    })
    .from(clubEmpireShopAdClaims)
    .where(
      and(
        eq(clubEmpireShopAdClaims.appUserId, wallet.appUserId),
        isNull(clubEmpireShopAdClaims.acknowledgedAt),
      ),
    );

  return res.json({
    credits: [
      ...credits,
      ...adCredits.map(({ transactionId, cashAmount }) => ({
        transactionId,
        productId: TEST_AD_CREDIT_ID,
        cashAmount,
      })),
    ],
  });
});

router.post('/shop/credits/ack', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const transactionIds: unknown = req.body?.transactionIds;
  if (
    !Array.isArray(transactionIds) ||
    transactionIds.length > 50 ||
    !transactionIds.every((id) => typeof id === 'string' && id.length > 0 && id.length <= 255)
  ) {
    return res.status(400).json({ error: 'Invalid transaction acknowledgement.' });
  }
  const refundedBeforeAck: string[] = [];
  if (transactionIds.length) {
    await db.transaction(async (tx) => {
      const quoteRows = await tx
        .select({ quoteId: clubEmpireShopTransactions.quoteId })
        .from(clubEmpireShopTransactions)
        .where(
          and(
            eq(clubEmpireShopTransactions.appUserId, wallet.appUserId),
            inArray(clubEmpireShopTransactions.transactionId, transactionIds),
            isNull(clubEmpireShopTransactions.acknowledgedAt),
            isNotNull(clubEmpireShopTransactions.quoteId),
          ),
        );
      const quoteIds = quoteRows.flatMap((row) => row.quoteId ? [row.quoteId] : []);
      const acknowledgedAt = new Date();
      const acknowledgedRows = await tx
        .update(clubEmpireShopTransactions)
        .set({ acknowledgedAt })
        .where(
          and(
            eq(clubEmpireShopTransactions.appUserId, wallet.appUserId),
            inArray(clubEmpireShopTransactions.transactionId, transactionIds),
            isNull(clubEmpireShopTransactions.acknowledgedAt),
            // A credit refunded after the client fetched it is still
            // acknowledged: the client saved the cash, so the refund must now
            // be clawed back through /shop/adjustments instead of being lost.
          ),
        )
        .returning({
          transactionId: clubEmpireShopTransactions.transactionId,
          reversedAt: clubEmpireShopTransactions.reversedAt,
        });
      refundedBeforeAck.push(...acknowledgedRows
        .filter((row) => row.reversedAt)
        .map((row) => row.transactionId));
      if (quoteIds.length) {
        await tx
          .update(clubEmpireShopQuotes)
          .set({ consumedAt: acknowledgedAt })
          .where(
            and(
              inArray(clubEmpireShopQuotes.id, quoteIds),
              isNull(clubEmpireShopQuotes.consumedAt),
              isNull(clubEmpireShopQuotes.cancelledAt),
            ),
          );
      }
      await tx
        .update(clubEmpireShopAdClaims)
        .set({ acknowledgedAt })
        .where(
          and(
            eq(clubEmpireShopAdClaims.appUserId, wallet.appUserId),
            inArray(clubEmpireShopAdClaims.transactionId, transactionIds),
            isNull(clubEmpireShopAdClaims.acknowledgedAt),
          ),
        );
    });
  }
  for (const transactionId of refundedBeforeAck) {
    const abuseFlag = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${transactionId}, 0))`);
      return reconcileRefundStateAndCheckAbuse(tx, transactionId);
    });
    emitRefundAbuseFlag(abuseFlag);
  }
  return res.json({ acknowledged: transactionIds.length });
});

type ShopTransactionExecutor = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Per-transaction refund state machine (docs/payments-refund-state-machine.md).
 * The caller must hold the transaction's advisory lock. Deterministic and
 * idempotent: it derives the store state from the event ledger (latest refund
 * event wins) and moves the adjustment ledger towards it:
 *   unclaimed + refunded   -> credit withheld, quote cancelled
 *   claimed   + refunded   -> exactly one open clawback (re-armed if withdrawn)
 *   claimed   + reinstated -> unapplied clawback withdrawn; applied clawback
 *                             closed by a restore of exactly its applied amount
 * Returns the wallet's appUserId when this call made a clawback active (a new
 * refund cycle, or a withdrawn clawback re-armed by a new refund), else null.
 */
async function reconcileRefundState(
  tx: ShopTransactionExecutor,
  transactionId: string,
): Promise<string | null> {
  const [transaction] = await tx
    .select({
      appUserId: clubEmpireShopTransactions.appUserId,
      productId: clubEmpireShopTransactions.productId,
      cashAmount: clubEmpireShopTransactions.cashAmount,
      quoteId: clubEmpireShopTransactions.quoteId,
      reversedAt: clubEmpireShopTransactions.reversedAt,
      acknowledgedAt: clubEmpireShopTransactions.acknowledgedAt,
    })
    .from(clubEmpireShopTransactions)
    .where(eq(clubEmpireShopTransactions.transactionId, transactionId))
    .limit(1)
    .for('update');
  if (!transaction) return null;

  const [latest] = await tx
    .select({
      eventType: clubEmpireShopWebhookEvents.eventType,
      occurredAt: clubEmpireShopWebhookEvents.occurredAt,
    })
    .from(clubEmpireShopWebhookEvents)
    .where(and(
      eq(clubEmpireShopWebhookEvents.transactionId, transactionId),
      eq(clubEmpireShopWebhookEvents.appUserId, transaction.appUserId),
      eq(clubEmpireShopWebhookEvents.productId, transaction.productId),
      inArray(clubEmpireShopWebhookEvents.eventType, [...REVENUECAT_REVERSAL_EVENT_TYPES]),
    ))
    .orderBy(
      desc(clubEmpireShopWebhookEvents.occurredAt),
      desc(clubEmpireShopWebhookEvents.receivedAt),
      desc(clubEmpireShopWebhookEvents.eventId),
    )
    .limit(1);
  const refunded = !!latest && REVENUECAT_REFUND_STATE_BY_EVENT_TYPE[latest.eventType] === 'refunded';
  const reversedAt = refunded ? latest.occurredAt : null;
  if ((transaction.reversedAt?.getTime() ?? null) !== (reversedAt?.getTime() ?? null)) {
    await tx.update(clubEmpireShopTransactions)
      .set({ reversedAt, ...(latest ? { lastEventAt: latest.occurredAt } : {}) })
      .where(eq(clubEmpireShopTransactions.transactionId, transactionId));
  }

  if (!transaction.acknowledgedAt) {
    if (refunded && transaction.quoteId) {
      // Refunded before the client claimed it: /shop/credits withholds the
      // credit and the quote is closed so it cannot block the next purchase.
      await tx.update(clubEmpireShopQuotes)
        .set({ cancelledAt: reversedAt })
        .where(and(
          eq(clubEmpireShopQuotes.id, transaction.quoteId),
          isNull(clubEmpireShopQuotes.consumedAt),
          isNull(clubEmpireShopQuotes.cancelledAt),
        ));
    }
    return null;
  }

  const adjustments = await tx
    .select({
      id: clubEmpireShopAdjustments.id,
      kind: clubEmpireShopAdjustments.kind,
      cycle: clubEmpireShopAdjustments.cycle,
      appliedAmount: clubEmpireShopAdjustments.appliedAmount,
      withdrawnAt: clubEmpireShopAdjustments.withdrawnAt,
      acknowledgedAt: clubEmpireShopAdjustments.acknowledgedAt,
    })
    .from(clubEmpireShopAdjustments)
    .where(eq(clubEmpireShopAdjustments.transactionId, transactionId))
    .orderBy(clubEmpireShopAdjustments.cycle)
    .for('update');
  const restoredCycles = new Set(adjustments.filter((a) => a.kind === 'restore').map((a) => a.cycle));
  const open = adjustments.find((a) => a.kind === 'clawback' && !restoredCycles.has(a.cycle));
  const nextCycle = adjustments.reduce((max, a) => Math.max(max, a.cycle), 0) + 1;
  const now = new Date();

  if (refunded) {
    if (open) {
      if (open.withdrawnAt && !open.acknowledgedAt) {
        await tx.update(clubEmpireShopAdjustments).set({ withdrawnAt: null })
          .where(eq(clubEmpireShopAdjustments.id, open.id));
        return transaction.appUserId;
      }
      return null;
    }
    const [opened] = await tx.insert(clubEmpireShopAdjustments).values({
      id: shopAdjustmentId('clawback', transactionId, nextCycle),
      transactionId,
      appUserId: transaction.appUserId,
      productId: transaction.productId,
      kind: 'clawback',
      cycle: nextCycle,
      requestedAmount: transaction.cashAmount,
    }).onConflictDoNothing().returning({ id: clubEmpireShopAdjustments.id });
    return opened ? transaction.appUserId : null;
  }

  if (!open) return null;
  if (!open.acknowledgedAt) {
    if (!open.withdrawnAt) {
      await tx.update(clubEmpireShopAdjustments).set({ withdrawnAt: now })
        .where(eq(clubEmpireShopAdjustments.id, open.id));
    }
    return null;
  }
  // Give back exactly what the client reported it removed, never more.
  const applied = Math.max(0, open.appliedAmount ?? 0);
  await tx.insert(clubEmpireShopAdjustments).values({
    id: shopAdjustmentId('restore', transactionId, open.cycle),
    transactionId,
    appUserId: transaction.appUserId,
    productId: transaction.productId,
    kind: 'restore',
    cycle: open.cycle,
    requestedAmount: applied,
    // Nothing was removed: the restoration is complete without a client step.
    ...(applied === 0 ? { appliedAmount: 0, acknowledgedAt: now } : {}),
  }).onConflictDoNothing();
  return null;
}

export type RefundAbuseFlag = {
  alert: typeof REFUND_ABUSE_ALERT;
  appUserId: string;
  refundCount: number;
  threshold: number;
  windowDays: number;
  transactionIds: string[];
  requestedAmountTotal: number;
  appliedAmountTotal: number;
  unappliedClawbacks: number;
};

/**
 * Refund-abuse option C counter, read from the adjustment ledger alone (no
 * extra schema). Counts the wallet's distinct transactions with a clawback
 * created in the window that is still in force: not withdrawn (refund reversed
 * before the client applied it) and not closed by a restore of the same cycle
 * (refund reversed after it was applied). Reversed refunds therefore do not
 * count. Only claimed purchases ever get a clawback, so refunds before the
 * client claimed the credit are not counted. Returns the flag payload when the
 * count reaches the threshold, else null.
 */
export async function evaluateRefundAbuse(
  tx: ShopQueryExecutor,
  appUserId: string,
  {
    now = new Date(),
    threshold = REFUND_ABUSE_FLAG_THRESHOLD,
    windowDays = REFUND_ABUSE_WINDOW_DAYS,
  }: { now?: Date; threshold?: number; windowDays?: number } = {},
): Promise<RefundAbuseFlag | null> {
  const since = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);
  const rows = await tx
    .select({
      transactionId: clubEmpireShopAdjustments.transactionId,
      requestedAmount: clubEmpireShopAdjustments.requestedAmount,
      appliedAmount: clubEmpireShopAdjustments.appliedAmount,
    })
    .from(clubEmpireShopAdjustments)
    .where(and(
      eq(clubEmpireShopAdjustments.appUserId, appUserId),
      eq(clubEmpireShopAdjustments.kind, 'clawback'),
      isNull(clubEmpireShopAdjustments.withdrawnAt),
      gte(clubEmpireShopAdjustments.createdAt, since),
      sql`not exists (
        select 1 from club_empire_shop_adjustments as restore
        where restore.transaction_id = ${clubEmpireShopAdjustments.transactionId}
          and restore.kind = 'restore'
          and restore.cycle = ${clubEmpireShopAdjustments.cycle}
      )`,
    ))
    .orderBy(clubEmpireShopAdjustments.createdAt, clubEmpireShopAdjustments.transactionId);
  const transactionIds = [...new Set(rows.map((row) => row.transactionId))];
  if (transactionIds.length < threshold) return null;
  return {
    alert: REFUND_ABUSE_ALERT,
    appUserId,
    refundCount: transactionIds.length,
    threshold,
    windowDays,
    transactionIds,
    requestedAmountTotal: rows.reduce((sum, row) => sum + row.requestedAmount, 0),
    appliedAmountTotal: rows.reduce((sum, row) => sum + Math.max(0, row.appliedAmount ?? 0), 0),
    unappliedClawbacks: rows.filter((row) => row.appliedAmount === null).length,
  };
}

/**
 * reconcileRefundState plus the option C check, inside the caller's
 * transaction. The flag is returned (not logged) so the caller logs it only
 * after the transaction committed.
 */
async function reconcileRefundStateAndCheckAbuse(tx: ShopTransactionExecutor, transactionId: string) {
  const appUserId = await reconcileRefundState(tx, transactionId);
  return appUserId ? evaluateRefundAbuse(tx, appUserId) : null;
}

/** Structured alert only: no penalty, no purchase block, nothing sent to the client. */
function emitRefundAbuseFlag(flag: RefundAbuseFlag | null) {
  if (!flag) return;
  logger.warn(flag, `Refund abuse flag: ${flag.refundCount} refunded claimed purchases in ${flag.windowDays} days`);
}

/**
 * Pending refund adjustments of credits this wallet already claimed, in the
 * order the client must apply them: 'clawback' removes up to cashAmount
 * (never below 0) and is acknowledged with the amount actually removed;
 * 'restore' gives back exactly cashAmount after a refund was reversed.
 * The client records adjustmentId in its save's receipt history so each is
 * applied once. adFreeRevoked/adFreeEntitled report the verified Remove Ads
 * state (latest verified event is a refund / a purchase or reinstatement).
 */
router.get('/shop/adjustments', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const [rows, adFree] = await Promise.all([
    db
      .select({
        adjustmentId: clubEmpireShopAdjustments.id,
        kind: clubEmpireShopAdjustments.kind,
        transactionId: clubEmpireShopAdjustments.transactionId,
        productId: clubEmpireShopAdjustments.productId,
        cashAmount: clubEmpireShopAdjustments.requestedAmount,
      })
      .from(clubEmpireShopAdjustments)
      .where(and(
        eq(clubEmpireShopAdjustments.appUserId, wallet.appUserId),
        isNull(clubEmpireShopAdjustments.acknowledgedAt),
        isNull(clubEmpireShopAdjustments.withdrawnAt),
      ))
      .orderBy(
        clubEmpireShopAdjustments.createdAt,
        clubEmpireShopAdjustments.transactionId,
        clubEmpireShopAdjustments.cycle,
        clubEmpireShopAdjustments.kind,
      ),
    adFreeState(wallet),
  ]);
  return res.json({
    adjustments: rows,
    adFreeRevoked: adFree.revoked,
    adFreeEntitled: adFree.entitled,
  });
});

router.post('/shop/adjustments/ack', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const entries: unknown = req.body?.adjustments;
  if (
    !Array.isArray(entries) ||
    entries.length > 50 ||
    !entries.every((entry) =>
      entry && typeof entry === 'object' &&
      typeof entry.adjustmentId === 'string' && ADJUSTMENT_ID_PATTERN.test(entry.adjustmentId) &&
      Number.isSafeInteger(entry.appliedAmount) && entry.appliedAmount >= 0)
  ) {
    return res.status(400).json({ error: 'Invalid adjustment acknowledgement.' });
  }
  let acknowledged = 0;
  for (const entry of entries as { adjustmentId: string; appliedAmount: number }[]) {
    const [target] = await db
      .select({ transactionId: clubEmpireShopAdjustments.transactionId })
      .from(clubEmpireShopAdjustments)
      .where(and(
        eq(clubEmpireShopAdjustments.id, entry.adjustmentId),
        eq(clubEmpireShopAdjustments.appUserId, wallet.appUserId),
      ))
      .limit(1);
    if (!target) continue;
    let abuseFlag: RefundAbuseFlag | null = null;
    const done = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${target.transactionId}, 0))`);
      const [row] = await tx
        .select({
          kind: clubEmpireShopAdjustments.kind,
          requestedAmount: clubEmpireShopAdjustments.requestedAmount,
          acknowledgedAt: clubEmpireShopAdjustments.acknowledgedAt,
        })
        .from(clubEmpireShopAdjustments)
        .where(eq(clubEmpireShopAdjustments.id, entry.adjustmentId))
        .for('update');
      if (!row || row.acknowledgedAt) return false;
      // A clawback records what the client actually removed (clamped, never
      // more than requested); a restore always gives back its fixed amount.
      // A withdrawn clawback that the client had already applied is still
      // recorded, and the reconcile below then restores it.
      const appliedAmount = row.kind === 'clawback'
        ? Math.min(entry.appliedAmount, row.requestedAmount)
        : row.requestedAmount;
      await tx.update(clubEmpireShopAdjustments)
        .set({ appliedAmount, acknowledgedAt: new Date(), withdrawnAt: null })
        .where(eq(clubEmpireShopAdjustments.id, entry.adjustmentId));
      abuseFlag = await reconcileRefundStateAndCheckAbuse(tx, target.transactionId);
      return true;
    });
    emitRefundAbuseFlag(abuseFlag);
    if (done) acknowledged += 1;
  }
  return res.json({ acknowledged });
});

router.post('/shop/ads/nonce', shopRateLimiters.quote, async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const now = new Date();
  const result = await db.transaction(async (tx) => {
    const [lockedWallet] = await tx
      .select({ appUserId: clubEmpireShopWallets.appUserId })
      .from(clubEmpireShopWallets)
      .where(eq(clubEmpireShopWallets.appUserId, wallet.appUserId))
      .for('update')
      .limit(1);
    if (!lockedWallet) return { kind: 'missing' as const };

    const recent = await latestAdClaim(wallet.appUserId, tx);
    if (recent && now.getTime() - recent.createdAt.getTime() < SPONSOR_REWARD_COOLDOWN_MS) {
      return { kind: 'cooldown' as const, createdAt: recent.createdAt };
    }

    const [existing] = await tx
      .select({ nonce: clubEmpireShopAdNonces.nonce })
      .from(clubEmpireShopAdNonces)
      .where(
        and(
          eq(clubEmpireShopAdNonces.appUserId, wallet.appUserId),
          isNull(clubEmpireShopAdNonces.consumedAt),
          gt(clubEmpireShopAdNonces.expiresAt, now),
        ),
      )
      .orderBy(desc(clubEmpireShopAdNonces.createdAt))
      .limit(1);
    if (existing) return { kind: 'existing' as const, nonce: existing.nonce };

    const nonce = randomBytes(32).toString('base64url');
    await tx.insert(clubEmpireShopAdNonces).values({
      nonce,
      appUserId: wallet.appUserId,
      expiresAt: new Date(now.getTime() + AD_REWARD_NONCE_TTL_MS),
      createdAt: now,
    });
    return { kind: 'created' as const, nonce };
  });
  if (result.kind === 'missing') return res.status(401).json({ error: 'Shop session is invalid.' });
  if (result.kind === 'cooldown') {
    return res.status(429).json({
      error: 'The optional ad reward is on its 24-hour cooldown.',
      availableAt: new Date(result.createdAt.getTime() + SPONSOR_REWARD_COOLDOWN_MS).toISOString(),
    });
  }
  return res.status(result.kind === 'created' ? 201 : 200).json({
    appUserId: wallet.appUserId,
    nonce: result.nonce,
  });
});

router.get('/shop/ads/status', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const now = new Date();
  const [walletClaim, adFree] = await Promise.all([
    latestAdClaim(wallet.appUserId),
    adFreeState(wallet),
  ]);
  const adFreeEntitled = adFree.entitled;
  // The ad-free bonus is once per purchaser per day: a restore on another
  // wallet/device does not reset the cooldown.
  const purchaserClaim = adFree.purchaserKey ? await latestPurchaserClaim(adFree.purchaserKey) : undefined;
  const claim = [walletClaim, purchaserClaim]
    .filter((c): c is { createdAt: Date } => !!c)
    .sort((x, y) => y.createdAt.getTime() - x.createdAt.getTime())[0];
  const cooldownUntil = claim
    ? new Date(claim.createdAt.getTime() + SPONSOR_REWARD_COOLDOWN_MS)
    : null;
  return res.json({
    serverTime: now.toISOString(),
    adFreeEntitled,
    lastClaimedAt: claim?.createdAt.toISOString() ?? null,
    cooldownUntil: cooldownUntil?.toISOString() ?? null,
  });
});

router.post('/shop/ads/ad-free-claim', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const now = new Date();
  const result = await db.transaction(async (tx) => {
    const [lockedWallet] = await tx
      .select({ appUserId: clubEmpireShopWallets.appUserId, environment: clubEmpireShopWallets.environment })
      .from(clubEmpireShopWallets)
      .where(eq(clubEmpireShopWallets.appUserId, wallet.appUserId))
      .for('update')
      .limit(1);
    if (!lockedWallet) return { kind: 'missing' as const };

    const adFree = await adFreeState(lockedWallet, tx);
    if (!adFree.entitled || !adFree.purchaserKey) return { kind: 'not_entitled' as const };
    // Serialise claims of the same purchaser across wallets/devices.
    const [owner] = await tx
      .select({ purchaserKey: clubEmpireShopAdFreeOwners.purchaserKey })
      .from(clubEmpireShopAdFreeOwners)
      .where(eq(clubEmpireShopAdFreeOwners.purchaserKey, adFree.purchaserKey))
      .for('update')
      .limit(1);
    if (!owner) return { kind: 'not_entitled' as const };

    for (const recent of [
      await latestAdClaim(wallet.appUserId, tx),
      await latestPurchaserClaim(adFree.purchaserKey, tx),
    ]) {
      if (recent && now.getTime() - recent.createdAt.getTime() < SPONSOR_REWARD_COOLDOWN_MS) {
        return { kind: 'cooldown' as const, createdAt: recent.createdAt };
      }
    }

    const transactionId = `adfree_${randomUUID()}`;
    const [claim] = await tx
      .insert(clubEmpireShopAdClaims)
      .values({
        transactionId,
        appUserId: wallet.appUserId,
        cashAmount: TEST_AD_REWARD_CASH,
        rewardDay: now.toISOString().slice(0, 10),
        createdAt: now,
        purchaserKey: adFree.purchaserKey,
      })
      .onConflictDoNothing()
      .returning({ transactionId: clubEmpireShopAdClaims.transactionId });
    return claim
      ? { kind: 'claimed' as const, transactionId: claim.transactionId }
      : { kind: 'cooldown' as const, createdAt: now };
  });
  if (result.kind === 'missing') return res.status(401).json({ error: 'Shop session is invalid.' });
  if (result.kind === 'not_entitled') {
    return res.status(403).json({ error: 'The ad-free purchase could not be verified for this shop identity.' });
  }
  if (result.kind === 'cooldown') {
    return res.status(429).json({
      error: 'The sponsor bonus is on its 24-hour cooldown.',
      availableAt: new Date(result.createdAt.getTime() + SPONSOR_REWARD_COOLDOWN_MS).toISOString(),
    });
  }
  return res.status(201).json({ transactionId: result.transactionId });
});

export function createAdMobSsvHandler(
  getKeys: AdMobKeyLoader = getAdMobKeys,
  nowProvider: () => Date = () => new Date(),
) {
  return async (req: Request, res: Response) => {
  try {
    const valid = await verifyAdMobCallback(req, getKeys);
    if (!valid) return res.status(401).json({ error: 'Invalid AdMob signature.' });
  } catch {
    return res.status(503).json({ error: 'AdMob signature verification is temporarily unavailable.' });
  }

  const params = new URLSearchParams(req.originalUrl.split('?', 2)[1] ?? '');
  const adUnitId = params.get('ad_unit');
  const appUserId = params.get('user_id');
  const nonce = params.get('custom_data');
  const transactionId = params.get('transaction_id');
  if (!adUnitId || !REWARDED_AD_UNIT_IDS.has(adUnitId)) {
    return res.json({ received: true, ignored: true });
  }
  if (!appUserId || !nonce || !transactionId || transactionId.length > 255) {
    return res.status(400).json({ error: 'AdMob reward callback is incomplete.' });
  }
  const rewardedAtMs = Number(params.get('timestamp'));
  if (!/^\d{1,16}$/.test(params.get('timestamp') ?? '') || !Number.isSafeInteger(rewardedAtMs)) {
    return res.status(400).json({ error: 'AdMob reward callback is incomplete.' });
  }

  const now = nowProvider();
  const callbackAgeMs = now.getTime() - rewardedAtMs;
  if (callbackAgeMs > ADMOB_SSV_MAX_AGE_MS || callbackAgeMs < -ADMOB_SSV_MAX_FUTURE_SKEW_MS) {
    // Validly signed but outside the accepted window (e.g. a replayed old URL):
    // acknowledge without credit so the provider does not keep retrying.
    return res.json({ received: true, ignored: true });
  }

  const [wallet] = await db
    .select({ appUserId: clubEmpireShopWallets.appUserId })
    .from(clubEmpireShopWallets)
    .where(eq(clubEmpireShopWallets.appUserId, appUserId))
    .limit(1);
  if (!wallet) return res.json({ received: true, ignored: true });

  const result = await db.transaction(async (tx) => {
    const [lockedWallet] = await tx
      .select({ appUserId: clubEmpireShopWallets.appUserId })
      .from(clubEmpireShopWallets)
      .where(eq(clubEmpireShopWallets.appUserId, appUserId))
      .for('update')
      .limit(1);
    if (!lockedWallet) return 'missing' as const;

    const [claimedNonce] = await tx
      .update(clubEmpireShopAdNonces)
      .set({ consumedAt: now })
      .where(
        and(
          eq(clubEmpireShopAdNonces.nonce, nonce),
          eq(clubEmpireShopAdNonces.appUserId, appUserId),
          isNull(clubEmpireShopAdNonces.consumedAt),
          gt(clubEmpireShopAdNonces.expiresAt, now),
        ),
      )
      .returning({ nonce: clubEmpireShopAdNonces.nonce });
    if (!claimedNonce) return 'duplicate' as const;

    const [existingTransaction] = await tx
      .select({ transactionId: clubEmpireShopAdClaims.transactionId })
      .from(clubEmpireShopAdClaims)
      .where(eq(clubEmpireShopAdClaims.transactionId, transactionId))
      .limit(1);
    if (existingTransaction) return 'duplicate' as const;

    const recent = await latestAdClaim(appUserId, tx);
    if (recent && now.getTime() - recent.createdAt.getTime() < SPONSOR_REWARD_COOLDOWN_MS) {
      return 'cooldown' as const;
    }

    const [claim] = await tx
      .insert(clubEmpireShopAdClaims)
      .values({
        transactionId,
        appUserId,
        cashAmount: TEST_AD_REWARD_CASH,
        rewardDay: now.toISOString().slice(0, 10),
        createdAt: now,
      })
      .onConflictDoNothing()
      .returning({ transactionId: clubEmpireShopAdClaims.transactionId });
    return claim ? 'credited' as const : 'duplicate' as const;
  });
  if (result === 'missing') return res.json({ received: true, ignored: true });
  return res.json({ received: true, ignored: result !== 'credited' });
  };
}

router.get('/shop/webhook/admob', createAdMobSsvHandler());

async function handleRevenueCatWebhook(
  req: Request,
  res: Response,
  productionOnly = false,
) {
  const authorization = req.get('authorization') ?? '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  const event = req.body?.event;
  if (!event || typeof event !== 'object') {
    const authorized = productionOnly
      ? productionWebhookAuthorized(token)
      : (await sandboxWebhookAuthorized(token)) || productionWebhookAuthorized(token);
    if (!authorized) {
      return res.status(401).json({ error: 'Invalid webhook authorization.' });
    }
    return res.status(400).json({ error: 'Missing RevenueCat event.' });
  }

  const type = typeof event.type === 'string' ? event.type.toUpperCase() : '';
  const environment = typeof event.environment === 'string'
    ? event.environment.toUpperCase()
    : '';
  if (type === 'TRANSFER') return handleRevenueCatTransfer(req, res, event, token, environment, productionOnly);

  let validHeader = false;
  let testScope: StoreEnvironment | null = null;
  if (productionOnly) {
    validHeader = productionWebhookAuthorized(token);
    if (validHeader && type === 'TEST') testScope = 'PRODUCTION';
    if (validHeader && type !== 'TEST' && environment !== 'PRODUCTION') {
      return res.status(400).json({ error: 'Production webhook only accepts Production events.' });
    }
  } else if (type === 'TEST') {
    const [sandboxValid, productionValid] = await Promise.all([
      sandboxWebhookAuthorized(token),
      Promise.resolve(productionWebhookAuthorized(token)),
    ]);
    validHeader = sandboxValid || productionValid;
    testScope = productionValid ? 'PRODUCTION' : sandboxValid ? 'SANDBOX' : null;
  } else if (environment === 'SANDBOX') {
    validHeader = await sandboxWebhookAuthorized(token);
  } else if (environment === 'PRODUCTION') {
    validHeader = productionWebhookAuthorized(token);
  }
  if (!validHeader) return res.status(401).json({ error: 'Invalid webhook authorization.' });

  // RevenueCat's dashboard connection test is not a purchase. An authenticated
  // TEST records that RevenueCat can reach this server for that environment
  // (switch 4 of the live-purchase gate).
  if (type === 'TEST') {
    if (testScope) await recordWebhookHealth(testScope, 'test');
    return res.json({ received: true, test: true });
  }
  if (environment === 'PRODUCTION') await recordWebhookHealth('PRODUCTION', 'event');
  if (environment !== 'PRODUCTION' && !sandboxTestEconomyEnabled()) {
    // Emergency switch: the sandbox test economy is off. Answer 200 so
    // RevenueCat does not retry; nothing is stored or credited.
    (req.log ?? logger).info(
      { reason: 'sandbox_test_economy_off', eventType: type, environment },
      'RevenueCat sandbox event ignored',
    );
    return res.json({ received: true, ignored: true });
  }
  const store = typeof event.store === 'string' ? event.store.toUpperCase() : '';
  const appId = typeof event.app_id === 'string' ? event.app_id : '';
  const productId = typeof event.product_id === 'string' ? event.product_id : '';
  if (
    !revenueCatStoreMatchesEnvironment(environment, store, appId) ||
    !revenueCatProductMatchesStore(productId, store)
  ) {
    return res.json({ received: true, ignored: true });
  }
  if (!REVENUECAT_PURCHASE_EVENT_TYPES.has(type) && !REVENUECAT_REVERSAL_EVENT_TYPES.has(type)) {
    return res.json({ received: true, ignored: true });
  }
  if (type === 'CANCELLATION' && !revenueCatCancellationIsRefund(event)) {
    // Not a refund (or no reason given): never claw back cash or revoke Remove
    // Ads. Unexpected for consumables / a non-consumable, so make it visible.
    const cancelReason = typeof event.cancel_reason === 'string'
      ? event.cancel_reason.slice(0, 40)
      : null;
    logger.warn(
      { reason: 'cancellation_not_refund', eventType: type, cancelReason, environment, store, productId },
      'RevenueCat CANCELLATION without a refund cancel_reason ignored',
    );
    return res.json({ received: true, ignored: true });
  }
  // A verified paid event answered with 503 is only safe while RevenueCat keeps
  // retrying, so make every such case visible in the logs (no secrets/tokens).
  const retainForRetry = (reason: string, error: string) => {
    (req.log ?? logger).warn(
      { reason, eventType: type, environment, store, productId },
      'RevenueCat event retained for retry (503)',
    );
    return res.status(503).json({ error });
  };
  if (environment === 'PRODUCTION' && REVENUECAT_PURCHASE_EVENT_TYPES.has(type)) {
    const gate = await productionPurchaseGate(null);
    if (gate.reason && gate.reason !== 'update_required') {
      // Apple has already charged: a verified production purchase is ALWAYS
      // delivered. The gate only decides what the app offers before payment;
      // reaching here while it is closed needs the owner's attention.
      (req.log ?? logger).warn(
        { reason: 'production_event_while_inactive', gate: gate.reason, eventType: type, productId },
        'Verified production purchase received while live purchases are not active; delivering it',
      );
    }
  }

  const eventId = typeof event.id === 'string' ? event.id : '';
  const transactionId = typeof event.transaction_id === 'string' ? event.transaction_id : '';
  const appUserId = typeof event.app_user_id === 'string' ? event.app_user_id : '';
  const pack = findCashShopPack(productId);
  const purchasedAtMs = event.purchased_at_ms;
  const eventTimestampMs = event.event_timestamp_ms ?? purchasedAtMs;
  if (!eventId || eventId.length > 180 || !transactionId || transactionId.length > 255 ||
      !appUserId || appUserId.length > 180 ||
      !Number.isSafeInteger(eventTimestampMs) || eventTimestampMs <= 0 ||
      eventTimestampMs > Date.now() + 60_000 ||
      (REVENUECAT_PURCHASE_EVENT_TYPES.has(type) &&
        (!Number.isSafeInteger(purchasedAtMs) || purchasedAtMs <= 0 ||
          purchasedAtMs > Date.now() + 60_000))) {
    return res.status(400).json({ error: 'RevenueCat purchase event is incomplete or unknown.' });
  }

  const [wallet] = await db
    .select({ appUserId: clubEmpireShopWallets.appUserId, environment: clubEmpireShopWallets.environment })
    .from(clubEmpireShopWallets)
    .where(eq(clubEmpireShopWallets.appUserId, appUserId))
    .limit(1);
  if (!wallet) {
    return retainForRetry('wallet_missing', 'Purchase identity is not available yet; retry delivery.');
  }
  const eventEnvironment = environment as StoreEnvironment;
  // Test economy isolation: a sandbox event never touches a PRODUCTION wallet.
  const refuseSandboxForProductionWallet = () => {
    (req.log ?? logger).warn(
      { reason: 'sandbox_event_for_production_wallet', eventType: type, store, productId },
      'Sandbox event for a production wallet ignored',
    );
    return res.json({ received: true, ignored: true });
  };
  if (eventEnvironment === 'SANDBOX' && wallet.environment === 'PRODUCTION') return refuseSandboxForProductionWallet();

  const occurredAt = new Date(eventTimestampMs);
  if (AD_FREE_PRODUCT_IDS.has(productId)) {
    const originalTransactionId = typeof event.original_transaction_id === 'string' && event.original_transaction_id
      ? event.original_transaction_id.slice(0, 255)
      : null;
    const outcome = await db.transaction(async (tx) => {
      const [locked] = await tx
        .select({ environment: clubEmpireShopWallets.environment })
        .from(clubEmpireShopWallets)
        .where(eq(clubEmpireShopWallets.appUserId, appUserId))
        .for('update')
        .limit(1);
      if (eventEnvironment === 'SANDBOX' && locked?.environment === 'PRODUCTION') return 'refused' as const;
      // The purchaser: Apple's original transaction (stable across restores),
      // else the transaction; a refund that only carries a transaction id
      // reuses the purchaser of the purchase with that transaction id.
      let purchaserKey = `${eventEnvironment}:${originalTransactionId ?? transactionId}`;
      const [knownOwner] = await tx.select({ key: clubEmpireShopAdFreeOwners.purchaserKey })
        .from(clubEmpireShopAdFreeOwners)
        .where(eq(clubEmpireShopAdFreeOwners.purchaserKey, purchaserKey)).limit(1);
      if (!knownOwner) {
        const [sameTransaction] = await tx.select({ key: clubEmpireShopWebhookEvents.purchaserKey })
          .from(clubEmpireShopWebhookEvents)
          .where(and(
            eq(clubEmpireShopWebhookEvents.transactionId, transactionId),
            eq(clubEmpireShopWebhookEvents.environment, eventEnvironment),
            isNotNull(clubEmpireShopWebhookEvents.purchaserKey),
          ))
          .limit(1);
        if (sameTransaction?.key) purchaserKey = sameTransaction.key;
      }
      await tx.insert(clubEmpireShopWebhookEvents).values({
        eventId,
        transactionId,
        appUserId,
        productId,
        eventType: type,
        environment,
        store,
        appId,
        occurredAt,
        purchaserKey,
      }).onConflictDoNothing();
      if (REVENUECAT_PURCHASE_EVENT_TYPES.has(type)) {
        if (!locked?.environment) {
          await tx.update(clubEmpireShopWallets).set({ environment: eventEnvironment })
            .where(eq(clubEmpireShopWallets.appUserId, appUserId));
        } else if (locked.environment !== eventEnvironment) {
          (req.log ?? logger).warn(
            { reason: 'production_event_for_sandbox_wallet', eventType: type, productId },
            'Paid production purchase on a sandbox-bound wallet; delivered',
          );
        }
        const [created] = await tx.insert(clubEmpireShopAdFreeOwners).values({
          purchaserKey,
          appUserId,
          environment: eventEnvironment,
          productId,
          originalAppUserId: appUserId,
          purchasedAt: occurredAt,
          ownerSince: occurredAt,
        }).onConflictDoNothing().returning({ purchaserKey: clubEmpireShopAdFreeOwners.purchaserKey });
        // A TRANSFER that RevenueCat delivered before this purchase event is applied now.
        if (created) await replayAdFreeOwnership(tx, eventEnvironment, [purchaserKey]);
      }
      return 'recorded' as const;
    });
    if (outcome === 'refused') return refuseSandboxForProductionWallet();
    // Remove Ads itself is granted by RevenueCat CustomerInfo; this only drives
    // the server-side refund signal and the ad-free sponsor bonus.
    return res.json({ received: true, ignored: true });
  }

  if (REVENUECAT_REVERSAL_EVENT_TYPES.has(type)) {
    let abuseFlag: RefundAbuseFlag | null = null;
    const reversal = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${transactionId}, 0))`);
      const [transaction] = await tx
        .select({
          appUserId: clubEmpireShopTransactions.appUserId,
          productId: clubEmpireShopTransactions.productId,
        })
        .from(clubEmpireShopTransactions)
        .where(eq(clubEmpireShopTransactions.transactionId, transactionId))
        .limit(1);
      if (transaction && (transaction.appUserId !== appUserId || transaction.productId !== productId)) {
        return 'mismatch';
      }

      const [savedEvent] = await tx
        .insert(clubEmpireShopWebhookEvents)
        .values({
          eventId,
          transactionId,
          appUserId,
          productId,
          eventType: type,
          environment,
          store,
          appId,
          occurredAt,
        })
        .onConflictDoNothing()
        .returning({ eventId: clubEmpireShopWebhookEvents.eventId });
      if (!savedEvent) return 'duplicate';
      // A refund that arrives before its purchase is kept in the event ledger;
      // the purchase applies it when it is recorded (no retry needed).
      if (!transaction) return 'before_purchase';
      abuseFlag = await reconcileRefundStateAndCheckAbuse(tx, transactionId);
      return 'recorded';
    });
    emitRefundAbuseFlag(abuseFlag);
    if (reversal === 'before_purchase') {
      (req.log ?? logger).info(
        { reason: 'refund_event_before_purchase', eventType: type, environment, store, productId },
        'RevenueCat refund event recorded before its purchase',
      );
    }
    return res.json({ received: true, ignored: reversal === 'duplicate' || reversal === 'mismatch' });
  }

  if (!pack) return res.json({ received: true, ignored: true });
  const credited = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${transactionId}, 0))`);
    const [lockedWallet] = await tx
      .select({ environment: clubEmpireShopWallets.environment })
      .from(clubEmpireShopWallets)
      .where(eq(clubEmpireShopWallets.appUserId, appUserId))
      .for('update')
      .limit(1);
    if (eventEnvironment === 'SANDBOX' && lockedWallet?.environment === 'PRODUCTION') return 'refused' as const;
    const [previous] = await tx
      .select({
        transactionId: clubEmpireShopTransactions.transactionId,
        appUserId: clubEmpireShopTransactions.appUserId,
        productId: clubEmpireShopTransactions.productId,
      })
      .from(clubEmpireShopTransactions)
      .where(eq(clubEmpireShopTransactions.transactionId, transactionId))
      .limit(1)
      .for('update');
    if (previous) {
      if (previous.appUserId !== appUserId || previous.productId !== productId) return 'mismatch';
      await tx.insert(clubEmpireShopWebhookEvents).values({
        eventId,
        transactionId,
        appUserId,
        productId,
        eventType: type,
        environment,
        store,
        appId,
        occurredAt,
      }).onConflictDoNothing();
      return 'duplicate';
    }

    const [quote] = await tx
      .select({
        id: clubEmpireShopQuotes.id,
        cashAmount: clubEmpireShopQuotes.cashAmount,
        createdAt: clubEmpireShopQuotes.createdAt,
      })
      .from(clubEmpireShopQuotes)
      .where(
        and(
          eq(clubEmpireShopQuotes.appUserId, appUserId),
          eq(clubEmpireShopQuotes.productId, productId),
          isNotNull(clubEmpireShopQuotes.attemptedAt),
          isNull(clubEmpireShopQuotes.consumedAt),
          isNull(clubEmpireShopQuotes.cancelledAt),
        ),
      )
      .limit(1)
      .for('update');
    // Never acknowledge a paid event we have not retained. RevenueCat must retry.
    if (!quote || purchasedAtMs < quote.createdAt.getTime()) return 'pending';

    // Bind the wallet to the verified environment of its first purchase.
    if (!lockedWallet?.environment) {
      await tx.update(clubEmpireShopWallets).set({ environment: eventEnvironment })
        .where(eq(clubEmpireShopWallets.appUserId, appUserId));
    } else if (lockedWallet.environment !== eventEnvironment) {
      // Only PRODUCTION into a SANDBOX wallet can reach here: Apple charged, so deliver.
      (req.log ?? logger).warn(
        { reason: 'production_event_for_sandbox_wallet', eventType: type, productId },
        'Paid production purchase on a sandbox-bound wallet; delivered',
      );
    }

    await tx.insert(clubEmpireShopWebhookEvents).values({
      eventId,
      transactionId,
      appUserId,
      productId,
      eventType: type,
      environment,
      store,
      appId,
      occurredAt,
    }).onConflictDoNothing();
    const [saved] = await tx
      .insert(clubEmpireShopTransactions)
      .values({
        eventId,
        transactionId,
        appUserId,
        productId,
        cashAmount: quote.cashAmount,
        quoteId: quote.id,
        lastEventAt: occurredAt,
      })
      .onConflictDoNothing()
      .returning({ transactionId: clubEmpireShopTransactions.transactionId });
    if (!saved) {
      const [duplicate] = await tx.select({ id: clubEmpireShopTransactions.transactionId })
        .from(clubEmpireShopTransactions)
        .where(eq(clubEmpireShopTransactions.transactionId, transactionId)).limit(1);
      return duplicate ? 'duplicate' : 'pending';
    }
    // Applies a refund (or reinstatement) that was delivered before this purchase.
    await reconcileRefundState(tx, transactionId);
    return 'credited';
  });

  if (credited === 'refused') return refuseSandboxForProductionWallet();
  if (credited === 'pending') {
    return retainForRetry('quote_missing', 'Purchase is awaiting its locked quote; retry delivery.');
  }
  return res.json({
    received: true,
    ignored: credited === 'duplicate' || credited === 'mismatch',
  });
}

/**
 * RevenueCat TRANSFER (docs: "A transfer of transactions and entitlements was
 * initiated between App User ID(s)", fields transferred_from/transferred_to;
 * environment only "Sometimes"). Sent when a customer restores purchases on
 * another App User ID (default transfer behaviour). Verified by the webhook
 * secret; it moves only Remove Ads ownership (never cash credits) from the
 * source wallets to the single known destination wallet, within one
 * environment, and only forward in time. Never driven by a client request.
 */
/**
 * Recomputes the current Remove Ads owner wallet of each purchaser by
 * replaying every applicable verified TRANSFER of the same store environment
 * in event-time order, starting from the wallet of the verified purchase.
 * Replaying (instead of applying each event once) makes the result
 * independent of webhook delivery order, duplicates and retries. Returns how
 * many purchasers changed wallet.
 */
async function replayAdFreeOwnership(tx: ShopTransactionExecutor, environment: StoreEnvironment, purchaserKeys: string[]) {
  if (!purchaserKeys.length) return 0;
  const owners = await tx.select().from(clubEmpireShopAdFreeOwners)
    .where(and(
      inArray(clubEmpireShopAdFreeOwners.purchaserKey, purchaserKeys),
      eq(clubEmpireShopAdFreeOwners.environment, environment),
    ))
    .orderBy(clubEmpireShopAdFreeOwners.purchaserKey)
    .for('update');
  if (!owners.length) return 0;
  const earliest = owners.reduce((min, row) => row.purchasedAt < min ? row.purchasedAt : min, owners[0].purchasedAt);
  const transfers = await tx.select({
    from: clubEmpireShopOwnershipTransfers.fromAppUserIds,
    to: clubEmpireShopOwnershipTransfers.toAppUserId,
    occurredAt: clubEmpireShopOwnershipTransfers.occurredAt,
  })
    .from(clubEmpireShopOwnershipTransfers)
    .where(and(
      eq(clubEmpireShopOwnershipTransfers.environment, environment),
      isNotNull(clubEmpireShopOwnershipTransfers.toAppUserId),
      gt(clubEmpireShopOwnershipTransfers.occurredAt, earliest),
    ))
    .orderBy(clubEmpireShopOwnershipTransfers.occurredAt, clubEmpireShopOwnershipTransfers.eventId);
  const parsed = transfers.map((row) => {
    let from: string[] = [];
    try { from = JSON.parse(row.from) as string[]; } catch { from = []; }
    return { from: new Set(from), to: row.to as string, occurredAt: row.occurredAt };
  });
  let changed = 0;
  for (const owner of owners) {
    let current = owner.originalAppUserId;
    let since = owner.purchasedAt;
    for (const transfer of parsed) {
      if (transfer.occurredAt <= owner.purchasedAt) continue;
      if (transfer.from.has(current) && transfer.to !== current) {
        current = transfer.to;
        since = transfer.occurredAt;
      }
    }
    if (current === owner.appUserId) continue;
    await tx.update(clubEmpireShopAdFreeOwners)
      .set({ appUserId: current, ownerSince: since, updatedAt: new Date() })
      .where(eq(clubEmpireShopAdFreeOwners.purchaserKey, owner.purchaserKey));
    await tx.update(clubEmpireShopWallets).set({ environment })
      .where(and(eq(clubEmpireShopWallets.appUserId, current), isNull(clubEmpireShopWallets.environment)));
    changed += 1;
  }
  return changed;
}

async function handleRevenueCatTransfer(
  req: Request,
  res: Response,
  event: Record<string, unknown>,
  token: string,
  environment: string,
  productionOnly: boolean,
) {
  const sandboxValid = productionOnly ? false : await sandboxWebhookAuthorized(token);
  const productionValid = productionWebhookAuthorized(token);
  let scope: StoreEnvironment | null = null;
  if (environment === 'PRODUCTION') scope = productionValid ? 'PRODUCTION' : null;
  else if (environment === 'SANDBOX') scope = sandboxValid ? 'SANDBOX' : null;
  else if (!environment) scope = productionValid ? 'PRODUCTION' : sandboxValid ? 'SANDBOX' : null;
  if (!scope) return res.status(401).json({ error: 'Invalid webhook authorization.' });
  if (scope === 'SANDBOX' && !sandboxTestEconomyEnabled()) return res.json({ received: true, ignored: true });

  const eventId = typeof event.id === 'string' ? event.id : '';
  const ids = (value: unknown) => Array.isArray(value)
    ? value.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 180).slice(0, 50)
    : [];
  const from = ids(event.transferred_from);
  const to = ids(event.transferred_to);
  const timestampMs = event.event_timestamp_ms;
  if (!eventId || eventId.length > 180 || !from.length || !to.length ||
      !Number.isSafeInteger(timestampMs) || (timestampMs as number) <= 0 ||
      (timestampMs as number) > Date.now() + 60_000) {
    return res.status(400).json({ error: 'RevenueCat transfer event is incomplete.' });
  }
  const occurredAt = new Date(timestampMs as number);
  const log = req.log ?? logger;

  const result = await db.transaction(async (tx) => {
    const [fresh] = await tx.insert(clubEmpireShopOwnershipTransfers)
      .values({ eventId, environment: scope, fromAppUserIds: JSON.stringify(from), toAppUserId: null, moved: 0, occurredAt })
      .onConflictDoNothing()
      .returning({ eventId: clubEmpireShopOwnershipTransfers.eventId });
    if (!fresh) return { moved: 0, reason: 'duplicate' };
    const destinations = await tx
      .select({ appUserId: clubEmpireShopWallets.appUserId, environment: clubEmpireShopWallets.environment })
      .from(clubEmpireShopWallets)
      .where(inArray(clubEmpireShopWallets.appUserId, to))
      .for('update');
    if (destinations.length !== 1) return { moved: 0, reason: 'transfer_destination_unknown' };
    const destination = destinations[0];
    if (destination.environment && destination.environment !== scope) {
      return { moved: 0, reason: 'transfer_environment_mismatch' };
    }
    const sources = from.filter((id) => id !== destination.appUserId);
    if (!sources.length) return { moved: 0, reason: 'transfer_no_source' };
    // Only now is the event applicable: it names one known destination wallet.
    await tx.update(clubEmpireShopOwnershipTransfers)
      .set({ toAppUserId: destination.appUserId })
      .where(eq(clubEmpireShopOwnershipTransfers.eventId, eventId));
    const candidates = await tx
      .select({ purchaserKey: clubEmpireShopAdFreeOwners.purchaserKey })
      .from(clubEmpireShopAdFreeOwners)
      .where(and(
        eq(clubEmpireShopAdFreeOwners.environment, scope),
        or(
          inArray(clubEmpireShopAdFreeOwners.appUserId, [...sources, destination.appUserId]),
          inArray(clubEmpireShopAdFreeOwners.originalAppUserId, sources),
        ),
      ));
    const moved = await replayAdFreeOwnership(tx, scope, candidates.map((row) => row.purchaserKey));
    await tx.update(clubEmpireShopOwnershipTransfers)
      .set({ moved })
      .where(eq(clubEmpireShopOwnershipTransfers.eventId, eventId));
    return { moved, reason: moved ? null : 'transfer_nothing_to_move' };
  });
  if (result.reason && result.reason !== 'duplicate') {
    log.info({ reason: result.reason, environment: scope }, 'RevenueCat TRANSFER moved no Remove Ads ownership');
  }
  return res.json({ received: true, ignored: result.moved === 0 });
}

router.post('/shop/webhook/revenuecat', (req, res) => handleRevenueCatWebhook(req, res));
router.post('/shop/webhook/revenuecat/production', (req, res) =>
  handleRevenueCatWebhook(req, res, true));

/**
 * Housekeeping: deletes reward nonces that expired more than `graceMs` ago.
 * Expired nonces can never be claimed (the SSV handler requires
 * expires_at > now) and nothing references them; cooldowns and duplicate
 * protection live in club_empire_shop_ad_claims. Returns the deleted count.
 */
export async function purgeExpiredAdNonces(now = new Date(), graceMs = 24 * 60 * 60 * 1000) {
  const deleted = await db
    .delete(clubEmpireShopAdNonces)
    .where(lt(clubEmpireShopAdNonces.expiresAt, new Date(now.getTime() - graceMs)))
    .returning({ nonce: clubEmpireShopAdNonces.nonce });
  return deleted.length;
}

/**
 * True when the sandbox and production RevenueCat webhook secrets are the same
 * value, which would let sandbox deliveries authenticate as production. Only
 * reported (logged at startup); enforcing it is an owner decision.
 */
export function revenueCatSecretsShareValue(env: NodeJS.ProcessEnv = process.env) {
  const sandbox = env.REVENUECAT_WEBHOOK_SECRET ?? '';
  const production = env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET ?? '';
  return constantTimeTextEquals(sandbox, production);
}

export default router;
