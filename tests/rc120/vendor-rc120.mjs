#!/usr/bin/env node
// Vendors the FROZEN RC 1.2.0 save path (commit 390eac2, Build A = 1.2.0 build 7) into
// artifacts/club-empire/game/fixtures/rc120/ as a read-only oracle (MASTER-del-A A-SAV-20, A-TEK-10).
//
//   node tests/rc120/vendor-rc120.mjs            refuses if the oracle already exists
//   node tests/rc120/vendor-rc120.mjs --verify   only re-derives the manifest from git and compares
//
// Files are copied byte-for-byte from `git show 390eac2:<path>` with a fixed comment header
// prepended. The manifest records the git blob SHA-1 of each original file, so the guard
// (game/rc120-oracle.check.ts) can prove the oracle equals RC 1.2.0 without network or git.
// Never re-run this to "update" the oracle: RC 1.2.0 is frozen (A-INV-02).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RC120_COMMIT = '390eac2';
export const HEADER_END = '// @rc120-oracle-end-header';
export const FILES = [
  'artifacts/club-empire/game/config.ts',
  'artifacts/club-empire/game/engine.ts',
  'artifacts/club-empire/game/offices.ts',
  'artifacts/club-empire/game/playerIdentity.ts',
  'artifacts/club-empire/game/playerNames.ts',
  'artifacts/club-empire/game/saveCheckpoint.ts',
  'artifacts/club-empire/game/savePersistence.ts',
  'artifacts/club-empire/game/sim.ts',
  'artifacts/club-empire/game/league/archive.ts',
  'artifacts/club-empire/game/league/careers.ts',
  'artifacts/club-empire/game/league/clubs.ts',
  'artifacts/club-empire/game/league/config.ts',
  'artifacts/club-empire/game/league/core.ts',
  'artifacts/club-empire/game/league/hook.ts',
  'artifacts/club-empire/game/league/migrate.ts',
  'artifacts/club-empire/game/league/milestones.ts',
  'artifacts/club-empire/game/league/rng.ts',
  'artifacts/club-empire/game/league/strength.ts',
  'artifacts/club-empire/game/league/types.ts',
  'lib/api-zod/src/shop.ts',
];

/** Path inside the oracle directory: artifacts/club-empire/game/x.ts -> game/x.ts, lib/... unchanged. */
export const oraclePath = (p) => p.replace(/^artifacts\/club-empire\//, '');
export const header = (p) => [
  `// FROZEN ORACLE - NEVER EDIT THIS FILE.`,
  `// Verbatim copy of ${p} from RC 1.2.0 (commit ${RC120_COMMIT}, Build A), vendored by tests/rc120/vendor-rc120.mjs.`,
  `// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.`,
  HEADER_END,
  '',
].join('\n');
export const blobSha = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = join(root, 'artifacts/club-empire/game/fixtures/rc120');

if (import.meta.url === `file://${process.argv[1]}`) {
  const verify = process.argv.includes('--verify');
  const full = execFileSync('git', ['rev-parse', `${RC120_COMMIT}^{commit}`], { cwd: root }).toString().trim();
  const entries = FILES.map(p => {
    const buf = execFileSync('git', ['show', `${full}:${p}`], { cwd: root, maxBuffer: 1 << 26 });
    const lsTree = execFileSync('git', ['ls-tree', full, p], { cwd: root }).toString().split(/\s+/)[2];
    const sha = blobSha(buf);
    if (sha !== lsTree) throw new Error(`${p}: computed blob ${sha} != git ls-tree ${lsTree}`);
    return { source: p, path: oraclePath(p), blob: sha, bytes: buf.length, buf };
  });
  const manifest = { commit: full, note: 'Frozen RC 1.2.0 save oracle. Never edit; see README.md.', files: entries.map(({ buf, ...e }) => e) };
  if (verify) {
    const have = JSON.parse(readFileSync(join(outDir, 'manifest.json'), 'utf8'));
    if (JSON.stringify(have) !== JSON.stringify(manifest)) { console.error('manifest differs from git'); process.exit(1); }
    console.log(`manifest matches git ${full} (${entries.length} files)`);
  } else {
    if (existsSync(join(outDir, 'manifest.json'))) { console.error('oracle already vendored; it is frozen and must not be regenerated'); process.exit(1); }
    for (const e of entries) {
      const dest = join(outDir, e.path);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, Buffer.concat([Buffer.from(header(e.source)), e.buf]));
    }
    writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`vendored ${entries.length} files from ${full}`);
  }
}
