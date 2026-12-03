# Production payments readiness

**Review date:** 2026-12-01  
**Scope:** Source-code readiness only. No production settings were changed, no live purchase was made, and no build or release was started.

## Verified RevenueCat configuration

Read-only RevenueCat inspection confirmed:

- Apple app: `Football Club Inc. – iOS`, bundle ID `dk.asstudio.footballclubinc`, RevenueCat app ID `app70ace5ecfe`.
- Test Store app: `appd12e54454b`.
- Current offering: `club_empire_cash`.
- Existing packages: `small_investment`, `club_investment`, `major_investment`, `elite_investment`, `empire_investment`, and `ad_free`.
- The five Apple consumables are linked to the matching five cash packages. Each package also retains its corresponding Test Store mapping:
  - `small_investment` → `club_empire_cash_small_v1`
  - `club_investment` → `club_empire_cash_club_v1`
  - `major_investment` → `club_empire_cash_major_v1`
  - `elite_investment` → `club_empire_cash_elite_v1`
  - `empire_investment` → `club_empire_cash_empire_v1`
- `ad_free` retains Apple non-consumable `dk.asstudio.footballclubinc.remove_ads` and Test Store non-consumable `club_empire_remove_ads_v1`.
- Entitlement: `ad_free`.
- No RevenueCat product IDs, packages, offering, entitlement, or Test Store mappings were changed.

The numeric App Store Connect app ID `6840331126` was not returned by the RevenueCat API and could not be independently confirmed in App Store Connect. The owner must confirm that ID and the bundle ID point to the same Apple app record.

## Existing webhook and deployed service

RevenueCat currently has one webhook integration:

- URL: `https://club-empire.replit.app/api/shop/webhook/revenuecat`
- Environment: Sandbox
- App filter: Apple App Store app `app70ace5ecfe`
- Events: `initial_purchase`, `non_renewing_purchase`

The public deployment is live at that URL. A read-only GET of `/api/shop/status` returned HTTP 200 with `sandboxOnly: true`, `schemaReady: true`, `webhookConfigured: true`, and `ready: true`. This verifies the currently deployed service's sandbox readiness; it does **not** prove that RevenueCat has successfully delivered a webhook, and no webhook event was sent during this review.

There is no Production webhook in the RevenueCat configuration. The existing Sandbox webhook and its authorization were left unchanged. Its delivery history and failure count were not read.

The existing webhook filters to the Apple app, not the Test Store app. Test Store products remain linked to the packages and the server accepts only their Sandbox/Test Store mapping, but a separate Test Store webhook delivery path was not present in RevenueCat.

The development API preview returns `schemaReady: true` but `webhookConfigured: false` (HTTP 503), because no development webhook secret was configured here. I did not copy the Production secret into development. This is separate from the Production status response above.

## Code changes prepared

- Apple production purchase mode now requires both a verified StoreKit `production` environment and explicit server approval. Unknown environments fail closed.
- When the production gate is off, the production app enters a read-only RevenueCat mode: it can fetch `CustomerInfo` and restore the permanent `ad_free` entitlement, but purchase buttons stay disabled. TestFlight sandbox selection remains based on the verified StoreKit sandbox environment; Test Store remains separate.
- The server accepts Apple Production cash deliveries only when `ENABLE_APPLE_PRODUCTION_PURCHASES=true` and `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` is configured. Production webhooks use that separate secret; Sandbox webhooks continue using the existing sandbox authorization. Environment, store, RevenueCat app ID, product/store mapping, transaction, and app user are checked before a cash credit is recorded.
- Cash delivery remains tied to the locked quote. Database uniqueness and a transaction-scoped advisory lock prevent duplicate or concurrent delivery. The append-only webhook event ledger makes cancellation/refund delivery idempotent; unreversed credits are withheld from the pending-credit endpoint.
- `CANCELLATION` (kun med `cancel_reason = CUSTOMER_SUPPORT`; andre årsager ignoreres og logges som `cancellation_not_refund`, se `docs/revenuecat-event-verification.md`) marks an unacknowledged cash transaction reversed; `REFUND_REVERSED` can restore it once. Remove Ads never credits club cash; the active RevenueCat `ad_free` entitlement remains the source of truth.
- App Store display amounts continue to come from RevenueCat/StoreKit localized `priceString`; no DKK price was hardcoded.
- The database change is additive: two nullable payment-status columns and a webhook-event table. It was applied only to the verified development database `heliumdb`. No game save or existing club data was rewritten. Production schema changes are not applied until the normal server publish process.

**Refund limitation:** if a player has already acknowledged a cash credit and spent it in the local save before a later refund, the server cannot safely remove that cash from the local save. The server records the reversal and prevents any further server delivery, but an already-applied local balance cannot be clawed back without changing game-save authority. *(Superseded 2026-12-03 — see "Production-only crediting and refund clawback" below.)*

## Production-only crediting and refund clawback (owner-approved, 2026-12-03)

- **Production-only crediting** *(superseded 2026-12-03, phase 2: replaced by per-wallet environment isolation, see `docs/payments-app-review-and-activation.md`; the flag no longer decides sandbox crediting)*: when `ENABLE_APPLE_PRODUCTION_PURCHASES=true`, only App Store `PRODUCTION` events credit cash or count toward ad-free status. Sandbox/TestFlight and RevenueCat Test Store events are answered `200 {"ignored":true}` (so RevenueCat stops retrying) and logged with `reason: sandbox_event_on_production_server`; they are not stored. The flag alone decides this (fail closed even if the production secret is missing). `/shop/status` reports `sandboxCreditsAccepted`. With the flag off, sandbox behaviour is unchanged (TestFlight test server).
- **Refund before claim** (unacknowledged credit): withheld from `/shop/credits` and its quote cancelled; a later `REFUND_REVERSED` releases it. A refund delivered before its purchase is recorded (200) and applied when the purchase arrives.
- **Refund after claim:** a per-transaction state machine (`docs/payments-refund-state-machine.md`) keeps an adjustment ledger (`club_empire_shop_adjustments`). A refund yields exactly one clawback via `GET /shop/adjustments`; the app removes at most its positive whole-number balance (never below 0) and acknowledges the amount it actually removed (`POST /shop/adjustments/ack`). If Apple reverses the refund, exactly that amount is restored, once. Repeated, parallel and out-of-order events converge on the latest store state.
- **Automatic sync:** `components/ShopSync.tsx` applies credits, clawbacks and restorations on app start, resume, shop open and about every 12 minutes (jitter, backoff), only when a shop session exists; offline failures are silent.
- **Remove Ads:** a refund revokes the server's ad-free status (`adFreeRevoked`), a reinstatement restores it (`adFreeEntitled`); the app only re-enables what this signal revoked. `NON_RENEWING_PURCHASE` of Remove Ads counts as a verified grant.
- **Database migration (additive, backward compatible):** new table `club_empire_shop_adjustments`, versioned as `lib/db/migrations/0001_shop_refund_adjustments.{up,down}.sql`. Order, compatibility, rollback, verification and TestFlight isolation: `docs/payments-migration-runbook.md` (Danish). `/shop/status` reports `schemaReady: false` until the table exists.
- **Refusionsmisbrug** (brug først, refundér bagefter): mulighed C er implementeret (log-alarm `refund_abuse_flag` ved ≥ 2 refunderede, claimede køb på 90 dage; ingen straf). B og A er ikke implementeret. Se `docs/refund-abuse-options.md`.
- **Åbne RevenueCat-punkter, der kræver ejerens sandbox-log:** se `docs/revenuecat-event-verification.md`.
- **RevenueCat:** the webhooks must include `cancellation` and `refund_reversed` (steps 1–2 below) for clawbacks to happen.

## Phase 2 update (2026-12-03): App Review, Remove Ads ownership, activation guard

Supersedes the "production-only crediting" bullet above and manual steps 3–4 below. Details, official Apple/RevenueCat citations and the test matrix: `docs/payments-app-review-and-activation.md`.

- **F-01 / App Review:** every wallet is bound server-side to the store environment of its first verified purchase (`wallets.environment`). Sandbox purchases (TestFlight, App Review) are delivered inside that isolated test economy; they are refused for `PRODUCTION` wallets, and cash never moves between wallets. The reviewer tests the same binary that is released; there are no reviewer accounts or special rules. Sandbox purchase mode is now on by default in every build (`EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=false` opts out); emergency stop: `SANDBOX_TEST_ECONOMY=off`.
- **Remove Ads ownership:** per purchaser (`original_transaction_id`), moved only by authenticated RevenueCat `TRANSFER` events, replayed in event-time order; the daily sponsor bonus is limited per purchaser per day.
- **Live purchases need five switches:** `ENABLE_APPLE_PRODUCTION_PURCHASES=true`, `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`, an owner activation record (`pnpm --filter @workspace/api-server run shop:activation`), a verified Production webhook (authenticated `TEST` or real event received), and app version ≥ the activation's minimum (header `x-club-empire-app-version`; 1.1.0 gets 426 before payment). `/shop/status` reports `productionPurchasesBlockedReason`.
- **Verified production purchases are always delivered**, also while live purchases are switched off (Apple has charged the player). The old 503 "retain while switch off" behaviour is gone.
- **Migration:** `lib/db/migrations/0002_wallet_environment_ownership_activation.{up,down}.sql` (additive; runbook §9).
- **RevenueCat (owner, unchanged here):** add `transfer` to both webhooks' event lists; keep Sandbox Testing Access "Anybody" and Transfer behavior "Transfer to new App User ID"; a Sandbox webhook must reach the production API before App Review submission.

## Verification completed

- API integration test passed against the development database. Synthetic cases covered all five consumables, both purchase environments, wrong authorization, wrong app/store/user, duplicate and concurrent deliveries, API process restart, locked quote retry, cancellation, refund reversal, and Remove Ads never creating cash.
- App, API, and scripts TypeScript checks passed.
- RevenueCat product/package mapping check passed.
- Existing game engine checks passed.
- No Apple or RevenueCat test transaction was initiated. No physical-device, TestFlight, native Swift compilation, App Store Connect, or production webhook delivery test was performed.

The updated native StoreKit environment module has not been compiled into a new iOS build. The currently deployed public API is still the previous sandbox-only version; these source changes are not live until the API is republished. A new native build is also required before the iOS app can use the new StoreKit environment method.

## Required manual steps before any live approval

1. **RevenueCat:** keep the existing Sandbox webhook, URL, app filter, and authorization unchanged. Add `cancellation` and `refund_reversed` to its event list so Sandbox refunds are reconciled.
2. **RevenueCat:** create a separate **Production** webhook at the URL above. Select Apple App Store app `app70ace5ecfe`; select `initial_purchase`, `non_renewing_purchase`, `cancellation`, and `refund_reversed`. Do not select Test Store for this Production integration.
3. **Replit Production secrets (= activation, owner approval):** configure a newly generated, separate webhook authorization in `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`, matching the Production webhook's Bearer authorization. Keep the existing `REVENUECAT_WEBHOOK_SECRET` for Sandbox. Never reuse, paste into chat, or print either value. *(Updated 2026-12-03, R12/D6: `appleProductionPurchasesEnabled` becomes true only when BOTH this secret and `ENABLE_APPLE_PRODUCTION_PURCHASES=true` are set. Setting this secret is therefore the step that turns live purchases on, in every App Store build with the locked-quote client, including an older live build. Do it only at the activation step of `CLAUDE_REVIEW/testflight/08-betalinger-raekkefoelge.md`.)*
4. *(Updated 2026-12-03, R12/D6.)* Set `ENABLE_APPLE_PRODUCTION_PURCHASES=true` **without** the production secret on the production API **before** a production-domain build (build B) goes to TestFlight. That closes sandbox crediting on production (`sandboxCreditsAccepted:false`) while `appleProductionPurchasesEnabled` stays `false`: no live purchases. Order and owner approvals: `CLAUDE_REVIEW/testflight/08-betalinger-raekkefoelge.md`.
5. **App Store Connect:** confirm App Store Connect app ID `6840331126` and bundle `dk.asstudio.footballclubinc` match; confirm the Paid Apps agreement, tax and banking details, product approvals, territories, and available storefront price points.
6. Confirm the six Apple product records are approved and available. Owner-reported price targets are Remove Ads 39 DKK from 4 December and cash packs 9/19/39/79/179 DKK (Empire 179 DKK); these prices and their availability were not independently checked in App Store Connect. The app will show actual localized StoreKit prices rather than these reported targets.
7. After approval, publish the API changes and create a new native iOS test build before any device validation. Verify Sandbox/TestFlight on a physical iPhone first. Production webhook test events may be tested without making a purchase; live Apple transactions and live purchases must wait for separate approval.

## Readiness decision

The payment-server **source changes are tested and ready for review before Republish**. The existing deployed server remains sandbox-only and unchanged. Live payments are **not ready and remain disabled** until the Production webhook, secret, App Store Connect checks, server publish, and a separately approved activation are completed. No public App Store release or monetization activation was performed.
