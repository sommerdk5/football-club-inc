# 05 – Endelig sammenligning: A, A-lean, B og C (til ejeren)

**Status 2026-12-03:** Ejeren har valgt **retning A**. Anbefalingen er at bygge den som **A-lean** (`07`), i etaperne i `08`. B og C beskrives kun kort til dokumentation.

Grundlag: `origin/claude/visual-direction-a` @ `53b93a0`, `-b` @ `f754990` (rettet i `0667718`), `-c` @ `5963314` (rettet i `5cdb71a`). Jeg har læst README, LICENSES og koden og **selv renderet alle prototyper** i headless Chrome ved 390 × 844 @2x. **Intet er målt på en iPhone.** Ydelsestal fra headless-browser bruger software-rendering og er kun relative. Alle tidsestimater, omkostninger og mobil-ydelse er **estimater**, medmindre der står "målt".

## 0. Kontaktark

| Ark | Indhold |
|---|---|
| `sammenligning/kontaktark-retninger-trin1-4.png` | **Alle retninger side om side**, trin 1–4: nuværende main, A, A-lean, B, C. A, B og C er hver retnings egne screenshots, mens A-lean og main er renderet af mig. B og C bruger egne fiktive klubber |
| `lean/renders/kontaktark-A-vs-lean-trin1-4.png`, `…-navy-round.png` | A og A-lean fra samme kode/layout, trin 1–4 + kampdag, to paletter |
| `lean/renders/kontaktark-tidslinje-portrait.png`, `…-landscape.png` | **Samme klub** (rigtig motor, seed 7, autopilot) efter 10 min / 1 t / 10 t / 100 t, A og A-lean. Data: `harness/timeline/` |
| `lean/renders/kontaktark-closeup-{clubhouse,stand,academy,shop,food,offices}.png` | Nærbilleder af hver bygning, niveau 1–4, A og A-lean |
| `lean/renders/kenney-vs-a.png` | Kenney CC0-3D bagt med A's kamera og lys ved siden af A |
| `sammenligning/kontaktark-trin1-trin4.png` + `A-*`, `B-*`, `C-*.png` | Første runde (5 identiteter pr. retning) |

## 1. Kort om retningerne

| | A – "Clean modern isometric" (valgt) | **A-lean** (anbefalet måde at bygge A) | B – "Varm miniature-diorama" | C – "Real-time low-poly 3D" |
|---|---|---|---|---|
| Teknik | Canvas 2D, al kunst i kode, procedurel omfarvning | A's kode uændret, bagt i build-script til WebP-sprites med 3 farvelag. Appen tegner kun billeder + crest/navn som vektor | Canvas 2D, der efterligner forrenderede sprites, + three.js-bake-demo | three.js r170, procedurel geometri, rigtigt lys, instancing |
| Mål-stak i RN | Skia (paths + `Picture` + `Atlas`) | Skia (`Picture` + `Atlas`), alternativt nuværende react-native-svg (afgøres i V0) | Skia + sprite-atlasser | expo-gl + three |
| Stil | Lys, sprød, klubfarver "popper", tekst på facader | **Som A** (målt: gns. 0,04/255 afvigelse i farver) | Varm, taktil, tilt-shift | Flad-shadet 3D, dag/nat |

## 2. Hvad jeg selv fandt ved rendering (første runde)

- **A:** Ingen JS-fejl i 20 kombinationer (4 trin × 5 identiteter). Frame-tid i debug-overlay: trin 1 3,2 ms, trin 2 5,6 ms, **trin 4 kampdag 44–65 ms** (software-rendering). A's egne tal er ca. 25 ms. Konklusion: Statisk cache og atlas-sprites er *obligatoriske* i produktion, som A selv skriver. Bedst læsbare billede af de tre på telefonformat.
- **B:** **Intermitterende runtime-fejl** (`TypeError: Cannot read properties of undefined (reading '0')`) i 2 af 20 kombinationer i min kørsel (trin 3 Community og trin 4 Sporting Giant; i en tidligere kørsel trin 2 Community). Fejlen ser ud til at afhænge af animationstid. Ved fejl mangler bygninger i billedet (`sammenligning/B-stage_2_id_community.png`: klubhus og stande mangler). Det er en prototypefejl, ikke et problem med konceptet, men den skal rettes før fremvisning. Kampdag om aftenen er stemningsfuld, men mørk og svær at læse i portræt. Dioramaet fylder kun ca. halvdelen af skærmen.
- **C:** **Prototypen kan ikke åbnes direkte fra branchen.** `dist/app.bundle.js` er ikke committet, fordi repoets `.gitignore` ignorerer `dist`. Jeg byggede den selv i scratch med `npm ci && npm run build` (three 0.170 + esbuild, uden for appen). Herefter renderede den uden fejl: trin 4 kampdag 82 draw calls, 194k trekanter, 5.238 instanser. FPS i SwiftShader (0–20) siger intet om en iPhone. Bygninger er små i portræt, og meget af skærmen er tomt terræn.
- **Alle tre:** Ingen tredjeparts-assets (CC0-kilderne var blokeret for alle). Al kunst er egenproduceret, så licensfilteret er bestået. Ingen er koblet til rigtig `Game`-tilstand. De bruger egne trin-/bygningsmodeller. Ved integration skal de kobles til `clubStage(g)` og bygningstrin fra `visualStages(g)` (se `00 §2`). Fx viser A og C kontorer som "Portakabin"/"Office block", mens spillet har 11 navngivne kontorer.

**Opfølgning:** B's fejl og C's manglende bundle er rettet og pushet på deres branches (B `0667718`: `dt` klemmes til ≥ 0 og positiv modulo i `drill`, verificeret 0/40 fejl mod 3/40 før. C `5cdb71a`: bundle force-added + README-note). Det blev gjort, før B/C-opgaven blev flyttet til en anden designer.

**A-lean (anden runde, `07 §0`):** 64 renders af rigtige spiltilstande + trin 1–4 + kampdag, 0 JS-fejl. Visuelt tæt på A i alle visninger. Kendte forskelle: ingen skyer, ingen græsslåmaskine, publikum 2 frames, flag 6. Frame-tid (software, relativt): A 1,8 → 20,6 ms (trin 1 → trin 4 kampdag, p95 31). A-lean fladt 10–12 ms, domineret af grundbilledet. Download pr. trin 0,23–0,84 MB (1,5 MB kampdag), dekodet 33–63 MB i prototypen (vurderet 8–12 MB lavere i produktion med beskåret grund).

**Rigtig progression (`harness/timeline/README.md`):** Med rigtig motor og autopilot når klubben trin 2 efter 0,5 t, stadion efter 6,7 t, trin 3 efter 20,6 t og trin 4 efter 30,6 t. Efter 100 t har klubben 18 baner og stande på niveau 30, men kun 1 kontor og ingen VIP. Den visuelle model skal derfor kobles til spillets egne tal, ikke til de fire navngivne trin alene. Kalibreringsforslag står i README.

## 3. Vurderingsmodel (`03`), mine scorer 1–5 (første runde, A-lean tilføjet)

| # | Kriterium (vægt) | A | A-lean | B | C | Begrundelse |
|---|---|:-:|:-:|:-:|:-:|---|
| 1 | Grafisk kvalitet / levende verden (20) | 4 | 4 | 4 | 3 | A: poleret og fuld af liv (træning, groundsman, trafik, fans, wave). B: varmest og mest "premium cozy", stærkt lys. C: rigtigt lys og flest figurer, men generiske kasser og meget tomt terræn |
| 2 | Læsbarhed på telefon (15) | 5 | 5 | 3 | 3 | A: kernen fylder skærmen, klubnavn på facader. B: mørk kampdag, lille diorama. C: små bygninger |
| 3 | Progression over 4 trin (15) | 4 | 4 | 4 | 4 | Alle viser voksende grund og tydelige landemærker. A: ø der udvides. B: sokkel der vokser. C: tårne og arena |
| 4 | Brand-/farvefleksibilitet (10) | 5 | 5 | 4 | 4 | A: klubfarver er eneste mættede farver, 5 paletter + 3 crests. B: maske-tint bevist i bake-demo. C: delte materialer |
| 5 | Identitetsforskel (5) | 5 | 5 | 4 | 4 | Alle har 5 identiteter med signaturbygninger. B trækkes for fejlen ved visse identiteter |
| 6 | Mobil ydelse / risiko (15) | 4 | 5 | 4 | 2 | A/B passer til Skia + atlas. B har billigst runtime, men større teksturhukommelse og et dyrt tilt-shift-pass. C: realtids-GL, varme, expo-gl/dev-build, canvas-teksturer findes ikke native |
| 7 | Udviklingstid (10) | 3 | 5 | 2 | 3 | A: 11–17 personuger i alt, 1.2-MVP ca. 6–8. B: 16–24 uger egen kunst eller 6–8 uger dev + betalt kunst. C: 6–10 uger (vurderes optimistisk) |
| 8 | Vedligehold (5) | 4 | 4 | 3 | 3 | A: én kodekilde, nye niveauer er parametre. Kræver udvikler med visuel sans. B: re-bake ved ændring af lys/kamera. C: expo-gl/three-opgraderinger |
| 9 | Omkostning (5) | 5 | 5 | 3 | 4 | A: 0 kr. nødvendigt. B: gratis muligt, men betalt kunst anbefales. C: 0 kr. nødvendigt, men topniveau kræver 3D-artist |
| | **Vægtet total (maks. 100)** | **85** | **92** | **71** | **64** | A-lean holder 4 på kvalitet: færre animationer og blødhed ved maks. zoom trækker ned, men ikke under 3,5 (afrundet op). Højere på ydelse (kun billeder) og udviklingstid (5,5–7,5 pu) |

## 4. Ejerens fem kategorier

| | A (fuld) | **A-lean** | B (kort) | C (kort) |
|---|---|---|---|---|
| **Grafisk kvalitet** | Høj, ren, moderne. Uendelig skarphed, flest animationer | **Som A** for bygninger, niveauer og farver. Ofrer: blødhed ved zoom ud over bake-skala (2×/4×), ingen træsvaj/wave/skyer/fugle, publikum 2 frames (`07 §3.6`) | Højest potentiale ("håndbygget"), kræver stærk art direction | Middel–høj, generisk uden 3D-artist |
| **Mobil performance** (estimat, ikke målt på iPhone) | God med `Picture`-cache + atlas. Uden cache for tung på trin 4-kampdag | **Bedst:** kun billeder, 2–3 draw calls i Skia. Hukommelse er hovedrisikoen (målt 33–63 MB dekodet i prototypen) → V0-spike | God, men store atlasser og tilt-shift | Mest risikabel: kontinuerlig 3D, varme |
| **Udviklingstid** (estimat) | 11–17 pu (A's eget) | **5,5–7,5 pu** kerne (V0–V3), 6,5–9 med V4 (`08`) | 16–24 uger egen kunst, eller 6–8 + købt kunst | 6–10 uger + 2–4 for expo-gl-port |
| **Vedligehold** | Én kodekilde, men hver ændring er Skia-kode | Ret A-koden og re-bake (1–3 min). Kræver at bake-scriptet holdes i repoet | Re-bake, låst kamera/lys | expo-gl/three-opgraderinger |
| **Omkostninger** (estimat, intet købt) | 0 kr. nødvendigt | **0 kr.** CC0 Kenney kun til omgivelser (valgfrit). Ca. +1–5 MB app-størrelse | 0 kr. muligt, betalt kunst anbefalet (ca. 80–200k kr.) | 0 kr. nødvendigt, 3D-artist valgfri (30–250k kr.) |
| **Største risiko** | Tid | Hukommelse/størrelse på ældre iPhones, Skia-afhængighed (måles i V0) | Fejl i prototypen (rettet), dyr kunst | Ydelse og varme |

Valutaomregning groft sat til 1 USD ≈ 7 kr. "pu" = personuger.

## 5. Anbefaling

**Byg retning A som A-lean**, i etaperne V0 → V3 (`08`), med V1 som mindste leverbare skridt (A-sprites i den nuværende Grounds, 2–2,5 pu). Start med V0-spiken på fysisk iPhone (0,5–1 pu), der afgør Skia eller react-native-svg og måler hukommelse. Ingen etape rører økonomi, saves, køb eller reklamer, og ingen skal forsinke L1/TestFlight.

Fra B kan vi låne (i V3/V4, valgfrit): atlas-figurer med maske-tint (allerede i A-lean), global aften-/kampdagslys som én Skia-shader og en sokkelkant om den ejede grund. C frarådes til 1.2/1.3.

## 6. Næste skridt (kræver ejerens godkendelse)

1. Godkend A-lean og V0-spiken.
2. Godkend kalibreringen af trin og bygningsniveauer mod den rigtige tidslinje (`harness/timeline/README.md`), før V2.
3. Først derefter: implementering bag feature flag, efter L1/TestFlight.
