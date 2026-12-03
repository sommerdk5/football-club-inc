# 00 – Brief, de fire udviklingstrin og fælles indholdsliste

Branch: `claude/visual-research` (fra `origin/main` @ `cff952c`). Kun research og dokumentation. Ingen appkode, økonomi, saves, RNG, reklamer, køb eller config er ændret.

## 1. Ejerens mål (som forstået)

Klubbens fysiske miljø skal løftes til et professionelt niveau, der kan måle sig med kommercielle mobile tycoon-spil. Spilleren skal *se* rejsen fra lille breddeklub til internationalt fodboldimperium. Det skal være en **levende, detaljeret spilverden**, ikke et statisk dashboard med bygninger. Tre specialister bygger tre retninger parallelt:

| Retning | Kort | Branch |
|---|---|---|
| A | Flad vektor-isometri (vektor, kodetegnet eller SVG/Skia-paths) | `claude/visual-direction-a` |
| B | Forrenderede diorama-sprites (2.5D, bagt lys/skygge) | `claude/visual-direction-b` |
| C | Low-poly 3D (realtid eller bagt) | `claude/visual-direction-c` |

Denne mappe er det fælles fundament: trin, indholdsliste, teknik, vurderingsmodel, integrationsplan og assets/licenser.

| Fil | Indhold |
|---|---|
| `00-brief-og-trin.md` | Brief, de fire trin koblet til `Game`, bygninger pr. trin, fælles indholdsliste |
| `01-nuvaerende-grounds.md` | Audit af nuværende Grounds (renderet på web) |
| `02-teknik-og-performance.md` | Stak-sammenligning og anbefaling (Skia + atlas + RNGH), budgetter, iPhone-testliste |
| `03-vurderingsmodel.md` | Scoremodel til ejerens valg |
| `04-integrationsplan.md` | Faser 0/1.2/1.3, kontrakt, tests |
| `05-sammenligning.md` | A/B/C scoret, egne renders, anbefaling |
| `06-grafiske-assets-og-licenser.md` | CC0-kilder, Blender-pipeline, AI-kunst og juridiske forbehold |
| `harness/` | Fiktive trin-saves + web-screenshot-script (reference) |
| `screenshots-current/`, `sammenligning/` | Renders |

**Hårde rammer for alle retninger:** Visningen er *read-only* over `Game`. Den må ikke ændre mekanik, økonomi, køb, reklamefrekvens, saves eller RNG (den eksisterende `game/grounds.ts` følger allerede denne regel: "Read-only presentation model. Nothing here mutates a save, RNG or economy"). Prototyper er til godkendelse, før noget implementeres. Ingen kobling til L1-arbejdet (`claude/league-l1-*`).

## 2. De fire udviklingstrin

Navne er ejerens. Engelsk UI-tekst i parentes (spillets sprog).

| # | Navn (dansk) | UI-navn (engelsk) | Fortælling |
|---|---|---|---|
| 1 | Lille breddeklub | Grassroots Club | Én bane på en kommunal græsplæne, et træklubhus, forældrebiler, frivillige |
| 2 | Voksende talentklub | Rising Talent Club | Flere baner, ungdomsafdelinger, første rigtige tribuner og kiosk, de første kontorer |
| 3 | Professionel fodboldklub | Professional Club | Rigtigt stadion med lukkede hjørner, akademi-campus, kontorkvarter, kampdag med busser og politi/stewards |
| 4 | Internationalt fodboldimperium | International Football Empire | Ikonisk arena med bue/tag, træningscampus med mange baner, hovedkvarter, megastore, multi-storey p-hus, TV-vogne, helikopterplads, byens skyline |

### 2.1 Kobling til rigtig spiltilstand (kun felter, der findes på `main` i dag)

Trinnet skal være en **ren, monoton funktion** af `Game` (forslag: `clubStage(g): 1|2|3|4` i `game/grounds.ts`, ved siden af `visualStages`). *Monoton* betyder, at trinnet aldrig falder igen: det bruger kun permanente købe-/oplåsningsfelter og `league.best` (bedste division nogensinde), ikke `league.division` (kan falde ved nedrykning), ikke `fans` (kan falde) og ikke `stadium.staff`/`stadium.marketing`/`facilities.coaches`/`facilities.recruitment` (kan nedskaleres via `downsize`).

Signaler (alle findes i `game/engine.ts` / `game/offices.ts`):

| Signal | Felt | Permanent? |
|---|---|---|
| Afdelinger åbnet | `unlocked[0..4]` (Children, Youth, Talent, Academy, Senior) | Ja |
| Træningsbaner | `facilities.pitch` | Ja |
| Klubhus / omklædning | `facilities.clubhouse`, `facilities.lockers` | Ja |
| Stadion bygget | `stadiumOwned` | Ja |
| Tribuneniveauer | `standLevels(g)` = N+S+E+W | Ja |
| VIP, mad, shop, toiletter, parkering | `stadium.vip/food/shop/toilets/parking` | Ja |
| Kontorer | `ownsOffice(g, k)` for 11 kontorer, `headquarters` kræver alle ti | Ja |
| Bedste division | `league.best` (20 = laveste, 1 = øverste) | Ja |
| Fans (kun til *liv*, ikke til trin) | `fans`, `fanCeiling(g) = 500 × 1.4^(20 − division)` | Nej |

**Forslag til trinregler** (tærskler er et udgangspunkt og skal kalibreres mod rigtige spillerforløb før implementering):

```
Trin 2 – Rising Talent Club, hvis MINDST ÉN:
  unlocked[2] (Talent åbnet)  ELLER  stadiumOwned  ELLER  facilities.pitch >= 4
Trin 3 – Professional Club, hvis ALLE:
  stadiumOwned  OG  unlocked[4]  OG  standLevels >= 16
  OG (league.best <= 12  ELLER  antal ejede kontorer >= 5)
Trin 4 – International Football Empire, hvis ALLE:
  trin 3  OG  (league.best <= 4  ELLER  ownsOffice('headquarters'))
  OG standLevels >= 40
ellers Trin 1 – Grassroots Club
```

Begrundelse for tallene: `fanCeiling` ved division 12 ≈ 7.400 fans og ved division 4 ≈ 108.000 fans. Det svarer til "regional" og "international" størrelse. 16 tribuneniveauer giver kapacitet 40 + 16 × 60 = 1.000, og 40 niveauer giver 2.440. Byggeriets visuelle trin pr. bygning (`TIER_STEPS = [1, 3, 6, 12]`) bliver ved med at gælde. Klubtrinnet styrer **verdenen omkring bygningerne**: terræn, vejnet, baggrund, liv, lys og "kvalitetsniveau" for de fælles materialer.

**Ikke på `main` (må ikke antages):** *Omdømme (reputation)* og *klubidentitet* (Talent Factory, Academy Powerhouse, Community Club, Commercial Powerhouse, Sporting Giant, samt startidentiteten Emerging Club) findes kun som design og simulering på `claude/league-system-design` (R1/R1b, L2). Identiteten afledes der ved sæsonslut med hysterese. Visuelt skal identitet derfor være en **valgfri parameter** (`identity?: IdentityKey`, standard `emerging`), så retningerne kan vise forskellen nu (dev-vælger i prototypen) og koble den til rigtige data, når L2 er godkendt. L1 ændrer ligastrukturen. `league.best` skal genvalideres, når L1 er merget.

Prototype-saves til de fire trin (fiktive, valideret af den rigtige `parseSave`) ligger i `harness/saves.ts`.

### 2.2 Bygninger og faciliteter pr. trin

Kun ting, der svarer til noget rigtigt i spillet. Coaches, bolde og udstyr vises som aktivitet på banerne (som i dag), ikke som bygninger.

| Element (spilfelt) | Trin 1 Breddeklub | Trin 2 Talentklub | Trin 3 Professionel | Trin 4 Imperium |
|---|---|---|---|---|
| Terræn og omgivelser | Kommunal græsplæne, grusstier, hæk, landsbyhuse i baggrunden | Asfaltsti, beplantede kanter, forstad i baggrunden | Brolagt plads, belysning, bykvarter og ringvej | Landskabspark, vandløb/sø, skyline, motorvejsramper |
| Træningsbaner (`facilities.pitch` + baneniveau) | 1–3 slidte baner, mål uden net, kegler | Klippede striber, net, lave hegn, bænke | Hybridgræs, flodlys, tilskuerskråning, træningsdukker | Campus med mange baner, overdækket hal, GPS-master, kamera-tårn |
| Klubhus (`facilities.clubhouse`) | Træpavillon med flag | Murstensklubhus, terrasse | Moderne klubcenter, glasfacade, klubnavn på taget | Flagskibscenter med museum og fanbutik i stueetagen |
| Omklædning (`facilities.lockers`) | Container/skur | Lav bygning med vinduesbånd | Moderne omklædningsfløj | Integreret i performancecenter |
| Akademi (`unlocked[3]`, `teams[3]`) | – | Akademihus | Akademibygning + talentcenter | Elite talent campus med kollegium |
| Stadion (`stadiumOwned`, stande, VIP) | Byggegrund (stiplet) | Lave ståtribuner, reklamebander | Siddetribuner i 2–3 ringe, lukkede hjørner, storskærm, VIP-boks | Lukket skål med tagkonstruktion/bue, lysshow, LED-bånd |
| Flodlys (`visualStages().floodlights`) | – | – | 4 master | Integreret i taget |
| Mad/shop (`stadium.food/shop`) | Madvogn, merchandise-bord | Boder, kiosk | Food court, club store | Food hall, megastore |
| Toiletter/stewards (`stadium.toilets/staff`) | – | Toiletvogn | Servicebygning, stewardhus | Integreret i stadion |
| Parkering (`stadium.parking`) | Grusplads | Asfalt | Oplyst plads | P-hus i flere etager + busterminal |
| Marketing (`stadium.marketing`, marketingkontor) | Håndmalet skilt | Billboard | LED-billboard | Mediefacade på stadion |
| SoMe center (`facilities.social`) | – | Lille studie med parabol | Mediehus | Broadcast-center med TV-vogne |
| Kontorer (11 i `OFFICES`) | – | Rekruttering, HR, Finance som små pavilloner | Kontorkvarter med plads | Kontortårne + hovedkvarter (kræver alle ti) |
| Ambient liv | Forældre, cykler, en hund, frivillig med kridtvogn | Shuttlebus, ungdomshold, bænke med publikum | Spillerbusser, TV-hold, politi/stewards på kampdag | Fan-zone, turistgrupper, helikopter, holdbus med eskorte |

## 3. Fælles indholdsliste (skal vises i alle tre retninger)

Alle retninger skal mindst vise følgende, så ejeren kan sammenligne æbler med æbler:

1. **Isometrisk 2.5D/3D klubområde** i samme verdenskoordinater som i dag (`project(x,y)`: 2:1-isometri, 17 × 8.5 px pr. enhed), så tap-mål, plots og den eksisterende layoutlogik kan genbruges.
2. **Professionelle bygninger og faciliteter** fra tabellen i §2.2, for mindst trin 1 og trin 4 og helst alle fire.
3. **Synlige opgraderinger**: mindst klubhus, én tribune og én bane i alle fire bygningstrin (`TIER_STEPS`), plus "byggeplads"-tilstanden for noget, der ikke er ejet (stiplet plot/stillads, ikke en låst grå boks).
4. **Levende træningsbaner med små spillere** i afdelingsfarver (`DEPT_COLORS`), trænere og en bold, der spilles rundt. Budgettet skal kunne skaleres (i dag `PLAYER_BUDGET = 48`).
5. **Kampdag**: tilskuere på tribunerne efter fyldningsgrad, biler der ankommer, busser, fodgængere fra parkering til stadion, stewards. Det skal drives af `groundsState(g).phase` (`quiet`/`arriving`/`matchday`), ikke af en ny simulering.
6. **Klubfarver, logo og flag**: `game.club.primary`, `secondary`, `crest` (`shield`/`round`/`diamond`), `shortName`. Alt tegnes i kode eller tintes ved runtime. Intet klubnavn eller crest må bages ind i et billede (`ART_LICENSE.md`). Prøv mindst to farvesæt, fx blå/hvid og rød/navy, inkl. de svære: hvid (`#FFFBF0`) og sort (`#1B1B1F`) som primærfarve.
7. **Diskrete animationer**: flag, træer i vind, spillere, bold, røg/damp, lys der tændes om aftenen, byggepuls ved køb (som `BuildPulse`). Alt stopper ved *Reduce Motion* og når skærmen ikke er i fokus (som `useGroundClock`).
8. **Dynamisk udvidelse af klubområdet**: grunden vokser med antal baner og kontorer (`worldBounds`, `extent`). Nye plots dukker op som byggegrunde. Store klubber (hundredvis til millioner af baner) skal grupperes som i `visiblePitchPlots` (LOD-distrikter).
9. **Zoom/pan/tap på bygning**: pinch, træk, dobbelttryk-zoom, knapper (zoom ±, hjem, hele klubben) for tilgængelighed, og tap på bygning åbner det eksisterende køb/info-ark (`onBuilding`, `onStadium`, `onOffice`, `onAcademy`, `onBuildStadium`, `onPitch`). Polygon-hit-test (`prismOutline` + `pointInPolygon`) bevares.
10. **Visuel forskel mellem klubidentiteter** (dev-vælger indtil L2): én signaturdetalje pr. identitet, der kan ses fra hjemmevisningen:
    - *Talent Factory*: scouting-/transfertavle, lastbil med "export"-kasser i klubfarver, flere talentbaner i brug.
    - *Academy Powerhouse*: større akademi-campus, kollegium, graduation-banner.
    - *Community Club*: lokale boder, familie-picnic, børnebaner med forældre, kommunal stemning (træ og grønt).
    - *Commercial Powerhouse*: LED-facader, megastore, sponsorballon, flere billboards.
    - *Sporting Giant*: trofæskab/museum, titelbannere på tribunerne, tættere kampdagsmylder.
    - *Emerging Club*: neutral standard.
11. **Dag/aften-stemning** (valgfri, men anbefalet): kampdag om aftenen med flodlys, `Beams`.
12. **Læsbarhed på telefon**: tekst-tags bevares som RN-tekst eller skalerer ikke under 11 pt. Tal og navne bliver ikke bagt ind i billeder.

## 4. Hvad blev faktisk renderet/testet, og hvad er antaget

| Del | Status |
|---|---|
| Nuværende Grounds på web (react-native-web, Chrome headless, 390 × 844 @2x) for de fire trin + kampdag + andet farvesæt | **Renderet** (se `01-nuvaerende-grounds.md` og `screenshots-current/`) |
| SVG-nodetal pr. trin (DOM-optælling på web) | **Målt på web**, ikke på iOS |
| FPS, varme, batteri, hukommelse på iPhone | **Ikke testet**. Ingen fysisk enhed i dette miljø. Alt om iPhone-ydelse er vurdering ud fra arkitektur og dokumentation |
| Licenser for CC0-kilder | Kun via søgeresultater. Kildesiderne (kenney.nl, quaternius.com, kaylousberg.com, ambientcg.com, poly.pizza, docs.expo.dev) er **blokeret af sessionens netværk**. Se `06-grafiske-assets-og-licenser.md` |
| Pakkeversioner (Skia 2.14.0 bundlet til SDK 58, expo-gl ~58.0.4, three 0.187.0) | **Kontrolleret** mod `expo/bundledNativeModules.json` og npm |
