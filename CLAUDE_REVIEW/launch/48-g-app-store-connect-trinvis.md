# 48 – Trin G: App Store Connect, trin for trin (10.12.2026)

**Til:** ejeren.
**Grundlag:**
- Røgtest af build 10: OK med én accepteret afvigelse (§0).
- K1–K4: OK.

**Teksterne** står i [43](43-app-store-connect.md). Denne fil giver **rækkefølgen** og kontrollerne. Menunavne i App Store Connect (ASC) er ikke kontrolleret af os; følg betydningen.

**Regler:**
- Alt kan rettes frem til indsendelsen.
- Tryk **aldrig** "Add for Review", "Submit for Review" eller "Submit to App Review" i trin G. Det er trin H og kræver din særskilte godkendelse.
- Aktivér ikke produktionskøb (C3). Udgiv ikke.
- Tag et skærmbillede af hver færdig side til min gennemgang (G7).

---

## 0. Vurdering af røgtesten og K1–K4

**Punkt 5 (Contact Support åbner ikke Mail) – accepteret, ikke en blokering.**
- Appen kalder iOS med et `mailto:`-link. Kan iOS ikke åbne en mail-app, viser appen med vilje teksten "No mail app could be opened. Write to kontakt@as-studio.dk." (`app/settings.tsx`).
- Det er den adresse, du så. Det er altså appens indbyggede reservevej, der virkede, og ikke et nedbrud. Det sker typisk, når Apples Mail-app er slettet eller ikke er sat op på telefonen.
- Kontakten er sikret tre steder: adressen i appen, supportsiden (Support URL) og kontaktfelterne i ASC. Det dækker Apples krav om en kontaktmulighed.
- **Ingen ny build.**
- **Valgfri kontrol (1 min):** Skriv `mailto:kontakt@as-studio.dk` i Safaris adressefelt på samme iPhone.
  - Åbner Safari heller ikke en mail-app, er det telefonens opsætning.
  - Åbner Safari Mail, men appen gør ikke, så sig det til mig. Det noteres til 2.0.1, men blokerer ikke.

**K1–K4 – godkendt:**
- **K3:** Loggen fra Republish i C2.5 er ikke dokumenteret. Fingeraftrykket i K3b er dog uændret, og det beviser objektivt, at databasen ikke blev ændret. Godkendt.

**Endelig GO/NO-GO:**

| Trin | Afgørelse |
|---|---|
| **G – App Store Connect** | **GO nu** |
| **H – Submit for Review** | **GO fredag 11.12.**, når G1–G6 er afkrydset og jeg har gennemgået G7. Ellers mandag 14.12. |
| **C3 – aktivering af live-køb** | **NO-GO** indtil Apples godkendelse og den rettede vejledning |
| **Release** | **NO-GO** indtil din særskilte godkendelse søndag 20.12. |

---

## G1 – Aftaler (først; kan blokere alt andet)

☐ ASC → **Business** (tidligere "Agreements, Tax, and Banking") → **Paid Apps** = **Active**, med skat og bank udfyldt.

Står den ikke som Active, kan IAP'erne ikke indsendes. **STOP**, og send mig et skærmbillede.

---

## G2 – In-App Purchases (kan tage tid; start her)

ASC → appen → **Monetization → In-App Purchases** (eller "Features → In-App Purchases").

**Remove Ads** og **Empire Investment** står i RevenueCat som "Missing Metadata". For hver af de to:
1. ☐ **Reference Name / Product ID:** ret dem ikke.
2. ☐ **Price:** se fil 43 §9. Remove Ads 39 kr., Empire Investment 179 kr.
3. ☐ **App Store Localization:** mindst én sprogversion, English (U.S.), med:
   - Display Name: `Remove Ads` / `Empire Investment`;
   - Description: `Removes the ads shown between matches.` / `Club cash worth about 340 minutes of income.`
4. ☐ **Review Information → Screenshot:** et skærmbillede af Shop-skærmen fra build 10, hvor produktet er synligt. Mærket "Apple Sandbox" er fint her.
5. ☐ **Review Notes** (valgfrit): `Shop: tap the cash balance at the top, or Business tab → Club shop.`
6. ☐ **Gem.** Status skal nu være **"Ready to Submit"**. Står der stadig "Missing Metadata": tag et skærmbillede af siden, og se, hvilket felt der er markeret.

☐ Kontrollér, at de **fire andre** (Small, Club, Major og Elite Investment) også står som **"Ready to Submit"**, med priserne 9, 19, 39 og 79 kr.

**STOP**, hvis et produkt ikke kan komme til "Ready to Submit".

---

## G3 – App Information (gælder appen, ikke kun versionen)

☐ Name, Subtitle, Category og Content Rights: fil 43 §1.
☐ **Privacy Policy URL:** `https://as-studio.dk/footballclubinc/privacy.html`.
☐ **Age Rating:** spørgeskemaet efter fil 43 §6. Resultat **4+**, Made for Kids **No**. Brug ikke "Override".

---

## G4 – App Privacy (revideret 10.12 aften – erstatter fil 43 §7's formålskolonne)

**Kildestatus.** Apples definition af tracking og RevenueCats vejledning er læst 10.12. Googles side "App Store data disclosure" (developers.google.com/admob/ios/privacy/data-disclosure) **kan stadig ikke hentes herfra**. Rækkerne mærket (G) bygger derfor på min viden og skal tjekkes af dig mod Googles side.

**Konfigurationen i build 10 (kontrolleret @ 1bbaaff):**
- AdMob 17.4.0 med `requestNonPersonalizedAdsOnly: true`. Ingen ATT-prompt.
- Privacy manifest: `NSPrivacyTracking: false`, ingen tracking-domæner. SKAdNetwork-ID'er er til stede (SKAdNetwork er Apples privatlivsbevarende attribution, ikke tracking).
- RevenueCat 10.16.1 med eget anonymt app-user-ID (`ce_<uuid>`). Ingen `setAttributes`/`setEmail`/`collectDeviceIdentifiers`.
- Ingen analyse- eller crash-SDK (ingen Firebase, Sentry, Amplitude eller Mixpanel). Contact Support er kun `mailto`.

**Tracking = No – begrundelse.** Fravær af ATT og IDFA er ikke nok i sig selv. Svaret hviler på alle tre punkter:
1. Apple definerer tracking som at koble data fra appen med **tredjepartsdata til målrettet annoncering eller annoncemåling**, eller at dele data med datamæglere.
2. Vi beder Google om ikke-personaliserede annoncer, så ingen profil- eller interessemålretning. Uden ATT får SDK'et intet IDFA.
3. Vi deler ikke data med datamæglere. Undtagelsen for svindelforebyggelse dækker Googles brug til fraud prevention.

**Restrisiko:** Google bruger IP og IDFV til frekvensbegrænsning og aggregeret annoncerapportering.
☐ **Tjek:** hvis Googles tabel markerer en datatype som "used for tracking" **uden** IDFA, så STOP og send mig et skærmbillede. Så skal vi enten have ATT (ny build) eller fjerne den datatype. Vi svarer **aldrig** "Yes" til tracking uden ATT.

**ENDELIG TABEL v2 (10.12 – verificeret mod SDK-manifesterne; erstatter alle tidligere tabeller og fil 43 §7)**

Kilder (hentet og læst 10.12, alle checksummer kontrolleret):
- Google Mobile Ads SDK **13.10.0**: `googlemobileadsios-spm-13.10.0.zip`, SHA-256 `04a18e81…d5321c` = Googles SPM-manifest, `PrivacyInfo.xcprivacy`.
- UMP **3.1.0**: `googleusermessagingplatformios-spm-3.1.0.zip`, SHA-256 `90fe6bf3…6db231` = Googles SPM-manifest, `PrivacyInfo.xcprivacy`.
- RevenueCat iOS **5.99.0** (react-native-purchases 10.16.1 → PurchasesHybridCommon 19.17.0 → RevenueCat 5.99.0): `Sources/PrivacyInfo.xcprivacy` fra RevenueCats repo, tag 5.99.0.
- Appens eget manifest og egen kode @ 1bbaaff.

| # | Datatype | Linked | Tracking | Purposes | Kilde |
|---|---|---|---|---|---|
| 1 | Identifiers → **User ID** | **Yes** | No | App Functionality, Analytics | Egen server + RevenueCat (shop-ID `ce_<uuid>`). Står ikke i noget SDK-manifest: det er vores egen indsamling |
| 2 | Identifiers → **Device ID** | **Yes** | **No** ⚠ | Third-Party Advertising, Developer's Advertising or Marketing, Analytics | GMA: linked true, **tracking true** |
| 3 | Purchases → **Purchase History** | **Yes** | No | App Functionality, Analytics | RevenueCat-manifest: App Functionality, linked false. Vores server gemmer købene under shop-ID'et → Linked Yes (ejerbeslutning 15). Analytics: RevenueCats vejledning (dashboard og diagrammer) |
| 4 | Location → **Coarse Location** | **Yes** | No | Third-Party Advertising, Developer's Advertising or Marketing, Analytics, App Functionality | GMA: linked true, 3 formål. UMP: App Functionality |
| 5 | Usage Data → **Product Interaction** | **Yes** | No | Third-Party Advertising, Developer's Advertising or Marketing, Analytics, App Functionality | GMA: linked true. UMP: App Functionality |
| 6 | Usage Data → **Advertising Data** | **Yes** | No | Third-Party Advertising, Developer's Advertising or Marketing, Analytics | GMA: linked true |
| 7 | Diagnostics → **Crash Data** | **No** | No | Analytics | GMA: linked false, kun Analytics |
| 8 | Diagnostics → **Performance Data** | **No** | No | Third-Party Advertising, Developer's Advertising or Marketing, Analytics, App Functionality | GMA: linked false. UMP: App Functionality, linked false |
| 9 | Diagnostics → **Other Diagnostic Data** | **No** | No | Third-Party Advertising, Developer's Advertising or Marketing, Analytics | GMA: linked false |

Alt andet er Not collected. Det gælder også Contact Info og User Content: Contact Support er kun mailto, og appen sender intet.

**Rettelser i forhold til v1 (10.12):**
- **App Functionality fjernet** fra Device ID, Advertising Data, Crash Data og Other Diagnostic Data. Intet manifest angiver det der. Det bevares kun, hvor UMP angiver det (4, 5, 8) og for 1 og 3.
- **Developer's Advertising or Marketing tilføjet** på alle Google-typer undtagen Crash Data, fordi Googles manifest angiver det. Vi viser ikke selv egne annoncer; formålet er Googles erklærede brug.
- **Diagnostics Linked = No** (7–9), som Googles og UMP's manifest angiver.
- **Min tidligere påstand er forkert og trukket tilbage:** jeg skrev, at "Google deklarerer tracking-domæner, som iOS blokerer". GMA 13.10.0's manifest har hverken `NSPrivacyTracking` eller `NSPrivacyTrackingDomains`.

**⚠ Device ID – Tracking: afvigelse fra manifestet, kræver ejerens bevidste beslutning**

Googles manifest erklærer Device ID som **tracking = true**. Det er en statisk erklæring for SDK'ets maksimale brug, dvs. med IDFA, når brugeren har givet ATT-tilladelse.

Vores konkrete konfiguration (verificeret i koden @ 1bbaaff):
- Ingen `NSUserTrackingUsageDescription` og intet ATT-kald nogen steder. iOS kan derfor aldrig vise ATT-prompten, status forbliver "not determined", og SDK'et får **kun nuller som IDFA**.
- Kun ikke-personaliserede annoncer (`requestNonPersonalizedAdsOnly: true`). Appens eget manifest har `NSPrivacyTracking: false`.
- Det Device ID, SDK'et kan få, er **IDFV**. Det er knyttet til udbyderen og kan ikke kobles på tværs af andre firmaers apps.

Vurdering: med denne konfiguration sker der ikke tracking efter Apples definition, så **Tracking = No er retvisende**.

**IKKE VERIFICERET:** hvordan Google internt bruger IDFV. Det står ikke i manifestet, og jeg har ikke selv læst Googles dokumentationsside (den kan ikke slås op herfra).

Risiko: Apples privatlivsrapport for buildet (sammenlagt fra SDK-manifesterne) vil vise "Device ID – tracking". En reviewer kan spørge til uoverensstemmelsen. Review Notes forklarer det allerede ("non-personalised only … does not track users and does not show the App Tracking Transparency prompt").

Alternativet, Tracking = Yes, kræver ATT-prompt efter retningslinje 5.1.2. Det betyder ny build og er uden for den nuværende godkendelse.
☐ ejeren: **Tracking = No** for Device ID (anbefalet) / ønsker i stedet ATT i en senere build.

### G4-dossier: Tracking = No for Device ID (10.12)

Kilder hentet og læst 10.12:
- **Apple:** "User Privacy and Data Use" og "App Privacy Details" (developer.apple.com).
- **Google:** "App store data disclosure" (opdateret til SDK 13.12.0), "Privacy strategies", "Ad serving modes", "IDFA message" og "Targeting" (developers.google.com).

**Spørgsmål 1 – Kan Google bruge andre identifikatorer end IDFA til tracking på tværs af virksomheder?**
- Googles side nævner som Device ID: *"the device's advertising identifier or other app- or developer-bounded device identifiers"*. Altså IDFA, eller identifikatorer, der er bundet til appen eller udvikleren: IDFV og Googles "Publisher first-party ID".
- Apple om IDFV: *"may be used for analytics across apps from the same content provider … ATT is not required. The IDFV may not be combined with other data to track a user across apps and websites owned by other companies."*
- Apple om andre ID'er: tracking kræver ATT uanset identifikator (hashet e-mail, session-ID, fingerprint og device-graph-ID'er). Fingerprinting er forbudt, og apps med SDK'er, der fingerprinter, kan afvises.
- Google: ved ATT-afvisning (og dermed også uden ATT) *"doesn't send IDFA in the ad request"*.
- **Svar:** teknisk kan en server altid forsøge at koble via IP eller enhedssignaler. Det er forbudt efter Apples regler, og Google oplyser ikke, at det sker. De identifikatorer, Google selv nævner ud over IDFA, er alle bundet til udvikleren og dermed tilladt uden ATT. **Googles interne serverpraksis kan ikke verificeres** af os eller af nogen anden udvikler.

**Spørgsmål 2 – Er ikke-personaliserede annoncer nok?**
- Ikke alene. Google: NPA *"don't use cookies or mobile ad identifiers for ad targeting, [but] do still use cookies or mobile ad identifiers for frequency capping and aggregated ad reporting."* Aggregeret rapportering er en form for annoncemåling.
- Det afgørende for Apples definition er, om data fra vores app **kobles med andre virksomheders data via en fælles identifikator**. Uden ATT findes der ingen sådan identifikator. Det, der er tilbage, er udviklerbundet (IDFV / publisher first-party ID) og må efter Apple bruges uden ATT. Tracking = No hviler derfor på **NPA + intet IDFA tilsammen**, ikke på NPA alene.
- SKAdNetwork (cstr6suwn9) er Apples egen privatlivsbevarende attribution og kræver ikke ATT.

**Spørgsmål 3 – Kan vi dokumentere, at vores konfiguration ikke bruger de trackingfunktioner, Google deklarerer?**
- ✔ **Verificeret i koden @ 1bbaaff:**
  - ingen `NSUserTrackingUsageDescription` og intet ATT-kald, så IDFA er altid nuller;
  - `requestNonPersonalizedAdsOnly: true` på alle annonceanmodninger;
  - appens manifest har `NSPrivacyTracking: false`;
  - ingen mediation (kun Google som annoncekilde);
  - ingen andre annonce- eller analyse-SDK'er.
- ✔ **Google bekræfter:** uden ATT sendes IDFA ikke.
- ◐ **Slutning, ikke Googles ordlyd:** manifestets "Device ID – tracking: true" dækker IDFA-tilfældet. Google forklarer ikke flaget pr. identifikator.
- ✖ **Ikke verificerbart:** Googles server-side brug af IP/IDFV.
- ⚠ **Fundet 10.12:** Googles **"Publisher first-party ID"** er slået til som standard (SDK ≥ 10.14.0), og build 10 slår det ikke fra. Google beskriver det som *"to help you deliver more relevant and personalized ads by using data collected from your apps"*. Det er bundet til udvikleren, ikke på tværs af virksomheder, så det er **ikke tracking efter Apples definition**, og NPA-flaget slår personalisering fra pr. anmodning. Det kan slås fra med `setPublisherFirstPartyIdEnabled(false)`, som findes i react-native-google-mobile-ads 17.4.0, men det kræver en kodeændring og en ny build. **Anbefaling: 2.0.1 som skærpelse, ikke nødvendigt nu.**

**Konklusion:** Tracking = No for Device ID er **dokumenteret for alt, vi kontrollerer**. Den eneste restusikkerhed er Googles egen server-praksis, som ingen udvikler kan revidere. Apple placerer ansvaret hos udvikleren ("responsible for all code included in their apps").

Sammenligning af mulighederne:

| Mulighed | Risiko |
|---|---|
| **A. Tracking = No, build 10 (anbefalet)** | Lav. Etiket, Review Notes og konfiguration er indbyrdes konsistente. Privatlivsrapporten viser Googles statiske flag; Review Notes forklarer. |
| B. Tracking = Yes uden ATT | Høj. Selvmodsigende: Apple kræver ATT, når appen erklærer tracking (5.1.2) → sandsynlig afvisning. |
| C. Ny build med ATT | Strider mod jeres valg (NPA uden ATT) og kræver ny build og test. |
| D. Ny build, der slår Publisher first-party ID fra | Ændrer ikke svaret (det er ikke tracking). Kun skærpelse, derfor 2.0.1. |

### G4 – Developer's Advertising or Marketing

Apples definition: *"displaying first-party ads in your app, sending marketing communications directly to your users, or sharing data with entities who will display your ads"*. Det handler om **udviklerens egne** annoncer.
- Googles datadisclosure-side nævner kun *"third-party advertising and analytics"* og *"displaying ads"*, ikke udviklerens egen markedsføring. Formålet står kun i manifestet, som er en statisk erklæring for alle AdMob-kunder.
- Vi viser ingen egne annoncer (ingen house ads eller krydspromovering i koden). Vi sender ingen markedsføring til brugerne (appen indsamler ingen kontaktdata). Vi deler ikke data med nogen, der viser annoncer for os.
- **Anbefaling: deklarér det IKKE**, forudsat at ejeren bekræfter to forhold i AdMob/Google Ads:
  - ✔ ingen **house ads/egne kampagner** i AdMob for appen (bekræftet af ejeren 10.12);
  - ✔ ingen **Google Ads-app-kampagne** for Football Club Inc., der er koblet til AdMob-kontoen (bekræftet af ejeren 10.12).

  Ændres det senere, opdateres App Privacy (kræver ikke ny build).

**ENDELIG TABEL v3 (10.12) – ✔ GODKENDT af ejeren 10.12** (Tracking = No med den beskrevne restusikkerhed om Googles interne databehandling). Det er den tabel, der udfyldes i G4:

| # | Datatype | Linked | Tracking | Purposes |
|---|---|---|---|---|
| 1 | User ID | Yes | No | App Functionality, Analytics |
| 2 | Device ID | Yes | No | Third-Party Advertising, Analytics |
| 3 | Purchase History | Yes | No | App Functionality, Analytics |
| 4 | Coarse Location | Yes | No | Third-Party Advertising, Analytics, App Functionality |
| 5 | Product Interaction | Yes | No | Third-Party Advertising, Analytics, App Functionality |
| 6 | Advertising Data | Yes | No | Third-Party Advertising, Analytics |
| 7 | Crash Data | No | No | Analytics |
| 8 | Performance Data | No | No | Third-Party Advertising, Analytics, App Functionality |
| 9 | Other Diagnostic Data | No | No | Third-Party Advertising, Analytics |

Regel: tabel v2 følger manifesterne. Fravigelser er kun Device ID-tracking (⚠ ovenfor) og Linked Yes for 1 og 3 (vores egen server).

☐ Tryk **Publish** i App Privacy. Det offentliggør kun etiketten sammen med appen, ikke appen selv.

---

## G5 – Pricing and Availability

☐ **Price:** Free.
☐ **Availability:** dit valg af lande (fil 43 §8). **Fravælg China mainland** (anbefalet, se nedenfor).

**China mainland.** "Security Assessment Required" og "AIGC Services Declaration Required" er Apples nye overholdelseserklæringer for Kina (frist 31.1.2027 for eksisterende apps). Hertil kommer, efter min viden, at spil i Kina kræver en kinesisk spillicens (ISBN/NPPA). Den har vi ikke. Apples sider, som vi læste i dag, nævner den ikke direkte, så det er ikke verificeret her.
Ifølge Apple:
- et fravalgt land får ikke appen;
- appen udgives i alle andre valgte lande;
- et land kan vælges til igen senere.

Appen har aldrig været i Kina, så ingen brugere rammes. Fravalget fjerner erklæringskravet, så det ikke kan forsinke review. (Det sidste er min slutning: kravet gælder apps, der er tilgængelige i Kina.)
☐ **Pre-order:** No.

---

## G6 – Versionssiden 2.0.0 (fil 43 §10)

1. ☐ **Version:** 2.0.0.
2. ☐ **Screenshots:** fil 43 §11. Kræves: 6,3" (1206 × 2622 eller 1179 × 2556). Anbefales: 6,9" (1320 × 2868).
   - Intet "Test Ad", "Apple Sandbox", "Load test save" eller "kids" må være synligt.
   - Settings må ikke vises.
3. ☐ **Promotional Text, Description, Keywords og What's New:** fil 43 §2–§5.
4. ☐ **Support URL:** `https://as-studio.dk/footballclubinc/`. Marketing URL er valgfri.
5. ☐ **Copyright:** `© 2026 AS Studio`.
6. ☐ **Build:** vælg **2.0.0 (10)**. Spørger ASC om eksportkontrol (encryption), skal svaret svare til buildets indstilling: ingen ikke-undtaget kryptering (`usesNonExemptEncryption: false`). Normalt spørger ASC slet ikke.
7. ☐ **In-App Purchases:** versionssiden har ikke længere en IAP-sektion. IAP'erne knyttes via udkastet til indsendelse, se **G6b**.
8. ☐ **App Review Information:**
   - Sign-in required: **fra**.
   - Kontakt: dit navn, telefon og e-mail, kun i felterne og ikke i Notes.
   - **Notes:** fil 43 §12, ordret.
9. ☐ **Version Release:** **"Manually release this version"**. Det er afgørende for planen.
10. ☐ **Phased Release:** fra.
11. ☐ **Save.** Gå derefter til G6b.

### G6b – Samlet udkast (draft submission) – sender intet til Apple

Ifølge Apples vejledning (læst 10.12):
- **"Add for Review" lægger kun elementet i et udkast (Draft).** Intet sendes til App Review, før der trykkes **"Submit for Review"** i indsendelsesvinduet.
- Den første consumable og den første non-consumable **skal** indsendes sammen med en ny appversion. Version 2.0.0 og alle 6 IAP'er skal derfor ligge i **samme udkast**.

Trin:
1. ☐ Version 2.0.0 → **Add for Review** (øverst til højre) → **Create New Submission**. Hvis ASC viser Submit-vinduet: **luk det uden at trykke Submit for Review**.
2. ☐ For hver af de 6 IAP'er (Monetization → In-App Purchases → produktet) → **Add for Review** → vælg **det eksisterende udkast** (ikke "Create New Submission").
3. ☐ Kontrollér under **App Review → Drafts / Submissions**, at udkastet indeholder **7 elementer**: 1 version + 6 IAP'er.
4. ☐ **STOP.** Tryk **ikke** "Submit for Review". Det er trin H og kræver dit særskilte ja efter G7.

Bemærk: Apple dokumenterer ikke, hvordan man fjerner et enkelt element fra et udkast. Hvis noget havner i et forkert udkast: send skærmbillede, og gør ikke mere.

**Valgfrit, kun efter dit særskilte ja:** App Store Server Notifications → RevenueCat. Det giver hurtigere besked om refusioner. Det er ikke et krav for indsendelsen. Sig til, så sender jeg den præcise vejledning.

---

## G7 – Afsluttende tjekliste (revideret 10.12 aften)

Send mig skærmbilleder af:
1. ☐ **G1** Agreements: Paid Apps = Active; skat og bank er udfyldt.
2. ☐ **G2** alle 6 IAP'er med status **"Ready to Submit"** (eller "Waiting for Review", hvis de allerede ligger i udkastet). Priser 9/19/39/79/179 og Remove Ads 39 kr.
3. ☐ **G3** App Information og Age Rating **4+**.
4. ☐ **G4** App Privacy-oversigten: alle rækker inkl. formål. Tracking: **No** overalt. Med din bekræftelse af, at Googles tabel ikke modsiger.
5. ☐ **G5** Pricing **Free**, landeliste **uden China mainland**.
6. ☐ **G6** hele versionssiden:
   - 8 screenshots i 6,3" (og evt. 6,9");
   - tekster;
   - build **2.0.0 (10)**;
   - Support URL og copyright;
   - App Review Information (sign-in fra, kontakt i felterne, Notes ordret fra fil 43 §12 + tilføjelsen nedenfor);
   - **Manually release**; phased release fra.
7. ☐ **G6b** udkastet med **7 elementer**. **Ikke** indsendt.
8. ☐ Screenshots godkendt af dig (ny pakke, se fil 49).

**Review Notes – kontrolleret mod build 10 @ 1bbaaff:** alle etiketter findes i koden. Det gælder:
- "Club shop", "Review", "Apple Sandbox", "Confirm test purchase", "Check secure receipt", "Restore purchases", "Remove optional ads", "Sponsor message", "Privacy policy", "Contact Support", "Ad privacy choices";
- interstitial efter hver 2. seniorkamp (`INTERSTITIAL_EVERY_SENIOR_MATCHES = 2`);
- sponsor-cooldown 24 t (serveren);
- offline-loft 2 t (`MAX_OFFLINE_SECONDS = 7200`);
- UMP-samtykke gater annonceanmodninger (`adConsent.ts`).

"Test Ad" er Googles egen mærkning på testannoncer og står derfor ikke i vores kode, som forventet. "The app does not track users" stemmer med G4.

**Anbefalet tilføjelse** (ved support-fallbacken, så en reviewer uden opsat Mail ikke ser det som en fejl). Erstat sætningen om Contact Support med:
`Settings also has a Support card with "Contact Support", which opens the device's own mail app. If the device cannot open a mail app, the app shows our support address instead.`

**Verifikation af fallback:** i koden (`app/settings.tsx` l. 28–31) vises "No mail app could be opened. Write to kontakt@as-studio.dk." kun, når iOS afviser at åbne mailto-linket. Er Mail installeret uden konto, åbner iOS Mail-opsætningen, og teksten vises ikke. Derfor er ordlyden rettet fra "no mail account is set up" til "cannot open a mail app". Fallback-teksten **er set på en enhed**: ved røgtest punkt 5 viste build 10 supportadressen (afsnit 0). Fallbacken er dermed verificeret i både kode og build.
✔ Godkendt af ejeren 10.12 (med rettet ordlyd).

Jeg svarer med GO/NO-GO til H og den præcise H-vejledning.

---

## Log

- 10.12: Ejer bekræftede ingen house ads og ingen koblede Google Ads-kampagner. Tabel v3 GODKENDT med Tracking = No. Build 10 bevares (uden ATT, kun NPA). Publisher first-party ID → vurderes i 2.0.1.

- 10.12: Tracking-dossier (Apple/Google-kilder). Tracking = No dokumenteret for alt, vi kontrollerer; Googles serverpraksis kan ikke verificeres. Publisher first-party ID fundet aktivt (ikke tracking; skærpelse i 2.0.1). Tabel v3 uden Developer's Advertising (afventer 2 ejerbekræftelser).

- 10.12: Tabel v2 verificeret mod manifesterne for GMA 13.10.0, UMP 3.1.0 og RevenueCat 5.99.0 (checksummer OK). Device ID-tracking afviger fra GMA-manifestet → ejerbeslutning. Ejer godkendte: China fravælges, support-tilføjelsen, fil 49.

- 10.12: endelig App Privacy-tabel med 9 datatyper (Diagnostics + Third-Party Advertising). Privacy manifest for SDK 13.10.0 ikke verificeret (download afvist).

- 10.12 aften: G4 revideret (formål inkl. App Functionality og tracking-begrundelse), China mainland fravælges (anbefaling), G6 trin 7 erstattet af G6b (samlet udkast), G7 revideret, Review Notes kontrolleret mod 1bbaaff.

| Trin | OK |
|---|---|
| G1 Paid Apps Active | ☐ |
| G2 6 × IAP "Ready to Submit" | ☐ |
| G3 App Information, 4+ | ☐ |
| G4 App Privacy publiceret | ☐ |
| G5 Pricing | ☐ |
| G6 Versionsside, build 10, 6 IAP, Manual release | ☐ |
| G7 Skærmbilleder sendt | ☐ |
