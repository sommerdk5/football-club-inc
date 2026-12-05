# Production readiness runbook – 2.0.0 approval package (14–15 Dec 2026) (DRAFT)

**For:** the owner. **Every step marked [EJER] needs your explicit "ja" (BESLUTNINGSLOG "Bred godkendelse …": production deploy, DB activation record, live purchases, AdMob live, RevenueCat/AdMob/ASC changes, submission and release).** No agent performs any of these steps; this file only orders them.
**Targets:** submit to App Review **≤ 16 Dec**, manual release **20 Dec**.
**Code reference:** `origin/claude/next-integration` (contains the security fix `e8ef33d` on top of RC 1.2.0 `390eac2`).

This runbook does not copy existing runbooks; it orders them and adds what is new for 2.0.0. References use `branch:path`.

| Short ref | Document |
|---|---|
| **R-11** | `claude/testflight-plan:CLAUDE_REVIEW/testflight/11-database-backup-migration-rollback.md` (backup, migration 0001+0002, verification, rollback) |
| **R-14** | `claude/next-integration:CLAUDE_REVIEW/testflight/14-ejer-vejledning.md` (owner guide: RevenueCat settings, webhooks, DB, build, activation) |
| **R-08** | `claude/next-integration:CLAUDE_REVIEW/testflight/08-betalinger-raekkefoelge.md` (phases E–G, go/no-go) |
| **R-PAY** | `claude/next-integration:artifacts/club-empire/docs/payments-app-review-and-activation.md` (§1.4 RevenueCat requirements, §3 five switches) |
| **R-MIG** | `claude/next-integration:artifacts/club-empire/docs/payments-migration-runbook.md` (§9 migration 0002) |
| **R-SEC** | `claude/next-integration:CLAUDE_REVIEW/security/01-rate-limit-cors.md` §6–7 and `claude/wp04-flags-config:CLAUDE_REVIEW/impl/wp04-deploy-forberedelse.md` |
| **R-ADS** | `claude/next-integration:artifacts/club-empire/docs/admob-ios.md` ("Manual owner steps") |
| **R-REL** | `claude/next-integration:CLAUDE_REVIEW/testflight/06-release-candidate-plan.md` (build-env and server-env tables) |

---

## 0. Preconditions (go/no-go before anything external)

| # | Check | Go if |
|---|---|---|
| 0.1 | RC build candidate (2.0.0) frozen; T1/T2/review green; owner iPhone P0 on TF-A/RC done | Godkendelsespakke shows green (MASTER §11) |
| 0.2 | Staging sandbox purchase test of the RC against `fci-staging` (A-TEK-41/42; staging approved until 31.12.2026) incl. security-fix checks R-SEC §6 steps 1–5 | All green |
| 0.3 | Owner has: Replit access (prod Repl + Secrets + Deployments history), RevenueCat dashboard, AdMob console, ASC (Account Holder/Admin for agreements), Apple Developer | – |
| 0.4 | Privacy policy final text approved (`privacy.md` §0) and ready to publish | – |

## 1. [EJER] Production database backup + migrations (if not already done)

1. Determine what production runs today (R-REL config table: "PROD_SHA sandsynligvis `72d8c66…`"; R-11 §0). If 0001 and 0002 are already applied, skip to step 2.
2. Follow **R-11 §1–§4** (snapshot backup, checksums, restore test) – unchanged.
3. **R-11 §5** + **R-14 §4**: apply `0001.up.sql` then `0002.up.sql` (`-v ON_ERROR_STOP=1`, `lock_timeout 5s`), files from the approved SHA (`git show <SHA>:lib/db/migrations/<file>`), record sha256.
4. Verify **R-11 §6.1/§6.3**: `SELECT count(*) FROM club_empire_shop_activation;` = 0; schema diff empty.

**Rollback:** R-11 §7 (mildest first; backend rolled back before any `down`; `0002.down.sql` only after export – it also removes any activation record).

## 2. [EJER] Production server deploy (API incl. security fix `e8ef33d`)

Content of `e8ef33d`: rate limiter keyed by trusted-proxy client IP (`TRUST_PROXY_HOPS`, default 1; optional `TRUST_PROXY_CIDRS`), bounded limiter (evicts instead of failing open), CORS allowlist `CORS_ALLOWED_ORIGINS` (default empty = no browser origins; native app and webhooks send no `Origin`). Files: `artifacts/api-server/src/app.ts`, `src/middlewares/cors.ts`, `src/middlewares/rate-limit.ts` + tests.

1. In the production Repl: check out the approved SHA of `claude/next-integration` (or `main` after the RC merge), `git status` clean.
2. Secrets: **do not** add `TRUST_PROXY_*` or `CORS_ALLOWED_ORIGINS` unless staging showed it was needed (R-SEC §6 step 3 – copy the exact staging values). **Do not touch** `ENABLE_APPLE_PRODUCTION_PURCHASES`, `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`, `SANDBOX_TEST_ECONOMY` yet.
3. Publish (Replit Deployments).
4. Verify (owner's own terminal):
   - `GET https://club-empire.replit.app/api/healthz` → 200.
   - `GET …/api/shop/status` → `schemaReady:true`, `webhookConfigured:true`, `appleProductionPurchasesEnabled:false`, `productionPurchasesBlockedReason:"flag_off"`, `sandboxTestEconomy:true` (R-08 §7 step 2).
   - Deployment log line `"Client IP derivation"`: `derivedIp: "public"`, `derivedIsSocket: false` (R-SEC §6).
   - Watch 429 rate and shop errors for the first hour.
5. **[EJER – separate approval] RevenueCat Test Store key in `.replit`** (plan/04 §3.3, 07 R10; owner: "probably still there"). Steps: (a) in RevenueCat, rotate/revoke the Test Store API key; (b) remove the value from `.replit` (and from Git history only if you decide so – rewriting history needs its own approval); (c) keep any new Test Store key only in local/dev secrets, never in the repo. **Risk if left:** anyone with repo access can drive Test Store purchases into wallets of whatever API the key's RevenueCat app sends webhooks to; the server never credits Test Store events to PRODUCTION wallets (`shop.ts:379-388`, sandbox isolation), so real money and production wallets are not at risk, but test-economy abuse, webhook noise and log pollution are. The 2.0.0 release build must not contain `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY` (step 5). **Rollback:** re-issue a key in RevenueCat for dev use.

**Rollback:** limiter off with `SHOP_RATE_LIMIT_SESSION_MAX=0` + `SHOP_RATE_LIMIT_QUOTE_MAX=0`; adjust `TRUST_PROXY_*`; or redeploy the previous build from Replit's deployment history (R-SEC §7). DB stays migrated (0001/0002 are additive; the old server ignores the new columns per R-11).

## 3. [EJER] RevenueCat – sandbox path for App Review (before submission)

Per **R-PAY §1.4** and **R-14 §2–3** (look, change only if wrong):
1. Project → Sandbox Testing Access = **Anybody**.
2. Restore behaviour = **Transfer to new App User ID**.
3. A **Sandbox** webhook to the **production** API `https://club-empire.replit.app/api/shop/webhook/revenuecat` (app `app70ace5ecfe`) with events `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed`, `transfer`, secret = prod `REVENUECAT_WEBHOOK_SECRET`. ("Send test event" → `{"received":true,"test":true}`.) If the existing sandbox webhook only points to staging, add a second one (R-PAY §1.4.2).
4. Offering `club_empire_cash` with the 6 packages; entitlement `ad_free` ↔ `dk.asstudio.footballclubinc.remove_ads` (`revenueCatProducts.ts`).

**Rollback:** delete/disable the added sandbox webhook (affects only sandbox purchases); emergency stop for all sandbox purchases: `SANDBOX_TEST_ECONOMY=off` on the API (R-PAY §1.1).

## 4. [EJER] AdMob – live ad configuration (before the release build is made)

Live ads are compiled in: they need `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` **at build time** and StoreKit environment `production` at runtime (`components/adPolicy.ts` `liveAdsApproved`, `components/ads.ts` `getLiveAdsEnabled`). There is **no server kill-switch for ads** (A-BEV-03).

1. Confirm in the AdMob console that the iOS app `ca-app-pub-9821583598062006~3746399116` and the units in code exist and are active: interstitial `ca-app-pub-9821583598062006/6180990767`, rewarded `ca-app-pub-9821583598062006/1942362858` (`adPolicy.ts:5-11`).
2. app-ads.txt: `google.com, pub-9821583598062006, DIRECT, f08c47fec0942fa0` (`docs/app-ads.txt`) hosted at `https://as-studio.dk/app-ads.txt`, developer website in ASC = `https://as-studio.dk`; AdMob shows "verified" (R-ADS steps 1–3).
3. Privacy & messaging: GDPR message **published** for this app (R-ADS step 4). Without it UMP shows nothing in the EEA and ads may not serve.
4. Rewarded SSV callback URL = `https://club-empire.replit.app/api/shop/webhook/admob` (route `routes/shop.ts:1461`) – confirm in the rewarded unit's settings.
5. Register the owner's test device(s) before installing the App Store build (R-ADS step 7) to avoid invalid traffic on own clicks.
6. Optional (code change, owner decision): full Google SKAdNetwork list in `app.json` (R-ADS step 6; today only `cstr6suwn9`).
7. Payments profile/tax info in AdMob complete (needed for payouts, not for serving).

**Rollback:** an App Store binary with live ads cannot switch to test ads remotely. Options: pause/remove the ad units in AdMob (ads stop filling; the app keeps working, interstitials simply do not load) or ship an expedited update. Consent issues: unpublish/adjust the UMP message.

## 5. [EJER] Release build 2.0.0

Owner decision: **build with EAS from the owner's PC** using a new `production` profile. Today `eas.json` has only `staging-a` (`EXPO_PUBLIC_DOMAIN=fci-staging.replit.app`, test-save import ON) – **it must not be used for the App Store build** (the `app.config.js` guard rejects test-save outside the test profiles).

**Plan for the `production` profile (to be added in a reviewed PR, not created here):**
```json
"production": {
  "distribution": "store",
  "credentialsSource": "local",
  "autoIncrement": false,
  "pnpm": "10.26.1",
  "env": {
    "EXPO_PUBLIC_DOMAIN": "club-empire.replit.app",
    "EXPO_PUBLIC_ADMOB_LIVE_ADS": "true",
    "EXPO_PUBLIC_REVENUECAT_IOS_API_KEY": "<same appl_ key as staging-a>",
    "EXPO_PUBLIC_FCI_FLAGS": "<flag list from the RC godkendelsespakke>"
  }
}
```
plus `"submit": { "production": { "ios": { "ascAppId": "6840331126" } } }`. Deliberately absent: `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT`, `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`, `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=false`. Command on the owner's PC: `eas build -p ios --profile production`, then `eas submit -p ios --profile production` (signing as in `19-egen-signering.md`/`21-testflight-upload.md`). A guard/check should assert the profile's domain is exactly `club-empire.replit.app` and that no test keys are present.

| Item | Value |
|---|---|
| `app.json` `expo.version` | `2.0.0` (today `1.2.0`) |
| `ios.buildNumber` | highest uploaded = 7 (owner), TF-A = **8** → RC/release **9** or the next unused number |
| `EXPO_PUBLIC_DOMAIN` | `club-empire.replit.app` **exactly** (R-08 Gate 3 pt. 2 – only this host adopts the legacy v1 shop session) |
| `EXPO_PUBLIC_ADMOB_LIVE_ADS` | `true` (step 4 approved) |
| `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` | unset or `true` – **never `false`**, else App Review cannot buy |
| `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` | the `appl_…` app key |
| `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`, `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` | **unset** |
| Feature flags compiled ON (WP04 register, `EXPO_PUBLIC_FCI_FLAGS`) | at least `settings.privacyPolicy` (only after the policy is published), `brand.shortName` ("FC Inc."), `nav.shopFromBalance`, `shop.minutesOfIncome`, plus the Part A flags approved for launch – list to be fixed in the RC godkendelsespakke |
| Icon | A3c2 crown with 3 points (`claude/design-team:CLAUDE_REVIEW/design/I-ikon/png/A3c2-krone-3takker*.png`), 1024 master, no alpha, dark/tinted variants |
| Included via `claude/launch-fixes` | `ios.config.usesNonExemptEncryption: false`; "Beer" → "Lemonade" (needed for 4+); "Test ads only…" hidden in production; AdMob max ad content rating G (`ae950a2`) |

Smoke test on TestFlight (R-08 §7 step 5): one sandbox Small purchase is credited; shop says "Apple Sandbox"; Restore on a 2nd device returns Remove Ads; ads are Google test ads (sandbox).

**Rollback:** keep the previous TestFlight build; a broken build is simply not submitted.

## 6. [EJER] Publish the privacy policy

Publish `privacy.md` §4 (after edits) at `https://as-studio.dk/footballclubinc/privacy.html`, without the "Draft" label. Check that the in-app Settings → Privacy policy link opens it.
**Rollback:** revert the page to the previous version (keep a copy); the URL itself must stay live while the app is on sale.

## 7. [EJER] App Store Connect (prepare; no submission yet)

1. **Agreements, Tax, Banking:** Paid Apps agreement active, tax and bank complete (otherwise IAPs cannot be "Ready to Submit").
2. **App Information:** name/subtitle/category (`appstore-metadata.md` §1, §2, §7); privacy policy URL; age rating questionnaire (`appstore-metadata.md` §8 – decide the "Beer" question first).
3. **App Privacy:** answers from `privacy.md` §2; publish the label.
4. **Pricing and Availability:** Free; territories (owner decision); pre-order no.
5. **In-App Purchases:** check the 6 products (`appstore-metadata.md` §11): type, DKK price tier (Small 9, Club 19, Major 39, Elite 79, Empire 179, Remove Ads 39 – final check, BESLUTNINGSLOG "Priser fastlagt"), localized display name/description, review screenshot, status **Ready to Submit**.
6. **New version `2.0.0`** (App Store tab → "+"): screenshots (`screenshots-plan.md`), promotional text, description, keywords, support/marketing URL, What's New (only shown if a previous version was released), copyright.
7. **Build:** select the 2.0.0 build from step 5; answer export compliance (`review-notes.md` §4) if prompted.
8. **In-App Purchases and Subscriptions section on the version page:** **add all 6 IAPs** – first-time IAPs are only reviewed together with a version.
9. **App Review Information:** no sign-in required; contact; notes from `review-notes.md` §1.
10. **Version Release:** **"Manually release this version"** (required: live purchases are activated after approval, R-08 §8).
11. **Phased release:** **not recommended**. It only throttles *automatic updates* for existing App Store users; 2.0.0 is the first public version (owner confirmed), so there is nobody to phase and it has no effect on new downloads. Rollout control comes from manual release + the activation switch.

**Rollback:** everything in ASC is editable until submission; after submission use "Remove from review".

## 8. [EJER] Submit for review (≤ 16 Dec)

Go if steps 1–7 are done and R-08 §6 Gate 3 items 1–6 are green. While in review: nothing to do; production log shows reviewer purchases as normal sandbox purchases (R-14 §6).
If rejected: fix → new build number → resubmit (one round of buffer before 20 Dec).

## 9. [EJER] After approval, before release: production purchase activation (the five locks)

`productionPurchaseGate()` in `artifacts/api-server/src/routes/shop.ts:277-308` offers live purchases only when **all five** locks are open; `/shop/status` reports the first closed one as `productionPurchasesBlockedReason`. Verified production purchases are always credited regardless of the locks (a paid purchase is never refused).

| Lock | Code (shop.ts) | Closed reason | How it is satisfied | Who/where |
|---|---|---|---|---|
| **1. Feature flag** | `process.env.ENABLE_APPLE_PRODUCTION_PURCHASES !== 'true'` (l. 293) | `flag_off` | Set `ENABLE_APPLE_PRODUCTION_PURCHASES=true` in the prod Repl Secrets, restart | Owner, Replit |
| **2. Production webhook secret** | `!process.env.REVENUECAT_PRODUCTION_WEBHOOK_SECRET` (l. 294-296) | `webhook_secret_missing` | Create a **Production** webhook in RevenueCat to `https://club-empire.replit.app/api/shop/webhook/revenuecat/production`, app `app70ace5ecfe`, events `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed`, `transfer`, with a **new unique** secret (≠ sandbox); put the same value in `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`, restart | Owner, RevenueCat + Replit (R-08 §8 F1–F2) |
| **3. Owner activation record** | `activeProductionActivation()` – row in `club_empire_shop_activation` with `environment='PRODUCTION'` and `revoked_at IS NULL` (l. 237-245, 297-298) | `not_activated` | Owner runs `pnpm --filter @workspace/api-server run shop:activation activate --min-version 2.0.0 --by <initials> --database <db> --confirm ACTIVATE-LIVE-PURCHASES` (script `artifacts/api-server/scripts/shop-activation.mjs`). The API never writes this table. The script refuses without lock 4, with a mismatching `--database`, or without the confirm phrase (R-PAY §3) | Owner, prod DB |
| **4. Verified production webhook** | `webhookHealth('PRODUCTION')` must have `last_test_at` or `last_event_at` (l. 299-302) | `webhook_unverified` | RevenueCat → Production webhook → **Send test event**; API answers `{"received":true,"test":true}` and records `last_test_at` (401 = wrong secret → no-go). **Do this before lock 3** – the script requires it | Owner, RevenueCat (R-08 §8 F3) |
| **5. Minimum app version** | header `x-club-empire-app-version` (sent by the app from `Constants.expoConfig.version`, `components/shopApi.ts:65-90`) ≥ activation `min_app_version` (l. 303-305) | `update_required` | Activate with `--min-version 2.0.0`; the 2.0.0 App Store build sends `2.0.0`. Older builds (1.1.0 sends no header) get 426 before the Apple sheet opens | Automatic |

Order (R-08 §8, adapted): **F1** RevenueCat Production webhook → **F2** Secrets (locks 1+2) + restart → `/shop/status` = `not_activated` or `webhook_unverified` → **F3** Send test event (lock 4) → **F4** `shop:activation status`, then `activate --min-version 2.0.0` (lock 3) → **F5** `curl -H 'x-club-empire-app-version: 2.0.0' https://club-empire.replit.app/api/shop/status` → `appleProductionPurchasesEnabled:true`; without header → `false` + `update_required`.

`--min-version 2.0.0` is **approved by the owner** (1.1.0 and 1.2.0 were never released publicly; TestFlight builds run in sandbox and are unaffected).

**Rollback / emergency stop:** `shop:activation deactivate --database <db> --by <initials>` (immediate, no restart). Leave webhook and secrets in place so already-paid purchases are still delivered. **Always deactivate before changing/disabling the Production webhook** – RevenueCat never re-sends events from a period when the webhook was disabled (R-PAY §3.2).

## 10. [EJER] Release (20 Dec)

1. ASC → **Release this version**.
2. Within the first hour, on the owner's own App Store install (not TestFlight): Shop shows "App Store", "Confirm purchase"; live ads (not "Test Ad"); privacy link works.
3. R-08 §9 **Phase G**: one real Small (9 DKK) purchase → credited once; optional Remove Ads + restore on 2nd device; then a refund request and log check.
4. Monitoring for 30 days: R-08 §9 step 9 log keywords; AdMob fill/eCPM; crash reports in ASC/Xcode Organizer (no crash SDK in the app).

**Rollback after release:** App Store cannot roll back a binary. Options, mildest first: (1) `shop:activation deactivate` for purchase problems; (2) pause ad units in AdMob for ad problems; (3) server rollback per step 2; (4) expedited-review hotfix; (5) "Remove from Sale" in ASC as a last resort (existing installs keep working offline).

## 11. Owner decisions (5 Dec 2026, BESLUTNINGSLOG `5c7bde2`)

1. 1.1.0 was never publicly released; 2.0.0 is the first App Store version (phased release irrelevant; no What's New field).
2. Highest uploaded build = 7; TF-A = 8.
3. Production activation `--min-version 2.0.0`.
4. Release build via EAS from the owner's PC with a new `production` profile (plan in step 5).
5. Still to confirm on the day: whether production already has migrations 0001+0002 (step 1).
