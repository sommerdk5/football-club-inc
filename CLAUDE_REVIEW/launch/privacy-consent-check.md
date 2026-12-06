# Privatliv og samtykke: tjek af Google-samtykke, mindreårige og App Privacy (Football Club Inc. 2.0.0)

**Status:** kun analyse. Ingen kode og ingen politiktekst er ændret. Ejeren beslutter og retter selv.
**Kode tjekket:** `origin/claude/next-integration` @ `0992fac` (`artifacts/club-empire`, `artifacts/api-server`) og runde 3-grenene `claude/r3-*` (relevant: `claude/r3-shop-settings` @ `89f1fd2`, der tilføjer Contact Support (mailto) og shop-kort). Linjenumre gælder `next-integration`, medmindre der står `r3:`.
**Politik tjekket:** den endelige tekst `FC-Inc-privacy-policy.md` og `privacy.html` (samme ordlyd), og launch-dokumenterne `privacy.md`, `audit-koeb-reklamer-privatliv.md`, `indsendelse.md` og `appstore-metadata.md`.
**Kilder:** Apple og Google, links i §5. `developers.google.com`, `developers.google.cn` og `revenuecat.com` kunne ikke hentes direkte i denne session (netværk/rate-limit). Google- og RevenueCat-oplysningerne bygger derfor på søgeresultater, ejerens noter i `docs/admob-ios.md` og `privacy.md` §2.2 (RevenueCat hentet 5.12.). **Ret til mod Googles side samme dag, som App Privacy udfyldes.** Dette er ikke juridisk rådgivning.

---

## 0. Resumé

| # | Fund | Alvor | Hvor |
|---|---|---|---|
| F-1 | Politikken siger: "If you do not consent, no ads are requested." Sådan virker UMP/AdMob ikke. Når brugeren vælger "Do not consent", får UMP alligevel en afklaret status, `canRequestAds` bliver `true`, og appen anmoder om annoncer. Google viser så "limited ads" (uden cookies, identifikatorer og lokal lagring). | **Mellem** (politikken er unøjagtig, GDPR art. 13) | Politik §3, 2. punkt; `components/ads.ts:66-70`, `adConsent.ts:17-23` |
| F-2 | App Privacy-planen siger, at shop-ID og købshistorik er **"Not linked"**. Efter Apples definition er de **linked**: shop-ID'et er et "assigned user ID", købene gemmes under det, og politikken §10 tilbyder selv at finde brugerens poster via Apples order-ID. Politikken kalder også ID'et "anonymous". Det er pseudonymt. | **Mellem** | `privacy.md` §0 nr. 4, §2.2-2.3; `indsendelse.md` A-5; politik Summary og §2 |
| F-3 | Beskrivelsen i App Store bruger "kids"/"Children" ("Raise players from kids…", "Recruit kids…"). Guideline 2.3.8 forbyder ord, der antyder at målgruppen er børn, i apps uden for Kids-kategorien. Det svækker også påstanden "not directed at children" (COPPA-faktorer). | **Mellem/lav** | `appstore-metadata.md` l. 36 og l. 48 |
| F-4 | AdMob → Privacy & messaging: GDPR-beskeden er ikke bekræftet publiceret. Uden publiceret besked viser UMP ikke noget, og appen viser så ingen annoncer i EØS (koden afviser, når status ikke er afklaret). Det er ingen overtrædelse, men en ejertjek før live-annoncer. | **Mellem** (drift og indtægt) | `docs/admob-ios.md` trin 4; `privacy.md` §3 |
| F-5 | `skAdNetworkItems` indeholder kun Googles eget ID. Ejerens egen tjekliste (trin 6) siger "tilføj Googles fulde buyer-liste". Det påvirker indtægt, ikke compliance. | Lav | `app.json:56-58`; `docs/admob-ios.md` trin 6 |
| F-6 | Appens egen privacy manifest erklærer ingen `NSPrivacyCollectedDataTypes`, selvom vores egen server modtager User ID (shop-ID) og Purchase History. Required-reason-API'erne er dækket. | Lav | `app.json:18-41` |
| F-7 | "Ad privacy choices" er skjult, mens butikken står på "loading" (store-status), og den findes kun i Shop. Det matcher politikken, men knappen kan ikke nås, hvis butikken hænger. | Lav/info | `CashShop.tsx:643-649`; `r3: CashShop.tsx:725-729`; `SponsorMessage.tsx:283-291` |
| F-8 | Politikkens sætning "We never ask for your name, e-mail address…" passer ikke helt, når Contact Support findes. Afsnit 5 forklarer mailto korrekt, men resuméet bør pege derhen. | Lav | Politik Summary 1. punkt; `r3: supportContact.js`, `app/settings.tsx` |
| OK | Formularen vises før enhver annonceanmodning. Ingen annonce uden afklaret samtykke, og "unknown" eller fejl giver ingen annoncer. Kun ikke-personaliserede annoncer, G-rating, ingen ATT, ingen IDFA, ingen `NSUserTrackingUsageDescription`, `GADApplicationIdentifier` sat og `GADDelayAppMeasurementInit` = true. | – | §1 |

**Anbefaling om mindreårige (§2):** behold **4+**, Made for Kids **No**, AdMob **G** og ikke-personaliseret. Lad `tagForChildDirectedTreatment` og `tagForUnderAgeOfConsent` forblive `false`. Skriv politikkens §9 om til "general audience" (tekst i §4), og fjern "kids"/"Children" fra App Store-beskrivelsen. Ingen kodeændring er nødvendig.

---

## 1. Google-samtykke (UMP/AdMob)

### 1.1 Flow i koden

1. **Opstart:** `app/_layout.tsx:74` monterer `<InterstitialPacer />` for alle brugere. Dens første effekt kalder `prepareAds()` (`InterstitialPacer.tsx:54`).
2. `prepareAds()` (`ads.ts:82-88`) kører `createConsentPreparer` (`adConsent.ts:7-34`):
   - `gatherConsent` = `AdsConsent.gatherConsent()` (`ads.ts:66`). I `react-native-google-mobile-ads` 17.4.0 er det `requestInfoUpdate()` efterfulgt af `loadAndShowConsentFormIfRequired()` (`node_modules/.../src/AdsConsent.ts:89-92`), dvs. Googles formular vises, hvis regionen kræver den (UMP-konfigurationen i AdMob afgør EØS/UK/CH).
   - Er `canRequestAds` false, sættes status til `blocked`, og SDK'en **initialiseres ikke** (`adConsent.ts:18-21`, `ads.ts:67-69`).
   - Kun hvis `canRequestAds` er true: `setRequestConfiguration({ maxAdContentRating: G, tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false })` og derefter `initialize()` (`ads.ts:49-54`).
   - Fejl (fx offline) giver status `error` og `canRequestAds: false` (`ads.ts:84-87`). Næste forsøg kører UMP igen (`adConsent.ts:24-27`).
3. **Mellemreklame:** `InterstitialPacer` laver kun en anmodning, når `canRequest.current` er true (`:95`, igen tjekket lige før anmodningen `:127`), med `AD_REQUEST_OPTIONS` (`:128`). Hvis samtykket trækkes tilbage, ryddes en forudindlæst annonce op (`:42-48`). `interstitialDecision` returnerer `no_consent` uden samtykke (`adPolicy.ts:88`).
4. **Belønningsreklame (Sponsor message):** `watch()` kalder `prepareAds()` først og stopper med "No ad was requested because your privacy choices do not allow it." (`SponsorMessage.tsx:174-178`). Anmodningen bruger `{...AD_REQUEST_OPTIONS, serverSideVerificationOptions}` (`:186-189`).
5. **Ændring af valg:** `showPrivacyOptions()` nulstiller cachen, sætter status `checking` (det pauser også pacer'en), viser `showPrivacyOptionsForm()` og læser `canRequestAds` igen (`ads.ts:97-115`).

### 1.2 Krav for krav

| Krav | Resultat | Evidens |
|---|---|---|
| Formularen hentes og vises før enhver annonceanmodning i EØS, UK og CH | **OK.** Ingen `createForAdRequest`/`load` før `prepareAds()` har returneret true. SDK-init sker først efter samtykke. Regionerne styres af GDPR-beskeden i AdMob (F-4). | `ads.ts:45-76`, `InterstitialPacer.tsx:54,95,127`, `SponsorMessage.tsx:174` |
| Ingen annonce uden samtykke, eller når status er "unknown" | **OK.** UMP's `canRequestAds` er false indtil `requestInfoUpdate` er kørt og status er OBTAINED eller NOT_REQUIRED. Koden stoler kun på `canRequestAds`, og fejl giver også "ingen annoncer". Det er strengere end Googles forslag (Google foreslår at prøve med sidste sessions status ved fejl), men det er sikkert. **Bemærk (F-1):** "Do not consent" giver også en afklaret status, så appen anmoder, og Google afgør limited ads. Koden er korrekt. Det er politikteksten, der er forkert. | `ads.ts:66-70`; Google: limited ads ved manglende Purpose 1 |
| "Ad privacy choices" kan nås der, hvor politikken siger (Shop → Sponsor message) | **OK med forbehold.** Knappen vises, når `privacyOptionsRequirementStatus === REQUIRED` (`ads.ts:90-95`, `SponsorMessage.tsx:283-291`). Sponsor message-kortet findes i alle butikstilstande: loading (`CashShop.tsx:456`), disabled (`:466-469`) og klar (`:643-649`). Det samme gælder r3 med `shop.cardsV2` (`r3: CashShop.tsx:463, 474-475, 725-729, 773`). Forbehold F-7: mens Apple-butikken står på "loading", vises "Checking ad removal…" i stedet for kortet. Shop findes via Business-fanen og saldoen (`nav.shopFromBalance`). | – |
| Kun ikke-personaliserede annoncer | **OK.** `AD_REQUEST_OPTIONS = { requestNonPersonalizedAdsOnly: true }` bruges i begge annoncetyper. G-rating er sat. | `ads.ts:13, 49-53`; `InterstitialPacer.tsx:128`; `SponsorMessage.tsx:186-189` |
| Ingen ATT-prompt og ingen IDFA | **OK.** Ingen `expo-tracking-transparency`, `ATTrackingManager` eller `advertisingIdentifier` i app-koden. Plugin-optionen `userTrackingUsageDescription` er ikke sat i `app.json`, og pluginnet skriver kun `NSUserTrackingUsageDescription`, når optionen findes (`react-native-google-mobile-ads/plugin/build/index.js:141-145`). Uden ATT-tilladelse er IDFA nuller. Google bruger kun IDFV (app-specifik). | `app.json:50-60` |

### 1.3 Native konfiguration

| Punkt | Værdi | Vurdering |
|---|---|---|
| Plugin | `react-native-google-mobile-ads` 17.4.0 (Google Mobile Ads SDK 13.10.0, UMP 3.1.0) | OK |
| `GADApplicationIdentifier` | `iosAppId: ca-app-pub-9821583598062006~3746399116` (`app.json:53`). Sættes af pluginnet (`plugin/build/index.js:118`). Matcher `adPolicy.ts:8`. | OK |
| `GADDelayAppMeasurementInit` | `true` (`app.json:55`) | OK: ingen måling før init, og init sker først efter samtykke |
| `SKAdNetworkItems` | kun `cstr6suwn9.skadnetwork` (`app.json:56-58`) | F-5: minimum er opfyldt. Tilføj Googles aktuelle liste over tredjeparts-købere før live-annoncer. SKAdNetwork kræver ikke ATT. |
| `NSUserTrackingUsageDescription` | **ikke til stede** | Korrekt, når ATT ikke bruges |
| `androidAppId` | Googles test-ID (`app.json:54`) | Info: kun Android, og Android er ikke lanceret |
| Privacy manifest (`ios.privacyManifests`) | `NSPrivacyTracking: false`, `NSPrivacyTrackingDomains: []`, UserDefaults `CA92.1`, FileTimestamp `C617.1`, SystemBootTime `35F9.1` (`app.json:18-41`) | Required reasons er dækket. `react-native-google-mobile-ads` har ingen egen manifest, men bruger `NSUserDefaults` til IABTCF-nøgler (`ios/RNGoogleMobileAds/RNGoogleMobileAdsConsentStorage.m`), og app-niveauets `CA92.1` dækker det. AsyncStorage (`C617.1`), expo-constants og expo-system-ui (`CA92.1`) og React Native leverer egne manifester. Google Mobile Ads SDK, UMP og RevenueCat leverer egne manifester i deres frameworks. **F-6:** tilføj evt. `NSPrivacyCollectedDataTypes` for User ID og Purchase History (App Functionality, linked, ikke tracking), så Xcodes privacy report matcher App Privacy. **Kør Xcode → Generate Privacy Report på release-arkivet.** Hvis Googles SDK-manifest erklærer tracking eller tracking-domæner, skal svaret "Tracking: No" genovervejes. |

---

## 2. Mindreårige

### 2.1 Fakta

- **Aldersgrænse:** 4+ efter Apples nye skala (4+/9+/13+/16+/18+; besvarelse krævet siden 31.1.2026). "Advertising" er en "capability", der er tilladt på 4+ (`appstore-metadata.md` §8). 4+ kræver omdøbningen "Beer" → "Lemonade", og den **er** med på `next-integration` (`game/engine.ts:26`, `game/age-rating-content.check.ts`). Made for Kids: **No**. Kids-kategorien bruges ikke.
- **AdMob:** `maxAdContentRating: G`, `tagForChildDirectedTreatment: false`, `tagForUnderAgeOfConsent: false` (`ads.ts:49-53`, låst af `game/adContentRating.check.ts`). UMP-kaldet sender ingen TFUA.
- **Politik §9:** "not directed at children under 13 … Ads are limited to … G".

### 2.2 Er 4+ og "not directed at children under 13" i modstrid?

Nej, ikke juridisk. Apples aldersgrænse beskriver **indholdet** ("contain no objectionable material"), ikke målgruppen. Målgruppen viser sig ved Kids-kategorien ("Made for Kids") og ved metadata (Guideline 1.3, 2.3.8 og 5.1.4). En 4+-app uden for Kids-kategorien må have tredjepartsannoncer. 5.1.4(a) forbyder kun tredjepartsannoncer og -analytics i apps "intended primarily for kids". COPPA vurderer "directed to children" ud fra emne, grafik, sprog, markedsføring osv., ikke ud fra Apples aldersgrænse.

For en læser kan sætningen dog virke modstridende. Desuden peger to ting den forkerte vej:

1. **F-3:** App Store-teksten bruger "kids"/"Children" om spillerne. Det kan læses som målgruppen (2.3.8), og det er netop den slags metadata, en COPPA-vurdering ser på.
2. Ved 4+ kan børn under 13 og under den digitale samtykkealder (DK 13, nogle EU-lande 14-16) installere appen. UMP-samtykket indhentes fra den, der holder telefonen.

### 2.3 Valgmuligheder

| Løftestang | Mulighed | Effekt | Vurdering |
|---|---|---|---|
| Aldersgrænse | Behold beregnet 4+ | Ærlig indholdsbeskrivelse (2.3.6), maksimal rækkevidde | **Anbefalet** |
| | "Override to Higher Age Rating" → 13+ | Tilladt (Apple: kan altid hæve). Matcher "under 13" ordret, men skjuler appen for børnekonti med Skærmtid. Det løser ikke EU-samtykkealderen (13-16). | Valgfrit, kun hvis ejeren vil signalere målgruppe klart. "9+/12+" findes ikke længere; 12+ er afløst af 13+. |
| Politikkens ordlyd | "General audience, not designed for children; 4+ only means no objectionable content" + forældrelinje + sletning ved fejl | Fjerner det tilsyneladende modsætningsforhold | **Anbefalet** (§4, P-4) |
| AdMob-konfiguration | Behold G + NPA + TFCD/TFUA `false` | Allerede det mest begrænsede uden at markere alle som børn | **Anbefalet** |
| | TFCD `true` (eller TFUA `true`) for alle | Google behandler alle som børn: ingen identifikatorer, kraftigt lavere fyldningsgrad og indtægt. Giver kun mening, hvis appen er børnerettet. Google oplyser desuden, at TFCD/TFUA nu er forældede til fordel for "Tag for age treatment" (TFAT), som RNGMA 17.4.0 ikke eksponerer endnu. | Ikke anbefalet |
| | Udelad tags i stedet for `false` | `false` er en aktiv erklæring om "ikke børnerettet". Den er konsistent med politikken, så behold den. | – |
| Metadata | Erstat "kids"/"Children" med "youngsters"/"young players"/"youth players" | Fjerner 2.3.8-risiko og børnesignal | **Anbefalet** |

### 2.4 Anbefaling (compliant og enkel)

1. **Behold 4+**, Made for Kids **No**, intet override.
2. **Ingen kodeændring:** behold `G`, `requestNonPersonalizedAdsOnly: true` og TFCD/TFUA `false`.
3. **Politik §9 omskrives** (P-4 i §4) til "general audience". Så er politik, aldersgrænse og AdMob-konfiguration konsistente.
4. **App Store-beskrivelsen** (`appstore-metadata.md` l. 36 og 48): fx "Raise players from youth to seniors…" og "Sign young talents and develop them through the Children, Youth, Talent and Academy teams…". Holdnavnet "Children" i spillet er fint, når sætningen tydeligt handler om spillere. Det sikreste er at sige "youngest" eller "U9" i markedsføringsteksten. Undgå "for kids" i navn, undertitel, skærmbilleder og ikon.
5. **Hold øje med** Texas SB 2420: forbuddet blev ophævet i juni 2026 (Apple: nye Texas-konti er omfattet, og alderskategori fås via Declared Age Range API). For en app uden konti, chat eller brugerindhold er der ingen konkret kodehandling nu. Tjek Apples developer news før lancering, og overvej API'et i en senere version, hvis appen distribueres i USA.

---

## 3. Konsistens: SDK'er, politik og App Privacy

### 3.1 SDK'er og native moduler, der sender data (`package.json`)

| Modul | Sender data ud af enheden? | Til |
|---|---|---|
| `react-native-google-mobile-ads` 17.4.0 (GMA 13.10.0, UMP 3.1.0) | Ja | Google (annoncer, UMP-samtykke) |
| `react-native-purchases` 10.16.1 (PurchasesHybridCommon 19.17.0) | Ja | RevenueCat (`appUserID` = shop-ID, `CashShop.tsx:226-234`; ingen `setAttributes`, `setEmail` eller `collectDeviceIdentifiers`) |
| Egen server (`/api/shop/*`, `/api/healthz?clock=`) | Ja | Replit-hostet API: shop-ID, token, produkt-ID, version. IP bruges kun i hukommelsen til rate limiting (`middlewares/rate-limit.ts:62`); request-loggen har ingen IP, headers eller body (`api-server/src/lib/logger.ts`, `app.ts`). |
| `expo-constants`, `expo-linking`, `expo-web-browser`, `@react-native-async-storage/async-storage`, `expo-haptics`, `expo-image`, fonte m.m. | Nej (lokalt). `expo-constants` læser kun versionsinfo, og installations-ID'et forlader ikke enheden. | – |
| `expo-linking` → `mailto:` (r3, `settings.support`, med i r3-produktionsflagene) | Nej, ikke af appen. Brugerens mail-app sender. | – |

Der er ingen analytics- eller crash-SDK, ingen Firebase, ingen push, ingen ATT og ingen lokation, kamera eller kontakter. Det stemmer med politik §6.

### 3.2 Om support-mail via mailto er "collected"

Apple: *"'Collect' refers to transmitting data off the device in a way that allows you and/or your third-party partners to access it…"*. Appen transmitterer intet. Den åbner kun brugerens mail-app med modtager og emne (`r3: supportContact.js`, `supportMailto`; tom brødtekst og intet vedhæftet). Brugeren skriver og sender selv uden for appen. **Svar: ikke indsamlet af appen → "Contact Info" og "Customer Support" = No.** Politikken §5 beskriver alligevel behandlingen (GDPR), og det er korrekt.

Konservativt alternativ, hvis ejeren hellere vil erklære det: Contact Info → **Email Address** og User Content → **Customer Support**: collected, linked Yes, tracking No, formål App Functionality. Det er ikke nødvendigt, og det kan heller ikke gøres "optional": Apples optional-kriterier kræver bl.a., at data indtastes i appens egen formular.

### 3.3 App Privacy: svarark til App Store Connect

**App Store Connect → App → App Privacy → Get Started / Edit**

**Privacy Policy URL:** `https://as-studio.dk/footballclubinc/privacy.html` (samme som `game/contracts/privacy.ts`).

**"Do you or your third-party partners collect data from this app?"** → **Yes, we collect data from this app**

**Tracking ("Do you or your third-party partners use data for tracking purposes?")** → **No** for alle typer. Begrundelse: kun ikke-personaliserede annoncer, ingen IDFA eller ATT, `NSPrivacyTracking: false`, ingen data til databrokere. Forbehold: Xcode privacy report (§1.3).

| Apple-kategori → datatype | Indsamlet | Hvem | Linked to the user | Used for tracking | Purposes (Apples navne) |
|---|---|---|---|---|---|
| **Identifiers → User ID** | **Ja** | Egen server + RevenueCat (shop-ID `ce_<UUID>` som App User ID) | **Yes** (F-2) | No | **App Functionality** |
| **Identifiers → Device ID** | **Ja** | Google Mobile Ads SDK (IDFV; IDFA er nuller uden ATT) | **Yes** | No | **Third-Party Advertising**, **Analytics** (+ **App Functionality**, hvis Googles liste nævner svindelforebyggelse) |
| **Purchases → Purchase History** | **Ja** | Egen server (transaktioner) + RevenueCat | **Yes** (F-2) | No | **App Functionality**, **Analytics** (RevenueCat kræver begge) |
| **Location → Coarse Location** | **Ja** | Google (IP-afledt) | **Yes** | No | **Third-Party Advertising**, **Analytics** |
| **Usage Data → Product Interaction** | **Ja** | Google (fx app-start, klik og visninger af annoncer) | **Yes** | No | **Third-Party Advertising**, **Analytics** |
| **Usage Data → Advertising Data** | **Ja** | Google (hvilke annoncer der er vist) | **Yes** | No | **Third-Party Advertising**, **Analytics** |
| **Diagnostics → Crash Data** | **Ja** | Google SDK | **Yes** | No | **Analytics** |
| **Diagnostics → Performance Data** | **Ja** | Google SDK | **Yes** | No | **Analytics** |
| **Diagnostics → Other Diagnostic Data** | **Ja** | Google SDK | **Yes** | No | **Analytics** |
| Contact Info → Email Address / Name / Phone | **Nej** | – (mailto, §3.2) | – | – | – |
| User Content → Customer Support | **Nej** | – (mailto) | – | – | – |
| Financial Info, Health & Fitness, Precise Location, Sensitive Info, Contacts, User Content (andet), Browsing/Search History, Other Data | **Nej** | – (gemmes lokalt eller håndteres af Apple) | – | – | – |

**Om "Linked" (F-2, ændring af ejerbeslutning nr. 4 i `privacy.md`):** Apple skriver, at data er linked, *"unless specific privacy protections are put in place before collection to de-identify or anonymize it, such as stripping data of any direct identifiers, such as user ID"*, og at man *"must not attempt to link the data back to the user's identity"*. Vores købsdata gemmes **med** shop-ID'et, og politik §10 beder brugeren om Apples order-ID netop for at finde posterne. RevenueCat siger "No" ved anonyme RevenueCat-ID'er, men vi bruger et custom App User ID. Googles data hænger på IDFV, som er et device-level ID (Apples "Device ID"). "Linked" koster kun en anden overskrift på App Store-siden ("Data Linked to You"). "Not linked" risikerer en forkert erklæring. **Anbefaling: Yes.** Hvis ejeren fastholder "No" for egne data, skal politik §10 ikke tilbyde opslag via order-ID, og det er ikke realistisk ved refusioner.

**Kilder pr. række:** Google-rækkerne følger `docs/admob-ios.md` trin 5 ("device ID, product interaction, advertising data, crash and performance data, and coarse location … not used for tracking") og Googles "App Store data disclosure"-side (se §5; formål og eventuel "App Functionality" bekræftes på dagen). RevenueCat-rækkerne følger RevenueCats "Apple App Privacy" (Purchase History med App Functionality og Analytics, User ID ved custom App User ID, Device ID kun ved annonce-attribution, som ikke bruges).

### 3.4 Uoverensstemmelser med politikteksten

| Politik | Virkelighed | Rettelse |
|---|---|---|
| Summary/§2: "anonymous shop ID" | Pseudonymt, linked (F-2) | P-2 |
| §3: "If you do not consent, no ads are requested" | Afvisning giver limited ads. Kun ukendt status eller fejl giver ingen anmodning (F-1). | P-3 |
| Summary: "We never ask for your name, e-mail…" | Rigtigt for appen, men brugeren kan selv mailen os (§5) | P-1 |
| §9 "not directed at children under 13" ved 4+ | Ikke ulovligt, men ser modstridende ud | P-4 |
| §3: "app-specific device identifier" | IDFV, korrekt | (valgfrit: tilføj "(IDFV)") |
| §5 Contact Support i Settings | Kun med `nav.tabsV2` + `settings.support`. Begge er i r3-produktionslisten (`r3: eas.json:43`). `settings.support` er `serverMayDisable`. | OK. Hvis flaget slås fra, er afsnittet stadig sandt for e-mail. |
| §6 "no analytics or crash-reporting services of our own" | Korrekt (Googles og RevenueCats egne diagnosedata er tredjeparters, og de er beskrevet i §2/§3) | – |

---

## 4. Forslag til ordlyd i politikken (ejeren retter både `.md` og `privacy.html`)

**P-1 Summary, 1. punkt** (`privacy.html` l. 21)
- Nu: "You do not need an account. We never ask for your name, e-mail address or phone number."
- Ny: "You do not need an account. The game never asks for your name, e-mail address or phone number (if you choose to e-mail us for support, see section 5)."

**P-2 Summary, 3. punkt** (`privacy.html` l. 23) **og §2, 2. afsnit**
- Nu: "We store an anonymous shop ID and records of your in-app purchases…"
- Ny: "We store a random shop ID (a pseudonymous identifier that is not connected to your name or Apple Account) and records of your in-app purchases…"

**P-3 §3, 2. punkt** (`privacy.html` l. 38)
- Nu: "If you are in the EEA, the UK or Switzerland, Google's consent form is shown before any ad is requested. If you do not consent, no ads are requested. You can review your choice…"
- Ny: "If you are in the EEA, the UK or Switzerland, Google's consent form is shown before any ad is requested, and no ad is requested until you have made a choice. If you do not consent, Google may only show "limited ads", which do not use cookies, device identifiers or local storage for advertising. You can review or change your choice at any time in the game's Shop, section "Sponsor message", button "Ad privacy choices" (shown when your region requires it)."

**P-4 §9 Children** (`privacy.html` l. 54)
- Nu: "The game is not directed at children under 13, and we do not knowingly collect personal data from children. Ads are limited to Google's "G" content rating (suitable for general audiences)."
- Ny: "Football Club Inc. is a management game for a general audience. It is not designed for or directed at children and is not part of the App Store's Kids category; its App Store age rating (4+) only means that it contains no objectionable content. We do not knowingly collect personal data from children under 13, or under the age of digital consent in their country. Ads are non-personalised and limited to Google's "G" content rating (suitable for general audiences). If you are under that age, please ask a parent or guardian before making purchases or ad privacy choices. If you believe a child has sent us personal data, contact us and we will delete it."

**P-5 (valgfrit) §3, 3. punkt:** "…such as an app-specific device identifier (IDFV), your approximate location…"

Opdater "Last updated", når teksten udgives.

---

## 5. Kilder (hentet eller søgt 6.12.2026)

- Apple, App privacy details (definitioner af collect, linked, tracking, optional disclosure, datatyper og formål): https://developer.apple.com/app-store/app-privacy-details/
- Apple, App Review Guidelines 1.3, 2.3.6, 2.3.8, 5.1.1, 5.1.2 og 5.1.4: https://developer.apple.com/app-store/review/guidelines/
- Apple, Age ratings values and definitions ("Advertising" som capability på 4+): https://developer.apple.com/help/app-store-connect/reference/age-ratings
- Apple, Set an app age rating ("Override to Higher Age Rating", "Made for Kids"): https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating
- Apple, Updated age ratings in App Store Connect (13+/16+/18+, frist 31.1.2026): https://developer.apple.com/news/?id=ks775ehf
- Apple, Update on age requirements for apps distributed in Texas: https://developer.apple.com/news/?id=8jzbigf4
- Google, UMP-opsætning (`canRequestAds`, privacy options): https://developers.google.com/admob/ios/privacy
- Google, limited ads ved manglende Purpose 1-samtykke: https://support.google.com/admob/answer/10105530 og https://support.google.com/admob/answer/9760862
- Google, App Store data disclosure for Google Mobile Ads SDK: https://developers.google.com/admob/ios/privacy/data-disclosure
- Google, child-directed/TFUA/TFAT: https://support.google.com/admob/answer/9009425 og https://developers.google.com/admob/ios/targeting
- RevenueCat, Apple App Privacy: https://www.revenuecat.com/docs/platform-resources/apple-platform-resources/apple-app-privacy
- RevenueCat, privacy policy: https://www.revenuecat.com/privacy

## 6. Ejerens tjekliste

1. [ ] Ret politikken med P-1 til P-4 (og evt. P-5) i både `.md` og `privacy.html`. Udgiv derefter.
2. [ ] Ret `privacy.md` §0 nr. 4/§2.2 og `indsendelse.md` A-5 til "Linked: Yes" for User ID og Purchase History, eller dokumentér hvorfor "No" fastholdes.
3. [ ] Udfyld App Privacy efter §3.3. Kontroller Google-rækkerne mod Googles side samme dag.
4. [ ] Ret `appstore-metadata.md` l. 36 og 48 (fjern "kids").
5. [ ] AdMob → Privacy & messaging: GDPR-besked publiceret for appen med politik-URL'en (F-4). Test i EØS med en debug-geografi.
6. [ ] Xcode → Generate Privacy Report på release-arkivet. Gem resultatet, og sammenlign med §3.3 (F-6).
7. [ ] (Indtægt) Tilføj Googles aktuelle SKAdNetwork-liste til `app.json` (F-5).

---

## 7. Opfølgning: ejerens 5 punkter (privacy.html og supportsiden mod koden)

**Rettede kopier (originalerne er ikke rørt, intet er publiceret):** `privacy-v2.html`, `FC-Inc-privacy-policy-v2.md` og `support/index-v2.html` i sessionens scratchpad-mappe. De permanente URL'er er uændrede. "Last updated" i HTML står allerede som 6 December 2026, og ændringerne er lavet samme dag, så datoen er uændret. Ejeren sætter den faktiske udgivelsesdato. Kode: `next-integration` @ `0992fac` og `r3-shop-settings` @ `89f1fd2`.

| # | Punkt | Resultat | Evidens |
|---|---|---|---|
| 1 | 4+, målgruppe, §9 og AdMob-børnehåndtering | **Rettet** (P-4). Den nye §9 ("general audience, not directed at children, 4+ = no objectionable content") matcher `tagForChildDirectedTreatment: false` og `tagForUnderAgeOfConsent: false` samt `maxAdContentRating: G`. | `components/ads.ts:49-53`; `game/adContentRating.check.ts`; `appstore-metadata.md` §8 (4+, Made for Kids No). Bemærk F-3: fjern "kids" fra App Store-teksten. |
| 2 | Samtykkeflow og placering af "Ad privacy choices" | **Rettet** (P-3 med limited ads). Placeringen er rigtig: Shop → Sponsor message, og knappen vises kun når `privacyOptionsRequirementStatus === REQUIRED`. Den er **skjult, mens butikken loader**, så både politik og supportside har fået "(…once the Shop has finished loading)". | `ads.ts:66-70, 82-95`; `adConsent.ts:17-23`; `SponsorMessage.tsx:283-291`; `CashShop.tsx:643-649`; `r3: CashShop.tsx:725-729` (viser "Checking ad removal…" i stedet for kortet). |
| 3 | Opbevaring i 2 og 5 år | **Rettet, kræver ejerbeslutning.** 2 år gælder supportmail (§5); det er en manuel indbakke og ejerens ansvar. 5 år gælder shop- og købsposter i databasen (`club_empire_shop_*`). **Der findes intet sletnings- eller anonymiseringsjob på serveren.** Det eneste automatiske job sletter udløbne annonce-nonces hver time (udløb plus 24 timer). Der er heller intet værktøj til sletning på anmodning; det kræver manuel SQL (og hos RevenueCat sletning via dashboard/API). "At most 5 years" kan derfor ikke garanteres automatisk. Ny tekst: årlig gennemgang plus sletning på anmodning. **Ejeren skal forpligte sig til den årlige manuelle gennemgang**, ellers skal teksten ændres igen. | `api-server/src/index.ts:36-46` (`purgeExpiredAdNonces`); `routes/shop.ts:42, 1995-1997`; git grep efter retention/purge/cron/DELETE gav ingen andre fund. |
| 4 | iCloud-backup og "Deleting the app deletes your club" | **Rettet (supportsiden var forkert).** Save, shop-token, reklamefri-status og pacing ligger i AsyncStorage (`GameContext.tsx:127, 214`; `shopApi.ts:143`; `adState.ts`). AsyncStorage 2.2.0 gemmer i `Application Support/<bundleId>/RCTAsyncLocalStorage_V1` og sætter `NSURLIsExcludedFromBackupKey = YES` som standard, medmindre Info.plist har `RCTAsyncStorageExcludeFromBackup` (`node_modules/@react-native-async-storage/async-storage/ios/RNCAsyncStorage.mm:129-142, 519-527`). Appen sætter ikke nøglen (`app.json` og `app.config.js` har ingen `infoPlist`-nøgle ud over visningsnavnet). Der bruges ingen Keychain, SecureStore eller expo-file-system. **"An iCloud backup … includes the game's data" er altså forkert. Data er udelukket fra backup.** "Deleting the app deletes your club" er korrekt. Desuden fjerner "Reset club" kun klubben: shop-ID, reklamefri-status og leverede kvitteringer bevares (`GameContext.tsx:424-435`). Politik §7 er rettet tilsvarende. | se kolonnen |
| 5 | Shopdata og Restore | **OK med to små rettelser.** Shop-ID'et `ce_<UUID>` oprettes af serveren ved første brug af shoppen og bruges som RevenueCat App User ID (`CashShop.tsx:220-234`; `api-server/src/routes/shop.ts:509`). Serveren gemmer felterne i §2, plus en hash af tokenet og **ejerskabsflytninger mellem shop-ID'er ved restore** (`from_app_user_ids`/`to_app_user_id`, `lib/db/src/schema/club-shop.ts:162-200`). Det sidste stod ikke i politikken og er tilføjet i §2. Restore (`Purchases.restorePurchases()`) gendanner kun entitlement'en for reklamefri (`CashShop.tsx:347-366`). Knappen sidder i Shop-kortet sammen med "Restore applies to ad removal … Club cash packs cannot be restored." (`CashShop.tsx:634-639`; `r3: :717-723`) og kan kun trykkes, når butikken er klar. "Club cash cannot be restored" er korrekt: kontanter krediteres i save'en, som slettes med appen og ikke er med i backup. Supportsidens påstand om, at Contact Support udfylder "your app version", var forkert: mailto har kun emne og tom brødtekst (`r3: supportContact.js` `supportMailto`), mens versionen vises på Support-kortet (`r3: app/settings.tsx`). | se kolonnen |

### 7.1 Alle tekstændringer (gammel → ny)

**privacy-v2.html / FC-Inc-privacy-policy-v2.md**
1. Summary 1: "You do not need an account. We never ask for your name, e-mail address or phone number." → "You do not need an account. The game never asks for your name, e-mail address or phone number (if you choose to e-mail us for support, see section 5)."
2. Summary 3: "We store an anonymous shop ID and records of your in-app purchases" → "We store a random shop ID (a pseudonymous identifier that is not connected to your name or Apple Account) and records of your in-app purchases"
3. §1: "It is not sent to us. If you delete the app, this data is deleted." → "It is not sent to us and is not included in iCloud or computer backups of your iPhone. If you delete the app, this data is deleted."
4. §2 (tilføjet efter sætningen om sponsor-reward): "If you restore "Remove optional ads" on a new installation, we also record that the purchase moved from your old shop ID to the new one."
5. §3, 2. punkt: "…Google's consent form is shown before any ad is requested. If you do not consent, no ads are requested. You can review your choice in the game's Shop, section "Sponsor message", button "Ad privacy choices" (shown when your region requires it)." → "…Google's consent form is shown before any ad is requested, and no ad is requested until you have made a choice. If you do not consent, Google may only show "limited ads", which do not use cookies, device identifiers or local storage for advertising. You can review or change your choice at any time in the game's Shop, section "Sponsor message", button "Ad privacy choices" (shown when your region requires it, once the Shop has finished loading)."
6. §7: "Shop and purchase records are kept as long as needed to deliver purchases and handle refunds and disputes, and at most 5 years, after which they are deleted or anonymised. Data on your device stays until you delete the app or reset your club." → "Shop and purchase records are kept as long as needed to deliver purchases and handle refunds and disputes. We review them at least once a year and delete or anonymise records that are more than 5 years old, and we delete them earlier if you ask us to (see section 10). One-time codes used for ad rewards are deleted automatically shortly after they expire. Data on your device stays until you delete the app. Resetting your club deletes the club but keeps the shop ID, your ad-removal status and the record of purchases already delivered, so that nothing is delivered twice."
7. §9: "The game is not directed at children under 13, …" → P-4-teksten i §4 ovenfor (uændret ordlyd).

**support/index-v2.html**
8. Kontaktboks: "…Settings → Contact Support, which fills in the subject and your app version for you." → "…Settings → Contact Support, which opens your e-mail app with our address and the subject filled in. Nothing from your club or device is added; the Settings screen shows your app version and build, which you can copy into your message."
9. Save game: "Deleting the app deletes your club. An iCloud backup of your iPhone includes the game's data." → "Deleting the app deletes your club. The game's data is not included in iCloud or computer backups, so it is not restored when you set up an iPhone from a backup."
10. Ads: "…you can review your ad consent in the Shop under "Sponsor message" → "Ad privacy choices"." → "…you can review or change your ad consent in the Shop under "Sponsor message" → "Ad privacy choices" (the button appears once the Shop has finished loading)."

**Ejerbeslutninger:** (a) den årlige manuelle gennemgang og sletning på anmodning i §7; (b) "Last updated"-datoen ved udgivelse; (c) om backup-udelukkelsen er ønsket. Hvis spillere skal kunne beholde klubben ved telefonskift via backup, kræver det en kodeændring (Info.plist `RCTAsyncStorageExcludeFromBackup = false`), og teksterne skal så ændres tilbage.
