# The big alpha update (11–24 Dec 2026) – plan and track rules

**Base:** commit `b1d5c11`. That base includes:
- the three uploaded original sounds
- the upcoming-waves panel
- the glyph fixes
- the code-built models
- 93 specs

**Live Roblox version:** stays untouched until the owner has tested and approved the new version.

**Delivery:** one combined, QA-checked commit plus a single ZIP link. There are no intermediate ZIPs for the owner.

## Status at the start (analysis)

**Works and verified in Studio by the owner (9–10 Dec):**
- lobby, including the walkable pads
- solo vs AI
- build, upgrade and sell
- sends and waves
- the 91/91 test suite
- the new visuals: models, status effects, boss bar and monster card

**Not verified yet:**
- live reserved servers, teleport and reconnect
- the DataStore on a published server
- multiplayer with 2–10 real players
- phone and tablet
- performance with 10 players
- the publishing questionnaire

**Balance** (round 2, simulation only):
- Air is weak on long mazes.
- The all-four mix is strongest (80 %).
- Offence is weak in 4–10 FFA.
- See `docs/balance/BALANCE_REPORT.md`.

**Binding rules:**
- The 75 decisions in `docs/DECISIONS_75.md`, plus O-1..O-6 and the D-* entries in `docs/DECISION_LOG.md`.
- Key D-* decisions:
  - D-OWNER-FINAL: KASStudio owns the game.
  - D-MODELS: models are code-built and original.
  - D-AUDIO-MINI: a minimal audio pack is the floor.
  - D-BAL-R2.
- No pay-to-win (GDD: lives, gold, income, stronger towers or monsters and the like are never sold).
- Robux is cosmetics only (D46).

## Common rules for every track (mandatory)

1. **Preserve what works.**
   - Do not rewrite a working system. Extend or fix it.
   - Do not remove features.
   - Do not change core game rules (maze, economy rules, attack-the-weakest, ranked rules, wave rules). Value tuning by Track 5 is allowed.
   - A rule change needs the owner: write it as a proposal in your report.
2. **File ownership.**
   - Only edit files that your track owns (table below).
   - If you need a change in another track's file, write it as a request in your report. Only a tiny glue line is allowed, done with Edit and clearly commented.
3. **Shared files:**
   - `src/shared/Locale/en.luau` and `src/client/init.client.luau`.
   - Use the Edit tool only, with small targeted replacements. Never rewrite the whole file.
   - Add new Locale keys in a block headed `-- [Track N] ...`.
4. **Text and glyphs.**
   - Allowed in UI text: ASCII, Latin-1 (`·` `×`) and emoji from U+1F300 up.
   - Other BMP symbols (▸ ● ★ ♛ ⚙ ❤ and similar) render as empty boxes.
   - For icons, use the Frame-built helpers in `Ui.luau` (`Ui.crown`, `Ui.chevron`, `Ui.gear`).
5. **Assets.**
   - Everything is original and made in code or by our own tools.
   - No Toolbox, marketplace, third-party or "found" asset ids.
   - Asset ids only in `SoundBank.luau`, and only after the owner has uploaded the file.
6. **Data.**
   - Keep the test and production separation (`DataEnv`).
   - No schema change without a backwards-compatible migration.
7. **Performance budget (phones):**
   - No per-frame allocations in hot paths.
   - Pooled parts.
   - Respect `Quality` and the LOD rules.
8. **Verification.**
   - You cannot run Roblox or Luau. Do not download or build binaries.
   - Reason carefully and keep the `--!strict` types valid.
   - Run `python3 tools/lint/luau_blocks.py` (0 problems).
   - If shared Logic changes, also run `python3 tools/balance/gen_golden.py` and confirm `git status tests/golden` shows no unintended change.
   - Add or adjust specs in `tests/specs` (TestKit) for pure logic.
9. **Reporting.**
   - Do not edit CHANGELOG / KNOWN_ISSUES / TESTING (the lead compiles them).
   - Write your report to `docs/alpha/NN_<track>.md` with these sections:
     - what changed (files)
     - new features
     - what was verified and how
     - what needs Studio or devices
     - risks
     - proposals needing owner decisions
     - requests to other tracks
10. **Git.** Do not commit, push or publish. The lead commits.

## Tracks and file ownership

| # | Track | Owns |
|---|---|---|
| 1 | Visual world | `src/server/Services/WorldBuilder.luau`, `Lighting` in `default.project.json`, new `src/client/Controllers/Environment.luau` (client-side decoration, sky, ambience), board ground/frame visuals only via a new module or a clearly delimited section that Track 10 agrees to |
| 2 | Towers & elements | `TowerModels.luau`, `AttackCues.luau`, new `ElementFx.luau` |
| 3 | Monsters & bosses | `MonsterModels.luau`, `Looks.luau` |
| 4 | UI / UX | `Ui.luau`, `Hud.luau`, `MonsterShop.luau`, `TowerMenu.luau`, `NextWavePanel.luau`, `OpponentPanel.luau`, `BossBar.luau`, `MonsterCard.luau`, `Results.luau`, `LobbyUI.luau` |
| 5 | Balance & economy | `src/shared/Config/{Towers,Monsters,Elements,Economy,Waves}.json` (values only, no schema change), `tools/balance/**` (not AI tooling), `docs/balance/**` |
| 6 | Multiplayer | `LobbyService.luau`, `MatchService.luau`, `ReconnectService.luau`, `SecurityService.luau`, `src/server/Services/Net.luau`, `src/shared/Net/Remotes.luau`, `src/shared/Logic/Match.luau` (no rule changes), `docs/MULTIPLAYER.md` |
| 7 | AI | `src/shared/Logic/AI/**`, `src/shared/Config/AITemplates.json`, `tools/balance/run_ai.py`, `tools/balance/templates.py` |
| 8 | Audio & music | `Audio.luau`, `SoundBank.luau`, `tools/audio/**`, `assets/audio/**`, `docs/AUDIO_PLAN.md`, `docs/AUDIO_BRIEFS.md`, `docs/ASSET_REGISTER.md` |
| 9 | Profiles & progression | `ProfileService.luau`, `src/shared/Logic/Rating.luau`, new progression modules under `src/shared/Logic/Progression*` |
| 10 | Mobile & performance | `BoardRenderer.luau`, `Quality.luau`, `CameraController.luau`, `InputController.luau`, `State.luau`, `src/shared/Net/Snapshot.luau`, `docs/PERFORMANCE.md` |
| 11 | Onboarding & retention | new `src/client/Controllers/Tutorial.luau` (+ the hook line in `init.client.luau`), `docs/alpha/MONETIZATION_PROPOSAL.md`, `docs/alpha/RETENTION.md` |
| 12 | Independent QA | read-only; writes `docs/alpha/QA_ALPHA.md` |
