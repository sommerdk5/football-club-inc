# 04 – Go/No-go: TestFlight-build med PR #6, #7, #8, #9 og #10

**Beslutningstager og eneste sign-off:** ejeren (sommerdk5).
Ingen agent, inklusive denne, kan give go. Agenter kan kun levere evidens. Tre beslutninger skal træffes hver for sig, i denne rækkefølge:

1. **Gate 1: Må build A bygges og distribueres til interne TestFlight-testere?** (isoleret mod staging)
2. **Gate 2: Er build A testet godkendt?** (resultatet af `02-testflight-tjekliste.md`)
3. **Gate 3: Må build B (release-kandidat mod produktion) laves, og må produktionsflagene ændres?** (uden for denne plan, men kriterierne står i §4)

---

## 1. Gate 1: før build A bygges

Alle punkter skal være ✅. Ét ❌ betyder **no-go**.

| # | Kriterium | Evidens | Ansvarlig | Status |
|---|---|---|---|---|
| 1.1 | PR #6, #8, #9, #10 og #7 er sammenflettet på én build-branch. **Konflikten #8 × #9/#10 i `app/(tabs)/index.tsx` er løst**, så rescue-prisen følger tick'et (R9) | Branch/commit-SHA, diff af `index.tsx` | Udvikler | ☐ |
| 1.2 | `pnpm test --require-db` er grønt på den sammenflettede branch (inkl. `softlock`, `save-compat` G, `gameStore`, `shopSync`, `shopCredit`, *payments integrity*). Kun `capture-office-baseline` er SKIP (`docs/skipped-tests.md`) | CI-run-link | Udvikler | ☐ |
| 1.3 | `pnpm run check:migrations` er grønt | CI | Udvikler | ☐ |
| 1.4 | `expo config --type introspect` på den sammenflettede branch viser **ingen** `NSLocation*`, `NSCamera*`, `NSMicrophone*`, `NSPhotoLibrary*` eller `NSMotion*` | Udskrift | Udvikler | ☐ |
| 1.5 | Staging-API er oppe med egen DB, `ENABLE_APPLE_PRODUCTION_PURCHASES` er unset, der er en ny webhook-hemmelighed, og `/shop/status` giver `sandboxCreditsAccepted:true` (03 §1) | curl-output, `SELECT current_database()` ≠ produktion | Ejer/drift | ☐ |
| 1.6 | RevenueCats sandbox-webhook leverer til staging med `cancellation`/`refund_reversed` (03 §3). "Send test event" giver `test:true` | Screenshot af svaret (uden hemmelighed) | Ejer | ☐ |
| 1.7 | Build-env: `EXPO_PUBLIC_DOMAIN=<staging>`, `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true`, `EXPO_PUBLIC_ADMOB_LIVE_ADS` unset (01 §4) | Ejerens bekræftelse fra Launch-env | Ejer | ☐ |
| 1.8 | Build-nummer er højere end det højeste uploadede (01 §1). `app.json` ændres kun af ejeren | ASC → TestFlight | Ejer | ☐ |
| 1.9 | Launch-destinationen er den eksisterende app `6840331126` / `dk.asstudio.footballclubinc` ("Use existing") | Screenshot | Ejer | ☐ |
| 1.10 | Kun **interne** TestFlight-testere. Ingen ekstern gruppe, intet indsendt til Beta App Review | ASC | Ejer | ☐ |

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
| B8 | Med gaten slået til på staging krediterer sandbox **ikke** (`ignored`, log `sandbox_event_on_production_server`) | 8.6 |
| B9 | Ingen crash i hele testen (TestFlight → Crashes = 0 for build A) | Alle |
| B10 | Redningsrekrut-knappen opdaterer sig selv, når cooldown udløber eller kassen falder (integration #8 × #9) | 4.4–4.6 |
| B11 | Spillet kan spilles fuldt offline, og ShopSync fejler stille | 9.5, 11.1–11.3 |

### 2.2 Ikke-blokerende (kan accepteres af ejeren med en note)

| # | Kriterium | Tjekliste |
|---|---|---|
| N1 | FPS/varme er mindst lige så god som den forrige build på stor save | 3.1–3.4 |
| N2 | VoiceOver/Dynamic Type har ingen **nye** problemer i forhold til den forrige build. Eksisterende fund noteres | 10.x |
| N3 | Interstitial-pacing er uændret (hver 2. senior-kamp, 4 s idle) | 6.6 |
| N4 | Rebalance-oplevelsen for klubber midt i forløbet ("går baglæns") er acceptabel. Ellers kræver det tekst i release notes | 5.3 |
| N5 | ShopSync-periodik (~12 min) og offline-backoff fungerer | 9.4, 9.6 |
| N6 | Refusionsmisbrugs-flaget (2 refusioner / 90 dage): **N/A**, hvis det ikke er i builden (ikke implementeret på `ed01e13`) | 8.5 |

### 2.3 Kendte forhold, der **ikke** er fejl i build A

- Enhed U viser en shop-fejl (401), fordi produktions-sessionen ikke findes på staging (R8, tjekliste 1.8/9.8).
- Remove Ads genaktiveres ved shopåbning efter et **syntetisk** refusions-event (tjekliste 8.4.2).
- Køb, der blev ignoreret under gate-testen, krediteres ikke senere (tjekliste 8.6.4).

## 3. Hvad der **ikke** kan testes fra dette container-miljø

Intet af nedenstående er forsøgt eller påstået bestået af en agent:

| Område | Hvorfor ikke | Hvem/hvordan |
|---|---|---|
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
| `pnpm test` på den sammenflettede kode | Er ikke kørt i dette arbejde. Kun konfliktfriheden er tjekket med `git merge-tree` (#6, #8 og #7 fletter rent, #9/#10 konflikter med #8 i én fil) | CI efter 1.1 |

## 4. Gate 3: kriterier før build B / live (til orientering)

Ikke en del af build A, men den isolerede test **dækker dem ikke**:

1. Produktions-API'et kører PR #7, og migrationen `0001` er kørt **før** backend-deployet (`payments-migration-runbook.md` §2). `/shop/status` på produktion: `schemaReady:true`.
2. Produktions-webhook i RevenueCat med en **separat** `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` (`production-payments-readiness.md` trin 2–3).
3. `ENABLE_APPLE_PRODUCTION_PURCHASES=true` på produktion **før** nogen build med produktionsdomænet distribueres via TestFlight. Ellers krediterer TestFlight-sandbox-køb produktions-DB'en (R2).
4. Build B: `EXPO_PUBLIC_DOMAIN=<produktion>`, `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` (ejerbeslutning). Strategien for `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` under App Review er besluttet (09-app-store F-01, kritisk).
5. Røgtest af build B på TestFlight **uden** at forvente kreditering: shoppen er i `apple_sandbox`, køb giver `ignored` på produktion (og det må testes med højst ét billigt køb, hvis ejeren tillader det). Annoncer er stadig "Test Ad" (sandbox-receipt), og live-units må ikke vises på TestFlight.
6. App Store-blokkere fra 09-app-store: privatlivslink i appen (F-03) og test-/sandbox-tekster i release (F-04).
7. Alle enheder, der har brugt build A, har slettet appen (R8).

## 5. Underskrift

| Gate | Beslutning (Go / No-go / Go med forbehold) | Forbehold | Dato | Ejer |
|---|---|---|---|---|
| Gate 1: build A må bygges | | | | |
| Gate 2: build A godkendt | | | | |
| Gate 3: build B / produktionsflag | | | | |
