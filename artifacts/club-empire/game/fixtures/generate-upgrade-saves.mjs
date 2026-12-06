#!/usr/bin/env node
// Regenerates upgrade-saves.json for upgrade-path.check.ts (round 3, track F): synthetic saves
// written by the REAL engine of RC 1.2.0 and of TF-A, each run in a temporary git worktree.
//   node artifacts/club-empire/game/fixtures/generate-upgrade-saves.mjs           write
//   node artifacts/club-empire/game/fixtures/generate-upgrade-saves.mjs --check   verify up to date
//
// Writers:
//   rc120  390eac2 (RC 1.2.0, build 7): no flags (RC has none), createGame.
//   tfa    77794eb (TF-A, build 8): the tf-a flag list from 77794eb's own eas.json, compiled into
//          the run as in the TF-A build (EXPO_PUBLIC_FCI_FLAGS + guard), new club through newClub
//          with the save framework (save.partASections), and a 1.2.0 save upgraded by TF-A's
//          loadSave (framework on) and played on: the shape of a tester who updated 1.2.0 -> TF-A.
// Each save comes with `expect`: what the WRITING build itself showed (trophy cabinet counters and
// badges, season display), so the check can prove nothing earned is shown lower after an upgrade.
// Fixed seeds and a fixed clock: deterministic. Contains no player data and no purchases.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const target = join(here, 'upgrade-saves.json');
const check = process.argv.includes('--check');
const { buildSync } = createRequire(join(root, 'artifacts/api-server/package.json'))('esbuild');
const START = 1_700_000_000_000;

const generator = `
import * as E from './engine';
import { autopilot } from './sim';
import * as V from './league/views';
import * as P from './savePersistence';
const START = ${START};
const framework = process.env.GEN_FRAMEWORK === '1';
const out: { id: string; label: string; raw: string; expect: unknown }[] = [];
const step = (g: any) => E.matchSeconds(g);
/** Greedy autopilot (sim.ts) in matchday steps until senior season \`season\` has started, then
 *  3 matchdays and a partial period into it (a mid-season save, round > 0). */
function play(g: any, season: number) {
  let guard = 0;
  while (g.league.season < season && guard++ < 500000) g = E.advance(autopilot(g), step(g));
  for (let i = 0; i < 3; i++) g = E.advance(autopilot(g), step(g));
  return E.advance(g, 17.3);
}
const stamp = (g: any) => ({ ...g, lastSeen: START + Math.round(g.activeSeconds * 1000) });
function expect(g: any) {
  const cab = typeof (V as any).trophyCabinet === 'function' ? (V as any).trophyCabinet(g) : null;
  const sd = typeof (V as any).seasonDisplay === 'function' ? (V as any).seasonDisplay(g) : null;
  return {
    cabinet: cab ? { titles: cab.titles, promotions: cab.promotions, matches: cab.matches, seasons: cab.seasons,
      badges: (cab.badges ?? []).map((b: any) => ({ key: b.key, tier: b.tier, value: b.value })) } : null,
    seasonCurrent: sd ? sd.current : null, seasonLabel: sd ? sd.label(sd.current) : null,
  };
}
const fresh = (seed: number) => framework ? (P as any).newClub(START + seed, { framework: true }) : E.createGame(START + seed);
const push = (id: string, label: string, g: any) => {
  const s = stamp(g);
  const raw = JSON.stringify(s);
  if (JSON.stringify(E.parseSave(raw)) !== raw) throw new Error(id + ': the writing build does not load its own save unchanged');
  out.push({ id, label, raw, expect: expect(E.parseSave(raw)) });
};
async function main() {
  const mode = process.env.GEN_MODE;
  if (mode === 'rc120') {
    push('rc120-s25-mid', 'RC 1.2.0, senior season 25, mid-season', play(fresh(31), 25));
    push('rc120-s125-mid', 'RC 1.2.0, senior season 125 (history ring full), mid-season', play(fresh(32), 125));
  } else {
    let g = fresh(41);
    for (let t = 0; t < 600; t += 60) g = E.advance(autopilot(g), 60);
    push('tfa-new-10min', 'TF-A new club, 10 active minutes', g);
    push('tfa-new-s25-mid', 'TF-A new club, senior season 25, mid-season', play(fresh(42), 25));
    push('tfa-new-s125-mid', 'TF-A new club, senior season 125 (history ring full), mid-season', play(fresh(43), 125));
    // A 1.2.0 save (written by RC, passed in) opened by TF-A (framework migration) and played on.
    const rc = JSON.parse(require('node:fs').readFileSync(process.env.GEN_RC_FILE as string, 'utf8')).find((s: any) => s.id === 'rc120-s25-mid');
    if (!rc) throw new Error('rc120-s25-mid missing');
    const store = new Map<string, string>([[(P as any).SAVE_KEY, rc.raw]]);
    const storage = { getItem: async (k: string) => store.get(k) ?? null, setItem: async (k: string, v: string) => { store.set(k, v); } };
    const r = await (P as any).loadSave(storage, START + 1e9, () => {}, { framework: true });
    if (r.kind !== 'loaded' || !r.migration) throw new Error('TF-A did not migrate the 1.2.0 save');
    const season = r.game.league.season;
    push('tfa-from-rc120-s25', 'RC 1.2.0 save upgraded by TF-A and played 3 more seasons', play(r.game, season + 3));
  }
  process.stdout.write(JSON.stringify(out));
}
main().catch(e => { console.error(e); process.exit(1); });
`;

function runWriter(commit, mode, env) {
  const base = mkdtempSync(join(tmpdir(), `fci-upgrade-${commit}-`));
  const wt = join(base, 'wt');
  execFileSync('git', ['worktree', 'add', '--detach', '--quiet', wt, commit], { cwd: root });
  try {
    const game = join(wt, 'artifacts/club-empire/game');
    writeFileSync(join(game, '__gen_upgrade.ts'), generator);
    const bundle = join(base, 'gen.cjs');
    buildSync({
      entryPoints: [join(game, '__gen_upgrade.ts')], outfile: bundle, bundle: true, platform: 'node', logLevel: 'error',
      alias: { '@workspace/api-zod': join(wt, 'lib/api-zod/src/index.ts') },
      nodePaths: [join(root, 'lib/api-zod/node_modules'), join(root, 'node_modules')],
    });
    return JSON.parse(execFileSync(process.execPath, ['--max-old-space-size=4096', bundle], {
      encoding: 'utf8', maxBuffer: 256 << 20, env: { ...process.env, GEN_MODE: mode, ...env },
    }));
  } finally {
    execFileSync('git', ['worktree', 'remove', '--force', wt], { cwd: root });
    rmSync(base, { recursive: true, force: true });
  }
}

const RC = '390eac2', TFA = '77794eb';
const tfaFlags = JSON.parse(execFileSync('git', ['show', `${TFA}:artifacts/club-empire/eas.json`], { cwd: root, encoding: 'utf8' })).build['tf-a'].env.EXPO_PUBLIC_FCI_FLAGS;
const rcSaves = runWriter(RC, 'rc120', { GEN_FRAMEWORK: '0', EXPO_PUBLIC_FCI_FLAGS: '' });
const rcFile = join(mkdtempSync(join(tmpdir(), 'fci-upgrade-rc-')), 'rc.json');
writeFileSync(rcFile, JSON.stringify(rcSaves));
let tfaSaves;
try {
  tfaSaves = runWriter(TFA, 'tfa', { GEN_FRAMEWORK: '1', EXPO_PUBLIC_FCI_FLAGS: tfaFlags, EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD: 'passed', GEN_RC_FILE: rcFile });
} finally {
  rmSync(dirname(rcFile), { recursive: true, force: true });
}
const rows = [
  ...rcSaves.map(s => ({ ...s, writer: 'rc120', commit: RC, flags: [] })),
  ...tfaSaves.map(s => ({ ...s, writer: 'tfa', commit: TFA, flags: tfaFlags.split(',') })),
];
const text = `${JSON.stringify(rows, null, 1)}\n`;
if (check) {
  const same = existsSync(target) && readFileSync(target, 'utf8') === text;
  console.log(same ? `ok: ${rows.length} upgrade saves up to date` : 'STALE upgrade-saves.json: run generate-upgrade-saves.mjs');
  process.exit(same ? 0 : 1);
}
writeFileSync(target, text);
console.log(`wrote ${rows.length} upgrade saves (${(Buffer.byteLength(text) / 1024).toFixed(0)} KB): ${rows.map(r => r.id).join(', ')}`);
