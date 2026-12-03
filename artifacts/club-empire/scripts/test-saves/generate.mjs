#!/usr/bin/env node
// Generates the synthetic test-save fixtures used by "Load test save" (test builds only).
//   node artifacts/club-empire/scripts/test-saves/generate.mjs           write fixtures
//   node artifacts/club-empire/scripts/test-saves/generate.mjs --check   verify committed fixtures are up to date
// Output: artifacts/club-empire/testtools/fixtures/<id>.json (minified) + index.json (sizes/hashes).
// Deterministic (fixed seeds, fixed clock), Node only, never touches an API or a device.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = resolve(here, '../..');
const repo = resolve(appDir, '../..');
const fixturesDir = join(appDir, 'testtools/fixtures');
const check = process.argv.includes('--check');

const { build } = createRequire(join(repo, 'artifacts/api-server/package.json'))('esbuild');
const bundle = join(tmpdir(), `fci-test-saves-${process.pid}.mjs`);
await build({ entryPoints: [join(here, 'saves.ts')], outfile: bundle, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
let result;
try {
  result = JSON.parse(execFileSync(process.execPath, ['--max-old-space-size=4096', bundle], { cwd: appDir, maxBuffer: 1 << 28 }).toString());
} finally {
  rmSync(bundle, { force: true });
}

mkdirSync(fixturesDir, { recursive: true });
const index = [];
let stale = 0;
for (const f of result.fixtures) {
  const file = join(fixturesDir, `${f.id}.json`);
  const bytes = Buffer.byteLength(f.raw, 'utf8');
  const sha256 = createHash('sha256').update(f.raw).digest('hex');
  index.push({ id: f.id, label: f.label, file: `${f.id}.json`, bytes, sha256 });
  if (check) {
    const same = existsSync(file) && readFileSync(file, 'utf8') === f.raw;
    if (!same) stale++;
    console.log(`${same ? 'ok   ' : 'STALE'} ${f.id} ${(bytes / 1024).toFixed(1)} KB`);
  } else {
    writeFileSync(file, f.raw);
    console.log(`wrote ${f.id}.json ${(bytes / 1024).toFixed(1)} KB sha256=${sha256.slice(0, 12)}`);
  }
}
const indexText = `${JSON.stringify(index, null, 2)}\n`;
if (check) {
  const p = join(fixturesDir, 'index.json');
  if (!existsSync(p) || readFileSync(p, 'utf8') !== indexText) { stale++; console.log('STALE index.json'); }
  if (stale) { console.error(`${stale} fixture file(s) out of date: run generate.mjs`); process.exit(1); }
} else {
  writeFileSync(join(fixturesDir, 'index.json'), indexText);
}
console.log(`total ${(index.reduce((a, f) => a + f.bytes, 0) / 1024).toFixed(1)} KB`);
