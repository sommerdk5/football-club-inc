#!/usr/bin/env node
// Builds the capture game states (tools/saves.ts, real engine) into $FCI_BASELINE_WORK/saves.json.
//   nice -n 19 node CLAUDE_REVIEW/design/00-baseline/tools/gen-saves.mjs
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..');
const appDir = join(repo, 'artifacts/club-empire');
const work = process.env.FCI_BASELINE_WORK ?? join(tmpdir(), 'fci-baseline-harness');
mkdirSync(work, { recursive: true });
const { build } = createRequire(join(repo, 'artifacts/api-server/package.json'))('esbuild');
const bundle = join(work, 'saves.bundle.mjs');
await build({ entryPoints: [join(here, 'saves.ts')], outfile: bundle, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
const out = execFileSync(process.execPath, ['--max-old-space-size=4096', bundle], { cwd: appDir, maxBuffer: 1 << 28 }).toString();
writeFileSync(join(work, 'saves.json'), out);
const { states } = JSON.parse(out);
for (const [k, v] of Object.entries(states)) {
  const g = v && JSON.parse(v);
  console.log(k, g ? `${(v.length / 1024).toFixed(0)} KB, activeSeconds ${Math.round(g.activeSeconds)}, cash ${Math.round(g.cash)}, players ${g.players.length}, stadium ${g.stadiumOwned}` : '(no save: first-time experience)');
}
