// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/league/types.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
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
  /** Development League: won its matched group (no trophy, no promotion). */
  devGroupWin: 128,
  /** Won the Ladder Playoff: plays in the ladder next season (set on the Development season). */
  enteredLadder: 256,
  /** Lost the Ladder Playoff: plays the Development League next season (set on the ladder season). */
  droppedToDevelopment: 512,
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
   *  ls.divs this is the division it will enter at (the bottom division for new teams).
   *  0 = Development League (exactly when t === 1). */
  div: number;
  /** Best (lowest) division ever reached. */
  best: number;
  /** Tier, stored so a config change never moves a team mid-season. Absent = LADDER team
   *  (A-C by default: the normal divisions). 1 = DEVELOPMENT team (D, E, ...: plays the
   *  Development League, division 0). Assigned at creation and at every season start
   *  (tiers.ts). Youth only; Senior never has it. */
  t?: 1;
  /** Development League group wins (permanent aggregate; absent = 0). */
  dw?: number;
  /** Ladder Playoff cooldown: the last season in which this team may NOT challenge (it lost
   *  its ladder place in a playoff). Absent = no cooldown. */
  cd?: number;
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
  /** Parallel group index within (d, div). The bottom division and the Development League
   *  (div 0) allow any number of club groups; other divisions up to divisionCap() (config).
   *  Every group holds exactly one club team (own teams never meet). */
  grp: number;
  /** Fixed member order for the season: >0 club team id, <0 fictitious pool club -(index+1). */
  m: number[];
  /** Flat table rows, 5 numbers per member in `m` order: [w, d, l, gf, ga] * n. */
  r: number[];
  /** Development League groups only (div 0): the club team's strength at season start
   *  x 1000, rounded (integer >= 1). Opponents are generated from it (ref / 1000 x devMatch x
   *  pool factor), because player levels change and the strength cannot be recomputed later.
   *  Absent on ladder groups. */
  ref?: number;
};

/** Club-wide recent results ring of LADDER teams (league matches and friendlies; Development
 *  results are summarised in ls.dsm): [md, teamId, gf, ga, opponent, flags].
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
  /** Most league goals by one PLAYER in a season (ladder matches): [goals, PLAYER id, season,
   *  0, apps]. Optional (absent = []); the name is in ls.car / ls.alu / ls.tsc. */
  scorer?: RecordSlot;
};

/** Permanent trophy line: [teamId, kind, dept, division, count, firstSeason, lastSeason].
 *  kind: 0 league title, 1 promotion. Bounded by teams x kinds x divisions. */
export type Trophy = [number, number, number, number, number, number, number];
/** devGroup: Development League group win (counted in the archive, never a cabinet trophy). */
export const TROPHY_KIND = { title: 0, promotion: 1, devGroup: 2 } as const;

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
  /** Development League results, one summary per department and matchday (they are NOT in
   *  `recent`, so a big club cannot flush the ladder results out of the ring):
   *  [md, dept, won, drawn, lost, walkovers conceded]. Ring of devSummaries. Optional:
   *  absent = []. */
  dsm?: DevSummary[];
  /** Careers of the current players (C1/C4). Optional: absent = created at the next matchday
   *  with o = 1 for everyone (nothing invented). */
  car?: Career[];
  /** Former players (ring, `alumniKeep`). */
  alu?: Alumnus[];
  /** Former players not kept in `alu`: [count, apps, goals]. */
  alg?: [number, number, number];
  /** Top Scorer of the Season per department (ring, `topScorerSeasons`). */
  tsc?: TopScorer[];
  /** Season events: blocked promotions, moves, withdrawals, tier changes, letters (ring). */
  sev?: SeasonEvent[];
  /** Ladder Playoff results (ring, `playoffs`). Optional: absent = []. */
  po?: PlayoffResult[];
  /** Development League results with their score (ring, `devResults`; same tuple as
   *  `recent`, opponent = pool club). Optional: absent = []. */
  dr?: RecentResult[];
};

/** Ladder Playoff (season end, one neutral match): [season, dept, challenger id (Development
 *  group winner), holder id (lowest-placed ladder team), challenger goals, holder goals,
 *  how (PLAYOFF_HOW), winner id]. */
export type PlayoffResult = [number, number, number, number, number, number, number, number];
/** How a Ladder Playoff was decided (PlayoffResult[6]):
 *  played = in normal time; penalties = a draw decided on penalties (50 %);
 *  walkover = one side could not field its format: the other side wins (score 3-0 / 0-3,
 *  not a played match); noShow = NEITHER side could field its format: nothing is played, no
 *  coin toss, the holder simply keeps its ladder place (score stored 0-0, never shown as a
 *  result). Values 0/1 are the original encoding (older saves read the same). */
export const PLAYOFF_HOW = { played: 0, penalties: 1, walkover: 2, noShow: 3 } as const;

/** [md, dept, won, drawn, lost, walkovers conceded, goals for, goals against]. Older entries
 *  have only the first 6 numbers (no goals). */
export type DevSummary = [number, number, number, number, number, number] | [number, number, number, number, number, number, number, number];

/** One department spell of a player: [dept, teamId (first league team in the department,
 *  0 = none yet), from youth season, league apps, league goals]. A new stint starts only on a
 *  department change (moving between A and B is not a transfer). Senior apps/goals count
 *  the Senior league matches (attributed with the league RNG from the match score). */
export type Stint = [number, number, number, number, number];

/** Career of a CURRENT player (one per player in g.players, reconciled on matchdays). The
 *  name and nationality are copied because sold or retired players leave g.players. */
export type Career = {
  /** Player id (g.players[].id; never re-used). */
  id: number;
  n: string;
  na: string;
  /** Department the league first saw the player in (0 = Children: homegrown when !o). */
  k: number;
  /** 1 = the player existed before the league tracked careers: the path before `k` is
   *  unknown ("Tracked from Talent"). Nothing is invented. */
  o?: 1;
  /** Highest level seen. */
  pk: number;
  st: Stint[];
  /** Current-season counters of the current department, LADDER league matches only (Senior:
   *  Senior league matches): [season key, apps, goals]. Season key = youth season, or the
   *  Senior season for department 4. Used for Top Scorer of the Season. */
  cs: [number, number, number];
};

/** A former player kept for history (ring, best `alumniKeep` by contribution):
 *  [id, name, nationality, from season, to season, k, peak level, path mask (bit per
 *  department), apps, goals, senior apps, senior goals, o (1 = path before k unknown)]. */
export type Alumnus = [number, string, string, number, number, number, number, number, number, number, number, number, number];

/** Top Scorer of the Season (C4), one per department and season:
 *  [season, dept, player id, goals, apps, team id, player name]. Department 4 = Senior with
 *  the Senior season number. */
export type TopScorer = [number, number, number, number, number, number, string];

/** Season-start/end events the UI must show honestly: [season, kind, team id, dept, a, b].
 *  kind (SEASON_EVENT): blocked: a = division earned, b = own team holding the place;
 *  movedDown: a = new division, b = own team that kept the division; withdrew: team could
 *  not field its format (a = division it left, 0 = Development); toLadder / toDevelopment:
 *  a = division entered (0 = Development), b = team it swapped with (0 = none);
 *  relabel: letters follow the standing, a = old slot, b = new slot;
 *  playoff: team id = challenger, a = 1 challenger won / 0 holder won / 2 not played
 *  (neither side could field its format; the holder kept its place), b = holder id (the
 *  score is in ls.po). */
export type SeasonEvent = [number, number, number, number, number, number];
export const SEASON_EVENT = { blocked: 1, movedDown: 2, withdrew: 3, toLadder: 4, toDevelopment: 5, relabel: 6, playoff: 7 } as const;

/** Defective `ls` preserved by the loader before re-initialising (T3). */
export type LeagueQuarantine = {
  /** g.lastSeen when it was quarantined (ms). */
  at: number;
  errors: string[];
  /** The defective value, exactly as it was loaded. */
  ls: unknown;
};

export type LeagueFields = { ls?: LeagueState; lsq?: LeagueQuarantine[] };
