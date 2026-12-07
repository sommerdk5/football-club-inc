# Visual integration check: TF-B candidate 71ff7f0 (Football Club Inc. 2.0.0)

Date 2026-12-06. Candidate `origin/claude/next-integration` @ 71ff7f0, own worktree `/home/user/fci-vis-tfb` (removed afterwards). Nothing was committed or pushed.

## Method
- Same method as REVIEW-r3-hud-44235c5 and the runde3 A2/B reviews: `expo export --platform web`, with `app/_layout.web.tsx` moved aside locally during the build only. Build env: the `tf-a` profile from eas.json (EXPO_PUBLIC_FCI_FLAGS = the exact 36-flag tf-a list, DOMAIN fci-staging, TEST_SAVE_IMPORT, FCI_APP_VERSION 2.0.0 / build 9).
- Playwright/Chromium (`/opt/pw-browsers/chromium`), deviceScaleFactor **1**, viewports 320x568, 390x844 and 430x932. Fake clock (`page.clock.install`, T0 = 2026-12-06 12:00 UTC, save `lastSeen` = T0, so no offline catch-up). Saves were put into localStorage under `club-empire/save/v1`.
- Fixtures: the bundled synthetic test saves from `testtools/fixtures`. (a) **fresh**: no save, the game's own ClubForm filled with "Harbour Town". (b) **mid-10h**: season 8, Div 15. No season 10–25 fixture exists, so this is the closest. (c) **late-1000h**: season 999, Div 2, 41 seasons in Div 1, best 1st. No real player data was used.
- Banners: synthetic variants of mid-10h. Senior `matchTimer` was set 5 s before kick-off and the youth calendar `next` 5 s ahead. The **season** variant also set `league.round = 11` (last of 12). After that, only the game's own clock ran.
- Automatic probes on every shot:
  - text overflow (`scrollWidth`/`scrollHeight` > box);
  - overlaps between HUD, dock, next-goal card, stadium-goal card and banners;
  - WCAG contrast of every text node against its first opaque background;
  - purchase-looking buttons without a price;
  - last text bottom against the tab-bar/dock top after scrolling to the end;
  - page errors and console errors.
- Comparison builds, each with its own worktree:
  - TF-B with flags OFF.
  - TF-A 77794eb with its own tf-a list (`/home/user/fci-vis-tfa`, removed afterwards).
  - TF-A with flags OFF.
- File naming: `<build>-<fixture>-<screen>-<width>[-sN|-end].png`, where build is `on` = TF-B tf-a, `tfb-off`, `tfa-on` or `tfa-off`. `-sN` is a scroll step and `-end` the scroll end.

## Global results
- **Page errors:** none in any build. The only console error is `net::ERR_TUNNEL_CONNECTION_FAILED` (calls to the staging API blocked by the sandbox proxy). It appears identically in TF-A and TF-B. Not an app defect.
- **Content behind the tab bar or dock:** none. On every screen that scrolls to its end, the last text sits 20–90 pt above the dock or tab-bar top, at all 3 widths and in all 3 fixtures.
- **HUD:** identical across the 5 tabs at each width. Cash at 289,73 and the matchday strip at 14,125 (390), the same as the A1 review. The old "MATCH…" truncation is gone: the strip shows "MATCHDAY 121 5:00" in full at all widths, and the Club identity is no longer truncated (TF-A showed "CLUB GROUNDS · DI…" and "Testbridge Rov…", see `cmp-on-tfb-vs-tfa-club-390.png`).
- **HUD vs dock vs next-goal card vs stadium-goal card:** no fixed elements overlap at 390 or 430. Cards scroll underneath the fixed HUD and dock as intended. At 320 see I-3.
- **Matchday and season banners:** both can be triggered.
  - Matchday strip: `matchday-strip-win`, about 2–3 s, above the dock.
  - Season banner: `banner-season-season`, about 5–7 s.
  - The season matchday shows **only** the season banner (the result is folded into its "Last match: Win 6–1" line). They **do not stack** at 320, 390 or 430, and neither banner overlaps the dock or the HUD.
- **Purchase buttons:** every buying button shows its price:
  - HUD chips, the dock "Make room", next-goal "Train · $2.00";
  - Book $45.00 and Build $xx.00 on the stands and services;
  - Train all "up to $…", milestone claims.
  The buttons without a price are navigation or free actions: dock "Upgrade · Add capacity" (route), "Promote 174 ready", "Collect" sponsor, disabled "Train all · Promote to develop further". OK.
- **OFF/RC regression:** TF-B OFF and TF-A OFF are pixel-identical on Club and Shop at 320/390/430 apart from the cash digit, the timer and the map/players animation (`cmp-off-tfb-vs-tfa-club-390.png`, at most 4.5k px diff, all in animated areas). **No OFF regression.**
- **Flag-list note (not visual):**
  - TF-A's tf-a list had `save.exportInternal, squad.directActions, squad.multiSelectUndo, ui.consequences`.
  - TF-B's tf-a list no longer has them, although all 4 are still in `flagRegistry.ts`.
  - The owner should confirm that dropping them is intended.

## Issue list
| # | Severity | Issue | Screenshot | Likely source |
|---|---|---|---|---|
| I-1 | minor | HUD kicker with the Children team name is still truncated on a new club: "DIV 5 · WH…" (320), "DIV 5 · YEWBANK C…" (390), "DIV 5 · BRIARWOOD …" (430), on every tab. This is the "DIV 5 · SAND…" finding from the earlier review and it has not changed. The headerFit rule accepts it by design, but on a new club the team name is the only content of the kicker. | on-fresh-club-320.png, on-fresh-club-390.png, on-fresh-history-390.png | components/headerFit.ts (fitIn kicker), headerKicker in game/league/views.ts |
| I-2 | minor | League season kicker wraps to **3 lines** at 320: "MATCHDAY 121 · / SEASON 8 · Y13 · / ROUND 1/10" (mid) and "MATCHDAY 1 · PRE- / SEASON · Y1 · ROUND / 1/10" (fresh). This breaks the ≤2-line rule. It is 2 lines at 390 and 430. The width estimate probably ignores the kick-off ring. Re-check on iPhone (web text metrics). | on-mid-10h-league-320.png, on-fresh-league-320.png | components/seasonKicker.ts |
| I-3 | major (320 only) | At 320x568 the Club tab has about 160 pt left between the HUD (with quick chips) and the dock and tab bar. <br>• The next-goal CTA is partly or fully under the dock ("Open League" on late is hidden). <br>• The season banner covers the whole next-goal card. <br>• The dock "Make room" subtitle wraps to 2 lines. <br>At 390 the late dock subtitle wraps too ("$968.5K · / 200/200"). | on-late-1000h-club-320.png, on-fresh-club-320.png, on-banner-season-club-320-t5_5.png, on-late-1000h-club-390.png | components/ui.tsx (Hud/QuickChips), components/club/ClubScreenV2.tsx (dock), components/dockLayout.ts |
| I-4 | minor | Late club at 320: the HUD switches to the stacked layout. <br>• The kicker becomes "CLUB GROUNDS · DIV 2" / "HISTORY · DIV 2". <br>• Cash moves to its own row. <br>• The HUD grows by about 40 pt. <br>• The third quick chip ("Train V. Lund") is cut at the screen edge (the row is horizontally scrollable but shows no affordance). <br>The HUD therefore differs between fixtures at the same width. | on-late-1000h-club-320.png, on-late-1000h-history-320.png | components/headerFit.ts (stacked), components/ui.tsx:261 |
| I-5 | minor | The same action appears 2–3 times on Club: HUD chip "+ Coaches $3235", dock "Make room + Coaches $3235 · 105/105", and on a fresh club also HUD "Train Jack Green $2.00" next to the card "Train · $2.00". This is reviewer R3 from the B review and is still open. | on-mid-10h-club-390.png, on-fresh-club-390.png | components/ui.tsx QuickChips, ClubScreenV2.tsx dock, components/onboardingGoal.ts |
| I-6 | minor | Conflicting stadium guidance on the same screen. <br>• Next-goal card (B): "STADIUM · STAGE 2 OF 6 – Next: Enclosed stadium – raise the average stand level to 3". <br>• Stadium goal card (D): "Next: South End level 3 … Not needed yet: seats to spare". <br>Button case also differs: "Open stadium" vs "Open Stadium". | on-mid-10h-club-390.png, on-mid-10h-club-390-end.png, on-mid-10h-stadiumGoal-390.png | components/onboardingGoal.ts:239, components/club/StadiumGoalCard.tsx:74 |
| I-7 | minor (verify on iPhone) | Trophy Room "BEST FINISH" value is truncated: "2nd in Divi…" (mid) and "1st in Di…" (late), at all widths. The text uses `adjustsFontSizeToFit`, which web ignores; iOS probably shrinks it to 55 %. | on-mid-10h-history-390.png, on-late-1000h-history-320.png | components/history/TrophyRoomV2.tsx:82 |
| I-8 | minor | "Division 1 records ›" in the Trophy Room switches to Records but keeps the scroll offset. On the late club (where the link sits below the fold) you land at "Top scorer of the season", far below the Division 1 card. | on-late-1000h-div1-390.png (compare on-late-1000h-records-390.png) | components/history/HistoryScreen.tsx:29 (`setSection('records')` without scroll-to-top) |
| I-9 | cosmetic | Segment labels are truncated at 320: "Training grou…" (Business) and "Season Archi…" (History). On Squad at 320 the department control is scrolled so that "Children" is cut. | on-mid-10h-business-320.png, on-late-1000h-history-320.png, on-mid-10h-squadSenior-320.png | app/(tabs)/business.tsx:48, HistoryScreen Seg, components/ui.tsx Seg |
| I-10 | cosmetic | Stadium goal headline ends in an ellipsis: "556 / 580 seats · 24 seats to sp…" at 320, and "7,960 / 7,960 seats · Sold out the last 12+…" at 320/390 on the late club. | on-mid-10h-stadiumGoal-320.png, on-late-1000h-club-390-s2.png | components/club/StadiumGoalCard.tsx |
| I-11 | cosmetic (pre-existing, also in TF-A) | Copy errors: <br>• "Needs 1 more players to play (8v8)" on the team page, while Squad correctly says "1 more player". <br>• "Needs 1 more player to play Teams register…" is missing a period. <br>• "1 FIELD · 5 PLAYERS · 1 COACHES". <br>• Children D (Dev) shows "PLAYERS 10/5". | on-mid-10h-team2-390.png, on-mid-10h-squadYouth-390.png, on-fresh-club-390.png, on-mid-10h-team3-390.png | game/league/views.ts:997, components/DepartmentLeague.tsx:165, components/Grounds.tsx:647 |
| I-12 | cosmetic | Team names differ between places. <br>• Squad table header: "Frostwick Children Beacons · Division 2". <br>• Table rows and League cards: "Frostwick Beacons". <br>• Team page title card: "Harbourside Children Anchors". <br>The page titles themselves are short and consistent ("Youth A", "Children D" plus an "A" / "D · Dev" chip). | on-mid-10h-squad-390.png, on-mid-10h-team3-390.png | components/DepartmentLeague.tsx, app/team/[id].tsx |
| I-13 | cosmetic (pre-existing) | White 12 pt sub-labels on primary green measure 4.15:1 (WCAG AA needs 4.5 for small text): "Add capacity", "up to $168", "up to $3588". All other text passed, except the tab icons, which are a probe artefact. | on-mid-10h-club-390.png, on-mid-10h-squadSenior-390.png | components/ui.tsx Btn `sub` style |
| I-14 | cosmetic | Grounds full screen: about 95 pt of empty sky above and below the map card at 390. On the team page at 320, "SEASON 999" wraps so that "999" is alone on a line. During the season banner the HUD cash shows an olive highlight box (cash-bump flash). | on-mid-10h-grounds-390.png, on-late-1000h-team5-320.png, on-banner-season-club-390-t5_5.png | app/stadium.tsx, app/team/[id].tsx, components/ui.tsx (cash flash) |

No blockers found.

## Per screen and width (TF-B, tf-a flags ON; fixtures fresh / mid-10h / late-1000h)
| Screen | 320 | 390 | 430 |
|---|---|---|---|
| Club (HUD, next-goal, stadium card, dock) | I-1, I-3, I-4, I-5 (on-*-club-320*.png) | OK except I-1 (fresh), I-5, I-6, dock wrap on late (I-3) (on-*-club-390*.png) | OK except I-1, I-5, I-6 (on-*-club-430*.png) |
| Stadium goal card (expanded) | I-10 (on-*-stadiumGoal-320.png) | OK; late headline I-10, I-6 (on-*-stadiumGoal-390.png) | OK (on-*-stadiumGoal-430.png) |
| Squad (Children, youth season label) | I-1 (fresh), I-9 (on-*-squad-320*.png) | OK; I-12 (on-*-squad-390*.png) | OK (on-*-squad-430*.png) |
| Squad Senior + age profile card | OK; the career line under each player is clamped to 2 lines (by design) (on-*-squadSenior-320.png) | OK (on-*-squadSenior-390.png) | OK (on-*-squadSenior-430.png) |
| Squad Youth (collapsed youth box) | OK; I-11 copy (on-*-squadYouth-320.png) | OK; I-11 (on-*-squadYouth-390.png) | OK (on-*-squadYouth-430.png) |
| League (simplified) | I-2; opponent line clamped to 2 lines (on-*-league-320*.png) | OK (on-*-league-390*.png) | OK (on-*-league-430*.png) |
| Business · Stadium | I-9 (on-*-business-320*.png) | OK; all buttons priced (on-*-business-390*.png) | OK (on-*-business-430*.png) |
| Business · Club shop (C1 cards) | Requires iPhone (web shows the non-iOS fallback card) (on-*-shop-320.png) | Requires iPhone (on-*-shop-390.png) | Requires iPhone (on-*-shop-430.png) |
| History · Trophy Room, badges | I-7, I-9, I-4 (late) (on-*-history-320*.png) | I-7 (on-*-history-390*.png) | I-7 (on-*-history-430*.png) |
| History · Records / Division 1 records | OK (on-*-records-320*.png) | OK (on-late-1000h-records-390.png); link: I-8 (on-*-div1-390*.png) | OK; I-8 (on-*-div1-430*.png) |
| History · Season Archive | I-9 (on-*-archive-320*.png) | OK (on-*-archive-390*.png) | OK (on-*-archive-430*.png) |
| Settings (Contact Support, "Version 2.0.0") | OK (on-*-settings-320*.png) | OK (on-*-settings-390-end.png) | OK (on-*-settings-430*.png) |
| Club Grounds (roads and parking) | OK (on-*-grounds-320.png) | OK; the access road and lot sit inside the land (on-*-grounds-zoomout-390.png); I-14 empty band | OK (on-*-grounds-430.png) |
| Dev/youth team page (Youth A, Children A, Children D · Dev) | I-11, I-14 (on-*-team*-320.png) | I-11 (on-*-team*-390.png) | I-11 (on-*-team*-430.png) |
| Matchday strip | OK, no stack (on-banner-matchday-club-320-t5_5.png) | OK (on-banner-matchday-*-390-*.png) | OK (on-banner-matchday-*-430-*.png) |
| Season banner | Covers the next-goal card (I-3) but no stacking (on-banner-season-club-320-t5_5.png) | OK, no stacking (on-banner-season-*-390-*.png) | OK (on-banner-season-club-430-t5_5.png) |
| OFF vs TF-A OFF: Club and Shop | identical (tfb-off-*-320.png, tfa-off-*-320.png) | identical (cmp-off-tfb-vs-tfa-club-390.png) | identical |

## Requires iPhone (not judged from web)
- Native iOS 26 tab bar (Liquid Glass): the web shows the classic tab bar.
- Real safe area and `ui.statusBarLight`.
- Dynamic Type 1.3x (HUD, next-goal card, kicker, dock).
- VoiceOver labels and order.
- Haptics, and the iOS banner animations and left edge of the strip.
- C1 shop cards and best-value badge (RevenueCat, iOS only).
- Contact Support mail composer.
- `adjustsFontSizeToFit` behaviour (I-7).
- Native scroll behaviour of I-8.

## Contact sheet
`contact-sheet-390.png`: Club (mid), Squad Senior + age profile, League, Shop, Trophy Room, Settings, then fresh Club (onboarding), Business Stadium, Division 1 records (late), Club (late), season banner and matchday strip.
