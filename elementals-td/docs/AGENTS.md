# Development workstreams ("agents")

The brief asks for 14 specialised agents. The environment allows a handful of parallel AI sub-agents, all without a Luau runtime or Roblox Studio. The 14 responsibilities are therefore grouped into five parallel tracks with strictly separate file ownership, so no track can overwrite another's work. Every responsibility from brief §15 has an owner.

| Track | Brief agents covered | Owns (files) | Ran as |
|---|---|---|---|
| T1 Lead & Core | 01 Lead Architect, 02 Core Engine, 03 Maze & Pathfinding, 13 QA (unit tests), 10 Progression (rating maths) | `src/shared/{Config/init, Logic/*, Net/*, Locale/*}` except `Logic/AI`, `tests/` except `tests/golden`, `docs/` except `docs/balance` | Lead (main session) |
| T2 Server & Multiplayer | 05 Multiplayer & Lobby, 12 Security & Performance (server side), 10 Data (persistence), 08 (world build) | `src/server/**` | Parallel sub-agent |
| T3 Client | 07 UI/UX & Cross-platform, 08 3D & Environment (models), 09 Audio | `src/client/**` | Parallel sub-agent |
| T4 Balance & AI | 04 Balance & Economy, 06 AI Developer | `tools/balance/**`, `docs/balance/**`, `tests/golden/**`, `src/shared/Logic/AI/**`, `Config/AITemplates.json`, values in balance JSON | Parallel sub-agent |
| T5 Review | 14 Independent Reviewer | read-only; writes `docs/REVIEW.md` | Separate sub-agent after integration, given the code, not the other tracks' self-reports |

Not covered by any track today (need a human or later phase): 11 Cosmetics & Commerce (post-alpha by plan, no Robux products are created), real-device mobile testing, multi-client multiplayer tests, load tests, asset creation/licensing.

## Working rules
1. Contracts first: `docs/ARCHITECTURE.md`, `Net/Remotes.luau`, `Net/Snapshot.luau`, `Logic/Layout.luau` and the config schemas were fixed before parallel work started.
2. One owner per file. Cross-track changes are requested in the track's report and applied by the lead.
3. All balance values in versioned JSON; no magic numbers in engine code.
4. Nothing is reported as tested unless a test actually ran. Luau tests that have only been written are marked "written, not executed".
