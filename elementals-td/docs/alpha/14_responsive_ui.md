# Track 14: Responsive UI (alpha, 11 Dec 2026)

Owner bug: on an iPad the wave information sat behind a menu and could not be read. Goal: one
layout that adapts to PC, iPad, Android tablets, iPhone, Android phones and any aspect ratio,
with no important information ever hidden behind another menu.

Nothing here was run in Roblox (no luau / rojo binaries in this environment). Numbers are worked
out from the code. The mobile track's model is `docs/alpha/UI_DEVICE_AUDIT.md`
(`tools/ui/layout_audit.py`). Its "before" tables match the analysis below. Section 7 is the
device checklist for the owner.

## 1. Root cause of the iPad bug

The wave number and the next-wave timer were drawn **under the status bar's own buttons**
(Players / Next wave / Attack / My maze / Settings).

1. **A tablet got the PC layout.** `compact` was `vp.Y < 560 or vp.X < 900`, so an iPad
   (1180x820) was not compact. No code path knew about tablets.
2. **It also got the PC reserves.** The bar started right of a reserved chat window
   (`chatCorner`, fallback 430x260 real px) and ended left of a 250 px player-list column. On a
   tablet both Roblox overlays are closed by default, but the space was still reserved. On an
   iPad the bar was about 525 design px wide.
3. **Chips and buttons were never measured against each other.**
   - The five chips (about 472 px) were a left-aligned list in a full-width frame.
   - The buttons (about 264 px, even with emoji labels) were a separate right-anchored frame,
     created later and opaque.
   - With `ZIndexBehavior.Sibling`, the buttons rendered on top.
   - 472 + 264 > 517, so the buttons covered the WAVE chip, the timer chip and part of LIVES.
   - `useShort` only shortened the button labels. Nothing shrank or wrapped the chips.

The same overlap happened on **PC laptops at 1366x768 and 1280x720** (chat reserve plus
player-list reserve).

Secondary "info behind a menu" causes found in the same review:

- **Boss and attack alerts.** The boss countdown pill, the incoming-attack pill and the reconnect
  notices were centred on the screen and parented before the docks. The open Attack dock drew
  over them.
- **DisplayOrder tie.** `ETD_BossBar` and `ETD_Hud` both had DisplayOrder 2, so the boss HP
  banner and the shop dock overlapped in an undefined order.
- **Phones.**
  - The 250 px tower panel and the 214 px monster card are bottom-anchored on `ETD_TowerMenu` /
    `ETD_MonsterCard` (DisplayOrder 3, above the HUD's 2). On 360-390 px tall phones they reached
    the top of the screen and covered lives, wave and timer.
  - The settings panel ran off the bottom of the screen.
  - The iPhone SE Attack drawer left a 6 px monster list.

## 2. Layout classes (`Ui.layout`)

The class is decided from the **safe area in real px** (below the Roblox top bar, inside the
notch insets; measured with the empty `ETD_LayoutProbe` ScreenGui) plus input:

| Class | Rule | UIScale reference | Chat / player-list reserve |
|---|---|---|---|
| `phone` | Shorter side of the safe area < 500 px | 1280x760 (viewport), clamp 0.8-1.25. Phones end up at 0.8. | none (on-demand overlays) |
| `tablet` | Not a phone, and `TouchEnabled` with no mouse or no keyboard | **1024x720** (safe area), clamp 0.8-1.25. iPads end up at about 1.0. | none |
| `desktop` | Everything else (PC, laptop, iPad with mouse and keyboard) | 1280x760 (viewport) | chat window (top-left) and player list (right) when shown |

Fields:

| Field | Meaning |
|---|---|
| `class` | `"phone"`, `"tablet"` or `"desktop"` |
| `phone`, `tablet`, `desktop` | Booleans for the class |
| `compact` | Same as `phone`. Kept for existing callers (CameraController fit, LobbyUI, panels). |
| `touch` | Unchanged input flag: touch input and no mouse. Hides key badges; touch tip texts. |
| `tap` | **New.** Controls must be finger-sized: `touch` or any phone / tablet class (an iPad with a mouse is still a finger device). |
| `portrait` | Height > width |
| `width`, `height` | Design px of the safe area |
| `scale` | UIScale |
| `chatRight`, `chatBottom`, `playerListW` | Desktop reserves only |
| `textMin`, `captionMin` | Design-px font sizes that reach the readable minimum in real px |

Readable minimum in real px:

| Class | Primary text | Captions / metadata |
|---|---|---|
| phone | 14 | 12 |
| tablet | 16 | 13 |
| desktop | 16 | 13 |

Text helpers:

- `Ui.textSize(base, secondary?)` returns `max(base, min)`.
- `Ui.fitText(label, base?, secondary?)` applies it now and re-applies it after every layout
  change (weak registry).
- Key badges stay at 11 real px or more.

Inside a class, the HUD then picks a **dock mode by available width** rather than only scaling:

| Mode | When | What it does |
|---|---|---|
| `docks` | Not a phone, and a centre column of at least 400 design px is left between the docks | Left dock (players + next wave) and right dock (attack) |
| `drawer` | Phones, narrow PC windows | One right-hand drawer at a time |
| `sheet` | Narrow portrait (width < 640 design px) | One full-width bottom sheet at a time |

Dock widths adapt:

- Left dock: `clamp(24 % of width, 240, 290)`.
- Right dock: `clamp(28 % of width, 300, 340)`.

## 3. One layout manager: `Hud` regions

`Hud.relayout()` is the single source of truth. It runs in this order:

1. **Dock mode.** This also sets the build-bar size, `Hud.BOTTOM` = size + 24.
2. **Status rows.**
   - The chip widths are measured with TextService (caption + 5-digit value).
   - The button widths are measured with full labels and with emoji labels.
   - First option that fits:
     1. wide chips + full labels;
     2. wide chips + emoji buttons;
     3. narrow chips (one-word captions) + emoji buttons;
     4. **two rows**: the buttons move to an action row, right-aligned under the bar.
   - Chips and buttons never overlap.
   - `Hud.TOP` = the first y below the status rows.
   - `Hud.TOP_H` is 64 on finger devices where 48 design px would be under 44 real px (phones),
     and 56 elsewhere.
3. **Docks / drawer / sheet**, all starting below `Hud.TOP`. This also gives the **centre
   column**: the space between the visible docks or left of the drawer. On desktop it also stays
   clear of the chat window.
4. **Info stack** in the centre column:
   - the boss HP banner (BossBar, reports its height through `setTopStackOffset`);
   - the boss-countdown and incoming-attack pills, side by side if the column is at least 488
     wide, else stacked;
   - reconnect notices;
   - the wave banner.
5. **Toasts**: centred in the column, above the build bar and any open bottom panel, never above
   the info stack.

Bottom panels (tower panel, build info, monster card) ask for `Hud.panelArea(coverBar?)`: the
centre column from below the info stack (boss banner + alert rows) to above the build bar.
Each panel tries these in order:

1. **tall** above the bar;
2. **wide** (two columns, about 60-70 px shorter) above the bar;
3. the same **over the bar band**: the build bar hides while the panel is open, via
   `TowerMenu.coverBar`;
4. last resort: a UIScale that still stops below the info stack.

So **a panel never covers the status bar or the info stack**. It shrinks, rearranges or takes the
bar's place instead.

### Public API (all existing functions kept)

Kept:

- `Hud.TOP_H`, `Hud.TOP`, `Hud.BOTTOM` (now updated by the layout)
- `Hud.freeRect()`, `Hud.onBottomCentre(fn)`
- `Hud.dock`, `Hud.showPanel`, `Hud.isPanelVisible`
- `Hud.setTopStackOffset`
- `Hud.toast`, `Hud.actionToast`, `Hud.banner`

New:

| Function | Purpose |
|---|---|
| `Hud.onFreeRectChanged(fn(l, t, r, b))` | Fires when `freeRect` changes: dock or drawer toggle, boss banner, rotation, resize. **For the camera re-fit (QA MN-F).** |
| `Hud.onRegionsChanged(fn())` | Fires after every relayout or boss-banner change |
| `Hud.region(name)` | Copy of `status`, `actions`, `info`, `left`, `right`, `drawer`, `centre` or `bottom` |
| `Hud.dockMode()` | Current dock mode |
| `Hud.infoColumn()` | Left and right of the centre column |
| `Hud.panelArea(coverBar?)` | Area for bottom-centre panels |
| `Hud.reserveBottom(source, h)` | Bottom panels report the height they use (moves the toasts) |
| `Hud.bottomInUse()` | Height used at the bottom by the bar and open panels |
| `Hud.buildBar()` | Build-bar button size and bar width (shared with TowerMenu) |
| `Hud.relayout()` | Re-runs the whole layout |
| `Hud.barHidden()` | True while an open phone drawer runs over the build-bar band (TowerMenu hides the bar) |
| `Hud.closeDrawer()` | Phones only: closes the open drawer / sheet (called when a bottom panel opens) |

Other new functions:

- `TowerMenu.coverBar(source, on)`.
- `Ui.textSize`, `Ui.fitText`, `Ui.Layer`, `Ui.HudZ`.

`freeRect` returns:

- left: right edge of the left dock, when it is open;
- right: left edge of the shop dock or the open drawer;
- top: `Hud.TOP` + boss banner height;
- bottom: `H - Hud.BOTTOM`, or the top of an open sheet, or `H - 8` while an open phone drawer
  hides the build bar.

## 4. Region map per class

Design px. W x H is the design safe area. The figures below are worked out from the code.

**Desktop 1366x768** (W 1352 x H 703; chat reserve 434 x 265; player list 248). Chips +
emoji buttons do not fit in the 646 px between chat and player list with wide chips. Narrow chips
+ emoji buttons fit (about 642) in one row. If the real text is wider, the buttons drop to a
second row.

```
+-------------+-----------------------------------------+----------+
| chat window | [GOLD|INCOME|LIVES|WAVE|0:42] [P][N][A][H][*]| player |
| (Roblox)    +-----------------------------------------+   list   |
|             |   [boss HP banner]  (centre column)     | (Roblox) |
+------+------+  [BOSS in 0:23]                          |          |
|players|        [Incoming attack!]   +------------------+-+        |
|  dock |                             |   Attack dock      |        |
+-------+        board (freeRect)     |   (right dock)     |        |
| next  |                             |                    |        |
| wave  |   [tower panel / card in    |                    |        |
| dock  |    the centre column]       |                    |        |
+-------+--------[ build bar (BOTTOM) ]-+--------------------+--------+
```

**Desktop 1920x1080** (W 1536 x H 818): wide chips + full labels in one row; same docks.

**Desktop 1280x720** (W 1351 x H 699): the bar is 600 px between chat and player list, so it
uses **two rows** (chips row, then the action row right-aligned below). `Hud.TOP` is about 134.

**Tablet (iPad 10th gen 1180x820, Android 1280x800)**: scale about 1.03-1.06, so W 1115-1242 x
H 720. No reserves.

```
+-------------------------------------------------------------------+
| [GOLD|INCOME|LIVES|WAVE|NEXT 0:42]  [Players][Next wave][Attack][My maze][*] |
+---------+-------------------------------------------+-------------+
| players |        [ boss HP banner (460) ]           |  Attack     |
|  dock   |   [BOSS WAVE in 0:23] [Incoming attack!]  |  dock       |
|  (267)  |                                           |  (312)      |
+---------+        board (freeRect)                   |             |
| next    |                                           |             |
| wave    |      [ tower panel 420 / card ]           |             |
+---------+-----------[ build bar ]---------------------+-------------+
```

Centre column with both sides open: about 504 (iPad 10th gen) and 457 (1024-wide iPads). An iPad
in portrait (W 1025) still gets docks. Below a 400 px centre column it becomes a drawer.

**Phone landscape (iPhone 14: W 937 x H 442; SE: W 834 x H 424; Android 800x360: W 1000 x H 405)**

- One row: wide chips + emoji buttons.
- Status bar 64 tall, so `Hud.TOP` = 78.
- One right drawer (340) at a time. It runs **full height**, because the build bar is sized to
  fit left of it (SE: 69 px buttons = 55 real px).

```
+--------------------------------------------------------------+
| [GOLD|INCOME|LIVES|WAVE|0:42]              [P][N][A][H][*]   |
+--------------------------------------------+-----------------+
|   [boss HP banner]                         |  drawer (340)   |
|   [BOSS in 0:23] [Incoming attack!]        |  Attack / Next  |
|   board (freeRect)                         |  wave / Players |
|   [tower panel "wide" 2-col, ~196 tall]    |                 |
|        [ build bar, centred left ]         |                 |
+--------------------------------------------+-----------------+
```

Tower panel on iPhone 14 with no boss: about 208 px available, so the wide variant (196) fits
above the bar. With a boss banner: about 136 px available, so the wide panel replaces the bar
(bar hidden until the panel closes). The monster card works the same way (wide about 150).

**Phone portrait (iPhone 14: W 487 x H 950)**

- Two status rows: narrow chips, then the action row.
- `Hud.TOP` = 146.
- The build bar shrinks to 69 px buttons.
- The drawer becomes a **full-width bottom sheet** (55 % of the free height) above the bar. The
  board stays above the sheet (freeRect bottom = sheet top).

```
+-----------------------------+
| [GOLD|INC|LIVES|WAVE|0:42]  |
|        [Players][Next][...] |
|  [boss banner]              |
|  [BOSS in 0:23]             |
|  [Incoming attack!]         |
|        board                |
+-----------------------------+
|  bottom sheet (Attack, ...) |
+-----------------------------+
|        [ build bar ]        |
+-----------------------------+
```

## 5. Layering table

All ScreenGuis use `ScreenInsets = CoreUISafeInsets` (via `Ui.screen`; none set
`IgnoreGuiInset`), so nothing is drawn under the Roblox top bar or a notch.
`ZIndexBehavior = Sibling`. The table lives in `Ui.Layer` / `Ui.HudZ`.

| DO | ScreenGui | Content | Rule |
|---|---|---|---|
| 1 | `ETD_Lobby` | Lobby | Not shown in a match |
| 3 | `ETD_TowerMenu` | Build bar, build info, tower panel | Interactive; placed inside `Hud.panelArea`, never over the info |
| 3 | `ETD_MonsterCard` | Monster card | Same slot as the tower panel; one at a time |
| 4 | `ETD_Tips` | First-match tip card | Inside freeRect, below the alerts, left of the player list; waits hidden while a bottom panel needs the space |
| 5 | `ETD_Pointer` | Build tooltip (InputController, mobile track) | Unchanged |
| 6 | `ETD_Hud` | ZIndex inside: docks / drawer 1 < toasts 3 < wave banner 4 < status bar, action row, alert pills, notices 6 | Info above every non-modal panel |
| 7 | `ETD_BossBar` | Boss HP banner | Match info; in the centre column |
| 10 | `ETD_Results` | Results / eliminated card | Modal |
| 20 | `ETD_Settings` | Settings | Modal; always fully on screen |

The layering is only the fallback. The layout itself keeps the regions apart.

## 6. Files changed

| File | Change |
|---|---|
| `Ui.luau` | Layout classes (`class`, `phone`, `tablet`, `desktop`, `tap`, `portrait`, `textMin`, `captionMin`). Tablet scale reference. Desktop-only reserves. `Ui.textSize` / `Ui.fitText`. `Ui.Layer` / `Ui.HudZ`. Key badges at 11 real px or more. |
| `Hud.luau` | Rewritten layout manager: status bar fitting with a two-row fallback, dock modes (docks / drawer / sheet), centre-column info stack, toasts above bottom panels, `onFreeRectChanged`, regions API, 64 px bar on phones, drawer-aware build bar, finger-sized Watch button. |
| `BossBar.luau` | In the info column (`Hud.infoColumn`); `Ui.Layer.info`; re-places on region changes; hides the element sub-line when narrower than 380; fitted text. |
| `TowerMenu.luau` | Panel in `Hud.panelArea` with tall / wide / over-the-bar / scaled steps. `TowerMenu.coverBar`. Bar button size from `Hud.buildBar` (icon and name adapt). Finger-sized close X. Fitted text. Reports `reserveBottom`. |
| `MonsterCard.luau` | Same placement logic; tall / wide (two-column) arrangement; line heights from the text minimum; finger-sized close X; covers the bar via TowerMenu when needed. |
| `NextWavePanel.luau` | Fitted text (primary next-wave lines, caption-sized upcoming rows); row heights derived from it; rows rebuilt on layout change; finger-sized toggle on `tap`. |
| `OpponentPanel.luau` | Fitted names, details and pills; row height grows with them; finger-sized My maze button on `tap`. |
| `MonsterShop.luau` | Fitted names, prices and totals; header and footer rows measured; quick-send text scales between 14 and 17; finger-sized chips and quantity buttons on `tap`. |
| `Tutorial.luau` | Card below the alerts, above open bottom panels (or hidden until they close), left of the player list; wider on landscape phones; re-clamped after render and on region changes; fitted text. |
| `Results.luau` | `Ui.Layer.results`. Narrow cards put the badge above the headline and the tiles in 2x3. Fitted rows and captions. |
| `LobbyUI.luau` | `Ui.Layer.lobby` only. It benefits from the class change: no chat or player-list reserve on tablets. |
| `Audio.luau` (settings panel only) | `Ui.Layer.settings`; rows in three boxes; one column, or two columns when one does not fit (landscape phones); always on screen; below a two-row status bar in a match; finger-sized X; fitted labels. |
| `Locale/en.luau` | Unchanged. All keys used already exist. |

Checks:

- `python3 tools/lint/luau_blocks.py`: 0 problems in 71 files.
- Glyph scan of every added string literal (213): only ASCII, Latin-1 (`·` `×`) and emoji at or
  above U+1F300.
- Every `Ui.t` key exists in `en.luau`.
- No public function was renamed. Tutorial's guarded calls (`freeRect`, `isPanelVisible`) still
  work, and it now also uses the guarded `panelArea` and `bottomInUse`.

### Hand-off to the mobile track (CameraController)

- `Hud.onFreeRectChanged(function(l, t, r, b) ... end)` fires on drawer / dock toggles, when the
  boss banner shows or hides, and on any relayout where freeRect moves. A tweened re-fit there
  closes **QA MN-F**.
- `Ui.layout.compact` is now the phone class (safe-area shorter side < 500), not
  `vp.Y < 560 or vp.X < 900`.
- MN-E (double inset) is camera-side and unchanged by this pass. `ETD_Hud` is still the ScreenGui
  `guiOrigin()` reads.

## 7. Owner checklist (Studio Device Emulator)

Use Test > Device and pick the device; also rotate where noted. For each device, start a Solo vs
AI match and check this list:

- **(a) Status bar.** All five numbers (gold, income, lives, wave, timer) are readable with their
  captions, and no button covers any of them.
- **(b) Docks.** Open Players, Next wave and Attack one after another. The status bar and the
  boss / attack pills stay visible and are never under a panel.
- **(c) Tower panel.** Select one of your towers: the panel is fully visible, Upgrade and Sell
  can be tapped, and the top bar stays visible.
- **(d) Monster card.** Tap a monster: the card is fully visible and does not cover the status
  bar.
- **(e) Boss.** Play to the boss wave (or use a test seed): the HP banner sits under the bar,
  between the open panels, and a tower panel opened now still stays below it.
- **(f) Incoming attack.** Have a bot attack you: the pill is visible with the Attack panel open.
- **(g) Tip card.** First match with tips: the card never covers the bar or the alerts, and
  waits while the tower panel is open on phones.
- **(h) Settings.** Open settings (gear): the whole panel and its X are on screen.
- **(i) Results.** At the end of the match, all three buttons are visible.

| Device | Expected class / mode | Extra checks |
|---|---|---|
| **iPad** (10th gen 1180x820; also iPad mini and Pro 12.9) | tablet, docks | One-row bar with full labels; no gap reserved left (chat) or right (player list). With all three docks open, the centre column holds the boss banner and the pills side by side. Rotate to portrait: still docks. Open the Roblox chat from the top bar: it may overlap the bar's left while open (overlay; see risks). |
| **Android tablet** (1280x800) | tablet, docks | Same as iPad. Tap targets about 48 px. |
| **iPhone SE** (667x375, landscape) | phone, drawer | Bar 64 tall, buttons at least 44 px. Attack drawer full height, showing at least two monster rows. Build bar fits left of the open drawer. Tower panel replaces the build bar when there is no room; the bar comes back on X. Settings in two columns. |
| **iPhone 14** (844x390, landscape) | phone, drawer | Nothing under the notch. Tower panel "wide" (stats left, Upgrade / Sell right) above the bar. With a boss banner it replaces the bar. Rotate to **portrait**: two status rows, bottom sheet instead of drawer, smaller build buttons, results tiles 2x3. |
| **Android phone** (800x360) | phone, drawer | As iPhone 14. Monster card "wide". Toasts stay between the alerts and the build bar. |
| **PC 1366x768** | desktop, docks | Bar between chat and player list in one row (narrow chips + emoji buttons) or two rows; the timer is never covered. Shop open: pills stacked in the column right of the chat. Key badges are visible. |
| **PC 1920x1080** | desktop, docks | One row with full labels. Tower panel centred between the docks. |
| (extra) **PC 1280x720** | desktop, docks | Two status rows (action row under the bar on the right); the shop dock starts below it. |

Report back any device where (a)-(i) fails, with a screenshot.

## 8. Risks and open points

- **Text measurement.**
  - Chip and button widths come from `TextService:GetTextSize`. Emoji widths may differ a little
    per platform; there is a margin of about 12 px.
  - If a laptop lands just at the fit boundary, the result is two rows (safe), never an overlap.
- **Chat on tablets.** No chat reserve on tablets: the Roblox mobile chat is an overlay opened
  from the top bar. If it is opened, it can overlap the left of the status bar until it is closed
  or fades. Check this on a device.
- **Mouse and keyboard iPad** is class desktop, so it gets the PC reserves (chat window, player
  list) and desktop-sized controls, like a laptop. With only a mouse or only a keyboard it
  stays a tablet.
- **Last-resort UIScale** on the tower panel / monster card only triggers on extreme sizes
  (portrait phone with an open sheet and a boss banner). It keeps the info visible at the cost of
  a smaller panel.
- **Text on 1280x720 PC** (scale 0.947) is about 1 px larger than before, because of the 16 px
  minimum.

## 9. Phone pass after the device audit (follow-up)

These fixes answer `UI_DEVICE_AUDIT.md`, "Results after the pass". Worst first:

1. **CRITICAL, iPhone SE Attack drawer (list 9 px).** On phones an open drawer now always runs
   full height (`Hud.TOP` to `H - 8`). If the build bar does not fit left of it, `Hud.barHidden()`
   is true and TowerMenu hides the bar (`coverBar("drawer")`). The bar returns when the drawer
   closes. `freeRect` bottom becomes `H - 8` meanwhile, so the camera fit stays right.
2. **HIGH, Attack list 1.3-1.4 rows (iPhone 14/15, Android 800x360).** Phone layout of
   MonsterShop:
   - no title, "Send to" or HP caption;
   - the target chips share the bottom row with a quantity cycle button (`×1` / `×5` /
     `×10` / `MAX`, same as the C key) and Send;
   - rows are one finger high (56 design px = 45 real px) and show name and price only;
   - panel padding is 6 instead of 10.

   Modelled list: SE 3.4 rows, iPhone 14 3.2, Android 800 3.1, Pro Max / Android 915 4.0+.
   Tablet and PC rows are unchanged (84 px; text positions now follow the text minimum).
3. **HIGH, tower panel ×0.68 / monster card ×0.76 (iPhone SE).**
   - `Hud.panelArea` reserves the alert row only while a pill shows. Stacked pills take one or
     two rows, as many as are visible.
   - Pill visibility changes (`setPill`) re-run the info stack and the region listeners.
   - Opening the tower panel or the monster card on a phone calls `Hud.closeDrawer()`.

   Modelled: no scaling left except a ×0.97 tower panel on Android 800 while the boss banner and
   both pills show.
4. **MEDIUM, tutorial tip over the build bar (phones, boss next).** `Tutorial.placeCard`:
   - A tip too tall for the room below the pills gets a wider card (up to 560 px, latched per tip
     so it cannot oscillate).
   - If it still does not fit, it may rise beside / under the pills (they draw on top), never
     above the status bar or boss banner.
   - As a last resort (phone, boss banner and pills all up), the tip waits hidden. Its clock
     pauses meanwhile, so it is not lost.
5. **MEDIUM, Results caption without `Ui.fitText`.** Fitted and set to one line with truncation:
   - `chartCaption` (the reported line);
   - `waitingNote`, `summary` and the placement medal;
   - the eliminated card title and hint. The hint wraps to two lines, so the card is now 200
     tall instead of 180, which also removes an 8 px overlap with its buttons.
6. **MEDIUM, PC 1366/1280 players dock one row.**
   - In docks mode the left column runs to `H - 8` whenever it clears the centred build bar
     (true on every PC size).
   - Players get at least two rows (`PLAYERS_MIN_H` 212) while the next-wave dock keeps one
     wave row (`WAVE_MIN_H` 146).
   - Modelled 1366: players 210, next wave 203.
7. **LOW (optional), toasts over a tall tower panel.** Not changed. The toasts already stay above
   the reported panel height. They only overlap when there is no room at all above the panel,
   for about 3 s.

**Also fixed.** `MonsterCard.refresh` called `layout()` before it was declared, so the first
open raised a nil-call error. `layout` is now forward-declared.

### Audit model

`tools/ui/layout_audit.py` (mobile track) still uses the old formulas, so `--summary` keeps
reporting the old phone numbers. To match the code it needs these updates:

- **Drawer.** Bar size uses the drawer-mode width. The drawer is tall on phones, with
  `bar_hidden` when the bar does not fit beside it.
- **Alert row.** `alert_h` counts only the visible pills.
- **Phones.** No drawer while the tower panel or monster card is open.
- **Shop compact model.** Padding 6, y 0, footer = total line + 4 + TAP, row
  max(56, name + price + 8).
- **Left docks.** They reach `H - 8` when they clear the bar.
- **Tip.** Model the fallback.

With these changes applied to a scratch copy, the result is:

| Devices | Findings |
|---|---|
| Tablets and PC | 0 CRITICAL / HIGH / MEDIUM |
| iPhone SE, iPhone 14 | 1 MEDIUM each: the tip fallback, which the model does not hide |
| Android 800 | 2 MEDIUM |
| Pro Max, Android 915 | 0 MEDIUM |

Owner checks on a device:

- iPhone SE: open Attack (the bar hides, about 3 rows show), close it (the bar returns).
- Tap a tower with Attack open (the drawer closes, the panel is full size).
- Boss-next tip on a phone.
