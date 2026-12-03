import AsyncStorage from '@react-native-async-storage/async-storage';
import { SAVE_KEY } from '@/game/savePersistence';
import {
  clawbackAmountFromSaveJson,
  syncAdjustmentsCore,
  syncCreditsCore,
  type ShopAdFreeSignal,
  type ShopLedgerApply,
  type ShopRequest,
} from '@/game/shopSyncCore';

const SHOP_SESSION_KEY = 'club-empire/shop/session/v1';

export type ShopSession = {
  appUserId: string;
  token: string;
};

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
};

function shopBaseUrl() {
  const domain = process.env.EXPO_PUBLIC_DOMAIN?.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (!domain) throw new Error('The shop service is not available in this build.');
  return `https://${domain}/api/shop`;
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
    throw new Error(message);
  }
  return result as T;
}

/** The saved anonymous shop session, without creating one. */
export async function getExistingShopSession(): Promise<ShopSession | null> {
  // A storage read error propagates: it must never lead to replacing a saved session.
  const saved = await AsyncStorage.getItem(SHOP_SESSION_KEY);
  if (!saved) return null;
  try {
    const parsed = JSON.parse(saved) as Partial<ShopSession>;
    if (typeof parsed.appUserId === 'string' && typeof parsed.token === 'string') {
      return { appUserId: parsed.appUserId, token: parsed.token };
    }
  } catch {
    // Malformed local session data: treated as no session.
  }
  return null;
}

export async function getShopSession(): Promise<ShopSession> {
  const existing = await getExistingShopSession();
  if (existing) return existing;
  // Missing or malformed local session data: create a new anonymous session.

  const created = await shopRequest<ShopSession>('/session', undefined, { method: 'POST' });
  if (
    typeof created?.appUserId !== 'string' ||
    typeof created?.token !== 'string' ||
    !created.appUserId.startsWith('ce_')
  ) {
    throw new Error('Shop service returned an invalid session.');
  }
  await AsyncStorage.setItem(SHOP_SESSION_KEY, JSON.stringify(created));
  return created;
}

export async function getShopPurchaseStatus(): Promise<ShopPurchaseStatus> {
  const status = await shopRequest<ShopPurchaseStatus>('/status');
  if (
    !status ||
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
): Promise<CashShopQuote> {
  const quote = await shopRequest<CashShopQuote>('/quotes', session, {
    method: 'POST',
    body: JSON.stringify({ productId, referenceRate }),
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
): Promise<CashShopQuote> {
  const quote = await shopRequest<CashShopQuote>('/quotes/verify', session, {
    method: 'POST',
    body: JSON.stringify({ quoteId, productId }),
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
