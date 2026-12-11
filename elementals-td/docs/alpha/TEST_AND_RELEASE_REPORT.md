# Test and release report – alpha update

Commit: `33a06da`; base `b1d5c11`. Prepared by Track 12 (QA) on 11 Dec 2026.
Findings are detailed in `docs/alpha/QA_ALPHA.md`. "Verified here" means static checks and hand traces only: no Luau, Rojo or Selene binary was run.

**Bottom line: 0 Blocker, 0 Major, 9 Minor, 5 Nit. Ready for a Studio test run. Not releasable until the gates below have evidence and the owner has signed off.**

## 1. Per track

| Track | What changed | Verified here | Needs Studio or a device |
|---|---|---|---|
| T1 Visual world | Lighting (Sky, Atmosphere, ColorCorrection, Bloom, SunRays) in `default.project.json`; WorldBuilder look, rotated pads, Environment controller, per-tier parts | JSON valid, property names valid, `DataEnv = "test"` kept; WorldBuilder sets the Mode and LobbyCenter attributes before parenting; `padUnder` is rotation-safe (trigger space) | Look and haze, Lighting duplicates after sync, materials, rotated pads, collisions and SpawnLocation, `ETD_Env.Parts` per tier, clouds |
| T2 Towers and elements | TowerModels tiers (L5, L10), AttackCues and ElementFx, idle animation gated by quality and visibility | API calls resolve (`tierOf`, `animate(now, slot, idleOn)`); `h.level` reset on acquire and release (no false level-up); 30 Hz BulkMoveTo | Readability, L5/L10, orientation, particles, cue frame cost, no part-budget warning |
| T3 Monsters and bosses | MonsterModels rigs, Looks budgets, pose, boss entrance, aura colours | Budgets (normal 5/3, swarm 2/1, boss 8/4, boss with shadow 9/4) with a load-time warning; auraColor default via Looks; `animated` unused (N-1) | Pose feel, welded rig with a tilted root (MN-G), boss shadow z-fight, halo and plate, frame time |
| T4 UI/UX | HUD layout, phone drawer, key badges, `Ui.bindKey`, profile panel, results | `freeRect` and `onBottomCentre` exist; bindKey ignores processed input and a focused TextBox; visible defaults reset on match mode; MN-A (toast lost) and MN-F (no re-fit) found | Whole flow, badges, phone drawer, 68 px rows, quick-send while scrolling, scrollTo, nested buttons, profile panel, results on a phone |
| T5 Balance round 3 | JSON values only: Air cooldown, damage and range; Earth, Fire and Water damage; weakMult 0.75→0.85; armour Armored 4, Guardian 5, Titan 8 | Diff is values only; Economy, Waves and Match unchanged; golden regenerated with no diff | Tooltips show the new values; playtests |
| T6 Multiplayer | 8-byte snapshot codec, u16 frame counter, init resend (3 s), reconnect rechecks, return-to-lobby glue, `players` and `topBot` in records | Codec hand-traced (max packed value 2^31-1, 808 B per chunk); assembler stale window; 14 Multiplayer.spec cases traced; ranked rule unchanged; MN-A and MN-I found | A1-A14 Studio script; B1-B11 live script; Multiplayer.spec run |
| T7 AI | AITemplates optional keys (hesitate, maxTowers, upgradeElementAware), element-aware upgrades, counter pools | 4 new AI cases traced (the regenerator is skipped, the pool falls back to grunt or tank) | AI.spec (7 cases) run; new players vs Beginner and Easy; Legendary fairness |
| T8 Audio | 20 procedurally generated OGGs plus generators in `tools/audio`; SoundBank volumes, pitch, loopsBeforeBreak 5, duckHold 3; settings selectors | 23 OGGs valid Vorbis at 44.1 kHz; durations match; the 3 existing ids unchanged; register rows "Awaiting upload" | Upload the 20 files, mix pass, loop seams, stem phase, settings selectors |
| T9 Profiles | Progression schema v3 (migrations, sanitize, `lastMatchIds` ring 64, history 20, inbox, XP behind a flag), ProfileSummary remote, DataEnv memory-only fallback | 27 Progression.spec cases traced; applyResult idempotent; sanitize clamps; unconfigured live server is memory-only; N-2 found | Specs; v2→v3 migration on the test store; solo history; 2-account ranked test; inbox merge; BindToClose aborted entry |
| T10 Mobile and performance | Quality tiers (high, medium, low) and budgets, culling, confirm-to-place, long press 0.45 s, pinch, safe-area origin (MN-4) | `setOverride("auto")`; budgets; culling through `groundPoint`; MN-C (long press builds) and MN-E (inset) found | Device scenarios D1-D10 |
| T11 Onboarding | Match tips with persisted `matchTipsSeen`, `replayNextMatch`, first-match default, monetization and retention proposals (docs only) | Key in State, Progression (migration sets true when matchesPlayed ≥ 1) and SecurityService; Tutorial is gated on the server advertising the key; MN-B and MN-D found; no purchase APIs in code | Tip sequence for a new profile, persistence across a rejoin, incoming warning, layout on PC, phone and tablet, monster-card taps |

## 2. Release gates (`docs/RELEASE_CHECKLIST.md`)

| # | Gate | Status at 33a06da | What closes it |
|---|---|---|---|
| 1 | No known critical bugs | **In progress.** Static QA finds no Blocker or Major. The last Studio run (91/91) was on 0af5cb3; the 141-case suite at this commit has not been run. | Full Studio run green; one playtest on PC and one on a phone; fix or accept MN-A, MN-B and MN-C |
| 2 | No exploits for free currency or advantage | **Untested.** All 9 C2S remotes have validators and rate limits (static check); the new `matchTipsSeen` setting is a bool whitelist entry. | Exploit session with manipulated remotes |
| 3 | Maze cannot be blocked or trapped | **Evidence is stale.** Golden is unchanged and the Grid and Placement specs are unchanged, but this commit has not been run. | Studio suite green at the RC commit |
| 4 | Match economy correct | **Evidence is stale.** Economy.json is unchanged; T5 changed only tower and monster values. | Studio suite green; one playtest |
| 5 | Multiplayer with several real clients | **Not started** | T6 script B1-B11 with 2-10 real accounts in a published private place |
| 6 | Match results recorded correctly | **Logic and specs written, untested live** | v2→v3 migration and 2-account ranked test on the test store (QA section 5, items 2 and 4) |
| 7 | Mobile and tablet tested in practice | **Not started** | T10 D1-D10 on a real phone and tablet; MN-B, MN-C and MN-E checked |
| 8 | Matches end correctly | **Logic and unit tests only** | Studio A1-A14 plus a live run (abort, mass disconnect, timeout) |
| 9 | Server load within limits | **Not measured** | MicroProfiler and Developer Console numbers in PERFORMANCE.md |
| 10 | Assets have clear rights | **Register ready, uploads pending.** Code-built models (D-MODELS); 20 generated OGGs with generators in the repo; 3 existing ids unchanged. | Owner approves the audio pack (decision 5 below); upload; fill the ids into ASSET_REGISTER |
| 11 | Roblox publishing requirements | **Not started** | Questionnaire, maturity label, Creator Hub settings |
| 12 | Independent reviewer approves the RC | **This review (pre-RC):** no Blocker or Major; ready for Studio, **not** for release | Review of the actual RC after gates 1-11 have evidence |

## 3. Open owner decisions (de-duplicated, with recommendations)

| # | Decision | From | Recommendation |
|---|---|---|---|
| 1 | Is confirm-to-place on by default on phones (off on tablets and PC)? | T10, T4 | **Yes.** It prevents mis-builds. Fix MN-B (tip text) and MN-C (long press) along with it. |
| 2 | Are F (send) and Delete/Backspace (sell) instant keyboard shortcuts, or hold-to-confirm? | T4 | **Keep send instant, and give sell a short hold or a second press.** Sell is the only destructive key. |
| 3 | Is balance round 3 accepted as "mix best / defence wins big lobbies / Air = open mazes" (D-BAL-R2)? Or should one of the four logic changes be made (lobby-size send income, mono attunement, Air vs armour, Water area slow)? | T5 | **Accept the values for the alpha and defer logic changes** until telemetry from real lobbies exists. If one is wanted, lobby-size send income is the smallest. |
| 4 | Is Hard AI target choice varied (random or leader a third of the time, Q-PILEON)? Should difficulty descriptions be added? | T7 | **Add the description strings (UX only), and leave targeting to playtest feedback.** |
| 5 | Is the 20-file procedural audio pack approved (it extends D-AUDIO-MINI)? Are later variants approved? | T8 | **Approve the pack for alpha** (original, generated in the repo, clear rights). Defer music variants as D-AUDIO-MINI already says. |
| 6 | On a ranked mass disconnect, should the remaining humans be ranked instead of aborting (F-m4)? Is a rematch allowed only when 2 or more chose it? | T6 | **Keep the abort for alpha** (safer, no rating abuse via forced disconnects). **Yes** to the 2+ rematch rule. |
| 7 | Should ranked have a minimum length (results count only from wave 5)? | T9 | **Yes.** This blocks rating farming through instant forfeits. It fits naturally with decision 6. |
| 8 | Is the XP design in MULTIPLAYER §5 approved? | T9 | **Approve the design but keep `FLAGS.xp = false` for alpha.** Turn it on only after gate 6 passes. |
| 9 | What is the lock-recovery policy for stale profile locks? | T9 | **Use ProfileService's default steal after the timeout.** Never force-steal on the first attempt. This relates to MN-D. |
| 10 | Is the right-to-erasure procedure approved? | T9 | **Approve it as documented.** It is required before public release; dry-run it on the test store. |
| 11 | Should prod be rolled out with "Migrate to latest update", accepting that v3 cannot be rolled back to v2? | T9 | **Yes, but only after the v2→v3 migration has passed on the test store (QA section 5, item 2) and a DataStore backup or export plan is written into SETUP §8.** |
| 12 | Should `ETD_Quality` and `ETD_TouchConfirm` be persisted in the profile? | T10, T8 | **Yes.** Add them to the SecurityService whitelist like `matchTipsSeen`; this is a small change. |
| 13 | Is the snapshot rate kept at 8.6 Hz (F-m12)? | T10 | **Keep it** until gate 9 numbers exist. |
| 14 | Monetization: no lives or revives for Robux; catalogue and prices; private servers unranked; solo conveniences; currency name; Founder pack timing | T11 | **No purchases in the alpha** (D-MONETIZATION stands). Confirm "no pay-to-win, ever" and "private servers unranked" now. Defer the catalogue, prices and the Founder pack to post-alpha. **No** to solo conveniences. |
| 15 | Retention: Daily Seed (B3), login streak (B8), funnel telemetry (A8) | T11 | **Do funnel telemetry (A8) first** because it informs everything else. Defer B3 and B8 to post-alpha. |
| 16 | Is the default first match Solo vs 1 Beginner? | T11 | **Yes.** |
| 17 | Visual extras: board name plates (P1-1), element plinths as a cosmetic (P1-2), shadows on the low tier (P1-3) | T1 | **Name plates yes. Plinths later, as cosmetics.** **No shadows on the low tier** (performance). |
| 18 | Titan at 9 high parts with a shadow; boss ring colours gold/ember | T3 | **Approve.** It is within the boss-with-shadow budget of 9/4. |
| 19 | Tier names in TowerMenu (optional) | T2 | **Yes** if cheap. Low risk. |
