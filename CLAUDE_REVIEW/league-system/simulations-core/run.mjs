// Bundles and runs a simulation script of this folder with esbuild (from the api-server
// package) under plain Node. Usage: node CLAUDE_REVIEW/league-system/simulations-core/run.mjs <script.ts> [args...]
// The bundle is written to the OS temp directory, never into the repository.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const { build } = createRequire(join(root, 'artifacts/api-server/package.json'))('esbuild');
const [, , script, ...rest] = process.argv;
const out = join(tmpdir(), `league-sim-${script.replace(/\W/g, '_')}-${process.pid}.mjs`);
await build({
  entryPoints: [resolve(here, script)], outfile: out, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
  alias: { '@workspace/api-zod': join(root, 'lib/api-zod/src/index.ts') },
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
process.exit(spawnSync(process.execPath, [out, ...rest], { stdio: 'inherit' }).status ?? 1);
