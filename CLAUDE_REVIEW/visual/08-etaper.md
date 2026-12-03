# 08 – Retning A i små leverbare etaper (A-lean-vejen)

Ejeren har valgt **retning A** ("clean modern isometric"). Prioriteten er bygningernes detaljerigdom, synlige opgraderinger og følelsen af, at klubområdet vokser. Det vægtes over animationer. Denne plan bygger A via **A-lean-modellen** fra `07-effektiv-implementering.md`: A's egen tegnekode køres én gang i et build-script og bliver til gennemsigtige sprites. Appen tegner kun billeder plus crest og navn som vektor.

**Faste regler for alle etaper:** Visningen er read-only over `Game`. Ingen ændringer i økonomi, saves (ingen nye save-felter), RNG, køb, reklamer eller reklamefrekvens. Ingen etape må forsinke L1 eller TestFlight-planen: alt sker på egne branches bag et lokalt UI-flag (default **fra**), og merges først efter L1 og efter ejerens godkendelse. Integrationen rører kun `components/grounds2/**`, rene funktioner i `game/grounds.ts`, nye assets og én linje i Club-skærmen (vælg komponent efter flag). Grænsen sikres med en check-test, der fejler ved import af `engine.act`, `dispatch`, `rand`, `savePersistence`, `ads*`, `InterstitialPacer`, `revenueCatProducts`, `shopApi` og `CashShop` (se `04 §1`).

Estimater er **personuger (pu) for én erfaren RN-udvikler** inkl. kunsttilpasning i A's kode og QA. De er vurderinger, ikke målinger. Grundlaget er prototypen i `lean/`. Der er ikke målt noget på en iPhone.

## Overblik

| Etape | Indhold | Estimat | Afhænger af | Risiko | Kan shippes alene |
|---|---|---|---|---|---|
| **V0** | Spike på fysisk iPhone: Skia eller nuværende react-native-svg, sprite-recolour og hukommelse | **0,5–1 pu** | – | Lav (kasseres, hvis den fejler) | Nej (kun beslutning) |
| **V1** | A-sprites i den **nuværende** Grounds: samme datamodel, plots, tap og ark | **2–2,5 pu** | V0 | Lav–middel | **Ja** |
| **V2** | Trin-drevet verden: `clubStage(g)`, A's terræn/veje/udvidelsesgrunde pr. trin, stadion-sæt, træningscampus, kontorkvarter | **2–2,5 pu** | V1, V0-beslutning | Middel | Ja |
| **V3** | Kampdag og liv: spillere på baner (atlas), flag, publikum, trafik og fans på kampdag | **1–1,5 pu** | V2 (motor), V0 | Middel (ydelse) | Ja |
| **V4** (valgfri) | Identiteter (efter L2), omgivelser/by i baggrunden (fx Kenney CC0-bygninger bagt i A-lys), aftenlys | **1–1,5 pu** | V2, L2-identitet | Lav | Ja |
| **Sum** | V0–V3 (kerne) / V0–V4 | **5,5–7,5 pu / 6,5–9 pu** | | | |

Til sammenligning er A's eget estimat for fuld A **11–17 pu**. Besparelsen kommer fra fire steder:

1. **Ingen port af bygningskataloget:** A's ca. 48 KB tegnekode køres uændret i build-scriptet. A-estimatet satte 4–6 uger af til porten.
2. **En simpel runtime:** Appen tegner kun billeder plus crest og navn.
3. **A's figur- og trafiklogik genbruges**, og figurerne tegnes med sprites.
4. **Færre animationer:** Ingen træsvaj, Mexican wave, skyer, fugle eller græsslåmaskine. Publikum har 2 frames og flag 6.

Se `07 §4`.

---

## V0 – Spike på fysisk iPhone (0,5–1 pu)

**Formål:** Træffe to beslutninger på rigtig hardware, før der bygges videre. (1) Skal motoren være **Skia** (`@shopify/react-native-skia` 2.14, bundlet til SDK 58, findes i Expo Go) eller den **nuværende react-native-svg 15.16**? (2) Holder bake-skalaen og hukommelsesbudgettet?

**Indhold:** En dev-skærm bag et dev-flag på en separat branch, der ikke merges. Den indlæser A-lean-assets for trin 4 (+ kampdag) fra `lean/prototype/assets` og tegner det samme billede to gange:
- **(a) Skia:** grundbillede + ca. 175 statiske sprites optaget som `Picture` og ca. 300 figurer/biler via `Atlas` (`useRSXformBuffer`). Recolour sker eksakt som `K + primary·(P−K) + secondary·(S−K)` med `ColorFilter`/`BlendMode.Plus`, én gang pr. palette og cachet (`makeImageSnapshot`).
- **(b) react-native-svg:** de samme sprites som `<Image>` (som `IsometricSprite` i dag). Klubfarve tilnærmes ved at tegne masken med `feColorMatrix` (findes native på iOS i 15.16) over basebilledet (`K·(1−m) + c·m`, se `07 §3.3`). Kun statisk plus de 48 spillere, der animeres i dag.

**Mål (budgetter fra `02 §4`):** frame-tid under pan/pinch og kampdag (≤ 16,7 ms, ingen frames > 50 ms), hukommelse for teksturer (≤ 64 MB), første frame ≤ 300 ms efter fanen vises, termik efter 10 min, app-størrelse (EAS dev build med og uden Skia, App Thinning Size Report).

**Beslutningsregel:** Skia vælges, hvis (a) holder budgettet, og app-størrelsen vokser højst ca. 8 MB. Ellers bliver V1–V2 på svg med statiske sprites, og V3 skæres ned til de animationer, der findes i dag. Bake-skala: 2× til oversigt og 4× kun for hero-bygninger ved tæt zoom, hvis hukommelsen tillader det (se `07 §3.4`).

**Spilleren ser:** intet (dev-flag).
**iPhone-test (krævet):** alt ovenfor på iPhone 12-klasse og en nyere model. Instruments: Core Animation, Allocations, Metal System Trace, Energy. Reduce Motion og Low Power Mode.
**Risiko:** lav. **Rører ikke:** app-kode på main, økonomi, saves, L1, TestFlight.

## V1 – A-kunst i den nuværende Grounds (2–2,5 pu) – mindste leverbare skridt

**Formål:** Den største synlige forbedring for mindst arbejde. Alle bygninger i Club-fanen får A's stil med fire tydelige opgraderingsniveauer, uden at verden, plots, kamera eller tap ændres.

**Indhold:**
1. **Bake-pipeline i repoet** (0,5 pu): `lean/bake` gøres til et dev-script (Playwright + Chrome, uden for app-bundlen). A's `B[key].draw()` kaldes med **spillets egne plot-mål** fra `GROUND_FACILITIES`, `OFFICE_PLOTS`, `ACADEMY_PLOT` og `SERVICE_PLOTS`, ×4 niveauer (`TIER_STEPS`). Resultatet er WebP-sprites med K/P/S-lag + manifest (`footprint`, `baseY` som `sprite-manifest.json`). Skala: A's 32×16-tile omregnes til appens `project()` 17×8,5.
2. **Katalogtilpasning i A's kode** (1–1,5 pu): klubhus, omklædning, akademi, shop, mad, parkering, tribunerne N/S/Ø/V, SoMe-center, flodlys. **De 11 kontorer**: A har kun én generisk kontorbygning. Der laves 3 kontortyper × 4 niveauer med farveaccent pr. kontor, mens navnet vises som RN-etiket. Hovedkvarteret får A's tårn.
3. **Indsættelse** (0,5 pu): `IsometricSprite` (svg) eller en Skia-variant ifølge V0 erstatter de procedurelle SVG-bygninger og de AI-genererede PNG'er. Det fjerner stilbruddet fra `01 §3.1.1`. Crest og klubnavn tegnes som i dag i kode. Hit-test (`prismOutline`) bruger `spriteRise` som i dag.

**Spilleren ser:** samme klubområde og samme knapper, men alle bygninger i én konsekvent, skarp A-stil i klubfarver, og en tydelig forskel på niveau 1, 2, 3 og 4 (se nærbillederne `lean/renders/closeups/`).
**Afhængigheder:** V0-beslutningen (svg eller Skia). Ingen nye save-felter.
**Risiko:** lav–middel: skarphed ved maks. zoom på @3x og tekstur-hukommelse. Afbødning: 4×-bake kun for de største bygninger.
**iPhone-test:** skarphed ved maks. zoom (@3x), hukommelse, første frame på Club-fanen, tap-præcision på små bygninger, at upgrade-arket åbner som i dag, gamle saves (ingen nye felter), Reduce Motion, VoiceOver-etiketter.
**Kan shippes alene:** ja, i en senere version (1.2) bag flag efter L1/TestFlight.

## V2 – Trin-drevet, voksende klubområde (2–2,5 pu)

**Formål:** Følelsen af, at klubben vokser: fire tydeligt forskellige verdener og en grund, der udvider sig.

**Indhold:**
1. `clubStage(g)` som ren, monoton funktion i `game/grounds.ts` med check-tests. Den bruger kun permanente felter og `league.best`. **Kalibreringen skal tage højde for tidslinjen** (`harness/timeline/README.md` §2): med de nuværende regler varer trin 1 kun ca. 30 min, trin 2 ca. 20 t, trin 3 ca. 10 t, og trin 4 nås efter ca. 31 t. Forslaget er bl.a. trin 2 = stadion ejet.
2. A's terræn pr. trin: ø, veje, stier, belysning og stiplede udvidelsesgrunde med "EXPAND PLOT". Det bages som ét grundbillede pr. trin, beskåret til den ejede grund og delt i fliser á 1024 px.
3. A's stadion-sæt (rail → 2 tribuner → 4 tribuner med storskærm → lukket skål med bue), drevet af `visualStages().stands`/`.stadium`. Dertil træningscampus med A's 8 plots og et "campus"-distrikt for resten (som `visiblePitchPlots`), samt kontorkvarter ud fra ejede kontorer.
4. Motor: Skia-canvas med RNGH-kamera (pan, pinch, dobbelttryk, knapperne som i dag), hvis V0 valgte Skia. Statisk lag som `Picture`, gen-optaget ved køb/trinskift. Upgrade-"pop" (A's skala-puls).

**Spilleren ser:** landsbyklub → talentklub med lille stadion → professionelt anlæg → imperium. Næste udvidelse er synlig som byggegrund. Se tidslinjen `lean/renders/timeline/`.
**Risiko:** middel: dybdesortering ved nye layouts (A kræver faste plots), kalibrering af trin, merge med L1's Club-skærm (kun én linje).
**iPhone-test:** frame-tid under pan/zoom på trin 4, hukommelse ved trinskift (gammelt grundbillede frigives), "hele klubben"-visning, store klubber (mange baner), tap gennem RN-overlay, baggrund/forgrund (ingen sort canvas).

## V3 – Kampdag og liv (1–1,5 pu)

**Formål:** Billig, men tydelig liv, uden at gå på kompromis med ydelsen.

**Indhold (3 lag, som i prototypen):**
1. Spillere og bold på hoved- og træningsbaner. A's egen figurlogik genbruges, men figurerne tegnes fra et atlas (3 gangfaser × 5 hudtoner × kasket, trøje- og shortsfarve som maske).
2. Flag og guirlander (6 frames) og publikum på tribunerne på kampdag (2 frames, fyldt efter rigtig fyldningsgrad).
3. Kampdagstrafik: biler, busser, holdbus og fans fra P-plads til indgange, drevet af `groundsState(g).phase` (`quiet`/`arriving`/`matchday`).

Budget: ≤ 300 figurer i én `Atlas`-tegning, 30 fps-loft, Reduce Motion = 0 fps. Uret stopper, når fanen ikke er i fokus (som `useGroundClock`).
**Bevidst udeladt (lean):** træer i vind, Mexican wave, skyer, fugle, græsslåmaskine, roterende parabol, blinkende HQ-lys.
**Risiko:** middel (ydelse). Hvis V0 valgte svg, begrænses laget til ≤ 48 figurer som i dag.
**iPhone-test:** termik og batteri efter 10 og 30 min på Club-fanen på kampdag, frame-tid ved fuld kampdag på trin 4, Low Power Mode.

## V4 – Identiteter og omgivelser (valgfri, 1–1,5 pu)

- **Klubidentiteter** (Talent Factory, Academy Powerhouse, Community Club, Commercial Powerhouse, Sporting Giant). A har dem allerede som landemærker. De kobles til rigtig identitet, når L2 er godkendt. Indtil da ingen afhængighed.
- **Omgivelser der vokser** uden for øen (landsby → forstad → by-skyline). Det kan gøres billigt med CC0 Kenney City Kit-modeller, bagt med A's kamera og lysregel (demo i `lean/kenney-bake`). Licensen er verificeret via OpenGameArt-siden og `License.txt` i pakken (se `assets-samples/LICENSES.md`).
- Valgfrit: aftenkampdag (flodlys, oplyste vinduer) som ekstra bake-variant.

**iPhone-test:** app-størrelse (ekstra sprites), hukommelse.

---

## Hvad hver etape *ikke* rører

| | Økonomi/`engine.act` | Saves/`parseSave` | RNG | Køb/RevenueCat | Reklamer/`InterstitialPacer` | L1/TestFlight |
|---|---|---|---|---|---|---|
| V0–V4 | Nej | Nej (ingen nye felter. UI-flag i separat AsyncStorage-nøgle) | Nej (deterministisk hash) | Nej | Nej | Nej: egne branches, merge efter L1, flag default fra |

## Hvad der skal testes på fysisk iPhone (samlet tjekliste)

1. Frame-tid og FPS under pan, pinch og kampdag (iPhone 12-klasse + nyere). Ingen frames > 50 ms under gestus.
2. Hukommelse (Allocations / Memory Graph) ved trin 4 + kampdag + maks. zoom og efter trinskift.
3. Termik og batteri efter 10 og 30 min på Club-fanen.
4. App-størrelse før/efter (Skia + sprites). Mål: kunst ≤ 8 MB, hele tilføjelsen ≤ 15 MB.
5. Skarphed af sprites ved maks. zoom på @3x-skærm (vælg 2× eller 4× bake pr. bygning).
6. Klubfarver: alle 10 kit-farver inkl. `#FFFBF0` (hvid) og `#1B1B1F` (sort) som primær, og alle tre crest-former.
7. Reduce Motion, Low Power Mode, VoiceOver (etiketter i RN-overlay), Dynamic Type.
8. Tap-præcision på små bygninger og samspil med ScrollView på Club-fanen.
9. Baggrund/forgrund og fanebyskift: uret stopper, og der er intet sort canvas.
10. Gamle saves og saves fra tidslinjen (`harness/timeline/state-*.json`) viser det forventede trin og de forventede niveauer.
