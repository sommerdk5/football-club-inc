# Known issues and limitations (9 Dec 2026)

Source: independent review (`REVIEW.md`) plus the workstreams' own reports. Fixed items are listed at the bottom.

## Open – must be solved before public release
| ID | Issue | Plan |
|---|---|---|
| REVIEW M1 | A player who leaves the match server before it ends (forfeit/eliminated → lobby) usually holds their profile lock in the lobby, so the match server skips saving their result. | Per-user results inbox (separate DataStore key) merged by whichever server owns the profile. |
| REVIEW M4 | Snapshot bandwidth at the 300-monster cap (~78 KB/s before the 5 Hz inspect change; still ~50+ KB/s for own full board). | Measure first; then smaller ids/positions, delta encoding, or a lower cap. |
| REVIEW M5 | All towers on all ten boards are rendered as full models – heavy on phones late game. | Full models only for own + inspected board; simple markers elsewhere. |
| REVIEW M6 | Balance: sends rarely decide games; 2-player mono-element imbalance (Air 78 % vs Water 22 %); AI order not monotone in 10-player FFA; Beginner AI likely too strong for new players. Based on 4–6 seeds. | Owner questions Q-ELEMENT-2P, Q-SENT, Q-PILEON; real playtest data. |
| — | Nothing has run in Studio; live teleport, MemoryStore, DataStore locking untested. | M1–M3 in PLAN.md. |
| — | No audio assets (system is silent until asset ids are filled in). | Q-AUDIO. |
| — | Settings (music/SFX volume) and "tutorial seen" are client attributes only, not saved. | Store in profile. |
| — | "New match" currently behaves like "Back to lobby". | Matchmake into a free box. |
| — | Only one map; logo not designed. | Phase 4/7. |
| — | 12 minor review items (edge panning dead code, juggle limit vs. legitimate mid-wave rebuilding, farmable solo wins, client-relayed teleport fallback, …). | See REVIEW.md "Minor". |

## Fixed after the review
* **C1** – rejoin lost all towers: server now sends a flat tower list with `owner` (`MatchService.initPayload`).
* **M2** – boards might not stream to clients: avatars are parked under the board field and `Workspace.StreamingEnabled` is off in the project. If you sync with `rojo serve` into an existing place, set Workspace → StreamingEnabled = false by hand (Rojo's plugin cannot change that property live).
* **M3** – test run could hit Roblox's script timeout: tests yield between cases and inside long simulations.
* **M4 (partly)** – the inspected opponent board is sent at 5 Hz instead of 10 Hz.
* Earlier integration fixes: chunked snapshot frames (no flicker), lobby box status field, six AI difficulty names, missing UI strings.
