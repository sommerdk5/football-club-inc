#!/usr/bin/env node
// Unified test runner for Football Club Inc.
//
// Usage (from the repository root):
//   pnpm test                 typecheck + game checks + shop integration test
//   pnpm run test:checks      game checks only (no database needed)
//   node scripts/run-checks.mjs [--skip-typecheck] [--skip-shop] [--require-db] [--only=<name>] [--with-bundle-export]
//   (--only=typecheck:checks runs only the typecheck of the check files)
//
// api-security (artifacts/api-server/tests/security.test.ts: rate-limit client IP, bounded limiter,
// CORS allowlist; database-free) always runs.
// test-save-build-guard (scripts/check-test-save-build.mjs) and signing-secrets-guard
// (scripts/check-no-signing-secrets.mjs: no .p12/.p8/profile/credentials.json/.env/private key may be
// tracked) always run; --with-bundle-export
// adds its `expo export` stage (flag set + production domain spellings → 0 feature strings).
//
// The shop integration test needs DATABASE_URL pointing at an ISOLATED local
// Postgres database named "heliumdb" (the test itself refuses any other name).
// It also creates (and always drops) a throw-away heliumdb_staging_<hex> database on the
// same server to play the staging API in shopSessionDomains.integration.ts.
// Without DATABASE_URL it is reported as SKIPPED, unless --require-db is given
// (CI uses --require-db so a missing database can never look like a pass).
//
// WP03 save checks (save-roundtrip, save-migration, save-budget, save-exportimport, rc120-oracle; MASTER-del-A §4):
// they compare against the frozen RC 1.2.0 oracle in game/fixtures/rc120. SAVE_TIER=T2 (nightly)
// adds the 400/1,000 h corpus and enforces the perf budgets. Cases that need the WP02 save
// framework are run and listed as PENDING in the summary; they are never counted as passed.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rc120AliasPlugin } from '../tests/rc120/esbuild-alias.mjs';
import { optionalModulePlugin } from '../tests/save/optional-module.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const appDir = join(root, 'artifacts/club-empire');
const gameDir = join(appDir, 'game');
const apiDir = join(root, 'artifacts/api-server');
const args = new Set(process.argv.slice(2));
const only = [...args].find(a => a.startsWith('--only='))?.slice('--only='.length);

// Check files that are not tests and must never run automatically.
const EXCLUDED = new Map([
  ['capture-office-baseline', 'historical fixture generator; refuses to run on current sources by design'],
]);

// esbuild is a dependency of the api-server package.
const { build } = createRequire(join(apiDir, 'package.json'))('esbuild');

const results = [];
const pendingCases = [];
const record = (name, status, ms, note = '') => {
  results.push({ name, status, ms, note });
  const icon = status === 'PASS' ? '✔' : status === 'SKIP' ? '–' : '✘';
  console.log(`${icon} ${status} ${name} (${(ms / 1000).toFixed(1)}s)${note ? ` — ${note}` : ''}`);
};
const run = (cmd, cmdArgs, opts = {}) =>
  spawnSync(cmd, cmdArgs, { stdio: 'inherit', ...opts }).status ?? 1;

if (!args.has('--skip-typecheck') && !only) {
  console.log('\n=== typecheck ===');
  const t = Date.now();
  const code = run('pnpm', ['run', 'typecheck'], { cwd: root });
  record('typecheck', code === 0 ? 'PASS' : 'FAIL', Date.now() - t);
}

// Typecheck of the check files themselves (artifacts/club-empire/tsconfig.checks.json: the app's
// options + Node types), which the app's tsconfig excludes. Existing RC check files with type
// errors are on a TEMPORARY allowlist with their exact error count: more errors in such a file,
// or any error in another file, fails; a file that becomes clean is reported so it can be removed.
// Do not add new entries for new files. (WP03; CLAUDE_REVIEW/impl/wp03-rapport.md)
const CHECKS_TYPECHECK_ALLOWLIST = new Map([
  ['game/league-ui-data.check.ts', { errors: 2, reason: 'RC 1.2.0: ResultRow fixture lacks display/role/scored; string|null' }],
  ['game/offices.check.ts', { errors: 3, reason: 'RC 1.2.0: untyped index into Game, deliberately invalid office shapes' }],
  ['game/testSave.check.ts', { errors: 4, reason: "RC 1.2.0: imports esbuild (not a club-empire dependency) and untyped callbacks" }],
]);
if (!args.has('--skip-typecheck') && (!only || only === 'typecheck:checks')) {
  console.log('\n=== typecheck:checks ===');
  const t = Date.now();
  const tsc = spawnSync('pnpm', ['exec', 'tsc', '-p', 'tsconfig.checks.json'], { cwd: appDir, encoding: 'utf8' });
  const out = `${tsc.stdout ?? ''}${tsc.stderr ?? ''}`;
  const perFile = new Map();
  for (const m of out.matchAll(/^([^\s(][^(]*)\(\d+,\d+\): error TS\d+/gm)) perFile.set(m[1], (perFile.get(m[1]) ?? 0) + 1);
  const problems = [], notes = [];
  for (const [file, n] of perFile) {
    const allowed = CHECKS_TYPECHECK_ALLOWLIST.get(file);
    if (!allowed) problems.push(`${file}: ${n} error(s)`);
    else if (n > allowed.errors) problems.push(`${file}: ${n} errors > ${allowed.errors} allowed`);
  }
  for (const [file, a] of CHECKS_TYPECHECK_ALLOWLIST) if (!perFile.has(file)) notes.push(`${file} is clean: remove it from the allowlist`);
  if (tsc.status !== 0 && perFile.size === 0) problems.push(`tsc failed without file errors: ${out.slice(0, 500)}`);
  if (problems.length) console.log(out);
  for (const n of notes) console.log(`note: ${n}`);
  const allowedCount = [...perFile].filter(([f]) => CHECKS_TYPECHECK_ALLOWLIST.has(f)).reduce((a, [, n]) => a + n, 0);
  record('typecheck:checks', problems.length ? 'FAIL' : 'PASS', Date.now() - t,
    problems.length ? problems.join('; ') : `${allowedCount} allowlisted error(s) in ${CHECKS_TYPECHECK_ALLOWLIST.size} RC file(s)`);
}

// Bundles are written next to game/ so relative import.meta.url paths
// (e.g. '../assets/grounds/') resolve exactly as they do from the source file.
// File names carry this run's pid and only this run's files are removed afterwards, so two runs
// at the same time never delete each other's bundles or reports.
const outDir = join(appDir, '.check-build');
const own = [];
mkdirSync(outDir, { recursive: true });
try {
  // game/*.check.ts and checks in sub-folders (e.g. game/save/*.check.ts -> name "save/x");
  // fixtures/ holds frozen or generated data and is never searched.
  const findChecks = (dir, prefix = '') => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? (e.name === 'fixtures' || e.name === 'node_modules' ? [] : findChecks(join(dir, e.name), `${prefix}${e.name}/`))
      : e.name.endsWith('.check.ts') ? [`${prefix}${e.name}`] : []);
  const checks = findChecks(gameDir)
    .map(f => f.slice(0, -'.check.ts'.length))
    .filter(n => !only || n === only)
    .sort();
  for (const name of checks) {
    if (EXCLUDED.has(name)) {
      record(`check:${name}`, 'SKIP', 0, EXCLUDED.get(name));
      continue;
    }
    console.log(`\n=== check:${name} ===`);
    const t = Date.now();
    const outfile = join(outDir, `${name}.${process.pid}.mjs`);
    own.push(outfile);
    try {
      await build({
        entryPoints: [join(gameDir, `${name}.check.ts`)],
        outfile, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
        // The frozen RC 1.2.0 oracle (game/fixtures/rc120) uses its own vendored @workspace/api-zod.
        // 'optional:<path>' imports resolve to an empty stub when the module is not in this build.
        plugins: [rc120AliasPlugin(appDir), optionalModulePlugin()],
        // Some transitive CommonJS code calls require(); give ESM bundles one.
        banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
      });
    } catch (error) {
      record(`check:${name}`, 'FAIL', Date.now() - t, `bundle error: ${error.message}`);
      continue;
    }
    // Save checks (tests/save/harness.ts) report their pending cases (spec behaviour awaiting WP02)
    // through this file, so a pending case is listed in the summary and never hidden in a PASS.
    const reportFile = join(outDir, `${name.replaceAll('/', '__')}.${process.pid}.report.json`);
    own.push(reportFile);
    const code = run(process.execPath, [outfile], { cwd: appDir, env: { ...process.env, CHECK_REPORT_FILE: reportFile } });
    const report = existsSync(reportFile) ? JSON.parse(readFileSync(reportFile, 'utf8')) : null;
    if (report?.pendingCases?.length) pendingCases.push(...report.pendingCases.map(c => `check:${name} ${c}`));
    record(`check:${name}`, code === 0 ? 'PASS' : 'FAIL', Date.now() - t,
      report ? `${report.passed} passed, ${report.failed} failed, ${report.pending} pending (awaiting WP02)${report.unexpectedPass ? `, ${report.unexpectedPass} UNEXPECTED PASS` : ''}` : '');
  }
} finally {
  for (const f of own) rmSync(f, { force: true });
  try { if (readdirSync(outDir, { recursive: true }).every(f => !String(f).endsWith('.mjs') && !String(f).endsWith('.json'))) rmSync(outDir, { recursive: true, force: true }); } catch { /* another run owns it */ }
}

if (!only || only === 'test-save-build-guard') {
  console.log('\n=== test-save-build-guard ===');
  const t = Date.now();
  const guardArgs = [join(root, 'scripts/check-test-save-build.mjs'), ...(args.has('--with-bundle-export') ? ['--export'] : [])];
  const code = run(process.execPath, guardArgs, { cwd: root });
  record('test-save-build-guard', code === 0 ? 'PASS' : 'FAIL', Date.now() - t, args.has('--with-bundle-export') ? 'with expo export' : '');
}

if (!only || only === 'signing-secrets-guard') {
  console.log('\n=== signing-secrets-guard ===');
  const t = Date.now();
  const code = run(process.execPath, [join(root, 'scripts/check-no-signing-secrets.mjs')], { cwd: root });
  record('signing-secrets-guard', code === 0 ? 'PASS' : 'FAIL', Date.now() - t);
}

if (!only || only === 'api-security') {
  console.log('\n=== api-security ===');
  const t = Date.now();
  const code = run('pnpm', ['run', 'test:security'], { cwd: apiDir });
  record('api-security', code === 0 ? 'PASS' : 'FAIL', Date.now() - t, 'database-free');
}

if (!args.has('--skip-shop') && (!only || only === 'shop')) {
  const t = Date.now();
  if (!process.env.DATABASE_URL) {
    record('shop-integration', args.has('--require-db') ? 'FAIL' : 'SKIP', 0,
      'DATABASE_URL not set (needs an isolated local Postgres database named heliumdb)');
  } else {
    console.log('\n=== shop-integration ===');
    const code = run('pnpm', ['run', 'test:shop'], { cwd: apiDir });
    record('shop-integration', code === 0 ? 'PASS' : 'FAIL', Date.now() - t);
  }
}

const count = s => results.filter(r => r.status === s).length;
console.log(`\nSummary: ${count('PASS')} passed, ${count('FAIL')} failed, ${count('SKIP')} skipped`);
for (const r of results.filter(r => r.status !== 'PASS')) console.log(`  ${r.status} ${r.name}${r.note ? ` — ${r.note}` : ''}`);
if (pendingCases.length) {
  console.log(`Pending save cases (run, not counted as passed; awaiting WP02): ${pendingCases.length}`);
  for (const c of pendingCases) console.log(`  PENDING ${c}`);
}
process.exitCode = count('FAIL') > 0 ? 1 : 0;
