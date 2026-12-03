# V2 · 01 Layout-design: et organisk voksende fodboldanlæg

Status: **designforslag + web-mock**. Ingen app-kode er ændret. Mock-koden ligger i `v2/mock/` (`layout-v2.js` er den rene layoutfunktion, `render.js` er Canvas-mock-tegneren).

## 0. Grundprincipper

1. **Layout = f(spiltilstand).** `layoutV2(state)` er en ren, deterministisk funktion. Den læser kun:
   - `facilities`, `stadium`, `stadiumOwned`, `unlocked`, `teams`, `offices` og `club` (farver og mærke)
   - antal spillere (kun til figurer)

   Der er ingen trin-label, ingen tilfældighed (kun heltals-hash af faste koordinater) og ingen nye save-felter. De fire tidslinje-tilstande er kun eksempler. Mocken tegner præcis det, der er købt.
2. **Faste ankre, ingen flytning.** Hver købsnøgle har ét fast anker (tabel i §3). Kun baner, der kan tælles, bruger en fast slot-rækkefølge. Når man køber noget nyt, flytter intet eksisterende sig. Det er vigtigt for genkendelighed og for tap-mål.
3. **Alt købt er synligt.**
   - Hver ejet nøgle tegnes som sin sprite: tier fra `TIER_STEPS` plus "niveau-pynt" (§5).
   - Baner over loftet vises som minibaner i campusblokke. Hvert køb giver én minibane mere.
   - Trænere, bolde og udstyr vises fortsat som aktivitet på banerne. Det er en uændret regel.
   - Kontrolark: `v2/kontrolark-alt-koebt-er-synligt.png` (5/5 tilstande, 83/83 OK).
4. **Ingen tom plot-grid.** Ikke-købte ting vises kun som:
   - **næste bane** (afstukket byggegrund med skilt),
   - **byggegrunde, der kan købes nu**:
     - kontorer: kun hvis afdelingen er åben (samme prædikat som `officeReason`, minus kontanter); tegnet som hjørnepæle og ét fælles "Office park"-skilt,
     - service: kun når stadion findes,
   - **ét stadion-skilt** (vejskilt, indtil akademiet er åbent, derefter en hæk-indrammet grund).
5. **Kompatibelt med eksisterende data.**
   - `GroundTarget`, `onBuilding`/`onStadium`/`onOffice`/`onPitch`/`onBuildStadium` og upgrade-sheet er uændrede.
   - V2 udskifter kun *koordinaterne* for trykfladerne. Layoutet returnerer `targets[]` med `{kind, key, x, y, w, d, h}`, som bruges direkte i den eksisterende `hit()`/`prismOutline()`/`pointInPolygon()`-tapkode.
   - `GROUND_FACILITIES`, `OFFICE_PLOTS`, `ACADEMY_PLOT` og `SERVICE_PLOTS` bliver kilder til **størrelser (w×d)** og labels. Positionerne kommer fra V2-ankertabellen.
   - Spritekataloget er bagt på netop de plotstørrelser og kan genbruges 1:1.

## 1. Distrikter

Verden har én rygrad: **Club Road** (øst–vest, `y = 8.2`, bredde 1.6). Alle distrikter hænger på den. Det giver straks "vej, fortov, indkørsel" i stedet for en flad mark.

| Distrikt | Placering (verdensenheder) | Indhold | Aktivt når |
|---|---|---|---|
| **Klubhus-/admin-kvarter** (hjertet) | nord for vejen, x −1.4…11, y −1…8 | klubhus, omklædning, SoMe, rekrutteringskontor, forplads, port med klubmærke | altid |
| **Træningscampus** | baneklynger nord/vest for kvarteret (og syd-vest senere) | baner 2×2 med grusstier, hække, pavillon og læhegn | ≥1 bane |
| **Akademi** | vest for kvarteret, x −24…−16 | akademibygning, sti til vejen | `unlocked[3]` |
| **Stadionkerne** | syd for vejen, seniorbane-origo (3, 14.2) | bane, 4 tribuner, hjørner, storskærm, bue, lysmaster, VIP, concourse-ring, forplads (vokser med sydtribunen) | `stadiumOwned` (ellers skilt eller byggegrund) |
| **Fan street** (service/handel) | stadions østside, x 13.2, y 11–24 | marketing, shop, mad, WC, stewards i én gade mod Stadium Way | stadion ejet |
| **Parkering og transport** | øst for **Stadium Way** (nord–syd, x 16.2) | P-plads (tier 1–4), busholdeplads, vejtræer | stadion ejet |
| **Kontorpark** (admin øst) | nord for vejen, x 17.6…38 | HQ på hjørnet, 9 kontorer i 3×3 omkring to gangstier | ≥1 kontor ejet (ellers kun pæle og skilt) |
| **Grønt bælte og omgivelser** | landkant og udenfor | tæt trækant (55 %), marker, trægrupper, vejene fortsætter ud af kortet | altid (kun pynt, aldrig køb) |

## 2. Vækstregler

### 2.1 Land
- Landet er **foreningsmængden af aktive distrikters rektangler + 2.5 margin**, rastret på et 2×2-cellegitter.
- Konkaviteter på op til 3 celler lukkes (2 pass), så det læses som én ejendom.
- Jordkanter (soklen) tegnes kun på de to kanter, der vender mod beskueren.
- Hegn følger cellegrænsen.
- Resultatet er et trinvist, organisk omrids, der vokser præcis der, hvor man har købt. Det er ikke ét stort tomt rektangel (se `full-*.png`).

### 2.2 Baner (deterministisk slot-rækkefølge)
- **Klynge = 2×2 baner** (6×8 hver, 1.4 grussti imellem, i alt 13.4×17.4).
- **Rækkefølge inden for klyngen:** den slot, der er nærmest kernen, fyldes først.
- **Forskydning:** hver klynge har en fast pr.-klynge-forskydning af den øverste række (±0.5), så rækkerne aldrig flugter.
- **Klyngeankre:**
  - 1–12 er håndkomponeret omkring kernen (`HAND` i `layout-v2.js`, forskudt med 1–2 enheder).
  - Derefter genereres de procedurelt: kandidatgitter 17.2×21 med hash-jitter, sorteret efter afstand til kernen, og ingen kollision med reserverede distrikter eller veje (+1.2 m).
- **Bindevæv pr. klynge:** hæk og stier omslutter kun de *byggede* baner (plus næste slot, hvis den ligger i klyngen). En halvfyldt klynge er derfor aldrig en stor tom kasse. Dertil kommer:
  - gangsti langs fronten,
  - sti til nærmeste vej,
  - læhegn af træer på nord- og vestsiden,
  - pavillon i klubfarve fra 3 baner.
- **Næste bane** er en afstukket grund (orange stiplet linje + skilt "NEXT PITCH"). Den er også tap-målet for at købe bane. Væksten annonceres altså; den er ikke tom.
- **Store antal:**

| Baner | Visning |
|---|---|
| 1–48 | enkelt-sprites (12 klynger) |
| 49–208 | **campusblokke** à 16 minibaner, tegnet som vektor (to grønne nuancer + kridtlinjer). Hvert køb fylder én minibane mere. Skilt: "N pitches · #49–64". |
| > 208 | den 10. blok bærer en løbende tæller ("+N"), og skiltets tal stiger pr. køb. Ingen bane skjules uden tal. Tryk på en blok zoomer ind og åbner bane-sheet for intervallet (samme semantik som nuværende `visiblePitchPlots`-summary). |

- Stresstesten (90 baner, syntetisk) er vist i `full-stress-*.png`.

### 2.3 Bygninger
- Faste ankre (§3). Tier-sprites skifter ved niveau 1/3/6/12.
- Indenfor en tier giver hvert købt niveau ét lille stykke **niveau-pynt** (plantekasse eller lygtepæl langs facaden). Fra niveau 12 og op er det log-skaleret (maks. 10).
- Tribunedybden følger `standGeometry` og dermed hele den kontinuerlige niveauskala. Concourse-ringen og forpladsen følger tribunernes faktiske dybde.

### 2.4 Distrikter tændes
- **Kontorpark:** tændes ved første ejede kontor. Før det: hjørnepæle pr. åben grund + ét skilt.
- **Stadion:**
  - før akademiet: vejskilt "FUTURE STADIUM" (tap-mål),
  - efter `unlocked[3]`: hæk-indrammet grund,
  - ved `stadiumOwned`: stadion + fan street + Stadium Way + P-plads + forplads.
- **Akademi:** ved `unlocked[3]`. Det vokser med `teams[3]` som i dag.

## 3. Mapping: hver type → distrikt og anker

| Nøgle (data) | Distrikt | Anker (x, y) | Fodaftryk (fra eksisterende data) |
|---|---|---|---|
| facility `clubhouse` | kerne | (0.5, 0.4) | sprite-plot, op til 5×3 |
| facility `lockers` | kerne | (0.5, 4.2) | 4×(2.8–3.2) |
| facility `social` | kerne | (7.0, 0.8) | 2×2 |
| office `recruitment` (= facility recruitment) | kerne | (6.6, 4.9) | 3×2 |
| facility `pitch` | campus | slot i (klynge k, [1,1]→[1,0]→[0,1]→[0,0]) | 6×8 |
| facility `coaches`, `balls`, `equipment` | campus (aktivitet) | på banerne | – |
| afledt akademi | akademi | (−21.4, 3.0) | 3.5×4 |
| `stadiumOwned` / seniorbane | stadion | (3, 14.2) | 6×8 |
| stadium `north`/`south`/`west`/`east` | stadion | rundt om banen, dybde = sprite-plot | 6×d / d×8 |
| stadium `vip` | stadion | på nordtribunen (O.x+1.8) | 2.4×0.7 |
| stadium `marketing` | fan street | (13.2, 11.2) | 2×2 |
| stadium `shop` | fan street | (13.2, 14.0) | 2×2 |
| stadium `food` | fan street | (13.2, 16.8) | 2×2 |
| stadium `toilets` | fan street | (13.2, 19.6) | 2×2 |
| stadium `staff` | fan street (ved forpladsen) | (13.2, 22.4) | 2×2 |
| stadium `parking` | transport | (19.4, 11.0) | 8×(3.8–6.0) |
| office `headquarters` | kontorpark (hjørne) | (18.6, 1.8) | 5×5.6 |
| office `ticket`, `commercial`, `sponsorship` | kontorpark, forreste række | (25.4 / 29.2 / 33.0, 4.8) | 3×2.4 |
| office `marketing`, `logistics`, `finance` | kontorpark, midterste række | (…, 1.0) | 3×2.4–2.6 |
| office `hr`, `scouting`, `maintenance` | kontorpark, bageste række | (…, −2.8) | 3×2.6 |

Alle 11 kontorer, alle 11 stadionnøgler og alle 8 facilitetsnøgler er mappet. Tribunehjørner, storskærm, bue og lysmaster er afledt af `visualStages()` som i dag.

## 4. Bindevæv (autogenereret af det, der findes)
- **Veje:**
  - Club Road (altid, fortsætter ud over landet),
  - Stadium Way (ved stadion),
  - vejtræer hver 3.2 enhed, hvor der er frit,
  - midterstriber fra LOD mid.
- **Stier:**
  - grus mellem baner og langs klyngefronter,
  - sten-fliser ved kvarteret, akademiet, kontorparken og fan street,
  - en lige sti fra hver klynge til nærmeste vej.
- **Hække:** omkring hver klynge og campusblok med en åbning mod stien. Hegn med stolper langs landets kant.
- **Træer:**
  1. læhegn bag klynger,
  2. alléer,
  3. udfyldning på frie celler med densitet efter zone: kant 55 %, nær kernen 30 %, ellers 12 %.

  Alt sker via hash af faste koordinater og stabil frihedstest. Et træ forsvinder kun, hvis noget bygges på dets plads, og det tæller aldrig som et køb.
- **Omgivelser:** marker (5 afgrødefarver) og trægrupper i 9×9-celler uden for landet. De pakkes ind som statisk lag (se 02).

## 5. Udvidelsesvisuals ("EXPAND PLOT"-følelsen uden ny mekanik)
- Landets omrids vokser i 2-enheders trin og får en ny sokkelkant. I appen animeres det som en kort "græs ruller ud"-maske på 300 ms (kun ved køb).
- **Næste bane** er altid afstukket: pæle, stiplet orange kant og skilt. Den fungerer som visuelt kald-til-handling.
- Kontorgrunde, der kan købes, har hjørnepæle. "Office park"-skiltet står ved vejen.
- Stadion: skilt → grund → anlæg.

## 6. Hverdag vs. kampdag

| | Hverdag | Kampdag (`groundsState().phase` ≠ quiet) |
|---|---|---|
| Tribuner | normale sprites | `-md`-sprites (fyldte rækker) |
| Lysmaster | slukket | tændt (glød) |
| Folk | spillere og trænere på banerne, gående på forpladsen | crowd i klubfarver (70 % primær, 30 % sekundær, 12 % udebane): forplads, kø i fan street, concourse, strøm fra P-pladsen |
| Stewards | – | figurer i gul vest ved porte og fan street (antal følger `staff`-niveau) |
| Biler | 3–5 personalebiler, få på vejen | P-pladsen fyldes op til den reelle kapacitet (`parking × parkingPerLevel`, med fyldningsgrad som `groundsState().cars`), 14 biler på vejen |
| Busser | – | 2 klubbusser (bagt P/S-farve) ved busholdepladsen |
| Bannere | 2 flag ved porten | flagrække langs Club Road og Stadium Way |
| Gadelys | hvidt | varmt |

Kilde til kampdag: den eksisterende `groundsState()` (quiet/arriving/matchday). Ingen nye save-felter.

## 7. Klubidentitet (gentaget, ikke strøet)
1. **Port med klubmærke** over klubvejen. Den er altid synlig fra minut ét, med mærke og kortnavn.
2. **Mærke malet på forpladsen.** Det kan læses selv i oversigten.
3. Alle bagte sprites farves med K/P/S (klubhus, tribuner, kontorer, butik osv.).
4. Pavilloner, flag, bannere, busser og fanskjorter er i klubfarver.
5. Skilte har en kant i primærfarve.

Reglen er: kun **primær og sekundær** klubfarve. Logo kun på port, forplads, tribunefacader og HQ, så det forbliver et kendetegn og ikke bliver støj.

## 8. Hvad mocken *ikke* viser (bevidst)
- Animation (flag, figurer og biler står stille i PNG).
- Tryk og sheets. Tap-målene er dog beregnet (`targets` pr. tilstand: 6 / 18 / 33 / 44 / 77).
- Dag/nat og vejr.
- Unikke sprites til pavillon, plantekasse og lygte. Det er vektorpladsholdere; de bages i V2-implementeringen.
- Mocken tegner alle actors på CPU-canvas. Appen bruger Skia Atlas (se 02).

## Leverancer
- Kontaktark nu vs. V2: `v2/kontaktark-v2-nu-vs-organisk.png`
- Telefon (portræt, hjem og hele klubben, hverdag og kampdag): `v2/kontaktark-v2-telefon-portraet.png`
- Landskab og nærbillede: `v2/kontaktark-v2-landskab-og-naer.png`
- Kontrolark: `v2/kontrolark-alt-koebt-er-synligt.png` (+ `renders/check.json`)
- Alle enkeltbilleder: `v2/renders/`
- Genskab:
  ```sh
  node CLAUDE_REVIEW/visual-grounds/v2/mock/shoot.mjs
  node CLAUDE_REVIEW/visual-grounds/v2/mock/sheets.mjs
  ```
  Det kræver global Playwright og Chrome, ligesom V0-værktøjerne.
