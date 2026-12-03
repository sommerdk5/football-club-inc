#!/usr/bin/env node
// Bundles scripts/qa/legacy-110-client.ts: RC shop router + the 1.1.0 client modules taken
// verbatim from git (cff952c; identical in build-6 candidate 420e210) and runs it.
//   DATABASE_URL=postgres://postgres@localhost:5438/heliumdb node scripts/qa/legacy-110-run.mjs [legacy-commit]
import { createRequire } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const commit = process.argv[2] ?? 'cff952c';
const dir = mkdtempSync(join(tmpdir(), 'qa-legacy-110-'));
for (const f of ['shopApi.ts', 'revenueCatProducts.ts']) {
  writeFileSync(join(dir, f), execFileSync('git', ['show', `${commit}:artifacts/club-empire/components/${f}`], { cwd: root }));
}
writeFileSync(join(dir, 'asyncStorage.ts'), `const m = new Map<string, string>();
export default { getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }, removeItem: async (k: string) => { m.delete(k); } };\n`);
const api = join(root, 'artifacts/api-server');
const { build } = createRequire(join(api, 'package.json'))('esbuild');
const out = join(dir, 'bundle.cjs');
await build({
  entryPoints: [join(root, 'scripts/qa/legacy-110-client.ts')], outfile: out, bundle: true, platform: 'node', format: 'esm',
  outExtension: {}, logLevel: 'error', external: ['pg-native'], nodePaths: [join(api, 'node_modules')],
  alias: { '@rc/api-server': api, '@legacy': dir, '@react-native-async-storage/async-storage': join(dir, 'asyncStorage.ts') },
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
const mjs = out.replace(/\.cjs$/, '.mjs');
execFileSync('mv', [out, mjs]);
console.log(`legacy client from ${commit}; bundle ${mjs}`);
const r = spawnSync(process.execPath, [mjs], { stdio: 'inherit', env: { ...process.env, NODE_ENV: 'production', LOG_LEVEL: 'silent' } });
process.exit(r.status ?? 1);
