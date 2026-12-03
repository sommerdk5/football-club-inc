# Visuel retning C – "Real-time low-poly 3D"

Prototype af klubområdet i *Football Club Inc. – Idle Football Tycoon* som en stiliseret **low-poly 3D-verden i realtid**:
ortografisk/isometrisk kamera, rigtigt lys og skygger, dag/skumring/nat med lysmaster, materialer der farves med
klubbens farver, og instanserede tilskuere, spillere, biler og busser. Retningen adskiller sig bevidst fra
A (flad vektor-isometri) og B (håndmalet diorama med forrenderede sprites): her er alt **ægte geometri**, så kamera,
lys, tidspunkt og klubfarver er levende parametre i stedet for bagte billeder.

> Alt er bygget i kode (procedural geometri + canvas-teksturer). Ingen tredjepartsmodeller, -teksturer eller rigtige
> klubnavne/-logoer. three.js (MIT) er bundlet lokalt – ingen CDN. Se `LICENSES.md`.

## Opdatering 2026-12-03 – færdiggørelse til sammenligning med A

**Kort:** Bundlen er committet, og prototypen åbner direkte fra branchen. Ændringerne:
- Samme klub vist efter 10 min, 1 t, 10 t og 100 t, beregnet af den rigtige motor.
- Nærbilleder af hovedbygningerne i niveau 1–4.
- Bygningerne har fået en markant detaljerunde med teksturer, vinduesrammer og rekvisitter.
- Et fejl-sweep med 108 sidevisninger gav 0 fejl, og alle bygninger var til stede.

### Hvad er ændret
| Område | Ændring |
|---|---|
| **`dist/app.bundle.js` manglede** | Bundlen er committet, selvom `.gitignore` udelukker `dist`. Den er bygget igen efter denne runde: ca. 587 KB rå, 159 KB gzip. Den er verificeret ved at åbne `index.html` fra en ren `git archive`-udpakning af den pushede commit, uden server og uden build. |
| **Tidslinje** | `?state=10min|1h|10h|100h` eller chip-rækken "Played" indlæser rigtige motor-states. De ligger i `src/timeline.js` og kommer fra `claude/visual-research` → `harness/timeline/state-*.json` (autopilot, seed 7, "Evergreen FC", Evergreen-palet nr. 5). `ui=top` viser kun klubkortet. |
| **Nærbilleder** | `?closeup=<bygning>&lvl=1-4` viser én bygning på en jord- og græsflise. Den bygges med de samme `build*`-funktioner som kortet, og kameraet og skyggekortet tilpasses bygningen. |
| **Materialer** | Canvas-teksturer i tern (mursten, brædder, tagsten, paneler, puds, samlinger) med UV'er i verdensenheder, så mønstret har samme skala på alle flader. Tagsten på gavle følger tagfoden. Nye materialer: skifer, stål, ramme, sålbænk, beklædning, glasværn, lys hæk og jord. |
| **Detaljer på bygninger** | **Clubhouse L1–4, Academy L1–4, Shop L1–4 og HQ L1–4 er skrevet om** (HQ L1 er en portakabin). Nyt detalje-kit: vinduesrækker med sprosser og sålbænke, døre med baldakin, tagrender, skorstene, tag- og ventilationsaggregater, solceller, plantekasser, bænke, skraldespande, cykler, lamper, værn, skiltekasser og kasser. Alle `block()`-bygninger har fået sprosser, sokkel og murkrone. Træningsanlæg: container og bænke fra niveau 2, hytte fra niveau 3, videotårn i niveau 4. Stadion: niveau 1 har te- og billethytte og resultattavle, niveau 2 har tælleapparat-bygning. |
| **Sweep** | `prototype/sweep.js` kører 4 stages × 6 identiteter × kampdag/nat + 4 states × kampdag + 13 bygninger × 4 niveauer i nærbillede, i alt 108 sidevisninger. For hver visning tjekkes konsolfejl, og at alle bygninger med niveau > 0 faktisk findes (pick-boks). **Resultat: 108 sidevisninger, 0 fejl.** |
| **Screenshots** | Alle er renderet igen som JPEG (q88), og de gamle PNG'er er slettet. |

### Sådan mappes den rigtige state til C (`world.js → stateLevels`)
- **Direkte fra motoren:** clubhouse, academy, food og shop følger `visualStages`. Lysmaster tegnes kun, hvis `floodlights` er købt.
- **Stadion:** `stadiumOwned` giver mindst niveau 2. Uden stadion vises niveau 1 (bane med rækværk).
- **Træningsbaner:** antal = `facilities.pitch − 1`. På stage 2 med flere end 3 baner bruges et kompakt anlæg i 2 kolonner (skala 0,62), så banerne holder sig inden for grunden. Højst 9 baner tegnes, så 100 t (17 baner) vises som 9.
- **Kontorer:** recruitment office tegnes som egen bygning. HQ-niveauet kommer fra antallet af øvrige kontorer, eller er 4 hvis der er HQ.
- **Ikke styret af motoren endnu:** Performance centre og hotel er sat til 0. Community- og plaza-elementer følger stage-basen som verdenspynt.
- **Identitet:** tidslinjen bruger altid "balanced".

### Hvad er faktisk renderet (Playwright, headless Chromium + SwiftShader, ingen GPU)
- `screenshots/timeline/`:
  - `tl-{10min,1h,10h,100h}-portrait.jpg` (390×844 @2x)
  - `tl-*-landscape.jpg` (1440×900)
  - `tl-100h-matchday-portrait.jpg` (skumring)
  - **kontaktark** `contact-timeline.jpg`
- `screenshots/closeups/`:
  - `clubhouse|stadium|academy|training|shop|hq-L1..L4.jpg` (600×600 @2x)
  - **kontaktark** `contact-{clubhouse,stadium,academy,training,shop,offices}.jpg` (offices = HQ L1–4)
- `screenshots/01–21`, `overview-*-1280.jpg`: de oprindelige visninger, renderet igen. `render-stats.json` har draw calls og trekanter for hvert billede.
- **Ikke** renderet eller målt: ingen telefon eller GPU, ingen expo-gl-integration, ingen test af kontekst-tab. `perf-matrix.json` er fra første runde og er ikke målt igen.

### Sammenligningstal (C)
| | Værdi | Note |
|---|---|---|
| Udviklingstid, prototype | ca. 2 agent-dage i alt (første version + denne runde) | faktisk forbrug |
| Udviklingstid, produktion | **estimat:** 6–10 uger for 1 udvikler med 3D-erfaring, + valgfri 3D-artist til hero-bygninger | se Vurdering |
| Omkostninger, denne prototype | **0 kr.** | ingen køb, ingen betalte tjenester, ingen tredjeparts-assets |
| Licensomkostninger, produktion | 0 kr. (three.js MIT, kun CC0) | valgfri bestilt 3D-kunst: **estimat** 30.000–250.000 kr. |
| Tekniske risici | batteri og varme ved kontinuerlig 3D; expo-gl-modenhed (kontekst-tab, Android-drivere); canvas-teksturer findes ikke native; kunstnerisk loft for procedural geometri | se Risici |
| Målt i SwiftShader (ikke en telefon) | Draw calls inkl. skygger: 78–115 for alle screenshots. Trekanter: 47k ved 10 min, 92k ved 100 h, 172k ved 100 h kampdag og 228k på stage 4 kampdag. Instanser: 1,0k uden kamp og 5,3k med kamp. | `render-stats.json` |
| Forventet mobil-ydelse | **Estimat, ingen enhed målt:** 60 fps på iPhone 11 / A13 og nyere og på Android-mellemklasse fra 2021, med pixel ratio ≤ 2 og throttling til 30 fps i tomgang. Største risiko er fill-rate og varme, ikke draw calls. | FPS i SwiftShader (ca. 20) siger intet om en telefon. |
| Downloadstørrelse | ca. 0,6 MB JS (159 KB gzip). 0 KB billedfiler. | |


## Indhold

```
CLAUDE_REVIEW/visual/direction-c/
├── README.md                 ← dette designdokument
├── LICENSES.md               ← licenser (three.js MIT), status for CC0-assets
├── prototype/
│   ├── index.html            ← åbn direkte i en browser (file:// virker)
│   ├── dist/app.bundle.js    ← minificeret bundle: three.js + prototype (~587 KB, 159 KB gzip) – committet
│   ├── src/kit.js            ← materialer, procedurale teksturer (bane, emblem, skilte), geometri-hjælpere, shaders
│   ├── src/world.js          ← stadier, identiteter, layout, bygningskatalog (4 niveauer pr. bygning)
│   ├── src/main.js           ← renderer, static batching, "liv"-lag, kamera/input, UI, statistik
│   ├── src/timeline.js       ← rigtige motor-states (10 min / 1 t / 10 t / 100 t)
│   ├── shoot.js / perf.js    ← Playwright-screenshots og målematrix
│   ├── sweep.js              ← fejl-sweep (108 visninger)
│   ├── contact-sheets.py     ← kontaktark (Pillow)
│   └── package.json          ← three@0.170.0 + esbuild (kun devDependencies)
└── screenshots/              ← 23 JPEG + timeline/ + closeups/ (m. kontaktark) + render-stats.json + perf-matrix.json
```

**Kør:** åbn `prototype/index.html`. **Genbyg:** `cd prototype && npm install && npm run build`.
**Screenshots:** `node shoot.js` (kræver Playwright/Chromium). **Målinger:** `node perf.js`.
URL-parametre til test: `stage=1..4`, `match=1`, `time=day|dusk|night`, `pal=0..3`, `crest=0..2`,
`id=balanced|talent|academy|community|commercial|giant`, `sel=<bygning>`, `preview=1`, `rot=0..3`, `reduced=1`,
`batch=0`, `shadows=0`, `zoom=<faktor>`, `ui=0|top`, `state=10min|1h|10h|100h`, `closeup=<bygning>&lvl=1..4`.

## Prototypens funktioner

| Krav | Løsning i prototypen |
|---|---|
| Stadie 1–4 | Chips øverst. Grunden (hegnet område) vokser for hvert stadie, og en byggeplads med drejende kran står på næste udvidelsesgrund (tryk på den → "Jump to stage N"). |
| Kampdag til/fra | Instanseret publikum på alle tribuner (bob + "GOAL!"-hop + Mexican wave i vertex-shaderen), fulde parkeringspladser, busser i busterminalen, fans der går fra P-plads/busser til indgangene, mere trafik på vejen, 22 spillere + dommer i kamp. Tænder lysmaster ved skumring/nat. |
| Klubfarver/emblem | 4 paletter (🎨) og 3 emblemformer (🛡). Primær/sekundær farve er delte materialer → tage, sæder, LED-bånd, flag, spillertrøjer, fans, busser, skilte, billboards skifter uden ny geometri. Emblem og navneskilt tegnes på canvas. |
| Identitet (5) | Vælger nederst. Ændrer bygningsniveauer + ekstra rekvisitter (se tabel). |
| Pan/zoom/rotation | 1 finger = pan (jorden "klistrer" til fingeren), pinch/hjul = zoom mod fingerpunkt, ⟲/⟳ = 90°-trin (4 vinkler). |
| Tryk på bygning | Raycast mod pick-bokse → ring + svævende markør, kameraet flyver hen, infopanel med niveau, beskrivelse, næste niveau og **"Preview upgrade"** (bygger næste niveau på stedet; grøn markering). |
| Animationer | Se animationsliste. "Calm" (reduceret bevægelse) fryser verdens-uret og gør kamerabevægelser øjeblikkelige; respekterer også `prefers-reduced-motion`. |
| FPS/draw calls | Overlay (FPS-knap): fps, draw calls, trekanter, instanser – inkl. skyggepassagen. |

## Stadiedefinitioner (ejerens labels)

1. **Small grassroots club** – slidt græsbane med rækværk, træbænke og to små dugouts, træpavillon med klubfarvet tag +
   omklædningscontainer, grus-P, madvogn, merchandise-bod, legeplads, hæk som skel. Børne-/førsteholdstræning på banen.
2. **Growing talent club** – vedligeholdt bane med overdækket tribune + ståterrasse og 4 lave master, murstensklubhus,
   akademihus, scouthytte, 2 træningsbaner med hegn, asfalt-P med lygtepæle, kiosk, madboder, fanplads med statue,
   portakabin-kontor, femmandsbur. Grunden udvides mod nord/øst; metalhegn.
3. **Professional football club** – lukket stadion (~12k) med 4 overdækkede tribuner, logebånd, store hjørnemaster,
   resultattavle; moderne klubhus, akademibygning med kollegium, performance-/sportsvidenskabscenter, HQ, klubhotel,
   3 trænings­baner med lys, oplyst P + busterminal, klubbutik, food court, community park.
4. **International football empire** – arena (~45k): to ringe, hjørnefyld, gennemgående tag med LED-ring og taglys,
   facade med klubfarvede finner; HQ-tårn, flagship club centre (tårn), elite talent campus med indendørs hal, indendørs
   dome, global scouting hub med paraboler, hotel + mediecenter, megastore med LED, food hall, multi-storey P +
   busstation, hall of fame med guldpokal, 5+ floodlit træningsbaner, banner på hele skelhegnet.

Stadierne kan senere mappes til spillets eksisterende `visualTier()` (TIER_STEPS 1/3/6/12) i `game/grounds.ts`;
niveaunavnene for klubhus/akademi/P/butik/mad er genbrugt fra `CLUBHOUSE_STAGE`, `ACADEMY_STAGE`, `PARKING_STAGE`,
`SHOP_STAGE`, `FOOD_STAGE`.

## Bygningskatalog (4 visuelle niveauer pr. bygning)

Basisniveau pr. stadie (1/2/3/4) – 0 = ikke bygget. Identitetsbonus lægges oveni (maks. niveau 4).

| Bygning | Niv. 1 | Niv. 2 | Niv. 3 | Niv. 4 | Basis S1–S4 |
|---|---|---|---|---|---|
| Stadium | Grass pitch & rail | Community ground (overdækket tribune, terrasse, 4 master) | Club stadium 12k (4 tribuner, tag, logebånd, store master) | International arena 45k (2 ringe, LED-tagring) | 1/2/3/4 |
| Training ground | Worn practice pitch | + hegn | + lysmaster | + dugout/glas, elite | 0/2/3/4 (antal 0/2/3/5) |
| Clubhouse | Club pavilion (træ) | Brick clubhouse | Modern clubhouse (solceller) | Flagship club centre (tårn) | 1/2/3/4 |
| Academy | Academy house | Academy building | Talent centre + kollegium | Elite talent campus + hal | 0/1/2/3 |
| Parking | Gravel lot | Asphalt car park | Lit car park + bus bay | Multi-storey + bus station | 1/2/3/4 |
| Fan shop | Merch stall | Kiosk | Club store | Megastore (LED) | 1/2/3/4 |
| Food | Food cart | Food stalls | Food court | Food hall | 1/1/2/4 |
| Headquarters | Portakabin | Office block | Headquarters | HQ tower | 0/1/2/4 |
| Performance | Gym | Performance centre | Sports-science lab | Indoor dome | 0/0/2/4 |
| Recruitment | Scout hut | Scouting office | Analytics centre (parabol) | Global scouting hub | 0/1/1/3 |
| Hotel & media | Club café | Media room | Club hotel | Hotel & media centre | 0/0/1/3 |
| Community park | Playground | + 5-a-side cage | + picnic | Community hub | 1/1/2/2 |
| Fan plaza | Club statue | Fan plaza (flagring) | + museum | Hall of fame (pokal) | 0/1/2/3 |

### Identiteter (synlig vægtning)

| Identitet | Bonus | Ekstra visuelt |
|---|---|---|
| Talent Factory | +2 træningsbaner, Recruitment +2, Academy +1 | Scout-tårne ved hver træningsbane, billboard "TALENT FIRST" |
| Academy Powerhouse | Academy +2, +1 træningsbane, Performance +1 | Ungdomshold (mindre spillere i sekundærfarve), "BUILT FROM WITHIN" |
| Community Club | Community +2, Food +1 | 60 % flere træer, cykelstativer, dobbelt så mange gående familier, "OUR TOWN · OUR CLUB" |
| Commercial Powerhouse | Shop +2, Hotel +2, HQ +1, Parking +1 | 3 billboards, 2 LED-skærme, "MEGASTORE OPEN" |
| Sporting Giant | Stadium +1, Plaza +2, Performance +1 | Hall of fame tidligt, guld-spir ved arenaen (S4), "CHAMPIONS" |

## Stilregler (art bible i kort form)

- **Form:** lav polygon, flade flader, `flatShading` – ingen glatte normaler. Kasser, prismer, 4–10-kantede cylindre.
  Hjørner må gerne være skarpe; detaljer læses via silhuet og farve, ikke tekstur.
- **Teksturer:** kun hvor information kræver det (banens linjer/striber, emblem, navneskilt, billboards) – alle
  procedurale canvas-teksturer. Ellers ensfarvede materialer (≈35 delte materialer).
- **Palette:** varme, lidt mættede naturfarver (græs `#6db24f`, sti `#e4dccb`, asfalt `#4b5059`), neutrale bygninger
  (hvid/beton/tegl) – **klubbens to farver er accentfarven** (tage, sæder, bånd, flag, trøjer). Max ~15 % af en bygning i
  klubfarve, så alle paletter fungerer.
- **Skala:** 1 enhed ≈ 1 m, men mennesker er overdrevet (1,35×) og banen komprimeret (30×20) – læsbarhed før realisme.
- **Lys:** én sol (retningslys med bløde skygger) + himmel/jord-hemisfærelys; ACES tone mapping. Nat: vinduer gløder
  varmt, lampehoveder og LED er emissive, 4 rigtige spotlights + additive lyskegler.
- **Liv:** alt der bevæger sig er instanseret; intet bevæger sig hurtigt eller blinker (≤ 1 Hz pulser).

## Kamera

Ortografisk, elevation 35,26° (klassisk isometri), azimut 45° + n·90° (4 faste vinkler, glidende overgang).
Zoom 0,8×–9× af "fit"; pan begrænset til grunden + margin. Portræt starter 1,6–1,9× zoomet ind på klubkernen; landskab
viser hele grunden. Tap fokuserer og forskyder målet, så bygningen ikke dækkes af infopanelet.

## Animationsliste

1. Træningsøvelser: rondo (bold sendes rundt), sprintlinjer, pasningspar, afslutninger med målmand, smålege, kampe med
   formation der følger bolden; løbe-hop og retning efter fart.
2. Kamp: 22 spillere + dommer, bold, "GOAL!"-toast hvert 16–26 s → publikum hopper.
3. Publikum: individuelt bob (shader, fase pr. instans), Mexican wave rundt om stadion hvert 34. s.
4. Fans går fra P-plads/busser/indkørsel til stadionindgange (kampdag); familier/ansatte går mellem bygninger ellers.
5. Trafik på hovedvejen i begge retninger, klubbusser i klubfarver.
6. Flag vajer (vertex-shader, flat shading giver folder gratis).
7. Byggekran drejer på næste udvidelsesgrund.
8. Lysmaster tænder (skumring/nat + kampdag), vinduer gløder, LED-bånd lyser i klubfarve.
9. Valgt bygning: pulserende ring + svævende markør; kamera-tweens ved valg/stadieskift/rotation.
10. UI: toast-pop (slås fra ved reduced motion).

Ikke lavet endnu (forslag): bygninger der "vokser op" ved opgradering, fyrværkeri ved oprykning, skyer/skyggeskyer,
regn/sne, fugle, svævende indtægts-ikoner over bygninger.

## Performance – målt (headless Chromium + SwiftShader, 390×844 @2x)

Tal fra `renderer.info` **inkl. skyggepassagen** (`screenshots/perf-matrix.json`; kampdag målt om natten). Default-zoom.

| Stadie | Kampdag | Draw calls (batched + skygger) | uden skygger | **uden batching** | Trekanter (m. skygger) | Instanser |
|---|---|---|---|---|---|---|
| 1 | nej / ja | 73 / 74 | 41 / 42 | 383 / 385 | 45k / 49k | 1.0k / 1.1k |
| 2 | nej / ja | 85 / 88 | 48 / 51 | 807 / 811 | 50k / 65k | 1.0k / 1.5k |
| 3 | nej / ja | 92 / 95 | 52 / 55 | 1 222 / 1 226 | 57k / 94k | 1.0k / 2.6k |
| 4 | nej / ja | 79 / 82 | 43 / 46 | 2 011 / 2 012 | 68k / 148k | 1.0k / 5.2k |

**Hovedpointe:** *static batching* (alle statiske meshes med samme materiale flettes til ét) holder draw calls på
40–55 (80–95 med skygger) **uanset stadie**, mod op til 2 000 uden. Trekanter er moderate; den dyreste scene
(S4 kampdag, ~4 900 fans) er ~150k trekanter inkl. skygger. Publikum har LOD: 12-trekants boks når der er zoomet ud,
24-trekants figur tæt på.

**Hvad det betyder på iPhone (estimat, IKKE målt):** FPS i headless SwiftShader (≈20 fps, CPU-rendering) siger intet
om en iPhone-GPU. Erfaringsmæssigt klarer A13+ (iPhone 11 og nyere) 100–200 draw calls og 200–500k trekanter ved
60 fps i WebGL/GLES; budgettet herunder ligger et godt stykke under. Største reelle risici på enhed er
**fill-rate** (pixel ratio 3 på Pro-modeller + skyggekort + additive kegler) og **varme/batteri** i et idle-spil der
står åbent længe.

### Performance-budget (forslag til produktion)

| Post | Budget |
|---|---|
| Draw calls (hovedpas + skygge) | ≤ 120 (mål 90) |
| Trekanter synlige | ≤ 250k (kampdag S4), ≤ 80k normal |
| Instanser | ≤ 8k fans, ≤ 300 spillere/gående, ≤ 150 biler |
| Teksturer | ≤ 8 MB GPU-hukommelse (canvas 512–1024 px) |
| Skyggekort | 2048² på A14+, 1024² ellers; **statisk skyggekort** re-renderes kun ved ændring + blob-skygger under figurer |
| Pixel ratio | maks 2; dynamisk sænkning til 1,5 hvis frame-tid > 20 ms |
| Frame rate | 60 fps i fokus, **30 fps eller pause** når spilleren står stille/appen er i baggrunden (idle-spil!) |

## Integration i React Native / Expo

**Anbefalet sti:** `expo-gl` + `three` + `@react-three/fiber/native` (eller ren three uden r3f, som prototypen).
- Koden i `src/*.js` er ren three.js uden DOM-afhængigheder ud over canvas-teksturer → canvas-tegning skal erstattes
  (fx forrenderede PNG-atlas for emblem/skilte genereret ved klubskift, `expo-2d-context`, eller Skia → texture).
- Input: React Native Gesture Handler (pan/pinch/tap) i stedet for pointer events; raycast-logikken genbruges.
- UI (header, panel, knapper) laves i almindelige RN-komponenter oven på `GLView` – som i dag.
- Spillets `game/grounds.ts` (visualTier, facility-niveauer) føder direkte `levelsFor()`.

**App-størrelse:** three.js minificeret ≈ 0,6 MB (≈ 0,15 MB gzip; tree-shaken ned mod 0,45 MB), r3f ≈ 0,15 MB,
`expo-gl` native modul ≈ 1–2 MB pr. platform. Prototypens assets = 0 KB (alt procedural). Med CC0/glTF-modeller:
typisk 1–5 MB ekstra (komprimeret glb + KTX2). **Samlet: ca. 2–4 MB** – lille ift. AdMob/RevenueCat-SDK'erne.

**Alternativer:** (a) *Filament* (`react-native-filament`, Margelo) – native PBR-renderer, bedre ydeevne/varme, men
glTF-only arbejdsgang og mindre fleksibel procedural geometri; (b) *Skia-fallback* – forrender 3D-scenen til
sprites (kollapser mod retning B, mister dynamisk lys); (c) Unity-as-a-library – kraftigst, men +30–60 MB og tung
integration. expo-gl kræver **dev build/EAS** (ingen ændring er lavet her) og er afhængig af en Expo-vedligeholdt
GL-bro, der historisk har haltet efter three-versioner.

## CC0-/frie assets (opdateret brief)

Netværket i dette miljø blokerer kenney.nl og opengameart.org (HTTP 403 fra proxy), så **ingen CC0-assets er
hentet** – alt er egenproduceret i kode. Retning C passer dog godt til CC0 low-poly glTF (Kenney "City Kit",
"Car Kit", "Nature Kit"; Quaternius "Ultimate" packs; KayKit "City Builder"): samme flat-shaded stil, og de kan farves
med vores delte klubfarve-materialer. Anbefalet proces: hent kun pakker hvor kildesiden selv angiver **CC0**, gem
kildeside-URL + licenstekst + filliste + størrelse i `LICENSES.md`, konverter til komprimeret `.glb` (meshopt/Draco)
og flet via samme static-batching. Forventet størrelse: 50–300 KB pr. bygning, 1–5 MB i alt. Personer/biler bør
fortsat være vores egne simple instanserede meshes (performance).

## Vurdering

| Kriterium | Vurdering |
|---|---|
| **Grafisk kvalitet** | ★★★★☆ – rigtigt lys, skygger, dag/nat og tusindvis af levende figurer giver "levende verden"-følelsen ejeren beder om; kampdag om natten er retningens stærkeste billede. Svaghed: procedurale kasser er rene men generiske – for at nå topniveau (Top Eleven/Soccer Manager-lign.) skal hero-bygninger (stadion, klubhus) modelleres af en 3D-artist eller erstattes af CC0/kommissionerede modeller. |
| **Mobil-performance** | ★★★☆☆ – målt budget er fint (≤ 95 draws, ≤ 150k tris), men realtids-3D bruger mere batteri/varme end sprites (A/B). Kræver frame-throttling og statiske skygger for et idle-spil. Ikke målt på iPhone. |
| **Udviklingstid** | Prototype: ~1 dag. Produktion (RN-integration, gestures, 13 bygninger × 4 niveauer i finere kvalitet, opgraderings-animationer, perf-tuning på 3–4 enheder, QA): **ca. 6–10 uger** for én udvikler med 3D-erfaring. |
| **Vedligeholdelse** | God: nye niveauer/bygninger = kode/glb + én linje i kataloget; klubfarver/identitet er parametre, ikke nye billeder (A/B skal forrendere/tegne varianter pr. farve). Risiko: expo-gl/three-opgraderinger og GL-specifikke fejl på enkelte Android-enheder. |
| **Omkostninger** | Ingen licensomkostninger (three MIT, CC0). Valgfri kommissioneret 3D-art (estimat): stilguide + 6 hero-bygninger × 4 niveauer ≈ 24 modeller à 1–3 dage → **ca. 30–60 artist-dage ≈ 90.000–250.000 kr.** afhængigt af freelancer/land; alternativt kun stadion + klubhus (8 modeller) ≈ 30.000–80.000 kr. |

## Risici

1. **Batteri/varme** i et idle-spil med kontinuerlig 3D-rendering → throttling/pausering er obligatorisk.
2. **expo-gl-modenhed** (kontekst-tab ved baggrund/forgrund, Android-driverfejl, ingen WebGL2-funktioner på ældre
   enheder) – skal testes tidligt på rigtige enheder.
3. **Canvas-teksturer** findes ikke native → kræver alternativ til emblem/skilte.
4. **Kunstnerisk loft** for procedural geometri; uden artist-tid kan resultatet ende "pænt men generisk".
5. **Kompetence**: kræver 3D/three-erfaring i teamet; A/B kan vedligeholdes af en 2D-designer.
6. **Kollision med eksisterende kode:** nuværende `Grounds.tsx`/`GroundsArt.tsx`/SVG-sprites skal erstattes eller køre
   parallelt bag et feature-flag; ingen app-kode er ændret i denne opgave.

## Renderet vs. ikke renderet

- **Renderet (første runde, nu genrenderet som JPEG – se opdatering øverst):** 23 screenshots i headless Chromium med SwiftShader (CPU-WebGL), deviceScaleFactor 2,
  390×844 + to 1280×800-oversigter; render-statistik pr. screenshot (`render-stats.json`) og målematrix
  (`perf-matrix.json`). Animationstid er låst (`t=12`) for reproducerbare billeder.
- **Ikke renderet/målt:** ingen iPhone/Android-måling, ingen RN/expo-gl-integration, ingen reel FPS på GPU, ingen
  test af kontekst-tab, ingen CC0-modeller (netværk blokeret), ingen lyd. FPS-tal i screenshots (≈20) er SwiftShader og
  må **ikke** tolkes som enheds-FPS.

## Screenshots

| Fil | Indhold |
|---|---|
| `01-stage1-grassroots.jpg` … `04-stage4-international-empire.jpg` | De fire stadier (dag) |
| `05-stage3-matchday-day.jpg`, `06-stage3-matchday-night-floodlights.jpg` | Kampdag dag vs. nat (sammenlign med 03) |
| `07-stage4-matchday-dusk.jpg`, `08-stage2-matchday-dusk.jpg` | Kampdag skumring |
| `09`–`13-stage3-identity-*.jpg` | Talent Factory, Community Club, Commercial Powerhouse, Academy Powerhouse, Sporting Giant |
| `14-stage3-colours-crimson-round.jpg`, `15-stage3-colours-violet-diamond.jpg` | Farve-/emblemvarianter |
| `16-stage3-tap-clubhouse-info.jpg`, `17-…-upgrade-preview.jpg`, `18-stage4-tap-stadium-zoom-night.jpg` | Tap/zoom på bygning, infopanel, opgraderings-preview |
| `19-stage4-rotated-view.jpg` | Kamera drejet 180° |
| `20-stage1-closeup-training-life.jpg` | Nærbillede af træning (liv) |
| `21-stage3-reduced-motion-forest.jpg` | Reduceret bevægelse + Forest-palette + Community |
| `overview-stage4-matchday-dusk-1280.jpg`, `overview-stage3-day-1280.jpg` | Oversigter 1280×800 |

## Tilføjet af lead-researcher (2026-12-03)

`prototype/dist/app.bundle.js` (566 KB, three.js r170 + prototype, MIT-licens for three.js som i `LICENSES.md`) er nu committet med `git add -f`, fordi repoets `.gitignore` udelukker `dist`. Prototypen kan derfor åbnes direkte fra branchen: åbn `prototype/index.html` i en browser (ingen server, ingen build). Bundlen er genbygget med `npm run build` fra den committede `src/` og verificeret i headless Chrome (trin 4 kampdag, ingen JS-fejl). Genbyg efter ændringer i `src/` med `npm ci && npm run build`.
