import type { Request, RequestHandler } from "express";

/**
 * Small dependency-free, in-memory fixed-window rate limiter.
 *
 * Design goals, in priority order:
 *  1. Never affect real players. Limits are generous, and every failure mode
 *     fails *open* (allows the request) rather than closed.
 *  2. Blunt scripted abuse of the endpoints that create database rows
 *     (wallet sessions, quotes, ad nonces).
 *
 * It is per process (state is lost on restart, not shared between replicas),
 * which is acceptable for a soft abuse brake. It must NOT be mounted on the
 * RevenueCat or AdMob SSV webhooks: provider deliveries come from a few shared
 * IPs and must never be dropped.
 *
 * Client key: the first X-Forwarded-For entry (the deployment sits behind a
 * proxy, so the socket address would put every player in one bucket), falling
 * back to the socket address. The first entry is client-controlled, so a
 * determined attacker can rotate it to bypass the limit. That is deliberate:
 * trusting a later hop could merge many real players behind one proxy IP into
 * a single bucket and block them. Set RATE_LIMIT_CLIENT_KEY=socket to key on
 * the socket address instead (only correct without a reverse proxy).
 */
export type RateLimitOptions = {
  name: string;
  /** Max requests per window per client. 0 (or less) disables the limiter. */
  max: number;
  windowMs: number;
  /** Upper bound on tracked clients; beyond it new clients are not limited. */
  maxKeys?: number;
  keyFor?: (req: Request) => string;
  now?: () => number;
};

export function clientKey(req: Request, mode = process.env.RATE_LIMIT_CLIENT_KEY): string {
  if (mode !== "socket") {
    const forwarded = req.headers["x-forwarded-for"];
    const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    const first = raw?.split(",", 1)[0]?.trim();
    if (first) return first.slice(0, 100);
  }
  return req.socket.remoteAddress ?? "unknown";
}

export function createRateLimiter({
  name,
  max,
  windowMs,
  maxKeys = 50_000,
  keyFor = (req) => clientKey(req),
  now = Date.now,
}: RateLimitOptions): RequestHandler & { reset(): void; size(): number } {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  const enabled = Number.isFinite(max) && max > 0 && Number.isFinite(windowMs) && windowMs > 0;

  const sweep = (at: number) => {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= at) buckets.delete(key);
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
      if (!bucket && buckets.size >= maxKeys) {
        sweep(at);
        // Still full: fail open rather than risk limiting real players.
        if (buckets.size >= maxKeys) return next();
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

  // Periodic cleanup so memory stays bounded by active clients only.
  if (enabled) {
    const timer = setInterval(() => sweep(now()), Math.min(Math.max(windowMs, 1_000), 10 * 60_000));
    timer.unref();
  }

  return Object.assign(handler, {
    reset: () => buckets.clear(),
    size: () => buckets.size,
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
