// Bundles and runs a simulation script of this folder with esbuild (from the api-server
// package) under plain Node. Usage: node CLAUDE_REVIEW/league-system/simulations-core/run.mjs <script.ts> [args...]
// The bundle is written to the OS temp directory, never into the repository.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const { build } = createRequire(join(root, 'artifacts/api-server/package.json'))('esbuild');
const [, , script, ...rest] = process.argv;
// SIMULATION-ONLY variant of the Division-1 cap rule (doc 16): with FCI_SIM_CAP=top-half the
// bundle's copy of core.ts gets the "top-half hold" ranking in resolveDivisionCaps (an own team
// that KEPT its division and finished in the top half of its group holds the capped place
// before a promoted sibling; otherwise 'merit'). The repository's core is never changed and
// the app never sees this rule; the patch must match exactly or the run stops.
const RANK_MERIT = "const rank = (o: Outcome) => (merit ? (o.dir < 0 ? 0 : o.dir === 0 ? 1 : 2) : (o.dir === 0 ? 0 : o.dir > 0 ? 1 : 2));";
const RANK_TOP_HALF = "const rank = (o: Outcome) => (o.dir === 0 && o.pos <= o.D.m.length / 2 ? 0 : o.dir < 0 ? 1 : o.dir === 0 ? 2 : 3); (globalThis as { __FCI_TOP_HALF__?: boolean }).__FCI_TOP_HALF__ = true;";
const plugins = process.env.FCI_SIM_CAP === 'top-half' ? [{
  name: 'top-half-hold',
  setup(b) {
    b.onLoad({ filter: /game[\\/]league[\\/]core\.ts$/ }, async (args) => {
      const src = readFileSync(args.path, 'utf8');
      if (!src.includes(RANK_MERIT)) throw new Error('top-half patch: rank line in core.ts not found (core changed?)');
      return { contents: src.replace(RANK_MERIT, RANK_TOP_HALF), loader: 'ts' };
    });
  },
}] : [];
const out = join(tmpdir(), `league-sim-${script.replace(/\W/g, '_')}-${process.pid}.mjs`);
await build({
  entryPoints: [resolve(here, script)], outfile: out, bundle: true, platform: 'node', format: 'esm', logLevel: 'error', plugins,
  alias: { '@workspace/api-zod': join(root, 'lib/api-zod/src/index.ts') },
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
process.exit(spawnSync(process.execPath, [out, ...rest], { stdio: 'inherit' }).status ?? 1);
