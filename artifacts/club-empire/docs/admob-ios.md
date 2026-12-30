# AdMob on iOS: setup and status

## Identifiers
- Bundle `dk.asstudio.footballclubinc`, Apple App ID 6840331126.
- AdMob App ID (Info.plist `GADApplicationIdentifier`): `ca-app-pub-9821583598062006~3746399116`.
- Interstitial: `ca-app-pub-9821583598062006/6180990767`. Rewarded ("sponsor message"): `ca-app-pub-9821583598062006/1942362858`.
- Android keeps Google's test App ID; Android ads are not enabled.

## Test vs live
- Live units require both `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` and a verified StoreKit `AppTransaction` environment of `production`. Development, TestFlight (`sandbox`), an invalid/unavailable receipt, or an unsupported iOS runtime (`unknown`) use Google's iOS demo units. This prevents the same TestFlight binary from requesting live units if it is later promoted to the App Store.
- `EXPO_PUBLIC_ADMOB_LIVE_ADS` remains unset. No live units have been activated.
- Using the real App ID with demo ad units is Google's recommended test setup.
- Do not set the flag until the owner approves live ads and the full production checklist below is complete.

## Behaviour
- **Interstitial:** at most one opportunity on every second actual shared club matchday, including youth, talent or academy before a Senior team plays. The shared league calendar, not each team's results or the number of banners, sets parity. A suppressed result creates no opportunity. There are five initial active gameplay minutes without interstitials (the conservative grace restarts each app process) and at least five minutes between show attempts, persisted outside the game save. After the grace period the app can warm one request on a visible odd result for the following even result, or request once on the even result if it could not preload. A preload never qualifies to show an ad on the odd matchday; only a ready ad can show as the even result closes. Resuming gameplay, moving to another screen, backgrounding, a replaced/suppressed result, an unready ad or the 20-second timeout burns the slot, never queues it. The app must be foregrounded and idle, no purchase/restore/confirmation, no rewarded ad, and no gameplay action in the last four seconds. Ad-free owners never load or see interstitials. The optional sponsor ad is separate from all interstitial timing rules.
- **Rewarded sponsor message:** optional, +$20 club cash, once per 24 hours. The existing in-game sponsor bonus is unchanged.
  - Live ads: cash is granted only after AdMob's signed server-side verification (SSV) callback reaches `/api/shop/webhook/admob` with a one-time nonce; the app then pulls the verified credit.
  - Test ads: Google's demo units cannot call our server, so the SDK's earned-reward event is used, and only in non-live builds.
  - The backend serializes nonce creation, signed SSV delivery, and ad-free direct claims on the wallet row. It checks the rolling 24 hours at credit time, consumes the nonce in the same transaction, and stores a unique transaction ID. A repeated callback, concurrent nonce, restart, or UTC date change cannot grant a second server credit.
  - Ad-free direct claims require a matching active RevenueCat Remove Ads event for the same anonymous shop identity. While the controlled Apple purchase gate is off, only Sandbox events qualify; when it is on, only the Apple Production event qualifies. Refund/cancellation events revoke eligibility; a refund reversal restores it. They use the same server claim ledger and cooldown as SSV.
  - Google demo-ad rewards are local to the current save because Google's demo units do not provide a trusted SSV callback. They retain the existing local cooldown. A fresh anonymous identity on another device cannot be linked to that local demo reward.
  - The shop identity is anonymous and stored in app storage. Server cooldown and ad-free verification work across a restore only when the same shop/RevenueCat app-user identity is preserved. This implementation does not link newly generated anonymous IDs across devices or process RevenueCat transfer events; no account is required, but a new identity cannot be treated as the old one.
- **No banners.**
- **Consent:** Google UMP (`gatherConsent`) runs before any ad request; requests are blocked when `canRequestAds` is false, consent setup fails, or a privacy form is open. When UMP requires it, "Ad privacy choices" is available in the Shop's sponsor section. UMP/setup errors are shown in English, and consent can be retried. A refusal does not request ads.
- **ATT:** not requested. All requests are non-personalised and the app does not track, so no ATT prompt or `NSUserTrackingUsageDescription` is added. If personalised ads are wanted later, add ATT first.
- **Age-appropriate:** max ad content rating G (App Store age rating 4+, guideline 2.5.18); not child-directed.
- **Privacy manifest:** app-level `NSPrivacyTracking=false` with required-reason APIs for React Native. The Google Mobile Ads SDK ships its own privacy manifest.
- **SKAdNetwork:** Google's `cstr6suwn9.skadnetwork` is included.

## Manual owner steps (not done by the agent)
1. **app-ads.txt:** the file is already reachable at `https://as-studio.dk/app-ads.txt`. In App Store Connect, confirm the app's developer website is `https://as-studio.dk`; then open the app-ads.txt status in AdMob and verify that Google has crawled it. No domain was changed.
2. In App Store Connect, set the app's Marketing/Support URL to that same domain. In AdMob, open Apps → Football Club Inc → app-ads.txt and click "Check for updates".
3. In AdMob, open rewarded unit 1942362858 → Server-side verification. The expected callback URL is `https://club-empire.replit.app/api/shop/webhook/admob`; confirm it in the AdMob console and use "Verify URL". AdMob console configuration has not been inspected. The server code changes in this revision are not live until the API is republished.
4. In AdMob, open Privacy & messaging → create and publish a GDPR consent message (plus a US state regulations message if wanted) for this app. Without a published message, UMP shows nothing.
5. Under App Store privacy "nutrition labels", declare the data collected by the Google Mobile Ads SDK per Google's guidance. This includes device ID, product interaction, advertising data, crash and performance data, and coarse location. Mark it "not used for tracking".
6. Before going live, add Google's full current SKAdNetwork buyer list to `skAdNetworkItems` in `app.json`.
7. Register test devices in AdMob before any build that uses live units.

## User-provided website checks
- `https://as-studio.dk/app-ads.txt` is reachable and currently returns the expected publisher line: `google.com, pub-9821583598062006, DIRECT, f08c47fec0942fa0`.
- `https://as-studio.dk/footballclubinc/privacy.html` is reachable and mentions AdMob, non-personalised ads, consent, Apple and RevenueCat. It currently labels itself **“Draft for review before publication.”** Keep it in draft until its final wording and the App Store privacy answers are reviewed.
- The policy says privacy choices are available through the app's privacy settings. In this app the UMP choices control is shown in the Shop's sponsor-message section when Google says it is required; verify that placement is acceptable before release.

## Verified so far
- Policy checks cover production-only StoreKit selection, sandbox/unknown fail-closed behavior, pacing, ad-free skip, purchase/action/banner waits, local cooldown and reward-source rules.
- UMP gate checks cover consent refusal, a retry after refusal, a retry after an error, and avoiding SDK initialization until consent allows requests.
- Synthetic API/database tests cover concurrent nonce issuance, forged signature rejection, simultaneous valid SSV callbacks with multiple nonces, duplicate callback after a server-instance restart, a UTC-midnight boundary, availability after 24 hours, concurrent ad-free claims, shared SSV/ad-free cooldown, Sandbox-vs-Production eligibility, and cancellation/refund reversal.
- API, mobile and shared-library typechecks pass. Shop integration fixtures verified the database is the local `heliumdb` test database and are cleaned up.
- No schema migration, game-save change, payment setting, AdMob setting, native build, upload or publication was made.

## Not verified
- Physical iPhone verification is still required for UMP form display and changes, real demo ad loading, interstitial timing, rewarded completion, and the full SSV round-trip.
- No real AdMob signed test callback was sent. The signature and race tests used a temporary generated key pair and local database; this does not prove AdMob's console URL or Google verifier-key delivery works end to end.
- AdMob's SSV callback URL and publisher/account configuration cannot be confirmed from source code. Confirm the exact callback above on the rewarded unit in the AdMob console.
- Backend changes have not been republished, so the new `/api/shop/ads/status` and `/api/shop/ads/ad-free-claim` behavior is not active on the public server yet.
- Cross-device limits do not span newly generated anonymous IDs. Supporting those safely requires a stable verifiable identity or an explicitly configured and implemented RevenueCat transfer/link flow; this task did not add accounts or that flow.
- The RevenueCat App Store bundle association is now confirmed as `dk.asstudio.footballclubinc`; Apple App ID `6840331126` was supplied by the owner but not independently read from App Store Connect.
- UMP message publication, AdMob app/store association and app-ads.txt verification still require the owner to check AdMob/Store settings.
- Tracking/ATT conclusion is based on the configured non-personalised requests and `NSPrivacyTracking=false`; review Google's current SDK disclosure and the App Store privacy answers before release. No ATT prompt is configured or needed while tracking remains off.
- The live-ad approval flag remains unset. No live ads or payments were enabled.
