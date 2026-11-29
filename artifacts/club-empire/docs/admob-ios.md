# AdMob on iOS: setup and status

## Identifiers
- Bundle `dk.asstudio.footballclubinc`, Apple App ID 6840331126.
- AdMob App ID (Info.plist `GADApplicationIdentifier`): `ca-app-pub-9821583598062006~3746399116`.
- Interstitial: `ca-app-pub-9821583598062006/6180990767`. Rewarded ("sponsor message"): `ca-app-pub-9821583598062006/1942362858`.
- Android keeps Google's test App ID; Android ads are not enabled.

## Test vs live
- Ad units come from `components/adPolicy.ts`. Live units are used only when the build is a release build **and** `EXPO_PUBLIC_ADMOB_LIVE_ADS=true`. That flag is not set anywhere, so development and TestFlight builds request Google's iOS demo units (always test ads).
- Using the real App ID with demo ad units is Google's recommended test setup.
- Do not set the flag until the owner approves live ads.

## Behaviour
- **Interstitial:** counts senior league match reports (only seniors play matches). After every second match it waits for a natural pause: the match result banner has closed, the app is active, no purchase/restore/confirmation is open, no rewarded ad is showing, and no gameplay action in the last 4 seconds. Matches settled while the app was closed do not count. Ad-free owners never load or see interstitials.
- **Rewarded sponsor message:** optional, +$20 club cash, once per 24 hours. The existing in-game sponsor bonus is unchanged.
  - Live ads: cash is granted only after AdMob's signed server-side verification (SSV) callback reaches `/api/shop/webhook/admob` with a one-time nonce; the app then pulls the verified credit.
  - Test ads: Google's demo units cannot call our server, so the SDK's earned-reward event is used, and only in non-live builds.
  - Ad-free owners collect the same reward directly on the same 24-hour cooldown.
- **No banners.**
- **Consent:** Google UMP (`gatherConsent`) runs before any ad request; ads are requested only if `canRequestAds`. An "Ad privacy choices" button appears when UMP requires it.
- **ATT:** not requested. All requests are non-personalised and the app does not track, so no ATT prompt or `NSUserTrackingUsageDescription` is added. If personalised ads are wanted later, add ATT first.
- **Age-appropriate:** max ad content rating PG; not child-directed. Confirm this matches the App Store age rating.
- **Privacy manifest:** app-level `NSPrivacyTracking=false` with required-reason APIs for React Native. The Google Mobile Ads SDK ships its own privacy manifest.
- **SKAdNetwork:** Google's `cstr6suwn9.skadnetwork` is included.

## Manual owner steps (not done by the agent)
1. **app-ads.txt:** the file is already reachable at `https://as-studio.dk/app-ads.txt`. In App Store Connect, confirm the app's developer website is `https://as-studio.dk`; then open the app-ads.txt status in AdMob and verify that Google has crawled it. No domain was changed.
2. In App Store Connect, set the app's Marketing/Support URL to that same domain. In AdMob, open Apps → Football Club Inc → app-ads.txt and click "Check for updates".
3. In AdMob, open the rewarded unit 1942362858 → Server-side verification and set the callback URL to the production API `https://<published-domain>/api/shop/webhook/admob`. Use "Verify URL" there. This requires a published API and has not been done.
4. In AdMob, open Privacy & messaging → create and publish a GDPR consent message (plus a US state regulations message if wanted) for this app. Without a published message, UMP shows nothing.
5. Under App Store privacy "nutrition labels", declare the data collected by the Google Mobile Ads SDK per Google's guidance. This includes device ID, product interaction, advertising data, crash and performance data, and coarse location. Mark it "not used for tracking".
6. Before going live, add Google's full current SKAdNetwork buyer list to `skAdNetworkItems` in `app.json`.
7. Register test devices in AdMob before any build that uses live units.

## User-provided website checks
- `https://as-studio.dk/app-ads.txt` is reachable and currently returns the expected publisher line: `google.com, pub-9821583598062006, DIRECT, f08c47fec0942fa0`.
- `https://as-studio.dk/footballclubinc/privacy.html` is reachable and mentions AdMob, non-personalised ads, consent, Apple and RevenueCat. It currently labels itself **“Draft for review before publication.”** Keep it in draft until its final wording and the App Store privacy answers are reviewed.
- The policy says privacy choices are available through the app's privacy settings. In this app the UMP choices control is shown in the Shop's sponsor-message section when Google says it is required; verify that placement is acceptable before release.

## Verified so far
- Policy checks (`game/adPolicy.check.ts`): live/test switch, pacing, ad-free skip, the purchase/action/banner wait, the shared cooldown and the reward-source rules.
- Mobile and API typecheck, engine checks and the iOS JS/Hermes export.
- Resolved Expo config shows the production `GADApplicationIdentifier`, SKAdNetwork and the privacy manifest.
- The API rejects unsigned SSV callbacks (401).

## Not verified
- The owner reports that the first TestFlight build is installed, but no device run was performed by the agent. UMP form display, ad loading/showing, interstitial timing, rewarded completion and the SSV round-trip remain untested on device.
- The RevenueCat App Store bundle association is now confirmed as `dk.asstudio.footballclubinc`; Apple App ID `6840331126` was supplied by the owner but not independently read from App Store Connect.
- The Apple sandbox build flag is set at shared scope, and the native StoreKit guard still rejects production Apple transactions. The App Store live-purchase flag and live-ad flag are unset. No live purchases or ads were enabled by this work.
