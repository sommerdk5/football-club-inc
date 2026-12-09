# Elementals TD – Technical Architecture

Status: Phase 0 baseline, 8 Dec 2026. Owner: Agent 01 (Lead Architect).
Everything here is a reversible technical decision unless it restates one of the 75 approved design decisions.

## 1. Principles

1. **Server authority.** The server owns gold, income, lives, placement, upgrades, sales, attacks, damage, elimination and results. Clients send *intents* only.
2. **Pure core.** All game rules live in `src/shared/Logic` as plain Luau with no Instances, services or `wait`. The same modules run on the Roblox server, in the client (for previews only), in the Luau test suite, and are mirrored by the Python balance tools.
3. **Data-driven balance.** Every tunable number is in `src/shared/Config/*.json`. Rojo turns each JSON file into a ModuleScript; Python reads the same files. Changing balance never requires engine edits.
4. **Deterministic simulation.** Fixed timestep (`Match.tickRate` = 10 Hz), deterministic RNG (Park–Miller), deterministic iteration order (join order, placement order, monster id), deterministic tie-breaks.
5. **No physics for monsters.** Monsters are table entries. The server never creates a Part per monster; clients render them from compact snapshots.

## 2. Repository layout

```
elementals-td/
  default.project.json      Rojo: the game place
  test.project.json         Rojo: the test place (shared code + tests)
  rokit.toml                pinned tools (rojo, luau, selene, stylua)
  src/shared/               -> ReplicatedStorage.Shared
    Config/                 init.luau facade + *.json balance/rule tables
    Logic/                  pure rules: Grid, Placement, Board, Match, Waves, Combat, TowerStats, Rng, Layout, Rating, AI/
    Net/                    Remotes.luau (contract), Snapshot.luau (binary codec)
    Locale/                 Locale.t(key, params) + en.luau
  src/server/               -> ServerScriptService.Server
    init.server.luau        boot: decides Lobby mode vs Match mode
    Services/               LobbyService, MatchService, SecurityService, ReconnectService, ProfileService, WorldBuilder
  src/client/               -> StarterPlayerScripts.Client
    init.client.luau        boot
    Controllers/            Camera, Input, BoardRenderer, Hud, TowerMenu, MonsterShop, OpponentPanel, Results, Lobby, Audio, Tutorial
  tests/                    Luau specs + tiny runner (runs in Studio via test.project.json)
  tools/balance/            Python: tower generator, reference simulation, balance reports, golden vectors
  docs/                     all documentation
```

## 3. Module boundaries (service names from brief §17)

| Brief name | Where it lives | Notes |
|---|---|---|
| GridService / PathfindingService | `Logic/Grid.luau`, `Logic/Placement.luau` | Pure; server and client previews share code |
| TowerService | `Logic/Board.luau` (place/upgrade/sell), `Logic/TowerStats.luau` | |
| MonsterService / CombatService | `Logic/Board.luau` (step), `Logic/Combat.luau` | |
| WaveService | `Logic/Waves.luau` + wave clock in `Logic/Match.luau` | |
| EconomyService | `Board.credit/spend` + ledger in `Board`, settlement in `Match` | |
| AttackService | `Match.sendMonsters` + transit in `Match` | |
| MatchService | `server/Services/MatchService.luau` (Roblox wrapper) + `Logic/Match.luau` (rules) | |
| LobbyService | `server/Services/LobbyService.luau` | |
| AIService | `Logic/AI/*` (controllers plugged into Match) | |
| SpectatorService | part of MatchService (eliminated players keep receiving state) | |
| ReconnectService | `server/Services/ReconnectService.luau` | |
| SecurityService | `server/Services/SecurityService.luau` | validation + rate limits |
| ProfileService / ProgressionService / RankingService / CosmeticService | `server/Services/ProfileService.luau` (alpha: stats only), `Logic/Rating.luau` | XP/rank/cosmetics are post-alpha (brief §19 phases 6–7) |

## 4. Core rules implemented by the Logic layer

### 4.1 Grid and movement (Decisions 4, 13, 18)
* 20×20 cells, 1-based `(x, y)`, index `(y-1)*20 + x`. Entrance `(10,1)`, exit `(11,20)` (180° symmetric), both permanently unbuildable.
* 4-directional movement, every step costs 1. No diagonals → no squeezing between diagonally adjacent towers, and the route is exactly what the player sees.
* One BFS from the exit gives a distance field for the whole board (400 cells, recomputed only when a tower is placed or sold).
* A monster on cell `c` steps to a neighbour with `dist = dist[c] - 1`. Tie-break: keep heading, else S, E, W, N. Identical mazes ⇒ identical routes.

### 4.2 Placement validity (server authority; client uses it for previews)
A tower may go on cell C only if: in bounds; not entrance/exit; no tower; no live monster is on C or committed to step into C; the entrance still reaches the exit; and every live monster's anchor (its committed target cell, else its current cell) still reaches the exit.
Consequences: monsters can never be trapped, never teleport, and a route change only takes effect at the next cell boundary.

### 4.3 Row placement transaction (D-ROW)
Cells in drag order (straight line along the dominant drag axis, ≤ 20 cells). Each cell is checked against the state left by the previous ones. Invalid cells are skipped and never charged; the row stops at the first cell the player cannot afford. The server returns a per-cell result list.

### 4.4 Anti maze-juggling (D-JUGGLE)
Each monster records how far it has walked. Its limit is `pathLengthAtSpawn × 2.5 + 30` cells. Past the limit the monster is *juggled*: it moves 50 % faster and pays no kill bounty. Selling also loses 25 % of the investment. Together these remove the incentive to stall monsters by repeated sell/rebuild.

### 4.5 Waves, income and settlement (Decisions 6, 7, 9, 12, 33–35, 68)
* Wave *n* starts at `60 + (n−1)·60` s. Waves never wait for the previous one to be cleared.
* **Income settlement:** income for wave *n−1* is paid at the instant wave *n* starts, once, to every player still alive, keyed `income:<n-1>` in the board's ledger (double payment impossible).
* **Wave-clear bonus:** when every monster of wave *n* on a board has been killed or has leaked, the board gets `(5 + 2n) × killed/spawned`, keyed `waveClear:<n>`.
* Kill bounty is paid to the board owner at the moment of the kill.
* All players get identical waves: `Waves.generate(n, matchSeed)`.

### 4.6 Attacks (Decisions 2, 3, 22–24, 40)
* Quantity 1, 5, 10 or MAX. MAX = as many as the player can afford, capped at `maxPerPurchase` (50) and by target capacity.
* "All opponents" costs full price per living opponent; income bonus is granted per copy sent.
* Income bonus is added to income immediately at purchase (paid out at the next wave start).
* Monsters arrive 5 s later. The target gets a warning with no type or count.
* Capacity: a target board can hold at most `maxQueuedPerBoard` (600) monsters alive + queued + in transit; a purchase is reduced so the player is never charged for monsters that cannot be delivered.
* D-TRANSIT: if the target is eliminated during transport, the monsters vanish, no refund (income already granted).

### 4.7 Elimination and placement (D-TIE)
Evaluated once per tick after all boards have stepped. Players reaching 0 lives in the same tick are ordered: forfeits last; then higher remaining lives (least overkill); then higher income; still equal ⇒ shared placement. If the last players all fall in the same tick, the best of them wins (or they share 1st).

### 4.8 Disconnects (Decision 62, D-RECONNECT)
A disconnected player's board keeps defending for 60 s. Rejoin within 60 s restores control. After 60 s the player forfeits (eliminated, reason `disconnected`). Choosing "back to lobby" while alive forfeits immediately (reason `left`).

### 4.9 End of match
* Solo survival (one player): ends when the player is eliminated; result = waves survived.
* A match ends when ≤ 1 player is alive, or when no human is alive any more (so a human never waits for bots).
* `Match.takeResultsOnce()` returns results exactly once, so persistence can never record a match twice.

## 5. Networking contract (`src/shared/Net/Remotes.luau`)

Client → server: `LobbyJoinBox(boxId)`, `LobbyLeaveBox()`, `LobbyStart()`, `LobbyStartSolo({ai, difficulty})`, `MatchCommand({seq, type, ...})`, `MatchPostChoice(choice)`, `ClientReady()`.

`MatchCommand` payloads (validated field by field by SecurityService before `Match.command`):

| type | fields |
|---|---|
| `place` | `x, y` integers 1..20, `element` ∈ Fire/Water/Earth/Air |
| `placeRow` | `x1, y1, x2, y2` integers 1..20, `element` |
| `upgrade` / `sell` | `x, y` |
| `send` | `monster` id string, `quantity` ∈ {1,5,10,"MAX"}, `target` player id string or `"ALL"` |

Server → client: `LobbyState`, `MatchInit`, `MatchEvents` (batched each tick, already filtered per recipient), `MatchState` (4 Hz: public state for all, private gold only for the owner, next-wave description), `CommandResult({seq, ok, reason, data})`, `MatchResults`, `Notify`, and unreliable `MonsterSnapshot(buffer)` at 10 Hz containing only the boards the client is currently viewing (own board + the inspected one).

Player ids inside a match are `tostring(UserId)`; bots are `"bot1".."bot9"`.

Added 9 Dec: `LobbyConfigureBox({ai = {difficulty…}})` (host adds AI fillers), `SaveSettings` / `ProfileSettings` (audio volumes, mutes, tutorial flag). `LobbyState` boxes carry `bots`, `humans`, `ranked`; `MatchInit` and `MatchResults` carry `ranked`. Full lobby/AI/ranked/results flow: `MULTIPLAYER.md`.

## 6. Place topology (Decisions 26, 62, 63, brief §8)

One place file, two runtime modes decided at boot:
* **Lobby mode** (normal public servers): arena, ten match boxes, solo entry.
* **Match mode** (reserved servers created with `TeleportService:ReserveServer`): one match per server ⇒ matches are isolated from each other and from the lobby.

Flow: host starts → lobby reserves a server, teleports the box's players with `TeleportOptions.ReservedServerAccessCode` and teleport data `{matchId, roster, mode, ai}`. The match server waits up to 30 s for the roster, then starts (absent players count as disconnected).
Reconnect: the lobby stores `matchId → accessCode` and `userId → matchId` in a MemoryStore with a TTL; a player who lands back in a lobby within the grace period is teleported back.
**Studio fallback:** `TeleportService` does not work in Studio, so in Studio the lobby runs the match in-process on the same server (same MatchService code). This is what local testing uses.

## 7. Client architecture

Controllers are plain modules started by `init.client.luau`. The client never decides anything: it renders server state, shows previews computed with the shared `Placement.check` against its last known state, and sends intents. The camera is an RTS-style angled top-down camera (`CameraType.Scriptable`); the avatar is parked and hidden during matches (Decision 36). Touch: one finger tap = place/select, one-finger drag from a selected tower button = row placement, two fingers = pan/zoom; camera drag and placement are separate gestures (brief §9).

## 8. Persistence (alpha scope)

Results reach the profile exactly once through either a direct write (this server holds the lock) or a per-user results inbox merged by the lock owner; see `MULTIPLAYER.md`.


`ProfileService` uses DataStoreService with session locking via `UpdateAsync`, a schema `version` field with migrations, retry with backoff, and per-match idempotency (`lastMatchIds` ring buffer) so a match result is applied at most once. Datastore names carry an environment suffix (`_dev`, `_test`, `_prod`) from a server attribute so dev/test/prod data never mix. Only gameplay statistics are stored; no personal data.

## 9. Performance approach

* Monsters: tables on the server, 12-byte records in snapshots (last byte = hpCode for the client's exact max HP, `Logic/MonsterStats.luau`), only for viewed boards. Client renders with pooled simple parts per monster.
* Towers: per-tower precomputed list of cells in range; only towers whose cooldown elapsed search; monsters bucketed by cell once per tick.
* Hard caps: `maxAlivePerBoard` 300, `maxQueuedPerBoard` 600, `maxPerPurchase` 50.
* Budgets are **not yet measured**. See `docs/PERFORMANCE.md`; numbers must come from real Studio/live measurements.
