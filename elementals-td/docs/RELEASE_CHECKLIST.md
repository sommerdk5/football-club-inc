# Release gates (brief §22) – status 10 Dec 2026

Nothing may be published until every gate is **Passed** with evidence and the owner has approved in writing.

| # | Gate | Status | Evidence needed |
|---|---|---|---|
| 1 | No known critical bugs | In progress – 91/91 tests green in Studio on 0af5cb3; two owner playtests (9–10 Dec) without crashes; QA round 2 no blockers | Studio test run + playtest log |
| 2 | No known exploits giving free currency or advantage | Partly designed (server authority, validation, ledger keys, rate limits) – untested | Exploit test session (manipulated remotes) |
| 3 | Maze system prevents blocking and trapping | Luau suite green in Studio (10 Dec); Python port verified; playtested | Luau suite green in Studio |
| 4 | Match economy correct | Luau suite green in Studio; simulations; playtested solo vs AI | Luau suite green; playtest |
| 5 | Multiplayer tested with several real clients | Not started | 2–10 real accounts in a published private place |
| 6 | Match results recorded correctly | Idempotent hand-off + per-match id in profile – untested | DataStore test in private place |
| 7 | Mobile and tablet tested in practice | Not started | Real phone + tablet sessions |
| 8 | Matches end correctly | Logic + unit tests written | Studio + live |
| 9 | Server load within documented limits | Not measured | MicroProfiler / Developer Console numbers in PERFORMANCE.md |
| 10 | All assets have clear rights | Code-built models only (D-MODELS); no audio yet (O-5 wants audio for public alpha) | Asset register |
| 11 | Current Roblox publishing requirements verified | Not started | Experience questionnaire / maturity label, Creator Hub settings |
| 12 | Independent reviewer approves the RC | Pre-RC review done 9 Dec (REVIEW.md): ready for a first Studio run, **not** for release; C1/M2/M3 fixed since | Review of the actual RC |

Rollback plan: see SETUP.md §8.
