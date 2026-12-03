// Division-1 cap priority on the REAL core (not the prototype): ping-pong, blocked promotions,
// letter flicker and Ladder Playoffs over 100 h and 1000 h of active play for the strategy
// bots of R3 (engine-lib.ts on claude/league-system-design), adapted to `ls`.
//
// Run (from the repo root; esbuild comes with the api-server package):
//   node CLAUDE_REVIEW/league-system/simulations-core/run.mjs cap-priority.ts [strategy] [rule] [hours] [seed]
//   strategy: balanced | senior | youth   rule: merit | letter | top-half   hours: 100 | 1000
//   top-half is SIMULATION-ONLY (doc 16): run it with FCI_SIM_CAP=top-half (run.mjs patches the
//   bundled core); the script refuses 'top-half' without the patch.
// Prints one JSON line per checkpoint. Deterministic for (strategy, rule, seed).
import {
  act, advance, atCap, canPromote, capacities, count, createGame, expectedDemand, facilityPrice, GOODS, leagueEligibility,
  matchdayForecast, MILESTONES, moneyMult, STANDS, stadiumPrice, type Action, type Game, type StadiumKey,
} from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';
import { activeTeams, LEAGUE_CONFIG, registeredIds, SEASON_EVENT, SEASON_FLAGS, type LeagueState } from '../../../artifacts/club-empire/game/league';

type StrategyKey = 'youth' | 'senior' | 'balanced';
type Strategy = { key: StrategyKey; hold: number[]; train: number[]; coachRatio: number; extraPitch: number; commercial: boolean; sellSurplusSeniors: number | null };
// Same parameters as R3's engine-lib.ts STRATEGIES.
const STRATEGIES: Record<StrategyKey, Strategy> = {
  youth: { key: 'youth', hold: [0, 1], train: [0, 1, 4, 3, 2], coachRatio: 1.6, extraPitch: 3, commercial: false, sellSurplusSeniors: null },
  senior: { key: 'senior', hold: [], train: [4, 3, 2, 1, 0], coachRatio: 1, extraPitch: 0, commercial: false, sellSurplusSeniors: null },
  balanced: { key: 'balanced', hold: [0, 1, 2, 3], train: [4, 3, 2, 1, 0], coachRatio: 1.25, extraPitch: 1, commercial: false, sellSurplusSeniors: null },
};
const cfg = LEAGUE_CONFIG as typeof LEAGUE_CONFIG & { capPriority: 'merit' | 'letter' };

function tryAct(g: Game, a: Action): Game | null { const r = act(g, a); return r.game !== g ? r.game : null; }
/** Players a department keeps so every registered team (ladder + Development) can field its format. */
function keepN(g: Game, ls: LeagueState | undefined, d: number) {
  const reg = ls ? registeredIds(ls) : new Set<number>();
  const registered = ls ? activeTeams(ls, d).filter(t => reg.has(t.id)).length : 0;
  return Math.max(g.unlocked[d] ? 1 : 0, registered) * cfg.format[d];
}
function mayPromote(g: Game, s: Strategy, ls: LeagueState | undefined, d: number, left: number) {
  if (!s.hold.includes(d) || d === 4) return true;
  const round = ls?.cal.round ?? 0;
  return left >= keepN(g, ls, d) + (round === 0 ? 0 : cfg.format[d]);
}
function promotableIds(g: Game, s: Strategy) {
  const left = [0, 1, 2, 3, 4].map(d => count(g, d));
  const ids: number[] = [];
  for (const p of [...g.players].sort((a, b) => b.level - a.level || a.id - b.id)) {
    if (!canPromote(g, p)) continue;
    if (!mayPromote(g, s, g.ls, p.department, left[p.department] - 1)) continue;
    left[p.department]--; ids.push(p.id);
  }
  return ids;
}
function choose(g: Game, s: Strategy): Game | null {
  if (g.cash < 0) return null;
  const attempts: Action[] = [];
  const promotable = promotableIds(g, s);
  if (promotable.length) attempts.push({ type: 'promote', ids: promotable });
  for (const m of MILESTONES) if (!g.claimed.includes(m.id) && m.eligible(g)) attempts.push({ type: 'claim', id: m.id });
  const next = g.unlocked.findIndex(u => !u);
  if (next > 0 && g.players.some(p => p.department === next - 1 && p.level >= g.config.promotion[next - 1])) {
    for (const k of ['clubhouse', 'lockers', 'pitch'] as const) if (g.facilities[k] < next + 1) return tryAct(g, { type: 'buy', key: k });
    return tryAct(g, { type: 'unlock', department: next });
  }
  if (!g.stadiumOwned && count(g, 4) >= 11) return tryAct(g, { type: 'build-stadium' });
  const cap = capacities(g);
  if (count(g) >= cap.total) {
    const order = ['coaches', 'balls', 'equipment', 'lockers', 'clubhouse', 'pitch'] as const;
    attempts.push({ type: 'buy', key: order.reduce((a, k) => cap[k] < cap[a] ? k : a, order[0]) });
  } else attempts.push({ type: 'recruit' });
  if (g.facilities.recruitment === 0 && g.cash > facilityPrice(g, 'recruitment') * 2) attempts.push({ type: 'buy', key: 'recruitment' });
  if (facilityPrice(g, 'social') < g.cash * 0.3 && facilityPrice(g, 'social') < g.config.socialIncome * moneyMult(g) * 60) attempts.push({ type: 'buy', key: 'social' });
  if (cap.coaches < count(g) * s.coachRatio && facilityPrice(g, 'coaches') < g.cash * 0.25) attempts.push({ type: 'buy', key: 'coaches' });
  if (s.extraPitch && g.facilities.pitch < g.unlocked.filter(Boolean).length + 1 + s.extraPitch && facilityPrice(g, 'pitch') < g.cash * 0.25) attempts.push({ type: 'buy', key: 'pitch' });
  if (s.extraPitch && g.facilities.clubhouse < g.unlocked.filter(Boolean).length + 1 + s.extraPitch && facilityPrice(g, 'clubhouse') < g.cash * 0.25) attempts.push({ type: 'buy', key: 'clubhouse' });
  const f = matchdayForecast(g), open = leagueEligibility(g).eligible;
  const fixes: StadiumKey[] = [];
  if (open && f.demand > f.capacity) fixes.push(STANDS.reduce((a, k) => g.stadium[k] < g.stadium[a] ? k : a, STANDS[0]));
  if (f.cover.toilets < 1) fixes.push('toilets');
  if (f.cover.food < 1) fixes.push('food');
  if (f.cover.parking < 1) fixes.push('parking');
  if (f.cover.staff < 1) fixes.push('staff');
  if (g.stadium.shop < g.stadium.food / 2) fixes.push('shop');
  if (g.stadium.marketing < 1 + g.league.history.length / 4) fixes.push('marketing');
  if (open && GOODS.some(x => g.stock[x.key] < expectedDemand(g, x.key) * 2)) attempts.push({ type: 'refill' });
  for (const k of fixes) if (open && stadiumPrice(g, k) < g.cash * 0.5) attempts.push({ type: 'stadium', key: k });
  for (const a of attempts) { const r = tryAct(g, a); if (r) return r; }
  for (const d of s.train) {
    let ids: number[];
    if (d === 4) {
      const lead = g.players.filter(p => p.department === 4 && !p.retiring).sort((a, b) => b.level - a.level).slice(0, 11);
      const ageing = lead.some(p => (p.age ?? 18) >= g.config.retirementFromAge - 4);
      const succ = ageing ? g.players.filter(p => p.department === 4 && !p.retiring && !lead.includes(p)).sort((a, b) => (a.age ?? 18) - (b.age ?? 18)).slice(0, 6) : [];
      ids = [...lead, ...succ].map(p => p.id);
    } else ids = g.players.filter(p => p.department === d && !atCap(g, p)).map(p => p.id);
    if (!ids.length) continue;
    const r = tryAct(g, { type: 'upgrade', ids, amount: 1 });
    if (r) return r;
  }
  return null;
}
function policy(g: Game, s: Strategy, maxActions = 40): Game {
  if (s.key === 'senior') return autopilot(g, maxActions);
  for (let i = 0; i < maxActions; i++) { const n = choose(g, s); if (!n) break; g = n; }
  return g;
}

// ---------------------------------------------------------------------------
const [strategy = 'balanced', rule = 'merit', hoursArg = '1000', seedArg = '1'] = process.argv.slice(2);
// 'top-half' = 'merit' ties with the patched ranking; checked at every checkpoint (the patched
// resolveDivisionCaps sets the flag the first time it runs).
const patched = () => !!(globalThis as { __FCI_TOP_HALF__?: boolean }).__FCI_TOP_HALF__;
cfg.capPriority = rule === 'top-half' ? 'merit' : rule as 'merit' | 'letter';
const s = STRATEGIES[strategy as StrategyKey];
const hours = Number(hoursArg), seed = Number(seedArg);
let g = createGame(1_700_000_000_000 + seed);
const holder: number[][] = [[], [], [], []]; // Division-1 team id per finished season (0 = none)
const m = { seasons: 0, deptSeasons: 0, d1Seasons: 0, blocked: 0, championsBlocked: 0, movedDown: 0, swaps: 0, swapBacks: 0, relabels: 0, playoffs: 0, playoffWins: 0, ladderSeasons: 0, devSeasons: 0 };
let lastSeasons = 0;
const t0 = Date.now();
const checkpoints = [100, 1000].filter(h => h <= hours);
for (let active = 0, ci = 0; ci < checkpoints.length;) {
  const dt = active < 7200 ? 60 : 300;
  g = policy(g, s);
  g = advance(g, dt);
  active += dt;
  const ls = g.ls!;
  while (lastSeasons < ls.arc.seasons) {
    lastSeasons++;
    const season = ls.cal.season - (ls.arc.seasons - lastSeasons) - 1; // finished season
    m.seasons++;
    for (const t of ls.teams.filter(x => x.d < 4)) {
      const h = t.hist.find(x => x[0] === season);
      if (!h) continue;
      if (h[1] === 0) m.devSeasons++; else m.ladderSeasons++;
      if (h[8] & SEASON_FLAGS.blocked) m.blocked++;
      if (h[8] & SEASON_FLAGS.blocked && h[8] & SEASON_FLAGS.champion) m.championsBlocked++;
      if (h[8] & SEASON_FLAGS.movedDown) m.movedDown++;
    }
    for (const p of ls.po ?? []) if (p[0] === season) { m.playoffs++; if (p[7] === p[2]) m.playoffWins++; }
    m.relabels += (ls.sev ?? []).filter(e => e[0] === season + 1 && e[1] === SEASON_EVENT.relabel).length;
    for (let d = 0; d < 4; d++) {
      // Department-seasons with league football (any own ladder team) and with an own team in Division 1.
      if (activeTeams(ls, d).some(t => t.t !== 1)) m.deptSeasons++;
      const top = activeTeams(ls, d).find(t => t.t !== 1 && t.div === 1);
      if (top) m.d1Seasons++;
      const id = top?.id ?? 0, seq = holder[d], prev = seq[seq.length - 1] ?? 0;
      seq.push(id);
      if (prev && id && prev !== id) {
        m.swaps++;
        // Swap-back: the team that just lost Division 1 had taken it from `id` within 5 seasons.
        for (let k = seq.length - 2, back = 0; k > 0 && back < 5; k--, back++) {
          if (seq[k] !== prev) break;
          if (seq[k - 1] === id) { m.swapBacks++; break; }
        }
      }
    }
  }
  if (active >= checkpoints[ci] * 3600) {
    if ((rule === 'top-half') !== patched()) throw new Error(rule === 'top-half' ? "rule 'top-half' needs FCI_SIM_CAP=top-half (simulation-only patch)" : 'FCI_SIM_CAP=top-half is set but the rule is not top-half');
    console.log(JSON.stringify({ strategy, rule, seed, hours: checkpoints[ci], ...m, swapBackShare: m.swaps ? +(m.swapBacks / m.swaps).toFixed(2) : 0,
      relabelsPer100Seasons: +(100 * m.relabels / Math.max(1, m.seasons)).toFixed(1), teams: g.teams.slice(0, 4), wallSeconds: Math.round((Date.now() - t0) / 1000) }));
    ci++;
  }
}
