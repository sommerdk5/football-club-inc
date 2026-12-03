# 07 – Effektiv implementering: mest muligt af A's kvalitet for markant mindre arbejde ("A-lean")

**Ejerens krav:** 11–17 personuger (A's eget estimat) er for meget. Find en model, der giver det meste af den visuelle kvalitet for markant mindre udvikling. Prioritet: bygningskvalitet, synlig progression, sammenhængende stil og mobilydelse frem for avancerede animationer. **Ejeren har valgt retning A**, så modellen er en "slank A".

**Kort svar:** **A-lean.** A's egen tegnekode (uændret) køres én gang i et build-script i headless Chrome og bages til gennemsigtige WebP-sprites pr. bygning og niveau. Hver sprite får tre lag (base + primær- og sekundærfarvemaske), så alle klubfarver kan gendannes eksakt. Appen tegner kun billeder plus crest og klubnavn som vektor. Oven på det kommer 3 billige animationslag. **Estimat: 5,5–7,5 personuger for kernen (V0–V3), 6,5–9 med valgfri V4**, mod A's 11–17. Prototype, renders og målinger ligger i `lean/`. Etaperne står i `08-etaper.md`.

## 0. Hvad er verificeret, og hvad er antaget

| Påstand | Status |
|---|---|
| A-lean ser ud som A på trin 1–4, kampdag, tidslinje og nærbilleder | **Renderet** i headless Chrome 390 × 844 @2x side om side (kontaktark nedenfor) |
| Recolour er eksakt (alle paletter fra 3 lag) | **Målt:** 948 mio. farvekanaler sammenlignet mellem A tegnet direkte i Navy/Gold og A-lean sammensat fra lag. Gennemsnitlig afvigelse 0,04/255, maks. 10/255 |
| Svg-tilnærmelsen af recolour (`K·(1−m) + c·m`) | **Målt i Python** på trin 1–4-sprites: gennemsnit 2/255, maks. 64/255 (på hvide kantlys over klubfarve). Ikke testet i react-native-svg |
| Frame-tid | **Målt i headless Chrome med software-rendering** (kun relativt): A 1,8 → 20,6 ms (trin 1 → trin 4 kampdag, p95 31 ms). A-lean ligger fladt på 10–12 ms, domineret af ét stort grundbillede, som er billigt på en GPU (vurdering) |
| Ydelse, hukommelse, varme og app-størrelse på iPhone | **Ikke målt.** Ingen enhed. Skal måles i V0 (`08`) |
| Kenney-licenser | **Verificeret førstehånds** via OpenGameArt-siderne (uploader Kenney, licensfelt CC0) og `License.txt` i hver zip. **kenney.nl selv svarer 403** til denne klient. Se `assets-samples/LICENSES.md` |
| quaternius.com, kaylousberg.com, poly.pizza, ambientcg.com, creativecommons.org | **Blokeret** fra sessionen. Ikke omgået, ikke verificeret |
| Estimater i personuger | **Vurdering** ud fra prototypen og A's kode |

## 1. Sammenligningsmatrix

Skala 1–5 (5 = bedst). Udviklingstid er for A's omfang (fire trin, ca. 15 bygningstyper × 4 niveauer, kampdag) for én RN-udvikler. Omkostning er 0 kr. i alle rækker, medmindre andet er nævnt (intet købt).

| Mulighed | Bygnings-kvalitet | Synlig progression | Stil-sammenhæng | Mobil-ydelse (estimat) | Udviklingstid | Vedligehold | Omkostning |
|---|:-:|:-:|:-:|:-:|---|---|---|
| **1. Procedurelt tegnede bygninger ved runtime** (A som planlagt, port til Skia) | 5 (skarp ved al zoom) | 5 | 5 | 3: kræver `Picture`-cache, atlas og crowd-tekstur, ellers for tungt på trin 4-kampdag | **11–17 pu** (A's estimat. Porten af kataloget alene 4–6) | 4: én kilde, men hver ændring er Skia-kode | 0 |
| **2. Forrenderede iso-sprites med gennemsigtig baggrund, bagt fra A's egen kode (A-lean)** | 4–5 (som A op til bake-skala: 2× til oversigt, 4× til nærbilleder) | 5 (A's niveauer 1:1) | 5 (samme kode, samme lys) | **5**: kun billeder. 2–3 draw calls med `Picture` + `Atlas` | **5,5–7,5 pu** (kerne) | 4: ret A-koden og re-bake (ca. 1–3 min) | 0 |
| **3. Modulært kit** (fliser, vægge, tage og props sat sammen pr. niveau ved runtime) | 3–4 (gentagelse synlig, svært at lave "hero"-bygninger) | 4 | 4 (én kilde) | 4: mange små sprites, men samme atlas | 8–12 pu (kitdesign + composer + layout pr. bygning × niveau) | 3: komposition pr. bygning skal vedligeholdes | 0 |
| **4. Gratis CC0-pakker (Kenney)** | 2D-iso: 2 (99–132 px, andet lys). 3D bagt i A-lys: 3 (afrundet "Kenney-look") | 1–2: ingen stadion-, klubhus- eller akademi-progression | 2 som bygninger (bryder A), 4 som baggrund | 5 (sprites) | 1–2 pu (kun omgivelser) | 4 | 0 (CC0, kreditering valgfri) |
| **5a. Egen 3D-bake** (simple modeller → three.js-bake, B's pipeline) | 4 | 4 | 3–4: ny stil, der skal designes, for at matche A | 5 | 8–12 pu (modellering af hele kataloget) | 3: re-bake + modeller | 0 (eller betalt 3D-artist) |
| **5b. Håndtegnet vektor** (illustrator i Figma/Inkscape → sprites) | 5 | 5 | 4–5 med stærk art direction | 5 | 6–12 pu illustrator (ca. 60 tegninger) + 3–4 pu udvikler | 2: ændringer kræver illustrator | Kun hvis betalt. Ikke nødvendigt for A |
| **6. Statiske bygninger + få animationslag** (gælder alle ovenfor) | – | – | – | +1: det er det billigste sted at spare | −30–50 % af animationsarbejdet | + | 0 |

**Konklusion på matrixen:** Mulighed 2 (A-lean) har samme bygningskvalitet, progression og stil som 1, bedre mobilydelse og cirka halv udviklingstid. Den bliver ikke slået af 3 eller 5, fordi **A's tegnekode allerede *er* et modulært kit** (`box`, `gable`, `flatRoof`, `windows`, `solar`, `awning` …) med en fælles lysregel. At bage den giver kittets fordele gratis, uden en runtime-composer. Kenney-pakkerne (4) er kun egnede til **omgivelser** (forstadshuse, by, biler) uden for klubbens egne bygninger. Se `lean/renders/kenney-vs-a.png`.

## 2. CC0-assets: hvad passer til A (verificeret)

- **Licens:** Alle de testede Kenney-pakker (Isometric City/Buildings/Vehicles/Landscape/Road Tiles, Sports Pack, City Kit Suburban/Commercial/Roads, Car Kit, Nature Kit, Mini Characters, Modular Buildings) er **CC0**: kommerciel brug og videredistribution i en app er tilladt, og kreditering er ikke krævet. Samples, URL'er, hashes og `License.txt` ligger i `assets-samples/`.
- **OpenGameArt generelt:** Licensen er pr. asset. Kun CC0, eller CC-BY/OGA-BY med navngivning i Credits. **GPL, CC-BY-SA, NC og ND er udelukket** (share-alike/copyleft passer ikke til en lukket App Store-app).
- **Stil-fit (renderet):** `lean/kenney-bake/` renderer Kenney City Kit- og Car Kit-modeller med A's kamera (2:1, 34 px pr. højdeenhed) og A's lysregel (top +6 %, venstre −6 %, højre −26 % mod navy). Resultatet: `lean/renders/kenney-vs-a.png`. Proportioner og lys passer, men formsproget (afrundede kanter, Kenney's colormap) er genkendeligt. **Anbefaling:** brug kun som baggrund og omgivelser (V4), ikke til klubbens bygninger.

## 3. Den anbefalede slanke model: A-lean

### 3.1 Pipeline (prototype: `lean/bake/`)
1. `bake.html` indlæser A's `engine.js`, `art.js` og `scene.js` **uændret** (kopieret fra `claude/visual-direction-a` @ `53b93a0` til `lean/src-a/`).
2. For hvert statisk objekt tegnes A's egen `draw()` tre gange: med klubfarver sort (**K**), primær hvid (**P**) og sekundær hvid (**S**). A's farvemodel (`shade`/`mix`/`rgba`) er lineær i klubfarven, så **enhver** palette gendannes eksakt som `K + primær·(P−K) + sekundær·(S−K)`. Én farvebetingelse i A (madbodens parasol: `secondary === '#FFFFFF'`) blev fundet af valideringen og håndteres.
3. **Crest og klubnavn bages ikke.** Kaldene opfanges og gemmes som matrix + argumenter, og appen tegner dem som vektor. Det overholder `ART_LICENSE.md` og alle tre crest-former.
4. Flag og guirlander får 6 frames, publikum på kampdag 2 frames. Alt andet er statisk (`R.motion = false`).
5. Resultat: WebP (lossless for lag med klubfarve, q90 for grund) + `manifest.json`. De 8 trinlayouts + figurer bages på ca. 30 sek. Med 4 tidslinjer og 24 nærbilleder ved 4× tager det ca. 10 min inkl. WebP-komprimering. Bagningen er deterministisk.

### 3.2 Runtime (prototype: `lean/prototype/lean.js`, ca. 200 linjer)
- Lag 0: ét grundbillede pr. trin (terræn, veje, baner, P-pladser).
- Statiske sprites, dybdesorteret med A's egen regel (`behind`/`depthSort`).
- **3 billige animationslag:** (1) spillere og bold på baner, (2) flag/guirlander og publikum, (3) trafik, busser og fans på kampdag. A's egen figurlogik (`actors()`) genbruges uændret. Kun `person`/`car`/`bus`/`ball`/`cone` er skiftet til sprite-blits fra et atlas med farvemasker (trøje, shorts, kasket, bil).
- Ingen bygnings- eller terrænkode i appen. Det mapper 1:1 til Skia (`Picture` til statisk lag + `Atlas` til figurer) eller til react-native-svg `<Image>` (som `IsometricSprite` i dag).

### 3.3 Skia eller den nuværende react-native-svg

| | react-native-svg 15.16 (i dag) | @shopify/react-native-skia 2.14 (bundlet til SDK 58) |
|---|---|---|
| Statiske sprites (ca. 50–175 billeder) | Ja (som `IsometricSprite`) | Ja, optaget som `Picture` (gen-optages ved køb/trinskift) |
| Eksakt recolour | Nej. Tilnærmelse med `feColorMatrix` (native på iOS i 15.16) over basen: målt gns. 2/255, maks. 64/255 | **Ja** (`ColorFilter` + `BlendMode.Plus`), én gang pr. palette, cachet |
| Animerede figurer (op til ca. 300) | Dyrt: hver propændring gentegner hele SVG'en på CPU. Hold ≤ 48 som i dag | **Ét `Atlas`-kald** + Reanimated på UI-tråden |
| Expo Go / EAS | Ja / ja | **Ja / ja** (Skia er i Expo Go, ingen config plugin) |
| Migreringsrisiko | Ingen (findes) | Ny native afhængighed. App-størrelse anslået +4–8 MB (skal måles). Tekst og tilgængelighed i RN-overlay |
| Anbefaling | V1 kan gå her, hvis V0 viser, at Skia ikke kan bruges | **Foretrukket fra V1/V2**, afgøres i V0 på iPhone |

### 3.4 Hukommelse og størrelse (målt på prototypens filer)

| | Trin 1 | Trin 2 | Trin 3 | Trin 4 | Trin 4 kampdag |
|---|---|---|---|---|---|
| Unikke sprites | 50 | 84 | 133 | 172 | 174 |
| Download (grund + sprites, WebP) | 0,23 MB | 0,40 MB | 0,59 MB | 0,84 MB | 1,5 MB |
| Dekodet (RGBA, inkl. hele øen som grund) | 33 MB | 34 MB | 43 MB | 55 MB | 63 MB |

Alle 8 trinlayouts for én identitet fylder 4,3 MB, figurer/biler 0,1 MB. Grundbilledet for hele øen ved 1,25× fylder alene 26 MB dekodet. **I produktion** beskæres det til den ejede grund og deles i fliser, og det låste land tegnes som et billigt mønster (vurderet 8–12 MB). Så holder hukommelsen sig under budgettet på 64 MB (`02 §4`). Nærbilleder bages ved 4× kun for hero-bygninger.

### 3.5 Estimat for A-lean (personuger, se `08` for etaperne)

| Arbejdspakke | A (fuld, A's estimat) | **A-lean** | Hvorfor billigere |
|---|---|---|---|
| Motor (projektion, kamera, sortering, cache, hit-test) | 2–3 | **1,5–2** (V1/V2) | Kun billeder. Hit-test og layout genbruges |
| Bygningskatalog ≈ 15 typer × 4 niveauer | 4–6 | **1,5–2,5** (V1/V2) | Ingen port: A's kode bages uændret. Kun tilpasning til spillets plots og 11 kontorer |
| Figurer, træning, kampdag, crowd | 2–3 | **1–1,5** (V3) | A's figurlogik genbruges. Crowd og flag som flipbooks |
| Kobling til `visualStages`/trin, plots, udvidelse | 1–2 | **1** | `clubStage` + mapping findes (tidslinje-harness) |
| Performance-tuning, LOD, Reduce Motion | 1–2 | **0,5** | Statiske billeder er lavrisiko |
| Spike + QA på fysiske enheder | 1 | **1** (V0 + løbende) | – |
| **I alt** | **11–17** | **5,5–7,5** (+ V4 valgfri 1–1,5) | |

### 3.6 Hvilken kvalitet ofres (ærligt)

1. **Uendelig vektorskarphed ved maks. zoom.** Sprites er skarpe op til deres bake-skala (2× for oversigt, 4× for hero-bygninger). Ved zoom ud over det bliver de bløde (se nærbilleder). A's kode kan altid re-bages til højere skala mod mere hukommelse.
2. **Animationer:** Træer svajer ikke, og der er ingen Mexican wave, skyer, fugle, græsslåmaskine, roterende parabol eller blinkende HQ-lys. Publikum har 2 frames, flag 6. Spillere har 3 gangfaser (A tegner kontinuerligt).
3. **Fri komposition ved runtime:** En ny bygningsvariant kræver en re-bake (minutter), ikke bare en parameter. Det er ikke et problem for spilleren, kun for udviklerens workflow.
4. **Farvebetingelser i kunsten** (hvis farve X, så Y) skal undgås eller laves som varianter. Der var én i A.
5. **App-størrelse:** ca. 1–5 MB kunst afhængigt af identiteter og skala, mod ≈ 0 MB for ren vektor.
6. **Bevares fuldt:** A's bygningsdesign, de fire niveauer pr. bygning, trinprogressionen, klubfarver (alle paletter eksakt), crest, navn, læsbarhed og tap-mål.

## 4. Renders (alle i `lean/renders/`, headless Chrome, ikke iPhone)

| Kontaktark | Indhold |
|---|---|
| `kontaktark-A-vs-lean-trin1-4.png` | A (live vektor) over A-lean (sprites): trin 1–4 + kampdag trin 3 og 4, Crimson/White |
| `kontaktark-A-vs-lean-navy-round.png` | Samme i Navy/Gold med rundt crest (beviser recolour + crest uden re-bake) |
| `kontaktark-tidslinje-portrait.png` / `-landscape.png` | **Samme klub** (rigtig motor + autopilot, seed 7) efter 10 min / 1 t / 10 t / 100 t, A og A-lean |
| `kontaktark-closeup-*.png` | Nærbilleder af klubhus, tribuner, akademi, shop, mad og kontorer i niveau 1–4, A og A-lean |
| `kenney-vs-a.png` | Kenney CC0 3D (originalt lys / A-lys) |
| `stages/`, `timeline/`, `closeups/` | Enkeltbilleder + `render-stats*.json` (frame-tider, antal draws) |

Kør selv: `node lean/specs.mjs && node lean/bake/run-bake.mjs && python3 -I lean/bake/compress.py lean/prototype/assets`. Prototypen åbnes med `npx http-server lean` → `/prototype/index.html?stage=4&md=1&pal=1&crest=round&debug=1` eller `?layout=tl-100h`.
