# 45 – Trin C: produktionsserver (C1) og RevenueCat (C2)

**Til:** ejeren.
**Dato:** 9.12.2026.
**Kode:** `1bbaaff` (`claude/next-integration`), den samme kode som TF-B 2.0.0 (9).
**Grundlag:** B2 er gennemført og godkendt 9.12.2026 (se beslutningsloggen).

**Ingen agent har adgang til Replit, RevenueCat eller databasen.** Du udfører hvert trin selv. Hver del slutter med en **STOP**-port: du sender mig resultatet, og jeg godkender, før du går videre.

**Rækkefølge:**
- **C0:** forberedelse. Den læser kun og ændrer intet.
- **STOP:** Send mig C0-resultaterne.
- **C1:** deploy af serveren.
- **STOP:** Send mig C1-resultaterne.
- **C2.1:** gennemgang af RevenueCat. Den ser kun, uden at ændre noget.
- **STOP**
- **C2.2–C2.5:** test af de eksisterende webhooks og live-flaget (lås 1).
- **STOP**

C3 (aktivering af live-køb) og C4 (Test Store-nøglen) er **ikke** en del af denne vejledning.

**Generelle regler:**
- Brug **ikke** Replit Agent under trin C. Agenten kan selv flette kode og køre `pnpm --filter db push` (scriptet `scripts/post-merge.sh`).
- Kør **aldrig** `pnpm --filter db push` eller `push-force`.
- Send aldrig værdien af en secret til mig eller til ChatGPT. Send kun navnene.
- Ved enhver afvigelse: STOP og send mig et skærmbillede. Prøv ikke at rette selv.

---

## Vigtigt fund: Replit sammenligner databaserne, når du publicerer

Ifølge Replits dokumentation (*Publish database changes*) sker der følgende, når du trykker **Publish/Republish**:
1. Replit sammenligner skemaet i **development**-databasen med **production**-databasen.
2. Replit genererer SQL ud fra forskellene og viser den under "Generated migrations to apply to production database".
3. Når du godkender, kører Replit SQL'en på produktionsdatabasen.

**Faren:** Hvis development-databasen ikke har de nye tabeller og kolonner fra B2, kan Replit foreslå at **slette** dem i produktion. Et `DROP TABLE` på en tom tabel giver **ingen** orange advarsel.

**Sikringen har to dele:**
- **C0.2–C0.3:** Før deploy kontrollerer vi, at de to databaser har identisk skema. Så skal Replit ikke foreslå noget.
- **C1.4:** Under publiceringen læser du dialogen. Står der **nogen** SQL: Cancel og STOP.

**Testet lokalt 9.12.2026:** Produktionsskemaet efter dine B2-trin er **identisk** med det skema, som drizzle laver ud fra `1bbaaff`. Det gælder kolonner, indekser og constraints, og fingeraftrykket i C0.2 er ens. Er development-databasen bragt til `1bbaaff`, er der altså intet at migrere. Replits egen sammenligning er ikke testet.

---

## C0 – Forberedelse (læser kun; ændrer intet)

**C0.1 Den nuværende server.** Åbn de to adresser i browseren:
- `https://club-empire.replit.app/api/healthz`
  Forventet: `{"status":"ok"}`.
- `https://club-empire.replit.app/api/shop/status`
  Forventet fra den nuværende, gamle server: `"schemaReady":true`, `"webhookConfigured":true`, `"appleProductionPurchasesEnabled":false` og `"ready":true`.

**STOP**, hvis `webhookConfigured` er `false`. Så mangler sandbox-webhookens secret i produktion, og App Reviews køb vil fejle.

**C0.2 Skema-fingeraftryk af Production Database.** Read-only må være slået til:
```sql
SELECT
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public') AS tabeller,
  (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public') AS kolonner,
  (SELECT md5(string_agg(table_name || '.' || column_name || ':' || data_type || ':' ||
                         coalesce(character_maximum_length::text, '') || ':' || is_nullable || ':' ||
                         coalesce(column_default, ''), '|' ORDER BY table_name, column_name))
     FROM information_schema.columns WHERE table_schema = 'public') AS kolonner_md5,
  (SELECT count(*) FROM pg_indexes WHERE schemaname = 'public') AS indekser,
  (SELECT md5(string_agg(indexdef, '|' ORDER BY indexname))
     FROM pg_indexes WHERE schemaname = 'public') AS indekser_md5,
  (SELECT count(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace WHERE n.nspname = 'public') AS constraints,
  (SELECT md5(string_agg(c.conname || ':' || pg_get_constraintdef(c.oid), '|' ORDER BY c.conname))
     FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace WHERE n.nspname = 'public') AS constraints_md5;
```

Reference fra den lokale test (`1bbaaff`):

| Felt | Forventet |
|---|---|
| tabeller | 12 |
| kolonner | 83 |
| kolonner_md5 | `da9bb1e70bc0cfb6f6178de6789b22d2` |
| indekser | 28 |
| indekser_md5 | `6844c4f50d8665ae7f10adaf5d18fa89` |
| constraints | 21 |
| constraints_md5 | `1252affed0ae99337dbb87cf66094208` |

Små afvigelser i md5 kan skyldes en anden PostgreSQL-version hos Neon. Send mig resultatet under alle omstændigheder.

**C0.3 Samme forespørgsel i Development Database.** Vælg **Development** i Replits databaseværktøj, og kør præcis samme SQL.

**Kravet:** alle 7 værdier skal være **identiske** med C0.2. Er de ikke det: **STOP**. Så ville Replit foreslå ændringer i produktion. Send mig begge resultater, og jeg anbefaler en vej. Gør ikke noget selv.

**C0.4 Koden i produktions-Repl'en.** Kør i Shell, én kommando ad gangen:
```bash
git remote -v
```
```bash
git rev-parse --abbrev-ref HEAD
```
```bash
git log -1 --oneline
```
```bash
git status --short
```
Forventet:
- `origin` peger på `github.com/sommerdk5/football-club-inc`.
- `git status --short` giver **intet** output.

**Skriv SHA'en fra `git log -1` ned.** Det er dit rollback-punkt. **STOP**, hvis `git status` viser ændrede filer, eller hvis der ikke er nogen `origin`.

**C0.5 Production app secrets.** Gå til Publishing → Adjust settings → **Production app secrets**. Notér kun **navnene**:

| Secret | Forventet nu |
|---|---|
| `DATABASE_URL` (eller Replits egen produktionsforbindelse) | sættes af Replit |
| `REVENUECAT_WEBHOOK_SECRET` | **findes** |
| `ENABLE_APPLE_PRODUCTION_PURCHASES` | findes **ikke** |
| `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` | findes **ikke** (C0 viste, at den findes; se vurderingen nedenfor) |
| `SANDBOX_TEST_ECONOMY` | findes ikke (eller er ikke `off`) |
| `TRUST_PROXY_HOPS`, `TRUST_PROXY_CIDRS`, `CORS_ALLOWED_ORIGINS` | findes ikke |
| `SHOP_RATE_LIMIT_SESSION_MAX`, `SHOP_RATE_LIMIT_QUOTE_MAX` | findes ikke |

**STOP – send mig C0.1–C0.5** (skærmbilleder; secrets kun som navne). Først derefter kan jeg godkende C1 ("godkendt server-deploy").

**Resultat af C0 (ejeren, 9.12.2026) og vurdering:**
- **C0.1:** Den gamle server svarer `schemaReady:true`, `webhookConfigured:true` og `ready:true`.
- **C0.2:** De 7 værdier for production er lig referencen. Produktionsskemaet er altså præcis `1bbaaff`-skemaet.
- **C0.3:** Development er identisk med production. Replit skal derfor ikke foreslå nogen SQL.
- **C0.4:** `main` på `72d8c66` ("Published your App"), git status tom. Rollback-SHA er `72d8c66`.
- **C0.5 – afvigelse:** `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` findes allerede, fra tidligere arbejde med production-webhooken.

  Vurderingen er, at det er ufarligt for C1:
  - Lås 1 (`ENABLE_APPLE_PRODUCTION_PURCHASES`) mangler, så status forbliver `flag_off`.
  - Lås 3 (aktivering) mangler også.
  - Der findes ingen App Store-udgave, der kan foretage live-køb.

  C2 er tilpasset: ingen ny secret og ingen dublet-webhook. Den eksisterende opsætning bekræftes i stedet med test-events.

  Øvrige secrets (`SESSION_SECRET`, Replits egne `PG*`/`DATABASE_URL`/connector-variabler) er forventelige.

**C1 er godkendt af koordinatoren 9.12.2026** på dette grundlag.

---

## C1 – Deploy produktionsserveren fra `1bbaaff`

Udføres først efter mit OK på C0. Vælg et roligt tidspunkt, og regn med 30 min plus 1 time til overvågning.

**C1.1 Hent den godkendte kode.** Kør i Shell, én ad gangen:
```bash
git fetch origin claude/next-integration
```
```bash
git checkout -B release-2.0.0 1bbaaff
```
```bash
git log -1 --oneline
```
```bash
git status --short
```
Forventet:
- `git log` begynder med `1bbaaff`.
- `git status --short` giver **intet** output.

**STOP** ved fejl, fx "would be overwritten" eller "not a commit".

**C1.2 Afhængigheder:**
```bash
pnpm install --frozen-lockfile
```
Forventet: ingen `ERR_`-linjer. **STOP** ved fejl.

Kør **ikke** `pnpm --filter db push`.

**C1.3 Byg lokalt som kontrol:**
```bash
pnpm --filter @workspace/api-server run build
```
Forventet: ingen fejl. Det er den samme kommando, som Replit bruger ved publicering.

**C1.4 Publicér.** Gå til Publishing → **Republish**. Læs Replits dialog **før** du godkender noget:
- **Forventet:** ingen databaseændringer, altså ingen sektion med "Generated migrations".
- **Står der SQL**, uanset om dialogen er orange eller ej: tryk **Cancel**, tag et skærmbillede og STOP.
- Vælg **aldrig** "Copy your development database schema & data to production". Det erstatter produktionens data.
- **Godkend aldrig** en `DROP`.

**C1.5 Kontrol efter publicering.** Åbn i browseren:
- `https://club-empire.replit.app/api/healthz`
  Forventet: `{"status":"ok"}`.
- `https://club-empire.replit.app/api/shop/status`
  Forventet, nu med de nye felter fra `1bbaaff`:
  - `"schemaReady":true`
  - `"webhookConfigured":true`
  - `"appleProductionPurchasesEnabled":false`
  - `"productionPurchasesBlockedReason":"flag_off"`
  - `"minAppVersion":null`
  - `"sandboxTestEconomy":true`
  - `"walletEnvironmentIsolation":true`
  - `"ready":true`

**Kendetegn på, at deployet er ny kode:** feltet `productionPurchasesBlockedReason` findes. Den gamle server har ikke feltet.

**STOP og rollback (C1.8)**, hvis `schemaReady` er `false` eller siden svarer 503.

**C1.6 Deploy-loggen.** Find linjen `"Client IP derivation"` i loggen for den publicerede app. Den kommer ved første rigtige forespørgsel, så åbn `/api/healthz` igen, hvis den mangler.

Forventet: `forwardingChain.derivedIp: "public"` og `derivedIsSocket: false`. Viser den `"infrastructure"`, så **STOP og send mig linjen**. Spillet virker, men rate-limiteren rammer så alle spillere som én. Rettelsen er en secret, men først efter mit OK.

**C1.7 Databasen er urørt.** Production Database med read-only slået til:
1. Kør C0.2 igen. Forventet: **samme 7 værdier** som før.
2. Kør derefter:
```sql
SELECT (SELECT count(*) FROM club_empire_shop_activation) AS aktivering,
       (SELECT count(*) FROM club_empire_shop_wallets)    AS wallets,
       (SELECT count(*) FROM club_empire_shop_transactions) AS transactions;
```
Forventet: `0`, mindst `7` og mindst `11`. Tallene kan være større, hvis spillere har været aktive.

**C1.8 Rollback (kun ved STOP i C1.5, eller hvis spillet fejler):**
```bash
git checkout -B rollback <SHA fra C0.4>
```
Publicér derefter igen (Republish) med samme regel om at læse dialogen. Databasen bliver migreret, og det er ufarligt for den gamle server. Det har B2-testen vist.

**C1.9 Overvågning i 1 time.** Hold øje med deploy-loggen for:
- `429` i stort antal;
- `500`-fejl på `/api/shop/...`;
- genstarter.

Enkelte `429` er normalt.

**STOP – send mig C1.1–C1.7.** Først derefter kan jeg godkende C2 ("godkendt RevenueCat produktion").

---

**Resultat af C1 (ejeren, 9.12.2026, status kl. 23.09):**
- **D3:** Republish fra `release-2.0.0` (`1bbaaff`) gennemført uden migrationer.
- **C1.5:** Status OK, inkl. `flag_off`.
- **C1.6:** `derivedIp: "public"`.
- **C1.7:** Fingeraftrykket er uændret, og aktiveringen er 0.
- **C1.9:** Overvågningen pågår.

**C2.1 og AdMob-gennemgangen er godkendt sideløbende med C1.9.** Begge dele er kun at se. Viser overvågningen et problem, stopper alt, og rollback (C1.8) går forud.

## C2 – RevenueCat før indsendelsen (tilpasset 9.12.2026 til den eksisterende opsætning)

C0.5 viste, at `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` **allerede findes** i Production app secrets. Vi opretter derfor **ingen ny secret og ingen dublet-webhook**. I stedet bekræfter vi, at den eksisterende opsætning virker, og at sandbox- og production-secret'en er forskellige. Først derefter slås live-flaget til (lås 1).

**Rækkefølgen er valgt, så live-køb er lukket hele vejen:**
1. Test-events sendes, mens `ENABLE_APPLE_PRODUCTION_PURCHASES` stadig mangler (`flag_off`).
2. Til sidst tilføjes flaget, men aktiveringen (C3) mangler stadig, så status bliver `not_activated`.

### C2.1 Gennemgang (kun se; ændr intet)

Gå til RevenueCat → projektet for Football Club Inc. Notér følgende, og tag skærmbilleder:

| # | Hvor | Forventet |
|---|---|---|
| a | Project settings → Sandbox Testing Access | **Anybody** |
| b | Project settings → Restore behavior | **Transfer to new App User ID** |
| c | Product catalog → Offerings → `club_empire_cash` | 6 pakker |
| d | Entitlements → `ad_free` | knyttet til `dk.asstudio.footballclubinc.remove_ads` |
| e | Integrations → Webhooks: **alle** webhooks | For hver: navn, URL, miljø (Sandbox/Production/begge), events, slået til/fra |

**Forventet på punkt e:**
- **Sandbox-webhook:** URL præcis `https://club-empire.replit.app/api/shop/webhook/revenuecat`, miljø Sandbox. Peger den kun på `fci-staging`, mangler produktionsvejen.
- **Production-webhook:** URL præcis `https://club-empire.replit.app/api/shop/webhook/revenuecat/production`, miljø **Production** og slået til. Bemærk `/production` til sidst.
- **Events** på begge: mindst `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed` og `transfer`, eller "alle".

Send mig **ikke** værdierne i Authorization-feltet.

**STOP – send mig C2.1.** Jeg siger derefter præcis, hvad der skal ske. Ændringer i eksisterende RevenueCat-opsætning, fx URL, miljø eller events, sker kun efter dit udtrykkelige ja til netop den ændring. Mangler en webhook helt, giver jeg dig en vejledning til at oprette præcis den ene.

### C2.2 Test af sandbox-webhooken (efter mit OK på C2.1)

Tryk **Send test event** på sandbox-webhooken til `club-empire.replit.app`.

Forventet svar i RevenueCat: HTTP 200 og `{"received":true,"test":true}`. Svaret **401** betyder forkert secret: STOP.

Kør derefter i Production Database med read-only slået til:
```sql
SELECT environment, last_test_at IS NOT NULL AS testet
FROM club_empire_shop_webhook_health ORDER BY 1;
```
Forventet: **kun** én række, `SANDBOX | t`.

**STOP**, hvis der i stedet står `PRODUCTION`. Det betyder, at sandbox- og production-secret'en er **ens**. Serveren genkender så en sandbox-test som production. De to secrets skal være forskellige, og jeg giver dig så en vejledning til at skifte production-secret'en.

### C2.3 Test af production-webhooken (efter C2.2)

Tryk **Send test event** på production-webhooken (`…/revenuecat/production`).

Forventet svar: HTTP 200 og `{"received":true,"test":true}`. Svaret **401** betyder, at Authorization-værdien i RevenueCat ikke stemmer med `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` i Replit. STOP, og ret intet selv.

Kør samme SQL som i C2.2. Forventet: to rækker, `PRODUCTION | t` og `SANDBOX | t`.

### C2.4 Slå live-flaget til (lås 1)

1. Gå til Production app secrets, og tilføj **kun** `ENABLE_APPLE_PRODUCTION_PURCHASES` = `true`. Rør ikke de eksisterende secrets.
2. Tryk **Republish**. Samme regel gælder for dialogen: ingen SQL. Står der SQL: Cancel og STOP.

### C2.5 Kontrol

Åbn `https://club-empire.replit.app/api/shop/status`. Forventet:
- `"appleProductionPurchasesEnabled":false`
- `"productionPurchasesBlockedReason":"not_activated"`
- `"ready":true`

Det betyder, at lås 1, 2 og 4 er åbne, men at live-køb er **lukket**, fordi aktiveringen (C3) mangler. Det er meningen.

| Svar i stedet | Betydning |
|---|---|
| `flag_off` | Flaget er ikke nået frem. STOP |
| `webhook_secret_missing` | Production-secret'en er ikke nået frem. STOP |

```sql
SELECT count(*) AS aktivering FROM club_empire_shop_activation;
```
Forventet: `0`.

**Rollback for C2:** Fjern `ENABLE_APPLE_PRODUCTION_PURCHASES`, og tryk Republish. Så lukker lås 1. Webhooks og secrets bliver, som de er.

**STOP – send mig C2.2–C2.5.**

---

## D-gennemgang – AdMob (kun se; ændr intet). Godkendt 9.12.2026 sideløbende med C1.9 og C2.1

Pakke 40, trin D, og runbookens §4 er grundlaget. Notér og tag skærmbilleder, men **tryk ikke Publish, Pause, Save eller noget, der ændrer noget**.

| # | Hvor | Forventet |
|---|---|---|
| D-a | AdMob → Apps | iOS-appen `ca-app-pub-9821583598062006~3746399116` findes og er aktiv |
| D-b | Appen → Ad units | Interstitial `ca-app-pub-9821583598062006/6180990767` og rewarded `ca-app-pub-9821583598062006/1942362858`, begge aktive |
| D-c | Rewarded-enheden → Server-side verification | Callback-URL = `https://club-empire.replit.app/api/shop/webhook/admob` |
| D-d | Privacy & messaging → GDPR | Status for appens GDPR-besked: **publiceret** eller kladde/mangler. Notér også, hvilken privatlivs-URL beskeden bruger |
| D-e | Browser: `https://as-studio.dk/app-ads.txt` | Indeholder linjen `google.com, pub-9821583598062006, DIRECT, f08c47fec0942fa0` |
| D-f | AdMob → Apps → app-ads.txt-status | "Verified" (eller hvad der står) |
| D-g | AdMob → Settings → Test devices | Er dine egne enheder registreret? (ja/nej; registrér ikke nu) |
| D-h | AdMob → Payments | Er betalingsprofil og skat udfyldt? (ja/nej) |

**STOP – send mig D-a til D-h.** Derefter laver jeg en vejledning til netop de ændringer, der mangler, med en STOP-port for hver ("godkendt AdMob live").

---

## Åbent punkt til C3 (ikke nu)

Ifølge Replits dokumentation bruger Shell i workspacet **development**-databasen. Kun den publicerede app bruger produktionsdatabasen. Aktiveringsscriptet i pakke 40, C3, skal derfor ikke køres i Shell som beskrevet der. Ellers havner aktiveringen i development-databasen, og live-køb forbliver lukket.

Jeg laver en rettet C3-vejledning, før den skal bruges, efter Apples godkendelse.

---

## Log (udfyld undervejs)

| Trin | Tidspunkt | Resultat | OK |
|---|---|---|---|
| C0.1 healthz/status (gammel server) | | | ☐ |
| C0.2 fingeraftryk production | | | ☐ |
| C0.3 fingeraftryk development = production | | | ☐ |
| C0.4 git, rollback-SHA: ________ | | | ☐ |
| C0.5 secrets (navne) | | | ☐ |
| C1.1–C1.3 1bbaaff, install, build | | | ☐ |
| C1.4 Republish uden SQL | | | ☐ |
| C1.5 status `flag_off`, `schemaReady:true` | | | ☐ |
| C1.6 `derivedIp: "public"` | | | ☐ |
| C1.7 fingeraftryk uændret, aktivering 0 | | | ☐ |
| C2.1 RevenueCat-gennemgang | | | ☐ |
| C2.2 sandbox-test 200, kun SANDBOX | | | ☐ |
| C2.3 production-test 200, PRODUCTION + SANDBOX | | | ☐ |
| C2.4–C2.5 flag, `not_activated`, aktivering 0 | | | ☐ |
