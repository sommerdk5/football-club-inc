# 14 – Ejer-vejledning: fra build 6 til rigtige køb

**Til:** ejeren (sommerdk5). **Dato:** 2026-12-03. **Gren:** `claude/payments-production-integrity` (PR #7).
**Status:** vejledning. Intet af dette er udført. Ingen agent har rørt RevenueCat, App Store Connect, AdMob, EAS/Expo, Replit-secrets eller produktionsdatabasen.
**Baggrund (teknik og officielle citater):** `artifacts/club-empire/docs/payments-app-review-and-activation.md`. **Rækkefølge og go/no-go:** `08-betalinger-raekkefoelge.md`.
**Henvisninger** til 01–13 gælder filerne på `claude/testflight-plan`.

Gør trinene i rækkefølge. Et trin må først startes, når det forrige er **GO**.

> **Verificeret af ejeren 2026-12-03 (RevenueCat-dashboardet, kun læst, intet ændret):**
> - Project settings: "Transferring purchases seen on multiple App User IDs" = **Transfer to new App User ID**; "Use a different behavior for sandbox" = **fra**; Sandbox testing access = **Anybody** → §2.1 og §2.2 er **GO**.
> - Webhook **"Club Empire development sandbox purchases"**: Active, URL `https://club-empire.replit.app/api/shop/webhook/revenuecat`, **Sandbox only**, app *Football Club Inc. – iOS*, events Initial purchase, Cancellation, Non renewing purchase, Refund reversed. **Transfer er IKKE valgt.** Leveringer OK siden 2026-11-28 (5 gamle fejl 2026-11-28 ca. 20:40–20:48 UTC, irrelevante).
> - Webhook **"Football Club Inc. – Production"**: **findes allerede** og er Active, URL `https://club-empire.replit.app/api/shop/webhook/revenuecat/production`, **Production only**, samme iOS-app, samme 4 events, **Transfer IKKE valgt**, Authorization-header sat, HMAC fra, ingen events leveret nogensinde.
> - Production-webhooken alene kan **ikke** aktivere live-køb: de øvrige kontakter (§7: `ENABLE_APPLE_PRODUCTION_PURCHASES`, `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`, aktiveringsposten, verificeret test-event, app ≥ 1.2.0) er stadig slået fra.

---

## 1. Hvilket domæne bruger build 6? (5 min)

Formål: at vide, om eksisterende installationer (1.1.0, build 6) taler med produktions-API'et `club-empire.replit.app`. Det afgør, om spillernes wallet bevares ved opdatering (R11).

**Uden IPA (nemmest):**
1. Åbn Replit → produktions-Repl'et → **Deployments → Logs**.
2. Åbn appen (build 6) på en iPhone og gå til **Shop**. Notér klokkeslættet.
3. I loggen skal du i samme minut se `GET /api/shop/status` (og evt. `/api/shop/ads/status`).

**Med IPA** (hvis du kan hente den fra Expo/Launch): se 12 §4 punkt 4, linjen `strings … | grep -E '\.replit\.(app|dev)'`.

| Resultat | Beslutning |
|---|---|
| Kald fra enheden ses i produktionsloggen / `strings` viser kun `club-empire.replit.app` | **GO**. Build B skal bygges med præcis samme domæne (§5) |
| Kaldene ses ikke, eller `strings` viser et andet domæne | **STOP.** Sig det til betalingsteamet. Domænet skal tilføjes i `LEGACY_SHOP_SESSION_ORIGINS`, før build B |

Notér resultatet i 06 §10.

---

## 2. RevenueCat: tjek to indstillinger (5 min, kun kig, ret ikke noget uden grund)

Log ind på app.revenuecat.com → projektet med Football Club Inc.

**2.1 Transfer behavior**
1. **Project Settings → General** (eller **Project settings → Restore Behavior**; navnet kan variere).
2. Feltet hedder *Transfer behavior* / *Restore behavior*.
3. **Forventet: "Transfer to new App User ID"** (RevenueCats standard; anbefalet til apps uden login).

**2.2 Sandbox Testing Access**
1. **Project Settings → Sandbox testing access** (eller under appen *Football Club Inc. – iOS*).
2. **Forventet: "Anybody"** (standard).

| Resultat | Beslutning |
|---|---|
| Begge som forventet | **GO** (verificeret 2026-12-03, se øverst) |
| Transfer behavior er "Keep with original App User ID" eller andet | **STOP.** Restore efter geninstallation virker så ikke. Skift kun efter aftale |
| Sandbox Testing Access er "Nobody" eller en allowlist | **STOP før App Review.** Apples reviewer får så ikke Remove Ads og kan afvise appen. Sæt "Anybody" |

Hvorfor: RevenueCat skriver, at "Transfer to new App User ID" sørger for, at "the customer restoring gets access to any purchased content, but only one customer at a time can have access". Og at sandbox-køb som standard "grant entitlements and in-app currency to any customer".

---

## 3. RevenueCat: webhooks og events (10 min)

**3.1 Hvor**
**Integrations → Webhooks** (i venstremenuen under projektet). Hver webhook har en indstillingsside og en liste over leverede events ("Recent deliveries"/"Events").

**3.2 Hvad der skal være der før App Review**

| Webhook | URL | Miljø | App | Events | Authorization |
|---|---|---|---|---|---|
| Sandbox (produktion) | `https://club-empire.replit.app/api/shop/webhook/revenuecat` | **Sandbox** | Apple-appen `app70ace5ecfe` | `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed`, **`transfer`** | samme værdi som `REVENUECAT_WEBHOOK_SECRET` på produktions-API'et |
| Sandbox (staging), kun under build A-test | `https://<staging>/api/shop/webhook/revenuecat` | Sandbox | samme | samme | staging-hemmeligheden |

Den første er **nødvendig**: App Reviews køb er sandbox-køb mod produktions-API'et. Uden den bliver reviewerens kontantkøb hængende i "pending verification". To sandbox-webhooks samtidig er i orden. Hver server svarer 503 ("ukendt wallet") på den andens køb, og RevenueCat opgiver de leveringer efter ca. 80 minutter. Det er støj i leveringslisten, ikke en fejl.

**Production-webhooken findes allerede** (verificeret 2026-12-03, se øverst). Den skal **ikke** oprettes, men verificeres ved aktivering (§7.1/§7.2).

**3.2a Obligatorisk trin ved deployment af 1.2.0-serveren (kræver ejerens godkendelse): slå `Transfer` til på BEGGE webhooks**
- I dag mangler `Transfer` på både sandbox- og Production-webhooken. 1.2.0-serveren (PR #7) bruger `TRANSFER` til at flytte Remove Ads-ejerskab ved restore efter geninstallation (08 B12). Uden eventet får en spiller, der geninstallerer og trykker Restore, ikke Remove Ads tilbage på serveren.
- Den nuværende main-server bruger ikke eventet, så det giver intet at slå det til før. Gør det **i forbindelse med** produktions-deployment af 1.2.0-serveren (Gate 3, 10 §7), efter at den nye server kører:
  1. RevenueCat → Integrations → Webhooks → "Club Empire development sandbox purchases" → events: sæt flueben ved **Transfer** → Save.
  2. Samme for "Football Club Inc. – Production".
  3. "Send test event" på begge → `{"received":true,"test":true}`.
- Ingen andre felter ændres (URL, miljø, app, Authorization).

**3.3 Sådan tjekker du events**
1. Åbn webhooken → **Send test event**. Forventet svar: `{"received":true,"test":true}`. Fejl 401 betyder forkert hemmelighed.
2. Efter et testkøb: åbn **Customers**, søg på App User ID'et (`ce_…`, slå det op i databasen, fx nyeste række i `club_empire_shop_wallets`), og åbn kundens **event-historik**. Se efter:
   - Køb: `NON_RENEWING_PURCHASE` (eller `INITIAL_PURCHASE`), `environment: SANDBOX`, `store: APP_STORE`, `app_id: app70ace5ecfe`.
   - Restore efter geninstallation: `TRANSFER` med `transferred_from` (gammelt id) og `transferred_to` (nyt id).
   - Refusion (kun rigtige køb, §8): `CANCELLATION` med `cancel_reason: CUSTOMER_SUPPORT`.
3. Webhook-siden viser leveringsstatus. Grøn/200 er godt. 503 betyder, at serveren venter på noget (fx et køb uden låst quote) og får RevenueCat til at prøve igen (op til 5 gange over ca. 80 minutter).

**Vigtig regel:** Slå aldrig Production-webhooken fra og slet den aldrig, mens live-køb er aktive. RevenueCat sender **aldrig** events fra en periode, hvor webhooken var slået fra. Slå først aktiveringen fra (§7.4).

---

## 4. Database: backup og migration (ved Gate 3)

Følg **11** (`11-database-backup-migration-rollback.md`) med disse ændringer, fordi PR #7 nu har **to** migrationer:

1. **§0 (hvad er nyt):** forvent `A lib/db/migrations/0001_…`, `A lib/db/migrations/0002_wallet_environment_ownership_activation.{up,down}.sql` og `M lib/db/src/schema/club-shop.ts`. En `0002` er nu **forventet** (11 sagde "no-go" ved en 0002, fordi den ikke fandtes dengang).
2. **§1–§4 (backup og gendannelsestest):** uændret. Tag backuppen **før** begge migrationer.
3. **§5 (migration):** kør `0001.up.sql`, derefter `0002.up.sql`, begge med `-v ON_ERROR_STOP=1`, `lock_timeout 5s`. Hent filerne med `git show <RC_SHA>:lib/db/migrations/<fil>` og notér sha256.
4. **§6 (verifikation):** som 11 §6 og `payments-migration-runbook.md` §9:
   ```sql
   SELECT environment, count(*) FROM club_empire_shop_wallets GROUP BY 1;
   SELECT count(*) FROM club_empire_shop_activation;      -- skal være 0
   ```
   `diff` mod `expected-rc` (11 §2) skal være tom.
5. **Efter publish:** `curl -s https://club-empire.replit.app/api/shop/status` → `"schemaReady":true`, `"appleProductionPurchasesEnabled":false`, `"productionPurchasesBlockedReason":"flag_off"`, `"sandboxTestEconomy":true`.
6. **Rollback:** 11 §7. Rul backend tilbage først. `0002.down.sql` kun efter eksport. Den fjerner også aktiveringen (live-køb slås fra).

| Resultat | Beslutning |
|---|---|
| Alle `diff` tomme, `/shop/status` som ovenfor | **GO** |
| Andet | **NO-GO.** Rul tilbage efter 11 §7 |

---

## 5. Build B (1.2.0) og TestFlight

Kort udgave af **13** (`13-build-a-forberedelse.md`). Der findes **ingen `eas.json`**. Builds laves som hidtil via **Replit → Publish → Expo Launch**.

1. **Version:** én commit på GitHub: `app.json` `version "1.2.0"`, `ios.buildNumber` = højeste nummer i App Store Connect (alle versioner) + 1 (13 §3).
2. **Byg fra produktions-Repl'et** (ikke staging), så `EXPO_PUBLIC_DOMAIN` bliver `club-empire.replit.app`. Kontrollér før Publish: `git rev-parse HEAD` = RC-SHA'en, `git status` tom.
3. **Miljøvariabler** (kun navne):
   - `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX`: lad den stå (`true` i `.replit`). Den må **ikke** være `false`, ellers kan App Review ikke købe.
   - `EXPO_PUBLIC_ADMOB_LIVE_ADS`: efter din AdMob-beslutning (uændret af dette arbejde).
   - Produktions-API'ets secrets: **ingen** ændring endnu (`ENABLE_APPLE_PRODUCTION_PURCHASES` og `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` unset).
4. **Launch:** "Use existing" Apple-app `6840331126`, bundle `dk.asstudio.footballclubinc`. Kun TestFlight.
5. **Røgtest (08 §7 punkt 5):** ét sandbox-køb (Small) leveres, teksten siger "Apple Sandbox … separate from App Store purchases", Restore på en anden enhed giver Remove Ads.
6. **Indsend til App Review** med **"Manually release this version"**. Revieweren behøver ingen konto og ingen særlig vejledning.

| Resultat | Beslutning |
|---|---|
| Røgtest grøn | **GO** til indsendelse |
| Sandbox-køb bliver "pending verification" | **STOP.** Tjek §3.2 (sandbox-webhook til produktion) |

---

## 6. Mens Apple reviewer

Intet at gøre. Hvis du vil se det: produktionsloggen viser reviewerens køb som almindelige sandbox-køb. Der er ingen særbehandling.

---

## 7. Aktivering af live-køb (efter Apples godkendelse, før frigivelse) **[kun dig]**

Live-køb kræver fem kontakter. Tænd dem i denne rækkefølge:

| # | Kontakt | Hvor | Hvordan |
|---|---|---|---|
| 1 | `ENABLE_APPLE_PRODUCTION_PURCHASES=true` | Replit → produktions-Repl → Secrets | §7.1 |
| 2 | `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` | samme | §7.1 |
| 3 | Aktiveringspost i databasen | Din maskine, scriptet | §7.3 |
| 4 | Verificeret Production-webhook | RevenueCat "Send test event" | §7.2 |
| 5 | App-version ≥ 1.2.0 | Automatisk (appen sender sin version; 1.1.0 kan ikke købe) | – |

### 7.1 RevenueCat og secrets
1. Lav en ny tilfældig hemmelighed (`openssl rand -hex 32`). Aldrig i chat, aldrig den samme som sandbox.
2. RevenueCat → **Integrations → Webhooks** → den **eksisterende** "Football Club Inc. – Production" (opret ikke en ny). **Verificér**: URL `https://club-empire.replit.app/api/shop/webhook/revenuecat/production`, miljø **Production only**, app *Football Club Inc. – iOS* (`app70ace5ecfe`), events `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed` **og `transfer`** (§3.2a). Authorization-værdien skal være **præcis** den samme som `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` i punkt 3 og **forskellig** fra sandbox-webhookens (`REVENUECAT_WEBHOOK_SECRET`). Kender du ikke den nuværende værdi sikkert, så sæt den nye hemmelighed fra punkt 1 i webhooken (kun Authorization-feltet).
3. Replit → produktions-Repl → **Secrets**: `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` = samme hemmelighed, `ENABLE_APPLE_PRODUCTION_PURCHASES` = `true`. Genstart/publish deployment'en.
4. **Kontrol:** `curl -s https://club-empire.replit.app/api/shop/status` → `"productionPurchasesBlockedReason":"not_activated"`. Ellers **STOP**.

### 7.2 Verificér webhooken
1. RevenueCat → den eksisterende Production-webhook → **Send test event**.
2. **GO** hvis svaret er `{"received":true,"test":true}`. 401 = forkert hemmelighed: ret i §7.1 og prøv igen.

### 7.3 Ejerens aktivering
På din egen maskine i en ren checkout af RC-SHA'en (`pnpm install --frozen-lockfile`), med produktions-URL'en indlæst som i 11 §1 punkt 3:
```bash
DATABASE_URL="$PROD_DATABASE_URL" node artifacts/api-server/scripts/shop-activation.mjs status --database <prod-db-navn>
DATABASE_URL="$PROD_DATABASE_URL" node artifacts/api-server/scripts/shop-activation.mjs activate --database <prod-db-navn> \
  --min-version 1.2.0 --by sommerdk5 --confirm ACTIVATE-LIVE-PURCHASES
```
`<prod-db-navn>` er navnet fra 11 §1 punkt 4 (formentlig `neondb`). Scriptet nægter, hvis navnet ikke passer, hvis bekræftelsen mangler, eller hvis §7.2 ikke er sket.

**Kontrol:**
```bash
curl -s -H 'x-club-empire-app-version: 1.2.0' https://club-empire.replit.app/api/shop/status   # "appleProductionPurchasesEnabled":true
curl -s https://club-empire.replit.app/api/shop/status                                          # false, "update_required"
```
**GO** hvis begge passer. Ellers: `deactivate` (§7.4) og spørg betalingsteamet.

### 7.4 Nødstop
```bash
DATABASE_URL="$PROD_DATABASE_URL" node artifacts/api-server/scripts/shop-activation.mjs deactivate --database <prod-db-navn> --by sommerdk5
```
Virker straks. Lad webhook og secrets være, så køb, der allerede er betalt, stadig leveres. Sandbox-nødstop (sjældent): secret `SANDBOX_TEST_ECONOMY=off`.

### 7.5 Frigiv
App Store Connect → 1.2.0 → **Release this version**.

---

## 8. Rigtigt 9 kr.-køb og refusion (efter frigivelse) **[kun dig]**

Følg 08 §9 (fase G). Kort:
1. Installér **fra App Store** (ikke TestFlight) med dit eget Apple-ID.
2. Køb **Small Investment (9 kr.)**. Kreditten kommer én gang.
3. RevenueCat → kunden → events: `NON_RENEWING_PURCHASE`, `environment: PRODUCTION`.
4. Brug lidt af pengene og notér kassen.
5. Anmod om refusion på reportaproblem.apple.com. Vent (typisk op til 48 timer).
6. RevenueCat: `CANCELLATION`, `cancel_reason: CUSTOMER_SUPPORT`, samme `transaction_id`.
7. Appen: beløbet trækkes fra, højst ned til 0, én gang.
8. Afviger 6 eller 7: ingen spiller rammes forkert. Køb skal **ikke** slås fra. Send payloaden (uden headers) til betalingsteamet.

---

## 9. Tjekliste

- [ ] §1 Build 6-domæne = `club-empire.replit.app`
- [x] §2 Transfer behavior = "Transfer to new App User ID"; Sandbox Testing Access = "Anybody" (verificeret af ejeren 2026-12-03)
- [ ] §3 Sandbox-webhook til produktion: findes og leverer (verificeret 2026-12-03); `transfer` slås til ved 1.2.0-serverens deployment (§3.2a); test event OK
- [ ] §3.2a `Transfer` slået til på **begge** webhooks ved 1.2.0-deployment (ejergodkendelse)
- [ ] §7.1 Eksisterende Production-webhook verificeret: hemmelighed = `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` ≠ sandbox; test event `{"received":true,"test":true}`
- [ ] §4 Backup, 0001 + 0002, verifikation, `/shop/status` = `flag_off`
- [ ] §5 Build B 1.2.0 fra produktions-Repl'et; røgtest; indsendt med manuel frigivelse
- [ ] §7 Godkendt → kontakter 1–2 → test event → `activate` → status-kontrol → frigiv
- [ ] §8 9 kr.-køb og refusion verificeret
