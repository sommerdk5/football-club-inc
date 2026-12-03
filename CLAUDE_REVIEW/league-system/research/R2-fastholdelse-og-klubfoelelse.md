# R2 – Fastholdelse efter 10–1.000 timer og følelsen af at bygge en fodboldklub

**Rolle:** Player Retention + UX/Game Feel · **Dato:** 3. december 2026 · **Branch/worktree:** `claude/league-system-design` (`/home/user/fci-league`)
**Status:** Kun research og design. Ingen eksisterende fil er ændret, og intet er committet.
**Mine filer:**
- denne rapport
- `simulations/research-retention-novelty.ts` (måling)
- `simulations/research-retention-summary.py` (tabeller)
- `simulations/research-retention-out/` (JSON pr. kørsel + `summary.md`)

Bundles ligger i `/var/tmp/fci-r2/`, ikke i repoet.

**Afgrænsning mod R1:** R1 (talenttiltrækning, strategiforskelle, behold/sælg-dilemmaer og omdømme) skrives samtidig af en anden specialist. Jeg gentager ikke de emner. Hvor fastholdelse afhænger af dem (fx omdømmeeffekter, salgstilbud og talentfabrikkens gevinst), henviser jeg til R1 og til 03 E2/E10.

**Faste rammer (ejergodkendt), som alt herunder respekterer:**
- L1 = ungdomsligaer: ingen penge fra ungdomskampe, første kamp efter 5 min, maks. 3 ligahold pr. afdeling, tabeller under Squad, kampdagshub under League.
- Uændret reklamefrekvens og ingen reklamer fra ungdomskampe.
- Køb giver forspring, ikke garanti. Saves og køb er beskyttede.
- Ingen pay-to-win og ingen abonnementer.
- **Intet i denne rapport må forsinke L1.** Forslag, der kan følge med i L1, står samlet og tydeligt adskilt i §6.

**Mærkning af tal:**
- **"Målt (R2)"** = min egen kørsel i denne session (kommandoer i §10).
- **"Målt (03/02/05 …)"** = en anden specialists kørsel, citeret med kilde.
- Alt andet er vurdering eller designforslag og er skrevet som sådan.
- Der findes ingen rigtige spillerdata. Ingen frafaldsprocenter i denne rapport er målt på mennesker.

---

## 1. Sammenfatning

1. **Ligasystemet (L1) løser de første 30 timer, men ikke de sidste 950.**
   - Målt (R2): I alle 14 kørsler kommer der mange "første gang"-begivenheder i de første 10 timer, med højst 0,8–3,3 t mellem dem.
   - Den sidste *rigtige* nye begivenhed kommer ved **23–35 aktive timer** for 5 af 6 strategier: den eksisterende milepæl "Top flight" (senior Division 1).
   - **Mellem 50 og 1.000 timer sker der derefter (næsten) intet nyt.** De eneste undtagelser er:
     - sjældne Junior Treble/Crown-sæsoner (Ungdomsfokus og Balanceret)
     - tilbagefald som gen-registrering efter en tilbagetrækning
   - Ligaen giver *rytme* (sæsonafslutning hvert 50. minut, med titel, op- eller nedrykning for et A-hold i 26–69 % af sæsonerne sent i spillet). Men den giver ikke *nyhed*. Det stemmer med 03 §5 ("ligasystemet løser **ikke** sen-spillets plateau") og 02/05 (R-7: intet efter Div 1).
2. **Kravet "aldrig mere end ca. én session-uge uden et nyt synligt mål" er brudt allerede fra time ~10.**
   - En casual session-uge = **7 aktive timer** (4×15 min/dag, samme profil som 03).
   - Målt (R2): Største hul i 10–50 t er **12,5–34 t** (Div 10 → Div 1, samme hul som 05 R-5). Efter 50 t er hullet i de fleste kørsler **hele vinduet** (50, 150, 250, 500 t).
3. **Trappemilepæle (1/5/10/25/50/100 titler osv.) alene kan ikke lukke hullet.**
   - Jeg målte, hvornår et sæt badge-trapper *ville* udløses, ud fra de simulerede tællere.
   - De lukker 10–50 t-hullet til 4–12 t (Talentfabrik: 20–27 t).
   - Sent i spillet bliver de geometrisk sjældnere: maks.-hul **29–71 t** i 100–250 t, **59–191 t** i 250–500 t og **127–310 t** i 500–1.000 t.
   - **Konklusion:** Sent spil kræver *gentagelige, indrammede mål* (en udfordring pr. sæson eller "æra", pokal, rivaler, rangliste med henfald) og *nyt indhold i lag* (1.3 pokal → 1.4 kontinental → klub-VM). Flere tællere er ikke nok.
4. **Klubfølelse:** Spillet har allerede identitet (navn, forkortelse, farver og crest ved "Found your club"), navngivne spillere med nationalitet og en klubverden, der vokser synligt.
   - Problemet er, at **Club-fanen åbner med penge** ("Finances and matchday", "Per minute", "Income/Expenses/Net").
   - Folk forsvinder lydløst i dag (pension og salg). L1-skemaet (`ls`) gemmer heldigvis allerede karrierer med mål, alumner, Hall of Fame (100), rekorder pr. afdeling, trofæskab og en historiebog.
   - **De fleste "klubfølelses"-idéer er derfor UI og tekst oven på data, som L1 alligevel gemmer.** Det er billigt, og det har ingen økonomisk risiko.
5. **Anbefaling i tre lag:**
   - **(a) L1-medløbere uden forsinkelse (§6):** ca. 6–8 små visnings- og tekstopgaver på L1-data. Fx "Homegrown"-markering og karrierespor, et "Next ambition"-kort pr. afdeling, overskriftslinjer, "Story of the season", "Club first"-markeringer og badge-trapper uden penge. Alt kan droppes uden at påvirke L1.
   - **(b) 1.2/L2 "klubbens hukommelse":** Club History, Hall of Fame-ceremoni, spillerkort, anfører, årgangen ("Class of S12"), navngivet hjemmebane og sæsonudfordringer ("Season Challenge", let udgave af Board Brief).
   - **(c) 1.3–1.4 "lag af ambition":**
     - pokal, rival og klubrangering
     - **Eras** (kapitler på 25 sæsoner med egne mål, *uden nulstilling*)
     - kontinental turnering, lokalsamfundsprojekter og klub-VM
6. **Prestige:** Jeg fraråder enhver nulstilling (de-facto-krav fra 11 §5.8 og ejerens beskyttelse af saves og køb). En **Era-struktur** giver prestige-loopets friske start (nye mål, ny "kapitelside", ny Era-tavle) uden at fjerne noget. Rullende mål med henfald (klubrangering over 5 sæsoner, omdømme med 2 % henfald, jf. 03 §3.2) betyder, at toppen aldrig kan "låses".

---

## 2. Metode

### 2.1 Kilder
- Ejerens brief (00) og specialistrapporterne 01, 03, 04, 05 og 07 på denne branch.
- På main: `02-game-design`, `03-game-economy`, `05-player-retention`, `10-innovation`, `11-roadmap-draft` og `12-udviklingsplan`.
- Kode: `game/engine.ts` (MILESTONES, `seasonCareers`, `club`), `config.ts`, `app/(tabs)/*.tsx` og `components/ClubForm.tsx`/`ClubBrand.tsx`.
- Simuleringsoutput:
  - `simulations/economy-out/tables.md` (03)
  - `simulations/engine-out/tables.md` (02)
  - `05 §4` (save-størrelse)

### 2.2 Egen måling: "nye synlige mål over tid" (`research-retention-novelty.ts`)
- **Motor og bots:** Genbruger 02-kampmotorspecialistens `engine-lib.ts`: den uændrede motor, ligaprototypen og de seks strategibots. Hverken motor, prototype eller bots er ændret.
- **Liga-regel:** "tuned"-stige (3,6/4,8/6,0/7,2), maks. 3 ligahold pr. afdeling og **6 hold pr. gruppe** (TL-anbefalingen, 07 §2). "2 op fra bunddivisionen" findes ikke i prototypen og er **ikke** modelleret. Det gør de tidligste oprykninger lidt langsommere end i L1-designet.
- **Senior** følger motorens egen liga (som i L1).
- **Registrering:** Hvert 15/60/300 s (samme tidsskridt som 02) registreres, hvornår noget sker **for første gang**:
  - en afdeling åbnes
  - en eksisterende milepæl indløses
  - senior når en ny bedste division
  - et junior-A-hold når en ny division
  - første titel i en (afdeling, division)
  - første hjemmeavlede senior (spiller set i Children og senere i Senior)
  - Junior Double/Treble/Crown (2/3/4 junior-A-hold vinder Division 1 samme sæson)
  - første registrering af hvert hold
- **Foreslåede badge-trapper (ikke i spillet):** Samtidig registreres, hvornår de *ville* udløses:
  - junior-A-titler 1/5/10/25/50/100/250/500/1.000
  - Div 1-titler pr. junior-liga 1/3/5/10/25/50/100
  - senior Div 1-sæsoner 1/5/…/500
  - senior Div 1-titler 1/3/…/200
  - hjemmeavlede seniorer 1/5/…/1.000
  - ligakampe 100…50.000
  - Junior Crowns 1/3/5/10/25
- **Kørsler:** 6 strategier × aktiv/sporadisk × seed 0 à 1.000 aktive timer, plus seed 1 for Balanceret og Ungdomsfokus (aktiv). I alt 14 kørsler.
- **Mål for "hul":** længste afstand i aktive timer mellem to på hinanden følgende begivenheder inden for et vindue. Vinduets start og slut tæller som grænser, så "ingen begivenheder" = hele vinduet.

### 2.3 Begrænsninger
- Bots er ikke mennesker. Talentfabrik-botten når aldrig senior Div 10 i 02's motorkørsler. Det er en bot-egenskab (02 tabel 2a: "S20"), ikke en spilregel. Den markeres separat.
- Talentfabrik-botten sælger seniorer løbende, så tælleren "hjemmeavlede seniorer" bliver urealistisk høj for den (op til 122.496 i sporadisk). Den bruges ikke i konklusionerne.
- "Første gang" er en *proxy* for et nyt synligt mål. Et rigtigt mål er også *synligt før* det nås (UI). Det kan simuleringen ikke måle, så det vurderes i §3.
- Sporadisk profil: 1 aktiv time = 1 kalenderdag. **7 aktive timer ≈ én casual uge.** En engageret spiller (2 t/dag, 05) har en uge på 14 t.

---

## 3. Spørgsmål 5: Interessen efter 10, 50, 100, 250, 500 og 1.000 timer

### 3.1 Målt: hvornår holder nyheden op? (Målt, R2)

Uddrag af `simulations/research-retention-out/summary.md` (alle 14 kørsler står der). Kolonnen "Hul" er det længste interval i aktive timer uden en *ny* begivenhed. Er hullet lig vinduets længde, er der slet ingen nye begivenheder i vinduet.

| Strategi · profil · seed | Senior Div 1 første gang | Største hul 0–10 t | 10–50 t | 50–100 t | 100–250 t | 250–500 t | 500–1.000 t |
|---|---:|---:|---:|---:|---:|---:|---:|
| Balanceret · aktiv · 0 | 32,7 t | 0,8 | 14,0 | **50** | 128 | **250** | **500** |
| Balanceret · aktiv · 1 | 27,7 t | 0,8 | 22,3 | **50** | **150** | 139 | **500** |
| Balanceret · sporadisk · 0 | 29,9 t | 0,8 | 20,1 | 29,2 | **150** | **250** | **500** |
| Ungdomsfokus · aktiv · 0 | 27,2 t | 0,8 | 22,8 | **50** | **150** | 205 | **500** |
| Ungdomsfokus · aktiv · 1 | 26,2 t | 0,8 | 12,5 | 48,3 | **150** | **250** | **500** |
| Ungdomsfokus · sporadisk · 0 | 31,9 t | 1,3 | 18,1 | **50** | **150** | **250** | 347,5 |
| Eliteakademi · aktiv · 0 | 28,8 t | 0,8 | 21,2 | **50** | **150** | **250** | **500** |
| Eliteakademi · sporadisk · 0 | 28,8 t | 1,6 | 21,2 | 25,0 | **150** | **250** | **500** |
| Seniorfokus · aktiv · 0 | 31,7 t | 0,8 | 18,3 | **50** | **150** | **250** | **500** |
| Seniorfokus · sporadisk · 0 | 32,8 t | 1,0 | 17,2 | 25,8 | **150** | **250** | **500** |
| Kommerciel · aktiv · 0 | 34,7 t | 1,3 | 15,3 | **50** | **150** | **250** | **500** |
| Kommerciel · sporadisk · 0 | 22,8 t | 1,0 | 27,2 | 44,2 | **150** | **250** | **500** |
| Talentfabrik · aktiv · 0 | – (bot) | 3,3 | 33,9 | 37,5 | 103 | 202 | **500** |
| Talentfabrik · sporadisk · 0 | – (bot) | 3,3 | 26,7 | 45,0 | 82,5 | **250** | **500** |

Hvad de få begivenheder efter 50 t er:
- Sjældne Junior Treble/Crown-sæsoner.
- "Children A registered" igen efter en tilbagetrækning. Det er et tilbagefald, ikke et mål.
- For Talentfabrikken nye B/C-hold.

**Med de foreslåede badge-trapper** (samme kørsler) bliver de største huller:

| Vindue | Største hul |
|---|---|
| 10–50 t | **4,2–11,9 t** (Talentfabrik 19,7–26,7 t) |
| 50–100 t | 9,9–27,5 t |
| 100–250 t | 29–71 t |
| 250–500 t | 59–191 t |
| 500–1.000 t | 127–310 t |

**Aflæsning:**
- **0–10 t:** tæt med nyt (afdelinger, første kamp, første titel efter 0,8–1,7 t i bunddivisionen, første hjemmeavlede senior efter 0,4–2,6 t, seniorliga). Intet hul over 3,3 t.
- **10–50 t:** Det eneste nye er seniorens klatring (Div 10 efter 11–17 t, Div 1 efter 23–35 t), første Div 1-titler i ungdomsligaerne (Academy 9–17 t, Youth 12–29 t) og første Junior Double (12–59 t). Hul **12,5–34 t** = 2–5 casual uger. Det er det samme hul, som 05 R-5 fandt uden ligaer. L1 gør det kortere, men lukker det ikke.
- **50–1.000 t:** Ingen nye ting i 5 af 6 strategier (bortset fra sjældne Treble/Crown-sæsoner, se §3.3).

### 3.2 Rytme findes, nyhed gør ikke (Målt, R2)

Sæsoner, hvor mindst ét junior-A-hold vandt en titel, rykkede op eller rykkede ned (andel af sæsonerne i vinduet). Kilde: `summary.md`.

| Strategi (aktiv, seed 0) | 0–10 t | 50–100 t | 500–1.000 t | Junior Double / Treble / Crown på 1.000 t |
|---|---|---|---|---|
| Balanceret | 11/12 | 43/60 | 414/600 (69 %) | 106 / 11 / 1 |
| Ungdomsfokus | 11/12 | 37/60 | 316/600 (53 %) | 48 / 3 / 0 |
| Eliteakademi | 12/12 | 27/60 | 247/600 (41 %) | 22 / 0 / 0 |
| Seniorfokus | 11/12 | 13/60 | 154/600 (26 %) | 0 / 0 / 0 |
| Kommerciel | 11/12 | 9/60 | 180/600 (30 %) | 0 / 0 / 0 |
| Talentfabrik | 7/12 | 19/60 | 169/600 (28 %) | 0 / 0 / 0 |

- **Rytmen er der, men ulige fordelt.** Junior-A-holdene pendler mellem Division 1 og 2. I Balanceret har 69 % af de sene sæsoner en titel, op- eller nedrykning, men i Senior/Kommerciel kun 26–30 %, fordi deres ungdomshold står i bunden eller er tomme. Ligarytmen er altså mest værd for spillere, der investerer i ungdom. Strategiforskelle: se R1.
- **Det er godt for mikroløkken og et argument for den tunede stige (G6).** Med prototypens stige ville holdene "låse" i Division 1 (02 §6b: titler pr. holdsæson 0,57–0,72 mod 0,22–0,44 tuned).
- **Men en titel nummer 140 i Youth Division 1 er ikke et nyt mål.** Uden indramning (hvorfor betyder den sæson noget?) bliver rytmen til støj. Det er kernen i forslagene i §3.5.

### 3.3 Sjældne "hvide hvaler" findes allerede i data

Målt (R2), 1.000 t:
- **Junior Double** (2 junior-A-hold vinder Division 1 samme sæson): 22–111 gange for Ungdomsfokus, Elite og Balanceret. Første gang efter 12–59 t. **0 gange** for Senior, Kommerciel og Talentfabrik.
- **Junior Treble:** 0–11 gange. Første gang efter 13–848 t.
- **Junior Crown** (alle fire): i **2 af 14 kørsler**, én gang hver (Balanceret aktiv, seed 0 ved 121,7 t og seed 1 ved 389,2 t). Se `summary.md`.
- **Pyramid Crown** (alle fem inkl. senior, 01 §8): ikke målt, fordi senior i L1 følger en anden kalender (60 min mod 50 min). Den er pr. definition sjældnere end Junior Crown.

**Konsekvens:**
- Double/Treble/Crown er gode *langsigtede* mål og skal vises som låste mål i trofæskabet.
- Pyramid Crown er så sjælden, at den ikke må være det *eneste* sene mål. Den er et "måske en gang i spillets levetid".
- Den belønner tydeligt balancerede strategier (overlap med R1: strategiforskelle).

### 3.4 Målstige (goal ladder) pr. checkpoint

"Opnået" er fra 03 `economy-out/tables.md` (main, aktiv, seed 0, forslag) og 02 `engine-out/tables.md` (tuned), hvor ikke andet er angivet. Intervaller dækker de seks strategier.

| Checkpoint (aktive t / casual-dage) | Hvad spilleren har opnået (målt) | Synligt næste mål | Hvad er nyt | Største frafaldsrisiko | Feature, der adresserer det |
|---|---|---|---|---|---|
| **10 t** (~10 dage casual, ~5 dage engageret) | Senior i Div 13–17 (03), A-hold i Div 1–7 (02 2a). 2–23 A-titler (03 sporadisk). Første hjemmeavlede senior (R2: 0,4–2,6 t). Omdømme 224–583 (03 §3.2). Indtjening 15k–98k/t | "Halfway up" (Div 10, nås 11–17 t, R2). Første Div 1-titel i en ungdomsliga (R2: Academy 9–17 t) | Seniorliga, stadionøkonomi, første junior-titler, pensionering af de første seniorer | Seniorens økonomiske dal efter ligastart (05 R-3, 2–6 t) og "grind" fra Div 15 til Div 10 med 15–34 t uden nyt (R2) | **L1-medløber:** "Next ambition"-kort (§6 C2), badge-trapper (C6). **1.2:** match-ticker med målscorere (10 #10), Club History. Rebalancering (03 F2, 12 1.2) |
| **50 t** (~7 uger casual) | Senior Div 1 nået (R2: 23–35 t i 5/6 strategier, ikke Talentfabrik-botten). Ungdom/Balanceret: alle A-hold i Div 1–2. Omdømme topper (703–966). Indtjening 30–51 mio/t = plateau (03 §5). 20–25 senior-titler | Intet i dag. Med forslag: Junior Double (målt første gang 12–59 t, kun ungdomsorienterede strategier), "10 seasons in Division 1", første senior Div 1-titel (R2 Balanceret: 47,7 t) | Intet. **Målt: senior Div 1 (sidste rigtige nye mål) 23–35 t** | **Kritisk:** "toppen er nået". Pengene har intet formål (03 F1, 05 R-7, 02 GD-4) | **1.2:** Legacy-trin som badges, Hall of Fame, Club History. **1.3:** pokal (midtuge, ingen ekstra reklamer), Season Challenge/Board Brief, rival, klubrangering (01 §8 L1). **L1:** Double/Treble/Crown som låste mål |
| **100 t** (~3 måneder casual) | 23–30 senior-titler, 45–124 A-titler (03). 100 hjemmeavlede seniorer nås efter 59–94 t (R2). Omdømme falder til 649–876 (henfald). Save ~106 KB (05) | Junior Treble/Crown, 100 junior-A-titler (R2: 99–171 t for Balanceret/Ungdom, 223–619 t for de andre), "Club Ranking top 10" (forslag) | Hall of Fame begynder at fylde (pensioner). Rival-historik (forslag) | Gentagelse: samme tal hver sæson. Kassen ligger fladt på 2,4–4,3 mio (03). **Målt: 0 nye ting i 50–100 t i 7 af 14 kørsler (resten: få tilbagefald eller sjældne Double/Treble)** | **1.3:** pokal hver sæson (ny modstander, giant killing), Season Challenge. **1.2:** Hall of Fame-ceremoni, spillerkort. **Ny:** Eras (§3.5) – første Era-afslutning ved sæson 25 ≈ 21–25 t, derefter hver 21–25 t |
| **250 t** (~8 måneder casual) | 50–75 senior-titler, ~140–540 A-titler (03 500 t-interpolation; ikke målt præcist ved 250). **Save flader ud ved ~250 t, fordi alle lofter er fyldt** (05 §4: alumner 300, HoF 100) | Næste Era-mål, kontinental kvalifikation (1.4), "250 homegrown seniors" (R2: 173 t Balanceret) | Kontinental turnering (1.4), hvis den findes | **Hukommelsen "løber fuld":** HoF er på 100, og nye legender skubber gamle ud (05 schema: sorteret efter seniorkampe + 2×mål). Badge-trapper er 61–191 t fra hinanden (R2) | **1.4:** kontinental turnering. **1.2:** HoF med stigende optagelseskrav, så optagelse bliver sjældnere og mere værd, og "Legends wall" med de 11 største pr. Era (permanent, lille). **Ny:** Era-kapitler i Club History |
| **500 t** (~1,5 år casual) | 58–75 senior-titler, 140–570 A-titler (03). Indtjening ±4 % af time 100 (03 §9) | Kontinental titel, klub-VM (L4), Era-mål, community-projekter | Klub-VM (L4, langt ude). Ny bydel (1.4) | **Udmattelse:** alt er tællere. "Svært at optimere" holder ikke, fordi strategierne konvergerer (03 §5) | **1.4:** lokalsamfundsprojekter (pengesluger med synlig by). Medicinsk center (afvejning). **Ny:** Era-udfordringer med *frivillige* restriktioner (fx "Homegrown Era") |
| **1.000 t** (~2,7 år casual) | 98–127 senior-titler, 283–1.126 A-titler, 1.378 hjemmeavlede seniorer, 83.680 ligakampe (R2 Balanceret aktiv) | Klub-VM. "Century" (100 senior-titler). Era-rekorder ("bedste Era nogensinde") | Næsten intet nyt indhold. Kun rekorder og Eras kan stadig flytte sig | **Mening kollapser:** titel #800 er et tal. Risiko for at spilleren starter forfra i en ny save og mister køb (hvis det fandtes) | **Ny:** "Era best" som rullende rekord (altid slåelig). Centenary-sæson (kosmetisk). Klub-VM (L4). **Ikke:** nulstilling, second save slot med købsoverførsel (frarådes i §8) |

**Tjek af hullerne (ca. 1 session-uge = 7 aktive timer):**

| Vindue | L1 alene (målt maks.-hul, R2) | + badge-trapper (målt, R2) | + forslag med gentagelige mål (vurdering, ikke målt) |
|---|---|---|---|
| 0–10 t | 0,8–3,3 t ✔ | 0,8–3,3 t ✔ | ✔ |
| 10–50 t | 12,5–34 t ✘ | 4–12 t (Talentfabrik 20–27 t) ~ | ✔ med "Next ambition" + Season Challenge hver sæson (50 min) |
| 50–100 t | 25–50 t ✘ | 10–28 t ✘ | ✔ med pokal + Season Challenge (hver sæson) og Era (hver ~21–25 t) |
| 100–250 t | 83–150 t ✘ | 29–71 t ✘ | ✔ hvis Era-mål er synlige og har 2–3 delmål pr. Era |
| 250–500 t | 139–250 t ✘ | 59–191 t ✘ | ~ kræver 1.4-indhold (kontinental) |
| 500–1.000 t | 348–500 t ✘ | 127–310 t ✘ | ~ kræver 1.4/L4 og rullende rekorder. Dette er accepteret niche-fastholdelse |

**Konklusion:**
- Kun **gentagne, indrammede mål** kan opfylde kravet efter 50 t. Det gælder en udfordring pr. sæson, pokal pr. sæson og Era-mål. Tællere kan ikke.
- Jeg anbefaler derfor, at **Season Challenge** (let udgave af Board Brief, 10 idé A) rykkes fra 1.3 til **1.2/L2**. Den er tættest på "altid et synligt mål" og har ingen økonomisk risiko, hvis belønningen er badges eller en linje i historiebogen.

### 3.5 Mekanikker, der giver mål efter 50 timer (uden nulstilling)

| # | Mekanik | Hvordan den skaber et nyt synligt mål | Økonomisk risiko | Data | Fase |
|---|---|---|---|---|---|
| A1 | **Season Challenge** (vælg 1 af 3 ved sæsonstart, autovalg for idle-spillere) | Hver 50. minut et nyt, konkret mål. Genereres af klubbens tilstand: "Win Youth League Div 2", "Finish unbeaten with Children A", "Promote 3 players to Senior this season", "Win a Junior Double" | Ingen ved badge/historiebog. Lav ved lille engangsbeløb (10 #A, ikke løbende = ingen påvirkning af pakke-referencen) | Nyt lille felt (`ls.ch`: sæson, valg, status). Evaluering på eksisterende tabeller | **1.2/L2** (fremrykket fra 1.3) |
| A2 | **Eras** (25 sæsoner ≈ 21–25 aktive t ≈ 3 casual uger) | Ved Era-start vises 3 Era-mål ("Win 3 Senior titles this Era", "Graduate 25 homegrown seniors", "Win the Cup"). Ved Era-slut: "Era review" med Era-tabel, Era's XI, trofæer og karakter A–E. Intet nulstilles. Era-rekorder ("bedste Era") kan altid slås | Ingen (badges) | `ls.era`: nummer, startsæson, mål og 3–5 tællere. Era-historik som ring på ~40 | **L2/1.3** |
| A3 | **Klubrangering** (rullende 5 sæsoner, 01 §8 L1) | "Club Ranking #37 of 120 → #12". Falder, hvis man hviler sig. Altid noget at forsvare | Ingen som visning. Effekter kun via R1/03 omdømme | Afledt af `hist` + `cab` | **L2** (visning kan komme tidligere, se R1) |
| A4 | **Pokal pr. sæson** (10 #3, 1.3) | Ny modstander og knockout hver sæson, giant killing. Trofæ og historiebog | Lav (engangspræmie) | Nyt modul, isoleret RNG | **1.3** |
| A5 | **Rival** (10 #C) + stabil pulje på 120 klubber (07 G9) | "Derby record 7–3–5". Rivalen bevæger sig selv op og ned, så man møder den igen | Lav uden kampdagseffekt | h2h-tæller pr. rival | **1.3** |
| A6 | **Låste trofæmål:** Double, Treble, Junior Crown, Pyramid Crown, Century | Lange mål, der altid er synlige i trofæskabet | Ingen | Afledt af `cab`/`book` | **L1-c (visning) / 1.2** |
| A7 | **Rekorder, der kan slås igen** (rekord pr. afdeling, pr. Era og all-time) | "New club record: 9 wins in a row (Youth A)". Opstår af sig selv, også sent | Ingen | `rec[dept]` findes i L1 | **L1** (feed-linje) |
| A8 | **Indhold i lag:** kontinental (1.4) → klub-VM (L4) | Ny skala efter Division 1 | Lav–middel | Turneringsmodul | 1.4 / L4 |

**Prestige og legacy uden nulstilling (vurdering):**
- **Nej** til "start forfra mod bonus". Det strider mod beskyttelse af saves og fremskridt (11 §5.8). Købt Club Cash ville miste værdi, og "fortryd"-støtten bliver kompleks.
- **Nej** (indtil videre) til flere save-slots. Cash packs er knyttet til savet. En ny klub uden de købte penge vil føles som et tab, og en overførsel ville kræve nye regler for kvitteringer. Det kan genovervejes som separat sag (L3), kun hvis Remove Ads og eventuelle fremtidige kosmetiske køb følger kontoen.
- **Ja** til Eras som "blød prestige": nyt kapitel, nye mål og ny Era-tavle, men alt bevares, og intet bliver nemmere eller sværere.
- **Ja** til rullende mål med henfald (klubrangering, omdømme 2 %/sæson, jf. 03).
- **Ja** til *frivillige* Era-udfordringer, fx "Homegrown Era: only players from your own Children count for the Era badge". De ændrer hverken styrke eller økonomi, men kun hvilket badge man kan få.

---

## 4. Spørgsmål 6: Følelsen af at bygge en fodboldklub, ikke en pengemaskine

### 4.1 Diagnose (kodelæsning)

| Område | I dag | Hul |
|---|---|---|
| **Identitet** | "Found your club"-modal med navn, forkortelse, 2 farver og 3 crest-former (`index.tsx`, `ClubForm.tsx`). Crest og navn på bygninger (`ClubBrand.tsx`). Klubfarve i tabellen | Identiteten redigeres senere kun under More. Stadion og hjemby har intet navn. Intet "Est. Season 1". Ungdomsholdene bærer ikke klubnavnet i UI (04 navngivning: kun i tabeller) |
| **Hukommelse** | Senior: "Season history" (20 linjer), `history` ≤ 120. Pensioner er et event og en toast. Milepæle er 11 pengebeløb | L1 tilføjer `book`, `hist`, `cab`, `rec`, `alu`, `hof` (05 §2), men UI-planen (04) viser kun trofæskab og rekordbog. Club History og HoF-UI er ikke planlagt i L1 |
| **Mennesker** | Spillere har stabilt navn, nationalitet, niveau og alder (senior). Trænere er antal (`capacities().coaches`) | Ingen spillerside, ingen anfører, ingen målscorere i dag. L1-prototypen tildeler målscorere (isoleret RNG) og gemmer kampe og mål pr. stint (`league-core.ts` 227/314) |
| **Sted** | Klubverden afledt af tilstand: stadiontrin, kontorer, akademi. Ingen falske faciliteter (10 §0) | Trofæer, titler og ungdomskampe ses ikke på kortet. Ingen by |
| **Fortælling** | Events/toasts ("X retired"), Welcome back med regnskab | Ingen overskrifter, ingen sæsonfortælling, ingen bestyrelse, intet fanhumør |
| **UI-vægt** | Club-fanen: "Finances and matchday", "Per minute", Income/Expenses/Net, Win chance, Fans, Crowd. League = penge pr. kamp ("Matchday net") | Tal står først, mennesker sidst. Club-fanen fortæller ikke, *hvem* klubben er |

### 4.2 Idékatalog med prioritering

Indsats: **S** ≤ 3 dage · **M** 1–2 uger · **L** 3–5 uger (samme skala som 10). Økonomisk risiko: Ingen / Lav / Middel. "L1-data" = hvad i `ls` (05 §2) idéen læser.

#### Identitet
| # | Idé | Indsats | Øko-risiko | L1-data / save | Fase |
|---|---|---|---|---|---|
| I1 | **"Est. Season 1"/grundlagt-linje på crest-kort og i Club History** | S | Ingen | Afledt (første sæson i `book`/`ls.cal`) | L1-c (C7) |
| I2 | **Navngiv hjemmebanen** ("Evergreen Park"). Foreslås ved stadionbyggeriet, kan ændres under Club identity. Vises i kampdagsbanner ("at Evergreen Park") og på stadionskilt | S–M | Ingen | Nyt felt *i `ls`* (fx `ls.id.ground`), ikke i `g.club`, så ældre builds' validering ikke påvirkes (05 §1.3). Validering som klubnavn (≤ 32 tegn) | 1.2 |
| I3 | **Hjemby** ("Harbourside") afledt af `identitySeed`, fiktiv. Bruges i overskrifter og senere by-visning | S | Ingen | Afledt, intet felt | 1.2 |
| I4 | **Klubnavn på ungdomsholdene i egen UI** ("Evergreen U10 · Children A") som undertitel | S | Ingen | Afledt | L1-b (valgfrit, C8) |
| I5 | Trøjefarve pr. afdeling (2./3.-trøje) | M | Ingen | Nyt felt | Parkér |

#### Hukommelse
| # | Idé | Indsats | Øko-risiko | L1-data | Fase |
|---|---|---|---|---|---|
| M1 | **Club History** (tidslinje med kapitler: sæsoner, trofæer, "firsts", Eras) | M | Ingen | `book` (200 sæsoner), `cab`, `hist`, `g.league.history` | 1.2 (10 #5) |
| M2 | **Hall of Fame med ceremoni** og stigende optagelseskrav, når listen er fuld | S–M | Ingen | `hof` (100), `alu` | 1.2 (10 #6). Data allerede i L1 |
| M3 | **"Club first"-markering** i trofæskab og feed ("First ever Youth League title") | S | Ingen | `cab.first` | **L1-c (C5)** |
| M4 | **Rekordbrud i feedet** ("New club record: 9 wins in a row") | S | Ingen | `rec[dept]` + prototypens `record`-events | **L1-b (C3)** |
| M5 | **"On this day"/jubilæer** ("10 seasons ago: Children A's first title") i Welcome back | S | Ingen | `book` | 1.2 |
| M6 | **Rival og h2h** | M | Lav | Ny tæller | 1.3 (A5) |
| M7 | **Era review** | M | Ingen | `ls.era` (ny) | L2/1.3 (A2) |

#### Mennesker
| # | Idé | Indsats | Øko-risiko | L1-data | Fase |
|---|---|---|---|---|---|
| P1 | **"Homegrown"-markering + karrierespor** på spillerrækker: `C → Y → T → A → S` med prikker i afdelingsfarver plus tekst (ikke kun farve) | S | Ingen | `car[].k`, stints/`pathMask` | **L1-b (C1)** |
| P2 | **Spillerkort** (stack-skærm eller sheet): navn, flag, karriere pr. afdeling (kampe/mål/hold), titler, "Joined in Season 3" | M | Ingen | `car` (nuværende), `alu`/`hof` (tidligere) | 1.2 |
| P3 | **Anfører** (C-mærke): afledt hver sæson som spilleren med flest kampe for holdet. Skifte giver én feed-linje | S | Ingen | Afledt af `car` stints (kampe) | 1.2 (eller L1, hvis tid) |
| P4 | **Player of the Season** pr. afdeling (flest mål, ellers flest kampe) i Season review | S | Ingen | `car` mål pr. stint / `rec.topScorerSeason` | **L1-c (C4)** |
| P5 | **"Class of Season 12"**: spillere rykket op til Senior i sæsonen, vist i Season review | S | Ingen | `car` (stint-skift til dept 4) | 1.2 |
| P6 | **Afsked og HoF-indvielse** ved pension: kort med karrieresummering i stedet for kun toast | S–M | Ingen | `hof`/`alu` ved pension | 1.2 |
| P7 | **Navngivne trænere** (kosmetisk, én "Head coach" pr. afdeling). Pensionerede HoF-legender kan blive navnet. **Ingen effekt** (i modsætning til 10 #E, som rabatterer træning) | S–M | Ingen (kosmetisk) | Afledt navn eller `hof`-id | 1.2–1.3 |

#### Sted
| # | Idé | Indsats | Øko-risiko | Data | Fase |
|---|---|---|---|---|---|
| PL1 | **Titelbannere og -stjerner** på stadion/klubhus, afledt af `cab` (fx 1/3/5/10 titler) | S–M (+ grafik) | Ingen | Afledt | 1.2 (10 #9 og #11) |
| PL2 | **Trofæskab synligt i klubhuset** (et lille glasskab, der fyldes i trin) | M (grafik) | Ingen | Afledt | 1.2 |
| PL3 | **Kampdagsliv på ungdomsbanerne** (små spillere og flag på kampdag) | M | Ingen | Afledt af `MatchdaySummary` | 1.2. **Kræver iPhone-performancebaseline (07 T5)** |
| PL4 | **By og lokalsamfund** (10 #9/#D) | L | Middel (pengesluger) | Nyt | 1.4 |

#### Fortælling
| # | Idé | Indsats | Øko-risiko | Data | Fase |
|---|---|---|---|---|---|
| N1 | **Overskriftsstil** på kampdagsbanner og Season review ("YOUTH A CLINCH THE TITLE", "Derby heartbreak for Children B"). Skabelonbaseret og udledt af `MatchdaySummary`-highlight (04 §8) | S | Ingen | Findes | **L1-b (C3)** |
| N2 | **"Story of the season"** i Season review: 3 linjer (bedste hold, største sejr, Player of the Season) | S | Ingen | `hist`, `rec`, `car` | **L1-c (C4)** |
| N3 | **Season Challenge / Board Brief** | M | Lav | Nyt | 1.2/L2 (A1) |
| N4 | **Fanhumør** som tekst ("Fans are buzzing", afledt af form og zone). **Uden** økonomieffekt i L1/1.2 | S | Ingen (kun tekst) | Afledt | 1.2 |
| N5 | **Lokalavis-feed** ("The Harbourside Gazette") som samlet visning af N1/M4/P6 | M | Ingen | Afledt | 1.3 |

#### UI-vægt (sport og mennesker før tal)
| # | Idé | Indsats | Øko-risiko | Fase |
|---|---|---|---|---|
| U1 | **"Club pulse"-kort øverst på Club-fanen:** næste kampdag + vigtigste historie + ét ansigt + næste ambition. Finanskortet flyttes ned, men forbliver synligt (det er et tycoon-spil, så penge skal ikke gemmes) | S–M | Ingen | L1-b, hvis 04's hub-komponenter genbruges. Ellers 1.2 |
| U2 | **"Next ambition"-linje pr. afdeling** (afdelingshero) | S | Ingen | **L1-b (C2)** |
| U3 | **Ord før tal i banneret:** overskrift først, score og penge derefter (04 har allerede "én overskrift"). Kun formuleringsregler | S | Ingen | **L1-b (C3)** |

### 4.3 Mockups (tekst) af 5 nøgleøjeblikke

Alle tekster er engelske som i UI'et. Komponenter genbruger 04 (`ResultRow`, `FormChips`, `TrophyTile`) og farver fra `constants/colors.ts`. Navne er fiktive.

**M-1 · Season review: "Story of the season"** (League › Matchday, kort øverst efter sidste kampdag. Ikke modal. L1-c med C4/C5)
```
┌ navy ─────────────────────────────────────────┐
│ SEASON 6 · STORY OF THE SEASON                │
│ "Youth A clinch the title on the final day"   │  ← N1-overskrift (vigtigste begivenhed)
│ 🏆 Youth League Div 4 Champions · CLUB FIRST   │  ← M3, guld-chip + tekst
│ ▲ Children A promoted to Div 3                 │
│ ▼ Talent A relegated to Div 7                  │  ← rød kant + pil (04 regel)
│ ─────────────────────────────────────────────  │
│ PLAYER OF THE SEASON  ● Mika Danvers (Youth A) │  ← P4: 14 goals in 10 matches
│   Homegrown · C → Y                            │  ← P1-spor
│ RECORD  9 wins in a row (Youth A)              │  ← M4
│ NEXT SEASON  Youth A starts in Div 3           │
│ [ See trophies ]          [ Youth A › ]        │
└────────────────────────────────────────────────┘
```
VoiceOver: ét element pr. linje. Overskriften er `header`. Kortet vises én gang pr. sæson og forsvinder ved næste kampdag (ingen popup, ingen reklame, jf. R3).

**M-2 · Spillerrække med karrierespor** (Squad › Senior, L1-b C1) og spillerkort (1.2 P2)
```
│ ● Mika Danvers  🇩🇰  Lv 17   HOMEGROWN  C·Y·T·A·S  [Train] │
```
Spillerkortet (1.2) åbnes ved tryk på navnet:
```
│ Mika Danvers · 🇩🇰 · Joined Season 2 (Children)            │
│ CAREER                                                    │
│  Children A  S2–S3   18 apps · 21 goals · Local Div 5 🏆   │
│  Youth A     S3–S5   26 apps · 19 goals                    │
│  Talent A    S5–S7   ...                                   │
│  Senior      S9–     44 apps · 12 goals · CAPTAIN          │
│ CLUB HONOURS  3 titles · Player of the Season ×2           │
```
Tilgængelighed: Sporet læses som "Homegrown: Children, Youth, Talent, Academy, Senior". Prikker er pynt, teksten bærer betydningen.

**M-3 · Club-fanen med "Club pulse"** (U1, L1-b eller 1.2)
```
│ EVERGREEN FC · Est. Season 1 · Pro League Div 6           │ ← I1, eksisterende kicker
│ ┌ CLUB PULSE ─────────────────────────────────────────┐   │
│ │ MATCHDAY 41 · 3:12                                   │   │ ← MatchdayClock (isoleret timer)
│ │ "Children A can clinch promotion today"              │   │ ← vigtigste historie (04 hero-logik)
│ │ ● Mika Danvers is 1 goal from the club record        │   │ ← ét ansigt (rekord/karriere)
│ │ NEXT AMBITION  Senior: top 2 in Div 6 (4 pts behind) │   │ ← U2
│ └──────────────────────────────────────────────────────┘   │
│ [Club grounds …]                                           │
│ Finances and matchday  ▸  Net +$1.2M/min                   │ ← uændret indhold, sammenklappet til én linje
```
Kun én linje pr. kategori. Ingen nye knapper. Tryk på linjerne fører til eksisterende skærme.

**M-4 · Era review** (L2/1.3, A2, efter sæson 25/50/75 …)
```
│ ERA 2 · SEASONS 26–50 · "The Academy Years"   GRADE A  │ ← navn afledt af den dominerende afdeling
│ ERA GOALS  ✔ 3 Senior titles (4)  ✔ 25 homegrown (31)  ✘ Win the Cup │
│ ERA XI  (11 navne, flest kampe i Era)                  │
│ ERA RECORDS  Best season: S41 (Senior 1st, 4 junior titles) │
│ NEXT: ERA 3 GOALS  ○ Junior Treble  ○ 10 seasons unbeaten at home… │
│ [ Choose Era 3 challenge (optional) ]                  │
```
Intet nulstilles. Valget af Era-udfordring er frivilligt og har ingen styrkeeffekt.

**M-5 · Afsked og Hall of Fame-indvielse** (1.2, P6/M2)
```
│ FAREWELL, MIKA DANVERS                                   │
│ 14 seasons · Children A → Senior · 211 apps · 97 goals   │
│ Captain S14–S19 · 5 titles                               │
│ ★ Inducted into the Hall of Fame (#23 of 100)            │
│ [ Hall of Fame › ]                                       │
```
Erstatter den nuværende toast for spillere, der optages (ellers bevares toasten). Ét kort pr. sæsonslut, samlet ("2 players retired") for at undgå popup-spam (04 C7).

---

## 5. Prioriteret samlet liste

Prioritet = værdi for fastholdelse og klubfølelse ÷ indsats, med "ingen økonomisk risiko" som filter. Indsats S/M/L som 10.

| Prio | Idé | Fase | Indsats | Risiko | Hvorfor |
|---|---|---|---|---|---|
| 1 | L1-medløbere C1–C6 (§6) | L1 (valgfrit) | S hver | Ingen | Data findes allerede. Synligt mål og mennesker fra dag 1 |
| 2 | Season Challenge (A1) | 1.2/L2 | M | Lav | Eneste mekanik, der giver et nyt synligt mål hver sæson efter 50 t |
| 3 | Club History + HoF-ceremoni + spillerkort (M1, M2, P2, P6) | 1.2 | M | Ingen | Data fra L1. Hukommelse og mennesker |
| 4 | Pokal (A4) | 1.3 | M | Lav | Variation hver sæson. Allerede planlagt |
| 5 | Eras (A2) | L2/1.3 | M | Ingen | Blød prestige uden nulstilling. Mål hver ~3 casual uger |
| 6 | Hjemmebanenavn, anfører, Class of …, fanhumør-tekst (I2, P3, P5, N4) | 1.2 | S hver | Ingen | Billige og stærke identitetsmarkører |
| 7 | Klubrangering + rival (A3, A5) | L2/1.3 | M | Lav | Rullende, kan ikke "låses". Koordineres med R1 (omdømme) |
| 8 | Titelbannere og trofæskab i klubverdenen (PL1, PL2) | 1.2 | S–M + grafik | Ingen | Sted. Kræver iPhone-baseline |
| 9 | Kontinental → klub-VM, by og lokalsamfund | 1.4/L4 | L | Middel | Sent indhold. Niche, men nødvendigt efter 250 t |

---

## 6. Billige gevinster, der kan følge med i L1 uden at forsinke den

**Kriterier (alle skal være opfyldt):**
1. Læser kun data, som L1-a alligevel gemmer (`ls`), eller som kan udledes af det. **Ingen nye save-felter.**
2. Ingen økonomi-, RNG- eller reklameændring. Golden tests er uberørte.
3. Ingen ny skærm ud over de skærme, 04/07 allerede planlægger (afdelingshero, hub, banner, holdside, trofæskab, Season review-kort).
4. Højst ~1 udviklerdag hver inkl. VoiceOver-label.
5. **Kan droppes enkeltvis uden konsekvens.** Er L1-b/c presset, udskydes de til 1.2. De er *ikke* L1-krav.

| # | Medløber | Hvor (04-komponent) | Data | Note |
|---|---|---|---|---|
| **C1** | "HOMEGROWN"-chip + karrierespor (C·Y·T·A·S) på spillerrækker | `squad.tsx` spillerliste | `car[].k` + stints | Ærlighed: spillere fra før migrationen vises "Tracked from Talent" (05 §2.3). Opfind intet |
| **C2** | "Next ambition"-linje i afdelingsheroen ("Youth A: 2 pts from promotion · 3 to play", "Next: Div 6 title") | Afdelingshero (04 §4.5) | Tabel + kalender | Svarer til 05 (a)1 |
| **C3** | Overskriftsregler for kampdagsbannerets highlight + rekordbrud som highlight-type | `MatchBanner` `matchday` | `MatchdaySummary` + `rec` | Kun tekstskabeloner. Prioritet: titel > oprykning > rekord > nedrykning > walkover |
| **C4** | Season review: "Player of the Season" pr. afdeling (flest mål) + én overskrift | Season review-kort (04 Flow D) | `car` mål, `rec.topScorerSeason` | Mål-attribution findes i prototypen (isoleret RNG) |
| **C5** | "CLUB FIRST"-markering på trofæer og feed + låste mål: Junior Double/Treble/Crown | `TrophyTile` (låst variant) | `cab`, `book` | 07 U8 skjuler *fremtidige turneringer*. Disse mål findes allerede i L1-data og er derfor ikke løfter om nyt indhold |
| **C6** | Badge-trapper uden penge (fx 1/5/10/25/50/100 A-titler, 1/10/50/100 hjemmeavlede seniorer, 1/3/5/10 Div 1-titler pr. liga) | `more.tsx` Milestones / trofæskab | `ttl`, `cab`, `car`/`alu` | Ingen cash (03 §3.3: senere milepæle kun som badges). Målt: lukker 10–50 t-hullet til 4–12 t for 5/6 strategier |
| C7 | "Est. Season 1" i trofæskabets hero | Trofæskab | `book`/kalender | Valgfri. Meget lille |
| C8 | Klubnavn som undertitel på egne ungdomshold ("Evergreen U14") | Holdside-header | `g.club` | Valgfri |

**Ikke L1** (selv om det er fristende): spillerkort, HoF-UI, hjemmebanenavn (nyt felt), anfører (kræver regel og test), Season Challenge (nyt felt og balance) og alt grafisk i klubverdenen (performancebaseline først).

---

## 7. Tilgængelighed og performance (krav til alt ovenfor)

- **Tilgængelighed (04 §7):**
  - Farve aldrig alene: karrierespor, trofæstatus og fanhumør har altid tekst.
  - Hver ny linje er ét VoiceOver-element med en fuld sætning.
  - Tap-mål ≥ 44 pt.
  - Dynamic Type: spillernavn trunkeres før tal, og karrieresporet skifter til "5 departments" ved stor tekst.
  - Reduce Motion: ingen konfetti eller animation ved titler, kun fed tekst.
- **Ingen nye popups.** Alle øjeblikke er kort i eksisterende flader. Season review vises én gang pr. sæson, og afskeder samles pr. sæson.
- **Performance (04 §8, 05 §6):**
  - Alle afledte tekster beregnes én gang pr. kampdag eller sæson, enten i `MatchdaySummary` eller i en memoiseret selector. Aldrig ved hvert 1-sekunds-tick.
  - Club History og HoF bruger `FlatList` med fast rækkehøjde.
  - Afledninger må ikke gennemløbe `book` (200) eller `alu` (300) ved hver render.
- **Save:** C1–C8 tilføjer 0 bytes. 1.2-idéerne tilføjer små felter i `ls` (ground-navn < 40 B, Season Challenge < 100 B, Era-ring ~40 × 50 B ≈ 2 KB, estimat). Det er inden for 05's budget (flader ud ved ~129 KB).
- **RNG:** Al kosmetik (overskrifter, trænernavne) bruger afledt hash, aldrig `g.rng` (10 §13.1, 05 §5).

---

## 8. Risici

| Risiko | Vurdering | Afbødning |
|---|---|---|
| Medløbere skubber L1 | Middel, hvis de behandles som krav | §6-kriterierne: hver kan droppes. TL beslutter pr. PR |
| "Rytme uden mening" (titel #140) | Høj sent i spillet (målt rytme, §3.2) | Indramning: Season Challenge, Era-mål, "Club first", rekorder |
| Badge-inflation (for mange badges, så ingen betyder noget) | Middel | Geometriske trapper, maks. ~6 trin pr. type, og kun A-hold tæller (03 E3) |
| Era-/Challenge-belønninger bliver økonomi | Middel, hvis der gives penge | Kun badges og historiebog. Eventuelle penge kun som engangsbeløb (påvirker ikke pakke-referencen, 10 §13.5) og kræver ny 03-kørsel |
| Hukommelsen løber fuld (HoF 100, alumner 300) | Målt: lofterne nås ~250 t (05 §4) | Stigende optagelseskrav. Era-"Legends wall" (11 navne pr. Era, lille) |
| Tal på Club-fanen flyttes ned, og tycoon-spillere savner dem | Lav–middel | Én sammenklappet finanslinje med Net. Business-fanen er uændret |
| Gamle saves har ingen karrierehistorik | Sikker | "Tracked from …" og flag 16 (05 §2.3). Vis aldrig opfundne data |
| Mål for ungdomsstrategier gavner kun visse strategier (Double/Treble = 0 for Senior/Kommerciel, og kun 26–30 % sene sæsoner med A-holdsbevægelse) | Middel | Season Challenge genererer mål efter klubbens profil. Senior-mål (Century, Div 1-sæsoner) findes også. Strategiforskelle: se R1 |
| Simulationens bots ≠ mennesker | Kendt | Alle frafaldsrisici er vurderinger. Mål efter TestFlight: D1/D7/D30 og sessionslængde ved 10/50/100 t |
| Performance af nye klubverden-detaljer | Ukendt (ikke målt på iPhone) | Kun efter 07 T5/L1-d-målingen |

---

## 9. Beslutninger til ejeren

Anbefalingen står med **fed**.

1. **Kravet til målstigen:** Godkend "højst ~7 aktive timer (én casual uge) uden et nyt synligt mål" som designkrav for 1.2–1.4. *Alternativ:* 14 t (engageret uge).
2. **L1-medløbere C1–C6:** **Tillad dem som valgfrie opgaver i L1-b/L1-c, som droppes ved tidspres** (§6). *Alternativ:* alt til 1.2.
3. **Badge-trapper uden penge (C6):** **Ja, kun badges og historiebog.** *Alternativ:* skalerede pengebeløb (kræver ny økonomikørsel).
4. **Låste mål Double/Treble/Crown i trofæskabet:** **Ja.** De findes i L1-data og er ikke løfter om ny feature. Fremtidige turneringer forbliver skjulte (07 U8).
5. **Season Challenge:** **Ryk fra 1.3 til 1.2/L2**, med badge-/historiebogsbelønning. *Alternativ:* behold Board Brief i 1.3 med engangsbeløb.
6. **Eras (25 sæsoner, intet nulstilles):** **Godkend princippet til L2/1.3.**
7. **Prestige:** **Bekræft: ingen nulstilling og ingen ekstra save-slots** i 1.2–1.4.
8. **Club-fanen:** **"Club pulse" øverst og finanser sammenklappet til én linje** (U1). *Alternativ:* uændret rækkefølge.
9. **Hjemmebanenavn (I2) i 1.2** som felt i `ls`: **Ja.**
10. **Navngivne trænere kun kosmetisk (P7):** **Ja, ingen træningsrabat.** 10 idé E (mentor med rabat) forbliver parkeret.
11. **Hall of Fame-loft:** **Bevar 100 med stigende optagelseskrav + en lille "Legends wall" pr. Era.** *Alternativ:* hæv loftet (save-størrelse).
12. **Måling efter TestFlight:** **Tilføj anonyme, aggregerede målepunkter for retention (D1/D7/D30, aktive timer ved frafald)**, *hvis* privatlivspolitikken tillader det. Ellers forbliver alle frafaldstal i denne rapport vurderinger. Kræver separat beslutning (privatliv, 09).

---

## 10. Kørsler (alle kørt af mig i denne session, fra `/home/user/fci-league`)

```bash
artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-retention-novelty.ts \
  --bundle --platform=node --outfile=/var/tmp/fci-r2/novelty.cjs
# 6 strategier × {active, sporadic}, seed 0, 60.000 aktive min (= 1.000 t):
for st in youth talent elite senior commercial balanced; do for pr in active sporadic; do
  node /var/tmp/fci-r2/novelty.cjs $st $pr 0 60000; done; done
# robusthed: seed 1, aktiv
node /var/tmp/fci-r2/novelty.cjs balanced active 1 60000
node /var/tmp/fci-r2/novelty.cjs youth active 1 60000
python3 CLAUDE_REVIEW/league-system/simulations/research-retention-summary.py
```

**Output:** `simulations/research-retention-out/novelty-<strategi>-<profil>-s<seed>.json` (alle begivenheder med tidspunkt) og `summary.md`.

**Ikke kørt:**
- Appens `*.check.ts` (ingen app-kode ændret).
- Intet på iPhone eller TestFlight.
- Ingen målinger på rigtige spillere.
- Mockups i §4.3 er kun tekst. Der er ikke lavet billeder.

**Forbehold for målingen:**
- Bots, prototypens 6-holdsgrupper uden "2 op fra bunden", og senior på motorens 60-minutters kalender.
- Talentfabrik-botten når aldrig senior Div 10 (bot-egenskab, også i 02).
