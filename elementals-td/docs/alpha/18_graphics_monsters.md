# Graphics before v1: monster models (D-GFX-V1)

Owner decision 17 Dec ("Grafik før version 1", extended: "monstrene kunne også få et løft"): the monsters get the same lift as the towers (`16_graphics_towers.md`) and the board (`17_graphics_board.md`).

Goal: bright, chunky, rounded, cute-but-readable "premium Roblox" creatures with personality, for kids and young players, in the mood of the sunny game icon (`assets/branding/etd_icon_kids_sun.png`). Never scary or dark. Every type keeps its alpha identity and element family, so players who learned the alpha still recognise them.

Still **D-MODELS**: primitives only (Block, Ball, Cylinder, Wedge), built-in materials, no meshes, asset ids, textures or decals, nothing imitating another game's characters. **Visual change only**: nothing under `src/shared` or `src/server` changed; gameplay, hit boxes, speeds and Monsters.json are untouched.

This document describes **round 2**. Round 1 was a clear step up, but a lead review plus an independent art-director critique found three failures at the default zoom, where faces vanish and only colour and silhouette carry: the Water family read as four blue balls (Regenerator, Water elemental, Frost beast, Healer head); Earth was still green on green (worst in low quality, where Tank and Armored were all emerald); and the bosses read only through their ring, with Guardian and Titan two similar purple stacks. Round 2 implements that critique (see "Round 2 changes").

Files changed:
- `src/client/Controllers/Looks.luau`: monster rig data (`RIGS`), new colour constants, per-rig body colour override `col`, new piece key `eye`, new colour roles (`roleColor` via HSV `shade`), budgets. Tower `PROXY` data and `towerShape` are unchanged.
- `src/client/Controllers/MonsterModels.luau`: header comment (part counts) and the juggled status tint (`JUGGLE_COLOR` sunny yellow 255,235,110, lerp 0.35; was violet 170,140,220, lerp 0.25). API unchanged.
- `docs/VISUAL_IDENTITY.md`: the "Monsters" section.
- new `tools/visual/monster_preview.py`, `docs/alpha/img/monsters_before.png`, `monsters_after.png`, `monsters_board.png`.

## Preview

![before](img/monsters_before.png)
![after](img/monsters_after.png)
![board](img/monsters_board.png)

`python3 tools/visual/monster_preview.py` (needs numpy and matplotlib; `--counts` prints the tables only and exits 1 on a budget or size problem). It **reads the rig tables straight from the Luau source**: OLD = `Looks.luau` at git `b1b2e02`, NEW = the working copy. A small translator turns the `RIGS` table and the colour / CFrame constants above it into Python, so the piece lists cannot drift from the game data. The processing of the `Looks.monster` loop (role colours, `col` override, `vis` scale, baked lean, bounding box, budgets) is mirrored by hand and must be kept in sync.

- `monsters_before.png` / `monsters_after.png`: all 20 types, 3/4 front view, the rig facing the viewer as on the board, on one 4 x 4 cell, with part counts and sizes.
- `monsters_board.png`: the four quality / version rows on a strip of the meadow board (plate 160,214,100, stripes 146,204,90, navy frame, white route line) from the match camera (pitch 58, from the south). Top: default zoom 105 at the real pixel scale of a 1600 x 900 PC view (FOV 70, about 6 px per stud), enlarged 2x without smoothing. Bottom: zoomed in (distance 40). Monsters face the camera, west, east, away and diagonally.

**The images are a design aid, not the game.** Flat Lambert shading, no Roblox lighting, materials, shadows, particles, health bars or motion; Neon is drawn bright with a cheap bloom (it overstates the boss rings). In Studio colours will look warmer.

Cross-checks run: an independent line count of the Luau source (pieces, `low` pieces and `eye` pieces per rig) matches the translator's result for all 20 rigs (0 mismatches); every rig root sits on the axis; no eye is a low-quality or Neon piece.

## What changed (all types)

- **Faces.** Every rig has eyes on its -Z front, which faces the camera while monsters walk south towards the exit. Ink "button" eyes (navy 40,36,72, 0.40-0.45 studs; the Swarm's single eye 0.5) on most types; white googly eyes with an ink pupil on the Grunt (the mascot), the two bosses (white 0.5 + ink 0.26) and one big googly eye on the Regenerator. No normal type got extra eye parts in round 2. Eyes are `eye = true`: never tinted by status effects (faces stay readable when slowed or burning), high quality only.
- **Colour roles** are saturated HSV shades of the body colour: `dark` = saturation x1.08, value x0.7; `light` = saturation x0.78, value +0.16; `deep` = saturation x1.1, value x0.42. The alpha lerped `light` 45 % towards white, which read pastel / grey.
- **Neutral monsters** are no longer beige (200,190,170 vanished on the green board and read as mud). They are the **berry family**, one bright colour per type, never an element colour: Grunt violet 155,95,255, Shield clear violet 175,90,255, Swarm pink 255,90,180, Splitter magenta 225,70,200 (with Swarm-pink nuclei, because it splits into Swarms), Berserker raspberry 240,60,125, Guardian gold + lilac 170,130,255 ("golden knight"), Titan royal purple 125,75,220. Pink stays with Swarm and Splitter only. Gold is the neutral accent.
- **Earth monsters** stay in the green family (the Earth identity, lead decision) but separate from the meadow plate **by value and by chocolate**: dark emerald 30,140,75 (luma ~108 vs the plate's ~194) with chocolate stone (150,95,55) and bright green crystals (120,235,90), the Earth tower's vocabulary. Every Earth rig shows chocolate in high quality; Tank and Armored also in low quality (a green piece over a brown one). The alpha olive 118,168,72 had almost the same hue and lightness as the plate.
- **Water monsters** differ by value and accent, not only by shape: light-blue drop (95,185,255), mid-blue Regenerator with **mint** buds (the Regenerator owns mint), mid-blue Healer with a **white** hood, **deep-blue** Frost beast (30,95,210) with **white** ice spikes.
- **Air monsters** keep the white body and gain **cyan** accents (60,200,255, the Air tower's core) instead of pale steel-blue and transparency.
- **Materials:** SmoothPlastic everywhere except the Armored shell (Metal) and the Frost spikes (Ice, white). DiamondPlate, Slate, Basalt, Marble and Glass are gone from monsters (noisy or grey at ~20 px). Neon only on small accents (Fire tip, magma vent, heal orbs, Runner tail, storm bolt, boss crest / crown).
- **Fewer, bigger pieces:** nothing new is smaller than 0.4 studs except eyes and pieces that read by their length or area (Runner fins, Swarm wing, Healer staff, Berserker horns, Water ripple disc, shield plates); the transparent heal halo, the Water glass and core, the Splitter seam, side-flame bases, the Tank dome, the Guardian's ground shadow and the Titan's red visor are gone.
- **Status tint:** juggled is now a sunny yellow (255,235,110, lerp 0.35) instead of a subtle violet that disappeared on the violet / purple neutrals. No monster body is yellow, and it is distinct from burning (orange) and slowed (icy blue).

## Round 2 changes

| Area | Change |
|---|---|
| Water elemental | real drop, taller than wide: point Block 0.75 x 1.2 x 0.75 (turned 45°) at y 1.95 in the body colour; body light blue 95,185,255; ripple opaque white 235,248,255 (no transparency) |
| Frost beast | body deep blue 30,95,210; spikes white ice 235,250,255, 0.5 x 1.3 x 0.5 Ice: "dark ball with white spikes" |
| Regenerator | both buds mint (SmoothPlastic, not Neon), Neon core 0.65 |
| Healer | blue robe, white hood 235,245,255, orb 0.8, gold staff (moved in to 0.75 so the bigger orb stays in the footprint) |
| Earth | EARTH darkened to 30,140,75. Tank: dome dropped, chocolate chassis slab 2.6 x 0.6 x 2.0 under the hull (low = hull + chassis). Armored: the chocolate skirt is the low piece (not the shell) and now sticks out under the slab (2.1 wide) so it shows from above. Crystal beast crystals +15 %. |
| Guardian | "golden knight": gold torso, lilac legs, helmet, shoulder bar (the two pauldrons merged into one bar) and a lilac side shield on its left arm (so the gold chest shows), gold Neon crest, white googly eyes. Ground shadow dropped (the gold ring grounds it) to fund the eyes. |
| Titan | royal purple; the two arms merged into one wide shoulder block (3.25 wide), the two legs merged into one leg block, crown 0.9 x 0.5, white googly eyes; keeps its ground shadow. |
| Runner | eyes 0.45 near the front tip (they read as holes at 0.38 on the slope); fins solid cyan wedges 0.3 x 1.0 x 1.3 |
| Swarm | +15 % size (vis 1.15), wing 0.08 thick, 1.35 wide (the eye carries the read) |
| Eyes | every normal type's ink eyes 0.40-0.45 (from 0.30-0.38) |
| Shield | clear violet 175,90,255 (was orchid; too many pinks) |
| Juggle tint | sunny yellow 255,235,110, lerp 0.35 |

Deviations from the critique: (1) the Titan needed one more cut than "merge the arms" to fit 10 parts with four eye parts and its shadow, so its two legs are also one block (1.45 wide); the alternative was dropping its ground shadow as on the Guardian. (2) The Guardian's pauldrons are merged into one lilac shoulder bar for the same budget reason, and its shield is lilac and on the side so the gold torso shows. (3) The Grunt keeps its four googly-eye parts from round 1 (read as "no new eye parts on a normal type").

## Per type

| Monster | Before | After |
|---|---|---|
| Grunt | beige torso, head, hips | violet chibi: dark-violet torso, big violet head, white googly eyes + ink pupils |
| Runner | pale dart, thin pale fins, transparent streak | white dart, two solid swept cyan wedge fins, cyan Neon tail (plain cyan in low), big ink eyes near the front tip |
| Tank | olive hull, block treads, diamond plate, ram | dark-emerald hull on a chocolate chassis slab between round chocolate treads, eyes on the hull front |
| Swarm | beige ball + wing | hot-pink ball (+15 %), one big ink eye, thin white wing |
| Armored | olive DiamondPlate slab and shell, head, skirt | emerald slab, dark-emerald Metal shell (turned 45°), round head with eyes, wide chocolate skirt (low quality: slab + skirt) |
| Regenerator | blue blob, buds, mint core | blue blob with **mint** buds, bigger mint Neon core, one big googly eye |
| Healer | robe, head, wooden staff, orb, transparent heal halo | blue robe, **white** hood with eyes, **gold** staff, big mint Neon orb; the halo is dropped (budget, transparency) |
| Shield | beige ball, steel-blue shield, ice stud, legs | violet ball peeking over a big **gold** shield with a violet stud, eyes above the rim, legs |
| Splitter | beige cell, dark nuclei, seam ring | magenta cell, three **pink** nuclei, eyes on the rim |
| Fire elemental | diamond body, tip, ember base, side flames | floating orange diamond, Neon tip, yellow side flames, eyes on the front edge (base dropped) |
| Water elemental | glass ball + point, ripple, Neon core | light-blue drop, taller than wide (tall point in the body colour), opaque white ripple, eyes |
| Earth elemental | olive Slate golem, crystal head, arms, legs | dark-emerald block golem from the ground, green crystal head, chocolate arms to the ground, eyes |
| Air elemental | pale core, transparent halo, tail | white core with eyes, opaque cyan halo ring, cyan tail |
| Berserker | beige torso, head, red horns, legs | raspberry torso, head with eyes, golden horns (legs dropped; torso reaches the ground) |
| Crystal beast | olive slab, legs, head, glass crystals | dark-emerald slab on the ground, light head with eyes, two big opaque green crystals |
| Frost beast | Ice ball body and head, ice spikes | **deep-blue** body, light head with eyes, two big **white** Ice spikes |
| Magma beast | dark-brown Basalt body, lava seam, vent, head, legs | red magma crust, Neon vent, orange head with eyes, deep red legs (seam dropped) |
| Storm beast | white / light puffs, bolt | three white puffs with eyes, Neon bolt |
| Guardian | beige Marble knight | **golden knight**: gold torso, lilac legs, helmet, shoulder bar and side shield, Neon crest, white googly eyes, no ground shadow |
| Titan | beige Marble giant, red glowing visor | **royal-purple giant**: one leg block, torso, one wide shoulder block, light head with white googly eyes (no red visor), gold Neon crown, ground shadow |

## Part counts and sizes

From `python3 tools/visual/monster_preview.py --counts`. Parts high / low quality. Sizes in studs at the monster's scale (width x depth x height; the box is symmetric around the axis, as `Looks.monster[id].size`). Growth = the larger of (largest horizontal extent new / old) and (height new / old); the pick disc and shield bubble use the largest horizontal extent.

| Monster | Parts before | Parts after | W x D x H before | W x D x H after | Growth |
|---|---|---|---|---|---|
| Grunt | 3 / 2 | 6 / 2 | 1.20 x 0.90 x 2.25 | 1.25 x 1.36 x 2.32 | 1.13 |
| Runner | 4 / 1 | 6 / 2 | 1.45 x 4.35 x 1.63 | 1.95 x 4.05 x 1.71 | 1.05 |
| Tank | 5 / 2 | 6 / 2 | 3.13 x 3.03 x 2.42 | 3.36 x 2.62 x 2.04 | 1.07 |
| Swarm | 2 / 1 | 3 / 1 | 0.84 x 0.60 x 0.63 | 0.93 x 0.87 x 0.72 | 1.15 |
| Armored | 4 / 2 | 6 / 2 | 1.90 x 2.80 x 1.75 | 2.12 x 3.00 x 1.67 | 1.07 |
| Regenerator | 4 / 2 | 6 / 2 | 2.30 x 1.65 x 1.60 | 2.30 x 1.88 x 1.80 | 1.13 |
| Healer | 5 / 3 | 6 / 3 | 2.10 x 1.20 x 2.75 | 2.30 x 1.25 x 3.00 | 1.10 |
| Shield | 4 / 2 | 6 / 2 | 1.80 x 2.04 x 1.90 | 1.45 x 2.14 x 1.70 | 1.05 |
| Splitter | 5 / 2 | 6 / 2 | 2.02 x 2.02 x 1.25 | 1.90 x 2.06 x 1.28 | 1.02 |
| Fire elemental | 5 / 2 | 6 / 2 | 1.95 x 1.56 x 2.75 | 2.18 x 1.70 x 2.77 | 1.12 |
| Water elemental | 4 / 2 | 5 / 2 | 2.00 x 2.00 x 2.25 | 2.00 x 2.00 x 2.55 | 1.13 |
| Earth elemental | 5 / 2 | 6 / 2 | 2.60 x 1.10 x 2.75 | 2.70 x 1.46 x 2.82 | 1.04 |
| Air elemental | 3 / 2 | 5 / 2 | 1.90 x 2.90 x 1.85 | 2.10 x 3.00 x 1.90 | 1.03 |
| Berserker | 5 / 3 | 6 / 3 | 1.46 x 1.48 x 2.67 | 1.46 x 1.66 x 2.66 | 1.12 |
| Crystal beast | 5 / 2 | 6 / 2 | 2.02 x 4.34 x 3.68 | 2.50 x 4.90 x 3.73 | 1.13 |
| Frost beast | 4 / 2 | 6 / 2 | 2.24 x 3.64 x 3.26 | 2.33 x 3.92 x 3.63 | 1.11 |
| Magma beast | 5 / 2 | 6 / 2 | 2.31 x 4.55 x 2.73 | 2.24 x 4.98 x 2.59 | 1.10 |
| Storm beast | 4 / 2 | 6 / 2 | 3.78 x 1.96 x 3.22 | 3.78 x 2.18 x 3.26 | 1.01 |
| Guardian | 8 / 4 | 10 / 4 | 4.66 x 2.90 x 6.03 | 4.22 x 2.83 x 6.24 | 1.04 |
| Titan | 9 / 4 | 10 / 4 | 5.56 x 2.53 x 6.94 | 5.82 x 2.47 x 7.53 | 1.08 |
| **Sum of the 20 types** | **93 / 44** | **123 / 45** | | | |

- **Budgets** (`Looks.luau` `BUDGET_*`, warn at load, nothing clamped): normal 6 / 3 (was 5 / 3), swarm 3 / 1 (was 2 / 1), bosses 10 / 4 including the ground shadow (was 8 / 4, Titan 9 with shadow; `BUDGET_BOSS_SHADOW` is gone). Every rig is within budget. Eye parts: 2 on most types, 1 on the Swarm, 2 on the Regenerator (white + pupil), 4 on the Grunt, Guardian and Titan (white + pupil each).
- **Low quality** is unchanged in spirit (body silhouette + key accent, same colours, no eyes, no Neon / Glass / transparency): 45 parts over the 20 types vs 44. The Runner went from 1 to 2 (body + cyan tail), the Healer and Berserker stay at 3. Tank and Armored low quality are now green over chocolate.
- **Sizes:** every type is within +15 % of its alpha footprint and height (largest growth: Swarm 1.15, exactly at the limit, then Grunt, Regenerator, Water elemental and Crystal beast 1.13). The Grunt's depth on its own grew from 0.90 to 1.36 (its head and eyes), but it stays narrower than a third of a cell.
- **Cost:** high quality parts per monster go up by about a third (93 to 123 over the 20 types; ~5.7 per normal monster on average instead of ~4.2). A worst-case board of 300 high-quality monsters is about 1,700 welded parts instead of about 1,300. Only the root is moved (one `BulkMoveTo` entry per monster, unchanged); the extra pieces are unanchored, massless, non-colliding, welded, with CastShadow off. Low quality is the same as before.

## API and behaviour

Unchanged: the root contract (first piece on the axis, one `BulkMoveTo` entry per monster), `Looks.monster[id]` fields (`pieces`, `size`, `centre`, `halfHeight`, `lift`, `auraSize`, `auraColor`, `motion`, `bob`, `family`, `rotOffset`, `rotDefault`), motion profiles, lean, `vis`, boss rings, ground shadows, pick disc, health bars, status particles, shield bubble, `MonsterModels` API, pooling and quality switching, 2D icon `family`.

Changed:
- `Looks.monster[id].color` is the rig's body colour (`col` override, else Monsters.json). Nothing in the client reads it today; the lead will point `Ui.monsterColor` at it for the 2D icons.
- New piece key `eye = true` -> `piece.tint = false` (MonsterModels.paint already skips untinted pieces).
- New rig key `col` (body colour override). Monsters.json is not edited.

## Risks and what the owner should check in Studio

Nothing here has been seen in Studio. No `luau`, `rojo` or Roblox binary was run. The checks come from this desk, the Python preview and the lint.

1. **Overall look at the default camera (105) and zoomed in, PC and phone.** Are the monsters bright, cute and easy to tell apart on the green board next to the new towers? Do the faces read when zoomed in? At 105 studs the eyes are only 2-3 px; the silhouette and colour carry the read there, as intended.
2. **Eye placement.** Eyes sit on curved surfaces (ball heads, diamond edges, wedge slope). Check that none is buried or floating, especially the Shield (eyes above the shield rim), the Fire elemental (front edge of the turned diamond) and the Runner (on the slope). The `lean` of the Runner and Berserker tilts the eyes with the body.
3. **Status tints.** Eyes stay white / ink when slowed or burning (intended). **Juggled** is now a sunny yellow lerp 0.35: check it reads on every body colour and does not look like a hit flash or burning.
4. **Earth on the meadow plate.** Dark emerald 30,140,75 with chocolate is much darker than the plate in the preview; check under the rc4 lighting that it is still clearly green (Earth identity) and not black-green.
5. **Metal** on the Armored shell (dark emerald) and **Ice** on the Frost spikes: check they read as armour / ice, not grey. Fallback: SmoothPlastic.
6. **Neon**: Fire tip, magma vent, Runner tail, storm bolt, heal orbs, boss crest and crown. Should glow without turning into white blobs (the Fire tip is the largest, 0.7 x 0.95).
7. **Performance** on the late-game test scene (PERFORMANCE.md) with many high-quality monsters on the own board and the inspected board: about +30 % monster parts. If it costs too much, the cheapest cut is the eyes on far / inspected boards only; that would need a MonsterModels change (a third variant) and was not done.
8. **2D icons** (shop, next-wave panel) still use Monsters.json colours (beige neutrals, olive Earth) through `Ui.monsterColor`. The lead will switch it to `Looks.monster[def.id].color` (Ui is not owned by this track). The Guardian's icon will then be lilac with the gold boss rim; its 3D torso is gold.
9. **Healer halo removed.** The mint ground halo was purely cosmetic; the Healer still reads by its staff and mint orb. If the owner misses it, it can come back as a 7th part only with a budget change.
10. **Wedge orientation** (Runner body and fins, Air tail) is still the alpha assumption (full height at +Z, low edge forward), unverified in Studio.

## Checks run

- `python3 tools/lint/luau_blocks.py`: 0 problems.
- Forward-declaration scan (`local function` used before its declaration): 0 findings.
- `python3 tools/visual/monster_preview.py --counts`: all 20 types within budget and within +15 %.
- Translator vs. independent line count of the Luau rig table: 0 mismatches (pieces, low pieces, eyes); every root on the axis. Rerun after round 2.
- All new identifiers and comments are ASCII; no visible in-game text was added.
