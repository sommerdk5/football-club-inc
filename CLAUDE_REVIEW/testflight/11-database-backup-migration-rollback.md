# 11 – Produktionsdatabase: backup, verifikation, migration og rollback

**Til:** ejeren. **Alle produktionstrin udføres af ejeren.** Ingen agent har adgang til eller har rørt produktionsdatabasen. Kommandoerne her er ikke kørt mod produktion.
**Hvornår:** ved **Gate 3**, før produktions-API'et publiceres med RC'en (build B). Build A har **ikke** brug for den. Staging-DB'en får skemaet via `drizzle-kit push` (§8).
**Grundlag:** `lib/db/drizzle.config.ts`, `lib/db/src/schema/club-shop.ts` (main og PR #7), `lib/db/migrations/0001_*` og `scripts/check-migrations.mjs` (PR #7 `238e840`), `artifacts/club-empire/docs/payments-migration-runbook.md` (PR #7), `docs/production-payments-readiness.md`, `.replit`, `scripts/post-merge.sh`, `l1-qa-final.md` §2 punkt 3.

---

## 0. Hvad er nyt i databasen siden produktion? (svaret)

**Præcis én migration: `0001_shop_refund_adjustments` fra PR #7.** Den opretter én ny tabel med en FK og to indekser og ændrer ingen eksisterende tabel, kolonne eller række.

| Del af RC'en | DB-ændring | Belæg |
|---|---|---|
| PR #6, #8, #9, #10 | Ingen | `git diff --stat origin/main...origin/claude/<gren> -- lib/db artifacts/api-server` er tom |
| L1 core + UI (`f72b966`) | Ingen (alt er klient-save) | samme |
| PR #1–#5 (merget i main 2026-12-03, efter sidste publish `72d8c66`) | Ingen skemaændring. PR #3 ændrer kun `lib/db/src/index.ts` (pool-fejllytter) | `git log origin/main -- lib/db/src/schema`: sidste ændring er `b4189c8` (2026-12-01 20:28 UTC) |
| **PR #7 (`238e840`)** | **`club_empire_shop_adjustments`** (ny) | `lib/db/migrations/0001_shop_refund_adjustments.{up,down}.sql`, `club-shop.ts` +33 linjer |

**Antagelse, som du skal verificere (§2):** produktions-DB'en har allerede skemaet fra `main` ≙ `b4189c8`: 7 tabeller, inkl. `club_empire_shop_webhook_events` og kolonnerne `last_event_at`/`reversed_at` i `club_empire_shop_transactions`. Ifølge `production-payments-readiness.md:51` anvendes skemaændringer på produktion "ved den normale publish-proces". Der er publiceret tre gange efter `b4189c8` (`420e210`, `9201d9d`, `72d8c66`).

**Ventende:** PR #7-rettelserne er i gang. Kør dette lige før Gate 3 med de endelige SHA'er:
```bash
git fetch origin
git diff --name-status <PROD_SHA> <RC_SHA> -- lib/db          # PROD_SHA = det publicerede checkpoint, sandsynligvis 72d8c66 (verificér i Replit → Deployments)
# Forventet: A lib/db/migrations/0001_shop_refund_adjustments.down.sql
#            A lib/db/migrations/0001_shop_refund_adjustments.up.sql
#            M lib/db/src/schema/club-shop.ts
```
Dukker der en `0002_*` op, eller ændrer `club-shop.ts` mere end tabellen `club_empire_shop_adjustments`: **no-go**, indtil dette dokument er opdateret.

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
diff 10-expected-prod.sig 10-expected-rc.sig        # forventet: KUN linjer for club_empire_shop_adjustments
```

Hurtigtjek af de vigtigste punkter:
```sql
SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1;
-- forventet præcis 7: club_empire_shop_{ad_claims, ad_nonces, quotes, transactions, wallets, webhook_events, webhook_secrets}
SELECT to_regclass('public.club_empire_shop_adjustments');                          -- forventet: NULL (tom)
SELECT column_name FROM information_schema.columns
 WHERE table_name='club_empire_shop_transactions' AND column_name IN ('last_event_at','reversed_at','reversal_acknowledged_at');
-- forventet: last_event_at, reversed_at (og IKKE reversal_acknowledged_at)
```

| Resultat | Beslutning |
|---|---|
| `prod-before` == `expected-prod`, ingen `adjustments` | **GO** til §3 |
| `club_empire_shop_adjustments` findes allerede (fx fordi en publish har kørt push) | Spring §5 over, og kør kun verifikationen i §6. Sammenlign med `expected-rc` |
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

---

## 7. Rollback (vælg det mildeste, der løser problemet)

| Situation | Handling | Verifikation | Datatab |
|---|---|---|---|
| **R-0** Migrationen fejlede | Intet at gøre. Transaktionen er rullet tilbage | `to_regclass(...)` = NULL; `signature.sql` == `10-prod-before.sig` | Ingen |
| **R-1** Ny backend fejler efter publish | Rul **backenden** tilbage: publicér den forrige commit (10 §6). **Lad tabellen stå.** Den gamle backend kender den ikke og er upåvirket | `/api/shop/status` som før (§1.4 i 10); `curl …/api/shop/ads/status` → 401 | Ingen. Ledgeren bevares til næste udrulning |
| **R-2** Tabellen skal væk (kun efter R-1) | 1) Eksportér: `pg_dump "$PROD_DATABASE_URL" -t club_empire_shop_adjustments --format=custom -f adj-before-down-$TS.dump`. 2) `psql "$PROD_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f 0001.down.sql` | `to_regclass` = NULL; signatur == `10-prod-before.sig` | Registreringen af ventende og udførte clawbacks/restores slettes. Er tabellen tom (`count(*)=0`), er tabet nul |
| **R-3** Data er beskadiget (ikke forventet af denne migration) | **Kun ejerbeslutning.** 1) Stop skrivninger: rul backend tilbage, eller sæt deployment'en på pause. 2) Tag et nyt dump `pre-restore-$TS.dump` til afstemning. 3a) Point-in-time restore til T0 (§3.5), **eller** 3b) `pg_restore --dbname="$PROD_DATABASE_URL" --clean --if-exists --no-owner --no-privileges --single-transaction --exit-on-error fci-prod-pre-0001-$TS.dump` | `checks.sql` == `22-prod-T0.checks`; signatur == `10-prod-before.sig`; `/api/shop/status` grøn | **Alt, der er skrevet efter T0**: nye wallets, køb og webhook-events. Afstem mod `pre-restore`-dumpet og RevenueCats event-log, før du genåbner |

Brug **ikke** Replit Agents "rollback/checkpoint" som DB-rollback for produktion. Efter min viden gælder den workspace og udviklings-DB, og det er ikke verificeret for produktions-DB'en.

---

## 8. Staging (build A) – kort

Staging-DB'en må gerne bygges fra bunden:
```bash
# I staging-Repl'et, mod staging-Repl'ets egen database (aldrig produktionens):
psql "$DATABASE_URL" -Atc "select current_database(), inet_server_addr()"   # vært ≠ produktionens (10 §2.1 punkt 4)
pnpm --filter db push                                                         # opretter alle 8 tabeller inkl. adjustments
```
Brug runbook §4-verifikationen (11 kolonner), og `GET https://<staging>/api/shop/status` → `schemaReady:true` (01 §4). Ingen backup er nødvendig. Staging-data må slettes frit (06 §6).

---

## 9. Log (udfyldes af ejeren, gemmes uden for repoet)

| Felt | Værdi |
|---|---|
| PROD_SHA (publiceret før) / RC_SHA (build B) | |
| `git diff --name-status PROD_SHA RC_SHA -- lib/db` | |
| sha256 af `0001.up.sql` / `0001.down.sql` | |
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
