# Screenshot plan – Football Club Inc. 2.0.0 (DRAFT)

**Capture from:** the TF-A internal TestFlight build (then re-check against the RC build; re-shoot any frame whose screen changed).
**Reused:** `claude/next-gen-design:CLAUDE_REVIEW/next-gen/plan/06-aso-international.md` §5 (specs, visual direction, frame logic). Plan 06's frames for ageing, recruitment centre, rivals, cup and Club Book are **dropped** – those are Part B (2.1).

## 1. Required sizes

Source: Apple "Screenshot specifications" (`developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications`, fetched 2026-12-05).

| Slot in ASC | Pixel size (portrait) | Needed? | Capture device |
|---|---|---|---|
| **iPhone – Dynamic Island (medium)** ("6.3-inch" class) | **1206 × 2622** or 1179 × 2556 | **Required**: "At least one screenshot for iPhone with Dynamic Island (medium display)." | iPhone 16 / 16 Pro / 17 / 17 Pro (or simulator) |
| **iPhone – Dynamic Island (large)** ("6.9-inch") | **1320 × 2868** (or 1290 × 2796 / 1260 × 2736) | Recommended (largest showcase). If omitted, Apple requires the Face ID (large) slot instead. | iPhone 16/17 Pro Max (or simulator) |
| iPhone – Face ID (large) ("6.5-inch") | 1284 × 2778 or 1242 × 2688 | Only required if the Dynamic Island (large) slot is empty. Scaled from 6.9" otherwise. | – |
| Smaller iPhone slots | – | Scaled automatically | – |
| **iPad** | – | **Not required.** `app.json` → `ios.supportsTablet: false` (verified on `next-integration`) → iPhone-only app; iPad 13" screenshots are only required "if your app supports iPadOS". | – |
| App preview video | 886 × 1920 | Optional; not planned for 2.0.0 | – |

Rules: 1–10 per size, PNG/JPEG, **no alpha channel**, portrait (`orientation: portrait`). Recommended: produce 8 frames at 1320 × 2868 and 8 at 1206 × 2622 from the same captures (if the owner only has one device size, capture in the Xcode simulator for the other size; do not upscale).

## 2. Capture rules

1. **Real gameplay only** – no mock UI, no features that are not in the build (A-INV-06), no "coming soon".
2. **Hide sandbox/test wording.** TF-A is a sandbox build: the shop shows "Apple Sandbox", "Confirm test purchase" and the Sponsor card "Test ads only…"; Google test ads show "Test Ad". Do **not** use shop frames with those labels; frame 7 below crops to the pack list only, or skip it.
3. **No developer UI**: no `__DEV__` cards, no "Load test save" button in Settings (staging-a builds have it).
4. **Club identity:** a fictional club (e.g. "Harbourside FC", plan 06 §5.2). No real club names/crests, no personal names.
5. **Clean status bar:** 9:41, full battery, Wi-Fi (simulator: `xcrun simctl status_bar <device> override --time 9:41 --batteryState charged --batteryLevel 100`).
6. **Text overlay:** headline 2–5 words on the navy band above the screenshot (plan 06 §5.2: navy top bar, yellow accent, white bold headline). English, football spelling.
7. **Game states:** use the "Load test save" importer in the staging-a TF-A build (`CLAUDE_REVIEW/testflight/09-load-test-save.md`) with fixture saves at different progress stages; this avoids playing for days. Do not use the owner's personal save.
8. Prices: avoid showing them (they differ per storefront).

## 3. Shot list (8 frames, in upload order – first 3 matter most in search results)

| # | Headline (overlay) | Screen / state | Requirement to verify in build |
|---|---|---|---|
| 1 | **From one pitch to a packed stadium** | Club tab: stadium card at stage 4–5, HUD with cash and matchday pill | A-UX-35/40/41 (stages 1–5), new HUD (A-DS-01) |
| 2 | **Raise players from kids to seniors** | Squad tab: department accordion (Children → Senior) with a row expanded showing Train / Sell / Card | A-UX-02/03 |
| 3 | **Train, promote and sell in a tap** | Squad multi-select with the combined consequence line (Δcash, Δwage/min) and, ideally, the Undo bar after a sale | A-UX-20/24/30 (WP16) |
| 4 | **Climb 20 divisions** | League tab: senior table mid-season, promotion zone visible | A-NAV-02/03 (Matchday only, no Cup segment) |
| 5 | **Every youth team has its own league** | League/department view of a youth league table, labelled clearly as youth | A-FIX-02 labels ("Youth round x/10") |
| 6 | **One calendar for the whole club** | Club calendar showing season, next senior matchday and youth rounds | A-UX-50/51 |
| 7 | **Your history, trophy by trophy** | History tab: Trophy Room with a few titles + Club records | A-NAV-05/06 (only existing data; no Legends/Hall of Fame) |
| 8 | **Play at your own pace** | "Welcome back" / "Since you left" card: income, costs and recruits counted, with the line "No matches or seasons run offline" visible | A-UX-36/38; wording from `app/(tabs)/index.tsx:76-90` must survive the WP15 restyle |

Optional replacements: **Business tab** ("Run the business side": stadium/stalls/sponsors) instead of #6; **Shop pack list** with "≈ N min of income" (A-NAV-12) instead of #5 – only if the sandbox labels can be cropped out.

## 4. Deliverable checklist

- [ ] 8 × 1320 × 2868 PNG, no alpha
- [ ] 8 × 1206 × 2622 PNG, no alpha
- [ ] Frames re-checked against RC build (same layout, same texts)
- [ ] No "Test", "Sandbox", "Developer", "Load test save" visible anywhere
- [ ] Each IAP: one review screenshot (Shop screen; sandbox labels are acceptable here because only App Review sees it)
- [ ] Files stored outside the repo (or in a separate assets branch) – not committed with app code
