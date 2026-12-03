# 17 – Staging-server på Replit: opsætning, pris og budgetkontrol

> **Vigtigt (ejer 2026-12-04): Replits "Pause" stopper IKKE faktureringen.** Budgetstop og nedlukning sker altid med **Unpublish** af fci-staging (Publishing → Unpublish), aldrig med Pause. Hvor der i dette dokument står "Shut down", betyder det Unpublish.
> **RevenueCat (ejer 2026-12-04):** separat webhook "Club Empire STAGING sandbox" → `https://fci-staging.replit.app/api/shop/webhook/revenuecat`, Sandbox only, iOS-app, 5 events inkl. Transfer; testevent lykkedes. De to eksisterende webhooks uændrede. Ved nedlukning: slet eller deaktivér kun STAGING-webhooken (ejergodkendelse).


> **Status 2026-12-03 (staging publiceret, ejer):** `fci-staging.replit.app` publiceret 3. dec. 2026 fra RC-branchen (a6662a4). Autoscale 1 vCPU / 0,5 GiB, max 1 maskine; panelet viser $0.00/time (muligvis afrundet). Egen database (værtsnavn forskelligt fra produktionen, kontrolleret af ejer). `/api/healthz` = `{"status":"ok"}`; `/api/shop/status`: `sandboxOnly:true`, `schemaReady:true`, `webhookConfigured:true`, `appleProductionPurchasesEnabled:false`, `productionPurchasesBlockedReason:"flag_off"`, `sandboxTestEconomy:true`, `walletEnvironmentIsolation:true`, `ready:true`. Ingen forbrugsadvarsel fundet i Replit → dagligt tjek (§6.4) er eneste budgetkontrol; stop ved $1,50/dag eller $9 i alt; **senest nedlukning 31. dec. 2026** (dag 28). Betalingskort gyldigt, auto-reload fra. `eas.json` `staging-a` peger nu på `fci-staging.replit.app`.


**Til:** ejeren. **Dato:** 2026-12-03 (2. udgave). **Branch:** `claude/release-candidate-1.2.0`.
**Status:** plan. **Intet er oprettet.** Ingen Repl, ingen deployment, ingen database, ingen secrets, ingen ændring af grænser i Replit. Ingen produktionsændring.

**Kilder:** Replits egne docs, **læst direkte** 2026-12-03 (markdown-udgaven af siderne, fx `https://docs.replit.com/billing/managing-spend.md`). Mærkning i teksten:
- **(docs)** = står i Replits docs. Siden er nævnt.
- **(dit tal)** = dine egne tal fra 2026-12-03.
- **(antaget)** = ikke verificeret. Tjek det, før du stoler på det.

replit.com/pricing kunne ikke åbnes herfra. Priserne er derfor taget fra docs-siderne, ikke fra prissiden.

---

## 0. Kort svar

**Kan $15-budgettet sikres aktivt, uden risiko for produktionen? Nej, ikke som en hård, automatisk grænse.**

- Replit Core har kun **én** hård grænse, og den gælder **hele kontoen**. Når den nås, **suspenderer Replit tjenesterne**, dvs. også produktionsserveren `club-empire.replit.app` (docs: *Managing your spend*). Der findes ingen grænse pr. projekt på Core. Grænser pr. bruger/gruppe findes kun på Enterprise (samme side).
- Uden den grænse er der ingen automatisk stopklods. Så er budgettet kun sikret, hvis nogen tjekker forbruget og lukker staging ned i tide.

Du skrev: *"Hvis budgettet ikke kan sikres, stop og kontakt mig."* **Derfor: stop.** Intet oprettes. Du skal vælge mellem A, B og C i §5. Min anbefaling er **A**: billigste opsætning, alarm, dagligt tjek med en fast stopregel. Med det tjek er det værste tilfælde ca. **$14**, og forventet pris er **$3–9**. Men det er et løfte, du holder ved at tjekke. Det er ikke en automatisk garanti.

---

## 1. Sådan regner Replit (verificeret)

| Regel | Kilde |
|---|---|
| Core giver **$20 kreditter pr. måned**. De nulstilles ved starten af hver **faktureringsperiode** og overføres ikke | (docs) *help/pricing-and-plans*, *billing/plans/replit-core* |
| Samme kreditter dækker **alt**: Replit AI/Agent, publicerede apps, databaser, lager, netværk | (docs) *billing/ai-billing*, *billing/plans/replit-core* |
| Forbrug **ud over** kreditterne opkræves på dit **kort**, når det når en "billing threshold", ikke først ved månedens udgang | (docs) *help/billing-and-refunds* ("Why was I charged before my monthly billing cycle ended?") |
| Core beskrives som "pay-as-you-go billing" for at undgå afbrydelser | (docs) *billing/plans/replit-core* |
| Auto top-up (auto-reload) køber nye kreditter automatisk. Det er **ikke** det samme som at stoppe forbrug | (docs) *managing-spend* |
| **Usage limit:** "Usage limits control spending beyond your monthly credits. When you reach your limit, Replit blocks usage-based services until the next billing cycle or until you increase the limit." Sættes under **Settings → Usage → Account usage → Manage limits** | (docs) *managing-spend* |
| **Service shutdown limit:** "For accounts other than sales-led Enterprise, Replit suspends services when you reach this limit." | (docs) *managing-spend* |
| Efter en blokering/suspension starter deployments **ikke** selv igen. Man skal trykke **Publish** igen | (docs) *help/billing-and-refunds* ("I paid my invoice but my account is still suspended") |
| Usage alerts / advarselsgrænse findes (mail og push ved "usage warning threshold") | (docs) *billing/ai-billing*, changelog 2025 "Push notifications for usage alerts". **Præcis hvor i menuen: (antaget)** |
| Forbrug vises på Usage-siden "near real time", men kan være **op til 30 min** forsinket | (docs) *managing-spend*, *billing/ai-billing* |
| Nyt 23.10.2026: "Eligible top-up customers can keep published apps running at zero credits, up to an overage limit … warning emails arrive before suspension." | (docs) *updates/2026/10/23/changelog*. **Hvem der er "eligible", og om det gælder dig: ukendt** |

**Hvad det betyder for dig:**
1. "Kreditter brugt op + auto top-up slået fra" betyder efter docs **ikke**, at forbruget stopper. Forbruget fortsætter og opkræves på kortet. Det passer med, at produktionen stadig kører (healthz OK).
2. Undtagelse: hvis din konto allerede har en **usage limit**, eller hører under 23.10-reglen om "overage limit", kan produktionen blive stoppet, når den grænse nås. Det skal du tjekke (§2).
3. Alle projekter deler samme pulje. Staging-forbrug tæller med i samme regnestykke som produktionen og Agent.

## 2. De mærkelige tal: $10,69 brugt, men $20 kreditter "brugt op"

Docs giver ikke ét entydigt svar. Mulige forklaringer **(antaget)**, den mest sandsynlige først:

| # | Forklaring | Sådan ser du det |
|---|---|---|
| a | **$10,69 er "extra usage"**, dvs. forbrug **ud over** de $20. Så er det samlede forbrug ca. $30,69. Usage-siden viser både "remaining credits" og "extra usage" (docs: billedtekst på *managing-spend*) | Usage → **Account usage**: står der "Extra usage $10,69"? |
| b | Tallet er **filtreret** (dato, projekt eller ressource), så Agent/AI-forbrug ikke er med | Fjern alle filtre. Filtrér på **resource**: Agent vs. Autoscale vs. PostgreSQL |
| c | **Perioden passer ikke** med faktureringsperioden. Kreditterne følger din abonnementsdato, ikke kalendermåneden | Notér periodens start- og slutdato på Usage-siden |
| d | Football Club's **$0,40 ≈ 6 dage × $0,066**. Det tyder på, at din periode startede for ca. 6 dage siden (omkring 27.11.). Er det rigtigt, er $20 brugt på ca. 6 dage, og så er det nok Agent | Startdato for perioden + forbrug pr. ressource |

**Tjek (kun læse, intet ændres):**
1. Settings → **Usage** → Account usage: notér *remaining credits*, *extra usage*, periodens **start- og slutdato**.
2. Samme sted, **Manage limits**: notér om der står en usage limit / shutdown limit og beløbet. **Ændr intet.**
3. **See previous invoices**: er der allerede trukket overforbrug på kortet i denne periode?
4. Filtrér på ressource: hvor meget er Agent/AI, Autoscale, PostgreSQL Compute og PostgreSQL Storage?
5. Settings → **Billing**: er der et gyldigt kort? (Fejlende betalinger kan suspendere publicerede apps; docs *about-usage-based-billing*.)

Send mig svarene. De afgør, om valg A eller B i §5 er sikkert for produktionen.

## 3. Priser (verificeret i docs, 2026-12-03)

| Post | Pris | Kilde |
|---|---|---|
| Autoscale grundpris | **$2/md.** ifølge *Publishing costs*; **$1/md.** ifølge prisændrings-tabellen fra august. **Dit tal $0,066/dag ≈ $2/md.** Jeg regner med dit tal | (docs) *deployment-pricing*, *aug-cloud-billing-updates* |
| Autoscale compute | **$0,60 pr. 1 mio. compute units**. 1 CPU-sekund = 18 units, 1 GiB RAM-sekund = 2 units | (docs) *deployment-pricing*, *about-usage-based-billing* |
| Autoscale requests | **$0,40 pr. 1 mio.** | (docs) *deployment-pricing* |
| Autoscale i dvale | Serveren går i dvale efter **15 min** uden forespørgsler og koster så ikke compute. "Max machines … caps your maximum cost" | (docs) *deployment-pricing*, *machine-configuration* |
| Udgående data | 100 GiB inkluderet på Core, derefter $0,05/GiB | (docs) *about-usage-based-billing*, *deployment-pricing* |
| PostgreSQL compute | **$0,16 pr. time**, databasen er aktiv. Den går i dvale efter **5 min** uden forespørgsler, og så stopper compute-betalingen | (docs) *about-usage-based-billing*, *development-and-production* |
| PostgreSQL lager | **$0,35 pr. GiB pr. md.**, mindst 33 MB pr. database (≈ $0,01/md.) | (docs) *aug-cloud-billing-updates*, *about-usage-based-billing* |
| Udviklingsdatabase (i editoren) | **Gratis** | (docs) *about-usage-based-billing* |
| Reserved VM (alternativ) | 0,5 vCPU / 2 GiB: **$15/md.** (kører hele døgnet). Plus databasen oveni | (docs) *deployment-pricing* |
| Maskinstørrelser for Autoscale | Docs nævner ingen konkrete størrelser. Publishing-panelet viser "Per machine" (pris pr. time) og "At max traffic" | (docs) *machine-configuration*. Størrelse: **(antaget)** |

**Reserved VM** er ikke en løsning: $15/md. for serveren alene, plus databasen. Det sprænger budgettet og har ingen dvale.

### 3.1 Regnestykke for staging

Antagelse: maskine **1 vCPU / 2 GiB** (forsigtigt sat; mindre er billigere) **(antaget)**: 18 + 4 = 22 units/sek. ≈ **$0,048 pr. time**.

| Del | Pris |
|---|---|
| Fast: grundpris + lager | ≈ **$0,07/dag** → 28 dage ≈ **$2** |
| Pr. time appen er åben (server + database) | $0,048 + $0,16 ≈ **$0,21/time** |
| "Hale" efter hver session (server 15 min + DB 5 min) | ≈ **$0,03** pr. session |

Mens appen er åben, synkroniserer shoppen ca. hver 12. minut (04 N5). Det holder server og database vågne. Når appen lukkes eller går i baggrunden, falder begge i dvale efter 15 og 5 minutter **(antaget ud fra docs + koden)**. `/api/healthz` rører ikke databasen (verificeret i `artifacts/api-server/src/routes/health.ts`). Oprydningen hver time kører kun, mens serveren alligevel er vågen (`artifacts/api-server/src/index.ts`).

| Scenarie (4 uger = 28 dage) | Pris |
|---|---|
| **Lavt:** 10 testdage × 1 time | $2 + 10 × ($0,21 + $0,03) ≈ **$4,4** |
| **Mellem:** 20 testdage × 1,5 time | $2 + 20 × ($0,32 + $0,03) ≈ **$9** |
| **Budgetloftet:** $15 rækker til ca. **60 timer** med appen åben i alt over 4 uger | |
| **Løbsk, uden tjek:** noget holder server **og** database vågne døgnet rundt | $0,066 + 24 × $0,048 + 24 × $0,16 ≈ **$5/dag** → **$35 pr. uge**, **ca. $140 for 4 uger** |

Den store post er altid **databasen** ($3,84/dag, hvis den aldrig sover). Med max machines = 1 kan serveren højst koste ca. $1,15/dag.

## 4. Kan budgettet sikres? De muligheder, der findes

| | Mulighed | Stopper pengene hårdt? | Risiko for produktionen | Vurdering |
|---|---|---|---|---|
| a | **Replits usage limit / shutdown limit** | **Ja**, for hele kontoen | **Ja.** Når grænsen nås, blokeres/suspenderes **alle** publicerede apps, også `club-empire.replit.app`, til næste periode eller til grænsen hæves. Bagefter skal produktionen måske publiceres igen manuelt. Grænsen tæller også Agent-forbrug i andre projekter. Den gælder pr. faktureringsperiode, og 4 uger krydser et periodeskift | Opfylder **ikke** "ingen effekt på produktionen". Særligt farligt under Apples review af 1.2.0 |
| b | **Usage alert + dagligt tjek + fast stopregel** | Nej, det kræver dig | **Ingen.** Alerts stopper intet | Virker, hvis tjekket bliver gjort. Værst ca. **$14** med reglen i §6.4 |
| c | **Billigste opsætning** (Autoscale, mindste maskine, max machines 1, database i dvale) | Nej, men begrænser farten: højst ca. **$5/dag** | Ingen | Bruges **altid**, sammen med b |
| d | **Gratis hosting et andet sted** (en anden gratis server + gratis database) | Ofte ja (gratis plan uden kort) **(antaget)** | Ingen for Replit | Kræver **nye konti** og ny opsætning af servervariabler, database og webhook. Det er uden for denne godkendelse ("ingen nye tjenester"), og nyt rod lige før en release. **Ikke anbefalet** |
| – | Udviklings-URL'en (`*.replit.dev`) i stedet for en deployment | – | – | **Kan ikke bruges:** URL'en er privat (kræver login), kører kun mens editoren er åben og kan skifte (docs: *Development URLs*). En iPhone-build skal have en fast adresse |

**Konklusion:** Der findes ingen indstilling, der stopper **kun** staging ved $15. En hård grænse (a) tager produktionen med. Den eneste sikring uden produktionsrisiko er **b + c**, og den er manuel.

## 5. Din beslutning (stop her, til du har valgt)

| Valg | Hvad det betyder |
|---|---|
| **A (anbefalet)** | Staging oprettes med **b + c**. **Ingen** usage limit, så produktionen aldrig stoppes af staging. Du (eller en, du udpeger) tjekker forbruget **hver dag** efter §6.4. Forventet $3–9. Værst ca. $14, hvis tjekket holdes. Springer du et tjek over, kan det koste op til ca. $5 pr. dag ekstra |
| **B** | Som A, **plus** en account-wide usage limit som sidste sikring. Den stopper pengene hårdt, men hvis den rammes, går **produktionen også ned**. Kun hvis du udtrykkeligt accepterer det, og aldrig mens 1.2.0 er i review. Grænsen skal sættes ud fra §2-tallene (dit nuværende ekstraforbrug + $15 + produktionens forventede forbrug + plads til Agent) |
| **C** | Ingen staging nu. Så kan build A **ikke** testes isoleret (04 Gate 1 punkt 1.5 og 1.6 bliver ❌), og build A laves ikke |

Skriv dit valg i 04 (Gate 1, punkt 1.16).

## 6. Opsætning, hvis du vælger A eller B

### 6.1 Projekt (Repl)

| Valg | Værdi | Hvorfor / kilde |
|---|---|---|
| Hvordan | **Nyt projekt** via **Import from GitHub** → `sommerdk5/football-club-inc`, branch `claude/release-candidate-1.2.0` (10 §2.1, §3.3) | Intet følger med fra produktionen: ingen secrets, ingen database. Fork/Remix kan kopiere ting med (10 §2.1) |
| Navn | `fci-staging`. **Omdøb det aldrig** under testen | Adressen `….replit.app` udledes af projektnavnet og er ikke garanteret ens efter unpublish/omdøbning (docs: *help/networking-and-app-errors*). Skifter den, virker build A ikke længere |
| Replit Agent | **Brug ikke** betalt Agent (Power/Max) i staging-projektet. Hvis import-flowet foreslår en betalt handling: **afvis** | Agent-forbrug trækker af samme pulje. Replit spørger, før en betalt handling starter (docs: *help/pricing-and-plans*). Agenten kan også committe og publicere (10 §2.1) |
| Monitoring Agent / Auto-fix / Auto-republish | **Fra** | Ny funktion (docs: changelog 23.10.2026). Kan bruge Agent og publicere selv |

### 6.2 Database

- I Replit-sprog er der to databaser pr. projekt: en gratis **udviklingsdatabase** og en **"production database"**, som oprettes, når projektet publiceres (docs: *development-and-production*). For staging-projektet er "production database" altså **staging-databasen**. Den er helt adskilt fra produktionsprojektets database.
- Skema: kør `pnpm --filter db push` mod udviklingsdatabasen (11 §8). Ved Publish opretter Replit staging-projektets egen database og lægger tabellerne over (docs: "Replit automatically creates a production database when you publish, provided your development database contains data"). Hvordan det spiller sammen med vores migrationer (`0001`, `0002`): **(antaget)**. Tjek tabellerne efter første Publish, og stop, hvis noget ser forkert ud.
- Kontrol: Database-værktøjet → **Production** → Settings → Connection string. Endpoint-ID'et (`ep-…`) må **ikke** være det samme som produktionsprojektets (docs: *development-and-production*, 10 §3.2). Del aldrig strengen. Den indeholder kodeordet.
- **Kopiér aldrig** spillerdata ind. Slå "Set up your production database with your current development data" fra, hvis den vises.

### 6.3 Publish-indstillinger

| Indstilling | Værdi |
|---|---|
| Deployment type | **Autoscale** (samme som produktionen, `.replit` `deploymentTarget = "autoscale"`) |
| Machine configuration | Den **mindste** CPU/RAM, panelet tilbyder. Notér "Per machine"-prisen pr. time |
| Max machines | **1** |
| Production app secrets | Se tabellen nedenfor |
| Sharing | Offentlig (telefonen og RevenueCat skal kunne nå den) |
| Custom domain | **Nej** (koster penge og er unødvendigt) |

**Secrets (navne, ingen produktionsværdier; fra 13 §2.2):**

| Navn | Værdi i staging |
|---|---|
| `DATABASE_URL` | Sættes af Replit til staging-databasen. Tilføj **ikke** selv en |
| `REVENUECAT_WEBHOOK_SECRET` | **Ny** værdi (`openssl rand -hex 32`), kun her og i RevenueCats sandbox-webhook |
| `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` | **Unset** (eller en unik dummy, forskellig fra ovenstående) |
| `ENABLE_APPLE_PRODUCTION_PURCHASES` | **Unset** (kun `true` kortvarigt i gate-testen, 02 §8.6) |
| `SANDBOX_TEST_ECONOMY` | **Unset** (`off` stopper alle sandbox-køb) |
| `NODE_ENV` / `PORT` | Står allerede i `artifact.toml` (`production` / `8080`). Sæt dem ikke |
| `LOG_LEVEL` | `info` |
| `RATE_LIMIT_CLIENT_KEY`, `SHOP_RATE_LIMIT_*` | Unset |
| `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT` | Ikke nødvendig her. Den står i EAS-profilen `staging-a` |

Kopiér **aldrig** produktionens `DATABASE_URL`, `REVENUECAT_WEBHOOK_SECRET` eller `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` (13 §2.3).

### 6.4 Overvågning og stopregel (det er selve budgetkontrollen)

**Før oprettelse:** sæt en **usage alert** (advarsel, ikke en grænse) på et lavt beløb, fx $5 over dit nuværende ekstraforbrug. Den stopper intet, men giver mail/push. Hvor den sættes i menuen: **(antaget)** Settings → Usage → Manage limits. Sæt **ikke** en limit, hvis du har valgt A. Kan en advarsel ikke sættes uden samtidig at sætte en limit, så spring den over og stol på det daglige tjek.

**Hver dag** (2 minutter), Settings → Usage, filtrér på projekt `fci-staging`:

| Tjek | Handling |
|---|---|
| Staging i går over **$1,50** | Shut down staging (§7 trin 1). Skriv til os |
| Staging i alt **≥ $9** | Shut down staging. Testen stopper, eller du godkender mere |
| PostgreSQL Compute for staging over **4 timer** på en dag, uden at du har testet så længe | Noget holder databasen vågen. Shut down. Skriv til os |
| Produktionens forbrug ændrer sig mærkbart | Skriv til os (staging må ikke påvirke den) |
| Dag 28 | Shut down, uanset hvad |
| Du er væk mere end 1 dag | Shut down først. Publish igen, når du er tilbage (adressen bør være den samme, når navnet er uændret, men det er ikke garanteret) |

**Hvorfor $9:** Ved et tjek kan der højst være gået ét døgn siden sidst. Et løbsk døgn koster højst ca. $5 (§3.1). $9 + $5 = $14, inden for $15. Forsinkelsen på Usage-siden (op til 30 min) er regnet med.

Notér hvert tjek i en simpel liste (dato, staging i alt, i går). Det er evidens til Gate 2.

### 6.5 Staging-domænet til `eas.json`

1. Efter første Publish: kopiér adressen fra Publishing (fx `fci-staging.replit.app` eller lignende; præcis form: **(antaget)**).
2. Tjek i en browser: `https://<adresse>/api/healthz` giver `{"status":"ok"}`, og `/api/shop/status` viser `sandboxCreditsAccepted:true` (15 §2 punkt 2).
3. Send adressen **uden** `https://` til os. Vi erstatter `SET-STAGING-DOMAIN.invalid` i `artifacts/club-empire/eas.json`, profil `staging-a` (`EXPO_PUBLIC_DOMAIN`). Den må aldrig være `club-empire.replit.app`.

### 6.6 RevenueCat (kræver din godkendelse senere)

Sandbox-webhooken skal pege på `https://<staging>/api/shop/webhook/revenuecat` med den **nye** hemmelighed fra §6.3, og *Transfer* skal være slået til (03 §3, 04 §4 punkt 10). Det er et separat ja fra dig. **Rør ikke Production-webhooken.**

## 7. Nedlukning efter testen

| Trin | Hvad | Hvad det stopper |
|---|---|---|
| 1 | Staging-projektet → **Publishing** → shut down / unpublish → bekræft | Al deployment-betaling (grundpris, compute, requests). "Your project files, code, and database aren't deleted" (docs: *help/deployment-and-publishing*) |
| 2 | Gem det, Gate 2 skal bruge (logudtræk, `/shop/status`, evt. optællinger), **før** databasen slettes | – |
| 3 | Database-værktøjet → staging-databasen (Production) → Settings → **Remove database** | Database-compute og -lager. Databasen kan gendannes via support i 7 dage, derefter er den væk (docs: *development-and-production*). At lagerbetalingen stopper straks: **(antaget)**. Det drejer sig om ca. $0,01 |
| 4 | RevenueCat: sæt sandbox-webhooken tilbage, som den var (din godkendelse) | Fejlende leveringer til en lukket server |
| 5 | Tjek Usage de næste 2 dage: `fci-staging` = $0 | – |
| 6 | Valgfrit: slet projektet | Udviklingsdatabasen er gratis. Selve projektet koster ikke noget, når det ikke er publiceret **(antaget)** |

Efter trin 1 virker shoppen i build A ikke længere. Det er forventet.

**Hvad koster det efter nedlukning:** efter trin 1 og 3: **$0** fra staging (antaget: højst ca. $0,01 lager, indtil sletningen er gennemført). Kun trin 1 uden trin 3: database-lager ca. $0,01/md., ingen compute, da databasen sover.

## 8. Rækkefølge

1. §2: læs tallene på Usage-siden og send dem. **Ændr intet.**
2. Vælg A, B eller C (§5). Skriv det i 04, punkt 1.16.
3. Ved A/B: sæt usage alert (§6.4). Ved B også limit.
4. Opret `fci-staging` (§6.1), database (§6.2), secrets og Publish (§6.3).
5. Tjek healthz/shop-status, send adressen (§6.5).
6. Dagligt tjek (§6.4) fra dag 1.
7. RevenueCat-webhook (§6.6) efter dit ja.
8. Nedlukning (§7) senest dag 28, eller når Gate 2 er afgjort.

## 9. Verificeret eller antaget?

| Påstand | Status |
|---|---|
| Hård grænse findes kun account-wide og suspenderer/blokerer alle services (ikke Enterprise) | **Verificeret** (docs *managing-spend*) |
| Ingen grænse pr. projekt på Core. Pr. bruger/gruppe kun Enterprise | **Verificeret** i docs (der står intet om pr. projekt; pr. bruger er markeret Enterprise) |
| Forbrug ud over kreditter opkræves på kortet ved en "billing threshold" | **Verificeret** (docs *help/billing-and-refunds*) |
| Hvad der gælder for **din** konto nu (eksisterende limit, "eligible top-up customer", overage limit) | **Ukendt**, tjek §2 |
| Hvorfor $10,69 ≠ $20 | **Ukendt**, hypoteser i §2 |
| Priser i §3 | **Verificeret** i docs. Grundpris: docs siger både $2 og $1. Dit tal ($0,066/dag) er brugt |
| Autoscale dvale efter 15 min, DB dvale efter 5 min | **Verificeret** (docs) |
| Max machines begrænser prisen | **Verificeret** (docs *machine-configuration*) |
| Mindste maskinstørrelse og dens pris | **Antaget** (regnet med 1 vCPU/2 GiB). Læs "Per machine" i panelet |
| Appen holder serveren vågen ca. hver 12. min, mens den er åben | Fra 04 N5. Effekten på Replit: **antaget** |
| `/api/healthz` rører ikke databasen | **Verificeret** i koden |
| Shut down stopper deployment-betaling; databasen slettes ikke af det | **Verificeret** (docs *help/deployment-and-publishing*) |
| Remove database: 7 dages fortrydelse | **Verificeret** (docs) |
| Usage alerts findes | **Verificeret** (docs). Præcis menu: **antaget** |
| Import fra GitHub giver ingen secrets og ingen database fra produktionen | 10 §2.1 + docs (egen database pr. projekt). **Delvist verificeret** |
| Staging-adressen udledes af projektnavnet | **Verificeret** (docs FAQ). Præcis form: **antaget** |
| Gratis hosting andre steder | **Ikke undersøgt** (kræver nye konti, uden for godkendelsen) |
