# 05 – Sammenligning af retning A, B og C

Grundlag: `origin/claude/visual-direction-a` @ `53b93a0`, `-b` @ `f754990`, `-c` @ `5963314`. Jeg har læst README, LICENSES og koden, og jeg har **selv renderet alle tre prototyper** i headless Chrome ved 390 × 844 @2x (`sammenligning/A-*.png`, `B-*.png`, `C-*.png`, og kontaktarket `sammenligning/kontaktark-trin1-trin4.png` med nuværende `main` som reference). Ingen af dem er målt på en iPhone. Ydelsestal fra headless-browser bruger software-rendering og er kun relative.

## 1. Kort om retningerne

| | A – "Clean modern isometric" | B – "Varm miniature-diorama" | C – "Real-time low-poly 3D" |
|---|---|---|---|
| Teknik i prototypen | Canvas 2D, al kunst i kode, procedurel omfarvning | Canvas 2D, der efterligner forrenderede sprites, plus three.js-bake-demo (base/maske/emissive → atlas) for klubhuset | three.js r170, procedurel geometri, rigtigt lys/skygger, instancing, static batching |
| Mål-stak i RN | Skia (paths + `SkPicture` + `drawAtlas`) | Skia-compositor + sprite-atlasser (Blender/three-bake) | expo-gl + three (+ evt. R3F) |
| Matcher anbefalingen i `02` | **Ja** | **Ja** | Nej (realtids-3D) |
| Stil | Lys, sprød, klubfarver "popper", tekst på facader | Varm, taktil, tilt-shift, gyldent eftermiddagslys og blå-time-kampdag, træsokkel | Flad-shadet 3D, dag/skumring/nat, 4 kameravinkler, tusindvis af fans |

## 2. Hvad jeg selv fandt ved rendering

- **A:** Ingen JS-fejl i 20 kombinationer (4 trin × 5 identiteter). Frame-tid i debug-overlay: trin 1 3,2 ms, trin 2 5,6 ms, **trin 4 kampdag 44–65 ms** (software-rendering). A's egne tal er ca. 25 ms. Konklusion: Statisk cache og atlas-sprites er *obligatoriske* i produktion, som A selv skriver. Bedst læsbare billede af de tre på telefonformat.
- **B:** **Intermitterende runtime-fejl** (`TypeError: Cannot read properties of undefined (reading '0')`) i 2 af 20 kombinationer i min kørsel (trin 3 Community og trin 4 Sporting Giant; i en tidligere kørsel trin 2 Community). Fejlen ser ud til at afhænge af animationstid. Ved fejl mangler bygninger i billedet (`sammenligning/B-stage_2_id_community.png`: klubhus og stande mangler). Det er en prototypefejl, ikke et problem med konceptet, men den skal rettes før fremvisning. Kampdag om aftenen er stemningsfuld, men mørk og svær at læse i portræt. Dioramaet fylder kun ca. halvdelen af skærmen.
- **C:** **Prototypen kan ikke åbnes direkte fra branchen.** `dist/app.bundle.js` er ikke committet, fordi repoets `.gitignore` ignorerer `dist`. Jeg byggede den selv i scratch med `npm ci && npm run build` (three 0.170 + esbuild, uden for appen). Herefter renderede den uden fejl: trin 4 kampdag 82 draw calls, 194k trekanter, 5.238 instanser. FPS i SwiftShader (0–20) siger intet om en iPhone. Bygninger er små i portræt, og meget af skærmen er tomt terræn.
- **Alle tre:** Ingen tredjeparts-assets (CC0-kilderne var blokeret for alle). Al kunst er egenproduceret, så licensfilteret er bestået. Ingen er koblet til rigtig `Game`-tilstand. De bruger egne trin-/bygningsmodeller. Ved integration skal de kobles til `clubStage(g)` og bygningstrin fra `visualStages(g)` (se `00 §2`). Fx viser A og C kontorer som "Portakabin"/"Office block", mens spillet har 11 navngivne kontorer.

## 3. Vurderingsmodel (`03`), mine scorer 1–5

| # | Kriterium (vægt) | A | B | C | Begrundelse |
|---|---|:-:|:-:|:-:|---|
| 1 | Grafisk kvalitet / levende verden (20) | 4 | 4 | 3 | A: poleret og fuld af liv (træning, groundsman, trafik, fans, wave). B: varmest og mest "premium cozy", stærkt lys. C: rigtigt lys og flest figurer, men generiske kasser og meget tomt terræn |
| 2 | Læsbarhed på telefon (15) | 5 | 3 | 3 | A: kernen fylder skærmen, klubnavn på facader. B: mørk kampdag, lille diorama. C: små bygninger |
| 3 | Progression over 4 trin (15) | 4 | 4 | 4 | Alle viser voksende grund og tydelige landemærker. A: ø der udvides. B: sokkel der vokser. C: tårne og arena |
| 4 | Brand-/farvefleksibilitet (10) | 5 | 4 | 4 | A: klubfarver er eneste mættede farver, 5 paletter + 3 crests. B: maske-tint bevist i bake-demo. C: delte materialer |
| 5 | Identitetsforskel (5) | 5 | 4 | 4 | Alle har 5 identiteter med signaturbygninger. B trækkes for fejlen ved visse identiteter |
| 6 | Mobil ydelse / risiko (15) | 4 | 4 | 2 | A/B passer til Skia + atlas. B har billigst runtime, men større teksturhukommelse og et dyrt tilt-shift-pass. C: realtids-GL, varme, expo-gl/dev-build, canvas-teksturer findes ikke native |
| 7 | Udviklingstid (10) | 3 | 2 | 3 | A: 11–17 personuger i alt, 1.2-MVP ca. 6–8. B: 16–24 uger egen kunst eller 6–8 uger dev + betalt kunst. C: 6–10 uger (vurderes optimistisk) |
| 8 | Vedligehold (5) | 4 | 3 | 3 | A: én kodekilde, nye niveauer er parametre. Kræver udvikler med visuel sans. B: re-bake ved ændring af lys/kamera. C: expo-gl/three-opgraderinger |
| 9 | Omkostning (5) | 5 | 3 | 4 | A: 0 kr. nødvendigt. B: gratis muligt, men betalt kunst anbefales. C: 0 kr. nødvendigt, men topniveau kræver 3D-artist |
| | **Vægtet total (maks. 100)** | **85** | **71** | **64** | |

## 4. Ejerens fem kategorier

| | A | B | C |
|---|---|---|---|
| **Grafisk kvalitet** | Høj, ren, moderne. Risiko for at blive "diagram", hvis detaljer ikke vedligeholdes | Højest potentiale ("håndbygget model"), forudsat stærk art direction | Middel–høj. Bedst om natten. Generisk uden 3D-artist |
| **Mobil performance** | God med `SkPicture`-cache + atlas til figurer + crowd som tekstur. Uden cache for tung på trin 4-kampdag | God (statiske lag næsten gratis). Pas på atlasstørrelse og fuldskærms-tilt-shift | Mest risikabel: kontinuerlig 3D, fill-rate på @3x, termik i et idle-spil |
| **Udviklingstid** | Ca. 11–17 personuger (A's eget estimat), MVP ca. 6–8 | Ca. 16–24 uger med egen kunst, eller ca. 6–8 uger dev + købt kunst | Ca. 6–10 uger (C's estimat). Jeg vurderer +2–4 uger for RN/expo-gl-porten (teksturer, kontekst-tab) |
| **Vedligehold** | Stærk (procedural, uendelige paletter) | Middel (automatiseret bake, men låst kamera/lys) | Middel (kode/glb, GL-driverrisiko) |
| **Omkostninger** (kun estimater, intet købt) | 0 kr. nødvendigt. Valgfri polering af hero-bygninger ca. 3–10k USD (ca. 20–70k kr.), fuldt katalog ca. 8–20k USD | 0 kr. muligt. Anbefalet betalt kunst 11,5–29k USD (ca. 80–200k kr.) | 0 kr. nødvendigt. Valgfri 3D-artist ca. 30–80k kr. (stadion + klubhus) til 90–250k kr. (6 hero-bygninger) |

Valutaomregning er groft sat til 1 USD ≈ 7 kr.

## 5. Anbefaling

**Vælg retning A som fundament, og lån tre konkrete ting fra B:**

1. **Figurer, biler og crowd som forrenderede atlas-sprites med maske-tint** (B's pipeline, kørt på A's tegnekode eller simple Blender-modeller). Det løser A's største ydelsesrisiko på trin 4-kampdag.
2. **Global lysgrading** (varm eftermiddag og kampdag i blå time med emissive vinduer/flodlys) som én Skia-shader. Brug den med måde, så læsbarheden fra A bevares.
3. **Sokkel-/kantbehandling af den ejede grund** (B's jordprofil) for at gøre klubben til et "objekt" i stedet for et kort.

Begrundelse: A har den højeste score, matcher den anbefalede stak (Skia + atlas + RNGH) 1:1, giver den bedste læsbarhed på iPhone i portræt, er gratis og licensfri, og klubfarverne bærer identiteten på alle trin. C frarådes til 1.2/1.3 på grund af ydelse/varme og expo-gl-risiko. Ønsker ejeren C's udtryk, kan det opnås senere ved at forrendere 3D til sprites (B-pipelinen).

**Før ejeren ser prototyperne:** (1) B's runtime-fejl rettes; (2) C's `dist`-bundle committes eller bygges i en README-kommando (fx `git add -f dist/app.bundle.js`); (3) alle tre bør vise samme fiktive klub og de samme fire trin-saves, så sammenligningen er fair (harness-saves i `harness/saves.ts`).

## 6. Næste skridt (kræver ejerens godkendelse)

1. Ejeren vælger retning (eller hybriden ovenfor).
2. Fase 0-spike på fysisk iPhone (`04 §2`) med den valgte retnings trin 4-kampdag i Skia.
3. Først derefter: implementering i 1.2 bag feature flag, uden ændringer i økonomi, saves, RNG, reklamer eller køb.
