# A5 – Nulpunktsmåling ved lancering af 2.0.0 (UDKAST)

**Til:** ejeren. **Dato:** 6.12.2026. **Grundlag:** BESLUTNINGSLOG 6.12.2026 ("A5 nulpunktsmåling ved lancering (ingen kode)") og `plan/17-forbedringsforslag.md` #3 (gren `claude/next-gen-design`).
**Regel:** **ingen ny kode og ingen ny tracking.** Alt nedenfor læses i værktøjer, du allerede har adgang til. Formålet er et nulpunkt: tal fra de første 30 dage, som senere ændringer (sæson-banner, rewarded-belønning, rating-prompt osv.) kan sammenlignes med.

## 1. Hvad findes i appen i dag (kontrolleret i koden)

Kontrolleret på `origin/claude/batch2-candidate` @ `31c5796`, `artifacts/club-empire/package.json`:

| Kilde | I appen? | Betydning |
|---|---|---|
| **App Store Connect Analytics** (Apple) | Ja, automatisk for alle App Store-apps | Installationer, sessioner, aktive enheder, fastholdelse, nedbrud. **Kun brugere, der har sagt ja til at dele analysedata med udviklere** |
| **RevenueCat** (`react-native-purchases` 10.16.1) | Ja | Køb, omsætning, refusioner, betalende kunder |
| **AdMob** (`react-native-google-mobile-ads` 17.4.0) | Ja | Visninger, fill, eCPM, indtjening pr. annonceenhed |
| App Store Connect **Sales and Trends** | Ja, automatisk | Downloads, IAP-enheder, proceeds pr. dag og land |
| **Crashlytics, Firebase, Sentry** eller anden crash-SDK | **Nej** | Nedbrud ses kun i ASC (og i Xcode Organizer, som kræver en Mac) |
| Egen analyse eller event-tracking | **Nej** (med vilje, `privacy.md` §1) | Spillets indhold (fx hvilken sæson spilleren er nået til) kan **ikke** måles uden ny tracking |
| Egen server (`club-empire.replit.app`) | Kun shop-data | Kender shop-wallets, køb, sponsorbonusser. Intet om sæson eller spilletid |

## 2. Nøgletal og hvor de kommer fra

| # | Nøgletal | Kilde | Hvor (menunavne ikke kontrolleret på skærmen) | Bemærk |
|---|---|---|---|---|
| 1 | **Fastholdelse D1 / D7 / D14** | ASC Analytics | Apps → Football Club Inc → Analytics → **Retention** | Apple viser dag 1, 7, 14 og 28 ([Apple: app retention](https://developer.apple.com/help/app-store-connect-analytics/engagement/app-retention)). Kun opt-in-brugere |
| 2 | **Fastholdelse D30** | ASC Analytics | Samme sted | Apple viser **D28**, ikke D30. **Brug D28 som D30.** Skriv "D28" i skemaet, så tallet ikke forveksles |
| 3 | **Sessioner pr. dag** og **sessioner pr. aktiv enhed** | ASC Analytics | Analytics → Usage / Metrics: **Sessions**, **Active Devices** | Sessioner ÷ aktive enheder = sessioner pr. aktiv enhed. Kun opt-in |
| 4 | **Installationer / downloads pr. dag** | ASC Analytics og Sales and Trends | Analytics → Acquisition (**First-Time Downloads**), Sales and Trends | Bruges som nævner for købskonvertering |
| 5 | **Sæson nået** | **Ingen kilde** | – | Kan ikke måles uden ny tracking, og det er udelukket. Notér "ikke målt". Kvalitativt signal: anmeldelser i ASC (Ratings and Reviews), der nævner divisioner/oprykning, og din egen spiltest |
| 6 | **Køb pr. dag** (antal og pr. pakke) | RevenueCat (primær), ASC Sales and Trends (kontrol) | RevenueCat → projektet → **Overview** / **Charts** (Revenue, Transactions, Conversion to paying) og **Customers** | Brug kun **Production**-data (sandbox-filter fra). Pr. produkt: Small, Club, Major, Elite, Empire, Remove Ads |
| 7 | **Omsætning pr. dag** og **refusioner** | RevenueCat | Charts → Revenue, Refunds | Plan/17 #2 bruger refusioner som tegn på utilfredshed med pakketeksten |
| 8 | **Købskonvertering** | Udregnes | – | Unikke betalende kunder (RevenueCat) ÷ downloads (ASC). Grov, fordi ASC-tallene er opt-in og RevenueCat ikke er |
| 9 | **Annoncer pr. dag** | AdMob | AdMob → Apps → Football Club Inc → **Reports**: Impressions, Match rate/Fill, eCPM, Estimated earnings, opdelt pr. annonceenhed | Interstitial (`…/6180990767`) og rewarded (`…/1942362858`) for sig. Rewarded pr. aktiv enhed = rewarded-visninger ÷ aktive enheder (ASC) |
| 10 | **Crash-fri rate** | ASC Analytics | Analytics → **Crashes** (og Sessions) | Crash-fri sessioner ≈ 1 − (nedbrud ÷ sessioner). Kun opt-in. Ingen stakspor på Windows. Mangler du detaljer, kan TestFlight-feedback i ASC hjælpe |
| 11 | **Bedømmelser** | ASC | Ratings and Reviews | Antal og gennemsnit pr. uge (måles før rating-prompten i plan/17 #5) |

**Forbehold (gælder alle ASC-tal):** de er forsinkede 1–2 døgn, dækker kun opt-in-brugere og vises først, når der er nok data ([Apple: Analytics dashboard](https://developer.apple.com/help/app-store-connect-analytics/overview/analytics-dashboard/)). Brug dem som **retning**, ikke som præcise tal. RevenueCat og AdMob tæller alle brugere.

**Hvornår er tallene modne?** D1 for lanceringsdagen (10.12.) kan aflæses fra ca. 12.12., D7 fra ca. 18.12., D14 fra ca. 25.12. og D28 fra ca. 8.1.2027.

## 3. Hvad du **ikke** skal gøre

- Ingen ny SDK (Firebase, Crashlytics, Sentry m.fl.) og ingen nye events i appen. Det kræver kode, ændrer privatlivssvarene i App Store Connect (`privacy.md` §2) og er ikke besluttet.
- Ingen ændring af RevenueCat- eller AdMob-opsætning for at få flere tal.
- Tallene behandles som aggregater. Kopiér ikke enkeltkunders ID'er (`ce_…`, RevenueCat App User ID) ind i skemaet.

## 4. Skabelon – de første 30 dage

Kopiér til et regneark. Udfyld **dagligt** de fire første kolonner (5 minutter), og **ugentligt** resten. Skriv "–" for "ikke tilgængelig endnu" og "ikke målt" for sæson.

### 4.1 Dagligt (dag 1 = 10.12.2026)

| Dag | Dato | Downloads (ASC) | Køb, antal (RC, Production) | Omsætning (RC) | Refusioner (RC) | Interstitial-visninger (AdMob) | Rewarded-visninger (AdMob) | AdMob-indtjening | Sessioner (ASC) | Aktive enheder (ASC) | Nedbrud (ASC) | Noter (release, fejl, anmeldelser) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 10.12. | | | | | | | | | | | Release |
| 2 | 11.12. | | | | | | | | | | | |
| 3 | 12.12. | | | | | | | | | | | |
| … | … | | | | | | | | | | | |
| 30 | 8.1. | | | | | | | | | | | |

### 4.2 Ugentligt (hver mandag)

| Uge | Periode | D1 (lanceringskohorte) | D7 | D14 | D28 (= "D30") | Sessioner pr. aktiv enhed | Crash-fri sessioner | Betalende kunder i alt (RC) | Konvertering (betalende ÷ downloads) | Køb pr. pakke (S/C/M/E/Em/RA) | Rewarded pr. aktiv enhed | Bedømmelser (antal / gns.) | Sæson nået |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 10.–16.12. | | – | – | – | | | | | | | | ikke målt |
| 2 | 17.–23.12. | | | – | – | | | | | | | | ikke målt |
| 3 | 24.–30.12. | | | | – | | | | | | | | ikke målt |
| 4 | 31.12.–6.1. | | | | – | | | | | | | | ikke målt |
| 5 (dag 29–30) | 7.–8.1. | | | | | | | | | | | | ikke målt |

### 4.3 Nulpunktet (udfyldes 8.1.2027)

| Nøgletal | Nulpunkt (dag 1–30) | Kilde |
|---|---|---|
| D1 / D7 / D14 / D28 (gns. af kohorterne) | | ASC |
| Sessioner pr. aktiv enhed pr. dag | | ASC |
| Crash-fri sessioner | | ASC |
| Køb pr. dag (gns.) og omsætning pr. dag | | RevenueCat |
| Konvertering til betalende | | RevenueCat + ASC |
| Refusionsrate (refusioner ÷ køb) | | RevenueCat |
| Interstitial- og rewarded-visninger pr. dag | | AdMob |
| Rewarded-visninger pr. aktiv enhed | | AdMob + ASC |
| Sæson nået | ikke målt (ingen kilde uden ny tracking) | – |

**Hold i skemaet styr på:** dagen for hver ny build eller serverændring (fx L-1 aktivering af live-køb, en hotfix). Ellers kan en ændring i tallene ikke forklares.
