# Visual re-check: TF-B candidate 4f3ecb0

This re-checks the fixes from VISUAL-TFB-71ff7f0.md on `origin/claude/next-integration` @ 4f3ecb0.

## How it was checked

- **Build:** same method and scripts as before. Web export with the exact `tf-a` flag list from eas.json (unchanged length). `_layout.web.tsx` was moved aside locally for the build only.
- **Browser:** Playwright/Chromium, deviceScaleFactor 1, fake clock. Screen sizes 320x568, 390x844 and 430x932.
- **Game states:** synthetic fixtures `fresh`, `mid-10h` and `late-1000h`. The banners were triggered from synthetic mid-10h variants by running the game's own clock.
- **Housekeeping:** own worktree `/home/user/fci-vis-tfb2`, removed afterwards. No commits.
- **Paths:** screenshots are in this folder and named `v2-<fixture>-<screen>-<width>[-sN|-end].png`.

## Fix verification

| Item | Status | Evidence | Notes |
|---|---|---|---|
| I-1 HUD kicker shows "DIV n" instead of a cut-off team name | **FIXED** | v2-fresh-club-320.png, v2-fresh-club-390.png, v2-fresh-league-320.png, v2-fresh-history-390.png | The kicker reads "DIV 5" at every width. The clipping probe found no kicker clipping anywhere. |
| I-2 League season kicker is at most 2 lines at 320 | **FIXED** | v2-mid-10h-league-320.png, v2-fresh-league-320.png, v2-late-1000h-league-320.png | It now fits in 2 lines, even in the long form ("MATCHDAY 121 · SEASON 8 · / YOUTH SEASON 13 · ROUND 1/10"). |
| I-3 Club 320x568: no actionable content under the dock, chips dropped, dock subtitles truncate cleanly | **FIXED** | v2-mid-10h-club-320.png, v2-late-1000h-club-320.png, v2-fresh-club-320.png | The quick-chip row is gone below 600 pt height. The next-goal button ("Open League" / "Train · $2.00") sits fully above the dock. The dock subtitle ends in a clean ellipsis ("+ Coaches $3235 · …"). Only scrollable content (the stage card and its "Full screen") starts at the dock edge, which is normal for scrolling. |
| I-3 Season banner over the next-goal card at 320 | Acceptable | v2-banner-season-club-320-t5_5.png, v2-banner-matchday-club-320-t5_5.png | The banner still covers the card for about 7 s, as designed. It does not stack with the matchday strip and does not reach the dock. |
| I-4 No chip cut off at the screen edge | **FIXED** | v2-late-1000h-club-390.png, v2-late-1000h-club-320x693.png | At 390 all 3 chips fit. At 320x693 (taller, so chips still show) only 2 chips render, spanning x 14–306 of 320. At 320x568 the chips are dropped. |
| I-6 Next-goal card and stadium goal card agree; both say "Open Stadium" | **FIXED** | v2-mid-10h-club-390.png, v2-mid-10h-stadiumGoal-390.png, v2-late-1000h-club-390.png | The next-goal card now shows the Senior-league goal when the stadium stage is not reachable, so the cards no longer contradict each other. The stadium goal button reads "Open Stadium". In code, the stage variant of the next-goal card (components/onboardingGoal.ts:239) also says "Open Stadium". That variant did not appear in any fixture, so it was not seen on screen. |
| I-7 Trophy Room best finish wraps and is not cut off | **FIXED** | v2-mid-10h-history-320.png, v2-mid-10h-history-390.png, v2-late-1000h-history-320.png | Reads "2nd in Division 15" and "1st in Division 1" in full, with up to 3 lines at 320. |
| I-8 "Division 1 records ›" opens Records at the top | **FIXED** | v2-late-1000h-div1-390.png (the late club, where the link is below the fold) | Lands on the "DIVISION 1 · Top-flight records" card at the top. |
| C3 League countdown ring hidden with the unified HUD | **FIXED** | v2-mid-10h-league-320.png, v2-mid-10h-league-390.png, v2-fresh-league-320.png | No ring on the League hero card. The countdown remains in the HUD matchday strip. |

## Regression pass at 390 (all 5 tabs, plus Settings, Grounds, team pages and banners)

See `contact-sheet-390-4f3ecb0.png`.

- Club, Squad (including the age profile and the Youth box), League, Business (Stadium and Shop), History (Trophy Room, Records, Archive), Settings (Contact Support, "Version 2.0.0") and Grounds are all OK.
- Page errors: none (63/63 shots). The only console error is the sandbox-blocked staging API call, which TF-A has as well.
- Content behind the tab bar or dock: none on any screen that scrolls to its end.
- Fixed elements: the HUD, dock and banners never overlap each other at 390 or 430.
- Prices: every purchase button still shows its price.

## New or remaining issues

| # | Severity | Issue | Screenshot | Likely source |
|---|---|---|---|---|
| N-1 | cosmetic | At 390 the late club's dock subtitle is cut mid-number ("+ Coaches $968.5K · 200/…"), so the count is lost. Dropping the count, or the "+ Coaches" prefix, would read better. | v2-late-1000h-club-390.png | components/club/ClubScreenV2.tsx dock |
| N-2 | cosmetic | "Open stadium" in lower case remains in the Ground upgrade sheet and in the road-step action. The next-goal and stadium goal cards are fixed. | (code) | components/GroundUpgrade.tsx:95, components/onboardingGoal.ts:36, components/FirstSteps.tsx:36 |
| N-3 | cosmetic | At 320x568 the late club's HUD still uses the stacked layout ("CLUB GROUNDS · DIV 2", cash on its own row). Nothing is cut, but the HUD is about 40 pt taller than for the mid club. | v2-late-1000h-club-320.png | components/headerFit.ts |

The earlier cosmetic and minor items not in this round (I-5, I-9 to I-14) are unchanged. Examples: "Training grou…" and "Season Archi…" at 320, the copy errors, and the cash-flash box during the season banner.

## Not checked here: needs an iPhone

- Native iOS 26 tab bar
- Safe area and status bar
- Dynamic Type
- VoiceOver
- Haptics
- C1 shop cards (RevenueCat; web shows a fallback)
- Mail composer
