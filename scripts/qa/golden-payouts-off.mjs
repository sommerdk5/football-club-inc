#!/usr/bin/env node
// QA (l1-qa-final): runs golden checks with LEAGUE_CONFIG.milestonePayouts forced to false, so
// the output can be diffed byte-for-byte against the integration candidate (no league).
// Usage: node scripts/qa/golden-payouts-off.mjs <check-name> [on|off]   (from repo root)
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const appDir = join(root, 'artifacts/club-empire');
const gameDir = join(appDir, 'game');
const [name, mode = 'off'] = process.argv.slice(2);
const { build } = createRequire(join(root, 'artifacts/api-server/package.json'))('esbuild');
const entry = join(gameDir, `__qa_${mode}_${name}.ts`);
writeFileSync(entry, `import { LEAGUE_CONFIG } from './league/config';\n(LEAGUE_CONFIG as { milestonePayouts: boolean }).milestonePayouts = ${mode === 'on'};\nawait import('./${name}.check');\n`);
const outDir = join(appDir, '.qa-build'); mkdirSync(outDir, { recursive: true });
const outfile = join(outDir, `${name}-${mode}.mjs`);
try {
  await build({ entryPoints: [entry], outfile, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
    banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
} finally { rmSync(entry, { force: true }); }
const r = spawnSync(process.execPath, [outfile], { cwd: appDir, stdio: 'inherit' });
rmSync(outDir, { recursive: true, force: true });
process.exit(r.status ?? 1);
