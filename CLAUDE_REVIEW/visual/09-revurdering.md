# 09 – Revurdering: genbrug, Expo Go, A+C-hybrid og en plan i agent-timer

Ejeren hælder til A eller C og vil have et estimat ud fra Claude Code med parallelle agenter i stedet for menneskelige personuger. Dokumentet bygger på fakta fra koden (`artifacts/club-empire/game/grounds.ts`, `components/Grounds.tsx`, `lean/prototype/assets/manifest.json`) og på målinger. Der er **ikke** ændret app-kode og **ikke** installeret pakker.

---

## 1. Genbrugs-audit

### 1.1 Bygnings- og plottyper, som appen faktisk tegner i dag

Kilder: `GROUND_FACILITIES`, `OFFICE_PLOTS` (10) + recruitment, `ACADEMY_PLOT`, `SERVICE_PLOTS` (6), `STADIUM_KEYS`, `visualStages()`, `TIER_STEPS = [1, 3, 6, 12]` og Grounds.tsx l. 225–500.

"Visuelle tilstande" er dem, spillet kan vise: trin 1–4 via `visualTier`, eller ejet/ikke ejet for kontorer. Kolonnen "A-lean bagt" viser niveauerne i `lean/prototype/assets/manifest.json`.

| # | Type (spil-nøgle) | Tilstande i spillet | Findes i A's katalog | A-lean bagt | Mangler |
|---|---|---|---|---|---|
| 1 | Klubhus (`clubhouse`) | 4 trin | `B.clubhouse` 4/4 | L1–4 | – |
| 2 | Omklædning (`lockers`) | 4 trin | `B.lockers` 4/4 | L1–4 | – |
| 3 | Akademi (`academy`, efter hold) | 4 trin | `B.academy` 4/4 | L1–4 | – |
| 4 | Fanshop (`shop`) | 4 trin | `B.shop` 4/4 | L1–4 | Plot 2×2 mod A's 2,8×2,6 (pasform ikke testet) |
| 5 | Mad (`food`) | 4 trin | `B.food` 4/4 | L1–4 | Samme som shop |
| 6 | Parkering (`parking`) | 4 trin | `carPark` L1–3 + `B.parkade` | L1–3 (grund) + L4 | – |
| 7 | Baner (`pitch`, trænings- og seniorbane) | 4 trin, N baner | `pitch()` 4/4 | 4/4 | A har 8 træningsslots. Appen kan vise flere (`visiblePitchPlots`) |
| 8 | Tribuner N/S/Ø/V | 4 trin pr. side | `stand()` 4 × 4 sider | **16/16** | Spillets tribunedybde vokser kontinuerligt (`standGeometry`). A har fast fodaftryk |
| 9 | Stadion-ekstra (hjørner ≥ 3, storskærm ≥ 3, bue = 4) | 3 dele | `stadiumCorner`, `bigScreen`, `arch` | ja | – |
| 10 | Flodlys (`floodlights`) | til/fra | `floodlight()` | ja | – |
| 11 | VIP-boks (`vip`) | kontinuerlig | nej (kun tekst "hospitality") | – | **mangler** |
| 12 | SoMe-center (`social`) | kontinuerlig | nej | – | **mangler** |
| 13 | Toiletter (`toilets`) | kontinuerlig | nej | – | **mangler** |
| 14 | Stewards (`staff`) | kontinuerlig | nej | – | **mangler** |
| 15 | Marketing-stand (`SERVICE_PLOTS.marketing`) | kontinuerlig | nej | – | **mangler** |
| 16 | Recruitment Office | ejet | nej (A's `scouting` kan bruges) | (scouting L1/3/4) | delvis |
| 17–25 | HR, Finance, Scouting, Maintenance, Marketing, Sponsorship, Ticket, Commercial, Logistics | ejet / tom grund | **én** generisk `B.offices` (4 trin) + `B.scouting` | offices L1–4, scouting | **9 særskilte kontorer** (scouting dækket) |
| 26 | Club Headquarters | ejet | `offices` L4 (tårn, `hq`) | L4 | – |

A's katalog indeholder også `indoor`, `dorms`, `community`, `museum` og `hotel`. Spillet har dem ikke i dag. De hører til identiteter (L2/V4).

### 1.2 Optælling

| Mål | Tal |
|---|---|
| Typer i appen | **26** |
| Typer med færdig A-kunst på alle spillets tilstande | **12 / 26 = 46 %** (nr. 1–10, HQ og scouting-kontoret) |
| Typer helt uden kunst | **14** (VIP, SoMe, toiletter, stewards, marketing-stand, recruitment og 8 kontorer) |
| Sprites, der skal bruges (én pr. type × tilstand, én identitet) | **80** = 6 kernebygninger × 4 (24) + baner 4 + tribuner 16 + stadion-ekstra 4 + 5 småbygninger × 4 (20) + 11 kontorer og 1 tom grund (12) |
| Sprites færdige (A-lean bagt i en tilstand, spillet bruger) | **50 / 80 = 62 %** |
| Mangler | **30 sprites**: 20 småbygninger og 10 kontorer/grund |

**Forbehold:** De 50 sprites er bagt med A's fodaftryk og i A's skala (32×16-tile). De skal bages om med spillets plot-mål (`project()` 17×8,5). Selve bagningen tager sekunder. Men om A's tegnekode ser rigtig ud på spillets mindre plots (2×2 service-plots, klubhusbredden `[4,3,3.6,4.4,5][tier]`, tribuner med kontinuerlig dybde), er **ikke verificeret**. Det er den første opgave i V1.

### 1.3 Kode: hvad kan genbruges direkte, og hvad skal skrives til RN

| Del | Linjer | Status |
|---|---|---|
| Bake-pipeline (`lean/bake/bake.js`, `run-bake.mjs`, `compress.py`, `specs.mjs`) | ca. 270 | **Genbruges direkte** som dev-script (Playwright + Chrome, uden for bundlen). Nyt: en spec-generator fra spillets plots (ca. 100 linjer) |
| A's tegnekode (`src-a/engine.js`, `art.js`, `scene.js`, `worldbase.js`) | ca. 900 | **Genbruges uændret** ved bagning. Nyt: tegning af 30 manglende sprites i A-stil (+ evt. `hybrid/hybrid.js`, 140 linjer) |
| Figur- og trafiklogik (`src-a/actors.js`) | 96 | **Porteres** til TS som ren logik. Tegningen erstattes af atlas-opslag |
| Recolour-matematik K/P/S (`lean.js` `tintFrame`) | ca. 25 | Matematikken genbruges. **Skal skrives om** til Skia `ColorMatrix`/blend eller én pre-tint pr. palette |
| Dybdesortering (`behind`/`depthSort`) | ca. 15 | **Genbruges direkte** |
| Kamera-matematik | – | **Bruges ikke fra prototypen.** Appen har allerede `fitCamera`, `boundCamera`, `zoomCamera`, `cameraViewport` i `grounds.ts` og pan/pinch i `GroundsCamera.tsx` (PanResponder + Reanimated shared values) |
| Hit-test og tap | – | **Findes i appen:** `hit()` + `prismOutline` + `pointInPolygon` (Grounds.tsx l. 141). Kun højderne skiftes til sprite-højder fra manifestet (som `spriteRise` i dag). Upgrade-arket (`GroundUpgrade.tsx`) og callbacks bruges uændret |
| Render-loop | – | **Skal skrives:** Skia `Canvas` med `Picture` (statisk lag) og `Atlas` (figurer). Alternativt `IsometricSprite` (react-native-svg `<Image>`), som findes i dag |
| Gestus | – | **Ingen ny kode nødvendig i V1** (eksisterende PanResponder). RNGH 3.3.0 er allerede en afhængighed, hvis V2 vil skifte |

---

## 2. Fakta, der styrer tidsplanen: Expo Go eller dev build

**Kilde:** `artifacts/club-empire/node_modules/expo/bundledNativeModules.json` (expo 58.0.26):

| Pakke | Version i filen | Installeret i appen i dag |
|---|---|---|
| `@shopify/react-native-skia` | `2.14.0` (l. 122) | nej |
| `expo-gl` | `~58.0.4` (l. 48) | nej |
| `react-native-gesture-handler` | `~3.3.0` (l. 107) | **ja**, 3.3.0 |
| `react-native-reanimated` / `worklets` | `4.7.1` / `0.13.0` | ja |
| `react-native-svg` | `15.16.0` | ja |

Filen viser de versioner, Expo understøtter for SDK 58 (`expo install`). Den beviser ikke i sig selv, hvad Expo Go-binæren indeholder. Det er Expo-dokumentationen, der markerer Skia, expo-gl og gesture-handler som "included in Expo Go". **docs.expo.dev kunne ikke hentes fra denne session**: domænet er ikke på netværkslisten, så værten skal tillades i sessionens netværksindstillinger, før kilden kan citeres direkte. Vurdering: meget sandsynligt ja for alle tre. Den billigste verifikation er selve V0-spiken: åbn branchen i Expo Go og se, om Skia-skærmen tegner.

**Kører appen i Expo Go i dag?** Koden er bygget til det:
- `app.json` har config-plugin `react-native-google-mobile-ads`. Plugins bruges kun ved prebuild/EAS og ignoreres af Expo Go.
- `components/ads.ts:10`: `ADS_SUPPORTED = Platform.OS === 'ios' && Constants.appOwnership !== 'expo'`. Modulet importeres lazy (`import('react-native-google-mobile-ads')`, l. 41).
- `components/CashShop.tsx:53`: `isExpoGo`-guard. `react-native-purchases` importeres lazy (l. 185, 250). Kun typen importeres statisk.
- Der er ingen `eas.json` og ingen `expo-dev-client` i projektmappen.

**Konsekvens:** Ejeren kan teste en Skia-branch (A-lean) på sin iPhone via Expo Go (Metro + QR, fx `npx expo start --tunnel`) **uden EAS-build**. Det gælder for udseende, tap, gestus og en grov følelse af flydende bevægelse. Det gælder **ikke** for:
- præcise ydelsestal (Expo Go kører dev-bundle),
- app-størrelse (App Thinning),
- hukommelse og termik i release.

Til de tre punkter kræves én EAS preview/TestFlight-build sent i forløbet, og den kræver ejerens Apple- og Expo-konto. C (three.js via expo-gl) kan også køre i Expo Go, men ydelsen i dev-bundle siger endnu mindre for 3D.

---

## 3. A+C-hybrid: test-renders

**Metode:** `hybrid/hybrid.js` (ca. 140 linjer) wrapper A's primitiver `box`, `gable`, `flatRoof`, `windows`, `stand`, `standRoof`, `facade` og `stadiumCorner` uden at ændre `src-a`. Det tilføjer C-lignende overflader:

- murstensforbandt med fuger, sokkel og rulleskifte
- tagstensrækker, rygning og vindskeder
- brædder
- puds-speckle med sokkel og afdækning
- panelfuger og profileret stålbeklædning
- skærver, afdækning og tagenheder (AC-boks, udluftning, lem) på flade tage
- vinduesrammer med poster, tværpost og sålbænk
- sæderækker og tagribber på tribuner

Alle overlays er faste rgba-farver. Derfor er recolour stadig eksakt: bake-valideringen giver mean abs. err. 0,039 mod 0,032 for A-lean (0–255) og samme max 10.

Bagningen bruger A-lean-pipelinen uændret (`hybrid/bake/bake.html` loader `lean/bake/bake.js`). Visningen bruger A-lean-runtime uændret (`hybrid/prototype/index.html` → `lean/prototype/lean.js`).

**Kontaktark** (rækker A / A-lean / A+C-hybrid / C som reference; C har egen beskæring):
- `hybrid/renders/kontaktark-hybrid-clubhouse-L1-4.png`
- `hybrid/renders/kontaktark-hybrid-stand-L1-4.png`
- `hybrid/renders/kontaktark-hybrid-trin4-oversigt.png` (100 t-klubben, portræt 390×844 @2x)
- `hybrid/renders/kontaktark-hybrid-telefonzoom.png` (normal zoom cam.z 0,6 @3x, A-lean mod hybrid)

**Omkostning (målt, samme 9 layouts: trin 4 + klubhus/tribune L1–4):**

| Mål | A-lean | A+C-hybrid | Forskel |
|---|---|---|---|
| Bake-tid i alt | 41,6 s | 43,8–44,4 s | **+5–7 %** |
| PNG i alt (rå bake, K/P/S) | 12,3 MB | 20,5 MB | **+67 %** |
| Klubhus i oversigt (2×) | 78 KB | 88 KB | +13 % |
| Klubhus L1 / L2 / L3 / L4 (4×-nærbillede) | 82 / 159 / 183 / 185 KB | 256 / 677 / 379 / 208 KB | ×3,1 / ×4,3 / ×2,1 / ×1,1 |
| 4 tribuner L1 / L4 (4×) | 581 / 903 KB | 1.834 / 2.535 KB | ×3,2 / ×2,8 |
| Klubhus L2 som lossy WebP q85 | 61 KB | 155 KB | ×2,5 (lossy er ikke eksakt recolour) |

Teksturen fylder i alle tre lag K, P og S. P- og S-lagene kan beskæres til maskens bbox, hvilket vurderes at fjerne det meste af merforbruget. Det er ikke målt.

**Læsbarhed:**
- Ved nærzoom er murværk, tagsten, vinduesposter og tagenheder tydelige. Klubhus L1–L3 og tribunerne ser mere "bygget" ud.
- Ved normal telefon-zoom (cam.z 0,6, @3x) bliver puds, paneler og beklædning til svag støj. Kun mursten og tagsten ses. Der er ingen moiré, og intet læsbarhedstab på crest, navn eller vinduer.
- L4-klubhuset (glas og hvidt) er næsten uændret.

**Ærlig konklusion:** C's rigdom kommer mest fra **ekstra geometri**: verandaer, søjler, mørke vinduesrammer, tagterrasser, parasoller, rekvisitter og bygninger på egen sokkel. Teksturerne betyder mindre. Hybriden lukker måske en tredjedel af afstanden til C ved nærzoom og næsten intet ved normal zoom. Vil ejeren have C's look med A's pipeline, er det næste skridt mere geometri i A's katalog. Det er samme slags arbejde som de 30 manglende sprites og kan køre parallelt.

---

## 4. Personuger mod agent-virkelighed

### 4.1 Hvad estimatet i personuger antog, og hvad der faktisk er langsomt med agenter

| Område | Antaget i 08 (menneske) | Med agenter | Hvad er reelt langsomt |
|---|---|---|---|
| Port og tilpasning af tegnekode, 30 manglende sprites | 1–1,5 pu (V1) | 1–2 agent-timer, 3 agenter parallelt | Ejerens visuelle review (runder) |
| Bake-pipeline i repo og spec fra spillets plots | 0,5 pu | 0,5–1 t | – |
| RN-render (Skia Picture/Atlas, recolour) | del af V0/V1 (ca. 1 pu) | 1–2 t | Kan ikke ses i sandkassen: kun web-preview. Rigtig adfærd kræver iPhone |
| Integration i Grounds (hit, ark, flag) | 0,5 pu | 0,5–1 t | Merge-gate: først efter L1 og ejerens godkendelse |
| Trin-verden V2 | 2–2,5 pu | 3–4 t | Kalibrering af `clubStage` kræver ejerens beslutning |
| Kampdag V3 | 1–1,5 pu | 2–3 t | Ydelsestuning på hardware: hver runde = build → ejer måler → feedback |
| Enhedstest (Expo Go) | indbygget | 0 agent-tid | **Ejeren skal gøre det.** 15–30 min pr. runde plus ventetid |
| Native build (EAS/TestFlight) | indbygget | 0 agent-tid | Kræver ejerens konti. 20–60 min kø og build plus TestFlight-behandling |
| Instruments-profilering (Mac + Xcode) | indbygget | kan ikke | Kun ejeren. Usikkert om der er en Mac |
| QA, regression og check-tests | indbygget | 0,5–1 t pr. etape | – |

**Målte agent-varigheder indtil nu:** A-prototype ca. 22 min, A-lean ca. 50 min, B/C-færdiggørelse ca. 45 min. Denne opgave (audit, hybrid, 2× bake og 18 renders) tog ca. 40 min, heraf 44 s bake og 74 s renders. Det understøtter, at ren produktion af kode og kunst går 20–40 gange hurtigere end i menneskelige personuger. Kalendertiden styres af ejer-loops og builds.

### 4.2 Plan i aktive agent-timer (parallelle agenter)

| Efter | Leveret (på egne branches bag flag, ingen merge) | Parallelt | Kræver ejeren |
|---|---|---|---|
| **2 t** | **V0-spike klar til iPhone:** Skia-dev-skærm med A-lean trin 4, eksakt recolour og eksisterende kamera. Bake-script i repoet, der bager de 50 færdige sprites med **spillets plot-mål**, inkl. kontaktark over pasformen. Udkast til 5 småbygninger (VIP, SoMe, WC, stewards, marketing) i A-stil | Agent 1: Skia-spike. Agent 2: bake på spil-plots. Agent 3: nye sprites | Åbn i Expo Go (ca. 15 min). Svar: flydende ja/nej. Vælg A eller A+C-hybrid ud fra kontaktarkene |
| **5 t** | **V1 komplet:** alle 80 sprites, herunder 11 kontorer (3 bygningskroppe × kontoraccent + et kendetegn pr. kontor). Grounds tegner sprites bag lokalt flag. Hit-højder fra manifest, upgrade-ark uændret. Import-grænse-check, `tsc` og eksisterende checks grønne. Gamle saves og timeline-saves renderes | 3 agenter: kunst / RN-integration / tests og QA | Review-runde 1 (kunst) og Expo Go-test af tap og zoom |
| **10 t** | **V2:** `clubStage(g)` med tests, terræn pr. trin som fliser, stadion-sæt fra `visualStages()`, campus og kontorkvarter. Rettelser fra runde 1. Evt. hybrid-teksturer + P/S-bbox-optimering (1–2 t) | Agent 1: verden/trin. Agent 2: stadion/kontorer. Agent 3: ydelse og hukommelse (målt i web og i Expo Go-log) | Beslutning om trin-kalibrering. **Første EAS preview-build** (ejerens konto) til rigtig ydelse og størrelse. Review-runde 2 |
| **20 t** | **V3** (atlas-figurer, flag, publikum, trafik på kampdag) + 2–3 runder ydelsestuning ud fra enhedsdata. Budget for hukommelse og størrelse. Reduce Motion, VoiceOver-etiketter, regression og QA-pakke. Klar til merge **efter L1** og ejerens godkendelse. V4 (identiteter/omgivelser) kan startes | 3–4 agenter | 2–3 enhedsmålinger (helst Instruments), review-runde 3, merge-godkendelse |

**Kalendertid:** 20 agent-timer svarer realistisk til **1–3 uger** kalender. Tiden går med 3–5 ejer-review-runder, 2–3 enhedstests og 1–2 EAS-builds. Det skal ses mod 5,5–7,5 personuger i `08`.

**Hvis C vælges i stedet:** Runtime-3D (expo-gl + three) giver risiko for ydelse, termik og bundlestørrelse. C's canvas-teksturer findes ikke native og skal pre-bages. Et "C-lean" (bage C til sprites) er muligt. Men recolour er ikke eksakt efter C's sRGB- og lys-pipeline, så C skal enten bages pr. palette eller accepteres som tilnærmet. Skøn: +5–10 agent-timer og flere enhedsrunder end A-sporet. A+C-hybrid giver det billigste C-præg uden ny runtime-risiko.
