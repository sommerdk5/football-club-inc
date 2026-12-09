# QA Round 2: independent review of the changes since 8e263a9

Scope: `git diff 8e263a9 HEAD -- elementals-td` (57 files). I read the code itself and did not rely on CHANGELOG or the agent docs.
Priority: anything that stops the Rojo build from running in Studio or breaks basic play.
Method: I read every changed Luau file. I could not run Luau or Roblox, so I cross-checked with small Python scripts instead:

- Locale keys used vs defined.
- `ctx.X.y` and `require`d-module member references vs the members each module defines.
- Top-level locals used before they are declared.
- Monster `model.shape` vs `Looks.RIGS`.
- Remotes vs `SecurityService` validators.
- A Python port of the new `HotPaths` Fire-splash scenario (grid BFS, cellsInRange, bucket rounding, front-most targeting).

`python3 tools/lint/luau_blocks.py` reports 64 files and 0 problems.

## Summary

| Severity | Count |
|---|---|
| Blocker (won't run or breaks play) | 0 found |
| Major | 2 |
| Minor | 6 |

No boot-time failures were found:

- **Requires:** no client require cycles (Ui→Looks; TowerModels→Ui, Looks; AttackCues→TowerModels; BoardRenderer→TowerModels, Looks, MonsterModels, Quality, AttackCues). No shared cycle (Snapshot→MonsterStats→Waves/Config).
- **Locals:** no top-level local is used before its declaration.
- **Module members:** every `ctx.<Controller>.<member>` and `<RequiredModule>.<member>` reference exists.
- **Start order:** MonsterCard and BossBar start after Hud/State/BoardRenderer, and their `start` is pcall-wrapped anyway.
- **Remotes:** no remote was added, so `SecurityService.start`'s validator assert is unaffected. `SecurityService.consume("LobbyJoinBox")` uses the existing `Remotes.RATE` entry.
- **Locale:** every literal key is defined in `en.luau` and there are no duplicate keys. Dynamic keys (`DIFF_*`, `HUD_*`, `TUTORIAL_n`, `MON_SPECIAL_*`, `CHIP_SHORT`) are all defined. `ELEMENT_NEUTRAL` is missing but has an explicit fallback.
- **Monster rigs:** all 20 monster shapes have a rig in `Looks.RIGS`.

---

## Major

### MJ-1: New test `HotPaths.spec` "Fire splash hits every monster near the target exactly once" will FAIL
`tests/specs/HotPaths.spec.luau:101-138`

**Problem.** With the formation used (`put(b, m, 9 + (i % 4), 8 + (i // 4) % 5, 10 + (i % 4), ...)`) and the Fire tower at (14,10), the front-most monster in range is #19 at (12.51, 12). That comes from 4-neighbour BFS from exit (11,20), with dist[(13,12)] = 10 and remaining = 10.49. Fire L1 range is 2.85, so monsters at y = 12 left of x ≈ 12 are out of range. No other monster lies within `splashRadius` 1.0 of #19:

- the nearest is #15 at (12.35, 11), d² = 1.0256;
- the next is #18 at (11.22, 12), d = 1.29.

So `splashed == 0` and `expect(splashed).toBeGreaterThan(1)` throws. I reproduced this with a Python port of the exact rules (cellsInRange with the +0.71 reach, nearest-centre bucketing, `remainingDistance`, lowest-id tie break): target #19, zero expected splash hits.

**Failure scenario.** The test place reports 1 failure (`TestsFailed = 1`) on the first run, and the owner cannot tell whether the F-M2 optimisation is broken. The game code is fine; the fixture is wrong.

**Fix.** Use a denser cluster close to the tower. My Python port gives target #23 at (12.67, 12) with 2 monsters inside the splash radius, so `> 1` holds. All are within the tower's cellsInRange buckets, and no grunt dies (11.8 / 3.2 damage vs 80 HP):
```lua
for i, m in list do
	put(b, m, 10 + (i % 3), 9 + (i // 3) % 4, 11 + (i % 3), 9 + (i // 3) % 4, ((i * 29) % 100) / 100)
end
```
Keep `b:place(14, 10, "Fire")`; no target cell is (14,10). Re-run the spec in Studio to confirm.

### MJ-2: The live (published) test server does not save anything unless Workspace attribute `DataEnv` is set by hand
`src/server/Services/ProfileService.luau:603-610`, `src/server/Services/Util.luau:26-42`, `default.project.json`

**Problem.** F-m19 changed behaviour: on a non-Studio server without a valid `DataEnv` attribute, ProfileService goes `memoryOnly` and the inbox is in-memory too. `default.project.json` sets no `$attributes` on Workspace. So a place built with `rojo build` and published (the documented private test under KASStudio) has no DataEnv unless someone adds it in Studio before every publish.

**Failure scenario.** In the private live test, stats, settings and match results never persist. Results recorded on the reserved match server go into that server's memory and are lost when the players teleport back. The only symptom is a warning in the server log. This does not affect Studio runs, where `isStudio` falls back to `"dev"`.

**Fix.** Pick one:
- Add the attribute to the test place's project file. A separate `test-place.project.json` is safest, so `"prod"` is never baked in by accident:
  ```json
  "Workspace": { "$properties": { ... }, "$attributes": { "DataEnv": { "String": "test" } } }
  ```
- Or make "set DataEnv=test" an explicit checklist step before every publish. `docs/SETUP.md:75` mentions it, but not in the publish steps of the owner's test plan.

---

## Minor

### MN-1: Picked-monster disc and bar are lost when the monster's render record is (re)created after the pick
`src/client/Controllers/BoardRenderer.luau:857-873` (`setPicked`) and `:574-590` (`onSnapshot` new record)

**Problem.** `pickedRec` is only resolved inside `setPicked` (on the `monsterPick` event). It does not resolve in these cases:
- BossBar picks a boss whose rig was not built yet (`NEW_RIGS_PER_SNAPSHOT` throttle or `MONSTER_CAP`).
- The board stops being "live" and later returns (all records released, then re-created).

In those cases `pickedRec` stays nil while the info card stays open.

**Failure scenario.** The card shows HP, but there is no blue ground disc or always-on bar on the monster.

**Fix.** In `onSnapshot`, after `b.active[id] = nr`, add:
```lua
local pick = ctx.State.pickedMonster
if pick and pick.slot == slot and pick.id == id then setPicked(pick) end
```
`setPicked` is declared further down, so forward-declare it (`local setPicked: (any) -> ()`) or move it above `onSnapshot`.

### MN-2 (unverified, low risk): welded monster rigs moved by `BulkMoveTo` on an anchored root
`src/client/Controllers/MonsterModels.luau:72-90`, `BoardRenderer.luau:681`

**Problem.** This relies on BulkMoveTo with `FireCFrameChanged` moving the whole assembly: an anchored root plus unanchored, massless pieces attached with WeldConstraint. To my knowledge this behaves like setting `.CFrame` on the assembly root, so the pieces follow. I could not verify it here.

**Failure scenario.** If the pieces did not follow, monsters would show only their root piece, and the rest would stay at the park position (y = -300).

**Fix.** Check in Studio. If it fails, set `MonsterModels.WELDED = false`; the renderer already supports per-piece entries (`h.extra` / `h.offsets`).

### MN-3: `Snapshot.encode` recomputes `MonsterStats.codeFor` for every monster on every packet
`src/shared/Net/Snapshot.luau:68`, `src/shared/Logic/MonsterStats.luau:111-133`

**Problem.** Each call:
- does type checks;
- does a hash lookup in the sent-wave cache;
- recomputes `Waves.hpMult(n)`, which includes a `^`, and multiplies again to verify.

The value is constant for a monster's lifetime.

**Failure scenario.** No functional failure. The worst case is about 300 monsters × 10 boards × 10 Hz, roughly 30k calls per second on the match server: small, but avoidable.

**Fix.** Cache the code on the monster, e.g. `m.hpCode = m.hpCode or MonsterStats.codeFor(m)` in `encode`, or compute it in `Board.spawn`/`spawnChildren` (`hpMult` and `wave` are known there). Keep it out of the deterministic logic if the Python port must mirror Board fields.

### MN-4: Camera framing mixes `GetGuiInset()` with `CoreUISafeInsets` ScreenGuis
`src/client/Controllers/CameraController.luau:146`

**Problem.** `framedFocus` converts the design-px HUD rect to viewport px by adding `GuiService:GetGuiInset()`. The HUD ScreenGuis use `ScreenInsets = CoreUISafeInsets`, whose origin can differ from `GetGuiInset()`, for example on phones with a notch or on the new top bar.

**Failure scenario.** The own board appears a few dozen pixels off-centre in the free area. This is cosmetic only.

**Fix.** Use the actual root frame's `AbsolutePosition` (or `gui.AbsolutePosition`) as the origin instead of `GetGuiInset()`.

### MN-5: Lobby pad: `CharacterAdded` hook only for players who join after `LobbyService.start`
`src/server/Services/LobbyService.luau:531-541`

**Problem.** `padBlock` is reset on respawn only through the `PlayerAdded` connection. A player already in the server when `start()` runs gets no hook. This is unlikely, because boot is synchronous, but possible in Studio Play Solo with slow DataStore warm-up.

**Failure scenario.** After a respawn, the previously blocked pad ignores that player until they walk onto another pad.

**Fix.** Wrap the `PlayerAdded` body in a function and also call it for `Players:GetPlayers()` at the end of `start()`. Guard it so `tryRejoin`/`sendState` only run once.

### MN-6: Phone layout of the in-match top bar is tight but fits (not a defect, recorded for the playtest)
`src/client/Controllers/Hud.luau:500-525`

**Problem.** On compact screens the chips take about 356 design px and the right buttons switch to icons (`useShort`). At 667×375 (design width 834) and 844×390 (design width 1055) it fits with margin. On PC with the chat fallback (430 px), the bar starts at x = 438 and switches to icon buttons below 1000 px of bar width.

**Failure scenario.** None found in the calculation. Recheck in the Studio device emulator because emoji glyph widths vary.

**Fix.** None needed. Verify visually.

---

## Checked and found OK (no action)

- **ProfileService F-m16/F-m17.**
  - `unsaved` bookkeeping is correct across yields: `included` is counted before the yield and only that many entries are removed on success.
  - On lost lock or a failed releasing save, the results are re-queued to the inbox; `inboxOutstanding` is incremented synchronously, so BindToClose waits for it.
  - Loading profiles at shutdown are released through `closing`; the wait is bounded by `deadline`.
  - The memory-only path clears `unsaved` synchronously.
- **MatchService F-M1/F-M3, results exactly once.**
  - No-shows get exactly one "aborted" record (`ctx.recorded`) and are never in `humanIds`, so `recordAborted` and `recordEndResults` cannot record them twice.
  - `onMatchEnded` records before messaging. It is guarded by `ctx.post` and safe to re-run from `tick`, `maybeClose`, abort and the close hook.
  - `maybeClose → onMatchEnded → maybeClose` terminates once `post` is set.
  - All `createMatch` callers tolerate the new `nil` return: rematch and `startInProcess` only pass present players; `startMatchServer` handles it.
- **Match.start opts.** `Match.start(opts)` and `isRankedLineup` are used correctly. The new Match.spec test is consistent: there is no event in the outbox before `matchStarted`.
- **LobbyService.** The single `tryJoin` path, the pad debounce or refused cooldown, the walk-off check and the shared rate budget (`consume` adds no abuse score) are all sound. `padUnder` geometry matches the WorldBuilder trigger (12×6×12, so the HRP lies within `half.Y + 4`).
- **Board F-M2 / F-m1.**
  - `forEachNear` with k = floor(r) + 1 covers every pair within r under nearest-centre bucketing.
  - The Air chain also scans monsters appended after bucketing.
  - The heal aura keeps the healer-major order, so results stay bit-identical.
  - The spawn-cap clamp is applied to both lanes.
- **Other new tests.** I checked these against the current Config and expect them to pass:
  - HotPaths heal, Air chain and cap tests.
  - MonsterStats.spec: wave/boss/sent codes reproduce `maxHp` exactly with the same operation order; the sent test runs at waveIndex 2 with 40/50 lives left; tank is purchasable.
  - Misc.spec Snapshot hpCode: grunt 80 × hpMult(4) = 160.64 ≠ 123, so code 0 as expected.
  - Existing specs use relative Config values; the income/damage changes do not break them.
- **Client Roblox API use.** ParticleEmitter (properties, two-key `NumberSequence.new`, `Clear()`, built-in particle textures), ForceField material, Highlight (one instance), BillboardGui sizes in studs plus px, WeldConstraint parent and anchoring order, and `Part.Shape = Wedge/CornerWedge` are all valid. `TextChatService.ChatWindowConfiguration` access is fully pcall-wrapped with a fallback. Park heights are above FallenPartsDestroyHeight for unanchored pieces.
- **Per-frame cost.** One BulkMoveTo with one entry per moving monster; settled rigs are skipped. Bobbing applies only to the two floating types in high quality. Status FX are pooled and capped at 40. Health bars are a fixed pool of 60. The HUD timer runs at 5 Hz. BossBar and MonsterCard refresh at snapshot rate with a linear scan. The new heal and chain closures allocate one closure per healer or Air shot per tick, which is acceptable.
