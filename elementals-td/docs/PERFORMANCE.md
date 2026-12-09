# Performance report

**No measurements exist yet.** Nothing has run in Roblox. The brief forbids declaring load tests passed from theory, so this file only lists the design budgets and what must be measured.

## Design choices that bound cost
* Monsters are tables, not Parts, on the server; no physics.
* Per tick (10 Hz) per board: one movement pass, towers only search when their cooldown has elapsed, candidate monsters come from per-cell buckets and a precomputed per-tower cell list.
* Route recomputation is a 400-cell BFS only on place/sell.
* Hard caps: 300 alive monsters per board, 600 alive+queued+in-transit, 50 per purchase.
* Network: monster snapshots 12 bytes/monster, chunks of ≤64 monsters (≤776 bytes) over UnreliableRemoteEvent, only for the boards a client views; state at 4 Hz; events batched per tick.
* Client: see "Client budget" below (level of detail per board, pooled parts, one BulkMoveTo per frame, adaptive quality).

## Worst case to measure (per match server)
10 boards × 300 monsters × ~150 towers, 30+ minute matches, simultaneous "send to all" from every player.
Rough bandwidth estimate (to be confirmed): a client viewing two full boards receives ~600 × 12 B × 10 Hz ≈ 72 KB/s – likely too high for mobile; candidate mitigations: 5 Hz snapshots for the inspected board, delta encoding, lower cap.

## Measurements required before release (gate 9)
Server heartbeat time (MicroProfiler / Developer Console → Server Stats) for the worst case; server memory; per-client network receive (Developer Console → Network); client FPS on a low-end phone, a tablet and a PC. Record numbers and set budgets here.

## Client budget (targets – to be MEASURED, not achieved)

Owner: client performance track. Everything below is a design target derived from reading the code; none of it has been measured. Fill the "measured" column from Studio (MicroProfiler, Developer Console → Memory/Render) and real devices before release.

### How the client bounds its cost (REVIEW M5)
* **Level of detail per board.** Full tower models (5–16 Parts by level, ≤ 6 in low quality – see VISUAL_IDENTITY.md; one SurfaceGui with 4 objects shown only within 70 studs, one level badge from level 2) exist only for **my board** and the **inspected board** (State.viewing), plus a 4 s grace period for the board just left. Every other board shows **one Part per tower** in the element's silhouette (spire/diamond, dome/ball, block, upright ring/disc), tinted by level, no GUIs. Chosen over "outline only" because the overview of opponents' mazes is competitive information and costs one Part per tower.
* **No hitches when switching boards.** Tower data for all boards is always in State. Upgrades/downgrades are queued and processed with a per-frame budget (high: ≤ 32 towers and ≤ 1.5 ms; low: ≤ 12 and ≤ 1 ms). The old representation stays visible until the new one exists. Full models and proxies are pooled (unparented, reused with PivotTo); pools are capped (60 full models per element, 400 proxies) and destroyed when leaving the match. Own-board place/upgrade/sell is applied immediately.
* **Monsters.** One code-built rig per monster (`MonsterModels`: 2–5 Parts, bosses 7–8; low quality 1–3, bosses 3–4) + one gold ground ring per boss, pooled per type and quality variant (a board that is no longer viewed returns its rigs immediately; the surplus above 120 / 80 free rigs is destroyed 3 per frame after 10 s). At most 32 new rigs are built per snapshot (a huge wave fills in over a few snapshots). The rig's root is anchored and the other pieces are welded to it, so all monsters are moved with **one `workspace:BulkMoveTo` per frame with one entry per monster**; rigs that reached their interpolation target are skipped until the next snapshot, except floating types (Air elemental, Storm beast) that bob in high quality. Facing is computed per snapshot, not per frame. Fallback if welded pieces do not follow BulkMoveTo in Studio: `MonsterModels.WELDED = false` (pieces anchored and added to the same BulkMoveTo, k entries per monster).
* **No per-frame allocations** in the render step: reused arrays for BulkMoveTo, pooled monster records, no closures/tables per frame (CFrame values for moved parts are unavoidable). Health bars (pooled BillboardGuis) update at snapshot rate only, only on the focused board, only when zoomed in (bosses always).
* **Attack cues** (cosmetic): only the focused board, scan ≤ 10 Hz, ≤ 10 cues per scan, fixed pool of 40 Parts created at start, 0.12 s lifetime. Each cue turns the firing tower's head piece towards its target (one CFrame write per cue). Low quality: no bolts and no aiming, only a tiny muzzle flash, scan ≤ 5 Hz, ≤ 5 per scan.
* **Route line**: merged straight runs (one Part per straight segment); redrawn only when the route, its colour or the quality changes (previously redrawn on every snapshot while the mouse was off the board).
* `CastShadow = false` on every client-created Part (towers, proxies, monsters, cues, route).

### Adaptive quality (`src/client/Controllers/Quality.luau`)
* **Low** when: LocalPlayer attribute `ETD_Quality = "low"` (`"high"` forces high); or touch without mouse and min(viewport) < 600 px (phone); or the averaged frame time (≈1 s EMA of Heartbeat dt) stays above **20 ms** for 4 s during a match after a 6 s warm-up. Auto-low is one-way per session (no flapping).
* **Low quality changes**: attack cues reduced to muzzle flashes; reduced tower (≤ 6 Parts, no head) and monster rigs; SmoothPlastic instead of Glass on monsters and instead of Neon on boss rings; shield shown as an opaque colour shift instead of transparency; opaque, thinner route line; ≤ 24 health bars instead of 60; level badges only on my board; SurfaceGui/badge draw distances 50/150 instead of 70/175; smaller tower-LOD budget; fewer spare monster rigs kept.
* **Diagnostics**: `workspace.ETD_Client` carries attributes `FrameMs`, `Quality`, `Reason`, `FullTowers`, `ProxyTowers`, `Monsters`, `Cues`, `TowerQueue`, `FreeMonsterParts`, refreshed every 2 s (client-side only).

### Targets (to measure)
| Metric | Target | Where to measure | Measured |
|---|---|---|---|
| Client frame time, PC, 10 boards late game (≈171 towers each, 300 monsters on own + inspected) | ≤ 16.7 ms (60 FPS) | MicroProfiler / `FrameMs` | – |
| Client frame time, mid-range phone, same scene, low quality | ≤ 33 ms (30 FPS), no frame > 100 ms when switching boards | device + `FrameMs` | – |
| Render step `ETD_Monsters` (monsters + cues + LOD queue) | ≤ 2 ms PC, ≤ 4 ms phone | MicroProfiler label `ETD_Monsters` | – |
| Client-created Parts, 10 boards late game | High: ≈ 2 700 (2 full boards, ~8 Parts per tower on average – mostly low-level maze walls) + ≈ 1 400 proxies + ≤ 600 monster rigs × ~4 ≈ 2 400 + 100 fx ≈ **6 600**. Low: ≈ 1 700 + 1 400 + ≈ 1 200 + 100 ≈ **4 400** (code-built models, Dec 9; was ≈ 4 000 with one-part monsters) | `workspace.ETD_Client` descendants | – |
| Client GUI objects on towers | ≈ 342 × 8 (2 boards; only badges render at default zoom) (was ≈ 22 000) | Developer Console → Memory → Gui | – |
| Hitch when switching the inspected board | no frame > 50 ms PC / 100 ms phone; full detail within ≈ 0.5 s | MicroProfiler | – |
| Client memory after a 45 min match | no growth after the first 10 min (pools capped) | Developer Console → Memory | – |
| Network receive per client (server-side, REVIEW M4) | ≤ 50 KB/s | Developer Console → Network | – |

Test scene: 10-player solo-vs-AI match (9 Legendary bots) run past wave 30, a second client sending MAX of a cheap monster to the test player, flicking between opponents in the Players panel every second for 30 s, on a PC and on the slowest supported phone.
