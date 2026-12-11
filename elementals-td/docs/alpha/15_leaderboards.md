# Track 15: Leaderboards (alpha, 11 Dec 2026)

Owner request (11 Dec): "a leaderboard or two: most wins, most waves, and maybe most matches
played". This moves D50 into the alpha as **D-LB-ALPHA** (recorded by the lead in
`DECISION_LOG.md`).

Nothing here was run in Roblox: there are no luau / rojo binaries in this environment. The specs
are **written, not executed**. Section 6 lists the Studio checks.

## 1. Design

### Boards

| Board (id) | Value | Source | Anti-farming |
|---|---|---|---|
| Wins (`wins`) | Ranked wins | `stats.wins` | Progression counts a win there only for ranked results. Ranked means an all-human lineup (O-4) that reached wave 5 (D-RANKED-MIN) and was not started on a private server (D-PRIVATE-UNRANKED). Wins against AI go to `stats.unranked.wins` and can never reach the board. |
| Best wave (`wave`) | Best Survival wave | `stats.survivalBestWave` (Progression sets it only for `mode == "survival"`, as `max(waves survived)`) | Survival is solo by nature: the documented exception to "no AI-derived values" (09_profiles §7). |
| Matches (`matches`) | Counted matches | **new** `stats.matchesCounted` | Counts only non-aborted matches, in any mode, that reached wave 5 (`Progression.countsAsPlayed`). Instant quits and no-shows still raise `matchesPlayed` but not this. |

"Reached wave 5": `wavesSurvived` is `waveIndex - 1` at the player's elimination or at the match
end (`Match.luau`). So the rule is `wavesSurvived + 1 >= 5`, the same threshold that
`Match.rankedResult` applies to `waveIndex`. `Progression.COUNTED_MIN_WAVE = 5` is kept as a
literal, so Progression does not have to require Match/Config. A spec asserts that it equals
`Match.RANKED_MIN_WAVE`.

### `matchesCounted`: migration-safe, no schema bump

- Added to `Progression.defaultData().stats`. `reconcile` fills it in any record that lacks it.
- `SCHEMA_VERSION` stays 3. A bump would make every older v3 server load new records read-only.
  Older servers keep the field as an unknown extra (reconcile keeps unknown fields). They do not
  increment it, which is acceptable: see Risks.
- A record that has no `matchesCounted` yet is **backfilled from its history** (at most the last
  20 matches, same rule) once, inside `migrate`. A stored value is never recomputed.
- Nothing else in Progression changed.

### Storage

- One `OrderedDataStore` per board and DataEnv: `ETD_LB_Wins_<env>`, `ETD_LB_BestWave_<env>`,
  `ETD_LB_Matches_<env>` (`Leaderboard.storeName`). Keys are `tostring(userId)` and values are
  whole numbers.
- The env comes from `Util.dataEnv()`, the same suffix the profiles use. `test` and `prod` never
  mix. Studio uses `dev`.

### Writes

These are rules, not best effort:

- **Only from the lock holder, only after a successful save.** `ProfileService.onStats(fn)` fires
  with `saved = true` only after `save()` succeeds, and `save()` only runs for profiles whose lock
  this server holds. The final releasing save also counts: the values it saved are ours.
- **Only boards that grew** since this server last wrote them (`Leaderboard.changed`). All three
  stats only ever grow, so "changed" means "grew". This also stops a delayed retry from writing a
  stale smaller value over a newer one.
- The first save of a session (a result, or the 120 s autosave) **backfills** whatever is above
  0. This is at most 3 `SetAsync` per player per session, and it fixes writes that were lost
  earlier.
- **Never while memory-only.** `Leaderboard.canWrite` requires `ProfileService.isPersistent()`,
  and on live servers also `Util.dataEnvConfigured()`. A live server without DataEnv neither
  reads nor writes (same rule as QA F-m19).
- Studio test players (`userId <= 0`) are never written.
- Every `SetAsync` sits behind `GetRequestBudgetForRequestType(SetIncrementSortedAsync) >= 1` and
  inside `pcall`.
- If a write has no budget or fails, the `written` mark is rolled back and the newest stats are
  kept in `pending`. The service retries every 15 s, but only while this server still holds the
  lock. Otherwise it drops the write; the player's next session backfills it.

### Reads

- `GetSortedAsync(false, 25)` for each board, behind a `GetSortedAsync` budget check and inside
  `pcall`.
- Results are cached per server for 60 s (`Leaderboard.CACHE_SECONDS`). A failed refresh is not
  retried for 10 s, and only one refresh runs at a time.
- Ties get competition ranks: 1, 2, 2, 4.
- Names come from `Players:GetNameFromUserIdAsync`:
  - Lookups run in parallel, inside `pcall`, and wait at most 8 s.
  - Results are cached per server (bounded at 400). Failures are retried after 5 min.
  - Players who are in the server use `player.Name` with no call.
  - An unknown name goes out as `nil`, and the client shows "Player" (`LB_PLAYER`).

### Network

- **C2S `LeaderboardRequest`** takes no arguments.
  - The SecurityService validator accepts only `n == 0`.
  - `Remotes.RATE` is `{ rate = 0.2, burst = 3 }`.
  - The client also throttles itself to one request per 15 s, and only sends one when the panel
    opens.
- **S2C `Leaderboards`**:
  `{ v = 1, available, top, age, boards = { wins|wave|matches = { { rank, userId, name?, value } } }, you = { wins, wave, matches }? }`.
  - `you` comes from the player's loaded profile, so it is fresher than the 60 s board cache.
  - Typical payload size: 75 rows, about 4 KB.

### Lobby world and player list (lobby servers only)

- **Sign.** `WorldBuilder` adds a leaderboard sign 48 studs right of the title sign's centre,
  facing the plaza.
  - 4 parts: panel, 2 posts, top trim. The panel and trim are decor.
  - The north banner pole at x = 60 stands in front of it, but from the plaza the line of sight
    passes it.
  - `LeaderboardService` fills it with the top 5 of `Leaderboard.SIGN_BOARD` (`wins`) after
    every refresh. Lobbies refresh every 60 s while anyone is present.
- **`leaderstats`.** Each player gets a "Wins" column (ranked wins, `LB_STAT_WINS`), set when the
  profile loads and after each save.
  - Match servers create none, so the in-match HUD reserve does not change there.
  - `Ui.luau` now widens the desktop player-list reserve by 80 real px per leaderstats column and
    re-runs the layout when `leaderstats` appears or goes away.

### Client: LobbyUI "Leaderboards" panel

- **Toolbar.** New trophy button 🏆 (U+1F3C6, colour emoji). The order is now Menu, size,
  Profile, **Leaderboards**, ?, gear. The Menu button is 120 wide on phones (150 elsewhere), so the
  six-button toolbar still fits a portrait phone (left edge at x = 42 of 488).
- **Panel.** Centred modal panel (ZIndex 6, like Profile). Opening it closes Profile and the
  tutorial, and vice versa.
  - Three tabs: Wins / Best wave / Matches. Each tab is `Ui.TAP` tall and selected with
    `Ui.setSelected`.
  - A one-line rule description per board. It is hidden on landscape phones to keep at least
    three rows visible.
  - A scrolling list:
    - Medals 🥇🥈🥉 for ranks 1-3, then #n.
    - Names are truncated at the end. Values use `Ui.formatNumber`.
    - The player's own row is highlighted (`selectedBg` with an accent outline) and shows
      "Name (you)".
  - A fixed footer: "You: #rank · value", or "You: value · not in the top 25 yet", or the
    profile-loading text.
  - Empty, loading and unavailable states each have their own text.
- **Responsive.**
  - Every label goes through `Ui.fitText` (captions as secondary).
  - Row height is `max(40, textMin + 22)`.
  - The panel is `min(560, W-24) x min(560, H-24)`. Padding is 12 on landscape phones and 16
    elsewhere.
  - It is re-laid out from `relayout` on every `Ui.onLayout` change.
  - It lives in `ETD_Lobby` (`Ui.Layer.lobby`).
- **Side fixes from the wider toolbar.**
  - The full-view header's title scales from 34 down to 20 with the available width, and the
    header hides below 180 px (PC 1280 with chat, or with a leaderstats column). Before this pass
    the title was already truncated there.
  - On touch devices, the status bar, hint and toasts move below the toolbar row when fewer than
    260 px are free beside it. On portrait phones they used to be placed partly off screen.

Modelled geometry (scratch model of `relayout`, design px; check it on devices):

| Device | Class | Toolbar left x | LB panel | List rows visible | Tab width |
|---|---|---|---|---|---|
| PC 1920x1080 | desktop | 860 (796 with Wins column) | 560x560 | ~6.7 | 172 |
| PC 1366x768 | desktop | 628 (549) | 560x560 | ~6.7 | 172 |
| PC 1280x720 | desktop | 611 (526) | 560x560 | ~6.7 | 172 |
| iPad 1180x820 | tablet | 602 | 560x560 | ~6.7 | 172 |
| iPad portrait | tablet | 548 | 560x560 | ~6.3 | 172 |
| iPhone SE landscape | phone | 388 | 560x~400 | ~4 | 175 |
| iPhone 14 landscape | phone | 609 | 560x~420 | ~4.5 | 175 |
| iPhone 14 portrait | phone | 42 | 464x560 | ~6.7 | 140 |
| Android 800x360 | phone | 554 | 560x~380 | ~4 | 175 |

## 2. Files changed

| File | Change |
|---|---|
| `src/shared/Logic/Leaderboard.luau` | **New**, pure. Boards, store names, `valueFor`, `changed` (grew-only write selection), `rows` (page parsing, competition ranks, validation), `rankOf`, `validUserId`, `canWrite`. |
| `src/shared/Logic/Progression.luau` | `COUNTED_MIN_WAVE`, `stats.matchesCounted` (default 0), `countsAsPlayed`, the increment in `applyResult`, and a one-time history backfill in `migrate`. No schema bump; nothing else changed. |
| `src/server/Services/LeaderboardService.luau` | **New.** OrderedDataStores, writes on `onStats`, 60 s read cache, names, request handler, lobby sign and leaderstats. |
| `src/server/Services/ProfileService.luau` | `onStats(fn)` hook (after load; after every successful save, including memory-only, which LeaderboardService ignores), `isReady`, `isPersistent`, `holdsLock`. Load, save and lock behaviour are unchanged. |
| `src/server/Services/SecurityService.luau` | Validator `LeaderboardRequest` (no arguments). |
| `src/server/Services/WorldBuilder.luau` | Leaderboard sign (+4 parts, lobby only); `WorldBuilder.leaderboardSign()`; part-budget comment updated (lobby 149, lobby server about 786). |
| `src/server/init.server.luau` | `LeaderboardService.start(mode)` after ProfileService, WorldBuilder and ReconnectService. |
| `src/shared/Net/Remotes.luau` | C2S `LeaderboardRequest`, S2C `Leaderboards`, `RATE.LeaderboardRequest`. |
| `src/shared/Locale/en.luau` | Marked block `[D-LB-ALPHA]`: 17 `LB_*` keys. |
| `src/client/Controllers/LobbyUI.luau` | Trophy button, Leaderboards panel, listener, phone menu width, header and title fitting, status bar below the toolbar on narrow touch screens. |
| `src/client/Controllers/Ui.luau` | Player-list reserve +80 real px per leaderstats column; layout refresh when `leaderstats` changes. |
| `tests/specs/Leaderboard.spec.luau` | **New** (written, not executed). Store names (env suffix), board values, AI wins never on the board, survival-only best wave, wave-5 rule, aborted and no-show rules, backfill, grew-only writes, `canWrite` matrix, Studio ids, page parsing and ranks, remote contract. |

## 3. Data and budget notes

Roblox budgets as documented at the time of writing; verify them in the Studio budget view.

| Request type | Budget per minute | Our use |
|---|---|---|
| `SetIncrementSortedAsync` (ordered `SetAsync`) | 30 + 5 × players | 0-2 per recorded result: wins and matches for multiplayer, wave and matches for survival. At most 3 once per player per session (backfill). A full 10-human match end is at most 20 writes against a budget of 80. |
| `GetSortedAsync` | 5 + 2 × players | 3 per 60 s per lobby server while anyone is present. Requests are served from the cache; a stale cache costs one refresh shared by all waiters. |
| Profile requests (`GetAsync`, `UpdateAsync`) | unchanged | Ordered-store calls use their own request types and do not compete with profile saves. |
| `GetNameFromUserIdAsync` | web call, not a DataStore budget | At most 75 unique ids per server, cached. |

Other notes:

- Ordered entries are a few bytes each.
- There is no new data in the profile beyond one number (`matchesCounted`).
- **Right to erasure (09_profiles P4) now also covers the leaderboards.** Run
  `RemoveAsync(tostring(userId))` on `ETD_LB_Wins_<env>`, `ETD_LB_BestWave_<env>` and
  `ETD_LB_Matches_<env>`, for both `test` and `prod`.

## 4. Checks run here

- `python3 tools/lint/luau_blocks.py`: 0 problems in 74 files.
- `python3 tools/balance/gen_golden.py`: `tests/golden` unchanged.
- Glyph scan of all added string literals (369, specs included): only ASCII, Latin-1 `·`, and emoji at or above
  U+1F300 (🏆 U+1F3C6, 🥇🥈🥉 U+1F947-9).
- Every `Ui.t` / `Locale.t` key used exists in `en.luau`. The dynamic `LB_TAB_*` and `LB_DESC_*`
  keys all exist, and there are no duplicate keys.
- Use-before-declare scan of top-level locals in every changed file: none. The same scan flags
  the earlier MonsterCard `layout` bug, so it works. Forward declarations used:
  `layoutLeaderboards`, `buildLeaderboards`, `onLeaderboards`, `backfillCounted`, `updateSign`.
- Specs: written, **not executed**. Run `test.project.json` in Studio.

## 5. Not done / optional

- The sign shows one board (`wins`, per the brief). Switching it is a one-line change to
  `Leaderboard.SIGN_BOARD`. Cycling boards would cost nothing extra.
- No friends, season or weekly boards (RETENTION B4). No rating board until rating ships.
- `tools/ui/layout_audit.py` models the match HUD only. The lobby numbers above come from a
  scratch model.

## 6. Studio checks (owner)

Leaderboards need **Game Settings > Security > Enable Studio Access to API Services**. Without it,
ProfileService is memory-only and the leaderboards stay off, which is by design.

1. **Without API access.**
   - The output shows `[Leaderboard] no DataStore access: leaderboards are off this session`.
   - The sign reads "Not available".
   - The 🏆 panel says "Leaderboards are not available on this server right now."
   - No errors.
2. **With API access** (env `dev`):
   - Play Survival to wave 6 or more, then go back to the lobby. Open 🏆 > Best wave: you are
     listed and highlighted, and the footer shows your rank.
   - Play a solo vs AI match past wave 5 and win it. The **Wins** tab and the player-list "Wins"
     column do not change. The **Matches** tab goes up by one, at most 60 s later.
   - Quit a match at wave 1-3: Matches does not change.
   - Watch the 🏆 panel refresh: the boards update at most once a minute; your own footer value
     updates at once.
3. **Live test place** with `DataEnv = test`:
   - Two accounts play a ranked match past wave 5. The winner appears on Wins, on the sign
     (within 60 s), and in the player-list column.
   - Check in the DataStore manager that only `ETD_LB_*_test` stores exist, with no `_prod` and no
     `_unset`.
4. **Live place without DataEnv**: `[Leaderboard] DataEnv not configured...` appears, and nothing
   is written.
5. **Devices** (Test > Device). Open 🏆 on each:
   - iPhone SE and iPhone 14 in landscape: tabs, about 4 rows and the footer are visible; no
     description line.
   - iPhone 14 portrait: the toolbar fits, and the "You are in Box n" bar sits under the toolbar.
   - iPad: one row of tabs, 6 or more rows.
   - PC 1366 and 1280: the toolbar sits left of the player list, including its Wins column.
   - In the full view on 1280 with chat, the header hides.
   - All buttons are at least 44 real px.
6. **Budget.** Watch the Developer Console for DataStore budget warnings while 2-4 players
   finish matches.

## 7. Risks

- **Not executed.** No luau or Roblox run was possible. The type annotations and Roblox API usage
  (`GetOrderedDataStore`, `GetSortedAsync():GetCurrentPage()`,
  `GetRequestBudgetForRequestType`, `GetNameFromUserIdAsync`) follow the documented API but are
  unverified here.
- **Mixed server versions.** While an older build still runs, results recorded there do not
  increment `matchesCounted` (the stored value is kept). Wins and Best wave are unaffected.
  Prod is published with "Migrate to latest update" (P5), so the window is short.
- **Backfill accuracy.** Existing players get `matchesCounted` from at most their last 20
  history entries, so long-time players start lower than their true count. This errs towards
  under-counting, never over-counting.
- **Write races between servers.** These are possible only around a lobby ↔ match hand-off.
  - Retries are gated on `holdsLock`, and the values only grow, so a stale overwrite needs a
    retry that finishes after the next server has written a higher value.
  - Any later save corrects it.
  - `SetAsync` was chosen over `UpdateAsync(max)` to keep one cheap request per board, as the
    brief asks.
- **Player-list width.** The 80 px stat-column reserve is an estimate. If the Roblox list is wider
  on some PC resolutions, the toolbar may touch it. That is a PC-only cosmetic issue; increase
  `PLAYER_LIST_STAT_RESERVE`.
- **Names.** Usernames, not display names (`GetNameFromUserIdAsync`). If the web call fails, rows
  show "Player" for up to 5 min.
- **Board farming that remains.**
  - Two friends can still trade ranked wins by both playing past wave 5. That is the accepted
    D-RANKED-MIN trade-off; the anti-farming signals in 09_profiles §7 remain post-alpha.
  - Matches can be raised by playing many short solo matches to wave 5, about 3-4 minutes each.
    That is slow farming and accepted for the alpha.
