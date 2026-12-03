import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
  verify as verifySignature,
} from 'node:crypto';
import { and, desc, eq, gt, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm';
import { Router, type IRouter, type Request, type Response } from 'express';
import {
  TEST_AD_CREDIT_ID,
  TEST_AD_REWARD_CASH,
  calculateCashShopReward,
  findCashShopPack,
} from '@workspace/api-zod';
import {
  clubEmpireShopAdClaims,
  clubEmpireShopAdNonces,
  clubEmpireShopQuotes,
  clubEmpireShopTransactions,
  clubEmpireShopWallets,
  clubEmpireShopWebhookEvents,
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
const REVENUECAT_REVERSAL_EVENT_TYPES = new Set([
  'CANCELLATION',
  'REFUND_REVERSED',
]);
// Remove Ads is a non-consumable: RevenueCat reports it as INITIAL_PURCHASE or
// NON_RENEWING_PURCHASE. Either grants (and a later refund revokes) eligibility.
const AD_FREE_GRANT_EVENT_TYPES = new Set(['INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE', 'REFUND_REVERSED']);
const REVERSAL_ID_PATTERN = /^refund_[0-9a-f]{40}$/;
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

/**
 * Owner decision: once ENABLE_APPLE_PRODUCTION_PURCHASES=true, this server only
 * credits real App Store production purchases. Sandbox/TestFlight and
 * RevenueCat Test Store events are acknowledged but never credit. This reads
 * the flag alone (fail closed): a missing production secret must not reopen
 * sandbox crediting on a production server.
 */
export function sandboxCreditsAccepted() {
  return process.env.ENABLE_APPLE_PRODUCTION_PURCHASES !== 'true';
}

/**
 * Stable, save-safe identifier for the clawback of one refunded credit. The
 * client stores it in its receipt history (max 255 chars per id), so it is a
 * fixed-length digest of the store transaction id rather than the id itself.
 */
export function shopReversalId(transactionId: string) {
  return `refund_${createHash('sha256').update(transactionId, 'utf8').digest('hex').slice(0, 40)}`;
}

function appleProductionPurchaseGateConfigured() {
  return process.env.ENABLE_APPLE_PRODUCTION_PURCHASES === 'true' &&
    Boolean(process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET);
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

async function latestAdFreeEntitlementEvent(appUserId: string, tx: ShopQueryExecutor = db) {
  const environmentFilter = appleProductionPurchaseGateConfigured()
    ? and(
      eq(clubEmpireShopWebhookEvents.environment, 'PRODUCTION'),
      eq(clubEmpireShopWebhookEvents.store, 'APP_STORE'),
      eq(clubEmpireShopWebhookEvents.appId, REVENUECAT_APPLE_APP_ID),
      eq(clubEmpireShopWebhookEvents.productId, APPLE_AD_FREE_PRODUCT_ID),
    )
    : or(
      and(
        eq(clubEmpireShopWebhookEvents.environment, 'SANDBOX'),
        eq(clubEmpireShopWebhookEvents.store, 'APP_STORE'),
        eq(clubEmpireShopWebhookEvents.appId, REVENUECAT_APPLE_APP_ID),
        eq(clubEmpireShopWebhookEvents.productId, APPLE_AD_FREE_PRODUCT_ID),
      ),
      and(
        eq(clubEmpireShopWebhookEvents.environment, 'SANDBOX'),
        eq(clubEmpireShopWebhookEvents.store, 'TEST_STORE'),
        eq(clubEmpireShopWebhookEvents.appId, REVENUECAT_TEST_STORE_APP_ID),
        eq(clubEmpireShopWebhookEvents.productId, TEST_AD_FREE_PRODUCT_ID),
      ),
    );
  const [event] = await tx
    .select({
      eventType: clubEmpireShopWebhookEvents.eventType,
      occurredAt: clubEmpireShopWebhookEvents.occurredAt,
    })
    .from(clubEmpireShopWebhookEvents)
    .where(and(
      eq(clubEmpireShopWebhookEvents.appUserId, appUserId),
      environmentFilter,
      inArray(clubEmpireShopWebhookEvents.eventType, [
        ...AD_FREE_GRANT_EVENT_TYPES,
        ...REVENUECAT_REVERSAL_EVENT_TYPES,
      ]),
    ))
    .orderBy(desc(clubEmpireShopWebhookEvents.occurredAt), desc(clubEmpireShopWebhookEvents.receivedAt))
    .limit(1);
  return event;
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
router.get('/shop/status', async (_req, res) => {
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
      reversalAcknowledgedAt: clubEmpireShopTransactions.reversalAcknowledgedAt,
    })
      .from(clubEmpireShopTransactions).limit(0);
    await db.select({ eventId: clubEmpireShopWebhookEvents.eventId })
      .from(clubEmpireShopWebhookEvents).limit(0);
    schemaReady = true;
  } catch {
    // Publishing, not startup DDL, owns schema changes.
  }
  const webhookConfigured = Boolean(process.env.REVENUECAT_WEBHOOK_SECRET);
  const appleProductionPurchasesEnabled =
    schemaReady && appleProductionPurchaseGateConfigured();
  return res.status(schemaReady && webhookConfigured ? 200 : 503).json({
    protocol: 'locked-cash-v1',
    sandboxOnly: !appleProductionPurchasesEnabled,
    schemaReady,
    webhookConfigured,
    appleProductionPurchasesEnabled,
    sandboxCreditsAccepted: sandboxCreditsAccepted(),
    ready: schemaReady && webhookConfigured,
  });
});

router.post('/shop/quotes', shopRateLimiters.quote, async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });
  if (!process.env.REVENUECAT_WEBHOOK_SECRET) {
    return res.status(503).json({ error: 'Cash purchases are paused until the RevenueCat webhook is secured.' });
  }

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
      await tx
        .update(clubEmpireShopTransactions)
        .set({ acknowledgedAt })
        .where(
          and(
            eq(clubEmpireShopTransactions.appUserId, wallet.appUserId),
            inArray(clubEmpireShopTransactions.transactionId, transactionIds),
            isNull(clubEmpireShopTransactions.acknowledgedAt),
            // A credit refunded after the client fetched it is still
            // acknowledged: the client saved the cash, so the refund must now
            // be clawed back through /shop/reversals instead of being lost.
          ),
        );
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
  return res.json({ acknowledged: transactionIds.length });
});

function pendingReversalConditions(appUserId: string) {
  return and(
    eq(clubEmpireShopTransactions.appUserId, appUserId),
    isNotNull(clubEmpireShopTransactions.acknowledgedAt),
    isNotNull(clubEmpireShopTransactions.reversedAt),
    isNull(clubEmpireShopTransactions.reversalAcknowledgedAt),
  );
}

/**
 * Refunds of credits the client already claimed. The client subtracts each
 * cashAmount (never below 0), records reversalId in its save's receipt
 * history (so a replay is a no-op), saves, then acknowledges. adFreeRevoked
 * is true when this wallet's latest verified Remove Ads event is a refund.
 */
router.get('/shop/reversals', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const [rows, entitlementEvent] = await Promise.all([
    db
      .select({
        transactionId: clubEmpireShopTransactions.transactionId,
        productId: clubEmpireShopTransactions.productId,
        cashAmount: clubEmpireShopTransactions.cashAmount,
      })
      .from(clubEmpireShopTransactions)
      .where(pendingReversalConditions(wallet.appUserId)),
    latestAdFreeEntitlementEvent(wallet.appUserId),
  ]);
  return res.json({
    reversals: rows.map((row) => ({
      reversalId: shopReversalId(row.transactionId),
      transactionId: row.transactionId,
      productId: row.productId,
      cashAmount: row.cashAmount,
    })),
    adFreeRevoked: entitlementEvent?.eventType === 'CANCELLATION',
  });
});

router.post('/shop/reversals/ack', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const reversalIds: unknown = req.body?.reversalIds;
  if (
    !Array.isArray(reversalIds) ||
    reversalIds.length > 50 ||
    !reversalIds.every((id) => typeof id === 'string' && REVERSAL_ID_PATTERN.test(id))
  ) {
    return res.status(400).json({ error: 'Invalid reversal acknowledgement.' });
  }
  let acknowledged = 0;
  if (reversalIds.length) {
    const wanted = new Set(reversalIds as string[]);
    acknowledged = await db.transaction(async (tx) => {
      const pending = await tx
        .select({ transactionId: clubEmpireShopTransactions.transactionId })
        .from(clubEmpireShopTransactions)
        .where(pendingReversalConditions(wallet.appUserId))
        .for('update');
      const matched = pending
        .map((row) => row.transactionId)
        .filter((transactionId) => wanted.has(shopReversalId(transactionId)));
      if (!matched.length) return 0;
      const updated = await tx
        .update(clubEmpireShopTransactions)
        .set({ reversalAcknowledgedAt: new Date() })
        .where(and(
          pendingReversalConditions(wallet.appUserId),
          inArray(clubEmpireShopTransactions.transactionId, matched),
        ))
        .returning({ transactionId: clubEmpireShopTransactions.transactionId });
      return updated.length;
    });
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
  const [claim, entitlementEvent] = await Promise.all([
    latestAdClaim(wallet.appUserId),
    latestAdFreeEntitlementEvent(wallet.appUserId),
  ]);
  const adFreeEntitled = !!entitlementEvent && AD_FREE_GRANT_EVENT_TYPES.has(entitlementEvent.eventType);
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
      .select({ appUserId: clubEmpireShopWallets.appUserId })
      .from(clubEmpireShopWallets)
      .where(eq(clubEmpireShopWallets.appUserId, wallet.appUserId))
      .for('update')
      .limit(1);
    if (!lockedWallet) return { kind: 'missing' as const };

    const entitlementEvent = await latestAdFreeEntitlementEvent(wallet.appUserId, tx);
    if (!entitlementEvent || !AD_FREE_GRANT_EVENT_TYPES.has(entitlementEvent.eventType)) {
      return { kind: 'not_entitled' as const };
    }

    const recent = await latestAdClaim(wallet.appUserId, tx);
    if (recent && now.getTime() - recent.createdAt.getTime() < SPONSOR_REWARD_COOLDOWN_MS) {
      return { kind: 'cooldown' as const, createdAt: recent.createdAt };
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
  let validHeader = false;
  if (productionOnly) {
    validHeader = productionWebhookAuthorized(token);
    if (validHeader && type !== 'TEST' && environment !== 'PRODUCTION') {
      return res.status(400).json({ error: 'Production webhook only accepts Production events.' });
    }
  } else if (type === 'TEST') {
    const [sandboxValid, productionValid] = await Promise.all([
      sandboxWebhookAuthorized(token),
      Promise.resolve(productionWebhookAuthorized(token)),
    ]);
    validHeader = sandboxValid || productionValid;
  } else if (environment === 'SANDBOX') {
    validHeader = await sandboxWebhookAuthorized(token);
  } else if (environment === 'PRODUCTION') {
    validHeader = productionWebhookAuthorized(token);
  }
  if (!validHeader) return res.status(401).json({ error: 'Invalid webhook authorization.' });

  // RevenueCat's dashboard connection test is not a purchase.
  if (type === 'TEST') return res.json({ received: true, test: true });
  if (!sandboxCreditsAccepted() && environment !== 'PRODUCTION') {
    // Production server: sandbox, TestFlight and Test Store events never credit
    // or change entitlements. Answer 200 so RevenueCat does not retry forever.
    (req.log ?? logger).info(
      { reason: 'sandbox_event_on_production_server', eventType: type, environment },
      'RevenueCat non-production event ignored',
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
  // A verified paid event answered with 503 is only safe while RevenueCat keeps
  // retrying, so make every such case visible in the logs (no secrets/tokens).
  const retainForRetry = (reason: string, error: string) => {
    (req.log ?? logger).warn(
      { reason, eventType: type, environment, store, productId },
      'RevenueCat event retained for retry (503)',
    );
    return res.status(503).json({ error });
  };
  if (
    environment === 'PRODUCTION' &&
    REVENUECAT_PURCHASE_EVENT_TYPES.has(type) &&
    productId !== APPLE_AD_FREE_PRODUCT_ID &&
    !appleProductionPurchaseGateConfigured()
  ) {
    return retainForRetry('production_purchases_disabled', 'Apple production purchases are disabled.');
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
    .select({ appUserId: clubEmpireShopWallets.appUserId })
    .from(clubEmpireShopWallets)
    .where(eq(clubEmpireShopWallets.appUserId, appUserId))
    .limit(1);
  if (!wallet) {
    return retainForRetry('wallet_missing', 'Purchase identity is not available yet; retry delivery.');
  }

  const occurredAt = new Date(eventTimestampMs);
  if (AD_FREE_PRODUCT_IDS.has(productId)) {
    await db.insert(clubEmpireShopWebhookEvents).values({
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
    // Remove Ads is granted only by RevenueCat CustomerInfo's active entitlement.
    return res.json({ received: true, ignored: true });
  }

  if (REVENUECAT_REVERSAL_EVENT_TYPES.has(type)) {
    const reversal = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${transactionId}, 0))`);
      const [transaction] = await tx
        .select({
          appUserId: clubEmpireShopTransactions.appUserId,
          productId: clubEmpireShopTransactions.productId,
          quoteId: clubEmpireShopTransactions.quoteId,
          lastEventAt: clubEmpireShopTransactions.lastEventAt,
          acknowledgedAt: clubEmpireShopTransactions.acknowledgedAt,
          reversalAcknowledgedAt: clubEmpireShopTransactions.reversalAcknowledgedAt,
        })
        .from(clubEmpireShopTransactions)
        .where(eq(clubEmpireShopTransactions.transactionId, transactionId))
        .limit(1)
        .for('update');
      if (!transaction) return 'pending';
      if (transaction.appUserId !== appUserId || transaction.productId !== productId) {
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

      if (!transaction.lastEventAt || occurredAt.getTime() >= transaction.lastEventAt.getTime()) {
        await tx.update(clubEmpireShopTransactions)
          .set({
            lastEventAt: occurredAt,
            reversedAt: type === 'CANCELLATION' ? occurredAt : null,
          })
          .where(eq(clubEmpireShopTransactions.transactionId, transactionId));
        if (type === 'CANCELLATION' && !transaction.acknowledgedAt && transaction.quoteId) {
          // Refunded before the client claimed it: /shop/credits withholds the
          // credit, and its quote is closed so it cannot block the next
          // purchase of this pack. Claimed credits are clawed back through
          // /shop/reversals instead.
          await tx.update(clubEmpireShopQuotes)
            .set({ cancelledAt: occurredAt })
            .where(and(
              eq(clubEmpireShopQuotes.id, transaction.quoteId),
              isNull(clubEmpireShopQuotes.consumedAt),
              isNull(clubEmpireShopQuotes.cancelledAt),
            ));
        }
        if (type === 'REFUND_REVERSED' && transaction.reversalAcknowledgedAt) {
          return 'restored_after_clawback';
        }
      }
      return 'recorded';
    });
    if (reversal === 'pending') {
      return retainForRetry('reversal_awaiting_purchase', 'Refund status is awaiting its verified purchase; retry delivery.');
    }
    if (reversal === 'mismatch') return res.json({ received: true, ignored: true });
    if (reversal === 'restored_after_clawback') {
      // The client already removed this cash and it is not re-credited
      // automatically; logged so support can re-grant it manually.
      (req.log ?? logger).warn(
        { reason: 'refund_reversed_after_clawback', eventType: type, environment, store, productId },
        'RevenueCat refund reversed after the client applied its clawback',
      );
    }
    return res.json({ received: true, ignored: reversal === 'duplicate' });
  }

  if (!pack) return res.json({ received: true, ignored: true });
  const credited = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${transactionId}, 0))`);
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

    const [latestReversal] = await tx
      .select({
        eventType: clubEmpireShopWebhookEvents.eventType,
        occurredAt: clubEmpireShopWebhookEvents.occurredAt,
      })
      .from(clubEmpireShopWebhookEvents)
      .where(and(
        eq(clubEmpireShopWebhookEvents.transactionId, transactionId),
        inArray(clubEmpireShopWebhookEvents.eventType, [...REVENUECAT_REVERSAL_EVENT_TYPES]),
      ))
      .orderBy(desc(clubEmpireShopWebhookEvents.occurredAt), desc(clubEmpireShopWebhookEvents.receivedAt))
      .limit(1);
    if (latestReversal?.eventType === 'CANCELLATION') return 'reversed';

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

    return 'credited';
  });

  if (credited === 'pending') {
    return retainForRetry('quote_missing', 'Purchase is awaiting its locked quote; retry delivery.');
  }
  return res.json({
    received: true,
    ignored: credited === 'duplicate' || credited === 'mismatch' || credited === 'reversed',
  });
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
