// Round 3 launch smoke (final review TF-B 71ff7f0, item m2): every other round-3 check turns on only
// its own flags. This one plays and renders the COMPLETE shipped lists together.
//
// Flags are compiled from EXPO_PUBLIC_FCI_FLAGS when game/contracts/featureFlags.ts loads, so the
// check runs itself once per flag set in a child process (same bundle, own environment):
//   off         no flags (RC 1.2.0 behaviour)
//   r3off       launchFlags('tf-a') minus every round-3 and post-launch flag (owner "R3-…" / "R4-…"): the shipped
//               behaviour before round 3
//   tf-a        launchFlags('tf-a')        (TF-B build)
//   production  launchFlags('production')  (App Store build)
// The lists come from game/contracts/flagBuildPolicy.js; nothing here names a flag.
//
// 1. Engine/save differential: the same scripted actions (deterministic policy, save -> loadSave ->
//    play round trips) on new clubs, the RC 1.2.0 Build A test saves, an RC 1.2.0 save written by the
//    frozen RC engine, TF-A-shaped saves (written by this build with the TF-A calendar flags) and the
//    1.0.x historic saves. Inputs are built once in the parent, so every child starts from the same
//    bytes. Round-3 flags are display only: r3off, tf-a and production must give IDENTICAL game,
//    saved and played-on hashes for every case. off differs on purpose (save.partASections and the
//    fix.* flags change the save and the engine), so it is only required to play, save and reload
//    cleanly.
// 2. View smoke (tf-a and production): every round-3 view model / pure helper is called on a
//    deep-frozen copy of each state at regular steps. None may throw, none may change the state.
// 3. No 5-tab render: the only headless render harness (tests/shop/cashShopHarness.ts) mocks one
//    component (CashShop) by hand; the tabs need expo-router, react-native and every screen's hooks.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildASaves, historicSaves, rc120Saves } from '../../../tests/save/corpus';
import { act, advance, capacities, count, createGame, recruitPrice, stadiumPrice, STANDS, suggestions, type Game } from './engine';
import { loadSave, SAVE_KEY, type SaveStorage } from './savePersistence';
import { saveOptions } from '../context/clubLoad';
import { compiledFlagRefusals, isFeatureEnabled } from './contracts';
import { FLAG_REGISTRY, type FlagName } from './contracts/flagRegistry';
import { withWp05Flags } from './calendarFlags';
import { PERIOD } from './league/testSupport';
import { hubSeasonLabels } from './calendar';
import { groundsLayoutV2, groundsState } from './grounds';
import {
  departmentLeague, headerKicker, hubForGame, hudMatchday, matchdayMoments, matchdayResults, teamDetail, teamOverview, trophyCabinet,
  usableLeague, walkoverRisks,
} from './league/views';
import { div1Records, div1View, recordItemsBesideDiv1 } from './history/div1';
import { trophyRoomV2 } from './history/trophyRoom';
import { historyHub } from './history/hub';
import { formatPlayTime, soldOutLine, stadiumGoal } from '../components/club/stadiumGoal';
import { clubSteps, nextStepCard } from '../components/club/clubModel';
import { actionBlock, makeRoom, makeRoomAction, nextGoal, roadSteps, roomText, signLock } from '../components/onboardingGoal';
import { matchdayStripView, selectBanner } from '../components/matchdayBanner';
import { ageProfile, ageSummary, rowText } from '../components/squadView/ageProfile';
import { youthKicker, youthOpenA11y, youthSeasonA11y, youthSummary } from '../components/squadView/youthSummary';
import { chipTitleFit, fitName, NAME_ROOM, nameScale, tableLayout, teamA11yName } from '../components/nameFit';
import { PACK_VISUALS, packCardA11y, packCardWidths, textWidth } from '../components/shopCardsModel';
import { pickSeasonKicker, seasonKickerA11y } from '../components/seasonKicker';
import { hudRows, hudSlots, hudVariantFor } from '../components/hudShell';
import { SCREEN_SURFACES, statusBarStyleFor } from '../components/statusBarShell';
import { heroLines, plainLeague } from '../components/leagueCopy';

type Profile = 'off' | 'r3off' | 'tf-a' | 'production';
const PROFILES: readonly Profile[] = ['off', 'r3off', 'tf-a', 'production'];
const VIEW_PROFILES: readonly Profile[] = ['tf-a', 'production'];
type CaseIn = { id: string; raw: string | null; seed?: number; seconds: number };
type CaseOut = { id: string; game: string; saved: string; after: string; cash: number; players: number; league: boolean };
type ChildOut = { profile: Profile; flags: string[]; checks: number; cases: CaseOut[]; viewCalls: number; viewStates: number; problems: string[] };

const policy = createRequire(new URL('../package.json', import.meta.url))('./game/contracts/flagBuildPolicy.js') as {
  KNOWN_FLAGS: readonly string[]; LAUNCH_EXCLUDED: Readonly<Record<string, string>>; launchFlags(p: 'tf-a' | 'production'): string[];
};
// Round 3 and the post-launch display-only flags (R4-201 = 2.0.1: rating prompt + Settings link) are all
// removed in r3off, so tf-a / production must still give identical game, save and play-on hashes.
// Post-launch flags that change the economy on purpose (2.0.2 wage curve) are not display only: they stay ON
// in r3off too, so the three launch sets still compare like with like. Their own effect is checked in
// game/wage-curve.check.ts.
const GAME_CHANGING = ['economy.wageCurveV2', 'sponsor.incomeReward', 'daily.reward'];
// Flags excluded from every launch list (e.g. the 3.0 prototype) are not part of this comparison.
const ROUND3 = policy.KNOWN_FLAGS.filter(f => /^R[34]-/.test(FLAG_REGISTRY[f as FlagName]?.owner ?? '') && !GAME_CHANGING.includes(f) && !Object.prototype.hasOwnProperty.call(policy.LAUNCH_EXCLUDED, f));
function flagsFor(p: Profile): string[] {
  if (p === 'off') return [];
  if (p === 'r3off') return policy.launchFlags('tf-a').filter(f => !ROUND3.includes(f));
  return policy.launchFlags(p);
}

const T0 = 1_800_000_000_000;
const STEP = 7;
const sha = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);
let checks = 0;
const ok = (c: unknown, m: string) => { checks++; assert.ok(c, m); };

class Mem implements SaveStorage {
  m = new Map<string, string>();
  async getItem(k: string) { return this.m.get(k) ?? null; }
  async setItem(k: string, v: string) { this.m.set(k, v); }
}
/** The app's load path under this process's compiled flags (save.partASections decides the framework). */
async function load(raw: string, now: number): Promise<Game> {
  const st = new Mem(); await st.setItem(SAVE_KEY, raw);
  const r = await loadSave(st, now, () => {}, saveOptions(isFeatureEnabled));
  if (!('game' in r) || !r.game) throw new Error(`load: ${r.kind}`);
  return r.game;
}

/** Deterministic play: suggestions, recruiting, stadium and refills (as the review's differential). */
function scripted(g: Game, step: number): Game {
  for (const q of suggestions(g)) {
    if (g.cash >= q.cost) { const r = act(g, q.action); if (r.game !== g) { g = r.game; break; } }
  }
  if (step % 3 === 0 && count(g) < capacities(g).total && g.cash >= recruitPrice(g)) g = act(g, { type: 'recruit' }).game;
  if (step % 20 === 0) {
    if (!g.stadiumOwned && g.cash > g.config.prices.stadium) g = act(g, { type: 'build-stadium' }).game;
    if (g.stadiumOwned) {
      const k = STANDS.reduce((b, x) => (stadiumPrice(g, x) < stadiumPrice(g, b) ? x : b), STANDS[0]);
      if (g.cash > 2 * stadiumPrice(g, k)) g = act(g, { type: 'stadium', key: k }).game;
      g = act(g, { type: 'refill' }).game;
    }
  }
  return g;
}

const deepFreeze = <T>(o: T): T => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o as object)) deepFreeze(v); }
  return o;
};

// --- child: one flag set -------------------------------------------------------------------------
async function child(profile: Profile, inputFile: string): Promise<ChildOut> {
  const flags = flagsFor(profile);
  const problems: string[] = [];
  ok(JSON.stringify((process.env.EXPO_PUBLIC_FCI_FLAGS ?? '').split(',').filter(Boolean)) === JSON.stringify(flags), `${profile}: child got its list`);
  ok(compiledFlagRefusals.size === 0, `${profile}: no compiled flag refused (${[...compiledFlagRefusals.keys()].join(', ')})`);
  for (const f of flags) ok(isFeatureEnabled(f as FlagName), `${profile}: ${f} is ON`);
  for (const f of policy.KNOWN_FLAGS) if (!flags.includes(f)) ok(!isFeatureEnabled(f as FlagName), `${profile}: ${f} is OFF`);
  const withViews = VIEW_PROFILES.includes(profile);
  let viewCalls = 0, viewStates = 0;

  function views(g: Game, where: string) {
    viewStates++;
    const frozen = deepFreeze(structuredClone(g));
    const before = JSON.stringify(frozen);
    const run = (name: string, f: () => unknown) => {
      viewCalls++;
      try { f(); } catch (e) { problems.push(`${where} ${name} threw: ${(e as Error).message}`); }
    };
    run('stadiumGoal', () => { const v = stadiumGoal(frozen); soldOutLine(v); if (v.payback.kind === 'minutes') formatPlayTime(v.payback.minutes); });
    run('clubModel', () => { clubSteps(frozen); nextStepCard(frozen, null); });
    run('onboardingGoal', () => {
      nextGoal(frozen); roadSteps(frozen, true); roomText(makeRoom(frozen)); signLock(frozen); actionBlock(frozen, makeRoomAction(frozen));
    });
    run('matchdayBanner', () => {
      const md = usableLeague(frozen)?.cal.round ?? 0;
      for (const fresh of [frozen.events.slice(-5), frozen.events.slice(-1)]) {
        const spec = selectBanner(frozen, fresh, md, true, true);
        if (spec) matchdayStripView({ ...spec.banner, at: 0 }, n => String(Math.round(n)));
      }
    });
    run('ageProfile', () => { const a = ageProfile(frozen); ageSummary(a); a.rows.forEach(rowText); });
    run('departmentLeague+youthSummary', () => {
      for (let d = 0; d <= 4; d++) {
        const v = departmentLeague(frozen, d);
        if (v) { youthSummary(v); youthKicker(v); youthSeasonA11y(v); youthOpenA11y(v); }
      }
    });
    run('seasonKicker', () => { const l = hubSeasonLabels(frozen); pickSeasonKicker('', l, 200, 12); seasonKickerA11y(l.full, l); headerKicker(frozen); hudMatchday(frozen); });
    run('trophyCabinet', () => { trophyCabinet(frozen); trophyCabinet(frozen, { extendedBadges: true }); historyHub(frozen); });
    run('div1', () => { const v = div1View(frozen); div1Records(frozen); recordItemsBesideDiv1([{ key: 'senior' }], v); });
    run('trophyRoomV2', () => trophyRoomV2(frozen));
    run('nameFit', () => {
      for (const p of frozen.players.slice(0, 40)) { chipTitleFit(`Train ${p.name}`, p, 1.3); fitName(p.name, 15, NAME_ROOM.result(320), nameScale(1.3)); }
      for (const dept of teamOverview(frozen)) {
        for (const t of [...dept.ladder, ...(dept.dev?.teams ?? [])]) {
          fitName(t.name, 15, NAME_ROOM.overview(320, t.development), nameScale(1.3), t.development ? 3 : 2);
          teamA11yName(t.name, t.slot, t.development); teamDetail(frozen, t.id);
        }
      }
      for (let d = 0; d <= 4; d++) for (const tb of departmentLeague(frozen, d)?.tables ?? []) tableLayout(tb.rows.map(r => r.name), 320, 1.3, true);
    });
    run('leagueSimplified', () => {
      const results = matchdayResults(frozen);
      const h = heroLines({ results, moments: matchdayMoments(frozen), risks: walkoverRisks(frozen), goal: null });
      for (const s of Object.values(h)) if (s) plainLeague(s);
      hubForGame(frozen, 'all', new Set());
    });
    run('shopCards', () => {
      // shop.cardsV2's pure card model (game/shop-income.check.ts forbids importing the income helper here).
      const { text } = packCardWidths(320);
      for (const id of Object.keys(PACK_VISUALS)) { packCardA11y(id, `${Math.round(frozen.cash)} cash`, '$0.99', false); ok(textWidth(id, 15, 1.3, true) >= 0 && text > 0, `card ${id} measurable`); }
    });
    run('groundsLayoutV2', () => groundsLayoutV2(groundsState(frozen).pitchCount, frozen.stadium.parking));
    run('hud+statusBar', () => {
      for (const path of ['/', '/squad', '/league']) hudSlots(hudRows(hudVariantFor(true, path), true, path));
      for (const s of Object.values(SCREEN_SURFACES)) statusBarStyleFor(s);
    });
    if (JSON.stringify(frozen) !== before) problems.push(`${where}: a view changed the state`);
  }

  async function play(id: string, start: Game, seconds: number): Promise<CaseOut> {
    let g = start;
    for (let i = 0; i * STEP < seconds; i++) {
      g = scripted(advance(g, STEP), i);
      if (withViews && i % 40 === 0) views(g, `${id}@${i}`);
      if (i % 1000 === 999) g = await load(JSON.stringify(g), T0 + i * STEP * 1000);
    }
    if (withViews) views(g, `${id}@end`);
    const saved = JSON.stringify(g);
    const back = await load(saved, T0 + seconds * 1000);
    ok(JSON.stringify(back) === saved, `${profile} ${id}: save reloads unchanged`);
    if (withViews) views(back, `${id}@reloaded`);
    const after = advance(scripted(back, 0), 600);
    return { id, game: sha(saved), saved: sha(JSON.stringify(back)), after: sha(JSON.stringify(after)), cash: Math.round(g.cash), players: g.players.length, league: !!usableLeague(g) };
  }

  const inputs = JSON.parse(readFileSync(inputFile, 'utf8')) as CaseIn[];
  const cases: CaseOut[] = [];
  for (const c of inputs) {
    try {
      const start = c.raw === null ? createGame(T0 + c.seed! * 7919) : await load(c.raw, T0);
      if (withViews) views(start, `${c.id}@loaded`);
      cases.push(await play(c.id, start, c.seconds));
    } catch (e) {
      problems.push(`${c.id}: ${(e as Error).stack ?? e}`);
    }
  }
  return { profile, flags, checks, cases, viewCalls, viewStates, problems };
}

// --- parent ------------------------------------------------------------------------------------
async function parent() {
  assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
  ok(ROUND3.length > 0 && ROUND3.every(f => policy.launchFlags('tf-a').includes(f)), `round-3 flags found in the register (${ROUND3.length}) and all in the tf-a list`);
  for (const p of PROFILES) ok(flagsFor(p).every(f => policy.KNOWN_FLAGS.includes(f)), `${p}: every flag is registered`);
  ok(flagsFor('r3off').length < flagsFor('tf-a').length && flagsFor('tf-a').length <= flagsFor('production').length, 'r3off ⊂ tf-a ⊆ production by size');

  // Inputs, built once here (no flags), so every child starts from the same bytes.
  const inputs: CaseIn[] = [];
  for (const seed of [1, 2, 3]) inputs.push({ id: `new-s${seed}`, raw: null, seed, seconds: 2 * 3600 });
  const buildA = buildASaves();
  for (const s of buildA) inputs.push({ id: `rc120 ${s.id}`, raw: s.raw, seconds: 1800 });
  for (const s of rc120Saves([5])) inputs.push({ id: `rc120 ${s.id}`, raw: s.raw, seconds: 1800 });
  // TF-A-shaped: loaded with the save framework and played with the TF-A calendar flags by this build.
  for (const s of buildA.filter(x => JSON.parse(x.raw).ls).slice(0, 3)) {
    const st = new Mem(); await st.setItem(SAVE_KEY, s.raw);
    const r = await loadSave(st, T0, () => {}, { framework: true });
    const g0 = (r as { game: Game }).game;
    const g = withWp05Flags('all', () => { let x = g0; for (let i = 0; i < 14; i++) x = advance(x, PERIOD); return x; });
    inputs.push({ id: `tf-a-shaped ${s.id}`, raw: JSON.stringify(g), seconds: 1800 });
  }
  for (const s of historicSaves()) inputs.push({ id: s.id, raw: s.raw, seconds: 600 });

  const dir = mkdtempSync(join(tmpdir(), 'fci-launch-smoke-'));
  const results = new Map<Profile, ChildOut>();
  try {
    const inputFile = join(dir, 'inputs.json');
    writeFileSync(inputFile, JSON.stringify(inputs));
    for (const p of PROFILES) {
      const out = join(dir, `${p}.json`);
      const env: NodeJS.ProcessEnv = { ...process.env, FCI_SMOKE_PROFILE: p, FCI_SMOKE_IN: inputFile, FCI_SMOKE_OUT: out, EXPO_PUBLIC_FCI_FLAGS: flagsFor(p).join(',') };
      delete env.CHECK_REPORT_FILE;
      const r = spawnSync(process.execPath, [process.argv[1]], { env, encoding: 'utf8', maxBuffer: 64 << 20 });
      if (r.status !== 0) console.error(r.stdout, r.stderr);
      assert.equal(r.status, 0, `${p}: child exited with ${r.status}`);
      results.set(p, JSON.parse(readFileSync(out, 'utf8')) as ChildOut);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }

  for (const p of PROFILES) {
    const r = results.get(p)!;
    checks += r.checks;
    ok(r.problems.length === 0, `${p}: no errors or mutations:\n  ${r.problems.slice(0, 10).join('\n  ')}`);
    ok(r.cases.length === inputs.length, `${p}: all ${inputs.length} cases played (${r.cases.length})`);
    if (VIEW_PROFILES.includes(p)) ok(r.viewStates > 0 && r.viewCalls > 0, `${p}: views called`);
    console.log(`${p}: ${r.flags.length} flags, ${r.cases.length} cases, ${r.viewStates} frozen states, ${r.viewCalls} view calls`);
  }
  const base = results.get('r3off')!.cases;
  let leagueCases = 0;
  for (const p of ['tf-a', 'production'] as const) {
    const cs = results.get(p)!.cases;
    for (const [i, c] of cs.entries()) {
      const b = base[i];
      ok(c.id === b.id && c.game === b.game && c.saved === b.saved && c.after === b.after,
        `${p} ${c.id}: identical to r3off (game ${c.game}/${b.game}, saved ${c.saved}/${b.saved}, after ${c.after}/${b.after})`);
    }
  }
  for (const c of base) if (c.league) leagueCases++;
  ok(leagueCases >= 5, `cases with a youth league: ${leagueCases}`);
  const off = results.get('off')!.cases;
  const offSame = off.filter((c, i) => c.saved === base[i].saved).length;
  console.log(`off vs r3off: ${offSame}/${off.length} identical saves (pre-round-3 flags change the save and engine on purpose)`);
  console.log(`launch-flags-smoke: ${checks} assertions passed (${inputs.length} cases × ${PROFILES.length} flag sets)`);
}

const childProfile = process.env.FCI_SMOKE_PROFILE as Profile | undefined;
if (childProfile) {
  const r = await child(childProfile, process.env.FCI_SMOKE_IN!);
  writeFileSync(process.env.FCI_SMOKE_OUT!, JSON.stringify(r));
} else {
  await parent();
}
