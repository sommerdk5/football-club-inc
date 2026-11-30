# Combined TestFlight candidate: 1.0.1

## Scope and publishing boundary
One candidate combines the current payment safeguards, dynamic cash packages, existing gameplay improvements, international player identities, the owner-selected new app icon and the two-hour offline cap. No separate offline app, SDK upgrade, new Apple app, public App Store release or live monetization is authorized.

- Existing Apple app: **6840331126** (owner supplied).
- Bundle: **dk.asstudio.footballclubinc**, unchanged.
- App version: **1.0.1**.
- Do not guess a build number. Launch must use a number higher than the latest uploaded build.
- Latest Launch diagnostic: a session exists but no workflow logs were returned. The next selected destination, signing and native compilation are therefore **not verified**.
- Expo Launch uses the published Replit source checkpoint. Republish this combined source before opening a fresh Launch flow, then choose the existing Apple app, verify its numeric ID and bundle, and proceed to TestFlight only. Do not submit for public App Store review/release.

## Save and offline behavior
- The existing save key, schema version, clubs, players, player IDs, purchases, resources, stock and league history are retained. Legacy four-hour settings remain loadable but do not override the universal two-hour limit.
- Income, operating expenses and automatic recruitment use the same maximum 7,200-second absence. Discarded time contributes none of them.
- Offline accounting runs no matches, rounds, player ageing, promotion/relegation or seasons. Recruitment still respects resources, cash and capacity.
- A return summary reports counted/total time, income, operating costs, recruitment spend, net cash and recruited players. The cap applies equally to paying and nonpaying clubs.
- Settlement is stored as one save before it is made playable. Resume writes share the existing serialized queue. A failed settlement write leaves the previous durable save intact and shows an error/retry rather than exposing an unsaved payout.
- All save paths preserve the last-settled time high-water mark, including after a device-clock rollback.
- Reachable HTTPS health responses provide server time; active sessions then use a monotonic clock. Fully offline cold starts fall back to device time. High-water marks prevent replaying settled intervals, but repeated artificial forward jumps or edited local saves cannot be independently authenticated without a server-authoritative game. Do not claim complete offline clock-tamper protection.
- The offline test matrix covers 15 minutes, 1, 2, 8 and 24 hours for recruiting, full, loss-making and previously purchased clubs. Recruitment income/costs are independently integrated for the exact arrival time of each new player. A match-ready senior squad one second from season end keeps its league, ageing, retirement flags and RNG unchanged throughout every offline period.
- Read-only verification on 2026-11-30: the published `https://club-empire.replit.app/api/healthz` returned HTTP 200 with a valid HTTPS response Date header. The native candidate must target this verified permanent API host, not a temporary development host, for both shop access and server-time refresh. Its actual embedded host still needs confirmation before upload.

## Payment/backend status
Read-only production check on 2026-11-29:
`https://club-empire.replit.app/api/shop/status` returned HTTP 200 with:
`protocol=locked-cash-v1`, `schemaReady=true`, `webhookConfigured=true`, `sandboxOnly=true`, `ready=true`.

The owner has accepted the webhook connection as verified. Direct production probes without Authorization and with an incorrect Bearer value returned HTTP 401. Production logs record the owner's successful test POST on 29 November 2026 at 23:12:40 Copenhagen, with HTTP 200; RevenueCat displayed `{"received":true,"test":true}`. This is a verified connection test, not an Apple purchase. The owner reports all five Apple consumables created; Empire is 179 DKK. Keep existing offering/package/product IDs and Test Store mappings. Rewards remain 12/30/70/150/340 income minutes; localized store prices and exact locked cash are shown before purchase.

Preserve the existing permanent webhook URL `https://club-empire.replit.app/api/shop/webhook/revenuecat`, sandbox scope, configured App Store association, purchase event filters and matching Bearer authorization. Do not re-enter or expose credentials based solely on incomplete integration metadata. Real purchase delivery and one-time crediting still need the physical-iPhone sandbox test.

Before building, verify the native build's `EXPO_PUBLIC_DOMAIN` points at the intended reachable API. A binary aimed at a private development URL does not use the public payment server reliably. Republish does not update an already installed TestFlight binary.

## Local verification
- `pnpm --filter @workspace/scripts exec tsx ../artifacts/club-empire/game/offline.check.ts`
- `pnpm --filter @workspace/scripts exec tsx ../artifacts/club-empire/game/engine.check.ts`
- `pnpm --filter @workspace/scripts exec tsx ../artifacts/club-empire/game/engine.rules.check.ts`
- `pnpm --filter @workspace/scripts exec tsx ../artifacts/club-empire/game/shopCredit.check.ts`
- `pnpm --filter @workspace/scripts exec tsx ../artifacts/club-empire/game/revenueCatProducts.check.ts`
- `pnpm --filter @workspace/scripts exec tsx ../artifacts/club-empire/game/playerIdentity.check.ts`
- `pnpm --filter @workspace/api-server run test:shop`
- `pnpm --filter @workspace/club-empire run typecheck`
- iOS and Android JavaScript exports, effective Expo configuration and module autolinking.

An export is not an IPA, native compilation, Launch upload, installed-device test, or App Store approval. Browser holding-page checks cannot exercise native gameplay or the return summary. No playable browser game was enabled for testing.

## Required combined physical-iPhone test
1. Install the update over the existing TestFlight build **without uninstalling**. Confirm the same club, cash, players, facilities, stock, league history and ad-free state.
2. Background/force-close/reopen: check short absences and the 2-hour cap; test 8/24-hour absences when practical. Check income AND costs, full capacity, recruitment and no offline league matches.
3. Repeat reopen/background and test clock rollback/restore. Verify time already settled is not paid again. Confirm an unreachable time server does not block local play.
4. Review every cash pack's actual localized Apple price (Empire 179 DKK in Denmark) and exact quoted cash. Test cancel, successful purchase, restart while receipt is pending and duplicate delivery without duplicate credit.
5. Buy/restore Remove Ads in Apple Sandbox. Confirm permanent `ad_free`, no cash grant for that product, no test-product fallback and the same sponsor reward/cooldown with and without ads.
6. Test Google test ads and consent; no live ad units/charges. Never mark these device checks passed until observed.
7. Confirm the owner-selected stadium/shield app icon. Review long international player names and flag/country labels, including larger text and VoiceOver. Verify old numeric names migrate without changing player counts, levels, club cash or receipts.

Offline development does not depend on completion of this native payment test.
