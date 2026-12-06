// Round 3 (owner decision D2, 6.12.2026: "verificér at øvrige flag har effekt"): every flag in a
// launch list (flagBuildPolicy.js launchFlags('tf-a') and launchFlags('production')) must have a
// LIVE consumer in app code, so switching it on can change something. Review R1 (d2bc1b7): a dead
// file or a loose string must not count.
//
// Runtime consumer = a call whose FIRST ARGUMENT is the flag name as a string literal:
//   isFeatureEnabled('x.y') / useFeatureFlag('x.y'), or a known wrapper (KNOWN_WRAPPERS below:
//   only in its own file, and only while that file still feeds the wrapper from isFeatureEnabled),
// in a file that is REACHABLE through (non-type) imports from the expo-router entry points (every
// file under app/), and that is not in game/contracts/, a check or test support.
// Build-time consumer (flagBuildPolicy.js BUILD_TIME_FLAGS, e.g. brand.shortName): a file reachable
// from app.config.js through require() that tests parseFlagList(...).includes(<the flag>), directly
// or through a const holding the literal.
// Comments are ignored. Required TUNING keys must have a value (else the flag stays OFF).
// The consumer list (file:line) is printed; CLAUDE_REVIEW/impl/runde3/flag-effekt.md describes
// what each flag visibly changes. The self-tests at the end replay the reviewer's mutations.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, posix, relative, sep } from 'node:path';
import { FLAG_REGISTRY, isFlagName } from './contracts/flagRegistry';
import { ACTIVE_TUNING } from './contracts/tuning';

const appDir = process.cwd(); // run-checks.mjs runs checks with cwd = artifacts/club-empire
const policy = createRequire(join(appDir, 'package.json'))('./game/contracts/flagBuildPolicy.js') as {
  KNOWN_FLAGS: readonly string[]; LAUNCH_PROFILES: readonly string[]; BUILD_TIME_FLAGS: readonly string[];
  launchFlags(profile: string): string[];
};
let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };

/** Wrappers that pass their first argument straight to isFeatureEnabled. `proof` must match in
 *  `file`, otherwise the wrapper does not count. Calls count only inside `file`. */
const KNOWN_WRAPPERS: readonly { file: string; name: string; proof: RegExp }[] = [
  { file: 'game/calendarFlags.ts', name: 'wp05Flag', proof: /const WP04_SOURCE: FlagSource = name => isFeatureEnabled\(name\);[\s\S]*export function wp05Flag\(name: Wp05Flag\): boolean \{\s*try \{ return source\(name\) === true; \}/ },
  { file: 'context/clubLoad.ts', name: 'flag', proof: /\(flag: \(name: 'save\.partASections'\) => boolean = isFeatureEnabled\)/ },
];

// --- sources ---------------------------------------------------------------------------------------
type Files = Map<string, string>; // posix path relative to artifacts/club-empire -> source
const SKIP_DIR = new Set(['node_modules', 'fixtures', 'dist', 'ios', 'android', 'assets']);
const isTestFile = (f: string) => /\.check\.tsx?$/.test(f) || /(^|\/)testSupport\.tsx?$/.test(f) || /Scenario\.tsx?$/.test(f);
function readSources(): Files {
  const out: Files = new Map();
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) { if (!SKIP_DIR.has(e.name) && !e.name.startsWith('.')) walk(p); }
      else if (/\.(ts|tsx|js)$/.test(e.name)) out.set(relative(appDir, p).split(sep).join('/'), readFileSync(p, 'utf8'));
    }
  };
  walk(appDir);
  return out;
}

/** Comments removed, line structure kept. A line comment starts only at line start or after
 *  whitespace, so "https://" inside a string survives. */
const stripComments = (src: string) => src
  .replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))
  .split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');

// --- import graph ----------------------------------------------------------------------------------
const EXT = ['', '.ts', '.tsx', '.js', '.ios.tsx', '.ios.ts', '.native.tsx', '.native.ts', '/index.ts', '/index.tsx', '/index.js'];
function resolve(files: Files, from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith('@/')) base = spec.slice(2);
  else if (spec.startsWith('./') || spec.startsWith('../')) base = posix.normalize(posix.join(posix.dirname(from), spec));
  else return null; // packages
  for (const e of EXT) if (files.has(base + e)) return base + e;
  return null;
}
/** Runtime import specifiers (type-only imports and exports skipped). */
function importsOf(src: string): string[] {
  const code = stripComments(src);
  const out: string[] = [];
  for (const m of code.matchAll(/\b(import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g)) if (!m[2]) out.push(m[4]);
  for (const m of code.matchAll(/\bimport\s*['"]([^'"]+)['"]/g)) out.push(m[1]);
  for (const m of code.matchAll(/\b(?:import|require)\(\s*['"]([^'"]+)['"]\s*\)/g)) out.push(m[1]);
  return out;
}
function reachable(files: Files, entries: readonly string[]): Set<string> {
  const seen = new Set<string>();
  const todo = [...entries];
  while (todo.length) {
    const f = todo.pop()!;
    if (seen.has(f) || !files.has(f)) continue;
    seen.add(f);
    for (const spec of importsOf(files.get(f)!)) { const r = resolve(files, f, spec); if (r && !seen.has(r)) todo.push(r); }
  }
  return seen;
}
const appEntries = (files: Files) => [...files.keys()].filter(f => f.startsWith('app/') && !isTestFile(f));

// --- consumers -------------------------------------------------------------------------------------
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const callOf = (fn: string, flag: string) => new RegExp(`(?<![\\w.$])${esc(fn)}\\(\\s*(['"\`])${esc(flag)}\\1\\s*[,)]`);

/** file:line of every live runtime consumer of `flag`. */
function runtimeConsumers(files: Files, flag: string): string[] {
  const out: string[] = [];
  for (const f of reachable(files, appEntries(files))) {
    if (f.startsWith('game/contracts/') || isTestFile(f) || !/\.(ts|tsx)$/.test(f)) continue;
    const code = stripComments(files.get(f)!);
    const fns = ['isFeatureEnabled', 'useFeatureFlag', ...KNOWN_WRAPPERS.filter(w => w.file === f && w.proof.test(code)).map(w => w.name)];
    code.split('\n').forEach((line, i) => { if (fns.some(fn => callOf(fn, flag).test(line))) out.push(`${f}:${i + 1}`); });
  }
  return out.sort();
}
/** file:line of build-time consumers: files required from app.config.js that test the flag with parseFlagList. */
function buildTimeConsumers(files: Files, flag: string): string[] {
  const out: string[] = [];
  for (const f of reachable(files, ['app.config.js'])) {
    if (f.startsWith('game/contracts/')) continue;
    const code = stripComments(files.get(f)!);
    if (!/\bparseFlagList\(/.test(code)) continue;
    const consts = [...code.matchAll(new RegExp(`\\bconst\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*(['"])${esc(flag)}\\2`, 'g'))].map(m => m[1]);
    const tests = [`(['"])${esc(flag)}\\1`, ...consts.map(esc)].map(a => new RegExp(`parseFlagList\\([^)]*\\)\\s*\\.includes\\(\\s*(?:${a})\\s*\\)`));
    code.split('\n').forEach((line, i) => { if (tests.some(t => t.test(line))) out.push(`${f}:${i + 1}`); });
  }
  return out;
}
const consumersOf = (files: Files, flag: string) =>
  [...runtimeConsumers(files, flag), ...(policy.BUILD_TIME_FLAGS.includes(flag) ? buildTimeConsumers(files, flag) : [])];

// --- the real app --------------------------------------------------------------------------------
const files = readSources();
ok(appEntries(files).length > 10, `expo-router entry points found (${appEntries(files).length})`);
const live = reachable(files, appEntries(files));
ok(live.size > 50 && live.has('components/ui.tsx') && live.has('game/engine.ts'), `import graph reaches the app (${live.size} files)`);
for (const w of KNOWN_WRAPPERS) ok(files.has(w.file) && w.proof.test(stripComments(files.get(w.file)!)), `wrapper ${w.name} in ${w.file} still feeds isFeatureEnabled`);

const launch = [...new Set(policy.LAUNCH_PROFILES.flatMap(p => policy.launchFlags(p)))];
ok(launch.length > 0, 'launch lists are not empty');
for (const f of policy.BUILD_TIME_FLAGS) ok(policy.KNOWN_FLAGS.includes(f), `build-time flag ${f} is registered`);
for (const flag of launch) {
  ok(isFlagName(flag), `${flag} is registered`);
  if (!isFlagName(flag)) continue;
  for (const k of FLAG_REGISTRY[flag].requiresTuning) ok((ACTIVE_TUNING as Record<string, unknown>)[k] !== undefined, `${flag}: TUNING ${k} has a value (else the flag stays OFF)`);
}
const rows: string[] = [];
const missing: string[] = [];
for (const flag of launch) {
  const all = consumersOf(files, flag);
  if (!all.length) missing.push(flag);
  rows.push(`  ${flag.padEnd(26)} ${all.length ? all.join(', ') : 'NO CONSUMER'}`);
  n++;
}
console.log(`Launch flags and their live consumers (${launch.length}):\n${rows.join('\n')}`);
assert.deepEqual(missing, [], `launch flag(s) without a live isFeatureEnabled/useFeatureFlag consumer reachable from app/: ${missing.join(', ')}`);

// --- self-tests: the reviewer's mutations (REVIEW-r3-release-d2bc1b7 R1) ---------------------------
{
  const FLAG = 'calendar.youthSeasonLabel';
  const real = 'game/calendarFlags.ts';
  const entry = 'app/history.tsx';
  ok(files.get(real)!.includes(`isFeatureEnabled('${FLAG}')`) && files.has(entry), 'self-test base: the real consumer and an app entry are where expected');
  const base = new Map(files);
  base.set(real, files.get(real)!.replace(`isFeatureEnabled('${FLAG}')`, 'isFeatureEnabled(YOUTH_FLAG_REMOVED as never)'));
  const withFiles = (extra: Record<string, string>, importLine?: string) => {
    const m = new Map(base);
    for (const [k, v] of Object.entries(extra)) m.set(k, v);
    if (importLine) m.set(entry, `${importLine}\n${m.get(entry)}`);
    return m;
  };
  // (A) consumer removed, nothing else.
  ok(consumersOf(base, FLAG).length === 0, 'mutation A: real consumer removed -> no consumer');
  // (B) a file that is never imported calls useFeatureFlag(FLAG).
  const deadCall = { 'components/DeadFlag.tsx': `import { useFeatureFlag } from '@/hooks/useFeatureFlag';\nexport type X = number;\nexport function DeadFlag() { return useFeatureFlag('${FLAG}') ? null : null; }\n` };
  ok(consumersOf(withFiles(deadCall), FLAG).length === 0, 'mutation B: unimported file with useFeatureFlag(flag) -> no consumer');
  ok(consumersOf(withFiles(deadCall, "import '@/components/DeadFlag';"), FLAG).length === 1, 'control B: the same file imported from app/ -> counted (graph works)');
  ok(consumersOf(withFiles(deadCall, "import type { X } from '@/components/DeadFlag';"), FLAG).length === 0, 'control B: a type-only import does not make a file live');
  // (C) the name only in an array, another flag read; file imported.
  const inArray = { 'game/deadFlag.ts': `import { isFeatureEnabled } from './contracts/featureFlags';\nexport const NAMES = ['${FLAG}'];\nexport const hud = () => isFeatureEnabled('ui.hudV2');\n` };
  ok(consumersOf(withFiles(inArray), FLAG).length === 0 && consumersOf(withFiles(inArray, "import '@/game/deadFlag';"), FLAG).length === 0, 'mutation C: flag name only in an array -> no consumer');
  // (D) the name as an unused constant next to a real call of another flag; file imported.
  const unusedConst = { 'game/deadFlag.ts': `import { isFeatureEnabled } from './contracts/featureFlags';\nconst unused = '${FLAG}';\nexport const hud = () => isFeatureEnabled('ui.hudV2');\n` };
  ok(consumersOf(withFiles(unusedConst, "import '@/game/deadFlag';"), FLAG).length === 0, 'mutation D: flag name as an unused constant -> no consumer');
  // More: a comment, a call of another function, a wrapper name outside its file.
  const misc = { 'game/deadFlag.ts': `import { isFeatureEnabled } from './contracts/featureFlags';\n// isFeatureEnabled('${FLAG}')\nexport const a = () => String('${FLAG}');\nexport const b = (wp05Flag: (n: string) => boolean) => wp05Flag('${FLAG}') && isFeatureEnabled('ui.hudV2');\n` };
  ok(consumersOf(withFiles(misc, "import '@/game/deadFlag';"), FLAG).length === 0, 'mutation: comment / other call / wrapper outside its file -> no consumer');
  // A wrapper that no longer reads isFeatureEnabled does not count.
  const broken = new Map(files);
  broken.set(real, files.get(real)!.replace('const WP04_SOURCE: FlagSource = name => isFeatureEnabled(name);', 'const WP04_SOURCE: FlagSource = () => false;'));
  ok(runtimeConsumers(files, 'fix.lastMatchCredit').length > 0 && runtimeConsumers(broken, 'fix.lastMatchCredit').length === 0, 'mutation: wp05Flag no longer fed by isFeatureEnabled -> its flags lose the consumer');
  // Build time: app.config.js no longer requires appDisplayName.js.
  const noName = new Map(files);
  noName.set('app.config.js', files.get('app.config.js')!.replace("require('./appDisplayName')", "require('./appDisplayNameGone')"));
  ok(buildTimeConsumers(files, 'brand.shortName').length === 1 && buildTimeConsumers(noName, 'brand.shortName').length === 0, 'mutation: brand.shortName file not required by app.config.js -> no consumer');
}
ok(stripComments("a // 'ui.hudV2'\n/* 'ui.hudV2' */ b").includes('ui.hudV2') === false, 'comments are ignored');
ok(stripComments("const u = 'https://x'; f('ui.hudV2')").includes("'ui.hudV2'"), 'URLs in strings do not cut the line');

console.log(`flag-consumers checks passed (${n} assertions)`);
