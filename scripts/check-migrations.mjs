#!/usr/bin/env node
// Verifies lib/db/migrations/*.sql against the drizzle schema, on throw-away
// databases created next to DATABASE_URL (CI service container or the local
// test server; never point this at production):
//   A = drizzle push of lib/db/src/schema
//   B = drizzle push, then every *.down.sql (newest first), then every
//       *.up.sql twice (oldest first; the second run proves idempotency)
// A and B must have identical tables, columns, indexes and constraints
// (constraint names are ignored: drizzle's long names are truncated by Postgres).
//
//   DATABASE_URL=postgres://... node scripts/check-migrations.mjs
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dbDir = join(root, 'lib/db');
const { Client } = createRequire(join(dbDir, 'package.json'))('pg');
const adminUrl = process.env.DATABASE_URL;
if (!adminUrl) {
  console.error('DATABASE_URL is required (a throw-away/test Postgres server).');
  process.exit(1);
}
const migrationsDir = join(dbDir, 'migrations');
const files = readdirSync(migrationsDir).sort();
const ups = files.filter((f) => f.endsWith('.up.sql'));
const downs = files.filter((f) => f.endsWith('.down.sql')).reverse();

const urlFor = (name) => { const url = new URL(adminUrl); url.pathname = `/${name}`; return url.toString(); };
const withClient = async (url, fn) => {
  const client = new Client({ connectionString: url });
  await client.connect();
  try { return await fn(client); } finally { await client.end(); }
};
const push = (url) => {
  const result = spawnSync('pnpm', ['--filter', '@workspace/db', 'run', 'push'], {
    cwd: root, env: { ...process.env, DATABASE_URL: url }, encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error(`drizzle push failed:\n${result.stdout}\n${result.stderr}`);
};
const runSql = (url, file) => withClient(url, (c) => c.query(readFileSync(join(migrationsDir, file), 'utf8')));
const signature = (url) => withClient(url, async (c) => {
  const columns = await c.query(`
    SELECT table_name, column_name, data_type, character_maximum_length, is_nullable, column_default
    FROM information_schema.columns WHERE table_schema = 'public'
    ORDER BY table_name, column_name`);
  const indexes = await c.query(`
    SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'public'
    ORDER BY tablename, indexname`);
  const constraints = await c.query(`
    SELECT conrelid::regclass::text AS table_name, contype, pg_get_constraintdef(oid) AS def
    FROM pg_constraint WHERE connamespace = 'public'::regnamespace
    ORDER BY 1, 2, 3`);
  return JSON.stringify({ columns: columns.rows, indexes: indexes.rows, constraints: constraints.rows }, null, 1);
});

const suffix = randomBytes(4).toString('hex');
const names = [`migcheck_a_${suffix}`, `migcheck_b_${suffix}`];
await withClient(adminUrl, async (c) => { for (const n of names) await c.query(`CREATE DATABASE ${n}`); });
let failed = false;
try {
  const [a, b] = names.map(urlFor);
  push(a);
  push(b);
  for (const file of downs) await runSql(b, file);
  for (const file of [...ups, ...ups]) await runSql(b, file);
  const [sigA, sigB] = [await signature(a), await signature(b)];
  if (sigA !== sigB) {
    failed = true;
    const la = sigA.split('\n'); const lb = sigB.split('\n');
    console.error('Migration result differs from the drizzle schema. First differences:');
    for (let i = 0, shown = 0; i < Math.max(la.length, lb.length) && shown < 20; i += 1) {
      if (la[i] !== lb[i]) { console.error(`  schema:     ${la[i]}\n  migrations: ${lb[i]}`); shown += 1; }
    }
  } else {
    console.log(`Migrations match the drizzle schema (${ups.length} up, ${downs.length} down; up is idempotent).`);
  }
} finally {
  await withClient(adminUrl, async (c) => {
    for (const n of names) await c.query(`DROP DATABASE IF EXISTS ${n}`);
  });
}
process.exitCode = failed ? 1 : 0;
