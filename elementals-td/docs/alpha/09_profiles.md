# Track 9 – Profiles & progression (alpha report)

Status 10 Dec 2026: written and lint-checked. **Not run in Studio or live.** No Luau runtime was available, so the specs are reasoned through by hand, not executed.

Priority was stability. I audited the permanent storage first. After that I added only two things:
- a backwards-compatible schema v3 with match history and lifetime stats
- XP maths behind a flag that is off by default

## 1. What changed (files)

| File | Change |
|---|---|
| `src/shared/Logic/Progression.luau` (new, `--!strict`) | Pure profile logic, moved out of ProfileService so it can be spec-tested. It holds the schema template, migrations v0→v3, `sanitize` (repairs corrupt values), `isNewer`, `applyResult` (idempotent), match history, lifetime stats, `summary` (the client view) and the XP/level maths (`FLAGS.xp = false`). |
| `src/server/Services/ProfileService.luau` | Now uses Progression for the schema, migrations and result application. The v2 rules are unchanged. Inbox merges pass the entry's own timestamp. New `getSummary(userId)`. New inert `sendSummary` that pushes `ProfileSummary` only once that remote exists in `Remotes` (request R1). `Profile.loaded` stops the summary from being sent for fallback defaults. Locking, saves, the inbox, BindToClose, retries and DataEnv handling are **untouched**. |
| `src/shared/Logic/Rating.luau` | Adds `Rating.isRatedMatch(results)`, a defensive guard for the post-alpha rating hook. It returns true only for ranked results with no bot entry and at least 2 placed players. The existing maths is unchanged. |
| `tests/specs/Progression.spec.luau` (new) | 27 cases: schema/migration/sanitising, exactly-once results, ranked vs unranked buckets, AI-farming guard, survival, aborted results, garbage input, history order and bounds, the summary, XP maths with the flag off and on, and Rating guards. |
| `docs/alpha/09_profiles.md` | This report. |

## 2. New features

### Schema v3
The migration is additive. Every v2 value is kept, and unknown fields survive.
- **`history`**: the last 20 matches, newest first, ordered by time. That means a late inbox merge lands in the right place.
- Each history entry is `{ id, t, mode, ranked, placement?, players?, waves, kills, sent, aborted?, reason? }`. That is about 150 bytes, with strings bounded (id 64, mode 12, reason 16).
- **Lifetime stats**: `stats.wavesSurvived` (sum), `mostWaves`, `aborted`, `firstPlayed` and `lastPlayed`. These are added to the existing `matchesPlayed`, `kills`, `monstersSent`, `favouriteElement`, `survivalBestWave`, the ranked trio and `unranked`.

### Corrupt-data repair on every load
- Every number under `stats` is made a finite, non-negative whole number.
- `lastMatchIds` keeps strings only and is capped at 64.
- `history` keeps tables only and is capped at 20.
- Volumes are clamped to 0..1, and NaN is replaced with the default.

### Defensive result rules
These don't change any rule. They only enforce what MatchService already sends.
- An aborted result never counts a placement or a win.
- A placement below 1 or NaN is ignored.
- Kills and sends must be ≥ 0.

### `ProfileService.getSummary(userId)` and `Progression.summary`
- The client view is `{ version, stats, history }`, plus `xp`/`level` only when the flag is on.
- It contains no lock, no id ring and no settings.
- It is pushed on load, after a direct result and after an inbox merge, but **only after R1 is done**.

### XP and levels: maths only, `Progression.FLAGS.xp = false`
- With the flag off, nothing is stored and nothing is sent.
- See §7 for the design.

## 3. Storage audit (what was checked, and findings)

| Area | Finding |
|---|---|
| UpdateAsync + session lock | OK. The lock sits in the record (`jobId`, `time`) and goes stale after 30 min. Saves never overwrite another server's lock. Saves are serialised per profile, and the releasing save is final. The transform resets its outputs, so it is safe to re-run. |
| Inbox `ETD_Inbox_<env>` | OK. `matchId` is the idempotency key. The order is apply → save → remove only the merged ids. The ring (64) is larger than the inbox (32); this is now an `assert` at startup. Results applied directly but not yet saved are re-queued on a lost lock or a failed final save. |
| DataEnv | OK. A live server without a valid DataEnv uses memory only and saves nothing. Studio falls back to `dev`. `default.project.json` sets `test`; prod must set `prod` (SETUP.md). |
| Schema / migrations | OK. A record from a newer schema loads read-only and is never written back, and its results go to the inbox. v3 adds a no-op migration `[2]`, and `reconcile` fills the new fields. |
| Retries / budgets | OK. `Util.retry` uses backoff 1-2-4-8-16 s. Per player: about 1 inbox `GetAsync` a minute, plus 1 `UpdateAsync` autosave every 2 min, plus 1 per result. That is well inside the 60 + 10/player per-minute budgets. Re-check if lobby servers grow past about 50. |
| BindToClose | OK. Close hooks run first, so MatchService records aborted matches. Then come the releasing saves, waiting for profiles that are still loading, and flushing the inbox retries. The deadline is 25 s. Worst case per save is about 15 s of backoff, which fits. |
| Data size | v3 record ≲ 8 KB (history ≈ 3.4 KB, id ring ≈ 2.6 KB) against the 4 MB limit. The inbox is ≤ 32 entries of about 300 B. |
| Corruption | **Improved.** Before, a NaN or negative stat (from a hand edit or a future bug) would poison every later sum, and a malformed list was kept as is. Both are now repaired on load (§2). A non-table record is still replaced by defaults, as before. |
| Exactly-once | OK. MatchService `ctx.recorded` gives one call per human per match. ProfileService `lastMatchIds` makes the profile write idempotent, and the inbox skips duplicate ids. Pending results during a load are applied after it, or go to the inbox if the profile is read-only. |
| Ranked only all-human | OK. `Match.isRankedLineup` requires ≥ 2 humans and 0 bots. No-shows are never ranked. Only `ranked == true` touches `rankedMatches`, `wins` and `bestPlacement`. A spec checks that 50 AI wins leave the ranked stats at 0. |
| AI not farmable | Ranked stats and future rating can't be farmed with AI. Lifetime totals (kills, sends, matches) can be farmed, but they carry no reward. XP has the anti-farming design in §7. |

### Known limits (not changed; the owner decides)
1. **Ranked win from an instant forfeit.** Two accounts in a ranked box, one leaves at once, and the other gets a ranked win. Existing rule: the leaver is placed last. Proposal P1.
2. **Aborted ranked match counts `rankedMatches`, but no win and no placement.** Kept as documented in MULTIPLAYER §3. The future rating must skip players with no placement; `Rating.isRatedMatch` plus the caller's filter does this.
3. **After a server crash (no BindToClose), the stale lock blocks the profile for up to 30 min.**
   - That session is read-only and its results are safe in the inbox.
   - Settings changed in that session are lost.
   - Proposal P3 (background re-acquire) is for after the alpha.
4. **Mixed-version rollout.**
   - Old v2 servers load v3 records read-only, and their results go to the inbox, where v3 servers merge them. This is safe.
   - Recommendation: publish to prod with "Migrate to latest update" or by shutting down servers.

## 4. Verified, and how
- `python3 tools/lint/luau_blocks.py`: 68 files, 0 problems.
- Every case in `Progression.spec.luau` was traced by hand against the code. The expected numbers were computed by hand: XP 100/40/160/10/40/20/4/40, level boundaries 100/300, Rating 3-way +24/0/−24.
- Strict-mode care in Progression:
  - `local out: any` where fields are added.
  - Typed indexer for `BOT_FACTOR`.
  - The forward-declared `applyXp` local.
- ProfileService: `sendSummary` and `getSummary` are defined before their first use (an upvalue-order check).
- `gen_golden.py` was not run. Progression and Rating are not inputs to the golden files (grep of `tools/balance`), and running it would rewrite golden files that other tracks may be changing.

## 5. Needs Studio / live
1. **Run the test place.**
   - Expect all specs to pass, including 27 new ones.
   - Any strict-mode type complaint in `Progression.luau` should show up in Script Analysis.
2. **Studio with API access:**
   - Play solo vs AI and check that history gets 1 entry, `unranked` +1 and `wins` unchanged.
   - Rejoin and check that it persists.
   - Check in the DataStore editor that `version = 3`.
3. **Migration on real v2 data in the `test` store:** load an existing tester profile and check that the old numbers are kept and `history = {}`.
4. **Live test place, 2 accounts:**
   - Ranked match: winner `wins` +1, both `rankedMatches` +1.
   - Disconnect one player mid-match: the result goes through the inbox and is merged in the lobby within 60 s, exactly once.
5. **BindToClose:** shut down a server mid-match and check for an `aborted` history entry.

## 6. Risks
- **Low.** The result-application code moved files. The logic is the same as v2, plus defensive guards (aborted means no placement; placement must be ≥ 1). A regression there would affect stats, never locking or saving. The specs cover every branch.
- **Low.** `require` of `Shared.Logic.Progression` and `Shared.Net.Remotes` from ProfileService uses `WaitForChild`. Both live in ReplicatedStorage via Rojo.
- **Medium (rollout only).** Once v3 has written a record, an older server treats it as read-only. That is safe by design, but a prod rollback to the v2 build would show read-only profiles, with results queued in the inbox until v3 is back. **Don't roll prod back after v3 has run on prod data.**

## 7. Post-alpha design: XP, levels, leaderboards, achievements (anti-farming per MULTIPLAYER §5)

### XP
The maths already exists in `Progression.xpFor` / `applyXp`, behind the flag.
- **No XP** for aborted matches or under 5 waves survived (§5.2).
- **Base:** 4 XP per wave survived, capped at 40 waves (160).
- **Ranked:** base plus a placement bonus of `60 × (n − placement)/(n − 1)` (needs `info.players`, R2). Ranked XP is not capped.
- **Unranked:** base × the strongest bot's factor:

  | Bot | Factor |
  |---|---|
  | Beginner | 0.25 |
  | Easy | 0.4 |
  | Normal | 0.6 |
  | Hard | 0.8 |
  | Expert | 0.9 |
  | Legendary | 1.0 |

  - Survival uses 0.5.
  - If the bot is unknown, the factor is Beginner's, so missing data never inflates XP.
  - Daily diminishing returns per UTC day: 100 % for the first 5 matches, 50 % for the next 5, then 10 % (§5.3).
- **Mixed boxes** (humans + AI) use the unranked rules (§5.6).
- **Levels:** going from level L to L+1 costs 100 × L. The total for level L is 50·L·(L−1), so level 10 needs 4 500 XP.
- **Storage:** `data.progress = { xp, day, today }`, applied in the same idempotent `applyResult`, so it is exactly once.
- **To ship:**
  - The owner signs off §5.
  - R2 fields land.
  - Turn on `FLAGS.xp`.
  - Track 4 adds the level display.
  - This is a schema v4 migration (reconcile `progress`).

### Rating
- `Rating.compute` is already reviewed.
- Hook it at result time only when `Rating.isRatedMatch(results)` is true.
- Store `rating` and `ratedMatches` in the profile.
- `repeatFactor` comes from history: add the sorted opponent-id key to history entries (R2 `opponents`).
- Ranked minimum-length rule (P1) applies before rating.

### Leaderboards
- One `OrderedDataStore` per board, `ETD_LB_<board>_<env>`. Boards: rating (season), ranked wins, survival best wave.
- Write **only** from the server that holds the profile lock, right after a successful profile save, and only for the changed board. That is at most 1 `SetAsync` per ranked result.
- Read in the lobby with `GetSortedAsync` (top 50), cached for 60 s per server.
- No AI-derived values (survival is solo by nature and is the only exception).

### Achievements
- `data.achievements = { [id] = os.time() }`. Each is granted once and checked in `applyResult` from the result alone, so it is idempotent.
- **Competitive** (win streaks, top 3, win with every element): ranked only.
- **Skill** (survive wave 30, perfect wave, long maze): any mode, with a minimum bot difficulty of Hard where an AI lineup matters.
- Rewards are cosmetic currency only (D44/D46), granted once per achievement, never per AI win (§5.8).

### Anti-farming signals
Log these only; no automatic punishment.
- Many matches under 5 waves per hour.
- Lineups that are always Beginner.
- The same human group repeatedly in AI boxes. History already holds mode, players and waves; add an opponents key for this.

## 8. Proposals needing owner decisions
- **P1 – Ranked minimum length.** A ranked win, placement or future rating counts only if the match reached wave 5. Below that it is recorded as played (unranked bucket). This is a rule change, so it needs the owner. It stops the "friend forfeits instantly" farm.
- **P2 – Approve MULTIPLAYER §5 as the XP design (§7 above)**, so the flag can be enabled in phase 6.
- **P3 – Lock recovery.** A profile that loaded read-only because of a stale lock retries `acquire` once every 5 min in the background and turns writable once it gets the lock. This is post-alpha because it touches locking.
- **P4 – Right-to-erasure procedure.** Roblox data-deletion requests require removing `u_<userId>` from `ETD_Profiles_<env>` and `inbox_<userId>` from `ETD_Inbox_<env>` for **both** `test` and `prod`. The owner or lead should do this from the Studio command bar with `RemoveAsync`. A server-side helper could be added post-alpha.
- **P5 – Prod rollout.** Publish v3 to prod with "Migrate to latest update", and never roll prod back to a v2 build afterwards (§6).

## 9. Requests to other tracks
- **R1 → Track 6 (Remotes).** Add one server→client event to `Remotes.S2C`:
  ```lua
  ProfileSummary = "ProfileSummary", -- ({ version, stats, history: { { id, t, mode, ranked, placement?, players?, waves, kills, sent, aborted?, reason? } } }) sent on load and after each recorded result
  ```
  - It is server→client only, so there is no SecurityService validator and no rate limit.
  - ProfileService then starts sending it automatically. Until then the code is inert.
  - Please land it together with R3, so the client has a listener.
- **R2 → Track 6 (MatchService `recordFor` / `recordNoShow`).** Optional extra fields in the `recordMatch` info. All are optional; Progression handles their absence.
  - `players = #m.order` (field size, for the history "3rd of 6" and the XP placement bonus).
  - `topBot = <strongest difficulty in ctx.bots>` (nil without bots).
  - Post-alpha: `opponents = <sorted human ids joined by ",">` for `Rating.repeatFactor`.
- **R3 → Track 4 (UI), optional for the alpha.** A small "Profile" panel in `LobbyUI` that listens to `ProfileSummary`. It should show:
  - matches, ranked wins, best placement
  - unranked (vs AI) matches and wins, shown separately and labelled UNRANKED
  - survival best wave, kills, favourite element
  - the last 10 matches (mode, RANKED/UNRANKED, placement / players, waves)

  New Locale keys go under `-- [Track 4]`. If it doesn't fit the alpha, skip R1 as well. Nothing breaks.
- **Lead.** No CHANGELOG, KNOWN_ISSUES or TESTING edits were made. Please add the §5 checks to TESTING.
