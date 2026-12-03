# 01 – Audit af den nuværende Grounds-visning

Kode læst på `origin/main` @ `cff952c`: `components/Grounds.tsx` (648 linjer), `GroundsArt.tsx` (517), `StadiumArt.tsx` (156), `OfficeArt.tsx` (216), `GroundsMotion.tsx` (205), `GroundsCamera.tsx` (117), `IsometricSprite.tsx`, `ClubBrand.tsx`, `GroundUpgrade.tsx`, `game/grounds.ts` (260) og `assets/grounds/*` (17 PNG + `sprite-manifest.json`, 444 KB i alt).

## 1. Hvad jeg faktisk renderede

- **Metode:** Den rigtige app (rigtige `app/_layout.tsx`, tabs og skærme) blev eksporteret til web med `expo export --platform web` via et midlertidigt harness-projekt uden for appen (samme princip som `scripts/screenshot-harness` på `claude/league-l1-ui`, men tilpasset `main`). Skærmbilleder blev taget med Playwright/Chrome headless ved 390 × 844 pt @2x. Saves er fiktive, bygget med den rigtige `createGame` og valideret med den rigtige `parseSave`. Harness-filerne ligger i `harness/` (reference, ikke en del af appen).
- **Scenarier:** De fire trin (`1-grassroots` div 20, 1 hold; `2-regional` div 14, alle afdelinger, lille stadion; `3-national` div 7, 25 tribuneniveauer, 7 kontorer; `4-international` div 1, 58 tribuneniveauer, alle kontorer + HQ, 60 baner), en kampdagsvariant (`3-national-matchday`, 20 s til kick-off) og et rødt/navy farvesæt med rundt crest (`4-international-redclub`).
- **Billeder:** `screenshots-current/<scenarie>-{home,whole,zoom}.png` (skaleret til 75 % og 256 farver for at holde repoet lille).
- **Begrænsning:** Dette er **react-native-web i Chrome**, ikke iOS. Skrifttyper i SVG-tekst, kantudjævning og især ydelse er anderledes på iPhone. Ingen FPS-måling er mulig her.

**SVG-elementer i DOM'en** (målt, `render-stats.json`):

| Scenarie | Hjemmevisning | "Hele klubben" |
|---|---:|---:|
| 1 Breddeklub | 404 | 213 |
| 2 Talentklub | 1.335 | 624 |
| 3 Professionel | 3.961 | 1.353 |
| 3 Professionel, kampdag | 4.186 | 1.578 |
| 4 Imperium | 2.586 | 1.468 |

## 2. Hvad virker i dag (bør bevares)

- **Ren datamodel.** `game/grounds.ts` er read-only og testet (`grounds.check.ts`, `ground-assets.check.ts`). Alle visuelle trin kommer fra rigtige købte niveauer (`visualTier`, `TIER_STEPS = [1, 3, 6, 12]`). Det er det rigtige fundament for alle tre retninger.
- **Skalerbarhed.** `visiblePitchPlots` er O(synlige plots) og grupperer rækker til distrikter i fjerne visninger, også ved millioner af baner. Spillerbudget (`PLAYER_BUDGET = 48`), boldbudget og flagbudget findes allerede.
- **Kamera.** UI-tråds-transform via Reanimated shared values, mens scenen genberegnes ("commit") højst hver 260 ms. Knapper til zoom, hjem og hele klubben (tilgængelighed).
- **Tap.** Polygon-hit-test med dybdesortering (`prismOutline` + `pointInPolygon`). Det er præcist og uafhængigt af rendermotoren og kan genbruges direkte.
- **Bevægelse.** Ét fælles ur (`useGroundClock`) via `useFrameCallback`, som stopper ved *Reduce Motion*, når fanen ikke er i fokus og når appen er i baggrunden.
- **Klubidentitet i kode.** Crest, navn og farver tegnes altid i kode (`ClubBrand.tsx`), aldrig bagt ind i billeder. Licensdokumentation (`ART_LICENSE.md`) findes.
- **Kampdag knyttet til rigtig tilstand** (`groundsState().phase`): biler, fodgængere, stewards og fans i tribunerne efter faktisk fyldningsgrad.

## 3. Hvad begrænser den i dag

### 3.1 Visuel kvalitet og fortælling

1. **Ingen samlet stil.** Fladt SVG (kasser, ensfarvede tage) står ved siden af AI-genererede PNG-sprites med bagt lys og fotolignende detaljer (fx kirsebærtræet og hovedkvarteret). Det ses tydeligt i `3-national-matchday-zoom.png` og `4-international-redclub-home.png`. Kommercielle spil i genren har én konsekvent lyskilde, ét palet og én detaljegrad.
2. **Spillerne er prikker.** Træning vises som farvede cirkler med en skyggeellipse. På tæt zoom er de store sorte/farvede klatter (`r = max(1.8 / s0, …)`), ikke mennesker. "Levende træningsbaner" er det, ejeren beder om, og her er afstanden størst.
3. **Verden "svæver".** Klubben er en grøn plade på en blå-grøn gradient uden horisont, by, veje ud af kortet, vand eller vejr. Der er ingen fornemmelse af en klub *i* en by, som vokser fra landsby til metropol.
4. **Tomme byggegrunde dominerer tidligt.** På trin 1 er 10 stiplede kontorgrunde og en stiplet stadiongrund synlige i hjemmevisningen (`1-grassroots-home.png`). Det kommunikerer "tomt" og "regneark" i stedet for "lille hyggelig klub". Kommercielle spil skjuler næste udvidelse bag tåge, hegn eller skov og afslører den, når den bliver relevant.
5. **Trinforskellen er for lille.** Trin 3 og trin 4 ligner hinanden fra hjemmevisningen: samme terræn, samme lys, samme kontorbokse. Kun stadionbuen og antal baner skiller dem. Der er ingen ændring i omgivelser, vejnet, trafiktype eller "prestige" (materialer, belysning, landskab).
6. **"Hele klubben" ved store klubber er en lang stribe** (`4-international-whole.png`). 60 baner i 4 kolonner giver en diagonal strimmel, hvor hovedanlægget er en lille klat i hjørnet. Det store imperium føles mindre imponerende end den mellemstore klub.
7. **Stadion ligger i kanten** og er ofte delvis uden for hjemmevisningen (`coreBounds` fokuserer klubhus og første bane). Stadion er klubbens vigtigste "trofæ" og bør være synligt.
8. **Tekst i scenen.** Etiketter tegnes som `SvgText` uden fontFamily. På web falder de tilbage til en serif-skrift (synligt som "Commercial", "Senior"). På iOS bruges systemskrift, men tekst skaleres med zoom og bliver uskarp og lille. Tal og navne bør være RN-tekst i et overlay.
9. **Sprites er små.** PNG'erne er 191–264 px brede. En bygning fylder ca. 130 verdens-px. Ved zoom 3 og @3x-skærm kræves ca. 1.100 px. Sprites bliver altså slørede på tæt hold. Samtidig er SVG-delene skarpe, hvilket forstærker stilbruddet.
10. **Klubfarver bruges hårdt.** Tage, tribuner og bander får rå `primary`/`secondary`. Med hvid eller sort som primærfarve eller grimme kombinationer (rød/grøn) mister scenen dybde. Der mangler en farveafledning (lys/skygge-varianter, mætningsloft).

### 3.2 Teknik og ydelse (vurdering, ikke målt på iPhone)

1. **Én stor SVG på 2W × 2H.** Scenen tegnes i en `<Svg>`, der er dobbelt så bred og høj som viewporten (ca. 724 × 1.080 pt, dvs. ca. 2.170 × 3.240 px på @3x, ca. 28 MB som bitmap). react-native-svg tegner på CPU (CoreGraphics på iOS).
2. **Animation via `useAnimatedProps` på SVG-elementer.** Hver bevægelig figur (spillere, bold, fans, flag, træer, walkers) er 1–2 animerede SVG-elementer. Med 48 spillere, 12 bolde, fans og flag er der 100–200 animerede elementer. På iOS fører en propændring i react-native-svg til, at hele `SvgView` invalideres og gentegnes. Med 1.300–4.200 elementer pr. frame er det dyrt for CPU'en (varme/batteri), og det skalerer dårligt med mere detalje. **Det er den vigtigste grund til, at "mere detalje" ikke kan lægges oven på den nuværende stak.**
3. **React-genopbygning under pan.** Hver "commit" (højst hver 260 ms under træk) genopbygger hele elementtræet i React (tusinder af elementer). Det giver risiko for hak under pan/zoom på ældre telefoner.
4. **Gestus via `PanResponder`** (JS-tråden), ikke `react-native-gesture-handler` (RNGH 3.3 er installeret). Pinch og pan kører altså gennem JS. Ved travl JS-tråd (økonomitick, React-commit) kan gestus hakke. Der er ingen inerti, ingen dobbelttryk-zoom og ingen "snap til bygning".
5. **Kortet ligger under folden.** På Club-fanen sidder kortet under HUD, knapper, offline-tekst og ligakort. På en 390 × 844-skærm er kun ca. halvdelen af kortet synligt uden scroll. Det er ikke en renderingsfejl, men det begrænser oplevelsen af en "levende verden" (se integrationsplanen).

### 3.3 Konklusion

Datamodellen, tap-testen, LOD-grupperingen og uret er gode og bør genbruges uændret. **Grænsen er rendermotoren og kunstproduktionen**, ikke spillogikken: SVG på CPU med per-element-animation kan ikke bære den detaljegrad og mængde liv, som ejeren beder om. Kunsten mangler én stil, menneskelige figurer, omgivelser og en tydelig forskel mellem trin.
