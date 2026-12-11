# UI device audit (mobile track, 11 Dec 2026)

Owner bug: on an iPad the wave information sat behind a menu and could not be read. Owner ask: check
the whole match UI on PC, iPad, Android tablets, iPhones and Android phones; no important information
may be hidden behind other menus; the UI must adapt to the space, not only scale down.

Tool: `python3 tools/ui/layout_audit.py` (stdlib only). It re-implements the layout arithmetic of
`Ui.layout`, `Hud` (top bar, docks, phone drawer, `freeRect`, `onBottomCentre`), `TowerMenu`,
`MonsterCard`, `BossBar`, `MonsterShop`, `NextWavePanel`, `OpponentPanel`, `Tutorial`, `Results` and
the settings panel in `Audio.luau`, and evaluates it per device and per "what can be open together"
scenario. Options: `--matrix` (issue x device table), `--summary`, `--rects` (every rectangle),
`--json`, `--device ipad`, `--rev <git rev>` (audit an older version), `--chat 0`, `--topbar 36`.

## What is modelled and what is confirmed

CONFIRMED (read in the code, file:line given): every design-px number, DisplayOrder, creation order,
visibility rule and branch (`compact`, reserves, drawer, centring).

MODELLED (not run in Roblox - no Studio/devices here):
* `Camera.ViewportSize` is in logical points (iOS) / dp (Android): iPad 10th gen = 1180x820 landscape.
* Roblox top bar inset 58 px (current top bar; `--topbar 36` for the legacy one). `CoreUISafeInsets`
  = top bar + device safe area. Landscape safe areas used: iPhone 14/15 47 left/right + 21 bottom
  (the "47/34" figure is the portrait top/bottom), iPhone Pro Max 59/59/21, iPads with a home
  indicator 20 bottom, Android 915x412 a 32 px cutout on one side, others 0.
* Chat window size = the code's own fallback 430x260 real px (`Ui.luau:714`); the real
  `ChatWindowConfiguration.AbsoluteSize` may differ. `--chat 0` shows the no-chat case.
* On touch devices Roblox's chat window and player list are closed overlays by default; on PC both
  are open (player list modelled 230 x (40 + 8 x 34) real px).
* Text widths: GothamBold ~0.58 em per character, emoji ~1.1 em. Tip card height ~176 design px.
* Text minimum 11 real px (Apple HIG floor), touch target minimum 44 real px.
* The orientation is landscape only (no `ScreenOrientation` override in the project; Roblox default
  is LandscapeSensor). Portrait was not audited.

## Status after the responsive pass (re-audited on the working tree, 11 Dec)

The UI agent's pass (docs/alpha/14_responsive_ui.md; `Ui.layout.class` phone / tablet / desktop,
`Ui.layout.tap`, `Ui.Layer`, Hud regions + `Hud.panelArea` / `infoColumn` / `onFreeRectChanged`)
was re-read and modelled (`layout_audit.py` switches to the region model when `Hud.panelArea`
exists; `--rev ad8fb5c` reproduces the "before" tables further down).

**The iPad bug is fixed in the model**: tablets have no chat / player-list reserve, use a 1024x720
design reference (UIScale ~1.03 on iPad 10th gen), and the status bar never lets the buttons cover
the chips (full -> icon labels -> narrow chips -> buttons on a second row). ETD_Hud is DO 6 with the
info at ZIndex 6 over the docks (1), the boss banner is DO 7, bottom panels DO 3 live in
`Hud.panelArea` below the info stack. Zero findings on all five tablets; PC 1920 / 1440p / ultrawide
clean; no CRITICAL left on PC or tablets.

| Device | Family | Viewport | Safe inset l/t/r/b | UIScale | compact | class | design area | chat reserve | player list reserve |
|---|---|---|---|---|---|---|---|---|---|
| PC 1920x1080 | pc | 1920x1080 | 0/0/0/0 | 1.250 | no | desktop | 1536x818 | 344x208 | 200 |
| PC 1366x768 | pc | 1366x768 | 0/0/0/0 | 1.011 | no | desktop | 1352x703 | 426x258 | 248 |
| PC 1280x720 | pc | 1280x720 | 0/0/0/0 | 0.947 | no | desktop | 1351x699 | 454x275 | 264 |
| PC 2560x1440 | pc | 2560x1440 | 0/0/0/0 | 1.250 | no | desktop | 2048x1106 | 344x208 | 200 |
| PC ultrawide 3440x1440 | pc | 3440x1440 | 0/0/0/0 | 1.250 | no | desktop | 2752x1106 | 344x208 | 200 |
| iPad 10th gen 1180x820 | tablet | 1180x820 | 0/0/0/20 | 1.031 | no | tablet | 1145x720 | 0x0 | 0 |
| iPad mini 1133x744 | tablet | 1133x744 | 0/0/0/20 | 0.925 | no | tablet | 1225x720 | 0x0 | 0 |
| iPad Pro 12.9 1366x1024 | tablet | 1366x1024 | 0/0/0/20 | 1.250 | no | tablet | 1093x757 | 0x0 | 0 |
| Android tablet 1280x800 | tablet | 1280x800 | 0/0/0/0 | 1.031 | no | tablet | 1242x720 | 0x0 | 0 |
| Android tablet 1340x800 | tablet | 1340x800 | 0/0/0/0 | 1.031 | no | tablet | 1300x720 | 0x0 | 0 |
| iPhone SE 667x375 | phone | 667x375 | 0/0/0/0 | 0.800 | yes | phone | 834x396 | 0x0 | 0 |
| iPhone 14/15 844x390 | phone | 844x390 | 47/0/47/21 | 0.800 | yes | phone | 938x389 | 0x0 | 0 |
| iPhone Pro Max 932x430 | phone | 932x430 | 59/0/59/21 | 0.800 | yes | phone | 1018x439 | 0x0 | 0 |
| Android phone 800x360 | phone | 800x360 | 0/0/0/0 | 0.800 | yes | phone | 1000x378 | 0x0 | 0 |
| Android phone 915x412 | phone | 915x412 | 32/0/0/0 | 0.800 | yes | phone | 1104x442 | 0x0 | 0 |

| Device | CRITICAL | HIGH | MEDIUM | LOW |
|---|---|---|---|---|
| PC 1920x1080 | 0 | 0 | 0 | 0 |
| PC 1366x768 | 0 | 0 | 1 | 1 |
| PC 1280x720 | 0 | 0 | 1 | 2 |
| PC 2560x1440 | 0 | 0 | 0 | 0 |
| PC ultrawide 3440x1440 | 0 | 0 | 0 | 0 |
| iPad 10th gen 1180x820 | 0 | 0 | 0 | 1 |
| iPad mini 1133x744 | 0 | 0 | 0 | 0 |
| iPad Pro 12.9 1366x1024 | 0 | 0 | 0 | 1 |
| Android tablet 1280x800 | 0 | 0 | 0 | 0 |
| Android tablet 1340x800 | 0 | 0 | 0 | 0 |
| iPhone SE 667x375 | 1 | 2 | 2 | 2 |
| iPhone 14/15 844x390 | 0 | 1 | 2 | 2 |
| iPhone Pro Max 932x430 | 0 | 0 | 2 | 1 |
| Android phone 800x360 | 0 | 1 | 3 | 2 |
| Android phone 915x412 | 0 | 0 | 2 | 1 |

### Remaining issues, worst first (with fixes for the UI agent)

1. **CRITICAL - iPhone SE 667x375: Attack drawer list 9 design px (no monster row).** The drawer is
   only "tall" when the build bar fits left of it (`Hud.layoutDocks` drawer branch: `left - 16 >=
   barW`); on SE left = 486, bar = 4 x 88 + 192 = 544, so the drawer stops above the bar band: 206 px.
   Fix: on phones let an open drawer always run to `H - 8` and either cover the build bar while it is
   open (the `coverBar` mechanism TowerMenu already has) or size the bar from the space left of the
   drawer (`(left - 16 - 192) / 4` = 69 px buttons, 55 real px). SE drawer then 310 px.
2. **HIGH - Attack list under 2 rows on iPhone 14/15 (1.4) and Android 800x360 (1.3).** The phone
   header (Send-to caption + 56 px target chips) and footer (total + quantity/Send) take ~190 of a
   ~290 px drawer. Fix: target chips and quantity in one row, or targets as one chip that cycles /
   opens a picker; total inside the Send button; compact rows 68 -> 56 (one stats line).
3. **HIGH - iPhone SE: tower panel scaled to x0.68 (text ~8 real px), monster card x0.76.** On SE
   `panelArea` starts at 78 (status 64) + 66 (boss banner) + 36 (alert row) = 180, leaving 208 px
   even over the bar band; the wide (196 px) layout needs `colW >= 540` but an open drawer leaves 470.
   Fixes: (a) `Hud.panelArea` reserves the alert row only while a pill is visible (`alertRowsH` is
   reserved always today); (b) on phones opening the tower panel / monster card closes the drawer
   (one sheet at a time) so the wide layout fits; or (c) show them in the drawer slot. Never scale
   below ~0.9 (text floor 14 real px on phones).
4. **MEDIUM - phones: tutorial tip card over the build bar** ("match start, boss next": card
   y 184-334, bar from y 277-327). `Tutorial.placeCard` clamps `y >= top + 4` even when
   `bottom - top < cardHeight`. Fix: if the card does not fit between `panelArea` top and the free
   bottom, wait hidden (as already done for open bottom panels) or drop the boss-banner reservation.
5. **MEDIUM - Results.luau:346 caption `Ui.Type.small` not fitted** (10.4 real px on phones):
   wrap in `Ui.fitText(.., 13, true)`. (The static text scan found no other unfitted text under
   11 real px in the match UI.)
6. **MEDIUM - PC 1366x768 / 1280x720: players dock shows 1 row** (list 66 px). The chat reserve
   pushes the left column to y ~266-283. Fix: on short desktop windows give the players dock 55 %
   or let one left panel collapse to its header.
7. **LOW - phones: toasts can overlap the top of a tall tower panel** (`layoutInfo` clamps the toast
   bottom to `>= info + 130`); **settings modal covers the boss banner** while open (accepted:
   modal opened by the player).

Not covered by the model (check on devices): real `ChatWindowConfiguration.AbsoluteSize`, the
Roblox top-bar height on phones, notch-side placement, text widths of other locales, portrait
(the project has no orientation override), and the lobby (`LobbyUI.luau`) layout.

### Issue x device matrix (after)

Devices: PC1080 = PC 1920x1080, PC768 = PC 1366x768, PC720 = PC 1280x720, PC1440 = PC 2560x1440, PCUW = PC ultrawide 3440x1440, iPad10 = iPad 10th gen 1180x820, iPadMini = iPad mini 1133x744, iPadPro = iPad Pro 12.9 1366x1024, AT1280 = Android tablet 1280x800, AT1340 = Android tablet 1340x800, iSE = iPhone SE 667x375, i14 = iPhone 14/15 844x390, iMax = iPhone Pro Max 932x430, AP800 = Android phone 800x360, AP915 = Android phone 915x412

| Issue | PC1080 | PC768 | PC720 | PC1440 | PCUW | iPad10 | iPadMini | iPadPro | AT1280 | AT1340 | iSE | i14 | iMax | AP800 | AP915 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| attack panel list has no room for one monster row |  |  |  |  |  |  |  |  |  |  | C |  |  |  |  |
| attack panel list shows under 2 monster rows |  |  |  |  |  |  |  |  |  |  |  | H |  | H |  |
| tower panel (upgrade/sell) scaled down to fit |  |  |  |  |  |  |  |  |  |  | H |  |  | M |  |
| monster card scaled down to fit |  |  |  |  |  |  |  |  |  |  | H |  |  |  |  |
| build bar under tutorial tip card |  |  |  |  |  |  |  |  |  |  | M | M | M | M | M |
| text below 11 px: Results.luau:346 |  |  |  |  |  |  |  |  |  |  | M | M | M | M | M |
| players panel shows under 2 rows |  | M | M |  |  |  |  |  |  |  |  |  |  |  |  |
| tower panel (upgrade/sell) under toasts (2 stacked) |  |  |  |  |  |  |  |  |  |  | L | L | L | L | L |
| boss HP banner under settings panel |  | L | L |  |  | L |  | L |  |  |  |  |  |  |  |
| build bar under toasts (2 stacked) |  |  |  |  |  |  |  |  |  |  | L | L |  | L |  |
| boss pill (BOSS WAVE in t) under settings panel |  |  | L |  |  |  |  |  |  |  |  |  |  |  |  |

---

The sections below are the original audit of the code BEFORE the responsive pass (ad8fb5c).

## Device matrix (code at ad8fb5c, before the responsive pass)

`compact` = `vp.Y < 560 or vp.X < 900` (`Ui.luau:778`), UIScale = clamp(min(vp.X/1280, vp.Y/760),
0.8, 1.25) (`Ui.luau:775`), design area = safe area / UIScale, chat and player-list reserves only
when not compact (`Ui.luau:779-784`).

| Device | Family | Viewport | Safe inset l/t/r/b | UIScale | compact | class | design area | chat reserve | player list reserve |
|---|---|---|---|---|---|---|---|---|---|
| PC 1920x1080 | pc | 1920x1080 | 0/0/0/0 | 1.250 | no | wide | 1536x818 | 344x208 | 200 |
| PC 1366x768 | pc | 1366x768 | 0/0/0/0 | 1.011 | no | wide | 1352x703 | 426x258 | 248 |
| PC 1280x720 | pc | 1280x720 | 0/0/0/0 | 0.947 | no | wide | 1351x699 | 454x275 | 264 |
| PC 2560x1440 | pc | 2560x1440 | 0/0/0/0 | 1.250 | no | wide | 2048x1106 | 344x208 | 200 |
| PC ultrawide 3440x1440 | pc | 3440x1440 | 0/0/0/0 | 1.250 | no | wide | 2752x1106 | 344x208 | 200 |
| iPad 10th gen 1180x820 | tablet | 1180x820 | 0/0/0/20 | 0.922 | no | wide | 1280x805 | 467x283 | 272 |
| iPad mini 1133x744 | tablet | 1133x744 | 0/0/0/20 | 0.885 | no | wide | 1280x752 | 486x294 | 283 |
| iPad Pro 12.9 1366x1024 | tablet | 1366x1024 | 0/0/0/20 | 1.067 | no | wide | 1280x886 | 403x244 | 235 |
| Android tablet 1280x800 | tablet | 1280x800 | 0/0/0/0 | 1.000 | no | wide | 1280x742 | 430x260 | 250 |
| Android tablet 1340x800 | tablet | 1340x800 | 0/0/0/0 | 1.047 | no | wide | 1280x709 | 411x249 | 239 |
| iPhone SE 667x375 | phone | 667x375 | 0/0/0/0 | 0.800 | yes | compact | 834x396 | 0x0 | 0 |
| iPhone 14/15 844x390 | phone | 844x390 | 47/0/47/21 | 0.800 | yes | compact | 938x389 | 0x0 | 0 |
| iPhone Pro Max 932x430 | phone | 932x430 | 59/0/59/21 | 0.800 | yes | compact | 1018x439 | 0x0 | 0 |
| Android phone 800x360 | phone | 800x360 | 0/0/0/0 | 0.800 | yes | compact | 1000x378 | 0x0 | 0 |
| Android phone 915x412 | phone | 915x412 | 32/0/0/0 | 0.800 | yes | compact | 1104x442 | 0x0 | 0 |


Tablets: never compact, so they get the PC layout, with the PC chat reserve on the left and the
PC player-list reserve on the right, although on a tablet both Roblox overlays are closed by default.
Phones: compact, UIScale pinned at the 0.8 minimum, so the design area is only 378-442 px tall.

### Top bar fit (before)

| Device | bar x | bar width | chips | buttons | fits |
|---|---|---|---|---|---|
| PC 1920x1080 | 352 | 976 | 472 | 264 | yes |
| PC 1366x768 | 434 | 662 | 472 | 264 | NO - buttons cover chips |
| PC 1280x720 | 462 | 617 | 472 | 264 | NO - buttons cover chips |
| PC 2560x1440 | 352 | 1488 | 472 | 420 | yes |
| PC ultrawide 3440x1440 | 352 | 2192 | 472 | 420 | yes |
| iPad 10th gen 1180x820 | 475 | 525 | 472 | 264 | NO - buttons cover chips |
| iPad mini 1133x744 | 494 | 495 | 472 | 264 | NO - buttons cover chips |
| iPad Pro 12.9 1366x1024 | 411 | 626 | 472 | 264 | NO - buttons cover chips |
| Android tablet 1280x800 | 438 | 584 | 472 | 264 | NO - buttons cover chips |
| Android tablet 1340x800 | 419 | 614 | 472 | 264 | NO - buttons cover chips |
| iPhone SE 667x375 | 8 | 818 | 356 | 264 | yes |
| iPhone 14/15 844x390 | 8 | 922 | 356 | 264 | yes |
| iPhone Pro Max 932x430 | 8 | 1002 | 356 | 264 | yes |
| Android phone 800x360 | 8 | 984 | 356 | 264 | yes |
| Android phone 915x412 | 8 | 1088 | 356 | 264 | yes |


With `--chat 0` the iPads fit (bar 981-1029 px): the bug depends on the chat reserve, which is
taken on every non-compact screen whether or not the chat window is open.

## Overlap / clip / size table (before, worst first)

Severity: CRITICAL = gold/income/lives/wave/timer covered, or a panel unusable; HIGH = other match info
(boss banner, boss/attack pills, notices) under a panel, two interactive panels overlapping, a panel
cut off, text < 11 px for game info, tap target < 40 px; MEDIUM = tips/toasts over info, text < 11 px
for metadata, tap target 40-44 px; LOW = under a modal the player opened.

Devices: PC1080 = PC 1920x1080, PC768 = PC 1366x768, PC720 = PC 1280x720, PC1440 = PC 2560x1440, PCUW = PC ultrawide 3440x1440, iPad10 = iPad 10th gen 1180x820, iPadMini = iPad mini 1133x744, iPadPro = iPad Pro 12.9 1366x1024, AT1280 = Android tablet 1280x800, AT1340 = Android tablet 1340x800, iSE = iPhone SE 667x375, i14 = iPhone 14/15 844x390, iMax = iPhone Pro Max 932x430, AP800 = Android phone 800x360, AP915 = Android phone 915x412

| Issue | PC1080 | PC768 | PC720 | PC1440 | PCUW | iPad10 | iPadMini | iPadPro | AT1280 | AT1340 | iSE | i14 | iMax | AP800 | AP915 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| chip timer under top-bar buttons (Players/Next wave/Attack/My maze/Settings) |  | C | C |  |  | C | C | C | C | C |  |  |  |  |  |
| chip wave under top-bar buttons (Players/Next wave/Attack/My maze/Settings) |  |  | C |  |  | C | C | C | C | C |  |  |  |  |  |
| chip lives under tower panel (upgrade/sell) |  |  |  |  |  |  |  |  |  |  | C | C |  | C |  |
| chip timer under tower panel (upgrade/sell) |  |  |  |  |  |  |  |  |  |  | C | C |  | C |  |
| chip wave under tower panel (upgrade/sell) |  |  |  |  |  |  |  |  |  |  | C | C |  | C |  |
| chip income under monster card |  |  |  |  |  |  |  |  |  |  |  | C |  | C |  |
| chip income under tower panel (upgrade/sell) |  |  |  |  |  |  |  |  |  |  |  | C |  | C |  |
| chip lives under monster card |  |  |  |  |  |  |  |  |  |  |  | C |  | C |  |
| chip lives under top-bar buttons (Players/Next wave/Attack/My maze/Settings) |  |  |  |  |  | C | C |  |  |  |  |  |  |  |  |
| chip timer under monster card |  |  |  |  |  |  |  |  |  |  |  | C |  | C |  |
| chip wave under monster card |  |  |  |  |  |  |  |  |  |  |  | C |  | C |  |
| attack panel list has no room for one monster row |  |  |  |  |  |  |  |  |  |  | C |  |  |  |  |
| boss pill (BOSS WAVE in t) under dock shop |  | H | H |  |  | H | H | H | H | H |  |  |  |  |  |
| dock shop under monster card |  | H | H |  |  | H | H | H | H | H |  |  |  |  |  |
| dock shop under tower panel (upgrade/sell) |  | H | H |  |  | H | H | H | H | H |  |  |  |  |  |
| incoming-attack pill under dock shop |  | H | H |  |  | H | H | H | H | H |  |  |  |  |  |
| reconnect notice under dock shop |  | H | H |  |  | H | H | H | H | H |  |  |  |  |  |
| tap target below 44 px: Settings close X |  |  |  |  |  | M | H |  |  |  | H | H | H | H | H |
| tap target below 44 px: 'Watch' button in attack toast |  |  |  |  |  |  | M |  |  |  | H | H | H | H | H |
| tap target below 44 px: HUD bar buttons (Players / Next wave / Attack / My maze / Settings) |  |  |  |  |  |  | M |  |  |  | H | H | H | H | H |
| text below 11 px: NextWave upcoming row detail |  |  |  |  |  |  | H |  |  |  | H | H | H | H | H |
| boss HP banner under monster card |  |  |  |  |  |  |  |  |  |  | H | H | H | H | H |
| boss HP banner under tower panel (upgrade/sell) |  |  |  |  |  |  |  |  |  |  | H | H | H | H | H |
| boss pill (BOSS WAVE in t) under monster card |  |  |  |  |  |  |  |  |  |  | H | H | H | H | H |
| boss pill (BOSS WAVE in t) under tower panel (upgrade/sell) |  |  |  |  |  |  |  |  |  |  | H | H | H | H | H |
| text below 11 px: Attack panel monster stats lines |  |  |  |  |  |  |  |  |  |  | H | H | H | H | H |
| text below 11 px: HUD chip captions (GOLD / LIVES / WAVE / Next wave) |  |  |  |  |  |  |  |  |  |  | H | H | H | H | H |
| text below 11 px: NextWave caption 'Next wave', row lines |  |  |  |  |  |  |  |  |  |  | H | H | H | H | H |
| text below 11 px: Tower panel stat table |  |  |  |  |  |  |  |  |  |  | H | H | H | H | H |
| reconnect notice under dock shop (drawer) |  |  |  |  |  |  |  |  |  |  | H | H | H | H |  |
| settings panel outside the safe area |  |  |  |  |  |  |  |  |  |  | H | H |  | H |  |
| top bar under tower panel (upgrade/sell) |  |  |  |  |  |  |  |  |  |  | H | H |  | H |  |
| attack panel list shows under 2 monster rows |  |  |  |  |  |  |  |  |  |  |  | H |  | H |  |
| top bar under monster card |  |  |  |  |  |  |  |  |  |  |  | H |  | H |  |
| top-bar buttons (Players/Next wave/Attack/My maze/Settings) under tower panel (upgrade/sell) |  |  |  |  |  |  |  |  |  |  | H | H |  |  |  |
| boss pill (BOSS WAVE in t) under dock shop (drawer) |  |  |  |  |  |  |  |  |  |  | H |  |  |  |  |
| boss pill (BOSS WAVE in t) under dock wave (drawer) |  |  |  |  |  |  |  |  |  |  | H |  |  |  |  |
| dock shop (drawer) under tower panel (upgrade/sell) |  |  |  |  |  |  |  |  |  |  | H |  |  |  |  |
| dock wave (drawer) under monster card |  |  |  |  |  |  |  |  |  |  | H |  |  |  |  |
| incoming-attack pill under dock shop (drawer) |  |  |  |  |  |  |  |  |  |  | H |  |  |  |  |
| top-bar buttons (Players/Next wave/Attack/My maze/Settings) under monster card |  |  |  |  |  |  |  |  |  |  |  | H |  |  |  |
| dock shop under boss HP banner | M | M | M |  |  | M | M | M | M | M |  |  |  |  |  |
| text below 11 px: NextWave element tag / boss tag |  |  | M |  |  | M | M |  |  |  | M | M | M | M | M |
| text below 11 px: Players panel status pill |  |  | M |  |  | M | M |  |  |  | M | M | M | M | M |
| players panel shows under 2 rows |  | M | M |  |  | M | M |  | M | M |  |  |  |  |  |
| text below 11 px: Attack panel captions (HP caption, key list, summary, group size) |  |  |  |  |  |  | M |  |  |  | M | M | M | M | M |
| text below 11 px: Results tile captions |  |  |  |  |  |  | M |  |  |  | M | M | M | M | M |
| chip timer under toasts (2 stacked) |  |  |  |  |  |  |  |  |  |  | M | M | M | M | M |
| dock shop (drawer) under boss HP banner |  |  |  |  |  |  |  |  |  |  | M | M | M | M | M |
| dock wave (drawer) under boss HP banner |  |  |  |  |  |  |  |  |  |  | M | M | M | M | M |
| tap target below 44 px: Monster card close X |  |  |  |  |  |  |  |  |  |  | M | M | M | M | M |
| tap target below 44 px: Tower panel close X |  |  |  |  |  |  |  |  |  |  | M | M | M | M | M |
| text below 11 px: Boss banner sub line |  |  |  |  |  |  |  |  |  |  | M | M | M | M | M |
| text below 11 px: Monster card weak/resist lines |  |  |  |  |  |  |  |  |  |  | M | M | M | M | M |
| boss HP banner under tutorial tip card |  |  |  |  |  |  |  |  |  |  | M | M | M | M |  |
| build info panel under tutorial tip card |  |  |  |  |  |  |  |  |  |  | M | M |  | M |  |
| toasts (2 stacked) outside the safe area |  |  |  |  |  |  |  |  |  |  | M | M |  | M |  |
| tower panel (upgrade/sell) under tutorial tip card |  |  |  |  |  |  |  |  |  |  | M | M |  | M |  |
| tutorial tip card under Roblox player list (8 players) | M | M | M |  |  |  |  |  |  |  |  |  |  |  |  |
| chip wave under toasts (2 stacked) |  |  |  |  |  |  |  |  |  |  | M | M |  |  |  |
| boss pill (BOSS WAVE in t) under tutorial tip card |  |  |  |  |  |  |  |  |  |  | M |  |  |  |  |
| build bar under tutorial tip card |  |  |  |  |  |  |  |  |  |  |  |  |  | M |  |
| incoming-attack pill under tutorial tip card |  |  |  |  |  |  |  |  |  |  | M |  |  |  |  |
| text below 11 px: PC key badges |  |  | M |  |  |  |  |  |  |  |  |  |  |  |  |
| tutorial tip card under Roblox chat window |  |  | M |  |  |  |  |  |  |  |  |  |  |  |  |
| boss HP banner under settings panel | L | L | L |  |  | L | L | L | L | L |  |  |  |  |  |
| boss pill (BOSS WAVE in t) under settings panel |  | L | L |  |  | L | L | L | L | L |  |  |  |  |  |
| top bar under toasts (2 stacked) |  |  |  |  |  |  |  |  |  |  | L | L | L | L | L |
| top-bar buttons (Players/Next wave/Attack/My maze/Settings) under toasts (2 stacked) |  |  |  |  |  |  |  |  |  |  | L |  |  |  |  |


## Root cause of the iPad bug ("wave info behind a menu")

The WAVE number and the NEXT WAVE timer are drawn underneath the top bar's own action buttons
(Players / Next wave / Attack / My maze / Settings). Chain of evidence (code at ad8fb5c):

1. Tablet = PC layout. `Ui.luau:778` `compact = vp.Y < 560 or vp.X < 900`; iPad 1180x820 is not
   compact. No other branch knows about tablets.
2. PC reserves are taken on the tablet. `Ui.luau:779` reserves the chat window (`chatCorner()`, fallback
   430x260 real px, `Ui.luau:714`) and `Ui.luau:784` reserves `PLAYER_LIST_RESERVE` = 250 real px
   (`Ui.luau:711`) whenever not compact. On iPad: chatRight 467, playerListW 272 design px.
3. The bar is squeezed between them. `Hud.luau:577-581`: x = chatRight + 8 = 475,
   width = 1280 - 475 - 8 - 272 = 525 design px (inner 517 after `Ui.padding(bar, 4)`).
4. Chips do not adapt. `Hud.luau:445-452` + `:592-595`: five fixed chips 84+100+84+84+104 + 4 gaps
   = 472 px in a left-aligned `UIListLayout` inside a full-width frame (`Hud.luau:445`, `:599`).
   `useShort` (`Hud.luau:582`) only swaps button labels for emoji.
5. Buttons are on top. `Hud.luau:455-463`: the button group is a right-anchored AutomaticSize frame
   (5 x 48 + 4 x 6 = 264 px, `MinSize` 48 at `Hud.luau:476`) created after the chip frame; with
   `ZIndexBehavior.Sibling` (`Ui.luau:826`) and equal ZIndex the later sibling renders on top, and the
   buttons are opaque (`Variant = "secondary"`). 472 + 264 > 517, so the group covers inner x 253-517:
   the WAVE chip (x 280-364) and the timer chip (x 368-472) completely, LIVES (192-276) partly.

What it is NOT: DisplayOrder of the docks (the shop dock is right of the bar's chips), ScreenInsets /
IgnoreGuiInset (all GUIs use `CoreUISafeInsets` via `Ui.screen`, `Ui.luau:828`, so the bar is below
the Roblox top bar), and not the chat reserve area itself (the bar starts right of it).

Same bug on PC laptops: 1366x768 (bar 662) and 1280x720 (bar 617) also cover the timer (and the wave
chip at 1280x720). Every tablet in the matrix is affected (iPad Pro 12.9: bar 626).

Second "wave info under a menu" on tablets and laptops, once the Attack dock is open:
* the boss pill "BOSS WAVE in m:ss", the incoming-attack pill and reconnect notices are centred on the
  screen (`Hud.luau:511-563`, x = width/2) and parented before the docks (`Hud.dock` sets
  `frame.Parent = root` later, `Hud.luau:153-157`), so the shop dock (iPad x 660-1000) is drawn over
  them;
* `ETD_BossBar` and `ETD_Hud` both have DisplayOrder 2 (`BossBar.luau:122`, `Hud.luau:436`): the boss
  HP banner and the shop dock overlap with an undefined order.

Phones (not the reported bug, but worse): with an own tower selected, the 250 px tower panel
(`TowerMenu.luau:326-327`, bottom at H - 120) reaches y 8-26 on 360-390 px tall phones and covers
lives / wave / timer (`ETD_TowerMenu` DO 3 over `ETD_Hud` DO 2); the monster card (214 px) does the
same on iPhone 14 and 800x360. On iPhone SE the Attack drawer is 198 px tall (`Hud.luau:102-103`,
not "tall" because 486 - 16 < 548) and its monster list gets 6 px: sending monsters is impossible.

## Fix recommendations per file (for the UI agent)

Principle: HUD info is never under an interactive panel. A panel that needs the space pushes or
shrinks the info (or itself); it never covers it.

`Ui.luau`
* Layout classes (see proposal below): phone / tablet / desktop from the safe area's shorter side in
  real px plus input. No chat or player-list reserve on phone and tablet.
* Tablet design reference smaller than PC (so the UI is ~1.0x, not 0.92x) and design height >= 700.
* Expose `Ui.layout.class`, `Ui.layout.touch` and the text minimums; keep `compact` = phone for the
  camera and older callers.
* One DisplayOrder table for every ScreenGui (below).

`Hud.luau`
* Top bar: compute `needed = chips + buttons + gap` and choose a mode instead of overlapping:
  (1) full labels, (2) emoji buttons, (3) compact chips (66/76 px, one-word captions),
  (4) two rows: buttons move to a second row/rail right-aligned under the bar; `Hud.TOP` becomes a
  function of the mode (`Hud.top()`), and `freeRect`, `BossBar`, pills and docks read it. Never
  put the chips and the buttons in two independent full-width frames.
* Touch: bar buttons >= 56 design px (48 x 0.8 = 38 real px on phones today, `Hud.luau:466,476`);
  i.e. `TOP_H` 64 on touch, or the buttons on the rail at `Ui.TAP`.
* Pills, notices, banner: centre on the free rect (between the docks), not on `width/2`, and put
  them in an info layer above the docks (ZIndex or a separate info ScreenGui).
* Toasts: `H - (BOTTOM + 190)` is above the top bar on phones (y 70-78, stacking up over the chips):
  clamp the toast stack to `>= Hud.top() + stack offset`, or anchor it just above the build bar.
* Phone drawer: always full height (`top .. H - 8`) and cover/shrink the build bar, instead of
  `avail` = 198 px on iPhone SE. Then the Attack list gets ~126 px on SE (still tight, see shop).
* `freeRect`: return the same rect the panels avoid (include the second bar row / rail).

`BossBar.luau`
* Above the docks (DisplayOrder table), x = centre of `Hud.freeRect` (not `Ui.centreX`), width
  <= free width - 16 (on phones the free width left of a drawer is ~480).

`TowerMenu.luau` / `MonsterCard.luau`
* Cap the panel: `maxH = H - (barSize + 32) - (Hud.top() + topStackOffset + 8)`. On phones that is
  ~190 (SE) to ~250 (Pro Max): use a compact panel (stat table in 2 columns, 150-180 px) or open
  the tower panel / monster card in the phone drawer slot (right sheet, full height, closes other
  drawers) - one sheet at a time like the drawers.
* Centre on the free rect between docks and limit width to the free width (iPad with the Attack dock
  open: tower panel x 430-850 vs dock 660-1000 today).
* Close buttons `Ui.TAP x Ui.TAP` (52 x 0.8 = 41.6 real px today, `TowerMenu.luau:406`,
  `MonsterCard.luau:206`).

`MonsterShop.luau`
* Phone: "Send to" caption hidden, target chips + quantity in one row, footer total inline, so the
  list keeps >= 2 rows of 68 in a ~300 px drawer. Captions 12 -> `Ui.fitText(.., true)`.

`NextWavePanel.luau` / `OpponentPanel.luau`
* 11-12 px tags, pills and upcoming-row details -> caption minimum (`NextWavePanel.luau:89,138,149`,
  `OpponentPanel.luau:458`).

`Tutorial.luau`
* PC/tablet: keep the card left of `playerListW` (right edge = `right - 8 - playerListW` when the
  shop is closed); phone: hide or move the tip while the tower panel / monster card is open (it is
  drawn over the Upgrade button, DO 4 over DO 3), and keep it above the build bar.

`Audio.luau` (settings)
* Height cap: `min(350, H - 72 - 8)` with a scrolling body, or 2 columns on phones (volume left,
  Graphics / Tap twice right): 350 px panel at y 72 is cut by 26-44 px on SE / iPhone 14 / 800x360.
* Close X `Ui.TAP x Ui.TAP` (56x44 today, `Audio.luau:1284`).

`Hud.actionToast`: Watch button `Ui.TAP` tall on touch (`Ui.TAP - 8` = 38 real px on phones).

## Layout-class proposal

Decide the class from the SAFE AREA in real px (points) plus input, never from the design px:

| class | rule | design reference / UIScale | reserves | panels |
|---|---|---|---|---|
| phone | shorter side of the safe area < 500 | 1280x760, clamp 0.8 (tap floor) | none | one right sheet at a time (drawers, tower panel, monster card), full height; compact bar |
| tablet | not phone, touch-first (TouchEnabled and (no mouse or no keyboard)) | 1024x720 on the safe area, clamp 0.8-1.25 | none (chat / player list are overlays) | PC-style docks; bottom panels between the docks; touch sizes |
| desktop | everything else | 1280x760 | chat (top-left) and player list (right) when open | docks left/right, chat-aware |

Plus size classes inside a class, from the design area: `narrow` when `width < left dock + shop dock
+ panel + margins` (290 + 340 + 420 + 32 = 1082): then the Attack dock replaces the left docks (one
side open at a time) instead of overlapping the bottom panels; `short` when
`height < TOP + 250 + bar + margins` (~470): compact tower panel / monster card. Layout code then
branches on class + size class, and only the leftovers are scaled.

The UI agent's `Ui.luau` (commit 7af4dbe) already implements the class part (`classify`,
`PHONE_SHORT = 500`, tablet reference 1024x720, `Ui.layout.class/phone/tablet/desktop`, text minimums,
`Ui.Layer`). Note: an iPad with a mouse but no keyboard is class "tablet" with `touch = false`, so
touch-only sizes keyed on `L.touch` are not used there; key touch sizes on `class ~= "desktop"`.

## DisplayOrder / ZIndex layering

Before (ad8fb5c):

| ScreenGui | DO | content | problem |
|---|---|---|---|
| ETD_Lobby | 1 | lobby | - |
| ETD_Hud | 2 | top bar, pills, toasts, banner, docks (shop, players, next wave) | docks are later siblings over pills/notices; equal DO with BossBar |
| ETD_BossBar | 2 | boss HP banner | DO tie with the HUD docks |
| ETD_TowerMenu | 3 | build bar, build info, tower panel | above the top bar (covers chips on phones) |
| ETD_MonsterCard | 3 | monster card | above the top bar; DO tie with TowerMenu |
| ETD_Tips | 4 | tutorial tip | above the tower panel buttons on phones |
| ETD_Pointer | 5 | build tooltip | - |
| ETD_Results | 10 | results modal | - |
| ETD_Settings | 20 | settings modal | - |

Required order (info above interactive; modals on top; the UI agent's `Ui.Layer` matches):

| layer | ScreenGui / ZIndex | DO |
|---|---|---|
| lobby | ETD_Lobby | 1 |
| bottom panels | ETD_TowerMenu, ETD_MonsterCard (mutually placed, same slot) | 3 |
| tips | ETD_Tips | 4 |
| pointer tooltip | ETD_Pointer | 5 |
| HUD | ETD_Hud: docks/drawer ZIndex 1 < toasts 3 < banner 4 < top bar, pills, notices 6 | 6 |
| match info | ETD_BossBar | 7 |
| modals | ETD_Results 10, ETD_Settings 20 | 10 / 20 |

Layering only decides who wins an overlap; the layout must still avoid the overlap (a tower panel
under the top bar is unreadable at its top edge). Rule for the layout code: a bottom panel's top is
`>= Hud.top() + topStackOffset + 8`; docks never cover the pills (pills centre on the free rect).

## Changes by the mobile track (this pass)

* `CameraController.luau`:
  - tablets fill the HUD-free area like phones (`Ui.layout.class` "phone"/"tablet"; falls back to
    `compact`/`tap`/`touch` without classes); desktop keeps the fixed PC distance unless it crops;
  - re-fit on `Hud.onFreeRectChanged(fn(l, t, r, b))` (dock / drawer open-close, boss banner,
    resize; QA MN-F), guarded with `type(Hud.onFreeRectChanged) == "function"`. The re-fit is the
    normal eased focus (exponential, ~0.25 s), coalesced to one per frame (`task.defer`), and only
    while the camera still shows its last automatic framing: a player's own pan / zoom / key pan
    clears that flag, so opening a drawer never yanks a camera the player has moved. "My maze"
    (Space / Home) frames again and re-arms it;
  - a layout change (class or design size: rotation, resize, keyboard attached) always re-frames.
* `InputController.luau`:
  - confirm-to-place "auto" = `Ui.layout.phone` when classes exist (else `Quality.isPhone()`);
  - build tooltip: subtracts its ScreenGui's safe-area offset (was ~47 px right on notched
    iPhones), lifted above the finger when `Ui.layout.tap`, clamped on screen;
  - `ETD_Pointer` uses `Ui.Layer.pointer`. APIs unchanged (`setTouchConfirm`,
    `CONFIRM_ATTRIBUTE`, `touchConfirm`).
* `Quality.luau`: unchanged (tier by viewport is a GPU decision; `SMALL_VIEWPORT` 600 on the full
  viewport and the UI's phone class agree for every device in the matrix; `ATTRIBUTE`,
  `setOverride` unchanged).
* `tools/ui/layout_audit.py`: the audit (old model for `--rev ad8fb5c`, region model for the current
  code, DisplayOrders read from `Ui.Layer`, static scan for unfitted small text).
