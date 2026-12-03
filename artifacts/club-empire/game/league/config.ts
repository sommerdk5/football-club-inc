// Every youth-league tunable lives in this ONE object. It is code, not save data: changing a
// value takes effect for every save on the next build (validation/repair clamps stored
// divisions to the current ranges).
//
// Status legend (owner decisions of 3 December 2026, see 08-beslutningsstatus.md):
//   [APPROVED]     owner-approved rule
//   [PROVISIONAL]  configurable starting value, NOT final; expect tuning
//   [TECH]         technical limit (save size / performance), not a gameplay decision
//
// Index convention for per-department arrays: 0 Children, 1 Youth, 2 Talent, 3 Academy.
// Senior (4) is the existing g.league and is unchanged in L1 (G1, G11).

export const YOUTH_DEPTS = 4;

export const LEAGUE_CONFIG = {
  // --- Structure -------------------------------------------------------------------------
  /** [APPROVED] Players needed to field a side: Children 5v5, Youth 8v8, Talent/Academy 11v11 (owner addendum). */
  format: [5, 8, 11, 11],
  /** [APPROVED as starting point, G2] Divisions per youth league (Division 1 = top). */
  divisions: [5, 10, 10, 10],
  /** [APPROVED, G3] Teams per group: double round robin = 2 * (6 - 1) = 10 matchdays = 50 active minutes. */
  teamsPerGroup: 6,
  /** [APPROVED, G4] Promoted / relegated per group; the bottom division promotes two. */
  promote: 1,
  relegate: 1,
  promoteFromBottom: 2,
  /** [APPROVED invariant] Own teams never meet: every group holds exactly ONE club team, so
   *  several own teams in one division play in parallel groups.
   *  [APPROVED A2, `par3devt1`] Own ladder teams allowed per division: Infinity = parallel
   *  groups, nobody is ever blocked (R3 `par3dev`); 1 = reserve rule. The bottom division and
   *  the Development League are always unlimited. */
  maxClubTeamsPerDivision: Infinity,
  /** [APPROVED A2] Own teams allowed in Division 1 (a unique champion per department). The
   *  sporting outcome decides who holds the place (a relegated A makes room for a promoted B;
   *  a B that wins Division 2 while A stays up is "blocked", recorded as a season event with
   *  the reason). Letters follow the standing at every season start. */
  maxClubTeamsTopDivision: 1,
  /** [APPROVED, G8] Walkover score when a registered team cannot field `format` players. */
  forfeitGoals: 3,
  /** [APPROVED, G7] Unregistered teams that can field a side play a friendly each matchday. */
  friendlies: true,
  /** [APPROVED, T2 + G7 interpretation] The league start (new club or first load of an old
   *  save) is season 1's start: teams that can field their format register at once in the
   *  bottom division. false = every existing team plays friendlies until season 2. */
  registerAtLeagueStart: true,
  /** [APPROVED A1/owner] LADDER teams per department (A-C; letters follow the standing).
   *  NOT a cap on teams: every further team plays the Development League (owner: "alle
   *  klubbens hold skal spille fodbold ... ingen kunstigt loft"). */
  maxLeagueTeamsPerDept: 3,
  /** [APPROVED] Development League for teams beyond the ladder teams: each its own 6-team
   *  group per season, opponents matched to the team's strength at season start (DivState.ref),
   *  no promotion/relegation, no trophies/records/money/ads; results, history and group wins.
   *  false (simulation only) = those teams play friendlies. */
  developmentLeague: true,
  /** [APPROVED A3, R3 recommendation] Development opponents' median strength = devMatch x the
   *  team's strength at season start (group wins ~0.12 per team-season, measured). */
  devMatch: 1.0,
  /** [PROVISIONAL, owner study] Season-start ladder re-ordering. 'off' = tiers by slot
   *  (A-C ladder, D+ Development). 'strongest' = tiers persist, and a Development team whose
   *  strength at season start beats the weakest ladder team's by more than ladderSwapMargin
   *  takes that team's ladder place and division (one swap per department and season); the
   *  ladder team moves to the Development League. Switching it on or off needs no save change. */
  ladderSwap: 'off' as 'off' | 'strongest',
  /** [PROVISIONAL] Relative strength margin for ladderSwap (0.1 = 10 % stronger). */
  ladderSwapMargin: 0.1,
  /** [APPROVED A4] Player allocation. 'best-first': each team in league order gets up to
   *  teamSize best players before the next team. 'format-first': every team first gets its
   *  `format` (best first), then benches fill in the same order (R3: removed all Development
   *  walkovers; new slots field a side after ~4 instead of ~58 min). */
  allocation: 'format-first' as 'best-first' | 'format-first',
  /** [APPROVED A6] Friendly opponents (named pool clubs). null = prototype rule: bottom
   *  division ladder strength (90-97 % wins). A number = that multiple of the team's own
   *  strength (R3: 0.8 gives 52-56 % wins, 4-11 % big wins). */
  friendlyStrength: 0.8 as number | null,

  // --- Strength (G6, G10) ------------------------------------------------------------------
  /** [APPROVED A10 as starting point, stays configurable; more simulation pending] Median opponent strength in the bottom / top division ("tuned" ladder). */
  juniorBottom: [1.0, 1.0, 1.0, 1.0],
  juniorTop: [3.6, 4.8, 6.0, 7.2],
  /** [PROVISIONAL] Rating span per department: a player at the department entry level rates 1,
   *  at the promotion cap `span`. With DEFAULT_CONFIG.promotion this is level - entry + 1. */
  ratingSpan: [3, 4, 5, 6],
  /** [PROVISIONAL, G10] Coach bonus: +coachPerSlack per unit of coaching capacity above need, cap +15 %. */
  coachPerSlack: 0.2,
  coachCap: 0.15,
  /** [PROVISIONAL, G10] Facility bonus (pitch, clubhouse, kit), cap +15 %. Max total x1.3225. */
  pitchPerLevel: 0.02,
  clubhousePerLevel: 0.01,
  equipmentPerSlack: 0.1,
  facilityCap: 0.15,
  /** [PROVISIONAL] Goals per match base (smaller formats score more), home advantage, opponent spread. */
  goalBase: [1.7, 1.55, 1.4, 1.4],
  homeAdvantage: 1.05,
  opponentSpread: 0.25,

  // --- One-time milestones (Ø1 protection, R3 §10) --------------------------------------------
  /** [APPROVED mechanism] Club-level one-time flags in the EXISTING g.claimed (never in `ls`,
   *  never per team/slot/season), set in the same state transition as the cash. A league that
   *  started on an existing save (pre-league teams, cm = -1) gets them as badges without cash.
   *  [PROVISIONAL amounts, Ø1: $60 total]. `when` = the ls.ms milestone that triggers it. */
  milestones: [
    { key: 'ls.kickoff', when: 'first-match', reward: 5 },
    { key: 'ls.youth-win', when: 'first-win', reward: 10 },
    { key: 'ls.two-leagues', when: 'two-leagues', reward: 20 },
    { key: 'ls.first-trophy', when: 'first-title', reward: 25 },
    { key: 'ls.four-leagues', when: 'four-leagues', reward: 0 },
  ] as { key: string; when: string; reward: number }[],
  /** [PROVISIONAL] Pay/flag milestones in advance(). OFF in L1-a: writing g.claimed or cash
   *  would move the golden economy numbers; L1-c switches it on together with the UI. */
  milestonePayouts: false,

  // --- Storage caps (T4) ----------------------------------------------------------------------
  /** [TECH, T4] Detailed seasons kept per team; older seasons live on in totals, top seasons,
   *  trophies, records and best finishes, which are permanent. */
  histSeasons: 40,
  /** [TECH, R3] Development seasons kept in a team's detailed history (inside histSeasons). */
  devHistSeasons: 10,
  /** [TECH] Development summaries kept in ls.dsm (one per department and matchday). */
  devSummaries: 40,
  /** [TECH, 05] Former players kept by name (best contribution first); the rest are counted. */
  alumniKeep: 300,
  /** [TECH] Top Scorer of the Season lines kept (4 youth + Senior per season). */
  topScorerSeasons: 200,
  /** [TECH] Season events kept (blocked promotions, tier changes, letters). */
  seasonEvents: 120,
  /** [TECH] Stints kept per career (departments only go up, so 5 is the natural maximum). */
  maxStints: 8,
  /** [TECH] Best seasons kept per team (permanent). */
  topSeasons: 3,
  /** [TECH] Club-wide recent results ring. */
  recentResults: 80,
  /** [TECH] Form string length. */
  form: 5,
  /** [TECH] Dissolved teams that keep their own history entry; older ones are folded into
   *  "former teams" (trophy counts kept). Bounds the save against team churn (T4). */
  dissolvedKeep: 24,
  /** [TECH] Quarantined defective `ls` copies kept inside the save (T3). */
  quarantineKeep: 1,
  /** [TECH] Upper bound on matchdays played in one advance() call (catch-up safety; the rest is skipped, never queued). */
  maxMatchdaysPerAdvance: 2_000,
};

export type LeagueConfig = typeof LEAGUE_CONFIG;

export const rounds = (cfg: LeagueConfig) => 2 * (cfg.teamsPerGroup - 1);
export const bottomDivision = (cfg: LeagueConfig, d: number) => cfg.divisions[d];
/** Own teams allowed in division `div` of department d (0 = Development: unlimited). */
export function divisionCap(cfg: LeagueConfig, d: number, div: number): number {
  if (div < 1 || div >= cfg.divisions[d]) return Infinity;
  return div === 1 ? Math.min(cfg.maxClubTeamsTopDivision, cfg.maxClubTeamsPerDivision) : cfg.maxClubTeamsPerDivision;
}
export const LEAGUE_NAMES = ['Local League', 'Youth League', 'Talent League', 'Academy League', 'Professional League'] as const;
