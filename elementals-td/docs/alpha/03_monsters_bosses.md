# Track 3 – Monsters & bosses (alpha)

## What changed (files)

| File | Change |
|---|---|
| `src/client/Controllers/Looks.luau` | Rigs reworked (character and recognisability). New rig keys: `motion` (gait profile), `lean` (baked forward lean), `vis` (visual size factor on top of `model.scale`, Monsters.json untouched), `aura` (boss ring colour). New piece keys: `fx` (not status-tinted), `nb` (not in the bounding box), `shadow` (boss ground shadow, sized from the ring). `Looks.monster[id]` gains `motion` (with precomputed root-local roll/pitch axes) and `auraColor`. One-time part-budget check at load (`warn` only). |
| `src/client/Controllers/MonsterModels.luau` | New `MonsterModels.pose(look, rot, body, now, phase)` (O(1) posed root CFrame), `MonsterModels.animated(look)`, and `MonsterModels.bossEntrance(look, ground)` (pooled, client-only boss spawn flourish). `clearFree` also clears the flourish pool. Pooling, painting, quality and WELDED logic are unchanged. |
| `docs/alpha/03_monsters_bosses.md` | This report. |

No other files were touched. BoardRenderer is unchanged. Its hook is a request to Track 10 (below). Until that hook lands, the game behaves exactly as before, plus the new rig shapes, sizes and the boss shadow.

## New features

### Character per monster (rig changes)
- **Runner:** leans into the run (0.14 rad, baked into the rig, so it costs nothing). Fast hover flutter.
- **Tank:** 10 % bigger. Slow, heavy side-to-side rock with a slight nod.
- **Swarm:** fast buzz. Each bug also keeps a fixed spot (0.42 studs) around the group centre. Consecutive ids sit about 113° apart, so a group of 4 reads as a cluster, not as one stacked bug.
- **Healer:**
  - New faint mint heal halo on the ground (high quality only, translucent, not tinted).
  - The glowing orb now also shows in low quality, as plain mint, opaque.
  - Glides without rolling.
- **Shield:** the glass disc is now an opaque steel **plate** (Metal) with a Neon boss stud. Clearly a shield, and identical in low quality minus the stud.
- **Splitter:** new dark **seam** round the rim of the cell ("about to split"). Jelly wobble.
- **Water elemental:** glowing ice core inside the glass drop (body alpha 0.15 → 0.25 so the core shows).
- **Earth elemental:** the head is now an upright green **crystal** (the Earth tower motif). Stomps.
- **Fire elemental:** flicker. **Air elemental:** side drift on top of the existing bob.
- **Berserker:** forward lean (0.16 rad) and a charging gait with a head nod.
- **Beasts (Crystal, Frost, Magma, Storm):** `vis 1.12`, so they are about 1.4× a normal monster instead of 1.25×. Each has a heavier gait. The Storm beast keeps its bob and adds a slow roll.
- **Grunt:** waddle (bounce plus roll per step).
- **Armored, Regenerator:** short heavy steps and a squishy bounce.

### Bosses
- **Guardian:**
  - `vis 1.1` (≈ 1.76×).
  - The Neon crest is now kept in low quality (4 low parts).
  - Gold ring.
- **Titan:**
  - `vis 1.12` (≈ 1.79×).
  - Arms pulled in from 1.3 to 1.25 so its width stays ≈ 5.6 studs on 4-stud cells.
  - New **ember** ring colour (`255,140,55`), so a Titan wave reads differently from a Guardian wave.
- **Ground shadow ring (both bosses):**
  - A dark translucent disc welded to the rig.
  - Its diameter is the boss ring's + 0.7, which gives a dark rim just outside the gold or ember ring.
  - Excluded from bounds, so the ring, bars and bubble are not inflated.
  - High quality only.
- **Heavy stomp:** a slow vertical bounce only, with no roll or pitch. That way the welded shadow never tips into the board or over the ring:
  - shadow: 0.005–0.035 above the board
  - ring: 0.04–0.16
  - stomp: ≤ 0.11
- **Entrance flourish** (`MonsterModels.bossEntrance`):
  - An expanding Neon ring in the boss's ring colour (0.5× → 2.4× the ring size, fading out) plus a 14-stud light pillar that narrows and fades.
  - Lasts 0.75 s.
  - Engine tweens; no per-frame Lua.
  - At most 2 sets, pooled and reused.
  - High quality only, so low quality has no transparency or Neon.
  - Uses a generation guard, so a clear during the effect is safe.

### Motion model (O(1), single root CFrame)
`MonsterModels.pose` takes the renderer's `rec.rot` and `body` and returns the posed root CFrame:
- `up = |sin t|·hop + sin t·flut`
- optional fixed cluster offset (swarm)
- one `CFrame.fromAxisAngle` combining roll (`sin t·sway`) and pitch (`sin 2t·nod`), with the axes precomputed in root-local space

Per monster per frame it costs:
- 2 sin
- (swarm only) 2 more trig
- one Vector3 axis
- one or two CFrame values (the unposed path already allocates one)

It uses no tables. The welded pieces follow the root. With `WELDED = false` the renderer already places extras at `cf * offsets[i]`, so the fallback follows too. In low quality `pose` returns `rot + body`, exactly the current behaviour.

## Part budgets (high / low quality)

| Monster | High | Low | Notes |
|---|---|---|---|
| Grunt | 3 | 2 | |
| Runner | 4 | 1 | |
| Tank | 5 | 2 | |
| Swarm | 2 | 1 | swarm budget 2/1 |
| Armored | 4 | 2 | |
| Regenerator | 4 | 2 | |
| Healer | 5 (+halo) | 3 (+orb) | |
| Shield | 4 (+stud) | 2 | |
| Splitter | 5 (+seam) | 2 | |
| Fire elemental | 5 | 2 | |
| Water elemental | 4 (+core) | 2 | |
| Earth elemental | 5 | 2 | |
| Air elemental | 3 | 2 | |
| Berserker | 5 | 3 | |
| Crystal beast | 5 | 2 | |
| Frost beast | 4 | 2 | |
| Magma beast | 5 | 2 | |
| Storm beast | 4 | 2 | |
| Guardian | 8 (+shadow) | 4 (+crest) | |
| Titan | **9** (+shadow) | 4 | see below |

**Budgets:**
- normal monsters ≤ 5 / ≤ 3
- swarm ≤ 2 / ≤ 1
- bosses ≤ 8 / ≤ 4

**Justified exception:** the Titan has 9 high-quality parts. The 9th is its ground shadow, and there is at most one Titan per board, every 10th wave. Its low variant stays at 4.

`Looks` warns at load if any rig exceeds its budget. I checked the counts with a parse of the rig table.

**Low quality:** the pieces kept in low quality are the only ones that carry Glass, Neon or alpha, and `MonsterModels` already renders those opaque SmoothPlastic in low quality. All new translucent pieces (halo, shadow) are high quality only, and so is the flourish.

## What was verified and how
- `python3 tools/lint/luau_blocks.py` → 0 problems (68 files).
- Part counts per rig, high and low, were counted with a script over the rig table. They match the table above.
- **Math reasoning:**
  - `rec.rot = yaw * rotOffset`, so `yaw * R * rotOffset = rec.rot * R'`, with R' about `rotOffset⁻¹·axis`. That is what `rollAxis` and `pitchAxis` are.
  - Lean pivots on the root centre, so the root stays on the vertical axis (a renderer invariant).
  - Lean and boss heights were checked against the ring heights from BoardRenderer: aura at ground + 0.1, 0.12 thick.
- **Shared Logic is untouched,** so no golden or spec change applies. The new code is client-visual only. It requires Roblox Instances and Enums, which TestKit specs cannot exercise.

## What needs Studio or devices
- **Pose feel:**
  - amplitudes and frequencies per type at the default camera (105 studs) and zoomed in, on PC and phone
  - swarm cluster spread
  - Runner and Berserker lean direction: the top should point along the travel direction
- **Welded rig with a tilted root:** confirm the pieces follow when the root is rotated each frame (same mechanism as today's bob). If not, use `WELDED = false`.
- **Boss shadow:**
  - no z-fighting with the board or the ring
  - the dark rim is visible outside the ring
  - a 0.032-stud-thick cylinder renders correctly
- **Flourish:** visibility, colour, and that it does not hide cells for too long (0.75 s).
- **Healer halo:** readable but quiet. **Shield plate:** reads as a plate from above.
- **Frame time:** on the late-game test scene with the hook enabled (PERFORMANCE.md), since every monster is re-posed each frame while moving.

## Risks
- **Frame cost with the hook:** about one extra `CFrame.fromAxisAngle` and one multiply per moving monster per frame in high quality. Low quality is unchanged. If it is too costly, Track 10 can gate `pose` by camera distance or by the focused board only.
- **Larger beasts and bosses** overlap neighbouring tower footprints a little more. Titan ≈ 5.6 studs wide vs 5.1 before; cells are 4 studs.
- **Settled monsters** (reached target, waiting for a snapshot) freeze mid-pose for that moment. This is harmless.
- **Swarm offset:** the picked-monster disc and the boss ring use `pos`, not the posed CFrame. A picked swarm bug's disc can sit up to 0.42 studs off-centre.

## Proposals needing owner decisions
- **Titan at 9 high-quality parts** (shadow): accept, or drop the shadow for the Titan only.
- **Boss ring colours:** gold for the Guardian, ember for the Titan (needs the Track 10 hook below).

## Requests to other tracks

### Track 10 (BoardRenderer)
Three small hooks. Each is a one-line glue change; none changes rules.

1. **Pose (renderMonsters):**
   ```lua
   -- was: local cf = rec.rot + body
   local cf = MonsterModels.pose(look, rec.rot, body, now, rec.phase) -- [Track 3] gait / lean / sway
   ```
   Keep `body` as it is: the bubble still uses it. Keep the settle rule as it is: animated rigs simply hold their pose while settled. Optionally, gate `pose` to the focused board if frame time requires it.
2. **Boss entrance (onSnapshot):** in the branch that creates a new rec (`elseif b.count < MONSTER_CAP`), after `rec = nr`:
   ```lua
   if look.boss and (slot == viewSlot or (viewSlot == nil and slot == ctx.State.mySlot())) then
       MonsterModels.bossEntrance(look, target - look.lift) -- [Track 3] boss flourish
   end
   ```
   This also fires when a board with a boss already on it is first inspected, as a "boss reveal". That is acceptable; it is rate-limited by the 2 pooled sets.
3. **Ring colour (acquireAura):** pass `look.auraColor` and set `p.Color = color` on acquire. Pooled rings are recoloured on reuse.

### Lead
`docs/VISUAL_IDENTITY.md` (Monsters section) is not owned by any track. Please sync it:
- Monster table: the part counts above, the rig changes (Shield plate, Splitter seam, Healer halo, Water core, Earth crystal head, Guardian crest in low quality), and beasts ≈ 1.4×.
- Bosses: Guardian ≈ 1.76×, Titan ≈ 1.79× with ember ring and ground shadow, entrance flourish.
- Motion: per-type gait via `MonsterModels.pose`.
- Budget line: "Titan 9 incl. shadow".
