// Usage: cd artifacts/api-server && DATABASE_URL=postgres://postgres@localhost:5433/heliumdb node ../../CLAUDE_REVIEW/simulations/security-run.mjs
import { createRequire } from 'node:module';
const { build } = createRequire(new URL('../../artifacts/api-server/package.json', import.meta.url))('esbuild');
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const here = new URL('.', import.meta.url).pathname;
const apiNodeModules = resolve(here, '../../artifacts/api-server/node_modules');
const dir = await mkdtemp(join(tmpdir(), 'security-probes-'));
try {
  const output = join(dir, 'probes.cjs');
  await build({
    entryPoints: [join(here, 'security-probes.ts')], outfile: output, bundle: true,
    platform: 'node', format: 'cjs', external: ['pg-native'], nodePaths: [apiNodeModules],
  });
  const r = spawnSync(process.execPath, ['--test', output], { stdio: 'inherit' });
  process.exitCode = r.status ?? 1;
} finally {
  await rm(dir, { recursive: true, force: true });
}
