# Track 1 follow-up: lobby colour, warmth and light (alpha rc3 feedback)

Owner feedback after the rc3 playtest (translated from Danish): "The lobby looks very white and bright. I want more colour, warmth, contrast and atmosphere. More natural green areas. Clearer colours from the four elements. More variation in materials and surfaces. Check whether brightness, Bloom or other light effects are too strong. Keep the bright, inviting look; it must not become a dark game."

This is an evolution of the Track 1 style (`01_visual_world.md`), not a replacement. The layout, silhouettes, gold accents, pads, billboards and all names are unchanged. What changed is the light and the surfaces.

Files changed (Track 1 files only):
- `src/server/Services/WorldBuilder.luau`
- `src/client/Controllers/Environment.luau`
- `default.project.json`: the Lighting section only. The Workspace `DataEnv = "test"` attribute is untouched.

## Why it looked white

Four things stacked up:

1. **Pale surfaces.** About 70 % of what you see in the lobby was near-white: the 220×220 concrete plaza (244,241,232), the inner disc (same colour), the marble medallion, the cream paths, the pale-blue ring (206,224,240) and the white marble pillars, sign posts and title pillars. In the match area the terrace (230,224,208) had almost the same colour as the board plates (238,232,214).
2. **Strong light with a high fill.**
   - `Brightness` 2.6 combined with `OutdoorAmbient` 0.56 to 0.62 and `EnvironmentDiffuseScale` 0.35. The shadow side of an object was almost as bright as the sun side, so there was little shading and form.
   - `EnvironmentSpecularScale` 0.25 added a sky-coloured sheen on Marble and SmoothPlastic.
3. **Milky air.** The Atmosphere had `Haze` 0.9 and `Glare` 0.15, with a very pale blue colour (0.8,0.87,0.98). This pushes everything in the middle and far distance towards white-blue.
4. **Bloom on surfaces, not only Neon.** With Bloom `Threshold` 1.6 and that light level, large sunlit white surfaces (plaza, marble) crossed the threshold. They got a soft glow, which reads as "overexposed". ColorCorrection `Brightness` +0.02 made it slightly worse.

## Lighting: before and after

All values are in `default.project.json` under `Lighting`.

| Property | Before | After | Reason |
|---|---|---|---|
| Brightness | 2.6 | **2.25** | About 13 % less sun. Still a bright afternoon, but pale stone no longer clips. This is the main dimmer; see the knobs below. |
| ClockTime | 14.25 | **14.6** | The sun is slightly lower, so vertical faces (pillars, trees, towers) get more side light and shading. The shadows are not long enough to fall across cells from scenery: nothing tall is within 14 studs of a board. |
| Ambient | 0.5, 0.52, 0.58 | **0.40, 0.39, 0.40** | Lower and neutral. Ambient lights areas the sky cannot see (undersides, inside the pillars' shade), and those areas may be a bit darker. |
| OutdoorAmbient | 0.56, 0.58, 0.62 | **0.46, 0.46, 0.50** | The biggest contrast lever. There is more difference between the sun side and the shade side. A slight cool cast in the shade against the warm tint gives warm-light/cool-shadow depth. It is still high enough that shade is never dark. |
| ShadowSoftness | 0.35 | **0.25** | Crisper contact shadows give more form and help towers read on the plate. |
| EnvironmentDiffuseScale | 0.35 | **0.25** | Less flat skylight fill, which added to the washed-out look. |
| EnvironmentSpecularScale | 0.25 | **0.15** | Less sky reflection on Marble, SmoothPlastic and Metal. This removes the pale sheen. Gold still shines. |
| GlobalShadows, GeographicLatitude, ExposureCompensation | on, 32, 0 | unchanged | ExposureCompensation is kept as the owner's fine-tuning knob. |
| Atmosphere Density | 0.24 | **0.20** | A little less fog over distance. Far boards and hills are clearer and keep their green. |
| Atmosphere Offset | 0.12 | **0.10** | The haze starts slightly further out. |
| Atmosphere Color | 0.80, 0.87, 0.98 | **0.74, 0.83, 0.94** | A deeper, clearer sky blue instead of milky white-blue. |
| Atmosphere Decay | 0.47, 0.62, 0.80 | **0.56, 0.62, 0.74** | A warmer horizon away from the sun, so it reads as afternoon instead of cold. |
| Atmosphere Haze | 0.9 | **0.4** | The main source of the milky veil. It is halved, but some depth remains. |
| Atmosphere Glare | 0.15 | **0** | Glare brightens everything near the sun direction, which adds more white. |
| ColorCorrection Brightness | +0.02 | **-0.02** | A tiny pull-down so the brightest pale areas (Air garden, plate) do not clip. This is a nudge, not a darkening. |
| ColorCorrection Contrast | +0.06 | **+0.14** | More separation between lit and shaded areas and between mid-tones. |
| ColorCorrection Saturation | +0.12 | **+0.22** | Clearer element colours and richer greens. UI ScreenGuis are not affected. |
| ColorCorrection TintColor | 1, 0.99, 0.96 | **1, 0.965, 0.90** | A warm, golden afternoon tint. This is the "warmth" request. |
| Bloom Intensity | 0.35 | **0.30** | A softer glow. |
| Bloom Size | 18 | **16** | A tighter halo around Neon. |
| Bloom Threshold | 1.6 | **2.0** | Only emissive Neon (lanterns, torch flames, entrance/exit tiles, pillar cores) crosses the threshold. Sunlit stone no longer does. |
| SunRays Intensity / Spread | 0.04 / 0.6 | **0.03 / 0.5** | Slightly calmer when looking towards the sun. High tier only, as before. |
| Sky | default, sun 14 | unchanged | |

**Quality tiers are unchanged.**
- Low tier disables Bloom, SunRays and clouds.
- Medium tier disables SunRays and clouds.

The ColorCorrection and Atmosphere values above apply on all tiers.

## Palette and materials

Rule of the pass: **no large white surfaces.** White and very pale colours remain only where they mean something:
- **Air:** pale cyan and white is its identity colour.
- **Board plates:** unchanged, for readability.
- **Billboards:** white UI panels with dark text, per Ui.Theme.

Element colours are the exact `Towers.json` values: Fire 255,112,48; Water 52,152,255; Earth 118,168,72; Air 214,240,255.

### Lobby (server, `WorldBuilder`)

| Element | Before | After |
|---|---|---|
| Plaza (220×220) | Concrete 244,241,232 | **Grass lawn** 98,178,76 |
| Inner disc (r 58) | Concrete, same white | **Grass**, lighter "bowling green" 122,196,92 |
| Ring track under the pads (r 90) | pale blue SmoothPlastic 206,224,240 | **Cobblestone** 152,136,118, warm grey-brown |
| Paths to the pads | cream 236,226,200 | **Sandstone** 214,176,124 |
| Medallion under the spawn | white Marble | **Deep blue Slate** 58,92,156 (gold rim kept). The yellow spawn now pops. |
| Element compass (new, 4 parts) | – | Four element-coloured diamond tiles on the medallion, each pointing to its pillar and garden: Fire NE, Water SE, Earth SW, Air NW. |
| Arena wall | Concrete 196,186,164 + sky-blue cap | **Mossy cobblestone** 128,126,108 with a **hedge cap** (Grass 78,150,66, 1.2 studs tall). Collision is unchanged: the wall is still 2 studs tall and the cap is decor. |
| Element pillars | white Marble base + column | Mossy cobble base. The column is in element stone: **Fire red Brick**, **Water blue Slate**, **Earth brown Cobblestone**, **Air pale-cyan Marble**. Gold capital and toppers are unchanged. |
| Pad sign posts | white Marble | **Wood** 132,92,60 |
| Title sign pillars | white Marble | **Sandstone** 222,192,146. The blue panel and gold trim are unchanged. |
| Pad 10 colour | grey 160,170,185 | **Silver** 214,224,238. The grey was too close to the new cobble ring; the other nine pad colours are unchanged. |

### Lobby scenery (client, `Environment`)

Each **element garden** keeps its shrine and position. It used to be a plain lawn disc; now it has a 32-stud stone border, a 28-stud bed, element flowers, an element-coloured tree and one signature prop. Neon is used only on small accents.

| Garden | Border | Bed | Flowers | Tree | Signature prop |
|---|---|---|---|---|---|
| Fire (NE) | red Brick 178,84,58 | warm red Sand | red, orange, yellow | autumn maple 226,112,52 | two basalt torches with small Neon flames |
| Water (SE) | blue Slate 78,122,168 | lush green Grass | blue, sky blue, violet, white | blue-green willow | a blue pond with a slate rim, next to the fountain (Glass; opaque on low) |
| Earth (SW) | mossy Cobblestone | dark soil (Sand 116,86,58) | ochre, lime, amber | deep oak green | two boulders and a green crystal |
| Air (NW) | pale-cyan Pebble | fresh light lawn | white, pale cyan, lavender | frost blossom 222,240,248 | three wind banners, pale cyan / white / pale cyan Fabric (high and medium) |

**Shrines**
- The Water fountain rim is now blue Slate (was white Marble).
- The Water column is pale blue.
- The Air base and pylon are pale-cyan Marble.

**Rim banners**
- Each corner's banners now fly the colour of the garden in that corner.
- The three side-middle banners are gold.
- Before, the colours cycled with no link to place.

**Shrubs (new)**
- Ten round shrubs at r 99, between the pads, just outside the cobble ring.
- Each has three flowers in the colour of the nearest garden, or mixed colours halfway between two gardens.
- They are solid for the local avatar.

### Match terrace (board readability first)

**Unchanged:** the plate, grid lines, cell colours, Neon entrance/exit tiles, the blue-grey Slate plinth and the 0.6-stud gap between plate and frame. Nothing was placed on or over a board.

| Element | Before | After | Readability note |
|---|---|---|---|
| Terrace | Concrete 230,224,208 (nearly the plate colour) | **Sandstone** 204,178,138 | The cream plate now stands out clearly against a mid-tone warm ground (layers: sandstone, then slate plinth, then cream plate). |
| Curb | Concrete 196,186,164 | **Cobblestone** 150,128,104 | |
| Board frame rails | white Marble | **Honey wood** (WoodPlanks 168,116,72) | A darker frame gives a stronger plate edge. The blue own-board outline (52,132,255) in the gap contrasts strongly with the warm wood. Gold corner caps are kept. |
| Entrance arch pillars, exit posts | white Marble | **Sandstone** 222,192,146 | Same sizes, so the camera-ray rules from `01_visual_world.md` still hold. |
| Lawn strips (new, client, 8 parts) | bare terrace between boards | flat **Grass** strips, 10 × 80 studs, between neighbouring plinths, top at y 0.16 | Flat, so they hide nothing. They are 2 studs clear of each plinth. Same on all tiers. |
| Planter boxes between rows | Concrete 196,186,164 | **WoodPlanks** 150,104,66 | Hedges and flowers unchanged. |

## Materials now in use

Classic materials:
- Grass
- Cobblestone
- Brick
- WoodPlanks
- Wood
- Pebble
- Slate
- Sand
- Marble (Air only, plus Water's pale column)
- Metal
- Fabric
- Glass (not on low tier)
- Neon (small accents)
- SmoothPlastic

Newer material: **Sandstone** (terrace, paths, gate pillars, exit posts, title pillars). It is a standard `Enum.Material` that renders on Parts (MaterialService era).

## Part counts

**Server** (static, same on every tier):

| | Before | After |
|---|---|---|
| Per board | 63 | 63 |
| Ten boards + field | 636 | 636 |
| Lobby | 141 | **145** (+4 compass tiles) |
| Match server | ~637 | ~637 |
| Lobby server (Studio) | ~778 | **~782** |

**Client** (`ETD_Env`, estimated):

| | High before | High after | Low before | Low after |
|---|---|---|---|---|
| Field (lawn strips +8) | ~320 | ~328 | ~124 | ~132 |
| Lobby gardens (incl. shrines) | 77 | 104 | 29 | 42 |
| Lobby shrubs (new) | – | 40 | – | 10 |
| Lobby banners | 22 | 22 | 0 | 0 |
| **Lobby server total** | ~460 | **~535** | ~165 | **~196** |
| **Match server total** | ~360 | **~368** | ~130 | **~138** |

How the counts are made:
- The real number is the `Parts` attribute on `workspace.ETD_Env`.
- Tree rings are seeded, but the new garden props draw from the same seeded `Random`. So the lobby's outer tree ring lands slightly differently than before, and its count can move by a few trees.

Low-tier rules still hold for every new part:
- No Glass or transparency: `make()` strips them on low, so the pond and crystal become opaque.
- No flowers and no banners. The Air garden on low has only its pale border and shrine.
- No scenery shadows: `shadow()` is off on low.

## What to check in Studio

1. **Overall impression.** Check the lobby (third person) and a match at zoom 105 and 190, on PC and phone.
   - It should feel like a sunny afternoon park: warm, green and colourful, not white.
   - It should also not feel dim. If it does, see the knobs below.
2. **Board readability.** Do the grid lines, the Neon entrance and exit tiles, the towers (especially pale **Air** towers) and the monsters still read clearly on the cream plate? Check that the **blue own-board outline** stands out between plate and wood frame.
3. **Bloom.** Neon accents should still glow softly: lanterns, Fire torches, entrance gem, exit caps and tiles, pillar cores. If Neon has stopped glowing on your lighting technology, lower `Bloom.Threshold` to about 1.8.
4. **Materials.**
   - Confirm that `Sandstone` renders on Parts and is not plastic-looking.
   - Check that Cobblestone, Brick, WoodPlanks and Pebble do not look noisy from the match camera. The terrace is mostly hidden under plinths, so this is mainly about the lawn strips and curb.
5. **Pads.** All ten pads should be distinct on the cobble ring. Pad 10 is now silver. Check that walk-on join, walk-off and the `ETD_MyBox` highlight still work. Pad geometry, trigger and names are unchanged.
6. **Element zones.** From the spawn, the four compass tiles should point to the matching pillar and garden: Fire NE, Water SE, Earth SW, Air NW. Rim banners in each corner should match the garden.
7. **Collisions.**
   - The shrubs and garden shrines collide with the local avatar.
   - Torches, pond, wind banners and lawn strips do not.
   - The hedge cap on the arena wall is non-colliding; the wall is still 2 studs tall.
8. **Lighting duplicates.** As before, delete any second Atmosphere, Bloom or ColorCorrection that is already in the place file. Rojo only updates the instances with these names.

## Quick knobs for the owner (Studio Properties, Lighting)

Change one at a time. These are the safest levers, in order of usefulness.

| If it is still... | Change | Range to try |
|---|---|---|
| Too bright or washed out | `Lighting.ExposureCompensation` | 0 → -0.15 (whole image, keeps colours) |
| Too bright | `Lighting.Brightness` | 2.25 → 2.0 |
| Too dark or gloomy | `Lighting.ExposureCompensation` | 0 → +0.15 |
| Too dark | `Lighting.OutdoorAmbient` | each channel +0.04 (lifts shade only, keeps sun contrast) |
| Too hazy or milky in the distance | `Atmosphere.Haze` / `Atmosphere.Density` | 0.4 → 0.2 / 0.20 → 0.15 |
| Not warm enough / too yellow | `ColorCorrection.TintColor` | blue channel 0.90 → 0.86 (warmer) or 0.95 (neutral) |
| Colours too loud / too dull | `ColorCorrection.Saturation` | 0.22 → 0.12 / 0.30 |
| Too flat / too harsh | `ColorCorrection.Contrast` | 0.14 → 0.20 / 0.08 |
| Neon glows too much / not at all | `Bloom.Threshold` | 2.0 → 2.3 / 1.8 |

When the values look right, copy them back into `default.project.json`. Otherwise the next Rojo sync overwrites them.

## Verification

- `python3 tools/lint/luau_blocks.py`: 0 problems (71 files).
- `default.project.json` parses as JSON. Only the Lighting section changed; Workspace `DataEnv = "test"` is unchanged.
- All new strings and comments are ASCII.
- Names other code looks up are unchanged: `World/Lobby/BoxN/Pad`, `Trigger` (with the `BoxId` attribute), `Sign/Info`, `Boards/BoardN/Plate` (with the `Slot` attribute), and the World attributes `Mode` and `LobbyCenter`. `WorldBuilder.padTriggers` and `updatePad` are unchanged.
- Nothing was run in Studio. No luau or rojo binaries were available or used.
