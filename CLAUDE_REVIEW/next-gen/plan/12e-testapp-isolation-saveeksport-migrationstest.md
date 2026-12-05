# Plan 12e – "FC Inc. Test": isolation, staging-genbrug, save-eksport/-import og tidlig migrationstest

**Status:** teknisk undersøgelse. Ejeren har godkendt plan/12d som arbejdsmodel den 5. dec. 2026.

**Afgrænsning:**
- Der er **ikke oprettet** apps, produkter, certifikater eller servere.
- Der er ikke ændret noget i App Store Connect, RevenueCat eller AdMob.
- Build A (`390eac2`) er urørt.
- Save-eksport/-import er **ikke en godkendt brugerfunktion**.

**Mærker:**
- **[V]** = verificeret i koden (fil:linje fra RC-kilden `390eac2`).
- **[S]** = skøn.
- **[U]** = uafklaret; skal afklares før oprettelse.

---

## 1. Hvad koden allerede giver os [V]

| Forhold | Fund | Kilde |
|---|---|---|
| Serveren accepterer kun køb fra to RevenueCat-apps | Apple-appen `app70ace5ecfe` og **Test Store**-appen `appd12e54454b`. Andre app-ID'er ignoreres | `api-server/src/routes/shop.ts:43-44, 379-388, 1527-1534` |
| Produktionskøb kræver App Store + Apple-appen | `PRODUCTION` accepteres kun med `store=APP_STORE` og `app70ace5ecfe`. **Test Store kan aldrig blive produktion** | `shop.ts:384-386` |
| Produktionskøb har fem uafhængige spærrer | Flag `ENABLE_APPLE_PRODUCTION_PURCHASES`, produktions-webhook-secret, aktivering i DB, verificeret webhook-sundhed og mindste app-version | `shop.ts:277-306` |
| Wallets er bundet til ét miljø | Sandbox-events krediterer aldrig en PRODUCTION-wallet og omvendt. Bindingen sker på serveren ud fra den verificerede event, aldrig fra klienten | `shop.ts:190-206, 1600, 1656` |
| Test Store i klienten | Findes i dag kun i `__DEV__` med `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`. Teksten siger "never charge real money" | `club-empire/components/CashShop.tsx:53, 184-189, 559` |
| Rigtige annoncer kræver tre ting | Ikke-DEV, `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` og App Store-miljø. Ellers bruges demo-enheder | `club-empire/components/ads.ts:117-131` |
| Spillet kræver ikke server | Uret falder tilbage til enhedens tid, hvis serveren ikke svarer | `club-empire/components/gameClock.ts:1-2` |
| Saves | Ligger lokalt i appens egen lagring (iOS adskiller pr. bundle-ID). Testsave-**import** findes bag D7-vagten. **Ingen eksport** | `game/savePersistence.ts`, `app.config.js`, `testSaveBuildPolicy.js` |
| Staging | `fci-staging.replit.app` har egen database og er godkendt med $1,50/dag, $9 i alt og **nedlukning senest 31.12.2026** | `testflight/04-go-no-go.md` 1.14/1.16 |

## 2. Isolation i "FC Inc. Test"

| Område | Løsning | Ny opsætning hos tredjepart? |
|---|---|---|
| **Bundle-ID** | Nyt, fx `dk.asstudio.footballclubinc.test`, med visningsnavnet **"FC Inc. Test"** | Ja: nyt App ID + app-post i App Store Connect (kun intern TestFlight, aldrig indsendt). Kræver godkendelse |
| **Lokale saves** | Adskilt automatisk af iOS pr. bundle-ID. Testappen kan hverken læse eller skrive den rigtige apps save | Nej |
| **Testdata** | Kun syntetiske saves, korpus, ejerens eksporterede kopier (§4) og sandbox-/Test Store-wallets | Nej |
| **Betalinger** | **Kun RevenueCat Test Store** (simulerede køb, aldrig rigtige penge). Buildet indeholder **ingen iOS RevenueCat-nøgle** (`appl_…`), så StoreKit aldrig bruges. Testappen får **ingen IAP-produkter** i App Store Connect | Nej, hvis den eksisterende Test Store-app genbruges [U: bekræft at Test Store-appen har alle 5 pengepakker + Remove Ads] |
| **RevenueCat-konfiguration** | Den eksisterende konfiguration ændres ikke. Testappen bruger den eksisterende Test Store-app; der oprettes ingen ny Apple-app i RevenueCat | Nej |
| **Server og wallets** | Kun staging-domænet. Wallets bindes SANDBOX af serveren. Produktionsdomænet `club-empire.replit.app` afvises af byggevagten | Nej (se §3) |
| **Reklamer** | Googles officielle **demo**-app-ID og demo-enheder. `EXPO_PUBLIC_ADMOB_LIVE_ADS` er forbudt i testvarianten. Den eksisterende AdMob-konfiguration røres ikke | Nej |
| **Ikon** | Samme motiv med tydelig diagonal **TEST**-banner og afvigende baggrund, så det ikke kan forveksles på hjemmeskærmen | Nej |

### Garanti mod rigtige køb og produktionsdata (fem uafhængige lag)

1. **Byggevagt** (som D7): testvarianten fejler ved build, hvis noget af følgende er sat:
   - en `appl_`-nøgle;
   - `EXPO_PUBLIC_ADMOB_LIVE_ADS`;
   - produktionsdomænet;
   - et andet bundle-ID end test-ID'et.
2. **Ingen StoreKit-nøgle** i buildet. Appen kan ikke starte et Apple-køb.
3. **Ingen produkter** på testappens App Store-post. Selv en fejlkonfiguration har intet at sælge.
4. **Serveren** godkender aldrig Test Store som PRODUCTION (`shop.ts:384-386`), uanset klienten.
5. **Kun staging-domæne**. Produktionsserver og -database kan ikke nås via appens konfiguration.

## 3. Kan stagingserveren genbruges?

**Teknisk: ja [V].** Test Store-events og sandbox-wallets understøttes allerede, og databasen er adskilt fra produktionen.

**Begrænsning:** staging er kun godkendt til og med 31.12.2026 med $9 i alt. TF1 (januar) ligger efter den frist.

Replit har ingen grænse pr. projekt, kun en kontobred grænse, der kan stoppe produktionen (04-go-no-go 1.16).

| Model | Indhold | Omkostning [S] | Vurdering |
|---|---|---|---|
| **S0** – uden server | Testappen spiller fuldt offline-kompatibelt. Shoppen viser "test-shop ikke tilgængelig" | 0 | Dækker alt spil, design og migration, men ikke køb |
| **S1** – kort stagingvindue | Den **eksisterende** `fci-staging` publiceres kun i købstestvinduer (2–4 dage pr. TestFlight) og afpubliceres bagefter. Samme database, samme stopregel ($1,50/dag) | ≈ $0,5–2 pr. vindue; ≈ $3–8 i alt for TF1–TF5 | **Anbefalet** sammen med S0. Kræver ny godkendelse af periode og budget efter 31.12 |
| **S2** – staging kører hele tiden | Som i dag, forlænget til foråret | ≈ $3–9 pr. 4 uger; ≈ $12–35 i alt | Unødvendigt; spillet kræver ikke server |
| **S3** – ny server | – | Ny omkostning | Frarådes |

**Anbefaling:** S0 + S1.
- Staging afpubliceres senest 31.12 som aftalt.
- Den genpubliceres kun efter særskilt godkendelse af hvert købstestvindue.

**Mindre serverændring [S]:** wallets fra testappen markeres med klientvariant, så de kan skelnes fra Build A-data i logs. Det sker bag flag, og produktionslogikken ændres ikke.

## 4. Sikker save-eksport og -import (teknisk undersøgelse)

**Formål:** udvikling, migrationstest og fremtidig fejlfinding. Ikke en godkendt brugerfunktion.

| Del | Forslag |
|---|---|
| Format | JSON-kuvert: `format`, `schemaVersion`, `appVersion`, `bundleVariant`, `createdAt`, `sha256` af indholdet og selve save'et. Maks. 400 KB |
| **Udelades altid** | Shop-sessionstokens, wallet-ID, RevenueCat App User ID, clawback-/købsledger og andre identifikatorer. Eksporten indeholder kun spillets tilstand, ingen personoplysninger og intet, der kan bruges til at overtage en wallet |
| Transport | iOS' delingsark som fil (AirDrop, Filer, mail), kun på ejerens/spillerens initiativ. **Ingen upload til server.** Ingen automatisk deling |
| Eksport | Testappen: altid. Rigtig app: kun i interne builds bag flag (fx skjult i indstillinger). I produktionsbuilds slås den først til, hvis ejeren senere godkender den som funktion |
| Import | **Kun i testappen** og D7-vagtede testbuilds. Aldrig i produktionsbuilds (forhindrer snyd ved at rulle penge tilbage eller kopiere en anden spillers klub) |
| Sikkerhed ved import | Checksum (opdager fejl, ikke manipulation). Skemavalidering via den eksisterende `parseSave`. Migration via den normale kæde. Det nuværende save gemmes automatisk som backup før import. Køb krediteres aldrig fra en importeret fil, kun fra serveren |
| Placering i planen | Del A (WP02 save-fundament), fordi den er uafhængig af del B og gør migrationstest billigere |
| Omkostning | ≈ 2–4 udviklerdage [S]; ingen eksterne omkostninger |

**Gevinst:** ejeren kan eksportere sit rigtige save fra en intern build af den rigtige app og importere en kopi i "FC Inc. Test". Så kan hver ny testbuild afprøves på ejerens egen klub uden risiko for originalen.

## 5. Plan for tidligere, kontrolleret migrationstest med det oprindelige bundle-ID

**Princip:**
- Den rigtige opdateringsvej (TestFlight/App Store-opdatering oven på eksisterende data) testes allerede fra TF1, ikke først ved TF5.
- Testen køres først på en sekundær enhed, eller med en verificeret backup, før den rører ejerens daglige telefon.

| Trin | Hvornår | Hvad | Enhed og sikkerhedsnet |
|---|---|---|---|
| **M0** | Løbende fra implementeringsstart | Automatisk: 1.2.0-tur-retur, korpus (syntetiske saves, Build A-saves, golden), idempotens og afbrudt migration | CI, ingen enhed |
| **M1** | Ved TF1 | Ekstra intern build **"TF1-orig"** på det oprindelige bundle-ID med staging-profil (som Build A) og eksport slået til. Forløb: Build A med save → opdatér til TF1-orig → kontrollér save → geninstallér Build A fra TestFlight → kontrollér at 1.2.0 stadig læser save'et (tur-retur) → eksportér save til testappen | **Sekundær iPhone foretrukket.** Ellers ejerens telefon efter verificeret iCloud-backup og eksport af save |
| **M2** | Ved TF3 (den store migration, WP12) | Som M1 med "TF3-orig", på ejerens eksporterede save og Build A-saves. Køres to gange (idempotens), også med afbrydelse | Sekundær iPhone. Ejerens kopi testes i testappen først |
| **M3** | Ved TF5 | Endelig RC på det oprindelige bundle-ID med rigtige produkter i sandbox | Som M1, derefter ejerens daglige telefon |

**Bemærkninger:**
- Hver "-orig"-build er **en ekstra build** og kræver særskilt build-godkendelse (2 ekstra builds ud over TF1–TF5) [S].
- **TestFlight-builds udløber efter 90 dage [S].** Build A (1.2.0 build 7) skal derfor stadig kunne installeres ved M2, ellers skal 1.2.0 genbygges uændret. Tidspunktet for upload kontrolleres i App Store Connect (læseadgang).
- -orig-builds bruger staging-profilen. Produktionskøb er spærret af serverens fem lag, og live-annoncer er slået fra.

## 6. Omkostninger og afklaringer før noget oprettes

| Punkt | Forventet | Status |
|---|---|---|
| Nyt App ID, provisioning-profil og app-post | 0 kr.; det eksisterende distributionscertifikat genbruges, intet slettes eller tilbagekaldes, øvrige apps påvirkes ikke | [S] |
| RevenueCat | 0 kr.; eksisterende Test Store-app genbruges, ingen konfigurationsændring | [U] bekræft produkterne i Test Store (kun læsning) |
| AdMob | 0 kr.; Googles demo-ID'er | [S] |
| Builds: TF1–TF4 i testappen (4) + TF1-orig og TF3-orig (2) + TF5 (1) = 7 builds plus eventuelle rettelsesbuilds | Afhænger af, hvor og hvordan der bygges (EAS-plan/kvote) | [U] ejeren aflæser EAS-plan og forbrug |
| Staging | S0 + S1 ≈ $3–8 i alt i perioden | [S], kræver ny budgetgodkendelse efter 31.12 |
| Sekundær iPhone | 0 kr. hvis ejeren har en ældre iPhone; ellers fravælg og brug backup-modellen | Ejerens valg |

**Næste afklaringer (kun læsning, ingen oprettelse):**
1. Ejeren aflæser EAS-plan og buildkvote.
2. Ejeren bekræfter Test Store-produkterne i RevenueCat.
3. Ejeren tjekker Build A's uploaddato i TestFlight.
4. Ejeren oplyser, om der findes en sekundær iPhone.
