# 17 – Staging-server på Replit: opsætning, pris og en vigtig kreditrisiko

**Til:** ejeren. **Dato:** 2026-12-03. **Branch:** `claude/release-candidate-1.2.0`.
**Status:** forslag. **Intet er oprettet.** Ingen Repl, ingen deployment, ingen database, ingen secrets. Ingen produktionsændring.
**Kilder:** docs.replit.com og replit.com kunne **ikke** åbnes direkte fra dette miljø (blokeret). Replit-oplysninger nedenfor er læst via **websøgning** i Replits egne docs. De er markeret "(via søgning)" og bør tjekkes på siden, før du betaler noget. Dine egne tal fra 2026-12-03 er markeret "(dit tal)".

---

## 1. Først: kreditterne er brugt op, og automatisk optankning er slået fra

**Det er vigtigere end staging.** Det kan ramme **produktionsserveren** `club-empire.replit.app`, som alle spillere bruger i dag.

**Hvad Replit skriver (via søgning):**
- *Managing your spend* ([docs.replit.com/billing/managing-spend](https://docs.replit.com/billing/managing-spend)): Når en konto rammer sin forbrugsgrænse, blokerer Replit de forbrugsbaserede tjenester til næste periode, eller til grænsen hæves. For konti, der ikke er Enterprise, **suspenderes tjenesterne** (dvs. publicerede apps). De kører igen, når budgettet hæves, eller ny periode starter. Er en app stoppet, skal den måske genstartes, når budgettet er hævet.
- *Changelog 23. oktober 2026* ([docs.replit.com/updates/2026/10/23/changelog](https://docs.replit.com/updates/2026/10/23/changelog)): Visse kunder med optankning kan holde publicerede apps kørende ved **0 kreditter op til en overforbrugsgrænse**. Der kommer advarselsmails før suspension, og nye kreditter betaler først overforbruget.
- Betalingsfejl kan også føre til, at publicerede apps suspenderes ([docs.replit.com/billing/about-usage-based-billing](https://docs.replit.com/billing/about-usage-based-billing), via søgning).
- Core indeholder $20 kreditter pr. måned, som ikke overføres ([docs.replit.com/billing/plans/replit-core](https://docs.replit.com/billing/plans/replit-core), via søgning).

**Hvad vi ikke ved:** præcis hvad der gælder for din konto (er der en grænse, hører du til "eligible top-up customers", er produktionsappen allerede i overforbrug). Kilderne hænger ikke helt sammen, og jeg har ikke kunnet læse siderne direkte. **Bemærk også:** dit forbrug er $10,69, men Core har $20 kreditter. At de alligevel er brugt op, tyder på andet forbrug (fx Replit Agent). Tjek det.

**Hvad det betyder for spillet, hvis produktionsserveren stopper:**
- Selve spillet kan spilles offline (04 B11), og saves ligger på telefonen.
- Men butikken, kreditering af køb, sponsorbonus og "Remove Ads"-tjek går gennem serveren. De vil fejle, så længe den er nede.
- Under Apples review af 1.2.0 **skal** produktionsserveren være oppe.

**Det, du bør gøre nu (før staging, før build):**
1. Replit → **Settings → Billing / Usage**: notér "remaining credits", om der står en **usage limit / budget**, og om der står noget om overforbrug eller suspension.
2. Åbn `https://club-empire.replit.app/api/healthz` i en browser. Svarer den? (Kun at læse. Ingen ændring.)
3. Beslut én af:
   - **(anbefalet)** Køb én **engangs-optankning** (fx $10), og sæt en **usage alert** (fx ved $5 over). Optankede kreditter udløber efter 6 måneder (via søgning).
   - Slå **auto top-up** til med en lav månedlig grænse.
   - Gør ingenting og acceptér risikoen for, at produktionen kan blive suspenderet. Så må staging **ikke** oprettes, fordi den bruger af samme pulje.
4. Skriv beslutningen i 04 (Gate 1, punkt 1.13).

## 2. Anbefalet staging-opsætning

| Valg | Anbefaling | Hvorfor |
|---|---|---|
| Hvilket Repl | **Et nyt, separat Repl**: "Import from GitHub" → `sommerdk5/football-club-inc`, navn `fci-staging`, RC-branchen tjekket ud (10 §2.1, §3.3) | Intet følger med fra produktionen (ingen secrets, ingen DB). En "anden deployment" i produktions-Repl'et ville dele kode, secrets og DB med produktionen. Om Replit overhovedet tillader det, har jeg ikke kunnet verificere. Fork/Remix kan kopiere ting med (10 §2.1) |
| Deployment-type | **Autoscale** (samme som produktionen: `.replit` → `deploymentTarget = "autoscale"`) | "Autoscale apps pay only while requests are being served and scale to zero when idle" ([docs.replit.com/billing/deployment-pricing](https://docs.replit.com/billing/deployment-pricing), via søgning). Du tester kun nogle timer om dagen |
| Maskinstørrelse | **Den mindste**, Replit tilbyder | Staging har én bruger (dig). Det koster mest pr. sekund, maskinen kører |
| Max machines | **1** | "Max machines caps your maximum cost" (samme kilde, via søgning) |
| Reserved VM | **Nej** | Kører hele døgnet og koster derfor mere. Ikke nødvendigt til test |
| Database | **Staging-Repl'ets egen** PostgreSQL. Opret tabellerne efter 11 §8 (`pnpm --filter db push`). Tjek, at værten ≠ produktionens (10 §3.2) | Build A må aldrig skrive i produktions-DB'en (04 B1) |
| Replit Agent | **Ikke** i staging-Repl'et | Agenten committer selv og kan publicere (10 §2.1) |
| Når testen er færdig | **Unpublish/shut down** deploymentet og slet staging-DB'en (efter Gate 2) | Så stopper udgiften. Build A's shop holder op med at virke bagefter, og det er i orden |

### 2.1 Secrets i staging-Repl'et (navne, **ingen** produktionsværdier) – fra 13 §2.2

| Navn | Værdi i staging |
|---|---|
| `DATABASE_URL` | Sat af Replit til staging-Repl'ets **egen** DB. Værten må ikke være produktionens |
| `REVENUECAT_WEBHOOK_SECRET` | **Ny** værdi (`openssl rand -hex 32`), kun her og i RevenueCats sandbox-webhook |
| `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` | **Unset** (eller en unik dummy, der er forskellig fra ovenstående) |
| `ENABLE_APPLE_PRODUCTION_PURCHASES` | **Unset** (kun `true` kortvarigt i gate-testen, 02 §8.6) |
| `SANDBOX_TEST_ECONOMY` | **Unset** (`off` stopper alle sandbox-køb) |
| `NODE_ENV` / `PORT` | `production` / `8080` (står allerede i `artifact.toml`, sæt ikke selv) |
| `LOG_LEVEL` | `info` |
| `RATE_LIMIT_CLIENT_KEY`, `SHOP_RATE_LIMIT_*` | Unset (standard) |
| `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` | Behøves **ikke** i staging-Repl'et, når build A bygges med EAS-profilen `staging-a` (flaget står i profilen, 15 §1) |

Kopiér **aldrig** produktionens `DATABASE_URL`, `REVENUECAT_WEBHOOK_SECRET` eller `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` (13 §2.3).

**RevenueCat:** sandbox-webhooken peger i dag et andet sted hen. At pege den mod staging (`https://<staging>/api/shop/webhook/revenuecat`) og slå *Transfer* til kræver din godkendelse (03 §3, 04 §4 punkt 10). Rør ikke Production-webhooken.

## 3. Prisoverslag

**Priser (via søgning, Replits "Cloud Aug 2026 Pricing Updates" og "Publishing costs"; [docs.replit.com/billing/aug-cloud-billing-updates](https://docs.replit.com/billing/aug-cloud-billing-updates), [docs.replit.com/billing/deployment-pricing](https://docs.replit.com/billing/deployment-pricing), [docs.replit.com/features/data-and-storage/data-recovery](https://docs.replit.com/features/data-and-storage/data-recovery)):**

| Post | Pris |
|---|---|
| Autoscale grundpris | **$0,066/dag (dit tal)** ≈ $2/md. (Replits sider siger $2/md. eller $1/md.; jeg regner med dit tal) |
| Autoscale compute | $0,60 pr. 1 mio. compute units. 1 CPU-sekund = 18 units, 1 RAM-sekund = 2 units |
| Autoscale requests | $0,40 pr. 1 mio. (ubetydeligt for én tester) |
| PostgreSQL compute | **$0,16 pr. time, databasen er aktiv** |
| PostgreSQL lager | $0,35 pr. GiB pr. måned (mindst 33 MB pr. database) |

**Antagelser (ikke verificeret):** mindste maskine ≈ 0,5 vCPU / 1 GiB RAM (= 11 units pr. sekund, den kører), og databasen "sover", når der ikke kommer forespørgsler, ligesom serveren. Begge dele står ikke i de kilder, jeg kunne læse. Tjek maskinstørrelserne, når du opretter deploymentet.

| Scenarie (aktiv tid pr. dag) | Pr. dag | **2 uger** | **4 uger** |
|---|---|---|---|
| Lavt: 1 time | $0,066 + $0,02 + $0,16 ≈ **$0,25** | ≈ **$3,5** | ≈ **$7** |
| Mellem: 3 timer | $0,066 + $0,07 + $0,48 ≈ **$0,62** | ≈ **$9** | ≈ **$17** |
| Højt: 8 timer | $0,066 + $0,19 + $1,28 ≈ **$1,54** | ≈ **$22** | ≈ **$43** |
| **Værst:** databasen sover aldrig | $0,066 + … + $3,84 ≈ **$4** | ≈ **$55** | ≈ **$110** |

(Lager: under $0,05 i alt for testdata.)

**Sammenligning:** Produktionen har kun brugt ca. $0,40 i denne periode (dit tal). Det tyder på, at staging med én tester ligger i det **lave** scenarie: realistisk **$3–10 for 2–4 uger**. Det store spørgsmål er databasen. Hvis den aldrig går i dvale, bliver den den største post. Om dine $0,40 for produktionen indeholder databasen, kan du se på Usage-siden.

**Sikring mod overraskelser:**
1. Sæt en **usage alert** i Billing, før staging oprettes.
2. Kig på **Usage** for `fci-staging` efter 2–3 dage. Ligger det over ~$1/dag, så stop deploymentet og skriv til os.
3. Luk deploymentet ned, og slet staging-DB'en, når Gate 2 er afgjort.

## 4. Rækkefølge

1. §1: afklar kreditter og optankning. Produktionen svarer på `/api/healthz`.
2. Godkend §2 (opsætning) og §3 (budget, fx "maks $15 for 4 uger").
3. Opret `fci-staging` efter 10 §2.1 og §3, DB efter 11 §8, secrets efter §2.1 ovenfor.
4. Publish staging. Tjek `curl https://<staging>/api/healthz` og `/api/shop/status` (15 §2 punkt 2).
5. Send os staging-domænet. Vi sætter det i `eas.json` (15 §2 punkt 3).
6. Forbind Expo efter 16 §4.

## 5. Verificeret eller antaget?

| Påstand | Status |
|---|---|
| Produktionen kører som Autoscale | **Verificeret** i `.replit` |
| Serverens eneste baggrundsjob er en oprydning hver time, mens instansen kører (`artifacts/api-server/src/index.ts`). Det er ingen udefrakommende forespørgsel, så det bør ikke holde Autoscale vågen | Koden: **verificeret**. Virkningen på Autoscale: **antaget** |
| Suspension ved forbrugsgrænse, overforbrug ved 0 kreditter for nogle kunder | Replits docs, **kun via søgning**. Hvad der gælder for **din** konto: **ukendt** |
| Priserne i §3 | Replits docs, **kun via søgning**. Grundpris = **dit tal** |
| Maskinstørrelse, at databasen går i dvale, om ét Repl kan have to deployments | **Antaget / ukendt** |
