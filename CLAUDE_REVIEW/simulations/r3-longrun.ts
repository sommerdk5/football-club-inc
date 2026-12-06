// Round 3 QA (track F): long-run baseline harness, seasons 1..200+.
//
// Do not run this file directly: CLAUDE_REVIEW/simulations/r3-longrun.mjs bundles it against a
// worktree (copied to <worktree>/artifacts/club-empire/.qa-r3-<pid>/, so `../game/...` resolves
// there), sets the flag environment and merges the runs. See that file for usage.
//
// One child run = one seed x one flag mode. It plays the CURRENT engine with the sim.ts greedy
// autopilot (as plan18-plateau-probe.ts on claude/next-gen-design) in matchday-sized steps and
// prints ONE JSON object on stdout:
//   - `engine` per checkpoint: numbers the display-only round 3 must never change (cash, income,
//     stadium, squad, divisions, trophies, archive sizes, state hashes). Compared exactly by
//     `--compare`.
//   - `display` per checkpoint: today's view-model outputs (trophy cabinet badges, history hub,
//     season label). Flag-dependent; reported, never compared exactly.
//   - `ref` per checkpoint: reference values computed from raw save data for the new round 3
//     display helpers (L1 stadium goal, L2 Div 1 records, L3 age profile, L4 badges), so a probe
//     can check a helper against data it must agree with.
//   - `probes`: outputs of the plug-in probe modules (r3-longrun.mjs --probe <file.ts>).
// Nothing here writes a save, touches storage or the network.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {
  advance, clubStrength, count, createGame, economy, matchdayForecast, matchSeconds, moneyMult, retirementChance,
  seniorAge, stadiumCapacity, stadiumPrice, standLevels, STANDS, type Game,
} from '../game/engine';
import { autopilot } from '../game/sim';
import { FLAG_REGISTRY } from '../game/contracts/flagRegistry';
import { featureFlagSnapshot, isFeatureEnabled } from '../game/contracts/featureFlags';
import { newClub } from '../game/savePersistence';
import { trophyCabinet, seasonDisplay } from '../game/league/views';
import { historyHub } from '../game/history/hub';
// Plug-in probes (r3-longrun.mjs generates this module; empty list when no --probe is given).
import { PROBES } from './__probes';

export type ProbeCtx = { seed: number; season: number; flags: string; ref: Record<string, unknown> };
export type Probe = { id: string; run(g: Game, ctx: ProbeCtx): unknown; verify?(out: unknown, ctx: ProbeCtx): string[] };

const args = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const seed = Number(arg('seed', '1'));
const maxSeason = Number(arg('seasons', '200'));
const flagsMode = arg('flags', 'off');
const checkpoints = arg('checkpoints', '1,10,25,50,100,200').split(',').map(Number).filter(n => n <= maxSeason);

// --- flag environment: flags are compiled at module load, so a child is re-spawned with the env ---
if (process.env.R3_LONGRUN_CHILD !== '1') {
  const all = Object.keys(FLAG_REGISTRY);
  const list = flagsMode === 'off' ? '' : flagsMode === 'all' ? all.join(',') : flagsMode.startsWith('list:') ? flagsMode.slice(5) : null;
  if (list === null) throw new Error(`--flags must be off | all | list:a,b,c (got ${flagsMode})`);
  const r = spawnSync(process.execPath, ['--max-old-space-size=4096', process.argv[1], ...args], {
    stdio: 'inherit',
    env: { ...process.env, R3_LONGRUN_CHILD: '1', EXPO_PUBLIC_FCI_FLAGS: list, EXPO_PUBLIC_TEST_SAVE_BUILD_GUARD: list ? 'passed' : '' },
  });
  process.exit(r.status ?? 1);
}

// --- helpers ------------------------------------------------------------------------------------
const canonical = (v: unknown) => JSON.stringify(v, (_k, x) => x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
const sha = (v: unknown) => createHash('sha256').update(typeof v === 'string' ? v : canonical(v)).digest('hex').slice(0, 16);
const r2 = (n: number) => Math.round(n * 100) / 100;
/** Fields only maintained while a flag is on (game/save/clk.ts, save framework markers). They are
 *  display/bookkeeping data, not economy; hashed separately so OFF and ON can be compared. */
const FLAG_FIELDS = ['clk', 'sch'];
function engineState(g: Game) {
  const o: Record<string, unknown> = { ...g };
  for (const k of FLAG_FIELDS) delete o[k];
  delete o.ls; delete o.lsq;
  return o;
}

/** Probability that a senior aged `age` now retires within `years` season ends (L3 "expected"). */
function retireWithin(g: Game, age: number, retiring: boolean, years: number) {
  if (retiring) return 1;
  let stay = 1;
  for (let i = 1; i <= years; i++) stay *= 1 - Math.min(1, Math.max(0, retirementChance(g, age + i)));
  return 1 - stay;
}

// --- run ----------------------------------------------------------------------------------------
const t0 = Date.now();
// As the app (context/clubLoad.ts): a new club goes through newClub, with the save framework
// (sch + sections, filled clk) only while save.partASections is on.
const framework = isFeatureEnabled('save.partASections');
let g: Game = newClub(1_700_000_000_000 + seed * 7919, { framework });
if (!framework && JSON.stringify(g) !== JSON.stringify(createGame(1_700_000_000_000 + seed * 7919))) throw new Error('newClub without framework must equal createGame');
const step = matchSeconds(g);
const seniorIdsSeen = new Set<number>();
let retiredTotal = 0, departedOther = 0, guard = 0, spent = 0;
const seasonRows: unknown[] = [];
let chain = '';
const out: { seed: number; flags: string; enabledFlags: string[]; refusedFlags: Record<string, string>; checkpoints: unknown[]; chain: string; seasons: number; wallSec: number } = {
  seed, flags: flagsMode,
  enabledFlags: featureFlagSnapshot().filter(f => f.enabled).map(f => f.name),
  refusedFlags: Object.fromEntries(featureFlagSnapshot().filter(f => f.refusal).map(f => [f.name, f.refusal as string])),
  checkpoints: [], chain: '', seasons: 0, wallSec: 0,
};

while (g.league.season <= maxSeason && guard++ < 2_000_000) {
  const before = g;
  g = autopilot(g);
  spent += Math.max(0, before.cash - g.cash);
  const s0 = g.league.season;
  const seniorsBefore = new Map(g.players.filter(p => p.department === 4).map(p => [p.id, p] as const));
  g = advance(g, step);
  // Squad turnover: seniors gone after a step (retired at season end, or sold by the autopilot).
  const now = new Set(g.players.filter(p => p.department === 4).map(p => p.id));
  for (const [id, p] of seniorsBefore) if (!now.has(id)) { if (p.retiring) retiredTotal++; else departedOther++; }
  for (const id of now) seniorIdsSeen.add(id);
  if (g.league.season === s0 || !g.league.history.length) continue;

  const done = g.league.history.at(-1)!;
  const e = economy(g);
  const md = g.league.reports.reduce((n, r) => n + r.net, 0);
  const row = { s: done.season, div: done.division, pos: done.position, up: done.promoted, dn: done.relegated, prize: done.prize, cash: g.cash, net: e.net, md, spent };
  chain = sha(chain + canonical(row));
  seasonRows.push(row);
  spent = 0;
  if (!checkpoints.includes(done.season)) continue;

  const f = matchdayForecast(g);
  const seniors = g.players.filter(p => p.department === 4);
  const ages = seniors.map(p => seniorAge(g, p)).sort((a, b) => a - b);
  const bucket = (lo: number, hi: number) => ages.filter(a => a >= lo && a <= hi).length;
  const ls = g.ls;
  const hist = g.league.history;
  const div1 = hist.filter(h => h.division === 1);
  const raw = JSON.stringify(g);
  const nextStand = Math.min(...STANDS.map(k => stadiumPrice(g, k)));
  const engine = {
    season: done.season, nextSeason: g.league.season, activeHours: r2(g.activeSeconds / 3600),
    cash: g.cash, fans: g.fans, moneyMult: r2(moneyMult(g)), strength: r2(clubStrength(g)),
    income: { income: r2(e.income), expenses: r2(e.expenses), net: r2(e.net), seniorWages: r2(e.seniorWages), sponsors: r2(e.sponsors), social: r2(e.social), mdNetLastSeason: r2(md) },
    stadium: { owned: g.stadiumOwned, stands: standLevels(g), levels: { ...g.stadium }, capacity: stadiumCapacity(g), demand: f.demand, attendance: f.attendance, soldOut: f.demand > f.capacity, nextStandPrice: nextStand },
    facilities: { ...g.facilities }, offices: Object.keys(g.offices ?? {}).length,
    squad: {
      players: g.players.length, perDept: [0, 1, 2, 3, 4].map(d => count(g, d)), teams: [...g.teams],
      seniors: seniors.length, ageMin: ages[0] ?? null, ageMax: ages.at(-1) ?? null, ageMean: ages.length ? r2(ages.reduce((a, b) => a + b, 0) / ages.length) : null,
      ageBuckets: { '<=21': bucket(0, 21), '22-25': bucket(22, 25), '26-29': bucket(26, 29), '30-33': bucket(30, 33), '34+': bucket(34, 99) },
      retiringNow: seniors.filter(p => p.retiring).length, retiredTotal, departedOther, distinctSeniorsEver: seniorIdsSeen.size,
    },
    league: {
      division: g.league.division, best: g.league.best, historyLen: hist.length, historyFirst: hist[0]?.season ?? null,
      promotions: hist.filter(h => h.promoted).length, relegations: hist.filter(h => h.relegated).length,
      titles: hist.filter(h => h.position === 1).length, div1Seasons: div1.length, div1Titles: div1.filter(h => h.position === 1).length,
      divisionsVisited: [...new Set(hist.map(h => h.division))].sort((a, b) => a - b),
    },
    claimed: [...g.claimed].sort(),
    archive: {
      events: g.events.length, reports: g.league.reports.length,
      lsTeams: ls?.teams.length ?? 0, lsTrophies: ls?.arc.tro.length ?? 0, lsYouthSeasons: ls?.arc.seasons ?? 0,
      lsAlumni: ls?.alu?.length ?? 0, lsAlumniFolded: ls?.alg?.[0] ?? 0, lsTopScorers: ls?.tsc?.length ?? 0, lsMilestones: ls ? Object.keys(ls.ms).length : 0,
      lsSenMirror: ls?.sen ?? null, lsCalSeason: ls?.cal.season ?? null, lsMd: ls?.cal.md ?? null,
    },
    hash: { engine: sha(engineState(g)) },
    // League state (ls). fix.lastMatchCredit (B1/B1b, TF-A) changes careers in ls by design, so
    // this block is compared only between runs with the SAME flag mode (r3-longrun.mjs).
    lsState: {
      // Without the flag-maintained fields (clk, sch); the full save size is in display.saveBytes.
      engineBytes: Buffer.byteLength(JSON.stringify({ ...engineState(g), ls: g.ls, lsq: g.lsq }), 'utf8'),
      lsBytes: ls ? Buffer.byteLength(JSON.stringify(ls), 'utf8') : 0,
      hash: ls ? sha(ls) : null,
      keys: ls ? Object.fromEntries(Object.keys(ls).sort().map(k => [k, sha((ls as Record<string, unknown>)[k] ?? null)])) : null,
    },
  };
  // Display layer today (flag-dependent; e.g. fix.matchCounters changes the badge counters).
  const cab = trophyCabinet(g);
  const hub = historyHub(g);
  const sd = seasonDisplay(g);
  const display = {
    saveBytes: Buffer.byteLength(raw, 'utf8'), seasonLabel: sd.label(sd.current), seasonCurrent: sd.current, calendarOn: sd.on,
    cabinet: cab ? { titles: cab.titles, promotions: cab.promotions, matches: cab.matches, seasons: cab.seasons, shelves: cab.shelves.map(s => s.items.length), records: cab.records.length,
      badges: cab.badges.map(b => ({ key: b.key, tier: b.tier, of: b.tiers, value: b.value })), goals: cab.goals.filter(x => x.done).map(x => x.key) } : null,
    hub: { milestonesClaimed: hub.trophies.milestones.filter(m => m.state === 'claimed').length, ready: hub.trophies.ready, firsts: hub.trophies.firsts.length,
      seasonRows: hub.seasons.rows.length, coverage: hub.seasons.coverage, records: hub.records.items.length, scorers: hub.records.scorers.length },
    flagFields: { clk: 'clk' in g ? sha((g as Record<string, unknown>).clk ?? null) : null },
  };
  // Reference values for the round 3 display helpers (from raw data only).
  const best = div1.reduce<{ pos: number; season: number } | null>((b, h) => (!b || h.position < b.pos ? { pos: h.position, season: h.season } : b), null);
  const ref = {
    L1: { capacity: f.capacity, demand: f.demand, soldOut: f.demand > f.capacity, turnedAway: Math.max(0, f.demand - f.capacity), nextStandPrice: nextStand,
      mdNetLastSeason: r2(md), matchesPerSeason: g.config.matchesPerSeason, standCapacity: g.config.standCapacity },
    L2: { div1Seasons: div1.length, div1Titles: div1.filter(h => h.position === 1).length, div1Best: best, div1Prize: r2(div1.reduce((n, h) => n + h.prize, 0)),
      historyWindow: hist.length ? [hist[0].season, hist.at(-1)!.season] : null, historyTruncated: hist.length > 0 && hist[0].season > 1,
      firstDiv1Season: div1[0]?.season ?? null },
    L3: {
      seniors: seniors.length, sureThisSeason: seniors.filter(p => p.retiring).length,
      expected1: r2(seniors.reduce((n, p) => n + retireWithin(g, seniorAge(g, p), !!p.retiring, 1), 0)),
      expected3: r2(seniors.reduce((n, p) => n + retireWithin(g, seniorAge(g, p), !!p.retiring, 3), 0)),
      expected5: r2(seniors.reduce((n, p) => n + retireWithin(g, seniorAge(g, p), !!p.retiring, 5), 0)),
      retirementFromAge: g.config.retirementFromAge,
    },
    L4: cab ? Object.fromEntries(cab.badges.map(b => [b.key, b.value])) : null,
  };
  const ctx = { seed, season: done.season, flags: flagsMode, ref };
  const probes: Record<string, unknown> = {};
  for (const p of PROBES as Probe[]) {
    try {
      const o = p.run(g, ctx);
      probes[p.id] = { out: o, problems: p.verify ? p.verify(o, ctx) : [] };
    } catch (error) {
      probes[p.id] = { error: (error as Error).message, problems: [`threw: ${(error as Error).message}`] };
    }
  }
  out.checkpoints.push({ engine, display, ref, probes });
  process.stderr.write(`seed ${seed} flags ${flagsMode}: season ${done.season} div ${done.division} cash ${Math.round(g.cash)} (${Math.round((Date.now() - t0) / 1000)} s)\n`);
}
out.chain = chain;
out.seasons = seasonRows.length;
out.wallSec = Math.round((Date.now() - t0) / 1000);
process.stdout.write(JSON.stringify(out));
