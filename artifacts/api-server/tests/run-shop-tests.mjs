import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

// Each integration file is bundled separately and run in its own Node test process.
const entries = ['shop.integration.ts', 'hardening.integration.ts'];

const dir = await mkdtemp(join(tmpdir(), 'football-shop-tests-'));
try {
  const outputs = [];
  for (const entry of entries) {
    const output = join(dir, entry.replace(/\.ts$/, '.test.cjs'));
    await build({
      entryPoints: [new URL(`./${entry}`, import.meta.url).pathname],
      outfile: output, bundle: true, platform: 'node', format: 'cjs', external: ['pg-native'],
    });
    outputs.push(output);
  }
  const result = spawnSync(process.execPath, ['--test', ...outputs], { stdio: 'inherit' });
  process.exitCode = result.status ?? 1;
} finally {
  await rm(dir, { recursive: true, force: true });
}
