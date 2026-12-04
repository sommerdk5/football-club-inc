import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

// Database-free security regression tests (rate limiting, client IP, CORS).
// DATABASE_URL points at an unresolvable host so no database is ever used.
const here = dirname(fileURLToPath(import.meta.url));
const dir = await mkdtemp(join(tmpdir(), 'football-security-tests-'));
try {
  const output = join(dir, 'security.test.cjs');
  await build({
    entryPoints: [join(here, 'security.test.ts')],
    outfile: output, bundle: true, platform: 'node', format: 'cjs', external: ['pg-native'], logLevel: 'error',
  });
  const env = { ...process.env };
  for (const name of Object.keys(env)) {
    if (/^(SHOP_RATE_LIMIT_|TRUST_PROXY_|CORS_|RATE_LIMIT_|REVENUECAT_)/.test(name)) delete env[name];
  }
  const result = spawnSync(process.execPath, ['--test', '--test-concurrency=1', output], {
    stdio: 'inherit',
    env: {
      ...env,
      NODE_ENV: 'production',
      LOG_LEVEL: process.env.LOG_LEVEL ?? 'silent',
      DATABASE_URL: 'postgres://fci-security-tests.invalid:1/no_database',
      SHOP_RATE_LIMIT_QUOTE_MAX: '5',
      REVENUECAT_WEBHOOK_SECRET: 'synthetic-sandbox-secret',
      REVENUECAT_PRODUCTION_WEBHOOK_SECRET: 'synthetic-production-secret',
    },
  });
  process.exitCode = result.status ?? 1;
} finally {
  await rm(dir, { recursive: true, force: true });
}
