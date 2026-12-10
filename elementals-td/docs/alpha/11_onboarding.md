# Track 11 – Onboarding & retention: report

## What changed (files)

| File | Change |
|---|---|
| `src/client/Controllers/Tutorial.luau` | **New.** First-match tips controller (about 700 lines, client only). |
| `src/client/init.client.luau` | One commented line: `"Tutorial"` added at the end of `ORDER`. |
| `src/shared/Locale/en.luau` | New block `-- [Track 11] First-match tips`: TIP_TITLE, TIP_GOT_IT, TIP_SKIP_ALL and 14 tip texts (3 of them `_TOUCH` variants). Added at the end of the table. |
| `docs/alpha/RETENTION.md` | **New.** Retention review with prioritised proposals (alpha A1–A9, post-alpha B1–B12), anti-patterns and metrics. |
| `docs/alpha/MONETIZATION_PROPOSAL.md` | **New.** Why "extra lives for Robux" conflicts with the binding decisions, plus the non-pay-to-win catalogue, prices, Roblox rules, effort, phasing and owner decisions. |
| `docs/alpha/11_onboarding.md` | This report. |
| `docs/alpha/MONETIZATION_PROPOSAL.md` (follow-up) | Extended after the owner's decision D-MONETIZATION. Adds a Danish summary, global readability rules G1–G6, a part-budget model for skins, and per-category proposals with readability checklists. Categories: tower skins, the Golden/Shadow/Crystal/Ancient Editions, sent-monster skins, board themes, victory and life-loss effects, profiles/titles/markers, bundles, Founder Pack. Also an earn track, prices, revenue model and phasing, research-only notes on VIP/subscriptions/private servers, and an effort and budget table. Documents only. |

No other track's file was edited. No products were created or activated.

## New features

### First-match tips (`Tutorial.luau`)

**How the tips behave:**
- Small cards that never block play and that the player can skip. They appear during a new player's first match.
- One card at a time, with at least 3 s of quiet between cards.
- A tip closes itself when the player does the thing it describes (after a short minimum time), or after a timeout.
- **"Got it"** closes one tip. **"Skip tips"** turns all tips off for good.

**The tips, in order:**
1. **Build:** pick an element, tap or click a cell. Gold for 10 towers. PC and touch texts differ.
2. **Maze:** towers are the maze; shortest path from the top gap to the bottom gap; you can never block it. This one is always shown.
3. **Row:**
   - PC: hold and drag.
   - Touch: turn on Row, then drag one finger; two fingers move the camera.
   - Skipped if the player already built a row: 3 or more placements within 1.2 s, or Row mode turned on.
4. **Waves started:** urgent. Kills pay gold, a wave every 60 s, leaks cost lives.
5. **Upgrade / sell:** stop building, then select one of your towers. Done when a tower is selected, upgraded or sold.
6. **Send monsters for income:** only when there are opponents. Done when Attack is opened or a send is made.
7. **Next wave panel:** what is coming and what it is weak to.
8. **Inspect opponents:** Players (👥), then My maze (🏠). Only when there are opponents. Done when the player views another board.
9. **Boss warning:** urgent, from the wave before the first boss.
10. **Incoming attack:** urgent, on the first `incomingAttack` event.
11. **Final "that's the basics" card.** Shown after the boss warning or at wave 5. This marks the tips as seen.

**Urgent tips** (waves, boss, incoming attack) may replace a regular tip that has been visible for at least 3 s. The regular tip comes back later. Tips whose moment has passed are dropped: for example, the waves tip after wave 3. Tips that need opponents are skipped in Survival.

**Layout:**
- PC: right edge, inside `Hud.freeRect()`, so it stays left of the Attack shop when that is open.
- Phone: left edge, because the HUD drawers open on the right.
- Its own ScreenGui `ETD_Tips` (DisplayOrder 4): above the HUD and tower menu, below Results and Settings.
- The card is `Active`, so taps on it never place a tower below it.
- TAP-sized buttons.
- A small pop-in tween.

**Glyph rule:** ASCII plus emoji at or above U+1F300 only (💡 👾 🌊 👥 🏠). There is no em dash; " - " is used instead.

**Performance:** one 0.5 s loop, and only while a match runs. Nothing runs per frame, and position and size are rewritten only when they change.

**Hidden or stopped when:**
- the player is eliminated or spectating;
- results are shown;
- the player is back in the lobby.

**Marked as seen when:**
- the final tip is shown;
- "Skip tips" is pressed;
- the match ends after wave 3 or later, or after 5 or more tips were shown.

A player who leaves very early gets the tips again next match.

**Public API:**
- `Tutorial.isActive()`
- `Tutorial.skip()`
- `Tutorial.replayNextMatch()`, intended for a "Show tips again" button in the lobby.

### How persistence works (and why it needs a small server change)

**Why the existing flag is not enough:**
- The existing `settings.tutorialSeen` is set by the lobby "How to play" panel (LobbyUI), before the first match.
- Live matches run on a reserved server after a teleport, so the client starts fresh there.
- The profile on that server already says `tutorialSeen = true`.
- So the existing flag cannot tell "has seen the in-match tips" apart from "has read the lobby pages".

**The design:**
- **Preferred: a new boolean setting `matchTipsSeen`.**
  - The tips module reads it from `ProfileSettings`. It reads both State's mirror and the raw remote payload.
  - It saves `{ matchTipsSeen = true }` through the existing `SaveSettings` remote.
  - **Safety:** it only sends the key once the server has *advertised* it in ProfileSettings. Today SecurityService would reject an unknown setting key and score it as an invalid-payload violation.
- **Fallback until the server supports the key:**
  - Tips run only if the profile said `tutorialSeen = false` when it loaded on *this* server.
  - This works for brand-new profiles in Studio (in-process matches) and for any server where the player arrives as a new profile.
  - On live servers, after the lobby tutorial and a teleport, the tips will usually **not** show until the requests below land.
  - If ProfileSettings never arrives (DataStore down), tips run only when the lobby tutorial was finished on this same server, using the `TutorialSeen` player attribute.
- **Session guard:** a player attribute `ETD_MatchTipsDone` stops repeats within the same server session.

## What was verified and how

- `python3 tools/lint/luau_blocks.py`: **0 problems** (68 files, including the new module).
- A custom glyph check over every string literal in `Tutorial.luau` and the Track 11 Locale block found no character outside ASCII, Latin-1 or emoji at or above U+1F300.
- A script compared each Locale TIP_* text with the module's English fallback: all 14 match.
- Reasoned against the real APIs:
  - `State.on` topics: init, mode, event, selection, results, settings.
  - Event shapes: `towerPlaced/Upgraded/Sold.owner`, `attackSent`, `incomingAttack`.
  - `Hud.freeRect` and `Hud.isPanelVisible`.
  - `Ui.screen`, `Ui.panel`, `Ui.layout.touch` and `.compact`.
  - `Waves.isBossWave`.
  - `SecurityService` SaveSettings validation: it scores unknown keys as violations, hence the gating.
  - Teleport topology: `LobbyService` reserves a server for live matches.
- No Shared Logic changed, so golden vectors and specs are unaffected. The module is pure UI glue with no testable pure logic, so no new spec was added.
- I could not run Roblox or Luau. `--!strict` is not used in this module, matching the other UI controllers.

## What needs Studio or devices

1. **Studio, new profile (memory store), solo vs 1 Beginner AI.**
   - Tips appear in order: build, maze, row, waves, upgrade, send, next wave, inspect, boss at wave 4, final.
   - Each closes when its action is done.
   - "Got it" and "Skip tips" work.
   - The next match in the same session shows no tips.
2. **Survival (0 AI).** The send and inspect tips never appear.
3. **Incoming attack.** Join a box with a Hard or Expert AI and check the urgent tip when the first send arrives.
4. **Layout.**
   - PC at 1280×720 and at 1920×1080 with the shop open and closed: the card is never under the shop or the left dock, and never over the tower menu.
   - Phone (Studio device emulator, then a real phone): the card sits on the left and the text stays readable. The longest tip is about 150 characters at TextSize 17 in a 290-px card.
   - Tablet.
5. **Taps on the card do not place towers.** Two-finger camera moves still work around it.
6. **After the server requests land, on a live published server:**
   - The first match after the lobby tutorial shows tips.
   - The second match on a new reserved server does not.
   - Check that SecurityService accepts `{ matchTipsSeen = true }`.

## Risks

- **Live persistence depends on the requests to Tracks 9, 6 and 10.** Without them, live players who finished the lobby tutorial will rarely see the tips. This is the main risk. The requests are 1–3 lines each.
- **Screen space on small phones.** The card can cover part of the board for a few seconds. It is dismissible and closes itself.
- **Tips during multiplayer** could distract new players playing against humans. They are non-blocking and stop at "Skip".
- **Track 4 is reworking the HUD** in parallel (Hud/Ui are modified in the working tree). The module only uses `Hud.freeRect`, `Hud.isPanelVisible` and `Ui.panel/label/button/screen/layout`. Each Hud call is guarded with `type(...) == "function"`, and freeRect runs in pcall. If Track 4 renames the "Attack", "Players" or "Next wave" buttons or their emoji, the tip texts need the same change.
- The row heuristic (3 placements in 1.2 s) can be met by fast single clicks. That is harmless: the tip is simply skipped.

## Proposals needing owner decisions

1. **Monetization** (see `MONETIZATION_PROPOSAL.md` §7):
   - confirm "no lives, revives or gameplay items for Robux, even in solo";
   - approve the catalogue direction and price range;
   - decide whether private-server matches are unranked;
   - decide on solo conveniences (recommended: No);
   - name the cosmetic currency;
   - decide when to sell a Founder pack.
2. **Retention:**
   - approve the Daily Seed Challenge (RETENTION B3);
   - approve a gentle login streak with no streak reset (B8);
   - approve the onboarding funnel telemetry (A8).
3. **Default first match** for new players: Solo vs 1 Beginner AI (request to Track 4 below). This is a UX default, not a rule change.

## Requests to other tracks

**Track 9 (Profiles & progression)**
- Add `matchTipsSeen = false` to `Progression.defaultSettings()`.
- In the migration step (before reconcile fills the default), set `matchTipsSeen = true` for existing records whose `stats.matchesPlayed >= 1`. Returning testers should not get beginner tips. This is backwards-compatible and needs no version bump, because reconcile adds the key.
- Sanitising: treat it as a plain boolean.

**Track 6 (Multiplayer / security)**
- `SecurityService`: add `matchTipsSeen = true` to `SETTINGS_BOOLS` and `SETTINGS_KEYS`.
- `Remotes.luau`: add `matchTipsSeen: bool` to the SaveSettings and ProfileSettings comments.
- Optional (RETENTION A8): log the onboarding funnel with `AnalyticsService:LogOnboardingFunnelStepEvent` on the server.

**Track 10 (State)**
- Add `matchTipsSeen = false` to the `State.settings` default table. `State.onProfileSettings` only mirrors keys it knows. Tutorial also listens to the raw ProfileSettings remote, but that listener connects after State's and may miss an event that was queued before it connected.

**Track 8 (Audio)**
- No change needed. The tips module sends `{ matchTipsSeen = true }` itself, and the server merges partial settings, so Audio's five-key save does not overwrite it.

**Track 4 (UI / UX)**
- **A2 – first match.** For new players (`State.settings.tutorialSeen == false` at profile load, or the lobby tutorial just finished this session), preselect solo with `aiCount = 1` and difficulty `"Beginner"`. Label the start button "Play your first match" (new Locale key in the Track 4 block). Returning players keep the current defaults.
- **A3.** In the "?" How-to-play panel, add a "Show tips in my next match" button that calls `ctx.Tutorial.replayNextMatch()`.
- Optional, nice to have:
  - A4: coaching line on the results screen;
  - A5: personal bests;
  - A6: difficulty-ladder nudge;
  - A7: invite friends;
  - A9: "Perfect wave" toast.
  
  Details are in `RETENTION.md`.
- If the HUD button labels or emoji change ("Attack" 👾, "Players" 👥, "Next wave" 🌊, "My maze" 🏠), please tell Track 11 or the lead so TIP_SEND, TIP_NEXT_WAVES and TIP_INSPECT can be updated.

**Track 12 (QA)**
- Please include the "What needs Studio or devices" list above in `QA_ALPHA.md`.
