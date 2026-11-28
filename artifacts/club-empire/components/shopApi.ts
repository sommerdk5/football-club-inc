import AsyncStorage from '@react-native-async-storage/async-storage';

const SHOP_SESSION_KEY = 'club-empire/shop/session/v1';

export type ShopSession = {
  appUserId: string;
  token: string;
};

export type PendingShopCredit = {
  transactionId: string;
  productId: string;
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

export async function getShopSession(): Promise<ShopSession> {
  const saved = await AsyncStorage.getItem(SHOP_SESSION_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved) as Partial<ShopSession>;
      if (typeof parsed.appUserId === 'string' && typeof parsed.token === 'string') {
        return { appUserId: parsed.appUserId, token: parsed.token };
      }
    } catch {
      // Discard malformed local session data and create a new anonymous session.
    }
  }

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

/**
 * Pulls server-verified credits (store receipts and AdMob SSV rewards), applies each
 * one to the save and acknowledges only those that were saved. Returns the
 * product ids that were applied.
 */
export async function syncVerifiedCredits(
  session: ShopSession,
  apply: (transactionId: string, productId: string) => Promise<boolean>,
  isKnownProduct: (productId: string) => boolean,
): Promise<string[]> {
  const response = await shopRequest<{ credits: PendingShopCredit[] }>('/credits', session);
  const acknowledged: string[] = [];
  const applied: string[] = [];
  for (const credit of response.credits ?? []) {
    if (!isKnownProduct(credit.productId)) continue;
    if (await apply(credit.transactionId, credit.productId)) {
      acknowledged.push(credit.transactionId);
      applied.push(credit.productId);
    }
  }
  if (acknowledged.length) {
    await shopRequest('/credits/ack', session, {
      method: 'POST',
      body: JSON.stringify({ transactionIds: acknowledged }),
    });
  }
  return applied;
}
