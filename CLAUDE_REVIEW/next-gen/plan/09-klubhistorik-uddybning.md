# Plan 09 – Klubhistorik: uddybning til idéstoppet

**Ejerens spørgsmål:** BESLUTNINGSLOG, "Klubhistorik – ejerens vurdering" (4. dec 2026): loftet på 300 tidligere spillere, legendekriterier, afskedsøjeblikket, målfordeling efter position og strukturen for Club History.
**Grundlag:** plan/08 (gentages ikke), plan/alder/01 (alder 33–40, positioner GK/DEF/MID/FWD, salg), plan 04 (sektioner med `rev`). Kodebasis: RC 1.2.0 `390eac2`, `artifacts/club-empire/`. Ingen spilkode er ændret.
**Mærkning:** **[G]** = målt ved kørsel af RC-koden eller læst i koden · **[A]** = antagelse/skøn · **[R]** = anbefaling. N1–N6 er fra plan/08. **N7–N12 er nye og kræver ejergodkendelse ved idéstoppet.**
**Scripts:** `simulations/history-run.ts` (RC-autopilot `manager` uden alumneloft, seeds 1–3, 1.000/500/500 sæsoner), `history-legends.ts`, `history-goals.ts`, `history-perf.ts`. Rådata: `simulations/out/history-results.txt`.

---

## 0. Konklusion

1. **Loftet på 300 er ikke nødvendigt [G].** En tidligere spiller fylder 55–61 byte. Uden loft er listen 80 KB efter 1.000 sæsoner (ca. 1.000 aktive timer), og hele savet er 204 KB. JSON stringify og parse tager hver under 1,2 ms i Node. **Men** alderssystemet giver flere afgange. Med 5 afgange pr. sæson [A] bliver savet 431 KB, og hele savet skrives hvert 5. sekund (`context/GameContext.tsx:268`). Derfor anbefales et **komplet, men lagdelt arkiv** i en ny sektion `hist` (N7). Ingen navne slettes. Legender, rekorder og milepæle beholder altid alle detaljer. Arkivet er ≤ 115 KB ved 1.000 timer.
2. **Legendescore (N8) med fire mærker [G, kalibreret]:** Club servant, Club legend, One-club legend og Icon. Efter den første generation giver RC **ca. 4–9 Club legends pr. 100 sæsoner**. Det svarer til 5–9 % af de tidligere seniorer, og muren bliver ikke inflateret. Icon kræver en stor hæder (Div 1-titel, pokal eller ≥ 3 topscorerpriser). I RC er det næsten kun den første generation, fordi RC har 4–6 Div 1-titler på 500–1.000 sæsoner. Tærsklerne skal genkalibreres på lanceringsharnessen (V2, pokal og alder).
3. **One-club legend er præcist defineret** (§2.3): akademiopfostret, aldrig solgt, frigivet eller lejet ud, karrierestop i klubben, ≥ 15 seniorsæsoner og Club legend-niveau. I RC opfylder alle legender loyalitetsdelen, fordi autopiloten aldrig sælger. Med alderssystemet bliver det et reelt valg.
4. **Hall of Legends (N3 uddybet):** Spilleren kvalificerer sig automatisk. **Ejeren/spilleren optager selv** via "Induct ›" ved afskeden eller senere. Kvalifikationen udløber aldrig. Hallen har intet loft, men der er en udstillingsvæg med 11 pladser ("Legends XI"), som spilleren selv vælger.
5. **Farvel (N10):** RC kender farvelsæsonen 12 kampe i forvejen (`retiring` ved sæsonslut). Det samme gælder alderssystemet (33–40, 100 % ved 40). Forløbet er annoncering → sidste kamp → farvelkort → optagelse. Det er reklamefrit (beslutning 19) og viser ingen styrketab på kortet. **En testimonial-indtægt (N11) er et økonomiforslag i strid med beslutning 15.** Anbefalingen er kun kosmetik ved lanceringen.
6. **Målfordeling (N5 uddybet) [G, model]:** Vægten er positionsfaktor × niveau (GK 0,03 · DEF 0,9 · MID 2,4 · FWD 10). Det giver **FWD 59,7 % · MID 29,0 % · DEF 11,2 % · GK 0,1 %**. Sæsonens topscorer er angriber i 96 % af sæsonerne. Et målmandsmål sker ca. én gang pr. 65 sæsoner og bliver en milepæl. Fordelingen er deterministisk, bruger samme RNG-forbrug og påvirker ikke resultater eller økonomi.
7. **Ny fejl fundet: B1b [G].** Ud over B1 (sidste kamp tælles ikke) **mister en afgående spiller, der fører topscorerløbet før sæsonens sidste kamp, altid prisen**. Det skete i **15–18 % af alle sæsoner** (177/1.000, 93/500, 77/500). Rettelsen indgår i N6 (§4.4).

---

## 1. Tidligere spillere: er loftet på 300 nødvendigt?

### 1.1 Målt i RC (autopilot, seed 1; seeds 2–3 inden for ±3 %) [G]

1 seniorsæson ≈ 1 aktiv time (sæson 50 = 52 t, sæson 1.000 = 1.002 t). Autopiloten sælger aldrig, så alle afgange er karrierestop: 1,34 pr. sæson.

| Sæsoner (≈ timer) | Tidl. spillere | `ls.alu` uden loft | `ls.alu` med loft 300 | Hele savet uden loft | Stringify / parse (Node 22) | Skriv + fsync |
|---|---|---|---|---|---|---|
| 50 | 41 | 2,2 KB | 2,2 KB | 92 KB | 0,4 / 0,5 ms | ≈ 8 ms |
| 100 | 107 | 5,9 KB | 5,9 KB | 114 KB | 0,7 / 0,6 ms | ≈ 8 ms |
| 200 | 241 | 13,7 KB | 13,7 KB | 135 KB | 0,9 / 1,1 ms | ≈ 8 ms |
| 500 | 656 | 38,5 KB | 18,2 KB | 161 KB | 1,2 / 1,2 ms | ≈ 8 ms |
| 1.000 | 1.339 | 79,7 KB | 18,2 KB | 204 KB | 1,0 / 0,9 ms | ≈ 8 ms |
| 1.000, alderssystem 5 afgange/sæson [A] | 5.000 | 307 KB | – | **431 KB** | 2,3 / 1,7 ms | ≈ 8 ms |

- Skrivetiden er domineret af fsync på disken og er konstant. Selve JSON-arbejdet vokser lineært.
- **5 afgange/sæson [A]** er et skøn ud fra plan/alder §3: ca. 5 spillere pr. årgang, men kun 1,5–3 seniorpladser. Resten sælges eller frigives som juniorer. Tallet skal måles i alders-harnessen.

### 1.2 iPhone-forbehold [A]
- Hermes har ingen JIT. JSON er typisk 3–10 gange langsommere end V8 på en ældre iPhone. **431 KB ≈ 7–25 ms pr. lagring på JS-tråden hvert 5. sekund** kan give tabte frames (16 ms pr. frame). 200 KB ≈ 3–10 ms er acceptabelt.
- AsyncStorage på iOS skriver store værdier som separate filer. Strengen kopieres over broen, mens selve skrivningen er asynkron. Det er serialiseringen, der koster på JS-tråden, ikke disken.
- **[R]** Lanceringskravet: hele savet ≤ 250 KB ved 1.000 t. Det verificeres i L3's ydeevnemåling på den ældste iPhone (plan 04).

### 1.3 Design: komplet, lagdelt arkiv (N7, ny top-level-sektion `hist` rev 1) [R]

`ls.alu` (loft 300) **bevares uændret**, så 1.2.0 kan læse savet (plan/08 §4). Nye builds skriver desuden hver afgang til `hist`, som er den autoritative kilde. Indhold:

| Lag | Hvem | Form | Pr. post | Beskæres |
|---|---|---|---|---|
| **A. Permanent fuld** | Club legend og over, optagne (N3), rekordholdere, milepælsspillere (fx klubbens første seniormål, første Div 1-titel-XI, målmandsmål) | Alumne-felter + N1-felter (årsag, alder, debut, sæsoner, titler, oprykninger, priser, pokal) | ≈ 76 B | **Aldrig** |
| **B. Tidligere seniorer** | ≥ 1 seniorkamp eller seniortrup | Fuld i 50 sæsoner, derefter `[id, navn, sidste sæson, seniorkampe, seniormål, flag]` | 76 → 35 B | Detaljer komprimeres. **Navnet slettes aldrig** |
| **C. Akademiafgange** | Kun ungdom (salg/frigivet ved aldersgrænsen) | `[id, navn, sidste sæson, afd.-maske, kampe, mål]` | ≈ 28–35 B | Valgfrit loft 1.500 navne. De ældste samles derefter i et tiårsaggregat `[årti, antal, kampe, mål]` ("and 412 other academy players") |
| **Prisliste** | Topscorer pr. sæson og afd., pokalhelt | `[sæson, art, id]` | ≈ 12 B | Aldrig. `ls.tsc` er en ring på 200 og mister de ældste |
| **Sæsonlog** | Én linje pr. seniorsæson | `[sæson, div., plac., flag, topscorer-id, mål]` | ≈ 20 B | Aldrig. `g.league.history` er en ring på 120 |
| Vandmærke | `[ls.cal.md, seniorsæson]` | | | Afgange under 1.2.0 → årsag "ukendt", intet opfindes (plan/08 §4) |

**Skønnet størrelse (byte pr. post er målt, antal er målt i RC og skønnet [A] for alder):**

| Timer | RC-afgangsrate | Alderssystem [A] (1,5 senior + 3,5 akademi pr. sæson) | Til sammenligning: alt fuldt, uden lag |
|---|---|---|---|
| 100 | ≈ 9 KB (+ log/priser 3 KB) | ≈ 20 KB | 38 KB |
| 200 | ≈ 15 KB | ≈ 36 KB | 77 KB |
| 500 | ≈ 34 KB | ≈ 79 KB | 191 KB |
| 1.000 | ≈ 64 KB | **≈ 113 KB** (med loft på lag C) | 383 KB |

**Konklusion [R]:** Hele klubbens historie kan bevares. Minimumskravet "legender, rekorder og milepæle forsvinder aldrig" opfyldes ubetinget af lag A, prislisten og sæsonloggen. Det eneste, der nogensinde samles, er navne på akademispillere uden seniorkamp efter 1.500 navne. Ejeren kan vælge "intet loft" og acceptere ≈ 150 KB ekstra ved 1.000 t.

**N7b (valgfrit, ydeevne):** `hist` gemmes under sin egen AsyncStorage-nøgle og skrives kun ved afgange og sæsonslut, ikke hvert 5. sekund. Så holdes 5-sekunders-lagringen på RC-niveau (≈ 140 KB). Ulempen er to nøgler og dermed et konsistenshensyn, som håndteres af vandmærket. Det kræver en ny regel i `loadSection` og en compat-matrix-celle.

**Forhold til N1:** N1's felter (afgangsårsag osv.) lægges **i `hist`-posten** i stedet for i `rec` rev 1 med loft 150. Så findes der én kilde, og `rec` holder sit budget på ≤ 15 KB. Det kræver ejerens valg.

---

## 2. Klublegender: score, mærker og optagelse

### 2.1 Legendescore (N8) [R, vægte kalibreret på RC]
Heltal, så scoren kan forklares i "How legends are ranked ›":

| Bidrag | Point | Begrundelse |
|---|---|---|
| Seniorkamp | 1 | 180 kampe ≈ 15 år i XI ≈ 180 point |
| Seniormål | 2 | Mål tæller, men angribere må ikke dominere alene (efter N5 scorer FWD 60 %) |
| Seniorsæson i klubben | 4 | Loyalitet i tid |
| Ligatitel i Div 2–20 eller oprykning | 10 / 8, **samlet maks. 60** | Opstigningen giver op til 13 titler i træk. Uden loft ville den første generation fylde muren [G] |
| Div 1-mesterskab | 40 | Den store titel |
| Pokaltitel (N2) | 25 | Når pokalen findes |
| Topscorer of the Season (senior) | 15 | Sportslig præstation |
| Akademiopfostret (homegrown) | 30 | Akademibaggrund |
| Fuldt forløb Children → Senior | 20 | "Fra børneholdet" |
| Karrierestop i klubben (ikke solgt/frigivet) | 20 | Loyalitet til slutningen |

Peak-niveau er **fravalgt** [G]: niveauet mætter ved 165 i RC (XI ender på 165, 165, 165, …), så det skelner ikke. Med alderssystemets tilbagegang kan "peak blandt klubbens top 3 i sin æra" tilføjes som +25.

### 2.2 Mærker og målte hyppigheder [G]

| Mærke | Regel |
|---|---|
| **Club servant** | ≥ 12 seniorsæsoner og ≥ 150 seniorkampe |
| **Club legend** | Legendescore ≥ 430 |
| **One-club legend** | Club legend + loyalitetskravet i §2.3 |
| **Icon** | Score ≥ 600 **og** en stor hæder (Div 1-titel, pokaltitel eller ≥ 3 topscorerpriser) |

| Sæsoner (seed) | Tidl. seniorer | Club servant | Club legend | One-club legend | Icon | Pr. 100 sæsoner efter sæson 60: servant / legend / icon |
|---|---|---|---|---|---|---|
| 50 (1) | 41 | 22 (54 %) | 17 (41 %) | 16 (39 %) | 2 (4,9 %) | – |
| 100 (1) | 107 | 40 (37 %) | 19 (18 %) | 18 (17 %) | 2 (1,9 %) | 33 / 0 / 0 |
| 200 (1 / 2 / 3) | 241–245 | 25–31 % | 10–13 % | 10–11 % | 0,8 % | 28–34 / 4–9 / 0 |
| 500 (1 / 2 / 3) | 656–659 | 24–26 % | 6–9 % | 6–8 % | 0,3 % | 31–33 / 5–9 / 0 |
| 1.000 (1) | 1.339 | 24 % | 4,5 % | 4,3 % | 0,1 % | 32 / 4 / 0 |

**Fortolkning:**
- **Den første generation (opstigningen fra Div 20) bliver klubbens grundlæggerlegender** [G]. Det svarer til fortællingen ("generationen, der rejste klubben"). Bagefter kommer **én ny Club legend pr. 11–25 sæsoner**, altså sjældent nok til at være en begivenhed.
- **Icon er i RC kun grundlæggerne** [G]. RC-autopiloten har kun 4–6 Div 1-titler på 500–1.000 sæsoner og pendler mellem Div 1 og Div 2. Med V2 (titler i 18–23 % af Div 1-sæsonerne, plan/alder) og pokalen skal Icon-tærsklen kalibreres til **ca. én pr. 50–100 sæsoner** [R]. Mål for kalibreringen: servant ≈ 20–30 %, legend ≈ 5–8 % og icon ≈ 0,5–1 % af tidligere seniorer.
- 24–26 % af tidligere seniorer har 0 seniorkampe (aldrig i top 11) [G]. Det er et argument for, at **kampe og ikke trupår** bærer servant-mærket.
- 180-kampsreglen fra plan/08 svarer til 5–11 % af tidligere seniorer. Den rammer kun lange XI-karrierer og overser topscorere og titelvindere med kortere karrierer. Scoren erstatter den.

### 2.3 Præcis definition af One-club legend [R]
Alle betingelser skal være opfyldt:
1. **Akademiopfostret:** sporet af ligaen fra en ungdomsafdeling (`k < 4`, `o ≠ 1`). Med rekrutteringscentret tæller indgang i Children–Academy. Spillere købt som senior tæller aldrig.
2. **Aldrig forladt klubben:** ingen afgang med årsag salg, frigivet eller lejet ud i hele forløbet. Et genkøb giver en ny spiller-id og er derfor en ny karriere.
3. **Karrierestop i klubben:** afgangsårsag = karrierestop (N1-felt). Et salg i sidste sæson diskvalificerer.
4. **≥ 15 seniorsæsoner og ≥ 150 seniorkampe.**
5. **Club legend-niveau** (score ≥ 430).
- Migrerede 1.1-spillere med ukendt fortid (`o = 1`) kan blive Club legend, men aldrig One-club legend. Intet opfindes.
- **Konsekvens i alderssystemet [A]:** Handelsklubben (sælger XI ≥ 28) får næsten ingen One-club legends, mens Talentfabrikken får mange. Det er et reelt strategisk valg og ingen straf. Salgsskærmen kan sige: "Selling ends his chance to become a One-club legend" (kun tekst, kun for kandidater med ≥ 10 sæsoner).

### 2.4 Hall of Legends: ejeren optager selv (N3 uddybet) [R]
- **Kvalifikation er automatisk** (Club legend, One-club legend og Icon). **Optagelse er et valg:** knappen "Induct into the Hall of Legends ›" vises på farvelkortet og senere på spillerens side i Former Players. Kvalifikationen udløber aldrig, og spilleren skal ikke reagere i et pop-up.
- **Intet loft på Hallen:** Med 4–9 legender pr. 100 sæsoner bliver det ≤ 100 optagne ved 1.000 t, og hver optagelse fylder ≈ 8 B (`[id, sæson, plakettekst-indeks]`). **Udstillingsvæggen "Legends XI"** har 11 pladser, som spilleren selv vælger. Den giver kuratering uden at slette nogen.
- **Ceremoni:** fuldskærmsplakette med navn, årstal, kampe/mål, hæder, mærke og en kort plakettekst, som spilleren vælger blandt 6 faste tekster (ingen fritekst, intet moderationsbehov). Haptik og konfetti, statisk ved Reduce Motion. Ingen reklame (beslutning 19).
- **Ikke-optagne kvalificerede** vises i Hallen som "3 legends await induction" (stille, uden pop-up).
- Optagne kan blive legendetrænere (plan/alder §11). Det er der allerede, og koblingen skal ikke give nye bonusser.
- Data: `hist.ind`, ikke `ls.hof`/`LS_REV 2` (plan/08 N3).

---

## 3. Afskedsøjeblikket (N10) [R]

### 3.1 Triggere

| Situation | Hvornår kendes det | Forløb |
|---|---|---|
| Karrierestop, RC | Ved seniorsæsonslut sættes `retiring` (`engine.ts:389-391`) → **hele næste sæson (12 kampe)** er farvelsæson [G] | Fuldt forløb |
| Karrierestop, alderssystem | Samme overgang. Risiko fra 33 år, 100 % ved 40 (plan/alder §2.5) → altid én hel sæsons varsel | Fuldt forløb. Ved 40: "His final season, by choice of the calendar" |
| Salg, frigivelse eller forlod klubben | Øjeblikkeligt | **Ingen farvelsæson.** Kort "Thank you"-linje i sæsonafslutningen. Har spilleren servant-mærke eller derover: mørkt kort uden sidste kamp. Tonen er tak, ikke tab |
| Ordinær senior uden mærke | Som karrierestop | Én linje i sæsonafslutningens farvel-liste, intet kort |

### 3.2 Forløb for servant, legend og icon
1. **Annoncering (sæsonslut):** "Siden sidst" C og en chip **FAREWELL SEASON** i Squad. Teksten er "{navn} will play his final season", ikke "risk".
2. **Hver kamp:** spillerkortet viser "Final season · 212 apps · 41 goals". En diskret tæller i rundens resultat: "{navn}: 7 matches left".
3. **Sidste kamp (runde 12):** før kampen banneret "Last match for {navn}". Efter kampen: "{navn}'s final appearance: 1 goal ⚽". **Kræver N6**, ellers tælles kampen ikke (B1). Er han ikke i XI, står der ærligt "{navn} said goodbye from the bench". Der gives ingen ceremoniel ekstra kamp, fordi den ville ændre styrken og dermed resultatet.
4. **Farvelkortet (sæsonafslutning, før fjernelsen):** forløb med mærke, "Y12–Y41 at the club · 18 senior seasons", kampe/mål i alt og som senior, debut (N1), titler/oprykninger/pokal, topscorerpriser, rekorder han har ("Most senior apps in club history"), all-time-placering ("#4 on the apps list"), opnået mærke + "Induct ›". **Ingen styrketal og ingen "replacement needed"** på kortet. Det hører til sæsonoverblikkets planlægningsdel.
5. **Eftertid:** posten i `hist` lag A/B, en linje i sæsonloggen og "Former Players".
- Ingen reklame i forløbets skærme (beslutning 19).

### 3.3 Økonomi: testimonial (N11, **økonomiforslag**) [R/A]
- **Beslutning 15 siger: ingen cash ved lanceringen.** Anbefaling: **kun kosmetisk** ved lanceringen, dvs. en testimonial-scene (halstørklæder, banner "Thank you {navn}") og et lille permanent kosmetisk spor (en plakette i klubhuset for optagne).
- **Kun hvis ejeren vil genåbne beslutning 15:** én testimonial-indtægt = 50 % af én kampdags billetindtægt, kun for Club legend og derover og kun ved karrierestop (aldrig ved salg). Den udbetales én gang pr. spiller. Med 4–9 legender pr. 100 sæsoner og 12 kampdage pr. sæson er det **< 0,05 % af kampdagsindtægten** [A, beregnet]. Den kan ikke farmes, fordi karrierestop ikke kan fremkaldes.

---

## 4. Målfordeling efter position (N5 uddybet) og fejlrettelse (N6)

### 4.1 Model [G, `history-goals.ts`]
Vægt pr. starter = positionsfaktor × max(1, niveau), med én uniform trækning pr. mål fra den eksisterende tilstandsløse strøm (`seniorScorerKey`/`scorerKey`) som i `creditMatch` (`careers.ts:95-101`). Modellen bruger 2.000 RC-XI'er (niveauer fra autopilot-kørslerne), 24.000 kampe og holdmål Poisson(1,6). RC målt: 1,58 mål/kamp i Div 1 [G]. Formationen er 1-4-4-2 som plan/alder §7.

| Variant | GK | DEF | MID | FWD | Sæsonens topscorer GK/DEF/MID/FWD | Topscorerens mål p10–p50–p90 (12 kampe) | Sæsoner med målmandsmål |
|---|---|---|---|---|---|---|---|
| RC i dag (kun niveau) | 9,2 % | 36,5 % | 36,3 % | 18,0 % | 8 / 37 / 37 / 18 % | 3–4–6 | 82 % |
| 0,1 / 1 / 2 / 4 | 0,5 % | 20,2 % | 40,0 % | 39,3 % | 0 / 4 / 26 / 70 % | 3–5–7 | 9 % |
| **Forslag 0,03 / 0,9 / 2,4 / 10** | **0,1 %** | **11,2 %** | **29,0 %** | **59,7 %** | 0 / 0,2 / 4 / 96 % | 5–7–10 | **1,5 %** |
| Forslag + niveau² | 0,1 % | 11,4 % | 29,4 % | 59,2 % | 0 / 0,3 / 7 / 93 % | 5–7–11 | 1,6 % |
| (a) RC-proxyrolle (12/32/32/24 %) | 0,1 % | 10,3 % | 25,9 % | 63,7 % | 0 / 1 / 8 / 91 % | 4–6–10 | 2,1 % |

- Forslaget rammer målintervallerne: FWD 55–65 %, MID 25–30 %, DEF 8–12 % og GK 0–1 %.
- Niveauets indflydelse er moderat, fordi XI-niveauerne ligger tæt (fx 101–165). Med niveau² kan en midtbanestjerne oftere vinde topscorerprisen (7 % mod 4 %). **[R]** Lineær vægt bevares, og niveau² er en kalibreringsknap.
- Children har ingen positioner (plan/alder §7) og bruger kun niveau. Youth og opefter bruger positionsfaktoren.

### 4.2 To varianter
- **(b) Med positioner (1.4, alderspakken) [R]:** spillerens rigtige position. En udespiller i mål eller uden for position bruger **den position, han spiller** i kampens XI.
- **(a) RC-data uden positioner (1.3), N12 [R, ejervalg]:** en **stabil proxyrolle** = `hash(ls.seed, player id)` → GK/DEF/MID/FWD med 12/32/32/24 %. Den er deterministisk, gemmes ikke og vises som "role", ikke som spilbar position. Ulempe [G]: XI'et har 0 angribere i 5 % af sæsonerne, og der er 2,7 FWD i snit. **Ved 1.4-migrationen bliver proxyrollen spillerens position**, så historikken hænger sammen og intet omskrives. **Alternativ (anbefalet, enklere):** 1.3 beholder kun niveau og får N6. Fordelingen skifter én gang ved 1.4. Hvert skift ændrer de gemte tal for nye kampe (golden-diff, kun `ls`), så det skal ske så få gange som muligt.

### 4.3 Determinisme og isolation [G kode, R]
- Kampresultatet (`gf`) er afgjort før fordelingen (`engine.ts:510`). Fordelingen kan derfor ikke påvirke resultat, tabel, præmier eller økonomi.
- RNG: samme strømnøgle og **præcis én trækning pr. mål** som i dag. Strømmen er tilstandsløs (`stream(hashInts(...))`), så forbruget ikke flytter andre trækninger. `g.rng` røres ikke. Samme save giver altid samme målscorere.
- Test: RNG-isolation (`g.rng` byte-identisk), golden-diff kun i `ls`/`hist`, og samme seed giver samme scorere ved vilkårlig handlingsrækkefølge mellem kampdage.

### 4.4 N6: præcis motorændring til næste version (ikke RC) [R]
**Fejl B1 [G, plan/08]:** `endSeason` fjerner pensionerede (`engine.ts:619` → `:385`), før ligahooket krediterer kampen (`:684` → `core.ts:434-439`). Kampen tælles derfor ikke, og nr. 12 kan få mål. **B1b [G, ny]:** `reconcileCareers` flytter den pensionerede til `ls.alu` (`core.ts:433`), før `syncSenior` → `closeScorerSeason` kåres sæsonens topscorer (`core.ts:175`). En afgående topscorer mister derfor prisen. Det sker i 15–18 % af sæsonerne.

Ændring:
1. **XI-snapshot ved kickoff:** i `advance` (`engine.ts:~676`), **før** `playMatchday`: `xi = deptPlayers(g, 4).slice(0, 11)` kopieres som `{id, level, department, position?}`. Det er de samme 11 som `clubStrength` (`engine.ts:146`). Snapshottet sendes til `leagueStep` → `SeniorMatch {id, gf, season, xi}` (`hook.ts:41-43`). Det ligger kun i hukommelsen og gemmes ikke.
2. **Del `reconcileCareers` i to:** `syncCareers` (nye karrierer og stints for tilstedeværende) og `retireMissing` (fraværende → alumne/`hist`).
3. **Ny rækkefølge i `playMatchdayInPlace` (`core.ts:432-440`):** `syncCareers` → `creditMatch(xi-snapshot)` → `syncSenior` (inkl. `closeScorerSeason`) → `retireMissing`. Kampen og målene tælles så for netop de 11, der spillede. Den pensionerede kan vinde sæsonens topscorerpris, og alumneposten indeholder sidste kamp.
4. **Kun spillere, der spillede:** `creditMatch` krediterer kun id'er fra snapshottet. Ungdom bruger allerede `roster.slice(0, format)`, og walkovers krediteres ikke (`core.ts:474-475`). Uden snapshot (gammel rapport eller migreret save) bruges dagens adfærd.
5. **Alderssystemet:** salg sker mellem kampdage via `act`. En solgt spiller har sine kampe frem til salget og indgår ikke i senere snapshots.
6. **Tests:** (i) regression B1: en pensioneret spiller i XI i runde 12 får +1 kamp; (ii) egenskab: kampe pr. seniorkamp = min(11, seniorer ved kickoff), og mål krediteres kun id'er i XI; (iii) B1b: en førende afgående spiller vinder prisen; (iv) `g.rng` og økonomien er byte-identiske med RC; (v) golden-diff kun i `ls`; (vi) tur-retur → 1.2.0 → ny.

---

## 5. Club History: struktur til designteamet

Tidsakse for en engageret spiller (RC-autopilot) [G]: 10 min = ingen senior endnu, Children-ligaen er i gang (første kamp efter 5 min). 10 t ≈ seniorsæson 7. Første tidligere senior efter ≈ 18–20 t. Div 1 nås i sæson 31–56. 1.000 t ≈ sæson 1.000.

| Sektion | Datakilde i dag [G] | Kræver | Indhold | Tom tilstand (ny klub) | 10 min / 10 t / 100 t / 1.000 t |
|---|---|---|---|---|---|
| **Trophy Room** | `ls.arc.tro` (permanent, aggregeret), `ClubTeam.ttl`, `ls.ms` milepæle | N2 (pokal) | Pokaler pr. afdeling og division, første og seneste sæson, "×13", klubførstegange | Tomt skab med silhuetter: "Your first trophy is waiting: win a youth league" | Ingen eller en ungdomsmilepæl / første seniortitler og oprykninger (opstigningen giver en titel næsten hver sæson) / Div 1-titel mulig, fuld væg / hundredvis, så grupper med "×n" |
| **Hall of Legends** | `ls.car`/`ls.alu` (afledt score) | N1, N3, N7, N8 | Legends XI-væg, optagne, "awaiting induction", mærker, "How legends are ranked ›" | "Legends are made over many seasons. Your academy players are writing the first chapter" + 3 mest lovende nuværende | Tom / tom (første farvel ≈ 18 t) / grundlæggergenerationen ≈ 17–19 legender / 40–60 (RC) |
| **Club Records** | `ls.rec` (topscorer pr. ungdomsafd.), `rec` rev 1 (plan 04) | `rec` rev 1, N7 (all-time-lister) | Flest kampe og mål (all-time, sæson), længste karriere, flest titler, største sejr, første målmandsmål | Rekorderne vises med "—" og "Set the first record" | Ungdomsrekorder / første seniorrekorder / stabile, sjældne brud = nyhed / rekorder falder sjældent, og hver er en begivenhed |
| **Season Archive** | `g.league.history` (**ring 120**), `ClubTeam.hist` (ring 40) | **N7 sæsonlog** (ellers mistes sæson 1 efter 120 t) | Én linje pr. sæson: division, placering, op/ned, topscorer, farvel. Æra-overskrifter (plan 01) | "Season 1 starts when your senior team is ready" | 0 / ≈ 7 / ≈ 98 / ≈ 1.000 linjer, så kollapsede årtier og æraer |
| **Former Players** | `ls.alu` (300, uden årsag) | N1 (årsag, alder, debut), N7 (komplet) | Søgbar liste: filtre (mærke, årti, homegrown, årsag), spillerside med forløb, tal og "Induct ›" | "No former players yet. Every player who leaves will be remembered here" | 0 / 0 (RC) eller få akademiafgange (alder) / ≈ 110 (RC), ≈ 500 (alder [A]) / ≈ 1.340 (RC), ≈ 5.000 (alder [A]) |

**Designprincip [R]:** Sektionen skal føles levende ved 10 t (ungdomstrofæer, "kommende legender") og overskuelig ved 1.000 t (æraer, årtier, filtre og Legends XI som forside).

---

## 6. Nye forslag til idéstoppet (kræver ejergodkendelse)

| ID | Forslag | Save | Afhænger af | Anbefaling |
|---|---|---|---|---|
| **N7** | `hist` rev 1: komplet lagdelt arkiv (tidligere spillere, prisliste, sæsonlog, vandmærke). Erstatter loftet på 300 som kilde. N1-felter lægges her | Ny sektion, ≤ 115 KB ved 1.000 t [A] | L0 `loadSection` | Ja, med 1.4-alderspakken. Sæsonloggen gerne tidligere (1.3) |
| **N7b** | `hist` under egen AsyncStorage-nøgle, skrives kun ved afgang/sæsonslut | Ny nøgle | N7, compat-matrix | Kun hvis iPhone-målingen viser > 10 ms pr. lagring |
| **N8** | Legendescore og fire mærker (§2) | Ingen (afledt) | N1/N7 for titler og årsag | Ja. Tærskler kalibreres på lanceringsharnessen |
| **N3 (uddybet)** | Hall of Legends: automatisk kvalifikation, optagelse er spillerens valg, Legends XI | `hist.ind` ≈ 8 B/optaget | N7, N8 | Ja (efter lancering iflg. plan 04, gerne 1.4) |
| **N10** | Farvelforløb (§3.2) inkl. "Last match"-banner og mærke på kortet | Ingen ekstra | N6 for sidste kamp | Ja |
| **N11** | Testimonial-indtægt (økonomi) | Ingen | Genåbning af beslutning 15 | **Nej ved lancering.** Kun kosmetisk |
| **N12** | Proxyrolle for RC-data uden positioner, bliver position ved 1.4 | Ingen | N5 | Valgfri. Anbefalet alternativ: skift fordeling først ved 1.4 |
| N5 (uddybet) | Faktorer GK 0,03 / DEF 0,9 / MID 2,4 / FWD 10 × niveau | Ingen | Positioner (1.4) | Ja |
| N6 (udvidet) | B1 + **B1b** rettes med XI-snapshot og todelt reconcile (§4.4) | Ingen | – | Ja, næste version (RC urørt) |

---

## 7. Målt vs. antaget

**Målt [G]** (scratch-kørsler af RC-koden uden for repoerne. Den eneste ændring er `LEAGUE_CONFIG.alumniKeep` sat til uendelig i hukommelsen):
- Byte pr. alumne (55–61), save-størrelser og JSON-/skrivetider i Node 22 for 50–1.000 sæsoner (§1.1).
- 1 sæson ≈ 1 aktiv time, 1,34 afgange pr. sæson, tidspunkt for første afgang og første Div 1.
- Legendefordelinger og mærkehyppigheder (§2.2) for seeds 1–3, og at peak-niveauet mætter ved 165.
- B1b: 177/1.000, 93/500 og 77/500 sæsoner, hvor den førende afgående spiller mistede prisen.
- Målfordelingsmodellen (§4.1) på 2.000 RC-XI'er. Holdmål 1,58 pr. Div 1-kamp i én sæson.

**Antaget [A]:**
- 5 afgange pr. sæson med alderssystemet og fordelingen 1,5 senior / 3,5 akademi.
- Hermes-faktoren 3–10× og dermed iPhone-tiderne.
- Byte pr. post for N7-lag (beregnet fra målte navnelængder, 15,8 B i snit).
- Poisson(1,6) som holdmål i modellen. 1-4-4-2 med niveau uafhængigt af position.
- Icon-hyppighed med V2 og pokal (ikke simuleret).
- Testimonial-andelen < 0,05 %.

**Ikke undersøgt:** visuelt design af sektionerne, tekster i den endelige tone, ydeevne på en fysisk iPhone (plan 04 L3).
