# R1 – Talenttiltrækning, strategidivergens, salg-eller-behold og omdømme (inkl. ejerens tillæg A–D)

**Rolle:** Game Design + Game Economy · **Dato:** 3. december 2026 · **Worktree/branch:** `/home/user/fci-league` · `claude/league-system-design`
**Afgrænsning:** Kun analyse og simulering. Ingen eksisterende fil er ændret, intet er committet. Mine filer:
- denne rapport
- `simulations/research-r1-lib.ts` (model + mekanikker + runner), `research-r1-run.ts` (én kørsel), `research-r1-report.ts` (tabeller), `research-run-all.sh` (hele batchen), `research-rerun-identity.sh` (2. pas efter identitets-fix)
- outputs i `simulations/research-out/` (75 JSON-filer + `tables.md`)

Bundles ligger i `/var/tmp/fci-research/`, ikke i repoet. **Alle tal i rapporten er fra mine egne kørsler** (kommandoer i §10). Hvor noget er en antagelse, et designforslag eller ikke simuleret, står det udtrykkeligt.

**Forholdet til L1:** Intet her forsinker L1. Alt nyt læser data, som L1 allerede gemmer i `ls` (hold, divisioner, titler, karrierer med indgangsafdeling), og kan tilføjes som nye felter i `ls` (additivt, `ls.rev`). Effekterne ligger i **L2** (økonomi-/talentmekanikker, kræver særskilt godkendelse og ny økonomikørsel) og **L3** (turneringer og identitets-perks). Se §8.

---

## 0. Sammenfatning

1. **Talenttiltrækning (Q1) kan gøres uden at blive en pengemaskine**, hvis effekten er *spillere, ikke penge*, og hvis den er begrænset af kapaciteten. Anbefaling: en **Talent Magnet pr. afdeling (0–100)** ud fra afdelingens holdplacering og titler. Den giver bedre Children-rekrutter (op til 30 % starter på niveau 2), og fra 60 gives **én gratis "Scouting invitation" pr. afdeling pr. sæson** (Youth/Talent/Academy, kun med ledig kapacitet). Simuleret: invitationer giver 0 kontanter. Ved 1.000 t har en invitationsklub (Eliteakademi) 9 % scoutede spillere i senior-XI, en purist (Ungdomsfokus/Talentfabrik) 0 %.
2. **Den egentlige årsag til, at strategierne konvergerer (Q2), er Academy-tilstopningen.** Når Senior er fuld (25), står 130–160 Academy-spillere fast, kapaciteten er brugt, og Children/Youth/Talent tømmes for 4 af 6 strategier (03 E6). Så længe det sker, kan ingen mekanik give forskellige klubber. Med en **udstrømningsregel** (overskydende "Ready" Academy-spillere ud over 22 forlader klubben gratis ved sæsonslut, når Senior er fuld) lever ungdomsafdelingerne igen. Prisen er, at walkovers i modellen stiger kraftigt, fordi modellen mangler L1-reglen "registrering kun med fuldt format" (§3.4).
3. **Strategidivergens målt med et distinctness-tal** (gns. normaliseret afstand mellem strategiernes klubprofiler, 0–1):
   - **1.000 t:** 0,423 i dag (03's kørsler, 7 fælles akser) og 0,423 med den anbefalede pakke (10 akser). På de 7 fælles akser falder tallet til 0,342.
   - **100 t:** 0,352/0,389 i dag (seeds 0/1) mod 0,386/0,389/0,430 med pakken (seeds 0/1/2).
   - **Konklusion:** Pakken gør ikke klubberne mere forskellige på de gamle akser (titler, indtjening). Den tilføjer nye akser (eksport, cups, scoutede), hvor de *er* forskellige, og den fjerner "Senior og Kommerciel er Pareto-dominerede".
   - **Balanceret er stadig tæt på dominant sent** (fører på 7 af 9 akser ved 1.000 t, men ikke på eksport). Det skyldes økonomiens mætning: at holde spillere koster intet. Det løses ikke af R1 (forslag i §2.5).
4. **Emergent identitet (tillæg C) virker og er stabil.** Identiteten afledes af klubprofilen med hysterese (ind ved score ≥ 65, ud kun under 55, 3 sæsoner i træk). Fem forskellige identiteter opstår for seks strategier: Ungdomsfokus → **Community Club** (88–100 % af sæsonerne), Talentfabrik → **Talent Factory** (96–100 %), Eliteakademi → **Academy Powerhouse** (82–98 %), Kommerciel → **Commercial Powerhouse** (86–99 %), Balanceret → AP/CP. Seniorfokus ender også som Academy Powerhouse. **Sporting Giant opstår kun kortvarigt**, fordi Senior-succes mættes for alle strategier i dagens økonomi. Højst 0–3 identitetsskift pr. 1.000 t.
5. **Salg-eller-behold (Q3):** Tidsbegrænsede salgstilbud på "Ready"-spillere, 1 pr. afdeling pr. sæson, med værdi i minutter af reference-raten × divisionsfaktor.
   - **Ikke en pengemaskine:** salg + sell-on udgør ≤ 0,56 % af bruttoindtjeningen fra 25 t og frem i alle strategier. Højeste tal er 4,18 % ved 5 t for Talentfabrikken.
   - **Ikke dominant:** Talentfabrikken tjener *mindre* tidligt (5.175/t mod 6.275/t uden salg ved 5 t) og har færrest ungdomstitler.
   - **Sell-on-klausulen** (65 % nu + chance for 80 % senere) blev udbetalt i 63 % af tilfældene for Talentfabrikken. Den er bedre i forventning med høj Youth Development og dårligere med lav. Ingen af valgene er strengt dominant.
6. **Omdømme (Q4) bør have sportslig, ikke økonomisk, betydning.** Fjern 03's sponsor-/fanbonus (de var målt til 0,06–0,09 % af indtjeningen, altså uden økonomisk værdi, men principielt en indkomstmultiplikator). Erstat dem med talentindtag, adgang til turneringer og bestyrelsesmål.
   - **Fund:** Med flerholdsvægtning når den samlede omdømmescore 941–999 for 5 af 6 strategier ved 1.000 t. Én samlet tal-score mætter. Det er et stærkt argument for den **flerdimensionelle model (tillæg B)**.
7. **Vægtning pr. ekstra hold (tillæg A):** **Geometrisk 1 / 0,5 / 0,25 / … med afdelingsloft 1,5 × A-holdets maks.** giver alle hold sportslig betydning og holder holdfarmen nede.
   - Holdfarmen (14 Children-hold, ingen senior) når 150–154 i omdømme mod 107 med 03's A/B25/C0, mens rigtige klubber ligger på 779–979.
   - 1/√n giver 247 (280 uden loft). "Alle hold 100 %" giver 3.201.
   - Loftet skal også gælde titel-legacy, ikke kun placering. Lækagen ved 1/√n kommer fra B-, C-, D-…titler.
8. **Pay-to-win:** 1 Empire-pakke pr. aktiv time (41–51 mio i alt over 50 t) ændrer ikke, *hvilken* identitet en klub ender med (samme identitet ved 50 t i 6 af 6 par). Ved 10 t afviger den foreløbige identitet i 4 af 6 par (2 adopterer tidligere, 2 har en anden foreløbig identitet). A-titler ved 50 t med/uden køb er blandede (talent 24/29 og 26/20, balanceret 62/61 og 62/54, kommerciel 44/31 og 37/40). Køb giver forspring, ikke garanti.

---

## 1. Metode: hvad er rigtig motor, og hvad er model

| Del | Kilde |
|---|---|
| Seniorliga, kampdagsøkonomi, kontingent/løn, træning, forfremmelse, salg (`act`), `advance`, reference-rate, pakkeformel | **Rigtig, uændret motor** (`engine.ts`, `offices.ts`, `lib/api-zod/src/shop`) |
| Ungdomsligaer (5/10/10/10 div., 7 hold, 12 runder = 60 min), Club Reputation, strategibots | **03's model** (`economy-league-lib.ts`), importeret uændret |
| Talent Magnet, invitationer, rekrutkvalitet, salgstilbud, sell-on, homegrown-legacy, ungdomscups, adgangskrav, Academy-udstrømning, holdvægtning, 6 omdømmedimensioner, identitet + perks | **Ny model** (`research-r1-lib.ts`) med egen RNG |

- **Kontrol:** Med alle R1-kontakter slået fra (`base`) er kørslen **byte-identisk** med 03's `strat-youth-proposal-main-active-s0.json` (kasse, omdømme og titler ved 1/5/25/50/100 t).
- **Forskelle fra L1-planen (07):** Modellen bruger 03's 7 hold / 60 min og har **ikke** L1-reglerne "maks. 3 ligahold", "registrering kun med fuldt format" og "tuned"-stigen. Derfor er walkover-tallene i modellen overdrevne (se §3.4), og titeltallene er højere end i kampmotorens "tuned"-kørsel. Konklusionerne om penge, dominans og identitet afhænger ikke af disse detaljer, men **tallene skal genkøres på den rigtige L1-kode** før L2.
- **Profil:** kun aktiv spiller, main-økonomi (ingen rebalancering). Sporadisk er ikke kørt. Salgstilbud og cups opstår kun på kampdage og dermed kun aktivt, så sporadisk spil kan kun give *færre* tilbud.
- **Seeds:** seed 0 for 1.000 t. Seeds 0–2 for 100 t (robusthed). Seeds 0–1 for køb.
- **Bots er ikke mennesker.** Hver strategi har en fast politik for de nye valg (tabel i §3.2). Det er en følsomhedsindikator, ikke en forudsigelse.

**Varianter** (`R1_VARIANTS`):

| Navn | Indhold |
|---|---|
| `base` | 03-modellen uændret (A 100 % / B 25 % / C+ 0 %, sponsor- og fanbonus fra omdømme) |
| `r1` | Første pakke: magnet (kun A-hold), invitationer, rekrutkvalitet via Children-magnet, salgstilbud + sell-on, homegrown-legacy, cups. **Ingen** sponsor-/fanbonus fra omdømme |
| **`r1b` (anbefalet)** | `r1` + geometrisk holdvægtning med afdelingsloft 1,5 + Academy-udstrømning + 6 omdømmedimensioner (driver effekterne) + emergent identitet + perks |
| `r1bnoperk` | `r1b` uden identitets-perks (isolerer perks) |
| `wA25`, `wGeo`, `wSqrt`, `wSqrtNoCap`, `wAll` | Kun holdvægtningen varieret (farm-test, tillæg A) |

---

## 2. Q2 og tillæg C først: hvorfor konvergerer strategierne, og hvad hjælper?

(Rækkefølgen er valgt, fordi svaret på Q2 bestemmer, hvad Q1, Q3 og Q4 kan opnå.)

### 2.1 Diagnose
- I dag (03-model, 1.000 t) har Talentfabrik, Seniorfokus og Kommerciel **0 spillere i Children/Youth og 0–3 i Talent**. Academy har 149–160 spillere, og Senior har 25. Pipelinen står stille, fordi Senior er fuld, og Academy-spillere ved loftet ikke har nogen vej ud.
- Talentfabrik og Seniorfokus er næsten identiske: profilafstand **0,041** (03's 1.000 t-kørsler). Seniorfokus fører ikke på nogen akse og er Pareto-domineret.

### 2.2 Distinctness-metrikken (defineret her)
- **Klubprofil** pr. strategi:
  - senior-titler
  - A-titler i Children/Youth/Talent/Academy
  - indtjening (gennemsnit over anden halvdel af perioden)
  - omdømme
  - eksport (solgte spillere)
  - ungdomscup-sejre
  - andel scoutede spillere i senior-XI
- Hver akse normaliseres med strategiernes maks. Distinctness = gennemsnitlig euklidisk afstand mellem alle strategipar / √(antal aktive akser), 0–1.
- **Dominanstjek:** Er en strategi ≥ en anden på alle "mere er bedre"-akser? "Scoutet andel" er neutral og bruges kun til distinctness.
- **Førerakse:** akse, hvor strategien er ≥ 97 % af den bedste.

| Kørsel | Distinctness | Tætteste par | Pareto-dominerede | Uden egen førerakse |
|---|---:|---|---|---|
| 1.000 t · i dag (03), 7 fælles akser | 0,423 | Talentfabrik–Senior 0,041 | Seniorfokus, Kommerciel | Seniorfokus |
| 1.000 t · r1b, 7 fælles akser | 0,342 | Senior–Kommerciel 0,106 | Eliteakademi | Eliteakademi |
| 1.000 t · r1b, alle 10 akser | **0,423** | Ungdomsfokus–Kommerciel 0,251 | Eliteakademi | Eliteakademi |
| 100 t · i dag, seed 0 / 1 | 0,352 / 0,389 | Talent–Kommerciel / Senior–Kommerciel | Senior / Talent + Senior | Senior / Talent, Senior, Kommerciel |
| 100 t · r1b, seed 0 / 1 / 2 (alle akser) | 0,386 / 0,389 / 0,430 | Senior–Kommerciel (0,156 / 0,125), Elite–Kommerciel (0,260) | Senior / ingen / ingen | Senior / ingen / ingen |

**Fortolkning (ærligt):**
- Pakken flytter ikke den *gennemsnitlige* afstand meget.
- Den gør det **tætteste par markant mindre ens** ved 1.000 t: 0,041 → 0,251.
- Ved 100 t har ingen strategi nogensinde været "bedst på alle akser", hverken før eller efter.
- **Udstrømningen gør, at seniororienterede klubber igen får levende ungdomsafdelinger.** Seniorfokus' A-titler i C/Y/T går fra 7/10/9 til 123/170/106 ved 1.000 t. Det *mindsker* forskellen på titelakserne og forklarer faldet på de fælles akser (0,423 → 0,342).
- Forskellen opstår i stedet i **eksport** (Talentfabrik 4.944 mod 235–1.083), **cups** (179–640), **scoutede spillere** (0–9 %) og **identitet**.

### 2.3 Strategiernes profil ved 1.000 t (r1b, seed 0)

| Strategi | Senior-titler | A-titler C/Y/T/A | Indtj. gns. 500–1.000 t | Eksport | Cups | Identitet (andel af sæsoner) |
|---|---:|---|---:|---:|---:|---|
| Ungdomsfokus | 118 | 241/303/85/296 | 40,8 mio | 1.083 | 527 | Community Club (100 %) |
| Talentfabrik | 113 | 72/8/7/304 | 40,4 mio | **4.944** | 179 | Talent Factory (100 %) |
| Eliteakademi | 104 | 70/1/263/280 | 41,4 mio | 235 | 398 | Academy Powerhouse (98 %) |
| Seniorfokus | 118 | 123/170/106/285 | 39,4 mio | 982 | 284 | Academy Powerhouse (96 %) |
| Kommerciel | 113 | 144/148/98/264 | 51,9 mio | 975 | 244 | Commercial Powerhouse (99 %) |
| Balanceret | 108 | 291/296/288/302 | 52,4 mio | 974 | 640 | Commercial Powerhouse (62 %) / Academy Powerhouse (35 %) |

### 2.4 Mekanikmuligheder for Q2

| Mulighed | Idé | Vurdering |
|---|---|---|
| (a) Valgt klubfilosofi (spilleren vælger "Academy Club" osv.) | Eksplicit valg med bonus og malus, cooldown ved skift | Simpelt, men strider mod ejerens krav (identitet skal *afledes*). Risiko for "vælg den bedste" |
| **(b) Emergent identitet fra klubprofil + udstrømning (anbefalet)** | Seks dimensioner → identitetsscorer → identitet med hysterese → lille perk. Udstrømningen holder pipelinen i gang | Simuleret (§2.6, §6). Ingen penge-motor, stabil, 5 identiteter for 6 strategier |
| (c) Kun nye langsigtede mål (rekorder, Pyramid Crown, turneringer) | Prestige uden mekanik | Nødvendigt men ikke tilstrækkeligt. Klubberne *ser* ens ud, selv om de har forskellige trofæer |

### 2.5 Balanceret tæt på dominant: åbent problem (ikke løst af R1)
Balanceret fører på 7 af 9 akser ved 1.000 t (ikke eksport, ikke scoutede). Årsagen er den samme som i 03: sent i spillet koster det intet at holde spillere og have alt. Forslag (**ikke simuleret**, til næste runde):
1. **Klubbredt "Talent Network"-loft:** summen af de fire afdelingsmagneter loftes (fx 250 af 400). Man kan være magnet i 2–3 afdelinger, ikke i alle. Det er det mest direkte værn og passer til "begræns belønning, ikke deltagelse" (tillæg D).
2. **Identitets-perks er eksklusive** (allerede i r1b): Balanceret får én perk, ikke alle.
3. Ejerbeslutning B9 "Overage" eller L2's rebalancering (knappere penge). Det gør det igen dyrt at holde alt.

### 2.6 Emergent identitet (tillæg C): regler, perks og simulering

**Identitetsscorer (0–100)**, beregnet ved hver sæsonslut fra dimensionerne i §5 og afdelingsmagneterne M (§3.1):

| Identitet | Score | Perk (lille, ikke-monetær, eksklusiv) |
|---|---|---|
| **Talent Factory** | 100 × clamp((solgte spillere sidste 5 sæsoner − 4)/12) | "Shop window": +1 Academy-salgstilbud pr. sæson, sell-on-chance +10 %-point |
| **Academy Powerhouse** | 0,6 × M(Talent) + 0,4 × M(Academy) | "Pathway": invitationstærskel 60 → 45, ungdomscup-modstandere −5 % |
| **Community Club** | 0,8 × gns(M(Children), M(Youth)) + 0,2 × Fan Engagement | "Local heroes": Children-rekrutkvalitet +15 %-point, rekrutteringstempo +15 % |
| **Commercial Powerhouse** | 0,5 × Fan Engagement + 0,5 × Facilities | "Global brand": 1 ekstra Academy-invitation pr. sæson uanset magnet (talent, ikke penge) |
| **Sporting Giant** (fallback) | 0,6 × Sporting Success + 0,4 × Club History | "Big club": lavere adgangskrav til National/Continental Cup |
| Emerging Club | Start, indtil noget kvalificerer | – |

**Hysterese (v3):**
- En specialisering (TF/AP/CC/CP) vælges ved score ≥ 65 og forlades først under 55.
- En anden specialisering overtager kun ved ≥ 65 og mindst 10 points forspring.
- Sporting Giant bruges kun, mens ingen specialisering kvalificerer.
- Hvert skift kræver samme dom 3 sæsoner i træk (2 for den første adoption).

**Kalibrering (åbent fortalt):** Første version (én tærskel på 70) gav Ungdomsfokus "Sporting Giant", fordi Community-scoren lå på 69–71. Version 2 (10 points margin mod alle) lod fallbacken "Sporting Giant" udkonkurrere en specialisering og gav op til 9 skift. Version 3 (tabellen ovenfor) er den rapporterede. Tærsklerne er altså tilpasset efter seed 0-data og derefter kørt uændret på seeds 1–2.

**Resultat (r1b; tal i parentes: TF/AP/CC/SG/CP-scorer):**

| Strategi | 25 t (seed 0/1/2) | 100 t (seed 0/1/2) | 1.000 t (seed 0) | Skift (seed 0/1/2) |
|---|---|---|---|---|
| Ungdomsfokus | CC / CC / CC | CC / CC / CC | CC (8/55/71/71/71) | 0 / 2 / 0 |
| Talentfabrik | TF / TF / TF | TF / TF / TF | TF (100/40/17/70/65) | 0 / 0 / 0 |
| Eliteakademi | AP / AP / AP | AP / AP / AP | AP (0/83/19/69/69) | 1 / 1 / 1 |
| Seniorfokus | SG / SG / SG | AP / AP / AP | AP (8/92/30/76/66) | 3 / 2 / 1 |
| Kommerciel | CP / CP / CP | CP / CP / CP | CP (8/86/88/76/93) | 1 / 1 / 1 |
| Balanceret | CC / CP / CP | AP / AP / CP | CP (8/100/93/76/96) | 3 / 2 / 3 |

- **Fordeling:** 5 forskellige identiteter for 6 strategier. Seniorfokus deler identitet med Eliteakademi sent, fordi dens ungdomshold i modellen er stærke, når udstrømningen kører. Det er en ægte modelobservation, ikke en fejl i reglen.
- **Sporting Giant forekommer kun ved 25 t (Seniorfokus) og i 0–30 % af sæsonerne.** Sporting Success mætter på ca. 60 for alle i Division 1–2, og titel-legacy med aftagende værdi gør, at kontinental adgang (SS ≥ 70) kun nås i 9–22 af 1.000 sæsoner. **Sporting Giant kræver en Senior-signal, der ikke mætter**, fx titelrate de seneste 10 sæsoner uden permanent aftagning eller L2's seniorløft 0,8. Det er markeret som åbent punkt.
- **Stabilitet:** Højst 3 skift pr. 1.000 t (Balanceret, der ligger tæt mellem AP og CP). Ingen flimmer.
- **Perks (r1b mod r1bnoperk, 100 t, seed 0):** Identiteten er den samme med og uden perks for alle 6. Effekterne er små og målrettede:
  - Talentfabrik: eksport 451 mod 374, Academy-cups 14 mod 9
  - Seniorfokus: invitationer Y/T/A 22/40/29 mod 5/29/34
  - Ungdomsfokus: Academy-titler 36 mod 24
  - Indtjening 50–100 t: inden for −12 % … +2 %. Det ligger inden for D1/D2-støjen (03 §2.4: ±30 % pr. time).
  - Ingen perk gjorde en strategi bedst på alle akser.
- **Holdfarm:** forbliver "Emerging Club" (højeste score Community 41 < 65).

---

## 3. Q1 og Q3: talenttiltrækning og salg-eller-behold

### 3.1 Q1 – Mekanikmuligheder

| Mulighed | Tal | Penge-risiko | Vurdering |
|---|---|---|---|
| (a) 03's globale omdømme → rekrutteringstempo +25 % / kvalitet 20 % | Lineært i omdømme 0–1.000 | Ingen direkte | Enkelt, men mætter (r1b: 941–999 for 5/6 strategier) og er ikke afdelingsspecifik |
| **(b) Talent Magnet pr. afdeling (anbefalet)** | M = 70 × placering (geo-vægtet, loft) + titel-legacy (10 pr. titel, ×0,5ⁿ for gentagelser, −15 %/sæson, loft 30). **Effekter:** Children-M → op til 30 % af nye Children-rekrutter på niveau 2. Youth/Talent/Academy-M ≥ 60 → 1 gratis invitation pr. afdeling pr. sæson på indgangsniveau (3/6/10), kun med ledig kapacitet. M ≥ 50 → adgang til afdelingens ungdomscup | Ingen kontanter. Invitationer fylder pladser, som ellers blev fyldt af en $2-rekrut | Afdelingsspecifik "talent magnet", grundlag for identitet |
| (c) "Trial days": efter en titel vælger spilleren 1 af 3 kandidater | Interaktiv | Ingen | God UX, men mere UI. Mulig L3-udvidelse af (b) |

**Simuleret (r1b, 1.000 t):**
- Invitationer Y/T/A: Eliteakademi 0/982/982, Balanceret 701/641/603, Kommerciel 325/571/603, Senior 384/530/497.
- Ungdomsfokus og Talentfabrik afslår (purist-politik) og har 0 % scoutede i senior-XI. De andre har 0–9 %.
- **Vigtigt fund:** Uden udstrømning (r1, 100 t) kom der **0 invitationer** hos alle undtagen én seed, fordi kapaciteten var fuld af Academy-overløb. Q1's mekanik virker kun sammen med løsningen af E6.
- Penge: invitationer giver 0 kontanter. De kan give lidt mere kontingent (en Youth-spiller betaler $3/min mod Children $1/min), men pladserne er kapacitetsbundne. Indtjeningen 500–1.000 t afviger ikke systematisk fra strategier uden invitationer (se §7).

### 3.2 Q3 – Salg, sell-on, homegrown, kapacitet, stjernekrav

**Bot-politik** (fast pr. strategi):

| Strategi | Sælger i C/Y/T/A | Sell-on-klausul | Tager invitationer | Showcase (holder bedste "næsten Ready" til tilbuddet) |
|---|---|---|---|---|
| Ungdomsfokus | –/–/ja/ja | ja | nej | nej |
| Talentfabrik | ja/ja/ja/ja | ja | nej | ja |
| Eliteakademi | ja/ja/–/– | nej | ja | nej |
| Senior / Kommerciel | ja (alle) | nej | ja | nej |
| Balanceret | kun overskud (flere Ready end formatet) | ja | ja | nej |

**Muligheder:**

| Mulighed | Mekanik med tal | Vurdering |
|---|---|---|
| **(a) Tidsbegrænset salgstilbud (anbefalet)** | 1 pr. afdeling pr. sæson på den bedste "Ready"-spiller, udløber efter 3 kampdage. Værdi = reference-rate × {2, 4, 6, 8} min (C/Y/T/A) × divisionsfaktor 0,25 (bund) … 1,0 (Div 1) × 0,85–1,15 | Simuleret. ≤ 0,56 % af brutto fra 25 t. Skalerer med klubbens passive økonomi, ikke med kampdagsinflationen |
| **(b) Sell-on-klausul (anbefalet som alternativ i samme dialog)** | 65 % nu + chance p for 80 % af værdien efter 2 sæsoner (indekseret til reference-raten, maks. ×2). p = 35 % + 30 % × Youth Development/100 (+10 %-point med Talent Factory-perk). Forventning = 0,65 + 0,8p ∈ [0,93; 1,27] | Simuleret: Talentfabrik 3.097 udbetalt / 1.842 bortfaldet (63 %). Ungdomsfokus 616/466, Balanceret 593/380 |
| (c) Homegrown-bonus | +2 legacy pr. homegrown seniordebut (maks. 3 pr. sæson, inden for legacy-loftet). "Homegrown" = `Career.k === 0` (startede i Children) | Simuleret som en del af omdømmet. Ingen penge. Giver "behold"-valget en prestigeværdi |
| (d) Kapacitet som pris | Allerede i spillet: en plads til en Ready-stjerne er en plads, der ikke bliver til en senior eller en ny rekrut | Kræver kun UI (tal før valget) |
| (e) Stjernekrav om ny kontrakt (betal eller lad ham gå) | **Frarådes nu.** Seniorløn er ikke skaleret med `moneyMult` (løn = niveau × 0,02 × 1,05^sæsoner). Sent i spillet er "betal" altid gratis og dermed dominant | Først relevant efter L2-rebalancering. Ikke simuleret |

**Dominanstjek for valget:**
- **Sælg** giver kontanter nu, men koster titelchance, homegrown-legacy og fremtidig senior.
  - Talentfabrikkens indtjening ved 5 t er **5.175/t mod 6.275/t** uden salgsmekanik (base). Showcase og tab af kontingentbetalere koster mere, end salget giver.
  - Ved 1.000 t har den de laveste A-titler i C/Y/T (72/8/7).
- **Behold** giver titler og cups. Ungdomsfokus har 527 cups og Community Club, men ingen salgsindtægt.
- **Forfrem:** Standardvalget for de fleste bots. Uden udstrømning blokerer det kapaciteten sent.
- **Klausul mod kontant:** Klausulen er bedst med høj Youth Development og dårligst, når kassen er knap (35 % mindre nu). Ingen strengt dominant.

**Tal før valget (UI-krav, eksempel fra en kørsel):**
- Talentfabrikkens første Academy-tilbud kom efter 105 min: **$117** (divisionsfaktor 0,25).
- Ved 1.000 t er reference-raten ca. $7,7–11,6k/min, så et Academy-tilbud i Division 1 er ca. $62–93k mod en indtjening på 40–52 mio/t.

Kortet viser fx:

```
"Oakfield City offers $117 · expires Matchday 9
 Keep: Academy A title chance 41 % → 38 % without him
 Sell-on: $76 now + 47 % chance of ~$94 in 2 seasons
 Capacity: frees 1 of 190 places"
```

(Titelchancen i eksemplet er illustrativ og ikke beregnet i modellen. Den rigtige L1-kampmotor kan beregne den.)

### 3.3 Eksport og identitet
- Talentfabrikken solgte **991/982/984/1.987** (C/Y/T/A) over 1.000 t.
- Talent Factory-perken (+1 Academy-tilbud) gav den 2 tilbud pr. sæson i Academy.
- Eksport er Talentfabrikkens unikke førerakse i alle seeds og ved 1.000 t. Den har nu en sen-gevinst, som den manglede i 03 (E10), og gevinsten er **identitet + rekorder + lidt likviditet**, ikke en indtægtsmotor.

### 3.4 Risiko: walkovers i modellen
- Med udstrømning stiger walkovers i modellen (fx Balanceret 23.012 over 1.000 t mod 2.651 i 03).
- Årsag: Når Academy tømmes for overskud, opstår og forsvinder B/C/D-hold i alle afdelinger, og 03-modellen tilmelder nye hold straks.
- I L1 er det løst af G7 (registrering kun ved sæsonstart med fuldt format). **Udstrømningen må ikke indføres uden G7.** Tallet skal genmåles på L1-koden.

---

## 4. Tillæg A: vægtning pr. ekstra hold (i stedet for A 100 % / B 25 % / C+ 0 %)

**Muligheder** (samme for omdømmets ungdoms-standing, titel-legacy og afdelingsmagnet):

| Variant | Vægte A, B, C, D … | Afdelingsloft |
|---|---|---|
| 03 (`wA25`) | 1, 0,25, 0, 0 … | 1 × A-maks. |
| **Geometrisk (`wGeo`, anbefalet)** | 1, 0,5, 0,25, 0,125 … (sum → 2) | 1,5 × A-maks. |
| 1/√n (`wSqrt`) | 1, 0,71, 0,58, 0,5 … (divergerer) | 1,5 × A-maks. |
| 1/√n uden loft | som ovenfor | intet |
| Alle hold fuldt (`wAll`) | 1, 1, 1 … | intet |

**Farm-exploit (holdfarm: 14 Children-hold, aldrig oprykning, 100 t, seed 0):**

| Variant | Omdømme | Children-magnet | Salgsandel af farmens brutto | Indtj./t | Identitet |
|---|---:|---:|---:|---:|---|
| base (03) | 109 | – | 0 % | 7.344 | – |
| wA25 | 107 | 71 | 3,57 % | 7.480 | – |
| **wGeo** | **150** | 100 | 3,79 % | 7.480 | – |
| wSqrt | 247 | 100 | 3,79 % | 7.481 | – |
| wSqrt uden loft | 280 | 100 | 3,79 % | 7.481 | – |
| wAll | **3.201** | 100 | 3,80 % | 7.481 | – |
| **r1b (geo + alt)** | **154** | 100 | 3,12 % | 7.480 | Emerging Club |

Til sammenligning har de seks rigtige strategier 779–979 i omdømme ved 100 t (r1b).

**Konklusion:**
- Geometrisk vægtning giver **alle hold sportslig betydning**: B tæller 50 %, C 25 %, D 12,5 %. Farmen bliver på **ca. 15–20 % af en rigtig klubs omdømme**.
- 1/√n lækker via titel-legacy (mange B/C/D-titler, der aldrig når 0), selv med loft på placering. **Loftet skal også gælde legacy pr. afdeling.**
- "Alle hold fuldt" er en åben omdømmefarm (3.201 > 3 × maks.).
- Salget er ikke farmens motor: 3–4 % af en meget lille indtjening (ca. 270 $/t).
- Det følger tillæg D: **belønningen begrænses, ikke deltagelsen**. Ingen af værnene kræver et loft på antal hold.

---

## 5. Tillæg B og Q4: flerdimensionelt omdømme

### 5.1 Dimensioner (hver 0–100), alle afledt af eksisterende state + `ls`

| Dimension | Formel (implementeret i `computeDims`) | Loft/henfald | Driver effekter (anbefalet) |
|---|---|---|---|
| **Youth Development (YD)** | 0,5 × gns. afdelingsmagnet + 25 × min(1, homegrown-debuter sidste 5 sæsoner / 8) + 25 × min(1, solgte sidste 5 sæsoner / 8) | Rullende 5 sæsoner | Sell-on-chance. Magneterne driver invitationer, rekrutkvalitet og cup-adgang |
| **Sporting Success (SS)** | 60 × (20 − senior-div)/19 + min(40, senior-titel-legacy). 10 pr. titel, ×0,5ⁿ gentaget i samme division, −10 %/sæson | 100 | Adgang til National Cup (SS ≥ 40) og Continental (SS ≥ 70 + Div 1). Bestyrelsesmål (ikke simuleret) |
| **Facilities (FA)** | 40 × min(1, tribuneniveauer/40) + 30 × min(1, (bane+klubhus+omklædning)/45) + 30 × andel ejede kontorer | – | **Ingen mekanisk effekt** (kan købes for penge → P2W-risiko). Kun identitet og visning |
| **Financial Stability (FS)** | 40 × [passiv netto > 0] + 30 × min(1, kasse/(60 × udgifter/min)) + 30 × min(1, gældsfri sæsoner/10) | – | **Ingen mekanisk effekt.** Visning ("Board confidence"). Mætter på 100 for alle sent |
| **Fan Engagement (FE)** | 70 × fans/fanloft + 30 × min(1, VIP/10) | – | Rekrutteringstempo +25 % × FE/100 (erstatter 03's globale omdømmeeffekt) |
| **Club History (CH)** | min(100, legacy/3). Legacy = 03's trofæ-legacy (alle titler, aftagende, −2 %/sæson) | 100 | Ingen effekt ud over identitet. Hall of Fame/visning |

**Samlet "Club Reputation"** til visning = (sum af dimensioner)/600 × 1.000 (0–5 stjerner). Den driver **ingen** effekt selv. Effekterne kommer kun fra de dimensioner, der står i tabellen.

**Målt ved 1.000 t (r1b, seed 0):**

| Strategi | YD | SS | FA | FS | FE | CH |
|---|---:|---:|---:|---:|---:|---:|
| Ungdomsfokus | 61 | 58 | 73 | 100 | 69 | 91 |
| Talentfabrik | 55 | 61 | 81 | 100 | 49 | 82 |
| Eliteakademi | 45 | 62 | 78 | 100 | 59 | 79 |
| Seniorfokus | 63 | 60 | 73 | 100 | 60 | 100 |
| Kommerciel | 69 | 61 | 100 | 100 | 87 | 99 |
| Balanceret | 89 | 61 | 100 | 100 | 93 | 100 |
| Holdfarm (100 t) | 28 | 0 | 31 | 100 | 3 | 14 |

**Fund:**
- FS og SS mætter for alle strategier sent (FS = 100, SS ≈ 60). De differentierer ikke og skal ikke bære identitet.
- YD, FE og FA differentierer. Magneterne pr. afdeling differentierer mest, og identiteterne bruger primært dem.
- **SS skal redesignes, før Sporting Giant og kontinental adgang giver mening:** National Cup-adgang var opfyldt i 989–993 af 1.000 sæsoner (for let), og Continental i kun 9–22 (for svært).

### 5.2 Q4 – Mekanikmuligheder for omdømmets sportslige betydning

| Mulighed | Tal | Penge | Anbefaling |
|---|---|---|---|
| **(a) Adgang til turneringer** | Ungdomscup pr. afdeling ved M ≥ 50 (3 runder mod Div 1-niveau ×0,92/1,0/1,08). National Cup ved SS ≥ 40, Continental ved SS ≥ 70 + Div 1 | Ingen (præmier = trofæer/legacy) | **Ja (L3).** Simuleret: cups 179–640 over 1.000 t og tydeligt strategiafhængige |
| **(b) Bedre talentindtag** | Magneter (§3.1) + FE-rekrutteringstempo | Ingen direkte. Kapacitetsbundet | **Ja (L2)** |
| (c) Bestyrelsesmål | Hver sæson sætter bestyrelsen et mål pr. afdeling ud fra magnet/SS (fx "Youth A: top 2 i Div 3"). Opfyldt → +legacy. Ikke opfyldt → −legacy | Ingen | Ja (L3). Giver omdømmet en sink, så det ikke mætter. **Ikke simuleret** |
| (d) "Opponent respect" (modstandere hæver niveauet mod store klubber) | fx +5 % modstanderstyrke ved høj SS | Indirekte (færre sejre) | **Nej.** Ændrer kampmotoren og seniorens golden tests, er en skjult straf og overlapper med seniorløftet (L2 G12) |
| (e) 03's sponsor +10 % / fanvækst +10 % | Målt 0,06–0,09 % af indtjeningen (03) | Indkomstmultiplikator | **Fjernes.** Ubetydelig værdi og forkert signal |

**Penge-tjek:** r1 (uden sponsor-/fanbonus) mod base, gennemsnit 50–100 t: Ungdomsfokus 37,21 mod 37,18 mio/t, Talentfabrik 39,71 mod 40,00, Senior 37,03 mod 35,96, Kommerciel 48,73 mod 50,94, Balanceret 45,28 mod 48,91, Elite 38,86 mod 35,20. Afvigelserne går begge veje og ligger inden for D1/D2-støjen.

---

## 6. Pay-to-win-tjek (køb)

r1b, 50 t, 1 Empire-pakke pr. aktiv time mod ingen:

| Strategi | Seed | Pakke-cash | Identitet 10 t / 50 t (ingen → køb) | A-titler 50 t (ingen / køb) | Cups 50 t | Omdømme 50 t |
|---|---:|---:|---|---|---|---|
| Talentfabrik | 0 | 41,5 mio | TF/TF → TF/TF | 29 / 24 | 7 / 7 | 811 / 796 |
| Talentfabrik | 1 | 43,0 mio | TF/TF → TF/TF | 20 / 26 | 6 / 7 | 808 / 796 |
| Balanceret | 0 | 50,9 mio | EC/AP → SG/AP | 61 / 62 | 14 / 22 | 974 / 992 |
| Balanceret | 1 | 50,0 mio | SG/AP → CP/AP | 54 / 62 | 20 / 28 | 996 / 985 |
| Kommerciel | 0 | 51,0 mio | EC/CP → SG/CP | 31 / 44 | 3 / 3 | 914 / 971 |
| Kommerciel | 1 | 44,8 mio | SG/CP → CP/CP | 40 / 37 | 8 / 11 | 979 / 971 |

**Konklusion:**
- Køb ændrer ikke slutidentiteten (6/6 ens ved 50 t). Ved 10 t afviger den foreløbige identitet i 4 af 6 par (2 adopterer tidligere, 2 har en anden foreløbig identitet).
- A-titler og cups med køb: højere i 8 af 12 sammenligninger, lavere i 2, ens i 2. Forskellene er af samme størrelse som forskellen mellem seeds (fx Talentfabrik uden køb: 29 mod 20 A-titler i seed 0 mod 1). Det er forspring, ikke garanti.
- Identiteter, magneter og omdømme kan ikke købes direkte. Facilities kan købes og driver derfor ingen effekt.

---

## 7. Økonomi: indtjening ved 5/25/100/1.000 t (seed 0, aktiv, main)

Indtjening pr. aktiv time (sidste time) · senior-division. 1.000 t "i dag" er fra 03's kørsler.

| Strategi | 5 t i dag / r1b | 25 t i dag / r1b | 100 t i dag / r1b | 1.000 t i dag / r1b | Gns. 500–1.000 t i dag / r1b |
|---|---|---|---|---|---|
| Ungdomsfokus | 7.437 D18 / 7.391 D18 | 19,0 mio D3 / 14,3 mio D3 | 29,2 mio D2 / 46,1 mio D1 | 29,2 mio D2 / 33,0 mio D2 | 35,9 / 40,8 mio |
| Talentfabrik | 6.275 D18 / 5.175 D18 | 13,3 mio D4 / 15,7 mio D3 | 40,8 mio D1 / 33,0 mio D2 | 29,2 mio D2 / 39,7 mio D1 | 37,4 / 40,4 mio |
| Eliteakademi | 3.408 D20 / 3.208 D20 | 4,7 mio D6 / 13,0 mio D4 | 40,9 mio D1 / 44,7 mio D1 | 40,9 mio D1 / 35,1 mio D1 | 36,1 / 41,4 mio |
| Seniorfokus | 4.451 D18 / 4.109 D18 | 14,4 mio D3 / 19,4 mio D3 | 40,8 mio D1 / 29,2 mio D2 | 32,1 mio D1 / 43,7 mio D1 | 37,1 / 39,4 mio |
| Kommerciel | 3.080 D20 / 2.970 D20 | 13,4 mio D4 / 8,0 mio D6 | 51,7 mio D1 / 37,5 mio D2 | 51,7 mio D1 / 55,6 mio D1 | 47,3 / 51,9 mio |
| Balanceret | 3.080 D20 / 3.080 D20 | 24,1 mio D3 / 16,6 mio D4 | 36,5 mio D2 / 37,0 mio D2 | 51,1 mio D1 / 54,8 mio D1 | 47,5 / 52,4 mio |

**Salg + sell-on som andel af brutto (r1b):** 5 t: 0–4,18 % (Talentfabrik højest) · 25 t: 0–0,24 % · 100 t: 0–0,34 % · 1.000 t: 0,01–0,56 %.

**Fortolkning:**
- Pakken skaber ingen ny pengemotor: salg ≤ 0,56 % sent, invitationer og identitet 0 kontanter.
- Gennemsnittet 500–1.000 t er **6–15 % højere med r1b i alle 6 strategier**. Det kan ikke forklares af salgene (≤ 0,56 %).
- Jeg har **ikke** dekomponeret det. Den sandsynlige forklaring er en anden fordeling af tid i Division 1 og 2 (03: ±30 % pr. time), men den systematiske retning bør kontrolleres på L1-koden med flere seeds, før L2 godkendes. Dette er rapportens vigtigste uafklarede økonomipunkt.
- Spredningen mellem strategierne sent er 1,33× (39,4–52,4 mio) mod 1,32× i dag (35,9–47,5).

---

## 8. Sådan passer det ind i L1's data og faser

**L1 (ingen ændring, intet forsinkes):** Alt, R1 skal bruge, findes allerede i L1's `ls`:

| R1-behov | Kilde i L1 (`05` §2) |
|---|---|
| A/B/C-holdets division og placering | `ls.teams[].div`, `.s` (holdplads = indeks for vægt) |
| Titler pr. hold og division (legacy, magnet) | `ls.teams[].ttl`, `ls.cab` |
| Homegrown | `Career.k === 0` (startede i Children) og `pathMask` |
| Senior-titler/division | `g.league.history` (uændret) |
| Sæsonskifte | `ls.cal.season` |

Eneste lille ønske til L1-c (valgfrit, ingen effekt): **behold sæsontællere for homegrown-debuter** i `ls.book`. Ellers kan YD's rullende vindue rekonstrueres fra `ls.car`/`ls.alu`.

**L2 (ny `ls.rev`, særskilt godkendelse og økonomikørsel på den rigtige kode):**

| Feature | Nye felter i `ls` (additive) |
|---|---|
| Geometrisk holdvægtning + afdelingsloft for omdømme | ingen (ren beregning) |
| Talent Magnet pr. afdeling + rekrutkvalitet + invitationer | `ls.mag: [titleLegacy×4]` (4 tal) · invitationer markeres ved `Career.k = dept` |
| Academy-udstrømning (E6) – kun sammen med G7 | `ls.out: number` (tæller) |
| Salgstilbud + sell-on | `ls.off: [dept, playerId, value, expiresMd][]` (≤ 4) · `ls.so: [season, p, value, ref][]` (ring, ≤ 40) · `ls.exp: number[]` (5 sæsoner) |
| 6 dimensioner (visning) + emergent identitet (visning, **uden perks**) | `ls.id: [identity, cand, streak, switches]` + `ls.dimHist` (valgfri, 5 sæsoner) |
| Fjern 03's sponsor-/fanbonus fra omdømmet | – (det kom aldrig i L1) |

**L3:** ungdomscups og National/Continental Cup med adgangskrav, identitets-perks, bestyrelsesmål, "Trial days", redesign af Sporting Success og "Talent Network"-loftet (§2.5).

**Reklamer:** Uændret. Cups og tilbud er ikke `kind: 'match'`-events, og der er ingen nye interstitials. Tilbudskortet tæller som "banner synligt".
**Saves/køb:** Kun additive felter. Ingen køb eller kontorer påvirkes. Pakker sælger aldrig magnet, identitet eller omdømme.

---

## 9. Risici

| Risiko | Afbødning |
|---|---|
| Balanceret næsten dominant sent (7/9 akser) | "Talent Network"-loft (summen af magneter), eksklusive perks, evt. B9/L2-rebalancering. **Kræver ny simulering** |
| Sporting Success mætter, så Sporting Giant næsten aldrig opstår | Redesign: titelrate de seneste 10 sæsoner uden permanent aftagning. Afvent L2's seniorløft |
| Walkovers stiger med udstrømning i modellen | Indfør kun sammen med G7 (registrering ved sæsonstart med fuldt format). Genmål på L1-kode |
| +6–15 % indtjening 500–1.000 t (r1b mod i dag), ikke dekomponeret | Genkør med flere seeds og D1-tid som output, før L2-godkendelse |
| Identitetstærskler kalibreret på seed 0 | Kørt uændret på seeds 1–2 med samme mønster. Bør genkalibreres på L1-koden |
| Bots ≠ mennesker (fx Seniorfokus' ungdom er "god nok" sent) | Tal er følsomhedsindikatorer. TestFlight-telemetri for identitetsfordeling |
| Salg tidligt (≤ 4,2 % af brutto ved 5 t) kan forvirre nye spillere | Tilbud først fra sæson 2, eller kun når afdelingen har ≥ formatet af spillere (valgfrit) |

---

## 10. Kørsler (alle fra repo-roden `/home/user/fci-league`)

```bash
# 1. pas (alle varianter, farm, køb) – 24 min 51 s CPU, 19 min 57 s væg (4 kerner)
bash CLAUDE_REVIEW/league-system/simulations/research-run-all.sh
# 2. pas efter identitets-hysterese v3 (kun identitetsafhængige kørsler + tabeller) – 19 min 49 s CPU, 5 min 31 s væg
bash CLAUDE_REVIEW/league-system/simulations/research-rerun-identity.sh
# enkeltkørsel
node /var/tmp/fci-research/run.cjs <youth|talent|elite|senior|commercial|balanced|farm> <base|r1|r1b|r1bnoperk|wA25|wGeo|wSqrt|wSqrtNoCap|wAll|r1x3|r1all|r1nosale|r1bnoflow> <seed> <timer> [none|start|hourly]
```

- **I alt ca. 53 min CPU.** Det er over rammen på ~40 min, fordi ejerens tillæg (A–C) krævede et ekstra pas med identitetsreglen. Forud for de to pas kom ca. 8 min sonderende kørsler (100 t, varianter som senere blev rettet). Resultaterne af de sonderende kørsler er overskrevet og bruges ikke i rapporten.
- Kørt: 6 × 1.000 t (r1b) · 6 × 3 × 100 t (r1b) · 6 × 2 × 100 t (base, r1) · 6 × 100 t (r1bnoperk) · 8 × 100 t holdfarm · 12 × 50 t køb.
- Kontrol: `base` reproducerer 03 byte-identisk.
- **Ikke kørt:** sporadisk profil, rebalanceringsvariant, `r1x3`/`r1all`/`r1nosale`/`r1bnoflow` (defineret, men ikke kørt), repoets `*.check.ts` (ingen app-kode er ændret), noget på enhed.

---

## 11. Beslutninger til ejeren

| # | Beslutning | Anbefaling | Alternativer | Fase |
|---|---|---|---|---|
| **R1-1** | Talenttiltrækning | **Talent Magnet pr. afdeling** → rekrutkvalitet (≤ 30 % niveau 2) + 1 Scouting invitation pr. afdeling pr. sæson ved M ≥ 60 (kun ledig kapacitet) | 03's globale omdømmeeffekt. "Trial days" (vælg 1 af 3) | L2 (Trial days L3) |
| **R1-2** | Academy-tilstopning (E6) | **Udstrømning:** "Ready"-Academy-spillere ud over 22 forlader klubben gratis ved sæsonslut, når Senior er fuld. **Kun sammen med G7** | Udlejning. Lad være (så virker R1-1 og divergensen ikke) | L2 |
| **R1-3** | Salgstilbud på "Ready"-spillere | **1 pr. afdeling pr. sæson, 3 kampdage, værdi = ref-rate × 2/4/6/8 min × divisionsfaktor 0,25–1,0** | Fast pris efter træningsomkostning ($7/$21/$54/$114 kumuleret). Intet salg | L2 |
| **R1-4** | Sell-on-klausul | **Ja, som valg i samme dialog: 65 % nu + p = 35–65 % chance for 80 % efter 2 sæsoner** | Kun kontant salg | L2 |
| **R1-5** | Homegrown | **+2 legacy pr. homegrown seniordebut (maks. 3 pr. sæson), "Homegrown"-rekorder** | Fan- eller pengebonus (frarådes) | L2 (rekorder L1-c) |
| **R1-6** | Stjernekrav om ny kontrakt | **Ikke nu** (seniorløn mætter, så "betal" bliver dominant) | Indfør efter rebalancering | – |
| **R1-7** | Omdømmets effekter | **Ingen indkomstmultiplikatorer. 03's sponsor +10 %/fan +10 % udgår.** Effekter = talentindtag, turneringsadgang, bestyrelsesmål | Behold 03's effekter (målt ubetydelige, men principielt forkerte) | L2/L3 |
| **R1-8 (A)** | Vægtning pr. ekstra hold | **Geometrisk 1 / 0,5 / 0,25 / … med afdelingsloft 1,5 × A-maks. på både placering og titel-legacy.** Alle hold tæller. Ingen grænse på deltagelse | 1/√n (farm ×1,6 af geo). Alle fuldt (farm 3.201) | L2 (visning kan komme i L1-c) |
| **R1-9 (B)** | Flerdimensionelt omdømme | **Seks dimensioner: YD, SS, FA, FS, FE, CH (0–100). Samlet stjernetal kun til visning. Kun YD (via magneter), FE og SS driver effekter. FA og FS driver intet** (P2W/mætning) | Ét samlet tal (03). Færre dimensioner (YD, SS, FE) | L2 (visning), L3 (SS-redesign) |
| **R1-10 (C)** | Emergent identitet | **Afledt af profilen med hysterese (ind ≥ 65, ud < 55, 3 sæsoner). Identiteter: Talent Factory, Academy Powerhouse, Community Club, Commercial Powerhouse, Sporting Giant (fallback), Emerging Club** | Valgt filosofi (strider mod ejerens krav). Ingen identitet | L2 visning, L3 perks |
| **R1-11 (C)** | Identitets-perks | **Små, eksklusive og ikke-monetære (talent/adgang), som i §2.6.** Indføres først i L3 efter telemetri | Ingen perks (kun titel/kosmetik). Større perks (kræver ny simulering) | L3 |
| **R1-12** | Balanceret-dominans | **Simulér "Talent Network"-loft (sum af afdelingsmagneter ≤ 250 af 400)** før L2-godkendelse | Accepter (som i 03). B9 "Overage" | Næste simulering |
| **R1-13** | Sporting Success / Sporting Giant | **Redesign: titelrate de seneste 10 sæsoner, ingen permanent aftagning. Kalibrér National Cup ≥ 50 / Continental ≥ 80 på L1-kode** | Behold (Sporting Giant forbliver sjælden) | L3 |
| **R1-14 (D)** | Grænse på antal ligahold (G5) | **Begræns belønning, ikke deltagelse**: R1-8 gør et loft på hold unødvendigt af hensyn til omdømme/farm. Et UI-/performancebaseret loft vurderes særskilt | Behold G5 = 3 permanent | Afhænger af skalerings-specialisten |
| **R1-15** | Ungdomscups og adgang | **Cup pr. afdeling ved magnet ≥ 50, præmie = trofæ + legacy, ingen penge** | Adgang via samlet omdømme | L3 |
