# Final independent review: TF-B candidate `claude/next-integration` @ `71ff7f0`

Reviewer: independent final reviewer (Claude), 6.12.2026. Own worktree `/home/user/fci-final-rev` (detached at 71ff7f0, `pnpm install --frozen-lockfile --prefer-offline`, removed afterwards). Baselines: TF-A `77794eb` (build 8), round-3 base `86b2565`, RC 1.2.0 `390eac2` (not touched).
Status vocabulary: Implemented · Automatically tested · **Independently reviewed** (this document). Not tested on a physical iPhone. Not approved by the owner.

## Verdict: **GO with known issues**

I found no blocker for a TestFlight build. Engine, economy, prices, ad pacing, saves and purchase paths are unchanged by round 3. I verified this by diff and by a differential run: all 16 round-3 flags OFF vs the TF-B list vs the production list give byte-identical game and save hashes. The flag lists, the profiles and the test-save, support and signing guards are correct. Every suite I ran is green.

One owner rule is only half met (**M1**). The dock's "Make room" has the 1 s tap guard. The next-goal card does not. Its button turns in place from "Sign a player · $2.00" into "+ Coaches · $11.00" when the squad fills, and I reproduced this on 20 of 20 seeds. It only ever buys capacity, never sells, and the price is on the button. It is still an unguarded in-place switch, which the owner rule was written to prevent. The fix is about 5 lines, and I recommend doing it **before the TF-B build**. If the owner reads the rule as covering every "Make room" surface, M1 becomes a blocker.

---

## 1. Do the tracks work together after integration?

**Integration merges.** I inspected every integration merge and track sync merge with `git show --remerge-diff`.
- Conflicts were only in the four flag files (union, in integration order) plus two code resolutions:
  - `4425ae2` `app/(tabs)/index.tsx`: the B×D resolution keeps `{onboarded && !roadFirst && <FirstSteps/>}` and then `<StadiumGoalCard/>`. Correct.
  - `a8583bb` `components/ui.tsx`: the import union for A2 × B. Correct.
- `b706208` restores the `}),` that the `eac1c25` merge had dropped in `flagRegistry.ts`. `eac1c25` alone does not typecheck; head is fine.
- `596f773` stubs `SurfaceStatusBar` in the shop harness (`() => null`). It has no effect on the shop tree, because the real component only sets the status bar.

**Club screen** (`components/club/ClubScreenV2.tsx` and `app/(tabs)/index.tsx`):
- Order from the top:
  1. A1 unified HUD (identity, cash with net/min, full-width matchday strip, quick chips on Club only)
  2. B NextGoalCard
  3. stadium map card
  4. senior-progress card
  5. D StadiumGoalCard
  6. finances
  7. dock: B DockSignButton plus Upgrade
- Each piece is gated by its own flag. With `onboarding.roadFirst` OFF, the WP15 next-step card and the RC dock button come back unchanged.
- The matchday strip (B) uses A1's `bannerBottom()`, so it sits above the dock and the tab bar.
- Redundancy remains (C1): the same capacity purchase can appear up to three times at once (HUD chip, goal card, dock). The goal card's "Next: <stage>" and the stadium goal's "Next: <stand>" can also appear together late in the game.

**League/Squad.** The A2 simplified hero keeps E's season kicker through `useSeasonKicker` (A2 fix #3). The A1 HUD chips get A2's `chipTitleFit` inside A1's `QuickChips`. The hook order is unconditional, so it is safe.
- The League hero ring still duplicates the HUD matchday strip (C3).
- A 2-line quick chip at 1.3× is not in A1's height model (C2).

**Shop.** A1's `SurfaceStatusBar dimmedModal` sits inside `CashShop` modals. The C1 cards wrap the unchanged RC Review, Confirm and Restore elements, and shop messages are reachable in every harness scenario (`shop-cards` PASS).
- B prices do not touch the shop. B prices only engine actions (verified in §2).

**History.** C2 renders inside the History tab `Screen`, which has a navy HUD and light status-bar text. The `/history` stack route is only reachable with `nav.tabsV2` OFF and gets `lightHeader` (dark text) from A1 fix R3. That combination does not ship.

**Banner priority** (`context/GameContext.tsx:357-379`, `components/matchdayBanner.ts`):
- `selectBanner()` is the old inline code moved. `matchday-banner` checks it against a verbatim copy.
- With `ui.matchdayBanner` ON:
  - a season banner showing for less than 7 s is never replaced by a result (the result is dropped);
  - a result is replaced by anything newer;
  - one banner at a time, in the same bottom slot;
  - the strip ignores taps (`pointerEvents="none"`).
- Toasts sit above the banner (`toastBottom`, unchanged). `InterstitialPacer` still waits while `banner` is set.
- Side effect (m1): when a result is dropped, the banner state ends with the season timer instead of 4.8 s after the result. In that rare case the next interstitial can come up to about 4.8 s earlier than in RC.

**Edits in other tracks' files.** All are minimal and flag-gated:
- A1 added one `SurfaceStatusBar` line to the B, C1 and D modals.
- B added 5 gated lines to `ui.tsx` `MatchBanner` and changed the dock and goal slot in `ClubScreenV2`/`index.tsx`.
- D added one import and one `<StadiumGoalCard/>` each in `index.tsx` and `ClubScreenV2`.
- C1 added the `beforeDanger` prop to `more.tsx` (undefined renders nothing).
- A2 added `chipTitleFit` to A1's `QuickChips` and the `slot` prop to `RoleChip` (the `useFeatureFlag` hook runs before the early return).
- E's `useSeasonKicker` is in A2's `league.tsx` and `DepartmentLeague.tsx`. The hook sits before `if (!v) return null`.

**Flag combinations that never occurred in a single track's tests.** Every round-3 check asserts that `EXPO_PUBLIC_FCI_FLAGS` is unset and toggles only its own flags, so no automated check plays or renders the full shipped set together (m2). I closed the engine and save part myself:
- Script `r3-diff.ts`: 3 new clubs × 3 h at 7 s steps with a deterministic policy, plus all 29 historic saves (1.0.0 to 1.0.1) through the real `loadSave`, each played 30 min, with save → load round trips during play.
- On every 25th step, every round-3 view model is called on a deep-frozen copy: `stadiumGoal`, `nextGoal`, `makeRoom`/`makeRoomAction`, `selectBanner`, `ageProfile`, `departmentLeague` ×4, `trophyCabinet(extended)`, `div1View`, `trophyRoomV2`, `hubSeasonLabels`.
- Results, per flag set:

| Flag set | Hashes (game / saved / +10 min) | View calls | Errors or mutations | Make room ≠ buy |
|---|---|---|---|---|
| R3-OFF (TF-B list minus the 16 round-3 flags, 20 flags) | identical to TF-B and production | 5050 | 0 | 0 |
| TF-B `tf-a` list (36 flags) | identical | 5050 | 0 | 0 |
| `production` list (37 flags) | identical | 5050 | 0 | 0 |

- No flags at all gives different hashes, as expected: the pre-round-3 flags `save.partASections` and `fix.*` change the save and engine on purpose.
- The UI under the full combination has only been seen in per-track web exports. It still needs the iPhone pass in `32-tf-b-iphone-test.md`.

## 2. Independent review of every post-review fix

| Track | Delta reviewed | Finding |
|---|---|---|
| E | `ad1108d` (flag-consumers: live call, reachable from `app/`, self-tests for mutations A–D), `52f1f7a` (short "Y13" kicker when the full one needs a 3rd line; VoiceOver always reads the full form; OFF/no-youth-label path gives the identical string) | OK. `flag-consumers` PASS, `calendar-youth-label` PASS |
| D | `57be6eb`, `810cf73` | OK, details below |
| C1 | `5d6f50c`, `a8e0e59`, `cc14787`, `0bd115d` | OK, details below |
| C2 | `06fc22d`, plus `93eb32f` (metadata to R3-*, `badges.extended` requires `history.hub`) | OK, details below |
| A1 | `cd4d2db` | OK, details below |
| B | `e20a82e`, `fafe3c0` | Dock OK. **Goal card not guarded (M1)**. Details below |
| A2 | `6484b34`, `e88e967`, `e2057ad`, `ad4cfc4`, `efb3077`, `70b6fc2`, `2ec9780` (post-review, new) | OK, details below |
| Coordinator | flag-file unions, R3-* metadata, `596f773` harness stub, `b706208` `}),` | OK. `contracts-flags`, `tfa-profile`, `production-profile` PASS; lists = `launchFlags(profile)` |

**D (`57be6eb`, `810cf73`):**
- Payback per matchday = Δtickets (incl. VIP) − Δcleaning + Σ min(stock, expectedDemand) × (sell − buy) + any running-cost change × match interval. These are the engine's own functions, on a copy, mirroring `playMatchday` (`engine.ts:509ff`: tickets + food + shop + tv − cleaning; TV does not depend on the crowd).
- Net ≤ 0 gives an honest reason ("Won't pay off until you add stewards" / "No extra matchday income").
- Rounding has no false precision: under 5 min, 5-min steps, whole hours, 5-h steps, more than 100 h.
- "12+" is shown at the report cap. No stale sold-out line right after a purchase.
- My probe (`payback-sat.ts`, 6 policy runs + 3 × 120 autopilot seasons, 60 states with a payback number): the next stand never pushes satisfaction below 0.85 or 0.6. So the omitted satisfaction effects are theoretical (C4).
- Grounds R2–R4 are geometry and `useMemo` only.

**C1 (`5d6f50c`, `a8e0e59`, `cc14787`, `0bd115d`):**
- `CashShop.tsx` is unchanged after the review. Only `ShopCards.tsx` changed (two-row layout, one VoiceOver label with price, badge hidden from VoiceOver).
- `wp06-hooks` still forbids `est.(cashAmount|rewardMinutes|referenceRate)`.
- The shop-cards check gained App Store live/read-only scenarios, the real DKK ladder 9/19/39/79/179 (no badge) and text reachability.
- Best value comes from `calculateCashShopReward` ÷ the displayed store price, one currency, ≥ 5 % lead.
- Support mail is `mailto:kontakt@as-studio.dk?subject=Football%20Club%20Inc.%20%E2%80%93%20Support&body=App%20version%202.0.0%20(9)`: subject plus one editable version line, nothing else (`supportContact.js:39-42`, `components/appVersion.ts:24-27`).

**C2 (`06fc22d`, `93eb32f`):** the "since Season X" qualifiers (S1/N1) and `recordItemsBesideDiv1` (S2) are correct. S3 wrapping and the N4 tier-dot contrast are display only.

**A1 (`cd4d2db`):** the RC `Hud` is locked to `<QuickChips/>` (R1). `/history` and `+not-found` get `lightHeader` (R3). The indent fix is R2.

**B (`e20a82e`, `fafe3c0`):**
- `makeRoomAction` is always `{type:'buy', key: capacity facility}`. My run found 0 non-buy actions in 5050 calls × 4 flag sets.
- There is no `sell`/`release`/`downsize` in the round-3 diff.
- Dock guard (`FirstSteps.tsx:151-167`): `useRef({mode, at:-Infinity})`, reset on the sign ↔ room change, and `dockTapAllowed` ignores taps for 1000 ms. Correct for the dock.
- **The goal card has no guard (M1).**
- Prices:
  - goal card labels carry the price: "Train · $x", "+ Coaches · $x", "Open X · $x", "Build stadium · $x", "Promote n · Free";
  - signing is priced live through `recruitPrice`, so it reads "Sign a player · Free rescue" in debt;
  - `cashLock(0)` returns null, so free actions never show a cash lock;
  - the dock shows "Free rescue · n/cap";
  - HUD chips show their prices.
- `actionBlock` runs `act()` on a cash-maxed copy. It is pure: 0 mutations on frozen state.

**A2 (post-review commits):**
- OFF paths are unchanged. `RoleChip` calls `useFeatureFlag` before its early return, and OFF renders "Dev" exactly as RC.
- `teamShortTitle(t.slot)` gives a unique "Youth A/D" stack title with `ui.nameFit` only.
- `league-squad-r3` now asserts every flag selection, `a11yLabels` and `${q.label}`, so M1, M4 and M7 from the A2 review are caught.

## 3. Saves, economy and purchases are unchanged

**Diffs.**
- `git diff 86b2565 71ff7f0` touches none of the following: `game/engine.ts`, `game/config.ts`, `game/save*`, `game/league/*` except `views.ts`, `gameStore.ts`, `adPolicy.ts`, `InterstitialPacer*`, `ads*`, `adState.ts`, `shopApi.ts`, `ShopSync.tsx`, `revenueCatProducts.ts`, `artifacts/api-server`, `lib/*`, `app.json`, `package.json`, `pnpm-lock.yaml`, `testSaveBuildPolicy.js`, `scripts/check-*.mjs`.
- The `views.ts` changes are display only: the youth label and longer badge ladders. Nothing is stored or paid.
- Compared with TF-A `77794eb`, the only engine-adjacent change is the pre-round-3 cal-next fix (`fe9c04e`: `engine.ts:699`, `league/hook.ts`, `league/migrate.ts`), already reviewed in `REVIEW-fix-cal-next-*`. No save code differs between TF-A and TF-B.

**Save fields.**
- There are no new or renamed save fields. Fold state lives in module memory (`youthSummary.ts`, `AgeProfileCard.tsx`), and banner `at` is React state only.
- The differential above shows identical saved strings with round-3 flags ON and OFF.

**RC 1.2.0 saves:**
- `save-roundtrip` (12 passed; 1 PENDING A-SAV-22 awaiting a frozen TF1 oracle, not counted)
- `save-migration` (21)
- `save-compat`, `save-exportimport` (8), `save-budget` (5)
- `rc120-oracle`
- `calendar-youth-label` (loads every RC 1.2.0 Build A save)

All PASS.

**TF-A saves** (`tfa-saves.ts`, own test, TF-A sources taken by `git archive 77794eb`):
- TF-A `newClub` with the framework ON, played 0.5, 2, 6 and 12 h, then saved.
- TF-B `loadSave` left all 4 saves byte-for-byte unchanged on load. Each was then played 1 h and saved, and the reload was identical.
- All 4 TF-B-written saves also load unchanged in TF-A (rollback works). The top-level keys are the same.

**Purchase and restore paths.**
- `CashShop.tsx` purchase, restore, review and confirm handlers are the same elements in ON and OFF (C1 review). No change after the review.
- `shop-integration` against a throwaway local Postgres 16: 28/28.
- `shopCredit`, `shopSession`, `shopSync`, `shop-income`, `shop-error-text` and `shop-cards`: PASS.

**Flag OFF = RC.** The per-track OFF parity checks pass at head:
- `shop-cards` (byte-identical RC fixture)
- `hud-unified`/`club-dock` (`rcBottomSpace`)
- `onboarding-road` (`clubSteps` parity)
- `matchday-banner` (verbatim copy)
- `grounds-layout` (RC geometry scan)
- `league-squad-r3` (flag selection per branch)
- `calendar-youth-label`

## 4. Production and test are separated

**Profiles** (`eas.json`; `app.config.js` evaluated offline with each profile's env, `appconfig-probe.log`):

| | tf-a (TF-B) | production |
|---|---|---|
| Version / build | 2.0.0 / 9 | 2.0.0 / 10 |
| API domain | `fci-staging.replit.app` | `club-empire.replit.app` |
| Test-save import | `true` | unset |
| Live ads | unset (test ads) | `true` |
| Apple sandbox | true | true |
| RevenueCat key | same `appl_` key | same `appl_` key |
| Flags | `launchFlags('tf-a')`, 36: no `settings.privacyPolicy` | `launchFlags('production')`, 37 |

- Bundle ID is `dk.asstudio.footballclubinc` and the display name is "FC Inc." in both.
- Apple sandbox is `true` in production by design, so App Review can buy. Real purchases are gated server-side by five locks (production-profile review).
- Guard checks, all as intended:
  - production + test-save gives REFUSED (test-save guard);
  - tf-a with the production domain gives REFUSED (test-save guard);
  - an unknown flag gives REFUSED (feature-flag guard);
  - production + `settings.support` needs the approved, verified address (guard in `supportContact.js`, checked by `support-version`).

**Test-only UI.**
- `TestSaveEntry` requires three things: the flag, the guard result `passed` from metro, and a non-production host. Otherwise it is constant-folded out.
- The developer section is `__DEV__` only, as is the CashShop test key.
- Round 3 adds no debug or QA UI. I grepped the round-3 diff for `__DEV__`, debug, `console`, staging hosts and RevenueCat: nothing new.

**Guard checks.** `check-test-save-build` (test-save-build-guard), `check-no-signing-secrets` (signing-secrets-guard), `contracts-flags`, `tfa-profile` and `production-profile` all PASS.

**Real money and production data.**
- The TF-B binary talks only to the staging API.
- TestFlight StoreKit is always sandbox.
- Live ads need `EXPO_PUBLIC_ADMOB_LIVE_ADS` plus the StoreKit production environment.
- Not verifiable offline: RevenueCat dashboard webhook routing and the staging server config (pre-existing, unchanged by round 3).

## 5. Remaining defects by severity

| # | Severity | File:line | Failure scenario | Suggested fix |
|---|---|---|---|---|
| M1 | **Major** (owner rule; recommend before the TF-B build; a blocker if the owner applies the rule to every "Make room" surface) | `components/FirstSteps.tsx:111-141` (NextGoalCard, `run` at :121, button at :139); goals at `components/onboardingGoal.ts:200-202, 223-225` | Squad 9/10. The player double-taps "Sign a player · $2.00" on the goal card. The first tap fills the squad, the same button re-renders as "+ Coaches · $11.00" (goal `make-room`), and the second tap buys a coach and adds a wage without the player seeing it. Reproduced on 20/20 seeds (`goal-switch.log`). It never sells and the price is on the label, but the 1 s guard exists only on the dock | In NextGoalCard keep `useRef({k: goal.id + ':' + cta.action.type, at})`. Reset `at` when it changes and wrap `run` in `dockTapAllowed(at, Date.now())`, at least when the new CTA is a `buy`. Add an `onboarding-road` assertion (source scan or pure helper) |
| m1 | Minor | `context/GameContext.tsx:369` | `ui.matchdayBanner` ON: a result within 7 s of a season banner is dropped and the banner timer is not extended. The interstitial can then appear up to about 4.8 s earlier than RC (documented B R4, but still an ad-timing deviation) | When dropping, keep the state and set the timer to max(current end, now + `spec.durationMs`) without `setBanner` or haptic |
| m2 | Minor | all round-3 checks (`assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS)`) | No automated check renders or plays the full shipped list. A cross-track regression in a combination (for example HUD unified + roadFirst + stadiumGoal + nameFit on Club at 320 pt) would go unnoticed until device test | Add a smoke check with `launchFlags('tf-a')` and `('production')` (engine differential like `r3-diff.ts` plus a web-export render of the 5 tabs), and run the `32-tf-b-iphone-test.md` pass |
| m3 | Minor (docs) | `CLAUDE_REVIEW/impl/runde3/status.md`, `flag-effekt.md` | They still say A2 is not integrated and the F1 owner rules are not re-reviewed, so the owner would read a stale status | Update after this review (A2 merged at `71ff7f0`; owner rules reviewed here, M1 open) |
| C1 | Cosmetic/later | `components/club/ClubScreenV2.tsx:87, 116, 172` | The same capacity purchase appears up to 3× (HUD chip, goal card, dock), and late game shows two "Next: …" goals (stage goal and stadium goal) | Owner decision. For example, hide the goal card's stage goal when `club.stadiumGoal` is ON |
| C2 | Cosmetic/later | `components/ui.tsx:265` / `components/hudShell.ts:70` | With `ui.nameFit` at 1.3× a quick chip wraps to 2 lines (about 56 pt). The HUD model assumes 44 pt (A2 nit #2, not fixed) | Update `HUD_V.quick` or document it |
| C3 | Cosmetic/later | `app/(tabs)/league.tsx:47-48` (MatchdayRing) | With `ui.hudUnified` the League hero ring duplicates the HUD matchday strip | Drop the ring when unified |
| C4 | Cosmetic/later | `components/club/StadiumGoalCard.tsx:72` | The footnote only says that fan growth is not counted. Satisfaction loss from more fans is not counted either (0 of 60 long-run states crossed a threshold) | Say "fan changes from satisfaction are not counted" |
| C5 | Later (device) | – | Not verified anywhere: iOS 26 native tab-bar clearance (A1 R4), strip left edge (B R5), shop cards at 320 pt × 1.3 (C1 R1), VoiceOver and Dynamic Type across round 3 | TF-B iPhone checklist |

No blockers.

## Commands and results (all run by me at 71ff7f0; logs in this folder)

| Command | Result | Log |
|---|---|---|
| `pnpm install --frozen-lockfile --prefer-offline` | OK | `install.log` |
| `node scripts/run-checks.mjs --skip-shop` | **89 passed, 0 failed, 1 skipped** (`capture-office-baseline`, by design); 1 PENDING (save-roundtrip A-SAV-22, awaits TF1, not counted); EXIT 0; 5 min 58 s | `run-checks-skip-shop.log` |
| Throwaway Postgres 16 (own cluster on 127.0.0.1:55493, db `heliumdb`, schema via `lib/db` `drizzle-kit push`), then `node scripts/run-checks.mjs --only=shop --require-db` | **1 passed** (`shop-integration` 28/28), EXIT 0 | `db-push.log`, `run-checks-shop-require-db.log` |
| `node scripts/run-checks.mjs --require-db` (full, with shop) | **90 passed, 0 failed, 1 skipped**, same PENDING, EXIT 0 | `run-checks-full-require-db.log` |
| `node scripts/qa/run-ts.mjs . r3-diff.ts 3` × {R3-OFF, TF-B, production, none} | R3-OFF = TF-B = production (32/32 hashes); 0 view errors or mutations; Make room always `buy` | `diff-*.log`, `h-*.txt` |
| `run-ts.mjs . tfa-saves.ts` (TF-A 77794eb vs TF-B) | 4/4 load unchanged, reload, rollback and parity; fails=0 | `tfa-saves.log` |
| `run-ts.mjs . goal-switch.ts` | 20/20 seeds: the goal-card CTA switches in place to "+ Coaches · $11.00" (M1) | `goal-switch.log` |
| `run-ts.mjs . payback-sat.ts` | 60 payback states; 0 satisfaction threshold crossings | `payback-sat.log` |
| `node appconfig-probe.cjs` (`app.config.js` per profile + 3 mutations) | tf-a 2.0.0/9, production 2.0.0/10; 3/3 mutations refused | `appconfig-probe.log` |

Not run by me: the T2 fuzz and long regression (separate QA agent), EAS/Expo builds, any network call to staging or production, any device test. The Postgres cluster was stopped and deleted.
