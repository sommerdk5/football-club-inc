# Plan 02 – Klubrejsen i fem æraer og et Division 1, der kan vindes

**Rolle:** Progression & systems designer · **Gren:** `claude/next-gen-design` · **Dato:** 2026-12-04
**Grundlag:** `00-SAMLET-RAPPORT.md`, specialistrapport 01 (inkl. `simulations/gd-arc-flattening.ts`), 02 (`ng-econ-lib.ts`, `summary.md`), 03, 05 og 06, samt plan 01 (`plan/01-historie-funktioner.md`: Klubbog, Legendernes mur, Sæsonmål), som jeg henviser til og ikke gentager.
**Kodebasis:** RC 1.2.0, læst read-only i `/home/user/fci-rc120/artifacts/club-empire/` (`game/` er identisk med `d33e6e6` og med worktreen). Alle kodehenvisninger er relative til `artifacts/club-empire/`.
**Status:** Kun design og simulering. Ingen spilkode, økonomi, køb, reklamer eller saves er ændret. Ingen builds, ingen commits. Offline-kampafviklingen er uændret i alle varianter.

**Mærkning:** **[G]** = Gennemført (simuleret eller kodelæst, med kilde) · **[A]** = Antagelse · **[R]** = Anbefaling.

> *"Spilleren skal ikke bare opbygge en fodboldklub. Spilleren skal skabe sin egen fodboldhistorie."*
> *Nemt at spille. Svært at optimere. Kompleksitet bagved. Simplicitet foran. Man skal bygge en klub, der har råd til at vinde ligaen. Betaling skal give et forspring – ikke garantere succes.*
> Fravalg: ingen lootboxes, ingen abonnementer, ingen prestige-reset, ingen serverranglister nu, ingen øget reklamefrekvens. Kampe spilles kun, mens appen er åben.

---

## 0. Resumé

1. **Hvorfor Division 1 ikke kan vindes i dag [G].** Division 1-modstanderne er en stige på `divisionBase · 1,25^19 · growth`, og `growth` når loftet `opponentGrowthCap 1,6` længe før Division 1 (`engine.ts:131`, `:613`). Feltet er derfor 133 × (0,70–1,30), altså op til ~173. En gratis, aktiv klub (managerPlus-autopilot) ligger på styrke **112–113** i Division 1 (median over 8 seeds). Med den styrke er titelchancen **2–3 % pr. sæson** (`out/plan-div1-curve.txt`). `opponentMatch 0,6` er **uden betydning i Division 1** (0,6 × 113 = 68 < 133). Den styrer kun tempoet i de lavere divisioner.
2. **Den skjulte flaskehals er Division 2 [G].** Kun nr. 1 rykker op. Division 2's felt er 106,6 × (0,70–1,30), så en klub på 112 sidder fast i Division 2 i op til 40 sæsoner (seed 1: sæson 44–80). I baseline er klubben kun i Division 1 **47 %** af sæsonerne efter første oprykning.
3. **Anbefaling [R]: V2 "Navngivne rivaler med livscyklus + titelvinduer + oprykningsplayoff".** Målt mod baseline over 8 seeds × 250 aktive timer (free-profil):
   - titler pr. Div 1-sæson **2,4 % → 11,1 %** (titelvindue 14,6 %, storhedstid 7,7 %);
   - første titel efter **6,5** Div 1-sæsoner (14,5 t) mod **40** (79,5 t);
   - Div 1-andel efter første oprykning **47 % → 63 %**, nedrykninger pr. Div 1-sæson **12,0 % → 12,9 %** (uændret niveau);
   - historiebegivenheder pr. aktiv time i time 40–150 **0,17 → 2,2** (ca. 1,2 uden rivalernes op/ned), længste periode uden historie **17 t → 3 t**.
   - Ifølge kurven giver V2 en *veldrevet* klub (styrke 120–125) **15–19 %** titelchance. Det rammer 01's mål på 15–25 %.
4. **Betaling er et forspring, ikke en garanti [G].** I V2 giver en dolphin (1.975 kr. over horisonten) **+0,8 pp** titelchance, og en whale (44.750 kr.) **+2,5 pp** (11,1 % → 13,5 %). Betalendes seed-spænd (8,5–20,9 %) overlapper de gratis (7,1–15,3 %). Alle 8 gratis seeds vinder mindst én titel.
5. **V1 (kun config: `opponentGrowthCap` 1,6 → 1,35)** giver flere titler (10,6 %) og høj Div 1-andel (90 %), men **ingen historie** (0,41 begivenheder/t, 10,5 t uden historie). Den gør også hele stigen lettere, så Division 1 nås ~6 timer tidligere, og plateauet kommer tidligere. Desuden kræver den en balance-migrering af `g.config` i alle saves. Fravalgt som hovedløsning.
6. **V3 (hård indstilling af V2)** viser, at knappen kan skrues forkert: 6 % titler, kun 40 % Div 1-andel og 29 % nedrykninger. V2-parametrene er det anbefalede startpunkt. V3 er en advarsel.
7. **Klubrejsen** i fem æraer (lokal klub → talentklub → professionel klub → national storklub → internationalt fodboldimperium) bygges som **kapitler uden reset**, med indgangskriterier, der kun kan *optjenes*. I V2 nås "Internationalt imperium" efter median **60,5** aktive timer (41–82) mod **180,5** (118 → ikke nået) i dag.
8. **Roadmap [R]:** Div 1-arbejdet trækkes frem til **1.3 "M5a"**, lige efter det tekniske fundament (M3). Pokalen flyttes til 1.3.x. Kontinentalcuppen bliver i 1.4, men "kontinental kvalifikation" vises som mål allerede i 1.3.

---

## 1. Klubrejsen som æraer

### 1.1 Princip [R]

- **En æra er en titel og et kapitel, ikke en nulstilling.** Intet nulstilles. Æraen er afledt af klubbens tilstand og skrives ind i Klubbogen (plan 01 §3) som et kapitelskift.
- **Kriterierne kan kun optjenes.** Hver æra kræver mindst ét *sportsligt* krav (division, titel eller placering). Fans og kapacitet indgår, men de kan ikke alene købes til at skifte æra. Club Cash kan købe tribuner, men ikke en titel eller tre topplaceringer.
- **Æraer går ikke tilbage.** En nedrykning fjerner ikke titlen "National storklub". Den bliver i stedet et kapitel ("Krisen i sæson 61"). Det beskytter mod tab af identitet og mod ping-pong.
- **Foran er det enkelt, bagved er der dybde.** Foran ser spilleren én titel, ét kapitelkort og 1–3 tydelige mål. Bagved ligger kriterier, rivaler og rekorder.

### 1.2 Æraerne

Tider: median over seeds (spænd i parentes) fra `out/plan-div1-report.txt` T4 [G]. "Aktiv" = gratis managerPlus-autopilot (nedre grænse for tid, 01 §6). "Casual" = 4 × 15 min/dag med offline-afregning, hvor 1 aktiv time svarer til 1 dag. Omregning til andre mønstre [A]: 3 × 10 min/dag ≈ 0,5 t/dag, 2 × 30 min ≈ 1 t/dag, 1 × 90 min ≈ 1,5 t/dag. Kampe spilles ikke offline, så tempoet styres af aktiv tid.

| Æra | Indgangskriterier (kun optjent) | Baseline aktiv | **V2 aktiv** | V2 casual (dage) | Omregnet 0,5 / 1 / 1,5 t pr. dag (V2) |
|---|---|---|---|---|---|
| **1 Lokal klub** | Start (Children-afdeling, græsplæne) | 0 | 0 | 0 | – |
| **2 Talentklub** | Alle 5 afdelinger åbne **og** første seniorsæson afsluttet | 4,0 (4–8) | 4,0 (4–8) | 2 (2–3) | 8 / 4 / 3 dage |
| **3 Professionel klub** | Bedste division ≤ 10 **og** stadion ≥ 1.000 pladser **og** ≥ 1.000 fans **og** ≥ 25 ungdomstrofæer | 15,5 (14–19) | 15,5 (14–19) | 15 (13–16) | 31 / 16 / 10 dage |
| **4 National storklub** | Division 1 nået **og** ≥ 25.000 fans **og** ≥ 3 sæsoner spillet i Division 1 | 44,5 (33–65) | 48,5 (33–52) | 42,5 (36–69) | 97 / 49 / 32 dage |
| **5 Internationalt fodboldimperium** | ≥ 1 Division 1-mesterskab **og** ≥ 3 top-2-placeringer i Division 1 (= 3 kontinentale kvalifikationer) **og** ≥ 50.000 fans | **180,5** (118 → ikke nået; 7/8 seeds) | **60,5** (41–82; 8/8) | 90,5 (40–98; 4/4) | 121 / 61 / 40 dage |

**[G]** Æra 1–3 er ens i alle varianter, fordi forslagene kun ændrer Division 1 (V2) eller loftet (V1). **[A]** Den hurtige whale-profil når æra 2 og 3 ca. 1 time tidligere (3,0 / 14,0 t). Det er et forspring, ikke et spring.

### 1.3 Æraernes indhold

**Æra 1 – Lokal klub ("Græsplænen")**
- **Foran (enkelt):** Træn, rekruttér, åbn næste afdeling. Ét mål ad gangen i dokken (04 F1/F4).
- **Bagved (dybde):** Kontingent mod løn og kapacitetsflaskehalse. L1-ungdomsligaen starter og giver de første trofæer.
- **Spillerens mål:** "Få 11 spillere", "Åbn Youth", første ungdomssejr.
- **Følelsesmæssige øjeblikke:** Klubben grundlægges (delbart "grundlagt"-kort, 01 §4). Første spiller med navn. Første ungdomssejr (`ls.youth-win`).
- **Visuelt (05):** Klubhuskvarteret og græsbanen. Crest males på porten (V2-identitet). Fan-trin 0.

**Æra 2 – Talentklub ("Akademiet")**
- **Foran:** Seniorholdet findes. Ligaen starter. "Opvarmning"-træningskampe udfylder ventetiden (00 #13).
- **Bagved:** 5 afdelinger, forfremmelsestrappen, kapløbet mellem ungdomstrofæer og senioroprykninger. Første Sæsonmål-kort (plan 01 §5).
- **Spillerens mål:** Første oprykning, første ungdomstitel, et komplet senior-XI.
- **Øjeblikke:** Første seniorkamp. "Første hjemmeavlede senior" (karrieredata findes i `ls.car`).
- **Visuelt:** Campus- og akademidistriktet vokser. Trofæskabet i klubhusets facade viser det første guldglimt (05 F1). Fan-trin 1: halstørklæder på figurerne.

**Æra 3 – Professionel klub ("Stadionet")**
- **Foran:** Stadion, kampdagsøkonomi og lager. Kapitler for hver 3. division (03 F2).
- **Bagved:** Tribune- og service-balance, kontorer, sponsorbonus og stigende løn. Første pensioneringer af seniorer (~1,4 pr. aktiv time i senspillet [G, T5]). De største bliver kandidater til Legendernes mur (plan 01 §4).
- **Spillerens mål:** Division 10 → 5, udsolgt stadion, første topscorer-rekord.
- **Øjeblikke:** Første udsolgte kampdag. Første afsked med en klubikon (03 F3).
- **Visuelt:** Stadionkernen og fan street. Historievæggen får sine første plader (05 F1). Fan-trin 2–3: supporters' pub og permanente bannere.

**Æra 4 – National storklub ("Toppen")**
- **Foran:** Division 1 med **6 faste, navngivne rivaler og én ærkerival** (§2.3). Tabellen er en kendt verden, ikke tilfældige navne hver sæson.
- **Bagved:** Rivalernes livscyklus (opbygning, storhedstid, forfald, nedrykning, comeback), titelvinduer, oprykningsplayoff og truppens aldersstruktur (pensioneringer rammer styrken: S svinger 100–127 [G]).
- **Spillerens mål:** "Hold dig i Division 1", "Slut i top 2 (kontinental kvalifikation)", "Slå ærkerivalen i begge derbyer", "Vind ligaen, mens vinduet er åbent".
- **Øjeblikke:** Første sæson i Division 1. Første derby. "Kingsbridge Albion går ind i en storhedstid". Playoff-finalen om oprykning. **Første mesterskab** (median 6,5 Div 1-sæsoner, 14,5 t efter ankomst i V2 [G]).
- **Visuelt:** Stjerne over crest ved første titel (05 F1). Derby-kampdagsstemning (05 F2). Fan-trin 4: tifo ved derby og finale. Museet åbner ved ≥ 6 trofæer.

**Æra 5 – Internationalt fodboldimperium ("Arven")**
- **Foran:** Titelforsvar, dynasti-milepæle og kontinental kvalifikation som mål (1.3). Selve kontinentalcuppen kommer i 1.4 (00 #18).
- **Bagved:** Udfordreren rejser sig efter en titel (50 % chance i V2), så titelforsvaret er sværere end den første titel. Rekorder pr. æra og Division 1-rekorder (§3.2). Æra-mål på 5-sæsonershorisont (01 F6).
- **Spillerens mål:** "Forsvar titlen", "3 titler på 5 sæsoner", "Double", "100. sæson", "11 hjemmeavlede i XI".
- **Øjeblikke:** Første titelforsvar. "Dynasti" (3 i træk, opnået i alle varianter undtagen baseline [G, T1 max streak 3]). Hall of Fame-optagelser. Klubbens jubilæer.
- **Visuelt:** Legacy-distrikt (01 F6/05): statue af topscoreren, museum i tier 3–4, lysanlæg. "International aften" i skumring (05 F2) kommer i 1.4. Fan-trin 5: vægmaleri.

### 1.4 Hvad "ikke miste formålet på toppen" betyder i tal [G/A]

- **I dag [G]:** Efter Division 1 er det næste synlige mål ingenting. 03 målte 59–60 dage uden næste milepæl.
- **Med æraerne og V2 [G for tider, A for oplevelse]:** Mellem æra 4 (48,5 t) og æra 5 (60,5 t) ligger ca. 12 aktive timer med konkrete, synlige mål. Efter æra 5 tager titelforsvar, dynasti, æra-mål og rekorder over (§3). I 1.4 kommer kontinentalcuppen som en ny stige.

---

## 2. Et Division 1, der kan vindes, flyttet frem i planen

### 2.1 Diagnose [G]

| Fund | Evidens |
|---|---|
| Division 1-feltet er 133 × (0,70–1,30) × (0,92–1,08) | `engine.ts:131` (`divisionStrength`), `:169–184` (`makeOpponents`), `config.ts:56–61`; `growth` → 1,6 efter ~10 gode sæsoner (`engine.ts:613`) |
| Klubbens styrke i Division 1 er 112–113 (median, alle profiler) | `plan-div1-report.txt` T1, kolonne "S in Div1" |
| Titelchance ved S = 115 / 120 / 140 | 2,4 % / 3,4 % / 10,7 % (`plan-div1-curve.txt`, B0) |
| `opponentMatch` virker ikke i Division 1 | `seasonStrength = max(divisionStrength, S · 0,6)`: 0,6 × 113 = 68 ≪ 133 |
| Division 2 er en fælde | Kun nr. 1 rykker op (`engine.ts:607`), feltet er op til 1,3 × 106,6 = 139. Baseline: Div 1-andel efter første oprykning er 46,7 % |
| Styrken svinger med pensioneringer | S svinger 100–127 i senspillet (probe seed 1). Autopiloten genopbygger, men truppen ældes i bølger |

**Konklusion:** "Vindbart Division 1" kræver to ting: (a) et felt, hvor *toppen* ikke altid er urørlig, og (b) en vej tilbage fra Division 2, der ikke tager 40 sæsoner. Ren tuning af `opponentGrowthCap` løser (a) og en del af (b), men skaber ingen historie.

### 2.2 Simulerede varianter

Alle varianter lægges som overlay uden for motoren (`plan-div1-lib.ts`). Motorens kampformel, præmier, økonomi, offline-afregning (`reconcile`) og `g.rng` er urørte. Rivalpuljen bruger sin egen mulberry-strøm. 0 overlay-applikationer blev sprunget over [G].

| Variant | Mekanik | Hvad ændres i et rigtigt build |
|---|---|---|
| **B0** Baseline | RC 1.2.0 | – |
| **V1** Loft-tuning | `opponentGrowthCap` 1,6 → 1,35 (global config) | `DEFAULT_CONFIG`, ny `BALANCE_REVISION 2`-migrering af `g.config` og `league.growth` i saves |
| **V2** Rivaler + titelvinduer + playoff | Se §2.3 | Ny save-sektion `league.rv` (≈ 0,3 KB), afledt RNG, playoff-regel |
| **V3** V2 hård | Rivalernes statur +0,06, højere storhedstid, kortere kølevindue, udfordrer 70 % | Samme som V2, andre parametre |

Matrix [G]: 4 varianter × {free, dolphin, whale} × 8 seeds + casual × 4 seeds = **112 kørsler à 250 aktive timer** med RC-motoren (`economy-lib.ts`). Hertil kommer en hurtig kurvemodel med 4.000 sæsoner pr. punkt.

### 2.3 V2 i detaljer [R]

**Foran (det spilleren ser):**
- Division 1 består af **6 faste klubber med navn, farver og historie** (fiktive navne i motorens egen stil, fx *Kingsbridge Albion* = ærkerival, *Harbor Rovers*, *Redcliff City*). Der er ingen rigtige klubber eller varemærker.
- Et lille **rivalkort** pr. klub viser én linje: "I storhedstid (sæson 2 af ~4)", "Under opbygning" eller "I forfald".
- Et **titelvindue** vises tydeligt: "Ingen storklub dominerer i år – vinduet er åbent".
- **Derby** mod ærkerivalen 2 gange pr. sæson med eget resultatbanner. Ingen ekstra kampe og ingen ekstra reklamer.
- **Oprykningsplayoff:** Nr. 2 i Division 2 møder nr. 6 i Division 1 i én kamp (kampdag 13, samme 5 minutter som en ligakamp). Spillerens egen nr. 6 i Division 1 skal forsvare pladsen mod Division 2's nr. 2. *Afklaring til ejer:* Det er én ekstra kampdag pr. sæson for de to involverede hold. Den skal ligge i samme kampdagsflow uden ekstra interstitial, så annoncefrekvensen ikke stiger.

**Bagved (dybden):**
- **Puljen** består af 7 klubber, og 6 spiller i Division 1. Klubben uden for "rykker ned" og kommer igen. Hver klub har en *statur* (V2: 0,96/0,92/0,86/0,80/0,74/0,69/0,65 × Division 1-stigen), som dens form vender tilbage mod (mean reversion 0,35, sd 0,035 pr. sæson).
- **Storhedstid:** Højst én klub ad gangen får styrke 1,12–1,22 × stigen i 3–5 sæsoner. Bagefter følger 2 sæsoners forfald og et **kølevindue på 2–5 sæsoner** uden ny storhedstid. Det er det garanterede titelvindue. Vinduet var åbent i 49 % af Division 1-sæsonerne [G, T2].
- **Udfordreren:** Efter spillerens titel starter den bedste rival en storhedstid med 50 % chance. Titelforsvar er derfor sværere end den første titel, og dynastier er sjældne (max 3 i træk [G]).
- **Determinisme:** Puljen udvikles med `identityHash(identitySeed, 'rv', sæson)`. Gemt tilstand er 7 × [q, fase, resterende, i Div 1, titler] + kølevindue. Ingen `g.rng`-forbrug.
- **Økonomien er uændret:** samme præmie- og kampdagsformler. Derbyets "dobbelt efterspørgsel" (01 F7) er **ikke** simuleret og foreslås udskudt til 1.4's ME-økonomi.

**Hvorfor det er "svært at optimere" [A]:** Titlen vindes ved at have den rigtige styrke *på det rigtige tidspunkt*. Spilleren skal time truppens aldring og satse i et åbent vindue. Det er en planlægningsbeslutning, ikke et tryk.

### 2.4 Resultater [G]

Kilde: `out/plan-div1-report.txt` T1–T3 (8 seeds, 250 aktive timer, poolet over seeds).

| Gratis profil | B0 | V1 | **V2** | V3 |
|---|---|---|---|---|
| Division 1 nået (t, median) | 37,5 | **31,6** | 36,6 | 37,5 |
| Sæsoner i Division 1 (sum, 8 seeds) | 785 | 1.572 | 1.058 | 674 |
| **Titler pr. Div 1-sæson** | 2,4 % | 10,6 % | **11,1 %** | 6,1 % |
| Top-2 pr. Div 1-sæson (kontinental kvalifikation) | 9,6 % | 26,0 % | **28,2 %** | 15,7 % |
| **Nedrykning pr. Div 1-sæson** (inkl. tabt playoff) | 12,0 % | 4,1 % | **12,9 %** | 28,6 % |
| Gennemsnitsplacering | 4,74 | 3,66 | 3,74 | 4,66 |
| **Div 1-andel efter første oprykning** | 46,7 % | 90,3 % | **62,8 %** | 40,1 % |
| Seeds med mindst én titel | 7/8 | 8/8 | 8/8 | 8/8 |
| **Første titel: Div 1-sæsoner (median)** | 40,0 | 9,5 | **6,5** | 12,0 |
| Første titel: timer efter Div 1 (median) | 79,5 | 11,5 | **14,5** | 40,0 |
| Længste titelstime | 1 | 3 | 3 | 3 |
| Casual: titler pr. Div 1-sæson | 3,9 % | 9,3 % | 13,0 % | 6,3 % |

**Titelvinduer [G, T2]:** I V2 er titelchancen 14,6 % i åbne vinduer og 7,7 % under en rivals storhedstid (casual: 16,9 % mod 9,6 %). Vinduerne betyder altså noget. Playoff-oprykninger: 54 af 101 forsøg vundet.

**Kurven [G, `plan-div1-curve.txt`]** viser, at V2 belønner en bedre klub:

| Styrke S | B0 titel | V1 titel | **V2 titel / nedrykn. (sidst)** | V3 titel |
|---|---|---|---|---|
| 110 | 1,6 % | 6,8 % | 8,0 % / 9,9 % | 3,9 % |
| 115 | 2,4 % | 9,7 % | 12,0 % / 7,1 % | 6,0 % |
| **120** | 3,4 % | 13,1 % | **15,0 % / 5,2 %** | 8,5 % |
| **125** | 4,5 % | 16,4 % | **18,8 % / 3,8 %** | 10,5 % |
| 140 | 10,7 % | 29,0 % | 32,2 % / 1,1 % | 21,7 % |

**[A]** Autopiloten køber aldrig VIP og ekstra kapacitet. 02 målte en *expert* til styrke 119–127 med mere indtægt. Et menneske, der time'r sin trup, forventes derfor at ligge i 15–19 %-båndet. Det er 01's mål for "en veldrevet klub" (15–25 %).

### 2.5 Betaling: forspring, ikke garanti [G]

Kilde: T3. Dolphin = 1 Elite (79 kr.) pr. 10 aktive timer = 1.975 kr. over 250 t. Whale = 1 Empire (179 kr.) pr. aktiv time = 44.750 kr. Pakker prissættes som i dag efter *passiv* netto (`cashShopReferenceRate`).

| Variant | Profil | Købt cash / tjent | Titel/sæson gratis → betalt | **Gap (pp)** | Betalt seed-spænd (gratis) | Første titel efter Div 1 (t) gratis → betalt |
|---|---|---|---|---|---|---|
| B0 | dolphin | 0,3 % | 2,4 → 2,9 % | +0,5 | 0,8–5,1 % (0–4,5 %) | 79,5 → 40,0 |
| B0 | whale | 7,4 % | 2,4 → 4,2 % | +1,8 | 0–5,6 % | 79,5 → 30,0 |
| V1 | whale | 7,4 % | 10,6 → 12,3 % | +1,7 | 10,1–14,8 % (5,9–15,2 %) | 11,5 → **2,5** |
| **V2** | dolphin | 0,3 % | 11,1 → 11,8 % | **+0,8** | 7,1–17,0 % (7,1–15,3 %) | 14,5 → 16,0 |
| **V2** | whale | 7,4 % | 11,1 → 13,5 % | **+2,5** | 8,5–20,9 % (7,1–15,3 %) | 14,5 → 12,0 |
| V3 | whale | 7,4 % | 6,1 → 6,1 % | 0,0 | 3,4–9,3 % | 40,0 → 37,5 |

**Fortolkning:**
- **[G]** Ingen variant lader betaling garantere titlen. Selv whale-klubben i V2 vinder i ~86 % af Division 1-sæsonerne *ikke*. Seed-spændene overlapper i alle varianter.
- **[G]** I V1 er whale-forspringet til den første titel stort (2,5 mod 11,5 t), fordi feltet er fladt og forudsigeligt. I V2 er det lille (12,0 mod 14,5 t), fordi titelvinduerne afgøres af rivalernes cyklus, ikke kun af egen styrke. **V2 er den mest p2w-robuste vindbare variant.**
- **[R] Nye porte (forslag til G1–G5-familien, 06):**
  - **G6 Titel-gap:** titel pr. Div 1-sæson, betalt − gratis ≤ **+1 pp** for profiler ≤ 500 kr./md og ≤ **+3 pp** for whale. Betalt seed-spænd skal overlappe gratis. V2: +0,8 / +2,5 ✅.
  - **G7 Ingen købt overlevelse:** nedrykning pr. Div 1-sæson for whale må ikke ligge mere end 3 pp under gratis. V2: 12,9 → 10,4 % (−2,5) ✅. V1: 4,1 → 3,2 % ✅.
  - Porten køres med 20 seeds før release (06 note om støj ved n = 5–8).

### 2.6 Tuning-knapperne og deres grænser [G/R]

| Knap | Effekt (målt) | Anbefaling |
|---|---|---|
| `opponentGrowthCap` | Global: sænker *alle* divisioners felter. 1,35 → Div 1 nås 6 t tidligere, titel 10,6 %, Div 1-andel 90 % | **Rør ikke globalt** [R]. Kræver config-migrering og fremskynder plateauet |
| `opponentMatch` | Virker kun, hvor klubben er ≫ divisionen (Div 20–5). Påvirker stigningstempoet, ikke Div 1 | Uændret. Rør den kun med 02's E6-gates (Div 1-median 28–45 t) |
| V2 statur-vektor | Flytter hele Division 1-niveauet | Start V2. Kalibrér med G6/G7 og kurven: mål 15–25 % ved S 120–125 |
| V2 kølevindue / storhedstid | Andel af åbne vinduer (49 %) og forskellen inde/ude (×1,9) | Behold. Gør vinduet synligt foran |
| Udfordrer-chance | Dynastisværhed | 0,5. V3's 0,7 fjerner næsten titelforsvaret |
| Playoff | Div 1-andel 47 → 63 %, men giver også et nedrykningsspor for nr. 6 | Behold med hjemmefordel til Div 1-holdet (modstander 0,9–1,1 × Div 2-stigen) |

**[A]** Kombinationen V2 + Div 1-specifikt loft (fx kun Division 1-stigen med `growth ≤ 1,45`) er ikke simuleret. Den kan være en mildere V2 uden statur-ændring. Den bør køres i sweepet før valg (§4.3).

---

## 3. Meningsfulde mål efter Division 1 (uden 1.4-økonomien)

### 3.1 Det kan bygges på 1.3-data [R]

| Mål | Regel (foran / bagved) | Data | Kræver 1.4? |
|---|---|---|---|
| **Titelforsvar** | Efter en titel: "Forsvar titlen mod [udfordreren]" som sæsonmål. Bagved: udfordrer-mekanikken (§2.3) | V2-puljen | Nej |
| **Dynasti-milepæle** | 2/3/5 titler i træk, "3 på 5 sæsoner", "Ubesejret sæson" | `league.history` + ny `rec`-sektion (00 K7) | Nej |
| **Kontinental kvalifikation som mål** | Top 2 i Division 1 = "Kvalificeret til Kontinentalcuppen" (badge og kapitel, ingen turnering endnu). Tælles til æra 5 | `history.position` | Nej. Selve cuppen er 1.4 |
| **Division 1-rekorder og rekorder pr. æra** | "Flest point i Division 1", "Største derbysejr", "Hurtigste titel efter oprykning", "Længste ophold i Div 1" | Ny `rec`-sektion med backfill (00 M5) | Nej |
| **Legender og afsked** | Plan 01 §4 (Legendernes mur) og 03 F3. ~1,4 seniorpensioneringer pr. aktiv time i senspillet [G], så kun de største får ceremoni | `ls.car`/`ls.alu` | Nej |
| **Derbyregnskab** | "Derbyer i alt: 23–14–9" mod ærkerivalen | V2-puljen + rapporter | Nej |
| **Æra-mål (5-sæsonershorisont)** | Vælg 1 af 3 (01 F6), fx "Vind ligaen i et åbent vindue", "Slut i top 2 tre gange", "Vind med ≥ 6 hjemmeavlede" | Claim-nøgler | Nej |
| **Rivalernes skæbner** | "Redcliff City rykkede ned efter 14 sæsoner", "Harbor Rovers' guldalder er slut" | V2-puljen | Nej |

### 3.2 Hvorfor rekorder skal være nye kategorier [G]

I time 40–150 blev **0,000 seniorrekorder pr. time** slået i både B0 og V2 (T5). Rekorderne "største sejr", "længste sejrsstime" og "flest point" sættes i de lave divisioner, hvor klubben dominerer, og er så aldrig i fare igen. Rekorder efter Division 1 skal derfor være **pr. division (Div 1)**, **pr. æra** eller **pr. rival**. Ellers er rekordtavlen død i senspillet.

### 3.3 Time 40–150: i dag og med forslaget

Kilde: `out/plan-div1-report.txt` T5, gratis profil, gennemsnit over 8 seeds pr. aktiv time [G]. "Historie" tæller Div 1-titler, top-2, op- og nedrykninger, derbysejre, rekorder og rivalbegivenheder (ungdomstrofæer og pensioneringer er ikke talt med).

| Pr. aktiv time, t40–150 | **I dag (B0)** | V1 | **Forslag (V2)** |
|---|---|---|---|
| Strukturelle beslutninger (autopilot) | 8,1 | 8,2 | 8,2 |
| Rene træningstryk | 34,8 | 35,8 | 35,4 |
| Div 1-mesterskaber | 0,007 (1 pr. ~140 t) | 0,098 | **0,069 (1 pr. ~14 t)** |
| Top-2 / kvalifikation | 0,031 | 0,230 | 0,181 |
| Op- og nedrykninger | 0,136 | 0,082 | 0,162 |
| Derbysejre | – | – | **0,388** |
| Rivalbegivenheder (storhedstid, vindue, udfordrer, op/ned) | – | – | 1,391 (heraf ~1,0 rival op/ned [A, afledt af T6]) |
| Seniorrekorder slået | 0,000 | 0,000 | 0,000 (→ §3.2) |
| Seniorpensioneringer (legende-kandidater) | 1,36 | 1,36 | 1,36 |
| Ungdomstrofæer (automatiske) | 3,61 | 3,68 | 3,60 |
| **Historiebegivenheder i alt** | **0,17** | 0,41 | **2,19** (≈ 1,2 uden rival op/ned) |
| **Længste periode uden historie (median)** | **17 t** | 10,5 t | **3 t** |

**Beslutninger [A, regelbaseret optælling]:** Autopiloten måler kun køb og udvidelser, ikke valg. Forslagets *nye* valgpunkter, afledt af simuleret frekvens:
- sæsonmål-valg 1 pr. sæson ≈ **1,0/t** (1 sæson = 1 aktiv time [G]);
- "satsning" ved åbent titelvindue ≈ **0,12/t** (30 vinduer pr. 250 t [G, T6]);
- æra-mål hver 5. sæson ≈ **0,2/t**;
- playoff- og udfordrerøjeblikke ≈ **0,05/t**.

Det giver ~**+1,4 meningsfulde valg pr. time** (8,2 → ~9,6). **Ærligt forbehold:** Det er stadig langt fra 25–35 beslutninger pr. time før Division 1 (01 §1.1). V2 løser *mål og historie*. Den løser ikke *dybde i beslutninger*. Det gør først lønbudget, stadionringe (1.4) og transfervindue (2.0). Det er derfor, de ikke må skubbes længere ud.

**En spillers time 40–150 med forslaget [A, narrativ baseret på målt frekvens]:**
- Time ~37: klubben rykker op og møder 6 kendte navne.
- Time ~40: første derby.
- Time 45–50: rivalen Harbor Rovers går ind i en storhedstid, og spilleren bygger trup.
- Time ~50: vinduet åbner, og spilleren vinder titlen (median 14,5 t efter ankomst).
- Derefter rejser udfordreren sig, og titelforsvaret mislykkes måske. Klubben ryger på 6.-pladsen og overlever playoffen.
- Time ~60: tredje top-2-placering. Æra 5 "Internationalt fodboldimperium" starter.
- Derefter følger æra-mål, dynastiforsøg og legendeafskeder. I 1.4 kommer kontinentalcuppen.

---

## 4. Ny rækkefølge for roadmappen

### 4.1 Rækkefølge [R]

Ændret i forhold til 00 §5/§7: Div 1-arbejdet trækkes frem som en egen milepæl **M5a** før pokalen.

| Version | Milepæl | Indhold | Hvorfor her |
|---|---|---|---|
| **1.3** | M1 (uændret) | Klubbog, Legendernes mur, Sæsonmål (plan 01) **+ æratitler 1–4 som afledt visning** (kriterierne i §1.2 kan alle afledes af nuværende tilstand, uden save-ændring) | Ingen save- eller økonomiændring. Giver kapitelstrukturen med det samme |
| 1.3 | M2, M3, M4 (uændret) | UX, teknisk fundament (sektionsloader, afledt RNG, kill-switch, compat-matrix), deling | M3 er forudsætning for M5a |
| **1.3** | **M5a – Division 1-pakken** (ny, før pokalen) | V2-rivaler (`league.rv`), titelvinduer foran, derby, oprykningsplayoff, `rec`-sektion med Div 1-/æra-rekorder, titelforsvar- og dynasti-milepæle, "kontinental kvalifikation" som badge, æra 5 | Rammer de engagerede spillere, der når Division 1 på dag 16–31 (00 svaghed 2). Lille save-flade (≈ 0,3 KB + `rec` ≤ 15 KB) |
| **1.3.x** | M5b | Senior-pokal (00 #5), opvarmning (00 #13), æra-mål "vælg 1 af 3" | Pokalmotoren designes generisk til 1.4-kontinentalcuppen. Pokalen kræver sit eget E6-sweep (00 K1) |
| 1.3 | M6 (uændret) | Annoncer og køb, notifikationer | Ejerbeslutninger |
| **1.4** | M7 | Kontinentalcup (bruger kvalifikationshistorik fra 1.3), lønbudget E1 + stadionringe E2 + E4/E8, legacy-landemærker på kortet (efter V2-grounds), derby-ME-økonomi, crest/kit-editor | Beslutningsdybde efter Division 1 (§3.3-forbeholdet) |
| 2.0 | M8 | Transfervindue (⭐, FFP), udfordringskort, sæsonkort uden FOMO | Uændret (00 K5) |

**Kritisk vej:** M3 → **M5a** → release 1.3 → M5b (1.3.x, 3–5 uger efter) → M7. Estimat for M5a: **2–3 uger inkl. sweep** [A].

### 4.2 Afhængigheder

- M5a kræver: sektionsloader (`loadSection('rv', REV)`), afledt RNG `identityHash(identitySeed, 'rv', season)`, kill-switch, compat-matrix 1.2.0 ↔ HEAD (07 P1–P3).
- `rec`-sektionen deles med plan 01 (Klubbog) og 00 K7. Den bygges én gang i M5a.
- Æra 5 og "kontinental kvalifikation" kræver kun `history.position` og `rec`. Kontinentalcuppen i 1.4 læser kvalifikationerne derfra.
- Playoffen kræver en ekstra kampdag i det eksisterende kampdagsflow og et nyt felt i `history` (valgfrit `po`).
- Rivalkort, vindues-banner og derbybanner bruger 04's dok og banner-system (M2).

### 4.3 Save-ændringer (alle kræver ejergodkendelse ⚠)

| Ændring | Størrelse | Migrering | Ejer |
|---|---|---|---|
| ⚠ `league.rv` rev 1: 7 rivaler × [q, fase, rest, inDiv1, titler] + kølevindue | ≈ 0,3 KB | Mangler sektionen: gamle saves i Division 1 får puljen genereret deterministisk ved første Division 1-sæsonstart. En igangværende sæson røres ikke | Ja |
| ⚠ `league.history[].po?` (playoff-udfald) | 1 felt | Valgfrit, mangler = intet playoff | Ja |
| ⚠ `rec` rev 1 (senior-/Div 1-/ærarekorder) med backfill fra `history` (seneste 120 sæsoner, ærligt mærket) | ≤ 15 KB | Delt med plan 01 | Ja |
| ⚠ Claim-nøgler: æra 2–5, dynasti, kvalifikation | ~20 nøgler | `g.claimed`-mønstret, ingen kontantbelønning eller lille ME-skaleret (afgøres af ejer) | Ja |
| (Kun hvis V1 vælges) ⚠ `BALANCE_REVISION 2`: `opponentGrowthCap` 1,6 → 1,35 i `g.config` + clamp af `league.growth` | – | Ændrer alle divisioner for eksisterende spillere | Ja. **Frarådes** |

### 4.4 Testporte

| Port | Krav | Status i denne plan |
|---|---|---|
| **Flag OFF = byte-identisk RC** | Golden hash 1.000 t × 6 seeds uændret, `office-baseline.json` uændret | Krav [R] |
| **Golden re-baseline (flag ON)** | `league-golden.json` og 6-seed-tabellen re-baselines **kun** for sæsoner i Division 1 og ved playoff. `engine.rules.check.ts:170/188` (opponentMatch-løft) skal stadig bestå. Lavere divisioner er bit-identiske | Krav [R]. Det er [A] at `office-baseline.json` ikke når Division 1; det skal verificeres |
| **RNG-isolation** | `g.rng`-sekvensen er uændret af puljens udvikling (puljen bruger afledt hash) | Opfyldt i simuleringen [G] |
| **Offline uændret** | `reconcile` giver bit-identisk beløb ON/OFF (ingen kampe offline) | Opfyldt i simuleringen af konstruktion [G]. Skal testes i CI |
| **Pay-gap G1–G5** (06) | Uændret + 20 seeds | Ikke genkørt for V2 her. G2/G4 er indirekte belyst (Div 1-tid gratis 36,6 vs. whale 34,1 t) [G] |
| **G6 Titel-gap** (ny) | ≤ +1 pp (≤ 500 kr./md), ≤ +3 pp (whale), overlappende seed-spænd | V2: +0,8 / +2,5 ✅ [G] |
| **G7 Ingen købt overlevelse** (ny) | Whale-nedrykning ≥ gratis − 3 pp | V2: −2,5 pp ✅ [G] |
| **E6 (02)** | Div 1-median 28–45 t, 0 trin i gæld | V2: 36,6 t ✅. Gæld ikke målt her |
| **D1-mål (ny)** | Gratis: titel 8–15 %, Div 1-andel ≥ 55 %, nedrykning ≤ baseline + 2 pp. Kurve: 15–25 % ved S 120–125 | V2: 11,1 % / 62,8 % / 12,9 % (baseline 12,0) ✅ / 15,0–18,8 % ✅ |
| **Annoncer** | Interstitials pr. aktiv time ≤ i dag, også med playoff-kampdag | Krav [R]. Ikke simuleret |

---

## 5. Ejerbeslutninger

1. **Godkend V2 som retning** for et vindbart Division 1 (navngivne rivaler, titelvinduer, udfordrer, oprykningsplayoff), og **fravælg global tuning af `opponentGrowthCap`** (V1).
2. **Godkend playoffen** som én ekstra kampdag pr. sæson for de involverede (uden ekstra interstitial).
3. **Godkend save-ændringerne** i §4.3 (`league.rv`, `history.po`, `rec`, claim-nøgler).
4. **Godkend flytningen af Division 1-pakken til 1.3 (M5a)** og pokalen til 1.3.x.
5. **Godkend G6/G7** som faste pay-gap-porte ved siden af G1–G5.
6. **Godkend æraerne** som titler og kapitler uden reset, med kriterierne i §1.2 (kan justeres).
7. Afgør om æra- og dynastimilepæle må give et lille ME-skaleret beløb, eller kun trofæ/badge (min anbefaling: kun trofæ, badge og kosmetik/landemærke).

---

## 6. Gennemført, antagelser og reproduktion

### 6.1 Gennemført [G]
- Kodelæsning: `config.ts:52–61`, `engine.ts:130–133` (`divisionStrength`, `seasonStrength`), `:169–190` (`makeOpponents`, `newSeason`), `:503–597` (kamp), `:599–620` (`endSeason`, op/ned, `growth`), `:627` (`MAX_OFFLINE_SECONDS`), `sim.ts` (autopilot), `league/types.ts:119–148` (Records, Trophy).
- Kurvemodel med 4.000 sæsoner pr. punkt, 11 styrker og 4 varianter.
- 112 motorkørsler à 250 aktive timer (8 seeds × 3 profiler × 4 varianter + 4 casual-seeds × 4 varianter), ~20 min på 4 kerner.

### 6.2 Antagelser [A]
- Autopiloten (managerPlus) er nedre grænse for tid og ikke en menneskelig spiller. Den køber ikke VIP eller ekstra kapacitet og "time'r" ikke vinduer. Mennesker forventes at ligge højere i styrke (kurven S 120–125).
- Overlayet erstatter Division 1-modstandernes navne og styrke ved sæsonstart, og playoffen ændrer `league.division` direkte. I et rigtigt build sker det i `newSeason`/`endSeason`. Effekten er den samme, men kampdagens præcise RNG-forløb vil være anderledes.
- Kurvemodellen kopierer `expectedGoals`/`poisson`/`sortTable` fra `engine.ts` (ikke eksporteret). De skal holdes i sync.
- "Rival op/ned ≈ 1,0/t" i §3.3 er afledt af T6-totaler, ikke målt pr. time.
- Omregning fra aktive timer til kalenderdage for 0,5 / 1 / 1,5 t pr. dag ignorerer offline-indtægt (~10 % af en aktiv time ifølge 02).
- Casual-profilen har kun 4 seeds og er støjfyldt (fx æra 5: 40–98 dage).
- Derby-økonomi, pokal og kontinentalcup er **ikke** simuleret her.
- Udviklingsestimater er skøn.

### 6.3 Reproduktion (fra repo-roden `/home/user/fci-nextgen`)

Worktreen har ingen `node_modules`, så `tsx` hentes fra RC-checkoutet:

```bash
TSX=/home/user/fci-rc120/scripts/node_modules/.bin/tsx
CFG=CLAUDE_REVIEW/next-gen/simulations/tsconfig.gd.json
# Del A: titelkurve (≈ 3 s)
$TSX --tsconfig $CFG CLAUDE_REVIEW/next-gen/simulations/plan-div1-curve.ts 4000 > CLAUDE_REVIEW/next-gen/simulations/out/plan-div1-curve.txt
# Del B: 112 motorkørsler (≈ 20 min på 4 kerner); skriver out/plan-div1-runs.jsonl
rm -f CLAUDE_REVIEW/next-gen/simulations/out/plan-div1-runs.jsonl
node CLAUDE_REVIEW/next-gen/simulations/plan-div1-batch.mjs 250
# Rapport (T1–T6)
$TSX --tsconfig $CFG CLAUDE_REVIEW/next-gen/simulations/plan-div1-report.ts > CLAUDE_REVIEW/next-gen/simulations/out/plan-div1-report.txt
# Genskab rapporten fra de gemte rådata uden at køre motoren igen:
gunzip -k CLAUDE_REVIEW/next-gen/simulations/out/plan-div1-runs.jsonl.gz && $TSX --tsconfig $CFG CLAUDE_REVIEW/next-gen/simulations/plan-div1-report.ts
# Én enkelt kørsel: ... plan-div1-runs.ts job <B0|V1|V2|V3> <free|dolphin|whale|casual> <seed> <timer>
```

**Filer:**
- `simulations/plan-div1-lib.ts`: varianter, rivalpulje og kurvemodel;
- `simulations/plan-div1-curve.ts`;
- `simulations/plan-div1-runs.ts`: motorkørsler, profiler og playoff;
- `simulations/plan-div1-batch.mjs`;
- `simulations/plan-div1-report.ts`;
- outputs: `simulations/out/plan-div1-curve.txt`, `out/plan-div1-report.txt` og `out/plan-div1-runs.jsonl.gz` (0,85 MB rådata).

**Kørselshistorik:** B0- og V1-kørslerne er fra første batch. V2 og V3 blev kørt igen efter kalibrering (lavere statur i den nederste del af V2 og hjemmefordel i playoffen). Den første V2-kalibrering gav 17 % nedrykning og 55 % Div 1-andel og blev forkastet. Kode og parametre i filerne svarer til de rapporterede tal.
