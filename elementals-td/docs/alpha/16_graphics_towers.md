# Graphics upgrade before v1: tower models (D-GFX-V1)

Owner decision 17 Dec ("Grafik før version 1"): a graphics upgrade before the first public version. This document covers the **tower models** only. The board, terrace, entrance and exit are in `17_graphics_board.md` (separate track).

Goal: chunkier, brighter, more "premium Roblox" towers for a young audience (in the style of the sunny, rounded game icon), with the same identity as before. Level 1 must no longer look bare, and the tier jumps at L5 and L10 must feel like a reward.

Still **D-MODELS**: everything is built in code from primitive Parts (Block, Ball, Cylinder, Wedge). No meshes, asset ids, textures, decals or Toolbox models. Only built-in `Enum.Material` values are used. **This is a visual change only.** Nothing under `src/shared` or `src/server` was touched, and gameplay, hit boxes and targeting are unchanged.

Files changed:
- `src/client/Controllers/TowerModels.luau` (geometry, palette, base, plinth tiers, sparkle emitter, budget 16 to 20; far-board proxies no longer turn pastel with level)
- `docs/VISUAL_IDENTITY.md` (the "Elements" table and the "Tower models and levels" section)
- new `tools/visual/tower_preview.py` (Python mirror and preview renderer)
- new `docs/alpha/img/towers_before.png`, `towers_after.png`, `towers_camera.png`

`Looks.luau` (far-board proxy shapes) is unchanged.

This document describes **round 2**. Round 1 was reviewed by the lead and an independent art director: it was a step up but not exciting at the game camera, and L10 read *paler* than L1, because bodies lerped to white with level and the L10 crowns were Glass/Ice. Round 2 implements that critique plus the lead's decisions (keep the pale / silver / gold tiers with new colours; rich gold Metal; Air's ring stays dominant; fewer, bigger pieces; same colours in low quality).

## Preview

![before](img/towers_before.png)
![after](img/towers_after.png)
![game camera](img/towers_camera.png)

**The images are a design aid, not the game renderer.** `tools/visual/tower_preview.py` is a Python mirror of `TowerModels.geometry`, with the same sizes, positions, rotations (DIAG / UPRIGHT / FACE_Z), colours and part counts. It draws them with matplotlib using flat shading and an orthographic camera from the camera side (+Z). The mirror does not show:
- what Roblox materials actually look like (Neon is drawn bright, Glass and Ice see-through, everything else flat)
- the lighting from Environment.luau
- particles, the SurfaceGui, the badge and the idle animation

The OLD geometry (git `b54cccf`) is mirrored in the same file, so you can compare before and after. To regenerate: `python3 tools/visual/tower_preview.py` (needs matplotlib and numpy). The command also prints the part-count, height and footprint tables.

Mirror check: a scratch harness translated the Luau `geometry()` function mechanically to Python and ran it against the mirror for all 4 elements × 10 levels × 2 quality variants. Shapes, sizes, CFrames, colours, materials, transparency, top, muzzle and head all matched (0 mismatches in 80 variants). A deliberately mutated copy was caught.

## What changed

**Colour rule (all elements)**
- **Saturation goes up, not down.** Body colours now only brighten slightly with level (`tint × 0.08`, accents `tint × 0.1`; was `× 0.3` / `× 0.25`), so a high level never looks paler than L1. Low quality uses the same colours.
- **Full-saturation element hues** with roughly 40 % value contrast between body and accent; little grey, beige or brown.
- **Transparency only on Water** (glass dome, flowing ring, halo). Earth and Air are fully opaque.
- **Plain SmoothPlastic** unless a material reads clearly at the game camera: Fire foot Slate, Air ring Marble, Water Ice and Glass, gold Metal. CrackedLava, Basalt, Sandstone, Cobblestone and Rock are gone (they read as dirt at ~50 px).
- **Far-board proxies:** now lerp only `tint × 0.1` towards white (was 0.35), plus the existing gold hint at L10.

**Base and plinth tiers (all elements)**
- **Foot:** a piece, 3.7 × 0.3 studs, per element: Fire warm red-brown Slate (150,70,50), Water blue (150,200,245), Earth green (85,130,55), Air blue (150,205,240).
- **Plinth cap:** 3.3 × 0.6, still the **PrimaryPart**, carries the close-up SurfaceGui on its +Z (Back) face and the level badge. Tier colours:
  - I (L1–4): the element colour half-way to white (Air uses its cyan core colour, because the Towers.json Air colour is too pale).
  - II (L5–9): bright cool silver (220,230,245) with an 8 % hint of the element.
  - III (L10): rich gold (255,200,40), **Metal** material in high/medium quality (SmoothPlastic in low).
- **Plate size:** the close-up plate is smaller than before (132 × 24 px instead of 144 × 32 px at 40 px/stud); text sizes are unchanged. The body starts at 0.9 studs instead of 0.8.

**Milestones (all elements)**
- **L5:** +10 % height (the growth is now +4 % per level plus a +10 % jump at L5) and one big new silhouette piece group, silver plinth.
- **L10:** a big Neon crown with its own shape, gold Metal plinth, gold badge, sparkles.

**Fire (spire / diamond)**
- **L1:** stepped diamond ziggurat: red brazier (232,70,44), yellow rim (255,200,90), orange spire (255,110,40), amber upper spire (255,150,40), Neon core.
- **L2:** thick red collar.
- **L3 and L4:** pairs of golden embers (0.5 wide) on the brazier corners.
- **L5 (crown):** four flame tongues (255,140,30), 0.45 wide, tilted 30° out of the upper spire's faces.
- **L7:** gold Metal band under the tongues.
- **L10:** the tongues turn **Neon** and a big Neon flame tip (0.55 × 1.0) sits above the core; sparkles.

**Water (dome / ball)**
- **L1:** blue-white basin with a white lip, a Glass dome (120,190,255, transparency 0.35) around a big bright-blue heart ball (40,140,255, 1.66 studs at L1), and the drop.
- **L2:** ice spire (Ice (170,225,255), opaque).
- **L3:** two thick ice shards (back-left / back-right).
- **L4:** flowing ring (transparency 0.3).
- **L5 (ice crown):** three thick ice spires (0.7 wide; back, front-left, front-right) instead of four thin spires plus shards.
- **L7:** third shard (front) and an ice collar on the spire.
- **L10:** a big flat **Neon halo** (2.4 studs, transparency 0.25, (120,220,255)) above the drop, bobbing with it; L10 now has its own silhouette. Sparkles.

**Earth (block + crystal)**
- **L1:** chocolate stone block (140,90,55) with a light top slab (200,150,90), an opaque green main crystal (90,200,70) with a bright tip (190,255,120), and a side crystal.
- **L2:** second side crystal.
- **L3 and L4:** warm sandstone-coloured round boulders (215,165,95), front then back. The front pair sits at z 1.15 (max reach 1.56), so it never covers the +Z plinth face with the close-up plate (edge at 1.65).
- **L5 (crown):** four big outer crystals (0.6 wide) on the diagonals.
- **L7:** gold Metal band at the crystal foot.
- **L10:** big floating Neon gem (0.8 × 1.1) above the crystal, floating and turning; sparkles.
- The main crystal is no longer Neon at L6+ (only the tip is), so there is no large Neon surface.
- Footprint: the old L4+ slab stuck out of the cell (2.17 studs from the axis); everything now stays inside the foot.

**Air (upright ring)**
- **L1:** bright white Marble ring (245,250,255) around a saturated cyan core (60,200,255), on a blue pylon (60,170,240), on a cyan-tinted plinth. Before, it was steel-blue on grey-white.
- **L2:** blue hub at the pylon's base.
- **L3:** two yellow sparks (0.5) riding the ring.
- **L4:** yellow knob on the pylon under the ring (replaces the transparent gyroscope halo: no transparency on Air).
- **L5 (crown):** two big swept cyan wings (wedges, 2.0 × 1.2) behind the ring, showing above its shoulders. The ring stays the dominant shape.
- **L7:** top spark.
- **L9:** thicker ring.
- **L10:** the ring turns **cyan Neon** (90,220,255) instead of near-white; sparkles.
- **Head:** the spark antenna is 0.45 long (was 0.6) and starts 0.2 from the core, so its tip stays at least 0.09 studs inside the ring's inner edge at every level and aim direction (it used to poke into the spinning segments).

**Tier III sparkles (L10, high and medium quality only):**
- **What it is:** one `ParticleEmitter` per tower, on an Attachment at the apex, with the built-in default particle texture (no asset id).
- **Settings:** Rate 2/s, Lifetime 1 to 1.6 s, size 0.35 shrinking to 0, LightEmission 0.8, element colour (Fire yellow, Water and Air cyan, Earth lime).
- **Lifecycle:** created once per pooled handle when it first reaches L10, then reused; disabled and cleared below L10, in low quality, on `releaseFull` and on `setQuality(true)`.
- **Cost:** about 2 to 3 live particles per L10 tower.

## Part counts (plinth + pieces + head; high / low)

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Fire | 8 / 6 | 9 / 6 | 11 / 6 | 13 / 6 | 17 / 6 | 17 / 6 | 18 / 6 | 18 / 6 | 18 / 6 | 19 / 6 |
| Water | 8 / 5 | 9 / 6 | 11 / 6 | 12 / 6 | 15 / 6 | 15 / 6 | 17 / 6 | 17 / 6 | 17 / 6 | 18 / 6 |
| Earth | 8 / 6 | 9 / 6 | 11 / 6 | 13 / 6 | 17 / 6 | 17 / 6 | 18 / 6 | 18 / 6 | 18 / 6 | 19 / 6 |
| Air | 11 / 5 | 12 / 5 | 14 / 5 | 15 / 6 | 17 / 6 | 17 / 6 | 18 / 6 | 18 / 6 | 18 / 6 | 18 / 6 |
| *before* | 5 / 4 (Air 9 / 3) | 6 / 5 | 8 / 5 | 9 / 6 | 11 / 6 | 11 / 6 | 13 / 6 | 15 / 6 | 15 / 6 | 16 / 6 (Air 16 / 5) |

- **Budget:** `TowerModels.BUDGET = { high = 20, low = 6 }`. The load-time check counts `1 + #pieces + head` for every element and level and passes: the high maximum is 19 (Fire and Earth L10), the low maximum is 6. Round 2 is 1 to 2 parts cheaper than round 1 for Water and Air.
- **Low quality composition:** foot + plinth + core silhouette, same colours as high.
  - Fire: brazier, spire, upper spire, core.
  - Water: basin, dome (opaque), drop, and the spire from L2.
  - Earth: block, slab, crystal, side crystal.
  - Air: disc, core, pylon, and the knob from L4.
- **Sizes:**

| | Before | After |
|---|---|---|
| Tallest model (Fire L10) | 7.86 studs | 7.82 studs |
| Other L10 heights | Water 5.95, Earth 6.75, Air 6.2 | Water 6.45, Earth 7.06, Air 6.23 |
| L4 → L5 height jump | ~5 % | Fire 5.73 → 6.15, Water 5.04 → 5.33, Earth 4.85 → 5.27, Air 5.03 → 5.48 (~6–9 % on the top, +10 % on the growing parts) |
| Widest point from the axis (every level) | up to 2.17 studs (Earth slab, Water ring, Fire embers overhung the cell) | 1.85 studs (the foot) |
| Turning head's reach | | ≤ 1.83 studs |
| Smallest new piece | | 0.45 studs (Fire tongues; everything else new ≥ 0.5) |

- **Cost:** a late-game maze of mixed L5 to L10 towers has about 18 Parts per tower instead of about 14, roughly +25–30 % tower Parts on the own board and the inspected board.
  - All parts are still Anchored, CanCollide/CanTouch/CanQuery false and CastShadow false.
  - Far boards still use one proxy Part per tower.
  - The idle animation moves the same kinds of parts as before (Air: 6 ring segments + up to 3 sparks), so the IDLE_MAX 160 budget is unchanged.

## API and behaviour

The following are unchanged in name and semantics:
- acquireFull, releaseFull, applyLevel, aim, animate
- acquireProxy, updateProxy, releaseProxy, clearPools, setQuality
- muzzle, cellKey, tierOf, MUZZLE, BUDGET, PART_COUNT

The following still work as before:
- heads (pivot around the muzzle, -Z forward, tip, default aim towards +Z) and recoil
- idle kinds: spin, bob, flicker, gem
- piece reuse and pooling
- level badge from L2 and the gold badge at L10
- L5/L10 milestones and `ElementFx.levelUp`

`animate` still allocates no tables.

What did change:
- **PIVOT:** the plinth centre is now at 0.6 instead of 0.4. The badge offsets are computed from `PIVOT_Y`.
- **Muzzle heights** (bolt origin, cosmetic only), before → after:

| | L1 | L5 | L10 |
|---|---|---|---|
| Fire | 3.58 → 4.82 (the upper spire now comes at L1) | 5.43 → 5.60 | 6.26 → 6.24 |
| Water | 2.99 → 3.02 | 4.72 → 4.83 | 5.37 → 5.40 |
| Earth | 4.00 → 3.50 | 4.48 → 4.14 | 5.08 → 4.63 |
| Air | 3.10 → 3.05 | 3.68 → 3.85 | 4.41 → 4.47 |

  AttackCues reads them through `muzzle` and `aim`, so nothing else needs to change.
- **Plinth material:** set on every rebuild (Metal at tier III in high quality, otherwise SmoothPlastic), so a quality switch also resets it.
- **New handle fields:** `fx` and `fxAtt`, internal only.

## Risks and what the owner should check in Studio

Nothing here has been seen in Studio. The checks below come from this desk, Python and the lint only.

1. **Overall look at the default camera (~105 studs, ~60°) on PC and on a phone/tablet.**
   - Do L1 towers look finished?
   - Is L5 clearly different from L4, and L10 from L9?
   - Are the four elements still easy to tell apart by shape?
2. **Materials and colours:** Metal for the gold plinth and gold bands (it should read as rich gold, not as flat yellow), Marble on the white Air ring, Ice on the Water spires (they must read as ice, not steel), Glass on the Water dome, Slate on the Fire foot. If Metal gold looks dull under the match lighting, try `MAT.SmoothPlastic` for the bands; if the Ice spires look grey, raise their colour towards (190,235,255).
3. **Close-up plate:** it is on a smaller plinth face (24 px tall instead of 32). Check that the symbol, level number and pips are still readable when zoomed in.
4. **Level badge height** above the model (uses the new PIVOT_Y).
5. **Sparkles at L10:**
   - Do they read as a reward without being noisy on a maze full of L10 towers?
   - Do they disappear in low quality, after selling or downgrading, and when switching the inspected board?
   - If they are too much, set `fx.Rate` lower, or remove the block in `applyLevel` (the only call site of `newSparkle`).
6. **Performance:** frame time on the late-game test scene (PERFORMANCE.md), with the own board and the inspected board full of L8 to L10 towers, on a tablet. The worst case is 19 Parts per tower, compared with 16 before.
7. **Water dome:** the bright-blue heart should be visible through the Glass dome. If Glass hides it, raise the dome Transparency. Check that the L10 Neon halo reads as a halo and does not hide the drop.
8. **Cell footprint:** towers in neighbouring cells should not touch. The foot is 3.7 studs, so the gap is 0.3 studs.
9. **Air wings (L5+):** they should show above the ring's shoulders without competing with the ring. If they read as clutter, lower them (`centreY + 0.35`) or make them smaller.
10. **Saturation:** the towers should look as bright and sunny as the game icon and stand out from the board, which is being restyled in parallel (`17_graphics_board.md`). Check them together.

Follow-up for the lead: `docs/PERFORMANCE.md` still says "Full tower models (5–16 Parts by level ...)". It should now say 8–20. That file is not owned by this track.
