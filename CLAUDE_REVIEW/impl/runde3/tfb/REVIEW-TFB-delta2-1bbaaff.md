# TF-B delta review 2 — origin/claude/next-integration @ 1bbaaff

Scope: `git diff 79574c2 1bbaaff`, which covers N1, N2, c-new and visual N-2. 4f3ecb0..79574c2 has no changes under artifacts/, so it is docs only.
Worktree: /home/user/fci-final-rev3, now removed. Logs are in final-review/delta2/. No commits or pushes.

## Verdict: **GO with known issues** (no blocker, no major)

## Answers
1. **N1 and N2 are fixed, with no regressions found.**
   - **N1:** In the dock, `priceFirst()` lifts the price out of the subtitle. Btn renders the price first with `flexShrink:0` and no line limit. Only the rest (" · + Coaches · 10/10") is cut with "…". The probe (delta2/docksub2.log) covers 320/375/390/430 pt: at 1.0× and 1.3× the price always fits the sign column (worst case "$999.9Qa" = 77 pt vs a 127 pt column at 320 pt). "Free rescue" has no `$` and keeps the RC single line, but the words come first and are 90 pt at 1.3× in 127 pt, so they are not cut. The non-dock Btn path is unchanged.
   - **N2:** `goalKey` = goal id + full action JSON + cost, built from the live CTA, so the recruit price is the live one. `dockKey` = `room:<facility>:<price>` or `sign:<price>`.
     - Card: 4380 taps, 0 unguarded same-key changes. The 4f3ecb0 probe rerun gives 0, down from 260.
     - Dock: 5940 taps, 0 unguarded changes.
     - **Regression check (dead button):** over 12000 idle 1 s steps, the card key changed 20 times with an unchanged action and price (a goal id step). Never on two consecutive seconds, so the button cannot stay blocked. The dock key never churned.
     - Hooks: `makeRoom` is moved above `useRef` but is a pure function, and `if (!r) return null` comes after all hooks, so hook order is unchanged.
   - **c-new:** the League kicker inset is 58 when `ui.hudUnified` is ON and 156 when OFF. That is correct, because the ring is hidden only when the flag is ON.
   - **N-2:** "Open Stadium" appears only on the `onboarding.roadFirst` paths (roadSteps ON branch and GroundUpgrade). The OFF paths keep the RC text.
   - Everything is flag-gated: the dock path needs `DockLine` = unified, and the key changes only touch the roadFirst components. launch-flags-smoke passes.
2. **Owner rule: met on the card and the dock** (at ≤1.3×).
   - The price is visible before every direct purchase. "Free rescue" counts as the price for a free signing.
   - Every change of meaning, target or price resets the 1 s guard, so a single or double tap cannot buy an unseen target or price.
   - Make room still dispatches only `buy` of the capacity bottleneck. No removal path was added.
3. **>1.3× Dynamic Type: a device-only check, not a TF-B risk.**
   - Btn has no `maxFontSizeMultiplier`, which is the same as RC.
   - Up to 2× the price still fits at 320 pt. Only at the accessibility sizes (~3.1×) do K/M/Qa prices (152–184 pt) exceed the 127 pt column at 320–390 pt. "Free rescue" exceeds it from 2×, where it would get "…".
   - Because the price has `flexShrink:0` it would overflow rather than be cut. How that looks needs a device check at AX sizes.
   - iOS standard sizes top out at about 1.35×, which is covered. Before this fix the price was already cut at 1.0× on 320 pt.

## Known issues
- **minor/visual:** dock subtitle at AX Dynamic Type sizes (>2×): "Free rescue" may get "…" and long prices may overflow at ≥3×. Check on device, not a blocker.
- **info:** the goal card's guard resets once when the goal id moves on while the button is identical (20 of 12000 idle seconds). This is harmless.
- Earlier known issues are unchanged: L1 (HUD chips) and the shop/RC items from REVIEW-TFB-71ff7f0.md.

## Commands and results
- `node scripts/run-checks.mjs --skip-shop` → **90 passed, 0 failed, 1 skipped** (capture-office-baseline, by design), EXIT 0. typecheck, hud-unified, onboarding-road (built-in N2 probe: card 161→0, dock 377→0), launch-flags-smoke and all save checks pass. Log: delta2/run-checks-skip-shop.log
- `run-ts.mjs` with the TF-B flags:
  - delta2/guard-probe2.ts (card + dock + idle churn) → as in answer 1
  - delta/guard-probe.ts rerun → 0 unguarded, 0 higher price
  - delta2/docksub2.ts → price over the column at ≤1.3×: 0
- The shop checks with `--require-db` were not rerun, because the delta does not touch the shop, API or db. The last result at 4f3ecb0 was 28/28.
