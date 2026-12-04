import type { CorsOptions } from "cors";

/**
 * CORS_ALLOWED_ORIGINS: comma-separated exact origins (scheme://host[:port])
 * that browsers may call the API from. Default: none.
 *
 * CORS only instructs browsers; it never rejects a request. Requests without
 * an Origin header (the native iOS app, RevenueCat and AdMob webhooks, curl)
 * are handled exactly as before. A disallowed browser origin simply gets no
 * Access-Control-* headers, so the browser withholds the response.
 */
export function allowedOrigins(env: NodeJS.ProcessEnv = process.env): Set<string> {
  const origins = new Set<string>();
  for (const entry of (env.CORS_ALLOWED_ORIGINS ?? "").split(",")) {
    const value = entry.trim();
    if (!value) continue;
    try {
      const url = new URL(value);
      // Only bare origins; "*" or URLs with a path are ignored.
      if ((url.protocol === "https:" || url.protocol === "http:") && url.origin === value.replace(/\/$/, "")) {
        origins.add(url.origin);
      }
    } catch {
      // Ignore malformed entries.
    }
  }
  return origins;
}

export function corsOptions(env: NodeJS.ProcessEnv = process.env): CorsOptions {
  const origins = allowedOrigins(env);
  return {
    origin: (origin, callback) => callback(null, origin !== undefined && origins.has(origin) ? origin : false),
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Club-Empire-App-Version"],
    maxAge: 600,
  };
}
