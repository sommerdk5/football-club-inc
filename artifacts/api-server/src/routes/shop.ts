import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
  verify as verifySignature,
} from 'node:crypto';
import { and, eq, gt, inArray, isNull } from 'drizzle-orm';
import { Router, type IRouter, type Request } from 'express';
import {
  TEST_AD_CREDIT_ID,
  TEST_AD_REWARD_CASH,
  findCashShopPack,
} from '@workspace/api-zod';
import {
  clubEmpireShopAdClaims,
  clubEmpireShopAdNonces,
  clubEmpireShopTransactions,
  clubEmpireShopWallets,
  clubEmpireShopWebhookSecrets,
  db,
} from '@workspace/db';

const router: IRouter = Router();
const AD_REWARD_NONCE_TTL_MS = 30 * 60 * 1000;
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
let cachedAdMobKeys: { expiresAt: number; keys: Map<number, string> } | null = null;

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function constantTimeTextEquals(left: string, right: string) {
  const leftBytes = Buffer.from(left, 'utf8');
  const rightBytes = Buffer.from(right, 'utf8');
  return leftBytes.length > 0 &&
    leftBytes.length === rightBytes.length &&
    timingSafeEqual(leftBytes, rightBytes);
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

async function getAdMobKeys() {
  if (cachedAdMobKeys && cachedAdMobKeys.expiresAt > Date.now()) {
    return cachedAdMobKeys.keys;
  }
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
  cachedAdMobKeys = { expiresAt: Date.now() + 60 * 60 * 1000, keys };
  return keys;
}

async function verifyAdMobCallback(req: Request) {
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
  const publicKey = (await getAdMobKeys()).get(keyId);
  if (!publicKey) return false;
  return verifySignature(
    'sha256',
    Buffer.from(signedContent, 'utf8'),
    { key: publicKey, dsaEncoding: 'der' },
    Buffer.from(signature, 'base64url'),
  );
}

router.post('/shop/session', async (_req, res) => {
  const appUserId = `ce_${randomUUID()}`;
  const token = randomBytes(32).toString('base64url');
  await db.insert(clubEmpireShopWallets).values({
    appUserId,
    tokenHash: hashToken(token),
  });
  res.status(201).json({ appUserId, token });
});

router.get('/shop/credits', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const credits = await db
    .select({
      transactionId: clubEmpireShopTransactions.transactionId,
      productId: clubEmpireShopTransactions.productId,
    })
    .from(clubEmpireShopTransactions)
    .where(
      and(
        eq(clubEmpireShopTransactions.appUserId, wallet.appUserId),
        isNull(clubEmpireShopTransactions.acknowledgedAt),
      ),
    );

  const adCredits = await db
    .select({ transactionId: clubEmpireShopAdClaims.transactionId })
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
      ...adCredits.map(({ transactionId }) => ({
        transactionId,
        productId: TEST_AD_CREDIT_ID,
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
    await db
      .update(clubEmpireShopTransactions)
      .set({ acknowledgedAt: new Date() })
      .where(
        and(
          eq(clubEmpireShopTransactions.appUserId, wallet.appUserId),
          inArray(clubEmpireShopTransactions.transactionId, transactionIds),
          isNull(clubEmpireShopTransactions.acknowledgedAt),
        ),
      );
    await db
      .update(clubEmpireShopAdClaims)
      .set({ acknowledgedAt: new Date() })
      .where(
        and(
          eq(clubEmpireShopAdClaims.appUserId, wallet.appUserId),
          inArray(clubEmpireShopAdClaims.transactionId, transactionIds),
          isNull(clubEmpireShopAdClaims.acknowledgedAt),
        ),
      );
  }
  return res.json({ acknowledged: transactionIds.length });
});

router.post('/shop/ads/nonce', async (req, res) => {
  const wallet = await getWalletFromRequest(req);
  if (!wallet) return res.status(401).json({ error: 'Shop session is invalid.' });

  const now = new Date();
  const [recentClaim] = await db
    .select({ transactionId: clubEmpireShopAdClaims.transactionId })
    .from(clubEmpireShopAdClaims)
    .where(
      and(
        eq(clubEmpireShopAdClaims.appUserId, wallet.appUserId),
        gt(clubEmpireShopAdClaims.createdAt, new Date(now.getTime() - 24 * 60 * 60 * 1000)),
      ),
    )
    .limit(1);
  if (recentClaim) {
    return res.status(429).json({ error: 'The optional ad reward is on its 24-hour cooldown.' });
  }

  const [existing] = await db
    .select({ nonce: clubEmpireShopAdNonces.nonce })
    .from(clubEmpireShopAdNonces)
    .where(
      and(
        eq(clubEmpireShopAdNonces.appUserId, wallet.appUserId),
        isNull(clubEmpireShopAdNonces.consumedAt),
        gt(clubEmpireShopAdNonces.expiresAt, now),
      ),
    )
    .limit(1);
  if (existing) return res.json({ appUserId: wallet.appUserId, nonce: existing.nonce });

  const nonce = randomBytes(32).toString('base64url');
  await db.insert(clubEmpireShopAdNonces).values({
    nonce,
    appUserId: wallet.appUserId,
    expiresAt: new Date(now.getTime() + AD_REWARD_NONCE_TTL_MS),
  });
  return res.status(201).json({ appUserId: wallet.appUserId, nonce });
});

router.get('/shop/webhook/admob', async (req, res) => {
  try {
    const valid = await verifyAdMobCallback(req);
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

  const [wallet] = await db
    .select({ appUserId: clubEmpireShopWallets.appUserId })
    .from(clubEmpireShopWallets)
    .where(eq(clubEmpireShopWallets.appUserId, appUserId))
    .limit(1);
  if (!wallet) return res.json({ received: true, ignored: true });

  const now = new Date();
  const [claimedNonce] = await db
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
  if (!claimedNonce) return res.json({ received: true, ignored: true });

  await db
    .insert(clubEmpireShopAdClaims)
    .values({
      transactionId,
      appUserId,
      cashAmount: TEST_AD_REWARD_CASH,
      rewardDay: now.toISOString().slice(0, 10),
    })
    .onConflictDoNothing();
  return res.json({ received: true });
});

router.post('/shop/webhook/revenuecat', async (req, res) => {
  const authorization = req.get('authorization') ?? '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  let validHeader = false;
  const configuredSecret = process.env.REVENUECAT_WEBHOOK_SECRET;
  if (configuredSecret) {
    validHeader = constantTimeTextEquals(token, configuredSecret);
  } else if (token) {
    const [secret] = await db
      .select()
      .from(clubEmpireShopWebhookSecrets)
      .where(eq(clubEmpireShopWebhookSecrets.provider, 'revenuecat'))
      .limit(1);
    const actualHash = Buffer.from(hashToken(token), 'hex');
    const expectedHash = Buffer.from(secret?.tokenHash ?? '0'.repeat(64), 'hex');
    validHeader =
      actualHash.length === expectedHash.length &&
      timingSafeEqual(actualHash, expectedHash);
  }
  if (!validHeader) return res.status(401).json({ error: 'Invalid webhook authorization.' });

  const event = req.body?.event;
  if (!event || typeof event !== 'object') {
    return res.status(400).json({ error: 'Missing RevenueCat event.' });
  }

  const type = event.type;
  const environment = event.environment;
  const store = event.store;
  const appId = typeof event.app_id === 'string' ? event.app_id : '';
  if (
    environment !== 'SANDBOX' ||
    store !== 'TEST_STORE' ||
    appId !== 'appd12e54454b' ||
    !['NON_RENEWING_PURCHASE', 'INITIAL_PURCHASE'].includes(type)
  ) {
    return res.json({ received: true, ignored: true });
  }

  const eventId = typeof event.id === 'string' ? event.id : '';
  const transactionId = typeof event.transaction_id === 'string' ? event.transaction_id : '';
  const appUserId = typeof event.app_user_id === 'string' ? event.app_user_id : '';
  const productId = typeof event.product_id === 'string' ? event.product_id : '';
  const pack = findCashShopPack(productId);
  if (!eventId || !transactionId || !appUserId || !pack) {
    return res.status(400).json({ error: 'RevenueCat purchase event is incomplete or unknown.' });
  }

  const [wallet] = await db
    .select({ appUserId: clubEmpireShopWallets.appUserId })
    .from(clubEmpireShopWallets)
    .where(eq(clubEmpireShopWallets.appUserId, appUserId))
    .limit(1);
  if (!wallet) return res.json({ received: true, ignored: true });

  await db
    .insert(clubEmpireShopTransactions)
    .values({
      eventId,
      transactionId,
      appUserId,
      productId,
      cashAmount: pack.cash,
    })
    .onConflictDoNothing();

  return res.json({ received: true });
});

export default router;
