# 10 – Innovation: evaluering af kandidatfeatures

**Rolle:** Innovation Specialist · **Spil:** Football Club Inc. – Idle Football Tycoon (Expo, iOS-first) · **Kodeversion:** 1.1.0
**Status:** Dette er en vurdering af idéer, ikke godkendte features. Alle tal og effekter er forslag, som ejeren skal godkende.

---

## 0. Udgangspunkt: hvad spillet er i dag

Det her bygger vurderingen på (læst i `replit.md`, `VERSION_1_1_REPORT.md`, `.agents/memory/*.md`, `game/config.ts`, `game/engine.ts`, `game/offices.ts`, `game/grounds.ts`, `app/(tabs)/*.tsx`):

| Område | Nuværende tilstand | Betydning for nye features |
|---|---|---|
| Kerne-loop | Rekruttér børn → træn → forfrem gennem 5 afdelinger → seniorhold (min. 11) + stadion → liga | Udvikling af egne spillere er *hele* identiteten. Features, der omgår pipelinen, rammer kernen. |
| Liga | 20 divisioner à 7 hold, 12 kampe/sæson, 1 kamp pr. 5 aktive minutter (~1 time/sæson), kun aktiv tid, kun seniorhold | Ekstra kampe forlænger enten sæsonen eller skal ligge "oven i" eksisterende kamprytme. |
| Tempo | Manager-autopilot når Division 1 omkring sæson 25–30 (`balance.md`). | **Efter Division 1 findes der intet nyt mål** – kun milepælen "Top flight" ($50.000). Det er spillets største langsigtede hul. |
| Kampmotor | `playMatchday()` i `engine.ts`: holdstyrke (top-11 senior-levels) → Poisson-mål. Ingen individuel spillerstatistik (mål, kampe). | Rekorder/Hall of Fame om "topscorere" kræver ny (kosmetisk) attribution. |
| Determinisme | Én fælles RNG (`g.rng`, `rand()`) bruges af kamp, modstandere og karrierer. Seedede regressioner (6-seed sweep, 100 sæsoner, `office-baseline.json`). | **Ethvert nyt `rand(g)`-kald i kamp/sæson-flowet ændrer alle efterfølgende udfald** og bryder golden tests. Kosmetik bør bruge en separat afledt hash (fx `identityHash(\`${seed}:${matchId}\`)`). |
| Persistens | `Game.version = 2`, gemmes under `club-empire/save/v1`. `migrate()` udfylder manglende felter (`if (g.x === undefined) g.x = …`), `parseSave()` validerer strengt og afviser ugyldige saves ("stored save has not been overwritten"). Config-nøgler merges fra `DEFAULT_CONFIG`. | Nye tilstandsfelter = (1) default i `migrate()`, (2) validering i `parseSave()`, (3) `createGame()`, (4) check-tests. Versionsbump er normalt ikke nødvendigt. |
| Historik-lofter | `league.history` ≤ 120 sæsoner, `league.reports` ≤ 12, `events` ≤ 30. Pensionerede spillere **slettes** fra `players`. | Historikbog/Hall of Fame kræver nye, kompakte, cappede snapshots – data går ellers tabt. |
| Offline | Universelt 2-timers loft; kampe/sæsoner kun i aktiv tid. | Alle turneringer skal også kun spilles aktivt. |
| Monetisering | Cash-pakker = 12/30/70/150/340 min af median netto driftsindtægt (ekskl. kamp/sæson-engangsindtægter); reklamefri engangskøb; interstitial efter hver 2. seniorkamp; rewarded "sponsor message". | Ekstra kampe kan øge reklamefrekvensen. Nye **løbende** indtægter hæver referenceraten og dermed pakkernes værdi; **engangsindtægter** (præmier) gør ikke. |
| Visuel verden | Tilstandsbunden isometrisk klubverden; stadier skal afledes af faktisk ejerskab (1/3/6/12-trin), ingen falske faciliteter, ingen svævende level-skilte. | Nye områder kræver plads på kortet (`OFFICE_PLOTS`, `SERVICE_PLOTS`, `ACADEMY_PLOT`) og assets med licens (`ART_LICENSE.md`). |
| UI | 5 faner: Club, Squad, League, Business, More. League har allerede "Season history" (seneste 20). More har milepæle + dev-værktøjer. | Ingen ny fane bør tilføjes let; nye ting placeres i eksisterende faner/undersider. |

**Vurderingsskala**
- Værdi (V) og Principtilpasning (P): 1–5.
- Indsats: **S** ≈ ≤ 3 udviklerdage · **M** ≈ 1–2 uger · **L** ≈ 3–5 uger · **XL** > 5 uger (inkl. tests, UI og balance-sweep, ekskl. ny grafik hvor nævnt).
- Risiko: Lav / Middel / Høj.

---

## 1. Venskabs- og træningskampe

**Idé:** Seniorholdet (eller hele klubben) kan spille ekstra kampe uden for ligaen.

- **Spillerværdi (2/5):** Giver noget at kigge på, men i et idle-spil med en kamp hvert 5. minut er der allerede kamprytme. Den reelle værdi ligger i **perioden før ligaen åbner** (kan vare flere timer), hvor der ingen kampe er. Men ejeren har udtrykkeligt bestemt, at kun seniorholdet spiller kampe, og ungdomskampe er fjernet (`youthGate` står som nul-felt for kompatibilitet).
- **Principtilpasning (3/5):** "Altid noget meningsfuldt at gøre" ✔. "Let at spille" ✔ hvis én knap. Konflikter med senior-only-reglen, hvis det udvides til ungdom.
- **Økonomi:** Hvis venskabskampe giver billetindtægt, er de en gratis pengemaskine (tryk → penge) og undergraver tempoet. Bør derfor være **uden pengepræmie** (eller kun dække omkostninger) og have cooldown, fx én "opvarmningskamp" før hver sæson.
- **Teknisk:** Kan genbruge `expectedGoals`/`poisson`, men skal bruge **separat RNG** for ikke at forskyde ligaens udfald. Kun visning (`MatchReport` med `kind: 'friendly'`). Filer: `engine.ts` (ny `Action` `friendly`), `league.tsx`, `GameContext.tsx` (banner). Save: evt. `friendlyReadyAt: number` (migrate-default 0).
- **Indsats:** S–M. **Afhængigheder:** gerne "Bedre kampoplevelser" (ellers er en venskabskamp blot et tal). **Risiko:** Middel (økonomi-exploit, reklamefrekvens hvis tællende som seniorkamp).
- **Anbefaling:** Ikke selvstændigt. Indgår bedre som **"Sæsonopvarmning"** i sæsonovergangen (se egne idéer) eller som en gratis forhåndsvisning af ny modstander. Lav prioritet.

## 2. Transfermarked

**Idé:** Køb (og bedre salg) af spillere fra andre klubber.

- **Spillerværdi (4/5):** Klassisk fodboldfantasi; giver beslutninger og drama.
- **Principtilpasning (2/5):** Kolliderer med kernen ("byg en klub, der har råd til at vinde"; udvikling gennem afdelinger). Endnu vigtigere: Club Cash kan købes for rigtige penge. Et marked, hvor kontanter direkte bliver til holdstyrke, gør købte pakker til **direkte sportslig fordel** – i strid med "køb giver forspring, aldrig succes". I dag går penge → træning → styrke, hvilket er langsomt og begrænset af kapacitet; et marked kortslutter det.
- **Økonomi:** Hvis spillere købes for `level × X`, bliver det det mest effektive styrkekøb i spillet, medmindre priserne er høje. Salg i dag: `saleValue = level × 0,5` (lavt, med vilje). Risiko for arbitrage (køb billigt, træn, sælg dyrt) og for at seniorlønsystemet (5 % stigning/sæson) mister betydning.
- **Teknisk:** Ny tilstand `market: { listings: Player[], refreshedAt }` + validering af lånte/købte `Player`-objekter (ID'er skal under `nextId`, navne-unikhed via `playerIdentity.ts`), aldersmodel for købte seniorer, UI i `squad.tsx`. Påvirker `clubStrength` og 25-spiller-loftet. Save-migration: nyt felt, default tomt.
- **Indsats:** L. **Afhængigheder:** Ejerbeslutning om IAP-grænser. **Risiko:** Høj (pay-to-win-opfattelse, balance, App Store-anmeldelser).
- **Anbefaling:** **Ikke** fuldt transfermarked. Hvis ønsket: en begrænset variant – **"Udlejning/udveksling"**: sælg overskydende seniorer for mere end i dag, *eller* lej én erfaren veteran (alder 31–33, kort kontrakt, høj løn), som kun kan fylde huller op til 11 spillere. Det løser et reelt problem (pensioner rammer holdet) uden at gøre kontanter til styrke. Kræver ejerbeslutning.

## 3. Pokalturnering (national pokal)

**Idé:** Én knockout-pokal pr. sæson med hold fra flere divisioner ("giant killing").

- **Spillerværdi (5/5):** Skaber spænding midt i sæsonen, også for klubber, der ligger midt i tabellen. Giver chance for at møde/slå hold fra højere divisioner = historier og minder. Et trofæ til historikbogen.
- **Principtilpasning (5/5):** Ingen nye knapper nødvendige (spilles automatisk), "kompleksitet bagved" ✔, ingen garanti for succes ✔.
- **Økonomi:** Pokalpræmier er **engangsindtægter** → påvirker ikke cash-shop-referenceraten (godt). Skaler præmier med `moneyMult` og hold dem små (fx 25–50 % af en ligaplacering) for ikke at flytte sæson 25–30-målet. Undgå ekstra billet-/varesalg på pokalkampe, ellers dobles stadionøkonomien; alternativt kun hjemmekampe og med samme lagerforbrug (så lageret bliver en endnu vigtigere beslutning).
- **Kamprytme – det centrale designvalg:**
  - (a) **"Midtugekamp" på samme tidspunkt**: pokalrunden afvikles sammen med ligarunde 3/6/9/12 → ingen ekstra spilletid, intet tempo-tab, ingen ekstra interstitials. *Anbefales.*
  - (b) Separat kampdag → sæsonen bliver 15 kampe (75 min), Division 1 rykker ca. 25 % længere væk; flere reklamer.
- **Teknisk:** Ny modul `game/cup.ts` (ren funktion: lodtrækning, styrker, afvikling). Hook i `playMatchday()`/`endSeason()` i `engine.ts`. Modstandere fra divisioner ±3 via `divisionStrength(g, d)`. **Separat RNG-strøm** (hash af `identitySeed` + sæson + runde) så ligaresultater og golden tests ikke ændres. Ny tilstand `league.cup?: { season, round, alive, ties: CupTie[] }` og `league.trophies` (eller i historikbogen). `migrate()`: default `undefined` → ny pokal starter ved næste sæson. `parseSave()`: validering. UI: kort i `league.tsx`, banner-type `'cup'` i `GameContext.tsx` (Banner kind-union). `sim.ts`: med i sweep.
- **Indsats:** M. **Afhængigheder:** ingen hårde; forstærkes af kampoplevelser og historikbog. **Risiko:** Lav–middel (RNG-isolation og reklamepacing skal håndteres).
- **Anbefaling:** **Høj prioritet (1.3).**

## 4. Internationale turneringer

**Idé:** En kontinental turnering for Division 1-klubber (fx top-3), med gruppespil eller knockout mod fiktive internationale klubber.

- **Spillerværdi (4/5):** Det er det naturlige "hvad nu?" efter topdivisionen. Gør Division 1 til en startlinje i stedet for en slutstreg.
- **Principtilpasning (4/5):** Passer til "byg en klub, der har råd til at vinde"; skal kunne tabes. Kun relevant for de få, der når Division 1 (~25–30 timer) → lav bredde, høj dybde.
- **Økonomi:** Sent i spillet er indtjeningen ~$3.000/min; præmier bør være prestige + moderat cash. Fiktive klubnavne/byer – ingen rigtige klubber eller turneringsmærker (varemærkerisiko).
- **Teknisk:** Genbruger pokalmodulet (`cup.ts` → generisk `tournament.ts`). Ny navnegenerator for internationale klubber (genbrug `playerNames.ts`-nationaliteter for flag). Tilstand: `continental?: {...}`. Separat RNG.
- **Indsats:** L (M hvis pokalmotoren findes). **Afhængigheder:** Pokalturnering, langsigtede mål. **Risiko:** Middel (sent-spil-balance, få testere når dertil – kræver dev-værktøj til at hoppe til Div 1).
- **Anbefaling:** 1.4, efter pokalen.

## 5. Klubhistorikbog

**Idé:** En "bog"/tidslinje over klubbens sæsoner: placering, op-/nedrykning, trofæer, rekorder, nøglespillere, stadionkapacitet og fans pr. sæson.

- **Spillerværdi (4/5):** Idle-spil lever af følelsen af fremskridt. Den nuværende "Season history" viser 20 linjer tekst; en bog med milepæle, kapitler ("De første år i Division 20", "Opturen") og klubfarver giver ejerskabsfølelse og grund til at vende tilbage.
- **Principtilpasning (5/5):** Ren præsentation, ingen økonomi. "Enkelt foran" ✔.
- **Økonomi:** Ingen.
- **Teknisk:** `SeasonRecord` i `engine.ts` udvides med valgfrie felter (`fans`, `capacity`, `strength`, `topPlayerId/name`, `cupResult?`) – sættes i `endSeason()`. Ældre poster mangler felterne → UI viser "—". `history` er allerede cappet til 120; foreslå at gemme **kapitel-sammendrag** for ældre sæsoner frem for at hæve loftet (save-størrelse). Validering: valgfri felter skal være endelige tal. UI: ny skærm `app/history.tsx` (stack) åbnet fra `league.tsx`. Ingen RNG.
- **Indsats:** S (data) + S–M (pæn UI). **Afhængigheder:** Ingen. Bliver rigere med pokaler/HoF/rekorder. **Risiko:** Lav.
- **Anbefaling:** **1.2 – fundament** for de næste features.

## 6. Hall of Fame

**Idé:** Pensionerede seniorer med lang karriere eller højt niveau optages i klubbens Hall of Fame.

- **Spillerværdi (4/5):** Spillerne har allerede stabile navne, nationalitet og ID (ejer-krav). I dag forsvinder de lydløst ved pension (`seasonCareers()` filtrerer dem ud). En Hall of Fame gør pension til et øjeblik i stedet for et tab.
- **Principtilpasning (5/5):** Fejrer egen udvikling (kernen). Ingen magt.
- **Økonomi:** Ingen (medmindre koblet til "Legender som mentorer", se egne idéer).
- **Teknisk:** I `seasonCareers()`: før filtrering, snapshot `{ id, name, nationality, joinedSeason?, seniorSeasons, peakLevel, retiredSeason, homegrown: true }` til `g.hallOfFame` (cap fx 50; kriterium fx ≥ 5 seniorsæsoner eller top-3 level). Kræver at `joinedSeason` / `peakLevel` registreres fremover – for eksisterende spillere udledes `seniorSeasons` af `age - seniorStartAge` (allerede gjort i eventteksten). Migration: `hallOfFame = []`. Validering: ID-format og navne via eksisterende `validNationality`. UI i historikbogen. Navne-unikhed: HoF-navne må ikke blokere generatoren (de er ikke "aktive spillere").
- **Indsats:** S. **Afhængigheder:** Historikbog (UI-hjem). **Risiko:** Lav.
- **Anbefaling:** **1.2.**

## 7. Rekorder og milepæle

**Idé:** Klubrekorder (største sejr, højeste tilskuertal, flest point i en sæson, længste ubesejrede stime, højeste spillerniveau, flest fans) og flere milepæle.

- **Spillerværdi (4/5):** Mange små, opnåelige mål ("altid noget meningsfuldt") og naturlig "share-moment".
- **Principtilpasning (5/5):** Ingen kompleksitet foran.
- **Økonomi – vigtigt:** De 11 nuværende milepæle giver **faste dollarbeløb** ($5 → $50.000). Nye cash-milepæle skal enten skaleres med `moneyMult` eller hellere give **ikke-monetære belønninger** (trofæ i bog, badge, kosmetisk klubhus-pokalskab). Ellers bliver milepæle enten ligegyldige sent eller for stærke tidligt. Eksisterende belønninger bør ikke ændres (gemte `claimed`).
- **Teknisk:** Ny `g.records` (objekt med tal + sæson/runde) opdateres i `playMatchday()` og `endSeason()` – ingen RNG. Nye milepæle i `MILESTONES` (id-strenge er stabile; gamle `claimed` virker). `sim.ts` claimer milepæle automatisk → **balance-sweep skal re-køres**, hvis der kommer cash-belønninger. Migration: `records` beregnes delvist ud fra eksisterende `history`/`reports` ved første load (bedste placering, fans), resten starter fra nu. UI: `more.tsx` (milepæle) + historikbog.
- **Indsats:** S. **Afhængigheder:** Ingen. **Risiko:** Lav (middel hvis cash-belønninger).
- **Anbefaling:** **1.2.**

## 8. Nye stadionfaciliteter

**Idé:** Fx storskærm, undervarme på banen, museum, familiezone, presseloge, fysioterapi/medicinsk center.

- **Spillerværdi (3/5):** Flere ting at købe og se, men stadionet har allerede 11 nøgler + 11 kontorer. Hver ny facilitet gør Business-skærmen tungere.
- **Principtilpasning (4/5):** Godt hvis faciliteten skaber en **ny beslutning** (ikke bare +x % indtægt). Eksempler med reel afvejning:
  - *Medicinsk center:* reducerer pensionsrisiko for 33–34-årige en smule (ikke for 37–38) → forlænger karrierer, men lønnen stiger fortsat 5 %/sæson. Interessant afvejning.
  - *Klubmuseum:* kobler til historikbog/HoF – lille fan-gevinst pr. trofæ.
  - *Storskærm:* rent visuel kampoplevelse (allerede delvist i stadionets udviklingstrin).
- **Økonomi:** Hver løbende indtægtsbonus hæver `economy().net` → hæver cash-shop-referenceraten → dyrere værdi pr. pakke. Hold nye effekter som *engangs-/kampdagseffekter* eller ikke-økonomiske.
- **Teknisk:** `STADIUM_KEYS` er en konstant-tuple brugt i validering (`STADIUM_KEYS.every(k => natural(g.stadium[k]))`) → **gamle saves vil fejle validering**, medmindre `migrate()` udfylder nye nøgler med 0 (`g.stadium = { ...emptyStadium, ...g.stadium }`). `config.prices` merges allerede. Visuelt: nye `SERVICE_PLOTS` i `grounds.ts`, kollisionstest (`office-map.check.ts`/`grounds.check.ts`), nye sprites + licens. `sim.ts` autopilot skal lære at købe dem.
- **Indsats:** M pr. facilitet med mekanik + M–L grafik. **Afhængigheder:** Historikbog (museum), kampoplevelse (storskærm). **Risiko:** Middel (UI-tæthed, balance, kortplads).
- **Anbefaling:** Højst 1–2 faciliteter, som hver tilfører en beslutning (Medicinsk center først). 1.3–1.4.

## 9. Flere levende klubområder

**Idé:** Fanzone/supporterbar, byen omkring klubben der vokser med division, busser/tog på kampdage, spillere der går mellem klubhus og baner, akademi-kollegium.

- **Spillerværdi (4/5):** Ejeren prioriterer udtrykkeligt den levende, farverige klubverden over dashboards. Synlig fremgang er motivation i idle-genren.
- **Principtilpasning (4/5):** Skal følge regel "nye bygningsstadier afledes af eksisterende spiltilstand, aldrig af nye save-felter eller dekorationer uden køb". Fx bykvarter afledt af `league.best` og `fans`; trafik afledt af `matchdayForecast().attendance`.
- **Økonomi:** Ingen, hvis rent visuelt.
- **Teknisk:** `grounds.ts` (nye plots/`worldBounds`), `GroundsArt.tsx`, `GroundsMotion.tsx`, `IsometricSprite.tsx`. Ingen save-ændring. Største risiko er **ydeevne på fysisk iPhone**, som endnu ikke er verificeret for 1.1-grafikken (rapporten siger eksplicit "physical-device performance still needs checking").
- **Indsats:** L (inkl. grafik). **Afhængigheder:** iPhone-performance-baseline fra 1.1. **Risiko:** Middel (performance, batteri, assetstørrelse).
- **Anbefaling:** Små, billige "liv"-detaljer i 1.2 (kampdagstrafik, fejring ved oprykning); større bydel i 1.4 som belønning for langsigtede mål.

## 10. Bedre kampoplevelser

**Idé:** I dag: nedtælling, banner (4,8–7 s) og en rapport. Forslag: kort "live-ticker" i det sidste minut før/efter fløjt, nøglemomenter (målminutter, målscorer fra egen trup, tilskuere, vejr), hjemmebane-jubel i klubverdenen, sæsonfinale-stemning ved oprykningskamp.

- **Spillerværdi (5/5):** Kampene er *det* centrale tilbagevendende øjeblik (hvert 5. minut). At gøre dem mere følelsesladede har størst værdi pr. indsats af alt på listen.
- **Principtilpasning (5/5):** Ingen nye beslutninger påkrævet; man kan se eller ignorere.
- **Økonomi:** Ingen.
- **Teknisk:** Resultatet (gf/ga) er allerede afgjort. Nøglemomenter **genereres kosmetisk bagefter** fra en afledt hash (`identityHash(\`${g.identitySeed}:${report.id}\`)`) → ingen påvirkning af `g.rng`, ingen golden-test-ændring. Målscorere vælges vægtet efter senior-level → giver data til "topscorer"-rekorder og HoF. `MatchReport` udvides med valgfri `moments?: {minute, kind, playerId}[]` (reports er cappet til 12 → lille save-påvirkning). UI: `GameContext.tsx` (banner), ny `components/MatchTicker.tsx`, `league.tsx`, evt. `GroundsMotion.tsx` (jubel). Interstitial-pacing (`InterstitialPacer.tsx`) må ikke afbryde tickeren.
- **Indsats:** M. **Afhængigheder:** Ingen. **Risiko:** Lav.
- **Anbefaling:** **1.2 – højeste værdi pr. indsats.**

## 11. Langsigtede mål efter topdivisionen

**Idé:** Division 1 er i dag slutpunktet. Forslag: en "Legacy"-stige – mesterskaber (1, 3, 5, 10), dynasti (3 titler i træk), "Hjemmeavlet mester" (vinde Div 1 med kun egne akademispillere – i praksis altid sandt i dag, men vigtigt hvis transfers kommer), 50.000 tilskuere, 100 % fyldt stadion en hel sæson, kontinental titel.

- **Spillerværdi (5/5):** Fastholdelse af de mest engagerede spillere (dem der har brugt 25–30 timer). Ingen anden feature lukker et lige så stort hul.
- **Principtilpasning (4/5):** "Byg en klub, der har råd til at vinde ligaen" → næste skridt er at blive ved med at vinde. Modstanderløft (`opponentMatch` 0,6, `opponentGrowthCap`) sikrer at det ikke bliver trivielt. Undgå "prestige-reset" (sletning af klubben) – strider mod ejerens stærke beskyttelse af saves og fremskridt.
- **Økonomi:** Belønninger bør være prestige/kosmetiske (trofæskab, stadionbue-variant, klubhus-stjerner over logoet) – sent-spillets kontanter er allerede rigelige.
- **Teknisk:** Udvidelse af `MILESTONES` + `records` (se 7); mesterskabstælling kan udledes af `history` (`division === 1 && position === 1`) – **men `history` er cappet til 120 sæsoner**, så tælleren bør gemmes separat (`g.records.titles`). Visuelt: stjerner på crest (`ClubBrand.tsx`) afledt af titler – passer til "afledt af reel tilstand".
- **Indsats:** M (S for milepælene, M med visuelle belønninger). **Afhængigheder:** Rekorder (7), senere kontinental turnering (4). **Risiko:** Lav.
- **Anbefaling:** 1.2 (milepæle/trofæer) → 1.4 (kontinental).

---

## 12. Egne originale idéer (5)

### A. Bestyrelsens sæsonmål ("Board Brief")
Ved hver sæsonstart præsenterer bestyrelsen **3 mål – spilleren vælger ét** (eller lader autovalg ske). Eksempler genereres ud fra klubbens faktiske tilstand: "Slut i top 3", "Gennemsnitlig tilskuerandel ≥ 90 %", "Forfrem 4 Akademi-spillere til senior", "Ingen udsolgte varer i 6 kampe", "Afslut sæsonen med positiv netto". Opfyldt mål = lille, `moneyMult`-skaleret engangsbonus + optegnelse i historikbogen.
- **Værdi 5 · Fit 5:** Giver *altid noget meningsfuldt at gøre*, styrer nye spillere mod det næste naturlige skridt (afløser lidt af `FirstSteps`), og skaber varierende fokus uden nye systemer. Svært at optimere (valg mellem tre afvejninger).
- **Økonomi:** Engangsbelønning (påvirker ikke cash-shop-referencen). Skal holdes lav (fx 10–20 % af sæsonpræmie).
- **Teknisk:** Ny `game/board.ts` (generering + evaluering som rene funktioner), `g.board?: { season, options, chosen, progress }`. Hooks i `endSeason()` og `playMatchday()`. Generering via afledt hash (ikke `g.rng`). UI-kort i `index.tsx`/`league.tsx`. Migration: `undefined` → genereres ved næste sæsonstart.
- **Indsats:** M. **Risiko:** Lav–middel (balance af mål for små klubber; skal virke før ligaen åbner → mål om afdelinger/rekruttering).

### B. Kampdagsprofil (en lille beslutning hvert 5. minut)
Før hver seniorkamp kan spilleren (valgfrit) vælge kampdagsprofil: **Familiedag** (lavere billetpris, flere tilskuere, større fan-tilvækst), **Standard** (default) eller **Premium** (højere pris, færre tilskuere, højere VIP/merch-indtjening, lidt lavere tilfredshed). Valget huskes, så idle-spillere aldrig skal røre det.
- **Værdi 3 · Fit 4:** Let foran (3 knapper), svært at optimere bagved (samspil med fan-loft, kapacitet, lager, tilfredshed, Ticket/Commercial-kontorer). Giver aktive spillere en mikrobeslutning uden at straffe idle-spillere.
- **Økonomi:** Skal være omtrent indtægtsneutral over tid (byt penge ↔ fans). Kræver sweep for at sikre at én profil ikke dominerer.
- **Teknisk:** `g.matchdayProfile: 'family'|'standard'|'premium'` (default `'standard'`), faktorer i `config.ts`, anvendes i `matchdayForecast()` og `ticketRevenue()`. Ingen RNG. UI: `Stadium.tsx`/`index.tsx`.
- **Indsats:** S. **Risiko:** Middel (balance, kan blive "altid Premium" hvis forkert tunet).

### C. Rivalklub og derbyer
Ved første sæson i ligaen udpeges én **fast rival** (fiktiv by i nærheden, egne farver). Rivalen bevæger sig selvstændigt op/ned ad divisionerne efter en simpel model og mødes kun, når I er i samme division (eller i pokalen). Derbyer giver ekstra tilskuerinteresse (efterspørgsel, ikke kapacitet), fan-svingninger i begge retninger og en særlig post i historikbogen ("Derbyregnskab 7–3–5").
- **Værdi 4 · Fit 5:** Skaber en fortælling og et "ansigt" i en liga med tilfældigt genererede modstandere, der i dag skiftes hver sæson. Ingen ekstra knapper.
- **Økonomi:** Lille, kun kampdagsbaseret (ekstra efterspørgsel kræver stadionkapacitet og lager → belønner investeringer).
- **Teknisk:** `g.rival?: { name, color, division, strengthFactor, record }`. `makeOpponents()` skal kunne indsætte rivalen, når divisionen matcher – **pas på**: det ændrer RNG-forbrug i `makeOpponents` → isoleres ved at erstatte én genereret modstander *efter* den normale generering. Rivalens division opdateres i `endSeason()` via afledt hash.
- **Indsats:** M. **Risiko:** Lav–middel.

### D. Lokalsamfundsprojekter (sent-spils pengesluger med mening)
Sent i spillet tjener klubben tusindvis af dollars pr. minut, og der er få meningsfulde ting at bruge dem på. Lokalsamfundsprojekter er **store, engangs**-projekter i byen (gratis skolefodbold, ny kunstgræsbane i forstaden, klubbus, fanklub-hus, ungdomsklub i nabobyen). Hvert projekt giver en **permanent, lille og cappet** effekt (fx +3 % på divisionens fan-loft, +5 % rekrutteringsfrekvens, +1 % tilfredshed) og en synlig bygning i byen bag klubben (kobler til idé 9).
- **Værdi 3 · Fit 4:** "Altid noget meningsfuldt", og det fortæller historien om en klub, der vokser ud i samfundet. Køb giver ikke direkte sportslig styrke.
- **Økonomi:** Pengesluger → sænker inflationen i sent spil. Effekter skal være cappede; fan-loft-effekten skal respektere `balance.md`-reglen (kun ny positiv vækst cappes).
- **Teknisk:** Mønster som `offices.ts` (ejerskabsmap, pris, grund, effekt): ny `game/community.ts`, `g.community: Partial<Record<Key, boolean>>`, priser skaleret med `moneyMult` ved købstidspunkt. Kortplads i `grounds.ts` (bydel uden for klubbens område).
- **Indsats:** M (+ grafik). **Risiko:** Middel (balance, kortplads).

### E. Klublegender som mentorer
En Hall of Fame-spiller kan (frivilligt) "vende hjem" som **mentor for én afdeling**. Mentoren erstatter ikke trænere, men giver en lille rabat på træningsomkostning (`upgradeCost`) i den afdeling, fx 5 %, og vises på banen som træner med navn. Kun én mentor pr. afdeling; mentorer har en løn.
- **Værdi 3 · Fit 3:** Giver Hall of Fame en spilmæssig funktion og forbinder generationer ("vores gamle anfører træner nu U15"). Men tilføjer endnu en bonusmultiplikator i en allerede tæt økonomi.
- **Økonomi:** Træningsrabat stacker med intet i dag (kontorer rabatterer ikke træning, bevidst). Kræver ejerbeslutning, fordi det bryder et tydeligt designvalg i kontorerne.
- **Teknisk:** `g.mentors: Partial<Record<department, hofId>>`, faktor i `upgradeCost()`, visning i `GroundsMotion.tsx`. Afhænger af HoF.
- **Indsats:** M. **Risiko:** Middel.

---

## 13. Samlet risikobillede og tværgående tekniske anbefalinger

1. **RNG-isolation er en forudsætning** for næsten alle features (pokal, rival, kampmomenter, bestyrelsesmål). Indfør i 1.1/1.2 en lille helper, fx `derivedRandom(seed: string)` baseret på eksisterende `identityHash`, og en test der beviser, at kosmetiske kald ikke ændrer `g.rng`-sekvensen eller `office-baseline.json`.
2. **Save-mønster:** Hold `version: 2`. For hvert nyt felt: default i `createGame()` + `migrate()`, streng men tolerant validering i `parseSave()` (valgfrie felter må mangle; forkerte typer afvises uden overskrivning), og en `offline.check.ts`-lignende test der loader gamle synthetic saves. Nye `STADIUM_KEYS`/`GOODS` kræver eksplicit udfyldning, ellers fejler gamle saves.
3. **Kapacitetslofter:** Ny historik skal cappes (save-størrelse i AsyncStorage, JSON-clone ved hvert `advance()` – `clone()` er `JSON.parse(JSON.stringify(g))`, så store saves koster CPU hvert tick).
4. **Reklamepacing:** Beslut før pokal/venskabskampe, om de tæller som "seniorkamp" i interstitial-reglen (anbefaling: nej).
5. **Cash-shop-reference:** Nye *løbende* indtægter ændrer pakkernes værdi; foretræk engangs- eller ikke-monetære belønninger.
6. **Balance-sweep:** Enhver feature med økonomi skal re-køre 6-seed/100-sæsoners sweepet og office-baseline; målet "Division 1 omkring sæson 25–30" er ejerens.
7. **Ingen rigtige klubber, turneringsnavne eller logoer** – alt fiktivt og originalt (som nu).
