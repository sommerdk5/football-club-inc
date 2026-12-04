# 04 – Go/No-go: release-kandidat (PR #6, #9, #8, #10, #7 + L1 ungdomsliga)

> **Opdateret 2026-12-04 (eftermiddag, lokale credentials):** Build A bygges med **ejerens valg A: lokale credentials** (`eas.json` `staging-a` → `"credentialsSource": "local"`, RC `d33e6e6`). Ejeren har lavet og selv verificeret en **legacy-P12** `AS-Studio-macos.p12` (MAC sha1, 3DES; samme certifikat `CCC484A72BAF7465C6F62C2EC057A2164CBC8A3F` og nøgle; intet tilbagekaldt), fordi den P12, der ligger i Expo (OpenSSL 3-format), fejlede med "macOS could not verify the PKCS#12 MAC". Expos gemte credentials og Apple røres ikke. På RC (`390eac2`): skabelon `artifacts/club-empire/credentials.example.json`, udvidet `.gitignore`, automatisk tjek `scripts/check-no-signing-secrets.mjs` i `run-checks.mjs` og ejer-tjekket `scripts/check-local-signing.mjs`. Trin: `20-build-a-hjemme.md`, upload `21-testflight-upload.md`, iPhone-test `22-iphone-testplan.md` (RC-branchen). Nye Gate 1-punkter **1.22–1.26** og Gate 2-henvisninger i tillægget nederst.

> **Opdateret 2026-12-03 (signering, aften):** Ejerens fakta pr. 2026-12-03:
> - Genbrug af et af de 3 gamle certifikater er **opgivet** (nøglerne ligger hos Replit). Ejeren har lavet sit **eget "Apple Distribution"-certifikat** med egen privat nøgle på Windows-PC'en og uploadet det (`.p12`) + en **ny** App Store-provisioning profile til Expo `kimsommers-team` / `football-club-inc` / `dk.asstudio.footballclubinc`. Begge står som **"Valid"**. De 3 gamle "iOS Distribution" er urørte; intet er tilbagekaldt. Push Key og App Store Connect API Key er sprunget over.
> - Expo viser **"Team: None"** ved certifikatet og det rigtige Team ID ved profilen. **Vurdering: ikke en blokering** (verificeret i `eas-cli` 27.11.0: builden henter cert/profil via appens credentials, ikke via certifikatets team). Detaljer: `19-egen-signering.md` §9 og `16-expo-eas-forbindelse.md` §10.8 på RC-branchen (`6e0e414`).
> - Anbefalet build: `eas build --platform ios --profile staging-a --non-interactive --freeze-credentials` (intet Apple-login; EAS kan intet lave/ændre/tilbagekalde hos Apple). Upload: `eas submit` med app-specifik adgangskode (18 trin 9–10 på RC-branchen).
> - Gate 1: 1.9, 1.11, 1.12 opdateret; nye punkter **1.19–1.21**. Stadig åbne blokeringer for build A: staging-valg A/B/C (1.16) og staging-domænet i `eas.json` (1.21).

> **Opdateret 2026-12-03 (staging-budget, 2. runde):** Ejerens fakta og godkendelser pr. 2026-12-03:
> - **Produktion:** `/api/healthz` svarer OK, produktions-deploymentet kører. **Ingen optankning nu**, auto top-up forbliver **slået fra**.
> - **Godkendt:** slug-ændringen (`club-empire` → `football-club-inc`, 16) og en staging-server **med betingelser:** samlet budget **maks $15**, **maks 4 uger**, **separat testdatabase**, **ingen effekt** på produktionsserveren `club-empire.replit.app` eller eksisterende spillerdata, **aktiv udgiftskontrol**, så budgettet ikke kan overskrides, og **nedlukning** efter testen. "Kan budgettet ikke sikres: stop og kontakt mig."
> - **Apple:** der findes allerede **3 Distribution-certifikater** (maksimum). Et eksisterende **skal genbruges**. Intet er tilbagekaldt, og intet må tilbagekaldes (1.12).
> - **Resultat (`17-staging-server-plan.md` 2. udgave, RC-branchen `868930f`):** Replits docs (læst direkte) siger, at Core kun har en **account-wide** usage limit, og at den **suspenderer alle tjenester**, også produktionen. Der er ingen grænse pr. projekt. **$15 kan ikke sikres med en automatisk grænse uden risiko for produktionen.** Derfor er staging **stoppet**, til ejeren vælger A (alarm + dagligt tjek + stopregel, værst ca. $14), B (som A + account-wide limit, som kan tage produktionen ned) eller C (ingen staging) i 17 §5. Docs siger også, at forbrug ud over kreditterne opkræves på kortet ved en "billing threshold". "Kreditter brugt op" stopper altså ikke forbruget (17 §1). $10,69 vs. $20: se 17 §2 (kun læse-tjek).
> - Nye Gate 1-punkter: **1.16–1.18**. 1.12–1.14 er opdateret.

> **Opdateret 2026-12-03 (Expo og Replit):** Ejerens fakta pr. 2026-12-03:
> - **Replit:** Core-plan $20/md. Forbrug i perioden $10,69 for alle projekter, heraf Football Club Inc. ca. $0,40 (deployment). Autoscale koster $0,066/dag + forbrug. **Kreditterne er brugt op, og auto top-up er slået fra.** Ifølge Replits docs kan publicerede apps blive **suspenderet**, når en usage limit nås (se 2. runde ovenfor). Det kan ramme **produktionsserveren** `club-empire.replit.app` (`17-staging-server-plan.md` §1). Ejeren er positiv over for en staging-server, men vil se opsætning og pris først (17 §3: forventet ca. $3–9 for 4 uger; uden tjek værst ca. $5/dag ≈ $140 for 4 uger, hvis server og database aldrig går i dvale).
> - **Expo:** Free-plan $0/md., 15 iOS + 15 Android builds/md., 0 brugt, App Store-indsendelse inkluderet. Konto `kimsommers-team`, projekt `football-club-inc` (ser nyoprettet ud). Repoet er **ikke** koblet: `app.json` har ingen `owner` og ingen `extra.eas.projectId`, og `slug` er `club-empire` ≠ `football-club-inc`. Med projekt-ID'et sat stopper EAS med en slug-fejl (verificeret i `eas-cli` 27.11.0-kildekoden). Løsning, trin og forberedt diff: `16-expo-eas-forbindelse.md` på RC-branchen (`65a9ff7`).
> - **App Store Connect:** app `6840331126`, seneste upload 1.1.0 build 6 (2026-12-01 21:13 UTC) via Replit Expo Launch fra `420e210` (bekræfter 12 H1).
> - Nye Gate 1-punkter: **1.11–1.15** nedenfor.

> **Opdateret 2026-12-03 (RC-branch):** På `claude/release-candidate-1.2.0` (`b0f4608`) er `app.json` sat til version **1.2.0**, iOS build **7** (build B: 8). Build A bygges med `eas build --profile staging-a` (ny `artifacts/club-empire/eas.json` på RC-branchen). Staging-domænet er en pladsholder (`SET-STAGING-DOMAIN.invalid`), så builden **fejler med vilje**, indtil ejerens staging-domæne er sat ind. Se `15-build-a-klar.md` på RC-branchen. Intet er bygget. RevenueCat-fakta bekræftet af ejeren 2026-12-03: *Transfer behavior* = "Transfer to new App User ID" og *Sandbox testing access* = "Anybody" → **GO** (14 §2).
>
> **Opdateret 2026-12-03 (betalinger fase 2):** PR #7 `d57d005` (R11/D5) og `3b36889` (F-01-testøkonomi, Remove Ads-ejerskab, fem aktiveringskontakter, migration 0002). §2.3 og §4 punkt 1, 3, 5, 7 og 8 er rettet efter `08-betalinger-raekkefoelge.md` §1, §7 og §10 (på `claude/payments-production-integrity`). B8 har fået ny forventning (08 B11). 1.7 dækker nu test-save-flaget.
>
> **Opdateret 2026-12-03 (L1 færdig):** RC indeholder L1 via `claude/league-l1-ui` `f72b966` (inkl. core `878e031` og rettet playoff-prognose): Ladder Playoff, permanente holdnavne, Development-scorer, `capPriority: 'merit'` og milepæls-udbetalinger ($60). Nyheder for ejeren: `07-nyheder-siden-testflight.md`. Ventende ejerbeslutninger: `06` §9.
>
> **Tidligere:** RC indeholder nu L1 (`claude/league-l1-core` + `claude/league-l1-ui`). Merge-plan, builds og rollback: `06-release-candidate-plan.md`. L1-test på iPhone: `05-l1-iphone-tjekliste.md`. PR #7 (`238e840`) har nu per-domæne-sessioner, `cancel_reason`-filter og option C-flag. R8 er løst, R11/R12 er nye (01).

**Beslutningstager og eneste sign-off:** ejeren (sommerdk5).
Ingen agent, inklusive denne, kan give go. Agenter kan kun levere evidens. Tre beslutninger skal træffes hver for sig, i denne rækkefølge:

1. **Gate 1: Må build A bygges og distribueres til interne TestFlight-testere?** (isoleret mod staging)
2. **Gate 2: Er build A testet godkendt?** (resultatet af `02-testflight-tjekliste.md` og `05-l1-iphone-tjekliste.md`)
3. **Gate 3: Må build B (release-kandidat mod produktion) laves, og må produktionsflagene ændres?** (uden for denne plan, men kriterierne står i §4)

---

## 1. Gate 1: før build A bygges

Alle punkter skal være ✅. Ét ❌ betyder **no-go**.

| # | Kriterium | Evidens | Ansvarlig | Status |
|---|---|---|---|---|
| 1.1 | RC er sammenflettet i rækkefølgen #6 → #9 → #8 → #10 → #7 → L1 UI (`f72b966` eller nyere, indeholder core; 06 §2.4). #8-konflikten er løst som i IC `cf950d5`/`1179186`, og GameActions-`kind`-rettelsen `810e0b5` er med (R9) **Afsluttende kontrol 2026-12-04:** RC sammenflettet i godkendt rækkefølge (06 §10, rc-1.2.0-qa.md); RC head `4e9c574`. | RC-SHA, `git diff` mod IC (06 §2.1) | Udvikler | ✅ |
| 1.1a | Endelig L1-QA `CLAUDE_REVIEW/test-results/l1-qa-final.md` (`claude/l1-qa-final`) er færdig, uden åbne blokerende fund, og lavet på **samme** L1-SHA som RC'en. Kommer der en ny L1-head efter QA'en, køres suiten igen på RC-tip (06 §2.3) | QA-rapport + SHA | Udvikler/QA | ☐ |
| 1.1c | Ejerbeslutningerne, der ændrer kode/config, er truffet **før** build A: D1 Division 1-regel, D2 balance-re-baseline, D3 milepælsbeløb, D4 save-grænse 220 KB, D7 "Load test save", D8 merge af #7 (06 §9) | Skriftlig beslutning | Ejer | ☐ |
| 1.1b | Syntetiske saves (early/10 t/1.000 t/60 hold) er genereret lokalt, og der er en vej til at få dem på enheden (06 §7). Ellers accepterer ejeren, at 05 §15 er delvist N/A | Filer + størrelser | Udvikler/ejer | ☐ |
| 1.2 | `pnpm test --require-db` er grønt på den sammenflettede branch (inkl. `softlock`, `save-compat` G, `gameStore`, `shopSync`, `shopCredit`, *payments integrity*). Kun `capture-office-baseline` er SKIP (`docs/skipped-tests.md`) **2026-12-04:** `run-checks --require-db` 41 PASS / 0 FAIL / 1 SKIP (bevidst) på `00f69e9` (kun docs siden). | CI-run-link | Udvikler | ✅ |
| 1.3 | `pnpm run check:migrations` er grønt **Verificeret:** check-migrations "2 up, 2 down; up is idempotent" + migrations-rc 13/13 (rc-1.2.0-qa.md); migrationsfiler uændrede siden. | CI | Udvikler | ✅ |
| 1.4 | `expo config --type introspect` på den sammenflettede branch viser **ingen** `NSLocation*`, `NSCamera*`, `NSMicrophone*`, `NSPhotoLibrary*` eller `NSMotion*` **2026-12-04:** `expo config --type introspect` med build A-miljø: version 1.2.0, build 7, bundle `dk.asstudio.footballclubinc`, **ingen** `NS*UsageDescription`, ingen entitlements, AdMob-app-id uændret. | Udskrift | Udvikler | ✅ |
| 1.5 | Staging-API er oppe med egen DB, `ENABLE_APPLE_PRODUCTION_PURCHASES` er unset, der er en ny webhook-hemmelighed, og `/shop/status` giver `sandboxCreditsAccepted:true` (03 §1) **Ejer 2026-12-03:** fci-staging.replit.app, egen DB, flag_off, ny hemmelighed, `sandboxCreditsAccepted:true`. | curl-output, `SELECT current_database()` ≠ produktion | Ejer/drift | ✅ |
| 1.6 | RevenueCats sandbox-webhook leverer til staging med `cancellation`/`refund_reversed` (03 §3). "Send test event" giver `test:true` **Ejer 2026-12-04:** separat STAGING sandbox-webhook (5 events inkl. cancellation, refund_reversed, transfer), testevent OK. | Screenshot af svaret (uden hemmelighed) | Ejer | ✅ |
| 1.7 | Build-env: `EXPO_PUBLIC_DOMAIN=<staging>` (aldrig `club-empire.replit.app`), `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true` (må aldrig være `false`), `EXPO_PUBLIC_ADMOB_LIVE_ADS` unset (01 §4). `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true` **kun** i build A og kun sammen med en ikke-produktions-`EXPO_PUBLIC_DOMAIN`, sat i `eas.json`-profilen `staging-a` (RC-branchen; tidligere plan: staging-Repl'ets build-env). Flaget skal være **unset** i den offentlige build (build B) og må aldrig stå i committed `.replit`/`app.json`/`eas.json` eller i produktions-Repl'et (`09-load-test-save.md` §3.1, §6, §7 på `claude/test-save-loader`; 13 §2.1, §2.3) **2026-12-04:** `eas.json` staging-a: domæne `fci-staging.replit.app`, APPLE_SANDBOX true, test-save-flag true (kun staging-a), RevenueCat iOS-nøgle = `.replit`; test-save-vagt 200/200. | `eas.json` `staging-a` på build A-SHA'en; kortet "Test build: load test save" ses i A (05 §18.1) | Ejer | ✅ |
| 1.8 | Build-nummer er højere end det højeste uploadede (01 §1). `app.json` ændres kun af ejeren. På `claude/release-candidate-1.2.0` `b0f4608` er det sat til 1.2.0 / build 7; ejeren bekræfter i ASC, at intet build ≥ 7 er brugt (15 §2 punkt 4) **2026-12-04:** `app.json` 1.2.0 / build 7 > højeste kendte upload (1.1.0 build 6). | ASC → TestFlight | Ejer | ✅ |
| 1.9 | **Upload-destinationen** er den eksisterende app `6840331126` / `dk.asstudio.footballclubinc`. Build A uploades med `eas submit --profile staging-a` (`eas.json` → `submit.staging-a.ios.ascAppId: "6840331126"`, RC-branchen), ikke Launch **2026-12-04:** `eas.json` submit staging-a `ascAppId 6840331126`; bundle id uændret. | `eas.json` på RC + ejerens screenshot af TestFlight 1.2.0 (7) | Ejer | ✅ |
| 1.10 | Kun **interne** TestFlight-testere. Ingen ekstern gruppe, intet indsendt til Beta App Review | ASC | Ejer | ☐ |
| 1.11 | **Expo-projektet er koblet, og slug er ens:** `app.json` har `owner` = `kimsommers-team`, `extra.eas.projectId` = `7d603f09-ae69-4ba3-9e46-22ea68f3f4f1`, `slug` = `football-club-inc` (16 §1.2, §5). `bundleIdentifier`, `scheme`, `version`/`buildNumber` og AdMob er uændrede. **Lavet efter ejerens godkendelse i `9223e3a`** (RC-branchen); `pnpm typecheck`, `check-test-save-build` og `pnpm test` (uden DB) grønne ifølge commit'en | Commit `9223e3a` | Ejer (svar) / udvikler (commit) | ✅ ejeren bekræfter Project ID i 18 trin 7 |
| 1.12 | **EAS-credentials er på plads:** ~~genbrug af et af de 3~~ (opgivet: nøglerne ligger hos Replit, 19). **Ejerens svar 2026-12-03 (aften): eget "Apple Distribution"-certifikat (egen nøgle, Windows) + ny App Store-profil uploadet til `kimsommers-team` / `football-club-inc` / `dk.asstudio.footballclubinc`, begge "Valid". De 3 gamle urørte, intet tilbagekaldt. Push Key og ASC API Key sprunget over.** "Team: None" ved certifikatet er ikke blokerende (19 §9.1, verificeret i `eas-cli` 27.11.0). Build startes fra ejerens egen computer, ikke Replit-Shell'en (16 §3) | Ejerens notat | Ejer | ✅ (upload); se 1.19 |
| 1.13 | **Replit-kreditter er afklaret før staging:** produktionen svarer på `/api/healthz` (✅ ejer 2026-12-03), ingen optankning, auto top-up fra (ejerens valg). **Mangler:** læse-tjekket i 17 §2 (remaining credits, extra usage, periodens datoer, om der allerede står en usage limit, fakturaer, gyldigt kort). Ændr intet i Billing **Ejer 2026-12-03 (Billing):** Core $20/md., periode 13.11–12.12, næste betaling 13.12, credits opbrugt, saldo -$2,60, auto top-up fra, samlet registreret forbrug $492,83 (driftsomkostninger $10,69, Football Club ca. $0,40). **Mangler stadig:** kortets gyldighed og om der står en usage limit. **Ejer 2026-12-04:** betalingskort gyldigt; auto-reload fra. **2026-12-04:** kort gyldigt, ingen limit sat (løsning A). | Ejerens notat + healthz-svar | Ejer | ✅ |
| 1.14 | **Staging-opsætning og pris er godkendt:** separat projekt `fci-staging` (Import from GitHub, RC-branchen), Autoscale, mindste maskine, max machines 1, egen database, secrets efter 17 §6.3 uden produktionsværdier, betalt Agent/Monitoring Agent fra (17 §6). Ejeren har godkendt **med betingelser** ($15, 4 uger, separat DB, ingen effekt på produktionen, aktiv udgiftskontrol, nedlukning). Betingelsen "aktiv udgiftskontrol" er **ikke** opfyldt automatisk (1.16) **Godkendt af ejer 2026-12-03 (løsning A):** separat server + testdatabase, mindste maskine, max 1 instans, ingen ændring i produktionen, ingen kopiering af rigtige brugerdata. **Publiceret 2026-12-03:** `fci-staging.replit.app`, Autoscale 1 vCPU/0,5 GiB, max 1, egen database (værtsnavn ≠ produktion, ejer-kontrolleret), healthz ok, `/shop/status` ready, flag_off. Nedlukning senest 31.12.2026. | Skriftlig godkendelse | Ejer | ✅ |
| 1.15 | **Build 7 er ubrugt i ASC:** intet build-nummer ≥ 7 på tværs af alle versioner (supplerer 1.8). Ved fejlet upload bruges 7 ikke igen | ASC → TestFlight | Ejer | ☐ |
| 1.16 | **Budgetkontrol valgt (17 §5):** A = usage alert + dagligt tjek + stopregel ($1,50/dag, $9 i alt, dag 28), ingen limit, ingen risiko for produktionen; B = A + account-wide limit (kan suspendere **produktionen**, aldrig under App Review); C = ingen staging (så er 1.5/1.6 ❌). Indtil ejeren har valgt, oprettes **intet** **Ejerens valg 2026-12-03: A** – ingen hård beløbsgrænse på kontoen, forbrugsadvarsel + dagligt tjek, stop ved $1,50/dag eller $9 i alt, nedlukning senest dag 28. | Ejerens skriftlige valg (A/B/C) + ved B: beløb og accept af produktionsrisikoen | Ejer | ✅ |
| 1.17 | **Overvågning klar før Publish:** usage alert sat (eller bevidst sprunget over), tjekliste for det daglige tjek (17 §6.4) klar, og ansvarlig for tjekket navngivet. Første tjek dagen efter Publish **Ejer 2026-12-04:** ingen separat forbrugsadvarsel fundet i Replit → det daglige tjek (17 §6.4) er den eneste budgetkontrol; ingen limit sat (løsning A). Secrets i fci-staging gennemgået mod kildekoden: REVENUECAT_WEBHOOK_SECRET (ny), LOG_LEVEL=info, SESSION_SECRET (Replit-standard, ubrugt i koden) og de committede .replit-værdier (offentlige klientnøgler/ID'er) bevares. **2026-12-04:** budgetstop = **Unpublish**, ikke Pause (Pause stopper ikke faktureringen). RevenueCat STAGING sandbox-webhook oprettet, testevent OK, eksisterende webhooks uændrede. Usage alert ikke tilgængelig → bevidst sprunget over; dagligt tjek fra 4.12., ansvarlig: ejeren. | Ejerens notat | Ejer | ✅ |
| 1.18 | **Nedlukning planlagt:** dato for nedlukning (senest dag 28 efter Publish) og trinene i 17 §7 (shut down, gem Gate 2-evidens, Remove database, RevenueCat-webhook tilbage, Usage = $0 to dage efter) **Nedlukningsdato: senest 31.12.2026** (Unpublish, ikke Pause), trin i 17 §7. | Dato + ejerens notat | Ejer | ✅ |
| 1.19 | **Profil og certifikat hører sammen og er knyttet til appen:** Apple-portalen → Profiles → den nye profil: App Store, `dk.asstudio.footballclubinc`, Active, certifikat = ejerens Apple Distribution (udløb ca. 3. dec. 2027, ikke 17./18./28. nov. 2027). Git Bash-tjekket giver samme serial og SHA-1 for profilens certifikat og `distribution.cer`. expo.dev viser begge under appens **App Store**-credentials (ikke kun på kontoen) | 18 trin 8a–8d, 19 §9.3 (RC-branchen). **Ejerens kontrol 2026-12-03 i Apple-portalen: profilen er Active, bundle id korrekt, In-App Purchase aktiveret, certifikat = det nye Apple Distribution (udløb 3. dec. 2027); de 3 gamle certifikater bevaret.** (Git Bash-serial-tjek ikke rapporteret – ikke nødvendigt, da portalen viser certifikatet direkte) | Ejer | ✅ |
| 1.20 | **Upload-måde til TestFlight valgt** (ingen ASC API-nøgle i Expo): anbefalet app-specifik adgangskode (`EXPO_APPLE_APP_SPECIFIC_PASSWORD`, ingen ændring i Apple-teamet) **eller** ny ASC API-nøgle (ændring hos Apple, kræver ejerens udtrykkelige ja; rolle APP_MANAGER) **Ejerens valg 2026-12-03: dedikeret App Store Connect API-nøgle med færrest nødvendige rettigheder** (oprettes først efter særskilt trin; rolle verificeres før oprettelse). **Udført 2026-12-04:** ASC API-nøgle, rolle **Developer**, Key ID `65X6PGAJ46`, uploadet til Expo. Endelig tilknytning vælges ved første `eas submit` (bruges ikke af build). Hvis upload fejler på rettigheder: ny nøgle med App Manager, Developer-nøglen tilbagekaldes. | 18 trin 10 | Ejer | ✅ |
| 1.21 | **Staging-domænet er sat i `eas.json`:** `staging-a` → `EXPO_PUBLIC_DOMAIN` er stadig pladsholderen `SET-STAGING-DOMAIN.invalid` (builden fejler med vilje). Kræver 1.16 (valg A/B), en kørende staging (1.5) og en commit fra os (17 §6.5). Build-SHA'en for A noteres (06 §10 række 10) **Udført 2026-12-03:** `staging-a` → `fci-staging.replit.app` (RC `00f69e9`); typecheck, test-save-vagt med 9 exports og `run-checks --require-db` 41/0/1 PASS. | `git diff` = kun `eas.json` (1 linje) | Ejer (domæne) / udvikler (commit) | ✅ |

## 2. Gate 2: build A er testet godkendt

### 2.1 Blokerende kriterier (ét fejlet punkt = **no-go**)

| # | Kriterium | Tjekliste |
|---|---|---|
| B1 | **Ingen** trafik fra build A til produktions-API'et, og ingen nye wallets/transaktioner i produktions-DB'en fra testenheder (ejeren kan tælle rækker skrivebeskyttet før og efter) | 0.3, 2.4, 01 §4 |
| B2 | **Ingen live-annonce** set på nogen enhed. "Test ads only" vises | 6.4, 6.9 |
| B3 | Eksisterende save bevares ved opgradering: kasse, spillere, division, kontorer og Remove Ads | 1.1–1.3, 1.7 |
| B4 | BALANCE_REVISION-migreringen kører præcis én gang og ændrer ikke kasse, spillere eller fans | 1.4, 1.5, 1.10 |
| B5 | Ingen systemprompt om lokation, kamera, mikrofon eller fotos, og ingen sådanne rækker i Indstillinger | 2.1–2.3 |
| B6 | Alle 5 consumables og Remove Ads kan købes i sandbox. Hvert køb krediteres **præcis én gang** med quote-beløbet. Restore bevarer Remove Ads | 7.1–7.7 |
| B7 | Clawback trækker aldrig kassen under 0, anvendes præcis én gang (også efter genstart), og restore giver præcis det fratrukne beløb tilbage | 8.2, 8.3 |
| B8 | Gate-test på staging (ny forventning efter PR #7 `3b36889`, 08 B11): med flaget `true` uden produktionshemmelighed **leveres** sandbox-kreditten i testøkonomien, og `/shop/status` viser `webhook_secret_missing`. Et syntetisk sandbox-event mod en wallet bundet `PRODUCTION` giver `ignored` (log `sandbox_event_for_production_wallet`) og krediterer ikke | 8.6 (omskrevet efter fase 2) |
| B9 | Ingen crash i hele testen (TestFlight → Crashes = 0 for build A) | Alle |
| B10 | Redningsrekrut-knappen opdaterer sig selv, når cooldown udløber eller kassen falder (integration #8 × #9) | 4.4–4.6 |
| B11 | Spillet kan spilles fuldt offline, og ShopSync fejler stille | 9.5, 11.1–11.3 |
| L1 | Opgradering fra App Store-save: kasse, spillere, kontorer, Remove Ads og køb bevaret. Ungdomshold tilmeldt. Ingen "unreadable save" | 05 §13 |
| L2 | Nedgradering til forrige build og tilbage: ingen crash, ligaen bevaret, ingen indhentning | 05 §14 |
| L3 | Ingen kampe (ungdom eller Senior) spilles, mens appen er væk/lukket | 05 §1.4, §12 |
| L4 | Annoncer: ingen interstitial under/mellem matchday-banner. Ungdomskampe tæller ikke. Frekvens identisk med før L1 (hver 2. Senior-kamp), også på League-hubben | 05 §11 |
| L5 | Milepæls-udbetalinger: ny klub får præcis $5/$10/$20/$25 (= **$60 i alt**), hver toast præcis én gang. Ingen gentagelse ved genstart/offline/genoprettede hold. Opgraderet save: badges uden penge | 05 §10.5–10.10 |
| L6 | Ingen crash eller frys > ~1 s med 1.000 t- og 60-holds-save (hvis de kan indlæses, 06 §7) | 05 §15 |
| L7 | Development League viser rigtige scorer, der stemmer på tværs af hub, afdelingskort og holdside (aldrig opfundne; gamle kampe uden `ls.dr` uden score). CLUB FIRST vises præcis én gang | 05 §5.2–5.2c, §10.1 |
| L8 | Ladder Playoff: højst én pr. afdeling og sæson, ved sæsonslut, korrekt vinder/taber-flytning, karantæne præcis 2 sæsoner. Ingen penge/annoncer fra playoff | 05 §6 (N/A tilladt, hvis det ikke kan nås; dækket af `league-careers`) |
| L8a | Playoff-prognosen på sluttabellen viser præcis de to hold, der spiller playoff'en (100 % i `league-playoff-forecast`) | 05 §6.4 |
| L9 | Permanente holdnavne er stabile over genstart, sæsonskift og nedgradering/tilbage; historik følger navnet, ikke bogstavet | 05 §7.0–7.3, §14.3 |

### 2.2 Ikke-blokerende (kan accepteres af ejeren med en note)

| # | Kriterium | Tjekliste |
|---|---|---|
| N1 | FPS/varme er mindst lige så god som den forrige build på stor save | 3.1–3.4 |
| N2 | VoiceOver/Dynamic Type har ingen **nye** problemer i forhold til den forrige build. Eksisterende fund noteres | 10.x, 05 §16 |
| N3 | Interstitial-pacing: samme antal (hver 2. senior-kamp, 4 s idle). Ca. +1 s pr. annonce pga. 6 s-banneret; hos aktiv spiller op til ~40 s senere. Ejeren har accepteret foreløbigt (06 §9 D9) | 6.6, 05 §11 |
| N4 | Rebalance-oplevelsen for klubber midt i forløbet ("går baglæns") er acceptabel. Ellers kræver det tekst i release notes | 5.3 |
| N5 | ShopSync-periodik (~12 min) og offline-backoff fungerer | 9.4, 9.6 |
| N6 | Refusionsmisbrugs-flaget (option C, ≥ 2 refusioner / 90 dage): kun log (`refund_abuse_flag`), ingen blokering. Implementeret i `d4ab2fa` | 8.5 |
| N7 | `cancel_reason`-filter: kun `CUSTOMER_SUPPORT` giver clawback, andet giver `cancellation_not_refund` | 8.7 |
| N8 | L1-UI på lille skærm: afkortet kicker ("DIV …"), 6 s-banner med VoiceOver, lange holdlister (Team view) | 05 §1.2, §4.8, §16.5 |
| N9 | Stor save: varme/batteri/gemme-hak acceptabelt (R13) | 05 §15 |
| N10 | Division 1 med 'merit': ping-pong/navneskift i Division 1 føles acceptabelt (ellers D1 → anden regel = ny build A) | 05 §7.5 |
| N11 | Playoff-prognosen én runde før sæsonslut stemmer oftest (~88 %) med den faktiske playoff | 05 §6.4a |
| N12 | Holdoverblik og "Train <hold>" med mange hold: ingen frys, træning rammer kun holdets spillere | 05 §4.8–4.10 |

### 2.3 Kendte forhold, der **ikke** er fejl i build A

- Enhed U: build A overtager **ikke** legacy v1-sessionen. Shoppen opretter én ny staging-wallet, og staging-loggen viser ingen 401 for U's gamle token (tjekliste 1.8, 9.8). R11 er løst i koden (PR #7 `d57d005`, 08 §10). Tilbage står kun kravet i 08 §6 Gate 3 punkt 2: build B skal have `EXPO_PUBLIC_DOMAIN=club-empire.replit.app` præcis.
- Navnefordeling: flere af klubbens hold kan få samme kælenavn ("… Hares"). Ikke en fejl (frosne ordlister, 12-status).
- Lange holdnavne afkortes med "…" i den fulde ligatabel. Ikke en fejl.
- Gamle Development-kampe (fra før `ls.dr`) vises uden score. Ikke en fejl.
- "+ Balls"-prisen kan blive astronomisk i syntetiske store saves. Den formateres som T/Qa/videnskabelig notation.
- Remove Ads genaktiveres ved shopåbning efter et **syntetisk** refusions-event (tjekliste 8.4.2).
- Køb, der blev ignoreret under gate-testen, krediteres ikke senere (tjekliste 8.6.4).

## 3. Hvad der **ikke** kan testes fra dette container-miljø

Intet af nedenstående er forsøgt eller påstået bestået af en agent:

| Område | Hvorfor ikke | Hvem/hvordan |
|---|---|---|
| Hvilken Expo-konto Launch byggede build 6 i, og om der findes credentials hos Expo | Ingen adgang til expo.dev eller Apple Developer. Ejerens Expo-konto viser 0 builds i december, selv om build 6 er fra 1. december | Ejer, 16 §4 trin 1–3 |
| Replits faktiske adfærd ved 0 kreditter for **denne** konto (eksisterende limit, "overage limit" for top-up-kunder), og hvorfor $10,69 ≠ $20 | Docs er nu læst direkte (priser og regler verificeret, 17 §9), men kontoens egne indstillinger kan kun ses af ejeren | Ejer, Usage-siden (17 §2) |
| Native iOS-build, signering, Launch-upload, TestFlight-distribution | Ingen macOS/Xcode, ingen adgang til Expo Launch/App Store Connect. Det er heller ikke tilladt i denne opgave | Ejer |
| Om Launch faktisk bager `EXPO_PUBLIC_DOMAIN=<staging>` ind | Launch-env er ikke synligt i repoet | Ejer, verificeret på enheden (01 §4) |
| StoreKit `AppTransaction.environment` på enheder (TestFlight vs. App Review vs. App Store) | Kræver en fysisk enhed | Tester (tjekliste 0.2, 7.1). App Review-miljøet kan **ikke** testes af nogen før indsendelse (09-app-store F-01) |
| Rigtige sandbox-køb, priser, Apple-ark, Restore | Kræver enhed og sandbox-Apple-ID | Tester |
| Apple-/RevenueCat-refusion (`CANCELLATION`) og tilbageført refusion (`REFUND_REVERSED`) **leveret af Apple** | Kan ikke udløses pålideligt i sandbox (tjekliste §8.0). Event-navne og `cancel_reason` er antagelser fra dokumentation, der ikke kunne hentes fra containeren | Delvist: syntetiske webhooks (03 §4). Fuld bekræftelse kræver de første **rigtige** produktionsrefusioner + RevenueCat-loggen (03 §5) |
| RevenueCat-dashboard: webhook-konfiguration, leveringshistorik, om flere integrationer er tilladt | Ingen adgang, og det må ikke røres | Ejer |
| AdMob: UMP-formular, "Test Ad"-visning, fill, testenhedsregistrering | Kræver enhed og AdMob-konsol | Tester/ejer |
| FPS, varme, batteri, VoiceOver, Dynamic Type, reduceret bevægelse | Kræver enhed | Tester |
| Faktisk Info.plist og privacy manifest i den byggede IPA (Xcode Privacy Report) | Kræver en build | Ejer/udvikler med Xcode |
| Produktionsdatabase, produktions-API-flag og produktionslogs | Må ikke røres | Ejer |
| Merge af PR'erne og løsning af konflikten (1.1) | Uden for denne opgave (kun planlægning) | Udvikler efter ejerens godkendelse |
| `pnpm test` på den sammenflettede RC | Er ikke kørt i dette arbejde. Merge-rækkefølgen er simuleret: kun #8 konflikter (`index.tsx`, løst ved IC-filen), resten er rent. IC (uden L1) har 24 pass / 1 skip | CI efter 1.1 |
| L1 på iPhone (tick, banner, annoncer, ydeevne, gemning af 128–256 KB i AsyncStorage) | QA er kun Node/web. Screenshots er web-render | Tester (05) |
| Pre-league-backup-nøglen på en TestFlight-enhed | AsyncStorage kan ikke inspiceres på TestFlight | Node-verificeret. Dev-signeret build + Xcode-container (05 §13.3) |

## 4. Gate 3: kriterier før build B / live (til orientering)

Ikke en del af build A, men den isolerede test **dækker dem ikke**:

1. Produktions-API'et kører PR #7, og migrationerne `0001` og `0002` er kørt **før** backend-deployet (`payments-migration-runbook.md` §2 og §9, 11 §0.2). `/shop/status` på produktion: `schemaReady:true`, `productionPurchasesBlockedReason:"flag_off"`, `sandboxTestEconomy:true` (08 §7 punkt 2).
2. Produktions-webhook i RevenueCat med en **separat** `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` (`production-payments-readiness.md` trin 2–3).
3. *(Ændret af PR #7 `3b36889`.)* `ENABLE_APPLE_PRODUCTION_PURCHASES` forbliver **unset** under TestFlight og App Review af build B. Sandbox-køb fra TestFlight og App Review leveres i en isoleret testøkonomi og krediterer aldrig en wallet bundet `PRODUCTION` (F-01, 08 §1). Flaget er kun kontakt 1 af 5 ved aktiveringen (08 §8, fase F).
4. Build B: `EXPO_PUBLIC_DOMAIN=<produktion>`, `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` (ejerbeslutning). Strategien for `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` under App Review er besluttet (09-app-store F-01, kritisk).
5. Røgtest af build B på TestFlight (08 §7 punkt 5): shoppen er i `apple_sandbox`, ét sandbox-køb (Small) **leveres** i testøkonomien, og wallet'en er `SANDBOX`. Restore på en anden enhed giver Remove Ads, men ingen ny sponsorbonus samme døgn. Annoncer er stadig "Test Ad" (sandbox-receipt), og live-units må ikke vises på TestFlight.
6. App Store-blokkere fra 09-app-store: privatlivslink i appen (F-03) og test-/sandbox-tekster i release (F-04).
7. **R11: løst i koden** (PR #7 `d57d005`, 08 §10). Kun `club-empire.replit.app` overtager legacy v1-sessionen; build A (staging) rører den ikke. Tilbage står kun 08 §6 Gate 3 punkt 2: build B bygges med `EXPO_PUBLIC_DOMAIN=club-empire.replit.app` **præcis**. Et andet produktionsdomæne kræver en kodeændring først. Åbent: 1.1.0's indbyggede domæne er ikke bekræftet (08 §11 risiko 2, 14 §1).
8. **R12: løst af 08 §1** (fem kontakter og testøkonomi). Den gamle lås ("rigtig refusion før ENABLE") er erstattet. Live-køb kræver alle fem kontakter: `ENABLE_APPLE_PRODUCTION_PURCHASES=true`, `REVENUECAT_PRODUCTION_WEBHOOK_SECRET`, aktiveringspost i DB'en (`scripts/shop-activation.mjs activate … --confirm ACTIVATE-LIVE-PURCHASES`, kun ejeren), verificeret Production-webhook og app-version ≥ minimum (header `x-club-empire-app-version`). 1.1.0 sender ingen header og får HTTP 426 før Apple-arket åbnes (integrationstest ifølge 08 §1; **brugeroplevelsen i 1.1.0 afventer QA**). Aktivering sker først efter Apples godkendelse og før manuel frigivelse (08 §8, 14 §7). Den rigtige refusion verificeres efter aktivering (08 §9, fase G).
9. L1: milepæls-udbetalinger ($60) og Ladder Playoff **er** med i 1.2.0. Release notes nævner ungdomsligaen, at kampe kun spilles, mens appen er åben, og rebalancen (lavere indtjening for igangværende klubber). Udkast til indhold: `07-nyheder-siden-testflight.md`.
10. **RevenueCat-webhooks [kræver ejergodkendelse]:**
    - **Ved deployment af 1.2.0-serveren:** slå event **'Transfer'** til på **begge** RevenueCat-webhooks: sandbox ("Club Empire development sandbox purchases") og "Football Club Inc. – Production". Uden `transfer` virker Remove Ads-restore efter geninstallation ikke (08 B12, 14 §3.2).
    - **Ved aktivering (08 §8 F1):** Production-webhooken **findes allerede** (aktiv, Production only, iOS-app, 4 events, ingen leveringer pr. 2026-12-03). **Verificér den, opret ikke en ny:** dens hemmelighed = `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` og forskellig fra sandbox-hemmeligheden, og "Send test event" giver `{"received":true,"test":true}`.
    - Bekræftet af ejeren 2026-12-03: Transfer behavior = "Transfer to new App User ID", Sandbox testing access = "Anybody" → **GO**.

## 5. Underskrift

| Gate | Beslutning (Go / No-go / Go med forbehold) | Forbehold | Dato | Ejer |
|---|---|---|---|---|
| Gate 1: build A må bygges | | | | |
| Gate 2: build A godkendt | | | | |
| Gate 3: build B / produktionsflag | | | | |

### Tillæg 2026-12-04: Team ID-spørgsmål og eksportkontrol (build A)
- **Team ID-prompt trods `--non-interactive`:** årsag verificeret i eas-cli 27.11.0 (`SetUpProvisioningProfile.runAsync` → `tryAuthenticateAppStoreWithEasAscApiKeyAsync`): den til appen knyttede ASC API-nøgle (65X6PGAJ46) har intet Apple Team i Expo, så `resolveAppleTeamAsync` spørger; `promptAsync` viser spørgsmål når stdin er en TTY. Løsning: `set EXPO_APPLE_TEAM_ID=<Team ID>` før build. Med `--freeze-credentials` kun læsende profilkontrol hos Apple; fejl i Apple-opslaget → advarsel + lokal validering; capability-sync sker ikke i dette forløb.
- **`ITSAppUsesNonExemptEncryption`:** ejerens valg **B** – ingen ændring i app-konfigurationen. Efter upload besvares eksportkontrol manuelt i App Store Connect (appen bruger kun standard-HTTPS via iOS → fritaget; ejerens vurdering). Skal gøres for hver build, før den kan testes.

### Tillæg 2026-12-04 (eftermiddag): build A med lokale credentials (valg A)

**Gate 1, nye punkter** (alle skal være ✅ før builden; trin i `20-build-a-hjemme.md` på RC-branchen):

| # | Kriterium | Evidens | Ansvarlig | Status |
|---|---|---|---|---|
| 1.22 | **Lokale credentials valgt (A)** og konfigureret: `staging-a` har `credentialsSource: "local"`, `distribution: store`, domæne `fci-staging.replit.app`, test-save-flag og sandbox `true` | RC `d33e6e6`, `eas.json`; `check-test-save-build.mjs --export` 200 assertions/9 exports OK (2026-12-04) | Udvikler | ✅ |
| 1.23 | **Legacy-P12 verificeret af ejeren:** `AS-Studio-macos.p12`, MAC sha1 + pbeWithSHA1And3-KeyTripleDES-CBC, fingeraftryk `CCC484A7…8A3F`, nøgle passer | Ejerens eget tjek 2026-12-04. Gentages automatisk af `check-local-signing.mjs` (20 trin D) | Ejer | ✅ (ejer) |
| 1.24 | **Ingen hemmeligheder i git:** `.gitignore` dækker `credentials*.json` (undtagen skabelonen), `*.p12/*.pfx/*.p8/*.pem/*.key/*.cer/*.crt/*.der/*.csr/*.certSigningRequest/*.mobileprovision` (også store bogstaver), `.env*` (undtagen `.env.example`), kodeords-noter, `AS-Studio-Signing/`. `check-no-signing-secrets.mjs` fejler, hvis en tracked/staged fil ligner en hemmelighed (navn eller indhold: PEM-nøgle, PKCS#12, profil, credentials-JSON) | `git check-ignore` + 22 dummy-filer usynlige for `git status`/`git add -A`; selvtest 34/34 + 8/8; reel `git add -f` af en P12 og en profil → FAIL (afprøvet); `run-checks.mjs --require-db` 42 PASS / 0 FAIL / 1 SKIP | Udvikler | ✅ |
| 1.25 | **Skabelonen er sikker og EAS-kompatibel:** `credentials.example.json` har kun pladsholdere, er ikke ignoreret, læses ikke af eas (kun `credentials.json`), og består eas-clis skema. Udfyldt med syntetiske filer accepteres den af eas-clis byggekode (`Using local iOS credentials (credentials.json)`) | Offline-test med eas-cli 27.11.0-moduler (20 testpunkter) | Udvikler | ✅ |
| 1.26 | **Ejerens handlinger før build:** (a) P12 + profil ligger i `%LOCALAPPDATA%\AS-Studio-Signing` på hjemme-PC'en (hent profilen, hvis den mangler, 20 trin E); (b) `credentials.json` lavet fra skabelonen; (c) `check-local-signing.mjs` siger "RESULTAT: alt OK"; (d) `git status` clean; (e) skriftlig "godkendt build A" med SHA (≥ `390eac2`) | 20 trin A–D | Ejer | ☐ |

**Bemærk (verificeret i eas-cli 27.11.0):** med lokale credentials tjekker eas-cli **ikke** P12-kodeordet eller om profilen hører til certifikatet; det sker først på Expos Mac. Derfor er 1.26 (c) obligatorisk. `--freeze-credentials` er uden virkning (men ufarlig) ved lokale credentials, og `EXPO_APPLE_TEAM_ID` bruges ikke i build-forløbet. Ingen Apple-login, ingen ændring af credentials i Expo eller hos Apple. P12-indholdet og kodeordet sendes til Expos byggeserver som hemmeligheder for netop denne build (som ved gemte credentials).

**Punkt 1.20 er erstattet:** der ligger nu en ASC API-nøgle (65X6PGAJ46, rolle Developer) i Expo. Upload: `eas submit --platform ios --profile staging-a --id <BUILD-ID> --non-interactive --no-auto-testflight-setup` (`21-testflight-upload.md`). Uden `--no-auto-testflight-setup` ville EAS oprette TestFlight-gruppen "Team (Expo)" og tilføje admins. **Ikke verificeret:** at Developer-rollen må uploade; fallback i 21 §5 (app-specifik adgangskode, eller ny App Manager-nøgle + tilbagekald Developer-nøglen; ejerens beslutning). Punkt 1.10 (kun interne testere) og 1.15 (build 7 ubrugt) afgøres ved upload (21 §4).

**Gate 2, henvisninger:** udfør efter `22-iphone-testplan.md` (P0/P1/P2, bygger på 02 og 05). Kobling: B1 ↔ P0-9/P0-11; B2 ↔ P0-8; B3/L1 ↔ P0-1 (backup først), P0-2; B4 ↔ P0-3; B5 ↔ P0-5; B6 ↔ P0-10, P0-12, P1-6; B9 ↔ P0-14; B11/L3 ↔ P0-7; L2 ↔ P1-10; L4/N3 (D9) ↔ P1-1, P1-2; L5 ↔ P0-6; L6 ↔ P1-11; L8/L8a ↔ P1-7; L9 ↔ P1-8; "Load test save" ↔ P0-13. Upload og eksportkontrol (valg B, manuelt i ASC) ↔ 21 §4. Gate 2 = Go kræver alle P0 OK og alle P1 kørt.
