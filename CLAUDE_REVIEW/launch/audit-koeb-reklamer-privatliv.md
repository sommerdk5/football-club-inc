# Audit: køb, reklamer og privatliv – `claude/batch2-candidate` (kun læst)

**Dato:** 6.12.2026. **Commit:** `claude/batch2-candidate` @ `f8a3bd9`. Den indeholder `claude/batch2-candidate-v2` (`afa832c`), `claude/launch-fixes` (`ae950a2`) og `claude/tfa-build-prep`.
**Metode:** kodelæsning. `node scripts/run-checks.mjs --skip-shop` gav **72 passed, 0 failed, 1 skipped** (capture-office-baseline, med vilje) og 1 pending (save-roundtrip, venter på TF1). Der blev også kørt en offline `expo config --type introspect` med det foreslåede `production`-miljø (se `indsendelse.md` §3). Intet blev ændret i grenen, og der var ingen netværkskald til Expo, Apple, staging eller produktion.
**Sammenligningsgrundlag:** `c758910` (grundlaget for launch-fixes). `git diff c758910 f8a3bd9 -- artifacts/api-server lib` er **tom**, så serveren og DB-skemaet er uændrede i batch 2.

**Alvorlighed:** HIGH = blokerer indsendelse eller kan give afvisning eller tab af penge. MEDIUM = skal løses før produktionsbuildet. LOW = kendt og accepteret, men skal dokumenteres. INFO = kontrolleret og OK.

## Resumé

| ID | Alvor | Emne | Kort |
|---|---|---|---|
| H-1 | **HIGH** | Privatliv | Linket til privatlivspolitikken i appen er bag flaget `settings.privacyPolicy`, som er OFF i `tf-a`. Produktionsbuildet **skal** have flaget ON, og politikken skal være udgivet før buildet |
| M-1 | MEDIUM | Køb / min-version | `app.json` står stadig på 1.2.0 (7). 2.0.0 kommer kun fra profilens `FCI_APP_VERSION`. Mangler den i `production`, sender appen 1.2.0, og lås 5 blokerer alle live-køb |
| M-2 | MEDIUM | Reklamer / køb | Der er ingen check af en `production`-profil. Glemmes `EXPO_PUBLIC_ADMOB_LIVE_ADS=true`, kører App Store-binæren med testannoncer for altid. Ingen fjernkontakt kan ændre det |
| L-1 | LOW | Reklamer | App Review kører i sandbox og ser derfor Googles "Test Ad". Det er tilsigtet og forklaret i `review-notes.md` §1 |
| L-2 | LOW | Privatliv | "Ad privacy choices" findes kun i Shop → Sponsor message og kun, når UMP kræver det. Ejeren har godkendt placeringen, og politikken skal nævne den |
| I-1…I-8 | INFO | – | De fem låse, restore, G-rating, samtykke, Remove Ads, test/live-skift, kill-switch, save-eksport og skrift er kontrolleret uden fund |

Ingen fund i koden er HIGH. H-1 handler om **konfiguration og rækkefølge**, ikke om en kodefejl.

---

## Køb

**I-1 De fem produktionslåse er intakte (INFO).** `artifacts/api-server/src/routes/shop.ts:288-307` `productionPurchaseGate` ser sådan ud:
1. `ENABLE_APPLE_PRODUCTION_PURCHASES !== 'true'` → `flag_off` (l. 293)
2. ingen `REVENUECAT_PRODUCTION_WEBHOOK_SECRET` → `webhook_secret_missing` (l. 294-296)
3. ingen aktiveringspost → `not_activated` (l. 297-298)
4. ingen verificeret Production-webhook → `webhook_unverified` (l. 299-302)
5. app-version < `min_app_version` → `update_required` (l. 303-305)

Quote-afvisningen før betaling er på l. 318. Ingen af filerne er ændret i batch 2.

**I-2 Min-version 2.0.0 (INFO, men se M-1).** Klienten sender `x-club-empire-app-version` = `Constants.expoConfig.version` (`components/shopApi.ts:65-66, 89`). Med `tf-a` eller det foreslåede `production`-miljø giver `app.config.js` `releaseVersion()` version `2.0.0`. Det er verificeret offline: `version=2.0.0`, `CFBundleShortVersionString=2.0.0`, `buildNumber=9`. `shop:activation activate --min-version 2.0.0` lukker dermed 1.1.0 (sender intet header) og 1.2.0 ude.

**M-1 (MEDIUM) Versionen afhænger af profilens env.** `app.json` har `"version": "1.2.0"` og `"buildNumber": "7"`. Uden `FCI_APP_VERSION` og `FCI_IOS_BUILD_NUMBER` i profilen bygges 1.2.0 (7). Det har to følger: (a) buildet kan ikke vælges til version 2.0.0 i App Store Connect, og (b) hvis det alligevel sendes ind som 1.2.0, giver lås 5 `update_required` for **alle** live-køb, når aktiveringen bruger `--min-version 2.0.0`.
**Løsning:** `production`-profilen skal have `FCI_APP_VERSION=2.0.0` og `FCI_IOS_BUILD_NUMBER=9`, som i udkastet i `indsendelse.md` §3. Alternativt hæves `app.json` til 2.0.0. Tjek i trin P-7: én linje med `version=2.0.0 buildNumber=9`.

**I-3 Restore purchases kan nås (INFO).** `components/CashShop.tsx:624-633` ("Restore purchases", `testID="restore-purchases"`). Shoppen åbnes fra **Business → Club shop** (`app/(tabs)/business.tsx:49`), og med `nav.shopFromBalance` også fra kassebeløbet i HUD'en (`components/navShell.ts` `SHOP_ROUTE` → `/business?tab=shop`). `nav.tabsV2` beholder Business-fanen (`PART_A_TABS`). Knapperne er kun ændret med `raw` (WP06b-typografi).

**I-4 Prisvisning (INFO).** "≈ N min of income" (`shop.minutesOfIncome`, `game/shop/incomeEstimate.ts`) vises kun. Den bekræftede quote før købet er stadig bindende (`CashShop.tsx:68-70`). Apple-prisen kommer fra StoreKit (`localizedStorePrice`).

## Reklamer

**I-5 G-rating og samtykke (INFO).**
- `components/ads.ts:50` har `maxAdContentRating: G`, `tagForChildDirectedTreatment: false` og `tagForUnderAgeOfConsent: false`. Det er fastlåst af `game/adContentRating.check.ts` (PASS).
- SDK'en initialiseres (`initializeAds`) kun i `consentPreparer`, efter at UMP `gatherConsent()` har givet `canRequestAds: true` (`ads.ts:62-77`), eller efter "Ad privacy choices" (`ads.ts:97-115`).
- Interstitials kræver `canRequest.current` (`components/InterstitialPacer.tsx:95, 127`), og den sponsorerede annonce kræver samtykke (`SponsorMessage.tsx:49, 69`). **Ingen annoncer før samtykke.** Alle annonceforespørgsler er ikke-personaliserede (`ads.ts:13`).

**I-6 Skift mellem live og test (INFO).** `getLiveAdsEnabled()` (`ads.ts:118-131`) og `liveAdsApproved()` (`adPolicy.ts:26-32`) kræver tre ting: `!__DEV__`, `EXPO_PUBLIC_ADMOB_LIVE_ADS==='true'` ved buildtid og StoreKit-miljøet `production` ved kørsel. Ellers bruges Googles testenheder (`adUnitsFor`). "Test ads only …" skjules i et produktionsbuild (`isProductionBuild` / `showTestAdsNotice`, `adPolicy.ts:40-54`, `game/testAdsNotice.check.ts` PASS). I TF-A (staging-domæne, intet live-flag) vises teksten, som den skal.

**M-2 (MEDIUM) Produktionsprofilen er ikke vagtbeskyttet.** Test-save og interne flag er blokeret: verificeret offline, `production` med `EXPO_PUBLIC_ENABLE_TEST_SAVE_IMPORT=true` → `[test-save guard]`-fejl, og med `save.exportInternal` → `[feature-flag guard]`-fejl. **Ingen** check kræver derimod, at en `production`-profil har:
- `EXPO_PUBLIC_DOMAIN` = præcis `club-empire.replit.app`
- `EXPO_PUBLIC_ADMOB_LIVE_ADS=true`
- ingen `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`
- ikke `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=false`
- `FCI_APP_VERSION=2.0.0`

En fejl her kan ikke rettes eksternt. Live-annoncer er kompileret ind (ingen kill-switch for annoncer, A-BEV-03), og med sandbox `false` kan App Review ikke købe.
**Løsning:** PR'en, der tilføjer profilen, får en check `game/production-profile.check.ts` efter mønstret fra `tfa-profile.check.ts`. Indtil da gælder den manuelle kontrol i `indsendelse.md` P-7.

**I-7 Remove Ads respekteres (INFO).**
- Interstitial: ved `adFree` nulstilles tælleren, og en forudindlæst annonce ryddes (`InterstitialPacer.tsx:75-77, 91-94`). `interstitialDecision` får også `adFree`.
- Sponsor message: reklamefri ejere får bonus via "collect" uden annonce (`SponsorMessage.tsx`, uændret ud over notice-linjen).
- "Test ads only" vises ikke ved `adFree`.

**L-1 (LOW) App Review ser testannoncer.** Reviewere kører i sandbox, så `liveAdsApproved` er `false`, og der vises Googles testenheder med mærket "Test Ad". Det er tilsigtet (ingen ugyldig trafik på live-enheder) og forklaret i `review-notes.md` §1 og §3.6. Der skal ikke gøres noget.

## Privatliv: matcher indsamlingen `privacy.md`?

Grundlaget er `privacy.md` §1–§2: shop-wallet med tilfældigt `ce_<UUID>`, køb via RevenueCat, AdMob/UMP ikke-personaliseret, `/api/healthz?clock=`, intet analytics- eller crash-SDK og ingen ATT.

**I-8 Ingen nye data fra Part A (INFO).**
- **Netværk:** i diffen `c758910..f8a3bd9` (app-kode uden fixtures og checks) er der **ingen** nye `fetch(`, `XMLHttpRequest`, Share, Clipboard eller fil-API'er. Det eneste nye eksterne kald er `Linking.openURL(PRIVACY_POLICY_URL)` (`app/(tabs)/more.tsx`, bag `settings.privacyPolicy`). Det åbner Safari og sender intet fra appen.
- **Flag og kill-switch:** flag sættes ved buildtid (`EXPO_PUBLIC_FCI_FLAGS`). `applyKillSwitch()` findes (`game/contracts/featureFlags.ts:131, 177`), men har **ingen kalder** i appen, og serveren har intet endpoint (serveren er uændret). Der er altså intet kill-switch-kald og ingen data. Hvis det senere kobles på, sender det ifølge forslaget kun `appVersion` (`CLAUDE_REVIEW/impl/wp04-privatliv.md`). Så skal `privacy.md` §1.1 opdateres.
- **Save-eksport og -import:** `game/save/transfer.ts` er kun med i D7-test-builds. `context/saveImport.ts:15-17` er `null`, medmindre test-save-flaget, guard `passed` og et domæne ≠ `club-empire.replit.app` alle er til stede. Der er ingen UI og ingen share sheet. Eksporten udelader identifikatorer (`SAVE_EXPORT_FORBIDDEN_FIELDS`, `game/contracts/privacy.ts`), og `save-exportimport.check` er PASS. `save.exportInternal` afvises i produktion (verificeret).
- **Lokalt lager:** nye nøgler til save-kopier, backup og karantæne (`game/save/copies.ts`) samt sektionen `clk`. Alt ligger kun på enheden og er dækket af politikkens §1 ("Information stored on your device").
- **Skrift:** Big Shoulders er bundtet (`assets/fonts/BigShoulders-Bold.ttf`, OFL) og hentes ikke over nettet (`app/_layout.tsx:38-46`).
- **Manifest:** `app.json` `privacyManifests` er uændret (`NSPrivacyTracking: false`). Det er fastlåst af `contracts-flags.check`. `usesNonExemptEncryption: false` (verificeret: `ITSAppUsesNonExemptEncryption=false`).

**H-1 (HIGH) Linket til privatlivspolitikken i appen skal være ON i produktion.** Apple Guideline 5.1.1(i) kræver et link både i App Store Connect og et sted i appen, hvor det er let at finde. I koden findes linket kun bag `settings.privacyPolicy` (`navShell.ts` `sectionsFor`, Settings bag tandhjulet). Flaget er OFF i `tf-a` med vilje, fordi siden stadig er et udkast (`game/contracts/privacy.ts:5-7`). Hvis produktionsbuildet bygges uden flaget, eller før politikken er udgivet, er der risiko for afvisning, eller linket peger på et udkast.
**Løsning (rækkefølge i `indsendelse.md`):**
1. Ejeren udgiver politikken (`privacy.md` §4) på `https://as-studio.dk/footballclubinc/privacy.html`. **Det er siden, appen er kodet til. Bekræft den eksakte sti, før du udgiver.**
2. Derefter bygges med `settings.privacyPolicy` i flaglisten.
3. Samme URL bruges i App Store Connect → App Privacy.

**L-2 (LOW) Placeringen af "Ad privacy choices".** Knappen findes kun i Shop → Sponsor message og vises kun, når UMP melder `privacyOptionsRequired` (`SponsorMessage.tsx:283-291`). Ejeren har godkendt placeringen (`privacy.md` §0 nr. 5). Politikkens §3 skal nævne netop denne vej. Det gør den i udkastet.

---

## Gennemført test / antagelser

- **Kørt:**
  - `node scripts/run-checks.mjs --skip-shop` på `f8a3bd9`: 72 PASS, 0 FAIL, 1 SKIP og 1 PENDING (typecheck er inkluderet).
  - Offline `expo config --type introspect` med det foreslåede `production`-miljø: `2.0.0 / 9 / dk.asstudio.footballclubinc / CFBundleDisplayName "FC Inc." / ITSAppUsesNonExemptEncryption=false`.
  - Begge negative guard-tests fejler som forventet.
  - Arbejdstræet er stadig rent.
- **Ikke kørt:** shop-integrationstesten (kræver DB, `--skip-shop`) og en rigtig EAS-build. Intet er afprøvet på en iPhone.
- **Antagelse:** at EAS bruger profilens `env` til `app.config.js`. Det er det samme som i 30 §4 og afprøvet for `tf-a` via expo.dev, når TF-A bygges.
