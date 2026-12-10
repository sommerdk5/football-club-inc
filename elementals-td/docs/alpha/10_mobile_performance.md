# Track 10: Mobile, tablet and performance (alpha, 11 Dec 2026)

Nothing here has been run in Roblox. Every number is an estimate from reading the code, and the device scenarios at the end are how to confirm them.

## What changed (files)

| File | Change |
|---|---|
| `src/shared/Net/Snapshot.luau` | **8-byte monster record** (was 12). It keeps hpCode: `u16 id \| u8 hp \| u8 hpCode \| u32 packed (x·96: 11 bits, y·96: 11 bits, type: 5 bits, flags: 4 bits)`. `MAX_PER_CHUNK` goes from 64 to 100 (max packet 808 B). Load-time asserts check ≤ 31 monster types and a grid ≤ 21 cells. `MonsterStats.codeFor` is cached per monster table in a weak-keyed table (QA MN-3). No Board field is added, so the simulation, golden and Python port are untouched. |
| `tests/specs/Misc.spec.luau` | Snapshot specs updated for the 8-byte size and 100-per-chunk packets. One new spec covers every monster type, id wrap, flag bits, position precision (±0.006 cell) and clamping. |
| `src/client/Controllers/Quality.luau` | **Three tiers** (high / medium / low). `Quality.low` keeps its meaning. New: `Quality.tier`, `extras()`, `budget(name)`, `onTierChanged`, `isPhone()`, `isTouchOnly()`. Tablets start on medium. Slow frames step down one tier at a time (high→medium at 20 ms, medium→low at 25 ms, 4 s sustained, one-way). Override `ETD_Quality` also accepts `"medium"`. New diagnostic attribute `Tier`. |
| `src/client/Controllers/BoardRenderer.luau` | Comment pinning the own-board outline to the 0.5-stud band beside the plate (Track 1's plinth frame leaves a 0.6-stud gap for it; geometry unchanged). **Off-screen culling** of live boards: every 0.1 s the camera's ground footprint is checked, and a culled board gets no movement, pose or picks. Tiered budgets for bars and status FX. Track 3 hooks: `MonsterModels.pose` on the focused board within the animation zoom, `bossEntrance` on the focused board, ring colour from `look.auraColor`. **QA MN-1 fixed**: the picked-monster disc and bar are restored when the rig is created after the pick. Re-style on tier change. New exports: `BoardRenderer.animAllowed()`, `BoardRenderer.boardVisible(slot)`. |
| `src/client/Controllers/CameraController.luau` | **QA MN-4 fixed**: framing origin is the HUD ScreenGui `AbsolutePosition + GetGuiInset()`. **Fit-to-screen distance**: compact layouts fill the HUD-free area (~30 % larger board on phones); other layouts keep 105 unless the board would be cropped (PC framing unchanged). New `pinchZoom(center, factor)` keeps the point between the fingers fixed. `focusMine()` (Space/Home, My maze) sends `view = you`, so the server stops streaming the previous board. |
| `src/client/Controllers/InputController.luau` | **Long press** (0.45 s) shows info and never builds. **Confirm-to-place** on touch. **Row drag** keeps the last end when the finger leaves the board. **Pinch** goes through `pinchZoom`. Preview re-check on snapshots is limited to 5 Hz. New API: `setTouchConfirm("auto"\|"on"\|"off")`, `touchConfirm()`. |
| `src/client/Controllers/State.luau` | `State.anchors` is cached per snapshot list and de-duplicated per cell (was ~600 tables per pointer move/snapshot with 300 monsters). Track 11 request: `settings.matchTipsSeen = false` default. Track 6 request: the snapshot assembler and per-board timestamps reset on every MatchInit. |
| `src/shared/Locale/en.luau` | `[Track 10]` block: `TAP_AGAIN_TO_BUILD`, `TAP_AGAIN_TO_BUILD_ROW`. |
| `docs/PERFORMANCE.md` | Network bullet, culling, three-tier quality, targets, a new "Alpha load analysis" section, and Track 2's attack-cue / tower idle numbers (96-Part + 5-emitter pool, 140 particles/s, 30 Hz idle with ≤ 160 parts, `Cues` = live effects). |

## New features

### Touch (InputController)
- **Tap to build:** unchanged in build mode. With confirm on, a tap only arms the cell.
- **Confirm-to-place:**
  - A tap, an aim release or a row release shows the ghost, the route, the cost and "Tap again to build".
  - Tapping an armed cell builds. Tapping another own cell re-arms there. Tapping off the board disarms.
  - Two-finger camera moves keep the armed placement. Changing or leaving build mode clears it.
  - The server re-checks validity as always, and the client re-checks it before sending.
  - Setting: LocalPlayer attribute `ETD_TouchConfirm` = `"on"` / `"off"` / nil. Nil means auto, which is **on for phones** and off for tablets and PC.
- **Long press (0.45 s, finger still):**
  - On an own tower: opens the tower panel and leaves build mode.
  - On a monster: opens the info card.
  - On an empty cell in build mode: starts aiming, so the ghost appears under the finger.
  - Otherwise it does nothing. Lifting the finger after a long press never builds.
- **No accidental builds while panning:**
  - Two fingers are always camera, as before.
  - A finger that moves more than 14 px cancels the long press.
  - In build mode, one-finger drag aims and never pans. With confirm on, even a stray tap only arms.
- **Drag rows on touch:** Row mode plus a one-finger drag works as before. If the finger slides off the board, the last row end is kept.
- **Pinch zoom:** zooms around the pinch centre and applies directly, so it feels glued to the fingers like the two-finger pan.

### Camera on small screens
- Compact layouts (viewport < 900×560) fit the board into the HUD-free area with a 3 % margin. At 844×390 the board grows from ~188 px tall at distance 105 to roughly the full free height.
- PC keeps the owner-verified framing.

### Rendering
- **LOD tiers:** high / medium / low (budgets in PERFORMANCE.md).
- **Culling:** the inspected board and the own board are rarely on screen together, so per-frame monster work roughly halves while inspecting.
- **Gait pose:** focused board only, and only within camera distance 140 (high) or 110 (medium).
- **Bars and status FX:** budgets per tier.

### Network
- **Record size:** −33 % per monster, and 3 packets instead of 5 for a full board.
- **Worst case per client:** own board 150 @ 10 Hz plus inspected board 300 @ 5 Hz ≈ **24 KB/s** of snapshots (was ≈ 36), plus ~1–2 KB/s of state. Packets go from ~55/s to ~35/s.
- **Server egress:** ≈ 260 KB/s with 10 players.
- **Space / My maze:** now stops the inspected stream. Before, the Space key left it running.

## Hook API for Tracks 2 and 3 (as implemented)

1. **Track 3, monster pose:** `MonsterModels.pose(look, rec.rot, body, now, rec.phase)` replaces `rec.rot + body` in `renderMonsters`. It runs only on the focused board, only while that board is on screen, and only when the camera is closer than `Quality.budget("animZoom")` (140 high / 110 medium / never on low). Other boards and zoom levels use `rot + body`. The settle rule is unchanged: posed rigs hold their pose while settled. Bubble, ring and pick disc follow the unposed position.
2. **Track 3, boss entrance:** `MonsterModels.bossEntrance(look, target - look.lift)` is called when a boss rig is created on the focused board. This includes the "boss reveal" when such a board is first inspected.
3. **Track 3, ring colour:** `acquireAura(size, look.auraColor)`. Pooled rings are recoloured on reuse.
4. **Track 2, tower idle animation:** AttackCues already calls `TowerModels.animate(now, slot)` for the focused board when not in low quality. BoardRenderer does **not** call it again; I removed my own planned hook to avoid a double call.
   - **Done by Track 2:** AttackCues gates the call with `ctx.BoardRenderer.animAllowed()` (tier and zoom) and `ctx.BoardRenderer.boardVisible(slot)` (false while that board is culled). Keep these two names stable.
   - Example: `if not low and ctx.BoardRenderer.animAllowed() and ctx.BoardRenderer.boardVisible(slot) then TowerModels.animate(now, slot) end`.
   - `animAllowed()` is false on low, and false on medium beyond 110 studs. Use `Quality.extras()` instead if tower idle animation should be high-only.

## What was verified and how
- `python3 tools/lint/luau_blocks.py`: 71 files, 0 problems.
- **Snapshot bit layout:** checked with a Python port of `pos()` and the packing. Values round-trip, the maximum packed value is < 2^31, and clamping is checked. The specs encode the same cases (they run in the Studio test place).
- **Camera framing:** projection numbers computed in Python for 1280×720, 1920×1080, 1024×768, 844×390 and 667×375. At distance 105 the board fits every free area. On phones it uses only ~50 % of the free height, which is why compact layouts zoom in.
- **Shared Logic:** not changed (Snapshot is under `Net`), so there are no golden changes. hpCode caching uses a weak table, not a Board field.
- **MatchService compatibility (read only):** it uses only `Snapshot.encodeBoard`, so the new chunk size and record size need no server change.

## What needs Studio or devices
- Run the specs (Misc.spec snapshot block).
- Every scenario below.
- In particular:
  - framing on a notched phone (MN-4 origin convention);
  - culling pop-in when panning fast (margin 12 studs, 0.1 s);
  - the confirm-to-place feel;
  - long-press timing.

## Device test scenarios (pass criteria)

Read the numbers from:
- `workspace.ETD_Client` attributes (`FrameMs`, `Tier`, `Reason`, `Monsters`, `FullTowers`, `ProxyTowers`, `StatusFx`);
- the `Parts` attribute of the client scenery folder `ETD_Env` (Track 1), recorded per tier;
- the Developer Console (F9): Memory, Network, Stats;
- the MicroProfiler label `ETD_Monsters`.

The test scene is from PERFORMANCE.md: a 10-player solo vs AI match (9 Legendary bots) past wave 30, plus a second client sending MAX of a cheap monster to the tester.

| # | Device / setup | Steps | Pass criteria |
|---|---|---|---|
| D1 | Studio Device Emulator: iPhone 14 (844×390) landscape, and the smallest Android preset (e.g. 640×360) | Start a solo match and wait for the first framing | `Tier` = low, `Reason` = smallTouch. The own board fills the HUD-free area, is centred, and nothing is under the top bar or notch. Tower level badges are readable. HUD fits (QA MN-6). |
| D2 | Same emulator | Build mode → tap a cell | A ghost and "Tap again to build · N gold" appear and no tower is built. A second tap builds it. Tapping another cell moves the ghost. |
| D3 | Same emulator (mouse emulates one finger, Ctrl or Shift for pinch where available) | One-finger drag with build mode off; long press on own tower; long press on a monster | Drag pans. Long press opens the tower panel or monster card and never builds. |
| D4 | Studio Device Emulator iPad (1024×768 or larger) | Start a match | `Tier` = medium, `Reason` = tablet. Confirm-to-place is off: a tap builds directly. Gait is visible at the default zoom and stops beyond 110 studs. |
| D5 | Studio PC window 1280×720 | Space / My maze, panels open and closed | Framing is identical to the 10 Dec build (distance 105). After pressing Space while inspecting, the Network tab shows only own-board snapshot traffic within ~1 s. |
| D6 | Physical mid-range phone (Roblox app, Android ~2021 or iPhone 11), Wi-Fi then 4G | Late-game test scene for 10 min, flick between opponents every 2 s for 30 s | `FrameMs` ≤ 33 (30 FPS) on average and no visible hitch > 100 ms when switching. Client memory stops growing after 10 min. Ping ≤ 250 ms on 4G with no upward trend. Received data ≤ 30 KB/s. Health bars and boss bar are readable at arm's length. |
| D7 | Physical tablet (iPad 9th gen or Android 10") | Same as D6 | `FrameMs` ≤ 25 average. Tier stays medium (or steps to low, reported in `Reason`). Two-finger pan and pinch stay glued to the fingers. |
| D8 | PC (mid-range laptop) | Same as D6 | `FrameMs` ≤ 16.7. `ETD_Monsters` ≤ 2 ms. Tier stays high. ≤ 26 KB/s received. |
| D9 | Any touch device | Two-finger pan in build mode; put the 2nd finger down 100–200 ms after the 1st | No tower is ever placed. With confirm on, an armed ghost survives the pan. |
| D10 | Any | Inspect a board with a boss already on it | The boss flourish plays once, the ring has the per-boss colour (Titan ember), and the picked-boss disc appears even when picked from the BossBar before the rig exists (MN-1). |

## Risks
- **8-byte record ids:**
  - Ids are `id % 65536` of a server-wide counter. A collision needs 65 536 spawns server-wide during one monster's life (more than 1 h at a realistic ~15 spawns/s; monsters live minutes).
  - The effect would be cosmetic: one rig jitters.
  - BossBar picks "the lowest id" as the main boss, so a wrap can swap which boss is main once (cosmetic).
- **Snapshot precision:** positions are now 1/96 cell (0.04 stud) instead of 1/100. This is not visible.
- **MN-4 origin convention:** assumes GUI AbsolutePosition is measured below the GUI inset (standard Roblox convention). If a notched device shows a vertical offset, drop the `+ inset` in `guiOrigin`.
- **Culling:** a board panned into view can show stale rig positions for ≤ 0.1 s (then they snap). Fast flicks may pop slightly.
- **Confirm-to-place default on phones** changes the phone tap flow, which no one has tested yet. Reverting it is one line (`touchConfirm` auto → false).
- **Tablets start on medium:** fewer status particles, no floating bob.
- **Fit distance** depends on `Hud.freeRect` (Track 4). If Track 4 changes its meaning, phone framing changes with it.

## Proposals needing owner decisions
1. **Confirm-to-place on by default on phones** (off on tablets and PC). Alternative: off everywhere, as an option only.
2. **Persist** `ETD_Quality` and `ETD_TouchConfirm` in profile settings. This needs a Track 9 schema addition with a default (backwards compatible) and a Track 4 toggle in the settings panel. Today they are per-session attributes.
3. **QA F-m12** (≈ 8.6 snapshots/s instead of 10, because `snapTimer = 0` drops the remainder): my bandwidth judgement is to **keep it**. It saves ~14 % and the client interpolates over the measured interval. If Track 6 wants exact 10 Hz, use `snapTimer -= SNAPSHOT_INTERVAL`.

## Requests to other tracks
- **Track 6 (MatchService):**
  - Optional: send the own board at 5 Hz while the player inspects another board (`ctx.views[player] ~= pid`). The camera is on the other board and BoardRenderer culls it. Saves up to ~6 KB/s per inspecting player.
  - Update the comment at the head of `sendSnapshots`: records are now 8 bytes, 100 per chunk.
- **Track 4 (Hud / settings UI):**
  - Add a "Graphics: Auto / High / Medium / Low" selector (`Quality.setOverride`).
  - Add a "Tap twice to build: Auto / On / Off" selector (`ctx.InputController.setTouchConfirm`).
  - Keep `Hud.freeRect` accurate on compact layouts, because the camera now fits the board to it.
- **Track 11 (Tutorial):** `TIP_BUILD_TOUCH` says "tap a cell … to build". With confirm on for phones, consider "tap a cell, then tap again to build" when `ctx.InputController.touchConfirm()` is true.
- **Track 9:** see proposal 2.
- **Track 12 (QA):** MN-1, MN-3 and MN-4 are addressed here. Please re-review the Snapshot specs and the confirm/long-press flow.
