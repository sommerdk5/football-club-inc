# Football Club Inc: gameplay and iOS preparation

## Approved gameplay rules
- Automatic teams are free, with no separate team price or balance check.
- Shared coaches (five players each), balls, kit, pitch, changing rooms and clubhouse constrain the whole club once, not once per department.
- Children / Youth / Talent / Academy team sizes: 10 / 15 / 15 / 20, with no department team-count ceiling. Senior: one team, at most 25.
- Owner-approved league entry: Senior open, at least 11 seniors, and sufficient shared resources for the whole club.
- Only seniors play league football. New clubs start in Division 20; the five-minute timer stays locked until eligible. Losing eligibility resets the timer without deleting results. Returning to eligibility starts a fresh countdown, with no catch-up matches.
- Development departments generate fees and develop players, but no new match reports, youth gates or league prizes.
- Existing player levels, cash, resources, receipt history, purchased empty teams and historical league records are retained. Existing custom training thresholds are retained.

## Implemented and verified locally
- Capacity, team formation, tied bottlenecks, direct upgrades, senior-only simulation and league gating are implemented.
- The actual mobile app has updated grounds, a compact HUD, larger actions, senior progression guidance and UI-thread scene motion that pauses for reduced motion/background/unfocused screens.
- New-game promotion thresholds are 3 / 6 / 10 / 15. Training costs grow from each department's entry level instead of compounding all earlier stages. Department unlock price growth is 2.2 instead of 4; normal resource prices and operating costs remain.
- Deterministic goal-led manager simulation across seeds 0–2: first Youth at **10 active minutes**, first Senior at **47**, 11 seniors at **158**, and actual league eligibility at **162**, after paying for the Senior stadium. A full XI alone is not the entire registration requirement.
- Assumptions: start with the normal five players and $25; call the existing manager autopilot once per active minute (up to 40 normal paid actions), then advance 60 seconds. No purchased cash, ads, developer money, altered settings or offline income. The manager promotes eligible players, expands shared facilities, unlocks departments and pays for the stadium. Times depend on this strategy; they are not forced timers or measured human play times.
- Competitiveness benchmark: an eligible Division-20 club whose best-11 Senior strength is at least the current opponents' mean strength. This is first reached at **162 active minutes** for all three seeds. At that point the trained squad's strength is **11.64**, versus mean opponent strength **1.19–1.22**, so this manager already exceeds the benchmark while completing registration. This does not promise a win or promotion, and it does not mean a newly promoted level-15 squad is equally strong. No additional economy/balance changes were needed for this verification.
- A 100-season run completed. Six 30-season manager runs reached Division 1 in seasons 23–27, with median 25; idle grassroots clubs never entered the league.
- `engine.rules.check.ts`: free teams, 10/10/5, all four department boundaries, senior cap, each resource limit, promotions with debt, simultaneous limits, 10/11-senior boundary, no junior matches, no offline matches, re-entry, resource eligibility and legacy saves passed.
- `engine.check.ts`: existing economy, league, offline accounting, save migration, fan ceilings and long-run balance checks passed after adapting league fixtures to senior squads.
- Mobile and scripts typechecks passed. iOS JavaScript/Hermes export passed; this is not a native build or device test.
- Native Metro manifest advertises SDK 58, Football Club Inc and `dk.asstudio.footballclubinc`.

## Native runtime: not yet signed off by the agent
The owner reports that the first TestFlight build is installed. This agent has not run a device purchase, restore, ad, or gameplay test. Earlier development logs mentioned an `ExpoAsset` error; the owner’s report suggests the installed TestFlight app got past that earlier issue, but it is not a substitute for a verified current Launch build.

The source now includes a local StoreKit check that permits Apple transactions only when the signed app transaction reports the sandbox environment. Missing, unverified, unsupported, and production environments fail closed. This has passed TypeScript checks, but the Swift module has not been compiled by Expo Launch or exercised on an iOS device. No SDK upgrade, prebuild, native build, or upload was performed.

## Web isolation and Launch
The browser root is a non-playable holding page, without game/save/shop providers. AdMob is excluded from the web dependency graph.

The configured production command serves only the holding page. Isolation tests reject Expo headers/manifests, native bundles, game routes, traversal routes and POSTs. There are no app deep links, QR codes or automatic downloads. Private development continues to use Metro for native previews. Published Expo Go preview downloads are intentionally not served by this holding-page configuration.

The current web/API deployment is publicly reachable at `https://club-empire.replit.app` and has a successful deployment build. That does not verify the app selected in Expo Launch. The actual Launch-to-Apple destination remains **unverified**; no Launch session was inspected and no native build or upload was initiated.

Owner steps when Launch preparation is authorized:
1. Before any native build, open the iOS Launch flow and choose **Use existing**, not a new app.
2. Select the owner’s correct Apple team and existing **Football Club Inc**, Apple App ID **6840331126**, bundle **dk.asstudio.footballclubinc**, SKU **footballclubinc**, English UK.
3. Stop before any build/upload until the destination screen visibly matches those identifiers. If it does not, do not create another app or continue.

## RevenueCat and TestFlight preparation
The RevenueCat API reports the App Store app as **Football Club Inc. – iOS**, with bundle **dk.asstudio.footballclubinc**. Its App Store Connect API key and subscription key are configured. The App Store app record exposes the bundle ID, but not the numeric Apple App ID; the supplied **6840331126** was not independently read back from RevenueCat.

The current offering `club_empire_cash` is active. Its existing `ad_free` package contains the Apple non-consumable `dk.asstudio.footballclubinc.remove_ads` and the separate Test Store non-consumable `club_empire_remove_ads_v1`. Both remain linked to the active `ad_free` entitlement. RevenueCat reports the Apple product as `non_consumable`; the Test Store product remains intact.

RevenueCat has the five Apple **catalog entries**, all marked consumable, attached to the existing packages. The owner confirms all five products are now created in App Store Connect. Preserve these exact identifiers—do not recreate products, packages, offerings, or apps:

| Existing RevenueCat package | Apple Product ID to create | Type | Danish target price* | Approved income minutes | English display name | English description |
| --- | --- | --- | ---: | ---: | --- | --- |
| `small_investment` | `club_empire_cash_small_v1` | Consumable | 9 DKK | 12 min | Small Investment | A one-time cash boost for a small club. |
| `club_investment` | `club_empire_cash_club_v1` | Consumable | 19 DKK | 30 min | Club Investment | A one-time cash boost for a growing club. |
| `major_investment` | `club_empire_cash_major_v1` | Consumable | 39 DKK | 70 min | Major Investment | A one-time cash boost for an ambitious club. |
| `elite_investment` | `club_empire_cash_elite_v1` | Consumable | 79 DKK | 150 min | Elite Investment | A one-time cash boost for a top-tier club. |
| `empire_investment` | `club_empire_cash_empire_v1` | Consumable | 179 DKK | 340 min | Empire Investment | A one-time cash boost for a leading club. |

*The owner reports these configured Danish prices, including Empire at 179 DKK. They have not been read back from native StoreKit. The UI always displays RevenueCat's localized `priceString`, not this table. At 179 DKK, Empire's minutes-per-krone advantage over Elite is only 0.037%; whole-dollar rounding can marginally reverse cash-per-krone at the floor ($1,513/179 vs $668/79). The approved 340-minute reward has not been silently changed.

The former fixed **in-game cash units** 10/20/30/40/60 were displayed with a dollar sign; they were not Apple prices or RevenueCat product IDs. The approved duration ladder replaces those fixed rewards. App Store Connect does not store the cash reward, so keep the English descriptions generic.

### Manual App Store Connect entry
The owner has completed product creation in the existing app (**Football Club Inc**, owner-supplied Apple App ID `6840331126`, bundle `dk.asstudio.footballclubinc`). Check each product's metadata, availability and native localized price during the next authorized sandbox test. Do not create a second Apple app or duplicate RevenueCat records.

The Apple SDK key is configured for the app. `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true` is now set as a shared, non-secret build flag; the old development override was removed. The app still requires the native StoreKit check to report sandbox before it selects the Apple store. `EXPO_PUBLIC_ENABLE_APPLE_LIVE_PURCHASES` and `EXPO_PUBLIC_ADMOB_LIVE_ADS` remain unset, so this work has not enabled live billing or live ads. An App Store production install fails closed even with the shared sandbox flag enabled.

The app selects by RevenueCat package identifier `ad_free` plus the exact product identifier expected for the selected store. Apple mode refuses to fall back to `club_empire_remove_ads_v1`. The UI obtains the price from the store-backed RevenueCat product’s localized `priceString`. Purchase and restore grant ad removal only when the `ad_free` entitlement is active in returned `CustomerInfo`; missing entitlement, cancellation, or failure does not unlock it. The five cash packs use the approved dynamic rewards and exact localized price/whole-cash quote in the review modal. Cash purchases stay paused until the secure webhook secret is configured and Apple products resolve in the sandbox.

The intended ad-removal price remains **49 DKK**, one-time, no subscription; this is not a verified Danish Apple price point. The **USD 1.99** price belongs only to the Test Store. No purchase, restore, localized Apple price, or permanent entitlement has been exercised by the agent on a native device.

### Cash-reward balance and quote locking
The simulation used the current game economy at a fresh club, manager-led season 11, manager-led season 26, and a loss-making senior-club fixture. The steady net operating income is `$4.45/min` at start, with a median `$148.42/min` at season 11 and `$3,108.23/min` at season 26 across seeds 0–2. The loss fixture is `-$8.15/min`. The metric excludes one-off matchday and season payouts. The owner approved the 12/30/70/150/340-minute ladder and local-save smoothing.

At the `$4.45/min` floor, the five exact whole-cash quotes are `$53/$134/$312/$668/$1,513`. The smallest pack plus the new club’s `$25` starting cash stays below the `$80` first-department cost. Each higher tier still gives better income-equivalent minutes per krone. A late-club quote is larger because it represents the approved time boost at that club’s operating rate; the top tier is a sizeable advantage, not a guarantee of sporting success.

The game now stores up to 60 local samples, at most one per active minute, and uses the median from the last active hour with a `$4.45/min` floor. Old saves receive an empty history and remain intact; their current operating rate is the initial sample fallback. This reduces short-lived spikes but cannot prevent deliberate save edits. Quotes are persisted before StoreKit opens, one outstanding attempt is allowed per package, and the quote is consumed only after the verified cash is saved and acknowledged. Transaction IDs and quote IDs prevent retries or duplicate webhook events from crediting twice. No native receipt/device test has verified this complete path yet.

### Repeatable payment checks
- `pnpm --filter @workspace/api-server run test:shop` runs synthetic HTTP requests against the real routes and development DB, with a test-only Authorization value confined to that process. It refuses the published DB and cleans up only its own fixtures.
- It covers all five rewards, Apple/Test Store event filtering, six concurrent duplicate deliveries, double confirmation, cross-user isolation, repeated acknowledgement, reset/webhook races, cancel-then-purchase, stale receipts and retryable unmatched events. A missing secret fails closed. The real development index predicate is verified after schema push.
- `pnpm --filter @workspace/scripts exec tsx ../artifacts/club-empire/game/shopCredit.check.ts` covers all five amounts, save/reload/replay deduplication, invalid credits and the sponsor reward cooldown. The app uses this same credit helper and acknowledges only after its save succeeds.
- API/mobile typechecks, RevenueCat product mapping checks and the existing economy/save simulation pass. These checks do not constitute an Apple transaction, an authenticated RevenueCat delivery to production, or a native device test.

### Coordination with existing payment work
- **Task #2 (Configure localized Apple sandbox prices):** its old instruction to create a separate App Store app is superseded. Reuse the existing association and the confirmed Apple app. Do not execute the obsolete creation instruction.
- RevenueCat's App Store app has the correct bundle ID; the Apple product is already in the existing offering/package/entitlement. Do not recreate or relink products unless a later audit shows they have changed.
- Backend source accepts only Bearer-authorized `SANDBOX` events for the existing Test Store or Apple app. It locks the quote row, checks the actual purchase timestamp and retains one transaction per quote. Unmatched paid events return 503 for RevenueCat retry, not a false success. Dashboard TEST events return 200 without credits; Remove Ads is ignored by the cash ledger.
- **Verified production connection, 29 November 2026:** the owner completed Republish and the permanent RevenueCat webhook configuration. Direct production requests without Authorization and with an incorrect Bearer value both returned HTTP 401. Production logs record the owner's test delivery at `2026-11-29T22:12:40.123Z` (23:12:40 Copenhagen) with HTTP 200; the owner observed `{"received":true,"test":true}`. `GET https://club-empire.replit.app/api/shop/status` returned HTTP 200 with `protocol: locked-cash-v1`, `ready: true`, `schemaReady: true`, `webhookConfigured: true`, and `sandboxOnly: true`. Production indexes were inspected read-only and enforce unique event, transaction and quote identities. Treat the webhook configuration as accepted; do not ask the owner to re-enter secrets based on incomplete task-workspace metadata.
- **Task #3 (Verify iOS purchases and ads in a native test build):** remains responsible for native purchase/cancel/restore and AdMob consent/completion checks after the Launch destination is verified. No native build or upload was initiated.
- Preserve Test Store versus Apple Sandbox distinctions. Real localized Apple prices, actual restore behavior and native AdMob completion have not been tested.
- AdMob uses the production iOS App ID with Google test ad units (see `admob-ios.md`); no live ads. No production store purchases, App Store review, release, Expo Launch upload, or publishing was initiated.

## Remaining native acceptance work
1. Finish and reconcile the other accepted gameplay tasks before choosing the source checkpoint for a combined native build. Preserve locked quotes, existing product IDs, sandbox receipt verification, test ads and saved clubs.
2. Confirm the existing Apple app in Expo Launch before starting any build/upload. The owner reports a TestFlight installation, but this agent has not inspected the selected Launch destination or run device tests.
3. Compile and exercise the local Swift StoreKit environment module in the next explicitly authorized native build. JavaScript exports and autolinking checks do not prove native compilation.
4. On that build, test all five sandbox packs, cancellation, delayed receipt/relaunch, one-time credits, local StoreKit prices in Danish and a non-DKK storefront, ad removal/restore and test ads/consent. Task #3 owns this native verification; a dashboard TEST event is not a purchase.
5. Review the privacy policy draft and finish the App Store privacy disclosures before any external TestFlight review or release.

Before native testing, confirm the installed build contains the locked-quote client and that its `EXPO_PUBLIC_DOMAIN` points to the intended reachable backend. Republish alone does not update an already installed TestFlight binary. A build pointing at a private development URL cannot use the public payment server reliably.

## Consolidated task handoff
- Task #2 integrates the existing main-project payment implementation rather than restoring its older fixed-reward or post-purchase reservation protocol. Existing approved income smoothing, reward balance, ad removal and product mappings remain authoritative.
- Task #5 and its accepted supplements #6/#7 own the remaining mobile/gameplay acceptance. Their current task states are not evidence that all of their acceptance criteria have been met; the payment task does not mark them complete.
- The main project advanced during payment consolidation and now includes the universal two-hour offline cap, return summary, checkpointed saves and version 1.0.1 preparation. Those changes are retained in the same candidate rather than being overwritten by this older payment task. The earlier task #8 proposal must not cause a second implementation or postpone offline work until physical-device payment tests finish.
- The browser remains a non-playable holding page by owner decision. Do not restore gameplay in the browser merely to satisfy the historical browser-preview suggestion.
- No build, upload, TestFlight distribution, public App Store release, live purchase flag, or live ad flag is authorized by this checklist. Prepare one consolidated source checkpoint, then stop for the owner's explicit authorization.

## Consolidation checks — 29 November 2026
- Reconciled this payment task with the latest available main-project source. Retained the current locked-quote protocol, approved smoothed reward ladder, exact whole-cash confirmation, existing Apple identifiers, ad removal/restore code, test-ad policy, mobile-only landing, capacity/senior-league changes and save migrations. Removed the superseded post-purchase reward-reservation implementation from this task.
- Frozen pnpm install and workspace typechecks passed. No dependency upgrade was performed.
- The verified isolated development database was brought up to the main-project schema using the existing Drizzle development flow. Production data/schema were not modified.
- `pnpm --filter @workspace/api-server test:shop` passed: five products, concurrent quote creation and webhook delivery, wrong/missing authorization, different user ownership, retry/cancel races, late acknowledgement and replay with a different event ID. The fixtures clean up after themselves, and failed cleanup no longer leaves the test HTTP server running indefinitely.
- Game, senior/capacity, save-credit/reload, product mapping, ad policy, grounds and browser-isolation checks passed. Store price checks preserve DKK, USD, EUR and JPY strings exactly; missing/invalid store prices disable purchase review rather than silently doing nothing.
- iOS JavaScript/Hermes export passed. Expo's Apple autolinking resolver found `AppleStoreEnvironmentModule` and its pod. These checks do not compile Swift, sign an app, verify the Launch destination or exercise StoreKit on a device.
- No native compilation, Expo Launch build, Apple upload, TestFlight distribution, public release or real purchase was started. Device acceptance remains with the native testing task after explicit build authorization.
- After the concurrent 1.0.1/offline changes were reconciled, workspace typechecks, the five-period offline matrix, engine/save/senior rules and the combined iOS Hermes export passed again. The candidate includes offline development as well as payments, not a second app or a separate offline-only build.
