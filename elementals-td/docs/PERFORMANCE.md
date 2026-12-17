# Performance report

**No measurements exist yet.** Nothing has run in Roblox. The brief forbids declaring load tests passed from theory, so this file only lists the design budgets and what must be measured.

## Design choices that bound cost
* Monsters are tables, not Parts, on the server; no physics.
* Per tick (10 Hz) per board: one movement pass, towers only search when their cooldown has elapsed, candidate monsters come from per-cell buckets and a precomputed per-tower cell list.
* Route recomputation is a 400-cell BFS only on place/sell.
* Hard caps: 300 alive monsters per board, 600 alive+queued+in-transit, 50 per purchase.
* Network: monster snapshots **8 bytes/monster** (alpha Track 10; was 12), chunks of ≤100 monsters (≤808 bytes) over UnreliableRemoteEvent, only for the own board (10 Hz, 5 Hz above 150 monsters) and the inspected board (5 Hz); unchanged boards are not re-sent (0.4 s keep-alive); state at 4 Hz; events batched per tick. Returning to the own board now also stops the inspected stream.
* Client: see "Client budget" below (level of detail per board, pooled parts, one BulkMoveTo per frame, adaptive quality).

## Worst case to measure (per match server)
10 boards × 300 monsters × ~150 towers, 30+ minute matches, simultaneous "send to all" from every player.
Bandwidth estimate (to be confirmed): worst case per client is the own board at 150 monsters (10 Hz) plus an inspected board at 300 (5 Hz) ≈ 12.2 + 12.1 ≈ **24 KB/s** of snapshots (+ ~1–2 KB/s state/events), ≈ 35 packets/s; server egress ≈ 260 KB/s with 10 players. Before the 8-byte record: ≈ 36 KB/s and 55 packets/s. Details: "Alpha load analysis" below.

## Measurements required before release (gate 9)
Server heartbeat time (MicroProfiler / Developer Console → Server Stats) for the worst case; server memory; per-client network receive (Developer Console → Network); client FPS on a low-end phone, a tablet and a PC. Record numbers and set budgets here.

## Client budget (targets – to be MEASURED, not achieved)

Owner: client performance track. Everything below is a design target derived from reading the code; none of it has been measured. Fill the "measured" column from Studio (MicroProfiler, Developer Console → Memory/Render) and real devices before release.

### How the client bounds its cost (REVIEW M5)
* **Level of detail per board.** Full tower models (8–19 Parts by level since D-GFX-V1, was 5–16; ≤ 6 in low quality – see VISUAL_IDENTITY.md; one SurfaceGui with 4 objects shown only within 70 studs, one level badge from level 2) exist only for **my board** and the **inspected board** (State.viewing), plus a 4 s grace period for the board just left. Every other board shows **one Part per tower** in the element's silhouette (spire/diamond, dome/ball, block, upright ring/disc), tinted by level, no GUIs. Chosen over "outline only" because the overview of opponents' mazes is competitive information and costs one Part per tower.
* **No hitches when switching boards.** Tower data for all boards is always in State. Upgrades/downgrades are queued and processed with a per-frame budget (high: ≤ 32 towers and ≤ 1.5 ms; low: ≤ 12 and ≤ 1 ms). The old representation stays visible until the new one exists. Full models and proxies are pooled (unparented, reused with PivotTo); pools are capped (60 full models per element, 400 proxies) and destroyed when leaving the match. Own-board place/upgrade/sell is applied immediately.
* **Off-screen culling (alpha).** Every 0.1 s the camera's ground footprint (four viewport corner rays) is compared with each live board (+12 studs). A board outside it gets no per-frame movement (no BulkMoveTo entries, no pose) and no monster picks; its rigs snap to their target when it comes back. While inspecting an opponent, the own board (still streamed) is usually culled, halving the per-frame monster work.
* **Monsters.** One code-built rig per monster (`MonsterModels`: 2–5 Parts, bosses 7–8; low quality 1–3, bosses 3–4) + one gold ground ring per boss, pooled per type and quality variant (a board that is no longer viewed returns its rigs immediately; the surplus above 120 / 80 free rigs is destroyed 3 per frame after 10 s). At most 32 new rigs are built per snapshot (a huge wave fills in over a few snapshots). The rig's root is anchored and the other pieces are welded to it, so all monsters are moved with **one `workspace:BulkMoveTo` per frame with one entry per monster**; rigs that reached their interpolation target are skipped until the next snapshot, except floating types (Air elemental, Storm beast) that bob in high quality. Facing is computed per snapshot, not per frame. Fallback if welded pieces do not follow BulkMoveTo in Studio: `MonsterModels.WELDED = false` (pieces anchored and added to the same BulkMoveTo, k entries per monster).
* **No per-frame allocations** in the render step: reused arrays for BulkMoveTo, pooled monster records, no closures/tables per frame (CFrame values for moved parts are unavoidable). Health bars (pooled BillboardGuis) update at snapshot rate only, only on the focused board, only when zoomed in (bosses always).
* **Attack cues** (cosmetic; AttackCues + ElementFx, alpha Track 2): only the focused board, scan ≤ 10 Hz, ≤ 10 cues per scan; effects come from a fixed pool of **96 Parts plus 5 particle emitters** created at start, with particles capped at **140/s**. Each cue turns the firing tower's head piece towards its target (one CFrame write per cue). Low quality: no bolts and no aiming, only a tiny muzzle flash, scan ≤ 5 Hz, ≤ 5 per scan.
* **Tower idle animation** (Track 2, `TowerModels.animate`, driven by AttackCues): 30 Hz, at most **160 parts per update** in one BulkMoveTo, focused board only, high quality only; gated by `BoardRenderer.animAllowed()` (tier + camera zoom) and `BoardRenderer.boardVisible(slot)` (not while culled).
* **Route line**: merged straight runs (one Part per straight segment); redrawn only when the route, its colour or the quality changes (previously redrawn on every snapshot while the mouse was off the board).
* `CastShadow = false` on every client-created Part (towers, proxies, monsters, cues, route).

### Adaptive quality (`src/client/Controllers/Quality.luau`)
Three tiers since the alpha (Track 10): **high**, **medium**, **low**. `Quality.low` keeps its meaning (true only on low), so model/cue code is unchanged; medium only cuts budgets.
* **Start tier**: override attribute `ETD_Quality = "high" | "medium" | "low"` (nil/"auto" = automatic); else phone (touch without mouse, min(viewport) < 600 px) → low; tablet (touch without mouse, larger) → medium; else high.
* **Step down** (automatic tiers only, during a match after a 6 s warm-up): high → medium when the averaged frame time (≈1 s EMA of Heartbeat dt) stays above **20 ms** for 4 s; medium → low above **25 ms** for 4 s; 3 s settle after each step. One-way per session (no flapping).
* **Budgets** (`Quality.budget`): health bars 60 / 40 / 24; status particles + shield bubbles 40 / 16 / 0; monster gait (`MonsterModels.pose`, focused board only) up to camera distance 140 / 110 / – studs; floating bob and tower idle animation high only (`Quality.extras()`).
* **Low quality changes**: attack cues reduced to muzzle flashes; reduced tower (≤ 6 Parts, no head) and monster rigs; SmoothPlastic instead of Glass on monsters and instead of Neon on boss rings; shield shown as an opaque colour shift instead of transparency; opaque, thinner route line; ≤ 24 health bars instead of 60; level badges only on my board; SurfaceGui/badge draw distances 50/150 instead of 70/175; smaller tower-LOD budget; fewer spare monster rigs kept.
* **Diagnostics**: `workspace.ETD_Client` carries attributes `FrameMs`, `Quality`, `Tier`, `Reason` (`override`, `smallTouch`, `tablet`, `slowFrames`, `default`), `FullTowers`, `ProxyTowers`, `Monsters`, `Cues` (live attack effects, alpha), `TowerQueue`, `FreeMonsterParts`, refreshed every 2 s (client-side only).

### Targets (to measure)
| Metric | Target | Where to measure | Measured |
|---|---|---|---|
| Client frame time, PC, 10 boards late game (≈171 towers each, 300 monsters on own + inspected) | ≤ 16.7 ms (60 FPS) | MicroProfiler / `FrameMs` | – |
| Client frame time, mid-range phone, same scene, low quality | ≤ 33 ms (30 FPS), no frame > 100 ms when switching boards | device + `FrameMs` | – |
| Render step `ETD_Monsters` (monsters + cues + LOD queue) | ≤ 2 ms PC, ≤ 4 ms phone | MicroProfiler label `ETD_Monsters` | – |
| Client-created Parts, 10 boards late game | High: ≈ 2 700 (2 full boards, ~8 Parts per tower on average – mostly low-level maze walls) + ≈ 1 400 proxies + ≤ 600 monster rigs × ~4 ≈ 2 400 + 100 fx (alpha: 96-Part effect pool) ≈ **6 600**. Low: ≈ 1 700 + 1 400 + ≈ 1 200 + 100 ≈ **4 400** (code-built models, Dec 9; was ≈ 4 000 with one-part monsters) | `workspace.ETD_Client` descendants | – |
| Client GUI objects on towers | ≈ 342 × 8 (2 boards; only badges render at default zoom) (was ≈ 22 000) | Developer Console → Memory → Gui | – |
| Hitch when switching the inspected board | no frame > 50 ms PC / 100 ms phone; full detail within ≈ 0.5 s | MicroProfiler | – |
| Client memory after a 45 min match | no growth after the first 10 min (pools capped) | Developer Console → Memory | – |
| Network receive per client (server-side, REVIEW M4) | ≤ 50 KB/s (estimate after alpha: ≤ 26 KB/s) | Developer Console → Network | – |
| Client scenery Parts (Track 1 `Environment`) | record per tier; counted in the Parts total above | attribute `Parts` on the `ETD_Env` folder (client) | – |
| Snapshot packet size | ≤ 900 B (max 808 B by construction) | spec `Misc.spec` + Network tab | – |
| Ping on 4G phone during a big wave | ≤ 250 ms, no rising trend | Developer Console → Network / Stats | – |

Test scene: 10-player solo-vs-AI match (9 Legendary bots) run past wave 30, a second client sending MAX of a cheap monster to the test player, flicking between opponents in the Players panel every second for 30 s, on a PC and on the slowest supported phone.

## Alpha load analysis (Track 10, 11 Dec – estimates, NOT measurements)

Scenario: 10 players, ~171 towers per board, 300 alive monsters per board (the cap), late game.

### Network (per client)
| Stream | Rate | Bytes/frame (8 B record) | KB/s now | KB/s before (12 B) |
|---|---|---|---|---|
| Own board, 150 monsters | 10 Hz | 2 × 8 header + 1 200 = 1 216 | 12.2 | 18.2 |
| Own board, 300 monsters (busy) | 5 Hz | 3 × 8 + 2 400 = 2 424 | 12.1 | 18.2 |
| Inspected board, 300 monsters | 5 Hz | 2 424 | 12.1 | 18.2 |
| MatchState + events | 4 Hz + per tick | – | ~1–2 | ~1–2 |
| **Worst case** (own 150 @10 Hz + inspected 300) | | | **≈ 26** | ≈ 38 |

Packets: ≤ 35/s per client (was 55). Largest packet 808 B (limit ~900). Other boards are never streamed (opponent overview uses tower proxies + 4 Hz public state). Server egress with 10 clients ≈ 260 KB/s. Not yet changed (Track 6 proposal, see `docs/alpha/10_mobile_performance.md`): own board at 5 Hz while the player inspects someone else.

### Server CPU (per match server)
* Simulation (10 Hz): 3 000 monsters moved per tick (~1 µs each ≈ 3 ms per tick), tower searches only on cooldown (~3 000/s, bucketed) ≈ 3–6 ms per second. Estimated total < 10 % of one core; to be confirmed with MicroProfiler.
* Snapshots: encoding is shared per board per frame across viewers; ≤ 10 boards × 300 monsters × 10 Hz; `MonsterStats.codeFor` now runs once per monster (cached, QA MN-3) instead of ~30 000 times/s.

### Client CPU / parts (worst case: own + inspected board full)
* Monster render step: with culling usually one board on screen → ~300 BulkMoveTo entries per frame, ~1.5 µs Lua per rig + ~1 µs for the gait pose on the focused board ≈ 0.75 ms PC, ≈ 3 ms on a mid-range phone (low tier: no pose, no bob, fewer parts). Budget ≤ 2 ms PC / ≤ 4 ms phone.
* Snapshot decode: one table per monster per snapshot (≤ 4 500 tables/s) – acceptable GC load; placement-preview anchors are now cached per snapshot and de-duplicated (was ~600 tables per pointer move / snapshot), and the preview re-check on snapshots is limited to 5 Hz.
* Parts: as in the table above (≈ 6 600 high / ≈ 4 400 low) plus the client scenery of Track 1 (read the `Parts` attribute of the `ETD_Env` folder), Track 2's 96-Part effect pool and Track 3's new rigs – recount in Studio.

### Device test scenarios
See `docs/alpha/10_mobile_performance.md` → "Device test scenarios" (Studio Device Emulator and physical phone/tablet with pass criteria for FPS, memory, ping and readability).

## D-GFX-V1 graphics upgrade (17 Dec, estimates from code; not measured in Studio)
* Full tower models: 8–19 Parts (was 5–16); a mixed late-game maze averages ~16 Parts per tower (was ~12). Own + inspected board with 120 towers each: ~3,900 Parts high/medium (was ~2,900); low quality unchanged (≤ 6 per tower).
* L10 sparkles (one ParticleEmitter per L10 tower, Rate 2, life 1–1.6 s): **own board only, high tier only** (`TowerModels.applyLevel(..., sparkle)`, passed by `BoardRenderer.realize`); a tier change re-applies the own board. Worst case 171 L10 towers ≈ 450 live particles.
* At most **one** grace board keeps full models after switching the inspected board (`BoardRenderer` view change clears older grace entries).
* Board (server, all devices): 92 Parts per board (was 63), ~931 per match server (was ~637). StreamingEnabled stays off; static anchored parts, well under 1 MB.
* To watch in Studio: z-fighting of the 0.01-stud layers (row stripes vs grid lines, entrance/exit tile vs Neon inset) at zoom 190 on a phone; Water towers have up to 3 translucent parts each (Glass dome, flowing ring, L10 halo) – if a Water-heavy maze drops frames on a tablet, make the ring and halo opaque.
