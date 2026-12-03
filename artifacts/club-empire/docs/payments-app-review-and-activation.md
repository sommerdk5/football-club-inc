# Betalinger: App Review (F-01), Remove Ads-ejerskab og aktivering af live-køb

**Dato:** 2026-12-03 · **Gren:** `claude/payments-production-integrity` (PR #7)
**Kode:** `artifacts/api-server/src/routes/shop.ts`, `artifacts/api-server/scripts/shop-activation.mjs`, `lib/db/src/schema/club-shop.ts`, `lib/db/migrations/0002_wallet_environment_ownership_activation.{up,down}.sql`, klient `components/shopApi.ts`, `components/CashShop.tsx`, `components/ShopSync.tsx`, `game/shopSessionCore.ts`.
**Tests:** `artifacts/api-server/tests/ownership.integration.ts` (ny), `hardening.integration.ts`, `shop.integration.ts`, `shopSessionDomains.integration.ts`, `game/shopSession.check.ts` (M13).
**Ikke ændret:** RevenueCat-, Apple-, AdMob- og EAS-konfiguration, produkter, priser, hemmeligheder og produktionsdatabasen.

Ejerens trin står i `CLAUDE_REVIEW/testflight/14-ejer-vejledning.md`. Rækkefølgen står i `CLAUDE_REVIEW/testflight/08-betalinger-raekkefoelge.md`.

---

## 0. Officielle kilder (hentet 2026-12-03)

Siderne er hentet med `curl` fra de officielle domæner (Apple: JSON-udgaven af dokumentationen under `developer.apple.com/tutorials/data/documentation/…`; RevenueCat: `.md`/HTML-udgaven). Citaterne er ordrette.

| # | Kilde | Citat |
|---|---|---|
| A1 | Apple, App Review Guidelines 2.1(b), <https://developer.apple.com/app-store/review/guidelines/> | "If you offer in-app purchases in your app, make sure they are complete, up-to-date, visible to the reviewer and functional." |
| A2 | Apple, *Testing in-app purchases with sandbox*, <https://developer.apple.com/documentation/storekit/testing-in-app-purchases-with-sandbox> | "Apps that you download from TestFlight always run in the sandbox environment." og "Transactions from test accounts don’t incur charges because the sandbox environment simulates successful transactions using the App Store's infrastructure without processing actual payments." |
| A3 | Apple, *Testing at all stages of development with Xcode and the sandbox*, <https://developer.apple.com/documentation/storekit/testing-at-all-stages-of-development-with-xcode-and-the-sandbox> | "TestFlight uses the sandbox environment for Apple In-App Purchases. Transactions and purchases that occur in the sandbox don’t incur charges." |
| A4 | Apple, `AppTransaction.environment`, <https://developer.apple.com/documentation/storekit/apptransaction/environment> | "The server environment that signs the app transaction." (appens native modul `lib/apple-store-environment` læser netop denne værdi) |
| A5 | Apple, App Store Server Notifications `environment`, <https://developer.apple.com/documentation/appstoreservernotifications/environment> | "The server environment, either sandbox or production." … "TestFlight also uses the sandbox environment to send notifications." |
| A6 | Apple, App Store Server API, <https://developer.apple.com/documentation/appstoreserverapi> | "Environment information is present in the environment property of the JWSTransactionDecodedPayload." og "Call the endpoint using the production URL. If the call succeeds, the transaction identifier belongs to the production environment. If you receive an error code 4040010 … call the endpoint using the sandbox environment." |
| R1 | RevenueCat, *App Store Rejections*, <https://www.revenuecat.com/docs/test-and-launch/app-store-rejections> | "App Review tests in Sandbox, where the product loads once it's Ready to Submit." Samt Apples citerede reviewer-note: "When validating receipts on your server, your server needs to be able to handle a production-signed app getting its receipts from Apple's test environment. The recommended approach is for your production server to always validate receipts against the production App Store first. If validation fails with the error code "Sandbox receipt used in production," you should validate against the test environment instead." og "If you're using RevenueCat, sandbox and production purchases are automatically handled" |
| R2 | RevenueCat, *Sandbox Testing*, <https://www.revenuecat.com/docs/test-and-launch/sandbox> | "By default, Test Store and platform sandbox purchases grant entitlements and in-app currency to any customer." og "There's no concept of a sandbox or production *user* in RevenueCat, since the same App User ID can have both production and non-production receipts." |
| R3 | RevenueCat, *Sandbox Testing Access*, <https://www.revenuecat.com/docs/projects/sandbox-access> | "**Anybody** *(default)*: All **non-production purchases** (Test Store and platform sandbox) will grant access to entitlements …" og "**Nobody**: No **non-production purchases** will grant entitlements or in-app currency." |
| R4 | RevenueCat, *Apple App Store sandbox*, <https://www.revenuecat.com/docs/test-and-launch/sandbox/apple-app-store> | "TestFlight is a hybrid environment that uses production Apple Accounts but purchases occur in sandbox" |
| R5 | RevenueCat, *Webhooks*, <https://www.revenuecat.com/docs/integrations/webhooks> | "Select whether to send events for production purchases, sandbox purchases, or both" · "RevenueCat itself does not have sandbox and production environments, so this value is only determined by the type of transaction received from the store." · "RevenueCat will retry later (up to 5 times) with exponential backoff … for a cumulative retry window of about 80 minutes. After 5 retries, we will stop sending notifications." · Om en deaktiveret webhook: "Events that happen while it's disabled are never sent, even after you set it back to active." · "you can still send a test event to check your endpoint." |
| R6 | RevenueCat, *Event Types and Fields*, <https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields> | `TRANSFER`: "A transfer of transactions and entitlements was initiated between App User ID(s). The webhook is sent only for the destination user, although the event appears in both customer histories." Felter: `transferred_from` "App User ID(s) transactions and entitlements are taken from." (Always), `transferred_to` "App User ID(s) receiving the transactions and entitlements." (Always), `environment` "Store environment." (**Sometimes**). For købs-events: `environment` "Store environment: SANDBOX or PRODUCTION" (Always). |
| R7 | RevenueCat, *Restore Behavior*, <https://www.revenuecat.com/docs/projects/restore-behavior> | "Transfer to new App User ID" (Default): "The default behavior is to transfer purchases between identified App User IDs if needed. This ensures that the customer restoring gets access to any purchased content, but only one customer at a time can have access." Anbefalingen for en app, der "Does not have any login mechanism and only relies on RevenueCat anonymous App User IDs" er "Transfer to new App User ID". |

Konsekvenser for designet:
- App Review køber i **sandbox** med den build, der senere frigives (R1, A2). Købene skal virke og leveres (A1). Det er Apple, der afgør miljøet, ikke appen.
- Miljøet skal bestemmes **server-side ud fra den verificerede transaktion** (A5, A6, R5), ikke ud fra klienten og ikke ud fra brugeren (R2: der findes ingen sandbox-bruger).
- `TRANSFER` er den eneste verificerede kilde til "dette køb er nu hos et andet App User ID" (R6, R7). Den har ingen `app_user_id`, og `environment` er ikke altid med.

---

## 1. F-01: App Review uden at røre produktionsøkonomien

### 1.1 Model: miljø pr. wallet

`club_empire_shop_wallets.environment` (`NULL` | `SANDBOX` | `PRODUCTION`) sættes af serveren ved wallet'ens **første verificerede købs-event** og ændres aldrig af klienten.

| Event (autentificeret) | Wallet `NULL` | Wallet `SANDBOX` | Wallet `PRODUCTION` |
|---|---|---|---|
| `SANDBOX`-køb (TestFlight, App Review, Test Store) | Leveres; wallet bindes `SANDBOX` | Leveres (testøkonomi) | **Afvises**: 200 `ignored`, log `sandbox_event_for_production_wallet`, intet gemt |
| `PRODUCTION`-køb (rigtige penge) | Leveres; wallet bindes `PRODUCTION` | Leveres (Apple har trukket penge), log `production_event_for_sandbox_wallet` | Leveres |
| `SANDBOX`-refusion/reversal | Kun mod sandbox-køb | Kun mod sandbox-køb | Afvises som ovenfor |

- Sandbox-events autentificeres kun med `REVENUECAT_WEBHOOK_SECRET`, produktions-events kun med `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` (uændret). En sandbox-hemmelighed kan aldrig levere eller flytte noget i produktion (test: `ownership.integration.ts` "F-01 …", "takeover protection").
- Kontanter flyttes **aldrig** mellem wallets. En testøkonomi-kredit kan derfor ikke ende i en produktions-wallet.
- Remove Ads-ejerskab kan kun flyttes inden for samme miljø (§2.4).
- **Nødstop:** `SANDBOX_TEST_ECONOMY=off` på API'et. Alle sandbox-events besvares 200 `ignored` (intet gemt), `/shop/status` viser `sandboxTestEconomy:false`, og `/quotes` med `storeEnvironment:"sandbox"` svarer 503 `sandbox_purchases_paused`, så appen ikke åbner Apple-arket.

**Hvad "produktionsøkonomien" er:** serverens wallets, kreditter og Remove Ads-ejerskab. Spillets kasse ligger i den lokale gemmefil på enheden. En sandbox-kredit kan kun lande i gemmefilen på den enhed, der lavede sandbox-købet (fx App Reviews testenhed eller en intern TestFlight-tester). Der er ingen funktion, der flytter penge mellem spillere.

### 1.2 Klienten (ærlig, ikke reviewer-specifik)

- Appen læser miljøet med `AppTransaction.environment` (A4). `sandbox` → shoppen bruger sandbox-tilstand; `production` → live-tilstand eller skrivebeskyttet.
- **Sandbox-køb er nu slået til som standard i alle builds** (`EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` skal være præcis `false` for at slå dem fra). Det er nødvendigt, fordi Apple reviewer den samme binære fil, som frigives (A1, R1). Før var standarden "fra", og en App Store-build uden flaget ville vise en lukket shop for revieweren.
- Sandbox kræver desuden, at serveren svarer `schemaReady:true` og ikke har `sandboxTestEconomy:false`.
- Hver build gemmer én shop-session pr. **store-miljø**: produktion bruger den eksisterende nøgle (origin), sandbox bruger `origin#sandbox` og overtager aldrig v1-sessionen fra 1.1.0 (`shopSessionSlot`, check M13).
- `getVerifiedShopSession` spørger `/quotes/pending`. Er wallet'en bundet til det andet miljø (fx en gammel TestFlight-wallet på en App Store-installation), pensioneres den (synkroniseres stadig, intet tabes) og erstattes.
- `/quotes` og `/quotes/verify` sender `storeEnvironment`. Serveren afviser med 409 `wallet_environment_mismatch` **før** Apple-arket åbnes, hvis wallet'en er bundet til det andet miljø.
- Tekst i sandbox: "Apple Sandbox" og "Apple sandbox (test) transactions do not charge real money. Items bought here stay in this test shop wallet and are separate from App Store purchases." Ingen tekst nævner App Review.
- `ShopSync` synkroniserer begge slots (aktuel + pensionerede). Remove Ads-signalet følger kun den aktuelle session i buildets eget miljø.

### 1.3 Ingen særregler

Der findes ingen reviewer-konto, ingen allowlist, ingen manuel kreditering og ingen kode, der genkender App Review. Enhver ny wallet, hvis første verificerede køb er sandbox, er en test-wallet. Det gælder også interne TestFlight-testere (A2, R4).

### 1.4 Krav til RevenueCat for at App Review virker (ejeren kontrollerer, intet ændret her)

1. **Sandbox Testing Access = "Anybody"** (standard, R3). Med "Nobody" eller en allowlist får revieweren ikke Remove Ads-entitlement, og appen ser ud til ikke at virke.
2. **En Sandbox-webhook til produktions-API'et** (`https://club-empire.replit.app/api/shop/webhook/revenuecat`, app `app70ace5ecfe`, events `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed`, `transfer`) med `REVENUECAT_WEBHOOK_SECRET`. Uden den bliver reviewerens kontantkøb "pending verification". Peger sandbox-webhooken kun på staging under build A-testen, skal der være en (ekstra) sandbox-webhook til produktion, **før** build B indsendes (R5: "you can set up multiple webhook integrations").
3. **Transfer behavior = "Transfer to new App User ID"** (standard, R7). Ellers virker Restore ikke efter geninstallation.

---

## 2. Remove Ads og den daglige sponsorbonus efter geninstallation, opdatering og restore

### 2.1 Køber-nøgle

`purchaser_key = <MILJØ>:<original_transaction_id ?? transaction_id>`. Den er stabil for Apples non-consumable på tværs af restores. En refusion, der kun bærer `transaction_id`, slår købets nøgle op via samme `transaction_id`.

### 2.2 Ejerskab

`club_empire_shop_ad_free_owners` har én række pr. køber: nuværende wallet (`app_user_id`), oprindelig wallet og købstidspunkt. Rækken oprettes kun af en verificeret købs-event. **Kun en verificeret `TRANSFER` kan flytte den.** Klienten kan ikke påstå ejerskab (POST med andres id'er giver 403, test "Remove Ads survives …").

### 2.3 `TRANSFER`-håndtering (`handleRevenueCatTransfer`)

1. Autentificering: med `environment` → det matchende secret; uden `environment` (R6: "Sometimes") → det secret, der matcher (produktion før sandbox). Ellers 401.
2. Idempotens: `club_empire_shop_ownership_transfers.event_id`. Samme event to gange gør intet.
3. Destination: præcis én **kendt** wallet i `transferred_to`, og den må ikke være bundet til det andet miljø. Ellers registreres eventen uden virkning (`transfer_destination_unknown` / `transfer_environment_mismatch`).
4. **Genafspilning:** for de berørte købere beregnes ejeren forfra: start i købets wallet og følg alle anvendelige `TRANSFER`'s i samme miljø i tidsrækkefølge (`event_timestamp_ms`). Resultatet er det samme uanset leveringsrækkefølge, gentagelser og om `TRANSFER` kommer før købs-eventen. En transfer, der er ældre end købet, flytter det ikke.
5. En wallet uden miljø, der modtager ejerskab, bindes til ejerskabets miljø.

### 2.4 Sponsorbonus

`POST /shop/ads/ad-free-claim` låser wallet'en og køberens ejer-række, tjekker 24-timers cooldown både pr. wallet og pr. **køber**, og indsætter kravet med `purchaser_key`. Et unikt indeks `(purchaser_key, reward_day)` er sidste værn. Det giver højst én bonus pr. køber pr. døgn, uanset hvor mange wallets eller enheder købet flyttes rundt mellem.

### 2.5 Refusioner

Refusion og `REFUND_REVERSED` gælder køberen (samme `purchaser_key`), uanset hvilken wallet RevenueCat sender dem til. En refunderet Remove Ads bliver ikke gyldig igen ved restore; en `REFUND_REVERSED` gør den gyldig igen hos den nuværende ejer.

### 2.6 Scenarier

| Scenario | Hvad sker der | Test |
|---|---|---|
| Opdatering (samme installation) | Samme session/wallet; intet flyttes | `shopSession.check.ts` M1–M12 |
| Geninstallation | Ny wallet. Spilleren trykker Restore → RevenueCat `TRANSFER` → ejerskab flyttes | "Remove Ads survives …" |
| Nedgradering og opdatering igen | Ny wallet ved geninstallation af ældre build; restore flytter; opdatering beholder wallet'en | samme + M12 |
| To enheder, samme Apple-ID | Restore på enhed 2 flytter ejerskabet; enhed 1 mister server-bonussen og (via RevenueCat) entitlement, til den selv trykker Restore (R7: "only one customer at a time") | samme |
| Gentagne restores (ping-pong) | Ejerskabet følger seneste restore; cooldown nulstilles aldrig | samme |
| Levering i forkert rækkefølge, dubletter, `TRANSFER` før køb | Genafspilning giver korrekt ejer | "TRANSFER replay …" |
| Refusion og tilbageført refusion efter transfer | Følger køberen | "refunds and reversed refunds …" |
| Overtagelsesforsøg (forkert/manglende secret, sandbox-secret, ukendt eller tvetydig destination, forkert kilde, testøkonomi-wallet, manglende felter) | 401/400 eller ingen virkning | "takeover protection …" |
| Samtidige bonus-krav fra flere wallets under/efter transfer | Højst én bonus | "Remove Ads survives …" (5 samtidige) |

---

## 3. Aktivering af live-køb: fem uafhængige kontakter

Live-køb (`appleProductionPurchasesEnabled:true` i `/shop/status`) kræver **alle fem**. `productionPurchasesBlockedReason` viser den første, der mangler.

| # | Kontakt | Hvor | Sættes af | `blockedReason` |
|---|---|---|---|---|
| 1 | `ENABLE_APPLE_PRODUCTION_PURCHASES=true` | API-secrets | Ejer | `flag_off` |
| 2 | `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` sat | API-secrets | Ejer | `webhook_secret_missing` |
| 3 | Aktiveringspost i `club_empire_shop_activation` (ikke tilbagekaldt) | Database | Kun ejerens script `pnpm --filter @workspace/api-server run shop:activation …` (API'et skriver aldrig) | `not_activated` |
| 4 | Verificeret produktions-webhook: en autentificeret Production-`TEST` eller en rigtig produktions-event er modtaget (`club_empire_shop_webhook_health`) | Database, sat af API'et ved modtagelse | RevenueCat "Send test event" | `webhook_unverified` |
| 5 | Appens version (`x-club-empire-app-version`) ≥ aktiveringens `min_app_version` | Klient-header | Appen (1.1.0 sender ingen) | `update_required` |

Scriptet nægter at aktivere, hvis kontakt 4 mangler, hvis `--database` ikke er den forbundne database, eller uden `--confirm ACTIVATE-LIVE-PURCHASES` (test "owner activation script …"). `deactivate` slår live-køb fra med det samme (kontakt 3), uden genstart.

### 3.1 Versionsspærren beskytter 1.1.0

1.1.0's købsflow er `POST /quotes` → `POST /quotes/verify` → `Purchases.purchasePackage`. Når en aktivering findes, svarer begge quote-endpoints **426 `update_required`** til en app uden header eller med en version under minimum. Apple-arket åbnes aldrig, og der trækkes ingen penge (test "activation guard …"). `/shop/status` viser samtidig `appleProductionPurchasesEnabled:false` for den version.

### 3.2 Hvorfor manglende webhook-konfiguration ikke kan give "betalt men ikke leveret"

| Fejl | Følge | Test |
|---|---|---|
| Ingen Production-webhook i RevenueCat | Ingen autentificeret `TEST`/event → kontakt 4 lukket → appen viser ingen live-køb; scriptet nægter at aktivere | "missing webhook configuration …", "owner activation script …" |
| Webhook findes, men forkert/manglende secret på API'et | RevenueCats `TEST` får 401 → kontakt 4 kan ikke sættes | samme |
| Sandbox-secret sendt som produktion | Registreres kun som sandbox-sundhed | "activation guard …" |
| Verificeret produktions-event ankommer, mens kontakterne er slukket | **Leveres altid** (Apple har trukket penge), log `production_event_while_inactive` | "missing webhook configuration …", `hardening` (1a) |
| Gammel app (1.1.0) efter aktivering | 426 før betaling | "activation guard …" |

**Restrisiko, som koden ikke kan se:** Deaktiveres eller slettes Production-webhooken i RevenueCat **efter** aktivering, sendes events fra den periode aldrig (R5). Kontakt 4 husker den sidste vellykkede test. Regel for ejeren: **slå altid kontakt 3 fra (`deactivate`), før webhooken ændres, deaktiveres eller slettes**, og send en ny `TEST`, før der aktiveres igen. Tilsvarende: et produktionskøb uden låst quote får 503 og gentages kun i ca. 80 minutter (R5).

### 3.3 Rækkefølge (detaljer og go/no-go i 08 og 14)

1. Migration 0002 + deploy af API'et (kontakt 1–3 slukket: `flag_off`).
2. Sandbox-webhook til produktion (§1.4). Build 1.2.0 til TestFlight og App Review. Revieweren køber i sandbox.
3. Godkendt af Apple, **"Manually release"** valgt.
4. RevenueCat Production-webhook (med `transfer`), `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`, `ENABLE_APPLE_PRODUCTION_PURCHASES=true`, genstart → `webhook_unverified`/`not_activated`.
5. RevenueCat "Send test event" til Production-webhooken → kontakt 4.
6. `shop:activation activate --min-version 1.2.0` → `/shop/status` med header `1.2.0` viser `appleProductionPurchasesEnabled:true`; uden header `update_required`.
7. Frigiv 1.2.0 manuelt i App Store Connect. Ét rigtigt 9 kr.-køb og én refusion (08 fase G).

**Nødstop:** `shop:activation deactivate` (øjeblikkeligt). Webhooken og secrets lades være, så køb, der allerede er betalt, stadig leveres.

---

## 4. Testmatrix

| Område | Tests |
|---|---|
| F-01 testøkonomi | `ownership` "F-01 App Review …"; `hardening` "wallet environment isolation …" (1a–1e); `shopSessionDomains` "R12 step 1"; `shop.integration` (sandbox Remove Ads i SANDBOX-wallet) |
| Klient-slots | `shopSession.check.ts` M13 |
| Restore/geninstallation/nedgradering/flere enheder/gentagne restores | `ownership` "Remove Ads survives …" |
| Rækkefølge og dubletter | `ownership` "TRANSFER replay …" |
| Refusion og reversal efter transfer | `ownership` "refunds and reversed refunds …"; `hardening` (refund-state machine) |
| Én bonus pr. køber pr. døgn, samtidighed | `ownership` "Remove Ads survives …" (5 samtidige krav på 3 wallets); `shop.integration` (6 samtidige på én wallet) |
| Overtagelse | `ownership` "takeover protection …" |
| Aktivering, alle kontakter, versionsspærre, 426 | `ownership` "activation guard …"; `shop.integration` (status + 426 for 1.1.0/1.1.9/ingen header) |
| Manglende webhook-konfiguration | `ownership` "missing webhook configuration …" |
| Ejerens script | `ownership` "owner activation script …" |
| Migration | `scripts/check-migrations.mjs` (push == up, down, up×2 idempotent) |

Kør: `DATABASE_URL=postgresql://…/heliumdb pnpm test --require-db` (isoleret Postgres; produktion bruges aldrig).

## 5. Restrisici

| # | Risiko | Afbødning |
|---|---|---|
| 1 | Production-webhook deaktiveres efter aktivering (R5) | §3.2-reglen; `deactivate` først |
| 2 | Ejeren ændrer Sandbox Testing Access eller Transfer behavior | 14 §2–3; tjek før indsendelse |
| 3 | Sandbox-webhook peger kun på staging ved indsendelse | 14 §3; revieweren får "pending verification" |
| 4 | En TestFlight-testers lokale gemmefil indeholder sandbox-kontanter | Påvirker kun den enhed; ingen overførsel mellem spillere |
| 5 | En wallet bundet til sandbox modtager et rigtigt køb (ikke muligt med 1.2.0's slots, men muligt med 1.1.0 på en TestFlight-wallet) | Leveres altid, log `production_event_for_sandbox_wallet` |
| 6 | RevenueCat sender en refusion uden `original_transaction_id` og med en ny `transaction_id` | Bliver ikke koblet til køberen; ingen fejlagtig tilbagekaldelse (spillervenligt) |
| 7 | 1.1.0 i produktion får aldrig live-køb | Bevidst: opdatering kræves |
