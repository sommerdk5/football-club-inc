# Independent review: round 3, track C2 (History): `claude/r3-history` @ 714df2b (base 86b2565)

Reviewer worktree: `/home/user/fci-rev-c2` (detached at 714df2b). It was removed after the review. Nothing was committed, pushed or merged.

## Verdict: **GREEN-with-fixes**

No blocker found. The hard rules hold. Nothing changes in the engine, match calculation, economy, prices, purchases, ads, save format, history data or earned trophies and badges, and there are no new save fields. With all three flags OFF, every changed code path behaves exactly like the RC. The flags are registered consistently in all four places. The full suite is green.

There are three should-fix items. The most important is S1: under a truncated history, the L2 "Longest stay" row can state an understated record as a plain fact.

## Tests actually run (in `/home/user/fci-rev-c2`)
- `pnpm install --frozen-lockfile --prefer-offline`: exit 0.
- `node scripts/run-checks.mjs --skip-shop`: exit 0. Log: `.../scratchpad/review-c2/full-suite.log`.
  - **Summary: 79 passed, 0 failed, 1 skipped.** The skipped check is `check:capture-office-baseline` (a historical fixture generator, skipped by design).
  - 1 pending save case, not counted as passed: `check:save-roundtrip` A-SAV-22, which awaits TF1.
  - `check:history-r3`: **791 checks passed** (37.8 s). Seed 1 at s200 reports: Div1 seasons 39 (complete false), longest 10, fastest return 1, best 2.
  - Also passed: `typecheck`, `typecheck:checks` (9 allowlisted RC errors), `check:history-hub`, `check:contracts-flags`, `check:production-profile`, `check:tfa-profile`.
- Own probe (`.../scratchpad/review-c2/probe/probe.ts`, bundled with the repo's esbuild against the worktree sources). It reproduces S1 and S2; the output is quoted below.

## Scope / hard rules (verified)
- Diff = 12 files. The only non-history code changed is `game/league/views.ts` (the badge ladders) and flag registration. No changes to engine, sim, save, `league/core|archive|migrate`, shop or ads.
- `views.ts`:
  - OFF uses `BADGE_TIERS`, which are the same literal arrays as before.
  - The `group` field and the Senior ladders exist only when `extended` is on.
  - The check asserts the default cabinet equals the OFF cabinet, and that the hub badges equal the RC ladders.
- `HistoryScreen.tsx` with flags OFF:
  - Trophies renders the old `<Trophies>`.
  - Records gets `game=null`, so `d1=null` and `items` is unchanged.
  - Seasons gets `streaks=null`, so `streakText` returns `detail` unchanged and the a11y string is identical.
  - Only the hook calls are new.
- All new modules are pure. The check verifies that nothing is written (`json(g) === before` on frozen saves).
- Badges pay nothing. The `claim` path is reused unchanged (`MilestoneLine`).
- Badge tiers:
  - Extended ladders only append thresholds above the old top, so the tier count is identical below the old top.
  - `badgeMetal` keys on the absolute tier, so a medal can never look lower after the flip.
  - The Senior ladders count `arc.tro`. That count only grows; pruning merges counts into id 0.
  - Turning `badges.extended` OFF hides the 3 Senior ladders. That is the intended "OFF = RC" behaviour, not a lowered medal.
- Completeness logic of L2:
  - It is conservative for migrated saves. With `cm=-1` it is complete only when the ring still starts at Season 1, and then it really is complete.
  - New-game saves are safe: the Senior team only gets `cm>=0` when it is created after the league system, before any Senior season exists. Senior seasons need `teams[4]>=1`, and owned teams are retained.
  - Quarantine and recreate paths use `migrated=true`, so they are conservative.
  - `LS_REV=1` has no revision migrations that could change `cm`.

## Findings

### S1 (should-fix): "Longest stay" stated as an exact record when the true longest may be cut off by the ring
`game/history/div1.ts:75-76`, `:131`
- **What happens:** with incomplete coverage, `longest` picks the longest run inside the ring. It is marked `atLeast` only if that run itself starts at the ring edge. If a shorter run sits at the edge and is cut off, its real length is unknown and may be far longer. The row still shows the interior run as the record, with no "≥" and no "since".
- **Probe:**
  - Setup: a migrated save, ring 81–200. Division 1 in 81–85 (this stay really began earlier, e.g. Season 1), Division 2 in 86–99, Division 1 in 100–120.
  - Output: `Longest stay | 21 seasons | Season 100–120`.
  - The true longest stay is at least 5 and may be 85, so "21 seasons" is a potentially false all-time claim. The card's footer note softens it, but the row itself is unqualified. Only the first row says "since Season X".
- **Why the tests miss it:** `recount()` in the check reproduces the same semantics, and the synthetic test 1b uses an edge run (10) shorter than any possible real length.
- **Fix:** when `!complete` and any run starts at `oldest`, qualify the row, e.g. sub `Longest since Season X · Season 100–120`. Or show "≥ N" with N the edge run when it is the longer one. Apply the same "since" wording to `d1-return` (see N1). Add a synthetic case with a short edge run and a long interior run.

### S2 (should-fix): Records loses "Highest Senior finish" right after promotion to Division 1
`components/history/HistoryScreen.tsx:135`
- **What happens:** with `history.div1Records` ON and Division 1 reached (`!d1.empty`), the `senior` record is always filtered out. That is meant to avoid a duplicate with the Division 1 card's "Best finish" row. But that row only exists once a Division 1 season has finished.
- **Probe:**
  - Setup: just promoted, `league.best=1`, `arc.best[4]=[2,1,…]`.
  - Division 1 rows: `[d1-seasons, d1-current, d1-first]`, with no `d1-best`.
  - Records still contains `senior`, which the screen then hides. For a whole season the player loses "Highest Senior finish 1st · Div 2" from Records.
- **Fix:** filter `senior` only when `d1.rows.some(r => r.key === 'd1-best')`.

### S3 (should-fix, UI): Trophy tiles truncate season ranges on iPhone SE even at default text size
`components/history/TrophyRoomV2.tsx:27-30`, also `:81`
- **What happens:**
  - At 320 pt the inner card width is about 262 pt. A third-width tile leaves about 74 pt of text width.
  - `h.when` is `numberOfLines={1}` with `minimumFontScale 0.85`. "Seasons 106–240" at 12 pt Inter Medium is about 93 pt, or about 79 pt after shrinking, so it ends in "…". Three-digit seasons are normal in a long idle career.
  - Titles are capped at 2 lines. At Dynamic Type 1.3×, "Promoted to Division 10" needs 3 lines and is cut.
  - The stats value at `:81` uses `adjustsFontSizeToFit` with no `minimumFontScale`. "1st in Division 10" at 22 pt in about 80 pt can shrink below the 12 pt typography floor.
  - The A11y labels are complete, so VoiceOver is not affected.
- **Fix:** let `when` wrap to 2 lines (or use the short form "S106–240" with a full a11y label). Drop `numberOfLines` on titles (A-DS-41: rows grow and wrap freely). Set `minimumFontScale` so 22 pt shrinks no lower than 12 pt (about 0.55), or split "1st" and "Div 10" into two lines.

### N1 (nit): "Fastest return" and "Best finish" wording under truncation
`div1.ts:133-134`
- "Fastest return" has no "since" qualifier when incomplete. A faster return straddling the ring edge is invisible, and only the footer note covers this.
- The "Best finish" sub reads awkwardly: `Best since Season 81 · Season 81`. Suggested: `Season 81 · best since Season 81`.

### N2 (nit): Duplicate "best finish" between Trophy Room V2 and Records
`TrophyRoomV2.tsx:68` against Records:
- The Senior cabinet's stat "Best finish 1st in Division 1" repeats the Records "Highest Senior finish", or the Division 1 card's "Best finish" when L2 is on.
- That is minor duplicated information between Trophy Room and Records, which the brief asks to avoid. Either accept it as the cabinet headline, or drop the stat when `history.div1Records` is on.

### N3 (nit): `badges.extended` also changes the League tab's legacy Trophies view
`app/(tabs)/league.tsx:240` (track A2's file, not modified here)
- `trophyCabinet()` reads the flag itself, so with `history.hub` OFF and `badges.extended` ON the League tab shows 7-star ladders and the 3 Senior ladders, with no Senior/club grouping.
- It is harmless: no tier is lowered, and both TF lists ship `history.hub` ON, which hides that view.
- Either add `requiresFlags: ['history.hub']` to `badges.extended`, or mention it in the track report.

### N4 (nit): Badge tier dots have low contrast
`TrophyRoomV2.tsx:130`
- Empty tier dots are drawn with `unavailableEdge #B3B7A8` on `goldSoft #FFF0BF`, which is 1.8:1, below 3:1 for graphics.
- The text "Level N of M" and the a11y label carry the information, so this is cosmetic.
- Fix: use `mutedForeground` for the outline.
- Other contrasts computed:
  - navy300 on navySoft: 5.8.
  - accent on secondary: 9.7.
  - mutedFg on muted: 4.8.
  - Metal fills on dark: ≥ 5.
  - Metal edges on navySoft are only 2.6–2.8, but the fill carries the shape.
- The app is light-only (no `dark` palette), so there is no separate dark-mode risk.

### N5 (nit): The flag kill-switch is read without subscribing
`views.ts:1093`
- `badgesExtendedOn()` calls `isFeatureEnabled` directly, not through `useFeatureFlag`. A server kill of `badges.extended` therefore only shows on the next game-state render. History uses `sameIgnoringTick`, so this can be delayed while idle.
- It is display only, so acceptable. Optionally pass `useFeatureFlag('badges.extended')` from the screen into `trophyCabinet(g, { extendedBadges })`.

### N6 (nit, test quality): `history-r3.check.ts`
Strengths:
- Independent recounts over real engine careers (s1–s200, ring truncated at 200).
- RC 1.2.0 and TF-A shaped saves.
- Purity checks on frozen saves.
- Monotonic tiers across a career and across the flag flip.
- "Every trophy shown exactly once" via count sums and unique keys.

Weaknesses:
- `recount()` mirrors the implementation's longest-stay semantics, so it cannot catch S1.
- The UI gating at 4b is regex-on-source, which is brittle.
- No check covers the Records `senior` filter (S2).
- Line 217 has a no-op expression `(BADGE_TIERS_EXTENDED.titles.length > 0) && …`.
- The 791 count is real: I ran it and the check printed it.

## Flag registration (consistent)
- `history.trophyRoomV2`, `history.div1Records`, `badges.extended` appear in all four required places:
  - appended last in `flagRegistry.ts`;
  - in `flagBuildPolicy.js` KNOWN_FLAGS, plus FLAG_DEPENDENCIES for the two `history.*` flags on `history.hub`, matching the registry;
  - in the WP04 table, with columns matching the registry;
  - appended last in both `tf-a` and `production` in `eas.json`, with `history.hub` present in both lists.
- Each flag has a real consumer: `useFeatureFlag` ×2 in `HistoryScreen.tsx`, and `isFeatureEnabled` in `views.ts`.
- `contracts-flags`, `tfa-profile` and `production-profile` pass.
- Metadata note (not a defect): the registry uses the WP14/A-HIS-10..31 IDs, to be reconciled to R3-C2/R3-F6/L2/L4 at integration.

## Other checks (no finding)
- **Each trophy once:**
  - Every non-devGroup `arc.tro` line is merged by kind:dept:div into exactly one tile, either Senior or one youth group.
  - The totals equal the existing cabinet's totals, and the check asserts it.
  - The Season Archive adds only a streak suffix and repeats no trophy.
- **VoiceOver:**
  - All SVGs set `accessibilityElementsHidden` / `importantForAccessibility="no-hide-descendants"`.
  - Every tile, stat, badge and Division 1 row is `accessible` with a full label.
  - The Fold rows are buttons with `expanded` state and a hint.
- **Reduce Motion:** no animation or LayoutAnimation is used.
- **Touch targets:** Fold and the "Division 1 records" link are at least 44 pt.
