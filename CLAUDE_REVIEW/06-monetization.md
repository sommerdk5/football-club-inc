# 06 – Monetisering: Football Club Inc. – Idle Football Tycoon

**Version:** 1.1.0 (iOS build 6) · **Bundle:** `dk.asstudio.footballclubinc` · **Review-dato:** 2026-12-03
**Rolle:** Monetization Specialist · **Omfang:** kun læsning af kildekode og dokumentation. Ingen filer i repoet er ændret, og der er ikke taget kontakt til RevenueCat, Apple, Google/AdMob. Der er ikke foretaget køb.

> **Vigtigt:** Der findes ingen live omsætningsdata. Alle tal for omsætning, konvertering, eCPM og effekt nedenfor er **antagelser** til planlægning. De er ikke målinger og må ikke bruges som prognose uden reelle data.

---

## 1. Sammenfatning

Monetiseringen er bygget forsigtigt og etisk. Der er fem consumable "cash packs", der skalerer med klubbens indtægt, ét engangskøb "Remove optional ads", en valgfri rewarded "sponsor message" og interstitials efter hver anden seniorkamp. Der er ingen bannere, ingen lootboxes, intet abonnement og ingen tilfældige betalte belønninger. Købene følger princippet "forspring, aldrig succes": de giver 12–340 minutters nettodriftsindtægt og kan ikke købe sportslige mål direkte. **Restore Purchases findes** (`CashShop.tsx:577-586`). Den gendanner det eneste non-consumable produkt, `ad_free`.

De største problemer er at gøre monetiseringen **driftsklar**, ikke at gøre den mere etisk:

1. **Kritisk:** Hvis den nuværende kode udgives uden ejerens live-flag og servergate, viser App Store-produktionsbuilden **Googles testannoncer** og en **"Paused"-købsoversigt**. Det giver ingen omsætning fra hverken annoncer eller køb, og teksten "Test ads only" er synlig (`ads.ts:118-130`, `SponsorMessage.tsx:277`, `CashShop.tsx:439-441, 496-504`). Det er bevidst fail-closed-design, men det skal aktiveres i den rigtige rækkefølge før lancering.
2. **Høj:** Sponsor message-belønningen er fast på **$20 pr. 24 timer** (`lib/api-zod/src/shop.ts:55`). Det spillets eget gratis sponsorbonus giver $500–1.000 i timen (`game/config.ts:99-102`, `engine.ts:435`). Den rewarded placering har derfor næsten ingen opfattet værdi og vil sandsynligvis få meget lav opt-in.
3. **Middel:** Topniveauet "Empire" (179 DKK / 340 min) giver **samme** minutter pr. krone som "Elite" (79 DKK / 150 min). Det er ingen mængderabat, og det svækker værdiopfattelsen af den største pakke.
4. **Middel:** Interstitial-pausen ser kun på *gameplay-handlinger* (`GameContext.tsx:258`), ikke på scroll og navigation. En annonce kan dukke op, mens spilleren læser eller navigerer.
5. **Middel:** Ad-free-ejere, der geninstallerer, får en ny anonym shop-identitet. Den serverbaserede ad-free sponsor-claim fejler derefter med "Check ad-free purchase", også selvom entitlementet er gendannet (dokumenteret i `docs/admob-ios.md`).

---

## 2. Metode

- Gennemlæsning af `components/ads.ts`, `adPolicy.ts`, `adConsent.ts`, `adState.ts`, `InterstitialPacer.tsx`, `SponsorMessage.tsx`, `CashShop.tsx`, `revenueCatProducts.ts`, `shopApi.ts`, `game/shopCredit.ts`, `lib/api-zod/src/shop.ts`, relevante dele af `game/engine.ts`, `game/config.ts`, `context/GameContext.tsx` og backend `artifacts/api-server/src/routes/shop.ts`.
- Gennemlæsning af `docs/*.md`, `.agents/memory/*.md` (admob-decisions, club-shop-principles, production-payment-verification, payment-test-constraints, expo-launch-preparation) og `VERSION_1_1_REPORT.md`.
- Beregning af værdistige (minutter pr. DKK) ud fra ejerens oplyste priser. **Priserne er ikke læst fra App Store Connect eller StoreKit.**
- **Ikke udført:** test på enhed, sandbox-køb, visning af annoncer, opslag i AdMob-, RevenueCat- eller App Store Connect-konsoller. Udsagn om runtime-adfærd bygger på kodelæsning, ikke på observation.

---

## 3. Katalog

### 3.1 In-app-køb (RevenueCat-offering `club_empire_cash`)

| Package | Apple Product ID | Type | DKK-pris (ejeroplyst, ikke verificeret) | Belønning | Ved gulv $4,45/min | Min/DKK |
|---|---|---|---:|---|---:|---:|
| `small_investment` | `club_empire_cash_small_v1` | Consumable | 9 | 12 min nettoindtægt | $53 | 1,33 |
| `club_investment` | `club_empire_cash_club_v1` | Consumable | 19 | 30 min | $134 | 1,58 |
| `major_investment` | `club_empire_cash_major_v1` | Consumable | 39 | 70 min | $312 | 1,79 |
| `elite_investment` | `club_empire_cash_elite_v1` | Consumable | 79 | 150 min | $668 | 1,90 |
| `empire_investment` | `club_empire_cash_empire_v1` | Consumable | 179 | 340 min | $1.513 | 1,90 |
| `ad_free` | `dk.asstudio.footballclubinc.remove_ads` | Non-consumable | **39 eller 49?** (se F-08) | Fjerner interstitials, sponsorbonus uden annonce | – | – |

Kilder: `components/revenueCatProducts.ts:1-33`, `lib/api-zod/src/shop.ts:1-52`, `docs/ios-sandbox-readiness.md:49-57`, `docs/production-payments-readiness.md` pkt. 6.

**Mekanik:**
- Belønningen beregnes som median af lokale indtægtsmålinger fra den seneste aktive time, med et gulv på $4,45/min (`game/engine.ts:292-308`). Beløbet låses i et server-quote, *før* StoreKit åbnes (`CashShop.tsx:345-374`, `shop.ts:268-339`). Spilleren ser det præcise cash-beløb og den lokaliserede butikspris i bekræftelsesdialogen (`CashShop.tsx:599-641`).
- Cash krediteres kun efter en verificeret RevenueCat-webhook og et ack (`shopApi.ts:206-229`, `game/shopCredit.ts`). Køb er idempotente via transaktions-id.
- Der er ingen tilfældige belønninger, ingen tidsbegrænsede tilbud og intet abonnement. ✅

### 3.2 Annonceplaceringer (AdMob, kun iOS)

| Placering | Format | Udløser | Frekvens | Belønning | Ad-free-adfærd |
|---|---|---|---|---|---|
| Efter kamp | Interstitial | Hver **2. seniorkamp** (`adPolicy.ts:38`), efter kampbanneret er lukket og efter ≥4 sek. uden gameplay-handling (`adPolicy.ts:40, 62-77`) | ca. 1 pr. 10 aktive minutter, når klubben er i liga (kamp hvert 5. min, `config.ts:51`) | – | Indlæses og vises aldrig (`InterstitialPacer.tsx:91-93`) |
| Shop → "Sponsor message" | Rewarded | Brugeren vælger det selv | 1 pr. 24 t (klient `adPolicy.ts:81` + server `shop.ts:42`) | **$20** fast (`api-zod/shop.ts:55`) | Bonus kan hentes uden annonce, samme cooldown |
| Bannere | – | – | Ingen | – | – |

Live-annoncer kræver **både** `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` **og** et verificeret StoreKit-miljø `production` (`adPolicy.ts:24-30`, `ads.ts:118-130`). Ellers bruges Googles demo-units (`adPolicy.ts:14-17`). Alle requests er non-personalised (`ads.ts:13`), og max content rating er PG (`ads.ts:49-53`).

### 3.3 Gratis indtægtskilder i spillet (til sammenligning)

- In-game sponsorbonus: `min(500..1000, max(25, net×10))` hvert 60. aktive minut efter første sæson (`engine.ts:435-436`, `config.ts:99-102`).
- Milestones og sæsonpræmier. Alt sportsligt indhold kan nås gratis. Ejerens simulering viser ligaadgang efter ca. 162 aktive minutter og division 1 i sæson 23–27 uden IAP eller annoncer (`docs/ios-sandbox-readiness.md:16-19`).

---

## 4. Fund

| ID | Severity | Område | Fund | Fil:linje |
|---|---|---|---|---|
| F-01 | **Kritisk** (omsætning) | Live-aktivering | En App Store-build uden `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` i build-env viser **Googles testannoncer** til rigtige brugere. Det giver ingen omsætning, mærkatet "Test Ad" vises, og teksten "Test ads only. No live ads are enabled in this build." står i shoppen. Flaget bages ind ved build. Det kan **ikke** slås til senere uden en ny binær. | `ads.ts:118-130`, `adPolicy.ts:24-30`, `SponsorMessage.tsx:277` |
| F-02 | **Kritisk** (omsætning) / se 09 | Køb i produktion | I produktion uden server-flaget `ENABLE_APPLE_PRODUCTION_PURCHASES` + produktions-webhook-secret går shoppen i `apple_read_only`: alle pakker står som "Paused", og teksten er "Live purchases are paused". Det er korrekt fail-closed, men giver ingen IAP-omsætning og ser ufærdigt ud for brugere. Serverflaget kan heldigvis slås til uden ny build. | `CashShop.tsx:144-159, 439-441, 474, 496-504`, `revenueCatProducts.ts:44-52`, `shop.ts:68-71` |
| F-03 | **Høj** | Rewarded-værdi | Sponsor message giver fast $20 pr. 24 t. Det svarer til ca. 4,5 minutters indtægt ved start og under 1 sekunds indtægt i sæson 26 ($3.108/min). Det gratis in-game sponsorbonus giver 25–50× så meget hver time. Placeringen har derfor næsten ingen værdi for spilleren. Effekt (antagelse): meget lav opt-in og næsten ingen rewarded-omsætning. Beløbet er en dokumenteret ejerbeslutning (`admob-decisions.md`). | `lib/api-zod/src/shop.ts:55`, `engine.ts:435`, `config.ts:99-102` |
| F-04 | **Middel** | Værdistige | Empire (340 min / 179 DKK) og Elite (150 / 79) har identisk min/DKK (1,90). Ved gulvet giver Empire faktisk *marginalt færre* dollars pr. krone ($8,45 mod $8,46). Toppakken har ingen mængdefordel, hvilket svækker opfattet værdi og ankerpris. | `api-zod/shop.ts:26-31`, `docs/ios-sandbox-readiness.md:57` |
| F-05 | **Middel** | Interstitial-UX | "Idle" måles kun via `markGameplayInteraction()`, som kaldes i `dispatch`. Scroll, fanebladsskift, åbning af kort, læsning af kampreferat og navigation nulstiller ikke tælleren. En interstitial kan derfor komme midt i en menuhandling, 4 sekunder efter sidste *køb eller handling*. | `GameContext.tsx:258`, `adState.ts:36-38`, `adPolicy.ts:62-77` |
| F-06 | **Middel** | Interstitial-frekvens | Der er intet loft pr. session eller pr. dag og intet minimumsinterval i tid. Kampintervallet er fast på 5 min, så frekvensen er i praksis ca. 6 pr. aktiv time. Det er moderat for idle-genren, men passive "lad-appen-køre"-sessioner får en annonce hvert 10. min, uanset om nogen kigger. Det kan også give lav viewability og dermed lavere eCPM (antagelse). | `adPolicy.ts:38, 62-77`, `InterstitialPacer.tsx:85-119` |
| F-07 | **Middel** | Ad-free efter geninstallation | Shop-identiteten er anonym og lokal. Efter geninstallation genskaber RevenueCat-restore `ad_free`-entitlementet, så interstitials forsvinder. Serverens ad-free sponsor-claim kræver dog et købsevent på *samme* `appUserId`, og TRANSFER-events behandles ikke. Spilleren ser derfor "Check ad-free purchase" og en forklaring, der beder om endnu en restore. Det opleves som "købt, men virker ikke". | `SponsorMessage.tsx:250-263`, `shop.ts:645-700`, `docs/admob-ios.md` ("Cross-device limits") |
| F-08 | **Middel** | Prisdokumentation | Remove Ads-prisen står som **49 DKK** i `docs/ios-sandbox-readiness.md:68` og **39 DKK fra 4. december** i `docs/production-payments-readiness.md` (pkt. 6). Appen viser altid StoreKit-prisen, så selve funktionen er korrekt, men ejeren bør bekræfte den gældende pris i App Store Connect. | se filer |
| F-09 | **Lav** | Consumable-værdi | Gemmedata er kun lokale. Ubrugt eller brugt købt cash forsvinder ved "Reset club" (der advares om det, `more.tsx:194`), ved sletning af appen og ved skift af enhed. Consumables kan ikke gendannes. Det er tilladt af Apple, men en risiko for refusion og dårlige anmeldelser. | `CashShop.tsx:586`, `app/(tabs)/more.tsx:194` |
| F-10 | **Lav** | Quote-tillid | Serveren bruger klientens `referenceRate` (kun gulv og loft på $2 mia.). En manipuleret klient kan få et kæmpe quote for 9 DKK. Spillet er single-player uden PvP eller leaderboard, så det påvirker kun spillerens egen save. Det er dokumenteret som accepteret. | `shop.ts:276-281`, `api-zod/shop.ts:43-52` |
| F-11 | **Lav** | Refusion | Allerede anvendt cash kan ikke trækkes tilbage efter refusion (dokumenteret). Det er acceptabelt for et single-player-spil. | `docs/production-payments-readiness.md` ("Refund limitation") |
| F-12 | **Lav** | Consent-UX | UMP køres ved app-start via `InterstitialPacer` (`InterstitialPacer.tsx:40-64`). "Ad privacy choices" vises kun i Shop → Sponsor message, og kun når Google kræver det. Der er intet faste indgangspunkt under "More". Ved fejl ser brugeren knappen "Retry ad privacy setup" i shoppen, hvilket er teknisk sprog. Fejltekster er kun på engelsk. | `SponsorMessage.tsx:278-297`, `ads.ts:82-115` |
| F-13 | **Lav** | Tekst i sandbox/test | Dialogtitlen er "Confirm sandbox purchase" og knappen "Confirm test purchase" i alle tilstande undtagen `apple_live`. Beskeden "Test sponsor reward added" vises ved demo-annoncer. Det er korrekt i TestFlight, men skal ikke kunne ses i en review- eller produktionsbuild (se 09-app-store). | `CashShop.tsx:608, 629`, `SponsorMessage.tsx:219` |

### 4.1 Overholdes "forspring, aldrig garanti for succes" og "ingen pay-to-win"?

**Vurdering: Ja, med en lille forbehold.** ✅

- Køb giver kun *tid* i form af indtægts-minutter. De giver ikke spillere, træningsniveauer, kampresultater eller sportslige mål. Shoppen siger det selv: "A small head start, never a shortcut to success" (`CashShop.tsx:436`).
- Toppakken giver 5,7 timers nettoindtægt. Det er et mærkbart forspring, især tidligt, hvor $1.513 svarer til mange faciliteter, når en afdeling koster $80. Det er dog ikke en garanti. Modstanderstyrken skalerer med klubben (`config.ts:60 opponentMatch`), og ligaplacering kræver stadig træning og trup.
- Der er ingen PvP, ingen leaderboards og ingen Game Center, så der er ingen pay-to-win over for andre spillere.
- Ad-free giver ingen cash eller fremgang ud over den samme $20-sponsorbonus, som ikke-betalende får via annonce. ✅
- Der er ingen dark patterns: ingen nedtællinger, intet "kun i dag", ingen gentagne pop-ups og ingen tilfældige belønninger. ✅
- **Forbehold:** Der er intet loft over antal køb pr. dag, så en spiller kan købe Empire mange gange i træk. Det stemmer med "frivilligt", men ejeren bør bevidst tage stilling til, om et dagligt soft cap (fx 3 Empire-køb pr. døgn) passer bedre til "beskedent forspring".

### 4.2 Annoncefrekvens og effekt på oplevelsen

- **Onboarding er beskyttet:** De første ca. 162 aktive minutter (ifølge ejerens simulering) har ingen interstitials, fordi der ikke spilles seniorkampe. Det er godt for D1-retention.
- **I liga:** ca. 6 interstitials pr. aktiv time (antagelse ud fra 5 min/kamp). Det er moderat for idle tycoon-genren. Spillet venter dog med at vise annoncen, til kampbanneret er lukket, og aldrig under køb, restore eller rewarded-visning (`adPolicy.ts:62-77`). Det er gennemtænkt.
- **Offline:** Der spilles ingen kampe offline, så der kommer ingen "velkommen tilbage"-annonce. ✅
- **Svaghed:** F-05 (idle-definitionen) og F-06 (intet tidsloft).

### 4.3 Restore purchases og ad-free

- Restore findes i `apple_sandbox`, `apple_read_only`, `apple_live` og `test_store` (`CashShop.tsx:577-586`). Teksten forklarer, at kun ad-free kan gendannes. ✅
- I tilstanden `disabled` (fx manglende iOS API-nøgle eller et uverificeret miljø) vises **ingen** restore-knap (`CashShop.tsx:419-430`). Det er acceptabelt, fordi der heller ikke kan købes noget i den tilstand.
- Ad-free huskes lokalt (`adState.ts:41-49`), så interstitials er slået fra, før shoppen åbnes. Status opdateres fra RevenueCat, hver gang shoppen initialiseres. Refusion slår derfor ad-free fra igen. ✅
- Ad-free fjerner interstitials, og sponsorbonus kan hentes uden annonce. Det er en klar og fair værdi. Problemet er, at sponsorbonussen næsten intet er værd (F-03), så ad-free reelt kun sælger "ingen interstitials".

### 4.4 Consent-flow

- UMP `gatherConsent()` køres, før SDK'et initialiseres. Hvis brugeren afviser, eller der opstår en fejl, initialiseres SDK'et ikke (`adConsent.ts`, `ads.ts:62-88`). ✅
- Kun non-personalised annoncer, og ATT-prompten vises ikke. Det er konsistent med `NSPrivacyTracking=false`. ✅ (se 09 for forbehold)
- **Ikke verificeret:** om en GDPR-besked er publiceret i AdMob. Uden den viser UMP intet i EØS (`docs/admob-ios.md` trin 4).

---

## 5. Muligheder (etiske) med estimeret effekt

> Alle effekter er **antagelser** uden datagrundlag og er kun ment som en relativ rangordning. De skal valideres med A/B-test eller faktiske data efter lancering.

| # | Mulighed | Etik-tjek | Estimeret effekt (antagelse) | Kræver ejergodkendelse |
|---|---|---|---|---|
| M1 | **Aktivér live-annoncer og produktionskøb korrekt ved lancering** (F-01/F-02): build med live-flag, publicér serveren, produktions-webhook, servergate. | Neutral | Går fra **0** til faktisk omsætning. Den klart største effekt. | Ja |
| M2 | **Skalér sponsor message-belønningen med indtægten**, fx `max($20, 10 × net/min)` svarende til ca. 2/3 af Small Investment. Det holder sig under både IAP og det gratis in-game sponsorbonus. | OK, hvis det forbliver lavere end gratis-sponsoren | Rewarded opt-in fra "næsten 0" til fx 15–35 % af DAU i liga (antagelse ud fra genrenormer). Rewarded eCPM er typisk højere end interstitial. | Ja (ejeren har låst $20 og forbudt gameplay-ændringer) |
| M3 | **"Dobbelt offline-indtjening" via rewarded** efter offline-opsummeringen. Det er et standard idle-mønster og helt valgfrit. Capped af den eksisterende 2-timers offline-grænse. | OK, valgfrit | Erfaringsmæssigt (antagelse) den rewarded placering med højest opt-in i idle-spil. Kan muligvis fordoble eller tredoble rewarded-impressions. | Ja (ny gameplay-funktion) |
| M4 | **Ret værdistigen for Empire**, fx 380–400 min ved 179 DKK, eller sænk prisen. | Neutral | Bedre ankerpris. Lille stigning i ARPPU (antagelse 0–5 %). | Ja (ejeren har godkendt 340 min) |
| M5 | **Starter-pakke**: én gang pr. konto, fx "Remove ads + Club Investment" til lav pris. Kun synlig, ikke påtrængende. | OK, hvis uden nedtælling | Første-køb-konvertering +10–30 % relativt (antagelse). | Ja (nyt Apple-produkt + RevenueCat-package) |
| M6 | **Ad-free framing**: vis i shoppen "≈6 annoncer/time i liga fjernes". | OK | Lille stigning i ad-free-salg (antagelse). | Nej, kun tekst (sikker) |
| M7 | **Tidsbaseret interstitial-gulv og idle-registrering af alle touch-events** (F-05/F-06). | Bedre UX | Lidt færre impressions, men bedre retention og viewability. Netto sandsynligvis neutral til positiv (antagelse). | Delvist: idle-touch er en sikker kodeændring. Ændring af frekvensen kræver godkendelse. |
| M8 | **Sky-save eller kontolink** (Sign in with Apple / RevenueCat-alias), så købt cash og ad-free-sponsor overlever enhedsskift (F-07/F-09). | Forbedrer forbrugerbeskyttelse | Færre refusioner og supporthenvendelser. Større købsvillighed for store pakker (antagelse). | Ja (stor ændring) |
| M9 | **Komplet SKAdNetwork-liste** (se 09). | Neutral | Højere fill/eCPM fra tredjeparts-buyers via bidding. Typisk et par procent til to-cifret procent (antagelse). | Ja (app.json/AdMob) |

**Illustrativt regnestykke (kun antagelser):** 1.000 DAU, 40 % i ligafasen, 20 min aktiv tid/dag → ca. 2 interstitials pr. ligaspiller pr. dag ≈ 800 impressions/dag. Ved antaget eCPM $4–12 (tier-1/EU, non-personalised, hvilket typisk er lavere end personaliseret) giver det ca. $3–10/dag. IAP ved antaget 1–2 % payer-rate og 40 DKK ARPPU pr. måned giver ca. 400–800 DKK/md pr. 1.000 DAU. **Disse tal er ikke prognoser.**

---

## 6. Anbefalinger

> **Bemærk:** Eksisterende RevenueCat-konfiguration (offering, packages, produkter, entitlement, webhooks), AdMob-konfiguration (app-id, ad units, SSV, privacy-beskeder) og Apple App Store Connect-opsætning (produkter, priser, aftaler) **må ikke ændres uden ejerens udtrykkelige godkendelse**. Det samme gælder `EXPO_PUBLIC_ADMOB_LIVE_ADS`, `EXPO_PUBLIC_ENABLE_APPLE_SANDBOX` og `ENABLE_APPLE_PRODUCTION_PURCHASES`.

### (a) Sikre ændringer (kode og tekst, ingen ændring af butik, annonce eller pris)

1. **Registrér al brugerinteraktion som "ikke idle"**: tilføj `markGameplayInteraction()` på root-niveau (fx `onTouchStart` på root-View eller ved fanebladsskift og scroll), så interstitials ikke afbryder navigation (F-05).
2. **Skjul test- og sandbox-sprog i `apple_live`/produktion**: tekst som "Test ads only", "Confirm test purchase" og "Test sponsor reward" må kun vises, når miljøet faktisk er test eller sandbox. Det er delvist allerede tilfældet. Gennemgå især `CashShop.tsx:608, 629` og `SponsorMessage.tsx:219, 277` (F-13).
3. **Fast indgang til "Ad privacy choices"** under More/Settings (vis altid, når `privacyOptionsRequired`), og omformulér "Retry ad privacy setup" til brugervenligt sprog (F-12).
4. **Tydeliggør ad-free-værdien** i tekst (M6) og forklar efter geninstallation, hvorfor sponsorbonus kræver samme shop-identitet (F-07).
5. **Ret dokumentationen** om Remove Ads-prisen (39 mod 49 DKK) efter ejerens bekræftelse (F-08). Det er kun en ændring i docs.
6. **Tilføj tests eller checks** for, at produktionsbuilden aldrig viser "Paused"-tilstand uden en forklaring, og at restore altid er tilgængelig i `apple_read_only`.

### (b) Ændringer der kræver ejergodkendelse

1. **Live-aktivering i korrekt rækkefølge** (F-01/F-02): godkend live-annoncer, så `EXPO_PUBLIC_ADMOB_LIVE_ADS=true` sættes i *App Store-buildens* build-env. Opret produktions-webhook i RevenueCat og et nyt secret, publicér API'et, og slå `ENABLE_APPLE_PRODUCTION_PURCHASES` til, når App Store-versionen er godkendt. Følg tjeklisten i `docs/production-payments-readiness.md`.
2. **Sponsor message-belønning** skaleret med indtægt (M2) eller erstattet/suppleret af "dobbelt offline-indtjening" (M3). Bryder den nuværende ejerbeslutning om $20.
3. **Empire-værdistige** (M4), **starter-pakke** (M5) og eventuelt et **dagligt soft cap** på store pakker (afsnit 4.1). Kræver nye eller ændrede Apple-produkter og RevenueCat-konfiguration.
4. **Interstitial-frekvens**: overvej et minimum på fx 3–5 min mellem annoncer og et dagligt loft (F-06).
5. **Kontolink/sky-save** (M8) og håndtering af RevenueCat TRANSFER-events på serveren (F-07).
6. **Komplet SKAdNetwork-liste** i `app.json` (M9, se 09-app-store).
7. **Publicering af GDPR-besked** (og evt. US state-besked) i AdMob Privacy & messaging, hvis det ikke allerede er sket. Det er ikke verificeret.
