# Plan 11 – Korte sessioner (F3) og købsværdi (F4)

**Rolle:** Simuleringsspor B · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-05
**Bygger på:** `plan/07-fornyet-simulering.md` (baseline N, Q6/Q7, §8 F3/F4), `BESLUTNINGSLOG.md` (ejerens tre opmærksomhedspunkter, gruppe 4 beslutning 19/20), `plan/04`, RC-butikken (`revenueCatProducts.ts`, `CashShop.tsx`, `lib/api-zod/src/shop.ts`), designgalleriets kritik (K-kritik pkt. 6).
**Motor:** RC 1.2.0 er kun læst. Al ny logik ligger i `simulations/ses-lib.ts`, som er en kopi af `launch2-lib.ts` med sessionslog og håndtag. Ingen spilkode, builds, merge, App Store-, RevenueCat- eller AdMob-ændringer. Reklamefrekvensen er uændret.
**Mærkning:** [G] simuleret · [A] antagelse · [R] anbefaling · ⚠F = ny funktion eller ændret købsværdi, der kræver særskilt ejergodkendelse.

---

## 0. Dom

| Spørgsmål | Dom |
|---|---|
| **F3 – hvorfor er korte sessioner tørre?** | **Fordi beslutningerne ligger samlet, ikke fordi pengene mangler.** 99 % af alle trupbeslutninger (oprykning, salg, overgangsgruppe) lander i den ene session, hvor sæsonen slutter, fordi hele truppen ældes på samme kampdag. Efter t100 er der kun én stor investering (næste ring, 125–660 ME), og en kort session tjener 0,85 ME. 78 % af de tørre sessioner har **nul** tryk. Prisstigen er ikke problemet: ringe i 4 eller 10 sektioner ændrer intet (15 → 15 %). [G] |
| **F3 – hvad virker med eksisterende mekanik?** | **Individuelle fødselsdage + overgangsgruppen som rigtig beslutning:** strengt meningsfulde sessioner 15 → **43 %**, uden nogen økonomisk effekt (identiske resultater). Det er ikke nok alene: tørre stræk på op til 52 sessioner efter t250. [G] |
| **F3 – anbefalet sæt** | Ovenstående + **⚠F3a talentrapport** (vælg 1 af 2 kandidater hver 4. kampdag) + **⚠F3b bud på spillere** (købstilbud midt i sæsonen) → **54 %** (20 seeds), maks. 6–7 tørre i træk i hvert stadie fra 10 t (median 7), 0,9 beslutninger og 3,6 tryk pr. session (uændret tryk). Porte G1–G7, D1, annoncer og alder er grønne; **E6 er på kanten som i plan/07** (72,5 % mod 70,5 %). [G] |
| **F4 – hvad er problemet?** | **Værdien i forhold til klubøkonomien, ikke pakkestørrelsen.** Pakkerne betales i minutter af *passiv* indtjening. Den udgør 22 % af den aktive indtjening ved t1, men kun **0,4–0,5 % fra Div 5**. Derfor er Empire (179 kr.) ved Div 1 og senere værd **0,35–0,5 ME ≈ 1,6–1,8 minutters spil ≈ 0,7–1,0 gratis rewarded-annonce**. Ved t1 er den samme pakke værd 2 ringe. Synlighed alene kan ikke redde det. [G] |
| **F4 – effekt i dag** | Ét køb af en vilkårlig pakke på et vilkårligt stadie flytter **ingen** milepæl målbart (næste oprykning/ring/center: median 0 t; titler og oprykninger kun støj). [G] |
| **F4 – anbefaling** | ⚠F (kræver godkendelse; ingen produkt- eller prisændring): **Club Cash = pakkens minutter × max(passiv rate, 5 % af den aktive indtjening pr. minut)**. Empire bliver ≈ 5 ME ≈ 20 minutters spil ≈ 10 rewarded i hele spillet. Udfaldsportene holder (dolphin +0 pp, whale +1,2 pp, ingen styrkefordel). Dolphin-G3 holder (0,9 %), whale-G3 fejler (31 %). Større værdi (s 0,1 / loft 10 ME ≈ 40 min) holder også udfaldsportene, men kræver, at ejeren erstatter inputporten G3 med udfaldsporte. R7 er uændret. Ret værdien, før "hvad det køber" vises i UI. [G/R] |

---

## 1. Definitioner og metode

**Meningsfuld handling (streng, "S") [A]:** en beslutning med **materiel effekt** og et **reelt alternativ**. Sessionen tæller, hvis mindst én af disse sker:
- **Investering** ≥ 0,25 ME (ring, ringsektion, centerniveau, facilitet, stadion, kontor). Alternativet er at spare op.
- **Træning**, der løfter klubstyrken med ≥ 0,3 % i sessionen. Alternativet er lønnen: under det bløde loft koster hvert niveau løn for evigt.
- **Trupbeslutning:** oprykning til seniortruppen, salg, køb, overgangsgruppe-valg, bud eller talentvalg. Alternativet er at beholde, vente eller vælge en anden spiller.

Det tæller **ikke**: claims, påfyldning af varer, sponsorklik, trivielle træningsklik under tærsklerne, pokalkampe og sæsonslut. De to sidste er begivenheder, ikke beslutninger, og vises separat. "VS" er en endnu strengere variant (≥ 1 ME, ≥ 1 % eller ≥ 2 trupbeslutninger). "any" er plan/07's løse definition (enhver handling).

**Administrativ byrde:** tryk pr. session (alle handlinger inkl. trivielle), beslutninger pr. session og tvungne beslutninger pr. session (sæsonbekræftelse, udløb i overgangsgruppen). Grænse [A]: højst ca. 1 beslutning pr. 3–4 minutters session, og tryk må ikke stige mærkbart.

**Sessionsmønstre [A]:** short = 8 × 2–5 min/dag (plan/07), micro = 12 × 2 min, five = 6 × 5 min, mixed = 4 × 3 min + 1 × 20 min, casual = 3 × 5 min, regular = 3 × 20 min. Kampe spilles kun, mens appen er åben (beslutning 3). En kampdag ≈ 5 min, så en kort session er under én kampdag. Stadievinduer (aktive timer): 1 t = 0–3, 10 t = 7–13, 40 t = 35–45, 100 t = 90–110, 250 t = 230–270, 500 t = 460–500.

**Regression:** `ses-lib.ts` giver præcis samme resultat som `launch2-lib.ts` for short, seed 1, 300 t (5.136 sessioner, 1.396 med handling, maks. 19 tørre i træk, identisk med `launch2-profiles` seed 1).

---

## 2. F3 – diagnose (baseline N, 500 t, 8 seeds pr. mønster) [G]

| Mønster | S alle | S 10 t | S 40 t | S 100 t | S 250 t | S 500 t | Maks. tørre i træk (S) | any | Beslutn./sess. | Tryk/sess. |
|---|---|---|---|---|---|---|---|---|---|---|
| **short 8 × 2–5 min** | **15 %** | 15 % | 28 % | 13 % | 12 % | 10 % | **67** | 25 % | 0,38 | 3,5 |
| micro 12 × 2 min | 8 % | 8 % | 18 % | 8 % | 7 % | 6 % | 149 | 16 % | 0,21 | 2,0 |
| five 6 × 5 min | 20 % | 21 % | 32 % | 18 % | 16 % | 15 % | 59 | 33 % | 0,53 | 4,7 |
| mixed 4 × 3 + 20 min | 21 % | 27 % | 33 % | 19 % | 17 % | 17 % | 29 | 35 % | 0,71 | 6,4 |
| casual 3 × 5 min | 20 % | 21 % | 35 % | 17 % | 17 % | 15 % | 59 | 33 % | 0,52 | 4,7 |
| regular 3 × 20 min (ref.) | 60 % | 88 % | 77 % | 59 % | 55 % | 55 % | 5 | 84 % | 2,19 | 20,4 |

Alle mønstre er ca. 95–100 % meningsfulde i den første time.

**Hvorfor er sessionerne tørre (short)?**

| Årsag | Måling | Konsekvens |
|---|---|---|
| **Beslutninger samlet ved sæsonslut** | 99 % af trupbeslutningerne falder i den session, hvor sæsonen slutter (5–6 pr. sæson). En sæson ≈ 17 korte sessioner | Kun ca. 6 % af sessionerne har en trupbeslutning |
| **Ét stort mål, intet mellem** | Indtægt pr. session 0,85 ME. Næste mål (ring) 125 ME ved t100, 290 ME ved t250 og 660 ME ved t500. Centret er færdigt fra Div 2 (BAL niveau 8) | 78 % af de tørre sessioner har 0 tryk; der er intet at købe |
| **Træning er billig, lønnen er bindende** | +1 niveau XI koster ca. 60k i træning, men ca. 55k pr. sæson i løn for evigt. Autopiloten fordeler træningen i små drypvis klik under tærsklen | Træning giver sjældent ≥ 0,3 % pr. session |
| **10 t-hullet** | Før/omkring ligastart er kassen < 25 % af næste mål i 66 % af de tørre sessioner | "Intet råd" er reelt kun her |
| Pokal | 20 % af sessionerne har en pokalkamp eller sæsonslut | Begivenhed, ikke beslutning |

**Prisstigen er ikke årsagen:** ringe bygget i 4 eller 10 sektioner (samme samlede pris og +10 %) giver 15 % meningsfulde sessioner (uændret), fordi selv en tiendedel ring er 12–66 ME, altså 15–80 korte sessioners indtjening.

---

## 3. F3 – håndtag (short, 500 t, 8 seeds) [G]

| # | Variant | Type | S alle | S 10/40/100/250/500 t | Maks. tørre (alle / median) | Beslutn./sess. | Tryk/sess. | Tvungne/sess. | Økonomi (Div 1 · titler · D1 t200–500) |
|---|---|---|---|---|---|---|---|---|---|
| 0 | Baseline N | – | 15 % | 15/28/13/12/10 | 67 / 59 | 0,38 | 3,5 | 0,35 | 42,0 t · 12,3 % · 74,5 % |
| 1 | Ringe i 4 sektioner | eksisterende (stande) | 15 % | 18/23/13/12/10 | 67 / 64 | 0,37 | 3,4 | 0,36 | 38,6 · 11,3 % · 69,0 % |
| 2 | Ringe i 10 sektioner | eksisterende | 15 % | 16/26/15/12/10 | 80 / 51 | 0,38 | 3,5 | 0,35 | 34,0 · 11,4 % · 74,7 % |
| 3 | **Individuelle fødselsdage** (alder tikker pr. spiller over sæsonens 12 kampdage) | eksisterende (alder) | 29 % | 30/43/31/28/20 | 67 / 55 | 0,38 | 3,5 | 0,35 | **identisk** med 0 |
| 4 | **3 + overgangsgruppen som beslutning** (sælg nu / ryk op / lad udløbe, fordelt efter fødselsdag) | eksisterende (beslutning 34) | **43 %** | 36/54/44/43/35 | 52 / 45 | 0,64 | 3,5 | 0,06 | **identisk** med 0 |
| 5 | Bud på spillere, ~hver 4. kampdag, kun ikke-XI ≥ 23 år | ⚠F3b | 18 % | 19/27/16/16/15 | 67 / 52 | 0,41 | 3,5 | 0,35 | 38,5 · 12,7 % · 69,2 % |
| 6 | Bud løsere (~hver 3. kampdag, ≥ 21 år, værdi ≥ 0,01 ME) | ⚠F3b | 23 % | 23/32/22/20/20 | 75 / 33 | 0,48 | 3,6 | 0,34 | 43,3 · 13,1 % · 73,3 % |
| 7 | Talentrapport hver 3. kampdag (vælg 1 af 2) | ⚠F3a | 32 % | 33/43/30/30/30 | 16 / 6 | 0,61 | 3,5 | 0,35 | identisk med 0 [A] |
| 8 | 4 + talentrapport hver 4. kampdag | eksist. + ⚠F3a | 51 % | 46/61/51/51/45 | 31 / 7 | 0,81 | 3,5 | 0,06 | identisk med 0 [A] |
| 9 | 4 + talentrapport hver 3. kampdag | eksist. + ⚠F3a | 54 % | 50/63/55/54/48 | 31 / 6 | 0,87 | 3,5 | 0,06 | identisk med 0 [A] |
| 10 | **4 + løse bud + talentrapport hver 4. (anbefalet sæt)** | eksist. + ⚠F3a/b | **54 %** | 51/58/54/54/49 | 31 / 7 | 0,90 | 3,6 | 0,06 | 39,0 · 12,6 % · 74,8 % |

Maks. tørre i træk pr. stadievindue for sæt 10: 6 / 6 / 6 / 6 / 7 (10–500 t). Sæt 4: 11 / 9 / 9 / 17 / 50.

**Læsning:**
- **Fødselsdage er den vigtigste eksisterende skrue** og koster intet økonomisk. Spillerne ældes ikke længere alle på samme kampdag. Hver spiller har en fast fødselsdagskampdag (afledt af spiller-id, intet nyt save-felt [A]). Oprykninger, overgangsgruppe-indgange, udløb og "sælg før han fylder 30"-valg fordeles derfor over sæsonen.
- **Overgangsgruppen er allerede en reel beslutning** (beslutning 34: tydelig nedtælling, salgsværdi, hvad sker ved passivitet). Når den fordeles efter fødselsdag og vises som et valg og ikke som en tvungen pligt, flyttes 0,3 beslutninger pr. session fra "tvunget" til "valg". Antallet af beslutninger stiger ikke.
- Ringsektioner hjælper ikke sessionerne og ændrer økonomien (Div 1 34–39 t, D1-andel svinger). **Frarådes.**
- **Bud alene (F3b) er svage**, fordi der sjældent er overskydende seniorer uden for XI (0,03–0,07 bud pr. session). De er en rigtig handelsbeslutning (penge mod bredde), men skal kombineres.
- **Talentrapporten (F3a) er den stærkeste enkeltskrue mod lange tørre stræk** (maks. 16 → 6 i træk). Den bruger rekrutteringscentret, som allerede findes. I modellen er den kun en beslutning: valget mellem to kandidater er antaget økonomisk neutralt [A]. Hvis valget giver bedre stjerner, skal det kalibreres, før det indføres.
- **Ikke admin-tungt:** tryk pr. session er uændret (3,5 → 3,6). Beslutninger pr. session stiger fra 0,38 til 0,90, altså under én pr. 3–4 minutter, og de tvungne falder fra 0,35 til 0,06.

### 3.1 Anbefalet sæt på andre mønstre (500 t, 8 seeds) [G]
| Mønster | Sæt | S 10 t | S 40 t | S 100 t | S 250 t | S 500 t | S alle | Maks. tørre | Beslutn./sess. | Tryk/sess. | Tvungne/sess. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| micro 12 × 2 min | N | 8 % | 18 % | 8 % | 7 % | 6 % | 8 % | 149 | 0,21 | 2,0 | 0,20 |
| micro 12 × 2 min | sæt 10 | 31 % | 36 % | 33 % | 33 % | 30 % | **33 %** | 69 | 0,52 | 2,2 | 0,03 |
| five 6 × 5 min | N | 21 % | 32 % | 18 % | 16 % | 15 % | 20 % | 59 | 0,53 | 4,7 | 0,50 |
| five 6 × 5 min | sæt 10 | 69 % | 79 % | 73 % | 74 % | 66 % | **73 %** | 6 | 1,29 | 4,9 | 0,08 |
| mixed 4 × 3 + 20 min | N | 27 % | 33 % | 19 % | 17 % | 17 % | 21 % | 29 | 0,71 | 6,4 | 0,61 |
| mixed 4 × 3 + 20 min | sæt 10 | 63 % | 66 % | 59 % | 59 % | 58 % | **60 %** | 4 | 1,68 | 6,9 | 0,11 |
| casual 3 × 5 min | N | 21 % | 35 % | 17 % | 17 % | 15 % | 20 % | 59 | 0,52 | 4,7 | 0,51 |
| casual 3 × 5 min | sæt 10 | 68 % | 78 % | 75 % | 74 % | 67 % | **73 %** | 6 | 1,29 | 5,0 | 0,08 |

Sessioner på 5 min får ca. tre fjerdedele meningsfulde, og der går højst 6 sessioner mellem beslutninger. **Rene 2-minutterssessioner forbliver tynde (33 %).** De dækker kun 0,4 kampdag, og beslutningerne kommer pr. kampdag. Højst ca. 1,3–1,7 beslutninger pr. 5–20 minutters session er stadig ikke admin-tungt.

### 3.2 Hvad er stadig tørt?
- **Tidligt spil, 3 af 20 seeds:** 12–47 tørre korte sessioner i træk i de første 3 timer (både N og anbefalet sæt; seeds 10, 12, 15). Kassen er stor i forhold til ME, men der sker ingen handling. Årsagen er ikke diagnosticeret i denne runde [A]. **Det er den største resterende tørre strækning** (maks. 47 for sættet; median 7).
- **Sent spil:** cirka hver anden korte session er stadig uden en materiel beslutning. Det er acceptabelt for et idle-spil, når der højst går ca. 7 sessioner (under én dag) mellem beslutninger.
- **Pokalen** giver en begivenhed i ca. 20 % af de korte sessioner, men ingen beslutning. Holdudtagelse eller rotation til pokalen ville være en ny funktion og er ikke undersøgt.

---

## 4. Porte for det anbefalede sæt (20 seeds) [G]

Sæt 10 (fødselsdage + overgangsgruppe som beslutning + ⚠F3b løse bud + ⚠F3a talentrapport hver 4. kampdag). Gratis regular 1.000 t, betalende 300 t, seeds 1–20 (`ses-gates.jsonl`). N-tal fra plan/07 §3 (samme seeds).

| Port | Krav | N (plan/07) | **Anbefalet sæt** | Status |
|---|---|---|---|---|
| G1 | ligastart ≤ 50 % / Div 10 ≤ 20 % fremrykket | 5,1 → 5,6 / 19,0 → 19,0 t | 5,1 → 5,6 / 19,6 → 19,5 t | ✅ |
| G2 | betalende Div 1 ≤ 10 % før gratis | 41,0 / 41,5 / 42,5 / 43,0 | 43,0 / 42,0 / 39,0 / 40,5 | ✅ (dolphin −9 %) |
| G3 | købt/tjent t60 ≤ 1 % / ≤ 10 % | 0,1 / 2,4 % | 0,1 / 2,3 % | ✅ |
| G4 | seed-spænd overlapper | 33–56 / 29–56 | 32–59 / 29–60 | ✅ |
| G5 | ingen gæld | 0 (2,9 % fraskrevet) | 0 (1,4 %) | ✅ |
| G6 | titelgap ≤ +1 / ≤ +3 pp | +0,9 / +0,1 pp | dolphin +0,1 / whale +0,4 pp | ✅ |
| G7 | whale-nedrykning ≥ gratis − 3 pp | 13,1 / 13,1 % | 11,8 / 11,8 % | ✅ |
| E6 | Div 1 28–45 t · D1-andel t200–1000 ≤ 70 % | 41,0 t · 70,5 % ⚠️ | 43,0 t · **72,5 %** | ⚠️ (+2,0 pp) |
| D1 | titler 8–15 % · post ≥ 55 % · nedrykn. ≤ RC + 2 pp | 13,1 · 69,9 · 13,1 % | 12,9 · 72,2 · 11,8 % | ✅ |
| Annoncer | ≤ RC | 4,97/t | 4,97/t | ✅ |
| Alder | ≤ 0,5 tabt/klubår · 0 multiblok | 0,43 · 0 | 0,41 · 0 | ✅ |

**Short, 20 seeds, 500 t:** N 14,7 % (any 25,1 %), maks. tørre 81 (median 57) → sæt **53,8 %** (any 60,6 %), maks. 47 (median **7**). Pr. stadie (S / maks. tørre): 10 t 49 % / 6 · 40 t 59 % / 6 · 100 t 54 % / 6 · 250 t 54 % / 7 · 500 t 49 % / 7. Div 1 42 → 38 t, titler 12,2 → 12,3 %.

**E6:** Kun buddene (F3b) påvirker økonomien; fødselsdage, overgangsgruppe og talentrapport er identiske med N. Med 8 seeds gav løse bud D1-andel 73,3 % mod 74,5 % uden bud (short), så +2,0 pp ved 20 seeds ligger inden for den seed-støj, plan/07 §7 beskriver. Det er dog ikke bevist. **[R]** Indfør fødselsdage og overgangsgruppe først (økonomisk neutralt). Tag F3b med, når E6-skruen fra plan/07 §7 (prog 20 → 30) er kørt med 20 seeds.

---

## 5. F4 – hvad hver pakke køber (regular, BAL, gratis, 10 seeds, medianer) [G]

### 5.1 Hvorfor værdien forsvinder
| Stadie | Div | ME | Passiv ref.-rate/min | Aktiv indtægt/min | Passiv/aktiv | Næste ring | Næste centerniveau | +1 niveau XI (træning / løn pr. sæson) | Rewarded (0,5 ME) |
|---|---|---|---|---|---|---|---|---|---|
| 1 t | 20 | 3 | 105 | 455 | 22,5 % | 20k | – | 170 / 1 | 1,0k |
| 10 t | 16 | 931 | 54 | 834 | 6,5 % | 57k | – | 816 / 14 | 589 |
| Div 10 (18,5 t) | 10 | 22,9k | 100 | 3,6k | 2,8 % | 276k | 44k | 3,8k / 279 | 11,5k |
| Div 5 (25 t) | 5 | 212k | 274 | 36k | 0,8 % | 1,0 mio | 770k | 5,3k / 1,5k | 106k |
| Div 1 (39 t) | 1 | 1,1 mio | 972 | 237k | 0,4 % | 7,3 mio | 8,6 mio | 41k / 39k | 568k |
| 100 t | 1 | 2,1 mio | 2.504 | 533k | 0,5 % | 286 mio | 8,9 mio | 59k / 56k | 1,1 mio |
| 250 t | 1 | 2,4 mio | 2.978 | 634k | 0,5 % | 714 mio | 8,9 mio | 59k / 53k | 1,2 mio |
| 500 t | 1 | 2,6 mio | 3.032 | 656k | 0,5 % | 1,78 mia | 8,9 mio | 76k / 75k | 1,3 mio |

Pakkerne betaler `minutter × passiv netto/min` (E7-låsen, `calculateCashShopReward`). Den passive indtjening vokser 30×, men kampdagsindtjeningen vokser 1.400×. **Den samme pakke falder derfor fra 90 til 1,6–1,8 minutters spil.**

### 5.2 Pakkerne i dag (Empire 400 min, godkendt i planen)
| Stadie | Small 9 kr. | Club 19 kr. | Major 39 kr. | Elite 79 kr. | Empire 179 kr. |
|---|---|---|---|---|---|
| 1 t | 2,7 min spil · 9 XI-niv. · 6 % ring | 6,7 min · 16 % ring | 16 min · 37 % ring | 34 min · 79 % ring | **90 min · 2,1 ringe** |
| 10 t | 0,8 min · 1 XI-niv. | 1,9 min | 4,5 min | 9,7 min | 26 min · 36 % ring |
| Div 10 | 0,3 min · 0,05 ME | 0,8 min | 2,0 min | 4,2 min | 11 min · 1,7 ME · 88 % center |
| Div 5 | 0,1 min · 0,02 ME | 0,2 min | 0,5 min | 1,2 min | 3,1 min · 0,52 ME · 14 % center |
| Div 1 | 0,0 min · 0,01 ME | 0,1 min | 0,3 min | 0,6 min | **1,6 min · 0,35 ME · 0,7 × rewarded** |
| 100 t | 0,1 min | 0,1 min | 0,3 min | 0,7 min | 1,8 min · 0,47 ME · 0,93 × rewarded |
| 250 t | 0,1 min | 0,1 min | 0,3 min | 0,7 min | 1,8 min · 0,49 ME · 0,98 × rewarded |
| 500 t | 0,1 min | 0,1 min | 0,3 min | 0,7 min | 1,8 min · 0,46 ME · 0,93 × rewarded |

"min" = minutters aktiv indtægt; "XI-niv." = niveauer på en XI-spiller inkl. én sæsons løn. Fuld tabel for alle pakker og varianter: `out/ses-report.txt` §D.

**Effekt af ét køb (parret seed, 6 seeds, regular; `ses-fork`):** For alle 25 kombinationer (5 pakker × t1/10/40/100/250) er tidsgevinsten til næste oprykning, ring og centerniveau **0 t i median**. Undtagelsen er ring ved t1–10, hvor Elite/Empire giver +1,2–1,5 t, og Small giver −2,5 t, altså støj. Δ titler og Δ oprykninger i vinduet ligger mellem −1,7 og +0,5, dvs. ren seed-divergens uden retning. Club Cash udgør 0,0–0,1 % af indtjeningen i vinduet.

### 5.3 Diagnose
| Hypotese | Dom |
|---|---|
| Pakkestørrelse (for få minutter) | **Nej.** Det kræver ×100–200 minutter efter Div 5 at nå det, Empire var værd ved t1. Det kan ikke løses med minuttal |
| **Værdi i forhold til økonomien** (ref.-raten er kun passiv) | **Ja, hovedårsag.** Passiv/aktiv falder 22 % → 0,5 % |
| Synlighed | **Delvist.** Selv perfekt visning viser, at Empire = én gratis annonce. UI kan ikke redde det alene |
| Skævhed mellem pakker (K-kritik 6) | I DKK er værdien monoton: 1,33 / 1,58 / 1,79 / 1,90 / 2,23 min pr. kr. (Empire 400). Med de USD-niveauer, 06-monetization P5 antager ($0,99 / $2,99 / $4,99 / $9,99 / $24,99) [A], får Club 10,0 min/$ mod Small 12,1, og Empire 400 får 16,0. **Skævheden findes kun, hvis Club ligger på $2,99.** Kontrollér de faktiske App Store-niveauer (ikke ændret her) |

---

## 6. F4 – skalerede pakker ⚠F [G]

**Forslag (ingen ændring af produkter/priser i App Store Connect eller RevenueCat; kun det beløb Club Cash, spillet krediterer, ⚠F):**
`Club Cash = minutter × max(passiv ref.-rate, s × aktiv indtægt pr. aktivt minut)`, valgfrit loft `capME × ME × minutter/400`. Aktiv indtægt = de seneste 3 aktive timers indtjening. R7 er uændret: ringe og center kun for tjente penge. Rewarded og reklamefrekvens er uændret.

Regular, 300 t, 20 seeds, seeds 1–20, sæt 10 som grundlag (`ses-paidscale`, `ses-gates`). paid1 = én Empire ved t0, hvor der endnu ingen aktiv rate er; den er derfor ens i alle varianter.

| Variant | Profil | Ligastart | Div 10 | Div 5 | Div 1 (t) | G3 købt/tjent t60 | Titler t0–300 | Titelgap | Nedrykn. | Styrke t300 | Club Cash pr. pakke |
|---|---|---|---|---|---|---|---|---|---|---|---|
| – | gratis | 5,1 | 19,6 | 26,0 | 43,0 | – | 12,1 % | – | 11,8 % | 116,3 | – |
| i dag | dolphin (Elite/10 t) | 6,1 | 19,0 | 26,0 | 39,0 | 0,1 % ✅ | 12,2 % | +0,1 pp | 12,2 % | 116,4 | 0,33 mio |
| i dag | whale (Empire/aktiv t) | 5,6 | 20,0 | 27,0 | 40,5 | 2,3 % ✅ | 12,4 % | +0,4 pp | 11,8 % | 116,4 | 0,90 mio |
| **s 0,05** | dolphin | 6,1 | 19,0 | 25,5 | 43,5 | 0,9 % ✅ | 11,8 % | −0,3 pp | 12,8 % | 116,2 | 3,5 mio |
| **s 0,05** | whale | 5,6 | 20,0 | 27,0 | 39,5 | **30,8 % ❌** | 13,2 % | +1,2 pp | 10,8 % | 116,6 | 10,1 mio |
| s 0,1, loft 10 ME | dolphin | 6,1 | 19,0 | 26,0 | 42,0 | **1,7 % ❌** | 12,3 % | +0,2 pp | 11,6 % | 116,4 | 6,7 mio |
| s 0,1, loft 10 ME | whale | 5,6 | 20,0 | 27,0 | 42,5 | **59,7 % ❌** | 13,5 % | +1,5 pp | 11,2 % | 115,3 | 18,1 mio |
| s 0,2, loft 20 ME | dolphin | 6,1 | 19,0 | 26,0 | 40,0 | **3,6 % ❌** | 12,3 % | +0,2 pp | 11,7 % | 116,3 | 13,4 mio |
| s 0,2, loft 20 ME | whale | 5,6 | 19,1 | 27,0 | **38,0 (G2 ❌, −11,6 %)** | **119,6 % ❌** | 12,4 % | +0,4 pp | 11,0 % | 114,9 | 35,3 mio |

**Læsning:**
- **Udfaldsportene holder i alle varianter:** titelgap ≤ +0,2 pp (dolphin) og ≤ +1,5 pp (whale), whale-nedrykning ≥ gratis, og styrken er uændret eller lavere. Selv en whale, der køber for 120 % af sin egen indtjening, får ikke et stærkere hold. Det skyldes R7 (ringe og center kun for tjente penge) og den progressive luksusskat: ekstra penge kan kun bruges på løn, og den beskattes hårdt. **"Forspring, aldrig garanti" er robust.**
- **Inputporten G3 (købt/tjent ≤ 1 % / ≤ 10 %) er i konflikt med "mærkbar værdi".** Den måler netop det, der gør pakkerne usynlige. s 0,05 er den største skala, der holder dolphin-G3. Ingen skaleret variant holder whale-G3.
- Ét skaleret køb flytter stadig ingen milepæl målbart (`ses-forks01c10`, 150 kørsler). Ring er 0,2–1,4 t tidligere ved Elite/Empire ved t40–100, ellers 0. Værdien viser sig som handlefrihed (træning, faciliteter, betaling af luksusskat), ikke som garanterede milepæle.
- **Ejerbeslutning nødvendig:** behold G3 (så er s 0,05 loftet) eller erstat whale-G3 med udfaldsporte (G2, G6, G7 og styrke ≤ +5 %). Så er s 0,1 med loft 10 ME muligt.

### 6.1 Anbefalet pakkeværditabel [R] ⚠F
Beløb ved Div 1 / t100 / t500 (medianer, `ses-probe`). "Min spil" = minutters aktiv indtjening. Rewarded = 0,5 ME (gratis, 1 pr. døgn).

| Pakke (pris uændret) | I dag (Club Cash = passive min.) | **Forslag A ⚠F: s 0,05** | Forslag B ⚠F: s 0,1, loft 10 ME (kræver G3-ændring) | Hvad A køber ved t100 |
|---|---|---|---|---|
| Small 9 kr. (12 min) | 0,01 ME · 0,05 min spil · 0,03 × rewarded | 0,14–0,16 ME · 0,6 min · 0,3 × rewarded | 0,28–0,31 ME · 1,2 min · 0,6 × rewarded | 2,8 XI-niveauer · 3,5 % af et centerniveau |
| Club 19 kr. (30) | 0,03 ME · 0,1 min | 0,35–0,40 ME · 1,5 min | 0,70–0,78 ME · 3 min | 7 XI-niveauer · 9 % centerniveau |
| Major 39 kr. (70) | 0,06–0,08 ME · 0,3 min | 0,8–0,9 ME · 3,5 min | 1,6–1,8 ME · 7 min | 16 XI-niveauer · 20 % centerniveau |
| Elite 79 kr. (150) | 0,13–0,17 ME · 0,6–0,7 min | 1,8–2,0 ME · 7,5 min | 3,5–3,9 ME · 15 min | 35 XI-niveauer · 43 % centerniveau |
| Empire 179 kr. (400) | 0,35–0,47 ME · 1,6–1,8 min · ≈ 1 rewarded | **4,7–5,2 ME · 20 min · ≈ 10 rewarded** | 9,4–10 ME · 40 min · ≈ 20 rewarded | 95 XI-niveauer · 1,15 centerniveau |

- **Før ligastart (t1–t10)** er skalaen uden betydning: den passive rate er allerede høj (Empire = 26–90 minutters spil), og formlen tager max(), så ingen pakke bliver mindre noget sted.
- **Værdien holder sig nu konstant over tid** (20 min spil for Empire fra Div 10 til t500) i stedet for at falde 50 gange.
- **Small og Club forbliver under én gratis rewarded-annonce** i A (0,3/0,7 ×). Hvis de små pakker skal slå annoncen, kræver det s ≥ 0,2 (G2/G3 ❌ for whale) eller et gulv pr. pakke (f.eks. Small ≥ 1 × rewarded). Gulvet er **ikke simuleret** [A].
- **Synlighed (kun UI, kan indføres uden ⚠F-værdiændring):** vis ved hver pakke "≈ X minutters spil", "≈ N træningsniveauer" og "næste centerniveau X % nærmere". Vis aldrig ringe, da de kræver tjente penge (R7). Med dagens værdi vil visningen ærligt vise, at Empire ≈ én gratis annonce efter Div 5. **Derfor skal værdien rettes før eller samtidig med visningen.**
- Empire 400 (godkendt i planen) bevares. Prisniveauerne i App Store Connect/RevenueCat er uændrede. Det er kun det kreditbeløb, spillet beregner (`calculateCashShopReward`-formlen), der foreslås ændret, og kun med særskilt godkendelse.

---

## 7. Anbefalede parametre [R]

| Område | Parameter | Anbefaling | Type |
|---|---|---|---|
| Alder (31–35) | Fødselsdag | hver spiller ældes på sin egen kampdag (id mod 12); ingen nyt save-felt | eksisterende mekanik, regel |
| Overgangsgruppe (34) | Præsentation | fordelt efter fødselsdag; vises som et valg (sælg nu / ryk op / lad udløbe) med fair værdi | eksisterende mekanik, UI |
| Ringe (28) | Sektioner | **ikke** opdel (ingen sessionsgevinst, støj i økonomien) | – |
| ⚠F3a | Talentrapport | 1 af 2 kandidater fra rekrutteringscentret hver 4. kampdag; økonomisk neutral, indtil den er kalibreret | ny funktion |
| ⚠F3b | Bud | ~hver 3. kampdag, ikke-XI-spillere ≥ 21 år, bud 0,85–1,35 × værdi; efter E6-skruen | ny funktion |
| ⚠F4 | Pakkeværdi | A: s 0,05 (holder G3 for dolphin); B: s 0,1, loft 10 ME (kræver G3 → udfaldsporte) | ændret Club Cash-beløb (ingen produktændring) |
| Porte | G3 | ejerbeslutning: behold, eller erstat whale-G3 med G2/G6/G7 + styrke ≤ +5 % | portdefinition |
| F4 UI | "Hvad det køber" | vis ved hver pakke: "≈ X min spil", "≈ N træningsniveauer", "næste centerniveau X % nærmere"; aldrig ringe (R7) | kun UI |

---

## 8. Kørte simuleringer (alle faktisk kørt i denne session)

Alle kørsler: `ses-run.ts` via `ses-batch.mjs <matrix>` (jsonl-filerne er gzippet; `ses-report.ts` læser `.gz` direkte), cfg N (plan/07), BAL, gratis, medmindre andet står. Højst 2 parallelle processer. Rapport: `simulations/out/ses-report.txt` (genereret af `ses-report.ts`).

| Fil (`simulations/out/`) | Matrix | Kørsler | Seeds | Timer | Indhold |
|---|---|---|---|---|---|
| `ses-base` | base | 48 | 1–8 | 500 | 6 sessionsmønstre, baseline N |
| `ses-lev` | lev | 72 | 1–8 | 500 | short: fødselsdage, ringsektioner 4/10, bud, talentrapport, kombinationer |
| `ses-lev2` | lev2 | 48 | 1–8 | 500 | short: overgangsgruppe som beslutning, løse bud, kombinationer (sæt 8–10) |
| `ses-levpat` | levpat | 32 | 1–8 | 500 | anbefalet sæt på micro/five/mixed/casual |
| `ses-gates` | gates | 120 | 1–20 | 1.000 (gratis) / 300 (paid1, dolphin, whale) / 500 (short ×2) | porte for sættet + N/sæt short |
| `ses-probe` | probe | 10 | 1–10 | 500 | F4 stadie-snapshots (pris på konkrete ting, pakkeværdier i 5 varianter) |
| `ses-fork` | fork | 180 | 1–6 | at + 40/60 | ét køb (5 pakker × 5 stadier) + parrede kørsler uden køb |
| `ses-forks01c10` | fork | 150 | 1–6 | at + 40/60 | samme med skalerede pakker (s 0,1, loft 10 ME) |
| `ses-paidscale` | paidscale | 180 | 1–20 | 300 | paid1/dolphin/whale × 3 skalavarianter (s 0,05; s 0,1 loft 10; s 0,2 loft 20) |
| (dev, slettet) | – | 2 | 1 | 60 / 300 | regression mod launch2 (short s1) |

**I alt 842 kørsler** (840 gemt). `ses-lib.ts` er en kopi af `launch2-lib.ts`; `launch2-*` er ikke ændret.

**Antagelser [A]:** som plan/07 (1 sæson ≈ 12 kampdage ≈ 1 aktiv time; autopiloten BAL er spillerens proxy). Fødselsdage er modelleret ved at fordele trupbeslutningerne fra klubårets slut over de næste 12 kampdage (beslutningen tidsforskydes, økonomien afvikles stadig ved klubårets slut; resultaterne er derfor identiske med N). Talentrapporten er kun en beslutning uden økonomisk effekt. Bud: tilbud 0,85–1,35 × seniorværdi, accepteres ved ≥ 1,1 × og mindst 19 seniorer. Pakkernes aktive rate = gennemsnit af de seneste 3 aktive timer. USD-prisniveauer er antaget fra 06 P5 og ikke verificeret.
