#!/usr/bin/env node
// Round 3 QA (track F): launcher for r3-longrun.ts (long-run baseline, seasons 1..200+).
//
//   node CLAUDE_REVIEW/simulations/r3-longrun.mjs [options]
//     --worktree <dir>     sources to run (default: this repository). Phase 2: the integrated TF-B candidate.
//     --seeds 1,2,3        seeds (createGame(1_700_000_000_000 + seed * 7919), as plan18-plateau-probe)
//     --seasons 200        last senior season played
//     --checkpoints 1,10,25,50,100,200
//     --flags off,all      flag modes, each a separate run: off | all (every flag in the registry,
//                          internal guard passed) | list:a,b,c
//     --probe <file.ts>    plug-in probe module (repeatable). It must `export const probe: Probe`
//                          (see Probe in r3-longrun.ts): run(g, ctx) calls the new display helper,
//                          verify(out, ctx) returns problems against ctx.ref (L1..L4 reference values).
//     --out <file.json>    write the merged result (default: stdout summary only)
//     --compare <file.json> fail (exit 1) if any `engine` number or the season chain differs from the
//                          baseline for the same seed (any flag mode of the new run is compared with
//                          the baseline's flags=off run AND its own mode if present: round 3 is
//                          display-only, so every mode must reproduce the OFF engine exactly).
//
// Runs are sequential and niced (8 agents share the CPU). Bundles go to the OS temp dir; the copy of
// the harness lives in <worktree>/artifacts/club-empire/.qa-r3-<pid>/ only while bundling.
import { createRequire } from 'node:module';
import { spawnSync, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const argv = process.argv.slice(2);
const multi = k => argv.flatMap((a, i) => (a === `--${k}` ? [argv[i + 1]] : []));
const opt = (k, d) => multi(k).at(-1) ?? d;
const wt = resolve(opt('worktree', repo));
const seeds = opt('seeds', '1,2,3').split(',').map(Number);
const seasons = Number(opt('seasons', '200'));
const checkpoints = opt('checkpoints', '1,10,25,50,100,200');
const modes = opt('flags', 'off,all').split(/,(?=off|all|list:)/);
const probes = multi('probe').map(p => resolve(p));
const outFile = opt('out', null);
const compareFile = opt('compare', null);

const app = join(wt, 'artifacts/club-empire');
const { build } = createRequire(join(wt, 'artifacts/api-server/package.json'))('esbuild');
const { optionalModulePlugin } = await import(join(repo, 'tests/save/optional-module.mjs'));
const tmp = join(app, `.qa-r3-${process.pid}`);
mkdirSync(tmp, { recursive: true });
const bundle = join(tmpdir(), `r3-longrun-${process.pid}.mjs`);
try {
  writeFileSync(join(tmp, 'r3-longrun.ts'), readFileSync(join(here, 'r3-longrun.ts'), 'utf8'));
  probes.forEach((p, i) => writeFileSync(join(tmp, `probe${i}.ts`), readFileSync(p, 'utf8')));
  writeFileSync(join(tmp, '__probes.ts'), `${probes.map((_, i) => `import { probe as p${i} } from './probe${i}';`).join('\n')}\nexport const PROBES = [${probes.map((_, i) => `p${i}`).join(', ')}];\n`);
  await build({
    entryPoints: [join(tmp, 'r3-longrun.ts')], outfile: bundle, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
    alias: { '@workspace/api-zod': join(wt, 'lib/api-zod/src/index.ts') }, plugins: [optionalModulePlugin()],
    banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  });
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

const git = (...a) => { try { return execFileSync('git', a, { cwd: wt, encoding: 'utf8' }).trim(); } catch { return null; } };
const result = {
  meta: {
    harness: 'CLAUDE_REVIEW/simulations/r3-longrun.ts', worktree: basename(wt), head: git('rev-parse', '--short', 'HEAD'),
    dirty: (git('status', '--porcelain', '--', 'artifacts/club-empire/game') ?? '') !== '',
    engineBlobs: Object.fromEntries(['engine.ts', 'sim.ts', 'config.ts', 'league/core.ts', 'league/hook.ts'].map(f => [f, git('rev-parse', `HEAD:artifacts/club-empire/game/${f}`)?.slice(0, 12) ?? null])),
    seeds, seasons, checkpoints: checkpoints.split(',').map(Number), modes, probes: probes.map(p => basename(p)), node: process.version,
  },
  runs: [],
};
try {
  for (const seed of seeds) for (const mode of modes) {
    const t = Date.now();
    const r = spawnSync('nice', ['-n', '10', process.execPath, bundle, '--seed', String(seed), '--seasons', String(seasons), '--flags', mode, '--checkpoints', checkpoints],
      { cwd: app, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'inherit'] });
    if (r.status !== 0) { console.error(`run seed ${seed} flags ${mode} failed (exit ${r.status})`); process.exit(1); }
    const run = JSON.parse(r.stdout);
    result.runs.push(run);
    console.error(`done seed ${seed} flags ${mode}: ${run.seasons} seasons in ${((Date.now() - t) / 1000).toFixed(0)} s, chain ${run.chain}`);
  }
} finally {
  rmSync(bundle, { force: true });
}

// Internal consistency: every flag mode of a seed must give the same engine numbers as OFF.
const problems = [];
const engineOf = (run, withLs = true) => run.checkpoints.map(c => (withLs ? c.engine : { ...c.engine, lsState: undefined }));
const diff = (a, b, path = '') => {
  if (JSON.stringify(a) === JSON.stringify(b)) return [];
  if (a && b && typeof a === 'object' && typeof b === 'object') return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => diff(a[k], b[k], `${path}.${k}`));
  return [`${path}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`];
};
for (const seed of seeds) {
  const off = result.runs.find(r => r.seed === seed && r.flags === 'off');
  for (const r of result.runs.filter(x => x.seed === seed && x.flags !== 'off' && off)) {
    const d = [...(r.chain === off.chain ? [] : [`chain ${r.chain} != ${off.chain}`]), ...diff(engineOf(r, false), engineOf(off, false))];
    if (d.length) problems.push(`seed ${seed} flags ${r.flags} vs off: ${d.slice(0, 8).join('; ')}${d.length > 8 ? ` (+${d.length - 8})` : ''}`);
  }
  for (const r of result.runs.filter(x => x.seed === seed)) for (const c of r.checkpoints) for (const [id, p] of Object.entries(c.probes ?? {}))
    for (const m of p.problems ?? []) problems.push(`seed ${seed} flags ${r.flags} season ${c.engine.season} probe ${id}: ${m}`);
}
if (compareFile) {
  const base = JSON.parse(readFileSync(compareFile, 'utf8'));
  for (const r of result.runs) {
    const refs = base.runs.filter(b => b.seed === r.seed && (b.flags === 'off' || b.flags === r.flags));
    if (!refs.length) { problems.push(`compare: baseline has no run for seed ${r.seed}`); continue; }
    for (const b of refs) {
      const cps = new Set(r.checkpoints.map(c => c.engine.season));
      const be = b.checkpoints.map(c => c.engine).filter(e => cps.has(e.season));
      const d = [...(b.seasons === r.seasons && b.chain !== r.chain ? [`chain ${r.chain} != baseline ${b.chain}`] : []), ...diff(engineOf(r, b.flags === r.flags).filter(e => be.some(x => x.season === e.season)), b.flags === r.flags ? be : be.map(e => ({ ...e, lsState: undefined })))];
      if (d.length) problems.push(`compare seed ${r.seed} flags ${r.flags} vs baseline flags ${b.flags}: ${d.slice(0, 8).join('; ')}${d.length > 8 ? ` (+${d.length - 8})` : ''}`);
    }
  }
}
result.problems = problems;
if (outFile) { writeFileSync(outFile, `${JSON.stringify(result, null, 1)}\n`); console.error(`wrote ${outFile}`); }
for (const p of problems) console.error(`PROBLEM ${p}`);
console.error(problems.length ? `${problems.length} problem(s)` : 'OK: engine numbers identical across flag modes' + (compareFile ? ' and against the baseline' : ''));
process.exit(problems.length ? 1 : 0);
