# 03 – Testmiljø og testdata: isoleret staging-API til TestFlight

**Formål:** TestFlight-build A skal tale med en **staging**-API med **egen database**. Ingen sandbox-transaktion, wallet eller refusion må nogensinde ende i produktionsdatabasen eller påvirke produktionsøkonomien.
**Udført her:** intet. Dette er en vejledning til ejeren/den driftsansvarlige. Der er ikke oprettet servere, databaser, hemmeligheder eller webhooks. Ingen produktionsressource er rørt.

Se også `artifacts/club-empire/docs/payments-migration-runbook.md` §6 (PR #7). Det her dokument uddyber det og retter to punkter (§3.3 og §4).

---

## 1. Staging-API og database

### 1.1 Opsætning (ejer/driftsansvarlig)

1. **Separat deployment** af `artifacts/api-server` fra den sammenflettede kode (main + PR #6, #8, #9, #10, #7). Fx et separat Replit-projekt (fork) med egen "Publish", eller en anden host. Kræv HTTPS med et gyldigt certifikat: appen bygger altid `https://<EXPO_PUBLIC_DOMAIN>` (`shopApi.ts:40-44`).
2. **Egen Postgres-database.** Ved fork af Repl'en skal du sikre, at `DATABASE_URL` **ikke** er arvet fra produktionen. Kontrollér før første deploy:
   ```sql
   SELECT current_database(), inet_server_addr();   -- må IKKE være neondb / produktionens vært
   SELECT count(*) FROM club_empire_shop_wallets;   -- 0 i en ny staging-DB (fejler, hvis tabellen ikke findes endnu)
   ```
   Brug gerne databasenavnet `heliumdb`. API-integrationstestene nægter at køre mod andre databaser end den (`artifacts/api-server/tests/shop.integration.ts:11-13`, `hardening.integration.ts:27`). Så kan de også køres mod staging som røgtest.
3. **Skema:** `pnpm --filter db push` (eller `scripts/post-merge.sh`, som gør det samme, linje 4). Kør derefter verifikationen fra `payments-migration-runbook.md` §4. Alternativt `psql "$STAGING_DATABASE_URL" -v ON_ERROR_STOP=1 -f lib/db/migrations/0001_shop_refund_adjustments.up.sql` oven på et push af main-skemaet. Begge veje skal give `club_empire_shop_adjustments` med 11 kolonner.
4. **Miljø** (se `01-build-konfiguration.md` §4):
   - `ENABLE_APPLE_PRODUCTION_PURCHASES` **unset**
   - `REVENUECAT_WEBHOOK_SECRET` = ny tilfældig værdi, fx `openssl rand -hex 32`. Gem den kun i staging-hemmelighederne og i RevenueCat-webhookens Authorization-felt. **Indsæt den aldrig i chat, tickets, git eller logs.**
   - `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` unset (eller en anden tilfældig dummy)
   - `NODE_ENV=production`, `LOG_LEVEL=info`
5. **Røgtest** (skrivebeskyttet):
   ```bash
   curl -s https://$STAGING_HOST/api/healthz
   curl -s https://$STAGING_HOST/api/shop/status
   # forventet: schemaReady:true, webhookConfigured:true, appleProductionPurchasesEnabled:false, sandboxCreditsAccepted:true
   ```
6. **App-build A** bygges med `EXPO_PUBLIC_DOMAIN=$STAGING_HOST`. Verificér det på enheden som beskrevet i 01 §4.

### 1.2 Hvad staging aldrig må have

- Produktionens `DATABASE_URL`, en kopi af produktionsdata eller et dump af `club_empire_shop_*` fra produktion
- Produktionens `REVENUECAT_WEBHOOK_SECRET` eller `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`
- `ENABLE_APPLE_PRODUCTION_PURCHASES=true` ud over den midlertidige gate-test (tjekliste §8.6)

---

## 2. Syntetiske tester-wallets

Wallets er anonyme. Appen opretter en `ce_…`-identitet med `POST /api/shop/session` første gang, shoppen åbnes (PR #7 `238e840`: `components/shopApi.ts`, `game/shopSessionCore.ts`). Den gemmes lokalt **pr. API-origin** under `club-empire/shop/sessions/v2` (`{ origins: { <vært>: { current, retired[] } } }`). Den gamle nøgle `club-empire/shop/session/v1` adopteres én gang af det første origin, der kører (R11). API-loggen logger kun metode og sti, ikke bruger-id (`api-server/src/app.ts:17-25`).

**Rigtige enheds-wallets (enhed K):**

1. Testeren åbner shoppen første gang og noterer klokkeslættet (HH:MM:SS).
2. Den driftsansvarlige finder wallet'en i staging-DB'en:
   ```sql
   SELECT app_user_id, created_at FROM club_empire_shop_wallets ORDER BY created_at DESC LIMIT 5;
   ```
3. Mappingen tester ↔ enhed ↔ `app_user_id` føres i et internt testark **uden for repoet**. `app_user_id` er et pseudonym, men skal stadig ikke i git eller offentlige issues.

**Rene API-wallets** (uden enhed, til webhook-stier, der ikke kræver klienten):

```bash
curl -s -X POST https://$STAGING_HOST/api/shop/session
# -> {"appUserId":"ce_…","token":"…"}  Tokenet er en bearer-credential: gem det kun lokalt i testsessionen.
```

Syntetiske wallets kan ikke bruges til rigtige sandbox-køb, fordi RevenueCat-SDK'en på enheden konfigureres med enhedens egen wallet. De er nyttige til at teste webhook-autentificering, `ignored`-svar, gate-adfærd og levering i forkert rækkefølge, uden at testerne skal bruge tid.

**Sandbox-Apple-ID'er:** Opret ét pr. tester i App Store Connect → Users and Access → Sandbox. Brug Danmark som storefront for at se DKK. Ryd købshistorikken mellem testrunder (Indstillinger → App Store → Sandbox-konto → Administrer, eller App Store Connect → Sandbox → Clear Purchase History), så Remove Ads kan købes igen.

---

## 3. RevenueCat: sandbox-webhook til staging

### 3.1 Valg (ejerbeslutning)

I dag findes én sandbox-integration til `https://club-empire.replit.app/api/shop/webhook/revenuecat` (`docs/production-payments-readiness.md:29-38`).

| Mulighed | Fordel | Ulempe |
|---|---|---|
| **A. Ekstra webhook-integration** (Environment: Sandbox, app `app70ace5ecfe`) til `https://$STAGING_HOST/api/shop/webhook/revenuecat` med staging-hemmeligheden. Den eksisterende integration bevares. *Kræver, at RevenueCat-projektet tillader flere webhook-integrationer. Bekræft det i dashboardet.* | Ingen ændring af den eksisterende integration | Sandbox-events leveres til **begge** servere. Produktion kender ikke staging-wallets og svarer `503 wallet_missing` (`shop.ts:1395-1396`). RevenueCat prøver derfor igen et stykke tid, hvilket giver støj i produktionsloggen, men **ingen kreditering**. Sætter produktionen `ENABLE_APPLE_PRODUCTION_PURCHASES=true` (med PR #7 udrullet), svares der i stedet `200 ignored`. |
| **B. Flyt den eksisterende sandbox-integration** midlertidigt til staging-URL'en og staging-hemmeligheden | Ingen støj i produktion | Eksisterende TestFlight-builds, der peger på produktion, får ingen sandbox-kreditering i testperioden. Den oprindelige URL og hemmelighed skal **genskabes** bagefter. Notér den præcise konfiguration før ændringen (uden at kopiere hemmeligheden ud). |

### 3.2 Event-typer på staging-integrationen

`initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed`. Kun **App Store**-appen `app70ace5ecfe`, **ikke** Test Store.

### 3.3 Forbindelsestest

Brug "Send test event" i RevenueCat. Staging svarer `{"received":true,"test":true}`, og loggen viser `POST /api/shop/webhook/revenuecat 200`. Får du 401, matcher Authorization-headeren ikke `REVENUECAT_WEBHOOK_SECRET`.

**Rettelse til runbook §6.3:** En sandbox-refusion via "App Store Connect → Sandbox → Refund" eller RevenueCat-dashboardet er **ikke verificeret** og forventes ikke at være mulig for App Store-consumables (se tjekliste §8.0). Brug §4 nedenfor.

---

## 4. Syntetiske refusions-webhooks mod staging (hybrid-test)

**Formål:** Clawback, restore og Remove Ads-tilbagekaldelse testes ende-til-ende på enheden, selvom Apple sandbox ikke kan udløse `CANCELLATION`/`REFUND_REVERSED`. Købet er et **rigtigt** sandbox-køb. Kun refusions-eventet er syntetisk.

**Sikkerhed:**
- Kun mod staging. Scriptet nægter produktionsværten og kræver, at `/shop/status` siger `sandboxCreditsAccepted:true`, undtagen i gate-testen.
- Hemmeligheden indtastes skjult (`read -s`), eksporteres ikke, skrives ikke til disk og fjernes fra shell-historikken.
- Payloaden bruger `environment: SANDBOX`. Den kan aldrig ligne et produktionskøb.

### 4.1 Find transaktionen

```sql
-- På STAGING-DB: seneste køb for testerens wallet
SELECT transaction_id, product_id, cash_amount, acknowledged_at, reversed_at, created_at
FROM club_empire_shop_transactions
WHERE app_user_id = :'wallet'
ORDER BY created_at DESC LIMIT 5;

-- Remove Ads-købet ligger i event-ledgeren (ikke i transactions)
SELECT event_id, transaction_id, event_type, environment, occurred_at
FROM club_empire_shop_webhook_events
WHERE app_user_id = :'wallet' AND product_id = 'dk.asstudio.footballclubinc.remove_ads'
ORDER BY occurred_at DESC;
```

### 4.2 Send-script (gem lokalt, ikke i repoet)

```bash
#!/usr/bin/env bash
# Usage: STAGING_HOST=fci-staging.example.app ./rc-synthetic.sh CANCELLATION <app_user_id> <transaction_id> <product_id>
set -euo pipefail
TYPE="$1"; USER_ID="$2"; TX="$3"; PRODUCT="$4"
: "${STAGING_HOST:?set STAGING_HOST}"
case "$STAGING_HOST" in
  *club-empire.replit.app*|"") echo "REFUSED: production host" >&2; exit 1;;
esac
case "$TYPE" in CANCELLATION|REFUND_REVERSED) ;; *) echo "REFUSED: type" >&2; exit 1;; esac
STATUS=$(curl -fsS "https://$STAGING_HOST/api/shop/status")
echo "$STATUS" | grep -q '"sandboxCreditsAccepted":true' || [ "${ALLOW_GATE_TEST:-}" = 1 ] \
  || { echo "REFUSED: staging gate is on (set ALLOW_GATE_TEST=1 only for checklist 8.6)" >&2; exit 1; }
read -r -s -p "Staging webhook secret: " SECRET; echo
NOW_MS=$(( $(date +%s) * 1000 ))
TS_MS="${EVENT_TS_MS:-$NOW_MS}"          # override to test out-of-order delivery
EVENT_ID="synthetic-$(date +%s)-$RANDOM"
BODY=$(cat <<JSON
{"api_version":"1.0","event":{
 "id":"$EVENT_ID","type":"$TYPE","environment":"SANDBOX","store":"APP_STORE",
 "app_id":"app70ace5ecfe","app_user_id":"$USER_ID","original_app_user_id":"$USER_ID",
 "product_id":"$PRODUCT","transaction_id":"$TX","original_transaction_id":"$TX",
 "event_timestamp_ms":$TS_MS,"cancel_reason":"${CANCEL_REASON:-CUSTOMER_SUPPORT}"}}
JSON
)
curl -sS -X POST "https://$STAGING_HOST/api/shop/webhook/revenuecat" \
  -H "Content-Type: application/json" \
  -H @<(printf 'Authorization: Bearer %s\n' "$SECRET") \
  --data "$BODY"
echo; unset SECRET
```

Forventede svar (PR #7, `shop.ts` på `238e840`). Sæt `CANCEL_REASON=UNKNOWN` (eller en tom streng) for at teste `cancel_reason`-filteret (tjekliste §8.7). Bemærk: en tom streng sender `"cancel_reason":""`, som også ignoreres. Fjern feltet manuelt for at teste et helt manglende felt.

| Situation | Svar |
|---|---|
| Ny refusion/genindsættelse registreret | `200 {"received":true,"ignored":false}` |
| Samme `id` igen | `200 {"received":true,"ignored":true}` (duplicate) |
| Forkert hemmelighed | `401` |
| Wallet findes ikke | `503` (`wallet_missing`) |
| Gaten slået til på staging (§8.6) | `200 {"received":true,"ignored":true}` + log `sandbox_event_on_production_server` |
| `CANCELLATION` uden `cancel_reason = CUSTOMER_SUPPORT` | `200 {"received":true,"ignored":true}` + log `cancellation_not_refund` (ingen clawback) |
| 2. refunderede, claimede køb på samme wallet inden for 90 dage | Normalt svar + `warn` `refund_abuse_flag` (kun log) |

Gentag med samme `EVENT_ID` for at teste idempotens: kopiér body'en, og send den igen. Sæt `EVENT_TS_MS` til en ældre værdi for at teste levering i forkert rækkefølge (tjekliste 8.3.4).

**Begrænsning:** Ved Remove Ads ændrer et syntetisk event kun serverens signal (`adFreeRevoked`). RevenueCats `CustomerInfo` har stadig entitlementet aktivt, så shoppen genaktiverer ad-free ved åbning (tjekliste 8.4.2).

### 4.3 Kontrol efter hvert trin

```sql
SELECT kind, cycle, requested_amount, applied_amount, withdrawn_at, acknowledged_at
FROM club_empire_shop_adjustments WHERE transaction_id = :'tx' ORDER BY cycle, kind;

SELECT event_id, event_type, environment, occurred_at, received_at
FROM club_empire_shop_webhook_events WHERE transaction_id = :'tx' ORDER BY occurred_at;
```

---

## 5. Indsamling af RevenueCat-sandbox-webhook-loggen til betalingsteamet

**Hvorfor:** PR #7 antager, at Apple-refusioner af consumables kommer som `CANCELLATION` (med `cancel_reason`), at tilbageførsler kommer som `REFUND_REVERSED`, og at Remove Ads kommer som `NON_RENEWING_PURCHASE` (`docs/payments-refund-state-machine.md` §1). Antagelserne skal bekræftes ud fra **rigtige** RevenueCat-events, før produktionsgaten åbnes.

### 5.1 Hvad der skal indsamles

Fra hvert **rigtigt** event, RevenueCat har leveret til staging under testen (køb) og evt. senere til produktion (refusioner fra rigtige kunder, når de kommer):

| Felt | Formål |
|---|---|
| `type` | `INITIAL_PURCHASE` / `NON_RENEWING_PURCHASE` / `CANCELLATION` / `REFUND_REVERSED` / `TEST` |
| `environment` | `SANDBOX` / `PRODUCTION` |
| `store`, `app_id` | `APP_STORE`, `app70ace5ecfe` |
| `product_id` | Hvilket produkt (consumable vs. Remove Ads) |
| `cancel_reason` | Kun ved `CANCELLATION` (fx `CUSTOMER_SUPPORT`) |
| `event_timestamp_ms`, `purchased_at_ms` | Rækkefølge |
| `id` | Kun de første 8 tegn (dubletter kan genkendes) |
| `transaction_id` | **Hashet** (`sha256`, første 12 hex-tegn), så samme køb kan korreleres uden at udlevere ID'et |
| HTTP-svar fra staging | 200/401/503 og `ignored` |

**Udelad altid:** Authorization-headeren, `app_user_id`/`original_app_user_id`/`aliases` (erstat med testerens alias fra testarket), `subscriber_attributes`, e-mail, IP, land/valuta-detaljer ud over det nødvendige og hele rå payloads.

### 5.2 Kilder

1. **RevenueCat-dashboardet** (ejer, kun læsning): Customer → testerens kunde → Customer History / event-detaljer, og Integrations → Webhooks → integrationens leveringshistorik, hvis den vises. Kopiér **kun** felterne i 5.1 manuelt, eller gem JSON lokalt og redigér med filteret nedenfor. Selve dashboardet ændres ikke.
2. **Staging-DB** (`club_empire_shop_webhook_events`, `club_empire_shop_transactions`): Den bekræfter `type`, `environment`, `store`, `product_id` og tidsstempler, men gemmer **ikke** `cancel_reason`. Til det skal kilde 1 bruges.
3. **Staging-loggen:** Kun statuskoder og `reason` (fx `refund_event_before_purchase`, `sandbox_event_on_production_server`). Pino redigerer allerede `authorization` og `cookie` væk (`api-server/src/lib/logger.ts:7-11`), og request-serializeren logger kun metode og sti (`app.ts:19-26`). Kontrollér alligevel loggen for hemmeligheder, før den deles.

### 5.3 Redigeringsfilter (lokalt, til JSON gemt fra dashboardet)

```bash
# events.json: et array af RevenueCat event-objekter gemt lokalt. Output (events-redacted.ndjson) kan deles.
jq -c '.[]' events.json | while IFS= read -r ev; do
  tx=$(printf '%s' "$ev" | jq -r '.transaction_id // ""')
  tx_hash=$(printf '%s' "$tx" | sha256sum | cut -c1-12)
  printf '%s' "$ev" | jq -c --arg h "$tx_hash" '{
    type, environment, store, app_id, product_id, cancel_reason,
    event_timestamp_ms, purchased_at_ms,
    id_prefix: ((.id // "")[0:8]), tx_hash: $h }'
done > events-redacted.ndjson
```

Enklere alternativ: udfyld tabellen i 5.1 manuelt (få events i en testrunde).

### 5.4 Aflevering

- Ét dokument pr. testrunde med dato, build-nummer, staging-vært (uden hemmeligheder), tabellen fra 5.1 og et svar på disse spørgsmål:
  1. Har Remove Ads-købet `type` `NON_RENEWING_PURCHASE` eller `INITIAL_PURCHASE`?
  2. Har consumable-køb `NON_RENEWING_PURCHASE`?
  3. Er der observeret nogen `CANCELLATION`? Hvilken `cancel_reason`? (Forventet: ingen i sandbox, se tjekliste §8.0.)
  4. Er der observeret nogen `REFUND_REVERSED`? (Forventet: nej.)
  5. De øvrige spørgsmål i `artifacts/club-empire/docs/revenuecat-event-verification.md` (PR #7), afsnit "Kræver ejerens sandbox-log", punkt 1–8. Især: er `transaction_id` i en refusion den samme som i købet, og er `app_user_id` stadig wallet-id'et?
- **Logs fra løsning C og filteret:** `refund_abuse_flag`-linjer indeholder `appUserId` og `transactionIds`. Erstat dem med testerens alias og `tx_hash`, før de deles. `cancellation_not_refund`-linjer indeholder kun `cancelReason`, miljø, store og produkt, og kan deles.
- Spørgsmål 3 og 4 kan først besvares endeligt ud fra **produktions**-events efter go-live. Hold øje med de første rigtige refusioner, og bekræft dem i RevenueCats log, før refusionsmisbrugs-flaget/købsspærring aktiveres.

---

## 6. Nulstilling af staging

Kun på **staging**. Kør altid `SELECT current_database();` først.

**Én tester-wallet** (respekterer fremmednøgler):

```sql
BEGIN;
DELETE FROM club_empire_shop_adjustments  WHERE app_user_id = :'wallet';
DELETE FROM club_empire_shop_ad_claims    WHERE app_user_id = :'wallet';
DELETE FROM club_empire_shop_ad_nonces    WHERE app_user_id = :'wallet';
DELETE FROM club_empire_shop_webhook_events WHERE app_user_id = :'wallet';
DELETE FROM club_empire_shop_transactions WHERE app_user_id = :'wallet';
DELETE FROM club_empire_shop_quotes       WHERE app_user_id = :'wallet';
DELETE FROM club_empire_shop_wallets      WHERE app_user_id = :'wallet';
COMMIT;
```

Med PR #7 `238e840` behøver enheden ikke længere at slette appen: næste kald får 401, den slettede session pensioneres, og der oprettes én ny staging-wallet, når shoppen åbnes. Den pensionerede session bliver liggende lokalt (højst 5 pr. origin) og giver stille 401 i ShopSync. Ønskes en helt ren enhed, slettes appen. "Reset club" i More nulstiller kun spillet, ikke shop-sessionerne.

**Hele staging** (mellem testrunder):

```sql
TRUNCATE club_empire_shop_adjustments, club_empire_shop_ad_claims, club_empire_shop_ad_nonces,
         club_empire_shop_webhook_events, club_empire_shop_transactions, club_empire_shop_quotes,
         club_empire_shop_wallets;
-- club_empire_shop_webhook_secrets røres ikke
```

**Sandbox-Apple-ID:** Ryd købshistorikken (§2). **Enheder:** Slet appen. **RevenueCat:** Sandbox-kunder kan blive liggende. De er adskilt fra produktion via `environment`.

**Efter sidste testrunde:** Webhook-konfigurationen stilles tilbage efter ejerens valg i §3.1. Staging kan lukkes ned eller beholdes til næste release. Staging-sessioner følger ikke med til produktion (R8 løst). For U-enheder er den gamle produktionsidentitet dog bundet til staging (R11). Notér det pr. enhed, og slet appen, hvis enheden senere skal bruges til produktionstest med en ren identitet.
