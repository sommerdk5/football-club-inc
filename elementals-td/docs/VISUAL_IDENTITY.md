# Visual identity – Elementals TD

Owner direction (GDD §11): **bright, open, inviting fantasy**. Towers, levels, monsters and attacks must be easy to tell apart. An element is recognised by **colour AND shape AND symbol**, never by colour alone. No dark fantasy, no visual noise, nothing that hides cells.

Everything here is procedural (primitive Parts, Unicode symbols), defined in code – decision **D-MODELS**: original, stylised, mobile-light models built from Roblox primitives; no Toolbox/marketplace/third-party models or meshes, and no copying the look of existing games:
`src/client/Controllers/Looks.luau` (monster rigs as data, proxies, icon families), `MonsterModels.luau` (builds/pools monster rigs), `TowerModels.luau` (tower geometry per element and level), `AttackCues.luau` (attack cues), `Ui.luau` (`elementIcon`, `monsterIcon`), colours in `src/shared/Config/Towers.json` / `Monsters.json`. Nothing here has been seen in Studio yet; check every point below on a PC and a phone.

## Elements

| | Fire | Water | Earth | Air |
|---|---|---|---|---|
| Colour (Towers.json) | orange `255,112,48` | blue `52,152,255` | green `118,168,72` on brown | pale sky `214,240,255` |
| Silhouette family | **spire / diamond** – stepped red/orange diamond ziggurat (brazier, rim, spire, upper spire) turned 45° | **dome / ball** – white-lipped basin + glass dome around a big blue heart, ice spire | **block** – chocolate stone block + light slab + opaque green crystal | **ring** – floating upright white hexagonal ring with a cyan core on a blue pylon, see-through |
| Base (foot under the tier plinth) | red-brown Slate | blue | green | blue |
| Motif | glowing Neon core, golden embers, four-tongue flame crown, gold band | ice shards and thick spires, flowing ring, glass, Neon halo | sandstone boulders, side and outer crystals, gold band | yellow sparks, swept cyan wings, cyan Neon ring at L10 |
| Symbol | 🔥 flame | 💧 drop | 💎 crystal | 🌀 swirl |
| Accent / muzzle | Neon flame core (all levels) | pale drop on the spire | upper main crystal | cyan core inside the ring |
| Head (turns to the target) | wedge nozzle out of the core | ice lip out of the drop | crystal shard out of the main crystal | spark antenna out of the core |
| UI icon (`Ui.elementIcon`) | rotated square | circle | rounded square | ring outline |
| Far-board proxy (1 Part) | tall diamond block, grows with level | ball | low wide block, grows with level | upright disc facing the camera |
| Attack cue | thick orange bolt + orange burst at the target (area + burn) | medium blue bolt + pale splash (slow) | short heavy olive bolt + rock chip (armour pierce) | thin white bolt + a second bolt chaining to the next monster |

Element monsters reuse their element's silhouette family (Fire elemental = diamond, Water = ball, Earth golem = block, Air wisp = upright disc), so "orange diamond" means Fire everywhere: tower, monster, icon.

## Tower models and levels (1–10, `TowerModels.geometry`)
Graphics upgrade D-GFX-V1, round 2 (details, part counts and Studio checklist: `docs/alpha/16_graphics_towers.md`; preview images from `tools/visual/tower_preview.py`). Every model stands on a **two-tone stepped base**: a **foot** (3.7 × 0.3 studs, per-element colour, see the table above) under the **plinth cap** (3.3 × 0.6, PrimaryPart, tier colour, carries the close-up plate and the badge).

**Colour rule:** full-saturation element hues; colours only brighten slightly with level (`tint × 0.08`, accents `× 0.1`), so a high level is never paler than level 1. Same colours in low quality. Transparency only on Water. SmoothPlastic unless a material reads clearly at the game camera (Air ring Marble, Water Ice/Glass, gold Metal, Fire foot Slate). Small accents (embers, drop, crystal tip, sparks, head) switch to Neon from tint ≥ 0.5 (level 6).

**Growth:** height +4 % per level plus a +10 % jump at L5; width +2 % per level. Three **tiers**: I (L1–4) plinth in the element colour half-way to white (Air: its cyan core colour), II (L5–9) bright cool silver (220,230,245), III (L10) rich gold (255,200,40) Metal + gold badge. L5 adds one big new silhouette; L10 adds a big Neon crown with its own shape. Pieces are added at fixed levels:

| Level | Fire | Water | Earth | Air |
|---|---|---|---|---|
| 1 | foot, red brazier, yellow rim, orange spire, amber upper spire, Neon core, nozzle head | foot, basin, white lip, big blue heart, glass dome, drop, ice-lip head | foot, chocolate block, light slab, green crystal + bright tip, side crystal, shard head | foot, white 6-segment ring, cyan core, blue pylon, antenna head |
| 2 | + red collar | + ice spire | + second side crystal | + blue hub |
| 3 | + 2 golden embers (left/right) | + 2 ice shards (back) | + 2 boulders (front) | + 2 yellow sparks |
| 4 | + 2 golden embers (front/back) | + flowing ring at the dome | + 2 boulders (back) | + yellow knob under the ring |
| **5** | **+ 4 wide flame tongues (crown)**, silver, +10 % height | **+ 3 thick ice spires (ice crown)**, silver, +10 % | **+ 4 big outer crystals (crown)**, silver, +10 % | **+ 2 swept wings behind the ring**, silver, +10 % |
| 6 | small accents turn Neon (energised) | ← | ← | ← |
| 7 | + gold band under the tongues | + front shard + ice collar | + gold band at the crystal foot | + top spark |
| 8–9 | bigger head, brighter | ← | ← | thicker ring at L9 |
| **10** | **tongues turn Neon + big Neon flame tip**, gold, sparkles | **+ big flat Neon halo above the drop**, gold, sparkles | **+ big floating Neon gem**, gold, sparkles | **ring turns cyan Neon**, gold, sparkles |

Parts (plinth + pieces + head), high quality / low quality:

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Fire | 8 / 6 | 9 / 6 | 11 / 6 | 13 / 6 | 17 / 6 | 17 / 6 | 18 / 6 | 18 / 6 | 18 / 6 | 19 / 6 |
| Water | 8 / 5 | 9 / 6 | 11 / 6 | 12 / 6 | 15 / 6 | 15 / 6 | 17 / 6 | 17 / 6 | 17 / 6 | 18 / 6 |
| Earth | 8 / 6 | 9 / 6 | 11 / 6 | 13 / 6 | 17 / 6 | 17 / 6 | 18 / 6 | 18 / 6 | 18 / 6 | 19 / 6 |
| Air | 11 / 5 | 12 / 5 | 14 / 5 | 15 / 6 | 17 / 6 | 17 / 6 | 18 / 6 | 18 / 6 | 18 / 6 | 18 / 6 |

**Part budget** (`TowerModels.BUDGET`, plinth and head included, checked at load): ≤ 20 in high/medium quality, ≤ 6 in low quality (phones, slow frames: foot + plinth + core silhouette, same colours, no head, no transparency, plain materials except the Neon accent, no particles, no idle animation). **Footprint**: every piece stays inside the 3.7-stud foot (a cell is 4 studs); the turning head reaches at most 1.83 studs from the axis. **Height**: tallest model Fire L10, 7.8 studs (before: 7.9). **Sparkles** (L10, high/medium only): one ParticleEmitter per tower at the apex, built-in default texture, 2 particles/s, ~1.3 s life, pooled with the model and disabled when released or in low quality. **Far-board proxies** keep their element colour (only `tint × 0.1` towards white) plus a gold hint at L10.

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
