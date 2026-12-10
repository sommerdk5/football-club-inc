# Track 2 – Towers & elements (alpha)

Scope: tower models, attack effects and idle animation for Fire, Water, Earth and Air.
- Client-only and cosmetic. Nothing here touches gameplay, Logic, Config values or the network.
- Everything is built in code from primitive Parts.
- Particles use only the built-in textures `rbxasset://textures/particles/{fire_main,sparkles_main,smoke_main}.dds`, which the existing status effects already use.

## What changed (files)

| File | Change |
|---|---|
| `src/client/Controllers/ElementFx.luau` (**new**) | Shared, pooled effect system: attacks per element, low-quality flashes, level-up rings, five particle emitters used only through `:Emit()`. |
| `src/client/Controllers/AttackCues.luau` | Targeting scan unchanged (front-most monster in range, cooldown timing, focused board only). Drawing moved to ElementFx. Air now finds up to 3 chain hops (nearest monster within `chainRange` of the previous hop, capped by `chainTargets`) instead of "second-best target". Drives `TowerModels.animate` (recoil + idle). |
| `src/client/Controllers/TowerModels.luau` | Level schedule reordered so **L5 and L10 are milestones**. Tier plinth colours and a tier badge style. Idle animation annotations plus `TowerModels.animate`. Head recoil. Level-up hook. Part budgets checked at load (`TowerModels.BUDGET`, `TowerModels.PART_COUNT`, `warn()` if exceeded). L10 gold hint on far-board proxies. |

API kept: `acquireFull` / `releaseFull` / `applyLevel` / `aim` / `muzzle` / `MUZZLE` / `cellKey` / proxies / `clearPools` / `setQuality`, and `AttackCues.start` / `step` / `clear` / `setEnabled` / `setLow`.

New API:
- `TowerModels.animate(now, focusSlot, idleOn)`
- `TowerModels.tierOf(level)`
- `TowerModels.BUDGET`
- `TowerModels.PART_COUNT`
- `ElementFx.start/step/attack/flash/levelUp/clear/setLow/freeCount/liveCount`
- `ElementFx.HIT_LIFT`

I did not touch BoardRenderer. Track 10 already removed its old `TowerModels.animate(now, dt, slot)` hook and exposes `BoardRenderer.animAllowed()` / `boardVisible(slot)`. AttackCues reads these through `ctx.BoardRenderer`, with nil guards.

## New features

### Progression 1 → 10 (three tiers, every element follows the same schedule)

| Level | Fire | Water | Earth | Air | Parts (Air) | Low |
|---|---|---|---|---|---|---|
| 1 | brazier, spire, Neon core, nozzle head | basin, glass dome, drop, ice-lip head | stone base, body, main crystal, shard head | 6-segment ring, core, antenna head | 5 (9) | ≤ 4 |
| 2 | + upper spire step | + ice spire | + leaning side crystal | + light pylon | 6 (10) | ≤ 5 |
| 3 | + 2 embers | + 2 ice shards | + 2 front boulders | + 2 ring sparks | 8 (12) | ≤ 5 |
| 4 | + collar | + flowing ring | + battlement slab | + gyroscope halo | 9 (13) | ≤ 6 |
| **5 ★ Tier II** | **+ 2 flame tongues (flame crown)** | **+ 2 tall ice spires (ice crown)** | **+ 2 outer crystals (crystal crown)** | **+ 2 rear light pylons (frame)** | 11 (15) | 6 |
| 6 | accents turn Neon | ← | ← | ← | 11 (15) | 6 |
| 7 | + 2 embers | + 2 ice shards | + 2 rear boulders | + top spark | 13 (16) | 6 |
| 8 | + 2 flame tongues | + 2 tall ice spires | + 2 outer crystals | pylons go Neon | 15 (16) | 6 |
| 9 | bigger head, brighter | ← | ← | thicker, brighter ring | 15 (16) | 6 |
| **10 ★ Tier III** | **+ Neon flame tip** | **+ Neon halo round the drop** | **+ floating Neon gem** | **ring segments Neon** | 16 (16) | 6 |

- **Plinth colour per tier**, cached, no extra parts:
  - Tier I (L1–4): pale element tint, as before.
  - Tier II (L5–9): silver.
  - Tier III (L10): gold.
  - Each keeps a hint of the element colour.
  - Low quality keeps the tier colours, so phones still see the milestones.
- **Level badge per tier:**
  - Tier I: dark pill.
  - Tier II: thicker element-coloured rim.
  - Tier III: gold pill with a dark number.
- **Level-up pop** (full models, not in low quality): a ring rises along the tower in the element colour. At L5 and L10 it is a double gold ring with gold sparkles.
- **Far-board proxies:** L10 gets a gold hint (the shape is unchanged).
- **Part budgets** (plinth and head included): high ≤ 16 at every level (Air reaches 16 at L7); low ≤ 6. These are unchanged from before. They are checked once at module load and logged with `warn()` if a future edit breaks them.

### Attacks (ElementFx). Shape and motion differ, so colour is not needed

| Element | Projectile | Impact | Tier changes |
|---|---|---|---|
| Fire | Neon flame bolt + **diamond flame dart** (Fire's diamond family), short arc | flash ball + flat **splash disc sized to `splashRadius`** + embers | L5+ hotter, bigger flash; L10 white-hot dart |
| Water | **straight stream that thins out** + droplet running along it | **frost ring expanding on the ground** (the slow) + splash ball + frost sparkles | stream thicker per tier; L10 glowing frost ring |
| Earth | **tumbling boulder on a high arc** | dust disc + **two rock chips flying sideways** + dust | **L5+ diamond crystal shard on a flat arc; L10 glowing gem shard** |
| Air | **jagged 3-segment lightning** | spark + sparkles; **chain arcs hop on one after another** to up to 3 further monsters | L5+ white-hot core; L10 thicker arcs; hop count follows `chainTargets` (max 3 drawn) |

- Every attack also gets a tiny muzzle flash at the nozzle.
- After aiming, the tower's head **kicks back** for 0.14 s (recoil).
- Projectile size grows 5 % per level.
- Low quality: one tiny **element-shaped** flash (Fire diamond, Water ball, Earth cube, Air upright disc).

### Idle animation

- Air: the ring and its sparks rotate slowly in the ring plane (0.55 rad/s).
- Fire: the core flickers (Transparency only, no CFrame write).
- Water: the drop, the L10 halo and the flowing ring bob.
- Earth: stays heavy and still; only the L10 gem floats and turns.
- Each tower has its own phase, so they do not move in lockstep.

Conditions: only on the focused board, only on Quality tier **high**, only inside `BoardRenderer.animAllowed()` (animation zoom), only while that board is on screen.

## Cost bounds (budgets)

**ElementFx part pool**
- 96 Parts plus 5 emitter anchors, all created once at start. Nothing is instantiated afterwards.
- Decorative pieces (muzzle flash, splash ball, chips, extra lightning segments) need more than 16 free parts. The essential bolt or impact always gets one.
- A scan stops spawning cues when fewer than 8 parts are free.

**Cue rates**
- High: ≤ 10 cues per 0.1 s scan.
- Low: ≤ 5 cues per 0.2 s scan, 1 part each.
- Typical parts per cue: Fire 5, Water 5, Earth 5, Air 5–10. Lifetimes are 0.1–0.55 s.

**Particles**
- `:Emit` only, Enabled is never set.
- Token bucket: 140 particles/s, burst 50.
- Tier high only. Medium gets parts without particles.

**Idle loop**
- 30 Hz.
- ≤ 160 moved parts per tick, whole towers only, written with one `workspace:BulkMoveTo`.
- Flicker writes Transparency only.
- Recoil: one head CFrame per frame per kicking tower (≤ 64 in the list).

**Allocations**
- No per-frame table or closure allocations. Effect state is parallel arrays with swap-remove. The idle, bulk and kick arrays are reused.
- The only per-frame values are the CFrames of moving parts, which cannot be avoided. Vector3 is a value type.

**Diagnostics**
- `Quality.counters.Cues` (via BoardRenderer) now counts live ElementFx entries, including pending particle emits, instead of live bolt parts.

## What was verified and how

- `python3 tools/lint/luau_blocks.py`: 71 files, 0 problems.
- Part counts per element and level counted by hand against the code (table above). The load-time `warn()` check will confirm them in Studio.
- Types reviewed by reading. The files are non-strict like the other controllers, and the annotations are kept valid.
- No shared Logic or Config changes, so I did not run `gen_golden.py`. No new specs: everything I changed is client Instance code, with no pure logic for TestKit.
- I cannot run Roblox or Luau. Nothing has been seen in Studio.

## What needs Studio or devices

- Read of each element at the default camera (105 studs, 58° pitch) on PC and phone. In particular, check that L5 and L10 stand out and that the silver and gold plinths read well next to each other.
- Orientation checks:
  - Fire dart and Earth shard diamond cross-section (`lookAt * roll 45°`).
  - Air ring spin plane (about Z, the ring faces +Z).
  - Head recoil direction (back = +Z in head space).
- Particle look of the three built-in textures at these sizes. The splash disc (Neon, up to ~10 studs wide, 0.55 → 1 alpha over 0.24 s) must not feel noisy with many Fire towers; tune `GROUND_UP`, the alpha or the diameter if it does.
- `Cues` and `FrameMs` on the late-game test scene, with heavy Air (chains) and many Fire towers. Also check that the frame time with the idle loop stays within the `ETD_Monsters` render-step target.
- `[TowerModels] part budget exceeded` must not appear in the output.

## Risks

- The `BulkMoveTo` of idle parts uses `FireCFrameChanged` mode on anchored parts. This is the same pattern as the monsters.
- Ring rotation leaves pieces at their last angle when the board loses focus. This is harmless, and the next `applyLevel` resets them.
- The Fire core can stay up to 0.3 transparent when the idle animation stops. Also harmless.
- Chain hops are approximate: one representative monster per cell, nearest within `chainRange`. They can differ from the server's choice. They are cosmetic only.
- More effect parts than before (pool 96 vs 40), but this is bounded and medium drops the particles.

## Proposals needing owner decisions

- None about rules.
- Optional: put the visual tier names (I / II / III) in the TowerMenu next to the level. That is Track 4's file.

## Requests to other tracks

- **Lead / docs:** `docs/VISUAL_IDENTITY.md` belongs to no track. Please replace:
  - its "Tower models and levels" table with the progression table above;
  - its "Attack cue" row and "Attacks" section with the attack table, the idle animation section and the budgets above.
  - Key difference: the L5 and L7 additions swapped (the L5 milestone now brings the crown pieces), plus tier plinths and badges.
- **Track 10 (`docs/PERFORMANCE.md`):** update the "Attack cues" bullet:
  - fixed pool is now **96 Parts** (was 40), plus 5 emitter anchors;
  - particles on tier high only, ≤ 140 per s;
  - tower idle loop ≤ 160 parts at 30 Hz via one BulkMoveTo;
  - `Cues` counter semantics as described above.
  - Keep `BoardRenderer.animAllowed()` and `boardVisible(slot)`; AttackCues uses them through `ctx.BoardRenderer`.
- **Track 4 (optional):** TowerMenu could show the next milestone ("L5: crown", "L10: max") using `TowerModels.tierOf(level)`.
