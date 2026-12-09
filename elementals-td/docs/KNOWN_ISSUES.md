# Known issues and limitations (9 Dec 2026)

Source: independent review (`REVIEW.md`) plus the workstreams' own reports. Fixed items are listed at the bottom.

## Open – must be solved before public release
| ID | Issue | Plan |
|---|---|---|
| REVIEW M4 | Snapshot bandwidth: estimated worst case now ~39 KB/s per player (was ~78). Not measured. | Measure in Studio; proposed 7-byte monster record (-42 %) is ready to apply if needed. |
| REVIEW M6 | Balance: sends rarely decide games; 2-player mono-element imbalance (Air 78 % vs Water 22 %); AI order not monotone in 10-player FFA; Beginner AI likely too strong for new players. Based on 4–6 seeds. | Owner questions Q-ELEMENT-2P, Q-SENT, Q-PILEON; real playtest data. |
| — | Nothing has run in Studio; live teleport, MemoryStore, DataStore locking untested. | M1–M3 in PLAN.md. |
| — | No audio files yet: 11 music + 85 SFX must be produced by a composer/sound designer under a written rights contract and uploaded by AS Studio (AUDIO_PLAN.md §9). The system runs silently until then. | Owner commissions audio (O-5). |
| — | A reserved match server shuts down when its last human leaves: if every human disconnects (always the case in solo vs AI), the match is recorded as aborted and the 60 s reconnect cannot work. | Accepted for the alpha (D-SOLO-RECONNECT); revisit after the alpha. |
| — | If a match server crashes without a clean shutdown, results of players still in it are lost. | Periodic checkpoint to the inbox (post-alpha). |
| — | Element symbols are emoji and render differently per platform; ~340 level badges late game may be heavy on phones. | Replace with uploaded icons (needs artist); measure. |
| — | Balance retuning for O-1/O-2 in progress (baseline: Air 94 % vs Water 22 % in 2p; offensive play 0/66 FFA wins). | Track A. |
| — | Only one map; logo not designed. | Phase 4/7. |
| QA F-m2 | Splitter children ignore the 300 alive cap (up to ~900 per board); the client draws at most 300. | Design decision: cap/queue children (balance change) or raise the client cap (mobile cost). |
| QA F-M2 | Heal aura / chain / splash now use spatial buckets, but the worst case (hundreds of monsters inside one 5×5 area) is still quadratic. Not profiled. | Studio stress test with the MicroProfiler. |
| QA F-M1 | A rostered player who reaches the match server after the start (after the 30 s roster wait) is sent back to a lobby; they got an `aborted` result. | Accepted trade-off for a correct ranked flag. |
| — | 12 minor review items (edge panning dead code, juggle limit vs. legitimate mid-wave rebuilding, farmable solo wins, client-relayed teleport fallback, …). | See REVIEW.md "Minor". |

## Fixed on 9 Dec (QA track F, see QA_TRACK_F.md "Resolution")
* **F-M1** – teleport no-shows are left out of the match and recorded `aborted` (unranked); ranked is decided from the humans actually present.
* **F-M2** – heal aura, Air chain search and Fire splash de-duplication no longer scan every monster (behaviour-preserving).
* **F-M3** – an error in the tick that ends a match can no longer lose results; the hand-off is retried and also covered by abort and shutdown.
* **F-m1, F-m10, F-m16, F-m17, F-m19** – spawn burst after the alive cap; ranked flag when bots fail to load; results kept on lock loss; loading profiles released at shutdown; no silent `dev` data environment on live servers.

## Fixed on 9 Dec (tracks B–E)
* **M1** – results of early leavers: per-user results inbox, merged by the profile-lock owner; exactly once via match ids (MULTIPLAYER.md).
* **M5** – full tower models only for own + inspected board, one-part proxies elsewhere, pooled and rate-limited switching; adaptive low-quality mode.
* Settings and tutorial flag saved in the profile; mute toggles.
* "New match" auto-joins a free waiting box; client teleport data no longer trusted for rosters; lobby races (leave/configure during start, stuck teleports, restarted reserved servers).
* Edge panning works (m1).

## Fixed after the review
* **C1** – rejoin lost all towers: server now sends a flat tower list with `owner` (`MatchService.initPayload`).
* **M2** – boards might not stream to clients: avatars are parked under the board field and `Workspace.StreamingEnabled` is off in the project. If you sync with `rojo serve` into an existing place, set Workspace → StreamingEnabled = false by hand (Rojo's plugin cannot change that property live).
* **M3** – test run could hit Roblox's script timeout: tests yield between cases and inside long simulations.
* **M4 (partly)** – the inspected opponent board is sent at 5 Hz instead of 10 Hz.
* Earlier integration fixes: chunked snapshot frames (no flicker), lobby box status field, six AI difficulty names, missing UI strings.
