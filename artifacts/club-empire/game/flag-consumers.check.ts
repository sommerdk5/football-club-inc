// Round 3 (owner decision D2, 6.12.2026: "verificér at øvrige flag har effekt"): every flag in a
// launch list (flagBuildPolicy.js launchFlags('tf-a') and launchFlags('production')) must have a
// consumer in app code, so switching it on can change something.
//
// Consumer = an app source file (app/, components/, hooks/, context/, game/; NOT game/contracts/,
// game/fixtures/, *.check.ts or test support) whose code, comments removed, both calls/imports
// isFeatureEnabled or useFeatureFlag AND names the flag as a string literal ('x.y' or "x.y").
// Build-time flags (flagBuildPolicy.js BUILD_TIME_FLAGS, e.g. brand.shortName) may instead be
// consumed by app.config.js or a local CommonJS file it requires, through parseFlagList.
// The consumer list (file:line) is printed; CLAUDE_REVIEW/impl/runde3/flag-effekt.md describes
// what each flag visibly changes.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import { FLAG_REGISTRY, isFlagName } from './contracts/flagRegistry';
import { ACTIVE_TUNING } from './contracts/tuning';

const appDir = process.cwd(); // run-checks.mjs runs checks with cwd = artifacts/club-empire
const policy = createRequire(join(appDir, 'package.json'))('./game/contracts/flagBuildPolicy.js') as {
  KNOWN_FLAGS: readonly string[]; LAUNCH_PROFILES: readonly string[]; BUILD_TIME_FLAGS: readonly string[];
  launchFlags(profile: string): string[];
};
let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };

const ROOTS = ['app', 'components', 'hooks', 'context', 'game'];
const SKIP_DIR = new Set(['node_modules', 'fixtures', 'contracts', '.check-build']);
const isTestFile = (f: string) => /\.check\.tsx?$/.test(f) || /(^|\/)testSupport\.tsx?$/.test(f) || /Scenario\.tsx?$/.test(f);
const files: string[] = [];
const walk = (dir: string) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIR.has(e.name)) walk(p); }
    else if (/\.(ts|tsx|js)$/.test(e.name) && !isTestFile(e.name)) files.push(p);
  }
};
for (const r of ROOTS) if (statSync(join(appDir, r), { throwIfNoEntry: false })?.isDirectory()) walk(join(appDir, r));
ok(files.length > 50, `app sources found (${files.length})`);
ok(!files.some(f => relative(appDir, f).startsWith(join('game', 'contracts'))), 'game/contracts/ is not searched');

/** Comments removed, line structure kept (block comments become blank lines). Strings with "//"
 *  inside quotes are kept: a line comment starts only at line start or after whitespace. */
const stripComments = (src: string) => src
  .replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))
  .split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
const code = new Map(files.map(f => [f, stripComments(readFileSync(f, 'utf8'))]));
const readsFlags = (src: string) => /\b(isFeatureEnabled|useFeatureFlag)\b/.test(src);
const literal = (flag: string) => new RegExp(`(['"\`])${flag.replace(/\./g, '\\.')}\\1`);

/** file:line of every runtime consumer of `flag`. */
function consumers(flag: string): string[] {
  const out: string[] = [];
  for (const [f, src] of code) {
    if (!readsFlags(src)) continue;
    src.split('\n').forEach((line, i) => { if (literal(flag).test(line)) out.push(`${relative(appDir, f)}:${i + 1}`); });
  }
  return out;
}
/** file:line of build-time consumers: app.config.js and the local files it requires (parseFlagList). */
function buildTimeConsumers(flag: string): string[] {
  const cfg = 'app.config.js';
  const cfgSrc = stripComments(readFileSync(join(appDir, cfg), 'utf8'));
  const required = [...cfgSrc.matchAll(/require\(['"](\.\/[^'"]+)['"]\)/g)].map(m => m[1].replace(/^\.\//, '')).map(p => (p.endsWith('.js') ? p : `${p}.js`));
  const out: string[] = [];
  for (const rel of [cfg, ...required]) {
    if (rel.startsWith('game/contracts/')) continue;
    const src = rel === cfg ? cfgSrc : stripComments(readFileSync(join(appDir, rel), 'utf8'));
    if (rel !== cfg && !/\bparseFlagList\b/.test(src)) continue;
    src.split('\n').forEach((line, i) => { if (literal(flag).test(line)) out.push(`${rel}:${i + 1}`); });
  }
  return out;
}

// Self-test of the search: a name nobody uses has no consumer; a comment does not count.
ok(consumers('x.notAFlag').length === 0, 'unknown name: no consumer');
ok(stripComments("a // 'ui.hudV2'\n/* 'ui.hudV2' */ b").includes('ui.hudV2') === false, 'comments are ignored');
ok(stripComments("const u = 'https://x'; f('ui.hudV2')").includes("'ui.hudV2'"), 'URLs in strings do not cut the line');

const launch = [...new Set(policy.LAUNCH_PROFILES.flatMap(p => policy.launchFlags(p)))];
ok(launch.length > 0, 'launch lists are not empty');
for (const f of policy.BUILD_TIME_FLAGS) ok(policy.KNOWN_FLAGS.includes(f), `build-time flag ${f} is registered`);
const rows: string[] = [];
const missing: string[] = [];
for (const flag of launch) {
  const runtime = consumers(flag);
  const build = policy.BUILD_TIME_FLAGS.includes(flag) ? buildTimeConsumers(flag) : [];
  const all = [...runtime, ...build];
  if (!all.length) missing.push(flag);
  rows.push(`  ${flag.padEnd(26)} ${all.length ? all.join(', ') : 'NO CONSUMER'}`);
  n++;
}
// A flag whose TUNING key has no value stays OFF even when listed (A-CFG-03): no effect either.
for (const flag of launch) {
  ok(isFlagName(flag), `${flag} is registered`);
  if (!isFlagName(flag)) continue;
  for (const k of FLAG_REGISTRY[flag].requiresTuning) ok((ACTIVE_TUNING as Record<string, unknown>)[k] !== undefined, `${flag}: TUNING ${k} has a value (else the flag stays OFF)`);
}
console.log(`Launch flags and their consumers (${launch.length}):\n${rows.join('\n')}`);
assert.deepEqual(missing, [], `launch flag(s) without an isFeatureEnabled/useFeatureFlag consumer in app code: ${missing.join(', ')}`);

console.log(`flag-consumers checks passed (${n} assertions)`);
