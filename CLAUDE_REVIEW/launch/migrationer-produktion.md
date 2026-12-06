# Migrationer 0001 og 0002 i produktion – er de kørt? (UDKAST)

**Til:** ejeren. **Dato:** 6.12.2026. Svar på spørgsmål 4 i `indsendelse.md` §5 (trin P-2).
**Metode:** kun læsning i repoet (migrationsfiler, drizzle-konfiguration, `.replit`, `scripts/post-merge.sh`, CLAUDE_REVIEW-dokumenter og git-historik). **Ingen** forbindelse til produktion, staging eller nogen database hos Replit. Ingen migrate- eller push-kommando er kørt. Den kontrol-SELECT, der står i §3, er kun afprøvet mod en tom, midlertidig database på agentens egen maskine (slettet bagefter).

## 1. Kort svar

**Repoet kan ikke afgøre det med sikkerhed. Alt i repoet peger på, at 0001 og 0002 *ikke* er kørt i produktion.** Kør kontrollen i §3 (den læser kun), før du går videre med P-2/P-3.

**2.0.0-lanceringen afhænger af dem.** Den nye server (sikkerhedsfixet `e8ef33d`, som P-3 deployer) bruger tabellerne og kolonnerne fra 0001 og 0002. Uden dem virker Shop ikke, App Review kan ikke købe, og live-køb kan ikke aktiveres (§4).

## 2. Hvad repoet viser

| # | Fund | Hvad det betyder |
|---|---|---|
| 1 | `lib/db/migrations/` har kun fire håndskrevne SQL-filer: `0001_shop_refund_adjustments.{up,down}.sql` og `0002_wallet_environment_ownership_activation.{up,down}.sql`. Der er **ingen** drizzle-journal (`meta/_journal.json`) og ingen `migrations`-mappe fra drizzle-kit | Migrationerne er **ikke** drizzle-migrationer. De køres med `psql -f` (runbook `payments-migration-runbook.md`, R-11 §5) |
| 2 | `lib/db/package.json` har kun `drizzle-kit push`. `drizzle.config.ts` har intet `out`/`migrations` | `push` sammenligner skemaet direkte med databasen og **skriver intet i en migrationstabel**. Tabellen `drizzle.__drizzle_migrations` bliver derfor aldrig lavet. **En SELECT på "drizzle-migrationstabellen" kan ikke svare på spørgsmålet.** §3 tjekker i stedet, om selve tabellerne og kolonnerne findes |
| 3 | `scripts/post-merge.sh` kører `pnpm --filter db push` efter en merge i Replit-workspacet | Det rammer den database, workspacet peger på (udvikling, `heliumdb` ifølge `docs/production-payments-readiness.md`), ikke nødvendigvis produktion |
| 4 | `docs/production-payments-readiness.md` (main): "Production schema changes are not applied until the normal server publish process" | Produktionsskemaet ændres, når der **publiceres** fra Replit |
| 5 | Den seneste publicering, git kender, er `72d8c66` "Published your App", **2.12.2026 22:21 UTC**. R-REL (`06-release-candidate-plan.md`) kalder den "PROD_SHA, sandsynligvis" | 0001 og 0002 blev skrevet **3.12.2026** (`ac88383`, `ed01e13`, `3b36889`), altså **efter** den publicering |
| 6 | Filerne findes **ikke** på `origin/main`. De findes kun på `claude/*`-grene (bl.a. `batch2-candidate`, `next-integration`, `payments-production-integrity`) | Det, der er publiceret fra main, har ikke haft skemaet |
| 7 | Intet dokument og ingen commit siger, at 0001/0002 er kørt i produktion. BESLUTNINGSLOG 6.12.2026 pkt. 3: "undersøges read-only". Runbook §11 pkt. 5: "Still to confirm on the day" | Ingen registreret udførelse |
| 8 | Staging (`fci-staging`) har fået 0002-skemaet med push (`05-l1-iphone-tjekliste.md` 17.7, R-11 §8) | Gælder kun staging, ikke produktion |

**Hvorfor det alligevel ikke er sikkert:**
- Replit kan have publiceret senere uden at det er sendt til GitHub (git ser kun det, der er pushet).
- Har nogen publiceret fra et workspace, hvor udviklings-DB'en allerede havde det nye skema (push via post-merge), kan Replit have overført **strukturen** til produktion. Så findes tabellerne, men **backfillen** i 0002 (udfyldning af `environment` og `purchaser_key` for gamle rækker) mangler. Den laver push ikke (R-11, tabellen i §2: "0002-objekterne findes allerede").

**Fundet under undersøgelsen (ikke vist her):** `.replit` linje 25 indeholder en RevenueCat Test Store-nøgle i klartekst. Den er allerede kendt (RB §2 trin 5, P-3b). Værdien er ikke kopieret til noget dokument.

## 3. Kontrol, du selv kører i Replit (læser kun)

**Denne kontrol læser kun.** Den er én `SELECT`. Den opretter, ændrer og sletter intet, og den låser ingen tabeller for spillerne. Den slår kun op i databasens indholdsfortegnelse (om en tabel eller kolonne findes).

**Vigtigt: kør den mod produktionsdatabasen.** Shell-fanen i workspacet (`psql "$DATABASE_URL"`) peger normalt på **udviklings**-databasen og giver et forkert svar. Brug Replits database-værktøj og vælg **produktionsdatabasen** (den, som Deployments bruger), og åbn dens SQL-vindue. Menunavnene i Replit er ikke kontrolleret i denne session. Er du i tvivl om, hvilken database du står i, se feltet `database` i svaret og sammenlign med navnet under Deployments.

Kopiér præcis dette:

```sql
SELECT
  current_database() AS database,
  to_regclass('public.club_empire_shop_wallets') IS NOT NULL AS grund_wallets,
  to_regclass('public.club_empire_shop_webhook_events') IS NOT NULL AS grund_webhook_events,
  to_regclass('public.club_empire_shop_adjustments') IS NOT NULL AS m0001_adjustments,
  to_regclass('public.club_empire_shop_ad_free_owners') IS NOT NULL AS m0002_ad_free_owners,
  to_regclass('public.club_empire_shop_ownership_transfers') IS NOT NULL AS m0002_transfers,
  to_regclass('public.club_empire_shop_activation') IS NOT NULL AS m0002_activation,
  to_regclass('public.club_empire_shop_webhook_health') IS NOT NULL AS m0002_webhook_health,
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (table_name, column_name) IN (('club_empire_shop_wallets','environment'),
                                        ('club_empire_shop_webhook_events','purchaser_key'),
                                        ('club_empire_shop_ad_claims','purchaser_key'))) AS m0002_kolonner_af_3,
  to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS drizzle_journal_findes;
```

Svaret er én række. `t`/`true` = findes, `f`/`false` = findes ikke.

### Sådan læser du svaret

| Svar | Betydning | Næste skridt |
|---|---|---|
| `grund_wallets` eller `grund_webhook_events` = **f** | Du står i den forkerte database, eller produktionen er ikke på main-skemaet | **STOP.** Skriv til os med svaret. Kør intet |
| Alle `m0001_…` og `m0002_…` = **f**, og `m0002_kolonner_af_3` = **0** | **Ikke kørt** (det forventede) | Følg P-2: backup, så `0001.up.sql`, så `0002.up.sql` (RB §1, R-11 §1–§6). Kræver dit "ja" |
| `m0001_adjustments` = **t**, alle `m0002_…` = **f**, kolonner = **0** | Kun 0001 er kørt | Backup, derefter kun `0002.up.sql` |
| Alle = **t** og `m0002_kolonner_af_3` = **3** | Strukturen fra begge findes | Spring migreringen over, **men** kør R-11 §6.3-verifikationen. Kom strukturen fra en publicering (push), mangler backfillen: kør `0002.up.sql` alligevel. Den er idempotent og udfylder kun tomme felter (R-11 §2) |
| Blandet (nogle `t`, nogle `f`, eller kolonner = 1–2) | Halvt anvendt, uventet | **STOP.** Skriv til os med hele rækken. Kør intet |
| `drizzle_journal_findes` | Bruges ikke til konklusionen. `f` er normalt (push laver ingen journal). `t` betyder bare, at nogen engang har kørt `drizzle-kit migrate` | – |

**Alternativ uden database (kun efter P-3):** når den nye server er deployet, viser `https://club-empire.replit.app/api/shop/status` feltet `schemaReady`. `true` = alle 0001/0002-objekter findes. Den gamle server (`72d8c66`) tjekker **ikke** 0001/0002, så før P-3 siger `schemaReady` intet om spørgsmålet.

## 4. Hvis de ikke er kørt: hvad går i stykker, og hvornår?

| Tidspunkt | Hvad sker der |
|---|---|
| **I dag** (gammel server `72d8c66`, intet 2.0.0 ude) | Intet. Den gamle server bruger ikke de nye tabeller |
| **Når den nye server deployes (P-3)** uden migrationerne | `/api/shop/status` svarer `schemaReady:false` og HTTP 503. Appen slår så køb fra (`CashShop.tsx`: køb kræver `schemaReady`). Nye shop-sessioner fejler sandsynligvis også, fordi serveren skriver i kolonnen `wallets.environment`, som ikke findes. Sponsorbonus (`ad_claims.purchaser_key`) og Remove Ads-ejerskab (`ad_free_owners`) fejler på samme måde |
| **App Review (7.–8. dec.)** | Revieweren kan ikke købe i sandbox. Det er en sandsynlig afvisning (IAP'er, der ikke virker) |
| **Aktivering af live-køb (L-1)** | `shop:activation activate` kan ikke skrive i `club_empire_shop_activation`, og webhook-testen kan ikke gemmes i `club_empire_shop_webhook_health`. Lås 3 og 4 forbliver lukket, så live-køb kan ikke tændes |
| **Spillet i øvrigt** | Selve spillet (saves på telefonen, kampe, annoncer) er ikke afhængigt af databasen og virker |

**Afhænger 2.0.0 af dem? Ja.** Planen for 2.0.0 (RB §1–§2, §9; `indsendelse.md` P-2 → P-3 → P-4 → L-1) forudsætter den nye server, og den nye server forudsætter 0001 og 0002. Rækkefølgen er derfor: **backup → 0001 → 0002 → verificér → deploy server**. Begge migrationer er additive og idempotente, og den gamle server ignorerer de nye kolonner (R-11). De kan altså køres før deployet uden at forstyrre den nuværende produktion.

## 5. Det, der ikke kunne verificeres

- Hvad produktionsdatabasen faktisk indeholder (ingen adgang, med vilje).
- Om Replit har publiceret efter `72d8c66` uden at det er sendt til GitHub.
- De præcise menunavne i Replits database-værktøj.
