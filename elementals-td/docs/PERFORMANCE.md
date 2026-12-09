# Performance report

**No measurements exist yet.** Nothing has run in Roblox. The brief forbids declaring load tests passed from theory, so this file only lists the design budgets and what must be measured.

## Design choices that bound cost
* Monsters are tables, not Parts, on the server; no physics.
* Per tick (10 Hz) per board: one movement pass, towers only search when their cooldown has elapsed, candidate monsters come from per-cell buckets and a precomputed per-tower cell list.
* Route recomputation is a 400-cell BFS only on place/sell.
* Hard caps: 300 alive monsters per board, 600 alive+queued+in-transit, 50 per purchase.
* Network: monster snapshots 12 bytes/monster, chunks of ≤64 monsters (≤776 bytes) over UnreliableRemoteEvent, only for the boards a client views; state at 4 Hz; events batched per tick.
* Client: pooled monster parts (≤300 per board), bulk position updates, health bars only when zoomed in.

## Worst case to measure (per match server)
10 boards × 300 monsters × ~150 towers, 30+ minute matches, simultaneous "send to all" from every player.
Rough bandwidth estimate (to be confirmed): a client viewing two full boards receives ~600 × 12 B × 10 Hz ≈ 72 KB/s – likely too high for mobile; candidate mitigations: 5 Hz snapshots for the inspected board, delta encoding, lower cap.

## Measurements required before release (gate 9)
Server heartbeat time (MicroProfiler / Developer Console → Server Stats) for the worst case; server memory; per-client network receive (Developer Console → Network); client FPS on a low-end phone, a tablet and a PC. Record numbers and set budgets here.
