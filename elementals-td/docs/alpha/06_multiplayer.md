# Alpha Track 6: Multiplayer (report and manual test script)

Scope: lobby, boxes and matchmaking, host transfer, start races, AI fillers, elimination order and ties, exactly-once results, disconnect/reconnect, leave/forfeit, rematch / new match / back to lobby, teleport failures and no-shows, simultaneous actions and network issues.
Method: I read every owned file and the client code that consumes the server messages (State, Results, Hud, Snapshot). I could not run Luau or Roblox. Lint is clean (`python3 tools/lint/luau_blocks.py`: 71 files, 0 problems). `gen_golden.py` shows no change in `tests/golden`. No rule was changed.

## 1. What changed (files)

| File | Change |
|---|---|
| `src/server/Services/MatchService.luau` | Snapshot frame counter now continues across matches on one server (bug fix, see 2.1). `ClientReady` / rejoin send `MatchState` to the caller only, and `MatchInit` at most once per 3 s per player (QA F-m14). A forced return to the lobby in Studio (abort, post-match timer) notifies `RETURNED_TO_LOBBY`. Match server: `bounce()` clears the reconnect entry before sending a player to a lobby (fixes a ping-pong loop); a restarted reserved server also refuses replay when the config has `startedAt` (QA F-m5); fallback roster waits at least 10 s (QA F-m18); `markMatchStarted` after a successful start. Track 9 R2: `recordMatch` info carries `players` (field size) and `topBot` (strongest bot difficulty). |
| `src/server/Services/ReconnectService.luau` | `markMatchStarted`. Lobby rechecks the reconnect entry at 0 / 3 / 8 s (QA F-m15), skipped while the player is launching or teleporting (`setLobbyBusyCheck`). |
| `src/server/Services/LobbyService.luau` | Registers the busy check. `PlayerAdded` logic also runs for players already present at start (QA MN-5). No duplicate `TELEPORT_FAILED` toast. |
| `src/server/Services/SecurityService.luau` | Events / `consume` from players who already left are ignored (no record leak, QA F-m21). |
| `src/shared/Logic/Match.luau` | `incomingAttack` no longer carries `from` (Decision 40, QA F-m13). `playerReconnected` is only emitted when the player really was disconnected. No rule change. The Python sim has no events or connection model, so nothing to mirror in `tools/balance`. |
| `src/shared/Net/Remotes.luau` | Track 9 R1: S2C `ProfileSummary`. Net.build creates it automatically; no validator is needed (server to client). |
| `tests/specs/Multiplayer.spec.luau` (new) | 14 pure-logic specs: anonymous attack warning, connect/disconnect events once, a new 60 s window per disconnect, forfeit and timeout vs natural elimination in one tick (D-TIE), human-less endings with bots (D-END), 1 human vs bots, send to a just-eliminated player, eliminated player cannot act, commands after the end, transit to a forfeiting player (D-TRANSIT), 10-player same-tick wipe with shared placements. |
| `src/client/init.client.luau` (shared, glue) | 7 lines, `-- [Track 6]`: on `RETURNED_TO_LOBBY` while in match mode, `State.leaveMatch()`. |
| `src/shared/Locale/en.luau` (shared) | `-- [Track 6]` block: `RETURNED_TO_LOBBY`. |
| `docs/MULTIPLAYER.md` | New items in §2 and a new §3.8 (network hygiene). |

## 2. Bugs found and fixed

1. **Invisible own board after a rematch / second Studio match (real, user-visible).** Each match context restarted its snapshot frame at 1, but the client's `Snapshot` assembler lives for the whole client session and drops any frame "up to 1000 behind" the last one per slot. After a previous match shorter than about 100 s of snapshots (about 1000 frames), the next match on the same server (a rematch on a reserved server, or any next match in a Studio session) showed no monsters until the new counter passed the old one, for up to about 100 s. Fix: one frame counter per server process (`snapshotFrameCounter`). The wire format is unchanged.
2. **Reconnect ping-pong.** A player bounced from a match server (`MATCH_ALREADY_OVER` after a restart, or `NOT_IN_THIS_MATCH`) could still have a valid reconnect entry. The lobby then teleported them straight back, repeatedly, for up to 60 s. Fix: the entry is cleared before the bounce.
3. **Studio client stuck on the match screen** when the server returned the player without a choice of theirs (match aborted after 20 tick errors, or the 45 s post-match timer). Live servers teleport, which reloads the client. Fix: `RETURNED_TO_LOBBY` notice plus the client glue.
4. **Amplification through `ClientReady`** (QA F-m14). One client's `ClientReady` re-sent `MatchState` to every player. It now goes to the caller only, and `MatchInit` is throttled.
5. **Replay after a crash** (QA F-m5), **early fallback start** (F-m18), **late reconnect entry** (F-m15), **security record leak** (F-m21), **attacker revealed in the warning** (F-m13), **spurious "reconnected" event**, **MN-5**, and the **double `TELEPORT_FAILED` toast**.

## 3. Investigated, no change needed

- **Start races.** All box mutations are synchronous. A box in `starting` refuses join, leave and configure, and members cannot start anything else. A second host Start is ignored. A host start is refused while a member is still in a match or teleporting. The lineup is re-checked after the `ReserveServer` yield (`LINEUP_CHANGED`). Host transfer on leave (box or game) keeps the bot list, and an emptied box drops its bots.
- **Bot fill / ranked.** `humans + bots <= max`. A human joining a box that is full only because of bots replaces the last bot. Ranked is `Match.isRankedLineup(humans, bots)` computed from the humans present at creation and the bots actually created. Bots that failed to load force the match to unranked. No-shows are recorded `aborted`, and the players are told if the lobby showed RANKED.
- **Results exactly once.** `ctx.recorded[pid]` holds on every path: elimination, end, abort, close hook, no-show and the F-M3 retry. A rematch uses a fresh matchId.
- **Same-tick commands.** Commands run between ticks in arrival order. A tick resolves eliminations inside `Match.step`, so a target is never "0 lives but alive" between ticks. A send to a just-eliminated target is refused at no cost. "ALL" pays only for living opponents. A send to a player whose forfeit is pending (at most one tick) vanishes in transit under D-TRANSIT. Sell, upgrade and place are refused after elimination. Placement checks monster cells (D-TRAP).
- **Remote spam.** Per-remote token buckets apply. Rejection replies are throttled to 2/s. The abuse score is kicked at 100 with a decay of 3/s, so a legitimate fast tapper cannot reach it.
- **Packet ordering / snapshot loss.** Reliable events are ordered. `MatchInit` is sent before any later event on rejoin. Snapshots are unreliable and frame-numbered: a lost chunk drops only that frame, a keep-alive comes every 0.4 s, and the client drops a board after 0.6 s.
- **Late joiners.** A reserved server can only be entered with its access code. Anyone not on the roster, or arriving after the start as a no-show, is bounced. A rostered player who disconnects during the roster wait and rejoins within 60 s is sent back in and still counts as arrived.

## 4. Needs Studio / devices (cannot be verified here)

- Everything in section 6. In particular: Studio local server with 2–4 players, and the live reserved-server flow (`ReserveServer`, `TeleportAsync`, MemoryStore `UpdateAsync`, `GetJoinData`, the `BindToClose` budget).
- Run the test place: `Multiplayer.spec` must pass (14 new cases), and `TestsFailed = 0`.

## 5. Risks

- **Reconnect window in match time.** The window is measured in match time. If the server falls behind (more than 5 ticks per frame), match time runs slower, so the real window can be slightly longer than 60 s. This is harmless.
- **Lobby recheck reads.** The 0/3/8 s recheck costs up to 3 MemoryStore reads per lobby join, well inside the quota.
- **Crashed match not recorded.** A crashed match server records nothing for anyone (no result, no forfeit). This is accepted: it is the same as a match that never happened.
- **`ProfileSummary` has no client listener yet.** Reliable events to an unconnected remote queue on the client. Volume is small (load and post-match). A listener should be added (see 8).
- **F-m12 not done.** The 8.6 Hz effective snapshot rate was left as is on purpose: fixing it raises bandwidth by about 16 %. That is Track 10's budget.

## 6. Manual multiplayer test script (owner)

Before you start: Rojo-sync the build. Watch the server output for `[MatchService] match <id> started: N humans (k no-shows), b/B bots, <kind>, <ranked|unranked>`. In Studio, matches run in-process and only one at a time (`MATCH_BUSY` otherwise). Teleport and reconnect exist only live.

### A. Studio local server (Test tab → Clients and Servers → Local Server, 2 players, later 4)

| # | Steps | Expected |
|---|---|---|
| A1 | P1 and P2 walk onto box 1's pad. | Both are in box 1; P1 is host (crown); the box shows RANKED. |
| A2 | Host adds 2 bots (Hard, Easy), then removes one. | The box shows UNRANKED · AI and the seat count updates. P2 cannot change bots (`ERR_NOT_HOST`). |
| A3 | Set the box to full with bots (8 bots + 2 humans), then P3 joins (4-player run). | The last bot is removed, the host gets "A player took an AI seat", and P3 is in. |
| A4 | Host (P1) taps Leave. | P2 becomes host and keeps the bot list. |
| A5 | Host taps Start twice quickly; P2 taps Leave during the start. | One match starts. Leave is refused ("The match is starting") or the match has already started. |
| A6 | During prep, both place towers on the same cells on their own boards, sell during a wave, and send "ALL" repeatedly. | No errors; gold is only charged for accepted actions; the target sees "incoming" with no name. |
| A7 | P2 taps Back to lobby while alive. | P2 is eliminated next tick (last place among same-tick falls) and lands in the lobby. P1 continues or wins if alone. P2 cannot start a match until P1's match ends (`MATCH_BUSY`). |
| A8 | 2 humans + 1 bot. Let both humans lose (or one forfeits, one loses). | The match ends at once with the bot 1st. Results show UNRANKED. |
| A9 | Results: P1 Rematch, P2 does nothing for 45 s. | P1 sees "Waiting for the other players...". After 45 s P2 is sent to the lobby with "Back in the lobby" (no stuck results card), and P1 gets a new match **with monsters visible from the first wave** (fix 2.1). |
| A10 | Results: both choose Rematch right after a short match (under 2 minutes). | The rematch starts immediately and monsters are visible on the own board and inspected boards. |
| A11 | Results: "New match". | Back in the lobby and auto-joined to the box with the most waiting humans ("You joined box n"). |
| A12 | During a match, close P2's client window. | Others see "P2 disconnected - 60s to return". After 60 s P2 is eliminated `disconnected`. The match continues or ends normally. |
| A13 | 4 players: make two lose in the same wave (no towers). | Placements follow D-TIE: more lives left ranks higher, ties share a placement. The results list each player once. |
| A14 | Solo: Solo panel with 0 bots (survival), then 3 bots. | Survival ends on your elimination; solo ends when you fall even if bots remain. Both are unranked. |

### B. Live private test experience (KASStudio, `DataEnv = test` set before publishing; 2–4 friends)

| # | Steps | Expected |
|---|---|---|
| B1 | Everyone joins the same lobby server (join a friend). Make a box with 2 humans, no bots, and Start. | Everyone teleports to one reserved server. The log shows `2 humans (0 no-shows), 0/0 bots, multi, ranked`. |
| B2 | Same, but one player closes Roblox right after Start (during the teleport). | The match starts after at most about 30 s without them and shows "A player did not arrive - this match is unranked". The no-show who rejoins quickly is sent back once and then to a lobby ("You are not part of this match"). There is no loop. |
| B3 | In a match, one player leaves the game (closes Roblox) and rejoins within 60 s. | "Taking you back to your match...". They return to their own board with all towers and gold, and others see "reconnected". |
| B4 | Same as B3, but rejoin immediately (within 2–3 s; also try another device). | They still return (the lobby rechecks at 3 s and 8 s). |
| B5 | Leave and stay away for more than 60 s. | They are eliminated `disconnected`. Their result appears in their profile after rejoining a lobby (inbox merge within 60 s). |
| B6 | Back to lobby mid-match. | They are teleported to a lobby and counted as forfeit `left`. They are not sent back into the match. |
| B7 | Results: two players Rematch, one New match. | The two stay on the reserved server for the rematch (monsters visible, fix 2.1). The third lands in a lobby box. |
| B8 | During the rematch, one player leaves and rejoins within 60 s. | They return to the rematch. |
| B9 | All players of a match leave at the same time and one rejoins after 20 s. | The server closed; the rejoiner gets "That match is already over" and stays in the lobby with no loop. Everyone's result is `aborted`. |
| B10 | Box with 1 human + 2 bots → Start. | Solo vs AI on a reserved server, unranked. If you leave, the server closes (D-SOLO-RECONNECT) and the match is aborted. |
| B11 | 4–10 players in one box (friends + bots to fill). | It starts with all of them; check the frame rate, the board inspection and the snapshot smoothness on a phone. |

Report anything unexpected with the server log line and time.

## 7. Proposals needing owner decisions

- **P1 (QA F-m4, rule change).** If every remaining human of a *ranked* match disconnects together, the server closes and everyone gets `aborted`, so the player who was losing avoids the loss. Proposal: at shutdown, rank the remaining humans like `checkEnd` (lives, then income) instead of aborting, for ranked matches only. Ranking is post-alpha, so this is low urgency.
- **P2 (UX).** A rematch chosen by only one human with no bots becomes a survival game. Alternative: offer a rematch only when at least 2 participants chose it. No change was made.

## 8. Requests to other tracks

- **Track 4 (LobbyUI), QA F-m22:** debounce host bot edits about 0.3 s and send the final list (the rate limit is 3/s).
- **Track 4 / Track 9:** connect a client listener for S2C `ProfileSummary` (even a no-op) so events do not queue unhandled.
- **Track 10 (State):** optionally recreate the snapshot assembler in `onMatchInit` (defence in depth; the server fix already covers it). F-m12 (snapshot timer quantisation) is in your bandwidth budget.
- **Track 9:** R1 and R2 are done (`ProfileSummary` remote; `players` and `topBot` in the `recordMatch` info, not on no-show records).
- **Lead:** for CHANGELOG / KNOWN_ISSUES, see sections 2 and 5.
