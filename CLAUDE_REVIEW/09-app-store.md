# 09 – App Store-parathed: Football Club Inc. – Idle Football Tycoon

**Version:** 1.1.0 · **iOS build:** 6 · **Bundle:** `dk.asstudio.footballclubinc` · **Apple App ID (ejeroplyst):** 6840331126 · **Review-dato:** 2026-12-03
**Rolle:** App Store Specialist · **Omfang:** kun læsning af kildekode, config og dokumentation. Ingen repo-filer er ændret, og der er ikke taget kontakt til Apple, RevenueCat eller Google/AdMob.

---

## 1. Sammenfatning

Den tekniske grund er god. Der er IAP via StoreKit/RevenueCat for al digital værdi (3.1.1 ✅), en Restore Purchases-knap ✅, non-personalised annoncer uden ATT ✅, et app-level privacy manifest ✅ og et 1024×1024-ikon uden alfa ✅. Der er dog flere forhold, der **sandsynligvis giver afvisning eller problemer ved upload/review**, hvis de ikke håndteres:

1. **Kritisk:** IAP skal kunne gennemføres af App Review. Review-buildens købsadfærd afhænger af build-env `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` og af, hvilket StoreKit-miljø (`AppTransaction.environment`) reviewerne får. Hvis appen ender i `disabled`, ser reviewer "Purchases remain disabled" og ingen købs- eller restore-knap. Det giver afvisning efter 2.1 (App Completeness) for indsendte IAP-produkter.
2. **Høj:** Det genererede Info.plist (lokal `expo config --type introspect`) indeholder **ubrugte og generiske tilladelsestekster**: Location *Always*, Motion, Camera, Microphone og Photo Library ("Allow $(PRODUCT_NAME) to access your location"). De kommer fra de ubrugte afhængigheder `expo-location` og `expo-image-picker`. Det er en 5.1.1-risiko og giver forkerte forventninger i App Privacy.
3. **Høj:** Der er **intet link til privatlivspolitikken i appen**, og politikken på `as-studio.dk` er ifølge dokumentationen stadig mærket "Draft for review before publication" (5.1.1(i)).
4. **Høj:** **Test- og sandbox-sprog** kan blive synligt i en App Store-build: "Test ads only", "Confirm test purchase", Googles "Test Ad"-annoncer og "Live purchases are paused" (2.1/2.2).
5. **Middel:** SKAdNetwork-listen indeholder kun Googles eget ID. Build-nummeret er hardcodet ("6") uden auto-increment. App Privacy-svar (data fra AdMob og RevenueCat) er ikke bekræftet.

---

## 2. Metode

- Læsning af `app.json`, `package.json`, butiks- og annoncekomponenter, `lib/apple-store-environment` (Swift), backend `routes/shop.ts`, docs og `.agents/memory`.
- **Lokal, offline kørsel** af `expo config --type introspect --json` for at se det effektive Info.plist (permissions, SKAdNetwork, ATS osv.). Det er **ikke** en native build. Den endelige IPA kan afvige, fx for ATS i release.
- Gennemgang af `PrivacyInfo.xcprivacy` i installerede Expo/RN-pakker (node_modules).
- Forsøg på at hente Googles aktuelle SKAdNetwork-liste (`developers.google.com/admob/ios/3p-skadnetworks`) **fejlede**: værten er ikke tilladt i sessionens netværk. Fuldstændigheden af listen kan derfor ikke sammenlignes ID for ID.
- **Ikke verificeret:** App Store Connect-metadata, screenshots, aldersvurdering, App Privacy-svar, produktstatus, `app-ads.txt`-hosting og crawl, AdMob-konsol. Der er ikke bygget en IPA og ikke kørt Xcode Privacy Report.

---

## 3. Tjekliste

| # | Krav / guideline | Status | Kommentar |
|---|---|:---:|---|
| 1 | 3.1.1 Digitale varer via IAP | ✅ | Cash packs (consumables) og Remove Ads (non-consumable) går kun via RevenueCat/StoreKit. Ingen eksterne betalingslinks. |
| 2 | 3.1.1 Restore for non-consumable | ✅ | "Restore purchases" findes i `CashShop.tsx:577-586` (sandbox, read-only, live). Den mangler i `disabled`-tilstand (`CashShop.tsx:419-430`), se F-01. |
| 3 | 3.1.1 Pris vises fra StoreKit | ✅ | `localizedStorePrice` bruger `priceString` (`revenueCatProducts.ts:60-68`). Manglende pris blokerer køb. |
| 4 | 3.1.2 Abonnementer | ✅ (n/a) | Ingen abonnementer. |
| 5 | 3.1.1 Lootbox-odds | ✅ (n/a) | Ingen tilfældige betalte belønninger. |
| 6 | 2.1 IAP funktionel under review | ❌/⚠️ | Afhænger af build-env og StoreKit-miljø under review (F-01). |
| 7 | 2.1/2.2 Intet test- eller beta-indhold i release | ⚠️ | Testannoncer og test-tekster hvis live-flaget ikke er sat (F-04). |
| 8 | 5.1.1(i) Privatlivspolitik i ASC **og** i appen | ❌ | Intet link i appen. Politikken er markeret "Draft" (F-03). |
| 9 | 5.1.1(ii)/(iii) Kun nødvendige permissions med præcise tekster | ❌ | Generiske location/camera/mic/photos/motion-tekster fra ubrugte moduler (F-02). |
| 10 | 5.1.1(v) Kontosletning | ✅ (n/a) | Ingen brugerkonti (anonym shop-identitet). Politikken bør forklare sletning af server-wallet. |
| 11 | 5.1.2 / ATT | ✅ ⚠️ | Kun non-personalised (`ads.ts:13`), ingen ATT-prompt, `NSPrivacyTracking=false` (`app.json:15`). Forbehold: App Privacy-svarene skal stemme med Google SDK's dataindsamling (F-06). |
| 12 | Privacy manifest (required-reason APIs) | ✅ ⚠️ | App-level: UserDefaults CA92.1, FileTimestamp C617.1, SystemBootTime 35F9.1 (`app.json:17-37`). Moduler: expo-file-system (FileTimestamp 0A2A.1/3B52.1, DiskSpace E174.1/85F4.1), expo-constants og expo-system-ui (CA92.1), async-storage (C617.1). Google Mobile Ads, UMP og RevenueCat leverer egne manifests ifølge docs. Ikke verificeret i build: kør Xcode Privacy Report. |
| 13 | App Privacy "nutrition label" i ASC | ⚠️ | Ikke verificeret. Skal dække AdMob (device ID, produktinteraktion, annoncedata, diagnostik, grov lokation) og RevenueCat (købshistorik, anonymt bruger-id). |
| 14 | SKAdNetwork | ⚠️ | Kun `cstr6suwn9.skadnetwork` (`app.json:52-54`). Google anbefaler at tilføje deres fulde tredjeparts-buyer-liste. Det giver ikke afvisning, men lavere eCPM og fill (F-07). |
| 15 | `GADApplicationIdentifier` | ✅ | `ca-app-pub-9821583598062006~3746399116` (fra plugin, set i introspect). |
| 16 | app-ads.txt | ✅ ⚠️ | Indhold i `docs/app-ads.txt` er korrekt formateret (`google.com, pub-9821583598062006, DIRECT, f08c47fec0942fa0`). Hosting på `as-studio.dk` og AdMob-crawl er **ikke verificeret af denne review**. Developer website i ASC skal være `https://as-studio.dk`. |
| 17 | Android App ID | ⚠️ | `androidAppId` er Googles test-ID `ca-app-pub-3940256099942544~3347511713` (`app.json:50`). OK så længe Android ikke udgives. Det skal udskiftes før en Android-release (F-11). |
| 18 | Aldersvurdering | ⚠️ | Annoncer max PG (`ads.ts:50`), ikke child-directed. Vurderingsspørgeskemaet i ASC (inkl. spørgsmål om annoncer og køb) er ikke verificeret. Den valgte rating skal stemme med PG-annoncer (F-09). |
| 19 | App-ikon | ✅ | `assets/images/icon.png` 1024×1024 RGB uden alfa. Expo genererer øvrige størrelser. |
| 20 | Splash/launch screen | ⚠️ | Ingen `splash` i `app.json`, så Expo-standarden bruges. Ingen afvisningsrisiko, men et kosmetisk minus (F-12). |
| 21 | Screenshots | ⚠️ | Ingen App Store-screenshots i repoet (de ligger normalt kun i ASC). Påkrævet: iPhone 6.9" (eller 6.5"). iPad er ikke påkrævet, fordi `supportsTablet: false`. Ikke verificeret i ASC. |
| 22 | Version / build-nummer | ⚠️ | `version 1.1.0`, `buildNumber "6"` hardcodet (`app.json:5, 12`). Ingen `eas.json`/autoIncrement. Doc'en siger "Do not guess a build number" (F-08). |
| 23 | Export compliance | ⚠️ | `ITSAppUsesNonExemptEncryption` er ikke sat, så der kommer et manuelt spørgsmål ved hver upload (F-10). |
| 24 | ATS | ⚠️ | Introspect viser `NSAllowsArbitraryLoads: true`. Det kan være dev-config. Tjek den byggede IPA (F-13). |
| 25 | iPad-kompatibilitet | ⚠️ | iPhone-only. Appen kører i kompatibilitetstilstand på iPad, hvor Apple ofte tester. Tjek layout. |
| 26 | Metadata (navn, undertitel, beskrivelse, support-URL, nøgleord) | ⚠️ | Findes ikke i repoet, så den er ikke verificeret. "Football Club Inc" + "Idle Football Tycoon" bør tjekkes for varemærkekonflikt med "FC"/klubnavne (4.1/5.2). Spillet bruger fiktive spillere (`docs/player-identities.md`). |
| 27 | Ingen sideloaded kode / web-gameplay | ✅ | Browser-roden er en ikke-spilbar holding page. Der bruges ingen expo-updates (ikke i autolinked moduler). |
| 28 | Sandbox-receipt-gating for live-annoncer | ✅ | Live-annoncer kun med flag **og** StoreKit `production` (`adPolicy.ts:24-30`). |

---

## 4. Fund

| ID | Severity | Fund | Fil:linje |
|---|---|---|---|
| F-01 | **Kritisk** | **IAP under App Review.** Købstilstand vælges i `selectApplePurchaseMode`: `sandbox` → `apple_sandbox` **kun hvis** `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true` er bagt ind i builden; `production` → `apple_live` kun med servergate, ellers `apple_read_only`; ellers `disabled`. App Review tester IAP i Apples sandbox. Hvilket `AppTransaction.environment` en review-installation rapporterer, er **ikke verificeret her**. Hvis review-builden mangler sandbox-flaget, eller miljøet ender som `unknown`, er shoppen `disabled` uden købs- og restore-knapper. Hvis det rapporteres som `production` uden servergate, står alle pakker som "Paused". Indsendte IAP-produkter, der ikke kan købes, giver typisk afvisning efter 2.1. | `revenueCatProducts.ts:44-52`, `CashShop.tsx:133-179, 419-430, 439-441`, `lib/apple-store-environment/ios/AppleStoreEnvironmentModule.swift:8-29` |
| F-02 | **Høj** | **Ubrugte permissions med generiske tekster.** `expo-location` og `expo-image-picker` står i `package.json`, men bruges ikke i koden (grep: 0 imports i app/components/context/game). Deres config-plugins anvendes automatisk og tilføjer `NSLocationAlways(AndWhenInUse)UsageDescription`, `NSLocationWhenInUseUsageDescription`, `NSMotionUsageDescription`, `NSCameraUsageDescription`, `NSMicrophoneUsageDescription` og `NSPhotoLibraryUsageDescription` med standardtekst. Location-API'er linkes ind i binæren. Det giver risiko for 5.1.1-afvisning ("purpose string not sufficiently descriptive" / unødvendig adgang) og forvirrer App Privacy-svarene. | `package.json` (devDependencies `expo-location`, `expo-image-picker`). Kilde: lokal introspect af Info.plist |
| F-03 | **Høj** | **Privatlivspolitik.** Der er intet link i appen (grep efter "privacy"/"as-studio" i `app/` giver 0 hits udenfor UMP). Ifølge `docs/admob-ios.md` er politikken markeret "Draft for review before publication". 5.1.1(i) kræver en link både i ASC og "easily accessible" i appen. | `app/(tabs)/more.tsx` (intet link), `docs/admob-ios.md` ("User-provided website checks") |
| F-04 | **Høj** | **Test- og beta-indhold i release.** Hvis App Store-builden bygges uden `EXPO_PUBLIC_ADMOB_LIVE_ADS=true`, vises Googles demo-annoncer med "Test Ad"-mærkat og teksten "Test ads only. No live ads are enabled in this build." I alle tilstande undtagen `apple_live` hedder købsdialogen "Confirm sandbox purchase" / "Confirm test purchase", og i `apple_read_only` står der "Live purchases are paused". Reviewere kan opfatte det som en ufærdig eller beta-app (2.1/2.2). | `ads.ts:118-130`, `SponsorMessage.tsx:219, 277`, `CashShop.tsx:439-441, 496-504, 519-527, 608, 629` |
| F-05 | **Middel** | **Restore i `disabled`-tilstand.** Uden iOS API-nøgle, i Expo Go eller ved ukendt miljø vises hverken køb eller Restore. Det er acceptabelt, så længe der heller ikke kan købes. Hvis en reviewer har købt Remove Ads på en anden enhed, kan de dog ikke gendanne. Det hænger sammen med F-01. | `CashShop.tsx:419-430` |
| F-06 | **Middel** | **ATT / NSPrivacyTracking=false + annoncer.** Konsistent med `requestNonPersonalizedAdsOnly: true` og ingen IDFA. Forbehold: (1) Apples App Privacy-svar skal angive data indsamlet af Google Mobile Ads SDK, og om den bruges til tracking. Googles egen vejledning bør følges. (2) Hvis ejeren senere vil have personaliserede annoncer, kræves ATT-prompt, `NSUserTrackingUsageDescription` og `NSPrivacyTracking` + tracking-domæner. (3) Google SDK's eget privacy manifest bør tjekkes i Xcode Privacy Report, så det samlede manifest ikke modsiger app-niveauet. | `ads.ts:12-13`, `app.json:14-16`, `.agents/memory/admob-decisions.md` |
| F-07 | **Middel** | **SKAdNetwork-listen er ufuldstændig.** Kun Googles eget ID. Googles dokumentation anbefaler at tilføje deres liste over tredjeparts-buyers (typisk flere dusin ID'er). Dokumentationen nævner det selv som trin 6 før live. Sammenligning ID for ID var ikke mulig, fordi Googles side ikke kunne hentes. Det giver ikke afvisning, men påvirker fill og eCPM. | `app.json:52-54`, `docs/admob-ios.md` trin 6 |
| F-08 | **Middel** | **Build-nummer.** `buildNumber: "6"` er hardcodet, og der er ingen `eas.json`. Hvis build 6 allerede er uploadet for 1.1.0 (eller en tidligere version brugte et højere nummer), afviser App Store Connect uploaden. TestFlight-doc'en henviser til 1.0.1, mens app.json siger 1.1.0. Ejeren skal bekræfte det seneste uploadede build-nummer. | `app.json:5, 12`, `docs/testflight-1.0.1.md` |
| F-09 | **Middel** | **Aldersvurdering mod annonceindhold.** `maxAdContentRating: PG` og ikke child-directed. Hvis ASC-ratingen bliver meget lav (fx 4+), bør ejeren overveje `G` eller sikre, at annoncefiltrene i AdMob passer. Spørgeskemaet (inkl. spørgsmål om annoncer og IAP) er ikke verificeret. | `ads.ts:49-53` |
| F-10 | **Lav** | **Export compliance.** `ITSAppUsesNonExemptEncryption` mangler. Appen bruger kun HTTPS (undtaget), så `ios.config.usesNonExemptEncryption: false` sparer et manuelt trin ved hver upload. | `app.json:10-38` |
| F-11 | **Lav** | **Android App ID** er Googles test-ID. Det er ufarligt for iOS, men skal udskiftes, før Android-builds bruger live-units (ellers crasher appen eller viser kun testannoncer). | `app.json:50` |
| F-12 | **Lav** | **Ingen splash-konfiguration.** Standard-splash. Kosmetisk. | `app.json` |
| F-13 | **Lav/verificér** | **ATS:** Introspect viser `NSAllowsArbitraryLoads: true` med en localhost-undtagelse. API'et bruger HTTPS (`club-empire.replit.app`). Bekræft i den færdige IPA, at release-config ikke tillader vilkårlige loads. Ellers kan Apple bede om en begrundelse. | introspect, `shopApi.ts:41` |
| F-14 | **Lav** | **Ad privacy choices** er kun tilgængelig i Shop → Sponsor message, når UMP kræver det. Politikken siger "available through the app's privacy settings". Det skal stemme overens (5.1.1 / Googles UMP-krav). | `SponsorMessage.tsx:278-286`, `docs/admob-ios.md` |
| F-15 | **Lav** | **`UIRequiredDeviceCapabilities: ["armv7"]`** fra Expo-skabelonen. Typisk harmløst. Nævnt for fuldstændighed. | introspect |
| F-16 | **Info** | **Backend-afhængighed under review.** Shop, quotes, sponsorbonus og serverkvoter kræver `club-empire.replit.app`. Hvis serveren er nede under review, fejler shoppen. Spillet kan dog spilles offline. Den API-host, der er bagt ind i builden (`EXPO_PUBLIC_DOMAIN`), er ikke verificeret. | `shopApi.ts:41`, `docs/testflight-1.0.1.md` |

---

## 5. Hvad vil sandsynligvis give afvisning (prioriteret)

1. IAP kan ikke købes eller gendannes af reviewer (F-01) → **2.1**.
2. Manglende privatlivslink i appen og politik i "Draft" (F-03) → **5.1.1(i)**.
3. Generiske, unødvendige permission-tekster (F-02) → **5.1.1**. Afvisning er mindre sikker, når tilladelsen aldrig efterspørges, men det er et kendt fund og nemt at rette.
4. Synlige testannoncer og "test purchase"-tekster (F-04) → **2.1/2.2**.
5. Upload-afvisning på grund af et dubleret build-nummer (F-08), hvilket er teknisk og ikke en review-afvisning.

---

## 6. Anbefalinger

> **Bemærk:** Eksisterende **RevenueCat**-konfiguration (offering `club_empire_cash`, packages, produkter, `ad_free`-entitlement, webhooks), **AdMob**-konfiguration (App ID, ad units, SSV, Privacy & messaging) og **Apple**-konfiguration (App Store Connect-app 6840331126, produkter, priser, aftaler, metadata) **må ikke ændres uden ejerens udtrykkelige godkendelse**. Det samme gælder flagene `EXPO_PUBLIC_ADMOB_LIVE_ADS`, `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` og `ENABLE_APPLE_PRODUCTION_PURCHASES`.

### (a) Sikre ændringer (kun kode og tekst i repoet, ingen ændring af butik, annonce eller Apple)

1. **Fjern de ubrugte afhængigheder `expo-location` og `expo-image-picker`** fra `package.json` (0 imports), og bekræft med `expo config --type introspect`, at location-, camera-, mic-, photos- og motion-teksterne forsvinder (F-02). Hvis et modul alligevel skal beholdes, så deaktivér permissions via plugin-options (fx `locationAlwaysPermission: false`).
2. **Tilføj et link til privatlivspolitikken** (og evt. support) i More-fanen (F-03).
3. **Sæt `ios.config.usesNonExemptEncryption: false`** i `app.json` (F-10). Det er en ren config-ændring uden betalings- eller annonceindflydelse, men den ændrer en eksisterende fil, så få ejerens accept i dette review-forløb.
4. **Skjul test- og sandbox-sprog**, når miljøet er `production`/`apple_read_only`, og omformulér "Live purchases are paused" til en neutral tekst (F-04).
5. **Fast indgang til "Ad privacy choices"** i More/Settings (F-14).
6. **Kør Xcode → Generate Privacy Report** på næste build og arkivér resultatet. Verificér ATS i den færdige Info.plist (F-06, F-13).

### (b) Ændringer der kræver ejergodkendelse

1. **Review-strategi for IAP (F-01):** Beslut og dokumentér, hvordan review-builden opfører sig. Fx skal App Store-builden have `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX=true`, så reviewers (sandbox) kan købe, mens rigtige brugere (production) holdes i read-only, indtil servergaten åbnes. Alternativt aktiveres produktionsgaten før indsendelse. Verificér på TestFlight, hvilket `AppTransaction.environment` der rapporteres. Skriv en note til App Review om, at køb krediteres via server.
2. **Live-annoncer:** `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` i App Store-buildens env og registrering af testenheder (`docs/admob-ios.md` trin 7).
3. **Fuld SKAdNetwork-liste** fra Googles aktuelle dokumentation i `app.json` → `skAdNetworkItems` (F-07).
4. **Publicér den endelige privatlivspolitik** (fjern "Draft") og udfyld **App Privacy** i ASC for AdMob + RevenueCat, "not used for tracking" (F-03, F-06).
5. **Bekræft build-nummer** mod App Store Connect, og indfør evt. auto-increment (`eas.json` `autoIncrement` eller tilsvarende i Expo Launch) (F-08).
6. **Aldersvurdering** i ASC og afstemning med `maxAdContentRating` (F-09).
7. **AdMob:** bekræft app-ads.txt-crawl, SSV-callback-URL og publiceret GDPR-besked (`docs/admob-ios.md` trin 1–4).
8. **App Store Connect:** bekræft at alle 6 produkter er "Ready to Submit" og vedhæftet versionen, Paid Apps-aftale, skat og bank, screenshots (6.9"), beskrivelse, support-URL og marketing-URL.
9. **Android App ID:** opret et rigtigt AdMob Android-app-ID, før Android overhovedet bygges til distribution (F-11).
