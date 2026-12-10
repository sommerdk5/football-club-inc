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

**ENDELIG TABEL (11.12 – erstatter tabellen ovenfor og fil 43 §7).** Grundlag:
- Googles side "App Store data disclosure" (sidst opdateret 7.8.2026, læst af ejeren/ChatGPT). Den siger, at diagnostik bruges til annoncering og analyse, og at performancedata kan deles med andre annonceaktører.
- RevenueCats vejledning.
- Buildets konfiguration @ 1bbaaff, Google Mobile Ads SDK **13.10.0** og UMP 3.1.0.

| # | Datatype | Collected | Linked | Tracking | Purposes |
|---|---|---|---|---|---|
| 1 | Identifiers → **User ID** | Yes | Yes | No | App Functionality, Analytics |
| 2 | Identifiers → **Device ID** | Yes | Yes | No | Third-Party Advertising, Analytics, App Functionality |
| 3 | Purchases → **Purchase History** | Yes | Yes | No | App Functionality, Analytics |
| 4 | Location → **Coarse Location** | Yes | Yes | No | Third-Party Advertising, Analytics, App Functionality |
| 5 | Usage Data → **Product Interaction** | Yes | Yes | No | Third-Party Advertising, Analytics, App Functionality |
| 6 | Usage Data → **Advertising Data** | Yes | Yes | No | Third-Party Advertising, Analytics, App Functionality |
| 7 | Diagnostics → **Crash Data** | Yes | Yes | No | Third-Party Advertising, Analytics, App Functionality |
| 8 | Diagnostics → **Performance Data** | Yes | Yes | No | Third-Party Advertising, Analytics, App Functionality |
| 9 | Diagnostics → **Other Diagnostic Data** | Yes | Yes | No | Third-Party Advertising, Analytics, App Functionality |

Alt andet er Not collected. Det gælder også Contact Info og User Content: Contact Support er kun mailto.

**Begrundelser:**
- **Third-Party Advertising under Diagnostics (7–9):** tilføjet. Google bruger diagnostik til annoncering og deler performancedata med andre annonceaktører.
- **App Functionality (2, 4–9):** Google fordeler ikke svindelforebyggelse på de enkelte datatyper. Det er et bevidst forsigtigt valg, fordi Google oplyser, at SDK-data bruges til svindel- og sikkerhedsformål. Apple tillader at deklarere for meget, men ikke for lidt. For 1 og 3 kommer formålet fra RevenueCat (kvitteringsvalidering og rettigheder).
- **Linked = Yes (alle):** det forsigtige valg. Det passer med politikken v2 (pseudonymt ID) og med, at Google ikke lover, at data er frakoblet brugeren.
- **Tracking = No (alle):**
  - appen beder aldrig om ATT, så iOS giver SDK'et intet IDFA;
  - Google deklarerer sine tracking-domæner i SDK'ets privacy manifest, og iOS blokerer forbindelser til dem uden ATT-samtykke;
  - vi anmoder kun om ikke-personaliserede annoncer;
  - vi deler intet med datamæglere.

  Dermed sker der ingen kobling med tredjepartsdata til målrettet annoncering eller annoncemåling i Apples forstand. Vi svarer aldrig "Yes" uden ATT.
- **IKKE VERIFICERET:** selve indholdet af `PrivacyInfo.xcprivacy` i SDK 13.10.0 (tracking-flag, domæner og datatyper). Download af Googles SDK-pakke blev afvist i denne session. Afviger manifestet fra tabellen ved en datatype, så vinder manifestet for "Collected" og "Purposes". Er en datatype markeret som tracking ud over IDFA-baserede kald: STOP.

Regel ved tvivl: Googles tabel vinder. Har Google et formål, som jeg ikke har, så tilføj det. Har jeg et formål, som Google ikke nævner, kan det blive stående (overdeklaration er tilladt, underdeklaration er ikke). Linked = Yes er det forsigtige valg og passer med politikken v2.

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
`Settings also has a Support card with "Contact Support", which opens the device's own mail app. If no mail account is set up on the device, the app shows our support address instead.`
☐ ejeren: godkendt / ikke ønsket.

Jeg svarer med GO/NO-GO til H og den præcise H-vejledning.

---

## Log

- 11.12: endelig App Privacy-tabel med 9 datatyper (Diagnostics + Third-Party Advertising). Privacy manifest for SDK 13.10.0 ikke verificeret (download afvist).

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
