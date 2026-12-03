# 12 – D13: hvilken kilde er build 6 (1.1.0) bygget fra?

**Til:** ejeren. **Status:** analyse af git-historikken. App Store Connect, Expo og Replit er ikke tilgået. Om hypotesen holder, afgøres af upload-tidspunktet, som du slår op i ASC (§4).
**Kort svar:** Build 6 er **tidligst** bygget fra `420e210` (Published 2026-12-01 21:03 UTC), fordi build-nummeret `"6"` først kom ind i `app.json` med `db21bb5` 7 minutter før. Konfigurationen (app.json, plugins, package.json, `.replit`, native modul) er **identisk** for alle tre mulige checkpoints. Det eneste, der adskiller dem, er **klient-JS'en fra `a4c5f4a`/`529f331`** (UMP-samtykke-refaktor og server-verificeret sponsorbonus). Den er kun med, hvis build 6 er bygget fra `72d8c66` (Published 2026-12-02 22:21 UTC).

---

## 1. Kandidat-commits på `origin/main`

Tider i UTC og i dansk tid (CET = UTC+1 i december). "Published your App"-commits er tomme checkpoint-markører, som Replit laver ved publish. Expo Launch bygger fra det publicerede checkpoint (`docs/testflight-1.0.1.md:11`).

| Commit (fuld SHA) | UTC | CET | Forfatter | Hvad | Klient-JS ændret? | Server ændret? |
|---|---|---|---|---|---|---|
| `594976b1d70a40cf6e1ccd3a6ebe0fb85c621830` | 12-01 12:33 | 13:33 | Replit Agent | **Published** | – | – |
| `93be551` | 12-01 19:18 | 20:18 | Replit Agent | RevenueCat-audit-script | nej | nej (script) |
| `b4189c8` | 12-01 20:28 | 21:28 | Replit Agent | Produktions-købsverifikation: `CashShop.tsx`, `revenueCatProducts.ts`, `shopApi.ts`, Swift-modul (`AppleStoreEnvironmentModule.swift`), **DB-skema** (webhook_events + 2 kolonner) | **ja** | ja |
| `db21bb53db018b74d4ef6e6fa5c0cfbf5f3c0881` | 12-01 20:56 | 21:56 | **sommerdk5** | `app.json`: `"buildNumber": "6"` (+1 linje) | nej | nej |
| **`420e21050c99e4b02c2a87f5753b55909ba4d2d6`** | **12-01 21:03** | **22:03** | Replit Agent | **Published** (første efter build 6-commit'en) | – | – |
| `f5baeda2eebf9756076dec892d7197d7ab7ff93e` | 12-01 21:52 | 22:52 | Replit Agent | `shop.ts` + test | **nej** | ja |
| **`9201d9d6ec408cdc1914dfebfb1b0996d28b9fa8`** | **12-01 21:57** | **22:57** | Replit Agent | **Published** | – | – |
| `a4c5f4ae02c4cceb78246ad97b176de758789a2e` | 12-02 21:24 | 22:24 | Replit Agent | **AdMob/UMP-samtykke-refaktor**: `adConsent.ts` (ny), `ads.ts`, `adPolicy.ts` (live-annoncer kræver nu også StoreKit `production`), `ads.web.ts`, `GameContext.tsx`; `shop.ts` | **ja** | ja |
| `529f33102f2c7761178d9be1f8c62c7cc8fc8b97` | 12-02 21:56 | 22:56 | Replit Agent | **Shop-API/sponsorbonus**: `SponsorMessage.tsx` (serverstatus, "Check ad-free purchase", "Retry ad privacy setup"), `InterstitialPacer.tsx` (samtykke-gate), `_layout.tsx` (API-klientens base-URL + token), genereret API-klient, `/shop/ads/status` og `/shop/ads/ad-free-claim` | **ja** | ja |
| **`72d8c667fb7092efd26aaf78ac377bb0616828b4`** | **12-02 22:21** | **23:21** | Replit Agent | **Published** (sidste publish i historikken) | – | – |
| `a39c4c2` … `f01e88e` | 12-03 00:11–00:43 | 01:11–01:43 | Claude | CI, review og rettelser (PR-grene) | (på grene) | (på grene) |
| `0cf4d7b` … `cff952c` | 12-03 06:23–06:27 | 07:23–07:27 | sommerdk5 | Merge af PR #1–#5 på GitHub. **Ingen publish bagefter** | ja | ja |

## 2. Konfiguration ved hvert kandidat-checkpoint

Sammenlignet med `git rev-parse <commit>:<sti>`. Blob-hashes er identiske for `420e210`, `9201d9d` og `72d8c66`:

| Fil | Blob | Indhold (relevant) |
|---|---|---|
| `artifacts/club-empire/app.json` | `adb8c65` (alle tre) | `version 1.1.0`, `ios.buildNumber "6"`, bundle `dk.asstudio.footballclubinc`, `supportsTablet false`, privacy manifest (UserDefaults CA92.1, FileTimestamp C617.1, SystemBootTime 35F9.1), plugins `expo-router` + `react-native-google-mobile-ads` (`iosAppId ca-app-pub-9821583598062006~3746399116`, `delayAppMeasurementInit true`, 1 SKAdNetwork-ID), `reactCompiler`, `typedRoutes` |
| `artifacts/club-empire/package.json` | `c785c96` (alle tre) | Expo ~58, RN 0.88.1, `react-native-google-mobile-ads 17.4.0`, `react-native-purchases 10.16.1`, **inkl. `expo-location` og `expo-image-picker`** (fjernes af PR #6) |
| `.replit` | `73c289e` (alle tre, og stadig på main) | `[userenv.shared]`: `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`, `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX="true"`. `[userenv.development]`: `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`, `REVENUECAT_PROJECT_ID`, `REVENUECAT_TEST_STORE_APP_ID` |
| `lib/apple-store-environment` (native modul) | `7437823` (alle tre) | uændret |
| `pnpm-lock.yaml` | `e928f8f` (alle tre) | – |
| `eas.json` | **findes ikke** i nogen commit (`git log --all -- '**/eas.json'` er tom) | Ingen EAS-profiler. Build-env kommer fra Replit/Launch |
| Klientens `EXPO_PUBLIC_*`-navne | samme sæt | `EXPO_PUBLIC_DOMAIN`, `EXPO_PUBLIC_ADMOB_LIVE_ADS`, `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX`, `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`, `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`, `EXPO_PUBLIC_REPL_ID` |

**Konklusion på config:** Ingen konfigurationsforskel kan skille hypoteserne ad. Kun JS-bundlen kan.

## 3. Hypoteser

| # | Build 6 bygget fra | Hvornår det er sandsynligt (ASC-upload, CET) | Klient-JS = |
|---|---|---|---|
| **H1** | `420e210` | upload 12-01 ca. 22:10 – 23:00 | `db21bb5` (= `b4189c8` + build-nummer) |
| **H1b** | `9201d9d` | upload 12-01 23:00 – 12-02 23:20 | **samme som H1** (`f5baeda` er kun server) |
| **H2** | `72d8c66` | upload efter 12-02 ca. 23:25 | H1 + `a4c5f4a` + `529f331` |
| H3 | Upubliceret Replit-tilstand eller commit, der aldrig er pushet til GitHub | upload efter 12-03 07:27, eller tid, der ikke passer med en publish | ukendt. Tjek `git log` i Replit-shell'en (10 §3.1) |
| H0 | Launch styrer build-numre selv (remote versioning) og ignorerer `app.json` | upload **før** 12-01 21:56 | Kan ikke afgøres fra git. Kun ASC/Expo-loggen kan |

En Launch-build tager typisk 15–60 min fra start til upload. ASC viser upload-tiden i browserens tidszone. Upload-tiden ligger derfor *efter* det checkpoint, der blev bygget.

**Mest sandsynligt ud fra git alene: H1.** Ejeren satte build-nummeret, og 7 minutter senere blev der publiceret. Det er mønsteret "forbered → publicér → Launch" (som i `testflight-1.0.1.md`). Det er dog kun en indikation. Upload-tiden afgør det.

## 4. Procedure for ejeren: match build 6 til en commit

1. **App Store Connect → Apps → Football Club Inc → TestFlight → iOS-builds → 1.1.0 → build 6.** Notér "Uploaded"-tidspunktet (inkl. tidszone). Notér også det **højeste build-nummer på tværs af alle versioner**. Det skal du bruge i 13 §3.
2. Placér tidspunktet i tabellen i §3.
3. **Bedste bevis: Expo/Launch-byggeloggen.** Har du adgang til Expo-kontoen, som Launch bruger (expo.dev → projektet → Builds), så åbn builden med version 1.1.0 / build 6. EAS-builds viser normalt **commit-hash** og starttidspunkt. Matcher hashen en af SHA'erne i §1, er sagen afgjort. *Jeg ved ikke sikkert, om Replits Launch viser commit-hash. Hvis ikke, så brug punkt 4 eller 5.*
4. **Hvis du kan hente `.ipa`-filen** (fra Launch/Expo-buildsiden, ikke fra TestFlight):
   ```bash
   mkdir -p /tmp/b6 && cd /tmp/b6 && unzip -q ~/Downloads/<build6>.ipa
   APP=$(ls -d Payload/*.app)
   plutil -p "$APP/Info.plist" | grep -E 'CFBundleVersion|CFBundleShortVersionString'     # forventet "6" / "1.1.0"
   cat "$APP/EXConstants.bundle/app.config" | head -c 600; echo                            # indlejret Expo-config (version/buildNumber)
   strings "$APP/main.jsbundle" | grep -E '\.replit\.(app|dev)' | sort -u                  # hvilken API-vært build 6 bruger
   strings "$APP/main.jsbundle" | grep -cE 'Check ad-free purchase|Retry ad privacy setup|Checking sponsor bonus availability'
   # >0  => H2 (72d8c66). 0 => H1/H1b (420e210/9201d9d)
   ```
   Der er ingen git-hash indlejret i bundlen. Koden sætter ikke nogen. Teksterne ovenfor findes kun fra `529f331`.
5. **Uden IPA: på en iPhone med build 6.** Åbn **Shop → Sponsor message** (enheden må ikke have Remove Ads):
   - Vises "Checking sponsor bonus availability…" kortvarigt, eller er der en knap "Retry ad privacy setup"/"Check ad-free purchase": **H2**.
   - Kun "Watch sponsor message" og "Test ads only…", og intet af ovenstående: **H1/H1b**.
   - Supplér med produktionsloggen i Replit (Deployments → Logs) i det minut, du åbner skærmen: `GET /api/shop/ads/status` fra enheden betyder H2. Det endpoint findes ikke i H1-klienten.
6. Notér resultatet i 06 §10 (rækken "Build 6 kilde").

## 5. Hvad er "nyt siden build 6" under hver hypotese

`07-nyheder-siden-testflight.md` er skrevet med baseline **H2** (`72d8c66`).

**Under H2 (`72d8c66`):** Nyhedslisten er præcis 07: PR #1–#5 (merget 12-03, efter sidste publish) + RC'en (PR #6, #9, #8, #10, #7, L1). Klient-diff `72d8c66..cff952c`: 38 filer i `artifacts/club-empire`, `lib` og `artifacts/api-server`. Lockfilen er ændret af PR #3 (`cookie-parser` fjernet).

**Under H1/H1b (`420e210`/`9201d9d`):** Alt i 07, **plus** følgende fra `a4c5f4a` + `529f331`, som testerne aldrig har set:
- **UMP/samtykke-flow omskrevet** (`adConsent.ts`, `ads.ts`). Annoncer initialiseres først, når samtykke tillader det. Ny knap **"Retry ad privacy setup"** og fejltekster ("Ad privacy settings could not be checked. Ads are paused."). Interstitials ryddes op, hvis samtykke trækkes tilbage (`InterstitialPacer.tsx`).
- **Live-annoncer kræver nu også StoreKit `production`** (`adPolicy.ts`: `liveAdsApproved(isDev, flag, storeEnvironment)`). I H1-builden var flaget alene nok. Det er en sikkerhedsforbedring, og den skal med i release notes og testes (02 §6).
- **Sponsorbonus for Remove Ads-købere verificeres på serveren** (`/api/shop/ads/status`, `/api/shop/ads/ad-free-claim`). Ny tekst: "Check ad-free purchase", "Checking sponsor bonus availability…" og "Ad removal is active, but this shop identity has not received a matching verified purchase event yet…".
- **API-klienten konfigureres med base-URL og shop-token** (`app/_layout.tsx`). Det er endnu et sted, hvor `EXPO_PUBLIC_DOMAIN` bruges (relevant for 01 R1).
- Serveren (`shop.ts`) er ændret i begge commits, men produktionsserveren kører allerede `72d8c66`, hvis det var den sidste publish. Tjek det med `curl -s -o /dev/null -w '%{http_code}' https://club-empire.replit.app/api/shop/ads/status` (401 = ja, 404 = ældre).

**Under H0/H3:** Det kan ikke afgøres fra git. Brug §4 punkt 3–5. Indtil det er afgjort, så test som under H1 (det bredeste sæt), dvs. 02 §6 fuldt ud.

## 6. Konsekvenser for 1.2.0

- **Build-nummer:** uanset hypotese skal build A have et nummer **større end det højeste i ASC på tværs af alle versioner** (13 §3). Build 6 er ikke nødvendigvis det højeste. H0 betyder, at Launch kan have uploadet andre numre.
- **Opgraderingstest (enhed U, 02 §1 / 05 §13):** Brug en enhed, der kører den faktiske build 6. Under H1 er saven den samme, men annonce-/samtykkestien er ny. Notér hypotesen i testarket.
- **API-værten i build 6** (§4 punkt 4) bekræfter, om eksisterende TestFlight-installationer taler med `club-empire.replit.app`. Det er forudsætningen for R11 (legacy-session-adoption) i 01.
