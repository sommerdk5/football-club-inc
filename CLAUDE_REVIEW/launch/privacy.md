# Privacy – App Privacy label and privacy policy for Football Club Inc. 2.0.0 (DRAFT)

**Status:** draft. Not entered in App Store Connect, **not published anywhere**. Legal review is the owner's responsibility; this is not legal advice.
**Code base checked:** `origin/claude/next-integration` @ `e3df801` (client `artifacts/club-empire`, server `artifacts/api-server`, schema `lib/db/src/schema/club-shop.ts`), plus WP06/WP04 branches where noted.
**Reused:** `claude/wp04-flags-config:CLAUDE_REVIEW/impl/wp04-privatliv.md` (A-TEK-30–32), `claude/wp04-flags-config:artifacts/club-empire/game/contracts/privacy.ts`, `artifacts/club-empire/docs/admob-ios.md` (owner's AdMob notes incl. Google's disclosure list), `claude/testflight-plan:CLAUDE_REVIEW/09-app-store.md` (F-03, F-06, F-14).

**Could not be read in this session:** the existing policy draft at `https://as-studio.dk/footballclubinc/privacy.html` and Google's page `https://developers.google.com/admob/ios/privacy/data-disclosure` (both hosts are outside this session's allowed network; DNS failed). The policy text in §4 is therefore written fresh from the code and from what `docs/admob-ios.md` says the hosted draft covers ("mentions AdMob, non-personalised ads, consent, Apple and RevenueCat"). The owner should merge it with the hosted draft rather than overwrite blindly.

---

## 0. Open questions for the owner (answer before publishing)

1. **Controller identity:** legal name, address, CVR number and a contact e-mail for privacy requests (placeholders in §4).
2. **Replit hosting logs:** does the Replit deployment (or its provider) keep HTTP access logs with IP addresses, and for how long? Our own app logs do not record IPs (see §1.3), but the platform's may. Affects §4 "Server logs".
3. **Retention period** for shop records (wallet ID, transaction IDs, amounts, refund events). Today nothing is deleted automatically. Proposal: keep while needed to deliver and handle refunds, at most 5 years, then delete or anonymise. Confirm or give your period.
4. **Deletion requests:** players have no account and cannot see their shop ID in the app. Accept "delete everything linked to my purchases" by asking for the Apple order ID / transaction date, and look the wallet up by `transaction_id`? (Apple's account-deletion rule 5.1.1(v) does not apply – there are no accounts.)
5. **Google's disclosure list:** confirm the AdMob rows in §2 against Google's current page (link above) on the day you fill in ASC; `docs/admob-ios.md` step 5 is the only source used here.
6. **"Linked to you"**: accept the recommendation "not linked" for the random shop ID and purchase history (RevenueCat's guidance for anonymous app user IDs), or choose the conservative "linked" answer (see §2.3)?
7. **Minimum age statement** in the policy: the game is not directed at children; state "not directed to children under 13" (or 16 for consent in Denmark/EU)? Ties in with the age rating (13+ while the "Beer" stall item exists, `appstore-metadata.md` §8).
8. **Ad privacy choices placement:** the policy may only say "available in the app" if the button is reachable. Today it is in Shop → Sponsor message, and only when Google says it is required (`SponsorMessage.tsx:279-287`); it is not in Settings. Keep the policy wording as in §4 (which names that place), or ask for a Settings entry (code change)?
9. **Publication:** policy URL must be live and without "Draft" before submission (16 Dec) **and** the in-app flag `settings.privacyPolicy` must be ON in the 2.0.0 build (A-TEK-30). Confirm both.
10. **RevenueCat Test Store key in `.replit`** (plan/04 §3.3 / 07 R10): rotated or removed? Not a privacy-label item, but part of "no secrets exposed" before launch.

---

## 1. What the app actually collects (code inventory)

### 1.1 Client network calls (`artifacts/club-empire`)

| Call | Data sent | File |
|---|---|---|
| `GET https://<EXPO_PUBLIC_DOMAIN>/api/healthz?clock=<ms>` | device time in ms (query), standard HTTP headers | `components/gameClock.ts:20-30` |
| `POST /api/shop/session` | nothing (server returns random `appUserId` `ce_<UUID>` + token) | `api-server/src/routes/shop.ts:509-517` |
| Other `/api/shop/*` (status, quotes, credits, adjustments, ads nonce/status/ad-free claim) | bearer token, `appUserId`, product ID, store environment (`sandbox`/`production`), reference income rate, app version header `x-club-empire-app-version` | `components/shopApi.ts:60-95` |
| RevenueCat SDK (`react-native-purchases` 10.16.1) | configured with `appUserID = ce_<UUID>` (`CashShop.tsx:219-225`); SDK sends purchases/receipts and SDK/device metadata to RevenueCat | `CashShop.tsx` |
| Google Mobile Ads SDK + UMP (`react-native-google-mobile-ads` 17.4.0) | per Google's SDK; requests are non-personalised (`ads.ts:13`), `maxAdContentRating PG`, not child-directed (`ads.ts:49-53`), `delayAppMeasurementInit: true` (`app.json`) | `components/ads.ts`, `adConsent.ts` |
| Safari link to privacy policy (WP06, behind flag) | none by the app | `claude/wp06-hooks:app/(tabs)/more.tsx` |

Not present (grep on `package.json` and source): no analytics SDK, no crash-reporting SDK, no Firebase, no push notifications, no Game Center, no Sign in with Apple, no location/camera/photos/contacts APIs (`expo-location`/`expo-image-picker` are no longer in `package.json`), no ATT request, no IDFA. Game save, club name, colours and crest stay in local AsyncStorage (`game/savePersistence.ts`) and are never uploaded; save export (test builds only) must omit identifiers (`SAVE_EXPORT_FORBIDDEN_FIELDS`, A-TEK-32).

### 1.2 Server storage (`lib/db/src/schema/club-shop.ts`, PostgreSQL on Replit)

| Table | Personal-ish fields | Purpose |
|---|---|---|
| `club_empire_shop_wallets` | `app_user_id` (random `ce_<UUID>`), `token_hash`, `created_at`, `environment` | anonymous wallet |
| `club_empire_shop_quotes` | wallet ID, product ID, cash amount, timestamps | locked price/reward quote |
| `club_empire_shop_transactions`, `…_webhook_events` | event/transaction IDs (Apple via RevenueCat), wallet ID, product, amount, event type, environment, store, app ID, times, `purchaser_key` | deliver purchases exactly once, refunds |
| `…_ad_claims`, `…_ad_nonces` | AdMob SSV `transaction_id`, wallet ID, reward day, nonce | rewarded-ad bonus once per day |
| `…_adjustments` | refund clawback/restoration per transaction | refunds |
| `…_ad_free_owners`, `…_ownership_transfers` | purchaser key (`ENV:original_transaction_id`), current/original wallet IDs, times | Remove Ads ownership after restore |
| `…_activation`, `…_webhook_health`, `…_webhook_secrets` | `activated_by` (owner-entered free text), times | operations; no player data |

No name, e-mail, phone, address, IP address, IDFA/IDFV or location is stored in the database.

### 1.3 Server logs

- HTTP request log (`pino-http`) records only request id, method, path without query, and status (`api-server/src/app.ts:22-39`) – **no IP, no headers, no body**.
- The rate limiter keys an in-memory map by client IP (`middlewares/rate-limit.ts:62, 180`) – never persisted; lost on restart.
- A one-time "Client IP derivation" log records the *shape* of the forwarding chain, not addresses (`app.ts:42-52`).
- Business logs (e.g. refund-abuse flag, webhook warnings) can contain wallet IDs and transaction IDs (`routes/shop.ts:1115, 1544`).
- Platform logs at Replit: unknown (Q2).

## 2. App Privacy "nutrition label" – recommended answers

### 2.1 Tracking

**"Do you or your third-party partners use data for tracking?" → No.**
- No ATT prompt, no `NSUserTrackingUsageDescription`, `NSPrivacyTracking: false`, `NSPrivacyTrackingDomains: []` (`app.json`); all ad requests `requestNonPersonalizedAdsOnly: true` (`ads.ts:13`); IDFA is never requested.
- Caveat (09-app-store F-06): Google's SDK manifest must not contradict this; run Xcode → Generate Privacy Report on the RC archive and keep the result.
- If personalised ads are ever wanted: ATT prompt + `NSUserTrackingUsageDescription` + label change first.

### 2.2 Data collected (all "Not used to track you")

| Apple category → type | Collected by | Purposes to tick | Linked to user? (recommended) |
|---|---|---|---|
| **Purchases → Purchase History** | Developer server + RevenueCat | App Functionality, Analytics (RevenueCat's guidance requires both) | **No** (anonymous random ID, no contact data) – see 2.3 |
| **Identifiers → User ID** | Developer server + RevenueCat (`ce_<UUID>` as RevenueCat App User ID) | App Functionality | **No** – see 2.3 |
| **Identifiers → Device ID** | Google Mobile Ads SDK | Third-Party Advertising, Analytics *(per Google's list – confirm, Q5)* | per Google's guidance (Q5) |
| **Location → Coarse Location** (IP-derived) | Google Mobile Ads SDK | Third-Party Advertising, Analytics *(confirm)* | per Google's guidance |
| **Usage Data → Product Interaction** | Google Mobile Ads SDK | Third-Party Advertising, Analytics *(confirm)* | per Google's guidance |
| **Usage Data → Advertising Data** | Google Mobile Ads SDK | Third-Party Advertising, Analytics *(confirm)* | per Google's guidance |
| **Diagnostics → Crash Data, Performance Data, Other Diagnostic Data** | Google Mobile Ads SDK (and possibly RevenueCat SDK diagnostics – confirm) | Analytics, App Functionality *(confirm)* | No |

Source for the Google rows: `docs/admob-ios.md` step 5 ("device ID, product interaction, advertising data, crash and performance data, and coarse location. Mark it 'not used for tracking'"). Source for RevenueCat rows: RevenueCat docs "Apple App Privacy" (fetched 2026-12-05): purchase history with Analytics + App Functionality; "User ID" when using a custom app user ID; "Device ID" only for ad-identifier integrations (none used); linked = "No" with anonymous IDs not tied to contact information.

**Not collected (answer "No"):** contact info, health, financial info (Apple processes payment; we never see card data), precise location, sensitive info, contacts, user content (club name/crest stay on device), browsing/search history, other data.

The time-check request and the transient IP used for rate limiting are processed in real time and not retained by our code, so they are not "collected" under Apple's definition (subject to Q2).

### 2.3 Linked vs. not linked

Apple treats data as "linked" when it is tied to the user's identity (account, contact details, device-level identifiers usable to identify). Our `ce_<UUID>` is random, created per install/store environment, never combined with name/e-mail/IDFA, and the user cannot be contacted through it. RevenueCat's guidance for this setup is "No". Conservative alternative (Q6): mark Purchase History and User ID as "Linked to you" – no feature impact, only the label.

## 3. Consistency checks before publishing

| Check | Today | Needed |
|---|---|---|
| In-app link to policy (5.1.1(i)) | Implemented on WP06 (`more.tsx` → Settings, flag `settings.privacyPolicy`, default OFF until published) | Flag ON in 2.0.0 build; URL live |
| Policy URL in ASC | – | `https://as-studio.dk/footballclubinc/privacy.html` (same as `game/contracts/privacy.ts`) |
| Policy wording vs. UMP placement | Hosted draft reportedly says "through the app's privacy settings" (`docs/admob-ios.md`) | Use §4 wording (Shop → Sponsor message) or add a Settings entry (Q8) |
| Privacy manifest | `app.json` app-level manifest pinned by `game/contracts-flags.check.ts` (A-TEK-31) | Xcode Privacy Report on RC archive |
| AdMob GDPR message | Not verified (09-app-store, 06-monetization (b)7) | Published in AdMob Privacy & messaging before live ads (runbook) |

## 4. Privacy policy – updated text, ready for owner review (NOT published)

```markdown
# Privacy Policy – Football Club Inc.

Last updated: <DATE OF PUBLICATION>

This policy explains what information is processed when you play Football Club Inc. ("FC Inc.", "the game") on iPhone. The game is published by <LEGAL NAME>, <ADDRESS>, <CVR NO.> ("we", "us"). Contact: <PRIVACY E-MAIL>.

## Summary
- You do not need an account. We never ask for your name, e-mail address or phone number.
- Your club and game progress are stored only on your device.
- We store an anonymous shop ID and records of your in-app purchases so that we can deliver them exactly once and handle refunds.
- Ads are provided by Google AdMob. We only request non-personalised ads, and we do not track you across other companies' apps or websites.

## 1. Information stored on your device
Your save game (club name, colours, crest, players, finances and history) is stored locally on your iPhone. It is not sent to us. If you delete the app, this data is deleted. Purchased club cash is part of your save game and cannot be restored after the app is deleted; Remove Ads can be restored with "Restore purchases".

## 2. In-app purchases
Payments are handled by Apple. We never receive your payment card or Apple Account details.
When you first open the shop, our server creates a random shop ID (for example "ce_" followed by random characters) and a secret token that is stored on your device. This ID is also used as the customer ID at RevenueCat, the service we use to receive purchase confirmations from Apple.
For each purchase or refund we store: the shop ID, the product, the amount of club cash, Apple's transaction identifiers, whether it was a test (sandbox) or real purchase, and the relevant dates. For the optional sponsor reward we store the ad reward's transaction identifier and the day it was claimed.
Purpose and legal basis: delivering what you bought exactly once, restoring Remove Ads, handling refunds and preventing abuse (performance of a contract, GDPR art. 6(1)(b), and our legitimate interest in preventing fraud, art. 6(1)(f)).
RevenueCat, Inc. (USA) processes purchase data on our behalf: https://www.revenuecat.com/privacy

## 3. Advertising (Google AdMob)
The game shows an ad after some league matches and offers an optional rewarded "sponsor message". Ads are provided by Google AdMob (Google Ireland Limited / Google LLC).
- We request non-personalised ads only. We do not ask for permission to track you, and we do not use your device's advertising identifier (IDFA).
- If you are in the EEA, the UK or Switzerland, Google's consent form is shown before any ad is requested. If you do not consent, no ads are requested. You can change your choice in the game's Shop, section "Sponsor message", button "Ad privacy choices" (shown when your region requires it).
- Google may process information such as an app-specific device identifier, your approximate location derived from your IP address, ad interactions and diagnostic data to serve, limit and measure ads and to prevent fraud. Google acts under its own terms: https://policies.google.com/technologies/partner-sites and https://policies.google.com/privacy
- When you finish a rewarded ad, Google sends our server a confirmation containing your shop ID so we can add the reward once.
- "Remove optional ads" (one-time purchase) stops the ads shown between matches.

## 4. Server and logs
The game contacts our server (hosted by Replit, Inc., USA) to check the time and for shop functions. Your IP address is used briefly to deliver the response and to limit abusive request rates; our application does not store it. Our application logs record the type of request and its result, and for shop events the shop ID and transaction identifiers. <HOSTING PROVIDER LOG RETENTION – owner to confirm>

## 5. What we do not do
We do not use analytics or crash-reporting services of our own, do not collect contacts, photos, precise location or health data, do not sell personal data, and do not offer chat or sharing of user content.

## 6. Retention
Shop and purchase records are kept as long as needed to deliver purchases and handle refunds and disputes, and at most <N> years, after which they are deleted or anonymised. Data on your device stays until you delete the app or reset your club.

## 7. International transfers
RevenueCat, Google and Replit may process data in the USA. Transfers rely on the EU–US Data Privacy Framework where the recipient is certified, or on the European Commission's Standard Contractual Clauses.

## 8. Children
The game is not directed at children under <13/16>. We do not knowingly collect personal data from children. Ads are not marked as child-directed and are limited to Google's "PG" content rating.

## 9. Your rights
You have the right to access, rectify and erase your data, to restrict or object to processing and to data portability. Because we do not know who you are, please include your Apple order ID or the date and product of your purchase so we can find the related shop records. Contact <PRIVACY E-MAIL>. You may complain to the Danish Data Protection Agency (Datatilsynet, www.datatilsynet.dk).

## 10. Changes
We will update this page and the "Last updated" date if the game's data practices change, for example before adding new services.
```

Notes for the owner:
- Section 3's "Ad privacy choices" location must match the shipped build (Q8).
- Section 8: the PG limit is set in code (`ads.ts:49-53`); if the app is rated 4+ consider "G" (code change).
- Remove the explicit Replit/RevenueCat/Google entity details if the hosted draft already lists them differently – keep one source of truth.
