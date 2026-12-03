# RevenueCat-events: verifikation mod dokumentationen

**Dato:** 2026-12-03 · **Gælder:** `artifacts/api-server/src/routes/shop.ts` (`handleRevenueCatWebhook`, `REVENUECAT_REFUND_STATE_BY_EVENT_TYPE`, `revenueCatCancellationIsRefund`)
**Produkter:** fem kontantpakker (consumables, `club_empire_cash_{small,club,major,elite,empire}_v1`) og Remove Ads (non-consumable, `dk.asstudio.footballclubinc.remove_ads` / Test Store `club_empire_remove_ads_v1`). Kilde: `artifacts/club-empire/components/revenueCatProducts.ts`. **Appen har ingen abonnementer.**

## Sådan er der verificeret (vigtigt forbehold)

- Arbejdsmiljøets netværk **blokerer revenuecat.com** (WebFetch: DNS-fejl; curl: proxy 403). Siderne kunne derfor ikke hentes og læses i deres helhed.
- Verifikationen bygger på **websøgning begrænset til revenuecat.com**. Søgemaskinen returnerer uddrag af de officielle sider. Citaterne nedenfor er gengivet, som søgeresultatet viste dem. De er **ikke** sammenholdt ord for ord med den levende side.
- Alt, der kun kan afgøres af en rigtig event fra appens eget projekt, står under **"kræver ejerens sandbox-log"**. Der er ikke gættet.

Kilder (officielle):
- Event Types and Fields: <https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields>
- Sample Events: <https://www.revenuecat.com/docs/integrations/webhooks/sample-events>
- Webhooks (levering, gentagelser): <https://www.revenuecat.com/docs/integrations/webhooks>
- Common Webhook Flows: <https://www.revenuecat.com/docs/integrations/webhooks/event-flows>

Sekundære kilder (kun som støtte, ikke autoritative):
- RevenueCat Community, *Clarification on Webhooks and Error Handling for In-App Purchases (Non-Subscription)*: <https://community.revenuecat.com/sdks-51/clarification-on-webhooks-and-error-handling-for-in-app-purchases-non-subscription-7073>
- RevenueCat Community, *There are inconsistencies in the webhooks documentation*: <https://community.revenuecat.com/general-questions-7/there-are-inconsistencies-in-the-webhooks-documentation-7716>

## a) Refusion af et engangskøb = `CANCELLATION`, og `cancel_reason`

**Bekræftet (Event Types and Fields):**
- `CANCELLATION`: *"A subscription or non-renewing purchase was canceled or refunded."* Refusion af en consumable/non-consumable kommer altså som `CANCELLATION`.
- `cancel_reason`: *"Reason for CANCELLATION. This isn't included on other events."*
- Mulige værdier (afsnittet *Cancellation and Expiration Reasons*):

| Værdi | Betydning ifølge docs | Relevant for os? |
|---|---|---|
| `UNSUBSCRIBE` | Kunden har selv opsagt (abonnement) | Nej, ingen abonnementer |
| `BILLING_ERROR` | *"Apple, Amazon, or Google could not charge the subscriber using their payment method."* | Nej, abonnement |
| `DEVELOPER_INITIATED` | Udvikleren har annulleret abonnementet | Nej, abonnement |
| `PRICE_INCREASE` | Kunden accepterede ikke en prisstigning | Nej, abonnement |
| `CUSTOMER_SUPPORT` | Refusion via Apple support (samt Google/web via RevenueCat og Amazon support) | **Ja: dette er refusionen** |
| `UNKNOWN` | Apple oplyste ingen årsag (kun App Store) | Uvist, se sandbox-log |
| `SUBSCRIPTION_PAUSED` | Kun på `EXPIRATION`, kun Google Play | Nej |

**Fund i koden før denne ændring:** `REVENUECAT_REFUND_STATE_BY_EVENT_TYPE` behandlede **enhver** `CANCELLATION` som refusion. For vores produkter bør der kun komme `CUSTOMER_SUPPORT`. Docs beskriver dog `CANCELLATION` generelt som *"canceled or refunded"*, og `UNKNOWN` findes for App Store. Antagelsen "enhver CANCELLATION = refusion" var derfor ikke dokumenteret.

**Rettelse:** `revenueCatCancellationIsRefund(event)` (`shop.ts`). Kun `CANCELLATION` med `cancel_reason = CUSTOMER_SUPPORT` (uanset store/små bogstaver) tæller som refusion. Alle andre `CANCELLATION`-events, også dem uden `cancel_reason`, gør følgende:
- De besvares med 200 `{ ignored: true }`, så RevenueCat ikke gentager dem.
- De gemmes **ikke** i event-loggen. De kan derfor hverken trække kontanter tilbage eller fjerne Remove Ads.
- De logges som `warn` med `reason: "cancellation_not_refund"` og `cancelReason`, så ejeren opdager det.

Valget er sikkert for spilleren: En ægte refusion med en uventet årsag giver i værste fald en manglende clawback, aldrig et fejlagtigt fradrag. Tests: `shop.integration.ts` (Remove Ads: manglende årsag, `UNSUBSCRIBE`, `BILLING_ERROR` og `UNKNOWN` fjerner ikke berettigelsen; kontantpakke: manglende årsag, `UNSUBSCRIBE` og `DEVELOPER_INITIATED` giver ingen clawback).

## b) `REFUND_REVERSED`

**Bekræftet:** Event-typen hedder præcis `REFUND_REVERSED`. Den står på *Event Types and Fields*, og der findes et eksempel, *"Refund Reversed"*, på *Sample Events*. Ifølge platformtabellen understøttes den **kun for App Store**. Google Play, Amazon, Stripe, Promo, Roku og RevenueCat Billing er markeret som ikke understøttet. Dokumentationen nævner også (for abonnementer), at eventen kun sendes, når den seneste periode er refunderet.

**Vores handler matcher:** `REFUND_REVERSED → reinstated` i `REVENUECAT_REFUND_STATE_BY_EVENT_TYPE`. Eventen identificeres på samme felter som købet (`transaction_id`, `app_user_id`, `product_id`) og ordnes efter `event_timestamp_ms`. Der læses ingen felter, som er specifikke for `REFUND_REVERSED`.

**Ikke verificeret:** den præcise feltliste i eksempel-payloaden for `REFUND_REVERSED`. Siden kunne ikke læses i sin helhed (se forbehold).

## c) Køb af Remove Ads og kontantpakker samt identifikatorer

**Bekræftet:**
- `NON_RENEWING_PURCHASE`: *"A customer has made a purchase that won't auto-renew."* Consumables og andre køb, der ikke er abonnementer, bruger denne type. Koden accepterer `NON_RENEWING_PURCHASE` og `INITIAL_PURCHASE` som køb, så den er tolerant over for begge.
- `environment`: *"Store environment: SANDBOX or PRODUCTION"*. Feltet er altid med. Koden afviser alt andet end `SANDBOX`/`PRODUCTION` og kræver det rigtige webhook-secret til hvert miljø.
- `app_user_id` er det aktuelle id, `original_app_user_id` det oprindelige, og `aliases` indeholder andre id'er for samme kunde. Alle tre findes i eksempel-payloads.
- `transaction_id` er butikkens transaktions-id. `original_transaction_id` beskrives abonnementsorienteret (*"transaction_id of the original transaction in the subscription"*). I eksemplet på et engangskøb har de to felter samme værdi.
- **Promotional grants** kommer også som `NON_RENEWING_PURCHASE`, men med `store = PROMOTIONAL`. Koden afviser dem, fordi `store` skal være `APP_STORE` (eller `TEST_STORE` i sandbox), og `app_id` skal være godkendt.

**Idempotensnøgler i koden (korrekte i forhold til docs):**
- **Event:** `id` er primærnøgle i `club_empire_shop_webhook_events`. Docs: *"keep track of the event id we send with each webhook to ensure you are processing the event only once"*. Gentagelser genbruger samme `id` og `event_timestamp_ms`, og RevenueCat gentager op til 5 gange.
- **Kreditering:** `transaction_id` er unik i `club_empire_shop_transactions`. En ny `id` med samme `transaction_id` krediterer aldrig igen (testet). Den sekundære kilde anbefaler netop `transaction_id` til engangskøb.
- `original_transaction_id`, `original_app_user_id` og `aliases` bruges **ikke**. Det er bevidst: For en consumable er `transaction_id` unik pr. køb. Til en non-consumable kan en restore give samme `original_transaction_id` med en ny `transaction_id`. Det er ligegyldigt, fordi Remove Ads aldrig krediterer kontanter.
- Ejerskab: `app_user_id` skal matche wallet'en (`club_empire_shop_wallets.app_user_id`). Ellers svares 503 (wallet mangler) eller `mismatch`.

## d) Event-typer, der modtages men ignoreres

Koden behandler kun `INITIAL_PURCHASE`, `NON_RENEWING_PURCHASE`, `CANCELLATION` (kun refusion) og `REFUND_REVERSED`. Alle andre typer besvares med 200 `{ ignored: true }`, efter at autorisation, miljø, store, app og produkt er kontrolleret. Der skrives intet i databasen.

| Type | Docs | Hvorfor det er sikkert at ignorere |
|---|---|---|
| `TEST` | *Sendt fra dashboardets testværktøj*. Bruger en købslignende eksempel-payload. | Koden returnerer `{ test: true }` **før** al miljø-, produkt- og DB-logik. TEST kan aldrig kreditere, heller ikke med et ægte produkt-id og `PRODUCTION`. Det er testet ("dashboard connection test is not a purchase"). |
| `TRANSFER` | *"A transfer of transactions and entitlements was initiated between App User ID(s)."* Sendes kun til modtageren og indeholder `transferred_from`/`transferred_to`. | Den flytter ikke kontanter (kontanter ligger i gemmefilen). Se dog risikoen nedenfor. |
| `RENEWAL`, `PRODUCT_CHANGE`, `UNCANCELLATION`, `EXPIRATION`, `BILLING_ISSUE`, `SUBSCRIPTION_PAUSED`, `SUBSCRIPTION_EXTENDED` | Abonnementshændelser | Ingen abonnementer i appen |
| Øvrige typer i docs (fx `TEMPORARY_ENTITLEMENT_GRANT`, `INVOICE_ISSUANCE`, `VIRTUAL_CURRENCY_TRANSACTION`, `EXPERIMENT_ENROLLMENT`, `SUBSCRIBER_ALIAS`) | Er ikke bekræftet enkeltvis i søgeresultaterne | Ukendte typer giver aldrig kredit (allowlist og ikke blocklist) |

**Kendt begrænsning (TRANSFER):** Flyttes et køb til et andet App User ID, kan en senere refusion komme med det nye `app_user_id`. Koden ser det som `mismatch` (200, ignoreret) og laver **ingen** clawback. Det går ud over butikken, ikke spilleren. Det er ikke ændret her.

## Kræver ejerens sandbox-log

Følgende kan kun afgøres med rigtige events fra RevenueCat-dashboardets event-log/webhook-historik for **dette projekt** (sandbox/TestFlight). Kopiér payloaden uden `Authorization`-header:

1. **Kontantpakke-køb:** Er `type` `NON_RENEWING_PURCHASE` (eller `INITIAL_PURCHASE`)? Er `store = APP_STORE` og `app_id = app70ace5ecfe`? Er `app_user_id` lig med wallet-id'et?
2. **Remove Ads-køb:** Hvilken `type` kommer? Er `product_id = dk.asstudio.footballclubinc.remove_ads`?
3. **Refusion af en kontantpakke:** Kommer `CANCELLATION` med `cancel_reason = CUSTOMER_SUPPORT`, eller `UNKNOWN`/manglende? Er `transaction_id` **samme værdi** som i købs-eventen? Hvis ikke, når refusionen aldrig købet (det bliver liggende som `refund_event_before_purchase`).
4. **Refusion:** Er `app_user_id` stadig wallet-id'et, eller et alias/`original_app_user_id`?
5. **`REFUND_REVERSED`:** den faktiske payload, herunder `transaction_id` og om `cancel_reason` er med.
6. **`event_timestamp_ms`** på refusion og reversal i forhold til købet (vores rækkefølgelogik).
7. **`TEST`-event fra dashboardet:** hvilke felter (`environment`, `product_id`) den bærer. Koden ignorerer dem uanset.
8. Om der overhovedet kommer `CANCELLATION` med en anden årsag end `CUSTOMER_SUPPORT` for disse produkter. Søg i API-loggen efter `cancellation_not_refund`.

Indtil punkt 3 og 4 er bekræftet, må `ENABLE_APPLE_PRODUCTION_PURCHASES` ikke sættes til `true` (se `production-payments-readiness.md`).
