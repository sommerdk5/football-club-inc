// Save schema of the youth league system (L1). Everything lives under ONE additive
// top-level key `ls` of the existing `version: 2` save; see
// CLAUDE_REVIEW/league-system/09-migrationssikkerhed.md for the versioning rules.
//
//  - `g.league` stays the canonical Senior league (unchanged in L1). `ls` only mirrors
//    Senior history into the permanent archive.
//  - Fictitious opponents, fixtures and opponent-vs-opponent results are regenerated from
//    `ls.seed` + (dept, division, group, season, round); only table rows are stored.
//  - Every list that grows with play time is a capped ring or an aggregate. The caps are
//    in LEAGUE_CONFIG and enforced by validateLeague.
//  - Long, rarely read lists are positional tuples (no repeated keys in the save).

/** Schema revision of `ls` inside save version 2. Bump it (and add a forward migration in
 *  migrate.ts LS_MIGRATIONS) for every change to the shape or meaning of `ls`. */
export const LS_REV = 1;

/** [won, drawn, lost, goals for, goals against]; played and points are derived. */
export type Row5 = [number, number, number, number, number];

/** [season, division, position, w, d, l, gf, ga, flags]. See SEASON_FLAGS. */
export type TeamSeason = [number, number, number, number, number, number, number, number, number];

export const SEASON_FLAGS = {
  champion: 1,
  promoted: 2,
  relegated: 4,
  /** Senior season mirrored from g.league.history, which has no W/D/L. */
  noResults: 16,
  /** Finished in a promotion place, but a sibling club team already plays one division up. */
  blocked: 32,
  /** Moved one division further down because a sibling club team kept the division. */
  movedDown: 64,
} as const;

/** A club team with a stable identity. Never deleted, ids never re-used. */
export type ClubTeam = {
  /** Stable id from ls.nextTeamId (starts at 1). */
  id: number;
  /** Department 0..4 (4 = Senior; Senior plays in g.league, not in ls.divs). */
  d: number;
  /** Team slot in g.teams[d] (0 = "A"). The letter is derived for display. */
  s: number;
  /** Created: youth calendar season. */
  c: number;
  /** Created: global matchday counter (ls.cal.md); -1 = existed before the league system. */
  cm: number;
  /** Dissolved: season (absent = active). */
  x?: number;
  /** Current division (Senior: mirrored from g.league.division). For a team that is not in
   *  ls.divs this is the division it will enter at (the bottom division for new teams). */
  div: number;
  /** Best (lowest) division ever reached. */
  best: number;
  /** RESERVED (R3 Development League, not in rev 1): 1 = development team (plays division-0
   *  groups, no ladder). Rev 1 never writes it and validation rejects it; introducing it is
   *  an ls.rev bump (rev 2, forward migration = no-op), so a rev-1 build freezes such a save
   *  instead of misreading it. */
  t?: 1;
  /** Last CAP results, newest last: W D L, F = lost by walkover, X = won by walkover. */
  form: string;
  /** All-time league totals (walkovers included as 0-3). */
  tot: Row5;
  /** [walkovers conceded, walkovers received]: excluded from records and streaks. */
  fo: [number, number];
  /** [current win streak, current unbeaten run, best win streak, best unbeaten run]. */
  stk: [number, number, number, number];
  /** [league titles, promotions, relegations]. */
  ttl: [number, number, number];
  /** Friendlies before registration: [played, won, drawn, lost]. No table, no reward. */
  fr: [number, number, number, number];
  /** Detailed seasons, ring, newest last (LEAGUE_CONFIG.histSeasons). Older seasons stay in
   *  tot/ttl/top and in the permanent archive. */
  hist: TeamSeason[];
  /** Best seasons ever (by division, then position), LEAGUE_CONFIG.topSeasons. Permanent. */
  top: TeamSeason[];
};

/** One league group that contains exactly one club team ("own teams never meet"). */
export type DivState = {
  d: number;
  div: number;
  /** Parallel group index within (d, div). The bottom division always allows several club
   *  groups; above it up to LEAGUE_CONFIG.maxClubTeamsPerDivision. Every group holds exactly
   *  one club team (own teams never meet). */
  grp: number;
  /** Fixed member order for the season: >0 club team id, <0 fictitious pool club -(index+1). */
  m: number[];
  /** Flat table rows, 5 numbers per member in `m` order: [w, d, l, gf, ga] * n. */
  r: number[];
  /** RESERVED (R3 Development League, rev 2): reference strength of a division-0 group
   *  (opponents = ref x pool factor). Rev 1 groups have div >= 1 and no ref. */
  ref?: number;
};

/** Club-wide recent results ring: [md, teamId, gf, ga, opponent, flags].
 *  opponent: club team id (>0) or pool club -(index+1). flags: RESULT_FLAGS. */
export type RecentResult = [number, number, number, number, number, number];
export const RESULT_FLAGS = { forfeitLoss: 1, walkoverWin: 2, home: 4, friendly: 8 } as const;

/** [value, teamId, season, round, extra]. Walkovers and friendlies never count.
 *  [] = no record yet (the save never stores null: save-compat treats null as a lost NaN). */
export type RecordEntry = [number, number, number, number, number];
export type RecordSlot = RecordEntry | [];
export type Records = {
  /** value = goal margin, extra = gf * 100 + ga. */
  bigWin: RecordSlot;
  bigLoss: RecordSlot;
  winStreak: RecordSlot;
  unbeaten: RecordSlot;
  /** Most points in a season (extra = games). */
  seasonPts: RecordSlot;
  seasonGoals: RecordSlot;
};

/** Permanent trophy line: [teamId, kind, dept, division, count, firstSeason, lastSeason].
 *  kind: 0 league title, 1 promotion. Bounded by teams x kinds x divisions. */
export type Trophy = [number, number, number, number, number, number, number];
export const TROPHY_KIND = { title: 0, promotion: 1 } as const;

/** Best finish ever of a department: [division, position, season, teamId]. */
export type BestFinish = [number, number, number, number];

/** Permanent, compact archive (T4): kept forever, never trimmed. */
export type LeagueArchive = {
  tro: Trophy[];
  /** Index = department (0..4); [] = no finished season yet. */
  best: (BestFinish | [])[];
  /** Completed youth seasons. */
  seasons: number;
};

export type LeagueCalendar = {
  /** Youth league season, starts at 1 when the league system starts. */
  season: number;
  /** Matchdays already played this season (0 .. rounds-1). */
  round: number;
  /** Global, monotonic matchday counter (also used as a time stamp). */
  md: number;
  /** g.activeSeconds at which the next matchday is due while Senior is not playing.
   *  Stored as a deadline, so ls does not change on ordinary 1 s ticks. */
  next: number;
};

export type LeagueState = {
  rev: number;
  /** uint32 from identityHash('league:' + identitySeed). Never g.rng. */
  seed: number;
  /** Fictitious club pool version: number of name blocks this save uses (clubs.ts). */
  pv: number;
  cal: LeagueCalendar;
  nextTeamId: number;
  teams: ClubTeam[];
  divs: DivState[];
  recent: RecentResult[];
  /** Records per youth department (index = dept 0..3). Permanent. */
  rec: Records[];
  arc: LeagueArchive;
  /** Club-level milestones reached: id -> matchday counter. Only ever grows; see milestones.ts. */
  ms: Record<string, number>;
  /** Last g.league.history season mirrored into the archive. */
  sen: number;
};

/** Defective `ls` preserved by the loader before re-initialising (T3). */
export type LeagueQuarantine = {
  /** g.lastSeen when it was quarantined (ms). */
  at: number;
  errors: string[];
  /** The defective value, exactly as it was loaded. */
  ls: unknown;
};

export type LeagueFields = { ls?: LeagueState; lsq?: LeagueQuarantine[] };
