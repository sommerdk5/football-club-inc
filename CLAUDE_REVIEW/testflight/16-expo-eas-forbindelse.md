# 16 – Forbind repoet med Expo (EAS), så build 7 kan laves sikkert

**Til:** ejeren. **Dato:** 2026-12-03. **Branch:** `claude/release-candidate-1.2.0`.
**Status:** kun undersøgelse og vejledning. Der er **ikke** kørt `eas build`, `eas submit`, `eas init`, `eas credentials` eller `eas login`. Ingen Expo-, Apple-, Replit- eller RevenueCat-konto er rørt. `app.json` og `eas.json` er **ikke** ændret. Ændringerne i §5 venter på dine svar og din godkendelse.

**Kort fortalt:**
1. Repoet er **ikke** koblet til noget Expo-projekt endnu: `app.json` har hverken `owner` eller `extra.eas.projectId`.
2. **Navnene passer ikke sammen.** I `app.json` hedder projektet `club-empire` (feltet `slug`). Dit Expo-projekt hedder `football-club-inc`. EAS stopper med en fejl, hvis de to er forskellige (§1.2). Det løses med én linje i `app.json` (§5). Det ændrer **intet** for spillerne (§2).
3. Vi ved ikke, i hvilken Expo-konto Replit Launch byggede build 6, eller om dit Apple-certifikat allerede ligger hos Expo. Det tjekker du på 5 minutter (§4 trin 1–3), **før** du bygger.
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
| (a') Replit-Shell'en (staging-Repl'et) | Som (a), men i Replit | **Frarådes.** Ifølge Replits egne docs understøttes EAS CLI og EAS Build ikke på Replit ([docs.replit.com/tutorials/expo-on-replit](https://docs.replit.com/tutorials/expo-on-replit), læst via websøgning; docs.replit.com kunne ikke åbnes direkte herfra). 15 §3 nævner Shell'en som mulighed; brug din computer i stedet |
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

*Hvorfor:* Ifølge Replits docs bygger Launch på Expos servere, og man vælger "Use existing" eller opretter et Expo-projekt med navn og slug undervejs ([docs.replit.com/build/mobile-upload-ios](https://docs.replit.com/build/mobile-upload-ios), via websøgning). Din Expo-konto viser **0 builds brugt** i december, men build 6 blev lavet **1. december**. Så enten tæller Launch-builds ikke med i din kvote, eller også blev build 6 bygget i en **anden** Expo-konto (fx en, Replit styrer). Det ved vi ikke. Trin 2 afgør det.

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
- **Distribution certificate:** findes der allerede et i Expo-projektet (trin 3.1), genbruges det. Ellers vælg at **generere et nyt**. Det er normalt og påvirker **ikke** den app, der allerede er i App Store ("Deleting a distribution certificate has no effect on any apps already on the App Store", [docs.expo.dev/app-signing/app-credentials](https://docs.expo.dev/app-signing/app-credentials/)).
- **"Maximum number of Distribution Certificates"** → **STOP** (tryk Ctrl+C). Tilbagekald intet nu. Skriv til os. EAS skriver, at det er uden bivirkninger for App Store-builds. Men det certifikat, Replit Launch bruger, kan ligge blandt dem, og Apples hjælpesider siger (via websøgning, ikke åbnet direkte), at builds, der er uploadet men ikke sendt til review, kan blive markeret "Invalid Binary". Build 6 er sådan en build.
- **Push Notifications:** svar **nej**. Appen bruger ikke push (`expo-notifications` er ikke i `package.json`). Push-nøgler er begrænset til 2 pr. konto, og at tilbagekalde en har bivirkninger (samme kilde).
- **"Which account should own this project?"** skal ikke komme, når `owner` står i `app.json`. Kommer den alligevel: STOP og tjek, at du er på RC-SHA'en.

**Trin 7. (Kun efter godkendelse.) Upload til TestFlight:**
```bash
npx eas-cli submit --platform ios --profile staging-a --latest   # KØR IKKE FØR GODKENDELSE
```
`eas.json` har allerede `ascAppId: "6840331126"` (din eksisterende app). Første gang spørger `eas submit` efter dit Apple-ID og et login. Alternativt kan der bruges en **App Store Connect API-nøgle** (anbefalet af Expo til automatisering). Den kan oprettes via `eas credentials` eller angives med `ascApiKeyPath`/`ascApiKeyIssuerId`/`ascApiKeyId` i `eas.json` ([docs.expo.dev/submit/ios](https://docs.expo.dev/submit/ios/)). For én manuel upload er Apple-ID-login det enkleste. En API-nøgle er en ny adgang til din Apple-konto, så den kræver din beslutning.

## 5. Config-ændringer, der bliver nødvendige (forberedt, **ikke** lavet)

Ikke lavet, fordi Project ID'et ikke kendes endnu, og fordi `slug`-valget (§1.2) er dit. Laves som **én commit på RC-branchen** efter trin 4, efterfulgt af `pnpm typecheck` og `pnpm test` (test-save-sikringen).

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
+        "projectId": "<PROJECT-ID FRA expo.dev, trin 2.2>"
+      }
+    }
   }
 }
```

Ikke ændret: `name`, `scheme` (`club-empire`), `ios.bundleIdentifier`, `version`, `ios.buildNumber`, AdMob-plugin'et (`iosAppId ca-app-pub-9821583598062006~3746399116`), privacy manifest. `eas.json` behøver ingen ændring for mulighed (a). For mulighed (b) skulle der tilføjes `"image": "latest"` i profilen. Det gør vi ikke nu.

Vælger du løsning **B** (§1.2), ændres kun `owner` og `projectId` (`projectId` for det nye `club-empire`-projekt, som EAS selv opretter og skriver ved første build). Så laves der ingen slug-ændring.

**Risiko efter koblingen:** Bygger du senere build B med Replit Launch, og bruger Launch en **anden** Expo-konto eller et andet projekt end `kimsommers-team/football-club-inc`, kan Launch stoppe på "Owner … does not match" eller "Slug … does not match". Det kan vi ikke afprøve herfra. Så byg build B med EAS (ny profil `production` uden test-save-flag, kræver godkendelse), eller tjek Launch-flowet, før du publicerer.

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
| EAS CLI understøttes ikke på Replit; Launch bygger på Expos servere og vælger/opretter certifikater | Replits docs, **kun via websøgning** (docs.replit.com blokeret herfra) |
| "Invalid Binary" ved tilbagekaldt certifikat for uploadede, ikke-indsendte builds | Apples hjælpesider, **kun via websøgning** |
| Hvilken Expo-konto build 6 blev bygget i; om der findes credentials | **Ukendt.** Afgøres af §4 trin 2–3 |
| 15 builds/md. | Din oplysning, ikke verificeret |
