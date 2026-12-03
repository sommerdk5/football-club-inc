/**
 * Platform-free core of the anonymous shop session store (checked by
 * game/shopSession.check.ts; wired in components/shopApi.ts).
 *
 * Identity model: a shop session is { appUserId, token }. appUserId is the
 * server wallet id AND the RevenueCat App User ID, so every paid purchase,
 * AdMob SSV reward and refund adjustment belongs to that wallet on that API
 * server (database). The token only proves ownership of the wallet.
 *
 * Rules that keep paid purchases from being orphaned:
 * - Sessions are stored per API origin (EXPO_PUBLIC_DOMAIN). A staging session
 *   is never sent to production and vice versa; each origin keeps its own.
 * - A session is never deleted. When its origin answers 401 (the server has no
 *   wallet for this token), it is moved to that origin's `retired` list and a
 *   new session is created once. Retired sessions keep being synced (credits
 *   and refund adjustments), so if the wallet becomes reachable again (e.g. a
 *   temporarily misconfigured server), nothing paid to it is lost.
 * - Replacement only happens before a purchase flow starts (the caller then
 *   logs RevenueCat in with the new appUserId); never in the middle of one.
 * - Creation is serialised per origin, so concurrent callers cannot create
 *   two wallets and drop one.
 */

export type ShopSession = { appUserId: string; token: string };

export type ShopSessionStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

/** Pre-origin format: one session, origin unknown. Read once, never deleted. */
export const SHOP_SESSION_LEGACY_KEY = 'club-empire/shop/session/v1';
export const SHOP_SESSIONS_KEY = 'club-empire/shop/sessions/v2';
export const MAX_RETIRED_SHOP_SESSIONS = 5;

type OriginSessions = { current: ShopSession | null; retired: ShopSession[] };
type SessionStore = {
  version: 2;
  /** Origin that adopted the legacy v1 session (each legacy session is adopted once). */
  legacyAdoptedBy: string | null;
  origins: Record<string, OriginSessions>;
};

/** HTTP error from the shop API, carrying the status (401 = session not recognised). */
export class ShopHttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ShopHttpError';
    this.status = status;
  }
}

export function isShopUnauthorized(error: unknown) {
  return error instanceof ShopHttpError && error.status === 401;
}

/** Stable key for an API origin: host[:port], lower case, no scheme or trailing slash. */
export function normalizeShopOrigin(domain: string | null | undefined): string | null {
  const host = domain?.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '').toLowerCase();
  return host ? host : null;
}

export function parseShopSession(value: unknown): ShopSession | null {
  if (!value || typeof value !== 'object') return null;
  const { appUserId, token } = value as Partial<ShopSession>;
  return typeof appUserId === 'string' && typeof token === 'string' && appUserId && token
    ? { appUserId, token }
    : null;
}

function emptyStore(): SessionStore {
  return { version: 2, legacyAdoptedBy: null, origins: {} };
}

function parseStore(raw: string | null): SessionStore {
  if (!raw) return emptyStore();
  try {
    const parsed = JSON.parse(raw) as Partial<SessionStore>;
    if (parsed?.version !== 2 || !parsed.origins || typeof parsed.origins !== 'object') return emptyStore();
    const origins: Record<string, OriginSessions> = {};
    for (const [origin, entry] of Object.entries(parsed.origins)) {
      const retired = Array.isArray(entry?.retired)
        ? entry.retired.map(parseShopSession).filter((s): s is ShopSession => !!s)
        : [];
      origins[origin] = { current: parseShopSession(entry?.current), retired };
    }
    return {
      version: 2,
      legacyAdoptedBy: typeof parsed.legacyAdoptedBy === 'string' ? parsed.legacyAdoptedBy : null,
      origins,
    };
  } catch {
    return emptyStore();
  }
}

/**
 * Session manager for one API origin. Storage read errors propagate: they
 * must never lead to replacing a saved session.
 */
export function createShopSessionManager(
  storage: ShopSessionStorage,
  origin: string,
  createRemoteSession: () => Promise<ShopSession>,
) {
  let queue: Promise<unknown> = Promise.resolve();
  const exclusive = <T,>(run: () => Promise<T>): Promise<T> => {
    const next = queue.then(run, run);
    queue = next.catch(() => undefined);
    return next;
  };

  const load = async () => {
    const store = parseStore(await storage.getItem(SHOP_SESSIONS_KEY));
    let changed = false;
    if (!store.origins[origin]) {
      store.origins[origin] = { current: null, retired: [] };
      if (!store.legacyAdoptedBy) {
        const legacyRaw = await storage.getItem(SHOP_SESSION_LEGACY_KEY);
        let legacy: ShopSession | null = null;
        try { legacy = legacyRaw ? parseShopSession(JSON.parse(legacyRaw)) : null; } catch { legacy = null; }
        if (legacy) {
          // The v1 build stored no origin: the first origin that runs adopts it.
          // If it is not valid there, it is retired (kept), never deleted.
          store.origins[origin].current = legacy;
          store.legacyAdoptedBy = origin;
        }
      }
      changed = true;
    }
    return { store, entry: store.origins[origin], changed };
  };
  const save = (store: SessionStore) => storage.setItem(SHOP_SESSIONS_KEY, JSON.stringify(store));

  const sessions = () => exclusive(async () => {
    const { store, entry, changed } = await load();
    if (changed && entry.current) await save(store);
    return { current: entry.current, retired: [...entry.retired] };
  });

  const getExisting = async () => (await sessions()).current;

  const getOrCreate = () => exclusive(async () => {
    const { store, entry, changed } = await load();
    if (entry.current) {
      if (changed) await save(store);
      return entry.current;
    }
    const created = parseShopSession(await createRemoteSession());
    if (!created) throw new Error('Shop service returned an invalid session.');
    entry.current = created;
    await save(store);
    return created;
  });

  /** Moves `session` to the retired list if it is still this origin's current one. */
  const retire = (session: ShopSession) => exclusive(async () => {
    const { store, entry } = await load();
    if (entry.current?.token !== session.token) return false;
    entry.retired = [entry.current, ...entry.retired.filter((s) => s.token !== session.token)]
      .slice(0, MAX_RETIRED_SHOP_SESSIONS);
    entry.current = null;
    await save(store);
    return true;
  });

  /**
   * Runs `operation` with the current session (created if missing). If the
   * server answers 401, the session is retired and `operation` runs once more
   * with a fresh session. A second 401 propagates.
   */
  const withSession = async <T,>(operation: (session: ShopSession) => Promise<T>) => {
    const first = await getOrCreate();
    try {
      return { session: first, value: await operation(first) };
    } catch (error) {
      if (!isShopUnauthorized(error)) throw error;
      await retire(first);
      const second = await getOrCreate();
      return { session: second, value: await operation(second) };
    }
  };

  return { origin, sessions, getExisting, getOrCreate, retire, withSession };
}

export type ShopSessionManager = ReturnType<typeof createShopSessionManager>;

/**
 * Background sync over every session of the origin: the current one and all
 * retired ones (so credits paid to an older wallet are still collected). A 401
 * on the current session retires it without creating a new one; a failure of
 * a retired session is ignored. Errors of the current session propagate.
 */
export async function syncAllShopSessions(
  manager: ShopSessionManager,
  syncOne: (session: ShopSession, isCurrent: boolean) => Promise<void>,
) {
  const { current, retired } = await manager.sessions();
  for (const session of retired) {
    try { await syncOne(session, false); } catch { /* still unreachable: keep it for later */ }
  }
  if (!current) return;
  try {
    await syncOne(current, true);
  } catch (error) {
    if (isShopUnauthorized(error)) {
      await manager.retire(current);
      return;
    }
    throw error;
  }
}
