# Elementals TD: independent review (agent 14)

Date: 9 Dec 2026. Scope: everything under `elementals-td/`. I could not run Luau, Studio or Rojo, so every finding comes from reading the code. Where the Python port (`tools/balance/sim`) or a script could check something, I ran it.

## Verdict

* **First Studio run (solo, survival and solo-vs-AI in Studio): yes, with caveats.** The boot order, require paths, remote names and the main payloads (LobbyState, MatchState, MatchEvents, CommandResult, MatchResults, Notify, MonsterSnapshot) line up between server and client. Expect two visible problems. On a "new Baseplate" with StreamingEnabled on, the boards may not stream in (M2). Any second MatchInit, from a rejoin or a late ClientReady, wipes the client's view of the towers (C1).
* **Public release: no.** C1 breaks the approved 60 s reconnect rule on the client side. Results of players who leave early are almost never saved (M1). Bandwidth and client part counts with 10 boards have not been measured (M4, M5). Live lobby→match teleports, MemoryStore and DataStore locking have never run. The balance rests on 4–6 simulation seeds and has known open risks (M6).

## Checked and OK (so nobody re-checks)

* Rojo mapping and every `require` path: `Logic/AI/init.luau`, `Config/init.luau` + JSON children, `Locale/init.luau`, client `init.client.luau` + `Controllers`, server `init.server.luau` + `Services`, and test specs/goldens under `ReplicatedStorage.Tests`.
* Remote contract. All C2S names have validators. S2C field names match what the client reads: `slots`, `players`, `you`, `firstWaveAt`, `time`, `public`, `private`, `nextWave` (= `Waves.describe` fields), `seq/ok/reason/data`, `results.players[*].{placement,stats,history,wavesSurvived,livesLeft}`, and lobby `boxes[*].{id,players,host,max,status}`. The one exception is C1.
* `:` versus `.` usage, and the order local functions are defined in: no problems found. A script also checked for local functions used before their definition.
* Security validators reject NaN, inf, non-integer cells, nested tables, long strings, wrong arities and unknown types. All game state goes through `Match.command`, keyed by `tostring(player.UserId)`. A client cannot act in another player's match or board.
* Golden vectors are current: the config hash in `tests/golden/waves.json` equals the current Waves+Monsters hash, and the Python waves regenerate identically. The Luau↔Python ports of Rng, Waves and Placement match line for line.
* I re-ran the AI spec scenarios in the Python port. After 6 minutes the single bots have 27–35 towers, so `> 5` holds. The 10-bot match ends at 2341 s game time.
* `tools/lint/luau_blocks.py src tests` reports 0 problems.
* Rules match the code: 20×20 grid, 50 lives, 60 s prep and interval, boss every 5th wave, identical seeded waves, start gold 100 = 10 × L1, identical prices per level, 75 % refund (shown and charged with the same formula), 5 s transport, 1/5/10/MAX, ALL = full price per living opponent, permanent income from sends, ledger-keyed income and wave bonus, transit to eliminated players vanishes, the D-TIE ranking, row placement that never charges invalid cells and stops at the first unaffordable one, and placement that can never block the path or trap a monster (anchor = target or cell).

---

## Critical

### C1. MatchInit `towers` payload shape mismatch: reconnecting players lose all towers on the client (verified by reading code)
* Server, `src/server/Services/MatchService.luau:132-150`, sends `towers = { [playerId] = { {id,x,y,element,level}, ... } }`. This is a dictionary of per-owner lists, and the entries carry no `owner`.
* Client, `src/client/Controllers/State.luau:399-406`, iterates `for _, t in p.towers do if t.owner then ...`. Here `t` is a per-owner list with no `.owner`, so nothing is restored. `onMatchInit` has already called `resetMatch()` (`State.luau:322-342, 388`), so every tower the client knew about is wiped.
* Triggers:
  1. Rejoin inside the 60 s window: `MatchService.tryRejoin` → `sendInit` (`MatchService.luau:606-624`).
  2. Any `ClientReady` that reaches a match server after `createMatch`: `init.server.luau:39-46` → `resendInit`. This is a normal race in live multiplayer: a slow client receives the queued MatchInit and tower events, then its own ClientReady triggers a second MatchInit that wipes them.
* Effect: own and opponent towers are invisible. The client grid is empty, so placement previews and the route are wrong. `InputController.selectAt` (`InputController.luau:191-199`) needs `State.towerAt`, so the player **cannot select, upgrade or sell existing towers**. Server state is fine, but for the player the reconnect rule is broken.
* Fix: on the client, `for owner, list in p.towers do for _, t in list do towerChanged(owner, {...}) end end`. Alternatively, send a flat list with `owner` from the server. Also restore `State.eliminated` from `players[you].eliminated` (see m4). Add a contract test that feeds `initPayload` output into `State.onMatchInit`.

## Major

### M1. Results of players who leave before the match ends are almost never saved, so "recorded exactly once" becomes "at most once" (verified)
* `ProfileService.recordMatch` (`ProfileService.luau:250-266`) falls back to `applyOffline` (`:226-248`) when the profile is not loaded on the match server. `applyOffline` returns without writing if `lockedByOther(old)`.
* Trigger: a forfeiting player, or an eliminated player who presses "Back to lobby" (`MatchService.luau:336-347, 563-582`), is teleported to a lobby. The lobby's `onPlayerAdded` immediately takes the session lock. When the match ends minutes later, the update is skipped silently.
* Effect: matchesPlayed, kills and so on are lost for every early leaver. Leaving before the end also avoids having a bad placement recorded.
* Fix: write results to a separate per-user inbox (its own DataStore key such as `r_<userId>_<matchId>`, or a MemoryStore queue). The lock owner merges the inbox on load and autosave, deduplicating through `lastMatchIds`.

### M2. Boards may not stream to clients (suspected; verify in Studio)
* `park()` moves the avatar to `PARK_CFRAME = (-800, 400, -800)` (`MatchService.luau:40, 90-97`). Boards sit at x 0..496, z 0..200 (`Layout.luau`), about 1250–1500 studs away. That is beyond the default `StreamingTargetRadius` of 1024.
* SETUP.md §2 says "create a new Baseplate". New places have `Workspace.StreamingEnabled = true`, and `default.project.json` does not set it.
* Effect: plates, grid lines, entrance and exit markers, and possibly the ground are never replicated. Client-created towers and monsters float in the void.
* Fix: set `StreamingEnabled = false` in the project file. Alternatively, set `player.ReplicationFocus` to the board area, or make the board models `ModelStreamingMode = Persistent`, and park the avatar near the boards.
* Related (minor): the Baseplate template's SpawnLocation stays at the origin, inside board slot 1. Players can spawn there instead of on `LobbySpawn`. SETUP.md should say to delete it too.

### M3. The test run will probably hit Roblox's script timeout (suspected)
* `testrunner/RunTests.server.luau` runs every spec in one thread without yielding.
* `AI.spec.luau:128-142` (6 × 3600 ticks) and `:144-158` (10-bot match, about 23 400 ticks × 10 boards; 18 s in the Python port) are heavy.
* With Studio's default script timeout (about 10 s without a yield), the run aborts with "Script timeout: exhausted allowed execution time", or that case fails.
* Fix: `task.wait()` every few hundred ticks inside long tests, and/or move the long AI simulations into an opt-in suite.

### M4. MonsterSnapshot bandwidth (verified arithmetic; measure in Studio)
* `MatchService.sendSnapshots` (`:184-216`) sends own board + viewed board at 10 Hz, 12 B per monster (`Snapshot.luau`).
* At the 300-alive cap that is 5 chunks × 776 B × 10 Hz × 2 boards ≈ **78 KB/s per player**, about 0.8 MB/s server egress with 10 players. That is above Roblox's practical ~50 KB/s per player, and unreliable packets will be dropped, which drops whole frames.
* Fix:
  * Send at 5 Hz when there are more than 64 monsters.
  * Pack x and y into 8 bits each (20 cells × 12).
  * Drop the u32 id in favour of a u16 per-board id.
  * Stream the viewed board only while it is on screen.

### M5. Client part and GUI counts with 10 boards (verified by reading; measure on a phone)
* BoardRenderer builds every tower of **every** board (`BoardRenderer.luau:62-99`).
* Each tower is 5–10 Parts plus a SurfaceGui with about 13 GuiObjects (`TowerModels.luau:43-125`).
* Full late-game mazes (171 towers per board, per BALANCE_REPORT) come to about 12 000 Parts and about 1 700 SurfaceGuis (~22 000 GuiObjects), plus up to 600 monster parts.
* Risk: phones and tablets, which are a target.
* Fix: build full models only for your own board and the viewed one, and use single-Part proxies (or nothing) elsewhere. Drop the SurfaceGui on non-own boards.

### M6. Balance risks for a *competitive* game (from the report and my own sim run; needs owner decisions and playtests)
* Sends rarely decide games. In 2p, sends cost defenders about 1–3 lives per game, and after about minute 25 they barely matter (BALANCE_REPORT §5.5, §6). Most matches are decided by the post-wave-30 wall, not by player interaction.
* Mono-element PvP is lopsided: 2p win rates are Air 0.78 and Water 0.22 (§5.3).
* AI ladder in FFA is not monotone. `docs/balance/AI.md` reports 10-AI FFA mean place Hard 7.25 versus Normal 5.25. My rerun (seed 11) placed Easy last, Beginner 8th and one Expert 9th. Solo survival is flat for Hard/Expert/Legendary (39.5 waves).
* Beginner AI survives about 20 waves solo, which is likely too strong for real beginners.
* Everything is based on 4–6 seeds with one maze family. Treat as provisional.

## Minor

Verified by reading code:

* **m1** `CameraController.luau:125-132, 148-169`: `overGui` uses `PlayerGui:GetGuiObjectsAtPosition`. That always returns the full-screen transparent `Root` frames from `Ui.screen` (`Ui.luau:324-342`), so **edge panning never fires**. Filter out non-`Active`/transparent roots, or test against real panels only.
* **m2** Results "New match" (`Results.luau:184-186`, `MatchService.luau:570`) behaves exactly like "Back to lobby". There is no matchmaking. "Rematch" in multiplayer waits up to 45 s (`POST_MATCH_SECONDS`) with the UI hidden and no feedback.
* **m3** The anti-juggle limit is fixed at spawn: `walkLimit = pathLenAtSpawn × 2.5 + 30` (`Board.luau:347`). If a maze is legitimately lengthened by more than about 2.5× while a monster is walking ("build any time"), that monster pays no bounty and moves 1.5× faster. Juggling is also only penalised, not prevented: a player can keep monsters walking indefinitely to avoid leaks. Recompute the limit relative to the current `dist` when the maze changes, and decide whether juggling should be prevented.
* **m4** `State.onMatchInit` resets `State.eliminated = false`. A spectator who reconnects gets build UI back; the server rejects the commands.
* **m5** In match servers the client starts in `mode = "lobby"`. LobbyUI and the tutorial show during the roster wait (up to about 40 s), and their buttons do nothing there.
* **m6** `MatchService.configFromJoinData` (`:710-733`): if the MemoryStore config read fails, the first arriving client's TeleportData decides roster, `ai`, `difficulty` and `matchId`. An attacker could kick real roster members back to the lobby, turn a multiplayer match into a solo-vs-Beginner match, or write forfeits into other users' profiles. Only use it in Studio, or sign the config.
* **m7** Solo-vs-AI wins count toward `wins` and `bestPlacement` (`ProfileService.luau:203-210`), so they can be farmed against a single Beginner bot. Keep the stats per mode.
* **m8** `incomingAttack` carries `from = attackerId` (`Match.luau:194`). The HUD hides it, but exploit clients can read it. This is allowed by the rule (type and count are hidden) but it is more than "discreet".
* **m9** `ClientReady` (1/s, burst 2) resends the full MatchInit, which includes all towers of all boards. That is a small server-bandwidth amplification per abusive client.
* **m10** A reconnect entry is written via `task.spawn` in `PlayerRemoving` (`MatchService.luau:597-599`, `ReconnectService.luau:59-67`). A very fast rejoin can reach the lobby before the entry exists, and the player then is not sent back.
* **m11** In Studio, a finished match blocks `canStartInProcess` for up to 45 s until `resolvePost` runs (`MatchService.luau:649-656, 420-434`).
* **m12** Tests that check little:
  * `Grid.spec` "routes are deterministic" compares two identical calls.
  * The `AI.spec` difficulty test only checks the names.
  * Nothing tests MatchService/SecurityService/client contracts, which is where C1 is.
  * Add a headless contract test that calls `initPayload` → `State.onMatchInit`, plus a validator fuzz test.

Suspected; verify in Studio:

* **s1** Server CPU is attacker-influenced. Healer aura is O(healers × monsters) every tick (`Board.luau:633-645`). Air chain scans all monsters per jump (`:598-626`). A Python stress test (maxed 171-tower maze, 110–160 sent Healers alive) took 2.4–4 ms per board-tick. That is 25–40 % of a core for 10 boards at 10 Hz in Python; Luau should be lower. Profile in Studio, and consider spatial buckets for the aura and chain searches.
* **s2** Splitter children are appended to `self.monsters` while `applyStatusEffects` and the chain loop iterate it with generalized iteration (`Board.luau:372-388`, used from `:608` and `:646`). Table growth during iteration is unspecified in Luau and may skip or revisit entries. Collect spawns into a pending list and append after the loops.
* **s3** `default.project.json` sets `Workspace.FilteringEnabled`. Rojo may warn about or reject this property, and it has no effect. Remove it.
