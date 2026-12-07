# Delta review: TF-B fixes, `71ff7f0..4f3ecb0` (`claude/next-integration` @ `4f3ecb0`)

Independent final reviewer, 7.12.2026. Own worktree `/home/user/fci-final-rev2` (detached 4f3ecb0, `pnpm install --frozen-lockfile --prefer-offline`; removed afterwards). Logs: `final-review/delta/`.
Status: Implemented · Automatically tested · **Independently reviewed**. Not tested on a physical iPhone. Not approved by the owner.

## Verdict: **GO with known issues**

There is no blocker. M1 (goal-card tap guard), m1 (ad timing), m2 (launch smoke check), C2 and C3 are fixed correctly. I-1, I-2, I-4, I-6, I-7 and I-8 are fine. The engine and saves are still unaffected by round 3: my own differential is identical again, and the new `launch-flags-smoke` check passes.

Two new defects remain. Both are cheap to fix, and I recommend fixing both before the TF-B build:
- **N1 (major, owner rule "price visible"):** the I-3 one-line dock subtitles can cut off the "Make room" price on 320 pt screens.
- **N2 (minor):** the goal-card guard key ignores the action target, so a "Make room" button that switches to a different facility at a higher price is not guarded.

## Merges
`git show --remerge-diff` on 2736437, e87b750, 4e38b61, 3a5cf40 and 4f3ecb0 is empty: every merge is clean, with no hidden resolution. The non-merge commits are 0fd0ee8, e43c2a8, 7d4e6fb, fc51410, bef1f8b and fc4cae2. Code changes are limited to UI and view files plus checks, and no engine, save, shop, ads or profile file changed.

## 1. Fixes, one by one

| Item | Change | Verdict |
|---|---|---|
| **M1** | `FirstSteps.tsx` NextGoalCard: `seen = guardSeen(prev, goalKey(goal), now)`; `run` returns early unless `dockTapAllowed`. The first render is not armed (`-Infinity`). The dock was refactored to the same `guardSeen` helper with identical semantics. `goalKey = goal.id:actionType` | **Correct** for the reported case. "Sign a player · $2.00" → "+ Coaches · $11.00" now changes the key (`grow-sign:recruit` → `make-room:buy`), so a tap within 1 s is ignored. Hooks are unconditional, and the `onboarding-road` check covers the guard. **Gap: N2** |
| **m1** | `matchdayBanner.ts` `bannerUpdate()`. In `GameContext.tsx:369ff` the timer always restarts at now + `durationMs`; only `setBanner` and the haptic sit inside `if (u.show)` | **Correct.** See §3 |
| **m2** | New `game/launch-flags-smoke.check.ts`. It runs as child processes for the flag sets off / r3off / tf-a / production, with lists taken from `flagBuildPolicy`. Requires identical r3off = tf-a = production hashes over new clubs, RC 1.2.0 Build A saves, an RC-engine save, TF-A-shaped saves and the 1.0.x saves, and a view smoke on frozen states | **Correct and adequate.** Using r3off as the baseline is the right choice: all-OFF differs by design (`save.partASections`, `fix.*`), and off is still required to play, save and reload. No 5-tab render (stated honestly in the check); UI combinations still need the device test. PASS (44 s) |
| **C2** | `hudShell.quickRowHeight()`, `hudSlots(..., quickHeight)` | OK. Model and check only |
| **C3** | `league.tsx` `MatchdayRing` returns null with `ui.hudUnified` | OK. Hooks run before the return. Cosmetic: the kicker inset 156 still counts the 84 pt ring, but this only matters before the first `onLayout` (one frame), because the measured width is used afterwards |
| **I-1** | `headerFit` `shortKicker` (unified only): "DIV n" instead of a cut team name | OK. OFF path unchanged |
| **I-2** | `pickSeasonKicker` fallbacks: full → short → shorter prefixes → without the round. VoiceOver always reads the full label. Without a short form the text is exactly as before | OK |
| **I-3** | (a) Club quick-chip row hidden when window height < 600 pt. (b) Dock `Btn` subtitles `numberOfLines={1}` with `ui.hudUnified` | (a) OK: the actions stay reachable in the goal card, the dock, Squad and Business. (b) **Regression: N1** |
| **I-4** | Width < 360 pt: at most 2 chips in a fixed flex row | OK. The chips are RC suggestions sliced to 2, each with its price line; the title may get an ellipsis, but VoiceOver keeps the full label |
| **I-6** | `goalStageHint`: with `club.stadiumGoal` ON the next-goal card never shows a stadium stage | OK. Also "Open Stadium" capitalisation |
| **I-7** | Trophy Room stats wrap instead of shrinking | OK |
| **I-8** | History `Screen key={jump}`: the Div 1 link remounts the screen at offset 0 | OK. The remount only resets scroll and local state of History, and the section is set before the remount |

**N1 measurement (`delta/docksub.log`).** I used the repo's Inter Bold advance estimate, which is slightly wider than the Medium font actually used. Sign column = (W − 38) × 1.3/2.3 − 32 = 127 pt at 320 pt (158 at 375, 167 at 390). Subtitle at 12 pt:

| Subtitle | Width at 1.0× | Width at 1.3× | Price visible at 320 pt? |
|---|---|---|---|
| "+ Coaches $11.00 · 10/10" | 153 pt | 199 pt | 1.0×: "+ Coaches $11.00 · 1…" (just). 1.3×: about "+ Coaches $11.…", price cut |
| "+ Clubhouse $12.34M · 250/250" (late game) | about 205 pt | – | Price cut even at 1.0× |

At 375 and 390 pt the price survives at 1.0× but is cut at 1.3× for long late-game values. `Btn` text has no `maxFontSizeMultiplier`, so Dynamic Type can go beyond 1.3×.

On 320×568 (iPhone SE 1st gen) I-3 also removes the HUD chip row. After the road is done, the goal card no longer shows "Make room", so the dock is then the only place with that purchase, and its price can be cut off. Before I-3 the subtitle wrapped to 2 lines and the price was always visible.

## 2. Owner rule: Make room and price before action, on every button that changes in place

| Button | Changes in place? | Guard | Price visible | Assessment |
|---|---|---|---|---|
| Dock Sign ↔ Make room | yes | 1 s (mode key) | in the subtitle, **can be cut (N1)** | N1 |
| Goal card, action type change (sign → buy, train → promote …) | yes | 1 s (M1 fix) | in the label (wraps) | met |
| Goal card, same type, different target | yes | **none (N2)** | in the label | N2 |
| HUD quick chips (RC 1.2.0) | yes: the list re-orders and is sliced to 2 at < 360 pt | none | own price line on every chip | acceptable, see below |

**N2 detail (`delta/guard-probe.log`).** Over 20 seeds there were 4,540 goal-card actions:
- 2,020 changed the key and are guarded.
- 260 changed the target with the same key, all of them `buy` → a different facility; 120 of those went to a higher price. Examples: "+ Kit · $5.00" → "+ Lockers · $10.00" (`make-room:buy`), and "Lockers · $14.00" → "Pitch · $34.00" (`dept-facility:buy`).

These purchases only add capacity or facilities, never remove a player, and the price is on the label. Still, a fast double tap buys a second, more expensive facility the player has not looked at.
- **Fix (one line):** make `goalKey` include the target, e.g. `${id}:${JSON.stringify(cta.action)}`, or the key for `buy` plus the ids for `upgrade`.

**HUD chips: acceptable for TF-B, no guard required.**
- This is RC 1.2.0 behaviour, identical with the flags OFF.
- `suggestions()` only emits buy, claim, promote, recruit, unlock and upgrade, so a chip can never sell, release or downsize.
- Every chip shows its own price and is a separate, visually distinct element. The owner rule concerns B's new "Make room".
- If the owner wants one rule everywhere, the same `guardSeen` per chip id is a small later change (listed as L1).

## 3. Ad gate timing with `ui.matchdayBanner` ON
**Identical to RC.** `InterstitialPacer` polls once a second and only reads `bannerVisible = !!banner`.

| | Banner state |
|---|---|
| RC / flag OFF | A result at t sets the banner and the timer, so the banner is non-null until t + `durationMs` |
| ON, result dropped behind a season banner | The season banner stays set (non-null), and the timer still restarts at t + `durationMs`, so the banner is non-null until the same instant |
| ON, otherwise | Same as OFF |

The season banner may therefore leave the screen earlier than its own 7 s. That matches RC, where the result replaced it at t. Haptics and timer values are unchanged. `matchday-banner` checks the on/off timeline equality (section 3b) and the code layout (the timer restart sits outside the show branch).

## 4. Still a blocker for TF-B?
No. N1 is major because it breaks the owner's "price visible" rule on small screens with large text. It never causes a wrong purchase: the action is the same as before, and VoiceOver reads the full subtitle. Both N1 and N2 are a few lines each.

## Remaining defects by severity

| # | Severity | File:line | Scenario | Fix |
|---|---|---|---|---|
| N1 | **Major** (fix before production; recommended before TF-B) | `components/ui.tsx` `Btn` subtitle `numberOfLines={dockLine ? 1 : undefined}` (DockLine at about :490 and :616); text from `FirstSteps.tsx` DockSignButton | 320 pt screen with Dynamic Type 1.3×, or a late game with long facility names: the dock shows "Make room / + Coaches $11.…", so the price is not visible before the purchase. On 320×568 the HUD chips are hidden as well | Put the price first ("$11.00 · + Coaches · 10/10"). Or allow 2 lines when the subtitle contains a price, or `adjustsFontSizeToFit` with `minimumFontScale` ≥ 12 pt. Add a width check at 320 pt and 1.3× |
| N2 | Minor (cheap; recommended before TF-B) | `components/onboardingGoal.ts` `goalKey` | A double tap on "+ Kit · $5.00" also buys "+ Lockers · $10.00" (260 unguarded target changes across 20 seeds) | Include the action target in `goalKey` |
| C1 | Cosmetic (deferred to the iPhone test) | `ClubScreenV2.tsx` | Duplicate capacity actions on Club. I-6 removed the duplicate stadium hint | Owner decision |
| C4 | Cosmetic (deferred) | `StadiumGoalCard.tsx:72` | Footnote wording on satisfaction | Reword |
| C5 | Later (device) | – | Device-only checks: iOS 26 tab bar, strip edge, 320 pt layouts, VoiceOver, Dynamic Type | TF-B checklist |
| L1 | Later (owner choice) | `ui.tsx` `QuickChips` | HUD chips re-order in place without a guard (RC 1.2.0 behaviour; buy-type actions only, priced) | Optional `guardSeen` per chip |
| c-new | Cosmetic | `app/(tabs)/league.tsx:100` | The kicker's initial inset of 156 pt still counts the ring hidden by C3 (first frame only) | Use 58 when unified |

## Commands and results (run by me at 4f3ecb0)

| Command | Result | Log |
|---|---|---|
| `pnpm install --frozen-lockfile --prefer-offline` | OK | `delta/install.log` |
| `node scripts/run-checks.mjs --skip-shop` | **90 passed, 0 failed, 1 skipped** (`capture-office-baseline`, by design); 1 PENDING (A-SAV-22, awaits TF1, not counted); EXIT 0. New `launch-flags-smoke` PASS; `matchday-banner`, `onboarding-road`, `hud-unified`, `calendar-youth-label`, `history-r3` PASS | `delta/run-checks-skip-shop.log` |
| Throwaway Postgres 16 (127.0.0.1:55493, `heliumdb`, `drizzle-kit push`), then `DATABASE_URL=… node scripts/run-checks.mjs --require-db` (full suite with shop) | **91 passed, 0 failed, 1 skipped**, same PENDING; `shop-integration` 28/28; `api-security` 7/7; EXIT 0. Cluster stopped and deleted | `delta/db-push.log`, `delta/run-checks-full-require-db.log` |
| `run-ts.mjs . r3-diff.ts 1` with R3-OFF vs the TF-B list | game, saved and played-on hashes IDENTICAL; 3,820 view calls, 0 errors or mutations; Make room always `buy` | `delta/diff-*.log` |
| `run-ts.mjs . guard-probe.ts` | 4,540 goal actions; 2,020 key changes (guarded); 260 same-key target changes (N2) | `delta/guard-probe.log` |
| `run-ts.mjs . docksub.ts` | dock subtitle widths at 320/375/390 pt × 1.0/1.3/1.5/2.0 (N1) | `delta/docksub.log` |

Not run: T2 fuzz, builds, any network call, any device test. No commits or pushes; no other worktree touched.
