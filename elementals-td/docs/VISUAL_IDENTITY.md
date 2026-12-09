# Visual identity – Elementals TD

Owner direction (GDD §11): **bright, open, inviting fantasy**. Towers, levels, monsters and attacks must be easy to tell apart. An element is recognised by **colour AND shape AND symbol**, never by colour alone. No dark fantasy, no visual noise, nothing that hides cells.

Everything here is procedural (primitive Parts, Unicode symbols), defined in code:
`src/client/Controllers/Looks.luau` (shapes for monsters, proxies, icons), `TowerModels.luau` (tower models), `AttackCues.luau` (attack cues), `Ui.luau` (`elementIcon`, `monsterIcon`), colours in `src/shared/Config/Towers.json` / `Monsters.json`. Nothing here has been seen in Studio yet; check every point below on a PC and a phone.

## Elements

| | Fire | Water | Earth | Air |
|---|---|---|---|---|
| Colour (Towers.json) | orange `255,112,48` | blue `52,152,255` | green `118,168,72` on brown | pale sky `214,240,255` |
| Silhouette family | **spire / diamond** – three stacked blocks turned 45°, tallest tower | **dome / ball** – flat basin + big sphere, lowest tower | **block** – heavy square base + upright crystal | **ring** – thin pole + upright hexagonal ring, see-through |
| Symbol | 🔥 flame | 💧 drop | 💎 crystal | 🌀 swirl |
| Accent (top piece) | gold flame orb | pale drop | green crystal | ice-blue core |
| UI icon (`Ui.elementIcon`) | rotated square | circle | rounded square | ring outline |
| Far-board proxy (1 Part) | tall diamond block, grows with level | ball | low wide block, grows with level | upright disc facing the camera |
| Attack cue | thick orange bolt + orange burst at the target (area + burn) | medium blue bolt + pale splash (slow) | short heavy olive bolt + rock chip (armour pierce) | thin white bolt + a second bolt chaining to the next monster |

Element monsters reuse their element's silhouette family (Fire elemental = diamond, Water = ball, Earth golem = block, Air wisp = upright disc), so "orange diamond" means Fire everywhere: tower, monster, icon.

## Tower levels (1–10, same model per level – GDD §4)
* **Tint**: body parts lerp towards white by `tint × 0.3` (Towers.json `tint` 0 → 1). Accent gets brighter and switches to Neon from tint ≥ 0.5 (level 6+): high levels "glow" on the small top piece only.
* **Level badge** (default zoom, own board; inspected board in high quality): small dark pill with a white number and an element-coloured rim above the tower, shown **from level 2**. Level 1 has no badge so a fresh maze is not covered in "1"s. Badges stop drawing beyond 175 studs (zoomed far out = overview, less noise).
* **Close-up plate** (zoomed in, < 70 studs): on the camera-facing plinth face – symbol, level number and gold pips (`pips` in Towers.json, two rows of five).
* Far boards: proxies only show tint (and spire/block height), no numbers – inspect a board to read its levels.

## Monsters
One Part per monster (performance), so types differ by **shape + size + material**, elements by **colour + shape family**, specials by **status tint**.

| Monster | Element | Shape | Notes |
|---|---|---|---|
| Grunt | Neutral (beige) | upright block | baseline |
| Runner | Air | dart (wedge, low edge forward) | fast |
| Tank | Earth | big wide block | |
| Swarm | Neutral | tiny ball (0.6×) | comes in groups |
| Armored | Earth | flat wide block, diamond-plate | |
| Regenerator | Water | ball | |
| Healer | Water | upright column (cylinder) | |
| Shield | Neutral | glass ball; translucent while its shield holds | |
| Splitter | Neutral | flat puck ("cell") | splits into Swarm |
| Fire / Water / Earth / Air elemental | own element | diamond / glass ball / slate cube / upright disc | |
| Berserker | Neutral | spike (corner wedge) | |
| Crystal / Frost / Magma / Storm beast | own element | 1.25× – glass diamond / ice ball / basalt block / large disc | "beasts" are visibly bigger |

Status visuals (from the snapshot flags): slowed → lerp to icy blue + frost sparkles, burning → lerp to orange + small flame particles, shielded → translucent + ForceField bubble (low quality: whitened, no bubble), juggled → subtle violet tint. Particles and bubbles are pooled, high quality only, at most 40 at once. A picked monster (info card) gets a blue ground disc.

**Bosses** (Guardian every 5th wave, Titan every 10th): 1.6× scale marble blocks (Titan taller), a **gold ring on the ground** under them (Neon in high quality), a bigger health bar that is shown at **any** zoom, a gold rim and ♛ crown on their UI icon, and the existing red "BOSS WAVE" banner/pill in the HUD.

UI icons (`Ui.monsterIcon`, used in the attack shop and next-wave panel) use the same vocabulary: body colour, silhouette family, element-coloured rim and element symbol.

## Attacks
Cosmetic only, client-side, approximate (front-most monster in range, timed from the tower's cooldown), drawn only on the board you are looking at, 0.12 s per bolt, at most 40 bolt parts. Off in low quality. They must never be used to judge damage; the HUD and health bars are the truth.

## Readability rules
1. Every element/monster distinction uses at least two of colour, shape, symbol (colour-blind safe: Fire diamond vs Earth block vs Water ball vs Air ring differ by shape alone).
2. Nothing opaque above head height except tower tops; effects are thin, short-lived and never cover a cell for more than a moment; route line and range disc are flat on the board.
3. No permanent glow on large surfaces; Neon only on small accents, boss rings and 0.12 s bolts.
4. Level 1 is quiet (no badge); information density rises with investment.
5. Health bars only when zoomed in (bosses and the picked monster excepted: always, also at full HP), and only on the board you look at. Boss HP is also in the top banner.
6. Bright palette on green landscape; UI panels are white with dark text (Ui.Theme).
7. Far boards are deliberately simple (one shape per tower): the overview shows maze layout and element mix, not details.

## Needs a human artist (not doable procedurally to release quality)
* Game **logo** / wordmark ("Elementals TD", BUILD. DEFEND. ATTACK. SURVIVE.).
* **Game icon** (512×512) and **thumbnails** (1920×1080) for the Roblox page.
* **Element icons** as images (the emoji glyphs render differently per platform; Windows/Android/iOS emoji differ) – four symbols + a neutral mark, in the colours above.
* **Monster icons** for the shop / next-wave panel (20), and ideally meshes for monster silhouettes beyond primitive shapes.
* **Tower meshes/skins** per element (keeping the silhouette families above), level-up glow textures.
* **Board floor**, entrance/exit gate art, landscape props (trees, rocks, flowers) for the "bright open" world.
* **Attack VFX** (particles/beams textures) to replace the primitive bolts, with a low-quality fallback.
* **UI kit** images (panel frames, buttons, currency icons: gold, income, lives).
* Victory / elimination screen illustrations; later cosmetics (tower skins, board floors, attack effects – GDD §10).
