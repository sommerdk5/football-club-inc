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
- Deterministic goal-led manager simulation, actions once per active minute, no purchased cash, ads or developer money: first Youth at 10 minutes, first Senior at 47 minutes, eligible XI at 158 minutes across seeds 0–2. These are strategy-dependent measurements, not forced wait timers.
- A 100-season run completed. Six 30-season manager runs reached Division 1 in seasons 23–27, with median 25; idle grassroots clubs never entered the league.
- `engine.rules.check.ts`: free teams, 10/10/5, all four department boundaries, senior cap, each resource limit, promotions with debt, simultaneous limits, 10/11-senior boundary, no junior matches, no offline matches, re-entry, resource eligibility and legacy saves passed.
- `engine.check.ts`: existing economy, league, offline accounting, save migration, fan ceilings and long-run balance checks passed after adapting league fixtures to senior squads.
- Mobile and scripts typechecks passed. iOS JavaScript/Hermes export passed; this is not a native build or device test.
- Native Metro manifest advertises SDK 58, Football Club Inc and `dk.asstudio.footballclubinc`.

## Native runtime: not yet signed off
Earlier iOS logs reported missing native `ExpoAsset`, followed by an app-registration failure. Installed Expo Asset and Constants match the installed SDK's module list and both include Apple autolinking configuration. No missing module was replaced with a fake or disabled.

The compatibility diagnostic passed 19/20 checks; its remaining check recommends newer minor versions of Expo, WebBrowser, Safe Area Context and React DOM types. Those recommendations alone do not establish the cause of the native-module error. No SDK upgrade, prebuild or native build was performed.

The browser screenshot tool cannot certify an Expo Go native runtime. The current native app must still be opened in a matching iOS preview client to establish whether the old runtime error remains. Mobile gameplay, on-device visuals and smoothness are not yet verified. Do not call the overall task complete on the basis of the successful JavaScript export.

## Web isolation and Launch
The browser root is a non-playable holding page, without game/save/shop providers. AdMob is excluded from the web dependency graph.

The configured production command serves only the holding page. Isolation tests reject Expo headers/manifests, native bundles, game routes, traversal routes and POSTs. There are no app deep links, QR codes or automatic downloads. Private development continues to use Metro for native previews. Published Expo Go preview downloads are intentionally not served by this holding-page configuration.

No deployment exists at the time of this check, and no Expo Launch session is recorded. Actual Launch-to-Apple destination is therefore **unverified**. A minimal technical Replit publish would expose the holding page and the separately routed backend API, not browser gameplay or native download bundles; the API is not made private merely by using a holding page. No deployment was initiated.

Owner steps when Launch preparation is authorized:
1. Complete the required technical Replit publishing prerequisite without exposing gameplay. Confirm Launch accepts this source-only holding-page setup before any native build; this has not been verified against an active Launch session.
2. Open the iOS Launch flow and choose **Use existing**, not a new app.
3. Select the owner's correct Apple team and existing **Football Club Inc**, Apple App ID **6840331126**, bundle **dk.asstudio.footballclubinc**, SKU **footballclubinc**, English UK.
4. Stop before any build/upload. If the existing app is missing, the destination is locked or any identifier differs, do not create an alternative. Resolve the selection first.

## RevenueCat and TestFlight preparation
The RevenueCat API reports the App Store app as **Football Club Inc. – iOS**, with bundle **dk.asstudio.footballclubinc**. Its App Store Connect API key and subscription key are configured. The App Store app record exposes the bundle ID, but not the numeric Apple App ID; the supplied **6840331126** was not independently read back from RevenueCat.

The current offering `club_empire_cash` is active. Its existing `ad_free` package contains the Apple non-consumable `dk.asstudio.footballclubinc.remove_ads` and the separate Test Store non-consumable `club_empire_remove_ads_v1`. Both products are linked to the active `ad_free` entitlement. Apple reports `non_consumable` / `is_consumable: false`; the Test Store product remains intact. The five investment packages and their product mappings were not changed.

The development RevenueCat Test Store public key matched the connected Test Store. The Apple public SDK key was added as `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`; the Test Store key remains in the development environment. The Apple sandbox mode flag is currently false in both development and production. TestFlight requires enabling `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true` for that build; TestFlight purchases use Apple's sandbox. Do not use that flag on an App Store release build: that build uses live Apple transactions.

The app selects by RevenueCat package identifier `ad_free` plus the exact product identifier expected for the selected store. Apple mode refuses to fall back to the legacy Test Store product. The UI obtains the price from the store-backed RevenueCat product's localized `priceString`. Purchase and restore grant ad removal only when the `ad_free` entitlement is active in returned `CustomerInfo`; a missing entitlement or cancelled/failed purchase does not unlock it. Apple sandbox cash-pack purchase buttons are paused because their server credit webhook accepts Test Store events only; the existing packages and products remain unchanged.

The intended release price for ad removal remains **49 DKK**, one-time, no subscription. The approved **USD 1.99** price belongs to the Test Store test, not a verified Danish Apple price. No purchase, restore, localized Apple price or permanent entitlement has been exercised on a native device.

### Coordination with existing payment work
- **Task #2 (Configure localized Apple sandbox prices):** its old instruction to create a separate App Store app is superseded. Reuse the existing association and the confirmed Apple app. Do not execute the obsolete creation instruction.
- RevenueCat's existing App Store app now has the correct bundle ID, and the Apple product is already in the existing offering/package/entitlement. Do not recreate or relink products unless a later audit shows they have changed.
- The current backend cash-credit webhook accepts signed `SANDBOX` **Test Store** events only. Apple sandbox consumable verification is **not yet enabled**. Keep Apple cash-pack purchases paused until that flow is deliberately adapted and verified against the existing correct app association.
- **Task #3 (Verify iOS purchases and ads in a native test build):** remains responsible for native purchase/cancel/restore and AdMob consent/completion checks after the Launch destination is verified. No native build or upload was initiated.
- Preserve Test Store versus Apple Sandbox distinctions. Real localized Apple prices, actual restore behavior and native AdMob completion have not been tested.
- AdMob uses the production iOS App ID with Google test ad units until live ads are explicitly approved (see `admob-ios.md`); no live ads. No production store purchases, App Store review, release or publishing.

## Remaining acceptance blockers
1. Establish a playable native preview and resolve any remaining ExpoAsset runtime error.
2. Verify mobile visuals and interaction on the native runtime, not the holding page.
3. Run native Apple sandbox purchase/cancel/restore checks and verify the localized price and permanent entitlement.
4. Verify the actual existing Launch destination before allowing any native build/upload. Replit currently reports no published project, and there was no active Launch destination to inspect.
