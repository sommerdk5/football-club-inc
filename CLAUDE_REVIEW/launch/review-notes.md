# App Review notes and export compliance – Football Club Inc. 2.0.0 (DRAFT)

**Status:** draft. Nothing entered in App Store Connect. Every claim below was checked against code on `origin/claude/next-integration` @ `e3df801` (or the named WP branch where the feature is not merged yet). Lines marked **[verify in RC build]** depend on work that is not merged at the time of writing.

**Reused:** `CLAUDE_REVIEW/testflight/08-betalinger-raekkefoelge.md` §7 (on `next-integration`), `artifacts/club-empire/docs/payments-app-review-and-activation.md` §1 (App Review in sandbox, isolated test economy), `claude/testflight-plan:CLAUDE_REVIEW/09-app-store.md` (F-01…F-16), `claude/next-gen-design:CLAUDE_REVIEW/next-gen/plan/04-lanceringsplan.md` §4.8.

---

## 1. Text for ASC → App Review Information → Notes (paste-ready, English)

```
Thank you for reviewing Football Club Inc.

NO LOGIN
The game needs no account and no sign-in. Progress is saved on the device. A demo account is not required.

WHERE TO FIND IN-APP PURCHASES
Open the Business tab and choose "Club shop" (you can also tap the cash balance at the top of the screen). The shop offers:
- 5 consumable cash packs: Small, Club, Major, Elite and Empire Investment
- 1 non-consumable: Remove optional ads
Tap "Review" on a pack. A confirmation dialog shows the exact amount of in-game club cash and the App Store price before the Apple payment sheet opens. After the purchase, our server verifies the transaction with RevenueCat and the cash is added to the club, usually within seconds. If verification takes longer, the shop shows "Check secure receipt".

SANDBOX LABELS
The app reads the StoreKit environment. In the review/TestFlight sandbox the shop is labelled "Apple Sandbox" and the confirm button reads "Confirm test purchase". Sandbox purchases are kept in a separate test wallet. App Store customers see "Confirm purchase".

RESTORE PURCHASES
Same shop screen, card "Remove optional ads", button "Restore purchases". Restore applies to Remove Ads (non-consumable). Cash packs are consumables and cannot be restored; the app says so next to the button.

ADS
Ads are served by Google AdMob, non-personalised only. In the EEA/UK, Google's consent form (UMP) is shown before any ad is requested. The app does not track users and does not show the App Tracking Transparency prompt.
- An interstitial can appear at most once after every second senior league match, only at a natural pause (never during a purchase). Senior league matches start only after the club has built a full senior team, so it may not occur during a short review session.
- An optional rewarded "Sponsor message" (shop, bottom card) gives a small cash bonus once every 24 hours.
In the sandbox environment the app uses Google's test ad units, so ads are labelled "Test Ad". Live ads are used only on App Store installs.
Remove Ads stops the interstitials, and the sponsor bonus can then be collected without watching an ad.

OFFLINE
No matches are played while the app is closed. When you return, the club receives up to 2 hours of income minus running costs, shown in a "Welcome back" summary.

PRIVACY
Settings (gear icon) > Privacy policy. Ad privacy choices are available in the shop's Sponsor message section when Google requires them.

Contact during review: <owner fills in name / phone / e-mail in the ASC contact fields>
```

Length: 2,509 characters (ASC field limit 4,000). Re-count after the owner edits.

## 2. Claim-by-claim verification

| # | Claim | Evidence | Status |
|---|---|---|---|
| 1 | No login / no account | Anonymous shop session: server creates a random wallet `ce_<UUID>` + token on first shop use (`api-server/src/routes/shop.ts:509-517`); client stores it per API origin (`game/shopSessionCore.ts:1-25`). No sign-in UI anywhere. | Verified |
| 2 | Shop in Business → "Club shop" | `app/(tabs)/business.tsx:48-49` (segment labels Stadium / Training ground / Club shop). | Verified |
| 3 | Shop from cash balance | `components/ui.tsx` on WP06 branches, flag `nav.shopFromBalance` (A-NAV-10). | **[verify in RC build]** – delete the parenthesis if the flag is off |
| 4 | 5 consumables + 1 non-consumable, product IDs | `components/revenueCatProducts.ts:1-33`; names `lib/api-zod/src/shop.ts:1-30`. | Verified |
| 5 | Exact cash + price shown before Apple sheet | Quote is locked server-side first (`POST /shop/quotes`), dialog shows `formatExactClubCash` + `{storeName} price` (`CashShop.tsx` modal, l. 640-670). | Verified |
| 6 | Credited after server verification; "Check secure receipt" | `shopApi.ts` sync, `CashShop.tsx` `pendingVerification` → button "Check secure receipt". | Verified |
| 7 | Sandbox labels | `storeName` = "Apple Sandbox"; confirm title "Confirm sandbox purchase", button "Confirm test purchase" unless `apple_live` (`CashShop.tsx:89-97, 641, 660-665`). | Verified |
| 8 | Reviewers can buy in sandbox | `appleSandboxEnabled = EXPO_PUBLIC_ENABLE_APPLE_SANDBOX !== 'false'` (default ON, `CashShop.tsx:56-62`); mode `apple_sandbox` needs StoreKit `AppTransaction.environment == sandbox`, the iOS RevenueCat key, and server `/shop/status` `schemaReady:true` and `sandboxTestEconomy !== false` (`CashShop.tsx:149-182`). Otherwise the shop is `disabled` with **no buy and no restore button** (`CashShop.tsx:452-462`) → 2.1 rejection risk. | Verified in code; **depends on runbook steps 2–4** (prod server migrated, sandbox webhook to prod, build env) |
| 9 | Isolated test wallet | Server binds each wallet to the environment of its first verified purchase; sandbox events never reach a PRODUCTION wallet (`docs/payments-app-review-and-activation.md` §1.1). | Verified (docs + tests named there; tests not re-run in this task) |
| 10 | Restore location and scope | `CashShop.tsx` card "Remove optional ads" → `testID="restore-purchases"` "Restore purchases"; text "Restore applies to ad removal, a non-consumable purchase. Club cash packs cannot be restored." | Verified |
| 11 | AdMob, non-personalised, UMP before ads | `ads.ts:13` `requestNonPersonalizedAdsOnly: true`; `gatherConsent()` before `initialize()`, refusal never initializes the SDK (`ads.ts:62-80`, `adConsent.ts`). | Verified |
| 12 | No tracking / no ATT | No `requestTrackingPermissions`/`NSUserTrackingUsageDescription` anywhere; `app.json` `NSPrivacyTracking: false`, empty tracking domains. | Verified |
| 13 | Interstitial ≤ once per 2 senior matches, natural pause, never during purchase | `adPolicy.ts` `INTERSTITIAL_EVERY_SENIOR_MATCHES = 2`, `interstitialDecision` waits for app active, banner closed, no purchase/rewarded, 4 s idle. Ad-free skips. | Verified |
| 14 | Senior matches only after full senior team | `engine.ts:289-298` `leagueEligibility`; matches only when eligible and online (`engine.ts:647-649`). | Verified |
| 15 | Rewarded sponsor message, once per 24 h | `adPolicy.ts` `SPONSOR_MESSAGE_COOLDOWN_MS = 24h`; reward `TEST_AD_REWARD_CASH = 20` (`lib/api-zod/src/shop.ts:55`). | Verified |
| 16 | Test ad units in sandbox | `liveAdsApproved()` requires non-DEV, `EXPO_PUBLIC_ADMOB_LIVE_ADS === 'true'` **and** StoreKit `production` (`adPolicy.ts`, `ads.ts` `getLiveAdsEnabled`). Review installs are sandbox → Google demo units. | Verified. **Risk:** the shop also shows "Test ads only. No live ads are enabled in this build." (`SponsorMessage.tsx:278`), which was inaccurate for the release binary (09-app-store F-04). **Fixed on `claude/launch-fixes`**: the line is now hidden in production builds; the 2.0.0 build must include that commit. |
| 17 | Remove Ads: no interstitials, bonus without ad | `InterstitialPacer.tsx` skips when ad-free; `sponsorMessageMode` → `collect_ad_free`. | Verified |
| 18 | No matches offline; ≤ 2 h offline income minus costs | `engine.ts:627-686` (`MAX_OFFLINE_SECONDS = 7200`, matches only `!offline`); card "Welcome back" (`index.tsx:76-90`). | Verified (RC); "Since you left" card restyle in WP15 must keep A-UX-38 |
| 19 | Settings gear → Privacy policy | `app/(tabs)/more.tsx` on `claude/wp06-hooks` (`testID="privacy-policy"`), behind flag `settings.privacyPolicy`, URL `game/contracts/privacy.ts`. | **[verify in RC build]** – flag must be ON and the page published, else 5.1.1(i) risk |
| 20 | Ad privacy choices in Sponsor message section | `SponsorMessage.tsx:279-287`, shown only when UMP says required. Not in Settings (WP04 recommendation not implemented). | Verified (placement is weaker than the policy wording "privacy settings" – see privacy.md) |

## 3. Things that would still make the reviewer's experience fail (pre-submission checks)

1. **Shop `disabled` in review** if the build has no `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`, or the production API is unreachable / not migrated (`schemaReady:false`), or `SANDBOX_TEST_ECONOMY=off`. Then neither purchase nor restore is visible (claim 8). → Runbook steps 1, 3, 5.
2. **Purchases stuck "pending verification"** if RevenueCat has no *Sandbox* webhook pointing at the production API (`payments-app-review-and-activation.md` §1.4.2). → Runbook step 3.
3. **Remove Ads not granted** if RevenueCat "Sandbox Testing Access" is not "Anybody" (§1.4.1).
4. **IAPs not attached to the version** in ASC (first IAP submission must go with a binary). → Runbook step 7.
5. **Privacy policy still "Draft"** at the URL. → `privacy.md`.
6. "Test ads only. No live ads are enabled in this build." (claim 16) – hidden in production builds by `claude/launch-fixes`; reviewers still see Google's "Test Ad" label in sandbox, which the review note explains.

## 4. Export compliance (encryption)

**Recommended ASC answer:** the app uses encryption only for HTTPS via Apple's operating system → choose **"None of the algorithms mentioned above"** (i.e. no proprietary and no non-OS standard algorithms) → no documentation needed. Equivalent build key: `ITSAppUsesNonExemptEncryption = NO`.

Reasoning (code-checked):
- The client's own network traffic is `fetch` over HTTPS to the game API (`components/shopApi.ts:75-90`, `components/gameClock.ts:24`), which uses the OS networking stack (URLSession/ATS).
- No crypto library in the client: grep for `crypto|sha256|encrypt|aes|tweetnacl` in `app/ components/ context/ hooks/ game/ lib/apple-store-environment` returns nothing; the only native module (`lib/apple-store-environment/ios/*.swift`) imports `ExpoModulesCore` and `StoreKit` only. Signature verification (`verifySignature`) runs on the server, not in the app.
- Third-party SDKs: Google Mobile Ads and RevenueCat communicate over HTTPS using Apple's networking; StoreKit is Apple's own. These are within "encryption within Apple's operating system"/authentication exemptions. (Not inspected at binary level.)
- `ITSAppUsesNonExemptEncryption` was not set on `next-integration` (09-app-store F-10). **`claude/launch-fixes` adds `ios.config.usesNonExemptEncryption: false`** (→ `ITSAppUsesNonExemptEncryption = false` in Info.plist, checked with `expo config --type introspect`), so ASC should not ask at upload when the build includes it.
- Distribution in France: no separate French declaration is needed when only exempt encryption is used (owner to confirm in the ASC dialog if it asks).

## 5. Other review-sensitive points (no action in this task)

| Item | Note |
|---|---|
| "Paused" shop for real users before activation | Between Apple approval and the owner's activation (runbook step 9), production installs show "Live purchases are paused" (`apple_read_only`). With **Manual release** no customer sees this. Do not choose automatic release. |
| iPad | `supportsTablet: false` → iPhone-only; Apple may still test on iPad in compatibility mode. Check layout once in the iPad simulator if possible. |
| Server dependency | Shop/sponsor need `club-empire.replit.app`; the game itself plays offline (`gameClock.ts` falls back to device time). |
| Build/version | `app.json` is still `1.2.0` / build `7` on `next-integration`. Highest uploaded build = 7 (owner); TF-A = 8, so the RC/release build for 2.0.0 needs ≥ 9 (or the next unused number). |
