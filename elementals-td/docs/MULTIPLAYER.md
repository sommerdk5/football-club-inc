# Elementals TD – Multiplayer, AI fillers and results integrity

Owner: Track B/D (server & multiplayer). Status 9 Dec 2026: written and lint-checked, **not run in Studio or live**.
Alpha Track 6 (11 Dec 2026): QA pass over lobby, match server, reconnect and network hygiene; changes are marked "alpha Track 6" below. Manual test script: `docs/alpha/06_multiplayer.md`.
Code: `src/server/Services/{LobbyService,MatchService,ProfileService,ReconnectService,SecurityService}.luau`, client `LobbyUI`, `Results`, `State`, `OpponentPanel`.

## 1. Lobby boxes and AI fillers (owner decision O-4)

* A box has `max` seats (1..10). Seats are taken by humans (join order) and AI fillers (`bots`, a list of difficulty names).
* **Only the host** changes the bots: `LobbyConfigureBox({ ai = { "Hard", "Easy", ... } })` replaces the whole list (`{}` removes every bot).
  * SecurityService: strict array, at most 9 entries, each one of Beginner/Easy/Normal/Hard/Expert/Legendary (entries may also be `{ difficulty = "Hard" }`).
  * LobbyService: sender must be host, box must be `waiting`, and `humans + bots ≤ max` (else `ERR_NO_FREE_SEATS`).
* **Seat rule:** bots only hold free seats. A human joining a box that is full only because of bots replaces the **last** bot in the list (the host gets a `BOT_REPLACED` toast). A box full of humans stays `BOX_FULL`.
* **Host leaves** (box or game): the next human in join order becomes host and keeps the bot list. If no human remains, the box is cleared (bots removed).
* **Start** (host): at least one human and at least two participants: 2+ humans (with or without bots) or 1 human + ≥1 bot.
* **Solo:** `LobbyStartSolo` accepts `{ ai = n, difficulty = d }` (unchanged) and `{ ai = { "Hard", "Easy" } }`. Both are normalised to a bot list; no bots = survival.
* **Ranked:** `Match.isRankedLineup(humans, bots)` (ranked = ≥2 humans and no bots). `LobbyState.boxes[*]` carries `ranked`, `bots`, `humans`, `count` (= seats taken). The lobby UI shows RANKED / UNRANKED · AI / "Ranked at 2+ players" on every box and RANKED/UNRANKED on the host's Start button. The solo panel says solo and AI matches are unranked. `MatchInit.ranked`, `MatchResults.ranked` (and the players panel / results card) show it during and after the match.
* In the match, bots are added with `isBot = true`, `difficulty`, and `AI.new(difficulty, seed + i)` wrapped in the existing error-isolating controller. A rematch keeps the same bot list.

## 2. Teleport, roster and races

* Lobby → match: `ReserveServer`, then the config `{ matchId, accessCode, roster, mode, bots }` goes to MemoryStore keyed by `PrivateServerId`; the roster is rebuilt **after** the `ReserveServer` yield from players still in the game. If that breaks the lineup (no human, or fewer than two participants for a box start) the launch aborts with `LINEUP_CHANGED` and the box returns to `waiting`.
* While a box is `starting`: nobody can join it or leave it via the UI (`BOX_STARTING`), the host cannot change bots, and its members cannot start anything else. Leaving the game is still possible: the host role moves on, and the player is not put on the roster if they left before the roster was built (otherwise they become a no-show: left out of the match and recorded `aborted`, see §3.4).
* Host start is refused while any member is still in a match or in a teleport.
* A teleport that never completes or fails no longer marks a lobby player as busy forever (45 s timeout).
* **Teleport-data fallback (REVIEW m6):** the client-relayed teleport data is never used for roster membership. If the MemoryStore config cannot be read, the roster is the set of players actually on the reserved server (only a server-side `TeleportAsync` with the access code can put them there), `matchId = "ps-" .. PrivateServerId`, and bots are used only if **every** arrived player relayed the same list. The relayed roster size is only used to decide how long to wait (≤ 30 s).
* **Restarted reserved server:** when a match ends or a match server shuts down, its MemoryStore config is marked `closed`; when a match starts it is marked `startedAt` (alpha Track 6, QA F-m5: covers a crashed instance that never wrote `closed`). A reserved server restarted with the same access code (late reconnect after the old instance died) sends everyone back to a lobby (`MATCH_ALREADY_OVER`) instead of replaying a match under the same `matchId`. A crashed match records nothing for anyone (it counts as never played).
* **Bounces clear the reconnect entry:** a player sent away from a match server (`MATCH_ALREADY_OVER`, `NOT_IN_THIS_MATCH`) has their reconnect entry removed first, so the lobby cannot teleport them straight back in a loop.
* **Late reconnect entry (QA F-m15):** the match server writes the entry asynchronously when it sees the player leave. The lobby checks for an entry when the player joins and again after 3 s and 8 s (skipped while the player is launching a new match from this lobby or already teleporting).
* **Fallback roster (QA F-m18):** without a readable MemoryStore config the match never starts before 10 s, even if the client hints say everyone has arrived.
* **New match** (results screen): the player returns to a lobby and is auto-joined into the waiting box with the most humans that still has a human seat, else the first empty box (`AUTO_JOINED_BOX`). Live: via `TeleportData.autoJoin` (a client-relayed UX hint, safe because it only does what the Join button does). Studio: in-process. If that fails, the lobby UI highlights and scrolls to the suggested box.
* **Rematch:** the results card stays open with "Waiting for the other players..." until everyone chose rematch or 45 s pass. Players who chose nothing by then go back to the lobby (Studio: `RETURNED_TO_LOBBY` notice, which switches the client to the lobby; live: teleport). A rematch keeps the same bot list; if only one human chose rematch and there are no bots it is a survival game.
* **Snapshot frames continue across matches on one server** (alpha Track 6): the client keeps one snapshot assembler per session and ignores frames "up to 1000 behind" the last one per slot, so a rematch (or the next in-process match in Studio) restarting at frame 1 used to leave the own board invisible for up to ~100 s after a short previous match.

## 3. Results integrity (REVIEW M1)

Goal: every human's result is recorded **exactly once**, whatever happens.

### 3.1 When a result is final
* At the player's **elimination** (`playerEliminated`): lives reached 0, forfeit by leaving (`left`), or reconnect window expired (`disconnected`). Placement, kills, sends and towers cannot change after that, so the result is written immediately.
* At the **match end** for players still standing.
* **Aborted** (match torn down while running: 20 tick errors, or the server shuts down with a running match): every human without a result gets one with `aborted = true` and no placement (counts as a played match, no win/placement).
* `MatchService.recordFor` keeps `ctx.recorded[pid]`, so each human is passed to ProfileService once per match. Bots are never recorded.

### 3.2 Where it is written
* **This server holds the player's profile lock** (profile loaded, not read-only, not released): apply to the profile in memory (idempotent through `lastMatchIds`, 64 entries) and save.
* **Profile still loading here:** queued, applied after the load (or sent to the inbox if the load ends read-only).
* **Otherwise** (player gone, or their lock is held elsewhere): append to the **results inbox**: DataStore `ETD_Inbox_<env>`, key `inbox_<userId>`, value `{ v = 1, entries = { { id = matchId, info, t } } }`. `UpdateAsync` skips an entry whose `matchId` is already present (safe to retry), keeps the newest 32 entries. Failed appends are retried every 60 s and once more at shutdown.

### 3.3 Merging
Whichever server holds the lock merges the inbox: right after loading the profile, every 60 s, and when a player returns to the lobby (Studio in-process). Order: read inbox → apply each entry (skipped if its `matchId` is in `lastMatchIds`) → save profile → remove exactly the merged ids from the inbox. A crash between the steps leaves entries that the next merge skips. `lastMatchIds` (64) is larger than the inbox bound (32), so a merged entry is always recognised.

Saves are serialised per profile and the releasing save is final, so a late autosave can no longer re-lock a profile after the player left (which would block their next server for 30 minutes).

### 3.4 The cases
| Case | What happens |
|---|---|
| Normal end | Survivors recorded at the end, earlier eliminations at their elimination; all on the match server, which holds the locks of present players → direct write. |
| Elimination | Recorded at elimination; direct if the player is still on the match server, else inbox. |
| Voluntary leave / forfeit | `forfeit` → eliminated on the next tick (`left`) → recorded while the teleport is under way: direct if still present (the releasing save on leave includes it), else inbox. |
| Disconnect | Board keeps playing; the result is written at elimination or match end → inbox (the lobby or no server holds the lock). |
| Reconnect (within 60 s) | Profile loads again on the match server; a result arriving during the load is queued and applied after it; merges any inbox entries. |
| Reconnect window expiry | Eliminated `disconnected` → recorded → inbox. |
| Already left the server (lock in another server) | Inbox; the lobby that owns the lock merges within 60 s (or on the next load). |
| Server shutdown with a running match | Close hook records `aborted` for everyone not yet recorded (inbox), marks the config closed, clears reconnect entries. |
| No-show (teleport failed, client closed during the teleport) | Not on the match server when the match is created (after the ≤ 30 s roster wait): left out of the match, recorded `aborted` (reason `noShow`, unranked, no placement), reconnect entry cleared. `ranked` is decided from the humans actually present; players are told if the lobby showed RANKED (QA F-M1). A late arrival is sent back to a lobby. |
| Error in the tick that ended the match | The hand-off (`onMatchEnded`) runs on the next tick, before the context can be closed, on abort, or in the close hook (QA F-M3). |
| Profile lock lost / final save failed | Results applied directly since the last good save are re-queued to the inbox (QA F-m16). |

### 3.5 Stats per mode
* `stats.matchesPlayed`, `kills`, `monstersSent`, `favouriteElement`: every recorded match.
* **Rating-relevant** (`rankedMatches`, `wins`, `bestPlacement`): only when `results.ranked == true`.
* `stats.unranked = { matchesPlayed, wins, bestPlacement }`: solo vs AI and boxes with AI (closes REVIEW m7).
* `survivalBestWave`: survival only.
* Schema v2 (migration from v1 keeps old numbers; v1 wins mixed solo and multiplayer, pre-release data).

### 3.6 Settings
`SaveSettings` (partial allowed: `musicVolume`, `sfxVolume` clamped 0..1; `musicMuted`, `sfxMuted`, `tutorialSeen` booleans; unknown keys rejected) updates `data.settings`; persisted with the next autosave / on leave. `ProfileSettings` is sent once the profile is loaded (only for a really loaded profile, never for the fallback defaults). Client: `Audio` owns the settings panel, applying volumes and sending `SaveSettings`; `State` mirrors `ProfileSettings` into `State.settings` (topic `"settings"`) and `State.saveSettings(partial)` routes to `Audio.updateSettings` (used for `tutorialSeen` by the lobby tutorial).

### 3.7 Studio
Without DataStore access, profiles and inbox are in-memory tables for the server's lifetime; the flow is the same.

## 3.8 Network hygiene (alpha Track 6)
* `ClientReady` in a match: `MatchState` goes to the caller only (was: every player), and `MatchInit` (all towers of all boards) at most once per 3 s per player (QA F-m14). Rejoin sends init + state to the rejoining player only.
* `incomingAttack` carries no sender any more (Decision 40, QA F-m13); `attackArrived` still names it (the monsters are visible then anyway).
* `playerReconnected` is emitted only when the player really was disconnected.
* SecurityService ignores events from players who already left (no record leak, QA F-m21).
* Rate limits (`Remotes.RATE`) are unchanged; rejection replies stay throttled (2/s) so spam cannot be amplified.

## 4. Snapshot bandwidth (Track C, server side)
* Own board 10 Hz; 5 Hz when it holds more than 150 monsters. Inspected board 5 Hz, on the other frame parity.
* A board whose signature (count, quantised positions, hp, status flags) has not changed is not re-sent, except as a keep-alive every 0.4 s (the client drops a board after 0.6 s). This mostly saves the prep phase, empty and eliminated boards.
* Worst case at the 300-alive cap: own 5 Hz + inspected 5 Hz ≈ 2 × 5 chunks × 776 B × 5 Hz ≈ 39 KB/s (was ≈ 78 KB/s). The wire format is unchanged.

## 5. Proposal for the owner: stats, XP and achievements in AI / unranked matches (not implemented)
**PROPOSAL – needs the owner's decision.** Aim: AI matches stay rewarding for learning and fun, without becoming the fastest way to farm.

1. **Separate buckets (implemented for stats):** ranked stats and future rating only from all-human matches; unranked stats per mode (survival, solo vs AI, boxes with AI) shown separately on the profile.
2. **Minimum length:** no XP, stats or achievement progress for matches shorter than 5 waves, or where the player forfeits before wave 5 (stops "start, leave, repeat").
3. **XP in AI matches:** base XP scaled by the strongest bot's difficulty (Beginner 0.25 … Legendary 1.0) and by waves survived; **daily diminishing returns** for AI/unranked XP (e.g. 100 % for the first 5 matches per UTC day, 50 % for the next 5, 10 % after that). Ranked XP not capped.
4. **Wins vs AI:** count only if at least one bot is Normal or stronger and the match lasted ≥ 10 waves; placement against bots scaled by the number of bots (beating 1 Beginner is not a 1st place against 9).
5. **Achievements:** competitive ones (win streaks, top-3 finishes, "win with every element") need ranked matches; skill ones (survive wave 30, perfect wave, maze length) may be earned in solo/AI but need a minimum difficulty (e.g. Hard) where it matters, and each gives its reward once.
6. **Mixed boxes (humans + AI):** unranked; humans get the AI XP rules, so a group cannot fill a box with Beginner bots to farm placements.
7. **Anti-farming signals to log** (no automatic punishment in alpha): many short matches per hour, always-Beginner lineups, the same group repeatedly in AI boxes.
8. **Cosmetic currency:** only from XP levels/achievements above, never directly per AI win.

## 6. Open risks / verify in Studio
* A reserved server shuts down once its last player has left. If **every** human of a match disconnects, the match cannot wait for a reconnect: it is recorded as aborted at shutdown and a reconnect lands in a lobby. Solo-vs-AI and survival are affected on any disconnect.
* MemoryStore `SortedMap:UpdateAsync` (closing a config), `DataStore:UpdateAsync` returning nil to cancel, `Player:GetJoinData().TeleportData` on the lobby side, `TeleportOptions:SetTeleportData`, and `BindToClose` timing (25 s budget for saves + inbox appends) need live verification.
* DataStore budget: one inbox `GetAsync` per player per minute in addition to autosaves; fine for 10–50 players per server, re-check if lobby servers get larger.
