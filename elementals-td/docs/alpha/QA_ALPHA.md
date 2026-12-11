# QA alpha – Track 12 (independent review)

Reviewed: HEAD `33a06da` ("alpha: Track 5 balance round 3 (values only); all 11 tracks delivered") against base `b1d5c11`.
Date: 11 Dec 2026. Reviewer: Track 12 (read-only on code; no binaries run – no luau, rojo or selene).

## 1. Verdict

**No Blocker and no Major found. The build is ready for a Studio run of the full suite and the merged Studio/device list (section 5). It is not ready for release.**

- Cross-track integration holds: every `ctx.X.fn` / `Module.fn` call introduced by the 11 tracks resolves to an existing member with a matching signature. Start order is safe because all controllers are required into `ctx` before any `start` runs.
- The new 8-byte snapshot record round-trips by hand trace. The packed field tops out at exactly 2^31-1. Load-time asserts guard the type count and grid size.
- Data safety: profile schema v3 migrations, sanitize, the exactly-once `lastMatchIds` ring and DataEnv separation are sound. Nothing writes to the prod store from Studio or an unconfigured live server.
- Every owner decision checked is respected (section 3).
- Nine Minor findings and five Nits remain, most of them UX polish. Two are PLAUSIBLE and need a device or Studio check.
- The 141 spec cases (50 of them new) have been hand-traced but **never executed**. Until Studio runs them, gates 1, 3 and 4 have no evidence for this commit.

## 2. Findings by severity

### Blocker
None.

### Major
None.

### Minor

**MN-A (CONFIRMED). "Back in the lobby" / match-aborted toast is never visible (Studio in-process matches)**
- Files: `src/client/init.client.luau:46-50`, `src/client/Controllers/Hud.luau:615-620`, `src/client/Controllers/LobbyUI.luau:1307-1311`
- Evidence:
  - `State.fire` is synchronous and runs listeners in registration order.
  - Hud and LobbyUI register their `notify` listeners inside `start`. The Track 6 glue registers after the start loop.
  - When `RETURNED_TO_LOBBY` arrives, Hud sees `mode == "match"` and toasts on the match HUD.
  - LobbyUI sees `mode == "match"` and skips the notice.
  - Only then does the glue call `State.leaveMatch()`, which flips the mode to lobby and disables the HUD ScreenGui. The toast disappears with it.
- Failure: the player is moved out of an aborted or expired match without a word. This affects Studio in-process matches and any future same-server return. Live servers teleport.
- Fix: one of the following.
  - Have LobbyUI show `RETURNED_TO_LOBBY` (and the abort reason) on the next `mode` change.
  - Re-emit the notice from the glue after `leaveMatch()`.
  - Let LobbyUI accept this key whatever the mode.

**MN-B (CONFIRMED). The touch build tip contradicts confirm-to-place on phones**
- Files: `src/shared/Locale/en.luau:207` (`TIP_BUILD_TOUCH`), `src/client/Controllers/Tutorial.luau:206`
- Evidence:
  - The tip reads "tap a cell on your board to build a tower".
  - With confirm-to-place, which defaults on for phones (`InputController.touchConfirm`, auto = `Quality.isPhone()`), the first tap only arms the cell and a second tap builds.
  - TowerMenu already has `HINT_TAP_TWICE`. The Track 10 report asked Track 11 to adapt the tip, and that was not done.
- Failure: the first instruction a new phone player sees is wrong. They tap once, nothing is built, and the build-tip step does not advance as expected.
- Fix: choose a `TIP_BUILD_CONFIRM` variant ("tap a cell, then tap it again to build") when `InputController.touchConfirm()` is true.

**MN-C (CONFIRMED). Long press on an empty cell builds on release when confirm is off (tablets, or phones with the setting off)**
- File: `src/client/Controllers/InputController.luau:363-395` and `527-535`
- Evidence:
  - The header and the comment at :363 say "Long press: information, never a build".
  - In build mode on an empty cell, `onLongPress` sets `gesture = "aim"` (:389).
  - `onTouchEnded` with `g == "aim"` and `confirm == false` calls `place(x, y)` (:535).
- Failure: a tablet player who long-presses an empty cell to "inspect" it gets a tower and is charged gold. This contradicts Track 10's D3 claim, "long press never builds".
- Fix: either arm on release even when confirm is off (`arm({x,y})`), or correct the comment and D3 so that "hold-aim then release places" is the documented behaviour. The owner or Track 10 should pick one.

**MN-D (PLAUSIBLE). `matchTipsSeen` and other settings can be lost when the session ends abnormally**
- File: `src/server/Services/ProfileService.luau:408-420`
- Evidence: `onSaveSettings` only mutates `prof.data.settings`, and the comment at :419 says "Persisted by the next autosave / on leave". Track 11 relies on `matchTipsSeen` being persisted so tips show once.
- Failure:
  - The match server loads the profile, the player finishes the tips and the match ends.
  - Two ways to lose the write:
    - A teleport or crash before the leave save.
    - A read-only profile (the stale-lock path of Track 9, P3).
  - The flag is lost and the tips repeat in the next match.
- Fix: none needed if the leave save is reliable. Verify this in the T9 Studio check, "BindToClose aborted entry". Optionally mark the profile dirty and save once when `matchTipsSeen` flips to true.

**MN-E (PLAUSIBLE). The screen-to-viewport conversion may double-count the safe-area inset on notched phones**
- Files: `src/client/Controllers/CameraController.luau:168-179` (`guiOrigin`), `src/client/Ui.luau:828` (`ScreenInsets = CoreUISafeInsets`)
- Evidence:
  - The MN-4 fix computes the viewport as `ETD_Hud.AbsolutePosition + GuiService:GetGuiInset()`.
  - With `CoreUISafeInsets`, the ScreenGui's AbsolutePosition already includes the top-bar offset on some devices, and GetGuiInset may include it too.
  - Which convention the engine uses on a given device is not knowable without a device.
- Failure: taps, culling corners and the camera fit are offset by the notch height. The player builds on the cell below the finger.
- Fix: run device checks D1/D10 (section 5, item 3). If the offset is doubled, drop the `GetGuiInset` term when `ScreenInsets ~= None`.

**MN-F (CONFIRMED). The camera does not re-fit when the phone send drawer opens or closes**
- File: `src/client/Controllers/Hud.luau` (`freeRect` has no change signal, so CameraController cannot react to the drawer toggle).
- Evidence: Track 4 and Track 10 both acknowledge this in their reports.
- Failure: on a phone, the open drawer covers the bottom rows of the board until the next focus or resize.
- Fix: fire a `freeRectChanged` signal from the drawer toggle and re-fit (tweened) in CameraController.

**MN-G (PLAUSIBLE, carried from QA round 2 as MN-2). Welded monster rigs are re-posed every frame through the root**
- Files: `src/client/Controllers/MonsterModels.luau:85-89` (WeldConstraint, unanchored parts) and `pose`
- Evidence: the root is anchored and is CFrame-set each frame. The welded children follow through the solver. With a tilted root (pose lean), the welded parts lag or jitter for one frame on some clients.
- Failure: visible wobble on bosses and Titans at low frame rates. This is cosmetic.
- Fix: Studio check T3 "welded rig with tilted root". If it jitters, BulkMoveTo the children as TowerModels does.

**MN-H (CONFIRMED, observation). AttackCues still scans and draws effects for the focused board when it is culled**
- File: `src/client/Controllers/AttackCues.luau` (only the idle animation is gated on `boardVisible`)
- Failure: small CPU and particle cost while the player pans away from their own board. There is no functional effect.
- Fix: gate cue emission on `BoardRenderer.boardVisible(slot)`.

**MN-I (CONFIRMED, observation). The reconnect recheck at 0/3/8 s widens the window for a stale reconnect entry**
- File: `src/server/Services/ReconnectService.luau` (`markMatchStarted`, rechecks)
- Evidence: an entry written just before a solo server closes can be picked up by a recheck, so the player is bounced once to a dead match. `bounce()` clears the entry, so it cannot loop.
- Fix: none required for alpha. Covered by the T6 live script (B-series).

### Nit

| # | File:line | Note | Fix |
|---|---|---|---|
| N-1 | `src/client/Controllers/MonsterModels.luau:245` | `MonsterModels.animated` is exported but never called (BoardRenderer uses `pose` directly). | Remove it or use it. |
| N-2 | `src/shared/Logic/Progression.luau:215-221` | `historyEntry` stores `placement = count(placement)`. An invalid placement (0, negative or NaN) is stored as `0`, while `applyResult` (:266-271) treats it as nil. The history UI may show "#0". | Apply the same `< 1 → nil` rule in `historyEntry`. |
| N-3 | `src/shared/Logic/Match.luau:326` | `attackArrived` still carries `from = tr.source`. It is pre-existing and only used by Audio. D40 is satisfied because `incomingAttack` no longer carries it and the UI does not show it. | Drop `from` if Audio does not need it. |
| N-4 | `src/shared/Locale/en.luau` | `ERR_<reason>` keys are missing for BAD_* reasons, `EMPTY_ROW`, `NOT_RUNNING` and `NO_TOWER`. These fall back to `ERR_GENERIC`. Pre-existing. | Add the specific strings. |
| N-5 | `src/client/Controllers/InputController.luau:363` | The comment "never a build" is wrong (see MN-C). | Fix together with MN-C. |

## 3. Decision compliance

| Decision | Requirement | Result | Evidence |
|---|---|---|---|
| O-4 ranked | Ranked only with 2+ humans and 0 bots | OK | `Match.isRankedLineup` = `humans >= 2 and bots == 0`, unchanged from b1d5c11; Multiplayer.spec covers it |
| D40 discreet warning | Incoming-attack warning without the attacker's identity | OK | `incomingAttack` has no `from`; `attackArrived` still carries it (N-3, not shown in UI) |
| D-MONETIZATION | No Robux products in alpha | OK | No hits for MarketplaceService, DeveloperProduct, GamePass, ProcessReceipt or PromptPurchase anywhere in src |
| D-BAL (Track 5) | Values only, no logic | OK | Diffs limited to Towers/Elements/Monsters JSON values; Economy, Waves and Match unchanged; golden regenerated with no diff |
| Glyph rule | No glyphs outside Latin-1/emoji ranges in strings | OK | 0 characters in U+0100..U+1F2FF across 2871 literals |
| D-MODELS | Code-built models only, original assets | OK | Only built-in `rbxasset://` particle textures; no new `rbxassetid` |
| Sound ids | Existing ids unchanged | OK | The 3 SoundBank ids are identical to b1d5c11; no ids added |
| D-AUDIO-MINI | Mini audio for alpha; music and full SFX post-alpha | NEEDS OWNER | Track 8 delivered 20 generated OGGs (registered as "Awaiting upload", ids empty). Nothing violates the rule in code yet, but uploading needs owner approval of the extended pack |
| DataEnv separation | Studio and tests never write to prod | OK | `default.project.json` keeps `DataEnv = "test"`; an unconfigured live server is memory-only (ProfileService:525-533) |
| D-SOLO-RECONNECT | Solo vs AI: if the only human leaves, the server closes and the match is recorded as aborted | OK (static) | Reconnect rechecks bounce and clear a stale entry (MN-I is cosmetic); the aborted record path is verified in T9 Studio item 2 |
| D-OWNER-FINAL | Rule changes go to the owner | OK | All rule-affecting proposals are left as proposals in the track reports (section 4 of TEST_AND_RELEASE_REPORT) |
| O-1..O-6 | Scope of the alpha | OK | No track adds a mode, currency or product outside scope; XP stays behind `FLAGS.xp = false` |

## 4. Checks actually run (static only)

| Check | Command or method | Output | Result |
|---|---|---|---|
| Block lint | `python3 tools/lint/luau_blocks.py` | `checked 71 files, 0 with problems` | PASS |
| Golden determinism | `python3 tools/balance/gen_golden.py`, then `git status --short tests/golden` | Wrote waves, routes, placement, rng, rowcells; `git status` empty (no change, no revert needed) | PASS |
| JSON validity | Python `json.load` on `default.project.json` and `src/shared/Config/*.json` | All parse; Lighting properties and children (Sky, Atmosphere, ColorCorrection, Bloom, SunRays) use valid property names | PASS |
| Glyph scan | Python tokenizer over all string literals in src and tests, comments excluded | 2871 literals; 0 in U+0100..U+1F2FF (29 with emoji, 70 Latin-1) | PASS |
| Locale keys | Python: en.luau keys against key-like literals and dynamic prefixes | 268 keys, no duplicates; all static references exist; dynamic `ERR_` gaps fall back (N-4) | PASS with Nit |
| Cross-module API | Python scan of `ctx.X.fn` / `Module.fn` against exported members | 0 missing members; new APIs verified by hand (`animAllowed`, `boardVisible`, `pose`, `bossEntrance`, `tierOf`, `animate`, `freeRect`, `onBottomCentre`, `setOverride`, `setTouchConfirm`, `replayNextMatch`, ProfileSummary) | PASS |
| Forward references | Python: local function used before its top-level declaration (validated on a synthetic case) | 0 hits | PASS |
| Undeclared globals | Python scan | Only type-annotation noise | PASS |
| Remotes | Remotes table against client send, server `.on`, validator and rate limit | 9/9 C2S complete; 10/10 S2C and unreliable sent and listened to | PASS |
| Snapshot codec | Hand trace of `Snapshot.luau` encode and decode; bounds | `u16 id, u8 hp, u8 hpCode, u32 packed`; max packed = 2047+2047*2048+31*2^22+15*2^27 = 2^31-1; 100 per chunk gives 808 B; the weak hpCode cache is safe (fresh monster tables, maxHp immutable) | PASS |
| Spec inventory | `it(` count per spec | 141 cases in 15 files (base about 93); new: Multiplayer 14, Progression 27, WavePreview 4, AI +4, Misc snapshot cases | INFO |
| Spec hand trace | Every new case traced against the code and the TestKit API (`toBe`, `toBeNear`, `toBeTruthy`, `toBeFalsy`, `toBeGreaterThan`, `toBeLessThan`, `toBeAtLeast`) | No wrong API names; expectations consistent with the code | PASS (not executed) |
| Audio files | Python Ogg/Vorbis header parse | 23 OGGs, valid Vorbis at 44.1 kHz; durations match the Track 8 report; the 3 original files unchanged; 20 register rows "Awaiting upload" | PASS |
| Monetization and assets grep | grep | No purchase APIs; `rbxassetid` only in the 3 SoundBank ids | PASS |
| Working tree | `git status` before and after | Clean (only the two QA reports added) | PASS |

Not run, because running binaries is forbidden: the luau test runner, rojo build and selene. **The suite has never been executed at 33a06da.**

## 5. Checks that need Studio or devices (merged, de-duplicated, prioritised)

Track sources are shown in brackets.

**P0: gate evidence; run first**
1. Full TestKit suite in Studio (141 cases / 15 files). This includes the new Multiplayer.spec, Progression.spec, WavePreview.spec and the 7-case AI.spec. [T6, T7, T9, QA]
2. Profile v2→v3 migration on the **test** store with a copied v2 profile, then a solo match. Check `history`, `lastMatchIds`, `matchTipsSeen` (true when matchesPlayed ≥ 1) and that the inbox merges after an aborted match. Also check the BindToClose aborted entry. [T9, MN-D]
3. Phone safe area: tap accuracy on notched iOS and Android, top-bar offset, culling corners and camera fit (D1, D10). [T10, MN-E]
4. A 2-account ranked test in a published private place covering placement, `players` field, rating and inbox. Then run the T6 live script B1-B11 (reconnect, mass-disconnect abort, rematch, teleports). [T6, T9; gates 5 and 6]
5. Run the T6 Studio script A1-A14, including the abort and return path, and check whether the "Back in the lobby" toast is visible. [T6, MN-A]

**P1: core feel on target devices**

6. Phones, full flow:
   - confirm-to-place (two taps);
   - long press on an empty cell with confirm on and off (MN-C);
   - the build tip text (MN-B);
   - the drawer covering rows (MN-F);
   - 68 px rows and quick-send while scrolling;
   - results screen layout.

   [T4, T10 D2-D9, T11]
7. Device performance per quality tier:
   - FrameMs, and `ETD_Env.Parts` per tier;
   - cue cost while the own board is culled (MN-H);
   - Developer Console memory;
   - MicroProfiler server numbers for PERFORMANCE.md.

   [T1, T2, T10; gate 9]
8. Run the new-profile tip sequence. Check:
   - each tip is shown once;
   - replayNextMatch works;
   - tips survive a rejoin;
   - the incoming warning is visible;
   - the layout on PC, phone and tablet;
   - taps on the monster card.

   [T11]
9. Monster rigs:
   - pose feel;
   - welded rig with a tilted root (MN-G);
   - boss entrance;
   - boss shadow z-fight;
   - halo and plate;
   - flourish.

   [T3]
10. Towers:
    - element readability;
    - the L5 and L10 looks;
    - orientation;
    - particles;
    - no "[TowerModels] part budget exceeded" warning in the output.

    [T2]

**P2: look, balance and audio**
11. World:
    - look and haze;
    - check for duplicate Lighting children after a Rojo sync;
    - materials;
    - rotated pads and their trigger areas;
    - collisions and the SpawnLocation;
    - clouds.

    [T1]
12. Balance playtests:
    - tooltips show the round 3 values;
    - new players vs Beginner and Easy;
    - Legendary fairness;
    - mixed-element lobbies.

    [T5, T7]
13. Audio:
    - upload the 20 files to the test place, then a mix pass;
    - loop seams and stem phase;
    - settings selectors (volume, quality, touch confirm) save and restore.

    [T8, T10]
14. UI details:
    - key badges;
    - scrollTo units;
    - nested buttons;
    - the profile panel;
    - FrameMs with the HUD open.

    [T4]
