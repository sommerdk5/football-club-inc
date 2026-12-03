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
 * - The pre-origin v1 session is a production wallet: only the production
 *   origin(s) adopt it; staging/dev always start their own (R11). The v1 key
 *   is never changed or deleted.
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

/** Pre-origin format (builds up to 1.1.0): one session, origin unknown. Never deleted or changed. */
export const SHOP_SESSION_LEGACY_KEY = 'club-empire/shop/session/v1';
export const SHOP_SESSIONS_KEY = 'club-empire/shop/sessions/v2';
/** Copies of an unreadable v2 store, kept before it is replaced (never read back automatically). */
export const SHOP_SESSIONS_UNREADABLE_KEY = 'club-empire/shop/sessions/v2/unreadable';
export const MAX_RETIRED_SHOP_SESSIONS = 5;
const MAX_UNREADABLE_COPIES = 3;

/**
 * API origins the pre-origin (v1) builds talked to. Every App Store/TestFlight
 * build up to 1.1.0 used the production API, so the v1 session is a production
 * wallet: ONLY these origins may adopt it (R11). Any other origin (staging,
 * dev) starts its own session and leaves the v1 key alone. If the production
 * API ever moves to another host that serves the same database, add that host
 * here BEFORE the first build that uses it.
 */
export const LEGACY_SHOP_SESSION_ORIGINS: readonly string[] = ['club-empire.replit.app'];

type OriginSessions = { current: ShopSession | null; retired: ShopSession[] };
type SessionStore = {
  version: 2;
  /**
   * Origin that owns the legacy v1 session. Since the R11 fix only a
   * LEGACY_SHOP_SESSION_ORIGINS origin is written here. Kept for diagnostics
   * and so that builds from 238e840 (which adopted into the first origin that
   * ran) do not adopt it into a non-production origin later.
   */
  legacyAdoptedBy: string | null;
  origins: Record<string, OriginSessions>;
};

/** HTTP error from the shop API, carrying the status (401 = session not recognised). */
/**
 * Store environment of the running build, as the native module reports it
 * (TestFlight and App Review run in Apple's sandbox; App Store installs in
 * production). The server binds each wallet to the environment of its first
 * verified purchase and never mixes the two, so the app keeps one session slot
 * per store environment: sandbox purchases never reuse the production wallet.
 */
export type ShopStoreEnvironment = 'sandbox' | 'production';

/**
 * Storage slot of an origin's sessions for a store environment. Production
 * keeps the plain origin key (so existing sessions and the R11 legacy adoption
 * are unchanged); sandbox gets its own `origin#sandbox` slot, which never
 * adopts the v1 (production) session.
 */
export function shopSessionSlot(origin: string, environment: ShopStoreEnvironment): string {
  return environment === 'sandbox' ? `${origin}#sandbox` : origin;
}

/**
 * True when the server has bound this wallet to the OTHER store environment
 * (e.g. a TestFlight wallet on a device that now runs the App Store build).
 * Such a wallet is retired (still synced, nothing is lost) and a fresh one is
 * used, because the server refuses quotes for it (409) before any payment.
 */
export function walletBoundToOtherEnvironment(
  walletEnvironment: unknown,
  environment: ShopStoreEnvironment,
): boolean {
  if (walletEnvironment !== 'SANDBOX' && walletEnvironment !== 'PRODUCTION') return false;
  return walletEnvironment !== environment.toUpperCase();
}

export class ShopHttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ShopHttpError';
    this.status = status;
  }
}

/** The session store was written by a newer build; it is left untouched (never overwritten). */
export class ShopSessionStoreTooNewError extends Error {
  constructor() {
    super('Shop data on this device comes from a newer app version. Update the app to use the shop.');
    this.name = 'ShopSessionStoreTooNewError';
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

type ParsedStore =
  | { kind: 'ok'; store: SessionStore }
  | { kind: 'unreadable'; store: SessionStore }
  | { kind: 'newer' };

function parseStore(raw: string | null): ParsedStore {
  if (raw === null) return { kind: 'ok', store: emptyStore() };
  let parsed: Partial<SessionStore> & { version?: unknown };
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { kind: 'unreadable', store: emptyStore() };
  }
  if (parsed && typeof parsed === 'object' && typeof parsed.version === 'number' && parsed.version > 2) {
    return { kind: 'newer' };
  }
  if (!parsed || typeof parsed !== 'object' || parsed.version !== 2 || !parsed.origins ||
    typeof parsed.origins !== 'object' || Array.isArray(parsed.origins)) {
    return { kind: 'unreadable', store: emptyStore() };
  }
  const origins: Record<string, OriginSessions> = {};
  for (const [origin, entry] of Object.entries(parsed.origins)) {
    const retired = Array.isArray(entry?.retired)
      ? entry.retired.map(parseShopSession).filter((s): s is ShopSession => !!s)
      : [];
    origins[origin] = { current: parseShopSession(entry?.current), retired };
  }
  return {
    kind: 'ok',
    store: {
      version: 2,
      legacyAdoptedBy: typeof parsed.legacyAdoptedBy === 'string' ? parsed.legacyAdoptedBy : null,
      origins,
    },
  };
}

/** The v1 session, or null if missing/corrupt. The key itself is never written. */
async function readLegacySession(storage: ShopSessionStorage): Promise<ShopSession | null> {
  const raw = await storage.getItem(SHOP_SESSION_LEGACY_KEY);
  if (!raw) return null;
  try { return parseShopSession(JSON.parse(raw)); } catch { return null; }
}

const holds = (entry: OriginSessions, token: string) =>
  entry.current?.token === token || entry.retired.some((s) => s.token === token);

/** Newest first, capped; the legacy (production) session is pinned and never dropped. */
function capRetired(retired: ShopSession[], pinnedToken: string | null) {
  const kept = retired.slice(0, MAX_RETIRED_SHOP_SESSIONS);
  const pinned = pinnedToken ? retired.find((s) => s.token === pinnedToken) : undefined;
  return pinned && !kept.includes(pinned) ? [...kept, pinned] : kept;
}

export type ShopSessionManagerOptions = {
  /** Origins allowed to adopt the v1 session. Default LEGACY_SHOP_SESSION_ORIGINS. */
  legacyOrigins?: readonly string[];
};

/**
 * Session manager for one API origin. It only ever changes its own origin's
 * entry (plus legacyAdoptedBy); other origins' sessions and the v1 key are
 * never modified or deleted. Storage read errors propagate: they must never
 * lead to replacing a saved session.
 *
 * Legacy v1 session (R11):
 * - A legacy (production) origin adopts it: as `current` if it has none, else
 *   into `retired` (still synced, so credits paid to it are collected). This
 *   is re-checked on every load, so a production entry created by an older
 *   build, a corrupt store or a 1.1.0 downgrade still picks it up.
 * - Any other origin never uses it. If it holds it anyway (238e840 adopted it
 *   into the first origin that ran, e.g. staging), it is removed from that
 *   origin's entry so the production token is not sent there again; the v1
 *   key keeps it for production.
 */
export function createShopSessionManager(
  storage: ShopSessionStorage,
  origin: string,
  createRemoteSession: () => Promise<ShopSession>,
  options: ShopSessionManagerOptions = {},
) {
  const legacyOrigins = (options.legacyOrigins ?? LEGACY_SHOP_SESSION_ORIGINS)
    .map((o) => normalizeShopOrigin(o))
    .filter((o): o is string => !!o);
  const ownsLegacy = legacyOrigins.includes(origin);
  let queue: Promise<unknown> = Promise.resolve();
  const exclusive = <T,>(run: () => Promise<T>): Promise<T> => {
    const next = queue.then(run, run);
    queue = next.catch(() => undefined);
    return next;
  };

  const keepUnreadable = async (raw: string) => {
    let copies: string[] = [];
    try {
      const existing = JSON.parse((await storage.getItem(SHOP_SESSIONS_UNREADABLE_KEY)) ?? '[]');
      if (Array.isArray(existing)) copies = existing.filter((c): c is string => typeof c === 'string');
    } catch { copies = []; }
    if (copies.includes(raw)) return;
    await storage.setItem(SHOP_SESSIONS_UNREADABLE_KEY, JSON.stringify([raw, ...copies].slice(0, MAX_UNREADABLE_COPIES)));
  };

  const load = async () => {
    const raw = await storage.getItem(SHOP_SESSIONS_KEY);
    const parsed = parseStore(raw);
    if (parsed.kind === 'newer') throw new ShopSessionStoreTooNewError();
    let changed = false;
    if (parsed.kind === 'unreadable' && raw !== null) {
      // Keep a copy before the store is replaced: support can still recover tokens from it.
      await keepUnreadable(raw);
      changed = true;
    }
    const { store } = parsed;
    const entry = (store.origins[origin] ??= { current: null, retired: [] });
    const legacy = await readLegacySession(storage);
    if (legacy) {
      if (ownsLegacy) {
        if (!holds(entry, legacy.token)) {
          if (entry.current) entry.retired = capRetired([legacy, ...entry.retired], legacy.token);
          else entry.current = legacy;
          changed = true;
        }
        if (!store.legacyAdoptedBy || !legacyOrigins.includes(store.legacyAdoptedBy)) {
          store.legacyAdoptedBy = origin;
          changed = true;
        }
      } else {
        if (holds(entry, legacy.token)) {
          if (entry.current?.token === legacy.token) entry.current = null;
          entry.retired = entry.retired.filter((s) => s.token !== legacy.token);
          changed = true;
        }
        if (store.legacyAdoptedBy === origin) { store.legacyAdoptedBy = null; changed = true; }
        if (!store.legacyAdoptedBy && legacyOrigins.length) {
          // Reserve it for production (stops a 238e840 build from adopting it elsewhere).
          store.legacyAdoptedBy = legacyOrigins[0];
          changed = true;
        }
      }
    }
    return { store, entry, legacyToken: legacy?.token ?? null, changed };
  };
  const save = (store: SessionStore) => storage.setItem(SHOP_SESSIONS_KEY, JSON.stringify(store));

  const sessions = () => exclusive(async () => {
    const { store, entry, changed } = await load();
    if (changed) await save(store);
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
    const { store, entry, legacyToken, changed } = await load();
    if (entry.current?.token !== session.token) {
      if (changed) await save(store);
      return false;
    }
    entry.retired = capRetired(
      [entry.current, ...entry.retired.filter((s) => s.token !== session.token)],
      legacyToken,
    );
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

  return { origin, ownsLegacy, sessions, getExisting, getOrCreate, retire, withSession };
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
