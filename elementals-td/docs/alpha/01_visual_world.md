# Track 1: Visual world (alpha)

Goal: a bright, coherent, recognisable world in the GDD §11 / VISUAL_IDENTITY style. Everything is built in code from Parts, Enum.Material and the built-in default sky and particle texture. There are no asset ids and no Toolbox content.

Gameplay readability comes first:
- Nothing is placed on a board.
- Everything south of a board (the camera side) stays under the 58° camera ray.
- Neon is used only on small accents.

## What changed (files)

| File | Change |
|---|---|
| `src/server/Services/WorldBuilder.luau` (own) | Extended, not rewritten. Public API is unchanged: `LOBBY_CENTER`, `build`, `padTriggers`, `updatePad`. Instance names that other code uses are unchanged: `World/Lobby/BoxN/Pad`, `Trigger`, `Sign/Info`, `Boards/BoardN/Plate` (attribute `Slot`). New: a terrace, board frames, the lobby layout and the World attributes `Mode` and `LobbyCenter`. |
| `src/client/Controllers/Environment.luau` (new, own) | Client scenery and lighting quality toggles. Static, deterministic (seeded `Random`), rebuilt only when the quality tier changes. |
| `default.project.json` (Lighting section only, own) | Lighting properties, plus Sky, Atmosphere, ColorCorrection, Bloom and SunRays children. |
| `src/client/init.client.luau` (shared, Edit only) | One line: `"Environment"` added to `ORDER`, right after `BoardRenderer` so Quality is already started. The line has a `[Track 1]` comment. |

No Locale change: the title sign uses the existing keys `GAME_TITLE` and `SLOGAN`.

## New features

### Match area (server, `WorldBuilder`)

**Terrace**
- A light warm-stone Concrete terrace runs under the whole 5×2 board field. Its top is at y 0.1.
- A low curb (0.6 studs) surrounds it.

**Board framing** (per board, all outside the plate)
- Layers, from the plate outwards: cream plate, then a 0.6-stud gap, then a white Marble rail (top 0.2 above the plate), then gold Metal corner caps (top 0.4 above the plate). All of it sits on a blue-grey Slate plinth that extends 5 studs beyond the plate.
- The 0.6-stud gap is deliberate. Track 10's own-board outline (`BoardRenderer.drawOutline`, a 0.5-stud band around the plate) is drawn there, so it stays visible and is framed by the rail.

**Entrance and exit markers** (in addition to the existing Neon cell tiles)
- **Entrance arch:** behind the entrance cell, on the north side, away from the camera. It has two marble pillars, a green lintel and a small Neon gem. It reads like the monster gate and cannot hide cells, because the camera looks from the south.
- **Exit:** two short marble posts with small red Neon caps (2.2 studs tall, at least 2.9 studs from the edge) and a flat red goal strip just south of the exit cell.
- **Camera check:** at pitch 58° the camera ray rises 1.6 studs per stud, so an object 2.2 studs tall 2.9 studs away from the board hides nothing. The corner caps hide at most about 0.05 stud of a corner cell.

**Unchanged:** the plate, the 42 grid lines, the Neon entrance/exit tiles and their colours. The client uses plane math for input (`CameraController.groundPoint`), so the new parts cannot affect picking. They are `CanQuery = false` anyway.

### Lobby (server, `WorldBuilder`)

**Plaza layout**
- A Concrete plaza with a pale-blue **ring track** (radius 58 to 90) under the ten pads.
- A gold-rimmed marble **medallion** under the spawn.
- **Paths** from the medallion to each pad.

**Pads**
- Pads are now turned to face the plaza centre. The trigger turns with them, and `LobbyService.padUnder` already tests in trigger space, so this is rotation-safe.
- Each pad has a darker **base slab** in its own colour.
- Two small **lanterns** stand at the outer corners.
- The sign post moved to the **outer side** of each pad (radial), so every billboard stands behind its pad when seen from the centre. Before, all signs were on the north side. The post now has a colour cap.
- Billboard content, size and `MaxDistance` are unchanged.

**Element pillars**
- Four pillars at radius 32, placed midway between pads so they never stand on a path.
- Each has a marble base and column, a gold capital and a topper in its element's silhouette family:
  - Fire: orange diamond
  - Water: glass ball
  - Earth: stone block with a green crystal
  - Air: upright glass ring
- This matches the tower, monster and icon vocabulary, so "orange diamond = Fire" also holds in the lobby.

**Title sign**
- Placed beyond the north rim, facing the spawn (avatars spawn looking north).
- A blue panel between marble pillars with gold trim, showing `ELEMENTALS TD` and the slogan.

**Rim**
- The rim is now stone with the old sky-blue colour as a cap.

### Scenery (client, `Environment.luau`)

**Hills**
- A ring of 12 large Grass hills 640 to 760 studs out. It hides the edge of the 2048-stud ground plate and is softened by the Atmosphere haze.

**Board field**
- **Element shrines:** four of them (Fire brazier and diamond, Water fountain and orb, Earth slab with crystals, Air pylon with ring), placed north of row 1 above the column gaps. You see them at the top of the screen when looking at row 1.
- **Planters:** low hedge planters with flowers in the 40-stud gap between the two board rows. Hedge top is 1.6 studs, at least 12 studs from any board.
- **Trees:** around the terrace, at least 14 studs outside it. A few blossom-pink trees are mixed in for the "bright, friendly" feel. Two clear zones:
  - Trees keep clear of the shrines, the MatchSpawn and the lobby approach in lobby/Studio servers.
  - On match servers (no lobby) a few extra tree and rock clumps fill the view north of the field.

**Lobby**
- Four element **gardens** in the plaza corners, on the same compass as the pillars: Fire NE, Water SE, Earth SW, Air NW. Each has a lawn, a shrine, flowers and a tree.
- Shrine bodies collide with the local avatar, so you do not walk through the fountain.
- Element-coloured **banners** on the rim.
- A ring of **trees** outside the rim, skipping the title sign and the side facing the board field.

### Sky, lighting and atmosphere (`default.project.json`)

| Setting | Value |
|---|---|
| Ambient | 0.5, 0.52, 0.58 |
| OutdoorAmbient | 0.56, 0.58, 0.62 |
| Brightness | 2.6 |
| ClockTime | 14.25 |
| GeographicLatitude | 32 |
| GlobalShadows | on |
| ShadowSoftness | 0.35 |
| EnvironmentDiffuseScale | 0.35 |
| EnvironmentSpecularScale | 0.25 |
| ExposureCompensation | 0 |

Lighting children:
- **Sky:** default built-in skybox, sun size 14.
- **Atmosphere:** density 0.24, offset 0.12, light-blue colour and decay, haze 0.9, glare 0.15. This is a light haze: boards about 200 studs away stay crisp.
- **ColorCorrection:** saturation +0.12, contrast +0.06, brightness +0.02, very slight warm tint.
- **Bloom (subtle):** intensity 0.35, size 18, threshold 1.6. Only Neon accents bloom.
- **SunRays:** intensity 0.04.
- `Technology` is deliberately not set. It is not scriptable, so Rojo live-sync cannot set it.

### Low-quality hook

`Environment` uses Track 10's tiers:
- **Event:** `Quality.onTierChanged`. It falls back to `onChanged` and `isLow` if those are missing.
- **Debounce:** rebuilds are delayed 0.5 s.
- **Measurement:** the build writes the attributes `Quality` and `Parts` on `workspace.ETD_Env`.

| Tier | Scenery | Effects |
|---|---|---|
| high | full | sparkle particles (built-in texture, rate 3, 4 to 8 emitters), client Clouds, SunRays, Bloom |
| medium | same geometry as high | no particles, no clouds, no SunRays. Bloom stays. |
| low | about 1/3 of the parts: no flowers, banners or second canopies; tree spacing 44 instead of 26; no Glass or transparency; scenery casts no shadows | Bloom, SunRays, clouds and particles all off |

The server world (frames, pads, pillars) is the same on all tiers. It is static, anchored geometry.

### Part budget

| Where | High | Low |
|---|---|---|
| Server, per board | 63 (was 45: +1 plinth, +4 rails, +4 caps, +4 arch, +4 exit posts, +1 goal strip) | same |
| Server, ten boards + terrace | 636 | same |
| Server, lobby | 141 (pads 9 each) | same |
| Server, match server | ~637 | same |
| Server, lobby server (Studio: lobby + boards) | ~778 | same |
| Client `ETD_Env`, lobby server | ~460 | ~165 |
| Client `ETD_Env`, match server | ~360 | ~130 |

- All parts are anchored and built once.
- Decoration is `CanCollide`/`CanQuery`/`CanTouch` false and `CastShadow` false, except trees and shrines on high/medium.
- There are no per-frame costs and no Heartbeat connections.

## What was verified and how

- `python3 tools/lint/luau_blocks.py` reports 0 problems (71 files).
- `default.project.json` parses as JSON.
- New or edited text uses ASCII only. The billboard status keeps its existing Latin-1 `·`.
- Geometry was checked by hand against `Layout`:
  - CELL 4, GAP 24, COLUMNS 5, BOARD_Y 0.5.
  - Board corners: x 0, 104, 208, 312 and 416; z 0 and 120.
  - Camera: `PITCH` 58°, looking north from the south, `MAX_DIST` 190, focus clamp ±20.
  - Nothing overlaps a plate. Nothing on the south side is higher than 1.6 × its distance from the edge.
  - Row gap pieces (exit posts at about z 83.4, planters at z 98.5 to 101.5, arches at about z 117) do not overlap.
- Lobby geometry:
  - Pads (radius 72) sit inside the ring (radius 90).
  - Pillars at 54°, 126°, 234° and 306° fall midway between the pads at 36° steps, clear of the paths.
  - Corner gardens are about 55 studs from the nearest pad and inside the rim.
  - Trees are outside the rim and do not lie between the lobby and the field.
- Things other code depends on:
  - `LobbyService` only uses the trigger CFrame and size, `Touched` and `TouchEnded`. Pad, trigger and sign names, and trigger size, are unchanged. `LobbyUI.padPart` (`World/Lobby/BoxN/Pad`) still resolves.
  - Avatar parking (`MatchService`, y ≈ −29.5 under the ground) is unaffected.
- No Logic changed, so golden files and specs are not affected.

## What needs Studio or devices

1. **Overall look.** Check it on PC and phone, both in the lobby (third-person) and in a match at default zoom (105), max zoom (190) and min zoom.
   - Are the grid lines, towers and monsters still crisp?
   - Is the Atmosphere haze on far boards acceptable? If not, lower `Density` to about 0.18.
2. **Lighting duplicates.** If the place file already has Lighting children named differently from these (a new baseplate ships `Sky`, `Atmosphere`, `Bloom`, `SunRays`, `DepthOfField`), Rojo matches by name and class. Any other-named duplicates (for example a second Atmosphere) should be deleted in Studio.
3. **Material availability.** Confirm `Concrete`, `Slate`, `Marble`, `Metal`, `Fabric`, `Grass` and `Wood` on Parts. These are classic materials, so they are expected to work.
4. **Shapes and orientation:**
   - The Fire diamond (45°/45°) looks like a diamond.
   - The Air rings stand upright and face the plaza.
   - Banner flags lie along the rim.
   - The title sign text faces the spawn (`SurfaceGui` Face `Back` = +Z) and reads well from the spawn.
5. **Rotated pads.** Joining by walking on, walk-off and the `ETD_MyBox` highlight all still work. The billboards stand on the outer side.
6. **Collisions.** The local avatar collides with lobby shrine bodies (client parts). Also confirm the Rojo-synced `SpawnLocation` still spawns players on the medallion.
7. **Performance and quality switching.** Read `ETD_Env.Parts` and FrameMs on a phone in low tier. Force each tier with the `ETD_Quality` attribute and check that the scenery rebuilds once (`ETD_Env.Quality`).
8. **Clouds.** They are created on the client under Terrain in high tier only. Check that they render locally. If the place already has a Clouds instance, Environment leaves it alone.

## Risks

- **Haze.** Atmosphere and ColorCorrection change the look of every tower and monster colour slightly (saturation +0.12). Element colours should still separate, but check Air (pale) against the cream plate.
- **Heavier lobby.** The Studio lobby now has about 780 server parts plus about 460 client parts on high. This is static and anchored, so it should be fine, but it is not measured.
- **Avatar collisions.** Client-side colliding parts in lobby gardens only affect the local avatar. Other players' avatars, simulated by their owners, also collide on their own clients, so behaviour matches.
- **Pad rotation** is a visible change. The logic is rotation-safe, but any future code that assumes axis-aligned pads must use the trigger CFrame.

## Proposals needing owner decisions

- **P1-1:** Board name plates (the player name on the plinth's south face, via `SurfaceGui`) for spectating and inspection. This needs data from the client (`BoardRenderer`, Track 10), so it is deferred.
- **P1-2:** Element-themed board plinths per player (for example a cosmetic "board floor" from GDD §10). The current plinth is neutral slate on purpose, because element mixes are per player. It could become a Robux cosmetic later (cosmetic only, D46).
- **P1-3:** Shadows on low tier. Turning `Lighting.GlobalShadows` off locally on phones would save GPU time but flatten tower heights. Currently left on.

## Requests to other tracks

- **Track 10 (performance):**
  - Please add `ETD_Env.Parts` to the PERFORMANCE.md measurement list.
  - Keep the own-board outline inside the 0.5-stud band next to the plate. The frame leaves 0.6 studs free.
  - If the camera ever gets yaw rotation or a lower pitch, tell Track 1: the arch and exit-post heights assume the 58° view from the south.
- **Track 4 (UI):** none needed. Optionally, a quality selector in settings could call `Quality.setOverride`; Environment follows it automatically.
- **Lead:** The `init.client.luau` ORDER line for `Environment` is already in place. Track 11 added `Tutorial` after it; there is no conflict.
