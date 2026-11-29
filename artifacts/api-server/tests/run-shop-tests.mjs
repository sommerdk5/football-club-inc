import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const dir = await mkdtemp(join(tmpdir(), 'football-shop-tests-'));
try {
  const output = join(dir, 'shop.test.cjs');
  await build({
    entryPoints: [new URL('./shop.integration.ts', import.meta.url).pathname],
    outfile: output, bundle: true, platform: 'node', format: 'cjs', external: ['pg-native'],
  });
  const result = spawnSync(process.execPath, ['--test', output], { stdio: 'inherit' });
  process.exitCode = result.status ?? 1;
} finally {
  await rm(dir, { recursive: true, force: true });
}
