# 02 – Teknisk gennemførlighed på iPhone (Expo SDK 58 / React Native 0.88)

**Udgangspunkt (kontrolleret i repoet og mod `expo/bundledNativeModules.json`):** Expo `~58.0.16`, React Native `0.88.1`, React `19.3`, Reanimated `4.7.1` + Worklets `0.13`, react-native-svg `15.16.0`, react-native-gesture-handler `~3.3.0` (installeret, men bruges ikke af Grounds), expo-image `~58.0.16`, React Compiler slået til. Reanimated 4 kræver den nye arkitektur, så appen kører allerede på New Architecture.

Versioner, som Expo SDK 58 selv peger på: `@shopify/react-native-skia` **2.14.0** (peer: React ≥ 19, RN ≥ 0.78, Reanimated ≥ 4, Worklets ≥ 0.7, dvs. kompatibel med appen), `expo-gl` **~58.0.4**. På npm: `three` 0.187.0, `@react-three/fiber` 9.8.2. Ifølge pmndrs' repo er React Native-delen flyttet til en separat `@react-three/native`-pakke i v10. Den kunne **ikke** findes på npm herfra (status uafklaret).

> **Intet i dette dokument er målt på en iPhone.** Ydelsestal er vurderinger ud fra arkitektur, dokumentation og erfaring. Tallene skal bekræftes med en spike på en fysisk enhed (se §6).

## 1. Sammenligning af renderingsstakke

| | A) react-native-svg (i dag) | B) @shopify/react-native-skia | C) expo-gl + three / R3F | D) Forrenderede sprite-atlasser (indhold, ikke motor) |
|---|---|---|---|---|
| **Hvad det er** | Retained SVG-træ, tegnet på CPU (CoreGraphics) | Skia-canvas tegnet på GPU (Metal på iOS). Deklarativ eller imperativ (`Picture`, `Atlas`) | WebGL2-kontekst og 3D-scenegraf | PNG/WebP-ark med færdigtegnede bygninger/figurer. Tegnes af B (bedst), A eller C |
| **60 fps, iPhone 12-klasse** | Svært over ca. 1.000 elementer med animation, fordi hele SVG'en gentegnes ved propændringer | Realistisk med statisk lag som `Picture`/cache + dynamiske figurer i én `Atlas`-tegning (ét draw call). Hundredvis af sprites er realistisk; tusinder skal testes | Realistisk for en lille low-poly-scene. Risiko for JS-tråd-flaskehals, shader-kompilering og GC-hak. Ingen aktuelle iOS-benchmarks fundet | Afhænger af motor. Med Skia er sprites den billigste form for "høj detalje" |
| **Batteri/varme** | Høj CPU ved konstant animation | Lav–middel. GPU-tegning. Kan tegne "on demand" | Middel–høj. Fuld 3D-pipeline hver frame | Lav (få store teksturer, ingen geometri) |
| **Hukommelse** | Lav for geometri, men 2W × 2H-bitmap (ca. 28 MB @3x) | Teksturer + canvas. Kontrolleres via atlasbudget | Teksturer + geometri + three.js-runtime | Styres af atlasbudget: et 2048² RGBA-ark ≈ 16 MB GPU-hukommelse |
| **App-størrelse** | 0 (allerede inde) | + Skia native (anslået +4–8 MB på iOS, skal måles i en EAS-build) | expo-gl lille, three.js ca. 0,7–1 MB minificeret JS, og 3D-modeller (glTF) skal med | Kunst: anslået 3–8 MB i alt med WebP/komprimeret PNG og @2x-maksimum |
| **Animation** | `useAnimatedProps` pr. element (dyrt) | Reanimated shared values direkte i Skia (UI-tråd), `useRSXformBuffer` til Atlas, `useFrameCallback` | `useFrame` (JS-tråd) | Flipbook-frames i atlas eller transform (bob, svaj) |
| **Pan/zoom** | Kamera-transform + React-commit | Kameramatrix som shared value. Ingen React-commit under gestus | Kamera i 3D, orthografisk | – |
| **Expo Go** | Ja | Ja (Skia er en del af Expo Go) | expo-gl ja. three/R3F er ren JS | – |
| **EAS / dev build** | Ja | Ja | Ja | – |
| **New Architecture** | Ja | Ja (2.x kræver det) | expo-gl ja. R3F-native-status er uklar (§0) | – |
| **Web (landing/harness)** | Ja | Kræver CanvasKit WASM (flere MB). Appens web-build er kun en landingsside, så det rammer kun screenshot-harness | Ja (WebGL) | – |
| **Kunst-pipeline** | Kode (dyr at lave rig detalje) | Kode-paths (retning A) eller sprites (retning B), begge i samme motor | 3D-modeller (glTF). CC0-kits findes (Kenney, Quaternius, KayKit) | Blender-render af CC0-/egne modeller → isometriske sprites. Kan også bruge AI-assisteret maling med forbehold |
| **LOD/culling** | Eksisterende `visiblePitchPlots` virker | Samme logik. Plus billig cache af fjerne lag som billede | Frustum culling indbygget. Instancing til baner/figurer | Flere opløsninger pr. sprite (mipmaps/@1x/@2x) |
| **Reduce Motion** | `useReducedMotion` findes | Samme (Reanimated) | Skal håndteres manuelt i render-loop | – |
| **Største risiko** | Kan ikke bære mere detalje | Ny afhængighed. Tekst/tilgængelighed skal i RN-overlay | Højest teknisk risiko og mindst moden i RN. Svært at gøre "hyggeligt" i low-poly uden stor kunstindsats | Produktionsmængde (4 trin × mange bygninger × identiteter) |

## 2. Anbefaling

**Rendering: `@shopify/react-native-skia` (2.14, bundlet til SDK 58) med forrenderede sprite-atlasser som hovedindhold og Skia-paths til tintbare/klubfarvede detaljer. Gestus via `react-native-gesture-handler` 3 (allerede installeret) med kamera som Reanimated shared values.**

Begrundelse:

1. **Det er den eneste stak, der kan bære alle tre retninger**: A (flad vektor) tegnes som Skia-paths, B (diorama-sprites) som billeder/Atlas, og C (low-poly) kan *forrenderes* fra 3D-modeller til sprites i Blender (samme udseende, ingen realtids-3D på telefonen). Valget af retning bliver dermed et kunstvalg, ikke et motorvalg.
2. **Ydelse:** GPU-tegning, ét draw call for alle små figurer (`Atlas` + `useRSXformBuffer`), animation på UI-tråden uden React-commit. Det statiske lag (terræn, bygninger) kan optages som `Picture` og kun gentegnes ved køb eller trinskift.
3. **Lav integrationsrisiko:** Kompatibel med Reanimated 4/Worklets, som appen allerede bruger. Tilgængelig i Expo Go og ingen config plugin. Datamodellen i `game/grounds.ts` og tap-testen kan genbruges uændret.
4. **Realtids-3D (expo-gl/three/R3F) frarådes til 1.2/1.3:** Højere risiko for varme og hak, uklar pakkestatus for R3F native, og større krav til kunst (modeller, materialer, lys). Retning C bør, hvis den vælges, leveres som *forrenderet* low-poly.

**Ikke anbefalet:** At fortsætte med react-native-svg som hovedmotor. Den kan bruges som fallback/web-landing og til små ikoner.

## 3. Arkitekturskitse (til integrationsplanen, ikke implementeret)

```
GroundsScreen (RN)
├─ GestureDetector (RNGH 3: Pan + Pinch + Tap + DoubleTap)  → camera shared values (x, y, scale)
├─ <Canvas> (Skia)
│   ├─ Group transform={cameraMatrix}           (UI-tråd, ingen React-commit)
│   │   ├─ Picture: terræn + veje + baggrund     (gen-optages ved trinskift/udvidelse)
│   │   ├─ Picture: bygninger sorteret efter dybde (gen-optages ved køb)
│   │   ├─ Atlas: spillere, fans, biler, flag    (RSXform-buffer fra fælles ur)
│   │   └─ Paths: klubfarvede elementer (tag, bander, flag) tintet fra game.club
│   └─ (kun ved zoom > tærskel) detaljelag
└─ RN-overlay: etiketter, HUD, knapper (tekst, VoiceOver, Dynamic Type)
```

- **Tap:** RNGH `Tap` → skærmpunkt → `unproject` → eksisterende `pointInPolygon`-liste. Uændret logik.
- **Klubfarver på sprites:** sprites leveres med en separat maske-kanal/lag for "klubfarve", som tintes i Skia med `ColorMatrix`/`BlendMode`. Ingen crest eller navn i billeder.
- **Ur:** `useGroundClock` genbruges. Reduce Motion stopper uret. Statiske lag påvirkes ikke.

## 4. Budgetter (forslag til krav for prototyperne)

| Budget | Mål |
|---|---|
| Frame-tid | ≤ 16,7 ms (60 fps) på iPhone 12 under pan/zoom og kampdag. Ingen frames > 50 ms under gestus |
| Termik | Ingen "fair → serious" termisk tilstand efter 10 min på Club-fanen (Xcode Energy Gauge / `ProcessInfo.thermalState`) |
| Teksturer i hukommelse | ≤ 64 MB samlet for Grounds (fx ≤ 3 atlasser á 2048² + 1 baggrund) |
| Download-/app-størrelse | Kunst ≤ 8 MB samlet. Hele 1.2-tilføjelsen inkl. Skia ≤ 15 MB |
| Dynamiske figurer | Budget 150 (spillere + fans + biler + flag), skaleret ned ved lav zoom og ved `Low Power Mode` |
| Atlas-opløsning | Sprites leveret i @2x til maksimal zoom. @1x-variant til fjerne zoomniveauer |
| Opstart | Første frame på Club-fanen ≤ 300 ms efter fanen vises. Atlasser preloades ved appstart |

## 5. Level of detail og culling for store klubber

- **Genbrug `visiblePitchPlots`** (O(synlige plots), distrikter ved fjern zoom).
- **Tre zoomniveauer:** *Oversigt* (distrikter som ét billede med optælling, ingen figurer), *Klub* (bygninger, få figurer), *Tæt* (alle detaljer, figurer, skilte).
- **Kompakt layout for imperiet:** Træningsbaner i et kvadratisk campus-grid omkring hovedanlægget i stedet for en lang stribe. Det er kun præsentation (`pitchPlot`-funktionen), ikke spillogik.
- **Caching:** Statisk lag optages som `SkPicture`. Fjerne distrikter rasteriseres én gang til et billede.

## 6. Hvad skal testes på en fysisk iPhone (kan ikke gøres her)

1. FPS og frame-tid under pan, pinch og kampdag på iPhone 12 (eller ældste understøttede) og en nyere model, med Xcode Instruments (Core Animation, Time Profiler, Metal System Trace).
2. Termisk tilstand og batteriforbrug efter 10 og 30 minutter på Club-fanen.
3. Hukommelsestop (Xcode Memory Graph / Allocations), især ved trin 4 + kampdag + maksimal zoom.
4. App-størrelse før/efter Skia og kunst (EAS-build, App Store Connect "App Thinning Size Report").
5. Reduce Motion, Low Power Mode, VoiceOver (knapper og etiketter), Dynamic Type i overlay.
6. Gestus: pinch-anker, inerti, tap-præcision på små bygninger, konflikt med ScrollView på Club-fanen.
7. Baggrund/forgrund og fanebyskift: uret skal stoppe, og der må ikke være sort canvas efter genoptagelse.
8. Ældre saves (trin og identitet afledes korrekt, ingen nye save-felter).

## 7. Kilder (åbnet via søgning; kildesiderne docs.expo.dev m.fl. er blokeret i dette miljø)

- React Native Skia, Atlas: https://shopify.github.io/react-native-skia/docs/shapes/atlas
- React Native Skia, rendering modes: https://shopify.github.io/react-native-skia/docs/canvas/rendering-modes
- Expo SDK 58, Skia: https://docs.expo.dev/versions/v58.0.0/sdk/skia.md (ikke tilgængelig herfra)
- pmndrs/native (R3F React Native): https://github.com/pmndrs/native
- Erfaringsartikel (anekdotisk, ikke verificeret): https://dev.to/grzott/the-react-native-game-engine-gap-in-2026-rnge-skia-phaser-in-webview-expo-gl-55hp
- Versioner: `expo/bundledNativeModules.json` i appens node_modules og `npm view`.
