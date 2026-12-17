# Graphics before v1: the board (plate, frame, entrance, exit, terrace)

The owner asked for a graphics upgrade before the first public version, because the look also helps keep players. This pass covers the **board**: the 20x20 build plate each player mazes on, its frame, the entrance and exit, and the terrace around the board field. Tower models are a separate pass (`16_graphics_towers.md`).

Direction: bright, rounded, sunny, "premium Roblox", for kids and young players. It continues the greener rc4 look (`13_lobby_colour.md`). The maze must get **easier** to read, not harder.

**Round 2.** Round 1 kept the cream plate and added a lot of small detail. Reviewed at the game camera, it was only a small step up: most added parts were sub-pixel, and the pale plate, grey plinth and sand foreground dominated. Round 2 follows an art-director critique plus lead decisions:
- a spring-meadow plate
- a dark navy "ink outline" plinth
- a fixed player colour per slot
- a yellow own-board outline
- clearer entrance and exit
- a bigger portal
- a heart crystal at the exit
- sunnier sand
- fewer sub-pixel parts

Files changed:
- `src/server/Services/WorldBuilder.luau`
  - `buildTerrace`, `buildBoardFrame` and `buildBoard`
  - new helpers `cyl` / `ball`
  - colour constants: `PLATE`, `LINE` and `PLINTH` changed; `TERRACE` changed (used only by the terrace); new board constants
  - lobby, pads, signs and leaderboard are unchanged
- `src/client/Controllers/BoardRenderer.luau`: **one value only**. The own-board outline colour in `drawOutline` changes from blue 52,132,255 to sunny yellow **255,210,60**. Nothing else in that file changed.
- `tools/visual/board_preview.py` (new): preview renderer, see "Preview".
- `docs/alpha/img/board_after.png`, `board_after_portal.png`, `board_after_exit.png` (regenerated). `board_before.png` is kept from round 1.

`src/client/Controllers/Environment.luau` is not changed.

Everything is built in code from primitive Parts and built-in materials. There are no meshes, asset ids, textures, decals or Toolbox items.

## Preview images (design aid, not the game)

| | |
|---|---|
| Before (git HEAD, rc4) | `docs/alpha/img/board_before.png` |
| After, default camera | `docs/alpha/img/board_after.png` |
| After, close-up of the entrance portal | `docs/alpha/img/board_after_portal.png` |
| After, close-up of the exit heart crystal | `docs/alpha/img/board_after_exit.png` |

The images come from `python3 tools/visual/board_preview.py`. Use `--only-after` to keep the before image. The script mirrors the old and new `buildBoard` / `buildBoardFrame` / `buildTerrace` in Python and draws them with a small z-buffer renderer. The camera is the default match camera: pitch 58 degrees, distance 105, FieldOfView 70, looking north, board 3 in focus. The scene also has:
- placeholder towers. In the after images: Earth is a chocolate-brown block with a green crystal and Air is white with cyan, matching the tower pass.
- the white route line
- the blue range disc
- the own-board outline: blue before, yellow after
- a few monsters

**The preview is a design aid, not the game.** It uses raw Part colours and flat shading. It has no Roblox lighting, shadows, material textures, Atmosphere or ColorCorrection, and Neon bloom is only approximated. In Studio everything will look warmer and more saturated (rc4 lighting). Use the preview for layout, proportions, heights and colour balance. Judge the final look in Studio.

## What changed

### Plate

| | Before | After |
|---|---|---|
| Plate | cream 238,232,214 | **spring-meadow green 160,214,100**, SmoothPlastic (no Grass texture). Luma about 194 (Rec. 709), yellow-leaning. |
| Row stripes | none | **every second row 146,204,90**, 10 flat parts, **0.03 thick**, sitting on the plate. Like a mowed lawn: rows are the hard direction to count from the tilted camera. |
| Grid lines | 42 lines, 0.12 wide, 196,188,166 | same 42 parts and height (0.04). Minor lines 128,182,84. **Every 5th line and the border** are 0.2 wide, 96,146,66. Cells can be counted in blocks of five. |
| Entrance / exit tiles | full Neon tile (bloomed to white) | **saturated SmoothPlastic tile** (entrance 40,190,100; exit 225,55,55), 0.05 high, plus a **Neon inset** 2.4 x 2.4, 0.06 high, on top. +2 parts. |

Plate unchanged: name `Plate`, `Slot` attribute, size, top at y 0.5, collision and query settings.

The plate is never coloured per player.

Layers on the plate:

| Layer | Top (studs above the plate) |
|---|---|
| Plate | 0 |
| Stripes | 0.03 |
| Grid lines | 0.04 |
| Tiles | 0.05 |
| Neon insets | 0.06 (the old tile height) |

The route line (0.08), range disc (0.02 to 0.08), selection ring and ghosts all lie above or through these layers as before.

### Frame and player colour

| | Before | After |
|---|---|---|
| Plinth | blue-grey Slate 122,134,156 | **deep navy Slate 52,72,120**. It shows as a dark "ink outline" in the 0.6-stud gap and around the rail, and separates the green plate from the green lawn. It echoes the logo blue. |
| Own-board outline | blue 52,132,255 | **sunny yellow 255,210,60** (BoardRenderer), on the navy gap |
| Rail | honey WoodPlanks block | sandstone base (top 0.05 above the plate) with a rounded honey-wood log (top 0.85 above the plate) |
| Openings | none | The north and south logs open at the entrance and exit cells. Gold knobs sit on the 4 log ends at the openings. |
| Corners | gold Metal block | **drum in the slot's player colour** (SmoothPlastic, top 0.7 above the plate) |
| Lawn ring | - | flat Grass apron 2 studs past the plinth |

**Player colour.** Each slot has a fixed colour, `PAD_COLORS[slot]`, the same list as the lobby pads. Slot 1 is coral, 2 orange, 3 yellow, 4 green, 5 teal, 6 sky, 7 blue, 8 violet, 9 pink, 10 silver. It is set once at build time on the four corner drums and the portal's top beam. There is no runtime logic and no extra parts. It is never used on the plate or in the gap.

Round 1's sub-pixel parts are removed: the 6 gold rail bands and the 4 gold corner knobs.

### Entrance portal (north, away from the camera)

- **Pillars:** two round sandstone pillars, now 8 studs tall, with gold knobs.
- **Top beam:** in the slot's player colour, with a green Neon diamond gem. The top is about 10.3 studs.
- **Ring:** a blue-violet slate ring, now **8 across** (was 6.4). It holds a more saturated teal swirl (40,210,170, 6.3 across), an off-centre mint disc (4 across) and a small Neon core (1.5). It reads as a gate at the default zoom.
- **Path:** a short cobblestone path from the portal to the rail opening.

### Exit heart crystal (south, camera side, kept low)

Round 1's red goal disc read as a "stop button", and its two little towers were sub-pixel. Both are removed. The new exit is:
- a round **sandstone dais**, 6.4 across, top 0.1 above the plate
- a **gold ring**: a 5.6 gold disc, 0.1 thick, with a pale-pink inner disc (4.2 across, 255,214,222) on it
- a turned **pink-red Neon heart crystal** (255,80,110), about 1.3 tall

The highest point is 1.47 studs above the plate.

### Terrace

| | Before | Round 1 | Round 2 |
|---|---|---|---|
| Terrace | 204,178,138 | 204,178,138 | **sunny sand 236,210,160** |
| Paving band inside the curb (new) | - | 182,152,112 | **214,180,130** |

The band is flat, 3 studs wide, top 0.14, and at least 9 studs from any plinth.

## Camera and readability checks

The camera has pitch 58 degrees and no yaw, and looks north from the south. It can pan across the whole field and zoom from 28 to 190. Three rules apply:

1. **On the plate:** nothing is higher than 0.04, except the entrance and exit tiles and their insets (one cell each, at most 0.06).
2. **Outline gap** (plate edge to 0.6 studs out): nothing stands above the plinth.
3. **South side (camera side):** within the plate's X range, every piece's height above the plate is less than 1.6 times its distance from the south edge.

| South piece | Top above plate | Nearest distance from edge | Limit (1.6 x d) |
|---|---|---|---|
| Rail base | 0.05 | 0.6 | 0.96 |
| Rail log | 0.85 | 1.0 | 1.6 |
| Gold log knobs at the exit opening | 0.93 | 0.93 | 1.48 |
| Exit dais | 0.1 | 2.2 | 3.5 |
| Gold ring / pink inner disc | 0.24 | 2.6 | 4.2 |
| Heart crystal | 1.47 | ~4.3 | ~6.9 |

The south corner drums (top 0.7) stand outside the plate's X range, so no camera ray to a cell passes through them.

The portal is north of its board. For the second row of boards it stands between the rows. A camera ray to a first-row cell passes it at about 19 studs high at the closest zoom, which is well above its 10.3 studs.

`board_preview.py` checks rules 1 to 3 automatically and prints the result. NEW passes. OLD fails rule 2 four times, because its gold corner caps reach into the outline band.

What the preview shows, at distances 105 and 45:
- The board now reads as a bright lawn framed by a dark navy line. The yellow own-board outline and the slot-coloured portal beam and corners show at the default zoom.
- Rows and blocks of five are easy to count.
- The white route line stands out clearly on the green.
- Brown Earth, white Air, blue Water and orange Fire towers all separate from the plate.
- Entrance and exit read as a green gate and a pink heart. Neither bloomed to white in the preview.
- **Weaker: the range disc.** It is client blue at transparency 0.82, and on the green plate it reads as a soft darker-green patch rather than blue. It is still visible, but much less than on cream. It is set in BoardRenderer `placeRange` (not changed here, by instruction). See "Open points for the lead".

## Part counts (server, static, anchored)

All new parts use `decor()`: `CanCollide`, `CanQuery`, `CanTouch` and `CastShadow` are all false.

| | Before (git HEAD) | Round 1 | **Round 2** |
|---|---|---|---|
| Plate + stripes + grid + tiles (+ insets) | 45 | 55 | **57** |
| Plinth + lawn ring | 1 | 2 | **2** |
| Rail (bases, logs, knobs; round 1 also bands) | 4 | 20 | **14** |
| Corners | 4 | 8 | **4** |
| Entrance (arch / portal + path) | 4 | 11 | **11** |
| Exit | 5 | 8 | **4** |
| **Per board** | **63** | 104 (+41) | **92 (+29, budget 45)** |
| Ten boards | 630 | 1040 | **920** |
| Field (ground, terrace, curb, paving band) | 6 | 10 | **10** |
| **Match server** (+ MatchSpawn) | **~637** | ~1051 | **~931 (+294, budget 500)** |
| Lobby server in Studio (lobby + boards) | ~786 | ~1200 | **~1080** |

Shapes per board: 18 cylinders and 7 balls. The rest are blocks.

Neon per board, all at most about 2.4 studs:
- 2 tile insets
- the portal gem and core
- the heart crystal

These are server parts. They replicate to every device, phones included, and the quality tiers do not reduce them. They are static, anchored and never updated.

## What the owner should check in Studio

1. **Overall look** at zoom 105 and 190, on PC and phone. Does the board feel like a sunny lawn and look clearly better than rc4?
   - If the green is too strong: `PLATE` towards 170,220,116 and `STRIPE` towards 156,210,104 (keep the plate yellow-leaning and light).
2. **Readability on green.**
   - Route line, ghosts (green "ok" ghosts against the green plate in particular), selection ring and **range disc**.
   - Earth (brown + green crystal) and Air (white + cyan) towers.
   - Monsters: Earth golem and other green monsters on the green plate.
3. **Flicker (z-fighting).** Lead decision: stripes are 0.03 and lines 0.04.
   - Stripes sit 0.03 above the plate, which is safe, but only 0.01 below the lines.
   - The Neon tile insets are 0.01 above their tiles.
   - Watch far boards at zoom 190 while panning. If lines or insets flicker, the fallback is thinner stripes (0.02) or a full-Neon tile without inset.
4. **Placement and input.**
   - Click, tap, drag rows and long-press next to the frame, entrance and exit. Everything must work as before.
   - Picking uses plane math (`CameraController.groundPoint`), not part raycasts, and all new parts are `CanQuery = false`.
5. **Own-board outline.** The yellow band should sit cleanly in the navy gap. It replaces blue; blue is still used for selection and range.
6. **Player colours.** Each board's corners and portal beam should match its lobby pad colour.
7. **Cylinder orientation.**
   - The logs should lie along the rails.
   - The portal discs should face south.
   - The drums, dais, ring and inner disc should be upright and flat.
8. **Neon and Bloom.** The tile insets, portal gem and core, and the heart should glow without turning into white blobs.
9. **Frame time on a phone** with ten boards (about 294 more static server parts than rc4).

## Open points for the lead

- **Range disc on green.** Blue at transparency 0.82 is weak on the meadow plate. A one-value change in BoardRenderer `placeRange` would fix it: transparency about 0.7, or a lighter, brighter blue. That is outside this task's permission.
- **Green "ok" ghosts and route preview** (`ROUTE_OK` 80,215,120) on the green plate. These were not rendered in the preview. Check them in Studio. They may need a brighter or more cyan "ok" colour.

## Not verified

Nothing was run in Studio. No `luau`, `rojo` or Roblox binary was available or used. In particular these are unverified:
- the real look under rc4 lighting
- z-fighting
- bloom on the insets and heart
- cylinder orientation
- frame time

Checks that were run:
- `python3 tools/lint/luau_blocks.py`: 0 problems.
- Forward-declaration scan: 0 findings.
- All new text is ASCII.
- The preview's geometry checks pass.
