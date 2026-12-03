/**
 * PROTOTYPE – proposed save-schema additions for the multi-department league system.
 *
 * Design rules (see 05-data-migration-performance.md):
 *  - Save stays `version: 2`. Everything lives under ONE new top-level key `ls`,
 *    which current builds already keep untouched (save-compat.check.ts section D).
 *  - `g.league` stays the canonical Senior league (unchanged shape, unchanged code,
 *    golden tests unaffected). `ls` mirrors it, never duplicates its table.
 *  - Fictitious opponents, fixtures and opponent-vs-opponent results are regenerated
 *    from `ls.seed` + (dept, div, group, season, round) – never stored.
 *  - The league RNG is a stateless counter hash. It never reads or writes `g.rng`.
 *  - Every list that grows with play time is either an aggregate counter or a
 *    capped ring buffer. Caps are constants below and enforced by the validator.
 *  - Long, rarely-read lists use positional tuples instead of objects (no repeated keys).
 */

export const LS_REV = 1;
export const DEPTS = 5;
/** Owner-fixed match formats: Children 5v5, Youth 8v8, others 11v11 (players needed to field a team). */
export const MIN_PLAYERS = [5, 8, 11, 11, 11] as const;
/** Brief §2 provisional division counts. Senior = existing g.league (config.divisions). */
export const LEAGUE_DIVISIONS = [5, 10, 10, 10, 20] as const;
/** Prototype default teams per youth division (even -> no byes). Senior stays config.teamsPerDivision. */
export const YOUTH_TEAMS_PER_DIV = 8;
export const PROMOTED = 2, RELEGATED = 2;

// Caps (all bounded independent of play time)
export const CAP = {
  // stintsPerPlayer: a stint starts only on a department change (max 5 in practice)
  teamSeasonsPerTeam: 20,   // per-team recent season ring (older seasons -> team totals/bests)
  recentResults: 80,        // club-wide result ring (≈ 2 matchdays at 40 teams)
  form: 5,                  // W/D/L/F string per team
  stintsPerPlayer: 12,
  alumni: 300,              // notable ex-players kept individually
  hallOfFame: 100,
  book: 200,                // club-wide season lines (one per season)
  bestSeasonsPerTeam: 3,
} as const;

/** Result codes in form strings / recent ring. 'F' = lost by forfeit, 'X' = won by walkover. */
export type ResultChar = 'W' | 'D' | 'L' | 'F' | 'X';

/** [w, d, l, gf, ga] – played and points are derived (p = w+d+l, pts = 3w+d). */
export type Row5 = [number, number, number, number, number];

/** Stable team identity. Never deleted, never re-used (dissolved teams keep their history). */
export type ClubTeam = {
  id: number;               // stable, from ls.nextTeamId (starts at 1)
  d: number;                // department 0..4
  s: number;                // slot in g.teams[d] (0 = "A"); letter derived: A,B,..,Z,AA..
  c: number;                // created: calendar season
  cm: number;               // created: global matchday counter (ls.cal.md); -1 = existed before league system
  x?: number;               // dissolved: season (absent = active)
  div: number;              // current division (Senior: mirrored from g.league.division)
  best: number;             // best (lowest) division ever reached
  pend?: 1;                 // joined mid-season: enters its league at next season start
  row: Row5;                // current-season row (Senior: not used – g.league.table is canonical)
  form: string;             // last CAP.form results, newest last, e.g. "WWDLF"
  tot: Row5;                // all-time league totals (forfeits included as 0-3 L / 3-0 W)
  fo: [number, number];     // [forfeits conceded, walkovers received] – excluded from records
  stk: [number, number, number, number]; // [current win streak, current unbeaten, best win streak, best unbeaten]
  ttl: [number, number, number]; // [league titles, promotions, relegations]
  hist: TeamSeason[];       // ring, newest last, CAP.teamSeasonsPerTeam
  top: TeamSeason[];        // best CAP.bestSeasonsPerTeam seasons ever (by div, then pos)
};

/** [season, div, pos, w, d, l, gf, ga, flags]  flags: 1 champion, 2 promoted, 4 relegated, 8 partial/opening season. */
export type TeamSeason = [number, number, number, number, number, number, number, number, number];

/** One youth league division (or parallel group) that currently contains ≥1 club team. */
export type DivState = {
  d: number; div: number; grp: number;
  /** Fixed member order for the season. >0: club team id. <0: fictitious opponent -(index+1), regenerated from seed. */
  m: number[];
  /** Flat rows, 5 numbers per member in `m` order: [w,d,l,gf,ga]*n. */
  r: number[];
  partial?: 1;              // opening season after migration: no promotion/relegation/trophies
};

/** Club-wide recent results ring: [md, teamId, gf, ga, opp, flags]. opp: club team id (>0) or opponent code (<0). flags: 1 forfeit-loss, 2 walkover-win, 4 home. */
export type RecentResult = [number, number, number, number, number, number];

/** Record: [value, teamId, season, round, extra]. Walkovers/forfeits never count. */
export type RecordEntry = [number, number, number, number, number];
export type Records = {
  bigWin: RecordEntry | null;      // value = goal margin, extra = gf*100+ga
  bigLoss: RecordEntry | null;
  winStreak: RecordEntry | null;   // extra = 0
  unbeaten: RecordEntry | null;
  seasonPts: RecordEntry | null;   // most points in a season (normalised: pts*100/games)
  seasonGoals: RecordEntry | null;
  topScorerSeason: RecordEntry | null; // value goals, teamId = player id
  since: number;                   // season from which records are complete (migration season)
};

/** Trophy cabinet, aggregated: [teamId, kind, div, count, firstSeason, lastSeason]. kind: 0 league title, 1 promotion. */
export type Trophy = [number, number, number, number, number, number];

/** Career stint: [dept, teamId, fromSeason, apps, goals]. */
export type Stint = [number, number, number, number, number];
/** Career of a current player. k = department the player was in when tracking began (0 = full path known). */
export type Career = {
  id: number; n: string; na: string; // name + nationality copied, so an ex-player can still be shown after players[] drops him
  j: number;                // season tracking began
  k: number;                // department when tracking began (0 = full Children->Senior path known)
  pk: number;               // peak level seen
  st: Stint[];              // newest last, CAP.stintsPerPlayer (oldest same-department stints merged)
  sg: number;               // goals this season (for the season top-scorer record)
};
/** Ex-player, notable enough to keep: [id, name, nat, joinedSeason, leftSeason, k, peakLevel, pathMask, apps, goals, seniorApps, seniorGoals]. */
export type Alumnus = [number, string, string, number, number, number, number, number, number, number, number, number];
/** Hall of Fame snapshot (frozen): [id, name, nat, inductedSeason, pathMask, apps, goals, seniorApps, seniorGoals, peakLevel, titles]. */
export type HallOfFame = [number, string, string, number, number, number, number, number, number, number, number];

export type LeagueSystem = {
  rev: number;              // additive schema revision inside save version 2
  seed: number;             // uint32 from identityHash('league:' + identitySeed); never g.rng
  /** Youth calendar. md = global matchday counter (monotonic, also used as time stamp). */
  cal: { season: number; round: number; md: number };
  nextTeamId: number;
  teams: ClubTeam[];
  divs: DivState[];
  recent: RecentResult[];
  /** Records per department (index = dept), so every department page has its own record book. */
  rec: Records[];
  cab: Trophy[];
  car: Career[];
  alu: Alumnus[];
  aluAgg: [number, number, number]; // [count, apps, goals] of ex-players not kept individually
  hof: HallOfFame[];
  /** Club-wide season book of EVENTS only: [season, "teamId:div:pos:flags;..."] for titles/promotions/relegations, ring of CAP.book seasons. */
  book: [number, string][];
  /** Last Senior state mirrored from g.league: [report season, report round, last history season].
   *  Anything in g.league newer than this was played by an older build (or before migration) and is mirrored once. */
  sen: [number, number, number];
};

export type GameWithLeague = { ls?: LeagueSystem };
