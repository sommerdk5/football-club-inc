import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';

// Each integration file is bundled separately and run in its own Node test process.
const entries = [
  'shop.integration.ts', 'hardening.integration.ts', 'shopSessionDomains.integration.ts', 'ownership.integration.ts',
];

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../../..');
const dbDir = join(root, 'lib/db');
const { Client } = createRequire(join(dbDir, 'package.json'))('pg');

/**
 * A second throw-away database next to the isolated "heliumdb" test database,
 * playing the STAGING API's database in shopSessionDomains.integration.ts.
 * Created only when DATABASE_URL names heliumdb (the same guard as the tests),
 * schema via drizzle push (as CI does for heliumdb), always dropped afterwards.
 */
async function createStagingDatabase() {
  const adminUrl = process.env.DATABASE_URL;
  if (!adminUrl) return null;
  const url = new URL(adminUrl);
  if (url.pathname !== '/heliumdb') return null;
  const name = `heliumdb_staging_${randomBytes(4).toString('hex')}`;
  const admin = new Client({ connectionString: adminUrl });
  await admin.connect();
  try { await admin.query(`CREATE DATABASE ${name}`); } finally { await admin.end(); }
  url.pathname = `/${name}`;
  const stagingUrl = url.toString();
  const push = spawnSync('pnpm', ['--filter', '@workspace/db', 'run', 'push'], {
    cwd: root, env: { ...process.env, DATABASE_URL: stagingUrl }, encoding: 'utf8',
  });
  if (push.status !== 0) {
    await dropStagingDatabase(name);
    throw new Error(`drizzle push to the staging test database failed:\n${push.stdout}\n${push.stderr}`);
  }
  return { name, url: stagingUrl };
}

async function dropStagingDatabase(name) {
  const admin = new Client({ connectionString: process.env.DATABASE_URL });
  await admin.connect();
  try { await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`); } finally { await admin.end(); }
}

const dir = await mkdtemp(join(tmpdir(), 'football-shop-tests-'));
let staging = null;
try {
  const outputs = [];
  for (const entry of entries) {
    const output = join(dir, entry.replace(/\.ts$/, '.test.cjs'));
    await build({
      entryPoints: [join(here, entry)],
      outfile: output, bundle: true, platform: 'node', format: 'cjs', external: ['pg-native'],
    });
    outputs.push(output);
  }
  const stagingServer = join(dir, 'staging-shop-server.cjs');
  await build({
    entryPoints: [join(here, 'support/staging-shop-server.ts')],
    outfile: stagingServer, bundle: true, platform: 'node', format: 'cjs', external: ['pg-native'],
  });
  staging = await createStagingDatabase();
  const result = spawnSync(process.execPath, ['--test', '--test-concurrency=1', ...outputs], {
    stdio: 'inherit',
    // The bundled app cannot resolve the pino-pretty worker transport, so use the
    // production (plain JSON) logger and keep request logs out of the TAP output.
    env: {
      ...process.env,
      NODE_ENV: 'production',
      LOG_LEVEL: process.env.LOG_LEVEL ?? 'silent',
      SHOP_TEST_STAGING_SERVER: stagingServer,
      SHOP_ACTIVATION_SCRIPT: join(here, '../scripts/shop-activation.mjs'),
      ...(staging ? { SHOP_TEST_STAGING_DATABASE_URL: staging.url } : {}),
    },
  });
  process.exitCode = result.status ?? 1;
} finally {
  if (staging) await dropStagingDatabase(staging.name);
  await rm(dir, { recursive: true, force: true });
}
