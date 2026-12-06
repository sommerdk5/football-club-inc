# Plan 17 – Små forbedringsforslag til 2.0.0 / 2.0.x / 2.1

**Rolle:** game designer / økonomianalytiker · **Dato:** 6. dec 2026 · **Status:** kun analyse. Intet her er godkendt, og ingen app-kode er ændret.
**Grundlag:** `claude/next-integration` (MASTER-del-A-1.0), UI-kandidaten `claude/batch2-candidate-v2` (`afa832c`), RC-motoren (`game/engine.ts`, `game/league/**`), plan/05, plan/07, plan/11, plan/13, 02-economy-balancing, 06-monetization og BESLUTNINGSLOG.
**Mærkning:** [K] verificeret ved kodelæsning (ikke kørt) · [G] simuleret i tidligere planbilag · [A] antagelse/fornemmelse.
**Rammer:** ingen offline-kampe, ingen prisændringer, ingen øget reklamefrekvens, ingen pay-to-win, saves kompatible. Del B gentages ikke. Afviste idéer (daglige opgaver, loginbelønning, sæsonpas, events, chat, widget, købbar træning) foreslås ikke.

## 0. Vurdering af kort og lang sigt (UX, progression, økonomi)

En seniorsæson er 12 kampe à 5 min, altså ca. 1 aktiv time. Kampe spilles kun, mens appen er åben.

| Tidspunkt | Progression | Økonomi | UX og oplevelse | Dom |
|---|---|---|---|---|
| **Første session** (0–30 min) | Onboarding-kortet "Road to league football" leder trin for trin [K `clubModel.ts`]. 95–100 % af sessionerne er meningsfulde i 1. time [G plan/11] | Passiv indtjening er 22 % af den aktive. Pakker og rewarded føles mærkbare | Stærk. Klar næste handling hele tiden | **God** |
| **Første dag** (1–4 t) | Ligastart efter median 2,2 aktive timer [G 02]. Første interstitial ca. 10 min efter ligastart (hver 2. seniorkamp, ingen beskyttelse af nye spillere) [K `adPolicy.ts`] | Rewarded $20 svarer allerede her til under 1 min indtægt (Div 20: 455/min aktiv) [G/K] | Første oprykninger fejres korrekt (endnu ingen pensioneringer) | **God**, men rewarded er allerede uinteressant |
| **Første uge** (≈ 5–15 t) | Div 10 efter 15,9 t [G]. **"10-timers-hullet":** i 66 % af de tørre sessioner er kassen under 25 % af næste mål [G plan/11] | Pakkeværdien falder: Empire ≈ 26 min spil ved 10 t, 11 min ved Div 10 [G]. "≈ 340 min of income" passer ikke længere | Kortsessioner er kun 15 % meningsfulde [G]. Næste-mål-kortet forsvinder, når stadiontrin 5 nås [K] | **Middel**: risiko for frafald hos casual-spillere |
| **Sæson 10** (≈ 12 t) | Midt i stigen (Div ca. 13–16) | Som ovenfor | History-hub, rekorder og Top Scorer-ræs giver dybde | **God** |
| **Sæson 30** (≈ 32 t) | Div ca. 3–5. Første seniorer går på pension fra ca. sæson 16 (start 18 år, pension fra 33) [K config] | Pakker ≈ 3 min spil, rewarded er værdiløs, sæsonpræmie < 1 % af en kampdag [G/K] | **Oprykningsbanneret erstattes ofte af "X retired"** (#1) [K] | **Middel**: milepæle mister effekt |
| **Sæson 100** (≈ 100 t) | Div 1 nås efter ca. 42 t. Derefter yo-yo: 45 % af tiden i Div 1, titler ca. 12 % af sæsonerne [G 02] | Plateau: intet at købe, der ændrer klubben. 89,8 % af pengene går til træning [G 02]. Empire ≈ 1,7 min spil | Badges (titler 1/5/25/100, sæsoner 5/25/100/500) og rekorder er de eneste langsigtede mål. Arkivet holder 120 sæsoner [K] | **Svag**: dette løser del B (2.1). Det haster mere end lanceringsdatoen antyder (se §3) |

**Konklusion:** Kort sigt er solidt. Svaghederne er (1) at feedback og belønninger ikke skalerer med klubben (banner, rewarded, pakketekst, præmie) og (2) at sen-spillet er tomt. Det første kan i stor udstrækning rettes med tekst og visning. Det andet er del B.

## 0b. Prioriteret A-liste før lancering (kun UI/tekst/feedback, bag flag, ≤ ca. 2 agenttimer inkl. tests)

| Pri. | Forbedring | Fil(er) | Tid | Flag |
|---|---|---|---|---|
| A1 | Sæsonbanner: vælg hændelsen "Season N finished", ikke den nyeste `season`-hændelse. Pensioneringer vises som ekstra linje (#1, del 1) | `context/GameContext.tsx` (+ check-test) | 1,5–2 | nyt UI-flag, default on |
| A2 | CHAMPIONS-variant og success-haptik ved 1.-plads i Div 1 (i dag "SEASON COMPLETE" og let haptik) (#1, del 2) | `components/ui.tsx`, `GameContext.tsx` | 1–2 | samme flag |
| A3 | "≈ N min of passive income" og a11y-tekst (#2). Fallback: slå `shop.minutesOfIncome` fra | `game/shop/incomeEstimate.ts`, `shop-income.check.ts` | 1 | eksisterende |
| A4 | Skjul "· prize $X" i sæsonbanneret, når præmien er under 1 % af sidste kampdags netto | `components/ui.tsx` | 1 | samme som A1 |
| A5 | Måleramme og nulpunktsmåling (#3) | ingen kode | 1–2 | – |

Hvis tiden kun rækker til to af dem: **A1 + A3**. A1 retter en fejl i de største øjeblikke, og A3 fjerner en tillidsrisiko ved køb.

## 1. Rangeret oversigt

Kat.: **A** = kan nå 2.0.0 med lav risiko (kun UI/tekst/feedback, ingen motor- eller økonomiændring, bag flag) · **B** = 2.0.x inden for 2 uger efter lancering · **C** = hører sammen med 2.1/del B. Tid = agenttimer inkl. tests og review.

| # | Område | Forslag | Forventet effekt (begrundelse) | Tid | Risiko | Kat. |
|---|---|---|---|---|---|---|
| 1 | UX / historie | **Ret sæsonbanneret:** pensioneringer "sluger" PROMOTED/RELEGATED, og en titel får sin egen CHAMPIONS-variant | **Sjov og fastholdelse, høj.** I dag vises spillets største øjeblikke ofte forkert [K]. Fra ca. sæson 16 går der seniorer på pension næsten hver sæson. Så bliver oprykningen til "SEASON COMPLETE · X retired" med let haptik. Et Div 1-mesterskab giver aldrig et særligt banner | 2–4 (A1 + A2) | Lav. Kun visning; reklame-pacer læser kun, om banneret er synligt | **A** |
| 2 | Økonomi / tillid | **Ærlig pakketekst:** "≈ N min of *passive* income" (alternativt slå `shop.minutesOfIncome` fra på serveren) | **Omdømme og indtægt, høj.** Satsen er kun den passive netto, som fra Div 5 er 0,4–0,5 % af den aktive indtjening [G plan/11 §5.1]. "340 min of income" svarer ved Div 1 til ca. 1,7 minutters spil. Teksten kan føles vildledende, og det strider mod ejerbeslutning 6 | 1–2 | Meget lav. Kun tekst, og flaget kan slås fra uden nyt build | **A** |
| 3 | Motivation (måling) | **Måleramme før lancering:** fem nøgletal fra App Store Connect Analytics, RevenueCat og AdMob, plus en ugentlig tjekliste | **Forudsætning for alt andet.** Appen har ingen egen analyse (bevidst af hensyn til privatliv). Uden en fastlagt nulpunktsmåling kan ingen af forslagene her evalueres | 1–2 (ingen kode) | Ingen | **A** |
| 4 | Økonomi / fairness | **Rewarded-belønning følger klubbens størrelse** (i dag fast $20) efter ejerbeslutning 19. Udgangspunkt: plan/05's 0,5 ME (≈ ½ ligakampdag), højst 1 pr. 24 t, samme beløb for Remove Ads-købere | **Fairness og annonceindtægt, høj.** $20 er reelt værdiløst efter første time. Ved Div 1 er den aktive indtjening ≈ 237k/min [G]. En betalt Remove Ads-kunde får "$20 hver 24. time". 0,5 ME flyttede hverken Div 1-tid eller titler i plan/05 [G] | 8–12 | Middel: kontrakt mellem server og klient (`shopCredit` kræver præcis $20), staging-test, 20-seeds-regression og ejer-ja til prod-deploy | **B** |
| 5 | Motivation / ASO | **Rating-prompt** (SKStoreReview) efter en oprykning eller titel. Først efter ≥ 3 seniorsæsoner, aldrig efter nedrykning, køb eller reklame | **Organisk vækst, middel-høj [A].** Godkendt i beslutning 5. Ratings i lanceringsugerne vægter tungt i søgning | 3–5 | Lav. Kræver nyt native modul (`expo-store-review`) og derfor nyt build | **B** |
| 6 | Progression | **"Næste mål"-kortet får et sportsligt fallback**, når stadiontrin 5 er nået. Det viser oprykningsræset (plads, point op til 1.-pladsen, runder tilbage) eller næste badge-trin | **Korte sessioner, middel [A].** `nextStepCard` returnerer i dag `null` efter trin 5 [K]. 78 % af de tørre korte sessioner har nul tryk [G plan/11]. Et synligt mål ændrer ikke økonomien, men giver hver session en retning | 4–6 | Lav. Ren view-funktion | **B** |
| 7 | Historie | **Historisk kontekst i sæsonbanneret** ("First time in Division 5", "Club's 3rd Division 1 title") i stedet for en triviel præmie | **Tilknytning, middel.** En Div 1-titel giver ca. $10K præmie mod ca. 1,1 mio. pr. kampdag [K/G], så "prize $10K" virker antiklimaktisk. Dataene findes (`L.best`, `L.history`, trofætællere). Delen, der skjuler præmien, er A4 | 4–6 | Lav. Bygger på #1 | **B** |
| 8 | Historie / UX | **Sæsonrapport** (ikke tvungen; et kort i History og Club efter sæsonslut): placering, point, Top Scorer, kampdagsindtægt mod sidste sæson, ungdomstitler, pensioneringer | **Tilknytning og grund til at åbne History, middel [A].** Den ene session med sæsonslut bliver en belønning i sig selv | 8–12 | Lav. Kun eksisterende data | **B** |
| 9 | Motivation | **Del sæsonen** (RN `Share`, tekst + klubnavn) fra sæsonrapport/banner. Ingen belønning (beslutning 5) | **Vækst, lav-middel [A].** Uden native billede i første omgang | 3–4 | Lav | **B** |
| 10 | Historie | **Afsked lite:** pensionshændelsen viser sæsoner, mål og "Homegrown" ud fra de eksisterende karrieredata | **Tilknytning, middel.** Forbereder del B's afskedskort. Teksten skal genbruges der, så der ikke opstår to varianter | 3–4 | Lav | **C** |
| 11 | Motivation | **Æra-kort hver 10. seniorsæson** i History (titler, oprykninger, årtiets topscorer, bedste sæson) | **Langtidsmotivation, middel [A].** Giver et "kapitel"-skelet til del B's æraer og dynastier | 6–8 | Lav | **C** |
| 12 | Historie | **Permanent seniorarkiv ud over 120 sæsoner** (kompakt række pr. sæson i en versioneret save-sektion) | **Ejerens krav "må aldrig forsvinde".** `L.history` er en ring på 120 (`engine.ts:610`), og History skriver "Older seasons are no longer kept" [K]. Det rammer først efter ca. 120 aktive timer | 4–6 | Middel. Save-ændring, så den skal med i B5-migrationen | **C** |

## 2. Top 5 uddybet

**#1 Sæsonbanneret.**
- **Hvad:** I `GameContext` vælges `season = rev.find(e => e.kind === 'season')`, altså den *nyeste* sæsonhændelse. Men `endSeason` kalder `seasonCareers` *efter* "Season N finished", og den tilføjer "X retired" som `kind: 'season'` (`engine.ts:390, 617–625`) [K]. Rettelsen er at vælge hændelsen "Season N finished" og vise pensioneringer som en ekstra linje. Ved 1.-plads i Div 1 vises CHAMPIONS-variant med success-haptik. Fejlen findes også i RC 1.2.0.
- **Hvorfor:** Det er nu, oprykninger og titler skal føles som milepæle (grundprincip).
- **Måling:** En ny check-test med en sæson, der både har oprykning og pensionering, og med en Div 1-titel. Bagefter iPhone-test.
- **Risiko:** Bannerets varighed og pacerens "wait" må ikke ændres. Haptikken skal stadig respektere reduce motion.

**#2 Ærlig pakketekst.**
- **Hvad:** Ordet "income" bliver til "passive income" i `incomeEstimate.ts` og a11y-teksten, og "passive" forklares kort i Shop (indtægt mellem kampe). Beløb, pakker og priser er uændrede.
- **Hvorfor:** Teksten lover i dag mere, end pakken giver fra midten af spillet. Plan/11 viser, at selve værdiproblemet hører til i del B (F4/B6). Indtil da skal teksten være korrekt.
- **Måling:** Refusionsanmodninger og 1-stjernede anmeldelser, der nævner køb (RevenueCat og App Store). Konvertering pr. pakke før og efter.
- **Risiko:** Lidt lavere konvertering [A]. Den er at foretrække frem for tabt tillid. Hvis tiden ikke rækker, slås flaget fra (`serverMayDisable: true`).

**#3 Måleramme.**
- **Hvad:** Før udgivelsen fastlægges nulpunktet: D1/D7/D28-fastholdelse (ASC, kun brugere, der har givet samtykke), sessioner pr. aktiv enhed, crash-rate, købskonvertering og omsætning pr. bruger (RevenueCat) samt rewarded-visninger pr. DAU (AdMob).
- **Hvorfor:** Det er den eneste måde at afgøre, om #4–#11 virker, uden at tilføje tracking.
- **Måling:** Et ugentligt tal-ark i 4 uger.
- **Risiko:** ASC-tal er forsinkede og kun opt-in, så de giver retning, ikke præcision.

**#4 Rewarded-belønning.**
- **Hvad:** Beløbet beregnes på serveren efter samme mønster som pakkernes quote. Klienten viser beløbet, før reklamen startes. Alt andet er uændret: frekvens, 24-timers cooldown og placering.
- **Hvorfor:** Det er godkendt princip (beslutning 19). I dag er den frivillige annonce en "ligegyldig knap", som free-spilleren lærer at ignorere.
- **Måling:** Rewarded-visninger pr. DAU og fill. G-portene (Div 1-tid, titler, nedrykning) med 20 seeds.
- **Risiko:** Server/klient-mismatch kan give afviste krediteringer. Det kræver versionsgate og staging. Det endelige beløb er ejerens valg.

**#5 Rating-prompt.**
- **Hvad:** Kald `requestReview` højst én gang pr. ny oprykning eller titel, efter at banneret er lukket, og aldrig inden for 10 min efter køb eller reklame. iOS begrænser selv til 3 gange om året.
- **Hvorfor:** Lanceringsvinduet afgør synligheden i søgning.
- **Måling:** Antal ratings og gennemsnit pr. uge i ASC.
- **Risiko:** Hvis prompten kommer midt i en handling, irriterer den. Derfor gælder samme "naturlig pause"-regel som for interstitials.

## 3. Økonomi og balance i RC-økonomien (uændret i 2.0.0)

| Problem | Evidens | Lanceringsrisiko? |
|---|---|---|
| Pakkeværdien falder fra ca. 90 til ca. 1,7 minutters spil (Empire), fordi referencesatsen kun er passiv | Plan/11 §5.1 [G]: passiv/aktiv 22 % ved t1 → 0,4 % ved Div 1. `calculateCashShopReward` = minutter × passiv netto | **Ja for tilliden** (→ #2). Værdien rettes i del B (F4/B6), ikke før |
| Rewarded = fast $20. Remove Ads-købere får også kun $20 pr. 24 t | `TEST_AD_REWARD_CASH = 20` (`lib/api-zod/src/shop.ts`), `shopCredit.ts` [K] | **Middel:** irritation og lav annonceindtægt (→ #4) |
| Sponsorbonussen i spillet (hver 60. aktive minut) er loftet til $500–1.000 | `sponsorAmount = min(rewardMin..rewardMax, max(25, net×10))` (`engine.ts:497`) [K] | Lav. Den er en triviel knap fra Div ca. 10. Bør skaleres sammen med #4 efter simulering, ikke før |
| Sæsonpræmien er < 1 % af én kampdag | `prizeBase 40 × moneyMult`. Div 1 ≈ $5,8K + $4,4K mod ca. 1,1 mio. pr. kampdag [K/G 02 §2] | Nej. Det er et oplevelsesproblem (→ #7). Pokalpræmier kommer i del B |
| Plateau efter Div 1: "efter ca. 50 t intet at købe, der ændrer klubben"; 89,8 % af pengene går til træning | 02-economy F1 [G]. Div 1 efter 42 aktive timer (31,8–42,9) [G] | **Ikke ved lancering, men en deadline:** en spiller med 3–4 t/dag rammer plateauet efter ca. 2 uger, en casual-spiller (1 t/dag) efter ca. 6 uger. Del B (2.1) bør lande inden for ca. 5–6 uger |
| Korte sessioner er tørre: 15 % meningsfulde, op til 67 tørre i træk | Plan/11 §2 [G]. Beslutningerne samles ved sæsonslut | Middel for casual-fastholdelse. Den reelle løsning er del B (fødselsdage, talentrapport). #6 afbøder kun opfattelsen |
| `opponentMatch 0,6`: enhver vedvarende styrkefordel bliver til Div 1-dominans | 02-economy F3 [G] | Nej i 2.0 (ingen nye styrkekilder). Det er en port for alle fremtidige forslag |

Jeg har ikke fundet nye exploits i RC-økonomien. Disse fund bygger på eksisterende simuleringer og kodelæsning. Jeg har ikke kørt nye simuleringer.

## 4. Gør IKKE før lancering
- Ingen ændring af pakkeværdier, `rewardMinutes`, referencesats, rewarded- eller sponsorbeløb (#4 er B og kræver simulering og staging).
- Ingen nye native moduler eller ny dependency i 2.0.0 (heller ikke rating-prompten) efter TF-A.
- Ingen ændring af interstitial-timing, heller ikke "ingen reklame efter store øjeblikke" (godkendt i beslutning 19, men reklamelogik ændres ikke nu; tages op som særskilt ejerbeslutning i 2.0.x).
- Ingen save-format-ændringer (#12 venter på B5), ingen nye tællere i `clk`/`rec`.
- Ingen motorændring i sæsonslut (`endSeason`/`seasonCareers`). #1 rettes kun i visningslaget.
- Ingen nye notifikationer, events, daglige mål eller loginbelønninger.
- Ingen salgstekster om "hvad et køb muliggør" (F4), før værdien er rettet.
