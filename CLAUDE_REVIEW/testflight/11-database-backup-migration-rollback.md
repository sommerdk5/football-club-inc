# 11 – Produktionsdatabase: backup, verifikation, migration og rollback

**Til:** ejeren. **Alle produktionstrin udføres af ejeren.** Ingen agent har adgang til eller har rørt produktionsdatabasen. Kommandoerne her er ikke kørt mod produktion.
**Hvornår:** ved **Gate 3**, før produktions-API'et publiceres med RC'en (build B). Build A har **ikke** brug for den. Staging-DB'en får skemaet via `drizzle-kit push` (§8).
> **Opdateret 2026-12-03 (betalinger fase 2):** PR #7 har nu **to** migrationer. `0002_wallet_environment_ownership_activation` (PR #7 `3b36889`) er tilføjet i §0, §0.2, §2, §5, §6.3, §7 og §9. Kilde: SQL-filerne på `claude/payments-production-integrity` `3b36889`, `payments-migration-runbook.md` §9 og `CLAUDE_REVIEW/testflight/14-ejer-vejledning.md` §4. `0001` er byte-identisk med `238e840`.

**Grundlag:** `lib/db/drizzle.config.ts`, `lib/db/src/schema/club-shop.ts` (main og PR #7), `lib/db/migrations/0001_*` og `scripts/check-migrations.mjs` (PR #7 `238e840`), `artifacts/club-empire/docs/payments-migration-runbook.md` (PR #7), `docs/production-payments-readiness.md`, `.replit`, `scripts/post-merge.sh`, `l1-qa-final.md` §2 punkt 3.

---

## 0. Hvad er nyt i databasen siden produktion? (svaret)

**To migrationer fra PR #7, i denne rækkefølge:**
1. **`0001_shop_refund_adjustments`** (`238e840`): opretter én ny tabel med en FK og to indekser og ændrer ingen eksisterende tabel, kolonne eller række.
2. **`0002_wallet_environment_ownership_activation`** (`3b36889`): tre nye nullable kolonner på eksisterende tabeller, to indekser, fire nye tabeller og en backfill, der kun udfylder `NULL`-værdier. Ingen række slettes. Se §0.2.

| Del af RC'en | DB-ændring | Belæg |
|---|---|---|
| PR #6, #8, #9, #10 | Ingen | `git diff --stat origin/main...origin/claude/<gren> -- lib/db artifacts/api-server` er tom |
| L1 core + UI (`f72b966`) | Ingen (alt er klient-save) | samme |
| PR #1–#5 (merget i main 2026-12-03, efter sidste publish `72d8c66`) | Ingen skemaændring. PR #3 ændrer kun `lib/db/src/index.ts` (pool-fejllytter) | `git log origin/main -- lib/db/src/schema`: sidste ændring er `b4189c8` (2026-12-01 20:28 UTC) |
| **PR #7 (`238e840`)** | **`club_empire_shop_adjustments`** (ny) | `lib/db/migrations/0001_shop_refund_adjustments.{up,down}.sql`, `club-shop.ts` +33 linjer |
| **PR #7 (`3b36889`)** | `wallets.environment`, `webhook_events.purchaser_key`, `ad_claims.purchaser_key` (nye kolonner) + **`club_empire_shop_ad_free_owners`**, **`club_empire_shop_ownership_transfers`**, **`club_empire_shop_activation`**, **`club_empire_shop_webhook_health`** (nye) | `lib/db/migrations/0002_wallet_environment_ownership_activation.{up,down}.sql`, `club-shop.ts` (12 tabeller i alt) |

**Antagelse, som du skal verificere (§2):** produktions-DB'en har allerede skemaet fra `main` ≙ `b4189c8`: 7 tabeller, inkl. `club_empire_shop_webhook_events` og kolonnerne `last_event_at`/`reversed_at` i `club_empire_shop_transactions`. Ifølge `production-payments-readiness.md:51` anvendes skemaændringer på produktion "ved den normale publish-proces". Der er publiceret tre gange efter `b4189c8` (`420e210`, `9201d9d`, `72d8c66`).

**Ventende:** PR #7-rettelserne er i gang. Kør dette lige før Gate 3 med de endelige SHA'er:
```bash
git fetch origin
git diff --name-status <PROD_SHA> <RC_SHA> -- lib/db          # PROD_SHA = det publicerede checkpoint, sandsynligvis 72d8c66 (verificér i Replit → Deployments)
# Forventet: A lib/db/migrations/0001_shop_refund_adjustments.down.sql
#            A lib/db/migrations/0001_shop_refund_adjustments.up.sql
#            A lib/db/migrations/0002_wallet_environment_ownership_activation.down.sql
#            A lib/db/migrations/0002_wallet_environment_ownership_activation.up.sql
#            M lib/db/src/schema/club-shop.ts
```
Dukker der en `0003_*` op, eller ændrer `club-shop.ts` mere end objekterne i §0.1 og §0.2: **no-go**, indtil dette dokument er opdateret.

### 0.1 SQL'en, der køres (fra PR #7 `238e840`)

`up.sql` (idempotent, én transaktion):
```sql
BEGIN;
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
-- betinget FK app_user_id -> club_empire_shop_wallets(app_user_id) (DO $$ ... IF NOT EXISTS ... $$)
CREATE UNIQUE INDEX IF NOT EXISTS club_empire_shop_adjustments_cycle_unique
  ON club_empire_shop_adjustments USING btree (transaction_id, kind, cycle);
CREATE INDEX IF NOT EXISTS club_empire_shop_adjustments_pending_idx
  ON club_empire_shop_adjustments USING btree (app_user_id, acknowledged_at);
COMMIT;
```
`down.sql`: `BEGIN; DROP TABLE IF EXISTS club_empire_shop_adjustments; COMMIT;`

QA har verificeret "1 up, 1 down; up is idempotent" mod en frisk, isoleret DB (`l1-qa-final.md` §2 punkt 3, `check-migrations.mjs`). Kør **altid** filen fra den godkendte RC-SHA, ikke en kopi fra dette dokument:
```bash
git show <RC_SHA>:lib/db/migrations/0001_shop_refund_adjustments.up.sql   > ~/fci-db/0001.up.sql
git show <RC_SHA>:lib/db/migrations/0001_shop_refund_adjustments.down.sql > ~/fci-db/0001.down.sql
sha256sum ~/fci-db/0001.*.sql    # notér hashes i loggen (§9)
```

### 0.2 Migration 0002 (fra PR #7 `3b36889`)

**Formål** (`payments-app-review-and-activation.md` §1–§3): F-01-testøkonomi (miljø pr. wallet), Remove Ads-ejerskab pr. køber (`purchaser_key = <MILJØ>:<original_transaction_id>`, flyttes kun af en autentificeret RevenueCat `TRANSFER`), højst én sponsorbonus pr. køber pr. døgn og ejerens aktiveringspost for live-køb.

**`up.sql`** (én transaktion, `BEGIN` … `COMMIT`):

| Trin | Objekt | Effekt |
|---|---|---|
| 1 | `ALTER TABLE club_empire_shop_wallets ADD COLUMN IF NOT EXISTS environment varchar(20)` | `NULL` / `SANDBOX` / `PRODUCTION`. Sættes af serveren ved første verificerede køb |
| 2 | `ALTER TABLE club_empire_shop_webhook_events ADD COLUMN IF NOT EXISTS purchaser_key varchar(300)` + indeks `club_empire_shop_webhook_events_purchaser_idx (purchaser_key, occurred_at)` | Køber-nøgle på Remove Ads-events |
| 3 | `ALTER TABLE club_empire_shop_ad_claims ADD COLUMN IF NOT EXISTS purchaser_key varchar(300)` + **unikt** indeks `club_empire_shop_ad_claims_purchaser_daily_idx (purchaser_key, reward_day)` | Én bonus pr. køber pr. døgn. Eksisterende rækker har `NULL`, og `NULL` er ikke unik, så indekset kan ikke fejle på gamle data |
| 4 | Tabel `club_empire_shop_ad_free_owners` (PK `purchaser_key`; betinget FK `app_user_id` → `club_empire_shop_wallets`; indeks `…_user_idx`) | Nuværende ejer af hvert Remove Ads-køb |
| 5 | Tabel `club_empire_shop_ownership_transfers` (PK `event_id`; indeks `(environment, occurred_at)`) | Idempotens for `TRANSFER`-events |
| 6 | Tabel `club_empire_shop_activation` (PK `environment`) | Kontakt 3 for live-køb. **Tom** efter migrationen, dvs. live-køb forbliver slukket |
| 7 | Tabel `club_empire_shop_webhook_health` (PK `environment`) | Kontakt 4 (verificeret Production-webhook). Tom |
| 8 | Backfill `wallets.environment`, kun `WHERE environment IS NULL` og kun wallets med webhook-events | Mindst én `PRODUCTION`-event → `PRODUCTION`; ellers `SANDBOX`. Wallets uden events forbliver `NULL` |
| 9 | Backfill `webhook_events.purchaser_key = environment || ':' || transaction_id`, kun `NULL` og kun Remove Ads-produkterne `dk.asstudio.footballclubinc.remove_ads`, `club_empire_remove_ads_v1` | |
| 10 | `INSERT INTO club_empire_shop_ad_free_owners … SELECT DISTINCT ON (purchaser_key) …` fra `INITIAL_PURCHASE`/`NON_RENEWING_PURCHASE` (tidligste event pr. køber), `ON CONFLICT (purchaser_key) DO NOTHING` | Ejer = købets wallet |

**`down.sql`** (én transaktion): `DROP TABLE IF EXISTS` for de fire nye tabeller, `DROP INDEX IF EXISTS` for de to indekser og `DROP COLUMN IF EXISTS` for de tre kolonner. **Advarsel fra filen:** sletter wallet-miljøbindingen, Remove Ads-ejerskab efter transfers, aktiveringsposten og webhook-sundheden. Køres den, mens live-køb er aktive, slås live-køb **fra** (fail closed).

**Idempotens** (læst i SQL'en): alle objekter har `IF NOT EXISTS`/`IF EXISTS`, FK'en oprettes kun, hvis `pg_constraint` ikke har navnet, backfill-`UPDATE`s rører kun `NULL`, og `INSERT` har `ON CONFLICT DO NOTHING`. En ny kørsel ændrer derfor intet. `scripts/check-migrations.mjs` (push == up, down, up×2) dækker det ifølge `payments-app-review-and-activation.md` §4. Et kørselsresultat for 0002 er **ikke** rapporteret i kilderne; Gate 1 punkt 1.3 (`pnpm run check:migrations` grøn på RC'en) skal derfor stadig vises.

**Låse:** `ADD COLUMN` uden default er kun en katalogændring, men tager en kort eksklusiv lås. `CREATE INDEX` (ikke `CONCURRENTLY`) blokerer skrivninger til `webhook_events` og `ad_claims`, mens indekset bygges, og alle låse holdes til `COMMIT`. Ved den forventede tabelstørrelse er det sekunder. `lock_timeout 5s` (§5) gælder også her.

Hent filerne fra den godkendte RC-SHA:
```bash
git show <RC_SHA>:lib/db/migrations/0002_wallet_environment_ownership_activation.up.sql   > ~/fci-db/0002.up.sql
git show <RC_SHA>:lib/db/migrations/0002_wallet_environment_ownership_activation.down.sql > ~/fci-db/0002.down.sql
sha256sum ~/fci-db/0002.*.sql    # notér hashes i loggen (§9)
```

---

## 1. Forberedelse (ejerens maskine, ikke Replit-workspace'et)

**Hvor:** på din egen Mac/PC. Dumps indeholder pseudonyme `app_user_id`, transaktions-id'er og token-hashes. De må aldrig ligge i Replit-workspace'et (auto-commit, 10 §4), i git, i chat eller i cloud-mapper uden kryptering.

1. **Klientværktøjer** i samme hovedversion som serveren eller nyere: `pg_dump`, `pg_restore`, `psql` (fx `brew install libpq` eller `postgresql@17`), og Docker til scratch-DB'en.
2. **Produktions-URL'en.** Hent forbindelsesstrengen til **produktions**-databasen fra Replit (Database-værktøjet → produktion, eller deployment'ens secrets). Brug den **direkte** (ikke-pooler) vært, hvis der er to. Neon-pooler-værter indeholder `-pooler`, og et eksporteret snapshot (§3) og `SET lock_timeout` (§5) virker ikke gennem en transaktions-pooler.
   *Usikkerhed:* Jeg kan ikke se fra repoet, om Replit viser en forbindelsesstreng til produktions-DB'en på din konto. Gør den ikke det, er pg_dump-vejen lukket. Brug så kun Replits egen backup/restore-funktion (§3.5), hvis den findes. Findes ingen af delene: **no-go**, og kontakt Replit support, før du migrerer.
3. Indlæs den uden at den kommer i historikken eller på disk:
   ```bash
   mkdir -p ~/fci-db && chmod 700 ~/fci-db && cd ~/fci-db
   read -r -s -p "PROD DATABASE_URL: " PROD_DATABASE_URL; echo; export PROD_DATABASE_URL
   ```
4. **Identitet og version** (skrivebeskyttet):
   ```bash
   psql "$PROD_DATABASE_URL" -X -Atc "select current_database(), current_user, inet_server_addr(), current_setting('server_version'), now()" | tee 00-identity.txt
   ```
   Forventet: produktionens databasenavn (formentlig `neondb`) og en vært, der **ikke** er staging-Repl'ets. Hold øje med serverversionen: `pg_dump` skal være samme hovedversion eller nyere. Ellers afviser den med "server version mismatch".

---

## 2. Go/no-go DB-0: produktionsskemaet er det forventede

Lav en reference-DB med det forventede skema (main/`PROD_SHA`) og en med RC-skemaet. Begge laves med drizzle push i lokale scratch-databaser:

```bash
docker run --rm -d --name fci-scratch -e POSTGRES_PASSWORD=scratch -p 55432:5432 postgres:<server-hovedversion>
export SCRATCH=postgres://postgres:scratch@localhost:55432
psql "$SCRATCH/postgres" -c "create database expected_prod" -c "create database expected_rc" -c "create database restore_check"
# I en ren checkout af repoet (ikke Replit):
git switch --detach <PROD_SHA> && pnpm install --frozen-lockfile && DATABASE_URL=$SCRATCH/expected_prod pnpm --filter @workspace/db run push
git switch --detach <RC_SHA>   && pnpm install --frozen-lockfile && DATABASE_URL=$SCRATCH/expected_rc   pnpm --filter @workspace/db run push
```

Gem denne forespørgsel som `~/fci-db/signature.sql`. Den er den samme, som `check-migrations.mjs` bruger. Constraint-navne er udeladt, fordi Postgres afkorter drizzles lange navne:
```sql
\pset format unaligned
\pset tuples_only on
SELECT 'col', table_name, column_name, data_type, coalesce(character_maximum_length::text,''), is_nullable, coalesce(column_default,'')
FROM information_schema.columns WHERE table_schema='public' ORDER BY 2,3;
SELECT 'idx', tablename, indexname, indexdef FROM pg_indexes WHERE schemaname='public' ORDER BY 2,3;
SELECT 'con', conrelid::regclass::text, contype, pg_get_constraintdef(oid) FROM pg_constraint
WHERE connamespace='public'::regnamespace ORDER BY 2,3,4;
```

```bash
psql "$PROD_DATABASE_URL"       -X -f signature.sql > 10-prod-before.sig
psql "$SCRATCH/expected_prod"   -X -f signature.sql > 10-expected-prod.sig
psql "$SCRATCH/expected_rc"     -X -f signature.sql > 10-expected-rc.sig
diff 10-expected-prod.sig 10-prod-before.sig && echo "GO: prod == forventet main-skema"
diff 10-expected-prod.sig 10-expected-rc.sig        # forventet: KUN linjer for club_empire_shop_adjustments og 0002-objekterne (§0.2)
```

Hurtigtjek af de vigtigste punkter:
```sql
SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1;
-- forventet præcis 7: club_empire_shop_{ad_claims, ad_nonces, quotes, transactions, wallets, webhook_events, webhook_secrets}
SELECT to_regclass('public.club_empire_shop_adjustments');                          -- forventet: NULL (tom)
SELECT to_regclass('public.club_empire_shop_ad_free_owners'), to_regclass('public.club_empire_shop_ownership_transfers'),
       to_regclass('public.club_empire_shop_activation'), to_regclass('public.club_empire_shop_webhook_health');   -- forventet: alle NULL
SELECT table_name, column_name FROM information_schema.columns
 WHERE (table_name, column_name) IN (('club_empire_shop_wallets','environment'),
       ('club_empire_shop_webhook_events','purchaser_key'), ('club_empire_shop_ad_claims','purchaser_key'));  -- forventet: 0 rækker
SELECT column_name FROM information_schema.columns
 WHERE table_name='club_empire_shop_transactions' AND column_name IN ('last_event_at','reversed_at','reversal_acknowledged_at');
-- forventet: last_event_at, reversed_at (og IKKE reversal_acknowledged_at)
```

| Resultat | Beslutning |
|---|---|
| `prod-before` == `expected-prod`, ingen `adjustments` | **GO** til §3 |
| `club_empire_shop_adjustments` findes allerede (fx fordi en publish har kørt push) | Spring §5 over, og kør kun verifikationen i §6. Sammenlign med `expected-rc` |
| 0002-objekterne findes allerede (push har kørt) | Kør alligevel `0002.up.sql` i §5: den er idempotent, og **backfillen** (§0.2 trin 8–10) laves ikke af drizzle push. Verificér derefter med §6.3 |
| Prod mangler `webhook_events`, `last_event_at` eller `reversed_at`, eller har ekstra tabeller/kolonner | **NO-GO.** Produktionen er ikke på main-skemaet. Stop og få dokumentet opdateret. Migrationen dækker ikke den forskel |
| `reversal_acknowledged_at` findes | Ikke forventet (aldrig udrullet). Stop og spørg. Fjern den ikke selv |

---

## 3. Backup (fuld, konsistent)

### 3.1 Tag et snapshot og hold det åbent (terminal 1)

```bash
cd ~/fci-db && psql "$PROD_DATABASE_URL" -X      # fra ~/fci-db, så \i checks.sql og \o virker i §3.3
```
```sql
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SELECT pg_export_snapshot();          -- notér værdien, fx 00000003-0000001B-1
SELECT now();                          -- notér T0 (UTC)
-- LUK IKKE denne session før §3.3 er færdig
```

### 3.2 Dump med samme snapshot (terminal 2)

```bash
cd ~/fci-db; read -r -s -p "PROD DATABASE_URL: " PROD_DATABASE_URL; echo; export PROD_DATABASE_URL
SNAP=<værdien fra 3.1>; TS=$(date -u +%Y%m%dT%H%MZ)
pg_dump --dbname="$PROD_DATABASE_URL" --snapshot="$SNAP" \
  --format=custom --compress=6 --no-owner --no-privileges --verbose \
  --file="fci-prod-pre-0001-$TS.dump" 2> "20-pg_dump-$TS.log"
pg_dump --dbname="$PROD_DATABASE_URL" --snapshot="$SNAP" --schema-only --no-owner --no-privileges \
  --file="fci-prod-pre-0001-$TS.schema.sql"
sha256sum fci-prod-pre-0001-$TS.* | tee 21-backup.sha256
pg_restore --list "fci-prod-pre-0001-$TS.dump" | grep -c "TABLE DATA"       # forventet: 7
```
`pg_dump` er skrivebeskyttet. Fejler `--snapshot` (fx via en pooler), så brug den direkte vært. Er det ikke muligt, så dump uden `--snapshot` i et roligt tidsrum, og accepter, at tællingerne i §4 kan afvige med den trafik, der kom imellem.

### 3.3 Tællinger og checksums i samme snapshot (tilbage i terminal 1)

Gem som `~/fci-db/checks.sql`:
```sql
\pset format unaligned
\pset tuples_only on
SELECT t, n, h FROM (
  SELECT 'wallets' t, count(*) n, md5(coalesce(string_agg(x::text, E'\n' ORDER BY x::text),'')) h FROM club_empire_shop_wallets x
  UNION ALL SELECT 'webhook_secrets', count(*), md5(coalesce(string_agg(x::text, E'\n' ORDER BY x::text),'')) FROM club_empire_shop_webhook_secrets x
  UNION ALL SELECT 'quotes',          count(*), md5(coalesce(string_agg(x::text, E'\n' ORDER BY x::text),'')) FROM club_empire_shop_quotes x
  UNION ALL SELECT 'transactions',    count(*), md5(coalesce(string_agg(x::text, E'\n' ORDER BY x::text),'')) FROM club_empire_shop_transactions x
  UNION ALL SELECT 'webhook_events',  count(*), md5(coalesce(string_agg(x::text, E'\n' ORDER BY x::text),'')) FROM club_empire_shop_webhook_events x
  UNION ALL SELECT 'ad_claims',       count(*), md5(coalesce(string_agg(x::text, E'\n' ORDER BY x::text),'')) FROM club_empire_shop_ad_claims x
  UNION ALL SELECT 'ad_nonces',       count(*), md5(coalesce(string_agg(x::text, E'\n' ORDER BY x::text),'')) FROM club_empire_shop_ad_nonces x
) s ORDER BY t;
```
```sql
\o 22-prod-T0.checks
\i checks.sql
\o
COMMIT;
```
Kør `checks.sql` i **samme** session som §3.1, så tallene svarer præcis til dumpet.

### 3.4 Opbevaring

- Kopiér dump, schema-fil og `21-backup.sha256` til et andet krypteret sted (fx en krypteret disk-image eller en password-manager-vedhæftning). Notér placeringen i loggen (§9).
- Opbevar backuppen mindst, til build B har været live i 30 dage uden rollback. Slet den derefter sikkert.

### 3.5 Sekundært: Replits/Neons point-in-time restore

Er produktions-DB'en hos Neon (navnet `neondb` tyder på det), kan der findes en point-in-time-restore. **Jeg kan ikke se fra repoet, om Replit viser den for din database eller hvor langt tilbage den rækker.** Se efter i Replits Database-værktøj (produktion) efter "Restore"/"History"/"Point in time".
- Findes den: notér T0 fra §3.1 som gendannelsespunkt. Det er en **ekstra** rollback-vej, ikke en erstatning for den verificerede pg_dump.
- Findes den ikke: pg_dump-backuppen er den eneste. Så skal §4 være grøn.

---

## 4. Go/no-go DB-1: backuppen kan gendannes og er komplet

```bash
pg_restore --dbname="$SCRATCH/restore_check" --no-owner --no-privileges --exit-on-error --verbose \
  "fci-prod-pre-0001-$TS.dump" 2> 30-restore.log; echo "exit=$?"            # forventet: exit=0
psql "$SCRATCH/restore_check" -X -f checks.sql    > 31-restore.checks
diff 22-prod-T0.checks 31-restore.checks && echo "GO: tællinger og checksums identiske"
psql "$SCRATCH/restore_check" -X -f signature.sql > 32-restore.sig
diff 10-prod-before.sig 32-restore.sig && echo "GO: skema identisk"
```

| Resultat | Beslutning |
|---|---|
| `exit=0`, begge `diff` tomme | **GO** til §5 |
| `pg_restore` fejler på en extension eller rolle (Neon-specifik) | Undersøg `30-restore.log`. Er det kun en extension, appen ikke bruger, kan du gentage med `--use-list` uden den linje. Begge `diff` skal stadig være tomme. Ellers: **NO-GO** |
| Tællinger eller checksums afviger | **NO-GO.** Backuppen er ikke bevist. Migrér ikke |

Ryd op i scratch-DB'en til sidst: `docker stop fci-scratch`.

---

## 5. Migration (kun efter GO i §2 og §4)

**Tidspunkt:** lige før du publicerer RC'en i produktions-Repl'et (10 §7). Den gamle backend er upåvirket af den nye tabel, så migrationen skal komme **før** deployet (runbook §2).

```bash
cd ~/fci-db
sha256sum 0001.up.sql            # samme hash som noteret i §0.1
psql "$PROD_DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -c "SET lock_timeout = '5s'" -c "SET statement_timeout = '60s'" \
  -f 0001.up.sql 2>&1 | tee 40-migrate.log
echo "exit=${PIPESTATUS[0]}"      # forventet: exit=0; loggen viser BEGIN, CREATE TABLE, DO, CREATE INDEX x2, COMMIT
```

- `lock_timeout` sikrer, at FK-oprettelsen ikke blokerer `club_empire_shop_wallets` i mere end 5 s, hvis der er trafik. Ved timeout ruller hele transaktionen tilbage. Tjek med `SELECT to_regclass('public.club_empire_shop_adjustments');` (forventet NULL), og kør igen. Filen er idempotent.
- Fejler den af en anden grund: transaktionen er rullet tilbage. Gå ikke videre. Gem `40-migrate.log`.

**Derefter 0002** (kun hvis 0001 gav `exit=0`):
```bash
sha256sum 0002.up.sql            # samme hash som noteret i §0.2
psql "$PROD_DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -c "SET lock_timeout = '5s'" -c "SET statement_timeout = '60s'" \
  -f 0002.up.sql 2>&1 | tee 41-migrate-0002.log
echo "exit=${PIPESTATUS[0]}"      # forventet: exit=0; loggen viser BEGIN, ALTER TABLE x3, CREATE INDEX/TABLE, DO, UPDATE n, UPDATE n, INSERT 0 n, COMMIT
```
Ved timeout eller fejl er hele 0002-transaktionen rullet tilbage (0001 er stadig anvendt, hvilket er sikkert, runbook §2). Kør `0002.up.sql` igen, når årsagen er fundet. Den er idempotent.

---

## 6. Go/no-go DB-2 og DB-3: verifikation

### 6.1 Lige efter migrationen (før publish)

```bash
psql "$PROD_DATABASE_URL" -X -f signature.sql > 50-prod-after.sig
diff 10-expected-rc.sig 50-prod-after.sig && echo "GO: prod == RC-skema"
```
```sql
SELECT column_name, data_type, is_nullable FROM information_schema.columns
WHERE table_name='club_empire_shop_adjustments' ORDER BY ordinal_position;          -- 11 rækker, i rækkefølgen fra §0.1
SELECT indexname FROM pg_indexes WHERE tablename='club_empire_shop_adjustments' ORDER BY 1;
-- club_empire_shop_adjustments_cycle_unique, club_empire_shop_adjustments_pending_idx, club_empire_shop_adjustments_pkey
SELECT contype, pg_get_constraintdef(oid) FROM pg_constraint
WHERE conrelid='club_empire_shop_adjustments'::regclass ORDER BY 1;
-- f | FOREIGN KEY (app_user_id) REFERENCES club_empire_shop_wallets(app_user_id)
-- p | PRIMARY KEY (id)
SELECT count(*) FROM club_empire_shop_adjustments;                                      -- 0
```
```bash
psql "$PROD_DATABASE_URL" -X -f checks.sql > 51-prod-after.checks
diff 22-prod-T0.checks 51-prod-after.checks     # forskelle må KUN være vækst fra live-trafik (n større, h ændret) – aldrig færre rækker
```

**Bemærk efter 0002:** `checks.sql` hasher hele rækken (`x::text`). De nye kolonner ændrer derfor `h` for `wallets`, `webhook_events` og `ad_claims`, også uden trafik. For de tre tabeller sammenlignes kun `n` (antal rækker). Antallet må aldrig være mindre end ved T0.

**DB-2:** Signaturen matcher RC, og ingen tabel har færre rækker end ved T0. Så er det **GO** til publish (10 §7 trin 4). Viser Replits publish-dialog skemaændringer, skal listen være tom.

### 6.2 Efter publish af produktions-API'et

```bash
curl -s https://club-empire.replit.app/api/healthz
curl -s https://club-empire.replit.app/api/shop/status
# forventet: "schemaReady":true og "ready":true; appleProductionPurchasesEnabled/sandboxCreditsAccepted efter din Gate 3-beslutning (D6)
```
```sql
SELECT kind, count(*) FILTER (WHERE acknowledged_at IS NULL AND withdrawn_at IS NULL) AS pending,
       count(*) FILTER (WHERE acknowledged_at IS NOT NULL) AS applied
FROM club_empire_shop_adjustments GROUP BY kind;                 -- forventet: 0 rækker lige efter deploy
```
Hold øje med produktionsloggen den første time. Der må ikke være 500-fejl på `/api/shop/*`. Opsæt de to log-alarmer fra runbook §8 (`refund_abuse_flag`, `cancellation_not_refund`).

**DB-3:** Status er grøn, og der er ingen 500-fejl. Så er produktions-DB'en klar til build B.

### 6.3 Verifikation af 0002 (før og efter publish)

Fra `payments-migration-runbook.md` §9 og 14 §4, suppleret med kontroller af backfillen:
```sql
SELECT environment, count(*) FROM club_empire_shop_wallets GROUP BY 1;                 -- NULL/SANDBOX/PRODUCTION; summen = antal wallets ved T0 (+ trafik)
SELECT count(*) FROM club_empire_shop_activation;                                     -- 0 (live-køb slukket)
SELECT count(*) FROM club_empire_shop_webhook_health;                                 -- 0 lige efter migrationen
SELECT to_regclass('public.club_empire_shop_ad_free_owners'), to_regclass('public.club_empire_shop_ownership_transfers'),
       to_regclass('public.club_empire_shop_activation'), to_regclass('public.club_empire_shop_webhook_health');   -- ingen NULL
SELECT indexname FROM pg_indexes WHERE indexname IN
  ('club_empire_shop_webhook_events_purchaser_idx','club_empire_shop_ad_claims_purchaser_daily_idx',
   'club_empire_shop_ad_free_owners_user_idx','club_empire_shop_ownership_transfers_env_idx') ORDER BY 1;          -- 4 rækker
-- Backfill-sanity: ingen wallet med en PRODUCTION-event er bundet SANDBOX
SELECT count(*) FROM club_empire_shop_wallets w WHERE w.environment = 'SANDBOX'
  AND EXISTS (SELECT 1 FROM club_empire_shop_webhook_events e WHERE e.app_user_id = w.app_user_id AND e.environment = 'PRODUCTION');  -- 0
-- Én ejer-række pr. Remove Ads-køber med købs-event
SELECT (SELECT count(DISTINCT purchaser_key) FROM club_empire_shop_webhook_events
         WHERE purchaser_key IS NOT NULL AND event_type IN ('INITIAL_PURCHASE','NON_RENEWING_PURCHASE')) AS koebere,
       (SELECT count(*) FROM club_empire_shop_ad_free_owners) AS ejere;               -- forventet ens lige efter migrationen (backfillen joiner på wallets: en event uden eksisterende wallet giver færre ejere; notér det)
```
Efter publish: `curl -s https://club-empire.replit.app/api/shop/status` → `"schemaReady":true`, `"appleProductionPurchasesEnabled":false`, `"productionPurchasesBlockedReason":"flag_off"`, `"sandboxTestEconomy":true` (14 §4 punkt 5, 08 §7 punkt 2). Afviger noget: **NO-GO**, rollback efter §7.

---

## 7. Rollback (vælg det mildeste, der løser problemet)

| Situation | Handling | Verifikation | Datatab |
|---|---|---|---|
| **R-0** Migrationen fejlede | Intet at gøre. Transaktionen er rullet tilbage | `to_regclass(...)` = NULL; `signature.sql` == `10-prod-before.sig` | Ingen |
| **R-1** Ny backend fejler efter publish | Rul **backenden** tilbage: publicér den forrige commit (10 §6). **Lad tabellen stå.** Den gamle backend kender den ikke og er upåvirket | `/api/shop/status` som før (§1.4 i 10); `curl …/api/shop/ads/status` → 401 | Ingen. Ledgeren bevares til næste udrulning |
| **R-2** Tabellen skal væk (kun efter R-1) | 1) Eksportér: `pg_dump "$PROD_DATABASE_URL" -t club_empire_shop_adjustments --format=custom -f adj-before-down-$TS.dump`. 2) `psql "$PROD_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f 0001.down.sql` | `to_regclass` = NULL; signatur == `10-prod-before.sig` | Registreringen af ventende og udførte clawbacks/restores slettes. Er tabellen tom (`count(*)=0`), er tabet nul |
| **R-3** Data er beskadiget (ikke forventet af denne migration) | **Kun ejerbeslutning.** 1) Stop skrivninger: rul backend tilbage, eller sæt deployment'en på pause. 2) Tag et nyt dump `pre-restore-$TS.dump` til afstemning. 3a) Point-in-time restore til T0 (§3.5), **eller** 3b) `pg_restore --dbname="$PROD_DATABASE_URL" --clean --if-exists --no-owner --no-privileges --single-transaction --exit-on-error fci-prod-pre-0001-$TS.dump` | `checks.sql` == `22-prod-T0.checks`; signatur == `10-prod-before.sig`; `/api/shop/status` grøn | **Alt, der er skrevet efter T0**: nye wallets, køb og webhook-events. Afstem mod `pre-restore`-dumpet og RevenueCats event-log, før du genåbner |

**0002 specifikt** (`payments-migration-runbook.md` §9, `0002.down.sql`). Rul altid i omvendt rækkefølge: 0002 før 0001.

| Situation | Handling | Verifikation | Datatab |
|---|---|---|---|
| **R-0b** 0002 fejlede | Intet. Transaktionen er rullet tilbage; 0001 står og er sikker | §2-hurtigtjekket for 0002-objekterne giver NULL/0 rækker | Ingen |
| **R-1b** Ny backend fejler | Rul backend tilbage (som R-1). **Lad 0002-objekterne stå.** Den gamle backend bruger ingen af dem | `/api/shop/status` som før | Ingen |
| **R-2b** 0002-objekterne skal væk (kun efter R-1b) | 1) Eksportér: `pg_dump "$PROD_DATABASE_URL" -t club_empire_shop_ad_free_owners -t club_empire_shop_ownership_transfers -t club_empire_shop_activation -t club_empire_shop_webhook_health --format=custom -f 0002-before-down-$TS.dump` og kolonnerne med `\copy (SELECT app_user_id, environment FROM club_empire_shop_wallets WHERE environment IS NOT NULL) TO 'wallet-env-$TS.csv' csv header` (tilsvarende `event_id, purchaser_key` fra `club_empire_shop_webhook_events` og `transaction_id, purchaser_key` fra `club_empire_shop_ad_claims`, `WHERE purchaser_key IS NOT NULL`). 2) `psql "$PROD_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f 0002.down.sql` | De fire `to_regclass` = NULL, de tre kolonner findes ikke; signatur == 0001-tilstanden | Miljøbinding, Remove Ads-ejerskab efter transfers (genopbygges **ikke** af en ny backfill), dagsbonus pr. køber og aktiveringsposten. Er live-køb aktive, slås de **fra** (fail closed) |

Brug **ikke** Replit Agents "rollback/checkpoint" som DB-rollback for produktion. Efter min viden gælder den workspace og udviklings-DB, og det er ikke verificeret for produktions-DB'en.

---

## 8. Staging (build A) – kort

Staging-DB'en må gerne bygges fra bunden:
```bash
# I staging-Repl'et, mod staging-Repl'ets egen database (aldrig produktionens):
psql "$DATABASE_URL" -Atc "select current_database(), inet_server_addr()"   # vært ≠ produktionens (10 §2.1 punkt 4)
pnpm --filter db push                                                         # opretter alle 12 tabeller inkl. adjustments og 0002-objekterne (ingen backfill nødvendig: tom DB)
```
Brug runbook §4-verifikationen (11 kolonner), og `GET https://<staging>/api/shop/status` → `schemaReady:true` (01 §4). Ingen backup er nødvendig. Staging-data må slettes frit (06 §6).

---

## 9. Log (udfyldes af ejeren, gemmes uden for repoet)

| Felt | Værdi |
|---|---|
| PROD_SHA (publiceret før) / RC_SHA (build B) | |
| `git diff --name-status PROD_SHA RC_SHA -- lib/db` | |
| sha256 af `0001.up.sql` / `0001.down.sql` | |
| sha256 af `0002.up.sql` / `0002.down.sql` | |
| 0002 exit-kode + tidspunkt; §6.3 OK? | |
| DB-identitet (`00-identity.txt`) | |
| DB-0 (skema = forventet) | GO / NO-GO |
| T0 (UTC) + snapshot-id | |
| Dump-fil + sha256 + opbevaringssted | |
| PITR tilgængelig? (ja/nej, retention) | |
| DB-1 (restore + checksums) | GO / NO-GO |
| Migration exit-kode + tidspunkt | |
| DB-2 (skema = RC; ingen tabel skrumpet) | GO / NO-GO |
| Publish-tidspunkt; Replits skemadialog tom? | |
| DB-3 (`/shop/status` grøn, ingen 500) | GO / NO-GO |
