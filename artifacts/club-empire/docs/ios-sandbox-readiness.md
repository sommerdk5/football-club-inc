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

RevenueCat already has the five Apple **catalog entries**, all marked consumable, attached to the existing packages. App Store Connect products have not yet been created, according to the owner. Create these exact Apple product IDs in the existing app—do not create new RevenueCat products, packages, offerings, or apps:

| Existing RevenueCat package | Apple Product ID to create | Type | Danish target price* | Current fixed in-game reward† | English display name | English description |
| --- | --- | --- | ---: | ---: | --- | --- |
| `small_investment` | `club_empire_cash_small_v1` | Consumable | 9 DKK | $10 club cash | Small Investment | A one-time cash boost for a small club. |
| `club_investment` | `club_empire_cash_club_v1` | Consumable | 19 DKK | $20 club cash | Club Investment | A one-time cash boost for a growing club. |
| `major_investment` | `club_empire_cash_major_v1` | Consumable | 39 DKK | $30 club cash | Major Investment | A one-time cash boost for an ambitious club. |
| `elite_investment` | `club_empire_cash_elite_v1` | Consumable | 79 DKK | $40 club cash | Elite Investment | A one-time cash boost for a top-tier club. |
| `empire_investment` | `club_empire_cash_empire_v1` | Consumable | 169 DKK | $60 club cash | Empire Investment | A one-time cash boost for a leading club. |

*These DKK amounts are the owner’s proposed Danish storefront targets, not verified Apple price points. Choose the exact matching Denmark price point in App Store Connect if offered; otherwise stop and ask the owner before selecting a substitute. Apple localizes displayed prices by storefront.

†The code currently grants fixed **in-game cash units** 10/20/30/40/60, displayed with a dollar sign; these are not the Apple prices or the RevenueCat package IDs. The owner previously approved replacing them with income-time-based rewards, so these fixed amounts are legacy values, not final reward promises. App Store Connect does not store the cash reward. Do not put fixed reward amounts in the product descriptions while the dynamic model is still being balanced.

### Manual App Store Connect entry
In the existing app (**Football Club Inc**, owner-supplied Apple App ID `6840331126`, bundle `dk.asstudio.footballclubinc`), open **Monetization → In-App Purchases**, create each row above as a **Consumable**, and enter its exact Product ID, English display name and description. Set the Denmark price only if Apple offers the exact target; do not choose a replacement tier without the owner’s approval. Save the product metadata without submitting an app version or starting an upload. Do not create a second Apple app or duplicate RevenueCat records.

The Apple SDK key is configured for the app. `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true` is now set as a shared, non-secret build flag; the old development override was removed. The app still requires the native StoreKit check to report sandbox before it selects the Apple store. `EXPO_PUBLIC_ENABLE_APPLE_LIVE_PURCHASES` and `EXPO_PUBLIC_ADMOB_LIVE_ADS` remain unset, so this work has not enabled live billing or live ads. An App Store production install fails closed even with the shared sandbox flag enabled.

The app selects by RevenueCat package identifier `ad_free` plus the exact product identifier expected for the selected store. Apple mode refuses to fall back to `club_empire_remove_ads_v1`. The UI obtains the price from the store-backed RevenueCat product’s localized `priceString`. Purchase and restore grant ad removal only when the `ad_free` entitlement is active in returned `CustomerInfo`; missing entitlement, cancellation, or failure does not unlock it. The five cash packs remain visible, but Apple-sandbox purchase buttons are paused until the dynamic reward and locked-quote credit flow are approved and implemented.

The intended ad-removal price remains **49 DKK**, one-time, no subscription; this is not a verified Danish Apple price point. The **USD 1.99** price belongs only to the Test Store. No purchase, restore, localized Apple price, or permanent entitlement has been exercised by the agent on a native device.

### Cash-reward balance and quote locking
The simulation used the current game economy at a fresh club, manager-led season 11, manager-led season 26, and a loss-making senior-club fixture. The steady net operating income is `$4.45/min` at start, with a median `$148.42/min` at season 11 and `$3,108.23/min` at season 26 across seeds 0–2. The loss fixture is `-$8.15/min`. The metric excludes one-off matchday and season payouts, but the current game save is local; a server cannot independently verify club economy yet.

The owner-proposed 30/75/180/420/1000-minute durations would award approximately `$134/$334/$801/$1,869/$4,450` to a new club. The first amount alone exceeds the `$80` first-department unlock. A more restrained candidate ladder is 12/30/70/150/340 minutes. It still improves minutes per krone at every tier and yields about `$53/$134/$312/$668/$1,513` at the start rate. The smallest pack plus the new club’s `$25` starting cash remains below the `$80` first-department cost. These are simulations, not approved rewards. For a loss-making club, a minimum rate or payout rule is still needed.

Before dynamic cash purchases can be enabled, choose the duration/floor rule. To resist transient income changes, use a smoothed operating-net rate that excludes matchday and one-off rewards; because current saves live on-device, preventing deliberate save edits would require a server-authoritative or otherwise authenticated game snapshot. The quote must be persisted before StoreKit opens and associated with the verified transaction so a retry or duplicate cannot change or repeat its reward.

### Coordination with existing payment work
- **Task #2 (Configure localized Apple sandbox prices):** its old instruction to create a separate App Store app is superseded. Reuse the existing association and the confirmed Apple app. Do not execute the obsolete creation instruction.
- RevenueCat's App Store app has the correct bundle ID; the Apple product is already in the existing offering/package/entitlement. Do not recreate or relink products unless a later audit shows they have changed.
- The current backend cash-credit webhook accepts `SANDBOX` **Test Store** events only. Its RevenueCat webhook has no Authorization header and points to a private development URL, while the API requires Bearer authorization. Local source now supports a `REVENUECAT_WEBHOOK_SECRET` secret, but none is configured and that source has not been published. The existing public API route is `https://club-empire.replit.app/api/shop/webhook/revenuecat`; do not redirect the RevenueCat webhook there until the updated source is published and the secret is configured. Apple sandbox cash credit is not enabled; do not add an Apple webhook until the quote/amount verification flow is in place.
- **Task #3 (Verify iOS purchases and ads in a native test build):** remains responsible for native purchase/cancel/restore and AdMob consent/completion checks after the Launch destination is verified. No native build or upload was initiated.
- Preserve Test Store versus Apple Sandbox distinctions. Real localized Apple prices, actual restore behavior and native AdMob completion have not been tested.
- AdMob uses the production iOS App ID with Google test ad units (see `admob-ios.md`); no live ads. No production store purchases, App Store review, release, Expo Launch upload, or publishing was initiated.

## Remaining acceptance blockers
1. Complete and approve the dynamic reward/floor rule; keep Apple cash-pack purchases paused until then.
2. Create the five consumables in the existing App Store Connect app, using the exact IDs above; confirm the proposed Denmark price points exist before committing substitutes.
3. Configure a valid RevenueCat webhook secret and reachable production webhook only after the amount-locked quote flow accepts Apple sandbox events.
4. Confirm the existing Apple app in Expo Launch before starting any build/upload. The owner reports a TestFlight installation, but this agent has not inspected the selected Launch destination or run device tests.
5. Review the privacy policy draft and finish the App Store privacy disclosures before any external TestFlight review or release.
