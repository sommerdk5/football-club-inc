// R3b (D-hold overtager C): copy of research-scale-lib.ts using research-scale-swap-league.ts.
// R3 (skalerbare ligaer): runner for the research copy of the league prototype together with the EXISTING
// economy engine (unchanged) and the unchanged strategy bots from engine-lib.ts (policy()).
// Nothing here edits game source, prototype/league.ts or engine-lib.ts.
import { advance, reconcile, createGame, capacities, count, leagueEligibility, type Game } from '../../../artifacts/club-empire/game/engine';
import { policy, STRATEGIES, type StrategyKey, type Profile } from './engine-lib';
import {
  createLeague, playMatchday, allocate, serializedSize, DEFAULT_LEAGUE_CONFIG,
  type ClubSnapshot, type LeagueConfig, type LeagueState, type MatchLine,
} from './research-scale-swap-league';

// ---------------------------------------------------------------------------
// Rule sets (all on top of the TL recommendation: tuned ladder, 6 per group, 2 up from the bottom)
// ---------------------------------------------------------------------------
const BASE: Partial<LeagueConfig> = { juniorTop: [3.6, 4.8, 6.0, 7.2], teamsPerGroup: 6, promoteBottom: 2 };
const T1: Partial<LeagueConfig> = { ...BASE, mainTeamsPerDept: 3, devMode: 'matched', allocation: 'formatFirst', maxClubPerDivision: 99, maxClubPerGroup: 1, maxClubTopDivision: 1, friendlyMatch: 0.8 };
export const RULES: Record<string, { label: string; cfg: Partial<LeagueConfig> }> = {
  none:      { label: 'R3-anbefaling (par3devt1 + træningskampe 0,8): ingen bevægelse mellem Development og stige', cfg: { ...T1 } },
  strength:  { label: '(a) Sæsonstart: stærkeste Development-hold bytter med svageste stigehold, hvis > 5 % stærkere', cfg: { ...T1, devSwap: 'strength', devSwapThreshold: 0.05 } },
  entry:     { label: '(b) Gruppevinder i Development bytter med et stigehold, der sluttede i bunden (nr. 5–6) af bunddivisionen', cfg: { ...T1, devSwap: 'entry', devSwapPlace: 'bottom' } },
  playoff:   { label: '(c) Playoff: bedste Development-gruppevinder mod stigeholdet med laveste placering; vinderen får pladsen', cfg: { ...T1, devSwap: 'playoff', devSwapPlace: 'keep' } },
  playoffcd: { label: '(c) som playoff, men et hold, der rykkede ned i Development, kan ikke udfordre de næste 2 sæsoner', cfg: { ...T1, devSwap: 'playoff', devSwapPlace: 'keep', devSwapCooldown: 2 } },
  playoffbot:{ label: '(c) playoff kun mod et stigehold i bunddivisionen; vinderen starter i bunddivisionen', cfg: { ...T1, devSwap: 'playoff', devSwapPlace: 'bottom', devSwapBottomOnly: true } },
  // R3b-2: blocked promotions / "performance over letter" (cap only in Division 1 = approved A2)
  merit:     { label: 'Loft kun Div 1 (A2). Oprykket hold går altid forud for søsterholdet, der blev; søsteren rykker ned', cfg: { ...T1, capPriority: 'merit' } },
  meritHalf: { label: 'Loft kun Div 1 (A2). Oprykket hold går forud, medmindre søsteren sluttede i øverste halvdel (nr. 1–3)', cfg: { ...T1, capPriority: 'meritHalf' } },
  capPlayoff:{ label: 'Loft kun Div 1 (A2). Oprykket hold og søsteren spiller én klubintern playoff-kamp om pladsen', cfg: { ...T1, capPriority: 'playoff' } },
  // Same rules with a cap in EVERY non-bottom division (stress test of "every division boundary")
  c1letter:  { label: 'Loft i alle divisioner (1 pr. afd.). R3-prioritet: den, der var der, og så bogstav', cfg: { ...T1, maxClubPerDivision: 1 } },
  c1merit:   { label: 'Loft i alle divisioner. merit', cfg: { ...T1, maxClubPerDivision: 1, capPriority: 'merit' } },
  c1meritHalf:{ label: 'Loft i alle divisioner. meritHalf', cfg: { ...T1, maxClubPerDivision: 1, capPriority: 'meritHalf' } },
  // Combined recommendation candidate
  combo:     { label: 'Samlet: meritHalf (Div 1) + Development-playoff med 2 sæsoners karantæne (playoffcd)', cfg: { ...T1, capPriority: 'meritHalf', devSwap: 'playoff', devSwapPlace: 'keep', devSwapCooldown: 2 } },
};
export const ruleConfig = (rule: string): LeagueConfig => ({ ...DEFAULT_LEAGUE_CONFIG, ...RULES[rule].cfg });

// ---------------------------------------------------------------------------
// Club -> league snapshot (same as engine-lib.snapshot, but with this file's allocate)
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
    allocate(L, d, ps, nTeams, size).forEach((levels, index) => teams.push({ dept: d, index, levels }));
  }
  return {
    teams,
    factors: { coachRatio: cap.coaches / n, pitch: g.facilities.pitch, clubhouse: g.facilities.clubhouse, equipmentRatio: g.facilities.equipment / n },
    seniorLeagueOpen: seniorLatched || eligible,
  };
}

// ---------------------------------------------------------------------------
// Collapsed matchday list (UI rule proposal, measured)
//   Always: one row for each department's primary team (best main-ladder team / Senior).
//   Own row only for "news" on a main-ladder team: walkover, season-end title/promotion/relegation/blocked,
//   and any team's debut (first visible match, incl. its first friendly).
//   Everything else in the department (B/C without news, Development teams, friendlies) -> ONE summary row,
//   or the plain row if only one team would be in it.
// ---------------------------------------------------------------------------
const NEWS_EVENTS = new Set(['title', 'promotion', 'relegation', 'blocked', 'forfeit', 'withdrawn']);
export function collapsedRows(L: LeagueState, lines: MatchLine[], seen: Set<string>) {
  const newsTeams = new Set(L.events.filter(e => e.matchday === L.matchday && e.teamId && NEWS_EVENTS.has(e.kind)).map(e => e.teamId!));
  let rows = 0, newsRows = 0;
  for (let d = 0; d < 5; d++) {
    const ls = lines.filter(l => l.dept === d);
    if (!ls.length) continue;
    const main = ls.filter(l => l.tier === 'main');
    const primary = main.length ? main.reduce((a, b) => (b.division < a.division ? b : a)) : null;
    let rest = 0;
    for (const l of ls) {
      if (l === primary) { rows++; continue; }
      const debut = !seen.has(l.teamId);
      const news = debut || (l.tier === 'main' && (l.kind === 'forfeit' || newsTeams.has(l.teamId)));
      if (news) { rows++; newsRows++; } else rest++;
    }
    if (rest > 0) rows++;
  }
  for (const l of lines) seen.add(l.teamId);
  return { rows, newsRows };
}

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
export const CHECKPOINTS_MIN = [60, 600, 1500, 6000, 60000];
type Dist = { n: number; sum: number; max: number; hist: number[] };
const dist = (): Dist => ({ n: 0, sum: 0, max: 0, hist: new Array(200).fill(0) });
function add(d: Dist, v: number) { d.n++; d.sum += v; d.max = Math.max(d.max, v); d.hist[Math.min(199, Math.round(v))]++; }
function pct(d: Dist, p: number) { let c = 0; for (let i = 0; i < d.hist.length; i++) { c += d.hist[i]; if (c >= d.n * p) return i; } return d.max; }
const sumDist = (d: Dist) => ({ avg: d.n ? +(d.sum / d.n).toFixed(2) : 0, p95: pct(d, 0.95), max: d.max });

export type TeamTrack = { id: string; dept: number; index: number; createdMin: number; formatMin?: number; visibleMin?: number; leagueMin?: number; friendliesBeforeLeague: number };
export type ScaleCheckpoint = {
  minutes: number; season: number; players: number[]; slots: number[];
  registeredMain: number; registeredDev: number; counters: LeagueState['counters'];
  rawRows: ReturnType<typeof sumDist>; collapsedRows: ReturnType<typeof sumDist>; newsRows: ReturnType<typeof sumDist>;
  seasonEndCollapsedMax: number; seasonEndRawMax: number;
  matchdayUsAvg: number; matchesPerMatchdayMax: number; groups: number; stateBytes: number;
  divisions: string;
  teams: { id: string; name: string; registered: boolean; tier: string; division: number; titles: number; seasons: number; entries: number; exits: number; forfeits: number; played: number; friendlies: number }[];
};
export type ScaleResult = { strategy: StrategyKey; profile: Profile; seed: number; rule: string; checkpoints: ScaleCheckpoint[]; tracks: TeamTrack[]; wallSeconds: number };

function divisionsString(L: LeagueState) {
  const out: string[] = [];
  for (let d = 0; d < 5; d++) {
    const ts = Object.values(L.teams).filter(t => t.dept === d && t.registered);
    const main = ts.filter(t => t.tier === 'main'), dev = ts.filter(t => t.tier === 'dev');
    const letter = 'CYTAS'[d];
    if (!main.length && !dev.length) { out.push(`${letter}–`); continue; }
    const best = main.length ? Math.min(...main.map(t => t.division)) : 0;
    out.push(`${letter}${main.length ? best : '-'}${main.length > 1 ? `×${main.length}` : ''}${dev.length ? `+${dev.length}dev` : ''}`);
  }
  return out.join(' ');
}

export function runScale(strategyKey: StrategyKey, profile: Profile, seed: number, maxMinutes: number, rule: string): ScaleResult {
  const t0 = Date.now();
  const cfg = ruleConfig(rule);
  const s = STRATEGIES[strategyKey];
  let g = createGame(1_700_000_000_000 + seed);
  const L = createLeague(seed, cfg);
  let activeSec = 0, nextMatch = 300, now = g.lastSeen, sessionSec = 0, latched = false;
  const cps = CHECKPOINTS_MIN.filter(m => m <= maxMinutes);
  let ci = 0;
  const out: ScaleCheckpoint[] = [];
  let raw = dist(), col = dist(), news = dist(), seasonEndCol = 0, seasonEndRaw = 0, mdUs = 0, mdN = 0, matchesMax = 0;
  const seen = new Set<string>();
  const tracks = new Map<string, TeamTrack>();
  while (ci < cps.length) {
    const dt = activeSec < 7200 ? 15 : activeSec < 50 * 3600 ? 60 : 300;
    g = policy(g, s, L as never);
    g = advance(g, dt);
    activeSec += dt; sessionSec += dt; now += dt * 1000;
    for (let d = 0; d < 4; d++) if (g.unlocked[d]) for (let i = 0; i < Math.max(1, g.teams[d]); i++) {
      const id = `${d}:${i}`;
      if (!tracks.has(id)) tracks.set(id, { id, dept: d, index: i, createdMin: activeSec / 60, friendliesBeforeLeague: 0 });
    }
    while (activeSec >= nextMatch) {
      if (leagueEligibility(g).eligible) latched = true;
      const snap = snapshot(g, L, latched);
      const min = nextMatch / 60;
      for (const t of snap.teams) {
        const tr = tracks.get(`${t.dept}:${t.index}`);
        if (tr && tr.formatMin === undefined && t.levels.length >= cfg.format[t.dept]) tr.formatMin = min;
      }
      const seasonBefore = L.season;
      const a = performance.now();
      const lines = playMatchday(L, snap);
      mdUs += (performance.now() - a) * 1000; mdN++;
      matchesMax = Math.max(matchesMax, L.groups.length * cfg.teamsPerGroup / 2);
      for (const l of lines) {
        const tr = tracks.get(l.teamId);
        if (!tr) continue;
        if (tr.visibleMin === undefined) tr.visibleMin = min;
        if (l.kind === 'friendly') { if (tr.leagueMin === undefined) tr.friendliesBeforeLeague++; }
        else if (tr.leagueMin === undefined) tr.leagueMin = min;
      }
      const c = collapsedRows(L, lines, seen);
      add(raw, lines.length); add(col, c.rows); add(news, c.newsRows);
      if (L.season !== seasonBefore) { seasonEndCol = Math.max(seasonEndCol, c.rows); seasonEndRaw = Math.max(seasonEndRaw, lines.length); }
      nextMatch += 300;
    }
    if (profile === 'sporadic' && sessionSec >= 900) {
      sessionSec = 0; g.lastSeen = now;
      now += (5 * 3600 + 45 * 60) * 1000;
      g = reconcile(g, now).game;
    }
    if (activeSec >= cps[ci] * 60) {
      const reg = Object.values(L.teams).filter(t => t.registered);
      out.push({
        minutes: cps[ci], season: L.season,
        players: [0, 1, 2, 3, 4].map(d => count(g, d)), slots: [0, 1, 2, 3, 4].map(d => g.teams[d]),
        registeredMain: reg.filter(t => t.tier === 'main').length, registeredDev: reg.filter(t => t.tier === 'dev').length,
        counters: { ...L.counters },
        rawRows: sumDist(raw), collapsedRows: sumDist(col), newsRows: sumDist(news), seasonEndCollapsedMax: seasonEndCol, seasonEndRawMax: seasonEndRaw,
        matchdayUsAvg: mdN ? mdUs / mdN : 0, matchesPerMatchdayMax: matchesMax, groups: L.groups.length, stateBytes: serializedSize(L),
        divisions: divisionsString(L),
        teams: Object.values(L.teams).map(t => ({ id: t.id, name: t.name, registered: t.registered, tier: t.tier, division: t.division, titles: t.stats.titles, seasons: t.stats.seasons, entries: t.stats.entries, exits: t.stats.exits, forfeits: t.stats.forfeits, played: t.stats.played, friendlies: t.stats.friendlies })),
      });
      // distributions are cumulative over the run; only the in-run timing resets
      mdUs = 0; mdN = 0;
      ci++;
    }
  }
  return { strategy: strategyKey, profile, seed, rule, checkpoints: out, tracks: [...tracks.values()], wallSeconds: (Date.now() - t0) / 1000 };
}
