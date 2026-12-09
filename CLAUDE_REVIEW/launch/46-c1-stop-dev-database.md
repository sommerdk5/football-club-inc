# 46 – STOP ved C1.4: Replit foreslog DROP TABLE

**Til:** ejeren.
**Dato:** 9.12.2026.

**Status:**
- C1.4 er stoppet korrekt. Du trykkede Cancel, så intet blev godkendt.
- Ifølge Replits dokumentation køres en migration først, efter at man har trykket "Approve and publish". Produktionsdatabasen og serveren bør derfor være uændrede. Det kontrollerer D0 nedenfor.

**Ingen agent har adgang til Replit eller databaserne.** Du udfører hvert trin selv. Ingen database-push og ingen publicering, før jeg har godkendt.

---

## Sandsynlig årsag

Replit sammenligner **development**-databasen med **production**. Der, hvor production har noget, som development mangler, foreslår Replit at slette det. Replits forslag er:
- at slette de fem nye tabeller fra B2;
- ifølge din beskrivelse ("blandt andet") sandsynligvis også de tre nye kolonner.

Det passer præcis med, at **development-databasen stadig har det gamle skema fra `72d8c66`**. B2 blev kun kørt i produktion, og development er aldrig blevet opdateret.

**Hvorfor viste C0.3 så det modsatte?** Den mest sandsynlige forklaring er, at C0.3 i praksis blev kørt mod **produktionsdatabasen** igen. Databaseværktøjet kan have stået på Production, eller den forkerte fane kan have været åben. Det er ikke bevist endnu. D1 viser det entydigt med en forespørgsel, der svarer forskelligt i de to databaser: Kun produktion har backup-skemaet `fci_backup_20261208`.

**Fingeraftryk at kende de to skemaer på:**

| Skema | tabeller \| kolonner \| kolonner_md5 \| indekser \| indekser_md5 \| constraints \| constraints_md5 |
|---|---|
| **Nyt (1bbaaff)** | `12 \| 83 \| da9bb1e70bc0cfb6f6178de6789b22d2 \| 28 \| 6844c4f50d8665ae7f10adaf5d18fa89 \| 21 \| 1252affed0ae99337dbb87cf66094208` |
| **Gammelt (72d8c66)** | `7 \| 45 \| 1677c17eddaffa1ba32affd823e2197b \| 17 \| 0c3b0f0e206e066ab8cc5c56d47559da \| 14 \| 915f161e6c1897433b030c97516cdd8b` |

Begge rækker er beregnet lokalt på PostgreSQL 16.

---

## D0 – Er produktionsdatabasen intakt? (læser kun; read-only slået TIL)

Brug Replit → databaseværktøjet → **Production Database**, med read-only slået til. Kør én forespørgsel ad gangen: tøm editoren, indsæt, Ctrl+A, Run.

**D0.1 Hvilken database er jeg i?**
```sql
SELECT current_database() AS db,
       current_user AS bruger,
       EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'fci_backup_20261208') AS har_backup,
       to_regclass('public.club_empire_shop_activation') IS NOT NULL AS har_0002;
```
Forventet: `neondb | <et brugernavn> | t | t`. Skriv brugernavnet ned. **STOP**, hvis `har_backup` eller `har_0002` er `f`.

**D0.2 Fingeraftryk.** Brug samme SQL som C0.2 i fil 45.
Forventet: rækken **Nyt (1bbaaff)** ovenfor, præcis. **STOP** ved afvigelse.

**D0.3 Intet tabt siden backuppen.** Brug samme SQL som 4.4 i fil 44.
Forventet: `0` på alle 7 linjer. Små tal ved `quotes`, `ad_nonces` eller `transactions` kan være almindelig trafik. Send mig dem alligevel.

**D0.4 Live-køb er stadig lukket:**
```sql
SELECT (SELECT count(*) FROM club_empire_shop_activation)    AS aktivering,
       (SELECT count(*) FROM club_empire_shop_webhook_health) AS webhook_health,
       (SELECT count(*) FROM club_empire_shop_wallets)        AS wallets;
```
Forventet: `0 | 0 | mindst 7`.

**D0.5 Serveren er uændret.** Åbn `https://club-empire.replit.app/api/shop/status` i browseren.
Forventet: præcis det gamle svar fra C0.1. Feltet `productionPurchasesBlockedReason` må **ikke** være der, fordi det ville betyde, at den nye kode kører. **STOP**, hvis det er der.

---

## D1 – Hvad er development-databasen? (læser kun)

**D1.1 I databaseværktøjet**, med fanen eller vælgeren sat til **Development**: Kør D0.1. Tjek først øverst i værktøjet, at der står Development.
Forventet: `har_backup = f`. Brugernavnet er normalt et andet end i D0.1.
- **Viser den `t`**, er du stadig i produktion. Så er forklaringen på C0.3 fundet. Prøv at skifte til Development, og kør igen.

**D1.2 I Shell (produktions-Repl'en).** Shell bruger ifølge Replit development-databasen. Kør:
```bash
psql "$DATABASE_URL" -Atc "SELECT current_database(), current_user, EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'fci_backup_20261208') AS har_backup, to_regclass('public.club_empire_shop_activation') IS NOT NULL AS har_0002"
```
Forventet: `neondb|<bruger>|f|f`.
- `har_backup = f` betyder, at det er development.
- `har_0002 = f` bekræfter årsagen: development mangler B2.

**STOP**, hvis `har_backup` er `t`. Så peger Shell på produktion, og D2 må ikke køres.

**D1.3 Fingeraftryk af development fra Shell.** Indsæt hele blokken på én gang. Den skriver først SQL'en til en midlertidig fil, kører den og sletter filen igen:
```bash
cat > /tmp/fci-fingeraftryk.sql <<'EOF'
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
EOF
psql "$DATABASE_URL" -At -f /tmp/fci-fingeraftryk.sql
rm /tmp/fci-fingeraftryk.sql
```
Forventet, hvis årsagen er den sandsynlige: rækken **Gammelt (72d8c66)**. Et andet resultat er ikke farligt, men så STOP og send mig det.

**STOP – send mig D0.1–D0.5 og D1.1–D1.3.** Vis gerne brugernavnene, men aldrig `DATABASE_URL` eller adgangskoder. Ud fra resultaterne bekræfter jeg årsagen og godkender D2.

---

**Resultat af D0/D1 (ejeren, 9.12.2026):**
- **Produktion er intakt:** `har_backup` og `har_0002` er sande, fingeraftrykket er Nyt (1bbaaff), 4.4 gav 7 × 0, aktivering og webhook_health er tomme, der er 7 wallets, og serveren svarer stadig med det gamle status-svar.
- **Development** er `heliumdb` med brugeren `postgres`. Både i værktøjet og i Shell er `har_backup = f` og `har_0002 = f`. Fingeraftrykket har 7 tabeller, 45 kolonner, 17 indekser og 14 constraints, svarende til antallene i Gammelt (72d8c66).
- **Årsagen er bekræftet:** Development mangler B2, så Replit vil slette B2-objekterne i produktion. C0.3 blev altså ikke kørt mod development.
- **Godkendelse:** D2 er godkendt af koordinatoren 9.12.2026, med værnet strammet til `heliumdb`.

## D2 – Bring development op på `1bbaaff` (kun efter mit OK)

Development-databasen får **de samme to migrationer**, som produktionen fik i B2. Det sker med de originale filer fra `1bbaaff`, som allerede ligger i din checkout. Filerne køres med `psql` i Shell. `psql` kan i modsætning til Replits SQL-konsol køre `BEGIN … COMMIT` og `DO $$`, så hver fil kører som én samlet transaktion.

Vi bruger **ikke** `pnpm --filter db push`. Begge veje giver lokalt det samme skema, men filerne er de præcis samme SQL, som du allerede har verificeret i produktion.

**Indbygget værn** (strammet 9.12.2026 efter D1): Hver kommando kører kun, hvis databasen hedder **`heliumdb`** (development, verificeret i D1) **og** ikke har backup-skemaet. Produktion hedder `neondb` og har backup-skemaet. I alle andre tilfælde, også uden forbindelse, afviser kommandoen og skriver `AFVIST`.

Development-databasen indeholder kun testdata. Migrationerne tilføjer og udfylder kun tomme felter.

**D2.0 Gå til repoets rod:**
```bash
cd "$(git rev-parse --show-toplevel)" && git log -1 --oneline && ls lib/db/migrations/
```
Forventet:
- `git log` viser `1bbaaff`;
- mappen indeholder bl.a. `0001_shop_refund_adjustments.up.sql` og `0002_wallet_environment_ownership_activation.up.sql`.

**D2.1 Migration 0001 i development:**
```bash
if [ "$(psql "$DATABASE_URL" -Atc "SELECT current_database() || ':' || EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'fci_backup_20261208')" 2>/dev/null)" = "heliumdb:false" ]; then psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f lib/db/migrations/0001_shop_refund_adjustments.up.sql; else echo "AFVIST: ikke heliumdb uden backup-skema (produktion eller ingen forbindelse)"; fi
```
Forventet output: `BEGIN`, `CREATE TABLE`, `DO`, `CREATE INDEX`, `CREATE INDEX`, `COMMIT`.
**STOP** ved `AFVIST` eller `ERROR`. Ved en fejl er hele filen rullet tilbage.

**D2.2 Migration 0002 i development:**
```bash
if [ "$(psql "$DATABASE_URL" -Atc "SELECT current_database() || ':' || EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'fci_backup_20261208')" 2>/dev/null)" = "heliumdb:false" ]; then psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f lib/db/migrations/0002_wallet_environment_ownership_activation.up.sql; else echo "AFVIST: ikke heliumdb uden backup-skema (produktion eller ingen forbindelse)"; fi
```
Forventet output: `BEGIN`, en række `ALTER TABLE`, `CREATE INDEX`, `CREATE TABLE` og `DO`, derefter `UPDATE <tal>`, `UPDATE <tal>`, `INSERT 0 <tal>` og til sidst `COMMIT`. Tallene afhænger af testdataene.
**STOP** ved `AFVIST` eller `ERROR`.

**D2.3 Kontrol fra Shell:** Kør D1.3 igen. Forventet: rækken **Nyt (1bbaaff)**, præcis.

**D2.4 Kontrol i databaseværktøjet (Development):** Kør C0.2's SQL. Forventet: den samme række **Nyt (1bbaaff)**.

**D2.5 Produktion er stadig urørt:** Kør D0.1 og D0.2 igen i Production. Forventet: det samme som i D0.

**STOP – send mig D2.0–D2.5.** Derefter godkender jeg, at du gentager C1.4.

---

**Resultat af D2 (ejeren, 9.12.2026):**
- **D2.0:** `1bbaaff` på `release-2.0.0`.
- **D2.1 og D2.2:** 0001 og 0002 endte begge med COMMIT. 0002 gav `UPDATE 0`, `UPDATE 0` og `INSERT 0 0`, fordi development ikke har events at udfylde.
- **D2.3 og D2.4:** Development har fingeraftrykket Nyt (1bbaaff), både i Shell og i værktøjet.
- **D2.5:** Production er uændret: `neondb`, `har_backup t`, `har_0002 t` og fingeraftrykket Nyt (1bbaaff). Enable Editing er slået fra.

**D3 er godkendt af koordinatoren 9.12.2026.**

## D3 – Gentag C1.4 (kun efter mit OK)

Tryk Publishing → **Republish**.

**Forventet:** Replit viser **ingen** "Development database changes detected" og ingen "Generated migrations".

**Står der stadig SQL, uanset hvad:** Cancel, tag et skærmbillede af hele SQL'en, og STOP.

Hvis der ikke står SQL: fortsæt med C1.5–C1.9 i fil 45, og send mig resultaterne.

---

## Hvad er testet lokalt (9.12.2026)

- En database med skemaet fra `72d8c66` giver fingeraftrykket **Gammelt (72d8c66)**.
- Efter de originale `1bbaaff`-filer 0001 og 0002 med `psql -v ON_ERROR_STOP=1 -f` giver den præcis **Nyt (1bbaaff)**. Det er det samme som produktionen efter B2.
- Værnet i D2.1/D2.2:
  - afviser en database med backup-skemaet;
  - afviser, når der ingen forbindelse er;
  - kører på en database uden backup-skemaet.
- Fingeraftryks-blokken i D1.3 virker med `psql` i en shell.

**Ikke testet:** Replits egen sammenligning og om Replit derefter viser "ingen ændringer". Det afgøres i D3, hvor reglen om Cancel og STOP stadig gælder.

---

## Log

| Trin | Tidspunkt | Resultat | OK |
|---|---|---|---|
| D0.1 Production: har_backup t, har_0002 t | | | ☐ |
| D0.2 Production = Nyt (1bbaaff) | | | ☐ |
| D0.3 4.4 alle 0 | | | ☐ |
| D0.4 aktivering 0 | | | ☐ |
| D0.5 status uden `productionPurchasesBlockedReason` | | | ☐ |
| D1.1 Development i værktøjet: har_backup f | | | ☐ |
| D1.2 Shell: har_backup f, har_0002 f | | | ☐ |
| D1.3 Shell = Gammelt (72d8c66) | | | ☐ |
| D2.1–D2.2 0001/0002 i development, COMMIT | | | ☐ |
| D2.3–D2.4 development = Nyt (1bbaaff) | | | ☐ |
| D2.5 production uændret | | | ☐ |
| D3 Republish uden SQL | | | ☐ |
