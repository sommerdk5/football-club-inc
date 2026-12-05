# Frozen RC 1.2.0 save oracle — never edit

Verbatim copy of the save parsing/loading path of RC 1.2.0 (commit `390eac29a04d3bfcc581bcba37df989baf194f22`,
Build A = 1.2.0 build 7, branch `claude/release-candidate-1.2.0`). It is the "frosset kopi af RC 1.2.0's
`parseSave`" required by MASTER-del-A A-SAV-20 / A-TEK-10 and used by `game/save-roundtrip.check.ts`
(new → 1.2.0 → new) and the other WP03 save checks.

- Every `.ts` file starts with a 4-line frozen-oracle header; everything below
  `// @rc120-oracle-end-header` is byte-identical to the original file.
- `manifest.json` lists the original path, git blob SHA-1 and size of each file.
- `game/rc120-oracle.check.ts` fails if any byte changes, a file is added or removed, the manifest
  disagrees with git, or the oracle imports anything outside this directory.
- `@workspace/api-zod` resolves to the vendored `lib/api-zod/src/shop.ts` for files in this directory
  (`tests/rc120/esbuild-alias.mjs`, used by `scripts/run-checks.mjs`).
- Vendored once with `node tests/rc120/vendor-rc120.mjs`; `--verify` re-derives the manifest from git.
  RC 1.2.0 is frozen (A-INV-02), so the oracle is never regenerated or "updated".
- Not imported by the app; only by checks.
