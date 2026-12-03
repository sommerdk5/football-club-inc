# R2b – Season Challenge: vælg 1 af 3 udfordringer ved hver sæsonstart (koncept til 1.2)

**Rolle:** Player Retention + UX/Game Feel · **Dato:** 3. december 2026 · **Branch/worktree:** `claude/league-system-design`
**Status:** Koncept og simulering. Ingen eksisterende fil er ændret, og intet er committet.

**Mine filer:**
- denne rapport
- `simulations/research-retention-challenge.ts` (generator + simulering)
- `simulations/research-retention-challenge-summary.py`
- `simulations/research-retention-out/challenge-*.json` + `challenge-summary.md`
- Bundles ligger i `/var/tmp/fci-r2/`.

**Ejerens bindende krav:**
> "Ved hver sæsonstart skal spilleren kunne vælge mellem tre relevante udfordringer. Udfordringerne skal tilpasses klubbens størrelse, udvikling, identitet og historik. Belønninger skal primært være sportslige præstationer, trofæer, anerkendelse og historiske milepæle. Systemet skal være interessant efter både 10, 100, 500 og 1.000 timers spil."

**Rammer:**
- Development League er godkendt (alle hold spiller).
- Omdømme er sportsligt, ikke økonomisk (R1 §5).
- Emergente identiteter (Talent Factory, Academy Powerhouse, Community Club, Commercial Powerhouse, Sporting Giant) designes af R1/R1b. **Her bruges kun en simpel proxy.** Den rigtige identitet kommer fra R1b's regler (R1 §2.6).
- Ingen penge-motor, ingen pay-to-complete, ingen straf ved fiasko.

**Mærkning:** "Målt (R2b)" = mine kørsler i denne session (§9). Alt andet er design eller vurdering.

---

## 1. Sammenfatning

1. **Sværhedsgraden kan styres præcist ud fra klubbens målbare tilstand.** Generatoren estimerer chancen p̂ for hver kandidat:
   - **Holdudfordringer:** Monte Carlo af den kommende sæson med de faktiske gruppestyrker (60 simulerede sæsoner, egen RNG, ingen påvirkning af ligaen).
   - **Udviklingsudfordringer:** kvantiler af klubbens egne sidste 10 sæsoner.
   - **Selvkalibrering:** forventet mod faktisk pr. skabelon for netop denne klub, loft 0,5–1,5.
   - Målt (R2b) over 10 kørsler à 1.000 t og 39.998 tilbud: p̂ 0,2–0,9 rammer faktisk 0,27–0,77. Spandene 0,3–0,8 ligger inden for ±0,04.
2. **Gennemførelse 49,5–53,6 % for alle strategier (mål 40–70 %).** Målt (R2b), passivt: bots ændrer ikke adfærd for udfordringen, og spilleren vælger tilfældigt mellem de tre.
   - Spredningen mellem strategier er **4,1 procentpoint** (Talentfabrik 49,5 %, Ungdomsfokus 53,6 %).
   - Gennemsnitlig tilbudt p̂ er 0,509–0,533 for alle.
   - **Ingen strategi får systematisk lettere udfordringer.**
   - Slots: **safe** p̂ ≈ 0,68–0,74 → faktisk 0,65–0,75 · **stretch** 0,30–0,34 → 0,28–0,38 · **identity** 0,51–0,57 → 0,49–0,59.
3. **Interesse efter 10/100/500/1.000 t:**
   - Et nyt synligt mål kommer pr. konstruktion hver sæson (maks. hul 0,83 t i alle vinduer).
   - Det strengere mål er det største hul mellem **gennemførte** udfordringer. Målt (R2b):
     - 0–10 t: 2,5–5 t
     - 10–100 t: 4,2–7,5 t
     - 100–500 t: 5–11,7 t
     - 500–1.000 t: 5–9,2 t
   - Kravet om ca. 7 t holder i 0–100 t. Sent overskrides det i 6 af 20 vinduer (op til 11,7 t = 14 sæsoner uden succes ved tilfældigt valg).
   - **Forslag:** en "comeback-regel" (§3.6), der gør det sikre tilbud ekstra sikkert efter 4 fiaskoer i træk. Ikke simuleret.
4. **Variation:**
   - 17–21 forskellige skabeloner gennemføres første gang pr. kørsel. Den sidste "første gang" kommer først efter 325–903 t, så der er nyt helt ind i sen-spillet.
   - **Men** sportslige skabeloner fylder 58–64 % af tilbuddene (Talentfabrik: 33 % sport, 56 % udvikling). Youth/club/history er under 10 %.
   - **Anbefaling:** hård kategorikvote (højst ét rent sportsligt tilbud i alt) og flere history-, youth- og identitetsskabeloner (§2).
5. **Belønning:**
   - badge + historiebogslinje + trofæskabsplakette
   - **Club History-legacy** (R1's CH-dimension, som kun driver identitet og visning)
   - Era-mål tæller til Era-karakter (R2 A2)
   - **Ingen penge.** Begrundelse i §4.
   - **Fiasko:** ingen straf, kun en neutral linje.
6. **Data:** `ls.ch` ≈ 60–90 B aktivt + ca. 1 KB historik og kalibrering (§5).
7. **Fejl fundet i simuleringen, der skal rettes før implementering:**
   - `register-b` er dårligt kalibreret (p̂ 0,50 → faktisk 0,01): fjernes eller får p̂ fra holdets spillerprognose.
   - `invincibles` (0,10 → 0,04), `new-best` (0,59 rå → 0,27) og `streak-record` (0,54 → 0,13) overvurderes, fordi spillere rykkes op midt i sæsonen og holdet svækkes. Selvkalibreringen dæmper det, men en "midtsæson-svækkelse" bør indgå i Monte Carlo.

---

## 2. Katalog (36 skabeloner)

Kolonnen "Sim." = med i simuleringen (✔) eller kun design (–). UI-tekster er engelske. `{T}` = hold, `{n}` = mål tilpasset klubben.

| # | Kategori | Skabelon (UI) | Relevant når | Sværhed fra | Identitet (R1) | Sim. |
|---|---|---|---|---|---|---|
| 1 | Sporting | Win {League} Div {d} with {T} | Altid, hvis p̂ ≥ 0,08 | MC P(1.) | Alle | ✔ |
| 2 | Sporting | Finish in the top {2/3} with {T} | Altid | MC | Alle | ✔ |
| 3 | Sporting | Keep {T} in Div {d} | Ikke bunddivision, p̂ < 0,9 | MC | – | ✔ |
| 4 | Sporting | Finish above {navngiven fiktiv klub} with {T} | Klubben nærmest over os i styrke | MC | Sporting Giant | ✔ |
| 5 | Sporting | Collect {n}+ points with {T} | Altid | MC-kvantil efter slot | – | ✔ |
| 6 | Sporting | Score {n}+ league goals with {T} | Altid | MC-kvantil | – | ✔ |
| 7 | Sporting | Concede {n} or fewer with {T} | Altid | MC-kvantil | – | ✔ |
| 8 | Sporting | Win {n} in a row with {T} | Altid | MC-kvantil | – | ✔ |
| 9 | Sporting | Go unbeaten all season with {T} | p̂ ≥ 0,08 | MC | Sporting Giant | ✔ |
| 10 | Youth | Win two junior league titles | ≥ 2 junior-A-hold | Poisson-binomial af MC | Community / Academy | ✔ |
| 11 | Youth | Win promotion with two junior teams | ≥ 2 ikke i Div 1 | Poisson-binomial | Community / Talent Factory | ✔ |
| 12 | Youth | Every junior A team finishes in the top half | ≥ 2 hold | Produkt | Community / Academy | ✔ |
| 13 | Youth | Junior Double: two Division 1 titles | ≥ 2 i Div 1 | Poisson-binomial | Community / Academy | ✔ |
| 14 | Youth | Youth A and Children A both promoted (afdelingspar) | Begge kan rykke op | MC-produkt | Community Club | – |
| 15 | Development | Promote {n} academy players to the Senior squad | ≥ 3 sæsoners historik | Klubbens egen kvantil | Talent Factory / Academy | ✔ |
| 16 | Development | Promote {n} players to the next department | Historik | Kvantil | Talent Factory | ✔ |
| 17 | Development | Move {n} Children players up to Youth | Historik | Kvantil | Community / Talent Factory | ✔ |
| 18 | Development | Develop {n} players to their department ceiling | Historik, **kun efter sæson 12** (§3.5) | Kvantil | Talent Factory / Academy | ✔ |
| 19 | Development | Give a debut to {n} players from your own Children | Historik | Kvantil (R2c-data) | Community Club | – |
| 20 | Club | No walkovers anywhere in the club this season | Walkover inden for 10 sæsoner | Historisk andel | Community Club | ✔ |
| 21 | Club | Field 11 homegrown seniors | 8–10 homegrown nu | Prognose | Talent Factory / Community | ✔ (p̂ 0,50 → 0,36) |
| 22 | Club | Register {Dept} B for next season | Afdelingen er tæt på dobbelt format | **Skal omdesignes** (målt 0,01) | Community Club | ✔ |
| 23 | Club | Every department plays this season (tidligt spil) | Før alle fem spiller | Prognose | – | – |
| 24 | History | First ever {League} Div {d} title | Aldrig vundet her | MC | – | ✔ |
| 25 | History | Take {T} to Division {d−1} for the first time | Ny bedste division mulig | MC | – | ✔ |
| 26 | History | Back-to-back titles for {T} | Vandt sidste sæson | MC | Sporting Giant | ✔ |
| 27 | History | Bounce straight back with {T} | Rykkede ned sidste sæson | MC | – | ✔ |
| 28 | History | Beat {T}'s best Div {d} season ({n} pts) | Rekord findes | MC | – | ✔ |
| 29 | History | Break {T}'s record of {n} wins in a row | Rekord ≥ 3 | MC (overvurderet) | – | ✔ |
| 30 | History | Win a title on the club's {Nth} anniversary season (S25/50/100) | Jubilæumssæson | MC | – | – |
| 31 | History/person (R2c) | Help {player} reach {50/100/250} club goals | Spiller tæt på milepæl | Målrate × resterende kampe | – | – (1.3+) |
| 32 | History/person (R2c) | Break {legend}'s record of {n} goals in a season | Kandidat inden for rækkevidde | Prognose | – | – (1.3+) |
| 33 | Era | Junior Treble: three Division 1 titles | ≥ 3 i Div 1 | Poisson-binomial | – | ✔ |
| 34 | Era | Junior Crown: all four Division 1 titles | 4 i Div 1 | Poisson-binomial | – | ✔ |
| 35 | Era | Senior Division 1 title plus two junior Division 1 titles | Senior + ≥ 2 i Div 1 | Produkt | Sporting Giant | ✔ |
| 36 | Era | The Invincibles: Senior unbeaten in Division 1 | Senior i Div 1 | MC (overvurderet) | Sporting Giant | ✔ |

**Senere udvidelser (1.3+, ikke simuleret):** "Reach the Cup quarter-finals", "Win the derby double" (rival) og "Win the youth cup with {Dept}". Identitetsskabeloner pr. R1b-identitet (fx Talent Factory: "Export 3 players who later star elsewhere", kosmetisk via R2c "Where are they now"). De bindes til R1b's identitetsscore i stedet for min proxy.

**Bevidst udeladt (pay-to-complete):**
- alt, hvis mål er et køb: stadion, kontorer, kapacitet, faciliteter, kasse, fans og tilskuere (fans og tilskuere kan købes indirekte via marketing og VIP)
- indtægt
- "Commercial Powerhouse" får derfor sportslige seniorudfordringer (top 3, point, over rivalen) og ikke kommercielle mål

---

## 3. Generator

### 3.1 Trin ved hver sæsonstart (når de nye grupper er dannet)
1. **Kandidater:** Alle relevante skabeloner for klubbens registrerede A-hold + senior + klub-brede skabeloner (§2, kolonnen "Relevant når").
2. **Estimér p̂:**
   - Holdudfordringer: 60 Monte Carlo-sæsoner med holdets nuværende styrke mod gruppens faktiske modstandere. Samme målmodel som ligaen (`expectedGoals`, hjemmefordel 1,05), **egen RNG** (hash af seed + sæson). Ligaens `rng` og `g.rng` røres ikke.
   - Klub-brede kombinationer: Poisson-binomial over holdenes p̂ (uafhængighed antaget).
   - Udvikling: andel af klubbens sidste 10 sæsoner, hvor målet blev nået.
3. **Tilpas mål:** Talmål (point, mål, indkomne mål, stime, antal oprykkede) sættes som en kvantil, der rammer slottets bånd. Fx "Collect 14+ points" er valgt, så P ≈ 0,76 for safe.
4. **Selvkalibrering:** p̂ × (gennemført + 2)/(Σp̂ + 2) for skabelonen i *denne* klubs historik, begrænset til 0,5–1,5. Det er "tilpasset historik" i ejerens forstand og retter modelfejl over tid.
5. **Aldrig umulig:** Kandidater med p̂ < 0,08 kasseres (era: < 0,05).
6. **Vælg tre:**

   | Slot | Bånd, sæson 1–12 | Bånd fra sæson 13 | Bemærkning |
   |---|---|---|---|
   | **Safe** | 0,75–0,97 | 0,60–0,92 | – |
   | **Stretch** | 0,30–0,55 | 0,15–0,45 | Erstattes af et **Era**-tilbud (p̂ ≥ 0,05), hvis et findes og der ikke har været et i 10 sæsoner |
   | **Identity** | 0,50–0,85 | 0,35–0,75 | Kandidater, der er mærket med klubbens identitet (R1b) |

   Scoren er afstand til båndet + 0,12 for samme kategori som et allerede valgt tilbud + 0,3 for gentagelse af samme skabelon og hold inden for **5 sæsoner**. Tie-break sker med en hash, så tilbuddene varierer.
7. **Ingen dubletter:** De tre tilbud er altid tre forskellige skabeloner.

### 3.2 Tilpasning til klubbens størrelse, udvikling, identitet og historik (ejerkrav)
| Krav | Hvordan |
|---|---|
| Størrelse | Kun hold, der faktisk spiller. Klub-brede skabeloner kræver ≥ 2 hold. Tidligt spil bruger blidere bånd |
| Udvikling | Udviklingsmål er kvantiler af klubbens egne sidste 10 sæsoner, så de vokser med klubben |
| Identitet | Identity-slot trækker fra skabeloner mærket med R1b-identiteten |
| Historik | History-skabeloner (første titel her, back-to-back, comeback, egne rekorder) og selvkalibrering pr. skabelon |

### 3.3 Spillerens valg og idle-spillere
- Et tryk vælger. Vælger spilleren ikke før første kampdag, vælges **safe** automatisk. Det betyder "ingen straf for at være idle".
- Valget låses ved første kampdag, så man ikke kan skifte til det, der tilfældigvis går godt.

### 3.4 Fiasko
- Ingen straf: ingen tab af omdømme, legacy eller penge.
- Season review viser én neutral linje ("Challenge not completed – Youth A finished 3rd, needed top 2").
- Det adskiller sig bevidst fra R1 §5.2 (c), der foreslog −legacy for bestyrelsesmål. Ejeren har nu bedt om, at fiasko ikke straffes.

### 3.5 Ingen pay-to-complete
- Ingen skabelon har et købbart mål (§2 udeladt).
- **Udviklingsskabeloner kan i princippet fremskyndes med cash** (træning). I sen-spillet er en pakke 3–6 minutters indtjening værd (03-game-economy F4), så det er uden betydning. I tidligt spil kunne en pakke gøre "Develop {n} to ceiling" til et køb. **Derfor tilbydes udviklingsskabeloner først fra sæson 13** (ca. 10 t).
  - *Bemærk:* Simuleringen brugte ikke den regel for alle udviklingsskabeloner. "Kun fra sæson 13" er en designregel, der skal med i implementeringen.
- Udfordringer kan aldrig købes, springes over mod betaling eller "gentages" mod betaling.

### 3.6 Comeback-regel (forslag, ikke simuleret)
- Efter 4 mislykkede udfordringer i træk løftes safe-båndet til 0,85–0,97 for næste sæson.
- Den længste målte stime uden succes var 7–13 sæsoner ved *tilfældigt* valg. Med reglen og safe-valg forventes den under ca. 6 sæsoner (≈ 5 t). Ikke målt.

---

## 4. Belønninger

| Belønning | Hvad | Økonomi |
|---|---|---|
| **Challenge badge** + tæller pr. kategori | "Challenges completed 37 · Sporting 20 · Youth 6 · History 8 · Era 1". Trappe-badges 1/5/10/25/50/100/250/500 | Ingen |
| **Historiebogslinje** | "S41 · Challenge: Youth A back-to-back champions ✔" | Ingen |
| **Plakette i trofæskabet** | Kun for Era-udfordringer og history-skabeloner (sjældne, mindeværdige) | Ingen |
| **Club History-legacy** (R1 CH-dimension) | safe +3, identity +6, stretch +10, era +25. Samme henfald (−2 %/sæson) og loft som R1 | Ingen. CH driver kun identitet og visning (R1 §5.1) |
| **Era-karakter** | Gennemførte udfordringer tæller i Era review (R2 A2) | Ingen |

**Hvorfor ingen penge:**
- Faste beløb er værdiløse sent og mærkbare tidligt (03 §3.5, 03-game-economy F2: belønninger mister værdi efter ca. 15 t).
- Skalerede beløb ville være en ny løbende pengestrøm. Den hæver pakkernes referencerate og kræver ny økonomikørsel (10 §13.5).
- Ejeren beder om sportslige og historiske belønninger.

**Alternativ:** et "ubetydeligt" engangsbeløb (≤ 1 min indtjening). Jeg anbefaler det ikke, fordi det sender et forkert signal for meget lidt værdi.

---

## 5. Datamodel i `ls` (1.2, additivt, `ls.rev`-bump)

```ts
ls.ch?: {
  s: number;                                  // sæson for tilbuddet
  o: [tpl: number, team: number, n: number, p100: number][]; // 3 tilbud: skabelon-id, hold-id (-1 = klub), mål, p̂×100
  c: number;                                  // valgt indeks (-1 = ikke valgt endnu → auto safe ved MD1)
  pr?: number;                                // fremskridt til HUD (afledt, kan udelades)
};
ls.chH?: [season: number, tpl: number, slot: number, ok: 0 | 1][];   // ring, 40 sæsoner
ls.chCal?: [tpl: number, sumP100: number, ok: number][];              // selvkalibrering, ≤ 36 skabeloner
ls.chN?: [sporting, youth, development, club, history, era];          // gennemførte pr. kategori (for evigt)
```

**Størrelse (estimat, JSON):**
- `ch` aktiv ca. 60–90 B
- `chH` 40 × ~14 B ≈ 0,6 KB
- `chCal` ≤ 36 × ~12 B ≈ 0,4 KB
- `chN` 30 B
- **I alt ca. 1,1 KB**, uafhængigt af spilletid (alt har loft)

Kandidater og Monte Carlo gemmes ikke. De genberegnes deterministisk ved sæsonstart. Cooldown (5 sæsoner) læses af `chH`.

**Performance:** Monte Carlo kører én gang pr. sæsonstart: ≤ 5 hold × 60 sæsoner × 30 kampe = 9.000 Poisson-par.
- Målt i Node: hele generatoren påvirkede ikke 1.000 t-kørslernes tidsskala synligt (minutter, domineret af motoren).
- Det er **ikke målt isoleret og ikke på iPhone.** Det skal tidsmåles på enheden. Kan sænkes til 30 sæsoner eller spredes over de første ticks.

---

## 6. UI-øjeblikke (engelsk UI, tekst-mockups)

**Season start-kort** (League › Matchday-hubbens hero ved sæsonstart. Ikke modal, ingen reklame):
```
│ SEASON 42 · CHOOSE YOUR CHALLENGE                     MD1 in 4:12 │
│ ┌ SAFE ───────────────┐ ┌ STRETCH ─────────────┐ ┌ ACADEMY POWERHOUSE ┐ │
│ │ Finish top 3        │ │ Back-to-back titles  │ │ Promote 3 academy  │ │
│ │ with Youth A        │ │ for Talent A         │ │ players to Senior  │ │
│ │ Likely              │ │ Long shot            │ │ Even chance        │ │
│ └─────────────────────┘ └──────────────────────┘ └────────────────────┘ │
│ Not chosen by Matchday 1? We'll take the safe one.                     │
```
- Sværhed vises som ord (Likely / Even chance / Long shot), ikke som procent. Det beskytter mod "optimering" og er lettere at læse.
- VoiceOver: hvert kort er én knap: "Stretch challenge: Back-to-back titles for Talent A. Long shot."
- Tap-mål ≥ 44 pt. På smal skærm stables kortene lodret.

**Fremskridt:**
- HUD-chip (genbrug af eksisterende quick-chip-plads, 04 §9): `CHALLENGE · 14/19 pts`. Den opdateres kun på kampdage.
- Afdelingssiden (Squad › Youth) viser samme linje i League-kortet, hvis udfordringen gælder afdelingen.
- Ingen push. Ingen popups midt i sæsonen.

**Sæsonslut:** linje i "Story of the season" (R2 M-1): `CHALLENGE COMPLETE · Back-to-back champions · +Club History` eller den neutrale linje ved fiasko. Badge-trin vises samme sted.

---

## 7. Simulering (Målt, R2b)

**Opsætning:**
- Samme opsætning som R2 novelty: uændret motor, ligaprototype (tuned, 6 hold/gruppe, maks. 3 ligahold) og 02's bots.
- 10 kørsler à 1.000 aktive timer (1.200 sæsoner):
  - 6 strategier aktiv/seed 0
  - Balanceret sporadisk + seed 1
  - Senior sporadisk
  - Talentfabrik sporadisk
- Spillerens valg = ensartet tilfældigt. **Alle tre tilbud evalueres alligevel**, så slot-tallene dækker også de fravalgte.
- **Bots reagerer ikke på udfordringen.** Tallene er passive, og en rigtig spiller kan hæve sine odds (fx holde spillere tilbage for at vinde titlen). Udfordringer, hvor reaktion hjælper meget (udvikling, "homegrown XI"), vil derfor være lettere for mennesker.

### 7.1 Gennemførelse og fairness

| Strategi · profil · seed | Valgt gennemført | 0–10 t | 10–100 t | 100–500 t | 500–1.000 t | Safe p̂→faktisk | Stretch | Identity | Era: n, faktisk |
|---|---:|---:|---:|---:|---:|---|---|---|---|
| Balanceret · aktiv · 0 | 51,5 % | 50 % | 55,6 % | 51,7 % | 50,7 % | 0,73→0,70 | 0,30→0,32 | 0,54→0,56 | 20, 5 % |
| Balanceret · aktiv · 1 | 51,6 % | 50 % | 60,2 % | 51,7 % | 50,0 % | 0,73→0,70 | 0,31→0,32 | 0,55→0,53 | 11, 0 % |
| Balanceret · sporadisk · 0 | 52,1 % | 50 % | 51,9 % | 52,9 % | 51,5 % | 0,74→0,71 | 0,31→0,35 | 0,54→0,53 | 31, 6,5 % |
| Ungdomsfokus · aktiv · 0 | 53,6 % | 75 % | 46,3 % | 53,5 % | 54,5 % | 0,73→0,73 | 0,31→0,34 | 0,53→0,52 | 12, 0 % |
| Eliteakademi · aktiv · 0 | 52,4 % | 41,7 % | 52,8 % | 54,4 % | 51,0 % | 0,74→0,75 | 0,32→0,35 | 0,51→0,51 | 38, 7,9 % |
| Seniorfokus · aktiv · 0 | 53,2 % | 41,7 % | 57,4 % | 52,7 % | 53,0 % | 0,74→0,70 | 0,34→0,37 | 0,52→0,52 | 11, 0 % |
| Seniorfokus · sporadisk · 0 | 50,7 % | 41,7 % | 50,9 % | 54,8 % | 47,5 % | 0,74→0,71 | 0,30→0,34 | 0,53→0,52 | 13, 0 % |
| Kommerciel · aktiv · 0 | 51,4 % | 58,3 % | 49,1 % | 51,7 % | 51,5 % | 0,73→0,71 | 0,33→0,38 | 0,53→0,51 | 23, 4,3 % |
| Talentfabrik · aktiv · 0 | 49,5 % | 50 % | 44,4 % | 50,6 % | 49,5 % | 0,71→0,66 | 0,30→0,30 | 0,52→0,49 | 0 |
| Talentfabrik · sporadisk · 0 | 50,9 % | 58,3 % | 47,2 % | 51,2 % | 51,2 % | 0,68→0,65 | 0,30→0,28 | 0,57→0,59 | 0 |

**Aflæsning:**
- **Mål 40–70 % er opfyldt i alle kørsler og alle vinduer fra 10 t.** I 0–10 t (12 sæsoner) svinger det 42–75 %. Det er få sæsoner og derfor stor statistisk usikkerhed.
- **Fairness:**
  - Gennemsnitlig tilbudt p̂ 0,509–0,533 og faktisk 49,5–53,6 % for alle strategier.
  - Talentfabrikken ligger lavest (safe 0,65–0,66), fordi dens hold konstant tømmes for spillere midt i sæsonen. Det er den samme modelfejl som i §1.7.
  - Ingen strategi får lettere udfordringer.
- **Era-udfordringer er sjældne og svære:** 11–38 tilbud pr. 1.000 t og 0–7,9 % gennemført. Talentfabrikken får ingen, fordi den aldrig har ≥ 3 hold i Division 1. Pas på: Era-mål belønner balancerede og ungdomsorienterede klubber (overlap med R1 §2.5).

### 7.2 Huller (krav ca. 7 aktive timer)

Største hul i aktive timer:

| Strategi · profil · seed | Nyt tilbud (alle vinduer) | Gennemført: 0–10 t | 10–100 t | 100–500 t | 500–1.000 t | Længste stime uden succes |
|---|---|---:|---:|---:|---:|---:|
| Balanceret · aktiv · 0 | 0,83 | 5,0 | 6,7 | **10,8** | 6,7 | 12 sæsoner |
| Balanceret · aktiv · 1 | 0,83 | 3,3 | 5,0 | 6,7 | **8,3** | 9 |
| Balanceret · sporadisk · 0 | 0,83 | 3,3 | 4,2 | **9,2** | 6,7 | 10 |
| Ungdomsfokus · aktiv · 0 | 0,83 | 2,5 | **7,5** | 5,8 | 5,0 | 8 |
| Eliteakademi · aktiv · 0 | 0,83 | 4,2 | 5,8 | 5,0 | 6,7 | 7 |
| Seniorfokus · aktiv · 0 | 0,83 | 2,5 | 5,0 | **7,5** | 5,8 | 8 |
| Seniorfokus · sporadisk · 0 | 0,83 | 2,5 | 4,2 | 6,7 | **9,2** | 10 |
| Kommerciel · aktiv · 0 | 0,83 | 2,5 | **7,5** | **11,7** | 6,7 | 13 |
| Talentfabrik · aktiv · 0 | 0,83 | 3,3 | 5,8 | **7,5** | **9,2** | 10 |
| Talentfabrik · sporadisk · 0 | 0,83 | 3,3 | 5,8 | 5,8 | **7,5** | 8 |

- Uden udfordringer (R2 §3.1) var hullet mellem *nye* begivenheder 50–500 t efter time 50.
- Med udfordringer er der et nyt mål hver sæson, og hullet mellem *succeser* er 2,5–11,7 t.
- 14 af 40 vinduer ligger over 7 t (fed). De fleste er på 7,5 t (9 sæsoner) eller lige over.
- Ved tilfældigt valg mellem de tre er det et rimeligt resultat. Comeback-reglen (§3.6) og safe-autovalg for idle-spillere bør bringe det under 7 t. **Ikke målt.**

### 7.3 Variation og kalibrering
- **Forskellige skabeloner gennemført mindst én gang:** 17–21 pr. kørsel. Sidste "første gang" efter 325–903 t.
- **Kategorifordeling af tilbud:** sporting 58–64 % (Talentfabrik 33–34 %), development 28–29 % (Talentfabrik 56–57 %), history 5–8 %, youth 0–5 %, club 0–4 %, era 0–1 %.
  - → **Anbefaling:** hård kvote (højst ét sporting-tilbud ud af tre) og flere history-, youth- og person-skabeloner (#14, #19, #23, #30–32).
  - Senior- og kommercielle klubber får 0 % youth-tilbud, fordi deres ungdomshold ikke er registreret eller står svagt. Det er korrekt "tilpasset klubbens størrelse", men gør menuen ensformig. Tilbuddene skal opveje det med development og history.
- **Kalibrering, alle 39.998 tilbud:**

  | p̂-spand | Faktisk |
  |---|---:|
  | 0,1–0,2 | 0,22 |
  | 0,2–0,3 | 0,27 |
  | 0,3–0,4 | 0,37 |
  | 0,4–0,5 | 0,45 |
  | 0,5–0,6 | 0,56 |
  | 0,6–0,7 | 0,64 |
  | 0,7–0,8 | 0,73 |
  | 0,8–0,9 | 0,77 |
  | 0,9–1,0 | 0,79 |

  Toppen overvurderes en smule, fordi holdet svækkes midt i sæsonen. Se `challenge-summary.md` for pr. skabelon.
- **Identitetsproxy:** Min proxy gav "sportingGiant" i 37–98 % af sæsonerne for flere strategier, fordi senior mætter i Division 1 (samme fund som R1 §2.6). **Brug R1b's identitet med hysterese, ikke min proxy.** Identity-slottets sværhed var uafhængig af proxyen (0,51–0,57).

### 7.4 Begrænsninger
- Bots reagerer ikke. Valget er tilfældigt.
- Én seed for de fleste strategier (seed 1 kun for Balanceret).
- Senior bruger prototypens senior på den fælles 50-minutters kalender (L2-antagelse). I L1 kører senior på motorens 60-minutters kalender.
- "2 op fra bunddivisionen" er ikke modelleret.
- Udviklingsskabeloner er ikke spærret i sæson 1–12 i simuleringen (§3.5). De gav ca. 29 % af tilbuddene i alle faser.

---

## 8. Interesse ved 10/100/500/1.000 t (vurdering ud fra §7)

| Timer | Hvad udfordringerne typisk er | Hvorfor de stadig er interessante |
|---|---|---|
| 10 | Point- og placeringsmål for Children/Youth A, første titel i en division, "keep Talent A up" | Lærer ligaen og afdelingerne at kende. Blide bånd: 42–75 % succes |
| 100 | Back-to-back, slå egne sæsonrekorder, oprykningspar i ungdommen, udviklingskvoter efter egen historik | Klubbens egen historie giver målene. Navngivne rivaler (#4) |
| 500 | History- og Era-mål (Treble, Senior + 2), jubilæer (#30), personmål (#31–32, R2c) | Sjældne Era-tilbud (ca. hver 10.–50. sæson). Rekordjagter med navngivne legender |
| 1.000 | Som 500 + Crown/Invincibles. Selvkalibreringen holder dem på ca. 50 % | Fortsat ca. 50 % succes. Nye "første gang"-gennemførelser helt til time 903 (målt) |

---

## 9. Kørsler (fra `/home/user/fci-league`)

```bash
artifacts/api-server/node_modules/.bin/esbuild CLAUDE_REVIEW/league-system/simulations/research-retention-challenge.ts \
  --bundle --platform=node --outfile=/var/tmp/fci-r2/challenge.cjs
for x in "youth active 0" "talent active 0" "elite active 0" "senior active 0" "commercial active 0" \
         "balanced active 0" "balanced sporadic 0" "senior sporadic 0" "balanced active 1" "talent sporadic 0"; do
  node /var/tmp/fci-r2/challenge.cjs $x 60000; done
python3 CLAUDE_REVIEW/league-system/simulations/research-retention-challenge-summary.py
```

- To kortere testkørsler (50 t og 100 t, Balanceret) blev brugt til at indføre selvkalibrering og blide startbånd.
- Ikke kørt: appens `*.check.ts` (ingen app-kode ændret) og intet på iPhone.

---

## 10. Beslutninger til ejeren

1. **Tre slots: Safe / Stretch / Identity**, Era-tilbud i Stretch-pladsen højst hver 10. sæson: **Godkend.**
2. **Sværhed som ord (Likely / Even chance / Long shot), ikke procent:** **Godkend.**
3. **Mål for gennemførelse ca. 50 % (målt 49,5–53,6 %)** med blide bånd i de første 12 sæsoner: **Godkend.**
4. **Ingen penge.** Belønning = badge, historiebog, plakette (history/era), Club History-legacy (R1 CH) og Era-karakter: **Godkend.** *Alternativ:* engangsbeløb ≤ 1 min indtjening (frarådes).
5. **Ingen straf ved fiasko.** Afviger fra R1's forslag om −legacy for bestyrelsesmål: **Godkend.**
6. **Autovalg af Safe for idle-spillere. Valget låses ved første kampdag:** **Godkend.**
7. **Ingen købbare mål.** Udviklingsmål først fra sæson 13: **Godkend.**
8. **Comeback-regel** (safe-bånd 0,85–0,97 efter 4 fiaskoer i træk): **Godkend til implementering + måling.**
9. **Kategorikvote:** højst ét rent sportsligt tilbud pr. sæsonstart: **Godkend.**
10. **Identitet fra R1b (med hysterese), ikke en separat proxy:** **Godkend.**
11. **Fase:** **1.2 med L1-data.** Era-skabeloner og Era-karakter når Eras findes (R2 A2). Personskabeloner (#31–32) med R2c i 1.3+.
12. **Krav før implementering:**
    - Monte Carlo med midtsæson-svækkelse
    - fjern eller omdesign `register-b`
    - iPhone-tidsmåling af generatoren
    - genkør denne simulering på L1-koden

    **Godkend.**
