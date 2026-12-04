# Plan 08 – Klubhistorik: hvad kan de eksisterende data bære?

**Ejerens spørgsmål (BESLUTNINGSLOG, "Klubhistorik"):** Hvad kan eksisterende data og mekanikker understøtte, når det gælder egne akademispillere, seniordebut, kampe og mål, oprykninger og mesterskaber, pokaltitler, sæsoner i klubben, karrierestop og klubbens største spillere? Målet er følelsesmæssig tilknytning.
**Kodebasis:** `/home/user/fci-rc120/artifacts/club-empire/` på `390eac2` (RC 1.2.0). Alle fil:linje-henvisninger er relative til den mappe. Ingen spilkode er ændret.
**Mærkning:** **[G]** = verificeret i koden eller ved kørsel af RC-koden (scratch-scripts uden for repoet) · **[A]** = antagelse/skøn · **[R]** = anbefaling.
**Forhold til andre planer:** Bygger på plan 01 (Klubbog, Legendernes mur, Siden sidst, rekorder), plan 04 (`rec` rev 1, `cup` rev 1, `age` rev 1) og plan/alder/02 (sæsonafslutningens farvelkort). Gentager dem ikke.

---

## 0. Konklusion

1. **Spillet gemmer allerede det meste af en spillerhistorie [G].** Hver nuværende spiller har en karriere (`ls.car`) med afdelingsforløb, kampe og mål pr. afdeling (`game/league/types.ts:220-245`). 300 tidligere spillere gemmes med navn, forløb, kampe, mål, seniorkampe og seniormål (`ls.alu`, `types.ts:247-250`, loft `game/league/config.ts:134`). Desuden et permanent trofæarkiv og en topscorerliste. Intet af det om tidligere spillere vises i dag (`ls.alu` læses kun af en navneopslagsfunktion, `game/league/views.ts:1182`).
2. **Fem af de otte punkter kan vises fuldt eller næsten fuldt uden save-ændring:** homegrown, kampe og mål, oprykninger og mesterskaber, sæsoner i klubben (med forbehold) og største spillere. Seniordebut og karrierestop kan vises for **nuværende** spillere, men går tabt, når spilleren forlader klubben. Pokalen findes ikke i RC.
3. **Det vigtigste hul er øjeblikket, hvor spilleren forlader klubben [G].** En alumne har ingen afgangsårsag (pension, salg, løsladelse eller "forlod klubben"), ingen alder, ingen seniordebut og ingen titler (`careers.ts:29-41`). Farvellet kan bygges med eksisterende data, men kun mens spilleren stadig er i truppen i sin sidste sæson (`retiring`-flaget, `game/engine.ts:22`, `:389-391`).
4. **Fejl fundet [G]:** En pensioneret spillers **sidste seniorkamp tælles ikke**. Målene fra kampen gives til de resterende spillere (§3). Det er målt 15 af 15 gange.
5. **Save-regler bekræftet i kode [G]:** Nye data skal ligge i en **ny top-level-sektion**, ikke i `ls` og ikke som længere tupler. 1.2.0 bevarer ukendte top-level-nøgler ved indlæsning og efterfølgende lagring. Ukendte nøgler i `ls` mistes ved en reparation, og en `Alumnus`- eller `Stint`-tupel med ét felt mere **slettes** af 1.2.0 (§4).
6. **Anbefaling [R]:** M1 (ingen save-ændring) bruges til alt, der kan afledes. Ét lille "afskedsregister" lægges i den allerede planlagte `rec` rev 1, som plan 04 kræver "designet med felter til alder, salg og legender fra start". Pokalens spillerdata lægges i `cup` rev 1. Begge kræver ejergodkendelse (§7).

---

## 1. Hvad gemmes i dag (verificeret)

| Data | Felt (fil:linje) | Loft | Indhold, der er relevant her |
|---|---|---|---|
| Spiller | `Player` (`engine.ts:22`) | Truppen | `id` (genbruges aldrig), navn, nationalitet, afdeling, niveau. **Kun seniorer** har `age` og `retiring` |
| Karriere (nuværende) | `ls.car: Career[]` (`types.ts:228-245`) | Én pr. spiller | `k` = første afdeling set af ligaen, `o = 1` = fortid ukendt, `pk` = højeste niveau, `st` = stints `[afd., første hold, fra ungdomssæson, kampe, mål]` (`types.ts:224`), `cs` = sæsontællere |
| Alumne (tidligere) | `ls.alu: Alumnus[]` (`types.ts:250`) | 300, bedste beholdes (`careers.ts:24-40`) | `[id, navn, nat., fra, til, k, peak, path mask, kampe, mål, seniorkampe, seniormål, o]`. Fra/til er **ungdomssæsoner** |
| Aggregat for udskiftede alumner | `ls.alg` (`types.ts:192`) | 3 tal | antal, kampe, mål |
| Sæsonens topscorer | `ls.tsc` (`types.ts:255`) | Ring 200 (`config.ts:136`) | sæson, afd., spiller-id, mål, kampe, hold, navn |
| Topscorerrekord pr. ungdomsafd. | `ls.rec[d].scorer` (`types.ts:128-130`) | Permanent | mål, spiller-id, sæson, kampe |
| Trofæer | `ls.arc.tro` (`types.ts:133-137`) | Permanent, aggregeret | hold, type (titel/oprykning), afd., division, antal, første og sidste sæson |
| Seniorsæsoner | `g.league.history` (`engine.ts:44`, `:609-610`) | Ring 120 | sæson, division, placering, op/ned, præmie |
| Holdets totaler | `ClubTeam.ttl/tot/hist/top` (`types.ts:73-87`) | `ttl`/`tot` permanente, `hist` ring 40 | titler, oprykninger, nedrykninger pr. hold |
| Hændelser | `g.events` (`engine.ts:121-123`) | Ring 30 | fx "X retired: Retired at 35 after 18 senior seasons" (`engine.ts:384`) |

**Hvornår opdateres karrierer [G]:** Kun på kampdage (`core.ts:434`, `reconcileCareers`). En spiller, der mangler i `g.players`, flyttes til `ls.alu` (`careers.ts:72-74`). Afgangsmåden kendes ikke på det tidspunkt.

**Hvem tæller kampe og mål [G]:** Liga- og Development-kampe tæller (`core.ts:475`). Venskabskampe og walkovers tæller ikke. I Senior tæller de 11 højeste niveauer som startere (`core.ts:439`, `deptPlayers` `:200-201`), altså samme 11 som holdstyrken (`engine.ts:146`).

---

## 2. De otte punkter

| # | Ønske | Gemt i dag [G] | Kan afledes uden save-ændring | Mangler | Mindste save-kompatible løsning [R] | Dækket af godkendt plan? |
|---|---|---|---|---|---|---|
| 1 | **Eget akademi (homegrown)** | `isHomegrown = k === 0 && o !== 1` (`careers.ts:20`). Alumner: `a[5] === 0 && a[12] !== 1` | Ja, fuldt. Forløbet "Children → … → Senior" via `pathMask` (`careers.ts:18`), allerede vist i Squad (`views.ts:1123-1144`) | Intet. **Bemærk:** i RC kommer *alle* nye spillere ind i Children (`engine.ts:247`, `:458`). Derfor er alle spillere sporet fra ligastart homegrown. Mærket får først betydning, når spillere kan komme ind andre steder | Ingen | Ja: plan 01 §4 (chip `HOMEGROWN`) |
| 2 | **Seniordebut** | Nuværende: Senior-stint `[4, hold, fra ungdomssæson, …]`. Seniorer får `age = 18` ved oprykning (`engine.ts:907`) og +1 pr. seniorsæson (`:388`) | **Nuværende seniorer:** oprykningssæson = `g.league.season − (age − 18)`. Debut ≈ første seniorkamp, hvis stint-kampe > 0. **Alumner:** nej, kun path mask | Præcis debutkamp (sæson og runde). For alumner: hvornår seniorkarrieren begyndte. For migrerede 1.1-seniorer er alderen sat til 18 ved indlæsning (`engine.ts:1036`), så de mærkes "ukendt" (`o = 1`) | Debutsæson + runde fanges, når Senior-stintens kampe går fra 0 til 1, og lagres i afskedsregistret (§6, N1) | Delvist: plan 01 nævner "legende debuterer" som anker uden felt |
| 3 | **Kampe og mål pr. spiller** | Pr. stint og afdeling (`types.ts:224`). Alumner: total + senior (`types.ts:250`) | Ja, fuldt: `careerTotals` (`careers.ts:21-22`), allerede vist i Squad | Pr. sæson findes kun den igangværende (`cs`). **Mål er ikke simuleret** (se §3) | Ingen for M1. Sæsonhistorik pr. spiller anbefales **ikke** (vokser med tiden, lille værdi) | Ja: plan 01 §4 (score) |
| 4 | **Oprykninger og mesterskaber** | Klubniveau: permanent (`ls.arc.tro`, holdets `ttl`), seniorsæsoner ring 120 | **Klub:** fuldt. **Nuværende senior:** titler og oprykninger i hans seniorår = `g.league.history` fra oprykningssæsonen (punkt 2). **Ungdom pr. spiller:** stint-holdet er kun *første* hold i afdelingen (`types.ts:220-223`), så kun omtrentligt | Titler pr. alumne (plan 01 §1.3 pkt. 5) | Seniortitler og -oprykninger tælles ved afgang og lagres i afskedsregistret (N1) | Klub: ja (plan 01 §3, §6). Pr. spiller: nej |
| 5 | **Pokaltitler** | Intet. Der findes ingen pokal i RC [G, grep] | Nej | Alt | I `cup` rev 1 (plan 04 L1): pr. sæson `[sæson, nået runde, vundet, modstander, mål for/imod]` i en ring; permanente tællere (titler, finaler, største sensation); pokalkampe og -mål pr. spiller i **sektionen**, aldrig i `Career`-tuplen (§4). Pokalmål holdes adskilt fra ligamål, så topscorerreglen ("league goals", `views.ts:1096`) forbliver sand | Pokal: ja (gruppe 4/6). Spillerfelter: nej |
| 6 | **Sæsoner i klubben** | Nuværende: `st[0][2]` (første ungdomssæson). Alumner: fra/til i ungdomssæsoner | Ja, i **ungdomssæsoner** (Y). Seniorsæsoner for nuværende seniorer = `age − 18` (eksakt). En ungdomssæson er 10 kampdage og en seniorsæson 12, så 200 seniorsæsoner ≈ 244 ungdomssæsoner [G, kørsel] | For alumner: antal seniorsæsoner. For `o = 1`: tiden før ligastart | `age` rev 1 har allerede "indmeldt år" (plan/alder/01 §10.1). Seniorsæsoner ved afgang lagres i N1 | Delvist: `age` rev 1 (1.4) |
| 7 | **Karrierestop** | Under den sidste sæson: `retiring = true` + alder. Ved sæsonslut fjernes spilleren (`engine.ts:383-386`, kaldt fra `:619`). Kun en event i en ring på 30 | **Under sidste sæson: ja** ("Farewell season"). **Efter:** nej. Alumnen kan ikke skelne pension fra salg, løsladelse eller "forlod klubben" (`engine.ts:575-582`, `:912-918`) | Afgangsårsag, alder ved afsked, sidste sæson i seniorkalenderen | Afgangsårsag sættes i samme overgang som fjernelsen (4 kodepunkter) og lagres i N1 | Delvist: plan/alder/02 (farvelkort), plan 01 AC3 ("ingen 'retired' uden event") |
| 8 | **Klubbens største spillere** | `alumnusScore` beholder homegrown seniorer først (`careers.ts:24-27`) | Ja: plan 01 §4.2's legendescore over `ls.car` + `ls.alu` + `ls.tsc` | Titler og afgangsårsag i scoren | N1 giver titler og årsag. Optagelse ("Induct") som top-level-sektion, **ikke** `ls.hof` (§4) | Ja: plan 01 §4. Induct: efter lancering |

---

## 3. Mål: hvad kampmotoren faktisk gør [G]

- **Senior:** resultatet trækkes ud fra holdstyrke (top 11 niveauer, `engine.ts:146-153`) mod modstanderens styrke. Der simuleres **ingen målscorere** i motoren.
- **Karrierelaget fordeler bagefter holdets mål** på de 11 startere, vægtet efter niveau, med ligaens egen RNG (`careers.ts:77-103`, nøgle `seniorScorerKey`, `:106`). `g.rng` og økonomien røres ikke. Ungdom fungerer ens, med afdelingens format som startere (`core.ts:474-475`).
- **Konsekvens:** Målene er konsistente med resultatet og deterministiske, men de er *fortalte*, ikke spillede. Der er ingen assists, minutter, kort eller positioner. Det svarer til ejerens ønske om intet tungt Football Manager-spil.
- **Ærlig formulering [R]:** "Goals are credited from the team's score, more often to stronger players." Den kan stå i "How legends are ranked ›" (plan 01 §4.9).
- **Når positioner kommer (plan/alder, 1.4) [R, kræver godkendelse]:** vægten kan ganges med en positionsfaktor (fx FWD 3, MID 2, DEF 1, GK 0). Det er stadig en let fordeling og ingen ny motor. Det ændrer de gemte tal for nye kampe, så det skal godkendes separat (N5).

**Fejl B1 [G]:** `endSeason` fjerner pensionerede spillere (`engine.ts:619` → `:385`), **før** ligaens kampdagshook krediterer seniorkampen (`engine.ts:684` → `core.ts:434-439`). Den pensionerede spillers sidste kamp tælles derfor ikke. Holdets mål fra kampen fordeles på de 11 bedste *resterende* seniorer, også nr. 12, som ikke var på banen. Målt: 15 af 15 pensionerede startere i sæsonens sidste kamp fik ikke kampen (scratch-kørsel fra et 30-sæsoners autopilot-save). Det berører kun `ls`, men ændrer gemte tal. **Rettelsen er en motorændring og kræver godkendelse (N6).**

---

## 4. Save-kompatibilitet: hvad 1.2.0 gør med nye data (verificeret ved kørsel)

| Ny data placeret som … | 1.2.0 ved indlæsning → spil → lagring | Kilde |
|---|---|---|
| Ny top-level-sektion, fx `hist: {rev: 1, …}` | **Bevares uændret** [G, kørsel + `save-compat.check.ts:117-142`] | `parseSave` kopierer ukendte nøgler |
| Ny nøgle i `ls`, fx `ls.kb` | Bevares ved en ren indlæsning. **Mistes**, hvis 1.2.0 reparerer `ls` af en anden grund [G, kørsel] | `repairLeague` bygger et nyt objekt (`migrate.ts:189-285`) |
| `ls.rev` hævet til 2 (fx `ls.hof`) | `ls` **fryses** i 1.2.0: ungdomsligaen spilles ikke, og historikvisningerne er tomme (`migrate.ts:331`, `views.ts:42`) | Plan 04 har Induct som `ls.hof`/`LS_REV 2` → **anbefales flyttet til en top-level-sektion** |
| Ekstra felt på `Player` eller `Career`-objekt | Bevares [G, kørsel] | `careerOk` accepterer ekstra nøgler (`migrate.ts:104-106`) |
| Ekstra element i `Alumnus` (14 i stedet for 13) | **Alumnen slettes** [G, kørsel] | `alumnusOk` kræver længde 13 (`migrate.ts:107`) |
| Ekstra element i en `Stint` | **Hele karrieren slettes** [G, kørsel: 62 → 61] | `natTuple(x, 5)` (`migrate.ts:30`, `:106`) |
| Længere array i `g.config` | Savet afvises | plan/alder/01 §10.1 (`engine.ts:776-791`) |

**Konsekvens [R]:** Alle nye historikfelter ligger i en top-level-sektion med `rev`, læst af den planlagte `loadSection`. `ls`, `Career`, `Alumnus`, `Stint` og `config` røres ikke.

**Tur-retur ny → 1.2.0 → ny [R]:** 1.2.0 bevarer sektionen, men opdaterer den ikke. Spillere, der forlader klubben under 1.2.0, ender i `ls.alu` uden post i sektionen. Sektionen gemmer derfor et vandmærke (`ls.cal.md` og seniorsæson ved sidste opdatering). Ved næste indlæsning i den nye build får manglende afgange årsagen "ukendt (spillet i en ældre version)", og intet opfindes. Det skal indgå i compat-matricen (beslutning 35).

---

## 5. Lagervækst (målt i RC og skønnet for nye felter)

**Målt [G]:** RC-autopilot (`game/sim.ts`, politik `manager`, frisk klub, seed 1). Autopiloten sælger aldrig, så alle afgange er pensioneringer (ca. 1,2 pr. seniorsæson).

| Seniorsæsoner | Hele savet | `ls` | `ls.car` | `ls.alu` (antal) | `ls.tsc` |
|---|---|---|---|---|---|
| 50 | 91,8 KB | 52,5 KB | 19,4 KB | 2,3 KB (42) | 5,5 KB |
| 100 | 110,5 KB | 67,0 KB | 21,0 KB | 6,0 KB (109) | 6,9 KB (loft) |
| 200 | 136,1 KB | 90,4 KB | 27,2 KB | 14,1 KB (247) | 7,0 KB (loft) |

En alumne fylder ca. 57 byte, og en karriere ca. 110 byte [G]. `ls.alu` stopper ved 300 × 57 ≈ 17 KB. Ved 100 sæsoner har alumnerne median 132 seniorkampe, maks. 239 og 16 seniormål i median [G].

**Skønnet for forslagene [A]:**

| Sektion | Indhold | Pr. post | Loft | 50 / 100 / 200 sæsoner |
|---|---|---|---|---|
| N1 afskedsregister (i `rec` rev 1) | se §7 | ≈ 45 B | 150 poster + 4 permanente tællere | ≈ 2,7 / 5,4 / 6,8 KB |
| N1 debut for nuværende seniorer | `[id, sæson, runde]` | ≈ 16 B | ≤ 25 | ≤ 0,4 KB (konstant) |
| N2 pokalhistorik (i `cup` rev 1) | pr. sæson 6 tal | ≈ 22 B | ring 120 + tællere | ≈ 1,1 / 2,2 / 2,7 KB |
| N2 pokaltal pr. senior | `[id, kampe, mål]` | ≈ 12 B | ≤ 25 nuværende (afgåede ligger i N1) | ≤ 0,3 KB |

Alt er inden for plan 04's budgetter (`rec` ≤ 15 KB, `cup` ≤ 10 KB) og bundet af lofter, ikke af spilletid.

---

## 6. Farvel- og legendeøjeblikket med eksisterende data (M1, ingen save-ændring)

**Princip:** Øjeblikket bygges i spillerens **sidste sæson**, mens han stadig er i `g.players`. Alt nedenfor kan afledes deterministisk.

| Trin | Udløser [G] | Hvad vises [R] | Data |
|---|---|---|---|
| 1. Annoncering | Ved seniorsæsonslut sættes `retiring = true` (`engine.ts:389-391`) | Chip **FAREWELL SEASON** i Squad og Legendernes mur. Siden sidst C (plan 01 §2.2) | `retiring`, `age` |
| 2. Sidste sæson | Hver kampdag | Spillerkortet: "Last season · 212 senior apps · 41 goals · Homegrown since Y12" | `careerOf` (`views.ts:1123`), `isHomegrown` |
| 3. Sidste kamp | Runde 12 af 12 (`matchesPerSeason`, `config.ts:53`) | Banner: "Last match for {navn}" | `retiring` + `g.league.round` |
| 4. Afsked | Sæsonafslutningen (plan/alder/02 §10.1, "Farewell"-kortet) | Mørkt kort. Se nedenfor | Beregnes, **før** spilleren fjernes |
| 5. Eftertid | Næste kampdag: spilleren bliver alumne | Legendernes mur og Klubbog: totaler. Teksten "Former player", ikke "retired" (plan 01 AC3) | `ls.alu` |

**Farvelkortets indhold (alt afledt) [G for kilde, R for tekst]:**
- Forløb: "Children → Youth → Talent → Academy → Senior" og **HOMEGROWN**.
- "Y12–Y41 at the club" og "{age − 18} senior seasons (Season 27–44)".
- Kampe og mål i alt og som senior.
- "Won {n} titles and {m} promotions with Senior". Kilde: `g.league.history` fra oprykningssæsonen (ring 120).
- "Top Scorer of the Season ×{n}". Kilde: `ls.tsc` med spillerens id (ring 200, mærkes "recent", hvis ringen er rullet).
- Legendeplacering: "#3 on the Legends Wall" (plan 01 §4.2).

**Legendekategorier (forslag til kriterier; kalibreres) [R/A]:**

| Mærke | Kriterium (alle data findes) | Målt hyppighed ved 100 sæsoner [G] |
|---|---|---|
| **One-club legend** | homegrown og fuldt forløb (path mask 31) og pension annonceret og ≥ 180 seniorkampe | 18 af 109 alumner |
| **Club servant** | homegrown og ≥ 120 seniorkampe | 71 af 109 |
| **Wall of Legends top 10** | plan 01 §4.2-score | 10 |

Da alle i RC er homegrown, og seniorer spiller til de er 33–37 år, er en lang karriere normal for de 11 bedste. Kriteriet skal derfor ligge på **seniorkampe** (kun top 11 får kampe; 24 af 109 alumner har 0) og ikke på antal sæsoner.

**Begrænsning [G]:** Når kortet er lukket, og spilleren er alumne, er alder, seniorsæsoner og titler pr. spiller væk. Klubbogen kan derfor ikke senere sige "retired at 36 with 3 titles". Det er netop det, N1 løser.

---

## 7. NYE funktioner – kræver ejergodkendelse (ikke en del af M1)

| ID | Forslag | Hvorfor | Save | Kode | Hører til |
|---|---|---|---|---|---|
| **N1** | **Afskedsregister** i `rec` rev 1: `[id, årsag (pension/salg/løsladt/forlod/ukendt), seniorsæson ved afgang, alder, debut sæson+runde, seniortitler, senioroprykninger, topscorerpriser]`. Kun for spillere med ≥ 1 seniorkamp eller en pris. Loft 150, laveste legendescore udskiftes, optagne legender aldrig. Permanente tællere pr. årsag. Vandmærke til tur-retur | Gør farvellet varigt i Klubbog og Legendernes mur. Lukker plan 01 §1.3 pkt. 4–5 | Ny, ≤ 7 KB | Årsagen sættes i 4 overgange (`engine.ts:385`, `:575-582`, `:912-918`). Debut i `creditMatch` | `rec` rev 1 (plan 04 L1) – allerede krævet "med felter til legender fra start" |
| **N2** | **Pokalhistorik** i `cup` rev 1: sæsonresultater, titler, finaler, største sensation, pokalkampe og -mål pr. senior | Pokaltitler i Klubbog, i farvelkortet og som "Cup hero" | Ny, ≤ 3 KB | Pokalmotoren (planlagt) | `cup` rev 1 |
| **N3** | **Induct som top-level-sektion** i stedet for `ls.hof`/`LS_REV 2` | `LS_REV 2` fryser ungdomsligaen i 1.2.0 (§4) | Ny, ≤ 0,5 KB | Lille | 1.3.x/efter lancering (plan 04) |
| **N4** | **Trøjenummer "retired"**: ved One-club legend kan spilleren "fredes" kosmetisk | Stærk følelse uden økonomi | Del af N3 | UI | Efter lancering |
| **N5** | **Positionsvægtet målfordeling** (FWD > MID > DEF) | Mere troværdige topscorere uden tung motor | Ingen ny sektion | `careers.ts:95-101` | 1.4 med positioner |
| **N6** | **Ret B1**: krediter seniorkampen, før pensionerede fjernes | Den sidste kamp skal tælle, særligt for en legende | Ingen | Rækkefølge i `endSeason`/hook. Golden-diff for `ls` | Fundamentsetapen |

**Bevidst fravalgt [R]:** sæsonstatistik pr. spiller (vokser med spilletid), assists og minutter (kræver kampmotor), legendebonus i styrke eller cash (beslutning 15: ingen cash).

---

## 8. Verificeret vs. antaget

**Verificeret i kode [G]:** alle fil:linje-henvisninger i §1–4; at alle spillere starter i Children; at seniorernes alder sættes til 18 ved oprykning og +1 pr. sæson; at alumner mangler afgangsårsag; at der ikke findes en pokal; rækkefølgen `endSeason` → `leagueStep`.

**Verificeret ved kørsel af RC-koden [G]** (scratch-scripts uden for repoerne, `tsx`):
- Top-level `hist`, `ls.kb`, `player.joined` og `career.deb` overlever indlæsning → `advance` → `act` → lagring.
- `ls.kb` mistes ved en reparation.
- En 14-elements-alumne slettes. En 6-elements-stint sletter karrieren.
- B1: 15 af 15.
- Størrelser og fordelinger i §5–6.

**Antaget [A]:**
- Størrelser for N1/N2.
- Hyppigheden af salg, når alderspakken kommer (autopiloten sælger aldrig, så rigtige spillere får flere afgange af andre årsager).
- Kriterietærskler (180/120 kampe), som skal kalibreres på lanceringsharnessen.
- At rekrutteringscentret kan indsætte spillere over Children (så "homegrown" får betydning).
