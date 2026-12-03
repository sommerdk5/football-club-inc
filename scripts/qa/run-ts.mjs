#!/usr/bin/env node
// QA helper (l1-qa-final): bundle a QA TypeScript script against ANY worktree's sources and run it.
//   node scripts/qa/run-ts.mjs <worktree> <script.ts> [--payouts on|off] [args...]
// The script is copied to <worktree>/artifacts/club-empire/.qa-tmp/ so `../game/...` imports
// resolve against that worktree. --payouts sets LEAGUE_CONFIG.milestonePayouts before the
// script runs (league builds only). Bundles go to the OS temp dir.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
const argv = process.argv.slice(2);
const wt = resolve(argv.shift()); const script = resolve(argv.shift());
let payouts = null;
if (argv[0] === '--payouts') { argv.shift(); payouts = argv.shift(); }
const app = join(wt, 'artifacts/club-empire');
const { build } = createRequire(join(wt, 'artifacts/api-server/package.json'))('esbuild');
const tmp = join(app, `.qa-tmp-${process.pid}`); mkdirSync(tmp, { recursive: true });
const body = join(tmp, basename(script)); writeFileSync(body, readFileSync(script, 'utf8'));
let entry = body;
if (payouts) {
  entry = join(tmp, '__entry.ts');
  writeFileSync(entry, `import { LEAGUE_CONFIG } from '../game/league/config';\n(LEAGUE_CONFIG as { milestonePayouts: boolean }).milestonePayouts = ${payouts === 'on'};\nawait import('./${basename(script, '.ts')}');\n`);
}
const out = join(tmpdir(), `qa-${basename(script, '.ts')}-${process.pid}.mjs`);
try {
  await build({ entryPoints: [entry], outfile: out, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
    alias: { '@workspace/api-zod': join(wt, 'lib/api-zod/src/index.ts') },
    banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
} finally { rmSync(tmp, { recursive: true, force: true }); }
const r = spawnSync(process.execPath, ['--max-old-space-size=8192', out, ...argv], { cwd: app, stdio: 'inherit' });
rmSync(out, { force: true });
process.exit(r.status ?? 1);
