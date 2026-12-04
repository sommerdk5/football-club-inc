# Plan alder 02 – Holdoversigt, hurtigt salg, oprykning, positioner og sæsonafslutning

Rolle: lead UX/UI-designer · Gren `claude/next-gen-design` · 2026-12-04
Grundlag: ejerens brief `plan/alder/00-EJER-BRIEF.md` (§5, §6, §7 + Tillæg "Fire faste spillerpositioner" og Tillæg 2 "Rekrutteringscentret påvirker kvalitet"), `04-ux-ui.md` (IA, dok, tommelzoner, F7 tilgængelighed), `05-visual-design.md`, `plan/01-historie-funktioner.md` og dens prototyper. Den nuværende kode er kun læst, i `/home/user/fci-rc120/artifacts/club-empire` (RC 1.2.0).

**Status:** Kun design. Ingen app-kode, saves eller builds er ændret, og der er ikke lavet commits.
**Mærkning:** **[G]** = Gennemført (kodelæst med fil:linje, eller renderet og kontrolleret) · **[A]** = Antagelse · **[R]** = Anbefaling.
**Pladsholdere:** Alle tal for alder, salgsværdi, løn, styrke, priser og startniveauer er **pladsholdere**. Den endelige alders-/økonomimodel ejes af `plan/alder/01-aldersmodel-og-oekonomi.md`, som en parallel agent skriver (den fandtes ikke, da dette blev skrevet). Jeg bruger ejerens aldersbånd: Children 5–8, Youth 9–12, Talent 13–15, Academy 16–18 og Senior 19–40. Seniorloftet er 25.

---

## 0. Resumé

- **Holdoversigten bliver arbejdsfladen.** Hver række viser position, navn, alder, niveau, løn, salgsværdi og status-chips plus en **Sell-knap direkte i rækken**. Profilen er aldrig nødvendig for almindelig administration.
- **Hurtigt salg tager præcis 2 tryk:** *Sell* i rækken → *Confirm sale* i et bottom sheet. Sheetet viser fast pris og fire konsekvenser (cash, trup X/25, løn/min, holdstyrke) plus positionseffekten. Efter salget opdateres alle tal med det samme, og en 5-sekunders **Undo**-toast vises.
- **Massesalg:** *Select* → hurtigvalg-chips ("Last season", "33+") eller tryk på rækker → sticky footer med samlet værdi og konsekvenser → én bekræftelse.
- **Oprykning:** Hver klar spiller har sin egen *Promote*-knap (1 tryk). Ved flaskehalsen ("3 klar, 2 pladser") vises **et valg** med konsekvenser i stedet for en fejl: sælg en senior, sælg en talent, brug overgangsgruppen, eller ryk kun de 2 bedste op.
- **Positioner (GK/DEF/MID/FWD):** chip på hver række og en 4-felts strip med *antal · styrke*, hvor den svageste position er fremhævet. Én diskret anbefaling har en 1-tryks-handling ("Train GKs first"). Positionsfilter og -sortering. Advarslen ved ubalance er rolig og blokerer aldrig.
- **Rekruttering:** Sign-sheetet tilbyder tilfældig eller målrettet position (pladsholder +50 %) og viser et **almindeligt niveauinterval** uden odds. Auto-rekruttering er behovsstyret og har en tydelig on/off. Rekrutteringscentrets opgraderingskort viser "Lv 1–2 → Lv 1–3 · 40 s → 34 s".
- **Sæsonafslutning er ÉN skærm** og føles som en fejring: årgangen, der rykker op, afsked med veteranen, én beslutning, plads næste sæson og pengene. "Resolve all suggested" åbner en preview, og **intet sælges uden eksplicit Apply**.
- **Spillerhistorik:** valgfri profil med rejsen fra alder 5 til senior og links til Klubbog og Legendernes mur.

### Prototyper (renderet med Playwright, 390×844 @2x) [G]
Mappe: `plan/prototypes/alder/` (HTML + PNG). Generatoren hedder `generer-prototyper.js` og genbruger CSS, header, crest, farver og tab bar fra `plan/prototypes/02-klubbog-kapitel.html`.

| Fil | Viser |
|---|---|
| `01-trup-senior.png` (+ `-lang.png` fuld længde) | Senior-oversigt: kapacitet 23/25 med pips, "3 ready in Academy · 1 without slot", positions-strip, GK-anbefaling, filter/sortering, rækker med Sell |
| `01b-sortering.png` | Sorteringsmenu (Status, Level, Age, Sale value, Wage, Position) og GK-filter med afløsere |
| `02-hurtigsalg-bekraeft.png` | Tryk 2 af 2: bekræftelses-sheet med pris og konsekvenser |
| `03-efter-salg.png` | Opdateret tilstand: 22/25, styrke ▼, løn ▼, ny XI-spiller fremhævet, Undo-toast |
| `04-massesalg.png` | Massesalg: hurtigvalg, valgte øverst, sticky footer, "No goalkeeper left"-advarsel |
| `05-akademi-oprykning.png` | Academy: inline Promote, aldersgrænse, konflikt-footer "3 ready · 2 free slots" |
| `06-plads-beslutning.png` | Beslutnings-sheet: hvordan der skabes plads til nr. 3 |
| `07-overgangsgruppe.png` | Overgangsgruppe 1/3: nedtælling, ingen kampe, udløbsregel |
| `08-saesonafslutning.png` (+ `-lang.png`) | Sæsonafslutning på én skærm |
| `09-loes-alle-preview.png` | "Resolve all suggested" som preview med afkrydsning |
| `10-spillerhistorik.png` | Spillerhistorik 5 → 27 med Klubbog/Legends-links |
| `11-tilgaengelighed-ax.png` | Dynamic Type AX3-række + VoiceOver-tekster |
| `12-rekruttering.png` | Sign-sheet: tilfældig/målrettet position, niveauinterval, auto-rekruttering efter behov |
| `13-ungdom-positioner.png` | Youth: positioner som blød "leaning" og 1-tryks træningsprioritet |
| `14-rekrutteringscenter.png` | Rekrutteringscentrets opgraderingskort + nye ankomster "NEW · LV 2" |

![Senior](../prototypes/alder/01-trup-senior.png) ![Sell](../prototypes/alder/02-hurtigsalg-bekraeft.png) ![Efter](../prototypes/alder/03-efter-salg.png)

---

## 1. Sådan virker det i dag (RC 1.2.0) [G]

| # | Nuværende adfærd | Kode | Konsekvens for UX |
|---|---|---|---|
| N1 | Rækken (`PlayerRow`) har ingen handlinger. Den kan kun åbne et kort, og den viser kun "READY" som tekst. | `app/(tabs)/squad.tsx:44-72`, `:69` | Al administration kræver først at åbne spilleren |
| N2 | Sell/Release ligger kun i spillerkortet. Der vises en native `Alert` med pris, men uden konsekvenser. | `squad.tsx:155-165`, `components/confirm.ts:8-17` | 3 tryk + scroll. Man ser ikke trup, løn eller styrke før salget |
| N3 | I Department view renderes spillerkortet **over** listen og ikke ved rækken. | `squad.tsx:201` vs. listen `:231-235` (Team view gør det rigtigt: `:139-141`) | Trykker man på spiller nr. 20, åbner kortet uden for skærmen. Man skal scrolle op |
| N4 | Sortering sker kun efter niveau (ustabil ved lige niveau). Der er ingen filtre. | `squad.tsx:94` | Ingen sortering efter alder, værdi, løn eller status |
| N5 | Over Senior-listen ligger "Upgrade amount"-kort, Seg, afdelingskort og flere `Muted`-linjer. | `squad.tsx:197-229` | Ved 25 seniorer starter listen under folden |
| N6 | Salgsværdi = `level × 0.5` og kun for Senior. Juniorer er 0 ("Release"). | `game/engine.ts:442`, `game/config.ts:37` | Ingen aldersafhængig værdi. Talenter kan ikke sælges for penge |
| N7 | Seniorloftet 25 er hårdkodet to steder. | `engine.ts:304`, `:446` | Ingen overgangsgruppe |
| N8 | `promote` går listen igennem i `g.players`-rækkefølge og **springer stille over**, når Senior er fuld (`teamWithSpace` = −1). Den fejler kun, hvis 0 bliver rykket op. | `engine.ts:898-911` (`:905`, `:909`) | "Promote eligible (3)" ved 2 pladser rykker de 2 *ældste id'er* op, ikke de bedste, og siger kun "Promoted 2 players." |
| N9 | Oprykning sker på niveau (`atCap`), og alder findes kun for seniorer. | `engine.ts:21-22`, `:443-444`, `config.ts:11` (`promotion: [3,6,10,15]`) | Aldersbånd findes ikke i dag |
| N10 | Sæsonafslutning: annoncerede seniorer går på pension, og resten bliver et år ældre. Det kommer som enkelte `addEvent`-advarsler. | `engine.ts:383-394` (kaldt fra `:619`) | Ingen samlet oversigt. Kun hændelser i feedet |
| N11 | Veteran-note fra `retirementFromAge − 1` og "Retires after this season" som tekstlinje. | `squad.tsx:66-67`, `:131`, `:224-225` | Statusinfo findes, men ikke som scanbare chips |
| N12 | Hurtig-chip "Promote N" dispatcher alle klare uden valg. | `engine.ts:749-750` | Samme stille-overspring som N8 |
| N13 | Rekruttering: altid Children, niveau 1. Auto-rekruttering har kun interval (`recruitSeconds / facilities.recruitment`) og pause-toggle. | `engine.ts:455-459`, `:485`, `:811-815`, `app/(tabs)/index.tsx:127-131` | Ingen position, intet niveauinterval, ingen behovsstyring |
| N14 | testIDs i dag: `player-${id}`, `upgrade-player`, `promote-player`, `sell-player`, `promote-all`, `upgrade-dept`, `squad-view-*`, `recruit`. | `squad.tsx:47`, `:151-156`, `:206`, `index.tsx:127` | Bevares, hvor det er muligt (se §17) |

---

## 2. Designprincipper for alder og trup [R]

1. **Rækken er handlingen.** Det, man gør flere gange pr. session (sælge, rykke op, træne), sker i rækken. Profilen er til historie, ikke til administration.
2. **Konsekvens før bekræftelse, aldrig bagefter.** Hver ændring viser *før → efter* for højst 4 tal: cash, trup X/25, løn/min og styrke. Positionen vises som en ekstra linje, når den ændres.
3. **Flaskehals = valg, ikke fejl.** "Ingen plads" er et beslutningskort med 3–4 muligheder og deres konsekvenser, aldrig en grå knap eller stille overspring (N8).
4. **Rolige advarsler.** Ubalance (fx ingen målmand) vises som en gul note med det samme. Den blokerer aldrig og er aldrig en popup.
5. **Fejr bevægelse.** Oprykning og afsked er øjeblikke (konfetti, avatars, Legends Wall), ikke administrative linjer.
6. **Maks. 3 tal pr. række.** Alder, løn og værdi (niveau står i cirklen). Alt andet er chips eller ligger i profilen. Det er værnet mod Football Manager-tyngde (§16).

---

## 3. Senior-oversigten (`01`, `01b`)

### 3.1 Struktur fra top til bund [R]
1. **Afdelings-Seg med tal og badges:** `Children 38 · Youth 22 · Talent 14 · Academy 17 (3) · Senior 23/25 (1)`. Grønt badge = klar til oprykning, rødt = kræver beslutning. Erstatter den rene navne-Seg (`squad.tsx:185`).
2. **Trupkort (sundhedskort):**
   - **25 pips** (23 fyldte, 2 grønne tomme), "2 free · 3 ready in Academy · `1 WITHOUT SLOT`".
   - Linjen *Strength 74.2 · Wages $412/min · 2 retiring*.
   - **Positions-strip:** `GK 2 · 52 ▼ | DEF 8 · 61 | MID 8 · 64 | FWD 5 · 58`, hvor den svageste position har gul ramme.
   - **Én** anbefaling med handling ("GK is weak. Vale (36) retires this season · Rask (Academy GK) ready in ~1 season" → **Train GKs first**) og en linje "+2: four seniors 33+ · no FWD in Talent · Tips ›".
3. **Filter + sortering + Select:** `[All|GK|DEF|MID|FWD]`, sorteringsknap `⇅ Level` (menu: Status, Level, Age, Sale value, Wage, Position), og `Select` til massesalg.
4. **Liste:** grupperet som *Starting XI · 11* og *Squad · 12*, når der sorteres på niveau (XI vælges automatisk af kampmotoren, jf. `squad.tsx:220`). Ved andre sorteringer forsvinder grupperne, og XI-chippen bliver på rækken.

"Upgrade amount" og "Train all" flyttes ned i en sammenklappet "Development"-sektion under listen, eller ind i dokken (04 F1). Senior-teksterne (`squad.tsx:219-228`) flyttes ind i "Tips ›". **[R]**

### 3.2 Rækkedesign (Senior) [R]
```
[Lv 42]  [DEF] Mads Kirkegaard DK [XI]          [ Sell  ]
         30 y · $24/min                          [ $6.1K ]
         [VETERAN] / [LAST SEASON] / [NEW] …
```
- **Niveau-cirkel** i afdelingsfarve (som i dag). **Positions-chip** før navnet, med tekst og farve, så farve aldrig står alene.
- **Metalinje:** alder (fed), løn/min. Salgsværdi står *på* Sell-knappen, så man ser prisen uden at åbne noget.
- **Status-chips**, højst 2 pr. række:

| Chip | Betyder | Farve |
|---|---|---|
| `READY ↑` | Klar til oprykning (niveau + alder) | grøn |
| `AGE LIMIT` | Er for gammel til afdelingen ved næste sæsonafslutning | guld |
| `VETERAN` | ≥ `retirementFromAge` − 1 (kan annoncere karrierestop) | neutral |
| `LAST SEASON` | Har annonceret karrierestop | rosa/rød tekst |
| `NEW` | Rykket op/ankommet inden for de sidste ~5 min | navy |
| `NO SLOT` | Klar, men næste afdeling er fuld | rosa |
| `HOMEGROWN`, `XI` | Eksisterende C1-mærke / spiller i bedste 11 | grøn / navy-guld |

- **Sell-knap:** 74×44 pt, **blød destruktiv** (rosa baggrund, mørkerød tekst #B3261E). 25 fyldte røde knapper ville råbe. Fyldt rød bruges kun i selve bekræftelsen. **[R]**
- **Tryk på rækken (uden for knappen)** åbner spillerhistorik (§11), ikke handlinger.

### 3.3 Sortering og filter [R]
- **Standard: Level** (stabil, sekundært på id). Det løser N4/S7. **Status** sorterer "needs you" først: LAST SEASON → NO SLOT → READY → AGE LIMIT → VETERAN.
- Positionsfilter `GK` (`01b`) viser også "Replacements coming" fra ungdomsafdelingerne nederst i den filtrerede liste.
- Valgt sortering og filter huskes pr. afdeling i sessionen (ikke i save).

---

## 4. Hurtigt salg: 2 tryk (`02`, `03`)

### 4.1 Flow [R]
1. **Tryk 1:** `Sell $6.1K` i rækken → bottom sheet (tommelzone). Rækken fremhæves bagved.
2. **Tryk 2:** `Confirm sale · +$6,100 · leaves for good` (fyldt rød, nederst til højre). `Cancel` står til venstre og er neutral.

Sheetet viser:
- **Fast pris, betales nu**: "No bids, no waiting. Price shown = price paid."
- **4 felter:** Cash $48.2K → $54.3K · Senior 23/25 → 22/25 (3 free) · Wages $412 → $388/min · Strength 74.2 → 73.1 ▼.
- **Positionslinje:** "DEF 8 → 7 · strength 61 → 59". Hvem der overtager pladsen i XI ("Liam Hartwell moves into the XI; the match engine fills the line-up itself"). Effekten på Academy-køen ("3 → all fit").

Hvorfor et sheet og ikke inline-bekræftelse i rækken: *Inline* ("Sell" bliver til "Confirm" samme sted) er hurtigst, men et dobbelttryk sælger ved et uheld. Rækken har heller ikke plads til 4 konsekvenser, og bekræftelsens position varierer med scroll. *Sheet* giver en fast placering i tommelzonen, plads til konsekvenser og fokus til VoiceOver. **Anbefaling: sheet.** Det er en ejerbeslutning, B2.

### 4.2 Efter salget (`03`) [R]
- Rækken forsvinder. Den spiller, der overtager pladsen i XI, fremhæves gult i 2 s.
- Header-cash blinker grønt. Trupkortet får en guldramme i 1 s. Pips, styrke ▼1.1, løn ▼24 og Seg-tallet "22/25" opdateres med det samme. Badge "1" på Senior bliver til 0, fordi alle 3 nu kan rykke op.
- **Toast:** "Mads Kirkegaard sold · +$6,100 · Liam Hartwell joins the XI · 3 Senior slots free" + **Undo**-knap med nedtælling (5 s).

### 4.3 Undo inden for 5 s vs. øjeblikkeligt endeligt [R]
| | Undo 5 s | Endeligt med det samme |
|---|---|---|
| Fejltryk | Reddes | Tabt spiller (kan være en homegrown legende) |
| Kompleksitet | Engine skal gemme `{player, cashDelta, tidspunkt}`. Eksisterende `sell` (`engine.ts:912-918`) er allerede atomar, så undo = genindsæt + træk beløbet fra | Ingen |
| Udnyttelse | Mulig, hvis undo krydser en kampdag eller sæsonafslutning. **Regel:** undo bortfalder ved kampdag, sæsonafslutning, en anden handling på samme spiller, eller når appen går i baggrunden | Ingen |
| Følelse | Trygt at handle hurtigt, så færre bekræftelses-ord er nødvendige | Kræver tungere advarsler |

**Anbefaling:** Behold 2-tryks-bekræftelsen (ejerkrav) **og** tilføj Undo 5 s for enkelt- og massesalg. Undo-vinduet giver ingen økonomisk fordel: løn i 5 s er ubetydelig, og undo trækker præcis salgsbeløbet fra. Hvis cash er brugt i mellemtiden, kan undo give negativ cash, så **Undo deaktiveres, hvis cash < salgsbeløbet**. Ejerbeslutning B3.

---

## 5. Massesalg (`04`)

Flow [R]: `Select` → (hurtigvalg-chip **eller** tryk på rækker) → sticky footer → `Sell 3 players · $3,200` → bekræftelses-sheet (samme som §4, men med en navneliste) → Undo-toast.

- **Hurtigvalg:** `Last season (2)`, `33+ (4)`, `Lowest (3)`, `Clear`. Chips vælger kun. De sælger aldrig.
- **Valgte spillere står øverst** ("SELECTED · 3"), så man kan se, hvem man er ved at sælge, selv med 25 rækker.
- **Footer:** samlet pris, navne, og felterne *Squad 23 → 20 (5 free)*, *Wages −$75/min*, *Strength 74.2 → 71.8 (1 from XI)*.
- **Rolig positionsadvarsel:** "No goalkeeper left (GK 2 → 0). An outfield player will play in goal at lower strength until you promote or sign one. You can still sell." Ingen blokering.
- **Økonomisk indsigt:** "2 retire anyway: +$2,100 vs $0". Om spillere med LAST SEASON skal have salgsværdi er en økonomibeslutning (B7).
- Rækker i Select-modus: hele rækken er trykflade (≥ 56 pt), og checkboksen står til venstre. Sell-knapperne skjules og erstattes af værdien.

---

## 6. Academy og oprykning (`05`, `06`)

### 6.1 Academy-visning [R]
- Header-kort: "Academy · 17/20 · Season ends in 4 matchdays" + chips `3 READY ↑`, `3 TURN 19 AT SEASON END`, `5 ARRIVING FROM TALENT`. Linjen "Age limit: 18-year-olds must leave the Academy at season end (promote, transition group or sell)".
- Grupper: **Needs you** (klar eller ved aldersgrænsen) øverst, **Developing** sammenklappet med fremdriftsbar "Lv 13/15".
- **Klar spiller:** grøn `Promote → Senior`-knap (1 tryk, ingen bekræftelse, fordi det ikke er destruktivt; Undo-toast 5 s). **Andre:** neutral `Sell $1.9K` (talentsalg er sjældnere og ikke fremhævet).
- Juniorer viser **kontingent** (+$0.5/min, `config.ts:8`) i stedet for løn.

### 6.2 Konflikt: 3 klar, 2 pladser [R]
Sticky footer: "**3 ready · Senior has 2 free slots**" med to knapper:
- `Promote best 2` (sekundær). Rykker de 2 med højest niveau op, med alder som tie-break. Det retter N8: aldrig i id-rækkefølge.
- `Promote 3 ›` (primær) → **beslutnings-sheet** (`06`), "How do you make room for the third?":

| Valg | Forslag | Konsekvens (vist) |
|---|---|---|
| **Sell a senior** (forvalgt, hvis der findes en LAST SEASON-senior) | Gareth Vale, 36, last season | +$1,200 · løn −$34/min · GK 2 → 1 · styrke 74.2 → 73.6 · alle 3 rykket op |
| Sell a graduate | Emil Sand (lavest værdi af de tre) | +$2,600 · 2 rykket op |
| Transition group | Emil venter 1 sæson | pladser 1/3 · løn $6/min · skal videre inden S15 slutter |
| Promote best 2 only | – | beslut senere (4 kampdage) |

Knappen omdøbes efter valget: `Sell Vale & promote 3 · +$1,200 · 1 sale, 3 promotions`. Den er rød, fordi den indeholder et salg. **Forslagsregel [R]:** systemet foreslår aldrig en XI-spiller under 30 eller den eneste spiller på en position. Det foreslår først LAST SEASON, derefter laveste værdi pr. styrke.

---

## 7. Overgangsgruppe (`07`) – pladsholder

**[A] Regler (afventer 01-aldersmodellen):** højst 3 pladser, højst 1 sæson pr. spiller, ingen kampe, træning tilladt, fuld løn. Gruppen tæller **ikke** med i de 25, men er synlig ved siden af ("+1 IN TRANSITION").

Visning [R]:
- Lilla kort (egen farve, så det ikke forveksles med afdelinger) "Transition group · 1/3 · NOT PART OF THE 25".
- **Nedtællingsring "9 MD LEFT"**, chips `NO MATCHES` og `ENDS SEASON 15`.
- Udløbsreglen står i klartekst: "If no Senior slot is free when the season ends, he is sold automatically for $1,950 (75% of value)."
- Handlinger: `Promote` (grå med "needs 1 free slot", tryk forklarer hvorfor) og `Sell now $2,600 (full value)`.

Hvorfor den ikke kan udnyttes som permanent kapacitet: tidsgrænse, ingen kampe, fuld løn og en salgsrabat ved udløb gør det dyrere at vente end at beslutte. Ejerbeslutning B5: hvad der sker ved udløb. Alternativerne er (a) automatisk salg til 75 %, som anbefales og annonceres fra start, (b) frigivelse uden betaling (hård og opleves som tab), eller (c) at spilleren bliver og blokerer (utilladeligt efter briefen).

---

## 8. Positioner GK/DEF/MID/FWD

### 8.1 Visning [R]
- **Chip pr. række** med tekst og farve: GK teal, DEF blå, MID grøn, FWD orange. De er bevidst forskellige fra afdelingsfarverne og fra destruktiv rød.
- **Strip** (`01`, `03`): antal + styrke (0–100-indeks, pladsholder = gennemsnit af de bedste N på positionen, som kampmotoren ville bruge). Den svageste position har guld-ramme og ▼. Strip'en opdateres efter salg (`03`: DEF 8 → 7 · 61 → 59).
- **Positionsfilter** i alle afdelinger fra Youth. **Sortering "Position"** i menuen.

### 8.2 Anbefalinger (diskrete) [R]
- Højst **1 synlig** anbefaling + "Tips ›" (op til 3). De rangeres efter effekt på styrke: manglende/svag position → karrierestop inden for 1 sæson → aldersfordeling (≥ 4 spillere 33+) → manglende afløsere i ungdom ("no FWD in Talent").
- Hver anbefaling har højst én handling: `Train GKs first` (træningsprioritet), `Show GKs` (filter) eller `Sign a GK ›` (rekrutterings-sheet med GK forvalgt). Ingen anbefaling sælger.
- Kan afvises ("×" → skjult i den aktuelle sæson).

### 8.3 Træningsprioritet = 1 tryk [R]
`Train GKs first` sætter en **prioritet pr. afdeling** (`None|GK|DEF|MID|FWD`, vist som chips i `13`). Effekten: "Train all" og automatisk træning (hvis den kommer) bruger penge på den prioriterede position først. Det er ét tryk, synligt og kan fortrydes ved at trykke None. Det er ikke en taktik, kun en rækkefølge.

### 8.4 De yngste afdelinger (`13`, `14`) [A pladsholder]
| Afdeling | Position |
|---|---|
| Children 5–8 | **Ingen position vist.** Undtagelse: målrettet købte spillere viser "signed as GK" i metalinjen, så købet kan ses |
| Youth 9–12, Talent 13–15 | **Blød "leaning"**: stiplet chip `~GK`. "No leaning yet" er tilladt. Strip'en hedder "Leaning · count · strength" |
| Academy 16–18, Senior | **Fast position**: fuld chip |

Aldersmodel-agenten ejer den endelige regel (B9).

### 8.5 Ubalance [R]
Én gul linje i trupkortet og i salgs-sheetet, når en position får 0 spillere eller under minimum (GK < 1, andre < 3, pladsholder). Teksten forklarer konsekvensen ("an outfield player will play in goal at lower strength") og vejen ud. Aldrig en modal, aldrig en blokering.

### 8.6 Ikke med (bevidst)
Ingen formationer, taktik, manuel opstilling, attributter, udskiftninger eller kontrakter. "Starting XI" er kun en **visning** af kampmotorens automatiske valg.

---

## 9. Rekruttering og rekrutteringscenter (`12`, `14`)

### 9.1 Sign-sheet (`12`) [R]
- Åbnes fra dokkens/Clubs "Sign a player" (`index.tsx:127`). Kickeren siger "JOINS CHILDREN (AGE 5–8)".
- **Random position** $120 eller **Choose position** $180 (**+50 %, pladsholder**). Positionsknapperne viser "21 in club" osv., og den svageste er markeret `SUGGESTED`.
- **Forventet startniveau som almindeligt interval:** "Children · age 5–6 · Lv 1–2 · same for all positions". Et låst "Youth intake · age 9 · Lv 3–5 · centre Lv 8". **Ingen odds, ingen sandsynligheder, ingen "chance for a star"**. Hver rekrut lander inden for intervallet, og fordelingen er jævn (B11).
- Kontekst-hint: "Only 6 keepers in the club. A GK signed now needs ~14 seasons to reach Senior; short term: Jakob Rask (Academy)". Det gør tidshorisonten ærlig.
- **Auto-recruit: ON · by need**: "Every 34 s · fills the weakest position first (now: GK) · random price". Toggle med tydelig tilstand og tekst (ikke kun farve).
- CTA: `Sign a GK · $180 · Children 36/40`.

### 9.2 Rekrutteringscentrets opgraderingskort (`14`) [R]
- "Level 4 → 5" med tre før → efter-felter: **New recruits start at Lv 1–2 → Lv 1–3**, **One recruit every 40 s → 34 s**, **Upkeep $0.5 → $0.6/min**.
- Teksten "A head start, not a shortcut: start level stays below the Children cap (Lv 3), so every recruit still needs training." **[R] designregel:** startniveauet skal altid ligge under afdelingens oprykningsniveau (`config.ts:11`). Ellers springer centret udviklingen over, hvilket strider mod Tillæg 2 ("må ikke gøre individuel udvikling overflødig"). Højere centerniveauer giver i stedet "Youth intake" (rekrutter på 9 år) med et interval under Youth-loftet.
- "Coming at higher levels" viser de næste 3 trin, så investeringen har et synligt mål.
- **Nye ankomster** får chippen `NEW · LV 2` (navy) i ~5 min og i "Siden sidst". Auto-rekrutter markeres ens.

### 9.3 Smuthul: rekrutter + sælg med det samme [R til økonomi]
UI'et viser salgsværdi fra start. Hvis en ny Children-spiller har værdi > rekrutteringspris, opstår en pengemaskine (briefen §4). UX-forslag: værdien vises som "—" og "Release" i de første N minutter eller indtil første træning. Økonomimodellen skal sikre værdi < pris for nyrekrutter (B12).

---

## 10. Sæsonafslutning (`08`, `09`)

### 10.1 Én skærm, fejring først [R]
Vises **én gang** ved første åbning efter sæsonskiftet (eller som banner niveau 2 → "Season review ›", jf. 04 F6). Den erstatter de spredte `addEvent`-advarsler (N10) uden at fjerne dem fra feedet. Rækkefølgen er valgt, så det sjove kommer før det administrative:

1. **Hero:** "2nd in Division 3. Promoted! 🏆" + pills: *41 players a year older · 20 moving up · 1 farewell · +$14.2K sales*. Konfetti (statisk ved Reduce Motion).
2. **🎓 Class of Season 14:** avatars for nye seniorer (store), "+18 juniors moved up", flow-søjler `Children → Youth 8 · Youth → Talent 5 · Talent → Academy 5 · Academy → Senior 2`. "Every player is one year older. 20 moved up automatically by age; no one was lost."
3. **⚖️ One decision:** kun det, der blokerer (Emil Sand, 19, Senior 25/25) med tre inline-knapper: `Sell a senior (Engell $0.9K)`, `Transition (1 season)` og `Sell him ($2,600)`. **Standard, hvis man ikke vælger:** overgangsgruppen. Spilleren tabes aldrig stille.
4. **👏 Farewell, Gareth Vale:** mørkt kort, 412 apps · 98 goals · 2 titles, "NEW ON THE LEGENDS WALL · #5", `Tribute ›` (åbner Klubbog/Legendernes mur fra plan 01).
5. **⏳ Next season's goodbyes:** de 1–3 næste karrierestop som almindelige rækker med Sell.
6. **📦 Room next season:** bar pr. afdeling (fuld = rød) + "Next squeeze: Talent is full and 5 Youth players turn 13 next season. Club capacity 116/120 (lockers)."
7. **💰 Money after the season:** lønstigninger −$18/min · Vale-løn frigjort +$34/min · nye seniorer −$30/min · Div 2-sponsorer +$60/min · salg (engang) +$14,200 → **Net $212 → $258/min**.

Sticky bund: **`Resolve all suggested (3)`** (guld, "Preview first · nothing is sold without your OK") og **`Start Season 15 ›`** (grøn).

### 10.2 "Resolve all suggested" (`09`) [R]
Et sheet med afkrydsede forslag: ✓ Sell Jonas Engell (`SALE`-chip, rød checkboks) · ✓ Promote Emil Sand · ✓ Expand lockers −$1,800 · ☐ Sell Oscar Lindholm (**ikke forvalgt**, fordi han er i XI). Totaler og `Apply 3 moves · includes 1 sale · +$900` står nederst.
- **Ingen automatik uden Apply.** Forslag med salg er røde og kan fravælges enkeltvis.
- Forslagsmotoren følger samme regler som §6.2 (aldrig en ung XI-spiller eller den eneste på en position).

### 10.3 Tidspunkt og migration [A]
Sæsonafslutningen kører i dag i engine (`:619`). Skærmen kræver et lille afledt snapshot (hvem der blev ældre, rykkede op eller stoppede) i save'et (ring med 1 sæson, < 2 KB) eller beregnet ved diff før/efter. Det er arkitekturens beslutning. For gamle saves vises skærmen først fra næste sæson.

---

## 11. Spillerhistorik (`10`)
Valgfri profil (tryk på rækken). Indhold:
- **Hero:** navn, position, alder, niveau, `★ LEGENDS WALL #1`, `HOMEGROWN`. Tal: apps/goals/titles/transfers ("$0 = one-club player").
- **Rejsen** som lodret tidslinje i afdelingsfarver C → Y → T → A → S: aldersbånd, kampe/mål pr. afdeling, titler/rekorder som chips og ankomst ("Joined at 5 · Season 1 · local recruit"). En stiplet slutprik: "Career end · expected 33–38 · could become a coach" (briefen §7: trænerspor er en ejerbeslutning, B13).
- **Værdikurve** (pladsholder, top omkring 24–28).
- **Links:** `Club Book › Chapter 4` og `Legends Wall › #1 of 2,034` (plan 01 §3–4). Handlinger nederst: Train / Sell (samme sheet som §4).

Data: rejse, kampe og mål findes delvist via `careerOf`/`careerLine` (`squad.tsx:16`, `:125`, `:168-180`). Ankomstalder, transfers og trænerstatus kræver nye felter (plan 01 §1.5). **[G/A]**

---

## 12. Interaktionsregler [R]
1. **Destruktivt = 2 tryk + Undo 5 s.** Ikke-destruktivt (promote, træn, prioritet) = 1 tryk + Undo-toast.
2. **Bekræftelser er bottom sheets**, ikke `Alert`. `confirmDestructive` (`confirm.ts:8-17`) beholdes til nulstilling, nedlukning af kontorer og lignende.
3. **Ingen popup-regn.** Højst ét sheet ad gangen. Sæsonafslutning er én skærm. Advarsler er inline.
4. **Forslag sælger aldrig selv.** Hurtigvalg vælger, "Resolve" previewer, kun Apply/Confirm udfører.
5. **Delvise handlinger forklares** ("Promoted 2 · Emil Sand waits: no slot") i stedet for N8's stille overspring.
6. **Spærring mod dobbelttryk:** Confirm-knappen er inaktiv de første 300 ms efter sheetet åbner.
7. **Undo bortfalder** ved kampdag, sæsonskifte, baggrund, ny handling på samme spiller, eller cash < beløb.

---

## 13. Tilgængelighed og en-hånds-brug (`11`) [R]
- **VoiceOver, række:** ét element med label "Mads Kirkegaard, defender, age 30, level 42, starting eleven. Wage 24 dollars per minute. Sale value 6,100 dollars." **Custom actions** (`accessibilityActions`): *Sell for 6,100 dollars*, *Show history*, *Select for bulk sale*, *Promote* (hvor relevant). Sell-knappen er også et separat element med hint "Opens confirmation".
- **Sheet:** fokus går til titlen, `accessibilityViewIsModal`. Confirm-label indeholder konsekvenserne ("Confirm sale, plus 6,100 dollars, squad 22 of 25"). Efter handlingen annoncerer `useAnnounce` (`ui.tsx:26`): "Sold. Plus 6,100 dollars. Senior squad 22 of 25. Undo available for 5 seconds."
- **Strip og pips:** ét samlet element ("Positions: goalkeepers 2, strength 52, weakest; defenders 8, strength 61; …").
- **Dynamic Type:** ved AX-størrelser ombrydes rækken til 3 linjer plus en fuldbredde-knap `Sell · $6,100` (`11`). Pips skifter til tekst "23 of 25". Strip'en bliver til 2×2. Tal bruger `tabular-nums`.
- **Trykflader ≥ 44 pt:** Sell 74×44, Promote 74×44, checkbokse = hele rækken, Seg-segmenter ≥ 44 pt høje inkl. `hitSlop`.
- **Destruktiv stil:** blød rosa i lister, fyldt #B3261E kun i bekræftelse. Altid tekst ("Sell", "SALE") og ikke kun farve. Kontrast #B3261E på #FCE0D7 ≈ 5,4:1 **[A, beregnet, ikke målt på enhed]**.
- **Reduce Motion:** konfetti statisk, fremhævning som fade, ingen bounce (04 S5).
- **En hånd:** alle bekræftelser, massesalgs-footer og sæsonknapper ligger i nederste 40 %. Sortering/filter ligger øverst, fordi det bruges sjældent. Sell-knapper står i højre side (højrehåndet tommel). En indstilling "Left-handed rows" kan spejle dem (lav prioritet).

---

## 14. Tryktælling for nøgleflows

| Flow | I dag (RC) | Forslag |
|---|---|---|
| Sælg 1 senior fra Senior-listen | 3 tryk (række → Sell i kortet → Alert) + scroll op til kortet (N3) | **2** (Sell → Confirm) |
| Sælg 3 seniorer | 9 tryk + 3× scroll | **5** (Select → hurtigvalg → Sell 3 → Confirm, + Done) / 7 manuelt |
| Ryk 1 klar Academy-spiller op | 2 (række → Promote) + scroll | **1** |
| Ryk alle op, ingen konflikt | 1 (`promote-all`) | **1** |
| Ryk 3 op, 2 pladser | 1, men stille overspring i id-rækkefølge (N8) | **3** (Promote 3 → vælg → bekræft) eller 1 (Promote best 2) |
| Se hvem der stopper næste sæson | Senior-fanen → læs `Muted`-tekst (`squad.tsx:225`) | 0 (chip på rækken + sæsonskærm) |
| Sæsonafslutning, ingen konflikt | 0 (kun feed-hændelser) | **1** (Start Season 15) |
| Sæsonafslutning med forslag | – | **3** (Resolve → Apply → Start) |
| Prioritér GK-træning | findes ikke | **1** |
| Rekrut målrettet GK | findes ikke | **3** (Sign → GK → Sign a GK) |

---

## 15. Skalering: 25 seniorer + 80 juniorer [R]
- **Virtualiseret liste** (`FlatList`/`SectionList`) med de eksisterende memo-rækker (`squad.tsx:41-44`). Rækkehøjde 56–72 pt → 25 seniorer ≈ 1.600 pt (3 skærme). Trupkortet holder overblikket øverst.
- **Juniorer** (op til ~30 pr. afdeling): "Needs you" øverst og fuldt vist. "Developing" er sammenklappet pr. hold ("Team 2 · 15 ›"), med kompakt række (48 pt, ingen chips undtagen position).
- **Badges i afdelings-Seg** fortæller, hvor der er noget at gøre, så man aldrig skal scanne 80 rækker.
- **Massehandlinger** via hurtigvalg-chips og ikke via 20 manuelle tryk.
- **Ydelse:** strip, pips og anbefalinger er afledte selektorer, der genberegnes kun ved trupændring (samme `sameIgnoringTick`-mønster som `squad.tsx:82`).

## 16. Hvorfor det ikke bliver Football Manager [R]
- 3 tal pr. række, ingen attributter, ingen kontrakter eller forhandling, fast pris.
- Kampmotoren vælger XI. Positioner påvirker kun *hvem* der rekrutteres, trænes og sælges.
- Én anbefaling ad gangen og én beslutning i sæsonafslutningen. Resten løses automatisk efter alder (de, der kan rykke op, rykker op).
- Standardvalg findes overalt (overgangsgruppen, "Promote best 2", "Resolve suggested"), så en casual spiller kan trykke sig igennem på sekunder, mens en aktiv spiller kan optimere.

---

## 17. Hvad ændres i koden senere (til implementeringsfasen, ikke nu) [R]

| Område | Nu | Ændring |
|---|---|---|
| `PlayerRow` `squad.tsx:44-72` | Kun tryk → kort | Sell/Promote-knapper, chips, position, a11y-actions. Nye testIDs `row-sell-${id}`, `row-promote-${id}`, `row-select-${id}` |
| Kort over listen `squad.tsx:147-201` | Handlinger i kort | Kort → historikprofil. `sell-player`/`promote-player` bevares i profilen |
| `confirmDestructive` `confirm.ts:8-17` | `Alert` uden konsekvenser | Ny `ConfirmSheet` med felter. testIDs `sell-confirm`, `sell-cancel`, `bulk-sell`, `bulk-confirm` |
| `promote-all` `squad.tsx:206-208` + `engine.ts:898-911` | Stille overspring, id-rækkefølge | Sortér efter niveau. Returnér "ventende" til UI'et. testIDs `promote-best`, `promote-make-room` |
| `sell` `engine.ts:912-918` | Kun enkelt id | `ids[]` + undo-snapshot |
| `saleValue` `engine.ts:442` | `level × 0.5`, kun Senior | Alder × niveau-kurve inkl. juniorer (01-modellen) |
| `canPromote`/`atCap` `engine.ts:443-444` | Niveau | Alder + niveau + plads |
| Senior 25 `engine.ts:304`, `:446` | Hårdkodet | Konfig + overgangsgruppe |
| `Player` `engine.ts:21-22` | `age?` kun Senior | `age`, `position`, evt. `joinedAge` for alle (migration) |
| `seasonCareers` `engine.ts:383-394` | Hændelser | + sæsonsnapshot til review-skærmen. testID `season-review-continue`, `season-resolve` |
| `addRecruit` `engine.ts:455-459` | Lv 1, ingen position | Position (tilfældig/målrettet/behov), startinterval fra centerniveau |
| Sign-knap `index.tsx:127-131` | Direkte dispatch | Åbner sheet. Langt tryk = gentag sidste valg (hurtigt for eksperter) |

---

## 18. Ejerbeslutninger

| # | Beslutning | Anbefaling |
|---|---|---|
| B1 | Skal Sell stå på **hver** senior-række, eller kun i Select-modus? | På hver række (briefen §5), i blød destruktiv stil |
| B2 | Bekræftelse: bottom sheet eller inline i rækken? | Sheet (konsekvenser, fast tommelplacering, VoiceOver) |
| B3 | Undo 5 s efter salg? | Ja, med bortfaldsregler (§12.7) |
| B4 | Standardsortering: Level eller Status? | Level (stabil, XI-grupper). Status er ét tryk væk |
| B5 | Overgangsgruppe: antal pladser, varighed, løn, udfald ved udløb | 3 pladser, 1 sæson, fuld løn, auto-salg 75 % annonceret fra start |
| B6 | Hvad sker der med en for gammel junior, hvis man ignorerer beslutningen? | Overgangsgruppe som standard. Aldrig stille tab |
| B7 | Har spillere med LAST SEASON salgsværdi? | Ja, lav (det skaber et rigtigt valg). Økonomi-agenten afgør |
| B8 | Må "Resolve all suggested" foreslå salg? | Ja, men kun forvalgt for LAST SEASON/bænk, aldrig unge XI-spillere eller den eneste på en position |
| B9 | Positioner i yngste afdelinger | Children skjult, Youth/Talent blød leaning, fast fra Academy |
| B10 | Merpris for målrettet position | +50 % (pladsholder). Auto-rekruttering efter behov til normal pris |
| B11 | Startniveau-variation: interval med jævn fordeling, aldrig odds | Ja. Interval altid under afdelingens oprykningsniveau |
| B12 | Salgsværdi for nyrekrutter (smuthul) | "—"/Release indtil første træning, eller værdi < pris |
| B13 | Kan tidligere seniorer blive trænere (vist i historik)? | Udskyd. Vis kun "could become a coach" som teaser, hvis det godkendes |
| B14 | Træningsprioritet pr. afdeling eller globalt? | Pr. afdeling (vigtigst i Youth–Academy) |
| B15 | Minimum pr. position for ubalance-advarslen | GK ≥ 1 (helst 2), andre ≥ 3 i Senior. Kun advarsel |
| B16 | Sæsonafslutningsskærm: automatisk ved åbning eller via banner | Automatisk første gang efter skiftet. Senere via "Season review ›" i Klubbog |

---

## 19. Antagelser og ikke verificeret
- **[A]** Alle tal i mockups er pladsholdere (fx salgspris $6,100, løn $24/min, rekruttering $120/$180). I dag er `transferPerLevel` 0,5 og `recruitCost` 2 (`config.ts:37`, `engine.ts:484`), så den nye økonomimodel skal skalere dem.
- **[A]** Positionsstyrke som indeks 0–100 forudsætter, at kampmotoren får en positionskomponent. Det designes af aldersmodel-/positionsagenten.
- **[A]** Mockups er web-renders (Inter, 390×844 @2x) og ikke iOS. Header og tab bar er forenklede som i plan 01's prototyper. Fanen hedder stadig "League"/"More" som i de eksisterende prototyper. 04 F3's omdøbning er ikke antaget.
- **[G]** Alle 15 PNG'er og 2 lange versioner er renderet og visuelt kontrolleret. Summer i mockups er krydstjekket (fx massesalg $3,200 = 1.2 + 0.9 + 1.1K; løn −$75 = 34 + 22 + 19; historik 585 apps / 267 mål).
- Ikke testet: VoiceOver, Dynamic Type og Reduce Motion på fysisk enhed, og en-hånds-rækkevidde på iPhone mini/Pro Max.
