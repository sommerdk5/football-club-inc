# R3 – Skalerbare ligaer uden et fast loft over antal hold

**Rolle:** game design + ligamotor. **Dato:** 3. december 2026.
**Opgave:** ejeren har gjort G5 ("højst 3 ligahold pr. afdeling") *foreløbig*: *"Vi ønsker ikke et permanent kunstigt loft over klubbens størrelse. Undersøg i stedet skalerbare ligasystemer, sammenfoldede oversigter og begrænsning af økonomiske belønninger frem for begrænsning af deltagende hold."* Desuden: G7-tilføjelsen (træningskampe indtil sæsonstart), Ø1 (milepæle må ikke kunne udbetales igen) og R1–R3 (flere hold må aldrig give flere reklamer).

**Afgrænsning:** omdømmevægtning (R1-\*) og fastholdelse (R2-\*) ejes af andre specialister. Her: sportslig struktur, titler, op/ned, walkovers, kampdagsliste, performance, save-størrelse, G7-oplevelsen og Ø1-beskyttelsen.

**Ærlighed om tal:** Alle tal markeret *målt* kommer fra kørsler, jeg selv har lavet i denne session (kommandoer i §14). Ingen iPhone er målt. Hvor jeg vurderer eller estimerer, står det. Ingen eksisterende fil er ændret; prototypen `prototype/league.ts` er kopieret til `simulations/research-scale-league.ts` og udvidet bag config-flag (defaults = prototypens adfærd).

---

## 1. Sammenfatning

1. **Et fast loft er ikke nødvendigt.** Mætningen kom ikke af "for mange hold", men af to strukturregler: (a) reservereglen, der stabler B, C, D … under A og lader dem vinde den samme division igen og igen uden at kunne rykke op, og (b) at overskudshold mødte bunddivisionens svage modstand. Begge kan fjernes uden at begrænse antallet af hold.
2. **Anbefaling: "League teams + Development League" (kode `par3dev`).**
   - Afdelingens tre bedste hold (A–C) spiller i den rigtige divisionsstige. Egne hold er altid i hver sin gruppe (ingen derbys), men **flere egne hold må gerne stå i samme division i parallelle grupper**. Dermed findes "promotion blocked" ikke længere.
   - Alle øvrige hold (D, E, … uden øvre grænse) spiller i **Development League**: hver sæson en ægte 6-holdsgruppe med modstandere **matchet til holdets egen styrke ved sæsonstart**, ingen op/nedrykning, gruppesejr kun i holdets egen historik.
   - Holdfordeling **"format først"**: hvert tilmeldt hold får først sit startformat (5/8/11), derefter fyldes bænkene.
   - Kampdagslisten **foldes sammen pr. afdeling**: én række for afdelingens bedste hold, egne rækker kun for nyheder på A–C, og én opsummeringsrække for resten. Ét tryk folder ud.
3. **Målt effekt (rigtig økonomimotor, 6 strategier, 100 t, aktiv, seed 0):** titler pr. holdsæson i stigen **0,11–0,29** (G5/cap3: 0,10–0,48; intet loft: 0,10–0,73), Development **0,09–0,13**, **0 blokerede oprykninger** (cap3: 0–108, intet loft: 0–511), **0 walkovers fra Development-hold**, sammenfoldet kampdagsliste **maks. 5–10 rækker**. Efter **1.000 t** (balanced/senior): blokeret **0** mod 1.023–1.068 i cap3, titler pr. holdsæson 0,17–0,19 mod 0,28–0,37. **Syntetisk ved 60 hold** (Node): 157 µs pr. kampdag, 1,05 ms ved sæsonskifte, sammenfoldet liste maks. 15 rækker (rå 60), ca. 40 KB for hold + grupper efter 1.000 t.
4. **G7 (målt):** Prototypens træningskampe virker teknisk (første synlige kamp på samme kampdag, som holdet kan stille fuldt hold), men (a) med prototypens holdfordeling tog det **median 58 min** fra holdpladsen opstod, til holdet kunne stille fuldt hold – med "format først" **4 min**; (b) under G5 spiller hold D+ **aldrig** (22 af 55 fuldtallige nye hold i kørslerne fik aldrig en synlig kamp); (c) træningskampene er **meningsløse kæmpesejre**: for ungdomshold median styrkeforhold ca. 6:1, 90–97 % sejre, 68–73 % med 4+ mål. Med matchet modstand (0,8 × egen styrke) bliver det 52–56 % sejre og 4–11 % storsejre. Ingen penge, reklamer eller rekorder kommer fra træningskampe i prototypen; den eneste kobling er milepælen "first match".
5. **Ø1 (testet i prototypen):** Engangsflag gemmes i det **eksisterende `g.claimed`** (uden for `ls`) med klub-nøgler `ls.kickoff`, `ls.youth-win`, `ls.two-leagues`, `ls.first-trophy`, `ls.four-leagues`. Udbetaling og flag sker i samme tilstandsovergang. Målt: præcis $60 i alle fem udnyttelsesscenarier (opløs/genopret hold, genindlæsning + gentaget claim, `ls` geninitialiseret, af-/genregistrering), $0 for et migreret gammelt save. En ledger inde i `ls` udbetalte $360 ved gentagen geninitialisering, og nøgler pr. hold udbetalte $160–240.
6. **Reklamer:** strukturen ændrer intet ved R1–R3. Development- og træningskampe er aldrig seniorkampe og bliver aldrig `kind: 'match'`-events. Ikke målt her; reglen i 07 §6 gælder uændret.

---

## 2. Problemet, som det blev målt før (02, 03, tables.md)

| Symptom | Tidligere målt | Årsag |
|---|---|---|
| Titler pr. holdsæson | 0,57–0,72 (default, 100 t og 1.000 t) | B/C/D… stablet under A i hver sin division, langt stærkere end divisionen |
| Blokerede oprykninger | 253–420 pr. 100 t (default); 4.176–5.011 pr. 1.000 t | Reservereglen: et hold må ikke rykke op i en division med et søskendehold |
| Academy-overløb | op til 8 Academy-hold, 131–160 spillere (genmålt §8) | Motoren opretter automatisk en holdplads pr. 20 spillere; ingen udgang fra Academy |
| Walkovers fra tømte reservehold | Balanced 1.080 pr. 1.000 t (default) | Prototypens fordeling fylder A til fuld trup (bænk inkl.) før B får nogen |
| Lange kampdagslister | Op til 20–30 linjer uden loft (01 §3.2-skøn) | Én linje pr. hold |

G5 (højst 3 ligahold) løste det ved at fjerne holdene fra ligaen. Det er præcis det, ejeren ikke ønsker.

---

## 3. Mulighederne

Alle varianter bygger på TL-anbefalingen fra 07: tuned stige (Division 1-median 3,6/4,8/6,0/7,2), **6 hold pr. gruppe** (10 kampdage = 50 min), **2 op fra bunddivisionen**, ellers 1/1, Senior forfeit. "2 op fra bunden" fandtes ikke i prototypen og er tilføjet i forskningskopien (`promoteBottom`).

| Kode | Mulighed (opgavens bogstav) | Regel |
|---|---|---|
| `cap3` | Reference: G5 | A–C i stigen, D+ træningstrupper uden kampe |
| `nocap` | Reference: intet loft | Alle hold i stigen, reserveregel (1 eget hold pr. division over bunden) |
| `par` | (b) | Alle hold i stigen, ubegrænset antal egne hold pr. division, men aldrig i samme gruppe (parallelle grupper) |
| `div2` | (b) | Højst 2 egne hold pr. division over bunden, hver sin gruppe |
| `devbottom` | (a, naiv) | A–C i stigen; D+ i parallelle bundgrupper uden oprykning |
| `dev` | (a) | A–C i stigen; D+ i Development League med matchet modstand (`devMatch` 1,0) |
| `devff` | (a) + fordeling | som `dev` + "format først" |
| `dev2ff` | (a), kun A–B i stigen | A–B i stigen, C+ i Development League, "format først" |
| **`par3dev`** | **(a)+(b)** | **A–C i stigen i parallelle grupper (ingen blokering) + D+ i Development League + "format først"** |
| `par3devt1` | (a)+(b), unik mester | som `par3dev`, men højst 1 eget hold pr. afdeling i Division 1 |
| `cap3ff` | kontrol | G5 + "format først" (effekten af fordelingen alene) |

(c) sammenfoldning er en UI-regel, der måles i alle kørsler (§5). (d) aftagende belønning pr. ekstra hold er indbygget i strukturen (§6). (e) bløde økonomiske grænser er målt i §8.

---

## 4. Målinger

### 4.1 Rigtig økonomimotor + strategibots (100 aktive timer, aktiv, seed 0)

`research-scale-run.ts` kører den uændrede motor (`engine.ts`) og de uændrede bots fra `engine-lib.ts` (youth, talent, elite, senior = `sim.ts`-autopiloten, commercial, balanced) med forskningskopien af ligaen. Interval = min–maks over de 6 strategier. Talentfabrikken ligger altid i bunden af intervallerne (få hold, mange walkovers, fordi Talent-afdelingen tømmes – uafhængigt af ligastruktur).

| Regel | Titler/holdsæson stige | Titler/holdsæson Development | B+-titler i stigen /100 t | Development-titler /100 t | Blokeret /100 t | Walkovers i alt | W/O-andel | Kampdagsliste rå, maks | Sammenfoldet, maks |
|---|---|---|---|---|---|---|---|---|---|
| cap3 | 0.10–0.48 | – | 11–132 | 0 | 0–108 | 0–159 | 0.0–5.1 % | 5–7 | 5–7 | 5–7 |
| nocap | 0.10–0.73 | – | 11–601 | 0 | 0–511 | 1–159 | 0.0–5.1 % | 5–11 | 5–11 | 5–11 |
| par | 0.10–0.25 | – | 11–158 | 0 | 0 | 1–159 | 0.0–5.1 % | 5–11 | 5–10 | 5–10 |
| div2 | 0.10–0.49 | – | 11–378 | 0 | 0–274 | 1–159 | 0.0–5.1 % | 5–11 | 5–11 | 5–11 |
| devbottom | 0.10–0.46 | 0.97–1.00 | 11–124 | 0–481 | 0–95 | 1–159 | 0.0–5.1 % | 5–11 | 5–8 | 5–8 |
| dev | 0.10–0.47 | 0.11–0.13 | 11–126 | 0–57 | 0–111 | 1–159 | 0.0–5.1 % | 5–11 | 5–8 | 5–8 |
| devff | 0.14–0.44 | 0.09–0.12 | 36–225 | 0–55 | 8–176 | 0–164 | 0.0–3.8 % | 7–12 | 5–10 | 5–10 |
| dev2ff | 0.13–0.37 | 0.09–0.17 | 24–138 | 10–78 | 13–103 | 0–164 | 0.0–3.8 % | 7–12 | 5–9 | 5–9 |
| par3dev | 0.11–0.29 | 0.09–0.13 | 28–98 | 0–60 | 0 | 0–164 | 0.0–3.8 % | 7–12 | 5–10 | 5–10 |
| par3devt1 | 0.11–0.34 | 0.07–0.13 | 28–146 | 0–64 | 0–119 | 0–164 | 0.0–3.8 % | 7–12 | 5–10 | 5–10 |
| cap3ff | 0.14–0.44 | – | 36–224 | 0 | 8–166 | 0–164 | 0.0–3.8 % | 6–9 | 5–9 | 5–9 |

Fuld tabel pr. strategi: `simulations/research-scale-out/tables.md` §4. Robusthed (seed 1) og sporadisk profil: §4.3.

**Det vigtigste i tabellen:**
- **Intet loft (`nocap`)** gentager problemet: 0,58–0,73 titler pr. holdsæson for youth/elite/senior/commercial og op til 511 blokeringer pr. 100 t.
- **Parallelle grupper (`par`)** fjerner blokeringerne helt og halverer titelraten, fordi hvert hold finder sit naturlige niveau i stedet for at sidde fast under A. Men 4–7 egne Academy-hold står i Division 1 samtidig efter 100 t for de fem strategier med Academy-overløb (tables.md §6b). Division 1 bliver dermed en klump af egne hold i parallelle grupper.
- **Naiv Development (`devbottom`)** er det værste: D+ vinder sin bundgruppe i **97–100 %** af sæsonerne.
- **Matchet Development (`dev`)** giver 0,11–0,13 titler pr. holdsæson for D+, uanset hvor stærkt holdet er.
- **`par3dev`** har næstlaveste titelrate i stigen (0,11–0,29; kun `par` er lavere, 0,10–0,25) og 0 blokeringer, uden at alle hold havner i stigen.
- **"Format først"** fjernede alle walkovers fra Development-hold (dev → devff: balanced 74 → 0, senior 17 → 0, elite 9 → 0). Effekten på stigens hold er blandet: senior 60 → 90, commercial 56 → 64, elite 24 → 20, youth 1 → 5 (alle målt). Stigens walkovers kommer især fra afdelinger, der i alt har færre spillere end formatet – det kan ingen fordeling løse. "Format først" registrerer også flere B/C-hold (fx C×2, Y×2), hvilket øger blokeringerne under reservereglen (`devff` 8–176) – derfor parallelle grupper i anbefalingen.

### 4.2 Syntetisk skalatest: 10 / 25 / 41 / 60 hold (`research-scale-perf.ts`)

Faste trupper (ingen økonomi), Senior + juniorer fordelt jævnt, resten til Academy først. A-hold på loftet, senere hold lidt svagere. 120 sæsoner (= 100 t) efter 5 sæsoners opvarmning; størrelser efter 1.200 sæsoner (= 1.000 t). **Node 22 i en container med 4 vCPU, som delvis var belastet af andre specialisters kørsler; µs-tallene er derfor et øvre skøn. Ingen iPhone er målt.**

| Hold | Regel | Spiller i liga (stige/dev) | Grupper | Kampe simuleret/kampdag | µs/kampdag | µs sæsonskifte | maks µs | Titler/holdsæson stige | Titler/holdsæson dev | A-titler/100 t | B+-titler i stigen/100 t | Dev-titler/100 t | Blokeret/100 t | Rækker rå (gns/maks) | Rækker sammenfoldet (gns/maks) | State JSON 100 t | State JSON 1.000 t | ls-estimat hold+grupper 1.000 t |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---:|---:|---:|
| 10 | cap3 | 10/0 | 10 | 30 | 160 | 1353.8 | 51314 | 0.30 | – | 121 | 237 | 0 | 172 | 10 / 10 | 9.1 / 10 | 31.7 KB | 32.3 KB | 8.5 KB |
| 10 | nocap | 10/0 | 10 | 30 | 72.8 | 493.6 | 29121 | 0.30 | – | 121 | 237 | 0 | 172 | 10 / 10 | 9.1 / 10 | 31.7 KB | 32.3 KB | 8.5 KB |
| 10 | par | 10/0 | 10 | 30 | 41 | 232.5 | 8141 | 0.16 | – | 99 | 98 | 0 | 0 | 10 / 10 | 9 / 10 | 30.7 KB | 31.4 KB | 8.5 KB |
| 10 | div2 | 10/0 | 10 | 30 | 49.3 | 121.5 | 10807 | 0.16 | – | 93 | 103 | 0 | 10 | 10 / 10 | 9.1 / 10 | 30.8 KB | 31.5 KB | 8.5 KB |
| 10 | devbottom | 10/0 | 10 | 30 | 31.9 | 107.6 | 4068 | 0.30 | – | 121 | 237 | 0 | 172 | 10 / 10 | 9.1 / 10 | 31.7 KB | 32.3 KB | 8.5 KB |
| 10 | dev | 10/0 | 10 | 30 | 32.6 | 139.3 | 5382 | 0.30 | – | 121 | 237 | 0 | 172 | 10 / 10 | 9.1 / 10 | 31.7 KB | 32.3 KB | 8.5 KB |
| 10 | dev2ff | 9/1 | 10 | 30 | 71.9 | 340.4 | 12389 | 0.24 | 0.12 | 99 | 161 | 14 | 104 | 10 / 10 | 9.1 / 10 | 30.7 KB | 31.5 KB | 8.2 KB |
| 10 | par3dev | 10/0 | 10 | 30 | 27.6 | 106.7 | 545 | 0.16 | – | 99 | 98 | 0 | 0 | 10 / 10 | 9 / 10 | 30.7 KB | 31.4 KB | 8.5 KB |
| 10 | par3devt1 | 10/0 | 10 | 30 | 39.2 | 119.4 | 5948 | 0.21 | – | 126 | 123 | 0 | 94 | 10 / 10 | 9.1 / 10 | 31.2 KB | 32.1 KB | 8.5 KB |
| 25 | cap3 | 13/0 | 13 | 39 | 72.3 | 644.8 | 7785 | 0.29 | – | 111 | 339 | 0 | 255 | 13 / 13 | 9.3 / 13 | 43.2 KB | 43.9 KB | 12.9 KB |
| 25 | nocap | 25/0 | 25 | 75 | 89.7 | 502.5 | 8106 | 0.42 | – | 122 | 1124 | 0 | 993 | 25 / 25 | 10.1 / 25 | 67.4 KB | 69.1 KB | 21.1 KB |
| 25 | par | 25/0 | 25 | 75 | 100.8 | 727.6 | 6656 | 0.14 | – | 88 | 325 | 0 | 0 | 25 / 25 | 9.5 / 19 | 66.2 KB | 67.9 KB | 21.2 KB |
| 25 | div2 | 25/0 | 25 | 75 | 95.4 | 573.3 | 3622 | 0.17 | – | 96 | 414 | 0 | 100 | 25 / 25 | 9.6 / 22 | 66.5 KB | 68.3 KB | 21.2 KB |
| 25 | devbottom | 13/12 | 25 | 75 | 119.4 | 919 | 20146 | 0.28 | 0.88 | 101 | 336 | 1261 | 236 | 25 / 25 | 9.3 / 16 | 60.0 KB | 61.3 KB | 18.4 KB |
| 25 | dev | 13/12 | 25 | 75 | 99.3 | 642.6 | 12134 | 0.28 | 0.11 | 109 | 324 | 164 | 228 | 25 / 25 | 9.3 / 17 | 59.6 KB | 61.1 KB | 18.3 KB |
| 25 | dev2ff | 9/16 | 25 | 75 | 69 | 524.7 | 4489 | 0.26 | 0.10 | 98 | 183 | 195 | 136 | 25 / 25 | 9.2 / 13 | 57.3 KB | 58.4 KB | 17.3 KB |
| 25 | par3dev | 13/12 | 25 | 75 | 77.2 | 733.9 | 12794 | 0.15 | 0.11 | 91 | 141 | 163 | 0 | 25 / 25 | 9.2 / 14 | 59.2 KB | 60.2 KB | 18.3 KB |
| 25 | par3devt1 | 13/12 | 25 | 75 | 99.8 | 678 | 1561 | 0.17 | 0.12 | 111 | 159 | 170 | 74 | 25 / 25 | 9.2 / 15 | 59.6 KB | 60.7 KB | 18.3 KB |
| 41 | cap3 | 13/0 | 13 | 39 | 59.2 | 872 | 6157 | 0.29 | – | 111 | 339 | 0 | 255 | 13 / 13 | 9.3 / 13 | 49.1 KB | 49.8 KB | 15.5 KB |
| 41 | nocap | 41/0 | 41 | 123 | 110.1 | 766.9 | 1337 | 0.42 | – | 95 | 1963 | 0 | 2012 | 41 / 41 | 11 / 36 | 105.4 KB | 108.3 KB | 34.8 KB |
| 41 | par | 41/0 | 41 | 123 | 147.6 | 864.7 | 6050 | 0.13 | – | 93 | 526 | 0 | 0 | 41 / 41 | 10 / 30 | 104.0 KB | 106.9 KB | 34.8 KB |
| 41 | div2 | 41/0 | 41 | 123 | 115.4 | 755.4 | 4182 | 0.17 | – | 93 | 735 | 0 | 411 | 41 / 41 | 10.2 / 29 | 104.8 KB | 107.4 KB | 34.8 KB |
| 41 | devbottom | 13/28 | 41 | 123 | 126 | 895.9 | 4385 | 0.29 | 0.65 | 110 | 342 | 2199 | 253 | 41 / 41 | 9.4 / 17 | 88.7 KB | 89.9 KB | 28.2 KB |
| 41 | dev | 13/28 | 41 | 123 | 115 | 801.5 | 2140 | 0.27 | 0.10 | 111 | 307 | 348 | 216 | 41 / 41 | 9.3 / 16 | 88.1 KB | 89.5 KB | 28.0 KB |
| 41 | dev2ff | 9/32 | 41 | 123 | 118 | 862.6 | 8032 | 0.25 | 0.10 | 111 | 161 | 386 | 122 | 41 / 41 | 9.2 / 13 | 85.5 KB | 86.8 KB | 27.0 KB |
| 41 | par3dev | 13/28 | 41 | 123 | 115.6 | 813.9 | 4765 | 0.15 | 0.11 | 103 | 135 | 366 | 0 | 41 / 41 | 9.2 / 14 | 87.4 KB | 88.9 KB | 28.0 KB |
| 41 | par3devt1 | 13/28 | 41 | 123 | 151.6 | 875.1 | 6187 | 0.18 | 0.11 | 121 | 166 | 363 | 75 | 41 / 41 | 9.2 / 15 | 87.5 KB | 89.2 KB | 28.0 KB |
| 60 | cap3 | 13/0 | 13 | 39 | 44.2 | 686.3 | 1158 | 0.29 | – | 111 | 339 | 0 | 255 | 13 / 13 | 9.3 / 13 | 56.2 KB | 56.9 KB | 18.6 KB |
| 60 | nocap | 60/0 | 60 | 180 | 164.1 | 1118.5 | 2004 | 0.38 | – | 107 | 2605 | 0 | 3247 | 60 / 60 | 12 / 52 | 151.2 KB | 155.3 KB | 51.2 KB |
| 60 | par | 60/0 | 60 | 180 | 176.5 | 1130.6 | 2667 | 0.12 | – | 89 | 746 | 0 | 0 | 60 / 60 | 10.6 / 38 | 149.1 KB | 153.1 KB | 51.0 KB |
| 60 | div2 | 60/0 | 60 | 180 | 184.3 | 1328.3 | 5512 | 0.18 | – | 91 | 1228 | 0 | 1330 | 60 / 60 | 11 / 39 | 150.9 KB | 154.6 KB | 51.2 KB |
| 60 | devbottom | 13/47 | 60 | 180 | 173.1 | 1219 | 5943 | 0.28 | 0.49 | 111 | 318 | 2785 | 218 | 60 / 60 | 9.3 / 17 | 122.5 KB | 124.2 KB | 39.9 KB |
| 60 | dev | 13/47 | 60 | 180 | 173.7 | 1230.5 | 5566 | 0.31 | 0.12 | 101 | 376 | 658 | 268 | 60 / 60 | 9.4 / 17 | 121.7 KB | 123.5 KB | 39.5 KB |
| 60 | dev2ff | 9/51 | 60 | 180 | 170.1 | 1269.5 | 5221 | 0.28 | 0.11 | 106 | 195 | 682 | 150 | 60 / 60 | 9.2 / 13 | 119.2 KB | 120.9 KB | 38.6 KB |
| 60 | par3dev | 13/47 | 60 | 180 | 157 | 1052.8 | 1731 | 0.16 | 0.11 | 113 | 142 | 639 | 0 | 60 / 60 | 9.2 / 15 | 121.3 KB | 123.1 KB | 39.6 KB |
| 60 | par3devt1 | 13/47 | 60 | 180 | 165.8 | 1175.5 | 10145 | 0.19 | 0.11 | 111 | 178 | 633 | 80 | 60 / 60 | 9.2 / 15 | 121.5 KB | 123.1 KB | 39.6 KB |

Læsning:
- **µs pr. kampdag** vokser lineært med antal grupper (én gruppe pr. hold). Ved 60 hold: se tabellen; sæsonskiftet (generering af 60 grupper) er den dyreste kampdag. Ekstrapolation med 05's faktor 3–15× for Hermes er et **estimat**, ikke en måling.
- **State JSON** er hele prototypens `LeagueState`. Kolonnen "ls-estimat" serialiserer kun holdene med 05-skemaets felter (20 sæsoners historik for stigehold, 10 for Development-hold) og de aktuelle grupper. Karrierer, alumner og HoF skalerer med spillere, ikke hold, og er udeladt. 05 målte hele savet til 128,7 KB efter 1.000 t med 32 hold.
- **Sammenfoldet liste:** se kolonnen; rå liste = én række pr. hold.
- `cap3` holder sig på 13 hold uanset klubstørrelse – det er loftet, der gør det, ikke strukturen.

### 4.3 Robusthed og lange kørsler

**Seed 1 (aktiv, 100 t; cap3 og devff kun youth/senior/balanced, par3dev alle 6):**

| Regel | Titler/hs stige | Titler/hs dev | B+-titler i stigen | Dev-titler | Blokeret | W/O i alt | W/O-andel | Rækker rå maks | Sammenfoldet maks | Finale maks (sammenfoldet) |
|---|---|---|---|---|---|---|---|---|---|---|
| cap3 | 0.33–0.45 | – | 116–122 | 0 | 89–96 | 0–51 | 0.0–1.1 % | 6–7 | 6–7 | 6–7 |
| devff | 0.35–0.44 | 0.13–0.13 | 117–205 | 38–60 | 91–160 | 0–69 | 0.0–0.7 % | 10–12 | 9–10 | 9–10 |
| par3dev | 0.13–0.29 | 0.11–0.13 | 37–105 | 0–61 | 0 | 0–381 | 0.0–8.0 % | 8–12 | 5–10 | 5–10 |

**Sporadisk profil (4×15 min/dag, 100 aktive t, seed 0; balanced og talent, par3dev også senior):**

| Regel | Titler/hs stige | Titler/hs dev | B+-titler i stigen | Dev-titler | Blokeret | W/O i alt | W/O-andel | Rækker rå maks | Sammenfoldet maks | Finale maks (sammenfoldet) |
|---|---|---|---|---|---|---|---|---|---|---|
| cap3 | 0.20–0.33 | – | 92–124 | 0 | 21–91 | 23–912 | 0.3–15.1 % | 8–10 | 8 | 8 |
| devff | 0.19–0.39 | 0.11–0.13 | 98–361 | 42–59 | 52–289 | 0–1741 | 0.0–17.7 % | 16–20 | 11–13 | 9–13 |
| par3dev | 0.12–0.26 | 0.09–0.14 | 52–132 | 36–76 | 0 | 0–1741 | 0.0–17.7 % | 11–20 | 9–12 | 9–12 |

**1.000 aktive timer (aktiv, seed 0):**

| Regel | Strategi | Hold-pladser | Spillede (stige/dev) | Titler/hs stige | Titler/hs dev | A / BC / dev | Blokeret | W/O stige/dev | Rækker rå maks | Sammenfoldet gns·p95·maks | State KB | Divisioner |
|---|---|---|---|---:|---:|---|---:|---|---:|---|---:|---|
| cap3 | balanced | C2 Y2 T2 A7 | 7/0 | 0.28 | – | 1094 / 1226 / 0 | 1068 | 0/0 | 7 | 6.07 · 7 · 7 | 27.4 | C1 Y1 T2 A1×3 S1 |
| cap3 | senior | C3 Y2 T1 A8 | 4/0 | 0.37 | – | 595 / 1178 / 0 | 1023 | 80/0 | 7 | 3.09 · 4 · 7 | 22.0 | C– Y– T– A1×3 S1 |
| par3dev | balanced | C2 Y2 T2 A6 | 9/3 | 0.17 | 0.11 | 1038 / 750 / 385 | 0 | 0/0 | 12 | 8.04 · 8 · 10 | 34.8 | C1×2 Y1×2 T2 A1×3+3dev S1 |
| par3dev | senior | C3 Y2 T1 A8 | 4/5 | 0.19 | 0.11 | 540 / 379 / 675 | 0 | 110/0 | 10 | 3.07 · 4 · 10 | 28.7 | C– Y– T– A1×3+5dev S1 |

Læsning:
- Mønstret holder med seed 1 og sporadisk profil: `par3dev` har 0 blokeringer og den laveste titelrate i stigen; Development ligger på 0,09–0,14.
- Walkover-maksimummet for `par3dev` (381 med seed 1, 1.741 sporadisk) er talentfabrikken. Seed 1 for cap3/devff omfattede ikke talent, så de tal er ikke direkte sammenlignelige. Sporadisk talent: 912 walkovers i cap3 mod 1.040 i stigen + 701 i Development med par3dev/devff – flere hold spiller, så flere kan stå tomme (se §12).
- Efter 1.000 t er prototypens state 22–27 KB (cap3) mod 29–35 KB (par3dev) for de samme klubber; 3–5 ekstra Development-hold koster altså ca. 7 KB i prototypens format.

---

## 5. (c) Sammenfoldet kampdagsoversigt – UI-regel (målt i alle kørsler)

**Regel (implementeret i `collapsedRows`, `research-scale-lib.ts`):**
1. **Altid én række pr. afdeling** for afdelingens bedste stigehold (laveste division) – og Senior.
2. **Egen række kun ved nyheder på et stigehold (A–C):** walkover, sæsonfinale-begivenhed (titel, oprykning, nedrykning, afmelding) og **ethvert holds debut** (første synlige kamp, også en træningskamp).
3. **Alt andet i afdelingen samles i én opsummeringsrække:** B/C uden nyheder, alle Development-hold og træningskampe. Eksempel: `● ACADEMY · +5 teams · 3W 1D 1L · 1 group win ›`. Er der kun ét hold i rækken, vises holdets egen række.
4. **Ét tryk** på opsummeringsrækken folder afdelingen ud på stedet (accordion), et nyt tryk folder sammen. Afdelingschippen (04 §4.2) viser fortsat hele afdelingen.
5. **Loft (forslag):** 12 rækker i "All". Bliver det overskredet, samles nyhedsrækker for B/C i opsummeringsrækken ("+2 news"). Med den rigtige motor blev 12 aldrig overskredet uden loftet (maks. 10 aktiv, 13 sporadisk med devff, 12 med par3dev). I den syntetiske test med 25–60 hold nåede listen 14–15 rækker på sæsonfinaler, så loftet ville slå til dér.

| Kilde | Rå liste, maks | Sammenfoldet, maks | Sæsonfinale, maks (sammenfoldet) |
|---|---|---|---|
| Rigtig motor, `par3dev`, 100 t, 6 strategier | 7–12 | 5–10 | 5–10 |
| Rigtig motor, `nocap`, 100 t | 5–11 | 5–11 | 5–11 |
| Syntetisk 60 hold, `par3dev` | 60 | 15 (gns. 9,2) | – |

**Banner (04 §4.3):** W/D/L-chips bør kun tælle stigehold + Senior; Development vises kun i opsummeringen. Ellers kan banneret vise "31W 12D 17L" for en stor klub. (Forslag, ikke målt.)

**Squad-afdelingssiden (04 §4.5):** Seg/chips for A, B, C + ét kort "Development · n teams" → liste med én kompakt række pr. hold (gruppe-placering, form, styrke). Det holder siden lige lang ved 3 og ved 15 hold.

**Trofæskab:** A-titler på hylderne (03 §3.1). B/C: "Reserve titles" som tal pr. afdeling. Development: "Development group wins" som tal pr. afdeling – ingen pokaler.

**Holdsiden for et Development-hold:** "Development League · Group 3 · Opponents are matched to your squad's strength at season start. Development teams don't get promoted – their best players move up to the league teams."

---

## 6. (d) Aftagende sportslig belønning pr. ekstra hold

Ingen begrænsning af hvem der spiller – kun af hvad ekstra hold *tæller for*:

| Hold | Spiller | Op/ned | Titel registreres som | Trofæskab | Omdømme (koordineres med R1) |
|---|---|---|---|---|---|
| A | Stigen | Ja | Mesterskab | Pokal | Fuld (Ø3: 100 %) |
| B–C | Stigen, parallelle grupper | Ja | "Reserve title" | Tal | Ø3: B 25 %, C 0 % – R1 ejer vægtningen |
| D+ | Development League | Nej | "Development group win" | Tal | **Anbefaling: 0** |
| Træningskamp | Én kamp pr. kampdag før registrering | – | Intet | – | 0 |

Development-titler er målt til 0,09–0,13 pr. holdsæson (§4.1), dvs. tæt på den teoretiske 1/6-chance ved lige styrke i en 6-holdsgruppe (02 §3: 11–12 % ved r = 1,0). Flere Development-hold giver lineært flere gruppesejre – derfor må de aldrig give omdømme eller penge.

---

## 7. Anbefaling og konfiguration

**`par3dev` + matchede træningskampe + sammenfoldet liste + Ø1-ledger.**

```ts
// oven på TL-værdierne: teamsPerGroup 6, promote 1, relegate 1, juniorTop [3.6, 4.8, 6.0, 7.2]
promoteBottom: 2,            // 2 op fra bunddivisionen (07 §2)
mainTeamsPerDept: 3,         // A–C spiller i stigen ("League teams"); ikke et loft over antal hold
maxClubPerGroup: 1,          // egne hold mødes aldrig
maxClubPerDivision: Infinity,// parallelle grupper i alle divisioner → ingen "promotion blocked"
maxClubTopDivision: null,    // ejerbeslutning: null (målt som par3dev) eller 1 (målt som par3devt1)
devMode: 'matched',          // D+ i Development League
devMatch: 1.0,               // modstandsmedian = 1,0 × holdets styrke ved sæsonstart
devHistoryLimit: 10,         // 10 sæsoners historik for Development-hold (stigehold: 20 som i 05)
allocation: 'formatFirst',   // startformat til alle tilmeldte hold før bænke
friendlyMatch: 0.8,          // G7: træningskampe mod 0,8 × egen styrke
maxLeagueTeamsPerDept: Infinity // G5-loftet fjernes
```

**Hvorfor hvert hold har sportslig mening:**
- **A–C** har en rigtig vej op og ned. Med parallelle grupper kan B og C stige til deres naturlige niveau i stedet for at sidde fast under A og vinde den samme division igen og igen (blokeret 0 mod 0–108 i cap3).
- **D+** har hver sæson en ægte tabel med 5 navngivne modstandere, form og en reel (≈ 1/6) chance for gruppesejr. Fordi modstanden fastsættes ved sæsonstart, bliver **forbedring i løbet af sæsonen** (træning, trænere) direkte synlig som placering. Holdets formål er også tydeligt: dets bedste spillere rykker automatisk op til A–C.
- **Ingen holdpladser står stille.** Under G5 fik 22 af 55 nye hold med fuldt format aldrig en kamp (§9).

**Hvorfor ikke de andre:**
- `nocap`/`div2`: mætning og blokeringer består.
- `par` alene: alle hold i stigen → 5–7 egne Academy-hold i Division 1 samtidig.
- `devbottom`: 97–100 % gruppesejre for D+.
- `dev`/`devff`: reservereglen giver stadig op til 111 (dev) og 176 (devff) blokeringer pr. 100 t for B/C.
- `dev2ff` (kun A–B i stigen): lavere blokering end devff, men stadig 13–103 og færre hold med op/ned.
- `cap3`: ejerens indvending; D+ spiller aldrig.

**Ejervalg i anbefalingen – Division 1 med flere egne hold:** Med `par3dev` stod 2–3 egne hold fra samme afdeling i Division 1 (i hver sin gruppe) for youth, elite, senior og balanced efter 100 t (tables.md §6b). Det giver to "Division 1-vindere" fra samme klub i samme sæson. Alternativet `par3devt1` (højst ét eget hold i Division 1) bevarer en unik mester; prisen er blokering ved D2→D1. Målt (100 t): titler pr. holdsæson 0,11–0,34 og 0–119 blokeringer – altså tæt på cap3 (0,10–0,48 / 0–108) for de stærke strategier. Syntetisk ved 60 hold: 80 blokeringer pr. 100 t mod 0 for par3dev og 255 for cap3. Jeg anbefaler derfor `par3dev` og at kun A-holdets titel kommer i trofæskabet; men det er ejerens valg.

**Bogstavet følger divisionen, ikke omvendt:** Holdfordelingen giver de bedste spillere til holdet i den højeste division. Med parallelle grupper kan "Youth B" derfor midlertidigt stå over "Youth A" (målt 0–3 tilfælde pr. kørsel ved 100 t med `par3dev`). Forslag: visningsbogstavet tildeles efter division ved hver sæsonstart, mens id'et er stabilt (05 §2.2). Ikke testet i UI.

---

## 8. (e) Bløde økonomiske grænser (målt)

Antal holdpladser, som motoren selv opretter (`g.teams`, cap3-kørsler, aktiv, seed 0):

| Strategi | 1 t | 10 t | 25 t | 100 t | Spillere C/Y/T/A/S ved 100 t |
|---|---|---|---|---|---|
| youth | C2 Y2 T3 A1 | C2 Y2 T3 A4 | C2 Y2 T3 A7 | C2 Y2 T3 A8 | 5/8/0/142/25 |
| talent | C2 Y2 T3 A2 | C2 Y2 T3 A3 | C2 Y2 T3 A3 | C3 Y2 T3 A3 | 0/1/0/48/16 |
| elite | C3 Y1 T2 A1 | C3 Y1 T2 A2 | C3 Y1 T2 A7 | C3 Y1 T2 A8 | 0/0/11/144/25 |
| senior | C3 Y1 T1 A1 | C3 Y1 T1 A2 | C3 Y2 T1 A7 | C3 Y2 T1 A8 | 0/2/0/153/25 |
| commercial | C3 Y1 T1 A1 | C3 Y1 T1 A2 | C3 Y1 T1 A8 | C3 Y1 T1 A8 | 0/0/0/160/25 |
| balanced | C2 Y2 T2 A1 | C2 Y2 T2 A3 | C2 Y2 T2 A6 | C2 Y2 T2 A7 | 5/8/11/131/25 |
| balanced (1.000 t) | – | – | – | C2 Y2 T2 A7 | 7/8/11/129/25 |
| senior (1.000 t) | – | – | – | C3 Y2 T1 A8 | 0/0/0/155/25 |

**Konklusion:** Kapacitet og løn begrænser **spillere**, ikke **hold**. En holdplads koster intet ekstra (03 §4), juniorer betaler kontingent, og Academy har ingen udgang. Derfor ender fem af seks strategier med 7–8 Academy-pladser og 131–160 Academy-spillere efter 100 t. Bløde grænser kan ikke erstatte en strukturregel. En holdafgift er fravalgt i Ø4 (gældsrisiko), og det anbefaler jeg fortsat.

---

## 9. G7: træningskampe for nye hold (målt)

**Mekanik i prototypen:** Et hold, der ikke er tilmeldt, men kan stille fuldt format, spiller én træningskamp pr. kampdag mod en modstander på bunddivisionens niveau × 0,85–1,15. Resultatet står i kampdagslisten med `kind: 'friendly'`, division 0 og modstandernavnet **"Friendly"**. Der er ingen tabel, ingen W/D/L, ingen stimer eller rekorder og ingen events, kun `stats.friendlies` og klubmilepælen `first-match`.

Fra 100 t-kørslerne (6 strategier, holdpladser oprettet efter minut 5):

| Regel | Nye hold | Nåede fuldt format | Synlig kamp (venskab el. liga) | Aldrig synlig | Oprettet → fuldt format | Fuldt format → første synlige kamp | Fuldt format → første ligakamp | Venskabskampe før liga |
|---|---:|---:|---:|---:|---|---|---|---|
| cap3 | 74 | 55 | 33 | 22 af de fuldtallige | 58 (1309) | 0 (0) | 35 (3090) | 7 (10) |
| dev | 74 | 55 | 55 | 0 af de fuldtallige | 58 (1309) | 0 (0) | 40 (3090) | 7 (19) |
| devff | 71 | 67 | 67 | 0 af de fuldtallige | 4 (1309) | 0 (0) | 40 (3090) | 7 (10) |
| par3dev | 71 | 67 | 67 | 0 af de fuldtallige | 4 (1309) | 0 (0) | 40 (3090) | 7 (10) |
| cap3ff | 71 | 67 | 46 | 21 af de fuldtallige | 4 (1309) | 0 (0) | 35 (3090) | 6 (10) |

**Fund:**
1. **Ventetiden er reel, men ikke hvor man tror.** Fra fuldt format til første synlige kamp: **0 min** i alle kørsler (samme kampdag). Fra fuldt format til første ligakamp: median 35–40 min, maks. 3.090 min (et hold, der fik fuldt format midt i sæsonen og derefter mistede det igen). Fra holdpladsen opstår til fuldt format: **median 58 min** med prototypens fordeling, **4 min** med "format først". Det er her, spilleren venter.
2. **Under G5 spiller D+ aldrig** – heller ikke træningskampe (prototypen springer hold med indeks ≥ loftet over). Målt: 22 af 55 (cap3) og 21 af 67 (cap3ff) nye hold med fuldt format fik aldrig en synlig kamp. Det strider mod G7-tilføjelsens formål.
3. **Træningskampene er kæmpesejre** (G7-trace, 25 t, `g7-*.txt`): median styrkeforhold eget/modstander **6,1–6,7** for youth/balanced og 2,0–3,2 for senior; **75–97 % sejre**, **34–73 % med 4+ mål** (fx "Academy B FRIENDLY 11–0"). Med `friendlyMatch` 1,0: 33–39 % sejre, 0–4 % storsejre. **Med 0,8: 52–56 % sejre, 4–11 % storsejre** (anbefalet: positivt, men ikke farce).
4. **Belønning/reklame/udnyttelse:** Ingen penge, intet omdømme og ingen reklame i prototypen. Den eneste kobling er, at en træningskamp sætter milepælen `first-match`. Hvis Ø1 "First kick-off" ($5) kobles til den, kan en træningskamp udløse $5 – men kun én gang (§10). Træningskampe tæller ikke i "first win", titler eller rekorder, så de kan ikke bruges til at farme. Senior: prototypen spiller pre-season-træningskampe for Senior, når ligaen er åben, men holdet endnu ikke er tilmeldt. Kampdagsøkonomien for dem (01 §3.3) ligger i motoren og er ikke en del af prototypen.

**Anbefalinger til G7:**
- Matchet modstand: `friendlyMatch` 0,8.
- Navngivne modstandere fra den stabile pulje (G9) og tagget `FRIENDLY · until Season n` i stedet for modstandernavnet "Friendly".
- Første træningskamp er en **debut** og vises som egen række i den sammenfoldede liste; senere træningskampe ligger i opsummeringen.
- Tæller aldrig i rekorder, stimer, titler, omdømme eller reklametælling (som i prototypen).
- Development-hold får samme behandling: nye D+-hold spiller træningskampe, indtil de tilmeldes Development League ved næste sæsonstart.

---

## 10. Ø1: beskyttelse af milepæle mod gentagen udbetaling

**Specifikation:**
1. **Hvor:** det eksisterende `g.claimed: string[]`, ikke `ls`. `parseSave` validerer kun, at elementerne er strenge (`engine.ts:992`), så ældre builds bevarer ukendte id'er. Flagene overlever dermed T3 (geninitialisering af en defekt `ls`), og en ældre build kan ikke udbetale dem, fordi den ikke kender id'erne.
2. **Nøgler:** klubniveau med præfiks `ls.`: `ls.kickoff` ($5), `ls.youth-win` ($10), `ls.two-leagues` ($20), `ls.first-trophy` ($25), `ls.four-leagues` ($0, badge). **Aldrig pr. hold, holdplads eller sæson.** Præfikset undgår kollision med den eksisterende senior-milepæl `first-win`.
3. **Betingelser** læser kun klubbens fakta: `first-trophy` og `two-leagues`/`four-leagues` tæller kun stigehold (ikke Development-grupper og ikke træningskampe); `youth-win` kun ægte sejre (ikke walkover); `kickoff` må gerne være en træningskamp.
4. **Atomisk:** flag og kontanter ændres i samme `act()`/kampdags-transition. Savet er én JSON-værdi, så en genindlæsning har enten begge dele eller ingen af dem. Backup-gendannelse ruller også kontanterne tilbage.
5. **Migration:** et save, der fik `ls` oprettet efter at have spillet før ligasystemet, får alle fem id'er skrevet ind i `g.claimed` som *badge-only* (ingen udbetaling). Nye spil får dem normalt. Ingen `ls`-revision er nødvendig for dette.
6. **Reklame:** milepæle udløser aldrig interstitials (R1–R3 uændret).

**Test (`research-scale-milestones.ts`, målt, 300 kampdage pr. scenarie):**

| Scenarie | Ledger | Kampdage | Udbetalt | OK (≤ $60, F = $0) |
|---|---|---:|---:|---|
| A normal spil (4 afdelinger, 25 t) | claimed | 300 | $60 | ja |
| B opløs/genopret hold hver 2. kampdag (25 t) | claimed | 300 | $60 | ja |
| C genindlæsning + gentaget claim hver kampdag | claimed | 300 | $60 | ja |
| D ls defekt og geninitialiseret hver 50. kampdag | claimed | 300 | $60 | ja |
| E afmelding/genregistrering hver 2. sæson | claimed | 300 | $60 | ja |
| A normal spil (4 afdelinger, 25 t) | inLs | 300 | $60 | ja |
| B opløs/genopret hold hver 2. kampdag (25 t) | inLs | 300 | $60 | ja |
| C genindlæsning + gentaget claim hver kampdag | inLs | 300 | $60 | ja |
| D ls defekt og geninitialiseret hver 50. kampdag | inLs | 300 | $360 | **nej** |
| E afmelding/genregistrering hver 2. sæson | inLs | 300 | $60 | ja |
| A normal spil (4 afdelinger, 25 t) | perTeam | 300 | $160 | **nej** |
| B opløs/genopret hold hver 2. kampdag (25 t) | perTeam | 300 | $240 | **nej** |
| C genindlæsning + gentaget claim hver kampdag | perTeam | 300 | $160 | **nej** |
| D ls defekt og geninitialiseret hver 50. kampdag | perTeam | 300 | $160 | **nej** |
| E afmelding/genregistrering hver 2. sæson | perTeam | 300 | $160 | **nej** |
| F migreret save (100 t før ligaen): badges, ingen kontanter | claimed | 300 | $0 | ja |
| F2 ældre build: g.claimed er stadig gyldig (ja) | claimed | 0 | $0 | ja |

---

## 11. Migration i forhold til L1-datamodellen (`ls`, 05)

Alt er additivt inden for `ls` (revision 1 → 2), og ingen versionsbump af savet:

| Ændring | Felt | Bemærkning |
|---|---|---|
| Hold-tier | `ClubTeam.t?: 1` (Development) | Sættes ved sæsonstart ud fra holdplads ≥ `mainTeamsPerDept`. Gemmes, så en config-ændring ikke flytter et hold midt i en sæson |
| Development-grupper | `DivState.div = 0`, `grp` som i dag, ny `ref?: number` (holdets styrke × 100 ved sæsonstart) | `ref` er nødvendig, for de matchede modstandere skal kunne regenereres fra seed. Spillerniveauer ændrer sig, så styrken kan ikke genberegnes bagefter |
| Parallelle grupper i stigen | `DivState.grp` (findes allerede) | Reserveflagene 32/64 bliver ubrugte (beholdes reserveret) |
| Historik | `hist` loft 20 for stigehold, 10 for Development | Validatorens `CAP` pr. tier |
| Development-gruppesejre | `ttl[0]` + `TeamSeason`-flag 128 | Ingen post i `cab` (trofæskab) |
| Seneste resultater | `recent` (ring 80) | 80 resultater dækker kun 1,3 kampdage ved 60 hold. Forslag: Development-resultater gemmes som én opsummering pr. afdeling og kampdag (`[md, -(dept+1), w, d, l, flags]`) |
| Ø1-flag | `g.claimed` (`ls.*`) | Uden for `ls`, se §10 |
| Migration fra en L1 med G5-loft | – | Hold D+ har allerede `ClubTeam`-poster (træningstrupper). Ved næste sæsonstart tilmeldes de Development League. Den igangværende sæson ændres ikke |
| Senior | uændret | L1 rører ikke `g.league` |

**Save-størrelse:** "ls-estimat" for hold + grupper efter 1.000 t er målt i §4.2. Prisen pr. Development-hold er lavere end pr. stigehold, fordi historikken er kortere.

---

## 12. Risici

| Risiko | Vurdering | Afbødning |
|---|---|---|
| Matchet modstand opleves som "kunstig" | Middel | Sig det åbent på holdsiden. Modstanden låses ved sæsonstart, så forbedring giver fremgang |
| To egne hold i Division 1 (parallelle grupper) | Middel | Ejervalg: `par3devt1` eller kun A-titel i trofæskabet |
| "B over A" | Lav–middel | Bogstav efter division ved sæsonstart (kun visning) |
| "Format først" øgede stigens walkovers i 2 af 6 strategier (senior 60 → 90) | Lav (andel < 1 %) | Advarsel før Promote (G8) som planlagt |
| Performance på iPhone | Ukendt | Ikke målt. Node: se §4.2. Sæsonskiftet kan fordeles over to frames (05 §6.3) |
| Bots er ikke mennesker; "holdfarm"-strategien fra 03 er ikke kørt her | Middel | Den syntetiske test dækker 60 hold |
| Tømte Development-hold ved sporadisk talentfabrik | Middel | Målt: talent/sporadisk gav 701 Development-walkovers (par3dev og devff) oven i 1.040 i stigen; cap3 havde 912 i alt, fordi D+ ikke spillede. Senior/sporadisk: 20. Forslag (ikke testet): et Development-hold, der taber 2 kampe i træk på walkover, meldes fra resten af sæsonen (fiktive modstandere vinder 3–0 som ved E2), og walkovers vises kun i opsummeringsrækken |
| Talentfabrikken har mange walkovers i alle varianter | Kendt (02 §5) | Uafhængigt af struktur: Talent-afdelingen tømmes. Seed 1 med par3dev: 381 (8,0 %) |
| Omdømmevægtning af Development | Afhænger af R1 | Anbefaling 0 |

---

## 13. Beslutninger til ejeren

1. **G5 erstattes** af "League teams A–C + Development League for D+": alle hold spiller, ingen øvre grænse for antal hold. *Alternativ:* behold G5 (D+ spiller aldrig).
2. **Parallelle grupper for A–C** (ingen "promotion blocked"). *Alternativ:* reserveregel som i dag.
3. **Division 1:** flere egne hold tilladt i parallelle grupper (`par3dev`) **eller** højst ét (`par3devt1`, unik mester).
4. **Development League:** matchet modstand (1,0 × styrke ved sæsonstart), ingen op/ned, gruppesejr kun i holdets historik, 0 omdømme og ingen penge.
5. **Holdfordeling "format først"** (fjernede alle Development-walkovers og forkortede ventetiden fra ny holdplads til fuldt hold fra median 58 til 4 min).
6. **Sammenfoldet kampdagsliste** efter reglen i §5, loft 12 rækker, ét tryk folder ud. Banneret tæller kun stigehold + Senior.
7. **G7:** træningskampe mod 0,8 × egen styrke, navngivne modstandere, ingen rekorder/omdømme/reklame. Også for nye Development-hold.
8. **Ø1:** engangsflag i `g.claimed` med `ls.`-nøgler på klubniveau. Gamle saves får milepælene som badges uden udbetaling. *Alternativ:* gamle saves får de $60 én gang.
9. **`mainTeamsPerDept` = 3** (A–C). *Alternativ:* 2 (målt som `dev2ff`).
10. **Development-historik:** 10 sæsoner pr. hold + aggregater.

---

## 14. Filer og kommandoer

Alle nye filer (ingen eksisterende fil er ændret):
- `research/R3-skalerbare-ligaer.md` (denne rapport)
- `simulations/research-scale-league.ts` – kopi af `prototype/league.ts` med R3-flag
- `simulations/research-scale-lib.ts` – regler, snapshot, sammenfoldning, runner
- `simulations/research-scale-run.ts`, `-perf.ts`, `-milestones.ts`, `-g7trace.ts`, `-report.ts`, `-run-all.sh`
- `simulations/research-scale-out/` – `tables.md`, `perf.md`, `milestones.md`, `g7-*.txt`, `run-*.json`

```bash
# fra /home/user/fci-league (Node 22.23.5); bundles kun i /var/tmp/fci-r3
bash CLAUDE_REVIEW/league-system/simulations/research-scale-run-all.sh
# enkelt kørsel: strategi profil seed minutter regel
node /var/tmp/fci-r3/run.cjs balanced active 0 6000 par3dev
```

CPU: 89 motorkørsler med i alt 55 min vægur (summen af `wallSeconds`, målt mens andre specialisters kørsler delte de 4 vCPU), plus den syntetiske test (ca. 1 min), milepælstesten og G7-sporene (sekunder). 1.000 t-kørslerne er begrænset til `cap3` og `par3dev` (balanced, senior) for at holde CPU-forbruget moderat.
