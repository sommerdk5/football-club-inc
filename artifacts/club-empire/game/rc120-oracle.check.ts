import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import manifest from './fixtures/rc120/manifest.json';
import { rc120AliasPlugin } from '../../../tests/rc120/esbuild-alias.mjs';
import { header } from '../../../tests/rc120/header.mjs';

// Guard for the frozen RC 1.2.0 save oracle in game/fixtures/rc120 (A-SAV-20, A-TEK-10, A-TEK-16).
// The oracle must stay byte-identical to commit 390eac2 forever:
//  1. every file starts with EXACTLY the frozen-oracle header (byte for byte, so no code can be
//     injected above the end marker), and the bytes below it have exactly the git blob SHA-1
//     recorded in manifest.json (so any edit fails, even without git);
//  2. no file is added to or missing from the oracle directory;
//  3. when git has commit 390eac2 (CI fetches full history), manifest.json itself is checked
//     against `git ls-tree`, so the manifest cannot be edited together with a file.
//     RC120_REQUIRE_GIT=1 (set in CI) turns a missing commit into a failure;
//  4. the oracle bundles without reaching outside the oracle directory (no current game code,
//     no current @workspace/api-zod), and it is the RC 1.2.0 version (Game.version 2, LS_REV).

const appDir = process.cwd();
const dir = join(appDir, 'game/fixtures/rc120');
const END = '// @rc120-oracle-end-header\n';
const blob = (buf: Buffer) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
type Entry = { source: string; path: string; blob: string; bytes: number };
const files = (manifest as { commit: string; files: Entry[] }).files;

async function main() {
  assert.match(manifest.commit, /^390eac2[0-9a-f]{33}$/, 'oracle must come from RC 1.2.0 commit 390eac2');
  assert.ok(files.length >= 20, 'manifest lists the vendored files');

  // 1. header + content hash per file.
  for (const f of files) {
    const buf = readFileSync(join(dir, f.path));
    const head = Buffer.from(header(f.source), 'utf8');
    assert.ok(buf.subarray(0, head.length).equals(head), `${f.path}: header is not exactly the frozen-oracle header (edited or code injected above the end marker)`);
    assert.equal(buf.indexOf(END), head.length - END.length, `${f.path}: end marker must close the fixed header`);
    const body = buf.subarray(head.length);
    assert.equal(body.length, f.bytes, `${f.path}: size differs from RC 1.2.0 -- the frozen oracle was edited`);
    assert.equal(blob(body), f.blob, `${f.path}: content differs from RC 1.2.0 -- the frozen oracle was edited`);
  }

  // 2. exactly these files (plus manifest and README).
  const walk = (d: string): string[] => readdirSync(d).flatMap(n => statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [relative(dir, join(d, n))]);
  const present = walk(dir).sort();
  assert.deepEqual(present, [...files.map(f => f.path), 'README.md', 'manifest.json'].sort(), 'oracle directory contents');

  // 3. manifest against git.
  const git = (args: string[]) => spawnSync('git', args, { cwd: appDir, encoding: 'utf8' });
  const has = git(['cat-file', '-e', `${manifest.commit}^{commit}`]).status === 0;
  if (has) {
    for (const f of files) {
      const out = git(['ls-tree', '--full-tree', manifest.commit, '--', f.source]);
      assert.equal(out.status, 0, out.stderr);
      assert.equal(out.stdout.split(/\s+/)[2], f.blob, `${f.source}: manifest blob differs from git ${manifest.commit}`);
    }
    console.log(`manifest verified against git commit ${manifest.commit}`);
  } else if (process.env.RC120_REQUIRE_GIT === '1') {
    assert.fail(`commit ${manifest.commit} is not in this clone (fetch full history); RC120_REQUIRE_GIT=1`);
  } else {
    console.log(`NOTE: commit ${manifest.commit} not available locally; manifest checked only by content hashes (CI sets RC120_REQUIRE_GIT=1)`);
  }

  // 4. isolation: bundle the oracle's entry points and list every input.
  const { build } = createRequire(join(appDir, '../api-server/package.json'))('esbuild');
  const result = await build({
    entryPoints: [join(dir, 'game/savePersistence.ts'), join(dir, 'game/sim.ts'), join(dir, 'game/saveCheckpoint.ts')],
    bundle: true, write: false, platform: 'node', format: 'esm', metafile: true, logLevel: 'error', outdir: '/nonexistent',
    plugins: [rc120AliasPlugin(appDir)],
  });
  const inputs = Object.keys(result.metafile.inputs).map((p: string) => relative(dir, join(process.cwd(), p)));
  const outside = inputs.filter(p => p.startsWith('..'));
  assert.deepEqual(outside, [], 'the oracle must only import vendored files');
  assert.equal(inputs.length, files.length, 'every vendored file is part of the oracle (no dead copies)');

  const rc = await import('./fixtures/rc120/game/engine');
  const types = await import('./fixtures/rc120/game/league/types');
  assert.equal(rc.createGame(0).version, 2);
  assert.equal(types.LS_REV, 1, 'RC 1.2.0 LS_REV');
  assert.equal(rc.BALANCE_REVISION, 1, 'RC 1.2.0 BALANCE_REVISION');
  console.log(`rc120 oracle intact: ${files.length} files byte-identical to ${manifest.commit.slice(0, 7)}, isolated bundle (${inputs.length} inputs).`);
}
main().catch((error) => { console.error(error); process.exit(1); });
