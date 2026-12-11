# UI device audit (mobile track) - PRELIMINARY, being refined

Status: preliminary (root cause confirmed from code; full device tables follow from
`tools/ui/layout_audit.py`). All numbers are MODELLED from the Luau code; nothing was run in Roblox.

## iPad bug root cause (wave info behind a menu)

The wave number and the next-wave timer are drawn UNDER the top bar's own buttons
(Players / Next wave / Attack / My maze / Settings) whenever the top bar is narrower than
chips + buttons (about 744 design px). Tablets hit this every time:

* `Ui.luau:778` - `compact = vp.Y < 560 or vp.X < 900`: an iPad (1180x820) is NOT compact, so it gets
  the PC layout.
* `Ui.luau:779-784` - the PC layout reserves the chat window (`chatCorner`, fallback 430x260 real px,
  `Ui.luau:714`) on the left and `PLAYER_LIST_RESERVE` = 250 real px on the right. On touch devices
  the Roblox chat and player list are closed overlays by default, but the reserves are still taken.
* `Hud.luau:577-581` - the bar starts at `chatRight + 8` and ends `playerListW` before the edge:
  iPad 10th gen gives 1280 - 475 - 8 - 272 = 525 design px.
* `Hud.luau:445-452` - the five chips are a left-aligned list (84+100+84+84+104 + gaps = 472 px).
* `Hud.luau:455-463` - the buttons are a right-anchored AutomaticSize group (5 x 48 + gaps = 264 px)
  created AFTER the chips, so with `ZIndexBehavior.Sibling` it renders on top. 472 + 264 > 517 (inner
  width): the opaque buttons cover inner x 253-517, i.e. the WAVE chip, the NEXT WAVE timer and part
  of LIVES.
* Nothing shrinks or wraps the chips when the bar is short; `useShort` (`Hud.luau:582`) only shortens
  the button labels.

Same overlap on PC laptops 1366x768 and 1280x720 (chat + player list reserve leave ~620-660 px).

Secondary contributors on tablets (also "info behind a menu"):
* Boss pill / incoming-attack pill / reconnect notices (`Hud.luau:511-563`) are centred on the
  screen and parented BEFORE the docked panels (`Hud.dock`, `Hud.luau:153-157`), so the open Attack
  dock (x 660-1000 on iPad) is drawn over them.
* BossBar (`ETD_BossBar`, DisplayOrder 2) and the HUD (`ETD_Hud`, DisplayOrder 2) tie: the boss HP
  banner (x 475-935 on iPad) and the shop dock overlap with undefined order.

Fix direction (details below in the final version): a layout class (phone / tablet / desktop), no chat
or player-list reserve on touch, a top bar that drops chips into a second row or a compact form
instead of letting buttons overlap, and HUD info on a ScreenGui above interactive panels.
