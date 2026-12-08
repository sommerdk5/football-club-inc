# 44 – B2: backup, migration 0001 og 0002 og verifikation (produktion)

**Til:** ejeren. **Hvor:** Replit → produktions-Repl'en → databaseværktøjet → **Production Database**, i SQL-vinduet. Det er det samme sted, som du kørte B1.
**Grundlag:** dit B1-svar 8.12.2026. `neondb`; grundtabellerne findes (t/t); alle 0001- og 0002-objekter mangler; 0 af 3 kolonner. Begge migrationer skal altså køres: først 0001, så 0002.
**SQL'en** er en ordret kopi af `lib/db/migrations/*.up.sql` og `*.down.sql` i den godkendte commit `1bbaaff`, med to tilpasninger til Replits SQL-konsol:
- `BEGIN;` og `COMMIT;` er fjernet, fordi Replit selv lægger en markeret blok i én transaktion og afviser egne `BEGIN`/`COMMIT`;
- en `SET LOCAL lock_timeout`-linje er tilføjet.
**Ingen agent har adgang til produktionsdatabasen.** Du kører hvert trin selv.
**Testet 8.12.2026 (to gange), men ikke på produktion.** Hele vejledningen er kørt på en lokal PostgreSQL 16 med produktionens skema fra `72d8c66` og syntetiske data:
- trin 0–4 gav de forventede tal;
- migrationerne kan køres to gange uden skade;
- 4.4 fanger en ændret wallet;
- lock timeout ruller tilbage efter 5 sekunder;
- G3 (down) bevarer alle eksisterende rækker uændret, og op-migrationen kan køres igen bagefter.

Anden test kørte de Replit-tilpassede blokke uden `BEGIN`/`COMMIT`:
- som én samlet transaktion, sådan som Replit kører dem;
- uden transaktion, hvor `SET LOCAL` kun giver en ufarlig advarsel;
- afbrudt halvvejs og derefter kørt igen;
- med en fejl midt i blokken, hvor intet blev efterladt;
- med reserveblokkene.

Alle varianter gav de samme korrekte tal, og intet eksisterende blev ændret. Testen dækker **ikke** Replits konsol selv.

**Hvad migrationerne gør med eksisterende data:**
- **0001** opretter kun én ny, tom tabel.
- **0002** gør fire ting:
  - tilføjer tre nye kolonner, som er tomme (`NULL`);
  - opretter fire nye tabeller;
  - udfylder kun de nye tomme kolonner;
  - indsætter rækker i den nye ejer-tabel.

Ingen eksisterende række slettes, og ingen eksisterende værdi ændres. Wallets, køb, transaktioner og webhook-events bevares.

**Generelle regler:**
- Kør ét trin ad gangen.
- Tag et skærmbillede af hvert resultat.
- Stop ved **enhver** fejl eller ethvert uventet tal, og send mig skærmbilledet. Gå ikke videre og prøv ikke at rette selv.
- Vælg et roligt tidspunkt. Det samlede vindue er ca. 45 minutter.
- Selve låsene varer få sekunder. Den gamle server kører videre og ignorerer de nye objekter.

**Sådan køres en blok i Replits SQL-konsol** (rettet 8.12.2026 efter Replits svar "select multiple statements and run, SQL Console will automatically wrap them in a transaction"):
1. Tøm editoren helt.
2. Indsæt én blok fra denne fil, ordret.
3. Markér alt med **Ctrl+A**.
4. Tryk **Run** én gang.

Replit lægger så hele markeringen i én transaktion: enten gennemføres alt, eller intet. Skriv **ikke** selv `BEGIN`, `COMMIT` eller `ROLLBACK`. Tøm editoren før næste blok.

---

## Trin 0 – Forberedelse (læser kun; read-only må stå til)

**0.1 Notér tidspunktet T0**, som er dit gendannelsespunkt:
```sql
SELECT current_database() AS db, now() AS t0_utc;
```
Forventet: `db = neondb`. **Skriv t0_utc ned.**

**0.2 Se, om Replit har gendannelse.** Se efter "Restore", "History" eller "Point in time" i databaseværktøjet for Production Database, uden at trykke på noget.

☐ Findes: ja / nej. Hvor langt tilbage: ______

Det er en ekstra sikkerhed. Trin 1 er den egentlige backup.

**0.3 Kontrollér, at skemaet er som forventet:**
```sql
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' ORDER BY 1;
```
Forventet er præcis disse 7:
- `club_empire_shop_ad_claims`
- `club_empire_shop_ad_nonces`
- `club_empire_shop_quotes`
- `club_empire_shop_transactions`
- `club_empire_shop_wallets`
- `club_empire_shop_webhook_events`
- `club_empire_shop_webhook_secrets`

**STOP**, hvis der er færre, flere eller andre tabeller.

```sql
SELECT table_name, column_name FROM information_schema.columns
WHERE table_schema = 'public'
  AND (table_name, column_name) IN (
    ('club_empire_shop_transactions','last_event_at'),
    ('club_empire_shop_transactions','reversed_at'),
    ('club_empire_shop_transactions','reversal_acknowledged_at'),
    ('club_empire_shop_webhook_events','environment'),
    ('club_empire_shop_webhook_events','transaction_id'),
    ('club_empire_shop_webhook_events','product_id'),
    ('club_empire_shop_webhook_events','event_type'),
    ('club_empire_shop_ad_claims','reward_day'))
ORDER BY 1, 2;
```
Forventet: 7 rækker. `reversal_acknowledged_at` må **ikke** være med. **STOP** ved andet.

**0.4 Tællinger før migrationen.** Tag skærmbillede, og gem resultatet; det er facit til trin 4:
```sql
SELECT 'wallets' AS tabel, count(*) FROM club_empire_shop_wallets
UNION ALL SELECT 'transactions',    count(*) FROM club_empire_shop_transactions
UNION ALL SELECT 'webhook_events',  count(*) FROM club_empire_shop_webhook_events
UNION ALL SELECT 'ad_claims',       count(*) FROM club_empire_shop_ad_claims
UNION ALL SELECT 'quotes',          count(*) FROM club_empire_shop_quotes
UNION ALL SELECT 'ad_nonces',       count(*) FROM club_empire_shop_ad_nonces
UNION ALL SELECT 'webhook_secrets', count(*) FROM club_empire_shop_webhook_secrets
ORDER BY 1;
```

**0.5 Forudsig 0002's udfyldning.** Så kan vi kontrollere den bagefter:
```sql
SELECT
  (SELECT count(*) FROM club_empire_shop_wallets w
    WHERE EXISTS (SELECT 1 FROM club_empire_shop_webhook_events e WHERE e.app_user_id = w.app_user_id))      AS wallets_med_events,
  (SELECT count(*) FROM club_empire_shop_webhook_events
    WHERE product_id IN ('dk.asstudio.footballclubinc.remove_ads','club_empire_remove_ads_v1'))               AS remove_ads_events,
  (SELECT count(DISTINCT e.environment || ':' || e.transaction_id)
     FROM club_empire_shop_webhook_events e JOIN club_empire_shop_wallets w ON w.app_user_id = e.app_user_id
    WHERE e.product_id IN ('dk.asstudio.footballclubinc.remove_ads','club_empire_remove_ads_v1')
      AND e.event_type IN ('INITIAL_PURCHASE','NON_RENEWING_PURCHASE'))                                      AS forventede_ejere;
```
Skriv de tre tal ned.

---

## Trin 1 – Backup (read-only skal slås FRA herfra)

Slå **read-only fra** for Production Database i Replit (knappen **Enable Editing**). Kontrollér, at den er slået fra, *før* du kører 1.1. Ellers fejler blokken med "Cannot run modification statements in read-only mode".

Backuppen er en fuld kopi af alle 7 tabeller i et separat skema, `fci_backup_20261208`. Kopien lægges ved siden af de rigtige tabeller, rører dem ikke og bruges ikke af serveren.

**1.1 Opret kopierne.** Markér hele blokken (Ctrl+A) og tryk Run:
```sql
CREATE SCHEMA fci_backup_20261208;
CREATE TABLE fci_backup_20261208.wallets         AS TABLE public.club_empire_shop_wallets;
CREATE TABLE fci_backup_20261208.transactions    AS TABLE public.club_empire_shop_transactions;
CREATE TABLE fci_backup_20261208.webhook_events  AS TABLE public.club_empire_shop_webhook_events;
CREATE TABLE fci_backup_20261208.ad_claims       AS TABLE public.club_empire_shop_ad_claims;
CREATE TABLE fci_backup_20261208.quotes          AS TABLE public.club_empire_shop_quotes;
CREATE TABLE fci_backup_20261208.ad_nonces       AS TABLE public.club_empire_shop_ad_nonces;
CREATE TABLE fci_backup_20261208.webhook_secrets AS TABLE public.club_empire_shop_webhook_secrets;
```
**STOP** ved fejl. Hvis det skyldes, at "schema already exists", så send mig skærmbilledet; slet ikke noget.

**1.2 Kontrollér backuppen:**
```sql
SELECT 'wallets' AS tabel,
       (SELECT count(*) FROM public.club_empire_shop_wallets) AS live,
       (SELECT count(*) FROM fci_backup_20261208.wallets) AS backup
UNION ALL SELECT 'transactions',    (SELECT count(*) FROM public.club_empire_shop_transactions),    (SELECT count(*) FROM fci_backup_20261208.transactions)
UNION ALL SELECT 'webhook_events',  (SELECT count(*) FROM public.club_empire_shop_webhook_events),  (SELECT count(*) FROM fci_backup_20261208.webhook_events)
UNION ALL SELECT 'ad_claims',       (SELECT count(*) FROM public.club_empire_shop_ad_claims),       (SELECT count(*) FROM fci_backup_20261208.ad_claims)
UNION ALL SELECT 'quotes',          (SELECT count(*) FROM public.club_empire_shop_quotes),          (SELECT count(*) FROM fci_backup_20261208.quotes)
UNION ALL SELECT 'ad_nonces',       (SELECT count(*) FROM public.club_empire_shop_ad_nonces),       (SELECT count(*) FROM fci_backup_20261208.ad_nonces)
UNION ALL SELECT 'webhook_secrets', (SELECT count(*) FROM public.club_empire_shop_webhook_secrets), (SELECT count(*) FROM fci_backup_20261208.webhook_secrets)
ORDER BY 1;
```
Forventet: `live = backup` på alle 7 linjer, og samme tal som i 0.4. Et par flere i `live` kan forekomme, hvis der er kommet trafik siden 0.4. **STOP**, hvis `backup` er mindre end tallet i 0.4.

---

## Trin 2 – Migration 0001 (refusions-ledger)

Markér hele blokken (Ctrl+A) og tryk Run:
```sql
SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS club_empire_shop_adjustments (
  id varchar(48) PRIMARY KEY NOT NULL,
  transaction_id varchar(255) NOT NULL,
  app_user_id varchar(180) NOT NULL,
  product_id varchar(200) NOT NULL,
  kind varchar(10) NOT NULL,
  cycle integer NOT NULL,
  requested_amount integer NOT NULL,
  applied_amount integer,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  withdrawn_at timestamp with time zone,
  acknowledged_at timestamp with time zone
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'club_empire_shop_adjustments_app_user_id_club_empire_shop_walle'
  ) THEN
    ALTER TABLE club_empire_shop_adjustments
      ADD CONSTRAINT club_empire_shop_adjustments_app_user_id_club_empire_shop_walle
      FOREIGN KEY (app_user_id) REFERENCES public.club_empire_shop_wallets(app_user_id)
      ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS club_empire_shop_adjustments_cycle_unique
  ON club_empire_shop_adjustments USING btree (transaction_id, kind, cycle);
CREATE INDEX IF NOT EXISTS club_empire_shop_adjustments_pending_idx
  ON club_empire_shop_adjustments USING btree (app_user_id, acknowledged_at);
```

**Kontrol 2:**
```sql
SELECT to_regclass('public.club_empire_shop_adjustments') IS NOT NULL AS tabel_findes,
       (SELECT count(*) FROM club_empire_shop_adjustments) AS raekker,
       (SELECT count(*) FROM pg_indexes WHERE tablename = 'club_empire_shop_adjustments') AS indekser,
       (SELECT count(*) FROM pg_constraint
         WHERE conrelid = 'public.club_empire_shop_adjustments'::regclass AND contype = 'f') AS fremmednoegler;
```
Forventet: `t`, `0`, `3` (primærnøgle + 2 indekser) og `1`.

**Stopkriterier:**
- **Efter enhver fejl** i trin 1, 2 eller 3: Replit har rullet blokken tilbage. Kør ikke `ROLLBACK`. Kør kontrollen for trinnet (1.2, kontrol 2 eller 4.1), så vi ser tilstanden, og send mig begge skærmbilleder.
- **"canceling statement due to lock timeout":** intet er ændret, fordi alt ruller tilbage. Vent 5 minutter og kør blokken igen. Fejler den igen: STOP.
- **Fejl om `DO $$`, "unterminated dollar-quoted string" eller "syntax error at or near $$":** Replits konsol deler blokken forkert op. Kør kontrollen og send mig skærmbilledet. Brug derefter **reserveblokken** for samme trin (afsnittet "Reserve, hvis `DO $$` fejler" nederst), men kun efter mit OK.
- **En ny besked om transaktioner eller markering:** STOP og send mig skærmbilledet.
- **Enhver anden fejl, eller en kontrol der afviger:** STOP.

---

## Trin 3 – Migration 0002 (miljø, Remove Ads-ejerskab, aktivering)

Markér hele blokken (Ctrl+A) og tryk Run:
```sql
SET LOCAL lock_timeout = '5s';

ALTER TABLE club_empire_shop_wallets ADD COLUMN IF NOT EXISTS environment varchar(20);
ALTER TABLE club_empire_shop_webhook_events ADD COLUMN IF NOT EXISTS purchaser_key varchar(300);
ALTER TABLE club_empire_shop_ad_claims ADD COLUMN IF NOT EXISTS purchaser_key varchar(300);

CREATE INDEX IF NOT EXISTS club_empire_shop_webhook_events_purchaser_idx
  ON club_empire_shop_webhook_events USING btree (purchaser_key, occurred_at);
CREATE UNIQUE INDEX IF NOT EXISTS club_empire_shop_ad_claims_purchaser_daily_idx
  ON club_empire_shop_ad_claims USING btree (purchaser_key, reward_day);

CREATE TABLE IF NOT EXISTS club_empire_shop_ad_free_owners (
  purchaser_key varchar(300) PRIMARY KEY NOT NULL,
  app_user_id varchar(180) NOT NULL,
  environment varchar(20) NOT NULL,
  product_id varchar(200) NOT NULL,
  original_app_user_id varchar(180) NOT NULL,
  purchased_at timestamp with time zone NOT NULL,
  owner_since timestamp with time zone NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'club_empire_shop_ad_free_owners_app_user_id_club_empire_shop_wa'
  ) THEN
    ALTER TABLE club_empire_shop_ad_free_owners
      ADD CONSTRAINT club_empire_shop_ad_free_owners_app_user_id_club_empire_shop_wa
      FOREIGN KEY (app_user_id) REFERENCES public.club_empire_shop_wallets(app_user_id)
      ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS club_empire_shop_ad_free_owners_user_idx
  ON club_empire_shop_ad_free_owners USING btree (app_user_id);

CREATE TABLE IF NOT EXISTS club_empire_shop_ownership_transfers (
  event_id varchar(180) PRIMARY KEY NOT NULL,
  environment varchar(20) NOT NULL,
  from_app_user_ids text NOT NULL,
  to_app_user_id varchar(180),
  moved integer NOT NULL,
  occurred_at timestamp with time zone NOT NULL,
  received_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS club_empire_shop_ownership_transfers_env_idx
  ON club_empire_shop_ownership_transfers USING btree (environment, occurred_at);

CREATE TABLE IF NOT EXISTS club_empire_shop_activation (
  environment varchar(20) PRIMARY KEY NOT NULL,
  min_app_version varchar(20) NOT NULL,
  activated_at timestamp with time zone NOT NULL,
  activated_by varchar(120) NOT NULL,
  revoked_at timestamp with time zone,
  revoked_by varchar(120)
);

CREATE TABLE IF NOT EXISTS club_empire_shop_webhook_health (
  environment varchar(20) PRIMARY KEY NOT NULL,
  last_test_at timestamp with time zone,
  last_event_at timestamp with time zone
);

-- Backfill (only NULLs). A wallet with any verified PRODUCTION event is
-- PRODUCTION; otherwise one with SANDBOX events is SANDBOX (test economy).
UPDATE club_empire_shop_wallets AS w
SET environment = CASE
  WHEN EXISTS (SELECT 1 FROM club_empire_shop_webhook_events e
               WHERE e.app_user_id = w.app_user_id AND e.environment = 'PRODUCTION') THEN 'PRODUCTION'
  ELSE 'SANDBOX' END
WHERE w.environment IS NULL
  AND EXISTS (SELECT 1 FROM club_empire_shop_webhook_events e WHERE e.app_user_id = w.app_user_id);

UPDATE club_empire_shop_webhook_events
SET purchaser_key = environment || ':' || transaction_id
WHERE purchaser_key IS NULL
  AND product_id IN ('dk.asstudio.footballclubinc.remove_ads', 'club_empire_remove_ads_v1');

INSERT INTO club_empire_shop_ad_free_owners
  (purchaser_key, app_user_id, environment, product_id, original_app_user_id, purchased_at, owner_since)
SELECT DISTINCT ON (e.purchaser_key) e.purchaser_key, e.app_user_id, e.environment, e.product_id,
  e.app_user_id, e.occurred_at, e.occurred_at
FROM club_empire_shop_webhook_events e
JOIN club_empire_shop_wallets w ON w.app_user_id = e.app_user_id
WHERE e.purchaser_key IS NOT NULL
  AND e.event_type IN ('INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE')
ORDER BY e.purchaser_key, e.occurred_at, e.received_at
ON CONFLICT (purchaser_key) DO NOTHING;
```
Stopkriterierne er de samme som i trin 2. Ved fejl ruller hele blokken tilbage, og intet er ændret.

---

## Trin 4 – Verifikation

**4.1 Strukturen.** Brug samme forespørgsel som B1:
```sql
SELECT
  to_regclass('public.club_empire_shop_adjustments')         IS NOT NULL AS m0001_adjustments,
  to_regclass('public.club_empire_shop_ad_free_owners')      IS NOT NULL AS m0002_ad_free_owners,
  to_regclass('public.club_empire_shop_ownership_transfers') IS NOT NULL AS m0002_transfers,
  to_regclass('public.club_empire_shop_activation')          IS NOT NULL AS m0002_activation,
  to_regclass('public.club_empire_shop_webhook_health')      IS NOT NULL AS m0002_webhook_health,
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (table_name, column_name) IN (('club_empire_shop_wallets','environment'),
                                        ('club_empire_shop_webhook_events','purchaser_key'),
                                        ('club_empire_shop_ad_claims','purchaser_key'))) AS m0002_kolonner_af_3;
```
Forventet: 5 × `t` og `3`.

**4.2 Live-køb er stadig slukket**, fordi aktiveringstabellen er tom:
```sql
SELECT (SELECT count(*) FROM club_empire_shop_activation)    AS aktivering,
       (SELECT count(*) FROM club_empire_shop_webhook_health) AS webhook_health,
       (SELECT count(*) FROM club_empire_shop_ownership_transfers) AS transfers;
```
Forventet: `0`, `0`, `0`.

**4.3 Udfyldningen.** Sammenlign med tallene fra 0.5:
```sql
SELECT
  (SELECT count(*) FROM club_empire_shop_wallets WHERE environment IS NOT NULL) AS wallets_med_miljoe,
  (SELECT count(*) FROM club_empire_shop_wallets WHERE environment = 'PRODUCTION') AS production,
  (SELECT count(*) FROM club_empire_shop_wallets WHERE environment = 'SANDBOX')    AS sandbox,
  (SELECT count(*) FROM club_empire_shop_webhook_events WHERE purchaser_key IS NOT NULL) AS remove_ads_events,
  (SELECT count(*) FROM club_empire_shop_ad_free_owners) AS ejere;
```
Forventet:
- `wallets_med_miljoe` = `wallets_med_events` fra 0.5;
- `production + sandbox` = det samme tal;
- `remove_ads_events` = 0.5;
- `ejere` = `forventede_ejere` fra 0.5.

**4.4 Intet eksisterende er tabt eller ændret.** Hver række i backuppen skal findes uændret i den rigtige tabel; de nye kolonner er trukket fra i sammenligningen:
```sql
SELECT 'wallets' AS tabel, count(*) AS tabt_eller_aendret FROM fci_backup_20261208.wallets b
 WHERE NOT EXISTS (SELECT 1 FROM public.club_empire_shop_wallets p WHERE (to_jsonb(p) - 'environment') = to_jsonb(b))
UNION ALL SELECT 'webhook_events', count(*) FROM fci_backup_20261208.webhook_events b
 WHERE NOT EXISTS (SELECT 1 FROM public.club_empire_shop_webhook_events p WHERE (to_jsonb(p) - 'purchaser_key') = to_jsonb(b))
UNION ALL SELECT 'ad_claims', count(*) FROM fci_backup_20261208.ad_claims b
 WHERE NOT EXISTS (SELECT 1 FROM public.club_empire_shop_ad_claims p WHERE (to_jsonb(p) - 'purchaser_key') = to_jsonb(b))
UNION ALL SELECT 'transactions', count(*) FROM fci_backup_20261208.transactions b
 WHERE NOT EXISTS (SELECT 1 FROM public.club_empire_shop_transactions p WHERE to_jsonb(p) = to_jsonb(b))
UNION ALL SELECT 'quotes', count(*) FROM fci_backup_20261208.quotes b
 WHERE NOT EXISTS (SELECT 1 FROM public.club_empire_shop_quotes p WHERE to_jsonb(p) = to_jsonb(b))
UNION ALL SELECT 'ad_nonces', count(*) FROM fci_backup_20261208.ad_nonces b
 WHERE NOT EXISTS (SELECT 1 FROM public.club_empire_shop_ad_nonces p WHERE to_jsonb(p) = to_jsonb(b))
UNION ALL SELECT 'webhook_secrets', count(*) FROM fci_backup_20261208.webhook_secrets b
 WHERE NOT EXISTS (SELECT 1 FROM public.club_empire_shop_webhook_secrets p WHERE to_jsonb(p) = to_jsonb(b))
ORDER BY 1;
```
Forventet: `0` på alle 7 linjer.

Er der et lille tal ved `quotes`, `ad_nonces` eller `transactions`, kan det være almindelig trafik siden backuppen. Den gamle server kvitterer for købstilbud og sletter brugte nonces. Det er ikke et datatab fra migrationen. **STOP og send mig** resultatet alligevel; jeg vurderer det, før du går videre.

Ved `wallets`, `webhook_events` eller `ad_claims` er alt over 0 en **STOP**.

**4.5 Slå read-only til igen** i Replit.

☐ Send mig skærmbilleder af 4.1–4.4. Så går vi videre til trin C (server og RevenueCat).

---

## Gendannelse (kun hvis noget er gået galt; mildeste vej først)

| Situation | Hvad du gør |
|---|---|
| **G1.** En blok fejlede | Intet. Hele blokken er rullet tilbage. Send mig skærmbilledet. |
| **G2.** Migrationen gik igennem, men noget i trin 4 ser forkert ud | Intet i første omgang. De nye objekter er usynlige for den nuværende server. Send mig resultatet; vi beslutter sammen. |
| **G3.** De nye objekter skal fjernes igen, og serveren fra `1bbaaff` er **ikke** deployet | Kør 0002-down og derefter 0001-down (nedenfor). Eksisterende rækker og kolonner bevares; kun det, migrationerne tilføjede, fjernes. |
| **G4.** Eksisterende data er beskadiget, dvs. 4.4 viser tab i `wallets`, `webhook_events` eller `ad_claims` | Kør ingenting. Send mig resultatet. Rækkerne findes uændret i `fci_backup_20261208` og genindsættes målrettet efter en forespørgsel, som jeg skriver til netop det tilfælde. |
| **G5.** Sidste udvej: Replits gendannelse til T0 | Kun efter aftale med mig. Alle køb og events efter T0 går tabt, så det er værre end G3 og G4. |

**0002-down** (fra `1bbaaff`, ordret):
```sql
DROP TABLE IF EXISTS club_empire_shop_webhook_health;
DROP TABLE IF EXISTS club_empire_shop_activation;
DROP TABLE IF EXISTS club_empire_shop_ownership_transfers;
DROP TABLE IF EXISTS club_empire_shop_ad_free_owners;
DROP INDEX IF EXISTS club_empire_shop_ad_claims_purchaser_daily_idx;
DROP INDEX IF EXISTS club_empire_shop_webhook_events_purchaser_idx;
ALTER TABLE club_empire_shop_ad_claims DROP COLUMN IF EXISTS purchaser_key;
ALTER TABLE club_empire_shop_webhook_events DROP COLUMN IF EXISTS purchaser_key;
ALTER TABLE club_empire_shop_wallets DROP COLUMN IF EXISTS environment;
```
**0001-down** (fra `1bbaaff`, ordret):
```sql
DROP TABLE IF EXISTS club_empire_shop_adjustments;
```
**Brug aldrig down-scripts**, efter den nye server er deployet eller live-køb er aktiveret. Så skal vi først rulle serveren tilbage.

**Backup-skemaet** `fci_backup_20261208` bliver liggende, indtil 2.0.0 har været live i 30 dage uden problemer. Derefter fjernes det efter aftale:
```sql
DROP SCHEMA fci_backup_20261208 CASCADE;
```
Kør først den linje, når vi har aftalt det.

---

## Reserve, hvis `DO $$` fejler (kun efter mit OK)

Disse blokke er identiske med trin 2 og trin 3, bortset fra ét punkt. `DO $$`-blokken er erstattet af den `ALTER TABLE`, som den ellers ville køre. Det er sikkert her, fordi fremmednøglerne hører til tabeller, som oprettes i samme blok.

Hvis nøglen alligevel allerede findes, fejler blokken med "already exists", og Replit ruller hele blokken tilbage. Det er en STOP.

**Reserve for trin 2 (0001):**
```sql
SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS club_empire_shop_adjustments (
  id varchar(48) PRIMARY KEY NOT NULL,
  transaction_id varchar(255) NOT NULL,
  app_user_id varchar(180) NOT NULL,
  product_id varchar(200) NOT NULL,
  kind varchar(10) NOT NULL,
  cycle integer NOT NULL,
  requested_amount integer NOT NULL,
  applied_amount integer,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  withdrawn_at timestamp with time zone,
  acknowledged_at timestamp with time zone
);

ALTER TABLE club_empire_shop_adjustments
  ADD CONSTRAINT club_empire_shop_adjustments_app_user_id_club_empire_shop_walle
  FOREIGN KEY (app_user_id) REFERENCES public.club_empire_shop_wallets(app_user_id)
  ON DELETE NO ACTION ON UPDATE NO ACTION;

CREATE UNIQUE INDEX IF NOT EXISTS club_empire_shop_adjustments_cycle_unique
  ON club_empire_shop_adjustments USING btree (transaction_id, kind, cycle);
CREATE INDEX IF NOT EXISTS club_empire_shop_adjustments_pending_idx
  ON club_empire_shop_adjustments USING btree (app_user_id, acknowledged_at);
```
**Reserve for trin 3 (0002):**
```sql
SET LOCAL lock_timeout = '5s';

ALTER TABLE club_empire_shop_wallets ADD COLUMN IF NOT EXISTS environment varchar(20);
ALTER TABLE club_empire_shop_webhook_events ADD COLUMN IF NOT EXISTS purchaser_key varchar(300);
ALTER TABLE club_empire_shop_ad_claims ADD COLUMN IF NOT EXISTS purchaser_key varchar(300);

CREATE INDEX IF NOT EXISTS club_empire_shop_webhook_events_purchaser_idx
  ON club_empire_shop_webhook_events USING btree (purchaser_key, occurred_at);
CREATE UNIQUE INDEX IF NOT EXISTS club_empire_shop_ad_claims_purchaser_daily_idx
  ON club_empire_shop_ad_claims USING btree (purchaser_key, reward_day);

CREATE TABLE IF NOT EXISTS club_empire_shop_ad_free_owners (
  purchaser_key varchar(300) PRIMARY KEY NOT NULL,
  app_user_id varchar(180) NOT NULL,
  environment varchar(20) NOT NULL,
  product_id varchar(200) NOT NULL,
  original_app_user_id varchar(180) NOT NULL,
  purchased_at timestamp with time zone NOT NULL,
  owner_since timestamp with time zone NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE club_empire_shop_ad_free_owners
  ADD CONSTRAINT club_empire_shop_ad_free_owners_app_user_id_club_empire_shop_wa
  FOREIGN KEY (app_user_id) REFERENCES public.club_empire_shop_wallets(app_user_id)
  ON DELETE NO ACTION ON UPDATE NO ACTION;
CREATE INDEX IF NOT EXISTS club_empire_shop_ad_free_owners_user_idx
  ON club_empire_shop_ad_free_owners USING btree (app_user_id);

CREATE TABLE IF NOT EXISTS club_empire_shop_ownership_transfers (
  event_id varchar(180) PRIMARY KEY NOT NULL,
  environment varchar(20) NOT NULL,
  from_app_user_ids text NOT NULL,
  to_app_user_id varchar(180),
  moved integer NOT NULL,
  occurred_at timestamp with time zone NOT NULL,
  received_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS club_empire_shop_ownership_transfers_env_idx
  ON club_empire_shop_ownership_transfers USING btree (environment, occurred_at);

CREATE TABLE IF NOT EXISTS club_empire_shop_activation (
  environment varchar(20) PRIMARY KEY NOT NULL,
  min_app_version varchar(20) NOT NULL,
  activated_at timestamp with time zone NOT NULL,
  activated_by varchar(120) NOT NULL,
  revoked_at timestamp with time zone,
  revoked_by varchar(120)
);

CREATE TABLE IF NOT EXISTS club_empire_shop_webhook_health (
  environment varchar(20) PRIMARY KEY NOT NULL,
  last_test_at timestamp with time zone,
  last_event_at timestamp with time zone
);

-- Backfill (only NULLs). A wallet with any verified PRODUCTION event is
-- PRODUCTION; otherwise one with SANDBOX events is SANDBOX (test economy).
UPDATE club_empire_shop_wallets AS w
SET environment = CASE
  WHEN EXISTS (SELECT 1 FROM club_empire_shop_webhook_events e
               WHERE e.app_user_id = w.app_user_id AND e.environment = 'PRODUCTION') THEN 'PRODUCTION'
  ELSE 'SANDBOX' END
WHERE w.environment IS NULL
  AND EXISTS (SELECT 1 FROM club_empire_shop_webhook_events e WHERE e.app_user_id = w.app_user_id);

UPDATE club_empire_shop_webhook_events
SET purchaser_key = environment || ':' || transaction_id
WHERE purchaser_key IS NULL
  AND product_id IN ('dk.asstudio.footballclubinc.remove_ads', 'club_empire_remove_ads_v1');

INSERT INTO club_empire_shop_ad_free_owners
  (purchaser_key, app_user_id, environment, product_id, original_app_user_id, purchased_at, owner_since)
SELECT DISTINCT ON (e.purchaser_key) e.purchaser_key, e.app_user_id, e.environment, e.product_id,
  e.app_user_id, e.occurred_at, e.occurred_at
FROM club_empire_shop_webhook_events e
JOIN club_empire_shop_wallets w ON w.app_user_id = e.app_user_id
WHERE e.purchaser_key IS NOT NULL
  AND e.event_type IN ('INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE')
ORDER BY e.purchaser_key, e.occurred_at, e.received_at
ON CONFLICT (purchaser_key) DO NOTHING;
```
Kør samme kontroller bagefter som ellers: kontrol 2, og derefter 4.1–4.4.

---

## Trin 2 i enkelte sætninger (godkendt 8.12.2026 efter fejl i Replit)

**Hvad skete der:** Ved første forsøg på trin 2 fik ejeren fejlen `relation "club_empire_shop_adjustments" does not exist`, og tabellen findes ikke. Lokalt giver præcis den fejl sig, når man kun kører blokkens **sidste** sætning (`CREATE INDEX`). Replit kørte altså ikke hele blokken. Intet blev ændret.

**Løsningen** er reserveblokkens fire sætninger, kørt **én ad gangen**, med en kontrol efter hver. Sætningerne er ordret fra reserveblokken. `SET LOCAL lock_timeout` er udeladt, fordi den ikke virker uden for en transaktion.

Hver sætning tåler at blive kørt igen, undtagen 2b, som så siger "already exists" og intet gør. En afbrudt rækkefølge kan derfor fortsættes, hvor den slap. Den nye tabel er tom, og den nuværende server bruger den ikke.

**Fremgangsmåde for hver sætning:** tøm editoren → indsæt **kun** den ene sætning → Ctrl+A → Run → tøm editoren → indsæt kontrollen → Ctrl+A → Run.

**Kontrol efter hver sætning:**
```sql
SELECT to_regclass('public.club_empire_shop_adjustments') IS NOT NULL AS tabel_findes,
       (SELECT count(*) FROM pg_constraint WHERE conname = 'club_empire_shop_adjustments_app_user_id_club_empire_shop_walle') AS fremmednoegle,
       (SELECT count(*) FROM pg_indexes WHERE tablename = 'club_empire_shop_adjustments') AS indekser;
```

**2a** – opret tabellen. Forventet kontrol: `t | 0 | 1`.
```sql
CREATE TABLE IF NOT EXISTS club_empire_shop_adjustments (
  id varchar(48) PRIMARY KEY NOT NULL,
  transaction_id varchar(255) NOT NULL,
  app_user_id varchar(180) NOT NULL,
  product_id varchar(200) NOT NULL,
  kind varchar(10) NOT NULL,
  cycle integer NOT NULL,
  requested_amount integer NOT NULL,
  applied_amount integer,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  withdrawn_at timestamp with time zone,
  acknowledged_at timestamp with time zone
);
```
**2b** – fremmednøglen. Forventet kontrol: `t | 1 | 1`.
```sql
ALTER TABLE club_empire_shop_adjustments
  ADD CONSTRAINT club_empire_shop_adjustments_app_user_id_club_empire_shop_walle
  FOREIGN KEY (app_user_id) REFERENCES public.club_empire_shop_wallets(app_user_id)
  ON DELETE NO ACTION ON UPDATE NO ACTION;
```
**2c** – første indeks. Forventet kontrol: `t | 1 | 2`.
```sql
CREATE UNIQUE INDEX IF NOT EXISTS club_empire_shop_adjustments_cycle_unique
  ON club_empire_shop_adjustments USING btree (transaction_id, kind, cycle);
```
**2d** – andet indeks. Forventet kontrol: `t | 1 | 3`.
```sql
CREATE INDEX IF NOT EXISTS club_empire_shop_adjustments_pending_idx
  ON club_empire_shop_adjustments USING btree (app_user_id, acknowledged_at);
```
Kør derefter **Kontrol 2** fra trin 2. Forventet: `t | 0 | 3 | 1`.

**STOP** ved enhver fejl eller afvigende kontrol. Hvis 2b siger "already exists", og kontrollen viser `1`, er nøglen der allerede, og du fortsætter med 2c. **Trin 3 køres ikke**, før jeg har set kontrol 2 og givet dig trin 3 i samme form.

---

## Trin 3 i enkelte sætninger (godkendt 8.12.2026)

Trin 3 køres på samme måde som 0001: 15 sætninger, én ad gangen. Sætningerne er ordret fra reserveblokken for 0002, altså 1bbaaff uden `DO $$`, uden kommentarer og uden `SET LOCAL`.

**Sikkerhed:**
- 3a–3l tilføjer kun tomme kolonner, indekser og nye tabeller.
- 3m–3o udfylder kun **tomme** felter og indsætter kun i den nye ejertabel.
- Ingen eksisterende værdi ændres, og ingen række slettes.
- Alle sætninger kan køres igen uden skade. Undtagelsen er 3g, som så siger "already exists" og intet gør.
- En afbrudt rækkefølge fortsættes, hvor den slap.

**Fremgangsmåde for hver sætning:** tøm editoren → indsæt **kun** den ene sætning → Ctrl+A → Run → tøm → indsæt kontrollen → Ctrl+A → Run → sammenlign.

**K1 (struktur), efter 3a–3l.** Kolonner: kolonner | indekser | tabeller | fremmednoegle.
```sql
SELECT
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (table_name, column_name) IN (('club_empire_shop_wallets','environment'),
                                        ('club_empire_shop_webhook_events','purchaser_key'),
                                        ('club_empire_shop_ad_claims','purchaser_key'))) AS kolonner,
  (SELECT count(*) FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname IN ('club_empire_shop_webhook_events_purchaser_idx',
                        'club_empire_shop_ad_claims_purchaser_daily_idx',
                        'club_empire_shop_ad_free_owners_user_idx',
                        'club_empire_shop_ownership_transfers_env_idx')) AS indekser,
  (SELECT count(*) FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('club_empire_shop_ad_free_owners','club_empire_shop_ownership_transfers',
                         'club_empire_shop_activation','club_empire_shop_webhook_health')) AS tabeller,
  (SELECT count(*) FROM pg_constraint
    WHERE conname = 'club_empire_shop_ad_free_owners_app_user_id_club_empire_shop_wa') AS fremmednoegle;
```

**K2 (data), efter 3m–3o.** Kolonner: wallets_i_alt | wallets_med_miljoe | events_med_noegle | ejere.
```sql
SELECT
  (SELECT count(*) FROM club_empire_shop_wallets) AS wallets_i_alt,
  (SELECT count(*) FROM club_empire_shop_wallets WHERE environment IS NOT NULL) AS wallets_med_miljoe,
  (SELECT count(*) FROM club_empire_shop_webhook_events WHERE purchaser_key IS NOT NULL) AS events_med_noegle,
  (SELECT count(*) FROM club_empire_shop_ad_free_owners) AS ejere;
```
De forventede K2-tal bygger på 0.4 og 0.5: 7 wallets og forudsigelsen 1, 0, 0. Er der kommet nye wallets eller events siden T0, kan tallene afvige en smule. **STOP** og send mig det, før du fortsætter.

**3a** – ny kolonne `wallets.environment` (tom). Forventet K1: `1 | 0 | 0 | 0`.
```sql
ALTER TABLE club_empire_shop_wallets ADD COLUMN IF NOT EXISTS environment varchar(20);
```

**3b** – ny kolonne `webhook_events.purchaser_key` (tom). Forventet K1: `2 | 0 | 0 | 0`.
```sql
ALTER TABLE club_empire_shop_webhook_events ADD COLUMN IF NOT EXISTS purchaser_key varchar(300);
```

**3c** – ny kolonne `ad_claims.purchaser_key` (tom). Forventet K1: `3 | 0 | 0 | 0`.
```sql
ALTER TABLE club_empire_shop_ad_claims ADD COLUMN IF NOT EXISTS purchaser_key varchar(300);
```

**3d** – indeks på webhook_events. Forventet K1: `3 | 1 | 0 | 0`.
```sql
CREATE INDEX IF NOT EXISTS club_empire_shop_webhook_events_purchaser_idx
  ON club_empire_shop_webhook_events USING btree (purchaser_key, occurred_at);
```

**3e** – unikt indeks på ad_claims (eksisterende rækker er tomme, så ingen konflikt). Forventet K1: `3 | 2 | 0 | 0`.
```sql
CREATE UNIQUE INDEX IF NOT EXISTS club_empire_shop_ad_claims_purchaser_daily_idx
  ON club_empire_shop_ad_claims USING btree (purchaser_key, reward_day);
```

**3f** – ny tabel ad_free_owners. Forventet K1: `3 | 2 | 1 | 0`.
```sql
CREATE TABLE IF NOT EXISTS club_empire_shop_ad_free_owners (
  purchaser_key varchar(300) PRIMARY KEY NOT NULL,
  app_user_id varchar(180) NOT NULL,
  environment varchar(20) NOT NULL,
  product_id varchar(200) NOT NULL,
  original_app_user_id varchar(180) NOT NULL,
  purchased_at timestamp with time zone NOT NULL,
  owner_since timestamp with time zone NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
```

**3g** – fremmednøgle på ad_free_owners. Forventet K1: `3 | 2 | 1 | 1`.
```sql
ALTER TABLE club_empire_shop_ad_free_owners
  ADD CONSTRAINT club_empire_shop_ad_free_owners_app_user_id_club_empire_shop_wa
  FOREIGN KEY (app_user_id) REFERENCES public.club_empire_shop_wallets(app_user_id)
  ON DELETE NO ACTION ON UPDATE NO ACTION;
```

**3h** – indeks på ad_free_owners. Forventet K1: `3 | 3 | 1 | 1`.
```sql
CREATE INDEX IF NOT EXISTS club_empire_shop_ad_free_owners_user_idx
  ON club_empire_shop_ad_free_owners USING btree (app_user_id);
```

**3i** – ny tabel ownership_transfers. Forventet K1: `3 | 3 | 2 | 1`.
```sql
CREATE TABLE IF NOT EXISTS club_empire_shop_ownership_transfers (
  event_id varchar(180) PRIMARY KEY NOT NULL,
  environment varchar(20) NOT NULL,
  from_app_user_ids text NOT NULL,
  to_app_user_id varchar(180),
  moved integer NOT NULL,
  occurred_at timestamp with time zone NOT NULL,
  received_at timestamp with time zone DEFAULT now() NOT NULL
);
```

**3j** – indeks på ownership_transfers. Forventet K1: `3 | 4 | 2 | 1`.
```sql
CREATE INDEX IF NOT EXISTS club_empire_shop_ownership_transfers_env_idx
  ON club_empire_shop_ownership_transfers USING btree (environment, occurred_at);
```

**3k** – ny tabel activation (forbliver tom = live-køb slukket). Forventet K1: `3 | 4 | 3 | 1`.
```sql
CREATE TABLE IF NOT EXISTS club_empire_shop_activation (
  environment varchar(20) PRIMARY KEY NOT NULL,
  min_app_version varchar(20) NOT NULL,
  activated_at timestamp with time zone NOT NULL,
  activated_by varchar(120) NOT NULL,
  revoked_at timestamp with time zone,
  revoked_by varchar(120)
);
```

**3l** – ny tabel webhook_health. Forventet K1: `3 | 4 | 4 | 1`.
```sql
CREATE TABLE IF NOT EXISTS club_empire_shop_webhook_health (
  environment varchar(20) PRIMARY KEY NOT NULL,
  last_test_at timestamp with time zone,
  last_event_at timestamp with time zone
);
```

**3m** – udfyld `environment` på wallets, kun hvor den er tom og wallet har events. Forventet K2: `7 | 1 | 0 | 0`.
```sql
UPDATE club_empire_shop_wallets AS w
SET environment = CASE
  WHEN EXISTS (SELECT 1 FROM club_empire_shop_webhook_events e
               WHERE e.app_user_id = w.app_user_id AND e.environment = 'PRODUCTION') THEN 'PRODUCTION'
  ELSE 'SANDBOX' END
WHERE w.environment IS NULL
  AND EXISTS (SELECT 1 FROM club_empire_shop_webhook_events e WHERE e.app_user_id = w.app_user_id);
```

**3n** – udfyld `purchaser_key` på Remove Ads-events, kun hvor den er tom. Forventet K2: `7 | 1 | 0 | 0`.
```sql
UPDATE club_empire_shop_webhook_events
SET purchaser_key = environment || ':' || transaction_id
WHERE purchaser_key IS NULL
  AND product_id IN ('dk.asstudio.footballclubinc.remove_ads', 'club_empire_remove_ads_v1');
```

**3o** – opret Remove Ads-ejere ud fra eksisterende køb. Forventet K2: `7 | 1 | 0 | 0`.
```sql
INSERT INTO club_empire_shop_ad_free_owners
  (purchaser_key, app_user_id, environment, product_id, original_app_user_id, purchased_at, owner_since)
SELECT DISTINCT ON (e.purchaser_key) e.purchaser_key, e.app_user_id, e.environment, e.product_id,
  e.app_user_id, e.occurred_at, e.occurred_at
FROM club_empire_shop_webhook_events e
JOIN club_empire_shop_wallets w ON w.app_user_id = e.app_user_id
WHERE e.purchaser_key IS NOT NULL
  AND e.event_type IN ('INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE')
ORDER BY e.purchaser_key, e.occurred_at, e.received_at
ON CONFLICT (purchaser_key) DO NOTHING;
```

**Derefter:** kør 4.1, 4.2, 4.3 og 4.4 fra trin 4 (som én sætning hver), og slå Enable Editing fra (4.5).

Forventet:
- **4.1:** 5 × `t` og `3`.
- **4.2:** `0 | 0 | 0`.
- **4.3:** `1 | ? | ? | 0 | 0`, hvor production + sandbox = 1.
- **4.4:** `0` på alle 7 linjer.

**Stopkriterier:**
- **Enhver fejl eller afvigende kontrol:** STOP og send mig skærmbilledet.
- **3g siger "already exists", og K1 viser `1` i fremmednoegle:** nøglen findes allerede, og du fortsætter med 3h.
- **En ALTER (3a–3c, 3g) kører i over et minut uden svar:** send mig et skærmbillede.

**Testet lokalt:**
- **Produktionsform** (7 wallets, 1 event, 0001 kørt): sætning for sætning gav præcis de forventede K1- og K2-tal ovenfor.
- **Rigere data** (Remove Ads-køb, refusion, køb uden wallet, ejerskifte): udfyldningen passede med 0.5-forudsigelsen.
- **4.4:** 0 på alle 7 tabeller.
- **Gentagen kørsel:** kun 3g fejler, og det sker ufarligt.

Ikke testet: Replits konsol selv.

---

## Log (udfyld undervejs)

| Trin | Tidspunkt (UTC) | Resultat | OK |
|---|---|---|---|
| 0.1 T0 | | | ☐ |
| 0.2 Replit-gendannelse findes | | ja / nej | ☐ |
| 0.3 7 tabeller, 7 kolonner | | | ☐ |
| 0.4 tællinger | | | ☐ |
| 0.5 forudsigelse (3 tal) | | | ☐ |
| 1.2 backup = live | | | ☐ |
| 2 kontrol (t, 0, 3, 1) | | | ☐ |
| 4.1 5 × t, 3 | | | ☐ |
| 4.2 0, 0, 0 | | | ☐ |
| 4.3 = 0.5 | | | ☐ |
| 4.4 alle 0 | | | ☐ |
| 4.5 read-only til igen | | | ☐ |
