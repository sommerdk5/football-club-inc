#!/usr/bin/env node
// Regenerates historic-saves.json: synthetic saves written by the REAL engine
// of each historical commit (1.0.0 -> 1.0.1), used by save-compat.check.ts.
// Needs the full git history. Run from the repository root:
//   node artifacts/club-empire/game/fixtures/generate-historic-saves.mjs
// All data is generated from fixed seeds; it contains no player data.
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const { buildSync } = createRequire(join(root, 'artifacts/api-server/package.json'))('esbuild');
const START = 1_700_000_000_000;
const COMMITS = [
  ['292a67e', '1.0.0 first engine (scouts, promotion [10,25,50,100], no stadiumOwned)'],
  ['ca5edd3', '1.0.0 stadiumOwned'],
  ['c067dce', '1.0.0 stock + senior careers'],
  ['9f88976', '1.0.0 scouts -> social'],
  ['b775192', '1.0.0 cashShopRateHistory'],
  ['97927a4', '1.0.1 offlineHours 4 -> 2'],
  ['239267c', '1.0.1 nationality / identitySeed'],
];
// The first commit also gets a long save: it is the base for the v1 fixtures,
// which need a senior squad.
const generator = (long) => `
import * as E from './engine';
import * as S from './sim';
const start = ${START};
const out: { label: string; save: unknown }[] = [];
const g0 = E.createGame(start);
out.push({ label: 'fresh', save: g0 });
out.push({ label: '10 min', save: E.advance(g0, 600) });
const c = S.simulateSeasonsCarry(E.createGame(start), 5);
out.push({ label: '5 seasons', save: c.game });
out.push({ label: '5 seasons + mid-season', save: E.advance(c.game, E.matchSeconds(c.game) * 3 + 17.3) });
if (${long}) out.push({ label: '20 seasons', save: S.simulateSeasonsCarry(c.game, 15).game });
process.stdout.write(JSON.stringify(out));
`;
const rows = [];
for (const [commit, note] of COMMITS) {
  const dir = mkdtempSync(join(tmpdir(), `historic-${commit}-`));
  try {
    execSync(`git archive ${commit} artifacts/club-empire/game | tar -x -C ${dir}`, { cwd: root });
    const game = join(dir, 'artifacts/club-empire/game');
    writeFileSync(join(game, 'gen.ts'), generator(commit === COMMITS[0][0]));
    buildSync({
      entryPoints: [join(game, 'gen.ts')], outfile: join(game, 'gen.cjs'), bundle: true, platform: 'node', logLevel: 'error',
      alias: { '@workspace/api-zod': join(root, 'lib/api-zod/src/index.ts') },
    });
    const out = JSON.parse(execSync(`node ${join(game, 'gen.cjs')}`, { encoding: 'utf8', maxBuffer: 64 << 20 }));
    for (const s of out) rows.push({ commit, note, label: s.label, save: JSON.stringify(s.save) });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
writeFileSync(join(here, 'historic-saves.json'), JSON.stringify(rows, null, 1) + '\n');
console.log(`wrote ${rows.length} historic saves`);
