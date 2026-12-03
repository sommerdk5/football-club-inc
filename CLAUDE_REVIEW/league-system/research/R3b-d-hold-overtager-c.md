# R3b – Præstation frem for bogstav: kan et D-hold overtage C's plads, og hvad gør vi ved blokerede oprykninger?

**Rolle:** game design + ligamotor. **Dato:** 3. december 2026.

**Opgave fra ejeren.**
1. *"Undersøg, om et stærkt D-hold på sigt kan overtage C-holdets plads."* Krav:
   - Intet kunstigt loft over antal hold ud over de eksisterende ressourcekrav.
   - Alle hold har resultater, historik og sportslige ambitioner.
2. Tilføjelse til A2: *"Hvis A-holdet rykker ned, og B-holdet kvalificerer sig til oprykning, skal B-holdet kunne overtage pladsen. Holdets sportslige præstationer skal have betydning, ikke blot dets bogstav. Undersøg også håndteringen af blokerede oprykninger."*

**Basis (godkendt):**
- **A1:** A–C i stigen, D+ i Development League, intet loft ud over ressourcekravene.
- **A2:** højst ét eget hold pr. afdeling i Division 1 (`par3devt1`).
- **A3:** Development League er matchet, uden op/ned og uden penge.
- **A4:** holdene fordeles "format først".
- **A5:** omdømmet vægtes geometrisk 1 / 0,5 / 0,25 … med afdelingsloft.
- **A6:** træningskampe mod 0,8 × egen styrke.

**Ærlighed om tal:**
- Alle tal markeret *målt* kommer fra mine egne kørsler i denne session: rigtig økonomimotor, uændrede strategibots fra `engine-lib.ts` og en forskningskopi af ligaen bag config-flag. Kommandoer står i §11.
- Ingen eksisterende fil er ændret. Ingen iPhone er målt.
- Det, der *ikke* er simuleret, er markeret: fiktive hold, der arver en blokeret oprykning, point-tiebreak og spilleroprykning fra Development.

---

## 1. Sammenfatning

1. **Et D-hold kan aldrig være stærkere end C, så længe spillerne fordeles automatisk efter division (A4).**
   - Fordelingen giver altid stigeholdene de bedste spillere, i divisionsorden, før Development-holdene.
   - Derfor gav regel (a) "bytte ved styrke" **0 byt i alle 6 strategier** (*målt*, 102–106 chancer pr. 100 t).
   - Et "stærkt D-hold" kan kun betyde et **D-hold med gode resultater**, altså en gruppevinder i Development League.
   - Et byt flytter **identitet og historik, ikke spillere**: til næste sæson følger de bedste spillere pladsen i stigen.
2. **(b) "Indgang i bunddivisionen" og (c)-varianten "playoff kun i bunden" gav 0 byt.**
   - Når et D-hold findes, er A–C allerede rykket op over bunddivisionen. Der er ingen svag bundplads at overtage.
   - Det er *målt* (26–39 chancer, ingen gyldig modstander).
3. **(c) Playoff virker: bedste Development-gruppevinder mod klubbens lavest placerede stigehold, vinderen tager pladsen.**
   - D vinder 46 % af 189 kampe ved 100 t.
   - Byt: 0–27 pr. 100 t og 167–250 pr. 1.000 t.
   - Med 2 sæsoners karantæne (`playoffcd`) falder flimmer fra 0–5 til 0–4 og maks. skift pr. hold fra 0–15 til 0–9 ved 100 t. Ved 1.000 t er flimmer 13–14.
   - Titler pr. holdsæson er uændrede (stige 0,12–0,34, Development 0,09–0,13).
4. **A2-tilføjelsen: ejerens eksempel virker allerede.**
   - Rykker A ned fra Division 1, og vinder B sin Division 2-gruppe, bytter de bare plads. Der er ingen konflikt.
   - Blokeringen opstår kun, når **A bliver** i Division 1, og B (eller C) vinder Division 2.
   - Det sker **48–123 gange pr. 100 t** (talent 0) og **589–1.154 pr. 1.000 t** (*målt*). **Hver eneste blokering var en gruppevinder.**
5. **Blokeringsreglerne, målt:**
   - **`merit`** (oprykkeren går altid forud):
     - Blokeringer falder til 4–12 pr. 100 t.
     - Søsteren rykkes ned 40–112 gange, og 18–69 af dem bytter tilbage inden for 5 sæsoner.
     - Ved 1.000 t (balanced): 624 af 996 byt var flimmer. **Ping-pong.**
   - **`meritHalf`** (oprykkeren går forud, medmindre søsteren sluttede i top 3 i Division 1):
     - Blokeringer halveres til 26–66 pr. 100 t.
     - Søster ned 17–57, flimmer 4–20.
     - Ved 1.000 t: blokeret 350–669 mod 589–1.154, flimmer 80–182.
   - **Klubintern playoff** (`capPlayoff`):
     - Oprykkeren vandt 48 % af 340 kampe.
     - Blokeret 22–65, flimmer 4–20.
     - Samme niveau som `meritHalf`, men et lotteri og en ekstra kamp.
   - Titler pr. holdsæson i stigen er **0,12–0,34 under alle regler**. Det ændrer kun, *hvem* der får æren, ikke hvor meget.
6. **Bogstaver efter placering hver sæson (A2-justeringen):**
   - Ordnes **alle** hold efter stilling, skifter et hold bogstav 326–487 gange pr. 100 t (120 sæsoner). Det skyldes især Development-holdene, der hver sæson spiller i hver sin gruppe.
   - Ordnes **kun stigeholdene** efter stilling, og beholder Development-holdene deres rækkefølge, falder det til 18–188 (R3-regler) og 18–335 (`combo`) pr. 100 t (*målt*). Resten skyldes især, at B og C i parallelle Division 2-grupper bytter rækkefølge efter placering. Se §5.
7. **Anbefaling ("præstation frem for bogstav", kode `combo`):**
   - `meritHalf` ved Division 1-grænsen.
   - Development-playoff med 2 sæsoners karantæne.
   - En blokeret mester får æresbetegnelsen **"Champions – promotion blocked"**, og oprykningspladsen går til næstbedste fiktive hold.
   - Bogstaver: stigen ordnes efter division ved sæsonstart (samme division beholder sidste sæsons rækkefølge). Development-hold beholder deres rækkefølge.
   - Permanente holdnavne bærer historikken.
   - *Målt* (100 t):
     - Blokeret 0–73, søster ned 0–60, flimmer 0–26.
     - D-byt 0–20, D-flimmer 0–3.
     - Titler pr. holdsæson: stige 0,12–0,34, Development 0,09–0,13.
   - *Målt* (1.000 t): blokeret 347–644, D-byt 155–232, D-flimmer 4–14.
8. **Exploit:** ingen af reglerne kan farme omdømme eller milepæle, forudsat at (i) A5-vægtene gives efter *plads/rang* og ikke efter holdidentitet, og (ii) milepæle bliver klubflag i `g.claimed` (Ø1). Der må ikke indføres badges eller belønninger pr. holdidentitet for "første oprykning" og lignende: med flimmer kan de høstes igen.

---

## 2. Den strukturelle pointe: spillerne følger pladsen

Holdfordelingen `allocate()` (A4, "format først") ordner holdene sådan: **stigehold efter division → Development-hold → ikke-tilmeldte**. Hvert hold får først sit startformat og derefter bænken.

Konsekvenser:
- **D kan ikke være stærkere end C ved sæsonstart.** D får først spillere, når C har sit startformat. Bytte-ved-styrke (a) kan aldrig udløses. *Målt:* 0 byt i 6 strategier × 102–106 chancer pr. 100 t.
- **Efter et byt får det nye stigehold de bedre spillere fra næste sæson.** Byttet ændrer altså ikke klubbens sportslige styrke i stigen. Det ændrer, *hvilken historik* der bærer pladsen. Det er derfor, titler pr. holdsæson er de samme under alle regler.
- **Det samme gælder A↔B.** Bliver B rykket op i stedet for A, får B de bedste spillere. A spiller videre med de næstbedste i Division 2 og vinder ofte gruppen igen. Det er mekanikken bag `merit`-ping-pongen (§4).
- Skal præstation betyde mere end *historik*, kræver det, at spillerne hører til et hold (manuel trup eller "spillere bliver på holdet en sæson"). Det er en designændring uden for L1 og er **ikke simuleret**. Se beslutning B8.

Det er ikke et problem; det er en afklaring. "Præstation frem for bogstav" handler om **identitet, historik og ære**. Det er netop det, ejeren efterspørger: "alle hold har resultater, historik og sportslige ambitioner".

---

## 3. D → C: reglerne og målingerne

### 3.1 Reglerne (config `devSwap` i `research-scale-swap-league.ts`)

| Kode | Regel | Pladsen | Karantæne |
|---|---|---|---|
| `none` | R3-anbefalingen (par3devt1 + træningskampe 0,8) | – | – |
| `strength` (a) | Ved sæsonskifte: stærkeste Development-hold bytter med svageste stigehold, hvis > 5 % stærkere | arver pladsen | – |
| `entry` (b) | Development-gruppevinder bytter med et stigehold, der sluttede nr. 5–6 i bunddivisionen | bunddivisionen | – |
| `playoff` (c) | Bedste Development-gruppevinder spiller én kamp mod stigeholdet med lavest placering (højeste divisionsnummer). Uafgjort afgøres ved straffespark (50 %). Vinderen får pladsen | arver pladsen | – |
| `playoffcd` (c) | Som `playoff`. Et hold, der er rykket ned i Development, kan ikke udfordre de næste 2 sæsoner | arver pladsen | 2 sæsoner |
| `playoffbot` (c) | Playoff kun hvis modstanderen er i bunddivisionen. Vinderen starter i bunddivisionen | bunddivisionen | – |

Ved et byt sker følgende:
- Det indgående hold får `tier: 'main'`.
- Det udgående hold går til Development.
- Historikken får flag 256 ("entered the ladder") og 512 ("dropped to Development League").
- Feedet viser en `promotion`-event.

### 3.2 Målinger (100 t, aktiv, seed 0, interval over 6 strategier; detaljer i `research-scale-swap-out/tables.md` §1–5)

| Regel | Byt /100 t | Flimmer | Maks. skift/hold | D vinder playoff | Titler/hs stige | Titler/hs dev | Blokeret | W/O dev |
|---|---|---|---|---|---|---|---|---|
| none | 0 | 0 | 0 | – | 0,12–0,34 | 0,09–0,11 | 0–123 | 0 |
| strength (a) | **0** | 0 | 0 | – | 0,12–0,34 | 0,09–0,11 | 0–123 | 0 |
| entry (b) | **0** | 0 | 0 | – | 0,12–0,34 | 0,09–0,11 | 0–123 | 0 |
| playoff (c) | 0–27 | 0–5 | 0–15 | 46 % af 189 | 0,12–0,34 | 0,09–0,13 | 0–119 | 0 |
| **playoffcd** | 0–21 | 0–4 | 0–9 | 44 % af 179 | 0,12–0,34 | 0,09–0,13 | 0–125 | 0 |
| playoffbot | **0** | 0 | 0 | – | 0,12–0,34 | 0,09–0,11 | 0–123 | 0 |

- **Talentfabrikken** har aldrig Development-hold (A3×3, S19), så den har 0 i alle regler.
- **Robusthed, seed 1** (youth/senior/balanced): `playoffcd` byt 12–29, flimmer 2, maks. skift 9–13, D vandt 46–59 %.
- **1.000 t** (balanced/senior), `playoffcd`:
  - 167/250 byt, 331/516 playoffs, D vandt 50 %/48 %.
  - Flimmer 14/13. Maks. skift pr. hold 78/85.
  - Titler/hs stige 0,22/0,25 mod `none` 0,23/0,26.
- **Første 10 t:** 0 byt i alle regler. Development-hold opstår først senere.

**Tolkning:**
- 0–27 byt pr. 100 t svarer til 0–0,23 pr. sæson (120 sæsoner pr. 100 t). Det er en sjælden, fortjent begivenhed.
- Med karantæne bliver det udgående hold i Development mindst 3 sæsoner. Maks. 9 skift pr. hold på 100 t er acceptabelt. 78–85 over 1.000 t er mange, men fordelt over 1.200 sæsoner.

### 3.3 Plads og historik ved et byt

- **"Keep" (anbefalet):** vinderen arver pladsen (typisk Division 3–5 hos Development-modne klubber). Klubbens tre stigepladser er uændrede, og fordelingen gør det nye hold lige så stærkt som det gamle. Historikken viser: "Season 34 – entered the ladder (beat Youth C 2-1)".
- **"Bottom"** (`entry`/`playoffbot`): kunne aldrig bruges, fordi der aldrig var et stigehold i bunden (*målt*: 0 byt). Det ville desuden flytte en af klubbens stigepladser ned og koste divisioner uden sportslig grund.
- **Historik:** detaljeret historik følger holdidentiteten, 40 sæsoner i stigen og 10 sæsoner i Development (A3). Aggregater (titler, oprykninger, bedste division) beholdes for altid. Flag 256/512 markerer skiftene, så hele rejsen kan tegnes.

---

## 4. A2: blokerede oprykninger og "præstation frem for bogstav"

### 4.1 Hvad blokeres der egentlig?

Under A2 (`par3devt1`) er der kun loft i Division 1. Her er ejerens eksempel:

| Situation | Hvad sker der (alle regler) |
|---|---|
| A sidst i Division 1 (nedrykning), B vinder Division 2-gruppe | A ned, B op. **Ingen konflikt.** B har nu Division 1-pladsen og får de bedste spillere |
| A bliver i Division 1 (nr. 1–5), B vinder Division 2-gruppe | **Konflikt.** Det er her, reglerne afviger |
| B og C vinder hver sin Division 2-gruppe | Konflikt mellem to oprykkere (og evt. A) |

*Målt* under R3-prioriteten (`none`/letter: den, der var der, går forud, derefter bogstav):
- 48–123 blokeringer pr. 100 t for 5 strategier, 0 for talent.
- 589–1.154 pr. 1.000 t.
- **100 % af de blokerede var gruppevindere**, med op til 1 op pr. Division 2-gruppe.
- De samme B/C vinder Division 2 igen og igen uden at kunne komme op. Titel-legacy aftager (×0,5ⁿ i R1), så det er ikke en farm, men det er en frustration.

### 4.2 Reglerne (config `capPriority`)

| Kode | Prioritet ved loftoverskridelse |
|---|---|
| `letter` (R3) | Den, der var der, går forud; derefter A før B. Oprykkeren blokeres |
| `merit` | Oprykker → søster, der blev → hold, der kom ned. Ved lighed afgør placering, så point, så bogstav. Søsteren rykkes ned, selvom den ikke sluttede på en nedrykningsplads |
| `meritHalf` | Som `merit`, men en søster, der sluttede i **øverste halvdel** (nr. 1–3 af 6), er beskyttet. Så er oprykkeren blokeret |
| `capPlayoff` | Oprykkeren og den søster, der blev, spiller én kamp om pladsen (uafgjort → straffespark 50 %) |
| `c1…` | Samme regler med loft i **alle** ikke-bund-divisioner (1 pr. afdeling). Stresstest af "hver divisionsgrænse" |

Om "hver divisionsgrænse":
- A2 giver kun et loft i Division 1. Under A1/A4 står flere egne hold i parallelle grupper i Division 2+, så der er ingen andre grænser at håndtere.
- Reglen er alligevel skrevet generelt (`resolveDivisionCaps` løber alle divisioner igennem). `c1*` viser, at den virker ved alle grænser, hvis der nogensinde bliver loft andre steder.

### 4.3 Målinger (100 t, aktiv, seed 0, interval over 6 strategier; detaljer i tables.md §6–9)

| Regel | Blokeret | Søster ned | Flimmer | Klubplayoff (oprykker vandt) | Titler/hs stige |
|---|---|---|---|---|---|
| letter (`none`) | 0–123 | 0 | 0 | – | 0,12–0,34 |
| merit | 0–12 | 0–112 | **0–69** | – | 0,12–0,34 |
| **meritHalf** | 0–66 | 0–57 | 0–20 | – | 0,12–0,34 |
| capPlayoff | 0–65 | 0–45 | 0–20 | 340 (48 %) | 0,12–0,33 |
| c1letter (loft overalt) | 10–173 | 0 | 0 | – | 0,14–0,46 |
| c1merit | 0–1 | 6–143 | **2–95** | – | 0,14–0,46 |
| c1meritHalf | 5–109 | 2–58 | 1–21 | – | 0,14–0,46 |
| **combo** (meritHalf + playoffcd) | 0–73 | 0–60 | 0–26 | – | 0,12–0,34 |

| 1.000 t (balanced / senior) | Blokeret | Søster ned | Flimmer | D-byt | D-flimmer |
|---|---|---|---|---|---|
| letter (`none`) | 1.154 / 589 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| merit | 158 / 109 | 996 / 480 | **624 / 235** | 0 / 0 | – |
| meritHalf | 669 / 350 | 485 / 239 | 182 / 80 | 0 / 0 | – |
| **combo** | 644 / 347 | 488 / 227 | 174 / 52 | 155 / 232 | 4 / 14 |

**Robusthed, seed 1** (youth/senior/balanced):
- `meritHalf`: blokeret 32–74, søster ned 24–52, flimmer 7–19.
- `merit`: blokeret 8–13, men flimmer 24–78.
- `combo`: blokeret 24–81, D-byt 15–27.

**Tolkning:**
- **`merit` fjerner næsten alle blokeringer, men skaber ping-pong.** Søsteren, der rykkes ned, får de næstbedste spillere og vinder ofte Division 2 året efter. Over 1.000 t var 63 % (balanced) og 49 % (senior) af byttene tilbagebyt inden for 5 sæsoner. For spilleren ser det ud som tilfældighed: "Youth A ned, B op, A op, B ned …".
- **`meritHalf` halverer blokeringerne og holder flimmer på ca. en tredjedel af `merit`.** Reglen er let at forklare: "Your champions go up unless your other team finished in the top half of Division 1."
- **`capPlayoff`** giver samme niveau som `meritHalf`, men oprykkeren vinder 48 %, dvs. et møntkast. Det er en ekstra kamp at forklare, og ingen fordel i tallene.
- **Ingen regel ændrer titlerne pr. holdsæson.** Spillerne følger pladsen (§2).

### 4.4 Uundgåelige blokeringer (søsteren i top 3): håndtering for spilleren

Under `meritHalf` er der stadig 26–66 blokeringer pr. 100 t (0–73 i `combo`). Mulighederne:

| Mulighed | Status | Vurdering |
|---|---|---|
| **(1) Æresbetegnelse + oprykning til næstbedste fiktive hold** | Anbefalet. Titlen tæller allerede (flag 1 + 8 i historikken, *målt*). Næstbedste fiktive hold, der rykker op, er **ikke simuleret**: de fiktive hold genskabes hver sæson, så det er kun en visning | Klart, retfærdigt, nul ekstra mekanik. Fejringen bliver: "Champions! Promotion blocked: Youth A holds the club's Division 1 place." Ligatabellen viser ↑ ved nr. 2 med noten "promoted in place of Youth B" |
| (2) Tiebreak efter point/rang på tværs af divisioner | **Ikke simuleret** | Point fra Division 1 og Division 2 er ikke sammenlignelige. En "rangering" (division, placering) giver altid A forrang og er bare R3-reglen igen. Placering i egen division er det sammenlignelige mål, og det er præcis det, `meritHalf` bruger |
| (3) Klubintern playoff | Simuleret (`capPlayoff`) | 48 % til oprykkeren. Samme blokerings- og flimmerniveau som `meritHalf`. Kan bruges som "event" senere, men giver ikke noget målbart |
| (4) To egne hold i Division 1 | Afvist af ejeren (A2) | – |

**Kompensation for en blokeret mester** (ingen penge, i tråd med R1):
- Titlen tæller fuldt i holdets historik og i den geometrisk vægtede omdømmeberegning (titel-legacy aftager ×0,5ⁿ ved gentagelse).
- **"Blocked champions"-tæller** på holdkortet.
- Næste sæson står holdet øverst i rækkefølgen ved `meritHalf`-sammenligningen, hvis søsteren falder ud af top 3.

---

## 5. Bogstaver efter placering (A2-justeringen)

Ejeren har godkendt, at bogstaverne fordeles efter placering ved sæsonstart. Jeg målte, hvor ofte et hold skifter bogstav (tables.md §6–9, kolonnerne "Bogstavskift"):

| Variant | `none` /100 t | `combo` /100 t | `combo` 1.000 t (bal./sen.) |
|---|---|---|---|
| Alle hold ordnes efter stilling (stige efter division og placering, Development efter gruppeplacering) | 18–487 | 18–570 | 4.932 / 6.399 |
| **Kun stigen** ordnes efter stilling; Development-hold beholder oprettelsesrækkefølgen bagefter | 18–188 | 18–335 | 2.853 / 2.230 |

Ved 120 sæsoner pr. 100 t betyder "alle hold" op til ca. 4 bogstavskift pr. sæson pr. klub. Det skyldes især Development-holdene, der spiller i hver sin matchede gruppe, så deres indbyrdes "placering" er tilfældig. Talentfabrikken uden Development-hold har kun 18.

Også varianten "kun stigen" giver op til ca. 2,8 skift pr. sæson i `combo`. Det meste kommer fra hold i **samme** division (parallelle grupper), der bytter bogstav efter gruppeplacering. Et naturligt værn er: **ordn kun efter division, og ved lighed behold sidste sæsons bogstav.** Så skifter bogstavet kun, når et hold faktisk rykker op eller ned forbi et søsterhold. Det er **ikke simuleret**; jeg forventer, at det ligger tæt på antallet af op/ned-skift mellem søstre.

**Anbefaling: to lag.**
- **Permanent holdnavn** = identiteten, som bærer historik, titler, rekorder og ambitioner. Fx "Youth Lions", valgt eller genereret ved oprettelse, aldrig ændret.
- **Rollebogstav** = sportslig rang i afdelingen. A = holdet i den højeste division. Kun stigeholdene (A–C) ordnes efter division ved sæsonstart; ved samme division beholdes sidste sæsons rækkefølge. Development-hold hedder D, E … i oprettelsesrækkefølge og kan kun få et stigebogstav via playoffen.

Visningen bliver "Youth A · Lions". Bogstavet fortæller rollen, navnet fortæller historien. Uden permanente navne ville historikken "skifte hold" hver gang bogstaverne skifter, og det er netop dét, ejeren vil undgå.

---

## 6. Exploit-analyse

| Risiko | Vurdering | Værn |
|---|---|---|
| Cykle hold ind/ud af stigen for at farme omdømme | A5-vægtene (1 / 0,5 / 0,25 …) gives efter **rang i afdelingen**. Et byt ændrer ikke *mængden* af vægte, kun hvem der bærer dem. Afdelingsloftet 1,5 × A-maks. gælder uanset (R1) | Vægtene skal gives efter rolle/rang, ikke efter holdidentitet. *Antagelse:* R1's model ordner efter A/B/C-rolle. Det skal bekræftes i L2-koden |
| Farme milepæle ("first promotion", "first title") via flimmer | Ø1: milepæle er klubflag i `g.claimed` (`ls.*`) og udbetales én gang (*målt* i R3: $60 i alle scenarier) | Ingen milepæle eller belønninger pr. holdidentitet. Badges på holdkortet er rent kosmetiske |
| Tabe med vilje med A for at få B op | Giver intet. Pladserne og spillerfordelingen er de samme, og omdømmet tæller samme vægte. A risikerer nedrykning | Ingen yderligere værn |
| Oprette mange D-hold for flere playoff-chancer | Kun **én** playoff pr. afdeling pr. sæson (bedste gruppevinder). Flere D-hold giver ikke flere chancer, kun flere gruppevindere at vælge imellem. Holdene koster stadig spillere og ressourcer | Intet loft nødvendigt (A1) |
| Opløse og genoprette hold for at nulstille karantæne | Karantænen ligger på holdidentiteten. Et nyt hold starter i Development uden historik, så der er intet at vinde | Karantæne på identiteten; nye hold kan ikke udfordre i deres første sæson (anbefalet; ikke simuleret) |
| Blokerede mesterskaber som titelfarm | Titler pr. holdsæson 0,12–0,34 under alle regler (*målt*). Gentagne titler aftager (×0,5ⁿ) og er under afdelingsloftet | Ingen |

---

## 7. Development-holdenes sportslige ambitioner

Ejeren kræver, at **alle hold har resultater, historik og sportslige ambitioner**. Under A3 (ingen op/ned, ingen penge) foreslår jeg følgende for et Development-hold:

| Ambition | Mekanik | Status |
|---|---|---|
| **Development Shield** (gruppesejr) | Titel i holdets historik, trofæ på holdkortet. Gruppesejr i 9–13 % af sæsonerne (*målt*) | Simuleret (A3) |
| **Ladder Playoff** | Gruppevinderen (den bedste, hvis flere) får én kamp mod klubbens lavest placerede stigehold. En sejr giver stigepladsen ("promoted to the ladder") | Simuleret (`playoffcd`) |
| **Graduates** | Antal spillere, der er rykket fra holdet til et stigehold. Holdkortets stolthedstal | **Ikke simuleret**. Fordelingen flytter spillerne automatisk, så det kan tælles i L2 |
| **Season goals** | "Top 3", "unbeaten season", "best goal difference": kosmetiske mål, der vises før sæsonen og giver et badge | Ikke simuleret, men streaks og rekorder findes i prototypen (`bestStreak`, `bestUnbeaten`) |
| **Records and history** | 10 sæsoners detaljeret historik (A3) + aggregater for altid. Viser vej og karantæne | Simuleret |
| **Omdømme** | Tæller med lav geometrisk vægt (A5) inden for afdelingsloftet. Ingen penge | Godkendt (A5) |

**Holdkort-tekst (forslag):** "Development Team · Lions — Goal: win the Development Shield to earn a Ladder Playoff against Youth C."

---

## 8. Klarhed for spilleren (UI)

| Øjeblik | Tekst (UI på engelsk) |
|---|---|
| Sæsonafslutning, playoff annonceres | Banner: **"Ladder Playoff: Youth D (Development Shield winners) vs Youth C"** |
| Playoff vundet | Event: "Youth D beat Youth C 2-1 and takes its place in Youth Division 4. Youth C moves to the Development League." |
| Karantæne | Holdkort: "Can challenge again in Season 37" |
| Oprykning tager søsterens plads (`meritHalf`) | Event: "Youth B promoted to Division 1. Youth A (5th) moves down to Division 2: only one club team per Division 1." |
| Blokeret mester | Fejring: **"Champions – promotion blocked"**. "Youth A finished 2nd in Division 1, so Youth B stays in Division 2. Northgate Rovers U17 are promoted instead." |
| Bogstavskift | Sæsonstart: "New season: Youth A · Lions (Division 1), Youth B · Hawks (Division 2) …". Bogstavet er rolle, navnet er identitet |
| Regel-tooltip | "Only one club team per department in Division 1. A promoted team takes the place unless your other team finished in the top half." |

Kampdagslisten (R3 §5, sammenfoldet) ændres ikke. Playoffkampen vises som én ekstra linje på sidste kampdag.

---

## 9. Anbefaling og konfiguration

**"Performance over letter"-regelsættet (kode `combo`):**

```ts
// oven på par3devt1 (A1–A4, A6)
maxClubTopDivision: 1,        // A2
maxClubPerDivision: 99,       // parallelle grupper i Division 2+ (ingen andre grænser)
capPriority: 'meritHalf',     // oprykker går forud, medmindre søsteren sluttede i top teamsPerGroup/2 (= 3)
devSwap: 'playoff',           // én Ladder Playoff pr. afdeling pr. sæson
devSwapPlace: 'keep',         // vinderen arver pladsen
devSwapCooldown: 2,           // udgået hold kan ikke udfordre de næste 2 sæsoner
devSwapBottomOnly: false,
// UI/data (ikke ligamotor-flag): permanent holdnavn; rollebogstav kun for stigen efter stilling;
// blokeret mester = titel + "promotion blocked"-flag (8) + oprykning til næstbedste fiktive hold.
```

**Afviste regler (med målt grund):**

| Regel | Grund |
|---|---|
| (a) `strength` | 0 byt: kan aldrig udløses under A4 |
| (b) `entry` og `playoffbot` | 0 byt: der er aldrig et stigehold i bunden, når Development findes |
| `merit` | Ping-pong: 18–69 tilbagebyt pr. 100 t, 63 % af byttene ved 1.000 t (balanced) |
| `capPlayoff` | 48 % møntkast, ingen gevinst over `meritHalf` |

**Hvad koster det?**
- Implementering, mit skøn:
  - `capPriority`: ca. 30 linjer i `resolveDivisionCaps`.
  - `devSwap` playoff: ca. 50 linjer.
  - Historikflag 256/512/1024: ingen nye felter, kun bits i eksisterende historikrækker.
  - `cooldownUntil`, `entries`, `exits`: 3 tal pr. hold.
  - Permanent holdnavn: 1 streng pr. hold (data/migration, L1).
- Performance er ikke målt separat. Reglerne kører én gang pr. sæsonskifte (O(hold)), ved siden af R3's målte 1,05 ms pr. sæsonskifte ved 60 hold. Det er et skøn: ubetydeligt.

---

## 10. Risici

1. **Flimmer kan stadig opleves.**
   - `combo` har 0–26 søster-tilbagebyt pr. 100 t, dvs. ca. 0,2 pr. sæson i værste strategi.
   - Hvis det føles uroligt, kan en karantæne på søsterbyttet tilføjes (som `devSwapCooldown`). Det er **ikke simuleret**.
2. **Antagelse om A5-vægte efter rang.** Gives vægtene efter holdidentitet, kan byt flytte en høj vægt til et hold med mange titler. Det skal bekræftes i R1/L2-koden.
3. **Spillerne følger pladsen.** Spillere kan opleve, at "B's spillere" pludselig spiller for A. Det er sandt i dag og ikke nyt, men bliver mere synligt med bogstavskift.
4. **Fiktive hold, der arver oprykningen**, er kun en visning (ikke simuleret). Ligaens fiktive hold genskabes hver sæson.
5. **D-playoffen er en enkelt kamp** (46 % til D). Det er spændende, men lotteriagtigt. En dobbeltkamp er ikke simuleret.
6. **Ingen iPhone-måling.**

---

## 11. Beslutninger til ejeren

| # | Beslutning | Anbefaling | Alternativ |
|---|---|---|---|
| **B1** | Kan et D-hold overtage C's plads? | **Ja, via Ladder Playoff:** Development-gruppevinder mod klubbens lavest placerede stigehold, én kamp, vinderen arver pladsen | Ingen bevægelse (R3). (a)/(b) giver 0 byt og afvises |
| **B2** | Karantæne efter nedrykning til Development | **2 sæsoner** (`devSwapCooldown: 2`) | 0: maks. 15 skift pr. hold pr. 100 t mod 9 |
| **B3** | Prioritet ved Division 1-loftet | **`meritHalf`:** oprykkeren går forud, medmindre søsteren sluttede i top 3 | `merit` (få blokeringer, meget ping-pong), `capPlayoff` (møntkast), R3 `letter` |
| **B4** | Uundgåelig blokering | **Titel + "Champions – promotion blocked" + oprykning til næstbedste fiktive hold**. Ingen penge | Klubintern playoff |
| **B5** | Bogstaver efter placering | **Kun stigen (A–C) ordnes efter division ved sæsonstart; ved samme division beholdes sidste sæsons rækkefølge**. Development-hold beholder rækkefølgen | Alle hold ordnes efter stilling (op til ca. 4 skift pr. sæson, *målt*) eller stigen efter stilling og placering (op til ca. 2,8, *målt*) |
| **B6** | Permanent holdnavn som identitet | **Ja:** navnet bærer historik; bogstavet er rolle | Kun bogstaver (historikken "skifter hold") |
| **B7** | Development-ambitioner | **Development Shield, Ladder Playoff, Graduates, kosmetiske Season goals, 10 sæsoners historik**. Ingen penge | Kun gruppesejr (A3 som i dag) |
| **B8** | Skal spillere høre til et hold (ikke følge pladsen)? | **Nej i L1/L2.** Automatisk fordeling bevares (A4) | Faste trupper: større design- og UI-ændring, ikke simuleret |
| **B9** | Milepæle og omdømme ved byt | **Kun klubflag (Ø1) og vægte efter rang (A5)**. Ingen belønning pr. holdidentitet | – |

---

## 12. Filer og kommandoer

**Nye filer** (ingen eksisterende filer ændret):
- `research/R3b-d-hold-overtager-c.md` (dette dokument).
- `simulations/research-scale-swap-league.ts`: kopi af `research-scale-league.ts` + `devSwap`, `capPriority`, `relabel`, nye tællere og historikflag 256/512/1024.
- `simulations/research-scale-swap-lib.ts`: regelsæt (`RULES`).
- `simulations/research-scale-swap-run.ts`: én kørsel.
- `simulations/research-scale-swap-report.ts`: genererer `research-scale-swap-out/tables.md`.
- `simulations/research-scale-swap-run-all.sh`: alle kørsler.
- `simulations/research-scale-swap-out/`: `tables.md` og `run-*.json`.

**Kommandoer** (fra repo-roden; bundles kun i `/var/tmp/fci-r3`):

```bash
bash CLAUDE_REVIEW/league-system/simulations/research-scale-swap-run-all.sh
# én kørsel:
artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-scale-swap-run.ts --bundle --platform=node --outfile=/var/tmp/fci-r3/swap-run.cjs
node /var/tmp/fci-r3/swap-run.cjs balanced active 0 6000 combo
```

**CPU:** ca. 10–25 s pr. 100 t-kørsel og 100–265 s pr. 1.000 t-kørsel. Hele sættet er ca. 110 kørsler (`xargs -P 4`), i alt ca. 25–30 min på 4 kerner.
