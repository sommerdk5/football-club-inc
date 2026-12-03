// Drives the league PROTOTYPE together with the EXISTING economy engine (unchanged).
// The engine's own Senior league keeps running (it pays the matchday economy); the prototype
// runs all five league systems on its own isolated RNG and is fed a snapshot of the club
// after every 5 active minutes (one shared matchday).
import {
  act, advance, reconcile, createGame, capacities, count, facilityPrice, canPromote, atCap, MILESTONES,
  leagueEligibility, matchdayForecast, STANDS, stadiumPrice, GOODS, expectedDemand, moneyMult, economy, clubStrength,
  type Action, type Game, type StadiumKey,
} from '../../../artifacts/club-empire/game/engine';
import { autopilot } from '../../../artifacts/club-empire/game/sim';
import {
  createLeague, playMatchday, allocate, teamStrength, DEFAULT_LEAGUE_CONFIG, rounds, serializedSize,
  type ClubSnapshot, type LeagueConfig, type LeagueState, type MatchLine,
} from '../prototype/league';

// ---------------------------------------------------------------------------
// Club -> league snapshot
// ---------------------------------------------------------------------------
export function snapshot(g: Game, L: LeagueState, seniorLatched: boolean): ClubSnapshot {
  const cap = capacities(g), n = Math.max(1, count(g));
  const teams: ClubSnapshot['teams'] = [];
  const eligible = leagueEligibility(g).eligible;
  for (let d = 0; d < 5; d++) {
    if (!g.unlocked[d]) continue;
    const ps = g.players.filter(p => p.department === d).map(p => ({ id: p.id, level: p.level }));
    const nTeams = d === 4 ? 1 : Math.max(1, g.teams[d]);
    const size = d === 4 ? 25 : g.config.teamSize[d];
    const rosters = allocate(L, d, ps, nTeams, size);
    rosters.forEach((levels, index) => {
      // 'pause' (current rule): the senior side only plays while the engine says the league is open.
      if (d === 4 && L.cfg.seniorShortRule === 'pause' && !eligible) levels = [];
      teams.push({ dept: d, index, levels });
    });
  }
  return {
    teams,
    factors: { coachRatio: cap.coaches / n, pitch: g.facilities.pitch, clubhouse: g.facilities.clubhouse, equipmentRatio: g.facilities.equipment / n },
    // Senior registers once the existing league rules are first met (11 seniors + stadium + capacity).
    seniorLeagueOpen: seniorLatched || eligible,
  };
}

// ---------------------------------------------------------------------------
// Strategies (autopilot policies)
// ---------------------------------------------------------------------------
export type StrategyKey = 'youth' | 'talent' | 'elite' | 'senior' | 'commercial' | 'balanced' | 'lean';
type Strategy = {
  key: StrategyKey; label: string;
  /** Departments whose capped players are held until the next season starts (round 0). */
  hold: number[];
  /** Training priority (departments). */
  train: number[];
  coachRatio: number; extraPitch: number;
  commercial: boolean; sellSurplusSeniors: number | null;
  /** Keep at least this many capped players in a department beyond the A-team format before promoting. */
  keepFormat: boolean;
};
export const STRATEGIES: Record<StrategyKey, Strategy> = {
  youth:      { key: 'youth', label: 'Børne- og ungdomsfokus', hold: [0, 1], train: [0, 1, 4, 3, 2], coachRatio: 1.6, extraPitch: 3, commercial: false, sellSurplusSeniors: null, keepFormat: true },
  talent:     { key: 'talent', label: 'Talentfabrik', hold: [], train: [0, 1, 2, 3, 4], coachRatio: 1.2, extraPitch: 1, commercial: false, sellSurplusSeniors: 16, keepFormat: false },
  elite:      { key: 'elite', label: 'Eliteakademi', hold: [2, 3], train: [3, 2, 4, 1, 0], coachRatio: 1.6, extraPitch: 3, commercial: false, sellSurplusSeniors: null, keepFormat: true },
  senior:     { key: 'senior', label: 'Seniorfokus (= eksisterende sim.ts-autopilot)', hold: [], train: [4, 3, 2, 1, 0], coachRatio: 1, extraPitch: 0, commercial: false, sellSurplusSeniors: null, keepFormat: false },
  commercial: { key: 'commercial', label: 'Kommerciel klub', hold: [], train: [4, 3, 2, 1, 0], coachRatio: 1, extraPitch: 0, commercial: true, sellSurplusSeniors: null, keepFormat: false },
  // Stress case (not one of the six): keeps exactly 11 seniors, so every retirement leaves the XI short.
  lean:       { key: 'lean', label: 'Stresstest: præcis 11 seniorer', hold: [], train: [4, 3, 2, 1, 0], coachRatio: 1, extraPitch: 0, commercial: false, sellSurplusSeniors: 11, keepFormat: false },
  balanced:   { key: 'balanced', label: 'Balanceret klub', hold: [0, 1, 2, 3], train: [4, 3, 2, 1, 0], coachRatio: 1.25, extraPitch: 1, commercial: false, sellSurplusSeniors: null, keepFormat: true },
};

function tryAct(g: Game, a: Action): Game | null { const r = act(g, a); return r.game !== g ? r.game : null; }

/** Players the department must keep so every registered team can field its format. */
function keepN(g: Game, L: LeagueState, d: number) {
  const registered = Object.values(L.teams).filter(t => t.dept === d && t.registered).length;
  return Math.max(g.unlocked[d] ? 1 : 0, registered) * L.cfg.format[d];
}
/** Whether a capped junior may be promoted now under the strategy (and the optional promotion lock). */
function mayPromote(g: Game, s: Strategy, L: LeagueState, d: number, left: number, lock: boolean) {
  // Promotion lock (variant): during a season no promotion may leave a registered team short.
  if (lock && L.round > 0 && left < keepN(g, L, d)) return false;
  if (!s.hold.includes(d)) return true;
  // Held departments: between seasons promote everything above what the registered teams need;
  // during a season keep one extra side's worth so the title race is not weakened.
  return left >= keepN(g, L, d) + (L.round === 0 ? 0 : L.cfg.format[d]);
}
function promotableIds(g: Game, s: Strategy, L: LeagueState, lock: boolean) {
  const left = [0, 1, 2, 3, 4].map(d => count(g, d));
  const ids: number[] = [];
  // Highest level first, so the best capped players move up first.
  for (const p of [...g.players].sort((a, b) => b.level - a.level || a.id - b.id)) {
    if (!canPromote(g, p)) continue;
    if (!mayPromote(g, s, L, p.department, left[p.department] - 1, lock)) continue;
    left[p.department]--; ids.push(p.id);
  }
  return ids;
}

function choose(g: Game, s: Strategy, L: LeagueState, lock: boolean): Game | null {
  if (g.cash < 0) return null;
  const attempts: Action[] = [];
  const promotable = promotableIds(g, s, L, lock);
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
  const socialShare = s.commercial ? 0.6 : 0.3, socialPayback = s.commercial ? 120 : 60;
  if (facilityPrice(g, 'social') < g.cash * socialShare && facilityPrice(g, 'social') < g.config.socialIncome * moneyMult(g) * socialPayback) attempts.push({ type: 'buy', key: 'social' });
  // Sporting investments (coaches above need, extra pitch levels) when cheap relative to cash.
  if (cap.coaches < count(g) * s.coachRatio && facilityPrice(g, 'coaches') < g.cash * 0.25) attempts.push({ type: 'buy', key: 'coaches' });
  if (s.extraPitch && g.facilities.pitch < g.unlocked.filter(Boolean).length + 1 + s.extraPitch && facilityPrice(g, 'pitch') < g.cash * 0.25) attempts.push({ type: 'buy', key: 'pitch' });
  if (s.extraPitch && g.facilities.clubhouse < g.unlocked.filter(Boolean).length + 1 + s.extraPitch && facilityPrice(g, 'clubhouse') < g.cash * 0.25) attempts.push({ type: 'buy', key: 'clubhouse' });
  if (s.sellSurplusSeniors !== null && count(g, 4) > s.sellSurplusSeniors) {
    const worst = g.players.filter(p => p.department === 4).sort((a, b) => a.level - b.level)[0];
    attempts.push({ type: 'sell', id: worst.id });
  }
  const f = matchdayForecast(g), open = leagueEligibility(g).eligible, budget = s.commercial ? 0.8 : 0.5;
  const fixes: StadiumKey[] = [];
  if (open && f.demand > f.capacity * (s.commercial ? 0.8 : 1)) fixes.push(STANDS.reduce((a, k) => g.stadium[k] < g.stadium[a] ? k : a, STANDS[0]));
  if (f.cover.toilets < 1) fixes.push('toilets');
  if (f.cover.food < 1) fixes.push('food');
  if (f.cover.parking < 1) fixes.push('parking');
  if (f.cover.staff < 1) fixes.push('staff');
  if (g.stadium.shop < g.stadium.food / (s.commercial ? 1 : 2)) fixes.push('shop');
  if (g.stadium.marketing < 1 + g.league.history.length / (s.commercial ? 2 : 4)) fixes.push('marketing');
  if (s.commercial && open && g.stadium.vip < 1 + g.league.history.length / 6) fixes.push('vip');
  if (open && GOODS.some(x => g.stock[x.key] < expectedDemand(g, x.key) * 2)) attempts.push({ type: 'refill' });
  for (const k of fixes) if (open && stadiumPrice(g, k) < g.cash * budget) attempts.push({ type: 'stadium', key: k });
  for (const a of attempts) { const r = tryAct(g, a); if (r) return r; }
  // Training by department priority.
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
export function policy(g: Game, s: Strategy, L: LeagueState, lock = false, maxActions = 40): Game {
  // 'senior' is the unchanged sim.ts autopilot, except under the promotion lock (it cannot be filtered).
  if (s.key === 'senior' && !lock) return autopilot(g, maxActions);
  for (let i = 0; i < maxActions; i++) { const n = choose(g, s, L, lock); if (!n) break; g = n; }
  return g;
}

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
export const CHECKPOINTS_MIN = [5, 15, 30, 60, 300, 600, 1500, 3000, 6000, 30000, 60000];
export type Profile = 'active' | 'sporadic';
export type Checkpoint = {
  minutes: number; matchdays: number; season: number; cash: number; net: number; players: number[];
  engineDivision: number; engineEligible: boolean; engineStrength: number;
  teams: { id: string; name: string; registered: boolean; division: number; best: number; titles: number; promotions: number; relegations: number; forfeits: number; played: number; w: number; d: number; l: number }[];
  counters: LeagueState['counters'];
  forfeitsByDept: number[]; matchesByDept: number[]; friendlies: number; postponed: number;
  seniorSeasons: number; seniorPromotions: number; seniorRelegations: number; seniorTitles: number; seniorDivision: number | null; seniorBest: number | null;
  milestones: Record<string, number>;
  perf: { matchdayMsAvg: number; matchdayMsMax: number; snapshotMsAvg: number; linesMax: number; groups: number; stateBytes: number };
};
export type RunResult = { strategy: StrategyKey; profile: Profile; seed: number; rule: string; checkpoints: Checkpoint[]; first30: { minute: number; text: string }[]; wallSeconds: number };

export function run(strategyKey: StrategyKey, profile: Profile, seed: number, maxMinutes: number, cfg: LeagueConfig = DEFAULT_LEAGUE_CONFIG, rule = 'default', lock = false): RunResult {
  const t0 = Date.now();
  const s = STRATEGIES[strategyKey];
  let g = createGame(1_700_000_000_000 + seed);
  const L = createLeague(seed, cfg);
  let activeSec = 0, nextMatch = 300, now = g.lastSeen, sessionSec = 0, latched = false;
  const out: Checkpoint[] = [];
  const cps = CHECKPOINTS_MIN.filter(m => m <= maxMinutes);
  let ci = 0;
  const forfeitsByDept = [0, 0, 0, 0, 0], matchesByDept = [0, 0, 0, 0, 0];
  let mdMs = 0, mdMax = 0, snapMs = 0, mdN = 0, linesMax = 0;
  const first30: { minute: number; text: string }[] = [];
  while (ci < cps.length) {
    const dt = activeSec < 7200 ? 15 : activeSec < 50 * 3600 ? 60 : 300;
    g = policy(g, s, L, lock);
    g = advance(g, dt);
    activeSec += dt; sessionSec += dt; now += dt * 1000;
    while (activeSec >= nextMatch) {
      if (leagueEligibility(g).eligible) latched = true;
      const a = performance.now();
      const snap = snapshot(g, L, latched);
      const b = performance.now();
      const lines: MatchLine[] = playMatchday(L, snap);
      const c = performance.now();
      snapMs += b - a; mdMs += c - b; mdMax = Math.max(mdMax, c - b); mdN++; linesMax = Math.max(linesMax, lines.length);
      for (const l of lines) { if (l.kind === 'forfeit' && l.ga > l.gf && l.gf === 0) forfeitsByDept[l.dept]++; if (l.kind !== 'friendly' && l.kind !== 'postponed') matchesByDept[l.dept]++; }
      if (nextMatch <= 1800) {
        for (const l of lines) first30.push({ minute: nextMatch / 60, text: `${l.label} ${l.kind === 'friendly' ? '(friendly)' : `D${l.division}`} ${l.gf}-${l.ga} ${l.opponent}${l.kind === 'forfeit' ? ' (walkover)' : ''}` });
        for (const e of L.events.filter(e => e.matchday === L.matchday)) first30.push({ minute: nextMatch / 60, text: `EVENT ${e.kind}: ${e.text}` });
      }
      nextMatch += 300;
    }
    // Sporadic: 4 x 15 min sessions a day; each absence (5h45) is settled offline (2 h cap, no matches).
    if (profile === 'sporadic' && sessionSec >= 900) {
      sessionSec = 0; g.lastSeen = now;
      now += (5 * 3600 + 45 * 60) * 1000;
      g = reconcile(g, now).game;
    }
    if (activeSec >= cps[ci] * 60) {
      const senior = L.teams['4:0'];
      out.push({
        minutes: cps[ci], matchdays: L.matchday, season: L.season, cash: Math.round(g.cash), net: +economy(g).net.toFixed(2),
        players: [0, 1, 2, 3, 4].map(d => count(g, d)),
        engineDivision: g.league.division, engineEligible: leagueEligibility(g).eligible, engineStrength: +clubStrength(g).toFixed(2),
        teams: Object.values(L.teams).map(t => ({ id: t.id, name: t.name, registered: t.registered, division: t.division, best: t.stats.best, titles: t.stats.titles, promotions: t.stats.promotions, relegations: t.stats.relegations, forfeits: t.stats.forfeits, played: t.stats.played, w: t.stats.w, d: t.stats.d, l: t.stats.l })),
        counters: { ...L.counters }, forfeitsByDept: [...forfeitsByDept], matchesByDept: [...matchesByDept], friendlies: L.counters.friendlies, postponed: L.counters.postponed,
        seniorSeasons: senior?.stats.seasons ?? 0, seniorPromotions: senior?.stats.promotions ?? 0, seniorRelegations: senior?.stats.relegations ?? 0, seniorTitles: senior?.stats.titles ?? 0,
        seniorDivision: senior?.registered ? senior.division : null, seniorBest: senior?.registered ? senior.stats.best : null,
        milestones: { ...L.milestones },
        perf: { matchdayMsAvg: mdN ? mdMs / mdN : 0, matchdayMsMax: mdMax, snapshotMsAvg: mdN ? snapMs / mdN : 0, linesMax, groups: L.groups.length, stateBytes: serializedSize(L) },
      });
      mdMs = 0; mdMax = 0; snapMs = 0; mdN = 0;
      ci++;
    }
  }
  return { strategy: strategyKey, profile, seed, rule, checkpoints: out, first30, wallSeconds: (Date.now() - t0) / 1000 };
}
export { teamStrength, rounds, DEFAULT_LEAGUE_CONFIG };
