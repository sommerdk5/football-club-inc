import { BlockList, isIPv4, isIPv6 } from "node:net";
import type { Request, RequestHandler } from "express";

/**
 * Small dependency-free, in-memory fixed-window rate limiter.
 *
 * Design goals, in priority order:
 *  1. Never affect real players. Limits are generous, and errors while
 *     deriving a client key let the request through.
 *  2. Blunt scripted abuse of the endpoints that create database rows
 *     (wallet sessions, quotes, ad nonces). The limit must not be bypassable
 *     with request headers alone, and must stay active under key flooding.
 *
 * It is per process (state is lost on restart, not shared between replicas),
 * which is acceptable for a soft abuse brake. It must NOT be mounted on the
 * RevenueCat or AdMob SSV webhooks: provider deliveries come from a few shared
 * IPs and must never be dropped.
 *
 * Client key: `req.ip`, which Express derives from the socket address and
 * X-Forwarded-For using the app's `trust proxy` setting (see
 * createTrustProxy). Only entries appended by trusted proxies are used, so a
 * client-supplied X-Forwarded-For prefix cannot change the key. IPv6 clients
 * are keyed by their /64 prefix (one subscriber normally owns a whole /64).
 * Set RATE_LIMIT_CLIENT_KEY=socket to key on the raw socket address instead.
 *
 * Memory: at most `maxKeys` buckets per limiter. When full, expired buckets
 * are dropped first, then the oldest buckets are evicted. Limiting stays
 * active for new clients (no fail-open).
 */
export type RateLimitOptions = {
  name: string;
  /** Max requests per window per client. 0 (or less) disables the limiter. */
  max: number;
  windowMs: number;
  /** Upper bound on tracked clients; beyond it the oldest buckets are evicted. */
  maxKeys?: number;
  keyFor?: (req: Request) => string;
  now?: () => number;
};

/** Strips the IPv4-mapped IPv6 prefix (`::ffff:203.0.113.5` -> `203.0.113.5`). */
export function normalizeAddress(address: string): string {
  const trimmed = address.trim();
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(trimmed);
  return mapped ? mapped[1] : trimmed;
}

/** IPv4 addresses as-is; IPv6 addresses reduced to their /64 prefix. */
export function rateLimitAddressKey(address: string): string {
  const normalized = normalizeAddress(address);
  if (!isIPv6(normalized)) return normalized.slice(0, 100);
  const [head, tail = ""] = normalized.toLowerCase().split("::", 2);
  const headParts = head ? head.split(":") : [];
  const tailParts = tail ? tail.split(":") : [];
  const groups = normalized.includes("::")
    ? [...headParts, ...Array(Math.max(0, 8 - headParts.length - tailParts.length)).fill("0"), ...tailParts]
    : headParts;
  return `${groups.slice(0, 4).map((g) => (g || "0").replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export function clientKey(req: Request, mode = process.env.RATE_LIMIT_CLIENT_KEY): string {
  const address = mode === "socket" ? req.socket?.remoteAddress : req.ip ?? req.socket?.remoteAddress;
  return address ? rateLimitAddressKey(address) : "unknown";
}

/**
 * Address ranges that can only belong to proxy infrastructure, never to a
 * player as seen by the edge load balancer: loopback, private, link-local,
 * carrier-grade NAT, and Google Cloud's documented load balancer / health
 * check source ranges (35.191.0.0/16, 130.211.0.0/22).
 */
const INFRASTRUCTURE_SUBNETS: [string, number, "ipv4" | "ipv6"][] = [
  ["127.0.0.0", 8, "ipv4"],
  ["10.0.0.0", 8, "ipv4"],
  ["172.16.0.0", 12, "ipv4"],
  ["192.168.0.0", 16, "ipv4"],
  ["169.254.0.0", 16, "ipv4"],
  ["100.64.0.0", 10, "ipv4"],
  ["35.191.0.0", 16, "ipv4"],
  ["130.211.0.0", 22, "ipv4"],
  ["::1", 128, "ipv6"],
  ["fc00::", 7, "ipv6"],
  ["fe80::", 10, "ipv6"],
];

export type TrustProxyConfig = {
  /** Hops trusted unconditionally, counting the socket peer as hop 1. */
  hops: number;
  /** Extra CIDRs (e.g. a measured edge address) trusted at any position. */
  cidrs: string[];
};

/**
 * TRUST_PROXY_HOPS (default 1: the socket peer, i.e. the platform proxy that
 * connects to this process; 0 = trust infrastructure ranges only) and
 * TRUST_PROXY_CIDRS (comma-separated, optional).
 * Invalid values fall back to the defaults; invalid CIDRs are ignored.
 */
export function trustProxyConfig(env: NodeJS.ProcessEnv = process.env): TrustProxyConfig {
  const cidrs = (env.TRUST_PROXY_CIDRS ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => parseCidr(entry) !== null);
  return { hops: Math.min(envInt("TRUST_PROXY_HOPS", 1, env), 10), cidrs };
}

function parseCidr(entry: string): [string, number, "ipv4" | "ipv6"] | null {
  const [address, prefixText] = entry.split("/", 2);
  const family = isIPv4(address) ? "ipv4" : isIPv6(address) ? "ipv6" : null;
  if (!family) return null;
  const maxPrefix = family === "ipv4" ? 32 : 128;
  const prefix = prefixText === undefined ? maxPrefix : Number(prefixText);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > maxPrefix || !/^\d*$/.test(prefixText ?? "")) return null;
  return [address, prefix, family];
}

function buildBlockList(subnets: [string, number, "ipv4" | "ipv6"][]) {
  const list = new BlockList();
  for (const [address, prefix, family] of subnets) list.addSubnet(address, prefix, family);
  return list;
}

const infrastructure = buildBlockList(INFRASTRUCTURE_SUBNETS);

/** True when `address` is in a proxy-infrastructure range (never a player). */
export function isInfrastructureAddress(address: string, extra?: BlockList): boolean {
  const normalized = normalizeAddress(address);
  const family = isIPv4(normalized) ? "ipv4" : isIPv6(normalized) ? "ipv6" : null;
  if (!family) return false;
  return infrastructure.check(normalized, family) || (extra?.check(normalized, family) ?? false);
}

/**
 * Express `trust proxy` function. Express walks from the socket peer
 * (i = 0) leftwards through X-Forwarded-For and uses the first address this
 * function does not trust as `req.ip`. Trusted: the first `hops` addresses
 * (hop 1 = the socket peer), plus any address in an infrastructure range or
 * in TRUST_PROXY_CIDRS. Everything a client wrote into X-Forwarded-For sits
 * to the left of the address our edge appended, so it is never reached.
 */
export function createTrustProxy(config: TrustProxyConfig = trustProxyConfig()) {
  const extra = config.cidrs.length
    ? buildBlockList(config.cidrs.map((entry) => parseCidr(entry)!))
    : undefined;
  return (address: string, index: number) =>
    index < config.hops || isInfrastructureAddress(address, extra);
}

/**
 * Privacy-safe description of the forwarding chain (no addresses), logged
 * once per process so the trust configuration can be verified on staging.
 */
export function describeForwardingChain(req: Request) {
  const kind = (address: string | undefined) =>
    !address ? "missing" : !isIPv4(normalizeAddress(address)) && !isIPv6(normalizeAddress(address))
      ? "invalid"
      : isInfrastructureAddress(address) ? "infrastructure" : "public";
  const forwarded = req.headers["x-forwarded-for"];
  const raw = Array.isArray(forwarded) ? forwarded.join(",") : forwarded ?? "";
  const entries = raw.split(",").map((entry) => entry.trim()).filter(Boolean);
  return {
    socket: kind(req.socket?.remoteAddress),
    forwardedFor: entries.slice(-6).map(kind),
    forwardedForCount: entries.length,
    derivedIp: kind(req.ip),
    derivedIsSocket: req.ip === req.socket?.remoteAddress,
  };
}

export function createRateLimiter({
  name,
  max,
  windowMs,
  maxKeys = 50_000,
  keyFor = (req) => clientKey(req),
  now = Date.now,
}: RateLimitOptions): RequestHandler & { reset(): void; size(): number; evictions(): number } {
  // Insertion order == window start order (a renewed bucket is re-inserted at
  // the end), so the first entries are always the oldest / first to expire.
  const buckets = new Map<string, { count: number; resetAt: number }>();
  const capacity = Math.max(1, Math.floor(maxKeys));
  const enabled = Number.isFinite(max) && max > 0 && Number.isFinite(windowMs) && windowMs > 0;
  let evicted = 0;

  const dropExpired = (at: number) => {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt > at) break;
      buckets.delete(key);
    }
  };

  const handler: RequestHandler = (req, res, next) => {
    if (!enabled) return next();
    let key: string;
    try {
      key = `${name}:${keyFor(req)}`;
    } catch {
      return next();
    }
    const at = now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= at) {
      if (bucket) buckets.delete(key);
      dropExpired(at);
      while (buckets.size >= capacity) {
        const oldest = buckets.keys().next().value as string;
        buckets.delete(oldest);
        evicted += 1;
      }
      bucket = { count: 0, resetAt: at + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((bucket.resetAt - at) / 1000))));
      return void res.status(429).json({ error: "Too many requests. Please try again shortly." });
    }
    next();
  };

  // Periodic cleanup so idle memory follows active clients only.
  if (enabled) {
    const timer = setInterval(() => dropExpired(now()), Math.min(Math.max(windowMs, 1_000), 10 * 60_000));
    timer.unref();
  }

  return Object.assign(handler, {
    reset: () => {
      buckets.clear();
      evicted = 0;
    },
    size: () => buckets.size,
    evictions: () => evicted,
  });
}

/** Reads a positive integer from the environment, falling back to a safe default. */
export function envInt(name: string, fallback: number, env: NodeJS.ProcessEnv = process.env) {
  const raw = env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

/**
 * Shop limiter defaults (per client key):
 *  - wallet session creation: 120 per 10 minutes. A real install creates one
 *    session and reuses its stored token, so this leaves room for many
 *    players behind one carrier NAT.
 *  - quote / ad-nonce mutations: 600 per 10 minutes (1/second sustained).
 * Override with SHOP_RATE_LIMIT_{SESSION,QUOTE}_{MAX,WINDOW_MS}; MAX=0 disables.
 */
export function shopRateLimitConfig(env: NodeJS.ProcessEnv = process.env) {
  return {
    session: {
      max: envInt("SHOP_RATE_LIMIT_SESSION_MAX", 120, env),
      windowMs: envInt("SHOP_RATE_LIMIT_SESSION_WINDOW_MS", 10 * 60_000, env),
    },
    quote: {
      max: envInt("SHOP_RATE_LIMIT_QUOTE_MAX", 600, env),
      windowMs: envInt("SHOP_RATE_LIMIT_QUOTE_WINDOW_MS", 10 * 60_000, env),
    },
  };
}
