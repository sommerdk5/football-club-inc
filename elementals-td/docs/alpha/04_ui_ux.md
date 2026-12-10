# Track 4 – UI / UX (alpha)

This pass sets one shared visual language and makes the interface faster and clearer to use. It adds keyboard shortcuts on PC and uses phone screen space better.

Remote usage, server contracts and game rules are unchanged:
- `send`: same fields and quantities 1/5/10/MAX
- `upgrade` / `sell` / `view`
- `MatchPostChoice`
- lobby remotes

The one new piece is a client listener for the `ProfileSummary` remote that Track 6 added.

## What changed (files)

| File | Change |
|---|---|
| `src/client/Controllers/Ui.luau` | **Design tokens.** Added:<br>- `Ui.Theme` (new keys: warn, goldText, onAccent, selectedBg, bossBg, alertBg/alertText, barBg, shade, keyBg, silver, bronze)<br>- `Ui.Type` (type scale)<br>- `Ui.Space`<br>- `Ui.Radius`<br>- `Ui.Variant` (primary / success / danger / warning / secondary / surface)<br>**Button states:**<br>- `Ui.button` accepts `Variant`<br>- `Ui.styleButton`<br>- `Ui.setSelected`<br>- `Ui.setEnabled` (unchanged)<br>**New helpers:**<br>- `Ui.pill`<br>- `Ui.scrollList`<br>- shared `Ui.toast`<br>- `Ui.levelPips` (Frame-built)<br>- PC shortcuts: `Ui.bindKey` (one dispatcher; skipped while typing) and `Ui.keyHint` (key badge, hidden on touch-only devices) |
| `Hud.luau` | - Shared toasts. Toast centre follows the free bottom area.<br>- The boss pill counts down: "BOSS WAVE in 0:23".<br>- The incoming-attack pill pulses (one tween per event). Its text is unchanged, so Decision 40 still holds.<br>- Lives turn amber at ≤ 25 and red at ≤ 10.<br>- The gold number uses a readable dark gold.<br>- Text is only written when it changes.<br>- Shortcuts P / N / T toggle the Players / Next wave / Attack panels. The bar buttons carry key badges, including Space for My maze.<br>- **Phone drawer:** reaches the screen bottom when the build bar fits to its left. New `Hud.onBottomCentre(fn)` lets bottom-centre UI centre left of an open drawer.<br>- `Hud.freeRect` now excludes an open phone drawer (Track 10 request). |
| `MonsterShop.luau` | Rebuilt for fast sending; same command. See "New features". |
| `TowerMenu.luau` | - Tower panel: element icon, level pips, stat table (Damage, Attack speed, Range, Special) with now -> next (delta).<br>- Note line: "Need N more gold" / "Next: level N", plus "New look at level 5/10" via `TowerModels.tierOf` (Track 2 request; pcall-required, local fallback).<br>- Shortcuts U (upgrade) and Delete / Backspace (sell). Badges on the buttons, plus 1-4 and Esc.<br>- Close button is now a full tap target.<br>- The panel is `Active`, so clicks do not fall through to the board.<br>- Centres on `Hud.onBottomCentre`.<br>- The touch hint follows Track 10's confirm-to-place ("tap again to build"). |
| `NextWavePanel.luau` | - Element-colour stripe per next-wave row.<br>- "Weak to" shows the counter element with its symbol.<br>- Header shows the total monster count.<br>- Tokens applied. |
| `OpponentPanel.luau` | - Lives bar per player (share of the start lives, green -> red).<br>- Status pill: Target / Watching / Disconnected / Out #n.<br>- Coloured edge for the watched and targeted boards; own row tinted.<br>- Eliminated players are dimmed.<br>- My maze is a `Ui.TAP` target on touch.<br>- Tap = inspect + target, as before. |
| `BossBar.luau`, `MonsterCard.luau` | - Tokens applied.<br>- Card close button is a full tap target with an Esc badge.<br>- The card centres like the tower panel. |
| `Results.luau` | - Headline "Victory!" or "Place p of n".<br>- Six stat tiles: waves, kills, sent, towers, upgrades, gold earned.<br>- Gold / silver / bronze medals (Frames); own row highlighted.<br>- RANKED / UNRANKED pill.<br>- Income chart hidden on short screens (card height < 470).<br>- One-line hint on the eliminated card. |
| `LobbyUI.luau` | - Tokens, shared toasts and pills.<br>- **Bot-edit debounce** (QA F-m22, Track 6 request): edits apply to a local list and are sent once 0.35 s after the last tap.<br>- **Profile panel** (Track 9 R3).<br>- **First match** (Track 11 a).<br>- **Replay tips** (Track 11 b).<br>See "New features" for details. |
| `src/shared/Locale/en.luau` | New `-- [Track 4]` block of keys (Edit only). Every new key also has an English fallback in code. |

## New features

**Attack panel (MonsterShop)**
- One-tap sending: every monster row has its own red quick-send button showing the order total for the current quantity and target. Tapping the row only selects it.
- The footer Send button still sends the selected monster. The cheapest monster is preselected at match start.
- Affordability states:
  - Rows you cannot afford even once are dimmed, with the price in red.
  - Quick-send is disabled when the chosen quantity is not affordable.
  - The footer shows "Need N more gold", or "total gold · +income gain (qty×targets)".
- Each row shows the price, income, HP at the current wave (`Waves.sentHpMult`, same as the server) and speed. On PC it also shows weak to / resists and the group size.
- Target chips show "All (n)" and each opponent's lives.
- PC shortcuts while the panel is open:
  - Q / E: previous / next monster (the list auto-scrolls)
  - C: quantity
  - R: target
  - F: send
  - T: opens and closes the panel
  - A key legend sits under the title.
- Phone: no title row, 68 px rows, quantity + Send in one row. All targets are ≥ `Ui.TAP`, and target chips are now `Ui.TAP` high on touch (they were 44 design px ≈ 35 real px). The drawer is taller when the bar fits beside it.

**Tower panel**
- Clear next-level deltas.
- Tier milestone note.
- U / Del hotkeys.

**Lobby Profile panel**
- Opened with the new toolbar button (👤).
- RANKED and UNRANKED · AI stat cards: matches, wins, best place.
- Lifetime line: matches, survival best wave, kills, sent.
- Last 10 matches: placement/field, mode, time ago, waves / kills / sent, ranked pill.
- Fed by `ProfileSummary` (Progression.summary). The listener is connected in a `task.spawn`; with no remote, no listener is connected.

**First match**
- With 0 matches played, Solo vs 1 Beginner AI is preselected, the Solo section opens and the button reads "Play your first match". This only lasts until the player changes the solo controls.

**Replay tips**
- The "?" panel gets "Show tips in my next match", which calls `ctx.Tutorial.replayNextMatch()` (guarded).

**HUD labels unchanged**
For Track 11: the HUD bar labels and emoji are unchanged (👥 Players, 🌊 Next wave, 👾 Attack, 🏠 My maze).

## What was verified and how

- `python3 tools/lint/luau_blocks.py`: 71 files, 0 problems.
- **Glyph scan** (script) over all owned files and `en.luau`: no code or text character in U+0100..U+1F2FF. Only ASCII, Latin-1 and emoji ≥ U+1F300 (💖 👤 🚨 …) are used.
- **Locale scan** (script): every `Ui.t` key used by the owned files exists in `en.luau`.
- **Shortcut keys** checked against existing bindings:
  - camera: WASD / arrows / Space / Home
  - build: 1-4
  - cancel: Esc / X
  - lobby: M
  - Tab (Roblox player list) is avoided.
  - New keys: P N T Q E C R F U Delete Backspace.
- **Send rules** read against `Match.lua` `send`: price per copy per target, MAX = gold // (cost × targets) capped at maxPerPurchase, income += income × qty × targets. The shop totals use the same formulas.
- **Compact bar width** checked: 4×88 + 72 + 64 + 5×8 + 16 = 544 ≤ 548 (`COMPACT_BAR_W`).
- **Performance:**
  - Nothing runs per frame.
  - The shop re-renders only when gold / wave / target / quantity / selection / pending change, behind a key check.
  - HP texts update only on wave change.
  - Labels are written only on change.
  - The HUD timer loop stays at 5 Hz.
  - Pulses are one event-driven tween.
- No pure-logic changes, so no specs were added; the golden files are not affected.
- Roblox / Luau could not be run (no binaries, per the rules).

## What needs Studio or devices

1. **Studio check of the whole flow:**
   - every panel
   - key badges (position over padded buttons, especially the short emoji bar buttons on narrow PC windows)
   - shortcut conflicts with the default avatar controls in the match place
2. **Phones:**
   - the tall drawer
   - build bar / tower panel / card centred left of the drawer
   - 68 px shop rows
   - quick-send taps inside a scrolling list: a scroll gesture should not fire a send
   - `Hud.freeRect` with an open drawer (the camera now fits the board into a narrower area)
3. **Keyboard auto-scroll** (`scrollTo`) assumes `ScrollingFrame.CanvasPosition` is in design units under `UIScale`. Unverified.
4. **Nested buttons:** the quick-send button sits inside the row button. Expected: the click sinks into the inner button only, and a disabled quick-send only selects.
5. **Profile panel** with a real `ProfileSummary`; the "time ago" values assume `os.time()` is comparable between server and client.
6. **Results** on a phone: chart hidden, six tiles readable.

## Risks

- **MonsterShop, TowerMenu, OpponentPanel and Results were largely rewritten.** They are owned UI files, and their public functions are kept: `MonsterShop.relations` / `relationText`, `TowerMenu.specialText` / `statsLine`, `OpponentPanel.inspect`. Layout regressions are possible until they are seen in Studio.
- **Shortcut cost:** F (send) and Delete / Backspace (sell) spend gold or sell instantly, with no confirmation. They are only active while the panel is open or a tower is selected, and never while typing.
- **Bot debounce:** if the server rejects a merged bot list, the strip shows the local list until the next LobbyState.
- **Lives colours:** the amber threshold (≤ 25 of 50) is a UI choice, not a rule.

## Proposals needing owner decisions

- None about rules.
- Optional: confirm F / Delete as instant shortcuts, or require a hold.

## Requests to other tracks

- **Track 8 (Audio, owns the settings panel)** – Track 10 asked for two session-only selectors in settings. I did not add them because `Audio.luau` is not mine:
  - Graphics: auto / high / medium / low -> `Quality.setOverride`
  - "Tap twice to build": auto / on / off -> `InputController.setTouchConfirm`
- **Track 10:**
  - `Hud.freeRect` now shrinks on phones while a drawer is open. Hud does not emit a dedicated signal when a drawer opens or closes. If the camera should re-fit then, poll `Hud.freeRect`, or ask me for a `Hud.onFreeRectChanged`.
  - `Hud.onBottomCentre(fn)` exists if other bottom-centre UI needs it.
- **Track 11:**
  - HUD labels and emoji are unchanged.
  - The tutorial tip text "click a cell" still matches, and the 1-4 keys are unchanged.
  - New lobby keys: `LOBBY_FIRST_MATCH`, `LOBBY_TIPS_AGAIN`, `LOBBY_TIPS_ON`.
- **Lead / docs:** shortcut list for TESTING / CHANGELOG:
  - P, N, T: panels
  - Q, E, C, R, F: attack panel
  - U, Del / Backspace: tower
  - 1-4, Esc / X, Space / Home, M: as before
