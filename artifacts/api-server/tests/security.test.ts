import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AddressInfo } from 'node:net';
import express, { type Express } from 'express';
import cors from 'cors';
import app from '../src/app';
import { allowedOrigins, corsOptions } from '../src/middlewares/cors';
import {
  clientKey,
  createRateLimiter,
  createTrustProxy,
  describeForwardingChain,
  rateLimitAddressKey,
  shopRateLimitConfig,
  trustProxyConfig,
} from '../src/middlewares/rate-limit';

// Database-free security regression tests (rate-limit client key, bounded
// limiter memory, CORS allowlist). The runner points DATABASE_URL at an
// unresolvable host, so any accidental database access fails loudly.
// Synthetic addresses only (RFC 5737 / RFC 3849 documentation ranges).

async function listen(target: Express) {
  const server = target.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    base: `http://127.0.0.1:${port}`,
    close: async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
    },
  };
}

async function derivedIp(hops: number, chain: string | undefined, cidrs: string[] = []) {
  const mini = express()
    .set('trust proxy', createTrustProxy({ hops, cidrs }))
    .get('/ip', (req, res) => { res.json({ ip: req.ip, key: clientKey(req) }); });
  const { base, close } = await listen(mini);
  try {
    const response = await fetch(`${base}/ip`, { headers: chain === undefined ? {} : { 'x-forwarded-for': chain } });
    return (await response.json()) as { ip: string; key: string };
  } finally {
    await close();
  }
}

test('client IP: only proxy-appended X-Forwarded-For entries are used', async () => {
  // Default (1 hop = the platform proxy on the socket): the rightmost entry is the client.
  assert.equal((await derivedIp(1, '203.0.113.10')).ip, '203.0.113.10');
  assert.equal((await derivedIp(1, '1.1.1.1, 2.2.2.2, 203.0.113.10')).ip, '203.0.113.10',
    'client-supplied entries left of the edge-appended address are ignored');
  // Infrastructure hops (private, CGNAT, Google LB ranges) appended after the client are skipped.
  assert.equal((await derivedIp(1, '9.9.9.9, 203.0.113.10, 35.191.4.5, 10.1.2.3')).ip, '203.0.113.10');
  assert.equal((await derivedIp(1, '203.0.113.10, 130.211.0.9, 100.64.0.1')).ip, '203.0.113.10');
  // A measured public edge address can be trusted by hops or by CIDR.
  assert.equal((await derivedIp(2, '9.9.9.9, 203.0.113.10, 198.51.100.200')).ip, '203.0.113.10');
  assert.equal((await derivedIp(1, '9.9.9.9, 203.0.113.10, 198.51.100.200', ['198.51.100.200/32'])).ip, '203.0.113.10');
  // hops=0 trusts only infrastructure ranges (here the loopback socket peer); a public
  // socket peer (no proxy in front) would never be trusted.
  assert.equal((await derivedIp(0, '203.0.113.10')).ip, '203.0.113.10');
  assert.equal(createTrustProxy({ hops: 0, cidrs: [] })('198.51.100.5', 0), false, 'public socket peer not trusted');
  assert.equal(createTrustProxy({ hops: 1, cidrs: [] })('198.51.100.5', 1), false, 'public client entry not trusted');
  assert.equal(createTrustProxy({ hops: 0, cidrs: [] })('10.0.0.1', 3), true, 'infrastructure trusted at any position');
  assert.equal((await derivedIp(1, undefined)).ip, '127.0.0.1', 'no header: socket address');
  // IPv6 clients are keyed per /64; IPv4-mapped addresses are normalized.
  assert.equal((await derivedIp(1, '2001:db8:aa:bb:1:2:3:4')).key, '2001:db8:aa:bb::/64');
  assert.equal(rateLimitAddressKey('2001:DB8:0:1::5'), '2001:db8:0:1::/64');
  assert.equal(rateLimitAddressKey('2001:db8::1'), '2001:db8:0:0::/64');
  assert.equal(rateLimitAddressKey('::ffff:203.0.113.7'), '203.0.113.7');
  assert.equal(rateLimitAddressKey('2001:db8:aa:bb:ffff:1:2:3'), rateLimitAddressKey('2001:db8:aa:bb::9'));
});

test('trust proxy config: defaults and invalid values', () => {
  assert.deepEqual(trustProxyConfig({}), { hops: 1, cidrs: [] });
  assert.deepEqual(trustProxyConfig({ TRUST_PROXY_HOPS: '2', TRUST_PROXY_CIDRS: '198.51.100.0/24, junk, 2001:db8::/32, 1.2.3.4/99' }),
    { hops: 2, cidrs: ['198.51.100.0/24', '2001:db8::/32'] });
  assert.equal(trustProxyConfig({ TRUST_PROXY_HOPS: '-1' }).hops, 1, 'invalid hops fall back to 1');
  assert.equal(trustProxyConfig({ TRUST_PROXY_HOPS: '0' }).hops, 0);
});

test('forwarding chain log never contains addresses', () => {
  const summary = describeForwardingChain({
    headers: { 'x-forwarded-for': '1.1.1.1, 203.0.113.10, 35.191.4.5' },
    socket: { remoteAddress: '10.0.0.7' },
    ip: '203.0.113.10',
  } as never);
  assert.deepEqual(summary, {
    socket: 'infrastructure', forwardedFor: ['public', 'public', 'infrastructure'],
    forwardedForCount: 3, derivedIp: 'public', derivedIsSocket: false,
  });
  assert.ok(!/\d+\.\d+\.\d+\.\d+/.test(JSON.stringify(summary)));
});

test('limiter memory stays bounded under 100k unique keys and limiting stays active', () => {
  const clock = 5_000_000;
  const limiter = createRateLimiter({ name: 'flood', max: 3, windowMs: 600_000, now: () => clock });
  const call = (ip: string) => {
    let status = 200;
    const res = { setHeader() {}, status(code: number) { status = code; return { json() {} }; } };
    let passed = false;
    limiter({ ip, headers: {}, socket: {} } as never, res as never, () => { passed = true; });
    return passed ? 200 : status;
  };
  const started = Date.now();
  for (let i = 0; i < 100_000; i += 1) {
    assert.equal(call(`2001:db8:${(i >> 16) & 0xffff}:${i & 0xffff}::1`), 200);
  }
  assert.equal(limiter.size(), 50_000, 'never more than the default 50k buckets');
  assert.equal(limiter.evictions(), 50_000);
  for (let i = 0; i < 3; i += 1) assert.equal(call('203.0.113.50'), 200);
  assert.equal(call('203.0.113.50'), 429, 'a new client is still limited while the table is full');
  assert.ok(Date.now() - started < 10_000, 'eviction is O(1) per request');
});

test('app: spoofed X-Forwarded-For rotation cannot bypass the limit; distinct clients are separate', async () => {
  const { max } = shopRateLimitConfig().quote;
  assert.equal(max, 5, 'runner sets SHOP_RATE_LIMIT_QUOTE_MAX=5');
  const { base, close } = await listen(app);
  const post = (client: string, spoof: string) => fetch(`${base}/api/shop/quotes`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `${spoof}, ${client}` },
    body: '{}',
  });
  try {
    for (let i = 0; i < max; i += 1) assert.equal((await post('203.0.113.60', `198.51.100.${i}`)).status, 401);
    for (let i = 0; i < 20; i += 1) {
      assert.equal((await post('203.0.113.60', `198.51.100.${100 + i}`)).status, 429, 'rotating the prefix never resets');
    }
    assert.equal((await post('203.0.113.61', '198.51.100.1')).status, 401, 'another real client behind the proxy is unaffected');
    assert.equal((await post('203.0.113.62, 10.0.0.9', '198.51.100.1')).status, 401, 'internal hops do not merge clients');
  } finally {
    await close();
  }
});

test('app CORS default: no Origin works, foreign origins get no CORS headers, webhooks reachable', async () => {
  const { base, close } = await listen(app);
  try {
    const native = await fetch(`${base}/api/healthz`);
    assert.equal(native.status, 200);
    assert.equal(native.headers.get('access-control-allow-origin'), null);

    const foreign = await fetch(`${base}/api/healthz`, { headers: { origin: 'https://evil.example' } });
    assert.equal(foreign.status, 200);
    assert.equal(foreign.headers.get('access-control-allow-origin'), null);

    const preflight = await fetch(`${base}/api/shop/quotes`, {
      method: 'OPTIONS',
      headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST',
        'access-control-request-headers': 'authorization,content-type' },
    });
    assert.equal(preflight.headers.get('access-control-allow-origin'), null, 'preflight from a foreign origin is not approved');
    assert.equal(preflight.headers.get('access-control-allow-methods'), null);

    // RevenueCat (server-to-server, no Origin) and even a request with an Origin: never limited, never blocked.
    for (const [path, secret] of [['/api/shop/webhook/revenuecat', 'synthetic-sandbox-secret'],
      ['/api/shop/webhook/revenuecat/production', 'synthetic-production-secret']]) {
      for (let i = 0; i < 12; i += 1) {
        const wrong = await fetch(`${base}${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer wrong', 'x-forwarded-for': '203.0.113.60',
            ...(i % 2 ? { origin: 'https://evil.example' } : {}) },
          body: JSON.stringify({}),
        });
        assert.equal(wrong.status, 401, `${path}: wrong secret is rejected, never 429`);
      }
      const authorized = await fetch(`${base}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}`, 'x-forwarded-for': '203.0.113.60' },
        body: JSON.stringify({}),
      });
      assert.equal(authorized.status, 400, `${path}: authorized delivery reaches the handler`);
      assert.deepEqual(await authorized.json(), { error: 'Missing RevenueCat event.' });
    }
    const ssv = await fetch(`${base}/api/shop/webhook/admob?ad_unit=x&user_id=y`, { headers: { 'x-forwarded-for': '203.0.113.60' } });
    assert.equal(ssv.status, 401, 'AdMob SSV is reachable and rejects unsigned callbacks');
  } finally {
    await close();
  }
});

test('CORS allowlist: exact origins only, preflight approved only for them', async () => {
  assert.deepEqual([...allowedOrigins({ CORS_ALLOWED_ORIGINS: ' https://a.example , *, https://b.example/path, http://localhost:8081, junk, https://c.example/' })],
    ['https://a.example', 'http://localhost:8081', 'https://c.example']);
  assert.equal(allowedOrigins({}).size, 0, 'default: no browser origin is allowed');
  const mini = express()
    .use(cors(corsOptions({ CORS_ALLOWED_ORIGINS: 'https://allowed.example' })))
    .get('/x', (_req, res) => { res.json({ ok: true }); })
    .post('/x', (_req, res) => { res.json({ ok: true }); })
    .use((_req, res) => { res.status(404).json({ error: 'Not found.' }); });
  const { base, close } = await listen(mini);
  try {
    const allowed = await fetch(`${base}/x`, { headers: { origin: 'https://allowed.example' } });
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://allowed.example');
    assert.match(allowed.headers.get('vary') ?? '', /Origin/);
    assert.equal(allowed.headers.get('access-control-allow-credentials'), null, 'credentials are never allowed');

    const lookalike = await fetch(`${base}/x`, { headers: { origin: 'https://allowed.example.evil.example' } });
    assert.equal(lookalike.headers.get('access-control-allow-origin'), null);
    const noOrigin = await fetch(`${base}/x`, { method: 'POST' });
    assert.equal(noOrigin.status, 200);
    assert.equal(noOrigin.headers.get('access-control-allow-origin'), null);

    const preflight = await fetch(`${base}/x`, {
      method: 'OPTIONS',
      headers: { origin: 'https://allowed.example', 'access-control-request-method': 'POST',
        'access-control-request-headers': 'authorization,content-type,x-club-empire-app-version' },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://allowed.example');
    assert.equal(preflight.headers.get('access-control-allow-methods'), 'GET,POST');
    assert.equal(preflight.headers.get('access-control-allow-headers'), 'Content-Type,Authorization,X-Club-Empire-App-Version');
    assert.equal(preflight.headers.get('access-control-max-age'), '600');

    const denied = await fetch(`${base}/x`, {
      method: 'OPTIONS',
      headers: { origin: 'https://other.example', 'access-control-request-method': 'POST' },
    });
    assert.equal(denied.headers.get('access-control-allow-origin'), null);
    assert.equal(denied.headers.get('access-control-allow-methods'), null);
  } finally {
    await close();
  }
});
