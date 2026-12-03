# Runbook: betalingsmigrering (refusions-ledger) og TestFlight-isolation

**Dato:** 2026-12-03 · **Migrering:** `lib/db/migrations/0001_shop_refund_adjustments.up.sql` / `.down.sql`
**Berører ikke:** produkt-id'er, priser, RevenueCat-/Apple-/AdMob-konfiguration eller hemmeligheder.
**Udført i dette arbejde:** kun mod den lokale test-DB og CI's engangs-DB. **Produktionsdatabasen er ikke rørt.**

## 1. Hvad ændres

| Objekt | Ændring | Kompatibilitet |
|---|---|---|
| `club_empire_shop_adjustments` | Ny tabel (ledger for clawback/restore), FK til `club_empire_shop_wallets` og to indekser | Additiv. Ingen eksisterende tabel, kolonne eller række ændres. |

Kolonnen `club_empire_shop_transactions.reversal_acknowledged_at` fra første version af PR #7 er **udgået**. Den blev aldrig udrullet, og ledgeren erstatter den. Er den alligevel oprettet i en testdatabase, er den ubrugt og kan fjernes med `ALTER TABLE club_empire_shop_transactions DROP COLUMN IF EXISTS reversal_acknowledged_at;`.

`up.sql` er idempotent (`IF NOT EXISTS`, betinget FK) og kører i én transaktion. `scripts/check-migrations.mjs` (CI-trin og `pnpm run check:migrations`) bygger to engangsdatabaser: én med drizzle push og én med push + down + up×2. Scriptet fejler, hvis tabeller, kolonner, indekser eller constraints afviger.

## 2. Rækkefølge

1. **Migrér databasen først** (`up.sql`) – før backend-deployet.
2. **Deploy backend** (PR #7). `/shop/status` skal vise `schemaReady: true`.
3. **Udgiv app-version** med `ShopSync`/clawback-understøttelse.

Begrundelse:

- **Gammel backend + ny tabel:** Den gamle backend kender ikke tabellen og er upåvirket. Det er sikkert, og derfor kommer DB-migreringen først.
- **Ny backend før tabellen:** `/shop/status` giver `schemaReady: false` og HTTP 503. Almindelige køb og kreditering virker stadig. Men refusions-webhooks for allerede claimede køb og `/shop/adjustments` fejler med 500. RevenueCat gentager webhooken, og appen prøver igen senere. Undgå det ved at følge rækkefølgen.
- **Ny backend + gammel app:** Den gamle app henter aldrig `/shop/adjustments`. Clawbacks bliver liggende på serveren, indtil brugeren opdaterer, og der går ingen data tabt. Refusion før claim virker uden appopdatering. Det gør produktionsfilteret for sandbox også.
- **Ny app + gammel backend:** `/shop/adjustments` giver 404. `ShopSync` ignorerer fejlen stille og prøver senere med backoff.

## 3. Udførelse (produktion – kun af ejer/driftsansvarlig)

```bash
# 0) Backup af de berørte tabeller (skrivebeskyttet dump)
pg_dump "$PROD_DATABASE_URL" -t 'club_empire_shop_*' --data-only > shop-before-0001.sql
# 1) Migrér
psql "$PROD_DATABASE_URL" -v ON_ERROR_STOP=1 -f lib/db/migrations/0001_shop_refund_adjustments.up.sql
```

Hvis Replits publish-flow kører `drizzle-kit push`, opretter det samme tabel. Kør så verifikationen nedenfor bagefter.

## 4. Verifikation

```sql
-- Tabel og kolonner
SELECT column_name, data_type, is_nullable FROM information_schema.columns
WHERE table_name = 'club_empire_shop_adjustments' ORDER BY ordinal_position;   -- 11 rækker
-- Indekser og FK
SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'club_empire_shop_adjustments';
SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint
WHERE conrelid = 'club_empire_shop_adjustments'::regclass;
-- Efter deploy: ventende og afsluttede justeringer
SELECT kind, count(*) FILTER (WHERE acknowledged_at IS NULL AND withdrawn_at IS NULL) AS pending,
       count(*) FILTER (WHERE acknowledged_at IS NOT NULL) AS applied
FROM club_empire_shop_adjustments GROUP BY kind;
```

`GET /api/shop/status` skal vise `schemaReady: true` og `ready: true`.

## 5. Rollback

1. Rul **backend** tilbage til forrige version. Den bruger ikke tabellen.
2. Lad tabellen blive stående. Det er sikkert, og ledgeren bevares, så clawbacks kan genoptages ved ny udrulning.
3. Kun hvis tabellen skal væk: eksportér først `pg_dump -t club_empire_shop_adjustments`, og kør så `down.sql`. **Advarsel:** Det sletter registreringen af ventende og udførte clawbacks og restores. En senere `REFUND_REVERSED` kan så ikke længere give det korrekte beløb tilbage.

## 6. TestFlight-isolation: realistisk købstest uden at kreditere produktionen

Mål: Et rigtigt StoreKit-sandboxkøb fra TestFlight testes ende-til-ende, uden at produktionsøkonomien nogensinde krediteres.

1. **Separat test-backend:** Lav et særskilt Replit-deploy (eller en lokal server med tunnel) med **egen database** (aldrig `neondb`/produktion). Lad `ENABLE_APPLE_PRODUCTION_PURCHASES` være **unset**. Så accepterer serveren sandbox-kreditering (`/shop/status` → `sandboxCreditsAccepted: true`).
2. **Webhook-hemmelighed:** Generér en ny test-hemmelighed til `REVENUECAT_WEBHOOK_SECRET` på test-backenden. Genbrug aldrig produktionens.
3. **RevenueCat:** Peg en **sandbox**-webhook (app-filter `app70ace5ecfe`, events `initial_purchase`, `non_renewing_purchase`, `cancellation`, `refund_reversed`) mod test-backendens URL. Produktions-webhooken forbliver på produktions-URL'en.
4. **App-build:** Byg TestFlight-buildet med `EXPO_PUBLIC_DOMAIN` = test-backendens domæne.
5. **Produktionens værn** *(opdateret 2026-12-03, fase 2)*: Sandbox-events, der rammer produktion, leveres kun til wallets uden miljø eller bundet til `SANDBOX` (testøkonomien, som App Review bruger). En wallet bundet til `PRODUCTION` krediteres aldrig af sandbox (200 `ignored`, log `sandbox_event_for_production_wallet`). Flaget styrer det ikke længere. Nødstop: `SANDBOX_TEST_ECONOMY=off`. Dækket af `hardening` *wallet environment isolation* og `ownership.integration.ts`.
6. **Testforløb:**
   1. Køb en pakke. Kreditten skal anvendes og ackes.
   2. Brug en del af pengene.
   3. Refundér i sandbox (App Store Connect → Sandbox → *Refund*, eller RevenueCat-dashboardet). Inden for 12 min, ved app-resume eller ved shop-åbning trækkes beløbet fra, clampet ved 0.
   4. Tilbagefør refusionen, hvis sandbox tillader det. Præcis det fratrukne beløb kommer tilbage.
   5. Gentag med Remove Ads: refusion → annoncer igen, genindsættelse → reklamefri igen.
   6. Kontrollér med verifikationsforespørgslerne i afsnit 4 på **test-DB'en**.

## 7. Automatiske tests (lokalt/CI)

`DATABASE_URL=postgres://postgres@localhost:5433/heliumdb pnpm test --require-db` dækker:

- **API-tests i `hardening.integration.ts` (*payments integrity*):**
  - adskillelse af sandbox og produktion
  - refusion før og efter claim
  - gentagne og parallelle refusioner
  - refund → reinstate → refund
  - levering i forkert rækkefølge, inkl. refusion før køb
  - clamp: delvist og helt brugt
  - Remove Ads revoke/restore
  - at legitime køb er upåvirkede
- **API-test i `shop.integration.ts`:**
  - refusionsmisbrug, mulighed C: `refund_abuse_flag` ved 2 refusioner på 90 dage, idempotens, tilbageførte refusioner tæller ikke
  - `CANCELLATION` uden `cancel_reason = CUSTOMER_SUPPORT` claw'er ikke tilbage og fjerner ikke Remove Ads
- **Klient-checks:**
  - `game/shopCredit.check.ts`: clamp, reload og idempotens
  - `game/shopSync.check.ts`: offline uden crash, ack der går tabt plus genindlæsning, præcis restore, backoff og single-flight

## 8. Overvågning efter udrulning (ingen migrering nødvendig)

Mulighed C (refusionsmisbrug) og filtreringen af `cancel_reason` bruger kun eksisterende tabeller. De kræver **ingen** ny migrering. Sæt to log-alarmer op i hostingens log-værktøj:

- `alert = "refund_abuse_flag"` (warn): en wallet har mindst 2 refunderede, claimede køb på 90 dage. Det er kun til opfølgning hos support. Der er ingen automatisk straf.
- `reason = "cancellation_not_refund"` (warn): RevenueCat har sendt en `CANCELLATION` uden refusionsårsag. Det er uventet for vores produkter. Gem payloaden (uden headers) og se [revenuecat-event-verification.md](revenuecat-event-verification.md).

## 9. Migration 0002: wallet-miljø, Remove Ads-ejerskab og aktivering (fase 2, 2026-12-03)

**Filer:** `lib/db/migrations/0002_wallet_environment_ownership_activation.up.sql` / `.down.sql`. Køres **efter** 0001 og **før** deploy af backend med fase 2. Baggrund: `payments-app-review-and-activation.md`.

| Objekt | Ændring | Kompatibilitet |
|---|---|---|
| `club_empire_shop_wallets.environment` | Ny nullable kolonne | Gammel backend ignorerer den |
| `club_empire_shop_webhook_events.purchaser_key` + indeks | Ny nullable kolonne | samme |
| `club_empire_shop_ad_claims.purchaser_key` + unikt indeks `(purchaser_key, reward_day)` | Ny nullable kolonne (NULL er ikke unik) | samme |
| `club_empire_shop_ad_free_owners` | Ny tabel (FK til wallets) | Ny |
| `club_empire_shop_ownership_transfers` | Ny tabel | Ny |
| `club_empire_shop_activation` | Ny tabel, **tom** efter migration (live-køb forbliver slukket) | Ny |
| `club_empire_shop_webhook_health` | Ny tabel, tom | Ny |

**Backfill (i samme transaktion):** wallets med mindst én `PRODUCTION`-event bindes `PRODUCTION`, wallets med kun sandbox-events `SANDBOX`; `purchaser_key` sættes på Remove Ads-events; ejer-rækker oprettes fra de tidligste købs-events. Ingen eksisterende række slettes.

**Udførelse (ejer):** som §3 med `0002_…up.sql`, efter `0001`. Er produktions-DB'en tidligere end 0001, køres 0001 først. Idempotent og i én transaktion.

**Verifikation:**
```sql
SELECT environment, count(*) FROM club_empire_shop_wallets GROUP BY 1;                 -- NULL/SANDBOX/PRODUCTION
SELECT count(*) FROM club_empire_shop_activation;                                     -- 0 (live-køb slukket)
SELECT to_regclass('public.club_empire_shop_ad_free_owners'), to_regclass('public.club_empire_shop_ownership_transfers'),
       to_regclass('public.club_empire_shop_webhook_health');                         -- ingen NULL
```
`GET /api/shop/status` → `schemaReady:true`, `productionPurchasesBlockedReason:"flag_off"` (eller senere kontakt).

**Rollback:** rul backend tilbage (den gamle bruger ingen af objekterne). Kun hvis objekterne skal væk: eksportér de nye tabeller, kør `down.sql`. Det fjerner også aktiveringsposten, dvs. live-køb slås **fra** (fail closed), og Remove Ads-ejerskab efter transfers går tabt (genopbygges ikke af backfill).
