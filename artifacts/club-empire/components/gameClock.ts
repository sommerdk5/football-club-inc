// Use HTTPS server time when available; do not make network access mandatory for play.
// Fully offline cold starts necessarily fall back to the device clock.
let epoch = Date.now();
let monotonic = performance.now();

/** HTTP Date headers are truncated to whole seconds, so a fresh server reading
 *  can lag the running clock by up to ~1 s plus latency. Within this tolerance
 *  the running clock is kept, so time never appears to move backwards after a
 *  short interruption (Face ID, purchase sheet, consent prompt). */
export const SERVER_TIME_TOLERANCE_MS = 2_000;

export function gameNow() {
  return epoch + Math.max(0, performance.now() - monotonic);
}

export async function refreshGameClock(): Promise<'server' | 'device'> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  let source: 'server' | 'device' = 'device';
  let now = Date.now();
  try {
    const domain = process.env.EXPO_PUBLIC_DOMAIN?.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    if (!domain) throw new Error('No time server configured');
    const response = await fetch(`https://${domain}/api/healthz?clock=${now}`, {
      signal: controller.signal, cache: 'no-store',
    });
    const server = Date.parse(response.headers.get('date') ?? '');
    if (!response.ok || !Number.isFinite(server)) throw new Error('Server time unavailable');
    now = server;
    source = 'server';
  } catch {
    now = Date.now();
  } finally {
    clearTimeout(timer);
  }
  const running = gameNow();
  epoch = now < running && running - now <= SERVER_TIME_TOLERANCE_MS ? running : now;
  monotonic = performance.now();
  return source;
}
