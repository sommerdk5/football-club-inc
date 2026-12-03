import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { getAppleStoreEnvironment } from '@workspace/apple-store-environment';
import { SAVE_KEY } from '@/game/savePersistence';
import {
  clawbackAmountFromSaveJson,
  syncAdjustmentsCore,
  syncCreditsCore,
  type ShopAdFreeSignal,
  type ShopLedgerApply,
  type ShopRequest,
} from '@/game/shopSyncCore';
import {
  createShopSessionManager,
  normalizeShopOrigin,
  ShopHttpError,
  shopSessionSlot,
  walletBoundToOtherEnvironment,
  type ShopSession,
  type ShopSessionManager,
  type ShopStoreEnvironment,
} from '@/game/shopSessionCore';

export type { ShopSession } from '@/game/shopSessionCore';
export type PendingShopCredit = {
  transactionId: string;
  productId: string;
  cashAmount: number;
};

export type CashShopQuote = {
  quoteId: string;
  productId: string;
  cashAmount: number;
  attemptedAt: string | null;
};

export type PendingCashShopAttempt = {
  quoteId: string;
  productId: string;
  attemptedAt: string;
};

export type PendingCashShopState = {
  quotes: PendingCashShopAttempt[];
  cashPurchasesReady: boolean;
};

export type ShopPurchaseStatus = {
  schemaReady: boolean;
  webhookConfigured: boolean;
  appleProductionPurchasesEnabled: boolean;
  /** Why live purchases are off (e.g. 'update_required' for an app older than the minimum). */
  productionPurchasesBlockedReason?: string | null;
  minAppVersion?: string | null;
  /** false when the owner paused the sandbox (TestFlight / App Review) test economy. */
  sandboxTestEconomy?: boolean;
};

/**
 * Sent on every shop request. The server only offers live purchases to app
 * versions at or above the owner's activation minimum, and refuses quotes
 * from older versions (1.1.0 sends no header) before the Apple sheet opens.
 */
export const SHOP_APP_VERSION_HEADER = 'x-club-empire-app-version';
const appVersion = Constants.expoConfig?.version ?? null;

function shopOrigin() {
  const origin = normalizeShopOrigin(process.env.EXPO_PUBLIC_DOMAIN);
  if (!origin) throw new Error('The shop service is not available in this build.');
  return origin;
}

function shopBaseUrl() {
  return `https://${shopOrigin()}/api/shop`;
}

export async function shopRequest<T>(
  path: string,
  session?: ShopSession,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${shopBaseUrl()}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
      ...(appVersion ? { [SHOP_APP_VERSION_HEADER]: appVersion } : {}),
      ...init.headers,
    },
  });

  let result: unknown = null;
  try {
    result = await response.json();
  } catch {
    // A non-JSON response is surfaced below using the HTTP status.
  }
  if (!response.ok) {
    const message =
      result && typeof result === 'object' && 'error' in result && typeof result.error === 'string'
        ? result.error
        : `Shop service returned ${response.status}.`;
    throw new ShopHttpError(response.status, message);
  }
  return result as T;
}

async function createRemoteShopSession(): Promise<ShopSession> {
  const created = await shopRequest<ShopSession>('/session', undefined, { method: 'POST' });
  if (
    typeof created?.appUserId !== 'string' ||
    typeof created?.token !== 'string' ||
    !created.appUserId.startsWith('ce_')
  ) {
    throw new Error('Shop service returned an invalid session.');
  }
  return created;
}

let storeEnvironmentPromise: Promise<ShopStoreEnvironment> | null = null;
/**
 * The build's store environment, read once from the native module. Anything
 * but a verified sandbox receipt (unknown, Android, Expo Go) uses the
 * production slot, exactly like before per-environment slots existed.
 */
export function shopStoreEnvironment(): Promise<ShopStoreEnvironment> {
  storeEnvironmentPromise ??= getAppleStoreEnvironment()
    .then((env): ShopStoreEnvironment => (env === 'sandbox' ? 'sandbox' : 'production'))
    .catch((): ShopStoreEnvironment => 'production');
  return storeEnvironmentPromise;
}

// One manager per API origin and store environment: sessions are stored per
// slot (see game/shopSessionCore.ts). Only the production slot of the production
// origin (LEGACY_SHOP_SESSION_ORIGINS) adopts the pre-origin v1 session; a
// staging/dev build or a sandbox slot always starts its own wallet.
const managers = new Map<string, ShopSessionManager>();
export function shopSessionManagerFor(environment: ShopStoreEnvironment): ShopSessionManager {
  const slot = shopSessionSlot(shopOrigin(), environment);
  let manager = managers.get(slot);
  if (!manager) {
    manager = createShopSessionManager(AsyncStorage, slot, createRemoteShopSession);
    managers.set(slot, manager);
  }
  return manager;
}

/** The session manager of the running build's store environment. */
export async function shopSessionManager(): Promise<ShopSessionManager> {
  return shopSessionManagerFor(await shopStoreEnvironment());
}

/** Every slot of this API origin (background sync drains all of them). */
export function allShopSessionManagers(): ShopSessionManager[] {
  return (['production', 'sandbox'] as const).map((environment) => shopSessionManagerFor(environment));
}

/** This build's saved anonymous shop session, without creating one. */
export async function getExistingShopSession(): Promise<ShopSession | null> {
  return (await shopSessionManager()).getExisting();
}

/** This build's session, created if missing (never validated: no extra request). */
export async function getShopSession(): Promise<ShopSession> {
  return (await shopSessionManager()).getOrCreate();
}

/**
 * This build's session, confirmed by the server. If the server does not
 * recognise it (401), it is retired (kept and still synced) and replaced once.
 * If the server bound it to the other store environment (a TestFlight wallet
 * on an App Store install, or the reverse), it is retired the same way, since
 * the server would refuse its quotes. Call this BEFORE configuring RevenueCat
 * or starting a purchase, so the RevenueCat App User ID always equals the
 * wallet the quote is locked to.
 */
export async function getVerifiedShopSession(
  storeEnvironment?: ShopStoreEnvironment,
): Promise<ShopSession> {
  const environment = storeEnvironment ?? await shopStoreEnvironment();
  const manager = shopSessionManagerFor(environment);
  const { session, value } = await manager.withSession((candidate) =>
    shopRequest<{ walletEnvironment?: unknown }>('/quotes/pending', candidate));
  if (!walletBoundToOtherEnvironment(value?.walletEnvironment, environment)) return session;
  await manager.retire(session);
  const { session: fresh } = await manager.withSession((candidate) =>
    shopRequest<unknown>('/quotes/pending', candidate));
  return fresh;
}

export async function getShopPurchaseStatus(): Promise<ShopPurchaseStatus> {
  const status = await shopRequest<ShopPurchaseStatus>('/status');
  if (
    !status ||
    (status.sandboxTestEconomy !== undefined && typeof status.sandboxTestEconomy !== 'boolean') ||
    typeof status.schemaReady !== 'boolean' ||
    typeof status.webhookConfigured !== 'boolean' ||
    typeof status.appleProductionPurchasesEnabled !== 'boolean'
  ) {
    throw new Error('The shop service returned invalid purchase settings.');
  }
  return status;
}

export async function createCashShopQuote(
  session: ShopSession,
  productId: string,
  referenceRate: number,
  storeEnvironment?: ShopStoreEnvironment,
): Promise<CashShopQuote> {
  const quote = await shopRequest<CashShopQuote>('/quotes', session, {
    method: 'POST',
    body: JSON.stringify({
      productId,
      referenceRate,
      storeEnvironment: storeEnvironment ?? await shopStoreEnvironment(),
    }),
  });
  if (
    !quote ||
    typeof quote.quoteId !== 'string' ||
    quote.quoteId.length > 36 ||
    quote.productId !== productId ||
    !Number.isSafeInteger(quote.cashAmount) ||
    quote.cashAmount < 1 ||
    (quote.attemptedAt !== null && typeof quote.attemptedAt !== 'string')
  ) {
    throw new Error('The shop service returned an invalid cash quote.');
  }
  return quote;
}

export async function verifyCashShopQuote(
  session: ShopSession,
  quoteId: string,
  productId: string,
  storeEnvironment?: ShopStoreEnvironment,
): Promise<CashShopQuote> {
  const quote = await shopRequest<CashShopQuote>('/quotes/verify', session, {
    method: 'POST',
    body: JSON.stringify({
      quoteId,
      productId,
      storeEnvironment: storeEnvironment ?? await shopStoreEnvironment(),
    }),
  });
  if (
    !quote ||
    quote.quoteId !== quoteId ||
    quote.productId !== productId ||
    !Number.isSafeInteger(quote.cashAmount) ||
    quote.cashAmount < 1 ||
    typeof quote.attemptedAt !== 'string'
  ) {
    throw new Error('The locked cash quote could not be verified.');
  }
  return quote;
}

export async function cancelCashShopQuote(
  session: ShopSession,
  quoteId: string,
): Promise<void> {
  await shopRequest<{ cancelled: boolean }>('/quotes/cancel', session, {
    method: 'POST',
    body: JSON.stringify({ quoteId }),
  });
}

export async function resetCashShopQuoteAttempt(
  session: ShopSession,
  quoteId: string,
): Promise<boolean> {
  const result = await shopRequest<{ reset: boolean }>('/quotes/reset-attempt', session, {
    method: 'POST',
    body: JSON.stringify({ quoteId }),
  });
  return result.reset === true;
}

export async function getPendingCashShopAttempts(
  session: ShopSession,
): Promise<PendingCashShopState> {
  const response = await shopRequest<PendingCashShopState>('/quotes/pending', session);
  if (
    !response ||
    !Array.isArray(response.quotes) ||
    typeof response.cashPurchasesReady !== 'boolean' ||
    !response.quotes.every((quote) =>
      quote &&
      typeof quote.quoteId === 'string' &&
      quote.quoteId.length === 36 &&
      typeof quote.productId === 'string' &&
      typeof quote.attemptedAt === 'string',
    )
  ) {
    throw new Error('The shop service returned invalid pending-purchase data.');
  }
  return response;
}

function sessionRequest(session: ShopSession): ShopRequest {
  return <T,>(path: string, body?: unknown) => shopRequest<T>(path, session, body === undefined
    ? {}
    : { method: 'POST', body: JSON.stringify(body) });
}

/**
 * Pulls server-verified credits (store receipts and AdMob SSV rewards), applies each
 * one to the save and acknowledges only those that were saved. Returns the
 * product ids that were applied.
 */
export async function syncVerifiedCredits(
  session: ShopSession,
  apply: (transactionId: string, productId: string, cashAmount: number) => Promise<boolean>,
  isKnownProduct: (productId: string) => boolean,
): Promise<string[]> {
  return syncCreditsCore(
    sessionRequest(session),
    (id, productId, cashAmount) => apply(id, productId, cashAmount),
    isKnownProduct,
  );
}

/** Reads how much an applied clawback removed, from the persisted save. */
async function readSavedClawback(clawbackId: string) {
  return clawbackAmountFromSaveJson(await AsyncStorage.getItem(SAVE_KEY), clawbackId);
}

/**
 * Pulls refund clawbacks/restorations of credits this save already claimed,
 * applies them in order (clawbacks clamped at 0, idempotent via the save's
 * receipt history), acknowledges what was saved and reports the verified
 * Remove Ads signal.
 */
export async function syncShopAdjustments(
  session: ShopSession,
  apply: ShopLedgerApply,
): Promise<{ applied: number; adFree: ShopAdFreeSignal }> {
  return syncAdjustmentsCore(sessionRequest(session), apply, readSavedClawback);
}
