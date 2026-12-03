/**
 * Arkitektur-review: save-kompatibilitet.
 *
 * Kør fra repo-roden:
 *   artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/simulations/arch-save-compat.ts \
 *     --bundle --platform=node --outfile=/tmp/arch-save-compat.cjs && node /tmp/arch-save-compat.cjs
 *
 * Hvad scriptet gør (ingen repo-filer ændres; midlertidige filer skrives i os.tmpdir()):
 *  1. For hver historisk commit af artifacts/club-empire/game (1.0.0 -> 1.1.0) trækkes game/-mappen
 *     ud med `git archive`, og en lille generator bundles mod DEN GAMLE engine + sim. Den laver
 *     ægte historiske saves (fresh, 10 min, 5 sæsoner, 20 sæsoner, midt i en sæson).
 *  2. De 4 fixtures i game/office-baseline.json (rigtige pre-1.1 saves) tilføjes.
 *  3. Alle historiske saves køres gennem den NUVÆRENDE parseSave -> reconcile -> advance -> gem -> parseSave.
 *     Data-bevarelse måles felt for felt.
 *  4. Syntetiske v1-saves (version: 1) afledt af 1.0.0-formen.
 *  5. Korrupte / delvise / fremtidige saves og NaN/Infinity.
 *  6. Downgrade: en nuværende 1.1.0-save (med kontorer) åbnes af gammel kode (1.0.1 / nationality-build).
 */
import { execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { act, advance, createGame, matchSeconds, parseSave, reconcile, type Game } from '../../artifacts/club-empire/game/engine';
import { simulateSeasonsCarry } from '../../artifacts/club-empire/game/sim';
import { OFFICE_KEYS } from '../../artifacts/club-empire/game/offices';
import { DEFAULT_CONFIG } from '../../artifacts/club-empire/game/config';

const ROOT = resolve(process.cwd());
const ESBUILD = join(ROOT, 'artifacts/api-server/node_modules/.bin/esbuild');
const API_ZOD = join(ROOT, 'lib/api-zod/src/index.ts');
const START = 1_700_000_000_000;

// Commit -> app-version (fra app.json i samme commit)
const COMMITS: [string, string][] = [
  ['292a67e', '1.0.0 (første commit med engine.ts)'],
  ['ca5edd3', '1.0.0 (stadiumOwned)'],
  ['021fa82', '1.0.0 (opponentMatch)'],
  ['c067dce', '1.0.0 (stock + senior-karrierer)'],
  ['9f88976', '1.0.0 (scouts -> social)'],
  ['b775192', '1.0.0 (cashShopRateHistory)'],
  ['97927a4', '1.0.1 (offlineHours 4->2)'],
  ['239267c', '1.0.1 (nationalitet/identitySeed)'],
];

type Historic = { commit: string; version: string; label: string; save: string };

function sh(cmd: string, opts: { input?: string } = {}) {
  return execSync(cmd, { cwd: ROOT, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'], input: opts.input });
}

function extract(commit: string): string {
  const dir = mkdtempSync(join(tmpdir(), `arch-${commit}-`));
  sh(`git archive ${commit} artifacts/club-empire/game | tar -x -C ${dir}`);
  return join(dir, 'artifacts/club-empire/game');
}

function bundleAndRun(gameDir: string, name: string, source: string, input?: string): string {
  const file = join(gameDir, `${name}.ts`);
  writeFileSync(file, source);
  const out = join(gameDir, `${name}.cjs`);
  sh(`${ESBUILD} ${file} --bundle --platform=node --log-level=error --alias:@workspace/api-zod=${API_ZOD} --outfile=${out}`);
  return sh(`node ${out}`, { input });
}

const GENERATOR = `
import * as E from './engine';
import * as S from './sim';
const start = ${START};
const out: { label: string; save: string }[] = [];
const push = (label: string, g: unknown) => out.push({ label, save: JSON.stringify(g) });
const g0 = E.createGame(start);
push('fresh', g0);
push('10min', E.advance(g0, 600));
let c = S.simulateSeasonsCarry(E.createGame(start), 5);
push('5 sæsoner', c.game);
c = S.simulateSeasonsCarry(c.game, 15);
push('20 sæsoner', c.game);
push('20 sæsoner + midt i sæson', E.advance(c.game, E.matchSeconds(c.game) * 3 + 17.3));
process.stdout.write(JSON.stringify(out));
`;

const LOADER = `
import { parseSave } from './engine';
import { readFileSync } from 'node:fs';
const saves: { label: string; save: string }[] = JSON.parse(readFileSync(0, 'utf8'));
const out = saves.map(s => {
  try { const g = parseSave(s.save); return { label: s.label, ok: true, resaved: JSON.stringify(g) }; }
  catch (e) { return { label: s.label, ok: false, error: (e as Error).message }; }
});
process.stdout.write(JSON.stringify(out));
`;

// ---------------------------------------------------------------------------------------------
const results: Record<string, unknown>[] = [];
let failures = 0;
const finite = (g: Game) => {
  const bad: string[] = [];
  const walk = (v: unknown, path: string) => {
    if (typeof v === 'number' && !Number.isFinite(v)) bad.push(path);
    else if (v === null) bad.push(path + '=null');
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
  };
  walk(g, 'g');
  return bad;
};

function compare(before: Record<string, any>, after: Game) {
  const diffs: string[] = [];
  if (before.cash !== after.cash) diffs.push(`cash ${before.cash} -> ${after.cash}`);
  const bp = new Map<number, any>((before.players ?? []).map((p: any) => [p.id, p]));
  if (bp.size !== after.players.length) diffs.push(`players ${bp.size} -> ${after.players.length}`);
  let renamed = 0, levelChanged = 0, deptChanged = 0;
  for (const p of after.players) {
    const o = bp.get(p.id);
    if (!o) { diffs.push(`ny spiller-id ${p.id}`); continue; }
    if (o.name !== p.name) renamed++;
    if (o.level !== p.level) levelChanged++;
    if (o.department !== p.department) deptChanged++;
  }
  if (renamed) diffs.push(`${renamed} spillere omdøbt (identitetsmigrering)`);
  if (levelChanged) diffs.push(`${levelChanged} levels ændret`);
  if (deptChanged) diffs.push(`${deptChanged} afdelinger ændret`);
  const bf = before.facilities ?? {};
  for (const k of Object.keys(after.facilities)) {
    const was = k === 'social' && bf.social === undefined ? bf.scouts ?? 0 : bf[k];
    if (was !== (after.facilities as any)[k]) diffs.push(`facilities.${k} ${was} -> ${(after.facilities as any)[k]}`);
  }
  for (const k of Object.keys(after.stadium)) if (before.stadium?.[k] !== (after.stadium as any)[k]) diffs.push(`stadium.${k} ${before.stadium?.[k]} -> ${(after.stadium as any)[k]}`);
  for (const k of ['season', 'division', 'round', 'best'] as const) if (before.league?.[k] !== after.league[k]) diffs.push(`league.${k} ${before.league?.[k]} -> ${after.league[k]}`);
  if ((before.league?.history?.length ?? 0) !== after.league.history.length) diffs.push(`history ${(before.league?.history?.length)} -> ${after.league.history.length}`);
  if (JSON.stringify(before.league?.table) !== JSON.stringify(after.league.table)) diffs.push('league.table ændret');
  const so = (before.league?.opponents ?? []).map((o: any) => o.strength);
  const sn = after.league.opponents.map(o => o.strength);
  if (JSON.stringify(so) !== JSON.stringify(sn)) diffs.push(`modstanderstyrke løftet (gns ${(so.reduce((a: number, b: number) => a + b, 0) / Math.max(1, so.length)).toFixed(2)} -> ${(sn.reduce((a, b) => a + b, 0) / sn.length).toFixed(2)})`);
  if (before.fans !== after.fans) diffs.push(`fans ${before.fans} -> ${after.fans}`);
  if (before.stadiumOwned !== after.stadiumOwned) diffs.push(`stadiumOwned ${before.stadiumOwned} -> ${after.stadiumOwned}`);
  if (JSON.stringify(before.claimed) !== JSON.stringify(after.claimed)) diffs.push('claimed ændret');
  if (before.config?.offlineHours !== after.config.offlineHours) diffs.push(`config.offlineHours ${before.config?.offlineHours} -> ${after.config.offlineHours}`);
  if (JSON.stringify(before.config?.promotion) !== JSON.stringify(after.config.promotion)) diffs.push('config.promotion ændret');
  // Balance-drift: gemt config vinder over DEFAULT_CONFIG for alle nøgler der fandtes i den gamle save.
  const drift = Object.keys(DEFAULT_CONFIG).filter(k => JSON.stringify((after.config as any)[k]) !== JSON.stringify((DEFAULT_CONFIG as any)[k]));
  if (drift.length) diffs.push(`config afviger fra nuværende DEFAULT_CONFIG: ${drift.map(k => `${k}=${JSON.stringify((after.config as any)[k])}`).join(', ')}`);
  return diffs;
}

function runCurrentPipeline(label: string, raw: string) {
  const row: Record<string, unknown> = { label };
  let g: Game;
  try { g = parseSave(raw); } catch (e) { row.load = 'FEJL: ' + (e as Error).message; failures++; results.push(row); return null; }
  row.load = 'OK';
  const before = JSON.parse(raw);
  row.diffs = compare(before, g);
  // Offline settlement 3 timer efter lastSeen, derefter 2 kampe aktiv tid, gem, genindlæs.
  const r = reconcile(g, g.lastSeen + 3 * 3600_000);
  const played = advance(r.game, matchSeconds(r.game) * 2 + 1);
  const bad = finite(played);
  row.nonFinite = bad.length ? bad.slice(0, 5) : 0;
  try {
    const again = parseSave(JSON.stringify(played));
    const third = parseSave(JSON.stringify(again));
    row.roundTrip = JSON.stringify(again) === JSON.stringify(third) ? 'stabil' : 'USTABIL';
  } catch (e) { row.roundTrip = 'FEJL: ' + (e as Error).message; failures++; }
  results.push(row);
  return g;
}

// 1+3: historiske saves fra git ------------------------------------------------------------
const historic: Historic[] = [];
const extracted: Record<string, string> = {};
for (const [commit, version] of COMMITS) {
  const dir = extract(commit);
  extracted[commit] = dir;
  const t = Date.now();
  const out = JSON.parse(bundleAndRun(dir, 'arch-gen', GENERATOR)) as { label: string; save: string }[];
  for (const s of out) historic.push({ commit, version, label: s.label, save: s.save });
  console.error(`genererede ${out.length} saves med ${commit} på ${Date.now() - t} ms`);
}
console.log('\n## A. Historiske saves genereret med gammel kode -> nuværende parseSave\n');
for (const h of historic) runCurrentPipeline(`${h.commit} ${h.version} · ${h.label}`, h.save);

// 2: office-baseline.json --------------------------------------------------------------------
const baseline = JSON.parse(readFileSync(join(ROOT, 'artifacts/club-empire/game/office-baseline.json'), 'utf8')) as { label: string; save: string }[];
for (const b of baseline) runCurrentPipeline(`office-baseline.json · ${b.label}`, b.save);

// 4: syntetiske v1-saves --------------------------------------------------------------------
console.log('\n## B. Syntetiske version:1-saves (formen før git-historikken; afledt af 1.0.0)\n');
{
  const s20 = JSON.parse(historic.find(h => h.commit === '292a67e' && h.label === '20 sæsoner')!.save);
  const v1Full = { ...s20, version: 1 };
  runCurrentPipeline('v1 = 292a67e/20 sæsoner med version:1 (har seniorer + facilities.scouts)', JSON.stringify(v1Full));
  const fresh = JSON.parse(historic.find(h => h.commit === '292a67e' && h.label === 'fresh')!.save);
  runCurrentPipeline('v1 = 292a67e/fresh med version:1 (ingen seniorer, facilities.scouts)', JSON.stringify({ ...fresh, version: 1 }));
  const { scouts, ...facNoScouts } = fresh.facilities;
  void scouts;
  runCurrentPipeline('v1 = fresh, facilities uden scouts/social', JSON.stringify({ ...fresh, version: 1, facilities: facNoScouts }));
  const seniorsNoScouts = { ...s20, version: 1, facilities: { ...s20.facilities, social: s20.facilities.scouts } };
  delete seniorsNoScouts.facilities.scouts;
  runCurrentPipeline('v1 = 20 sæsoner, social sat, seniorer uden age', JSON.stringify(seniorsNoScouts));
}

// 5: korrupte / fremtidige saves -----------------------------------------------------------
console.log('\n## C. Korrupte, delvise, fremtidige og ikke-endelige saves\n');
{
  const cur = simulateSeasonsCarry(createGame(START), 8).game;
  const good = JSON.stringify(cur);
  const cases: [string, string][] = [
    ['tom streng', ''],
    ['"null"', 'null'],
    ['"[]"', '[]'],
    ['"{}"', '{}'],
    ['afkortet til 50 %', good.slice(0, Math.floor(good.length / 2))],
    ['afkortet sidste tegn', good.slice(0, -1)],
    ['version: 3 (nyere build)', JSON.stringify({ ...cur, version: 3 })],
    ['version: 2 + ukendte nye felter (nyere build, samme version)', JSON.stringify({ ...cur, futureField: { a: 1 }, offices: { ...cur.offices } })],
    ['nyere build med ukendt kontor-nøgle', JSON.stringify({ ...cur, offices: { ...cur.offices, stadiumOffice: true } })],
    ['cash = NaN (JSON.stringify -> null)', JSON.stringify({ ...cur, cash: NaN })],
    ['cash = Infinity (JSON.stringify -> null)', JSON.stringify({ ...cur, cash: Infinity })],
    ['cash som streng "100"', JSON.stringify({ ...cur, cash: '100' })],
    ['fans = 20.5 (ikke-heltal)', JSON.stringify({ ...cur, fans: 20.5 })],
    ['matchTimer = NaN', JSON.stringify({ ...cur, league: { ...cur.league, matchTimer: NaN } })],
    ['players mangler', JSON.stringify({ ...cur, players: undefined })],
    ['config.retirementRisk længde 6 (fremtidig balance-ændring)', JSON.stringify({ ...cur, config: { ...cur.config, retirementRisk: [0.1, 0.2, 0.3, 0.4, 0.6, 1] } })],
    ['lastSeen i fremtiden (+10 år)', JSON.stringify({ ...cur, lastSeen: cur.lastSeen + 315_360_000_000 })],
  ];
  for (const [label, raw] of cases) {
    let res: string;
    try {
      const g = parseSave(raw);
      const r = reconcile(g, START + 3600_000);
      res = `indlæst; reconcile seconds=${r.seconds}, clockChanged=${r.clockChanged}, cash finite=${Number.isFinite(r.game.cash)}`;
    } catch (e) { res = 'afvist: ' + (e as Error).message; }
    results.push({ label, result: res });
    console.log(`- ${label}: ${res}`);
  }
  // GameContext.tsx:133 `if (raw)` — en tom streng behandles som "ingen save".
  console.log('- NB: GameContext behandler raw === "" som manglende save og overskriver med ny klub (if (raw)).');
  // NaN i hukommelsen -> gemt som null -> permanent låst
  const nan = { ...cur, cash: NaN } as Game;
  const after = advance(nan, 60);
  let reload: string;
  try { parseSave(JSON.stringify(after)); reload = 'indlæst'; } catch (e) { reload = 'afvist: ' + (e as Error).message; }
  console.log(`- NaN-propagering: advance(cash=NaN, 60s).cash = ${after.cash}; serialiseret "cash":${JSON.stringify(after.cash)}; genindlæsning: ${reload}`);
}

// 6: downgrade -----------------------------------------------------------------------------
console.log('\n## D. Downgrade: 1.1.0-save åbnet af ældre build\n');
{
  let g = simulateSeasonsCarry(createGame(START), 20).game;
  g = { ...g, cash: 1e9 };
  for (const key of OFFICE_KEYS) g = act(g, { type: 'office', key }).game;
  g = act(g, { type: 'recruitment-toggle' }).game;
  const owned = Object.keys(g.offices).filter(k => g.offices[k as keyof typeof g.offices]).length;
  console.log(`1.1.0-save: ${owned} kontorer ejet, recruitmentPaused=${g.recruitmentPaused}, facilities.recruitment=${g.facilities.recruitment}`);
  const saves = [{ label: '1.1.0 med kontorer', save: JSON.stringify(g) }];
  for (const commit of ['97927a4', '239267c', '292a67e']) {
    const out = JSON.parse(bundleAndRun(extracted[commit], 'arch-load', LOADER, JSON.stringify(saves))) as { label: string; ok: boolean; resaved?: string; error?: string }[];
    for (const o of out) {
      if (!o.ok) { console.log(`- ${commit}: afvist: ${o.error}`); results.push({ label: `downgrade ${commit}`, result: o.error }); continue; }
      // Gammel kode har indlæst og gemt igen; åbn nu i 1.1.0 igen (op-grade tilbage).
      const back = parseSave(o.resaved!);
      const ownedBack = Object.keys(back.offices).filter(k => back.offices[k as keyof typeof back.offices]).length;
      const msg = `indlæst af gammel kode; efter gem+genåbning i 1.1.0: ${ownedBack} kontorer, recruitmentPaused=${back.recruitmentPaused}`;
      console.log(`- ${commit}: ${msg}`);
      results.push({ label: `downgrade ${commit}`, result: msg });
    }
  }
}

console.log('\n## Resultattabel (A+B)\n');
for (const r of results.filter(r => 'load' in r)) {
  console.log(`- ${r.label}\n    load=${r.load}${r.diffs ? `; diffs=${JSON.stringify(r.diffs)}` : ''}${'nonFinite' in r ? `; nonFinite=${JSON.stringify(r.nonFinite)}` : ''}${r.roundTrip ? `; roundTrip=${r.roundTrip}` : ''}`);
}
const loadRows = results.filter(r => 'load' in r);
console.log(`\nSUMMARY: ${loadRows.filter(r => r.load === 'OK').length}/${loadRows.length} historiske/v1-saves indlæst; ${failures} fejl (load eller round-trip).`);
for (const d of Object.values(extracted)) rmSync(resolve(d, '../../..'), { recursive: true, force: true });
