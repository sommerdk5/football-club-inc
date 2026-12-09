# Visual identity – Elementals TD

Owner direction (GDD §11): **bright, open, inviting fantasy**. Towers, levels, monsters and attacks must be easy to tell apart. An element is recognised by **colour AND shape AND symbol**, never by colour alone. No dark fantasy, no visual noise, nothing that hides cells.

Everything here is procedural (primitive Parts, Unicode symbols), defined in code – decision **D-MODELS**: original, stylised, mobile-light models built from Roblox primitives; no Toolbox/marketplace/third-party models or meshes, and no copying the look of existing games:
`src/client/Controllers/Looks.luau` (monster rigs as data, proxies, icon families), `MonsterModels.luau` (builds/pools monster rigs), `TowerModels.luau` (tower geometry per element and level), `AttackCues.luau` (attack cues), `Ui.luau` (`elementIcon`, `monsterIcon`), colours in `src/shared/Config/Towers.json` / `Monsters.json`. Nothing here has been seen in Studio yet; check every point below on a PC and a phone.

## Elements

| | Fire | Water | Earth | Air |
|---|---|---|---|---|
| Colour (Towers.json) | orange `255,112,48` | blue `52,152,255` | green `118,168,72` on brown | pale sky `214,240,255` |
| Silhouette family | **spire / diamond** – charred brazier + stepped spire turned 45° | **dome / ball** – basin + translucent dome, ice spire | **block** – heavy stone blocks + upright crystal | **ring** – floating upright hexagonal ring, see-through |
| Motif | glowing Neon core, embers, flame tongues | ice shards and spires, flowing rings, glass | slate blocks, boulders, crystals | light pylons, electric sparks, gyroscope halo |
| Symbol | 🔥 flame | 💧 drop | 💎 crystal | 🌀 swirl |
| Accent / muzzle | Neon flame core (all levels) | pale drop on the spire | upper main crystal | ice-blue core inside the ring |
| Head (turns to the target) | wedge nozzle out of the core | ice lip out of the drop | crystal shard out of the main crystal | spark antenna out of the core |
| UI icon (`Ui.elementIcon`) | rotated square | circle | rounded square | ring outline |
| Far-board proxy (1 Part) | tall diamond block, grows with level | ball | low wide block, grows with level | upright disc facing the camera |
| Attack cue | thick orange bolt + orange burst at the target (area + burn) | medium blue bolt + pale splash (slow) | short heavy olive bolt + rock chip (armour pierce) | thin white bolt + a second bolt chaining to the next monster |

Element monsters reuse their element's silhouette family (Fire elemental = diamond, Water = ball, Earth golem = block, Air wisp = upright disc), so "orange diamond" means Fire everywhere: tower, monster, icon.

## Tower models and levels (1–10, `TowerModels.geometry`)
Every element follows the same growth schedule so levels compare across elements. Each level: height +5 %, width +2 %, body colours lerp towards white by `tint × 0.3` (Towers.json `tint` 0 → 1), small accents (embers, drop, crystal, sparks, head) switch to Neon from tint ≥ 0.5 (level 6). Pieces are added at fixed levels:

| Level | Fire | Water | Earth | Air | Parts (Air) | Low quality |
|---|---|---|---|---|---|---|
| 1 | brazier, spire, Neon core, nozzle head | basin, glass dome, drop, ice-lip head | stone base, stone body, main crystal, shard head | 6-segment ring, core, antenna head | 5 (9) | 4 (Air 3: disc ring + core) |
| 2 | + upper spire step | + ice spire | + leaning side crystal | + light pylon under the ring | 6 (10) | 5 (Air 4) |
| 3 | + 2 embers on the brazier | + 2 ice shards | + 2 front boulders | + 2 side sparks | 8 (12) | 5 |
| 4 | + collar | + flowing ring at the dome | + battlement slab | + horizontal halo (gyroscope) | 9 (13) | 6 (Air 5) |
| 5 | + 2 embers | + 2 ice shards | + 2 rear boulders | + top spark | 11 (14) | 6 |
| 6 | accents turn Neon (energised) | ← | ← | ← | 11 (14) | 6 |
| 7 | + 2 flame tongues | + 2 ice spires | + 2 outer crystals | + 2 light pylons (rear) | 13 (16) | 6 |
| 8 | + 2 flame tongues | + 2 ice spires | + 2 outer crystals | pylons go Neon | 15 (16) | 6 |
| 9 | bigger head, brighter | ← | ← | thicker, brighter ring | 15 (16) | 6 |
| 10 | + Neon flame tip | + Neon halo round the drop | + floating Neon gem | ring segments Neon (thin) | 16 (16) | 6 |

**Part budget** (plinth and head included): ≤ 6 at levels 1–2 (Air 10), ≤ 9 at 3–4 (Air 13), ≤ 16 at any level. Low quality (phones, slow frames): ≤ 6 Parts, no head, no transparency, plain materials except the Neon accent.

* **Muzzle and head**: every full model has a muzzle on its axis (Fire core, Water drop, upper Earth crystal, Air core; `TowerModels.muzzle(element, level)`) and, in high quality, one small **head** piece that pivots around it. When a cue fires, `TowerModels.aim` turns that head towards the target (one CFrame write, focused board only) and the bolt starts at the head's nozzle tip – you see the tower turn and shoot. Heads keep their last aim; fresh towers face the camera.
* **Level badge** (default zoom, own board; inspected board in high quality): small dark pill with a white number and an element-coloured rim above the model's top, shown **from level 2**. Level 1 has no badge so a fresh maze is not covered in "1"s. Badges stop drawing beyond 175 studs.
* **Close-up plate** (zoomed in, < 70 studs): on the camera-facing plinth face – symbol, level number and gold pips (`pips` in Towers.json, two rows of five).
* Far boards: one-part proxies only show tint (and spire/block height), no numbers – inspect a board to read its levels.

## Monsters
Each type is a small rig of primitives (`Looks.RIGS`, built by `MonsterModels`): types differ by **silhouette** (parts, proportions), elements by **colour + shape family**, specials by **status tint**. The root piece is anchored and moved once per frame (one `BulkMoveTo` entry per monster); the other pieces are welded to it. Health bars, status particles and the info-card pick attach to the root. Neon accents are not tinted by status effects.

**Part budget**: normal monsters ≤ 5 Parts (low quality ≤ 3, mostly 2); bosses ≤ 8 (low ≤ 4); swarm 2 (low 1) because it comes in groups.

| Monster | Element | Rig (high quality) | Parts (low) |
|---|---|---|---|
| Grunt | Neutral (beige) | biped: torso, round head, dark hips | 3 (2) |
| Runner | Air | hovering dart (wedge, low edge forward), two swept fins, light streak behind | 4 (1) |
| Tank | Earth | wide hull on two treads, diamond top plate, front ram | 5 (2) |
| Swarm | Neutral | tiny round bug with a crossbar wing (0.6×) | 2 (1) |
| Armored | Earth | diamond-plate slab, turned plate shell, small head, skirt | 4 (2) |
| Regenerator | Water | blob with two budding offshoots and a glowing regen core | 4 (2) |
| Healer | Water | robed column, hooded head, staff with a glowing green orb | 4 (2) |
| Shield | Neutral | round body behind a big glassy steel-blue front shield, short legs | 3 (2) |
| Splitter | Neutral | flat cell with three nuclei (it splits into three Swarms) | 4 (2) |
| Fire elemental | Fire | diamond flame body, Neon tip, ember base, two side flames | 5 (2) |
| Water elemental | Water | glass drop (ball + spire point) over a ripple disc | 3 (2) |
| Earth elemental | Earth | slate golem: torso, head, two arms, legs | 5 (2) |
| Air elemental | Air | floating wisp: core, horizontal halo ring, trailing tail; bobs | 3 (2) |
| Berserker | Neutral | hunched torso, head, two red horns, legs | 5 (3) |
| Crystal beast | Earth | 1.25× four-legged slab with glass crystals on its back | 5 (2) |
| Frost beast | Water | 1.25× ice ball body, ice head, two ice spikes | 4 (2) |
| Magma beast | Fire | 1.25× basalt body with a Neon lava seam and vent | 5 (2) |
| Storm beast | Air | 1.25× floating thundercloud (three puffs) with a Neon lightning bolt; bobs | 4 (2) |
| **Guardian** (boss) | Neutral | 1.6× marble knight: legs, torso, head, gold pauldrons, gold shield, Neon crest (≈ 5.5 studs) | 7 (3) |
| **Titan** (boss) | Neutral | 1.6× marble giant: two legs, torso, arms, head, gold crown, glowing red visor (≈ 6.3 studs, taller than towers) | 8 (4) |

Elemental monsters keep their element's tower family (Fire = diamond, Water = ball/drop, Earth = block, Air = floating disc/ring). Floating rigs (Air elemental, Storm beast) bob gently in high quality (a sine on the root's single CFrame, no extra parts). Low quality drops Glass and Neon to SmoothPlastic and transparency.

Status visuals (from the snapshot flags): slowed → lerp to icy blue + frost sparkles, burning → lerp to orange + small flame particles, shielded → translucent + ForceField bubble (low quality: whitened, no bubble), juggled → subtle violet tint. Particles and bubbles are pooled, high quality only, at most 40 at once. A picked monster (info card) gets a blue ground disc.

**Bosses** (Guardian every 5th wave, Titan every 10th): 1.6× marble rigs with gold trim (above), a **gold ring on the ground** under them (Neon in high quality), a bigger health bar that is shown at **any** zoom, a gold rim and ♛ crown on their UI icon, and the existing red "BOSS WAVE" banner/pill in the HUD.

UI icons (`Ui.monsterIcon`, used in the attack shop and next-wave panel) use the same vocabulary: body colour, silhouette family, element-coloured rim and element symbol.

## Attacks
Cosmetic only, client-side, approximate (front-most monster in range, timed from the tower's cooldown), drawn only on the board you are looking at, 0.12 s per bolt, at most 40 bolt parts. The firing tower's head turns to the target and the bolt leaves from its nozzle. Low quality: no bolts, only a tiny element-coloured muzzle flash at the emitter. They must never be used to judge damage; the HUD and health bars are the truth.

## Readability rules
1. Every element/monster distinction uses at least two of colour, shape, symbol (colour-blind safe: Fire diamond vs Earth block vs Water ball vs Air ring differ by shape alone).
2. Nothing opaque above head height except tower tops; effects are thin, short-lived and never cover a cell for more than a moment; route line and range disc are flat on the board.
3. No permanent glow on large surfaces; Neon only on small accents, boss rings and 0.12 s bolts.
4. Level 1 is quiet (no badge); information density rises with investment.
5. Health bars only when zoomed in (bosses and the picked monster excepted: always, also at full HP), and only on the board you look at. Boss HP is also in the top banner.
6. Bright palette on green landscape; UI panels are white with dark text (Ui.Theme).
7. Far boards are deliberately simple (one shape per tower): the overview shows maze layout and element mix, not details.
8. Models are original and built in code (D-MODELS): primitives only, no Toolbox/marketplace/third-party models or meshes, no imitation of other games' units.

## Unverified (check in Studio first)
* Welded rig pieces following the anchored root when it is moved with `workspace:BulkMoveTo` (expected: the engine moves the assembly). If not, set `MonsterModels.WELDED = false` (pieces anchored and moved as extra BulkMoveTo entries).
* Wedge orientation (Runner dart and Fire/Water tower heads assume the low edge points to -Z / forward); cylinder/disc orientations; proportions and readability at the default camera height (105 studs) on PC and phone.
* Tower heads aiming at the right side (CFrame.lookAt convention) and bolts leaving the nozzle tip.
* Part counts and frame time on the late-game test scene (PERFORMANCE.md).

## Needs a human artist (not doable procedurally to release quality)
* Game **logo** / wordmark ("Elementals TD", BUILD. DEFEND. ATTACK. SURVIVE.).
* **Game icon** (512×512) and **thumbnails** (1920×1080) for the Roblox page.
* **Element icons** as images (the emoji glyphs render differently per platform; Windows/Android/iOS emoji differ) – four symbols + a neutral mark, in the colours above.
* **Monster icons** for the shop / next-wave panel (20). Optional post-alpha (D-MODELS): sculpted monster models by an artist, keeping the rig silhouettes above.
* Optional post-alpha: **tower models/skins** by an artist (keeping the silhouette families and level schedule above), level-up glow textures.
* **Board floor**, entrance/exit gate art, landscape props (trees, rocks, flowers) for the "bright open" world.
* **Attack VFX** (particles/beams textures) to replace the primitive bolts, with a low-quality fallback.
* **UI kit** images (panel frames, buttons, currency icons: gold, income, lives).
* Victory / elimination screen illustrations; later cosmetics (tower skins, board floors, attack effects – GDD §10).
