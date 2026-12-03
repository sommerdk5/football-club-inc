# 01 – Spildesign og fastholdelse: Klubbens samlede ligasystem

Rolle: Game Designer + Player Retention. Kun analyse og design. Ingen eksisterende fil er ændret.
Mine egne filer: denne rapport og `simulations/design-league-*.ts`, `simulations/design-format-keeper.ts`
med tilhørende `*.out.txt`. Alle tal markeret "målt" kommer fra kørsler, jeg selv har lavet (kommandoer i §12).
Alt andet er designforslag eller vurderinger og er markeret som sådan.

Grundlag: ejerens brief (`00-ejerens-brief.md`), `game/config.ts`, `engine.ts`, `sim.ts`, `offices.ts`,
`app/(tabs)/*.tsx`, `components/FirstSteps.tsx`, tidligere analyser `02`, `03`, `05`, `10`, `12` og
`.agents/memory/gameplay-principles.md`, `balance.md`, `offline-principles.md`. Kampmotor-specialistens
prototype (`prototype/league.ts`) og kalibrering (`simulations/engine-out/calibration.md`) er læst og
afstemt (se §14). `02-match-engine.md` fandtes ikke, da rapporten blev skrevet.

**Bemærk:** `gameplay-principles.md` siger i dag, at *kun seniorholdet må spille ligakampe*. Briefen
(3. dec. 2026) erstatter dette. Hukommelsesfilen bør opdateres, når ejeren har godkendt designet.

---

## 0. Allerede besluttet af ejeren (faste krav i dette design)

| # | Beslutning | Konsekvens i designet |
|---|---|---|
| E1 | Kampformater: **Children 5v5, Youth 8v8, Talent/Academy/Senior 11v11** | Minimumsantal = format (5/8/11/11/11). Ingen "short-handed"-kampe. |
| E2 | Et hold, der ikke kan stille fuldt format, **taber kampen (walkover 0–3)**. Kampen springes ikke over. | Forfeit-regler §3.4, herunder samspil med auto-hold og forfremmelse midt i sæsonen. Seniorens "liga på pause under 11" skal afstemmes (§3.5 – ejerbeslutning B6). |
| E3 | Hver afdeling skal føles som sin egen enhed: **stillingen vises på afdelingens egen side** (fx Youth-siden), ikke kun i en central ligaskærm. | UI-struktur §9. League-fanen bliver kampdagsoverblik på tværs. |

---

## 1. Sammenfatning – anbefalinger

1. **Én fælles klubsæson for alle ligaer**, en kampdag hver 5. aktive minut (uændret), **6 hold pr. gruppe,
   dobbelt-turnering = 10 kampdage = 50 minutters sæson**. Første sæsonfinale kommer dermed inden for den
   første time. Alternativ: 8 hold / 14 kampdage / 70 min (kampmotorprototypens standard), som giver
   mindre held, men sæsonfinalen først efter 70 min.
2. **Divisioner 5 / 10 / 10 / 10 / 20 beholdes** (ejerens forslag), med flade stiger for ungdom.
   Ungdomsholdenes styrke er naturligt loftsbegrænset (spillere skal videre ved niveau 3/6/10/15).
   Derfor bliver en ungdomsdivision en ærlig måling af, hvor meget klubben satser på den afdeling.
   Det giver også naturligt en grænse for oprykning hver sæson.
3. **Første kamp efter 5:00 minutter** med de 5 startspillere (Children 5v5, uden investering).
   I dag kommer første kamp efter 135–191 aktive minutter (02-game-design). Første oprykningschance
   kommer efter 50 min, og 3 afdelinger spiller ligakampe inden minut 60 (målt med en format-bevidst politik).
4. **Egne hold mødes aldrig.** Det følger kampmotorprototypens regel: højst ét eget hold pr. division
   over bunden, og B kan aldrig ligge over A. I bunddivisionen spiller hvert eget hold i sin egen
   parallelle gruppe. Spillerne fordeles automatisk, så de bedste spiller på holdet i den højeste
   division. Uden manuel holdopstilling er der intet at manipulere.
5. **Nye hold registreres kun ved sæsonstart og kun med fuldt format.** Indtil da spiller de
   træningskampe uden tabel og uden præmie. **Senior-debut** spiller pre-season-kampe *med* den
   nuværende kampdagsøkonomi, så ingen venter op til 50 min på indtægt.
6. **Dilemmaet "behold/forfrem/sælg" opstår af tre mekanikker:** en fælles kapacitet (en plads brugt på
   en ungdomsstjerne er en plads, seniorholdet ikke får), ratingloft i afdelingen og tidsbegrænsede
   salgstilbud på "Ready"-spillere. Alle tre vises med tal før valget.
7. **Ingen penge pr. ungdomskamp.** Belønninger i ungdomsligaer gives pr. afdeling (kun afdelingens
   bedst placerede hold), ikke pr. hold. Det fjerner gevinsten ved at oprette mange hold.
8. **Efter Division 1:** Pyramid Crown (alle fem afdelinger vinder Division 1 samme sæson),
   klubrangering, rekorder og derefter turneringer i rækkefølgen pokal → kontinental → VM for klubhold (§8).

---

## 2. Ligastruktur

### 2.1 Divisioner pr. liga

| Liga | Afdeling | Divisioner (anbefalet) | Format | Fiktive grupper pr. division |
|---|---|---:|---|---|
| Local League | Children | **5** | 5v5 | 1 (bund: én parallel gruppe pr. eget hold) |
| Youth League | Youth | **10** | 8v8 | 1 (bund: parallelle) |
| Talent League | Talent | **10** | 11v11 | 1 (bund: parallelle) |
| Academy League | Academy | **10** | 11v11 | 1 (bund: parallelle) |
| Professional League | Senior | **20** (uændret) | 11v11 | 1 |

**Vurdering af 5/10/10/10/20 mod alternativer.** Målt med `design-league-format.ts` (B): et hold med fast
styrke på en stige med 6 hold pr. division og 1 op/1 ned:

| Stige | Styrke = 0,8 × topniveau | Styrke = 1,0 × top | Styrke = 1,2 × top |
|---|---|---|---|
| 5 div, trin 1,15 | slutter i div 2,4; når D1 i 52 % af forløb (gns. sæson 23,5) | div 1,2; D1 100 % (sæson 10,0) | D1 100 % (sæson 5,9) |
| 10 div, trin 1,10 | div 3,0; D1 13 % | div 1,4; D1 97 % (sæson 19,9) | D1 100 % (sæson 12,7) |
| 10 div, trin 1,15 | div 2,4; D1 41 % | div 1,2; D1 100 % (sæson 15,6) | D1 100 % (sæson 11,1) |
| 8 div, trin 1,15 | div 2,4; D1 51 % | div 1,3; D1 100 % (sæson 14,2) | D1 100 % (sæson 9,2) |

Konklusioner:
- **Et loftsbegrænset hold falder til ro i "sin" division.** Ligaen bliver en måling af afdelingens
  kvalitet, og der kommer ikke en evig rutsjebane opad. Det opfylder kravet om, at "oprykning hver
  sæson ikke må være en selvfølge". Målt (C): selv et hold, der vokser 35 % pr. sæson, rykker kun op 9
  sæsoner i træk i 0,3 % af forløbene. Den gennemsnitligt længste stime er 5,7.
- **5 divisioner til Children** passer til, at Children-ratingen kun spænder over niveau 1–3. Flere trin
  ville kræve kunstigt små forskelle mellem divisionerne.
- **10 divisioner til Youth/Talent/Academy** giver hver afdeling 9 oprykningsøjeblikke (fejringer) og et
  mellemlangt mål på 10–20 timer for en fokuseret klub (ved 50 min/sæson). Med 8 divisioner bliver
  mellemmålet ~20 % kortere. Det er alternativet, hvis økonomi- eller langtidsanalysen viser, at
  ungdomsligaerne bliver en for lang tjekliste.
- **20 divisioner til Senior** beholdes. Den er den kommercielle motor, og `moneyMult` og
  balancemålene (Div 1 omkring sæson 25–30) hænger på antallet. Et andet antal ville kræve ny
  økonomikalibrering og migration af gemte seniorplaceringer.

### 2.2 Hold pr. division og sæsonlængde

| Variant | Kampdage | Min/sæson | P(mester) ved styrke = 1,2 × median* | P(sidst) ved 1,0* | Fiktive pladser (alle 55 div.) |
|---|---:|---:|---:|---:|---:|
| **6 hold (anbefalet)** | 10 | **50** | 26 % | 7 % | 275 |
| 8 hold (prototypens standard) | 14 | 70 | 22 % | 3 % | 385 |
| 10 hold | 18 | 90 | 20 % | 2 % | 495 |
| 7 hold (i dag) | 12 | 60 | – | – | – |

*Målt i `design-league-format.ts` (A) med motorens nuværende målmodel og modstanderspredning. Det
stemmer med kampmotorens kalibrering (`engine-out/calibration.md`: 29,9 % / 26,7 % ved 1,2).

**I dag kan 7 hold med 12 runder ikke give en korrekt tabel.** Et ulige antal hold betyder, at ét hold
står over hver runde. I dag spiller klubben alle 12 kampe, mens de fiktive hold får et ujævnt antal
kampe (`engine.ts:467-475`). Briefen kræver rigtige stillinger, så antallet skal være lige.

**Hvorfor 6 hold / 50 min:**
- **Første sæsonfinale (oprykning og trofæ) inden for den første time.** Det er den vigtigste ændring
  for fastholdelsen (§6).
- **Hyppigere højdepunkter.** Én sæsonfinale pr. 50 aktive minutter, i dag én pr. 60.
- **Kortere kampdagsliste.** 3 kampe pr. gruppe.
- **Kortere ventetid for nye hold.** De venter på næste sæsonstart: maks. 50 min, gennemsnit ~25 min.
- **Ulempen er mere held.** Et hold på medianniveau rykker ned i 7 % af sæsonerne mod 3 % med 8 hold. Det
  accepteres. Det giver spænding, og et lidt bedre hold er sikkert (1,1 × median: 3,6 %).
- **Senior:** 10 i stedet for 12 kampe pr. sæson. Kampdagsindtægten pr. time er uændret (stadig én
  kamp pr. 5 min). Sæsonpræmier, ældning og lønstigning kommer dog ~20 % oftere pr. time.
  **Økonomispecialisten skal genkøre balance-sweepet** (Div 1 i sæson 25–30 ≈ 21–25 aktive timer i
  stedet for 25–30).

Alternativ: 8 hold / 14 kampdage. Det er mere stabilt og tættere på "rigtig" fodbold, men sæsonfinalen
kommer først efter 70 min, og ventetiden for nye hold bliver op til 70 min. Valget er en ren
config-værdi i prototypen (`teamsPerGroup`). Se beslutning B1.

### 2.3 Fælles sæson for alle afdelinger

- **Én klubsæson** ("Season 4 · Matchday 7/10"): alle ligaer spiller runde *k* på samme kampdag og slutter
  samtidig. Det giver én samlet "Season review" med op/ned for alle hold, trofæer og rekorder.
- **Alternativ:** hver liga med sit eget sæsonur på de fælles kampdage. Nye hold kunne så starte med det
  samme, men sæsonfinalerne ville komme spredt, "Season N" ville betyde forskellige ting på hver side,
  og seniorens ældning ville løsrive sig fra klubsæsonen. Fravælges på grund af kompleksiteten foran.
- **Gemte spil:** den igangværende seniorsæson bliver klubsæson 1 i det nye system. Andre afdelinger
  registreres ved næste sæsonstart og spiller træningskampe indtil da. Senioren fortsætter sin sæson
  efter de gamle regler, indtil den slutter. Detaljer hører til migrationsspecialisten.

### 2.4 Op- og nedrykning

| Regel | Anbefaling | Begrundelse |
|---|---|---|
| Op/ned pr. gruppe | **1 op, 1 ned** | 1/6 er en reel præstation og ingen selvfølge (P(mester) 26 % ved 1,2 × median) |
| Bunddivision (indgang) | **Alternativ: 2 op** fra bunden | Nye hold kommer hurtigere op af "kælderen". Første sæson i Children føles så som en sikker succes (P(top 2) 55–73 % ved 1,2–1,3 × median). Øger flowet i de nederste divisioner. B2 |
| Modstandsstyrke | Junior: fast stige pr. division (median fra bund 1,0 til top 3,2/4,4/5,4/6,4 som i prototypen). Senior: uændret (`divisionStrength` + løft til 0,6 × egen styrke) | Junior: loftet på rating gør en ekstra "løft"-regel unødvendig. Senior: bevarer de godkendte balancemål |
| Undgå "op hver sæson" | Juniorers loftsbegrænsede rating + stige; seniorens eksisterende modstanderløft | Målt: oprykning i 9 sæsoner i træk sker kun i 0–0,3 % af forløbene (C) |
| Playoff | **Nej** (alternativ: nr. 2 spiller én playoff-kamp på kampdag 10) | Ekstra kamp, ekstra regel og ekstra UI for lidt merværdi |
| Tiebreak | Point → målforskel → scorede mål → navn (prototypen). Egne hold får ingen fordel | Gennemskueligt, ingen skjult favorisering |

### 2.5 Fiktive klubber

- **Anbefaling: en stabil pulje på ~120 fiktive klubber pr. save.** Puljen afledes deterministisk af
  `identitySeed` og gemmes derfor ikke. Hver fiktiv klub har et hold i alle fem ligaer ("Oakfield
  Athletic U14" i Youth og "Oakfield Athletic" i Professional League). Grupperne trækkes fra puljen ved
  sæsonstart.
  - *Begrundelse:* genkendelse og rivalisering ("igen Oakfield!") uden ekstra save-størrelse. 120
    rækker til de 100 seniorpladser (20 × 5). Byer × endelser skal udvides fra 24 × 10 = 240 til ca.
    40 × 10, så navnene ikke gentages for tit.
- **Let kontinuitet:** de 1–2 fiktive klubber, der rykker op eller ned sammen med dit hold, går igen i
  næste sæsons gruppe. Det kræver kun lagring af navne.
- **Alternativ (prototypens nuværende valg):** nye tilfældige navne hver sæson. Det er enklest og har
  mindst lagring, men verden føles mindre levende. Se beslutning B3.
- Fiktive klubber bruger aldrig rigtige klub- eller turneringsnavne (varemærkerisiko).

### 2.6 Mesterskaber og trofæer

| Trofæ | Hvornår | Belønning (forslag, økonomispecialist fastsætter tal) |
|---|---|---|
| Divisionstitel (fx "Local League Division 4 Champions") | Vinder af gruppe/division | Trofæ i skabet, omdømme. Lille engangsbeløb kun for afdelingens bedst placerede hold |
| Oprykning | Top 1 (bund: top 2) | Fejring, milepæl, historik |
| **Ligamester** (Division 1-titel) i hver liga | Afdelingens topniveau | Stort trofæ, Hall of Fame-indgang for holdet |
| **National Champions** (Senior Div 1) | Som i dag "Top flight" | Eksisterende milepæl bevares |
| **Double / Treble** | 2/3 afdelinger vinder deres division samme sæson | Rent prestige |
| **Pyramid Crown** | Alle fem afdelinger vinder Division 1 samme sæson | Spillets "store" langtidsmål, kun prestige og kosmetik |
| Rekorder | Største sejr, længste stime, flest point, ubesejret sæson | Historikbog (prototypen tæller allerede stimer og storsejre) |

Trofæer gemmes som tællere pr. type og division (ikke ét objekt pr. pokal), så saves forbliver små.

---

## 3. Kampformater, hold og forfeit

### 3.1 Formater og trupstørrelser (E1)

| Afdeling | Format (min. spillere) | `teamSize` (trup pr. hold, uændret) | Bænk | B-hold kan registreres ved |
|---|---:|---:|---:|---:|
| Children | 5 | 10 | 5 | 15 spillere i afdelingen |
| Youth | 8 | 15 | 7 | 23 |
| Talent | 11 | 15 | 4 | 26 |
| Academy | 11 | 20 | 9 | 31 |
| Senior | 11 | 25 (1 hold) | 14 | – (fortsat ét seniorhold) |

- **Holdstyrke** = gennemsnitlig rating for de *format* bedste spillere på holdet (rating = niveau −
  afdelingens indgangsniveau + 1, med loft ved afdelingens loft) × træningskvalitet. Det er
  prototypens `teamStrength`. Bænken giver ingen styrke, men gør holdet robust mod forfeit, når
  spillere forfremmes.
- **Children-holdet med de 5 startspillere kan spille fra minut 0** uden investering (E1, brief §4).

### 3.2 Automatisk hold → ligahold (A/B/C)

- **Det eksisterende autoholdsystem bevares:** et nyt hold oprettes gratis, når afdelingen overstiger
  `teamSize`, og juniorhold nedlægges aldrig (`organizeTeams`). Det er ligaregistreringen, der er ny.
- **Fordeling (ny, automatisk):** spillerne sorteres efter niveau og fyldes på holdene i rækkefølge efter
  division. Holdet i den højeste division får de bedste (prototypens `allocate`). Fordelingen genberegnes
  før hver kampdag. Konsekvens: **kun afdelingens nederste hold kan mangle spillere**, og A-holdet er
  altid det stærkeste.
  - *Ændring fra i dag:* `organizeTeams` fordeler i dag efter rækkefølgen i arrayet, og det har ingen
    spilmæssig effekt i dag. Holdene bliver omrokeret ved første load. Det er harmløst, men skal nævnes i
    release-noten.
- **Holdidentitet = holdpladsen** (Children A, B …) med stabilt id (`dept:index`), egen division og egen
  historik. Spillere skifter hold, og det er pladsen, der har historikken. Spillerens egen karriere spores
  via spiller-id (historiebogens ansvar).
- **Nye hold starter i laveste division** (brief §3) og registreres **kun ved sæsonstart og kun, hvis de
  kan stille fuldt format**. Indtil da spiller de træningskampe (§3.3).
- **Loft over registrerede hold:** maks. **3 ligahold pr. juniorafdeling (A–C)**. Hold D+ er
  "udviklingsgrupper": de træner og betaler kontingent, men spiller ikke. *Begrundelse:* målt hos
  økonomispecialisten (`03`, 3.1) har store klubber op til 97 Children (10 hold) og 155 Academy (8 hold).
  Uden loft bliver kampdagslisten 20–30 linjer. Med loftet er det maks. 3+3+3+3+1 = 13 resultater pr.
  kampdag. Alternativ: intet loft. Se beslutning B4.

### 3.3 Træningskampe (før registrering)

- Hold, der kan stille fuldt format, men ikke er registreret endnu, spiller én **træningskamp** på hver
  kampdag mod en tilfældig modstander på bunddivisionens niveau. Der er ingen tabel, ingen point, ingen
  penge og ingen reklame. Resultatet står i kampdagslisten som "Friendly".
- Prototypen har allerede `friendlies: true`.
- **Senior pre-season:** når senioren bliver ligaberettiget midt i en sæson, spiller den
  pre-season-kampe mod næste sæsons modstandere. Kampene har **den nuværende kampdagsøkonomi**
  (billetter, varer, fans), så indtjeningen starter på samme tidspunkt som i dag, og reklametakten tæller
  dem som seniorkampe som i dag. Dermed ændres hverken økonomi eller reklamefrekvens. *Begrundelse:*
  med en fælles sæson skulle senioren ellers vente op til 50 min på sin første indtægt, lige på spillets
  mest kritiske frafaldspunkt (05, R-3).

### 3.4 Forfeit-regler (E2)

| Situation | Regel |
|---|---|
| Registreret hold har færre end format på kampdagen | **Walkover 0–3** (prototypens `forfeitGoals: 3`). Tæller som nederlag i tabel, form og historik, markeret "W/O" |
| Begge hold kan ikke stille | Begge registreres som 0–3-nederlag (prototypen) – kan kun ske i fremtidige interne turneringer |
| Hold kan ikke stille ved sæsonstart | **Registreres ikke / trækkes ud.** Historikken beholdes, og holdet starter senere i bunden igen. Ingen forfeits en hel sæson. *Afvigelse fra prototypen, som kun trækker et hold ud ved 0 spillere* (B5) |
| Spiller forfremmes midt i sæsonen | Spilleren er straks til rådighed i den nye afdeling fra næste kampdag. Den automatiske fordeling fylder A-holdet først, så det er det nederste hold, der kan miste format |
| Auto-hold oprettes midt i sæsonen (fx Children nr. 11 → Children B med 1 spiller) | Holdet er ikke registreret og kan derfor ikke forfeite. Det spiller træningskampe, når det har 5 |
| Kapacitetsoverskridelse | Ingen forfeit på grund af kapacitet. Den eksisterende regel (laveste spiller forlader klubben efter kampdagen) gælder fortsat |

**Gennemsigtighed før forfeit:** "Next matchday"-kortet viser en rød linje, *før* nedtællingen slutter,
fx "Youth B 7/8 – will lose by walkover". Forfremmelsesknappen viser konsekvensen før bekræftelse, fx
"Promote 2 → Youth B drops to 6/8 (walkover)". Spilleren må aldrig blive overrasket af et 0–3.

**Målt risiko (vigtigt for balance og UX):** motorens nuværende autopilot forfremmer alle klar-spillere
med det samme (`design-league-timeline.ts`). Med de nye formater ville:
- Youth **aldrig** nå 8 spillere i de første 300 min (14/14 kampdage under format).
- Children være tom efter ~60 min, fordi den fælles kapacitet fyldes af de højere afdelinger.
- Med den nuværende array-fordeling have mindst ét ikke-tomt hold under format i 19/27 (Talent) og
  30/53 (Academy) kampdage.

Den format-bevidste politik (`design-format-keeper.ts`) forfremmer kun overskud ud over formatet. Den
stillede fuldt A-hold på 72/68/65/61/53 af 72 kampdage og blev **ligaberettiget som senior efter 101
min mod 186,5 min for autopiloten** (begge målt, samme seed; førtiligaforløbet er deterministisk).
Fortolkning: at holde fuldt format i hver afdeling koster ikke tid til senioren, og det kan endda gøre
den hurtigere, fordi kontingentbetalende juniorer bliver i klubben (jf. kontingentparadokset, 02
GD-2). Forbehold: politikken er simpel og ikke et menneske, og den sluttede med præcis 11 seniorer.
**Konsekvens for balance:** `sim.ts`-autopiloten skal lære formatreglen, ellers måler balance-sweeps
en spiller, der forfeiter hele ungdomsligaen.

### 3.5 Seniorens "liga på pause under 11" (skal afstemmes – B6)

I dag gælder: ingen kampe uden 11 seniorer, nok kapacitet og stadion. Sæsonen fryser, og frosne seniorer
ældes aldrig (03 F3: soft-lock-motor). Ejeren har nu besluttet forfeit for hold, der ikke kan stille.

**Anbefaling:**
1. **Første registrering kræver fortsat** 11 seniorer + stadion + kapacitet. Det er ejerens tidligere
   godkendte krav og beskytter starten.
2. **Efter registrering: forfeit i stedet for pause.** Under 11 betyder W/O 0–3. Sæsonen går videre,
   seniorerne ældes og går på pension, og soft-lock-mekanismen "frosne seniorer ældes ikke" forsvinder.
   Dermed løses også 02 GD-5 (frossen liga kaldt "historisk").
3. **Økonomi ved senior-forfeit:** ingen kamp, ingen billetindtægt, ingen fan-ændring, intet varesalg.
   Rengøring, løn og drift løber videre som i dag. Det er en stærk, synlig motivation, men ikke en ny
   straf ud over den manglende indtægt.
4. **Kapacitetsoverskridelse stopper ikke længere seniorkampe.** Den blokerer fortsat træning og
   forfremmelse. Den eksisterende "spiller forlader klubben"-regel rydder op.

**Alternativer:**
- (a) Behold pausen for senior og indfør forfeit kun for juniorer. Det er mindst ændring, men
  inkonsistent, og soft-lock-problemet består.
- (b) **Automatisk nødindkaldelse**: mangler senioren spillere, stiller de bedste Academy-spillere som
  gæster, maks. 3, uden forfremmelse. Det fjerner de fleste senior-forfeits. Det er realistisk og fuldt
  automatisk, men tilføjer en regel og kan svække Academy samme kampdag. Kan kombineres med anbefalingen.

---

## 4. Flere egne hold i samme liga

| Mulighed | Kampafvikling | Manipulation | Kompleksitet foran | Vurdering |
|---|---|---|---|---|
| (1) **Forbyd: B altid mindst én division under A** | Ren | Ingen | Lav, men nye hold kan ikke starte i bunden, når A også er der | Strider mod "nye hold starter i laveste division" |
| (2) **Reserveregel + parallelle bundgrupper (anbefalet)** | Ren. Egne hold mødes aldrig | Ingen | Lav: "Dine hold møder aldrig hinanden. Et B-hold kan ikke rykke op over A." | **Anbefales.** Svarer til prototypens `maxClubPerGroup: 1`, `maxClubPerDivision: 1` |
| (3) Tillad samme gruppe, spil internt normalt ("Club derby") | Ren | Lav, når fordelingen er automatisk. Interne kampe er nulsum for klubben | Middel: halvdelen af en bundgruppe kan være egne hold | Mærkeligt, og interne point føles meningsløse |
| (4) Tillad samme gruppe, men planlæg aldrig mod hinanden | Brudt turnering (ulige antal kampe) | Lav | Middel–høj | Fravælges: tabellen bliver ukorrekt |
| (5) Intern kamp tæller som uafgjort | Ren, men kunstig | Kan udnyttes, hvis uafgjort er bedre end forventet resultat | Middel | Fravælges |

**Anbefaling (2) i detaljer:**
- Over bunden må hver division højst have ét eget hold pr. afdeling. I bunddivisionen spiller hvert
  eget hold i sin egen parallelle gruppe. Fiktive hold genereres gratis, så der er ingen ekstra
  lagring ud over én gruppe pr. eget hold.
- Vinder B sin gruppe, men A ligger i divisionen lige over, bliver B **"blocked"** og bliver i sin
  division. Oprykningspladsen går ikke videre til et fiktivt hold, så tabellens øvrige hold påvirkes ikke.
  Det vises som "Finished 1st – promotion blocked: Children A plays in Division 3", og det tæller i
  historikken.
- Rykker A ned i B's division, flyttes B én ned ("moved down: a stronger sibling took its place").
  Kaskaden håndteres i prototypen (`resolveDivisionCaps`).
- **Manipulation:** der er ingen holdopstilling, og fordelingen er bedste-først efter division. Man kan
  derfor ikke stable et B-hold eller tabe en kamp med vilje. Den eneste påvirkning er at sælge eller
  forfremme spillere, og det rammer altid det nederste hold først og er synligt før valget.

---

## 5. Holdstyrke og strategiske dilemmaer

### 5.1 Gennemskuelig holdstyrke (ingen opstilling, ingen taktik)

Kampmotorspecialisten ejer den eksakte formel og simuleringerne (prototypens `teamStrength`/`boost`).
Spildesignets krav, som prototypen opfylder:

| Faktor | Hvad spilleren påvirker | Vægt (prototype) | Vises som |
|---|---|---|---|
| **Spillere** | Træning og om spillere beholdes eller forfremmes | Hovedfaktor: rating 1 til loft (Children 1–3, Youth 1–4, Talent 1–5, Academy 1–6, Senior åben) | "Squad 2,6" |
| **Trænere** | Trænerkapacitet ud over behov | +0–15 % | "Coaching +8 %" |
| **Faciliteter og udstyr** | Bane, klubhus, udstyr ud over behov | +0–15 % | "Facilities +4 %" |
| Held | – | Poisson-mål | "Favourite / Even / Underdog" mod næste modstander |

Designkrav:
- **Spillerkvalitet skal veje mest**, cirka 75 % af den mulige variation, så "byg spillere" forbliver
  kernen. Trænere og faciliteter er justering, ikke en genvej. Køb af Club Cash giver dermed højst
  hurtigere træning (forspring), ikke en garanteret sejr.
- Prototypens boost bruger *overskud* af trænere og udstyr i forhold til truppen. Det giver de i dag
  "døde" køb (03 F6: ekstra trænere uden kapacitetsbehov) en funktion. Lønnen på 0,25/min pr. træner er
  den naturlige modvægt.
- Én samlet **"Team rating"** pr. hold med en tre-linjers opdeling på holdsiden. Ingen skjulte
  modifikatorer.
- **Senior:** `clubStrength` (top-11, gennemsnit × √(n/11)) bør bevares, og boostet påføres eventuelt.
  Det kræver dog ny kalibrering af balancemålene. Kampmotorspecialisten anbefaler.
- **Fremtidig mulighed (B8):** "Head coach" pr. afdeling (køb og niveau) som afdelingsspecifikt håndtag,
  så strategierne "Children/Youth-fokus" og "Elite-akademi" får et andet håndtag end træning. Tilføjer en
  købsstige pr. afdeling. Anbefales først efter første version.

### 5.2 Dilemmaet: Youth A fører med to kampe tilbage, stjernen er klar til Talent

Med den nuværende motor er dilemmaet **ikke ægte**. At beholde koster intet (træning er ikke tidsbundet,
og Youth-kontingentet på $3 er højere end Talents $2). En forfremmet spiller er desuden den *svageste*
i den nye afdeling (rating 1). Tre mekanikker gør det ægte:

| Valg | Fordel | Ulempe | Vises før valget |
|---|---|---|---|
| **Behold** | Youth A beholder sin rating 4-spiller. Fx 1,3 × median i stedet for 1,15 betyder P(sejr) i de sidste to kampe ~45 % → ~40 % (kampmotoren fastsætter tallene) | Optager en **fælles kapacitetsplads**, som ikke bliver til en senior (kapacitet er klubbens knappe ressource). Kan ikke trænes videre. Salgstilbuddet udløber | "Youth A title chance 78 % → 71 % without him" |
| **Forfrem** | Fylder Talent B op til format (undgår W/O), og spilleren kan trænes videre mod Senior | Youth A svækkes nu. I Talent er han rating 1 | "Talent B 10/11 → 11/11 (no walkover)" |
| **Sælg** | Kontant beløb **nu**. Tilbuddet udløber efter 3 kampdage, så det skal besluttes midt i titelkampen | Mister både titelchance og fremtidig senior | "Oakfield City offer $X · expires after Matchday 9" |

**Salgstilbud på ungdomsspillere** (ny, kræver økonomi-godkendelse – B7):
- Kun for spillere ved loftet ("Ready").
- Maks. 1 tilbud pr. afdeling pr. sæson.
- Værdien ≈ 50–120 % af spillerens samlede træningsomkostning × en faktor for afdelingens bedste
  division (højere division = mere udstillingsværdi).
- Dermed giver salg kun overskud for en klub, der *også* lykkes sportsligt, og der er ingen
  pengemaskine via "rekruttér, træn, sælg".
- Juniorer har i dag 0 i salgsværdi (`saleValue`). Ændringen er ny økonomi.

**Valgfri regel "Overage"** (B9): en spiller, der har stået ved loftet en hel sæson uden at blive
forfremmet, tæller ikke med i afdelingens liga næste sæson ("too old for Youth"). Det forhindrer en
permanent "hold alle ved loftet"-strategi i juniorligaerne uden at tvinge forfremmelse. Anbefales kun,
hvis økonomisimuleringerne viser, at det at holde spillere ved loftet dominerer.

### 5.3 Seks strategier – designede veje (økonomispecialisten simulerer tallene)

| Strategi | Kapacitet bruges på | Typisk resultat (designmål) | Gevinst |
|---|---|---|---|
| Børne- og ungdomsfokus | Mange Children/Youth ved loftet, trænere/udstyr | Children og Youth i top 3 div. Senior langsommere | Trofæer, omdømme, kontingent |
| Talentfabrik | Høj gennemstrømning, salg af "Ready"-spillere | Mellemdivisioner overalt | Salgsindtægt (B7) |
| Eliteakademi | Academy ved loftet, maks. boost | Academy Div 1–2. Senior får stærke 15'ere | Akademititler, hurtig seniorudskiftning |
| Seniorfokus | Kun format-minimum i juniorer | Junior i midten/bunden, Senior hurtigst | Kampdagsøkonomi |
| Kommerciel klub | Stadion, kontorer, minimum sport | Senior midt i rækken | Penge/time |
| Balanceret | Format + lille bænk overalt | Alle afdelinger stabile | Pyramid Crown-muligheden på lang sigt |

---

## 6. De første 5/15/30/60 minutter

**Grundlag:** aktive minutter, målt med den format-bevidste politik (`design-format-keeper.ts`) og
motorens nuværende førtiligaforløb (deterministisk). Kamptider følger af kadencen på 5 min. Ligafakta
(placeringer) er designforventninger, ikke målinger.

| Tid | I dag (02-game-design) | Nyt system |
|---|---|---|
| 0:00 | "Found your club". Liga låst: "0/11 Senior" | Children A er registreret i **Local League Division 5**. Kortet "MATCHDAY 1 · 4:59" vises med de 5 modstandere |
| 0–5 min | Kapacitet, rekrutter, træn. Ingen kamp | Det samme, men hver træning ændrer synligt "Team rating" og "Favourite/Underdog" før kampen |
| **5:00** | – | **Første kamp.** Milepæle: first match, first goal, first win (rating 2 mod median 1,0 → klar favorit) |
| 10 min | Youth åbnes | Youth åbnes. MD2. Tabellen viser "1st" |
| 15 min | 9/6/0/0/0 spillere | MD3. Youth 6/8: "2 players to your first Youth match" |
| 20,7 min | – | **Youth A kan stille 8** → træningskamp fra MD5 (25:00) |
| 30 min | Talent åbnet; ingen kamp | MD6. Children-titelræs. Youth spiller træningskampe |
| 39,8 min | – | Talent A kan stille 11 → træningskamp |
| **50 min** | – | **Første sæsonfinale:** Children-titel/oprykning (bund: top 2 med B2). Season review med trofæ. Youth A og Talent A registreres i division 10 |
| 55,2 min | Academy åbnet (37,8) | Academy A kan stille 11 → træningskamp |
| 60 min | Første kamp er stadig 75–130 min væk | **3 ligatabeller live** (Children, Youth, Talent), 12 kampdage spillet |
| 98–101 min | – | 11 seniorer + stadion → **Senior pre-season-kampe med kampdagsindtægt** fra næste kampdag |
| 100 min | – | Sæson 3: Academy A registreres. Senior registreres, hvis berettiget ved sæsonstart, ellers ved 150 |
| 135–191 min | Første kamp nogensinde | Senioren har allerede spillet |

Forbehold: politikken når senior-berettigelse efter 101 min. Autopiloten er langsommere (186,5 min), og
FirstSteps-følgeren fra 02 er ved 134,7 min. Et menneske ligger sandsynligvis mellem 100 og 190 min. I
alle tilfælde er der ligakampe og mindst én sæsonfinale undervejs.

**Nye milepæle i de første 30–60 min** (prestige og små beløb, tallene fastsættes af økonomispecialisten):
first match, first goal, first win, first clean sheet, top of the table, 3 wins in a row, first Youth
match, first league title, first promotion, "Every department plays" (alle fem afdelinger i liga
samme sæson).

**FirstSteps-guiden** omskrives fra "Road to league football" til "Your first season": træn → vind første
kamp → åbn Youth → stil 8 i Youth → afslut sæson 1. Det seniorrettede forløb (stadion, 11 seniorer)
bliver anden del.

---

## 7. Økonomi- og reklamegrænser (designkrav til de andre specialister)

- **Ingen indtægt pr. ungdomskamp eller pr. hold.** Belønninger i ungdomsligaerne udbetales pr.
  afdeling, og kun for afdelingens bedst placerede hold. B- og C-hold får trofæer og historik, men ikke
  penge. Det fjerner incitamentet til at oprette mange hold.
- Senior er fortsat den eneste kampdagsøkonomi. Pre-season-kampe har samme økonomi som i dag (§3.3).
- **Reklamer:** ingen interstitial efter rene juniorkampdage og ingen reklame mellem resultaterne.
  Seniortællingen er uændret ("hver 2. seniorkamp"). Konsekvens: **0 interstitials før senioren spiller**,
  præcis som i dag, selv om spilleren nu ser 20–35 kampdage før senioren. Frekvensen ændres ikke.
- Offline: ingen kampe offline (uændret princip). Ligaerne venter på spilleren.

---

## 8. Langsigtede ambitioner efter Division 1 (køreplan, ikke implementering)

| Fase | Indhold | Mål for spilleren | Afhænger af |
|---|---|---|---|
| **L0 (med ligasystemet)** | Junior Div 1-titler, Double/Treble, **Pyramid Crown**, rekorder, klubrangering | Mål efter senior Div 1, der kræver hele klubben (balanceret strategi) | Ligaer + historiebog |
| L1 | **Klubrangering**: point for hver afdelings division og titler i de seneste 5 sæsoner → "Club Ranking #37 of 120". Rangeringen bestemmer adgang til turneringer | Én samlet skala, som alle seks strategier kan klatre ad | Fiktiv klubpulje (§2.5) |
| L2 | **Turneringer på de fælles kampdage**: Lokal børneturnering (sæsonslut, top-2 Children Div 1–2), Ungdomspokal (Youth), Talentturnering, Akademimesterskab (Div 1-vindere), **National Cup** (Senior, alle divisioner, knockout på kampdag 3/6/9) | Midtsæsondrama og "giant killing" | Turneringsmodul med egen RNG (10-innovation §3) |
| L3 | **Kontinental turnering** (Senior Div 1 top 2) og "Continental Youth Cup" (Academy Div 1-mester) | Division 1 bliver en startlinje | L2 |
| L4 | **VM for klubhold** (kontinentalmester) | Spillets topmål | L3 |

Principper:
- Turneringskampe spilles som ekstra linjer på samme kampdag. De giver ikke ekstra spilletid og ingen
  ekstra interstitials.
- Præmier er engangsbeløb (påvirker ikke Club Cash-referenceraten) og primært prestige.
- Adgang optjenes sportsligt, aldrig ved køb.

---

## 9. UI-konsekvenser (til UX-specialisten)

- **Afdelingsside (E3):** hver afdeling har sin egen side med holdkort (A/B/C), egen tabel for hvert hold
  med op- og nedrykningsfarver, form (W/D/L), næste modstander og "Team rating"-opdeling.
  Forfremmelses- og salgsdilemmaet vises her (§5.2).
- **League-fanen = kampdag:** "MATCHDAY 8" med nedtælling, samlet resultatliste grupperet pr. afdeling
  (sammenfoldet til "Children 2W 1D" med tryk-for-detaljer), advarsler før kampdagen (forfeit-risiko)
  og seneste trofæer.
- **Season review** ved hver sæsonfinale: én skærm med alle op- og nedrykninger, trofæer og rekorder.
  Ingen popup-kæde.
- Klubkortet (`Grounds`) kan vise kampdagen visuelt (børn på banen ved Children-kampe). Det er en
  visuel opgave, ikke en mekanik.

---

## 10. Fastholdelse

### 10.1 Sessionsløkke med fælles kampdag

```
[Kampdag hvert 5. min] → resultatliste (3 sek. at overskue) → tryk ind på et hold → handling:
  træn / forfrem / sælg / udvid kapacitet → "Next matchday"-kort viser risiko og chance → ny kampdag
[Hver 10. kampdag] → Season review: op/ned, trofæer → ny sæson med nye grupper
```

- **Mikroløkke (5 min):** altid et resultat og ofte en tabelændring. Før senior var der i dag intet.
- **Mellemløkke (50 min):** sæsonfinale med op/ned i op til fem ligaer.
- **Makroløkke (timer–uger):** divisionsrejser i fem ligaer, klubrangering, Pyramid Crown, turneringer.

### 10.2 Tilbagevendingsudløsere

| Udløser | Nyt? | Bemærkning |
|---|---|---|
| "Matchday 23 is ready – Children A plays for the title" | Ny, i Welcome back-kortet | Kampe venter offline. Det er en fordel: "du går aldrig glip af en kamp" |
| Sæsonfinale om N kampdage | Ny | Konkret og kortsigtet mål for næste session |
| Udløbende salgstilbud (B7) | Ny | Måles i kampdage, ikke vægtid. Kan derfor ikke "gå tabt" offline |
| Lokale notifikationer (opt-in) | Kræver ejergodkendelse (05 b1) | Fx "Offline cap reached – your season resumes at Matchday 8" |
| Offline-indtjening (2 t-loft) | Uændret | – |

### 10.3 Frafaldspunkter i det nye system

| # | Hvornår | Risiko | Afbødning |
|---|---|---|---|
| C1 | 0–5 min | Venter på første kamp | Synlig nedtælling. Træning ændrer "Team rating" live |
| C2 | 10–40 min | Youth/Talent mangler spillere til formatet | "x/8 to your first Youth match". Træningskampe så snart formatet er nået |
| C3 | 50 min | Første sæson uden oprykning | 2 op fra bunden (B2) giver P(top 2) 55–73 % ved 1,2–1,3 × median |
| C4 | Ved forfremmelse | Uventet walkover | Forhåndsadvarsel i knap og kampdagskort (§3.4) |
| C5 | 100–190 min | Seniorens økonomiske dal (02 GD-1) | Uændret problem. Kræver økonomifix. Ligaerne giver dog indhold i ventetiden |
| C6 | 5–40 t | Juniorhold "fast" i en division | Vis hvorfor: "Youth A rating 2,9 – Division 4 median 3,1. Raise: keep Ready players, coaching +x %" |
| C7 | Store klubber | Lange kampdagslister og mange notifikationer | Loft på 3 ligahold pr. afdeling. Sammenfoldet liste. Advarsler én gang pr. sæson pr. type |
| C8 | Efter senior Div 1 | Intet mål (i dag kritisk) | Pyramid Crown, klubrangering, turneringer (§8) |

---

## 11. Risici og åbne punkter

- **Balance:** sæsonlængde (50 min) og ny holdfordeling kræver nyt seniorsweep (`engine.check.ts`), og
  `sim.ts`-autopiloten skal kende formatreglen (§3.4).
- **Kontingentparadokset (02 GD-2)** forstærkes, hvis juniorhold belønnes for at holde spillere.
  Økonomispecialisten bør vurdere en kontingentkurve, der ikke falder.
- **Determinisme:** ligaerne skal bruge egen RNG (prototypen gør det), så motorens golden tests og
  seniorudfald ikke forskydes.
- **Seniorens forfeit-regel (B6)** ændrer en godkendt regel og en save-adfærd (pauserede ligaer går
  videre). Migrationsspecialisten skal tage stilling til saves, der står på pause.

---

## 12. Kørsler (alle kørt af mig, fra worktree-roden `/home/user/fci-league`)

```bash
E=artifacts/api-server/node_modules/.bin/esbuild; D=CLAUDE_REVIEW/league-system/simulations
$E $D/design-league-format.ts   --bundle --platform=node --outfile=/tmp/lf.cjs --log-level=warning && node /tmp/lf.cjs
$E $D/design-league-timeline.ts --bundle --platform=node --outfile=/tmp/lt.cjs --log-level=warning && node /tmp/lt.cjs 300
$E $D/design-format-keeper.ts   --bundle --platform=node --outfile=/tmp/fk.cjs --log-level=warning && node /tmp/fk.cjs 360
```

Output er gemt i `design-league-format.out.txt`, `design-league-timeline.out.txt` og
`design-format-keeper.out.txt`.

- `design-league-format.ts`: selvstændig og genbruger kun motorens målmodel. Kørsler: 4.000 sæsoner pr.
  celle (A) og 400 forløb × 40 sæsoner (B, C). Kørselstid ~7 s.
- De to andre bruger den **nuværende** motor og autopilot uændret. Der findes endnu ingen ligakode i
  motoren, så de måler trupflow og ikke ligaresultater.
- `design-league-timeline` er også kørt med seed 1712345678901 med identisk resultat
  (førtiligaforløbet er deterministisk).
- **Ikke kørt:** ingen tests i repoet, ingen app/UI og ingen kørsel af prototypens `league.check.ts`.
  Den tilhører kampmotorspecialisten.

---

## 13. Beslutninger til ejeren

| # | Beslutning | Anbefaling | Alternativer | Konsekvens |
|---|---|---|---|---|
| B1 | Hold pr. gruppe / sæsonlængde | **6 hold, 10 kampdage, 50 min, én fælles klubsæson** | 8 hold/14/70 min (prototypens standard, mindre held). Ligaer med eget sæsonur | Første sæsonfinale i første time. Senior: 10 kampe/sæson → nyt balance-sweep (Div 1-mål i timer ~21–25 t) |
| B2 | Oprykning fra bunddivisionen | **2 op fra bunden, ellers 1 op/1 ned** | 1 op overalt (prototypen). Playoff for nr. 2 | Sikrere første succes og hurtigere ud af kælderen. Lidt mere flow i bunden |
| B3 | Fiktive klubber | **Stabil pulje på ~120 klubber afledt af seed + let kontinuitet** | Nye tilfældige navne hver sæson (prototypen) | Rivalisering og genkendelse. Næsten ingen lagring. Navnelisten skal udvides |
| B4 | Ligahold pr. juniorafdeling | **Maks. 3 (A–C)**, resten er udviklingsgrupper | Intet loft. Loft = antal divisioner | Overskuelige kampdage (maks. 13 resultater). Store klubber har hold uden kampe |
| B5 | Hold under format ved sæsonstart | **Registreres ikke / trækkes ud, starter senere i bunden** | Spiller hele sæsonen med W/O (prototypen ved 1+ spillere). Beholder pladsen én sæson | Ingen sæsoner fulde af 0–3. Klubben mister divisionen |
| B6 | Senior under 11 efter registrering | **Forfeit 0–3 (ingen kampdagsindtægt), sæsonen fortsætter, kapacitet stopper ikke kampe** | (a) Behold pausen for senior. (b) Forfeit + automatisk nødindkaldelse af maks. 3 Academy-spillere | Ét regelsæt for alle. Fjerner soft-lock-motoren "frosne seniorer ældes ikke". Ændrer godkendt regel og saves på pause |
| B7 | Salgstilbud på "Ready"-ungdomsspillere | **Ja: 1 pr. afdeling pr. sæson, udløber efter 3 kampdage, værdi ~50–120 % af træningsomkostning × divisionsfaktor** | Ingen juniorsalg (i dag). Fast salgspris | Ægte "sælg"-valg og talentfabrik-strategi. Ny indtægtskilde, som økonomien skal kalibrere |
| B8 | Head coach pr. afdeling | **Senere version** | Med det samme. Aldrig | Afdelingsspecifikt håndtag til strategierne. Ny købsstige |
| B9 | "Overage"-regel | **Kun hvis økonomisim viser dominans af "hold ved loftet"** | Altid. Aldrig | Holder pipelinen i gang uden tvang |
| B10 | Senior pre-season-kampe med kampdagsøkonomi | **Ja** | Vent på sæsonstart uden indtægt. "Wildcard": overtag en fiktiv klubs plads op til kampdag 2 | Ingen ændring i økonomi eller reklamefrekvens mod i dag. Ingen ventetid på det kritiske frafaldspunkt |
| B11 | Automatisk fordeling bedste-først efter division | **Ja** (prototypens `allocate`) | Nuværende array-rækkefølge | Kun nederste hold kan forfeite, og intet kan manipuleres. Hold omrokeres ved første load |
| B12 | Divisionstal | **5/10/10/10/20 (ejerens)** | 4/8/8/8/20 (kortere mellemmål) | Ungdomsdivision = målestok for afdelingens kvalitet. Senior og saves uændret |
| B13 | Opdatering af `gameplay-principles.md` (kun senior spiller liga) | Opdatér efter godkendelse | – | Undgår modstridende regler for fremtidige agenter |

---

## 14. Afstemning med kampmotorspecialisten

Læst: `prototype/league.ts` og `engine-out/calibration.md`. Ikke dubleret: formel, kalibrering og
ladder-tal.

**Enige om:**
- Delt kampdag og fælles sæsonslut.
- Formaterne (E1) og forfeit 0–3.
- Fordeling bedste-først.
- Reserveregel + parallelle bundgrupper (§4).
- Træningskampe for uregistrerede hold.
- Egen RNG.
- Senior-ladder og løft fra motoren.
- Junior-stiger 1,0 → 3,2/4,4/5,4/6,4.
- Boost-lofter på 15 % + 15 %.

**Afvigelser, der skal afgøres** (som ejerbeslutninger ovenfor):
- `teamsPerGroup` 8 (prototypen) mod 6 (dette design) → B1.
- `promote` 1 i bunden mod 2 → B2.
- Tilbagetrækning kun ved 0 spillere mod ved < format ved sæsonstart → B5.
- Navnegenerering pr. sæson mod stabil pulje → B3.
- Senior pre-season-kampe med økonomi (prototypen giver uregistreret senior træningskamp uden
  økonomi) → B10.
