// R3b RESEARCH COPY of research-scale-league.ts: can a strong Development team take a ladder team's place?
// Adds devSwap rules (season end, junior departments only):
//   'none'     – no movement between ladder and Development League (R3 par3dev/par3devt1)
//   'strength' – strongest Development team swaps with the weakest ladder team if stronger by > devSwapThreshold
//   'entry'    – best Development group winner swaps with a ladder team that finished in the bottom 2 of the bottom division
//   'playoff'  – best Development group winner plays ONE playoff match vs the ladder team with the lowest place;
//                win (draw: 50 % penalties) -> swap. devSwapBottomOnly: only if that ladder team is in the bottom division.
// devSwapPlace: 'keep' = the entrant takes the place (division) of the team it replaces; 'bottom' = entrant starts in the bottom division.
// devSwapCooldown: seasons a team that dropped to Development cannot challenge again.
// A swap changes TIER and DIVISION of two identities; players always follow the tier/division order (allocate).
// (original header of research-scale-league.ts follows)
// R3 RESEARCH COPY of prototype/league.ts (scalable leagues without a hard team cap).
// The original prototype is NOT modified. Additions (all behind config, defaults = prototype behaviour):
//   promoteBottom      – promotions from the bottom division (TL recommendation: 2)
//   mainTeamsPerDept   – teams with index < this play the main ladder; the rest follow devMode
//   devMode            – 'idle'    : D+ teams are training squads, no matches (= G5 / maxLeagueTeamsPerDept)
//                        'matched' : D+ teams play a Development League: own 6-team group each season,
//                                    opponents matched to the team's own strength, no promotion into the ladder
//                        'bottom'  : D+ teams play parallel groups in the bottom division, never promoted
//   devMatch           – Development League opponent median = devMatch x own strength at season start
//   devHistoryLimit    – seasons of detailed history kept for development teams
//   allocation         – 'squad' (prototype: fill each team to teamSize in division order) or
//                        'formatFirst' (every registered team gets its format first, bench afterwards)
// Football Club Inc. – multi-department league PROTOTYPE (not wired into the app).
// Pure TypeScript, no imports from the game, no Math.random, no Date.
// Its RNG lives in LeagueState.rng and is never shared with Game.rng, so the existing
// engine's random stream (and every golden test built on it) is untouched.
//
// Model in one paragraph:
//   Five league systems (Children, Youth, Talent, Academy, Senior), each a ladder of
//   divisions (1 = top). Every registered club team plays in a "group" of
//   `teamsPerGroup` teams; the rest of the group is fictitious opponents generated at
//   season start from the department+division strength ladder. All groups play a double
//   round robin with the same number of rounds, so one shared matchday plays round k in
//   every group at once and all leagues end their season together. Only club teams move
//   between divisions; fictitious teams are regenerated each season (as the existing
//   engine already does), which keeps the save small and makes parallel bottom groups free.

export const DEPTS = ['Children', 'Youth', 'Talent', 'Academy', 'Senior'] as const;
export const LEAGUE_NAMES = ['Local League', 'Youth League', 'Talent League', 'Academy League', 'Professional League'] as const;

export type ShortRule = 'forfeit' | 'pause';
export type LeagueConfig = {
  /** Divisions per department (Division 1 = top). */
  divisions: number[];
  /** Teams per group, must be even (double round robin = 2(n-1) matchdays). */
  teamsPerGroup: number;
  /** Positions promoted / relegated per group each season. */
  promote: number;
  relegate: number;
  /** Players on the pitch per department (owner decision: 5v5, 8v8, 11v11, 11v11, 11v11). */
  format: number[];
  /** First level of each department (a player's rating is level - entry + 1). */
  entryLevel: number[];
  /** Level cap per department (juniors must be promoted at the cap). Senior: Infinity. */
  capLevel: number[];
  /** Goal base per department (smaller formats score more). */
  goalBase: number[];
  /** Junior ladders: median opponent strength in the bottom and top division. */
  juniorBottom: number[];
  juniorTop: number[];
  /** Senior ladder mirrors engine.ts: base * steep^(D-div) * growth, lifted to >= match * own strength. */
  seniorBase: number; seniorSteepness: number; seniorGrowth: number; seniorGrowthCap: number; opponentMatch: number;
  /** Opponents within a group spread from (1-spread) to (1+spread) of the division median. */
  spread: number;
  /** Max club teams per group, and per non-bottom division. 1/1 = recommended "reserve team rule". */
  maxClubPerGroup: number;
  maxClubPerDivision: number;
  /** Only team indexes below this register for a league (A, B, C ...); higher teams are training squads. */
  maxLeagueTeamsPerDept: number;
  /** Coach and facility boost (multiplicative, each capped). */
  coachPerSlack: number; coachCap: number;
  pitchPerLevel: number; clubhousePerLevel: number; equipmentPerSlack: number; facilityCap: number;
  /** Walkover result when a team cannot field `format` players. */
  forfeitGoals: number;
  /** Senior below format: 'forfeit' (owner proposal) or 'pause' (current engine rule: no match). */
  seniorShortRule: ShortRule;
  /** Unregistered teams that can field a side play a friendly each matchday (no table). */
  friendlies: boolean;
  /** Seasons of detailed history kept per team; aggregates are kept forever. */
  historyLimit: number;
  /** R3 additions (see header). */
  promoteBottom: number;
  mainTeamsPerDept: number;
  devMode: 'idle' | 'matched' | 'bottom';
  devMatch: number;
  devHistoryLimit: number;
  allocation: 'squad' | 'formatFirst';
  /** Friendly opponent = friendlyMatch x own strength (null = prototype: bottom-division ladder x 0.85–1.15). */
  friendlyMatch: number | null;
  /** Max own teams per department in Division 1 (null = same as maxClubPerDivision). */
  maxClubTopDivision: number | null;
  devSwap: 'none' | 'strength' | 'entry' | 'playoff';
  devSwapThreshold: number;
  devSwapPlace: 'keep' | 'bottom';
  devSwapBottomOnly: boolean;
  devSwapCooldown: number;
  /** R3b-2: who keeps a place when a division cap overflows. 'letter' = incumbent first, then A before B (R3).
   *  'merit' = promoted team first, then teams that stayed, then teams coming down; ties by finishing position.
   *  'meritHalf' = as merit, but a sibling that stayed and finished in the top half of its group is protected.
   *  'playoff' = a promoted team and the staying sibling play one match for the place. */
  capPriority: 'letter' | 'merit' | 'meritHalf' | 'playoff';
  /** Events kept in the rolling feed. */
  eventLimit: number;
};

export const DEFAULT_LEAGUE_CONFIG: LeagueConfig = {
  divisions: [5, 10, 10, 10, 20],
  teamsPerGroup: 8,
  promote: 1,
  relegate: 1,
  format: [5, 8, 11, 11, 11],
  entryLevel: [1, 3, 6, 10, 15],
  capLevel: [3, 6, 10, 15, Infinity],
  goalBase: [1.7, 1.55, 1.4, 1.4, 1.35],
  juniorBottom: [1.0, 1.0, 1.0, 1.0],
  juniorTop: [3.2, 4.4, 5.4, 6.4],
  seniorBase: 1.2, seniorSteepness: 1.25, seniorGrowth: 0.05, seniorGrowthCap: 1.6, opponentMatch: 0.6,
  spread: 0.25,
  maxClubPerGroup: 1,
  maxClubPerDivision: 1,
  maxLeagueTeamsPerDept: 99,
  coachPerSlack: 0.2, coachCap: 0.15,
  pitchPerLevel: 0.02, clubhousePerLevel: 0.01, equipmentPerSlack: 0.1, facilityCap: 0.15,
  forfeitGoals: 3,
  seniorShortRule: 'forfeit',
  friendlies: true,
  historyLimit: 40,
  eventLimit: 60,
  promoteBottom: 1,
  mainTeamsPerDept: 99,
  devMode: 'idle',
  devMatch: 1.0,
  devHistoryLimit: 10,
  allocation: 'squad',
  friendlyMatch: null,
  maxClubTopDivision: null,
  devSwap: 'none',
  devSwapThreshold: 0.05,
  devSwapPlace: 'keep',
  devSwapBottomOnly: false,
  devSwapCooldown: 0,
  capPriority: 'letter',
};

// ---------------------------------------------------------------------------
// RNG (mulberry32, same algorithm as engine.ts but its own state)
// ---------------------------------------------------------------------------
export function hashSeed(text: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function rand(L: { rng: number }) {
  let t = (L.rng = (L.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function poisson(L: { rng: number }, lambda: number) {
  const limit = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= rand(L); } while (p > limit && k < 12);
  return k - 1;
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

// ---------------------------------------------------------------------------
// Team strength (transparent formula)
// ---------------------------------------------------------------------------
export type ClubFactors = {
  /** Coaching capacity / players (engine: coaches*5 / players). 1 = exactly enough. */
  coachRatio: number;
  pitch: number; clubhouse: number;
  /** Equipment / players (engine: equipment / players). */
  equipmentRatio: number;
};
export const NEUTRAL_FACTORS: ClubFactors = { coachRatio: 1, pitch: 1, clubhouse: 1, equipmentRatio: 1 };

export function playerRating(cfg: LeagueConfig, dept: number, level: number) {
  return Math.max(1, Math.min(level, cfg.capLevel[dept]) - cfg.entryLevel[dept] + 1);
}
export function boost(cfg: LeagueConfig, f: ClubFactors) {
  const coach = 1 + Math.min(cfg.coachCap, cfg.coachPerSlack * Math.max(0, f.coachRatio - 1));
  const fac = 1 + Math.min(cfg.facilityCap,
    cfg.pitchPerLevel * Math.max(0, f.pitch - 1) + cfg.clubhousePerLevel * Math.max(0, f.clubhouse - 1) +
    cfg.equipmentPerSlack * clamp(f.equipmentRatio - 1, 0, 1));
  return { coach, facility: fac, total: coach * fac };
}
/** S = mean rating of the best `format` players x coach x facilities. Null = cannot field a side. */
export function teamStrength(cfg: LeagueConfig, dept: number, levels: number[], f: ClubFactors): number | null {
  const n = cfg.format[dept];
  if (levels.length < n) return null;
  const top = [...levels].sort((a, b) => b - a).slice(0, n);
  const q = top.reduce((s, l) => s + playerRating(cfg, dept, l), 0) / n;
  return q * boost(cfg, f).total;
}
export const expectedGoals = (base: number, a: number, b: number) => clamp(base * Math.pow(a / Math.max(0.05, b), 0.9), 0.08, 6);

// ---------------------------------------------------------------------------
// Ladders
// ---------------------------------------------------------------------------
export function ladder(cfg: LeagueConfig, dept: number, division: number, growth = 1) {
  const D = cfg.divisions[dept];
  if (dept === 4) return cfg.seniorBase * Math.pow(cfg.seniorSteepness, Math.max(0, D - division)) * growth;
  const lo = cfg.juniorBottom[dept], hi = cfg.juniorTop[dept];
  return D <= 1 ? hi : lo * Math.pow(hi / lo, (D - division) / (D - 1));
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
export type Row = { p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number };
export type Slot = { name: string; teamId?: string; strength: number; row: Row; form: string };
export type Group = { dept: number; division: number; index: number; slots: Slot[]; schedule: [number, number][][]; tier: 'main' | 'dev' };
/** Compact season line: [season, division, position, pts, gf, ga, flags] flags: 1 champion, 2 promoted, 4 relegated, 8 blocked, 16 forfeits>0 */
export type SeasonLine = [number, number, number, number, number, number, number];
export type ClubTeam = {
  id: string; dept: number; index: number; name: string;
  registered: boolean; division: number; group: number; tier: 'main' | 'dev';
  created: number; // matchday it was first seen
  stats: { played: number; w: number; d: number; l: number; gf: number; ga: number; forfeits: number; postponed: number; friendlies: number;
    titles: number; promotions: number; relegations: number; blocked: number; best: number; seasons: number;
    entries: number; exits: number; cooldownUntil: number;
    streak: number; bestStreak: number; unbeaten: number; bestUnbeaten: number; bigWin: [number, number] | null };
  history: SeasonLine[];
};
export type MatchLine = { teamId: string; label: string; dept: number; division: number; opponent: string; gf: number; ga: number;
  kind: 'league' | 'forfeit' | 'friendly' | 'postponed' | 'derby'; strength: number; oppStrength: number; tier: 'main' | 'dev' | 'friendly' };
export type LeagueEvent = { id: number; matchday: number; kind: 'first-match' | 'first-win' | 'title' | 'promotion' | 'relegation' | 'blocked' | 'record' | 'registered' | 'withdrawn' | 'forfeit' | 'season'; teamId?: string; text: string };
export type LeagueState = {
  cfg: LeagueConfig; rng: number; season: number; round: number; matchday: number;
  seniorGrowth: number;
  teams: Record<string, ClubTeam>; groups: Group[];
  events: LeagueEvent[]; eventId: number;
  counters: { matches: number; forfeits: number; postponed: number; friendlies: number; derbies: number; titles: number; promotions: number; relegations: number; blocked: number; seasons: number;
    swaps: number; flicker: number; playoffs: number; playoffDevWins: number; swapOpportunities: number;
    capSwaps: number; capFlicker: number; capPlayoffs: number; capPlayoffUpsets: number; capConflicts: number; letterChanges: number; letterChangesStable: number; blockedChampions: number;
    mainTeamSeasons: number; devTeamSeasons: number; titlesA: number; titlesBC: number; titlesDev: number; forfeitsMain: number; forfeitsDev: number; devMatches: number; noPromotion: number };
  milestones: Record<string, number>; // id -> matchday reached
  lastMatchday: MatchLine[];
  swapLog?: [number, string, string][]; // [season, inId, outId]
  capLog?: [number, string, string][]; // [season, keptId (moved up), displacedId]
  letters?: Record<string, number>; // display letter by standing (0 = A)
  lettersStable?: Record<string, number>; // ladder by standing, Development teams in creation order
};
export const rounds = (cfg: LeagueConfig) => 2 * (cfg.teamsPerGroup - 1);

// Input from the club (mapped from the economy engine by the caller).
export type TeamInput = { dept: number; index: number; levels: number[]; /** calibration only: fixed strength */ override?: number };
export type ClubSnapshot = { teams: TeamInput[]; factors: ClubFactors; seniorLeagueOpen: boolean };

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const teamId = (dept: number, index: number) => `${dept}:${index}`;
export const teamName = (dept: number, index: number) => dept === 4 ? 'Senior' : `${DEPTS[dept]} ${LETTERS[index] ?? index + 1}`;

const TOWNS = ['Riverside', 'Oakfield', 'Harbor', 'Kingsbridge', 'Millbrook', 'Ashford', 'Northgate', 'Westbury', 'Stonehill', 'Lakeside', 'Redcliff', 'Brightwater', 'Elmwood', 'Granite', 'Foxley', 'Highfield', 'Marston', 'Crownhill', 'Bayview', 'Thornton', 'Sunvale', 'Copperton', 'Wexley', 'Pinecrest'];
const SUFFIX = ['United', 'Rovers', 'Athletic', 'Town', 'City', 'Wanderers', 'Albion', 'FC', 'Rangers', 'Celtic'];
const AGE = ['U10', 'U14', 'U17', 'U19', ''];

export function createLeague(seed: number, cfg: LeagueConfig = DEFAULT_LEAGUE_CONFIG): LeagueState {
  if (cfg.teamsPerGroup % 2 || cfg.teamsPerGroup < 4) throw new Error('teamsPerGroup must be even and >= 4');
  return {
    cfg, rng: hashSeed(`league:${seed}`) || 1, season: 1, round: 0, matchday: 0, seniorGrowth: 1,
    teams: {}, groups: [], events: [], eventId: 0,
    counters: { matches: 0, forfeits: 0, postponed: 0, friendlies: 0, derbies: 0, titles: 0, promotions: 0, relegations: 0, blocked: 0, seasons: 0,
      swaps: 0, flicker: 0, playoffs: 0, playoffDevWins: 0, swapOpportunities: 0,
      capSwaps: 0, capFlicker: 0, capPlayoffs: 0, capPlayoffUpsets: 0, capConflicts: 0, letterChanges: 0, letterChangesStable: 0, blockedChampions: 0,
      mainTeamSeasons: 0, devTeamSeasons: 0, titlesA: 0, titlesBC: 0, titlesDev: 0, forfeitsMain: 0, forfeitsDev: 0, devMatches: 0, noPromotion: 0 },
    milestones: {}, lastMatchday: [],
  };
}

function event(L: LeagueState, kind: LeagueEvent['kind'], text: string, teamId?: string) {
  L.events.push({ id: ++L.eventId, matchday: L.matchday, kind, text, teamId });
  if (L.events.length > L.cfg.eventLimit) L.events.splice(0, L.events.length - L.cfg.eventLimit);
}
function milestone(L: LeagueState, id: string) { if (L.milestones[id] === undefined) L.milestones[id] = L.matchday; }
const emptyRow = (): Row => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
function record(row: Row, gf: number, ga: number) {
  row.p++; row.gf += gf; row.ga += ga;
  if (gf > ga) { row.w++; row.pts += 3; } else if (gf === ga) { row.d++; row.pts++; } else row.l++;
}
export function sortSlots(slots: Slot[]) {
  // Ties: points, goal difference, goals for, then club teams last-resort below (no favouritism), then name.
  return [...slots].sort((a, b) => b.row.pts - a.row.pts || (b.row.gf - b.row.ga) - (a.row.gf - a.row.ga) || b.row.gf - a.row.gf || a.name.localeCompare(b.name));
}

/** Circle method; double round robin; returns rounds of index pairs [home, away]. */
export function roundRobin(n: number): [number, number][][] {
  const ids = Array.from({ length: n }, (_, i) => i);
  const first: [number, number][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: [number, number][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = ids[i], b = ids[n - 1 - i];
      pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    first.push(pairs);
    ids.splice(1, 0, ids.pop()!);
  }
  return [...first, ...first.map(r => r.map(([a, b]) => [b, a] as [number, number]))];
}

// ---------------------------------------------------------------------------
// Registration and season set-up
// ---------------------------------------------------------------------------
function ensureTeams(L: LeagueState, snap: ClubSnapshot) {
  for (const t of snap.teams) {
    const id = teamId(t.dept, t.index);
    if (!L.teams[id]) {
      L.teams[id] = {
        id, dept: t.dept, index: t.index, name: teamName(t.dept, t.index), registered: false,
        division: L.cfg.divisions[t.dept], group: -1, created: L.matchday,
        tier: t.dept < 4 && t.index >= L.cfg.mainTeamsPerDept ? 'dev' : 'main',
        stats: { entries: 0, exits: 0, cooldownUntil: 0, played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, forfeits: 0, postponed: 0, friendlies: 0, titles: 0, promotions: 0, relegations: 0, blocked: 0,
          best: L.cfg.divisions[t.dept], seasons: 0, streak: 0, bestStreak: 0, unbeaten: 0, bestUnbeaten: 0, bigWin: null },
        history: [],
      };
    }
  }
}
function canRegister(L: LeagueState, t: TeamInput | undefined, snap: ClubSnapshot) {
  if (!t) return false;
  if (t.dept === 4 && !snap.seniorLeagueOpen) return false;
  if (t.index >= L.cfg.maxLeagueTeamsPerDept) return false;
  if (t.dept < 4 && t.index >= L.cfg.mainTeamsPerDept && L.cfg.devMode === 'idle') return false;
  return t.override !== undefined || t.levels.length >= L.cfg.format[t.dept];
}

/** Sets up every group for the coming season. Called at league start and after each season. */
function startSeason(L: LeagueState, snap: ClubSnapshot) {
  const cfg = L.cfg;
  ensureTeams(L, snap);
  const input = new Map(snap.teams.map(t => [teamId(t.dept, t.index), t]));
  for (const team of Object.values(L.teams)) {
    const t = input.get(team.id);
    if (!team.registered && canRegister(L, t, snap)) {
      team.registered = true; team.division = cfg.divisions[team.dept];
      event(L, 'registered', `${team.name} registered for ${LEAGUE_NAMES[team.dept]} Division ${team.division}.`, team.id);
    } else if (team.registered && team.dept < 4 && !canRegister(L, t, snap)) {
      // A junior team that cannot field its format at season start sits the season out instead of
      // losing every match by walkover. It keeps its history and re-enters at the bottom.
      team.registered = false;
      event(L, 'withdrawn', `${team.name} withdrew: fewer than ${cfg.format[team.dept]} players at season start.`, team.id);
    }
  }
  resolveDivisionCaps(L);
  L.groups = [];
  for (let dept = 0; dept < 5; dept++) {
    const byDiv = new Map<number, ClubTeam[]>();
    for (const t of Object.values(L.teams)) if (t.registered && t.dept === dept && t.tier === 'main') {
      if (!byDiv.has(t.division)) byDiv.set(t.division, []);
      byDiv.get(t.division)!.push(t);
    }
    for (const [division, list] of [...byDiv.entries()].sort((a, b) => a[0] - b[0])) {
      list.sort((a, b) => a.index - b.index);
      for (let g = 0; g * cfg.maxClubPerGroup < list.length; g++) {
        const members = list.slice(g * cfg.maxClubPerGroup, (g + 1) * cfg.maxClubPerGroup);
        L.groups.push(makeGroup(L, dept, division, g, members, snap));
      }
    }
    // Development teams: one group each. 'matched' = opponents around the team's own strength (division 0),
    // 'bottom' = a parallel group of the bottom division (never promoted).
    const devs = Object.values(L.teams).filter(t => t.registered && t.dept === dept && t.tier === 'dev').sort((a, b) => a.index - b.index);
    devs.forEach((t, i) => L.groups.push(makeGroup(L, dept, cfg.devMode === 'matched' ? 0 : cfg.divisions[dept], 100 + i, [t], snap, 'dev')));
  }
  L.round = 0;
}

function makeGroup(L: LeagueState, dept: number, division: number, index: number, members: ClubTeam[], snap: ClubSnapshot, tier: 'main' | 'dev' = 'main'): Group {
  const cfg = L.cfg, n = cfg.teamsPerGroup;
  let base = division === 0 ? 1 : ladder(cfg, dept, division, dept === 4 ? L.seniorGrowth : 1);
  if (division === 0) {
    // Development League: matched to the team's own strength at season start (fixed title chance, no saturation).
    const m = members[0], t = snap.teams.find(x => x.dept === m.dept && x.index === m.index);
    const own = t ? (t.override ?? teamStrength(cfg, dept, t.levels, snap.factors) ?? 1) : 1;
    base = Math.max(0.5, own * cfg.devMatch);
  }
  if (dept === 4) {
    // Same lift as engine.ts seasonStrength: a strong club still meets real resistance.
    const own = Math.max(0, ...members.map(m => {
      const t = snap.teams.find(x => x.dept === m.dept && x.index === m.index);
      return t ? teamStrength(cfg, dept, t.levels, snap.factors) ?? 0 : 0;
    }));
    base = Math.max(base, own * cfg.opponentMatch);
  }
  const slots: Slot[] = members.map(m => { m.group = index; return { name: m.name, teamId: m.id, strength: 0, row: emptyRow(), form: '' }; });
  const k = n - members.length, used = new Set(slots.map(s => s.name));
  for (let i = 0; i < k; i++) {
    let name = '';
    for (let tries = 0; tries < 30 && (!name || used.has(name)); tries++)
      name = `${TOWNS[Math.floor(rand(L) * TOWNS.length)]} ${SUFFIX[Math.floor(rand(L) * SUFFIX.length)]}${AGE[dept] ? ' ' + AGE[dept] : ''}`;
    used.add(name);
    const spreadPos = k === 1 ? 0.5 : i / (k - 1);
    slots.push({ name, strength: base * (1 - cfg.spread + 2 * cfg.spread * spreadPos) * (0.92 + rand(L) * 0.16), row: emptyRow(), form: '' });
  }
  // Shuffle slot order so fixtures (and who meets whom first) vary per season.
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rand(L) * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  return { dept, division, index, slots, schedule: roundRobin(n), tier };
}

/** Reserve-team rule: a non-bottom division holds at most maxClubPerDivision club teams of one
 *  department. Teams already there (or coming down) keep their place; a team that would be
 *  promoted into a full division stays down ("blocked"); overflow cascades downwards. */
type Finish = Map<string, { pos: number; division: number; tier: 'main' | 'dev'; pts: number }>;
function resolveDivisionCaps(L: LeagueState, movedUp = new Set<string>(), finish: Finish = new Map(), snap?: ClubSnapshot) {
  const cfg = L.cfg;
  const strength = (t: ClubTeam) => {
    const x = snap?.teams.find(s => s.dept === t.dept && s.index === t.index);
    return x ? (x.override ?? teamStrength(cfg, t.dept, x.levels, snap!.factors) ?? 0) : 0;
  };
  for (let dept = 0; dept < 5; dept++) {
    const D = cfg.divisions[dept];
    for (let div = 1; div < D; div++) {
      const here = Object.values(L.teams).filter(t => t.registered && t.tier === 'main' && t.dept === dept && t.division === div);
      const cap = div === 1 && cfg.maxClubTopDivision !== null ? cfg.maxClubTopDivision : cfg.maxClubPerDivision;
      if (here.length <= cap) continue;
      L.counters.capConflicts++;
      if (cfg.capPriority === 'letter') {
        // Priority: did not just move up, then lower team index (A before B).
        here.sort((a, b) => Number(movedUp.has(a.id)) - Number(movedUp.has(b.id)) || a.index - b.index);
      } else {
        const half = cfg.teamsPerGroup / 2;
        const cat = (t: ClubTeam) => {
          const f = finish.get(t.id);
          if (movedUp.has(t.id)) return 1;
          if (!f || f.tier !== 'main') return 2;
          if (f.division === div) return cfg.capPriority === 'meritHalf' && f.pos <= half ? 0 : 2;
          return 3; // came down from above
        };
        const fp = (t: ClubTeam) => finish.get(t.id)?.pos ?? 99, pts = (t: ClubTeam) => finish.get(t.id)?.pts ?? 0;
        here.sort((a, b) => cat(a) - cat(b) || fp(a) - fp(b) || pts(b) - pts(a) || a.index - b.index);
        if (cfg.capPriority === 'playoff') {
          // Keep-letter order first (incumbent before promoted), then the last kept incumbent and the first blocked
          // promoted team play one match for the place.
          here.sort((a, b) => Number(movedUp.has(a.id)) - Number(movedUp.has(b.id)) || fp(a) - fp(b) || a.index - b.index);
          const inc = here[cap - 1], ch = here[cap];
          if (inc && ch && !movedUp.has(inc.id) && movedUp.has(ch.id)) {
            const si = Math.max(0.05, strength(inc)), sc = Math.max(0.05, strength(ch));
            const gi = poisson(L, expectedGoals(cfg.goalBase[dept], si, sc)), gc = poisson(L, expectedGoals(cfg.goalBase[dept], sc, si));
            const chWins = gc > gi || (gc === gi && rand(L) < 0.5);
            L.counters.capPlayoffs++;
            event(L, 'season', `Club playoff for Division ${div}: ${ch.name} ${gc}-${gi} ${inc.name}${gc === gi ? ' (penalties)' : ''}.`, ch.id);
            if (chWins) { L.counters.capPlayoffUpsets++; here[cap - 1] = ch; here[cap] = inc; }
          }
        }
      }
      const kept = here.slice(0, cap);
      for (const t of here.slice(cap)) {
        t.division = div + 1;
        if (movedUp.has(t.id)) {
          movedUp.delete(t.id); t.stats.promotions--; t.stats.blocked++; L.counters.promotions--; L.counters.blocked++;
          const last = t.history[t.history.length - 1]; if (last) last[6] = (last[6] & ~2) | 8;
          if (finish.get(t.id)?.pos === 1) L.counters.blockedChampions++;
          event(L, 'blocked', `${t.name} finished in a promotion place, but a sibling team already plays in Division ${div}.`, t.id);
        } else {
          const up = kept.find(k => movedUp.has(k.id));
          if (up && finish.get(t.id)?.division === div) {
            L.counters.capSwaps++;
            const log = (L.capLog ??= []);
            if (log.some(([s, i, o]) => i === t.id && o === up.id && L.season - s <= 5)) L.counters.capFlicker++;
            log.push([L.season, up.id, t.id]); if (log.length > 50) log.splice(0, log.length - 50);
            const last = t.history[t.history.length - 1]; if (last) last[6] |= 1024;
          }
          t.stats.relegations++; L.counters.relegations++;
          event(L, 'relegation', `${t.name} moved down to Division ${div + 1}: a stronger sibling team took its place.`, t.id);
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Matchday
// ---------------------------------------------------------------------------
/** Plays one shared matchday for every league. Returns this matchday's club results. */
export function playMatchday(L: LeagueState, snap: ClubSnapshot): MatchLine[] {
  const cfg = L.cfg;
  if (L.matchday === 0 && L.groups.length === 0) startSeason(L, snap);
  else ensureTeams(L, snap);
  L.matchday++;
  const input = new Map(snap.teams.map(t => [teamId(t.dept, t.index), t]));
  const strengthOf = (id: string) => {
    const t = input.get(id);
    if (t?.override !== undefined) return t.override;
    return t ? teamStrength(cfg, t.dept, t.levels, snap.factors) : null;
  };
  const lines: MatchLine[] = [];
  for (const g of L.groups) {
    const pairs = g.schedule[L.round];
    if (!pairs) continue;
    for (const [hi, ai] of pairs) {
      const h = g.slots[hi], a = g.slots[ai];
      const hs = h.teamId ? strengthOf(h.teamId) : h.strength;
      const as = a.teamId ? strengthOf(a.teamId) : a.strength;
      const pause = (s: Slot, st: number | null) => !!s.teamId && st === null && g.dept === 4 && cfg.seniorShortRule === 'pause';
      if (pause(h, hs) || pause(a, as)) {
        // Current engine rule: the senior fixture is not played at all (table stays incomplete).
        for (const s of [h, a]) if (s.teamId) { L.teams[s.teamId].stats.postponed++; L.counters.postponed++;
          lines.push({ teamId: s.teamId, label: s.name, dept: g.dept, division: g.division, opponent: (s === h ? a : h).name, gf: 0, ga: 0, kind: 'postponed', strength: 0, oppStrength: 0, tier: g.tier }); }
        continue;
      }
      let hg: number, ag: number, kind: MatchLine['kind'] = 'league';
      if (hs === null || as === null) {
        // Walkover: the side that cannot field `format` players loses 0-3 (both short: 0-0 double loss counted as 0-3 each way).
        hg = hs === null ? 0 : cfg.forfeitGoals; ag = as === null ? 0 : cfg.forfeitGoals;
        kind = 'forfeit';
        for (const [s, st] of [[h, hs], [a, as]] as const) if (s.teamId && st === null) {
          L.teams[s.teamId].stats.forfeits++; L.counters.forfeits++;
          if (g.tier === 'dev') L.counters.forfeitsDev++; else L.counters.forfeitsMain++;
          if (L.teams[s.teamId].stats.forfeits === 1) event(L, 'forfeit', `${s.name} could not field ${cfg.format[g.dept]} players and lost by walkover.`, s.teamId);
        }
      } else {
        hg = poisson(L, expectedGoals(cfg.goalBase[g.dept], hs * 1.05, as));
        ag = poisson(L, expectedGoals(cfg.goalBase[g.dept], as, hs * 1.05));
        if (h.teamId && a.teamId) { kind = 'derby'; L.counters.derbies++; }
      }
      if (hs === null && as === null) { recordSide(h.row, 0, cfg.forfeitGoals); recordSide(a.row, 0, cfg.forfeitGoals); }
      else { record(h.row, hg, ag); record(a.row, ag, hg); }
      const both = hs === null && as === null, F = cfg.forfeitGoals;
      for (const [s, o, gf, ga, st, os] of [[h, a, both ? 0 : hg, both ? F : ag, hs, as], [a, h, both ? 0 : ag, both ? F : hg, as, hs]] as const) {
        s.form = (s.form + (gf > ga ? 'W' : gf === ga ? 'D' : 'L')).slice(-5);
        if (!s.teamId) continue;
        const team = L.teams[s.teamId];
        clubResult(L, team, gf, ga, o.name);
        if (g.tier === 'dev') L.counters.devMatches++;
        lines.push({ teamId: team.id, label: team.name, dept: g.dept, division: g.division, opponent: o.name, gf, ga, kind, strength: st ?? 0, oppStrength: os ?? 0, tier: g.tier });
      }
    }
  }
  // Teams that are not (yet) registered: a friendly so every new side plays within one matchday.
  if (cfg.friendlies) for (const t of snap.teams) {
    const team = L.teams[teamId(t.dept, t.index)];
    if (team.registered || t.index >= cfg.maxLeagueTeamsPerDept) continue;
    if (t.dept < 4 && t.index >= cfg.mainTeamsPerDept && cfg.devMode === 'idle') continue;
    const st = teamStrength(cfg, t.dept, t.levels, snap.factors);
    if (st === null || (t.dept === 4 && !snap.seniorLeagueOpen)) continue;
    const os = (cfg.friendlyMatch !== null ? st * cfg.friendlyMatch : ladder(cfg, t.dept, cfg.divisions[t.dept])) * (0.85 + rand(L) * 0.3);
    const gf = poisson(L, expectedGoals(cfg.goalBase[t.dept], st, os)), ga = poisson(L, expectedGoals(cfg.goalBase[t.dept], os, st));
    team.stats.friendlies++; L.counters.friendlies++;
    milestone(L, 'first-match');
    lines.push({ teamId: team.id, label: team.name, dept: t.dept, division: 0, opponent: 'Friendly', gf, ga, kind: 'friendly', strength: st, oppStrength: os, tier: 'friendly' });
  }
  L.lastMatchday = lines;
  L.round++;
  if (L.round >= rounds(cfg)) endSeason(L, snap);
  return lines;
}
function recordSide(row: Row, gf: number, ga: number) { record(row, gf, ga); }

function clubResult(L: LeagueState, t: ClubTeam, gf: number, ga: number, opp: string) {
  const s = t.stats;
  s.played++; s.gf += gf; s.ga += ga; L.counters.matches++;
  if (!L.milestones['first-match']) event(L, 'first-match', `${t.name} played the club's first league match.`, t.id);
  milestone(L, 'first-match'); milestone(L, `first-match-${t.dept}`);
  if (gf > 0) milestone(L, 'first-goal');
  if (ga === 0) milestone(L, 'first-clean-sheet');
  if (gf > ga) {
    s.w++; s.streak++; s.unbeaten++;
    if (!L.milestones['first-win']) event(L, 'first-win', `First win: ${t.name} ${gf}-${ga} ${opp}.`, t.id);
    milestone(L, 'first-win');
    if (s.streak >= 3) milestone(L, 'three-wins');
    if (!s.bigWin || gf - ga > s.bigWin[0] - s.bigWin[1]) {
      if (s.bigWin && gf - ga >= 4) event(L, 'record', `Record win for ${t.name}: ${gf}-${ga} vs ${opp}.`, t.id);
      s.bigWin = [gf, ga];
    }
  } else { s.streak = 0; if (gf === ga) { s.d++; s.unbeaten++; } else { s.l++; s.unbeaten = 0; } }
  if (s.streak > s.bestStreak) { s.bestStreak = s.streak; if (s.streak >= 5 && s.streak % 5 === 0) event(L, 'record', `${t.name}: ${s.streak} wins in a row.`, t.id); }
  s.bestUnbeaten = Math.max(s.bestUnbeaten, s.unbeaten);
}

function endSeason(L: LeagueState, snap: ClubSnapshot) {
  const cfg = L.cfg, movedUp = new Set<string>();
  const finish: Finish = new Map();
  for (const g of L.groups) {
    const table = sortSlots(g.slots), n = table.length, D = cfg.divisions[g.dept];
    table.forEach((slot, i) => {
      if (!slot.teamId) return;
      const t = L.teams[slot.teamId], pos = i + 1;
      finish.set(t.id, { pos, division: g.division, tier: g.tier, pts: slot.row.pts });
      let flags = 0;
      t.stats.seasons++;
      if (g.tier === 'dev') L.counters.devTeamSeasons++; else L.counters.mainTeamSeasons++;
      if (pos === 1) { flags |= 1; t.stats.titles++; L.counters.titles++;
        if (g.tier === 'dev') L.counters.titlesDev++; else if (t.index === 0 || t.dept === 4) L.counters.titlesA++; else L.counters.titlesBC++;
        if (g.tier === 'main') milestone(L, 'first-title');
        event(L, 'title', g.division === 0 ? `${t.name} won its Development League group!` : `${t.name} won ${LEAGUE_NAMES[g.dept]} Division ${g.division}${g.index ? ` (group ${g.index + 1})` : ''}!`, t.id); }
      const up = g.division === D ? cfg.promoteBottom : cfg.promote;
      if (g.tier === 'dev') {
        if (pos <= up && g.division > 1) L.counters.noPromotion++;
      } else if (pos <= up && g.division > 1) {
        flags |= 2; t.division = g.division - 1; t.stats.promotions++; L.counters.promotions++; movedUp.add(t.id); milestone(L, 'first-promotion');
        event(L, 'promotion', `${t.name} promoted to Division ${t.division}.`, t.id);
      } else if (pos > n - cfg.relegate && g.division < D) {
        flags |= 4; t.division = g.division + 1; t.stats.relegations++; L.counters.relegations++;
        event(L, 'relegation', `${t.name} relegated to Division ${t.division}.`, t.id);
      }
      if (t.stats.forfeits) flags |= 16;
      t.history.push([L.season, g.division, pos, slot.row.pts, slot.row.gf, slot.row.ga, flags]);
      const lim = g.tier === 'dev' ? cfg.devHistoryLimit : cfg.historyLimit;
      if (t.history.length > lim) t.history.splice(0, t.history.length - lim);
    });
    if (g.dept === 4) {
      const pos = table.findIndex(s => s.teamId) + 1;
      // Engine rule: senior opponents grow unless the club finished in the bottom two.
      if (pos > 0 && pos <= n - 2) L.seniorGrowth = Math.min(cfg.seniorGrowthCap, L.seniorGrowth * (1 + cfg.seniorGrowth));
    }
  }
  resolveDivisionCaps(L, movedUp, finish, snap);
  if (cfg.devSwap !== 'none') devSwap(L, snap, finish);
  relabel(L, finish);
  for (const t of Object.values(L.teams)) if (t.tier === 'main') t.stats.best = Math.min(t.stats.best, t.division);
  event(L, 'season', `Season ${L.season} finished.`);
  L.counters.seasons++;
  L.season++;
  startSeason(L, snap);
}

// ---------------------------------------------------------------------------
// R3b: movement between Development League and the ladder
// ---------------------------------------------------------------------------
/** R3b-2: display letters by standing (ladder by next season's division, then last finishing position; then
 *  Development teams by finishing position). Counts how many teams change letter at a season boundary. */
function relabel(L: LeagueState, finish: Finish) {
  const prev = (L.letters ??= {});
  for (let dept = 0; dept < 4; dept++) {
    const ts = Object.values(L.teams).filter(t => t.dept === dept && t.registered);
    const fp = (t: ClubTeam) => finish.get(t.id)?.pos ?? 99, fd = (t: ClubTeam) => finish.get(t.id)?.division ?? 99;
    ts.sort((a, b) => Number(a.tier === 'dev') - Number(b.tier === 'dev') || (a.tier === 'main' ? a.division - b.division : 0) || fd(a) - fd(b) || fp(a) - fp(b) || a.index - b.index);
    ts.forEach((t, i) => { if (prev[t.id] !== undefined && prev[t.id] !== i) L.counters.letterChanges++; prev[t.id] = i; });
    // Variant: only ladder teams are ordered by standing; Development teams keep creation order after them.
    const ps = (L.lettersStable ??= {});
    ts.sort((a, b) => Number(a.tier === 'dev') - Number(b.tier === 'dev') || (a.tier === 'main' ? a.division - b.division || fd(a) - fd(b) || fp(a) - fp(b) : 0) || a.index - b.index);
    ts.forEach((t, i) => { if (ps[t.id] !== undefined && ps[t.id] !== i) L.counters.letterChangesStable++; ps[t.id] = i; });
  }
}

function devSwap(L: LeagueState, snap: ClubSnapshot, finish: Finish) {
  const cfg = L.cfg;
  const strength = (t: ClubTeam) => {
    const x = snap.teams.find(s => s.dept === t.dept && s.index === t.index);
    return x ? (x.override ?? teamStrength(cfg, t.dept, x.levels, snap.factors) ?? 0) : 0;
  };
  for (let dept = 0; dept < 4; dept++) {
    const D = cfg.divisions[dept];
    const ladder = Object.values(L.teams).filter(t => t.dept === dept && t.registered && t.tier === 'main');
    const devs = Object.values(L.teams).filter(t => t.dept === dept && t.registered && t.tier === 'dev' && t.stats.cooldownUntil <= L.season);
    if (!ladder.length || !devs.length) continue;
    const winners = devs.filter(t => finish.get(t.id)?.tier === 'dev' && finish.get(t.id)?.pos === 1).sort((a, b) => strength(b) - strength(a) || a.index - b.index);
    let inT: ClubTeam | undefined, outT: ClubTeam | undefined;
    if (cfg.devSwap === 'strength') {
      const best = [...devs].sort((a, b) => strength(b) - strength(a) || a.index - b.index)[0];
      const weak = [...ladder].sort((a, b) => strength(a) - strength(b) || b.index - a.index)[0];
      L.counters.swapOpportunities++;
      if (strength(best) > strength(weak) * (1 + cfg.devSwapThreshold)) { inT = best; outT = weak; }
    } else if (cfg.devSwap === 'entry') {
      if (!winners.length) continue;
      const weak = ladder.filter(t => finish.get(t.id)?.tier === 'main' && finish.get(t.id)!.division === D && finish.get(t.id)!.pos >= cfg.teamsPerGroup - 1)
        .sort((a, b) => finish.get(b.id)!.pos - finish.get(a.id)!.pos || strength(a) - strength(b))[0];
      L.counters.swapOpportunities++;
      if (weak) { inT = winners[0]; outT = weak; }
    } else if (cfg.devSwap === 'playoff') {
      if (!winners.length) continue;
      const weak = [...ladder].sort((a, b) => b.division - a.division || strength(a) - strength(b) || b.index - a.index)[0];
      L.counters.swapOpportunities++;
      if (cfg.devSwapBottomOnly && weak.division !== D) continue;
      const c = winners[0], sc = Math.max(0.05, strength(c)), sw = Math.max(0.05, strength(weak));
      L.counters.playoffs++;
      const gc = poisson(L, expectedGoals(cfg.goalBase[dept], sc, sw)), gw = poisson(L, expectedGoals(cfg.goalBase[dept], sw, sc));
      const devWins = gc > gw || (gc === gw && rand(L) < 0.5);
      event(L, 'season', `Playoff: ${c.name} ${gc}-${gw} ${weak.name}${gc === gw ? ' (penalties)' : ''}.`, c.id);
      if (devWins) { L.counters.playoffDevWins++; inT = c; outT = weak; }
    }
    if (!inT || !outT) continue;
    // Swap tiers. The entrant takes the place (keep) or starts at the bottom; the team going down joins the Development League.
    const place = cfg.devSwapPlace === 'keep' ? outT.division : D;
    inT.tier = 'main'; inT.division = place; inT.stats.entries++;
    outT.tier = 'dev'; outT.division = D; outT.stats.exits++; outT.stats.cooldownUntil = L.season + 1 + cfg.devSwapCooldown;
    const hi = inT.history[inT.history.length - 1], ho = outT.history[outT.history.length - 1];
    if (hi) hi[6] |= 256; if (ho) ho[6] |= 512;
    L.counters.swaps++;
    const log = (L.swapLog ??= []);
    if (log.some(([s, i, o]) => i === outT!.id && o === inT!.id && L.season - s <= 5)) L.counters.flicker++;
    log.push([L.season, inT.id, outT.id]);
    if (log.length > 50) log.splice(0, log.length - 50);
    event(L, 'promotion', `${inT.name} takes ${outT.name}'s place in ${LEAGUE_NAMES[dept]} Division ${place}; ${outT.name} moves to the Development League.`, inT.id);
  }
}

// ---------------------------------------------------------------------------
// Helpers for callers / UI
// ---------------------------------------------------------------------------
/** Assign players to teams: the team in the highest division gets the best players (deterministic,
 *  no manual selection, so nothing to manipulate). Returns levels per team index. */
export function allocate(L: LeagueState | null, dept: number, levels: { id: number; level: number }[], teamCount: number, teamSize: number): number[][] {
  // Order: registered main-ladder teams by division, then registered development teams, then unregistered.
  const key = (i: number) => {
    const t = L?.teams[teamId(dept, i)];
    if (!t?.registered) return 10000 + i;
    return t.tier === 'dev' ? 1000 + i : t.division;
  };
  const order = Array.from({ length: teamCount }, (_, i) => i).sort((a, b) => key(a) - key(b) || a - b);
  const sorted = [...levels].sort((a, b) => b.level - a.level || a.id - b.id);
  const out: number[][] = Array.from({ length: teamCount }, () => []);
  let k = 0;
  if (L?.cfg.allocation === 'formatFirst') {
    // Pass 1: every team (in order) gets its starting format; pass 2: bench up to teamSize.
    const f = L.cfg.format[dept];
    for (const idx of order) for (let i = 0; i < f && k < sorted.length; i++) out[idx].push(sorted[k++].level);
    for (const idx of order) while (out[idx].length < teamSize && k < sorted.length) out[idx].push(sorted[k++].level);
  } else {
    for (const idx of order) for (let i = 0; i < teamSize && k < sorted.length; i++) out[idx].push(sorted[k++].level);
  }
  // Overflow (should not happen: engine creates enough teams) goes to the last team.
  while (k < sorted.length) out[order[order.length - 1] ?? 0].push(sorted[k++].level);
  return out;
}
export function table(g: Group) {
  return sortSlots(g.slots).map((s, i) => ({ pos: i + 1, name: s.name, club: !!s.teamId, ...s.row, form: s.form }));
}
export function serializedSize(L: LeagueState) { return JSON.stringify(L).length; }
