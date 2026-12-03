# 16 – Forbind repoet med Expo (EAS), så build 7 kan laves sikkert

**Til:** ejeren. **Dato:** 2026-12-03. **Branch:** `claude/release-candidate-1.2.0`.
**Status (opdateret 2026-12-03, anden runde):** Du har godkendt ændringen i §5, og den er nu **lavet** i `app.json` (egen commit på RC-branchen, se §5). Der er stadig **ikke** kørt `eas build`, `eas submit`, `eas init`, `eas credentials` eller `eas login`. Ingen Expo-, Apple-, Replit- eller RevenueCat-konto er rørt. `eas.json` er ikke ændret.
**Nyt:** §10 forklarer, hvordan du genbruger et af dine tre eksisterende Apple-certifikater, **uden** at tilbagekalde noget. Trin-for-trin fra din Windows-PC står i [18-windows-build-guide.md](18-windows-build-guide.md).
**Nyt (tredje runde):** Din egen undersøgelse viser, at nøglerne **ikke** ligger i dine Expo-konti eller i Repl'et, men hos Replit. Planen for **dit eget certifikat** (uden tilbagekaldelse) står i [19-egen-signering.md](19-egen-signering.md). Den erstatter §10.4–10.6 for dit tilfælde.

**Kort fortalt:**
1. Repoet **er nu koblet** til dit Expo-projekt: `app.json` har `owner: kimsommers-team`, `slug: football-club-inc` og `projectId 7d603f09-…` (§5).
2. Navne-fejlen (§1.2) er løst. Ændringen ændrer **intet** for spillerne (§2).
3. **Vigtigst nu: certifikatet (§10).** Din Apple-konto har allerede 3 distributionscertifikater af typen "iOS Distribution". Expo oplyser 3 som maksimum (Apple selv oplyser intet tal, se [19 §2](19-egen-signering.md)). EAS må **ikke** lave et nyt (EAS laver netop typen "iOS Distribution"), og du må **ikke** tilbagekalde et. Den private nøgle ligger hos Replit og kan ikke hentes (din undersøgelse). Vejen frem er derfor dit **eget "Apple Distribution"-certifikat**, som du laver på din PC: [19](19-egen-signering.md). Det gør du, **før** du bygger.
4. Byg fra **din egen computer** (Mac, Windows eller Linux), ikke fra Replit-Shell'en (§3).
5. Uden et ekstra trin bliver build 7 en opdatering af **den samme app**: samme bundle-id, samme App Store Connect-app, saves bevares.

---

## 1. Hvordan kobles repoet til et Expo-projekt?

### 1.1 Hvad der skal stå i `app.json`

| Felt | Hvad det er | Nu | Skal være |
|---|---|---|---|
| `expo.extra.eas.projectId` | Projektets faste ID (en lang UUID) i Expo | **mangler** | ID'et fra expo.dev → `football-club-inc` → Project settings |
| `expo.owner` | Expo-kontoen, der ejer projektet | **mangler** | `kimsommers-team` (anbefalet, se nedenfor) |
| `expo.slug` | Projektets korte navn i Expo | `club-empire` | Skal være **det samme** som Expo-projektets slug |

**Verificeret i EAS CLI's kildekode** (`eas-cli` 27.11.0 fra npm, fil `build/commandUtils/context/contextUtils/getProjectIdAsync.js` og `build/project/projectInitialization.js`; hentet med `npm pack`, ikke kørt):

- **Uden `projectId`:** Første `eas build` spørger, om projektet skal kobles. Den slår op (eller **opretter**) et projekt med kontonavnet og **`slug` fra `app.json`**, altså `club-empire`. Den vil **ikke** finde `football-club-inc` af sig selv. Med flere konti spørger den: "Which account should own this project?". Er `owner` sat, bruges den konto uden spørgsmål.
- **Med `projectId`:** EAS kontrollerer, at projektets ejer = `owner` (hvis sat) og projektets slug = `slug`. Ellers stopper den med:
  `Project config: Slug for project identified by "extra.eas.projectId" (football-club-inc) does not match the "slug" field (club-empire).`
- **`eas init --id <ID>`** skriver `extra.eas.projectId`. Mangler `owner`, skriver den også `owner` (projektets konto). Er `slug` forskellig, spørger den "Do you wish to overwrite it?". Siger du ja, ændrer den `slug` i `app.json` til `football-club-inc`. Siger du nej: "Aborting". Med `--non-interactive` stopper den med en fejl ("Use --force flag to overwrite").
- **`owner` er ikke påkrævet** i Expo SDK 53 og nyere (koden tjekker kun for SDK < 53). Projektet er SDK 58 (`expo` 58.0.26 i `node_modules`). Jeg anbefaler alligevel `owner`, så en build aldrig havner i en forkert konto.
- **Vores `app.config.js`** er en funktion, der sender `app.json` videre. `@expo/config` 58.0.13 (`build/Config.js`, `modifyConfigAsync`) skriver i det tilfælde ændringen **direkte i `app.json`**. Så `eas init` vil kunne skrive filen selv. Vi foreslår dog, at vi laver ændringen som en almindelig commit (§5), så du ikke skal køre `eas init`.

Officielle kilder:
- `eas init --id`: "Links to the EAS project with the given ID", `--force` kan "overwrite any existing project ID" ([docs.expo.dev/eas/cli](https://docs.expo.dev/eas/cli/)).
- `slug`: "A URL-friendly name for your project that is unique across your account". `owner`: "The name of the Expo account that owns the project" ([docs.expo.dev/versions/latest/config/app](https://docs.expo.dev/versions/latest/config/app/)).
- Selve slug-fejlen står ikke på en officiel docs-side, jeg kunne finde. Den står i kildekoden ovenfor og er beskrevet i Expo-forummet ([forums.expo.dev/t/slug-does-not-match-issue/69204](https://forums.expo.dev/t/slug-does-not-match-issue/69204), ikke-officiel).

### 1.2 Slug-forskellen: fejl, og hvad er den sikre løsning?

**Ja, det er en fejl**, så snart `projectId` for `football-club-inc` står i `app.json`, mens `slug` er `club-empire`. Builden starter slet ikke.

| Løsning | Hvad sker der | Anbefaling |
|---|---|---|
| **A. Ret `slug` til `football-club-inc` i `app.json`** og kobl til dit eksisterende projekt | Ét projekt i Expo, samme navn som appen. Mulige eksisterende credentials i projektet genbruges (§4) | **Anbefalet** |
| B. Behold `slug: club-empire` og lad EAS oprette et **nyt** projekt `@kimsommers-team/club-empire` | To projekter i din konto. `football-club-inc` bliver ikke brugt. Ingen credentials genbruges fra `football-club-inc` | Kun hvis du vil holde `football-club-inc` til Replit Launch |

**Bemærk:** "Football Club Inc" skrevet som slug bliver netop `football-club-inc`. Det tyder på, at projektet blev oprettet ud fra appens **navn** (fx af Replit Launch eller af dig på expo.dev), ikke ud fra `app.json`. Det er en **antagelse**. Tjek det i §4 trin 2.

## 2. Ændrer `slug` noget for appen eller spillerne? Nej.

| Spørgsmål | Svar | Kilde |
|---|---|---|
| Bundle-id | Uændret: `ios.bundleIdentifier` = `dk.asstudio.footballclubinc`. Den er et **separat** felt. "`ios.bundleIdentifier` identifies the app on the Apple App Store" | `app.json`; [docs.expo.dev/build-reference/build-configuration](https://docs.expo.dev/build-reference/build-configuration/) |
| iOS-native konfiguration | Expo's iOS-opsætning bruger **ikke** `slug`. Ingen forekomst af `.slug` i `@expo/config-plugins` 58.0.14 eller `@expo/prebuild-config` 58.0.21. Xcode-projektnavnet kommer fra `name` | `node_modules` (grep) |
| Saves | Gemmes i AsyncStorage under faste nøgler, fx `club-empire/save/v1` (`game/savePersistence.ts:12`), `club-empire/ads/ad-free/v1` (`components/adState.ts:4`), `club-empire/shop/sessions/v2` (`game/shopSessionCore.ts:36`). Nøglerne er skrevet direkte i koden og kommer ikke fra `slug`. Appen bruger ikke SecureStore eller Keychain | Repo-kode |
| Deep links | `scheme` er sit eget felt (`"club-empire"`) og ændres ikke. Appens kode læser ikke `slug` (kun `Constants.expoConfig?.version` i `shopApi.ts:66`). `expo-linking` og `expo-router` bruger ikke `.slug` (grep) | Repo-kode, `node_modules` |
| Eksisterende installationer | Ikke berørt. En opdatering med samme bundle-id er den samme app på telefonen (§6) | – |

## 3. Hvorfra skal builden startes?

| Mulighed | Hvad | Vurdering |
|---|---|---|
| **(a) Din egen computer** med Node.js: ren `git clone` af RC-branchen, `npx eas-cli build …` fra `artifacts/club-empire` | Selve iOS-builden kører på Expos Mac-maskiner i skyen ("iOS builds run on macOS runners hosted in Expo's macOS cloud", [docs.expo.dev/build/introduction](https://docs.expo.dev/build/introduction/)). Din computer behøver ikke være en Mac | **Anbefalet.** Enkelt, og du er selv til stede, når Apple beder om login og tofaktorkode |
| (a') Replit-Shell'en (staging-Repl'et) | Som (a), men i Replit | **Frarådes.** Ifølge Replits egne docs understøttes EAS CLI og EAS Build ikke på Replit ([docs.replit.com/features/artifact-types/building-mobile-apps](https://docs.replit.com/features/artifact-types/building-mobile-apps.md): "EAS CLI and EAS Build are not supported on Replit", læst direkte i 3. runde). 15 §3 nævner Shell'en som mulighed; brug din computer i stedet |
| (b) Expo's GitHub-integration ("Build from GitHub") | Expo henter koden direkte fra GitHub | **Ikke nu.** Krav ([docs.expo.dev/build/building-from-github](https://docs.expo.dev/build/building-from-github/)): én vellykket build fra egen maskine først; `image` sat i hver profil i `eas.json`; Expo GitHub-appen installeres af en Owner/Admin på Expo-kontoen; en Expo-bruger med koblet GitHub-konto med adgang til repoet; og **"Only GitHub organization repositories can be linked to Expo organizations"**. Dit repo ligger på en personlig GitHub-konto (`sommerdk5`), og `kimsommers-team` ligner en Expo-organisation. Så det virker måske slet ikke. Om det er med i Free-planen, står der ikke |
| (c) Replit Launch | Som build 6 | Kan **ikke** bygge build A med "Load test save" (sikringen stopper builden, 15 §1). Kan bruges til en build A **uden** test-save, men så uden profilen `staging-a` |

## 4. Trin for trin (det du klikker og kører, i rækkefølge)

> Trin 1–4 er kun at **kigge**. Intet bliver oprettet eller ændret. Fra trin 6 kræves "godkendt build A" (04 Gate 1).

**Trin 1. Expo-kontoen** (expo.dev, log ind):
1. Klik på kontonavnet øverst til venstre. Skriv ned, hvilke konti du har (fx `kimsommers-team` og evt. en personlig konto).
2. Vælg `kimsommers-team` → **Projects**. Hvilke projekter findes?

**Trin 2. Projektet `football-club-inc`:**
1. Åbn det → **Builds**. Står der en iOS-build **1.1.0 (6)** fra 1. december ca. 21–22 UTC? Skriv ja/nej.
2. **Project settings** (eller Overview): skriv **Project ID** (lang UUID) og **slug** ned.
3. Hvis builds ikke ses her, så kig i de andre konti fra trin 1 efter en build 1.1.0 (6).

*Hvorfor:* Ifølge Replits docs bygger Launch på Expos servere, og man vælger "Use existing" eller opretter et Expo-projekt med navn og slug undervejs ([docs.replit.com/build/mobile-upload-ios](https://docs.replit.com/build/mobile-upload-ios.md), læst direkte i 3. runde). Din Expo-konto viser **0 builds brugt** i december, men build 6 blev lavet **1. december**. Så enten tæller Launch-builds ikke med i din kvote, eller også blev build 6 bygget i en **anden** Expo-konto (fx en, Replit styrer). Det ved vi ikke. Trin 2 afgør det.

**Trin 3. Certifikater:**
1. expo.dev → `football-club-inc` → **Credentials** → iOS → `dk.asstudio.footballclubinc`. Står der et *Distribution Certificate* og en *Provisioning Profile*? Skriv udløbsdato ned (ikke filer eller kodeord).
2. developer.apple.com → Certificates, Identifiers & Profiles → **Certificates**. Hvor mange med typen **Distribution** / **Apple Distribution** findes der? (**Maks 3 pr. Apple-konto**, [docs.expo.dev/app-signing/app-credentials](https://docs.expo.dev/app-signing/app-credentials/).)
3. Slet eller tilbagekald **intet**.

**Trin 4. Send os:** Project ID, slug, konto, svar fra trin 2.1 og 3 (antal certifikater). Vi laver så commit'en i §5 på RC-branchen og kører testene igen.

**Trin 5. Afgør Replit-kreditterne** (17 §1), før staging oprettes. Staging-serveren er nødvendig, før build A kan bygges (15 §2).

**Trin 6. (Kun efter "godkendt build A".) Byg fra din computer:**
```bash
git clone --branch claude/release-candidate-1.2.0 https://github.com/sommerdk5/football-club-inc.git fci-build
cd fci-build
git rev-parse HEAD                    # == den godkendte SHA
corepack enable && pnpm install --frozen-lockfile
cd artifacts/club-empire
grep -n '"slug"\|"owner"\|"projectId"\|"buildNumber"\|"version"' app.json   # football-club-inc / kimsommers-team / <ID> / 7 / 1.2.0
grep -n 'EXPO_PUBLIC_DOMAIN' eas.json                                         # dit staging-domæne
npx eas-cli login                                                             # din Expo-konto
npx eas-cli build --platform ios --profile staging-a                          # KØR IKKE FØR GODKENDELSE
```
Når EAS spørger:
- **"Do you want to log in to your Apple account?"** → Ja (du får en tofaktorkode).
- **Distribution certificate:** **Opdateret – se §10.** Du har allerede 3 certifikater (maksimum ifølge Expo). Svar derfor **aldrig** ja til at generere et nyt. Følg beslutningstræet i §10.4 og [19 §3](19-egen-signering.md).
- **"Maximum number of Distribution Certificates"** → **STOP** (tryk Ctrl+C). Tilbagekald intet nu. Skriv til os. EAS skriver, at det er uden bivirkninger for App Store-builds. Men det certifikat, Replit Launch bruger, kan ligge blandt dem, og Apples hjælpeside siger (nu læst direkte: [certificates-overview](https://developer.apple.com/help/account/certificates/certificates-overview)), at builds, der er uploadet men ikke sendt til review, kan blive markeret "Invalid Binary". Build 6 er sådan en build.
- **Push Notifications:** spørgsmålet kommer sandsynligvis slet ikke (EAS spørger kun, når `expo-notifications` er installeret; verificeret i `eas-cli` 27.11.0, `IosCredentialsProvider.js`). Kommer det: svar **No**. Appen bruger ikke push (`expo-notifications` er ikke i `package.json`). Push-nøgler er begrænset til 2 pr. konto, og at tilbagekalde en har bivirkninger (samme kilde).
- **"Which account should own this project?"** skal ikke komme, når `owner` står i `app.json`. Kommer den alligevel: STOP og tjek, at du er på RC-SHA'en.

**Trin 7. (Kun efter godkendelse.) Upload til TestFlight:**
```bash
npx eas-cli submit --platform ios --profile staging-a --latest   # KØR IKKE FØR GODKENDELSE
```
`eas.json` har allerede `ascAppId: "6840331126"` (din eksisterende app). Første gang spørger `eas submit` efter dit Apple-ID og et login. Alternativt kan der bruges en **App Store Connect API-nøgle** (anbefalet af Expo til automatisering). Den kan oprettes via `eas credentials` eller angives med `ascApiKeyPath`/`ascApiKeyIssuerId`/`ascApiKeyId` i `eas.json` ([docs.expo.dev/submit/ios](https://docs.expo.dev/submit/ios/)). For én manuel upload er Apple-ID-login det enkleste. En API-nøgle er en ny adgang til din Apple-konto, så den kræver din beslutning.

## 5. Config-ændringen (**lavet** efter din godkendelse)

**Lavet 2026-12-03** som én commit på RC-branchen (`9223e3a`, "Link app to Expo project kimsommers-team/football-club-inc"). Kun de tre felter nedenfor er ændret. Kontrolleret bagefter:
- `app.config.js` sender felterne uændret videre: `npx expo config --type public` viser `slug football-club-inc`, `owner kimsommers-team`, `extra.eas.projectId 7d603f09-ae69-4ba3-9e46-22ea68f3f4f1`, `scheme club-empire`, bundle-id `dk.asstudio.footballclubinc`, version `1.2.0`, buildNumber `7`.
- Intet i repoet afhænger af `slug: "club-empire"` (søgt i alle filer i git). Det eneste andet sted, ordet `slug` står, er en separat test-app (`scripts/screenshot-harness/template/app.json`). `club-empire` findes stadig som `scheme` (uændret), som mappenavn, som pakkenavn `@workspace/club-empire`, som produktions-domænet `club-empire.replit.app` og i gemme-nøglerne (`club-empire/save/v1` m.fl.). Alle er skrevet direkte i koden og har intet med `slug` at gøre.
- Appens kode læser kun `Constants.expoConfig?.version` (ikke `slug`).
- Tests efter ændringen: `pnpm typecheck` (ok), `node scripts/check-test-save-build.mjs` (191 kontroller ok), `pnpm test` (40 ok, 0 fejl, 2 sprunget over: database-testen uden Postgres og en historisk fixture-generator, som begge springes over med vilje).

Ændringen:

```diff
--- a/artifacts/club-empire/app.json
+++ b/artifacts/club-empire/app.json
@@
   "expo": {
     "name": "Football Club Inc",
-    "slug": "club-empire",
+    "slug": "football-club-inc",
+    "owner": "kimsommers-team",
     "version": "1.2.0",
@@
     "experiments": {
       "typedRoutes": true,
       "reactCompiler": true
-    }
+    },
+    "extra": {
+      "eas": {
+        "projectId": "7d603f09-ae69-4ba3-9e46-22ea68f3f4f1"
+      }
+    }
   }
 }
```

Ikke ændret: `name`, `scheme` (`club-empire`), `ios.bundleIdentifier`, `version`, `ios.buildNumber`, AdMob-plugin'et (`iosAppId ca-app-pub-9821583598062006~3746399116`), privacy manifest. `eas.json` behøver ingen ændring for mulighed (a). For mulighed (b) skulle der tilføjes `"image": "latest"` i profilen. Det gør vi ikke nu.

Desuden er `.gitignore` udvidet med `credentials.json`, `*.p12`, `*.mobileprovision` og `*.p8`, så en certifikatfil aldrig kan komme med i git ved en fejl (§10.3). EAS bruger `.gitignore` til at vælge, hvilke filer der sendes til byggeserveren.

**Risiko efter koblingen – Replit Launch til build B (kun vurdering):**
- Launch er et Expo-produkt. Replits Expo-pakke `create-launch` 0.4.1 (i `node_modules`, læst, ikke kørt) logger ind med en **Expo-brugers session** (`REPLIT_EXPO_SESSION_SECRET` i `package.json` → `dev`-scriptet), pakker projektet og sender det til Expos server. Hvad serveren derefter gør med `owner`/`projectId`/`slug`, står ikke i pakken.
- Ifølge Replits docs vælger man i Launch et Expo-projekt ("Use existing") eller opretter et ([docs.replit.com/build/mobile-upload-ios](https://docs.replit.com/build/mobile-upload-ios.md); **verificeret** i 3. runde. Hvilken Expo-konto Launch bruger, står ikke i docs; spørg Replit, se [19 §6](19-egen-signering.md)).
- **Vurdering:** Vælger du i Launch **samme** konto og projekt (`kimsommers-team` / `football-club-inc`), passer det med `app.json`, og det bør virke. Vælger Launch en **anden** konto eller et andet projekt, vil EAS' egne kontroller (verificeret i `eas-cli`) stoppe med "Slug/Owner … does not match", medmindre Launch selv overskriver felterne. Det er **ikke verificeret**.
- **Anbefaling:** Byg også build B med EAS fra din PC (ny profil `production` uden test-save-flag, kræver godkendelse). Så bruges samme certifikat og samme vej som build A.

## 6. Det her forbliver det samme (opdatering af den samme app)

| Hvad | Hvorfor det er uændret | Kilde |
|---|---|---|
| Samme app i App Store | Bundle-id `dk.asstudio.footballclubinc` og ASC-app `6840331126` (`eas.json` → `submit.staging-a.ios.ascAppId`) | Repo |
| Saves | AsyncStorage ligger i appens egen mappe på telefonen. En opdatering med samme bundle-id beholder den (almindelig iOS-adfærd, ikke slået op i Apples docs i dag). Testes alligevel i build A: 04 L1 / 05 §13 | Repo-kode + test |
| RevenueCat | Samme `appl_…`-nøgle i `eas.json` og `.replit` (testen tjekker, at de er ens, 15 §1). RevenueCat-appen er knyttet til bundle-id'et, ikke til Expo | Repo |
| AdMob | `iosAppId` i `app.json` er uændret | Repo |
| Build-nummer | 7 > 6 (seneste upload). `appVersionSource: local`, `autoIncrement: false`, så kun `app.json` bestemmer | Repo; tjek i ASC, at 7 ikke er brugt (04 1.8) |
| Nyt certifikat/profil | Påvirker ikke appen i App Store eller brugerne. Profiler "tied to the distribution certificate" og udløber efter 12 mdr. uden effekt i produktion | [docs.expo.dev/app-signing/app-credentials](https://docs.expo.dev/app-signing/app-credentials/) |

## 7. Det må du **ikke**

- Ændre `ios.bundleIdentifier` (så bliver det en **ny** app, og spillerne mister deres saves). Ifølge Replits docs får Launch også fejl ved næste App Store-publish, hvis bundle-id'et ændres.
- Tilbagekalde eller slette certifikater, provisioning profiles eller push-nøgler i Apple Developer eller med `eas credentials`, uden at tjekke med os først. `eas credentials` sletter kun hos Expo, ikke hos Apple (samme kilde).
- Vælge "Push Notifications: Yes" eller generere en push-nøgle.
- Køre `eas build` med `--non-interactive` eller `--auto-submit` første gang (du skal se spørgsmålene).
- Køre `eas init --force` (overskriver uden at spørge).
- Bygge med en anden profil end `staging-a` til build A, eller fra en checkout med ændringer (`git status` skal være tom).
- Bruge et build-nummer igen, heller ikke efter en fejlet build. 7 er brugt, når den først er uploadet.
- Sende build A til ekstern test eller Beta App Review.

## 8. Expo Free-plan: hvad betyder den her?

| Forhold | Hvad vi ved | Kilde |
|---|---|---|
| Antal builds | **15 iOS + 15 Android pr. måned, 0 brugt** | Din oplysning (expo.dev/pricing kunne ikke åbnes herfra) |
| Prioritet | Free = "a limited quantity of low-priority builds". Forvent kø, især i spidsbelastning | [docs.expo.dev/billing/plans](https://docs.expo.dev/billing/plans/) |
| Når kvoten er brugt | "new builds are unavailable until the quota resets on the first day of the next calendar month". Ingen ekstraregning på Free | [docs.expo.dev/billing/faq](https://docs.expo.dev/billing/faq/) |
| Tidsgrænse | En build, der varer længere end planens grænse, bliver annulleret. Selve grænsen står på pricing-siden, som jeg ikke kunne åbne | [docs.expo.dev/build-reference/limitations](https://docs.expo.dev/build-reference/limitations/) |
| Ventende builds | Maks 50 i kø pr. platform | samme |
| Upload | App Store-indsendelse er med i Free (din oplysning). `eas submit` uploader, og builden ses i TestFlight efter ca. 10–15 min | [docs.expo.dev/submit/ios](https://docs.expo.dev/submit/ios/) |

Build A (7) + build B (8) + et par fejlede forsøg ligger langt under 15.

## 9. Verificeret eller antaget?

| Påstand | Status |
|---|---|
| Slug-fejl, `owner`-tjek, hvad `eas init --id` skriver | **Verificeret** i `eas-cli` 27.11.0 (kildekode) |
| `eas init` skriver i `app.json` trods `app.config.js` | **Verificeret** i `@expo/config` 58.0.13 (kildekode) |
| `slug` påvirker ikke bundle-id, saves eller scheme | **Verificeret** i repo-kode og `node_modules` |
| Certifikatgrænse (3), push-nøgle (2), ingen effekt på App Store-appen | **Verificeret**: docs.expo.dev |
| GitHub-integrationens krav | **Verificeret**: docs.expo.dev. Om Free-planen har den: **ukendt** |
| EAS CLI understøttes ikke på Replit; Launch bygger på Expos servere og vælger/opretter certifikater | **Verificeret** (3. runde): docs.replit.com/features/artifact-types/building-mobile-apps og /build/mobile-upload-ios (se 19) |
| "Invalid Binary" ved tilbagekaldt certifikat for uploadede, ikke-indsendte builds | **Verificeret** (3. runde): developer.apple.com/help/account/certificates/certificates-overview (se 19 §2 spm. 4) |
| Apple oplyser et tal for grænsen; grænsen gælder Apple Distribution og iOS Distribution tilsammen | **Ikke verificeret**: Apple oplyser intet tal (kun Expo siger 3). Se 19 §2 spm. 1–2 |
| EAS genererer certifikattypen "iOS Distribution" (IOS_DISTRIBUTION), men godtager også "Apple Distribution" fra en .p12 | **Verificeret** i `eas-cli` 27.11.0 (`distributionCertificate.js`), se 19 |
| Hvilken Expo-konto build 6 blev bygget i; om der findes credentials | **Ukendt.** Afgøres af §4 trin 2–3 |
| 15 builds/md. | Din oplysning, ikke verificeret |
| EAS tilbyder kun certifikater, der ligger i **samme Expo-konto** som projektet (`kimsommers-team`) | **Verificeret** i `eas-cli` 27.11.0 (`SetUpDistributionCertificate.js`: `getDistributionCertificatesForAccountAsync(app.account)`) |
| Ved maks-grænsen viser EAS en liste "Select certificates to revoke" | **Verificeret** i `eas-cli` 27.11.0 (`DistributionCertificateUtils.js`) |
| En ny provisioning profile oprettes kun for vores bundle-id og sletter ikke andre profiler i Apple | **Verificeret** i `eas-cli` 27.11.0 (`provisioningProfile.js`, `createProvisioningProfileAsync`) |
| Replit Launch bygger i den Expo-konto, du vælger i Launch | `create-launch` 0.4.1 bruger en Expo-session (verificeret). Hvilken konto build 6 brugte: **ukendt** |

## 10. Certifikatet: genbrug et af de tre, du allerede har (ingen tilbagekaldelse)

> **Status 2026-12-03 (aften):** Genbrug af et af de tre er **opgivet** (nøglerne ligger hos Replit). Du har i stedet lavet dit **eget Apple Distribution-certifikat** og uploadet det + en ny App Store-profil til `kimsommers-team` / `football-club-inc`. Se **§10.8** og [19 §9](19-egen-signering.md). §10.1–10.7 er baggrund.

### 10.1 Situationen, helt enkelt

- Et **distributionscertifikat** er Apples "underskrift" på din app. Det består af to dele: et **offentligt certifikat** (det, du ser på developer.apple.com) og en **privat nøgle** (en hemmelig fil). Uden den private nøgle kan certifikatet **ikke** bruges til at bygge.
- Din Apple-konto har allerede **3** certifikater (udløber 17., 18. og 28. nov. 2027). Ifølge **Expo** er det maksimum: "You can have a maximum of 3 distribution certificates associated with your Apple Developer account" ([docs.expo.dev/app-signing/app-credentials](https://docs.expo.dev/app-signing/app-credentials/)). Apple selv oplyser intet tal, og om typen "Apple Distribution" tælles med, er uvist ([19 §2](19-egen-signering.md)).
- Certifikatet hører til **hele Apple-kontoen**, ikke til én app: "a single certificate can be used with any number of apps" og "The distribution certificate is all about you, the developer, and not about any particular app" (samme kilde). Apple: "Distribution certificates belong to the team" ([developer.apple.com/help/account/certificates/certificates-overview](https://developer.apple.com/help/account/certificates/certificates-overview)).
- **Derfor:** at **genbruge** et certifikat til Football Club Inc er helt ufarligt for dine andre apps. At **tilbagekalde** et kan derimod ramme alle apps, der bygges med det (§10.6).
- Projektet `football-club-inc` har ingen builds og ingen credentials endnu (din oplysning). Build 6 blev bygget af Replit Launch den 1. dec. Launch bygger på Expos servere og logger ind med en **Expo-konto** (§5). Vi troede derfor, at den private nøgle lå i en Expo-konto. **Opdatering:** din undersøgelse fandt ingen credentials i dine to Expo-konti (personlig + `kimsommers-team`) eller i Repl'et; Replit ser ud til at gemme nøglerne i sin egen infrastruktur uden eksport. Se [19](19-egen-signering.md).

### 10.2 Hvor kan de private nøgler ligge?

| Hvor certifikatet blev lavet | Hvor den private nøgle så ligger | Hvordan du ser det |
|---|---|---|
| **Af EAS/Expo** (fx via Replit Launch eller `eas build`) | Hos Expo, gemt på **kontoen**, der ejede projektet (personlig konto, `kimsommers-team`, eller en konto Replit oprettede for dig). Expo: "Where needed, they will be stored on Expo servers" og "these credentials will be re-used" ([docs.expo.dev/app-signing/managed-credentials](https://docs.expo.dev/app-signing/managed-credentials/)) | expo.dev → vælg kontoen øverst til venstre → **Settings → Credentials** (konto-niveau). Eller: projekt → **Credentials** → iOS |
| **På en Mac** (Xcode eller Nøglering) | I Nøgleringen (Keychain) på den Mac. Kan eksporteres som `.p12` | Mac: Nøglering → "Mine certifikater" → "Apple Distribution: …" med en trekant/nøgle under |
| **På developer.apple.com med en CSR-fil** | Der, hvor CSR-filen blev lavet (den Mac/PC/det værktøj) | Kun den, der lavede CSR'en, ved det |

**Gæt (ikke verificeret):** Alle tre er lavet i november 2026, i samme periode som builds 1.0.0, 1.0.1 og 1.1.0 via Replit Launch. Det tyder på, at Launch/Expo lavede dem, måske ét pr. forsøg, og måske i forskellige Expo-konti eller -projekter.

### 10.3 Sådan finder du ud af, hvilket certifikat er hvilket (kun kigge)

1. **developer.apple.com** → Certificates, Identifiers & Profiles → **Certificates**. Klik på hvert af de 3. Skriv ned: **udløbsdato** og det **ID**, der står sidst i adresselinjen (en kode på ~10 tegn). *(At ID'et står i adresselinjen er ikke verificeret i Apples docs; udløbsdatoen er nok til at skelne dem, da de er forskellige.)* **Klik aldrig på "Revoke".**
2. **expo.dev**: For **hver** konto, du har adgang til (personlig konto, `kimsommers-team`, og evt. en Replit-forbundet konto), åbn **Settings → Credentials** og se under iOS / Distribution Certificates. Skriv **Serial number**, **Cert ID** og **udløbsdato** ned.
3. **Match:** samme udløbsdato (og samme Cert ID) = samme certifikat. Står certifikatet hos Expo, har Expo også den private nøgle (Expo gemmer altid nøglen sammen med certifikatet; det er sådan EAS kan bygge).
4. Hvilken Expo-konto bruger Replit? Se i Replit (Publishing → App Store / Expo-forbindelsen), hvilket Expo-brugernavn der står. *(Hvor præcis det står i Replit er ikke verificeret.)*
5. I kommandolinjen kan du også se det (kun læsning): `npx eas-cli@latest credentials -p ios` i projektmappen viser projektets credentials. Se [18](18-windows-build-guide.md) trin 6 for, hvilke menupunkter er sikre.

**Kun `kimsommers-team`-kontoens certifikater bliver tilbudt i `eas build`** for dette projekt. Verificeret i `eas-cli` 27.11.0: EAS henter certifikater med `getDistributionCertificatesForAccountAsync(app.account)` og viser kun dem, der også er gyldige hos Apple (samme serienummer).

### 10.4 Beslutningstræ

```
Er et af de 3 certifikater gemt i Expo-kontoen kimsommers-team (Settings → Credentials)?
│
├─ JA ──► Byg (18). EAS spørger "Reuse this distribution certificate?" → svar Yes.
│         Færdig. Intet nyt certifikat. Intet tilbagekaldt.
│
└─ NEJ ─► Er det gemt i en ANDEN Expo-konto (din personlige / en Replit-konto)?
          │
          ├─ JA ──► Hent det derfra som fil (10.5 A), og giv det til EAS under builden
          │         ved at svare "No" til "Generate a new Apple Distribution Certificate?"
          │         og angive .p12-fil + kodeord + Team ID. Intet nyt certifikat hos Apple.
          │
          └─ NEJ / ved ikke ──► Har du (eller nogen) en .p12-fil eller en Mac med nøglen?
                    │
                    ├─ JA ──► Samme som ovenfor: svar "No" til "Generate a new…", angiv .p12.
                    │
                    └─ NEJ ──► STOP. Byg ikke. Følg 19 (eget Apple Distribution-certifikat;
                               dit tilfælde). Se også 10.6.
```

**Hvis EAS skriver "Maximum number of Distribution Certificates generated" eller viser "Select certificates to revoke":** tryk **Ctrl+C** med det samme. Vælg **intet** på listen. (Verificeret i `eas-cli` 27.11.0: trykker du bare Enter uden valg, prøver EAS igen og viser listen igen; vælger du et, tilbagekalder EAS det hos Apple med det samme.) EAS skriver selv "Distribution Certificates can be revoked with no side effects for App Store builds". Det gælder **ikke** for din situation, se 10.6.

### 10.5 Sådan genbruges certifikatet

**A. Certifikatet ligger i en anden Expo-konto end `kimsommers-team`**
- Expo har en officiel måde at hente credentials ned som fil: `eas credentials` → vælg iOS → **"credentials.json: Upload/Download credentials between EAS servers and your local json"** → **"Download credentials from EAS to credentials.json"** ([docs.expo.dev/app-signing/syncing-credentials](https://docs.expo.dev/app-signing/syncing-credentials/)). Det giver en `credentials.json` og en `.p12`-fil (med den private nøgle) plus en provisioning profile.
- **Problem:** kommandoen virker kun inde i et projekt, der tilhører **den** konto. Hvis Replit-projektet ikke findes som kode på din PC, skal en midlertidig kopi af repoet pege på det projekt (andet `owner`/`projectId`). Det er en ekstra opgave, som vi hjælper med, når vi kender kontoen og projektet. Vi har **ikke** kunnet bekræfte, om expo.dev's hjemmeside også har en download-knap (expo.dev kunne ikke åbnes herfra).
- Bagefter: i `eas build` for `kimsommers-team` svarer du **No** til "Generate a new Apple Distribution Certificate?". EAS spørger så "Path to P12 file:", "P12 password:" og "Apple Team ID:" (verificeret i `eas-cli` 27.11.0, `credentials.js`). EAS gemmer derefter certifikatet i `kimsommers-team`, så næste build bare spørger "Reuse this distribution certificate?". Hos Apple sker intet nyt, fordi certifikatet allerede findes (EAS kontrollerer serienummeret mod Apple).
- Alternativt kan filen lægges i `credentials.json` og bruges med `"credentialsSource": "local"` i `eas.json` ([docs.expo.dev/app-signing/local-credentials](https://docs.expo.dev/app-signing/local-credentials/): "Remember to add credentials.json and all of your credentials to .gitignore"). Det kræver en ændring i `eas.json` og er ikke nødvendigt; vi anbefaler .p12-svaret ovenfor.
- `.gitignore` udelukker nu `credentials.json`, `*.p12`, `*.mobileprovision` og `*.p8`. **Læg alligevel filerne uden for repo-mappen**, og del dem aldrig i chat, mail eller GitHub.

**B. Certifikatet ligger på en Mac** → Nøglering → højreklik på "Apple Distribution: …" (med nøglen) → Eksportér → `.p12` med et kodeord. Brug filen som i A. *(Standard macOS-funktion; ikke slået op i Apples docs i dag.)*

**Provisioning profile:** Projektet har ingen. EAS spørger "Generate a new Apple Provisioning Profile?" → svar **Yes**. EAS opretter så en **ny** App Store-profil hos Apple for **kun** `dk.asstudio.footballclubinc`, knyttet til det genbrugte certifikat (verificeret i `eas-cli` 27.11.0: `createProvisioningProfileAsync` opretter kun; der slettes ingen profiler hos Apple ved første opsætning). Profiler har **ingen** grænse ("Unlimited"), er "app-specific" og "revoking your app's provisioning profile will not have any effect on apps already on the App Store" ([docs.expo.dev/app-signing/app-credentials](https://docs.expo.dev/app-signing/app-credentials/)). Det tæller **ikke** med i certifikatgrænsen og rører ikke dine andre apps. Den profil, Launch brugte til build 6, bliver liggende urørt.

**Push-nøgle:** Appen har ikke `expo-notifications` (tjekket i `package.json`), så EAS spørger normalt ikke. Spørger den: **No**. (Maks 2 push-nøgler pr. konto; at tilbagekalde en stopper push for alle apps, der bruger den, samme kilde.)

### 10.6 Hvis den private nøgle ikke kan findes

**Byg ikke.** **Anbefalet nu:** lav dit eget "Apple Distribution"-certifikat med din egen nøgle og giv EAS en `.p12`: [19-egen-signering.md](19-egen-signering.md) (inkl. besked til Replit Support). Andre muligheder **uden** at tilbagekalde noget:
1. **Spørg Replit-support**, hvilken Expo-konto Launch brugte for Football Club Inc, og om certifikatet kan flyttes/downloades derfra.
2. **Spørg Expo-support** (du kan logge ind på den Expo-konto, Launch brugte), om credentials kan downloades fra kontoen.
3. **Tjek dine andre apps:** Hvis du har andre apps bygget med EAS, kan certifikatet ligge i den Expo-konto. Så kan det hentes som i 10.5 A.
4. **Vent:** Lad build 7 vente, til du har besluttet dig. Build 6 og appen i App Store påvirkes ikke af at vente.
5. **(Kun din egen, separate beslutning) Tilbagekald ét certifikat** og lad EAS lave et nyt. Det er **ikke** en del af denne plan. Konsekvenser:
   - Apps, der allerede er i App Store, påvirkes ikke: "If your Apple Developer Program membership is valid, your existing apps on the App Store won't be affected" ([developer.apple.com/help/account/certificates/certificates-overview](https://developer.apple.com/help/account/certificates/certificates-overview); den gamle adresse /support/certificates sender dertil). Expo: "Deleting a distribution certificate has no effect on any apps already on the App Store" ([docs.expo.dev/app-signing/app-credentials](https://docs.expo.dev/app-signing/app-credentials/)).
   - **Men:** "you'll no longer be able to upload new apps or updates signed with the expired or revoked certificate to App Store Connect. Builds already uploaded to App Store Connect but not yet submitted for App Review may be marked as Invalid Binary if they were signed with a revoked certificate" ([certificates-overview](https://developer.apple.com/help/account/certificates/certificates-overview), læst direkte 3. runde). Det kan ramme **build 6** (uploadet, i TestFlight) og builds af dine **andre apps**, hvis de er signeret med det certifikat. Profiler, der bruger certifikatet, holder op med at virke, og fremtidige builds (også via Replit Launch) med det certifikat fejler.
   - Om TestFlight-installationer, der allerede er på telefoner, holder op med at virke, står ikke på Apples side. **Ikke verificeret**.
   - Vælger du det en dag: tjek først hvert certifikats udløbsdato mod §10.3 og vælg et, som **ingen** app bruger. Spørg os først.

### 10.7 Kort: hvad du svarer i `eas build`

| EAS spørger | Svar |
|---|---|
| "Do you want to log in to your Apple account?" | ~~Yes~~ **Nu: No** (eller `--non-interactive`), se §10.8 |
| "Reuse this distribution certificate?" (viser Serial number/Cert ID/udløb) | **Yes**, hvis udløbsdatoen matcher et af dine 3 |
| "Generate a new Apple Distribution Certificate?" | **No** → angiv .p12-fil (fx din egen fra [19](19-egen-signering.md) §4), kodeord, Team ID. Har du ingen .p12: **Ctrl+C (STOP)**. (Yes ville lave typen "iOS Distribution" og ramme grænsen) |
| "Select the iOS distribution certificate to use…" → "[Add a new certificate]" | **Aldrig.** Vælg "[Choose another existing certificate]" eller Ctrl+C |
| "Maximum number of Distribution Certificates…" / "Select certificates to revoke" | **Ctrl+C (STOP).** Vælg intet |
| "Generate a new Apple Provisioning Profile?" | **Yes** |
| "Would you like to reuse the original profile?" | **Yes** |
| "Would you like to set up Push Notifications for your project?" | **No** |

Alle spørgsmålstekster er taget fra `eas-cli` 27.11.0's kildekode (hentet med `npm pack`, ikke kørt). En nyere version kan formulere dem lidt anderledes.

### 10.8 Status: dit eget certifikat er uploadet (2026-12-03, aften)

**Dine fakta:** eget "Apple Distribution"-certifikat (egen nøgle, lavet på Windows efter [19](19-egen-signering.md) §4) og en **ny** App Store-profil er uploadet til Expo (`kimsommers-team`, `football-club-inc`, `dk.asstudio.footballclubinc`), begge "Valid". De tre gamle certifikater er urørte. Push Key og ASC API Key er sprunget over. Expo viser "Team: None" ved certifikatet og det rigtige Team ID ved profilen.

| Spørgsmål | Svar | Status |
|---|---|---|
| Er "Team: None" en blokering? | **Nej.** `eas build` henter certifikat og profil via appens App Store-credentials, ikke via certifikatets team. Filteret for gyldige certifikater godtager et certifikat uden team. Byggeserveren får kun `.p12` + kodeord + profil | **Verificeret** (`eas-cli` 27.11.0, 19 §9.1). Årsagen (upload via expo.dev uden Team ID) er en **antagelse** |
| Kan builden lave et nyt certifikat eller vise "Select certificates to revoke"? | Ikke uden Apple-login **og** et Yes til at generere. Med `--non-interactive --freeze-credentials` er det umuligt: EAS laver/ændrer intet og stopper ved fejl | **Verificeret** (19 §9.2) |
| Skal profilen indeholde det nye certifikat? | **Ja.** EAS sammenligner SHA-1-fingeraftrykket af profilens certifikat med `.p12`'ens | **Verificeret** (`validateProvisioningProfile.js`). Tjek: 18 trin 8 / 19 §9.3 |
| Apple-login under build? | **No** (eller `--non-interactive`). Så rører EAS hverken certifikater, profiler eller capabilities hos Apple | **Verificeret** (19 §9.2); Expo: "The login is optional when the credentials are already stored in your Expo account" |
| Upload til TestFlight uden API-nøgle? | `eas submit` med **app-specifik adgangskode** (`EXPO_APPLE_APP_SPECIFIC_PASSWORD`), ingen ændring i Apple-teamet. Alternativ: API-nøgle (ny adgang i ASC, dit ja) | **Verificeret** i `eas-cli` + docs.expo.dev/submit/ios; dialogteksten med adgangskode **ikke verificeret** (18 trin 10) |

**Tilbage før build A:** tjekket i 18 trin 8; staging-beslutning A/B/C (17 §5, 04 punkt 1.16) og staging-domænet i `eas.json` (stadig `SET-STAGING-DOMAIN.invalid`); valg af upload-måde (18 trin 10); Gate 1 i 04.
